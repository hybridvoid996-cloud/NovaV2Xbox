function syncMotion(){
 document.documentElement.classList.toggle('rb-motion-paused',document.hidden);
 let reduced=false,low=false;try{reduced=localStorage.getItem('nova_reduce_motion')==='true';low=localStorage.getItem('nova_performance_mode')==='true'}catch{}
 document.documentElement.classList.toggle('rb-low-effects',reduced||low);
}
syncMotion();document.addEventListener('visibilitychange',syncMotion);addEventListener('storage',syncMotion);addEventListener('nova-motion-changed',syncMotion);

// Reveal asynchronously loaded page sections without animating layout or artwork blur.
const main=document.getElementById('rb-main');let queued=false;const seen=new WeakSet();const observer=new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;const reduced=document.documentElement.classList.contains('rb-low-effects')||matchMedia('(prefers-reduced-motion: reduce)').matches;for(const [i,n]of [...main.children].entries()){if(seen.has(n))continue;seen.add(n);if(!reduced&&n.getBoundingClientRect().top<innerHeight)n.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:320,delay:Math.min(i*25,100),easing:'cubic-bezier(.2,.8,.2,1)'})}})});if(main)observer.observe(main,{childList:true});addEventListener('pagehide',()=>observer.disconnect(),{once:true});

for(const tab of document.querySelectorAll('.rb-login-tabs button'))tab.addEventListener('click',()=>requestAnimationFrame(()=>{if(document.documentElement.classList.contains('rb-low-effects')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const form=document.querySelector('#rb-login-options form:not([hidden])');if(form){form.getAnimations().forEach(a=>a.cancel());form.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'ease-out'})}}));
