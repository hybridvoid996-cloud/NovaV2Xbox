// Pointer capture is explicitly requested by the player, never by canvas clicks.
// Preserve every native game mouse event and Roblox's own mouse-mode decisions.
export function mountRobloxCursorCapture({document:doc=globalThis.document,canvas=doc?.getElementById('canvas'),button,onStatus=()=>{},MouseEventClass=globalThis.MouseEvent,now=()=>performance.now()}={}){
 if(!canvas||!button)return {dispose(){}};
 let position=null,rect=null,measuredAt=-Infinity;
 const forwarded=new WeakSet();
 const focus=()=>canvas.focus({preventScroll:true});
 const update=()=>{const locked=doc.pointerLockElement===canvas;button.textContent=locked?'Unlock cursor · Esc':'Lock cursor';button.setAttribute('aria-pressed',String(locked));position=null;rect=null;if(locked)focus()};
 // The native engine consumes both client coordinates (GUI cursor) and movement
 // deltas (camera). Pointer lock freezes clientX/Y. Supply moving coordinates
 // while retaining the original deltas, buttons and modifiers, exactly once.
 const move=event=>{
  if(doc.pointerLockElement!==canvas||forwarded.has(event)||event.isTrusted===false||!MouseEventClass)return;
  const stamp=now();if(!rect||stamp-measuredAt>=16||event.type!=='mousemove'){rect=canvas.getBoundingClientRect();measuredAt=stamp}if(!rect.width||!rect.height)return;
  position=advanceCapturedCursor(position,rect,event.type==='mousemove'?event.movementX:0,event.type==='mousemove'?event.movementY:0);
  const bridged=new MouseEventClass(event.type,{bubbles:true,cancelable:true,view:doc.defaultView,clientX:position.x,clientY:position.y,screenX:event.screenX,screenY:event.screenY,movementX:event.movementX,movementY:event.movementY,button:event.button,buttons:event.buttons,ctrlKey:event.ctrlKey,shiftKey:event.shiftKey,altKey:event.altKey,metaKey:event.metaKey});
  // Chromium supports movementX/Y in MouseEventInit; retain them explicitly for
  // browsers that don't, so camera movement is never lost by the bridge.
  for(const key of ['movementX','movementY'])if(bridged[key]!==event[key])Object.defineProperty(bridged,key,{value:event[key]});
  forwarded.add(bridged);event.stopImmediatePropagation();if(!canvas.dispatchEvent(bridged))event.preventDefault();
 };
 const keepFocus=event=>event.preventDefault();
 const click=async()=>{
  try{
   if(doc.pointerLockElement===canvas){doc.exitPointerLock?.();return}
   focus();
   if(!canvas.requestPointerLock){onStatus('Mouse capture is unavailable in this browser.');return}
   await canvas.requestPointerLock();
   focus();
  }catch{onStatus('Mouse capture was unavailable. You can keep playing with the free cursor.')}
 };
 const types=['mousemove','mousedown','mouseup'];
 button.addEventListener('mousedown',keepFocus);button.addEventListener('click',click);doc.addEventListener('pointerlockchange',update);for(const type of types)doc.addEventListener(type,move,true);update();
 return {dispose(){button.removeEventListener('mousedown',keepFocus);button.removeEventListener('click',click);doc.removeEventListener('pointerlockchange',update);for(const type of types)doc.removeEventListener(type,move,true)}};
}

export function advanceCapturedCursor(position,rect,dx=0,dy=0){
 const previous=position||{x:rect.left+rect.width/2,y:rect.top+rect.height/2};
 return {x:Math.max(rect.left,Math.min(rect.left+rect.width-1,previous.x+(Number.isFinite(dx)?dx:0))),y:Math.max(rect.top,Math.min(rect.top+rect.height-1,previous.y+(Number.isFinite(dy)?dy:0)))};
}
