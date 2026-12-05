(()=>{
 // Settings opens on top of Nova (no page change): your wallpaper blurs behind it, a 3D gear spins in,
 // then the settings panel sweeps up into place. Back to Nova / Esc closes it the same way in reverse.
 let layer=null,closing=false;
 const reduced=()=>{try{return localStorage.getItem('nova_reduce_motion')==='true'||matchMedia('(prefers-reduced-motion: reduce)').matches}catch{return false}};
 function css(){if(document.querySelector('link[data-settings-overlay]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href='/src/settings-overlay.css?v=20261204-clear1';l.dataset.settingsOverlay='';document.head.append(l)}
 // Gear drawings (made once): toothed rim with chamfered teeth, five spokes and a hub. One per size.
 function gearSVG(teeth,R,r,ring){const f=v=>(50+v).toFixed(2),p=(a,rr)=>f(Math.cos(a)*rr)+' '+f(Math.sin(a)*rr);let d='';const step=Math.PI*2/teeth;
  for(let i=0;i<teeth;i++){const a=i*step;d+=(i?'L':'M')+p(a-step*.32,r)+'L'+p(a-step*.2,R)+'L'+p(a+step*.2,R)+'L'+p(a+step*.32,r)+'L'+p(a+step*.68,r)}d+='Z';
  const circ=(rr)=>'M'+f(rr)+' 50 A'+rr+' '+rr+' 0 1 0 '+f(-rr)+' 50 A'+rr+' '+rr+' 0 1 0 '+f(rr)+' 50 Z';
  let spokes='';for(let k=0;k<5;k++){const a=k/5*Math.PI*2-Math.PI/2,w=.16;spokes+='M'+p(a-w,11)+'L'+p(a-w*.45,ring)+'L'+p(a+w*.45,ring)+'L'+p(a+w,11)+'Z'}
  const svg="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path fill='#fff' fill-rule='evenodd' d='"+d+circ(ring)+"'/><path fill='#fff' d='"+spokes+"'/><path fill='#fff' fill-rule='evenodd' d='"+circ(13)+circ(5.5)+"'/></svg>";
  return 'data:image/svg+xml;utf8,'+encodeURIComponent(svg)}
 const GEAR=gearSVG(12,47,39,31),GEAR_S=gearSVG(8,47,37,27);
 const gear3D=(src,cls,layers)=>{const g=document.createElement('div');g.className='nso-gear '+cls;for(let z=layers-1;z>=0;z--){const img=new Image();img.src=src;img.alt='';img.className='nso-layer';img.style.setProperty('--z',z);g.append(img)}const sh=document.createElement('i');sh.className='nso-sheen';sh.style.setProperty('--mask',"url('"+src+"')");g.append(sh);return g};
 window.openNovaSettings=(section)=>{
  if(layer){if(closing){layer.remove();layer=null;closing=false}else return}
  css();const calm=reduced();
  layer=document.createElement('div');layer.className='nso'+(calm?' nso-calm':'');layer.setAttribute('role','dialog');layer.setAttribute('aria-label','Settings');
  const back=document.createElement('div');back.className='nso-back';
  const intro=document.createElement('div');intro.className='nso-intro';intro.setAttribute('aria-hidden','true');
  // minimal intro: a line-drawn gear draws itself with a small turn, a plain label and a thin loading line
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('class','nso-icon');
  icon.innerHTML='<circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>';
  const label=document.createElement('span');label.className='nso-label';label.textContent='Settings';
  const bar=document.createElement('div');bar.className='nso-line';bar.append(document.createElement('i'));
  const card=document.createElement('div');card.className='nso-card';card.append(icon,label,bar);intro.append(card);
  const panel=document.createElement('div');panel.className='nso-panel';
  const frame=document.createElement('iframe');frame.title='Settings';frame.src='settings.html?embed=1'+(section?'&section='+encodeURIComponent(section):'');frame.setAttribute('allow','clipboard-write');panel.append(frame);
  layer.append(back,intro,panel);document.body.append(layer);
  requestAnimationFrame(()=>requestAnimationFrame(()=>layer?.classList.add('is-in')));
  // the panel comes in once the gear has had its moment (or straight away when motion is reduced)
  const reveal=()=>layer?.classList.add('is-ready');let shown=false;
  frame.addEventListener('load',()=>{if(shown)return;shown=true;setTimeout(reveal,calm?0:Math.max(0,650-(performance.now()-t0)))});const t0=performance.now();
  setTimeout(()=>{if(!shown){shown=true;reveal()}},2600);
 };
 window.closeNovaSettings=()=>{
  if(!layer||closing)return;closing=true;const l=layer;l.classList.add('is-out');
  setTimeout(()=>{l.remove();if(layer===l)layer=null;closing=false;dispatchEvent(new Event('nova-settings-closed'))},reduced()?120:420);
 };
 addEventListener('keydown',e=>{if(e.key==='Escape'&&layer&&!closing){e.preventDefault();window.closeNovaSettings()}});
 addEventListener('message',e=>{if(e.origin!==location.origin)return;if(e.data?.novaAction==='closeSettings')window.closeNovaSettings()});
})();
