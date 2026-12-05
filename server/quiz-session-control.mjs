import {readHackOwnership} from './hack-shop.mjs';
export const QUIZ_PAUSE_MESSAGE='Your session has been paused by the owner. Please use the shared quiz service responsibly. You can reconnect when the owner resumes your access.';
const key=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v);
export async function quizSessionControl({db,uid,account,owner,b,now=Date.now()}){
  const base='novaControl/quizTools';
  if(b.op==='list'||b.op==='pause'){
    if(!owner)throw Error('Only the owner can manage quiz sessions.');
    if(b.op==='pause'){
      if(!key(b.uid)||typeof b.paused!=='boolean')throw Error('Choose a valid account and pause state.');
      await db.ref(base+'/paused/'+b.uid).set(b.paused?{at:now,by:uid}:null);
      return {ok:true};
    }
    const [sessions,paused]=await Promise.all(['sessions','paused'].map(p=>db.ref(base+'/'+p).get().then(s=>s.val()||{})));
    const rows=Object.entries(sessions).filter(([,s])=>now-s.at<45000).map(([id,s])=>({...s,id,paused:!!paused[s.uid]}));
    // Paused accounts stay visible even after their page closes.
    for(const id of Object.keys(paused))if(!rows.some(s=>s.uid===id))rows.push({id:'paused-'+id,uid:id,name:id,paused:true,state:'Offline',at:paused[id].at});
    return {sessions:rows};
  }
  if(b.op!=='heartbeat'||!key(b.session)||!['blooket-bots','kahoot-bots'].includes(b.product))throw Error('Invalid quiz session.');
  const paused=!!(await db.ref(base+'/paused/'+uid).get()).val();
  const owned=await readHackOwnership(db,uid);
  if(!owned[b.product])throw Error('This quiz tools pack is not owned by your account.');
  const id=uid+'_'+b.session;
  await db.ref(base+'/sessions/'+id).set({uid,name:String(account.name||'Nova user').slice(0,80),product:b.product,bots:Math.max(0,Math.min(60,Math.floor(Number(b.bots)||0))),state:paused?'Paused':b.active?'In room':'Menu open',at:now});
  return {paused,message:paused?QUIZ_PAUSE_MESSAGE:'',leaseMs:12000};
}
