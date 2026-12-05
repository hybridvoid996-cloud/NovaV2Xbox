import test from 'node:test';import assert from 'node:assert/strict';
import {createZenithMusic,normalizeZenithTrack,zenithCover} from '../server/music-zenith.mjs';
import {communityAudioURL,isCommunityAudio} from '../Public/src/music-community.mjs';
import {song} from '../Public/src/music-core.mjs';
import {createCommunityMusic} from '../server/music-community.mjs';
const row={id:'1234',title:'Example',artist:'Artist',duration:210,album:'Album',catalog:'deezer',cover:'/api/nyxify/cover?path=%2Fimg%2Fimages%2Fcover%2Fabc123%2F250x250.jpg'};
test('Zenith tracks retain safe artwork and metadata through saved playlists',()=>{
 const track=normalizeZenithTrack(row);assert.equal(track.provider,'Zenith');assert.equal(normalizeZenithTrack({...row,preview:true}),null);assert.equal(normalizeZenithTrack({...row,catalog:'unknown'}),null);
 const saved=song({...track,sources:[track]});assert.equal(saved.sources[0].provider,'Zenith');assert.match(saved.thumb,/community-art/);
 const url=communityAudioURL(saved);assert.equal(isCommunityAudio(url),true);assert.equal(new URL(url,'http://nova.local').searchParams.get('title'),'Example');
 for(const cover of ['https://evil.test/api/nyxify/cover?path=/img/images/cover/a.jpg','/api/nyxify/cover?path=/img/images/cover/../../secret','/api/nyxify/audio/123'])assert.equal(zenithCover(cover),'');
});
test('Zenith joins community search and matches only the same recording',async()=>{
 let requests=0;const request=async url=>{requests++;assert.equal(new URL(url).origin,'https://zenithtutor.org');return Response.json({data:[row]});};
 const music=createCommunityMusic({request});const result=await music.catalog('zenith','Example');assert.equal(result.tracks[0].id,'zenith:1234');await music.catalog('zenith','Example');assert.equal(requests,1);
 assert.equal((await music.find('zenith','Example','Artist',210)).found,true);assert.equal((await music.find('zenith','Different','Artist',210)).found,false);
});
test('Zenith audio bounds ranges, validates full length and blocks arbitrary stream URLs',async()=>{
 let short=false,evil=false,audioCalls=0;
 const music=createZenithMusic({now:()=>0,request:async(url,options)=>{
  const u=new URL(url);if(u.pathname.includes('/playback/'))return Response.json({mode:'meting',durationSeconds:short?29:210,streamUrl:evil?'https://evil.test/audio':'/api/nyxify/audio/88'});
  audioCalls++;assert.equal(u.origin,'https://zenithtutor.org');assert.equal(options.headers.Range,'bytes=1024-1049599');return new Response(null,{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes 1024-2047/4000000','Content-Length':'1024'}});
 }});
 const req={method:'HEAD',headers:{range:'bytes=1024-'}},res={headers:{},setHeader(k,v){this.headers[k]=v;},end(){}};
 await music.audio(req,res,'1234',row);assert.equal(res.statusCode,206);assert.equal(audioCalls,1);
 short=true;await assert.rejects(music.audio(req,res,'1235',row),/full-length/);
 short=false;evil=true;await assert.rejects(music.audio(req,res,'1236',row),/full-length/);assert.equal(audioCalls,1);
});
