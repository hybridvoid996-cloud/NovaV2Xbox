export async function loadRobloxFriends(request,id){
 const rows=new Map(),seen=new Set();let cursor='';
 try{for(let page=0;page<25;page++){const result=await request('https://friends.roblox.com/v1/users/'+id+'/friends/find?limit=50'+(cursor?'&cursor='+encodeURIComponent(cursor):''));const data=result.PageItems||result.pageItems||result.data||[];for(const item of data){const p=item.user||item,uid=Number(p.id||p.userId);if(Number.isSafeInteger(uid)&&uid>0)rows.set(uid,{...p,id:uid})}const next=result.NextCursor||result.nextCursor||result.nextPageCursor;if(!next||seen.has(next))break;seen.add(next);cursor=next}return {data:[...rows.values()]}}
 catch(error){if(rows.size)return {data:[...rows.values()],partial:true};return request('https://friends.roblox.com/v1/users/'+id+'/friends')}
}
export async function hydrateRobloxPeople(upstream,rows){
 const users=rows.map(p=>({...p,id:Number(p.id||p.userId)})).filter(p=>Number.isSafeInteger(p.id)&&p.id>0),missing=[...new Set(users.filter(p=>!p.name||!p.displayName).map(p=>p.id))],names=new Map();
 // Roblox caps the user lookup batch. Small sequential batches avoid bursts on shared relays.
 for(let i=0;i<missing.length;i+=100){try{const response=await upstream({url:'https://users.roblox.com/v1/users',method:'POST',headers:[['content-type','application/json']],body:new TextEncoder().encode(JSON.stringify({userIds:missing.slice(i,i+100),excludeBannedUsers:true})).buffer});if(response.status!==200)continue;const data=JSON.parse(new TextDecoder().decode(response.body));for(const p of data.data||[])names.set(Number(p.id),p)}catch{}}
 return users.map(p=>({...p,...names.get(p.id)}));
}
