// One startup attempt per media element; never restart a viewer's paused video.
export function createMovieStartPlayback({root=document,now=Date.now,onBlocked=()=>{}}={}){
 const until=now()+60000,media=new WeakMap(),controls=new WeakSet();let stopped=false;
 const visible=node=>{const r=node.getBoundingClientRect?.();return !node.hidden&&(!r||r.width>=24&&r.height>=24)&&(!r||r.bottom>0&&r.right>0)};
 const selectors='#hk-cover,#sp-tab,.vjs-big-play-button,.jw-display-icon-container,.plyr__control--overlaid,button[aria-label="Play video" i],button[aria-label="Play" i]';
 function step(){
  if(stopped||root.documentElement?.dataset.novaMovieUserPaused==='true'||now()>until)return;
  const videos=[...root.querySelectorAll('video')].filter(visible);
  for(const video of videos){
   if(video.error||video.ended)continue;
   let state=media.get(video);if(!state){state={attempts:0,pending:false,played:false};media.set(video,state);video.addEventListener('playing',()=>{state.played=true});video.addEventListener('pause',()=>{if(state.played)stopped=true})}
   if(!video.paused){state.played=true;continue}
   if(state.played||state.pending||state.attempts>=2||video.readyState<1)continue;
   state.attempts++;state.pending=true;
   Promise.resolve().then(()=>video.play()).catch(error=>{if(error?.name==='NotAllowedError'){state.attempts=2;onBlocked()}}).finally(()=>{state.pending=false});
  }
  // Some providers create an empty video first and wait for their cover to be
  // pressed before attaching a stream. A loading stream must be left alone.
  if(videos.some(v=>!v.paused||v.readyState>=1||v.currentSrc||v.getAttribute?.('src')||v.querySelector?.('source[src]')))return;
  const control=[...root.querySelectorAll(selectors)].find(node=>visible(node)&&!controls.has(node));
  if(control){controls.add(control);control.click()}
 }
 return {step,stop(){stopped=true}};
}
