import {Readable} from 'node:stream';
import {alternativeRange,alternativeMatch} from './music-alternative.mjs';
import {requestMusicAsset} from './music-asset-request.mjs';
const ORIGIN='https://bhuddisthealthcare.b-cdn.net';
const validId=id=>/^[A-Za-z0-9_-]{11}$/.test(String(id||''));
const text=value=>String(value||'').trim().slice(0,200);
export function nicheTrack(row){
 const duration=Number(row?.duration);
 if(!validId(row?.id)||row.source!=='ytm'||!text(row.title)||!text(row.artist)||!Number.isFinite(duration)||duration<=0||duration>86400||row.preview===true||row.isPreview===true)return null;
 let thumb='';try{const u=new URL(row.artwork);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/^(?:[a-z0-9-]+\.)*(?:ytimg\.com|googleusercontent\.com)$/.test(u.hostname))thumb='/api/soundcloud?op=community-art&url='+encodeURIComponent(u.href)}catch{}
 return {id:'niche:'+row.id,src:'niche',provider:'Niche Music',title:text(row.title),artist:text(row.artist),album:text(row.album),duration,thumb,playable:true};
}
export const nicheAudioURL=track=>'/api/soundcloud?'+new URLSearchParams({op:'community-audio',source:'niche',id:track.id.replace(/^niche:/,''),title:track.title,artist:track.artist,duration:String(track.duration)});
export function createNicheMusic({request=fetch,now=Date.now}={}){
 const cache=new Map();
 async function catalog(query){
  const q=String(query||'').trim();if(!q||q.length>160)throw Error('Enter a music search up to 160 characters.');
  const hit=cache.get(q);if(hit?.until>now())return hit.job;
  const job=(async()=>{const r=await request(ORIGIN+'/api/music/search?'+new URLSearchParams({q,limit:'30'}),{headers:{Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(6500)});if(!r.ok||!/^application\/json/i.test(r.headers.get('content-type')||'')){await r.body?.cancel();throw Error('Niche Music is unavailable.')}const body=await r.text();if(body.length>2000000)throw Error('Niche Music returned too much data.');const data=JSON.parse(body);return {tracks:(Array.isArray(data.items)?data.items:[]).slice(0,60).map(nicheTrack).filter(Boolean),artists:[],releases:[]}})();
  cache.set(q,{job,until:now()+45000});if(cache.size>80)cache.delete(cache.keys().next().value);job.catch(()=>cache.delete(q));return job;
 }
 async function find(title,artist,duration){const data=await catalog((artist+' '+title).slice(0,160));const track=data.tracks.find(t=>alternativeMatch({title,artist,duration},{...t,id:t.id.slice(6)}));return track?{found:true,provider:'niche',title:track.title,artist:track.artist,duration:track.duration,url:nicheAudioURL(track)}:{found:false};}
 async function audio(req,res,id,metadata){
  const title=text(metadata?.title),artist=text(metadata?.artist),duration=Number(metadata?.duration);
  if(!validId(id)||!title||!artist||!Number.isFinite(duration)||duration<=0||duration>86400)throw Error('Invalid Niche recording.');
  let range;try{range=alternativeRange(req.headers?.range)}catch{res.statusCode=416;return res.end()}
  const [start,wantedEnd]=range.slice(6).split('-').map(Number);
  const url=ORIGIN+'/api/music/stream?'+new URLSearchParams({id,source:'ytm',title,artist,duration:String(duration)});
  const r=await requestMusicAsset(request,url,{method:req.method,headers:{Range:range},res,timeout:20000});
  const type=r.headers.get('content-type')||'',contentRange=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(r.headers.get('content-range')||'');
  const total=r.status===206&&contentRange?Number(contentRange[3]):Number(r.headers.get('content-length'));
  const end=Math.min(wantedEnd,total-1);
  if(![200,206].includes(r.status)||!/^audio\/(?:mpeg|mp4|aac|ogg|webm|flac|x-flac)(?:;|$)/i.test(type)||!Number.isSafeInteger(total)||total<=0||total>64000000||start>=total||(r.status===206&&(!contentRange||Number(contentRange[1])!==start||Number(contentRange[2])!==end))){await r.body?.cancel();throw Error('Niche audio could not start.');}
  res.statusCode=206;res.setHeader('Content-Type',type);res.setHeader('Content-Range',`bytes ${start}-${end}/${total}`);res.setHeader('Content-Length',String(end-start+1));res.setHeader('Accept-Ranges','bytes');res.setHeader('Cache-Control','private, max-age=60');
  if(req.method==='HEAD'){await r.body?.cancel();return res.end()}
  // This provider can ignore Range. Return only the requested bounded slice;
  // never buffer or send a full song through the hosted function.
  async function* slice(){const reader=r.body.getReader();let position=r.status===206?start:0;try{while(position<=end){const {done,value}=await reader.read();if(done)throw Error('Niche audio ended early');const next=position+value.byteLength;if(next>start)yield value.subarray(Math.max(0,start-position),Math.min(value.byteLength,end-position+1));position=next}}finally{await reader.cancel().catch(()=>{})}}
  const stream=Readable.from(slice());res.once?.('close',()=>stream.destroy());stream.on('error',()=>res.destroy()).pipe(res);
 }
 return {catalog,find,audio};
}
