import test from 'node:test';
import assert from 'node:assert/strict';
import {_useFirebase} from '../Public/src/hoops/net-fire.mjs';
import {publicRoom} from '../Public/stride/public-room.mjs';

const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
function database(){
 const rows=new Map(),listeners=new Set();
 const snap=(ref,val)=>({ref,key:ref.split('/').pop(),val:()=>val});
 function children(path){
   return [...rows].filter(([k])=>k.slice(0,k.lastIndexOf('/'))===path);
 }
 function read(path){
   if(rows.has(path))return rows.get(path);
   return Object.fromEntries(children(path).map(([k,v])=>[k.split('/').pop(),v]));
 }
 async function set(path,value){
   const prior=rows.get(path);
   if(value==null)rows.delete(path);else rows.set(path,value);
   const kind=value==null?'removed':prior?'changed':'added';
   for(const sub of listeners){
     if(sub.kind===kind&&sub.path===path.slice(0,path.lastIndexOf('/')))sub.fn(snap(path,value));
     if(sub.kind==='value'&&sub.path===path)sub.fn(snap(path,value))
   }
 }
 function watch(kind){
   return (path,fn)=>{
    const sub={path,kind,fn};listeners.add(sub);
    if(kind==='added')for(const [p,v] of children(path))fn(snap(p,v));
    if(kind==='value')fn(snap(path,path==='.info/connected'?true:rows.get(path)||null));
    return ()=>listeners.delete(sub)
   }
 }
 let seq=0;
 return {rows,fb:{ref:(_,p)=>p,get:async p=>snap(p,read(p)),set,remove:p=>set(p,null),
   update:(p,v)=>set(p,{...read(p),...v}),serverTimestamp:Date.now,query:p=>p,
   onDisconnect:()=>({remove:async()=>{},cancel:async()=>{}}),
   onValue:watch('value'),onChildAdded:watch('added'),onChildChanged:watch('changed'),onChildRemoved:watch('removed'),
   runTransaction:async(p,fn)=>{const v=fn(rows.get(p));if(v)await set(p,v)},
   push:(p,v)=>v?set(p+'/'+seq++,v):p+'/'+seq++,orderByChild:()=>{},startAt:()=>{}
 }}
}
test('Royale uses Hoops rooms for movement, late builds, events, overflow and disconnect',async t=>{
 const {fb,rows}=database(),players=[];
 async function join(uid,mode='duel'){
   _useFirebase({auth:{currentUser:{uid}},db:{},fb,now:Date.now});
   const room=await publicRoom(mode,uid);players.push(room);return room
 }
 t.after(()=>{for(const p of players)p.close()});
 const a=await join('alpha');
 a.db.add('room/pieces',()=>{});
 const piece=JSON.stringify({x:0,y:0,z:-4,type:0});
 await a.db.set('room/pieces/0_0_0_-4',{j:piece});
 await a.db.set('room/pos/a',{j:'one'});
 await wait(160);
 const b=await join('bravo');
 assert.equal(a.path,b.path);assert.notEqual(a.spawn,b.spawn);
 let seen,wall,hit;
 b.db.watch('room/pos',v=>seen=v[a.slot]?.j??seen);
 b.db.add('room/pieces',v=>wall=v.j);
 b.db.add('room/events',v=>hit=v);
 assert.equal(wall,piece);
 await a.db.set('room/pos/a',{j:'two'});await wait(140);assert.equal(seen,'two');
 await a.db.set('room/events/key',{to:b.slot,from:'wrong',amount:12});
 assert.equal(hit.from,a.slot);
 assert.notEqual((await join('charlie')).path,a.path);
 assert.notEqual((await join('delta','pit')).path,a.path);
 b.close();
 assert.equal(rows.has('novaHoops/rooms/'+a.path+'/here/'+b.slot),false);
 assert.equal((await join('echo')).path,a.path);
});

test('a duel reset discards old pieces for both players and for a late join',async t=>{
 const {fb}=database(),players=[];
 async function join(uid){
   _useFirebase({auth:{currentUser:{uid}},db:{},fb,now:Date.now});
   const room=await publicRoom('duel',uid);players.push(room);return room;
 }
 t.after(()=>players.forEach(p=>p.close()));
 const a=await join('host');a.db.add('room/pieces',()=>{});
 const b=await join('friend'),seen=[];
 b.db.add('room/pieces',(v,k)=>seen.push(k));
 const key='0_0_0_0',path='room/pieces/'+key;
 const wall={type:0,x:0,y:0,z:0};
 await a.db.set(path,{j:JSON.stringify(wall)});
 await a.db.set('room/pieces/reset',{j:'100'});
 await a.db.set(path,{j:JSON.stringify(wall)});
 assert.deepEqual(seen,[key,'reset']);
 b.close();
 const c=await join('next'),late=[];
 c.db.add('room/pieces',(v,k)=>late.push(k));
 assert.deepEqual(late,['reset']);
 await a.db.set(path,{j:JSON.stringify({...wall,generation:100})});
 assert.deepEqual(late,['reset',key]);
});

test('the first twelve Pit players share a room and the thirteenth gets another',async t=>{
 const {fb}=database(),players=[];
 t.after(()=>players.forEach(p=>p.close()));
 for(let i=0;i<13;i++){
   const uid='pit-player-'+i;
   _useFirebase({auth:{currentUser:{uid}},db:{},fb,now:Date.now});
   players.push(await publicRoom('pit',uid));
 }
 assert.equal(new Set(players.slice(0,12).map(p=>p.path)).size,1);
 assert.notEqual(players[12].path,players[0].path);
});