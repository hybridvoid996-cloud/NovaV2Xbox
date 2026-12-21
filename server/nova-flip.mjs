// Nova Flip rewards. Coins are only granted here, never by the browser.
// start → issues a one-time game token; claim → verifies the token, a minimum
// game length and (online) the host-published result, then pays out.
import {UNO_WIN_COINS,UNO_BOT_WIN_COINS} from '../Public/src/earn-coins-config.mjs';
import {randomUUID} from 'node:crypto';
import {tableAction,FLIP_TABLES,TABLE_STALE_MS} from './nova-flip-table.mjs';

export const FLIP_BASE_POINTS=1000;
export const FLIP_MAX_POINTS=2500;      // 1000 base + up to 1500 from cards left in opponents' hands
export const FLIP_ONLINE_BONUS=0;       // online wins pay the same flat reward
// Card points remain a score; eligible free-play wins pay a separate flat coin reward.
export const FLIP_MIN_WAGER=5000,FLIP_MAX_WAGER=1000000000;   // no real cap: bets are limited by the player's own balance
export const FLIP_DAILY_COIN_WINS=15;   // wins per UTC day that pay coins (points still count after)
export const FLIP_MIN_SECONDS=30;

const day=now=>new Date(now).toISOString().slice(0,10);
const code=s=>typeof s==='string'&&/^[A-Z0-9]{5}$/.test(s);
const uuid=s=>typeof s==='string'&&/^[0-9a-f-]{36}$/i.test(s);

export async function novaFlipAction({db,uid,account,b,now,initial}){
 if(b.op==='wager')throw Error('Betting is no longer available. Play a free game to earn win rewards.');
 const statsRef=db.ref('novaControl/flipStats/'+uid),gameRef=db.ref('novaControl/flipGames/'+uid),progress=db.ref('novaControl/progress/'+uid);
 const readStats=async()=>({wins:0,games:0,points:0,best:0,day:'',dayWins:0,...((await statsRef.get()).val()||{})});

 if(b.op==='stats'){
  await settleMyWagers(db,uid,now,initial).catch(()=>{});
  const [stats,p]=await Promise.all([readStats(),progress.get()]);
  const today=stats.day===day(now)?stats.dayWins:0;
  return {stats:{...stats,dayWins:today,dailyLimit:FLIP_DAILY_COIN_WINS},coins:p.val()?.coins||0};
 }

 if(b.op==='start'){
  const mode=b.mode==='online'?'online':'solo';
  const players=Number(b.players);if(!Number.isInteger(players)||players<2||players>6)throw Error('Choose 2 to 6 players.');
  if(mode==='online'&&(!code(b.room)||!uuid(b.gameId)))throw Error('Invalid room.');
  const token=randomUUID();
  await gameRef.set({token,mode,players,room:mode==='online'?b.room:null,gameId:mode==='online'?b.gameId:null,startedAt:now});
  await statsRef.transaction(s=>({wins:0,games:0,points:0,best:0,...(s||{}),games:((s||{}).games||0)+1}));
  return {token};
 }

 if(b.op==='claim'){
  const game=(await gameRef.get()).val();
  if(!game||game.token!==b.token||game.claimed)throw Error('This win was already claimed or the game was not registered.');
  if(now-game.startedAt<FLIP_MIN_SECONDS*1000)throw Error('That game was under '+FLIP_MIN_SECONDS+' seconds, so it does not count.');
  let points,bonus=0,botWin=game.mode!=='online';
  if(game.mode==='online'){
   const room=(await db.ref('novaFlip/rooms/'+game.room).get()).val();
   // Only the result written by the server-run table counts (never a value a player wrote).
   const result=(await db.ref(FLIP_TABLES+'/'+game.room+'/result').get()).val();
   if(!result||result.gameId!==game.gameId||result.winner!==uid)throw Error('The server did not record you as the winner.');
   if(!room||(!room.players?.[uid]&&room.host!==uid))throw Error('You are no longer in that room.');
   botWin=(result.humans||1)<2;
   points=Number(result.points)||FLIP_BASE_POINTS;
   if((result.humans||1)>=2)bonus=FLIP_ONLINE_BONUS;
  }else points=Number(b.points)||FLIP_BASE_POINTS;
  points=Math.max(FLIP_BASE_POINTS,Math.min(FLIP_MAX_POINTS,Math.floor(points)));
  // A cold transaction cache first passes null. Keep a claimed tombstone so it
  // retries against the server record instead of aborting or paying twice.
  const burned=await gameRef.transaction(g=>{if(g===null)return {...game,claimed:true,claimedAt:now};if(g.token!==b.token||g.claimed)return;return {...g,claimed:true,claimedAt:now}});
  if(!burned.committed)throw Error('This win was already claimed.');
  const today=day(now);let paid=false;
  const statsResult=await statsRef.transaction(s=>{s={wins:0,games:0,points:0,best:0,day:'',dayWins:0,...(s||{})};if(s.day!==today){s.day=today;s.dayWins=0}paid=s.dayWins<FLIP_DAILY_COIN_WINS;s.wins++;s.points+=points;s.best=Math.max(s.best,points);if(paid)s.dayWins++;return s});
  const stats=statsResult.snapshot.val();
  const coinsWon=paid?(botWin?UNO_BOT_WIN_COINS:UNO_WIN_COINS):0;bonus=0;
  let coins=(await progress.get()).val()?.coins||0;
  if(coinsWon){const r=await progress.transaction(p=>{p={...initial(),...(p||{})};p.coins=(p.coins||0)+coinsWon;return p});coins=r.snapshot.val().coins}
  await db.ref('novaFlip/stats/'+uid).set({name:String(account?.name||'Nova player').slice(0,32),wins:stats.wins,points:stats.points,best:stats.best,updatedAt:now}).catch(()=>{});
  return {ok:true,points,coinsWon,bonus:paid?bonus:0,limited:!paid,coins,stats:{...stats,dailyLimit:FLIP_DAILY_COIN_WINS}};
 }
 if(b.op==='tableStart'&&code(b.room)){
  // With wagering on, nobody may start until every player has matched at least half the biggest bet.
  const roomData=(await db.ref('novaFlip/rooms/'+b.room).get()).val();
  if(roomData?.settings?.wagers){const stakes=(await wagersRef(db,b.room).get()).val()||{};const short=shortStakes(roomData,stakes);
   if(short.length)throw Error('Waiting for '+short.map(p=>p.name+' (at least '+p.floor.toLocaleString('en-US')+')').join(', ')+' to bet.')}
 }
 if(['tableStart','tableMove','tableTick','tableResume','chat'].includes(b.op))return tableAction({db,uid,account,b,now,
  lockWagers:(room,gameId,roomData)=>lockWagers(db,room,gameId,roomData,now,initial),
  // The moment a game ends the pot is paid (or refunded) on the server, even if every player has already left.
  onResult:room=>settleRoomWagers(db,room,now,initial).catch(()=>{})});
 if(['wager','unwager','wagerLock','wagerSettle'].includes(b.op))return wagerAction({db,uid,account,b,now,initial});
 throw Error('Unknown Nova Flip request.');
}

// ---------- Wagers ----------
// Matching: the smallest bet allowed is half of the biggest bet anyone else placed, and never under
// 5,000. If someone bets 100,000, everyone else must put in at least 50,000.
export function wagerFloor(stakes,uid){
 let high=0;for(const [id,e]of Object.entries(stakes||{}))if(id!=='_game'&&id!==uid&&e)high=Math.max(high,Number(e.amount)||0);
 return Math.max(FLIP_MIN_WAGER,Math.ceil(high/2));
}
// Human players in the lobby whose bet is missing or below the floor.
export function shortStakes(roomData,stakes){
 const people=Object.entries(roomData?.players||{}).filter(([,p])=>!p?.bot);
 return people.map(([id,p])=>({id,name:String(p.name||'Player'),amount:Number(stakes?.[id]?.amount)||0,floor:wagerFloor(stakes,id)})).filter(p=>p.amount<p.floor);
}
// Each player stakes 5,000+ coins in the lobby. Coins are held by the server in
// novaControl/flipWagers/{room}/{uid}; rooms/{room}/wagers mirrors them for display.
// When the host starts, the stakes are locked to that game. The human winner takes
// the whole pot; if a bot wins or the room closes first, everyone is refunded.
const wagersRef=(db,room)=>db.ref('novaControl/flipWagers/'+room);
async function moveCoins(db,uid,delta,initial){
 let failure=null;
 const r=await db.ref('novaControl/progress/'+uid).transaction(p=>{failure=null;p={...initial(),...(p||{})};const next=(p.coins||0)+delta;if(!Number.isSafeInteger(next)||next<0){failure='You do not have enough Nova Coins.';return p}p.coins=next;return p});
 if(failure)throw Error(failure);if(!r.committed)throw Error('Coins could not be updated. Retry.');
 return r.snapshot.val().coins;
}
async function payout(db,room,entries,winner,initial,now){
 const pot=entries.reduce((sum,[,e])=>sum+e.amount,0);
 const winnerStaked=winner&&entries.some(([id])=>id===winner);
 if(winnerStaked)await moveCoins(db,winner,pot,initial);
 else for(const [id,e]of entries)await moveCoins(db,id,e.amount,initial);
 const patch={};for(const [id]of entries){patch['novaFlip/rooms/'+room+'/wagers/'+id]=null;patch['novaControl/flipWagerUsers/'+id+'/'+room]=null}
 if(winnerStaked)patch['novaFlip/rooms/'+room+'/lastPot']={winner,amount:pot,at:now};
 await db.ref().update(patch).catch(()=>{});
 return {pot,paidTo:winnerStaked?winner:null,refunded:!winnerStaked};
}
export async function settleRoomWagers(db,room,now,initial){
 const [roomData,table]=await Promise.all([db.ref('novaFlip/rooms/'+room).get(),db.ref(FLIP_TABLES+'/'+room).get()]).then(r=>r.map(x=>x.val()));
 const result=table?.result,open=roomData&&roomData.status!=='closed';
 // A game that stopped moving for a long time (a crash, everyone gone) refunds everyone.
 const stuck=!!table&&!result&&now-Number(table.lastAt||table.startedAt||now)>TABLE_STALE_MS;
 let taken=[],winner=null;
 await wagersRef(db,room).transaction(all=>{taken=[];winner=null;if(!all)return all;
  const game=all._game;
  for(const [id,e]of Object.entries(all)){if(id==='_game'||!e)continue;
   const lockedHere=game&&e.gameId===game.gameId;
   // A result posted less than 45 seconds after the stakes locked is not trusted: everyone is refunded.
   if(lockedHere&&result?.gameId===game.gameId){taken.push([id,e]);winner=!result.winnerBot&&Number(result.at||now)-Number(game.at||0)>=FLIP_MIN_SECONDS*1000?result.winner:null}
   else if(lockedHere&&(!open||table?.gameId!==game.gameId||stuck))taken.push([id,e]);   // game abandoned or stuck
   else if(!lockedHere&&(!open||(roomData.status==='lobby'&&!roomData.players?.[id]&&roomData.host!==id)))taken.push([id,e]);   // lobby closed, or the player left the lobby
  }
  for(const [id]of taken)delete all[id];
  if(game&&!Object.entries(all).some(([id,e])=>id!=='_game'&&e?.gameId===game.gameId))delete all._game;
  return Object.keys(all).length?all:null});
 if(!taken.length)return {pot:0};
 return payout(db,room,taken,winner,initial,now);
}
async function settleMyWagers(db,uid,now,initial){
 const rooms=Object.keys((await db.ref('novaControl/flipWagerUsers/'+uid).get()).val()||{}).slice(0,10);
 for(const room of rooms)if(code(room))await settleRoomWagers(db,room,now,initial);
}
async function wagerAction({db,uid,account,b,now,initial}){
 if(!code(b.room))throw Error('Invalid room.');
 const roomRef=db.ref('novaFlip/rooms/'+b.room),roomData=(await roomRef.get()).val();
 if(b.op==='wagerSettle')return {ok:true,...await settleRoomWagers(db,b.room,now,initial)};
 if(!roomData||roomData.status==='closed')throw Error('That room has closed.');
 const member=roomData.host===uid||!!roomData.players?.[uid];
 if(b.op==='wagerLock')return {ok:true};   // bets now lock automatically when the server starts the game
 if(!member)throw Error('Join the room first.');
 if(roomData.status!=='lobby')throw Error('Wagers can only change in the lobby.');
 if(!roomData.settings?.wagers)throw Error('The host has not turned on wagering for this room.');
 const current=(await db.ref('novaControl/flipWagers/'+b.room+'/'+uid).get()).val();
 if(current?.gameId)throw Error('Your wager is locked into the current game.');
 const old=current?.amount||0;
 const amount=b.op==='unwager'?0:Number(b.amount);
 if(b.op==='wager'){
  const floor=wagerFloor((await wagersRef(db,b.room).get()).val(),uid);
  if(!Number.isSafeInteger(amount)||amount<floor||amount>FLIP_MAX_WAGER)throw Error(floor>FLIP_MIN_WAGER?'Match the table: bet at least '+floor.toLocaleString('en-US')+' Nova Coins (half the biggest bet).':'Wager at least '+FLIP_MIN_WAGER.toLocaleString('en-US')+' Nova Coins.');
 }
 const coins=await moveCoins(db,uid,old-amount,initial);
 const name=String(account?.name||'Nova player').slice(0,32);
 try{
  await db.ref().update(amount?{['novaControl/flipWagers/'+b.room+'/'+uid]:{amount,at:now,name},['novaFlip/rooms/'+b.room+'/wagers/'+uid]:{amount,name},['novaControl/flipWagerUsers/'+uid+'/'+b.room]:true}
   :{['novaControl/flipWagers/'+b.room+'/'+uid]:null,['novaFlip/rooms/'+b.room+'/wagers/'+uid]:null,['novaControl/flipWagerUsers/'+uid+'/'+b.room]:null});
 }catch(error){await moveCoins(db,uid,amount-old,initial);throw error}
 return {ok:true,amount,coins};
}

// Called by the server when it starts a table: stakes of seated players lock to that game,
// anyone who bet but is no longer seated is refunded.
export async function lockWagers(db,room,gameId,roomData,now,initial){
 const refunds=[];
 await wagersRef(db,room).transaction(all=>{refunds.length=0;if(!all)return all;
  for(const [id,e]of Object.entries(all)){if(id==='_game'||!e||e.gameId)continue;if(roomData.players?.[id]||id===roomData.host)e.gameId=gameId;else{refunds.push([id,e]);delete all[id]}}
  all._game={gameId,at:now};return all});
 for(const [id,e]of refunds){await moveCoins(db,id,e.amount,initial);await db.ref().update({['novaFlip/rooms/'+room+'/wagers/'+id]:null,['novaControl/flipWagerUsers/'+id+'/'+room]:null})}
}
