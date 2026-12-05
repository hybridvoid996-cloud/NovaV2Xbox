export async function loadFriendPresence(upstream,ids){
 const presence=new Map();
 await Promise.all(Array.from({length:Math.ceil(ids.length/50)},async(_,i)=>{
  try{const response=await upstream({url:'https://presence.roblox.com/v1/presence/users',method:'POST',headers:[['content-type','application/json']],body:new TextEncoder().encode(JSON.stringify({userIds:ids.slice(i*50,i*50+50)})).buffer});
   if(response.status!==200)return;
   const data=JSON.parse(new TextDecoder().decode(response.body));for(const p of data.userPresences||[])presence.set(p.userId,p);
  }catch{}
 }));return presence;
}
const rank=p=>p?.userPresenceType===2?0:p?.userPresenceType>0?1:2;
export function sortFriends(rows,presence){return [...rows].sort((a,b)=>rank(presence.get(a.id))-rank(presence.get(b.id)));
}
export function presenceLabel(p){return p?.userPresenceType===2?'Playing'+(p.lastLocation?' · '+p.lastLocation:''):p?.userPresenceType>0?'Online':'Offline'}
