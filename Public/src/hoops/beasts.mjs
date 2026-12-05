// Nova Hoops creature kit: stylised, animated animals and spirit figures built from simple shapes.
// Every builder returns {g, anim(t,o), ...parts}. Creatures face +X with their feet at y=0 (fliers and
// swimmers are centred on their body). anim() is called every frame with the effect's own time.
// o.spirit turns a creature into glowing see-through light (anime "spirit" look).
export function makeBeasts(K){
 const {THREE,V,tex}=K;
 const PI=Math.PI,sin=Math.sin,cos=Math.cos;
 const C=c=>new THREE.Color(c);
 // ---------- materials ----------
 function mat(col,o={}){const c=C(col);
  if(o.spirit)return new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:o.glow??1.1,roughness:.4,metalness:.1,transparent:true,opacity:o.opacity??.78,depthWrite:false,flatShading:!!o.flat});
  return new THREE.MeshStandardMaterial({color:c,roughness:o.rough??.6,metalness:o.metal??.05,emissive:c.clone().multiplyScalar(o.em??.12),emissiveIntensity:1,flatShading:!!o.flat,map:o.map||null})}
 const glowM=(col,op=.9)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
 const S=(r=1,w=16,h=12)=>new THREE.SphereGeometry(r,w,h);
 const mesh=(geo,m,p=[0,0,0],s=null,r=null)=>{const x=new THREE.Mesh(geo,m);x.position.set(...p);if(s)typeof s==='number'?x.scale.setScalar(s):x.scale.set(...s);if(r)x.rotation.set(...r);x.castShadow=true;return x};
 const pivot=(p=[0,0,0])=>{const g=new THREE.Group();g.position.set(...p);return g};
 // a limb hanging down from its pivot
 const limbGeo=(r1,r2,L,seg=10)=>{const g=new THREE.CylinderGeometry(r1,r2,L,seg);g.translate(0,-L/2,0);return g};
 const eyeGlow=(col,s=.5)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));sp.scale.setScalar(s);return sp};
 const eyes=(parent,x,y,z,r,col=0x111111,glow=null)=>[-1,1].map(s=>{const e=mesh(S(r,10,8),new THREE.MeshBasicMaterial({color:glow||col}),[x,y,s*z]);if(glow)e.add(eyeGlow(glow,r*7));parent.add(e);return e});
 // a soft glow halo that makes spirit creatures read from far away
 const halo=(parent,col,s)=>{const sp=eyeGlow(col,s);sp.material.opacity=.35;parent.add(sp);return sp};
 // canvas textures
 const cvs=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t};
 const TX={};
 const stripes=(base,dark)=>TX['st'+base+dark]||(TX['st'+base+dark]=cvs(256,128,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);g.fillStyle=dark;for(let i=0;i<14;i++){const x=i*19+Math.random()*6;g.beginPath();g.moveTo(x,0);g.quadraticCurveTo(x+12,h*.3,x+2,h*.55);g.lineTo(x+7,h*.55);g.quadraticCurveTo(x+16,h*.3,x+9,0);g.fill()}}));
 const spots=(base,dark)=>TX['sp'+base+dark]||(TX['sp'+base+dark]=cvs(256,128,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);g.fillStyle=dark;for(let i=0;i<60;i++){g.beginPath();g.arc(Math.random()*w,Math.random()*h,2+Math.random()*5,0,7);g.fill()}}));
 const hexes=(base,line)=>TX['hx'+base]||(TX['hx'+base]=cvs(256,256,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);g.strokeStyle=line;g.lineWidth=5;for(let y=0;y<6;y++)for(let x=0;x<6;x++){const cx=x*48+(y%2?24:0),cy=y*44;g.beginPath();for(let k=0;k<6;k++){const a=k/6*PI*2;g.lineTo(cx+cos(a)*24,cy+sin(a)*24)}g.closePath();g.stroke()}}));
 const wingTex=(a,b,c)=>TX['w'+a+b+c]||(TX['w'+a+b+c]=cvs(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);const gr=g.createRadialGradient(10,64,4,10,64,120);gr.addColorStop(0,c);gr.addColorStop(.35,a);gr.addColorStop(1,b);g.fillStyle=gr;g.beginPath();g.moveTo(4,64);g.bezierCurveTo(30,-10,140,-10,120,40);g.bezierCurveTo(110,64,60,64,4,64);g.bezierCurveTo(60,70,110,90,96,118);g.bezierCurveTo(70,140,20,110,4,64);g.fill();
  g.fillStyle='rgba(255,255,255,.85)';for(const [x,y,r] of [[90,30,7],[80,96,6],[60,40,4]]){g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.strokeStyle='rgba(0,0,0,.5)';g.lineWidth=3;g.stroke()}));
 const beeTex=()=>TX.bee||(TX.bee=cvs(64,32,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#1a1208':'#ffc21a';g.fillRect(i*8,0,8,h)}}));
 const feather=(col,len,wid)=>{const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(len*.5,wid,len,0);s.quadraticCurveTo(len*.5,-wid,0,0);const g=new THREE.ShapeGeometry(s,6);return g};

 // ---------- tail / neck chains ----------
 // nested pivots: each link bends a little, so a sine on every link makes a smooth swish
 function chain(parent,{n=6,len=1,r0=.2,r1=.05,m,dir=[-1,0,0],cone=false}){const links=[];let p=parent;const seg=len/n;
  for(let i=0;i<n;i++){const k=i/(n-1||1),r=r0+(r1-r0)*k,piv=new THREE.Group();if(i)piv.position.set(dir[0]*seg,dir[1]*seg,dir[2]*seg);p.add(piv);
   const geo=cone&&i===n-1?new THREE.ConeGeometry(r*1.4,seg*1.6,8):S(r,10,8);const x=new THREE.Mesh(geo,m);x.castShadow=true;if(cone&&i===n-1){x.rotation.z=dir[0]<0?PI/2:-PI/2;x.position.set(dir[0]*seg*.6,0,0)}else x.scale.set(seg/r*.75,1,1);piv.add(x);links.push(piv);p=piv}
  return links}
 const swing=(links,t,{amp=.25,freq=3,axis='y',lag=.6,base=0})=>{links.forEach((l,i)=>{l.rotation[axis]=base/links.length+sin(t*freq-i*lag)*amp})};

 // ---------- four-legged animals ----------
 // features: mane, stripes, spots, horns:'bull'|'rhino'|'ram', tusks, trunk, ears:'point'|'round'|'big', fur, hump, tails:n, tailTip
 function quad(o={}){const len=o.len??2.6,h=o.h??1.3,col=o.col??0xb07a4a,bel=o.belly??col,r=h*.34,mo={spirit:o.spirit,glow:o.glow,flat:o.flat};
  const M=mat(col,{...mo,map:o.stripes?stripes(o.stripes[0],o.stripes[1]):o.spots?spots(o.spots[0],o.spots[1]):null}),Mb=mat(bel,mo),Md=mat(o.dark??0x222018,mo);
  const g=new THREE.Group(),body=pivot([0,h,0]);g.add(body);
  body.add(mesh(S(1,20,14),M,[len*.26,r*.1,0],[r*1.25,r*1.12,r*.95]),mesh(S(1,20,14),M,[0,0,0],[len*.42,r*.95,r*.86]),mesh(S(1,20,14),M,[-len*.28,0,0],[r*1.1,r,r*.92]),mesh(S(1,16,10),Mb,[0,-r*.42,0],[len*.38,r*.55,r*.7]));
  if(o.hump)body.add(mesh(S(1,16,10),M,[len*.18,r*.75,0],[r*1.1,r*.8,r*.8]));
  // neck + head
  const neck=pivot([len*.38,r*.45,0]);body.add(neck);const nL=(o.neck??.55)*h;neck.add(mesh(limbGeo(r*.5,r*.6,nL),M,[0,0,0],null,[0,0,-PI/2+.55]));neck.rotation.z=.1;
  const head=pivot([cos(.55)*nL*.9,sin(.55)*nL*.9,0]);neck.add(head);const hs=(o.head??1)*r*.85;
  head.add(mesh(S(1,18,12),M,[0,0,0],[hs*1.15,hs,hs*.95]));const snout=mesh(S(1,14,10),Mb,[hs*.95,-hs*.2,0],[hs*.75,hs*.5,hs*.58]);head.add(snout);
  head.add(mesh(S(hs*.16,8,6),Md,[hs*1.65,-hs*.05,0]));
  const jaw=pivot([hs*.4,-hs*.45,0]);head.add(jaw);jaw.add(mesh(S(1,12,8),Mb,[hs*.55,-hs*.06,0],[hs*.7,hs*.2,hs*.48]));
  const E=eyes(head,hs*.6,hs*.3,hs*.55,hs*.13,0x111111,o.eyeGlow);
  const ear=o.ears||'point';for(const s of [-1,1]){if(ear==='big'){const e=mesh(new THREE.CircleGeometry(hs*.9,16),Md,[-hs*.2,hs*.1,s*hs*.95],null,[0,s*1.2,0]);e.material.side=THREE.DoubleSide;head.add(e)}
   else if(ear==='round')head.add(mesh(S(hs*.28,10,8),M,[-hs*.25,hs*.85,s*hs*.55]));else head.add(mesh(new THREE.ConeGeometry(hs*.28,hs*.7,6),M,[-hs*.2,hs*.95,s*hs*.5],null,[s*.25,0,-.15]))}
  if(o.mane){const mm=mat(o.mane,mo);for(let i=0;i<26;i++){const a=i/26*PI*2,m=mesh(new THREE.ConeGeometry(hs*.32,hs*1.5,6),mm,[-hs*.35,sin(a)*hs*1.0,cos(a)*hs*1.0],null,[-a,0,0]);m.rotateZ(PI/2+.4);head.add(m)}head.add(mesh(S(1,14,10),mm,[-hs*.55,0,0],hs*1.25))}
  if(o.horns==='bull'||o.horns==='ram')for(const s of [-1,1]){const curve=new THREE.CatmullRomCurve3(o.horns==='ram'?[V(-hs*.2,hs*.7,s*hs*.5),V(-hs*.9,hs*1.1,s*hs*1),V(-hs*.9,hs*.1,s*hs*1.2),V(-hs*.2,-hs*.1,s*hs*1.1)]:[V(0,hs*.6,s*hs*.6),V(0,hs*.9,s*hs*1.3),V(hs*.5,hs*1.5,s*hs*1.6)]);head.add(new THREE.Mesh(new THREE.TubeGeometry(curve,16,hs*.12,6),mat(o.hornCol??0xf2e6c8,mo)))}
  if(o.horns==='rhino'){const hm=mat(o.hornCol??0xd8ccb0,mo);head.add(mesh(new THREE.ConeGeometry(hs*.25,hs*1.4,8),hm,[hs*1.35,hs*.55,0],null,[0,0,-.35]),mesh(new THREE.ConeGeometry(hs*.17,hs*.7,8),hm,[hs*.8,hs*.65,0],null,[0,0,-.2]))}
  if(o.tusks){const tm=mat(0xfff4dc,mo);for(const s of [-1,1]){const curve=new THREE.CatmullRomCurve3([V(hs*.9,-hs*.4,s*hs*.4),V(hs*1.8,-hs*1.3,s*hs*.75),V(hs*2.6,-hs*.6,s*hs*.6),V(hs*2.7,hs*.3,s*hs*.2)]);head.add(new THREE.Mesh(new THREE.TubeGeometry(curve,20,hs*.13,8),tm))}}
  let trunk=null;if(o.trunk){const tp=pivot([hs*1.3,-hs*.2,0]);head.add(tp);trunk=chain(tp,{n:7,len:hs*2.4,r0:hs*.28,r1:hs*.13,m:M,dir:[.15,-1,0]})}
  if(o.fur){const fm=mat(o.fur,{...mo,flat:true});for(let i=0;i<60;i++){const a=Math.random()*PI*2,x=(Math.random()-.5)*len*.9;const m=mesh(new THREE.ConeGeometry(r*.18,r*1.1,4),fm,[x,cos(a)*r*.9,sin(a)*r*.85],null,[a+PI/2,0,0]);m.rotation.x=a-PI;body.add(m)}}
  // legs: front pair under the chest, back pair under the hips
  const legs=[];for(const [x,s,ph] of [[len*.3,1,0],[len*.3,-1,PI],[-len*.3,1,PI],[-len*.3,-1,0]]){const hip=pivot([x,-r*.35,s*r*.55]);body.add(hip);const L1=(h-r*.35)*.55,L2=(h-r*.35)*.5;
   hip.add(mesh(limbGeo(r*.36,r*.26,L1),M));const knee=pivot([0,-L1,0]);hip.add(knee);knee.add(mesh(limbGeo(r*.24,r*.2,L2),M));knee.add(mesh(S(1,10,8),Md,[r*.08,-L2,0],[r*.3,r*.14,r*.26]));legs.push({hip,knee,ph,front:x>0})}
  // tail(s)
  const tails=[];const nT=o.tails??1;for(let i=0;i<nT;i++){const a=nT>1?(i/(nT-1)-.5)*1.9:0,tp=pivot([-len*.42,r*.35,0]);tp.rotation.set(a,0,.5+(nT>1?.35:0));body.add(tp);
   const links=chain(tp,{n:o.tailN??6,len:(o.tail??.9)*h,r0:(o.tailR??.12)*h,r1:(o.tailR1??.05)*h,m:o.tailCol?mat(o.tailCol,mo):M});tails.push(links);
   if(o.tailTip){const tip=eyeGlow(o.tailTip,h*.9);links[links.length-1].add(tip)}}
  if(o.spirit)halo(body,o.haloCol??col,len*2.2);
  let ph=0;
  // o: {walk:0..1 (gait size), speed (cycles/s), jaw:0..1, look:-1..1, rear:0..1 (stand up on hind legs)}
  function anim(t,a={}){const w=a.walk??1,sp=a.speed??1.6;ph=t*sp*PI*2;
   for(const L of legs){const s=sin(ph+L.ph);L.hip.rotation.z=s*.55*w+(a.rear&&L.front?a.rear*1.2:0);L.knee.rotation.z=(L.front?1:-1)*Math.max(0,-cos(ph+L.ph))*.7*w}
   body.position.y=h+Math.abs(sin(ph))*.06*h*w;body.rotation.z=(a.rear||0)*.75+sin(ph*2)*.02*w;
   neck.rotation.z=.1+(a.look||0)*.3+sin(ph*2)*.04*w-(a.rear||0)*.5;jaw.rotation.z=-(a.jaw||0)*.7;
   for(const tl of tails)swing(tl,t,{amp:a.tailAmp??.22,freq:a.tailFreq??4,lag:.5});if(trunk)swing(trunk,t,{amp:.18+(a.jaw||0)*.25,freq:2.5,axis:'z',lag:.4})}
  return {g,anim,body,head,jaw,neck,legs,tails,eyes:E,size:len}}

 // ---------- two-legged dinosaurs ----------
 function dino(o={}){const s=o.s??1,col=o.col??0x4a7a3a,bel=o.belly??0xc8b88a,mo={spirit:o.spirit,glow:o.glow},M=mat(col,{...mo,map:o.stripes?stripes(o.stripes[0],o.stripes[1]):null}),Mb=mat(bel,mo),Md=mat(0xf8f0dc,mo);
  const g=new THREE.Group(),hipH=2.1*s,body=pivot([0,hipH,0]);g.add(body);
  body.add(mesh(S(1,22,14),M,[.5*s,.25*s,0],[1.6*s,.95*s,.85*s]),mesh(S(1,18,12),Mb,[.6*s,-.25*s,0],[1.3*s,.6*s,.65*s]),mesh(S(1,18,12),M,[-.6*s,.1*s,0],[1.1*s,.85*s,.75*s]));
  if(o.plates)for(let i=0;i<8;i++){const m=mesh(new THREE.ConeGeometry(.22*s,.7*s,4),mat(o.plates,mo),[(1.3-i*.4)*s,(.95-Math.abs(i-2)*.05)*s,0],null,[0,PI/4,0]);body.add(m)}
  const neck=pivot([1.8*s,.55*s,0]);body.add(neck);neck.rotation.z=.4;neck.add(mesh(S(1,16,12),M,[.35*s,0,0],[.7*s,.55*s,.5*s]));
  const head=pivot([.95*s,.25*s,0]);neck.add(head);const hs=(o.head??1)*s;
  head.add(mesh(S(1,18,12),M,[.35*hs,.05*hs,0],[.8*hs,.55*hs,.5*hs]),mesh(new THREE.BoxGeometry(1.3*hs,.42*hs,.62*hs),M,[1.0*hs,.02*hs,0]));
  const jaw=pivot([.1*hs,-.28*hs,0]);head.add(jaw);jaw.add(mesh(new THREE.BoxGeometry(1.45*hs,.22*hs,.55*hs),Mb,[.8*hs,-.04*hs,0]));
  for(let i=0;i<9;i++){const tt=mesh(new THREE.ConeGeometry(.045*hs,.2*hs,5),Md,[(.45+i*.13)*hs,-.28*hs,(i%2?.24:-.24)*hs],null,[PI,0,0]);head.add(tt);const tb=mesh(new THREE.ConeGeometry(.04*hs,.16*hs,5),Md,[(.45+i*.13)*hs,.1*hs,(i%2?-.22:.22)*hs]);jaw.add(tb)}
  const E=eyes(head,.55*hs,.3*hs,.3*hs,.08*hs,0x111111,o.eyeGlow??0xffb020);
  const mouth=mesh(S(.3*hs,10,8),glowM(o.breath??0xff7a2f,0),[.9*hs,-.15*hs,0]);head.add(mouth);
  if(o.crest)head.add(mesh(new THREE.ConeGeometry(.18*hs,.8*hs,4),mat(o.crest,mo),[.1*hs,.5*hs,0],null,[0,0,.8]));
  // arms: tiny for a rex, long with claws for a raptor
  const arms=[];const aL=(o.arms??.5)*s;for(const sd of [-1,1]){const sh=pivot([1.6*s,-.25*s,sd*.55*s]);body.add(sh);sh.add(mesh(limbGeo(.12*s,.09*s,aL),M));const el=pivot([0,-aL,0]);sh.add(el);el.add(mesh(limbGeo(.08*s,.06*s,aL*.8),M));for(let c=0;c<3;c++)el.add(mesh(new THREE.ConeGeometry(.04*s,.22*s,5),Md,[.1*s,-aL*.8-.05*s,(c-1)*.06*s],null,[0,0,-1.4]));sh.rotation.z=.9;el.rotation.z=1.1;arms.push({sh,el})}
  const legs=[];for(const sd of [-1,1]){const hip=pivot([-.1*s,-.2*s,sd*.62*s]);body.add(hip);hip.add(mesh(S(1,14,10),M,[.1*s,-.45*s,0],[.55*s,.85*s,.42*s]));const knee=pivot([.15*s,-1.05*s,0]);hip.add(knee);knee.add(mesh(limbGeo(.2*s,.14*s,.95*s),M));knee.rotation.z=-.6;
   const ank=pivot([0,-.95*s,0]);knee.add(ank);ank.rotation.z=.6;ank.add(mesh(new THREE.BoxGeometry(.75*s,.14*s,.36*s),M,[.28*s,-.05*s,0]));for(let c=0;c<3;c++)ank.add(mesh(new THREE.ConeGeometry(.06*s,.25*s,5),Md,[.68*s,-.05*s,(c-1)*.13*s],null,[0,0,-PI/2]));legs.push({hip,knee,ank,ph:sd>0?0:PI})}
  const tp=pivot([-1.5*s,.15*s,0]);body.add(tp);tp.rotation.z=.12;const tail=chain(tp,{n:9,len:(o.tail??3.6)*s,r0:.62*s,r1:.08*s,m:M,cone:true});
  if(o.spirit)halo(body,o.haloCol??col,8*s);
  function anim(t,a={}){const w=a.walk??1,sp=a.speed??1.3,ph=t*sp*PI*2;
   for(const L of legs){const k=sin(ph+L.ph);L.hip.rotation.z=k*.6*w;L.knee.rotation.z=-.6-Math.max(0,cos(ph+L.ph))*.5*w;L.ank.rotation.z=.6+Math.max(0,-k)*.3*w}
   body.position.y=hipH+Math.abs(cos(ph))*.12*s*w;body.rotation.z=-.08+(a.pitch||0)+sin(ph*2)*.03*w;body.rotation.y=sin(ph)*.05*w;
   neck.rotation.z=.4+(a.look||0)*.4+sin(ph*2)*.05*w;jaw.rotation.z=-(a.jaw||0)*.85;mouth.material.opacity=(a.breath||0)*.8;mouth.scale.setScalar(1+(a.breath||0));
   for(const A of arms){A.sh.rotation.z=.9+sin(t*5)*.15*(a.flail??0);A.el.rotation.z=1.1+sin(t*6)*.2*(a.flail??0)}
   swing(tail,t,{amp:.12*(1+w),freq:sp*PI,lag:.35});tail[0].rotation.z=sin(ph*2)*.05}
  return {g,anim,body,head,jaw,neck,legs,tail,mouthAt:()=>head.localToWorld(V(1.4*hs,-.15*hs,0)),size:6*s}}

 // ---------- birds, pterosaurs, bats ----------
 // kind: 'bird' (feathers), 'ptero' (skin membrane + crest), 'bat' (dark scalloped membrane)
 function flyer(o={}){const s=o.s??1,kind=o.kind??'bird',col=o.col??0x6a4a2a,mo={spirit:o.spirit,glow:o.glow},M=mat(col,mo),Mh=mat(o.headCol??col,mo),Mk=mat(o.beak??0xffb020,mo);
  const g=new THREE.Group();g.add(mesh(S(1,16,12),M,[0,0,0],[.9*s,.38*s,.36*s]));
  const head=pivot([.95*s,.18*s,0]);g.add(head);head.add(mesh(S(.3*s,14,10),Mh));
  if(kind==='bat'){head.add(mesh(new THREE.ConeGeometry(.1*s,.35*s,4),Mh,[-.05*s,.3*s,.14*s]),mesh(new THREE.ConeGeometry(.1*s,.35*s,4),Mh,[-.05*s,.3*s,-.14*s]))}
  else{const bL=kind==='ptero'?1.3:.45;head.add(mesh(new THREE.ConeGeometry(.1*s,bL*s,8),Mk,[(.2+bL/2)*s,-.04*s,0],null,[0,0,-PI/2]))}
  if(kind==='ptero')head.add(mesh(new THREE.ConeGeometry(.12*s,1.1*s,4),mat(o.crest??0xff5a10,mo),[-.45*s,.2*s,0],null,[0,0,PI/2+.5]));
  eyes(head,.12*s,.1*s,.2*s,.05*s,0x111111,o.eyeGlow);
  const wingM=kind==='bird'?mat(o.wing??col,{...mo}):new THREE.MeshStandardMaterial({color:o.wing??col,emissive:C(o.wing??col).multiplyScalar(o.spirit?1:.15),roughness:.7,side:THREE.DoubleSide,transparent:!!o.spirit,opacity:o.spirit?.8:1,depthWrite:!o.spirit});
  if(kind==='bird')wingM.side=THREE.DoubleSide;
  const wings=[];const span=(o.span??2.4)*s;for(const sd of [-1,1]){const root=pivot([.1*s,.1*s,sd*.25*s]);g.add(root);const tip=pivot([0,0,sd*span*.48]);root.add(tip);
   if(kind==='bird'){for(let i=0;i<7;i++){const f=new THREE.Mesh(feather(col,span*.55,.12*s),wingM);f.rotation.set(-PI/2,0,PI-.15-i*.13);f.position.set(-.05*s*i,0,sd*span*.05*i);(i<3?root:tip).add(f);f.scale.z=sd;if(sd<0)f.rotation.x=PI/2}
    root.add(mesh(new THREE.BoxGeometry(.5*s,.06*s,span*.5),wingM,[-.1*s,0,sd*span*.25]));tip.add(mesh(new THREE.BoxGeometry(.35*s,.04*s,span*.5),wingM,[-.18*s,0,sd*span*.25]))}
   else{const mk=(w0,w1,L)=>{const geo=new THREE.BufferGeometry();const v=kind==='bat'?[0,0,0, -w0,0,0, -w1,0,sd*L*.5, 0,0,sd*L, -w1*.6,0,sd*L*.8]:[0,0,0,-w0,0,0,-w1*.3,0,sd*L];
     geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(kind==='bat'?[0,1,2,0,2,3,2,4,3]:[0,1,2]);geo.computeVertexNormals();return new THREE.Mesh(geo,wingM)};
    root.add(mk(.9*s,.6*s,span*.48));tip.add(mk(.6*s,.4*s,span*.5));root.add(mesh(limbGeo(.05*s,.04*s,span*.48),M,[0,0,0],null,[sd*PI/2,0,0]))}
   wings.push({root,tip,sd})}
  const tailP=pivot([-.9*s,0,0]);g.add(tailP);if(kind==='bird'){for(let i=0;i<5;i++){const f=new THREE.Mesh(feather(col,.9*s,.15*s),wingM);f.rotation.set(-PI/2,0,PI+(i-2)*.22);tailP.add(f)}}else tailP.add(mesh(new THREE.ConeGeometry(.08*s,1*s,5),M,[-.5*s,0,0],null,[0,0,PI/2]));
  if(o.spirit)halo(g,o.haloCol??col,span*1.6);
  function anim(t,a={}){const f=a.flap??(kind==='bat'?9:kind==='ptero'?3:5),amp=a.amp??(a.glide?.15:.75);for(const W of wings){const k=sin(t*f*PI*.6);W.root.rotation.x=W.sd*k*amp;W.tip.rotation.x=W.sd*sin(t*f*PI*.6-.6)*amp*.7}g.children[0].position.y=-sin(t*f*PI*.6)*.06*s;head.rotation.z=(a.look||0)*.4}
  return {g,anim,head,wings,size:span}}

 // ---------- fish, sharks, whales, dolphins ----------
 function fish(o={}){const s=o.s??1,L=(o.len??3)*s,col=o.col??0x5a7a9a,bel=o.belly??0xeaf2f8,mo={spirit:o.spirit,glow:o.glow};
  const pts=[];const prof=o.prof||(k=>Math.pow(Math.sin(Math.PI*Math.pow(k,.75)),.9));for(let i=0;i<=24;i++){const k=i/24;pts.push(new THREE.Vector2(Math.max(.001,prof(k)*L*(o.fat??.16)),k*L-L/2))}
  const geo=new THREE.LatheGeometry(pts,24);geo.rotateZ(-PI/2);const cols=[];const pos=geo.attributes.position,ct=C(col),cb=C(bel),tmp=C(0);for(let i=0;i<pos.count;i++){const y=pos.getY(i)/(L*(o.fat??.16));tmp.copy(cb).lerp(ct,Math.min(1,Math.max(0,(y+.25)*1.6)));cols.push(tmp.r,tmp.g,tmp.b)}geo.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));
  const M=o.spirit?new THREE.MeshStandardMaterial({vertexColors:true,emissive:ct,emissiveIntensity:o.glow??.9,transparent:true,opacity:.8,depthWrite:false,roughness:.4}):new THREE.MeshStandardMaterial({vertexColors:true,roughness:.45,metalness:.1,emissive:ct.clone().multiplyScalar(.1)});
  const g=new THREE.Group(),spine=pivot();g.add(spine);const front=mesh(geo,M);spine.add(front);const FM=mat(o.fin??col,mo);FM.side=THREE.DoubleSide;
  const tri=(a,b,c)=>{const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c],3));gg.computeVertexNormals();return new THREE.Mesh(gg,FM)};
  const fh=L*(o.fat??.16);if(o.dorsal!==false)spine.add(tri([L*.08,fh*.85,0],[-L*.15,fh*.8,0],[-L*.12,fh*(o.dorsalH??2.2),0]));
  const tail=pivot([-L*.48,0,0]);spine.add(tail);const tH=fh*(o.tailH??2.2);if(o.whale){tail.add(tri([0,0,0],[-L*.18,0,tH],[-L*.08,0,0]),tri([0,0,0],[-L*.18,0,-tH],[-L*.08,0,0]))}else tail.add(tri([0,0,0],[-L*.16,tH,0],[-L*.06,0,0]),tri([0,0,0],[-L*.14,-tH*.75,0],[-L*.06,0,0]));
  const fins=[-1,1].map(sd=>{const p=pivot([L*.18,-fh*.45,sd*fh*.7]);p.add(tri([0,0,0],[-L*.12,-fh*.1,sd*fh*(o.whale?2.2:1.3)],[-L*.1,0,0]));spine.add(p);return p});
  const jaw=pivot([L*.32,-fh*.2,0]);spine.add(jaw);if(o.teeth){const tm=mat(0xffffff,mo);for(let i=0;i<10;i++){const a=(i/9-.5)*2.2;jaw.add(mesh(new THREE.ConeGeometry(.03*s,.14*s,5),tm,[cos(a)*fh*.55+L*.06,.05*s,sin(a)*fh*.55],null,[0,0,0]))}}
  eyes(spine,L*.38,fh*.25,fh*.55,fh*.09,0x0a0a0a,o.eyeGlow);
  if(o.spirit)halo(spine,o.haloCol??col,L*1.4);
  function anim(t,a={}){const f=a.swim??2.2,amp=a.amp??.25;spine.rotation.y=sin(t*f*PI)*amp*.25;tail.rotation.y=sin(t*f*PI-1)*amp*(o.whale?0:1);if(o.whale)tail.rotation.z=sin(t*f*PI-1)*amp;for(const [i,p] of fins.entries())p.rotation.x=(i?1:-1)*sin(t*f*PI*.5)*.3;jaw.rotation.z=-(a.jaw||0)*.5}
  return {g,anim,spine,jaw,size:L}}

 // ---------- serpents (cobra, eels): a smooth tube that follows its head ----------
 function serpent(o={}){const N=o.n??40,R=(o.r??.35),col=o.col??0x2a8a3a,bel=o.belly??0xd8c86a,mo={spirit:o.spirit,glow:o.glow};
  const segs=new THREE.InstancedMesh(S(1,14,10),mat(col,{...mo,map:o.pattern?spots(o.pattern[0],o.pattern[1]):null}),N);segs.castShadow=true;segs.frustumCulled=false;
  const g=new THREE.Group();g.add(segs);const head=pivot();g.add(head);const hm=mat(col,mo);head.add(mesh(S(1,16,12),hm,[R*.6,0,0],[R*2.1,R*1.1,R*1.4]));
  let hood=null;if(o.hood){const hg=new THREE.SphereGeometry(1,20,12,0,PI*2,0,PI/2);hood=mesh(hg,mat(o.hood,{...mo}),[-R*.6,0,0],[R*.4,R*3.2,R*4],[0,0,PI/2]);hood.material.side=THREE.DoubleSide;head.add(hood)}
  const jaw=pivot([0,-R*.4,0]);head.add(jaw);jaw.add(mesh(S(1,12,8),mat(bel,mo),[R*1.1,-R*.1,0],[R*1.6,R*.35,R*1.1]));
  const fm=mat(0xffffff,mo);for(const sd of [-1,1])head.add(mesh(new THREE.ConeGeometry(R*.12,R*.8,5),fm,[R*1.9,-R*.55,sd*R*.4],null,[PI,0,0]));
  eyes(head,R*1.3,R*.5,R*.6,R*.2,0x111111,o.eyeGlow??0xff3d3d);
  const tongue=mesh(new THREE.BoxGeometry(R*1.6,R*.06,R*.12),new THREE.MeshBasicMaterial({color:0xff2a4a}),[R*2.6,-R*.2,0]);head.add(tongue);
  const trail=[],Mx=new THREE.Matrix4(),q=new THREE.Quaternion(),X=V(1,0,0),sc=V(),tmp=V();const col0=C(col);
  if(o.spirit)halo(head,o.haloCol??col,R*20);
  // step(headPos): the body follows the path the head took
  function place(hp,t){trail.unshift(hp.clone());while(trail.length>N*4)trail.pop();const d=trail.length>3?hp.clone().sub(trail[3]):V(1,0,0);if(d.lengthSq()>1e-6){d.normalize();q.setFromUnitVectors(X,d);head.quaternion.copy(q)}head.position.copy(hp);
   let acc=0,j=1;for(let i=0;i<N;i++){const want=(i+1)*R*.9;while(j<trail.length-1&&acc+trail[j].distanceTo(trail[j-1])<want){acc+=trail[j].distanceTo(trail[j-1]);j++}const p=trail[Math.min(j,trail.length-1)]||hp;const k=i/N,r=R*(k<.1?.9+k:1-k*.85);
    Mx.compose(p,head.quaternion,sc.set(r*1.3,r,r));segs.setMatrixAt(i,Mx)}segs.instanceMatrix.needsUpdate=true;tongue.scale.x=.5+.5*Math.abs(sin(t*14));jaw.rotation.z=-(o.jawNow||0)*.8;if(hood)hood.scale.y=R*3.2}
  return {g,place,head,set open(v){o.jawNow=v},size:N*R}}

 // ---------- jellyfish ----------
 function jelly(o={}){const s=o.s??1,col=o.col??0xff6ad6;const g=new THREE.Group();const bell=mesh(new THREE.SphereGeometry(1*s,24,14,0,PI*2,0,PI/2),glowM(col,.55));bell.material.side=THREE.DoubleSide;g.add(bell);g.add(mesh(new THREE.SphereGeometry(.6*s,16,10,0,PI*2,0,PI/2),glowM(0xffffff,.35)));
  const lines=[];for(let i=0;i<10;i++){const a=i/10*PI*2,n=14,geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));const l=new THREE.Line(geo,new THREE.LineBasicMaterial({color:col,transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));l.userData={a,n};g.add(l);lines.push(l)}
  halo(g,col,4*s);
  function anim(t,a={}){const pulse=sin(t*3);bell.scale.set(1+pulse*.12,1-pulse*.15,1+pulse*.12);for(const l of lines){const {a:ang,n}=l.userData,p=l.geometry.attributes.position;for(let i=0;i<n;i++){const k=i/n;p.setXYZ(i,cos(ang)*.8*s+sin(t*2+k*5+ang)*.2*s*k,-k*3.2*s,sin(ang)*.8*s+cos(t*2+k*5)*.2*s*k)}p.needsUpdate=true}}
  return {g,anim,size:2*s}}

 // ---------- butterflies + bees (small, many) ----------
 function butterfly(o={}){const s=o.s??.5,g=new THREE.Group(),m=new THREE.MeshBasicMaterial({map:wingTex(o.a??'#ff5cc1',o.b??'#6a1aff',o.c??'#ffe08a'),transparent:true,side:THREE.DoubleSide,depthWrite:false,alphaTest:.05});
  const wings=[-1,1].map(sd=>{const p=pivot();const w=new THREE.Mesh(new THREE.PlaneGeometry(1*s,1*s),m);w.position.set(0,0,sd*.5*s);w.rotation.x=-PI/2;if(sd<0)w.scale.y=-1;p.add(w);g.add(p);return p});
  g.add(mesh(new THREE.CylinderGeometry(.04*s,.03*s,.7*s,6),new THREE.MeshBasicMaterial({color:0x1a1020}),[0,0,0],null,[0,0,PI/2]));
  function anim(t){const k=sin(t*22+(o.ph||0));wings[0].rotation.x=-.2-k*.9;wings[1].rotation.x=.2+k*.9}return {g,anim}}
 function bee(o={}){const s=o.s??.35,g=new THREE.Group();g.add(mesh(S(1,12,8),new THREE.MeshStandardMaterial({map:beeTex(),roughness:.5,emissive:0x3a2a00}),[0,0,0],[.6*s,.4*s,.4*s]));g.add(mesh(S(.25*s,8,6),new THREE.MeshStandardMaterial({color:0x1a1208}),[.6*s,.05*s,0]));
  const wm=new THREE.MeshBasicMaterial({color:0xdff4ff,transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false});const wings=[-1,1].map(sd=>{const p=pivot([0,.3*s,0]);const w=new THREE.Mesh(new THREE.CircleGeometry(.4*s,10),wm);w.position.set(-.1*s,0,sd*.38*s);w.rotation.x=-PI/2;w.scale.set(1,.6,1);p.add(w);g.add(p);return p});
  function anim(t){const k=sin(t*60+(o.ph||0));wings[0].rotation.x=-k*.7;wings[1].rotation.x=k*.7}return {g,anim}}

 // ---------- great ape ----------
 function ape(o={}){const s=o.s??1,col=o.col??0x2a2a30,face=o.face??0x5a4a44,mo={spirit:o.spirit,glow:o.glow},M=mat(col,{...mo,flat:true}),Mf=mat(face,mo);
  const g=new THREE.Group(),body=pivot([0,1.9*s,0]);g.add(body);body.add(mesh(S(1,18,12),M,[0,.3*s,0],[.95*s,1.15*s,1.05*s]),mesh(S(1,14,10),Mf,[.55*s,.25*s,0],[.45*s,.7*s,.75*s]),mesh(S(1,14,10),M,[-.1*s,-.6*s,0],[.75*s,.65*s,.8*s]));
  const head=pivot([.35*s,1.4*s,0]);body.add(head);head.add(mesh(S(.5*s,16,12),M),mesh(S(1,14,10),Mf,[.32*s,-.1*s,0],[.3*s,.32*s,.38*s]),mesh(new THREE.BoxGeometry(.25*s,.12*s,.7*s),M,[.32*s,.22*s,0]));
  const jaw=pivot([.25*s,-.25*s,0]);head.add(jaw);jaw.add(mesh(S(1,10,8),Mf,[.15*s,-.05*s,0],[.25*s,.12*s,.3*s]));eyes(head,.45*s,.1*s,.16*s,.05*s,0x111111,o.eyeGlow);
  const arms=[-1,1].map(sd=>{const sh=pivot([.1*s,.9*s,sd*1.05*s]);body.add(sh);sh.add(mesh(limbGeo(.32*s,.26*s,1.2*s),M));const el=pivot([0,-1.2*s,0]);sh.add(el);el.add(mesh(limbGeo(.26*s,.22*s,1.1*s),M));el.add(mesh(S(1,10,8),Mf,[.05*s,-1.2*s,0],[.3*s,.2*s,.3*s]));return {sh,el,sd}});
  const legs=[-1,1].map(sd=>{const hp=pivot([-.1*s,-.8*s,sd*.5*s]);body.add(hp);hp.add(mesh(limbGeo(.3*s,.24*s,.9*s),M));const kn=pivot([0,-.9*s,0]);hp.add(kn);kn.add(mesh(limbGeo(.22*s,.2*s,.7*s),M));kn.add(mesh(new THREE.BoxGeometry(.5*s,.14*s,.3*s),Mf,[.15*s,-.7*s,0]));return {hp,kn,sd}});
  if(o.spirit)halo(body,o.haloCol??col,7*s);
  // pose: 'walk' (knuckles), 'pound' (chest beat), 'slam' (both fists overhead then down)
  function anim(t,a={}){const pose=a.pose||'walk',k=a.k??0;jaw.rotation.z=-(a.jaw||0)*.6;
   if(pose==='walk'){const ph=t*(a.speed??1.4)*PI*2;body.rotation.z=-.45;body.position.y=1.5*s+Math.abs(sin(ph))*.1*s;for(const A of arms){A.sh.rotation.z=.5+sin(ph+(A.sd>0?0:PI))*.5;A.el.rotation.z=-.2}for(const Lg of legs){Lg.hp.rotation.z=.4+sin(ph+(Lg.sd>0?PI:0))*.4;Lg.kn.rotation.z=-.5}}
   else if(pose==='pound'){body.rotation.z=.1;body.position.y=1.9*s;for(const A of arms){const b=sin(t*14+(A.sd>0?0:PI));A.sh.rotation.z=1.6+b*.25;A.sh.rotation.x=-A.sd*(.9+b*.2);A.el.rotation.z=2.1}for(const Lg of legs){Lg.hp.rotation.z=.2;Lg.kn.rotation.z=-.3}}
   else{const up=Math.min(1,k*2),down=Math.max(0,(k-.5)*2);body.rotation.z=.2*up-.6*down;body.position.y=1.9*s-.5*s*down;for(const A of arms){A.sh.rotation.z=3*up-2.2*down;A.sh.rotation.x=-A.sd*.3;A.el.rotation.z=.3}for(const Lg of legs){Lg.hp.rotation.z=.6*down;Lg.kn.rotation.z=-1*down}}}
  return {g,anim,body,head,arms,size:4*s,fistAt:sd=>arms[sd>0?1:0].el.localToWorld(V(0,-1.25*s,0))}}

 // ---------- turtle (with an island on its back) ----------
 function turtle(o={}){const s=o.s??1,mo={spirit:o.spirit},sh=mat(o.shell??0x3a6a3a,{...mo,map:hexes('#3a6a3a','#1a3a1a')}),M=mat(o.col??0x7aa86a,mo);const g=new THREE.Group();
  const shell=mesh(new THREE.SphereGeometry(2*s,28,14,0,PI*2,0,PI/2),sh,[0,.5*s,0],[1.2,.75,1]);g.add(shell);g.add(mesh(new THREE.CylinderGeometry(2.4*s,2.3*s,.3*s,28),M,[0,.5*s,0]));
  const head=pivot([2.6*s,.8*s,0]);g.add(head);head.add(mesh(S(1,16,12),M,[0,0,0],[.7*s,.55*s,.55*s]));eyes(head,.45*s,.2*s,.32*s,.08*s,0x111111,o.eyeGlow);
  const flips=[[1.6,1],[1.6,-1],[-1.6,1],[-1.6,-1]].map(([x,sd])=>{const p=pivot([x*s,.45*s,sd*1.9*s]);p.add(mesh(S(1,12,8),M,[0,0,sd*.6*s],[.55*s,.15*s,.9*s]));g.add(p);return {p,sd,front:x>0}});
  if(o.island!==false){const isl=pivot([0,1.9*s,0]);g.add(isl);isl.add(mesh(new THREE.CylinderGeometry(1.3*s,1.6*s,.35*s,16),mat(0xe8d090,mo)));const tm=mat(0x8a5a30,mo),lm=mat(0x3ad45a,{...mo,flat:true});
   for(const [x,z,h] of [[-.4,.3,2.2],[.5,-.3,1.7],[.1,.7,1.4]]){const tr=pivot([x*s,0,z*s]);tr.add(mesh(limbGeo(.07*s,.1*s,h*s),tm,[0,h*s,0],null,[0,0,.15]));for(let i=0;i<6;i++){const a=i/6*PI*2,lf=mesh(new THREE.ConeGeometry(.18*s,1*s,4),lm,[cos(a)*.45*s,h*s,sin(a)*.45*s],null,[0,-a,PI/2+.6]);tr.add(lf)}isl.add(tr)}}
  if(o.spirit)halo(g,o.haloCol??0x7aff9a,14*s);
  function anim(t,a={}){for(const F of flips)F.p.rotation.x=F.sd*sin(t*(a.speed??1.5)*PI+(F.front?0:1))*.5;head.rotation.y=sin(t*.8)*.2}
  return {g,anim,size:5*s}}

 // ---------- spirit warrior (giant armoured figure made of light) ----------
 function titan(o={}){const s=o.s??1,col=o.col??0x7a3aff,mo={spirit:true,glow:1.3,opacity:.55},M=mat(col,mo),Mb=mat(o.bone??0xc9a6ff,{...mo,opacity:.7}),Ms=mat(o.blade??0x9fe8ff,{spirit:true,glow:1.8,opacity:.75});
  const g=new THREE.Group(),body=pivot([0,6*s,0]);g.add(body);
  for(let i=0;i<5;i++)body.add(mesh(new THREE.TorusGeometry((1.6-i*.12)*s,.12*s,6,24,PI*1.4),Mb,[0,(1.2-i*.45)*s,0],null,[PI/2,0,-PI*.2]));
  body.add(mesh(new THREE.CylinderGeometry(.25*s,.25*s,3.2*s,8),Mb,[-.3*s,0,0]),mesh(S(1,18,12),M,[0,.2*s,0],[1.4*s,2.2*s,1.9*s]));
  for(const sd of [-1,1])body.add(mesh(S(1,14,10),M,[0,1.6*s,sd*1.9*s],[.9*s,.6*s,.9*s]),mesh(new THREE.ConeGeometry(.3*s,1.3*s,6),Mb,[0,2.3*s,sd*2.2*s],null,[sd*.4,0,0]));
  const head=pivot([.2*s,2.8*s,0]);body.add(head);head.add(mesh(S(1,18,12),Mb,[0,0,0],[.8*s,.95*s,.75*s]),mesh(new THREE.BoxGeometry(.5*s,.35*s,1.1*s),M,[.5*s,-.45*s,0]));
  for(const sd of [-1,1]){const horn=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0,.5*s,sd*.5*s),V(-.2*s,1.5*s,sd*1.1*s),V(-1*s,2.4*s,sd*1.2*s)]),12,.12*s,6),Mb);head.add(horn)}
  const E=eyes(head,.6*s,.1*s,.3*s,.12*s,0xffffff,o.eye??0xffffff);
  const arms=[-1,1].map(sd=>{const sh=pivot([0,1.3*s,sd*2.1*s]);body.add(sh);sh.add(mesh(limbGeo(.45*s,.38*s,2.6*s),M));const el=pivot([0,-2.6*s,0]);sh.add(el);el.add(mesh(limbGeo(.38*s,.3*s,2.3*s),M),mesh(S(1,12,8),Mb,[0,-2.4*s,0],[.5*s,.45*s,.45*s]));return {sh,el,sd}});
  const sword=pivot([0,-2.5*s,0]);arms[1].el.add(sword);sword.add(mesh(new THREE.BoxGeometry(.35*s,9*s,.08*s),Ms,[0,-4.5*s,0]),mesh(new THREE.BoxGeometry(.3*s,.3*s,1.6*s),Mb,[0,0,0]));sword.rotation.z=PI/2;
  const lower=pivot([0,-2*s,0]);body.add(lower);for(let i=0;i<10;i++){const a=i/10*PI*2;lower.add(mesh(new THREE.ConeGeometry(.6*s,4*s,4),M,[cos(a)*1.3*s,-1.8*s,sin(a)*1.3*s],null,[PI,0,0]))}
  halo(body,col,26*s);
  // k: 0..1 through the swing (raise → slash down)
  function anim(t,a={}){const k=a.k??0,up=Math.min(1,k*1.6),dn=Math.max(0,(k-.62)/.38);body.position.y=6*s+sin(t*1.2)*.2*s;
   arms[1].sh.rotation.z=.4+2.6*up-3.2*dn;arms[1].el.rotation.z=.8-.6*up;arms[1].sh.rotation.x=.3;arms[0].sh.rotation.z=.3+sin(t)*.1;arms[0].sh.rotation.x=-.4;arms[0].el.rotation.z=1.1;head.rotation.y=sin(t*.7)*.1;body.rotation.y=-.3*up+.5*dn}
  return {g,anim,body,head,arms,sword,size:14*s,bladeTip:()=>sword.localToWorld(V(0,-9*s,0))}}

 // ---------- giant hand (rises out of the floor) ----------
 function hand(o={}){const s=o.s??1,M=o.spirit===false?mat(o.col??0x1a0a20,{em:.3}):mat(o.col??0x5a1a8a,{spirit:true,glow:1.1,opacity:.75});const g=new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(.9*s,1.1*s,4*s,12),M,[0,-1*s,0]),mesh(new THREE.BoxGeometry(2.2*s,2.4*s,.9*s),M,[0,2*s,0]));
  const fingers=[];for(let i=0;i<4;i++){const f=pivot([(-.8+i*.53)*s,3.2*s,0]);g.add(f);f.add(mesh(limbGeo(.24*s,.22*s,1.4*s),M,[0,0,0],null,[PI,0,0]));const k=pivot([0,1.4*s,0]);f.add(k);k.add(mesh(limbGeo(.22*s,.16*s,1.1*s),M,[0,0,0],null,[PI,0,0]));
   k.add(mesh(new THREE.ConeGeometry(.17*s,.5*s,6),mat(o.nail??0xff3dd6,{spirit:true,glow:1.6}),[0,1.3*s,0]));fingers.push({f,k})}
  const thumb=pivot([1.2*s,1.8*s,0]);g.add(thumb);thumb.rotation.z=-.8;thumb.add(mesh(limbGeo(.27*s,.2*s,1.6*s),M,[0,0,0],null,[PI,0,0]));
  if(o.spirit!==false)halo(g,o.haloCol??o.col??0x5a1a8a,9*s);
  function anim(t,a={}){const c=a.curl??0;for(const [i,F] of fingers.entries()){F.f.rotation.x=-c*1.2+sin(t*3+i)*.06;F.k.rotation.x=-c*1.4}thumb.rotation.x=-c*.9}
  return {g,anim,size:6*s}}

 // ---------- props ----------
 function ufo(o={}){const s=o.s??1,g=new THREE.Group(),M=new THREE.MeshStandardMaterial({color:0xb8c4d8,metalness:.85,roughness:.25});
  g.add(mesh(S(1,32,12),M,[0,0,0],[3.2*s,.55*s,3.2*s]),mesh(new THREE.SphereGeometry(1.2*s,24,12,0,PI*2,0,PI/2),new THREE.MeshStandardMaterial({color:0x7affd6,transparent:true,opacity:.55,emissive:0x2affb0,emissiveIntensity:.6}),[0,.3*s,0]));
  const lights=[];for(let i=0;i<12;i++){const a=i/12*PI*2,l=mesh(S(.16*s,8,6),new THREE.MeshBasicMaterial({color:0xffffff}),[cos(a)*2.85*s,-.05*s,sin(a)*2.85*s]);g.add(l);lights.push(l)}
  const beam=mesh(new THREE.CylinderGeometry(.9*s,3.6*s,1,32,1,true),glowM(o.beam??0x7affd6,0),[0,0,0]);beam.material.side=THREE.DoubleSide;g.add(beam);
  function anim(t,a={}){g.children[0].rotation.y=t*2;lights.forEach((l,i)=>l.material.color.setHSL((i/12+t*.6)%1,1,.6));const h=a.beamH??0;beam.scale.y=Math.max(.01,h);beam.position.y=-h/2;beam.material.opacity=h>0?(.22+.08*sin(t*20)):0}
  return {g,anim,size:7*s}}
 function rocket(o={}){const s=o.s??1,g=new THREE.Group(),W=new THREE.MeshStandardMaterial({color:0xf4f4f8,metalness:.3,roughness:.35}),R=new THREE.MeshStandardMaterial({color:o.col??0xff3d5a,metalness:.4,roughness:.3});
  g.add(mesh(new THREE.CylinderGeometry(.7*s,.8*s,5*s,24),W,[0,2.5*s,0]),mesh(new THREE.ConeGeometry(.7*s,2*s,24),R,[0,6*s,0]),mesh(new THREE.CylinderGeometry(.82*s,.82*s,.4*s,24),R,[0,1.2*s,0]));
  g.add(mesh(new THREE.CircleGeometry(.35*s,16),new THREE.MeshStandardMaterial({color:0x3cc8ff,emissive:0x1a6aff,emissiveIntensity:.8}),[0,3.6*s,.79*s]));
  for(let i=0;i<4;i++){const a=i/4*PI*2,f=mesh(new THREE.BoxGeometry(.08*s,1.6*s,1.2*s),R,[cos(a)*.9*s,.6*s,sin(a)*.9*s],null,[0,-a,0]);g.add(f)}
  const flame=mesh(new THREE.ConeGeometry(.65*s,3*s,16),glowM(0xffb020,.9),[0,-1.5*s,0],null,[PI,0,0]);g.add(flame);const core=mesh(new THREE.ConeGeometry(.35*s,1.8*s,12),glowM(0xffffff,.9),[0,-.9*s,0],null,[PI,0,0]);g.add(core);
  function anim(t,a={}){const f=a.thrust??1;flame.scale.set(1+sin(t*40)*.1,f*(1+sin(t*33)*.2),1);core.scale.set(1,f,1);flame.material.opacity=core.material.opacity=f>0?.9:0}
  return {g,anim,size:8*s}}
 function shuriken(o={}){const s=o.s??1,sh=new THREE.Shape();for(let i=0;i<8;i++){const a=i/8*PI*2,r=i%2?.32*s:1.5*s;i?sh.lineTo(cos(a)*r,sin(a)*r):sh.moveTo(cos(a)*r,sin(a)*r)}sh.closePath();const hole=new THREE.Path();hole.absarc(0,0,.18*s,0,PI*2,true);sh.holes.push(hole);
  const geo=new THREE.ExtrudeGeometry(sh,{depth:.1*s,bevelEnabled:true,bevelThickness:.05*s,bevelSize:.06*s,bevelSegments:1});geo.center();const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:o.col??0xc8d4e8,metalness:.95,roughness:.15,emissive:C(o.glow??0x3c9dff).multiplyScalar(.25)}));m.rotation.x=PI/2;const g=new THREE.Group();g.add(m);return {g,anim:t=>{m.rotation.z=t*18},size:3*s}}
 function speaker(o={}){const s=o.s??1,g=new THREE.Group(),B=new THREE.MeshStandardMaterial({color:0x15161d,roughness:.5,metalness:.3});g.add(mesh(new THREE.BoxGeometry(1.6*s,3*s,1.4*s),B,[0,1.5*s,0]));
  const cones=[[2.1,.6],[.7,.35]].map(([y,r])=>{const c=mesh(new THREE.CircleGeometry(r*s,24),new THREE.MeshStandardMaterial({color:0x2a2c38,emissive:C(o.col??0xff3dd6),emissiveIntensity:.25}),[.81*s,y*s,0],null,[0,PI/2,0]);g.add(c);const rg=mesh(new THREE.RingGeometry(r*s,(r+.08)*s,24),glowM(o.col??0xff3dd6,.9),[.82*s,y*s,0],null,[0,PI/2,0]);g.add(rg);return c});
  function anim(t,a={}){const b=a.beat??0;for(const c of cones)c.scale.setScalar(1+b*.25);}return {g,anim,size:3*s}}

 return {quad,dino,flyer,fish,serpent,jelly,butterfly,bee,ape,turtle,titan,hand,ufo,rocket,shuriken,speaker,mat,glowM,mesh,pivot,eyeGlow,cvs,stripes,hexes}}
