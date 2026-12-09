// Service worker for /blox/. Roblox's web client talks to *.roblox.com and
// *.rbxcdn.com with ordinary fetch/XHR, from the page and from its pthread
// workers. Those hosts may be unreachable from here, so every cross-origin
// request is handed to a page in this scope, which sends it over Wisp
// (host.js) with the Roblox session attached, and the reply comes back here.
// Same-origin requests are left alone: the server already sends the
// cross-origin isolation headers the engine's SharedArrayBuffer needs.

const SCOPE = new URL(self.registration.scope);
const PINNED_FLAGS = new URL("engine/PinnedFlags.json", SCOPE).href;
// WasmPlayer.js loads the engine's flags from here. The engine on disk is one
// pinned version, so it gets the flags fetched alongside it, not whatever
// Roblox's live flags are for a newer engine.
const FLAGS_URL = /^https:\/\/clientsettingscdn\.roblox\.com\/v2\/settings\/application\/WebClientApp(?:\/bucket\/[^?#]*)?(?:[?#]|$)/;
const NULL_BODY = new Set([101, 103, 204, 205, 304]);
const RELAY_TIMEOUT_MS = 120_000;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const target = new URL(request.url);
  if (!/^https?:/.test(target.protocol)) return;
  if (target.origin === self.location.origin) {
    if (request.method === 'GET' && target.pathname.startsWith(SCOPE.pathname + 'engine/')) event.respondWith(novaEngineResource(event));
    return;
  }
  // Nova/Firebase authentication and the game relay must never wait on the
  // Roblox page's HTTP relay, which only starts after authentication finishes.
  if (!['roblox.com', 'rbxcdn.com', 'robloxusercontent.com', 'rbx.com'].some(domain => target.hostname === domain || target.hostname.endsWith('.' + domain))) return;
  event.respondWith(crossOrigin(request, event.clientId));
});

async function crossOrigin(request, clientId) {
  if (request.method === "GET" && FLAGS_URL.test(request.url)) {
    const pinned = await fetch(PINNED_FLAGS, { cache: "no-cache" }).catch(() => null);
    if (pinned?.ok) return reply(200, "", [["content-type", "application/json"]], await pinned.arrayBuffer());
  }
  try {
    const body = request.method === "GET" || request.method === "HEAD" ? null : await request.arrayBuffer();
    const result = await relay(clientId, {
      url: request.url,
      method: request.method,
      headers: [...request.headers],
      body,
    });
    return reply(result.status, result.statusText, result.headers, result.body);
  } catch (error) {
    return reply(502, "Bad Gateway", [["content-type", "application/json"]], JSON.stringify({ error: String(error?.message || error) }));
  }
}

function reply(status, statusText, headers, body) {
  const out = new Headers(headers);
  // The page is cross-origin isolated (COEP require-corp): without this, any
  // no-cors load (an <img>) of a relayed response would be blocked.
  out.set("cross-origin-resource-policy", "cross-origin");
  // The engine fetches with credentials and reads headers such as
  // x-csrf-token, so answer as Roblox would to its own site.
  out.set("access-control-allow-origin", self.location.origin);
  out.set("access-control-allow-credentials", "true");
  const names = [...new Set([...out.keys()])].join(", ");
  if (names) out.set("access-control-expose-headers", names);
  return new Response(NULL_BODY.has(status) ? null : body, { status, statusText, headers: out });
}

// A page of ours in this scope. Requests from the engine's workers carry the
// worker's client id, so fall back to any window.
async function relayPage(clientId) {
  const own = clientId ? await self.clients.get(clientId) : null;
  if (own?.type === "window") return own;
  const pages = await self.clients.matchAll({ type: "window" });
  const page = pages.find((client) => client.frameType === "top-level") ?? pages[0];
  if (!page) throw new Error("no page to relay through");
  return page;
}

async function relay(clientId, message) {
  const page = await relayPage(clientId);
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    const timer = setTimeout(() => {
      channel.port1.close();
      reject(new Error("relay timed out"));
    }, RELAY_TIMEOUT_MS);
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(timer);
      channel.port1.close();
      if (data.ok) resolve(data);
      else reject(new Error(data.error));
    };
    const transfer = message.body ? [channel.port2, message.body] : [channel.port2];
    page.postMessage({ type: "blox-fetch", ...message }, transfer);
  });
}

async function novaEngineResource(event){
 const path=new URL(event.request.url).pathname;
 const file=path.split('/').pop();
 const relative=path.slice((SCOPE.pathname+'engine/').length);
 const assetPath=/^[A-Za-z0-9_@ .()+%/-]{1,220}$/.test(relative)?relative:'';
 const known=['WasmPlayer.js','WebClient-proxy.js','WebClient.js','WebClient.wasm','WebClient.fsindex.txt','PinnedFlags.json','shaders_glsles3_web.pack','shaders_webgpu.pack'];
 const label=known.includes(file)?file:(/\.pack$/.test(file)?'engine pack':/\.(?:ttf|otf)$/.test(file)?'engine font':'engine asset');
 const report=(result,status=0)=>{
  event.waitUntil((async()=>{try{const page=await relayPage(event.clientId);page.postMessage({type:'nova-engine-resource',label,result,status,assetPath})}catch{}})());
 };
 const recover=async()=>{
  const fallback={
   'ExtraContent/models/InExperience/InExperience.rbxm':{file:'InExperience.bin',size:15714082,hash:'2ce41ba662748e2622765f666b862327faa3c4c96cdd330995c37c4f97119bed'},
   'ExtraContent/models/AvatarContextMenu/AvatarContextArrow.rbxm':{file:'AvatarContextArrow.bin',size:5220,hash:'0a69decf50c83fb9caeec3f7e9c26a0c4a5ef3338ca1a275a208df890a27787b'}
  }[relative];if(!fallback)return null;
  try{
   const backup=await fetch(new URL('startup/'+fallback.file,SCOPE).href,{cache:'no-cache',credentials:'same-origin'});
   if(!backup.ok||/text\/html/i.test(backup.headers.get('content-type')||''))return null;
   const bytes=await backup.arrayBuffer();
   if(bytes.byteLength!==fallback.size)return null;
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
   if(hash!==fallback.hash)return null;
   report('recovered',200);
   return new Response(bytes,{status:200,headers:{'content-type':'application/octet-stream','content-length':String(bytes.byteLength),'cross-origin-resource-policy':'same-origin'}});
  }catch{return null}
 };
 try{
  const response=await fetch(event.request);
  const html=/text\/html/i.test(response.headers.get('content-type')||'');
  if(!response.ok||html){const replacement=await recover();if(replacement){response.body?.cancel().catch(()=>{});return replacement}report(html?'unexpected-html':'http-error',response.status);}
  else if(known.includes(file))report('loaded',response.status);
  return response;
 }catch(error){const replacement=await recover();if(replacement)return replacement;report('network-error');throw error}
}

self.addEventListener('message',event=>{
 if(event.data?.type!=='nova-blox-claim'||event.source?.type!=='window')return;
 let client;try{client=new URL(event.source.url)}catch{return}
 if(client.origin!==self.location.origin||!client.pathname.startsWith(SCOPE.pathname))return;
 event.waitUntil(self.clients.claim());
});
