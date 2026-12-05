// Animate only browsing sections. Never inspect or animate provider frames or video.
export function mountMovieMotion(host){
 const reduce=()=>document.documentElement.classList.contains('reduce-motion')||globalThis.NovaMotion?.reduced===true||matchMedia('(prefers-reduced-motion: reduce)').matches||navigator.connection?.saveData===true;
 const selector='.cinema-row,.cinema-genre-section,.nova-search-hub,.nova-your-lists,.nova-library-bar,.nova-library-stats,.cinema-anime-intro,.ys-sports-hero,.ys-sports-tools,.nl-screen,.nl-featured,.nova-episodes,.nova-detail-section';
 const seen=new WeakSet(),active=new Set(),pending=new Set();let frame=0,stagger=0;
 if(!globalThis.IntersectionObserver||!globalThis.MutationObserver)return ()=>{};
 const observer=new IntersectionObserver(entries=>{for(const e of entries){if(!e.isIntersecting)continue;observer.unobserve(e.target);if(reduce()||!e.target.isConnected||host.querySelector('.nova-title-page.is-watching'))continue;const motion=e.target.animate([{opacity:.25,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:360,delay:(stagger++%4)*35,easing:'cubic-bezier(.22,.65,.3,1)'});active.add(motion);motion.finished.catch(()=>{}).finally(()=>active.delete(motion))}},{root:host,threshold:.03});
 function collect(node){if(!(node instanceof Element))return;const candidates=[...(node.matches(selector)?[node]:[]),...node.querySelectorAll(selector)];for(const target of candidates){if(seen.has(target))continue;seen.add(target);observer.observe(target)}}
 const mutations=new MutationObserver(records=>{for(const record of records)for(const node of record.addedNodes)if(node instanceof Element)pending.add(node);if(frame||!pending.size)return;frame=requestAnimationFrame(()=>{frame=0;for(const node of pending)collect(node);pending.clear()})});mutations.observe(host,{subtree:true,childList:true});collect(host);
 const policy=new MutationObserver(()=>{if(reduce())for(const motion of active)motion.cancel()});policy.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
 const dispose=()=>{observer.disconnect();mutations.disconnect();policy.disconnect();cancelAnimationFrame(frame);for(const motion of active)motion.cancel();pending.clear()};addEventListener('pagehide',dispose,{once:true});return dispose;
}
