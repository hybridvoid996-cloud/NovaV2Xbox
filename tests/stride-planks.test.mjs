import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as T from '../Public/vendor/three/three.module.min.js';

const three=new URL('../Public/vendor/three/three.module.min.js',import.meta.url).href;
const file=join(mkdtempSync(join(tmpdir(),'planks-')),'planks.mjs');
writeFileSync(file,readFileSync(new URL('../Public/stride/planks.mjs',import.meta.url),'utf8').replace('/vendor/three/three.module.min.js',three));
const {boards,boardLife}=await import(pathToFileURL(file));
const V=T.Vector3;

test('cut boards fly off the wall and clear, built boards land on it',()=>{
  const scene=new T.Scene(),loose=boards(scene),mesh=scene.getObjectByName('boards'),m=new T.Matrix4(),p=new V();
  const at=new V(2,1,4),out=new V(0,0,-1),along=new V(0,1,0);
  const where=()=>{mesh.getMatrixAt(0,m);return p.setFromMatrixPosition(m).distanceTo(at)};
  loose.add('cut',at,out,along,1,'wood',0);
  loose.update(0);assert.ok(where()<.01);
  loose.update(.2);assert.equal(mesh.count,1);assert.ok(where()>.4);
  loose.update(boardLife.cut+.01);assert.equal(mesh.count,0);assert.equal(loose.list.length,0);
  loose.add('build',at,out,along,1,'metal',1);
  loose.update(1.01);assert.ok(where()>.4);
  loose.update(1+boardLife.build-.001);assert.ok(where()<.05);
});
test('a long building run never grows past the pool',()=>{
  const loose=boards(new T.Scene());
  for(let i=0;i<400;i++)loose.add('build',new V(),new V(0,1,0),new V(1,0,0),1,'brick',0,.05);
  loose.update(0);assert.ok(loose.list.length<=64);
  loose.update(.1);assert.equal(loose.list.length,64);
});
