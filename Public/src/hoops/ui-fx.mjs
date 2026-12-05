// Small UI motion that CSS can't do alone: score pops, filled sliders, the controls card folding away,
// and a light parallax on the menu logo. Purely visual; nothing here touches game state.
const $=id=>document.getElementById(id);

// score numbers pop when they change
for(const id of ['hp-you','hp-opp']){const b=$(id);if(!b)continue;let last=b.textContent;
 new MutationObserver(()=>{if(b.textContent===last)return;last=b.textContent;b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}).observe(b,{childList:true,characterData:true,subtree:true})}

// sliders show how far along they are
const fill=r=>{const min=+r.min||0,max=+r.max||100,v=((+r.value-min)/(max-min||1))*100;r.style.setProperty('--v',Math.max(0,Math.min(100,v))+'%')};
const fillAll=root=>root.querySelectorAll?.('input.hm-range').forEach(fill);
addEventListener('input',e=>{if(e.target?.classList?.contains('hm-range'))fill(e.target)},true);
new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches?.('input.hm-range'))fill(n);else fillAll(n)}}).observe(document.body,{childList:true,subtree:true});
fillAll(document);

// the controls card folds to a small tab after 12 s in the park; hovering opens it again
const help=$('hp-help');let foldT=0;
const watchPark=()=>{const inPark=document.body.classList.contains('in-park');clearTimeout(foldT);if(!help)return;if(!inPark){help.classList.remove('mini');return}if(!help.classList.contains('mini'))foldT=setTimeout(()=>help.classList.add('mini'),12000)};
new MutationObserver(watchPark).observe(document.body,{attributes:true,attributeFilter:['class']});watchPark();

// menu logo leans a little toward the mouse
const menu=$('hp-lobby'),brand=menu?.querySelector('.hm-brand');
if(brand&&!matchMedia('(prefers-reduced-motion: reduce)').matches){let raf=0,tx=0,ty=0;
 brand.style.transition='transform .6s cubic-bezier(.2,.8,.2,1)';
 menu.addEventListener('pointermove',e=>{tx=(e.clientX/innerWidth-.5);ty=(e.clientY/innerHeight-.5);if(raf)return;raf=requestAnimationFrame(()=>{raf=0;brand.style.transform=`translate(${tx*10}px,${ty*6}px)`})});
 menu.addEventListener('pointerleave',()=>{brand.style.transform=''})}
