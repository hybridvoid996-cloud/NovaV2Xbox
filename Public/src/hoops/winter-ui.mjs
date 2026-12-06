// Winter UI motion: snow behind the menu, a light string across the top, the sliding tab underline, card entrances
// in order, and coin numbers that roll. Purely visual. Everything stops when the menu is hidden or the tab is in the
// background, and the snow is lighter on weaker computers.
const lobby=document.getElementById('hp-lobby');
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
let tierName='high';try{tierName=localStorage.getItem('nova_hoops_tier2')||'high'}catch{}
const menuUp=()=>lobby&&!lobby.hidden&&!document.body.classList.contains('in-game');

// ---- falling snow on a 2D canvas behind the panels ----
if(lobby&&!reduce){const cv=document.createElement('canvas');cv.className='wn-snow';cv.setAttribute('aria-hidden','true');document.body.append(cv);const g=cv.getContext('2d');
 const N=tierName==='low'?45:tierName==='medium'?80:130;let W=0,H=0,dpr=1;const F=[];
 const size=()=>{dpr=Math.min(devicePixelRatio||1,tierName==='high'?1.5:1);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;g.setTransform(dpr,0,0,dpr,0,0)};size();addEventListener('resize',size);
 for(let i=0;i<N;i++)F.push({x:Math.random()*W,y:Math.random()*H,r:.8+Math.random()*2.4,s:18+Math.random()*42,w:Math.random()*6.28,a:.35+Math.random()*.55});
 let last=0,run=false;
 function frame(t){if(!menuUp()||document.hidden){run=false;g.clearRect(0,0,W,H);return}const dt=Math.min(.05,(t-(last||t))/1000);last=t;g.clearRect(0,0,W,H);g.fillStyle='#fff';
  for(const f of F){f.y+=f.s*dt;f.w+=dt*.8;f.x+=Math.sin(f.w)*f.s*.25*dt;if(f.y>H+4){f.y=-4;f.x=Math.random()*W}g.globalAlpha=f.a;g.beginPath();g.arc(f.x,f.y,f.r,0,6.283);g.fill()}
  g.globalAlpha=1;requestAnimationFrame(frame)}
 const kick=()=>{if(!run&&menuUp()&&!document.hidden){run=true;last=0;requestAnimationFrame(frame)}};kick();
 new MutationObserver(kick).observe(lobby,{attributes:true,attributeFilter:['hidden']});new MutationObserver(kick).observe(document.body,{attributes:true,attributeFilter:['class']});document.addEventListener('visibilitychange',kick)}

// ---- a string of lights hanging across the top of the menu ----
if(lobby){const box=document.createElement('div');box.className='wn-lights';box.setAttribute('aria-hidden','true');
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 1000 46');svg.setAttribute('preserveAspectRatio','none');
 const sags=6,seg=1000/sags;let d='M0 4';for(let i=0;i<sags;i++)d+=` Q${seg*i+seg/2} 34 ${seg*(i+1)} 4`;const path=document.createElementNS(ns,'path');path.setAttribute('d',d);svg.append(path);box.append(svg);document.body.append(box);
 const COLS=['#ff4a55','#36d48a','#f4f8ff','#5fb8ff'];
 // bulbs are placed in screen pixels so they stay round however wide the window is
 const bulbs=document.createElementNS(ns,'svg');bulbs.style.cssText='position:absolute;inset:0;width:100%;height:100%;overflow:visible';box.append(bulbs);
 function place(){bulbs.replaceChildren();const w=innerWidth,n=Math.max(12,Math.round(w/58));const L=path.getTotalLength();
  for(let i=0;i<n;i++){const p=path.getPointAtLength((i+.5)/n*L),x=p.x/1000*w,y=p.y/46*46,c=COLS[i%4];const gEl=document.createElementNS(ns,'g');gEl.setAttribute('class','wn-bulb');gEl.style.color=c;gEl.style.setProperty('--d',(1.8+(i*37%10)/8)+'s');gEl.style.setProperty('--dl',(-(i*53%17)/7)+'s');
   const cap=document.createElementNS(ns,'rect');cap.setAttribute('x',x-2.5);cap.setAttribute('y',y-1);cap.setAttribute('width',5);cap.setAttribute('height',4);cap.setAttribute('rx',1);cap.setAttribute('fill','#2a3a30');
   const b=document.createElementNS(ns,'ellipse');b.setAttribute('cx',x);b.setAttribute('cy',y+8);b.setAttribute('rx',4.2);b.setAttribute('ry',6.5);b.setAttribute('fill',c);gEl.append(cap,b);bulbs.append(gEl)}}
 place();addEventListener('resize',place)}

// ---- the tab underline slides to the tab you pick ----
{const nav=lobby?.querySelector('.hm-nav');if(nav){const line=document.createElement('i');line.className='wn-tabline';nav.append(line);
 const move=()=>{const on=nav.querySelector('button.on');if(!on)return;const pad=16;line.style.width=Math.max(10,on.offsetWidth-pad*2)+'px';line.style.transform=`translateX(${on.offsetLeft+pad}px)`};
 for(const b of nav.querySelectorAll('button'))b.addEventListener('click',()=>requestAnimationFrame(move));new MutationObserver(move).observe(nav,{subtree:true,attributes:true,attributeFilter:['class']});
 addEventListener('resize',move);document.fonts?.ready?.then(move);setTimeout(move,600);move()}}

// ---- cards come in one after another: give every card its place in its grid ----
{const GRIDS='.hm-grid,.hm-crates,.lk-grid,.cr-grid,.hm-bc-items';const mark=root=>{for(const grid of root.querySelectorAll?.(GRIDS)||[]){let i=0;for(const c of grid.children)c.style.setProperty('--i',Math.min(i++,14))}};
 new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches?.(GRIDS))mark(n.parentNode||n);else mark(n)}}).observe(document.body,{childList:true,subtree:true})}

// ---- coin numbers roll up or down instead of jumping ----
{const tick=(el,from,to)=>{if(reduce||!isFinite(from)||!isFinite(to)||from===to){return}const t0=performance.now(),D=650;el.dataset.rolling='1';
  const step=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);el.textContent=Math.round(from+(to-from)*e).toLocaleString();if(k<1)requestAnimationFrame(step);else delete el.dataset.rolling};requestAnimationFrame(step)};
 const coin=document.querySelector('#hm-coins b');if(coin){let last=NaN;new MutationObserver(()=>{if(coin.dataset.rolling)return;const v=Number(coin.textContent.replace(/[^0-9]/g,''));if(coin.textContent.match(/^[\d,.\s]+$/)&&isFinite(last)&&v!==last){const to=v;tick(coin,last,to)}last=/^[\d,.\s]+$/.test(coin.textContent)?v:NaN}).observe(coin,{childList:true,characterData:true,subtree:true})}}
