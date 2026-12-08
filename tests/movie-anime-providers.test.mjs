import test from 'node:test';
import assert from 'node:assert/strict';
import {animeArtwork,providerAnimeItem,normalizeAnimeFeed,hianimeIdentity,createAnimeProviders,hianimeEpisodeInfo} from '../server/movie-anime-providers.mjs';
import {animeProviderRoutes} from '../Public/src/movie-playback-routes.mjs';
import {animePlayerHTML} from '../Public/src/movie-anime-player-compat.mjs';
import {runInNewContext} from 'node:vm';
import {withMovieBackup} from '../server/movie-catalog-backup.mjs';
const row={id:1642,anilistId:'21',title:'One Piece',poster:'/api/anime/cover?key='+'a'.repeat(64),year:1999,episodeCount:1180};

test('site-local anime identifiers are never mistaken for AniList identifiers',()=>{
 assert.equal(providerAnimeItem(row).id,'21');
 for(const invalid of [{id:1642,title:'One Piece'},{...row,anilistId:'800000001'},{...row,isAdult:true},{...row,title:''}])assert.equal(providerAnimeItem(invalid),null);
 const catalog=normalizeAnimeFeed({feed:{'/anime/top-watched?range=week&view=rail':{items:[row,{id:4}]}}});
 assert.equal(catalog.rails.popular_anime.results.length,1);
 assert.throws(()=>normalizeAnimeFeed({feed:{}}),/no identified titles/);
});

test('anime artwork proxy accepts only the discovered artwork routes',()=>{
 assert.equal(animeArtwork(providerAnimeItem(row).poster).hostname,'anipm.pk');
 assert.equal(animeArtwork('https://hianime.ms/images/poster/one-piece-1a877.webp').hostname,'hianime.ms');
 for(const url of ['https://ani.pm/api/account','https://ani.pm/api/anime/cover?key=bad','https://evil.example/images/poster/a.webp','https://ani.pm:444/img/covers/a.webp','https://user@ani.pm/img/covers/a.webp'])assert.throws(()=>animeArtwork(url));
});

test('HiAnime playback requires an exact external title identity',()=>{
 const html='<a href="https://anilist.co/anime/21">AniList</a><a href="/watch-one-piece-episode-1-1a877">Watch</a>';
 assert.equal(hianimeIdentity(html,'21').path,'/watch-one-piece-episode-{episode}-1a877');
 assert.equal(hianimeIdentity(html,'2'),null);
 assert.equal(hianimeIdentity(html.replace('anime/21','anime/211'),'21'),null);
 assert.equal(hianimeIdentity(html.replace('/watch-one-piece','https://evil.example/watch-one-piece'),'21'),null);
});

test('provider details retain episode identity and cache verified playback links',async()=>{
 let calls=0;const adapter=createAnimeProviders(async url=>{
  calls++;
  if(String(url).includes('/api/anime/ani/'))return Response.json({...row,routeId:'one-piece-21-knnjzt',episodes:[{number:1,title:'Beginning',thumbnail:row.poster}]});
  if(String(url).includes('/search?'))return new Response('<a href="/details/one-piece-1a877">One Piece</a>');
  return new Response('<a href="https://anilist.co/anime/21">AniList</a><a href="/watch-one-piece-episode-1-1a877">Watch</a>');
 });
 const detail=await adapter.details('21');assert.equal(detail.id,'21');assert.equal(detail.animePlayers.length,2);assert.equal(detail.episodeItems[0].number,1);
 assert.equal(await adapter.details('21'),detail);assert.equal(calls,4);
 const routes=animeProviderRoutes({...detail,episode:4,audio:'sub'});
 assert(routes.some(url=>url.includes('anipm.pk/ani/one-piece-21-knnjzt/episode-4?ep=4')));
 assert(routes.some(url=>new URL(url).pathname==='/watch-one-piece-episode-4-1a877'));
 assert.deepEqual(animeProviderRoutes({...detail,id:'22'}),[]);
 assert.deepEqual(animeProviderRoutes({...detail,episode:1.5}),[]);
});

test('mismatched provider details cannot enter playback',async()=>{
 const adapter=createAnimeProviders(async()=>Response.json({...row,anilistId:'22'}));
 await assert.rejects(adapter.details('21'),/different title/);
});

test('anime players receive the selected language before their scripts run',()=>{
 for(const [url,key] of [['https://ani.pm/ani/one-piece-21-gjovxa?ep=4&lang=sub','anipm:app:v1'],['https://hianime.ms/watch-one-piece-episode-4-1a877?lang=dub','hk-audio']]){
  const html=animePlayerHTML('<html><head><script>if(window.top!==window.self){window.top.location.href=window.location.href;}provider()</script></head></html>',url);
  const data=new Map([['anipm:app:v1',JSON.stringify({volume:.5})]]);
  runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{localStorage:{getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}});
  if(key==='hk-audio'){assert.equal(data.get(key),'dub');assert(!html.includes('window.top.location.href'))}
  else assert.deepEqual(JSON.parse(data.get(key)),{volume:.5,autoplayNext:false,defaultLang:'sub'});
 }
 const html='<head>unchanged</head>';assert.equal(animePlayerHTML(html,'https://evil.example/?lang=dub'),html);
});

test('episode routes apply Nova audio preferences and HiAnime starts with the requested language',()=>{
 const ani=animePlayerHTML('<head></head>','https://ani.pm/ani/one-piece-21-gjovxa/episode-4?lang=sub');
 assert(ani.includes('defaultLang:"sub"'));
 const redirected=animePlayerHTML('<head></head>','https://ani.pm/anime/one-piece-1642-frlqjl/episode-4?lang=sub');
 assert(redirected.includes('defaultLang:"sub"'),'the canonical redirect must keep the audio choice');
 const hi=animePlayerHTML('<head></head><main data-hk-watch="{&quot;lang&quot;:&quot;dub&quot;,&quot;ep&quot;:4}"><div id="hk-player"></div><button class="hk-srv" data-version="sub" aria-pressed="false"></button><button class="hk-srv lit" data-version="dub" aria-pressed="true"></button></main>','https://hianime.ms/watch-one-piece-episode-4-1a877?lang=sub');
 assert(hi.includes('&quot;lang&quot;:&quot;sub&quot;'));assert.match(hi,/<button class="hk-srv lit" data-version="sub" aria-pressed="true"/);assert.match(hi,/<button class="hk-srv" data-version="dub" aria-pressed="false"/);
 assert(hi.includes('#hk-player{position:fixed'));assert(hi.includes('body:has(#hk-player){visibility:hidden'));
});
test('HiAnime keeps its own server buttons visible and prefers the available Warp player',()=>{
 const html='<head></head><div id="hk-player"></div><section class="hk-servers"><button class="hk-srv lit" data-version="sub" data-server="backup" aria-pressed="true">Ryu</button><button class="hk-srv" data-version="sub" data-server="tryembed" aria-pressed="false">Warp</button></section>';
 const result=animePlayerHTML(html,'https://hianime.ms/watch-black-clover-episode-1-1cd72?lang=sub');
 assert.match(result,/<button class="hk-srv lit" data-version="sub" data-server="tryembed" aria-pressed="true">Warp/);assert.match(result,/\.hk-servers \*\{visibility:visible!important/);assert.match(result,/novaAnimeServerChoices/);
});

test('Anime tab returns its bundled catalog promptly even when every service hangs',async()=>{
 const never=()=>new Promise(()=>{}),handler=withMovieBackup(never,{request:never});
 let data;const res={setHeader(){},end(body){data=JSON.parse(body)}},started=Date.now();
 await handler({url:'/api/movies?op=anime',method:'GET'},res);
 assert.equal(res.statusCode,200);assert(data.rails.popular_anime.results.length>=24);
 assert(Date.now()-started<4000);assert(data.cached);
});


test('anime hub fetches the recent episode feed and retains update numbers and dates',async()=>{
 const adapter=createAnimeProviders(async url=>String(url).includes('new-episodes')?Response.json({items:[{...row,newEpisode:{number:1181,landedAt:'2026-11-14T20:00:00Z'}}]}):Response.json({feed:{'/anime/top-watched?range=week':{items:[row]}}}));
 const d=await adapter.catalog();assert.equal(d.rails.recently_updated_anime.results[0].latestEpisode,1181);assert.equal(d.rails.recently_updated_anime.results[0].updatedAt,'2026-11-14T20:00:00Z');assert.equal(d.cached,false);
});
test('recent episode feed can keep anime available when home feed fails',async()=>{
 const adapter=createAnimeProviders(async url=>String(url).includes('new-episodes')?Response.json({items:[row]}):new Response('Down',{status:503}));assert.equal((await adapter.catalog()).rails.recently_updated_anime.results.length,1);
});
test('explicit refresh bypasses the provider detail cache and includes newly available episodes',async()=>{
 let episode=1;const adapter=createAnimeProviders(async url=>String(url).includes('/api/anime/ani/')?Response.json({...row,episodeCount:episode,episodes:[{number:episode}],routeId:'one-piece-21-valid'}):new Response('No matches'));
 assert.equal((await adapter.details('21')).episodes,1);episode=2;assert.equal((await adapter.details('21')).episodes,1);assert.equal((await adapter.details('21',{fresh:true})).episodes,2);
});
test('a fast stale primary response cannot beat live anime episode details',async()=>{
 const primary=async(req,res)=>{res.statusCode=200;res.end(JSON.stringify({...row,id:'21',type:'anime',episodes:1,cached:true}))};
 const handler=withMovieBackup(primary,{request:async url=>String(url).includes('/api/anime/ani/')?Response.json({...row,episodeCount:3,episodes:[{number:3}],routeId:'one-piece-21-valid'}):new Response('Down',{status:503})});let body;const res={setHeader(){},end(v){body=JSON.parse(v)}};await handler({method:'GET',url:'/api/movies?op=details&type=anime&id=21'},res);assert.equal(body.episodes,3);assert.equal(body.episodeItems[0].number,3);assert.equal(body.cached,false);
});
test('HiAnime counts only episodes belonging to the verified title',()=>{
 const html='<a href="https://anilist.co/anime/21">AniList</a><a href="/watch-one-piece-episode-1-1a877">Watch</a><a href="/watch-one-piece-episode-1181-1a877">Newest</a><a href="/watch-other-episode-9999-abc">Other</a>';
 assert.equal(hianimeIdentity(html,'21').episodeCount,1181);
});

test('slow anime search is merged even after movie catalogs have already answered',async()=>{
 const primary=async(req,res)=>{res.statusCode=200;res.end(JSON.stringify({results:[{id:7,type:'movie',title:'Naruto movie'}]}))};
 const handler=withMovieBackup(primary,{request:async url=>{if(String(url).includes('anipm.pk/api/anime/search')){await new Promise(resolve=>setTimeout(resolve,1450));return Response.json({items:[row]})}return new Response('Down',{status:503})}});
 let data;await handler({method:'GET',url:'/api/movies?op=search&q=One%20Piece'},{setHeader(){},end(v){data=JSON.parse(v)}});
 assert(data.results.some(x=>x.type==='anime'&&x.id==='21'));assert(data.results.some(x=>x.type==='movie'&&x.id===7));
});

test('anime feed retains movie and new-library categories',()=>{
 const d=normalizeAnimeFeed({feed:{'/anime/top-watched?range=week&format=MOVIE&view=rail':{items:[row]},'/anime/catalog?sort=newest&year=2026&avail=sourced':{items:[row]}}});
 assert.equal(d.rails.anime_movies.results[0].id,'21');assert.equal(d.rails.new_anime.results[0].id,'21');
});

test('full anime metadata retains real still images and per-episode audio flags',async()=>{const adapter=createAnimeProviders(async url=>{if(String(url).includes('/api/anime/ani/')){assert.ok(!String(url).includes('phase=core'));return Response.json({...row,routeId:'one-piece-21-test',subCount:2,dubCount:1,episodes:[{number:1,title:'First',thumbnail:'/api/anime/art/still/21/1',sub:true,dub:true},{number:2,title:'Second',thumbnail:'/api/anime/art/still/21/2',sub:true,dub:false}]})}return new Response('')});const d=await adapter.details('21');assert.equal(d.episodeItems[0].still,'https://anipm.pk/api/anime/art/still/21/1');assert.equal(d.episodeItems[1].dub,false);assert.equal(d.audioAvailabilityKnown,true);});
test('HiAnime audio flags are accepted only for the verified title and episode link',()=>{const identity={path:'/watch-title-episode-{episode}-abc'};const html='<a href="/watch-title-episode-1-abc" data-episode="1" data-sub="1" data-dub="0" data-name="First"></a><a href="/watch-other-episode-2-xyz" data-episode="2" data-sub="1" data-dub="1"></a>';assert.deepEqual(hianimeEpisodeInfo(html,identity),[{number:1,name:'First',sub:true,dub:false}]);});

test('spotlight artwork enriches popular anime by verified identity, preserving rank and audio counts',()=>{
 const banner='/api/anime/cover?key='+'b'.repeat(64);
 const d=normalizeAnimeFeed({feed:{'/anime/spotlight':{items:[{...row,banner,synopsis:'Popular adventure',subCount:1}]},'/anime/top-watched?range=week&view=rail':{items:[{...row,subCount:1180,dubCount:1159}]}}});
 const popular=d.rails.popular_anime.results[0];assert.equal(popular.id,'21');assert.equal(popular.backdrop,'https://anipm.pk'+banner);assert.equal(popular.overview,'Popular adventure');assert.equal(popular.subEpisodes,1180);assert.equal(popular.dubEpisodes,1159);
});

test('bundled anime catalog preserves verified provider links when the cloud returns metadata only',async()=>{
 const primary=async(req,res)=>{res.statusCode=200;res.end(JSON.stringify({id:'21',type:'anime',title:'One Piece',episodes:1180}))};
 const handler=withMovieBackup(primary,{request:async()=>new Response('Unavailable',{status:503})});let body;
 await handler({method:'GET',url:'/api/movies?op=details&type=anime&id=21'},{setHeader(){},end(value){body=JSON.parse(value)}});
 assert.equal(body.animePlayers[0].provider,'anipm');assert.equal(body.animePlayers[0].id,'21');assert.match(body.animePlayers[0].path,/^\/ani\//);
});

test('live feed cards retain player identity before opening details',()=>{
 const item=providerAnimeItem({...row,routeId:'one-piece-21-valid'});assert.equal(item.animePlayers[0].path,'/ani/one-piece-21-valid');
 assert.equal(providerAnimeItem({...row,routeId:'//evil.example'}).animePlayers.length,0);
});

test('migrated anime details use the current canonical route instead of stale AniList slugs',async()=>{const adapter=createAnimeProviders(async url=>String(url).includes('/api/anime/ani/')?Response.json({...row,routeId:'one-piece-21-stale',settlarCanonicalRouteId:'one-piece-1642-current'}):new Response(''));const d=await adapter.details('21');assert.equal(d.animePlayers[0].path,'/anime/one-piece-1642-current');assert.equal(new URL(animeProviderRoutes({...d,episode:2})[0]).hostname,'anipm.pk');});
