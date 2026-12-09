const fresh=(at,now)=>Number.isFinite(at)&&now-at>=0&&now-at<90000;
export function onlineRobloxRows(activity={},sessions={},now=Date.now()){
 const ids=new Set([...Object.keys(activity),...Object.keys(sessions)]);
 return [...ids].flatMap(uid=>{const live=Object.values(sessions[uid]||{}).filter(s=>fresh(s.at,now));const active=activity[uid];if(!fresh(active?.at,now)&&!live.length)return [];const playing=live.filter(s=>s.placeId).sort((a,b)=>b.at-a.at)[0],latest=playing||live.sort((a,b)=>b.at-a.at)[0];const p=latest?.roblox||live.find(s=>s.roblox)?.roblox;const profile=Number.isSafeInteger(p?.id)&&p.id>0&&/^[A-Za-z0-9_]{1,30}$/.test(p.name||'')?{id:p.id,name:p.name}:null;return [{uid,at:Math.max(active?.at||0,...live.map(s=>s.at)),roblox:profile,placeId:profile&&/^[1-9]\d{0,18}$/.test(String(playing?.placeId))?String(playing.placeId):null}]}).sort((a,b)=>b.at-a.at).slice(0,50);
}
export async function robloxOnline(db,now){
 const [activity,sessions]=await Promise.all(['novaControl/activity','novaControl/robloxSessions'].map(p=>db.ref(p).get().then(s=>s.val()||{})));
 const players=await Promise.all(onlineRobloxRows(activity,sessions,now).map(async row=>{const account=(await db.ref('novaAccounts/'+row.uid).get()).val();return account?{uid:row.uid,name:String(account.name||'Nova player').slice(0,80),roblox:row.roblox,placeId:row.placeId}:null}));
 return {players:players.filter(Boolean)};
}
