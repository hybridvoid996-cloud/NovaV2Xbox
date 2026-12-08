import test from 'node:test';
import assert from 'node:assert/strict';
import {moviePlaybackRoutes,movieEntryFailed} from '../Public/src/movie-playback-routes.mjs';
import {createMovieRecovery} from '../Public/src/movie-recovery.mjs';

test('Spider-Man and other movies have distinct fallback player routes',()=>{
 for(const id of [969681,550,157336])assert.deepEqual(moviePlaybackRoutes({type:'movie',id}).slice(0,3),['https://cinejoy.pk/watch/movie/'+id,'https://cno.to/watch/'+id,'https://framextv.xyz/embed/movie/'+id]);
});
test('series preserve the episode and sanitize invalid episode numbers consistently',()=>{
 assert.deepEqual(moviePlaybackRoutes({type:'tv',id:1396,season:2,episode:3}).slice(0,3),['https://cinejoy.pk/watch/tv/1396/2/3','https://cno.to/watch/show/1396/2/3','https://framextv.xyz/embed/tv/1396/2/3']);
 assert.deepEqual(moviePlaybackRoutes({type:'tv',id:1396,season:-4,episode:1.5}).slice(0,3),['https://cinejoy.pk/watch/tv/1396/1/1','https://cno.to/watch/show/1396/1/1','https://framextv.xyz/embed/tv/1396/1/1']);
 assert.deepEqual(moviePlaybackRoutes({type:'anime',id:21,episode:2,audio:'dub'}),['https://framextv.fun/embed/anime?id=21&type=anime&episode=2&sub_type=dub']);
 assert.throws(()=>moviePlaybackRoutes({type:'movie',id:'../bad'}));
 assert.throws(()=>moviePlaybackRoutes({type:'invalid',id:1}));
});
test('only the failed entry page triggers immediate fallback, not unrelated requests',()=>{
 const entry='https://cno.to/watch/969681?t=12';
 assert.equal(movieEntryFailed(new URL(entry),404,entry),true);
 assert.equal(movieEntryFailed(new URL(entry),200,entry),false);
 for(const target of ['https://cno.to/api/s/21/movie/969681','https://ads.example/watch/969681','https://cno.to/segment.ts'])assert.equal(movieEntryFailed(new URL(target),403,entry),false);
 assert.equal(movieEntryFailed(new URL('https://framextv.xyz/embed/movie/969681'),404,'https://framextv.xyz/embed/movie/969681'),true);
});
test('recovery advances through distinct providers when startup fails',async()=>{
 const routes=moviePlaybackRoutes({type:'movie',id:550}).slice(0,3),seen=[],tasks=[];let latest;const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
 const recovery=createMovieRecovery({schedule(fn){tasks.push(fn);return fn},cancel(fn){const i=tasks.indexOf(fn);if(i>=0)tasks.splice(i,1)},onState(){},launch(args){latest=args;seen.push(routes[args.attempt-1]);if(args.attempt<3)args.fail();return ()=>{}}});
 recovery.start();await flush();tasks.shift()();await flush();tasks.shift()();await flush();assert.deepEqual(seen,routes);assert.equal(seen.at(-1),'https://framextv.xyz/embed/movie/550');latest.ready();latest.fail();assert.equal(tasks.length,0);recovery.stop();
});
test('a missing movie entry advances to fallback and successful playback stays there',async()=>{
 const routes=moviePlaybackRoutes({type:'movie',id:969681}).slice(0,3),seen=[],tasks=[];let callbacks;
 const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
 const player=createMovieRecovery({schedule(fn){tasks.push(fn);return fn},cancel(fn){const i=tasks.indexOf(fn);if(i>=0)tasks.splice(i,1)},onState(){},launch(args){callbacks=args;const url=routes[Math.min(args.attempt-1,routes.length-1)];seen.push(url);if(movieEntryFailed(new URL(url),args.attempt===1?404:200,url))args.fail();return ()=>{}}});
 player.start();await flush();assert.equal(tasks.length,1);tasks.shift()();await flush();
 assert.deepEqual(seen,routes.slice(0,2));callbacks.ready();callbacks.fail();assert.equal(tasks.length,0);assert.deepEqual(seen,routes.slice(0,2));player.stop();
});

test('providers that played are attempted before the failed or unresponsive players',async()=>{const {orderMovieRoutes}=await import('../Public/src/movie-playback-routes.mjs');const routes=moviePlaybackRoutes({type:'movie',id:'6977'}),ordered=orderMovieRoutes(routes,values=>values);assert.equal(new URL(ordered[0]).hostname,'cno.to');assert.equal(new URL(ordered[1]).hostname,'vidsrc.su');assert.equal(new URL(ordered[2]).hostname,'vidlink.pro');const remembered=routes.find(v=>v.includes('cinesrc.st'));assert.equal(orderMovieRoutes(routes,values=>[remembered,...values.filter(v=>v!==remembered)])[0],remembered);assert.deepEqual(new Set(ordered),new Set(routes));});

test('Urflix players preserve movie and exact TV episode identities without duplicating existing Vidlink',async()=>{const {urflixPlaybackRoutes}=await import('../Public/src/movie-playback-routes.mjs');assert.deepEqual(urflixPlaybackRoutes({type:'tv',id:'1434',season:2,episode:3}),['https://player.cinezo.live/embed/tv/1434/2/3']);assert.equal(urflixPlaybackRoutes({type:'movie',id:'6977'})[0],'https://player.cinezo.live/embed/movie/6977');assert.deepEqual(urflixPlaybackRoutes({type:'anime',id:'124080'}),[])});
test('anime never silently falls back to a TV source with unverified audio',()=>{
 const item={type:'anime',id:'21',episode:1,audio:'sub',playbackBackup:{type:'tv',id:'37854',segments:[{season:1,count:20}]}};
 assert(!moviePlaybackRoutes(item).some(url=>url.includes('/embed/tv/')||url.includes('/tv/37854')));
});

test('anime playback uses verified Ani.pm and HiAnime plus native Frame anime IDs, never movie backups',()=>{
 const item={type:'anime',id:'21',episode:3,audio:'sub',animePlayers:[{provider:'anipm',id:'21',path:'/ani/one-piece-21-valid'},{provider:'hianime',id:'21',path:'/watch-one-piece-episode-{episode}-1a877'}],playbackBackup:{audio:'sub',type:'movie',id:'550'}};
 const routes=moviePlaybackRoutes(item);assert.equal(routes.length,3);assert.deepEqual(routes.map(v=>new URL(v).hostname),['anipm.pk','hianime.ms','framextv.fun']);assert(routes.slice(0,2).every(v=>v.includes('episode-3')));const frame=new URL(routes[2]);assert.equal(frame.searchParams.get('id'),'21');assert.equal(frame.searchParams.get('episode'),'3');assert.equal(frame.searchParams.get('type'),'anime');
});
