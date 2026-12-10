import test from 'node:test';
import assert from 'node:assert/strict';
import {waitForOptionalModels} from '../Public/src/novaweed/startup-policy.mjs';

test('a stalled optional model cannot hold startup forever',async()=>{
 assert.equal(await waitForOptionalModels([new Promise(()=>{})],10),false);
});
test('downloaded models start immediately and failed optional art uses the built-in world',async()=>{
 assert.equal(await waitForOptionalModels([Promise.resolve(),Promise.reject(Error('offline'))]),true);
});
