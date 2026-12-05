// Server-run Nova Flip tables. The server deals, checks every move with the shared rules
// engine, runs bots and turn timers, and decides the winner, so no player (host included)
// can fake a result or see other hands.
//
// novaServer/flipTables/{code}  (server only; kept out of novaControl so busy games never slow shop transactions)  {gameId,host,startedAt,rev,lastAt,deadline,timerKey,state(JSON),result}
// novaFlip/rooms/{code}/game     public view (no hands) + deadline + rev
// novaFlip/hands/{code}/{uid}    that player's cards (readable by that player only)
// novaFlip/rooms/{code}/lastResult  written here when the game ends
//
// The API is serverless (no long-lived timers), so bots and timeouts advance through `tick`:
// clients call it when a bot is up, a timer has run out or a last-card call was missed.
import {randomUUID} from 'node:crypto';
import {createGame,cleanSettings,play,draw,pass,callFlip,catchMissed,autoMove,publicView} from '../Public/src/novaflip/engine.mjs';
import {chooseMove,botCallsFlip,botCatchDelay} from '../Public/src/novaflip/bot.mjs';

export const FLIP_TABLES='novaServer/flipTables';
export const FLIP_CALL_WINDOW=3000;   // ms a human has to call their last card before it can be caught
export const BOT_STEP_MS=550;         // minimum gap between bot moves, so play stays readable
const MAX_PLAYERS=6;
export const TABLE_STALE_MS=10*60000;  // a running game with no move for this long counts as abandoned (bets refunded)
export const CHAT_KEEP=40,CHAT_MAX_LEN=200,CHAT_GAP_MS=600;
const code=s=>typeof s==='string'&&/^[A-Z0-9]{5}$/.test(s);
const uuid=s=>typeof s==='string'&&/^[0-9a-f-]{36}$/i.test(s);

const load=t=>{const s=JSON.parse(t.state);for(const p of s.players)p.hand||=[];s.deck||=[];s.discard||=[];s.log||=[];return s};
const seatsOf=room=>Object.entries(room?.players||{}).map(([id,p])=>({id,...p})).sort((a,b)=>(a.joinedAt||0)-(b.joinedAt||0)).slice(0,MAX_PLAYERS);

/** Creates a fresh table for the room's current seats. */
export function newTable(room,{now,rand=Math.random}={}){
 const seats=seatsOf(room);
 if(seats.length<2)throw Error('You need at least 2 players. Add a bot or invite a friend.');
 const state=createGame(seats.map(p=>({id:p.id,name:String(p.name||'Player').slice(0,32),bot:!!p.bot})),cleanSettings(room.settings),rand);
 const table={gameId:randomUUID(),host:room.host,startedAt:now,rev:1,lastAt:now,deadline:0,timerKey:'',state:JSON.stringify(state),result:null};
 retime(table,state,now);
 return table;
}

function retime(table,s,now){
 const key=s.turn+':'+(s.moves||0);
 if(s.phase==='play'&&s.settings.turnTimer&&!s.players[s.turn].bot){if(key!==table.timerKey||!table.deadline)table.deadline=now+s.settings.turnTimer*1000}
 else table.deadline=0;
 table.timerKey=key;
}
function commit(table,s,now){
 table.rev=(table.rev||0)+1;table.lastAt=now;retime(table,s,now);
 if(s.phase==='over'&&!table.result){const w=s.players[s.winner];table.result={gameId:table.gameId,winner:w.id,winnerName:w.name,winnerBot:!!w.bot,points:s.points,at:now,startedAt:table.startedAt,humans:s.players.filter(p=>!p.bot).length}}
 table.state=JSON.stringify(s);
 return table;
}

/** A player's move. Returns the updated table or throws (the move is refused). */
export function applyMove(table,uid,move,{now}){
 if(!table)throw Error('This game is not running.');
 const s=load(table);
 if(s.phase!=='play')throw Error('The game is over.');
 const seat=s.players.findIndex(p=>p.id===uid);
 if(seat<0||s.players[seat].bot)throw Error('You are not playing at this table.');
 const type=move?.type;
 if(type==='play'){
  const extra=Array.isArray(move.extra)?move.extra.slice(0,12):move.extra&&typeof move.extra==='object'?Object.values(move.extra).slice(0,12):undefined;
  play(s,seat,String(move.cardId||''),{color:move.color,target:Number.isInteger(move.target)?move.target:undefined,extra});
 }
 else if(type==='draw')draw(s,seat);
 else if(type==='pass')pass(s,seat);
 else if(type==='flip'){if(!callFlip(s,seat))return null}   // repeat calls change nothing
 else throw Error('Unknown move.');
 return commit(table,s,now);
}

/** Advances anything that is waiting on time. Does at most one thing; returns null when nothing is due. */
export function applyTick(table,room,{now}){
 if(!table)return null;
 const s=load(table);
 if(s.phase!=='play')return null;
 // Players who left the room are replaced by bots so the match can finish.
 let changed=false;
 for(const p of s.players)if(!p.bot&&!room?.players?.[p.id]){p.bot=true;p.left=true;p.name=String(p.name).slice(0,26)+' (bot)';s.log.push({text:botless(p.name)+' left · a bot is playing for them',at:now});changed=true}
 // A last card that was not called gets caught after the window.
 const o=s.oneCard;
 if(o&&!o.called&&s.players[o.player]?.hand.length===1){
  const owner=s.players[o.player],wait=owner.bot?botCatchDelay(s.settings.botLevel):FLIP_CALL_WINDOW;
  if(now-(o.at||0)>=wait&&catchMissed(s,o.player))return commit(table,s,now);
 }
 const seat=s.turn,player=s.players[seat];
 if(player.bot){
  if(now-(table.lastAt||0)<BOT_STEP_MS)return changed?commit(table,s,now):null;
  const before=player.hand.length;
  try{
   const m=chooseMove(s,seat);
   if(before===2&&botCallsFlip(s.settings.botLevel))callFlip(s,seat);
   if(m.type==='play')play(s,seat,m.cardId,{color:m.color,target:m.target,extra:m.extra});else if(m.type==='draw')draw(s,seat);else pass(s,seat);
  }catch{autoMove(s,seat)}
  // Bots usually call their last card straight away.
  if(s.phase==='play'&&player.hand.length===1&&s.oneCard?.player===seat&&!s.oneCard.called&&botCallsFlip(s.settings.botLevel))callFlip(s,seat);
  return commit(table,s,now);
 }
 if(table.deadline&&now>=table.deadline){autoMove(s,seat);s.log.push({text:player.name+' ran out of time · auto move',at:now});return commit(table,s,now)}
 return changed?commit(table,s,now):null;
}

const botless=name=>String(name||'').replace(/ \(bot\)$/,'');
/** A player who left comes back: their seat stops being a bot. Throws when there is nothing to resume. */
export function applyResume(table,uid,{now}){
 if(!table||table.result)throw Error('That game has already ended.');
 const s=load(table);
 if(s.phase!=='play')throw Error('That game has already ended.');
 const p=s.players.find(p=>p.id===uid);
 if(!p)throw Error('You were not playing in that game.');
 if(!p.bot&&!p.left)return null;          // already back in
 p.bot=false;delete p.left;p.name=botless(p.name);
 s.log.push({text:p.name+' is back',at:now});
 return commit(table,s,now);
}

/** Public data for clients, written after each change. */
export function publishPatch(code,table,room){
 const s=load(table),view={...publicView(s),gameId:table.gameId,deadline:table.deadline||0,rev:table.rev,serverAt:table.lastAt||Date.now()};
 const patch={['novaFlip/rooms/'+code+'/game']:JSON.parse(JSON.stringify(view))};
 for(const p of s.players)if(!p.bot)patch['novaFlip/hands/'+code+'/'+p.id]=s.phase==='play'&&p.hand.length?p.hand:null;
 if(table.result){patch['novaFlip/rooms/'+code+'/lastResult']=table.result;patch['novaFlip/rooms/'+code+'/status']='lobby';
  // The host left during the game: the longest-seated human still here runs the room now.
  if(room&&!room.players?.[room.host]){const next=seatsOf(room).find(p=>!p.bot);if(next)patch['novaFlip/rooms/'+code+'/host']=next.id;else patch['novaFlip/rooms/'+code+'/status']='closed'}}
 return patch;
}

async function publish(db,room,table,roomData){
 // Only move the public view forward: a slower, older write must not replace a newer one.
 // The whole new view is written inside the guard. (Writing just the new rev onto the old
 // view first made clients accept stale turns and then ignore the real update.)
 const path='novaFlip/rooms/'+room+'/game',patch=publishPatch(room,table,roomData),view=patch[path];delete patch[path];
 const res=await db.ref(path).transaction(v=>v&&v.gameId===table.gameId&&(v.rev||0)>=table.rev?undefined:view);
 if(!res.committed)return false;
 if(Object.keys(patch).length)await db.ref().update(patch);
 return true;
}

export async function tableAction({db,uid,account,b,now,lockWagers,onResult}){
 if(!code(b.room))throw Error('Invalid room.');
 const roomRef=db.ref('novaFlip/rooms/'+b.room),tableRef=db.ref(FLIP_TABLES+'/'+b.room);
 // A card play only needs the table (applyMove checks the seat itself), so the room is read at the
 // same time as the move instead of before it: one less database round trip on every online move.
 const roomRead=roomRef.get().then(s=>s.val());
 if(b.op==='tableMove'){if(!uuid(b.gameId))throw Error('Invalid game.');return runTable(null)}
 const room=await roomRead;
 if(!room||room.status==='closed')throw Error('That room has closed.');

 if(b.op==='tableStart'){
  if(room.host!==uid)throw Error('Only the host can start the game.');
  if(room.status==='playing'){const t=(await tableRef.get()).val();if(t&&!t.result)throw Error('A game is already running.')}
  const table=newTable(room,{now});
  await tableRef.set(table);
  await db.ref().update({['novaFlip/rooms/'+b.room+'/status']:'playing',['novaFlip/rooms/'+b.room+'/gameId']:table.gameId,['novaFlip/rooms/'+b.room+'/startedAt']:now,['novaFlip/rooms/'+b.room+'/lastResult']:null,['novaFlip/rooms/'+b.room+'/game']:null});
  await db.ref().update(publishPatch(b.room,table,room));
  if(lockWagers)await lockWagers(b.room,table.gameId,room);
  return {ok:true,gameId:table.gameId};
 }
 if(b.op==='chat'){
  // In-room chat. Members only; the server writes it so nobody can post as someone else.
  const t0=room.status==='playing'?(await db.ref(FLIP_TABLES+'/'+b.room+'/state').get()).val():null;
  const seated=t0&&room.status==='playing'&&JSON.parse(t0).players.some(p=>p.id===uid);
  if(room.host!==uid&&!room.players?.[uid]&&!seated)throw Error('Join the room to chat.');
  const text=String(b.text||'').replace(/\s+/g,' ').trim().slice(0,CHAT_MAX_LEN);
  if(!text)throw Error('Type a message first.');
  let tooFast=false;
  await db.ref('novaServer/flipChatAt/'+uid).transaction(at=>{tooFast=now-Number(at||0)<CHAT_GAP_MS;return tooFast?undefined:now});
  if(tooFast)throw Error('Slow down a little.');
  const chatPath='novaFlip/rooms/'+b.room+'/chat';
  const name=String(account?.name||room.players?.[uid]?.name||'Player').slice(0,32),photo=typeof account?.photo==='string'&&account.photo.length<500?account.photo:'';
  // Keys sort by time, so the oldest messages are first.
  const key=now.toString(36).padStart(10,'0')+'-'+randomUUID().slice(0,6);
  await db.ref(chatPath+'/'+key).set({uid,name,photo,text,at:now});
  // Keep only the newest messages.
  try{const keys=Object.keys((await db.ref(chatPath).get()).val()||{}).sort();if(keys.length>CHAT_KEEP)await db.ref(chatPath).update(Object.fromEntries(keys.slice(0,keys.length-CHAT_KEEP).map(k=>[k,null])))}catch{}
  return {ok:true};
 }
 if(b.op==='tableResume'){
  if(room.status!=='playing')throw Error('That game has already ended.');
  let failure=null,next=null;
  const tx=await tableRef.transaction(t=>{failure=null;next=null;if(!t)return t;try{next=applyResume(t,uid,{now})}catch(e){failure=e.message;return t}return next||t});
  if(failure)throw Error(failure);
  const table=tx.snapshot.val();
  // Back in the room (the server can do this mid-game; players can only join lobbies themselves).
  const seat=JSON.parse(table.state).players.find(p=>p.id===uid);
  await db.ref('novaFlip/rooms/'+b.room+'/players/'+uid).set({name:String(seat?.name||account?.name||'Player').slice(0,32),photo:typeof account?.photo==='string'&&account.photo.length<500?account.photo:'',joinedAt:Number(room.startedAt||now)-1,back:now});
  const fresh=(await roomRef.get()).val();
  if(next)await publish(db,b.room,table,fresh);
  return {ok:true,gameId:table.gameId,host:fresh?.host===uid};
 }
 if(b.op!=='tableTick')throw Error('Unknown table request.');
 if(room.host!==uid&&!room.players?.[uid])throw Error('You are not in this room.');
 return runTable(room);

 // Applies a move (tableMove) or whatever is due (tableTick), then publishes the new view.
 async function runTable(known){
 let failure=null,next=null;
 const tx=await tableRef.transaction(t=>{failure=null;next=null;if(!t)return t;
  try{
   if(b.op==='tableMove'){if(t.gameId!==b.gameId)throw Error('That game has ended.');next=applyMove(t,uid,b.move,{now})}
   else next=applyTick(t,known,{now});
  }catch(e){failure=e.message;return t}
  // Nothing due (an early tick or a repeat call): hand back the same value instead of aborting.
  // Aborting would trust a possibly stale cached copy; an unchanged value makes Firebase check
  // it against the server and rerun with the real table when it differs.
  return next||t});
 const room=known||await roomRead;
 if(!room||room.status==='closed')throw Error(failure||'That room has closed.');
 if(failure)throw Error(failure);
 if(!next){
  // Nothing new to do, but heal a public view that fell behind the table (e.g. a publish
  // that lost a race), so clients stop waiting on a turn that already moved on.
  const t=tx.snapshot?.val();
  if(t&&!t.result&&(room.game?.gameId!==t.gameId||(room.game?.rev||0)<(t.rev||0)))await publish(db,b.room,t,room);
  return {ok:true,changed:false,rev:t?.rev||0};
 }
 if(!tx.committed)throw Error('The move could not be saved. Try again.');
 const table=tx.snapshot.val();
 if(next&&table)await publish(db,b.room,table,room);
 if(next&&table?.result&&onResult)await onResult(b.room);
 return {ok:true,changed:!!next,rev:table?.rev||0};
 }
}
