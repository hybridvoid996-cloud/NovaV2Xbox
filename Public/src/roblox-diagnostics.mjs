import {mountRobloxCursorCapture} from './roblox-cursor-capture.mjs';
import {browserRequirements,startupFailure,engineMilestone,engineWarning,selectGameRenderer,joinResponseSummary,startupWaitReason} from './roblox-startup-policy.mjs?v=20261206-resource3';
let instance;
export async function startRobloxDiagnostics(){
 if(instance)return instance;
 const started=Date.now(),rows=[],seen=new Set();let lastProgress=Date.now(),stalled=false;
 const box=document.createElement('details');box.id='nova-roblox-diagnostics';
 box.innerHTML='<summary>Connection log <span data-state>Checking browser</span></summary><p data-help>Startup details only. No cookies, sign-in tokens, or private game links are included.</p><textarea readonly aria-label="Roblox startup log" spellcheck="false"></textarea><div><button data-copy>Copy log</button><button data-download>Save log</button><button data-webgl>Retry with WebGL</button><button data-mouse>Reset mouse</button></div>';
 const css=document.createElement('link');css.rel='stylesheet';css.href='/src/roblox-diagnostics.css?v=20261206-1';document.head.append(css);document.body.append(box);
 const output=box.querySelector('textarea'),state=box.querySelector('[data-state]');
 const line=document.createElement('small');line.id='nova-game-tunnel-status';document.querySelector('.loading-card')?.append(line);
 const record=(id,message,{error=false,repeat=false}={})=>{
  if(!repeat&&seen.has(id))return;lastProgress=Date.now();seen.add(id);
  rows.push('+'+Math.floor((Date.now()-started)/1000)+'s '+message);if(rows.length>70)rows.shift();output.value=rows.join('\n');output.scrollTop=output.scrollHeight;state.textContent=message.length>86?message.slice(0,83)+"…":message;line.textContent=message;
  if(error){box.open=true;box.dataset.error='true'}
 };
 const fail=value=>{const [code,message]=startupFailure(value);record('error-'+code,code+': '+message,{error:true});};
 instance={record,fail,joinResponse(status,body){record('join-response-'+status,joinResponseSummary(status,body),{error:status>=400})},resourceResponse(target,status){if(status<400)return;const host=target.hostname,kind=host==='gamejoin.roblox.com'?'Game join':host==='assetdelivery.roblox.com'||host.endsWith('.rbxcdn.com')?'Game asset':host==='clientsettingscdn.roblox.com'?'Game settings':'Roblox resource';record('resource-'+kind+'-'+status,kind+' request failed: HTTP '+status,{error:true})}};window.NovaRobloxDiagnostics=instance;
 record('diagnostic-version','Startup diagnostics v3');
 const browser=navigator.userAgent.match(/(?:Edg|Chrome|Firefox)\/(\d+)/)?.[0]||'Other browser';
 record('browser',browser+' · shared memory '+(globalThis.crossOriginIsolated?'available':'unavailable')+' · JSPI '+(typeof globalThis.WebAssembly?.Suspending==='function'?'available':'unavailable'));
 if(navigator.deviceMemory)record('memory','Browser-reported memory: '+navigator.deviceMemory+' GB; engine reserves about 2 GB');
 box.querySelector('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(output.value);box.querySelector('[data-copy]').textContent='Copied'}catch{output.focus();output.select();box.querySelector('[data-copy]').textContent='Select and copy the log'}};
 box.querySelector('[data-download]').onclick=()=>{const url=URL.createObjectURL(new Blob([output.value],{type:'text/plain'})),a=document.createElement('a');a.href=url;a.download='nova-roblox-startup.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 box.querySelector('[data-webgl]').onclick=()=>{const url=new URL(location.href);url.searchParams.set('renderer','webgl');location.assign(url.href)};
 addEventListener('error',event=>{
  if(event.target?.tagName==='SCRIPT'){record('script-failed','DOWNLOAD: An engine script failed to load.',{error:true});return}
  if(event.error||event.message)fail(event.error||event.message);
 },true);
 addEventListener('unhandledrejection',event=>fail(event.reason));
 const input=mountRobloxCursorCapture({onStatus:(id,text)=>record(id,text)});box.querySelector('[data-mouse]').onclick=()=>input.reset();
 const canvas=document.getElementById('canvas');canvas?.addEventListener('webglcontextlost',()=>record('context-lost','GRAPHICS: The browser lost the game graphics context.',{error:true}));
 const restores=[];
 for(const name of ['log','info','warn','error']){const original=console[name];console[name]=function(...args){try{const text=args.filter(a=>typeof a==='string').join(' '),milestone=engineMilestone(text);if(milestone)record(...milestone);{const warning=engineWarning(text);if(warning)record(warning[0],warning[1],{error:!warning[0].startsWith('presentation-')});for(const value of args){if(value?.kind==='failure'&&Number.isInteger(value.errorCode)&&value.errorCode>=0&&value.errorCode<=99999)record('engine-code-'+value.errorCode,'Roblox startup error code: '+value.errorCode,{error:true})}} }catch{}return original.apply(this,args)};restores.push(()=>console[name]=original)}
 const diagnostics=typeof BroadcastChannel==='function'?new BroadcastChannel('nova-roblox-game-diagnostics'):null;
 if(diagnostics)diagnostics.onmessage=({data})=>{
  if(data==='Game proxy engine loaded')return record('engine-loaded','Engine scripts loaded');
  if(data==='Connecting game tunnel…')return record('tunnel-opening','Connecting the game tunnel');
  if(data==='Game tunnel connected')return record('tunnel-connected','Game tunnel connected');
  if(data==='Game data channel opened')return record('data-channel','Game data channel opened');
  if(/^Game endpoint port \d{1,5}$/.test(data))return record('game-port',data);
  if(/^Game server closed transport \(\d+\)$/.test(data))return record('closed',data,{error:true});
  if(typeof data==='string'){
   const closed=data.match(/^Game relay disconnected \(WebSocket (\d{3,4})/);
   if(closed)return record('socket-closed','NETWORK: Game tunnel disconnected (WebSocket '+closed[1]+').',{error:true});
   if(/^(?:Game relay (?:handshake timed out|connection failed|(?:request|resolve|handshake|connected) failed)|Nova game authorization (?:timed out|is unavailable)|Game receive buffer exhausted|Game relay send buffer stalled)/.test(data))return fail(data);
  }
 };
 const status=document.getElementById('status');let downloadBucket=-1,previousStatus='';
 const observer=new MutationObserver(()=>{
  const text=status.textContent||'',signature=text+'|'+status.getAttribute('aria-valuenow');if(signature===previousStatus)return;previousStatus=signature;lastProgress=Date.now();
  if(/Downloading Roblox/.test(text)){const percent=Number(status.getAttribute('aria-valuenow'));if(Number.isFinite(percent)){const bucket=Math.floor(percent/25)*25;if(bucket>downloadBucket){downloadBucket=bucket;record('download-'+bucket,'Downloading engine: '+bucket+'%')}}}
  else if(/Starting|Preparing|All downloads complete/i.test(text))record('preparing','Preparing the downloaded engine');
 });if(status)observer.observe(status,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-valuenow']});
 const timer=setInterval(()=>{
  if(document.hidden)return;
  const overlay=document.getElementById('loading-overlay'),gameVisible=overlay&&(overlay.hidden||getComputedStyle(overlay).display==='none'||overlay.classList.contains('loading-exiting'));
  if(gameVisible){record('game-visible','Game screen opened');return}
  if(!stalled&&Date.now()-lastProgress>90000){stalled=true;record('stalled','STARTUP STALLED: '+startupWaitReason(seen),{error:true})}
 },5000);
 addEventListener('pagehide',()=>{clearInterval(timer);observer.disconnect();input.dispose();diagnostics?.close();restores.forEach(restore=>restore())},{once:true});
 const problem=browserRequirements(window);if(problem){record('browser-blocked',problem,{error:true});throw Error(problem)}
 record('graphics-check','Checking graphics compatibility');
 try{
  const url=new URL(location.href),selected=await selectGameRenderer({requested:url.searchParams.get('renderer')||'',gpu:navigator.gpu,webgl:()=>{const probe=document.createElement('canvas'),gl=probe.getContext('webgl2');if(!gl)return false;gl.getExtension('WEBGL_lose_context')?.loseContext();return true}});
  if(url.searchParams.get('renderer')!==selected.renderer){url.searchParams.set('renderer',selected.renderer);history.replaceState(history.state,'',url.href)}
  if(selected.fallback){record('graphics-fallback','WebGPU unavailable; using compatible WebGL 2 instead')}
  else record('graphics-available','Graphics check passed: '+selected.renderer);
 }catch(error){fail(error);throw error}
 return instance;
}
