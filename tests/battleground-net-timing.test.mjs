import test from 'node:test';
import assert from 'node:assert/strict';
import {stateInterval,eventReceipt} from '../Public/src/battleground/net-timing.mjs';
test('crowded rooms retain 20Hz combat updates while idle traffic remains reduced',()=>{
 for(const peers of [1,6,7,14])assert.equal(stateInterval(peers,true),50);
 assert.equal(stateInterval(7,false),100);assert.equal(stateInterval(2,false),50);
});
test('out of order ring events do not lose hits or pay duplicates',()=>{
 const accept=eventReceipt();
 assert.equal(accept(10),true);assert.equal(accept(12),true);assert.equal(accept(11),true);
 assert.equal(accept(11),false);assert.equal(accept(12),false);
 assert.equal(accept(NaN),false);assert.equal(accept(0),false);
 for(let i=13;i<100;i++)assert.equal(accept(i),true);
 assert.equal(accept(10),false);assert.equal(accept(98),false);
});
