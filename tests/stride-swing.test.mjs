import {registerHooks} from "node:module";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const hooks=registerHooks({resolve(id,ctx,next){
  if(id.startsWith("/vendor/"))return {url:new URL("../Public"+id,import.meta.url).href,shortCircuit:true};
  return next(id,ctx)
}});
const {GLTFLoader}=await import("/vendor/three/addons/loaders/GLTFLoader.js");
const {Runner,rig}=await import("../Public/stride/motion.mjs");
const {shotEffects}=await import("../Public/stride/shots.mjs");
const T=await import("/vendor/three/three.module.min.js");
const {magazine,flashPoint}=await import("../Public/stride/magazine.mjs");
const {items}=await import("../Public/stride/loadout.mjs");
const {propGeometry}=await import("../Public/stride/props.mjs");
const {prepareSkin}=await import("../Public/stride/outfits.mjs");
hooks.deregister();
test("shot visuals reuse the same flash and trail pool and clear after each burst",t=>{
  globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{
    get:()=>()=>({addColorStop(){}})
  })})};
  t.after(()=>delete globalThis.document);
  const scene=new T.Scene(), camera=new T.PerspectiveCamera();
  const effects=shotEffects(scene);
  const [lines,flash]=scene.children;
  for(const wide of [true,false,true]){
    effects.burst(new T.Vector3(),new T.Vector3(0,0,-12),camera,wide);
    effects.update(0);
    assert.ok(flash.visible && lines.visible);
    const centers=new Set();
    for(let i=0;i<lines.count;i+=2){
      const matrix=new T.Matrix4();
      lines.getMatrixAt(i,matrix);
      assert.ok(matrix.elements.every(Number.isFinite));
      centers.add(matrix.elements.slice(12,14).join(","));
    }
    assert.equal(centers.size,wide?9:1);
    effects.update(.09);
    assert.ok(!flash.visible && lines.visible);
    effects.update(.08);
    assert.ok(!lines.visible);
    assert.equal(scene.children.length,2);
  }
});
async function character(t,id="dahlia"){
  globalThis.self=globalThis;
  globalThis.createImageBitmap=async()=>({width:1,height:1});
  globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
  t.after(()=>{delete globalThis.document;delete globalThis.self;delete globalThis.createImageBitmap});
  const loader=new GLTFLoader();
  const load=async name=>{
    const bytes=readFileSync(new URL("../Public/stride/"+name+".glb",import.meta.url));
    return (await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),"")).scene;
  }
  const wand=await load("star"), doll=rig(prepareSkin(await load(id),id),wand), player=new Runner();
  return {wand,doll,player};
}
test("classic crouch blends from sprint without sliding and reverses smoothly",()=>{
  const p=new Runner(), input={x:0,z:1,fast:true,yaw:0};
  for(const allowSlide of [false,true]){
    p.reset();
    for(let i=0;i<60;i++)p.step(1/120,input);
    p.step(1/120,{...input,low:true,allowSlide});
    assert.equal(p.slide>0,allowSlide);
    if(allowSlide) continue;
    for(let i=0;i<8;i++)p.step(1/120,{...input,low:true});
    const midway=p.duck;
    assert.ok(midway>.35&&midway<.75);
    p.step(1/120,input);
    assert.ok(p.duck<midway&&p.duck>midway-.1);
    for(let i=0;i<30;i++)p.step(1/120,{...input,low:true});
    assert.equal(p.duck,1);
    assert.equal(p.speed,2.4);
    for(let i=0;i<30;i++)p.step(1/120,input);
    assert.equal(p.duck,0);
  }
});
test("forward jog plants each sole and drives the opposite shoulder at 30, 60 and 120 fps",async t=>{
  const {doll,player}=await character(t);
  const joints={};
  doll.actor.traverse(b=>{if(b.isBone)joints[b.name.replace(/_0\d+$/,"")]=b;});
  const point=name=>joints[name].getWorldPosition(player.pos.clone());
  for(const fps of [30,60,120]){
    player.reset();
    const positions=[null,null], extrema=[0,0];
    let minTwist=Infinity,maxTwist=-Infinity,contacts=0;
    for(let tick=1;tick<=240;tick++){
      player.step(1/120,{x:0,z:1,yaw:0});
      if(tick%(120/fps))continue;
      doll.apply(player,1/fps);
      if(tick<60)continue;
      const twist=point("upperarm_l").z-point("upperarm_r").z;
      minTwist=Math.min(minTwist,twist);
      maxTwist=Math.max(maxTwist,twist);
      for(const i of [0,1]){
        const foot=point(i?"foot_r":"foot_l"),phase=(player.phase+i*.5)%1;
        extrema[i]=Math.max(extrema[i],foot.y);
        if(phase>.045 && phase<.14){
          if(positions[i]){
            assert.ok(foot.distanceTo(positions[i])<.025,"support foot stays planted");
            contacts++;
          }
          positions[i]=foot;
        }else positions[i]=null;
      }
    }
    assert.ok(contacts>=2);
    assert.ok(extrema.every(y=>y>.41),"both heels fold up behind the runner");
    assert.ok(maxTwist-minTwist>.11,"shoulder drive is visible from behind");
  }
});
test("crouch steps keep the head lower and steadier than the upright walk",async t=>{
  const {doll,player}=await character(t);
  let head;
  doll.actor.traverse(b=>{if(b.isBone && b.name.replace(/_0\d+$/,"")==="head")head=b;});
  function sample(low){
    player.reset();
    const heights=[];
    for(let i=0;i<120;i++){
      player.step(1/60,{x:0,z:1,slow:!low,low,yaw:0});
      doll.apply(player,1/60);
      if(i>=60)heights.push(head.getWorldPosition(player.pos.clone()).y);
    }
    return {highest:Math.max(...heights),range:Math.max(...heights)-Math.min(...heights)};
  }
  const walk=sample(false), crouch=sample(true);
  assert.ok(walk.highest-crouch.highest>.21);
  assert.ok(crouch.range<walk.range);
});
test("changing direction and crouching blend cadence without restarting the stride",()=>{
  const p=new Runner();
  function travel(x,z,low=false){
    for(let i=0;i<120;i++){
      const before=p.phase;
      p.step(1/120,{x,z,low,yaw:0});
      assert.ok((1+p.phase-before)%1<.02);
    }
    return p.frequency;
  }
  const forward=travel(0,1), backward=travel(0,-1);
  assert.ok(forward>backward+.1);
  const left=travel(-1,0),right=travel(1,0);
  assert.ok(Math.abs(left-right)<.01);
  assert.ok(travel(1,0,true)<right-.35);
  assert.ok(travel(0,1,true)<forward-.35);
});
test("walking stays upright and crouching keeps feet and knees under the hips",async t=>{
  const {doll,player}=await character(t), joints={};
  doll.actor.traverse(b=>{if(b.isBone) joints[b.name.replace(/_0\d+$/,"")]=b;});
  const point=name=>joints[name].getWorldPosition(player.pos.clone());
  for(const [z,low] of [[1,false],[0,true],[1,true],[-1,true]]){
    player.reset();
    for(let i=0;i<125;i++){
      player.step(1/60,{x:0,z,low,yaw:0});
      doll.apply(player,1/60);
      if(i<60)continue;
      if(!low)assert.ok(Math.abs(point("head").z-point("pelvis").z)<.065);
      else {
        assert.ok(Math.abs(point("foot_l").x-point("foot_r").x)<.23);
        assert.ok(Math.abs(point("calf_l").x-point("calf_r").x)<.28);
      }
    }
  }
});
test("side steps stay compact, cross behind the planted leg and clear both shins on back diagonals",async t=>{
  const {doll,player}=await character(t), joints={};
  doll.actor.traverse(b=>{if(b.isBone) joints[b.name.replace(/_0\d+$/,"")]=b;});
  const point=name=>joints[name].getWorldPosition(player.pos.clone());
  for(const low of [false,true])for(const x of [-1,1])for(const z of [0,-1]){
    player.reset();
    let spread=0,cross=0,gap=Infinity;
    for(let i=0;i<135;i++){
      player.step(1/60,{x,z,low,yaw:0});
      doll.apply(player,1/60);
      if(i<65)continue;
      const l=point("foot_l"),r=point("foot_r"),lk=point("calf_l"),rk=point("calf_r");
      spread=Math.max(spread,l.x-r.x);
      cross=Math.min(cross,l.x-r.x);
      for(let j=0;j<=5;j++)for(let k=0;k<=5;k++){
        gap=Math.min(gap,l.clone().lerp(lk,j/5).distanceTo(r.clone().lerp(rk,k/5)));
      }
    }
    if(z===0){
      assert.ok(spread>(low?.35:.52) && cross<(low?-.18:-.4),"visible crossover in both directions");
      assert.ok(spread<(low?.52:.72),"no wide split at full extension");
    }
    assert.ok(gap>.14,"legs clear each other throughout the step");
  }
});
test("equipment is visible only in hand, including after a build or edit",async t=>{
  const {doll,player}=await character(t);
  const root=doll.actor.clone(false);
  const model={root,item:{right:player.pos.clone().setScalar(0),left:player.pos.clone().setScalar(.1)},rise:0,pulse:0};
  for(const [held,active,editing] of [[true,false,false],[false,false,false],[true,false,false],[false,true,false],[false,true,true],[true,false,false]]){
    doll.apply(player,1/60,{active,editing},{held,model});
    assert.equal(root.visible,held && !active);
  }
});
test("Star Wand alternates overhead arcs, then settles into carry",async t=>{
  const {wand,doll,player}=await character(t);
  const tick=()=>{
    player.step(1/120,{x:0,z:0,yaw:0});
    doll.apply(player,1/120);
    return wand.localToWorld(wand.position.clone().set(.014,.49,.07));
  };
  for(let i=0;i<120;i++)tick();
  const ends=[];
  let last;
  for(let n=0;n<4;n++){
    assert.ok(doll.swing());
    const points=Array.from({length:69},tick);
    assert.ok(points[23].y>points[50].y+1);
    assert.ok(points[35].z>points[23].z);
    ends.push(points[50].x);
    assert.ok(points[49].x*points[67].x<0,"wand crosses behind the shoulder");
    if(last) assert.ok(points[0].distanceTo(last)<.35);
    last=points.at(-1);
    for(let i=1;i<points.length;i++)assert.ok(points[i].distanceTo(points[i-1])<.35);
  }
  assert.ok(ends[0]*ends[1]<0);
  for(let i=0;i<40;i++){
    const point=tick();
    assert.ok(point.distanceTo(last)<.35,"smooth recovery");
    last=point;
  }
  assert.equal(doll.swinging,false);
});

test("each loadout has unique zoom and sight, independent refills and an anchored flash",async t=>{
  // Node has no pictures; this stands in for the check that WebP works.
  globalThis.Image??=class{set src(_){queueMicrotask(()=>{this.height=1;this.onload?.()})}};
  const {doll,player}=await character(t);
  const zooms=new Set(),sights=new Set();
  for(const item of items){
    const mag=magazine(item.id);
    zooms.add(mag.fov);
    sights.add(mag.path);
    let shape;
    {
      const bytes=readFileSync(new URL("../Public/stride/gear/"+item.id+".glb",import.meta.url));
      shape=propGeometry((await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),"")).scene);
    }
    shape.scale.setScalar(item.size);
    const tip=flashPoint(shape);
    assert.ok(tip.toArray().every(Number.isFinite));
    assert.ok(tip.z>item.size*.49);
    const model={root:new T.Group(),item,mag,rise:1,pulse:0};
    mag.ammo--;
    mag.reload();
    mag.tick(.65);
    assert.ok(mag.progress>0 && mag.progress<1);
    doll.apply(player,.016,null,{model,held:true});
    assert.ok(model.root.rotation.z<-.3);
    mag.tick(2);
    assert.equal(mag.ammo,mag.capacity);
    assert.equal(mag.progress,0);
  }
  assert.equal(zooms.size,items.length);
  assert.equal(sights.size,items.length);
});

test("Lara fits the existing walking, crouch, swing and building poses",async t=>{
  const {doll,player}=await character(t,"lara");
  const joints={};
  doll.actor.traverse(o=>{if(o.isBone)joints[o.name.replace(/_0\d+$/,"")]=o;});
  assert.ok(Math.abs(joints.pelvis.getWorldPosition(new T.Vector3()).y-.98)<.01);
  const bounds=new T.Box3().setFromObject(doll.actor.children[0],true);
  assert.ok(bounds.max.y>1.6 && bounds.max.y<1.8 && Math.abs(bounds.min.y)<.01, JSON.stringify(bounds));
  for(let i=0;i<150;i++){
    if(i===60)assert.ok(doll.swing());
    player.step(1/60,{yaw:0,z:1,x:0,low:i>35 && i<60});
    doll.apply(player,1/60,{active:i>115});
    for(const name of ["hand_l","hand_r","foot_l","foot_r","head"])
      assert.ok(joints[name].getWorldPosition(new T.Vector3()).toArray().every(Number.isFinite));
  }
});

test("classic movement keeps normal, sprint, precision and build speeds distinct",()=>{
  for(const [x,z] of [[0,1],[1,1],[-1,1],[1,0],[-1,0],[1,-1],[-1,-1],[0,-1]]){
    for(const [keys,active,expected] of [
      [{},false,z<0?3.6:4.3],
      [{fast:true},false,z>0?5.95:z<0?3.6:4.3],
      [{fast:true},true,z<0?3.6:4.3],
      [{slow:true},false,2.2],
      [{low:true},false,2.4],
    ]){
      const p=new Runner();
      for(let i=0;i<120;i++)p.step(1/120,{yaw:0,x,z,...keys},{active,resolve:()=>Infinity});
      assert.ok(Math.abs(p.speed-expected)<.001);
      for(let i=0;i<10;i++)p.step(1/120,{yaw:0,x:0,z:0});
      assert.equal(p.speed,0);
    }
  }
});
