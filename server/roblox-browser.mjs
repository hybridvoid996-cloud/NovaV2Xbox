// Local evaluation of the browser engine. Keep the prototype and account data
// out of Public/ and production builds until an authenticated join is verified.
import path from 'node:path';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {serveLocalStatic} from './local-static.mjs';
import {prepareRobloxHost,prepareRobloxPlayer} from './roblox-host-shell.mjs';
import {proxyPlayerSource,gameTunnelPrelude} from './roblox-proxy-player.mjs';
import {prepareRobloxServiceWorker} from './roblox-service-worker.mjs';

const checkout=fileURLToPath(new URL('../.codex-research/webblox-built/',import.meta.url));
const isolated={
 'Cross-Origin-Opener-Policy':'same-origin',
 'Cross-Origin-Embedder-Policy':'require-corp',
 'Cross-Origin-Resource-Policy':'same-origin',
 'Referrer-Policy':'strict-origin-when-cross-origin',
 'X-Content-Type-Options':'nosniff',
};
const hostFiles=new Set(['index.html','host.js','host.css','sw.js']);
const enginePath=/^[A-Za-z0-9_@ .()+-]+(?:\/[A-Za-z0-9_@ .()+-]+)*$/;
export function robloxBrowserRoute(raw){
 let relative;try{const pathname=String(raw).split('?')[0];if(!pathname.startsWith('/blox/'))return null;relative=decodeURIComponent(pathname.slice('/blox/'.length))}catch{return null}
 if(!relative)return {kind:'host',file:'index.html'};
 if(hostFiles.has(relative))return {kind:'host',file:relative};
 if(relative==='epoxy.mjs')return {kind:'epoxy',file:'index.mjs'};
 if(relative==='status.json')return {kind:'status'};
 if(!relative.startsWith('engine/'))return null;
 const file=relative.slice(7);
 if(!enginePath.test(file)||file.split('/').some(x=>x==='.'||x==='..'))return null;
 return {kind:'engine',file};
}
export async function browserEngineStatus(engine){
 try{
  const version=JSON.parse(await readFile(path.join(engine,'version.json'),'utf8'));
  if(version.complete!==true)return {ready:false,reason:'The matching engine package is still downloading.'};
  const index=version.assetIndex==='WebClient.fsindex.txt'?'WebClient.fsindex.txt':'WebClient.metadata.json';
  const required=['WebClient.wasm','WebClient.js','WasmPlayer.js',index,'PinnedFlags.json'];
  await Promise.all(required.map(async file=>{if(!(await stat(path.join(engine,file))).isFile())throw Error()}));
  return {ready:true,version:version.clientVersionUpload};
 }catch{return {ready:false,reason:'The browser engine has not been installed completely.'}}
}
export function createRobloxBrowserHandler({base=checkout}={}){
 const host=path.join(base,'webblox'),engine=path.join(base,'vendor/webblox/engine'),epoxy=path.join(base,'node_modules/@mercuryworkshop/epoxy-transport/dist');
 return async function handleRobloxBrowser(req,res){
  Object.entries(isolated).forEach(([name,value])=>res.setHeader(name,value));
  res.setHeader('Cache-Control','no-store');
  if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return}
  const pathname=new URL(req.url,'http://localhost').pathname;
  // The local Home preview can use another port. This endpoint exposes only
  // installation readiness, never account/session data.
  if(pathname==='/blox/status.json'){
   try{const origin=new URL(req.headers.origin);if(['localhost','127.0.0.1','[::1]'].includes(origin.hostname)){res.setHeader('Access-Control-Allow-Origin',origin.origin);res.setHeader('Vary','Origin')}}catch{}
  }
  if(pathname==='/blox'){res.writeHead(308,{Location:'/blox/'+new URL(req.url,'http://localhost').search});res.end();return}
  const route=robloxBrowserRoute(req.url);
  if(!route){res.writeHead(404);res.end('Not found');return}
  if(route.kind==='status'){
   res.setHeader('Content-Type','application/json');
   const status=await browserEngineStatus(engine);res.end(req.method==='HEAD'?undefined:JSON.stringify(status));return;
  }
  const root={host,engine,epoxy}[route.kind];
  if(route.kind==='host'&&route.file==='sw.js'){
   try{const source=prepareRobloxServiceWorker(await readFile(path.join(host,'sw.js'),'utf8'));res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(req.method==='HEAD'?undefined:source)}catch{res.writeHead(503);res.end('Roblox service worker is unavailable.')}
   return;
  }
  if(route.kind==='engine'&&route.file==='WasmPlayer.js'){
   try{const source=proxyPlayerSource(prepareRobloxPlayer(await readFile(path.join(engine,'WasmPlayer.js'),'utf8')));res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(req.method==='HEAD'?undefined:source)}catch{res.writeHead(503);res.end('Roblox player is unavailable.')}
   return;
  }
  if(route.kind==='engine'&&route.file==='WebClient-proxy.js'){
   try{
    const adapter=await readFile(new URL('../Public/src/roblox-game-tunnel.mjs',import.meta.url),'utf8');
    const source=gameTunnelPrelude(adapter)+await readFile(path.join(engine,'WebClient.js'),'utf8');
    res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(req.method==='HEAD'?undefined:source);
   }catch{res.writeHead(503);res.end('Roblox game proxy is unavailable.')}
   return;
  }
  if(route.kind==='host'&&route.file==='host.js'){
   try{const source=prepareRobloxHost(await readFile(path.join(host,'host.js'),'utf8'));res.setHeader('Content-Type','text/javascript; charset=utf-8');res.end(req.method==='HEAD'?undefined:source)}catch{res.writeHead(503);res.end('Roblox launcher integration is unavailable.')}
   return;
  }
  const forwarded=Object.create(req);forwarded.url='/'+route.file;
  await serveLocalStatic(forwarded,res,root);
 };
}
export const handleRobloxBrowser=createRobloxBrowserHandler();
