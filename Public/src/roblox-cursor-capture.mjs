// Pointer capture is explicitly requested by the player, never by canvas clicks.
// Preserve every native game mouse event and Roblox's own mouse-mode decisions.
export function mountRobloxCursorCapture({document:doc=globalThis.document,canvas=doc?.getElementById('canvas'),button,onStatus=()=>{}}={}){
 if(!canvas||!button)return {dispose(){}};
 const update=()=>{const locked=doc.pointerLockElement===canvas;button.textContent=locked?'Unlock cursor · Esc':'Lock cursor';button.setAttribute('aria-pressed',String(locked))};
 const click=async()=>{
  try{
   if(doc.pointerLockElement===canvas){doc.exitPointerLock?.();return}
   canvas.focus({preventScroll:true});
   if(!canvas.requestPointerLock){onStatus('Mouse capture is unavailable in this browser.');return}
   await canvas.requestPointerLock();
  }catch{onStatus('Mouse capture was unavailable. You can keep playing with the free cursor.')}
 };
 button.addEventListener('click',click);doc.addEventListener('pointerlockchange',update);update();
 return {dispose(){button.removeEventListener('click',click);doc.removeEventListener('pointerlockchange',update)}};
}
