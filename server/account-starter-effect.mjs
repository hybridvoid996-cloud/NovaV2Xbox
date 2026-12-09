import {starterEffectPool} from '../Public/src/starter-effect-pool.mjs';
import {readFile} from 'node:fs/promises';
import {randomInt} from 'node:crypto';
export function claimStarterEffect(root,uid,item,now){
 const gift=root?.starterEffects?.[uid];
 if(!gift?.offers?.includes(item))throw Error('Choose one of your four welcome effects.');
 if(gift.claimed){if(gift.claimed!==item)throw Error('Your free welcome effect has already been chosen.');return root;}
 root.inventory||={};root.inventory[uid]||={};
 if(!(root.inventory[uid][item]?.count>0))root.inventory[uid][item]={count:1,unlockedAt:now};
 gift.claimed=item;return root;
}
// A permanent per-inventory receipt lets retries finish without granting the
// same gift again after a trade. Avoid transactions over the busy store root.
export function claimStarterInventory(value,gift,item,now){
 if(!gift?.offers?.includes(item))throw Error('Choose one of your four welcome effects.');
 const inventory=structuredClone(value||{}),receipt=inventory._welcomeEffect;
 if(gift.claimed&&gift.claimed!==item||receipt&&receipt.item!==item)throw Error('Your free welcome effect has already been chosen.');
 if(receipt||gift.claimed){if(!(inventory[item]?.count>0))throw Error('Your welcome effect was already claimed and is no longer in your collection.');}
 else if(!(inventory[item]?.count>0))inventory[item]={count:1,unlockedAt:now};
 inventory._welcomeEffect=receipt||{item,at:now};return inventory;
}
export async function accountStarterEffect({db,uid,account,b,now}){
 const catalog=JSON.parse(await readFile(new URL('../Public/profile-assets/catalog.json',import.meta.url),'utf8'));
 const pool=starterEffectPool(catalog);
 const ref=db.ref('novaControl/starterEffects/'+uid);
 let gift=(await ref.get()).val();
 if(!gift||(!gift.claimed&&gift.version!==2)){
  if(!gift&&account.onboardingComplete)throw Error('Welcome effects are available during new account setup.');
  const choices=[...pool];for(let i=choices.length-1;i>0;i--){const j=randomInt(i+1);[choices[i],choices[j]]=[choices[j],choices[i]];}
  const tx=await ref.transaction(old=>old?.claimed||old?.version===2?old:{offers:choices.slice(0,4).map(i=>i.id),at:now,version:2});gift=tx.snapshot.val();
 }
 if(b.op==='claim'){
  if(!pool.some(i=>i.id===b.item))throw Error('Only common profile effects are available.');
  let failure;
  const tx=await db.ref('novaControl/inventory/'+uid).transaction(value=>{failure=null;try{return claimStarterInventory(value,gift,b.item,now)}catch(e){failure=e;return;}});
  if(failure||!tx.committed)throw failure||Error('Could not save your welcome effect.');
  await ref.update({claimed:b.item});
  await db.ref('novaChatV2/profiles/'+uid+'/effect').set(b.item);
  gift={...gift,claimed:b.item};
 }else if(b.op!=='offers')throw Error('Invalid welcome effect action.');
 return {items:gift.offers.map(id=>pool.find(i=>i.id===id)).filter(Boolean),claimed:gift.claimed||null};
}
