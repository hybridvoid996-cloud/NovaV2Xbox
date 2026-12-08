import test from 'node:test';import assert from 'node:assert/strict';
import {readAnimeImage,installAnimeImageRecovery,bindAnimeImageFallback,animeRecoveryArtwork} from '../Public/src/movie-anime-images.mjs';
import {mergeFreshAnimeEpisodes} from '../server/movie-catalog-backup.mjs';

test('older library covers and episode stills also recover through the image connection',async()=>{
 for(const url of ['https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/black-clover.png','https://img1.ak.crunchyroll.com/i/spire4-tmb/episode1.jpg']){let requested;const blob=await readAnimeImage({async init(){},async request(value){requested=value.href;return {status:200,headers:[['content-type','image/jpeg']],body:new Uint8Array([1,2])}}},url);assert.equal(requested,url);assert.equal(blob.size,2)}
 for(const url of ['https://s4.anilist.co/private','https://user@img1.ak.crunchyroll.com/i/spire4-tmb/1.jpg','https://evil.test/cover.jpg'])assert.throws(()=>animeRecoveryArtwork(url));
});
test('a late provider result replaces stale episode artwork while retaining missing metadata',()=>{
 const old=[{number:1,name:'Asta and Yuno',still:'https://img1.ak.crunchyroll.com/i/spire4-tmb/old.jpg',overview:'Original synopsis'}],fresh=[{number:1,name:'Episode 1',still:'https://anipm.pk/api/anime/art/still/97940/1'}];const result=mergeFreshAnimeEpisodes(old,fresh);assert.equal(result[0].still,fresh[0].still);assert.equal(result[0].name,'Asta and Yuno');assert.equal(result[0].overview,'Original synopsis');
});
test('anime stills follow the provider cover redirect through the same image connection',async()=>{
 const calls=[];const transport={async init(){},async request(url){calls.push(url.href);return calls.length===1?{status:302,headers:[['location','/api/anime/cover?key='+'a'.repeat(64)]]}:{status:200,headers:[['content-type','image/jpeg']],body:new Uint8Array([1,2,3])}}};
 const blob=await readAnimeImage(transport,'https://anipm.pk/api/anime/art/still/97940/1');assert.equal(blob.type,'image/jpeg');assert.equal(blob.size,3);assert.equal(calls.length,2);assert.match(calls[1],/anipm.pk\/api\/anime\/cover/);
});
test('a failed Nova cover image uses the approved anime proxy, with no direct provider URL on the image',async()=>{
 const previous=globalThis.location;globalThis.location={href:'https://nova.test/novamovies.html'};
 let failed,requests=0;const root={addEventListener(name,fn){failed=fn},removeEventListener(){}},image={tagName:'IMG',dataset:{},src:'https://nova.test/api/movies?op=image&url='+encodeURIComponent('https://ani.pm/api/anime/cover?key='+'b'.repeat(64)),isConnected:true,addEventListener(){},removeEventListener(){}};
 try{installAnimeImageRecovery(root,{connect:async()=>({transport:{async init(){},async request(){requests++;return {status:200,headers:[['content-type','image/jpeg']],body:new Uint8Array([1,2,3])}}}})});failed({target:image});await new Promise(r=>setImmediate(r));assert.equal(requests,1);assert.match(image.src,/^blob:/);URL.revokeObjectURL(image.src)}finally{globalThis.location=previous}
});
test('an old cover request cannot replace newly selected artwork',async()=>{
 let finish;const image={dataset:{},src:'https://nova.test/old',isConnected:true,addEventListener(){},removeEventListener(){}};
 const dispose=bindAnimeImageFallback(image,'https://ani.pm/api/anime/cover?key='+'c'.repeat(64),{connect:async()=>({transport:{async init(){},request:()=>new Promise(r=>finish=r)}})});const pending=image.onerror();await new Promise(r=>setImmediate(r));image.src='https://nova.test/new';finish({status:200,headers:[['content-type','image/jpeg']],body:new Uint8Array([1])});await pending;assert.equal(image.src,'https://nova.test/new');dispose();
});
test('image recovery rejects external redirect targets, error pages and oversized images',async()=>{
 for(const response of [{status:302,headers:[['location','https://evil.test/private']]},{status:200,headers:[['content-type','text/html']],body:'<html>error</html>'},{status:200,headers:[['content-type','image/jpeg'],['content-length','4000000']]}])await assert.rejects(readAnimeImage({async init(){},async request(){return response}},'https://anipm.pk/api/anime/art/still/97940/1'));
});
