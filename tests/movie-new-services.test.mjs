import test from 'node:test';
import assert from 'node:assert/strict';
import {newMovieServiceRoutes,movieProviderLabel,movieSelectableRoutes} from '../Public/src/movie-playback-routes.mjs';
test('NovaShow uses its declared VaPlayer embed; Flaxfer receives the exact movie or episode',()=>{
 assert.deepEqual(newMovieServiceRoutes({type:'movie',id:'771'}),['https://vaplayer.ru/embed/movie/771','https://flaxfer.lol/watch?type=movie&id=771']);
 assert.deepEqual(newMovieServiceRoutes({type:'tv',id:'246',season:2,episode:3}),['https://vaplayer.ru/embed/tv/246/2/3','https://flaxfer.lol/watch?type=tv&id=246&s=2&e=3']);
 assert.deepEqual(newMovieServiceRoutes({type:'anime',id:'21'}),[]);assert.throws(()=>newMovieServiceRoutes({type:'movie',id:'../bad'}));
 const routes=movieSelectableRoutes({type:'movie',id:'771'});assert.equal(routes.filter(url=>url.includes('vaplayer.ru')).length,1);assert.equal(routes.filter(url=>url.includes('flaxfer.lol')).length,1);
 assert.equal(movieProviderLabel(routes.find(url=>url.includes('vaplayer.ru'))),'NovaShow');assert.equal(movieProviderLabel('https://flaxfer.lol/watch'),'Flaxfer (experimental)');
});
