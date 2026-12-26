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
  assert.equal(ids.length,22);const quiet=new Set(["boinger","anchorline","skyplate"]);
  const seen=new Set();for(const id of ids)if(!quiet.has(id))for(const n of [0,1]){const x=samples(`shot-${id}-${n}`);seen.add(x.slice(0,2000).join());}
  assert.equal(seen.size,38,"no two shots are the same");
});
test("fast guns stop ringing before they turn to mush",()=>{for(const id of ["twin","stinger","whirlwind","nightcap"])assert.ok(clips[`shot-${id}-0`][2]<.4,id)});
test("each sound the game asks for exists",()=>{
  const names=new Set(Object.keys(clips).flatMap(n=>[n,n.replace(/-\d+$/,"")]));
  for(const n of ["draw","raise","swing","edit","dry","case","pump","bolt","shell","shield","shatter","body","tree",...["wood","brick","metal"].flatMap(s=>[s,"put-"+s,"break-"+s])])assert.ok(names.has(n),n);
  const code=readFileSync(new URL("sounds.mjs",stride),"utf8");for(const [,n] of code.matchAll(/\[\.\d+, "([a-z0-9-]+)"\]/g))assert.ok(names.has(n),n);
});
test("sheets stay small",()=>{for(const f of readdirSync(new URL("sounds/",stride)))assert.ok(readFileSync(new URL("sounds/"+f,stride)).length<3.2e6,f)});
