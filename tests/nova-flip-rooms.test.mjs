// Nova Flip: bet matching, refunds, 6-seat rooms, resume after leaving, host hand-off, chat and
// automatic payouts. Rooms run against the same in-memory database fakes as nova-flip-online.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {nova} from '../Public/src/novaflip/nova.mjs?v=11';
import {Room} from '../Public/src/novaflip/online.mjs';
import {novaFlipAction,wagerFloor,shortStakes,lockWagers} from '../server/nova-flip.mjs';

function fakeDb(){
 let tree={};const subs=new Set();
 const parts=p=>p.split('/').filter(Boolean);
 const getAt=p=>parts(p).reduce((n,k)=>n==null?n:n[k],tree);
 const clone=v=>v===undefined?null:JSON.parse(JSON.stringify(v));
 const setAt=(p,v)=>{const ks=parts(p);if(!ks.length){tree=v??{};return}let n=tree;for(const k of ks.slice(0,-1)){if(typeof n[k]!=='object'||n[k]===null)n[k]={};n=n[k]}if(v===null||v===undefined)delete n[ks.at(-1)];else n[ks.at(-1)]=clone(v)};
 const notify=()=>queueMicrotask(()=>{for(const s of subs)s.fire()});
 const snap=p=>{const v=clone(getAt(p));return {val:()=>v,exists:()=>v!==null}};
 const fb={
  ref:(_db,path)=>({path}),
  get:async r=>snap(r.path),
  set:async(r,v)=>{setAt(r.path,v);notify()},
  remove:async r=>{setAt(r.path,null);notify()},
  update:async(r,patch)=>{for(const [k,v]of Object.entries(patch))setAt(r.path+'/'+k,v);notify()},
  runTransaction:async(r,fn)=>{const next=fn(clone(getAt(r.path)));if(next===undefined)return {committed:false,snapshot:snap(r.path)};setAt(r.path,next);notify();return {committed:true,snapshot:snap(r.path)}},
  onValue:(r,cb)=>{let last;const s={fire(){const v=JSON.stringify(getAt(r.path)??null);if(v!==last){last=v;cb(snap(r.path))}}};subs.add(s);queueMicrotask(()=>s.fire());return ()=>subs.delete(s)},
  onDisconnect:()=>({set:async()=>{},remove:async()=>{},cancel:()=>{}}),
  serverTimestamp:()=>Date.now()
 };
 const admin={ref:(p='')=>({
  get:async()=>snap(p),set:async v=>{setAt(p,v);notify()},
  update:async patch=>{for(const [k,v]of Object.entries(patch))setAt((p?p+'/':'')+k,v);notify()},
  transaction:async fn=>{const next=fn(clone(getAt(p)));if(next===undefined)return {committed:false,snapshot:snap(p)};setAt(p,next);notify();return {committed:true,snapshot:snap(p)}}})};
 return {fb,admin,tree:()=>tree};
}
const initial=()=>({xp:0,coins:0});
const tick=(ms=20)=>new Promise(r=>setTimeout(r,ms));
const as=(uid,name)=>{nova.user={uid};nova.signedIn=true;nova.profile={name}};
function setup(){const {fb,admin,tree}=fakeDb();Object.assign(nova,{fb,db:{}});const clock={now:1_800_000_000_000};
 nova.serverCall=(action,b)=>novaFlipAction({db:admin,uid:nova.user.uid,account:{name:nova.profile.name},b,now:clock.now,initial});
 return {admin,tree,clock}}
// Give `uid` a single winning card and make it their turn on the server table.
function rigWin(tree,code,uid){const t=tree().novaServer.flipTables[code],st=JSON.parse(t.state),k=st.players.findIndex(p=>p.id===uid);
 const top=st.discard.at(-1);Object.assign(st,{turn:k,drawn:null,pending:null,color:top.c==='w'?'r':top.c});st.players[k].hand=[{id:'win',c:st.color,v:'5'}];t.state=JSON.stringify(st)}

test('bets must match: at least half the biggest bet, never under 5,000',async()=>{
 assert.equal(wagerFloor({},'a'),5000);
 assert.equal(wagerFloor({h:{amount:100000}},'a'),50000);
 assert.equal(wagerFloor({h:{amount:6000}},'a'),5000,'never under 5,000');
 assert.equal(wagerFloor({a:{amount:100000}},'a'),5000,'your own bet does not raise your floor');
 const {tree,clock}=setup();
 tree().novaControl={progress:{h:{coins:200000},a:{coins:200000},b:{coins:200000}}};
 as('h','H');const host=await Room.create({visibility:'private',settings:{wagers:true}});
 as('a','A');const a=await Room.join(host.code);as('b','B');const b=await Room.join(host.code);await tick();
 as('h','H');await host.call('wager',{amount:100000});
 as('a','A');await assert.rejects(()=>a.call('wager',{amount:40000}),/at least 50,000/);
 await a.call('wager',{amount:50000});
 const room=tree().novaFlip.rooms[host.code];
 assert.deepEqual(shortStakes(room,tree().novaControl.flipWagers[host.code]).map(p=>[p.id,p.floor]),[['b',50000]]);
 as('h','H');await assert.rejects(()=>host.start(),/Waiting for B \(at least 50,000\)/);
 as('b','B');await b.call('wager',{amount:50000});
 as('h','H');await host.start();await tick(30);assert.equal(tree().novaFlip.rooms[host.code].status,'playing');
 host.dispose();a.dispose();b.dispose();void clock;
});

test('a player who leaves the lobby with a bet gets it back',async()=>{
 const {tree}=setup();tree().novaControl={progress:{a:{coins:20000}}};
 as('h','H');const host=await Room.create({visibility:'private',settings:{wagers:true}});
 as('a','A');const a=await Room.join(host.code);await tick();
 await a.call('wager',{amount:8000});assert.equal(tree().novaControl.progress.a.coins,12000);
 await a.leave();await tick(30);
 assert.equal(tree().novaControl.progress.a.coins,20000,'leaving refunded the bet');
 host.dispose();
});

test('a game that stops moving (crash) refunds every locked bet',async()=>{
 const {admin,tree,clock}=setup();tree().novaControl={progress:{h:{coins:10000},a:{coins:10000}}};
 tree().novaFlip={rooms:{ABCDE:{host:'h',status:'lobby',settings:{wagers:true},players:{h:{name:'H'},a:{name:'A'}}}}};
 const call=(uid,b,now=clock.now)=>novaFlipAction({db:admin,uid,account:{name:uid},b,now,initial});
 await call('h',{op:'wager',room:'ABCDE',amount:5000});await call('a',{op:'wager',room:'ABCDE',amount:5000});
 const gameId='11111111-2222-3333-4444-555555555555';
 Object.assign(tree().novaFlip.rooms.ABCDE,{status:'playing',gameId});tree().novaServer={flipTables:{ABCDE:{gameId,result:null,lastAt:clock.now}}};
 await lockWagers(admin,'ABCDE',gameId,tree().novaFlip.rooms.ABCDE,clock.now,initial);
 assert.equal((await call('a',{op:'wagerSettle',room:'ABCDE'},clock.now+60000)).pot,0,'a game still moving is left alone');
 const s=await call('a',{op:'wagerSettle',room:'ABCDE'},clock.now+11*60000);assert.equal(s.refunded,true);
 assert.equal(tree().novaControl.progress.h.coins,10000);assert.equal(tree().novaControl.progress.a.coins,10000);
});

test('when the server ends a game it pays the pot right away',async()=>{
 const {tree,clock}=setup();tree().novaControl={progress:{h:{coins:20000},g:{coins:20000}}};
 as('h','H');const host=await Room.create({visibility:'private',settings:{turnTimer:0,wagers:true}});
 as('g','G');const guest=await Room.join(host.code);await tick();
 as('h','H');await host.call('wager',{amount:10000});as('g','G');await guest.call('wager',{amount:6000});
 as('h','H');await host.start();await tick(50);
 rigWin(tree,host.code,'h');clock.now+=60000;await host.game.act({type:'play',cardId:'win'});await tick(50);
 assert.equal(tree().novaControl.progress.h.coins,26000,'host took the 16,000 pot without anyone asking');
 assert.equal(tree().novaControl.progress.g.coins,14000);
 host.dispose();guest.dispose();
});

test('rooms can open up to 6 seats',async()=>{
 const {tree}=setup();
 as('h','H');const host=await Room.create({visibility:'private',settings:{maxPlayers:6,turnTimer:0}});
 const others=[];for(const u of ['a','b','c','d','e']){as(u,u);others.push(await Room.join(host.code))}
 as('z','z');await assert.rejects(()=>Room.join(host.code),/full/);
 as('h','H');await tick();await host.start();await tick(50);
 assert.equal(JSON.parse(tree().novaServer.flipTables[host.code].state).players.length,6);
 host.dispose();others.forEach(o=>o.dispose());
});

test('leaving mid-game hands the seat to a bot, and resume gives it back',async()=>{
 const {tree,clock}=setup();
 as('h','H');const host=await Room.create({visibility:'private',settings:{turnTimer:0}});await tick();
 as('g','G');const guest=await Room.join(host.code);await tick();
 as('h','H');await host.start();await tick(50);
 const code=host.code;
 as('g','G');await guest.leave();await tick();
 clock.now+=2000;as('h','H');await host.call('tableTick');await tick(50);
 let seat=JSON.parse(tree().novaServer.flipTables[code].state).players.find(p=>p.id==='g');
 assert.equal(seat.bot,true);assert.match(seat.name,/\(bot\)/);
 as('g','G');const back=await Room.resume(code);await tick(50);
 seat=JSON.parse(tree().novaServer.flipTables[code].state).players.find(p=>p.id==='g');
 assert.equal(seat.bot,false);assert.equal(seat.name,'G');
 assert.ok(tree().novaFlip.rooms[code].players.g,'back in the room');
 assert.ok(back.game,'the client shows the game again');
 const t=tree().novaServer.flipTables[code];t.result={gameId:t.gameId,winner:'h'};
 await assert.rejects(()=>Room.resume(code),/already ended/);
 host.dispose();back.dispose();
});

test('the host leaving mid-game does not close the room, and the host role passes on when it ends',async()=>{
 const {tree,clock}=setup();
 as('h','H');const host=await Room.create({visibility:'private',settings:{turnTimer:0}});await tick();
 as('g','G');const guest=await Room.join(host.code);await tick();
 as('h','H');await host.start();await tick(50);
 const code=host.code;await host.leave();await tick();
 assert.equal(tree().novaFlip.rooms[code].status,'playing','the game keeps going');
 rigWin(tree,code,'g');as('g','G');clock.now+=60000;await guest.game.act({type:'play',cardId:'win'});await tick(50);
 assert.equal(tree().novaFlip.rooms[code].host,'g');assert.equal(tree().novaFlip.rooms[code].status,'lobby');
 guest.dispose();
});

test('chat: members can talk, strangers cannot, and old messages are trimmed',async()=>{
 const {admin,tree,clock}=setup();
 as('h','H');const host=await Room.create({visibility:'private'});await tick();
 as('g','G');const guest=await Room.join(host.code);await tick();
 const seen=[];host.on(e=>{if(e.type==='chat')seen.push(host.chat.at(-1)?.text)});
 await guest.sendChat('  yes   sir  ');await tick();
 assert.equal(host.chat.at(-1).text,'yes sir','spaces tidied, letters kept');assert.equal(host.chat.at(-1).name,'G');assert.deepEqual(seen,['yes sir']);
 await assert.rejects(()=>guest.sendChat('again'),/Slow down/);
 await assert.rejects(()=>novaFlipAction({db:admin,uid:'x',account:{name:'X'},b:{op:'chat',room:host.code,text:'hi'},now:clock.now,initial}),/Join the room/);
 for(let i=0;i<45;i++){clock.now+=1000;await guest.sendChat('m'+i)}
 assert.equal(Object.keys(tree().novaFlip.rooms[host.code].chat).length,40);
 host.dispose();guest.dispose();
});

test.after(()=>{delete nova.serverCall});
