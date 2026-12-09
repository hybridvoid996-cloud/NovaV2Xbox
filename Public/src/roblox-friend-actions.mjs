export function mountFriendActions(host,person,{friends,account,onChat,status:initial,onChange=()=>{}}){
 if(Number(person.id)===Number(account.id))return;
 let status=initial,busy=false;
 const note=document.createElement('small');note.className='rb-friend-action-note';note.setAttribute('role','status');
 const button=(text,action,disabled=false)=>{const b=document.createElement('button');b.type='button';b.className='rb-outline';b.textContent=text;b.disabled=disabled;b.onclick=action;return b};
 const act=async operation=>{if(busy)return;busy=true;paint();try{await friends[operation](person.id);status=operation==='decline'?0:operation==='accept'?1:2;note.textContent=operation==='send'?'Request sent.':operation==='accept'?'Friend request accepted.':'Request declined.';onChange(status)}catch(e){note.textContent=e.message}finally{busy=false;if(host.isConnected)paint()}};
 function paint(){host.replaceChildren();if(status===1){host.append(button('Friends',null,true));if(onChat)host.append(button('Chat',()=>onChat(person)))}else if(status===2)host.append(button('Request sent',null,true));else if(status===3)host.append(button('Accept',()=>act('accept'),busy),button('Decline',()=>act('decline'),busy));else if(status===0)host.append(button('Add Friend',()=>act('send'),busy));else host.append(button('Check friend status',()=>load(),busy));host.append(note)}
 async function load(){if(busy)return;busy=true;paint();try{status=(await friends.statuses([person.id])).get(Number(person.id));if(status==null)throw Error('Friend status unavailable. Please retry.');note.textContent=''}catch(e){note.textContent=e.message}finally{busy=false;if(host.isConnected)paint()}}
 paint();if(status==null)void load();
}
