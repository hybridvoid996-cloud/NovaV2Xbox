// Nova BattleGround gifts: send an emote, accessory or aura to another Nova player for free.
// These items are only looks and have no price, so nothing is taken from the sender. To keep it from being spammed:
// 5 gifts a day per sender, at most 30 waiting per player, and the note is picked from a short fixed list.
import {giftable,byId,GIFT_NOTES,GIFTS_PER_DAY} from '../Public/src/battleground/items.mjs';
import {battlegroundOwner} from './battleground-owner.mjs';
const validUid=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v),validId=v=>typeof v==='string'&&/^[a-f0-9-]{36}$/.test(v);
const MAX_WAITING=30,BOX='novaControl/bgGifts/',CLOCK='novaControl/bgGiftClock/';

export async function battlegroundGift({db,uid,account,b,now}){
 if((await db.ref('novaControl/siteBans/'+uid).get()).exists())throw Error('Your account cannot use gifts right now.');
 if(typeof b.op==='string'&&b.op.startsWith('owner'))return battlegroundOwner({db,uid,account,b,now});
 if(b.op==='inbox'){
  const all=(await db.ref(BOX+uid).get()).val()||{};
  const gifts=Object.values(all).filter(g=>byId[g?.item]).sort((x,y)=>x.at-y.at).slice(0,MAX_WAITING).map(g=>({id:g.id,item:g.item,fromName:g.fromName,note:GIFT_NOTES[g.note]||'',at:g.at}));
  const clock=(await db.ref(CLOCK+uid).get()).val();
  return {gifts,left:Math.max(0,GIFTS_PER_DAY-(clock?.day===day(now)?Object.keys(clock.sent||{}).length:0))};
 }
 if(b.op==='claim'){
  if(!validId(b.id))throw Error('Gift not found.');
  const ref=db.ref(BOX+uid+'/'+b.id),gift=(await ref.get()).val();if(!gift)throw Error('Gift not found.');
  await ref.set(null);return {item:gift.item};
 }
 if(b.op!=='send')throw Error('Unknown gift action.');
 if(!validId(b.requestId))throw Error('A gift ID is required.');
 if(!validUid(b.to))throw Error('Choose a Nova player.');
 if(b.to===uid)throw Error('Choose another Nova player.');
 if(typeof b.item!=='string'||!Object.hasOwn(byId,b.item)||!giftable(b.item))throw Error('That item cannot be gifted.');
 const note=Number.isInteger(b.note)&&GIFT_NOTES[b.note]?b.note:-1;
 const [target,banned,box]=await Promise.all([db.ref('novaAccounts/'+b.to).get(),db.ref('novaControl/siteBans/'+b.to).get(),db.ref(BOX+b.to).get()]);
 if(!target.exists()||banned.exists())throw Error('That player is unavailable.');
 const waiting=box.val()||{};
 if(!waiting[b.requestId]&&Object.keys(waiting).length>=MAX_WAITING)throw Error('That player has too many unopened gifts.');
 // Count it against today's limit. A repeat of the same request is not counted twice.
 let repeat=false;const today=day(now);
 const tx=await db.ref(CLOCK+uid).transaction(old=>{
  const c=old?.day===today?old:{day:today,sent:{}},sent=c.sent||{};
  repeat=!!sent[b.requestId];if(repeat)return old;
  if(Object.keys(sent).length>=GIFTS_PER_DAY)return;
  return {day:today,sent:{...sent,[b.requestId]:b.to}};
 });
 if(!tx.committed)throw Error('You can send '+GIFTS_PER_DAY+' gifts a day. Try again tomorrow.');
 const left=Math.max(0,GIFTS_PER_DAY-Object.keys(tx.snapshot.val()?.sent||{}).length);
 if(!repeat)await db.ref(BOX+b.to+'/'+b.requestId).set({id:b.requestId,from:uid,fromName:String(account?.name||'A Nova player').slice(0,60),item:b.item,note,at:now});
 return {ok:true,left};
}
const day=now=>new Date(now).toISOString().slice(0,10);
