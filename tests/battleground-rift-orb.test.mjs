import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
// the timetable is the top of rift-orb.mjs; the rest of the file needs three.js and a browser
const src=(await readFile(new URL('../Public/src/battleground/rift-orb.mjs',import.meta.url),'utf8')).replace(/\r\n/g,'\n');
const body=src.slice(src.indexOf('export const ORB'),src.indexOf('const HIGH'));
const {ORB,SPOTS,roll,due}=await import('data:text/javascript,'+encodeURIComponent(body));
test('every player works out the same orb for the whole five minutes',()=>{
 for(let id=5991000;id<5991400;id++){const a=due(id*ORB.slot),b=due(id*ORB.slot+123456),c=due((id+1)*ORB.slot-1);assert.deepEqual(a,b);assert.deepEqual(a,c);}
});
test('an orb is rare, and falls, waits and leaves inside its own five minutes',()=>{
 let n=0;const spots=new Set(),N=20000;
 for(let id=5990000;id<5990000+N;id++){const d=due(id*ORB.slot);if(!d)continue;n++;spots.add(d.spot);
  assert.ok(SPOTS[d.spot]);assert.ok(d.at>=id*ORB.slot);assert.ok(d.at+(ORB.film+ORB.stay)*1000<=(id+1)*ORB.slot);}
 assert.ok(Math.abs(n/N-ORB.chance)<.02,`${n/N}`);assert.equal(spots.size,SPOTS.length);
 assert.ok(roll(1,1)>=0&&roll(1,1)<1);
});
test('holding takes ten seconds and other players are told about the new move',async()=>{
 assert.equal(ORB.hold,10);
 const online=await readFile(new URL('../Public/src/battleground/online.mjs',import.meta.url),'utf8');assert.match(online,/KINDS[^;]*'riftborn'/s);
});
