import {readRobloxEntitlement} from './roblox-entitlements.mjs';
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
import WebSocket,{WebSocketServer} from 'ws';
import {services} from './voice-service.js';
import ownerControl from '../api/owner-control.js';

const LOCAL_ORIGINS=['http://localhost:8780','http://127.0.0.1:8780'];
export function gameOriginAllowed(origin,env=process.env){
 return typeof origin==='string'&&[...String(env.NOVA_ALLOWED_ORIGINS||'').split(',').map(s=>s.trim()),...LOCAL_ORIGINS].includes(origin);
}
export function gameTicket(uid,key,now=Date.now()){
 if(!key||key.length<43||typeof uid!=='string'||!uid||uid.length>128)throw Error('Game relay is not configured');
 const body=Buffer.from(JSON.stringify({uid,aud:'nova-roblox-game',iat:now,exp:now+600000,nonce:randomBytes(16).toString('hex')})).toString('base64url');
 return body+'.'+createHmac('sha256',key).update(body).digest('base64url');
}
export function verifyGameTicket(value,key,now=Date.now()){
 if(typeof value!=='string'||value.length>2048||!key||key.length<43)throw Error('Invalid game ticket');
 const [body,signature,...extra]=value.split('.');
 if(extra.length||!body||!signature)throw Error('Invalid game ticket');
 const received=Buffer.from(signature,'base64url'),expected=createHmac('sha256',key).update(body).digest();
 if(received.length!==expected.length||!timingSafeEqual(received,expected))throw Error('Invalid game ticket');
 const data=JSON.parse(Buffer.from(body,'base64url').toString());
 if(data.aud!=='nova-roblox-game'||typeof data.uid!=='string'||!data.uid||data.uid.length>128||
    !Number.isSafeInteger(data.iat)||!Number.isSafeInteger(data.exp)||data.iat>now+5000||
    data.exp<=now||data.exp-data.iat>600000)throw Error('Expired game ticket');
 return data;
}
const pausedSources=new WeakMap();
export function forwardGameFrame(source,target,packet,binary,onFailure){
 if(target.readyState!==WebSocket.OPEN)return onFailure('downstream-closed');
 target.send(packet,{binary});
 if(target.bufferedAmount<=1048576||pausedSources.has(source))return;
 source.pause();let timer,lastProgress=Date.now(),lastBuffered=target.bufferedAmount;
 const resume=()=>{clearInterval(timer);pausedSources.delete(source);source.removeListener('close',resume);if(source.readyState===WebSocket.OPEN)source.resume()};
 pausedSources.set(source,resume);
 source.once('close',resume);
 timer=setInterval(()=>{const buffered=target.bufferedAmount;if(buffered<lastBuffered)lastProgress=Date.now();lastBuffered=buffered;if(target.readyState!==WebSocket.OPEN||Date.now()-lastProgress>10000){resume();onFailure('buffer-stalled');}else if(buffered<262144)resume()},10);
 timer.unref?.();
}
async function authorize(req){
 const {auth}=await services(false);
 const who=await auth.verifyIdToken(String(req.headers.authorization||'').replace(/^Bearer /,''),true);
 let status=500,body='';
 await ownerControl({method:'POST',url:'/api/owner-control',headers:req.headers,body:{action:'robloxAccess'}},
  {statusCode:500,setHeader(){},end(value){status=this.statusCode;body=String(value||'')}});
 if(status!==200||JSON.parse(body).allowed!==true)throw Error('Roblox access is required');
 return who.uid;
}
async function gameAccess(uid,issuedAt){const {db}=await services(false);const access=await readRobloxEntitlement(db,uid);return access.allowed&&access.kickAt<=issuedAt;}
export function createGameGateway({env=process.env,authorizeUser=authorize,checkAccess=gameAccess,accessCheckMs=20000,upstreamURL='ws://127.0.0.1:8792/game',request=fetch}={}){
 const wss=new WebSocketServer({noServer:true,maxPayload:65536});
 const users=new Map(),tickets=new Map();let total=0;
 const key=()=>env.NOVA_GAME_TUNNEL_KEY;
 function reply(res,status,data){res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data));}
 async function http(req,res){
  const origin=req.headers.origin;
  res.setHeader('Vary','Origin');
  if(!gameOriginAllowed(origin,env))return reply(res,403,{error:'This Nova origin is not approved.'});
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods','POST, GET, OPTIONS');
  if(req.method==='OPTIONS'){res.statusCode=204;return res.end();}
  if(!key()||key().length<43)return reply(res,503,{available:false,error:'Game relay is not configured.'});
  if(req.method==='GET'){
   let healthy=false;
   try{const r=await request(new URL('/healthz',upstreamURL.replace('ws:','http:')),{signal:AbortSignal.timeout(2000)});healthy=r.ok;}catch{}
   return reply(res,healthy?200:503,{available:healthy});
  }
  if(req.method!=='POST')return reply(res,405,{error:'Use POST.'});
  let uid;try{uid=await authorizeUser(req);}catch{return reply(res,401,{error:'Sign in to an approved Nova Roblox account.'});}
  const now=Date.now(),last=tickets.get(uid)||0;
  if(now-last<1000)return reply(res,429,{error:'Wait a moment before reconnecting.'});
  if(tickets.size>=1000)for(const [id,time]of tickets)if(now-time>600000)tickets.delete(id);
  tickets.set(uid,now);
  return reply(res,200,{ticket:gameTicket(uid,key(),now),expiresAt:now+600000});
 }
 function upgrade(req,socket,head){
  if(!key()||!gameOriginAllowed(req.headers.origin,env)||total>=15){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
  wss.handleUpgrade(req,socket,head,client=>{
   total++;let uid,upstream,finished=false,attached=false,accessTimer,checking=false;
   const finish=(cause='forward-closed')=>{if(finished)return;finished=true;console.info('Nova game gateway closed: '+cause);clearTimeout(firstTimer);clearTimeout(lifetime);clearInterval(accessTimer);total--;if(uid){const count=(users.get(uid)||1)-1;count?users.set(uid,count):users.delete(uid);}try{client.close(1011,String(cause).slice(0,100))}catch{}try{upstream?.close()}catch{}};
   const firstTimer=setTimeout(()=>{client.close(1008,'Game authorization required');finish()},5000);
   const lifetime=setTimeout(()=>{client.close(1000,'Reconnect game relay');finish()},3600000);
   client.once('message',async(data,binary)=>{
    clearTimeout(firstTimer);
    try{
     if(binary||data.length>8192)throw Error();
     const message=JSON.parse(data.toString());
     if(message.type!=='connect')throw Error();
     const ticket=verifyGameTicket(message.auth,key());
     if((users.get(ticket.uid)||0)>=2)throw Error();
     if(!await checkAccess(ticket.uid,ticket.iat)||finished)throw Error('Access ended');
     if((users.get(ticket.uid)||0)>=2)throw Error('Session limit');uid=ticket.uid;users.set(uid,(users.get(uid)||0)+1);
     accessTimer=setInterval(async()=>{if(checking||finished)return;checking=true;try{if(!await checkAccess(uid,ticket.iat))finish('access-ended')}catch{finish('access-check-unavailable')}finally{checking=false}},accessCheckMs);accessTimer.unref?.();
     upstream=new WebSocket(upstreamURL,{origin:req.headers.origin,handshakeTimeout:5000,maxPayload:65536,perMessageDeflate:false});
     upstream.once('open',()=>{
      if(finished)return upstream.close();
      attached=true;upstream.send(JSON.stringify({type:'connect',url:message.url,options:message.options||{}}));
     });
     upstream.on('message',(packet,isBinary)=>{
      forwardGameFrame(upstream,client,packet,isBinary,finish);
     });
     upstream.on('close',code=>finish('bridge-closed-'+code));upstream.on('error',()=>finish('bridge-error'));
     client.on('message',(packet,isBinary)=>{
      if(!attached)return finish();
      forwardGameFrame(client,upstream,packet,isBinary,finish);
     });
    }catch{client.close(1008,'Invalid game authorization');finish();}
   });
   client.on('error',()=>finish('browser-error'));client.on('close',code=>finish('browser-closed-'+code));
  });
 }
 return {http,upgrade,close:()=>{for(const client of wss.clients)client.terminate();wss.close()}};
}
export const gameGateway=createGameGateway();
