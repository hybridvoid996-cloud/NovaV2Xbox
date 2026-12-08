import test from 'node:test';import assert from 'node:assert/strict';
import {Writable} from 'node:stream';import {once} from 'node:events';
import {createNicheMusic,nicheTrack} from '../server/music-niche.mjs';
import {createCommunityMusic} from '../server/music-community.mjs';
import {communityAudioURL,isCommunityAudio} from '../Public/src/music-community.mjs';
import {song} from '../Public/src/music-core.mjs';
import {isMusicTrack} from '../Public/src/nova-music-engine.mjs';
const row={id:'9_C6CTs0WhI',source:'ytm',title:'Moonlight Sonata',artist:'Beethoven',duration:448,album:'Piano',artwork:'https://yt3.googleusercontent.com/cover'};
test('Niche search joins the existing catalog and survives saving with its own source and artwork',async()=>{
 let calls=0;const music=createCommunityMusic({request:async url=>{calls++;assert.equal(new URL(url).origin,'https://bhuddisthealthcare.b-cdn.net');assert.equal(new URL(url).pathname,'/api/music/search');return Response.json({items:[row,{...row,preview:true}]})}});
 const data=await music.catalog('niche','Moonlight Sonata');await music.catalog('niche','Moonlight Sonata');assert.equal(calls,1);assert.equal(data.tracks.length,1);
 const track=song({...data.tracks[0],sources:data.tracks});assert.equal(track.id,'niche:'+row.id);assert.equal(track.sources[0].provider,'Niche Music');assert.equal(isMusicTrack(track),true);assert.equal(isCommunityAudio(communityAudioURL(track)),true);assert.equal(new URL(communityAudioURL(track),'http://nova.local').searchParams.get('duration'),'448');
 assert.equal((await music.find('niche',row.title,row.artist,448)).found,true);assert.equal((await music.find('niche','Different',row.artist,448)).found,false);
 for(const invalid of [{...row,id:'../secret'},{...row,source:'unknown'},{...row,duration:NaN}])assert.equal(nicheTrack(invalid),null);
 assert.equal(nicheTrack({...row,artwork:'https://evil.test/cover'}).thumb,'');
});
test('Niche audio slices a range-ignoring response without buffering the entire song',async()=>{
 const music=createNicheMusic({request:async(url,options)=>{const u=new URL(url);assert.equal(u.origin,'https://bhuddisthealthcare.b-cdn.net');assert.equal(u.searchParams.get('source'),'ytm');assert.equal(options.headers.Range,'bytes=2-5');return new Response('0123456789',{headers:{'Content-Type':'audio/mp4','Content-Length':'10'}})}});
 const chunks=[],headers={};const res=new Writable({write(chunk,encoding,done){chunks.push(chunk);done()}});res.setHeader=(k,v)=>headers[k]=v;const finished=once(res,'finish');
 await music.audio({method:'GET',headers:{range:'bytes=2-5'}},res,row.id,row);await finished;
 assert.equal(res.statusCode,206);assert.equal(headers['Content-Range'],'bytes 2-5/10');assert.equal(headers['Content-Length'],'4');assert.equal(Buffer.concat(chunks).toString(),'2345');
});
test('Niche rejects non-audio responses, invalid byte ranges and arbitrary track URLs',async()=>{
 const music=createNicheMusic({request:async()=>new Response('<html>error</html>',{headers:{'Content-Type':'text/html'}})}),res={setHeader(){},end(){}};
 await assert.rejects(music.audio({headers:{}},res,row.id,row),/could not start/);
 await assert.rejects(music.audio({headers:{}},res,'https://evil.test',row),/Invalid/);
 await music.audio({headers:{range:'bytes=-100'}},res,row.id,row);assert.equal(res.statusCode,416);
});
