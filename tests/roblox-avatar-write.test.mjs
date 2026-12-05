import test from 'node:test';
import assert from 'node:assert/strict';
import {createAvatarWriter,wearingAssets} from '../Public/src/roblox-avatar-write.mjs';
const reply=(status,body={},headers=[])=>({status,headers,body:new TextEncoder().encode(JSON.stringify(body)).buffer});
test('wardrobe uses asset objects and preserves accessory metadata through CSRF retry',async()=>{
 const calls=[],meta={order:2,puffiness:0.5,position:{X:0,Y:1,Z:0}};
 const write=createAvatarWriter(async request=>{calls.push(request);return calls.length===1?reply(403,{},[['x-csrf-token','test']]):reply(200,{success:true})});
 await write([11,22],[{id:11,meta},{id:33}]);
 assert.equal(calls[1].url,'https://avatar.roblox.com/v2/avatar/set-wearing-assets');
 assert.equal(calls[1].method,'POST');
 assert.deepEqual(JSON.parse(new TextDecoder().decode(calls[1].body)),{assets:[{id:11,meta},{id:22}]});
 assert.equal(calls[1].headers.at(-1)[1],'test');
 assert.throws(()=>wearingAssets([NaN],[]),/valid asset/);
});
test('wardrobe does not replay verification or misreport transport errors as ownership failures',async()=>{
 let calls=0;
 await assert.rejects(createAvatarWriter(async()=>{calls++;return reply(403,{},[['rblx-challenge-id','challenge'],['x-csrf-token','test']])})([1],[]),/verification/);
 assert.equal(calls,1);
 await assert.rejects(createAvatarWriter(async()=>reply(404))([1],[]),/HTTP 404/);
 await assert.rejects(createAvatarWriter(async()=>reply(401))([1],[]),/session expired/);
 await assert.rejects(createAvatarWriter(async()=>reply(200,{success:false,invalidAssets:[{id:1,name:'Unavailable shirt'}]}))([1],[]),/Unavailable shirt/);
});
