// Nova Market: Nova games traded like stocks. Shared by the server (server/shop-market.mjs) and the local
// shop preview mock. Pure functions; randomness is passed in. Prices only move forward in time when the
// server advances them, so nobody can see a future candle.
export const CANDLE_MS=5000;            // one candle every 5 seconds
export const HISTORY=360;               // 30 minutes of candles kept
export const MAX_AGE_MS=HISTORY*CANDLE_MS;   // positions auto-close after 30 minutes
export const FEE=.01;                   // 1% of the stake to open a trade
export const LEVERAGE=[1,2,5];
export const SYMBOLS=[
 {sym:'RTBW',name:'Retro Bowl',game:'Retro Bowl',base:42,vol:.0035},
 {sym:'MNKY',name:'Monkey Mart',game:'Monkey Mart',base:18,vol:.0045},
 {sym:'BLDN',name:'BuildNow.gg',game:'BuildNow.gg',base:67,vol:.005},
 {sym:'PVZ',name:'Plants vs. Zombies 2',game:'Plants vs. Zombies',base:31,vol:.003},
 {sym:'PAPA',name:'Papa’s Bakeria',game:'Papa',base:12,vol:.004},
 {sym:'1V1',name:'1v1.LOL',game:'1v1.LoL',base:88,vol:.006},
 {sym:'FNBR',name:'Fortnite',game:'Fortnite',base:154,vol:.0055},
 {sym:'RBLX',name:'Roblox',game:'Roblox',base:120,vol:.004}];
export const symbolInfo=sym=>SYMBOLS.find(s=>s.sym===sym)||null;
const round=p=>Math.max(.01,Math.round(p*100)/100);
// One candle from the previous close: a few small random steps, rarely a "news" jump.
export function nextCandle(prevClose,vol,t,rnd){
 const u=()=>rnd(1000000)/1000000,gauss=()=>{let s=0;for(let i=0;i<6;i++)s+=u();return (s-3)/Math.sqrt(.5)};
 let p=prevClose,hi=p,lo=p;const o=p;
 for(let i=0;i<5;i++){p*=Math.exp(gauss()*vol*.45);if(u()<.004)p*=Math.exp((u()<.5?-1:1)*(.02+u()*.04));hi=Math.max(hi,p);lo=Math.min(lo,p)}
 const c=round(p);return [t,round(o),round(Math.max(hi,o,c)),round(Math.min(lo,o,c)),c,Math.round(200+u()*800*(1+Math.abs(c-o)/o*200))];
}
// Bring a market forward to `tick` (index of the current candle). Missing candles are generated now.
export function advance(market,info,tick,rnd){
 let m=market&&Array.isArray(market.candles)&&market.candles.length?market:{tick:tick-HISTORY,candles:[]};
 const candles=m.candles.slice();let last=candles.length?candles[candles.length-1][4]:info.base;
 let from=m.tick+1;if(tick-from>=HISTORY)from=tick-HISTORY+1;   // long gap: rebuild the visible window
 for(let t=from;t<=tick;t++){const c=nextCandle(last,info.vol,t,rnd);candles.push(c);last=c[4]}
 return {tick,candles:candles.slice(-HISTORY)};
}
export const tickAt=now=>Math.floor(now/CANDLE_MS);
// Value of a position at `price`: stake after fee, times leverage, times the move. Never below zero.
export function positionValue(pos,price){const move=(price/pos.entry-1)*(pos.side==='long'?1:-1);return Math.max(0,Math.floor(pos.margin*(1+move*pos.lev)))}
export const liquidationPrice=pos=>pos.lev<=1&&pos.side==='long'?0:pos.side==='long'?pos.entry*(1-1/pos.lev):pos.entry*(1+1/pos.lev);
// Did any candle since the position opened touch its liquidation price?
export function liquidatedBy(pos,candles){const liq=liquidationPrice(pos);if(!liq)return false;for(const c of candles){if(c[0]<pos.tick)continue;if(pos.side==='long'?c[3]<=liq:c[2]>=liq)return true}return false}

// ---------- limit orders, take profit, stop loss ----------
// Check protective levels: returns which price level must be on the right side of the entry.
export function validateLevels(side,entry,tp,sl){
 const t=Number(tp)||0,s=Number(sl)||0;
 if(t&&(side==='long'?t<=entry:t>=entry))throw Error(side==='long'?'Take profit must be above the entry price.':'Take profit must be below the entry price.');
 if(s&&(side==='long'?s>=entry:s<=entry))throw Error(side==='long'?'Stop loss must be below the entry price.':'Stop loss must be above the entry price.');
 return {tp:t?Math.round(t*100)/100:0,sl:s?Math.round(s*100)/100:0}}
// Walk candles after the position opened: liquidation first, then stop loss, then take profit (the safest order
// when one candle touches several levels). Returns {reason, exit, tick} or null.
export function positionEvent(pos,candles){const liq=liquidationPrice(pos);
 for(const c of candles){if(c[0]<=pos.tick)continue;const lo=c[3],hi=c[2];
  if(liq&&(pos.side==='long'?lo<=liq:hi>=liq))return {reason:'liquidated',exit:liq,tick:c[0]};
  if(pos.sl&&(pos.side==='long'?lo<=pos.sl:hi>=pos.sl))return {reason:'stop loss',exit:pos.sl,tick:c[0]};
  if(pos.tp&&(pos.side==='long'?hi>=pos.tp:lo<=pos.tp))return {reason:'take profit',exit:pos.tp,tick:c[0]}}
 return null}
// A buy limit fills when the price falls to the limit; a sell (short) limit fills when it rises to it.
export function orderFill(order,candles){for(const c of candles){if(c[0]<=order.tick)continue;if(order.side==='long'?c[3]<=order.limit:c[2]>=order.limit)return c[0]}return null}
export const payoutAt=(pos,price)=>positionValue(pos,price);
