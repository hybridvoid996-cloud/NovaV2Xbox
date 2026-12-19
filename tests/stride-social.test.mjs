import test from 'node:test';
import assert from 'node:assert/strict';
import {live,timeLeft,friendState} from '../Public/stride/social.mjs';

const now=1_700_000_000_000;
test('invites run out after two minutes',()=>{
 assert.equal(live({at:now-119000},now),true);
 assert.equal(live({at:now-120000},now),false);
 assert.equal(live(undefined,now),false);
 assert.equal(timeLeft(now,now),'2:00');
 assert.equal(timeLeft(now-55000,now),'1:05');
 assert.equal(timeLeft(now-500000,now),'0:00');
});
test('friends are sorted by whether they can play now',()=>{
 const online={online:true,updatedAt:now-1000};
 assert.equal(friendState({...online,activityId:'nova-royale'},false,now).state,'royale');
 assert.deepEqual(friendState({...online,activity:'Nova Music'},false,now),{rank:1,state:'online',text:'Nova Music'});
 assert.equal(friendState(online,false,now).text,'Online');
 assert.equal(friendState(online,true,now).state,'offline');
 assert.equal(friendState({online:true,updatedAt:now-200000},false,now).state,'offline');
 assert.equal(friendState(undefined,false,now).state,'offline');
});
