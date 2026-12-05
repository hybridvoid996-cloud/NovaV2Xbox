import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {robloxBrowserRoute,browserEngineStatus,createRobloxBrowserHandler} from '../server/roblox-browser.mjs';
test('browser engine route refuses traversal, secrets and arbitrary files',()=>{
 for(const file of ['engine/%2e%2e%2fserver.env','engine/%5c..%5ckey.pem','engine//WebClient.wasm','host.js.map','engine/.','engine/a/../x']){
  assert.equal(robloxBrowserRoute('/blox/'+file),null,file);
 }
 assert.deepEqual(robloxBrowserRoute('/blox/engine/ExtraContent/font/test.ttf'),{kind:'engine',file:'ExtraContent/font/test.ttf'});
 assert.deepEqual(robloxBrowserRoute('/blox/'),{kind:'host',file:'index.html'});
});
test('an interrupted engine download never reports ready',async()=>{
 const dir=await mkdtemp(path.join(os.tmpdir(),'nova-blox-'));
 try{
  await writeFile(path.join(dir,'version.json'),JSON.stringify({complete:false}));
  assert.equal((await browserEngineStatus(dir)).ready,false);
  await writeFile(path.join(dir,'version.json'),JSON.stringify({complete:true}));
  assert.equal((await browserEngineStatus(dir)).ready,false);
  for(const file of ['WebClient.wasm','WebClient.js','WasmPlayer.js','WebClient.metadata.json','PinnedFlags.json'])await writeFile(path.join(dir,file),'test');
  assert.equal((await browserEngineStatus(dir)).ready,true);
 }finally{await rm(dir,{recursive:true,force:true})}
});
test('player responses require isolation and refuse mutation requests',async()=>{
 const headers={};let status;
 const res={setHeader:(k,v)=>headers[k]=v,writeHead:(code,h)=>{status=code;Object.assign(headers,h)},end(){}};
 await createRobloxBrowserHandler()({method:'POST',url:'/blox/'},res);
 assert.equal(status,405);assert.equal(headers['Cross-Origin-Embedder-Policy'],'require-corp');assert.equal(headers['Cross-Origin-Opener-Policy'],'same-origin');
});

test('current browser engine readiness uses the fsindex manifest',async()=>{const dir=await mkdtemp(path.join(os.tmpdir(),'nova-blox-current-'));try{await writeFile(path.join(dir,'version.json'),JSON.stringify({complete:true,assetIndex:'WebClient.fsindex.txt'}));for(const file of ['WebClient.wasm','WebClient.js','WasmPlayer.js','WebClient.fsindex.txt','PinnedFlags.json'])await writeFile(path.join(dir,file),'test');assert.equal((await browserEngineStatus(dir)).ready,true)}finally{await rm(dir,{recursive:true,force:true})}});
