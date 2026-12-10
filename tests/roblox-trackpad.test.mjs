import test from 'node:test';import assert from 'node:assert/strict';
import {mountTrackpadLook,suggestsTrackpadLook} from '../Public/src/roblox-trackpad.mjs';
import {mountRobloxCursorCapture} from '../Public/src/roblox-cursor-capture.mjs';
function setup(){const listeners=new Map(),received=[];const doc={activeElement:null,hidden:false,defaultView:{addEventListener:(t,f)=>listeners.set('window:'+t,f),removeEventListener:t=>listeners.delete('window:'+t)},addEventListener:(t,f)=>listeners.set(t,f),removeEventListener:t=>listeners.delete(t)};
 const canvas={focus(){},getBoundingClientRect:()=>({left:0,top:0,width:800,height:600}),addEventListener:(t,f)=>listeners.set('canvas:'+t,f),removeEventListener:t=>listeners.delete('canvas:'+t),dispatchEvent:e=>{e.target=canvas;listeners.get(e.type)?.(e);received.push(e);return true}};
 class Mouse{constructor(type,init){this.type=type;Object.assign(this,init)}}
 const changes=[],control=mountTrackpadLook({document:doc,canvas,MouseEventClass:Mouse,onChange:c=>changes.push(c)});
 const send=(type,props={})=>{const e={type,target:canvas,cancelable:true,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.stopped=true},...props};listeners.get(type)?.(e);return e};return {listeners,received,canvas,control,changes,send};}
test('disabled trackpad mode never intercepts normal movement or keys',()=>{const s=setup();assert.equal(s.send('mousemove',{movementX:5}).stopped,undefined);s.send('keydown',{code:'KeyE'});assert.equal(s.received.length,0);s.control.dispose();assert.equal(s.listeners.size,0)});
test('hold mode presses right mouse once, forwards movement once and keeps left clicks',()=>{const s=setup();s.control.setOptions({enabled:true});s.send('keydown',{code:'KeyE'});s.send('keydown',{code:'KeyE',repeat:true});assert.deepEqual(s.received.map(e=>[e.type,e.button]),[['mousedown',2]]);
 const original=s.send('mousemove',{clientX:100,clientY:50,movementX:7,movementY:-3,buttons:1});assert.ok(original.stopped);assert.equal(s.received.length,2);assert.equal(s.received[1].buttons,3);assert.equal(s.received[1].movementX,7);assert.equal(s.received[1].clientX,100);
 s.send('mousedown',{button:0,buttons:1});assert.equal(s.received.at(-1).button,0);assert.equal(s.received.at(-1).buttons,3);s.send('keyup',{code:'KeyE'});assert.equal(s.received.at(-1).type,'mouseup');assert.equal(s.received.at(-1).button,2);s.control.dispose();});
test('toggle mode releases on blur and Escape disables it; text entry is untouched',()=>{const s=setup();s.control.setOptions({enabled:true,mode:'toggle',key:'KeyV'});s.send('keydown',{code:'KeyV',target:{closest:()=>true}});assert.equal(s.received.length,0);s.send('keydown',{code:'KeyV'});s.listeners.get('window:blur')();assert.equal(s.received.at(-1).type,'mouseup');s.send('keydown',{code:'KeyV'});s.send('keydown',{code:'Escape'});assert.equal(s.changes.at(-1).enabled,false);s.control.dispose()});
test('always-look only captures movement over the canvas and releases when leaving',()=>{const s=setup();s.control.setOptions({enabled:true,mode:'always'});s.send('mousemove',{target:{},movementX:4});assert.equal(s.received.length,0);s.send('mousemove',{clientX:15,clientY:20,movementX:4});assert.deepEqual(s.received.map(e=>e.type),['mousedown','mousemove']);s.listeners.get('canvas:mouseleave')();assert.equal(s.received.at(-1).type,'mouseup');s.control.dispose()});
test('camera-heavy game suggestions do not include free-cursor garden games',()=>{assert.equal(suggestsTrackpadLook('The Strongest Battlegrounds'),true);assert.equal(suggestsTrackpadLook('Grow a Garden'),false)});
test('trackpad look composes with the existing captured-cursor bridge without duplicate movement',()=>{
 const listeners=new Map(),received=[];const doc={defaultView:null,activeElement:null,addEventListener(type,fn){listeners.set(type,[...(listeners.get(type)||[]),fn])},removeEventListener(type,fn){listeners.set(type,(listeners.get(type)||[]).filter(f=>f!==fn))}};
 const deliver=event=>{for(const fn of listeners.get(event.type)||[]){fn(event);if(event.stopped)break}if(!event.stopped&&event.target===canvas)received.push(event);return true};
 class Mouse{constructor(type,init){this.type=type;this.isTrusted=false;Object.assign(this,init)}stopImmediatePropagation(){this.stopped=true}preventDefault(){}}
 const canvas={focus(){},getBoundingClientRect:()=>({left:0,top:0,width:800,height:600}),addEventListener(){},removeEventListener(){},dispatchEvent(event){event.target=this;return deliver(event)}};doc.pointerLockElement=canvas;
 const button={setAttribute(){},addEventListener(){},removeEventListener(){}};
 const capture=mountRobloxCursorCapture({document:doc,canvas,button,MouseEventClass:Mouse}),look=mountTrackpadLook({document:doc,canvas,MouseEventClass:Mouse});look.setOptions({enabled:true});
 deliver({type:'keydown',code:'KeyE',target:canvas,preventDefault(){},stopImmediatePropagation(){this.stopped=true}});
 const native=new Mouse('mousemove',{target:canvas,clientX:400,clientY:300,movementX:11,movementY:-4,buttons:0,cancelable:true});native.isTrusted=true;deliver(native);
 const movements=received.filter(e=>e.type==='mousemove');assert.equal(movements.length,1);assert.equal(movements[0].buttons,2);assert.equal(movements[0].movementX,11);assert.equal(movements[0].clientX,411);
 look.dispose();capture.dispose();
});
