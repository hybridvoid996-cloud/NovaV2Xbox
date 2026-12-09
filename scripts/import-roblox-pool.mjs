// Run locally with private files. Never logs tokens or writes them to the checkout.
import fs from 'node:fs/promises';
import {services} from '../server/voice-service.js';
import {poolKey,sealPoolToken,poolSummary,requirePoolPrivacy,parsePoolTokens} from '../server/roblox-account-pool.mjs';
const args=process.argv.slice(2),option=name=>args[args.indexOf(name)+1];
for(const name of ['--tokens-file','--credential-file','--key-file'])if(!args.includes(name))throw Error('Provide the private tokens, project credential and encryption key files.');
process.env.FIREBASE_SERVICE_ACCOUNT_JSON=await fs.readFile(option('--credential-file'),'utf8');
const text=await fs.readFile(option('--tokens-file'),'utf8');if(Buffer.byteLength(text)>1048576)throw Error('The import file is too large.');
const tokens=parsePoolTokens(text);if(!tokens.length||tokens.length>250)throw Error('Provide between 1 and 250 complete Roblox session tokens.');
const key=poolKey((await fs.readFile(option('--key-file'),'utf8')).trim()),{db}=await services();await requirePoolPrivacy(db);
const valid=new Map();let rejected=0,checked=0;
for(const token of tokens){
 try{const response=await fetch('https://users.roblox.com/v1/users/authenticated',{headers:{Cookie:'.ROBLOSECURITY='+token},signal:AbortSignal.timeout(15000)});if(!response.ok){rejected++;continue}const user=await response.json();if(!Number.isSafeInteger(user.id)||user.id<1||!/^[A-Za-z0-9_]{1,30}$/.test(user.name||'')){rejected++;continue}valid.set(String(user.id),{profile:{id:user.id,name:user.name,displayName:String(user.displayName||user.name).slice(0,100)},token:sealPoolToken(token,key),addedAt:Date.now()})}catch{rejected++}finally{checked++;if(checked%5===0)console.log(JSON.stringify({checked,validAccounts:valid.size,rejected}));await new Promise(r=>setTimeout(r,250))}
}
console.log(JSON.stringify({tokensFound:tokens.length,validAccounts:valid.size,rejected,apply:args.includes('--apply')}));
if(args.includes('--apply')&&valid.size){
 let added=0;const result=await db.ref('novaRobloxPool').transaction(pool=>{pool||={enabled:true,accounts:{},assignments:{}};pool.accounts||={};added=0;for(const [id,entry]of valid)if(!pool.accounts[id]){pool.accounts[id]=entry;added++}pool.summary=poolSummary(pool);return pool});
 console.log(JSON.stringify({saved:result.committed,added,...poolSummary(result.snapshot.val())}));
}
process.exit(0);
