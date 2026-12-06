export const ROBLOX_ACCESS_ROLE='RobloxAccess';
export const ROBLOX_ROLE_COLORS=['#67e8f9','#a78bfa'];
export function canUseRoblox(role,staff={}){return ['owner','admin','moderator',ROBLOX_ACCESS_ROLE].includes(role)||staff.administrator===true||staff.moderator===true;}
export function isRobloxItem(item){return ['roblox','owner-roblox','app-40'].includes(String(item?.id))||/^roblox(?: launcher)?$/i.test(String(item?.name||''));}
