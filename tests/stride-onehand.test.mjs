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
const {cosmetic}=await import("../Public/stride/catalog.mjs");
hooks.deregister();
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1});
globalThis.Image=class {
  height=1;
  set src(value){queueMicrotask(()=>this.onload())}
};
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
const loader={async loadAsync(f){const b=readFileSync(new URL("../Public/stride/"+f,import.meta.url));return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),"")}};
async function stand(id="ramirez"){
  const body=await cosmetic(loader,id),doll=rig(body,new T.Group()),r=new Runner();
  doll.wand.add(await cosmetic(loader,"frost-axe"));doll.drawWand();
  const step=(s,input={x:0,z:0,yaw:0})=>{for(let i=0;i<s*120;i++){r.step(1/120,input);doll.apply(r,1/120)}doll.actor.updateMatrixWorld(true)};
  const bone=k=>{let o;body.traverse(b=>{if(b.isBone&&b.name.replace(/_0\d+$/,"")===k)o=b});return o.getWorldPosition(new T.Vector3())};
  // How far each hand is from the handle.
  const gap=side=>{const a=doll.wand.localToWorld(new T.Vector3(.013,-.64,.07)),b=doll.wand.localToWorld(new T.Vector3(.013,.1,.07));
    return new T.Line3(a,b).closestPointToPoint(bone("hand_"+side),true,new T.Vector3()).distanceTo(bone("hand_"+side))};
  step(1.2);return {doll,r,step,gap};
}
for(const id of ["ramirez","drift","jax","blackout","aura","galehart","nightlap","brinebell","kilnfist","mothilde"])test(id+" carries it in the right hand and leaves the left one free",async()=>{
  const {step,gap}=await stand(id);
  for(const input of [{x:0,z:0,yaw:0},{x:0,z:1,fast:true,yaw:0}]){step(.6,input);assert.ok(gap("r")<.17,"right "+gap("r"));assert.ok(gap("l")>.2,"left "+gap("l"))}
});
test("the right hand does every swing, without jumps, and the left one never touches it",async()=>{
  const {doll,step,gap}=await stand();
  const tip=()=>doll.wand.localToWorld(new T.Vector3(.013,.2,.07));
  let last=tip(),fastest=0,left=1;
  for(let i=0;i<300;i++){
    doll.swing();step(1/120);const at=tip();fastest=Math.max(fastest,at.distanceTo(last));last=at;
    assert.ok(gap("r")<.17,"right hand holds it at "+(i/120).toFixed(2)+": "+gap("r"));left=Math.min(left,gap("l"));
  }
  assert.ok(left>.17,"left hand stays away: "+left);assert.ok(fastest<.3,"fastest "+fastest);
  step(1.2);assert.ok(gap("r")<.17&&gap("l")>.2);
});
test("a normal pickaxe still takes both hands after switching",async()=>{
  const {doll,step,gap}=await stand();
  doll.wand.clear().add(await cosmetic(loader,"thorn-axe"));step(.5);
  assert.ok(gap("r")<.17&&gap("l")<.17);
});
