import test from 'node:test';
import assert from 'node:assert/strict';
import {watchedSchedule,normalizeWatchedChannels} from '../Public/src/movie-watched-live.mjs';
import {watchedPlaybackRoutes,movieSelectableRoutes,moviePlaybackRoutes} from '../Public/src/movie-playback-routes.mjs';
const channel={id:'channel-2909',identityKey:'ABC News Live',title:'ABC News Live',sportGroup:'all',logo:'/logos/abc.png',sources:[{playbackId:'2909',streamUrl:'https://example.com/private-temporary-lease'}]};
test('Watched uses the provider identity URL and never exposes signed leases in the guide',()=>{
 const [result]=normalizeWatchedChannels([channel]);
 assert.equal(result.watchedKey,'abc-news-live');assert.equal(result.group,'News');assert.equal(result.logo,'https://watched.cx/logos/abc.png');
 assert.equal(JSON.stringify(result).includes('private-temporary'),false);
});
test('reads split Next Flight payloads without executing provider scripts',()=>{
 const data='32:["$","$L1",null,'+JSON.stringify({schedule:[channel]})+']\n';
 const html=[data.slice(0,80),data.slice(80)].map(s=>'<script>self.__next_f.push([1,'+JSON.stringify(s)+'])</script>').join('');
 assert.equal(watchedSchedule(html)[0].name,'ABC News Live');assert.equal(watchedSchedule('<script>throw Error()</script>'),null);
});
test('filters malformed channels and preserves sport event IDs',()=>{
 assert.deepEqual(normalizeWatchedChannels([{...channel,sources:[]},{...channel,id:'bad',identityKey:'../../',title:''}]),[]);
 assert.equal(normalizeWatchedChannels([{...channel,id:'nba-401910035',sportGroup:'nba',startMs:1790000000000}])[0].watchedKey,'nba-401910035');
});
test('resolves referenced schedule and EPG rows without account or lease data',()=>{
 const flight='10:'+JSON.stringify([channel])+'\n11:'+JSON.stringify([['ABC News Live',{title:'Headlines',start:100,end:200}]])+'\n12:'+JSON.stringify(['$','$L1',null,{schedule:'$10',nowPlaying:'$Q11',leases:{secret:'not exported'}}])+'\n';
 const [result]=watchedSchedule(flight);assert.equal(result.now.title,'Headlines');assert.equal(result.now.end,200);assert.equal(JSON.stringify(result).includes('not exported'),false);
});
test('movie and TV routes preserve selected title, season and episode',()=>{
 assert.deepEqual(watchedPlaybackRoutes({type:'movie',id:278}),['https://watched.cx/movie/278']);
 assert.deepEqual(watchedPlaybackRoutes({type:'tv',id:84773,season:2,episode:3}),['https://watched.cx/tv/84773?s=2&e=3']);
 assert.deepEqual(watchedPlaybackRoutes({type:'anime',id:21}),[]);
 assert.ok(movieSelectableRoutes({type:'movie',id:278}).includes('https://watched.cx/movie/278'));
 assert.ok(!moviePlaybackRoutes({type:'movie',id:278}).includes('https://watched.cx/movie/278'));
});
