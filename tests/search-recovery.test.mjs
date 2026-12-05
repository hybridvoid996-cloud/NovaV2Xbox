import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
test('search replaces a controller when its service worker changes',async()=>{
 let active={state:'activated',addEventListener(){}},scripts=0,controllerOptions;
 const registration={get active(){return active},addEventListener(){}};
 const sandbox={URL,setTimeout,clearTimeout,location:{origin:'https://nova.example',protocol:'https:'},navigator:{serviceWorker:{register:async()=>registration,getRegistration:async()=>registration}},document:{createElement:()=>({}),head:{append(script){scripts++;queueMicrotask(()=>script.onload())}}},LibcurlTransport:{LibcurlClient:class{init(){return Promise.resolve()}}},$scramjetController:{Controller:class{constructor(options){this.worker=options.serviceworker}wait(){return Promise.resolve()}}}};
 sandbox.proxyModules={isAdRequest:()=>false,adBlockingEnabled:()=>false,shouldReconnectTransport:()=>false,isZombsMatchSocket:()=>false};
 sandbox.$scramjetController.Controller=class{constructor(options){controllerOptions=options;this.worker=options.serviceworker}wait(){return Promise.resolve()}};
 sandbox.window=sandbox;sandbox.isSecureContext=true;
 // The test controls lifecycle, not network policy. Stub the policy imports.
 const source=readFileSync('Public/src/connection.js','utf8').replace(/import\('[^']+'\)/g,'Promise.resolve(proxyModules)');
 vm.runInNewContext(source,sandbox);
 const first=await sandbox.NovaConnection.create();assert.equal(await sandbox.NovaConnection.ensure(first),first);
 active={state:'activated',addEventListener(){}};
 const next=await sandbox.NovaConnection.ensure(first);assert.notEqual(next,first);assert.equal(next.worker,active);assert.equal(scripts,4,'Runtime scripts load once, even during recovery');
 active=null;
 sandbox.navigator.serviceWorker.register=async()=>{active={state:'activating',addEventListener(type,handler){if(type==='statechange')queueMicrotask(()=>{active.state='activated';handler()})}};return registration};
 const restored=await sandbox.NovaConnection.ensure(next);assert.equal(restored.worker,active);assert.notEqual(restored,next);
 await sandbox.NovaConnection.create({gameId:1047});
 assert.equal(controllerOptions.scramjetConfig.flags.syncxhr,true,'Scramjet flags belong in scramjetConfig, not controller routing config');
 assert.equal(controllerOptions.config.flags,undefined);
 for(const file of ['scramjetPath','injectPath','wasmPath'])assert.match(controllerOptions.config[file],/\?v=nova-scramjet-2\.1\.0-20261130-frame2$/,'All runtime assets use the same cache revision');
});
