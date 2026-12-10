export function createFriendRequestPoller({friends,onUpdate=()=>{},onNew=()=>{},onError=()=>{},seen=[]}){
 let previous=new Set(seen.map(Number)),busy=false,disposed=false;
 return {async refresh(){if(busy||disposed)return;busy=true;try{const result=await friends.requests();if(disposed)return;const rows=result.data,newRows=rows.filter(p=>!previous.has(Number(p.id)));previous=new Set(rows.map(p=>Number(p.id)));onUpdate(rows,result);if(newRows.length)onNew(newRows)}catch(error){if(!disposed)onError(error)}finally{busy=false}},dispose(){disposed=true}};
}
export function mountRobloxFriendRequests({friends,account,images,onOpenRequests}){
 const key='nova-roblox-requests-seen-'+account.id;let seen=[];try{const value=JSON.parse(sessionStorage.getItem(key)||'[]');if(Array.isArray(value))seen=value.slice(0,100)}catch{}
 const badge=document.createElement('span');badge.className='rb-friend-request-badge';badge.hidden=true;badge.setAttribute('aria-label','Pending Roblox friend requests');document.querySelector('.rb-side nav [data-page="Friends"]')?.append(badge);
 const style=document.createElement('link');style.rel='stylesheet';style.href='/src/roblox-friend-requests.css?v=1';document.head.append(style);
 let notice,noticeTimer,revision=0;const emit=rows=>globalThis.dispatchEvent(new CustomEvent('nova-roblox-friend-requests',{detail:{accountId:Number(account.id),requests:rows}}));
 const poller=createFriendRequestPoller({friends,seen,onUpdate:(rows,result)=>{badge.textContent=String(rows.length)+(result.nextPageCursor?'+':'');badge.hidden=!rows.length;try{sessionStorage.setItem(key,JSON.stringify(rows.map(p=>p.id)))}catch{}emit(rows)},onNew:async rows=>{
  const turn=++revision;notice?.remove();clearTimeout(noticeTimer);const person=rows[0],display=person.displayName||person.name||'A Roblox player';
  notice=document.createElement('aside');notice.className='rb-friend-request-toast';notice.setAttribute('role','status');
  const avatar=document.createElement('img'),body=document.createElement('div'),eyebrow=document.createElement('small'),title=document.createElement('strong'),copy=document.createElement('p'),view=document.createElement('button'),dismiss=document.createElement('button');avatar.alt='';avatar.src='/src/page-icons/roblox-avatar-fallback.svg';eyebrow.textContent='ROBLOX · FRIEND REQUEST';title.textContent=rows.length===1?display:rows.length+' new friend requests';copy.textContent=rows.length===1?'Wants to add you as a friend.':display+' and '+(rows.length-1)+' more people want to connect.';view.type=dismiss.type='button';view.textContent='View requests';view.onclick=()=>{notice?.remove();onOpenRequests()};dismiss.textContent='×';dismiss.className='rb-friend-request-dismiss';dismiss.setAttribute('aria-label','Dismiss friend request notification');dismiss.onclick=()=>notice?.remove();body.append(eyebrow,title,copy,view);notice.append(avatar,body,dismiss);document.body.append(notice);noticeTimer=setTimeout(()=>notice?.remove(),18000);
  try{const pics=await images([person.id]);if(turn===revision&&pics.get(person.id))avatar.src=pics.get(person.id)}catch{}avatar.onerror=()=>{avatar.onerror=null;avatar.src='/src/page-icons/roblox-avatar-fallback.svg'};
 }});
 const refresh=()=>{if(!document.hidden)void poller.refresh()};
 const changed=event=>{if(Number(event.detail?.accountId)===Number(account.id))refresh()};
 document.addEventListener('visibilitychange',refresh);addEventListener('nova-roblox-friendship-changed',changed);const timer=setInterval(refresh,30000);refresh();
 return {refresh,dispose(){revision++;poller.dispose();clearInterval(timer);clearTimeout(noticeTimer);document.removeEventListener('visibilitychange',refresh);removeEventListener('nova-roblox-friendship-changed',changed);badge.remove();notice?.remove();style.remove()}};
}
