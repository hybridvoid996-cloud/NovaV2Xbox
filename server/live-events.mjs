import {services} from './voice-service.js';
import {relayOriginAllowed} from './relay-origin.mjs';
export function liveEventCors(req,res){
 if(!req.headers?.origin)return true;
 if(!relayOriginAllowed(req)){res.statusCode=403;res.end();return false}
 res.setHeader('Access-Control-Allow-Origin',req.headers.origin);
 res.setHeader('Vary','Origin');
 res.setHeader('Access-Control-Allow-Methods','GET, OPTIONS');
 res.setHeader('Access-Control-Allow-Headers','Authorization');
 return true;
}
// Send only invalidation signals. Authorized feed endpoints still decide which
// announcements, poll results and vote choices each account may see.
export function attachLiveSignals(db,emit){
 const subscriptions=['novaControl/live','novaControl/liveVotes','novaControl/polls','novaControl/updates','novaControl/events','novaChatV2/channels/announcements/messages'].map(path=>{const ref=db.ref(path);const listener=()=>emit();ref.on('value',listener,()=>emit());return ()=>ref.off('value',listener)});
 return ()=>subscriptions.forEach(stop=>stop());
}
export default async function handler(req,res){
 if(!liveEventCors(req,res))return;
 if(req.method==='OPTIONS'){res.statusCode=204;return res.end()}
 if(req.method!=='GET'){res.statusCode=405;return res.end()}
 let backend,who;
 try{backend=await services(false);who=await backend.auth.verifyIdToken((req.headers.authorization||'').replace(/^Bearer /,''),true);
  if(who.firebase?.sign_in_provider==='anonymous')throw Error();
  const [account,ban]=await Promise.all(['novaAccounts/'+who.uid,'novaControl/siteBans/'+who.uid].map(path=>backend.db.ref(path).get()));if(!account.exists()||ban.exists())throw Error();
 }catch{res.statusCode=503;res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({error:'Live updates unavailable; automatic refresh remains active.'}))}
 res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-store, no-transform','Connection':'keep-alive','X-Accel-Buffering':'no'});res.flushHeaders?.();
 let debounce,closed=false;const send=()=>{if(closed||debounce)return;debounce=setTimeout(()=>{debounce=null;if(!closed)res.write('data: changed\n\n')},120)};
 const stop=attachLiveSignals(backend.db,send);res.write(': connected\n\n');
 const heartbeat=setInterval(()=>{if(!closed)res.write(': heartbeat\n\n')},15000);
 const lifetime=setTimeout(()=>{cleanup();res.end()},50000);
 function cleanup(){if(closed)return;closed=true;clearTimeout(debounce);clearInterval(heartbeat);clearTimeout(lifetime);stop()}
 res.on('close',cleanup);res.on('error',cleanup);
}
