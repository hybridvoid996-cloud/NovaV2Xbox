const shell=document.getElementById('nw-startup'),message=shell.querySelector('[data-startup-message]'),actions=shell.querySelector('[data-startup-actions]');
let starting=true;const graphicsKey='novaweed-compatible-graphics';try{if(localStorage.getItem(graphicsKey)==='1'&&!new URL(location.href).searchParams.has('graphics')){const url=new URL(location.href);url.searchParams.set('graphics','safe');location.replace(url.href);await new Promise(()=>{})}}catch{}
const details=document.createElement('p'),copy=document.createElement('button');details.style.cssText='font-size:12px;overflow-wrap:anywhere;white-space:pre-wrap';details.hidden=copy.hidden=true;copy.type='button';copy.textContent='Copy error details';shell.append(details,copy);
const clean=value=>String(value||'').replace(/https?:\/\/[^\s)"\x27]+/g,value=>{try{return new URL(value).pathname}catch{return '[resource]'}}).slice(0,500);
copy.onclick=async()=>{try{await navigator.clipboard.writeText(details.textContent);copy.textContent='Copied'}catch{copy.textContent='Select the error text above to copy'}};
function showFailure(event){
 shell.hidden=false;shell.dataset.failed='true';document.querySelector('.nw-loading')?.setAttribute('hidden','');
 const reason=clean(event?.detail?.message||event?.error?.message||event?.message||'The startup script could not be downloaded.');
 const graphics=event?.type==='webglcontextlost'||event?.detail?.kind==='graphics'||/webgl|graphics|context|framebuffer/i.test(reason);
 if(graphics&&starting&&new URL(location.href).searchParams.get('graphics')!=='safe'){const url=new URL(location.href);url.searchParams.set('graphics','safe');location.replace(url.href);return}
 message.textContent=graphics?'The graphics device could not start the game. Your saved game is kept.':'The game could not finish starting. Your saved game is kept. Copy the error details below so the failed component can be checked.';
 details.textContent='Nova Weed startup v3\nStage: '+clean(event?.detail?.stage||'Starting game runtime')+'\nError: '+reason;
 details.hidden=copy.hidden=false;actions.hidden=false;
}
shell.querySelector('[data-retry]').onclick=()=>location.reload();
shell.querySelector('[data-compatible]').onclick=()=>{const url=new URL(location.href);url.searchParams.set('graphics','safe');location.assign(url.href)};
// Wait for the actual game menu, not just evaluation of the first module.
addEventListener('novaweed-ready',()=>{starting=false;delete shell.dataset.failed;shell.hidden=true;if(new URL(location.href).searchParams.get('graphics')==='safe')try{localStorage.setItem(graphicsKey,'1')}catch{}});
addEventListener('error',event=>{if(starting&&event.error&&/island-runtime\.js/.test(event.filename||''))showFailure(event)});
addEventListener('webglcontextlost',event=>{event.preventDefault();showFailure(event)},true);
addEventListener('novaweed-startup-failed',showFailure);
// One local classic script replaces the fragile multi-request module graph.
const runtime=document.createElement('script');runtime.src='/src/novaweed/island-runtime.js?v=1';runtime.async=true;
runtime.onerror=()=>showFailure({message:'island-runtime.js could not be downloaded. The connection blocked or interrupted the game runtime.',detail:{stage:'Downloading game runtime'}});
document.head.append(runtime);
