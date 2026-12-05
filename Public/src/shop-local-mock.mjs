// Local-only fake shop server for testing the real shop page at /shop.html?preview=1 on localhost.
// Never loaded on a live site (shop-page.js only imports it for localhost + ?preview).
import {cratePool,shopPrices} from './shop-config.mjs?v=20261112-gifts1';
import {freshShoe,blackjackDeal,blackjackMove,blackjackPublic,raceCard,raceTiming,drawWinner,RACE_MS,ROCKET_MS,rocketTiming,rocketMultiplier,rocketCrashMs,drawCrash,duelPayout,WHEEL_MS,WHEEL_PAY,slotColor,wheelTiming,drawSlot,JACKPOT_MS,jackpotTiming,drawJackpot,jackpotPayout} from './casino-core.mjs?v=3';
import {SYMBOLS as MK,symbolInfo,advance as mkAdvance,tickAt,FEE as MKFEE,LEVERAGE as MKLEV,MAX_AGE_MS,positionValue,liquidatedBy,liquidationPrice,validateLevels,positionEvent,orderFill} from './market-core.mjs?v=2';
const previewGifts=new URLSearchParams(location.search).has('gift')?[{id:'gift-1',type:'crate',fromName:'CrossfitMaster31',label:'3× Avatar crate V2',note:'Hope you like this gift. Good luck; have fun!',rarities:['legendary','uncommon','common']}]:[];
export function createLocalShop(assets){
 let coins=250000;const inventory={},credits={decoration:3,effect:3,banner:3};const recent=[];
 for(const kind of ['effect','decoration','banner']){for(const a of assets.filter(x=>x.kind===kind&&x.subtype!=='frame').slice(0,7))inventory[a.id]={count:1+(a.id.length%2)}}
 for(const f of assets.filter(a=>a.subtype==='frame').slice(0,4))inventory[f.id]={count:1};
 const P={low:[9,3,1.6,1.3,1.1,1,.45,1,1.1,1.3,1.6,3,9],medium:[26,9,3.2,1.8,1.1,.7,.3,.7,1.1,1.8,3.2,9,26],high:[110,30,8,2,.6,.2,.2,.2,.6,2,8,30,110]};
 const W={low:[1.5,1.2,1.2,1.2,1.5,0,1.2,1.2,0,1.5,1.2,1.2,1.2,1.5,0,1.2,1.2,0,1.5,0],medium:[0,1.5,0,2,0,1.5,0,3,0,1.5,0,2,0,1.5,0,2.7,0,1.7,0,2],high:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,19.4]};
 const RED=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
 const pause=ms=>new Promise(r=>setTimeout(r,ms));

 // Round games: same rules as server/shop-mines.mjs and server/shop-rounds.mjs.
 const mm=(m,p)=>{let q=1;for(let i=0;i<p;i++)q*=(25-m-i)/(25-i);return p?Math.min(3,Math.floor((1+Math.max(0,.97/q-1)*.35)*100)/100):1};
 const SAFE={easy:.82,normal:.72,hard:.58},cm=(d,s)=>s?Math.min(10,Math.floor(.93/Math.pow(SAFE[d],s)*100)/100):1,xm=ms=>Math.min(10,Math.max(1,Math.floor(Math.exp(Math.max(0,ms)/7000)*100)/100));
 let mr=null;const ar={};
 const take=n=>{if(!Number.isSafeInteger(n)||n<100||n>5000000)throw Error('Choose 100–5,000,000 Nova Coins.');if(n>coins)throw Error('You do not have enough Nova Coins.');coins-=n};
 const log=(game,r)=>recent.unshift({name:'You',game,stake:'coins',coins:r.stake,payout:r.payout,won:r.payout>r.stake,at:Date.now(),currentCoins:coins});
 function mines(b){
  const pub=()=>({ok:true,coins,round:mr&&{...mr,picks:[...mr.picks],multiplier:mm(mr.mines,mr.picks.length),nextMultiplier:mm(mr.mines,mr.picks.length+1),collect:Math.floor(mr.stake*mm(mr.mines,mr.picks.length))}});
  if(b.op==='status')return pub();
  const end=state=>{mr.state=state;mr.payout=state==='collected'?Math.floor(mr.stake*mm(mr.mines,mr.picks.length)):0;coins+=mr.payout;log('mines',mr)};
  if(b.op==='start'){if(mr?.state==='active')throw Error('Finish or collect your current Mines round first.');take(b.coins);mr={id:b.requestId,state:'active',mines:b.mines,stake:b.coins,picks:[],payout:0,hit:null};return pub()}
  if(!mr||mr.id!==b.roundId)throw Error('This round is no longer current. Reopen Mines.');if(mr.state!=='active')return pub();
  if(b.op==='reveal'){if(mr.picks.includes(b.tile))return pub();if(Math.floor(Math.random()*(25-mr.picks.length))<mr.mines){mr.hit=b.tile;end('lost')}else{mr.picks.push(b.tile);if(mr.picks.length===25-mr.mines||mm(mr.mines,mr.picks.length)>=3)end('collected')}}
  else if(b.op==='collect'){if(!mr.picks.length)throw Error('Reveal at least one gem before collecting.');end('collected')}
  return pub();
 }
 function arcade(b){
  const now=Date.now();let r=ar[b.game];
  const end=(state,m)=>{if(r.state!=='active')return;r.state=state;r.multiplier=m;r.payout=state==='collected'?Math.floor(r.stake*m):0;coins+=r.payout;log(b.game,r)};
  const settle=()=>{if(b.game!=='crash'||r?.state!=='active')return;const crashedAt=r.startedAt+Math.log(r.crashAt)*7000,targetAt=r.autoCashout?r.startedAt+Math.log(r.autoCashout)*7000:Infinity;if(targetAt<=crashedAt&&now>=targetAt)end('collected',r.autoCashout);else if(now>=crashedAt)end('lost',r.crashAt)};
  const pub=()=>{if(!r)return {ok:true,coins,serverNow:now,round:null};const m=r.state==='active'?(r.game==='crash'?xm(now-r.startedAt):cm(r.difficulty,r.steps)):r.multiplier||1;return {ok:true,coins,serverNow:now,round:{...r,crashAt:undefined,multiplier:m,nextMultiplier:r.game==='chicken'?cm(r.difficulty,r.steps+1):undefined,collect:Math.floor(r.stake*m)}}};
  settle();if(b.op==='status')return pub();
  if(b.op==='start'){if(r?.state==='active')throw Error('Finish your current round first.');take(b.coins);r=ar[b.game]={id:b.requestId,game:b.game,stake:b.coins,state:'active',steps:0,startedAt:now+(b.game==='crash'?1200:0),difficulty:b.game==='chicken'?b.difficulty:null,autoCashout:b.game==='crash'?b.autoCashout:0,crashAt:b.game==='crash'?Math.min(10,Math.max(1,Math.floor(.97/Math.max(1e-9,Math.random())*100)/100)):null,payout:0};return pub()}
  if(!r||r.id!==b.roundId)throw Error('This round is no longer current. Reopen the game.');if(r.state!=='active')return pub();
  if(b.op==='step'){if(b.step!==r.steps)throw Error('This step is no longer current.');if(Math.random()>=SAFE[r.difficulty])end('lost',cm(r.difficulty,r.steps));else{r.steps++;if(r.steps>=12||cm(r.difficulty,r.steps)>=10)end('collected',cm(r.difficulty,r.steps))}}
  else if(b.op==='collect'){if(r.game==='crash'&&now<r.startedAt)throw Error('Wait for takeoff before collecting.');if(r.game==='chicken'&&!r.steps)throw Error('Cross at least one lane before collecting.');end('collected',r.game==='crash'?xm(now-r.startedAt):cm(r.difficulty,r.steps))}
  return pub();
 }

 // Trading: a sample community feed and a partner who joins, offers and confirms on their own.
 const ids=Object.keys(inventory);const pick=(i,n=1)=>ids.length?{[ids[i%ids.length]]:n}:{};
 const feed=[
  {id:'t1',at:Date.now()-4*60e3,sender:{name:'Mara'},recipient:{name:'Theo'},give:{coins:25000,items:pick(0)},want:{items:pick(3,2)},counts:{W:6,F:3,L:1}},
  {id:'t2',at:Date.now()-52*60e3,sender:{name:'Jun'},recipient:{name:'Rosa'},give:{items:pick(7)},want:{coins:120000},counts:{W:1,F:2,L:9}},
  {id:'t3',at:Date.now()-5*3600e3,sender:{name:'Dez'},recipient:{name:'Kip'},give:{coins:5000},want:{items:pick(9)},counts:{}},
  {id:'t4',at:Date.now()-2*86400e3,sender:{name:'Ollie'},recipient:{name:'Mara'},give:{items:{...pick(12),...pick(14)}},want:{},counts:{F:4}}];
 const rooms={};
 function trade(b){
  if(b.op==='feed')return {feed:structuredClone(feed)};
  if(b.op==='vote'){const r=feed.find(x=>x.id===b.id);r.counts||={};if(r.vote)r.counts[r.vote]--;r.vote=r.vote===b.choice?null:b.choice;if(r.vote)r.counts[r.vote]=(r.counts[r.vote]||0)+1;return {counts:{...r.counts},vote:r.vote}}
  if(b.op==='liveList')return {rooms:Object.values(rooms).map(r=>structuredClone(r))};
  if(b.op==='liveInvite'){const id='room-'+b.to;const name=b.to.slice(2);rooms[id]={id,from:'preview',to:b.to,fromName:'You',toName:name,state:'invited',revision:0,offers:{preview:{coins:0,items:{}},[b.to]:{coins:0,items:{}}},confirmations:{},messages:{}};
   setTimeout(()=>{const r=rooms[id];if(r?.state!=='invited')return;r.state='open';r.revision++;r.offers[b.to]={coins:15000,items:pick(2)};r.messages.m1={uid:b.to,text:'hey! what do you think of this?',at:Date.now()}},1500);return {room:structuredClone(rooms[id])}}
  const r=rooms[b.id];if(!r)throw Error('That trade room is gone.');
  if(b.op==='liveStatus')return {room:structuredClone(r)};
  if(b.op==='liveCancel'){r.state='cancelled';return {room:structuredClone(r)}}
  if(b.op==='liveChat'){r.messages[b.requestId]={uid:'preview',text:b.text,at:Date.now()};return {room:structuredClone(r)}}
  if(b.op==='liveOffer'){if(b.revision!==r.revision)throw Error('The offer changed. Review it again.');r.offers.preview=b.offer;r.revision++;r.confirmations={};return {room:structuredClone(r)}}
  if(b.op==='liveConfirm'){r.confirmations.preview=r.revision;const other=r.to;setTimeout(()=>{if(r.state==='open'&&r.confirmations.preview===r.revision){r.confirmations[other]=r.revision;r.state='completed'}},1200);return {room:structuredClone(r)}}
  throw Error('Not available in the local preview.');
 }
 const casino={hand:null,horse:null,races:{},fake:{},riders:{},rockets:{}};const rint=n=>Math.floor(Math.random()*n);
 const winnerOf=(id,now)=>{if(now<raceTiming(id*RACE_MS).close)return null;if(casino.races[id]===undefined)casino.races[id]=drawWinner(id,rint);return casino.races[id]};
 function localCasino(b){const now=Date.now();
  if(b.game==='blackjack'){if(b.op==='status')return {coins,hand:blackjackPublic(casino.hand)};
   if(b.op==='deal'){const c=Math.floor(+b.coins);if(!(c>=100&&c<=5000000))throw Error('Wager 100–5,000,000 Nova Coins.');if(casino.hand?.state==='active')throw Error('Finish your current hand first.');if(coins<c)throw Error('You do not have enough Nova Coins.');coins-=c;casino.hand=blackjackDeal(c,freshShoe(rint),now);if(casino.hand.state==='done')coins+=casino.hand.payout;return {coins,hand:blackjackPublic(casino.hand)}}
   const h=casino.hand;if(!h||h.state!=='active')throw Error('Deal a new hand first.');if(b.op==='double'){if(coins<h.coins)throw Error('Not enough Nova Coins to double.');coins-=h.coins}casino.hand=blackjackMove(h,b.op);if(casino.hand.state==='done')coins+=casino.hand.payout;return {coins,hand:blackjackPublic(casino.hand)}}
  if(b.game==='horses'){const t=raceTiming(now);
   // a few pretend players so the shared bet list has life in the preview
   const fake=casino.fake[t.raceId]||=['Zeros','CrossfitMaster31','nova_kid','luna.wav'].slice(0,1+rint(4)).map(name=>({name,horse:rint(6),coins:(1+rint(50))*500,mine:false}));
   const m=casino.horse;if(m&&!m.settled&&now>=raceTiming(m.raceId*RACE_MS).finish){const w=winnerOf(m.raceId,now),odds=raceCard(m.raceId).find(h=>h.id===m.horse).odds;m.settled=true;m.winner=w;m.payout=w===m.horse?Math.floor(m.coins*odds):0;coins+=m.payout;casino.lastSettled={...m}}
   if(b.op==='bet'){if(t.phase!=='betting')throw Error('Betting for this race is closed. The next race opens soon.');if(m&&m.raceId===t.raceId)throw Error('You already have a bet on this race.');const c=Math.floor(+b.coins);if(!(c>=100&&c<=5000000))throw Error('Wager 100–5,000,000 Nova Coins.');if(coins<c)throw Error('You do not have enough Nova Coins.');coins-=c;casino.horse={raceId:t.raceId,horse:+b.horse,coins:c,at:now,settled:false};return {coins,bet:casino.horse}}
   const bets=[...fake,...(m&&m.raceId===t.raceId?[{name:'Player',horse:m.horse,coins:m.coins,mine:true}]:[])].sort((a,x)=>x.coins-a.coins);const settled=casino.lastSettled;casino.lastSettled=null;
   return {serverNow:now,race:{...t,card:raceCard(t.raceId),winner:t.phase==='betting'?null:winnerOf(t.raceId,now),bets,pool:bets.reduce((a,x)=>a+x.coins,0)},previous:{raceId:t.raceId-1,winner:winnerOf(t.raceId-1,now)},mine:casino.horse,settled,coins}}
  if(b.game==='rocket'){const t=rocketTiming(now);const crashOf=id=>{if(now<rocketTiming(id*ROCKET_MS).launch)return null;return casino.rockets[id]??=drawCrash(rint)};casino.rockets||={};
   const riders=casino.riders[t.roundId]||=['Zeros','nova_kid','luna.wav','CrossfitMaster31'].slice(0,1+rint(4)).map(name=>({name,coins:(1+rint(40))*500,want:1.1+Math.random()*3,mine:false}));
   const m=casino.rocket,flightOver=id=>{const c=crashOf(id);return c!==null&&now>=rocketTiming(id*ROCKET_MS).launch+rocketCrashMs(c)};
   if(m&&!m.settled&&flightOver(m.roundId)){const c=crashOf(m.roundId);m.settled=true;m.crashAt=c;m.cashedAt=m.auto&&m.auto<=c?m.auto:0;m.payout=m.cashedAt?Math.floor(m.coins*m.cashedAt):0;coins+=m.payout}
   if(b.op==='bet'){if(t.phase!=='betting')throw Error('This rocket already launched. Bet on the next one.');if(m&&m.roundId===t.roundId)throw Error('You are already on this rocket.');const c=Math.floor(+b.coins);if(!(c>=100&&c<=5000000))throw Error('Wager 100–5,000,000 Nova Coins.');if(coins<c)throw Error('You do not have enough Nova Coins.');coins-=c;casino.rocket={roundId:t.roundId,coins:c,auto:+b.auto||0,settled:false};return {coins,bet:casino.rocket}}
   if(b.op==='cashout'){if(!m||m.settled||m.roundId!==t.roundId)throw Error('You are not on this rocket.');if(t.phase!=='flying')throw Error('Wait for take-off.');const c=crashOf(t.roundId),x=rocketMultiplier(now-t.launch);if(x>=c||flightOver(t.roundId))throw Error('Too late. The rocket blew up at '+c.toFixed(2)+'×.');m.settled=true;m.cashedAt=x;m.payout=Math.floor(m.coins*x);coins+=m.payout;return {coins,bet:m}}
   const c=t.phase==='flying'?crashOf(t.roundId):null,crashed=c!==null&&flightOver(t.roundId),live=t.phase==='flying'?rocketMultiplier(now-t.launch):1;
   const bets=[...riders.map(r=>({...r,cashedAt:t.phase==='flying'&&r.want<=Math.min(live,c||live)&&(r.want<(c||99))?Math.round(r.want*100)/100:0})),...(m&&m.roundId===t.roundId?[{name:'Player',coins:m.coins,cashedAt:m.cashedAt||0,mine:true}]:[])];
   const history=[1,2,3,4,5,6].map(i=>crashOf(t.roundId-i)).filter(v=>v!==null);
   return {serverNow:now,round:{...t,crashed,crashAt:crashed?c:null,bets},mine:m,settled:null,history,coins}}
  if(b.game==='wheel'){const t=wheelTiming(now);casino.slots||={};const slotOf=id=>now<wheelTiming(id*WHEEL_MS).close?null:(casino.slots[id]??=drawSlot(rint));
   const fake=(casino.wfake||={})[t.roundId]||=['Zeros','nova_kid','luna.wav','CrossfitMaster31','pixelpete','Mara'].slice(0,2+rint(5)).map(name=>({name,color:['red','black','red','black','green'][rint(5)],coins:(1+rint(40))*500,mine:false}));
   const m=casino.wheel;if(m&&!m.settled&&now>=wheelTiming(m.roundId*WHEEL_MS).reveal){const s=slotOf(m.roundId),c=slotColor(s);m.settled=true;m.slot=s;m.payout=c===m.color?Math.floor(m.coins*WHEEL_PAY[c]):0;coins+=m.payout;casino.wSettled={...m};recent.unshift({name:'You',game:'colorwheel',stake:'coins',coins:m.coins,payout:m.payout,won:m.payout>m.coins,at:now,currentCoins:coins})}
   if(b.op==='bet'){if(t.phase!=='betting')throw Error('Bets for this spin are closed. The next spin opens soon.');if(m&&m.roundId===t.roundId)throw Error('You already bet on this spin.');const c=Math.floor(+b.coins);if(!(c>=100&&c<=5000000))throw Error('Wager 100–5,000,000 Nova Coins.');if(coins<c)throw Error('You do not have enough Nova Coins.');coins-=c;casino.wheel={roundId:t.roundId,color:b.color,coins:c,at:now,settled:false};return {coins,bet:casino.wheel}}
   const bets=[...fake,...(m&&m.roundId===t.roundId?[{name:'Player',color:m.color,coins:m.coins,mine:true}]:[])].sort((a,x)=>x.coins-a.coins);const settled=casino.wSettled;casino.wSettled=null;
   return {serverNow:now,round:{...t,slot:t.phase==='betting'?null:slotOf(t.roundId),bets},history:[1,2,3,4,5,6,7,8,9,10].map(i=>slotOf(t.roundId-i)),mine:m,settled,coins}}
  if(b.game==='jackpot'){const t=jackpotTiming(now);casino.pots||={};
   const fake=(casino.jfake||={})[t.roundId]||=['Zeros','nova_kid','luna.wav','CrossfitMaster31','pixelpete'].slice(0,1+rint(4)).map((name,i)=>({uid:'bot'+i,name,coins:(1+rint(30))*500,at:t.start+2000+i*4000+rint(3000)}));
   const entriesOf=id=>{const f=(casino.jfake[id]||[]).filter(e=>e.at<=Math.min(now,jackpotTiming(id*JACKPOT_MS).close)),m=casino.jackpot;return [...f,...(m&&m.roundId===id?[{uid:'me',name:'Player',coins:m.coins,at:m.at}]:[])]};
   const resultOf=id=>now<jackpotTiming(id*JACKPOT_MS).close?null:(casino.pots[id]??=drawJackpot(entriesOf(id),rint));
   const m=casino.jackpot;if(m&&!m.settled&&now>=jackpotTiming(m.roundId*JACKPOT_MS).reveal){const r=resultOf(m.roundId),p=jackpotPayout(r,'me');m.settled=true;m.payout=p===null?m.coins:p;m.refund=p===null||r.entries.length===1;m.winner=r.winner==='me';coins+=m.payout;casino.jSettled={...m};if(!m.refund)recent.unshift({name:'You',game:'jackpot',stake:'coins',coins:m.coins,payout:m.payout,won:m.payout>m.coins,at:now,currentCoins:coins})}
   if(b.op==='bet'){if(t.phase!=='betting')throw Error('This pot is closed. The next one opens soon.');if(m&&m.roundId===t.roundId)throw Error('You are already in this pot.');const c=Math.floor(+b.coins);if(!(c>=100&&c<=5000000))throw Error('Wager 100–5,000,000 Nova Coins.');if(coins<c)throw Error('You do not have enough Nova Coins.');coins-=c;casino.jackpot={roundId:t.roundId,coins:c,at:now,settled:false};return {coins,bet:casino.jackpot}}
   const list=entriesOf(t.roundId).sort((a,x)=>a.at-x.at),names=Object.fromEntries(list.map(e=>[e.uid,e.name])),r=t.phase==='betting'?null:resultOf(t.roundId),settled=casino.jSettled;casino.jSettled=null;const prev=resultOf(t.roundId-1);
   return {serverNow:now,round:{...t,bets:list.map(e=>({mine:e.uid==='me',name:e.name,coins:e.coins,at:e.at})),pot:list.reduce((a,x)=>a+x.coins,0),result:r&&{ticket:r.ticket,pot:r.pot,winnerName:r.winner?(r.winner==='me'?'You':names[r.winner]||'A player'):null,mine:r.winner==='me',count:r.entries.length}},previous:prev?{pot:prev.pot,count:prev.entries.length}:null,mine:m,settled,coins}}
  if(b.game==='duels'){casino.duels||=[];const D=casino.duels;
   if(!D.some(d=>d.state==='open'&&!d.mine))D.push({id:crypto.randomUUID(),name:['Zeros','nova_kid','luna.wav'][rint(3)],side:rint(2)?'heads':'tails',coins:(1+rint(20))*500,state:'open',mine:false,at:now});
   for(const d of D)if(d.mine&&d.state==='open'&&now-d.at>6000){d.state='done';d.joinerName='CrossfitMaster31';d.flip=rint(2)?'heads':'tails';d.won=d.flip===d.side;d.involved=true;d.endedAt=now;if(d.won)coins+=duelPayout(d.coins)}
   if(b.op==='create'){const c=Math.floor(+b.coins);if(!(c>=100&&c<=5000000))throw Error('Wager 100–5,000,000 Nova Coins.');if(coins<c)throw Error('You do not have enough Nova Coins.');coins-=c;const d={id:crypto.randomUUID(),name:'Player',side:b.side,coins:c,state:'open',mine:true,at:now};D.push(d);return {coins,id:d.id}}
   if(b.op==='cancel'){const d=D.find(x=>x.id===b.id&&x.mine&&x.state==='open');if(!d)throw Error('That duel was already taken or closed.');d.state='cancelled';coins+=d.coins;return {coins}}
   if(b.op==='join'){const d=D.find(x=>x.id===b.id&&x.state==='open');if(!d)throw Error('That duel was already taken.');if(d.mine)throw Error('You cannot join your own duel.');if(coins<d.coins)throw Error('You need '+d.coins.toLocaleString()+' Nova Coins to join.');coins-=d.coins;d.state='done';d.joinerName='Player';d.flip=rint(2)?'heads':'tails';d.won=d.flip!==d.side;d.involved=true;d.endedAt=now;if(d.won)coins+=duelPayout(d.coins);return {coins,duel:{...d}}}
   return {serverNow:now,coins,open:D.filter(d=>d.state==='open').map(d=>({...d})),recent:D.filter(d=>d.state==='done').sort((a,x)=>x.endedAt-a.endedAt).slice(0,12).map(d=>({...d}))}}
  throw Error('Choose a casino game.')}
const market={books:{},positions:{},orders:{},history:[]};const mrnd=n=>Math.floor(Math.random()*n);
 const book=(sym,now)=>{const t=tickAt(now),m=market.books[sym];if(m&&m.tick>=t)return m;return market.books[sym]=mkAdvance(m,symbolInfo(sym),t,mrnd)};
 const lastPx=m=>m.candles[m.candles.length-1][4];
 function localMarket(b){const now=Date.now();const done=market.closed||=[];
  for(const [id,o] of Object.entries(market.orders)){const m=book(o.sym,now),t=orderFill(o,m.candles);if(t!==null){delete market.orders[id];market.positions[id]={sym:o.sym,side:o.side,lev:o.lev,coins:o.coins,margin:o.margin,entry:o.limit,tick:t,at:now,tp:o.tp||0,sl:o.sl||0,from:'limit'};done.push({...market.positions[id],id,reason:'filled',payout:0})}else if(now-o.at>=MAX_AGE_MS){delete market.orders[id];coins+=o.coins;done.push({id,sym:o.sym,reason:'order expired',payout:o.coins,coins:o.coins})}}
  for(const [id,p] of Object.entries(market.positions)){const m=book(p.sym,now),ev=positionEvent(p,m.candles);if(ev||now-p.at>=MAX_AGE_MS){const exit=ev?ev.exit:lastPx(m),payout=positionValue(p,exit);coins+=payout;const r={...p,id,exit,payout,reason:ev?ev.reason:'expired'};market.history.unshift(r);delete market.positions[id];done.push(r)}}
  if(b.op==='status'){const sym=symbolInfo(b.sym)?b.sym:MK[0].sym;const board=MK.map(x=>{const c=book(x.sym,now).candles,o=c[Math.max(0,c.length-60)][1],px=c[c.length-1][4];return {sym:x.sym,name:x.name,price:px,change:(px/o-1)*100,spark:c.slice(-40).map(y=>y[4])}});
   const positions=Object.entries(market.positions).map(([id,p])=>{const px=lastPx(book(p.sym,now));return {id,...p,price:px,value:positionValue(p,px),liq:liquidationPrice(p)}});const closed=done.splice(0);
   return {serverNow:now,coins,sym,candles:book(sym,now).candles,board,positions,orders:Object.entries(market.orders).map(([id,o])=>({id,...o})),history:market.history.slice(0,20),closed}}
  if(b.op==='open'){const info=symbolInfo(b.sym);if(!info)throw Error('Pick a Nova stock.');if(!['long','short'].includes(b.side))throw Error('Choose buy or sell.');const lev=+b.lev;if(!MKLEV.includes(lev))throw Error('Choose 1×, 2× or 5×.');const c=Math.floor(+b.coins);if(!(c>=100&&c<=5000000))throw Error('Trade 100–5,000,000 Nova Coins.');if(Object.keys(market.positions).length+Object.keys(market.orders).length>=10)throw Error('You can hold 10 trades and orders at a time. Close or cancel one first.');if(coins<c)throw Error('You do not have enough Nova Coins.');
   const m=book(info.sym,now),id=crypto.randomUUID(),price=lastPx(m),type=b.type==='limit'?'limit':'market';let limit=0;
   if(type==='limit'){limit=Math.round(+b.limit*100)/100;if(!(limit>0))throw Error('Enter a limit price.');if(b.side==='long'?limit>=price:limit<=price)throw Error(b.side==='long'?'A buy limit must be below the current price (otherwise just buy now).':'A sell limit must be above the current price (otherwise just sell now).')}
   const entry=type==='limit'?limit:price,levels=validateLevels(b.side,entry,b.tp,b.sl);coins-=c;const base={sym:info.sym,side:b.side,lev,coins:c,margin:Math.floor(c*(1-MKFEE)),tick:m.tick,at:now,...levels};
   if(type==='limit'){market.orders[id]={...base,limit};return {coins,order:{id,...market.orders[id]}}}
   market.positions[id]={...base,entry};return {coins,position:{id,...market.positions[id]}}}
  if(b.op==='protect'){const p=market.positions[b.id];if(!p)throw Error('That trade is already closed.');const levels=validateLevels(p.side,p.entry,b.tp,b.sl),price=lastPx(book(p.sym,now));
   if(levels.sl&&(p.side==='long'?levels.sl>=price:levels.sl<=price))throw Error('That stop loss would trigger right away. Pick a level past the current price.');
   if(levels.tp&&(p.side==='long'?levels.tp<=price:levels.tp>=price))throw Error('That take profit would trigger right away. Close the trade instead.');p.tp=levels.tp;p.sl=levels.sl;return {ok:true,...levels}}
  if(b.op==='cancel'){const o=market.orders[b.id];if(!o)throw Error('That order already filled or was cancelled.');delete market.orders[b.id];coins+=o.coins;return {coins,cancelled:o}}
  if(b.op==='close'){const p=market.positions[b.id];if(!p)throw Error('That trade already closed (it may have hit its stop loss or take profit).');const m=book(p.sym,now),exit=lastPx(m),payout=positionValue(p,exit);coins+=payout;delete market.positions[b.id];const r={...p,id:b.id,exit,payout,reason:'closed'};market.history.unshift(r);return {coins,closed:r}}
  throw Error('Unknown market request.')}
 return async function shopRequest(action,b={}){
  await pause(60);
  if(action==='storeMarket')return localMarket(b);
  if(action==='storeCasino')return localCasino(b);
  if(action==='storeStatus')return {coins,inventory:structuredClone(inventory),crateCredits:{...credits},odds:[],halloween:{active:false},recentWagers:[],wagerActivity:recent.slice(0,12),dailyShop:null,hackPurchases:{},nitro:false};
  if(action==='equipCosmetic'){if(!inventory[b.id])throw Error('You don’t own that.');return {ok:true}}
  if(action==='unequipCosmetic')return {ok:true};
  if(action==='storePurchaseFeed')return {purchases:[]};
  if(action==='arcadeFast'){
   if(b.op==='board'){const row=(name,net,big,w,g)=>({uid:name,name,games:g,wagered:w,won:Math.max(0,net)+big,lost:Math.max(0,-net),net,biggestWin:big,photo:''});
    return {winners:[row('Mara',182400,90000,900000,61),row('Theo',64000,30000,400000,40),row('Jun',12500,8000,90000,22)],losers:[row('Dez',-240000,5000,700000,80),row('Kip',-51000,2000,120000,31),row('Ollie',-9000,1000,40000,12)],biggest:[row('Mara',182400,90000,900000,61),row('Rosa',4000,44000,60000,9)],active:[row('Mara',182400,90000,900000,61),row('Dez',-240000,5000,700000,80)]}}
   const R=Math.random,g=b.game;let m=0,o={};
   if(g==='flip'){o={side:R()<.5?'heads':'tails'};m=o.side===b.choice?1.9:0}
   if(g==='dice'){o={number:1+Math.floor(R()*6)};m=(o.number<=3?'low':'high')===b.choice?1.9:0}
   if(g==='roulette'){const n=Math.floor(R()*37);o={number:n,color:n===0?'green':RED.includes(n)?'red':'black'};m=b.pick==='color'?(o.color===b.color?2:0):(n===b.number?36:0)}
   if(g==='limbo'){const r=Math.max(1,Math.min(1000,Math.floor(.97/(1-R())*100)/100));o={result:r,target:b.target};m=r>=b.target?b.target:0}
   if(g==='plinko'){const path=Array.from({length:12},()=>R()<.5?0:1);const slot=path.reduce((a,c)=>a+c,0);o={path,slot,risk:b.risk};m=P[b.risk][slot]}
   if(g==='wheel'){const s=Math.floor(R()*20);o={segment:s,risk:b.risk};m=W[b.risk][s]}
   if(g==='slots'){const pool=['star','star','star','moon','moon','bolt','gem','crown','nova'];const reels=[0,1,2].map(()=>pool[Math.floor(R()*pool.length)]);const pay={star:6,moon:10,bolt:18,gem:40,crown:100,nova:1000};o={reels};m=reels[0]===reels[1]&&reels[1]===reels[2]?pay[reels[0]]:reels.filter(x=>x==='star').length===2?1.45:0}
   if(b.coins>coins)throw Error('You do not have enough Nova Coins.');
   const payout=Math.floor(b.coins*m);coins=coins-b.coins+payout;
   const receipt={game:g,stake:'coins',coins:b.coins,payout,multiplier:m,won:payout>b.coins,outcome:o,at:Date.now(),balance:coins};
   recent.unshift({name:'You',game:g,stake:'coins',coins:b.coins,payout,won:receipt.won,at:receipt.at,currentCoins:coins});
   return {ok:true,coins,limit:{used:recent.length,max:50},receipt};
  }
  if(action==='sendGift'){if(!b.to)throw Error('Choose a Nova player.');if(b.type==='item'){if(!inventory[b.id])throw Error('You no longer own this cosmetic.');if(--inventory[b.id].count<1)delete inventory[b.id]}else coins-=b.type==='crate'?shopPrices[b.kind][b.count]:0;return {ok:true,coins,inventory:structuredClone(inventory),gift:{id:b.requestId}}}
  if(action==='giftInbox'){const pick=r=>assets.filter(a=>a.rarity===r&&a.kind!=='halloween');return {gifts:previewGifts.splice(0).map((g,i)=>({...g,items:g.rarities.map(r=>{const l=pick(r);return l[(i*7+r.length)%l.length]})}))}}
  if(action==='openGift')return {ok:true,gift:{id:b.id}}
  if(action==='openCase'){const pool=cratePool(assets,b.kind);const items=Array.from({length:b.count||1},()=>pool[Math.floor(Math.random()*pool.length)]);for(const it of items)inventory[it.id]={count:(inventory[it.id]?.count||0)+1};coins-=shopPrices[b.kind]?.[b.count]||0;return {ok:true,coins,items,rewards:items,inventory:structuredClone(inventory)}}
  if(action==='chatDirectory')return {users:['Mara','Theo','Jun','Rosa','Dez','Kip'].map(n=>({uid:'u-'+n,name:n,photo:''})),next:null};
  if(action==='storeTrade')return trade(b);
  if(action==='storeMines')return mines(b);
  if(action==='storeArcade')return arcade(b);
  if(action==='storeGamble'){if(b.op==='status')return {round:null,coins};throw Error('Not available in the local preview.')}
  throw Error('Not available in the local preview: '+action);
 };
}
