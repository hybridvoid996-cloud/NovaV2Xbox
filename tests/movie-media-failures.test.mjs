import test from 'node:test';
import assert from 'node:assert/strict';
import {createMovieMediaFailures} from '../Public/src/movie-media-failures.mjs';
test('repeated denied video playlists report a source problem for the provider recovery status',()=>{
 const failed=createMovieMediaFailures(),url=new URL('https://media.example/1080/index.m3u8?token=private');
 assert.equal(failed(url,403),false);assert.equal(failed(url,403),true);
});
test('a working variant clears prior failures and optional assets do not trigger fallback',()=>{
 const failed=createMovieMediaFailures(),url=new URL('https://media.example/4k/index.m3u8');
 assert.equal(failed(url,404),false);assert.equal(failed(new URL('https://media.example/1080/index.m3u8'),200),false);
 assert.equal(failed(url,403),false);
 for(let i=0;i<5;i++)assert.equal(failed(new URL('https://media.example/thumbs.vtt'),403),false);
 assert.equal(failed(new URL('https://other.example/index.m3u8'),403),false);
});
