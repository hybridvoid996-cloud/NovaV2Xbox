export function browserRequirements(scope){
 if(!scope.isSecureContext)return 'Open Nova using HTTPS. This browser cannot start the engine on an insecure page.';
 if(!scope.crossOriginIsolated||typeof scope.SharedArrayBuffer!=='function')return 'Shared memory is unavailable. Open Roblox in its own Nova tab. Browser policy or missing isolation headers can prevent startup.';
 if(typeof scope.WebAssembly?.Suspending!=='function'||typeof scope.WebAssembly?.promising!=='function')return 'This browser is missing WebAssembly JSPI, which the Roblox engine requires. Update Chrome or Edge; a managed school browser may need its IT team to update it.';
 if(typeof scope.BroadcastChannel!=='function')return 'The browser cannot share authorization with the game engine.';
 if(!scope.navigator?.serviceWorker)return 'The browser does not allow the connection worker required by this engine.';
 return '';
}
export function tunnelDisconnectSummary(value){
 const match=String(value).match(/^Game relay disconnected \(WebSocket (\d{3,4})(?:: ([^)]*))?\)$/);
 if(!match)return null;
 const reason=match[2]||'';
 const safe=/^(?:buffer-stalled|downstream-closed|bridge-error|forward-closed|browser-error|access-ended|access-check-unavailable|(?:bridge|browser)-closed-\d{3,4}|Game receive limit)$/.test(reason)?reason:'';
 return 'NETWORK: Game tunnel disconnected (WebSocket '+match[1]+(safe?'; '+safe:'')+').';
}
export function startupFailure(value){
 const text=String(value?.message||value||'');
 if(/out of memory|allocation failed|could not allocate|cannot allocate|WebAssembly.Memory|Array buffer allocation|memory access out of bounds/i.test(text))return ['MEMORY','The engine could not allocate or use its required memory. Close other games/tabs and retry. This engine reserves about 2 GB of shared memory.'];
 if(/WebGPU|GPUAdapter|requestAdapter|requestDevice|texture.compression|device.*lost|WebGL|getSupportedExtensions/i.test(text))return ['GRAPHICS','The graphics engine could not start. Try the WebGL retry button. Browser graphics restrictions or an unsupported GPU can cause this.'];
 if(/Suspending|promising|JSPI|WebAssembly.*not.*function/i.test(text))return ['BROWSER','This browser lacks the WebAssembly features required by Roblox. Update Chrome or Edge.'];
 if(/CompileError|compileStreaming|wasm.*compil|WebAssembly.*compil/i.test(text)||value?.name==='CompileError')return ['WASM','The downloaded engine could not compile. An outdated browser, interrupted download, or insufficient memory can cause this.'];
 if(/Failed to fetch|NetworkError|network|timed? out|timeout|connection failed|disconnected|handshake/i.test(text))return ['NETWORK','A required connection failed or timed out. The log shows which stage stopped; this network may block the relay or engine files.'];
 return ['ENGINE','The engine stopped during startup. Copy this log so the failed stage can be checked.'];
}
// Never copy arbitrary engine output: it can contain signed URLs or session data.
export function engineMilestone(text){
 if(/\[WasmPlayer\] Selected WebGPU/.test(text))return ['renderer','Graphics: WebGPU'];
 if(/\[WasmPlayer\] Selected WebGL/.test(text))return ['renderer','Graphics: WebGL'];
 if(/\[WASM-TIMING\] preInit/.test(text))return ['preinit','Engine initializing'];
 if(/\[WASM-TIMING\] onRuntimeInitialized/.test(text))return ['runtime','Engine runtime initialized'];
 if(/\[WASM-TIMING\] preRun/.test(text))return ['prerun','Starting the game runtime'];
 if(/\[WASM-TIMING\] createWebClient resolved/.test(text))return ['runtime-ready','Engine initialized; waiting for the game connection'];
 return null;
}
export function engineWarning(text){
 if(/\[LoadingScreen\] Failed to load experience details/i.test(text))return ['presentation-details','Experience details failed to load; this does not stop the engine.'];
 if(/\[LoadingScreen\] Failed to load experience (?:artwork|icon|background)|\[LoadingScreen\] Browser rejected image/i.test(text))return ['presentation-artwork','Experience artwork failed to load; this does not stop the engine.'];
 if(/no startup place id/i.test(text))return ['launch-missing','LAUNCH: The engine did not receive a startup place ID.'];
 if(/authentication failed|not authenticated|not authorized|invalid authentication/i.test(text))return ['engine-auth','AUTH: The engine reported a Roblox authentication failure.'];
 if(/(?:worker|pthread|thread)[\s\S]{0,70}(?:failed|exception|crashed)/i.test(text))return ['engine-worker','WORKER: A game runtime thread reported a startup failure.'];
 if(/(?:failed to (?:load|open)|could not load|download failed)/i.test(text))return ['engine-resource','RESOURCE: The engine could not load a required startup resource.'];
 if(/(?:WebGL|WebGPU|shader|framebuffer)[\s\S]{0,70}(?:failed|unsupported|lost|incomplete)/i.test(text))return ['engine-graphics','GRAPHICS: The engine reported a rendering initialization failure.'];
 if(/\[LoadingScreen\] Engine failure/i.test(text))return ['engine-join-failed','JOIN: Roblox reported a game startup failure.'];
 return null;
}
export function joinResponseSummary(status,body){
 let info='';try{if(body?.byteLength<524288){const data=JSON.parse(new TextDecoder().decode(body));if(Number.isInteger(data.status)&&data.status>=0&&data.status<=999)info+='; Roblox status '+data.status;info+=data.joinScript?'; game configuration received':'; no game configuration in this reply';}}catch{}
 return 'Game join response: HTTP '+(Number.isInteger(status)?status:0)+info;
}
export function startupWaitReason(seen){
 if(seen.has('tunnel-connected'))return 'The game tunnel connected, but the scene has not opened. Game assets or rendering are still pending.';
 if(seen.has('tunnel-opening'))return 'The engine is waiting for the game tunnel handshake. The relay or game server has not completed the connection.';
 if(seen.has('join-start'))return 'The game join request started, but the game transport has not opened. Check the join response and resource errors in this log.';
 if(seen.has('runtime-ready'))return 'The engine initialized, but no game join request was observed. The runtime or its startup assets may be stuck before joining.';
 return 'The engine has not completed startup. Check the most recent browser, download, or graphics stage above.';
}
export async function selectGameRenderer({requested='',gpu,webgl,timeout=4000}){
 if(requested==='webgl'){if(!webgl())throw Error('WebGL 2 is unavailable on this device.');return {renderer:'webgl',fallback:false};}
 let usable=false,timer;
 try{const adapter=await Promise.race([gpu?.requestAdapter({powerPreference:'high-performance'}),new Promise(resolve=>{timer=setTimeout(()=>resolve(null),timeout)})]);usable=!!adapter&&(adapter.features.has('texture-compression-bc')||adapter.features.has('texture-compression-etc2'));}catch{}finally{clearTimeout(timer)}
 if(usable)return {renderer:'webgpu',fallback:false};
 if(requested==='webgpu')throw Error('WebGPU is unavailable on this device. Retry with WebGL.');
 if(!webgl())throw Error('Neither WebGPU nor WebGL 2 is available in this browser.');
 return {renderer:'webgl',fallback:true};
}

export function robloxResourceKind(target){const host=target.hostname;if(host==='avatar.roblox.com')return 'Roblox avatar';if(host==='auth.roblox.com'||host==='users.roblox.com')return 'Roblox account';if(host==='apis.roblox.com')return 'Roblox API';if(host==='gamejoin.roblox.com')return 'Game join';if(host==='assetdelivery.roblox.com'||host.endsWith('.rbxcdn.com'))return 'Game asset';if(['clientsettingscdn.roblox.com','clientsettings.roblox.com'].includes(host))return 'Game settings';return 'Roblox service'}
