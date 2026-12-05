import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {prepareRobloxServiceWorker} from '../server/roblox-service-worker.mjs';
import {refreshRobloxWorker} from '../Public/src/roblox-worker-ready.mjs';

test('Roblox worker leaves Nova and Firebase requests outside the game relay',async()=>{
 const source=await readFile('.codex-research/webblox-built/webblox/sw.js','utf8');
 let listener;const context={URL,Set,Headers,Response,self:{registration:{scope:'http://localhost:8780/blox/'},location:{origin:'http://localhost:8780'},addEventListener:(type,fn)=>{if(type==='fetch')listener=fn},clients:{get:async()=>null,matchAll:async()=>[]}},setTimeout,clearTimeout};
 vm.runInNewContext(prepareRobloxServiceWorker(source),context);
 for(const url of ['https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js','https://securetoken.googleapis.com/v1/token','https://identitytoolkit.googleapis.com/v1/accounts:lookup','https://nova-relay.gafch90b3s1qp.us-east-2.cs.amazonlightsail.com/api/roblox-game','http://localhost:8780/src/account-firebase.js','https://roblox.com.attacker.example/file']){
  let relayed=false;listener({request:new Request(url),respondWith(){relayed=true}});assert.equal(relayed,false,url);
 }
 let relayed=false;listener({request:new Request('https://assetdelivery.roblox.com/v1/asset'),respondWith(promise){relayed=true;promise.catch(()=>{})}});assert.equal(relayed,true);
 assert.throws(()=>prepareRobloxServiceWorker('changed worker'));
});
test('worker update waits for the old controller to be replaced',async()=>{
 const container=new EventTarget(),worker=new EventTarget();worker.state='installing';container.controller={};
 container.register=async(url,options)=>{assert.equal(url,'/blox/sw.js');assert.equal(options.updateViaCache,'none');return {installing:worker,update:async()=>{}}};
 let done=false;const waiting=refreshRobloxWorker(container).then(()=>done=true);await new Promise(resolve=>setImmediate(resolve));
 assert.equal(done,false);worker.state='activated';worker.dispatchEvent(new Event('statechange'));assert.equal(done,false);
 container.controller=worker;container.dispatchEvent(new Event('controllerchange'));await waiting;assert.equal(done,true);
});
