// Read provider metadata without exporting account details or temporary stream leases.
const text = (value, size = 200) => typeof value === 'string' ? value.trim().slice(0, size) : '';
export function watchedSchedule(html) {
 const parts = [html];
 const flight = [];
 for (const match of html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)) {
  try { flight.push(JSON.parse(match[1])); } catch {}
 }
 parts.push(flight.join(''));
 // Next may serialize the schedule/EPG as referenced Flight rows.
 const rows=new Map();
 for(const line of (flight.length?flight.join(''):html).split('\n')) {
  const row=/^([a-f\d]+):(.*)$/i.exec(line);if(!row)continue;
  try{rows.set(row[1],JSON.parse(row[2]));}catch{}
 }
 const resolve=value=>typeof value==='string'&&/^\$(?:Q)?[a-f\d]+$/i.test(value)?rows.get(value.replace(/^\$Q?/,'')):value;
 let schedule,nowPlaying;
 const visit=(value,depth=0)=>{if(depth>18||!value||typeof value!=='object')return;
  if(!Array.isArray(value)&&'schedule' in value){schedule=resolve(value.schedule);nowPlaying=resolve(value.nowPlaying);return;}
  for(const child of Object.values(value))visit(child,depth+1);
 };
 for(const value of rows.values())visit(value);
 if(Array.isArray(schedule))return normalizeWatchedChannels(schedule,nowPlaying);
 for (const part of parts) {
  const marker = /"schedule"\s*:\s*(\[)/g;
  for (const match of part.matchAll(marker)) {
   const start = match.index + match[0].length - 1;
   let depth = 0, quoted = false, escaped = false;
   for (let end = start; end < part.length; end++) {
    const c = part[end];
    if (quoted) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === '"') quoted = false; continue; }
    if (c === '"') quoted = true;
    else if (c === '[' || c === '{') depth++;
    else if ((c === ']' || c === '}') && --depth === 0) {
     try { return normalizeWatchedChannels(JSON.parse(part.slice(start, end + 1))); } catch { break; }
    }
   }
  }
 }
 return null;
}
export function normalizeWatchedChannels(schedule, nowPlaying) {
 if (!Array.isArray(schedule)) return [];
 const listings=new Map(Array.isArray(nowPlaying)?nowPlaying.filter(row=>Array.isArray(row)&&row.length===2&&typeof row[0]==='string'):[]);
 return schedule.slice(0, 2500).flatMap(event => {
  const identity = event?.sportGroup === 'all' && event?.identityKey ? event.identityKey.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'') : event?.id;
  const key = text(String(identity ?? ''), 140), name = text(event?.title);
  if (!/^[\w.:-]{1,140}$/.test(key) || !name || !Array.isArray(event.sources) || !event.sources.length) return [];
  const sports = event.sportGroup && event.sportGroup !== 'all';
  let logo = ''; try { const image=event.logo || event.leagueLogo;if(image){const url = new URL(image, 'https://watched.cx'); if (url.protocol === 'https:' && !url.username && !url.password) logo = url.href;} } catch {}
  const category=/news|cnn|cnbc|bloomberg/i.test(name)?'News':/kids|nick|disney|cartoon|boomerang/i.test(name)?'Kids':/sports|espn|nfl|nba|nhl|tennis|golf/i.test(name)?'Sports':'Entertainment';
  const listing=listings.get(event.epgKey)||listings.get(event.title);
  const programme=value=>value&&text(value.title)?{title:text(value.title),start:Number(value.startMs)/1000||Number(value.start)||0,end:Number(value.endMs)/1000||Number(value.end)||0}:null;
  return [{id:'watched:' + key, watchedKey:key, name, logo, source:'Watched', group:sports?'Sports':text(event.category || event.group) || category, description:text(event.description,600), now:programme(listing?.now||listing)||(sports?{title:name,start:Number(event.startMs)/1000||0,end:0}:null),next:programme(listing?.next)}];
 });
}

export function createWatchedLive(stage, {onGuide, onStatus, onMedia}) {
 let frame, controller, disposed = false, opening, active = false, activeKey, observedMedia, verificationReported=false;
 const host = document.createElement('div'); host.className = 'nova-watched-host'; host.hidden = true; stage.append(host);
 async function connect(key) {
  active = true;activeKey=key; host.hidden = false;
  try {
   opening ||= NovaConnection.create({onProgress:onStatus, onMovieResponse:async(target,response)=>{
    if (target.hostname !== 'watched.cx' || target.pathname !== '/live' || response.status !== 200) return;
    const type = response.headers.find(([name])=>name.toLowerCase()==='content-type')?.[1] || '';
    if (!/text\/html|text\/x-component/.test(type)) return;
    const body = await new Response(response.body).text(); response.body = body;
    if (disposed || body.length > 8000000) return;
    const channels = watchedSchedule(body);
    if (channels?.length) { onGuide(channels);if(!activeKey)host.hidden=true;onStatus(activeKey?'Connecting to the broadcast…':'Watched connected. Choose a channel below.'); }
    else onStatus('Watched needs its own sign-in. Complete it in the player to connect its channels.');
   }});
   controller = await opening;
   if (disposed || !active) return;
   if (!frame) { frame = controller.createFrame(); frame.element.title='Watched Live TV connection'; frame.element.allow='autoplay; fullscreen; encrypted-media; picture-in-picture'; frame.element.allowFullscreen=true; host.append(frame.element); }
   onMedia(undefined); observedMedia = undefined;verificationReported=false;
   frame.go('https://watched.cx/live' + (key?'?ch='+encodeURIComponent(key):''));
  } catch (error) { opening = undefined; onStatus(error.message || 'Watched could not connect.'); }
 }
 const timer = setInterval(()=>{
  if (!active || disposed) return;
  try { const doc=frame?.element.contentDocument;
   if(!verificationReported&&doc?.body?.innerText.includes("We couldn't confirm you're a person")){verificationReported=true;onStatus('Watched could not verify this proxy session. Your other Live TV channels are still available.');}
   const media = [...(doc?.querySelectorAll('video') || [])].find(v=>v.readyState>=1 && !v.error);
   if (media && media !== observedMedia) {observedMedia=media; onMedia(media); onStatus('');}
  } catch {}
 }, 750);
 return {connect, play:channel=>connect(channel.watchedKey), hide(){active=false;host.hidden=true;frame?.element.remove();frame=undefined;observedMedia=undefined;}, dispose(){disposed=true;clearInterval(timer);frame?.element.remove();host.remove();}};
}
