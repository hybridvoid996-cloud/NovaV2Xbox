import {describe,test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {isle,SEA} from '../Public/stride/isle.mjs?v=147';
import * as R from '../Public/stride/rules.mjs?v=151';
import * as M from '../Public/stride/modes.mjs?v=1';
import {herd} from '../Public/stride/bots.mjs?v=151';
import {fitMode} from '../Public/stride/party.mjs?v=2';

const world=isle(),items=Array.from({length:40},()=>({damage:30,delay:.2})),ids=Object.keys(M.twists);
// A small match with only bots. everything it needs, nothing drawn.
function match(mode,extra={}){
 const twist=M.twistOf(mode),{rings,path,stages}=M.planOf(twist,7),zone=()=>R.stormAt(rings,0,stages),outs=[],hits=[];let list=[];
 const hooks={everyone:()=>list,zone,lava:()=>-Infinity,loot:()=>[],spot:()=>({x:0,y:40,z:0}),unopened:()=>false,open(){},loose:()=>[],grab(){},blocked:()=>null,smash(){},bounce:()=>true,shoot:(b,p,n,hit)=>hits.push([b.id,p.id,n,hit]),revived(){},down(){},out:(b,by)=>outs.push([b.id,by]),...extra};
 const flock=herd(world,hooks,items,false,twist),teams=M.seatsOf(twist,[],twist.size);
 for(let i=0;i<twist.crowd;i++)flock.add('b'+i,'b'+i,teams['b'+i],i);flock.start(7,path,()=>undefined);
 return {twist,flock,outs,hits,refresh:()=>list=[...flock.bots.values()].filter(b=>!b.dead)};
}

describe('Special modes',()=>{
 test('every mode has its own room code, a name, words and a picture',()=>{
  const codes=ids.map(i=>M.twists[i].code);assert.equal(new Set(codes).size,codes.length);
  const css=readFileSync(new URL('../Public/stride/modes.css',import.meta.url),'utf8');
  for(const id of ids){const t=M.twists[id];assert.ok(M.titleOf(id)&&t.about.length>40&&t.line&&t.outfits.length,id)}
  const pics=[...css.matchAll(/url\((mode-[a-z]+\.webp)\)/g)].map(m=>m[1]);assert.equal(new Set(pics).size,6);
  for(const p of pics)assert.ok(existsSync(new URL('../Public/stride/'+p,import.meta.url)),p);
  assert.equal(M.twistOf('battle'),null);assert.equal(M.twistOf('toString'),null);
 });
 test('every match gets a place, a path and circles that stay inside each other',()=>{
  for(const id of ids)for(let seed=1;seed<=300;seed++){
   const p=M.planOf(M.twists[id],seed);assert.equal(p.rings.length,p.stages.length+1,id+seed);assert.ok(p.path.seconds>0&&Number.isFinite(p.path.x+p.path.z+(p.path.height||0)));
   for(let i=1;i<p.rings.length;i++){const a=p.rings[i-1],b=p.rings[i];assert.ok(Math.hypot(a.x-b.x,a.z-b.z)+b.r<=a.r+1e-6,id+' '+seed+' ring '+i)}
   assert.deepEqual(M.planOf(M.twists[id],seed),p);
  }
 });
 test('different matches are played in different places',()=>{
  for(const id of ['rumble','gungame','reload']){const seen=new Set();for(let s=1;s<60;s++)seen.add(M.planOf(M.twists[id],s).poi.name);assert.ok(seen.size>=3,id)}
 });
 test('Team Rumble is always 15 against 15 with friends together',()=>{
  for(let real=1;real<=30;real++){
   const players=Array.from({length:real},(_,i)=>({id:'p'+i,party:i<4?'x':i<6?'y':undefined})),t=M.sides(players,30),n=[0,0];
   for(const v of Object.values(t))n[v]++;assert.deepEqual(n,[15,15]);
   for(let i=1;i<Math.min(4,real);i++)assert.equal(t['p'+i],t.p0);if(real>5)assert.equal(t.p5,t.p4);
  }
 });
 test('every other mode fills its seats with full teams',()=>{
  for(const id of ids){const t=M.twists[id],s=M.seatsOf(t,[{id:'a'},{id:'b'}],t.size),count={};assert.equal(Object.keys(s).length,t.crowd,id);for(const v of Object.values(s))count[v]=(count[v]||0)+1;assert.ok(Object.values(count).every(n=>n===t.size),id)}
 });
 test('Solid Gold only has Legendary and Mythic guns, and Zero Build has no materials',()=>{
  const gold=M.lootOf(M.twists.gold,9),zero=M.lootOf(M.twists.zeroSolo,9),best=[...M.golden,...M.mythic];
  for(let i=0;i<250;i++){
   const chest=gold.chest(i);assert.ok(chest.some(x=>x.kind==='gun'));
   for(const x of [...chest,gold.floor(i)])if(x?.kind==='gun'&&!R.guns[x.index].gadget)assert.ok(best.includes(x.index),'gun '+x.index);
   assert.ok(zero.chest(i).every(x=>x.kind!=='mats'));
  }
  assert.deepEqual(M.lootOf(null,9).chest(3),R.chestLoot(9,3));
 });
 test('overshield takes the hit first and grows back after a rest',()=>{
  assert.deepEqual(M.soak(50,30),{guard:20,amount:0});assert.deepEqual(M.soak(20,30),{guard:0,amount:10});
  assert.equal(M.regrow(10,1,.5),10);assert.ok(M.regrow(10,5,.5)>10);assert.equal(M.regrow(49.9,9,1),M.GUARD);
 });
 test('the lava waits, then only ever rises, and swallows the mountain in the end',()=>{
  assert.equal(M.lavaAt(M.LAVA_AT-1),-Infinity);let last=M.lavaAt(M.LAVA_AT);assert.ok(last<SEA+1);
  for(let t=M.LAVA_AT+1;t<500;t++){const y=M.lavaAt(t);assert.ok(y>=last&&y-last<1);last=y}
  assert.ok(M.lavaAt(300)>M.summit.top);
 });
 test('Gun Game climbs one gun at a time and the pickaxe ends it',()=>{
  const s=M.scores(M.twists.gungame),a={id:'a',team:0},b={id:'b',team:1};
  assert.equal(new Set(M.steps).size,M.TOP);for(const g of M.steps)assert.ok(R.guns[g]&&!R.guns[g].gadget);
  s.add(a,b);assert.equal(s.of(b),1);assert.equal(s.add(b,a,true),b);assert.equal(s.of(b),0);
  while(s.of(a)<M.TOP)s.add(b,a);assert.equal(M.gunAt(s.of(a)),-1);
  s.add(b,a,false);assert.equal(s.winner,null);s.add(b,a,true);assert.equal(s.winner,'a');
  s.add(a,a);assert.deepEqual(s.board(['b','a']),['a','b']);
 });
 test('Team Rumble is won at 80, once',()=>{
  const s=M.scores(M.twists.rumble),a={id:'a',team:0},b={id:'b',team:1};for(let i=0;i<79;i++)s.add(b,a);assert.equal(s.winner,null);s.add(b,a);assert.equal(s.winner,0);
  for(let i=0;i<90;i++)s.add(a,b);assert.equal(s.winner,0);assert.equal(s.get(1),0);
 });
 test('a party that grows moves to the bigger version of the same mode',()=>{
  assert.equal(fitMode('zeroSolo',2),'zeroDuos');assert.equal(fitMode('zeroSolo',4),'zeroSquads');assert.equal(fitMode('reloadDuos',3),'reload');assert.equal(fitMode('gold',2),'goldSquads');assert.equal(fitMode('rumble',4),'rumble');
 });
 test('bots carry the right things in every mode',()=>{
  for(const id of ids){const {flock,twist}=match(id);assert.equal(flock.bots.size,twist.crowd);for(const b of flock.bots.values()){if(twist.zero)assert.equal(b.guard,M.GUARD,id);if(twist.ladder)assert.equal(b.gun,M.gunAt(0),id)}}
 });
 test('bots in Zero Build lose overshield before health, and bots come back in Team Rumble',()=>{
  const z=match('zeroSolo'),b=z.flock.bots.get('b0');b.state='roam';const had=b.health+(b.shield||0);z.flock.harm('b0',30,'b1');assert.equal(b.health+(b.shield||0),had);assert.ok(b.guard<M.GUARD);
  const r=match('rumble'),c=r.flock.bots.get('b0');c.state='roam';r.flock.harm('b0',999,'b1');assert.ok(c.dead&&!c.down);assert.equal(r.outs.length,1);
  r.flock.rejoin('b0',{x:0,y:60,z:0});assert.ok(!c.dead&&c.health===100);
 });
 test('all the normal modes keep the normal island rules',()=>{const p=M.planOf(null,12);assert.deepEqual(p.rings,R.storm(12));assert.deepEqual(p.path,R.route(12));assert.equal(p.stages,R.stages);assert.deepEqual(M.seatsOf(null,[{id:'a'}],4),R.seats([{id:'a'}],4))});
});
