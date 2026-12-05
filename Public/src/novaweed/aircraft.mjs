// Nova Weed aircraft: an airfield on the north coast with a runway, hangar, helipad and windsock.
// Fly the helicopter (built here) or the small plane (Quaternius "Airplane pack", CC0). An airliner circles overhead.
import * as THREE from '/vendor/three/three.module.min.js';
import {FBXLoader} from '/vendor/three/addons/loaders/FBXLoader.js';
import {heightAt,clampToIsland} from './env.mjs?v=39';

export const AIRFIELD={x:0,z:-200,len:210,w:26};
const BASE='/content/novaweed/planes/';
const PLANE_COLORS={body:'#f2f1ec',bottom:'#c0392b',windows:'#18202b',material:'#2b2d33'};
function colorPlane(root,tint={}){root.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;const mk=m=>{const n=(m.name||'').toLowerCase().replace(/[^a-z]/g,'');const c=tint[n]||PLANE_COLORS[n]||PLANE_COLORS[Object.keys(PLANE_COLORS).find(k=>n.startsWith(k))]||'#d9dde3';const glass=/window/.test(n);return new THREE.MeshStandardMaterial({name:m.name,color:c,roughness:glass?.1:.4,metalness:glass?.5:.25})};o.material=Array.isArray(o.material)?o.material.map(mk):mk(o.material)})}
// Scale a loaded model so its length along z is `len`, centred, wheels on y=0, nose toward +z.
function fitModel(root,len){root.updateMatrixWorld(true);const b=new THREE.Box3();root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))}});const s=b.getSize(new THREE.Vector3()),k=len/s.z;root.scale.multiplyScalar(k);const c=b.getCenter(new THREE.Vector3());root.position.set(-c.x*k,-b.min.y*k,-c.z*k);const g=new THREE.Group();g.add(root);return g}

// ---------- helicopter, built from primitives ----------
function helicopterModel(){
 const g=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color:'#1f6f4a',metalness:.45,roughness:.32}),white=new THREE.MeshStandardMaterial({color:'#f2f1ec',metalness:.3,roughness:.35}),dark=new THREE.MeshStandardMaterial({color:'#1b1d21',roughness:.5,metalness:.4});
 const glass=new THREE.MeshStandardMaterial({color:'#9fc6dc',transparent:true,opacity:.45,roughness:.05,metalness:.5,depthWrite:false});
 const body=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),paint);body.scale.set(1.15,1.05,1.9);body.position.set(0,1.45,0);
 const belly=new THREE.Mesh(new THREE.SphereGeometry(1,24,12,0,Math.PI*2,Math.PI/2,Math.PI/2),white);belly.scale.set(1.16,.7,1.92);belly.position.set(0,1.42,0);
 const canopy=new THREE.Mesh(new THREE.SphereGeometry(1,24,16,0,Math.PI*2,0,Math.PI*.55),glass);canopy.scale.set(1.02,.95,1.15);canopy.position.set(0,1.55,.9);canopy.rotation.x=.35;
 const boom=new THREE.Mesh(new THREE.CylinderGeometry(.16,.34,4.6,14).rotateX(Math.PI/2),paint);boom.position.set(0,1.75,-3.6);
 const fin=new THREE.Mesh(new THREE.BoxGeometry(.1,1.3,.9),paint);fin.position.set(0,2.35,-5.7);fin.rotation.x=-.3;
 const stab=new THREE.Mesh(new THREE.BoxGeometry(1.6,.07,.5),paint);stab.position.set(0,1.8,-5.3);
 const mast=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,.55,10),dark);mast.position.set(0,2.7,0);
 const rotor=new THREE.Group();rotor.position.set(0,2.98,0);for(let i=0;i<4;i++){const blade=new THREE.Mesh(new THREE.BoxGeometry(.28,.04,5.6),dark);blade.position.z=2.8;const arm=new THREE.Group();arm.rotation.y=i*Math.PI/2;arm.add(blade);rotor.add(arm)}rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.12,12),dark));
 const tail=new THREE.Group();tail.position.set(.16,2.5,-5.85);for(let i=0;i<2;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(.04,1.1,.14),dark);b.rotation.x=i*Math.PI/2;tail.add(b)}
 for(const sx of [-1,1]){const skid=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,3.6,8).rotateX(Math.PI/2),dark);skid.position.set(sx*1.05,.1,.1);g.add(skid);for(const sz of [-.9,.9]){const strut=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.9,6),dark);strut.position.set(sx*.95,.5,sz);strut.rotation.z=sx*.25;g.add(strut)}}
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(2.34,.14,1.6),white);stripe.position.set(0,1.95,-.4);
 g.add(body,belly,canopy,boom,fin,stab,mast,rotor,tail,stripe);g.traverse(o=>{if(o.isMesh&&o.material!==glass){o.castShadow=true}});
 g.userData={rotor,tail};return g;
}

export function createAircraft(G,{scene,camera,player,world,sfx,engine,h,hud}){
 const A=AIRFIELD;const loader=new FBXLoader();
 // ---------- airfield ----------
 const runTex=(()=>{const c=document.createElement('canvas');c.width=64;c.height=512;const x=c.getContext('2d');x.fillStyle='#3a3c40';x.fillRect(0,0,64,512);for(let i=0;i<9000;i++){x.fillStyle=Math.random()<.5?'rgba(255,255,255,.05)':'rgba(0,0,0,.08)';x.fillRect(Math.random()*64,Math.random()*512,1,1)}x.fillStyle='#f2f2ee';for(let y=20;y<512;y+=64)x.fillRect(30,y,4,34);x.fillRect(2,0,3,512);x.fillRect(59,0,3,512);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,6);t.anisotropy=8;return t})();
 const run=new THREE.Mesh(new THREE.PlaneGeometry(A.w,A.len).rotateX(-Math.PI/2).rotateY(Math.PI/2),new THREE.MeshStandardMaterial({map:runTex,roughness:.9}));run.position.set(A.x,.04,A.z);run.receiveShadow=true;scene.add(run);
 for(const end of [-1,1])for(let i=0;i<8;i++){const bar=new THREE.Mesh(new THREE.PlaneGeometry(6,1).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:'#f2f2ee'}));bar.position.set(A.x+end*(A.len/2-6),.05,A.z-9.5+i*2.7);scene.add(bar)}
 // hangar with a rounded roof
 const hx=A.x-60,hz=A.z+22,steel=new THREE.MeshStandardMaterial({color:'#9aa2ab',metalness:.6,roughness:.45});
 const shell=new THREE.Mesh(new THREE.CylinderGeometry(9,9,22,24,1,true,-Math.PI/2,Math.PI).rotateZ(Math.PI/2).rotateY(Math.PI/2),steel);shell.position.set(hx,0,hz);shell.material.side=THREE.DoubleSide;shell.castShadow=true;scene.add(shell);
 const back=new THREE.Mesh(new THREE.CircleGeometry(9,24,0,Math.PI),steel);back.position.set(hx,0,hz+11);back.rotation.y=Math.PI;scene.add(back);
 world.colliders.push({minX:hx-9.2,maxX:hx-8,minZ:hz-11,maxZ:hz+11,h:6},{minX:hx+8,maxX:hx+9.2,minZ:hz-11,maxZ:hz+11,h:6},{minX:hx-9,maxX:hx+9,minZ:hz+10.6,maxZ:hz+11.2,h:8});
 // helipad
 const padX=A.x+55,padZ=A.z+22;const pc=document.createElement('canvas');pc.width=pc.height=256;{const x=pc.getContext('2d');x.fillStyle='#43464c';x.beginPath();x.arc(128,128,126,0,7);x.fill();x.strokeStyle='#f2c230';x.lineWidth=10;x.beginPath();x.arc(128,128,100,0,7);x.stroke();x.fillStyle='#f2f2ee';x.font='900 150px Segoe UI, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('H',128,136)}
 const padT=new THREE.CanvasTexture(pc);padT.colorSpace=THREE.SRGBColorSpace;const pad=new THREE.Mesh(new THREE.CircleGeometry(8,40).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:padT,transparent:true,roughness:.8}));pad.position.set(padX,.06,padZ);scene.add(pad);
 // windsock
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,6,8),new THREE.MeshStandardMaterial({color:'#e8e8ea'}));pole.position.set(A.x+30,3,A.z+16);scene.add(pole);
 const sock=new THREE.Mesh(new THREE.CylinderGeometry(.35,.12,1.8,12,1,true).rotateZ(Math.PI/2),new THREE.MeshStandardMaterial({color:'#ff6a1a',side:THREE.DoubleSide}));sock.position.set(A.x+30.9,5.8,A.z+16);scene.add(sock);

 // ---------- the aircraft ----------
 const crafts=[];
 const heli=helicopterModel();heli.position.set(padX,0,padZ);heli.rotation.y=Math.PI;scene.add(heli);crafts.push({kind:'heli',g:heli,name:'Nova Helicopter',home:{x:padX,z:padZ,yaw:Math.PI}});
 const planeHome={x:A.x-A.len/2+18,z:A.z,yaw:Math.PI/2};
 const planeSlot={kind:'plane',g:null,name:'Skylark plane',home:planeHome};crafts.push(planeSlot);
 loader.loadAsync(BASE+'smallplane.fbx').then(root=>{colorPlane(root);const g=fitModel(root,8.8);g.position.set(planeHome.x,0,planeHome.z);g.rotation.y=planeHome.yaw;scene.add(g);planeSlot.g=g;g.traverse(o=>{if(/^plane$/i.test(o.name)||/prop/i.test(o.name))planeSlot.prop=o})}).catch(e=>console.warn('[novaweed] plane model unavailable',e));
 // airliner flying a wide loop high over the island
 let liner=null;loader.loadAsync(BASE+'commercial.fbx').then(root=>{colorPlane(root,{materialten:'#f2f1ec'});liner=fitModel(root,38);scene.add(liner)}).catch(()=>{});

 // ---------- flying ----------
 let fly=null;const v=new THREE.Vector3(),hudBox=h('div',{class:'nw-speedo',hidden:true});hud.append(hudBox);
 const ground=(x,z)=>Math.max(0,heightAt(x,z));
 function enter(c){if(!c.g)return;fly={c,pos:c.g.position.clone(),yaw:c.g.rotation.y,pitch:0,roll:0,vel:new THREE.Vector3(),speed:0,spool:0,camPos:camera.position.clone()};
  G.driving=true;G.flying=true;player.setHeld(null);player.arms.visible=false;sfx.door();hudBox.hidden=false;engine.set('car',0)}
 function exit(force){if(!fly)return;const f=fly;const air=f.pos.y-ground(f.pos.x,f.pos.z);
  if(!force&&(air>.6||f.speed>4)){G.toast('Land first, then press E to get out.');return}
  const side=new THREE.Vector3(Math.cos(f.yaw),0,-Math.sin(f.yaw));const out=f.pos.clone().addScaledVector(side,f.c.kind==='heli'?-2.8:-4);
  player.teleport(out.x,out.z,f.yaw+Math.PI);f.c.g.position.y=ground(f.pos.x,f.pos.z);f.c.g.rotation.set(0,f.yaw,0);
  fly=null;G.driving=false;G.flying=false;engine.set(null);sfx.door();hudBox.hidden=true;G.onInventory?.()}
 function crash(why){const f=fly;G.boom?.explode(f.pos.clone(),{size:1.4});G.toast('💥 '+why,'bad');sfx.crash?.(1);G.action?.hurtPlayer?.(45);const c=f.c;exit(true);c.g.position.set(c.home.x,0,c.home.z);c.g.rotation.set(0,c.home.yaw,0)}
 function hitsBuilding(p){for(const c of world.colliders){if(c.car)continue;if(p.y<c.h&&p.x>c.minX&&p.x<c.maxX&&p.z>c.minZ&&p.z<c.maxZ)return true}return false}
 function update(dt){
  const f=fly,k=player.keys,g=f.c.g,heliMode=f.c.kind==='heli';
  const W=k.has('KeyW')||k.has('ArrowUp'),S=k.has('KeyS')||k.has('ArrowDown'),L=k.has('KeyA')||k.has('ArrowLeft'),R=k.has('KeyD')||k.has('ArrowRight'),UP=k.has('Space'),DN=k.has('ShiftLeft')||k.has('ShiftRight')||k.has('KeyC');
  const gy=ground(f.pos.x,f.pos.z);
  if(heliMode){
   f.spool=Math.min(1,f.spool+dt*.35);
   const fw=(W?1:0)-(S?1:0),turn=(L?1:0)-(R?1:0);f.yaw+=turn*1.5*dt;
   const tvx=Math.sin(f.yaw)*fw*24,tvz=Math.cos(f.yaw)*fw*24;f.vel.x+=(tvx-f.vel.x)*Math.min(1,dt*1.2);f.vel.z+=(tvz-f.vel.z)*Math.min(1,dt*1.2);
   const tvy=f.spool<.85?-3:(UP?7:DN?-6:0);f.vel.y+=(tvy-f.vel.y)*Math.min(1,dt*2);
   f.pos.addScaledVector(f.vel,dt);if(f.pos.y<gy){f.pos.y=gy;f.vel.y=Math.max(0,f.vel.y);if(gy===f.pos.y&&f.spool<.85){f.vel.x*=.8;f.vel.z*=.8}}
   f.pos.y=Math.min(170,f.pos.y);f.pitch+=(fw*.18-f.pitch)*Math.min(1,dt*3);f.roll+=(-turn*.12-f.roll)*Math.min(1,dt*3);
   if(hitsBuilding(f.pos)){f.pos.addScaledVector(f.vel,-dt*2);f.vel.multiplyScalar(-.3);sfx.crash?.(.5)}
   f.speed=Math.hypot(f.vel.x,f.vel.z);
   g.userData.rotor.rotation.y+=dt*28*f.spool;g.userData.tail.rotation.x+=dt*40*f.spool;
  }else{
   f.spool=Math.min(1,f.spool+dt*.5);
   const thr=(W?1:0)-(S?1:0);f.speed=Math.max(0,Math.min(62,f.speed+thr*14*dt-(thr<0?6*dt:0)-.6*dt));
   const air=f.pos.y-gy>.4,turn=(L?1:0)-(R?1:0);
   f.roll+=(turn*(air?.7:.0)-f.roll)*Math.min(1,dt*2.5);f.yaw+=turn*(air?.75:.45)*dt*Math.min(1,f.speed/12);
   const wantPitch=(UP?.32:0)-(DN?.3:0);const canLift=f.speed>24;
   f.pitch+=((air||canLift?wantPitch:0)-f.pitch)*Math.min(1,dt*2);if(!air&&f.pitch<0)f.pitch=0;
   const fwd=new THREE.Vector3(Math.sin(f.yaw)*Math.cos(f.pitch),Math.sin(f.pitch),Math.cos(f.yaw)*Math.cos(f.pitch));
   let vy=fwd.y*f.speed;if(air&&f.speed<22)vy-=(22-f.speed)*1.2;   // stall: the nose drops and you sink
   f.vel.set(fwd.x*f.speed,vy,fwd.z*f.speed);const prevVy=f.vel.y;f.pos.addScaledVector(f.vel,dt);
   if(f.pos.y<gy){if(prevVy<-9||Math.abs(f.roll)>.5){crash('You crashed the plane!');return {speed:0,sprint:false}}f.pos.y=gy;f.pitch=Math.max(0,f.pitch)}
   f.pos.y=Math.min(260,f.pos.y);
   if(air&&hitsBuilding(f.pos)){crash('You flew into a building!');return {speed:0,sprint:false}}
   if(f.c.prop)f.c.prop.rotation.z+=dt*60*f.spool;
  }
  clampToIsland(f.pos,140);
  g.position.copy(f.pos);g.rotation.set(0,0,0);g.rotateY(f.yaw);g.rotateX(-f.pitch);g.rotateZ(f.roll);
  // chase camera
  const dist=heliMode?11:16,ht=heliMode?4.5:5;v.set(f.pos.x-Math.sin(f.yaw)*dist,f.pos.y+ht,f.pos.z-Math.cos(f.yaw)*dist);
  f.camPos.lerp(v,Math.min(1,dt*4));camera.position.copy(f.camPos);camera.lookAt(f.pos.x,f.pos.y+1.5,f.pos.z);
  player.pos.set(f.pos.x,0,f.pos.z);
  engine.set('car',Math.min(1,heliMode?.4+f.spool*.4:f.speed/62),true);
  hudBox.replaceChildren(h('b',{},String(Math.round(f.speed*2.237))),h('small',{},'MPH · ALT '+Math.round(f.pos.y-gy)+' m'),h('span',{},f.c.name));
  return {speed:f.speed,sprint:false};
 }
 function tick(dt){
  if(liner){const t=performance.now()/1000*.035,R=330;liner.position.set(Math.cos(t)*R,210,Math.sin(t)*R);liner.rotation.y=-t;}
  sock.rotation.y=Math.sin(performance.now()/1700)*.4;
 }
 const hint=()=>fly?.c.kind==='heli'?'E get out (landed) · W/S forward/back · A/D turn · Space up · Shift down':'E get out (landed) · W/S throttle · A/D bank · Space nose up · Shift nose down';
 function interact(P){if(fly)return;for(const c of crafts){if(!c.g)continue;const p=c.g.position;P(p.x,p.z,c.kind==='heli'?4:5.5,'Fly the '+c.name,()=>enter(c))}}
 const api={update,tick,exit,interact,hint,get yaw(){return fly?.yaw??0}};G.air=api;return api;
}
