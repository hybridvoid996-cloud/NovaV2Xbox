// Nova Weed boats: a speedboat moored off the pier. Drive it around the island; it only goes where the water
// is deep enough, rocks on the waves, leans into turns and leaves a wake. Get out at the pier or in the shallows.
import * as THREE from '/vendor/three/three.module.min.js';
import {islandK,coastR} from './env.mjs?v=39';

const WATER_Y=-.45,isWater=(x,z)=>islandK(x,z)>1.085;

function speedboatModel(){
 const g=new THREE.Group(),white=new THREE.MeshStandardMaterial({color:'#f4f2ec',roughness:.35,metalness:.1}),hullC=new THREE.MeshStandardMaterial({color:'#1f5f8f',roughness:.3,metalness:.25});
 const dark=new THREE.MeshStandardMaterial({color:'#1b1d22',roughness:.5,metalness:.3}),seat=new THREE.MeshStandardMaterial({color:'#d9c9a8',roughness:.8});
 const glass=new THREE.MeshStandardMaterial({color:'#9fc6dc',transparent:true,opacity:.4,roughness:.05,metalness:.5,depthWrite:false});
 // hull: pointed bow, flat transom, tapering in toward the keel
 const L=6,W=2.3,shape=new THREE.Shape();shape.moveTo(0,L/2);shape.quadraticCurveTo(W*.55,L*.18,W/2,-L*.1);shape.lineTo(W/2,-L/2);shape.lineTo(-W/2,-L/2);shape.lineTo(-W/2,-L*.1);shape.quadraticCurveTo(-W*.55,L*.18,0,L/2);
 const top=new THREE.ExtrudeGeometry(shape,{depth:.55,bevelEnabled:true,bevelThickness:.06,bevelSize:.06,bevelSegments:2,curveSegments:16});top.rotateX(-Math.PI/2);
 const upper=new THREE.Mesh(top,white);upper.position.y=.35;
 const low=new THREE.ExtrudeGeometry(shape,{depth:.4,bevelEnabled:false,curveSegments:16});low.rotateX(-Math.PI/2);
 const lower=new THREE.Mesh(low,hullC);lower.scale.set(.92,1,.97);lower.position.y=-.02;
 const stripe=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:false,curveSegments:16}).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#ff3b5c',roughness:.4}));stripe.scale.set(1.01,1,1.005);stripe.position.y=.38;
 const deck=new THREE.Mesh(new THREE.BoxGeometry(W*.78,.06,L*.62),new THREE.MeshStandardMaterial({color:'#b98a5a',roughness:.7}));deck.position.set(0,.88,-L*.13);
 const shield=new THREE.Mesh(new THREE.BoxGeometry(W*.8,.55,.05),glass);shield.position.set(0,1.18,L*.08);shield.rotation.x=-.45;
 const dash=new THREE.Mesh(new THREE.BoxGeometry(.7,.55,.5),white);dash.position.set(.35,1.15,-.1);
 const wheel=new THREE.Mesh(new THREE.TorusGeometry(.16,.025,8,18),dark);wheel.position.set(.35,1.5,-.25);wheel.rotation.x=-.9;
 const seats=[[-.5,-.6],[.5,-.6],[-.5,-1.9],[.5,-1.9]].map(([x,z])=>{const s=new THREE.Mesh(new THREE.BoxGeometry(.6,.35,.6),seat);s.position.set(x,1.08,z);return s});
 const motor=new THREE.Group();motor.position.set(0,.8,-L/2-.15);
 const cowl=new THREE.Mesh(new THREE.BoxGeometry(.45,.6,.5),dark);cowl.position.y=.25;const shaft=new THREE.Mesh(new THREE.BoxGeometry(.14,.9,.2),dark);shaft.position.y=-.45;motor.add(cowl,shaft);
 const prop=new THREE.Group();prop.position.set(0,-.85,-.05);for(let i=0;i<3;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.06,.28,.02),new THREE.MeshStandardMaterial({color:'#c9ced6',metalness:.8,roughness:.25}));b.rotation.z=i*2.09;prop.add(b)}motor.add(prop);
 const rails=[-1,1].map(s=>{const r=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,L*.5,6).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:'#d9dde3',metalness:.85,roughness:.2}));r.position.set(s*W*.43,1.12,L*.22);return r});
 g.add(lower,upper,stripe,deck,shield,dash,wheel,...seats,motor,...rails);g.traverse(o=>{if(o.isMesh&&o.material!==glass)o.castShadow=true});
 g.userData={prop,len:L};return g;
}

export function createBoats(G,{scene,camera,player,fx,sfx,engine,h,hud}){
 const pz=coastR(Math.PI/2),home={x:27,z:pz+22,yaw:Math.PI};
 const boat=speedboatModel();boat.position.set(home.x,WATER_Y,home.z);boat.rotation.y=home.yaw;scene.add(boat);
 const pierPoint=new THREE.Vector3(21.6,0,pz+22);   // where you climb aboard from the pier
 let ride=null;const v=new THREE.Vector3(),fwd=new THREE.Vector3();const hudBox=h('div',{class:'nw-speedo',hidden:true});hud.append(hudBox);
 function enter(){ride={pos:boat.position.clone(),yaw:boat.rotation.y,vel:new THREE.Vector3(),speed:0,steer:0,roll:0,pitch:0,camPos:camera.position.clone(),wakeT:0};G.driving=true;G.boating=true;player.setHeld(null);player.arms.visible=false;sfx.door();hudBox.hidden=false;engine.set('moped',0)}
 function exit(force){if(!ride)return;
  const nearPier=ride.pos.distanceTo(pierPoint)<9,k=islandK(ride.pos.x,ride.pos.z);
  if(!force&&!nearPier&&k>1.13){G.toast('Get closer to the pier or the beach to get off.');return}
  if(nearPier)player.teleport(pierPoint.x,pierPoint.z,ride.yaw+Math.PI);
  else{const s=1.03/k;player.teleport(ride.pos.x*s,ride.pos.z*s,ride.yaw+Math.PI)}
  boat.position.set(ride.pos.x,WATER_Y,ride.pos.z);boat.rotation.set(0,ride.yaw,0);
  ride=null;G.driving=false;G.boating=false;engine.set(null);sfx.door();hudBox.hidden=true;G.onInventory?.()}
 function update(dt){
  const r=ride,k=player.keys;
  const thr=(k.has('KeyW')||k.has('ArrowUp')?1:0)-(k.has('KeyS')||k.has('ArrowDown')?1:0),st=(k.has('KeyA')||k.has('ArrowLeft')?1:0)-(k.has('KeyD')||k.has('ArrowRight')?1:0);
  r.speed+=(thr>0?9*(1-Math.max(0,r.speed)/27):thr<0?-7:-Math.sign(r.speed)*Math.min(Math.abs(r.speed),2.2))*dt;r.speed=Math.max(-6,Math.min(27,r.speed));
  r.steer+=(st-r.steer)*Math.min(1,dt*4);r.yaw+=r.steer*1.1*dt*Math.min(1,Math.abs(r.speed)/4)*Math.sign(r.speed||1);
  fwd.set(Math.sin(r.yaw),0,Math.cos(r.yaw));
  // water is slippery: velocity catches up with where the bow points
  r.vel.lerp(v.copy(fwd).multiplyScalar(r.speed),Math.min(1,dt*1.6));
  const nx=r.pos.x+r.vel.x*dt,nz=r.pos.z+r.vel.z*dt;
  if(isWater(nx,nz)){r.pos.x=nx;r.pos.z=nz}else{if(Math.abs(r.speed)>6)sfx.crash?.(.4);r.speed*=-.3;r.vel.multiplyScalar(-.3)}
  if(Math.hypot(r.pos.x,r.pos.z)>900){r.pos.multiplyScalar(900/Math.hypot(r.pos.x,r.pos.z))}
  const t=performance.now()/1000,sp=Math.abs(r.speed);
  r.roll+=(-r.steer*Math.min(1,sp/10)*.22-r.roll)*Math.min(1,dt*3);r.pitch+=((thr>0?.08:0)*Math.min(1,sp/8)-r.pitch)*Math.min(1,dt*2);
  boat.position.set(r.pos.x,WATER_Y+Math.sin(t*1.6)*.06+Math.min(.25,sp*.012),r.pos.z);
  boat.rotation.set(0,0,0);boat.rotateY(r.yaw);boat.rotateX(-r.pitch+Math.sin(t*1.3)*.02);boat.rotateZ(r.roll+Math.sin(t*1.1)*.025);
  boat.userData.prop.rotation.z+=dt*r.speed*3;
  // wake + spray
  r.wakeT-=dt;if(sp>3&&r.wakeT<=0){r.wakeT=.04;for(const sx of [-.9,.9]){v.set(sx,.1,-2.9);boat.localToWorld(v);fx?.emit({x:v.x,y:WATER_Y+.1,z:v.z,vx:(Math.random()-.5)*.8,vy:.6,vz:(Math.random()-.5)*.8,size:.5+sp*.02,grow:2.2,life:1.3,alpha:.5,color:'#f4fbff',drag:1.4,rise:-.3})}}
  // chase camera
  v.set(r.pos.x-Math.sin(r.yaw)*9,3.4,r.pos.z-Math.cos(r.yaw)*9);r.camPos.lerp(v,Math.min(1,dt*4));camera.position.copy(r.camPos);camera.lookAt(r.pos.x,.8,r.pos.z);
  player.pos.set(r.pos.x,0,r.pos.z);
  engine.set('moped',Math.min(1,sp/27),thr>0);
  hudBox.replaceChildren(h('b',{},String(Math.round(sp*2.237))),h('small',{},'MPH'),h('span',{},'Speedboat'));
  return {speed:sp,sprint:false};
 }
 function tick(dt){if(ride)return;const t=performance.now()/1000;boat.position.y=WATER_Y+Math.sin(t*1.4)*.05;boat.rotation.z=Math.sin(t*1.1)*.03}
 function interact(P){if(ride)return;const p=boat.position;if(player.pos.distanceTo(v.set(p.x,0,p.z))<10)P(Math.min(p.x,pierPoint.x+.3),p.z,6,'Drive the speedboat',enter)}
 const hint=()=>'E get off (near the pier or beach) · W/S throttle · A/D steer';
 const api={update,tick,exit,interact,hint,get yaw(){return ride?.yaw??0}};G.boat=api;return api;
}
