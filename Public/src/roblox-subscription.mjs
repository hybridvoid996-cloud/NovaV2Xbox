import {control} from './control-client.js';
export async function showRobloxSubscription(host){
 const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 const info=await control('robloxAccessStatus');if(info.allowed)return true;
 const card=el('section','');card.style.cssText='max-width:540px;margin:60px auto;padding:28px;background:#111c;border:1px solid #ffffff25;border-radius:20px;color:white;font:15px/1.6 system-ui';
 card.append(el('h1',info.paused?'Roblox is paused':info.kicked?'Session ended by owner':'Roblox access required'));
 card.append(el('p',info.paused?'The owner has temporarily paused Roblox access.':info.kicked?'Please wait five minutes before joining again.':'Roblox is available to staff and members with the RobloxAccess role. Ask the owner to grant you access.'));
 host.replaceChildren(card);return false;
}
