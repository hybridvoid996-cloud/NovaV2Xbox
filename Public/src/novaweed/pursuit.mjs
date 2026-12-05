// Nova Weed police pursuits: when you're wanted and driving, police cars come after you with lights and
// sirens. They ram you, shoot at your car at 3 stars, and box you in to arrest you when you stop.
// Lose them by getting far enough away; ram them hard enough and they blow up.
import * as THREE from '/vendor/three/three.module.min.js';
import {vehicleModel} from './models.mjs?v=13';
import {clampToIsland} from './env.mjs?v=39';
import {ROADS} from './world.mjs?v=39';

export function createPursuit(G,{scene,world,player,sfx}){
 const cops=[];let spawnT=2;const fwd=new THREE.Vector3(),tmp=new THREE.Vector3();
 const nearestRoad=v=>ROADS.reduce((a,r)=>Math.abs(r-v)<Math.abs(a-v)?r:a,ROADS[0]);
 const blockedAt=(x,z,r=1.2)=>world.colliders.some(c=>c.h>.6&&!c.car&&x>c.minX-r&&x<c.maxX+r&&z>c.minZ-r&&z<c.maxZ+r);
 function spawn(){
  const d=G.rides?.drive;if(!d)return;
  for(const dist of [75,95,60,110]){
   const back=new THREE.Vector3(-Math.sin(d.heading),0,-Math.cos(d.heading)),p=d.pos.clone().addScaledVector(back,dist);
   const rx=nearestRoad(p.x),rz=nearestRoad(p.z);if(Math.abs(p.x-rx)<Math.abs(p.z-rz))p.x=rx+1.8;else p.z=rz+1.8;
   clampToIsland(p,0);if(blockedAt(p.x,p.z))continue;
   const m=vehicleModel(Math.random()<.5?'cop':'cop_suv',{length:4.6});if(!m)return;
   const red=new THREE.Mesh(new THREE.BoxGeometry(.4,.12,.25),new THREE.MeshStandardMaterial({color:'#300',emissive:'#ff1a1a',emissiveIntensity:0})),blue=red.clone();blue.material=new THREE.MeshStandardMaterial({color:'#003',emissive:'#2a5cff',emissiveIntensity:0});
   const b=new THREE.Box3().setFromObject(m.g),top=b.max.y+.02;red.position.set(.3,top,-.2);blue.position.set(-.3,top,-.2);m.g.add(red,blue);
   const light=new THREE.PointLight('#ff2a2a',0,16,1.6);light.position.set(0,top+.4,0);m.g.add(light);
   m.g.position.copy(p);scene.add(m.g);
   cops.push({g:m.g,wheels:m.wheels,steer:m.steer,wr:m.wr,pos:p,heading:Math.atan2(d.pos.x-p.x,d.pos.z-p.z),speed:8,hp:120,bustT:0,shootT:2.5,red,blue,light,ramT:0});
   sfx.siren?.();return;
  }
 }
 function despawn(c){scene.remove(c.g);const i=cops.indexOf(c);if(i>=0)cops.splice(i,1)}
 function wreck(c){if(c.wreck)return;c.wreck=true;c.speed=0;G.boom?.explode(c.pos.clone(),{size:1.1});G.boom?.char(c.g);c.light.intensity=0;c.red.material.emissiveIntensity=c.blue.material.emissiveIntensity=0;
  G.toast('🚓💥 Police car destroyed!','bad');G.raiseWanted?.(3,'destroyed a police car');setTimeout(()=>despawn(c),25000)}
 function update(dt,t){
  const d=G.rides?.drive,chasing=!!(G.driving&&!G.flying&&d&&G.wanted>0);
  G.pursuitSees=false;
  if(chasing){spawnT-=dt;const alive=cops.filter(c=>!c.wreck).length;if(spawnT<=0&&alive<Math.min(3,G.wanted)){spawnT=6+Math.random()*4;spawn()}}
  for(const c of [...cops]){
   if(c.wreck){continue}
   const flash=Math.floor(t*6)%2===0;c.red.material.emissiveIntensity=flash?3:.2;c.blue.material.emissiveIntensity=flash?.2:3;c.light.color.set(flash?'#ff2a2a':'#2a5cff');c.light.intensity=6;
   if(!chasing){c.leave=(c.leave||0)+dt;if(c.leave>3){despawn(c);continue}c.speed*=1-Math.min(1,dt*.8)}
   else{
    c.leave=0;
    // aim a little ahead of where you're going
    tmp.set(Math.sin(d.heading),0,Math.cos(d.heading)).multiplyScalar(Math.max(0,d.speed)*.45).add(d.pos);
    const want=Math.atan2(tmp.x-c.pos.x,tmp.z-c.pos.z);let diff=want-c.heading;diff=Math.atan2(Math.sin(diff),Math.cos(diff));
    const dist=c.pos.distanceTo(d.pos);
    c.heading+=Math.max(-1,Math.min(1,diff*2.2))*1.9*dt*Math.min(1,Math.abs(c.speed)/5+.2);
    const target=dist<7&&Math.abs(d.speed)<3?2:dist>12?30:Math.max(4,Math.abs(d.speed)+4);
    c.speed+=Math.sign(target-c.speed)*Math.min(Math.abs(target-c.speed),(target>c.speed?11:16)*dt);
    if(dist<70)G.pursuitSees=true;
    // ramming: push both cars apart and dent your car
    if(dist<3.6){const dx=d.pos.x-c.pos.x,dz=d.pos.z-c.pos.z,dd=Math.hypot(dx,dz)||1,push=(3.6-dd)/2;d.pos.x+=dx/dd*push;d.pos.z+=dz/dd*push;c.pos.x-=dx/dd*push;c.pos.z-=dz/dd*push;
     const closing=Math.abs(c.speed-d.speed*Math.cos(diff));c.ramT-=dt;if(c.ramT<=0&&closing>4){c.ramT=.8;sfx.crash?.(Math.min(1,closing/20));d.hp=(d.hp??100)-Math.min(22,closing*1.4);c.hp-=Math.min(60,Math.abs(d.speed)*2.2);d.speed*=.6;c.speed*=.4}}
    // boxed in: stopped next to a cop for a few seconds = busted
    if(dist<5.5&&Math.abs(d.speed)<1.5){c.bustT+=dt;if(c.bustT>2.6){c.bustT=0;G.toast('🚓 Boxed in! You’re under arrest.','bad');G.rides.exit();G.arrest?.('');for(const o of [...cops])if(!o.wreck)despawn(o);return}}else c.bustT=Math.max(0,c.bustT-dt);
    // at 3 stars they shoot at your car
    if(G.wanted>=3&&dist<32){c.shootT-=dt;if(c.shootT<=0){c.shootT=1.1+Math.random()*.8;sfx.shot?.(.55);if(Math.random()<.4){d.hp=(d.hp??100)-6;G.action?.flashHurt?.()}}}
    if(dist>170){despawn(c);continue}
    if(c.hp<=0){wreck(c);continue}
   }
   fwd.set(Math.sin(c.heading),0,Math.cos(c.heading));c.pos.addScaledVector(fwd,c.speed*dt);
   // walls: slide out of buildings
   for(const col of world.colliders){if(col.h<.6||col.car)continue;const px=Math.max(col.minX,Math.min(c.pos.x,col.maxX)),pz=Math.max(col.minZ,Math.min(c.pos.z,col.maxZ)),dx=c.pos.x-px,dz=c.pos.z-pz,d2=dx*dx+dz*dz;if(d2<1.1){const dd=Math.sqrt(d2)||.001;c.pos.x+=dx/dd*(1.05-dd);c.pos.z+=dz/dd*(1.05-dd);c.speed*=.7}}
   clampToIsland(c.pos,4);
   c.g.position.copy(c.pos);c.g.rotation.y=c.heading;for(const w of c.wheels)w.rotation.x+=c.speed*dt/(c.wr||.35);for(const s of c.steer)s.rotation.y=0;
  }
 }
 // your car hitting a police car hard counts as ramming it
 const api={update,cops,wreck};G.pursuit=api;return api;
}
