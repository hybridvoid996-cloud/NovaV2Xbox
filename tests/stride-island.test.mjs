import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {airborne,drift} from '../Public/stride/air.mjs';
import {isle,places,camp,bridges,climate,riverAt,LIMIT,SEA} from '../Public/stride/isle.mjs?v=2';
import * as R from '../Public/stride/rules.mjs?v=1';
import {herd,trail} from '../Public/stride/bots.mjs?v=1';
import {_useFirebase} from '../Public/src/hoops/net-fire.mjs?v=drop1';
import {dropRoom,joinable,localRoom,roomCode} from '../Public/stride/drop-room.mjs?v=1';

const world=isle(),wait=ms=>new Promise(ok=>setTimeout(ok,ms));
// The bots only need damage and fire rate from the weapon list.
const items=[[36,.19],[20,.1],[17,.08],[90,.9],[80,.8],[70,.4],[110,1.2],[100,1.5],[28,.17],[29,.36],[62,.43],[15,.07],[98,.95],[0,.9],[0,1.2],[0,.9],[118,.34],[58,.38],[19,.09],[92,.3],[35,.14],[124,.86],[14,.095],[58,.58],[24,.115],[80,.72],[56,.34],[110,.9],[29,.105]].map(([damage,delay])=>({damage,delay}));

test('every place is on dry land and has drums to open',()=>{
 assert.equal(places.length,15);
 for(const p of places){
  assert.ok(Math.hypot(p.x,p.z)<LIMIT,p.name);
  const near=world.chests.filter(c=>Math.hypot(c.x-p.x,c.z-p.z)<p.r*1.2);
  assert.ok(near.length>=4,p.name+' has '+near.length);
 }
 assert.ok(world.heightAt(camp.x,camp.z)>SEA);
 assert.ok(world.chests.length>150&&world.ammo.length>80);
});
test('chests and ammo boxes cover the whole island, and no Late Game drop is short of them',()=>{
 const near=(list,p,r)=>list.filter(c=>Math.hypot(c.x-p.x,c.z-p.z)<r).length;
 for(const p of places)for(let seed=1;seed<=20;seed++){
  const full=world.chests.filter(c=>R.chestThere(seed,c));
  assert.ok(near(full,p,122)>=9,p.name+' chests '+near(full,p,122));assert.ok(near(world.ammo,p,122)>=16,p.name+' ammo '+near(world.ammo,p,122));
 }
 let land=0,bare=0;const all=[...world.chests,...world.ammo];
 for(let x=-500;x<500;x+=20)for(let z=-500;z<500;z+=20){if(world.heightAt(x,z)<1.4||Math.hypot(x-camp.x,z-camp.z)<90)continue;land++;if(!near(all,{x,z},55))bare++}
 assert.ok(bare/land<.05,bare+' of '+land);
 // Two things to open never share a spot.
 all.forEach((c,i)=>all.forEach((d,j)=>{if(j>i)assert.ok(Math.hypot(c.x-d.x,c.z-d.z)>.6||Math.abs(c.y-d.y)>1,'overlap at '+[c.x,c.y,c.z].map(Math.round))}));
});
test('loot is reachable: nothing sits inside a wall and doors lead to drums',()=>{
 for(const c of [...world.chests,...world.ammo,...world.floorLoot]){
  const p={x:c.x,z:c.z};world.touch(p,c.y+.05,1,.46,.12);
  assert.ok(Math.hypot(p.x-c.x,p.z-c.z)<.75,'loot at '+[c.x,c.y,c.z].map(Math.round));
 }
 const indoor=world.chests.filter(c=>c.way);let reached=0;
 for(const c of indoor){const [x,z]=c.way[0];const r=trail(world,{x,z,y:world.heightAt(x,z)},c);if(r.found)reached++}
 assert.ok(reached/indoor.length>.95,reached+' of '+indoor.length);
});
test('every bridge crosses its river from dry bank to dry bank and can be walked',()=>{
 const w=isle();assert.equal(bridges.length,6);
 for(const b of bridges){
  const dx=b.along==='x'?1:0,dz=1-dx;
  // Both ends are land, the middle is over water, and the deck is level all the way.
  for(const i of [-30,30])assert.ok(w.heightAt(b.x+dx*i,b.z+dz*i)>SEA+1.5);
  for(let i=-26;i<=26;i++){const y=w.floorAt(b.x+dx*i,b.z+dz*i,9);assert.ok(y>2.9&&y<4.5,'deck at '+b.x+','+b.z+' step '+i+' is '+y)}
  assert.ok(w.heightAt(b.x,b.z)<SEA,'water under '+b.x+','+b.z);assert.ok(riverAt(b.x,b.z)<9);
 }
});
test('five climates cover their own places, and never mix snow with desert',()=>{
 const at=n=>{const p=places.find(p=>p.name===n);return climate(p.x,p.z)};
 assert.ok(at('Frostcrown')[0]>.8&&at('Glacier Works')[0]>.6);assert.ok(at('Dustbowl Junction')[1]>.6&&at('Sandglass Ruins')[1]>.8);assert.ok(at('Maple Hollow')[2]>.6);assert.ok(at('Mirewood')[3]>.6);assert.ok(Math.max(...at('Crown Central'))<.35);
 for(let x=-560;x<=560;x+=20)for(let z=-560;z<=560;z+=20){const c=climate(x,z);for(const v of c)assert.ok(v>=0&&v<=1);assert.ok(c[0]*c[1]<.05)}
});
test('loot, storm and route are the same on every screen and differ per match',()=>{
 for(let i=0;i<40;i++){
  const a=R.chestLoot(77,i);assert.deepEqual(a,R.chestLoot(77,i));
  assert.equal(a[0].kind,'gun');assert.equal(a[1].type,R.guns[a[0].index].ammo);assert.equal(a[2].kind,'supply');
 }
 assert.deepEqual(R.storm(5),R.storm(5));assert.notDeepEqual(R.route(5),R.route(6));
 for(let seed=1;seed<60;seed++){
  const rings=R.storm(seed);
  for(let i=1;i<rings.length;i++)assert.ok(Math.hypot(rings[i].x-rings[i-1].x,rings[i].z-rings[i-1].z)+rings[i].r<=rings[i-1].r+.01);
  const path=R.route(seed),at=R.shipAt(path,path.seconds*R.ship.last);
  assert.ok(Math.hypot(at.x,at.z)<LIMIT,'last jump is over the island');
 }
 const all=R.storm(9);let last=Infinity;
 for(let t=0;t<700;t+=5){const z=R.stormAt(all,t);assert.ok(z.r<=last+.001);last=z.r}
 assert.equal(last,0);
});
test('drums give wood, brick and metal, and each keeps its name',()=>{
 const seen=new Set();
 for(let i=0;i<60;i++)seen.add(R.matOf(R.chestLoot(5,i)[3]));
 assert.deepEqual([...seen].sort(),['brick','metal','wood']);
 for(const name in R.materials)assert.equal(R.matOf(R.mats(name,10)),name);
});
test('healing and shields',()=>{
 const [bandage,kit,cell,tank]=R.supplies;
 assert.deepEqual(R.use(bandage,70,0),{health:75,shield:0});assert.equal(R.use(bandage,75,0),null);
 assert.equal(R.use(kit,3,20).health,100);assert.equal(R.use(cell,100,40).shield,50);assert.equal(R.use(cell,100,50),null);assert.equal(R.use(tank,100,60).shield,100);
 assert.deepEqual(R.hurt(100,30,50),{health:80,shield:0});assert.deepEqual(R.hurt(100,30,50,true),{health:50,shield:30});
 assert.equal(R.falloff(3,31),0);assert.ok(R.falloff(3,4)>R.falloff(3,20));
});
test('duos and trios fill every team exactly and keep a party together',()=>{
 for(const [mode,size] of [['duos',2],['trios',3],['lateDuos',2],['lateTrios',3]]){
  assert.equal(R.teamSizes[mode],size);
  const teams=R.seats([{id:'a',party:'x'},{id:'m'},{id:'z',party:'x'}],size),count={};for(const t of Object.values(teams))count[t]=(count[t]||0)+1;
  assert.equal(teams.a,teams.z);assert.equal(teams.m===teams.a,size===3);assert.equal(Object.keys(teams).length,30);assert.deepEqual([...new Set(Object.values(count))],[size]);
  const r=localRoom(mode,'Me');assert.equal(r.state.size,size);
 }
 assert.equal(new Set(Object.keys(R.teamSizes).map(m=>roomCode(m,3))).size,7);
});
test('bots fill empty seats: solo mixes, squads keep friends together',()=>{
 const solo=R.seats([{id:'a'},{id:'b'}],1);
 assert.equal(Object.keys(solo).length,30);assert.equal(new Set(Object.values(solo)).size,30);
 const alone=R.seats([{id:'a'}],4),mates=Object.keys(alone).filter(id=>alone[id]===alone.a);
 assert.equal(mates.length,4);assert.ok(mates.slice(1).every(id=>id.startsWith('b')));
 const people=[{id:'p1',party:'x'},{id:'p2'},{id:'p3',party:'y'},{id:'p4',party:'x'},{id:'p5',party:'y'}],sq=R.seats(people,4);
 assert.equal(sq.p1,sq.p4);assert.equal(sq.p3,sq.p5);assert.notEqual(sq.p1,sq.p3);
 const size={};for(const t of Object.values(sq))size[t]=(size[t]||0)+1;assert.ok(Object.values(size).every(n=>n<=4));assert.equal(Object.keys(sq).length,30);
 assert.deepEqual(sq,R.seats([...people].reverse(),4));
});
function play(seed,size,late=false){
 const full=new Set(world.chests.filter(c=>R.chestThere(seed,c)).map(c=>c.i)),loose=new Map();
 for(const f of world.floorLoot){const item=R.floorItem(seed,f.i);if(item)loose.set('f'+f.i,{i:'f'+f.i,x:f.x,y:f.y,z:f.z,item})}
 const {path,rings}=late?R.lateDrop(seed):{path:R.route(seed),rings:R.storm(seed)},teams=R.seats([],size);let t=0,list=[],drums=0,out=0,armed=0;
 const hooks={everyone:()=>list,zone:()=>late?R.stormAt(rings,t,R.lateStages):R.stormAt(rings,t-path.seconds*.75),unopened:i=>full.has(i),open:i=>{full.delete(i);drums++},
  loose:(x,z,r)=>[...loose.values()].filter(i=>Math.abs(i.x-x)<r&&Math.abs(i.z-z)<r),grab:id=>{const it=loose.get(id);loose.delete(id);return it?.item},blocked:()=>null,smash(){},
  shoot(b,p,amount,hit){if(hit)flock.harm(p.id,amount,b.id)},wall(){},revived:m=>flock.raise(m.id),down(){},out(){out++}};
 const flock=herd(world,hooks,items);
 for(let i=0;i<30;i++)flock.add('b'+i,'b'+i,teams['b'+i],i);
 flock.start(seed,path,()=>undefined);let storm=0;
 for(t=0;t<620;t+=1/20){
  list=[...flock.bots.values()].filter(b=>!b.dead).map(b=>Object.assign(b,{sky:b.state==='ride'||b.state==='dive'}));
  flock.ride(t,R.shipAt(path,t));flock.update(1/20);
  if(Math.abs(t-(late?10:100))<.03)armed=list.filter(b=>b.gun>=0).length/list.length;
  if((storm+=1/20)>=1){storm=0;const z=hooks.zone();for(const b of list)if(t>path.seconds&&!b.sky&&!R.inside(z,b.x,b.z))flock.harm(b.id,z.harm,null,true);
   for(const b of list)if(b.down&&!list.some(q=>q.team===b.team&&q!==b&&!q.down&&!q.dead))flock.finish(b)}
  for(const b of flock.bots.values())assert.ok(Number.isFinite(b.x+b.y+b.z+b.yaw)&&b.y>-9,b.id);
  if(new Set(list.filter(b=>!b.dead).map(b=>b.team)).size<=1)break;
 }
 return {t,drums,out,armed};
}
test('a bots only match finds weapons and ends with one team',()=>{
 for(const [seed,size] of [[11,1],[13,2],[14,3],[12,4]]){
  const r=play(seed,size);
  assert.ok(r.t>150&&r.t<560,'lasted '+r.t);assert.ok(r.drums>25,'drums '+r.drums);
  // Bots roll real dice. Over 40 matches solo always reached 1; one unlucky squad can drag squads to about .8.
  assert.ok(r.armed>(size>1?.7:.9),'armed '+r.armed);assert.ok(r.out>=26);
 }
});

// --- shared rooms ---------------------------------------------------------------
function database(){
 const rows=new Map(),subs=new Set(),snap=(ref,val)=>({ref,key:ref.split('/').pop(),val:()=>val});
 const children=path=>[...rows].filter(([k])=>k.slice(0,k.lastIndexOf('/'))===path);
 const read=path=>{if(rows.has(path))return rows.get(path);const list=children(path);return list.length?Object.fromEntries(list.map(([k,v])=>[k.split('/').pop(),v])):null};
 async function set(path,value){
  const prior=rows.get(path);if(value==null)rows.delete(path);else rows.set(path,value);
  const kind=value==null?'removed':prior?'changed':'added';
  for(const s of [...subs]){if(s.kind===kind&&s.path===path.slice(0,path.lastIndexOf('/')))s.fn(snap(path,value));if(s.kind==='value'&&s.path===path)s.fn(snap(path,value??null))}
 }
 const watch=kind=>(path,fn)=>{const s={path,kind,fn};subs.add(s);if(kind==='added')for(const [p,v] of children(path))fn(snap(p,v));if(kind==='value')fn(snap(path,path==='.info/connected'?true:rows.get(path)??null));return()=>subs.delete(s)};
 let seq=0;
 return {rows,read,fb:{ref:(_,p)=>p,get:async p=>snap(p,read(p)),set,remove:p=>set(p,null),update:(p,v)=>set(p,{...read(p),...v}),serverTimestamp:Date.now,query:p=>p,onDisconnect:()=>({remove:async()=>{},cancel:async()=>{}}),
  onValue:watch('value'),onChildAdded:watch('added'),onChildChanged:watch('changed'),onChildRemoved:watch('removed'),runTransaction:async(p,fn)=>{const v=fn(rows.get(p));if(v)await set(p,v)},
  push:(p,v)=>v?set(p+'/'+seq++,v):p+'/'+seq++,orderByChild:()=>{},startAt:()=>{}}};
}
test('real players share a match, friends follow, hosts hand over and started matches are skipped',async t=>{
 const {fb,read}=database(),rooms=[];
 const join=async(uid,options,mode='squads')=>{_useFirebase({auth:{currentUser:{uid}},db:{},fb,now:Date.now});const r=await dropRoom(mode,uid,{look:async code=>read('novaHoops/rooms/'+code+'/here'),...options});rooms.push(r);return r};
 t.after(()=>{for(const r of rooms)r.close()});
 const a=await join('alpha',{party:'alpha'});
 assert.equal(a.host,true);assert.equal(a.state.size,4);assert.ok(joinable(a.state,Date.now()));
 const b=await join('bravo',{party:'alpha',follow:'alpha'}),c=await join('charlie');
 await wait(350);
 assert.equal(b.state.id,a.state.id);assert.equal(c.state.id,a.state.id);assert.equal(a.players().length,3);
 const teams=R.seats(a.players(),4);assert.equal(teams[a.id],teams[b.id]);
 const got=[];b.on.message=(m,from)=>got.push([m.k||m.t,from]);let moved;b.on.move=(id,p)=>moved=[id,p[0]];
 a.shout({k:'chest',i:4});a.send(b.id,{k:'hurt',amount:9});a.stream(b.id,{b:[[0]]});a.update([12.5]);
 await wait(250);
 assert.deepEqual(got.map(g=>g[0]).sort(),['chest','hurt','p']);assert.ok(got.every(g=>g[1]===a.id));assert.deepEqual(moved,[a.id,12.5]);
 // Once the Skyliner is gone the next player gets a fresh island.
 a.setState({...a.state,teams});await wait(200);
 const late=await join('delta');assert.notEqual(late.state.id,a.state.id);
 // The host leaves mid match: somebody else takes over with the same match.
 a.close();const until=Date.now()+4000;while(!b.host&&!c.host&&Date.now()<until)await wait(50);
 const next=b.host?b:c;assert.ok(next.host);assert.equal(next.state.id,teams?a.state.id:0);assert.deepEqual(next.state.teams,teams);
});
test('without a connection the match still starts, with bots',()=>{
 const r=localRoom('solo','Me');assert.equal(r.host,true);assert.equal(r.players().length,1);const start=r.state.start;r.shift(500);assert.equal(r.state.start,start+500);
});
test('cars and street lamps never block a drum or a doorway',()=>{
 assert.ok(world.cars.length>25&&world.lamps.length>30);
 for(const c of world.cars)for(const l of [...world.chests,...world.ammo])assert.ok(Math.hypot(c.x-l.x,c.z-l.z)>1.6||Math.abs(c.y-l.y)>2);
 for(const h of world.homes)for(const s of h.spans.filter(s=>s.kind==='door')){const x=s.along?s.at+2:s.line+s.out,z=s.along?s.line+s.out:s.at+2;assert.equal(world.around(x,z,.4).filter(q=>q.hidden&&q.y0<s.y+2).length,0)}
});
test('every screen deals the same outfits to the bots',()=>{
 const list=[...'abcdefgh'];assert.deepEqual(R.shuffle(9,list),R.shuffle(9,list));assert.notDeepEqual(R.shuffle(9,list),R.shuffle(10,list));assert.deepEqual([...R.shuffle(9,list)].sort(),list);
});
test('everything on the island can be broken, and takes what it held up with it',()=>{
 const w=isle(),free=w.solids.filter(s=>!w.units[s.u]||w.units[s.u].hp===Infinity);
 assert.ok(free.length<w.solids.length*.03,free.length+' solids cannot be broken');
 for(const tag of ['tree','rock'])assert.ok(w.units.some(u=>u.solids[0]?.tag===tag&&u.hp<Infinity),tag);
 for(const stuff of ['wood','brick','metal'])assert.ok(w.units.some(u=>u.stuff===stuff&&u.hp<Infinity),stuff);
 const tree=w.units.find(u=>u.solids[0]?.tag==='tree'),s=tree.solids[0],x=(s.x0+s.x1)/2,z=(s.z0+s.z1)/2;
 const spin={x,z};w.touch(spin,s.y0+.1,1.4,.3,.1);assert.ok(Math.hypot(spin.x-x,spin.z-z)>.1);
 w.fell(tree.id);const open={x,z};w.touch(open,s.y0+.1,1.4,.3,.1);assert.ok(Math.hypot(open.x-x,open.z-z)<.01);
 // Break every ground floor wall: the rest of the house must follow.
 const h=w.homes.find(q=>q.floors===2),todo=h.walls[0].map(u=>u);let n=0;
 while(todo.length){const id=todo.pop();if(w.units[id].gone)continue;n++;todo.push(...w.fell(id))}
 const cx=(h.x0+h.x1)/2,cz=(h.z0+h.z1)/2;assert.ok(n>h.walls[0].length);assert.ok(w.floorAt(cx,cz,h.base+12)<h.base+1.5);
});
test('falling stays smooth: the glider opens, tips and folds without a bad number',()=>{
 const s=airborne();
 for(let i=0;i<400;i++){drift(s,1/60,{glide:i>200,steep:i<200?1:0,push:Math.sin(i/9),lean:Math.cos(i/7)});for(const v of Object.values(s))if(typeof v==='number')assert.ok(Number.isFinite(v)&&Math.abs(v)<40)}
 assert.ok(s.open>.95);for(let i=0;i<90;i++)drift(s,1/60,{glide:false});assert.ok(s.open<.6);
});
test('the chest model has the lid the opening animation turns',()=>{
 const b=readFileSync(new URL('../Public/stride/chest.glb',import.meta.url)),j=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
 assert.deepEqual(['base','lid'].filter(n=>!j.nodes.some(q=>q.name===n)),[]);
});

import {course,bay,zoneSeats,zoneStorm,stormSeconds,roundResult} from '../Public/stride/zone.mjs';
test('Zone Wars seats ten, starts in clear bays and shrinks to zero',()=>{
 const field=isle(true);
 assert.equal(course.end-course.start,248);
 assert.equal(course.halfWidth*2,84);
 assert.equal(field.solids.filter(s=>s.tag==="arch").length,4);
 assert.ok(field.solids.some(s=>s.tag==="cover"&&s.z0>130));
 assert.ok(zoneStorm(81,stormSeconds).z>140);
 for(let n=1;n<=11;n++){
  const seats=zoneSeats(Array.from({length:n},(_,i)=>({id:'u'+i})));
  assert.equal(Object.keys(seats).length,10);
  assert.equal(Object.keys(seats).filter(k=>k.startsWith('b')).length,Math.max(0,10-n));
 }
 for(let i=0;i<10;i++){
  const p=bay(i),f=field.touch({...p},p.y);
  assert.ok(Math.abs(f.ground-p.y)<.01);
  assert.equal(p.upper,i%2);
  assert.notEqual(p.y,bay(i,2).y);
  assert.ok(R.inside(zoneStorm(81,0),p.x,p.z));
  const gate=field.solids.find(s=>s.tag==="gate"&&s.y0===p.y&&s.x0<p.x&&s.x1>p.x);
  assert.ok(!field.clear(p.x,p.y+1,p.z,p.x,p.y+1,-66));
  gate.open=true;
  assert.ok(field.clear(p.x,p.y+1,p.z,p.x,p.y+1,-66));
 }
 for(let i=1;i<=stormSeconds+20;i++){
  const a=zoneStorm(81,i-1),b=zoneStorm(81,i);
  assert.ok(b.r<=a.r && b.harm>=a.harm);
  assert.ok(Math.hypot(b.x-a.x,b.z-a.z)+a.r-b.r<5);
 }
 // A calm start, then slow enough to outrun at a jog.
 assert.ok(!zoneStorm(81,9).closing&&zoneStorm(81,11).closing);
 assert.ok(zoneStorm(81,60).harm<=2);
 assert.ok(zoneStorm(81,stormSeconds-1).r>0);
 assert.equal(zoneStorm(81,stormSeconds).r,0);
 assert.ok(field.heightAt(0,-70)-field.heightAt(0,70)>20);
 let state={};
 for(let i=1;i<=3;i++){state=roundResult(state,"test",20);assert.equal(state.scores.test,i);assert.equal(state.setWon,i===3)}
});
test('public Zone Wars rolls over after ten and never fills a friend room',async t=>{
 const {fb}=database(),rooms=[];
 t.after(()=>rooms.forEach(r=>r.close()));
 async function join(uid,key){
   _useFirebase({auth:{currentUser:{uid}},db:{},fb,now:Date.now});
   const r=await dropRoom(key?'zonePrivate':'zone',uid,key?{privateKey:key,party:'host'}:{});
   rooms.push(r);return r;
 }
 const host=await join('host','session1'),guest=await join('guest','session1');
 assert.equal(host.state.id,guest.state.id);
 const first=await join('player0');
 for(let i=1;i<10;i++)assert.equal((await join('player'+i)).state.id,first.state.id);
 const extra=await join('extra');
 await wait(300);
 assert.notEqual(first.state.id,extra.state.id);
 assert.equal(host.players().length,2);
 assert.equal(first.players().length,10);
 assert.equal(extra.players().length,1);
 assert.equal(Object.keys(zoneSeats(host.players())).filter(id=>id.startsWith('b')).length,8);
});

test('Late Game Arena has a low synchronized route, playable rings and seeded equipment',()=>{
 const names=new Set(),kits=new Set();
 for(let seed=1;seed<=100;seed++){
  const {path,rings}=R.lateDrop(seed);
  names.add(path.poi.name);
  assert.deepEqual({path,rings},R.lateDrop(seed));
  const p=R.shipAt(path,path.seconds/2);
  assert.ok(Math.hypot(p.x-path.poi.x,p.z-path.poi.z)<.01 && p.y<145);
  const kit=R.lateGuns(seed,'p1');
  kits.add(kit.join());
  assert.equal(new Set(kit).size,3);
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    assert.ok(Math.hypot(a.x-b.x,a.z-b.z)+b.r<a.r);
  }
  assert.equal(R.stormAt(rings,129,R.lateStages).r,0);
 }
 assert.ok(names.size>=9 && kits.size>=8);
 assert.equal(localRoom('lateSolo','me').state.size,1);
});
test('Late Game Arena rewards crossed placements without free starting points',()=>{
 assert.equal(R.placement(30,30),0);
 assert.equal(R.placement(30,24),15);
 assert.equal(R.placement(15,10),15);
 assert.equal(R.placement(10,6),0);
 assert.equal(R.placement(5,1),85);
 assert.equal(R.placement(2,1),50);
});

test('Late Game bot matches start equipped and reach a last team',()=>{
 for(const size of [1,2,3]){
   const r=play(77+size,size,true);
   assert.equal(r.armed,1);
   assert.ok(r.out>=30-size&&r.t<160);
 }
});
