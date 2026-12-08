import test from 'node:test';import assert from 'node:assert/strict';
import {createHandler} from '../api/owner-control.js';
import {setup} from './helpers/account-support-fixture.mjs';
test('an eight-answer live poll is visible to separate member accounts and accepts a vote',async()=>{
 const s=setup();s.set('novaAccounts/two',{name:'Second Player'});s.set('novaChatV2/roles/two','member');const handler=createHandler(async()=>({db:s.db,auth:s.auth}));
 const call=async(uid,body)=>{let status=200,data;await handler({method:'POST',headers:{authorization:'Bearer '+uid},body},{set statusCode(n){status=n},get statusCode(){return status},setHeader(){},end(value){data=JSON.parse(value)}});assert.equal(status,200,data?.error);return data};
 await call('owner',{action:'livePublish',kind:'poll',text:'Choose a feature',options:Array.from({length:8},(_,i)=>'Choice '+i),seconds:120});const a=await call('one',{action:'liveFeed'}),b=await call('two',{action:'liveFeed'});assert.equal(a.live.id,b.live.id);assert.equal(a.live.options.length,8);assert.equal(a.live.text,'Choose a feature');await call('two',{action:'liveVote',id:a.live.id,choice:7});assert.equal((await call('one',{action:'liveFeed'})).live.counts[7],1);
});
