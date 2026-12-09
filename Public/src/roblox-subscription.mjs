import {control} from './control-client.js';
export async function showRobloxSubscription(host){
 const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
 const info=await control('robloxAccessStatus');if(info.allowed)return true;
 const card=el('section','');card.style.cssText='max-width:540px;margin:60px auto;padding:28px;background:#111c;border:1px solid #ffffff25;border-radius:20px;color:white;font:15px/1.6 system-ui';
 card.append(el('h1',info.paused?'Roblox is paused':info.kicked?'Session ended by owner':'Keep playing Roblox on Nova'));
 card.append(el('p',info.paused?'The owner has temporarily paused Roblox access.':info.kicked?'Please wait five minutes before joining again.':'Public access has ended. Get 30 days of Roblox access for 50,000,000 Nova Coins. No real money. Your current Nova account and Roblox data stay unchanged. This does not renew automatically.'));
 if(!info.paused&&!info.kicked){const button=el('button','Buy 30 days · 50M Nova Coins'),status=el('p','');button.type='button';button.style.cssText='padding:12px 18px;border:0;border-radius:12px;background:white;color:#111;font:inherit;cursor:pointer';const requestId=crypto.randomUUID();button.onclick=async()=>{if(!confirm('Spend 50,000,000 Nova Coins for 30 days of Roblox access? No real money and no automatic renewal.'))return;button.disabled=true;try{await control('robloxSubscribe',{requestId,confirm:true});location.reload()}catch(e){status.textContent=e.message;button.disabled=false}};card.append(button,status)}
 host.replaceChildren(card);return false;
}
