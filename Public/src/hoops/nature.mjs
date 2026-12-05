// Trees, grass and ground for Nova Park.
// Trees: curved bark trunks with branches and crowns built from hundreds of leaf-cluster cards (soft, fluffy
// lighting, leafy shadows), a few shape variants drawn with instancing. Everything sways in the wind.
// Grass: 3D tufts across the lawns (not on the plaza, courts or road) plus a ground texture that doesn't tile visibly.
import * as THREE from '/vendor/three/three.module.min.js';
import {mergeGeometries} from '/vendor/three/addons/utils/BufferGeometryUtils.js';

const TIME={value:0};
let seed=7;const rnd=()=>{seed=(seed*16807)%2147483647;return (seed-1)/2147483646},R=(a,b)=>a+rnd()*(b-a);
const quality=()=>{try{return {low:.35,medium:.65}[JSON.parse(localStorage.getItem('nova_hoops_settings')||'{}').quality]||1}catch{return 1}};

// ---------- textures ----------
function tex(w,h,draw,{srgb=true,repeat}={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat)}return t}
// a cluster of leaves on a transparent background (kept light; vertex colours give the shade)
function leafTex(){return tex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);
 for(let i=0;i<70;i++){const a=rnd()*Math.PI*2,d=Math.pow(rnd(),.6)*96,x=128+Math.cos(a)*d,y=128+Math.sin(a)*d,s=11+rnd()*13,r=rnd()*Math.PI*2;
  g.save();g.translate(x,y);g.rotate(r);const l=150+rnd()*90|0;g.fillStyle=`rgb(${l*.62|0},${l},${l*.48|0})`;
  g.beginPath();g.moveTo(0,-s);g.quadraticCurveTo(s*.62,-s*.2,0,s);g.quadraticCurveTo(-s*.62,-s*.2,0,-s);g.fill();
  g.strokeStyle='rgba(40,70,20,.35)';g.lineWidth=1;g.beginPath();g.moveTo(0,-s*.9);g.lineTo(0,s*.9);g.stroke();g.restore()}})}
function barkTex(){return tex(128,256,(g,w,h)=>{g.fillStyle='#5a4130';g.fillRect(0,0,w,h);
 for(let i=0;i<260;i++){const x=rnd()*w,y=rnd()*h,l=20+rnd()*60;g.strokeStyle=rnd()<.5?'rgba(40,26,18,.55)':'rgba(130,100,76,.35)';g.lineWidth=1+rnd()*2.5;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+R(-4,4),y+l*.3,x+R(-4,4),y+l*.7,x+R(-3,3),y+l);g.stroke()}
 for(let i=0;i<10;i++){const x=rnd()*w,y=rnd()*h;g.fillStyle='rgba(30,20,12,.6)';g.beginPath();g.ellipse(x,y,3+rnd()*4,5+rnd()*6,0,0,7);g.fill()}},{repeat:[1,2]})}
// big soft blotches for the ground: R = light/dark, G = dry patches (sampled at a low frequency to hide tiling)
function macroTex(){return tex(512,512,(g,w,h)=>{g.fillStyle='rgb(128,0,0)';g.fillRect(0,0,w,h);
 const blot=(ch,n,rMin,rMax,lo,hi)=>{for(let i=0;i<n;i++){const x=rnd()*w,y=rnd()*h,r=R(rMin,rMax),v=R(lo,hi)|0,gr=g.createRadialGradient(x,y,0,x,y,r);const col=ch==='r'?`rgba(${v},0,0,`:`rgba(0,${v},0,`;gr.addColorStop(0,col+'.55)');gr.addColorStop(1,col+'0)');
  g.globalCompositeOperation=ch==='r'?'source-over':'lighter';for(const dx of [-w,0,w])for(const dy of [-h,0,h]){g.fillStyle=gr;g.save();g.translate(dx,dy);g.fillRect(x-r,y-r,r*2,r*2);g.restore()}}};
 blot('r',90,30,120,60,200);g.globalCompositeOperation='source-over';blot('g',26,30,90,60,160)},{srgb:false,repeat:[1,1]})}
export function groundTex(){return tex(1024,1024,(g,w,h)=>{g.fillStyle='#4a8236';g.fillRect(0,0,w,h);
 for(let i=0;i<90;i++){const x=rnd()*w,y=rnd()*h,r=30+rnd()*120,gr=g.createRadialGradient(x,y,0,x,y,r),c=rnd()<.5?'rgba(104,156,64,':'rgba(38,84,32,';gr.addColorStop(0,c+(.22+rnd()*.22)+')');gr.addColorStop(1,c+'0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
 const cols=['#578f42','#3d7531','#62a04c','#2f6328','#73aa55','#4a8439','#7fb35c'];
 for(let i=0;i<110000;i++){const x=rnd()*w,y=rnd()*h,l=3+rnd()*9,a=-Math.PI/2+(rnd()-.5)*1.1;g.strokeStyle=cols[i%7];g.globalAlpha=.3+rnd()*.45;g.lineWidth=rnd()<.15?1.6:1;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*l*.5+R(-1,1),y+Math.sin(a)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 // clover patches and a few flowers
 g.globalAlpha=.55;for(let i=0;i<160;i++){const x=rnd()*w,y=rnd()*h;g.fillStyle=rnd()<.5?'#3f7f35':'#5aa047';for(let k=0;k<3;k++){g.beginPath();g.arc(x+Math.cos(k*2.1)*2.4,y+Math.sin(k*2.1)*2.4,2.2,0,7);g.fill()}}
 g.globalAlpha=.55;for(let i=0;i<30;i++){g.fillStyle=['#e8e4cc','#e9cf62','#cdb4f0'][i%3];g.beginPath();g.arc(rnd()*w,rnd()*h,1.7,0,7);g.fill()}g.globalAlpha=1},{repeat:[46,46]})}
// ground: break up the repeat with large soft light/dark and dry patches
export function upgradeGround(mat){const macro=macroTex();mat.onBeforeCompile=s=>{s.uniforms.uMacro={value:macro};
 s.fragmentShader='uniform sampler2D uMacro;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
  vec4 mc=texture2D(uMacro,vMapUv*0.071);vec4 mc2=texture2D(uMacro,vMapUv*0.017+0.37);
  diffuseColor.rgb*=mix(0.8,1.14,mc.r*0.7+mc2.r*0.3);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.18,1.08,0.66),clamp(mc.g*1.4,0.,1.)*0.55);`)};mat.customProgramCacheKey=()=>'nova-ground';return mat}

// ---------- wind ----------
function windy(mat,{base=0,amp=.03,key,fade=0}){mat.onBeforeCompile=s=>{s.uniforms.uTime=TIME;s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
  vec3 wp0=modelMatrix[3].xyz;
  #ifdef USE_INSTANCING
   wp0+=instanceMatrix[3].xyz;
  #endif
  float hh=max(0.,position.y-${base.toFixed(2)});
  float sw=sin(uTime*1.25+wp0.x*.37+wp0.z*.29)*.6+sin(uTime*2.9+position.x*1.9+position.z*1.4+wp0.x)*.3;
  transformed.x+=sw*hh*${amp.toFixed(3)};transformed.z+=sw*hh*${(amp*.7).toFixed(3)};${fade?`transformed*=1.-smoothstep(${fade.toFixed(1)},${(fade+18).toFixed(1)},distance(wp0.xz,cameraPosition.xz));`:''}`)};mat.customProgramCacheKey=()=>key;return mat}

// ---------- trees ----------
function trunkGeo(H,r0,bend){const geos=[];
 // main trunk: tapered, bent, flared at the roots
 const t=new THREE.CylinderGeometry(r0*.42,r0,H,10,8,true);t.translate(0,H/2,0);const p=t.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i),k=y/H,flare=1+Math.max(0,.25-k)*2.2;p.setX(i,p.getX(i)*flare+bend.x*k*k);p.setZ(i,p.getZ(i)*flare+bend.z*k*k)}t.computeVertexNormals();geos.push(t);
 // branches reaching up and out into the crown
 const ends=[];const nb=3+(rnd()*2|0);
 for(let i=0;i<nb;i++){const a=i/nb*Math.PI*2+R(-.4,.4),y0=H*R(.55,.8),L=R(1.2,2),b=new THREE.CylinderGeometry(r0*.12,r0*.3,L,6,1,true);b.translate(0,L/2,0);
  const tilt=R(.6,1.0),m=new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationZ(-tilt));b.applyMatrix4(m);const k=y0/H;b.translate(bend.x*k*k,y0,bend.z*k*k);geos.push(b);
  const dir=new THREE.Vector3(0,1,0).applyMatrix4(new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationZ(-tilt)));ends.push(new THREE.Vector3(bend.x*k*k,y0,bend.z*k*k).addScaledVector(dir,L))}
 return {geo:mergeGeometries(geos),ends,top:new THREE.Vector3(bend.x,H,bend.z)}}
function crownGeo(clumps,center,cards,size){const geos=[],tmp=new THREE.Vector3(),q=new THREE.Quaternion(),e=new THREE.Euler();let yMin=1e9,yMax=-1e9;for(const c of clumps){yMin=Math.min(yMin,c.p.y-c.r);yMax=Math.max(yMax,c.p.y+c.r)}
 const dark=new THREE.Color(0x2b4d1e),light=new THREE.Color(0x9ccf6a),col=new THREE.Color();
 for(const c of clumps)for(let i=0;i<cards;i++){const s=size*R(.75,1.25),g=new THREE.PlaneGeometry(s,s);
  const dir=new THREE.Vector3(R(-1,1),R(-.6,1),R(-1,1)).normalize(),pos=c.p.clone().addScaledVector(dir,c.r*Math.pow(rnd(),.45));
  q.setFromEuler(e.set(R(0,6.3),R(0,6.3),R(0,6.3)));g.applyQuaternion(q);g.translate(pos.x,pos.y,pos.z);
  // soft "cloud" lighting: every vertex's normal points out from the crown centre, tilted up
  const n=pos.clone().sub(center).normalize().add(tmp.set(0,.5,0)).normalize(),outer=Math.min(1,pos.distanceTo(c.p)/c.r),k=Math.min(1,Math.max(0,(pos.y-yMin)/(yMax-yMin)));
  col.copy(dark).lerp(light,.15+.55*k+.3*outer*rnd());const nn=[],cc=[];for(let v=0;v<4;v++){nn.push(n.x,n.y,n.z);cc.push(col.r,col.g,col.b)}
  g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cc,3));geos.push(g)}
 return mergeGeometries(geos)}
function variant(kind){const q=quality();let H,r0,shape;
 if(kind==='oak'){H=R(2.6,3.1);r0=.3;shape='round'}else if(kind==='tall'){H=R(3.6,4.2);r0=.24;shape='tall'}else if(kind==='wide'){H=R(2.2,2.6);r0=.34;shape='wide'}else{H=R(2.8,3.2);r0=.26;shape='round'}
 const T=trunkGeo(H,r0,new THREE.Vector3(R(-.35,.35),0,R(-.35,.35)));
 const clumps=[{p:T.top.clone().add(new THREE.Vector3(0,shape==='tall'?1.6:1.0,0)),r:shape==='wide'?1.6:1.35}];
 for(const e of T.ends)clumps.push({p:e.clone().add(new THREE.Vector3(0,.3,0)),r:R(.9,1.25)*(shape==='wide'?1.2:1)});
 if(shape==='tall')clumps.push({p:T.top.clone().add(new THREE.Vector3(0,2.8,0)),r:1.05},{p:T.top.clone().add(new THREE.Vector3(R(-.3,.3),.3,R(-.3,.3))),r:1.1});
 if(shape==='round')clumps.push({p:T.top.clone().add(new THREE.Vector3(R(-.5,.5),1.9,R(-.5,.5))),r:1.05});
 const center=new THREE.Vector3();for(const c of clumps)center.add(c.p);center.divideScalar(clumps.length);
 return {trunk:T.geo,crown:crownGeo(clumps,center,Math.round(40*Math.max(.5,q)),1.35)}}

export function createNature(scene){
 const leaf=leafTex(),bark=barkTex();
 const leafM=windy(new THREE.MeshStandardMaterial({map:leaf,alphaTest:.42,side:THREE.DoubleSide,vertexColors:true,roughness:.82,metalness:0}),{base:2,amp:.018,key:'nova-leaf'});
 const trunkM=windy(new THREE.MeshStandardMaterial({map:bark,color:0xd8c8b8,roughness:.95}),{base:2.2,amp:.006,key:'nova-trunk'});
 const leafDepth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:leaf,alphaTest:.42,side:THREE.DoubleSide});
 const kinds=['oak','tall','wide','birch'],V=kinds.map(variant);const placed=V.map(()=>[]);
 return {
  // queue a tree (park trees and the far tree line); build() makes the instanced meshes
  tree(x,z,s=1,far=false){const i=far?(rnd()*4|0):(rnd()*4|0);placed[i].push({x,z,s,ry:rnd()*6.3,hue:R(-.04,.05),lt:R(-.06,.06),far})},
  build(){const m=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color();
   V.forEach((v,i)=>{const L=placed[i];if(!L.length)return;const tm=new THREE.InstancedMesh(v.trunk,trunkM,L.length),cm=new THREE.InstancedMesh(v.crown,leafM,L.length);
    L.forEach((t,j)=>{m.compose(new THREE.Vector3(t.x,0,t.z),q.setFromAxisAngle(new THREE.Vector3(0,1,0),t.ry),new THREE.Vector3(t.s,t.s,t.s));tm.setMatrixAt(j,m);cm.setMatrixAt(j,m);
     // each tree a slightly different green (some a touch autumn-warm)
     c.setRGB(1,1,1);c.offsetHSL(t.hue,0,t.lt);if(rnd()<.08)c.setRGB(1.15,.95,.6);cm.setColorAt(j,c)});
    tm.castShadow=cm.castShadow=true;cm.receiveShadow=true;cm.customDepthMaterial=leafDepth;tm.frustumCulled=cm.frustumCulled=false;scene.add(tm,cm)})},
  // 3D grass: a dense square patch of tufts that wraps around the camera as you move (so it is thick everywhere
  // you look for a fixed cost), hidden inside `avoid` rectangles ([minX,maxX,minZ,maxZ]: plaza, courts...) and
  // beyond `radius` from the park centre, and shrinking away with distance so the far lawn is the ground texture.
  grass({radius=140,avoid=[],count=32000,tile=96}={}){const n=Math.round(count*quality());const blades=[];
   const dark=new THREE.Color(0x4a8236),mid=new THREE.Color(0x63a046),tip=new THREE.Color(0xa9da78);
   for(let b=0;b<5;b++){const a=b/5*Math.PI*2+R(-.4,.4),h=R(.13,.24),w=R(.028,.045),lean=R(.04,.1),off=R(0,.06),pos=[],col=[],nor=[],idx=[];
    for(let s=0;s<=2;s++){const k=s/2,ww=w*(1-k*.85),x=lean*k*k,y=h*k;for(const side of [-1,1]){pos.push(Math.cos(a)*ww*side+Math.sin(a)*(x+off),y,Math.sin(a)*ww*side-Math.cos(a)*(x+off));const cc=k<.5?dark.clone().lerp(mid,k*2):mid.clone().lerp(tip,(k-.5)*2);col.push(cc.r,cc.g,cc.b);nor.push(0,1,0)}}
    for(let s=0;s<2;s++){const o=s*2;idx.push(o,o+1,o+2,o+1,o+3,o+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setIndex(idx);blades.push(g)}
   const tuft=mergeGeometries(blades);
   const rects=avoid.slice(0,24).map(([a,b,c,d])=>new THREE.Vector4(a,b,c,d));while(rects.length<24)rects.push(new THREE.Vector4(0,0,0,0));
   const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:1,envMapIntensity:.35});
   mat.onBeforeCompile=s=>{s.uniforms.uTime=TIME;s.uniforms.uRects={value:rects};s.uniforms.uTile={value:tile};s.uniforms.uRadius={value:radius};
    s.vertexShader=`uniform float uTime;uniform vec4 uRects[24];uniform float uTile;uniform float uRadius;
     vec2 grassWrap(vec2 b){return cameraPosition.xz+mod(b-cameraPosition.xz+uTile*.5,uTile)-uTile*.5;}
     float grassKeep(vec2 p){if(length(p)>uRadius)return 0.;for(int i=0;i<24;i++){vec4 r=uRects[i];if(r.x<r.y&&p.x>r.x&&p.x<r.y&&p.y>r.z&&p.y<r.w)return 0.;}return 1.;}
    `+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec2 gBase=instanceMatrix[3].xz,gPos=grassWrap(gBase),gDelta=gPos-gBase;
     float sw=sin(uTime*1.25+gPos.x*.37+gPos.y*.29)*.6+sin(uTime*2.9+position.x*1.9+position.z*1.4+gPos.x)*.3;
     transformed.x+=sw*position.y*.35;transformed.z+=sw*position.y*.25;
     transformed*=grassKeep(gPos)*(1.-smoothstep(30.,46.,distance(gPos,cameraPosition.xz)));`)
     .replace('#include <project_vertex>',`vec4 mvPosition=vec4(transformed,1.);mvPosition=instanceMatrix*mvPosition;mvPosition.xz+=gDelta;mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`)
     .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
     #if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
      worldPosition.xz+=gDelta;
     #endif`);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal=normalize(vNormal);')};mat.customProgramCacheKey=()=>'nova-grass-wrap2';
   const im=new THREE.InstancedMesh(tuft,mat,n),m=new THREE.Matrix4(),q=new THREE.Quaternion(),c=new THREE.Color(),up=new THREE.Vector3(0,1,0);
   for(let k=0;k<n;k++){const x=R(0,tile),z=R(0,tile),s=R(.8,1.5);m.compose(new THREE.Vector3(x,0,z),q.setFromAxisAngle(up,rnd()*6.3),new THREE.Vector3(s,s*R(.7,1.4),s));im.setMatrixAt(k,m);c.setRGB(1,1,1).offsetHSL(R(-.03,.04),R(-.1,.05),R(-.06,.06));im.setColorAt(k,c)}
   im.receiveShadow=true;im.frustumCulled=false;scene.add(im);return im},
  tick(t){TIME.value=t}}}
