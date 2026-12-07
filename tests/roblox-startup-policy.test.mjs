import test from 'node:test';
import assert from 'node:assert/strict';
import {browserRequirements,selectGameRenderer,startupFailure,engineMilestone,engineWarning,joinResponseSummary,startupWaitReason} from '../Public/src/roblox-startup-policy.mjs';
const supported=()=>({isSecureContext:true,crossOriginIsolated:true,SharedArrayBuffer:class{},BroadcastChannel:class{},WebAssembly:{Suspending(){},promising(){}},navigator:{serviceWorker:{}}});
test('an older managed browser gets a clear JSPI error before downloading the engine',()=>{
 const scope=supported();assert.equal(browserRequirements(scope),'');scope.WebAssembly={};assert.match(browserRequirements(scope),/JSPI/);
});
test('shared-memory and worker requirements are checked separately',()=>{
 const scope=supported();scope.crossOriginIsolated=false;assert.match(browserRequirements(scope),/Shared memory/);
 scope.crossOriginIsolated=true;scope.navigator={};assert.match(browserRequirements(scope),/worker/);
});
test('devices without usable WebGPU automatically choose WebGL 2',async()=>{
 assert.deepEqual(await selectGameRenderer({webgl:()=>true}),{renderer:'webgl',fallback:false});
 assert.deepEqual(await selectGameRenderer({gpu:{requestAdapter:async()=>null},webgl:()=>true}),{renderer:'webgl',fallback:false});
 assert.deepEqual(await selectGameRenderer({gpu:{requestAdapter:async()=>({features:new Set()})},webgl:()=>true}),{renderer:'webgl',fallback:false});
});
test('an explicit WebGPU choice keeps the requested renderer',async()=>{
 const result=await selectGameRenderer({requested:'webgpu',gpu:{requestAdapter:async()=>({features:new Set(['texture-compression-bc'])})},webgl:()=>{throw Error('Should not probe')}});
 assert.equal(result.renderer,'webgpu');assert.equal(result.fallback,false);
});
test('a hung explicit GPU probe cannot stall startup indefinitely',{timeout:1000},async()=>{
 await assert.rejects(selectGameRenderer({requested:'webgpu',gpu:{requestAdapter:()=>new Promise(()=>{})},webgl:()=>true,timeout:5}),/WebGPU is unavailable/);
});
test('missing graphics and explicit unsupported renderer choices give actionable errors',async()=>{
 await assert.rejects(selectGameRenderer({webgl:()=>false}),/Neither WebGPU nor WebGL/);
 await assert.rejects(selectGameRenderer({requested:'webgpu',webgl:()=>true}),/Retry with WebGL/);
 await assert.rejects(selectGameRenderer({requested:'webgl',webgl:()=>false}),/WebGL 2 is unavailable/);
});
test('the log classifies failures without including raw session data or URLs',()=>{
 const privateValue='https://private.example/join?token=SECRET .ROBLOSECURITY=COOKIE';
 for(const text of ['Failed to fetch '+privateValue,'WebAssembly.Memory allocation failed '+privateValue,'Unknown '+privateValue]){
  const row=startupFailure(Error(text)).join(' ');assert(!row.includes('SECRET'));assert(!row.includes('COOKIE'));assert(!row.includes('private.example'));
 }
 assert.equal(startupFailure(Error('WebAssembly.Memory allocation failed'))[0],'MEMORY');
});
test('only named engine milestones enter the console-derived log',()=>{
 assert.equal(engineMilestone('cookie=private token=private'),null);
 assert.deepEqual(engineMilestone('[WASM-TIMING] onRuntimeInitialized: +1234ms'),['runtime','Engine runtime initialized']);
 assert.deepEqual(engineMilestone('[WasmPlayer] Selected WebGL'),['renderer','Graphics: WebGL']);
});
test('engine readiness is distinct from joining a Roblox server',()=>{
 assert.match(engineMilestone('[WASM-TIMING] createWebClient resolved: +15000ms')[1],/waiting for the game connection/);
 assert.match(startupWaitReason(new Set(['runtime-ready'])),/no game join request/);
 assert.match(startupWaitReason(new Set(['runtime-ready','join-start'])),/join request started/);
 assert.match(startupWaitReason(new Set(['tunnel-connected'])),/scene has not opened/);
});
test('join response logging retains status and configuration presence but never the join credentials',()=>{
 const body=new TextEncoder().encode(JSON.stringify({status:2,joinScript:{token:'SECRET',gameFqdn:'private.roblox.com'}}));
 const summary=joinResponseSummary(200,body);assert.match(summary,/HTTP 200; Roblox status 2; game configuration received/);assert(!summary.includes('SECRET'));assert(!summary.includes('private.roblox.com'));
 assert.match(joinResponseSummary(403,new TextEncoder().encode('blocked')),/HTTP 403/);
});
test('worker and asset failures can be reported without raw console text',()=>{
 assert.match(engineWarning('pthread initialization failed token=SECRET')[1],/runtime thread/);
 assert.equal(engineWarning('session-token=SECRET'),null);
 assert(!engineWarning('Failed to load https://private.example/?token=SECRET')[1].includes('SECRET'));
});

test('loading-screen artwork failures are not mislabeled as required engine resource failures',()=>{for(const text of ['[LoadingScreen] Failed to load experience details: token=SECRET','[LoadingScreen] Failed to load experience artwork: cookie=SECRET','[LoadingScreen] Browser rejected image https://private.example/?token=SECRET']){const [id,message]=engineWarning(text);assert.match(id,/^presentation-/);assert(!message.includes('SECRET'));assert(!message.includes('required startup resource'));}assert.match(engineWarning('Failed to load WebClient.fsindex.txt?secret=PRIVATE')[1],/WebClient.fsindex.txt failed/);assert(!engineWarning('Failed to load WebClient.fsindex.txt?secret=PRIVATE')[1].includes('PRIVATE'));});

test('automatic startup chooses WebGL even when a WebGPU adapter advertises compression',async()=>{let probed=false;const result=await selectGameRenderer({gpu:{requestAdapter:async()=>{probed=true;return {features:new Set(['texture-compression-bc'])}}},webgl:()=>true});assert.equal(result.renderer,'webgl');assert.equal(probed,false)});
test('automatic startup can still use WebGPU when WebGL is unavailable',async()=>{const result=await selectGameRenderer({gpu:{requestAdapter:async()=>({features:new Set(['texture-compression-bc'])})},webgl:()=>false});assert.equal(result.renderer,'webgpu')});
