// Nova Park: an outdoor park with a real sky (sun + moving clouds), grass, a plaza, trees, lamps and five
// fenced courts (1v1, 2v2, 3v3 half courts; 4v4, 5v5 full courts). Each court is its own group whose local
// coordinates match the game engine (midcourt line at x=0, the hoop you attack at +X), so matches run inside it.
import * as THREE from '/vendor/three/three.module.min.js';
import {COURT,RIM_X,hoop} from './arena.mjs?v=5';
import {createNature,groundTex,upgradeGround} from './nature.mjs?v=22';
import {buildDecor} from './decor.mjs?v=12';
import {buildXmas,createSnowfall,snowify} from './xmas.mjs?v=11';
import {tier,tierScale} from './perf.mjs?v=16';
// the whole park is laid out this much wider than it first was (more room between everything)
export const SPREAD=1.35;
let NAT=null;

const HALF_L=COURT.L/2,W=COURT.W;
export const COURT_DEFS=[
 // Center Court (north): the two full courts side by side, entrances facing the square
 {id:'4v4',size:4,full:true,pos:[-20,40],rot:0,paint:'#2b2f8f',key:'#ff7a2f'},
 {id:'5v5',size:5,full:true,pos:[20,40],rot:0,paint:'#6d4cff',key:'#1f9e69'},
 // Street Row (east): three half courts in a row, entrances facing west
 {id:'1v1',size:1,full:false,pos:[54,-18],rot:Math.PI/2,paint:'#2459c9',key:'#ff7a2f'},
 {id:'2v2',size:2,full:false,pos:[54,8],rot:Math.PI/2,paint:'#1d8a5b',key:'#6d4cff'},
 {id:'3v3',size:3,full:false,pos:[54,34],rot:Math.PI/2,paint:'#b8323f',key:'#1d2a6b'},
 // South Courts: entrances facing north
 {id:'1v1-2',label:'1v1',size:1,full:false,pos:[-10,-40],rot:Math.PI,paint:'#2f6fe0',key:'#f2f2f2'},
 {id:'3v3-2',label:'3v3',size:3,full:false,pos:[26,-40],rot:Math.PI,paint:'#c44536',key:'#22262e'}];

// ---------- sky: gradient + sun + soft drifting clouds (one shader on a big dome) ----------
function sky(sunDir){
 const mat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sun:{value:sunDir},time:{value:0},uZen:{value:new THREE.Vector3(.16,.38,.78)},uHor:{value:new THREE.Vector3(.98,.78,.6)},uGrd:{value:new THREE.Vector3(.32,.3,.28)},uSun:{value:1},uCloud:{value:0},uCloudCol:{value:new THREE.Vector3(1,.93,.86)},uFlash:{value:0}},
  vertexShader:'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
  fragmentShader:`varying vec3 vDir;uniform vec3 sun;uniform float time;uniform vec3 uZen,uHor,uGrd,uCloudCol;uniform float uSun,uCloud,uFlash;
   float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
   float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
   void main(){vec3 d=normalize(vDir);float y=d.y;
    vec3 zen=uZen,hor=uHor,grd=uGrd;
    vec3 col=y>0.?mix(hor,zen,pow(clamp(y,0.,1.),.55)):mix(hor,grd,clamp(-y*4.,0.,1.));
    float s=max(dot(d,normalize(sun)),0.);col+=(vec3(1.,.75,.45)*pow(s,6.)*.35+vec3(1.,.9,.7)*pow(s,900.)*4.)*uSun;
    if(y>0.){vec2 uv=d.xz/(y+.12)*1.4+vec2(time*.012,time*.004);float c=fbm(uv);c=smoothstep(.52-uCloud*.42,.8-uCloud*.25,c)*smoothstep(0.,.25,y);
     vec3 cc=mix(uCloudCol,uCloudCol*vec3(1.,.86,.7),pow(s,3.)*uSun);col=mix(col,cc,c*(.85+uCloud*.15));}col+=vec3(.75,.8,1.)*uFlash;{}
    gl_FragColor=vec4(col,1.);}`});
 const m=new THREE.Mesh(new THREE.SphereGeometry(400,32,16),mat);m.frustumCulled=false;m.renderOrder=-1;return m}

// ---------- textures ----------
function canvasTex(w,h,draw,repeat){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat)}return t}
const speckle=(g,w,h,n,cols,size=2)=>{for(let i=0;i<n;i++){g.fillStyle=cols[Math.floor(Math.random()*cols.length)];g.fillRect(Math.random()*w,Math.random()*h,size,size)}};
function grassTex(){return canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#477f37';g.fillRect(0,0,w,h);
 for(let i=0;i<70;i++){const x=Math.random()*w,y=Math.random()*h,r=40+Math.random()*130,gr=g.createRadialGradient(x,y,0,x,y,r),c=Math.random()<.5?'rgba(96,150,62,':'rgba(40,86,34,';gr.addColorStop(0,c+(.25+Math.random()*.25)+')');gr.addColorStop(1,c+'0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
 for(let i=0;i<60000;i++){const x=Math.random()*w,y=Math.random()*h,l=3+Math.random()*7,a=-Math.PI/2+(Math.random()-.5)*.9;g.strokeStyle=['#5b9746','#3c7430','#6aa852','#2f6328','#7cb65d'][i%5];g.globalAlpha=.35+Math.random()*.4;g.lineWidth=1;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 g.globalAlpha=1;for(let i=0;i<120;i++){g.fillStyle=Math.random()<.5?'rgba(240,240,210,.7)':'rgba(250,215,90,.7)';g.beginPath();g.arc(Math.random()*w,Math.random()*h,1.6,0,7);g.fill()}},[46,46])}
// walkway pavers: warm grey bricks in a running bond, worn edges, joints, a few stains (one tile = 4 m)
function paverTex(){return canvasTex(512,512,(g,w,h)=>{g.fillStyle='#6f6a62';g.fillRect(0,0,w,h);const bw=64,bh=32;
 for(let r=0;r<h/bh;r++)for(let c=-1;c<w/bw+1;c++){const x=c*bw+(r%2?bw/2:0),y=r*bh,v=150+Math.random()*34|0,warm=Math.random()<.18?14:0;g.fillStyle=`rgb(${v+warm},${v-3+warm*.4|0},${v-12})`;g.fillRect(x+2,y+2,bw-4,bh-4);
  const gr=g.createLinearGradient(0,y,0,y+bh);gr.addColorStop(0,'rgba(255,255,255,.10)');gr.addColorStop(1,'rgba(0,0,0,.12)');g.fillStyle=gr;g.fillRect(x+2,y+2,bw-4,bh-4)}
 speckle(g,w,h,26000,['rgba(255,255,255,.07)','rgba(0,0,0,.08)','rgba(80,70,60,.07)'],1.5);
 for(let i=0;i<6;i++){const x=Math.random()*w,y=Math.random()*h,r=18+Math.random()*40,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(40,36,32,.16)');gr.addColorStop(1,'rgba(40,36,32,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}})}
// court pad asphalt: dark, coarse aggregate, sealed cracks and patches (one tile = 9 m)
function asphaltTex(){return canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#34363b';g.fillRect(0,0,w,h);
 for(let i=0;i<16;i++){const x=Math.random()*w,y=Math.random()*h,r=60+Math.random()*160,gr=g.createRadialGradient(x,y,0,x,y,r),c=Math.random()<.5?'rgba(70,72,78,':'rgba(26,27,30,';gr.addColorStop(0,c+'.35)');gr.addColorStop(1,c+'0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
 speckle(g,w,h,160000,['#43454b','#2b2c30','#55575d','#3c3d42','#6a6b70'],2);
 for(let i=0;i<5;i++){const x=Math.random()*w,y=Math.random()*h;g.fillStyle='rgba(22,23,26,.55)';g.fillRect(x,y,60+Math.random()*120,40+Math.random()*90)}
 g.strokeStyle='rgba(15,15,17,.75)';g.lineWidth=2;for(let i=0;i<9;i++){let x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<9;k++){x+=(Math.random()-.5)*70;y+=(Math.random()-.5)*70;g.lineTo(x,y)}g.stroke()}})}
// the Strip: polished dark granite slabs with light veins (one tile = 6 m)
function stripTex(){return canvasTex(1024,1024,(g,w,h)=>{const cell=w/3;for(let y=0;y<3;y++)for(let x=0;x<3;x++){const v=52+Math.random()*16|0;g.fillStyle=`rgb(${v+2},${v},${v+12})`;g.fillRect(x*cell,y*cell,cell,cell)}
 g.globalAlpha=.9;for(let i=0;i<70;i++){g.strokeStyle=`rgba(${150+Math.random()*80|0},${140+Math.random()*70|0},${170+Math.random()*60|0},${.06+Math.random()*.1})`;g.lineWidth=.6+Math.random()*1.6;let x=Math.random()*w,y=Math.random()*h;g.beginPath();g.moveTo(x,y);for(let k=0;k<10;k++){x+=(Math.random()-.3)*60;y+=(Math.random()-.5)*40;g.lineTo(x,y)}g.stroke()}g.globalAlpha=1;
 speckle(g,w,h,30000,['rgba(255,255,255,.05)','rgba(0,0,0,.1)'],1.5);
 g.strokeStyle='rgba(0,0,0,.85)';g.lineWidth=3;for(let i=0;i<=3;i++){g.beginPath();g.moveTo(i*cell,0);g.lineTo(i*cell,h);g.stroke();g.beginPath();g.moveTo(0,i*cell);g.lineTo(w,i*cell);g.stroke()}
 g.strokeStyle='rgba(255,255,255,.06)';g.lineWidth=1;for(let i=0;i<=3;i++){g.beginPath();g.moveTo(i*cell+2,0);g.lineTo(i*cell+2,h);g.stroke()}})}
// Nova Square: rings of pavers around a dark medallion with the NOVA PARK seal (the whole 48 m circle)
function squareTex(){return canvasTex(2048,2048,(g,w,h)=>{const C=w/2,PX=w/48;g.fillStyle='#5e5a54';g.fillRect(0,0,w,h);
 const ringW=.9*PX;for(let r=5.6*PX,n=0;r<C;r+=ringW,n++){const band=n%7===3,count=Math.max(8,Math.round(2*Math.PI*r/(.95*PX))),off=(n%2)*.5;
  for(let k=0;k<count;k++){const a0=(k+off)/count*Math.PI*2,a1=(k+off+1)/count*Math.PI*2-.9/r,v=band?0:(150+Math.random()*30|0);g.fillStyle=band?`rgb(${150+Math.random()*20|0},${78+Math.random()*14|0},${48+Math.random()*10|0})`:`rgb(${v+6},${v},${v-10})`;
   g.beginPath();g.arc(C,C,r+ringW-3,a0,a1);g.arc(C,C,r+2,a1,a0,true);g.closePath();g.fill()}}
 speckle(g,w,h,120000,['rgba(255,255,255,.06)','rgba(0,0,0,.07)'],2);
 // medallion
 g.fillStyle='#1a1c23';g.beginPath();g.arc(C,C,5.5*PX,0,7);g.fill();g.strokeStyle='#ff7a2f';g.lineWidth=.22*PX;g.beginPath();g.arc(C,C,5.2*PX,0,7);g.stroke();g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=.06*PX;g.beginPath();g.arc(C,C,4.6*PX,0,7);g.stroke();
 g.save();g.translate(C,C);g.fillStyle='rgba(255,255,255,.85)';g.font=`900 ${.62*PX}px system-ui`;g.textAlign='center';g.textBaseline='middle';const txt='NOVA PARK  ·  STREETBALL FOR EVERYONE  ·  ';for(let i=0;i<txt.length;i++){g.save();g.rotate(i/txt.length*Math.PI*2);g.translate(0,-4.9*PX);g.fillText(txt[i],0,0);g.restore()}
 g.fillStyle='#ff7a2f';g.beginPath();for(let i=0;i<10;i++){const r=(i%2?1.2:3.4)*PX,a=i/10*Math.PI*2-Math.PI/2;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill();g.fillStyle='#1a1c23';g.beginPath();g.arc(0,0,1.25*PX,0,7);g.fill();g.restore();
 speckle(g,w,h,20000,['rgba(255,255,255,.04)','rgba(0,0,0,.08)'],2)})}
function fenceTex(){return canvasTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='rgba(205,210,215,.95)';g.lineWidth=2.2;for(let i=-w;i<w*2;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.stroke();g.beginPath();g.moveTo(i,h);g.lineTo(i+h,0);g.stroke()}},[1,1])}
// outdoor court surface: acrylic paint, white lines, painted key, NOVA PARK logo and the court name
function courtTex(def){const PX=64,pad=1.4,L=def.full?COURT.L:HALF_L,w=Math.round((L+pad*2)*PX),h=Math.round((W+pad*2)*PX),x0=def.full?-HALF_L:0;
 return {size:[L+pad*2,W+pad*2],center:def.full?0:HALF_L/2,tex:canvasTex(w,h,(g)=>{const X=m=>(m-x0+pad)*PX,Y=m=>(m+W/2+pad)*PX;
  g.fillStyle='#22262e';g.fillRect(0,0,w,h);g.fillStyle=def.paint;g.fillRect(X(x0),Y(-W/2),L*PX,W*PX);
  {const lite=new THREE.Color(def.paint).lerp(new THREE.Color(0xffffff),.13).getStyle(),cy=6.7,ang=Math.asin(cy/7.24),cx=Math.cos(ang)*7.24;g.fillStyle=lite;for(const s of def.full?[-1,1]:[1]){const base=s*HALF_L,rim=s*(HALF_L-1.575);g.beginPath();if(s>0){g.moveTo(X(base),Y(cy));g.lineTo(X(rim-cx),Y(cy));g.arc(X(rim),Y(0),7.24*PX,Math.PI-ang,Math.PI+ang);g.lineTo(X(base),Y(-cy))}else{g.moveTo(X(base),Y(-cy));g.lineTo(X(rim+cx),Y(-cy));g.arc(X(rim),Y(0),7.24*PX,-ang,ang);g.lineTo(X(base),Y(cy))}g.closePath();g.fill()}
   // the apron outside the lines: darker, with a thin accent stripe
   g.strokeStyle=def.key;g.lineWidth=.12*PX;g.strokeRect(X(x0)-.5*PX,Y(-W/2)-.5*PX,L*PX+PX,W*PX+PX)}speckle(g,w,h,60000,['rgba(255,255,255,.045)','rgba(0,0,0,.06)'],2);for(let i=0;i<40;i++){const x=X(x0)+Math.random()*L*PX,y=Y(-W/2)+Math.random()*W*PX,r=20+Math.random()*70;g.strokeStyle='rgba(0,0,0,'+(.04+Math.random()*.06)+')';g.lineWidth=2+Math.random()*4;g.beginPath();g.arc(x,y,r,Math.random()*6,Math.random()*6+1.2);g.stroke()}
  for(let i=0;i<10;i++){const x=X(x0)+Math.random()*L*PX,y=Y(-W/2)+Math.random()*W*PX,r=40+Math.random()*90,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,.07)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  g.fillStyle=def.key;for(const s of def.full?[-1,1]:[1]){const base=s*HALF_L;g.fillRect(s>0?X(base-5.8):X(base),Y(-2.44),5.8*PX,4.88*PX)}
  g.save();g.translate(X(def.full?0:HALF_L*.42),Y(0));g.rotate(-Math.PI/2);g.fillStyle='rgba(255,255,255,.2)';g.font='900 '+(1.4*PX)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('NOVA PARK',0,0);g.font='900 '+(.9*PX)+'px system-ui';g.fillText((def.label||def.id).toUpperCase(),0,1.5*PX);g.restore();
  g.strokeStyle='#fff';g.lineWidth=.06*PX;const line=p=>{g.beginPath();p.forEach(([a,b],i)=>i?g.lineTo(X(a),Y(b)):g.moveTo(X(a),Y(b)));g.stroke()};
  g.strokeRect(X(x0),Y(-W/2),L*PX,W*PX);line([[0,-W/2],[0,W/2]]);g.beginPath();g.arc(X(0),Y(0),1.8*PX,def.full?0:-Math.PI/2,def.full?7:Math.PI/2);g.stroke();
  for(const s of def.full?[-1,1]:[1]){const base=s*HALF_L,rim=s*(HALF_L-1.575);g.strokeRect(s>0?X(base-5.8):X(base),Y(-2.44),5.8*PX,4.88*PX);
   g.beginPath();g.arc(X(base-s*5.8),Y(0),1.8*PX,s>0?Math.PI/2:-Math.PI/2,s>0?Math.PI*1.5:Math.PI/2);g.stroke();
   const cy=6.7,ang=Math.asin(cy/7.24),cx=Math.cos(ang)*7.24;line([[base,-cy],[rim-s*cx,-cy]]);line([[base,cy],[rim-s*cx,cy]]);g.beginPath();if(s>0)g.arc(X(rim),Y(0),7.24*PX,Math.PI-ang,Math.PI+ang);else g.arc(X(rim),Y(0),7.24*PX,-ang,ang);g.stroke()}
  speckle(g,w,h,14000,['rgba(30,30,34,.18)','rgba(60,60,60,.12)'],2)})}}

// ---------- props ----------
const COLLIDE={circles:[],segs:[]};const FLOORS=[],LAMPS=[],LAMP_POS=[];
let BLOCK=[],PAVED=[];
function tree(scene,x,z,s=1){
 // nudge outward from the park centre until clear of courts and other big things
 const blocked=()=>BLOCK.some(([x0,x1,z0,z1])=>x>x0-1&&x<x1+1&&z>z0-1&&z<z1+1);
 for(let k=0;k<40&&blocked();k++){const d=Math.hypot(x,z)||1;x+=x/d*2.5;z+=z/d*2.5}
 if(blocked())return;
 if(PAVED.some(([x0,x1,z0,z1])=>x>x0&&x<x1&&z>z0&&z<z1))planter(scene,x,z,s);
 NAT.tree(x,z,s);COLLIDE.circles.push([x,z,.45*s])}
// round stone planter with soil and a low grass mound, for trees standing on the plaza
let PLM=null;function planter(scene,x,z,s){PLM||={stone:new THREE.MeshStandardMaterial({color:0xb9b3a8,roughness:.85}),soil:new THREE.MeshStandardMaterial({color:0x3e2c1e,roughness:1}),moss:new THREE.MeshStandardMaterial({color:0x4f8a35,roughness:.95})};
 const r=1.3*s,ring=new THREE.Mesh(new THREE.CylinderGeometry(r,r+.06,.4,28,1,true),PLM.stone);ring.position.set(x,.2,z);ring.castShadow=ring.receiveShadow=true;scene.add(ring);
 const top=new THREE.Mesh(new THREE.TorusGeometry(r,.08,6,28),PLM.stone);top.rotation.x=Math.PI/2;top.position.set(x,.4,z);scene.add(top);
 const soil=new THREE.Mesh(new THREE.CircleGeometry(r,28),PLM.soil);soil.rotation.x=-Math.PI/2;soil.position.set(x,.33,z);scene.add(soil);
 const mound=new THREE.Mesh(new THREE.SphereGeometry(r*.85,20,8,0,Math.PI*2,0,Math.PI/2),PLM.moss);mound.scale.y=.18;mound.position.set(x,.33,z);mound.receiveShadow=true;scene.add(mound);COLLIDE.circles.push([x,z,r])}
function lamp(scene,x,z){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.07,.1,5,10),new THREE.MeshStandardMaterial({color:0x2b2e36,metalness:.7,roughness:.4}));pole.position.set(x,2.5,z);pole.castShadow=true;
 const head=new THREE.Mesh(new THREE.BoxGeometry(.7,.14,.3),new THREE.MeshStandardMaterial({color:0x2b2e36,emissive:0xffe2b0,emissiveIntensity:.15}));head.position.set(x+.3,5,z);scene.add(pole,head);LAMPS.push(head.material);LAMP_POS.push([x,z]);COLLIDE.circles.push([x,z,.2])}
function bench(group,x,z,rot=0){const wood=new THREE.MeshStandardMaterial({color:0x8a5a35,roughness:.8}),iron=new THREE.MeshStandardMaterial({color:0x222428,metalness:.6,roughness:.5});const b=new THREE.Group();
 const seat=new THREE.Mesh(new THREE.BoxGeometry(2,.08,.45),wood);seat.position.y=.45;const back=new THREE.Mesh(new THREE.BoxGeometry(2,.4,.06),wood);back.position.set(0,.75,-.22);
 for(const sx of [-.85,.85]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.06,.45,.45),iron);leg.position.set(sx,.22,0);b.add(leg)}b.add(seat,back);b.traverse(o=>{if(o.isMesh)o.castShadow=true});b.position.set(x,0,z);b.rotation.y=rot;group.add(b)}
function signTex(){const c=document.createElement('canvas');c.width=512;c.height=256;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return {c,t}}

// ---------- one court ----------
function buildCourt(scene,def,fenceMap){
 const group=new THREE.Group();group.position.set(def.pos[0],0,def.pos[1]);group.rotation.y=def.rot;scene.add(group);
 const {tex,size,center}=courtTex(def);const floor=new THREE.Mesh(new THREE.PlaneGeometry(size[0],size[1]),(()=>{const m=new THREE.MeshStandardMaterial({map:tex,roughness:.58,envMapIntensity:.9});FLOORS.push(m);return m})());floor.rotation.x=-Math.PI/2;floor.position.set(center,.01,0);floor.receiveShadow=true;group.add(floor);
 const h=hoop(1);group.add(h.group);let other=null;if(def.full){other=hoop(-1);group.add(other.group)}
 // fence on three sides; the -Z side stays open as the entrance with the join circles
 const x0=def.full?-HALF_L-2.2:-1.6,x1=HALF_L+3.2,zEdge=W/2+2.2,fh=3.2;const fenceMat=new THREE.MeshStandardMaterial({map:fenceMap,transparent:true,alphaTest:.3,side:THREE.DoubleSide,metalness:.5,roughness:.4});
 const postMat=new THREE.MeshStandardMaterial({color:0x5c6068,metalness:.6,roughness:.4});
 const segs=[];const fence=(ax,az,bx,bz)=>{segs.push([ax,az,bx,bz]);const len=Math.hypot(bx-ax,bz-az),m=fenceMat.clone();m.map=fenceMap.clone();m.map.needsUpdate=true;m.map.repeat.set(len/1.2,fh/1.2);const p=new THREE.Mesh(new THREE.PlaneGeometry(len,fh),m);p.position.set((ax+bx)/2,fh/2,(az+bz)/2);p.rotation.y=-Math.atan2(bz-az,bx-ax);group.add(p);
  for(let i=0;i<=Math.round(len/3);i++){const k=i/Math.round(len/3),post=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,fh+.1,8),postMat);post.position.set(ax+(bx-ax)*k,(fh+.1)/2,az+(bz-az)*k);post.castShadow=true;group.add(post)}};
 fence(x0,zEdge,x1,zEdge);fence(x1,-zEdge,x1,zEdge);fence(x0,-zEdge,x0,zEdge);fence(x0,-zEdge,x0+2.5,-zEdge);fence(x1-2.5,-zEdge,x1,-zEdge);group.userData.fence=segs;group.userData.fh=fh;
 // join circles: team A (purple) then team B (orange) along the open sideline
 const n=def.size,spots=[],gap=1.45,startX=(def.full?0:HALF_L/2)-gap*(n*2-1)/2;
 for(let i=0;i<n*2;i++){const team=i<n?0:1,col=team?0xff7a2f:0x6d4cff;const ring=new THREE.Mesh(new THREE.RingGeometry(.48,.6,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.95,side:THREE.DoubleSide}));
  const disc=new THREE.Mesh(new THREE.CircleGeometry(.48,40),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.18}));for(const m of [ring,disc]){m.rotation.x=-Math.PI/2}
  const local=new THREE.Vector3(startX+i*gap+(team?.5:0),.03,-W/2-1.25);ring.position.copy(local);disc.position.copy(local);disc.position.y=.025;group.add(ring,disc);spots.push({team,index:i,local,ring,disc,taken:null})}
 // court sign facing the entrance
 const {c,t}=signTex(),board=new THREE.Mesh(new THREE.PlaneGeometry(4,2),new THREE.MeshBasicMaterial({map:t}));board.position.set(def.full?0:HALF_L/2,4.6,-zEdge-.05);board.rotation.y=Math.PI;const back=board.clone();back.rotation.y=0;group.add(board,back);
 for(const sx of [-1.6,1.6]){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,3.6,8),postMat);leg.position.set(board.position.x+sx,1.8,-zEdge-.05);group.add(leg)}
 const draw=(title,line,color='#ffffff')=>{const g=c.getContext('2d');const grad=g.createLinearGradient(0,0,512,256);grad.addColorStop(0,'#0c0d13');grad.addColorStop(1,'#1a1c28');g.fillStyle=grad;g.fillRect(0,0,512,256);g.fillStyle=def.paint;g.fillRect(0,0,512,14);
  g.fillStyle='#fff';g.font='900 92px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(title,256,100);g.fillStyle=color;g.font='800 34px system-ui';g.fillText(line,256,190);t.needsUpdate=true};
 draw((def.label||def.id).toUpperCase(),'OPEN · '+n*2+' SPOTS');
 for(const [bx,bz] of [[x1+1.2,-zEdge+3],[x0-1.2,zEdge-3]])bench(group,bx,bz,Math.PI/2);
 {const pole=new THREE.MeshStandardMaterial({color:0x4a4f58,metalness:.7,roughness:.35}),lampM=new THREE.MeshStandardMaterial({color:0xfff6e0,emissive:0xfff1d0,emissiveIntensity:.15});LAMPS.push(lampM);
  for(const [lx,lz] of [[x0-.7,zEdge+.7],[x1+.7,zEdge+.7],[x0-.7,-zEdge-.7],[x1+.7,-zEdge-.7]]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.14,9,10),pole);p.position.set(lx,4.5,lz);p.castShadow=true;group.add(p);
   const head=new THREE.Mesh(new THREE.BoxGeometry(.9,.5,.25),lampM);head.position.set(lx,9.1,lz);head.rotation.order='YXZ';head.rotation.y=Math.atan2((x0+x1)/2-lx,-lz);head.rotation.x=.55;group.add(head);
   const frame=new THREE.Mesh(new THREE.BoxGeometry(1,.6,.12),pole);frame.position.copy(head.position);frame.quaternion.copy(head.quaternion);frame.translateZ(-.16);group.add(frame)}
  // bleachers: three aluminium rows outside the back fence, facing the court
  const al=new THREE.MeshStandardMaterial({color:0xb9c0c9,metalness:.75,roughness:.3}),frameM=new THREE.MeshStandardMaterial({color:0x5c6068,metalness:.6,roughness:.4}),bx=(x0+x1)/2,len=Math.min(9,(x1-x0)*.55);
  for(let r=0;r<3;r++){const seat=new THREE.Mesh(new THREE.BoxGeometry(len,.06,.42),al);seat.position.set(bx,.45+r*.42,zEdge+1.1+r*.55);seat.castShadow=seat.receiveShadow=true;group.add(seat);const foot=new THREE.Mesh(new THREE.BoxGeometry(len,.04,.3),al);foot.position.set(bx,.22+r*.42,zEdge+.85+r*.55);group.add(foot)}
  // straight posts under every row, plus a back rail
  for(const sx of [-len/2+.15,-len/6,len/6,len/2-.15])for(let r=0;r<3;r++){const h=.45+r*.42,post=new THREE.Mesh(new THREE.BoxGeometry(.05,h,.05),frameM);post.position.set(bx+sx,h/2,zEdge+1.1+r*.55);post.castShadow=true;group.add(post)}
  {const rail=new THREE.Mesh(new THREE.BoxGeometry(len,.05,.05),frameM);rail.position.set(bx,1.75,zEdge+2.3);group.add(rail);for(const sx of [-len/2+.15,len/2-.15]){const p=new THREE.Mesh(new THREE.BoxGeometry(.05,1.75,.05),frameM);p.position.set(bx+sx,.875,zEdge+2.3);group.add(p)}}
  segs.push([bx-len/2,zEdge+.9,bx+len/2,zEdge+.9])}
 group.updateMatrixWorld(true);const toW=(x,z)=>group.localToWorld(new THREE.Vector3(x,0,z));for(const [ax,az,bx,bz] of segs){const a=toW(ax,az),b=toW(bx,bz);COLLIDE.segs.push([a.x,a.z,b.x,b.z])}
 // floating marker above the court, readable from across the park
 const mk=document.createElement('canvas');mk.width=512;mk.height=160;const mt=new THREE.CanvasTexture(mk);mt.colorSpace=THREE.SRGBColorSpace;const marker=new THREE.Sprite(new THREE.SpriteMaterial({map:mt,transparent:true,depthWrite:false}));marker.scale.set(6,1.875,1);marker.position.set(def.full?0:HALF_L/2,9,0);group.add(marker);
 const mark=(line,color)=>{const g=mk.getContext('2d');g.clearRect(0,0,512,160);g.fillStyle='rgba(8,9,14,.78)';g.beginPath();g.roundRect?g.roundRect(6,6,500,148,40):g.rect(6,6,500,148);g.fill();g.fillStyle=def.paint;g.fillRect(40,118,432,8);g.fillStyle='#fff';g.font='900 64px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText((def.label||def.id).toUpperCase(),256,58);g.fillStyle=color||'#9fe3bd';g.font='800 28px system-ui';g.fillText(line,256,100);mt.needsUpdate=true};mark('OPEN','#9fe3bd');
 return {id:def.id,size:n,full:def.full,group,hoop:h,spots,mark,floor,sign:{draw,score(a,b,label){draw(a+' – '+b,label||(def.label||def.id).toUpperCase()+' GAME','#ffb38a')},reset(){draw((def.label||def.id).toUpperCase(),'OPEN · '+n*2+' SPOTS')}},
  bounds:{minX:def.full?-.5:-.5,maxX:HALF_L+.3,minZ:-W/2-.8,maxZ:W/2+.8},def}}

function hills(scene){const mat=new THREE.MeshStandardMaterial({color:0x5d7f4f,roughness:1,flatShading:false});const far=new THREE.MeshStandardMaterial({color:0x6f8aa0,roughness:1,fog:false});
 for(let i=0;i<26;i++){const a=i/26*Math.PI*2+Math.random()*.1,R=256+Math.random()*30,r=26+Math.random()*30,m=new THREE.Mesh(new THREE.SphereGeometry(r,24,12,0,Math.PI*2,0,Math.PI/2),mat);m.scale.y=.28+Math.random()*.22;m.position.set(Math.cos(a)*R,-2,Math.sin(a)*R);m.receiveShadow=true;scene.add(m)}
 for(let i=0;i<18;i++){const a=i/18*Math.PI*2+.15,R=470,r=70+Math.random()*50,m=new THREE.Mesh(new THREE.SphereGeometry(r,20,10,0,Math.PI*2,0,Math.PI/2),far);m.scale.y=.35+Math.random()*.25;m.position.set(Math.cos(a)*R,-4,Math.sin(a)*R);scene.add(m)}}
function treeLine(scene){for(let i=0;i<170;i++){const a=Math.random()*Math.PI*2,R=178+Math.random()*55;NAT.tree(Math.cos(a)*R,Math.sin(a)*R,.8+Math.random()*.9,true)}}
function road(scene){const asphalt=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#3a3c40';g.fillRect(0,0,w,h);speckle(g,w,h,40000,['#46484d','#2f3034','#55575c'],2);g.fillStyle='#e8c34a';for(let y=0;y<h;y+=128)g.fillRect(w/2-4,y,8,64)},[1,30]);
 const ring=(rIn,rOut,mat,y)=>{const m=new THREE.Mesh(new THREE.RingGeometry(rIn,rOut,128,1),mat);m.rotation.x=-Math.PI/2;m.position.y=y;m.receiveShadow=true;scene.add(m)};
 const side=new THREE.MeshStandardMaterial({color:0xb4b1aa,roughness:.9});ring(151,155,side,.02);ring(155,166,new THREE.MeshStandardMaterial({map:asphalt,roughness:.9}),.015);ring(166,169,side,.02);
 for(let i=0;i<44;i++){const a=i/44*Math.PI*2;lampAt(scene,Math.cos(a)*153,Math.sin(a)*153)}}
function lampAt(scene,x,z){const pole=new THREE.Mesh(new THREE.CylinderGeometry(.08,.11,5.5,8),new THREE.MeshStandardMaterial({color:0x2b2e36,metalness:.6,roughness:.4}));pole.position.set(x,2.75,z);const head=new THREE.Mesh(new THREE.SphereGeometry(.28,12,8),new THREE.MeshStandardMaterial({color:0xfff2d0,emissive:0xffd9a0,emissiveIntensity:.2}));head.position.set(x,5.6,z);scene.add(pole,head);LAMPS.push(head.material)}
function skyline(scene){const win=canvasTex(64,128,(g,w,h)=>{g.fillStyle='#1c2233';g.fillRect(0,0,w,h);for(let y=6;y<h;y+=10)for(let x=5;x<w;x+=10){const on=Math.random()<.35;g.fillStyle=on?(Math.random()<.5?'#ffd9a0':'#fff1cf'):'#262d42';g.fillRect(x,y,5,6)}});
 const mats=[0x232a40,0x1e2438,0x283048,0x1a2032].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.8,emissive:0xffffff,emissiveIntensity:.22,emissiveMap:win,fog:false}));
 for(let i=0;i<70;i++){const a=i/70*Math.PI*2+Math.random()*.05,R=335+Math.random()*80,w=10+Math.random()*16,d=10+Math.random()*12,h=16+Math.random()*44;const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mats[i%4]);
  m.material=m.material.clone();m.material.emissiveMap=win.clone();m.material.emissiveMap.wrapS=m.material.emissiveMap.wrapT=THREE.RepeatWrapping;m.material.emissiveMap.repeat.set(Math.round(w/4),Math.round(h/8));m.material.emissiveMap.needsUpdate=true;
  m.position.set(Math.cos(a)*R,h/2,Math.sin(a)*R);m.lookAt(0,h/2,0);scene.add(m)}}
export function buildPark(renderer,scene){NAT=createNature(scene);
 const sunDir=new THREE.Vector3(-.55,.42,.35).normalize();
 scene.background=new THREE.Color(0xf2c9a0);scene.fog=new THREE.Fog(0xe9c6a6,90,340);
 const dome=sky(sunDir);scene.add(dome);
 // reflection environment from the sky itself
 {const s=new THREE.Scene();s.add(sky(sunDir));const pm=new THREE.PMREMGenerator(renderer);scene.environment=pm.fromScene(s,.02).texture;pm.dispose()}
 const hemi=new THREE.HemisphereLight(0xbcd7ff,0x5a4a35,.55);scene.add(hemi);
 const sun=new THREE.DirectionalLight(0xffe0b8,2.8);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:1,far:130});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
 // ---------------- the layout ----------------
 // Nova Square in the middle (spawn, fountain, signposts). Center Court to the north (4v4 + 5v5), Street Row to the
 // east (1v1, 2v2, 3v3), the South Courts (1v1, 3v3), and the Nova Strip to the west: a neon avenue with Shootaround,
 // the Nova Shop, the Locker and Game Modes along it, ending at the casino doors.
 const grass=new THREE.Mesh(new THREE.PlaneGeometry(1000,1000),upgradeGround(new THREE.MeshStandardMaterial({map:groundTex(),roughness:.95})));grass.rotation.x=-Math.PI/2;grass.receiveShadow=true;scene.add(grass);
 hills(scene);treeLine(scene);road(scene);skyline(scene);const fenceMap=fenceTex();const courts=COURT_DEFS.map(d=>buildCourt(scene,d,fenceMap));
 // shootaround: a practice hoop of your own, one circle to step into
 const practice=buildCourt(scene,{id:'shoot',size:0,full:false,pos:[-87.75,17.55],rot:0,paint:'#2d3340',key:'#ff7a2f'},fenceMap);
 {const local=new THREE.Vector3(HALF_L/2,.03,-W/2-1.25),ring=new THREE.Mesh(new THREE.RingGeometry(.48,.6,40),new THREE.MeshBasicMaterial({color:0x2bd67b,transparent:true,opacity:.95,side:THREE.DoubleSide})),disc=new THREE.Mesh(new THREE.CircleGeometry(.48,40),new THREE.MeshBasicMaterial({color:0x2bd67b,transparent:true,opacity:.18}));
  for(const m of [ring,disc]){m.rotation.x=-Math.PI/2;m.position.copy(local);practice.group.add(m)}disc.position.y=.025;practice.spots.push({team:0,index:0,local,ring,disc,taken:null})}
 // a glowing circle with a floating label (vote pads, the arena's play circle)
 const pad=(court,x,z,color,text)=>{const local=new THREE.Vector3(x,.03,z),ring=new THREE.Mesh(new THREE.RingGeometry(.62,.76,44),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95,side:THREE.DoubleSide})),disc=new THREE.Mesh(new THREE.CircleGeometry(.62,44),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.18}));
  for(const m of [ring,disc]){m.rotation.x=-Math.PI/2;m.position.copy(local);court.group.add(m)}disc.position.y=.025;const cv=document.createElement('canvas');cv.width=256;cv.height=96;const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false}));sp.scale.set(2.2,.82,1);sp.position.set(x,2.4,z);court.group.add(sp);
  const set=(t,sub)=>{const g=cv.getContext('2d');g.clearRect(0,0,256,96);g.fillStyle='rgba(8,9,14,.82)';g.fillRect(0,0,256,96);g.fillStyle='#'+new THREE.Color(color).getHexString();g.fillRect(0,88,256,8);g.fillStyle='#fff';g.font='italic 900 40px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(t,128,38);g.fillStyle='rgba(255,255,255,.7)';g.font='700 20px system-ui';g.fillText(sub||'',128,72);tx.needsUpdate=true};set(text,'');
  const p={team:0,index:court.spots.length,local,ring,disc,taken:null,set,mode:null,sprite:sp};court.spots.push(p);return p};
 // game modes arena: on the south side of the Strip, its pads facing the avenue
 const arena=buildCourt(scene,{id:'arena',label:'Game Modes',size:0,full:false,pos:[-36,-40],rot:Math.PI,paint:'#1d1f28',key:'#6d4cff'},fenceMap);
 const votes=[['horse','HORSE',0xff7a2f],['king','KING',0x6d4cff],['three','3PT',0x38d17a]].map(([m,t,c],i)=>{const p=pad(arena,3.4+i*3.8,-W/2-1.4,c,t);p.mode=m;return p});
 const playPad=pad(arena,7.2,-W/2-4.2,0xffffff,'PLAY');playPad.mode='play';playPad.sprite.position.y=3.5;playPad.sprite.scale.set(2.6,.97,1);
 arena.sign.reset=()=>arena.sign.draw('GAME MODES','STAND ON A PAD TO VOTE','#c9bbff');arena.sign.reset();arena.mark('GAME MODES','#c9bbff');
 practice.sign.reset=()=>practice.sign.draw('SHOOT','STEP IN · PRESS E','#9fe3bd');practice.sign.reset();practice.mark('PRACTICE','#9fe3bd');
 const allCourts=[...courts,practice,arena];
 // a court's footprint in world space (fence + bleachers), plus a margin
 const rect=(c,m=0)=>{c.group.updateMatrixWorld(true);const b=c.bounds,x0=c.def.full?-HALF_L-2.2:-1.6,pts=[[x0,-W/2-2.2],[HALF_L+3.2,-W/2-2.2],[HALF_L+3.2,W/2+4.6],[x0,W/2+4.6]].map(([x,z])=>c.group.localToWorld(new THREE.Vector3(x,0,z)));const xs=pts.map(p=>p.x),zs=pts.map(p=>p.z);return [Math.min(...xs)-m,Math.max(...xs)+m,Math.min(...zs)-m,Math.max(...zs)+m]};
 // ---- ground surfaces: court pads (asphalt), walkways (pavers), the Strip (dark stone), Nova Square (radial pavers) ----
 const MAP=[],ANIM=[];const paverT=paverTex(),asphT=asphaltTex(),stripT=stripTex();
 const surf=(x0,x1,z0,z1,t,tile,y,col,{rough=.85,order=1}={})=>{const w=x1-x0,d=z1-z0,tx=t.clone();tx.needsUpdate=true;tx.repeat.set(w/tile,d/tile);const m=new THREE.MeshStandardMaterial({map:tx,roughness:rough});
  const p=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m);p.rotation.x=-Math.PI/2;p.position.set((x0+x1)/2,y,(z0+z1)/2);p.receiveShadow=true;scene.add(p);FLOORS.push(m);if(col)MAP.push({rect:[x0,x1,z0,z1],color:col});return p};
 // court pads: one per district, under the courts
 const padOf=list=>{const r=list.map(c=>rect(c,2.5));return [Math.min(...r.map(a=>a[0])),Math.max(...r.map(a=>a[1])),Math.min(...r.map(a=>a[2])),Math.max(...r.map(a=>a[3]))]};
 const byId=id=>courts.find(c=>c.id===id);
 const PADS=[padOf([byId('4v4'),byId('5v5')]),padOf([byId('1v1'),byId('2v2'),byId('3v3')]),padOf([byId('1v1-2'),byId('3v3-2'),arena])];
 for(const [x0,x1,z0,z1] of PADS)surf(x0,x1,z0,z1,asphT,9,.005,'#4a4d55',{rough:.9,order:1});
 // walkways from the square to each district
 const WALKS=[[-4,4,20,PADS[0][2]+.5],[20,PADS[1][0]+.5,-4,4],[-4,4,PADS[2][3]-.5,-20]];
 for(const [x0,x1,z0,z1] of WALKS)surf(x0,x1,Math.min(z0,z1),Math.max(z0,z1),paverT,4,.0065,'#a9a49a',{order:2});
 // the Strip: casino doors (x=-92) to the square
 const STRIP=[-94,-20,-6.5,6.5];surf(...STRIP,stripT,6,.0075,'#2a2533',{rough:.35,order:3});
 // shop / locker / shootaround forecourt on the Strip's north side
 surf(-90,-52,6.5,11,paverT,4,.0065,'#a9a49a',{order:2});
 // ---- Casino Plaza: the end of the Strip, in front of the casino doors (x = -120) ----
 {const X0=-122,X1=-93,cx=-104;surf(X0,X1,-17,17,stripT,6,.008,'#2a2533',{rough:.3,order:3});
  const gold=new THREE.MeshStandardMaterial({color:0xd8b25a,metalness:.9,roughness:.25}),dark=new THREE.MeshStandardMaterial({color:0x15131b,metalness:.6,roughness:.35});
  const neonM=c=>new THREE.MeshBasicMaterial({color:c,toneMapped:false});
  // floor medallion: a roulette wheel pattern in stone and brass
  {const t=canvasTex(1024,1024,(g,w)=>{const C=w/2;g.clearRect(0,0,w,w);g.fillStyle='#d8b25a';g.beginPath();g.arc(C,C,C-4,0,7);g.fill();g.fillStyle='#120f17';g.beginPath();g.arc(C,C,C-26,0,7);g.fill();
    const N=37;for(let i=0;i<N;i++){const a0=i/N*Math.PI*2,a1=(i+1)/N*Math.PI*2;g.fillStyle=i===0?'#1d7a46':i%2?'#a1192e':'#17141d';g.beginPath();g.arc(C,C,C-34,a0,a1);g.arc(C,C,C-150,a1,a0,true);g.closePath();g.fill()}
    g.strokeStyle='#d8b25a';g.lineWidth=6;for(const r of [C-34,C-150,C-170]){g.beginPath();g.arc(C,C,r,0,7);g.stroke()}
    for(let i=0;i<N;i++){const a=i/N*Math.PI*2;g.beginPath();g.moveTo(C+Math.cos(a)*(C-150),C+Math.sin(a)*(C-150));g.lineTo(C+Math.cos(a)*(C-34),C+Math.sin(a)*(C-34));g.lineWidth=3;g.stroke()}
    const gr=g.createRadialGradient(C,C,0,C,C,C-170);gr.addColorStop(0,'#2a2433');gr.addColorStop(1,'#141118');g.fillStyle=gr;g.beginPath();g.arc(C,C,C-172,0,7);g.fill()});
   const m=new THREE.Mesh(new THREE.CircleGeometry(7.5,96),new THREE.MeshStandardMaterial({map:t,transparent:true,roughness:.25,metalness:.3}));m.rotation.x=-Math.PI/2;m.position.set(cx,.0095,0);m.receiveShadow=true;scene.add(m);MAP.push({circle:[cx,0,7.5],color:'#5a2333'})}
  // centrepiece: a tower of giant chips turning slowly on a lit plinth
  {const g=new THREE.Group();g.position.set(cx,0,0);scene.add(g);const plinth=new THREE.Mesh(new THREE.CylinderGeometry(2.3,2.5,.8,48),dark);plinth.position.y=.4;plinth.castShadow=plinth.receiveShadow=true;g.add(plinth);
   const trim=new THREE.Mesh(new THREE.TorusGeometry(2.32,.06,8,64),gold);trim.rotation.x=Math.PI/2;trim.position.y=.8;g.add(trim);const ring=new THREE.Mesh(new THREE.TorusGeometry(2.55,.05,8,64),neonM(0xff3d9a));ring.rotation.x=Math.PI/2;ring.position.y=.06;g.add(ring);
   const chipT=col=>canvasTex(256,256,(c,w)=>{c.fillStyle=col;c.beginPath();c.arc(128,128,126,0,7);c.fill();c.fillStyle='#fff';for(let i=0;i<8;i++){c.save();c.translate(128,128);c.rotate(i/8*Math.PI*2);c.fillRect(-12,-126,24,34);c.restore()}c.strokeStyle='#fff';c.lineWidth=6;c.beginPath();c.arc(128,128,80,0,7);c.stroke();c.fillStyle='#fff';c.font='italic 900 64px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('N',128,134)});
   const spin=new THREE.Group();spin.position.y=.8;g.add(spin);[['#c8213a',0],['#17141d',.38],['#6d4cff',.76],['#1d8a5b',1.14],['#ff7a2f',1.52]].forEach(([col,y],i)=>{const tt=chipT(col),side=new THREE.MeshStandardMaterial({color:col,roughness:.45}),face=new THREE.MeshStandardMaterial({map:tt,roughness:.4});
    const chip=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.34,48),[side,face,face]);chip.position.set(Math.sin(i*1.7)*.12,y+.17,Math.cos(i*1.7)*.12);chip.rotation.y=i*.6;chip.castShadow=true;spin.add(chip)});
   const top=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.5,.34,48),[new THREE.MeshStandardMaterial({color:0xd8b25a,metalness:.8,roughness:.3}),new THREE.MeshStandardMaterial({map:chipT('#d8b25a'),metalness:.5,roughness:.3}),new THREE.MeshStandardMaterial({color:0xd8b25a})]);top.position.set(0,2.6,0);top.rotation.set(.35,0,.15);top.castShadow=true;spin.add(top);
   ANIM.push(t=>{spin.rotation.y=t*.3;top.position.y=2.65+Math.sin(t*1.4)*.12;ring.material.color.setHSL((t*.08)%1,1,.6)});COLLIDE.circles.push([cx,0,2.7])}
  // gateway into the plaza: two lit pylons and a marquee sign with chasing bulbs
  {const gx=-94.5,g=new THREE.Group();g.position.set(gx,0,0);scene.add(g);const H=8.6,Z=9.2;
   for(const z of [-Z,Z]){const p=new THREE.Mesh(new THREE.BoxGeometry(1.4,H,1.4),dark);p.position.set(0,H/2,z);p.castShadow=true;g.add(p);for(const [dx,dz] of [[-.72,-.72],[-.72,.72],[.72,-.72],[.72,.72]]){const s=new THREE.Mesh(new THREE.BoxGeometry(.08,H-.6,.08),gold);s.position.set(dx,H/2,z+dz);g.add(s)}
    const cap=new THREE.Mesh(new THREE.BoxGeometry(1.8,.4,1.8),gold);cap.position.set(0,H+.2,z);g.add(cap);COLLIDE.circles.push([gx,z,1])}
   const beam=new THREE.Mesh(new THREE.BoxGeometry(1.1,2.4,2*Z+1.4),dark);beam.position.y=H-1.2;g.add(beam);
   const st=canvasTex(2048,256,(c,w,h)=>{c.fillStyle='#0b0910';c.fillRect(0,0,w,h);c.strokeStyle='#d8b25a';c.lineWidth=10;c.strokeRect(10,10,w-20,h-20);c.font='italic 900 168px system-ui';c.textAlign='center';c.textBaseline='middle';c.shadowColor='#ff3d9a';c.shadowBlur=40;c.fillStyle='#ffe6f3';c.fillText('NOVA  CASINO',w/2,h/2+8)});
   for(const [dx,ry] of [[.56,Math.PI/2],[-.56,-Math.PI/2]]){const s=new THREE.Mesh(new THREE.PlaneGeometry(2*Z-1,2),new THREE.MeshBasicMaterial({map:st,toneMapped:false}));s.position.set(dx,H-1.2,0);s.rotation.y=ry;g.add(s)}
   const NB=120,bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.09,10,8),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),NB),m4=new THREE.Matrix4(),cOn=new THREE.Color(0xfff1c8),cOff=new THREE.Color(0x5a3a10);
   for(let i=0;i<NB;i++){const k=i/NB,side=k<.5?.6:-.6,u=(k%.5)*2;let y,z;if(u<.25){y=H-2.4+u*4*2.4;z=-Z+.2}else if(u<.5){z=-Z+.2+(u-.25)*4*(2*Z-.4);y=H}else if(u<.75){y=H-(u-.5)*4*2.4;z=Z-.2}else{z=Z-.2-(u-.75)*4*(2*Z-.4);y=H-2.4}m4.makeTranslation(side,y,z);bulbs.setMatrixAt(i,m4);bulbs.setColorAt(i,cOn)}g.add(bulbs);
   ANIM.push(t=>{const s=Math.floor(t*14);for(let i=0;i<NB;i++)bulbs.setColorAt(i,(i+s)%4===0?cOn:cOff);bulbs.instanceColor.needsUpdate=true})}
  // light pylons and palm trees down both sides, with strings of bulbs between them
  const palm=(x,z,s=1)=>{const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const bark=new THREE.MeshStandardMaterial({color:0x7a5a3a,roughness:.9}),leaf=new THREE.MeshStandardMaterial({color:0x2f7a35,roughness:.8,side:THREE.DoubleSide});
   let px=0,py=0;const lean=(Math.random()-.5)*.25;for(let i=0;i<7;i++){const seg=new THREE.Mesh(new THREE.CylinderGeometry(.2-i*.015,.24-i*.015,1.05,10),bark);seg.position.set(px,py+.52,0);seg.rotation.z=lean*i*.4;seg.castShadow=true;g.add(seg);px+=Math.sin(-lean*i*.4)*1.02;py+=1.02}
   const crown=new THREE.Group();crown.position.set(px,py,0);g.add(crown);for(let i=0;i<9;i++){const f=new THREE.Mesh(new THREE.PlaneGeometry(3.2,.7,6,1),leaf);const p=f.geometry.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k)+1.6;p.setY(k,p.getY(k)*(1-x/3.4));p.setZ(k,-x*x*.09)}p.needsUpdate=true;f.geometry.computeVertexNormals();f.geometry.translate(0,0,0);
    const fw=new THREE.Group();fw.rotation.y=i/9*Math.PI*2;f.position.x=1.6;f.rotation.x=-Math.PI/2;fw.add(f);fw.rotation.z=.25;crown.add(fw);f.castShadow=true}
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.26,.04,6,20),neonM(0xff3d9a));ring.rotation.x=Math.PI/2;ring.position.y=2.2;g.add(ring);const ring2=ring.clone();ring2.material=neonM(0x3de0ff);ring2.position.y=3.4;g.add(ring2);
   g.scale.setScalar(s);COLLIDE.circles.push([x,z,.4]);return g};
  const pylon=(x,z)=>{const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const b=new THREE.Mesh(new THREE.BoxGeometry(.8,7,.8),dark);b.position.y=3.5;b.castShadow=true;g.add(b);const strips=[];
   for(const [dx,dz] of [[-.41,0],[.41,0],[0,-.41],[0,.41]]){const s=new THREE.Mesh(new THREE.BoxGeometry(dx?.04:.5,6.4,dz?.04:.5),neonM(0xff3d9a));s.position.set(dx,3.5,dz);g.add(s);strips.push(s)}
   const top=new THREE.Mesh(new THREE.SphereGeometry(.4,16,12),neonM(0xfff1c8));top.position.y=7.3;g.add(top);ANIM.push(t=>{for(const [i,s] of strips.entries())s.material.color.setHSL((t*.1+x*.01+i*.04)%1,1,.6)});COLLIDE.circles.push([x,z,.6]);return top};
  const tops=[];for(const z of [-15.5,15.5]){for(const x of [-99,-110.5])tops.push([pylon(x,z),x,z]);for(const x of [-104.7,-116.5])palm(x,z,1.05+Math.random()*.15)}
  // strings of bulbs from pylon to pylon (and over the plaza from side to side)
  {const pts=[];const sag=(a,b,n,dip)=>{for(let i=0;i<=n;i++){const k=i/n;pts.push(new THREE.Vector3(a.x+(b.x-a.x)*k,a.y+(b.y-a.y)*k-Math.sin(Math.PI*k)*dip,a.z+(b.z-a.z)*k))}};
   const V3=(x,y,z)=>new THREE.Vector3(x,y,z);sag(V3(-99,7,-15.5),V3(-110.5,7,-15.5),22,.9);sag(V3(-99,7,15.5),V3(-110.5,7,15.5),22,.9);sag(V3(-99,7,-15.5),V3(-99,7,15.5),40,2.2);sag(V3(-110.5,7,-15.5),V3(-110.5,7,15.5),40,2.2);
   const n=pts.length,L=new THREE.InstancedMesh(new THREE.SphereGeometry(.08,8,6),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),n),m4=new THREE.Matrix4(),warm=new THREE.Color(0xffe2a8),dim=new THREE.Color(0x6a4a20);for(let i=0;i<n;i++){m4.makeTranslation(pts[i].x,pts[i].y,pts[i].z);L.setMatrixAt(i,m4);L.setColorAt(i,warm)}scene.add(L);
   ANIM.push(t=>{for(let i=0;i<n;i++)L.setColorAt(i,Math.sin(t*3+i*.7)>-.6?warm:dim);L.instanceColor.needsUpdate=true})}
  // searchlights at the casino corners, beams sweeping the sky
  for(const z of [-18.5,18.5]){const base=new THREE.Mesh(new THREE.CylinderGeometry(.7,.9,.8,20),dark);base.position.set(-121.5,.4,z);scene.add(base);COLLIDE.circles.push([-121.5,z,1]);
   const pivot=new THREE.Group();pivot.position.set(-121.5,1,z);scene.add(pivot);const beam=new THREE.Mesh(new THREE.CylinderGeometry(2.6,.35,60,24,1,true),new THREE.MeshBasicMaterial({color:0xcfe6ff,transparent:true,opacity:.09,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));beam.geometry.translate(0,30,0);pivot.add(beam);
   const head=new THREE.Mesh(new THREE.CylinderGeometry(.5,.45,.7,20),new THREE.MeshStandardMaterial({color:0x2a2b33,metalness:.8,roughness:.3,emissive:0xcfe6ff,emissiveIntensity:.6}));pivot.add(head);
   ANIM.push(t=>{const s=z>0?1:-1;pivot.rotation.set(.35+Math.sin(t*.37+s)*.25,0,Math.sin(t*.5*s)*.45)})}
  // floor lights lining the walk to the doors
  {const n=24,F=new THREE.InstancedMesh(new THREE.CylinderGeometry(.14,.14,.05,12),new THREE.MeshBasicMaterial({color:0xfff1c8,toneMapped:false}),n),m4=new THREE.Matrix4();for(let i=0;i<n;i++){const x=-97-(i>>1)*1.9,z=(i%2?1:-1)*4.2;if(Math.abs(x-cx)<8.5){m4.makeTranslation(0,-5,0)}else m4.makeTranslation(x,.03,z);F.setMatrixAt(i,m4)}scene.add(F)}}
 // Nova Square: a big paved circle with a stone border and the logo in the middle
 {const R0=24,sq=new THREE.Mesh(new THREE.CircleGeometry(R0,96),new THREE.MeshStandardMaterial({map:squareTex(),roughness:.8}));sq.rotation.x=-Math.PI/2;sq.position.y=.0085;sq.receiveShadow=true;scene.add(sq);FLOORS.push(sq.material);MAP.push({circle:[0,0,R0],color:'#b9b3a6'});
  const curb=new THREE.Mesh(new THREE.TorusGeometry(R0,.18,6,128),new THREE.MeshStandardMaterial({color:0xcfc8ba,roughness:.85}));curb.rotation.x=Math.PI/2;curb.scale.z=.5;curb.position.y=.03;curb.receiveShadow=true;scene.add(curb)}
 // neon on the Strip: glowing edge lines, arches every so often, a gateway sign at the square end
 {const neon=(c)=>new THREE.MeshBasicMaterial({color:c,toneMapped:false,fog:true});const pink=neon(0xff3d9a),cyan=neon(0x3de0ff),dark=new THREE.MeshStandardMaterial({color:0x17151d,metalness:.7,roughness:.35});
  for(const [z,m] of [[-6.2,cyan],[6.2,pink]]){const l=new THREE.Mesh(new THREE.BoxGeometry(STRIP[1]-STRIP[0]-2,.05,.22),m);l.position.set((STRIP[0]+STRIP[1])/2,.03,z);scene.add(l)}
  const arch=(x,label)=>{const g=new THREE.Group();g.position.set(x,0,0);scene.add(g);
   for(const z of [-7.4,7.4]){const p=new THREE.Mesh(new THREE.BoxGeometry(.7,7.2,.7),dark);p.position.set(0,3.6,z);p.castShadow=true;g.add(p);for(const s of [-1,1]){const st=new THREE.Mesh(new THREE.BoxGeometry(.06,6.6,.06),z<0?cyan:pink);st.position.set(s*.37,3.6,z);g.add(st)}COLLIDE.circles.push([x,z,.55])}
   const beam=new THREE.Mesh(new THREE.BoxGeometry(.8,.9,15.5),dark);beam.position.y=7.4;beam.castShadow=true;g.add(beam);for(const y of [6.92,7.88]){const b=new THREE.Mesh(new THREE.BoxGeometry(.84,.06,15.5),y<7?cyan:pink);b.position.y=y;g.add(b)}
   if(label){const cv=document.createElement('canvas');cv.width=1024;cv.height=128;const c=cv.getContext('2d');c.fillStyle='#0b0a10';c.fillRect(0,0,1024,128);c.font='italic 900 84px system-ui';c.textAlign='center';c.textBaseline='middle';c.shadowColor='#ff3d9a';c.shadowBlur=24;c.fillStyle='#ffe3f1';c.fillText(label,512,66);
    const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.MeshBasicMaterial({map:t,toneMapped:false});for(const [dx,ry] of [[.42,Math.PI/2],[-.42,-Math.PI/2]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(13,1.6),s);m.position.set(dx,7.4,0);m.rotation.y=ry;g.add(m)}}};
  {const br=new THREE.Mesh(new THREE.BoxGeometry(STRIP[1]-STRIP[0]-4,.04,.3),new THREE.MeshStandardMaterial({color:0xd8b25a,metalness:.9,roughness:.25}));br.position.set((STRIP[0]+STRIP[1])/2,.012,0);br.receiveShadow=true;scene.add(br)}
  arch(-24,'NOVA STRIP  ·  CASINO');arch(-46,null);
  // neon lamp posts along the Strip
  for(let x=-30;x>=-90;x-=8)for(const z of [-8.2,8.2]){if(z>0&&x<-50)continue;const p=new THREE.Mesh(new THREE.CylinderGeometry(.08,.12,5,10),dark);p.position.set(x,2.5,z);scene.add(p);const h=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.9,14),z<0?cyan:pink);h.position.set(x,5.2,z);scene.add(h);COLLIDE.circles.push([x,z,.2])}}
 // signposts on the square pointing to each part of the park
 {const post=new THREE.MeshStandardMaterial({color:0x2b2e36,metalness:.6,roughness:.4});const at=[4.6,-6],p=new THREE.Mesh(new THREE.CylinderGeometry(.09,.11,4,12),post);p.position.set(at[0],2,at[1]);p.castShadow=true;scene.add(p);COLLIDE.circles.push([at[0],at[1],.2]);
  const sign=(text,col,ang,y)=>{for(const back of [false,true]){const cv=document.createElement('canvas');cv.width=512;cv.height=96;const c=cv.getContext('2d');c.fillStyle='#14161d';c.beginPath();c.moveTo(0,0);c.lineTo(450,0);c.lineTo(510,48);c.lineTo(450,96);c.lineTo(0,96);c.closePath();c.fill();c.fillStyle=col;c.fillRect(0,0,14,96);c.fillStyle='#fff';c.font='900 46px system-ui';c.textBaseline='middle';const fit=Math.min(1,400/c.measureText(text).width);if(back){c.save();c.translate(512,0);c.scale(-1,1);c.font='900 '+(46*fit|0)+'px system-ui';c.fillText(text,72,50);c.restore()}else{c.font='900 '+(46*fit|0)+'px system-ui';c.fillText(text,34,50)}
   const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;const m=new THREE.MeshStandardMaterial({map:t,roughness:.6,side:THREE.DoubleSide,transparent:true,alphaTest:.5});const b=new THREE.Mesh(new THREE.PlaneGeometry(2.4,.45),m);b.geometry.translate(1.2,0,0);m.side=back?THREE.BackSide:THREE.FrontSide;b.position.set(at[0],y,at[1]);b.rotation.y=-ang;b.castShadow=!back;scene.add(b)}};
  // ang: world direction (atan2 z,x) the arrow points
  sign('CENTER COURT','#6d4cff',Math.atan2(40-at[1],0-at[0]),3.6);sign('STREET ROW','#ff7a2f',Math.atan2(8-at[1],54-at[0]),3.1);sign('NOVA STRIP · CASINO','#ff3d9a',Math.PI,2.6);sign('SOUTH COURTS','#38d17a',Math.atan2(-40-at[1],8-at[0]),2.1)}
 // big NOVA PARK letters behind the fountain, facing the square
 {const cv=document.createElement('canvas');cv.width=1024;cv.height=256;const c=cv.getContext('2d');c.font='italic 900 190px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=14;c.strokeStyle='#14161d';c.strokeText('NOVA PARK',512,132);c.fillStyle='#ffffff';c.fillText('NOVA',380,132);c.fillStyle='#ff7a2f';c.fillText('PARK',735,132);
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(12,3),new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.3,roughness:.5}));m.position.set(-20.5,1.75,-20.5);m.rotation.y=Math.PI/4;scene.add(m);const bk=new THREE.Mesh(m.geometry,new THREE.MeshStandardMaterial({map:t,color:0x1a1c23,alphaTest:.3,roughness:.6}));bk.position.set(-20.56,1.75,-20.56);bk.rotation.y=Math.PI/4+Math.PI;scene.add(bk);
  const base=new THREE.Mesh(new THREE.BoxGeometry(12.6,.35,.9),new THREE.MeshStandardMaterial({color:0x22252d,roughness:.5,metalness:.4}));base.position.set(-20.6,.18,-20.6);base.rotation.y=Math.PI/4;base.castShadow=true;scene.add(base);COLLIDE.segs.push([-25.1,-16.1,-16.1,-25.1])}
 BLOCK=[...allCourts.map(c=>rect(c,1.5)),[-162,-92,-20,20],[-72,-53,5,20],[-26,26,-26,26],...PADS,STRIP];
 PAVED=[...WALKS.map(([a,b,c,d])=>[a,b,Math.min(c,d),Math.max(c,d)])];
 // trees: lines along the walkways, then the lawns all around
 const rows=[];for(let x=26;x<PADS[1][0]-3;x+=7)rows.push([x,-8],[x,8]);for(let z=26;z<PADS[0][2]-3;z+=7)rows.push([-8,z],[8,z]);for(let z=-26;z>PADS[2][3]+3;z-=7)rows.push([-8,z],[8,z]);
 for(const x of [-28,-36,-44])rows.push([x,-10],[x,10]);for(let x=-52;x>=-88;x-=8)rows.push([x,-11]);
 for(const [x,z] of rows)NAT.tree(x,z,.85+Math.random()*.3),COLLIDE.circles.push([x,z,.4]);
 for(const z of [-38,-47]){planter(scene,0,z,1.4);NAT.tree(0,z,1.15)}
 // the square: four planted trees on the diagonals
 for(const a of [1,3,5,7].map(k=>k*Math.PI/4)){const x=Math.cos(a)*16.5,z=Math.sin(a)*16.5;planter(scene,x,z,1.05);NAT.tree(x,z,1.05)}
 const lawnTrees=[];{let s=7;const r=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646};for(let i=0;i<90;i++){const a=r()*Math.PI*2,d=62+r()*80;lawnTrees.push([Math.cos(a)*d,Math.sin(a)*d])}}
 for(const [x,z] of lawnTrees)tree(scene,x,z,.9+Math.random()*.6);
 // lamps along the walkways and around the square
 for(let k=0;k<8;k++){const a=(k+.5)/8*Math.PI*2;lamp(scene,Math.cos(a)*22.6,Math.sin(a)*22.6)}
 for(const [x,z] of [[30,-5.2],[38,5.2],[-5.2,30],[5.2,30],[-5.2,-28],[5.2,-28]])lamp(scene,x,z);
 // benches around the square, facing the middle
 for(let k=0;k<8;k++){const a=Math.PI/4*(k>>1)*2+Math.PI/4+(k%2?.22:-.22),r=20.2;bench(scene,Math.cos(a)*r,Math.sin(a)*r,-a-Math.PI/2);COLLIDE.circles.push([Math.cos(a)*r,Math.sin(a)*r,.9])}
 const picnic=[[-40,-46,.3],[-48,-38,-.2],[-36,-56,.9],[42,-48,.2],[50,-56,-.4],[-44,40,.5],[-52,50,-.3],[46,62,.2],[-30,64,.7]];
 const decor=buildDecor(scene,{addCircle:(x,z,r)=>COLLIDE.circles.push([x,z,r]),addSeg:(a,b,c,d)=>COLLIDE.segs.push([a,b,c,d])},{fountainAt:[0,12],
  hedges:[[24,-11,36,-11],[24,11,36,11],[-9.5,-24,-9.5,-26],[9.5,-24,9.5,-26]],
  beds:[[9,-9,3,3,0],[-9,-9,3,3,1],[9,9,3,3,2],[-9,9,3,3,3]],
  tables:picnic,treesAt:[...lawnTrees.slice(0,30),...rows.slice(0,12)]});
 // instanced trees, then grass tufts on the lawns (not on any paving, courts or the casino)
 NAT.build();NAT.grass({radius:140,count:12000,avoid:[[-26,26,-26,26],[-162,-92,-20,20],...PADS,STRIP,...PAVED,[-90,-52,6,11],[-80,-40,-11,-6],...allCourts.map(c=>rect(c,1))]});
 FLOORS.push(grass.material);
 const drops=2600,rp=new Float32Array(drops*6),rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));
 const rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0xb8c4d2,transparent:true,opacity:.42,depthWrite:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);
 for(let i=0;i<drops;i++){const x=(Math.random()-.5)*60,y=Math.random()*26,z=(Math.random()-.5)*60;rp.set([x,y,z,x+.06,y-.7,z],i*6)}
 // Christmas: decorations, snow settled on everything facing up (not the court floors), and falling snow
 const xm=buildXmas(scene,{courts:[...courts,practice,arena],lamps:LAMP_POS,addCircle:(x,z,r)=>COLLIDE.circles.push([x,z,r]),square:[0,-14]});
 scene.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material)){if(!m||!m.isMeshStandardMaterial||FLOORS.includes(m)&&m!==grass.material||m.transparent&&!m.alphaTest||m.userData.snow)continue;snowify(m,m===grass.material?.94:.85)}});
 const snowfall=createSnowfall(scene,Math.round(6000*Math.max(.4,tierScale())));
 // every point light is part of every lit pixel's shader, even at zero brightness, so laptops skip the night
 // lamps' real lights (the glowing lamp heads and a brighter fill stand in for them after dark)
 const nightLights=tier()!=='high'?[]:[...courts.map(c=>c.group.localToWorld(new THREE.Vector3(c.def.full?0:7.2,10,0))),new THREE.Vector3(0,10,0)].map(p=>{const l=new THREE.PointLight(0xffe6c0,0,42,1.4);l.position.copy(p);scene.add(l);return l});
 const W8={
  sunset:{zen:[.2,.32,.62],hor:[.98,.74,.66],grd:[.5,.48,.52],sunAmt:.85,cloud:.35,cloudCol:[1,.86,.84],fog:0xe6c8c4,near:60,far:240,sun:2.1,sunCol:0xffd2b0,hemi:.55,exp:.95,wet:0,lamps:.5,night:.25,rain:false,snow:.45},
  day:{zen:[.34,.5,.78],hor:[.82,.88,.95],grd:[.6,.62,.66],sunAmt:.6,cloud:.55,cloudCol:[.96,.97,1],fog:0xd6dee8,near:55,far:260,sun:2.2,sunCol:0xfff4ea,hemi:.7,exp:.92,wet:0,lamps:.15,night:0,rain:false,snow:.55},
  snow:{zen:[.62,.66,.74],hor:[.84,.86,.9],grd:[.6,.62,.66],sunAmt:0,cloud:1,cloudCol:[.82,.84,.88],fog:0xc9cfd8,near:16,far:120,sun:.9,sunCol:0xe4ecf6,hemi:.85,exp:.95,wet:0,lamps:.7,night:.35,rain:false,snow:1},
  night:{zen:[.02,.035,.09],hor:[.12,.12,.22],grd:[.06,.06,.08],sunAmt:0,cloud:.35,cloudCol:[.16,.17,.25],fog:0x10131f,near:30,far:200,sun:.18,sunCol:0x9fb0e0,hemi:.12,exp:1.0,wet:0,lamps:1.6,night:1,rain:false,snow:.6}};
 W8.rain=W8.snow;
 let weather='sunset',flash=0,onThunder=null;
 function setWeather(name){const w=W8[name]||W8.sunset;weather=name;const u=dome.material.uniforms;u.uZen.value.set(...w.zen);u.uHor.value.set(...w.hor);u.uGrd.value.set(...w.grd);u.uSun.value=w.sunAmt;u.uCloud.value=w.cloud;u.uCloudCol.value.set(...w.cloudCol);
  scene.fog.color.setHex(w.fog);scene.fog.near=w.near;scene.fog.far=w.far;scene.background.setHex(w.fog);sun.intensity=w.sun;sun.color.setHex(w.sunCol);hemi.intensity=w.hemi+(nightLights.length?0:w.night*.28);renderer.toneMappingExposure=w.exp;
  for(const m of FLOORS){m.roughness=w.wet?.32:m===grass.material?.95:.8;m.envMapIntensity=w.wet?1.6:1}for(const m of LAMPS)m.emissiveIntensity=w.lamps;for(const l of nightLights)l.intensity=w.night*26;rain.visible=w.rain;snowfall.set(w.snow||0);xm.setNight(w.night)}
 setWeather('sunset');
 let t0=0;
 function collide(p,rad=.35){for(const [cx,cz,cr] of COLLIDE.circles){const dx=p.x-cx,dz=p.z-cz,d=Math.hypot(dx,dz),m=cr+rad;if(d<m&&d>1e-4){p.x=cx+dx/d*m;p.z=cz+dz/d*m}}
  for(const [ax,az,bx,bz] of COLLIDE.segs){const vx=bx-ax,vz=bz-az,L=vx*vx+vz*vz,k=Math.max(0,Math.min(1,((p.x-ax)*vx+(p.z-az)*vz)/L)),qx=ax+vx*k,qz=az+vz*k,dx=p.x-qx,dz=p.z-qz,d=Math.hypot(dx,dz);if(d<rad&&d>1e-4){p.x=qx+dx/d*rad;p.z=qz+dz/d*rad}}}
 // first fence/wall crossed going from (ax,az) to (bx,bz): 0..1 along the way, 1 when nothing is in between (keeps the camera out of fences)
 function camHit(ax,az,bx,bz){let best=1;const rx=bx-ax,rz=bz-az;for(const [cx,cz,dx,dz] of COLLIDE.segs){const sx=dx-cx,sz=dz-cz,den=rx*sz-rz*sx;if(Math.abs(den)<1e-9)continue;const qx=cx-ax,qz=cz-az,t=(qx*sz-qz*sx)/den,u=(qx*rz-qz*rx)/den;if(t>0&&t<best&&u>=0&&u<=1)best=t}return best}
 return {mapShapes:MAP,courts,practice,arena,votes,playPad,sun,collide,camHit,addCircle(x,z,r){COLLIDE.circles.push([x,z,r])},addSeg(a,b,c,d){COLLIDE.segs.push([a,b,c,d])},setWeather,get weather(){return weather},set onThunder(f){onThunder=f},
  courtAt(worldPos){for(const c of courts){const p=c.group.worldToLocal(worldPos.clone());if(p.x>c.bounds.minX-3&&p.x<c.bounds.maxX+3&&Math.abs(p.z)<W/2+3)return c}return null},
  // keep the sun's shadow box centred on whatever the camera follows
  tick(t,dt,focus){t0=t;NAT.tick(t);try{snowfall.tick(t,dt,focus);xm.tick(t,dt)}catch(e){}for(const f of ANIM)try{f(t,dt)}catch(e){}try{decor.tick(t,dt)}catch(e){}
   if(rain.visible){const fx=focus?focus.x:0,fz=focus?focus.z:0;for(let i=0;i<drops;i++){const k=i*6;let y=rp[k+1]-dt*24;if(y<0||Math.abs(rp[k]-fx)>32||Math.abs(rp[k+2]-fz)>32){y=18+Math.random()*8;rp[k]=fx+(Math.random()-.5)*60;rp[k+2]=fz+(Math.random()-.5)*60}rp[k+1]=y;rp[k+3]=rp[k]+.06;rp[k+4]=y-.7;rp[k+5]=rp[k+2]}rg.attributes.position.needsUpdate=true;
    if(Math.random()<dt*.04){flash=1;setTimeout(()=>onThunder?.(),600+Math.random()*1400)}}
   if(flash>0){flash=Math.max(0,flash-dt*3.5);dome.material.uniforms.uFlash.value=flash*.6*(Math.random()<.5?1:.5);hemi.intensity=W8[weather].hemi+flash*2.5}dome.material.uniforms.time.value=t;dome.position.copy(focus||new THREE.Vector3());if(focus){sun.position.copy(focus).addScaledVector(sunDir,60);sun.target.position.copy(focus)}
   for(const c of [...courts,practice,arena])for(const s of c.spots){const pulse=.6+.4*Math.sin(t*3+s.index);s.ring.material.opacity=s.taken?1:.55+.4*pulse;s.disc.material.opacity=s.taken?.55:.12+.08*pulse}}}}
