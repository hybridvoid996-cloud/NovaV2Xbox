import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

const source=await readFile(new URL('../Public/src/performance-runtime.js',import.meta.url),'utf8');
function runtime(){
 const listeners=new Map(),prefs=new Map(),classes=new Set();
 const on=(name,fn)=>listeners.set(name,[...(listeners.get(name)||[]),fn]);
 const video={paused:true,hidden:false,style:{},readyState:2,play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true},addEventListener:on};
 const panel={hidden:true,dataset:{}};
 const document={hidden:false,body:{classList:{toggle:(name,on)=>on?classes.add(name):classes.delete(name)}},getElementById:id=>id==='panel'?panel:id==='bg-video'?video:null,querySelector:selector=>selector.startsWith('.main-library')&&document.library?{}:null,addEventListener:on};
 const context={document,localStorage:{getItem:k=>prefs.get(k)||null},location:{origin:'https://nova.test'},addEventListener:on,dispatchEvent(){},CustomEvent:class{},MutationObserver:class{observe(){}},NovaLowPower:{on:false}};
 context.window=context;vm.runInNewContext(source,context);
 return {document,video,panel,classes,context,prefs,emit:name=>(listeners.get(name)||[]).forEach(fn=>fn({}))};
}
test('wallpaper pauses behind the library and resumes on Home',()=>{
 const r=runtime();assert.equal(r.video.paused,false);
 r.document.library=true;r.context.NovaPerformance.update();assert.equal(r.video.paused,true);assert.ok(r.classes.has('nova-content-active'));
 r.document.library=false;r.context.NovaPerformance.update();assert.equal(r.video.paused,false);
});
test('automatic low power stops wallpaper decoding and responds immediately to preference changes',()=>{
 const r=runtime();r.context.NovaLowPower.on=true;r.emit('nova-low-power-changed');
 assert.equal(r.video.paused,true);assert.equal(r.context.NovaPerformance.staticWallpaper(),true);
 r.context.NovaLowPower.on=false;r.emit('nova-low-power-changed');assert.equal(r.video.paused,false);
 r.prefs.set('nova_reduce_motion','true');r.emit('nova-motion-changed');assert.equal(r.video.paused,true);
});
test('hidden tabs and covered Home never resume the wallpaper',()=>{
 const r=runtime();r.document.hidden=true;r.emit('visibilitychange');assert.equal(r.video.paused,true);
 r.emit('storage');assert.equal(r.video.paused,true);
 r.document.hidden=false;r.panel.hidden=false;r.context.NovaPerformance.update();assert.equal(r.video.paused,true);
 r.panel.hidden=true;r.context.NovaPerformance.update();assert.equal(r.video.paused,false);
});
