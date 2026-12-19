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
hooks.deregister();
globalThis.self=globalThis;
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
