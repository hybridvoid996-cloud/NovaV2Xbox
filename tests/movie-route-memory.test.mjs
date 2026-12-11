import test from 'node:test';
import assert from 'node:assert/strict';
import {createMovieRouteMemory} from '../Public/src/movie-route-memory.mjs';
test('confirmed title route goes first while all fallbacks remain and other titles stay independent',()=>{
 const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},memory=createMovieRouteMemory(storage,()=>100);
 const routes=['first','second','third'];memory.remember('movie:1','second');
 assert.deepEqual(memory.order('movie:1',routes),['second','first','third']);
 assert.deepEqual(memory.order('movie:2',routes),routes);
 assert.deepEqual(memory.order('movie:1',['new']),['new']);
});
test('old results expire and unavailable browser storage does not block playback',()=>{
 let at=0,value;const memory=createMovieRouteMemory({getItem:()=>value,setItem:(k,v)=>value=v},()=>at);
 memory.remember('title','second');at=8*86400000;assert.deepEqual(memory.order('title',['first','second']),['first','second']);
 const blocked=createMovieRouteMemory({getItem(){throw Error()},setItem(){throw Error()}});blocked.remember('title','second');assert.deepEqual(blocked.order('title',['first','second']),['first','second']);
});
function memoryFixture(){const values=new Map();return createMovieRouteMemory({getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},()=>100)}
test('next episode and season use the confirmed show provider with fresh episode URLs',()=>{
 const memory=memoryFixture(),show={type:'tv',id:2190,season:29,episode:1};
 memory.remember('tv:2190:29:1','https://framextv.xyz/embed/tv/2190/29/1',show);
 const routes=['https://cno.to/watch/show/2190/29/2','https://framextv.xyz/embed/tv/2190/29/2'];
 assert.deepEqual(memory.order('tv:2190:29:2',routes,{...show,episode:2}),[routes[1],routes[0]]);
 const nextSeason=routes.map(url=>url.replace('/29/2','/30/1'));
 assert.equal(memory.order('tv:2190:30:1',nextSeason,{...show,season:30,episode:1})[0],nextSeason[1]);
 assert.deepEqual(memory.order('tv:another:1:1',routes,{...show,id:1}),routes);
});
test('confirmed fallback becomes the next episode preference without dropping recovery routes',()=>{
 const memory=memoryFixture(),item={type:'tv',id:1};
 memory.remember('tv:1:1:1','https://cno.to/watch/show/1/1/1',item);
 memory.remember('tv:1:1:2','https://vidsrc.su/embed/tv/1/1/2',item);
 const routes=['https://cno.to/watch/show/1/1/3','https://framextv.xyz/embed/tv/1/1/3','https://vidsrc.su/embed/tv/1/1/3'];
 assert.deepEqual(memory.order('tv:1:1:3',routes,item),[routes[2],routes[0],routes[1]]);
 assert.deepEqual(memory.order('tv:1:1:4',routes.slice(0,2),item),routes.slice(0,2));
});
test('anime provider survives episode changes and host aliases while sub and dub remain independent',()=>{
 const memory=memoryFixture(),item={type:'anime',id:7,audio:'dub'};
 memory.remember('anime:7:1:1','https://ani.pm/ani/show/episode-1?lang=dub',item);
 const routes=['https://hianime.ms/watch-show-episode-2-x?lang=dub','https://anipm.pk/ani/show/episode-2?lang=dub'];
 assert.equal(memory.order('anime:7:1:2',routes,item)[0],routes[1]);
 assert.deepEqual(memory.order('anime:7:1:2',routes,{...item,audio:'sub'}),routes);
});
test('explicit selectable service is reused only after confirmed playback',()=>{
 const memory=memoryFixture(),item={type:'tv',id:2};
 const automatic=['https://cno.to/watch/show/2/1/2'],manual='https://watched.cx/tv/2?s=1&e=2',selectable=[...automatic,manual];
 assert.deepEqual(memory.order('tv:2:1:2',automatic,item,selectable),automatic);
 memory.remember('tv:2:1:1','https://watched.cx/tv/2?s=1&e=1',item);
 assert.deepEqual(memory.order('tv:2:1:2',automatic,item,selectable),[manual,...automatic]);
});
test('expired series preferences and corrupt storage do not interfere with startup',()=>{
 let at=100;const values=new Map(),memory=createMovieRouteMemory({getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)},()=>at),item={type:'tv',id:3};
 memory.remember('tv:3:1:1','https://framextv.xyz/embed/tv/3/1/1',item);at+=8*86400000;
 const routes=['https://cno.to/watch/show/3/1/2','https://framextv.xyz/embed/tv/3/1/2'];
 assert.deepEqual(memory.order('tv:3:1:2',routes,item),routes);
 values.set('nova-movie-working-providers-v1','[]');assert.deepEqual(memory.order('tv:3:1:2',routes,item),routes);
});
