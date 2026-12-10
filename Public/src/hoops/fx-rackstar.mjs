// Owner effect "Black Rackstar": red and black. Timed to its own clip (audio/rackstar.mp3, 0:06.4 to 0:26.4 of the song;
// effect time = song time - 6.36). Every hit below was measured from the clip, so the visuals land on the 808s.
//  0-4.2    the park goes black, red embers rise, a red scanner sweeps the floor, red bass bars bounce round the hoop
//  4.2-6.2  the snare roll: bars jump on every hit, red lightning flickers in the sky, a thin red laser creeps down to the rim
//  6.4      the hush: everything sinks, red energy is pulled into the rim
//  6.85     THE DROP: the red beam slams the hoop. White-red flash, the floor cracks red, shockwave, red lightning strikes
//           round the court, eight red searchlight pillars shoot up, ribbons spiral up the beam and a giant black star spins
//  kicks    beam swells, shock rings roll, bars jump, the star pulses, lightning, embers and red bills fly
//  11.3     the break: the pillars sweep the sky, the beam thins and flickers, red energy spirals in
//  13.4     SECOND SLAM: red-out flash, double shockwave, the star whips round, lightning everywhere
//  18.7     the last hit: the beam implodes, the star shatters into red shards, the pillars fall, the day comes back
import {tier} from './perf.mjs?v=16';

export const RACK_SONG='/src/hoops/audio/rackstar.mp3';
const OFF=6.36;
// measured from the song (seconds in the song)
const ROLL=[10.56,10.96,11.37,11.57,11.78,11.97,12.19,12.39,12.6];
const KICKS=[13.41,13.64,13.85,14.08,14.31,14.51,14.71,14.92,15.15,15.35,15.58,15.81,16.02,16.25,16.5,16.7,16.96,17.19,17.41,17.64,18.51,
 19.98,20.21,20.42,20.62,20.83,21.05,21.26,21.46,21.67,21.87,22.07,22.28,22.51,22.74,22.97,23.17,23.4,23.63,23.84,24.04,24.25];
const HUSH=12.75,DROP=13.21,BREAK=17.8,SLAM=19.76,OUT=25.04,END=20;

function timeline(){const ev=[[0,'start']];for(const s of ROLL)ev.push([s-OFF,'roll']);ev.push([HUSH-OFF,'hush'],[DROP-OFF,'drop'],[BREAK-OFF,'break'],[SLAM-OFF,'slam'],[OUT-OFF,'out']);
 KICKS.forEach((s,i)=>ev.push([s-OFF,'kick',i]));return ev.sort((a,b)=>a[0]-b[0])}

export function rackstarMakers(K,renderer,sfx){
 const {THREE,V,rand,particles,flash,shake,add,remove,rimOf,nearPlayers,body,scene,camera,tex,burst}=K;
 const PI=Math.PI,sin=Math.sin,cos=Math.cos;
 const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=x=>{x=cl(x);return x*x*(3-2*x)},eo=x=>1-Math.pow(1-cl(x),3);
 const T0=tier(),Q=T0==='low'?.45:T0==='medium'?.7:1;
 const RED=0xff1a2e,HOT=0xff6a50,DEEP=0x7a0010,WHITE=0xfff0ee;
 const canvasTex=(w,h,draw,srgb=true)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t};
 const glow=(col,o=0,side=THREE.FrontSide,map=null)=>new THREE.MeshBasicMaterial({color:col,map,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side});
 const sprite=(col,o=0,map=tex.soft)=>new THREE.Sprite(new THREE.SpriteMaterial({map,color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));

 // ---------- textures (painted once, while the game is idle) ----------
 let SKY=null,CRACK=null,BILL=null,FLOW=null,GRID=null,AUR=null,COR=null;
 // red aurora curtains: soft vertical streaks that fade out at the top and bottom
 const auroraTex=()=>{if(AUR)return AUR;AUR=canvasTex(512,128,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<90;i++){const x=Math.random()*w,wd=rand(2,14),a=rand(.15,.8);const lg=g.createLinearGradient(0,0,0,h);lg.addColorStop(0,'rgba(255,40,60,0)');lg.addColorStop(.35,`rgba(255,${rand(20,90)|0},${rand(30,70)|0},${a})`);lg.addColorStop(.8,`rgba(150,0,20,${a*.6})`);lg.addColorStop(1,'rgba(100,0,10,0)');g.fillStyle=lg;g.fillRect(x,0,wd,h);g.fillRect(x-w,0,wd,h)}});AUR.wrapS=THREE.RepeatWrapping;return AUR};
 // the eclipse corona: a black disc with a ragged red ring of light
 const coronaTex=()=>COR||=canvasTex(512,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.translate(w/2,h/2);const rg=g.createRadialGradient(0,0,90,0,0,256);rg.addColorStop(0,'rgba(255,255,255,1)');rg.addColorStop(.05,'rgba(255,80,80,1)');rg.addColorStop(.25,'rgba(255,20,40,.55)');rg.addColorStop(1,'rgba(120,0,10,0)');g.fillStyle=rg;g.fillRect(-256,-256,512,512);
  g.strokeStyle='rgba(255,90,90,.5)';for(let i=0;i<140;i++){const a=rand(0,PI*2),r0=96,r1=rand(130,250);g.lineWidth=rand(1,3);g.beginPath();g.moveTo(cos(a)*r0,sin(a)*r0);g.lineTo(cos(a+rand(-.06,.06))*r1,sin(a+rand(-.06,.06))*r1);g.stroke()}
  g.globalCompositeOperation='destination-out';g.beginPath();g.arc(0,0,92,0,PI*2);g.fill()});
 const skyTex=()=>SKY||=canvasTex(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#000000');gr.addColorStop(.3,'#0c0002');gr.addColorStop(.44,'#4a0008');gr.addColorStop(.495,'#ff2a30');gr.addColorStop(.51,'#2a0004');gr.addColorStop(1,'#000000');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<70;i++){const y=h*(.26+Math.random()*.22),x=Math.random()*w,len=rand(120,420),th=rand(3,12);const cg=g.createLinearGradient(x,0,x+len,0);cg.addColorStop(0,'rgba(255,20,40,0)');cg.addColorStop(.5,`rgba(${rand(150,255)|0},10,25,${rand(.08,.28)})`);cg.addColorStop(1,'rgba(255,20,40,0)');g.fillStyle=cg;g.fillRect(x,y,len,th)}
  for(let i=0;i<160;i++){g.fillStyle=`rgba(255,${rand(60,140)|0},${rand(60,140)|0},${rand(.2,.7)})`;g.fillRect(Math.random()*w,Math.random()*h*.4,1.5,1.5)}});
 const crackTex=()=>CRACK||=canvasTex(512,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.lineCap='round';
  const branch=(x,y,a,len,wd,depth)=>{if(depth>5||len<8)return;const n=4+(Math.random()*3|0);let px=x,py=y;g.lineWidth=wd;g.beginPath();g.moveTo(px,py);for(let i=0;i<n;i++){a+=rand(-.45,.45);px+=cos(a)*len/n;py+=sin(a)*len/n;g.lineTo(px,py);if(Math.random()<.35)branch(px,py,a+rand(-1,1),len*.5,wd*.6,depth+1)}g.stroke()};
  g.shadowColor='#ff2030';g.shadowBlur=14;g.strokeStyle='rgba(255,60,60,1)';for(let i=0;i<11;i++)branch(w/2,h/2,i/11*PI*2+rand(-.2,.2),rand(150,230),6,0);
  g.shadowBlur=0;g.strokeStyle='rgba(255,230,220,.9)';for(let i=0;i<11;i++)branch(w/2,h/2,i/11*PI*2+rand(-.2,.2),rand(60,110),2,2);
  const rg=g.createRadialGradient(w/2,h/2,0,w/2,h/2,90);rg.addColorStop(0,'rgba(255,240,230,.95)');rg.addColorStop(.3,'rgba(255,40,50,.6)');rg.addColorStop(1,'rgba(255,0,20,0)');g.fillStyle=rg;g.fillRect(0,0,w,h)});
 // red rings and spokes on the floor that light up with the bass
 const gridTex=()=>GRID||=canvasTex(512,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.translate(w/2,h/2);g.strokeStyle='rgba(255,40,60,1)';g.shadowColor='#ff2030';g.shadowBlur=8;
  for(let r=40;r<250;r+=34){g.lineWidth=r%68?2:4;g.beginPath();g.arc(0,0,r,0,PI*2);g.stroke()}
  for(let i=0;i<24;i++){const a=i/24*PI*2;g.lineWidth=i%3?1.5:3;g.beginPath();g.moveTo(cos(a)*40,sin(a)*40);g.lineTo(cos(a)*250,sin(a)*250);g.stroke()}
  const fade=g.createRadialGradient(0,0,180,0,0,256);fade.addColorStop(0,'rgba(0,0,0,0)');fade.addColorStop(1,'rgba(0,0,0,1)');g.globalCompositeOperation='destination-out';g.fillStyle=fade;g.fillRect(-256,-256,512,512)});
 const billTex=()=>BILL||=canvasTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.save();g.translate(w/2,h/2);g.fillStyle='#1a0306';g.fillRect(-56,-28,112,56);g.strokeStyle='#ff2a3a';g.lineWidth=4;g.strokeRect(-52,-24,104,48);g.lineWidth=2;g.strokeRect(-46,-18,92,36);
  g.fillStyle='#ff2a3a';g.beginPath();for(let i=0;i<10;i++){const r=i%2?7:16,a=-PI/2+i*PI/5;g.lineTo(cos(a)*r,sin(a)*r)}g.closePath();g.fill();g.font='900 16px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('$',-36,0);g.fillText('$',36,0);g.restore()});
 const flowTex=()=>{if(FLOW)return FLOW;FLOW=canvasTex(128,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<46;i++){const x=Math.random()*w,y=Math.random()*h,len=rand(30,140),a=rand(.25,1);const lg=g.createLinearGradient(0,y,0,y+len);lg.addColorStop(0,'rgba(255,255,255,0)');lg.addColorStop(.5,`rgba(255,255,255,${a})`);lg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=lg;g.fillRect(x,y,rand(2,7),len);g.fillRect(x,y-h,rand(2,7),len)}},false);FLOW.wrapS=FLOW.wrapT=THREE.RepeatWrapping;return FLOW};
 function paint(){auroraTex();coronaTex();skyTex();crackTex();billTex();flowTex();gridTex();try{sfx?.preloadFile?.(RACK_SONG)}catch{}}

 // ---------- the world going dark (tone-mapping exposure) ----------
 let baseExp=1,dimOn=false;
 function dimSet(v){if(!renderer)return;if(!dimOn){if(v<=.005)return;baseExp=renderer.toneMappingExposure;dimOn=true}renderer.toneMappingExposure=baseExp*(1-.9*cl(v))}
 function dimEnd(){if(dimOn&&renderer){renderer.toneMappingExposure=baseExp;dimOn=false}}

 // ---------- shapes ----------
 function starShape(R=1,r=.42){const s=new THREE.Shape();for(let i=0;i<10;i++){const a=PI/2+i*PI/5,rr=i%2?r:R;i?s.lineTo(cos(a)*rr,sin(a)*rr):s.moveTo(cos(a)*rr,sin(a)*rr)}s.closePath();return s}
 function helixGeo(rad,h,turns,phase){const pts=[];for(let i=0;i<=80;i++){const k=i/80,a=phase+k*turns*PI*2;pts.push(V(cos(a)*rad,k*h,sin(a)*rad))}return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),T0==='low'?80:160,.09,6,false)}
 // a jagged lightning bolt from (0,h,0) down to the origin
 function boltGeo(h){const pts=[];let x=0,z=0;const n=14;for(let i=0;i<=n;i++){const k=i/n;if(i&&i<n){x+=rand(-1.4,1.4);z+=rand(-1.4,1.4)}else{x=z=0}pts.push(V(x*(1-k*.3),h*(1-k),z*(1-k*.3)))}
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'catmullrom',0),n*3,.13,4,false)}

 function rackstar(court){sfx?.initAudio?.();const p=sfx?.playFile?sfx.playFile(RACK_SONG,{maxDur:END}):null;
  if(p?.then)p.then(s=>run(court,s),()=>run(court,null));else run(court,null)}

 function run(court,song){
  const R=rimOf(court),base=V(R.x,0,R.z),ev=timeline();
  const objs=[],keep=o=>{scene.add(o);objs.push(o);return o};
  const ctr=base.clone();

  // sky
  const sky=keep(new THREE.Mesh(new THREE.SphereGeometry(372,40,20),new THREE.MeshBasicMaterial({map:skyTex(),transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false})));sky.frustumCulled=false;sky.renderOrder=-4;
  // bass bars in a ring round the hoop
  const NB=Math.round(48*Q),barM=glow(RED,.9),bars=keep(new THREE.InstancedMesh(new THREE.BoxGeometry(.34,1,.34).translate(0,.5,0),barM,NB));bars.frustumCulled=false;const M4=new THREE.Matrix4(),QI=new THREE.Quaternion(),SC=V(),PO=V(),UP=V(0,1,0);
  const barCap=keep(new THREE.InstancedMesh(new THREE.BoxGeometry(.46,.1,.46),glow(HOT,.8),NB));barCap.frustumCulled=false;
  const BR=10.5;
  // floor: red rings and spokes that light up with the bass
  const grid=keep(new THREE.Mesh(new THREE.PlaneGeometry(30,30),glow(RED,0,THREE.FrontSide,gridTex())));grid.rotation.x=-PI/2;grid.position.set(R.x,.03,R.z);
  // scanner line on the floor (before the drop)
  const scan=keep(new THREE.Mesh(new THREE.PlaneGeometry(.22,26),glow(RED,0)));scan.rotation.x=-PI/2;scan.position.set(ctr.x,.04,ctr.z);
  const scanWall=keep(new THREE.Mesh(new THREE.PlaneGeometry(26,3.2),glow(RED,0,THREE.DoubleSide)));scanWall.position.set(ctr.x,1.6,ctr.z);scanWall.rotation.y=PI/2;
  // the charge laser: a thin red line creeping down to the rim during the snare roll
  const charge=keep(new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1,8,1,true).translate(0,-.5,0),glow(RED,0)));charge.position.set(R.x,90,R.z);charge.scale.y=.01;
  // the beam: a white core, a red body and a wide soft glow, with light flowing down it
  const beam=keep(new THREE.Group());beam.position.set(R.x,90,R.z);beam.visible=false;
  const flow=flowTex().clone();flow.needsUpdate=true;flow.repeat.set(3,6);
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,1,24,1,true).translate(0,-.5,0),glow(WHITE,1,THREE.DoubleSide));
  const body1=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,1,32,1,true).translate(0,-.5,0),glow(RED,.75,THREE.DoubleSide,flow));
  const body2=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.4,1,32,1,true).translate(0,-.5,0),glow(DEEP,.35,THREE.DoubleSide,flow));
  for(const m of [core,body1,body2])beam.add(m);
  // ribbons spiralling up the beam and rings sliding down it
  const ribbons=keep(new THREE.Group());ribbons.position.set(R.x,0,R.z);ribbons.visible=false;
  for(let i=0;i<3;i++)ribbons.add(new THREE.Mesh(helixGeo(2.1,34,3.2,i*PI*2/3),glow(i===1?WHITE:RED,.9)));
  const slide=[];for(let i=0;i<5;i++){const m=keep(new THREE.Mesh(new THREE.TorusGeometry(2.4,.07,6,48),glow(HOT,0)));m.rotation.x=PI/2;m.position.set(R.x,0,R.z);slide.push(m)}
  // eight red searchlight pillars round the court
  const NP=T0==='low'?6:8,pillars=[];
  for(let i=0;i<NP;i++){const a=i/NP*PI*2,g=keep(new THREE.Group());g.position.set(R.x+cos(a)*16,0,R.z+sin(a)*16);g.visible=false;
   const m=new THREE.Mesh(new THREE.CylinderGeometry(.22,.75,1,16,1,true).translate(0,.5,0),glow(RED,.4,THREE.DoubleSide,flow));const c=new THREE.Mesh(new THREE.CylinderGeometry(.04,.12,1,8,1,true).translate(0,.5,0),glow(HOT,.7,THREE.DoubleSide));
   g.add(m,c);const foot=sprite(RED,.9);foot.scale.setScalar(3);foot.position.y=.3;g.add(foot);g.userData={a,ph:rand(0,PI*2)};pillars.push(g)}
  // cracks under the hoop and shock rings rolling out on the kicks
  const crack=keep(new THREE.Mesh(new THREE.PlaneGeometry(18,18),glow(RED,0,THREE.FrontSide,crackTex())));crack.rotation.x=-PI/2;crack.position.set(R.x,.05,R.z);crack.rotation.z=rand(0,PI*2);
  const shocks=[];for(let i=0;i<6;i++){const m=keep(new THREE.Mesh(new THREE.RingGeometry(.92,1,64),glow(RED,0,THREE.DoubleSide)));m.rotation.x=-PI/2;m.position.set(R.x,.08,R.z);m.userData.t0=-9;shocks.push(m)}let shockI=0;
  const shock=(t,big=1)=>{const m=shocks[shockI++%shocks.length];m.userData.t0=t;m.userData.big=big};
  // lightning: a few bolts made up front, re-aimed and flashed when they strike
  const NBO=T0==='low'?4:7,bolts=[];
  for(let i=0;i<NBO;i++){const g=keep(new THREE.Group());const geo=boltGeo(60);g.add(new THREE.Mesh(geo,glow(WHITE,0)));const outer=new THREE.Mesh(geo,glow(RED,0));outer.scale.set(3.2,1,3.2);g.add(outer);
   const hit=sprite(RED,0);hit.scale.setScalar(7);hit.position.y=.3;g.add(hit);g.visible=false;g.userData.t0=-9;bolts.push(g)}let boltI=0;
  const strike=(t,where)=>{const g=bolts[boltI++%bolts.length];const a=rand(0,PI*2),r=rand(4,18);g.position.copy(where||V(R.x+cos(a)*r,0,R.z+sin(a)*r));g.rotation.y=rand(0,PI*2);g.userData.t0=t;g.visible=true};
  // red laser fans from the beam
  const lasers=keep(new THREE.Group());lasers.position.set(R.x,11,R.z);lasers.visible=false;const NL=T0==='low'?4:7;
  for(let i=0;i<NL;i++){const a=new THREE.Group();a.rotation.y=i/NL*PI*2;const m=new THREE.Mesh(new THREE.PlaneGeometry(30,.16).translate(15,0,0),glow(RED,1,THREE.DoubleSide));m.rotation.z=-.36;a.add(m);const m2=m.clone();m2.rotation.x=PI/2;a.add(m2);lasers.add(a)}
  let lasT=-9;
  // the black star with a red rim, a halo behind it; turns to face you and spins
  const star=keep(new THREE.Group());star.position.set(R.x,R.y+10,R.z);star.visible=false;
  const spin=new THREE.Group();star.add(spin);
  const starM=new THREE.MeshStandardMaterial({color:0x08080a,metalness:.85,roughness:.28,emissive:0x1a0002});
  const starG=new THREE.ExtrudeGeometry(starShape(),{depth:.26,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:2});starG.translate(0,0,-.13);
  spin.add(new THREE.Mesh(starG,starM));
  const rim1=new THREE.Mesh(new THREE.ShapeGeometry(starShape(1.16,.5)),glow(RED,.95,THREE.DoubleSide));rim1.position.z=-.16;spin.add(rim1);
  const rim2=new THREE.Mesh(new THREE.ShapeGeometry(starShape(1.34,.58)),glow(DEEP,.6,THREE.DoubleSide));rim2.position.z=-.2;spin.add(rim2);
  const halo=sprite(RED,0);halo.scale.setScalar(7);star.add(halo);
  const flare=keep(sprite(WHITE,0));flare.position.set(R.x,R.y+.4,R.z);flare.scale.setScalar(10);
  // ---- the sky after the drop ----
  // a red eclipse hanging right above the beam
  const ecl=keep(new THREE.Group());ecl.position.set(R.x,R.y+80,R.z);ecl.visible=false;
  const eDisc=new THREE.Mesh(new THREE.CircleGeometry(9,48),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide}));
  const eCor=new THREE.Mesh(new THREE.PlaneGeometry(50,50),glow(RED,0,THREE.DoubleSide,coronaTex()));eCor.position.z=-.2;const eCor2=eCor.clone();eCor2.material=eCor.material.clone();eCor2.scale.setScalar(1.5);eCor2.position.z=-.4;
  ecl.add(eCor2,eCor,eDisc);
  // red aurora curtains circling high over the park
  const aur=[];for(let i=0;i<(T0==='low'?1:3);i++){const t2=auroraTex().clone();t2.needsUpdate=true;t2.repeat.set(3+i,1);const m=keep(new THREE.Mesh(new THREE.CylinderGeometry(120+i*40,140+i*40,40+i*10,48,1,true),glow(i===1?HOT:RED,0,THREE.DoubleSide,t2)));m.position.set(R.x,55+i*18,R.z);m.userData.tx=t2;m.frustumCulled=false;aur.push(m)}
  // huge red rings rolling out across the sky from the top of the beam
  const sring=[];for(let i=0;i<4;i++){const m=keep(new THREE.Mesh(new THREE.TorusGeometry(1,.035,6,96),glow(i%2?HOT:RED,0)));m.rotation.x=PI/2;m.position.set(R.x,R.y+70,R.z);m.userData.t0=-9;m.frustumCulled=false;sring.push(m)}let sringI=0;
  const skyRing=(t,big=1)=>{const m=sring[sringI++%sring.length];m.userData.t0=t;m.userData.big=big};
  // red meteors streaking across the sky
  const NM=T0==='low'?5:12,mets=[];for(let i=0;i<NM;i++){const g=keep(new THREE.Group());const tail=new THREE.Mesh(new THREE.PlaneGeometry(1,1).translate(-.5,0,0),glow(RED,0,THREE.DoubleSide));const head=sprite(WHITE,0);head.scale.setScalar(3);g.add(tail,head);g.visible=false;g.userData={t0:-9,v:V(),life:1};mets.push(g)}let metI=0;
  const meteor=t=>{const g=mets[metI++%mets.length],a=rand(0,PI*2),r=rand(60,140);g.position.set(R.x+cos(a)*r,rand(70,110),R.z+sin(a)*r);const d=V(R.x-g.position.x+rand(-60,60),-rand(25,45),R.z-g.position.z+rand(-60,60)).normalize();g.userData.v.copy(d).multiplyScalar(rand(80,130));g.userData.t0=t;g.userData.life=rand(.6,1);g.visible=true;g.lookAt(g.position.clone().add(d));g.rotateY(-PI/2)};
  // a red glow round the edges of the screen that throbs with the bass
  const vig=document.createElement('div');vig.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;background:radial-gradient(ellipse at center,rgba(255,0,30,0) 45%,rgba(255,10,40,.35) 75%,rgba(120,0,10,.85) 100%);mix-blend-mode:screen;transition:none';document.body.append(vig);

  // ---------- the run ----------
  let next=0,pump=0,hush=0,roll=0,dropped=false,brk=false,out=false,dropT=0,brkT=0,slamT=-9,outT=0,dim=0,starYaw=null,whip=0,red=0;
  const D=DROP-OFF;
  const knockAll=(rad,how)=>{for(const pl of nearPlayers(base,rad))body(pl.group,how,.6)};
  const embers=(n,fast=1)=>particles({count:Math.round(n*Q),life:1.8,size:.18,gravity:-1.5*fast,drag:.98,tex:tex.star,make:(i,p,v,c)=>{const an=rand(0,PI*2),r=rand(1,13);p.set(R.x+cos(an)*r,.1,R.z+sin(an)*r);v.set(rand(-.6,.6),rand(2,7)*fast,rand(-.6,.6));c.set(Math.random()<.2?WHITE:Math.random()<.5?RED:HOT)}});
  const bills=n=>particles({count:Math.round(n*Q)+2,life:2.6,size:.62,gravity:-2.2,drag:.975,additive:false,tex:billTex(),make:(i,p,v,c)=>{p.copy(star.position).add(V(rand(-1.5,1.5),rand(-1,1),rand(-1.5,1.5)));v.set(rand(-5,5),rand(1,5),rand(-5,5));c.set(0xffffff)}});
  const suck=n=>particles({count:Math.round(n*Q),life:.8,size:.2,gravity:0,drag:1,tex:tex.star,make:(i,p,v,c)=>{const an=rand(0,PI*2),r=rand(7,15),y=rand(0,10);p.set(R.x+cos(an)*r,y,R.z+sin(an)*r);v.set((R.x-p.x)/.8,(R.y-p.y)/.8,(R.z-p.z)/.8);c.set(Math.random()<.3?WHITE:RED);return {life:.8,delay:Math.random()*.3}}});
  function hit(k,t,a){
   if(k==='start')embers(40,.6);
   else if(k==='roll'){roll=1;pump=Math.max(pump,.7);if(Math.random()<.6)strike(t,V(R.x+rand(-40,40),rand(30,45),R.z+rand(-40,40)))}
   else if(k==='hush'){hush=1;suck(150)}
   else if(k==='drop'){hush=0;roll=0;dropped=true;dropT=t;pump=1.6;beam.visible=ribbons.visible=star.visible=true;for(const p of pillars)p.visible=true;
    flash('#ffffff',.95,.35);setTimeout(()=>flash('#ff1a2e',.6,.8),90);shake(2.4);knockAll(9,'stumble');shock(t,1.7);ecl.visible=true;skyRing(t,1.6);skyRing(t+.15,1);for(let i=0;i<5;i++)meteor(t+i*.05);shock(t+.12,1.1);
    for(let i=0;i<3;i++)strike(t);
    burst(V(R.x,R.y,R.z),[RED,HOT,WHITE],{n:Math.round(260*Q),sp:[6,19],size:.26,life:1.3,g:-7,t:tex.star});
    burst(V(R.x,.2,R.z),[RED,DEEP,HOT],{n:Math.round(160*Q),sp:[4,12],size:.3,life:1.1,g:-9,up:6})}
   else if(k==='kick'&&dropped&&!out){pump=Math.max(pump,1.15);
    shake(a%2?.45:.8);if(a%2===0){shock(t,1);skyRing(t)}if(a%3===1)meteor(t);
    if(a%4===0){bills(10);strike(t)}else if(a%4===2)embers(24,1.4);
    if(a%3===0){lasT=t;lasers.rotation.y=rand(0,PI*2)}}
   else if(k==='break'){brk=true;brkT=t;suck(120)}
   else if(k==='slam'){brk=false;slamT=t;pump=1.8;whip=1;red=1;flash('#ff1a2e',.75,.6);setTimeout(()=>flash('#ffffff',.5,.25),60);shake(2.2);skyRing(t,2);skyRing(t+.1,1.4);skyRing(t+.2,1);for(let i=0;i<6;i++)meteor(t+i*.04);shock(t,2);shock(t+.1,1.3);shock(t+.22,.8);knockAll(8,'stumble');
    for(let i=0;i<4;i++)strike(t);bills(26);burst(V(R.x,R.y,R.z),[RED,WHITE,HOT],{n:Math.round(220*Q),sp:[6,20],size:.26,life:1.3,g:-6,t:tex.star})}
   else if(k==='out'){out=true;outT=t;flash('#ff1a2e',.55,.8);shake(1.4);skyRing(t,2.2);shock(t,2.2);strike(t);strike(t);
    burst(star.position.clone(),[RED,WHITE,DEEP],{n:Math.round(240*Q),sp:[4,15],size:.32,life:1.5,g:-4,t:tex.star})}}

  const job=add(END+3,(k,t0,dt)=>{const sp=song?.pos?.(),t=sp!=null&&!(t0>.6&&sp<.05)?Math.max(0,sp):t0;if(t>=END){job.t=job.dur;return}dt=Math.min(dt,.05);
   while(next<ev.length&&t>=ev[next][0]){const [tt,kk,aa]=ev[next++];try{hit(kk,tt,aa)}catch(e){console.warn('rackstar',e)}}
   pump=Math.max(0,pump-dt*4.2);roll=Math.max(0,roll-dt*2.5);whip=Math.max(0,whip-dt*1.4);red=Math.max(0,red-dt*1.6);
   const leave=out?sm((t-outT)/(END-outT-.1)):0;
   // dark world + red sky
   const want=out?0:dropped?(brk?.8:.72):hush?.85:.66*sm(t/1.4);dim+=(want-dim)*Math.min(1,dt*(dropped&&t-dropT<.3?20:4));dimSet(dim*(1-leave)*(1-red*.35));
   sky.material.opacity=(dropped?1:.85*sm((t-.5)/3))*(1-leave);sky.rotation.y+=dt*(.02+red*.4);
   grid.material.opacity=(dropped?.12+pump*.4:roll*.25)*(1-leave);grid.rotation.z+=dt*(.1+pump*.3);
   // scanner (until the hush)
   const scanO=hush||dropped?0:sm(t/.8)*.85;scan.material.opacity=scanO;scanWall.material.opacity=scanO*.16;const sx=sin(t*1.7)*10;scan.position.x=ctr.x+sx;scanWall.position.x=ctr.x+sx;
   // charge laser creeping down during the roll and the hush
   if(!dropped){const ck=sm((t-4)/(D-4));charge.scale.y=Math.max(.01,ck*(90-R.y));charge.material.opacity=ck>0?.5+.5*sin(t*60)*ck:0}else charge.visible=false;
   // bars
   const barH=out?Math.max(0,1-leave*2):dropped?(brk?.35:1):hush?.15:sm((t-.8)/1.5)*.55+roll*.5;
   for(let i=0;i<NB;i++){const an=i/NB*PI*2,w=Math.abs(sin(i*.9+t*(dropped?7:4)))*.65+.35,h=Math.max(.02,barH*(.4+w*1.7)*(1+pump*.7)*(dropped?1.3:1));
    PO.set(R.x+cos(an)*BR,0,R.z+sin(an)*BR);QI.setFromAxisAngle(UP,-an);SC.set(1,h,1);M4.compose(PO,QI,SC);bars.setMatrixAt(i,M4);PO.y=h+.1;SC.set(1,1,1);M4.compose(PO,QI,SC);barCap.setMatrixAt(i,M4)}
   bars.instanceMatrix.needsUpdate=true;barCap.instanceMatrix.needsUpdate=true;barM.opacity=.38+.3*Math.min(1,pump);
   // beam (thins and flickers in the break)
   if(beam.visible){const k1=eo((t-dropT)/.13),up=out?eo((t-outT)/.5):0,len=Math.max(.01,90*k1*(1-up)),thin=brk?.35+.25*(sin(t*40)>0?1:0):1,
     bw=(1+pump*.55)*thin*(1-up)*(1+whip*.6);
    beam.scale.set(bw,len,bw);core.material.opacity=1-up;body1.material.opacity=.75*(1-up);body2.material.opacity=(.35+pump*.2)*(1-up);
    flow.offset.y+=dt*(2.4+pump*2);body1.rotation.y+=dt*1.5;body2.rotation.y-=dt*.8;
    flare.material.opacity=Math.max(0,(1-(t-dropT)/.6))*1.2+Math.max(0,1-(t-slamT)/.5)+pump*.25*(1-up);flare.scale.setScalar(8+pump*5);
    ribbons.rotation.y+=dt*(3+pump*4+whip*10);const rk=eo((t-dropT-.05)/.5);ribbons.scale.set(1+pump*.3,rk*(1-up),1+pump*.3);for(const m of ribbons.children)m.material.opacity=.9*(1-up)*(brk?.4:1);
    crack.material.opacity=(t-dropT<.2?1:.55+pump*.45)*(1-leave);
    for(let i=0;i<slide.length;i++){const ph=((t-dropT)*(brk?1.6:.7)+i/slide.length)%1,m=slide[i];m.position.y=32*(1-ph);m.scale.setScalar(1+pump*.25+ph*.4);m.material.opacity=sin(ph*PI)*.9*(1-up)}}
   // searchlight pillars: shoot up on the drop, pulse on kicks, sweep the sky in the break, fall at the end
   for(const g of pillars){if(!g.visible)continue;const u=g.userData,grow=eo((t-dropT-.08)/.35),fall=out?eo((t-outT)/.8):0;
    const sweep=brk?.55*sin(t*3.2+u.ph):.12*sin(t*1.3+u.ph);g.rotation.set(sweep*cos(u.a+PI/2)+fall*1.4*cos(u.a),0,sweep*sin(u.a+PI/2)+fall*1.4*sin(u.a));
    g.scale.set(1+pump*.3,Math.max(.01,70*grow*(1-fall)),1+pump*.3);g.children[0].material.opacity=(.22+pump*.25)*(1-fall);g.children[1].material.opacity=(.6+pump*.3)*(1-fall);g.children[2].material.opacity=(.6+pump*.4)*(1-fall)}
   // the sky: eclipse, aurora, rings, meteors; the red screen edge
   const skyK=dropped?eo((t-dropT)/.6)*(1-leave):0;
   if(ecl.visible){ecl.lookAt(camera?camera.getWorldPosition(V()):V(R.x,0,R.z+50));eDisc.material.opacity=skyK;eCor.material.opacity=skyK*(.7+pump*.3);eCor2.material.opacity=skyK*(.25+pump*.35+red*.4);eCor.rotation.z+=dt*.15;eCor2.rotation.z-=dt*.08;ecl.scale.setScalar(.6+skyK*.4+pump*.08+whip*.3)}
   for(let i=0;i<aur.length;i++){const m=aur[i];m.material.opacity=skyK*(.35+pump*.25+red*.3)*(brk?1.3:1);m.userData.tx.offset.x+=dt*(.01+.012*i)*(i%2?-1:1)*(1+pump);m.scale.y=1+pump*.15}
   for(const m of sring){const a=t-m.userData.t0;if(a<0||a>1.6){m.material.opacity=0;continue}m.scale.setScalar(4+eo(a/1.6)*130*(m.userData.big||1));m.material.opacity=(1-a/1.6)*.9;m.scale.z=1+a*3}
   for(const g of mets){if(!g.visible)continue;const u=g.userData,a=t-u.t0;if(a<0)continue;if(a>u.life){g.visible=false;continue}g.position.addScaledVector(u.v,dt);const f=Math.sin(a/u.life*PI);g.children[0].scale.set(18,.35,1);g.children[0].material.opacity=f*.9;g.children[1].material.opacity=f}
   vig.style.opacity=String(dropped&&!out?Math.min(1,.35+pump*.45+red*.5):out?Math.max(0,.5*(1-leave*2)):roll*.4);
   // lightning
   for(const g of bolts){if(!g.visible)continue;const a=t-g.userData.t0;if(a<0||a>.28){g.visible=a<0;continue}const f=a<.05?1:(sin(a*120)>0?.9:.3)*(1-a/.28);
    g.children[0].material.opacity=f;g.children[1].material.opacity=f*.7;g.children[2].material.opacity=f}
   // shock rings
   for(const m of shocks){const a=t-m.userData.t0;if(a<0||a>1){m.material.opacity=0;continue}const r=1+eo(a)*24*(m.userData.big||1);m.scale.setScalar(r);m.material.opacity=(1-a)*.9}
   // lasers
   const la=t-lasT;lasers.visible=la>=0&&la<.4&&!out;if(lasers.visible){lasers.rotation.y+=dt*3.4;for(const g of lasers.children)for(const m of g.children)m.material.opacity=(1-la/.4)*.95}
   // the star: grows in with a bounce, faces you, spins, pulses, whips round on the second slam; shatters at the end
   if(star.visible){const k2=cl((t-dropT-.1)/.6),bounce=k2<1?eo(k2)*(1+.25*sin(k2*PI)):1,gone=out?eo((t-outT)/.25):0;
    star.scale.setScalar(Math.max(.001,3.1*bounce*(1+pump*.18+whip*.3)*(1-gone)));star.position.y=R.y+10+sin(t*2)*.35;
    if(camera){const cw=camera.getWorldPosition(V()),want2=Math.atan2(cw.x-star.position.x,cw.z-star.position.z);if(starYaw==null)starYaw=want2;let d=want2-starYaw;d=Math.atan2(sin(d),cos(d));starYaw+=d*Math.min(1,dt*2);star.rotation.y=starYaw+whip*whip*PI*4}
    spin.rotation.z+=dt*(1.2+pump*3+whip*14);halo.material.opacity=(.55+pump*.45)*(1-gone);starM.emissive.setRGB(.1+pump*.35+red*.4,0,.01)}
  },()=>{dimEnd();vig.remove();song?.stop?.();remove(...objs)});
 }
 return {makers:{owner_rackstar:rackstar},warm:paint}}
