import test from 'node:test';import assert from 'node:assert/strict';import {createUpNextClock} from '../Public/src/movie-up-next.mjs';
test('next episode previews near the end but never interrupts remaining playback',()=>{
 let time=0,calls=0;const clock=createUpNextClock({now:()=>time,onNext:()=>calls++});
 assert.equal(clock.update({duration:1200,currentTime:1190,ended:false},true).mode,'preview');time=60000;clock.tick();assert.equal(calls,0);
 assert.equal(clock.update({duration:1200,currentTime:500},true).mode,'idle');
});
test('duplicate ended notifications cannot restart or duplicate the eight second countdown',()=>{
 let time=0,calls=0;const clock=createUpNextClock({now:()=>time,onNext:()=>calls++});
 assert.equal(clock.update({ended:true},true).seconds,8);time=4000;assert.equal(clock.update({ended:true},true).seconds,4);time=8000;clock.tick();clock.tick();clock.update({ended:true},true);assert.equal(calls,1);
});
test('cancel and disabling autoplay prevent automatic advancement',()=>{
 let time=0,calls=0;const clock=createUpNextClock({now:()=>time,onNext:()=>calls++});clock.update({ended:true},true);clock.cancel();time=20000;clock.tick();assert.equal(clock.update({ended:true},true).mode,'cancelled');assert.equal(calls,0);
 const second=createUpNextClock({now:()=>time,onNext:()=>calls++});second.update({ended:true},true);second.update({ended:true},false);time=40000;second.tick();assert.equal(calls,0);assert.equal(second.state.mode,'preview');
});
