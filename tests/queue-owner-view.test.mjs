import test from 'node:test';import assert from 'node:assert/strict';
import {ownerQueueView,queueActivity} from '../Public/src/queue-owner-view.mjs';
test('live owner snapshots preserve capacity, positions and owner exemptions',()=>{
 const v=ownerQueueView({config:{max:1,enabled:true},active:{owner:{name:'Owner',staff:true,since:1,tabs:{a:1}},a:{name:'Player',since:2,tabs:{b:1}}},waiting:{c:{name:'Third',order:3},b:{name:'Second',order:2}}},'owner');assert.equal(v.state,'active');assert.equal(v.online,1);assert.equal(v.max,1);assert.deepEqual(v.waitingList.map(p=>p.uid),['b','c']);assert.equal(v.waitingList[0].position,1);
});
test('activity labels use shared activity and do not invent a game for private activity',()=>{
 assert.equal(queueActivity({activity:'Nova Hoops',activityKind:'game'}),'Playing Nova Hoops');assert.equal(queueActivity({activity:'Discord',activityKind:'app'}),'Using Discord');assert.equal(queueActivity({activity:'A show',activityKind:'movie'}),'Watching A show');assert.equal(queueActivity({}),'On Nova');
});
