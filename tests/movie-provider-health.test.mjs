import test from 'node:test';
import assert from 'node:assert/strict';
import {createMovieProviderHealth} from '../Public/src/movie-provider-health.mjs';
const a='https://a.example/tv/1',b='https://b.example/tv/1',c='https://c.example/tv/1';
function fixture(){let time=1000;const data=new Map();return {data,tick:ms=>time+=ms,health:createMovieProviderHealth({getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)},()=>time)}}
test('unknown sources keep their order; actual startup ranks faster confirmed sources first',()=>{const {health:h}=fixture();assert.deepEqual(h.order([a,b,c]),[a,b,c]);h.success(a,{},12000);h.success(b,{},3000);assert.deepEqual(h.order([c,a,b]),[b,a,c]);assert.match(h.status(b).label,/3s/)});
test('failed sources are skipped temporarily and become eligible again',()=>{const {health:h,tick}=fixture();h.failure(a);assert.deepEqual(h.order([a,b]),[b]);assert.equal(h.status(a).state,'cooldown');tick(60001);assert.deepEqual(h.order([a,b]),[b,a]);assert.equal(h.status(a).state,'retry');h.success(a,{},1000);assert.deepEqual(h.order([b,a]),[a,b])});
test('all failures allow one retry instead of an empty player or retry storm',()=>{const {health:h}=fixture();h.failure(a);h.failure(b);assert.equal(h.order([a,b]).length,1)});
test('anime audio evidence is isolated from movie and other audio playback',()=>{const {health:h}=fixture();h.failure(a,{type:'anime',audio:'sub'});assert.equal(h.status(a,{type:'anime',audio:'dub'}).state,'unknown');assert.equal(h.status(a,{type:'movie'}).state,'unknown')});
test('old evidence expires and malformed storage cannot prevent playback',()=>{const {health:h,tick,data}=fixture();h.success(a,{},1000);tick(8*86400000);assert.equal(h.status(a).state,'unknown');data.set('nova-movie-provider-health-v1','broken');assert.deepEqual(h.order([a,b]),[a,b])});
test('storage denial does not break source selection',()=>{const h=createMovieProviderHealth({getItem(){throw Error()},setItem(){throw Error()}});h.success(a,{},10);h.failure(a);assert.deepEqual(h.order([a,b]),[a,b])});
