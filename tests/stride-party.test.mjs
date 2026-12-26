import {describe,test} from 'node:test';
import assert from 'node:assert/strict';
import {_useFirebase} from '../Public/src/hoops/net-fire.mjs?v=drop1';
import {partyLine,fitMode,roomFor,SIZE} from '../Public/stride/party.mjs';

const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
async function until(fn,ms=6000){const end=Date.now()+ms;while(Date.now()<end){if(fn())return;await wait(25)}assert.ok(fn(),'timed out: '+fn)}
function database(){
 const rows=new Map(),subs=new Set(),snap=(ref,val)=>({ref,key:ref.split('/').pop(),val:()=>val}),up=p=>p.slice(0,p.lastIndexOf('/'));
 const kids=path=>[...rows].filter(([k])=>up(k)===path);
 const read=path=>rows.has(path)?rows.get(path):Object.fromEntries(kids(path).map(([k,v])=>[k.split('/').pop(),v]));
 async function set(path,value){
  const had=rows.has(path);if(value==null)rows.delete(path);else rows.set(path,value);
  const kind=value==null?'removed':had?'changed':'added';
  for(const s of [...subs])if(s.kind===kind&&s.path===up(path)||s.kind==='value'&&s.path===path)s.fn(snap(path,value))
 }
 const watch=kind=>(path,fn)=>{const s={path,kind,fn};subs.add(s);if(kind==='added')for(const [p,v] of kids(path))fn(snap(p,v));if(kind==='value')fn(snap(path,path==='.info/connected'?true:rows.get(path)||null));return()=>subs.delete(s)};
 let seq=0;
 return {rows,fb:{ref:(_,p)=>p,get:async p=>snap(p,read(p)),set,remove:p=>set(p,null),update:(p,v)=>set(p,{...read(p),...v}),serverTimestamp:Date.now,query:p=>p,
  onDisconnect:()=>({remove:async()=>{},cancel:async()=>{}}),onValue:watch('value'),onChildAdded:watch('added'),onChildChanged:watch('changed'),onChildRemoved:watch('removed'),
  runTransaction:async(p,fn)=>{const v=fn(rows.get(p));if(v)await set(p,v)},push:(p,v)=>v?set(p+'/'+seq++,v):p+'/'+seq++,orderByChild(){},startAt(){}}}
}
function world(t){
 const {fb}=database(),all=[];
 t.after(()=>all.forEach(p=>p.pause()));
 return (uid,{allow=[],saved,grace=2500}={})=>{
  const log=[],box={saved};
  // Joining reads who is signed in, so each player sets that right before.
  const {joinPark}=net,join=o=>{_useFirebase({auth:{currentUser:{uid}},db:{},fb,now:Date.now});return joinPark(o)};
  const p=partyLine({uid,name:()=>uid,join,grace,allowed:id=>allow.includes(id),save:v=>box.saved=v,
   on:Object.fromEntries(['joined','left','kicked','over','moved','start','go'].map(k=>[k,v=>log.push(v===undefined?k:k+':'+(typeof v==='string'?v:v.at))]))});
  all.push(p);return Object.assign(p,{log,box})
 }
}
const net=await import('../Public/src/hoops/net-fire.mjs?v=drop1');

describe('parties',{concurrency:true},()=>{
test('friends join the leader, ready up, and the match starts once everyone is ready',async t=>{
 const make=world(t),ann=make('ann',{allow:['bob','cat']}),bob=make('bob'),cat=make('cat');
 await ann.host({mode:'pit',drop:'trios'});
 assert.equal(await bob.enter('ann'),true);assert.equal(await cat.enter('ann'),true);
 await until(()=>bob.size===3&&cat.size===3);
 assert.deepEqual(bob.members.map(m=>[m.uid,m.leader,!!m.me]),[['bob',false,true],['ann',true,false],['cat',false,false]]);
 assert.equal(bob.mode.drop,'trios');
 bob.set({ready:true,kit:{skin:'jax'}});ann.set({ready:true});
 await until(()=>cat.members.filter(m=>m.ready).length===2);
 assert.equal(cat.members.find(m=>m.uid==='bob').kit.skin,'jax');
 assert.ok(!ann.log.includes('go'),'nobody waits for cat');
 cat.set({ready:true});await until(()=>ann.log.includes('go'));
 assert.equal(ann.log.filter(x=>x==='go').length,1);
 ann.start({at:'now',seed:'s'});await until(()=>bob.log.includes('start:now')&&cat.log.includes('start:now'));
 ann.set({busy:true});assert.equal(ann.ready,false);
});
test('a friend who joins during a match is waved straight in',async t=>{
 const make=world(t),ann=make('ann',{allow:['bob']}),bob=make('bob'),join=ann.log.push;
 ann.log.push=(...x)=>{if(x[0]==='joined:bob')ann.start({at:'late'},['bob']);return join.apply(ann.log,x)};
 await ann.host({mode:'grass'});ann.set({busy:true});
 assert.equal(await bob.enter('ann'),true);await until(()=>bob.log.includes('start:late'));
});
test('a kicked player is out at once, cannot walk back in, and others stay',async t=>{
 const make=world(t),allow=['bob','cat'],ann=make('ann',{allow}),bob=make('bob'),cat=make('cat');
 await ann.host({mode:'grass'});await bob.enter('ann');await cat.enter('ann');allow.length=0;
 bob.kick('cat');bob.promote('cat');assert.equal(ann.size,3,'only the leader can kick');
 ann.kick('bob');await until(()=>bob.log.includes('kicked'));
 assert.equal(bob.size,1);assert.equal(bob.box.saved,null);await until(()=>cat.size===2);assert.equal(ann.size,2);
 assert.equal(await bob.enter('ann',900),false);assert.equal(ann.size,2);
 assert.ok(!cat.log.includes('kicked'));
});
test('a stranger is never let in and a party stops at four',async t=>{
 const make=world(t),ann=make('ann',{allow:['b','c','d','e']});await ann.host({mode:'grass'});
 assert.equal(await make('zed').enter('ann',900),false);
 for(const id of ['b','c','d'])assert.equal(await make(id).enter('ann'),true);
 assert.equal(await make('e').enter('ann',900),false);assert.equal(ann.size,SIZE);
});
test('leading passes on when the leader hands it over, leaves, or disappears',async t=>{
 const make=world(t),ann=make('ann',{allow:['bob','cat']}),bob=make('bob'),cat=make('cat');
 await ann.host({mode:'grass'});await bob.enter('ann');await cat.enter('ann');await until(()=>cat.size===3&&bob.size===3);
 await ann.promote('bob');await until(()=>[ann,bob,cat].every(p=>p.leader==='bob'&&p.size===3&&p.members.every(m=>m.here)));
 assert.equal(bob.leads,true);assert.equal(ann.leads,false);
 bob.leave();await until(()=>[ann,cat].every(p=>p.leader==='cat'||p.leader==='ann'));
 await until(()=>ann.leader===cat.leader&&ann.size===2&&cat.size===2&&ann.members.every(m=>m.here));
 const [boss,other]=ann.leads?[ann,cat]:[cat,ann];
 boss.pause();await until(()=>other.log.includes('over'),9000);assert.equal(other.size,1);
});
test('a party survives a page reload, and someone who never returns is dropped',async t=>{
 const make=world(t),ann=make('ann',{allow:['bob'],grace:2500}),bob=make('bob',{grace:2500});
 await ann.host({mode:'grass'});await bob.enter('ann');await until(()=>bob.size===2);
 const saved=ann.box.saved;assert.deepEqual(saved,{leader:'ann',members:['ann','bob'],mode:{mode:'grass'}});
 ann.pause();await until(()=>!bob.members.find(m=>m.uid==='ann').here);
 const again=make('ann',{grace:2500});assert.equal(await again.restore(saved),true);
 await until(()=>again.members.length===2&&again.members.every(m=>m.here)&&bob.members.every(m=>m.here));assert.equal(again.mode.mode,'grass');
 assert.ok(!bob.log.some(x=>/over|kicked|moved/.test(x)));
 bob.pause();await until(()=>again.log.includes('left:bob'),9000);assert.equal(again.size,1);
});
});
test('modes grow to fit the party and room names stay inside the server rules',async()=>{
 assert.equal(fitMode('solo',2),'duos');assert.equal(fitMode('duos',4),'squads');assert.equal(fitMode('squads',2),'squads');
 assert.equal(fitMode('lateSolo',3),'lateTrios');assert.equal(fitMode('lateDuos',4),'squads');assert.equal(fitMode('duel',2),'duel');assert.equal(fitMode('duel',3),'pit');assert.equal(fitMode('zone',4),'zone');
 const seen=new Set();for(let i=0;i<400;i++){const c=await roomFor('party:'+i);assert.match(c,/^0[A-Z0-9]{4}$/);seen.add(c)}assert.ok(seen.size>397);
});
