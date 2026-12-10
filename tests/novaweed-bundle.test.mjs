import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import path from 'node:path';
import {buildNovaWeed} from '../scripts/build-novaweed.mjs';
import {stampAssetReferences} from '../deploy/aws/stamp-app-assets.mjs';
test('startup bundles all game and Three dependencies; account networking remains lazy',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'novaweed-bundle-'));
 try{const outfile=path.join(dir,'game.js'),meta=await buildNovaWeed(outfile),output=Object.values(meta.outputs)[0];
  assert.ok(Object.keys(meta.inputs).length>30);
  assert.ok(output.imports.length>0);assert.ok(output.imports.every(i=>i.kind==='dynamic-import'&&i.path.includes('novaflip/nova.mjs')));
  const source=await readFile(outfile,'utf8');assert.ok(source.includes('novaweed-ready'));assert.ok(!source.includes('from"/vendor/'));
 }finally{await rm(dir,{recursive:true,force:true})}
});
test('AWS deployment stamps the bundled runtime reference so clients receive its current build',async()=>{
 const source=await readFile(new URL('../Public/src/novaweed/boot.mjs',import.meta.url),'utf8');
 const stamped=stampAssetReferences(source,'test-build');assert.ok(stamped.includes('/src/novaweed/island-runtime.js?v=test-build'));
});
test('download failure exposes its exact stage, and loading stays visible until the game is ready',async()=>{
 const source=await readFile(new URL('../Public/src/novaweed/boot.mjs',import.meta.url),'utf8');
 const listeners={},children=[];let runtime;
 const element=()=>({hidden:true,style:{},dataset:{},setAttribute(){}});
 const message=element(),actions=element(),retry=element(),compatible=element(),shell={...element(),querySelector:s=>({'[data-startup-message]':message,'[data-startup-actions]':actions,'[data-retry]':retry,'[data-compatible]':compatible}[s]),append:(...items)=>children.push(...items)};
 shell.hidden=false;
 const document={getElementById:()=>shell,createElement:()=>element(),querySelector:()=>null,head:{append:script=>runtime=script}};
 const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor;
 await new AsyncFunction('document','location','localStorage','addEventListener','URL','navigator',source)(document,{href:'https://nova.example/novaweed.html?graphics=safe'},{getItem:()=>null,setItem(){}},(name,fn)=>listeners[name]=fn,URL,{});
 assert.equal(shell.hidden,false);assert.ok(runtime.src.includes('island-runtime.js'));
 runtime.onerror();assert.equal(shell.hidden,false);assert.equal(actions.hidden,false);assert.ok(children[0].textContent.includes('Stage: Downloading game runtime'));assert.ok(children[0].textContent.includes('island-runtime.js could not be downloaded'));assert.equal(children[1].hidden,false);
 listeners['novaweed-ready']();assert.equal(shell.hidden,true);
});
