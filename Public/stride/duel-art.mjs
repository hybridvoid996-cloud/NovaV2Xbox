// How the 1v1 arena looks: a stadium out in space. Nothing in here can be bumped
// into or shot; grounds.mjs decides that. Still parts are merged into one mesh per
// side, so the whole stadium is only a few draw calls.
import * as T from '/vendor/three/three.module.min.js';
import {mergeGeometries} from '/vendor/three/addons/utils/BufferGeometryUtils.js';
const {PI,sin,cos,abs,min,max,hypot,floor,ceil}=Math,TAU=PI*2;
export const teams=[0x35d6ff,0xff8a2b];
const violet=0x9a6bff,gold=0xffd23a;
const type='"Burbank","Inter","Arial Black",Impact,sans-serif';

// --- small tools -----------------------------------------------------------------------------
function dice(seed){return ()=>((seed=Math.imul(seed^seed>>>15,seed|1),seed^=seed+Math.imul(seed^seed>>>7,seed|61),(seed^seed>>>14)>>>0)/4294967296)}
const sheet=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d')]};
function skin(c,color=true,repeat=true){const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t}
const grey=v=>{v=max(0,min(255,v|0));return 'rgb('+v+','+v+','+v+')'};
// A box with soft edges.
function block(w,h,d,c=.06){
 // Too small to see the bevel: a plain box will do.
 if(c<.055||min(w,h,d)<.13)return new T.BoxGeometry(w,h,d);
 c=min(c,w*.3,h*.3,d*.3);const g=new T.BoxGeometry(1,1,1,3,3,3),p=g.attributes.position,n=g.attributes.normal,half=[w/2,h/2,d/2],v=[0,0,0];
 for(let i=0;i<p.count;i++){
  let l=0;for(let k=0;k<3;k++){const q=[p.getX(i),p.getY(i),p.getZ(i)][k],s=q<0?-1:1,out=abs(q)>.4;v[k]=[s*(half[k]-c),out?s:0];l+=v[k][1]**2}
  l=Math.sqrt(l);p.setXYZ(i,...v.map(([a,b])=>a+b/l*c));n.setXYZ(i,...v.map(([,b])=>b/l));
 }
 return g;
}
// An outline pushed out to a thickness: points are [x, y].
function cut(points,depth,bevel=.05,holes=[]){
 const s=new T.Shape(points.map(p=>new T.Vector2(...p)));for(const h of holes)s.holes.push(new T.Path(h.map(p=>new T.Vector2(...p))));
 return new T.ExtrudeGeometry(s,{depth:depth-bevel*2,bevelEnabled:bevel>0,bevelSize:bevel,bevelOffset:-bevel,bevelThickness:bevel,bevelSegments:1}).translate(0,0,-depth/2+bevel);
}
const tube=(a,b,r,n=8)=>{const A=new T.Vector3(...a),d=new T.Vector3(...b).sub(A),l=d.length();return new T.CylinderGeometry(r,r,l,n,1).translate(0,l/2,0).applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.divideScalar(l))).translate(...a)};
const lathe=(points,n=32)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n);

// --- pictures --------------------------------------------------------------------------------
// Worn, painted steel for everything that is built. Four metres across.
function steelwork(){
 const rand=dice(71),[a,g]=sheet(1024,1024),[b,h]=sheet(1024,1024);
 g.fillStyle=grey(222);g.fillRect(0,0,1024,1024);h.fillStyle=grey(128);h.fillRect(0,0,1024,1024);
 for(let i=0;i<900;i++){const x=rand()*1024,y=rand()*1024,r=20+rand()*110,f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,rand()<.5?'#ffffff12':'#20183812');f.addColorStop(1,'#00000000');g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r)}
 const seams=[[0,0,512,340],[512,0,512,512],[0,340,512,340],[512,512,512,256],[0,680,512,344],[512,768,512,256]];
 for(const [x,y,w,d] of seams){
  const k=rand()*18-9;g.fillStyle=k>0?'rgba(255,255,255,'+k/90+')':'rgba(20,12,50,'+-k/70+')';g.fillRect(x,y,w,d);
  h.strokeStyle=grey(40);h.lineWidth=7;h.strokeRect(x,y,w,d);g.strokeStyle='#17122ed0';g.lineWidth=5;g.strokeRect(x,y,w,d);g.strokeStyle='#ffffff70';g.lineWidth=2.5;g.beginPath();g.moveTo(x+5,y+d-5);g.lineTo(x+5,y+5);g.lineTo(x+w-5,y+5);g.stroke();
  for(let u=26;u<w;u+=(w-52)/4)for(const v of [22,d-22]){const X=x+u,Y=y+v;g.fillStyle='#1b1638a0';g.beginPath();g.arc(X+1,Y+2,8,0,7);g.fill();g.fillStyle=grey(205);g.beginPath();g.arc(X,Y,6.5,0,7);g.fill();g.fillStyle='#ffffffc0';g.beginPath();g.arc(X-2,Y-2,2.4,0,7);g.fill();h.fillStyle=grey(220);h.beginPath();h.arc(X,Y,6.5,0,7);h.fill()}
  // Grime runs down from the seams.
  for(let i=0;i<14;i++){const X=x+rand()*w,l=30+rand()*130,f=g.createLinearGradient(0,y,0,y+l);f.addColorStop(0,'#1a123238');f.addColorStop(1,'#1a123200');g.fillStyle=f;g.fillRect(X,y,3+rand()*9,l)}
 }
 for(let i=0;i<260;i++){const x=rand()*1024,y=rand()*1024,l=8+rand()*60,t=rand()*.5-.25;g.strokeStyle=rand()<.6?'#ffffff38':'#120c2838';g.lineWidth=.6+rand()*1.4;g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(t)*l,y+sin(t)*l);g.stroke()}
 return [skin(a),skin(b,false)];
}
// The floor: sixteen build squares of plating, with grilles, treads and wear.
function plating(){
 const N=2048,Q=N/4,rand=dice(1187),[a,g]=sheet(N,N),[b,h]=sheet(N,N),[c,r]=sheet(N,N);
 g.fillStyle='#17142b';g.fillRect(0,0,N,N);h.fillStyle=grey(20);h.fillRect(0,0,N,N);r.fillStyle=grey(230);r.fillRect(0,0,N,N);
 const paint=['#7c78a2','#74709a','#8481ab','#6d6993'];
 function slab(x,y,w,d,tone=0,lift=150,shine=120){
  const e=4,k=9,base=new T.Color(paint[floor(rand()*4)]).multiplyScalar(1+tone+rand()*.05),css=m=>base.clone().multiplyScalar(m).getStyle();
  x+=e;y+=e;w-=2*e;d-=2*e;g.fillStyle=css(.62);g.fillRect(x,y,w,d);
  g.fillStyle=css(1.42);g.beginPath();g.moveTo(x,y);g.lineTo(x+w,y);g.lineTo(x+w-k,y+k);g.lineTo(x+k,y+k);g.lineTo(x+k,y+d-k);g.lineTo(x,y+d);g.fill();
  const f=g.createLinearGradient(x,y,x+w*.4,y+d);f.addColorStop(0,css(1.05));f.addColorStop(1,css(.93));g.fillStyle=f;g.fillRect(x+k,y+k,w-2*k,d-2*k);
  h.fillStyle=grey(lift*.6);h.fillRect(x,y,w,d);h.fillStyle=grey(lift);h.fillRect(x+k,y+k,w-2*k,d-2*k);
  r.fillStyle=grey(shine+rand()*40);r.fillRect(x,y,w,d);
 }
 const bolt=(x,y,s=7)=>{g.fillStyle='#1c1836b0';g.beginPath();g.arc(x+1.5,y+2,s+2,0,7);g.fill();g.fillStyle='#b9b6da';g.beginPath();g.arc(x,y,s,0,7);g.fill();g.fillStyle='#4a4670';g.fillRect(x-s*.6,y-1.2,s*1.2,2.4);h.fillStyle=grey(235);h.beginPath();h.arc(x,y,s,0,7);h.fill();r.fillStyle=grey(70);r.beginPath();r.arc(x,y,s,0,7);r.fill()};
 const kinds=[
  (x,y)=>{slab(x,y,Q,Q);g.strokeStyle='#ffffff20';g.lineWidth=3;g.strokeRect(x+58,y+58,Q-116,Q-116);h.strokeStyle=grey(95);h.lineWidth=5;h.strokeRect(x+58,y+58,Q-116,Q-116);for(const u of [32,Q-32])for(const v of [32,Q-32])bolt(x+u,y+v)},
  (x,y)=>{for(const u of [0,1])for(const v of [0,1])slab(x+u*Q/2,y+v*Q/2,Q/2,Q/2,(u+v)%2?.05:-.02);for(const u of [24,Q-24])for(const v of [24,Q-24])bolt(x+u,y+v,6)},
  (x,y)=>{slab(x,y,Q,Q*.66);slab(x,y+Q*.66,Q*.62,Q*.34,-.08);const X=x+Q*.62+6,Y=y+Q*.66+6,w=Q*.38-12,d=Q*.34-12;g.fillStyle='#0d0b1c';g.fillRect(X,Y,w,d);h.fillStyle=grey(10);h.fillRect(X,Y,w,d);
   for(let i=8;i<w-8;i+=17){const f=g.createLinearGradient(X+i,0,X+i+10,0);f.addColorStop(0,'#a19ecb');f.addColorStop(1,'#4a466f');g.fillStyle=f;g.fillRect(X+i,Y+8,10,d-16);h.fillStyle=grey(140);h.fillRect(X+i,Y+8,10,d-16);r.fillStyle=grey(90);r.fillRect(X+i,Y+8,10,d-16)}for(const [u,v] of [[30,30],[Q-30,30],[30,Q*.66-30],[Q-30,Q*.66-30]])bolt(x+u,y+v)},
  (x,y)=>{slab(x,y,Q,Q,-.05);for(let v=0;v<11;v++)for(let u=0;u<11;u++){const X=x+76+u*36,Y=y+76+v*36,t=(u+v)%2?.75:-.75;g.save();g.translate(X,Y);g.rotate(t);g.fillStyle='#38345a90';g.fillRect(-11,-2,24,8);g.fillStyle='#a8a4d2';g.fillRect(-12,-3.5,24,6);g.restore();h.save();h.translate(X,Y);h.rotate(t);h.fillStyle=grey(205);h.fillRect(-12,-4,24,8);h.restore();r.save();r.translate(X,Y);r.rotate(t);r.fillStyle=grey(85);r.fillRect(-12,-4,24,8);r.restore()}},
  (x,y)=>{slab(x,y,Q*.5,Q,.03);slab(x+Q*.5,y,Q*.5,Q*.36,-.03);slab(x+Q*.5,y+Q*.36,Q*.5,Q*.64,.02);g.fillStyle='#ffffff2c';g.font='900 46px '+type;g.fillText(['A7','N-1','04','V2'][floor(rand()*4)],x+Q*.57,y+Q*.9);bolt(x+26,y+26,6);bolt(x+26,y+Q-26,6);bolt(x+Q-26,y+Q-26,6)},
 ];
 [0,1,3,0,4,0,1,2,0,2,0,4,1,0,4,0].forEach((k,i)=>kinds[k](i%4*Q,floor(i/4)*Q));
 // Wear: scuffs, scratches and dull patches that ignore the seams.
 for(let i=0;i<360;i++){const x=rand()*N,y=rand()*N,q=30+rand()*170,dark=rand()<.55,f=g.createRadialGradient(x,y,0,x,y,q);f.addColorStop(0,dark?'#0f0b2224':'#cfcaff16');f.addColorStop(1,'#00000000');g.fillStyle=f;g.fillRect(x-q,y-q,q*2,q*2);const p=r.createRadialGradient(x,y,0,x,y,q);p.addColorStop(0,dark?'rgba(255,255,255,.25)':'rgba(40,40,40,.25)');p.addColorStop(1,'rgba(128,128,128,0)');r.fillStyle=p;r.fillRect(x-q,y-q,q*2,q*2)}
 for(let i=0;i<620;i++){const x=rand()*N,y=rand()*N,l=10+rand()*90,t=rand()*TAU;g.strokeStyle=rand()<.65?'#dcd8ff30':'#0c081c40';g.lineWidth=.7+rand()*1.6;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+cos(t)*l*.5+rand()*12,y+sin(t)*l*.5,x+cos(t)*l,y+sin(t)*l);g.stroke()}
 return [skin(a),skin(b,false),skin(c,false)];
}
// What the metal mirrors: a dark nebula with the stadium's light bars in it.
function mirror(){
 const [c,g]=sheet(512,256),f=g.createLinearGradient(0,0,0,256);f.addColorStop(0,'#1b0f4a');f.addColorStop(.42,'#4a2a9c');f.addColorStop(.5,'#8f72ff');f.addColorStop(.54,'#262145');f.addColorStop(1,'#14112a');g.fillStyle=f;g.fillRect(0,0,512,256);
 [['#e8f8ff',40],['#7fe4ff',150],['#fff1df',270],['#ffb070',390]].forEach(([k,x])=>{g.fillStyle=k;g.fillRect(x,44,54,12);g.fillRect(x+10,70,34,6)});
 const t=skin(c,true,false);t.mapping=T.EquirectangularReflectionMapping;return t;
}
function lettering(g,text,x,y,size,fill,edge,width=1e9,thick=.17){
 const set=()=>{g.font='italic 900 '+size+'px '+type};set();g.textAlign='center';g.textBaseline='middle';
 while(g.measureText(text).width>width&&size>10){size-=2;set()}
 g.lineJoin='round';if(edge){g.lineWidth=size*thick;g.strokeStyle=edge;g.strokeText(text,x,y)}g.fillStyle=fill;g.fillText(text,x,y);
}
// Bite small holes out of paint so it looks walked on.
function wear(g,w,h,seed,n){const rand=dice(seed);g.save();g.globalCompositeOperation='destination-out';for(let i=0;i<n;i++){const x=rand()*w,y=rand()*h,t=rand()*TAU,l=4+rand()*44;g.globalAlpha=.25+rand()*.6;g.lineWidth=.8+rand()*3;g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(t)*l,y+sin(t)*l);g.stroke();if(i%3===0)g.fillRect(x,y,2+rand()*7,2+rand()*7)}g.restore()}
const star=(g,x,y,R,r=R*.42,n=4,turn=0)=>{g.beginPath();for(let i=0;i<n*2;i++){const a=turn+i*PI/n,q=i%2?r:R;g[i?'lineTo':'moveTo'](x+sin(a)*q,y-cos(a)*q)}g.closePath()};
function emblem(){
 const N=2048,[c,g]=sheet(N,N),m=N/2;g.translate(m,m);
 const ring=(r,w,k,dash)=>{g.setLineDash(dash||[]);g.lineWidth=w;g.strokeStyle=k;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();g.setLineDash([])};
 g.fillStyle='#0f0b2866';g.beginPath();g.arc(0,0,700,0,TAU);g.fill();g.fillStyle='#0c0824e0';g.beginPath();g.arc(0,0,1000,0,TAU);g.arc(0,0,690,0,TAU,true);g.fill();
 ring(990,16,'#c4a8ff');ring(955,5,'#ffffffa0');ring(700,12,'#c4a8ff');ring(735,4,'#ffffff70',[36,18]);
 for(let i=0;i<72;i++){g.save();g.rotate(i*TAU/72);g.fillStyle=i%6?'#ffffff66':'#ffd23a';g.fillRect(-3,-945,6,i%6?20:44);g.restore()}
 // The two halves of the ring belong to the two sides.
 for(const [k,from] of [['#35d6ff',PI*.06],['#ff8a2b',PI*1.06]]){g.lineWidth=26;g.strokeStyle=k;g.beginPath();g.arc(0,0,925,from,from+PI*.88);g.stroke()}
 const round=(text,turn)=>{g.save();g.rotate(turn);g.font='italic 900 168px '+type;g.textAlign='center';g.textBaseline='middle';const wide=[...text].map(q=>g.measureText(q).width+16),all=wide.reduce((p,q)=>p+q,0);let at=all/2;[...text].forEach((q,i)=>{g.save();g.rotate((at-wide[i]/2)/820);g.translate(0,-825);g.rotate(PI);g.fillStyle='#fff';g.fillText(q,0,0);g.restore();at-=wide[i]});g.restore()};
 round('NOVA ARENA',0);round('NOVA ARENA',PI);for(const s of [PI/2,-PI/2]){g.save();g.rotate(s);g.fillStyle='#ffd23a';star(g,0,-825,88,30);g.fill();g.restore()}
 for(const [k,a] of [['#35d6ff',PI],['#ff8a2b',0]]){g.save();g.beginPath();g.rect(-1000,a?-1000:0,2000,1000);g.clip();g.fillStyle=k;star(g,0,0,650,165);g.fill();g.restore()}g.fillStyle='#0c0824';star(g,0,0,590,140);g.fill();g.strokeStyle='#b48dff';g.lineWidth=9;star(g,0,0,520,116);g.stroke();for(const t of [0,PI/2,PI,PI*1.5]){g.save();g.rotate(t+PI/4);g.strokeStyle='#ffffff60';g.lineWidth=8;g.beginPath();g.moveTo(-50,-420);g.lineTo(0,-480);g.lineTo(50,-420);g.moveTo(-50,-360);g.lineTo(0,-420);g.lineTo(50,-360);g.stroke();g.restore()}
 g.setTransform(1,0,0,1,0,0);wear(g,N,N,31,2600);return skin(c,true,false);
}
// Paint on the floor of a base.
function baseCoat(color,name){
 const W=2048,D=768,[c,g]=sheet(W,D),k='#'+new T.Color(color).getHexString();
 g.fillStyle='#0d0a22c4';g.fillRect(0,0,W,D);const f=g.createLinearGradient(0,0,0,D);f.addColorStop(0,k+'70');f.addColorStop(1,k+'14');g.fillStyle=f;g.fillRect(0,0,W,D);
 g.save();g.beginPath();g.rect(0,0,W,54);g.clip();for(let x=-60;x<W+60;x+=92){g.fillStyle=k;g.beginPath();g.moveTo(x,54);g.lineTo(x+46,54);g.lineTo(x+100,0);g.lineTo(x+54,0);g.fill()}g.restore();
 g.strokeStyle=k;g.lineWidth=14;g.strokeRect(7,7,W-14,D-14);g.strokeStyle='#ffffff80';g.lineWidth=4;g.strokeRect(30,74,W-60,D-104);
 g.globalAlpha=.2;lettering(g,name,W/2,D*.79,190,'#fff',null,W-300);g.globalAlpha=1;
 for(const s of [-1,1])for(let i=0;i<3;i++){g.globalAlpha=.75-i*.2;g.fillStyle=k;const x=W/2+s*(150+i*70);g.beginPath();g.moveTo(x,120+i*0);g.lineTo(x+s*34,120);g.lineTo(x+s*70,170);g.lineTo(x+s*34,220);g.lineTo(x,220);g.lineTo(x+s*36,170);g.fill()}g.globalAlpha=1;
 wear(g,W,D,color,1500);return skin(c,true,false);
}
// Large soft tints over the whole yard: dark by the walls, a wash of colour at each end.
function mood(X,Z){
 const N=1024,[c,g]=sheet(N,N),rand=dice(5);
 const f=g.createLinearGradient(0,0,0,N);f.addColorStop(0,'#35d6ff3a');f.addColorStop(.42,'#35d6ff00');f.addColorStop(.6,'#ff8a2b00');f.addColorStop(1,'#ff8a2b3a');g.fillStyle=f;g.fillRect(0,0,N,N);
 for(let i=0;i<90;i++){const x=rand()*N,y=rand()*N,q=30+rand()*130,p=g.createRadialGradient(x,y,0,x,y,q);p.addColorStop(0,rand()<.7?'#0c08222c':'#d9d2ff18');p.addColorStop(1,'#0c082200');g.fillStyle=p;g.fillRect(x-q,y-q,2*q,2*q)}
 for(const [x0,y0,x1,y1] of [[0,0,0,44],[0,N,0,N-44],[0,0,44,0],[N,0,N-44,0]]){const p=g.createLinearGradient(x0,y0,x1,y1);p.addColorStop(0,'#07041ac8');p.addColorStop(.35,'#07041a50');p.addColorStop(1,'#07041a00');g.fillStyle=p;g.fillRect(0,0,N,N)}
 return skin(c,true,false);
}
const hexes=`
 float cell(vec2 p){
  const vec2 s=vec2(1.,1.7320508);vec4 c=floor(vec4(p,p-vec2(.5,.8660254))/s.xyxy)+.5;
  vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);vec2 q=abs(dot(h.xy,h.xy)<dot(h.zw,h.zw)?h.xy:h.zw);
  return .5-max(dot(q,s*.5),q.x);
 }`;
// Energy fields: the faint one above the walls and the strong ones round the bases.
function field(more){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{time:{value:0},power:{value:1},size:{value:1},near:{value:0},reach:{value:1},...more},
  vertexShader:'attribute vec3 color;varying vec2 at;varying vec3 tint;varying float far;void main(){at=uv;tint=color;vec4 m=modelViewMatrix*vec4(position,1.);far=-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader:'uniform float time,power,size,tall,base,near,reach;varying vec2 at;varying vec3 tint;varying float far;'+hexes+`
  void main(){
   float e=cell(at/size),w=fwidth(at.x+at.y)/size,line=1.-smoothstep(.02,.05+w,e);line*=smoothstep(.5,.05,w);
   float y=at.y/tall,edge=pow(1.-y,3.)+.8*smoothstep(.94,1.,y);
   float wave=.5+.5*sin(at.y*.55-time*1.7+sin(at.x*.13+time*.4)*2.);
   float a=base*(.35+.65*wave)*(.16+line*1.5)+edge*base*1.2;
   a*=power*smoothstep(.4,3.,far)*mix(1.,smoothstep(reach,reach*.3,far),near);
   gl_FragColor=vec4(tint*a,1.);
   #include <colorspace_fragment>
  }`});
}

// --- the stadium -----------------------------------------------------------------------------
export function duelArt(scene,{X,Z,C,blocks,gates,racks,stations,pen,ranks=()=>violet}){
 const [plate,relief]=steelwork(),shine=mirror(),clock={value:0},cheer={value:.12};
 const metal=new T.MeshStandardMaterial({map:plate,bumpMap:relief,bumpScale:1.4,vertexColors:true,roughness:.5,metalness:.45,envMap:shine,envMapIntensity:.9});
 const neon=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const piles=new Map(),I=new T.Matrix4(),ink=new T.Color();
 // Drop a shape on the pile of one side of the stadium.
 function put(side,g,color,at=I,mat=metal){
  g=(g.index?g.toNonIndexed():g.clone()).applyMatrix4(at);const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2),k=new Float32Array(p.count*3);ink.set(color);
  for(let i=0;i<p.count;i++){const a=abs(n.getX(i)),b=abs(n.getY(i)),c=abs(n.getZ(i)),x=p.getX(i),y=p.getY(i),z=p.getZ(i);uv[i*2]=(a>b&&a>c?z:x)/4;uv[i*2+1]=(b>=a&&b>=c?z:y)/4;k[i*3]=ink.r;k[i*3+1]=ink.g;k[i*3+2]=ink.b}
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(k,3));
  for(const name of Object.keys(g.attributes))if(!['position','normal','uv','color'].includes(name))g.deleteAttribute(name);
  const id=side+(mat===neon?'+':'');if(!piles.has(id))piles.set(id,{mat,list:[]});piles.get(id).list.push(g);
 }
 const move=(x,y,z,turn=0,tilt=0,roll=0)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,turn,roll,'YXZ')).setPosition(x,y,z);
 const dark=0x2b2748,deep=0x3a3564,mid=0x655d98,pale=0xb8b2de,glowing=(side,g,color,at)=>put(side,g,color,at,neon);

 // Floor.
 const [ground,bumps,rough]=plating(),flat=(m,x0,x1,z0,z1,y,uv)=>{const g=new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-PI/2).translate((x0+x1)/2,y,(z0+z1)/2);if(uv){const p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,p.getX(i)/uv,-p.getZ(i)/uv)}const q=new T.Mesh(g,m);q.receiveShadow=true;q.matrixAutoUpdate=false;scene.add(q);return q};
 for(const t of [ground,bumps,rough])t.offset.set(.125,.125);
 flat(new T.MeshStandardMaterial({map:ground,bumpMap:bumps,bumpScale:1.1,roughnessMap:rough,roughness:.95,metalness:.25,envMap:shine,envMapIntensity:.85}),-X,X,-Z,Z,0,16);
 const coat=(map,layer,more={})=>new T.MeshStandardMaterial({map,transparent:true,depthWrite:false,roughness:.62,metalness:.05,polygonOffset:true,polygonOffsetFactor:-layer,polygonOffsetUnits:-layer*2,emissiveMap:more.emissive?map:null,...more});
 flat(coat(mood(X,Z),1),-X,X,-Z,Z,.006).renderOrder=1;
 flat(coat(emblem(),2,{emissive:0xffffff,emissiveIntensity:.3}),-15,15,C-15,C+15,.012).renderOrder=2;
 [-1,1].forEach((s,i)=>{const m=flat(coat(baseCoat(teams[i],i?'ORANGE':'BLUE'),2,{emissive:0xffffff,emissiveIntensity:.28}),-pen.x,pen.x,-(pen.z1-pen.z0)/2,(pen.z1-pen.z0)/2,.014);m.position.set(0,0,C+s*(pen.z0+pen.z1)/2);m.rotation.y=s>0?0:PI;m.updateMatrix();m.renderOrder=2});
 // Glowing lines: halfway, the lanes and the marks beside them.
 const line=(x0,x1,z0,z1,k,y=.022)=>glowing('mid',new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-PI/2),k,move((x0+x1)/2,y,(z0+z1)/2));
 for(const s of [-1,1]){
  line(min(s*15,s*X),max(s*15,s*X),C-.09,C+.09,violet);
  for(const k of [-1,1])line(k*46-.06,k*46+.06,min(s*4,s*(Z-14)),max(s*4,s*(Z-14)),s<0?teams[0]:teams[1]);
  for(let d=8;d<Z-14;d+=8)for(const k of [-1,1]){const w=d%24?1.1:2.6;line(k*46-w,k*46+w,C+s*d-.05,C+s*d+.05,0xffffff)}
 }

 // The four sides. In here x runs along the wall and z points into the yard.
 const sides=[{id:'s',at:[0,0,-Z],turn:0,long:2*X,color:teams[0]},{id:'n',at:[0,0,Z],turn:PI,long:2*X,color:teams[1]},{id:'w',at:[-X,0,0],turn:PI/2,long:2*Z,color:violet},{id:'e',at:[X,0,0],turn:-PI/2,long:2*Z,color:violet}];
 const glass=[],rows=9,rise=1.55,deepRow=2.1,rand=dice(99),people=[];
 const pylon=cut([[.12,0],[.12,24.6],[-.5,25.4],[-1.7,25.4],[-2.1,20],[-2.6,8],[-4.6,2.2],[-4.6,0]],1.5,.09,[[[-.9,9],[-1.3,18.5],[-1.75,18.5],[-1.95,9]]]).rotateY(-PI/2);
 for(const s of sides){
  const frame=move(...s.at,s.turn),on=(...a)=>frame.clone().multiply(move(...a)),n=7,L=s.long/n;
  // A solid back so nothing shines through between the panels.
  put(s.id,block(s.long+8,6.2,.6,.02),dark,on(0,3,-.75));
  for(let i=0;i<n;i++){
   const x0=(i-n/2)*L,w=(L-2.2)/4;
   put(s.id,block(L-1.5,1.05,.7,.1),dark,on(x0+L/2,.52,-.3));
   glowing(s.id,block(L-1.7,.1,.1,.03),s.color,on(x0+L/2,1.17,-.12));
   for(let j=0;j<4;j++){
    const x=x0+1.1+w*(j+.5),odd=(i+j)%3;
    put(s.id,block(w-.16,4.1,.36,.12),odd===1?deep:mid,on(x,3.38,-.26));
    if(odd===0){put(s.id,block(w-1.5,2.5,.12,.05),deep,on(x,3.5,-.07));for(let q=0;q<6;q++)put(s.id,block(w-1.9,.17,.16,.04),pale,on(x,2.6+q*.36,-.02,0,.5))}
    else if(odd===1){put(s.id,block(w-1.1,1.1,.12,.05),mid,on(x,4.45,-.06));glowing(s.id,block(w-2.4,.09,.06,.02),s.color,on(x,4.45,.02));for(const q of [-1,1])put(s.id,new T.CylinderGeometry(.11,.11,2.1,10),pale,on(x+q*(w/2-.75),2.75,-.05));put(s.id,block(1.4,1.2,.14,.05),dark,on(x,2.7,-.05));glowing(s.id,block(.16,.16,.05,.02),0x7dffb2,on(x+.42,3,.03))}
    else{for(const q of [-1,1])put(s.id,cut([[0,0],[1.5,0],[2.2,.9],[2.2,2.6],[1.5,3.2],[0,3.2]].map(([a,b])=>[a*w/7.2,b]),.14,.04),q>0?deep:dark,on(x+q*.12,1.8,-.06,q<0?PI:0))}
   }
   put(s.id,block(L-1.4,.5,.85,.12),pale,on(x0+L/2,5.78,-.3));
   for(const y of [6.55,6.95])put(s.id,tube([0,0,0],[L-1.5,0,0],.045,8),pale,on(x0+.75,y,-.45));
   for(let q=1;q<6;q++)put(s.id,new T.CylinderGeometry(.04,.05,.95,8),pale,on(x0+q*L/6,6.45,-.45));
   // The lattice that carries the lights on top.
   for(const [y,z] of [[24.9,-.7],[23.9,-.7],[24.4,-1.5]])put(s.id,tube([0,0,0],[L,0,0],.1,8),pale,on(x0,y,z));
   for(let q=0;q<14;q++){const u=x0+q*L/14,v=x0+(q+1)*L/14;put(s.id,tube([u,q%2?24.9:23.9,-.7],[v,q%2?23.9:24.9,-.7],.05,6),pale,frame);put(s.id,tube([u,q%2?24.9:24.4,q%2?-.7:-1.5],[v,q%2?24.4:24.9,q%2?-1.5:-.7],.045,6),pale,frame)}
   for(const q of [.25,.5,.75]){put(s.id,block(1.7,.5,.5,.1),dark,on(x0+L*q,24.1,-.25,0,.5));glowing(s.id,block(1.45,.3,.08,.03),0xf3ecff,on(x0+L*q,23.98,.02,0,.5))}
   glowing(s.id,block(L-1.6,.12,.12,.04),s.color,on(x0+L/2,25.05,-.55));
  }
  for(let i=0;i<=n;i++){const x=(i-n/2)*L;put(s.id,pylon,deep,on(x,0,-.02));put(s.id,block(1.9,1.5,.5,.12),dark,on(x,.75,-.06));put(s.id,block(1.75,.5,.5,.1),pale,on(x,6.1,-.05));put(s.id,block(1.75,.5,.5,.1),pale,on(x,16.5,-.05));glowing(s.id,block(.16,8.6,.08,.03),s.color,on(x,11.3,.12));glowing(s.id,block(.16,5.6,.08,.03),s.color,on(x,20.4,.12))}
  // Stands with people in them, behind the energy field.
  const from=-5,seatY=6.3;
  put(s.id,cut([[from+1.4,0],[from+1.4,seatY+.7],[from,seatY+.7],[from,seatY],...Array.from({length:rows},(_,r)=>[[from-r*deepRow,seatY+r*rise],[from-(r+1)*deepRow,seatY+r*rise]]).flat(),[from-rows*deepRow,seatY+rows*rise+5.5],[from-rows*deepRow-1.2,seatY+rows*rise+5.5],[from-rows*deepRow-1.2,0]],s.long+34,0).rotateY(-PI/2),dark,frame);
  for(let r=0;r<rows;r++){const y=seatY+r*rise,z=from-r*deepRow;put(s.id,block(s.long+33,.34,.6,.08),r%3===1?mid:deep,on(0,y+.52,z-1.5));glowing(s.id,block(s.long+33,.05,.04,.01),s.color,on(0,y+rise-.12,z-deepRow+.03));
   for(let x=-s.long/2-14;x<s.long/2+14;x+=1.35)if(rand()<.62)people.push([s,x+rand()*.4,y,z-1.35,rand(),rand()])}
  // A roof edge over the last rows.
  const topY=seatY+rows*rise+5.5,topZ=from-rows*deepRow;
  put(s.id,cut([[topZ-1.4,topY],[topZ+9.5,topY+2.6],[topZ+9.7,topY+3.2],[topZ-1.4,topY+1.5]],s.long+34,.08).rotateY(-PI/2),deep,frame);glowing(s.id,block(s.long+30,.16,.12,.04),s.color,on(0,topY+2.75,topZ+9.72));
  for(let i=-3;i<=3;i++)put(s.id,tube([i*L,topY-4,topZ+.2],[i*L,topY+2,topZ+7],.14,8),pale,frame);
  const pane=new T.PlaneGeometry(s.long,17.2,1,1).translate(0,14.9,-.22),uv=pane.attributes.uv;for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*s.long,uv.getY(i)*17.2);
  pane.applyMatrix4(frame);ink.set(s.color).lerp(new T.Color(0xb79bff),.45);pane.setAttribute('color',new T.BufferAttribute(new Float32Array(Array.from({length:4},()=>[ink.r,ink.g,ink.b]).flat()),3));glass.push(pane);
 }
 const barrier=field({tall:{value:17.2},base:{value:.085},size:{value:1.9}});
 const pane=new T.Mesh(mergeGeometries(glass),barrier);pane.matrixAutoUpdate=false;pane.renderOrder=4;scene.add(pane);

 // The crowd: small figures that sway, and jump when somebody goes down.
 const fan=(()=>{const parts=[new T.CylinderGeometry(.17,.23,.62,5,1,true).translate(0,.75,0),new T.IcosahedronGeometry(.18,0).translate(0,1.24,0),...[-1,1].map(s=>new T.CylinderGeometry(.055,.065,.5,3,1,true).translate(0,.25,0).rotateZ(-s*2.5).translate(s*.17,.98,0))],tint=[1,0,1,1];
  return mergeGeometries(parts.map((g,i)=>{g=g.index?g.toNonIndexed():g;const n=g.attributes.position.count;g.deleteAttribute('uv');g.setAttribute('part',new T.BufferAttribute(new Float32Array(n).fill(tint[i]),1));return g}))})();
 const cloth=new T.MeshLambertMaterial({color:0xffffff});
 cloth.onBeforeCompile=s=>{s.uniforms.beat=clock;s.uniforms.cheer=cheer;
  s.vertexShader='attribute float part;attribute vec2 mood;varying float skinny;varying float tone;uniform float beat,cheer;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   float hop=abs(sin(beat*(4.2+mood.x*2.)+mood.x*40.))*smoothstep(mood.y*.9,mood.y*.9+.25,cheer);transformed.y+=hop*.42;transformed.x+=sin(beat*1.3+mood.x*50.)*.05*transformed.y;skinny=1.-part;tone=mood.y;`);
  s.fragmentShader='varying float skinny;varying float tone;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.62,.36,.22),vec3(.95,.7,.52),tone),step(.5,skinny));')};
 const crowds=[],shirts=[0xffffff,0xd9d2ff,0x7b5cff,0xff5fa8,0xffd23a,0x59e0b0,0x4a4370,0x35d6ff,0xff8a2b],m4=new T.Matrix4();
 for(const s of sides){
  const mine=people.filter(p=>p[0]===s).sort((a,b)=>a[4]-b[4]),crowd=new T.InstancedMesh(fan.clone(),cloth,mine.length),mood=new Float32Array(mine.length*2),frame=move(...s.at,s.turn);
  mine.forEach(([,x,y,z,a,b],i)=>{const k=.92+a*.25;m4.copy(frame).multiply(move(x,y+.1,z,b*.6-.3)).scale(new T.Vector3(k,k,k));crowd.setMatrixAt(i,m4);mood[i*2]=a;mood[i*2+1]=b;
   ink.set(a<.36&&s.color!==violet?s.color:shirts[floor(b*997)%shirts.length]).multiplyScalar(.75+a*.3);crowd.setColorAt(i,ink)});
  crowd.geometry.setAttribute('mood',new T.InstancedBufferAttribute(mood,2));crowd.computeBoundingSphere();crowd.userData.full=mine.length;scene.add(crowd);crowds.push(crowd);
 }

 // Screens over both ends.
 const [board,pen2]=sheet(1536,512),news=skin(board,true,false),screen=new T.MeshBasicMaterial({map:news,toneMapped:false,fog:false});
 for(const s of sides.slice(0,2)){
  const frame=move(...s.at,s.turn),y=33.5,z=-9,W=54,H=18,on=(...a)=>frame.clone().multiply(move(...a));
  const q=new T.Mesh(new T.PlaneGeometry(W,H),screen);q.applyMatrix4(on(0,y,z+.62,0,.1));scene.add(q);
  put(s.id,block(W+2,H+2,1.1,.25),dark,on(0,y,z,0,.1));
  for(const k of [-1,1]){put(s.id,block(1,H+3,1.6,.2),pale,on(k*(W/2+1),y,z,0,.1));glowing(s.id,block(.18,H+1,.1,.04),s.color,on(k*(W/2+1),y,z+.86,0,.1));put(s.id,tube([k*20,18,-24],[k*20,y+7,z-.6],.45,10),pale,frame);put(s.id,tube([k*20,12,-14],[k*20,y-8,z-.4],.45,10),pale,frame);for(let i=0;i<4;i++)put(s.id,tube([k*20,16+i*4.6,-20.2+i*3],[k*20,18.6+i*4.6,-14.4+i*1.2],.18,8),pale,frame)}
  for(const k of [-1,1]){put(s.id,block(W+3.4,.9,1.6,.2),pale,on(0,y+k*(H/2+1),z,0,.1));glowing(s.id,block(W,.16,.1,.04),s.color,on(0,y+k*(H/2+1),z+.86+-k*.95,0,.1))}
  for(let i=-3;i<=3;i++){put(s.id,block(3.4,1.3,1.4,.2),dark,on(i*7.4,y+H/2+2.4,z-.6,0,.5));glowing(s.id,block(3,.9,.1,.04),0xfff3da,on(i*7.4,y+H/2+2.1,z+.12,0,.5))}
 }
 // "1V1" in solid letters over both stands.
 const lean=p=>p.map(([x,y])=>[x+y*.16,y]),one=lean([[0,0],[2.6,0],[2.6,8],[.9,8],[-1.3,6.3],[-1.3,4.3],[0,5.1]]),vee=lean([[2,0],[4.9,0],[7.3,8],[4.7,8],[3.5,3.2],[2.4,8],[-.4,8]]),signs=[];
 const word=[[one,-7.6],[vee,-3.9],[one,4.8]],letters=(d,b)=>mergeGeometries(word.map(([p,x])=>cut(p,d,b).translate(x,-4,0)));
 const swell=(p,k)=>{const cx=p.reduce((a,q)=>a+q[0],0)/p.length,cy=4;return p.map(([x,y])=>[cx+(x-cx)*(1+k*.9),cy+(y-cy)*(1+k*.42)])};
 const back=mergeGeometries(word.map(([p,x])=>cut(swell(p,.3),1.5,.2).translate(x,-4,-.95)));
 const goldy=new T.MeshStandardMaterial({color:gold,emissive:0xb06a00,emissiveIntensity:.55,roughness:.28,metalness:.35,envMap:shine,envMapIntensity:1.2,fog:false}),shade=new T.MeshStandardMaterial({color:0x1b1238,roughness:.5,metalness:.4,envMap:shine,fog:false});
 for(const s of sides.slice(2)){const g=new T.Group();g.add(new T.Mesh(letters(1.5,.22),goldy),new T.Mesh(back,shade));g.scale.setScalar(1.7);g.position.set(s.at[0]*1.1,36,C);g.rotation.y=s.turn;scene.add(g);signs.push(g)}

 // Light towers in the corners.
 const glare=(()=>{const [c,g]=sheet(128,128),f=g.createRadialGradient(64,64,0,64,64,64);f.addColorStop(0,'#fff');f.addColorStop(.18,'#fff6e0b0');f.addColorStop(.5,'#c8a4ff30');f.addColorStop(1,'#00000000');g.fillStyle=f;g.fillRect(0,0,128,128);return new T.SpriteMaterial({map:skin(c,true,false),blending:T.AdditiveBlending,depthWrite:false,fog:false,opacity:.85})})();
 for(const a of [-1,1])for(const b of [-1,1]){
  const id=b<0?'s':'n',x=a*(X+7),z=b*(Z+7),turn=Math.atan2(-a,-b),top=50;
  for(const [u,v] of [[-1.3,-1.3],[1.3,-1.3],[1.3,1.3],[-1.3,1.3]]){put(id,tube([x+u*1.6,0,z+v*1.6],[x+u*.7,top,z+v*.7],.2,8),pale)}
  for(let y=0;y<top;y+=4){const k=1.6-.9*y/top,q=1.6-.9*(y+4)/top;[[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]].forEach(([u,v,r,t],i)=>{put(id,tube([x+u*1.3*k,y,z+v*1.3*k],[x+r*1.3*q,y+4,z+t*1.3*q],.08,6),pale);put(id,tube([x+u*1.3*k,y,z+v*1.3*k],[x+r*1.3*k,y,z+t*1.3*k],.08,6),pale)})}
  const head=move(x,top+3,z,turn,.42);put(id,block(13,7.5,1,.25),dark,head);
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){put(id,lathe([[.95,0],[1.12,.35],[1.02,.4],[.8,.1]],20).rotateX(PI/2),pale,head.clone().multiply(move((i-2)*2.45,(j-1)*2.3,.45)));glowing(id,new T.CircleGeometry(.82,20),0xfff8ea,head.clone().multiply(move((i-2)*2.45,(j-1)*2.3,.62)))}
  const q=new T.Sprite(glare);q.scale.set(34,26,1);q.position.set(x-a*2,top+3,z-b*2);scene.add(q);
 }

 // The two stairs stand on closed steel bases with a lit edge.
 for(const b of blocks){
  const s=Math.sign(b.x0+b.x1),w=b.x1-b.x0,h=b.y1,a=Math.atan2(h,w),len=hypot(w,h),cx=(b.x0+b.x1)/2;
  put('mid',cut(s>0?[[b.x0+.08,-.02],[b.x1,-.02],[b.x1,h-.14]]:[[b.x0,-.02],[b.x1-.08,-.02],[b.x0,h-.14]],b.z1-b.z0-.1,.05),deep,move(0,0,C));
  for(const k of [-1,1]){
   const z=C+k*((b.z1-b.z0)/2+.02),up=(y,d=0)=>move(cx,h/2+y,z+k*d,0,0,s*a);
   put('mid',block(len-.1,.26,.16,.04),pale,up(-.12));glowing('mid',block(len-.4,.06,.05,.02),k<0?teams[0]:teams[1],up(-.12,.08));
   put('mid',cut(s>0?[[b.x0+1.5,.22],[b.x1-.35,.22],[b.x1-.35,h-.75]]:[[b.x0+.35,.22],[b.x1-1.5,.22],[b.x0+.35,h-.75]],.1,.03),mid,move(0,0,z-k*.02));
   put('mid',block(w-.1,.2,.18,.05),dark,move(cx,.1,z));
  }
  put('mid',block(.16,h-.2,3.7,.05),mid,move(s>0?b.x1-.02:b.x0+.02,h/2-.1,C));for(let i=0;i<4;i++)put('mid',block(.12,.14,2.7,.03),pale,move((s>0?b.x1:b.x0)+s*.05,.75+i*.42,C));
 }

 // The gate at the back of each base.
 [-1,1].forEach((s,i)=>{
  const k=teams[i],z=gates.z,frame=move(0,0,C+s*z,s>0?PI:0),on=(...a)=>frame.clone().multiply(move(...a)),w=gates.x;
  for(const q of [-1,1]){
   put('mid',block(2.2,9,1.9,.18),deep,on(q*w,4.5,0));put('mid',block(2.7,1.1,2.4,.16),dark,on(q*w,.55,0));put('mid',block(2.5,.5,2.2,.12),pale,on(q*w,8.1,0));
   put('mid',block(1.5,5.2,.2,.07),mid,on(q*w,4.6,.98));glowing('mid',block(.16,4.6,.08,.03),k,on(q*w,4.6,1.12));for(const r of [-1,1])glowing('mid',block(.08,6.4,.08,.02),k,on(q*w+r*1.02,4.6,.97));
   put('mid',tube([0,0,0],[0,6.4,0],.14,10),pale,on(q*w-q*1.45,1.1,-.4));put('mid',cut([[0,0],[2.6,0],[0,2.6]],.5,.06),mid,on(q*(w-1.1),7.2-.02,0,q>0?PI:0,0,q>0?-PI/2:-PI/2));
  }
  put('mid',cut([[-w-1.6,0],[-w-1.1,2.2],[-6.4,2.2],[-5.4,3.2],[5.4,3.2],[6.4,2.2],[w+1.1,2.2],[w+1.6,0]],1.6,.12),deep,on(0,8.3,0));
  put('mid',block(2*w-3,.35,1.9,.1),pale,on(0,8.5,0));for(const r of [-1,1])glowing('mid',block(w-7.5,.14,.08,.03),k,on(r*(w+6)/2,9.6,.84));
  const [c,g]=sheet(1024,256),name=i?'ORANGE':'BLUE',hex='#'+new T.Color(k).getHexString();
  g.fillStyle='#0a0720';g.fillRect(0,0,1024,256);const f=g.createLinearGradient(0,0,1024,0);f.addColorStop(0,hex+'00');f.addColorStop(.5,hex+'70');f.addColorStop(1,hex+'00');g.fillStyle=f;g.fillRect(0,0,1024,256);g.fillStyle='#ffffff10';for(let y=0;y<256;y+=6)g.fillRect(0,y,1024,2);
  lettering(g,name+' BASE',512,134,132,'#fff','#0a0720',720);for(const x of [62,962]){g.fillStyle=hex;star(g,x,128,58,20);g.fill()}
  const sign=new T.Mesh(new T.PlaneGeometry(10,2.5),new T.MeshBasicMaterial({map:skin(c,true,false),toneMapped:false}));sign.applyMatrix4(on(0,9.95,.83));scene.add(sign);
  put('mid',block(10.5,3,.2,.08),dark,on(0,9.95,.7));
  // Low rails round the armoury, so the base reads as a place.
  for(const q of [-1,1])for(const d of [pen.z0,pen.z1]){const p=move(q*pen.x,0,C+s*d);put('mid',block(.7,1.5,.7,.1),deep,p.clone().multiply(move(0,.75,0)));put('mid',block(.86,.2,.86,.06),pale,p.clone().multiply(move(0,1.56,0)));glowing('mid',block(.3,.7,.76,.02),k,p.clone().multiply(move(0,.85,0)));glowing('mid',block(.76,.7,.3,.02),k,p.clone().multiply(move(0,.85,0)))}
 });

 // Gun stands: a low plinth with the colour of the gun's rarity.
 const plinth=mergeGeometries([lathe([[1.16,0],[1.16,.05],[1.04,.11],[.86,.11],[.82,.07],[0,.07]],6).toNonIndexed(),...Array.from({length:6},(_,i)=>block(.2,.1,.34,.03).toNonIndexed().translate(0,.09,1.0).rotateY(i*PI/3+PI/6))].map(g=>{g=g.clone();g.computeVertexNormals();return g}));
 const stand=new T.InstancedMesh(plinth,new T.MeshStandardMaterial({color:0x4a4478,roughness:.42,metalness:.5,envMap:shine}),racks.length),halo=new T.InstancedMesh(mergeGeometries([new T.RingGeometry(.86,1.02,6,1,PI/6),new T.RingGeometry(.3,.36,24),new T.RingGeometry(1.24,1.29,48)]).rotateX(-PI/2),new T.MeshBasicMaterial({toneMapped:false}),racks.length);
 racks.forEach((r,i)=>{stand.setMatrixAt(i,move(r.x,0,r.z));halo.setMatrixAt(i,move(r.x,.125,r.z));halo.setColorAt(i,ink.set(ranks(r.index)))});
 stand.receiveShadow=true;for(const q of [stand,halo]){q.computeBoundingSphere();scene.add(q)}

 // Buttons that clear the builds, big in the yard and small in the bases.
 const resets=stations.filter(s=>s.kind==='reset'),stripes=(()=>{const [c,g]=sheet(512,64);g.fillStyle='#14121f';g.fillRect(0,0,512,64);g.fillStyle='#ffc61f';for(let x=-64;x<560;x+=64){g.beginPath();g.moveTo(x,64);g.lineTo(x+32,64);g.lineTo(x+64,0);g.lineTo(x+32,0);g.fill()}const t=skin(c);t.repeat.set(2,1);return t})();
 const red=new T.MeshStandardMaterial({color:0xff2f45,emissive:0xff1530,emissiveIntensity:.5,roughness:.22,metalness:.1,envMap:shine});
 for(const [g,m] of [[lathe([[1.12,0],[1.12,.1],[1,.2]],40),new T.MeshStandardMaterial({color:0x37325c,roughness:.45,metalness:.55,envMap:shine})],[new T.CylinderGeometry(.92,1,.16,40,1,true).translate(0,.27,0),new T.MeshStandardMaterial({map:stripes,roughness:.55,metalness:.1})],[lathe([[1,.2],[.94,.36],[.7,.38],[.66,.33],[0,.33]],40),new T.MeshStandardMaterial({color:0xc9c4ea,roughness:.3,metalness:.7,envMap:shine})],[lathe([[.6,.33],[.6,.46],[.54,.53],[.36,.585],[.001,.6]],40),red]]){
  const q=new T.InstancedMesh(g,m,resets.length);resets.forEach((s,i)=>{const k=s.button?1:.74;q.setMatrixAt(i,move(s.x,0,s.z).scale(new T.Vector3(k,k,k)))});q.castShadow=q.receiveShadow=true;q.computeBoundingSphere();scene.add(q);
 }
 // The full loadout: a crate made of light, turning over its pad.
 const kits=stations.filter(s=>s.kind==='kit'),crates=[],light=new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.2,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}),wire=new T.LineBasicMaterial({color:0xffe89a,transparent:true,opacity:.85,toneMapped:false});
 const chest=mergeGeometries([block(1.3,.6,.7,.05),block(1.34,.26,.74,.05).translate(0,.44,0),block(.14,.9,.8,.02).translate(-.4,.14,0),block(.14,.9,.8,.02).translate(.4,.14,0),block(.26,.24,.1,.02).translate(0,.26,.4)]),edges=mergeGeometries([[1.3,.6,.7,0],[1.34,.26,.74,.44]].map(([w,h,d,y])=>new T.EdgesGeometry(new T.BoxGeometry(w,h,d)).translate(0,y,0)));
 for(const s of kits){
  put('mid',lathe([[1.75,0],[1.75,.05],[1.6,.11],[1.32,.11],[1.28,.07],[0,.07]],40),deep,move(s.x,0,s.z));glowing('mid',new T.RingGeometry(1.34,1.56,48).rotateX(-PI/2),gold,move(s.x,.125,s.z));glowing('mid',new T.RingGeometry(.5,.56,40).rotateX(-PI/2),gold,move(s.x,.09,s.z));
  const g=new T.Group();g.add(new T.Mesh(chest,light),new T.LineSegments(edges,wire));g.scale.setScalar(.62);g.position.set(s.x,.6,s.z);scene.add(g);crates.push(g);
  const beam=new T.Mesh(new T.CylinderGeometry(1.2,.5,1.5,40,1,true).translate(0,.85,0),new T.MeshBasicMaterial({color:gold,transparent:true,opacity:.07,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));beam.position.set(s.x,0,s.z);scene.add(beam);
 }

 // Out in space: a ringed planet, a moon and rocks with crystals in them.
 const world=(seed,colors,bands)=>{const [c,g]=sheet(1024,512),rnd=dice(seed);const f=g.createLinearGradient(0,0,0,512);colors.forEach((k,i)=>f.addColorStop(i/(colors.length-1),k));g.fillStyle=f;g.fillRect(0,0,1024,512);
  if(bands)for(let y=0;y<512;y+=2){g.fillStyle=(sin(y*.09+sin(y*.031)*4)>0?'rgba(255,240,255,':'rgba(30,4,70,')+(.04+rnd()*.16)+')';g.fillRect(0,y,1024,2+rnd()*5)}
  for(let i=0;i<(bands?26:210);i++){const x=rnd()*1024,y=40+rnd()*430,r=(bands?14:4)+rnd()**3*(bands?60:44);g.fillStyle=bands?'#ffffff12':'#0a062030';g.beginPath();g.ellipse(x,y,r*(bands?2.6:1),r*(bands?.4:1),0,0,7);g.fill();if(!bands){g.strokeStyle='#ffffff24';g.lineWidth=2;g.beginPath();g.arc(x+1,y+1,r,.4,2.6);g.stroke()}}return skin(c,true,false)};
 const planet=new T.Group(),ball=new T.Mesh(new T.SphereGeometry(62,64,40),new T.MeshStandardMaterial({map:world(3,['#2b0f6b','#7a3bd6','#ff8fc8','#6b35c9','#23105c'],true),roughness:1,fog:false,emissive:0x2a1266,emissiveIntensity:.35}));
 const hoop=(()=>{const [c,g]=sheet(512,8),rnd=dice(17);for(let x=0;x<512;x++){g.fillStyle='rgba(235,205,255,'+(sin(x*.07)*.5+.5)*(.25+rnd()*.6)*min(1,x/40,(512-x)/60)+')';g.fillRect(x,0,1,8)}const geo=new T.RingGeometry(78,122,128,1),p=geo.attributes.position,u=geo.attributes.uv;for(let i=0;i<p.count;i++)u.setXY(i,(hypot(p.getX(i),p.getY(i))-78)/44,.5);return new T.Mesh(geo,new T.MeshBasicMaterial({map:skin(c,true,false),transparent:true,side:T.DoubleSide,depthWrite:false,fog:false}))})();
 const halo2=new T.Sprite(new T.SpriteMaterial({map:glare.map,color:0xa56bff,blending:T.AdditiveBlending,depthWrite:false,fog:false,opacity:.5}));halo2.scale.setScalar(190);
 hoop.rotation.x=PI/2-.32;planet.add(halo2,ball,hoop);planet.position.set(-165,128,255);planet.rotation.z=.35;scene.add(planet);
 const moon=new T.Mesh(new T.SphereGeometry(26,48,28),new T.MeshStandardMaterial({map:world(8,['#8d87b8','#b9b2dc','#77709f'],false),roughness:1,fog:false,emissive:0x1b1740,emissiveIntensity:.5}));moon.position.set(190,112,-240);scene.add(moon);
 const stone=dice(41),rocks=[];
 const lump=k=>{const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const w=1+.24*sin(v.x*2.6+k)*sin(v.y*3.1+k*2)+.13*sin(v.z*6.3+k*3)*sin(v.x*5.2)+.05*sin(v.y*13+v.z*11+k);p.setXYZ(i,v.x*w*1.25,v.y*w*(v.y<0?1.25:.55),v.z*w)}g.computeVertexNormals();return g};
 const grit=(()=>{const [c,g]=sheet(512,512),rnd=dice(23);g.fillStyle='#8d84b4';g.fillRect(0,0,512,512);for(let i=0;i<2600;i++){const x=rnd()*512,y=rnd()*512,q=2+rnd()**3*46;g.fillStyle=['#5b5288','#a79fce','#6f669c','#463e70'][i%4]+'38';g.beginPath();g.ellipse(x,y,q,q*.6,rnd()*3,0,7);g.fill()}for(let i=0;i<60;i++){let x=rnd()*512,y=rnd()*512;g.strokeStyle='#2a224c90';g.lineWidth=1+rnd()*2;g.beginPath();g.moveTo(x,y);for(let j=0;j<5;j++)g.lineTo(x+=rnd()*60-30,y+=rnd()*60-30);g.stroke()}return skin(c)})();
 const rockInk=new T.MeshStandardMaterial({map:grit,bumpMap:grit,bumpScale:5,roughness:.95,flatShading:true,fog:false}),gem=new T.MeshBasicMaterial({color:0xc48bff,toneMapped:false,fog:false});
 for(let i=0;i<12;i++){
  const a=i/12*TAU+stone()*.3,d=165+stone()*60,q=5+stone()*9,g=new T.Group();g.add(new T.Mesh(lump(i),rockInk));
  for(let j=0;j<5;j++){const c=new T.Mesh(new T.ConeGeometry(.09+stone()*.07,.45+stone()*.5,6).translate(0,.2,0),gem),t=stone()*TAU,r=.2+stone()*.5;c.position.set(cos(t)*r,.5,sin(t)*r);c.rotation.set(sin(t)*.5,0,-cos(t)*.5);g.add(c)}
  g.scale.setScalar(q);g.position.set(sin(a)*d,44+stone()*52,cos(a)*d);g.rotation.y=stone()*TAU;g.userData={y:g.position.y,k:stone()*9};scene.add(g);rocks.push(g);
 }

 for(const [,{mat,list}] of piles){const g=mergeGeometries(list);for(const q of list)q.dispose();g.computeBoundingSphere();const m=new T.Mesh(g,mat);m.matrixAutoUpdate=false;m.receiveShadow=mat===metal;scene.add(m)}

 // The score on the big screens.
 let printed='';
 function score(s){
  const key=JSON.stringify(s);if(key===printed)return;printed=key;
  const g=pen2,W=1536,H=512,css=['#35d6ff','#ff8a2b'];g.fillStyle='#0b0724';g.fillRect(0,0,W,H);
  [0,1].forEach(i=>{const f=g.createLinearGradient(i?W:0,0,W/2,0);f.addColorStop(0,css[i]+'d0');f.addColorStop(.75,css[i]+'22');f.addColorStop(1,css[i]+'00');g.fillStyle=f;g.beginPath();g.moveTo(i?W:0,0);g.lineTo(i?W/2+60:W/2+20,0);g.lineTo(i?W/2-20:W/2-60,H);g.lineTo(i?W:0,H);g.fill()});
  lettering(g,s.title,W/2,62,64,'#ffd23a','#0b0724',620);
  if(s.names)[0,1].forEach(i=>{const x=i?W*.79:W*.21;lettering(g,s.names[i],x,140,82,'#fff','#0b0724',560);lettering(g,String(s.points[i]),x,340,280,'#fff','#0b0724',400)});
  lettering(g,s.big,W/2,s.names?290:300,s.names?150:260,'#ffd23a','#0b0724',s.names?440:1300);if(s.small)lettering(g,s.small,W/2,s.names?410:450,54,'#fff','#0b0724',s.names?520:1300);
  g.fillStyle='#00000026';for(let y=0;y<H;y+=4)g.fillRect(0,y,W,1.4);news.needsUpdate=true;
 }
 score({title:'NOVA ARENA',big:'1V1',small:'BUILD  •  EDIT  •  WIN'});
 let time=0;
 return {score,
  quality({effects}){for(const c of crowds)c.count=floor(c.userData.full*({Low:.35,Medium:.65}[effects]??1))},
  // Everyone on their feet.
  roar(){cheer.value=1.25},
  update(dt){
   time+=dt;clock.value=time;cheer.value+=(.12-cheer.value)*(1-Math.exp(-dt*.55));
   barrier.uniforms.time.value=time;
   red.emissiveIntensity=.55+.3*sin(time*3.2);
   for(const c of crates){c.rotation.y=time*.7;c.position.y=.6+sin(time*1.8)*.05}
   signs.forEach((g,i)=>{g.position.y=36+sin(time*.7+i*2)*.7});
   planet.children[1].rotation.y=time*.008;for(const r of rocks){r.position.y=r.userData.y+sin(time*.22+r.userData.k)*1.6;r.rotation.y+=dt*.012}
  }};
}
