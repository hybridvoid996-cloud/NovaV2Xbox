import {registerHooks} from "node:module";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const hooks=registerHooks({resolve(id,ctx,next){
  if(id.startsWith("/vendor/"))return {url:new URL("../Public"+id,import.meta.url).href,shortCircuit:true};
  return next(id,ctx)
}});
const {GLTFLoader}=await import("/vendor/three/addons/loaders/GLTFLoader.js");
const T=await import("/vendor/three/three.module.min.js");
const {Runner,rig}=await import("../Public/stride/motion.mjs");
const {catalog,cosmetic}=await import("../Public/stride/catalog.mjs");
const {glider,gliderIds}=await import("../Public/stride/gliders.mjs");
hooks.deregister();
globalThis.self=globalThis;
// GLTFLoader probes WebP support before using the bitmap stub in this rig test.
globalThis.Image=class {
  height=1;
  set src(value){queueMicrotask(()=>this.onload())}
};
globalThis.createImageBitmap=async()=>({width:1,height:1});
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
const loader={async loadAsync(file){
  const bytes=readFileSync(new URL("../Public/stride/"+file,import.meta.url));
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),"");
}};
const ids=type=>[...catalog.values()].filter(it=>it.type===type).map(it=>it.id);

for(const id of ids("skin"))test(id+" moves without stretching and reaches the pickaxe",async()=>{
  const model=await cosmetic(loader,id), doll=rig(model,new T.Group()), player=new Runner();
  const meshes=[];
  model.traverse(o=>{if(o.isSkinnedMesh&&o.visible)meshes.push(o)});
  const points=mesh=>{
    const out=[];
    for(let i=0;i<mesh.geometry.attributes.position.count;i++)
      out.push(mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld));
    return out;
  };
  doll.actor.updateMatrixWorld(true);
  const rest=meshes.map(points);
  doll.drawWand();
  for(const running of [false,true]){
    for(let i=0;i<75;i++){player.step(1/120,{x:0,z:+running,yaw:0});doll.apply(player,1/120)}
    doll.actor.updateMatrixWorld(true);
    const scale=doll.actor.scale.x;
    meshes.forEach((mesh,m)=>{
      const now=points(mesh),index=mesh.geometry.index;
      let worst=0;
      for(let i=0;i<index.count;i+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){
        const p=index.getX(i+a),q=index.getX(i+b);
        worst=Math.max(worst,now[p].distanceTo(now[q])/scale-rest[m][p].distanceTo(rest[m][q]));
      }
      assert.ok(worst<.2,"a triangle grew by "+worst.toFixed(2)+" m");
      for(const p of now)assert.ok(p.y>player.pos.y-.06,"nothing hangs through the floor");
    });
    if(running)continue;
    // Both palms close around the shaft, one above the other.
    for(const [side,step] of [["r",1],["l",-1]]){
      let wrist;
      model.traverse(o=>{if(o.isBone&&o.name.replace(/_0\d+$/,"")==="hand_"+side)wrist=o.getWorldPosition(new T.Vector3())});
      const grip=doll.wand.localToWorld(new T.Vector3(.013,-.359+step*.151,.07));
      assert.ok(wrist.distanceTo(grip)<.15,side+" hand is "+wrist.distanceTo(grip).toFixed(2)+" m from the handle");
    }
  }
});

for(const id of ids("tool"))test(id+" puts its handle where both hands close",async()=>{
  const tool=await cosmetic(loader,id), ray=new T.Raycaster();
  tool.traverse(o=>{if(o.isMesh){o.material.side=T.DoubleSide;assert.ok(o.material.metalness<=.47,"bare metal renders black")}});
  tool.updateMatrixWorld(true);
  for(const y of [-.51,-.208])for(const axis of ["x","z"]){
    const center={x:.013,z:.07},from=new T.Vector3(.013,y,.07),dir=new T.Vector3();
    from[axis]=3;dir[axis]=-1;
    ray.set(from,dir);
    const hits=ray.intersectObject(tool,true).map(h=>h.point[axis]);
    assert.ok(hits.length,"the hand closes on the handle");
    const middle=(Math.max(...hits)+Math.min(...hits))/2;
    assert.ok(Math.abs(middle-center[axis])<.045,axis+" is off by "+(middle-center[axis]).toFixed(3));
  }
});

test("the two regular gliders are free, the pass gliders are not sold and the rest have a price",()=>{
  assert.deepEqual(ids("glider").map(id=>[id,catalog.get(id).price]),[["default-glider",0],["og-glider",0],["chicken-glider",800],["cerberus-glider",800],["getaway-parasol",null],["dish-drop",null],["paper-route",500],["night-flyer",1200],["balloon-bunch",800],["falling-leaf",500],["manta-drift",1200],["extra-large",800],["cloud-nine",800],["dragonfly",1200],...["pixel-dragon","grand-chandelier","big-top","paper-dragon","moo-saucer","storm-griffin","sunbird"].map(id=>[id,null])]);
});

test("every glider opens, moves in the air and puts the handles in both hands",async()=>{
  assert.deepEqual(gliderIds,ids("glider"));
  for(const id of gliderIds){
    const wing=await glider(loader,id), model=await cosmetic(loader,"ramirez"), doll=rig(model,new T.Group()), player=new Runner();
    doll.actor.add(wing.root);
    wing.pose(0,0);
    assert.equal(wing.root.visible,false,id+" is packed away until it opens");
    const joints=()=>{const out=[];wing.root.traverse(o=>{if(o.isBone)out.push(...o.quaternion.toArray())});return out};
    wing.pose(1,1);const before=joints();wing.pose(1.2,1);const after=joints();
    assert.equal(wing.root.visible,true);
    assert.ok(after.every(Number.isFinite));
    assert.ok(before.some((n,i)=>Math.abs(n-after[i])>.01),id+" moves in the air");
    wing.root.updateMatrixWorld(true);
    const tall=new T.Box3().setFromObject(wing.root,true).getSize(new T.Vector3());
    assert.ok(Math.max(...tall.toArray())>1.4&&Math.max(...tall.toArray())<4.2,id+" is "+tall.toArray().map(n=>n.toFixed(1)));
    player.sky={open:1,steep:0,hold:wing};
    doll.apply(player,1/60);doll.actor.updateMatrixWorld(true);
    assert.equal(doll.wand.visible,false,"the pickaxe is put away");
    for(const [side,sign] of [["l",1],["r",-1]]){
      let hand;model.traverse(o=>{if(o.isBone&&o.name.replace(/_0\d+$/,"")==="hand_"+side)hand=doll.actor.worldToLocal(o.getWorldPosition(new T.Vector3()))});
      const grip=wing.grip.clone();grip.x*=sign;
      assert.ok(hand.distanceTo(grip)<.2,id+" "+side+" hand is "+hand.distanceTo(grip).toFixed(2)+" from its handle");
    }
  }
});

test("Chun-Li costs 5,000 once and brings every style",()=>{
  const all=[...catalog.values()].filter(it=>it.file==="chun-li");
  assert.equal(all.length,8);
  assert.deepEqual(all.filter(it=>it.price).map(it=>[it.id,it.price]),[["chun-li",5000]]);
  assert.ok(all.every(it=>it.style&&!it.admin&&it.base===(it.id==="chun-li"?null:"chun-li")));
  for(const it of all)assert.ok(readFileSync(new URL("../Public/stride/shop/"+it.id+".webp",import.meta.url)).length>5000);
});
