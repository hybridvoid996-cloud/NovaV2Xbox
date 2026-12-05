export function shouldOfferLighterSettings({seconds,frames,hidden=false}) {
  return !hidden && seconds >= 12 && frames / seconds < 23;
}
export function installPerformanceHelp({applyResolution,sendProfile,reload=()=>location.reload()}) {
  let offered=false,ready=false,start=0,frames=0,warmup=0;
  const saved=()=>{try{return localStorage.getItem('nova.schedule.lighter')==='1'}catch{return false}};
  const offer=(fatal=false)=>{
    const existing=document.querySelector('.nova-performance-dialog');
    if(existing){if(!fatal || existing.dataset.fatal==='true')return;existing.remove();}
    if(!fatal && offered)return;
    offered=true;
    const overlay=document.createElement('section');overlay.className='nova-performance-dialog';overlay.dataset.fatal=String(fatal);
    overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-labelledby','nova-performance-title');
    const card=document.createElement('article'),title=document.createElement('h1'),copy=document.createElement('p'),yes=document.createElement('button'),no=document.createElement('button');
    title.id='nova-performance-title';title.textContent=fatal?'The game stopped':'Use smoother settings?';
    copy.textContent=fatal?'Would you like to try lighter settings? This lowers resolution, shadows and texture detail, and targets 30 FPS. A runtime bug may still need a separate fix.':'The game has been running slowly. Lower resolution and graphics detail with a steady 30 FPS target?';
    yes.textContent=fatal?'Use lighter settings and reload':'Use lighter settings';
    no.textContent=fatal?'Reload current settings':'Keep my settings';
    const previous=document.activeElement;
    yes.onclick=()=>{try{localStorage.setItem('nova.schedule.lighter','1')}catch{}applyResolution();if(fatal)reload();else{sendProfile('performance');overlay.remove();previous?.focus()}};
    no.onclick=()=>{if(fatal)reload();else{overlay.remove();previous?.focus()}};
    card.append(title,copy);
    card.append(yes,no);
    overlay.addEventListener('keydown',event=>{if(event.key==='Escape'&&!fatal)no.click();if(event.key==='Tab'){const buttons=[...card.querySelectorAll('button:not(:disabled)')];const first=buttons[0],last=buttons.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus()}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus()}}});
    overlay.append(card);document.body.append(overlay);yes.focus();
  };
  const tick=now=>{
    if(ready){
      if(document.hidden || now<warmup){start=now;frames=0}
      else{frames++;const seconds=(now-start)/1000;if(seconds>=12){if(shouldOfferLighterSettings({seconds,frames})&&!saved())offer();start=now;frames=0}}
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return {offer,ready(){ready=true;start=performance.now();warmup=start+60000;if(saved()){applyResolution();sendProfile('performance')}}};
}
