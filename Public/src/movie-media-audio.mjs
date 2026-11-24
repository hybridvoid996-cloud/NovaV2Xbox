// Update the media's own proxy document too. A message alone can be missed
// across rewritten/nested windows, leaving the provider's volume loop at 100%.
export function applyMovieDocumentVolume(doc,value,seen=new Set()){
 const volume=Number(value);if(!doc||!Number.isFinite(volume)||seen.has(doc))return;
 seen.add(doc);const level=Math.max(0,Math.min(1,volume));
 try{
  if(doc.documentElement)doc.documentElement.dataset.novaMovieVolume=String(level);
  for(const media of doc.querySelectorAll('video,audio')){if(media.volume!==level)media.volume=level;media.muted=level===0}
  for(const frame of doc.querySelectorAll('iframe'))try{applyMovieDocumentVolume(frame.contentDocument,level,seen)}catch{}
 }catch{}
}

export function movieEndTime({duration,currentTime=0,playbackRate=1,now=Date.now()}){
 if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(currentTime))return null;
 const rate=Number.isFinite(playbackRate)&&playbackRate>0?playbackRate:1;
 return now+Math.max(0,duration-currentTime)/rate*1000;
}

export function movieMixerVolumeMessage(event,frames,origin){
 if(event.origin!==origin||event.data?.novaAction!=='novaMovieVolumeChanged'||!Number.isFinite(event.data.volume))return null;
 const ownMovie=Array.from(frames).some(frame=>{try{return frame.contentWindow===event.source&&new URL(frame.src,origin).pathname==='/novamovies.html'}catch{return false}});
 return ownMovie?Math.max(0,Math.min(1,event.data.volume)):null;
}
