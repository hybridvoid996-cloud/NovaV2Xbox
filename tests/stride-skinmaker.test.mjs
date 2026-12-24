import {registerHooks} from "node:module";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const hooks=registerHooks({resolve(id,ctx,next){
  if(id.startsWith("/vendor/"))return {url:new URL("../Public"+id,import.meta.url).href,shortCircuit:true};
  return next(id,ctx)
}});
const {GLTFLoader}=await import("/vendor/three/addons/loaders/GLTFLoader.js");
const {jointName,licence,niceName,open,build,pack,trial,SkinError}=await import("../Public/stride/skin-intake.mjs");
const {repair,calm,giveSkeleton}=await import("../Public/stride/skin-repair.mjs?v=2");
const {prepareMade}=await import("../Public/stride/made.mjs");
hooks.deregister();
globalThis.self=globalThis;
globalThis.Image=class{height=1;set src(value){queueMicrotask(()=>this.onload())}};
globalThis.createImageBitmap=async()=>({width:1,height:1});
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
const loader=new GLTFLoader(), file=name=>readFileSync(new URL("../Public/stride/"+name,import.meta.url));
const buffer=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length);
// The same model as another program would have saved it.
function edit(bytes,change){
  const n=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+n));change(doc);
  let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc(-json.length&3,32)]);
  const head=Buffer.from(bytes.subarray(0,20));head.writeUInt32LE(20+json.length+bytes.length-20-n,8);head.writeUInt32LE(json.length,12);
  return Buffer.concat([head,json,bytes.subarray(20+n)]);
}
async function make(bytes,fix){
  const skin=await open(buffer(bytes),loader),built=build(skin,fix),made=await pack(built,async()=>({bytes:new Uint8Array(8),alpha:false}));
  const model=prepareMade((await loader.parseAsync(made.buffer,"")).scene);
  return {skin,built,made,result:trial(model)};
}
const aura=file("shop/aura.glb"),joints=doc=>doc.skins[0].joints.map(i=>doc.nodes[i]);
const mixamo={pelvis:"Hips",spine_01:"Spine",spine_03:"Spine1",spine_05:"Spine2",neck_01:"Neck",head:"Head",clavicle:"Shoulder",upperarm:"Arm",lowerarm:"ForeArm",hand:"Hand",thigh:"UpLeg",calf:"Leg",foot:"Foot",ball:"ToeBase"};
const rename=namer=>doc=>joints(doc).forEach((n,i)=>{const k=jointName(n.name);n.name=(k&&namer(k))??"extra"+i});
const good=({result})=>assert.ok(result.ok,JSON.stringify(result));

test("joint names from the usual programs are understood",()=>{
  for(const [name,joint] of Object.entries({"mixamorig:LeftForeArm":"lowerarm_l","mixamorigRightUpLeg_055":"thigh_r","mixamorig:LeftHandThumb2":"thumb_02_l","mixamorig1:RightArm":"upperarm_r","Bip01 L Calf":"calf_l","Bip001 R Finger12":"index_03_r","J_Bip_L_UpperArm":"upperarm_l","J_Bip_R_Little1":"pinky_01_r","upper_arm.L":"upperarm_l","shin.R":"calf_r","f_index.01.L":"index_01_l","spine_01_05_9_20":"spine_01","hand_l_013_17_28":"hand_l",Hips:"pelvis","J_Bip_C_UpperChest":"spine"}))assert.equal(jointName(name),joint,name);
  for(const name of ["LeftToe_End","HeadTop_End","lowerarm_twist_01_l_033","ik_hand_l","index_03_l_end_0185","L_eye_lid","weapon_r"])assert.equal(jointName(name),null,name);
});
test("a normal download becomes a skin that moves cleanly",async()=>{
  const r=await make(aura);good(r);assert.equal(r.built.added.length,0);assert.ok(r.built.height>1.55&&r.built.height<1.8);
});
test("a Mixamo skeleton works, with the missing back joints filled in",async()=>{
  const r=await make(edit(aura,rename(k=>{const m=/^(.*?)(?:_([lr]))?$/.exec(k),f=/^(thumb|index|middle|ring|pinky)_0(\d)$/.exec(m[1]),side=m[2]?(m[2]==="l"?"Left":"Right"):"";
    const n=f?"Hand"+f[1][0].toUpperCase()+f[1].slice(1)+f[2]:mixamo[m[1]];return n&&"mixamorig:"+side+n})));
  good(r);assert.deepEqual(r.built.added.filter(k=>k.startsWith("spine")).sort(),["spine_02","spine_04"]);
});
test("no fingers, no toes and one back joint still works",async()=>{
  const r=await make(edit(aura,rename(k=>/^(thumb|index|middle|ring|pinky|ball|clavicle|neck)|spine_0[2-5]/.test(k)?null:k)));good(r);assert.ok(r.built.added.length>10);
});
test("a model saved lying down, sideways and 100 times too big is stood up",async()=>{
  const r=await make(edit(aura,doc=>{const s=doc.scenes[doc.scene??0];doc.nodes.push({name:"holder",rotation:[.5,.5,.5,.5],scale:[100,100,100],children:s.nodes});s.nodes=[doc.nodes.length-1]}),{pose:true});
  good(r);assert.ok(r.built.height>1.55&&r.built.height<1.8);
});
test("left and right that were mixed up are switched back",async()=>{
  const r=await make(edit(aura,rename(k=>k.replace(/_([lr])$/,(_,s)=>s==="l"?"_r":"_l"))));
  assert.equal(r.built.swapped,true);good(r);
});
test("size, height and hidden parts are applied",async()=>{
  const plain=await make(aura),r=await make(aura,{size:.8,lift:.1,hidden:new Set([0])});
  assert.ok(r.built.triangles<plain.built.triangles);
  const low=b=>Math.min(...b.groups.flatMap(g=>g.P.filter((_,i)=>i%3===1)));
  assert.ok(Math.abs(low(r.built)-low(plain.built)*.8-.1)<.12);
});
test("a finished skin can go through again unchanged",async()=>{
  const once=await make(aura),twice=await make(Buffer.from(once.made));good(twice);assert.ok(Math.abs(once.built.height-twice.built.height)<.01);
});
test("files that can't be skins are refused with a reason",async()=>{
  const refused=(p,text)=>assert.rejects(p,e=>e instanceof SkinError&&text.test(e.message));
  await refused(make(file("chest.glb")),/no skeleton/);
  await refused(make(Buffer.from("just some text, not a model")),/\.glb file/);
  await refused(make(aura.subarray(0,5000)),/damaged/);
  await refused(make(file("crowbar.glb")),/skeleton/);
  await refused(make(aura,{hidden:new Set([0,1,2,3])}),/hidden/);
});
test("licences and names are read from the file",()=>{
  assert.equal(licence("CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)").ok,true);
  assert.equal(licence("CC-BY-NC-ND-4.0").ok,false);assert.equal(licence("CC-BY-NC-4.0").ok,null);assert.equal(licence("").ok,null);
  assert.equal(niceName("Fortnite Aura"),"Aura");assert.equal(niceName("Yeat model but in fortnite"),"Yeat");assert.equal(niceName("Renegade Raider Fortnite Skin - Seasonal Shop"),"Renegade Raider");assert.equal(niceName("The Knight of Dawn"),"Knight Of Dawn");assert.equal(niceName("","tom_lizard_fortnite_skin.glb"),"Tom Lizard");
});

// ---------- repairs ----------
const blank=async()=>({bytes:new Uint8Array(8),alpha:false});
const test1=async built=>trial(prepareMade((await loader.parseAsync((await pack(built,blank)).buffer,"")).scene));
const fix=(skin,settings={turn:0,size:1,lift:0,hidden:new Set(),pose:false},free=true)=>repair(settings,{build:async set=>build(skin,set),test:test1},free);
// Finished skins with the skeleton thrown away, the way many free models come.
async function bare(name,change=()=>{}){
  const made=Buffer.from((await make(file(name))).made);
  return edit(made,doc=>{delete doc.skins;for(const n of doc.nodes)delete n.skin;for(const m of doc.meshes)for(const p of m.primitives){delete p.attributes.JOINTS_0;delete p.attributes.WEIGHTS_0}change(doc)});
}
const holder=more=>doc=>{const s=doc.scenes[0];doc.nodes.push({name:"holder",children:s.nodes,...more});s.nodes=[doc.nodes.length-1]};
const load=async bytes=>open(buffer(bytes),loader);
const at=(built,k)=>built.joints.find(j=>j.key===k).p;

for(const name of ["shop/aura.glb","dahlia.glb","lizard.glb","shop/travis.glb"])test(name+" gets a new skeleton close to its real one",async()=>{
  const real=(await make(file(name))).built,skin=await load(await bare(name));assert.equal(skin.rigged,true);
  const r=await fix(skin);assert.ok(r.result.ok,JSON.stringify({...r.result,bad:0}));
  const size=at(real,"head").y/at(r.built,"head").y;
  for(const k of ["hand_l","hand_r","foot_l","foot_r","calf_l","upperarm_r","pelvis"]){const d=at(real,k).distanceTo(at(r.built,k).clone().multiplyScalar(size));assert.ok(d<.16,k+" is "+d.toFixed(2)+" m off")}
});
test("a model without a skeleton can lie down, face backwards or be huge",async()=>{
  for(const more of [{rotation:[Math.SQRT1_2,0,0,Math.SQRT1_2]},{rotation:[0,1,0,0]},{rotation:[0,Math.SQRT1_2,0,Math.SQRT1_2],scale:[90,90,90]}]){
    const skin=await load(await bare("shop/aura.glb",holder(more))),r=await fix(skin);assert.ok(r.result.ok,JSON.stringify(more));
    // Toes in front of the ankle means it faces the right way.
    const low=r.built.groups.flatMap(g=>{const z=[];for(let i=0;i<g.P.length;i+=3)if(g.P[i+1]<.04)z.push(g.P[i+2]);return z}),ankle=at(r.built,"foot_l").z;
    assert.ok(Math.max(...low)-ankle>ankle-Math.min(...low),"faces forward");
  }
});
test("a skeleton with useless names or a missing hand is replaced",async()=>{
  for(const namer of [()=>null,k=>k==="hand_l"?null:k]){const skin=await load(edit(aura,rename(namer)));assert.equal(skin.rigged,true);assert.ok(skin.trouble);assert.ok((await fix(skin)).result.ok)}
});
test("things that aren't people don't get a skeleton",async()=>{
  for(const name of ["chest.glb","bus.glb","crowbar.glb","star.glb","ice-breaker.glb"])await assert.rejects(load(file(name)),SkinError,name);
});
test("skin that stretches is calmed down",async()=>{
  const skin=await load(aura),broken=()=>{const b=build(skin),hand=b.joints.findIndex(j=>j.key==="hand_l");let n=0;for(const g of b.groups)for(let i=0;i<g.P.length/3;i++){const x=g.P[i*3],y=g.P[i*3+1];if(y>.95&&y<1.02&&x>.02&&x<.1){g.J[i*4]=hand;g.W.splice(i*4,4,1,0,0,0);n++}}assert.ok(n>20);return b};
  const before=await test1(broken());assert.ok(before.stretch>.25);
  const r=await repair({turn:0,size:1,lift:0,hidden:new Set(),pose:false},{build:async()=>broken(),test:test1},false);
  assert.ok(r.result.stretch<.2,"still "+r.result.stretch);assert.match(r.fixes.join(),/stretched/);
});
test("a skin that sinks is raised, but only on the first try",async()=>{
  const skin=await load(aura),low={turn:0,size:1,lift:-.09,hidden:new Set(),pose:false};
  const r=await fix(skin,low);assert.ok(r.result.sink<.06);assert.ok(r.set.lift>low.lift);assert.match(r.fixes.join(),/Raised/);
  const mine=await fix(skin,low,false);assert.equal(mine.set.lift,low.lift);assert.deepEqual(mine.fixes,[]);
});
test("a good skin is left alone",async()=>{assert.deepEqual((await fix(await load(aura))).fixes,[])});
test("a very detailed model is thinned out and keeps its shape",async()=>{
  // Every triangle becomes four, three times over for the smaller parts.
  const skin=await load(aura);
  for(const p of skin.parts){const g=p.mesh.geometry.toNonIndexed(),out={};
    for(const [k,a] of Object.entries(g.attributes)){const n=a.itemSize,A=[];for(let t=0;t<a.count;t+=3){const c=[0,1,2].map(i=>Array.from({length:n},(_,j)=>a.getComponent(t+i,j))),m=(x,y)=>k==="skinIndex"?x:x.map((v,i)=>(v+y[i])/2),[ab,bc,ca]=[k.startsWith("skin")?c[0]:m(c[0],c[1]),k.startsWith("skin")?c[0]:m(c[1],c[2]),k.startsWith("skin")?c[0]:m(c[2],c[0])],q=k.startsWith("skin")?[c[0],c[0],c[0]]:c;A.push(...[q[0],ab,ca,ab,q[1],bc,ca,bc,q[2],ab,bc,ca].flat())}out[k]=new a.constructor(k==="skinIndex"?new Uint16Array(A):new Float32Array(A),n)}
    const G=new p.mesh.geometry.constructor();for(const k in out)G.setAttribute(k,out[k]);p.mesh.geometry=G}
  const b=build(skin);assert.ok(b.before>14e4);assert.ok(b.triangles<=9e4&&b.triangles>3e4,"now "+b.triangles);assert.ok(Math.abs(b.height-build(await load(aura)).height)<.03);
});
test("a broken picture only costs that part its texture",async()=>{
  const b=build(await load(aura));b.groups[0].material.map??=b.groups.find(g=>g.material.map)?.material.map;let n=0;
  const made=await pack(b,async()=>{if(!n++)throw Error("broken");return {bytes:new Uint8Array(8),alpha:false}});
  assert.equal(b.lost,1);assert.ok((await loader.parseAsync(made.buffer,"")).scene);
});
test("hair that hangs through the floor is shortened instead of lifting the whole skin",async()=>{
  const skin=await load(aura),long=()=>{const b=build(skin);for(const g of b.groups){const head=new Set(b.joints.flatMap((j,i)=>{let k=j;while(k&&k.key!=="head")k=k.parent;return k?[i]:[]}));for(let i=0;i<g.P.length/3;i++)if(head.has(g.J[i*4])&&g.P[i*3+1]<1.5)g.P[i*3+1]-=(1.5-g.P[i*3+1])*16}return b};
  const before=await test1(long());assert.ok(before.sink>.06,"sinks "+before.sink);
  const r=await repair({turn:0,size:1,lift:0,hidden:new Set(),pose:false},{build:async()=>long(),test:test1},true);
  assert.ok(r.result.sink<.06,"still "+r.result.sink);assert.equal(r.set.lift,0);assert.match(r.fixes.join(),/Shortened/);
});
test("colors stored in the shine picture are moved back",async()=>{
  const skin=await load(edit(aura,doc=>{doc.extensionsUsed=[...(doc.extensionsUsed??[]),"KHR_materials_pbrSpecularGlossiness"];for(const m of doc.materials){const t=m.pbrMetallicRoughness?.baseColorTexture;delete m.pbrMetallicRoughness;m.extensions={KHR_materials_pbrSpecularGlossiness:{diffuseFactor:[0,0,0,1],specularGlossinessTexture:t??{index:0}}}}}));
  assert.equal(skin.recolored,true);assert.ok(build(skin).groups.every(g=>g.material.map&&g.material.color.r===1));
});
test("a part saved far away is left out by name",async()=>{
  // Glasses that ended up under the ground, as in some converted files.
  const skin=await load(aura),far=skin.parts[0].mesh.clone();far.geometry=far.geometry.clone();far.geometry.translate(0,-2300,0);far.skeleton=skin.parts[0].mesh.skeleton;skin.parts[0].mesh.parent.add(far);far.updateMatrixWorld(true);
  const height=build(skin).height;skin.parts.push({...skin.parts[0],i:99,name:"glasses",mesh:far});
  const b=build(skin);assert.deepEqual(b.left,["glasses"]);assert.ok(Math.abs(b.height-height)<.001);
});
