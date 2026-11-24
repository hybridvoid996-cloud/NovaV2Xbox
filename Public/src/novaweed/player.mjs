// First-person player: pointer-lock look, WASD movement, sprint/jump, AABB collision, arms.
import * as THREE from '/vendor/three/three.module.min.js';
import {gunFromModel} from './models.mjs?v=13';
import {clampToIsland,heightAt,coastR} from './env.mjs?v=39';
const PIER={x0:17.4,x1:22.6,z0:0,z1:0};   // filled in on first use (the pier sits on the south beach)
const onPier=p=>{if(!PIER.z1){PIER.z0=coastR(Math.PI/2)-5;PIER.z1=coastR(Math.PI/2)+28.5}return p.x>PIER.x0&&p.x<PIER.x1&&p.z>PIER.z0&&p.z<PIER.z1};
import {baggieModel,jointModel} from './plants.mjs?v=39';

const EYE=1.65,RADIUS=.35;
// Guns built from bevelled side profiles (slide, frame, grip) plus small parts: sights, trigger
// guard, barrel, serrations, magazine. muzzle marks where shots and the flash come from.
export function gunModel(id){
 const g=new THREE.Group();
 const steel=new THREE.MeshStandardMaterial({color:'#5a606b',metalness:.85,roughness:.28}),dark=new THREE.MeshStandardMaterial({color:'#1d1f24',roughness:.55,metalness:.3}),
  grip=new THREE.MeshStandardMaterial({color:'#2a2622',roughness:.9}),accent=new THREE.MeshStandardMaterial({color:id==='gun_smg'?'#5dff8a':'#c9a24a',metalness:.6,roughness:.3,emissive:id==='gun_smg'?'#1f7a3a':'#000',emissiveIntensity:.6});
 // side profile [forward, up] extruded across the gun's width; forward points at -z
 const prof=(pts,w,m,bev=.003)=>{const s=new THREE.Shape();s.moveTo(-pts[0][0],pts[0][1]);for(const p of pts.slice(1))s.lineTo(-p[0],p[1]);s.closePath();
  const geo=new THREE.ExtrudeGeometry(s,{depth:w-bev*2,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:2});geo.translate(0,0,-(w-bev*2)/2);geo.rotateY(-Math.PI/2);const o=new THREE.Mesh(geo,m);g.add(o);return o};
 const box=(m,w,h,d,x,y,f,rx=0)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);b.position.set(x,y,-f);b.rotation.x=rx;g.add(b);return b};
 const cyl=(m,r,l,y,f,r2=r)=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(r2,r,l,12).rotateX(Math.PI/2),m);c.position.set(0,y,-f);g.add(c);return c};
 const guard=(y,f,r=.021)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(r,.0035,6,14,Math.PI).rotateZ(Math.PI).rotateY(Math.PI/2),dark);t.position.set(0,y,-f);g.add(t)};
 let muzzleF;
 if(id==='gun_smg'){
  prof([[-.15,-.022],[.1,-.022],[.1,.028],[.085,.044],[-.15,.044]],.044,steel);                      // receiver
  cyl(dark,.019,.13,.012,.165);for(let i=0;i<4;i++)cyl(steel,.021,.008,.012,.115+i*.03);           // barrel shroud + rings
  cyl(dark,.009,.03,.012,.24);                                                                     // muzzle
  prof([[.0,-.022],[.045,-.022],[.06,-.17],[.02,-.175]],.03,dark);                                   // curved magazine
  prof([[-.13,-.022],[-.075,-.022],[-.095,-.12],[-.15,-.115]],.034,grip);                            // pistol grip
  guard(-.024,-.045,.024);box(dark,.006,.02,.006,0,-.035,-.045,.3);
  box(accent,.03,.008,.2,0,.049,-.02);box(dark,.008,.016,.01,0,.058,.07);box(dark,.02,.016,.01,0,.058,-.12);   // top rail + sights
  for(const s of [-1,1])box(steel,.006,.006,.09,s*.014,.02,-.195);box(dark,.036,.055,.012,0,.008,-.245);           // wire stock + butt plate
  box(dark,.02,.05,.022,0,-.05,.075,.25);                                                                      // foregrip
  box(dark,.005,.016,.05,.024,.02,-.02);                                                                       // charging handle
  muzzleF=.26;
 }else{
  prof([[-.095,0],[.095,0],[.095,.032],[.086,.041],[-.086,.041],[-.095,.033]],.033,steel);           // slide
  prof([[-.092,-.026],[.088,-.026],[.095,-.012],[.095,0],[-.095,0]],.03,dark);                       // frame + dust cover
  prof([[-.095,-.026],[-.04,-.026],[-.058,-.13],[-.118,-.124]],.031,grip);                           // grip
  box(accent,.033,.05,.03,0,-.075,-.078,.22);                                                        // grip panel
  guard(-.027,-.012);box(dark,.006,.018,.006,0,-.036,-.014,.3);                                      // trigger guard + trigger
  cyl(dark,.0085,.016,.018,.1);cyl(steel,.0115,.006,.018,.094);                                      // barrel + bushing
  box(dark,.006,.008,.01,0,.046,.085);box(dark,.02,.009,.008,0,.046,-.086);box(steel,.008,.009,.01,0,.046,-.086);   // sights
  for(let i=0;i<5;i++)for(const s of [-1,1])box(dark,.002,.026,.004,s*.0172,.022,-.05-i*.008);     // rear serrations
  box(dark,.002,.014,.04,.0172,.03,.02);                                                             // ejection port
  box(dark,.012,.012,.02,0,.012,-.1,.4);                                                             // hammer
  box(dark,.03,.008,.045,0,-.132,-.09,.22);                                                          // magazine base
  muzzleF=.112;
 }
 const muzzle=new THREE.Object3D();muzzle.position.set(0,id==='gun_smg'?.012:.018,-muzzleF);g.add(muzzle);
 const fm=new THREE.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 const flash=new THREE.Group();for(let i=0;i<3;i++){const p=new THREE.Mesh(new THREE.PlaneGeometry(.13,.05),fm);p.rotation.z=i*Math.PI/3;flash.add(p)}flash.add(new THREE.Mesh(new THREE.PlaneGeometry(.06,.06),fm));flash.position.copy(muzzle.position);flash.visible=false;g.add(flash);
 g.userData={muzzle,flash};g.traverse(o=>{if(o.isMesh)o.renderOrder=10});return g;
}
// Curl a first-person hand into a fist (k=1) or open it again (k=0).
function fist(arm,k){const u=arm.userData;if(!u?.joints)return;
 for(const [j1,j2,j3] of u.joints){j1.rotation.x=-.18-1.5*k;j2.rotation.x=-.22-1.65*k;if(j3)j3.rotation.x=-.12-1.2*k}
 const t=u.thumbJoint;t.rotation.y=u.thumbRy+u.side*.75*k;t.rotation.x=-.25-.35*k;u.thumbTip.rotation.x=-.2-.9*k}
// A box whose corners are pushed out into a smooth rounded slab (superellipsoid), for palms.
function roundedSlab(seg=10,p=3.2){const g=new THREE.BoxGeometry(2,2,2,seg,seg,seg),a=g.attributes.position,v=new THREE.Vector3();
 for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);const n=Math.pow(Math.pow(Math.abs(v.x),p)+Math.pow(Math.abs(v.y),p)+Math.pow(Math.abs(v.z),p),1/p);v.divideScalar(n||1);a.setXYZ(i,v.x,v.y,v.z)}
 g.computeVertexNormals();return g}
// Fishing rod: dark tapered blank with line guides, cork grip and a spinning reel; the tip carries the line.
function rodModel(){
 const g=new THREE.Group(),dark=new THREE.MeshStandardMaterial({color:'#1d1f24',roughness:.35,metalness:.35}),chrome=new THREE.MeshStandardMaterial({color:'#c9ced6',metalness:.85,roughness:.25});
 const blank=new THREE.Mesh(new THREE.CylinderGeometry(.005,.015,1.45,8),dark);blank.position.y=.82;
 const cork=new THREE.Mesh(new THREE.CylinderGeometry(.02,.022,.26,12),new THREE.MeshStandardMaterial({color:'#b98a5a',roughness:.9}));cork.position.y=.05;
 const reel=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,.034,16).rotateZ(Math.PI/2),chrome);reel.position.set(.04,.24,0);
 const foot=new THREE.Mesh(new THREE.BoxGeometry(.04,.012,.02),chrome);foot.position.set(.02,.24,0);
 for(let i=1;i<=4;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.012-i*.0015,.002,6,10),chrome);ring.position.set(.012,.25+i*.3,0);ring.rotation.y=Math.PI/2;g.add(ring)}
 const tip=new THREE.Object3D();tip.position.y=1.55;g.add(blank,cork,reel,foot,tip);
 g.rotation.x=-.95;g.position.set(0,-.05,.1);g.traverse(o=>{if(o.isMesh)o.renderOrder=10});g.userData.tip=tip;return g;
}
export class Player{
 constructor(camera,dom,colliders,settings){
  this.camera=camera;this.dom=dom;this.colliders=colliders;this.settings=settings;
  this.pos=new THREE.Vector3(0,0,0);this.vel=new THREE.Vector3();this.yaw=0;this.pitch=0;this.onGround=true;
  this.keys=new Set();this.enabled=false;this.speedMul=1;this.jumpMul=1;this.bobT=0;this.stamina=1;
  this.arms=this.buildArms();camera.add(this.arms);
  addEventListener('keydown',e=>{if(!this.enabled)return;this.keys.add(e.code);if(e.code==='Space'&&this.onGround){this.vel.y=5.2*this.jumpMul*(this.board?(this.boardStats?.jump||1):1);this.onGround=false}});
  addEventListener('keyup',e=>this.keys.delete(e.code));
  addEventListener('blur',()=>this.keys.clear());
  document.addEventListener('mousemove',e=>{if(!this.enabled||document.pointerLockElement!==this.dom)return;const s=.0022*(this.settings.sensitivity||1);this.yaw-=e.movementX*s;this.pitch-=e.movementY*s*(this.settings.invertY?-1:1);this.pitch=Math.max(-1.5,Math.min(1.5,this.pitch))});
 }
 buildArms(){
  const g=new THREE.Group();const skin=new THREE.MeshStandardMaterial({color:'#e2b48c',roughness:.6});
  this.skinMat=skin;
  this.sleeveMat=new THREE.MeshStandardMaterial({color:'#e9e9ee',roughness:.92});
  const cuffMat=new THREE.MeshStandardMaterial({color:'#f1efe9',roughness:.85}),nailMat=new THREE.MeshStandardMaterial({color:'#f0cdb8',roughness:.35});
  const palmGeo=roundedSlab();
  const seg=(r1,r2,l)=>{const c=new THREE.CylinderGeometry(r2,r1,l,12,1).rotateX(-Math.PI/2);c.translate(0,0,-l/2);return c};
  const knuckle=r=>new THREE.SphereGeometry(r,12,8);
  // index, middle, ring, little: [x offset, proximal, middle, tip, radius]
  const FINGERS=[[.034,.044,.028,.024,.0128],[.011,.05,.032,.026,.0132],[-.012,.046,.03,.024,.0126],[-.033,.036,.022,.02,.0112]];
  const arm=(x)=>{const a=new THREE.Group(),side=x<0?-1:1;
   // sleeve with two soft folds and a cuff
   const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.078,.4,6,14).rotateX(Math.PI/2),this.sleeveMat);sleeve.position.z=.13;
   for(const z of [.02,.2]){const fold=new THREE.Mesh(new THREE.TorusGeometry(.079,.008,6,18),this.sleeveMat);fold.position.z=z;a.add(fold)}
   const cuff=new THREE.Mesh(new THREE.CylinderGeometry(.082,.082,.045,16).rotateX(Math.PI/2),cuffMat);cuff.position.z=-.1;
   // forearm and wrist
   const fore=new THREE.Mesh(seg(.05,.04,.1),skin);fore.position.z=-.1;
   const wrist=new THREE.Mesh(knuckle(.041),skin);wrist.scale.set(1.15,.8,1);wrist.position.z=-.195;
   // palm: a rounded slab, wider at the knuckles
   const palm=new THREE.Mesh(palmGeo,skin);palm.scale.set(.05,.019,.048);palm.position.set(0,-.002,-.24);
   const heel=new THREE.Mesh(palmGeo,skin);heel.scale.set(.043,.021,.03);heel.position.set(side*.006,-.004,-.212);
   const fingers=new THREE.Group();fingers.position.set(0,0,-.282);const joints=[];
   for(const [fx,l1,l2,l3,r] of FINGERS){
    const j1=new THREE.Group();j1.position.set(-fx*side,.002,0);
    j1.add(new THREE.Mesh(knuckle(r*1.12),skin));const p1=new THREE.Mesh(seg(r,r*.93,l1),skin);j1.add(p1);
    const j2=new THREE.Group();j2.position.z=-l1;j1.add(j2);j2.add(new THREE.Mesh(knuckle(r*.95),skin));j2.add(new THREE.Mesh(seg(r*.93,r*.86,l2),skin));
    const j3=new THREE.Group();j3.position.z=-l2;j2.add(j3);j3.add(new THREE.Mesh(knuckle(r*.88),skin));j3.add(new THREE.Mesh(seg(r*.86,r*.78,l3),skin));
    const tip=new THREE.Mesh(knuckle(r*.8),skin);tip.position.z=-l3;j3.add(tip);
    const nail=new THREE.Mesh(knuckle(1),nailMat);nail.scale.set(r*.72,r*.22,r*.95);nail.position.set(0,r*.62,-l3+r*.35);j3.add(nail);
    fingers.add(j1);joints.push([j1,j2,j3]);
   }
   // thumb: comes off the inner side of the palm, angled forward and in
   const thumb=new THREE.Group();thumb.position.set(-side*.046,-.004,-.222);
   const thumbRy=-side*.62;thumb.rotation.y=thumbRy;
   thumb.add(new THREE.Mesh(knuckle(.017),skin));thumb.add(new THREE.Mesh(seg(.0165,.015,.036),skin));
   const thumbTip=new THREE.Group();thumbTip.position.z=-.036;thumb.add(thumbTip);thumbTip.add(new THREE.Mesh(knuckle(.0152),skin));thumbTip.add(new THREE.Mesh(seg(.015,.013,.028),skin));
   const tt=new THREE.Mesh(knuckle(.013),skin);tt.position.z=-.028;thumbTip.add(tt);
   const tn=new THREE.Mesh(knuckle(1),nailMat);tn.scale.set(.0095,.003,.012);tn.position.set(0,.0095,-.022);thumbTip.add(tn);
   a.add(sleeve,cuff,fore,wrist,palm,heel,fingers,thumb);a.position.set(x,-.32,-.42);a.rotation.x=.12;
   a.userData={fingers,thumb,joints,thumbJoint:thumb,thumbTip,thumbRy,side,thumbPos:thumb.position.clone(),rest:{x,y:-.32,z:-.42,rx:.12}};
   fist(a,0);return a};
  this.leftArm=arm(-.26);this.rightArm=arm(.26);g.add(this.leftArm,this.rightArm);
  this.held=new THREE.Group();this.held.position.set(.26,-.24,-.7);g.add(this.held);
  g.traverse(o=>{if(o.isMesh){o.renderOrder=10;o.material.depthTest=true}});
  g.scale.setScalar(.62);g.position.z=-.05;
  return g;
 }
 setShirt(color){this.sleeveMat.color.set(color)}
 setHeld(kind,color){
  this.held.clear();this.tip=null;this.rodTip=null;this.led=null;this.ember=null;this.muzzle=null;this.flash=null;this.kickZ=0;if(!kind)return;
  let m;
  if(kind==='bag'){m=baggieModel(color||'#58c96b');m.rotation.x=-.25;m.scale.setScalar(1.3)}
  else if(kind==='can'){m=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.14,12),new THREE.MeshStandardMaterial({color:color||'#3fa9d6',metalness:.6,roughness:.3}))}
  else if(kind==='seed'){m=new THREE.Mesh(new THREE.BoxGeometry(.1,.14,.02),new THREE.MeshStandardMaterial({color:'#c9a86b'}))}
  else if(kind==='joint'){m=jointModel();this.tip=m.userData.tip;this.ember=m.userData.emberM;m.rotation.set(-.15,-.5,0);m.scale.setScalar(1.5)}
  else if(kind==='gun'){m=gunFromModel(color);
   if(m){const fm=new THREE.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});const flash=new THREE.Group();for(let i=0;i<3;i++){const p=new THREE.Mesh(new THREE.PlaneGeometry(.16,.06),fm);p.rotation.z=i*Math.PI/3;flash.add(p)}flash.add(new THREE.Mesh(new THREE.PlaneGeometry(.08,.08),fm));flash.position.copy(m.userData.muzzle.position);flash.visible=false;m.add(flash);m.userData.flash=flash;m.traverse(o=>{if(o.isMesh)o.renderOrder=10})}
   else m=gunModel(color);this.muzzle=m.userData.muzzle;this.flash=m.userData.flash}
  else if(kind==='rod'){m=rodModel();this.rodTip=m.userData.tip}
  else if(kind==='vape'){ // pod vape: rounded metal body, see-through pod with coloured liquid, mouthpiece, glowing LED strip
   const c=color||'#7fe3ff';m=new THREE.Group();const slab=roundedSlab(8,3.4);
   const body=new THREE.Mesh(slab,new THREE.MeshStandardMaterial({color:c,metalness:.7,roughness:.22}));body.scale.set(.023,.05,.011);body.position.y=-.012;
   const pod=new THREE.Mesh(slab,new THREE.MeshStandardMaterial({color:'#e9f3f8',transparent:true,opacity:.35,roughness:.05,metalness:.1,depthWrite:false}));pod.scale.set(.021,.022,.0105);pod.position.y=.058;
   const juice=new THREE.Mesh(slab,new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.25,transparent:true,opacity:.8,roughness:.2}));juice.scale.set(.016,.014,.007);juice.position.y=.052;
   const mouth=new THREE.Mesh(slab,new THREE.MeshStandardMaterial({color:'#17181c',roughness:.35}));mouth.scale.set(.013,.012,.0075);mouth.position.y=.088;
   const band=new THREE.Mesh(new THREE.BoxGeometry(.0465,.004,.0225),new THREE.MeshStandardMaterial({color:'#d9dde3',metalness:.9,roughness:.18}));band.position.y=.035;
   const led=new THREE.Mesh(new THREE.BoxGeometry(.003,.03,.002),new THREE.MeshStandardMaterial({color:'#111',emissive:c,emissiveIntensity:.2}));led.position.set(0,-.02,-.0112);
   const logo=new THREE.Mesh(new THREE.CircleGeometry(.006,16),new THREE.MeshStandardMaterial({color:'#ffffff',metalness:.6,roughness:.3}));logo.position.set(0,-.04,-.0113);logo.rotation.y=Math.PI;
   m.add(body,pod,juice,mouth,band,led,logo);m.traverse(o=>{if(o.isMesh)o.renderOrder=10});this.led=led;m.rotation.x=-.35}
  else m=new THREE.Mesh(new THREE.BoxGeometry(.1,.1,.1),new THREE.MeshStandardMaterial({color:color||'#ccc'}));
  if(kind!=='gun')m.rotation.y=.4;else if(m.userData.len){const L=m.userData.len;m.position.set(-.04,.05,.1-L*.18);m.rotation.y=.06}else{m.position.set(-.05,.03,.08);m.rotation.y=.2}this.held.add(m);
 }
 collide(p){
  for(const c of this.colliders){
   if(p.y>c.h-.05)continue;
   const cx=Math.max(c.minX,Math.min(p.x,c.maxX)),cz=Math.max(c.minZ,Math.min(p.z,c.maxZ));
   const dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;
   if(d2<RADIUS*RADIUS){
    if(d2>1e-9){const d=Math.sqrt(d2);p.x=cx+dx/d*RADIUS;p.z=cz+dz/d*RADIUS}
    else{ // centre inside the box: push out on the shallowest axis
     const opts=[[c.minX-RADIUS-p.x,0],[c.maxX+RADIUS-p.x,0],[0,c.minZ-RADIUS-p.z],[0,c.maxZ+RADIUS-p.z]].sort((a,b)=>Math.abs(a[0]+a[1])-Math.abs(b[0]+b[1]))[0];p.x+=opts[0];p.z+=opts[1]}
   }
  }
 }
 update(dt){
  const k=this.keys;let fx=0,fz=0;
  if(this.enabled){if(k.has('KeyW')||k.has('ArrowUp'))fz-=1;if(k.has('KeyS')||k.has('ArrowDown'))fz+=1;if(k.has('KeyA')||k.has('ArrowLeft'))fx-=1;if(k.has('KeyD')||k.has('ArrowRight'))fx+=1}
  const moving=fx||fz;const sprint=moving&&(k.has('ShiftLeft')||k.has('ShiftRight'))&&this.stamina>.05;
  this.stamina=Math.max(0,Math.min(1,this.stamina+(sprint?-dt*.18:dt*.12)));
  const board=this.board;const bs=this.boardStats||{speed:8,glide:.4};const speed=(board?(sprint?bs.speed+2.5:bs.speed):(sprint?6.6:3.6))*this.speedMul;
  const dir=new THREE.Vector3(fx,0,fz);if(moving)dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),this.yaw);
  const accel=board?(this.onGround?(moving?2.4:1.3-bs.glide):.3):(this.onGround?12:3);
  this.vel.x+=(dir.x*speed-this.vel.x)*Math.min(1,accel*dt);this.vel.z+=(dir.z*speed-this.vel.z)*Math.min(1,accel*dt);
  this.vel.y-=18*dt;
  this.pos.addScaledVector(this.vel,dt);
  const pier=onPier(this.pos),gy=pier?.68:heightAt(this.pos.x,this.pos.z);
  if(this.pos.y<=gy){if(!this.onGround&&this.vel.y<-2)this.landed=true;this.pos.y=gy;this.vel.y=0;this.onGround=true}else if(this.onGround&&this.pos.y-gy<.35&&this.vel.y<=0){this.pos.y=gy}
  // stand on top of low colliders (tables, benches)
  this.collide(this.pos);
  if(!pier)clampToIsland(this.pos,18);   // you can wade into the shallows and walk the whole pier
  const hspeed=Math.hypot(this.vel.x,this.vel.z);
  if(this.onGround&&hspeed>.5&&!board)this.bobT+=dt*hspeed*1.9;
  const bob=this.settings.viewBob===false?0:Math.sin(this.bobT)*.045*Math.min(1,hspeed/4);
  this.camera.position.set(this.pos.x,this.pos.y+EYE+bob+(board?.14:0),this.pos.z);
  this.camera.rotation.set(this.pitch+(this.hitLook||0)+(this.shake||0),this.yaw+(this.punchYaw||0),(this.shake||0)*.6,'YXZ');
  this.arms.position.y=Math.sin(this.bobT*.5)*.012*Math.min(1,hspeed/4);this.arms.position.x=Math.cos(this.bobT*.5)*.01*Math.min(1,hspeed/4);
  this.animateHeld(dt);
  return {speed:hspeed,sprint};
 }
 forward(){return new THREE.Vector3(0,0,-1).applyEuler(new THREE.Euler(this.pitch,this.yaw,0,'YXZ'))}
 teleport(x,z,yaw=0){this.pos.set(x,0,z);this.vel.set(0,0,0);this.yaw=yaw;this.pitch=0}
 // Bring the held item up to the mouth for a hit, hold it, then lower it again.
 hit(ms=1300){const h=this.held,start=performance.now(),from={x:.26,y:-.24,z:-.7},to={x:.06,y:-.2,z:-.42};this.hitting=true;
  const run=()=>{const t=(performance.now()-start)/ms;const k=t<.25?t/.25:t<.75?1:Math.max(0,1-(t-.75)/.25);const e=k*k*(3-2*k);
   h.position.set(from.x+(to.x-from.x)*e,from.y+(to.y-from.y)*e,from.z+(to.z-from.z)*e);h.rotation.x=e*.5;
   const ra=this.rightArm;ra.position.set(.26-.08*e,-.32+.05*e,-.42);ra.rotation.x=.12+.38*e;ra.rotation.z=.18*e;
   if(this.led)this.led.material.emissiveIntensity=.2+(t>.2&&t<.8?2.6:0);
   this.hitLook=Math.sin(Math.min(1,t)*Math.PI)*.09;
   if(this.ember)this.ember.emissiveIntensity=1.6+(t>.2&&t<.8?4*Math.sin((t-.2)/.6*Math.PI):0);
   if(t<1)requestAnimationFrame(run);else{h.position.set(from.x,from.y,from.z);h.rotation.x=0;this.rightArm.position.set(.26,-.32,-.42);this.rightArm.rotation.set(.12,0,0);this.hitLook=0;this.hitting=false;this.onHitDone?.()}};run()}
 kick(k=1){this.kickZ=Math.min(.12,this.kickZ+.05*k);if(this.flash){this.flash.visible=true;this.flash.rotation.z=Math.random()*3;clearTimeout(this._fl);this._fl=setTimeout(()=>{if(this.flash)this.flash.visible=false},45)}}
 reloadAnim(sec){this.reloadT=sec;this.reloadDur=sec}
 animateHeld(dt){
  if(this.hitting)return;let rx=0,y=-.24,z=-.7;
  if(this.kickZ>0){this.kickZ=Math.max(0,this.kickZ-dt*.5);z+=this.kickZ;rx+=this.kickZ*3.5}
  if(this.reloadT>0){this.reloadT-=dt;const p=1-this.reloadT/this.reloadDur,s=Math.sin(Math.min(1,p)*Math.PI);rx-=s*.9;y-=s*.12}
  this.held.position.set(.26,y,z);this.held.rotation.x=rx;
 }
 // Punch: the hand closes into a fist, winds back, then snaps forward with a twist and recoils,
 // while the other arm comes up as a guard. Quick punches alternate hands; every third quick
 // punch in a row is a wide hook. Returns {side,hook} so the game can share it with co-op players.
 punch(){
  if(this.punchAnim)return null;
  const now=performance.now();this.combo=now-(this.lastPunch||0)<650?(this.combo||0)+1:0;this.lastPunch=now;
  this.punchSide=!this.punchSide;const hook=this.combo>0&&this.combo%3===2;
  const a=this.punchSide?this.rightArm:this.leftArm,guard=this.punchSide?this.leftArm:this.rightArm,s=this.punchSide?1:-1;
  const A=a.userData.rest,G=guard.userData.rest,dur=hook?430:340,start=now;
  this.punchAnim=true;this.held.visible=!this.punchSide;fist(a,1);
  const ease=k=>1-Math.pow(1-k,3);
  const run=()=>{
   const t=Math.min(1,(performance.now()-start)/dur);
   // 0-22% wind up, 22-45% strike, 45-100% recover (with a small overshoot past rest)
   let wind=0,hit=0;
   if(t<.22){wind=Math.sin(t/.22*Math.PI/2)}
   else if(t<.45){wind=1-ease((t-.22)/.23);hit=ease((t-.22)/.23)}
   else{const r=(t-.45)/.55;hit=Math.max(0,1-ease(r));wind=-Math.sin(r*Math.PI)*.12}
   const reach=hook?.42:.58,across=hook?.32:.2;
   // hooks swing round from the side; jabs drive straight at the crosshair
   const arc=hook?Math.sin(hit*Math.PI)*.18:0;
   a.position.set(A.x-s*across*hit+s*.05*wind+s*arc,A.y+.12*hit-.05*wind,A.z-reach*hit+.1*wind);
   a.rotation.set(A.rx+.18*hit-.2*wind,s*(hook?.75:.32)*hit,-s*(hook?.9:.65)*hit+s*.3*wind);
   const up=Math.min(1,(hit+Math.max(0,wind))*1.4);
   guard.position.set(G.x+(-s)*-.04*up,G.y+.1*up,G.z+.06*up);guard.rotation.set(G.rx+.35*up,0,s*.25*up);fist(guard,up);
   this.hitLook=-.035*hit+.02*Math.max(0,wind);this.punchYaw=s*(hook?.05:.025)*hit;
   if(t<1)requestAnimationFrame(run);
   else{a.position.set(A.x,A.y,A.z);a.rotation.set(A.rx,0,0);guard.position.set(G.x,G.y,G.z);guard.rotation.set(G.rx,0,0);fist(a,0);fist(guard,0);this.hitLook=0;this.punchYaw=0;this.punchAnim=false;this.held.visible=true}};
  run();
  return {side:this.punchSide?1:-1,hook};
 }
 // A landed punch: a short, sharp camera shake.
 impact(strength=1){const start=performance.now();const run=()=>{const t=(performance.now()-start)/180;if(t>=1){this.shake=0;return}this.shake=(1-t)*.018*strength*(Math.random()-.5);requestAnimationFrame(run)};run()}
 swing(){if(this.swingAnim)return;const a=this.rightArm;const start=performance.now();this.swingAnim=true;const run=()=>{const t=(performance.now()-start)/260;a.rotation.x=.12-Math.sin(Math.min(1,t)*Math.PI)*.7;if(t<1)requestAnimationFrame(run);else{a.rotation.x=.12;this.swingAnim=false}};run()}
}
