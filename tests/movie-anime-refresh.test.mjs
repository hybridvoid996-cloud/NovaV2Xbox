import test from 'node:test';
import assert from 'node:assert/strict';
import {loadAnimeWithProxy,refreshAnimeThroughProxy,loadAnimeDetailsWithRefresh} from '../Public/src/movie-anime-refresh.mjs';
import {mergeAnimePlayers,refreshHiAnime} from '../Public/src/movie-anime-refresh.mjs';
import {animeProviderRoutes} from '../Public/src/movie-playback-routes.mjs';
test('anime player refresh retains verified HiAnime and adds Frame with native anime identity and language',()=>{
 const players=mergeAnimePlayers('21',[{provider:'hianime',id:'21',path:'/watch-one-piece-episode-{episode}-abc12'}],[{provider:'anipm',id:'21',path:'/anime/one-piece-current'},{provider:'hianime',id:'999',path:'/watch-wrong-episode-{episode}-abc12'}]);
 assert.equal(players.length,2);const routes=animeProviderRoutes({id:'21',episode:3,audio:'dub',animePlayers:players});assert(routes.some(url=>url.includes('hianime.ms/watch-one-piece-episode-3-abc12')));const frame=new URL(routes.find(url=>url.includes('framextv')));assert.equal(frame.pathname,'/embed/anime');assert.equal(frame.searchParams.get('id'),'21');assert.equal(frame.searchParams.get('episode'),'3');assert.equal(frame.searchParams.get('sub_type'),'dub');
});
test('HiAnime lookup validates AniList identity before exposing a watch link',async()=>{
 let wrong=false;const transport={async request(url){const body=url.pathname==='/search'?'<a href="/details/one-piece-abc12">Details</a>':url.pathname.startsWith('/details/')?'<a href="https://anilist.co/anime/'+(wrong?'99':'21')+'">ID</a><a href="/watch-one-piece-episode-1-abc12">Watch</a>':'';return {status:200,body}}};
 const identity=await refreshHiAnime(transport,{id:'21',title:'One Piece'});assert.equal(identity.id,'21');assert.match(identity.path,/episode-\{episode\}/);wrong=true;assert.equal(await refreshHiAnime(transport,{id:'21',title:'One Piece'}),null);
});
const item={anilistId:'21',title:'One Piece',routeId:'one-piece-21-current',genres:['Adventure'],episodeCount:10};
const feed={feed:{'/anime/top-watched?range=week':{items:[item,{...item,anilistId:'2',isAdult:true}]}}};
const transport={async init(){},async request(url){return {status:200,headers:[['content-type','application/json']],body:JSON.stringify(url.pathname.endsWith('new-episodes')?{items:[]}:feed)}}};
test('cached anime details recover verified episode links when AWS cannot refresh them',async()=>{
 const saved={id:'21',type:'anime',cached:true,episodes:10};
 const connection=async()=>({transport:{async init(){},async request(url){assert.equal(url.pathname,'/api/anime/ani/21');return {status:200,body:JSON.stringify({...item,settlarCanonicalRouteId:'one-piece-current',episodes:[{number:1,title:'First episode',sub:true}]})}}}});
 const result=await loadAnimeDetailsWithRefresh(async()=>Response.json(saved),'/details',{id:'21'},connection);
 assert.equal(result.cached,false);assert.equal(result.animePlayers[0].path,'/anime/one-piece-current');assert.equal(result.episodeItems[0].name,'First episode');
});
test('legacy artwork refreshes even when the cloud already returned playback links',async()=>{
 const id='99105',saved={id,type:'anime',poster:'https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/old.png',animePlayers:[{id,provider:'anipm',path:'/ani/old-route'},{id,provider:'hianime',path:'/watch-one-piece-episode-{episode}-abc12'}]};let calls=0;
 const result=await loadAnimeDetailsWithRefresh(async()=>Response.json(saved),'/details',{id},async()=>({transport:{async init(){},async request(){calls++;return {status:200,body:JSON.stringify({...item,anilistId:id,poster:'/api/anime/cover?key='+'a'.repeat(64),settlarCanonicalRouteId:'one-piece-current',episodes:[{number:1,thumbnail:'/api/anime/art/still/'+id+'/1'}]})}}}}));
 assert.equal(calls,1);assert.match(result.poster,/anipm.pk\/api\/anime\/cover/);assert.match(result.episodeItems[0].still,/art\/still/);assert(result.animePlayers.some(p=>p.provider==='hianime'));
 const {resolveAnimeEpisodeURL}=await import('../Public/src/movie-anime-resolution.mjs?v=20261208-artwork2');assert.match(await resolveAnimeEpisodeURL({id,type:'anime',episode:2},null,'https://ani.pm/ani/old/episode-2'),/anime\/one-piece-current\/episode-2/);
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
