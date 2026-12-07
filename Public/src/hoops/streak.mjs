// Win streaks: wins in a row on park courts (1v1 and team games). The streak is saved on this device, sent to the park
// with the player's other cosmetics, and shown as an animated badge over the head (everyone sees it) and a HUD chip.
import * as THREE from '/vendor/three/three.module.min.js';

const KEY='nova_hoops_streak';
const read=()=>{try{const v=JSON.parse(localStorage.getItem(KEY));return v&&typeof v==='object'?{cur:v.cur|0,best:v.best|0}:{cur:0,best:0}}catch{return {cur:0,best:0}}};
const S=read();
const write=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};

// tiers: a badge from 3 wins in a row, each tier with its own colours and extra effects
export const TIERS=[
 {at:3,name:'Hot',icon:'flame',c1:'#ffb02e',c2:'#ff4d1a',glow:0xff6a1a,sparks:0,rings:0},
 {at:5,name:'Blazing',icon:'flame',c1:'#7fe3ff',c2:'#1f6bff',glow:0x3d8bff,sparks:4,rings:0},
 {at:10,name:'Inferno',icon:'bolt',c1:'#f08bff',c2:'#7a2bff',glow:0xa040ff,sparks:6,rings:1},
 {at:15,name:'Legend',icon:'crown',c1:'#fff1a8',c2:'#e0a400',glow:0xffc21a,sparks:8,rings:1},
 {at:25,name:'Mythic',icon:'star',c1:'#ffffff',c2:'#ff5ad8',glow:0xffffff,sparks:10,rings:2,rainbow:true}];
export function tierFor(n){let t=null;for(const x of TIERS)if(n>=x.at)t=x;return t}
export const streak=()=>S.cur;
export const bestStreak=()=>S.best;
const listeners=new Set();
export function onStreak(f){listeners.add(f);f(S.cur,null,null)}
// a finished game: returns {cur, tier, newTier} so the caller can celebrate
export function recordResult(won){const before=tierFor(S.cur),lost=won?0:S.cur;S.cur=won?S.cur+1:0;S.best=Math.max(S.best,S.cur);write();
 const tier=tierFor(S.cur),newTier=won&&tier&&tier!==before?tier:null;for(const f of listeners)f(S.cur,tier,newTier);return {cur:S.cur,tier,newTier,lost}}

// ---- shared textures ----
let GLOW=null,SPARK=null;
const soft=()=>GLOW||=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const spark=()=>SPARK||=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);const gr=g.createRadialGradient(0,0,0,0,0,12);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,12,0,7);g.fill();g.fillStyle='#fff';for(const r of [0,Math.PI/2]){g.save();g.rotate(r);g.beginPath();g.moveTo(-30,0);g.lineTo(0,-2);g.lineTo(30,0);g.lineTo(0,2);g.fill();g.restore()}return new THREE.CanvasTexture(c)})();

// ---- icons (drawn centred on 0,0, about 60 px tall) ----
function icon(g,kind,t,fill){g.fillStyle=fill;g.beginPath();
 if(kind==='flame'){const f=Math.sin(t*9)*3,f2=Math.cos(t*7)*2;g.moveTo(0,30);g.bezierCurveTo(-26,30,-30,6,-18,-8);g.bezierCurveTo(-14,2,-8,4,-6,0);g.bezierCurveTo(-12,-14,-4,-24+f,2+f2,-34+f);g.bezierCurveTo(4,-20,16,-16,18,-4);g.bezierCurveTo(22,-10,22,-14,20+f2,-18);g.bezierCurveTo(32,-2,28,30,0,30);g.fill();
  g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.moveTo(0,26);g.bezierCurveTo(-12,26,-14,12,-6,2);g.bezierCurveTo(-4,8,2,8,2+f2*.5,-6+f*.6);g.bezierCurveTo(10,4,12,26,0,26);g.fill()}
 else if(kind==='bolt'){g.moveTo(6,-34);g.lineTo(-18,4);g.lineTo(-2,4);g.lineTo(-8,34);g.lineTo(18,-6);g.lineTo(2,-6);g.closePath();g.fill()}
 else if(kind==='crown'){g.moveTo(-28,18);g.lineTo(-32,-16);g.lineTo(-14,0);g.lineTo(0,-26);g.lineTo(14,0);g.lineTo(32,-16);g.lineTo(28,18);g.closePath();g.fill();g.fillRect(-28,22,56,7);
  g.fillStyle='#fff';for(const [x,y] of [[-32,-16],[0,-26],[32,-16]]){g.beginPath();g.arc(x,y,4.5,0,7);g.fill()}}
 else{for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?14:34;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.closePath();g.fill()}}

function tierColors(T,t){if(!T.rainbow)return [T.c1,T.c2];const h=(t*60)%360;return [`hsl(${h},100%,75%)`,`hsl(${(h+90)%360},100%,55%)`]}

// the plate: icon in a glowing disc, the streak number and the tier name
function drawPlate(g,w,h,t,n,T){g.clearRect(0,0,w,h);const [c1,c2]=tierColors(T,t),x0=24,y0=24,pw=w-48,ph=h-48,r=ph/2;
 g.save();g.shadowColor=c2;g.shadowBlur=30;const bg=g.createLinearGradient(0,y0,0,y0+ph);bg.addColorStop(0,'rgba(24,20,34,.96)');bg.addColorStop(1,'rgba(6,6,12,.96)');g.fillStyle=bg;g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.fill();g.restore();
 const rim=g.createLinearGradient(x0,0,x0+pw,0);rim.addColorStop(0,c2);rim.addColorStop(.5,c1);rim.addColorStop(1,c2);g.lineWidth=5;g.strokeStyle=rim;g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.stroke();
 // disc with the icon
 const cx=x0+r,cy=y0+ph/2;g.save();g.translate(cx,cy);const dg=g.createRadialGradient(0,0,4,0,0,r-6);dg.addColorStop(0,c1);dg.addColorStop(1,c2);g.fillStyle=dg;g.shadowColor=c1;g.shadowBlur=24;g.beginPath();g.arc(0,0,r-8,0,7);g.fill();
 g.scale(.95,.95);icon(g,T.icon,t,'rgba(20,10,20,.9)');g.restore();
 // number + label
 g.save();g.shadowColor=c2;g.shadowBlur=16;const tg=g.createLinearGradient(0,y0,0,y0+ph);tg.addColorStop(0,'#fff');tg.addColorStop(1,c1);g.fillStyle=tg;g.font='900 68px system-ui,sans-serif';g.textBaseline='middle';g.textAlign='left';
 const tx=cx+r+10;g.fillText(String(n),tx,cy-10);const nw=g.measureText(String(n)).width;g.restore();
 g.fillStyle=c1;g.font='800 22px system-ui,sans-serif';g.textBaseline='middle';g.fillText('WIN STREAK',tx+nw+12,cy-22);g.fillStyle='rgba(255,255,255,.75)';g.font='700 20px system-ui,sans-serif';g.fillText(T.name.toUpperCase(),tx+nw+12,cy+4);
 // shine sweeping across
 const sx=x0+((t*.55)%1.6-.3)*pw;g.save();g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.clip();const sw=g.createLinearGradient(sx-50,0,sx+50,0);sw.addColorStop(0,'rgba(255,255,255,0)');sw.addColorStop(.5,'rgba(255,255,255,.35)');sw.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sw;g.translate(sx,0);g.transform(1,0,-.35,1,0,0);g.translate(-sx,0);g.fillRect(x0-80,y0,pw+160,ph);g.restore()}

// floating badge over a player's head; set(n) changes the streak, tick(t) animates
export function makeStreakBadge(){const group=new THREE.Group();let n=0,T=null,parts=null,last=-1;
 const c=document.createElement('canvas');c.width=520;c.height=170;const g=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const plate=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false}));plate.scale.set(1.75,.57,1);plate.renderOrder=6;group.add(plate);
 const fxMat=(color,map)=>new THREE.SpriteMaterial({map,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
 function clear(){if(!parts)return;for(const o of parts.all){group.remove(o);o.geometry!==plate.geometry&&o.isMesh&&o.geometry.dispose();o.material.dispose()}parts=null}
 function build(){clear();if(!T)return;const all=[],glow=new THREE.Sprite(fxMat(T.glow,soft()));glow.scale.set(2.6,1.2,1);glow.renderOrder=5;group.add(glow);all.push(glow);
  const sparks=[];for(let i=0;i<T.sparks;i++){const s=new THREE.Sprite(fxMat(i%2?0xffffff:T.glow,spark()));s.scale.setScalar(.16);s.renderOrder=7;group.add(s);sparks.push(s);all.push(s)}
  const rings=[];for(let i=0;i<T.rings;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(.95+i*.18,.018,6,48),new THREE.MeshBasicMaterial({color:T.glow,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.rotation.x=Math.PI/2+.25*(i?-1:1);group.add(m);rings.push(m);all.push(m)}
  parts={all,glow,sparks,rings}}
 return {group,
  get n(){return n},
  set(v){v=v|0;if(v===n)return;n=v;const nt=tierFor(n);if(nt!==T){T=nt;build()}group.visible=!!T;last=-1},
  tick(t,base=2.95){if(!T)return;group.position.y=base+Math.sin(t*2.4)*.05;const p=1+.03*Math.sin(t*3.4);plate.scale.set(1.75*p,.57*p,1);
   const {glow,sparks,rings}=parts;glow.material.opacity=.3+.2*Math.sin(t*3.4);if(T.rainbow){const col=new THREE.Color().setHSL((t*.17)%1,1,.6);glow.material.color.copy(col);for(const r of rings)r.material.color.copy(col)}
   sparks.forEach((s,i)=>{if(T.icon==='flame'){const k=((t*.8+i/sparks.length)%1);s.position.set(Math.sin(i*2.3+t)*.7,-.2+k*.9,.05);s.material.opacity=1-k;s.scale.setScalar(.08+.12*(1-k))}
    else{const a=t*1.4+i/sparks.length*Math.PI*2;s.position.set(Math.cos(a)*1.05,Math.sin(a*2)*.16,Math.sin(a)*.3);const k=.5+.5*Math.sin(t*5+i*2);s.material.opacity=k;s.scale.setScalar(.08+.14*k)}});
   rings.forEach((r,i)=>{r.rotation.z=t*(i?-1.1:1.5);r.material.opacity=.45+.3*Math.sin(t*4+i)});
   if(t-last>.066){last=t;drawPlate(g,c.width,c.height,t,n,T);tex.needsUpdate=true}},
  dispose(){clear();group.parent?.remove(group);tex.dispose();plate.material.dispose()}}}

// ---- HUD chip (my own streak) ----
const CSS=`.hp-streak{position:fixed;left:16px;top:96px;z-index:30;display:none;align-items:center;gap:10px;padding:6px 14px 6px 6px;border-radius:999px;
 background:linear-gradient(180deg,rgba(24,20,34,.92),rgba(6,6,12,.92));border:2px solid var(--c2);box-shadow:0 0 18px var(--c2),inset 0 0 12px rgba(255,255,255,.06);
 font:800 13px system-ui,sans-serif;color:#fff;pointer-events:none;overflow:hidden}
body.in-park .hp-streak.on{display:flex}
.hp-streak .ic{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:19px;background:radial-gradient(circle,var(--c1),var(--c2));box-shadow:0 0 14px var(--c1);animation:hpsk-pulse 1.4s ease-in-out infinite}
.hp-streak b{font-size:22px;line-height:1;background:linear-gradient(#fff,var(--c1));-webkit-background-clip:text;background-clip:text;color:transparent}
.hp-streak small{display:block;font-size:10px;letter-spacing:.08em;color:var(--c1)}
.hp-streak::after{content:'';position:absolute;inset:0;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.28) 50%,transparent 65%);background-size:250% 100%;animation:hpsk-shine 2.6s linear infinite}
.hp-streak.rainbow{animation:hpsk-hue 4s linear infinite}
.hp-streak.pop{animation:hpsk-pop .7s cubic-bezier(.2,1.6,.4,1)}
.hp-streak.rainbow.pop{animation:hpsk-pop .7s cubic-bezier(.2,1.6,.4,1),hpsk-hue 4s linear infinite}
@keyframes hpsk-pulse{50%{transform:scale(1.12);box-shadow:0 0 24px var(--c1)}}
@keyframes hpsk-shine{from{background-position:150% 0}to{background-position:-100% 0}}
@keyframes hpsk-hue{to{filter:hue-rotate(360deg)}}
@keyframes hpsk-pop{0%{transform:scale(.4)}100%{transform:scale(1)}}
.hp-streak-up{position:fixed;left:50%;top:22%;z-index:40;transform:translate(-50%,0);pointer-events:none;text-align:center;font:900 15px system-ui,sans-serif;color:#fff;letter-spacing:.06em;
 animation:hpsk-up 2.6s ease forwards;text-shadow:0 0 18px var(--c2)}
.hp-streak-up .big{display:block;font-size:44px;background:linear-gradient(#fff,var(--c1));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 14px var(--c2))}
@keyframes hpsk-up{0%{opacity:0;transform:translate(-50%,20px) scale(.6)}12%{opacity:1;transform:translate(-50%,0) scale(1.08)}20%{transform:translate(-50%,0) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-20px)}}`;
const EMOJI={flame:'🔥',bolt:'⚡',crown:'👑',star:'🌟'};
export function streakHud(){const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const el=document.createElement('div');el.className='hp-streak';el.id='hp-winstreak';el.innerHTML='<span class="ic"></span><span><b></b><small></small></span>';document.body.append(el);
 const paint=(n,T)=>{el.classList.toggle('on',!!T);if(!T)return;el.style.setProperty('--c1',T.c1);el.style.setProperty('--c2',T.c2);el.classList.toggle('rainbow',!!T.rainbow);el.querySelector('.ic').textContent=EMOJI[T.icon];
  el.querySelector('b').textContent=n;el.querySelector('small').textContent='WIN STREAK · '+T.name.toUpperCase()};
 onStreak((n,T,newTier)=>{T=T||tierFor(n);paint(n,T);if(!T)return;el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');
  if(newTier){const up=document.createElement('div');up.className='hp-streak-up';up.style.setProperty('--c1',T.c1);up.style.setProperty('--c2',T.c2);up.innerHTML=`<span class="big">${EMOJI[T.icon]} ${T.name.toUpperCase()}</span>${n} WIN STREAK · NEW BADGE`;document.body.append(up);setTimeout(()=>up.remove(),2700)}})}
