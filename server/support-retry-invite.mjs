export function publicRetryInvite(value,now){return value&&typeof value.id==='string'&&value.until>now&&!value.respondedAt?{id:value.id,greetingName:String(value.greetingName||'').slice(0,80),message:String(value.message||'Would you like another account recovery review?').slice(0,500),until:value.until}:null;}
export async function accountRetryInvite({db,uid,b,now}){
 const ref=db.ref('novaAccountSupport/retryInvites/'+uid),value=(await ref.get()).val();
 if(b.op==='status')return {invite:publicRetryInvite(value,now)};
 if(b.op!=='respond'||!['retry','dismiss'].includes(b.choice))throw Error('Choose whether to retry account support.');
 const tx=await ref.transaction(v=>!v?v:v&&v.id===b.id&&v.until>now?{...v,respondedAt:v.respondedAt||now,choice:v.choice||b.choice}:undefined);
 if(!tx.committed)throw Error('This invitation expired. You can still open Account Support.');return {ok:true};
}
export function retrySupportRoom(room,inviteId,now){
 if(!publicRetryInvite(room?.retryInvite,now)||room.retryInvite.id!==inviteId)throw Error('This recovery invitation is unavailable.');
 if(room.status!=='closed')throw Error('This room is already open. Continue with its owner.');
 return {...room,status:'waiting',owner:null,ownerSeenAt:0,ai:false,approval:null,recovery:null,recoveryUntil:0,claimed:false,claimId:null,claimAt:0,retryInvite:{...room.retryInvite,respondedAt:now,choice:'retry'}};
}
