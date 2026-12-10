import {control} from './control-client.js';
export function watchRobloxGameSession(){
 const sessionId=crypto.randomUUID();let stopped=false,busy=false,profile=null;
 const identity=e=>{if(e.detail?.id&&e.detail?.name)profile={id:e.detail.id,name:e.detail.name,photo:e.detail.photo||null}};
 addEventListener('nova-roblox-identity',identity);
 const check=async()=>{if(stopped||busy)return;busy=true;try{const result=await control('robloxSessionBeat',{sessionId,placeId:new URL(location.href).searchParams.get('placeId'),roblox:profile});if(!result.allowed){stopped=true;clearInterval(timer);location.replace('/roblox.html?accessEnded=1')}}catch{/* A temporary outage must not discard a healthy game. The relay enforces access independently. */}finally{busy=false}};
 const returned=event=>{if(event.key!=='nova.roblox.pool-return')return;try{const data=JSON.parse(event.newValue||'null');if(profile&&String(data?.id)===String(profile.id)){stopped=true;clearInterval(timer);location.replace('/roblox.html?accountReturned=1')}}catch{}};addEventListener('storage',returned);
 const timer=setInterval(check,20000);void check();
 addEventListener('pagehide',()=>{stopped=true;clearInterval(timer);removeEventListener('nova-roblox-identity',identity);removeEventListener('storage',returned)},{once:true});
}
