import test from 'node:test';import assert from 'node:assert/strict';
import {robloxBrowserCandidates,findRobloxBrowser} from '../Public/src/roblox-browser-launch.mjs';
test('local Home previews can reach the verified player without redirecting public sites to localhost',()=>{
 assert.deepEqual(robloxBrowserCandidates('http://localhost:8780/home.html'),['http://localhost:8780/blox/','http://localhost:8783/blox/']);
 assert.deepEqual(robloxBrowserCandidates('https://nova.example/home.html'),['https://nova.example/blox/']);
 assert.deepEqual(robloxBrowserCandidates('http://localhost:8783/home.html'),['http://localhost:8783/blox/']);
});
test('a missing local route falls back to the ready player',async()=>{
 const calls=[];const result=await findRobloxBrowser('http://localhost:8780/home.html',async url=>{calls.push(url.href);return url.port==='8783'?Response.json({ready:true}):new Response('Not found',{status:404})});
 assert.equal(result,'http://localhost:8783/blox/');assert.equal(calls.length,2);
});
test('an unavailable package or HTML fallback never produces a launch destination',async()=>{
 assert.equal(await findRobloxBrowser('https://nova.example/',async()=>Response.json({ready:false})),null);
 assert.equal(await findRobloxBrowser('https://nova.example/',async()=>new Response('<html>Home</html>')),null);
});
