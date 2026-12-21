// Nova Hoops win rewards. A win pays Nova Coins by game size, with a bonus that grows the more you win
// (+2% per rewarded win, up to double). Games run in players' browsers, so the server cannot see the
// result itself; it limits abuse instead: one reward per 75 s, 12 rewarded wins per UTC day, and every
// request id is only paid once.
//
// The park itself is peer-to-peer, so anything other players must trust (an owner command, or proof that
// someone really bought a make effect) is signed here with an ECDSA P-256 key. The private key is created
// once and kept in the server-only database; players verify with the public key (see hoopsPublicKey).
import {HOOPS_WIN_BASES,HOOPS_BOT_WIN_COINS} from '../Public/src/earn-coins-config.mjs';
import {generateKeyPairSync,createPrivateKey,sign as edSign,randomUUID,randomInt} from 'node:crypto';
import {HOOPS_TIERS,HOOPS_PACK2,HOOPS_DANCES,HOOPS_CRATES,HOOPS_SECRETS,HOOPS_FINISHERS,HOOPS_XMAS_FX,HOOPS_COSMETICS,HOOPS_BUNDLES} from './hoops-catalog.mjs';
const PAY=HOOPS_WIN_BASES;
const GAP_MS=75000,DAILY=12,CAP=1000000000;
// jerseys and make effects sold in the Nova Hoops shop (prices live here so the page can't change them)
export const HOOPS_JERSEYS={pinstripe:15000,city:25000,retro:35000,camo:40000,neon:50000,flames:60000,galaxy:75000,gold:100000};
export const HOOPS_EFFECTS={sparks:10000,hearts:15000,confetti:20000,fire:35000,neonrings:40000,rainbow:45000,ice:50000,money:60000,shockwave:75000,sakura:85000,aurora:90000,disco:95000,portal:100000,blackhole:120000,meteors:150000,tornado:160000,galaxysky:180000,thunder:200000,volcano:220000,quake:300000,supernova:400000,energyclash:450000,
 // effect pack + auras (Public/src/hoops/fx-pack.mjs)
 glitter:11000,mintfizz:12000,snowpuff:13000,candyswirl:14000,clovers:16000,bluebirds:17000,rosepetals:18000,popcorn:19000,neonspark:21000,dusttrail:23000,plasmajet:28000,aquageyser:30000,emberspiral:33000,toxicsplash:36000,crystalrain:38000,starorbit:42000,ripples:44000,prismburst:47000,thunderclap:52000,neonhalo:55000,cottoncandy:58000,oceanwave:64000,dragonbreath:78000,frostnova:82000,voidrift:88000,solarflare:92000,nebula:98000,spiritwisps:104000,crimsonmoon:112000,sandstorm:118000,quantumhelix:126000,pixelstorm:134000,emeraldstorm:142000,holorings:148000,celestial:165000,infernorings:175000,northstorm:185000,phantoms:198000,crystalhall:210000,starfall:225000,tidalsurge:238000,plasmacyclone:252000,goldenhour:268000,cosmicbloom:285000,bigbang:330000,heavensgate:360000,abyss:390000,hypernova:430000,prismcollapse:470000,dragonstorm:520000,kraken:540000,timestop:565000,planetfall:590000,rifteye:615000,thousandcuts:640000,crystalspire:670000,spiritkoi:700000,dunk_neon:45000,dunk_hammer:80000,dunk_lava:95000,dunk_rainbow:110000,dunk_pixel:125000,dunk_gravity:160000,dunk_void:190000,dunk_phoenix:240000,dunk_star:280000,dunk_titan:450000,aura_flame:40000,aura_frost:45000,aura_toxic:50000,aura_hearts:55000,aura_electric:85000,aura_shadow:90000,aura_galaxy:110000,aura_sakura:95000,aura_diamond:160000,aura_angel:200000,aura_demon:220000,aura_rainbow:260000,aura_god:500000,
 bubbles:12000,fireflies:30000,blizzard:105000,coderain:110000,firebird:240000,eclipse:260000,dunk_ice:60000,dunk_shock:140000,dunk_galaxy:220000,dunk_split:400000,twinorbs:500000,
 dunk_rattle:15000,dunk_fire:50000,dunk_lightning:70000,dunk_glass:120000,dunk_crater:180000,dunk_poster:300000};
const ITEMS={...HOOPS_JERSEYS,...HOOPS_EFFECTS,...HOOPS_PACK2,...HOOPS_DANCES,...HOOPS_SECRETS,...HOOPS_FINISHERS,...HOOPS_XMAS_FX,...HOOPS_COSMETICS};
// effects other players check a pass for before showing them
const isFx=i=>!!(HOOPS_EFFECTS[i]||HOOPS_PACK2[i]||HOOPS_SECRETS[i]||HOOPS_FINISHERS[i]||HOOPS_XMAS_FX[i]);
// crate roll: pick a tier by the crate's odds (only tiers that still have something left), then an item in it
// Secret effects only count as tier 'Secret' in a crate that has Secret odds (the Secret Crate)
const tierIn=(crate,i)=>HOOPS_TIERS[i]||((crate.odds.Secret||0)>0&&HOOPS_SECRETS[i]&&i.startsWith('secret_')?'Secret':null);
function rollCrate(crate,skip){const pool=Object.keys(ITEMS).filter(i=>tierIn(crate,i)&&(crate.pool==='all'||crate.pool==='vault'||i.includes(crate.pool))&&!skip(i));if(!pool.length)return null;
 const byTier={};for(const i of pool)(byTier[tierIn(crate,i)]||=[]).push(i);const tiers=Object.keys(byTier).filter(t=>(crate.odds[t]||0)>0);const list=tiers.length?tiers:Object.keys(byTier).filter(t=>t in crate.odds);if(!list.length)return null;
 const total=list.reduce((a,t)=>a+(crate.odds[t]||1),0);let r=randomInt(0,1e9)/1e9*total,tier=list[list.length-1];for(const t of list){r-=crate.odds[t]||1;if(r<=0){tier=t;break}}
 const items=byTier[tier];return {item:items[randomInt(0,items.length)],tier}}
// owner-only effects: never sold, owners just have them
export const OWNER_ONLY=['owner_bells','owner_skeleton','owner_che','owner_gyno','owner_rackstar'];
export const hoopsPay=(mode,wins,bots=false)=>bots?HOOPS_BOT_WIN_COINS:Math.floor((PAY[mode]||0)*(1+Math.min(1,(wins||0)*.02)));
// owner commands players accept from a signed token
export const OWNER_CMDS=['kick','launch','freeze','tiny','giant','strike','storm','launchall','bighead','dance','bring','fireworks','weather','announce','bellsmash','bomb','slam','dragonshot','ownfx'];
const WEATHER=['sunset','day','rain','night'];
const PASS_MS=6*3600000,CMD_MS=30000;

const KEY_PATH='novaControl/hoopsKey';
let keyCache=null;
async function signingKey(db){if(keyCache)return keyCache;let v=(await db.ref(KEY_PATH).get()).val();
 if(!v?.priv||!v?.pub){const {privateKey,publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'});const fresh={priv:privateKey.export({type:'pkcs8',format:'pem'}),pub:publicKey.export({format:'jwk'})};
  // two servers racing: keep whichever key was saved first
  const r=await db.ref(KEY_PATH).transaction(cur=>cur?.priv?undefined:fresh);v=r.committed?fresh:(await db.ref(KEY_PATH).get()).val()}
 keyCache={priv:createPrivateKey(v.priv),pub:{kty:v.pub.kty,crv:v.pub.crv,x:v.pub.x,y:v.pub.y}};return keyCache}
// The public key players use to check signed tokens. Safe to hand to anyone.
export async function hoopsPublicKey(db){return (await signingKey(db)).pub}
const b64=s=>Buffer.from(s).toString('base64url');
async function token(db,payload){const k=await signingKey(db),p=b64(JSON.stringify(payload));return p+'.'+edSign('sha256',Buffer.from(p),{key:k.priv,dsaEncoding:'ieee-p1363'}).toString('base64url')}
const peerId=s=>typeof s==='string'&&/^[a-z0-9]{4,40}$/i.test(s);
async function displayName(db,uid){const a=(await db.ref('novaAccounts/'+uid).get()).val()||{};return String(a.username||a.name||'the owner').slice(0,24)}

// ---- trading: two players in the park swap make effects (effects, dunks, auras, finishers, secrets) ----
// An offer goes into the other player's inbox (found from their park id, which their status call registers). When
// they accept, the sender's items are taken first (escrow), then the receiver's side is swapped in one transaction,
// then the sender gets theirs; if the receiver's side fails the sender's items go back.
const TRADE_MS=120000,TRADE_MAX=8;
const tradable=i=>isFx(i)&&!OWNER_ONLY.includes(i);
const tradeList=a=>[...new Set((Array.isArray(a)?a:[]).map(String))].filter(tradable).slice(0,TRADE_MAX);
const progressRef=(db,u)=>db.ref('novaControl/progress/'+u);
// one atomic change to a player's owned items; check(owned) throws to refuse
async function moveItems(db,u,initial,{take=[],add=[],now,check}){let failure=null;
 const r=await progressRef(db,u).transaction(p=>{failure=null;if(p===null)return null;try{p=p||initial();const h=p.hoops||={};h.owned||={};check?.(h.owned);for(const i of take)delete h.owned[i];for(const i of add)h.owned[i]=now;return p}catch(e){failure=e;return}});
 if(failure)throw failure;if(!r.committed)throw Error('Your items are busy. Please retry.');return r.snapshot.val()}
const nameOf=i=>i.replace(/^(dunk_|aura_|cel_|secret_|war_|xmas_d_|xmas_|x_|ani_|beast_)/,'').replace(/_/g,' ');
async function hoopsTrade({db,uid,b,now,initial,owner}){const box=u=>db.ref('novaControl/hoopsTrades/'+u);
 if(b.op==='tradeOffer'){if(!peerId(b.to))throw Error('Choose a player.');const rec=(await db.ref('novaControl/hoopsPeers/'+b.to).get()).val();
  if(!rec?.uid||now-(rec.at||0)>PASS_MS)throw Error('That player is not signed in to Nova.');if(rec.uid===uid)throw Error('You cannot trade with yourself.');
  const give=tradeList(b.give),get=tradeList(b.get);if(!give.length&&!get.length)throw Error('Pick something to trade.');
  if(give.some(i=>get.includes(i)))throw Error('The same item is on both sides.');
  if(owner&&get.length)throw Error('Owner accounts already have everything: you can only give.');
  if(!owner){const mine=(await progressRef(db,uid).child('hoops/owned').get()).val()||{};const miss=give.find(i=>!mine[i]);if(miss)throw Error('You do not own '+nameOf(miss)+'.');const dup=get.find(i=>mine[i]);if(dup)throw Error('You already own '+nameOf(dup)+'.')}
  const theirs=(await progressRef(db,rec.uid).child('hoops/owned').get()).val()||{};const miss=get.find(i=>!theirs[i]);if(miss)throw Error('They do not own '+nameOf(miss)+'.');const dup=give.find(i=>theirs[i]);if(dup)throw Error('They already own '+nameOf(dup)+'.');
  const open=Object.entries((await box(rec.uid).get()).val()||{});for(const [k,t] of open)if(now-(t.at||0)>TRADE_MS||t.from===uid)await box(rec.uid).child(k).remove();
  if(open.filter(([,t])=>now-(t.at||0)<=TRADE_MS&&t.from!==uid).length>=5)throw Error('That player has too many trade offers right now.');
  const id=randomUUID();await box(rec.uid).child(id).set({from:uid,fromPeer:peerId(b.peer)?b.peer:null,fromName:await displayName(db,uid),fromOwner:!!owner,give,get,at:now});
  return {id,to:b.to,expires:now+TRADE_MS}}
 if(b.op==='tradeList'){const all=(await box(uid).get()).val()||{},out=[];for(const [id,t] of Object.entries(all)){if(now-(t.at||0)>TRADE_MS){await box(uid).child(id).remove();continue}out.push({id,fromName:t.fromName,fromPeer:t.fromPeer,give:t.give||[],get:t.get||[],expires:(t.at||0)+TRADE_MS})}return {offers:out}}
 if(b.op==='tradeDecline'){const id=String(b.id||'');if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Unknown trade.');await box(uid).child(id).remove();return {ok:true}}
 if(b.op!=='tradeAccept')throw Error('Unknown Nova Hoops request.');
 const id=String(b.id||'');if(!/^[a-f0-9-]{36}$/.test(id))throw Error('Unknown trade.');
 // claim the offer (only one accept can win), then move the items
 let t=null;const c=await box(uid).child(id).transaction(cur=>{t=null;if(cur===null)return null;t=cur;return null});if(!c.committed||!t)throw Error('That trade offer is gone.');
 if(now-(t.at||0)>TRADE_MS)throw Error('That trade offer expired.');
 const give=tradeList(t.give),get=tradeList(t.get);
 if(!t.fromOwner)await moveItems(db,t.from,initial,{take:give,now,check:o=>{const m=give.find(i=>!o[i]);if(m)throw Error('They no longer own '+nameOf(m)+'.');const d=get.find(i=>o[i]);if(d)throw Error('They already own '+nameOf(d)+' now.')}});
 let mine;try{mine=owner?(await progressRef(db,uid).get()).val():await moveItems(db,uid,initial,{take:get,add:give,now,check:o=>{const m=get.find(i=>!o[i]);if(m)throw Error('You no longer own '+nameOf(m)+'.');const d=give.find(i=>o[i]);if(d)throw Error('You already own '+nameOf(d)+'.')}})}
 catch(e){if(!t.fromOwner)await moveItems(db,t.from,initial,{add:give,now}).catch(()=>{});throw e}
 if(!t.fromOwner)await moveItems(db,t.from,initial,{add:get,now});
 return {ok:true,traded:{gave:get,got:give,with:t.fromName,withPeer:t.fromPeer},coins:mine?.coins??0,owned:owner?[...Object.keys(ITEMS),...OWNER_ONLY]:Object.keys(mine?.hoops?.owned||{})}}

export async function hoopsReward({db,uid,b,now,initial,owner=false}){
 if(typeof b.op==='string'&&b.op.startsWith('trade'))return hoopsTrade({db,uid,b,now,initial,owner});
 if(b.op==='status'){const p=(await db.ref('novaControl/progress/'+uid).get()).val()||{};const h=p.hoops||{};const day=new Date(now).toISOString().slice(0,10);
  // owners get everything in the shop
  const owned=owner?[...Object.keys(ITEMS),...OWNER_ONLY]:Object.keys(h.owned||{});
  const out={coins:p.coins||0,owned,owner:!!owner,wins:h.wins||0,today:h.day===day?h.today||0:0,daily:DAILY,next:Object.fromEntries(Object.keys(PAY).map(m=>[m,hoopsPay(m,h.wins)]))};
  // a pass other players check before showing my make effect (tied to my park id so it can't be reused)
  // and the park id lets other players send me trade offers
  if(peerId(b.peer))await db.ref('novaControl/hoopsPeers/'+b.peer).transaction(cur=>cur&&cur.uid!==uid&&now-(cur.at||0)<PASS_MS?undefined:{uid,at:now}).catch(()=>{});
  if(peerId(b.peer))out.pass=await token(db,{k:'fx',peer:b.peer,fx:owned.filter(i=>isFx(i)||OWNER_ONLY.includes(i)),owner:!!owner,exp:now+PASS_MS});
  return out}
 if(b.op==='buy'){const item=String(b.item||''),price=ITEMS[item];if(!price)throw Error('That item is not in the shop.');if(owner)return {coins:((await db.ref('novaControl/progress/'+uid+'/coins').get()).val())||0,owned:Object.keys(ITEMS),bought:item};let failure=null;
  const r=await db.ref('novaControl/progress/'+uid).transaction(p=>{failure=null;if(p===null)return null;try{p=p||initial();const h=p.hoops||={};h.owned||={};if(h.owned[item])throw Error('You already own that.');
    if(!Number.isSafeInteger(p.coins)||p.coins<price)throw Error('You need '+price.toLocaleString()+' Nova Coins.');p.coins-=price;h.owned[item]=now;return p}catch(e){failure=e;return}});
  if(failure)throw failure;if(!r.committed)throw Error('Your balance is busy. Please retry.');const v=r.snapshot.val();return {coins:v?.coins??0,owned:Object.keys(v?.hoops?.owned||{}),bought:item}}
 // bundles: every piece you don't own yet, for the bundle's share of the price
 if(b.op==='bundle'){const bun=HOOPS_BUNDLES.find(x=>x.id===String(b.bundle||''));if(!bun)throw Error('That bundle is not in the shop.');
  if(owner)return {coins:((await db.ref('novaControl/progress/'+uid+'/coins').get()).val())||0,owned:Object.keys(ITEMS),bought:bun.items};
  const full=bun.items.reduce((s,i)=>s+(ITEMS[i]||0),0);let failure=null,paid=0;
  const r=await db.ref('novaControl/progress/'+uid).transaction(p=>{failure=null;if(p===null)return null;try{p=p||initial();const h=p.hoops||={};h.owned||={};
    const miss=bun.items.filter(i=>!h.owned[i]);if(!miss.length)throw Error('You already own everything in this bundle.');
    const price=Math.round(bun.price*miss.reduce((s,i)=>s+(ITEMS[i]||0),0)/full/100)*100;
    if(!Number.isSafeInteger(p.coins)||p.coins<price)throw Error('You need '+price.toLocaleString()+' Nova Coins.');p.coins-=price;paid=price;for(const i of miss)h.owned[i]=now;return p}catch(e){failure=e;return}});
  if(failure)throw failure;if(!r.committed)throw Error('Your balance is busy. Please retry.');const v=r.snapshot.val();return {coins:v?.coins??0,owned:Object.keys(v?.hoops?.owned||{}),bought:bun.items,paid}}
 // crates: pay the crate price, get a random item you don't own yet (owners own everything, so theirs is just for show)
 if(b.op==='crate'){const crate=HOOPS_CRATES.find(c=>c.id===String(b.crate||''));if(!crate)throw Error('That crate is not in the shop.');
  if(owner){const won=rollCrate(crate,()=>false);return {coins:((await db.ref('novaControl/progress/'+uid+'/coins').get()).val())||0,owned:Object.keys(ITEMS),won:won?.item,tier:won?.tier}}
  let failure=null,won=null;
  const r=await db.ref('novaControl/progress/'+uid).transaction(p=>{failure=null;won=null;if(p===null)return null;try{p=p||initial();const h=p.hoops||={};h.owned||={};
    won=rollCrate(crate,i=>!!h.owned[i]);if(!won)throw Error('You already own everything in this crate.');
    if(!Number.isSafeInteger(p.coins)||p.coins<crate.price)throw Error('You need '+crate.price.toLocaleString()+' Nova Coins.');p.coins-=crate.price;h.owned[won.item]=now;return p}catch(e){failure=e;return}});
  if(failure)throw failure;if(!r.committed)throw Error('Your balance is busy. Please retry.');const v=r.snapshot.val();const owned=Object.keys(v?.hoops?.owned||{});
  // the roll that committed is the one stored: read it back from what is now owned
  const got=won&&owned.includes(won.item)?won:null;return {coins:v?.coins??0,owned,won:got?.item,tier:got?.tier}}
 if(b.op==='owner'){if(!owner)throw Error('Only Nova owners can do that.');
  const cmd=String(b.cmd||'');if(!OWNER_CMDS.includes(cmd))throw Error('Unknown owner command.');
  const target=b.target==='all'?'all':peerId(b.target)?b.target:null;if(!target)throw Error('Choose a player.');
  let arg=null;
  if(cmd==='weather'){arg=String(b.arg||'');if(!WEATHER.includes(arg))throw Error('Choose a weather.')}
  if(cmd==='announce'){arg=String(b.arg||'').replace(/\s+/g,' ').trim().slice(0,80);if(!arg)throw Error('Write a message.')}
  if(cmd==='slam'){const x=Number(b.arg?.x),z=Number(b.arg?.z);if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>200||Math.abs(z)>200)throw Error('Bad position.');arg={x:+x.toFixed(2),z:+z.toFixed(2)}}
  if(cmd==='ownfx'){const x=Number(b.arg?.x),z=Number(b.arg?.z),k=String(b.arg?.k||'');if(!['meteor','blackhole'].includes(k))throw Error('Unknown effect.');if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>200||Math.abs(z)>200)throw Error('Bad position.');arg={k,x:+x.toFixed(2),z:+z.toFixed(2)}}
  if(cmd==='dragonshot'){const a=b.arg||{},n=k=>{const x=Number(a[k]);if(!Number.isFinite(x)||Math.abs(x)>250)throw Error('Bad position.');return +x.toFixed(2)};arg={fx:n('fx'),fy:n('fy'),fz:n('fz'),tx:n('tx'),ty:n('ty'),tz:n('tz'),sk:['storm','inferno','jade','void'].includes(a.sk)?a.sk:'storm'}}
  if(cmd==='bomb'&&b.arg!=null){const x=Number(b.arg?.x),z=Number(b.arg?.z);if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>200||Math.abs(z)>200)throw Error('Bad position.');arg={x:+x.toFixed(2),z:+z.toFixed(2)}}
  if(cmd==='bring'){const x=Number(b.arg?.x),z=Number(b.arg?.z);if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>200||Math.abs(z)>200)throw Error('Bad position.');arg={x:+x.toFixed(2),z:+z.toFixed(2)}}
  return {token:await token(db,{k:'own',cmd,target,arg,by:await displayName(db,uid),exp:now+CMD_MS,n:randomUUID()})}}
 if(b.op!=='win')throw Error('Unknown Nova Hoops request.');
 const mode=String(b.mode||'');if(!PAY[mode])throw Error('Unknown game size.');
 const id=String(b.requestId||'');if(!/^[a-z0-9-]{8,64}$/i.test(id))throw Error('Missing request id.');
 let failure=null,out=null;const day=new Date(now).toISOString().slice(0,10);
 const r=await db.ref('novaControl/progress/'+uid).transaction(p=>{failure=null;out=null;if(p===null)return null;try{p=p||initial();const h=p.hoops||={};h.paid||={};
   if(h.paid[id]){out={...h.paid[id],repeat:true};return p}
   if(now-(h.last||0)<GAP_MS)throw Error('Rewards are limited to one win every 75 seconds.');
   if(h.day!==day){h.day=day;h.today=0}if(h.today>=DAILY)throw Error('You reached today\'s '+DAILY+' rewarded wins. Come back tomorrow.');
   const pay=hoopsPay(mode,h.wins,b.bots===true);p.coins=Math.min(CAP,(p.coins||0)+pay);h.wins=(h.wins||0)+1;h.today++;h.last=now;
   // keep only the latest paid ids
   const keys=Object.keys(h.paid);if(keys.length>40)for(const k of keys.slice(0,keys.length-40))delete h.paid[k];
   h.paid[id]={mode,pay,at:now};out={mode,pay,wins:h.wins,today:h.today};return p}catch(e){failure=e;return}});
 if(failure)throw failure;if(!r.committed)throw Error('Your balance is busy. Please retry.');
 return {coins:r.snapshot.val()?.coins??0,...out,daily:DAILY,next:hoopsPay(mode,out.wins,b.bots===true)}}
