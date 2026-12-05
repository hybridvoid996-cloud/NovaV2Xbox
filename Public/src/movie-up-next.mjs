export function createUpNextClock({now=Date.now,delay=8000,onNext=()=>{}}={}){
 let mode='idle',deadline=0,last={},autoplay=false;
 function snapshot(){const seconds=mode==='countdown'?Math.max(0,Math.ceil((deadline-now())/1000)):0;return {mode,seconds,fraction:mode==='countdown'?Math.max(0,Math.min(1,(deadline-now())/delay)):0,autoplay}}
 return {
  update(progress,enabled){last=progress||{};autoplay=enabled===true;if(['cancelled','complete'].includes(mode))return snapshot();
   if(last.ended){if(autoplay){if(mode!=='countdown'){mode='countdown';deadline=now()+delay}}else mode='preview'}
   else{deadline=0;mode=Number.isFinite(last.duration)&&last.duration>60&&Number.isFinite(last.currentTime)&&last.currentTime>=last.duration-20?'preview':'idle'}
   return snapshot();
  },
  tick(){if(mode==='countdown'&&now()>=deadline){mode='complete';onNext()}return snapshot()},
  cancel(){mode='cancelled';deadline=0;return snapshot()},
  get state(){return snapshot()}
 };
}

export function mountMovieUpNext(host,{episode,season,art,onNext,autoplay=()=>localStorage.getItem('nova-movie-autoplay')==='true'}){
 const doc=host.ownerDocument,card=doc.createElement('aside');card.className='nova-next-episode';card.hidden=true;card.setAttribute('aria-label','Next episode');
 const image=doc.createElement('img');image.className='nova-next-art';image.alt='';image.loading='lazy';image.decoding='async';image.onerror=()=>{image.remove();card.classList.add('without-art')};
 if(episode.still){image.src=art(episode.still.startsWith('/')?'https://image.tmdb.org/t/p/w780'+episode.still:episode.still);card.append(image)}else card.classList.add('without-art');
 const copy=doc.createElement('div');copy.className='nova-next-copy';
 const status=doc.createElement('p');status.className='nova-next-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 const title=doc.createElement('h3');title.textContent=episode.name||'Episode '+episode.number;
 const meta=doc.createElement('p');meta.className='nova-next-meta';meta.textContent='Season '+season+' · Episode '+episode.number+(episode.runtime?' · '+episode.runtime+' min':'');
 const actions=doc.createElement('div');actions.className='nova-next-actions';
 const play=doc.createElement('button');play.type='button';play.className='nova-next-play';play.textContent='Play now';
 const cancel=doc.createElement('button');cancel.type='button';cancel.className='nova-next-cancel';cancel.textContent='Cancel';cancel.setAttribute('aria-label','Cancel next episode');
 const bar=doc.createElement('div');bar.className='nova-next-progress';bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Time until next episode');bar.setAttribute('aria-valuemin','0');bar.setAttribute('aria-valuemax','8');const fill=doc.createElement('i');bar.append(fill);
 actions.append(play,cancel);copy.append(status,title,meta,actions);card.append(copy,bar);host.append(card);
 let timer,disposed=false,lastProgress={};
 const clock=createUpNextClock({onNext:()=>{stop();if(!disposed)onNext()}});
 function stop(){clearInterval(timer);timer=undefined}
 function render(state){if(disposed)return;card.hidden=!['preview','countdown'].includes(state.mode);const text=state.mode==='countdown'?'Next episode in '+state.seconds+'s':state.autoplay?'Up next · after this episode':'Up next';if(status.textContent!==text)status.textContent=text;bar.hidden=state.mode!=='countdown';fill.style.transform='scaleX('+state.fraction+')';bar.setAttribute('aria-valuenow',String(state.seconds));bar.setAttribute('aria-valuetext',text);if(state.mode==='countdown'&&!timer)timer=setInterval(()=>render(clock.tick()),100);else if(state.mode!=='countdown')stop()}
 const update=progress=>{lastProgress=progress||{};render(clock.update(lastProgress,autoplay()))};
 const preference=()=>update(lastProgress);host.addEventListener('nova-autoplay-change',preference);
 play.onclick=()=>{clock.cancel();stop();onNext()};cancel.onclick=()=>{render(clock.cancel());stop()};
 return {update,dispose(){disposed=true;stop();clock.cancel();host.removeEventListener('nova-autoplay-change',preference);card.remove()}};
}
