// Nova Market (day trading on Nova games). One shared market for every player, stored at novaControl/market.
// Candles are only generated when time has passed (inside a transaction), so future prices never exist early.
// Coins move only inside a transaction on the player's own progress node.
// Supports market and limit orders, plus take profit / stop loss that close a trade automatically.
import {randomInt,randomUUID} from 'node:crypto';
import {SYMBOLS,symbolInfo,advance,tickAt,FEE,LEVERAGE,MAX_AGE_MS,positionValue,liquidationPrice,validateLevels,positionEvent,orderFill} from '../Public/src/market-core.mjs';

const MIN=100,MAX=5000000,CAP=1000000000,MAX_OPEN=10;
async function marketFor(db,sym,now){const info=symbolInfo(sym),ref=db.ref('novaControl/market/'+sym),tick=tickAt(now);
 const cur=(await ref.get()).val();if(cur&&cur.tick>=tick)return cur;
 const r=await ref.transaction(m=>m&&m.tick>=tick?undefined:advance(m,info,tick,randomInt));return r.snapshot.val()}
async function onProgress(db,uid,initial,fn){let failure=null,out=null;
 const r=await db.ref('novaControl/progress/'+uid).transaction(p=>{failure=null;out=null;if(p===null)return null;try{p=p||initial();out=fn(p);return p}catch(e){failure=e;return}});
 if(failure)throw failure;if(!r.committed)throw Error('Your balance is busy. Please retry.');return {out,coins:r.snapshot.val()?.coins??0}}
const last=m=>m.candles[m.candles.length-1][4];
const at=(m,tick)=>m.candles.find(c=>c[0]===tick);

// Settle everything that happened since the last look: fill limit orders, then close trades that hit
// liquidation / stop loss / take profit, or are older than 30 minutes. Expired orders are refunded.
async function sweep(db,uid,initial,now,markets){
 const base='novaControl/progress/'+uid+'/casino/';const [posSnap,ordSnap]=await Promise.all([db.ref(base+'positions').get(),db.ref(base+'orders').get()]);
 const open=posSnap.val()||{},orders=ordSnap.val()||{};if(!Object.keys(open).length&&!Object.keys(orders).length)return [];
 const fills=[],refunds=[],closes=[];const mk=async sym=>markets[sym]||(markets[sym]=await marketFor(db,sym,now));
 for(const [id,o] of Object.entries(orders)){const m=await mk(o.sym),t=orderFill(o,m.candles);
  if(t!==null){const pos={sym:o.sym,side:o.side,lev:o.lev,coins:o.coins,margin:o.margin,entry:o.limit,tick:t,at:now,tp:o.tp||0,sl:o.sl||0,from:'limit'};fills.push({id,pos})}
  else if(now-o.at>=MAX_AGE_MS)refunds.push({id,coins:o.coins})}
 const all=[...Object.entries(open),...fills.map(f=>[f.id,f.pos])];
 for(const [id,p] of all){const m=await mk(p.sym),ev=positionEvent(p,m.candles);
  if(ev)closes.push({id,exit:ev.exit,payout:positionValue(p,ev.exit),reason:ev.reason});
  else if(now-p.at>=MAX_AGE_MS&&!fills.some(f=>f.id===id))closes.push({id,exit:last(m),payout:positionValue(p,last(m)),reason:'expired'})}
 if(!fills.length&&!refunds.length&&!closes.length)return [];
 const {out}=await onProgress(db,uid,initial,pr=>{pr.casino||={};const pos=pr.casino.positions||={},ord=pr.casino.orders||{},done=[];
  for(const f of fills){if(!ord[f.id])continue;delete ord[f.id];pos[f.id]=f.pos;done.push({...f.pos,id:f.id,reason:'filled',payout:0})}
  for(const r of refunds){if(!ord[r.id])continue;delete ord[r.id];pr.coins=Math.min(CAP,(pr.coins||0)+r.coins);done.push({id:r.id,reason:'order expired',payout:r.coins,coins:r.coins})}
  for(const c of closes){const p=pos[c.id];if(!p)continue;delete pos[c.id];pr.coins=Math.min(CAP,(pr.coins||0)+c.payout);const rec={...p,id:c.id,exit:c.exit,payout:c.payout,reason:c.reason,closedAt:now};done.push(rec);pr.casino.history=[rec,...(pr.casino.history||[])].slice(0,20)}
  pr.casino.orders=ord;return done});
 return out||[]}

export async function marketAction({db,uid,b,now,initial}){
 const markets={},base='novaControl/progress/'+uid+'/casino/';
 if(b.op==='status'){const sym=symbolInfo(b.sym)?b.sym:SYMBOLS[0].sym;
  await Promise.all(SYMBOLS.map(async s=>{markets[s.sym]=await marketFor(db,s.sym,now)}));
  const closed=await sweep(db,uid,initial,now,markets);
  const [pos,ord,hist,coins]=await Promise.all(['positions','orders','history'].map(k=>db.ref(base+k).get()).concat(db.ref('novaControl/progress/'+uid+'/coins').get()));
  const positions=Object.entries(pos.val()||{}).map(([id,p])=>{const price=last(markets[p.sym]);return {id,...p,price,value:positionValue(p,price),liq:liquidationPrice(p)}});
  const orders=Object.entries(ord.val()||{}).map(([id,o])=>({id,...o}));
  const board=SYMBOLS.map(s=>{const c=markets[s.sym].candles,open=c[Math.max(0,c.length-60)][1],price=c[c.length-1][4];return {sym:s.sym,name:s.name,price,change:(price/open-1)*100,spark:c.slice(-40).map(x=>x[4])}});
  return {serverNow:now,coins:coins.val()||0,sym,candles:markets[sym].candles,board,positions,orders,history:hist.val()||[],closed}}
 if(b.op==='open'){const info=symbolInfo(b.sym);if(!info)throw Error('Pick a Nova stock.');if(!['long','short'].includes(b.side))throw Error('Choose buy (long) or sell (short).');
  const lev=Number(b.lev);if(!LEVERAGE.includes(lev))throw Error('Choose 1×, 2× or 5×.');const coins=Number(b.coins);if(!Number.isSafeInteger(coins)||coins<MIN||coins>MAX)throw Error('Trade 100–5,000,000 Nova Coins.');
  const m=await marketFor(db,info.sym,now),price=last(m),type=b.type==='limit'?'limit':'market',id=randomUUID();
  let limit=0;if(type==='limit'){limit=Math.round(Number(b.limit)*100)/100;if(!(limit>0))throw Error('Enter a limit price.');
   if(b.side==='long'?limit>=price:limit<=price)throw Error(b.side==='long'?'A buy limit must be below the current price (otherwise just buy now).':'A sell limit must be above the current price (otherwise just sell now).')}
  const entry=type==='limit'?limit:price,levels=validateLevels(b.side,entry,b.tp,b.sl);
  const {out,coins:balance}=await onProgress(db,uid,initial,p=>{p.casino||={};const pos=p.casino.positions||={},ord=p.casino.orders||={};if(Object.keys(pos).length+Object.keys(ord).length>=MAX_OPEN)throw Error('You can hold 10 trades and orders at a time. Close or cancel one first.');
   if(!Number.isSafeInteger(p.coins)||p.coins<coins)throw Error('You do not have enough Nova Coins.');p.coins-=coins;const margin=Math.floor(coins*(1-FEE));
   if(type==='limit'){ord[id]={sym:info.sym,side:b.side,lev,coins,margin,limit,tick:m.tick,at:now,...levels};return {id,type,...ord[id]}}
   pos[id]={sym:info.sym,side:b.side,lev,coins,margin,entry,tick:m.tick,at:now,...levels};return {id,type,...pos[id]}});
  return {coins:balance,[type==='limit'?'order':'position']:out}}
 if(b.op==='protect'){if(!/^[a-f0-9-]{36}$/.test(b.id||''))throw Error('Pick a trade.');const p=(await db.ref(base+'positions/'+b.id).get()).val();if(!p)throw Error('That trade is already closed.');
  const levels=validateLevels(p.side,p.entry,b.tp,b.sl),m=await marketFor(db,p.sym,now),price=last(m);
  if(levels.sl&&(p.side==='long'?levels.sl>=price:levels.sl<=price))throw Error('That stop loss would trigger right away. Pick a level past the current price.');
  if(levels.tp&&(p.side==='long'?levels.tp<=price:levels.tp>=price))throw Error('That take profit would trigger right away. Close the trade instead.');
  await onProgress(db,uid,initial,pr=>{const x=pr.casino?.positions?.[b.id];if(!x)throw Error('That trade is already closed.');x.tp=levels.tp;x.sl=levels.sl});return {ok:true,...levels}}
 if(b.op==='cancel'){if(!/^[a-f0-9-]{36}$/.test(b.id||''))throw Error('Pick an order.');
  const {out,coins:balance}=await onProgress(db,uid,initial,pr=>{const o=pr.casino?.orders?.[b.id];if(!o)throw Error('That order already filled or was cancelled.');delete pr.casino.orders[b.id];pr.coins=Math.min(CAP,(pr.coins||0)+o.coins);return o});
  return {coins:balance,cancelled:out}}
 if(b.op==='close'){if(!/^[a-f0-9-]{36}$/.test(b.id||''))throw Error('Pick a trade to close.');await sweep(db,uid,initial,now,markets);const p=(await db.ref(base+'positions/'+b.id).get()).val();if(!p)throw Error('That trade already closed (it may have hit its stop loss or take profit).');
  const m=markets[p.sym]||await marketFor(db,p.sym,now),exit=last(m),payout=positionValue(p,exit);
  const {out,coins:balance}=await onProgress(db,uid,initial,pr=>{const pos=pr.casino?.positions;if(!pos?.[b.id])throw Error('That trade is already closed.');const x=pos[b.id];delete pos[b.id];pr.coins=Math.min(CAP,(pr.coins||0)+payout);
   const r={...x,id:b.id,exit,payout,reason:'closed',closedAt:now};pr.casino.history=[r,...(pr.casino.history||[])].slice(0,20);return r});
  return {coins:balance,closed:out}}
 throw Error('Unknown market request.')}
