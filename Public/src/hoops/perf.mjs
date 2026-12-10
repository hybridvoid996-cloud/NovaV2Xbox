// Performance for weak computers (school laptops, Chromebooks): pick a graphics tier from the GPU, merge the park's
// static pieces into a few big meshes so it draws in far fewer calls, and an Auto mode that lowers the resolution
// (then shadows, then grass) whenever the frame rate drops, and raises the resolution back when there's room.
import * as THREE from '/vendor/three/three.module.min.js';
import {mergeGeometries} from '/vendor/three/addons/utils/BufferGeometryUtils.js';

const SKEY='nova_hoops_settings',TKEY='nova_hoops_tier2';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};

// Most players are on laptops, so the guess leans light. From the graphics chip's name:
//   low    - software rendering, phone/Chromebook chips, older Intel (UHD / HD Graphics), small machines
//   medium - newer laptop chips: Intel Iris Xe / Arc laptop, AMD Ryzen built-in Radeon, Apple M chips,
//            NVIDIA MX, and any computer that turns out to be running on a battery
//   high   - everything else (desktop graphics cards, gaming laptop RTX/RX cards)
export function gpuName(){try{const c=document.createElement('canvas'),gl=c.getContext('webgl');if(!gl)return '';const e=gl.getExtension('WEBGL_debug_renderer_info');
 const r=String((e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER))||'');gl.getExtension('WEBGL_lose_context')?.loseContext();return r}catch{return ''}}
export function guessTier(r=gpuName()){
 if(!r||/swiftshader|llvmpipe|software|basic render|mali|adreno|powervr|videocore|vivante/i.test(r)||/CrOS/.test(navigator.userAgent))return 'low';
 if((navigator.deviceMemory&&navigator.deviceMemory<=4)||(navigator.hardwareConcurrency||8)<=4)return 'low';
 if(/intel/i.test(r)&&/(uhd|hd graphics|hd \d)/i.test(r))return 'low';
 if(/intel|iris|apple|radeon(\(tm\))? graphics|vega|radeon(\(tm\))? \d{3}m|\bmx ?\d{3}/i.test(r))return 'medium';
 return 'high'}

// Is the browser drawing without the graphics chip? (hardware acceleration off, or the school blocked the driver.)
// Then Chrome draws the 3D on the processor, many times slower. Two checks: the chip's name, and asking for a context
// that refuses to start when it would be slow.
let SOFT=null;
export function softwareGL(){if(SOFT!==null)return SOFT;SOFT=false;
 // ?softgl pretends the chip is off, to test this path on a fast computer
 if(/[?&]softgl\b/.test(location.search))return SOFT=true;
 try{if(/swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/i.test(gpuName()))return SOFT=true;
  const a=document.createElement('canvas').getContext('webgl',{failIfMajorPerformanceCaveat:true});
  if(a)a.getExtension('WEBGL_lose_context')?.loseContext();
  else{const b=document.createElement('canvas').getContext('webgl');if(b){SOFT=true;b.getExtension('WEBGL_lose_context')?.loseContext()}}}catch{}
 return SOFT}

let TIER=null;
// the tier the park is built and drawn at: the player's choice, or (Auto) what this computer is known to manage
export function tier(){if(TIER)return TIER;if(softwareGL())return TIER='low';const q=read(SKEY)?.quality;if(q==='high'||q==='medium'||q==='low')return TIER=q;if(q==='potato')return TIER='low';
 const saved=localStorage.getItem(TKEY);if(saved==='high'||saved==='medium'||saved==='low')return TIER=saved;
 TIER=guessTier();try{localStorage.setItem(TKEY,TIER)}catch{}
 // a laptop on battery slows its graphics down to save power: if this one is, start at medium from the next visit
 if(TIER==='high')navigator.getBattery?.().then(b=>{if(b&&(!b.charging||b.level<1||(b.chargingTime>0&&b.chargingTime!==Infinity)))rememberTier('medium')}).catch(()=>{});
 return TIER}
export const tierScale=()=>({high:1,medium:.65,low:.35})[tier()];
export function rememberTier(t){try{localStorage.setItem(TKEY,t)}catch{}}

// ---- merge static meshes: same material + shadow flags + attributes, in 48 m cells so off-screen cells still cull ----
// into: the group the merged meshes go in (default the scene; e.g. the casino's inner hall, which leaves the scene when far)
// lock: materials that only merge with the very same material (ones the game's code may change later)
export function bakeStatic(scene,candidates,{exclude=[],probe=()=>{},cell=48,into=scene,lock=null}={}){
 const ex=new Set();for(const r of exclude)r?.traverse?.(o=>ex.add(o));
 const list=candidates.filter(o=>o.isMesh&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!ex.has(o)&&!o.children.length&&o.material&&!Array.isArray(o.material)&&!o.material.transparent&&!o.geometry.morphAttributes?.position&&!o.userData.noBake);
 // materials that look the same (lots of objects make their own copy) count as one, unless one of them changes while the park runs
 const sig=m=>[m.type,m.color?.getHex(),m.emissive?.getHex(),m.emissiveIntensity,m.roughness,m.metalness,m.map?.uuid,m.emissiveMap?.uuid,m.normalMap?.uuid,m.roughnessMap?.uuid,m.alphaMap?.uuid,m.side,m.vertexColors,m.flatShading,m.opacity,m.envMapIntensity,m.alphaTest,m.toneMapped,m.fog,m.wireframe,m.depthWrite,m.depthTest,m.userData.snow,m.onBeforeCompile?String(m.onBeforeCompile):'',m.customProgramCacheKey?.()].join('/');
 scene.updateMatrixWorld(true);const snap=new Map(list.map(o=>[o,o.matrixWorld.clone()])),msnap=new Map(list.map(o=>[o.material,sig(o.material)]));
 try{probe()}catch(e){console.warn('bake probe',e)}scene.updateMatrixWorld(true);
 const visibleUp=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
 const moving=new Set();for(const [m,k] of msnap)if(sig(m)!==k)moving.add(m);
 const groups=new Map(),c=new THREE.Vector3();
 for(const o of list){if(!snap.get(o).equals(o.matrixWorld)||!visibleUp(o)||o.matrixWorld.determinant()<=0)continue;
  const g=o.geometry,attrs=Object.keys(g.attributes).sort().join(',');if(!g.attributes.position||!g.attributes.normal)continue;
  c.setFromMatrixPosition(o.matrixWorld);const key=[lock?.has(o.material)||moving.has(o.material)?o.material.uuid:msnap.get(o.material),o.castShadow,o.receiveShadow,o.renderOrder,attrs,!!g.index,Math.floor(c.x/cell),Math.floor(c.z/cell)].join('|');
  let a=groups.get(key);if(!a)groups.set(key,a=[]);a.push(o)}
 let removed=0,made=0;const inv=new THREE.Matrix4().copy(into.matrixWorld).invert(),w=new THREE.Matrix4();
 for(const a of groups.values()){if(a.length<2)continue;const geos=a.map(o=>{const g=o.geometry.clone();g.clearGroups();g.morphAttributes={};g.applyMatrix4(into===scene?o.matrixWorld:w.multiplyMatrices(inv,o.matrixWorld));return g});
  const merged=mergeGeometries(geos,false);for(const g of geos)g.dispose();if(!merged)continue;merged.computeBoundingSphere();
  const m=new THREE.Mesh(merged,a[0].material);m.castShadow=a[0].castShadow;m.receiveShadow=a[0].receiveShadow;m.renderOrder=a[0].renderOrder;m.matrixAutoUpdate=false;m.userData.baked=a.length;into.add(m);m.updateMatrixWorld(true);made++;
  for(const o of a){o.parent?.remove(o);removed++}}
 return {removed,made}}

// ---- merge the pieces hanging off one group that share the very same material (a chandelier's crystals, a table's
//      chips...) into one mesh in that group's own space: works for groups that move, since the pieces move with it ----
export function compactGroups(root,{exclude=[]}={}){const ex=new Set();for(const r of exclude)r?.traverse?.(o=>ex.add(o));const groups=[];root.traverse(o=>{if(!o.isMesh&&!ex.has(o))groups.push(o)});let removed=0,made=0;
 for(const j of groups){const by=new Map();for(const m of j.children){if(!m.isMesh||m.isInstancedMesh||m.isSkinnedMesh||ex.has(m)||m.children.length||!m.visible||Array.isArray(m.material)||m.userData.noBake||m.geometry.morphAttributes?.position)continue;
   const g=m.geometry;if(!g.attributes.position)continue;const k=[m.material.uuid,m.castShadow,m.receiveShadow,m.renderOrder,m.layers.mask,Object.keys(g.attributes).sort().join(','),!!g.index].join('|');const l=by.get(k);l?l.push(m):by.set(k,[m])}
  for(const list of by.values()){if(list.length<2)continue;const geos=list.map(m=>{m.updateMatrix();const g=m.geometry.clone();g.clearGroups();g.applyMatrix4(m.matrix);return g});
   const merged=mergeGeometries(geos,false);for(const g of geos)g.dispose();if(!merged)continue;merged.computeBoundingSphere();const a=list[0],one=new THREE.Mesh(merged,a.material);
   one.castShadow=a.castShadow;one.receiveShadow=a.receiveShadow;one.renderOrder=a.renderOrder;one.userData.baked=list.length;j.add(one);made++;for(const m of list){j.remove(m);removed++}}}
 return {removed,made}}

// ---- Auto: watch the real frame time and trade resolution (then shadows, then grass) for smoothness ----
export function autoQuality({renderer,resize,steps}){
 const dpr=devicePixelRatio||1,t=tier(),soft=softwareGL(),max=Math.min(dpr,soft?.6:t==='high'?1.5:t==='medium'?1:.85),min=Math.min(max,soft?.4:.55);
 let pr=max,acc=0,n=0,last=0,good=0,bad=0,stage=0,on=false,quietUntil=0,mul=1,ups=0;
 const set=v=>{pr=Math.max(min,Math.min(max,v));renderer.setPixelRatio(pr*mul);resize()};
 return {get stage(){return stage},get pr(){return pr},
  // while a big effect plays on a weaker computer, draw at a bit lower resolution (effects fill the screen with glow)
  boost(){},
  enable(v){on=v;acc=n=good=0;quietUntil=performance.now()+4000;if(v){stage=0;set(max);for(const s of steps)s.off?.()}},
  pause(ms=3000){quietUntil=Math.max(quietUntil,performance.now()+ms);acc=n=0},
  frame(now){if(!on)return;const dt=now-last;last=now;if(document.hidden||dt>250||now<quietUntil){acc=n=0;return}acc+=dt;n++;if(acc<1500)return;const avg=acc/n;acc=n=0;
   // every resolution change rebuilds the drawing buffer (a hitch), so only change on a clear trend: two slow
   // windows in a row to go down, ten good ones (15 s) to go back up
   if(avg>22.5){good=0;if(++bad<2&&avg<33)return;bad=0;if(pr>min+.01){set(pr*(avg>33?.75:.87))}else if(stage<steps.length){steps[stage++].on();quietUntil=now+2500;if(stage>=2&&t!=='low')rememberTier(t==='high'?'medium':'low')}}
   else{bad=0;// each step back up waits twice as long as the last, so a borderline computer settles instead of flip-flopping
   if(avg<18){if(++good>=10<<Math.min(3,ups)){good=0;if(pr<max-.01){set(pr+.1);ups++}}}else good=0}}}}

// ---- shader warm-up: compile the material kinds effects use, a few at a time while the game is idle, so the
//      first time an effect plays it doesn't freeze while the graphics card compiles its shaders ----
export function warmShaders(renderer,scene,camera){
 const plane=new THREE.PlaneGeometry(.01,.01),pts=new THREE.BufferGeometry();pts.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));pts.setAttribute('color',new THREE.Float32BufferAttribute([1,1,1],3));
 plane.setAttribute('color',new THREE.Float32BufferAttribute(new Array(12).fill(1),3));
 const tex=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);tex.needsUpdate=true;const B=[0,1],objs=[];
 for(const map of B)for(const vc of B)for(const fog of B)for(const tm of B)for(const ds of B){
  objs.push(new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map:map?tex:null,vertexColors:!!vc,fog:!!fog,toneMapped:!!tm,side:ds?THREE.DoubleSide:THREE.FrontSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));
  // lit effect pieces: solid and see-through, smooth and flat-shaded (each is its own shader)
  if(tm)for(const tr of B)for(const flat of B)objs.push(new THREE.Mesh(plane,new THREE.MeshStandardMaterial({map:map?tex:null,vertexColors:!!vc,fog:!!fog,side:ds?THREE.DoubleSide:THREE.FrontSide,transparent:!!tr,flatShading:!!flat,emissive:0x111111})));}
 for(const vc of B)for(const fog of B)for(const tm of B)for(const sa of B){objs.push(new THREE.Points(pts,new THREE.PointsMaterial({map:tex,vertexColors:!!vc,fog:!!fog,toneMapped:!!tm,sizeAttenuation:!!sa,transparent:true,depthWrite:false})));
  objs.push(new THREE.LineSegments(pts,new THREE.LineBasicMaterial({vertexColors:!!vc,fog:!!fog,toneMapped:!!tm,transparent:true})))}
 for(const fog of B)for(const tm of B)objs.push(new THREE.Sprite(new THREE.SpriteMaterial({map:tex,fog:!!fog,toneMapped:!!tm,transparent:true})));
 const keep=[];let i=0;const idle=f=>(self.requestIdleCallback||(c=>setTimeout(c,120)))(f,{timeout:1500});
 const next=async()=>{if(i>=objs.length)return;const g=new THREE.Group();for(let k=0;k<6&&i<objs.length;k++,i++){const o=objs[i];o.frustumCulled=false;g.add(o)}keep.push(g);
  try{await renderer.compileAsync(g,camera,scene)}catch(e){try{renderer.compile(g,camera,scene)}catch{}}idle(next)};
 idle(next);return keep}

// ---- distance detail: small pieces far from the camera (other players' fingers, eyes and shoes on far courts,
//      bolts, small decorations) take a draw call each but are only a few pixels. They're moved to an unseen
//      layer while far and back when close. Uses layers, not .visible, so it never fights the game's own hiding. ----
export function detailCuller(scene,camera){const t=tier(),D1=t==='high'?55:t==='medium'?40:30,D2=t==='high'?130:t==='medium'?90:70,DP=t==='high'?45:t==='medium'?32:24,FAR_MASK=1<<30;
 const S=new THREE.Vector3(),sc=new THREE.Vector3(),cw=new THREE.Vector3();let acc=1,range=Infinity;
 // render distance: only the park/buildings marked as world are hidden past it. Effects, players, the ball,
 // hoops (noCull), sprites/particles, glowing (additive) or see-through pieces and the fog-free backdrop always draw.
 const world=new WeakSet(),glow=m=>m&&(m.fog===false||m.blending===THREE.AdditiveBlending||(m.transparent&&!m.depthWrite));
 function mark(o,ex){if(ex.has(o)||o.userData.noCull||o.userData.player||o.isPoints||o.isSprite)return;
  if(o.isMesh&&!o.isInstancedMesh&&o.geometry){const ms=Array.isArray(o.material)?o.material:[o.material];if(!ms.some(glow))world.add(o)}
  for(const c of o.children)mark(c,ex)}
 const radius=o=>{const g=o.geometry;if(!g.boundingSphere)g.computeBoundingSphere();sc.setFromMatrixScale(o.matrixWorld);return g.boundingSphere.radius*Math.max(sc.x,sc.y,sc.z)};
 // players: only the tiniest bits (eyes, fingers, laces, small accessories) go, never the body
 function walk(o,cp,inPlayer){if(o.userData.noCull)return;if(o.userData.player)inPlayer=true;
  if((o.isMesh||o.isLine||o.isSprite)&&!o.isInstancedMesh&&o.geometry){const m=o.layers.mask;if(m===1||m===FAR_MASK){const r=radius(o);S.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld);const d=S.distanceTo(cp);
   const far=inPlayer?(r<.13&&d>DP):(r>=1?false:r<.3?d>D1:d>D2)||(d-r>range&&r<400&&world.has(o));o.layers.mask=far?FAR_MASK:1}}
  for(const c of o.children)walk(c,cp,inPlayer)}
 return {tick(dt){if((acc+=dt)<.25)return;acc=0;camera.getWorldPosition(cw);walk(scene,cw,false)},
  markWorld(root,exclude=[]){mark(root,new Set(exclude))},
  setRange(m){if(m===range)return;range=m;acc=1},get range(){return range},
  now(){acc=1}}}

// ---- Potato graphics: swap the realistic (PBR) materials for simple matte ones. Much cheaper for weak graphics
//      chips to draw. Swapped back when Potato is turned off. ----
const LAMB=new WeakMap();
function lambertOf(m){let l=LAMB.get(m);if(l)return l;
 l=new THREE.MeshLambertMaterial({color:m.color,map:m.map,emissive:m.emissive,emissiveMap:m.emissiveMap,emissiveIntensity:m.emissiveIntensity,
  transparent:m.transparent,opacity:m.opacity,alphaTest:m.alphaTest,side:m.side,vertexColors:m.vertexColors,fog:m.fog,depthWrite:m.depthWrite,toneMapped:m.toneMapped,alphaMap:m.alphaMap});
 l.userData={...m.userData,potatoOf:m};l.name=m.name;LAMB.set(m,l);return l}
const pbr=m=>m&&(m.isMeshStandardMaterial||m.isMeshPhysicalMaterial)&&!m.userData?.noPotato;
export function potatoMaterials(scene,on){let n=0;scene.traverse(o=>{if(!o.isMesh||!o.material)return;
 if(on){if(Array.isArray(o.material)){if(o.material.some(pbr)){o.material=o.material.map(m=>pbr(m)?lambertOf(m):m);n++}}else if(pbr(o.material)){o.material=lambertOf(o.material);n++}}
 else{const back=m=>m?.userData?.potatoOf||m;if(Array.isArray(o.material)){if(o.material.some(m=>m?.userData?.potatoOf)){o.material=o.material.map(back);n++}}else if(o.material.userData?.potatoOf){o.material=back(o.material);n++}}});return n}

// ---- weaker computers: the glossy coat on court floors and the cloth sheen on players are drawn as an extra
//      lighting layer on every pixel they cover. Turning them off is hard to notice and saves a lot. ----
const CHEAP=new WeakSet();
export function cheapenGloss(root){let n=0;root.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material||[])){if(!m?.isMeshPhysicalMaterial||CHEAP.has(m))continue;CHEAP.add(m);
 if(m.clearcoat>0||m.sheen>0||m.iridescence>0){m.clearcoat=0;m.sheen=0;m.iridescence=0;m.needsUpdate=true;n++}}});return n}
