import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {robloxPlace,robloxGameURL,robloxImage} from '../Public/src/roblox-shell-data.mjs';
import {prepareRobloxHost,prepareRobloxPlayer} from '../server/roblox-host-shell.mjs';

test('game join preserves browser transport negotiation instead of requesting desktop capabilities',()=>{
 const source='async function robloxJson(){}\nfunction join(out){out.set("rbx-user-agent", "Roblox/Darwin");}\nboot().catch(console.error);';
 const result=prepareRobloxHost(source),body=result.match(/function join\(out\)\{([^\n]+)\}/)[1];
 const apply=new Function('out',body);
 for(const value of ['Roblox/Web 0.749.0.7491426 Desktop Browser/Chrome','Roblox/Web 0.749 Desktop Browser/Edge']){const headers=new Map([['rbx-user-agent',value]]);apply(headers);assert.equal(headers.get('rbx-user-agent'),value)}
 const legacy=new Map();apply(legacy);assert.equal(legacy.get('rbx-user-agent'),'Roblox/Darwin');
 assert.equal(result.includes('rbxTransportCapabilities ='),false);
});
test('only real Roblox HTTPS game links and safe numeric IDs can launch',()=>{
 assert.equal(robloxPlace('189707'),'189707');assert.equal(robloxPlace('https://www.roblox.com/games/189707/Survival'),'189707');
 for(const value of ['https://roblox.com.evil.test/games/123','javascript:alert(1)','http://roblox.com/games/123','-12','https://example.com/123'])assert.equal(robloxPlace(value),null);
 assert.equal(robloxGameURL('189707'),'/blox/?placeId=189707&gameProxy=1');assert.throws(()=>robloxGameURL('invalid'));
});
test('profile artwork accepts Roblox CDNs and rejects unsafe URLs',()=>{
 assert.equal(robloxImage('https://tr.rbxcdn.com/abc'),'https://tr.rbxcdn.com/abc');assert.equal(robloxImage('data:text/html,abc'),'');assert.equal(robloxImage('https://rbxcdn.com.evil.test/a'),'');
});
test('library mode preserves the engine boot and exports only the launcher integration',()=>{
 const result=prepareRobloxHost('async function robloxJson(){}\nfunction showLauncher() {\n}\nboot().catch(console.error);');
 assert.match(result,/if \(!new URL\(import.meta.url\).searchParams.has\("library"\)\) boot\(\)/);
 assert.match(result,/location.replace\("\/roblox.html"\)/);assert.match(result,/export async function connectRobloxSession/);
 assert.throws(()=>prepareRobloxHost('unknown engine version'));
});
test('leaving a game returns to Nova Roblox instead of closing the tab',()=>{
 const result=prepareRobloxPlayer('d.reason==="leave"?(window.close(),window.location.replace("about:blank")):handleError()');
 assert.match(result,/window.location.replace\("\/roblox.html"\)/);assert.ok(!result.includes('window.close()'));assert.ok(result.includes('handleError()'));
});
test('custom sign-in fields use appropriate browser autofill and do not log credentials',async()=>{
 const html=await readFile(new URL('../Public/roblox.html',import.meta.url),'utf8');
 assert.match(html,/id="rb-token" type="password" autocomplete="off"/);
 assert.match(html,/id="rb-password" type="password" autocomplete="current-password"/);
 assert.match(html,/id="rb-email-code" autocomplete="one-time-code"/);
 const client=await readFile(new URL('../Public/src/roblox-shell.mjs',import.meta.url),'utf8');
 assert.ok(!/console\.(?:log|error|warn)\(/.test(client));assert.ok(client.includes("localStorage.setItem('nova.roblox.recent.'+account.id"));
});

test('signup completion ignores the original session and validates a new account before returning',async()=>{
 const source=`const document={getElementById:()=>null};let candidate='test-original',userId=10;export const removed=[];const localStorage={getItem:()=>null,setItem(){},removeItem:key=>removed.push(key)};const MANUAL_KEY='manual',SESSION_CHECK='authenticated';const proxySession=async()=>candidate;let stored='test-saved';const trySession=async value=>{stored=value;return true};const savedSession=()=>stored;const storeSession=value=>stored=value;export function storedSession(){return stored}const sessionAccepted=async()=>true;const forgetSession=()=>{};const upstream=()=>{};const searchGames=()=>{};async function robloxJson(){return {id:userId}}function boot(){return Promise.resolve()}export function change(value,id){candidate=value;userId=id}boot().catch(()=>{});`;
 const mod=await import('data:text/javascript;base64,'+Buffer.from(prepareRobloxHost(source)).toString('base64'));
 const completed=await mod.prepareRobloxSignup(10);assert.equal(await completed(),false);
 mod.change('test-rotated',10);assert.equal(await completed(),false);assert.equal(mod.storedSession(),'test-saved');
 mod.change('test-new-account',20);assert.equal(await completed(),true);assert.deepEqual(mod.removed,['manual']);assert.equal(mod.storedSession(),'test-new-account');
});

test('ordinary sign-in completion waits for a changed Roblox session rather than accepting a saved account',async()=>{
 const source=`const document={getElementById:()=>null};let candidate='old';const localStorage={getItem:()=>null,setItem(){},removeItem(){}};const MANUAL_KEY='manual',SESSION_CHECK='authenticated';const proxySession=async()=>candidate;const savedSession=()=> 'old';const storeSession=()=>{};let reads=0;const trySession=async()=>{reads++;return true};const sessionAccepted=async()=>true;const forgetSession=()=>{};const upstream=()=>{};const searchGames=()=>{};async function robloxJson(){return {id:10}}function boot(){return Promise.resolve()}export function change(){candidate='new'}export function readCount(){return reads}boot().catch(()=>{});`;
 const mod=await import('data:text/javascript;base64,'+Buffer.from(prepareRobloxHost(source)).toString('base64'));
 const check=await mod.prepareRobloxSignup();assert.equal(await check(),false);assert.equal(mod.readCount(),0);mod.change();assert.equal(await check(),true);assert.equal(mod.readCount(),1);
});
