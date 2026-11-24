import test from 'node:test';import assert from 'node:assert/strict';
import {createRobloxCustomAuth} from '../Public/src/roblox-custom-auth.mjs';
const reply=(status,body,headers=[])=>({status,body:new TextEncoder().encode(JSON.stringify(body)).buffer,headers});
test('custom password sign-in uses Roblox only and handles its CSRF handshake once',async()=>{
 const calls=[];const auth=createRobloxCustomAuth(async request=>{calls.push(request);return calls.length===1?reply(403,{},[['x-csrf-token','test-csrf']]):reply(200,{user:{id:1}})});
 await auth.password('test-user','test-password');assert.equal(calls.length,2);assert.equal(calls[0].url,'https://auth.roblox.com/v2/login');assert.deepEqual(JSON.parse(new TextDecoder().decode(calls[0].body)),{ctype:'Username',cvalue:'test-user',password:'test-password'});assert.ok(calls[1].headers.some(([k,v])=>k==='x-csrf-token'&&v==='test-csrf'));
});
test('verification challenges are preserved and never silently replayed or treated as login success',async()=>{
 let calls=0;const auth=createRobloxCustomAuth(async()=>{calls++;return reply(403,{},[['x-csrf-token','test'],['rblx-challenge-id','challenge']])});await assert.rejects(auth.password('user','test'),e=>e.verificationRequired===true);assert.equal(calls,1);
});
test('email session and code stay in the same Roblox flow and can be cleared',async()=>{
 const calls=[];const auth=createRobloxCustomAuth(async request=>{calls.push({...request,data:JSON.parse(new TextDecoder().decode(request.body))});return reply(200,calls.length===1?{otpSessionToken:'test-session'}:{})});
 await auth.sendEmail('test@example.invalid');await auth.emailCode('123456');assert.equal(calls[1].data.otpSessionToken,'test-session');assert.equal(calls[2].data.ctype,'EmailOtpSessionToken');assert.equal(calls[2].data.cvalue,'test-session');auth.clear();await assert.rejects(auth.emailCode('123456'),/Request an email code first/);
});
