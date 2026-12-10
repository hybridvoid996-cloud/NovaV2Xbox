import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {readRobloxEntitlement} from './roblox-entitlements.mjs';
export function poolKey(value=process.env.NOVA_ROBLOX_POOL_KEY){const key=Buffer.from(value||'','base64');if(key.length!==32)throw Error('The Nova Roblox account pool is not configured.');return key}
export function parsePoolTokens(text){return [...new Set(text.match(/_\|WARNING:[\x20-\x7e]*?\|_[A-Za-z0-9_.+\/=-]+/g)||[])]}
export function sealPoolToken(token,key){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv),data=Buffer.concat([cipher.update(token,'utf8'),cipher.final()]);return {iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),data:data.toString('base64')}}
export function openPoolToken(value,key){try{const decipher=createDecipheriv('aes-256-gcm',key,Buffer.from(value.iv,'base64'));decipher.setAuthTag(Buffer.from(value.tag,'base64'));return Buffer.concat([decipher.update(Buffer.from(value.data,'base64')),decipher.final()]).toString('utf8')}catch{throw Error('This account could not be unlocked. Ask the Nova owner to check the account pool.')}}
export async function requirePoolPrivacy(db){
 const {rules}=await db.getRulesJSON();const denied=node=>Object.entries(node||{}).every(([k,v])=>['.read','.write'].includes(k)?v===false:!v||typeof v!=='object'||denied(v));
 if(rules?.['.read']!==false||rules?.['.write']!==false||!denied(rules.novaRobloxPool)||Object.entries(rules).some(([k,v])=>k.startsWith('$')&&!denied(v)))throw Error('Private Roblox account storage is unavailable.');
}
export function poolSummary(pool){const accounts=Object.values(pool?.accounts||{});return {available:accounts.filter(a=>!a.assignedTo&&!a.disabled).length,total:accounts.length}}
export function assignPoolAccount(pool,uid,now){
 if(!pool?.enabled)throw Error('The Nova Roblox account pool is currently unavailable.');
 const saved=pool.assignments?.[uid];if(saved){if(pool.accounts?.[saved]?.assignedTo!==uid||pool.accounts[saved].disabled)throw Error('Your assigned account needs attention from the owner.');pool.accounts[saved].leaseId||=randomBytes(16).toString('hex');return saved}
 const id=Object.keys(pool.accounts||{}).find(id=>!pool.accounts[id].assignedTo&&!pool.accounts[id].disabled);if(!id)throw Error('No Nova Roblox accounts are available right now.');
 pool.accounts[id].assignedTo=uid;pool.accounts[id].assignedAt=now;pool.accounts[id].leaseId=randomBytes(16).toString('hex');pool.assignments||={};pool.assignments[uid]=id;pool.summary=poolSummary(pool);return id;
}
export function releasePoolAccount(pool,uid,accountId,leaseId){
 const id=pool?.assignments?.[uid],entry=pool?.accounts?.[id];
 if(!entry||entry.assignedTo!==uid||String(entry.profile?.id)!==String(accountId)||(entry.leaseId||'legacy:'+entry.assignedAt)!==leaseId)return false;
 delete entry.assignedTo;delete entry.assignedAt;delete entry.leaseId;delete pool.assignments[uid];pool.summary=poolSummary(pool);return true;
}
export async function robloxPoolAction({db,uid,action,b,now,key=process.env.NOVA_ROBLOX_POOL_KEY}){
 let secret;try{secret=poolKey(key)}catch{if(action==='robloxPoolStatus')return {ready:false,available:0,assigned:null};throw Error('The Nova Roblox account pool is not configured.')}
 await requirePoolPrivacy(db);const ref=db.ref('novaRobloxPool');
 if(action==='robloxPoolStatus'){
  const [enabled,summary,assignment]=await Promise.all(['enabled','summary','assignments/'+uid].map(p=>ref.child(p).get().then(s=>s.val())));
  const entry=assignment?(await ref.child('accounts/'+assignment).get()).val():null;
  const assigned=entry?.assignedTo===uid&&!entry.disabled;
  return {ready:enabled===true,available:summary?.available||0,assigned:assigned?entry.profile:null,leaseId:assigned?(entry.leaseId||'legacy:'+entry.assignedAt):null};
 }
 if(action==='robloxPoolRelease'){
  if(!Number.isSafeInteger(Number(b.accountId))||Number(b.accountId)<1||typeof b.leaseId!=='string')throw Error('Choose the Nova Roblox account to return.');
  let released=false;const tx=await ref.transaction(pool=>{released=false;if(!pool)return pool;released=releasePoolAccount(pool,uid,b.accountId,b.leaseId);return pool});
  if(!tx.committed)throw Error('The account could not be returned. Please retry.');
  return {returned:released,available:poolSummary(tx.snapshot.val()).available};
 }
 if(action!=='robloxPoolClaim'||b.confirm!==true)throw Error('Choose to claim your Nova Roblox account.');
 const access=await readRobloxEntitlement(db,uid,now);if(!access.allowed)throw Error('Roblox access is closed or paused for your account.');
 let failure;const tx=await ref.transaction(pool=>{failure=null;if(!pool)return pool;try{assignPoolAccount(pool,uid,now)}catch(e){failure=e.message}return pool});
 if(failure||!tx.committed)throw Error(failure||'The account could not be reserved. Please retry.');
 const pool=tx.snapshot.val(),id=pool?.assignments?.[uid],entry=pool?.accounts?.[id];if(!entry||entry.assignedTo!==uid||entry.disabled)throw Error('No account is available. Please retry later.');
 return {profile:entry.profile,leaseId:entry.leaseId,token:openPoolToken(entry.token,secret),available:poolSummary(pool).available};
}
