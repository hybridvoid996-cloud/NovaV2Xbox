// Nova BattleGround owner commands. Fights travel straight between players' browsers, so anybody could SAY they are the
// owner. Only this server knows who really is, so it checks and then signs. Every player's game checks the signature
// (Public/src/battleground/owner-trust.mjs) and ignores anything without a good one.
//   key   the public key players check with. Safe to hand to anyone
//   pass  proof that this fighter is an owner, for the tag over their head
//   cmd   one signed command: works once, for 20 seconds, only from the fighter it was made for
// The private key is made once and kept in the server-only part of the database.
import {generateKeyPairSync,createPrivateKey,sign,randomUUID} from 'node:crypto';
import {byId} from '../Public/src/battleground/items.mjs';
import {OWNER_CMDS,SKIES,DROPS,GIVE_MAX} from '../Public/src/battleground/owner-cmds.mjs';
import {isProtectedOwner} from './protected-owners.mjs';
const KEY='novaControl/battlegroundKey',PASS_MS=12*3600000,CMD_MS=20000;
const b64=s=>Buffer.from(s).toString('base64url');

const keys=new WeakMap();
async function signingKey(db){
 if(keys.has(db))return keys.get(db);let v=(await db.ref(KEY).get()).val();
 if(!v?.priv||!v?.pub){
  const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),fresh={priv:privateKey.export({type:'pkcs8',format:'pem'}),pub:publicKey.export({format:'jwk'})};
  // two servers at once: keep whichever key was saved first
  const r=await db.ref(KEY).transaction(old=>old?.priv?undefined:fresh);v=r.committed?fresh:(await db.ref(KEY).get()).val();
 }
 const k={priv:createPrivateKey(v.priv),pub:{kty:'EC',crv:'P-256',x:v.pub.x,y:v.pub.y}};keys.set(db,k);return k;
}
async function token(db,body){const p=b64(JSON.stringify(body));return p+'.'+sign('sha256',Buffer.from(p),{key:(await signingKey(db)).priv,dsaEncoding:'ieee-p1363'}).toString('base64url')}

export async function isBattlegroundOwner(db,uid){return isProtectedOwner(uid)||(await db.ref('novaChatV2/roles/'+uid).get()).val()==='owner'}

const fighterId=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{8,140}$/.test(v);
const whole=(v,max)=>{if(!Number.isInteger(v)||v<1||v>max)throw Error('Choose a number from 1 to '+max.toLocaleString('en-US')+'.');return v};
const spot=v=>{const x=Number(v?.x),z=Number(v?.z);if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>4000||Math.abs(z)>4000)throw Error('Bad position.');return {x:+x.toFixed(1),z:+z.toFixed(1)}};
// only what a command needs gets signed, nothing the page sent along
export function ownerArg(cmd,a){
 if(cmd==='coins')return {n:whole(a?.n,GIVE_MAX.coins)};
 if(cmd==='xp')return {n:whole(a?.n,GIVE_MAX.xp)};
 if(cmd==='item'){const id=String(a?.id||'');if(!Object.hasOwn(byId,id)||byId[id].own||byId[id].free)throw Error('That item cannot be given.');return {id}}
 if(cmd==='dance'){const id=String(a?.id||'');if(!Object.hasOwn(byId,id)||byId[id].kind!=='Emote')throw Error('Choose an emote.');return {id}}
 if(cmd==='say'){const text=String(a?.text||'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g,' ').replace(/\s+/g,' ').trim().slice(0,80);if(!text)throw Error('Write a message first.');return {text}}
 if(cmd==='sky'){if(!SKIES.includes(a?.to))throw Error('Choose a sky.');return {to:a.to}}
 if(cmd==='drop'){if(!DROPS.includes(a?.what))throw Error('Choose what to drop.');return {what:a.what,...spot(a)}}
 if(['bring','meteors','storm','fireworks','party'].includes(cmd))return spot(a);
 return null;
}

export async function battlegroundOwner({db,uid,account,b,now}){
 if(b.op==='ownerKey')return {key:(await signingKey(db)).pub};
 if(!await isBattlegroundOwner(db,uid))throw Error('Only Nova owners can do that.');
 // a fighter's id is their account id and a short code for the tab they're playing in
 if(!fighterId(b.from)||!b.from.startsWith(uid)||b.from.length!==uid.length+7)throw Error('Join the server first.');
 if(b.op==='ownerPass')return {token:await token(db,{k:'bgpass',from:b.from,exp:now+PASS_MS})};
 if(b.op!=='ownerCmd')throw Error('Unknown owner action.');
 const cmd=String(b.cmd||'');if(!Object.hasOwn(OWNER_CMDS,cmd))throw Error('Unknown owner command.');
 const to=OWNER_CMDS[cmd]==='world'||b.to==='all'?'all':fighterId(b.to)?b.to:null;if(!to)throw Error('Choose a player.');
 const arg=ownerArg(cmd,b.arg),by=String(account?.name||'The owner').slice(0,24);
 return {arg,by,token:await token(db,{k:'bgcmd',cmd,to,arg,from:b.from,by,exp:now+CMD_MS,n:randomUUID()})};
}
