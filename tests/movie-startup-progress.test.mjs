import test from 'node:test';
import assert from 'node:assert/strict';
import {createMovieStartupProgress} from '../Public/src/movie-startup-progress.mjs';
test('repeated player resources cannot extend startup while real advances can',()=>{
 let resets=0;const messages=[];const update=createMovieStartupProgress(()=>resets++,m=>messages.push(m));
 assert.equal(update(1,'connected'),true);
 for(let i=0;i<50;i++)assert.equal(update(1,'background request'),false);
 assert.equal(update(2,'player'),true);
 assert.equal(update(1,'late frame'),false);
 assert.equal(update(4,'stream'),true);
 assert.equal(resets,3);assert.deepEqual(messages,['connected','player','stream']);
});
