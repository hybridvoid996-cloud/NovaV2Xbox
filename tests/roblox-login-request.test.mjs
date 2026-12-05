import test from 'node:test';import assert from 'node:assert/strict';
import {robloxLoginHeaders,robloxEmailLoginStatus} from '../Public/src/roblox-login-request.mjs';
test('email-code proxy headers retain Roblox origin without altering CSRF or challenge data',()=>{
 const original=[['Origin','http://localhost:8783'],['Referer','http://localhost:8783/~/sj/p/login'],['Sec-Fetch-Site','same-origin'],['X-CSRF-TOKEN','test-csrf'],['rblx-challenge-id','test-challenge']];
 const prepared=robloxLoginHeaders('https://apis.roblox.com/otp-service/v1/sendCode',original,'http://localhost:8783');
 assert.equal(prepared[0][1],'https://www.roblox.com');assert.equal(prepared[1][1],'https://www.roblox.com/login');assert.equal(prepared[2][1],'same-site');assert.deepEqual(prepared.slice(3),original.slice(3));assert.equal(original[0][1],'http://localhost:8783');
});
test('real Roblox headers and unrelated requests stay unchanged',()=>{
 const headers=[['Origin','https://www.roblox.com'],['Referer','https://www.roblox.com/login']];assert.deepEqual(robloxLoginHeaders('https://auth.roblox.com/v2/login',headers,'https://nova.example'),headers);
 assert.deepEqual(robloxLoginHeaders('https://example.com/otp-service/v1/sendCode',[['Origin','https://nova.example']],'https://nova.example'),[['Origin','https://nova.example']]);
});
test('OTP diagnostics use only status and never expose submitted data',()=>{
 const target='https://apis.roblox.com/otp-service/v1/sendCode';assert.match(robloxEmailLoginStatus(target,{status:429}),/limiting/);assert.match(robloxEmailLoginStatus(target,{status:403}),/verification/);assert.equal(robloxEmailLoginStatus(target,{status:200}),'');assert.equal(robloxEmailLoginStatus('https://example.com/x',{status:400}),null);
});
test('Roblox numeric OTP failures explain expired, incorrect and restricted requests',()=>{
 const target='https://apis.roblox.com/otp-service/v1/validateCode';
 assert.match(robloxEmailLoginStatus(target,{status:400},2),/rejected that code/);
 assert.match(robloxEmailLoginStatus(target,{status:400},3),/expired/);
 assert.match(robloxEmailLoginStatus(target,{status:400},6),/limiting/);
 assert.match(robloxEmailLoginStatus(target,{status:400},8),/does not allow/);
});

 test('verification diagnostics distinguish a challenge from its rejected continuation without exposing metadata',async()=>{const {robloxVerificationStatus}=await import('../Public/src/roblox-login-request.mjs');assert.match(robloxVerificationStatus('https://auth.roblox.com/v2/login',{status:403,headers:[['rblx-challenge-id','secret-metadata']]}),/requires verification/);const status=robloxVerificationStatus('https://apis.roblox.com/challenge/v1/continue',{status:403,headers:[]});assert.match(status,/HTTP 403/);assert.ok(!status.includes('secret-metadata'));assert.equal(robloxVerificationStatus('https://example.com/challenge/v1/continue',{status:403,headers:[]}),null)});
import {robloxVerificationConnectionStatus} from '../Public/src/roblox-login-request.mjs';
test('verification connection diagnostics distinguish network failure and rejection without disclosing challenge data',()=>{
 const target='https://client-api.arkoselabs.com/verify?token=private';
 assert.match(robloxVerificationConnectionStatus(target,{status:403}),/rejected a request \(HTTP 403\)/);
 assert.match(robloxVerificationConnectionStatus(target,null,Error('secret URL token')),/could not reach/);
 assert.match(robloxVerificationConnectionStatus(target,{status:429}),/rate-limiting/);
 assert.match(robloxVerificationConnectionStatus(target,{status:503}),/service error/);
 assert.equal(robloxVerificationConnectionStatus(target,{status:200}),null);
 assert.equal(robloxVerificationConnectionStatus('https://unrelated.example/verify',{status:403}),null);
 assert.doesNotMatch(robloxVerificationConnectionStatus(target,{status:403}),/private|token=|arkoselabs/);
});
