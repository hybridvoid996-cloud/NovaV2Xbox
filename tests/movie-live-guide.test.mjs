import test from 'node:test';
import assert from 'node:assert/strict';
import {liveChannelName,liveFallback,guideCategory} from '../Public/src/movie-live-guide.mjs';
test('alternate live sources preserve the channel rather than switching to unrelated content',()=>{const current={id:'a',name:'BBC News (720p)'},channels=[current,{id:'b',name:'BBC News HD',source:'YouShows'},{id:'c',name:'BBC World',source:'YouShows'}];assert.equal(liveChannelName(current.name),'bbcnews');assert.equal(liveFallback(current,channels,new Set(['a'])).id,'b');assert.equal(liveFallback(current,channels,new Set(['a','b'])),undefined)});
test('fallback avoids verification-gated Watched sessions',()=>{assert.equal(liveFallback({id:'a',name:'News'},[{id:'b',name:'News',source:'Watched'}],new Set()),undefined)});
test('guide groups compound provider categories into useful sections',()=>{assert.equal(guideCategory('Sports & Outdoors','sports'),true);assert.equal(guideCategory('Animation;Kids','kids'),true);assert.equal(guideCategory('Business;News','news'),true);assert.equal(guideCategory('News','movies'),false);assert.equal(guideCategory('Crime',''),true)});
