import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import test from "node:test";
import {foley,landed,draws} from "../Public/stride/foley.mjs";
import {clips} from "../Public/stride/clips.mjs";

const names=new Set(Object.keys(clips).flatMap(n=>[n,n.replace(/-\d+$/,"")])),read=f=>readFileSync(new URL("../Public/stride/"+f,import.meta.url),"utf8");
function kit(){
  const heard=[],param=()=>({value:0,setTargetAtTime(v){this.value=v}});
  const real={play(name,o){assert.ok(names.has(name),name+" exists");heard.push(name);return {volume:{gain:param()},playbackRate:param(),even:1,stop(){heard.push("stop "+name)}}}};
  return {heard,life:foley({audio:()=>({currentTime:0}),bus:n=>n,real})};
}
const body=o=>({grounded:true,vy:0,slide:0,duck:0,stride:1,gaitSpeed:5.9,phase:0,air:0,lift:0,...o});

test("a run is two steps for every full stride, on the ground you are on",()=>{
  const {heard,life}=kit(),r=body();
  for(let i=0;i<300;i++){r.phase=(r.phase+.01)%1;life.feet(1/60,r,()=>"snow");}
  assert.ok(Math.abs(heard.length-6)<=1,heard.length+" steps");assert.ok(heard.every(n=>n==="step-snow"));
  heard.length=0;r.gaitSpeed=0;r.stride=0;for(let i=0;i<100;i++)life.feet(1/60,r,()=>"snow");assert.deepEqual(heard,[]);
});
test("a jump leaves the ground, comes back down, and a slide scrapes once",()=>{
  const {heard,life}=kit(),r=body({stride:0,gaitSpeed:0});life.feet(1/60,r);
  r.grounded=false;r.vy=7;life.feet(1/60,r);assert.ok(heard.includes("jump"));
  for(const v of [3,-3,-7]){r.vy=v;life.feet(1/60,r);}
  r.vy=0;r.grounded=true;life.feet(1/60,r);life.feet(1/60,r);assert.equal(heard.filter(n=>n==="land").length,1);
  r.slide=1;life.feet(1/60,r);r.slide=.5;life.feet(1/60,r);assert.equal(heard.filter(n=>n==="slide").length,1);
});
test("stepping off a kerb is not a landing",()=>{const {heard,life}=kit(),r=body({stride:0,gaitSpeed:0});life.feet(1/60,r);r.grounded=false;r.vy=-1;life.feet(1/60,r);r.grounded=true;r.vy=0;life.feet(1/60,r);assert.ok(!heard.includes("land"));});
test("others are heard when they run close by, not when they sneak or are far",()=>{
  const {heard,life}=kit(),go=(far,o)=>{const r=body(o);heard.length=0;for(let i=0;i<100;i++){r.phase=(r.phase+.02)%1;life.walk(r,far,()=>({}),()=>"wood");}return heard.length;};
  assert.ok(go(10)>=3);assert.equal(go(40),0);assert.equal(go(10,{duck:1}),0);
});
test("the wind starts with the fall and stops after it",async()=>{
  const {heard,life}=kit(),r=body({grounded:false});for(let i=0;i<30;i++){life.air(1,0);life.feet(1/60,r);}
  assert.ok(life.airborne);assert.ok(heard.includes("wind"));await new Promise(d=>setTimeout(d,280));
  r.grounded=true;for(let i=0;i<200;i++)life.feet(1/60,r);assert.ok(!life.airborne);assert.ok(heard.includes("stop wind"));
});
test("every note, mark and gun has a sound that exists",()=>{
  const {life}=kit(),code=["main.mjs","royale.mjs","pack.mjs","arena.mjs","stars.mjs"].map(read).join("\n"),source=read("foley.mjs");
  for(const [,n] of code.matchAll(/\.note(?:\?\.)?\(["']([a-z-]+)["']\)/g))assert.ok(new RegExp(`["\\s{]"?${n}"?: \\["`).test(source),n+" is a note");
  for(const [,n] of source.matchAll(/: \["([a-z-]+)", [.\d]+/g))assert.ok(names.has(n),n);
  for(const t of ["body","shield","head"])life.mark(t);
  for(const [,id] of read("sounds.mjs").match(/const power = \{(.*)\}/)[1].matchAll(/(\w+):/g))for(const [n] of draws(id))assert.ok(names.has(n),id);
  for(const g of ["grass","snow","sand","wood","brick","metal"])assert.ok(names.has("step-"+g));
});
test("two jingles never ring together: winning silences the last elimination",()=>{
  const {heard,life}=kit();life.note("kill");life.note("win");assert.deepEqual(heard,["kill","win"]);
  life.note("kill");life.note("ping");life.note("good");assert.equal(heard.length,2,"nothing plays over the win");
  life.note("click");assert.equal(heard.length,3,"clicks and steps still do");assert.ok(life.busy);
});
test("heels land twice per stride",()=>{assert.ok(landed(.48,.52));assert.ok(landed(.99,.01));assert.ok(!landed(.1,.3));});
