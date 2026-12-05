import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';import fs from 'node:fs';import {patchProxyEval} from '../scripts/patch-proxy-eval.mjs';
test('a saved eval can be called from an eval override without recursively calling the override',()=>{
 const source=patchProxyEval(fs.readFileSync(new URL('../node_modules/@mercuryworkshop/scramjet/dist/scramjet.js',import.meta.url),'utf8'));
 assert.equal(patchProxyEval(source),source);
 const start=source.indexOf('function s(e){let t=e.global.eval'),end=source.indexOf('}},1762',start);
 assert(start>0&&end>start,'Expected the stable release native-eval closure');
 const scope=vm.createContext({i:{o:code=>code},n:{Qf:String}});
 vm.runInContext(source.slice(start,end+1)+';globalThis.install=s;',scope);
 vm.runInContext('globalThis.client={global:globalThis,box:{instanceof:()=>false,unproxy:new Map}};globalThis.saved=install(client);globalThis.eval=function(code){return saved(code)};',scope);
 assert.equal(vm.runInContext('saved("40+2")',scope),42);
 assert.equal(vm.runInContext('eval("20+3")',scope),23);
});
