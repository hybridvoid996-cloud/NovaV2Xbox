// 1v1 connection: two browsers talk directly (WebRTC) using PeerJS's free public broker only to find each other.
// The host's game is in charge of the ball and the score; the guest sends its moves and shots.
const PEERJS='https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const idFor=code=>'novahoops-'+code.toLowerCase();
export const newCode=()=>Array.from({length:5},()=>ALPHA[Math.floor(Math.random()*ALPHA.length)]).join('');

let loading=null;
function loadPeer(){if(window.Peer)return Promise.resolve(window.Peer);return loading||=new Promise((ok,fail)=>{const s=document.createElement('script');s.src=PEERJS;s.onload=()=>ok(window.Peer);s.onerror=()=>{loading=null;fail(Error('Could not load the connection library. Check your internet.'))};document.head.append(s)})}

// Returns {send(msg), close(), onMessage, onClose} once the other player is connected.
function wrap(peer,conn,handlers){const link={send(m){if(conn.open)conn.send(m)},close(){try{conn.close()}catch{}try{peer.destroy()}catch{}},get open(){return conn.open}};
 conn.on('data',m=>handlers.onMessage?.(m));conn.on('close',()=>handlers.onClose?.());conn.on('error',()=>handlers.onClose?.());return link}

export async function host(code,handlers={}){const Peer=await loadPeer();
 return new Promise((ok,fail)=>{const peer=new Peer(idFor(code),{debug:0});let done=false;
  peer.on('error',e=>{if(!done)fail(Error(e.type==='unavailable-id'?'That room code is taken. Try again.':'Connection error: '+(e.type||e.message)))});
  peer.on('open',()=>handlers.onWaiting?.());
  peer.on('connection',conn=>{if(done){conn.on('open',()=>{conn.send({t:'full'});setTimeout(()=>conn.close(),200)});return}conn.on('open',()=>{done=true;ok(wrap(peer,conn,handlers))})})})}

export async function join(code,handlers={}){const Peer=await loadPeer();
 return new Promise((ok,fail)=>{const peer=new Peer(undefined,{debug:0});let done=false;const timer=setTimeout(()=>{if(!done){fail(Error('No game found with that code.'));try{peer.destroy()}catch{}}},12000);
  peer.on('error',e=>{if(!done){clearTimeout(timer);fail(Error(e.type==='peer-unavailable'?'No game found with that code.':'Connection error: '+(e.type||e.message)))}});
  peer.on('open',()=>{const conn=peer.connect(idFor(code),{reliable:true});conn.on('open',()=>{done=true;clearTimeout(timer);ok(wrap(peer,conn,handlers))})})})}
