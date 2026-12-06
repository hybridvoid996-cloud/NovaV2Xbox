// Preserve the engine's native mouse events and camera-lock decisions.
// Never request pointer lock from a click/hover handler: that freezes UI cursors.
export function mountRobloxCursorCapture({document:doc=globalThis.document,canvas=doc?.getElementById('canvas'),onStatus=()=>{}}={}){
 if(!canvas)return {reset(){},dispose(){}};
 const cleanups=[],reported=new Set(),originalCursor=canvas.style.cursor;
 const listen=(target,type,fn)=>{target.addEventListener(type,fn);cleanups.push(()=>target.removeEventListener(type,fn))};
 const once=(id,text)=>{if(reported.has(id))return;reported.add(id);onStatus(id,text)};
 const focus=()=>{try{canvas.focus({preventScroll:true})}catch{canvas.focus()}};
 listen(canvas,'pointerdown',()=>{focus();once('mouse-click','Game canvas received a pointer click')});
 listen(canvas,'pointerenter',()=>{if(!doc.activeElement||doc.activeElement===doc.body)focus()});
 listen(canvas,'mousemove',event=>{
  once('mouse-events','Browser mouse movement is reaching the game canvas');
  if(event.movementX||event.movementY)once('mouse-relative','Relative mouse movement is available');
 });
 listen(doc,'pointerlockchange',()=>onStatus('mouse-lock-'+Boolean(doc.pointerLockElement),'Mouse capture: '+(doc.pointerLockElement===canvas?'game canvas':doc.pointerLockElement?'another element':'released')));
 listen(doc,'pointerlockerror',()=>onStatus('mouse-denied','The browser denied the engine’s mouse-capture request. Use Reset mouse to return to the free cursor.'));
 return {
  reset(){
   if(doc.pointerLockElement)doc.exitPointerLock?.();
   // A visible native cursor remains usable if the engine left its cursor hidden.
   canvas.style.cursor='auto';focus();onStatus('mouse-reset','Mouse reset: capture released and game focused');
  },
  dispose(){cleanups.forEach(stop=>stop());canvas.style.cursor=originalCursor}
 };
}
