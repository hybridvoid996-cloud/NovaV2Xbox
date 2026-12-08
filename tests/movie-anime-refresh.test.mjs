import test from 'node:test';
import assert from 'node:assert/strict';
import {loadAnimeWithProxy,refreshAnimeThroughProxy,loadAnimeDetailsWithRefresh} from '../Public/src/movie-anime-refresh.mjs';
const item={anilistId:'21',title:'One Piece',routeId:'one-piece-21-current',genres:['Adventure'],episodeCount:10};
const feed={feed:{'/anime/top-watched?range=week':{items:[item,{...item,anilistId:'2',isAdult:true}]}}};
const transport={async init(){},async request(url){return {status:200,headers:[['content-type','application/json']],body:JSON.stringify(url.pathname.endsWith('new-episodes')?{items:[]}:feed)}}};
test('cached anime details recover verified episode links when AWS cannot refresh them',async()=>{
 const saved={id:'21',type:'anime',cached:true,episodes:10};
 const connection=async()=>({transport:{async init(){},async request(url){assert.equal(url.pathname,'/api/anime/ani/21');return {status:200,body:JSON.stringify({...item,settlarCanonicalRouteId:'one-piece-current',episodes:[{number:1,title:'First episode',sub:true}]})}}}});
 const result=await loadAnimeDetailsWithRefresh(async()=>Response.json(saved),'/details',{id:'21'},connection);
 assert.equal(result.cached,false);assert.equal(result.animePlayers[0].path,'/anime/one-piece-current');assert.equal(result.episodeItems[0].name,'First episode');
});
test('anime detail refresh rejects mismatched IDs and adult titles instead of enabling playback',async()=>{
 for(const raw of [{...item,anilistId:'99'},{...item,isAdult:true}])await assert.rejects(loadAnimeDetailsWithRefresh(async()=>Response.json({cached:true}),'/details',{id:'21'},async()=>({transport:{async init(){},async request(){return {status:200,body:JSON.stringify(raw)}}}})),/different title|unavailable/);
});
test('anime snapshot returned by cloud refreshes through Nova proxy and retains content filtering',async()=>{
 let connections=0;const data=await loadAnimeWithProxy(async()=>Response.json({cached:true,rails:{}}),true,async()=>{connections++;return {transport}});
 assert.equal(connections,1);assert.equal(data.cached,false);assert.equal(data.rails.popular_anime.results.length,1);assert.equal(data.rails.popular_anime.results[0].id,'21');assert(data.fetchedAt>0);
});
test('healthy cloud anime feed avoids a second connection; failed proxy preserves saved collection',async()=>{
 const live={cached:false,rails:{popular_anime:{results:[item]}}};assert.deepEqual(await loadAnimeWithProxy(async()=>Response.json(live),false,()=>assert.fail()),live);
 const saved={...live,cached:true};assert.deepEqual(await loadAnimeWithProxy(async()=>Response.json(saved),true,async()=>{throw Error('offline')}),saved);
});
test('proxy can refresh anime when cloud returns an invalid page, and rejects invalid provider feed',async()=>{
 const data=await loadAnimeWithProxy(async()=>new Response('<html>bad gateway</html>',{status:502}),true,async()=>({transport}));assert.equal(data.cached,false);
 await assert.rejects(refreshAnimeThroughProxy({async init(){},async request(){return {status:200,body:'<html>unavailable</html>'}}}),/temporarily unavailable/);
});
