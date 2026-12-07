const shell=document.getElementById('nw-startup'),message=shell.querySelector('[data-startup-message]'),actions=shell.querySelector('[data-startup-actions]');
function showFailure(){
 shell.hidden=false;shell.dataset.failed='true';
 message.textContent='The game could not start on this browser. Try compatible graphics, or reload to download the game files again.';
 actions.hidden=false;
}
shell.querySelector('[data-retry]').onclick=()=>location.reload();
shell.querySelector('[data-compatible]').onclick=()=>{const url=new URL(location.href);url.searchParams.set('graphics','safe');location.assign(url.href)};
// Register before loading the module graph: a missing dependency or an early
// WebGL constructor failure used to happen before any loading UI existed.
addEventListener('error',event=>{if(event.error)showFailure()});
addEventListener('webglcontextlost',showFailure,true);
import('./main.mjs?v=43').then(()=>{shell.hidden=true}).catch(error=>{console.error('[novaweed] Game startup failed',error);showFailure()});
