// Nova Park online through Nova's own database (Firebase). This works on school networks: everything travels over
// the same secure connection the rest of Nova uses. The old way linked browsers directly to each other (WebRTC),
// which school networks block, so friends showed "offline".
//
// novaHoops/rooms/{ROOM}         ROOM = PARK1 (the public server) or a 5-letter private game code
//   meta     {owner,createdAt}         private games only
//   host     {uid,at}                  one player runs the courts; anyone takes over if they go quiet
//   world    "json" {courts,wx}        written by the host
//   here/{uid}     server time        heartbeat; counts who is online
//   players/{uid}  {name,j}           slow data: look, pass
//   pos/{uid}      "json"             position, about 10 times a second
//   inbox/{to}/{push}  {f,j}          messages that must arrive (court joins, matches, game events)
//   live/{to}/{from_kind} {f,j,n}     fast game updates; only the newest matters
//   shout/{push}   {f,j,at}           to everyone (effects, owner commands)
const FB='https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
const ROOT='novaHoops/rooms';
export const PUBLIC_ROOM='PARK1',MAX_PLAYERS=15;
const ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ALIVE_MS=70000;
const J=v=>JSON.stringify(v??null),P=s=>{try{return JSON.parse(s)}catch{return null}};
const slowly=(p,ms,msg)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no(Error(msg)),ms))]);

let base=null;
function fire(){return base||=(async()=>{const [{auth,db},fb]=await Promise.all([import('/src/account-firebase.js'),import(FB)]);await auth.authStateReady();
 const clock={off:0};await new Promise(ok=>{fb.onValue(fb.ref(db,'.info/serverTimeOffset'),s=>{clock.off=s.val()||0;ok()});setTimeout(ok,3000)});
 return {auth,db,fb,now:()=>Date.now()+clock.off}})().catch(e=>{base=null;throw e})}
// tests swap in a stand-in database
export function _useFirebase(x){base=Promise.resolve(x)}
const signedIn=a=>!!a.currentUser&&!a.currentUser.isAnonymous;
const countHere=(v,now,skip)=>Object.entries(v||{}).filter(([id,t])=>id!==skip&&now-(Number(t)||0)<ALIVE_MS).length;
export const cleanCode=c=>String(c||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);

// Can this browser use the database park? (Needs a Nova account.)
export async function onlineReady(){try{const {auth}=await slowly(fire(),9000,'slow');return signedIn(auth)}catch{return false}}

// Live player count for a room. cb(count) or cb(null) when it can't be read.
export function watchRoom(room,cb){let stop=()=>{},dead=false,tick=0,last=null;
 fire().then(({db,fb,now})=>{if(dead)return;const u=fb.onValue(fb.ref(db,ROOT+'/'+room+'/here'),s=>{last=s.val();cb(countHere(last,now()))},()=>cb(null));
  tick=setInterval(()=>{if(last)cb(countHere(last,now()))},10000);stop=()=>{u();clearInterval(tick)}}).catch(()=>cb(null));
 return ()=>{dead=true;stop()}}

// Read only presence and the display names of currently active players.
export function watchRoomPlayers(room,notify){
 let stopped=false,release=()=>{};
 fire().then(({fb,db,now})=>{
   if(stopped)return;
   let here={},failed=false;
   const members=new Map();
   const refresh=()=>{
     if(failed||stopped)return;
     const ids=Object.keys(here).filter(id=>now()-Number(here[id])<ALIVE_MS);
     for(const [id,m] of members)if(!ids.includes(id)){m.stop();members.delete(id)}
     const emit=()=>{if(!stopped&&!failed)notify(Array.from(members.values(),m=>m.name))};
     for(const id of ids)if(!members.has(id)){
       const m={name:'Player',stop:()=>{}};members.set(id,m);
       m.stop=fb.onValue(fb.ref(db,ROOT+'/'+room+'/players/'+id+'/name'),s=>{m.name=String(s.val()||'Player').slice(0,40);emit()},()=>{});
     }
     emit();
   };
   const off=fb.onValue(fb.ref(db,ROOT+'/'+room+'/here'),s=>{here=s.val()||{};refresh()},()=>{failed=true;notify(null)});
   const timer=setInterval(refresh,10000);
   release=()=>{off();clearInterval(timer);for(const m of members.values())m.stop()};
 }).catch(()=>{if(!stopped)notify(null)});
 return ()=>{stopped=true;release()};
}

// Make a private game. Returns its code.
export async function hostPrivate(){const {auth,db,fb,now}=await fire();if(!signedIn(auth))throw Error('Sign in to Nova to host a game.');
 for(let i=0;i<8;i++){const code=Array.from({length:5},()=>ALPHA[Math.random()*ALPHA.length|0]).join('');if(code===PUBLIC_ROOM)continue;
  try{const r=await slowly(fb.runTransaction(fb.ref(db,ROOT+'/'+code+'/meta'),cur=>cur&&now()-(cur.createdAt||0)<864e5?undefined:{owner:auth.currentUser.uid,createdAt:now()}),10000,'Nova did not answer. Check your internet.');if(r.committed)return code}
  catch(e){if(/internet/.test(e.message))throw e}}
 throw Error('Could not make a game code. Try again.')}

// Is there a private game with this code? Returns how many are in it.
export async function checkRoom(code){const {db,fb,now}=await fire();
 const [m,h]=await slowly(Promise.all([fb.get(fb.ref(db,ROOT+'/'+code+'/meta')),fb.get(fb.ref(db,ROOT+'/'+code+'/here'))]),10000,'Nova did not answer. Check your internet.');
 if(!m.exists())throw Error('No game found with that code.');return countHere(h.val(),now())}

// Same shape as net-park.mjs joinPark, so the game doesn't care which one it uses.
export async function joinPark({name,courtSizes,on,room=PUBLIC_ROOM,max=MAX_PLAYERS}){
 const {auth,db,fb,now}=await slowly(fire(),12000,'Could not reach Nova. Check your internet.');
 const {ref,set,update,push,remove,get,onValue,onChildAdded,onChildChanged,onChildRemoved,onDisconnect,runTransaction,serverTimestamp,query,orderByChild,startAt}=fb;
 if(!signedIn(auth))throw Error('Sign in to Nova to play online');
 // one id per device/tab: the same Nova account on two computers must show up as two players
 const myId=auth.currentUser.uid+'t'+Array.from({length:6},()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]).join(''),R=p=>ref(db,ROOT+'/'+room+(p?'/'+p:''));
 const others=countHere((await slowly(get(R('here')),10000,'Nova did not answer. Check your internet.')).val(),now(),myId);
 if(others>=max)throw Error((room===PUBLIC_ROOM?'The server':'That game')+' is full ('+max+'/'+max+')');
 let alive=true,isHost=false,hostId=null,hostAt=0,courts={},wx=null;const stops=[],timers=[],ST={sent:0,dropped:0,got:0};
 const me={id:myId,name,x:0,z:0,f:0,a:'idle',court:null};
 const label=room===PUBLIC_ROOM?'Server 1':'Private game '+room;
 const fresh=()=>Object.fromEntries(Object.entries(courtSizes).map(([id,n])=>[id,{spots:Array(n*2).fill(null),status:'open'}]));
 courts=fresh();

 // ---- writes that adapt to the connection: while one is on its way, only the newest waiting value is kept ----
 const lanes=new Map();
 function lane(key,write){let l=lanes.get(key);if(!l)lanes.set(key,l={busy:false,next:null});
  const go=v=>{l.busy=true;ST.sent++;write(v).catch(()=>{}).finally(()=>{l.busy=false;if(l.next!=null){const x=l.next;l.next=null;go(x)}})};
  return v=>{if(l.busy){if(l.next!=null)ST.dropped++;l.next=v;return}go(v)}}
 const sendPos=lane('pos',j=>set(R('pos/'+myId),j));
 const liveKeys=new Set();let n=0;
 function liveSend(to,kind,data){const key=myId+'_'+String(kind).replace(/[^A-Za-z0-9-]/g,'').slice(0,16),path='live/'+to+'/'+key;
  if(!liveKeys.has(path)){liveKeys.add(path);onDisconnect(R(path)).remove().catch(()=>{});lanes.set(path+'#',lane(path,v=>set(R(path),v)))}
  lanes.get(path+'#')({f:myId,j:J(data),n:++n})}
 function inbox(to,m){if(!to)return;ST.sent++;push(R('inbox/'+to),{f:myId,j:J(m)}).catch(()=>{})}

 // ---- who's here ----
 const roster=new Map();const here=new Map();
 const isLive=id=>id===myId||now()-(here.get(id)||0)<ALIVE_MS;
 const upd=(id,patch)=>{const p=roster.get(id)||{id,name:'Player'};Object.assign(p,patch);roster.set(id,p);return p};
 let worldT=0;function emitWorld(){if(worldT||!alive)return;worldT=setTimeout(()=>{worldT=0;if(!alive)return;upd(myId,{...me});
  on.world?.({t:'world',wx,players:[...roster.values()].filter(p=>isLive(p.id)).map(p=>({...p})),courts:JSON.parse(J(courts)),server:hostId,full:true})},60)}

 // ---- messages in ----
 function deliver(m){if(!alive)return;ST.got++;if(m.t==='relay')on.relay?.(m.from,m.data);else if(m.t==='match')on.match?.(m)}

 // ---- the host runs the courts (same rules as before) ----
 function leaveCourts(id){let ch=false;for(const c of Object.values(courts)){const i=c.spots.indexOf(id);if(i>=0){c.spots[i]=null;ch=true}if(!c.spots.some(Boolean)&&c.status!=='open'){c.status='open';ch=true}}return ch}
 const toPlayer=(id,m)=>id===myId?deliver(m):inbox(id,m);
 function publish(){if(!isHost||!alive)return;set(R('world'),J({courts,wx})).catch(()=>{});emitWorld()}
 function serverHandle(from,m){const c=courts[m.court];if(!c)return;
  if(m.op==='join'){if(c.status==='playing'||!(m.spot>=0&&m.spot<c.spots.length)||c.spots[m.spot])return;leaveCourts(from);c.spots[m.spot]=from;
   if(c.spots.every(Boolean)){c.status='playing';for(const id of c.spots)toPlayer(id,{t:'match',court:m.court,spots:c.spots,bots:false})}}
  else if(m.op==='leave')leaveCourts(from);
  else if(m.op==='bots'){if(!c.spots.includes(from)||c.status==='playing'||c.status==='starting')return;
   const go=()=>{const k=courts[m.court];if(!alive||!isHost||!k||k.status!=='starting')return;if(!k.spots.some(Boolean)){k.status='open';publish();return}k.status='playing';for(const id of k.spots.filter(Boolean))toPlayer(id,{t:'match',court:m.court,spots:k.spots,bots:true});publish()};
   if(c.spots.length<=2){c.status='starting';go();return}c.status='starting';c.startAt=now()+3000;setTimeout(go,3000)}
  else if(m.op==='done'){if(c.spots.includes(from)){c.spots=c.spots.map(()=>null);c.status='open'}}
  publish()}
 function toServer(m){if(isHost)serverHandle(myId,m);else if(hostId)inbox(hostId,m)}
 function becameHost(){onDisconnect(R('host')).remove().catch(()=>{});
  // carry on from the last host's courts, minus anyone who left
  const base=fresh();for(const [id,c] of Object.entries(base)){const old=courts[id];if(old?.spots?.length===c.spots.length){c.spots=old.spots.map(s=>s&&isLive(s)?s:null);c.status=c.spots.some(Boolean)?old.status:'open'}}
  courts=base;publish()}
 let claiming=false;
 function claimSoon(){if(claiming||!alive)return;claiming=true;setTimeout(async()=>{try{if(alive)await runTransaction(R('host'),h=>(!h||h.uid===myId||now()-(h.at||0)>15000)?{uid:myId,at:now()}:undefined)}catch{}claiming=false},150+Math.random()*900)}

 // ---- announce myself (again after every reconnect) ----
 let lastSlow='';const slowJ=()=>{const {look,pass,gl,fxp,mu}=me;return J({look,pass,gl,fxp,mu})};
 function pushSlow(force){const j=slowJ();if(j===lastSlow&&!force)return;lastSlow=j;set(R('players/'+myId),{name:String(me.name||'Player').slice(0,40),j}).catch(()=>{})}
 async function announce(){for(const p of ['here','players','pos'])onDisconnect(R(p+'/'+myId)).remove().catch(()=>{});
  if(isHost)onDisconnect(R('host')).remove().catch(()=>{});for(const p of liveKeys)onDisconnect(R(p)).remove().catch(()=>{});
  await set(R('here/'+myId),serverTimestamp());pushSlow(true)}
 await Promise.all([remove(R('inbox/'+myId)),remove(R('live/'+myId))]).catch(()=>{});
 await slowly(announce(),10000,'Nova did not answer. Check your internet.');

 const posIn=(s,first)=>{const p=P(s.val());if(!p)return;if(s.key===myId)return;upd(s.key,p);on.move?.(s.key,p);if(first)emitWorld()};
 const slowIn=s=>{const v=s.val();if(!v)return;const x=P(v.j)||{};upd(s.key,{name:v.name,look:x.look,pass:x.pass,gl:x.gl,fxp:x.fxp,mu:x.mu??null});emitWorld()};
 const startAtTime=now()-3000;
 stops.push(
  onChildAdded(R('here'),s=>{here.set(s.key,Number(s.val())||now());emitWorld()}),
  onChildChanged(R('here'),s=>{here.set(s.key,Number(s.val())||now())}),
  onChildRemoved(R('here'),s=>{if(s.key===myId){if(alive)set(R('here/'+myId),serverTimestamp()).catch(()=>{});return}here.delete(s.key);roster.delete(s.key);if(isHost&&leaveCourts(s.key))publish();emitWorld()}),
  onChildAdded(R('players'),slowIn),onChildChanged(R('players'),slowIn),
  onChildAdded(R('pos'),s=>posIn(s,true)),onChildChanged(R('pos'),s=>posIn(s,false)),
  onChildAdded(R('inbox/'+myId),s=>{const v=s.val();remove(s.ref).catch(()=>{});const m=v&&P(v.j);if(!m)return;
   if(m.t==='court'){if(isHost)serverHandle(v.f,m);else if(hostId)inbox(hostId,m);return}
   if(m.t==='match'&&v.f!==hostId&&v.f!==myId)return;deliver(m.t==='relay'?{t:'relay',from:v.f,data:m.data}:m)}),
  ...[onChildAdded,onChildChanged].map(fn=>fn(R('live/'+myId),s=>{const v=s.val();const d=v&&P(v.j);if(d)deliver({t:'relay',from:v.f,data:d})})),
  onChildAdded(query(R('shout'),orderByChild('at'),startAt(startAtTime)),s=>{const v=s.val();const d=v&&P(v.j);if(d)deliver({t:'relay',from:v.f,data:d,all:true})}),
  onValue(R('world'),s=>{if(isHost)return;const w=P(s.val());if(!w)return;courts=w.courts||courts;wx=w.wx||null;emitWorld()}),
  onValue(R('host'),s=>{const h=s.val(),was=isHost;hostId=h?.uid||null;hostAt=h?.at||0;isHost=hostId===myId;
   if(!h||(!isHost&&now()-hostAt>15000))claimSoon();
   if(isHost&&!was)becameHost();if(!isHost&&was)onDisconnect(R('host')).cancel().catch(()=>{});emitWorld()}));
 let wasOnline=true;
 stops.push(onValue(ref(db,'.info/connected'),s=>{if(!alive)return;if(s.val()){if(!wasOnline){wasOnline=true;announce().catch(()=>{})}on.status?.(label+' · connected')}else{wasOnline=false;on.status?.(label+' · reconnecting…')}}));

 // heartbeats: me every 20s, the host every 5s; take over a host that went quiet; tidy courts
 timers.push(setInterval(()=>set(R('here/'+myId),serverTimestamp()).catch(()=>{}),20000));
 timers.push(setInterval(()=>{if(isHost){update(R('host'),{at:serverTimestamp()}).catch(()=>{});let ch=false;for(const c of Object.values(courts))for(const s of c.spots)if(s&&!isLive(s))ch=leaveCourts(s)||ch;if(ch)publish()}
  else if(!hostId||now()-hostAt>15000)claimSoon()},5000));
 let seq=0,lastPos='';
 timers.push(setInterval(()=>{const {look,name,pass,gl,fxp,mu,id,...p}=me;const k=J(p);if(k===lastPos)return;lastPos=k;p.s=++seq;sendPos(J(p))},100));
 timers.push(setInterval(()=>pushSlow(false),1000));
 on.status?.(label+' · connected');emitWorld();

 return {id:myId,room,now,get isHost(){return isHost},get count(){return [...here.keys()].filter(isLive).length},
  update(p){Object.assign(me,p)},
  court(op,court,spot){toServer({t:'court',op,court,spot})},
  relay(to,data){if(!to||to===myId)return;const k=data?.m?.t||data?.m?.k,drop=(data?.t==='game'&&(k==='p'||k==='g'))||(data?.t==='team'&&(k==='p'||k==='s'));
   if(drop)liveSend(to,data.t+'-'+k,data);else inbox(to,{t:'relay',data})},
  shout(data){const j=J(data);if(j.length>16000)return;const r=push(R('shout'));ST.sent++;set(r,{f:myId,j,at:serverTimestamp()}).catch(()=>{});onDisconnect(r).remove().catch(()=>{});setTimeout(()=>remove(r).catch(()=>{}),15000)},
  setWeather(w){if(isHost&&w!==wx){wx=w;publish()}},
  get stats(){return {...ST,net:'nova',room,host:isHost}},
  close(){if(!alive)return;alive=false;for(const u of stops)try{u()}catch{}for(const t of timers)clearInterval(t);clearTimeout(worldT);
   const gone=['here/'+myId,'players/'+myId,'pos/'+myId,...liveKeys];if(isHost)gone.push('host');
   for(const p of gone){onDisconnect(R(p)).cancel().catch(()=>{});remove(R(p)).catch(()=>{})}}}}
