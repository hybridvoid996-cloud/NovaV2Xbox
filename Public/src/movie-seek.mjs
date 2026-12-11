// Always release scrubbing, including when a touchpad drag ends outside the slider.
export function bindMovieSeek(input,{onScrub,onSeek,onFinish,win=input.ownerDocument.defaultView}){
 let pointer=null,dragging=false;
 const finish=()=>{if(!dragging)return;dragging=false;const id=pointer;pointer=null;onScrub(false);onFinish();if(id!==null&&input.hasPointerCapture?.(id))input.releasePointerCapture(id)};
 const down=e=>{if(input.disabled||(e.button!=null&&e.button!==0))return;pointer=e.pointerId;dragging=true;onScrub(true);try{input.setPointerCapture?.(pointer)}catch{}};
 const change=()=>{onSeek();if(dragging)finish();else onFinish()};
 const seek=()=>onSeek();
 input.addEventListener('pointerdown',down);
 input.addEventListener('input',seek);
 input.addEventListener('change',change);
 input.addEventListener('lostpointercapture',finish);
 input.addEventListener('blur',finish);
 win.addEventListener('pointerup',finish,true);
 win.addEventListener('pointercancel',finish,true);
 win.addEventListener('blur',finish);
 return {reset:finish,dispose(){finish();input.removeEventListener('pointerdown',down);input.removeEventListener('input',seek);input.removeEventListener('change',change);input.removeEventListener('lostpointercapture',finish);input.removeEventListener('blur',finish);win.removeEventListener('pointerup',finish,true);win.removeEventListener('pointercancel',finish,true);win.removeEventListener('blur',finish)}};
}
