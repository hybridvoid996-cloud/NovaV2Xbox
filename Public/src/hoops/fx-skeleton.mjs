// Owner effect "Skeleton": all red. Timed to its own clip (audio/skeleton.mp3, cut from 0:05 to 0:18 of the song,
// effect time 0 = 0:05):
//  0.0  slam: impact frame, red shockwave domes, lightning and pillars at the corners, a giant red skull rises
//       behind the hoop and thumps to the song (it shatters at 12.3 in the finale burst)
//       the sky bleeds red, a ring of red equalizer bars rises round the whole court and dances to the song,
//       red stars start crashing down round the court
//  4.0  (0:09) three pins rise out of red light: the YVL hand, the dripping "Red" and the OPIUM star. They circle
//       the court, spinning, bobbing and trailing red sparks
//  8.0  (0:13) the spin: impact frame, the floor becomes a huge red spinning vortex with lightning pillars, crescent
//       slashes and gyro rings, the pins whip round faster
//  11.0 (0:16) one by one the pins dive into the hoop and smash: blast, shockwave, lightning, shake
//  13.0 (0:18) the red fades and the day comes back
export const SKELETON_SONG='/src/hoops/audio/skeleton.mp3';
// the clip starts 0.089 s before 0:05
const FROM=.089,END=13;
const T={spawn:4,spin:8,dive:[11,11.45,11.9],end:END};

export function skeletonMakers(K,renderer,sfx){
 const {THREE,V,rand,ease,particles,flash,shake,add,remove,rimOf,RIM_X,scene,camera,tex,burst,ring,pillar,L,S,bolt}=K;
 const PI=Math.PI,sin=Math.sin,cos=Math.cos;
 const RED=0xff1a1a,DEEP=0x8a0000,HOT=0xff5a4a;
 const canvasEl=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c};
 const texOf=(c,srgb=true)=>{const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};

 // ---------- the three pins, drawn once (front art + a silhouette for the metal edge) ----------
 // YVL hand: red foam hand, three fingers up, a black hand print and YVL at the bottom
 function drawHand(g,w,h){const fingers=[[150,250,60,70,-.62],[300,230,318,48,-.08],[350,280,470,112,.5]];// [x0,y0,x1,y1] finger strokes
  const shape=(lw,col,blur=0)=>{g.save();g.strokeStyle=g.fillStyle=col;g.lineCap='round';g.lineJoin='round';if(blur){g.shadowColor=col;g.shadowBlur=blur}
   g.lineWidth=lw;for(const [x0,y0,x1,y1] of fingers){g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()}
   // curled fingers (bottom left) and the palm
   g.beginPath();g.ellipse(150,330,lw*.62,lw*.55,-.5,0,PI*2);g.fill();g.beginPath();g.ellipse(170,395,lw*.6,lw*.5,-.3,0,PI*2);g.fill();
   g.beginPath();g.roundRect(150,250,250-(120-lw)*.6,260,lw*.45);g.fill();g.restore()};
  // outline, foam body, then the print
  shape(132,'#5a0000');shape(116,'#e3161c');
  g.save();g.globalAlpha=.25;shape(100,'#ff6a5a');g.restore();shape(116,'#e3161c');
  // black hand print: rough edges made of jittered blobs
  g.save();g.fillStyle='#0b0b0b';const blob=(x,y,r)=>{g.beginPath();for(let i=0;i<14;i++){const a=i/14*PI*2,rr=r*(.82+Math.random()*.3);g.lineTo(x+cos(a)*rr,y+sin(a)*rr)}g.closePath();g.fill()};
  for(const [x0,y0,x1,y1] of fingers){const n=18;for(let i=0;i<=n;i++){const k=i/n;blob(x0+(x1-x0)*k*.94,y0+(y1-y0)*k*.94,26-k*5)}}
  for(let i=0;i<60;i++)blob(rand(185,330),rand(270,420),rand(18,34));blob(150,330,34);g.restore();
  // a red wrist cutout so the print reads as a hand
  g.fillStyle='#e3161c';g.beginPath();g.ellipse(200,355,22,16,-.4,0,PI*2);g.fill();
  // YVL
  g.save();g.font='900 92px Georgia,"Times New Roman",serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=12;g.strokeStyle='#0b0b0b';g.strokeText('YVL',262,468);g.fillStyle='#e3161c';g.fillText('YVL',262,468);
  g.lineWidth=3;g.strokeStyle='#000';g.strokeText('YVL',262,468);g.restore()}
 // "Red": dripping red script in a polished silver rim
 function drawRed(g,w,h){const font='italic 900 210px "Brush Script MT","Segoe Script","Lucida Handwriting",cursive';const drips=[[118,300,70],[150,292,40],[196,300,86],[238,296,52],[262,300,72],[300,296,40],[330,300,66],[372,292,30]];
  const pass=(lw,col)=>{g.save();g.lineCap='round';g.lineJoin='round';g.strokeStyle=col;g.fillStyle=col;g.font=font;g.textBaseline='alphabetic';g.lineWidth=lw;g.strokeText('Red',70,270);
   g.lineWidth=14+lw;g.beginPath();g.moveTo(300,218);g.quadraticCurveTo(420,200,500,214);g.stroke();
   g.lineWidth=10+lw;for(const [x,y,l] of drips){g.beginPath();g.moveTo(x,y-34);g.lineTo(x,y+l-12);g.stroke();g.beginPath();g.arc(x,y+l-10,(13+lw)/2,0,PI*2);g.fill()}g.restore()};
  // chrome rim (dark edge then a light line), then the red enamel
  pass(34,'#2b2c30');const cg=g.createLinearGradient(0,120,0,380);cg.addColorStop(0,'#f4f5f7');cg.addColorStop(.5,'#8a8d94');cg.addColorStop(1,'#d9dbe0');pass(24,cg);
  g.save();g.font=font;g.textBaseline='alphabetic';const rg=g.createLinearGradient(0,140,0,380);rg.addColorStop(0,'#ff3b3b');rg.addColorStop(1,'#b80d14');g.fillStyle=rg;g.strokeStyle=rg;g.lineCap='round';g.lineJoin='round';g.lineWidth=10;g.fillText('Red',70,270);g.strokeText('Red',70,270);
  g.lineWidth=14;g.beginPath();g.moveTo(300,218);g.quadraticCurveTo(420,200,500,214);g.stroke();g.lineWidth=10;for(const [x,y,l] of drips){g.beginPath();g.moveTo(x,y-34);g.lineTo(x,y+l-12);g.stroke();g.beginPath();g.arc(x,y+l-10,6.5,0,PI*2);g.fill()}
  // enamel shine
  g.globalCompositeOperation='source-atop';const sh=g.createLinearGradient(0,150,0,260);sh.addColorStop(0,'rgba(255,255,255,.35)');sh.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sh;g.fillRect(0,150,w,110);g.restore()}
 // OPIUM: a white enamel asterisk with a polished black rim and OPIUM across it
 function drawOpium(g,w,h){const cx=w/2,cy=h/2+10,arms=[-PI/2,0,PI,PI*.68,PI*.32];
  const star=(lw,col)=>{g.save();g.strokeStyle=col;g.lineCap='butt';g.lineJoin='miter';g.lineWidth=lw;for(const a of arms){g.beginPath();g.moveTo(cx,cy);g.lineTo(cx+cos(a)*190,cy+sin(a)*190);g.stroke()}g.restore()};
  star(108,'#111214');const cg=g.createLinearGradient(0,0,w,h);cg.addColorStop(0,'#9a9ca2');cg.addColorStop(.5,'#2a2b2f');cg.addColorStop(1,'#a8aab0');star(100,cg);star(84,'#f6f6f4');
  g.save();g.font='900 118px "Arial Black","Segoe UI Black",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
  g.lineWidth=22;g.strokeStyle='#f6f6f4';g.strokeText('OPIUM',cx,cy+6);g.lineWidth=9;g.strokeStyle='#5c5e64';g.strokeText('OPIUM',cx,cy+6);g.fillStyle='#0c0c0e';g.fillText('OPIUM',cx,cy+6);g.restore()}
 const PINS=[{draw:drawHand,w:512,h:560,size:4.6},{draw:drawRed,w:560,h:420,size:5.2},{draw:drawOpium,w:560,h:520,size:4.9}];
 let ART=null;
 // drawn at twice the size so the pins stay sharp up close
 function art(){return ART||=PINS.map(p=>{const c=canvasEl(p.w*2,p.h*2,g=>{g.scale(2,2);p.draw(g,p.w,p.h)});
   // silhouette (white where the art is) for the metal edge layers
   const s=canvasEl(p.w*2,p.h*2,(g,w,h)=>{g.drawImage(c,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,w,h)});
   const front=texOf(c);front.generateMipmaps=true;return {front,sil:texOf(s,false),aspect:p.w/p.h,size:p.size}})}
 // a pin: front and back art planes with a stack of silhouette layers between them, so it has a real metal edge
 const LAYERS=14,DEPTH=.28;
 // a small reflection world for the pins (dark with red and white light strips) so the chrome and enamel shine
 let ENV=null;
 function env(){if(ENV)return ENV;const t=texOf(canvasEl(512,256,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2a0004');gr.addColorStop(.45,'#ff3a2a');gr.addColorStop(.52,'#ffffff');gr.addColorStop(.6,'#3a0006');gr.addColorStop(1,'#050000');g.fillStyle=gr;g.fillRect(0,0,w,h);
   g.fillStyle='rgba(255,255,255,.95)';for(const x of [40,170,300,430])g.fillRect(x,30,34,70);g.fillStyle='rgba(255,40,30,.9)';for(const x of [100,240,370])g.fillRect(x,150,60,26)}));
  t.mapping=THREE.EquirectangularReflectionMapping;try{const pm=new THREE.PMREMGenerator(renderer);ENV=pm.fromEquirectangular(t).texture;pm.dispose();t.dispose()}catch{ENV=t}return ENV}
 function makePin(i){const A=art()[i],g=new THREE.Group(),w=A.size*A.aspect,h=A.size,geo=new THREE.PlaneGeometry(w,h),E=env();
  // glossy enamel face with a clear coat, chrome edge stacked from silhouette layers
  const face=new THREE.MeshPhysicalMaterial({map:A.front,emissiveMap:A.front,emissive:0xffffff,emissiveIntensity:.42,roughness:.26,metalness:.12,clearcoat:1,clearcoatRoughness:.06,envMap:E,envMapIntensity:1.3,alphaTest:.5,side:THREE.FrontSide,fog:false});
  const f=new THREE.Mesh(geo,face);f.position.z=DEPTH/2;g.add(f);const b=new THREE.Mesh(geo,face);b.rotation.y=PI;b.position.z=-DEPTH/2;g.add(b);
  const edge=new THREE.MeshStandardMaterial({color:i===2?0x34353b:0xdcdde2,alphaMap:A.sil,alphaTest:.5,roughness:.14,metalness:1,envMap:E,envMapIntensity:1.6,side:THREE.DoubleSide,fog:false});
  const im=new THREE.InstancedMesh(geo,edge,LAYERS);const m=new THREE.Matrix4();for(let k=0;k<LAYERS;k++){const s=1+.012*Math.sin(k/(LAYERS-1)*PI);m.makeScale(s,s,1).setPosition(0,0,-DEPTH/2+DEPTH*(k+.5)/LAYERS);im.setMatrixAt(k,m)}g.add(im);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:RED,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glow.scale.set(w*2.1,h*2.1,1);glow.renderOrder=-1;g.add(glow);
  // a spinning red halo ring behind each pin
  const R0=Math.max(w,h)*.62,halo=new THREE.Mesh(new THREE.TorusGeometry(R0,.05,8,96),new THREE.MeshBasicMaterial({color:0xff2a2a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));halo.position.z=-.3;g.add(halo);
  const halo2=new THREE.Mesh(new THREE.TorusGeometry(R0*1.12,.02,6,96),halo.material.clone());halo2.position.z=-.35;g.add(halo2);
  g.userData={glow,halo,halo2,mats:[face,edge],geo,w,h};return g}
 // compile the pin shaders ahead of time (a new shader the first time the pins show would freeze a frame)
 let warmed=false;function warmPins(){if(warmed)return;warmed=true;try{const g=makePin(0);g.position.set(0,-900,0);g.traverse(o=>o.frustumCulled=false);const c=new THREE.PerspectiveCamera();(renderer.compileAsync?renderer.compileAsync(g,c,scene):Promise.resolve(renderer.compile(g,c,scene))).catch(()=>{})}catch{}}

 // ---------- red sky, spiral and an equalizer bar ----------
 let SKY=null,SPIRAL=null;
 const redSky=()=>SKY||=texOf(canvasEl(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#140000');gr.addColorStop(.35,'#3a0004');gr.addColorStop(.48,'#9a0a0a');gr.addColorStop(.51,'#ff3a2a');gr.addColorStop(.54,'#2a0000');gr.addColorStop(1,'#050000');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<650;i++){const y=Math.pow(Math.random(),1.3)*h*.46;g.fillStyle=`rgba(255,${(rand(40,140))|0},${(rand(30,90))|0},${rand(.25,.9)*(1-y/(h*.5))})`;g.beginPath();g.arc(rand(0,w),y,Math.random()<.06?rand(1.2,2.2):rand(.4,1),0,PI*2);g.fill()}}));
 const spiral=()=>SPIRAL||=texOf(canvasEl(512,512,(g,w)=>{const c=w/2;const bg=g.createRadialGradient(c,c,30,c,c,256);bg.addColorStop(0,'rgba(255,255,255,0)');bg.addColorStop(.25,'rgba(255,255,255,.35)');bg.addColorStop(.7,'rgba(255,255,255,.16)');bg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=bg;g.fillRect(0,0,w,w);
  g.lineCap='round';g.shadowColor='#fff';g.shadowBlur=22;for(let k=0;k<6;k++)for(let s=0;s<3;s++){g.beginPath();for(let r=34;r<250;r+=3){const a=k/6*PI*2+r*.021+s*.09,x=c+cos(a)*r,y=c+sin(a)*r;r===34?g.moveTo(x,y):g.lineTo(x,y)}g.strokeStyle=`rgba(255,255,255,${[.85,.4,.2][s]})`;g.lineWidth=[9,18,30][s];g.stroke()}}),false);
 // paint the big textures while the game is idle so the effect doesn't hitch when it starts
 // the giant skull that rises in the sky at the start
 let SKULL=null;
 const skullTex=()=>SKULL||=texOf(canvasEl(512,560,(g,w,h)=>{const cx=w/2;g.save();g.shadowColor='#ff1a1a';g.shadowBlur=40;
  const bone=g.createRadialGradient(cx,200,30,cx,240,260);bone.addColorStop(0,'#ffd9d2');bone.addColorStop(.55,'#ff3a2a');bone.addColorStop(1,'#5a0000');g.fillStyle=bone;
  // cranium, cheekbones and jaw
  g.beginPath();g.ellipse(cx,210,190,185,0,PI*.92,PI*2.08);g.bezierCurveTo(cx+190,300,cx+150,350,cx+120,370);g.lineTo(cx+110,430);g.lineTo(cx-110,430);g.lineTo(cx-120,370);g.bezierCurveTo(cx-150,350,cx-190,300,cx-185,250);g.closePath();g.fill();
  g.beginPath();g.roundRect(cx-112,410,224,96,30);g.fill();g.restore();
  // eye sockets, nose, teeth, cracks
  g.fillStyle='#090000';for(const s of [-1,1]){g.beginPath();g.ellipse(cx+s*78,250,58,64,s*.25,0,PI*2);g.fill()}
  g.beginPath();g.moveTo(cx,300);g.lineTo(cx-22,350);g.lineTo(cx+22,350);g.closePath();g.fill();
  g.fillRect(cx-104,432,208,8);for(let i=-4;i<=4;i++)g.fillRect(cx+i*24-2,412,4,92);
  g.strokeStyle='#3a0000';g.lineWidth=4;g.beginPath();g.moveTo(cx+40,40);g.lineTo(cx+60,90);g.lineTo(cx+44,130);g.lineTo(cx+70,170);g.stroke();g.beginPath();g.moveTo(cx-120,90);g.lineTo(cx-96,130);g.lineTo(cx-120,160);g.stroke()}));
 let CRACK=null;
 const crackTex=()=>CRACK||=texOf(canvasEl(512,512,(g,w)=>{const c=w/2;g.strokeStyle='#fff';g.shadowColor='#ff2a2a';g.shadowBlur=12;g.lineCap='round';
  const br=(x,y,a,len,lw)=>{if(len<14||lw<.6)return;g.lineWidth=lw;g.beginPath();g.moveTo(x,y);let px=x,py=y;const n=4+(Math.random()*4|0);for(let i=0;i<n;i++){a+=rand(-.5,.5);px+=cos(a)*len/n;py+=sin(a)*len/n;g.lineTo(px,py)}g.stroke();if(Math.random()<.7)br(px,py,a+rand(-.9,.9),len*.62,lw*.7);br(px,py,a+rand(-.3,.3),len*.7,lw*.75)};
  for(let i=0;i<12;i++)br(c,c,i/12*PI*2+rand(-.2,.2),rand(120,200),rand(4,7));const gr=g.createRadialGradient(c,c,0,c,c,80);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)}),false);
 try{(self.requestIdleCallback||(f=>setTimeout(f,400)))(()=>{try{art();redSky();spiral();skullTex();crackTex();env();warmPins()}catch{}},{timeout:8000})}catch{}

 const glowMat=(col,o=0,side=THREE.FrontSide)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side});

 function skeleton(court){sfx?.initAudio?.();const p=sfx?.playFile?sfx.playFile(SKELETON_SONG,{maxDur:END+.2,from:FROM}):null;
  if(p?.then)p.then(s=>run(court,s),()=>run(court,null));else run(court,null)}

 function run(court,song){
  const G=court.group,W=(x,y,z)=>G.localToWorld(V(x,y,z)),rim=rimOf(court),ctr=W(RIM_X-6.5,0,0),mid=W(0,0,0);
  const objs=[],keep=o=>{scene.add(o);objs.push(o);return o};
  // red sky
  const sky=keep(new THREE.Mesh(new THREE.SphereGeometry(374,48,24),new THREE.MeshBasicMaterial({map:redSky(),transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false})));sky.frustumCulled=false;sky.renderOrder=-4;
  // equalizer: red bars all round the outside of the court (one draw call), driven by the song
  const HL=COURT_L/2+1.4,HW=COURT_W/2+1.4,per=2*(HL*2+HW*2),NB=96,bars=[];
  for(let i=0;i<NB;i++){let d=i/NB*per,x,z,ry;if(d<HL*2){x=-HL+d;z=-HW;ry=0}else if((d-=HL*2)<HW*2){x=HL;z=-HW+d;ry=PI/2}else if((d-=HW*2)<HL*2){x=HL-d;z=HW;ry=0}else{d-=HL*2;x=-HL;z=HW-d;ry=PI/2}bars.push({x,z,ry,h:.05,band:(i*7)%48})}
  const barGeo=new THREE.BoxGeometry(.32,1,.32);barGeo.translate(0,.5,0);const barMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false,toneMapped:false,fog:false});
  const eq=new THREE.InstancedMesh(barGeo,barMat,NB);eq.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(NB*3),3);eq.frustumCulled=false;G.add(eq);objs.push(eq);
  // a glowing red line round the court under the bars
  const edgeGlow=new THREE.Group(),edgeM=glowMat(RED,0,THREE.DoubleSide);for(const [x,z,w,d] of [[0,-HW,HL*2,.22],[0,HW,HL*2,.22],[-HL,0,.22,HW*2],[HL,0,.22,HW*2]]){const s=new THREE.Mesh(new THREE.PlaneGeometry(w,d),edgeM);s.rotation.x=-PI/2;s.position.set(x,.05,z);edgeGlow.add(s)}edgeGlow.material=edgeM;G.add(edgeGlow);objs.push(edgeGlow);
  const freq=song?.an?new Uint8Array(song.an.frequencyBinCount):null;
  // a giant red skull rises in the sky behind the hoop and thumps to the song
  const skAt=W(RIM_X+16,15,0),SKH=24,skull=keep(new THREE.Sprite(new THREE.SpriteMaterial({map:skullTex(),transparent:true,opacity:0,depthWrite:false,fog:false,toneMapped:false})));skull.position.copy(skAt);skull.renderOrder=-3;
  const skGlow=keep(new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:RED,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));skGlow.position.copy(skAt);skGlow.scale.set(SKH*2.6,SKH*2.6,1);skGlow.renderOrder=-3;
  let skO=0,skGone=false,pulse=0,evI=0,arcT=0,sEvT=0;
  // an expanding see-through red dome (shockwave)
  function dome(at,{r0=1,r1=30,dur=.9,col=RED,o=.55}={}){const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),glowMat(col,o,THREE.DoubleSide));m.position.copy(at);scene.add(m);
   add(dur,k=>{m.scale.setScalar(r0+(r1-r0)*ease(k));m.material.opacity=o*(1-k)*(1-k)},()=>remove(m))}
  // a lightning arc between two points (star sparks along a jagged line)
  function arc(a,b,col='#ff3030'){const n=26,d=b.clone().sub(a),off=[];let o=V();for(let i=0;i<=n;i++){o=o.clone().add(V(rand(-.5,.5),rand(-.5,.5),rand(-.5,.5)));off.push(o)}
   particles({count:n,life:.22,size:.42,gravity:0,tex:tex.star,make:(j,p,v,c)=>{const k=j/n;p.copy(a).addScaledVector(d,k).addScaledVector(off[j],sin(k*PI)*1.6);v.set(0,0,0);c.set(j%4?col:'#ffffff')}})}
  // a crack scorched into the floor under the hoop
  function crater(at){const m=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({map:crackTex(),color:0xff3a2a,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));m.rotation.x=-PI/2;m.rotation.z=rand(0,PI*2);m.position.set(at.x,.09,at.z);scene.add(m);
   add(2.2,k=>{m.material.opacity=k<.15?1:(1-(k-.15)/.85);m.scale.setScalar(.6+.4*ease(Math.min(1,k*5)))},()=>remove(m))}
  const corners=[[-HL,-HW],[HL,-HW],[HL,HW],[-HL,HW]].map(([x,z])=>W(x,0,z));
  // floor vortex for the spin
  const flat=(geo,mat)=>{const m=keep(new THREE.Mesh(geo,mat));m.rotation.x=-PI/2;return m};
  const vMat=(col)=>new THREE.MeshBasicMaterial({map:spiral(),color:col,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
  const vortex=flat(new THREE.CircleGeometry(15,64),vMat(RED)),vortex2=flat(new THREE.CircleGeometry(8,64),vMat(HOT));vortex.position.set(ctr.x,.07,ctr.z);vortex2.position.set(ctr.x,.08,ctr.z);
  // the floor under the vortex goes dark red so the spiral reads red, not pink on the blue court
  const dim=flat(new THREE.CircleGeometry(16,64),new THREE.MeshBasicMaterial({color:0x1a0000,transparent:true,opacity:0,depthWrite:false,toneMapped:false,fog:false}));dim.position.set(ctr.x,.06,ctr.z);
  const pills=[0,1,2,3,4,5].map(i=>{const m=keep(new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,40,6,1,true),glowMat(HOT,0)));m.userData.a=i/6*PI*2;m.userData.d=rand(6,10);return m});
  const gyro=[0,1,2].map(i=>{const m=keep(new THREE.Mesh(new THREE.TorusGeometry(i===1?5.2:4.4,i===1?.03:.06,8,140),glowMat(i===1?0xffffff:RED,0)));m.position.set(ctr.x,4,ctr.z);m.rotation.set(rand(0,PI),rand(0,PI),0);m.userData.sp=(i%2?-1:1)*rand(1.4,2.4);return m});
  // the three pins
  const pins=[0,1,2].map(i=>{const g=keep(makePin(i));g.visible=false;g.userData.a=i/3*PI*2;g.userData.dive=-1;return g});
  const trailCol=['#ff2a2a','#ff7a5a','#ffffff'];
  function slash(at,{R=4,n=1,dur=.55,col=HOT,w=.14}={}){for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(R*rand(.7,1.2),w,8,80,PI*rand(.9,1.3)),glowMat(col,.95));m.position.copy(at);m.rotation.set(rand(-1.2,1.2),rand(0,PI*2),rand(-1.2,1.2));scene.add(m);const sp=rand(5,9)*(Math.random()<.5?-1:1),r0=m.rotation.z;
   add(dur,k=>{m.rotation.z=r0+sp*k*.6;m.scale.setScalar(.5+ease(k)*.8);m.material.opacity=.95*(1-k*k)},()=>remove(m))}}
  // red stars crashing down round the court
  function star(){const a=rand(0,PI*2),d=rand(4,15),to=V(ctr.x+cos(a)*d,.15,ctr.z+sin(a)*d),from=to.clone().add(V(rand(-12,12),rand(24,34),rand(-10,10))),dd=to.clone().sub(from),n=46;
   particles({count:n,life:.42,size:.55,gravity:0,tex:tex.star,make:(j,p,v,c)=>{const k=j/n;p.copy(from).addScaledVector(dd,k);c.set(j%5?'#ff2020':'#ffd0c8');return {delay:k*.4}}});
   setTimeout(()=>{burst(to,['#ff2020','#ff8060','#ffffff'],{n:60,sp:[3,7],size:.2,up:3,t:tex.star});ring(to,'#ff2a2a',{max:3.5,dur:.55});S('boom',.18)},410)}
  const pinPos=V(),tmp=V();let sky0=0,next=0,starT=0,spin=0,spinOn=0,impact=false,spawned=false,dived=0,vSpin=0,ended=false;
  const clock=()=>song?.pos?.()??null;let tt=0;
  const evs=[[0,'open'],[T.spawn,'spawn'],[T.spin,'spin'],...T.dive.map((t,i)=>[t,'dive',i]),[12.3,'finale'],[T.end-.6,'fade']];
  function hit([,k,i]){
   // the opening slam: everything goes red at once
   if(k==='open'){sky0=1;impactFrame();flash('#ff1a1a',.95,.7);shake(1.1);S('boom',1.2);dome(V(mid.x,0,mid.z),{r1:36,dur:1.1,o:.6});dome(V(mid.x,0,mid.z),{r1:18,dur:.7,col:0xffffff,o:.35});
    for(const b of bars)b.h=6;pulse=1;
    for(let j=0;j<3;j++)ring(V(mid.x,.06,mid.z),j===1?'#ffffff':'#ff2020',{max:14+j*9,dur:.8+j*.25,w:.12,delay:j*.12});
    burst(V(mid.x,1.5,mid.z),['#ff2020','#ffffff','#ff7060','#8a0000'],{n:320,sp:[6,20],t:tex.star,size:.32,life:1.4,up:9,g:-5});
    for(const c of corners){pillar(c,'#ff2a2a',{h:40,r:1.1,dur:1.6,o:.85});burst(V(c.x,1,c.z),['#ff2020','#ffffff'],{n:70,sp:[3,9],t:tex.star,size:.25,up:6})}
    for(let j=0;j<8;j++){const c=corners[j%4],b=W(rand(-HL,HL),0,rand(-HW,HW)),at=j<4?c:b;setTimeout(()=>{try{bolt?.(at,{color:RED,height:38,quiet:j>1})}catch{}},j*90)}
    L(V(mid.x,6,mid.z),'#ff1a1a',260,60,1.2)}
   if(k==='finale'){flash('#ff2020',.9,.6);shake(1);S('boom',1.2);impactFrame();dome(V(ctr.x,0,ctr.z),{r1:48,dur:1.3,o:.6});
    for(let j=0;j<6;j++)setTimeout(()=>{const at=V(ctr.x+rand(-14,14),rand(10,18),ctr.z+rand(-10,10));burst(at,['#ff2020','#ffffff','#ff8060'],{n:140,sp:[5,13],t:tex.star,size:.3,life:1.4,g:-4});ring(at,'#ff2a2a',{max:6,dur:.6,flat:false});S('boom',.35)},j*110);
    // the skull shatters
    if(!skGone){skGone=true;burst(skAt,['#ff2020','#ffd0c8','#8a0000','#ffffff'],{n:420,sp:[6,22],t:tex.star,size:.55,life:1.8,g:-8});dome(skAt,{r1:26,dur:.8,o:.5});L(skAt,'#ff2020',260,60,.8)}}
   if(k==='spawn'){spawned=true;flash('#ff2a2a',.45,.5);shake(.35);S('boom',.6);
    pins.forEach((g,j)=>{g.visible=true;const a=g.userData.a,at=V(ctr.x+cos(a)*7,0,ctr.z+sin(a)*7);pillar(at,'#ff2a2a',{h:22,r:.9,dur:1.4,o:.8});ring(V(at.x,.06,at.z),'#ff3a2a',{max:6,dur:.8,w:.1});burst(V(at.x,2,at.z),['#ff2020','#ffffff','#ff7060'],{n:120,sp:[3,10],t:tex.star,size:.24,life:1,up:4});L(V(at.x,2,at.z),'#ff2020',120,20,.7)})}
   if(k==='spin'){spinOn=1;flash('#ffffff',.9,.45);shake(.8);S('boom',1);impactFrame();pillar(V(ctr.x,0,ctr.z),'#ff2020',{h:60,r:2.5,dur:3,o:.75});dome(V(ctr.x,0,ctr.z),{r1:22,dur:.8});for(const b of bars)b.h=6;pulse=1;
    for(const g of pins)slash(g.position,{R:3,n:3,dur:.6});ring(V(ctr.x,.06,ctr.z),'#ffffff',{max:16,dur:.7,w:.06});ring(V(ctr.x,.06,ctr.z),'#ff2020',{max:24,dur:1.3,w:.1,delay:.05});
    for(let j=0;j<6;j++){const b=rand(0,PI*2),d=rand(4,12);setTimeout(()=>{try{bolt?.(V(ctr.x+cos(b)*d,0,ctr.z+sin(b)*d),{color:RED,height:36,quiet:j>0})}catch{}},j*70)}}
   if(k==='dive'){const g=pins[i];g.userData.dive=tt;g.userData.from=g.position.clone()}
   if(k==='fade')ended=true}
  function smash(g){const at=rim.clone();g.visible=false;flash('#ff3a2a',.7,.4);shake(.9);S('boom',1.1);crater(at);dome(at,{r1:12,dur:.7,o:.6});pulse=1;
   burst(V(at.x,.4,at.z),['#5a0000','#ff2020','#ffd0c8'],{n:90,sp:[4,10],size:.4,life:1.6,up:9,g:-14});
   burst(at,['#ffffff','#ff2020','#ff8060'],{n:220,sp:[5,16],t:tex.star,size:.3,life:1.1,g:-6});ring(V(at.x,.06,at.z),'#ff2020',{max:14,dur:.9,w:.1});ring(at,'#ffffff',{max:5,dur:.5,w:.08,flat:false});
   slash(at,{R:3,n:4,dur:.55});pillar(V(at.x,0,at.z),'#ff2a2a',{h:30,r:1.3,dur:1,o:.7});try{bolt?.(V(at.x,0,at.z),{color:RED,height:34})}catch{}L(at,'#ff2020',220,30,.6)}
  function impactFrame(){const d=document.createElement('div');d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;background:#ff0000;mix-blend-mode:multiply;opacity:.85';document.body.appendChild(d);setTimeout(()=>{d.style.background='#fff';d.style.mixBlendMode='difference'},70);setTimeout(()=>d.remove(),170)}
  const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=V(),ps=V(),up=V(0,1,0),col=new THREE.Color();
  add(END+.4,(k,t,dt)=>{const ct=clock();tt=ct!=null?ct:t;
   while(next<evs.length&&tt>=evs[next][0])hit(evs[next++]);
   // sky + bars in, out at the end
   const target=ended?0:1;sky0+=(target-sky0)*Math.min(1,dt*(ended?5:3));sky.material.opacity=sky0*.95;edgeGlow.material.opacity=sky0*(.55+.25*sin(tt*6));barMat.opacity=sky0;
   if(freq)song.an.getByteFrequencyData(freq);
   // song hits: everything thumps (fallback: a beat every half second)
   const sev=song?.events;if(sev){while(evI<sev.length&&tt>=sev[evI].t){const e=sev[evI++];if(ended)continue;pulse=Math.max(pulse,e.k==='big'?1:.6);
     if(e.k==='big'){const at=W(rand(-HL*.8,HL*.8),0,rand(-HW*.8,HW*.8));ring(V(at.x,.06,at.z),'#ff2020',{max:7,dur:.6,w:.1});if(tt<T.spawn||Math.random()<.4)try{bolt?.(at,{color:RED,height:32,quiet:true})}catch{}}}}
   else if(!ended&&(sEvT-=dt)<0){sEvT=.5;pulse=.7}
   pulse=Math.max(0,pulse-dt*3.2);
   // skull: rises at the start, steps back while the pins show, comes back for the spin, shatters at the finale
   const skT=skGone||ended?0:tt<T.spawn?Math.min(1,tt/.6):tt<T.spin?.28:.6;skO+=(skT-skO)*Math.min(1,dt*(skGone?14:4));
   const rise2=ease(Math.min(1,tt/1.1)),sS=SKH*(.75+.25*rise2)*(1+.07*pulse);skull.scale.set(sS*512/560,sS,1);skull.position.set(skAt.x,skAt.y-8*(1-rise2)+sin(tt*1.6)*.6,skAt.z);
   skull.material.opacity=skO;skull.material.rotation=sin(tt*1.3)*.06;skGlow.material.opacity=skO*(.45+.5*pulse);skGlow.position.copy(skull.position);
   for(let i=0;i<NB;i++){const b=bars[i],v=freq?freq[2+b.band]/255:(.35+.3*sin(tt*7+i*.7)*sin(tt*3.1+i*.3));b.h+=(Math.max(.08,v*v*4.2+pulse*1.6)-b.h)*Math.min(1,dt*18);
    ps.set(b.x,0,b.z);q.setFromAxisAngle(up,b.ry);sc.set(1,b.h*sky0+.01,1);m4.compose(ps,q,sc);eq.setMatrixAt(i,m4);{const e=Math.min(1,b.h/3.5);col.setRGB(.6+.4*e,.01+.07*e*e,.01+.04*e*e)}eq.setColorAt(i,col)}
   eq.instanceMatrix.needsUpdate=true;eq.instanceColor.needsUpdate=true;
   // crashing stars, faster as it builds
   if(!ended&&tt>.3&&(starT-=dt)<0){star();starT=tt<T.spawn?rand(.14,.26):tt<T.spin?rand(.22,.38):rand(.12,.22)}
   // vortex
   vSpin+=dt*(1.4+spinOn*2.6);const vo=spinOn&&!ended?Math.min(1,(tt-T.spin)/.35):Math.max(0,vortex.material.opacity-dt*2);vortex.material.opacity=vo*.85;dim.material.opacity=vo*.8;vortex2.material.opacity=vo*.7;vortex.rotation.z=-vSpin;vortex2.rotation.z=vSpin*1.6;
   for(const p of pills){const a=p.userData.a+vSpin*.35;p.position.set(ctr.x+cos(a)*p.userData.d,20,ctr.z+sin(a)*p.userData.d);p.material.opacity=vo*(.45+.45*Math.abs(sin(tt*23+a*5)))}
   for(const g of gyro){g.rotateOnAxis(up,dt*g.userData.sp);g.rotation.x+=dt*g.userData.sp*.5;g.material.opacity=vo*.75}
   // pins: rise, circle the court (faster after the spin), then dive into the hoop
   if(spawned){spin+=dt*(spinOn?2.6:1.1);
    // red lightning jumps between the pins
    if(!ended&&tt>T.spawn+.6&&(arcT-=dt)<0){arcT=spinOn?.25:.45;const j=(Math.random()*3)|0,a=pins[j],b=pins[(j+1)%3];if(a.visible&&b.visible&&a.userData.dive<0&&b.userData.dive<0)arc(a.position,b.position)}
    pins.forEach((g,j)=>{const u=g.userData;if(!g.visible)return;const rise=ease(Math.min(1,(tt-T.spawn)/.9)),bob=sin(tt*2.6+j*2)*.35;
     u.halo.rotation.z+=dt*3.2;u.halo2.rotation.z-=dt*2;u.halo.material.opacity=(u.dive<0?(.55+.3*sin(tt*6+j))*rise:.95)*(1+.5*pulse);u.halo2.material.opacity=u.halo.material.opacity*.6;
     if(u.dive<0){const a=u.a+spin,R=8.5+sin(tt*1.3+j)*.8*spinOn;g.position.set(ctr.x+cos(a)*R,.6+rise*(5.5+j*.5)+bob,ctr.z+sin(a)*R);
      tmp.set(ctr.x,g.position.y,ctr.z);g.lookAt(tmp);g.rotateY(PI+sin(tt*1.7+j)*.4+(spinOn?tt*4:0));g.rotateZ(sin(tt*2+j)*.18);g.scale.setScalar(Math.max(.01,rise)*(1+.06*sin(tt*9)));
      u.glow.material.opacity=(.45+.25*sin(tt*5+j))*rise;
      if(Math.random()<dt*(spinOn?40:18))particles({count:3,life:.6,size:.22,gravity:-1,tex:tex.star,make:(n,p,v,c)=>{p.copy(g.position).add(V(rand(-.6,.6),rand(-.6,.6),rand(-.6,.6)));v.set(rand(-.5,.5),rand(-.5,.5),rand(-.5,.5));c.set(trailCol[n%3])}})}
     else{const k=Math.min(1,(tt-u.dive)/.42),e=k*k;pinPos.copy(u.from).lerp(rim,e);pinPos.y+=sin(k*PI)*2.5*(1-k);g.position.copy(pinPos);g.rotateY(dt*22);g.rotateX(dt*9);g.scale.setScalar(1-.45*e);u.glow.material.opacity=.9;
      particles({count:4,life:.45,size:.3,gravity:0,tex:tex.star,make:(n,p,v,c)=>{p.copy(g.position);v.set(rand(-1,1),rand(-1,1),rand(-1,1));c.set(n%2?'#ffffff':'#ff2020')}});
      if(k>=1){dived++;smash(g)}}})}
  },()=>{for(const o of objs){o.parent?.remove(o);o.traverse?.(n=>{if(n.geometry&&n.geometry!==barGeo)n.geometry.dispose?.();for(const m of [].concat(n.material||[]))m?.dispose?.()})}barGeo.dispose();song?.stop?.()});
 }
 const COURT_L=28.65,COURT_W=15.24;
 return {makers:{owner_skeleton:skeleton},warm:()=>{try{art();redSky();spiral();skullTex();crackTex();env();warmPins()}catch{}}}}
