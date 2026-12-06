export function browserRequirements(scope){
 if(!scope.isSecureContext)return 'Open Nova using HTTPS. This browser cannot start the engine on an insecure page.';
 if(!scope.crossOriginIsolated||typeof scope.SharedArrayBuffer!=='function')return 'Shared memory is unavailable. Open Roblox in its own Nova tab. Browser policy or missing isolation headers can prevent startup.';
 if(typeof scope.WebAssembly?.Suspending!=='function'||typeof scope.WebAssembly?.promising!=='function')return 'This browser is missing WebAssembly JSPI, which the Roblox engine requires. Update Chrome or Edge; a managed school browser may need its IT team to update it.';
 if(typeof scope.BroadcastChannel!=='function')return 'The browser cannot share authorization with the game engine.';
 if(!scope.navigator?.serviceWorker)return 'The browser does not allow the connection worker required by this engine.';
 return '';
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
 if(/\[WASM-TIMING\] createWebClient resolved/.test(text))return ['runtime-ready','Engine startup completed'];
 return null;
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
