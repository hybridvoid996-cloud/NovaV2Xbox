// Changes the Nova Hoops owner code.  Usage:  node tools/set-hoops-owner-code.mjs "YOUR NEW CODE"
// Writes the code's hash and the matching public key into Public/src/hoops/trust.mjs. The code itself is never saved.
import crypto from 'node:crypto';import fs from 'node:fs';
const code=String(process.argv[2]||'').trim().toUpperCase();if(code.length<8){console.error('Pick a code of at least 8 characters.');process.exit(1)}
const seed=crypto.pbkdf2Sync(code,'nova-hoops-owner-v1',150000,32,'sha256');
const key=crypto.createPrivateKey({key:Buffer.concat([Buffer.from('302e020100300506032b657004220420','hex'),seed]),format:'der',type:'pkcs8'});
const pub=crypto.createPublicKey(key).export({format:'jwk'}).x,hash=crypto.createHash('sha256').update(code).digest('hex');
const f=new URL('../Public/src/hoops/trust.mjs',import.meta.url);let s=fs.readFileSync(f,'utf8');
s=s.replace(/export const OWNER_PUB='[^']*';/,"export const OWNER_PUB='"+pub+"';").replace(/export const OWNER_HASH='[^']*';/,"export const OWNER_HASH='"+hash+"';");fs.writeFileSync(f,s);
console.log('Owner code changed. Bump trust.mjs?v= in main.mjs, owner.mjs and wallet.mjs so browsers load it, then enter the new code with F8.');
