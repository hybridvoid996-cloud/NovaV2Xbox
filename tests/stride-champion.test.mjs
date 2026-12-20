import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from '../Public/vendor/three/three.module.min.js';

const three=new URL('../Public/vendor/three/three.module.min.js',import.meta.url).href;
const stride=new URL('../Public/stride/',import.meta.url),read=name=>readFileSync(new URL(name,stride),'utf8');
const styleFile=new URL('axe-styles.mjs',stride).href;
const file=join(mkdtempSync(join(tmpdir(),'champion-')),'champion.mjs');
writeFileSync(file,read('champion.mjs').replace('/vendor/three/three.module.min.js',three).replace('./axe-styles.mjs?v=1',styleFile));
const {championAxe,championHit,flareTime}=await import(pathToFileURL(file));
const {axeStyles}=await import(styleFile);
const ids=Object.keys(axeStyles);

test('the axe is a clean, light model that copies share',()=>{
  const a=championAxe().children[0],b=championAxe().children[0],g=a.geometry;
  assert.equal(a.geometry,b.geometry);assert.equal(a.material,b.material);
  for(const key of ['position','normal','aura','bary'])assert.ok(g.attributes[key].array.every(Number.isFinite),key);
  assert.ok(g.attributes.position.count/3<9000,'triangles '+g.attributes.position.count/3);
  g.computeBoundingBox();const size=g.boundingBox.getSize(new T.Vector3());
  assert.ok(size.y>1.6&&size.y<1.8,'length '+size.y);
});
test('every style shares the model, has its own look and a picture',()=>{
  assert.ok(ids.length>=8);
  const shape=championAxe().children[0].geometry,keys=new Set();
  for(const id of ids){
    const axe=championAxe(id),s=axeStyles[id];
    assert.equal(axe.children[0].geometry,shape);assert.equal(axe.userData.style,id);
    keys.add(axe.children[0].material.customProgramCacheKey());
    assert.equal(s.ramp.length,6);assert.equal(s.steel.length,3);assert.equal(s.line.length,2);
    assert.ok(existsSync(new URL('shop/'+id+'.webp',stride)),id+' picture');
    // Room and party rules only accept ids like this.
    assert.match(id,/^[a-z0-9-]{1,40}$/);
  }
  assert.equal(keys.size,ids.length);
  assert.equal(new Set(ids.map(id=>axeStyles[id].name)).size,ids.length);
});
test('the axe is for admins only and never on sale',()=>{
  const code=read('catalog.mjs');
  assert.match(code,/add\("tool", id, "Champion's Axe", null, null\)/);assert.match(code,/admin: true/);
  assert.match(read('locker.mjs'),/owned=id=>catalog\.get\(id\)\?\.admin\?staff:/);
});
test('a hit flashes in the style colours, clears by itself and can be repeated',()=>{
  const scene=new T.Scene(),hit=championHit(scene),camera=new T.PerspectiveCamera(),at=new T.Vector3(1,2,3);
  const look=()=>hit.group.children.map(m=>m.material.uniforms.color.value.getHex()).join();
  const first=look();
  hit.update(.016,camera);hit.update(.016,camera);assert.equal(hit.group.visible,false);
  for(const id of [...ids,ids[0]]){
    hit.play(at,id);hit.update(.02,camera);
    assert.equal(look()===first,id===ids[0],id);
    assert.ok(hit.live&&hit.group.visible);assert.ok(hit.group.position.equals(at));
    for(let t=0;t<flareTime+.05;t+=.02)hit.update(.02,camera);
    assert.equal(hit.group.visible,false);
  }
});
test('its sounds are short, clean recordings that start right away',()=>{
  for(const [name,longest] of [['hit',1.2],['swing',.8]]){
    const b=readFileSync(new URL('shop/champion-'+name+'.wav',stride));
    assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWAVE');
    const rate=b.readUInt32LE(24),x=new Int16Array(b.buffer.slice(b.byteOffset+44,b.byteOffset+b.length));
    assert.ok(x.length/rate>.4&&x.length/rate<longest,name+' length');
    const peak=x.reduce((m,v)=>Math.max(m,Math.abs(v)),0)/32767;
    assert.ok(peak>.5&&peak<.95,name+' peak '+peak);
    assert.ok(Math.abs(x.at(-1))<200,name+' fades out');
    if(name==='hit')assert.ok(x.slice(0,rate*.04).some(v=>Math.abs(v)>16000),'the hit lands at once');
  }
});
