// A gift grants under the recipient's inventory transaction, not the shared economy root.
// The claim marker survives a lost response or a failed final gift-status write.
export function grantGiftInventory(inventory,gift,now){
 inventory||={};inventory.__giftClaims||={};
 if(inventory.__giftClaims[gift.id])return inventory;
 for(const id of gift.items||[])inventory[id]={...inventory[id],count:(inventory[id]?.count||0)+1,unlockedAt:inventory[id]?.unlockedAt||now};
 inventory.__giftClaims[gift.id]={at:now};return inventory;
}
export function publicGiftInventory(inventory){const {__giftClaims,...items}=inventory||{};return items}
export async function openGiftFast(db,uid,id,now){
 const saved=(await db.ref('novaControl/shopGifts/'+uid+'/'+id).get()).val();
 if(!saved)throw Error('Gift not found.');const gift={...saved,id};
 if(gift.opened)return {gift,inventory:publicGiftInventory((await db.ref('novaControl/inventory/'+uid).get()).val())};
 const result=await db.ref('novaControl/inventory/'+uid).transaction(value=>grantGiftInventory(value,gift,now));
 if(!result.committed)throw Error('Gift could not be opened. Retry.');
 await db.ref('novaControl/shopGifts/'+uid+'/'+id).update({opened:true,openedAt:now});
 return {gift:{...gift,opened:true,openedAt:now},inventory:publicGiftInventory(result.snapshot.val())};
}
