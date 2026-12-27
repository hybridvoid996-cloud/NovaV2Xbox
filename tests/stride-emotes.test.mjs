import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
import {registerHooks} from "node:module";
registerHooks({resolve(s,c,next){return s.startsWith("/vendor/three/")?{url:new URL("../Public"+s,import.meta.url).href,shortCircuit:true}:next(s,c)}});
globalThis.localStorage??={getItem(){return null},setItem(){}};
const {emotes,emoteIds,freeEmotes,prices}=await import("../Public/stride/emotes.mjs");
const {tune}=await import("../Public/stride/emote-music.mjs");
const {drops,recolours,wrapList}=await import("../Public/stride/shop-drop.mjs");
const {fromWire,toWire,starting}=await import("../Public/stride/emote-wheel.mjs");
const {seasonEmotes,seasonWraps}=await import("../Public/stride/season.mjs");
const {catalog}=await import("../Public/stride/catalog.mjs");
const {finishes,wrapNumber,passWrap}=await import("../Public/stride/wraps.mjs");
const {arsenal}=await import("../Public/stride/arsenal.mjs");
const file=f=>new URL("../Public/stride/"+f,import.meta.url);

test("the drop holds a hundred items with a name, a price and a picture",()=>{
  const ids=[...Object.values(drops).flatMap(Object.keys),...wrapList.map(w=>w.id),...Object.keys(recolours),...emoteIds.filter(id=>!(id in seasonEmotes))];
  assert.equal(ids.length,100);assert.equal(new Set(ids).size,100);
  for(const id of ids){
    const it=catalog.get(id);
    assert.ok(it?.name,id);assert.match(id,/^[a-z-]{1,32}$/);
    assert.equal(it.price===0,freeEmotes.includes(id),id);assert.ok(Number.isInteger(it.price)&&it.price%100===0,id);
    assert.ok(existsSync(file("shop/"+id+".webp")),id+" picture");
  }
  assert.equal(new Set([...catalog.values()].filter(i=>ids.includes(i.id)).map(i=>i.name)).size,100);
  for(const list of Object.values(drops))for(const id in list)assert.ok(arsenal[id],id);
});
test("every dance stays in one piece from start to finish",()=>{
  assert.deepEqual([...Object.keys(prices),...Object.keys(seasonEmotes)],emoteIds,"pass dances stay at the end, because the place in the list is what other players get");
  for(const id of emoteIds)for(let t=0;t<40;t+=.05){
    const p=emotes[id].pose(t),flat=JSON.stringify(p);
    assert.ok(!flat.includes("null"),id+" at "+t);
    for(const n of flat.match(/-?\d+(\.\d+)?(e-?\d+)?/g))assert.ok(Math.abs(n)<400,id);
    for(const foot of [p.l,p.r])assert.ok(foot[1]>-.02,id+" foot under the floor at "+t.toFixed(2)+": "+foot[1]);
  }
});
test("each emote has a beat of its own that never changes",()=>{
  const all=new Set;
  for(const id of emoteIds){
    const a=tune(id),b=tune(id),bars=[];for(let i=0;i<64;i++){assert.deepEqual(a.step(i),b.step(i));bars.push(a.step(i))}
    assert.ok(a.bpm>=50&&a.bpm<=190,id);assert.ok(bars.some(s=>s.kick)&&bars.some(s=>s.lead!==null)&&bars.some(s=>s.bass!==null),id);
    all.add(JSON.stringify(bars));
  }
  assert.equal(all.size,emoteIds.length);
});
test("other players see the same emote at the same moment",()=>{
  const mine=starting("camp-out",1.2);mine.t=3;
  const wire=JSON.parse(JSON.stringify(toWire(mine,1e6)));
  const theirs=fromWire(wire,1e6+500);
  assert.equal(theirs.id,"camp-out");assert.ok(Math.abs(theirs.t-3.5)<.01);
  assert.equal(fromWire(wire,1e6+900,theirs),theirs);
  assert.ok(JSON.stringify(wire).length<30);
  for(const bad of [null,undefined,[],[1],[99,1],[1.5,2],["a",1],[1,"x"],[-1,5],{0:1,1:2}])assert.equal(fromWire(bad,1e6),null);
});
test("new wraps come after the old ones, because guns save a number",()=>{
  assert.equal(finishes.length,17+wrapList.length+seasonWraps.length);
  seasonWraps.forEach((w,i)=>assert.equal(wrapNumber(w.id),17+wrapList.length+i));
  wrapList.forEach((w,i)=>{assert.equal(wrapNumber(w.id),17+i);assert.equal(passWrap(17+i),w.id);assert.equal(finishes[17+i][0],w.name)});
});
test("the ground loot and the shop drop stay separate files",()=>{
  assert.match(readFileSync(file("drops.mjs"),"utf8"),/export function groundLook/);
});

test("some bots stand still before liftoff, so there is time to dance",async()=>{
  const {herd}=await import("../Public/stride/bots.mjs"+new URL(import.meta.resolve("../Public/stride/bots.mjs")).search);
  const world={heightAt:()=>0,floorAt:()=>({ground:0}),blocked:()=>false,around:()=>[]}, flock=herd(world,{zone:()=>null,list:[]},[],false);
  for(let i=0;i<20;i++)flock.add("b"+i,"B",i,i);
  assert.ok([...flock.bots.values()].filter(b=>b.state==="camp"&&b.rest>=6).length>=8);
});
// A stand-in for the browser's audio that counts how many songs are audible.
function fakeAudio(){
  const gains=[],param=()=>({value:1,setValueAtTime(v){this.value=v},setTargetAtTime(v){this.value=v},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},cancelScheduledValues(){}});
  const node=()=>({gain:param(),frequency:param(),connect(o){return o},disconnect(){},start(){},stop(){}});
  return {gains,currentTime:0,sampleRate:44100,createGain(){const g=node();gains.push(g);return g},createOscillator:node,createBiquadFilter:node,createBufferSource:node,createBuffer:()=>({getChannelData:()=>new Float32Array(8)})};
}
test("only one song plays: a preview beats your dance, and your dance beats everybody else's",async()=>{
  const {playTune,OTHERS,MINE,PREVIEW}=await import("../Public/stride/emote-music.mjs?v=2"),a=fakeAudio(),[x,y]=emoteIds;
  const other=playTune(a,{},x,0,OTHERS);assert.ok(other&&!other.over);
  const mine=playTune(a,{},y,0,MINE);assert.ok(other.over);assert.equal(playTune(a,{},x,0,OTHERS),null,"nobody plays over you");
  const shown=playTune(a,{},x,0,PREVIEW);assert.ok(mine.over);assert.equal(playTune(a,{},y,0,MINE),null);
  shown.stop();const again=playTune(a,{},x,0,OTHERS);assert.ok(again,"the music comes back");again.stop();
});
test("in a crowd you hear one dancer, and the song does not flip back and forth",async()=>{
  const {crowd}=await import("../Public/stride/emote-wheel.mjs");let time=0,live=0,most=0,starts=0;
  const practice={tune(){live++;starts++;most=Math.max(most,live);let over=false;return {set level(v){},get over(){return over},stop(){if(!over){over=true;live--}}}}},beat=crowd(practice,24,()=>time);
  const dancer=(key,far,id=emoteIds[key])=>({key,far,emote:{id,t:0}});
  for(let i=0;i<200;i++){time+=16;beat([dancer(1,6+Math.sin(i)),dancer(2,6-Math.sin(i)),dancer(3,9)]);}
  assert.equal(most,1);assert.equal(starts,1,"two at the same distance never take turns");
  for(let i=0;i<100;i++){time+=16;beat([dancer(1,12),dancer(2,2)]);}
  assert.equal(starts,2,"walking up to somebody brings up their song");assert.equal(live,1);
  beat([]);assert.equal(live,0);
});
