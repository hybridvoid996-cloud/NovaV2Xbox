import {patchRobloxSessionValidation} from './roblox-session-policy.mjs';
// Adapt the installed engine host without modifying its downloaded engine files.
export function prepareRobloxHost(source) {
 source=patchRobloxSessionValidation(source);
 source=source.replace('await ensureSession();', 'await ensureSession();void robloxJson(SESSION_CHECK).then(profile=>{const identity={id:profile.id,name:profile.name};window.dispatchEvent(new CustomEvent("nova-roblox-identity",{detail:identity}));void robloxJson("https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds="+profile.id+"&size=150x150&format=Png&isCircular=false").then(images=>window.dispatchEvent(new CustomEvent("nova-roblox-identity",{detail:{...identity,photo:images.data?.[0]?.imageUrl}}))).catch(()=>{})}).catch(()=>{})');
 if (!source.includes('async function robloxJson(') || !source.includes('boot().catch(')) throw Error('The installed Roblox host is incompatible with the Nova launcher.');
 // Keep WebClient's identity on gamejoin. Modern join replies include transport
 // capabilities, not just an address; requesting Darwin's configuration can
 // select a transport the browser binary does not implement. Older native-only
 // requests retain their existing fallback. Never invent server capabilities.
 return `if(typeof window!=='undefined'&&!new URL(import.meta.url).searchParams.has('library')){
 if(new URL(location.href).searchParams.get('gameProxy')!=='1'){const destination=new URL(location.href);destination.searchParams.set('gameProxy','1');location.replace(destination);await new Promise(()=>{});}
 try{await (await import('/src/roblox-diagnostics.mjs?v=mouse-position-v9')).startRobloxDiagnostics();await (await import('/src/roblox-tunnel-auth.mjs?v=mouse-position-v9')).prepareGameProxy();}
 catch(error){
  const panel=document.querySelector('.loading-error-panel');if(panel)panel.hidden=false;
  const title=document.getElementById('loading-error-title');if(title)title.textContent='Roblox could not start';
  const message=document.getElementById('loading-error-message');if(message)message.textContent=error.message;
  for(const id of ['loading-error-leave','loading-cancel']){const button=document.getElementById(id);if(button)button.onclick=()=>location.assign('/roblox.html?gameProxy=1');}
  throw error;
 }
}\n`+source.replace('out.set("rbx-user-agent", "Roblox/Darwin");',String.raw`if (!/Roblox\/Web\b/i.test(out.get("rbx-user-agent") || "")) out.set("rbx-user-agent", "Roblox/Darwin");`)
  .replace('await epoxy.init();','await Promise.race([epoxy.init(),new Promise((_,reject)=>setTimeout(()=>reject(Error("The Roblox web connection timed out. This network may block the connection server.")),20000))]);window.NovaRobloxDiagnostics?.record("web-ready","Roblox web connection ready");')
  .replace('await navigator.serviceWorker.ready;','await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error("The Roblox connection worker timed out. Reload the page.")),15000))]);')
  .replace('say(error.message || String(error));','window.NovaRobloxDiagnostics?.fail(error);say(error.message || String(error));')
  .replace('const target = new URL(url);','const target = new URL(url);window.NovaRobloxDiagnostics?.resourceRequested?.(target);')
  .replace('if (gameJoin) {','if (gameJoin) { window.NovaRobloxDiagnostics?.record("join-start","Requesting a Roblox game server");')
  .replace('let data = await new Response(response.body).arrayBuffer();','let data = await new Response(response.body).arrayBuffer();window.NovaRobloxDiagnostics?.resourceResponse(target,response.status);if(gameJoin)window.NovaRobloxDiagnostics?.joinResponse(response.status,data);')
  .replace('console.error("[blox] relay failed:", message.method, message.url, error);','window.NovaRobloxDiagnostics?.fail(error);console.error("[blox] A Roblox resource relay failed.");')
  .replace('placeId: String(game.rootPlaceId),','universeId: game.universeId, placeId: String(game.rootPlaceId),').replace('size=150x150&format=Webp','size=512x512&format=Webp').replace('function showLauncher() {','function showLauncher() { location.replace("/roblox.html"); return;')
  .replace('boot().catch(', 'if (!new URL(import.meta.url).searchParams.has("library")) boot().catch(')
  + `\ndocument.getElementById('loading-cancel')?.addEventListener('click',()=>location.assign('/roblox.html'));\nexport {robloxJson,searchGames,upstream};
export async function connectRobloxSession(){const saved=savedSession(),proxied=await proxySession(),manual=localStorage.getItem(MANUAL_KEY)==='1';for(const value of new Set((manual?[saved,proxied]:[proxied,saved]).filter(Boolean))){if(await trySession(value,value===saved&&manual))return true}return false}
export async function connectRobloxToken(value){if(typeof value!=='string'||value.length<50||value.length>10000)throw Error('Enter a valid Roblox session token.');return trySession(value.trim(),true)}
export async function prepareRobloxSignup(excludeUserId){const previous=await proxySession();return async()=>{const candidate=await proxySession();if(!candidate||candidate===previous)return false;const saved=savedSession(),manual=localStorage.getItem(MANUAL_KEY)==='1';let accepted=false;try{if(!await trySession(candidate,false))return false;const user=await robloxJson(SESSION_CHECK);if(excludeUserId&&String(user.id)===String(excludeUserId))return false;localStorage.removeItem(MANUAL_KEY);accepted=true;return true}finally{if(!accepted&&saved)storeSession(saved,manual)}}}
export async function acceptRobloxLogin(){if(!await sessionAccepted())return false;localStorage.setItem(MANUAL_KEY,'1');return true}\nexport function disconnectRoblox(){forgetSession();localStorage.removeItem(MANUAL_KEY)}\n`;
}
export function prepareRobloxPlayer(source){
 return source.replaceAll('window.close(),window.location.replace("about:blank")','window.location.replace("/roblox.html")');
}
