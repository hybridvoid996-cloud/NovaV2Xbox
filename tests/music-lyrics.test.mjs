import test from 'node:test';import assert from 'node:assert/strict';
import {parseLRC,lyricIndex} from '../Public/src/nova-music-lyrics.mjs';
import {createLyricsService,lyricsQuery} from '../server/music-lyrics.mjs';
test('synced lyrics parse multiple timestamps and use bounded line lookup',()=>{const lines=parseLRC('[ar:Artist]\n[00:02.50][00:04.00]Line one\n[00:06.00]Line two');assert.deepEqual(lines.map(x=>x.time),[2.5,4,6]);assert.equal(lyricIndex(lines,0),-1);assert.equal(lyricIndex(lines,5),1);assert.equal(lyricIndex(lines,999),2)});
test('lyrics queries remove uploader title decoration without confusing different recordings',()=>{assert.deepEqual(lyricsQuery('ODESZA - How Did I Get Here (Official Audio)','ODESZA'),{title:'How Did I Get Here',artist:'ODESZA'})});
test('lyrics are cached and only a matching artist, title and recording length is selected',async()=>{let calls=0;const lookup=createLyricsService({request:async()=>{calls++;return Response.json({trackName:'Song',artistName:'Artist',duration:120,plainLyrics:'A test line',syncedLyrics:'[00:01]A test line'})}});const [a,b]=await Promise.all([lookup('Song','Artist',120),lookup('Song','Artist',120)]);assert.equal(a.found,true);assert.deepEqual(a,b);assert.equal(calls,1)});
test('unrelated lyrics are never shown as a match, including same title by another artist',async()=>{const lookup=createLyricsService({request:async input=>String(input).includes('/get?')?new Response('{}',{status:404}):Response.json([{trackName:'Song',artistName:'Someone else',duration:120,plainLyrics:'Wrong recording'},{trackName:'Song',artistName:'Artist',duration:360,plainLyrics:'Wrong length'}])});assert.equal((await lookup('Song','Artist',120)).found,false)});

test('enhanced LRC keeps real word times; plain lines spread words across the line',async()=>{
 const {wordTimings}=await import('../Public/src/nova-music-lyrics.mjs');
 const [line]=parseLRC('[00:10.00]<00:10.00>I <00:10.40>been <00:11.00>drivin\'');
 assert.equal(line.text,"I been drivin'");assert.deepEqual(line.words.map(w=>w.t),[10,10.4,11]);
 const t=wordTimings(line.words.map(w=>w.text),line.time,13,line.words);
 assert.deepEqual(t.map(x=>x.start),[10,10.4,11]);assert.equal(Math.round(t[0].dur*100),40);
 const plain=wordTimings(['one','two'],5,7);assert.equal(plain[0].start,5);assert.ok(plain[1].start>5&&plain[1].start+plain[1].dur<=7.0001);
});
test('uploads with featured artists, producer tags and Topic channels still find their lyrics',async()=>{
 const urls=[];const lookup=createLyricsService({request:async input=>{urls.push(String(input));return String(input).includes('/get?')?new Response('{}',{status:404}):Response.json([{trackName:'Rich Baby Daddy',artistName:'Drake, Sexyy Red & SZA',duration:319,syncedLyrics:'[00:01]x'}])}});
 const r=await lookup('Rich Baby Daddy (feat. Sexyy Red & SZA) [Prod. X]','Drake - Topic',320);
 assert.equal(r.found,true);assert.ok(urls[0].includes('track_name=Rich+Baby+Daddy')&&urls[0].includes('artist_name=Drake'));
 const wrong=createLyricsService({request:async input=>String(input).includes('/get?')?new Response('{}',{status:404}):Response.json([{trackName:'Song',artistName:'Drakeo the Ruler',duration:120,syncedLyrics:'[00:01]x'}])});
 assert.equal((await wrong('Song','Drake',120)).found,false);
});
