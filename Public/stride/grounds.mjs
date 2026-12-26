// The two arena maps: The Pit and the 1v1 yard. Everything you can bump into or
// shoot is a simple block or wedge, so collisions never touch a mesh, and each
// material is one draw call however large the map gets.
import * as T from '/vendor/three/three.module.min.js';
const V=T.Vector3,{abs,min,max,hypot,atan2,PI,sign}=Math,clamp=T.MathUtils.clamp;
export const H=3.05,LEDGE=12*H,WIDE=90,LONG=92;
// The hole is these four overlapping rectangles: half width, half length.
// Their edges sit on the build grid, so walls fit flush against the sides.
export const steps=[[62,40],[54,48],[46,56],[38,64]];
export const inHole=(x,z,gap=0)=>steps.some(([w,l])=>abs(x)<=w-gap&&abs(z)<=l-gap);
const outline=(()=>{
 const q=[[62,40],[54,40],[54,48],[46,48],[46,56],[38,56],[38,64]],back=q.slice().reverse();
 return [...q,...back.map(([x,z])=>[-x,z]),...q.map(([x,z])=>[-x,-z]),...back.map(([x,z])=>[x,-z])];
})();
// Everything solid around the hole.
const mass=(()=>{
 const list=[];
 for(const s of [-1,1])list.push([-38,38,s*64,s*LONG],[s*62,s*WIDE,-LONG,LONG]);
 for(const a of [-1,1])for(const b of [-1,1])for(const [x0,x1,z] of [[38,46,56],[46,54,48],[54,62,40]])list.push([a*x0,a*x1,b*z,b*LONG]);
 return list.map(([a,b,c,d])=>({x0:min(a,b),x1:max(a,b),z0:min(c,d),z1:max(c,d),y0:0,y1:LEDGE}));
})();
// Height of a shape's top at a point. Wedges climb along one axis.
export function topOf(s,x,z){
 if(!s.up)return s.y1;
 const k=s.up[0]==='x'?(clamp(x,s.x0,s.x1)-s.x0)/(s.x1-s.x0):(clamp(z,s.z0,s.z1)-s.z0)/(s.z1-s.z0);
 return s.y0+(s.y1-s.y0)*(s.up[1]>0?k:1-k);
}
// Highest shape under the feet. Walks up small steps, slides along the rest.
const BODY=.23,STEP=.36;
export function stand(shapes,p,before,ground){
 for(const s of shapes){
  if(p.x<=s.x0-BODY||p.x>=s.x1+BODY||p.z<=s.z0-BODY||p.z>=s.z1+BODY)continue;
  const top=topOf(s,p.x,p.z);
  if(before.y+1.39<s.y0)continue;
  if(top<=before.y+STEP){if(p.x>=s.x0&&p.x<=s.x1&&p.z>=s.z0&&p.z<=s.z1)ground=max(ground,top);continue}
  const e=1e-4;
  if(before.x<=s.x0-BODY+e)p.x=s.x0-BODY;
  else if(before.x>=s.x1+BODY-e)p.x=s.x1+BODY;
  else if(before.z<=s.z0-BODY+e)p.z=s.z0-BODY;
  else if(before.z>=s.z1+BODY-e)p.z=s.z1+BODY;
  else{
   const out=[p.x-s.x0,s.x1-p.x,p.z-s.z0,s.z1-p.z],i=out.indexOf(min(...out));
   if(i===0)p.x=s.x0-BODY;else if(i===1)p.x=s.x1+BODY;else if(i===2)p.z=s.z0-BODY;else p.z=s.z1+BODY;
  }
 }
 return ground;
}
// Where a line first enters a shape: distance and the face it met.
const normal=new V();
export function enter(s,o,d,far){
 let near=0,end=far,nx=0,ny=0,nz=0;
 const cut=(a,b,c,k)=>{
  const slope=a*d.x+b*d.y+c*d.z,gap=a*o.x+b*o.y+c*o.z-k;
  if(abs(slope)<1e-9)return gap<=0;
  const t=-gap/slope;
  if(slope<0){if(t>near){near=t;nx=a;ny=b;nz=c}}else if(t<end)end=t;
  return near<=end;
 };
 if(!cut(-1,0,0,-s.x0)||!cut(1,0,0,s.x1)||!cut(0,0,-1,-s.z0)||!cut(0,0,1,s.z1)||!cut(0,-1,0,-s.y0))return null;
 if(s.up){
  const along=s.up[0]==='x',run=along?s.x1-s.x0:s.z1-s.z0,m=(s.y1-s.y0)/run*s.up[1],l=hypot(m,1);
  const base=s.up[1]>0?s.y0:s.y1,from=along?s.x0:s.z0;
  if(!cut(along?-m/l:0,1/l,along?0:-m/l,(base-m*from)/l))return null;
 }else if(!cut(0,1,0,s.y1))return null;
 return near>0&&(nx||ny||nz)?{t:near,n:normal.set(nx,ny,nz)}:null;
}
function tracer(shapes,floor=true){
 return (o,d,far)=>{
  let best=far,n=null;
  for(const s of shapes){const h=enter(s,o,d,best);if(h&&h.t<best){best=h.t;n=h.n.clone()}}
  if(floor&&d.y<0&&-o.y/d.y<best&&o.y>0){best=-o.y/d.y;n=new V(0,1,0)}
  return n&&{point:o.clone().addScaledVector(d,best),normal:n,distance:best};
 };
}

// --- drawing ---------------------------------------------------------------------------------
const canvas=(w,h,paint)=>{const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);return c};
function surface(c,period,options={}){
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=8;
 const {basic,...rest}=options,m=basic?new T.MeshBasicMaterial({map,...rest}):new T.MeshLambertMaterial({map,...rest});
 m.userData.period=period;return m;
}
// One bevelled tile: dark seam, lit top edge, softer middle.
function tile(g,x,y,s,color,seam,depth=.2){
 const c=new T.Color(color),tone=k=>c.clone().multiplyScalar(k).getStyle(),e=s*.055;
 g.fillStyle=seam;g.fillRect(x,y,s,s);
 g.fillStyle=tone(1-depth);g.fillRect(x+1.5,y+1.5,s-3,s-3);
 g.fillStyle=tone(1+depth);g.beginPath();g.moveTo(x+1.5,y+1.5);g.lineTo(x+s-1.5,y+1.5);g.lineTo(x+s-1.5-e,y+1.5+e);g.lineTo(x+1.5+e,y+s-1.5-e);g.lineTo(x+1.5,y+s-1.5);g.fill();
 const f=g.createLinearGradient(x,y,x+s*.35,y+s);f.addColorStop(0,tone(1.03));f.addColorStop(1,tone(.93));
 g.fillStyle=f;g.fillRect(x+1.5+e,y+1.5+e,s-3-2*e,s-3-2*e);
}
// Collects flat faces per material and turns each pile into one mesh.
function mason(scene){
 const piles=new Map();
 const pile=m=>{if(!piles.has(m))piles.set(m,{p:[],n:[],u:[],i:[]});return piles.get(m)};
 function face(m,a,b,c,d,uv){
  const q=pile(m),k=q.p.length/3,n=new V().subVectors(b,a).cross(new V().subVectors(d,a)).normalize();
  for(const v of [a,b,c,d]){q.p.push(v.x,v.y,v.z);q.n.push(n.x,n.y,n.z)}
  q.u.push(...uv);q.i.push(k,k+1,k+2,k,k+2,k+3);
 }
 const v=(x,y,z)=>new V(x,y,z);
 const api={
  // Faces take their texture from where they stand, so neighbours line up.
  side(m,x0,z0,x1,z1,y0,y1){
   const t=m.userData.period||4,l=hypot(x1-x0,z1-z0),along=abs(x1-x0)>abs(z1-z0),s=along?x0:z0,g=along?sign(x1-x0):sign(z1-z0);
   face(m,v(x0,y0,z0),v(x1,y0,z1),v(x1,y1,z1),v(x0,y1,z0),[s/t,y0/t,(s+g*l)/t,y0/t,(s+g*l)/t,y1/t,s/t,y1/t]);
  },
  flat(m,x0,x1,z0,z1,y){const t=m.userData.period||4;face(m,v(x0,y,z1),v(x1,y,z1),v(x1,y,z0),v(x0,y,z0),[x0/t,-z1/t,x1/t,-z1/t,x1/t,-z0/t,x0/t,-z0/t])},
  box(m,s,top=m){
   const {x0,x1,y0,y1,z0,z1}=s;
   if(s.up){
    const h=(x,z)=>topOf(s,x,z),t=top.userData.period||4;
    face(top,v(x0,h(x0,z1),z1),v(x1,h(x1,z1),z1),v(x1,h(x1,z0),z0),v(x0,h(x0,z0),z0),[x0/t,-z1/t,x1/t,-z1/t,x1/t,-z0/t,x0/t,-z0/t]);
    const p=m.userData.period||4,wall=(a,b,c,d)=>face(m,v(a,y0,b),v(c,y0,d),v(c,max(y0+.001,h(c,d)),d),v(a,max(y0+.001,h(a,b)),b),[(a+b)/p,y0/p,(c+d)/p,y0/p,(c+d)/p,h(c,d)/p,(a+b)/p,h(a,b)/p]);
    wall(x0,z1,x1,z1);wall(x1,z0,x0,z0);wall(x0,z0,x0,z1);wall(x1,z1,x1,z0);return s;
   }
   api.side(m,x0,z1,x1,z1,y0,y1);api.side(m,x1,z0,x0,z0,y0,y1);api.side(m,x0,z0,x0,z1,y0,y1);api.side(m,x1,z1,x1,z0,y0,y1);
   api.flat(top,x0,x1,z0,z1,y1);
   if(y0>.1)face(m,v(x0,y0,z0),v(x1,y0,z0),v(x1,y0,z1),v(x0,y0,z1),[0,0,1,0,1,1,0,1]);
   return s;
  },
  // A picture hung in the air, facing the way `turn` points.
  sign(m,x,y,z,w,h,turn){
   const r=new V(Math.cos(turn),0,-Math.sin(turn)).multiplyScalar(w/2),o=v(x,y,z),u=v(0,h/2,0);
   face(m,o.clone().sub(r).sub(u),o.clone().add(r).sub(u),o.clone().add(r).add(u),o.clone().sub(r).add(u),[0,0,1,0,1,1,0,1]);
  },
  finish(shadows){
   for(const [m,q] of piles){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));g.setIndex(q.i);
    const mesh=new T.Mesh(g,m);mesh.receiveShadow=!!shadows&&!m.isMeshBasicMaterial;mesh.matrixAutoUpdate=false;scene.add(mesh);
   }
  }
 };
 return api;
}
const flatInk=(color,more={})=>new T.MeshBasicMaterial({color,...more});
const heavy='italic 900 ',face_='"Burbank","Inter","Arial Black",Impact,sans-serif';
function words(g,text,x,y,size,fill,edge,width){
 g.font=heavy+size+'px '+face_;g.textAlign='center';g.textBaseline='middle';
 while(width&&g.measureText(text).width>width&&size>10){size-=2;g.font=heavy+size+'px '+face_}
 g.lineJoin='round';if(edge){g.lineWidth=size*.17;g.strokeStyle=edge;g.strokeText(text,x,y)}
 g.fillStyle=fill;g.fillText(text,x,y);
}
function poster(w,h,paint){
 const c=canvas(w,h,paint),map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return {material:new T.MeshBasicMaterial({map,transparent:true,fog:false}),redraw(fn){fn(c.getContext('2d'),w,h);map.needsUpdate=true}};
}
function frame(g,w,h,a,b,edge='#0b0d18'){
 g.clearRect(0,0,w,h);g.fillStyle=edge;g.beginPath();g.roundRect(0,0,w,h,26);g.fill();
 const f=g.createLinearGradient(0,0,w*.3,h);f.addColorStop(0,a);f.addColorStop(1,b);g.fillStyle=f;g.beginPath();g.roundRect(14,14,w-28,h-28,16);g.fill();
 g.save();g.clip();g.fillStyle='#ffffff14';for(let x=-h;x<w;x+=92){g.beginPath();g.moveTo(x,h);g.lineTo(x+h*.6,0);g.lineTo(x+h*.6+36,0);g.lineTo(x+36,h);g.fill()}g.restore();
}
// Glowing rings under every gun, station and pad, drawn together.
function rings(scene,spots,radius,color){
 const mesh=new T.InstancedMesh(new T.RingGeometry(radius*.88,radius,40).rotateX(-PI/2),flatInk(color,{toneMapped:false}),spots.length),m=new T.Matrix4();
 spots.forEach(([x,y,z],i)=>mesh.setMatrixAt(i,m.makeTranslation(x,y+.03,z)));mesh.frustumCulled=false;scene.add(mesh);return mesh;
}
// What each station does, floating above it.
const labels={kit:['FULL LOADOUT','#ffe45c'],reset:['RESET BUILDS','#ff6d8a'],lift:['BACK UP','#7df6ff']},prints=new Map();
function label(scene,{kind,x,y,z}){
 if(!prints.has(kind)){const [text,color]=labels[kind],{material}=poster(512,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#0b1020e0';g.beginPath();g.roundRect(6,10,w-12,h-20,24);g.fill();g.lineWidth=6;g.strokeStyle=color;g.stroke();words(g,text,w/2,h*.53,62,'#fff','#11131f',w-50)});prints.set(kind,new T.SpriteMaterial({map:material.map,fog:false,depthWrite:false}))}
 const s=new T.Sprite(prints.get(kind));s.scale.set(3,.75,1);s.position.set(x,y+2.35,z);scene.add(s);return s;
}
// Keep the camera out of the scenery: slide it in along the line of sight.
function keeper(trace,plates=[]){
 const dir=new V();
 return (camera,aim)=>{
  dir.subVectors(camera.position,aim);const far=dir.length();if(far<.01)return;dir.divideScalar(far);
  // Labels step aside once you stand under them.
  for(const p of plates)p.visible=p.position.distanceToSquared(camera.position)>36;
  const hit=trace(aim,dir,far+.25);if(hit)camera.position.copy(aim).addScaledVector(dir,max(.05,hit.distance-.25));
 };
}
const guns=[0,1,2,3,4,5,6,7],more=[8,9,10,11,12,16,17,18,19];

// --- The Pit ---------------------------------------------------------------------------------
// A side of the deck: `along` runs beside the hole, `out` away from it.
const sides=[{edge:64,at:(a,b)=>[a,b],turn:PI},{edge:62,at:(a,b)=>[b,-a],turn:-PI/2},{edge:64,at:(a,b)=>[-a,-b],turn:0},{edge:62,at:(a,b)=>[-b,a],turn:PI/2}];
export const pitPlan=(()=>{
 const racks=[],stations=[],pads=[],blocks=[],lifts=[];
 for(const s of sides){
  const at=(a,b,y=LEDGE)=>{const [x,z]=s.at(a,s.edge+b);return [x,y,z]};
  guns.forEach((index,i)=>{const [x,y,z]=at((i<4?-16.5+i*3.5:6+(i-4)*3.5),10);racks.push({x,y,z,index})});
  more.forEach((index,i)=>{const [x,y,z]=at((i<4?-18.25+i*3.5:7.75+(i-4)*3.5),14);racks.push({x,y,z,index})});
  {const [x,y,z]=at(0,13);stations.push({kind:'kit',x,y,z})}
  for(const k of [-1,1]){pads.push(at(k*25,6));
   const [ax,,az]=at(k*7,2.4);blocks.push({x0:ax-.7,x1:ax+.7,z0:az-.7,z1:az+.7,y0:LEDGE,y1:LEDGE+7.4,arch:true})}
  const [x,z]=s.at(0,s.edge-3);lifts.push([x,0,z]);stations.push({kind:'lift',x,y:0,z});
 }
 // Raised corners with a ramp, for the heavy guns.
 for(const a of [-1,1])for(const b of [-1,1]){
  const box=(x0,x1,z0,z1,more)=>blocks.push({x0:min(a*x0,a*x1),x1:max(a*x0,a*x1),z0:min(b*z0,b*z1),z1:max(b*z0,b*z1),y0:LEDGE,y1:LEDGE+H,...more});
  box(76,WIDE,78,LONG,{deck:true});box(68,76,82,88,{up:['x',a],ramp:true});
  racks.push({x:a*82,y:LEDGE+H,z:b*82,index:6},{x:a*82,y:LEDGE+H,z:b*87,index:7});
  box(WIDE-3,WIDE,56,60,{y1:LEDGE+9});box(44,48,LONG-3,LONG,{y1:LEDGE+9});
 }
 return {racks,stations,pads,blocks,lifts};
})();
export const pitSpawn=i=>{const s=sides[(i%12)%4],[x,z]=s.at([0,-4,4][Math.floor((i%12)/4)],s.edge+19);return [x,LEDGE,z,s.turn]};
export function pitMap(scene,builds){
 const shapes=[...mass,...pitPlan.blocks,
  {x0:WIDE,x1:WIDE+4,z0:-LONG-4,z1:LONG+4,y0:0,y1:LEDGE+16},{x0:-WIDE-4,x1:-WIDE,z0:-LONG-4,z1:LONG+4,y0:0,y1:LEDGE+16},
  {x0:-WIDE,x1:WIDE,z0:LONG,z1:LONG+4,y0:0,y1:LEDGE+16},{x0:-WIDE,x1:WIDE,z0:-LONG-4,z1:-LONG,y0:0,y1:LEDGE+16}];
 const trace=tracer(shapes),limit=LONG,blocks=pitPlan.blocks;
 const terrain=(r,before)=>{
  const p=r.pos;
  if(before.y>=LEDGE-.05){
   const x=clamp(p.x,.3-WIDE,WIDE-.3),z=clamp(p.z,.3-LONG,LONG-.3);p.x=x;p.z=z;
   const ground=stand(blocks,p,before,inHole(p.x,p.z)?0:LEDGE);
   return ground;
  }
  if(!inHole(p.x,p.z,.25)){
   // Slide along the wall, one axis at a time.
   if(inHole(before.x,p.z,.25))p.x=before.x;
   else if(inHole(p.x,before.z,.25))p.z=before.z;
   else{let best=Infinity,bx=0,bz=0;for(const [w,l] of steps){const x=clamp(p.x,.25-w,w-.25),z=clamp(p.z,.25-l,l-.25),d=hypot(x-p.x,z-p.z);if(d<best){best=d;bx=x;bz=z}}p.x=bx;p.z=bz}
  }
  return 0;
 };
 builds.terrain=terrain;
 builds.anchor=()=>false;
 builds.forbid=p=>{
  const gap=p.type===0?0:2,edge=p.type===0?2:0;
  const fits=p.type===0?(p.dx?inHole(abs(p.x),abs(p.z)+edge):inHole(abs(p.x)+edge,abs(p.z))):inHole(abs(p.x)+gap,abs(p.z)+gap);
  return p.y>LEDGE-3*H?'Too close to the deck':fits?'':'Drop into the pit to build';
 };

 const m=mason(scene),seam='#4b2508';
 const amber=surface(canvas(512,512,g=>{for(let i=0;i<4;i++)tile(g,(i%2)*256,(i>>1)*256,256,i%3?'#f59a17':'#fba524',seam,.17)}),8);
 const deck=surface(canvas(1024,1024,g=>{
  const lilac=['11110011','11100001','11000001','00001111','00011111','10011110','11000000','11100011'];
  for(let y=0;y<8;y++)for(let x=0;x<8;x++)lilac[y][x]==='1'?tile(g,x*128,y*128,128,(x+y)%2?'#96a6e6':'#a4b3ee','#5563a0',.09):tile(g,x*128,y*128,128,(x+y)%2?'#f3991c':'#fba72b',seam,.13);
 }),32);
 const floor=surface(canvas(512,512,g=>{for(let i=0;i<4;i++)tile(g,(i%2)*256,(i>>1)*256,256,i%3?'#2f86ff':'#ff9f1c',i%3?'#123c8a':seam,.14)}),16);
 const walls=surface(canvas(512,512,g=>{for(let i=0;i<4;i++)tile(g,(i%2)*256,(i>>1)*256,256,i%3?'#58b8ff':'#4cadfa','#2b7fcf',.07)}),8);
 const black=flatInk(0x10121c),rail=flatInk(0xffd54a,{toneMapped:false}),metal=surface(canvas(128,128,g=>tile(g,0,0,128,'#39405c','#171a28',.25)),4);
 m.flat(floor,-62,62,-64,64,0);
 const mid=LEDGE-4*H;
 outline.forEach(([x0,z0],i)=>{
  const [x1,z1]=outline[(i+1)%outline.length];
  // Wound so that the walls face into the hole.
  m.side(walls,x0,z0,x1,z1,0,mid);m.side(black,x0,z0,x1,z1,mid,mid+.5);m.side(amber,x0,z0,x1,z1,mid+.5,LEDGE-.45);m.side(black,x0,z0,x1,z1,LEDGE-.45,LEDGE);
  const long=abs(x1-x0)>abs(z1-z0),out=long?sign(z0):sign(x0),e=.7;
  if(long)m.flat(black,min(x0,x1)-(e),max(x0,x1)+e,min(z0,z0+out*e),max(z0,z0+out*e),LEDGE+.02);
  else m.flat(black,min(x0,x0+out*e),max(x0,x0+out*e),min(z0,z1)-e,max(z0,z1)+e,LEDGE+.022);
 });
 for(const s of mass)m.flat(deck,s.x0,s.x1,s.z0,s.z1,LEDGE);
 // The box walls around the deck.
 for(const s of [-1,1]){
  const t=LEDGE+13,a=s*WIDE,b=s*LONG;
  s>0?m.side(amber,a,-LONG,a,LONG,LEDGE,t):m.side(amber,a,LONG,a,-LONG,LEDGE,t);s>0?m.side(amber,WIDE,b,-WIDE,b,LEDGE,t):m.side(amber,-WIDE,b,WIDE,b,LEDGE,t);
  m.box(black,{x0:min(a,a+s*4),x1:max(a,a+s*4),z0:-LONG-4,z1:LONG+4,y0:t,y1:t+.7});m.box(black,{x0:-WIDE,x1:WIDE,z0:min(b,b+s*4),z1:max(b,b+s*4),y0:t,y1:t+.7});
 }
 for(const b of blocks)b.arch?m.box(black,b):b.ramp?m.box(metal,b,metal):m.box(amber,b,deck);
 const stats=poster(1024,384,()=>{});
 const boards=[
  poster(1024,384,(g,w,h)=>{frame(g,w,h,'#ff9d1e','#e2561a');words(g,'THE PIT',w/2,h*.4,190,'#fff','#11131f',w-90);words(g,'FREE FOR ALL',w/2,h*.77,74,'#ffe95c','#11131f',w-90)}),
  stats,
  poster(1024,384,(g,w,h)=>{frame(g,w,h,'#2f8dff','#4336d6');words(g,'GRAB YOUR GUNS',w/2,h*.36,120,'#fff','#11131f',w-90);words(g,'WALK UP • PICK UP • DROP IN',w/2,h*.73,56,'#8ff4ff','#11131f',w-90)}),
  poster(1024,384,(g,w,h)=>{frame(g,w,h,'#9a4bff','#4b1fb0');words(g,'NO DAMAGE UP HERE',w/2,h*.36,104,'#fff','#11131f',w-90);words(g,'THE FIGHT IS DOWN BELOW',w/2,h*.73,58,'#ffd6ff','#11131f',w-90)}),
 ];
 const combatSign=poster(1024,192,(g,w,h)=>{frame(g,w,h,'#ff3d3d','#c0123c');words(g,'! COMBAT ZONE !',w/2,h*.54,112,'#fff','#2a0410',w-80)});
 const arrows=poster(512,512,(g,w,h)=>{g.clearRect(0,0,w,h);for(let i=0;i<3;i++){g.globalAlpha=1-i*.22;g.fillStyle='#fff';const y=70+i*140;g.beginPath();g.moveTo(96,y);g.lineTo(256,y+110);g.lineTo(416,y);g.lineTo(416,y+52);g.lineTo(256,y+162);g.lineTo(96,y+52);g.fill()}});
 const veil=new T.MeshBasicMaterial({color:0xff5a4a,transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false});
 sides.forEach((s,i)=>{
  const [bx,bz]=s.at(0,(i%2?WIDE:LONG)-.25);m.sign(boards[i].material,bx,LEDGE+7,bz,26,9.75,s.turn);
  const [ax,az]=s.at(0,s.edge+2.4),wide=i%2===0;
  m.box(black,{x0:ax-(wide?7.7:.7),x1:ax+(wide?7.7:.7),z0:az-(wide?.7:7.7),z1:az+(wide?.7:7.7),y0:LEDGE+5.2,y1:LEDGE+7.6});
  const n=[0,.74];for(const f of [1,-1]){const [sx,sz]=s.at(0,s.edge+2.4+f*n[1]);m.sign(combatSign.material,sx,LEDGE+6.4,sz,12.4,2.3,f>0?s.turn+PI:s.turn)}
  const [vx,vz]=s.at(0,s.edge+2.4);m.sign(veil,vx,LEDGE+2.6,vz,12.6,5.2,s.turn);
  for(const k of [-20,0,20]){const [px,pz]=s.at(k,s.edge-.06);m.sign(arrows.material,px,LEDGE-6.6,pz,7,7,s.turn)}
 });
 // Launch pads on the deck and the way back up at the bottom.
 const pad=poster(256,256,(g)=>{g.fillStyle='#0c1020';g.beginPath();g.arc(128,128,126,0,7);g.fill();g.lineWidth=14;g.strokeStyle='#52f3ff';g.beginPath();g.arc(128,128,108,0,7);g.stroke();g.fillStyle='#52f3ff';for(let i=0;i<4;i++){g.save();g.translate(128,128);g.rotate(i*PI/2);g.beginPath();g.moveTo(0,-88);g.lineTo(30,-48);g.lineTo(-30,-48);g.fill();g.restore()}});
 pad.material.fog=true;
 for(const [x,y,z] of [...pitPlan.pads,...pitPlan.lifts])m.flat(Object.assign(pad.material,{userData:{period:1}}),x-1.5,x+1.5,z-1.5,z+1.5,y+.05);
 m.finish(true);
 // The pad picture covers one pad, so its texture must follow the pad.
 fitPads(scene,pad.material);
 rings(scene,pitPlan.racks.map(r=>[r.x,r.y,r.z]),1.15,0x7df6ff);rings(scene,pitPlan.stations.map(r=>[r.x,r.y,r.z]),1.75,0xffe45c);
 const beams=new T.InstancedMesh(new T.CylinderGeometry(1.5,1.5,9,24,1,true).translate(0,4.5,0),new T.MeshBasicMaterial({color:0x58f0ff,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),4),mat=new T.Matrix4();
 pitPlan.lifts.forEach(([x,y,z],i)=>beams.setMatrixAt(i,mat.makeTranslation(x,y,z)));beams.frustumCulled=false;scene.add(beams);
 const show=s=>stats.redraw((g,w,h)=>{
  frame(g,w,h,'#16b38c','#0b5d79');words(g,'YOUR STATS',w/2,78,84,'#fff','#11131f');
  [['ELIMS',s.kills],['OUTS',s.deaths],['STREAK',s.streak],['BEST',s.best]].forEach(([a,b],i)=>{const x=w*(i+.5)/4;words(g,String(b),x,212,118,'#ffe95c','#11131f',230);words(g,a,x,312,46,'#d8fff6','#11131f')});
 });
 show({kills:0,deaths:0,streak:0,best:0});
 const plates=pitPlan.stations.map(s=>label(scene,s));
 const wasIn=new WeakSet();
 return {name:'pit',limit,trace,racks:pitPlan.racks,stations:pitPlan.stations,floorHit:trace,spawn:i=>[...pitSpawn(i)],protect:keeper(trace,plates),show,
  // Up on the deck nobody can be hurt, and nobody can shoot down either.
  safe:p=>p.y>LEDGE-1.5,
  constrain(r){
   // Step on a launch pad and it throws you out over the pit.
   const on=pitPlan.pads.find(([x,y,z])=>hypot(r.pos.x-x,r.pos.z-z)<1.35&&abs(r.pos.y-y)<.1);
   if(!on){wasIn.delete(r);return}
   if(wasIn.has(r)||!r.grounded)return;wasIn.add(r);
   const l=hypot(on[0],on[2]);r.grounded=false;r.vy=13;r.vel.set(-on[0]/l*13,0,-on[2]/l*13);return 'launch';
  }};
}
function fitPads(scene,material){
 scene.traverse(o=>{if(o.material!==material)return;const uv=o.geometry.attributes.uv;for(let i=0;i<uv.count;i+=4)[[0,0],[1,0],[1,1],[0,1]].forEach(([u,v],k)=>uv.setXY(i+k,u,v));uv.needsUpdate=true});
}

// The yard is centred on a square of the build grid, so its two stairs line up
// with everything players place.
// --- 1v1 -------------------------------------------------------------------------------------
export const YARD={x:98,z:100,spawn:38,mid:2,ramp:{near:2,far:6,half:2,high:H}};
export const duelPlan=(()=>{
 const racks=[],stations=[],c=YARD.mid;
 for(const s of [-1,1]){
  guns.forEach((index,i)=>racks.push({x:s*(i<4?-14.5+i*3.2:4.9+(i-4)*3.2),y:0,z:c+s*34,index}));
  more.forEach((index,i)=>racks.push({x:s*(i<4?-16.1+i*3.2:4.9+(i-4)*3.2),y:0,z:c+s*30.6,index}));
  stations.push({kind:'kit',x:0,y:0,z:c+s*33},{kind:'reset',x:s*19,y:0,z:c+s*34},{kind:'reset',x:s*9.5,y:0,z:c,button:true});
 }
 const {near,far,half,high}=YARD.ramp;
 return {racks,stations,blocks:[1,-1].map(s=>({x0:min(s*near,s*far),x1:max(s*near,s*far),z0:c-half,z1:c+half,y0:0,y1:high,up:['x',s]}))};
})();
export const duelSpawn=i=>[0,0,YARD.mid+(i%2?YARD.spawn:-YARD.spawn),i%2?PI:0];
export function duelMap(scene,builds){
 const {x:X,z:Z,mid:C}=YARD,blocks=duelPlan.blocks,shapes=[...blocks,
  {x0:X,x1:X+4,z0:-Z-4,z1:Z+4,y0:0,y1:40},{x0:-X-4,x1:-X,z0:-Z-4,z1:Z+4,y0:0,y1:40},{x0:-X,x1:X,z0:Z,z1:Z+4,y0:0,y1:40},{x0:-X,x1:X,z0:-Z-4,z1:-Z,y0:0,y1:40}];
 const trace=tracer(shapes);
 builds.terrain=(r,before)=>{const p=r.pos;p.x=clamp(p.x,.3-X,X-.3);p.z=clamp(p.z,.3-Z,Z-.3);return stand(blocks,p,before,0)};
 // Builds may hang off the two stairs.
 builds.anchor=p=>blocks.some(b=>p.x>=b.x0-2&&p.x<=b.x1+2&&abs(p.z-C)<=4&&p.y<=max(topOf(b,p.x-2,p.z),topOf(b,p.x+2,p.z))+.01);
 builds.forbid=p=>abs(p.x)>X-2||abs(p.z)>Z-2?'Edge of the map':abs(p.x)<24&&abs(abs(p.z-C)-34)<=6?'Keep the gun racks clear':p.type>1&&p.y===0&&p.z===C&&abs(p.x)===4?'The stairs are here':p.y>14*H?'Too high':'';
 const m=mason(scene);
 const floor=surface(canvas(1024,1024,g=>{
  for(let y=0;y<4;y++)for(let x=0;x<4;x++)tile(g,x*256,y*256,256,(x+y)%2?'#a9a3cf':'#b4aed8','#7a739f',.05);
  g.strokeStyle='#ffffff26';g.lineWidth=2;for(let y=0;y<4;y++)for(let x=0;x<4;x++)g.strokeRect(x*256+34,y*256+34,188,188);
 }),16);
 const steel=surface(canvas(512,512,g=>{
  g.fillStyle='#8b93ab';g.fillRect(0,0,512,512);
  for(let i=0;i<4;i++){const y=i*128,f=g.createLinearGradient(0,y,0,y+128);f.addColorStop(0,'#c3cadb');f.addColorStop(.12,'#98a1b8');f.addColorStop(.88,'#7d86a0');f.addColorStop(1,'#4d546c');g.fillStyle=f;g.fillRect(0,y,512,124);for(let x=20;x<512;x+=118){g.fillStyle='#4b5268';g.beginPath();g.arc(x,y+18,5,0,7);g.arc(x,y+104,5,0,7);g.fill();g.fillStyle='#d5dcec';g.beginPath();g.arc(x-1,y+16,2.5,0,7);g.arc(x-1,y+102,2.5,0,7);g.fill()}}
 }),4);
 const wall=surface(canvas(256,256,g=>{for(let i=0;i<4;i++)tile(g,(i%2)*128,(i>>1)*128,128,i%3?'#5b4c96':'#544689','#2c2352',.16)}),12);
 const glow=flatInk(0xb79bff,{toneMapped:false}),teams=[flatInk(0x54e4ff,{toneMapped:false}),flatInk(0xffa04d,{toneMapped:false})];
 m.flat(floor,-X,X,-Z,Z,0);
 m.side(wall,X,-Z,X,Z,0,24);m.side(wall,-X,Z,-X,-Z,0,24);m.side(wall,X,Z,-X,Z,0,24);m.side(wall,-X,-Z,X,-Z,0,24);
 for(const s of [-1,1]){m.box(glow,{x0:min(s*X,s*(X-.5)),x1:max(s*X,s*(X-.5)),z0:-Z,z1:Z,y0:23.6,y1:24.2});m.box(glow,{x0:-X,x1:X,z0:min(s*Z,s*(Z-.5)),z1:max(s*Z,s*(Z-.5)),y0:23.6,y1:24.2})}
 for(const b of blocks){
  // The same metal stairs you build, on a closed base.
  const s=sign(b.x0+b.x1),stair=builds.model({type:2,metal:true});
  stair.position.set((b.x0+b.x1)/2,0,C);stair.rotation.y=s*PI/2;stair.castShadow=stair.receiveShadow=true;scene.add(stair);
  const base={...b,y0:-.16,y1:b.y1-.16,z0:b.z0+.06,z1:b.z1-.06};if(s>0)base.x1-=.03;else base.x0+=.03;m.box(steel,base);
 }
 // Painted lines: halfway, the two bases and a ring round the ramps.
 m.flat(glow,-X,X,C-.12,C+.12,.02);
 [-1,1].forEach((s,i)=>{const t=teams[i],a=C+s*28,e=C+s*40;m.flat(t,-23,23,a-.14,a+.14,.02);m.flat(t,-23,23,e-.14,e+.14,.02);for(const k of [-1,1])m.flat(t,k*23-.14,k*23+.14,min(a,e),max(a,e),.02);
  for(const k of [-1,1])m.box(t,{x0:k*23-.3,x1:k*23+.3,z0:e-.3,z1:e+.3,y0:0,y1:6})});
 const ringMesh=new T.Mesh(new T.RingGeometry(13.8,14.1,96).rotateX(-PI/2),glow);ringMesh.position.set(0,.024,C);scene.add(ringMesh);
 const title=poster(1024,512,(g,w,h)=>{g.clearRect(0,0,w,h);words(g,'1V1',w/2,h*.46,380,'#ffd92e','#1a1030',w-60);words(g,'BUILD • EDIT • WIN',w/2,h*.88,62,'#fff','#1a1030')});
 m.sign(title.material,0,13,-Z+.5,40,20,0);m.sign(title.material,0,13,Z-.5,40,20,PI);m.sign(title.material,-X+.5,13,0,40,20,PI/2);m.sign(title.material,X-.5,13,0,40,20,-PI/2);
 m.finish(true);
 rings(scene,duelPlan.racks.map(r=>[r.x,0,r.z]),1.15,0x7df6ff);rings(scene,duelPlan.stations.filter(s=>s.kind==='kit').map(r=>[r.x,0,r.z]),1.5,0xffe45c);rings(scene,duelPlan.stations.filter(s=>s.kind==='reset').map(r=>[r.x,0,r.z]),1.5,0xff5d7d);
 // A big red button on each side of the stairs.
 const spots=duelPlan.stations.filter(s=>s.button),put=(geometry,material)=>{const q=new T.InstancedMesh(geometry,material,spots.length),at=new T.Matrix4();spots.forEach((s,i)=>q.setMatrixAt(i,at.makeTranslation(s.x,0,s.z)));q.frustumCulled=false;q.castShadow=q.receiveShadow=true;scene.add(q)};
 put(new T.CylinderGeometry(.82,.95,.2,32).translate(0,.1,0),new T.MeshLambertMaterial({color:0x2a2f45}));
 put(new T.CylinderGeometry(.56,.62,.2,32).translate(0,.28,0),new T.MeshLambertMaterial({color:0xff3b4e,emissive:0x8a0f1c}));
 const plates=duelPlan.stations.map(s=>label(scene,s));
 return {name:'duel',limit:Z,trace,racks:duelPlan.racks,stations:duelPlan.stations,floorHit:trace,spawn:i=>[...duelSpawn(i)],protect:keeper(trace,plates),show(){},safe:()=>false,constrain(){}};
}
