import test from 'node:test';
import assert from 'node:assert/strict';
import {NovaMusicEngine,isIncompleteMusicAudio} from '../Public/src/nova-music-engine.mjs';
class Audio extends EventTarget{
 constructor(){super();this.paused=true;this.duration=NaN;this.currentTime=0;this.currentSrc='';this.volume=.7;this.readyState=0}
 setAttribute(){} removeAttribute(){this.currentSrc=''} load(){} canPlayType(){return 'probably'}
 pause(){this.paused=true} async play(){this.paused=false}
 set src(value){this.currentSrc=value;this.duration=NaN;this.readyState=0;this.currentTime=0}
 metadata(duration){this.duration=duration;this.readyState=1;this.dispatchEvent(new Event('loadedmetadata'))}
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));

test('a retained Zenith source receives recording metadata and recovers from a preview',async()=>{
 const audio=new Audio(),engine=new NovaMusicEngine({audio,request:async()=>{throw Error('No lookup needed');}});
 try{
  await engine.load({id:'sc:1',title:'Song',artist:'Artist',duration:210,sources:[{id:'zenith:22'},{id:'void:33'}]});
  const url=new URL(audio.currentSrc,'http://nova.local');assert.equal(url.searchParams.get('source'),'zenith');assert.equal(url.searchParams.get('title'),'Song');assert.equal(url.searchParams.get('duration'),'210');
  audio.metadata(29);await tick();assert.match(audio.currentSrc,/alternate-audio&id=33/);assert.equal(engine.track.id,'sc:1');
 }finally{engine.destroy();}
});
test('preview detection preserves short songs, unknown durations and small mastering differences',()=>{
 assert.equal(isIncompleteMusicAudio(210,29),true);
 assert.equal(isIncompleteMusicAudio(210,100),true);
 for(const [expected,actual]of [[29,29],[40,29],[210,202],[0,29],[210,Infinity],[210,NaN]])assert.equal(isIncompleteMusicAudio(expected,actual),false);
});
test('29-second audio switches to a full retained source without ending the queue entry',async()=>{
 const audio=new Audio(),engine=new NovaMusicEngine({audio,request:async()=>{throw Error('No lookup needed')}});let ended=0;engine.addEventListener('ended',()=>ended++);
 try{
 await engine.load({id:'abs:1',title:'Song',artist:'Artist',duration:210,sources:[{id:'abs:1'},{id:'noah:2'}]});
 audio.metadata(29);audio.dispatchEvent(new Event('ended'));await tick();
 assert.match(audio.currentSrc,/noah-audio/);assert.equal(ended,0);
 audio.metadata(210);await tick();assert.equal(engine.snapshot.playing,true);assert.equal(engine.track.id,'abs:1');assert.equal(engine.snapshot.duration,210);
 }finally{engine.destroy()}
});
test('several preview sources are skipped and exhaustion stops without automatic reload loops',async()=>{
 const audio=new Audio();let calls=0;const engine=new NovaMusicEngine({audio,request:async()=>{calls++;return Response.json({found:false})}});
 try{
 await engine.load({id:'abs:1',title:'Song',duration:200,sources:[{id:'abs:1'},{id:'noah:2'},{id:'void:3'}]});
 for(let i=0;i<3;i++){audio.metadata(29);await tick()}
 assert.equal(calls,1);assert.equal(audio.paused,true);assert.equal(engine.busy,false);assert.match(engine.error,/short preview/);assert.ok(!engine.healTimer);
 }finally{engine.destroy()}
});
test('a genuinely short track plays without a fallback',async()=>{
 const audio=new Audio(),engine=new NovaMusicEngine({audio,request:async()=>{throw Error('Unexpected fallback')}});
 try{await engine.load({id:'noah:2',title:'Interlude',duration:29});audio.metadata(29);await tick();assert.equal(engine.snapshot.playing,true);assert.equal(engine.error,'')}finally{engine.destroy()}
});
