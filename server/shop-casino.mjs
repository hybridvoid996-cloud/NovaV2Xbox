// Nova Casino: Blackjack (per player) and Horse Racing (one shared race per minute for everyone).
// Coins move only inside a transaction on the player's own progress node, like the fast arcade.
import {randomInt,randomUUID} from 'node:crypto';
import {freshShoe,blackjackDeal,blackjackMove,blackjackPublic,raceCard,raceTiming,drawWinner,RACE_MS,ROCKET_MS,ROCKET_CAP,rocketMultiplier,rocketCrashMs,rocketTiming,drawCrash,duelPayout,WHEEL_MS,WHEEL_PAY,slotColor,wheelTiming,drawSlot,JACKPOT_MS,jackpotTiming,drawJackpot,jackpotPayout} from '../Public/src/casino-core.mjs';

const MIN=100,MAX=5000000,CAP=1000000000;
const stake=v=>{const n=Number(v);if(!Number.isSafeInteger(n)||n<MIN||n>MAX)throw Error('Wager 100–5,000,000 Nova Coins.');return n};

async function onProgress(db,uid,initial,fn){let failure=null,out=null;
 const r=await db.ref('novaControl/progress/'+uid).transaction(p=>{failure=null;out=null;if(p===null)return null;try{p=p||initial();out=fn(p);return p}catch(e){failure=e;return}});
 if(failure)throw failure;if(!r.committed)throw Error('Your balance is busy. Please retry.');return {out,coins:r.snapshot.val()?.coins??0}}

// ---------- Blackjack ----------
async function blackjack({db,uid,b,now,initial}){
 if(b.op==='status'){const p=(await db.ref('novaControl/progress/'+uid).get()).val()||{};return {coins:p.coins||0,hand:blackjackPublic(p.casino?.blackjack)}}
 if(b.op==='deal'){const coins=stake(b.coins),deck=freshShoe(randomInt);   // shuffled once, outside the retrying transaction
  const {out,coins:balance}=await onProgress(db,uid,initial,p=>{p.casino||={};const cur=p.casino.blackjack;if(cur?.state==='active')throw Error('Finish your current hand first.');
   if(!Number.isSafeInteger(p.coins)||p.coins<coins)throw Error('You do not have enough Nova Coins.');p.coins-=coins;
   const h=blackjackDeal(coins,deck,now);if(h.state==='done'){p.coins+=h.payout;if(p.coins>CAP)throw Error('This wager exceeds the balance limit.')}p.casino.blackjack=h;return blackjackPublic(h)});
  if(out?.state==='done')logFeed(db,uid,'blackjack',out.coins||coins,out.payout||0,now);return {coins:balance,hand:out}}
 if(['hit','stand','double'].includes(b.op)){
  const {out,coins:balance}=await onProgress(db,uid,initial,p=>{const h=p.casino?.blackjack;if(!h||h.state!=='active')throw Error('Deal a new hand first.');
   if(b.op==='double'){if(!Number.isSafeInteger(p.coins)||p.coins<h.coins)throw Error('You need '+h.coins.toLocaleString()+' more Nova Coins to double.');p.coins-=h.coins}
   const next=blackjackMove(h,b.op);if(next.state==='done'){p.coins+=next.payout;if(p.coins>CAP)throw Error('This wager exceeds the balance limit.')}p.casino.blackjack=next;return blackjackPublic(next)});
  if(out?.state==='done')logFeed(db,uid,'blackjack',out.coins,out.payout||0,now);return {coins:balance,hand:out}}
 throw Error('Unknown blackjack request.')}

// ---------- Horse racing ----------
async function raceWinner(db,raceId,now){const t=raceTiming(raceId*RACE_MS);if(now<t.close)return null;   // never drawn before betting closes
 const ref=db.ref('novaControl/casinoRaces/'+raceId+'/winner'),known=(await ref.get()).val();if(known!==null&&known!==undefined)return known;
 const draw=drawWinner(raceId,randomInt);const r=await ref.transaction(v=>v===null?draw:undefined);
 if(r.committed)db.ref('novaControl/casinoRaces/'+(raceId-30)).remove().catch(()=>{});
 return r.snapshot.val()}
async function settleHorse(db,uid,initial,now){const p=(await db.ref('novaControl/progress/'+uid+'/casino/horse').get()).val();if(!p||p.settled)return null;
 const t=raceTiming(p.raceId*RACE_MS);if(now<t.finish)return null;const winner=await raceWinner(db,p.raceId,now);if(winner===null)return null;
 const card=raceCard(p.raceId),odds=card.find(h=>h.id===p.horse)?.odds||0;const payout=winner===p.horse?Math.floor(p.coins*odds):0;
 const {out}=await onProgress(db,uid,initial,pr=>{const bet=pr.casino?.horse;if(!bet||bet.settled||bet.raceId!==p.raceId)return null;bet.settled=true;bet.winner=winner;bet.payout=payout;pr.coins=Math.min(CAP,(pr.coins||0)+payout);return {...bet}});
 if(out)logFeed(db,uid,'horses',out.coins,out.payout,now);return out}
async function horses({db,uid,b,now,initial,name}){
 const t=raceTiming(now);
 if(b.op==='bet'){if(t.phase!=='betting')throw Error('Betting for this race is closed. The next race opens soon.');const horse=Number(b.horse);if(!Number.isInteger(horse)||horse<0||horse>5)throw Error('Pick a horse.');const coins=stake(b.coins);
  await settleHorse(db,uid,initial,now);
  const {out,coins:balance}=await onProgress(db,uid,initial,p=>{p.casino||={};const cur=p.casino.horse;if(cur&&cur.raceId===t.raceId)throw Error('You already have a bet on this race.');if(cur&&!cur.settled)throw Error('Your last race is still being settled. Retry in a moment.');
   if(!Number.isSafeInteger(p.coins)||p.coins<coins)throw Error('You do not have enough Nova Coins.');p.coins-=coins;p.casino.horse={raceId:t.raceId,horse,coins,at:now,settled:false};return p.casino.horse});
  await db.ref('novaControl/casinoRaces/'+t.raceId+'/bets/'+uid).set({name:String(name||'Player').slice(0,24),horse,coins,at:now});
  return {coins:balance,bet:out}}
 if(b.op==='status'){const settled=await settleHorse(db,uid,initial,now);
  const [bets,mine,prog,prevWinner]=await Promise.all([db.ref('novaControl/casinoRaces/'+t.raceId+'/bets').get(),db.ref('novaControl/progress/'+uid+'/casino/horse').get(),db.ref('novaControl/progress/'+uid+'/coins').get(),raceWinner(db,t.raceId-1,now)]);
  const winner=t.phase==='betting'?null:await raceWinner(db,t.raceId,now);
  const list=Object.entries(bets.val()||{}).map(([id,v])=>({mine:id===uid,name:v.name,horse:v.horse,coins:v.coins})).sort((a,b)=>b.coins-a.coins).slice(0,30);
  return {serverNow:now,race:{...t,card:raceCard(t.raceId),winner,bets:list,pool:list.reduce((a,x)=>a+x.coins,0)},previous:{raceId:t.raceId-1,winner:prevWinner},mine:mine.val(),settled,coins:prog.val()||0}}
 throw Error('Unknown race request.')}

// ---------- Rocket Live (shared crash) ----------
async function rocketCrash(db,roundId,now){const t=rocketTiming(roundId*ROCKET_MS);if(now<t.launch)return null;   // drawn only after betting closes
 const ref=db.ref('novaControl/casinoRocket/'+roundId+'/crashAt'),known=(await ref.get()).val();if(known!==null&&known!==undefined)return known;
 const draw=drawCrash(randomInt);const r=await ref.transaction(v=>v===null?draw:undefined);if(r.committed)db.ref('novaControl/casinoRocket/'+(roundId-60)).remove().catch(()=>{});return r.snapshot.val()}
async function settleRocket(db,uid,initial,now){const bet=(await db.ref('novaControl/progress/'+uid+'/casino/rocket').get()).val();if(!bet||bet.settled)return null;
 const t=rocketTiming(bet.roundId*ROCKET_MS),crashAt=await rocketCrash(db,bet.roundId,now);if(crashAt===null||now<t.launch+rocketCrashMs(crashAt))return null;   // still flying
 const payout=bet.auto&&bet.auto<=crashAt?Math.floor(bet.coins*bet.auto):0;
 const {out}=await onProgress(db,uid,initial,p=>{const b=p.casino?.rocket;if(!b||b.settled||b.roundId!==bet.roundId)return null;b.settled=true;b.crashAt=crashAt;b.cashedAt=payout?bet.auto:0;b.payout=payout;p.coins=Math.min(CAP,(p.coins||0)+payout);return {...b}});
 if(out)logFeed(db,uid,'rocket',out.coins,out.payout,now);if(out&&payout)db.ref('novaControl/casinoRocket/'+bet.roundId+'/bets/'+uid+'/cashedAt').set(bet.auto).catch(()=>{});
 return out}
async function rocket({db,uid,b,now,initial,name}){const t=rocketTiming(now);
 if(b.op==='bet'){if(t.phase!=='betting')throw Error('This rocket already launched. Bet on the next one.');const coins=stake(b.coins);const auto=b.auto?Math.round(Number(b.auto)*100)/100:0;if(auto&&!(auto>=1.01&&auto<=ROCKET_CAP))throw Error('Auto cash out must be 1.01× to 20×.');
  await settleRocket(db,uid,initial,now);
  const {out,coins:balance}=await onProgress(db,uid,initial,p=>{p.casino||={};const cur=p.casino.rocket;if(cur&&cur.roundId===t.roundId)throw Error('You are already on this rocket.');if(cur&&!cur.settled)throw Error('Your last rocket is still landing. Retry in a moment.');
   if(!Number.isSafeInteger(p.coins)||p.coins<coins)throw Error('You do not have enough Nova Coins.');p.coins-=coins;p.casino.rocket={roundId:t.roundId,coins,auto,at:now,settled:false};return p.casino.rocket});
  await db.ref('novaControl/casinoRocket/'+t.roundId+'/bets/'+uid).set({name:String(name||'Player').slice(0,24),coins,at:now});return {coins:balance,bet:out}}
 if(b.op==='cashout'){const bet=(await db.ref('novaControl/progress/'+uid+'/casino/rocket').get()).val();if(!bet||bet.settled||bet.roundId!==t.roundId)throw Error('You are not on this rocket.');if(t.phase!=='flying')throw Error('Wait for take-off.');
  const crashAt=await rocketCrash(db,t.roundId,now),m=rocketMultiplier(now-t.launch);if(m>=crashAt||now>=t.launch+rocketCrashMs(crashAt))throw Error('Too late. The rocket blew up at '+crashAt.toFixed(2)+'×.');
  const take=bet.auto&&bet.auto<=m?bet.auto:m,payout=Math.floor(bet.coins*take);
  const {out,coins:balance}=await onProgress(db,uid,initial,p=>{const x=p.casino?.rocket;if(!x||x.settled||x.roundId!==t.roundId)throw Error('This rocket was already settled.');x.settled=true;x.cashedAt=take;x.payout=payout;p.coins=Math.min(CAP,(p.coins||0)+payout);return {...x}});
  logFeed(db,uid,'rocket',out.coins,out.payout,now);await db.ref('novaControl/casinoRocket/'+t.roundId+'/bets/'+uid+'/cashedAt').set(take);return {coins:balance,bet:out}}
 if(b.op==='status'){const settled=await settleRocket(db,uid,initial,now);const crashAt=t.phase==='flying'?await rocketCrash(db,t.roundId,now):null;const crashed=crashAt!==null&&now>=t.launch+rocketCrashMs(crashAt);
  const [bets,mine,coins,history]=await Promise.all([db.ref('novaControl/casinoRocket/'+t.roundId+'/bets').get(),db.ref('novaControl/progress/'+uid+'/casino/rocket').get(),db.ref('novaControl/progress/'+uid+'/coins').get(),Promise.all([1,2,3,4,5,6].map(i=>rocketCrash(db,t.roundId-i,now)))]);
  const list=Object.entries(bets.val()||{}).map(([id,v])=>({mine:id===uid,name:v.name,coins:v.coins,cashedAt:v.cashedAt||0})).sort((a,x)=>x.coins-a.coins).slice(0,30);
  return {serverNow:now,round:{...t,crashed,crashAt:crashed?crashAt:null,bets:list},mine:mine.val(),settled,history:history.filter(v=>v!==null),coins:coins.val()||0}}
 throw Error('Unknown rocket request.')}

// ---------- Coin Duels ----------
const duelRef=(db,id)=>db.ref('novaControl/casinoDuels/'+id);
async function payDuel(db,id,initial){const ref=duelRef(db,id),flag=await ref.child('paid').transaction(v=>v?undefined:true);if(!flag.committed)return;   // claim the payout once, then pay
 const d=(await ref.get()).val();await onProgress(db,d.winner,initial,p=>{p.coins=Math.min(CAP,(p.coins||0)+duelPayout(d.coins))});logFeed(db,d.winner,'duels',d.coins,duelPayout(d.coins),Date.now());logFeed(db,d.winner===d.uid?d.joiner:d.uid,'duels',d.coins,0,Date.now())}
async function duels({db,uid,b,now,initial,name}){
 if(b.op==='create'){if(!['heads','tails'].includes(b.side))throw Error('Pick heads or tails.');const coins=stake(b.coins);
  const all=(await db.ref('novaControl/casinoDuels').get()).val()||{};if(Object.values(all).filter(d=>d.uid===uid&&d.state==='open').length>=3)throw Error('You can have 3 open duels at a time.');
  const {coins:balance}=await onProgress(db,uid,initial,p=>{if(!Number.isSafeInteger(p.coins)||p.coins<coins)throw Error('You do not have enough Nova Coins.');p.coins-=coins});
  const id=randomUUID();await duelRef(db,id).set({uid,name:String(name||'Player').slice(0,24),side:b.side,coins,state:'open',at:now});return {coins:balance,id}}
 if(b.op==='cancel'){if(!/^[a-f0-9-]{36}$/.test(b.id||''))throw Error('Pick a duel.');const r=await duelRef(db,b.id).transaction(d=>d&&d.uid===uid&&d.state==='open'?{...d,state:'cancelled',endedAt:now}:undefined);if(!r.committed)throw Error('That duel was already taken or closed.');
  const {coins:balance}=await onProgress(db,uid,initial,p=>{p.coins=Math.min(CAP,(p.coins||0)+r.snapshot.val().coins)});return {coins:balance}}
 if(b.op==='join'){if(!/^[a-f0-9-]{36}$/.test(b.id||''))throw Error('Pick a duel.');const d=(await duelRef(db,b.id).get()).val();if(!d||d.state!=='open')throw Error('That duel was already taken.');if(d.uid===uid)throw Error('You cannot join your own duel.');
  await onProgress(db,uid,initial,p=>{if(!Number.isSafeInteger(p.coins)||p.coins<d.coins)throw Error('You need '+d.coins.toLocaleString()+' Nova Coins to join.');p.coins-=d.coins});
  const flip=randomInt(2)?'tails':'heads';   // drawn once, before the transaction
  const r=await duelRef(db,b.id).transaction(x=>x&&x.state==='open'&&x.uid!==uid?{...x,state:'done',joiner:uid,joinerName:String(name||'Player').slice(0,24),flip,winner:flip===x.side?x.uid:uid,endedAt:now,paid:false}:undefined);
  if(!r.committed){const {coins:balance}=await onProgress(db,uid,initial,p=>{p.coins=Math.min(CAP,(p.coins||0)+d.coins)});throw Object.assign(Error('Someone else joined first. Your coins were returned.'),{coins:balance})}
  await payDuel(db,b.id,initial);const done=r.snapshot.val(),coins=(await db.ref('novaControl/progress/'+uid+'/coins').get()).val()||0;
  return {coins,duel:{id:b.id,...done,won:done.winner===uid,payout:done.winner===uid?duelPayout(done.coins):0}}}
 if(b.op==='status'){const all=(await db.ref('novaControl/casinoDuels').get()).val()||{};const rows=Object.entries(all).map(([id,d])=>({id,...d}));
  for(const d of rows)if(d.state==='done'&&!d.paid)await payDuel(db,d.id,initial).catch(()=>{});
  for(const d of rows)if(d.state!=='open'&&now-(d.endedAt||d.at)>3600000)duelRef(db,d.id).remove().catch(()=>{});
  const pub=d=>({id:d.id,name:d.name,side:d.side,coins:d.coins,mine:d.uid===uid,state:d.state,joinerName:d.joinerName||'',flip:d.flip||null,won:d.state==='done'?d.winner===uid:null,involved:d.uid===uid||d.joiner===uid,endedAt:d.endedAt||0});
  const coins=(await db.ref('novaControl/progress/'+uid+'/coins').get()).val()||0;
  return {serverNow:now,coins,open:rows.filter(d=>d.state==='open').sort((a,x)=>x.coins-a.coins).map(pub),recent:rows.filter(d=>d.state==='done').sort((a,x)=>x.endedAt-a.endedAt).slice(0,12).map(pub)}}
 throw Error('Unknown duel request.')}


// ---------- live feed: settled casino rounds show in the shop's "Live bets" ----------
function logFeed(db,uid,game,coins,payout,now){if(!uid||!(coins>0))return;const key=uid+':'+game+':'+randomUUID().slice(0,8);
 db.ref('novaControl/wagerFeed').transaction(f=>{f=f||{};f[key]={uid,game,stake:'coins',coins,payout:payout||0,won:(payout||0)>coins,at:now};const keys=Object.keys(f).sort((a,b)=>(f[b].at||0)-(f[a].at||0));for(const k of keys.slice(30))delete f[k];return f}).catch(()=>{})}

// ---------- Color Wheel Live ----------
async function wheelSlot(db,roundId,now){const t=wheelTiming(roundId*WHEEL_MS);if(now<t.close)return null;   // drawn only after betting closes
 const ref=db.ref('novaControl/casinoWheel/'+roundId+'/slot'),known=(await ref.get()).val();if(known!==null&&known!==undefined)return known;
 const pick=drawSlot(randomInt),r=await ref.transaction(v=>v===null?pick:undefined);if(r.committed)db.ref('novaControl/casinoWheel/'+(roundId-40)).remove().catch(()=>{});return r.snapshot.val()}
async function settleWheel(db,uid,initial,now){const bet=(await db.ref('novaControl/progress/'+uid+'/casino/wheel').get()).val();if(!bet||bet.settled)return null;
 const t=wheelTiming(bet.roundId*WHEEL_MS);if(now<t.reveal)return null;const slot=await wheelSlot(db,bet.roundId,now);if(slot===null)return null;
 const color=slotColor(slot),payout=color===bet.color?Math.floor(bet.coins*WHEEL_PAY[color]):0;
 const {out}=await onProgress(db,uid,initial,p=>{const b=p.casino?.wheel;if(!b||b.settled||b.roundId!==bet.roundId)return null;b.settled=true;b.slot=slot;b.payout=payout;p.coins=Math.min(CAP,(p.coins||0)+payout);return {...b}});
 if(out)logFeed(db,uid,'colorwheel',bet.coins,payout,now);return out}
async function colorWheel({db,uid,b,now,initial,name}){const t=wheelTiming(now);
 if(b.op==='bet'){if(t.phase!=='betting')throw Error('Bets for this spin are closed. The next spin opens soon.');if(!['red','black','green'].includes(b.color))throw Error('Pick red, black or green.');const coins=stake(b.coins);
  await settleWheel(db,uid,initial,now);
  const {out,coins:balance}=await onProgress(db,uid,initial,p=>{p.casino||={};const cur=p.casino.wheel;if(cur&&cur.roundId===t.roundId)throw Error('You already bet on this spin.');if(cur&&!cur.settled)throw Error('Your last spin is still settling. Retry in a moment.');
   if(!Number.isSafeInteger(p.coins)||p.coins<coins)throw Error('You do not have enough Nova Coins.');p.coins-=coins;p.casino.wheel={roundId:t.roundId,color:b.color,coins,at:now,settled:false};return p.casino.wheel});
  await db.ref('novaControl/casinoWheel/'+t.roundId+'/bets/'+uid).set({name:String(name||'Player').slice(0,24),color:b.color,coins,at:now});return {coins:balance,bet:out}}
 if(b.op==='status'){const settled=await settleWheel(db,uid,initial,now);
  const [bets,mine,prog,history]=await Promise.all([db.ref('novaControl/casinoWheel/'+t.roundId+'/bets').get(),db.ref('novaControl/progress/'+uid+'/casino/wheel').get(),db.ref('novaControl/progress/'+uid+'/coins').get(),Promise.all([1,2,3,4,5,6,7,8,9,10].map(i=>wheelSlot(db,t.roundId-i,now)))]);
  const slot=t.phase==='betting'?null:await wheelSlot(db,t.roundId,now);
  const list=Object.entries(bets.val()||{}).map(([id,v])=>({mine:id===uid,name:v.name,color:v.color,coins:v.coins})).sort((a,x)=>x.coins-a.coins).slice(0,40);
  return {serverNow:now,round:{...t,slot,bets:list},history:history.filter(v=>v!==null),mine:mine.val(),settled,coins:prog.val()||0}}
 throw Error('Unknown wheel request.')}

// ---------- Jackpot ----------
async function jackpotResult(db,roundId,now){const t=jackpotTiming(roundId*JACKPOT_MS);if(now<t.close)return null;
 const ref=db.ref('novaControl/casinoJackpot/'+roundId+'/result'),known=(await ref.get()).val();if(known)return known;
 const bets=(await db.ref('novaControl/casinoJackpot/'+roundId+'/bets').get()).val()||{};
 const draw=drawJackpot(Object.entries(bets).map(([uid,v])=>({uid,coins:v.coins,at:v.at})),randomInt);
 const r=await ref.transaction(v=>v?undefined:draw);if(r.committed)db.ref('novaControl/casinoJackpot/'+(roundId-30)).remove().catch(()=>{});return r.snapshot.val()}
async function settleJackpot(db,uid,initial,now){const bet=(await db.ref('novaControl/progress/'+uid+'/casino/jackpot').get()).val();if(!bet||bet.settled)return null;
 const t=jackpotTiming(bet.roundId*JACKPOT_MS);if(now<t.reveal)return null;const res=await jackpotResult(db,bet.roundId,now);if(!res)return null;
 const entries=res.entries||[],pay=jackpotPayout({...res,entries},uid),payout=pay===null?bet.coins:pay,refund=pay===null||entries.length===1;
 const {out}=await onProgress(db,uid,initial,p=>{const b=p.casino?.jackpot;if(!b||b.settled||b.roundId!==bet.roundId)return null;b.settled=true;b.payout=payout;b.refund=refund;b.winner=res.winner===uid;p.coins=Math.min(CAP,(p.coins||0)+payout);return {...b}});
 if(out&&!refund)logFeed(db,uid,'jackpot',bet.coins,payout,now);return out}
async function jackpot({db,uid,b,now,initial,name}){const t=jackpotTiming(now);
 if(b.op==='bet'){if(t.phase!=='betting')throw Error('This pot is closed. The next one opens soon.');const coins=stake(b.coins);
  await settleJackpot(db,uid,initial,now);
  const {out,coins:balance}=await onProgress(db,uid,initial,p=>{p.casino||={};const cur=p.casino.jackpot;if(cur&&cur.roundId===t.roundId)throw Error('You are already in this pot.');if(cur&&!cur.settled)throw Error('Your last pot is still settling. Retry in a moment.');
   if(!Number.isSafeInteger(p.coins)||p.coins<coins)throw Error('You do not have enough Nova Coins.');p.coins-=coins;p.casino.jackpot={roundId:t.roundId,coins,at:now,settled:false};return p.casino.jackpot});
  await db.ref('novaControl/casinoJackpot/'+t.roundId+'/bets/'+uid).set({name:String(name||'Player').slice(0,24),coins,at:now});return {coins:balance,bet:out}}
 if(b.op==='status'){const settled=await settleJackpot(db,uid,initial,now);
  const [bets,mine,prog,prev]=await Promise.all([db.ref('novaControl/casinoJackpot/'+t.roundId+'/bets').get(),db.ref('novaControl/progress/'+uid+'/casino/jackpot').get(),db.ref('novaControl/progress/'+uid+'/coins').get(),jackpotResult(db,t.roundId-1,now)]);
  const raw=bets.val()||{},names=Object.fromEntries(Object.entries(raw).map(([id,v])=>[id,v.name]));
  const list=Object.entries(raw).map(([id,v])=>({mine:id===uid,name:v.name,coins:v.coins,at:v.at})).sort((a,x)=>a.at-x.at);
  const res=t.phase==='betting'?null:await jackpotResult(db,t.roundId,now);
  const pub=r=>r&&{ticket:r.ticket,pot:r.pot,winnerName:r.winner?(r.winner===uid?'You':names[r.winner]||'A player'):null,mine:r.winner===uid,count:(r.entries||[]).length};
  return {serverNow:now,round:{...t,bets:list,pot:list.reduce((a,x)=>a+x.coins,0),result:pub(res)},previous:prev?{pot:prev.pot,count:(prev.entries||[]).length}:null,mine:mine.val(),settled,coins:prog.val()||0}}
 throw Error('Unknown jackpot request.')}

export async function casinoAction({db,uid,b,now,initial,name}){
 if(b.game==='blackjack')return blackjack({db,uid,b,now,initial});
 if(b.game==='horses')return horses({db,uid,b,now,initial,name});
 if(b.game==='rocket')return rocket({db,uid,b,now,initial,name});
 if(b.game==='duels')return duels({db,uid,b,now,initial,name});
 if(b.game==='wheel')return colorWheel({db,uid,b,now,initial,name});
 if(b.game==='jackpot')return jackpot({db,uid,b,now,initial,name});
 throw Error('Choose a casino game.')}
