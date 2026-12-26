import {joinPark} from '../src/hoops/net-fire.mjs';
import {roomFor} from './party.mjs?v=1';

// A zero keeps Royale out of the private Hoops code alphabet.
export async function publicRoom(mode,name,join=joinPark){
 const max=mode==='pit'?12:2;
 for(let i=0;i<12;i++){
   const code=(mode==='pit'?'RP0':'RD0')+String(i).padStart(2,'0');
   try{return await open(code,max,name,join)}
   catch(error){if(!error.message.includes(' is full'))throw error}
 }
 throw Error('All rooms are full. Try again soon.')
}

// A room only your party can find.
export async function partyRoom(seed,mode,name,join=joinPark){
 if(!seed)throw Error('The party leader has to start the match');
 const room=await open(await roomFor('match:'+seed,'1'),mode==='pit'?12:4,name,join);
 room.party=true;return room
}

async function open(code,max,name,join){
 const pieces=new Map(),positions=new Map(),listeners={};
 let roster={},channel,connected=true,closed=false,active=false;
 let resolveFirst,timer, generation=0;
 const first=new Promise(resolve=>resolveFirst=resolve);
 function piece(key,j,author){
   if(key==='reset'){
     const stamp=Number(j);
     if(!Number.isSafeInteger(stamp)||stamp<=generation)return;
     generation=stamp;pieces.clear();pieces.set('reset',j);
     if(author!==channel?.id)listeners.pieces?.({j,author},key);
     return;
   }
   if(!/^\d_-?\d+_\d+_-?\d+$/.test(key)||typeof j!=='string'||j.length>400)return;
   let data;
   try{data=JSON.parse(j)}catch{return}
   if(!data||key!==[data.type,data.x,Math.round(data.y/3.05),data.z].join('_'))return;
   if((data.generation||0)<generation)return;
   if(data.generation>generation)piece('reset',String(data.generation),author);
   if(data.removed)pieces.delete(key);else pieces.set(key,j);
   if(author!==channel?.id)listeners.pieces?.({j,author},key)
 }
 function move(id,p){
   if(typeof p.royale!=='string'||p.royale.length>450)return;
   const packet={j:p.royale,at:Date.now()};
   positions.set(id,packet);
   listeners.pos?.({[id]:packet})
 }
 const on={
   world({players}){
     const ids=players.map(p=>p.id);
     roster=Object.fromEntries(players.map(p=>[p.id,{name:p.name,spawn:p.spawn}]));
     for(const id of positions.keys())if(!roster[id])positions.delete(id);
     listeners.seats?.(roster);
     resolveFirst(ids);
   },
   move,
   status(text){
     connected=!text.includes('reconnecting');
     listeners.status?.(connected)
   },
   relay(from,m){
     if(!channel||closed||!m||from===channel.id)return;
     if(m.t==='royale-sync'&&active){
       const rows=[...pieces];
       for(let i=0;i<rows.length;i+=30)channel.relay(from,{t:'royale-state',rows:rows.slice(i,i+30)});
     }else if(m.t==='royale-state'&&Array.isArray(m.rows)){
       for(const row of m.rows.slice(0,30))if(Array.isArray(row)&&(row[0]==='reset'||!pieces.has(row[0])))piece(row[0],row[1],from);
     }else if(m.t==='royale-piece')piece(m.key,m.j,from);
     else if(m.t==='royale-event'&&m.event?.to===channel.id&&typeof m.key==='string')
       listeners.events?.({...m.event,from,at:Date.now()},m.key);
   }
 };
 channel=await join({name,room:code,max,courtSizes:{},on});
 function close(){
   if(closed)return;
   closed=true;channel.close();globalThis.window?.removeEventListener('pagehide',close)
 }
 const ids=await Promise.race([first,new Promise(resolve=>timer=setTimeout(()=>resolve(null),4000))]);
 clearTimeout(timer);
 if(!ids||!ids.includes(channel.id)){close();throw Error('Room did not respond. Try again.')}
 if(ids.length>max&&ids.slice().sort().indexOf(channel.id)>=max){close();throw Error('Room is full')}
 const occupied=new Set(Object.values(roster).map(p=>p.spawn));
 const unassigned=ids.filter(id=>!Number.isInteger(roster[id]?.spawn)).sort();
 const free=Array.from({length:max},(_,i)=>i).filter(i=>!occupied.has(i));
 const spawn=free[unassigned.indexOf(channel.id)]??0;
 channel.update({spawn});
 globalThis.window?.addEventListener('pagehide',close);
 const db={
   uid:channel.id,now:channel.now||Date.now,
   watch(path,cb){
     if(path.endsWith('/seats')){listeners.seats=cb;cb(roster)}
     else {listeners.pos=cb;cb(Object.fromEntries(positions))}
   },
   add(path,cb){
     if(path.endsWith('/events'))listeners.events=cb;
     else {
       listeners.pieces=cb;
       for(const [key,j] of pieces)cb({j},key);
       const source=Object.keys(roster).find(id=>id!==channel.id);
       active=true;
       if(source)channel.relay(source,{t:'royale-sync'});
     }
   },
   change(){}, // Hoops delivers both new and changed tiles through relay.
   async set(path,value){
     if(!value||closed)return;
     const [kind,key]=path.split('/').slice(-2);
     if(kind==='pos')channel.update({royale:value.j,at:value.at,spawn});
     if(kind==='pieces'){
       piece(key,value.j,channel.id);
       channel.shout({t:'royale-piece',key,j:value.j})
     }
     if(kind==='events')channel.relay(value.to,{t:'royale-event',key,event:value});
   }
 };
 return {db,path:code,session:code,slot:channel.id,spawn,close,public:true,
   status(fn){listeners.status=fn;fn(connected)}}
}
