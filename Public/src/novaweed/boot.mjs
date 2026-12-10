const shell=document.getElementById('nw-startup'),message=shell.querySelector('[data-startup-message]'),actions=shell.querySelector('[data-startup-actions]');
let starting=true;const graphicsKey='novaweed-compatible-graphics';try{if(localStorage.getItem(graphicsKey)==='1'&&!new URL(location.href).searchParams.has('graphics')){const url=new URL(location.href);url.searchParams.set('graphics','safe');location.replace(url.href);await new Promise(()=>{})}}catch{}
function showFailure(event){
 shell.hidden=false;shell.dataset.failed='true';
 const graphics=event?.type==='webglcontextlost'||event?.detail?.kind==='graphics'||/webgl|graphics|context|framebuffer/i.test(String(event?.error?.message||event?.message||''));
 if(graphics&&starting&&new URL(location.href).searchParams.get('graphics')!=='safe'){const url=new URL(location.href);url.searchParams.set('graphics','safe');location.replace(url.href);return}
 message.textContent=graphics?'The graphics device could not start the game. Try compatible graphics: it disables anti-aliasing, HDR effects and shadows. Your saved game is kept.':'A game startup file or component could not load. Reload to retry the download. Your saved game is kept.';
 actions.hidden=false;
}
shell.querySelector('[data-retry]').onclick=()=>location.reload();
shell.querySelector('[data-compatible]').onclick=()=>{const url=new URL(location.href);url.searchParams.set('graphics','safe');location.assign(url.href)};
// Register before loading the module graph: a missing dependency or an early
// WebGL constructor failure used to happen before any loading UI existed.
addEventListener('error',event=>{if(starting&&event.error)showFailure(event)});
addEventListener('webglcontextlost',event=>{event.preventDefault();showFailure(event)},true);
addEventListener('novaweed-startup-failed',showFailure);
import('./main.mjs?v=45').then(()=>{starting=false;if(!shell.dataset.failed){shell.hidden=true;if(new URL(location.href).searchParams.get('graphics')==='safe')try{localStorage.setItem(graphicsKey,'1')}catch{}}}).catch(error=>{console.error('[novaweed] Game startup failed',error);showFailure({error})});
