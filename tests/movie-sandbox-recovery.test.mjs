import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {isMovieSandboxRefusal,sandboxFallbackRoutes} from '../Public/src/movie-sandbox-recovery.mjs';
import {brandMovieResponse} from '../Public/src/movie-proxy-brand.mjs';
import {moviePlayerMessage} from '../Public/src/movie-player-message.mjs';

test('explicit sandbox refusals are distinguished from titles and ordinary loading errors',()=>{
 for(const message of ['Please remove sandbox attributes from the iframe tag to play this video.','Video playback is not supported in a sandboxed iframe.','This player does not work in a sandboxed iframe.','Sandbox is not allowed','Sandbox detected'])assert(isMovieSandboxRefusal(message),message);
 for(const message of ['Sandbox','A documentary about iframe sandbox attributes.','Loading from Server 21','Failed to load subtitles'])assert(!isMovieSandboxRefusal(message),message);
});
test('refused Cno route skips to verified players with the exact title and episode preserved',()=>{
 const routes=['https://cno.to/watch/show/2190/29/1','https://cinejoy.pk/watch/tv/2190/29/1','https://vidlink.pro/tv/2190/29/1','https://vidsrc.su/embed/tv/2190/29/1','https://player.vidzee.wtf/embed/tv/2190/29/1'];
 const next=sandboxFallbackRoutes(routes,routes[0]);assert.deepEqual(next,[routes[3],routes[4],routes[2],routes[1]]);assert(routes.every(url=>url.endsWith('/2190/29/1')));assert.deepEqual(sandboxFallbackRoutes([routes[0]],routes[0]),[]);
});
test('nested refusal produces a distinct current-session signal without removing sandbox protection',async()=>{
 const response=await brandMovieResponse({status:200,headers:[['content-type','text/html']],body:''},{session:'current'}),events=[];
 const document={body:{innerText:'Please remove sandbox attributes from the iframe tag to play this video.'},title:'Player',querySelectorAll:()=>[],addEventListener(){}};
 runInNewContext([...response.body.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1],{window:{},parent:{postMessage:event=>events.push(event)},document,addEventListener(){},setInterval(){},HTMLMediaElement:class{}});
 assert.equal(events[0].novaAction,'novaMovieSandboxBlocked');assert.equal(events[0].token,'current');
 const source={};assert.equal(moviePlayerMessage({source,data:events[0]},source,'current'),events[0]);assert.equal(moviePlayerMessage({source,data:events[0]},source,'old'),null);assert.equal(moviePlayerMessage({source:{},data:events[0]},source,'current'),null);
 assert(!response.body.includes('removeAttribute("sandbox")'));
});
