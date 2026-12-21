import {SYMBOLS as MK,symbolInfo,advance as mkAdvance,tickAt,FEE as MKFEE,LEVERAGE as MKLEV,MAX_AGE_MS,positionValue,liquidationPrice,validateLevels,positionEvent,orderFill} from './market-core.mjs?v=2';

const key='nova-paper-market-v1';
let current={books:{},positions:{},orders:{},history:[],coins:100000};

// A browser-only simulator. This module never reads or updates the shop wallet.
export async function paperMarket(order){
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(saved?.books&&saved.positions&&saved.orders&&Array.isArray(saved.history)&&Number.isFinite(saved.coins))current=saved;
  } catch {}
  try {
    return execute(order,current,Date.now());
  } finally {
    current.history=current.history.slice(0,20);
    try{localStorage.setItem(key,JSON.stringify(current))}catch{}
  }
}
const mrnd=n=>Math.floor(Math.random()*n);
 const book=(sym,now,market)=>{const t=tickAt(now),m=market.books[sym];if(m&&m.tick>=t)return m;return market.books[sym]=mkAdvance(m,symbolInfo(sym),t,mrnd)};
 const lastPx=m=>m.candles[m.candles.length-1][4];
 function execute(b,market,now){let {coins}=market;const done=market.closed||=[];
  for(const [id,o] of Object.entries(market.orders)){const m=book(o.sym,now,market),t=orderFill(o,m.candles);if(t!==null){delete market.orders[id];market.positions[id]={sym:o.sym,side:o.side,lev:o.lev,coins:o.coins,margin:o.margin,entry:o.limit,tick:t,at:now,tp:o.tp||0,sl:o.sl||0,from:'limit'};done.push({...market.positions[id],id,reason:'filled',payout:0})}else if(now-o.at>=MAX_AGE_MS){delete market.orders[id];market.coins=coins+=o.coins;done.push({id,sym:o.sym,reason:'order expired',payout:o.coins,coins:o.coins})}}
  for(const [id,p] of Object.entries(market.positions)){const m=book(p.sym,now,market),ev=positionEvent(p,m.candles);if(ev||now-p.at>=MAX_AGE_MS){const exit=ev?ev.exit:lastPx(m),payout=positionValue(p,exit);market.coins=coins+=payout;const r={...p,id,exit,payout,reason:ev?ev.reason:'expired'};market.history.unshift(r);delete market.positions[id];done.push(r)}}
  if(b.op==='status'){const sym=symbolInfo(b.sym)?b.sym:MK[0].sym;const board=MK.map(x=>{const c=book(x.sym,now,market).candles,o=c[Math.max(0,c.length-60)][1],px=c[c.length-1][4];return {sym:x.sym,name:x.name,price:px,change:(px/o-1)*100,spark:c.slice(-40).map(y=>y[4])}});
   const positions=Object.entries(market.positions).map(([id,p])=>{const px=lastPx(book(p.sym,now,market));return {id,...p,price:px,value:positionValue(p,px),liq:liquidationPrice(p)}});const closed=done.splice(0);
   return {serverNow:now,coins,sym,candles:book(sym,now,market).candles,board,positions,orders:Object.entries(market.orders).map(([id,o])=>({id,...o})),history:market.history.slice(0,20),closed}}
  if(b.op==='open'){const info=symbolInfo(b.sym);if(!info)throw Error('Pick a Nova stock.');if(!['long','short'].includes(b.side))throw Error('Choose buy or sell.');const lev=+b.lev;if(!MKLEV.includes(lev))throw Error('Choose 1×, 2× or 5×.');const c=Math.floor(+b.coins);if(!Number.isSafeInteger(c)||c<100||c>5000000)throw Error('Trade 100–5,000,000 practice credits.');if(Object.keys(market.positions).length+Object.keys(market.orders).length>=10)throw Error('You can hold 10 trades and orders at a time. Close or cancel one first.');if(coins<c)throw Error('You do not have enough practice credits.');
   const m=book(info.sym,now,market),id=crypto.randomUUID(),price=lastPx(m),type=b.type==='limit'?'limit':'market';let limit=0;
   if(type==='limit'){limit=Math.round(+b.limit*100)/100;if(!(limit>0))throw Error('Enter a limit price.');if(b.side==='long'?limit>=price:limit<=price)throw Error(b.side==='long'?'A buy limit must be below the current price (otherwise just buy now).':'A sell limit must be above the current price (otherwise just sell now).')}
   const entry=type==='limit'?limit:price,levels=validateLevels(b.side,entry,b.tp,b.sl);market.coins=coins-=c;const base={sym:info.sym,side:b.side,lev,coins:c,margin:Math.floor(c*(1-MKFEE)),tick:m.tick,at:now,...levels};
   if(type==='limit'){market.orders[id]={...base,limit};return {coins,order:{id,...market.orders[id]}}}
   market.positions[id]={...base,entry};return {coins,position:{id,...market.positions[id]}}}
  if(b.op==='protect'){const p=market.positions[b.id];if(!p)throw Error('That trade is already closed.');const levels=validateLevels(p.side,p.entry,b.tp,b.sl),price=lastPx(book(p.sym,now,market));
   if(levels.sl&&(p.side==='long'?levels.sl>=price:levels.sl<=price))throw Error('That stop loss would trigger right away. Pick a level past the current price.');
   if(levels.tp&&(p.side==='long'?levels.tp<=price:levels.tp>=price))throw Error('That take profit would trigger right away. Close the trade instead.');p.tp=levels.tp;p.sl=levels.sl;return {ok:true,...levels}}
  if(b.op==='cancel'){const o=market.orders[b.id];if(!o)throw Error('That order already filled or was cancelled.');delete market.orders[b.id];coins+=o.coins;return {coins,cancelled:o}}
  if(b.op==='close'){const p=market.positions[b.id];if(!p)throw Error('That trade already closed (it may have hit its stop loss or take profit).');const m=book(p.sym,now,market),exit=lastPx(m),payout=positionValue(p,exit);market.coins=coins+=payout;delete market.positions[b.id];const r={...p,id:b.id,exit,payout,reason:'closed'};market.history.unshift(r);return {coins,closed:r}}
  throw Error('Unknown market request.')}
