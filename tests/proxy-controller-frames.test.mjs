import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {patchControllerFrames} from '../scripts/patch-proxy-controller-frames.mjs';
const source=readFileSync('node_modules/@mercuryworkshop/scramjet-controller/dist/controller.inject.js','utf8');
function discover(window){const patched=patchControllerFrames(source),start=patched.indexOf('for(;e.parent!==e;)'),end=patched.indexOf('let s={config:',start);assert(start>0&&end>start);const loop=patched.slice(start,end-1);return new Function('e','i','t','let o;'+loop+';return o')(window,{pX:'client'},{I:'frame'})}
test('opaque ancestors stop metadata discovery without suppressing browser security',()=>{let reads=0;const blocked={};blocked.parent={};Object.defineProperty(blocked,'client',{get(){reads++;throw new DOMException('Cross-origin','SecurityError')}});assert.equal(discover(blocked),undefined);assert.equal(reads,1)});
test('accessible frame hooks remain available and unrelated exceptions are not hidden',()=>{const window={parent:{},client:{descriptors:{get:()=>({frame:'hooks'})}}};assert.equal(discover(window),'hooks');window.client.descriptors.get=()=>{throw Error('bug')};assert.throws(()=>discover(window),/bug/);assert.equal(patchControllerFrames(patchControllerFrames(source)),patchControllerFrames(source));assert.throws(()=>patchControllerFrames('changed dependency'))});
