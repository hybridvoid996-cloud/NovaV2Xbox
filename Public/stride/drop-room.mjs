import {capacity,zoneMode} from "./zone.mjs?v=140";
import {joinPark} from '../src/hoops/net-fire.mjs?v=drop1';
import {roomFor} from './party.mjs?v=2';
import {teamSizes} from './rules.mjs?v=151';
import {twistOf} from './twists.mjs?v=1';
// Rooms for the battle royale. Everyone in a room shares one match. The room
// host starts it and runs the bots; if they leave, someone else takes over.
export const WAIT=45,ROOMS=12,SEATS=15;
const pause=ms=>new Promise(ok=>setTimeout(ok,ms));
const codes={lateSolo:'RLS',lateDuos:'RLD',lateTrios:'RLT',zone:'RZ0',solo:'RS0',duos:'RU0',trios:'RT0',squads:'RQ0'};
export const roomCode=(mode,i)=>(twistOf(mode)?.code||codes[mode])+String(i).padStart(2,'0');
const newMatch=(now,mode,wait=WAIT)=>({kind:'drop',id:1+Math.floor(Math.random()*2e9),size:zoneMode(mode)?1:twistOf(mode)?.size||teamSizes[mode],start:now+wait*1000});
export const joinable=(match,now,spare=3500)=>match?.kind==='drop'&&match.start-now>spare&&!match.teams;

// No connection needed: you against bots.
export function localRoom(mode,name){
 let state=newMatch(Date.now(),mode,zoneMode(mode)?5:twistOf(mode)?.lead||25);
 const me={id:'me',name};
 return {local:true,id:'me',now:Date.now,get host(){return true},hostId:'me',players:()=>[me],get state(){return state},setState(v){state=v},
  shift(ms){state={...state,start:state.start+ms}},update(){},send(){},stream(){},shout(){},on:{},close(){}}
}
// party: a shared id that keeps friends on one team. follow: a friend's
// account id, to land in the room they are already in. look reads the database.
export async function dropRoom(mode,name,{party='',privateKey='',follow='',look,spare=3500}={},join=joinPark){
 if(mode==='zonePrivate'){
  if(!privateKey || !party)throw Error("Join a party first");
  // A dedicated party room, never included in the public scan.
  const code=await roomFor('match:'+privateKey,'1');
  const room=await open(code,mode,name,party,join,spare);
  if(!room){throw Error("Party match already started")}
  return room;
 }
 if(follow){
  // The party leader picks the room. Give them a moment to get seated.
  for(let tries=0;tries<12;tries++){
   const found=await Promise.all(Array.from({length:ROOMS},(_,i)=>look(roomCode(mode,i)).then(here=>Object.keys(here||{}).some(id=>id.startsWith(follow+'t'))).catch(()=>false)));
   const at=found.indexOf(true);
   if(at>=0){const room=await open(roomCode(mode,at),mode,name,party,join);if(room)return room;throw Error('Their match already took off')}
   await pause(900)
  }
  throw Error('Could not find the party leader’s match')
 }
 for(let i=0;i<ROOMS;i++){
  try{const room=await open(roomCode(mode,i),mode,name,party,join,spare);if(room)return room}
  catch(error){if(!error.message.includes(' is full'))throw error}
 }
 throw Error('All islands are busy. Try again soon.')
}
async function open(code,mode,name,party,join,spare){
 let channel,players=[],state=null,hostId=null,closed=false,wake=()=>{};
 const on={};
 const stamp=m=>zoneMode(mode)?{...m,round:state?.round||1}:m;
 const room={code,id:'',on,now:()=>channel.now?.()??Date.now(),get host(){return !!channel?.isHost},get hostId(){return hostId},players:()=>players,get state(){return state},
  setState(v){state=v;channel.setWeather(v)},
  update(packet){channel.update({br:packet,party})},
  // send always arrives. stream only keeps the newest value.
  send(id,m){if(id)channel.relay(id,{t:'drop',m:stamp(m)})},
  stream(id,m){channel.relay(id,{t:'game',m:stamp({...m,t:'p'})})},
  shout(m){channel.shout({t:'drop',m:stamp(m)})},
  close(){if(closed)return;closed=true;channel?.close();globalThis.window?.removeEventListener('pagehide',room.close)}
 };
 channel=await join({name,room:code,max:zoneMode(mode)?capacity:mode.startsWith('late')?30:Math.min(SEATS,twistOf(mode)?.crowd||SEATS),courtSizes:{},on:{
  world(w){
   players=w.players.map(p=>({id:p.id,name:p.name,party:p.party||''}));hostId=w.server;
   if(w.wx?.kind==='drop'&&!channel?.isHost)state=w.wx;
   on.roster?.();wake()
  },
  move(id,p){if(Array.isArray(p.br))on.move?.(id,p.br)},
  status(text){on.status?.(!text.includes('reconnecting'))},
  relay(from,m){
   if(closed||!m||from===channel?.id)return;
   if(zoneMode(mode)&&m.m?.round!==(state?.round||1))return;
   if(m.t==='drop'&&m.m)on.message?.(m.m,from);
   else if(m.t==='game'&&m.m)on.message?.(m.m,from)
  }
 }});
 room.id=channel.id;channel.update({party});
 globalThis.window?.addEventListener('pagehide',room.close);
 // Alone: start a new match. Otherwise use the one the host is running.
 const until=Date.now()+7000;
 while(Date.now()<until){
  const others=players.some(p=>p.id!==channel.id);
  if(!others&&channel.isHost){room.setState(newMatch(room.now(),mode,zoneMode(mode)?22:WAIT));return room}
  if(others&&channel.isHost&&!joinable(state,room.now(),spare)){await pause(300);if(!players.some(p=>p.id!==channel.id))continue;break}
  if(others&&state){if(joinable(state,room.now(),spare))return room;break}
  await Promise.race([new Promise(ok=>wake=ok),pause(250)])
 }
 room.close();return null
}
