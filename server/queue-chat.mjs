import {randomUUID} from 'node:crypto';
export async function queueChat({db,uid,account,role,b={},now=Date.now()}){
 const staff=['owner','admin'].includes(role);
 const [queue,ban,mute]=await Promise.all(['novaQueue','novaChatV2/bans/'+uid,'novaChatV2/mutes/'+uid].map(path=>db.ref(path).get()));
 const q=queue.val()||{};
 if(ban.exists())throw Error('Your chat access is suspended.');
 if(!staff&&!q.waiting?.[uid])throw Error('Queue chat is available while you are waiting.');
 const ref=db.ref('novaQueueChat');
 if(b.op==='send'){
  if(Number(mute.val())>now)throw Error('You are currently muted.');
  const text=String(b.text||'').trim();if(!text||text.length>500)throw Error('Write a message of 1–500 characters.');
  const id=randomUUID();let limited=false;
  const result=await ref.transaction(raw=>{limited=false;const value=raw||{},messages=value.messages||{};
   if(Object.values(messages).some(m=>m.uid===uid&&now-m.at<3000)){limited=true;return;}
   messages[id]={id,uid,name:String(account.name||'Nova player').slice(0,40),text,role:staff?role:'member',at:now};
   const recent=Object.values(messages).filter(m=>now-m.at<86400000).sort((a,b)=>a.at-b.at).slice(-60);
   return {messages:Object.fromEntries(recent.map(m=>[m.id,m]))};
  },undefined,false);
  if(limited||!result.committed)throw Error('Wait a moment before sending another message.');
 }
 const snapshot=await ref.get();return {messages:Object.values(snapshot.val()?.messages||{}).filter(m=>now-m.at<86400000).sort((a,b)=>a.at-b.at).slice(-60)};
}
