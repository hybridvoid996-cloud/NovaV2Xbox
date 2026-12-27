import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import test from "node:test";
import {clips} from "../Public/stride/clips.mjs";

const stride=new URL("../Public/stride/",import.meta.url),sheets={};
function sheet(name){return sheets[name]??=(()=>{const b=readFileSync(new URL("sounds/"+name+".wav",stride));assert.equal(b.readUInt32LE(24),44100);return new Int16Array(b.buffer.slice(b.byteOffset+44,b.byteOffset+b.length))})()}
const samples=name=>{const [file,at,length]=clips[name];return sheet(file).subarray(Math.round(at*44100),Math.round((at+length)*44100))};

test("every clip is on its sheet, can be heard and starts and ends without a click",()=>{
  for(const [name,[,at,length]] of Object.entries(clips)){
    const x=samples(name);assert.ok(Math.abs(x.length-length*44100)<4,name+" runs off its sheet at "+at);
    let top=0;for(const v of x)top=Math.max(top,Math.abs(v));
    assert.ok(top>13000&&top<32767,name+" peaks at "+top);
    assert.ok(Math.abs(x[0])<1200&&Math.abs(x.at(-1))<1200,name+" clicks");
  }
});
test("every gun has two shots of its own",()=>{
  const code=readFileSync(new URL("loadout.mjs",stride),"utf8").replace(/\s+/g," "),ids=[...code.matchAll(/\[ ?"([a-z]+)", "[A-Z][\w ]*", "/g)].map(m=>m[1]);
  assert.equal(ids.length,33);const quiet=new Set(["boinger","anchorline","skyplate","thunderegg","splashflask","emberlamp","galehorn"]);
  const seen=new Set();for(const id of ids)if(!quiet.has(id))for(const n of [0,1]){const x=samples(`shot-${id}-${n}`);seen.add(x.slice(0,2000).join());}
  assert.equal(seen.size,52,"no two shots are the same");
});
test("fast guns stop ringing before they turn to mush",()=>{for(const id of ["twin","stinger","whirlwind","nightcap"])assert.ok(clips[`shot-${id}-0`][2]<.4,id)});
test("each sound the game asks for exists",()=>{
  const names=new Set(Object.keys(clips).flatMap(n=>[n,n.replace(/-\d+$/,"")]));
  for(const n of ["draw","raise","swing","edit","dry","case","pump","bolt","shell","shield","shatter","body","tree","boom","flask","gust",...["wood","brick","metal"].flatMap(s=>[s,"put-"+s,"break-"+s])])assert.ok(names.has(n),n);
  const code=readFileSync(new URL("sounds.mjs",stride),"utf8");for(const [,n] of code.matchAll(/\[\.\d+, "([a-z0-9-]+)"\]/g))assert.ok(names.has(n),n);
});
test("sheets stay small",()=>{for(const f of readdirSync(new URL("sounds/",stride)))assert.ok(readFileSync(new URL("sounds/"+f,stride)).length<3.2e6,f)});
test("everything is equally loud before the game sets its volume, and no shot is all hiss or distortion",async()=>{
  const {loudness,filter}=await import("../scripts/sounds/dsp.mjs"),power=x=>x.reduce((a,v)=>a+v*v,0);
  for(const [name,[,,,even]] of Object.entries(clips)){
    const x=Float32Array.from(samples(name),v=>v/32768),db=20*Math.log10(loudness(x)*even);assert.ok(Math.abs(db+20)<1.2||even===1.6,name+" plays at "+db.toFixed(1));
    if(!name.startsWith("shot-")||name.includes("thornbow"))continue;
    assert.ok(power(filter(filter(x,"high",2500),"high",2500))/power(x)<.12,name+" hisses");
    let top=0,flat=0;for(const v of x)top=Math.max(top,Math.abs(v));for(const v of x)if(Math.abs(v)>top*.85)flat++;
    assert.ok(flat/44.1<2.5,name+" is squared off for "+(flat/44.1).toFixed(1)+" ms");
  }
});
test("a whole island shooting does not become a roar, and the fight next to you is heard in full",async()=>{
  const {earshot}=await import("../Public/stride/sounds.mjs");let hear=earshot(),far=0;
  for(let t=0;t<10;t+=.01)far+=hear(60+(t*977%110),t);
  assert.ok(far>8&&far<45,"far shots in ten seconds: "+far);
  hear=earshot();let near=0,all=0;
  for(let i=0;i<1000;i++){const t=i*.01;hear(120,t);if(i%10===0){all++;near+=hear(12,t);}}
  assert.equal(near,all,"every shot of a rifle close by");assert.equal(earshot()(200,1),false);
});
