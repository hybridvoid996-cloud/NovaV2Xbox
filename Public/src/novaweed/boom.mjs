// Nova Weed explosions: a flash of light, a fireball, black smoke, falling debris, a shockwave that throws
// nearby people, and a camera shake. Used for wrecked cars, police cars and crashed aircraft.
import * as THREE from '/vendor/three/three.module.min.js';

export function createBoom(G,{scene,fx,sfx,camera,player}){
 const flash=new THREE.PointLight('#ffb050',0,40,1.6);scene.add(flash);let flashT=0;
 const chunks=[];const chunkGeo=new THREE.BoxGeometry(.25,.12,.3),chunkMat=new THREE.MeshStandardMaterial({color:'#2a2a2c',roughness:.8,metalness:.4});
 G.shake=0;
 function explode(pos,{size=1,hurtRadius=7,damage=220}={}){
  const p=pos.clone();p.y=Math.max(.6,p.y+.6);
  flash.position.copy(p);flash.intensity=80*size;flashT=.5;
  for(let i=0;i<26*size;i++){const a=Math.random()*Math.PI*2,u=Math.random()*1.2+.3;fx?.emit({x:p.x,y:p.y,z:p.z,vx:Math.cos(a)*u*4,vy:1+Math.random()*4,vz:Math.sin(a)*u*4,size:1.1*size,grow:2.6,life:.7+Math.random()*.4,alpha:.95,color:Math.random()<.5?'#ffb347':'#ff5a1a',drag:2.4,rise:1.5})}
  for(let i=0;i<30*size;i++){const a=Math.random()*Math.PI*2,u=Math.random();fx?.emit({x:p.x+Math.cos(a)*u,y:p.y+Math.random(),z:p.z+Math.sin(a)*u,vx:Math.cos(a)*u*2,vy:1.5+Math.random()*2,vz:Math.sin(a)*u*2,size:1.4*size,grow:4,life:3.5+Math.random()*2,alpha:.6,color:'#2b2a28',drag:1.2,rise:1.4})}
  for(let i=0;i<10;i++){const m=new THREE.Mesh(chunkGeo,chunkMat);m.position.copy(p);m.castShadow=true;scene.add(m);const a=Math.random()*Math.PI*2;chunks.push({m,v:new THREE.Vector3(Math.cos(a)*(4+Math.random()*6),6+Math.random()*7,Math.sin(a)*(4+Math.random()*6)),spin:new THREE.Vector3(Math.random()*9,Math.random()*9,Math.random()*9),t:4})}
  sfx.crash?.(1);sfx.shot?.(1.4);
  const d=camera.position.distanceTo(p);G.shake=Math.max(G.shake,Math.max(0,1.2-d/50)*size);
  // shockwave: people nearby get thrown, and you get hurt if you're close and not inside something
  for(const tg of G.action?.targets?.()||[]){const q=tg.g.position,dd=q.distanceTo(p);if(dd<hurtRadius){const k=1-dd/hurtRadius;tg.impulse={x:(q.x-p.x)/(dd||1)*12*k,y:6*k+2,z:(q.z-p.z)/(dd||1)*12*k};G.action.damage(tg,damage*k)}}
  const pd=player.pos.distanceTo(p);if(!G.driving&&pd<hurtRadius)G.action?.hurtPlayer?.(Math.round(70*(1-pd/hurtRadius)));
 }
 function update(dt){
  if(flashT>0){flashT-=dt;flash.intensity=Math.max(0,flash.intensity*(1-dt*6));if(flashT<=0)flash.intensity=0}
  for(let i=chunks.length-1;i>=0;i--){const c=chunks[i];c.t-=dt;c.v.y-=18*dt;c.m.position.addScaledVector(c.v,dt);if(c.m.position.y<.06){c.m.position.y=.06;c.v.multiplyScalar(.5);c.v.y=Math.abs(c.v.y)*.3}c.m.rotation.x+=c.spin.x*dt;c.m.rotation.y+=c.spin.y*dt;if(c.t<=0){scene.remove(c.m);chunks.splice(i,1)}}
  if(G.shake>0){G.shake=Math.max(0,G.shake-dt*1.6);const s=G.shake*.25;camera.position.x+=(Math.random()-.5)*s;camera.position.y+=(Math.random()-.5)*s;camera.position.z+=(Math.random()-.5)*s}
 }
 // burn a model black (wrecks)
 function char(g){g.traverse(o=>{if(!o.isMesh)return;const f=m=>{const c=m.clone();c.color=new THREE.Color('#1a1816');c.emissive=new THREE.Color('#000');c.metalness=.2;c.roughness=1;return c};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)})}
 const api={explode,update,char};G.boom=api;return api;
}
