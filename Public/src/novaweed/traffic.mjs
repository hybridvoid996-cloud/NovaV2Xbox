// Nova Weed traffic: moving cars with real collision boxes, a seated driver, braking for you, people and the
// car ahead, and a side window you can shoot out (the driver dies and the car rolls to a stop).
import * as THREE from '/vendor/three/three.module.min.js';
import {makePerson,randomLook,animatePerson} from './people.mjs?v=39';
import {setModelPose} from './models.mjs?v=13';
import {EXT} from './world.mjs?v=39';

export function createTraffic(G,{scene,world,player,fx,sfx}){
 const cars=world.cars;
 cars.forEach((c,i)=>{
  c.cruise=Math.abs(c.speed);c.dir=Math.sign(c.speed)||1;c.v=c.cruise;
  const len=c.g.userData.len||4.4,big=len>7;c.len=len;c.wid=big?2.6:2;
  c.col={minX:0,maxX:0,minZ:0,maxZ:0,h:big?3:1.55,car:c};world.colliders.push(c.col);
  const d=makePerson(randomLook(5000+i*37));setModelPose(d,'sit');
  d.position.set(big?.75:.42,big?.55:.12,big?len/2-1.7:.1);d.scale.setScalar(.95);c.g.add(d);c.driver=d;
 });
 // anything in the lane just ahead of a car makes it brake
 function blocked(c,fx,fz,px,pz){
  const look=c.len/2+10;
  const ahead=(x,z,r)=>{const dx=x-px,dz=z-pz,along=dx*fx+dz*fz,lat=Math.abs(-dx*fz+dz*fx);return along>0&&along<look&&lat<r};
  if(!G.driving&&ahead(player.pos.x,player.pos.z,1.7))return true;
  const d=G.rides?.drive;if(d&&ahead(d.pos.x,d.pos.z,2.3))return true;
  for(const n of G.npcs)if(!n.dead&&ahead(n.g.position.x,n.g.position.z,1.3))return true;
  for(const o of G.police)if(!o.dead&&o.g.visible&&ahead(o.g.position.x,o.g.position.z,1.3))return true;
  for(const o of cars){if(o===c)continue;const ox=o.g.position.x,oz=o.g.position.z;if(ahead(ox,oz,1.5)&&Math.hypot(ox-px,oz-pz)<c.len/2+o.len/2+3.5)return true}
  return false;
 }
 function update(dt,t){
  for(const c of cars){
   const lane=c.lane*c.dir,fx=c.axis==='x'?c.dir:0,fz=c.axis==='z'?c.dir:0;
   const px=c.axis==='z'?c.road+lane:c.pos,pz=c.axis==='z'?c.pos:c.road+lane;
   const want=c.dead?0:blocked(c,fx,fz,px,pz)?0:c.cruise;
   c.v+=want>c.v?Math.min(want-c.v,4*dt):Math.max(want-c.v,-(c.dead?3:14)*dt);
   c.pos+=c.v*c.dir*dt;if(c.pos>EXT-5)c.pos=-(EXT-5);if(c.pos<-(EXT-5))c.pos=EXT-5;
   if(c.axis==='z'){c.g.position.set(c.road+lane,0,c.pos);c.g.rotation.y=c.dir>0?0:Math.PI}else{c.g.position.set(c.pos,0,c.road+lane);c.g.rotation.y=c.dir>0?Math.PI/2:-Math.PI/2}
   const u=c.g.userData;if(u.wheels)for(const w of u.wheels)w.rotation.x+=c.v*dt/(u.wr||.35);
   const hl=c.len/2,hw=c.wid/2,x=c.g.position.x,z=c.g.position.z;
   if(c.axis==='z'){c.col.minX=x-hw;c.col.maxX=x+hw;c.col.minZ=z-hl;c.col.maxZ=z+hl}else{c.col.minX=x-hl;c.col.maxX=x+hl;c.col.minZ=z-hw;c.col.maxZ=z+hw}
   // a car that still rolls into you knocks you down
   if(!G.driving&&c.v>3){const p=player.pos;if(p.x>c.col.minX-.35&&p.x<c.col.maxX+.35&&p.z>c.col.minZ-.35&&p.z<c.col.maxZ+.35){G.action?.hurtPlayer?.(Math.min(60,c.v*4));sfx.crash?.(.4);c.v=0}}
   if(c.driver)animatePerson(c.driver,t,0);
  }
 }
 // A bullet that hits a car at window height breaks the glass and kills the driver.
 function shoot(c,point){
  if(c.dead||point.y<.8||point.y>c.col.h)return false;
  c.dead=true;sfx.crash?.(.35);
  c.g.traverse(o=>{if(!o.isMesh||o===c.driver)return;const fix=m=>/window/i.test(m.name)?Object.assign(m.clone(),{transparent:true,opacity:.12,depthWrite:false}):m;o.material=Array.isArray(o.material)?o.material.map(fix):fix(o.material)});
  for(let i=0;i<10;i++)fx?.emit({x:point.x+(Math.random()-.5)*.4,y:point.y+(Math.random()-.5)*.3,z:point.z+(Math.random()-.5)*.4,vx:(Math.random()-.5)*2.4,vy:.5+Math.random()*1.5,vz:(Math.random()-.5)*2.4,size:.12,grow:.1,life:.6,alpha:.8,color:'#dff3ff',drag:1.2,rise:-3});
  if(c.driver){setModelPose(c.driver,'dead');c.driver.rotation.x=.55;c.driver.rotation.z=.3}
  G.raiseWanted?.(2,'you shot a driver');G.S.stats.kos=(G.S.stats.kos||0)+1;
  // the car is parked for good after it stops; it comes back later down the road with a new driver
  setTimeout(()=>{if(!c.dead)return;c.dead=false;c.pos=c.pos>0?-(EXT-5):EXT-5;c.g.traverse(o=>{if(o.isMesh&&o!==c.driver){const fix=m=>m.transparent&&/window/i.test(m.name)?Object.assign(m.clone(),{transparent:false,opacity:1,depthWrite:true}):m;o.material=Array.isArray(o.material)?o.material.map(fix):fix(o.material)}});if(c.driver){c.driver.rotation.set(0,0,0);setModelPose(c.driver,'sit')}},60000);
  return true;
 }
 const api={update,shoot};G.traffic=api;return api;
}
