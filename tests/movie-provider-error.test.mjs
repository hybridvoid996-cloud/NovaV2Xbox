import test from 'node:test';
import assert from 'node:assert/strict';
import {isMovieProviderError} from '../Public/src/movie-provider-error.mjs';
test('recognizes provider deployment and soft 404 pages',()=>{
 for(const text of ['404: NOT_FOUND Code: DEPLOYMENT_NOT_FOUND','404 This page could not be found.','This deployment could not be found. Vercel','404 This page does not exist','Playback Error No available servers found. Please try again later.'])assert.equal(isMovieProviderError(text),true,text);
});
test('ordinary titles, descriptions and missing optional resources are not player failures',()=>{
 for(const text of ['404','Buddy','Page not found in the diary of a missing person','Failed to load comments','No subtitles found','The available players','Vercel'])assert.equal(isMovieProviderError(text),false,text);
});

test('blocked and removed upstream players are recognized without confusing ordinary titles',()=>{
 assert(isMovieProviderError('Sorry, you have been blocked. Cloudflare Ray ID: example'));
 assert(isMovieProviderError("We can't find the file you are looking for. Error Code: 410"));
 assert(!isMovieProviderError('Sorry, you have been blocked'));
 assert(!isMovieProviderError('Error Code: 410'));
});

test('visible stream fetch failures request recovery without treating unrelated text as a failure',()=>{
 assert(isMovieProviderError('Playback Error: Failed to fetch the video stream.'));
 assert(isMovieProviderError('Failed to fetch. Try again or switch server.'));
 assert(!isMovieProviderError('Failed to fetch comments'));
});

test('an explicit unable-to-play media failure advances to another provider',()=>{assert.equal(isMovieProviderError('INITIALIZING Andromeda / Source 01 Unable to play media.'),true)});

test('Cinezo no-source failures trigger recovery instead of an endless loader',()=>{assert.equal(isMovieProviderError('No working sources found Please try again in a moment'),true);});

test('sandbox rejection is a provider failure, not an ordinary title',()=>{
 assert(isMovieProviderError('Please remove sandbox attributes from the iframe tag to play this video.'));
 assert(isMovieProviderError('Video playback is not supported in a sandboxed iframe.'));
 assert(!isMovieProviderError('Sandbox', 'Sandbox'));
 assert(!isMovieProviderError('A documentary about iframe sandbox attributes.'));
});

test('recognizes a real upstream Cloudflare outage without confusing movie dialogue',()=>{assert(isMovieProviderError('Web server is down Error code 521 Cloudflare Host Error'));assert(!isMovieProviderError('The web server is down in this scene'));});
