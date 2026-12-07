import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {refreshRobloxWorker} from '../Public/src/roblox-worker-ready.mjs';
test('an already active worker must actually control the game tab before startup continues',async()=>{
 const container=new EventTarget(),worker=new EventTarget();worker.state='activated';container.controller={};let claims=0;
 worker.postMessage=data=>{assert.equal(data.type,'nova-blox-claim');claims++};
 container.register=async()=>({active:worker,update:async()=>{}});
 let done=false;const result=refreshRobloxWorker(container).then(()=>done=true);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(done,false);assert.equal(claims,1);
 container.controller=worker;container.dispatchEvent(new Event('controllerchange'));await result;assert.equal(done,true);
});
test('a correctly controlling active worker proceeds immediately without another claim',async()=>{
 const container=new EventTarget(),worker=new EventTarget();worker.state='activated';container.controller=worker;
 worker.postMessage=()=>assert.fail('No claim needed');container.register=async()=>({active:worker,update:async()=>{}});
 await refreshRobloxWorker(container);
});
test('an activated installing worker still waits for actual control',async()=>{
 const container=new EventTarget(),worker=new EventTarget();worker.state='activated';container.controller={};worker.postMessage=()=>{};
 container.register=async()=>({installing:worker,update:async()=>{}});
 let done=false;const result=refreshRobloxWorker(container).then(()=>done=true);await new Promise(resolve=>setImmediate(resolve));assert.equal(done,false);
 container.controller=worker;container.dispatchEvent(new Event('controllerchange'));await result;
});
test('only a Roblox window within the worker scope can request its existing connection worker to claim clients',async()=>{
 const source=await readFile(new URL('../Public/blox/sw.js',import.meta.url),'utf8');let message,claims=0;
 vm.runInNewContext(source,{URL,Set,self:{registration:{scope:'https://nova.test/blox/'},location:{origin:'https://nova.test'},addEventListener:(name,fn)=>{if(name==='message')message=fn},clients:{claim:async()=>{claims++}}}});
 for(const source of [{type:'window',url:'https://other.test/blox/'},{type:'window',url:'https://nova.test/home.html'},{type:'worker',url:'https://nova.test/blox/'}])message({data:{type:'nova-blox-claim'},source,waitUntil:()=>assert.fail('Outside scope')});
 assert.equal(claims,0);let waiting;message({data:{type:'nova-blox-claim'},source:{type:'window',url:'https://nova.test/blox/?placeId=189707'},waitUntil:value=>waiting=value});await waiting;assert.equal(claims,1);
});
