export function proxyPlayerSource(source){
 const marker='var Me=`${H}/WebClient.js`';
 if(!source.includes(marker))throw Error('The Roblox engine player changed; game proxy was not injected.');
 return source.replace(marker,'var Me=`${H}/${new URLSearchParams(globalThis.location.search).get("gameProxy")==="1"?"WebClient-proxy.js":"WebClient.js"}`');
}
export function gameTunnelPrelude(source){
 if(!source.includes('export function createRelayedWebTransport')||!source.includes('export async function gameTunnelCredentials'))
  throw Error('Game tunnel adapter is incompatible.');
 const classic=source.replace(/^export (async )?function /gm,(_,asyncPrefix='')=>asyncPrefix+'function ');
 return '(()=>{\n'+classic+'\nglobalThis.WebTransport=createRelayedWebTransport({relayURL:"wss://nova-relay.gafch90b3s1qp.us-east-2.cs.amazonlightsail.com/api/roblox-game",authorize:gameTunnelCredentials});\n})();\n';
}
