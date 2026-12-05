export const CHAT_BASE='https://apis.roblox.com/platform-chat-api/v1/';
export function conversationRows(result){const rows=Array.isArray(result)?result:result?.conversations||result?.data;if(!Array.isArray(rows))throw Error('Roblox did not return a conversation list.');return rows.filter(r=>/^[1-9]\d*$/.test(String(r.id)))}
export function participants(row){const data=row.user_data||{};return (row.participants||row.participant_user_ids||[]).map(p=>{const id=typeof p==='object'?p.targetId||p.userId||p.id:p;const user=Array.isArray(data)?data.find(u=>String(u.id||u.user_id)===String(id)):data[id];return {...user,...(typeof p==='object'?p:{}),id:Number(id)}})}
export function messageRows(result){const rows=Array.isArray(result)?result:result?.messages||result?.data;if(!Array.isArray(rows))throw Error('Roblox did not return messages.');return [...rows].sort((a,b)=>new Date(a.created_at||a.sent||0)-new Date(b.created_at||b.sent||0))}
export function chatError(status,detail=''){if(status===401)return 'Your Roblox session expired. Reconnect your account.';if(status===403)return 'Roblox did not allow this chat request. Your account’s communication permissions apply.';if(status===429)return 'Roblox is receiving too many chat requests. Wait a moment and retry.';if(status>=500)return 'Roblox chat is temporarily unavailable. Try again shortly.';return detail||'Roblox could not complete the chat request.'}
export function createChatAPI(upstream){
 let csrf='';
 async function call(path,body){
  const send=()=>upstream({url:CHAT_BASE+path,method:body?'POST':'GET',headers:[['accept','application/json'],...(body?[['content-type','application/json'],...(csrf?[['x-csrf-token',csrf]]:[])]:[])],body:body?new TextEncoder().encode(JSON.stringify(body)).buffer:null});
  let r=await send();const header=n=>r.headers?.find(([k])=>k.toLowerCase()===n)?.[1];
  if(body&&r.status===403&&!header('rblx-challenge-id')&&header('x-csrf-token')){csrf=header('x-csrf-token');r=await send()}
  if(header('rblx-challenge-id'))throw Error('Roblox requires verification before continuing this chat.');
  let data;try{data=JSON.parse(new TextDecoder().decode(r.body))}catch{}
  if(r.status>=400)throw Error(chatError(r.status,data?.errors?.[0]?.message));if(!data)throw Error('Roblox returned an unreadable chat response.');return data;
 }
 return {list:()=>call('get-user-conversations?include_user_data=true&pageSize=30'),messages:id=>call('get-conversation-messages?conversation_id='+encodeURIComponent(id)+'&pageSize=30'),send:async(id,text)=>{const data=await call('send-messages',{conversation_id:String(id),messages:[{content:text}]});const sent=data.messages?.[0];if(sent?.status!=='success'||!sent.id)throw Error('Roblox did not confirm delivery. Your message has been kept.');return sent}};
}
