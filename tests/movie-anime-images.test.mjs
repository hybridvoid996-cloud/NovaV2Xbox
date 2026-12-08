import test from 'node:test';import assert from 'node:assert/strict';
import {readAnimeImage} from '../Public/src/movie-anime-images.mjs';
test('anime stills follow the provider cover redirect through the same image connection',async()=>{
 const calls=[];const transport={async init(){},async request(url){calls.push(url.href);return calls.length===1?{status:302,headers:[['location','/api/anime/cover?key='+'a'.repeat(64)]]}:{status:200,headers:[['content-type','image/jpeg']],body:new Uint8Array([1,2,3])}}};
 const blob=await readAnimeImage(transport,'https://anipm.pk/api/anime/art/still/97940/1');assert.equal(blob.type,'image/jpeg');assert.equal(blob.size,3);assert.equal(calls.length,2);assert.match(calls[1],/anipm.pk\/api\/anime\/cover/);
});
test('image recovery rejects external redirect targets, error pages and oversized images',async()=>{
 for(const response of [{status:302,headers:[['location','https://evil.test/private']]},{status:200,headers:[['content-type','text/html']],body:'<html>error</html>'},{status:200,headers:[['content-type','image/jpeg'],['content-length','4000000']]}])await assert.rejects(readAnimeImage({async init(){},async request(){return response}},'https://anipm.pk/api/anime/art/still/97940/1'));
});
