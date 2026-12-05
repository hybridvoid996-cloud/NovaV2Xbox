import {patchProxyWebSocket} from './patch-proxy-websocket.mjs';
import {patchControllerFrames} from './patch-proxy-controller-frames.mjs';
import {patchProxyEvents} from './patch-proxy-events.mjs';
import {patchProxyMessages} from './patch-proxy-messages.mjs';
import {patchProxyEval} from './patch-proxy-eval.mjs';
import {patchProxyText} from './patch-proxy-text.mjs';
import {patchProxyWorklets} from './patch-proxy-worklets.mjs';
import {patchProxyXHR} from './patch-proxy-xhr.mjs';
import {patchProxyHistory} from './patch-proxy-history.mjs';
import {patchProxyInheritedFrames} from './patch-proxy-inherited-frames.mjs';
import {patchProxyBlob,patchControllerBlob} from './patch-proxy-blob.mjs';
import {cp,readFile,writeFile} from 'node:fs/promises';
import './patch-wisp.mjs';
// Validate every version-sensitive patch before replacing any served bundle.
// A future dependency change must not leave the live proxy half-updated.
const dependencyFile=(pkg,file)=>new URL('../node_modules/@mercuryworkshop/'+pkg+'/dist/'+file,import.meta.url);
const scramSource=await readFile(dependencyFile('scramjet','scramjet.js'),'utf8');
const scram=patchProxyInheritedFrames(patchProxyBlob(patchProxyEval(patchProxyMessages(patchProxyEvents(patchProxyText(patchProxyWorklets(patchProxyXHR(patchProxyHistory(scramSource)))))))));
const api=patchControllerBlob(await readFile(dependencyFile('scramjet-controller','controller.api.js'),'utf8'));
const adPolicy=(await readFile(new URL('../Public/src/ad-policy.mjs',import.meta.url),'utf8')).replaceAll('export function','function');
const adHook=await readFile(new URL('../Public/src/ad-block-inject.js',import.meta.url),'utf8');
const audioHook=await readFile(new URL('../Public/src/game-audio-inject.js',import.meta.url),'utf8');
const sessionHook=await readFile(new URL('../Public/src/session-inject.js',import.meta.url),'utf8');
const inject=patchControllerFrames(patchProxyWebSocket(await readFile(dependencyFile('scramjet-controller','controller.inject.js'),'utf8')))+'\n(()=>{'+adPolicy+'\n'+adHook+'})();\n'+audioHook+'\n'+sessionHook;
for(const [pkg,dest] of [['scramjet','scram'],['scramjet-controller','controller'],['scramjet-utils','scram'],['libcurl-transport','clients']])await cp(dependencyFile(pkg,''),new URL('../Public/~/sj/'+dest+'/',import.meta.url),{recursive:true});
await writeFile(new URL('../Public/~/sj/scram/scramjet.js',import.meta.url),scram);
await writeFile(new URL('../Public/~/sj/controller/controller.api.js',import.meta.url),api);
await writeFile(new URL('../Public/~/sj/controller/controller.inject.js',import.meta.url),inject);
console.log('Built Nova pinned Scramjet connection bundles.');
