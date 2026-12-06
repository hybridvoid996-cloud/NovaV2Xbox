import test from 'node:test';
import assert from 'node:assert/strict';
import {mountRobloxCursorCapture} from '../Public/src/roblox-cursor-capture.mjs';
function fixture(){
 const doc=new EventTarget(),canvas=new EventTarget(),events=[];let focused=0,requested=0,released=0;
 doc.body={};doc.activeElement=doc.body;doc.pointerLockElement=null;canvas.style={cursor:'none'};
 canvas.focus=()=>{focused++;doc.activeElement=canvas};canvas.requestPointerLock=()=>requested++;
 doc.exitPointerLock=()=>{released++;doc.pointerLockElement=null};
 const input=mountRobloxCursorCapture({document:doc,canvas,onStatus:(id,text)=>events.push([id,text])});
 return {doc,canvas,input,events,counts:()=>({focused,requested,released})};
}
test('clicking and entering the canvas focuses it without forcing capture or cancelling native mouse events',()=>{
 const f=fixture();f.canvas.dispatchEvent(new Event('pointerenter'));const down=new Event('pointerdown',{cancelable:true});f.canvas.dispatchEvent(down);
 assert.equal(f.counts().focused,2);assert.equal(f.counts().requested,0);assert.equal(down.defaultPrevented,false);
});
test('reset releases a stuck lock, makes the native cursor visible, and does not immediately recapture',()=>{
 const f=fixture();f.doc.pointerLockElement=f.canvas;f.input.reset();
 assert.equal(f.counts().released,1);assert.equal(f.counts().requested,0);assert.equal(f.canvas.style.cursor,'auto');assert.equal(f.doc.activeElement,f.canvas);
});
test('movement is observed once without changing coordinates or movement deltas',()=>{
 const f=fixture(),move=new Event('mousemove',{cancelable:true});Object.assign(move,{movementX:5,movementY:-3,clientX:200,clientY:100});
 f.canvas.dispatchEvent(move);f.canvas.dispatchEvent(move);
 assert.equal(f.events.filter(([id])=>id==='mouse-events').length,1);assert.equal(f.events.filter(([id])=>id==='mouse-relative').length,1);
 assert.equal(move.movementX,5);assert.equal(move.clientX,200);assert.equal(move.defaultPrevented,false);
});
test('cleanup removes input hooks and restores the engine cursor style',()=>{
 const f=fixture();f.input.reset();f.input.dispose();f.canvas.dispatchEvent(new Event('pointerdown'));assert.equal(f.counts().focused,1);assert.equal(f.canvas.style.cursor,'none');
});
