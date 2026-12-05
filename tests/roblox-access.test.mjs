import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../api/owner-control.js';

async function access(action,{role='member',banned=false,anonymous=false,signedIn=true}={}){
 const uid='ordinary-roblox-access-test';
 const service=async()=>({auth:{verifyIdToken:async()=>{if(!signedIn)throw Error();return {uid,firebase:{sign_in_provider:anonymous?'anonymous':'password'}}}},
 db:{ref:p=>({get:async()=>{const value=p==='novaAccounts/'+uid?{name:'Player'}:p==='novaChatV2/roles/'+uid?role:p==='novaControl/siteBans/'+uid&&banned?{reason:'Suspended'}:null;return {val:()=>value,exists:()=>value!==null}}})}});
 let status,body;await createHandler(service)({method:'POST',headers:{authorization:'Bearer test'},body:{action}},
 {setHeader(){},end(value){status=this.statusCode;body=JSON.parse(value)}});
 return {status,body};
}
test('ordinary signed-in Nova members can use Roblox; staff tools remain restricted',async()=>{
 assert.deepEqual(await access('robloxAccess'),{status:200,body:{allowed:true}});
 assert.equal((await access('ownerStudioAccess')).status,403);
 assert.equal((await access('ownerStudioAccess',{role:'admin'})).status,200);
});
test('Roblox access still requires a real account and respects suspensions',async()=>{
 assert.equal((await access('robloxAccess',{signedIn:false})).status,401);
 assert.equal((await access('robloxAccess',{anonymous:true})).status,403);
 assert.equal((await access('robloxAccess',{banned:true})).status,403);
});
