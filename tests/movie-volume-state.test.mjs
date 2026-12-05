import test from 'node:test';import assert from 'node:assert/strict';
import {createMovieVolumeState} from '../Public/src/movie-volume-state.mjs';
test('repeated Home mixer messages preserve the users player volume',()=>{
 const state=createMovieVolumeState();assert.equal(state.parent(1),true);
 state.local(.25);for(let i=0;i<5;i++)assert.equal(state.parent(1),false);
 assert.equal(state.value,.25);assert.equal(state.parent(.6),true);assert.equal(state.value,.6);
});
test('mute and unmute updates remain bounded and invalid messages are ignored',()=>{
 const state=createMovieVolumeState();state.local(0);assert.equal(state.value,0);state.local(.4);assert.equal(state.value,.4);
 assert.equal(state.parent(NaN),false);assert.equal(state.value,.4);assert.equal(state.local(4),1);assert.equal(state.local(-2),0);
});
