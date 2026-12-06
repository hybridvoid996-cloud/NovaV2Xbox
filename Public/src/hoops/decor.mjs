// Park decor and ambient life: a fountain, hedges and flower beds, picnic tables, and things that move —
// birds circling overhead, leaves drifting down from trees, butterflies over the flowers, the fountain's water.
import * as THREE from '/vendor/three/three.module.min.js';
import {tier} from './perf.mjs?v=10';

const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.7,...o});
let seed=11;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646},R=(a,b)=>a+rnd()*(b-a);
function tex(w,h,draw,repeat){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat)}return t}
const stoneTex=()=>tex(256,256,(g,w,h)=>{g.fillStyle='#b9b2a6';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32)for(let x=(y/32%2)*24;x<w+48;x+=48){const v=170+rnd()*30|0;g.fillStyle=`rgb(${v},${v-6},${v-14})`;g.fillRect(x-46,y+1,44,30)}for(let i=0;i<5000;i++){g.fillStyle=rnd()<.5?'rgba(0,0,0,.06)':'rgba(255,255,255,.06)';g.fillRect(rnd()*w,rnd()*h,2,2)}},[3,1]);
const hedgeTex=()=>tex(256,256,(g,w,h)=>{g.fillStyle='#2f5a24';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const x=rnd()*w,y=rnd()*h,l=150+rnd()*90|0;g.fillStyle=`rgba(${l*.4|0},${l*.75|0},${l*.3|0},.7)`;g.beginPath();g.ellipse(x,y,3+rnd()*3,2+rnd()*2,rnd()*3,0,7);g.fill()}},[2,1]);
const soilTex=()=>tex(128,128,(g,w,h)=>{g.fillStyle='#4a3424';g.fillRect(0,0,w,h);for(let i=0;i<3000;i++){g.fillStyle=rnd()<.5?'rgba(0,0,0,.18)':'rgba(140,100,70,.25)';g.fillRect(rnd()*w,rnd()*h,2,2)}},[2,2]);

let rLast=-1;const RIP_DT=tier()==='high'?1/15:1/8;
export function buildDecor(scene,park,{fountainAt=[0,25.6],beds=[],hedges=[],tables=[],treesAt=[]}={}){
 const ticks=[];
 // ---------------- fountain: stone basin, tiered bowl, animated jets and rippling water ----------------
 {const [fx,fz]=fountainAt,g=new THREE.Group();g.position.set(fx,0,fz);scene.add(g);const stone=std(0xffffff,{map:stoneTex(),roughness:.85});
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.4,.7,48,1,true),stone);rim.position.y=.35;g.add(rim);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(4.3,.22,10,64),std(0xc9c2b5,{roughness:.8}));lip.rotation.x=Math.PI/2;lip.position.y=.72;g.add(lip);
  const water=new THREE.Mesh(new THREE.CircleGeometry(4.15,64),new THREE.MeshStandardMaterial({color:0x3d8fb5,roughness:.08,metalness:.1,transparent:true,opacity:.85,envMapIntensity:1.6}));water.rotation.x=-Math.PI/2;water.position.y=.55;g.add(water);
  // ripples: a canvas of rings scrolling outward
  const rc=document.createElement('canvas');rc.width=rc.height=256;const rg=rc.getContext('2d'),rt=new THREE.CanvasTexture(rc);const ripple=new THREE.Mesh(new THREE.CircleGeometry(4.15,64),new THREE.MeshBasicMaterial({map:rt,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));ripple.rotation.x=-Math.PI/2;ripple.position.y=.56;g.add(ripple);
  const col=new THREE.Mesh(new THREE.CylinderGeometry(.35,.55,2.2,20),stone);col.position.y=1.1;g.add(col);
  const bowl=new THREE.Mesh(new THREE.SphereGeometry(1.6,32,12,0,Math.PI*2,Math.PI/2,Math.PI/2),std(0xd2cbbd,{roughness:.8,side:THREE.DoubleSide}));bowl.position.y=2.35;g.add(bowl);
  const top=new THREE.Mesh(new THREE.CylinderGeometry(.18,.28,1,16),stone);top.position.y=2.8;g.add(top);
  // water: a central jet arcing out and falling into the bowl, a curtain spilling from the bowl's edge, mist
  const N=700,pos=new Float32Array(N*3),vel=new Float32Array(N*3),age=new Float32Array(N),kind=new Uint8Array(N),alive=new Uint8Array(N);for(let i=0;i<N;i++){age[i]=-rnd()*1.6;kind[i]=i%3===0?1:0}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));const drops=new THREE.Points(geo,new THREE.PointsMaterial({color:0xcfefff,size:.09,transparent:true,opacity:.85,depthWrite:false}));drops.frustumCulled=false;g.add(drops);
  const spawn=i=>{const j=i*3,a=rnd()*Math.PI*2;age[i]=0;if(kind[i]){pos[j]=Math.cos(a)*1.6;pos[j+1]=2.35;pos[j+2]=Math.sin(a)*1.6;vel[j]=Math.cos(a)*.6;vel[j+1]=0;vel[j+2]=Math.sin(a)*.6}else{pos[j]=0;pos[j+1]=3.3;pos[j+2]=0;const s=R(.6,1.1);vel[j]=Math.cos(a)*s;vel[j+1]=R(3.2,4);vel[j+2]=Math.sin(a)*s}};
  ticks.push((t,dt)=>{for(let i=0;i<N;i++){const j=i*3;age[i]+=dt;if(age[i]<0){pos[j+1]=-50;continue}if(!alive[i]||pos[j+1]<.55||age[i]>2.2){alive[i]=1;spawn(i);continue}vel[j+1]-=9.8*dt;pos[j]+=vel[j]*dt;pos[j+1]+=vel[j+1]*dt;pos[j+2]+=vel[j+2]*dt;
    if(!kind[i]&&pos[j+1]<2.35&&vel[j+1]<0&&Math.hypot(pos[j],pos[j+2])<1.55){spawn(i)}}geo.attributes.position.needsUpdate=true;
   // the ripple picture is redrawn and re-sent to the graphics card: 15 times a second is plenty (8 on weaker computers)
   if(t-rLast<RIP_DT&&t>=rLast)return;rLast=t;
   rg.clearRect(0,0,256,256);for(let k=0;k<5;k++){const r=((t*28+k*26)%128);rg.strokeStyle=`rgba(255,255,255,${.22*(1-r/128)})`;rg.lineWidth=2;rg.beginPath();rg.arc(128,128,r,0,7);rg.stroke();const r2=((t*22+k*30)%60);rg.beginPath();rg.arc(128,128,8+r2,0,7);rg.stroke()}rt.needsUpdate=true});
  park.addCircle(fx,fz,4.6)}
 // ---------------- hedges: trimmed boxes with a leafy texture and rounded tops ----------------
 const hm=std(0xffffff,{map:hedgeTex(),roughness:.95});
 for(const [x0,z0,x1,z1] of hedges){const len=Math.hypot(x1-x0,z1-z0),m=new THREE.Mesh(new THREE.BoxGeometry(len,1.05,.9),hm);m.position.set((x0+x1)/2,.52,(z0+z1)/2);m.rotation.y=-Math.atan2(z1-z0,x1-x0);m.castShadow=m.receiveShadow=true;scene.add(m);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,len,10,1,false,0,Math.PI),hm);cap.rotation.z=Math.PI/2;cap.rotation.y=m.rotation.y;cap.position.set(m.position.x,1.05,m.position.z);cap.castShadow=true;scene.add(cap);
  park.addSeg(x0,z0,x1,z1)}
 // ---------------- flower beds: stone edge, soil, instanced flowers swaying ----------------
 const flowerTotal=beds.length*90;const stem=new THREE.CylinderGeometry(.012,.015,.35,4);stem.translate(0,.175,0);const head=new THREE.IcosahedronGeometry(.07,0);head.scale(1,.55,1);head.translate(0,.36,0);
 const stems=new THREE.InstancedMesh(stem,std(0x3e7a2c),flowerTotal),heads=new THREE.InstancedMesh(head,std(0xffffff,{roughness:.6}),flowerTotal);let fi=0;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color(),fl=[];
 const PAL=[[0xff5c8a,0xffd23f,0xffffff],[0xa66bff,0xff8ad8,0xffffff],[0xff7a2f,0xffd23f,0xff3d5a],[0x6ab0ff,0xffffff,0xc9a6ff]];
 const edge=std(0xc9c2b5,{roughness:.85}),soil=std(0xffffff,{map:soilTex(),roughness:1});
 for(const [bx,bz,bw,bd,pi=0] of beds){const e=new THREE.Mesh(new THREE.BoxGeometry(bw+.3,.35,bd+.3),edge);e.position.set(bx,.17,bz);e.castShadow=e.receiveShadow=true;scene.add(e);const s=new THREE.Mesh(new THREE.BoxGeometry(bw,.05,bd),soil);s.position.set(bx,.36,bz);scene.add(s);park.addCircle(bx,bz,Math.min(bw,bd)/2+.2);
  for(let k=0;k<90;k++){const x=bx+R(-bw/2+.1,bw/2-.1),z=bz+R(-bd/2+.1,bd/2-.1),sc=R(.8,1.4);m4.compose(new THREE.Vector3(x,.36,z),q.identity(),new THREE.Vector3(sc,sc,sc));stems.setMatrixAt(fi,m4);heads.setMatrixAt(fi,m4);c.setHex(PAL[pi%4][k%3]);heads.setColorAt(fi,c);fl.push({x,z,sc,p:rnd()*6});fi++}}
 stems.count=heads.count=fi;if(fi){scene.add(stems,heads);heads.castShadow=true}
 ticks.push(t=>{if(!fi)return;for(let k=0;k<fi;k++){const f=fl[k],a=Math.sin(t*1.8+f.p+f.x*.3)*.12;q.setFromAxisAngle(new THREE.Vector3(1,0,.4).normalize(),a);m4.compose(new THREE.Vector3(f.x,.36,f.z),q,new THREE.Vector3(f.sc,f.sc,f.sc));stems.setMatrixAt(k,m4);heads.setMatrixAt(k,m4)}stems.instanceMatrix.needsUpdate=heads.instanceMatrix.needsUpdate=true});
 // ---------------- picnic tables ----------------
 const wood=std(0x8a5a36,{roughness:.8}),metal=std(0x3a3f48,{metalness:.6,roughness:.4});
 for(const [x,z,ry] of tables){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);const top=new THREE.Mesh(new THREE.BoxGeometry(2,.08,.9),wood);top.position.y=.78;g.add(top);
  for(const s of [-1,1]){const seat=new THREE.Mesh(new THREE.BoxGeometry(2,.06,.32),wood);seat.position.set(0,.46,s*.72);g.add(seat);for(const lx of [-.8,.8]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.06,.8,1.7),metal);leg.position.set(lx,.4,0);leg.rotation.x=s*.0;g.add(leg)}}
  g.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});park.addCircle(x,z,1.1)}
 // ---------------- birds: a few flocks circling high, wings flapping ----------------
 {const wing=new THREE.BufferGeometry();wing.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,-.35,0,.12,-.05,0,.6, 0,0,0,-.05,0,-.6,-.35,0,-.12],3));wing.computeVertexNormals();
  const N=26,bm=new THREE.InstancedMesh(wing,new THREE.MeshBasicMaterial({color:0x22252c,side:THREE.DoubleSide}),N),B=[];
  for(let i=0;i<N;i++){const flock=i%3;B.push({flock,r:R(-3,3),h:R(-1.5,1.5),ph:rnd()*6,off:R(-.35,.35)})}bm.frustumCulled=false;scene.add(bm);
  const FL=[{cx:-30,cz:20,R:55,y:34,s:.12},{cx:40,cz:-20,R:45,y:42,s:-.09},{cx:0,cz:70,R:60,y:38,s:.07}],mm=new THREE.Matrix4(),qq=new THREE.Quaternion(),e=new THREE.Euler(),v=new THREE.Vector3(),sc=new THREE.Vector3();
  ticks.push(t=>{for(let i=0;i<N;i++){const b=B[i],f=FL[b.flock],a=t*f.s+b.off,rr=f.R+b.r;v.set(f.cx+Math.cos(a)*rr,f.y+b.h+Math.sin(t*.7+b.ph)*.8,f.cz+Math.sin(a)*rr);
    const flap=Math.sin(t*9+b.ph);sc.set(1.3,1,1+.0*flap);e.set(flap*.6,-(a+Math.PI/2*Math.sign(f.s)),Math.cos(t*9+b.ph)*.15,'YXZ');qq.setFromEuler(e);mm.compose(v,qq,sc.set(1.3,1,.6+.5*Math.abs(flap)));bm.setMatrixAt(i,mm)}bm.instanceMatrix.needsUpdate=true})}
 // ---------------- leaves drifting down near the trees ----------------
 if(treesAt.length){const N=240,pos=new Float32Array(N*3),col=new Float32Array(N*3),st=[];const lt=tex(32,32,(g)=>{g.clearRect(0,0,32,32);g.fillStyle='#fff';g.beginPath();g.moveTo(16,2);g.quadraticCurveTo(30,14,16,30);g.quadraticCurveTo(2,14,16,2);g.fill()});
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));const pts=new THREE.Points(geo,new THREE.PointsMaterial({size:.16,map:lt,vertexColors:true,transparent:true,alphaTest:.4}));pts.frustumCulled=false;scene.add(pts);
  const leafCols=[[.45,.65,.2],[.62,.7,.22],[.85,.55,.18],[.75,.35,.15]];
  const reset=(i,first)=>{const [tx,tz]=treesAt[(rnd()*treesAt.length)|0],j=i*3;pos[j]=tx+R(-1.8,1.8);pos[j+1]=first?R(.2,4.5):R(3.4,4.8);pos[j+2]=tz+R(-1.8,1.8);const cc=leafCols[(rnd()*4)|0];col[j]=cc[0];col[j+1]=cc[1];col[j+2]=cc[2];st[i]={p:rnd()*6,sp:R(.35,.7),w:R(.3,.8)}};
  for(let i=0;i<N;i++)reset(i,true);
  ticks.push((t,dt)=>{for(let i=0;i<N;i++){const j=i*3,s=st[i];pos[j+1]-=s.sp*dt;pos[j]+=Math.sin(t*1.6+s.p)*s.w*dt+.15*dt;pos[j+2]+=Math.cos(t*1.3+s.p)*s.w*dt;if(pos[j+1]<.03)reset(i,false)}geo.attributes.position.needsUpdate=true})}
 // ---------------- butterflies over the flower beds ----------------
 if(beds.length){const w=new THREE.PlaneGeometry(.18,.14);w.translate(.09,0,0);w.rotateX(-Math.PI/2);const N=Math.min(24,beds.length*3),L=[],cols=[0xffb020,0xff5c8a,0x6ab0ff,0xffffff,0xa66bff];
  for(let i=0;i<N;i++){const [bx,bz]=beds[i%beds.length],m=new THREE.MeshBasicMaterial({color:cols[i%5],side:THREE.DoubleSide}),g=new THREE.Group(),a=new THREE.Mesh(w,m),b=new THREE.Mesh(w,m);b.scale.x=-1;g.add(a,b);scene.add(g);L.push({g,a,b,bx,bz,p:rnd()*6,r:R(.6,1.8)})}
  ticks.push(t=>{for(const f of L){const s=t*.6+f.p;f.g.position.set(f.bx+Math.cos(s)*f.r+Math.sin(s*2.3)*.4,.9+Math.sin(s*1.7)*.35,f.bz+Math.sin(s*1.3)*f.r);f.g.rotation.y=-s;const fl=Math.sin(t*22+f.p)*1.1;f.a.rotation.x=0;f.a.rotation.z=fl;f.b.rotation.z=-fl}})}
 return {tick(t,dt){for(const f of ticks)f(t,dt)}}}
