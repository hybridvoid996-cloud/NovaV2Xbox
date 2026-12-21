import test from 'node:test';
import assert from 'node:assert/strict';
import {createQueueAdmission} from '../Public/src/queue-admission.mjs';
test('initial failure never grants admission and the next request still joins',()=>{
 const q=createQueueAdmission();assert.equal(q.canEnter(),false);assert.equal(q.action(),'queueJoin');
 // A failed request has no server response to accept.
 assert.equal(q.canEnter(),false);assert.equal(q.action(),'queueJoin');
 q.accept({state:'waiting',revision:1},q.generation);assert.equal(q.canEnter(),false);assert.equal(q.action(),'queueBeat');
});
test('only confirmed active responses grant a bounded lease',()=>{
 let at=100;const q=createQueueAdmission({now:()=>at,leaseMs:150000});
 q.accept({state:'active',revision:1},q.generation);assert.equal(q.canEnter(),true);
 at+=149999;assert.equal(q.canEnter(),true);at++;assert.equal(q.canEnter(),false);
 q.accept({state:'active',revision:2},q.generation);assert.equal(q.canEnter(),true);
 q.accept({state:'waiting',revision:3},q.generation);assert.equal(q.canEnter(),false);
});
test('account switches reject delayed admission from the previous account',()=>{
 const q=createQueueAdmission(),old=q.generation;q.accept({state:'active',revision:9},old);
 q.reset();assert.equal(q.canEnter(),false);assert.equal(q.action(),'queueJoin');
 assert.equal(q.accept({state:'active',revision:10},old),false);assert.equal(q.canEnter(),false);
 q.accept({state:'waiting',revision:11},q.generation);assert.equal(q.canEnter(),false);
});
test('lost leases rejoin and stale responses cannot override waiting',()=>{
 const q=createQueueAdmission();q.accept({state:'none',revision:2},q.generation);assert.equal(q.action(),'queueJoin');
 q.accept({state:'waiting',revision:4},q.generation);assert.equal(q.accept({state:'active',revision:3},q.generation),false);assert.equal(q.canEnter(),false);
 assert.equal(q.accept({state:'unexpected'},q.generation),false);
});

test('pending approval revokes an earlier lease and approval can later join a fresh queue',()=>{const q=createQueueAdmission();q.accept({state:'active',revision:99},q.generation);assert.equal(q.canEnter(),true);assert.equal(q.accept({state:'approval',revision:0},q.generation),true);assert.equal(q.canEnter(),false);assert.equal(q.action(),'queueJoin');assert.equal(q.accept({state:'waiting',revision:1},q.generation),true);assert.equal(q.canEnter(),false)});
