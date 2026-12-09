import {checkCoinTransfer} from './code-coin-hold.mjs';
import {applyTrade,tradeOffer,attemptTrade} from './shop-trades.mjs';
import {SHOP_SEASON} from './shop-season.mjs';
const valid=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
function notify(root,r,event,now){root.tradeNotices||={};for(const uid of [r.from,r.to]){root.tradeNotices[uid]||={};root.tradeNotices[uid][r.id+'-live-'+event]={author:'nova-bot',kind:'shop-trade',tradeId:r.id,subject:event==='invited'?'Live trade invitation':event==='open'?'Your trade room is ready':'Trade '+event,text:event==='invited'?r.fromName+' invited '+r.toName+' to a live trade. Open Shop → Trading to join.':event==='open'?'Add cosmetics and coins, chat, then both confirm the same offer.':'Open Shop → Trading to review this trade.',staffName:'Nova Shop',createdAt:now}}}
function owns(root,uid,offer,now){checkCoinTransfer(root.progress?.[uid],offer.coins,now);if(root.siteBans?.[uid])throw Error('This trader is unavailable.');if((root.progress?.[uid]?.coins||0)<offer.coins)throw Error('Not enough coins for this offer.');for(const [id,n]of Object.entries(offer.items))if((root.inventory?.[uid]?.[id]?.count||0)<n)throw Error('You no longer own these cosmetics.')}
export function applyLiveTrade(root,uid,b,items,now){root.liveTrades||={};root.liveTradeUsers||={};
 if(b.op==='liveInvite'){if(root.shopSeason?.version!==SHOP_SEASON||root.shopSeason.status!=='ready')throw Error('The shop is preparing. Retry shortly.');if(!valid(b.requestId)||!b.to||b.to===uid)throw Error('Choose another player.');const old=root.liveTrades[b.requestId];if(old){if(old.from!==uid||old.to!==b.to)throw Error('Invitation ID already used.');return old}if(root.trades?.[b.requestId])throw Error('Invitation ID already used.');if(root.siteBans?.[uid]||root.siteBans?.[b.to])throw Error('This trader is unavailable.');if(now-(root.liveTradeClock?.[uid]||0)<5000)throw Error('Wait five seconds before inviting again.');const active=Object.values(root.liveTrades).filter(r=>['invited','open'].includes(r.state)&&r.expires>now);if(active.filter(r=>[r.from,r.to].includes(uid)).length>=5||active.filter(r=>[r.from,r.to].includes(b.to)).length>=10)throw Error('Finish an existing trade first.');root.liveTradeClock||={};root.liveTradeClock[uid]=now;const r=root.liveTrades[b.requestId]={id:b.requestId,from:uid,to:b.to,fromName:String(b.fromName||'Nova player').slice(0,100),toName:String(b.toName||'Nova player').slice(0,100),state:'invited',revision:0,offers:{[uid]:{coins:0,items:{}},[b.to]:{coins:0,items:{}}},confirmations:{},messages:{},createdAt:now,expires:now+1800000,season:SHOP_SEASON};for(const id of [uid,b.to]){root.liveTradeUsers[id]||={};root.liveTradeUsers[id][r.id]=now}notify(root,r,'invited',now);return r}
 const r=root.liveTrades[b.id];if(!r||![r.from,r.to].includes(uid))throw Error('Trade room not found.');if(!['invited','open'].includes(r.state))return r;if(r.expires<=now||r.season!==root.shopSeason?.version){r.state='expired';notify(root,r,'expired',now);return r}if(root.siteBans?.[uid]||root.siteBans?.[r.from]||root.siteBans?.[r.to])throw Error('This trader is unavailable.');
 if(b.op==='liveCancel'){r.state='cancelled';notify(root,r,'cancelled',now);return r}
 if(b.op==='liveJoin'){if(uid!==r.to)throw Error('Only the invited player can join.');if(r.state==='invited'){r.state='open';notify(root,r,'open',now)}return r}
 if(r.state!=='open')throw Error('Waiting for the other player to join.');
 if(b.op==='liveChat'){if(!valid(b.requestId))throw Error('Message ID required.');r.messages||={};if(r.messages[b.requestId])return r;const text=String(b.text||'').trim();if(!text||text.length>500)throw Error('Write 1–500 characters.');if(Object.values(r.messages).some(m=>m.uid===uid&&now-m.at<700))throw Error('Please slow down.');r.messages[b.requestId]={uid,text,at:now};const keys=Object.keys(r.messages).sort((a,z)=>r.messages[a].at-r.messages[z].at);while(keys.length>60)delete r.messages[keys.shift()];return r}
 if(!['liveOffer','liveConfirm'].includes(b.op))throw Error('Choose a room action.');if(b.revision!==r.revision)throw Error('The offer changed. Review both sides again.');
 if(b.op==='liveOffer'){const offer=tradeOffer(b.offer,items);owns(root,uid,offer,now);if(JSON.stringify(offer)===JSON.stringify(r.offers[uid]))return r;r.offers[uid]=offer;r.revision++;r.confirmations={};return r}
 const give=tradeOffer(r.offers[r.from],items),want=tradeOffer(r.offers[r.to],items);if(!give.coins&&!want.coins&&!Object.keys(give.items).length&&!Object.keys(want.items).length)throw Error('Add something before confirming.');owns(root,r.from,give,now);owns(root,r.to,want,now);r.confirmations||={};r.confirmations[uid]=r.revision;
 if([r.from,r.to].every(id=>r.confirmations[id]===r.revision)){root.trades||={};if(root.trades[r.id])throw Error('Trade receipt already exists.');root.tradeUsers||={};root.trades[r.id]={id:r.id,from:r.from,to:r.to,fromName:r.fromName,toName:r.toName,give,want,state:'pending',createdAt:r.createdAt,expires:r.expires,season:r.season};for(const id of [r.from,r.to]){root.tradeUsers[id]||={};root.tradeUsers[id][r.id]=now}applyTrade(root,r.to,{op:'accept',id:r.id},items,now);r.state='completed';r.closedAt=now}return r;
}
// Join, chat, offer edits and cancel only change the room itself, so they run as a small
// transaction on that room. Confirming (which can settle coins and cosmetics) and invites
// still use the full shop transaction.
const ROOM_OPS=['liveJoin','liveChat','liveOffer','liveCancel'];
async function roomAction(db,uid,payload,items,now){
 if(!valid(payload.id))throw Error('Trade room not found.');
 const roomRef=db.ref('novaControl/liveTrades/'+payload.id),first=(await roomRef.get()).val();
 if(!first||![first.from,first.to].includes(uid))throw Error('Trade room not found.');
 const people=[first.from,first.to],read=path=>db.ref('novaControl/'+path).get().then(s=>s.val());
 const [shopSeason,...rows]=await Promise.all([read('shopSeason'),...people.flatMap(id=>[read('progress/'+id),read('inventory/'+id),read('siteBans/'+id)])]);
 const context={shopSeason,progress:{},inventory:{},siteBans:{}};
 people.forEach((id,i)=>{context.progress[id]=rows[i*3]||{coins:0};context.inventory[id]=rows[i*3+1]||{};if(rows[i*3+2])context.siteBans[id]=rows[i*3+2]});
 let failure,notices;
 const tx=await roomRef.transaction(room=>{failure=null;notices=null;if(room===null)return null;
  const mini={...context,liveTrades:{[payload.id]:structuredClone(room)}};
  try{applyLiveTrade(mini,uid,payload,items,now);notices=mini.tradeNotices||null;return mini.liveTrades[payload.id]}catch(e){failure=e.message;return room}});
 if(!tx.committed)throw Error(failure||'Could not save this trade. Retry.');
 if(failure)throw Error(failure);
 const room=tx.snapshot.val();if(!room)throw Error('Trade room not found.');
 if(notices){const patch={};for(const [id,rows]of Object.entries(notices))for(const [key,value]of Object.entries(rows))patch['novaControl/tradeNotices/'+id+'/'+key]=value;await db.ref().update(patch).catch(()=>{})}
 return {room,root:{progress:context.progress,inventory:context.inventory}};
}
// Invites only create a room and two index rows; no coins or cosmetics move. They used to run a
// transaction over all of novaControl, which retried for as long as anything else in the shop
// was busy, so invites often timed out before the other player was told. Now they read just
// what they check and write just what they create.
async function inviteAction(db,uid,payload,now){
 if(!valid(payload.requestId))throw Error('Choose another player.');
 const val=p=>db.ref('novaControl/'+p).get().then(s=>s.val());
 const [shopSeason,banMine,banTheirs,existing,clock,mineIdx,theirIdx]=await Promise.all([val('shopSeason'),val('siteBans/'+uid),val('siteBans/'+payload.to),val('liveTrades/'+payload.requestId),val('liveTradeClock/'+uid),val('liveTradeUsers/'+uid),val('liveTradeUsers/'+payload.to)]);
 if(existing){if(existing.from!==uid||existing.to!==payload.to)throw Error('Invitation ID already used.');return existing}
 // Only rooms from the last 30 minutes can still be active (rooms expire after 30 minutes).
 const recent=[...new Set([...Object.entries(mineIdx||{}),...Object.entries(theirIdx||{})].filter(([,at])=>now-at<1800000).map(([id])=>id))].slice(0,40);
 const rooms=(await Promise.all(recent.map(id=>val('liveTrades/'+id)))).filter(Boolean);
 const mini={shopSeason,siteBans:{...(banMine?{[uid]:banMine}:{}),...(banTheirs?{[payload.to]:banTheirs}:{})},liveTrades:Object.fromEntries(rooms.map(r=>[r.id,r])),liveTradeUsers:{},liveTradeClock:clock?{[uid]:clock}:{}};
 const room=applyLiveTrade(mini,uid,payload,[],now);
 const tx=await db.ref('novaControl/liveTrades/'+room.id).transaction(v=>v?undefined:room);
 if(!tx.committed){const saved=tx.snapshot.val();if(saved&&saved.from===uid&&saved.to===payload.to)return saved;throw Error('Could not send the invite. Retry.')}
 const patch={['novaControl/liveTradeUsers/'+uid+'/'+room.id]:now,['novaControl/liveTradeUsers/'+payload.to+'/'+room.id]:now,['novaControl/liveTradeClock/'+uid]:now};
 // The invited player gets a trade-invite notice straight away (no outbox round trip).
 const notice=mini.tradeNotices?.[payload.to]?.[room.id+'-live-invited'];
 if(notice)patch['novaChatV2/botMessages/'+payload.to+'/trade-'+room.id+'-live-invited']={...notice,event:'invited',roomId:room.id,fromUid:uid,fromName:room.fromName,subject:room.fromName+' wants to trade',text:'Join the trade room to build offers together. Invites last 30 minutes.'};
 await db.ref().update(patch);
 return room;
}
export async function liveTradeAction({db,uid,b,items,now}){
 if(b.op==='liveList'){const index=(await db.ref('novaControl/liveTradeUsers/'+uid).get()).val()||{};const rooms=(await Promise.all(Object.entries(index).sort((a,z)=>z[1]-a[1]).slice(0,25).map(([id])=>db.ref('novaControl/liveTrades/'+id).get()))).map(s=>s.val()).filter(r=>r&&[r.from,r.to].includes(uid)).map(r=>r.expires<=now&&['invited','open'].includes(r.state)?{...r,state:'expired'}:r);return {rooms}}
 if(b.op==='liveStatus'){const r=(await db.ref('novaControl/liveTrades/'+b.id).get()).val();if(!r||![r.from,r.to].includes(uid))throw Error('Trade room not found.');return {room:r.expires<=now&&['invited','open'].includes(r.state)?{...r,state:'expired'}:r}}
 const payload={...b};if(b.op==='liveInvite'){if(typeof b.to!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(b.to))throw Error('Choose a player.');const [mine,other,block,reverse]=await Promise.all([db.ref('novaAccounts/'+uid).get(),db.ref('novaAccounts/'+b.to).get(),db.ref('novaChatV2/blocks/'+b.to+'/'+uid).get(),db.ref('novaChatV2/blocks/'+uid+'/'+b.to).get()]);if(!other.exists()||block.val()||reverse.val())throw Error('This trader is unavailable.');payload.fromName=mine.val()?.name;payload.toName=other.val()?.name;return {ok:true,room:await inviteAction(db,uid,payload,now)}}
 let root,room;
 if(ROOM_OPS.includes(b.op))({root,room}=await roomAction(db,uid,payload,items,now));
 else{let failure;const tx=await db.ref('novaControl').transaction(root=>{failure=null;if(!root)return root;const r=root.liveTrades?.[b.id];try{attemptTrade(root,[uid,b.to,r?.from,r?.to],[b.id||b.requestId],()=>applyLiveTrade(root,uid,payload,items,now))}catch(e){failure=e.message}return root});if(!tx.committed)throw Error(failure||'Could not save this trade. Retry.');if(failure)throw Error(failure);root=tx.snapshot.val();room=root.liveTrades?.[b.id||b.requestId]}
 if(!room)throw Error('Trade was not saved.');
 for(const id of [room.from,room.to]){try{const notices=(await db.ref('novaControl/tradeNotices/'+id).get()).val()||{};for(const [key,value]of Object.entries(notices).slice(-50)){await db.ref('novaChatV2/botMessages/'+id+'/trade-'+key).set(value);await db.ref('novaControl/tradeNotices/'+id+'/'+key).remove()}if(room.state==='completed'){const owned=(await db.ref('novaControl/inventory/'+id).get()).val()||{};await db.ref('novaChatV2/profiles/'+id).transaction(p=>{if(!p)return p;for(const field of ['decoration','effect','chatBanner','banner'])if(items.some(a=>a.id===p[field])&&!owned[p[field]]?.count)delete p[field];return p}).catch(()=>{})}}catch{/* Settlement is already committed; the notification outbox retries on the next trade refresh. */}}
 return {ok:true,room,coins:root.progress?.[uid]?.coins||0,inventory:root.inventory?.[uid]||{}};
}
