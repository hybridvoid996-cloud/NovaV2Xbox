// Synced lyrics. Plain LRC lines look like "[01:02.50]words"; "enhanced" LRC also times each word:
// "[01:02.50]<01:02.50>I <01:02.90>been <01:03.20>drivin'". When word times exist they are used as-is.
const stamp=(m,s)=>Number(m)*60+Number(s);
export function parseLRC(text){
 const lines=[];const offset=Number(String(text).match(/\[offset:([+-]?\d+)\]/i)?.[1]||0)/1000;
 for(const raw of String(text||'').split('\n').slice(0,3000)){
  const stamps=[...raw.matchAll(/\[(\d+):(\d{2}(?:\.\d+)?)\]/g)];
  const body=raw.replace(/\[[^\]]+\]/g,'');
  let words=null;
  if(/<\d+:\d{2}(?:\.\d+)?>/.test(body)){
   words=[];const re=/<(\d+):(\d{2}(?:\.\d+)?)>([^<]*)/g;let m;
   while((m=re.exec(body))){const t=m[3].trim();if(t)words.push({t:Math.max(0,stamp(m[1],m[2])+offset),text:t})}
   if(!words.length)words=null;
  }
  const lineText=body.replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();if(!lineText)continue;
  for(const s of stamps)lines.push({time:Math.max(0,stamp(s[1],s[2])+offset),text:lineText,...(words?{words}:{})});
 }
 return lines.sort((a,b)=>a.time-b.time);
}
export function lyricIndex(lines,position){let lo=0,hi=lines.length-1,found=-1;while(lo<=hi){const mid=(lo+hi)>>1;if(lines[mid].time<=position){found=mid;lo=mid+1}else hi=mid-1}return found;}

// Word timing inside one line. With enhanced LRC the real word times are used. Otherwise LRCLIB only
// times the whole line, so the words are spread over the part of the gap the artist actually sings
// (most of it, capped for long pauses), weighted by word length.
export function wordTimings(words,lineTime,nextTime,timed){
 const end=nextTime??lineTime+4;
 if(timed?.length===words.length)return timed.map((w,i)=>{const next=timed[i+1]?.t??Math.min(end,w.t+Math.max(.35,w.text.length*.09));return {start:w.t,dur:Math.max(.08,next-w.t)}});
 const gap=Math.max(.4,end-lineTime);
 const sung=Math.min(gap*.9,Math.max(.8,words.join('').length*.075+.6),gap);
 const weights=words.map(w=>w.length+1),total=weights.reduce((a,b)=>a+b,0)||1;
 let at=0;return words.map((w,i)=>{const d=sung*weights[i]/total;const r={start:lineTime+at,dur:d};at+=d;return r});
}

const fmt=s=>{s=Math.max(0,Math.floor(Number(s)||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const reduced=()=>globalThis.NovaMotion?.reduced??matchMedia('(prefers-reduced-motion: reduce)').matches;
// The highlight lands a hair before the line starts, so it reads as "on time" to the ear.
export const LYRIC_LEAD=.15;
const OFFSETS_KEY='nova_lyrics_offsets';
const readOffsets=()=>{try{return JSON.parse(localStorage.getItem(OFFSETS_KEY)||'{}')||{}}catch{return {}}};

export function createLyricsView({container,request=fetch,seek,artwork=()=>'/Nova12.png',toggle,previous,next}){
 let key='',abort,disposed=false,rows=[],buttons=[],active=-1,follow=true,sync=null,trackDuration=0,offset=0,raf=0;
 // The player only reports its position ~4 times a second; this clock fills in every frame between.
 let base={pos:0,at:performance.now(),playing:false};
 const clock=()=>base.pos+(base.playing?(performance.now()-base.at)/1000:0);
 const lyricTime=()=>clock()+LYRIC_LEAD+offset;
 const el=(tag,cls,text)=>{const x=document.createElement(tag);x.className=cls;if(text!==undefined)x.textContent=text;return x};
 const glyph=path=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>';

 // ---- now playing card (left) ----
 const heading=el('div','nmc-lyrics-heading nmc-lyrics-card');
 const artWrap=el('div','nmc-lyrics-art'),ambient=el('img','nmc-lyrics-ambient'),cover=el('img','nmc-lyrics-cover');ambient.alt='';cover.alt='';ambient.setAttribute('aria-hidden','true');artWrap.append(ambient,cover);
 cover.addEventListener('load',()=>{if(!disposed)import('./nova-music-ambience.mjs?v=20261209-palette').then(({applyArtworkColors})=>{if(!disposed)applyArtworkColors(cover,container)})});
 const eyebrow=el('small','nmc-lyrics-eyebrow','NOW PLAYING');
 const title=el('h1','nmc-lyrics-title','Lyrics'),subtitle=el('p','nmc-lyrics-artist');
 const progress=el('div','nmc-lyrics-progress'),bar=el('div','nmc-lyrics-bar'),fill=el('i'),times=el('div','nmc-lyrics-times'),elapsed=el('span','','0:00'),total=el('span','','0:00');
 bar.append(fill);times.append(elapsed,total);progress.append(bar,times);
 bar.onclick=e=>{if(!trackDuration)return;const r=bar.getBoundingClientRect();seek(Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*trackDuration)};
 const controls=el('div','nmc-lyrics-controls');
 const prev=el('button','nmc-lyrics-skip'),play=el('button','nmc-lyrics-play'),forward=el('button','nmc-lyrics-skip');
 for(const b of [prev,play,forward])b.type='button';
 prev.setAttribute('aria-label','Previous song');forward.setAttribute('aria-label','Next song');
 prev.innerHTML=glyph('M6 4h2v16H6zM19 4v16L8 12z');forward.innerHTML=glyph('M16 4h2v16h-2zM5 4l11 8-11 8z');
 prev.onclick=previous;play.onclick=toggle;forward.onclick=next;controls.append(prev,play,forward);
 const followButton=el('button','nmc-lyrics-follow');followButton.type='button';
 const paintFollow=()=>{followButton.setAttribute('aria-pressed',String(follow));followButton.innerHTML=glyph(follow?'M12 4v12m0 0-5-5m5 5 5-5M5 20h14':'M5 12h14')+'<span>'+(follow?'Following the song':'Auto-scroll off')+'</span>'};
 followButton.onclick=()=>{follow=!follow;paintFollow();if(follow&&buttons[active])scrollTo(buttons[active])};paintFollow();
 // Timing nudge: some uploads start a little earlier or later than the lyrics. Remembered per song.
 const syncRow=el('div','nmc-lyrics-sync'),earlier=el('button','','Earlier'),later=el('button','','Later'),syncValue=el('span','');
 earlier.type=later.type='button';earlier.title='Lyrics are late: show them sooner';later.title='Lyrics are early: show them later';
 const paintOffset=()=>{syncValue.textContent=offset?'Lyrics '+(offset>0?'+':'')+offset.toFixed(2).replace(/0$/,'')+'s':'Lyrics in sync'};
 const nudge=d=>{offset=Math.max(-5,Math.min(5,Math.round((offset+d)*4)/4));const all=readOffsets();if(offset)all[key]=offset;else delete all[key];
  const keys=Object.keys(all);if(keys.length>300)delete all[keys[0]];try{localStorage.setItem(OFFSETS_KEY,JSON.stringify(all))}catch{}paintOffset();if(buttons[active])sweep(active,lyricTime());step()};
 earlier.onclick=()=>nudge(.25);later.onclick=()=>nudge(-.25);syncRow.append(earlier,syncValue,later);paintOffset();
 const hint=el('p','nmc-lyrics-hint','Tap any line to jump there');
 const meta=el('div','nmc-lyrics-meta');meta.append(eyebrow,title,subtitle);
 heading.append(artWrap,meta,progress,controls);

 // ---- lyrics (right) ----
 const body=el('div','nmc-lyrics-lines'),credit=el('a','nmc-lyrics-credit','Lyrics provided by LRCLIB');
 credit.href='https://lrclib.net';credit.target='_blank';credit.rel='noopener';
 container.replaceChildren(heading,body,credit);container.classList.add('nmc-lyrics-view','nmc-lyrics-v2');
 body.setAttribute('aria-label','Song lyrics');body.tabIndex=0;
 // You scroll the lyrics yourself: stop following for a while, then pick back up.
 let userScrollUntil=0;body.addEventListener('wheel',()=>{userScrollUntil=performance.now()+3500},{passive:true});body.addEventListener('touchmove',()=>{userScrollUntil=performance.now()+3500},{passive:true});
 function scrollTo(b){const line=b.getBoundingClientRect(),pane=body.getBoundingClientRect();body.scrollTo({top:body.scrollTop+line.top-pane.top-(body.clientHeight-line.height)/2,behavior:reduced()?'auto':'smooth'})}

 // Split a line into word spans once (spaces stay as plain text so wrapping is natural).
 function words(b,row){if(b._words)return b._words;b.replaceChildren();const spans=[];
  if(row.words){row.words.forEach((w,i)=>{if(i)b.append(' ');const s=el('span','nmc-lw',w.text);b.append(s);spans.push(s)})}
  else for(const p of row.text.split(/(\s+)/)){if(!p)continue;if(/^\s+$/.test(p)){b.append(p);continue}const s=el('span','nmc-lw',p);b.append(s);spans.push(s)}
  return b._words=spans}
 // Start (or re-sync) the word sweep for the active line at lyric position `at`.
 function sweep(i,at){const b=buttons[i],row=rows[i];if(!b)return;const spans=words(b,row),t=wordTimings(spans.map(s=>s.textContent),row.time,rows[i+1]?.time,row.words);
  spans.forEach((s,k)=>{s.style.setProperty('--d',t[k].dur.toFixed(3)+'s');s.style.setProperty('--at',(t[k].start-at).toFixed(3)+'s')});
  b.classList.remove('sweeping');void b.offsetWidth;b.classList.add('sweeping');sync={i}}
 function paintDistance(){const from=Math.max(0,active-6),to=Math.min(buttons.length,active+7);
  for(let i=0;i<buttons.length;i++){const b=buttons[i];if(i<from||i>=to){if(b.dataset.dist!=='far')b.dataset.dist='far';b.classList.toggle('past',i<active);continue}const d=Math.abs(i-active);b.dataset.dist=String(Math.min(d,4));b.classList.toggle('past',i<active)}}
 // Every frame: move to the line being sung right now.
 function step(){if(!rows.length)return;const at=lyricTime(),index=lyricIndex(rows,at);if(index===active)return;
  if(buttons[active])buttons[active].classList.remove('active','sweeping');
  active=index;paintDistance();
  if(buttons[active]){buttons[active].classList.add('active');sweep(active,at);if(follow&&performance.now()>userScrollUntil)scrollTo(buttons[active])}}
 const loop=()=>{if(disposed)return;raf=requestAnimationFrame(loop);step()};raf=requestAnimationFrame(loop);

 async function load(track,duration){abort?.abort();abort=new AbortController();const current=key;rows=[];buttons=[];active=-1;sync=null;
  offset=Number(readOffsets()[key])||0;paintOffset();
  const art=artwork(track);cover.src=art;ambient.src=art;cover.onerror=()=>{cover.onerror=null;cover.src='/Nova12.png';ambient.src='/Nova12.png'};
  title.textContent=track.title;subtitle.textContent=track.artist;syncRow.hidden=true;
  body.replaceChildren(el('p','nmc-lyrics-status','Finding lyrics…'));
  try{const r=await request('/api/soundcloud?op=lyrics&'+new URLSearchParams({title:track.title,artist:track.artist,duration:String(duration||track.duration||0)}),{signal:abort.signal});const data=await r.json();if(disposed||current!==key)return;if(!r.ok)throw Error(data.error||'Lyrics could not connect.');body.replaceChildren();
   if(!data.found){body.append(el('h2','nmc-lyrics-empty','No lyrics found for this song'),el('p','nmc-lyrics-status','Not every upload has matching lyrics. Try another song.'));followButton.hidden=true;return}
   if(data.instrumental){body.append(el('h2','nmc-lyrics-empty','Instrumental'),el('p','nmc-lyrics-status','This track has no vocals. Just vibe.'));followButton.hidden=true;return}
   rows=parseLRC(data.syncedLyrics);followButton.hidden=!rows.length;syncRow.hidden=!rows.length;
   if(rows.length){buttons=rows.map(row=>{const b=el('button','nmc-lyric-line',row.text);b.type='button';b.onclick=()=>{seek(Math.max(0,row.time-offset));userScrollUntil=0};body.append(b);return b});paintDistance();step()}
   else{const plain=el('div','nmc-lyrics-plain');plain.textContent=data.plainLyrics||'No lyrics available.';body.append(plain)}}
  catch(e){if(e.name==='AbortError'||disposed)return;body.replaceChildren(el('p','nmc-lyrics-status',e.message));const retry=el('button','nmc-lyrics-follow','Try again');retry.onclick=()=>load(track,duration);body.append(retry)}}

 return {update(snapshot){
  play.innerHTML=glyph(snapshot.playing?'M7 4h4v16H7zM14 4h4v16h-4z':'M8 4l12 8-12 8z');play.setAttribute('aria-label',snapshot.playing?'Pause music':'Play music');
  container.classList.toggle('nmc-lyrics-paused',!snapshot.playing);
  const track=snapshot.track;if(!track){body.replaceChildren(el('h2','nmc-lyrics-empty','Play a song to see its lyrics'));return}
  trackDuration=Number(snapshot.duration)||Number(track.duration)||0;const pos=Number(snapshot.position)||0;
  fill.style.width=(trackDuration?Math.min(100,pos/trackDuration*100):0)+'%';elapsed.textContent=fmt(pos);total.textContent=trackDuration?fmt(trackDuration):'--:--';
  // Re-anchor the clock. A big jump (seek/stall) or play/pause restarts the current line's sweep.
  const predicted=clock(),playing=!!snapshot.playing,changed=playing!==base.playing,jumped=Math.abs(predicted-pos)>.35;
  base={pos,at:performance.now(),playing};
  const id=JSON.stringify([track.id,track.title,track.artist]);if(id!==key){key=id;load(track,track.duration);return}
  if((changed||jumped)&&buttons[active]&&lyricIndex(rows,lyricTime())===active)sweep(active,lyricTime());
  step();
 },dispose(){disposed=true;cancelAnimationFrame(raf);abort?.abort();container.style.removeProperty('--nmc-lyric-cover');container.classList.remove('nmc-lyrics-view','nmc-lyrics-v2','nmc-lyrics-paused')}};
}
