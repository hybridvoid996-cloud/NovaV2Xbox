import {createWatchedLive} from './movie-watched-live.mjs?v=20261123-watched1';
import {mountNovaMovieControls} from './movie-nova-controls.mjs?v=20261122-audio9';

let hlsLibrary;
function loadHls() {
 if (window.Hls) return Promise.resolve(window.Hls);
 return hlsLibrary ||= new Promise((resolve, reject) => {
  const script = document.createElement('script');
  script.src = '/vendor/hls-1.6.13.min.js';
  script.onload = () => resolve(window.Hls);
  script.onerror = () => { hlsLibrary = undefined; script.remove(); reject(Error('Live player could not load.')); };
  document.head.append(script);
 });
}

export function mountMovieLiveTv(container, request) {
 const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
 };
 const lifecycle = new AbortController();
 const stage = element('section', '', 'nova-video-stage cinema-live-player');
 const video = element('video');
 video.hidden = true;
 video.playsInline = true;
 const message = element('p', 'Loading channel guide…', 'cinema-live-status');
 message.setAttribute('role', 'status');
 const title = element('h2', 'All channels');const notice=element('p','','cinema-live-notice');
 const search = element('input');
 search.type = 'search';
 search.placeholder = 'Find a channel or show';
 search.setAttribute('aria-label', search.placeholder);
 const group = element('select');
 group.setAttribute('aria-label', 'Channel category');
 const list = element('div', '', 'cinema-live-list');
 const filters = element('div', '', 'cinema-live-filters');
 const retry = element('button', 'Retry', 'cinema-info');
 retry.type = 'button';
 retry.hidden = true;
 stage.append(video, message, retry);
 filters.append(search, group);
 const intro=element('header','','nova-live-intro');intro.append(element('span','NOVA LIVE','cinema-eyebrow'),element('h2','On right now.','nova-live-heading'));const count=element('p','Connecting to the channel guide…');intro.append(count);const selectedInfo=element('aside','','nova-live-now'),playerRow=element('div','','nova-live-row'),categoryChips=element('nav','','nova-live-categories');categoryChips.setAttribute('aria-label','Live TV categories');playerRow.append(stage,selectedInfo);const guideHeader=element('div','','nova-live-guide-header');guideHeader.append(title,filters);container.append(intro,notice,playerRow,guideHeader,categoryChips,list);
 const controls = mountNovaMovieControls(stage,undefined,{videoOnly:false});
 const watchedControls=mountNovaMovieControls(stage,undefined);
 const provider=element('select');provider.setAttribute('aria-label','Live TV provider');provider.append(new Option('All providers',''),new Option('Watched','Watched'),new Option('Nocturne','Nocturne'),new Option('Public broadcasters','Public'));
 filters.append(provider);
 const connect=element('button','Connect Watched','nova-live-connect');connect.type='button';intro.append(connect);
 let nocturneChannels=[],watchedChannels=[];
 const watched=createWatchedLive(stage,{onGuide:items=>{watchedChannels=items;mergeGuide();connect.textContent='Reconnect Watched'},onStatus:text=>{if(watchedActive){message.textContent=text;message.hidden=!text}},onMedia:media=>{if(watchedActive){watchedControls.attach(media);if(media)message.hidden=true}}});
 let watchedActive=false;
 connect.onclick=()=>{resetPlayback();watchedActive=true;selected=undefined;paintNow();render();message.hidden=false;watched.connect()};
 function mergeGuide(){channels=[...watchedChannels,...nocturneChannels];const old=group.value;group.replaceChildren(new Option('All categories',''),...[...new Set(channels.map(c=>c.group))].sort().map(n=>new Option(n,n)));group.value=old;count.textContent=channels.length+' channels · '+new Set(channels.map(c=>c.source)).size+' connected sources';categoryChips.replaceChildren();for(const name of ['',...new Set(channels.map(c=>c.group))]){const chip=element('button',name||'All');chip.type='button';chip.setAttribute('aria-pressed',String(name===group.value));chip.onclick=()=>{group.value=name;limit=60;for(const b of categoryChips.children)b.setAttribute('aria-pressed',String(b===chip));render()};categoryChips.append(chip)}render();}
 let channels = [], selected, pending, hls,limit=60;const more=element('button','Show more channels','cinema-load-more');more.type='button';more.hidden=true;more.onclick=()=>{limit+=60;render()};container.append(more);const time=value=>value?new Date(value*1000).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';const progress=show=>show?.start&&show?.end?Math.max(0,Math.min(1,(Date.now()/1000-show.start)/(show.end-show.start))):null;function logo(channel){const box=element('span','','nova-live-logo');if(channel.logo){const img=element('img');img.src=channel.logo;img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>{img.remove();box.textContent=channel.name.slice(0,2).toUpperCase()};box.append(img)}else box.textContent=channel.name.slice(0,2).toUpperCase();return box}function paintNow(){selectedInfo.replaceChildren();if(!selected)return;selectedInfo.append(logo(selected),element('small',[selected.group,selected.number?'CH '+selected.number:''].filter(Boolean).join(' · ')),element('h2',selected.name),element('span','LIVE NOW','nova-live-label'),element('h3',selected.now?.title||'Live programming'));if(selected.now?.start)selectedInfo.append(element('p',time(selected.now.start)+(selected.now.end?' – '+time(selected.now.end):'')));const value=progress(selected.now);if(value!==null){const meter=element('progress');meter.max=1;meter.value=value;meter.setAttribute('aria-label','Current programme progress');selectedInfo.append(meter)}if(selected.next)selectedInfo.append(element('small','UP NEXT · '+time(selected.next.start)),element('p',selected.next.title));if(selected.description)selectedInfo.append(element('p',selected.description,'nova-live-description'))}
 async function read(query, signal) {
  const response = await request('/api/movies?' + query, {signal});
  const payload = await response.json();
  if (!response.ok) throw Error(payload.error || 'Live TV could not connect.');
  return payload;
 }
 function resetPlayback() {
  pending?.abort();
  watchedActive=false;watched.hide();watchedControls.attach(undefined);
  hls?.destroy();
  hls = undefined;
  controls.attach(undefined);
  video.pause();
  video.removeAttribute('src');
  video.load();
  video.hidden = true;
 }
 async function play(channel) {
  resetPlayback();
  selected = channel;try{localStorage.setItem('nova-live-channel',channel.id)}catch{}
  paintNow();render();
  retry.hidden = true;
  message.hidden = false;
  message.textContent = 'Connecting to ' + channel.name + '…';
  if(channel.source==='Watched'){watchedActive=true;watched.play(channel);return;}
  const job = pending = new AbortController();
  let retries=0;const fail = error => {
   if (job.signal.aborted) return;
   resetPlayback();
   message.hidden = false;
   message.textContent = error.message;
   retry.hidden = false;
  };
  const deadline = setTimeout(() => fail(Error('This channel took too long to start.')), 18000);
  let lastTime=-1,lastAdvance=Date.now(),recovering=false;const watchdog=setInterval(()=>{if(job.signal.aborted||document.visibilityState==='hidden')return;if(video.currentTime!==lastTime){lastTime=video.currentTime;lastAdvance=Date.now();if(recovering){message.hidden=true;recovering=false}}else if(!video.paused&&Date.now()-lastAdvance>10000){if(retries++>=2){fail(Error('The broadcast stopped sending video. Retry for a fresh connection.'));return}recovering=true;message.hidden=false;message.textContent='Broadcast interrupted · reconnecting…';lastAdvance=Date.now();if(hls){hls.startLoad(-1);if(Number.isFinite(hls.liveSyncPosition))video.currentTime=hls.liveSyncPosition}else{video.load();video.play().catch(()=>{})}}},2000);job.signal.addEventListener('abort',()=>{clearTimeout(deadline);clearInterval(watchdog)},{once:true});
  try {
   const {url} = await read('op=live-play&id=' + encodeURIComponent(channel.id), job.signal);
   if (job.signal.aborted) return;
   const Hls = await loadHls().catch(()=>null);
   if (job.signal.aborted) return;
   video.addEventListener('canplay', () => {
    clearTimeout(deadline);
    message.hidden = true;
    video.hidden = false;
    controls.attach(video);
    video.play().catch(() => {video.muted=true;video.play().catch(()=>{});});
   }, {once: true, signal: job.signal});
   video.addEventListener('error', () => {if(hls&&retries++<2){hls.recoverMediaError();return}fail(Error('The broadcast could not be decoded. Retry to reconnect to a fresh stream.'))}, {signal: job.signal});
   if (Hls?.isSupported?.()) {
    hls = new Hls({liveSyncDurationCount:3,maxBufferLength:25,backBufferLength:20,startLevel:0,capLevelToPlayerSize:true,maxFragLookUpTolerance:0.3});
    hls.on(Hls.Events.ERROR, (_, event) => { if(event.fatal){if(retries++<2){if(event.type===Hls.ErrorTypes.MEDIA_ERROR)hls?.recoverMediaError();else hls?.startLoad()}else fail(Error('This channel is not streaming right now. Try another channel or retry.'));} });
    hls.attachMedia(video);
    hls.loadSource(url);
   } else video.src = url;
  } catch (error) { fail(error); }
 }
 function render() {
  const query = search.value.trim().toLowerCase();
  const matches = channels.filter(channel =>
   (!provider.value || channel.source===provider.value) &&
   (!group.value || channel.group === group.value) &&
   [channel.name, channel.now?.title, channel.next?.title].some(value => value?.toLowerCase().includes(query))
  );
  const fragment = document.createDocumentFragment();
  title.textContent=(group.value||'All channels')+' · '+matches.length;more.hidden=matches.length<=limit;for (const channel of matches.slice(0,limit)) {
   const button = element('button', '', 'cinema-live-channel');
   button.type = 'button';
   button.setAttribute('aria-pressed', String(channel === selected));
   const copy=element('div','','nova-live-channel-copy');copy.append(element('strong',channel.name),element('span',channel.now?.title||'Live programming'),element('small',channel.source||'Nocturne')); const value=progress(channel.now);if(value!==null){const meter=element('progress');meter.max=1;meter.value=value;meter.setAttribute('aria-label','Programme progress');copy.append(meter)}if(channel.next?.title)copy.append(element('small','Next '+time(channel.next.start)+' · '+channel.next.title));button.append(logo(channel),copy);
   button.onclick = () => play(channel);
   fragment.append(button);
  }
  if (!matches.length && channels.length) fragment.append(element('p', 'No matching channels.'));
  list.replaceChildren(fragment);
 }
 async function load() {
  retry.hidden = true;
  message.textContent = 'Loading channel guide…';
  try {
   const guide = await read('op=live-guide', lifecycle.signal);
   if (lifecycle.signal.aborted) return;
   nocturneChannels=guide.channels.map(c=>({...c,source:c.id.startsWith('public-')?'Public':'Nocturne'}));mergeGuide();if(selected){selected=channels.find(c=>c.id===selected.id)||selected;paintNow()}notice.textContent=guide.notice||'';
   
   message.textContent = channels.length ? 'Choose a channel to watch.' : 'No channels are available right now.';
   render();if(!selected&&!watchedActive){let saved;try{saved=localStorage.getItem('nova-live-channel')}catch{}const first=channels.find(c=>c.id===saved)||channels.find(c=>/NFL Channel|France 24/i.test(c.name))||channels[0];if(first)play(first)}
  } catch (error) {
   if (lifecycle.signal.aborted) return;
   message.textContent = error.message;
   retry.hidden = false;
  }
 }
 retry.onclick = () => selected ? play(selected) : load();
 provider.onchange = search.oninput = group.onchange = ()=>{limit=60;render()};const refresh=setInterval(()=>{if(document.visibilityState==='visible')load()},180000);
 load();
 return () => { clearInterval(refresh);lifecycle.abort(); resetPlayback();watched.dispose();watchedControls.dispose(); controls.dispose(); };
}

