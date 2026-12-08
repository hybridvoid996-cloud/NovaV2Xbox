// Nova Park network: one shared park for everyone. The first player to arrive becomes the park "server"
// (a fixed PeerJS id); everyone else connects to them. If the server player leaves, the next one takes over.
// The server keeps the roster (who is where) and the court queues, and relays game messages between players.
const PEERJS='https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const PARK_ID='novahoops-park-v1';
let loading=null;
function loadPeer(){if(window.Peer)return Promise.resolve(window.Peer);return loading||=new Promise((ok,fail)=>{const s=document.createElement('script');s.src=PEERJS;s.onload=()=>ok(window.Peer);s.onerror=()=>{loading=null;fail(Error('Could not reach the park. Check your internet.'))};document.head.append(s)})}
const uid=()=>Math.random().toString(36).slice(2,10);

export async function joinPark({name,courtSizes,on,room}){const PARK=room&&room!=='PARK1'?PARK_ID+'-'+String(room).toLowerCase():PARK_ID;
 const Peer=await loadPeer();const myId=uid();let peer=null,isHost=false,hostConn=null,alive=true,me={id:myId,name,x:0,z:0,f:0,a:'idle',court:null};
 // ---- server state (only used while we are the server) ----
 const players=new Map(),conns=new Map();let courts={};const freshCourts=()=>Object.fromEntries(Object.entries(courtSizes).map(([id,n])=>[id,{spots:Array(n*2).fill(null),status:'open'}]));
 const busy=c=>(c.dataChannel?.bufferedAmount||0)>24000;
 const ST={sent:0,dropped:0,got:0};
 function put(c,m,drop){if(!c?.open)return;if(drop&&busy(c)){ST.dropped++;return}try{c.send(m);ST.sent++}catch{}}
 function broadcast(m,drop){for(const c of conns.values())put(c,m,drop);deliver(m)}
 function sendTo(id,m,drop){if(id===myId)deliver(m);else put(conns.get(id),m,drop)}
 let wx=null;
 function world(full){return {t:'world',wx,players:full?[...players.values()]:[...players.values()].map(({look,pass,name,gl,fxp,mu,...p})=>p),courts,server:myId,full:!!full}}
 function leaveCourts(id){for(const c of Object.values(courts)){const i=c.spots.indexOf(id);if(i>=0)c.spots[i]=null;if(!c.spots.some(Boolean))c.status='open'}}
 function fanMove(from,p){const m={t:'mv',id:from,p};for(const [id,c] of conns)if(id!==from)put(c,m,true);if(from!==myId)deliver(m)}
 function serverHandle(from,m){if(m.t==='me'){const p={...players.get(from),...m.p,id:from};players.set(from,p);fanMove(from,m.p);return}
  if(m.t==='relay'){sendTo(m.to,{t:'relay',from,data:m.data},!!m.drop);return}
  // to everyone in the park (effects, owner commands); small messages only
  if(m.t==='shout'){if(JSON.stringify(m.data||null).length>16000)return;broadcast({t:'relay',from,data:m.data,all:true});return}
  if(m.t==='court'){const c=courts[m.court];if(!c)return;
   if(m.op==='join'){if(c.status==='playing'||c.spots[m.spot])return;leaveCourts(from);c.spots[m.spot]=from;
    // every spot filled by real players → start the game for all of them
    if(c.spots.every(Boolean)){c.status='playing';for(const id of c.spots)sendTo(id,{t:'match',court:m.court,spots:c.spots,bots:false})}}
   else if(m.op==='leave'){leaveCourts(from)}
   else if(m.op==='bots'){if(!c.spots.includes(from)||c.status==='playing'||c.status==='starting')return;
    const go=()=>{const k=courts[m.court];if(!k||k.status!=='starting')return;if(!k.spots.some(Boolean)){k.status='open';broadcast(world(true));return}k.status='playing';for(const id of k.spots.filter(Boolean))sendTo(id,{t:'match',court:m.court,spots:k.spots,bots:true});broadcast(world(true))};
    c.status='starting';if(c.spots.length<=2)go();else{c.startAt=Date.now()+3000;setTimeout(go,3000)}}
   else if(m.op==='done'){if(c.spots.includes(from)){c.spots=c.spots.map(()=>null);c.status='open'}}
   broadcast(world(true))}}
 // ---- client side ----
 function deliver(m){if(!alive)return;ST.got++;if(m.t==='mv')on.move?.(m.id,m.p);else if(m.t==='world')on.world?.(m);else if(m.t==='relay')on.relay?.(m.from,m.data);else if(m.t==='match')on.match?.(m)}
 function toServer(m,drop){if(isHost)serverHandle(myId,m);else put(hostConn,m,drop)}
 let tick=0;
 let wn=0;function startServerLoop(){clearInterval(tick);tick=setInterval(()=>{players.set(myId,{...me,s:seq});for(const [id,c] of conns)if(!c.open){conns.delete(id);players.delete(id);leaveCourts(id)}const full=++wn%6===0;broadcast(world(full),!full)},400)}
 async function become(){return new Promise(res=>{const p=new Peer(PARK,{debug:0});let settled=false;
  p.on('open',()=>{settled=true;res(p)});p.on('error',e=>{if(!settled){settled=true;try{p.destroy()}catch{}res(null)}else if(e.type==='network'||e.type==='server-error')on.status?.('Connection trouble…')})})}
 async function connect(){peer?.destroy?.();
  const hostPeer=await become();
  if(hostPeer){peer=hostPeer;isHost=true;courts=freshCourts();players.clear();players.set(myId,{...me});on.status?.('Connected · direct link');
   peer.on('connection',c=>{let id=null;c.on('data',m=>{if(m?.t==='hello'){id=m.id;conns.set(id,c);players.set(id,m.p);broadcast(world(true));return}if(id)serverHandle(id,m)});c.on('close',()=>{if(id){conns.delete(id);players.delete(id);leaveCourts(id);broadcast(world(true))}})});
   peer.on('disconnected',()=>{try{peer.reconnect()}catch{}});startServerLoop();return}
  // someone else is the server: connect to them
  isHost=false;clearInterval(tick);peer=new Peer(undefined,{debug:0});
  await new Promise((ok,fail)=>{peer.on('open',ok);peer.on('error',fail)});
  hostConn=peer.connect(PARK,{reliable:true,serialization:'json'});
  await new Promise((ok,fail)=>{const to=setTimeout(()=>fail(Error('The park server did not answer.')),10000);hostConn.on('open',()=>{clearTimeout(to);ok()});hostConn.on('error',fail)});
  hostConn.send({t:'hello',id:myId,p:me});on.status?.('Connected · direct link');
  hostConn.on('data',deliver);
  // server left: wait a moment, then someone (maybe us) takes over
  hostConn.on('close',()=>{if(!alive)return;on.status?.('Park server left · reconnecting…');setTimeout(()=>connect().catch(e=>on.status?.(e.message)),400+Math.random()*1600)})}
 await connect();
 let seq=0,sentLook=0,lastHost=0;const mv=()=>{const {look,name,pass,gl,fxp,mu,...p}=me;p.s=++seq;if(performance.now()-sentLook>3000){sentLook=performance.now();p.look=look;p.name=name;p.pass=pass;p.gl=gl;p.fxp=fxp;p.mu=mu??null}return p};
 setInterval(()=>{if(!isHost&&hostConn?.open)put(hostConn,{t:'me',p:mv()},true)},66);
 return {id:myId,get isHost(){return isHost},
  update(p){Object.assign(me,p);if(isHost&&performance.now()-lastHost>60){lastHost=performance.now();const q=mv();players.set(myId,{...me,s:q.s});fanMove(myId,q)}},
  court(op,court,spot){toServer({t:'court',op,court,spot})},
  relay(to,data){if(to===myId)return;const k=data?.m?.t||data?.m?.k,drop=(data?.t==='game'&&(k==='p'||k==='g'))||(data?.t==='team'&&(k==='p'||k==='s'));toServer({t:'relay',to,data,drop},drop)},
  shout(data){toServer({t:'shout',data})},
  // the host decides the park's weather; everyone gets it with the roster
  setWeather(w){if(isHost&&w!==wx){wx=w;broadcast(world(false))}},
  // debug numbers (?debug): messages sent / skipped while busy / received, and how backed up each channel is
  get stats(){return {...ST,buffered:[...conns.values(),hostConn].filter(Boolean).map(c=>c.dataChannel?.bufferedAmount||0),ser:hostConn?.serialization}},
  close(){alive=false;try{peer?.destroy()}catch{}}}}
