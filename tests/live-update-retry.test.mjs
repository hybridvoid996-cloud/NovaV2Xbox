import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../Public/src/live-update-stream.mjs',import.meta.url),'utf8').replace(/^import .*;\r?\n/,'').replace('export function','function');
test('empty successful live streams back off instead of reconnecting every second',async()=>{
 const timers=[],events={};let calls=0,changed=0;
 const scope={auth:{currentUser:{getIdToken:async()=> 'test'},onAuthStateChanged:fn=>fn()},window:{},document:{hidden:false,addEventListener:(name,fn)=>events[name]=fn},addEventListener(){},dispatchEvent:()=>changed++,Event,AbortController,TextDecoder,setTimeout:(fn,delay)=>{timers.push({fn,delay});return timers.length},clearTimeout(){},fetch:async()=>{calls++;return {ok:true,body:{getReader:()=>({read:async()=>({done:true})})}}}};
 vm.runInNewContext(source+';startLiveUpdates()',scope);
 const flush=async()=>{for(let i=0;i<20;i++)await Promise.resolve()};
 await flush();assert.equal(calls,1);assert.equal(timers.at(-1).delay,6000);
 timers.at(-1).fn();await flush();assert.equal(timers.at(-1).delay,12000);
 scope.document.hidden=true;events.visibilitychange();await flush();const count=calls;
 scope.document.hidden=false;events.visibilitychange();await flush();assert.equal(calls,count+1);assert.equal(timers.at(-1).delay,6000);assert.ok(changed>=2);
});
test('live notifications still dispatch immediately and healthy streams reconnect promptly',async()=>{
 let changed=0;const timers=[];let reads=0;
 const scope={auth:{currentUser:{getIdToken:async()=> 'test'},onAuthStateChanged:fn=>fn()},window:{},document:{hidden:false,addEventListener(){}},addEventListener(){},dispatchEvent:()=>changed++,Event,AbortController,TextDecoder,setTimeout:(fn,delay)=>timers.push({fn,delay}),clearTimeout(){},fetch:async()=>({ok:true,body:{getReader:()=>({read:async()=>++reads===1?{done:false,value:new TextEncoder().encode('data: changed\n\n')}:{done:true}})}})};
 vm.runInNewContext(source+';startLiveUpdates()',scope);for(let i=0;i<20;i++)await Promise.resolve();
 assert.equal(changed,2);assert.equal(timers.at(-1).delay,1000);
});
