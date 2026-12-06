export function robloxPlace(value){
 const raw=String(value||'').trim();if(/^[1-9]\d{0,18}$/.test(raw))return raw;
 try{const url=new URL(raw);if(url.protocol!=='https:'||!/(^|\.)roblox\.com$/i.test(url.hostname))return null;return /^\/(?:[a-z]{2}\/)?games\/([1-9]\d{0,18})(?:\/|$)/i.exec(url.pathname)?.[1]||null}catch{return null}
}
export function robloxGameURL(place,server){const id=robloxPlace(place);if(!id)throw Error('Enter a valid Roblox place ID or game link.');return '/blox/?placeId='+id+'&gameProxy=1'+(typeof server==='string'&&/^[A-Za-z0-9-]{1,64}$/.test(server)?'&gameInstanceId='+encodeURIComponent(server):'');}
export function robloxInventoryCategory(name){return {Hats:8,Hair:41,Face:42,Neck:43,Shoulders:44,Front:45,Back:46,Waist:47,Gear:19,Shirts:11,Pants:12,'T-shirts':2,Heads:17,Faces:18,Animations:24}[name]||8;}
export function robloxImage(value){try{const u=new URL(value);return u.protocol==='https:'&&/(^|\.)(?:rbxcdn\.com|roblox\.com)$/i.test(u.hostname)?u.href:''}catch{return ''}}
