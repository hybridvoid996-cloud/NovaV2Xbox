import {canUseRoblox} from '../Public/src/roblox-access-policy.mjs';
export const ROBLOX_MONTH_PRICE=50000000,ROBLOX_MONTH_MS=30*86400000;
export function robloxDayWindow(date){
 if(!/^20[2-3]\d-\d{2}-\d{2}$/.test(date||'')||new Date(date+'T00:00:00Z').toISOString().slice(0,10)!==date)throw Error('Choose a valid access day.');
 const midnight=day=>{const target=Date.parse(day+'T00:00:00Z');let at=target;for(let i=0;i<3;i++){const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(at).map(p=>[p.type,p.value]));at+=target-Date.UTC(+parts.year,+parts.month-1,+parts.day,+parts.hour,+parts.minute,+parts.second)}return at};
 const next=new Date(Date.parse(date+'T00:00:00Z')+86400000).toISOString().slice(0,10);return {start:midnight(date),end:midnight(next)};
}
export const ROBLOX_OPEN_DAY={start:Date.parse('2026-12-09T00:00:00-05:00'),end:Date.parse('2026-12-10T00:00:00-05:00')};
export function robloxEntitlement({config={},subscription,role,staff={},kickUntil=0,now}){
 const privileged=canUseRoblox(role,staff),free=config.publicMode==='open'||(config.publicMode!=='closed'&&now>=(config.start??ROBLOX_OPEN_DAY.start)&&now<(config.end??ROBLOX_OPEN_DAY.end));
 const paid=Number(subscription?.until)>now;
 const paused=config.paused===true&&role!=='owner';
 return {allowed:!paused&&kickUntil<=now&&(privileged||free||paid),publicOpen:free,publicUntil:config.publicMode==='open'?null:(config.end??ROBLOX_OPEN_DAY.end),publicSince:config.start??ROBLOX_OPEN_DAY.start,paused,kicked:kickUntil>now,subscribedUntil:subscription?.until||0,price:ROBLOX_MONTH_PRICE,days:30};
}
export async function readRobloxEntitlement(db,uid,now=Date.now(),identity={}){
 const paths=['novaControl/robloxPolicy/config','novaControl/robloxSubscriptions/'+uid,'novaControl/robloxKicks/'+uid,'novaChatV2/roles/'+uid,'novaChatV2/staffAccess/'+uid,'novaControl/siteBans/'+uid];
 const [config,subscription,kick,role,staff,ban]=await Promise.all(paths.map(p=>db.ref(p).get().then(s=>s.val())));
 return {...robloxEntitlement({config:config||{},subscription,role:identity.role??role,staff:identity.staff??staff??{},kickUntil:kick?.until,now}),...(ban?{allowed:false}:{}),kickAt:kick?.at||0};
}
export function purchaseRobloxMonth(root,uid,requestId,now){
 if(!/^[a-f0-9-]{36}$/.test(requestId||''))throw Error('A purchase ID is required.');
 const subscription=root.robloxSubscriptions?.[uid];
 if(subscription?.receipts?.[requestId])return subscription;
 const p=root.progress?.[uid];if(!Number.isSafeInteger(p?.coins)||p.coins<ROBLOX_MONTH_PRICE)throw Error('You need 50,000,000 Nova Coins for 30 days of Roblox access.');
 p.coins-=ROBLOX_MONTH_PRICE;root.robloxSubscriptions||={};
 return root.robloxSubscriptions[uid]={until:Math.max(now,subscription?.until||0)+ROBLOX_MONTH_MS,receipts:{...subscription?.receipts,[requestId]:now}};
}
export async function robloxControl({db,uid,role,staff,b,action,now,isProtectedOwner=()=>false}){
 if(action==='robloxAccessStatus')return readRobloxEntitlement(db,uid,now,{role,staff});
 if(action==='robloxSubscribe'){
  if((await db.ref('novaControl/robloxPolicy/config').get()).val()?.paused)throw Error('Roblox is paused. Wait until the owner resumes it before purchasing.');
  if(b.confirm!==true)throw Error('Confirm the 50,000,000 Nova Coin purchase.');
  let failure;const tx=await db.ref('novaControl').transaction(root=>{failure=null;if(!root)return root;try{purchaseRobloxMonth(root,uid,b.requestId,now)}catch(e){failure=e.message}return root});
  if(failure||!tx.committed)throw Error(failure||'Purchase could not complete.');
  return {ok:true,until:tx.snapshot.val().robloxSubscriptions[uid].until,coins:tx.snapshot.val().progress[uid].coins};
 }
 if(action==='robloxSessionBeat'){
  if(!/^[a-f0-9-]{36}$/.test(b.sessionId||''))throw Error('Invalid game session.');
  const access=await readRobloxEntitlement(db,uid,now,{role,staff});if(!access.allowed)return access;
  const identity=b.roblox;let profile=null;
  if(identity&&Number.isSafeInteger(identity.id)&&identity.id>0&&/^[A-Za-z0-9_]{1,30}$/.test(identity.name||'')){profile={id:identity.id,name:identity.name};try{const photo=new URL(identity.photo);if(photo.protocol==='https:'&&/(^|\.)rbxcdn\.com$/i.test(photo.hostname))profile.photo=photo.href}catch{}}
  await db.ref('novaControl/robloxSessions/'+uid).transaction(rows=>{rows||={};for(const [id,s]of Object.entries(rows))if(now-s.at>=90000)delete rows[id];if(!rows[b.sessionId]&&Object.keys(rows).length>=10)return rows;rows[b.sessionId]={at:now,placeId:/^[1-9]\d{0,18}$/.test(String(b.placeId))?String(b.placeId):null,roblox:profile};return rows});return access;
 }
 if(role!=='owner')throw Error('Only owners can manage Roblox access.');
 if(action==='robloxAdminStatus'){
  const [config,sessions]=await Promise.all(['novaControl/robloxPolicy/config','novaControl/robloxSessions'].map(p=>db.ref(p).get().then(s=>s.val())));const activeIds=Object.keys(sessions||{}).filter(id=>Object.values(sessions[id]||{}).some(s=>now-s.at<90000));const accounts=Object.fromEntries(await Promise.all(activeIds.map(async id=>[id,(await db.ref('novaAccounts/'+id).get()).val()])));
  return {config:{publicMode:'scheduled',...ROBLOX_OPEN_DAY,...config},sessions:Object.entries(sessions||{}).flatMap(([id,rows])=>Object.entries(rows||{}).filter(([,s])=>now-s.at<90000).map(([sessionId,s])=>({uid:id,sessionId,name:accounts?.[id]?.name||'Nova player',...s})))};
 }
 if(action==='robloxAdminSave'){
  if(!['open','closed','scheduled'].includes(b.publicMode))throw Error('Choose public access mode.');
  const date=b.date||'2026-12-09',window=robloxDayWindow(date);const config={publicMode:b.publicMode,paused:b.paused===true,date,...window};
  await db.ref('novaControl/robloxPolicy/config').set(config);await db.ref('novaControl/audit').push({action:'robloxAdminSave',actor:uid,at:now,...config});return {ok:true};
 }
 if(action==='robloxAdminKick'){
  if(typeof b.uid!=='string'||!b.uid||/[.#$\[\]/]/.test(b.uid)||isProtectedOwner(b.uid))throw Error('This account is protected or unavailable.');
  if((await db.ref('novaChatV2/roles/'+b.uid).get()).val()==='owner')throw Error('Owner accounts are protected.');
  await db.ref('novaControl/robloxKicks/'+b.uid).set({at:now,until:now+300000});await db.ref('novaControl/audit').push({action:'robloxAdminKick',actor:uid,target:b.uid,at:now});return {ok:true};
 }
 throw Error('Unknown Roblox action.');
}
