import test from 'node:test';import assert from 'node:assert/strict';
import {clearSearchData,isSearchStorageKey,isProxiedStore,isProxiedDirectory,clearSearchSessionStorage} from '../Public/src/search-data-reset.mjs';
test('only Search and proxy namespaces are selected, never Nova identity or game saves',()=>{
 for(const key of ['nova_search_history','nova-search-bookmarks-user','google.com@state','localhost:3000@state'])assert.equal(isSearchStorageKey(key),true,key);
 for(const key of ['nova_user','novaweed-save','novaweed-slot-1','firebase:authUser:key:app','nova_music_likes'])assert.equal(isSearchStorageKey(key),false,key);
 assert.equal(isProxiedStore('https://site.example@offline'),true);assert.equal(isProxiedStore('firebaseLocalStorageDb'),false);
});
test('all proxy host formats and actual Scramjet offline folder names are recognized',()=>{
 for(const key of ['[::1]:3000@token','intranet@session','127.0.0.1:8000@auth','accounts.site.example@user'])assert.equal(isSearchStorageKey(key),true,key);
 for(const name of ['https:--accounts-site-example','http:--localhost:8000','https:---legacy'])assert.equal(isProxiedDirectory(name),true,name);
 for(const name of ['novaweed-save','firebase','nova-ai-images'])assert.equal(isProxiedDirectory(name),false,name);
 const storage={'site.example@session':'remove',nova_user:'keep',removeItem(key){delete this[key]}};clearSearchSessionStorage(storage);assert.equal(storage['site.example@session'],undefined);assert.equal(storage.nova_user,'keep');
});
test('reset removes offline files from multiple websites and keeps native game folders',async()=>{
 const removed=[];const db={close(){},transaction(){const tx={objectStore:()=>({get(){const r={};queueMicrotask(()=>{r.result=null;r.onsuccess()});return r},put(){queueMicrotask(()=>tx.oncomplete())}})};return tx}};
 const env={localStorage:{},sessionStorage:{},indexedDB:{open(){const r={};queueMicrotask(()=>{r.result=db;r.onsuccess()});return r},databases:async()=>[]},navigator:{storage:{getDirectory:async()=>({async *entries(){yield ['https:--one-example',{}];yield ['https:--two-example',{}];yield ['novaweed-save',{}]},removeEntry:async name=>removed.push(name)})}}};
 assert.deepEqual(await clearSearchData(env),[]);assert.deepEqual(removed,['https:--one-example','https:--two-example']);
});
test('reset clears proxy persistence and publishes an empty cookie jar without deleting Nova data',async()=>{
 const removed=[],messages=[];let cookieRecord={cookies:'private fixture',updatedAt:Date.now()+100};
 const storage={nova_user:'keep','novaweed-save':'keep',nova_search_history:'remove','site.example@settings':'remove',removeItem(k){removed.push(k);delete this[k]}};
 const db={close(){},transaction(){const tx={objectStore:()=>({get(){const r={};queueMicrotask(()=>{r.result=cookieRecord;r.onsuccess()});return r},put(v){cookieRecord=v;queueMicrotask(()=>tx.oncomplete())}})};return tx}};
 const env={localStorage:storage,sessionStorage:{},indexedDB:{open(){const r={};queueMicrotask(()=>{r.result=db;r.onsuccess()});return r},databases:async()=>[{name:'https://site.example@db'},{name:'firebaseLocalStorageDb'}],deleteDatabase(name){removed.push(name);const r={};queueMicrotask(()=>r.onsuccess());return r}},caches:{keys:async()=>['https://site.example@cache','nova-game-cache'],delete:async name=>removed.push(name)},BroadcastChannel:class{postMessage(v){messages.push(v)}close(){}}};
 assert.deepEqual(await clearSearchData(env),[]);assert.equal(storage.nova_user,'keep');assert.equal(storage['novaweed-save'],'keep');assert.equal(cookieRecord.cookies,'{}');assert.ok(messages[0].updatedAt>0);assert.deepEqual(removed.sort(),['https://site.example@cache','https://site.example@db','nova_search_history','site.example@settings'].sort());
});
