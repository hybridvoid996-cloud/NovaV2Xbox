// Owner effect "Gynecologist": green, iced out. Timed to its own clip (audio/gyno.mp3, 0:00 to 0:20 of the song); every
// beat below was measured from the clip.
//  0-7.2  the soft intro: on every beat a green ring the shape of the court rises up out of the floor; green fireflies
//         drift up; the floor lines glow
//  6.25   the charge: the world goes dark, the camera drops down by the hoop, energy gets pulled into the rim
//  7.72   THE DROP / THE BEAM: a green beam slams onto the hoop: impact frame, cracks, spikes, three green helix ribbons
//         wind round the beam, crystals float up round it, rings slide down it, lightning arcs out on the kicks; the
//         camera is punched and the screen zooms on every kick
//  10.92  the beam implodes and the sky turns green
//  11.0   two iced-out chains drop out of the sky and dangle over the middle of the court: a tennis chain with the YVL
//         pendant and a Cuban link with the spiked pendant; diamonds sparkle green, light rays behind them, stars orbit,
//         smoke rolls across the floor; they swing on the kicks
//  17.05  the chains snap: the YVL pendant whips into the hoop (17.80), then the spiked one (18.54): gems shatter,
//         smoke blasts, star bursts, shockwaves, lightning
//  19.22  a giant glowing YVL rises over the hoop; 19.71 / 19.91 last hits, then the day comes back (20.2)
import {tier} from './perf.mjs?v=15';
export const GYNO_SONG='/src/hoops/audio/gyno.mp3';
const END=20.2;
const INTRO=[0.12,0.45,0.65,0.87,1.08,1.45,1.85,2.2,2.54,2.96,3.3,3.56,3.88,4.07,4.29,4.78,5.15,5.62,5.86,6.05,6.25,6.65,6.9,7.21];
const KICKS=[7.72,8.27,8.48,10.21,10.92,11.6,12.08,12.29,13.24,14.02,14.7,15.21,15.43,15.65,15.89,16.11,17.05,17.8,18.54,19.22,19.71,19.91];
const SNARES=[7.95,8.18,8.42,8.69,9.02,9.73,9.97,10.33,10.59,11.3,11.64,12.12,12.5,12.83,13.31,13.54,13.79,14.14,14.41,14.57,15.13,15.45,15.69,15.93,16.09,16.31,16.64,16.88,17.12,17.35,17.59,17.95,18.21,18.65,18.92,19.26,19.51,19.74];
const T={charge:6.25,slam:7.72,off:10.92,drop:11.0,snap:17.05,land:[17.8,18.54],logo:19.22,fin:19.71,fade:19.95};

export function gynoMakers(K,renderer,sfx){
 const {THREE,V,rand,ease,particles,flash,shake,add,remove,rimOf,RIM_X,scene,camera,tex,burst,ring,pillar,L,S,bolt,nearPlayers,body,helix}=K;
 const PI=Math.PI,sin=Math.sin,cos=Math.cos,sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const GRN=0x2bff6a,LIME=0xb6ff9a,DEEP=0x04501c,MINT=0xe0ffe8,ICE=0xd8fff0;
 const canvasEl=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c};
 const texOf=(c,srgb=true)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 const glowMat=(col,o=0,side=THREE.FrontSide,map=null)=>new THREE.MeshBasicMaterial({color:col,map,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side});
 const sprite=(col,o=0,map=tex.soft)=>new THREE.Sprite(new THREE.SpriteMaterial({map,color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));

 // ---------- textures ----------
 let ENV=null,SKY=null,BEAMT=null,CRACK=null,RAYS=null;
 function env(){if(ENV)return ENV;const t=texOf(canvasEl(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#001a08');gr.addColorStop(.42,'#1aff6a');gr.addColorStop(.5,'#ffffff');gr.addColorStop(.58,'#00381a');gr.addColorStop(1,'#000402');g.fillStyle=gr;g.fillRect(0,0,w,h);
   g.fillStyle='rgba(255,255,255,.97)';for(const x of [20,110,200,290,380,460])g.fillRect(x,20,22,70);g.fillStyle='rgba(120,255,170,.9)';for(const x of [60,250,420])g.fillRect(x,150,60,22);g.fillStyle='rgba(180,230,255,.8)';for(const x of [160,340])g.fillRect(x,180,40,30)}));
  t.mapping=THREE.EquirectangularReflectionMapping;try{const pm=new THREE.PMREMGenerator(renderer);ENV=pm.fromEquirectangular(t).texture;pm.dispose();t.dispose()}catch{ENV=t}return ENV}
 // a black-green night with green aurora curtains
 const greenSky=()=>SKY||=texOf(canvasEl(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#000402');gr.addColorStop(.32,'#001a0a');gr.addColorStop(.45,'#04602a');gr.addColorStop(.5,'#7dffb0');gr.addColorStop(.53,'#012a10');gr.addColorStop(1,'#000000');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let k=0;k<5;k++){g.beginPath();const y0=h*rand(.12,.32);for(let x=0;x<=w;x+=8)g.lineTo(x,y0+sin(x*.012+k)*24+sin(x*.031+k*2)*10);g.lineWidth=rand(30,70);g.strokeStyle=`rgba(60,255,140,${rand(.08,.18)})`;g.shadowColor='#3dff8a';g.shadowBlur=40;g.stroke()}g.shadowBlur=0;
  for(let i=0;i<700;i++){const y=Math.pow(Math.random(),1.3)*h*.42;g.fillStyle=`rgba(${rand(190,240)|0},255,${rand(200,240)|0},${rand(.25,.9)*(1-y/(h*.45))})`;g.beginPath();g.arc(rand(0,w),y,Math.random()<.06?rand(1.2,2.2):rand(.4,1),0,PI*2);g.fill()}}));
 const beamTex=()=>BEAMT||=(()=>{const t=texOf(canvasEl(128,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.3,'rgba(255,255,255,.5)');gr.addColorStop(.5,'rgba(255,255,255,1)');gr.addColorStop(.7,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2;for(let i=0;i<22;i++){let x=rand(10,w-10),y=rand(0,h);g.beginPath();g.moveTo(x,y);for(let j=0;j<8;j++){x+=rand(-8,8);y+=rand(10,30);g.lineTo(x,y)}g.stroke()}}),false);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
 const crackTex=()=>CRACK||=texOf(canvasEl(512,512,(g,w)=>{const c=w/2;g.strokeStyle='#fff';g.shadowColor='#3dff8a';g.shadowBlur=12;g.lineCap='round';
  const br=(x,y,a,len,lw)=>{if(len<14||lw<.6)return;g.lineWidth=lw;g.beginPath();g.moveTo(x,y);let px=x,py=y;const n=4+(Math.random()*4|0);for(let i=0;i<n;i++){a+=rand(-.5,.5);px+=cos(a)*len/n;py+=sin(a)*len/n;g.lineTo(px,py)}g.stroke();if(Math.random()<.7)br(px,py,a+rand(-.9,.9),len*.62,lw*.7);br(px,py,a+rand(-.3,.3),len*.7,lw*.75)};
  for(let i=0;i<13;i++)br(c,c,i/13*PI*2+rand(-.2,.2),rand(120,200),rand(4,7));const gr=g.createRadialGradient(c,c,0,c,c,80);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)}),false);
 // light rays fanning out behind the chains
 const raysTex=()=>RAYS||=texOf(canvasEl(512,512,(g,w)=>{const c=w/2;for(let i=0;i<28;i++){const a=i/28*PI*2+rand(-.05,.05),wd=rand(.02,.07);g.beginPath();g.moveTo(c,c);g.arc(c,c,c,a-wd,a+wd);g.closePath();const gr=g.createRadialGradient(c,c,0,c,c,c);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fill()}}),false);

 // ---------- the jewellery ----------
 // Everything is built from strokes: a white-gold tube for the metal, rows of diamonds set along it (one instanced
 // mesh per piece), and a faint green neon copy round it for the glow.
 const P2=(pts)=>pts.map(([x,y])=>V(x,y,0));
 // YVL monogram (tall, calligraphic like the pendant): Y with curled arms, a V through the stem, L with a swept foot
 const YVL=[{p:P2([[-1.05,1.75],[-.85,1.4],[-.45,1.0],[-.05,.62]]),r:.11},{p:P2([[1.0,1.85],[.82,1.45],[.42,1.0],[.02,.62]]),r:.11},{p:P2([[-1.05,1.75],[-1.25,1.95],[-1.05,2.1]]),r:.07},{p:P2([[1.0,1.85],[1.2,2.05],[1.0,2.2]]),r:.07},
  {p:P2([[0,.62],[-.08,.1],[-.15,-.45]]),r:.12},{p:P2([[-.72,.35],[-.35,-.1],[-.05,-.6],[.28,-.1],[.68,.38]]),r:.085},
  {p:P2([[-.32,-.25],[-.36,-.8],[-.3,-1.4],[-.12,-1.62],[.3,-1.6],[.75,-1.45],[1.0,-1.25]]),r:.11},{p:P2([[1.0,-1.25],[1.08,-1.05],[.9,-.95],[.8,-1.1]]),r:.06},{p:P2([[-.32,-.25],[-.5,-.12],[-.62,-.3]]),r:.06}];
 // the spiked pendant: a crossed X in the middle, barbed wings, a crown of spikes and a blade at the bottom
 const SPIKY=(()=>{const s=[];const mir=(pts,r)=>{s.push({p:P2(pts),r});s.push({p:P2(pts.map(([x,y])=>[-x,y])),r})};
  mir([[-.9,1.1],[-.3,.3],[0,0],[.35,-.45],[.95,-1.2]],.13);
  mir([[-.15,.15],[-.7,.55],[-1.35,.65],[-1.85,.35],[-2.0,-.15],[-1.7,-.6]],.1);
  mir([[-.25,-.2],[-.75,-.55],[-1.2,-.9],[-1.45,-1.35]],.09);
  mir([[-1.35,.65],[-1.55,1.1]],.06);mir([[-1.85,.35],[-2.3,.6]],.06);mir([[-2.0,-.15],[-2.45,-.1]],.06);mir([[-1.7,-.6],[-2.05,-.85]],.06);mir([[-1.2,-.9],[-1.15,-1.3]],.05);mir([[-.7,.55],[-.75,.95]],.05);
  s.push({p:P2([[0,.0],[0,.6],[0,1.35]]),r:.1});mir([[0,.6],[-.35,1.15],[-.4,1.55]],.07);s.push({p:P2([[0,-.1],[0,-.9],[0,-1.75]]),r:.11});mir([[0,-1.0],[-.25,-1.2],[0,-1.75]],.05);
  return s})();
 function chainCurve(drop,span){return new THREE.CatmullRomCurve3([V(-span,drop+6.5,-.6),V(-span*.8,drop+4,0),V(-span*.45,drop+1.6,.25),V(0,drop,.35),V(span*.45,drop+1.6,.25),V(span*.8,drop+4,0),V(span,drop+6.5,-.6)])}
 const pieceGeo=new Map();
 // build a stroke piece: metal tubes + diamond setting points (local)
 function strokes(list){const tubes=[],gems=[];for(const {p,r} of list){const cu=new THREE.CatmullRomCurve3(p),len=cu.getLength(),seg=Math.max(8,Math.round(len*14));const geo=new THREE.TubeGeometry(cu,seg,r,10,false);tubes.push(geo);
   const n=Math.max(2,Math.round(len/(r*1.25)));for(let i=0;i<=n;i++){const u=i/n,pt=cu.getPointAt(u),tg=cu.getTangentAt(u),nm=V(-tg.y,tg.x,0).normalize();
    for(const side of [1,-1])for(const k of r>.09?[-.5,.5]:[0]){gems.push({p:pt.clone().addScaledVector(nm,k*r*1.05).add(V(0,0,side*r*.82)),s:r*.62*(r>.09?.9:1.2),n:side})}}
   // round end caps (a gem on each end)
   for(const e of [0,1]){const pt=cu.getPointAt(e);gems.push({p:pt.clone().add(V(0,0,r*.9)),s:r*.9,n:1})}}
  return {tubes,gems}}
 function mats(){const E=env();
  const metal=new THREE.MeshPhysicalMaterial({color:0xc9ced6,metalness:1,roughness:.18,envMap:E,envMapIntensity:1.6,clearcoat:.6,emissive:0x0a3318,emissiveIntensity:.6,toneMapped:false,fog:false});
  const gem=new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:0,iridescence:.7,iridescenceIOR:2,envMap:E,envMapIntensity:3.6,clearcoat:1,flatShading:true,emissive:0x1a7a3a,emissiveIntensity:.35,toneMapped:false,fog:false});
  const neon=glowMat(GRN,.16);return {metal,gem,neon}}
 const GEMG=new THREE.OctahedronGeometry(1,0);
 function gemMesh(list,M,col=()=>0xffffff){const im=new THREE.InstancedMesh(GEMG,M.gem,list.length),m4=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();
  list.forEach((g,i)=>{q.setFromEuler(new THREE.Euler(rand(0,PI),rand(0,PI),rand(0,PI)));m4.compose(g.p,q,V(g.s,g.s*1.2,g.s));im.setMatrixAt(i,m4);im.setColorAt(i,c.set(col(i)))});return im}
 const iceCol=i=>[0xffffff,0xffffff,0xe8fff0,0xd8fff2,0xc8ffd8,0xeaf6ff][i%6];
 // a pendant: metal strokes + diamonds + neon halo + bail, pivoting at its bail
 function pendant(list,M,scale){const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);const {tubes,gems}=strokes(list);
  for(const geo of tubes){inner.add(new THREE.Mesh(geo,M.metal));inner.add(new THREE.Mesh(geo,M.neon))}
  const gm=gemMesh(gems,M,iceCol);inner.add(gm);
  const top=Math.max(...list.flatMap(s=>s.p.map(p=>p.y)));const bail=new THREE.Mesh(new THREE.TorusGeometry(.22,.07,10,24),M.metal);bail.position.y=top+.25;inner.add(bail);inner.position.y=-(top+.45);
  inner.scale.setScalar(scale);inner.position.multiplyScalar(scale);g.userData={gemPos:gems.map(x=>x.p.clone().multiplyScalar(scale).add(inner.position)),inner};return g}
 // tennis chain: one big diamond in a square setting every few cm
 function tennis(curve,M){const n=70,box=new THREE.InstancedMesh(new THREE.BoxGeometry(.16,.16,.1),M.metal,n),gems=[],m4=new THREE.Matrix4(),q=new THREE.Quaternion(),z=V(0,0,1);
  for(let i=0;i<n;i++){const u=i/(n-1),p=curve.getPointAt(u),tg=curve.getTangentAt(u);q.setFromUnitVectors(V(1,0,0),tg);m4.compose(p,q,V(1,1,1));box.setMatrixAt(i,m4);gems.push({p:p.clone().add(V(0,0,.07)),s:.085})}
  const g=new THREE.Group();g.add(box,gemMesh(gems,M,iceCol));return g}
 // Cuban link: flattened rings turned a quarter on each link, each one paved with diamonds
 function cuban(curve,M){const n=84,link=new THREE.InstancedMesh(new THREE.TorusGeometry(.2,.085,8,20),M.metal,n),gems=[],m4=new THREE.Matrix4(),q=new THREE.Quaternion(),q2=new THREE.Quaternion();
  for(let i=0;i<n;i++){const u=i/(n-1),p=curve.getPointAt(u),tg=curve.getTangentAt(u);q.setFromUnitVectors(V(1,0,0),tg);q2.setFromAxisAngle(V(1,0,0),i%2?PI/2*.8:0);q.multiply(q2);m4.compose(p,q,V(1.35,1,.6));link.setMatrixAt(i,m4);
   for(const k of [-1,1])gems.push({p:p.clone().add(V(0,k*.12,.12).applyQuaternion(q)),s:.07})}
  const g=new THREE.Group();g.add(link,gemMesh(gems,M,iceCol));return g}
 // the whole thing: two necklaces hanging from an invisible neck. Group origin = the top of the chains.
 function buildJewels(){const M=mats(),g=new THREE.Group();
  const c1=chainCurve(-6.4,3.2),c2=chainCurve(-9.2,4.2);c1.points.forEach(p=>p.y+=0);
  const n1=tennis(c1,M),n2=cuban(c2,M);n1.position.x=-1.7;n2.position.set(1.7,0,-.5);g.add(n1,n2);
  const yvl=pendant(YVL,M,1.25),spk=pendant(SPIKY,M,1.05);yvl.position.copy(c1.getPointAt(.5)).add(V(-1.7,0,0));spk.position.copy(c2.getPointAt(.5)).add(V(1.7,0,-.5));g.add(yvl,spk);
  // light rays and a glow behind each pendant
  const rays=[yvl,spk].map((p,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),glowMat(GRN,0,THREE.DoubleSide,raysTex()));m.position.set(0,i?-2.2:-2.4,-.8);m.scale.setScalar(i?6.5:6);p.add(m);const s=sprite(GRN,0);s.position.set(0,i?-2.2:-2.4,-.6);s.scale.setScalar(i?5.5:5);p.add(s);return {m,s}});
  const tw=[];for(let i=0;i<14;i++){const s=sprite(0xffffff,0,tex.star);const host=i%2?yvl:spk;host.add(s);s.userData={t:rand(0,1),host};tw.push(s)}
  g.userData={yvl,spk,rays,tw,M,mats:[M.metal,M.gem,M.neon]};return g}
 let warmed=false;function warm(){if(warmed)return;warmed=true;try{const g=buildJewels();g.position.set(0,-900,0);g.traverse(o=>o.frustumCulled=false);const c=new THREE.PerspectiveCamera();(renderer.compileAsync?renderer.compileAsync(g,c,scene):Promise.resolve(renderer.compile(g,c,scene))).catch(()=>{})}catch{}}
 const paint=()=>{try{env();greenSky();beamTex();crackTex();raysTex();warm()}catch{}};
 try{(self.requestIdleCallback||(f=>setTimeout(f,400)))(paint,{timeout:9000})}catch{}

 function gyno(court){sfx?.initAudio?.();const p=sfx?.playFile?sfx.playFile(GYNO_SONG,{maxDur:END}):null;
  if(p?.then)p.then(s=>run(court,s),()=>run(court,null));else run(court,null)}

 function run(court,song){
  const G=court.group,W=(x,y,z)=>G.localToWorld(V(x,y,z)),rim=rimOf(court),mid=W(0,0,0),rimF=V(rim.x,.06,rim.z);
  const objs=[],keep=o=>{scene.add(o);objs.push(o);return o},keepG=o=>{G.add(o);objs.push(o);return o};
  const HL=COURT_L/2+1.2,HW=COURT_W/2+1.2;
  const near=camera?camera.getWorldPosition(V()).distanceTo(mid)<75:false,cv=renderer?.domElement;
  const base=renderer?.toneMappingExposure??1;let dimV=0;
  const sky=keep(new THREE.Mesh(new THREE.SphereGeometry(374,48,24),new THREE.MeshBasicMaterial({map:greenSky(),transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false})));sky.frustumCulled=false;sky.renderOrder=-4;
  // court-shaped rings (ellipses) that rise out of the floor
  const RINGG=new THREE.TorusGeometry(1,.018,6,160);
  function courtRing(big=false){const m=new THREE.Mesh(RINGG,glowMat(big?MINT:GRN,.9));m.rotation.x=PI/2;m.scale.set(HL*1.05,HW*1.12,big?2:1);G.add(m);const sp=rand(3.5,5.5)*(big?1.4:1);
   add(big?2.2:1.8,(k,t)=>{m.position.y=.1+t*sp;const s=1+k*.08;m.scale.set(HL*1.05*s,HW*1.12*s,1);m.material.opacity=(big?1:.85)*(1-k)*(1-k)},()=>{G.remove(m);m.material.dispose()})}
  const edge=keepG(new THREE.Mesh(new THREE.TorusGeometry(1,.025,6,160),glowMat(GRN,0)));edge.rotation.x=PI/2;edge.scale.set(HL*1.05,HW*1.12,1);edge.position.y=.08;
  const floorGlow=keepG(new THREE.Mesh(new THREE.CircleGeometry(1,64),glowMat(GRN,0,THREE.FrontSide,tex.soft)));floorGlow.rotation.x=-PI/2;floorGlow.scale.set(HL*1.3,HW*1.6,1);floorGlow.position.y=.05;
  // ---- the beam ----
  const bt=beamTex().clone();bt.needsUpdate=true;bt.repeat.set(1,3);
  const beam=[[.8,0xffffff,1,bt],[1.8,LIME,.65,bt],[3.2,GRN,.32,null],[5.6,DEEP,.2,null]].map(([r,col,o,map])=>{const geo=new THREE.CylinderGeometry(r,r,1,40,1,true);geo.translate(0,.5,0);const m=keep(new THREE.Mesh(geo,glowMat(col,0,THREE.DoubleSide,map)));m.position.set(rim.x,rim.y,rim.z);m.userData.o=o;m.visible=false;return m});
  // three ribbons winding round the beam
  const ribbons=[0,1,2].map(i=>{const pts=[];for(let k=0;k<=120;k++){const y=k/120*40,a=k*.32+i*PI*2/3;pts.push(V(cos(a)*2.4,y,sin(a)*2.4))}const geo=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),240,.09,6,false);const m=keep(new THREE.Mesh(geo,glowMat(i===1?0xffffff:GRN,0)));m.position.set(rim.x,rim.y-2,rim.z);return m});
  const bRings=[0,1,2,3,4,5].map(i=>{const m=keep(new THREE.Mesh(new THREE.TorusGeometry(3,.12,8,64),glowMat(i%2?0xffffff:GRN,0)));m.rotation.x=PI/2;m.userData.ph=i/6;return m});
  const bGlow=keep(sprite(GRN));bGlow.position.copy(rim);
  const suck=keep(new THREE.Mesh(new THREE.SphereGeometry(1,40,24),glowMat(GRN,0,THREE.BackSide)));suck.position.copy(rim);
  // crystals floating up round the beam
  const NC=40,crys=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.22,0),new THREE.MeshPhysicalMaterial({color:0xc8ffd8,emissive:0x1aff6a,emissiveIntensity:.8,metalness:0,roughness:.05,flatShading:true,transparent:true,opacity:.95,toneMapped:false,fog:false,envMap:env(),envMapIntensity:2}),NC);
  crys.frustumCulled=false;keep(crys);crys.visible=false;const cr=[...Array(NC)].map(()=>({a:rand(0,PI*2),r:rand(2.5,7),y:rand(0,3),v:rand(1.5,4),s:rand(.6,1.6),sp:rand(-3,3)}));
  const flat=(geo,mat)=>{const m=keep(new THREE.Mesh(geo,mat));m.rotation.x=-PI/2;return m};
  const crackM=flat(new THREE.PlaneGeometry(24,24),glowMat(GRN,0,THREE.FrontSide,crackTex()));crackM.position.set(rim.x,.08,rim.z);
  // ---- the jewels ----
  const J=keep(buildJewels());J.visible=false;const JU=J.userData;const hang=V(mid.x,14.5,mid.z);let jYaw=null;J.position.copy(hang).setY(70);
  const smokeAt=[];
  let tt=0,pump=0,snap=0,crack=0,beamOn=false,beamK=0,jewOn=false,snapped=false,ended=false,sky0=0,next=0,camKick=0,zoom=0,swingA=0,swingV=0,spin=0,yvlFly=-1,spkFly=-1,logoT=-1;const flyFrom=[V(),V()];
  // ---- set pieces ----
  function impactFrame(ms=140){const d=document.createElement('div');if(tier()!=='high'){d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;background:#fff;mix-blend-mode:difference';document.body.appendChild(d);setTimeout(()=>d.remove(),ms);return}
   d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;backdrop-filter:grayscale(1) invert(1) contrast(7);-webkit-backdrop-filter:grayscale(1) invert(1) contrast(7)';document.body.appendChild(d);
   setTimeout(()=>{d.style.backdropFilter=d.style.webkitBackdropFilter='saturate(3) hue-rotate(90deg) contrast(2)'},ms*.55);setTimeout(()=>d.remove(),ms)}
  const zap=(at,h=36,quiet=true)=>{try{bolt?.(V(at.x,.05,at.z),{color:GRN,height:h,quiet})}catch{}};
  function dome(at,{r1=30,dur=.9,c=GRN,o=.55}={}){const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),glowMat(c,o,THREE.DoubleSide));m.position.copy(at);scene.add(m);add(dur,k=>{m.scale.setScalar(1+(r1-1)*ease(k));m.material.opacity=o*(1-k)*(1-k)},()=>remove(m))}
  function slash(at,{R=4,n=1,dur=.55,col=LIME,w=.14}={}){for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(R*rand(.7,1.2),w,8,80,PI*rand(.9,1.3)),glowMat(col,.95));m.position.copy(at);m.rotation.set(rand(-1.2,1.2),rand(0,PI*2),rand(-1.2,1.2));scene.add(m);const sp=rand(5,9)*(Math.random()<.5?-1:1),r0=m.rotation.z;
   add(dur,k=>{m.rotation.z=r0+sp*k*.6;m.scale.setScalar(.5+ease(k)*.8);m.material.opacity=.95*(1-k*k)},()=>remove(m))}}
  function spikeRing(f,{n=28,r0=.8,r1=3,h=[1.6,4.2]}={}){const g=new THREE.Group();g.position.set(f.x,0,f.z);scene.add(g);
   for(let i=0;i<n;i++){const a=i/n*PI*2+rand(-.1,.1),d=rand(r0,r1),hh=rand(h[0],h[1])*(1.2-d/r1*.3),lean=.15+d/r1*.45;
    for(const [w,col,o] of [[rand(.14,.26),GRN,.85],[.06,MINT,.95]]){const geo=new THREE.ConeGeometry(w,hh,6,1,true);geo.translate(0,hh/2,0);const m=new THREE.Mesh(geo,glowMat(col,o));m.position.set(cos(a)*d,0,sin(a)*d);m.rotation.set(sin(a)*lean,0,-cos(a)*lean);m.userData.o=o;m.userData.del=rand(0,.08);g.add(m)}}
   add(1.4,(k,t)=>{for(const m of g.children){const u=Math.max(0,t-m.userData.del);m.scale.set(1,Math.max(.01,ease(Math.min(1,u/.12))*(1+.06*sin(t*40))),1);m.material.opacity=m.userData.o*Math.min(1,Math.max(0,(1.4-t)/.6))}},()=>remove(g))}
  // thick smoke (normal blending so it darkens) and green-lit smoke
  function smoke(at,{n=26,r=2,up=2,size=3.2,life=2.4,dark=true}={}){particles({count:n,life,size,gravity:-.2,drag:.95,additive:!dark,tex:tex.soft,make:(i,p,v,c)=>{const a=rand(0,PI*2),d=rand(0,r);p.set(at.x+cos(a)*d,at.y+rand(0,1),at.z+sin(a)*d);v.set(cos(a)*rand(1,4),rand(.5,up),sin(a)*rand(1,4));c.set(dark?(i%3?'#0c1a12':'#1d3a26'):(i%2?'#2bff6a':'#0a5a24'))}})}
  function starBurst(at,n=1){burst(at,['#ffffff','#b6ff9a','#2bff6a','#e0ffe8'],{n:180*n,sp:[5,16*n],t:tex.star,size:.36,life:1.4,g:-3})}
  const knock=(at,r,kind,dur=1)=>{for(const p of nearPlayers(at,r))setTimeout(()=>body(p.group,kind,dur,kind==='launch'?14:undefined),p.pos.distanceTo(at)*35)};
  // a giant glowing YVL over the hoop at the end
  const logo=(()=>{const g=new THREE.Group();for(const {p,r} of YVL){const cu=new THREE.CatmullRomCurve3(p);const geo=new THREE.TubeGeometry(cu,24,r*.9,8,false);g.add(new THREE.Mesh(geo,glowMat(MINT,0)));const o=new THREE.Mesh(geo,glowMat(GRN,0));o.scale.set(1.6,1.6,1.6);g.add(o)}g.position.copy(rim).add(V(0,8,0));g.scale.setScalar(3.2);g.visible=false;return keep(g)})();
  // ---- camera: takes over for players near this court, punched on every kick; the canvas zooms on the kicks ----
  let camT=null;const toMid=V(mid.x-rim.x,0,mid.z-rim.z).normalize(),side=V(toMid.z,0,-toMid.x),up=V(0,1,0);
  function camShot(D,fn){if(!camera||!near)return;const job={};camT=job;let f0=null;
   const o={pos:V(),look:V(),fov:50,roll:0},M4=new THREE.Matrix4(),QA=new THREE.Quaternion(),QR=new THREE.Quaternion(),QP=new THREE.Quaternion(),ZA=V(0,0,1);
   add(D,(k,t)=>{if(camT!==job)return;if(f0==null)f0=camera.fov;o.fov=f0;o.roll=0;fn(t,o);o.fov-=camKick*14;o.pos.add(V(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(camKick*.35));o.roll+=rand(-1,1)*camKick*.05;
    const w=Math.min(sm(t/.3),sm((D-t)/.45));M4.lookAt(o.pos,o.look,up);QA.setFromRotationMatrix(M4);if(o.roll){QR.setFromAxisAngle(ZA,o.roll);QA.multiply(QR)}
    const p=o.pos.clone(),par=camera.parent;if(par&&par!==scene){par.updateMatrixWorld();par.worldToLocal(p);par.getWorldQuaternion(QP);QA.premultiply(QP.invert())}
    camera.position.lerp(p,w);camera.quaternion.slerp(QA,w);camera.fov=f0+(o.fov-f0)*w;camera.updateProjectionMatrix()},()=>{if(f0!=null){camera.fov=f0;camera.updateProjectionMatrix()}if(camT===job)camT=null})}
  let lastZ=0;const setZoom=v=>{if(!near||!cv||(v<.001&&lastZ<.001))return;lastZ=v;cv.style.transform=v>.001?`scale(${1+v*.07}) rotate(${(Math.random()-.5)*v*1.6}deg)`:'';cv.style.filter=v>.3?`saturate(${1+v}) contrast(${1+v*.25})`:''};

  // ---- timeline ----
  const ev=[[T.charge,'charge'],[T.slam,'slam'],[T.off,'off'],[T.drop,'drop'],[T.snap,'snap'],[T.land[0],'land',0],[T.land[1],'land',1],[T.logo,'logo'],[T.fin,'fin'],[T.fade,'fade'],
   ...INTRO.map(t=>[t,'beat']),...KICKS.map(t=>[t,'kick']),...SNARES.map(t=>[t,'snare'])].sort((a,b)=>a[0]-b[0]);
  function hit([t0,k,i]){
   if(k==='beat'){courtRing(INTRO.indexOf(t0)%4===0);pump=Math.max(pump,.6);if(INTRO.indexOf(t0)%4===0)ring(V(mid.x,.07,mid.z),'#2bff6a',{max:12,dur:1,w:.08})}
   else if(k==='charge'){beamOn=true;beam.forEach(m=>m.visible=true);S('charge',1,1.4);
    camShot(T.off-T.charge+.9,(t,o)=>{const a=-.5+t*.24,d=20-t*1.1;o.pos.copy(rim).addScaledVector(toMid,cos(a)*d).addScaledVector(side,sin(a)*d);o.pos.y=1.3+t*.45;o.look.copy(rim);o.look.y=rim.y+1.5+sm((t-1.2)/.5)*5;o.fov+=8-12*sm((t-1.3)/.3);o.roll=sin(t*1.5)*.1+(t>4.6?(t-4.6)*.4:0)})}
   else if(k==='slam'){sky0=.5;crack=1;impactFrame(170);setTimeout(()=>{flash('#d8ffe0',.95,.6);shake(1.3);camKick=1.5;zoom=1},70);S('boom',1.4);spikeRing(rim,{n:36,r1:4.2});dome(rim,{r1:30,dur:1.1});dome(rim,{r1:12,dur:.6,c:0xffffff,o:.4});crys.visible=true;
    for(let j=0;j<3;j++)ring(rimF,j===1?'#ffffff':'#2bff6a',{max:15+j*9,dur:.8+j*.25,w:.12,delay:j*.1});slash(rim,{R:5,n:7,dur:.75});
    burst(rim,['#2bff6a','#ffffff','#b6ff9a','#04501c'],{n:380,sp:[6,22],t:tex.star,size:.32,life:1.4,up:6,g:-5});smoke(V(rim.x,0,rim.z),{n:30,r:4,dark:false,size:4});
    for(let j=0;j<10;j++){const a=j/10*PI*2;setTimeout(()=>zap(V(rim.x+cos(a)*rand(3,10),0,rim.z+sin(a)*rand(3,10)),44,j>1),j*55)}knock(rimF,10,'stumble',.7);L(rim,'#2bff6a',320,60,1.4)}
   else if(k==='off'){beamOn=false;impactFrame(160);flash('#ffffff',1,.6);shake(1.1);S('boom',1.2);sky0=1;dome(rim,{r1:40,dur:1.1,c:0xffffff,o:.5});dome(V(mid.x,0,mid.z),{r1:60,dur:1.6,o:.4});starBurst(V(rim.x,rim.y+4,rim.z),1.3);slash(rim,{R:5,n:6});ring(V(mid.x,.07,mid.z),'#ffffff',{max:30,dur:1.2,w:.14});zoom=1}
   else if(k==='drop'){jewOn=true;J.visible=true;S('charge',.8,.8);
    camShot(T.snap-T.drop+.15,(t,o)=>{const e=sm(t/2.2),a=-PI/2+t*.22,r=24-e*12.5;const jp=J.position;o.pos.set(jp.x+cos(a)*r,hang.y-6.5+sin(t*.7)*.8+(1-e)*-2,jp.z+sin(a)*r);o.look.set(jp.x,hang.y-8+(1-e)*3,jp.z);o.fov+=4-e*8;o.roll=sin(t*.9)*.05})}
   else if(k==='snap'){snapped=true;impactFrame(120);flash('#2bff6a',.6,.4);shake(.8);S('boom',.9);const a=JU.yvl.getWorldPosition(V()),b=JU.spk.getWorldPosition(V());flyFrom[0].copy(a);flyFrom[1].copy(b);yvlFly=t0;spkFly=t0+.35;
    starBurst(J.getWorldPosition(V()).setY(hang.y-6),1);slash(a,{R:3,n:3});slash(b,{R:3,n:3});for(const p of [a,b])burst(p,['#ffffff','#c8ffd8'],{n:120,sp:[4,12],t:tex.star,size:.3,life:1,g:-6});
    camShot(T.land[1]-T.snap+1.6,(t,o)=>{o.pos.copy(rim).addScaledVector(toMid,10).addScaledVector(side,14);o.pos.y=9;const fl=[JU.yvl,JU.spk].find(p=>p.visible&&p.parent===scene);const tg=rim.clone().setY(rim.y+1.5);if(fl)tg.lerp(fl.position,.5);o.look.lerp(tg,t<.05?1:.15);o.fov+=10})}
   else if(k==='land'){const p=i?JU.spk:JU.yvl;if(!p.visible)return;p.visible=false;const at=rim.clone();impactFrame(150);flash('#b6ff9a',.9,.5);shake(1.4);S('boom',1.4);camKick=1.5;zoom=1;crack=1.3;pump=1.5;
    dome(at,{r1:20,dur:.8,o:.6});pillar(V(at.x,0,at.z),'#2bff6a',{h:60,r:2,dur:1.4,o:.85});ring(rimF,'#ffffff',{max:18,dur:.8,w:.12});ring(rimF,'#2bff6a',{max:30,dur:1.2,w:.14,delay:.06});zap(at,46,false);slash(at,{R:4,n:7});spikeRing(rim,{n:32,r0:1.5,r1:5,h:[2,5]});
    burst(at,['#ffffff','#e0ffe8','#c8ffd8','#2bff6a','#eaf6ff'],{n:420,sp:[6,22],t:tex.star,size:.42,life:1.8,up:7,g:-10});starBurst(at,1.2);smoke(V(at.x,0,at.z),{n:40,r:3,up:4,size:5,life:3});smoke(V(at.x,1,at.z),{n:20,r:2,dark:false,size:4});
    knock(rimF,11,'launch',.8);L(at,'#2bff6a',320,40,.8);for(let j=0;j<5;j++){const a=rand(0,PI*2);setTimeout(()=>zap(V(at.x+cos(a)*rand(3,8),0,at.z+sin(a)*rand(3,8)),40,true),j*70)}}
   else if(k==='logo'){logoT=t0;logo.visible=true;starBurst(logo.position,1.4);dome(logo.position,{r1:20,dur:.9,o:.5});flash('#2bff6a',.5,.4);S('boom',.9);try{K.fireworks?.(mid,['#2bff6a','#ffffff','#b6ff9a','#e0ffe8'],{n:7,h:[12,22],spread:14,gap:.12,size:.34})}catch{}}
   else if(k==='fin'){impactFrame(120);flash('#ffffff',.8,.5);shake(1);S('boom',1.1);dome(rim,{r1:34,dur:1});starBurst(logo.position,1.4);smoke(V(rim.x,0,rim.z),{n:30,r:5,size:5,life:2.5});ring(V(mid.x,.07,mid.z),'#2bff6a',{max:30,dur:1.2,w:.14})}
   else if(k==='fade')ended=true;
   else if(k==='kick'){pump=Math.max(pump,1);camKick=Math.max(camKick,beamOn?.8:.4);zoom=Math.max(zoom,beamOn?.9:.5);
    if(beamOn&&t0>T.slam){beamK=Math.max(beamK,.7);ring(rimF,'#2bff6a',{max:10,dur:.45,w:.1});for(let j=0;j<2;j++)zap(V(rim.x+rand(-7,7),0,rim.z+rand(-7,7)),40,true);if(t0===8.27||t0===10.21)impactFrame(90);slash(rim,{R:4,n:2,dur:.45})}
    if(jewOn&&!snapped){swingV+=(Math.random()<.5?-1:1)*rand(.5,.9);courtRing(true);starBurst(JU.yvl.getWorldPosition(V()),.4);if(Math.random()<.5)zap(W(rand(-HL,HL),0,rand(-HW,HW)),36,true)}
    if(logoT>0)ring(rimF,'#b6ff9a',{max:12,dur:.5,w:.1})}
   else if(k==='snare'){snap=1;if(beamOn&&t0>T.slam){zoom=Math.max(zoom,.4);ring(V(rim.x,rim.y+rand(4,14),rim.z),'#ffffff',{max:4,dur:.35,flat:false})}if(jewOn&&!snapped)courtRing(false)}}

  const job=add(END+.5,(k,t0,dt)=>{const sc=song?.pos?.(),t=sc!=null&&!(t0>.6&&sc<.05)?Math.max(0,sc):t0;tt=t;if(t>=END){job.t=job.dur;return}
   while(next<ev.length&&t>=ev[next][0])hit(ev[next++]);
   pump=Math.max(0,pump-dt*4);snap=Math.max(0,snap-dt*5);crack=Math.max(0,crack-dt*.3);beamK=Math.max(0,beamK-dt*3);camKick=Math.max(0,camKick-dt*4.5);zoom=Math.max(0,zoom-dt*5);setZoom(ended?0:zoom);
   // darkness: a little in the intro, deep from the charge on
   const want=ended?0:t<T.charge?Math.min(.35,t/7*.35):t<T.slam?.35+.5*sm((t-T.charge)/(T.slam-T.charge)):.86;dimV+=(want-dimV)*Math.min(1,dt*(ended?3:6));if(renderer)renderer.toneMappingExposure=base*(1-.92*dimV);
   const skyT=ended?0:sky0;sky.material.opacity+=(skyT*.97-sky.material.opacity)*Math.min(1,dt*(ended?3:t>T.off?14:3));
   edge.material.opacity=ended?Math.max(0,edge.material.opacity-dt*2):Math.min(1,t/1.5)*(.35+.5*pump);floorGlow.material.opacity=ended?Math.max(0,floorGlow.material.opacity-dt*2):(.05+.12*pump)*Math.min(1,t/2)+(jewOn&&!snapped?.12:0);
   if(!ended&&t<T.charge&&Math.random()<dt*20)particles({count:4,life:2.2,size:.22,gravity:1.2,drag:.99,tex:tex.star,make:(i,p,v,c)=>{p.copy(W(rand(-HL,HL),.2,rand(-HW,HW)));v.set(rand(-.3,.3),rand(.5,1.5),rand(-.3,.3));c.set(i%2?'#2bff6a':'#e0ffe8')}});
   crackM.material.opacity=Math.min(1,crack)*(.75+.25*sin(t*25));
   // the beam: tip races down from the charge to the slam, then it thumps on the kicks
   const bk=sm((t-T.charge)/(T.slam-T.charge)),len=230*Math.pow(bk,2.2),bOff=t>T.off?Math.max(0,1-(t-T.off)/.16):1,pre=t<T.slam?.35:1;bt.offset.y+=dt*7;
   beam.forEach((m,j)=>{if(!m.visible)return;const w=bOff*pre*(1+.1*sin(t*53+j)+.6*beamK);m.position.y=rim.y+(230-len);m.scale.set(w,Math.max(.01,len),w);m.material.opacity=m.userData.o*(.8+.2*sin(t*70+j*2));m.rotation.y+=dt*(j%2?-4:4);if(bOff<=0)m.visible=false});
   const bOn=beamOn&&t>T.slam?1:0;
   ribbons.forEach((r,i)=>{r.rotation.y=t*(2.4+i*.3)*(i%2?-1:1);r.material.opacity=bOn*bOff*(i===1?.6:.8)*(.8+.2*sin(t*30+i));r.scale.set(1+.3*beamK,1,1+.3*beamK)});
   for(const r of bRings){const ph=(r.userData.ph+t*1.1)%1;r.position.set(rim.x,rim.y+28*(1-ph),rim.z);r.scale.setScalar((.6+ph*.9)*(1+beamK*.6));r.material.opacity=bOn*Math.sin(ph*PI)*.9}
   bGlow.material.opacity=(beamOn?1:0)*(t>T.slam?.75+.25*beamK:.25);bGlow.scale.setScalar(18+16*beamK+3*sin(t*30));
   {const s0=t>T.charge&&t<T.slam?1-(t-T.charge)/(T.slam-T.charge):0;suck.scale.setScalar(.5+s0*9);suck.material.opacity=s0>0?.45*(1-s0*.4):0}
   if(t>T.charge&&t<T.slam&&Math.random()<.9)particles({count:12,life:.3,size:.3,gravity:0,drag:1,tex:tex.star,make:(i,p,v,c)=>{const a=rand(0,PI*2),e=rand(-1,1),d=rand(6,12);p.set(rim.x+cos(a)*d,rim.y+e*d*.5,rim.z+sin(a)*d);v.set(-cos(a)*d*3.3,-e*d*1.6,-sin(a)*d*3.3);c.set(i%2?'#ffffff':'#2bff6a')}});
   if(crys.visible){const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();for(let i=0;i<NC;i++){const c=cr[i];c.y+=dt*c.v*(1+beamK);c.a+=dt*.6;if(c.y>24){c.y=0;c.r=rand(2.5,7)}e.set(t*c.sp,t*c.sp*.7,0);q.setFromEuler(e);const fade=bOff*(t>T.off+.2?0:1);m4.compose(V(rim.x+cos(c.a)*c.r,rim.y-2+c.y,rim.z+sin(c.a)*c.r),q,V(1,1.5,1).multiplyScalar(c.s*Math.max(.01,fade)));crys.setMatrixAt(i,m4)}crys.instanceMatrix.needsUpdate=true;if(t>T.off+.3)crys.visible=false}
   if(beamOn&&t>T.slam&&Math.random()<dt*40)particles({count:8,life:.9,size:.3,gravity:0,tex:tex.star,make:(n,p,v,c)=>{const a=rand(0,PI*2),r=rand(1.5,5);p.set(rim.x+cos(a)*r,rim.y+rand(-1,2),rim.z+sin(a)*r);v.set(-sin(a)*7,rand(8,20),cos(a)*7);c.set(n%3?'#2bff6a':'#ffffff')}});
   // ---- the jewels: drop in, bounce, dangle and swing; pendants turn on their bails ----
   if(J.visible){const dk=sm((t-T.drop)/.6),bounce=t>T.drop+.6?sin((t-T.drop-.6)*9)*Math.exp(-(t-T.drop-.6)*3)*1.4:0;J.position.set(hang.x,70-(70-hang.y)*dk+bounce,hang.z);
    swingV+=(-6*swingA-.9*swingV)*dt;swingA+=swingV*dt;spin+=dt;J.rotation.z=swingA*.18;
    // turns slowly to face whoever is watching
    if(camera){const cw=camera.getWorldPosition(V()),want=Math.atan2(cw.x-J.position.x,cw.z-J.position.z);if(jYaw==null)jYaw=want;let d=want-jYaw;d=Math.atan2(sin(d),cos(d));jYaw+=d*Math.min(1,dt*1.5);J.rotation.y=jYaw}J.rotation.x=sin(t*.8)*.05;
    for(const [n,p] of [JU.yvl,JU.spk].entries()){if(p.parent!==J)continue;p.rotation.y=sin(t*(.9+n*.2)+n)*.5+swingA*.3;p.rotation.z=-swingA*.25+sin(t*1.3+n)*.05;p.scale.setScalar(1+.05*pump)}
    for(const m of JU.mats)if(m.emissiveIntensity!=null)m.emissiveIntensity=(m===JU.M.gem?.55:.6)*(1+1.4*pump+.8*snap);JU.M.neon.opacity=.16+.25*pump;
    for(const [n,r] of JU.rays.entries()){r.m.rotation.z+=dt*(n?.3:-.25);r.m.material.opacity=(.16+.24*pump)*dk*(snapped?0:1);r.s.material.opacity=(.26+.3*pump)*dk*(snapped?0:1)}
    for(const s of JU.tw){const u=s.userData;u.t+=dt*rand(1.6,2.8);if(u.t>1){u.t=0;const gp=u.host.userData.gemPos;s.position.copy(gp[(Math.random()*gp.length)|0]).add(V(0,0,.15))}const w=sin(u.t*PI);s.material.opacity=w;s.scale.setScalar(.4+w*.8)}
    // stars orbit the chains, smoke rolls across the floor
    if(!snapped&&Math.random()<dt*14){const a=rand(0,PI*2),r=rand(5,9);particles({count:3,life:1.2,size:.35,gravity:0,drag:1,tex:tex.star,make:(i,p,v,c)=>{p.set(hang.x+cos(a)*r,hang.y-rand(4,12),hang.z+sin(a)*r);v.set(-sin(a)*6,rand(-.5,.5),cos(a)*6);c.set(i%2?'#ffffff':'#b6ff9a')}})}
    if(!snapped&&Math.random()<dt*5)smoke(W(rand(-HL,HL)*.8,0,rand(-HW,HW)*.8),{n:4,r:1.5,up:.6,size:4,life:3.5})}
   // pendants fly off the chain into the hoop
   for(const [n,p] of [JU.yvl,JU.spk].entries()){const t1=n?spkFly:yvlFly;if(t1<0||!p.visible)continue;if(p.parent===J){scene.attach(p)}
    const kk=Math.min(1,(t-t1)/(T.land[n]-t1)),e=kk*kk;p.position.copy(flyFrom[n]).lerp(rim,e);p.position.y+=sin(kk*PI)*6;p.rotation.y+=dt*(8+kk*20);p.rotation.x=kk*.8;p.scale.setScalar(1-.35*e);
    particles({count:8,life:.5,size:.4,gravity:0,tex:tex.star,make:(i,q,v,c)=>{q.copy(p.position).add(V(rand(-1,1),rand(-2,1),rand(-1,1)));v.set(rand(-1,1),rand(-1,1),rand(-1,1));c.set(i%2?'#ffffff':'#2bff6a')}});if(Math.random()<.4)smoke(p.position,{n:2,r:.5,up:.5,size:2,life:1.2,dark:false})}
   if(snapped&&J.visible){const kk=Math.min(1,(t-T.snap)/1.2);J.position.y+=kk*kk*20*dt*10;for(const m of JU.mats)if(m.opacity!=null&&m.transparent)m.opacity=Math.max(0,m.opacity-dt);if(kk>=1)J.visible=false}
   // the logo
   if(logo.visible){const k2=Math.min(1,(t-logoT)/.5);logo.scale.setScalar(3.2*ease(k2)*(1+.08*pump));logo.position.y=rim.y+8+sin(t*2)*.3;logo.rotation.y=sin(t*1.2)*.4;if(camera)logo.lookAt(camera.getWorldPosition(V()).setY(logo.position.y));
    const o=ended?Math.max(0,logo.children[0].material.opacity-dt*3):k2;logo.children.forEach((m,i)=>m.material.opacity=o*(i%2?.35+.3*pump:1))}
  },()=>{if(renderer)renderer.toneMappingExposure=base;if(cv){cv.style.transform='';cv.style.filter=''}for(const o of objs){o.parent?.remove(o);o.traverse?.(n=>{if(n.geometry!==GEMG)n.geometry?.dispose?.();for(const m of [].concat(n.material||[]))m?.dispose?.()})}
   for(const p of [JU.yvl,JU.spk])if(p.parent){p.parent.remove(p);p.traverse(n=>{if(n.geometry!==GEMG)n.geometry?.dispose?.()})}RINGG.dispose();bt.dispose();song?.stop?.()});
 }
 const COURT_L=28.65,COURT_W=15.24;
 return {makers:{owner_gyno:gyno},warm:paint}}
