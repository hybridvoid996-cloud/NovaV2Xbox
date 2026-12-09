import test from 'node:test';import assert from 'node:assert/strict';import {mountRobloxCursorCapture} from '../Public/src/roblox-cursor-capture.mjs';
function setup({reject=false}={}){const doc=new EventTarget(),button=new EventTarget(),canvas=new EventTarget();let locks=0,focus=0,unlocks=0;button.setAttribute=()=>{};canvas.focus=()=>focus++;canvas.requestPointerLock=async()=>{locks++;if(reject)throw Error('denied');doc.pointerLockElement=canvas;doc.dispatchEvent(new Event('pointerlockchange'))};doc.exitPointerLock=()=>{unlocks++;doc.pointerLockElement=null;doc.dispatchEvent(new Event('pointerlockchange'))};const statuses=[];const mounted=mountRobloxCursorCapture({document:doc,canvas,button,onStatus:m=>statuses.push(m)});return {doc,button,canvas,statuses,mounted,counts:()=>({locks,focus,unlocks})};}
test('game clicks and mouse movement never trigger forced capture',()=>{const s=setup();for(const type of ['click','pointerdown','mousemove'])s.canvas.dispatchEvent(new Event(type));assert.deepEqual(s.counts(),{locks:0,focus:0,unlocks:0});s.mounted.dispose()});
test('only the explicit button captures the game canvas and can release it',async()=>{const s=setup();s.button.dispatchEvent(new Event('click'));await Promise.resolve();assert.equal(s.doc.pointerLockElement,s.canvas);assert.match(s.button.textContent,/Unlock/);s.button.dispatchEvent(new Event('click'));assert.equal(s.doc.pointerLockElement,null);assert.match(s.button.textContent,/Lock/);s.mounted.dispose();s.button.dispatchEvent(new Event('click'));assert.equal(s.counts().locks,1)});
test('a denied capture remains optional and reports a usable free cursor',async()=>{const s=setup({reject:true});s.button.dispatchEvent(new Event('click'));await new Promise(r=>setImmediate(r));assert.equal(s.doc.pointerLockElement,undefined);assert.match(s.statuses[0],/free cursor/);s.mounted.dispose()});

test('captured movement reaches the engine once with moving coordinates and intact camera deltas',()=>{
 const handlers=new Map(),received=[];let stopped=0;
 const doc={pointerLockElement:null,defaultView:null,addEventListener:(type,fn)=>handlers.set(type,fn),removeEventListener:(type)=>handlers.delete(type)};
 const button={setAttribute(){},addEventListener(){},removeEventListener(){}};
 class InputEvent{constructor(type,init){this.type=type;Object.assign(this,init);this.isTrusted=false}}
 let measurements=0;const canvas={focus(){},getBoundingClientRect:()=>{measurements++;return {left:10,top:20,width:800,height:600}},dispatchEvent(event){handlers.get(event.type)?.(event);received.push(event);return true}};
 const capture=mountRobloxCursorCapture({document:doc,canvas,button,MouseEventClass:InputEvent,now:()=>0});
 const native=(type,dx=0,dy=0)=>({type,isTrusted:true,movementX:dx,movementY:dy,buttons:1,button:0,ctrlKey:true,screenX:500,screenY:400,stopImmediatePropagation(){stopped++},preventDefault(){}});
 handlers.get('mousemove')(native('mousemove',20,-10));assert.equal(received.length,0);assert.equal(stopped,0);
 doc.pointerLockElement=canvas;handlers.get('pointerlockchange')();
 handlers.get('mousemove')(native('mousemove',20,-10));
 assert.equal(received.length,1);assert.equal(stopped,1);assert.equal(received[0].clientX,430);assert.equal(received[0].clientY,310);assert.equal(received[0].movementX,20);assert.equal(received[0].movementY,-10);assert.equal(received[0].buttons,1);assert.equal(received[0].ctrlKey,true);
 handlers.get('mousemove')(native('mousemove',15,5));assert.equal(received[1].clientX,445);assert.equal(received[1].clientY,315);assert.equal(measurements,1);
 handlers.get('mousedown')(native('mousedown'));assert.equal(received[2].clientX,445);assert.equal(received[2].type,'mousedown');
 doc.pointerLockElement=null;handlers.get('pointerlockchange')();handlers.get('mousemove')(native('mousemove',20,20));assert.equal(received.length,3);
 capture.dispose();assert.equal(handlers.size,0);
});
