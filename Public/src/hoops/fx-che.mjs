// Owner effect "Che": purple, dark and heavy on the bass. Timed to its own clip (audio/che.mp3, 0:01 to 0:21 of the
// song; effect time 0 = 0:01). Every kick and snare below was measured from the clip, so the visuals hit with the 808s.
//  0.00  the world goes black, purple energy gets sucked into the hoop while a beam races down out of the sky
//  0.29  THE BEAM HITS: impact frame, the floor cracks, spikes burst out round the hoop, lightning, slashes, the camera
//        is down low looking up the beam and gets punched on every kick; rings slide down the beam, a helix spirals up
//  1.97  surge: the beam swells, blasts either side, players stumble
//  3.37  the beam implodes and two chrome skulls (black face, green slime, a crown of spikes packed with diamonds,
//        glitter drips) burst out of the floor at either end of the court
//  3.5-12 they circle the court headbanging on every kick, jaws snapping; on every snare their crowns shoot out and
//        they fire purple lasers out of their eyes that burn the floor; purple flames along the court edge
//  6.0   the break: purple vortex on the court with lightning pillars, the skulls flip on the snare roll
//  12.0  the hush: everything goes darker, the skulls pull back to the ends and shake, energy gets sucked in
//  13.03 they charge at each other; 13.89 (0:15) THE CLASH: impact frame, white flash, slashes, players launched
//  14-17 they grow huge and spin round each other inside gyro rings, a cone of light down to a glowing ring, comets
//  16.95 the first one jumps and crashes into the hoop at 17.40, the second at 17.85 (diamonds shatter everywhere)
//  17.9-19.75 a purple orb is left in the rim pulsing on the kicks, then bursts; 20.2 the day comes back
import {tier} from './perf.mjs?v=12';
export const CHE_SONG='/src/hoops/audio/che.mp3';
const FROM=.086,END=20.2;
const KICKS=[0.04,0.29,0.49,0.72,0.92,1.17,1.4,1.97,2.21,2.48,2.68,3.37,3.55,3.82,4.18,4.45,4.68,4.87,5.29,5.96,6.14,6.32,6.7,6.88,7.33,7.51,7.96,8.23,8.56,9.06,9.29,9.55,9.73,9.98,10.21,10.41,10.61,10.79,10.99,11.24,11.52,12.01,12.67,12.86,13.03,13.26,13.44,13.62,13.89,14.25,14.52,14.75,14.94,15.11,15.4,15.72,16.03,16.24,16.44,16.67,16.95,17.4,17.85,18.08,18.31,18.6,19.06,19.3,19.75,19.95];
const SNARES=[1.05,2.12,3.79,4.41,4.83,5.47,6.09,6.31,6.66,6.94,7.14,7.76,8.82,9.44,10.28,10.5,11.12,11.54,12.18,12.82,13.02,13.37,13.86,14.2,14.48,14.66,15.05,15.46,15.83,16.16,16.33,16.74,17.14,17.57,17.79,18.07,18.25,18.62,18.79,19.1,19.49];
const T={slam:.29,surge:1.97,surge2:2.48,off:3.37,spawn:3.45,brk:5.96,hush:12.01,rush:13.03,clash:13.89,jump:[16.95,17.4],land:[17.4,17.85],orbEnd:19.75,fade:19.9};

export function cheMakers(K,renderer,sfx){
 const {THREE,V,rand,ease,particles,flash,shake,add,remove,rimOf,RIM_X,scene,camera,tex,burst,ring,pillar,L,S,bolt,nearPlayers,body,helix,fountain}=K;
 const PI=Math.PI,sin=Math.sin,cos=Math.cos,sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 const PUR=0xa63cff,DEEP=0x3a0080,HOT=0xe0a0ff,LIME=0x7cff2a,BOLT=0xb050ff,PINK=0xff5ad8;
 const canvasEl=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c};
 const texOf=(c,srgb=true)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 const glowMat=(col,o=0,side=THREE.FrontSide,map=null)=>new THREE.MeshBasicMaterial({color:col,map,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side});
 const sprite=(col,o=0,map=tex.soft)=>new THREE.Sprite(new THREE.SpriteMaterial({map,color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));

 // ---------- textures (painted once while the game is idle) ----------
 let ENV=null,SKY=null,GRID=null,GLIT=null,SPIRAL=null,CRACK=null,BEAMT=null;
 function env(){if(ENV)return ENV;const t=texOf(canvasEl(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#12002a');gr.addColorStop(.42,'#8a2cff');gr.addColorStop(.5,'#ffffff');gr.addColorStop(.58,'#2a0058');gr.addColorStop(1,'#030008');g.fillStyle=gr;g.fillRect(0,0,w,h);
   g.fillStyle='rgba(255,255,255,.95)';for(const x of [30,150,280,410])g.fillRect(x,24,30,80);g.fillStyle='rgba(140,255,60,.85)';for(const x of [90,350])g.fillRect(x,160,70,20);g.fillStyle='rgba(255,120,220,.9)';for(const x of [210,470])g.fillRect(x,150,40,30)}));
  t.mapping=THREE.EquirectangularReflectionMapping;try{const pm=new THREE.PMREMGenerator(renderer);ENV=pm.fromEquirectangular(t).texture;pm.dispose();t.dispose()}catch{ENV=t}return ENV}
 // a black-purple night with purple flames on the horizon (like the cover art)
 const purpleSky=()=>SKY||=texOf(canvasEl(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#020004');gr.addColorStop(.32,'#0c0018');gr.addColorStop(.45,'#3a0a6a');gr.addColorStop(.5,'#c060ff');gr.addColorStop(.53,'#14002a');gr.addColorStop(1,'#000000');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<300;i++){const x=rand(0,w),hh=rand(30,150),r=rand(10,36),y=h*.5;const fg=g.createRadialGradient(x,y-hh*.4,1,x,y-hh*.4,r+hh*.5);fg.addColorStop(0,`rgba(255,${rand(90,190)|0},255,${rand(.1,.28)})`);fg.addColorStop(1,'rgba(120,20,255,0)');g.fillStyle=fg;g.fillRect(x-r-hh,y-hh*1.3,(r+hh)*2,hh*1.4)}
  for(let i=0;i<700;i++){const y=Math.pow(Math.random(),1.3)*h*.42;g.fillStyle=`rgba(${rand(200,255)|0},${rand(160,230)|0},255,${rand(.25,.9)*(1-y/(h*.45))})`;g.beginPath();g.arc(rand(0,w),y,Math.random()<.06?rand(1.2,2.2):rand(.4,1),0,PI*2);g.fill()}}));
 const gridTex=()=>GRID||=(()=>{const t=texOf(canvasEl(256,256,(g,w)=>{g.strokeStyle='#fff';g.shadowColor='#fff';g.shadowBlur=10;g.lineWidth=3;g.strokeRect(0,0,w,w);g.lineWidth=1.2;g.globalAlpha=.4;g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,w);g.moveTo(0,w/2);g.lineTo(w,w/2);g.stroke()}),false);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();
 const glitTex=()=>GLIT||=(()=>{const t=texOf(canvasEl(256,256,(g,w)=>{g.fillStyle='#9aa39a';g.fillRect(0,0,w,w);for(let i=0;i<2600;i++){const v=Math.random();g.fillStyle=v<.45?`rgb(${rand(200,255)|0},${rand(200,255)|0},${rand(200,255)|0})`:v<.8?`rgb(${rand(120,190)|0},255,${rand(20,80)|0})`:`rgb(${rand(40,90)|0},${rand(50,90)|0},${rand(40,70)|0})`;g.fillRect(rand(0,w),rand(0,w),rand(1,3.5),rand(1,3.5))}}));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,6);return t})();
 const spiral=()=>SPIRAL||=texOf(canvasEl(512,512,(g,w)=>{const c=w/2;const bg=g.createRadialGradient(c,c,30,c,c,256);bg.addColorStop(0,'rgba(255,255,255,0)');bg.addColorStop(.25,'rgba(255,255,255,.3)');bg.addColorStop(.7,'rgba(255,255,255,.14)');bg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=bg;g.fillRect(0,0,w,w);
  g.lineCap='round';g.shadowColor='#fff';g.shadowBlur=22;for(let k=0;k<6;k++)for(let s=0;s<3;s++){g.beginPath();for(let r=30;r<250;r+=3){const a=k/6*PI*2+r*.022+s*.09,x=c+cos(a)*r,y=c+sin(a)*r;r===30?g.moveTo(x,y):g.lineTo(x,y)}g.strokeStyle=`rgba(255,255,255,${[.85,.4,.2][s]})`;g.lineWidth=[9,18,30][s];g.stroke()}}),false);
 const crackTex=()=>CRACK||=texOf(canvasEl(512,512,(g,w)=>{const c=w/2;g.strokeStyle='#fff';g.shadowColor='#c060ff';g.shadowBlur=12;g.lineCap='round';
  const br=(x,y,a,len,lw)=>{if(len<14||lw<.6)return;g.lineWidth=lw;g.beginPath();g.moveTo(x,y);let px=x,py=y;const n=4+(Math.random()*4|0);for(let i=0;i<n;i++){a+=rand(-.5,.5);px+=cos(a)*len/n;py+=sin(a)*len/n;g.lineTo(px,py)}g.stroke();if(Math.random()<.7)br(px,py,a+rand(-.9,.9),len*.62,lw*.7);br(px,py,a+rand(-.3,.3),len*.7,lw*.75)};
  for(let i=0;i<13;i++)br(c,c,i/13*PI*2+rand(-.2,.2),rand(120,200),rand(4,7));const gr=g.createRadialGradient(c,c,0,c,c,80);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)}),false);
 // the beam: bright core with crackling streaks running down it
 const beamTex=()=>BEAMT||=(()=>{const t=texOf(canvasEl(128,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,w,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.3,'rgba(255,255,255,.5)');gr.addColorStop(.5,'rgba(255,255,255,1)');gr.addColorStop(.7,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);
  g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=2;for(let i=0;i<18;i++){let x=rand(10,w-10),y=rand(0,h);g.beginPath();g.moveTo(x,y);for(let j=0;j<8;j++){x+=rand(-8,8);y+=rand(10,30);g.lineTo(x,y)}g.stroke()}}),false);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t})();

 // ---------- the skull ----------
 // Chrome cranium with a brow ridge, cheekbones and a black face, green slime, angry sockets with pink eyes, red gums
 // and sharp teeth on a hinged jaw, a crown of black spikes that can shoot out, a band of diamonds, glitter drips that
 // sway. Every material gets a purple rim light (fresnel) that flares on the beat. Not tone mapped, so it stays bright
 // while the rest of the world is dimmed.
 const GEM_COLS=[0xffffff,0xffffff,0xff7ad8,0x9dff4a,0x6ae4ff,0xc07cff,0xffd34a,0xff4a6a];
 function rimify(m,rim){m.toneMapped=false;m.onBeforeCompile=sh=>{sh.uniforms.uRimI=rim;sh.uniforms.uRimC={value:new THREE.Color(0xb44cff)};
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float uRimI;uniform vec3 uRimC;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{float fr=1.0-abs(dot(normalize(normal),normalize(vViewPosition)));totalEmissiveRadiance+=uRimC*pow(fr,2.4)*uRimI;}')};
  m.customProgramCacheKey=()=>'che-rim';return m}
 function buildSkull(){const E=env(),g=new THREE.Group(),mats=[],rim={value:.6};const M=m=>(mats.push(rimify(m,rim)),m);
  const chrome=M(new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:1,roughness:.13,envMap:E,envMapIntensity:1.9,iridescence:.65,iridescenceIOR:1.7,clearcoat:1,clearcoatRoughness:.05,fog:false}));
  const dark=M(new THREE.MeshPhysicalMaterial({color:0x07060a,metalness:.7,roughness:.1,envMap:E,envMapIntensity:1.3,clearcoat:1,fog:false}));
  const slime=M(new THREE.MeshPhysicalMaterial({color:LIME,emissive:0x44ff10,emissiveIntensity:.7,roughness:.2,metalness:.1,clearcoat:1,envMap:E,fog:false}));
  const gum=M(new THREE.MeshPhysicalMaterial({color:0xd8343e,emissive:0x6a0014,roughness:.3,clearcoat:.8,envMap:E,fog:false}));
  const tooth=M(new THREE.MeshPhysicalMaterial({color:0xf4f1e6,roughness:.18,clearcoat:1,envMap:E,envMapIntensity:.8,fog:false}));
  const glit=M(new THREE.MeshPhysicalMaterial({map:glitTex(),emissiveMap:glitTex(),emissive:0x66ff33,emissiveIntensity:.22,metalness:.85,roughness:.3,envMap:E,envMapIntensity:1.6,clearcoat:.6,fog:false}));
  const gemM=M(new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:0,iridescence:1,iridescenceIOR:2.1,envMap:E,envMapIntensity:3.6,clearcoat:1,flatShading:true,emissive:0x220040,fog:false}));
  const eyeM=new THREE.MeshBasicMaterial({color:0xffb6c8,toneMapped:false,fog:false});mats.push(eyeM);
  // cranium: sphere pushed into a skull shape (longer at the back, brow ridge, cheekbones, narrow jaw line)
  const head=new THREE.SphereGeometry(1,72,52),P=head.attributes.position,cols=new Float32Array(P.count*3),c=new THREE.Color(),bump=(x,y,z,cx,cy,cz,r,a)=>{const d=Math.hypot(x-cx,y-cy,z-cz);return d<r?a*(1-d/r)*(1-d/r):0};
  for(let i=0;i<P.count;i++){let x=P.getX(i),y=P.getY(i),z=P.getZ(i);if(y<-.1){const k=Math.min(1,(-.1-y)/.9);x*=1-.3*k;z*=1-.1*k}if(z<0)z*=1.12;
   const out=bump(x,y,z,0,.3,.9,.55,.12)+bump(x,y,z,.62,-.25,.62,.4,.14)+bump(x,y,z,-.62,-.25,.62,.4,.14)-bump(x,y,z,.85,.15,.2,.4,.1)-bump(x,y,z,-.85,.15,.2,.4,.1);const n=Math.hypot(x,y,z)||1;x+=x/n*out;y+=y/n*out;z+=z/n*out;
   P.setXYZ(i,x*.94,y*1.06,z*1.04);
   const face=z>.32&&y<.44&&y>-1,a=Math.atan2(x,z),lime=face&&Math.abs(sin(a*5-y*3.1+1))>.95,white=face&&Math.abs(sin(a*7+y*2.2))>.93&&!lime,cap=y>.5&&Math.abs(sin(a*9+y*4))>.97;
   if(lime)c.setRGB(.45,1,.15);else if(white)c.setRGB(.95,.95,.95);else if(face)c.setRGB(.05,.05,.06);else if(cap)c.setRGB(.6,.3,1);else c.setRGB(.84,.84,.9);c.toArray(cols,i*3)}
  head.setAttribute('color',new THREE.BufferAttribute(cols,3));head.computeVertexNormals();g.add(new THREE.Mesh(head,chrome));
  // eye sockets (angled down to the middle = angry), glowing eyes with a glow sprite each
  const eyes=[],eyeGlow=[];for(const s of [-1,1]){const e=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),dark);e.scale.set(.32,.3,.2);e.position.set(s*.37,.05,.86);e.rotation.z=s*.5;g.add(e);
   const brow=new THREE.Mesh(new THREE.TorusGeometry(.3,.06,8,24,PI*.9),chrome);brow.position.set(s*.37,.08,.9);brow.rotation.set(0,0,PI*.05+s*.45);g.add(brow);
   const p=new THREE.Mesh(new THREE.SphereGeometry(.085,14,10),eyeM);p.position.set(s*.37,.03,1.02);g.add(p);eyes.push(p);const gl=sprite(PINK,0);gl.position.copy(p.position);gl.scale.setScalar(.9);g.add(gl);eyeGlow.push(gl)}
  const nose=new THREE.Mesh(new THREE.ConeGeometry(.12,.3,3),dark);nose.rotation.x=PI;nose.position.set(0,-.25,.99);g.add(nose);
  // mouth: black inside, gums, upper teeth with two fangs; the jaw is hinged and carries the lower teeth
  const mouth=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),dark);mouth.scale.set(.52,.28,.22);mouth.position.set(0,-.6,.78);g.add(mouth);
  const gumU=new THREE.Mesh(new THREE.TorusGeometry(.48,.065,8,32,PI),gum);gumU.rotation.set(PI/2,0,0);gumU.position.set(0,-.47,.4);gumU.scale.set(1,1.2,1);g.add(gumU);
  const tg=new THREE.ConeGeometry(.05,.22,6),m4=new THREE.Matrix4(),q=new THREE.Quaternion();
  const teethU=new THREE.InstancedMesh(tg,tooth,15);for(let i=0;i<15;i++){const a=PI*(.07+.86*i/14),fang=i===3||i===11;q.setFromEuler(new THREE.Euler(PI,0,0));m4.compose(V(cos(a)*.48,-.58-(fang?.05:0),.4+sin(a)*.58),q,V(fang?1.4:1,fang?2:1+.3*Math.abs(sin(i*2.3)),fang?1.4:1));teethU.setMatrixAt(i,m4)}g.add(teethU);
  const jaw=new THREE.Group();jaw.position.set(0,-.55,.15);g.add(jaw);
  const jawMat=M(new THREE.MeshPhysicalMaterial({color:0x16161a,metalness:1,roughness:.14,envMap:E,envMapIntensity:1.6,clearcoat:1,fog:false}));
  const jawM=new THREE.Mesh(new THREE.SphereGeometry(.62,32,16,0,PI*2,PI/2,PI/2),jawMat);jawM.scale.set(1,.75,1.15);jawM.position.set(0,-.05,.18);jaw.add(jawM);
  const gumL=new THREE.Mesh(new THREE.TorusGeometry(.46,.06,8,32,PI),gum);gumL.rotation.set(PI/2,0,0);gumL.position.set(0,-.17,.24);gumL.scale.set(1,1.2,1);jaw.add(gumL);
  const teethL=new THREE.InstancedMesh(tg,tooth,13);for(let i=0;i<13;i++){const a=PI*(.08+.84*i/12),fang=i===2||i===10;q.identity();m4.compose(V(cos(a)*.46,-.08,.24+sin(a)*.55),q,V(fang?1.3:1,fang?1.8:1+.4*Math.abs(sin(i*1.7)),fang?1.3:1));teethL.setMatrixAt(i,m4)}jaw.add(teethL);
  // tapered lumpy tubes (slime streaks and glitter drips)
  const tube=(pts,r,mat,parent=g,taper=.45)=>{const cu=new THREE.CatmullRomCurve3(pts.map(p=>V(...p))),seg=48,rad=10,geo=new THREE.TubeGeometry(cu,seg,r,rad-1,false),pp=geo.attributes.position;
   for(let i=0;i<=seg;i++){const u=i/seg,ctr=cu.getPointAt(u),s=(1-taper*u)*(1+.22*sin(u*23+r*40))*(u>.92?1.25:1);for(let j=0;j<rad;j++){const k=i*rad+j;if(k>=pp.count)break;const v=V(pp.getX(k),pp.getY(k),pp.getZ(k)).sub(ctr).multiplyScalar(s).add(ctr);pp.setXYZ(k,v.x,v.y,v.z)}}
   geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat);parent.add(m);return m};
  tube([[-.15,.78,.72],[-.2,.4,.97],[-.12,-.05,1.04],[-.18,-.35,1.0]],.05,slime);tube([[.3,.72,.78],[.18,.35,1.0],[.12,-.1,1.05]],.042,slime);tube([[-.62,.5,.67],[-.72,.1,.74],[-.62,-.3,.74],[-.57,-.8,.5]],.055,slime);tube([[.66,.35,.72],[.64,-.2,.76],[.52,-.75,.57]],.05,slime);
  // glitter drips hang from pivots so they can sway
  const hair=[],tips=[];for(const s of [-1,1]){const h=new THREE.Group();h.position.set(s*.78,.55,0);g.add(h);hair.push(h);const o=(p)=>[p[0]-s*.78,p[1]-.55,p[2]];
   tube([[s*.75,.55,.05],[s*.99,.0,.12],[s*1.05,-.9,.05],[s*1.0,-1.9,.1],[s*1.1,-2.8,0]].map(o),.31,glit,h);tube([[s*.55,.75,-.35],[s*.86,.1,-.42],[s*.92,-1,-.36],[s*.82,-2.3,-.3]].map(o),.28,glit,h);tube([[s*.86,.2,.42],[s*.96,-.5,.52],[s*.83,-1.4,.57],[s*.88,-2.4,.46]].map(o),.19,slime,h);
   tips.push(V(s*1.1,-2.8,0),V(s*.88,-2.4,.46))}
  // crown: spikes that shoot out on the snare, diamonds packed between them
  const NS=26,spikes=new THREE.InstancedMesh(new THREE.ConeGeometry(.075,.6,8).translate(0,.3,0),dark,NS),up=V(0,1,0),spk=[];
  for(let i=0;i<NS;i++){const th=i/NS*PI*2+rand(-.1,.1),ph=rand(.2,.75),n=V(sin(ph)*sin(th)*.94,cos(ph)*1.06,sin(ph)*cos(th)*1.04).normalize();spk.push({p:n.clone().multiplyScalar(1.02),q:new THREE.Quaternion().setFromUnitVectors(up,n),l:rand(.9,1.5)})}g.add(spikes);
  const NG=96,gems=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.13,0),gemM,NG),gemPos=[];
  for(let i=0;i<NG;i++){const th=rand(0,PI*2),ph=rand(.05,.9),n=V(sin(ph)*sin(th)*.94,cos(ph)*1.06,sin(ph)*cos(th)*1.04);q.setFromEuler(new THREE.Euler(rand(0,PI),rand(0,PI),rand(0,PI)));const p=n.clone().multiplyScalar(1.04);m4.compose(p,q,V(1,1.25,1).multiplyScalar(rand(.6,1.7)));gems.setMatrixAt(i,m4);gems.setColorAt(i,c.set(GEM_COLS[i%GEM_COLS.length]));gemPos.push(p)}g.add(gems);
  const glow=sprite(PUR,0);glow.scale.set(8,10,1);glow.position.y=-.8;glow.renderOrder=-1;g.add(glow);
  const tw=[];for(let i=0;i<8;i++){const s=sprite(0xffffff,0,tex.star);s.userData.t=rand(0,1);g.add(s);tw.push(s)}
  function setSpikes(ext){for(let i=0;i<NS;i++){const s=spk[i];m4.compose(s.p,s.q,V(1,s.l*(1+ext*1.6),1));spikes.setMatrixAt(i,m4)}spikes.instanceMatrix.needsUpdate=true}setSpikes(0);
  g.userData={jaw,eyes,eyeGlow,glow,tw,gemPos,mats,rim,hair,tips,setSpikes};return g}
 let warmed=false;function warm(){if(warmed)return;warmed=true;try{const g=buildSkull();g.position.set(0,-900,0);g.traverse(o=>o.frustumCulled=false);const c=new THREE.PerspectiveCamera();(renderer.compileAsync?renderer.compileAsync(g,c,scene):Promise.resolve(renderer.compile(g,c,scene))).catch(()=>{})}catch{}}
 const paint=()=>{try{env();purpleSky();gridTex();glitTex();spiral();crackTex();beamTex();warm()}catch{}};
 try{(self.requestIdleCallback||(f=>setTimeout(f,400)))(paint,{timeout:9000})}catch{}

 function che(court){sfx?.initAudio?.();const p=sfx?.playFile?sfx.playFile(CHE_SONG,{maxDur:END,from:FROM}):null;
  if(p?.then)p.then(s=>run(court,s),()=>run(court,null));else run(court,null)}

 function run(court,song){
  const G=court.group,W=(x,y,z)=>G.localToWorld(V(x,y,z)),rim=rimOf(court),mid=W(0,0,0),rimF=V(rim.x,.06,rim.z);
  const objs=[],keep=o=>{scene.add(o);objs.push(o);return o},keepG=o=>{G.add(o);objs.push(o);return o};
  const HL=COURT_L/2+1.4,HW=COURT_W/2+1.4;
  // the world goes dark (exposure), the sky and everything purple stays bright (not tone mapped)
  const base=renderer?.toneMappingExposure??1;let dimV=0;
  const sky=keep(new THREE.Mesh(new THREE.SphereGeometry(374,48,24),new THREE.MeshBasicMaterial({map:purpleSky(),transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false})));sky.frustumCulled=false;sky.renderOrder=-4;
  const gt=gridTex().clone();gt.needsUpdate=true;gt.repeat.set((HL*2+2)/2.4,(HW*2+2)/2.4);const floorG=keepG(new THREE.Mesh(new THREE.PlaneGeometry(HL*2+2,HW*2+2),glowMat(PUR,0,THREE.FrontSide,gt)));floorG.rotation.x=-PI/2;floorG.position.y=.055;
  // ---- the beam ----
  const bt=beamTex().clone();bt.needsUpdate=true;bt.repeat.set(1,3);
  const beam=[[.9,0xffffff,1,bt],[2,HOT,.6,bt],[3.6,PUR,.3,null],[6,DEEP,.14,null]].map(([r,col,o,map])=>{const geo=new THREE.CylinderGeometry(r,r,1,40,1,true);geo.translate(0,.5,0);const m=keep(new THREE.Mesh(geo,glowMat(col,0,THREE.DoubleSide,map)));m.position.set(rim.x,rim.y,rim.z);m.userData.o=o;m.visible=false;return m});
  const bRings=[0,1,2,3,4,5].map(i=>{const m=keep(new THREE.Mesh(new THREE.TorusGeometry(3,.12,8,64),glowMat(i%2?0xffffff:PUR,0)));m.rotation.x=PI/2;m.userData.ph=i/6;return m});
  const bGlow=keep(sprite(PUR));bGlow.position.copy(rim);
  const suck=keep(new THREE.Mesh(new THREE.SphereGeometry(1,40,24),glowMat(PUR,0,THREE.BackSide)));suck.position.copy(rim);
  // floor marks
  const flat=(geo,mat,parent=null)=>{const m=parent?keepG(new THREE.Mesh(geo,mat)):keep(new THREE.Mesh(geo,mat));m.rotation.x=-PI/2;return m};
  const crackM=flat(new THREE.PlaneGeometry(24,24),glowMat(PUR,0,THREE.FrontSide,crackTex()));crackM.position.set(rim.x,.08,rim.z);
  const vortex=flat(new THREE.CircleGeometry(15,64),glowMat(PUR,0,THREE.FrontSide,spiral())),vortex2=flat(new THREE.CircleGeometry(8,64),glowMat(PINK,0,THREE.FrontSide,spiral()));vortex.position.set(mid.x,.09,mid.z);vortex2.position.set(mid.x,.1,mid.z);
  const pills=[0,1,2,3,4,5].map(i=>{const m=keep(new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,44,6,1,true),glowMat(HOT,0)));m.userData.a=i/6*PI*2;m.userData.d=rand(5,11);return m});
  // the spin: gyro rings, a cone of light to a ring on the floor, comets
  const gyro=[0,1,2].map(i=>{const m=keep(new THREE.Mesh(new THREE.TorusGeometry(1,i===1?.025:.045,8,140),glowMat(i===1?0xffffff:PUR,0)));m.userData.ax=V(rand(-1,1),rand(-1,1),rand(-1,1)).normalize();m.userData.sp=(i%2?-1:1)*rand(1.6,2.8);m.rotation.set(rand(0,PI),rand(0,PI),0);return m});
  const coneGeo=()=>{const g=new THREE.CylinderGeometry(.35,1,1,48,1,true);g.translate(0,-.5,0);const p=g.attributes.position,c=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const k=.12+.88*Math.pow(1+p.getY(i),1.6);c[i*3]=c[i*3+1]=c[i*3+2]=k}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};
  const cone=keep(new THREE.Mesh(coneGeo(),Object.assign(glowMat(PUR,0,THREE.DoubleSide),{vertexColors:true})));cone.frustumCulled=false;
  const floorRing=flat(new THREE.RingGeometry(.93,1,128),glowMat(HOT,0,THREE.DoubleSide));
  const comets=[0,1,2,3].map(()=>keep(sprite(HOT)));
  // the orb left in the rim
  const orb=keep(new THREE.Mesh(new THREE.SphereGeometry(1,32,20),glowMat(HOT,0))),orbShell=keep(new THREE.Mesh(new THREE.SphereGeometry(1,32,20),glowMat(PUR,0,THREE.BackSide))),orbGlow=keep(sprite(PUR));
  // the skulls
  const skulls=[0,1].map(i=>{const g=keep(buildSkull());g.visible=false;Object.assign(g.userData,{a:i*PI,nod:0,nodV:0,flip:9,flipAx:i,spk:0,jawK:0,flyFrom:V(),sway:0});return g});
  const under=[0,1].map(()=>flat(new THREE.RingGeometry(.9,1,96),glowMat(PUR,0,THREE.DoubleSide)));
  const SC=1.45,pos=V(),tmp=V(),up=V(0,1,0),pair=V(mid.x,6,mid.z);
  let tt=0,pump=0,snap=0,crack=0,beamOn=false,beamK=0,spawned=false,clashed=false,orbOn=false,ended=false,hush=0,vort=0,spinA=0,orbit=0,next=0,camKick=0,flicker=0,sky0=0;

  // ---- set pieces ----
  function impactFrame(ms=140){const d=document.createElement('div');if(tier()!=='high'){d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;background:#fff;mix-blend-mode:difference';document.body.appendChild(d);setTimeout(()=>d.remove(),ms);return}
   d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;backdrop-filter:grayscale(1) invert(1) contrast(7);-webkit-backdrop-filter:grayscale(1) invert(1) contrast(7)';document.body.appendChild(d);
   setTimeout(()=>{d.style.backdropFilter=d.style.webkitBackdropFilter='saturate(3) hue-rotate(250deg) contrast(2)'},ms*.55);setTimeout(()=>d.remove(),ms)}
  const zap=(at,h=36,quiet=true)=>{try{bolt?.(V(at.x,.05,at.z),{color:BOLT,height:h,quiet})}catch{}};
  function dome(at,{r1=30,dur=.9,c=PUR,o=.55,side=THREE.DoubleSide}={}){const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),glowMat(c,o,side));m.position.copy(at);scene.add(m);add(dur,k=>{m.scale.setScalar(1+(r1-1)*ease(k));m.material.opacity=o*(1-k)*(1-k)},()=>remove(m))}
  function slash(at,{R=4,n=1,dur=.55,col=HOT,w=.14}={}){for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(R*rand(.7,1.2),w,8,80,PI*rand(.9,1.3)),glowMat(col,.95));m.position.copy(at);m.rotation.set(rand(-1.2,1.2),rand(0,PI*2),rand(-1.2,1.2));scene.add(m);const sp=rand(5,9)*(Math.random()<.5?-1:1),r0=m.rotation.z;
   add(dur,k=>{m.rotation.z=r0+sp*k*.6;m.scale.setScalar(.5+ease(k)*.8);m.material.opacity=.95*(1-k*k)},()=>remove(m))}}
  // glowing purple spikes punch out of the floor, lean out and burn off
  function spikeRing(f,{n=28,r0=.8,r1=3,h=[1.6,4.2]}={}){const g=new THREE.Group();g.position.set(f.x,0,f.z);scene.add(g);
   for(let i=0;i<n;i++){const a=i/n*PI*2+rand(-.1,.1),d=rand(r0,r1),hh=rand(h[0],h[1])*(1.2-d/r1*.3),lean=.15+d/r1*.45;
    for(const [w,col,o] of [[rand(.14,.26),PUR,.85],[.06,0xf4e4ff,.95]]){const geo=new THREE.ConeGeometry(w,hh,6,1,true);geo.translate(0,hh/2,0);const m=new THREE.Mesh(geo,glowMat(col,o));m.position.set(cos(a)*d,0,sin(a)*d);m.rotation.set(sin(a)*lean,0,-cos(a)*lean);m.userData.o=o;m.userData.del=rand(0,.08);g.add(m)}}
   add(1.4,(k,t)=>{for(const m of g.children){const u=Math.max(0,t-m.userData.del);m.scale.set(1,Math.max(.01,ease(Math.min(1,u/.12))*(1+.06*sin(t*40))),1);m.material.opacity=m.userData.o*Math.min(1,Math.max(0,(1.4-t)/.6))}},()=>remove(g))}
  function blast(at,s=1){burst(at,['#ffffff','#e0a0ff','#a63cff'],{n:140*s,sp:[4,14*s],t:tex.star,size:.3,life:1,g:-6,up:4});pillar(at,'#c070ff',{h:18*s,r:1.1*s,dur:.9,o:.6});
   particles({count:18,life:1.3,size:2.4*s,gravity:-1.5,drag:.94,tex:tex.soft,make:(i,p,v,c)=>{p.set(at.x+rand(-1,1),at.y+rand(0,2),at.z+rand(-1,1));v.set(rand(-3,3),rand(2,7),rand(-3,3));c.set(i%2?'#f0d8ff':'#7a20d0')}});L(at,'#a63cff',200,40,.6)}
  const knock=(at,r,kind,dur=1)=>{for(const p of nearPlayers(at,r))setTimeout(()=>body(p.group,kind,dur,kind==='launch'?14:undefined),p.pos.distanceTo(at)*35)};
  // purple lasers out of a skull's eyes to the floor in front of it; they burn a mark
  function lasers(g){const u=g.userData;g.updateMatrixWorld();const hitAt=g.localToWorld(V(0,-1.5,4.5));hitAt.y=.06;const d=hitAt.clone().sub(g.position);hitAt.addScaledVector(V(d.x,0,d.z).normalize(),rand(0,3));
   for(const e of u.eyes){const from=e.getWorldPosition(V()),dir=hitAt.clone().sub(from),len=dir.length();
    for(const [r,col,o] of [[.07,0xffffff,1],[.22,PINK,.7],[.5,PUR,.3]]){const geo=new THREE.CylinderGeometry(r,r,1,8,1,true);geo.translate(0,.5,0);const m=new THREE.Mesh(geo,glowMat(col,o));m.position.copy(from);m.quaternion.setFromUnitVectors(up,dir.clone().normalize());m.scale.y=len;scene.add(m);
     add(.32,k=>{m.material.opacity=o*(1-k)*(1+.3*sin(k*60));m.scale.x=m.scale.z=1+k*.6},()=>remove(m))}}
   ring(hitAt,'#ff5ad8',{max:3.2,dur:.45,w:.1});burst(hitAt,['#ffffff','#ff5ad8','#a63cff'],{n:50,sp:[2,7],t:tex.star,size:.22,up:4,life:.6});L(V(hitAt.x,1,hitAt.z),'#ff5ad8',90,14,.3)}
  // purple flames up the court edge
  function edgeFlames(){for(let i=0;i<3;i++){const e=Math.random()<.5,at=e?W(rand(-HL,HL),0,(Math.random()<.5?-1:1)*HW):W((Math.random()<.5?-1:1)*HL,0,rand(-HW,HW));
   particles({count:14,life:.9,size:1.2,gravity:4,drag:.96,tex:tex.soft,make:(j,p,v,c)=>{p.set(at.x+rand(-.6,.6),.2,at.z+rand(-.6,.6));v.set(rand(-.4,.4),rand(2,5),rand(-.4,.4));c.set(j%3?'#8a2cff':'#ff8af0')}})}}

  // ---- camera: takes over for players near this court, punched on every kick ----
  let camT=null;const toMid=V(mid.x-rim.x,0,mid.z-rim.z).normalize(),side=V(toMid.z,0,-toMid.x);
  function camShot(D,fn){if(!camera)return;if(camera.getWorldPosition(V()).distanceTo(mid)>75)return;const job={};camT=job;let f0=null;
   const o={pos:V(),look:V(),fov:50,roll:0},M4=new THREE.Matrix4(),QA=new THREE.Quaternion(),QR=new THREE.Quaternion(),QP=new THREE.Quaternion(),ZA=V(0,0,1);
   add(D,(k,t)=>{if(camT!==job)return;if(f0==null)f0=camera.fov;o.fov=f0;o.roll=0;fn(t,o);o.fov-=camKick*14;o.pos.add(V(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(camKick*.35));o.roll+=rand(-1,1)*camKick*.05;
    const w=Math.min(sm(t/.25),sm((D-t)/.45));M4.lookAt(o.pos,o.look,up);QA.setFromRotationMatrix(M4);if(o.roll){QR.setFromAxisAngle(ZA,o.roll);QA.multiply(QR)}
    const p=o.pos.clone(),par=camera.parent;if(par&&par!==scene){par.updateMatrixWorld();par.worldToLocal(p);par.getWorldQuaternion(QP);QA.premultiply(QP.invert())}
    camera.position.lerp(p,w);camera.quaternion.slerp(QA,w);camera.fov=f0+(o.fov-f0)*w;camera.updateProjectionMatrix()},()=>{if(f0!=null){camera.fov=f0;camera.updateProjectionMatrix()}if(camT===job)camT=null})}
  // opening: low on the court looking up the beam, slowly swinging round
  camShot(T.off+.5,(t,o)=>{const a=-.5+t*.28,d=12.5-t*1.2;o.pos.copy(rim).addScaledVector(toMid,cos(a)*d).addScaledVector(side,sin(a)*d);o.pos.y=1.4+t*.6;o.look.copy(rim);o.look.y=rim.y+2+Math.min(1,t/.3)*5;o.fov+=6-10*Math.min(1,t/.3)+(t>T.off?14*(t-T.off)/.5:0);o.roll=sin(t*1.7)*.1});

  // ---- the timeline ----
  const ev=[[0,'start'],[T.slam,'slam'],[T.surge,'surge'],[T.surge2,'surge2'],[T.off,'off'],[T.spawn,'spawn'],[T.brk,'brk'],[T.hush,'hush'],[T.rush,'rush'],[T.clash,'clash'],[T.jump[0],'jump',0],[T.jump[1],'jump',1],[T.land[0],'land',0],[T.land[1],'land',1],[T.orbEnd,'orbEnd'],[T.fade,'fade'],
   ...KICKS.map(t=>[t,'kick']),...SNARES.map(t=>[t,'snare'])].sort((a,b)=>a[0]-b[0]);
  function hit([t0,k,i]){
   if(k==='start'){beamOn=true;beam.forEach(m=>m.visible=true);S('charge',1,.4);flash('#3a0080',.6,.3)}
   else if(k==='slam'){sky0=1;crack=1;impactFrame(160);setTimeout(()=>{flash('#e0b0ff',.95,.6);shake(1.2);camKick=1.4},80);S('boom',1.3);spikeRing(rim,{n:34,r1:4});dome(rim,{r1:28,dur:1});dome(rim,{r1:12,dur:.6,c:0xffffff,o:.4});
    for(let j=0;j<3;j++)ring(rimF,j===1?'#ffffff':'#a63cff',{max:14+j*9,dur:.8+j*.25,w:.12,delay:j*.1});slash(rim,{R:5,n:6,dur:.7});
    burst(rim,['#a63cff','#ffffff','#ff8af0','#3a0080'],{n:360,sp:[6,22],t:tex.star,size:.32,life:1.4,up:6,g:-5});blast(W(RIM_X-5,0,4),1.1);setTimeout(()=>blast(W(RIM_X-5,0,-4),1),100);
    for(let j=0;j<8;j++){const a=j/8*PI*2;setTimeout(()=>zap(V(rim.x+cos(a)*rand(3,9),0,rim.z+sin(a)*rand(3,9)),42,j>1),j*60)}knock(rimF,10,'stumble',.7);L(rim,'#a63cff',300,60,1.4)}
   else if(k==='surge'||k==='surge2'){impactFrame(120);flash('#c070ff',.6,.4);shake(.8);S('boom',.9);beamK=1;blast(W(RIM_X-7,0,rand(-5,5)),1);spikeRing(rim,{n:24,r0:2,r1:5});ring(rimF,'#ffffff',{max:20,dur:.8,w:.1});slash(rim,{R:6,n:4});
    try{helix?.(V(rim.x,0,rim.z),['#a63cff','#ffffff','#ff8af0'],{n:260,h:26,r:2.4,turns:5,life:1.4,size:.26,strands:3})}catch{}knock(rimF,9,'stumble',.6)}
   else if(k==='off'){beamOn=false;impactFrame(150);flash('#ffffff',.95,.5);shake(1);S('boom',1.1);dome(rim,{r1:24,dur:.6,c:0xffffff,o:.5});burst(V(rim.x,rim.y+4,rim.z),['#ffffff','#c070ff'],{n:240,sp:[8,22],t:tex.star,size:.3,life:.9,g:-3});slash(rim,{R:4,n:5})}
   else if(k==='spawn'){spawned=true;S('boom',1);shake(.7);skulls.forEach((g,j)=>{g.visible=true;const a=g.userData.a,at=W(cos(a)*HL*.7,0,sin(a)*HW*.5);g.position.set(at.x,-3,at.z);
    spikeRing(at,{n:28,r1:3.2});pillar(at,'#a63cff',{h:46,r:1.4,dur:1.6,o:.85});ring(V(at.x,.06,at.z),'#ffffff',{max:9,dur:.8,w:.1});blast(at,1.2);zap(at,44,j>0)})}
   else if(k==='brk'){vort=1;flash('#a63cff',.5,.5);shake(.6);ring(V(mid.x,.06,mid.z),'#ffffff',{max:22,dur:.9,w:.12});burst(V(mid.x,.4,mid.z),['#a63cff','#ff8af0','#ffffff'],{n:240,sp:[6,18],t:tex.star,size:.3,life:1.1,g:-2})}
   else if(k==='hush'){hush=1;vort=0;flash('#000000',.5,.4);for(const g of skulls)g.userData.flyFrom.copy(g.position)}
   else if(k==='rush'){hush=0;for(const g of skulls)g.userData.flyFrom.copy(g.position);S('charge',1,.9);
    camShot(T.clash-T.rush+1.6,(t,o)=>{const k2=Math.min(1,t/.9);o.pos.copy(mid).addScaledVector(side,21-6*k2);o.pos.y=3.5+2.5*k2;o.look.set(mid.x,6,mid.z);o.fov+=4-10*k2;o.roll=t>.86?sin(t*20)*.05:0})}
   else if(k==='clash'){clashed=true;const at=pair.clone();impactFrame(170);setTimeout(()=>impactFrame(90),260);setTimeout(()=>{flash('#ffffff',1,.7);camKick=1.6},90);shake(1.5);S('boom',1.4);
    dome(at,{r1:44,dur:1.3,o:.6});dome(at,{r1:16,dur:.6,c:0xffffff,o:.45});ring(V(mid.x,.06,mid.z),'#ffffff',{max:24,dur:.8,w:.12});ring(V(mid.x,.06,mid.z),'#a63cff',{max:36,dur:1.4,w:.16,delay:.08});ring(at,'#ff8af0',{max:12,dur:.7,flat:false});
    slash(at,{R:6,n:8,dur:.9});spikeRing(V(mid.x,0,mid.z),{n:40,r0:2,r1:7,h:[2.5,6]});burst(at,['#ffffff','#a63cff','#ff8af0','#9dff4a','#6ae4ff'],{n:460,sp:[8,26],t:tex.star,size:.36,life:1.6,g:-4});pillar(V(mid.x,0,mid.z),'#a63cff',{h:80,r:3.2,dur:3,o:.8});
    for(let j=0;j<10;j++){const a=j/10*PI*2;setTimeout(()=>zap(V(mid.x+cos(a)*rand(5,13),0,mid.z+sin(a)*rand(4,8)),46,j>1),j*55)}knock(V(mid.x,0,mid.z),14,'launch',.9);L(at,'#ffffff',340,70,1.2);
    // the drop: the camera circles the spinning pair
    camShot(T.jump[0]-T.clash+.3,(t,o)=>{const a=t*.7;o.pos.copy(pair).addScaledVector(side,cos(a)*21).addScaledVector(toMid,sin(a)*21);o.pos.y=4+sin(t*.9)*1.5;o.look.copy(pair);o.look.y+=.5;o.fov+=8;o.roll=sin(t*1.3)*.12})}
   else if(k==='jump'){const g=skulls[i];g.userData.flyFrom.copy(g.position);g.userData.flip=0;S('charge',.7,.5);ring(g.position,'#ffffff',{max:8,dur:.5,flat:false});
    if(i===0)camShot(T.land[1]-T.jump[0]+.9,(t,o)=>{o.pos.copy(rim).addScaledVector(toMid,7).addScaledVector(side,16);o.pos.y=11;const fly=skulls.find(g=>g.visible&&tt>=T.jump[skulls.indexOf(g)]);tmp.copy(rim);tmp.y+=1;if(fly)tmp.lerp(fly.position,.55);o.look.lerp(tmp,t<.05?1:.18);o.fov+=10;o.fov+=6})}
   else if(k==='land'){const g=skulls[i];if(!g.visible)return;g.visible=false;under[i].material.opacity=0;const at=rim.clone();impactFrame(150);flash('#c070ff',.9,.5);shake(1.4);S('boom',1.4);camKick=1.5;crack=1.3;pump=1.5;
    dome(at,{r1:18,dur:.8,o:.6});pillar(V(at.x,0,at.z),'#a63cff',{h:60,r:2,dur:1.4,o:.85});ring(rimF,'#ffffff',{max:18,dur:.8,w:.12});ring(rimF,'#a63cff',{max:28,dur:1.2,w:.14,delay:.06});zap(at,46,false);slash(at,{R:4,n:6});spikeRing(rim,{n:30,r0:1.5,r1:5,h:[2,5]});
    burst(at,['#ffffff','#ff7ad8','#9dff4a','#6ae4ff','#c07cff','#ffd34a'],{n:380,sp:[6,20],t:tex.star,size:.42,life:1.7,up:7,g:-10});burst(V(at.x,.3,at.z),['#c0c4cc','#9dff4a','#1a1a1e'],{n:130,sp:[4,11],size:.45,life:1.6,up:9,g:-14});knock(rimF,11,'launch',.8);L(at,'#a63cff',320,40,.8);
    if(i===1){orbOn=true;try{K.fireworks?.(mid,['#a63cff','#ffffff','#ff8af0','#9dff4a'],{n:6,h:[12,20],spread:13,gap:.18,size:.32})}catch{}}}
   else if(k==='orbEnd'){orbOn=false;const at=rim.clone();impactFrame(120);flash('#e0b0ff',.8,.5);shake(.8);S('boom',1);dome(at,{r1:30,dur:1});burst(at,['#ffffff','#e0a0ff','#a63cff'],{n:320,sp:[5,18],t:tex.star,size:.32,life:1.3,g:-3});slash(at,{R:4,n:5});ring(rimF,'#ffffff',{max:22,dur:.9,w:.12});L(at,'#a63cff',260,40,.8)}
   else if(k==='fade')ended=true;
   else if(k==='kick'){pump=Math.max(pump,1);camKick=Math.max(camKick,beamOn||clashed?.7:.35);flicker=1;
    for(const g of skulls)if(g.visible){g.userData.nodV+=9;g.userData.jawK=1;under[skulls.indexOf(g)].scale.setScalar(5)}
    if(beamOn&&t0>T.slam){beamK=Math.max(beamK,.6);ring(rimF,'#a63cff',{max:9,dur:.45,w:.1});if(Math.random()<.6)zap(V(rim.x+rand(-6,6),0,rim.z+rand(-6,6)),38,true);if(t0===.92||t0===1.4)impactFrame(90)}
    if(spawned&&!clashed&&!hush){edgeFlames();if(Math.random()<.35)zap(W(rand(-HL,HL),0,rand(-HW,HW)),34,true)}
    if(clashed&&!orbOn&&tt<T.jump[0]){ring(V(mid.x,.08,mid.z),'#a63cff',{max:16,dur:.5,w:.12});if(Math.random()<.5)slash(pair,{R:5,n:2,dur:.5})}
    if(orbOn){ring(rimF,'#ff8af0',{max:10,dur:.5,w:.1});burst(rim,['#ffffff','#e0a0ff'],{n:40,sp:[2,6],t:tex.star,size:.22,life:.6})}}
   else if(k==='snare'){snap=1;
    if(spawned&&!clashed&&!hush)for(const g of skulls)if(g.visible){g.userData.spk=1;lasers(g);if(t0>6&&t0<7.2){g.userData.flip=0;g.userData.flipAx^=1}}
    if(clashed&&tt<T.jump[0]){for(const g of skulls)g.userData.spk=1;slash(pair,{R:4,n:1,dur:.45,col:0xffffff,w:.08})}}}

  const lerpA=(a,b,k)=>a+(b-a)*k;
  const job=add(END+.5,(k,t0,dt)=>{const sc=song?.pos?.(),t=sc!=null&&!(t0>.6&&sc<.05)?Math.max(0,sc):t0;tt=t;if(t>=END){job.t=job.dur;return}
   while(next<ev.length&&t>=ev[next][0])hit(ev[next++]);
   pump=Math.max(0,pump-dt*4);snap=Math.max(0,snap-dt*5);crack=Math.max(0,crack-dt*.3);beamK=Math.max(0,beamK-dt*3);camKick=Math.max(0,camKick-dt*4.5);flicker=Math.max(0,flicker-dt*8);
   // darkness + purple sky
   const want=ended?0:t<T.slam?Math.min(1,t/T.slam)*.7:(.86+.08*hush-.06*flicker);dimV+=(want-dimV)*Math.min(1,dt*(ended?3:t<.6?12:6));
   if(renderer)renderer.toneMappingExposure=base*(1-.92*dimV);
   const skyT=ended?0:t>=T.slam?1:.35;sky0+=(skyT-sky0)*Math.min(1,dt*(ended?3:t<.6?20:4));sky.material.opacity=sky0*(.9+.1*flicker);
   floorG.material.opacity=ended?Math.max(0,floorG.material.opacity-dt*2):spawned?(.12+.22*pump+.3*vort*(1-hush)):0;gt.offset.y-=dt*(.3+pump);
   crackM.material.opacity=Math.min(1,crack)*(.75+.25*sin(t*25));
   // the beam: the tip races down out of the sky, the rings slide down it, it thumps on the kicks
   const bk=Math.min(1,t/T.slam),len=230*ease(bk),bOff=t>T.off?Math.max(0,1-(t-T.off)/.18):1;bt.offset.y+=dt*6;
   beam.forEach((m,j)=>{if(!m.visible)return;const w=bOff*(1+.1*sin(t*53+j)+.6*beamK);m.position.y=rim.y+(230-len);m.scale.set(w,Math.max(.01,len),w);m.material.opacity=m.userData.o*(.8+.2*sin(t*70+j*2));m.rotation.y+=dt*(j%2?-4:4);if(bOff<=0)m.visible=false});
   for(const r of bRings){const on=beamOn&&t>T.slam?1:0,ph=(r.userData.ph+t*.9)%1;r.position.set(rim.x,rim.y+26*(1-ph),rim.z);r.scale.setScalar((.6+ph*.8)*(1+beamK*.6));r.material.opacity=on*Math.sin(ph*PI)*.9}
   bGlow.material.opacity=(beamOn?1:0)*(t>T.slam?.75+.25*beamK:.3);bGlow.scale.setScalar(18+14*beamK+3*sin(t*30));
   {const sk=t<T.slam?1-t/T.slam:0;suck.scale.setScalar(.5+sk*8);suck.material.opacity=t<T.slam?.5*(1-sk*.5):0}
   if(t<T.slam&&Math.random()<.9)particles({count:12,life:.3,size:.3,gravity:0,drag:1,tex:tex.star,make:(i,p,v,c)=>{const a=rand(0,PI*2),e=rand(-1,1),d=rand(6,12);p.set(rim.x+cos(a)*d,rim.y+e*d*.5,rim.z+sin(a)*d);v.set(-cos(a)*d*3.3,-e*d*1.6,-sin(a)*d*3.3);c.set(i%2?'#ffffff':'#c070ff')}});
   if(beamOn&&t>T.slam&&Math.random()<dt*40)particles({count:8,life:.9,size:.3,gravity:0,tex:tex.star,make:(n,p,v,c)=>{const a=rand(0,PI*2),r=rand(1.5,5);p.set(rim.x+cos(a)*r,rim.y+rand(-1,2),rim.z+sin(a)*r);v.set(-sin(a)*7,rand(8,20),cos(a)*7);c.set(n%3?'#c070ff':'#ffffff')}});
   // the break vortex
   const vo=vort&&!hush?Math.min(1,(t-T.brk)/.3):Math.max(0,vortex.material.opacity/.8-dt*2);vortex.material.opacity=vo*.8;vortex2.material.opacity=vo*.6;vortex.rotation.z-=dt*(2.5+pump*3);vortex2.rotation.z+=dt*4;
   for(const m of pills){const a=m.userData.a+t*.8;m.position.set(mid.x+cos(a)*m.userData.d,22,mid.z+sin(a)*m.userData.d);m.material.opacity=vo*(Math.random()<.75?.85:.15);m.scale.x=m.scale.z=1+pump*2}
   if(hush&&!ended&&Math.random()<.8)particles({count:10,life:.5,size:.3,gravity:0,drag:1,tex:tex.star,make:(i,p,v,c)=>{const g=skulls[i%2],a=rand(0,PI*2),e=rand(-1,1),d=rand(4,8);p.set(g.position.x+cos(a)*d,g.position.y+e*d*.6,g.position.z+sin(a)*d);v.set(-cos(a)*d*2,-e*d*1.2,-sin(a)*d*2);c.set(i%3?'#c070ff':'#ff8af0')}});
   // ---- the skulls ----
   if(spawned){orbit+=dt*(.55+pump*.4);
    const k2=clashed?t-T.clash:0;spinA+=dt*(clashed?3+Math.min(6,k2*2.2):0);
    pair.set(mid.x,6+Math.min(3.5,k2*1.4)+sin(t*1.7)*.4,mid.z);
    skulls.forEach((g,j)=>{const u=g.userData;if(!g.visible)return;const rise=ease(Math.min(1,(t-T.spawn)/.9));let s=SC*Math.max(.01,rise)*(1+.1*pump),face=mid,aimY=0;
     // headbang spring
     u.nodV+=(-90*u.nod-11*u.nodV)*dt;u.nod+=u.nodV*dt;u.jawK=Math.max(0,u.jawK-dt*5);u.spk=Math.max(0,u.spk-dt*3.5);u.flip+=dt;
     if(t<T.hush){const a=u.a+orbit;pos.copy(W(cos(a)*HL*.68,0,sin(a)*HW*.5));pos.y=-3+rise*(8.5)+sin(t*2.3+j*2)*.5;g.position.copy(pos)}
     else if(t<T.rush){const kk=sm((t-T.hush)/.7);pos.copy(mid).addScaledVector(toMid,j?11:-11);pos.y=6;g.position.copy(u.flyFrom).lerp(pos,kk);g.position.x+=rand(-.08,.08);g.position.y+=rand(-.08,.08)}
     else if(t<T.clash){const kk=(t-T.rush)/(T.clash-T.rush),e=kk*kk*kk;pos.copy(pair).addScaledVector(toMid,j?1.4:-1.4);g.position.copy(u.flyFrom).lerp(pos,e);if(Math.random()<.7)particles({count:6,life:.4,size:.6,gravity:0,tex:tex.soft,make:(n,p,v,c)=>{p.copy(g.position).add(V(rand(-.8,.8),rand(-.8,.8),rand(-.8,.8)));v.set(0,0,0);c.set(n%2?'#a63cff':'#ff8af0')}})}
     else if(t<T.jump[j]){const a=(j?PI:0)+spinA,R=3.4+.6*sin(t*2);g.position.set(pair.x+cos(a)*R,pair.y+sin(a*2)*1.2,pair.z+sin(a)*R);s*=1+1.15*ease(Math.min(1,k2/.6));face=null;u.flyFrom.copy(g.position)}
     else{const kk=Math.min(1,(t-T.jump[j])/(T.land[j]-T.jump[j])),e=kk*kk;g.position.copy(u.flyFrom).lerp(rim,e);g.position.y+=sin(kk*PI)*5;s*=1.7-.7*e;face=rim;aimY=-1.2*kk;
      particles({count:8,life:.5,size:.45,gravity:0,tex:tex.star,make:(n,p,v,c)=>{p.copy(g.position).add(V(rand(-1.2,1.2),rand(-1.2,1.2),rand(-1.2,1.2)));v.set(rand(-1,1),rand(-1,1),rand(-1,1));c.set(n%2?'#ffffff':'#a63cff')}})}
     g.scale.set(s*(1+.08*pump),s*(1-.06*pump+.04*snap),s*(1+.08*pump));
     // face: towards the court middle / the hoop; during the spin they spin flat out; flips on the snare roll
     if(face){g.lookAt(face.x,g.position.y,face.z);g.rotateY(sin(t*1.3+j)*.35)}else{g.rotation.set(0,spinA*1.5+(j?PI:0),0)}
     const fk=Math.min(1,u.flip/.42),fa=(1-Math.pow(1-fk,3))*PI*2*(u.flip<.42?1:0);
     g.rotateX(u.nod*.5+aimY+(u.flipAx?fa:0));g.rotateZ(sin(t*1.9+j)*.12+(u.flipAx?0:fa)+(t>T.hush&&t<T.rush?sin(t*50)*.05:0));
     // jaw, crown, eyes, rim light, glitter drips
     u.jaw.rotation.x=.06+u.jawK*.55+(t>T.hush&&t<T.rush?.25+.2*sin(t*38):0)+(clashed&&t<T.jump[j]?.35:0);u.setSpikes(u.spk);
     const eye=1+.8*pump+1.2*u.spk;for(const e of u.eyes)e.scale.setScalar(eye);for(const e of u.eyeGlow){e.material.opacity=Math.min(1,.5+.5*u.spk+.3*pump)*rise;e.scale.setScalar(.8+u.spk*1.6)}
     u.rim.value=(.55+1.6*pump+1.2*snap+(clashed?.6:0))*(1+.3*sin(t*9));u.glow.material.opacity=(.3+.45*pump+.3*snap)*rise;u.glow.material.color.set(snap>.5?PINK:PUR);
     u.sway+=(-u.nodV*.02-u.sway*6)*dt;for(const [n,h] of u.hair.entries()){h.rotation.x=u.sway+sin(t*2.2+n)*.06;h.rotation.z=(n?1:-1)*(.04+.08*pump)+sin(t*1.7+n*2)*.05}
     for(const sp of u.tw){sp.userData.t+=dt*rand(1.6,2.8);if(sp.userData.t>1){sp.userData.t=0;sp.position.copy(u.gemPos[(Math.random()*u.gemPos.length)|0]).multiplyScalar(1.05)}const w=sin(sp.userData.t*PI);sp.material.opacity=w*rise;sp.scale.setScalar(.5+w*.7)}
     // slime drips falling off the tips, a purple flame aura, a glow ring on the floor under it
     if(Math.random()<dt*6){const tip=g.localToWorld(u.tips[(Math.random()*u.tips.length)|0].clone());particles({count:3,life:1,size:.28,gravity:-14,drag:1,tex:tex.soft,make:(n,p,v,c)=>{p.copy(tip);v.set(rand(-.3,.3),rand(-1,0),rand(-.3,.3));c.set('#7cff2a')}})}
     if(Math.random()<dt*20)particles({count:4,life:.7,size:1.3*s/SC,gravity:3,drag:.95,tex:tex.soft,make:(n,p,v,c)=>{p.copy(g.position).add(V(rand(-1.3,1.3),rand(-2.5,1),rand(-1.3,1.3)).multiplyScalar(s/SC));v.set(rand(-.3,.3),rand(1,3),rand(-.3,.3));c.set(n%2?'#7a20d0':'#c070ff')}});
     const ur=under[j];ur.position.set(g.position.x,.08,g.position.z);ur.scale.setScalar(lerpA(ur.scale.x,2.6*s/SC,Math.min(1,dt*6)));ur.rotation.z+=dt;ur.material.opacity=rise*(.5+.4*pump)*(ended?0:1)})}
   // the spin's set dressing
   const so=clashed&&t<T.jump[0]+.3?Math.min(1,(t-T.clash)/.4):Math.max(0,cone.material.opacity/.3-dt*3);
   gyro.forEach((m,i)=>{m.position.copy(pair);m.rotateOnAxis(m.userData.ax,dt*m.userData.sp*(1+pump*1.5));m.scale.setScalar((6.5+i*1.1)*(1+.08*pump));m.material.opacity=so*(i===1?.45:.7)});
   cone.position.copy(pair);cone.position.y-=1;cone.scale.set(7*(1+.1*pump),Math.max(.5,pair.y-1.1),7*(1+.1*pump));cone.material.opacity=Math.min(.3,.12*so*(1+pump));
   floorRing.position.set(pair.x,.11,pair.z);floorRing.rotation.z+=dt*.8;floorRing.scale.setScalar(7*(1+.18*pump));floorRing.material.opacity=.85*so;
   comets.forEach((c,i)=>{const a=t*(3+i*.6)+i*1.6,rr=7.5;c.position.set(pair.x+cos(a)*rr,pair.y+sin(a)*(i-1.5)*.5*2+sin(t*2+i)*.4,pair.z+sin(a)*rr);c.scale.setScalar(1.4*(1+.4*pump));c.material.opacity=.95*so;
    if(so>.1&&Math.random()<dt*40)particles({count:1,life:.45,size:.8,gravity:0,drag:.9,tex:tex.soft,make:(j,p,v,col)=>{p.copy(c.position);v.set(0,0,0);col.set(i%2?'#ffffff':'#c070ff')}})});
   // the orb in the rim
   const oo=orbOn?Math.min(1,(t-T.land[1])/.3):Math.max(0,orb.material.opacity/.9-dt*6);const os=(1.1+.5*pump)*oo;
   orb.position.copy(rim);orbShell.position.copy(rim);orbGlow.position.copy(rim);orb.scale.setScalar(Math.max(.01,os*.6));orbShell.scale.setScalar(Math.max(.01,os*1.2));orbGlow.scale.setScalar(os*6);orb.material.opacity=.9*oo;orbShell.material.opacity=.4*oo;orbGlow.material.opacity=.85*oo;
   if(oo>.1&&Math.random()<dt*30)particles({count:2,life:.8,size:.22,gravity:-.5,drag:.95,tex:tex.star,make:(i,p,v,c)=>{p.set(rim.x+rand(-1.4,1.4),rim.y+rand(-1.4,1.4),rim.z+rand(-1.4,1.4));v.set(rand(-.5,.5),rand(0,1),rand(-.5,.5));c.set(i?'#e0a0ff':'#ffffff')}});
  },()=>{if(renderer)renderer.toneMappingExposure=base;for(const o of objs){o.parent?.remove(o);o.traverse?.(n=>{n.geometry?.dispose?.();for(const m of [].concat(n.material||[]))m?.dispose?.()})}gt.dispose();bt.dispose();song?.stop?.()});
 }
 const COURT_L=28.65,COURT_W=15.24;
 return {makers:{owner_che:che},warm:paint}}
