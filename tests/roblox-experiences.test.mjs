import test from 'node:test';import assert from 'node:assert/strict';
import {createRobloxExperiences,robloxApproval} from '../Public/src/roblox-experiences.mjs';
test('cards use completed 768x432 artwork and actual game statistics with a shared cache',async()=>{
 const calls=[];const service=createRobloxExperiences(async url=>{calls.push(url);if(url.includes('thumbnails'))return {data:[{universeId:1,thumbnails:[{state:'Pending',imageUrl:'https://tr.rbxcdn.com/pending'},{state:'Completed',imageUrl:'https://tr.rbxcdn.com/768/432/real'}]}]};if(url.includes('/votes'))return {data:[{id:1,upVotes:90,downVotes:10}]};return {data:[{id:1,rootPlaceId:2,playing:120,name:'Real game',description:'Real description'}]}});
 const [game]=await service.enrich([{universeId:1,placeId:'2',icon:'https://tr.rbxcdn.com/icon'}]);assert.equal(game.thumbnail,'https://tr.rbxcdn.com/768/432/real');assert.equal(game.approval,90);assert.equal(game.players,120);assert.ok(calls[0].includes('size=768x432'));await service.enrich([{universeId:1,placeId:'2'}]);assert.equal(calls.length,3);
});
test('missing votes never become a fabricated rating',()=>{assert.equal(robloxApproval(undefined,undefined),null);assert.equal(robloxApproval(0,0),null);assert.equal(robloxApproval(3,1),75)});
