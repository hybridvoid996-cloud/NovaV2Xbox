import test from 'node:test';
import assert from 'node:assert/strict';
import {cnoBrowserPlayerURL} from '../Public/src/movie-cno-browser.mjs';

test('Cno browser mode opens its real Player 2 through Nova Search, preserving identity',()=>{
 const entry=new URL(cnoBrowserPlayerURL({type:'tv',id:'246',season:2,episode:3},42.8),'https://nova.test');
 assert.equal(entry.origin,'https://nova.test');assert.equal(entry.pathname,'/search.html');
 const player=new URL(entry.searchParams.get('url'));assert.equal(player.origin,'https://vidfast.vc');assert.equal(player.pathname,'/tv/246/2/3');assert.equal(player.searchParams.get('startAt'),'42');assert.equal(player.searchParams.get('autoPlay'),'true');
 assert.equal(new URL(new URL(cnoBrowserPlayerURL({type:'movie',id:'771'}),'https://nova.test').searchParams.get('url')).pathname,'/movie/771');
});
test('browser mode cannot launch arbitrary addresses or mix anime identifiers with movie players',()=>{
 assert.equal(cnoBrowserPlayerURL({type:'anime',id:'21'}),null);
 assert.throws(()=>cnoBrowserPlayerURL({type:'movie',id:'../bad'}));
 assert(!cnoBrowserPlayerURL({type:'movie',id:'771'},Infinity).includes('startAt'));
});
