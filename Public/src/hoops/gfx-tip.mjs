// First visit on a slow computer: measure the frame rate for a few seconds in the park and, if it is poor,
// offer the smooth settings (Graphics Low, Performance mode On, Render distance Near) with one button.
const SEEN='nova_hoops_gfxtip';
const CSS=`
.gt-wrap{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 60%,rgba(10,11,15,.55),rgba(10,11,15,.82));backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);animation:gt-fade .28s ease both;font-family:Barlow,system-ui,sans-serif;color:#fff}
.gt-card{position:relative;width:min(460px,calc(100vw - 32px));padding:26px 26px 22px;border-radius:18px;background:linear-gradient(160deg,rgba(28,30,40,.97),rgba(12,13,18,.97));border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px -20px rgba(0,0,0,.8),0 0 0 1px rgba(56,209,122,.08) inset;overflow:hidden;animation:gt-pop .42s cubic-bezier(.2,1.3,.4,1) both}
.gt-card:before{content:"";position:absolute;inset:-40% -20% auto;height:220px;background:radial-gradient(circle at 50% 100%,rgba(56,209,122,.28),transparent 65%);pointer-events:none}
.gt-top{position:relative;display:flex;gap:14px;align-items:center;margin-bottom:12px}
.gt-gauge{flex:none;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--gt-c) calc(var(--gt-p)*1%),rgba(255,255,255,.08) 0);position:relative}
.gt-gauge:after{content:"";position:absolute;inset:5px;border-radius:50%;background:#14161d}
.gt-gauge b{position:relative;z-index:1;font:800 19px/1 'Barlow Condensed',sans-serif;text-align:center}
.gt-gauge small{display:block;font:600 9px/1.2 Barlow,sans-serif;letter-spacing:.12em;color:rgba(255,255,255,.55)}
.gt-h{margin:0;font:italic 900 27px/1 'Barlow Condensed',sans-serif;letter-spacing:.02em;text-transform:uppercase}
.gt-h span{color:#38d17a}
.gt-sub{margin:5px 0 0;font-size:14px;line-height:1.4;color:rgba(255,255,255,.66)}
.gt-list{position:relative;list-style:none;margin:14px 0 18px;padding:0;display:grid;gap:8px}
.gt-row{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:11px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);animation:gt-in .4s ease both}
.gt-row:nth-child(2){animation-delay:.06s}.gt-row:nth-child(3){animation-delay:.12s}
.gt-ico{flex:none;width:30px;height:30px;border-radius:8px;display:grid;place-items:center;background:rgba(56,209,122,.14);color:#38d17a}
.gt-ico svg{width:17px;height:17px}
.gt-name{flex:1;font:700 15px 'Barlow Condensed',sans-serif;letter-spacing:.05em;text-transform:uppercase}
.gt-name small{display:block;font:500 12px Barlow,sans-serif;letter-spacing:0;text-transform:none;color:rgba(255,255,255,.5)}
.gt-val{display:flex;align-items:center;gap:6px;font:700 13px 'Barlow Condensed',sans-serif;letter-spacing:.06em;text-transform:uppercase}
.gt-from{color:rgba(255,255,255,.42);text-decoration:line-through}
.gt-to{padding:4px 9px;border-radius:7px;background:#fff;color:#0a0b0f}
.gt-row.ok .gt-to{background:#38d17a}
.gt-btns{position:relative;display:flex;gap:10px}
.gt-btn{flex:1;padding:13px 14px;border-radius:11px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:#fff;font:800 16px 'Barlow Condensed',sans-serif;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:transform .15s,background .15s,box-shadow .15s}
.gt-btn:hover{background:rgba(255,255,255,.1);transform:translateY(-1px)}
.gt-btn:active{transform:scale(.97)}
.gt-btn.go{flex:1.5;border:0;background:linear-gradient(135deg,#4ff08f,#22b863);color:#04170b;box-shadow:0 10px 28px -10px rgba(56,209,122,.9)}
.gt-btn.go:hover{background:linear-gradient(135deg,#6bffa4,#2bcb70);box-shadow:0 12px 32px -8px rgba(56,209,122,1)}
.gt-btn:focus-visible{outline:2px solid #fff;outline-offset:2px}
.gt-foot{position:relative;margin:12px 0 0;text-align:center;font-size:12px;color:rgba(255,255,255,.42)}
.gt-done{position:relative;text-align:center;padding:18px 0 6px;animation:gt-in .35s ease both}
.gt-done .gt-check{width:64px;height:64px;margin:0 auto 12px;border-radius:50%;display:grid;place-items:center;background:#38d17a;color:#04170b;box-shadow:0 0 0 10px rgba(56,209,122,.15),0 0 40px rgba(56,209,122,.6);animation:gt-pop .45s cubic-bezier(.2,1.4,.4,1) both}
.gt-done .gt-check svg{width:32px;height:32px}
.gt-out{animation:gt-fade .22s ease reverse both}
@keyframes gt-fade{from{opacity:0}to{opacity:1}}
@keyframes gt-pop{from{opacity:0;transform:translateY(14px) scale(.94)}to{opacity:1;transform:none}}
@keyframes gt-in{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.gt-wrap,.gt-card,.gt-row,.gt-done,.gt-done .gt-check{animation:none}}`;
const ICO={
 gfx:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/></svg>',
 perf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
 view:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 check:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>'};
const NAMES={quality:{auto:'Auto',high:'High',medium:'Medium',low:'Low'},saver:{auto:'Unplugged',on:'On',off:'Off'},view:{auto:'Auto',far:'Far',medium:'Medium',near:'Near'}};
const WANT={quality:'low',saver:'on',view:'near'};
const seen=()=>{try{return !!localStorage.getItem(SEEN)}catch{return true}};
const markSeen=()=>{try{localStorage.setItem(SEEN,'1')}catch{}};
const tuned=S=>Object.entries(WANT).every(([k,v])=>S[k]===v);

// watch: {SETTINGS, apply(), soft:bool, busy:()=>bool, onOpen(), onClose(), force:bool}
export function watchGfx(o){
 if(!o.force&&(seen()||tuned(o.SETTINGS)))return;
 let frames=0,t0=0,slow=0,last=0,stop=false;
 const tick=now=>{if(stop)return;
  if(document.hidden||o.busy?.()){t0=0;requestAnimationFrame(tick);return}   // only judge normal play in a visible tab
  if(!t0){t0=now;last=now;frames=0;slow=0}else{frames++;if(now-last>50)slow++;last=now}
  if(now-t0>=6000){stop=true;const fps=frames/((now-t0)/1000);
   if(o.force||o.soft||fps<40||slow>frames*.25)show(o,Math.round(fps));else markSeen();return}
  requestAnimationFrame(tick)};
 // give the park a few seconds to finish loading before measuring
 setTimeout(()=>requestAnimationFrame(tick),o.force?500:5000)}

function show(o,fps){if(document.querySelector('.gt-wrap'))return;markSeen();
 if(!document.getElementById('gt-css')){const s=document.createElement('style');s.id='gt-css';s.textContent=CSS;document.head.append(s)}
 o.onOpen?.();const S=o.SETTINGS;
 const pct=Math.max(6,Math.min(100,fps/60*100)),col=fps<25?'#ff5c6c':fps<40?'#ffb02e':'#38d17a';
 const row=(k,ico,label,hint)=>{const ok=S[k]===WANT[k];return `<li class="gt-row${ok?' ok':''}"><span class="gt-ico">${ICO[ico]}</span><span class="gt-name">${label}<small>${hint}</small></span><span class="gt-val">${ok?'':`<span class="gt-from">${NAMES[k][S[k]]||S[k]}</span>`}<span class="gt-to">${NAMES[k][WANT[k]]}</span></span></li>`};
 const w=document.createElement('div');w.className='gt-wrap';w.setAttribute('role','dialog');w.setAttribute('aria-modal','true');w.setAttribute('aria-labelledby','gt-h');
 w.innerHTML=`<div class="gt-card"><div class="gt-top"><div class="gt-gauge" style="--gt-p:${pct};--gt-c:${col}"><b>${fps}<small>FPS</small></b></div>
  <div><h2 class="gt-h" id="gt-h">Let's make it <span>smooth</span></h2><p class="gt-sub">${o.soft?'Your browser is drawing the game without the graphics chip, so it runs slowly.':'Nova Hoops is running a bit slow on this device.'} These settings make it play much smoother:</p></div></div>
  <ul class="gt-list">${row('quality','gfx','Graphics','Simpler lighting, no shadows')}${row('saver','perf','Performance mode','Lower resolution, steadier FPS')}${row('view','view','Render distance','Draws less of the far park')}</ul>
  <div class="gt-btns"><button type="button" class="gt-btn" data-no>Not now</button><button type="button" class="gt-btn go" data-go>Do it for me</button></div>
  <p class="gt-foot">You can change these any time in Settings.</p></div>`;
 document.body.append(w);const go=w.querySelector('[data-go]');setTimeout(()=>go.focus(),50);
 const close=()=>{if(!w.isConnected)return;removeEventListener('keydown',key,true);w.classList.add('gt-out');setTimeout(()=>w.remove(),220);o.onClose?.()};
 const key=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();close()}else if(e.key==='Enter'&&document.activeElement===go){e.stopPropagation()}};
 addEventListener('keydown',key,true);
 w.querySelector('[data-no]').onclick=close;
 w.addEventListener('pointerdown',e=>{if(e.target===w)close()});
 go.onclick=()=>{Object.assign(S,WANT);o.apply?.();const card=w.querySelector('.gt-card');
  card.innerHTML=`<div class="gt-done"><div class="gt-check">${ICO.check}</div><h2 class="gt-h">All <span>set</span></h2><p class="gt-sub">Graphics Low · Performance mode On · Render distance Near</p></div>`;
  setTimeout(close,1500)}}
