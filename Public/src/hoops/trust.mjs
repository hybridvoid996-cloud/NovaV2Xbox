// Checks tokens signed by Nova's server (owner commands, make-effect passes) before the park acts on them.
// The park is peer-to-peer, so anything another player sends could be made up; only a valid signature counts.
// The public key comes from Nova (no sign-in needed) and is remembered in this browser.
//
// Owner test mode (owner test code): this browser makes its own key and signs with it. Only browsers that
// hold that key (this one, so your own tabs) accept owner COMMANDS signed that way; everyone else ignores them.
// Make-effect passes from test mode carry their own public key, so other players still SEE your effects
// (effects are only for show). Set TRUST_TEST_FX to false once Nova's server is live to show only effects Nova signed.
const TRUST_TEST_FX=false;
// Owner key (works without Nova's server): the owner code is turned into a signing key in the owner's browser.
// Only the PUBLIC half is here, so every player can check owner commands and effect passes, but nobody can make
// them without the code. Only a hash of the code is stored (in wallet.mjs). To change the code, run
//   node tools/set-hoops-owner-code.mjs "YOUR NEW CODE"
export const OWNER_PUB='GEjUSmYYuPNRSHWXLJeh4xAh3Je5gSDFzLzGSCdalNo';
export const OWNER_HASH='9855a4a2e9d5666d09acc4f7fdedf79f0c76c5111aa4c2b4ead1752f82e35a2f';
const OWNER_SALT='nova-hoops-owner-v1',OWNER_ITER=150000,PKCS8_HEAD=[0x30,0x2e,0x02,0x01,0x00,0x30,0x05,0x06,0x03,0x2b,0x65,0x70,0x04,0x22,0x04,0x20];
let ownerV=null;const ownerVerifyKey=()=>ownerV||=crypto.subtle.importKey('raw',b64dLate(OWNER_PUB),{name:'Ed25519'},false,['verify']).catch(()=>null);
function b64dLate(s){s=s.replace(/-/g,'+').replace(/_/g,'/');const bin=atob(s+'==='.slice((s.length+3)%4));return Uint8Array.from(bin,c=>c.charCodeAt(0))}
const hex=buf=>[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
// right code → derive and keep this browser's owner signing key; returns true/false
export async function unlockOwner(code){const norm=String(code||'').trim().toUpperCase();if(hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(norm)))!==OWNER_HASH)return false;
 const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(norm),'PBKDF2',false,['deriveBits']);const seed=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(OWNER_SALT),iterations:OWNER_ITER,hash:'SHA-256'},base,256));
 const der=new Uint8Array(48);der.set(PKCS8_HEAD);der.set(seed,16);try{await crypto.subtle.importKey('pkcs8',der,{name:'Ed25519'},false,['sign'])}catch{try{localStorage.setItem('nova_hoops_ownerkey','local')}catch{}return 'local'}
 try{localStorage.setItem('nova_hoops_ownerkey',b64e(der))}catch{}ownerS=null;return true}
export const hasOwnerKey=()=>{try{return !!localStorage.getItem('nova_hoops_ownerkey')}catch{return false}};
export function forgetOwner(){try{localStorage.removeItem('nova_hoops_ownerkey')}catch{}ownerS=null}
let ownerS=null;const ownerSignKey=()=>ownerS||=(async()=>{const s=localStorage.getItem('nova_hoops_ownerkey');if(!s)throw Error('Enter the owner code first.');if(s==='local')throw Error('Update your browser so other players can see your owner commands.');return crypto.subtle.importKey('pkcs8',b64dLate(s),{name:'Ed25519'},false,['sign'])})();
export async function signOwner(payload){const k=await ownerSignKey();const p=b64e(new TextEncoder().encode(JSON.stringify(payload)));return p+'.'+b64e(await crypto.subtle.sign({name:'Ed25519'},k,new TextEncoder().encode(p)))}
let keyP=null,testKey=null,testP=null,keyFail=0;const seen=new Map(),okCache=new Map(),badUntil=new Map();
const b64d=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const bin=atob(s+'==='.slice((s.length+3)%4));return Uint8Array.from(bin,c=>c.charCodeAt(0))};
const b64e=bytes=>{let s='';for(const b of new Uint8Array(bytes))s+=String.fromCharCode(b);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const EC={name:'ECDSA',namedCurve:'P-256'},SIG={name:'ECDSA',hash:'SHA-256'};
async function key(){if(testKey)return testKey;if(Date.now()<keyFail)throw Error('Nova key unavailable');return keyP||=(async()=>{let jwk=null;try{jwk=JSON.parse(localStorage.getItem('nova_hoops_key'))}catch{}
  if(!jwk?.x){let j=null,ok=false;try{const r=await fetch('/api/owner-control?hoopsKey=1',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});ok=r.ok;j=await r.json().catch(()=>null)}catch{}if(!ok||!j?.key?.x){keyP=null;keyFail=Date.now()+60000;throw Error('Nova key unavailable')}jwk=j.key;try{localStorage.setItem('nova_hoops_key',JSON.stringify(jwk))}catch{}}
  return crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:jwk.x,y:jwk.y},EC,false,['verify'])})()}
// this browser's own test key pair (made the first time the owner test code is used)
function testPair(create){if(!testP&&!create){let has=false;try{has=!!JSON.parse(localStorage.getItem('nova_hoops_testkey'))?.pub}catch{}if(!has)return Promise.resolve(null)}return testP||=(async()=>{let j=null;try{j=JSON.parse(localStorage.getItem('nova_hoops_testkey'))}catch{}
  if(!j?.pub){const kp=await crypto.subtle.generateKey(EC,true,['sign','verify']);j={priv:await crypto.subtle.exportKey('jwk',kp.privateKey),pub:await crypto.subtle.exportKey('jwk',kp.publicKey)};try{localStorage.setItem('nova_hoops_testkey',JSON.stringify(j))}catch{}}
  return {jwk:{x:j.pub.x,y:j.pub.y},priv:await crypto.subtle.importKey('jwk',j.priv,EC,false,['sign']),pub:await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:j.pub.x,y:j.pub.y},EC,false,['verify'])}})()}
export async function signTest(payload){const k=await testPair(true);if(payload.k==='fx')payload={...payload,pub:k.jwk};const p=b64e(new TextEncoder().encode(JSON.stringify(payload)));return p+'.'+b64e(await crypto.subtle.sign(SIG,k.priv,new TextEncoder().encode(p)))}
async function check(k,p,s){try{return await crypto.subtle.verify(SIG,k,b64d(s),new TextEncoder().encode(p))}catch{return false}}
// Returns the token's payload when the signature is good and it has not expired, else null.
export async function readToken(tok){if(typeof tok!=='string'||tok.length>16000)return null;const [p,s]=tok.split('.');if(!p||!s)return null;
 let ok=false;try{ok=await check(await key(),p,s)}catch{}
 if(!ok){const t=await testPair(false).catch(()=>null);if(t)ok=await check(t.pub,p,s)}
 if(!ok){const k=await ownerVerifyKey();if(k)try{ok=await crypto.subtle.verify({name:'Ed25519'},k,b64d(s),new TextEncoder().encode(p))}catch{}}
 if(!ok)return null;try{const body=JSON.parse(new TextDecoder().decode(b64d(p)));return body.exp>Date.now()?body:null}catch{return null}}
// owner command: valid once (each carries a unique id)
export async function readCommand(tok){const c=await readToken(tok);if(!c||c.k!=='own'||!c.n||seen.has(c.n))return null;seen.set(c.n,c.exp);for(const [n,e] of seen)if(e<Date.now())seen.delete(n);return c}
// make-effect pass for a park player: which effects they own (cached per token)
// a test-mode pass checked against the key it carries (proves only that it was not changed on the way)
async function readSelf(tok){if(!TRUST_TEST_FX||typeof tok!=='string'||tok.length>16000)return null;const [p,s]=tok.split('.');if(!p||!s)return null;let body=null;try{body=JSON.parse(new TextDecoder().decode(b64d(p)))}catch{return null}
 if(!body?.test||!body.pub?.x||body.exp<=Date.now())return null;try{const k=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:body.pub.x,y:body.pub.y},EC,false,['verify']);return await check(k,p,s)?body:null}catch{return null}}
export async function readPass(tok,peer){if(!tok)return null;let p=okCache.get(tok);if(p===undefined||(p===null&&Date.now()>(badUntil.get(tok)||0))){p=await readToken(tok)||await readSelf(tok);if(p?.k!=='fx')p=null;okCache.set(tok,p);if(p)badUntil.delete(tok);else{badUntil.set(tok,Date.now()+10000);if(badUntil.size>200)badUntil.delete(badUntil.keys().next().value)}if(okCache.size>200)okCache.delete(okCache.keys().next().value)}return p&&p.peer===peer&&p.exp>Date.now()?p:null}
// fetch Nova's key ahead of time so the first effect from another player isn't held up
export function warmKey(){key().catch(()=>{});testPair(false).catch(()=>{});ownerVerifyKey()}
// tests only (?debug): use a local key instead of Nova's
export function setTestKey(k){testKey=k}
