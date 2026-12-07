export function prepareRobloxServiceWorker(source){
 const marker='if (!/^https?:/.test(request.url) || new URL(request.url).origin === self.location.origin) return;';
 if(!source.includes(marker))throw Error('Roblox service worker integration changed.');
 const prepared=source.replace(marker,`const target = new URL(request.url);
  if (!/^https?:/.test(target.protocol) || target.origin === self.location.origin) return;
  // Nova/Firebase authentication and the game relay must never wait on the
  // Roblox page's HTTP relay, which only starts after authentication finishes.
  if (!['roblox.com', 'rbxcdn.com', 'robloxusercontent.com', 'rbx.com'].some(domain => target.hostname === domain || target.hostname.endsWith('.' + domain))) return;`);
 return prepared.includes('nova-blox-claim')?prepared:prepared+robloxWorkerClaimHandler;
}

export const robloxWorkerClaimHandler=`
self.addEventListener('message',event=>{
 if(event.data?.type!=='nova-blox-claim'||event.source?.type!=='window')return;
 let client;try{client=new URL(event.source.url)}catch{return}
 if(client.origin!==self.location.origin||!client.pathname.startsWith(SCOPE.pathname))return;
 event.waitUntil(self.clients.claim());
});
`;
