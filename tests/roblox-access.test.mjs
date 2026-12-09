import test from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../api/owner-control.js';
import {canUseRoblox,isRobloxItem} from '../Public/src/roblox-access-policy.mjs';

async function access(action,{role='member',staff={},banned=false,anonymous=false,signedIn=true,payload={},writes=[]}={}){
 const uid='ordinary-roblox-access-test';
 const service=async()=>({auth:{verifyIdToken:async()=>{if(!signedIn)throw Error();return {uid,firebase:{sign_in_provider:anonymous?'anonymous':'password'}}}},
 db:{ref:p=>({set:async value=>writes.push({path:p,value}),push:async()=>{},get:async()=>{const value=p==='novaControl/robloxPolicy/config'?{publicMode:'closed'}:p?.startsWith('novaAccounts/')?{name:'Player'}:p==='novaChatV2/roles/'+uid?role:p==='novaChatV2/staffAccess/'+uid?staff:p==='novaControl/siteBans/'+uid&&banned?{reason:'Suspended'}:null;return {val:()=>value,exists:()=>value!==null}}})}});
 let status,body;await createHandler(service)({method:'POST',headers:{authorization:'Bearer test'},body:{action,...payload}},
 {setHeader(){},end(value){status=this.statusCode;body=JSON.parse(value)}});
 return {status,body};
}
test('Roblox access is limited to staff and the RobloxAccess role',async()=>{
 assert.equal((await access('robloxAccess')).status,403);
 for(const role of ['owner','admin','moderator','RobloxAccess']){const result=await access('robloxAccess',{role});assert.equal(result.status,200);assert.equal(result.body.allowed,true)};
 assert.equal((await access('robloxAccess',{staff:{administrator:true}})).status,200);
 assert.equal((await access('robloxAccess',{staff:{moderator:true}})).status,200);
 assert.equal((await access('robloxAccess',{role:'Buildgghacks'})).status,403);
 assert.equal((await access('ownerStudioAccess')).status,403);
 assert.equal((await access('ownerStudioAccess',{role:'RobloxAccess'})).status,403);
 assert.equal((await access('ownerStudioAccess',{role:'admin'})).status,200);
});
test('owners can grant RobloxAccess without giving staff permissions; recipients cannot grant roles',async()=>{
 const writes=[],payload={uid:'target-member',kind:'role',value:'RobloxAccess'};
 assert.equal((await access('user',{role:'owner',payload,writes})).status,200);
 assert.deepEqual(writes,[{path:'novaChatV2/roles/target-member',value:'RobloxAccess'}]);
 assert.equal((await access('user',{role:'RobloxAccess',payload})).status,403);
});
test('Roblox access still requires a real account and respects suspensions',async()=>{
 assert.equal((await access('robloxAccess',{signedIn:false})).status,401);
 assert.equal((await access('robloxAccess',{anonymous:true})).status,403);
 assert.equal((await access('robloxAccess',{banned:true})).status,403);
 assert.equal((await access('robloxAccess',{role:'RobloxAccess',banned:true})).status,403);
});
test('Roblox aliases are hidden together and cosmetic role names cannot grant access',()=>{
 for(const item of [{id:'roblox'},{id:'owner-roblox'},{id:'app-40'},{name:'Roblox'},{name:'Roblox Launcher'}])assert.equal(isRobloxItem(item),true);
 assert.equal(isRobloxItem({name:'Nova Hoops'}),false);
 assert.equal(canUseRoblox('member',{moderator:'true'}),false);
 assert.equal(canUseRoblox('robloxaccess'),false);
});
