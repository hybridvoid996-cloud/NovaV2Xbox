import test from 'node:test';import assert from 'node:assert/strict';
import {coordinateSearchReset} from '../Public/src/search-reset-coordination.mjs';
test('a full reset stops other Search windows before broadcasting a fresh session',async()=>{
 const channels=[];class Channel{constructor(){channels.push(this)}postMessage(data){for(const c of channels)if(c!==this)c.onmessage?.({data})}close(){channels.splice(channels.indexOf(this),1)}}
 const storage=new Map(),events=[];const make=name=>{const win=new EventTarget();win.BroadcastChannel=Channel;win.localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)};win.setTimeout=fn=>(queueMicrotask(fn),1);return coordinateSearchReset({win,close:async()=>events.push(name+' closed'),onComplete:()=>events.push(name+' fresh')})};
 const first=make('first'),second=make('second');await first.begin();assert.ok(events.includes('second closed'));assert.equal(events.includes('second fresh'),false);first.finish();await new Promise(r=>setImmediate(r));assert.ok(events.includes('second fresh'));assert.equal(events.includes('first fresh'),false);first.dispose();second.dispose();
});
