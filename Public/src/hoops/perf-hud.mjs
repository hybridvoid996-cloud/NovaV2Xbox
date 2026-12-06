// Performance readout: frames per second, whether the graphics chip is being used, which quality the game picked,
// how big it draws, and the most likely reason it's slow. Turn on in Settings or with F3. Costs nothing while hidden.
import {gpuName,softwareGL,tier} from './perf.mjs?v=10';

const KEY='nova_hoops_settings';
const shortGpu=n=>{let s=String(n||'unknown');const m=s.match(/^ANGLE \((.*)\)$/);if(m){const p=m[1].split(',').map(x=>x.trim());s=p[1]||p[0]}
 return s.replace(/\(R\)|\(TM\)|Direct3D.*$|vs_\S+|ps_\S+|0x[0-9a-f]+/gi,'').replace(/\(\s*\)/g,'').replace(/\s+/g,' ').trim().slice(0,46)};

export function startPerfHud({renderer,settings}){
 const box=document.createElement('div');box.className='pf-hud';box.hidden=true;box.setAttribute('aria-live','off');document.body.append(box);
 const gpu=shortGpu(gpuName()),soft=softwareGL(),cores=navigator.hardwareConcurrency||0,mem=navigator.deviceMemory||0;
 let battery=null;navigator.getBattery?.().then(b=>{battery=b}).catch(()=>{});
 let on=false,frames=0,last=0,prev=0,worst=0,slow=0,raf=0;
 const row=(k,v,cls='')=>`<div class="pf-row ${cls}"><span>${k}</span><b>${v}</b></div>`;
 function reason(fps,pr){
  if(soft)return 'The graphics chip is OFF, so the game is drawn by the processor. Turn on “Use graphics acceleration” in Chrome settings, then restart Chrome. If it is locked, the school has switched it off.';
  if(fps>=50)return 'Running smoothly.';
  if(battery&&!battery.charging)return 'On battery the laptop slows itself down. Plug in the charger.';
  if(pr>.7)return 'Make the browser window smaller, or set Graphics to Low in Settings.';
  if(mem&&mem<=4)return 'Low memory. Close other tabs and apps.';
  return 'Close other tabs. A school laptop that gets hot slows down after a few minutes.'}
 function paint(fps){const pr=renderer.getPixelRatio(),c=renderer.domElement,info=renderer.info.render,t=tier(),q=settings.quality||'auto';
  const cls=fps>=50?'good':fps>=30?'ok':'bad';
  box.innerHTML=`<div class="pf-top"><b class="pf-fps ${cls}">${Math.round(fps)}</b><span>FPS<small>slowest frame ${Math.round(worst)} ms · ${slow} hitches</small></span></div>`+
   row('Graphics chip',soft?'OFF (drawing on processor)':'In use',soft?'bad':'good')+
   row('Chip',gpu)+
   row('Quality',t[0].toUpperCase()+t.slice(1)+(soft?' (forced)':q==='auto'?' (auto)':''))+
   row('Resolution',Math.round(pr*100)+'% · '+c.width+'×'+c.height)+
   row('Draw calls',info.calls+' · '+Math.round(info.triangles/1000)+'k triangles')+
   row('Computer',(cores?cores+' cores':'?')+(mem?' · '+mem+' GB memory':''))+
   (battery?row('Power',battery.charging?'Plugged in':'On battery '+Math.round(battery.level*100)+'%',battery.charging?'':'ok'):'')+
   `<p class="pf-tip">${reason(fps,pr)}</p>`}
 function loop(t){if(!on)return;if(document.hidden){prev=last=frames=0;raf=requestAnimationFrame(loop);return}if(prev){const d=t-prev;worst=Math.max(worst,d);if(d>50)slow++}prev=t;frames++;
  if(!last)last=t;else if(t-last>=1000){paint(frames*1000/(t-last));frames=0;worst=0;slow=0;last=t}raf=requestAnimationFrame(loop)}
 function show(v){if(v===on)return;on=v;box.hidden=!v;if(v){frames=0;last=prev=worst=slow=0;box.innerHTML='<p class="pf-tip">Measuring…</p>';raf=requestAnimationFrame(loop)}else cancelAnimationFrame(raf)}
 addEventListener('keydown',e=>{if(e.code!=='F3'||e.repeat)return;e.preventDefault();settings.perfHud=!settings.perfHud;try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');s.perfHud=settings.perfHud;localStorage.setItem(KEY,JSON.stringify(s))}catch{}show(!!settings.perfHud)});
 // the Settings switch changes settings.perfHud; follow it
 setInterval(()=>show(!!settings.perfHud||/[?&]fps\b/.test(location.search)),400);
 return {show}}
