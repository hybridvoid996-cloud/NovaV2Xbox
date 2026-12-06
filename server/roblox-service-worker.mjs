export function prepareRobloxServiceWorker(source){
 const marker='if (!/^https?:/.test(request.url) || new URL(request.url).origin === self.location.origin) return;';
 if(!source.includes(marker))throw Error('Roblox service worker integration changed.');
 return source.replace(marker,`const target = new URL(request.url);
  if (!/^https?:/.test(target.protocol) || target.origin === self.location.origin) return;
  // Nova/Firebase authentication and the game relay must never wait on the
  // Roblox page's HTTP relay, which only starts after authentication finishes.
  if (!['roblox.com', 'rbxcdn.com', 'robloxusercontent.com', 'rbx.com'].some(domain => target.hostname === domain || target.hostname.endsWith('.' + domain))) return;`);
}
