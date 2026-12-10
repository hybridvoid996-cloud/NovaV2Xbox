export function mountFriendActions(host,person,{friends,account,onChat,status:initial,onChange=()=>{}}){
 if(Number(person.id)===Number(account.id))return;
 let status=[0,1,2,3].includes(initial)?initial:null,busy=false,checking=false,version=0,timer;
 const check=async()=>{let timeout;try{return await Promise.race([friends.statuses([person.id]),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Status check timed out')),3000)})])}finally{clearTimeout(timeout)}};
 const schedule=()=>{clearTimeout(timer);if(status===2){timer=setTimeout(async()=>{if(!host.isConnected)return;if(!document.hidden)await load();schedule()},30000);timer.unref?.()}};
 const note=document.createElement('small');note.className='rb-friend-action-note';note.setAttribute('role','status');
 const button=(text,action,disabled=false)=>{const b=document.createElement('button');b.type='button';b.className='rb-outline';b.textContent=text;b.disabled=disabled;b.onclick=action;return b};
 const act=async operation=>{if(busy)return;const turn=++version;busy=true;paint();try{await friends[operation](person.id);if(turn!==version)return;status=operation==='decline'?0:operation==='accept'?1:2;note.textContent=operation==='send'?'Request sent.':operation==='accept'?'Friend request accepted.':'Request declined.';
  paint();if(operation==='send')try{const confirmed=(await check()).get(Number(person.id));if([0,1,2,3].includes(confirmed)&&confirmed!==0)status=confirmed}catch{}
  onChange(status);globalThis.dispatchEvent?.(new CustomEvent('nova-roblox-friendship-changed',{detail:{accountId:Number(account.id),userId:Number(person.id),status}}));
 }catch(e){note.textContent=e.message}finally{busy=false;if(host.isConnected){paint();schedule()}}};
 function paint(){host.replaceChildren();if(status===1){host.append(button('Friends',null,true));if(onChat)host.append(button('Message',()=>onChat(person),busy))}else if(status===2)host.append(button('Request sent',null,true));else if(status===3)host.append(button('Accept',()=>act('accept'),busy),button('Decline',()=>act('decline'),busy));else host.append(button('Add friend',()=>act('send'),busy));host.append(note)}
 async function load(){if(checking||busy)return;const turn=++version;checking=true;try{const found=(await check()).get(Number(person.id));if(turn!==version)return;if(![0,1,2,3].includes(found))throw Error('Friend status is unavailable. You can still send a request.');status=found;note.textContent=''}catch{if(turn===version)note.textContent='Friend status is unavailable. You can still send a request.'}finally{checking=false;if(host.isConnected){paint();schedule()}}}
 paint();if(initial==null)void load();else schedule();return {dispose(){clearTimeout(timer);version++}};
}
