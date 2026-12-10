import test from 'node:test';import assert from 'node:assert/strict';import {stampAssetReferences} from '../deploy/aws/stamp-app-assets.mjs';
test('deployment stamps entry resources and nested imports with the same release',()=>{assert.equal(stampAssetReferences('<script src="/src/shop.js?v=old"></script><link href="style.css" rel="stylesheet">','release',true),'<script src="/src/shop.js?v=release"></script><link href="style.css?v=release" rel="stylesheet">');assert.equal(stampAssetReferences("import {x} from './x.mjs?v=old'; import('./nested.js'); import 'https://cdn.example/lib.js';",'release'),"import {x} from './x.mjs?v=release'; import('./nested.js?v=release'); import 'https://cdn.example/lib.js';")});

import {stampAppAssets} from '../deploy/aws/stamp-app-assets.mjs';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
test('content stamps keep unrelated assets cached and invalidate dependency chains and cycles',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'nova-assets-'));try{
 await mkdir(path.join(root,'src'));
 const sources={'index.html':'<script src="/src/main.js"></script><script src="/src/other.js"></script>','src/main.js':"import './leaf.js';",'src/leaf.js':"import './main.js';export const n=1;",'src/other.js':'export const other=1;'};
 const build=async(revision,leaf)=>{for(const [file,source]of Object.entries(sources))await writeFile(path.join(root,file),file==='src/leaf.js'?source.replace('n=1','n='+leaf):source);await stampAppAssets(root,revision);return {html:await readFile(path.join(root,'index.html'),'utf8'),main:await readFile(path.join(root,'src/main.js'),'utf8')};};
 const a=await build('release-a',1),b=await build('release-b',1);assert.deepEqual(a,b);
 const c=await build('release-c',2);const url=(html,name)=>html.match(new RegExp(name+'\\.js[?]v=([a-f0-9]+)'))[1];assert.notEqual(url(a.html,'main'),url(c.html,'main'));assert.equal(url(a.html,'other'),url(c.html,'other'));assert.notEqual(a.main,c.main);
 }finally{await rm(root,{recursive:true,force:true});}
});
