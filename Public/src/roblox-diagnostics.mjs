import {mountRobloxGameToolbar} from './roblox-game-toolbar.mjs';
import {watchRobloxGameSession} from './roblox-session-watch.mjs';
import {mountRobloxPerformance} from './roblox-performance.mjs';
import {browserRequirements,startupFailure,engineMilestone,engineWarning,selectGameRenderer,joinResponseSummary,startupWaitReason,robloxResourceKind,tunnelDisconnectSummary} from './roblox-startup-policy.mjs';
import {mountRobloxLoadingUI} from './roblox-loading-ui.mjs';
let instance;
export async function startRobloxDiagnostics(){
 if(instance)return instance;
 const performanceMode=mountRobloxPerformance();if(new URL(location.href).searchParams.has('placeId'))watchRobloxGameSession();
 const started=Date.now(),rows=[],seen=new Set();let lastProgress=Date.now(),stalled=false;
 const box=document.createElement('details');box.id='nova-roblox-diagnostics';
 box.hidden=new URL(location.href).searchParams.get('debugRoblox')!=='1';
 box.innerHTML='<summary>Connection log <span data-state>Checking browser</span></summary><p data-help>Startup details only. No cookies, sign-in tokens, or private game links are included.</p><textarea readonly aria-label="Roblox startup log" spellcheck="false"></textarea><div><button data-copy>Copy log</button><button data-download>Save log</button><button data-webgl>Retry with WebGL</button><button data-auto>Retry with automatic graphics</button></div>';
 const css=document.createElement('link');css.rel='stylesheet';css.href='/src/roblox-diagnostics.css?v=20261207-loading1';document.head.append(css);document.body.append(box);
 const loadingUI=mountRobloxLoadingUI();
 const help=document.createElement('button');help.type='button';help.textContent='Connection help';help.hidden=true;
 help.style.cssText='position:fixed;bottom:16px;left:16px;z-index:2147483647;padding:10px 14px;background:#111;color:#fff;border:1px solid #ffffff40;border-radius:10px;font:13px system-ui;cursor:pointer';
 help.onclick=()=>{box.hidden=!box.hidden;if(!box.hidden){box.open=true;box.querySelector('summary')?.focus()}};document.body.append(help);
 let toolbar={status(){},dispose(){}};try{toolbar=mountRobloxGameToolbar({performanceMode,loadingUI,help,logBox:box})}catch{console.warn('Nova game controls could not open. Normal game input is still available.');}
 const output=box.querySelector('textarea'),state=box.querySelector('[data-state]');
 const line=document.createElement('small');line.id='nova-game-tunnel-status';document.querySelector('.loading-card')?.append(line);
 const record=(id,message,{error=false,repeat=false}={})=>{
  if(!repeat&&seen.has(id))return;toolbar.status(id,error);lastProgress=Date.now();seen.add(id);
  if(['download-100','prerun','runtime','runtime-ready'].includes(id))loadingUI.preparing();
  rows.push('+'+Math.floor((Date.now()-started)/1000)+'s '+message);if(rows.length>70)rows.shift();output.value=rows.join('\n');output.scrollTop=output.scrollHeight;state.textContent=message.length>86?message.slice(0,83)+"…":message;line.textContent=message;
  if(error){box.open=true;box.dataset.error='true';if(/^(?:socket-closed|closed|error-|stalled|browser-blocked|context-lost)/.test(id))help.hidden=false}
 };
 const fail=value=>{const [code,message]=startupFailure(value);const phase=seen.has('game-visible')?'After game opened: ':'';const kind=['RuntimeError','TypeError','RangeError','AbortError','NetworkError','OperationError'].includes(value?.name)?' ['+value.name+']':'';record('error-'+code,code+kind+': '+phase+message,{error:true});};
 instance={record,fail,joinResponse(status,body){record('join-response-'+status,joinResponseSummary(status,body),{error:status>=400})},resourceRequested(target){const kind=robloxResourceKind(target);record('request-start-'+kind,kind+' HTTP request started')},resourceResponse(target,status){const kind=robloxResourceKind(target);record('resource-'+kind+'-'+status,kind+' HTTP response: '+status,{error:status>=400})}};window.NovaRobloxDiagnostics=instance;
 record('diagnostic-version','Startup diagnostics v9');
 const resourceLabels=new Set(['WasmPlayer.js','WebClient-proxy.js','WebClient.js','WebClient.wasm','WebClient.fsindex.txt','PinnedFlags.json','shaders_glsles3_web.pack','shaders_webgpu.pack','engine pack','engine font','engine asset']);
 navigator.serviceWorker?.addEventListener('message',event=>{
  if(event.source!==navigator.serviceWorker.controller)return;
  const data=event.data;if(data?.type!=='nova-engine-resource'||!resourceLabels.has(data.label))return;
  const status=Number.isInteger(data.status)&&data.status>=0&&data.status<=599?data.status:0;
  const descriptions={loaded:'loaded',recovered:'loaded verified Nova startup model fallback', 'http-error':'HTTP failure', 'unexpected-html':'received a web page instead of an engine file', 'network-error':'download blocked or interrupted'};
  if(!Object.hasOwn(descriptions,data.result))return;
  const path=typeof data.assetPath==='string'&&/^[A-Za-z0-9_@ .()+%/-]{1,220}$/.test(data.assetPath)?data.assetPath:data.label;
  const optional=/^WebClient\.wasm\.(?:br|gz)$/.test(path);
  record('engine-file-'+path+'-'+data.result,(optional?'COMPRESSION PROBE: ':'STARTUP FILE: ')+path+' — '+descriptions[data.result]+(status?' (HTTP '+status+')':'')+(optional?' (loader will try its fallback)':''),{error:!['loaded','recovered'].includes(data.result)&&!optional});
 });
 const browser=navigator.userAgent.match(/(?:Edg|Chrome|Firefox)\/(\d+)/)?.[0]||'Other browser';
 record('browser',browser+' · shared memory '+(globalThis.crossOriginIsolated?'available':'unavailable')+' · JSPI '+(typeof globalThis.WebAssembly?.Suspending==='function'?'available':'unavailable'));
 if(navigator.deviceMemory)record('memory','Browser-reported memory: '+navigator.deviceMemory+' GB; engine reserves about 2 GB');
 box.querySelector('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(output.value);box.querySelector('[data-copy]').textContent='Copied'}catch{output.focus();output.select();box.querySelector('[data-copy]').textContent='Select and copy the log'}};
 box.querySelector('[data-download]').onclick=()=>{const url=URL.createObjectURL(new Blob([output.value],{type:'text/plain'})),a=document.createElement('a');a.href=url;a.download='nova-roblox-startup.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 box.querySelector('[data-auto]').onclick=()=>{const url=new URL(location.href);url.searchParams.delete('renderer');try{localStorage.removeItem('nova-roblox-renderer')}catch{}location.assign(url.href)};
 box.querySelector('[data-webgl]').onclick=()=>{const url=new URL(location.href);url.searchParams.set('renderer','webgl');try{localStorage.setItem('nova-roblox-renderer','webgl')}catch{}location.assign(url.href)};
 addEventListener('error',event=>{
  if(event.target?.tagName==='SCRIPT'){record('script-failed','DOWNLOAD: An engine script failed to load.',{error:true});return}
  if(event.error||event.message)fail(event.error||event.message);
 },true);
 addEventListener('unhandledrejection',event=>fail(event.reason));
 const canvas=document.getElementById('canvas');canvas?.addEventListener('webglcontextlost',()=>record('context-lost','GRAPHICS: The browser lost the game graphics context.',{error:true}));
 const restores=[];
 for(const name of ['log','info','warn','error']){const original=console[name];console[name]=function(...args){try{const text=args.filter(a=>typeof a==='string').join(' '),milestone=engineMilestone(text);if(milestone)record(...milestone);{const warning=engineWarning(text);if(warning)record(warning[0],warning[1],{error:!warning[0].startsWith('presentation-')});for(const value of args){if(value?.kind==='failure'&&Number.isInteger(value.errorCode)&&value.errorCode>=0&&value.errorCode<=99999)record('engine-code-'+value.errorCode,'Roblox startup error code: '+value.errorCode,{error:true})}} }catch{}return original.apply(this,args)};restores.push(()=>console[name]=original)}
 const diagnostics=typeof BroadcastChannel==='function'?new BroadcastChannel('nova-roblox-game-diagnostics'):null;
 if(diagnostics)diagnostics.onmessage=({data})=>{
  if(data==='Game proxy engine loaded')return record('engine-loaded','Engine scripts loaded');
  if(data==='Connecting game tunnel…')return record('tunnel-opening','Connecting the game tunnel');
  if(data==='Game relay socket opened')return record('relay-socket-open',data);
  if(data==='Game relay authorization sent')return record('relay-auth-sent',data);
  if(data==='Game engine closed tunnel before handshake completed')return record('relay-engine-closed',data,{error:true});
  if(typeof data==='string'&&/^Game relay setup failed \((?:TypeError|RangeError|SecurityError|SyntaxError|NetworkError|Error)\)$/.test(data))return record('relay-setup-failed',data,{error:true});
  if(data==='Game tunnel connected')return record('tunnel-connected','Game tunnel connected');
  if(data==='Game data channel opened')return record('data-channel','Game data channel opened');
  if(/^Game endpoint port \d{1,5}$/.test(data))return record('game-port',data);
  if(/^Game server closed transport \(\d+\)$/.test(data))return record('closed',data,{error:true});
  if(typeof data==='string'){
   const closed=tunnelDisconnectSummary(data);
   if(closed)return record('socket-closed',closed,{error:true});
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
  if(gameVisible){record('game-visible','Game screen opened');observer.disconnect();clearInterval(timer);return}
  if(!stalled&&Date.now()-lastProgress>90000){stalled=true;record('stalled','STARTUP STALLED: '+startupWaitReason(seen),{error:true})}
 },5000);
 addEventListener('pagehide',()=>{toolbar.dispose();performanceMode.dispose();clearInterval(timer);observer.disconnect();diagnostics?.close();loadingUI.dispose();restores.forEach(restore=>restore())},{once:true});
 const problem=browserRequirements(window);if(problem){record('browser-blocked',problem,{error:true});throw Error(problem)}
 record('graphics-check','Checking graphics compatibility');
 try{
  const url=new URL(location.href);let remembered='';try{remembered=localStorage.getItem('nova-roblox-renderer')==='webgl'?'webgl':''}catch{}const requested=url.searchParams.get('renderer')||remembered;if(requested)record('graphics-choice','Graphics explicitly selected: '+(requested==='webgl'?'WebGL':'WebGPU'));const selected=await selectGameRenderer({requested,gpu:navigator.gpu,webgl:()=>{const probe=document.createElement('canvas'),gl=probe.getContext('webgl2');if(!gl)return false;gl.getExtension('WEBGL_lose_context')?.loseContext();return true}});
  if(selected.fallback){url.searchParams.set('renderer','webgl');history.replaceState(history.state,'',url.href);record('graphics-fallback','WebGPU unavailable; using compatible WebGL 2 instead')}
  else record('graphics-available','Graphics check passed: '+selected.renderer);
 }catch(error){fail(error);throw error}
 return instance;
}
