import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveAnimeEpisodeURL,rememberAnimeRoute} from '../Public/src/movie-anime-resolution.mjs';
test('stale anime slugs resolve by verified identity through the playback proxy',async()=>{
 const calls=[],transport={async init(){calls.push('init')},async request(url,method,body,headers,signal){calls.push(url.href);assert.equal(method,'GET');assert(signal);return {status:200,headers:[['content-type','application/json']],body:JSON.stringify({anilistId:'97940',settlarCanonicalRouteId:'black-clover-2121-current',routeId:'black-clover-97940-other'})}}};
 assert.equal(await resolveAnimeEpisodeURL({type:'anime',id:'97940',episode:3,audio:'sub'},transport,'https://ani.pm/ani/old-slug/episode-3?t=42'),'https://anipm.pk/anime/black-clover-2121-current/episode-3?ep=3&lang=sub&t=42');
 assert.deepEqual(calls,['init','https://anipm.pk/api/anime/ani/97940']);
});
test('anime resolution refuses mismatched identity, unsafe slugs and upstream failures',async()=>{
 for(const data of [{anilistId:'2',routeId:'valid-route'},{anilistId:'21',routeId:'../../evil'},{anilistId:'21',routeId:'valid-route',isAdult:true}]){
  const transport={async init(){},async request(){return {status:200,body:JSON.stringify(data)}}};
  await assert.rejects(resolveAnimeEpisodeURL({type:'anime',id:'21',episode:1},transport,'https://ani.pm/ani/old-route/episode-1'));
 }
 const transport={async init(){},async request(){return {status:503,body:'Unavailable'}}};
 await assert.rejects(resolveAnimeEpisodeURL({type:'anime',id:'21'},transport,'https://ani.pm/ani/old-route/episode-1'),/could not update/);
 assert.equal(await resolveAnimeEpisodeURL({type:'tv',id:'21'},null,'https://cno.to/watch/show/21/1/1'),'https://cno.to/watch/show/21/1/1');
});

test('a recent canonical route avoids repeating the startup API request and preserves audio and resume time',async()=>{const id='99101';rememberAnimeRoute({id,source:'ani.pm',fetchedAt:Date.now(),animePlayers:[{id,provider:'anipm',path:'/anime/verified-current'}]});assert.equal(await resolveAnimeEpisodeURL({id,type:'anime',episode:2,audio:'dub'},null,'https://ani.pm/ani/old/episode-2?t=40'),'https://anipm.pk/anime/verified-current/episode-2?ep=2&lang=dub&t=40')});
test('expired, mismatched or noncanonical cached routes never skip verification',async()=>{for(const [id,extra,player]of [['99102',{fetchedAt:Date.now()-300000},{}],['99103',{}, {id:'1'}],['99104',{}, {path:'/ani/unverified'}]]){rememberAnimeRoute({id,source:'ani.pm',fetchedAt:Date.now(),...extra,animePlayers:[{id,provider:'anipm',path:'/anime/current',...player}]});let requests=0;await resolveAnimeEpisodeURL({id,type:'anime',episode:1},{async init(){},async request(){requests++;return {status:200,body:JSON.stringify({anilistId:id,routeId:'verified-route'})}}},'https://ani.pm/ani/old/episode-1');assert.equal(requests,1)}});
