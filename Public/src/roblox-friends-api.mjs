const FRIENDS='https://friends.roblox.com/v1';
const userId=value=>{const id=Number(value);if(!Number.isSafeInteger(id)||id<1)throw Error('Choose a valid Roblox user.');return id};
export function createRobloxFriends({request,upstream,account}){
 let csrf='';
 async function write(target,operation){
  const id=userId(target);if(id===userId(account.id))throw Error('You cannot add yourself.');
  if(!['request-friendship','accept-friend-request','decline-friend-request'].includes(operation))throw Error('Choose a friend action.');
  const send=()=>upstream({url:FRIENDS+'/users/'+id+'/'+operation,method:'POST',headers:[['content-type','application/json'],...(csrf?[['x-csrf-token',csrf]]:[])],body:new TextEncoder().encode('{}').buffer});
  let response=await send();const header=name=>response.headers?.find(([k])=>k.toLowerCase()===name)?.[1];
  if(response.status===403&&!header('rblx-challenge-id')&&header('x-csrf-token')){csrf=header('x-csrf-token');response=await send()}
  if(header('rblx-challenge-id'))throw Error('Roblox requires verification. Complete it on Roblox, then try again.');
  if(response.status===401)throw Error('Your Roblox session expired. Reconnect your account.');
  if(response.status===429)throw Error('Too many friend requests. Wait a little before trying again.');
  let body;try{body=JSON.parse(new TextDecoder().decode(response.body))}catch{}
  if(response.status>=400||body?.success===false)throw Error(body?.errors?.[0]?.message||'Roblox could not complete this friend request. Account privacy or request limits may prevent it.');
  return body||{};
 }
 return {
  async search(value,cursor=''){
   const query=String(value).trim().replace(/^@/,'');if(query.length<3)return {data:[],nextPageCursor:null};
   const results=await Promise.allSettled([
    request('https://users.roblox.com/v1/users/search?keyword='+encodeURIComponent(query)+'&limit=25'+(cursor?'&cursor='+encodeURIComponent(cursor):'')),
    cursor?Promise.resolve(null):upstream({url:'https://users.roblox.com/v1/usernames/users',method:'POST',headers:[['content-type','application/json']],body:new TextEncoder().encode(JSON.stringify({usernames:[query],excludeBannedUsers:true})).buffer}).then(r=>{if(r.status!==200)return null;return JSON.parse(new TextDecoder().decode(r.body))})
   ]);
   const broad=results[0].status==='fulfilled'?results[0].value:null,exact=results[1].status==='fulfilled'?results[1].value:null;
   if(!broad&&!exact?.data?.length)throw results[0].reason||Error('Roblox people search is unavailable. Try again.');
   const rows=new Map();for(const person of [...(exact?.data||[]),...(broad?.data||[])])if(person.id&&!person.isBanned&&!rows.has(person.id))rows.set(person.id,person);
   return {data:[...rows.values()],nextPageCursor:broad?.nextPageCursor||null};
  },
  async requests(cursor=''){const result=await request(FRIENDS+'/my/friends/requests?limit=100'+(cursor?'&cursor='+encodeURIComponent(cursor):'')+'&sortOrder=Desc');if(!Array.isArray(result?.data))throw Error('Roblox could not load incoming friend requests.');return {...result,data:result.data.map(row=>row.user||row).filter(p=>Number.isSafeInteger(Number(p.id))&&Number(p.id)>0).map(p=>({...p,id:Number(p.id)}))}},
  async statuses(ids){const clean=[...new Set(ids.map(userId))].filter(id=>id!==Number(account.id)),map=new Map();for(let i=0;i<clean.length;i+=50){const r=await request(FRIENDS+'/users/'+userId(account.id)+'/friends/statuses?userIds='+clean.slice(i,i+50).join(','));for(const p of r.data||[]){const id=Number(p.id??p.userId),status=Number(p.status);if(clean.includes(id)&&Number.isInteger(status)&&status>=0&&status<=3)map.set(id,status)}}return map},
  send:id=>write(id,'request-friendship'),accept:id=>write(id,'accept-friend-request'),decline:id=>write(id,'decline-friend-request')
 };
}
