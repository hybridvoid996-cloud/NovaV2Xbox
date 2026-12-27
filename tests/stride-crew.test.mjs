import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {register} from 'node:module';
register('data:text/javascript,'+encodeURIComponent(`export const resolve=(s,c,n)=>n(s.startsWith('/vendor/')?new URL('../Public'+s,${JSON.stringify(import.meta.url)}).href:s,c)`));
const {spotOn,condition}=await import('../Public/stride/crewview.mjs');
const code=readFileSync(new URL('../Public/stride/royale.mjs',import.meta.url),'utf8');

test('a teammate in view keeps their place on screen',()=>{
 assert.deepEqual(spotOn(.3,.2,.9),{x:.3,y:.2,off:false,turn:0});
});
test('a teammate out of view gets an arrow that points at them',()=>{
 const right=spotOn(2.5,0,.9),left=spotOn(-2.5,0,.9),below=spotOn(0,-3,.9);
 assert.ok(right.off&&right.x>.7&&Math.abs(right.turn-Math.PI/2)<.01);
 assert.ok(left.off&&left.x<-.7&&Math.abs(left.turn+Math.PI/2)<.01);
 assert.ok(below.off&&below.y<-.6&&Math.abs(Math.abs(below.turn)-Math.PI)<.01);
});
test('someone behind you is never shown in front, and lands on the right side',()=>{
 // Projecting a point behind the camera mirrors it, so -.4 is really on your right.
 for(const x of [-.4,-.05,.05,.4]){const s=spotOn(x,.1,1.2);assert.ok(s.off);assert.ok(s.y<0,'arrow points down');assert.equal(Math.sign(s.x),-Math.sign(x))}
});
test('arrows stay clear of the map, the health bars and the weapon slots',()=>{
 for(let i=0;i<64;i++){const a=i/64*Math.PI*2,s=spotOn(Math.cos(a)*4,Math.sin(a)*4,.9);assert.ok(Math.abs(s.x)<.75&&Math.abs(s.y)<.7);assert.ok(!(Math.abs(s.x)>.65&&Math.abs(s.y)>.5))}
});
test('each teammate shows how they are doing',()=>{
 assert.equal(condition({health:100}),'');assert.equal(condition({health:30}),'low');assert.equal(condition({health:1,down:true}),'down');
 assert.equal(condition({health:0,down:true,dead:true}),'out');assert.equal(condition({health:100,riding:true,sky:true}),'bus');assert.equal(condition({health:100,sky:true}),'sky');
});
test('names over heads are only for teammates',()=>{
 assert.match(code,/crewmates = mates\(\)/);assert.match(code,/pals\.tags\(camera, crewmates,/);assert.doesNotMatch(code,/p\.tag\b/);
});
