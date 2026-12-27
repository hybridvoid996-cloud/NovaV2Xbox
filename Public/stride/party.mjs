import {joinPark} from '../src/hoops/net-fire.mjs?v=drop1';
// A party of up to four. Everyone sits in the leader's room, and the leader's
// list says who belongs. Player ids start with the account id and the server
// checks that, so nobody can pretend to be the leader or someone else.
export const SIZE=4,GRACE=60000;
const letters='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
// Room names have five characters. Hoops never uses 0 or 1, and public Royale rooms start with R.
export async function roomFor(text,first='0'){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)));
 return first+[0,4,8,12].map(i=>letters[(bytes[i]*65536+bytes[i+1]*256+bytes[i+2])%36]).join('')
}
const ladder=['solo','duos','trios','squads'],lateLadder=['lateSolo','lateDuos','lateTrios'];
// The other modes that come in several team sizes: [mode, how many fit in a team].
const families=[[['zeroSolo',1],['zeroDuos',2],['zeroSquads',4]],[['reloadDuos',2],['reload',4]],[['gold',1],['goldSquads',4]]];
// The smallest mode of the same kind that has room for everyone.
export function fitMode(mode,size){
 if(mode==='duel'&&size>2)return 'pit';
 if(lateLadder.includes(mode))return size>3?'squads':lateLadder[Math.max(lateLadder.indexOf(mode),size-1)];
 if(ladder.includes(mode))return ladder[Math.max(ladder.indexOf(mode),size-1)];
 const family=families.find(f=>f.some(([id])=>id===mode));
 if(family)return family.slice(family.findIndex(([id])=>id===mode)).find(([,fits])=>fits>=size)?.[0]||family.at(-1)[0];
 return mode
}
const owner=id=>String(id).slice(0,-7);

// on: change(), joined(uid), left(uid), kicked(), over(), moved(leader), start(info), go()
export function partyLine({uid,name,allowed=()=>false,on={},save=()=>{},join=joinPark,grace=GRACE,now=Date.now}){
 let leader='',list=[],channel=null,turn=0,joined=false,roster=[],mode=null,went=false,entering=null,early=null,timer=0;
 const mine={ready:false,busy:false,kit:null},missing=new Map(),names=new Map();
 const leads=()=>leader===uid;
 const packets=()=>{
  // One account can briefly show twice while a page reloads; the newest one counts.
  const found=new Map();
  for(const p of roster)if(p.look?.party===leader&&p.id!==channel?.id&&owner(p.id)!==uid)found.set(owner(p.id),p);
  return found
 };
 function publish(){
  if(!channel)return;
  channel.update({name:String(name()||'Player').slice(0,40),look:{party:leader,ready:mine.ready,busy:mine.busy,kit:mine.kit,...(leads()?{members:list,mode}:{})}})
 }
 function keep(){save(leader&&joined&&list.length>1?{leader,members:list,mode}:null)}
 function changed(){publish();keep();on.change?.();check()}
 function drop(){turn++;clearInterval(timer);channel?.close();channel=null;roster=[];missing.clear()}
 function reset(){drop();leader='';list=[];joined=false;mode=null;mine.ready=false;entering?.(false);entering=null;keep();on.change?.()}
 function check(){
  if(!leads()||list.length<2)return went=false;
  const all=api.members.every(m=>m.here&&m.ready&&!m.busy);
  if(!all)went=false;else if(!went){went=true;on.go?.()}
 }
 // The next leader is whoever joined first and is still around.
 const heir=()=>{const here=packets();return list.find(id=>id!==leader&&(id===uid||here.has(id)))||''};
 function look(){
  if(!leader||!channel)return;
  const here=packets(),t=now();
  for(const [id,p] of here)names.set(id,p.name);
  for(const id of [...list,leader])if(id!==uid){if(here.has(id))missing.delete(id);else if(!missing.has(id))missing.set(id,t)}
  if(leads()){
   let news=false;
   for(const id of here.keys())if(!list.includes(id)&&list.length<SIZE&&allowed(id)){list=[...list,id];news=true;publish();on.joined?.(id)}
   for(const id of list)if(id!==uid&&t-(missing.get(id)??t)>grace){list=list.filter(x=>x!==id);missing.delete(id);news=true;on.left?.(id)}
   if(news){keep();publish()}
   on.change?.();check();return
  }
  const boss=here.get(leader)?.look;
  if(boss&&Array.isArray(boss.members)){
   const members=boss.members.filter(id=>typeof id==='string').slice(0,SIZE);
   if(members.includes(uid)){
    const before=list;list=members;mode=boss.mode;
    if(!joined){
     joined=true;entering?.(true);entering=null;
     if(early){const info=early;early=null;setTimeout(()=>on.start?.(info))}
    }
    else for(const id of members)if(id!==uid&&!before.includes(id))on.joined?.(id);
    keep()
   }else if(joined){reset();on.kicked?.();return}
  }else if(joined&&t-(missing.get(leader)??t)>grace)return follow(here.size?heir():'');
  on.change?.()
 }
 // Everyone moves to the new leader's room and keeps the same party.
 function follow(next,withOld){
  const members=[next,...list.filter(id=>id!==next&&(withOld||id!==leader))];
  if(!next||members.length<2){reset();on.over?.();return}
  mine.ready=false;on.moved?.(next);connect(next,members,true).catch(()=>{reset();on.over?.()})
 }
 async function connect(id,members,member){
  drop();early=null;const now_=++turn;
  leader=id;list=members;joined=member;went=false;
  const code=await roomFor('party:'+id);
  const line=await join({name:String(name()||'Player').slice(0,40),room:code,max:40,courtSizes:{},on:{
   world(w){if(now_!==turn)return;roster=w.players;look()},
   relay(from,m){if(now_===turn&&m?.t==='party')hear(owner(from),m)}
  }});
  if(now_!==turn){line.close();return}
  channel=line;timer=setInterval(look,1000);changed();look()
 }
 function hear(from,m){
  if(leads()){
   if(m.bye&&list.includes(from)){list=list.filter(id=>id!==from);missing.delete(from);changed();on.left?.(from)}
   return
  }
  if(from!==leader)return;
  // This can arrive a moment before the list that says you are in.
  if(!joined){if(m.start&&m.late)early=m.start;return}
  if(m.kick){reset();on.kicked?.()}
  else if(m.next&&list.includes(m.next))follow(m.next,!m.bye)
  else if(m.start&&(mine.ready||m.late)&&!mine.busy)on.start?.(m.start)
 }
 function tell(id,m){for(const p of roster)if(owner(p.id)===id&&p.id!==channel?.id)channel?.relay(p.id,{t:'party',...m})}
 const api={
  get leader(){return leader},get leads(){return leads()},get size(){return joined?list.length:1},get mode(){return mode},get ready(){return mine.ready},
  get open(){return !!leader},
  // You always come first, then everyone else in the order they joined.
  get members(){
   const here=packets();
   return (joined?list:[]).map(id=>id===uid?{uid:id,me:true,leader:id===leader,name:name(),here:true,...mine}:
    {uid:id,me:false,leader:id===leader,name:here.get(id)?.name||names.get(id)||'',here:here.has(id),ready:!!here.get(id)?.look.ready,busy:!!here.get(id)?.look.busy,kit:here.get(id)?.look.kit||null})
    .sort((a,b)=>b.me-a.me)
  },
  // Open your own party so invited friends can walk in.
  async host(startMode){if(leader)return;mode=startMode;await connect(uid,[uid],true);mode=startMode;changed()},
  // Resolves true once the leader has let you in.
  async enter(id,wait=12000){
   if(leader)api.leave();
   const inside=new Promise(ok=>entering=ok);
   try{await connect(id,[],false)}catch(error){reset();throw error}
   const stop=setTimeout(()=>{if(!joined&&leader===id)reset()},wait);
   const ok=await inside;clearTimeout(stop);return ok
  },
  // Back from a match or a reload, still in the same party.
  async restore(saved){
   if(leader||!saved?.leader||!Array.isArray(saved.members)||!saved.members.includes(uid)||saved.members.length<2)return false;
   mode=saved.mode||null;await connect(saved.leader,saved.members.slice(0,SIZE),true);return true
  },
  set(patch){Object.assign(mine,patch);if(patch.busy)mine.ready=false;if(leader)changed()},
  setMode(next){if(!leads())return;mode=next;changed()},
  kick(id){if(!leads()||id===uid||!list.includes(id))return;tell(id,{kick:true});list=list.filter(x=>x!==id);missing.delete(id);changed()},
  promote(id){
   if(!leads()||id===uid||!packets().has(id))return;
   for(const other of list)if(other!==uid)tell(other,{next:id});
   const members=[id,...list.filter(x=>x!==id)];mine.ready=false;on.moved?.(id);
   return connect(id,members,true).catch(()=>{reset();on.over?.()})
  },
  start(info,only){if(!leads())return;for(const id of only||list)if(id!==uid)tell(id,{start:info,late:!!only})},
  leave(){
   if(!leader)return;
   if(leads()){const next=heir();if(next)for(const id of list)if(id!==uid)tell(id,{next,bye:true})}
   else if(joined)tell(leader,{bye:true});
   reset()
  },
  // Closes the connection but remembers the party, for a page reload.
  pause(){keep();drop()}
 };
 return api
}
