// Match totals, rather than increments, keep replays and retries idempotent.
export async function arenaPoints(db,uid,b,now=Date.now()){
  const ref=db.ref('novaArena/'+uid);
  if(b.operation==='load')return {points:(await ref.child('points').get()).val()||0};
  const {room,id,score}=b;
  if(!/^RL[SDT](0[0-9]|1[01])$/.test(room)||!Number.isSafeInteger(id)||
     !Number.isInteger(score)||score<5||score>730||score%5)throw Error('Invalid Arena score');
  const raw=(await db.ref('novaHoops/rooms/'+room+'/world').get()).val();
  const match=raw&&JSON.parse(raw).wx;
  if(!match||match.kind!=='drop'||match.id!==id||!Number.isFinite(match.start)||
     now<match.start||now-match.start>600000||
     !Object.keys(match.teams||{}).some(k=>k.startsWith(uid+'t')&&k.length===uid.length+7))
    throw Error('Arena match unavailable');
  const key=room+'-'+id;
  const result=await ref.transaction(old=>{
    const recent=old?.recent||{},last=recent[key]?.score||0;
    for(const k in recent)if(now-recent[k].at>660000)delete recent[k];
    recent[key]={at:now,score:Math.max(last,score)};
    return {points:(old?.points||0)+Math.max(0,score-last),recent};
  });
  return {points:result.snapshot.val().points};
}
