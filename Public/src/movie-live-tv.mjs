import {createLiveResolver} from './movie-live-resolver.mjs';
import {liveFallback,guideCategory} from './movie-live-guide.mjs';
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

export function mountMovieLiveTv(container, request,{initialProvider='',initialCategory=''}={}) {
 const element = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
 };
 const lifecycle = new AbortController();
 const hlsReady=loadHls().catch(()=>null);
 const resolveLive=createLiveResolver(id=>read('op=live-play&id='+encodeURIComponent(id),lifecycle.signal));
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
 const intro=element('header','','nova-live-intro');intro.append(element('span','NOVA LIVE','cinema-eyebrow'),element('h2','On right now.','nova-live-heading'));const count=element('p','Connecting to the channel guide…');intro.append(count);const selectedInfo=element('aside','','nova-live-now'),playerRow=element('div','','nova-live-row'),categoryChips=element('nav','','nova-live-categories');categoryChips.setAttribute('aria-label','Live TV categories');const screen=element('div','','nl-screen'),featured=element('aside','','nl-featured');screen.append(stage,selectedInfo);playerRow.append(screen,featured);const guideHeader=element('div','','nova-live-guide-header');guideHeader.append(title);const guide=element('section','','nl-guide'),sidebar=element('aside','','nl-sidebar'),content=element('div','','nl-channel-area');sidebar.append(filters,categoryChips);content.append(guideHeader,list);guide.append(sidebar,content);container.append(intro,notice,playerRow,guide);container.classList.add('nl-live-tv');
 const controls = mountNovaMovieControls(stage,undefined,{videoOnly:false});
 const provider=element('select');provider.setAttribute('aria-label','Live TV provider');provider.append(new Option('All providers',''),new Option('Nocturne','Nocturne'),new Option('YouShows','YouShows'),new Option('Public broadcasters','Public'));
 provider.value=initialProvider;filters.append(provider);
 let guideInitialized=false,nocturneChannels=[],onlyFavorites=false,sortMode='az';const attempted=new Set();let favorites=new Set();try{favorites=new Set(JSON.parse(localStorage.getItem('nova-live-favorites')||'[]'))}catch{}const sort=element('select');sort.setAttribute('aria-label','Sort live channels');sort.append(new Option('A–Z','az'),new Option('On now first','now'));sort.onchange=()=>{sortMode=sort.value;render()};guideHeader.append(sort);
 function mergeGuide(){const previousCategory=guideInitialized?group.value:initialCategory;guideInitialized=true;channels=[...new Map(nocturneChannels.map(c=>[c.id,c])).values()];count.textContent=channels.length.toLocaleString()+' channels · your live lineup';group.replaceChildren(new Option('All categories',''),...['sports','news','movies','kids','music','entertainment'].map(n=>new Option(n,n)));group.value=previousCategory;categoryChips.replaceChildren();for(const [value,label]of [['','All channels'],['favorites','Favorites'],['sports','Sports'],['news','News'],['movies','Movies'],['kids','Kids & family'],['music','Music'],['entertainment','Entertainment']]){const chip=element('button');chip.type='button';chip.dataset.category=value;const labelNode=element('span',label),amount=element('span','','nl-category-count');chip.append(labelNode,amount);chip.onclick=()=>{onlyFavorites=value==='favorites';group.value=onlyFavorites?'':value;limit=60;render()};categoryChips.append(chip)}render();}

 let channels = [], selected, pending, hls,limit=60;const more=element('button','Show more channels','cinema-load-more');more.type='button';more.hidden=true;more.onclick=()=>{limit+=60;render()};content.append(more);const time=value=>value?new Date(value*1000).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';const progress=show=>show?.start&&show?.end?Math.max(0,Math.min(1,(Date.now()/1000-show.start)/(show.end-show.start))):null;function logo(channel){const box=element('span','','nova-live-logo');if(channel.logo){const img=element('img');img.src=channel.logo;img.alt='';img.loading='lazy';img.decoding='async';img.onerror=()=>{img.remove();box.textContent=channel.name.slice(0,2).toUpperCase()};box.append(img)}else box.textContent=channel.name.slice(0,2).toUpperCase();return box}function paintNow(){selectedInfo.replaceChildren();if(!selected)return;selectedInfo.append(logo(selected),element('small',[selected.group,selected.number?'CH '+selected.number:''].filter(Boolean).join(' · ')),element('h2',selected.name),element('span','LIVE NOW','nova-live-label'),element('h3',selected.now?.title||'Live programming'));if(selected.now?.start)selectedInfo.append(element('p',time(selected.now.start)+(selected.now.end?' – '+time(selected.now.end):'')));const value=progress(selected.now);if(value!==null){const meter=element('progress');meter.max=1;meter.value=value;meter.setAttribute('aria-label','Current programme progress');selectedInfo.append(meter)}if(selected.next)selectedInfo.append(element('small','UP NEXT · '+time(selected.next.start)),element('p',selected.next.title));if(selected.description)selectedInfo.append(element('p',selected.description,'nova-live-description'))}
 async function read(query, signal) {
  const response = await request('/api/movies?' + query, {signal});
  const payload = await response.json();
  if (!response.ok) throw Error(payload.error || 'Live TV could not connect.');
  return payload;
 }
 function resetPlayback() {
  pending?.abort();
  hls?.destroy();
  hls = undefined;
  controls.attach(undefined);
  video.pause();
  video.removeAttribute('src');
  video.load();
  video.hidden = true;
 }
 async function play(channel,{recovering:retryingSource=false}={}) {
  if(!retryingSource)attempted.clear();attempted.add(channel.id);resetPlayback();
  selected = channel;try{localStorage.setItem('nova-live-channel',channel.id)}catch{}
  paintNow();render();
  retry.hidden = true;
  message.hidden = false;
  message.textContent = 'Connecting to ' + channel.name + '…';
  const job = pending = new AbortController();
  let retries=0;const fail = error => {
   if (job.signal.aborted) return;
   const alternative=attempted.size<3?liveFallback(channel,channels,attempted):null;resetPlayback();if(alternative){message.hidden=false;message.textContent='Trying another available source…';play(alternative,{recovering:true});return;}
   message.hidden = false;
   message.textContent = error.message+' Try another channel or retry this broadcast.';
   retry.hidden = false;
  };
  const deadline = setTimeout(() => fail(Error('This channel took too long to start.')), 14000);
  let lastTime=-1,lastAdvance=Date.now(),recovering=false;const watchdog=setInterval(()=>{if(job.signal.aborted||document.visibilityState==='hidden')return;if(video.currentTime!==lastTime){lastTime=video.currentTime;lastAdvance=Date.now();if(recovering){message.hidden=true;recovering=false}}else if(!video.paused&&Date.now()-lastAdvance>10000){if(retries++>=2){fail(Error('The broadcast stopped sending video. Retry for a fresh connection.'));return}recovering=true;message.hidden=false;message.textContent='Broadcast interrupted · reconnecting…';lastAdvance=Date.now();if(hls){hls.startLoad(-1);if(Number.isFinite(hls.liveSyncPosition))video.currentTime=hls.liveSyncPosition}else{video.load();video.play().catch(()=>{})}}},2000);job.signal.addEventListener('abort',()=>{clearTimeout(deadline);clearInterval(watchdog)},{once:true});
  try {
   const [{url},Hls]=await Promise.all([resolveLive(channel.id),hlsReady]);
   message.textContent='Loading video for '+channel.name+'…';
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
    hls = new Hls({liveSyncDurationCount:3,maxBufferLength:15,backBufferLength:10,startLevel:0,capLevelToPlayerSize:true,maxFragLookUpTolerance:0.3,manifestLoadingTimeOut:6000,manifestLoadingMaxRetry:1,levelLoadingTimeOut:6000,levelLoadingMaxRetry:1,fragLoadingTimeOut:8000,fragLoadingMaxRetry:1});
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
   guideCategory(channel.group,group.value) && (!onlyFavorites||favorites.has(channel.id)) &&
   [channel.name, channel.now?.title, channel.next?.title].some(value => value?.toLowerCase().includes(query))
  );
  count.textContent=(provider.value||'All providers')+' · '+channels.filter(c=>!provider.value||c.source===provider.value).length.toLocaleString()+' channels';matches.sort((a,b)=>sortMode==='now'?(Number(!!b.now)-Number(!!a.now)||a.name.localeCompare(b.name)):a.name.localeCompare(b.name));const fragment = document.createDocumentFragment();for(const chip of categoryChips.children){const value=chip.dataset.category;chip.setAttribute('aria-pressed',String(value==='favorites'?onlyFavorites:!onlyFavorites&&value===group.value));chip.lastChild.textContent=value==='favorites'?channels.filter(c=>favorites.has(c.id)).length:channels.filter(c=>guideCategory(c.group,value)).length;}featured.replaceChildren(element('h3','Featured channels'));for(const channel of [selected,...channels.filter(c=>c.now&&/sport|news/i.test(c.group)&&(!provider.value||c.source===provider.value)&&guideCategory(c.group,group.value))].filter((c,i,all)=>c&&all.findIndex(v=>v?.id===c.id)===i).slice(0,5)){const tile=element('button','','nl-featured-channel');tile.type='button';tile.setAttribute('aria-pressed',String(channel.id===selected?.id));const info=element('span');info.append(element('small',channel.group||'LIVE TV'),element('strong',channel.name),element('span',channel.now?.title||'Live programming'));tile.append(logo(channel),info,element('i','LIVE'));tile.onclick=()=>play(channel);featured.append(tile)}
  title.textContent=(onlyFavorites?'Favorites':group.value?group.value.charAt(0).toUpperCase()+group.value.slice(1):'On now')+' · '+matches.length;more.hidden=matches.length<=limit;for (const channel of matches.slice(0,limit)) {
   const button = element('button', '', 'cinema-live-channel');
   button.type = 'button';
   button.setAttribute('aria-pressed', String(channel.id === selected?.id));
   const copy=element('div','','nova-live-channel-copy');copy.append(element('small','● '+channel.name),element('strong',channel.now?.title||'Live programming'),element('span',channel.description||channel.source||'Live broadcast')); const value=progress(channel.now);if(value!==null){const meter=element('progress');meter.max=1;meter.value=value;meter.setAttribute('aria-label','Programme progress');copy.append(meter)}if(channel.next?.title)copy.append(element('small','Next '+time(channel.next.start)+' · '+channel.next.title));button.append(logo(channel),copy);
   button.onclick = () => play(channel);const warm=()=>{if(!navigator.connection?.saveData)resolveLive(channel.id).catch(()=>{})};button.addEventListener('pointerenter',warm,{once:true});button.addEventListener('focus',warm,{once:true});
   const card=element('article','','nl-channel-card'),favorite=element('button',favorites.has(channel.id)?'★':'☆','nl-favorite');favorite.type='button';favorite.setAttribute('aria-label',(favorites.has(channel.id)?'Unfavorite ':'Favorite ')+channel.name);favorite.setAttribute('aria-pressed',String(favorites.has(channel.id)));favorite.onclick=()=>{favorites.has(channel.id)?favorites.delete(channel.id):favorites.add(channel.id);try{localStorage.setItem('nova-live-favorites',JSON.stringify([...favorites]))}catch{}render()};card.append(button,favorite);fragment.append(card);
  }
  if (!matches.length && channels.length) fragment.append(element('p','No matching channels.'));
  list.replaceChildren(fragment);
 }
 async function load() {
  retry.hidden = true;
  message.textContent = 'Loading channel guide…';
  try {
   const guide = await read('op=live-guide', lifecycle.signal);
   if (lifecycle.signal.aborted) return;
   nocturneChannels=guide.channels.map(c=>({...c,source:c.source|| (c.id.startsWith('public-')?'Public':'Nocturne')}));mergeGuide();if(selected){selected=channels.find(c=>c.id===selected.id)||selected;paintNow()}notice.textContent=guide.notice||'';
   
   message.textContent=channels.length?'Choose a channel to watch.':'No channels are available right now.';
   render();if(!selected){let saved;try{saved=localStorage.getItem('nova-live-channel')}catch{}const eligible=channels.filter(c=>(!provider.value||c.source===provider.value)&&guideCategory(c.group,group.value));const first=eligible.find(c=>c.id===saved)||eligible.find(c=>/NFL Channel|France 24/i.test(c.name))||eligible[0];if(first)play(first)}
  } catch (error) {
   if (lifecycle.signal.aborted) return;
   message.textContent = error.message;
   retry.hidden = false;
  }
 }
 retry.onclick = () => selected ? play(selected) : load();
 provider.onchange = search.oninput = group.onchange = ()=>{limit=60;render()};const refresh=setInterval(()=>{if(document.visibilityState==='visible')load()},180000);
 load();
 return () => { clearInterval(refresh);lifecycle.abort(); resetPlayback();controls.dispose(); };
}

