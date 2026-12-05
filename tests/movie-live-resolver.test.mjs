import test from 'node:test';
import assert from 'node:assert/strict';
import {createLiveResolver} from '../Public/src/movie-live-resolver.mjs';
test('hover and click share a single resolution; another channel gets its own lease',async()=>{let calls=0;const resolve=createLiveResolver(async id=>{calls++;return {url:'stream:'+id}});const [a,b]=await Promise.all([resolve('a'),resolve('a')]);assert.equal(calls,1);assert.equal(a,b);assert.equal((await resolve('b')).url,'stream:b');assert.equal(calls,2)});
test('expired leases are refreshed and failed lookups never poison a channel',async()=>{let now=0,calls=0;const resolve=createLiveResolver(async()=>{if(++calls===1)throw Error('offline');return {url:'lease:'+calls}},{now:()=>now,ttl:100});await assert.rejects(resolve('a'),/offline/);assert.equal((await resolve('a')).url,'lease:2');now=101;assert.equal((await resolve('a')).url,'lease:3')});
