import test from 'node:test';import assert from 'node:assert/strict';
import {movieEpisodeUpcoming} from '../Public/src/movie-episode-release.mjs';
const now=Date.parse('2026-11-22T20:00:00Z');
test('Black Clover S2 episode 9 can try its available Sub track despite the future metadata date',()=>{
 const episode={number:9,airDate:'2026-11-28',sub:true,dub:false};
 assert.equal(movieEpisodeUpcoming(episode,{type:'anime',audio:'sub',now}),false);
 assert.equal(movieEpisodeUpcoming(episode,{type:'anime',audio:'dub',now}),true);
});
test('a listed future episode without a confirmed track remains upcoming',()=>{
 for(const sub of [undefined,null,false])assert.equal(movieEpisodeUpcoming({airDate:'2026-11-28',sub},{type:'anime',audio:'sub',now}),true);
 assert.equal(movieEpisodeUpcoming({airDate:'2026-11-28',sub:true},{type:'tv',now}),true);
});
test('new episodes unlock when their scheduled date passes, including precise release timestamps',()=>{
 const episode={airDate:'2026-11-22T21:00:00Z'};
 assert.equal(movieEpisodeUpcoming(episode,{type:'anime',now}),true);
 assert.equal(movieEpisodeUpcoming(episode,{type:'anime',now:now+3600001}),false);
 assert.equal(movieEpisodeUpcoming({airDate:'2026-11-22'},{type:'anime',now}),false);
});
