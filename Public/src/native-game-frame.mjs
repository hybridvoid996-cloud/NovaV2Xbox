import {auditedNativeGames} from './game-native-catalog.mjs';
const paths={"1051":"/content/noah-import/games/1051.html","27":"/content/games/27-f.html","426":"/content/games/426-f.html","215":"/content/games/215-f.html","623":"/content/games/623-work.html","889":"/content/noah-import/games/889.html","882":"/content/monkey-mart/index.html","881":"/content/fortnite-browser/fortnite/index.html",...auditedNativeGames,"38":"/content/games/38-f.html","39":"/content/games/39-f.html","40":"/content/games/40-f.html","41":"/content/games/41-f.html","185":"/content/games/185-f.html","190":"/content/games/190-f.html","191":"/content/games/191-f.html","192":"/content/games/192-f.html","204":"/content/games/204-a.html","428":"/content/games/428-f.html","503":"/content/games/503.html","504":"/content/games/504.html","704":"/content/games/704-fix.html","710":"/content/games/710-fix.html","750":"/content/games/750-u.html","813":"/content/games/813-f3.html",'206':'/content/games/206-f.html','505':'/content/games/505.html','506':'/content/games/506-f.html','694':'/content/games/694.html','696':'/content/games/696-f.html'};
const browserPorts={1040:"https://cyberpunk2077.lol/game",1041:"https://playterraria.lol/game/"};
export function nativeGameURL(item,kind,base){
 if(kind==='game'&&item?.id==='schedule-i-demo'){
  const home=new URL(base),url=new URL(item.url,home);
  return url.origin===home.origin&&url.pathname==='/content/schedule-i/index.html'?url.href:null;
 }
 // Nova Hoops runs from Nova itself (it needs a direct connection for 1v1, so it can't go through the proxy)
 if(kind==='game'&&item?.id==='nova-royale')return new URL('/stride/index.html',base).href;
 if(kind==='game'&&item?.id==='nova-hoops'){
  const home=new URL(base),url=new URL(item.url,home);
  return url.origin===home.origin&&url.pathname==='/hoops.html'?url.href:null;
 }
 if(kind==='game'&&item?.id==='nova-battleground'){
  const home=new URL(base),url=new URL(item.url,home);
  return url.origin===home.origin&&url.pathname==='/battleground.html'?url.href:null;
 }
 if(kind==='game'&&item?.id==='local-schedule-i'){
  const home=new URL(base),url=new URL(item.url,home);
  return ['localhost','127.0.0.1','[::1]'].includes(home.hostname)&&url.origin===home.origin&&url.pathname==='/content/local-schedule-i/index.html'?url.href:null;
 }
 if(kind==='game'&&browserPorts[item?.id]===item.url)return item.url;
 if(kind!=='game'||!paths[String(item?.id)])return null;
 if(String(item.id)==='881'){const url=new URL(item.url,base),home=new URL(base);const local=['/content/fortnite-browser/fortnite/index.html','/content/fortnite-runtime/fortnite/index.html','/game-runtime/fortnite18/fortnite/','/game-runtime/fortnite18/fortnite/index.html'];if((url.origin===home.origin&&local.includes(url.pathname))||(url.origin==='https://fortnite.ezgames.lol'&&['/fortnite/','/fortnite/index.html'].includes(url.pathname)))return new URL('/content/fortnite-browser/fortnite/index.html'+url.search,home).href;return null;}
 const url=new URL(item.url,base),home=new URL(base);
 if(url.origin!==home.origin||url.pathname!==paths[String(item.id)])return null;
 return url.href;
}
