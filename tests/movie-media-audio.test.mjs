import test from 'node:test';import assert from 'node:assert/strict';
import {applyMovieDocumentVolume,movieEndTime,movieMixerVolumeMessage} from '../Public/src/movie-media-audio.mjs';
test('volume updates video, separate audio and nested provider documents without postMessage',()=>{
 const video={volume:1,muted:false},audio={volume:1,muted:false},nestedVideo={volume:1,muted:false};
 const child={documentElement:{dataset:{}},querySelectorAll:s=>s==='video,audio'?[nestedVideo]:[]};
 const doc={documentElement:{dataset:{}},querySelectorAll:s=>s==='video,audio'?[video,audio]:[{contentDocument:child}]};
 applyMovieDocumentVolume(doc,.2);
 for(const media of [video,audio,nestedVideo])assert.equal(media.volume,.2);
 assert.equal(doc.documentElement.dataset.novaMovieVolume,'0.2');assert.equal(child.documentElement.dataset.novaMovieVolume,'0.2');
 applyMovieDocumentVolume(doc,0);assert.equal(audio.muted,true);applyMovieDocumentVolume(doc,.6);assert.equal(audio.muted,false);assert.equal(nestedVideo.volume,.6);
});
test('a looping frame tree or inaccessible nested document does not break volume changes',()=>{
 const media={volume:1,muted:false},doc={documentElement:{dataset:{}}};doc.querySelectorAll=s=>s==='video,audio'?[media]:[{contentDocument:doc},{get contentDocument(){throw Error('cross-origin')}}];
 applyMovieDocumentVolume(doc,.35);assert.equal(media.volume,.35);
});
test('end time uses remaining duration and playback speed, including midnight',()=>{
 const now=Date.parse('2026-11-22T22:28:00Z');
 assert.equal(movieEndTime({duration:2400,now}),Date.parse('2026-11-22T23:08:00Z'));
 assert.equal(movieEndTime({duration:2400,currentTime:600,playbackRate:2,now}),Date.parse('2026-11-22T22:43:00Z'));
 assert.equal(movieEndTime({duration:7200,now}),Date.parse('2026-11-23T00:28:00Z'));
 assert.equal(movieEndTime({duration:Infinity,now}),null);
 assert.equal(movieEndTime({duration:NaN,now}),null);
});
test('only the actual same-origin movie frame can update the Home sound mixer',()=>{
 const source={},frames=[{src:'https://nova.example/novamovies.html',contentWindow:source}],event={origin:'https://nova.example',source,data:{novaAction:'novaMovieVolumeChanged',volume:.3}};
 assert.equal(movieMixerVolumeMessage(event,frames,'https://nova.example'),.3);
 assert.equal(movieMixerVolumeMessage({...event,source:{}},frames,'https://nova.example'),null);
 assert.equal(movieMixerVolumeMessage({...event,origin:'https://provider.example'},frames,'https://nova.example'),null);
 assert.equal(movieMixerVolumeMessage({...event,data:{...event.data,volume:NaN}},frames,'https://nova.example'),null);
});
