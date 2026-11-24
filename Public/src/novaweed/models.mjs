// Nova Weed 3D models: free CC0 assets loaded once and reused.
//  • People: Quaternius "Animated Men/Women Characters" (CC0), skinned with walk/run/idle/punch/sit clips.
//  • City props: KayKit "City Builder Bits" (CC0).
//  • Surfaces: Poly Haven PBR textures (CC0).
// Everything is fetched in the background as soon as this module loads; the game waits on `modelsReady`
// before spawning people. If anything fails to load, the old built-in shapes are used instead.
import * as THREE from '/vendor/three/three.module.min.js';
import {FBXLoader} from '/vendor/three/addons/loaders/FBXLoader.js';
import {GLTFLoader} from '/vendor/three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from '/vendor/three/addons/utils/SkeletonUtils.js';

const BASE='/content/novaweed/';
const PEOPLE={male:['male_casual','male_shirt','male_suit'],female:['female_casual','female_tanktop','female_dress']};
const HEIGHT=1.82;                     // metres; matches the old rig's eye line
const people=new Map();                // name -> {scene, clips:{walk,run,idle,punch,sit,death,jump}}
const props=new Map();                 // name -> THREE.Group
const textures={};
let ok=false;

const fbx=new FBXLoader(),gltf=new GLTFLoader(),texLoader=new THREE.TextureLoader();
const clipName=n=>n.replace(/^.*\|/,'').replace(/^(Man|Woman|Female|Male)_/i,'').toLowerCase();

function prepPerson(root){
 // Phong -> Standard so the characters light like the rest of the world; keep the art's colours.
 root.traverse(o=>{
  if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=false;o.frustumCulled=false;
  o.material=[].concat(o.material).map(m=>{const s=new THREE.MeshStandardMaterial({name:m.name,color:m.color?.clone()||new THREE.Color('#888'),roughness:/eye/i.test(m.name)?.25:.78,metalness:0});return s});
  if(o.material.length===1)o.material=o.material[0];
 });
 const box=new THREE.Box3().setFromObject(root),h=box.max.y-box.min.y||1;
 root.scale.multiplyScalar(HEIGHT/h);root.updateMatrixWorld(true);
 const b2=new THREE.Box3().setFromObject(root);root.position.y-=b2.min.y;
 return root;
}

async function loadPeople(){
 await Promise.all([...PEOPLE.male,...PEOPLE.female].map(async name=>{
  const root=prepPerson(await fbx.loadAsync(BASE+'people/'+name+'.fbx'));
  const clips={};for(const c of root.animations){const k=clipName(c.name);clips[k]=c}
  people.set(name,{scene:root,clips});
 }));
}

const PROP_NAMES=['bench','bush','dumpster','firehydrant','streetlight','trafficlight_A','trash_A','trash_B','box_A','box_B','car_hatchback','car_police','car_sedan','car_stationwagon','car_taxi','watertower'];
async function loadProps(){
 await Promise.all(PROP_NAMES.map(async name=>{
  const g=(await gltf.loadAsync(BASE+'city/'+name+'.gltf')).scene;
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material.roughness=Math.max(.55,o.material.roughness??.8);o.material.metalness=Math.min(.2,o.material.metalness??0)}}});
  props.set(name,g);
 }));
}

function loadTex(name,repeat=1){
 const set=(t,srgb)=>{t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;return t};
 const p=k=>new Promise(res=>texLoader.load(BASE+'tex/'+name+'_'+k+'.jpg',t=>res(set(t,k==='diff')),undefined,()=>res(null)));
 return Promise.all([p('diff'),p('nor'),p('rough')]).then(([map,normalMap,roughnessMap])=>{if(map)textures[name]={map,normalMap,roughnessMap}});
}

export const modelsReady=Promise.all([loadPeople(),loadProps(),...['asphalt','sidewalk','brick','grass','concrete','plaster'].map(n=>loadTex(n))])
 .then(()=>{ok=true;return true}).catch(e=>{console.warn('[novaweed] models unavailable, using built-in shapes',e);return false});
export const modelsLoaded=()=>ok;

// ---------- textures ----------
// A PBR material set for a surface, repeated `rx` × `ry` times. Each call gets its own texture copies
// so different surfaces can tile differently.
export function surface(name,rx=1,ry=rx,extra={}){
 const t=textures[name];if(!t)return null;
 const c=k=>{if(!t[k])return null;const x=t[k].clone();x.repeat.set(rx,ry);x.needsUpdate=true;return x};
 return new THREE.MeshStandardMaterial({map:c('map'),normalMap:c('normalMap'),roughnessMap:c('roughnessMap'),roughness:1,metalness:0,normalScale:new THREE.Vector2(.8,.8),...extra});
}

// ---------- props ----------
export function prop(name,{scale=1}={}){const g=props.get(name);if(!g)return null;const c=g.clone(true);c.scale.multiplyScalar(scale);return c}

// ---------- people ----------
const tintCache=new Map();
function tinted(base,color){const k=base.uuid+color;if(!tintCache.has(k)){const m=base.clone();m.color.set(color);tintCache.set(k,m)}return tintCache.get(k)}
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};

// Builds a skinned, animated person. `look` uses the same fields as the old rig (skin, shirt, pants,
// hair, police, seed...). Returns null when the models aren't loaded so callers can fall back.
export function makeModelPerson(look={}){
 if(!ok)return null;
 const female=look.female??(hash(look.seed??JSON.stringify(look))%2===1);
 const list=look.police?['male_suit']:female?PEOPLE.female:PEOPLE.male;
 const name=list[hash((look.skin||'')+(look.shirt||'')+(look.hair||''))%list.length];
 const src=people.get(name);if(!src)return null;
 const model=cloneSkinned(src.scene);
 model.traverse(o=>{if(!o.isMesh)return;const one=m=>{const n=(m.name||'').toLowerCase();
   if(/skin|face|body/.test(n)&&look.skin)return tinted(m,look.skin);
   if(/hair|beard/.test(n)&&look.hair)return tinted(m,look.hair);
   if(/shirt|top|jacket|dress|suit|tank|sweater/.test(n)&&look.shirt)return tinted(m,look.shirt);
   if(/pants|trousers|jeans|skirt|legs/.test(n)&&look.pants)return tinted(m,look.pants);
   return m};
  o.material=Array.isArray(o.material)?o.material.map(one):one(o.material)});
 const g=new THREE.Group();g.add(model);g.userData.look=look;
 // Old code poses limbs by writing to rig.lArm/rArm/lLeg/rLeg/head/body; give it harmless stand-ins.
 const stub=()=>{const o=new THREE.Object3D();o.userData.fore=new THREE.Object3D();o.userData.shin=new THREE.Object3D();return o};
 const mixer=new THREE.AnimationMixer(model),actions={};
 for(const [k,c] of Object.entries(src.clips))actions[k]=mixer.clipAction(c);
 for(const k of ['punch','death','jump'])if(actions[k]){actions[k].setLoop(THREE.LoopOnce,1);actions[k].clampWhenFinished=true}
 const base=['idle','walk','run'].filter(k=>actions[k]);
 for(const k of base){const a=actions[k];a.play();a.setEffectiveWeight(k==='idle'?1:0)}
 if(actions.idle)actions.idle.time=Math.random()*actions.idle.getClip().duration;
 g.userData.rig={model:true,mixer,actions,lastT:null,mode:null,punchT:-1,
  lLeg:stub(),rLeg:stub(),lArm:stub(),rArm:stub(),head:stub(),body:stub(),eyes:[],white:null,blinkAt:0};
 return g;
}

// Blend idle/walk/run by speed (0 idle, 1 walk, 2 run) and advance the animation.
let LOD_CAM=null;export function setLodCamera(c){LOD_CAM=c}
const _lp=new THREE.Vector3();
export function animateModelPerson(g,t,speed){
 const r=g.userData.rig;let dt=r.lastT==null?0:Math.min(.1,Math.max(0,t-r.lastT));r.lastT=t;
 if(LOD_CAM){g.getWorldPosition(_lp);const d2=_lp.distanceToSquared(LOD_CAM.position);const every=d2>140*140?8:d2>60*60?3:1;
  r.acc=(r.acc||0)+dt;r.tick=(r.tick||0)+1;if(r.tick%every)return;dt=Math.min(.3,r.acc);r.acc=0}
 if(r.mode==='sit'||r.mode==='dead'){r.mixer.update(dt);return}
 const s=Math.max(0,speed),w={idle:Math.max(0,1-s),walk:s<=1?Math.min(1,s):Math.max(0,2-s),run:Math.max(0,Math.min(1,s-1))};
 const sum=w.idle+w.walk+w.run||1;
 for(const k of ['idle','walk','run']){const a=r.actions[k];if(a)a.setEffectiveWeight(w[k]/sum)}
 if(r.actions.walk)r.actions.walk.setEffectiveTimeScale(Math.max(.6,Math.min(1.4,s)));
 if(r.actions.run)r.actions.run.setEffectiveTimeScale(Math.max(.8,Math.min(1.3,s/1.6)));
 r.mixer.update(dt);
}

// Play the punch clip once when a punch starts (p goes 0 -> 1 over the punch).
export function punchModel(g,p){
 const r=g.userData.rig,a=r.actions.punch;if(!a)return;
 if(p<.15&&(r.punchT<0||r.punchT>.5)){a.reset();a.setEffectiveWeight(1);a.fadeIn(.08).play()}
 if(p>.9&&a.isRunning())a.fadeOut(.2);
 r.punchT=p;
}

// Switch a person into a looping pose clip ('sit') or back to moving (null).
export function setModelPose(g,mode){
 const r=g.userData.rig;if(!r?.model||r.mode===mode)return;r.mode=mode;
 const sit=r.actions.sitting||r.actions.sit;
 const death=r.actions.death;
 if(mode==='sit'&&sit){death?.stop();for(const k of ['idle','walk','run'])r.actions[k]?.setEffectiveWeight(0);sit.reset().setEffectiveWeight(1).play()}
 else if(mode==='dead'&&death){for(const k of ['idle','walk','run'])r.actions[k]?.setEffectiveWeight(0);r.actions.punch?.stop();death.reset().setEffectiveWeight(1).setEffectiveTimeScale(1.6).play()}
 else{sit?.stop();death?.stop()}
}

// ---------- cars ----------
// A KayKit car scaled to `length` metres, nose toward +z, wheels on the ground. Each wheel gets its own
// pivot so the game can spin it (rotation.x) and steer the front pair (pivot rotation.y).
export function carFromModel(name,{length=4.2}={}){
 const src=props.get(name);if(!src)return null;
 const root=src.clone(true);root.updateMatrixWorld(true);
 const box=new THREE.Box3().setFromObject(root),k=length/Math.max(.001,box.max.z-box.min.z);
 root.scale.multiplyScalar(k);root.position.set(-(box.min.x+box.max.x)/2*k,-box.min.y*k,-(box.min.z+box.max.z)/2*k);
 const g=new THREE.Group();g.add(root);g.updateMatrixWorld(true);
 const wheels=[],steer=[];let wr=.36;
 const found=[];root.traverse(o=>{if(/wheel/i.test(o.name)&&o!==root)found.push(o)});
 for(const w of found){
  const wb=new THREE.Box3().setFromObject(w);wr=Math.max(.2,(wb.max.y-wb.min.y)/2);
  const pivot=new THREE.Group();pivot.position.copy(w.position);pivot.quaternion.copy(w.quaternion);w.parent.add(pivot);
  pivot.add(w);w.position.set(0,0,0);w.quaternion.identity();wheels.push(w);if(/front/i.test(w.name))steer.push(pivot);
 }
 return {g,wheels,steer,wr,len:length};
}

// ---------- guns (Quaternius "Animated FPS Guns", CC0) ----------
// Each gun is baked into a plain mesh that points down -z with the grip near the origin, sized for the
// first-person hands. Colours come from the part names, since the files ship without colours.
// [file, length, fix-up rotation after auto-orienting (checked by rendering each gun from the side)]
const GUN_FILES={gun_pistol:['pistol',.2,[0,0,Math.PI]],gun_revolver:['revolver',.22,[0,0,Math.PI]],gun_smg:['p90',.3,[0,Math.PI,0]],gun_shotgun:['shotgun',.44,[0,0,0]],gun_rifle:['rifle',.44,[0,0,0]],gun_sniper:['sniperrifle',.5,[0,0,Math.PI]]};
const GUN_COLORS=[[/bullet ?yellow/i,'#d8b23a',.7,.3],[/bullet ?orange/i,'#c9762e',.6,.35],[/bullet ?red/i,'#a82e28',.2,.5],[/bullet ?tip/i,'#b77a3a',.7,.3],
 [/light ?wood/i,'#a0703f',0,.65],[/dark ?wood|^wood/i,'#5e3a22',0,.65],[/green/i,'#3f5b38',.1,.55],[/barrel|muzzle/i,'#26282c',.85,.32],
 [/dark|black|trigger|magazine/i,'#1c1e22',.5,.42],[/metal/i,'#8a8f98',.9,.28]];
const gunMat=name=>{const hit=GUN_COLORS.find(([re])=>re.test(name||''));const [,c,m,r]=hit||[null,'#34373d',.6,.4];return new THREE.MeshStandardMaterial({name,color:c,metalness:m,roughness:r})};
const guns=new Map();
async function loadGuns(){
 await Promise.all(Object.entries(GUN_FILES).map(async([id,[file,len,fix]])=>{
  const root=await fbx.loadAsync(BASE+'guns/'+file+'.fbx');root.updateMatrixWorld(true);
  let mesh=null;root.traverse(o=>{if(o.isMesh&&!mesh)mesh=o});if(!mesh)return;
  const geo=mesh.geometry.clone();geo.applyMatrix4(mesh.matrixWorld);
  for(const k of ['skinIndex','skinWeight'])geo.deleteAttribute(k);
  // find the barrel (longest axis) and which end is the muzzle / which way is up
  const p=geo.attributes.position,min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9],sum=[0,0,0];
  for(let i=0;i<p.count;i++)for(let a=0;a<3;a++){const v=p.getComponent(i,a);if(v<min[a])min[a]=v;if(v>max[a])max[a]=v;sum[a]+=v}
  const size=[0,1,2].map(a=>max[a]-min[a]),cen=[0,1,2].map(a=>(max[a]+min[a])/2),mass=sum.map(v=>v/p.count);
  const order=[0,1,2].sort((a,b)=>size[b]-size[a]),fa=order[0],ua=order[1];
  const axis=(a,sgn)=>{const v=new THREE.Vector3();v.setComponent(a,sgn);return v};
  const f=axis(fa,Math.sign(cen[fa]-mass[fa])||1),u=axis(ua,Math.sign(cen[ua]-mass[ua])||1);
  const r=new THREE.Vector3().crossVectors(u,f.clone().negate());
  const basis=new THREE.Matrix4().makeBasis(r,u,f.clone().negate()).transpose();   // model -> gun space (muzzle at -z, up +y)
  geo.translate(-mass[0],-mass[1],-mass[2]);geo.applyMatrix4(basis);if(fix)geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...fix)));
  const k=len/size[fa];geo.scale(k,k,k);geo.computeBoundingBox();geo.computeVertexNormals();
  const mats=[].concat(mesh.material).map(m=>gunMat(m.name));
  guns.set(id,{geo,mats:mats.length===1?mats[0]:mats,len});
 }));
}
const gunsReady=loadGuns().catch(e=>console.warn('[novaweed] gun models unavailable',e));
export function gunFromModel(id){
 const src=guns.get(id);if(!src)return null;
 const g=new THREE.Group(),m=new THREE.Mesh(src.geo,src.mats);m.castShadow=false;g.add(m);
 const b=src.geo.boundingBox,muzzle=new THREE.Object3D();muzzle.position.set(0,b.max.y*.55,b.min.z-.01);g.add(muzzle);
 g.userData={muzzle,len:src.len};return g;
}
export const gunsLoaded=()=>guns.size>0;
export {gunsReady};

// ---------- Quaternius cars & buildings (CC0) ----------
// Realistic Car Pack + Public Transport Pack + Buildings Pack. Files use different axes, so each vehicle is
// turned to face +z (nose) with +y up using its wheels; wheels get spin + steer pivots like the KayKit cars.
const QCARS=['cop','cop_suv','normalcar1','normalcar2','suv','sportscar','sportscar2','taxi','ambulance','bus','schoolbus'];
const QBUILD=['building1_large','building1_small','building2_large','building2_small','building3_big','building3_small','building4','house1','house2'];
const NAMED={yellow:'#e8b923',red:'#c0392b',white:'#eeeeea',windows:'#18202b',window:'#18202b',bumper:'#2b2b2e',lights:'#ffe7a3',grey:'#7a7d84',gray:'#7a7d84',
 bottom:'#2b2d33',top:'#efefea',details:'#3a3d44',wheel:'#18181a',material:'#3a3d44',darkorange:'#c25e12',orange:'#e0731f',blue:'#3d6fbf',black:'#141416'};
function qMat(m){
 const name=(m.name||'').toLowerCase().replace(/[^a-z]/g,''),plain=m.color&&m.color.getHexString()==='ffffff';
 const col=plain&&!/^white/.test(name)?(NAMED[name]||NAMED[Object.keys(NAMED).find(k=>name.includes(k))]||'#9a9da3'):'#'+(m.color?.getHexString()||'9a9da3');
 const glass=/window/.test(name),light=/light/.test(name),paint=!glass&&!light&&!/black|grey|gray|bumper|bottom|wheel|detail/.test(name);
 return new THREE.MeshStandardMaterial({name:m.name,color:col,roughness:glass?.12:light?.3:paint?.38:.7,metalness:glass?.4:paint?.35:.1,
  emissive:light?col:'#000000',emissiveIntensity:light?.25:0,map:m.map||null});
}
const qcars=new Map(),qbuild=new Map();
async function loadQ(){
 await Promise.all([...QCARS.map(n=>['cars',n]),...QBUILD.map(n=>['buildings',n])].map(async([dirName,n])=>{
  const root=await fbx.loadAsync(BASE+dirName+'/'+n+'.fbx');
  root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material=Array.isArray(o.material)?o.material.map(qMat):qMat(o.material)}});
  root.updateMatrixWorld(true);(dirName==='cars'?qcars:qbuild).set(n,root);
 }));
}
const qReady=loadQ().catch(e=>console.warn('[novaweed] car/building models unavailable',e));
export {qReady};
const boxOf=objs=>{const b=new THREE.Box3();for(const o of objs){o.updateWorldMatrix(true,false);if(o.geometry){o.geometry.computeBoundingBox();b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))}}return b};
const meshesOf=root=>{const a=[];root.traverse(o=>{if(o.isMesh)a.push(o)});return a};

// A vehicle `length` metres long, nose toward +z, wheels on the ground, with spin/steer wheel pivots.
export function vehicleModel(name,{length=4.3}={}){
 const src=qcars.get(name);if(!src)return null;
 const root=src.clone(true);root.updateMatrixWorld(true);
 const all=meshesOf(root),wheels=all.filter(m=>/wheel/i.test(m.name)),front=wheels.filter(m=>/front/i.test(m.name)),back=wheels.filter(m=>/back|rear/i.test(m.name));
 const B=boxOf(all),size=B.getSize(new THREE.Vector3()),c=B.getCenter(new THREE.Vector3());
 const ax=['x','y','z'],la=ax.reduce((a,k)=>size[k]>size[a]?k:a,'x');
 const fc=boxOf(front.length?front:wheels).getCenter(new THREE.Vector3()),bc=boxOf(back.length?back:wheels).getCenter(new THREE.Vector3()),wc=boxOf(wheels.length?wheels:all).getCenter(new THREE.Vector3());
 const f=new THREE.Vector3();f[la]=Math.sign(fc[la]-bc[la])||1;
 const others=ax.filter(k=>k!==la),ua=Math.abs(c[others[0]]-wc[others[0]])>Math.abs(c[others[1]]-wc[others[1]])?others[0]:others[1];
 const u=new THREE.Vector3();u[ua]=Math.sign(c[ua]-wc[ua])||1;
 const xr=new THREE.Vector3().crossVectors(u,f),M=new THREE.Matrix4().makeBasis(xr,u,f).transpose();
 const turn=new THREE.Group();turn.quaternion.setFromRotationMatrix(M);const k=length/size[la];turn.scale.setScalar(k);turn.add(root);
 const g=new THREE.Group();g.add(turn);g.updateMatrixWorld(true);
 const gb=boxOf(all);turn.position.set(-(gb.min.x+gb.max.x)/2,-gb.min.y,-(gb.min.z+gb.max.z)/2);g.updateMatrixWorld(true);
 // wheel pivots in game axes: steer (y) > spin (x) > wheel mesh
 const spin=[],steer=[];let wr=.35;
 for(const w of wheels){const wb=boxOf([w]),wcen=wb.getCenter(new THREE.Vector3());wr=Math.max(.2,(wb.max.y-wb.min.y)/2);
  const st=new THREE.Group();st.position.copy(wcen);g.add(st);const sp=new THREE.Group();st.add(sp);g.updateMatrixWorld(true);sp.attach(w);
  spin.push(sp);if(/front/i.test(w.name))steer.push(st)}
 return {g,wheels:spin,steer,wr,len:length};
}

// A building scaled so its footprint fits `w` × `d` metres (uniform scale), front toward -z, on the ground.
export function buildingModel(name,{w=10,d=10,maxScale=3}={}){
 const src=qbuild.get(name);if(!src)return null;
 const root=src.clone(true);root.updateMatrixWorld(true);const all=meshesOf(root),B=boxOf(all),s=B.getSize(new THREE.Vector3());
 const k=Math.min(maxScale,w/s.x,d/s.z);root.scale.multiplyScalar(k);root.updateMatrixWorld(true);
 const b=boxOf(all);root.position.set(-(b.min.x+b.max.x)/2,-b.min.y,-(b.min.z+b.max.z)/2);
 const g=new THREE.Group();g.add(root);g.userData.size={w:s.x*k,h:s.y*k,d:s.z*k};return g;
}
export const qLoaded=()=>qcars.size>0;

// ---------- fish (Quaternius "Fish Pack Animated", CC0) ----------
const FISH_FILES=['fish1','fish2','fish3','shark'],fishSrc=new Map();
export const fishReady=Promise.all(FISH_FILES.map(async n=>{
 const root=await fbx.loadAsync(BASE+'fish/'+n+'.fbx');
 root.traverse(o=>{if(!o.isMesh)return;o.frustumCulled=false;const mk=m=>new THREE.MeshStandardMaterial({name:m.name,color:m.color.clone(),roughness:.32,metalness:.2});o.material=Array.isArray(o.material)?o.material.map(mk):mk(o.material)});
 root.updateMatrixWorld(true);fishSrc.set(n,root);
})).catch(e=>console.warn('[novaweed] fish models unavailable',e));
// A swimming fish `length` metres long along z, centred on its middle. Returns {g, mixer}.
export function fishModel(name,length=.4,tint=null){
 const src=fishSrc.get(name);if(!src)return null;
 const m=cloneSkinned(src);m.updateMatrixWorld(true);const all=meshesOf(m),b=boxOf(all),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
 const k=length/Math.max(.001,s.z);m.scale.multiplyScalar(k);m.position.set(-c.x*k,-c.y*k,-c.z*k);
 if(tint)m.traverse(o=>{if(o.isMesh){const t=mt=>/body|top/i.test(mt.name)?Object.assign(mt.clone(),{color:new THREE.Color(tint)}):mt;o.material=Array.isArray(o.material)?o.material.map(t):t(o.material)}});
 const g=new THREE.Group();g.add(m);const mixer=new THREE.AnimationMixer(m);if(src.animations[0])mixer.clipAction(src.animations[0]).play();
 return {g,mixer};
}
