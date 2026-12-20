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
const folder=mkdtempSync(join(tmpdir(),'champion-')),file=join(folder,'champion.mjs'),thornFile=join(folder,'thorn.mjs'),frostFile=join(folder,'frost.mjs');
writeFileSync(file,read('champion.mjs').replace('/vendor/three/three.module.min.js',three).replace('./axe-styles.mjs?v=1',styleFile));
writeFileSync(thornFile,read('thorn.mjs').replace('/vendor/three/three.module.min.js',three).replace('./champion.mjs?v=5',pathToFileURL(file).href).replaceAll('./thorn-styles.mjs?v=1',new URL('thorn-styles.mjs',stride).href));
writeFileSync(frostFile,read('frost.mjs').replace('/vendor/three/three.module.min.js',three).replace('./champion.mjs?v=5',pathToFileURL(file).href).replaceAll('./frost-styles.mjs?v=1',new URL('frost-styles.mjs',stride).href));
const {championAxe,championHit,flareTime}=await import(pathToFileURL(file));
const {axeStyles}=await import(styleFile);
const {thornAxe,thornStyles}=await import(pathToFileURL(thornFile));
const {frostAxe,frostStyles,chargeAt,hold,melt}=await import(pathToFileURL(frostFile));
const frosts=Object.keys(frostStyles);
const ids=Object.keys(axeStyles),thorns=Object.keys(thornStyles);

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
test('Nightthorn is light, and every style has its own look, picture and colours',()=>{
  assert.ok(thorns.length>=8);
  const body=thornAxe().children[0].geometry,keys=new Set();
  for(const key of ['position','normal','aura','bary'])assert.ok(body.attributes[key].array.every(Number.isFinite),key);
  assert.ok(body.attributes.position.count/3<10000,'triangles '+body.attributes.position.count/3);
  body.computeBoundingBox();const size=body.boundingBox.getSize(new T.Vector3());
  assert.ok(size.y>1&&size.y<1.25,'length '+size.y);
  // Ahead of the player is -x on a held tool.
  assert.ok(body.boundingBox.min.x<-.3&&body.boundingBox.max.x<.15,'the spike points ahead');
  for(const id of thorns){
    const axe=thornAxe(id),s=thornStyles[id];
    assert.equal(axe.children[0].geometry,body);assert.equal(axe.name,'adminAxe');assert.equal(axe.userData.style,id);assert.equal(axe.userData.sound,'thorn');
    keys.add(axe.children[0].material.customProgramCacheKey());
    assert.equal(s.crystal.length,3);assert.equal(s.vine.length,2);assert.equal(s.bud.length,2);assert.ok(s.hit.length>=4);
    assert.ok(existsSync(new URL('shop/'+id+'.webp',stride)),id+' picture');assert.match(id,/^[a-z0-9-]{1,40}$/);
  }
  assert.equal(keys.size,thorns.length);assert.equal(new Set(thorns.map(id=>thornStyles[id].name)).size,thorns.length);
});
test('Frostfang is light, and every style has its own look, picture and colours',()=>{
  assert.ok(frosts.length>=8);
  const body=frostAxe().children[0].geometry,keys=new Set();
  for(const key of ['position','normal','aura'])assert.ok(body.attributes[key].array.every(Number.isFinite),key);
  assert.ok(body.attributes.position.count/3<10000,'triangles '+body.attributes.position.count/3);
  body.computeBoundingBox();const size=body.boundingBox.getSize(new T.Vector3());
  assert.ok(size.y>.85&&size.y<1.1,'length '+size.y);
  assert.ok(body.boundingBox.min.x<-.25&&body.boundingBox.max.x<.2,'the big blade faces ahead');
  for(const id of frosts){
    const axe=frostAxe(id),s=frostStyles[id];
    assert.equal(axe.children[0].geometry,body);assert.equal(axe.userData.style,id);assert.equal(axe.userData.sound,'frost');assert.equal(axe.userData.oneHand,true);
    keys.add(axe.children[0].material.customProgramCacheKey());
    for(const [key,n] of [['wood',2],['wrap',2],['steel',3],['ice',3]])assert.equal(s[key].length,n);assert.ok(s.hit.length>=4);
    assert.ok(existsSync(new URL('shop/'+id+'.webp',stride)),id+' picture');assert.match(id,/^[a-z0-9-]{1,40}$/);
  }
  assert.equal(keys.size,frosts.length);assert.equal(new Set(frosts.map(id=>frostStyles[id].name)).size,frosts.length);
});
test('hits freeze only the axe that hit, build up, then melt back to steel',()=>{
  const a=frostAxe(),b=frostAxe(),later=()=>performance.now()/1000+hold+melt+.1;
  assert.notEqual(a.children[0].material,b.children[0].material);
  assert.equal(b.userData.charge(later()),0);
  a.userData.struck();const t=performance.now()/1000;
  assert.ok(a.userData.charge(t+.2)>=.75);assert.equal(a.userData.charge(later()),0);
  assert.ok(chargeAt(1,hold*.9)===1&&chargeAt(1,hold+melt/2)>.3&&chargeAt(1,hold+melt)===0);
});
test('all are and never on sale',()=>{
  const code=read('catalog.mjs');
  assert.match(code,/add\("tool", id, name, null, null\)/);assert.match(code,/admin: true/);
  assert.match(read('locker.mjs'),/owned=id=>catalog\.get\(id\)\?\.admin\?staff:/);
});
test('a hit flashes in the style colours, clears by itself and can be repeated',()=>{
  const scene=new T.Scene(),hit=championHit(scene),camera=new T.PerspectiveCamera(),at=new T.Vector3(1,2,3);
  const look=()=>hit.group.children.map(m=>m.material.uniforms.color.value.getHex()).join();
  const first=look();
  hit.update(.016,camera);hit.update(.016,camera);assert.equal(hit.group.visible,false);
  for(const id of [...ids,ids[0]]){
    hit.play(at,axeStyles[id].hit);hit.update(.02,camera);
    assert.equal(look()===first,id===ids[0],id);
    assert.ok(hit.live&&hit.group.visible);assert.ok(hit.group.position.equals(at));
    for(let t=0;t<flareTime+.05;t+=.02)hit.update(.02,camera);
    assert.equal(hit.group.visible,false);
  }
});
test('its sounds are short, clean recordings that start right away',()=>{
  for(const [tool,name,longest] of [['champion','hit',1.2],['champion','swing',.8],['thorn','hit',.8],['thorn','swing',.4],['frost','hit',.9],['frost','swing',.4]]){
    const b=readFileSync(new URL('shop/'+tool+'-'+name+'.wav',stride));
    assert.equal(b.toString('latin1',0,4)+b.toString('latin1',8,12),'RIFFWAVE');
    const rate=b.readUInt32LE(24),x=new Int16Array(b.buffer.slice(b.byteOffset+44,b.byteOffset+b.length));
    assert.ok(x.length/rate>.2&&x.length/rate<longest,name+' length');
    const peak=x.reduce((m,v)=>Math.max(m,Math.abs(v)),0)/32767;
    assert.ok(peak>.5&&peak<.95,name+' peak '+peak);
    assert.ok(Math.abs(x.at(-1))<200,name+' fades out');
    if(name==='hit')assert.ok(x.slice(0,rate*.04).some(v=>Math.abs(v)>16000),'the hit lands at once');
  }
});
