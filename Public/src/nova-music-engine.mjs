import {communityAudioURL,isCommunityAudio,isCommunityTrack} from './music-community.mjs?v=20261202-zenith1';
function isAbstractAudio(value){try{const u=new URL(value,'http://nova.local');return u.origin==='http://nova.local'&&u.pathname==='/api/soundcloud'&&u.searchParams.get('op')==='abs-audio'&&/^\d{1,20}$/.test(u.searchParams.get('id')||'')&&!!u.searchParams.get('title')&&!!u.searchParams.get('artist')}catch{return false}}
import {musicJSON} from './music-json.mjs?v=20261027-music332';
import {SoundCloudGuestPlayer} from './nova-music-guest.mjs?v=20261027-music332';
let hlsScript;
function loadHLS(){if(window.Hls)return Promise.resolve(window.Hls);return hlsScript??=new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='/vendor/hls-1.6.13.min.js';script.onload=()=>resolve(window.Hls);script.onerror=()=>{hlsScript=null;reject(Error('The audio player could not load. Please retry.'))};document.head.append(script)})}
export const isSoundCloud=t=>!!t&&/^sc:\d{1,20}$/.test(String(t.id));
export const isMusicTrack=t=>!!t&&/^(?:(?:sc|void|noah|abs|reading|zenith):\d{1,20}|(?:ach|tb|niche):[A-Za-z0-9_-]{11})$/.test(String(t.id));
const voidStream=t=>({track:t,url:'/api/soundcloud?op=alternate-audio&id='+t.id.slice(5),hls:false});
const directTrack=t=>/^(?:void|noah|ach|abs|reading|zenith|tb|niche):/.test(t.id);
const absStream=t=>({track:t,url:'/api/soundcloud?'+new URLSearchParams({op:'abs-audio',id:t.id.slice(4),title:t.title,artist:t.artist,duration:String(t.duration)}),hls:false});
const directStream=t=>isCommunityTrack(t)?{track:t,url:communityAudioURL(t),hls:false}:t.id.startsWith('abs:')?absStream(t):t.id.startsWith('ach:')?{track:t,url:'/api/soundcloud?op=ach-audio&id='+t.id.slice(4),hls:false}:t.id.startsWith('noah:')?{track:t,url:'/api/soundcloud?op=noah-audio&id='+t.id.slice(5),hls:false}:voidStream(t);
function preferredStream(track){const source=directTrack(track)?track:(track.sources||[]).find(s=>/^abs:\d{1,20}$/.test(s.id))||(track.sources||[]).find(s=>/^zenith:\d{1,16}$/.test(s.id))||(track.sources||[]).find(s=>/^void:\d{1,20}$/.test(s.id))||(track.sources||[]).find(s=>/^(?:ach|tb|niche):[A-Za-z0-9_-]{11}$/.test(s.id))||(track.sources||[]).find(s=>/^noah:\d{1,20}$/.test(s.id))||(track.sources||[]).find(isCommunityTrack);return source?{...directStream({...track,...source}),track,direct:true,provider:isCommunityTrack(source)?source.id.split(':')[0]:source.id.startsWith('abs:')?'abs':source.id.startsWith('ach:')?'ach':source.id.startsWith('noah:')?'noah':'void'}:null}
export function safeTrack(t){if(!isMusicTrack(t))throw Error('This saved song uses the previous music provider. Find its SoundCloud version to play it.');return t}
export function isIncompleteMusicAudio(expected,actual){
 expected=Number(expected);actual=Number(actual);
 if(!Number.isFinite(actual)||actual<=0||!Number.isFinite(expected)||expected<=0)return false;
 return (expected>=60&&actual<=45&&expected-actual>=20)||(expected>=90&&actual<expected*.6&&expected-actual>=45);
}
export class NovaMusicEngine extends EventTarget{
 constructor({request=fetch,audio=document.createElement('audio'),guestFactory=options=>new SoundCloudGuestPlayer(options),startupTimeout=6500,stallTimeout=3500}={}){super();this.startupTimeout=startupTimeout;this.stallTimeout=stallTimeout;this.guestFactory=guestFactory;this.intent=0;this.shouldPlay=false;this.audio=audio;this.request=(...args)=>request(...args);this.track=null;this.busy=false;this.error='';this.generation=0;this.audio.preload='auto';if(audio.ownerDocument?.body&&!audio.isConnected){audio.hidden=true;audio.ownerDocument.body.append(audio);this.attachedAudio=true;}this.audio.volume=.7;this.audio.setAttribute('aria-label','Nova Music audio');for(const name of ['loadedmetadata','play','playing','pause','timeupdate','durationchange','volumechange','waiting','stalled','canplay','ended','error'])audio.addEventListener(name,()=>{if(this.destroyed||this.guest)return;if(['loadedmetadata','durationchange','canplay','playing','ended'].includes(name)&&this.rejectPreview())return;if(name==='timeupdate'&&audio.readyState!==0&&Number.isFinite(audio.currentTime))this.lastPosition=audio.currentTime;if(name==='playing')this.busy=false;if(['waiting','stalled'].includes(name)&&this.shouldPlay){this.busy=true;this.watchPrimary()}if(name==='pause'&&this.shouldPlay&&!audio.ended&&audio.currentTime>.25){this.resumeBufferedPause();this.watchPrimary();}if(name==='error'&&audio.currentSrc&&!this.hls){if(!this.hasKnownAlternative()&&this.reconnectNative())return;const failedGeneration=this.generation;this.tryAlternative(this.track).then(found=>{if(!found&&failedGeneration===this.generation){this.error='The audio connection stopped. Use Retry to reconnect.';this.busy=false;this.emit()}}).catch(()=>{});return}this.emit();if(name==='timeupdate'&&this.audio.currentTime>(this.watchPosition||0)+.25){clearTimeout(this.primaryTimer);this.primaryTimer=null;this.busy=false;if(!audio.paused)this.error='';if(this.shouldPlay)this.watchPrimary()}if(name==='ended')this.dispatchEvent(new Event('ended'))});this.wakeListeners=new AbortController();if(typeof globalThis.addEventListener==='function'){globalThis.addEventListener('online',()=>this.wake('online'),{signal:this.wakeListeners.signal});globalThis.document?.addEventListener?.('visibilitychange',()=>{if(globalThis.document.visibilityState==='visible')this.wake('visible')},{signal:this.wakeListeners.signal})}}
 rejectPreview(actual=this.audio.duration,source=this.audio.currentSrc){
  if(!this.track||!isIncompleteMusicAudio(this.expectedDuration||this.track.duration,actual))return false;
  if(!source)return false;
  if(this.previewRejectedSource===source)return true;
  this.previewRejectedSource=source;const generation=this.generation,position=this.resumePosition();
  this.previewSwitch=true;if(this.guest)this.guest.pause();else this.audio.pause();this.busy=true;this.error='';clearTimeout(this.primaryTimer);this.primaryTimer=null;
  if(this.metadataListener)this.audio.removeEventListener('loadedmetadata',this.metadataListener);
  this.emit();
  Promise.resolve().then(()=>this.tryAlternative(this.track,{generation,position})).then(found=>{
   if(generation!==this.generation)return;
   this.previewSwitch=false;
   if(!found){this.previewUnavailable=true;this.busy=false;this.error='Only a short preview is available right now. Try again later or choose another song.';this.emit()}
  }).catch(()=>{if(generation===this.generation){this.previewSwitch=false;this.previewUnavailable=true;this.busy=false;this.error='A full-length recording could not be found. Try again later.';this.emit()}});
  return true;
 }
 resumePosition(){const current=this.snapshot.position;return current>0?current:Math.max(0,Number(this.lastPosition)||0)}
 hasKnownAlternative(){return (this.track?.sources||[]).some(source=>/^(?:(?:void|noah|abs|reading|zenith):\d{1,20}|(?:ach|tb|niche):[A-Za-z0-9_-]{11})$/.test(source.id)&&!this.attemptedProviders?.has(source.id.split(':')[0]))}
 reconnectNative(){
  const source=this.audio.currentSrc;
  if(!this.shouldPlay||!/^\/api\/soundcloud\?op=(?:alternate-audio|noah-audio)&id=\d{1,20}(?:&retry=\d{1,16})?$/.test(source.replace(globalThis.location?.origin||'',''))||(this.reconnects||0)>=2)return false;
  this.reconnects=(this.reconnects||0)+1;const generation=this.generation,position=this.resumePosition();
  this.busy=true;this.error='';this.emit();clearTimeout(this.reconnectTimer);
  this.reconnectTimer=setTimeout(()=>{if(generation!==this.generation||!this.shouldPlay)return;
   if(this.metadataListener)this.audio.removeEventListener('loadedmetadata',this.metadataListener);
   this.metadataListener=async()=>{if(generation!==this.generation)return;this.seek(position);this.busy=false;await this.startPlayback(generation)};
   this.audio.addEventListener('loadedmetadata',this.metadataListener,{once:true});this.audio.src=source.replace(/&retry=\d+$/,'')+'&retry='+(Date.now()+this.reconnects);this.audio.load();this.watchPrimary();
  },this.reconnects*500);this.reconnectTimer.unref?.();return true;
 }
 get snapshot(){const g=this.guest?.state;return {track:this.track,playing:g?g.playing:!this.audio.paused&&!this.audio.ended,busy:this.busy,error:this.error,position:g?g.position:Number(this.audio.currentTime)||0,duration:g?.duration||(Number.isFinite(this.audio.duration)?this.audio.duration:this.track?.duration||0),volume:this.audio.volume,provider:this.alternativeActive?(['abs','ach','noah','niche','zenith','tb','reading'].includes(this.alternativeProvider)?this.alternativeProvider:'alternative'):g?'soundcloud':'native',needsInteraction:!!g?.needsInteraction}}
 emit(){this.dispatchEvent(new Event('change'));this.healCheck()}
 // Auto-heal: if a song you are listening to drops (stalled stream, dead source, network blip),
 // reload it from the same position quickly instead of waiting for someone to press Retry.
 // Every reload re-tries every audio source. Prompts that need a click are left alone.
 healCheck(){
  if(this.destroyed)return;
  const now=Date.now(),s=this.snapshot;
  if(s.playing&&!this.busy&&!this.error){if(!this.healthyAt)this.healthyAt=now;else if(now-this.healthyAt>15000)this.healAttempts=0;return}
  this.healthyAt=0;
  if(!this.shouldPlay||!this.track||!this.error||this.healTimer||this.previewUnavailable||this.previewSwitch)return;
  if(/Press Play|Go\+|not support/i.test(this.error))return;
  const n=this.healAttempts||0;
  if(n>=6){if(!/keeps dropping/.test(this.error))this.error='Music keeps dropping. Check your connection, then press Retry.';return}
  if(globalThis.navigator?.onLine===false){this.error='Waiting for your connection to come back…';return}
  this.error='Reconnecting…';this.busy=true;
  this.healTimer=setTimeout(()=>{this.healTimer=null;if(!this.shouldPlay||!this.track)return;this.healAttempts=n+1;this.error='';this.retry().catch(()=>{})},[600,1500,3000,6000,10000,15000][n]);
  this.healTimer.unref?.();
 }
 // Back online or back on the tab: resume right away.
 wake(reason){
  if(this.destroyed||!this.shouldPlay||!this.track)return;
  const s=this.snapshot;
  if(s.playing&&!this.busy&&!this.audio.error){clearTimeout(this.healTimer);this.healTimer=null;this.error='';this.emit();return}
  if(/Press Play|Go\+|not support/i.test(this.error)||s.needsInteraction)return;
  if(this.error||(this.busy&&reason==='online')){clearTimeout(this.healTimer);this.healTimer=null;this.healAttempts=0;this.error='';this.retry().catch(()=>{});return}
  if(!s.playing&&!this.busy&&!this.guest)this.startPlayback().catch(()=>{});
 }
 // Resume a browser/provider pause without throwing away already buffered audio.
 // Source changes, user Pause and browser permission denials never enter here.
 resumeBufferedPause(){
  if(this.destroyed||!this.shouldPlay||!this.track||this.busy||this.error||this.previewSwitch||this.guest||this.audio.error||!(this.audio.readyState>=2)||!this.audio.currentSrc)return;
  const now=Date.now();if(this.unexpectedResumeAt&&now-this.unexpectedResumeAt<1500)return;
  this.unexpectedResumeAt=now;const generation=this.generation,intent=this.intent;
  Promise.resolve(this.playPending?.promise).then(()=>{if(!this.destroyed&&this.shouldPlay&&generation===this.generation&&intent===this.intent&&this.audio.paused)return this.startPlayback()}).catch(()=>{});
 }
 async startPlayback(generation=this.generation){if(generation!==this.generation||!this.shouldPlay)return;if(this.snapshot.playing&&!this.busy)return;if(this.playPending?.generation===generation)return this.playPending.promise;const intent=this.intent;const work=(async()=>{for(let attempt=0;attempt<2;attempt++){if(generation!==this.generation||intent!==this.intent||!this.shouldPlay)return;try{if(this.guest)this.guest.play();else await this.audio.play();if(generation===this.generation&&intent===this.intent)this.error='';return}catch(error){if(generation!==this.generation||intent!==this.intent||!this.shouldPlay)return;if(error.name==='AbortError'){if(attempt===0){await new Promise(resolve=>setTimeout(resolve,80));continue}this.error='Playback was interrupted. Press Play to try again.';}else {clearTimeout(this.primaryTimer);this.primaryTimer=null;this.error=error.name==='NotAllowedError'?'Press Play to enable audio in this browser.':'This track could not start. Use Retry or choose another song.';}this.busy=false;return}}})();this.playPending={generation,promise:work};try{await work}finally{if(this.playPending?.promise===work)this.playPending=null;if(generation===this.generation)this.emit()}}
 watchPrimary(){
  if(this.primaryTimer||!this.shouldPlay)return;
  const generation=this.generation,position=this.resumePosition();this.watchPosition=position;this.primaryTimer=setTimeout(()=>{this.primaryTimer=null;if(generation!==this.generation||!this.shouldPlay)return;if(this.snapshot.position>=position+.25){this.watchPrimary();return}if(this.alternativeActive){if(this.hasKnownAlternative()||!this.reconnectNative())this.tryAlternative(this.track,{generation,position}).then(found=>{if(!found&&generation===this.generation){this.busy=false;this.error='The audio connection is stalled. Press Retry to reconnect from this position.';this.emit()}}).catch(()=>{});return}this.tryAlternative(this.track,{generation,position}).then(found=>{if(!found&&generation===this.generation&&this.shouldPlay){this.busy=false;this.error='Playback stopped, and no matching alternative is available. Press Retry to reconnect.';this.emit()}}).catch(()=>{})},position>.25?this.stallTimeout:this.hasKnownAlternative()?Math.min(3000,this.startupTimeout):this.startupTimeout);this.primaryTimer.unref?.();
 }
 tryAlternative(track,{generation=this.generation,position=this.resumePosition()}={}){
  if(generation!==this.generation||!track)return Promise.resolve(false);
  if(this.fallbackGeneration===generation&&this.fallbackWork)return this.fallbackWork;
  this.attemptedProviders ||= new Set();
  if(this.attemptedProviders.size>=8)return Promise.resolve(false);
  this.fallbackGeneration=generation;clearTimeout(this.primaryTimer);this.primaryTimer=null;
  const work=(async()=>{let chosenProvider;this.busy=true;this.error='';this.emit();try{
   const query=new URLSearchParams({op:'fallback',id:String(track.id||''),title:track.title||'',artist:track.artist||'',duration:String(track.duration||this.snapshot.duration||0),exclude:[...this.attemptedProviders].join(',')});
   const known=(track.sources||[]).find(source=>/^(?:(?:void|noah|abs|reading|zenith):\d{1,20}|(?:ach|tb|niche):[A-Za-z0-9_-]{11})$/.test(source.id)&&!this.attemptedProviders.has(source.id.split(':')[0]));const data=known?{found:true,url:isCommunityTrack(known)?communityAudioURL({...track,...known}):known.id.startsWith('abs:')?absStream({...track,id:known.id}).url:'/api/soundcloud?op='+(known.id.startsWith('ach:')?'ach-audio':known.id.startsWith('noah:')?'noah-audio':'alternate-audio')+'&id='+known.id.split(':')[1]}:await musicJSON(this.request,'/api/soundcloud?'+query,{signal:AbortSignal.any([this.abort.signal,AbortSignal.timeout(10000)])});
   if(generation!==this.generation)return false;
   if(this.snapshot.playing&&this.snapshot.position>Number(position||0)+.25){this.fallbackGeneration=null;this.busy=false;this.emit();return true}
   if(data.found===false)for(const provider of ['void','noah','ach','abs','sc','reading','tb','zenith'])this.attemptedProviders.add(provider);const publicCopy=data.provider==='sc'&&/^\/api\/soundcloud\?op=asset&url=https%3A%2F%2F/i.test(data.url||'');if(!data.found||(!publicCopy&&!isCommunityAudio(data.url)&&!isAbstractAudio(data.url)&&!/^\/api\/soundcloud\?op=(?:(?:alternate-audio|noah-audio)&id=\d{1,20}|ach-audio&id=[A-Za-z0-9_-]{11})$/.test(data.url)))throw Error('No matching alternative audio.');
   const provider=chosenProvider=publicCopy?'sc':isCommunityAudio(data.url)?new URL(data.url,'http://nova.local').searchParams.get('source'):isAbstractAudio(data.url)?'abs':data.url.includes('op=ach-audio')?'ach':data.url.includes('op=noah-audio')?'noah':'void';
   if(this.attemptedProviders.has(provider))throw Error('This audio route already failed.');
   this.attemptedProviders.add(provider);this.alternativeProvider=provider;this.reconnects=0;
   this.alternativeActive=true;this.hls?.destroy();this.hls=null;this.guest?.destroy();this.guest=null;this.idleGuest?.destroy();this.idleGuest=null;this.playPending=null;
   if(this.metadataListener)this.audio.removeEventListener('loadedmetadata',this.metadataListener);
   this.audio.pause();this.audio.removeAttribute('src');this.audio.load();
   this.metadataListener=async()=>{if(generation!==this.generation||this.rejectPreview())return;this.busy=false;const start=typeof position==='function'?position():position;if(start>0)this.seek(start);if(this.shouldPlay)await this.startPlayback(generation);this.emit()};
   this.audio.addEventListener('loadedmetadata',this.metadataListener,{once:true});if(data.hls&&!this.audio.canPlayType('application/vnd.apple.mpegurl')){const Hls=await loadHLS();if(generation!==this.generation)return false;if(!Hls?.isSupported())throw Error('Unsupported public audio format.');const hls=this.hls=new Hls({enableWorker:true,maxBufferLength:30});hls.on(Hls.Events.MEDIA_ATTACHED,()=>hls.loadSource(data.url));hls.on(Hls.Events.ERROR,(_,event)=>{if(event.fatal&&generation===this.generation)this.tryAlternative(track,{generation,position:this.resumePosition()}).catch(()=>{})});hls.attachMedia(this.audio)}else this.audio.src=data.url;this.watchPrimary();this.emit();return true;
  }catch{if(generation===this.generation){if(chosenProvider)this.attemptedProviders.add(chosenProvider)}if(generation===this.generation&&!this.guest){this.busy=false;this.error='This song could not play, and no matching alternative is available. Use Retry or choose another song.';this.emit()}return false}})();
  this.fallbackWork=work;work.finally(()=>{if(this.fallbackWork===work){this.fallbackWork=null;this.fallbackGeneration=null}});return work;
 }
 prepare(track){
  if(!isMusicTrack(track)||track.id===this.track?.id)return Promise.resolve(null);
  if(this.prepared?.id===track.id&&Date.now()-this.prepared.at<45000)return this.prepared.promise;
  this.prepared?.abort.abort();const abort=new AbortController(),entry={id:track.id,at:Date.now(),abort};this.prepared=entry;
  const known=preferredStream(track);if(known){entry.promise=Promise.resolve(known);return entry.promise}
  entry.promise=musicJSON(this.request,'/api/soundcloud?op=stream&id='+encodeURIComponent(track.id),{signal:AbortSignal.any([abort.signal,AbortSignal.timeout(25000)])}).then(data=>{if(data.hls)loadHLS().catch(()=>{});return data}).catch(()=>null);
  return entry.promise;
 }
 async load(track,{play=true,position=0}={}){safeTrack(track);this.busy=true;this.expectedDuration=Number(track.duration)||0;this.previewRejectedSource=null;this.previewUnavailable=false;this.previewSwitch=false;if(this.track?.id!==track.id){this.healAttempts=0;clearTimeout(this.healTimer);this.healTimer=null}this.lastPosition=typeof position==='number'?Math.max(0,position):0;if(this.track?.id!==track.id)this.reconnects=0;const generation=++this.generation;clearTimeout(this.reconnectTimer);clearTimeout(this.primaryTimer);this.primaryTimer=null;this.alternativeActive=false;this.alternativeProvider=null;this.attemptedProviders=new Set();this.fallbackWork=null;this.fallbackGeneration=null;this.intent++;this.abort?.abort();this.abort=new AbortController();this.hls?.destroy();this.hls=null;this.guest?.pause();this.idleGuest=this.guest||this.idleGuest;this.guest=null;this.playPending=null;if(this.metadataListener)this.audio.removeEventListener('loadedmetadata',this.metadataListener);this.audio.pause();this.audio.removeAttribute('src');this.audio.load();this.track=track;this.shouldPlay=play;this.watchPrimary();this.busy=true;this.error='';this.emit();try{let data=preferredStream(track);this.alternativeActive=!!data;if(data){this.alternativeProvider=data.provider;this.attemptedProviders.add(this.alternativeProvider);}const prepared=this.prepared;if(!data&&prepared?.id===track.id&&Date.now()-prepared.at<45000){this.prepared=null;data=await prepared.promise}if(generation!==this.generation)return;if(!data){data=await musicJSON(this.request,'/api/soundcloud?op=stream&id='+encodeURIComponent(track.id),{signal:AbortSignal.any([this.abort.signal,AbortSignal.timeout(25000)]),shouldRetry:()=>generation===this.generation&&!this.alternativeActive});}if(generation!==this.generation||(this.alternativeActive&&!data.direct))return;if(data.mode!=='soundcloud'&&(typeof data.url!=='string'||!/^\/(?!\/)/.test(data.url)))throw Error('No working music stream was returned. Please retry.');this.track={...track,...data.track};const start=async()=>{if(generation!==this.generation||(this.alternativeActive&&!data.direct)||(!this.guest&&this.audio.readyState>=1&&this.rejectPreview()))return;const startAt=typeof position==='function'?position():position;if(startAt>0)this.seek(startAt);this.busy=false;if(this.shouldPlay)await this.startPlayback(generation);this.emit()};
 if(data.mode==='soundcloud'){let fastTimer;const fallback=this.tryAlternative(this.track,{generation,position});const fast=data.restricted?await fallback:await Promise.race([fallback,new Promise(resolve=>{fastTimer=setTimeout(()=>resolve(false),150)})]);clearTimeout(fastTimer);if(fast||this.alternativeActive)return;if(data.restricted)throw Error('This recording requires SoundCloud Go+. No matching public recording was found on Noah, Void or SoundCloud.');if(generation!==this.generation)return;this.error='';this.busy=true;const guest=this.guest=this.idleGuest||this.guestFactory({mount:this.providerMount||document.body});this.idleGuest=null;guest.addEventListener('change',()=>{if(generation!==this.generation||guest!==this.guest)return;if(this.rejectPreview(guest.state.duration,'guest:'+data.widgetURL))return;if(guest.state.position>0)this.lastPosition=guest.state.position;if(guest.state.playing&&guest.state.position>(this.watchPosition||0)+.25){clearTimeout(this.primaryTimer);this.primaryTimer=null;this.busy=false;this.watchPrimary()}this.error=guest.state.needsInteraction?'Press Play in the SoundCloud player below to start this song.':'';this.emit()},{signal:this.abort.signal});guest.addEventListener('ended',()=>{if(generation===this.generation&&!this.rejectPreview(guest.state.duration,'guest:'+data.widgetURL))this.dispatchEvent(new Event('ended'))},{signal:this.abort.signal});guest.addEventListener('error',()=>{if(generation===this.generation)this.tryAlternative(this.track,{generation,position:this.resumePosition()}).catch(()=>{})},{signal:this.abort.signal});await guest.load(data.widgetURL);if(generation!==this.generation||this.alternativeActive)return;guest.volume(this.audio.volume);await start();return}

 this.idleGuest?.destroy();this.idleGuest=null;
 const mseHLS=data.hls&&(typeof globalThis.MediaSource!=='undefined'||typeof globalThis.ManagedMediaSource!=='undefined');if(data.hls&&(mseHLS||!this.audio.canPlayType('application/vnd.apple.mpegurl'))){const Hls=await loadHLS();if(generation!==this.generation)return;if(!Hls?.isSupported()){if(this.audio.canPlayType('application/vnd.apple.mpegurl')){this.audio.src=data.url;this.metadataListener=start;this.audio.addEventListener('loadedmetadata',start,{once:true});if(this.shouldPlay)this.startPlayback(generation);return}throw Error('This browser does not support this audio format.');}const hls=this.hls=new Hls({enableWorker:true,maxBufferLength:45,maxMaxBufferLength:90,backBufferLength:20,manifestLoadingMaxRetry:4,fragLoadingMaxRetry:4});hls.on(Hls.Events.MEDIA_ATTACHED,()=>hls.loadSource(data.url));hls.on(Hls.Events.MANIFEST_PARSED,start);let recovered=false;hls.on(Hls.Events.ERROR,(_,event)=>{if(!event.fatal||generation!==this.generation||this.alternativeActive)return;if(event.type===Hls.ErrorTypes.MEDIA_ERROR&&!recovered){recovered=true;hls.recoverMediaError();return}hls.stopLoad();this.tryAlternative(this.track,{generation,position:this.resumePosition()}).catch(()=>{})});hls.attachMedia(this.audio)}else{this.audio.src=data.url;this.metadataListener=start;this.audio.addEventListener('loadedmetadata',start,{once:true});if(this.shouldPlay)this.startPlayback(generation)}
 }catch(error){if(error.name==='AbortError'||generation!==this.generation||this.alternativeActive)return;if(await this.tryAlternative(track,{generation,position}))return;if(generation!==this.generation)return;this.guest?.destroy();this.guest=null;this.idleGuest?.destroy();this.idleGuest=null;this.busy=false;this.error=error.message;this.emit();throw error}}
 async setPlaying(playing){if(playing&&this.shouldPlay&&this.playPending)return this.playPending.promise;this.shouldPlay=!!playing;this.intent++;this.error='';if(!playing){clearTimeout(this.primaryTimer);this.primaryTimer=null;this.busy=false;this.playPending=null;if(this.guest)this.guest.pause();else this.audio.pause();this.emit();return}if(this.busy&&!this.guest&&!this.audio.currentSrc)return;return this.startPlayback()}
 toggle(){if(!this.track)return Promise.resolve();return this.setPlaying(this.busy||this.playPending?!this.shouldPlay:!this.snapshot.playing)}
 pause(){return this.setPlaying(false)}
 seek(value){const max=this.snapshot.duration;const next=Math.max(0,Math.min(max||86400,Number(value)||0));this.lastPosition=next;if(this.guest)this.guest.seek(next);else try{this.audio.currentTime=next}catch{}this.emit()}
 volume(value){this.audio.volume=Math.max(0,Math.min(1,Number(value)||0));this.guest?.volume(this.audio.volume);this.emit()}
 retry(){this.reconnects=0;return this.track?this.load(this.track,{position:this.resumePosition()}):Promise.resolve()}
 destroy(){this.destroyed=true;this.shouldPlay=false;clearTimeout(this.healTimer);this.healTimer=null;this.wakeListeners?.abort();clearTimeout(this.reconnectTimer);clearTimeout(this.primaryTimer);this.primaryTimer=null;this.generation++;this.intent++;this.abort?.abort();this.prepared?.abort.abort();this.prepared=null;this.idleGuest?.destroy();this.idleGuest=null;this.guest?.destroy();this.guest=null;this.hls?.destroy();if(this.metadataListener)this.audio.removeEventListener('loadedmetadata',this.metadataListener);this.audio.pause();this.audio.removeAttribute('src');this.audio.load();if(this.attachedAudio)this.audio.remove()}
}
