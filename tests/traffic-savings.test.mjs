import test from 'node:test';import assert from 'node:assert/strict';
import {presenceHeartbeat} from '../Public/src/presence-heartbeat.mjs';
import {createProxyReconnect} from '../Public/src/proxy-reconnect.mjs';
import {createPublicSearchCache} from '../server/public-search-cache.mjs';
import {musicSearchRelay} from '../server/music-search-relay.mjs';
test('unchanged presence sends only a heartbeat while activity and seek changes publish fully',()=>{
 const p={online:true,updatedAt:1000,activity:'Playing',recentGames:[{id:'one',art:'large'}],music:{name:'Song',position:10,updatedAt:1000}};
 assert.deepEqual(presenceHeartbeat(p,{...p,updatedAt:31000,music:{...p.music,position:40,updatedAt:31000}}),{updatedAt:31000});
 assert.equal(presenceHeartbeat(p,{...p,activity:'Other game'}),null);assert.equal(presenceHeartbeat(p,{...p,music:null}),null);
 assert.equal(presenceHeartbeat(p,{...p,music:{...p.music,position:100}}),null);assert.equal(presenceHeartbeat(null,p),null);
});
test('transport repair shares concurrent work and keeps a newly restored connection',async()=>{
 let count=0,time=0,done;const repair=createProxyReconnect(()=>{count++;return new Promise(resolve=>done=resolve)},{now:()=>time});
 const a=repair(),b=repair();assert.equal(a,b);await Promise.resolve();assert.equal(count,1);done();await a;await repair();assert.equal(count,1);time=2500;const c=repair();await Promise.resolve();assert.equal(count,2);done();await c;
});
test('failed transport repairs back off and become retryable without a permanent lockout',async()=>{
 let count=0,time=0;const repair=createProxyReconnect(async()=>{count++;throw Error('offline')},{now:()=>time});
 await assert.rejects(repair());await assert.rejects(repair());assert.equal(count,1);time=2100;await assert.rejects(repair());time=3000;await assert.rejects(repair());assert.equal(count,2);time=7000;await assert.rejects(repair());assert.equal(count,3);
});
test('public search shares in-flight requests, expires and does not retain failures',async()=>{
 let time=0,count=0;const cache=createPublicSearchCache({now:()=>time,ttl:30,maxEntries:2});const load=async()=>++count;
 assert.deepEqual(await Promise.all([cache('a',load),cache('a',load)]),[1,1]);assert.equal(await cache('a',load),1);time=31;assert.equal(await cache('a',load),2);
 await assert.rejects(cache('b',async()=>{throw Error('offline')}));assert.equal(await cache('b',load),3);
 await cache('c',load);await cache('a',load);assert.equal(count,5);
});
test('music metadata caches identical searches but never retries rate limiting immediately',async()=>{
 const call=async(request,q='same')=>{let result;const res={setHeader(){},end(value){result=JSON.parse(value)}};await musicSearchRelay({method:'GET',url:'/api/music-search?q='+q},res,request);return{status:res.statusCode,result}};
 let count=0;const request=async()=>{count++;return Response.json([{id:'song'}])};await Promise.all([call(request),call(request)]);assert.equal(count,1);await call(request);assert.equal(count,1);
 let blocked=0;assert.equal((await call(async()=>{blocked++;return new Response('',{status:429})})).status,502);assert.equal(blocked,1);
});
