import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {isle,camp,pathAt} from '../Public/stride/isle.mjs?v=2';
import * as R from '../Public/stride/rules.mjs?v=1';
import {search,herd} from '../Public/stride/bots.mjs?v=1';
import {berth} from '../Public/stride/skydock.mjs?v=1';

const world=isle(),out=(p)=>Math.hypot(p.x-camp.x,p.z-camp.z),code=readFileSync(new URL('../Public/stride/royale.mjs',import.meta.url),'utf8');

test('the waiting island has plenty to break and nothing to loot',()=>{
 for(const list of [world.chests,world.ammo,world.floorLoot])assert.equal(list.filter(c=>out(c)<110).length,0);
 const stuff=new Set(),units=world.units.filter(u=>u.solids[0]&&u.hp<Infinity&&Math.hypot(u.solids[0].x0-camp.x,u.solids[0].z0-camp.z)<60);
 for(const u of units)stuff.add(u.stuff);
 assert.ok(units.length>150,'only '+units.length);
 assert.deepEqual([...stuff].filter(Boolean).sort(),['brick','metal','wood']);
});
test('every waiting island sight is there, and the bus has room to leave',()=>{
 const kinds=new Set(world.extras.filter(e=>e.dock||e.kind==='berth').map(e=>e.kind));
 for(const kind of ['star','pool','board','floor','bulbs','balloon','beacon','berth'])assert.ok(kinds.has(kind),kind);
 const slip=world.extras.find(e=>e.kind==='berth');
 assert.ok(slip.solid.x0<camp.x+berth.x&&slip.solid.x1>camp.x+berth.x);
 assert.ok(pathAt(camp.x,camp.z+16)<1);assert.equal(pathAt(camp.x+300,camp.z),99);
});
test('bots on the waiting island start in the open and stay on it',()=>{
 const hooks={everyone:()=>[],zone:()=>R.stormAt(R.storm(1),0),unopened:()=>false,open(){},loose:()=>[],grab(){},blocked:()=>null,smash(){},shoot(){},wall(){},revived(){},down(){},out(){}},flock=herd(world,hooks,R.guns);
 for(let i=0;i<29;i++){const b=flock.add('b'+i,'Bot '+i,i,i);assert.ok(!world.around(b.x,b.z,.45).some(s=>s.y0<b.y+1&&s.y1>b.y+.6),'bot '+i+' starts inside something');}
 for(let i=0;i<20*20;i++)flock.update(.05);
 for(const b of flock.bots.values())assert.ok(out(b)<62,b.id+' wandered off to '+out(b));
});
test('a path search in small steps finds the same way as one in a single go',()=>{
 const from={x:camp.x-10,z:camp.z-14,y:world.heightAt(camp.x-10,camp.z-14)},to={x:camp.x+10,z:camp.z+14},plain=p=>JSON.stringify(p);
 const a=search(world,from,to),b=search(world,from,to);a.step(1e9);for(let i=0;i<5000&&!b.step(7);i++);
 assert.ok(a.path?.length);assert.equal(plain(b.path),plain(a.path));
});
test('points name the placement that paid and the next one to aim for',async()=>{
 globalThis.document??={createElement:()=>({})};
 const {nextAward}=await import('../Public/stride/score.mjs?v=1');
 assert.deepEqual(nextAward(30),[25,15]);assert.deepEqual(nextAward(25),[20,10]);assert.deepEqual(nextAward(2),[1,50]);assert.equal(nextAward(1),undefined);
});
test('builds on the waiting island cost what you broke, and go when the bus leaves',()=>{
 assert.ok(!code.includes('if (!liftoff) return stuff'),'building must not be free before liftoff');
 assert.match(code,/afoot = \(\) => me\.mode === "ground" \|\| me\.mode === "camp"/);
 const launch=code.slice(code.indexOf('liftoff = true;'));assert.ok(launch.indexOf('builds.reset()')>0&&launch.indexOf('empty();')>0);
 assert.match(code,/m\.k === "piece" && liftoff && !wars/);
});
