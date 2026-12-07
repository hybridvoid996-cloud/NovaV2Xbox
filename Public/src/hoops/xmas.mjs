// Christmas in Nova Park: snow settles on everything that faces up (ground, trees, roofs, hedges; the courts are
// kept shovelled), a giant decorated tree with presents in Nova Square, coloured lights strung along every court
// fence, wreaths on the lamp posts, candy canes at the walkway entrances and snowmen on the lawns.
import * as THREE from '/vendor/three/three.module.min.js';
import {tier} from './perf.mjs?v=12';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const BULB=[0xff2a2a,0x22e05a,0xffc23a,0x3a7bff,0xffffff,0xff4fb0];

// snow cover: any lit material gets white mixed in where its surface faces the sky
export function snowify(mat,amt=.9){
 if(mat.userData.snow)return;mat.userData.snow=amt;const prev=mat.onBeforeCompile,prevKey=mat.customProgramCacheKey;
 mat.onBeforeCompile=function(s,r){prev?.call(this,s,r);s.uniforms.uSnowAmt={value:amt};
  s.fragmentShader='uniform float uSnowAmt;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
  {vec3 upV=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float up=dot(normal,upV);
   float snowK=smoothstep(.18,.62,up)*uSnowAmt;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,1.),snowK);}`)};
 mat.customProgramCacheKey=function(){return (prevKey?prevKey.call(this):'')+'|snow'+amt};mat.needsUpdate=true}

function canvasTex(w,h,draw,rep){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep)}return t}
const caneTex=()=>canvasTex(64,64,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#e0142a';for(let i=-w;i<w*2;i+=22){g.beginPath();g.moveTo(i,0);g.lineTo(i+10,0);g.lineTo(i+10+h,h);g.lineTo(i+h,h);g.fill()}},[6,1]);
const glowTex=()=>canvasTex(128,128,(g)=>{const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,240,200,.6)');gr.addColorStop(1,'rgba(255,220,150,0)');g.fillStyle=gr;g.fillRect(0,0,128,128)});

export function buildXmas(scene,{courts=[],lamps=[],addCircle=()=>{},square=[0,-15]}={}){
 const anim=[],bulbSets=[];let night=0;
 const std=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.6,...o});
 // a set of twinkling bulbs: one instanced mesh, colours cycle and twinkle
 function bulbs(points,size=.07,{seed=0,steady=false}={}){if(!points.length)return null;
  const im=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(size,0),new THREE.MeshBasicMaterial({toneMapped:false}),points.length),m=new THREE.Matrix4(),c=new THREE.Color();
  points.forEach((p,i)=>{m.makeTranslation(p.x,p.y,p.z);im.setMatrixAt(i,m);im.setColorAt(i,c.setHex(BULB[(i+seed)%BULB.length]))});im.frustumCulled=false;scene.add(im);
  const base=points.map((p,i)=>new THREE.Color(BULB[(i+seed)%BULB.length])),ph=points.map(()=>Math.random()*6.3);bulbSets.push({im,base,ph,steady});return im}
 let bt=0;function tickBulbs(t,dt){bt+=dt;if(bt<.08)return;bt=0;const c=new THREE.Color();
  for(const b of bulbSets){const boost=1+1.6*night;for(let i=0;i<b.base.length;i++){const tw=b.steady?1:.55+.45*Math.max(0,Math.sin(t*2.2+b.ph[i]));b.im.setColorAt(i,c.copy(b.base[i]).multiplyScalar(tw*boost))}b.im.instanceColor.needsUpdate=true}}

 // ---------------- the giant tree in Nova Square ----------------
 {const [tx,tz]=square,g=new THREE.Group();g.position.set(tx,0,tz);scene.add(g);addCircle(tx,tz,3.4);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.45,.6,2.2,12),std(0x4a3020,{roughness:.9}));trunk.position.y=1.1;g.add(trunk);
  const pine=std(0x1d5a2c,{roughness:.85}),tiers=[[4.2,3.6,1.6],[3.6,3.2,3.4],[3.0,2.9,5.1],[2.4,2.6,6.7],[1.8,2.3,8.1],[1.2,2.0,9.3],[.7,1.6,10.4]];
  for(const [r,h,y] of tiers){const geo=new THREE.ConeGeometry(r,h,22,3,true),p=geo.attributes.position;
   for(let i=0;i<p.count;i++){const yy=p.getY(i);if(yy<-h/2+.01){const a=Math.atan2(p.getZ(i),p.getX(i));const k=1+.12*Math.sin(a*11);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k);p.setY(i,yy-.25*Math.max(0,Math.sin(a*11)))}}
   geo.computeVertexNormals();const m=new THREE.Mesh(geo,pine);m.position.y=y+h/2-.3;m.castShadow=true;g.add(m);
   const under=new THREE.Mesh(new THREE.CircleGeometry(r*.98,22),std(0x123d1c,{side:THREE.DoubleSide}));under.rotation.x=Math.PI/2;under.position.y=y-.3;g.add(under)}
  pine.userData.snow=1;// keep the big tree green (the park-wide snow pass skips it); only a light dusting from its own tips
  // ornaments on the cone surfaces
  const ornCols=[0xd81e2c,0xf2c140,0xd9dde6,0x2a5fd8,0xb0122a];const surf=(u,a)=>{let y=1.4+u*9.6;const r=4.15*(1-u)*.95+.3;return V(Math.cos(a)*r,y,Math.sin(a)*r)};
  {const n=90,orn=new THREE.InstancedMesh(new THREE.SphereGeometry(.2,14,10),std(0xffffff,{metalness:.75,roughness:.22}),n),m=new THREE.Matrix4(),c=new THREE.Color();
   for(let i=0;i<n;i++){const u=Math.random()*.9,p=surf(u,Math.random()*6.3),s=.8+Math.random()*.6;m.compose(p,new THREE.Quaternion(),V(s,s,s));orn.setMatrixAt(i,m);orn.setColorAt(i,c.setHex(ornCols[i%ornCols.length]))}orn.castShadow=true;g.add(orn)}
  // a spiral strand of lights
  {const pts=[];const turns=7,n=260;for(let i=0;i<n;i++){const u=i/n,p=surf(u,u*turns*Math.PI*2);p.multiplyScalar(1).add(V(tx,0,tz));p.x+=Math.cos(u*turns*Math.PI*2)*.12;p.z+=Math.sin(u*turns*Math.PI*2)*.12;pts.push(p)}bulbs(pts,.09,{seed:2})}
  // the star
  {const sh=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,r=i%2?.42:1;i?sh.lineTo(Math.cos(a)*r,Math.sin(a)*r):sh.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
   const star=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.25,bevelEnabled:true,bevelThickness:.08,bevelSize:.06,bevelSegments:2}),std(0xffd04a,{metalness:.6,roughness:.25,emissive:0xffb020,emissiveIntensity:1.4}));
   star.geometry.center();star.scale.setScalar(.9);star.position.y=12.6;g.add(star);
   const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(),color:0xffd27a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.75}));glow.scale.set(5,5,1);glow.position.y=12.6;g.add(glow);
   const light=tier()==='high'?new THREE.PointLight(0xffc880,0,30,1.5):{intensity:0};if(light.isLight){light.position.y=6;g.add(light)}
   anim.push((t)=>{star.rotation.y=t*.6;glow.material.opacity=.55+.2*Math.sin(t*2)+.3*night;star.material.emissiveIntensity=1.2+.6*Math.sin(t*2)+night;light.intensity=night*40})}
  // presents under it
  {const wrap=[0xc8102e,0x1f7a3a,0x2448b8,0xe8e8f0,0x7a2bb8,0xd4a017],ribbon=[0xf6d36b,0xffffff,0xd81e2c];
   for(let i=0;i<14;i++){const a=i/14*Math.PI*2+Math.random()*.3,d=3.4+Math.random()*1.4,w=.5+Math.random()*.6,h=.4+Math.random()*.5,dd=.5+Math.random()*.6,box=new THREE.Group();
    box.add(new THREE.Mesh(new THREE.BoxGeometry(w,h,dd),std(wrap[i%wrap.length],{roughness:.5})));const rm=std(ribbon[i%3],{metalness:.4,roughness:.3});
    const r1=new THREE.Mesh(new THREE.BoxGeometry(w+.02,h+.02,.1),rm),r2=new THREE.Mesh(new THREE.BoxGeometry(.1,h+.02,dd+.02),rm),bow=new THREE.Mesh(new THREE.TorusKnotGeometry(.09,.035,40,6,2,3),rm);bow.position.y=h/2+.08;box.add(r1,r2,bow);
    box.position.set(tx+Math.cos(a)*d,h/2,tz+Math.sin(a)*d);box.rotation.y=Math.random()*3;box.traverse(o=>{if(o.isMesh)o.castShadow=true});scene.add(box)}}
 }

 // ---------------- lights along the top of every court fence ----------------
 {const pts=[];for(const c of courts){const segs=c.group.userData.fence||[],fh=c.group.userData.fh||3.2;c.group.updateMatrixWorld(true);
   for(const [ax,az,bx,bz] of segs){const len=Math.hypot(bx-ax,bz-az),n=Math.max(2,Math.round(len/.55)),spans=Math.max(1,Math.round(len/3));
    for(let i=0;i<=n;i++){const k=i/n,sk=(k*spans)%1,sag=.32*4*sk*(1-sk);pts.push(c.group.localToWorld(V(ax+(bx-ax)*k,fh+.05-sag,az+(bz-az)*k)))}}}
  bulbs(pts,.075,{seed:0});
  // the wire
  const wp=[];for(let i=1;i<pts.length;i++)if(pts[i].distanceTo(pts[i-1])<1)wp.push(pts[i-1].x,pts[i-1].y+.06,pts[i-1].z,pts[i].x,pts[i].y+.06,pts[i].z);
  const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute(wp,3));scene.add(new THREE.LineSegments(wg,new THREE.LineBasicMaterial({color:0x1a2a1a})))}

 // ---------------- wreaths on the lamp posts ----------------
 {const wreathG=new THREE.TorusGeometry(.32,.12,8,18),green=std(0x1f5e2e,{roughness:.8}),red=std(0xd0102a,{roughness:.4}),bowG=new THREE.TorusKnotGeometry(.08,.03,32,6,2,3),pts=[];
  const n=lamps.length,wr=new THREE.InstancedMesh(wreathG,green,n*2),bw=new THREE.InstancedMesh(bowG,red,n*2),m=new THREE.Matrix4(),q=new THREE.Quaternion();
  lamps.forEach(([x,z],i)=>{for(let s=0;s<2;s++){const a=s*Math.PI,px=x+Math.cos(a)*.14,pz=z+Math.sin(a)*.14;q.setFromAxisAngle(V(0,1,0),Math.PI/2-a);
    m.compose(V(px,3.1,pz),q,V(1,1,1));wr.setMatrixAt(i*2+s,m);m.compose(V(px,2.82,pz),q,V(1,1,1));bw.setMatrixAt(i*2+s,m)}
   for(let k=0;k<5;k++){const a=k/5*Math.PI*2;pts.push(V(x+Math.cos(a)*.3,3.1+Math.sin(a)*.3,z))}});
  if(n){scene.add(wr,bw);bulbs(pts,.04,{seed:3})}}

 // ---------------- candy canes at the walkway entrances ----------------
 {const tex=caneTex(),mat=std(0xffffff,{map:tex,roughness:.35}),path=new THREE.CurvePath(),H=2.4;
  path.add(new THREE.LineCurve3(V(0,0,0),V(0,H,0)));path.add(new THREE.CubicBezierCurve3(V(0,H,0),V(0,H+.75,0),V(.85,H+.75,0),V(.85,H,0)));
  const geo=new THREE.TubeGeometry(path,48,.13,10,false);
  for(const [x,z,ry] of [[5.4,21,0],[-5.4,21,Math.PI],[21,5.4,-Math.PI/2],[21,-5.4,Math.PI/2],[5.4,-21,0],[-5.4,-21,Math.PI],[-21,8,Math.PI/2],[-21,-8,-Math.PI/2]]){
   const c=new THREE.Mesh(geo,mat);c.position.set(x,0,z);c.rotation.y=ry;c.castShadow=true;scene.add(c);addCircle(x,z,.25)}}

 // ---------------- snowmen on the lawns ----------------
 {const snow=std(0xf4f6fb,{roughness:.9}),coal=std(0x111111),carrot=std(0xff7a1a),hatM=std(0x15151a,{roughness:.5}),scarfCols=[0xd0102a,0x1f7a3a,0x2448b8];
  [[17,17,-2.3],[-17,17,2.3],[17,-24,-.8],[-17,-24,.8],[32,22,-2.6],[-34,-24,.6]].forEach(([x,z,ry],i)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);addCircle(x,z,.9);
   const ball=(r,y)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),snow);m.position.y=y;m.castShadow=true;g.add(m);return m};ball(.85,.75);ball(.62,1.95);const head=ball(.44,2.85);
   for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(.05,8,6),coal);e.position.set(s*.15,2.97,.39);g.add(e)}
   const nose=new THREE.Mesh(new THREE.ConeGeometry(.07,.42,10),carrot);nose.rotation.x=Math.PI/2;nose.position.set(0,2.85,.6);g.add(nose);
   for(let k=0;k<3;k++){const b=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),coal);b.position.set(0,2.15-k*.25,.6-k*.02);g.add(b)}
   const scarf=new THREE.Mesh(new THREE.TorusGeometry(.43,.09,8,20),std(scarfCols[i%3],{roughness:.8}));scarf.rotation.x=Math.PI/2;scarf.position.y=2.45;g.add(scarf);
   const tail=new THREE.Mesh(new THREE.BoxGeometry(.18,.55,.06),scarf.material);tail.position.set(.25,2.2,.38);tail.rotation.z=.2;g.add(tail);
   const brim=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.05,20),hatM),top=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.5,20),hatM);brim.position.y=3.2;top.position.y=3.45;g.add(brim,top);
   const stick=std(0x4a3020);for(const s of [-1,1]){const arm=new THREE.Mesh(new THREE.CylinderGeometry(.03,.04,1.1,6),stick);arm.position.set(s*.85,2.15,0);arm.rotation.z=s*-1.0;g.add(arm)}
   anim.push(t=>{head.rotation.y=Math.sin(t*.5+i)*.15})})}

 return {tick(t,dt){for(const f of anim)f(t,dt);tickBulbs(t,dt)},setNight(n){night=n}};
}

// falling snow around whatever the camera follows
export function createSnowfall(scene,N=6000){
 const pos=new Float32Array(N*3),spd=new Float32Array(N),ph=new Float32Array(N),BOX=36,TOP=26;
 for(let i=0;i<N;i++){pos[i*3]=(Math.random()-.5)*BOX*2;pos[i*3+1]=Math.random()*TOP;pos[i*3+2]=(Math.random()-.5)*BOX*2;spd[i]=.9+Math.random()*1.3;ph[i]=Math.random()*6.3}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
 const flake=canvasTex(32,32,(g)=>{const gr=g.createRadialGradient(16,16,0,16,16,16);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.45,'rgba(255,255,255,.85)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,32,32)});
 const mat=new THREE.PointsMaterial({size:.16,map:flake,transparent:true,depthWrite:false,color:0xffffff,sizeAttenuation:true,opacity:.95});
 const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;pts.visible=false;scene.add(pts);let amt=0,wind=0;
 return {set(a,w=.6){amt=a;wind=w;pts.visible=a>0;geo.setDrawRange(0,Math.round(N*Math.min(1,a)))},
  tick(t,dt,focus){if(!pts.visible)return;const fx=focus?focus.x:0,fz=focus?focus.z:0,n=Math.round(N*Math.min(1,amt));
   for(let i=0;i<n;i++){const j=i*3;let x=pos[j]+(Math.sin(t*.8+ph[i])*.5+wind)*dt,y=pos[j+1]-spd[i]*dt*(1+amt*.4),z=pos[j+2]+Math.cos(t*.6+ph[i]*1.3)*.35*dt;
    if(y<0){y=TOP;x=fx+(Math.random()-.5)*BOX*2;z=fz+(Math.random()-.5)*BOX*2}
    if(x-fx>BOX)x-=BOX*2;else if(fx-x>BOX)x+=BOX*2;if(z-fz>BOX)z-=BOX*2;else if(fz-z>BOX)z+=BOX*2;pos[j]=x;pos[j+1]=y;pos[j+2]=z}
   geo.attributes.position.needsUpdate=true}}}
