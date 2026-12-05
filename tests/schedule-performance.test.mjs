import test from 'node:test';
import assert from 'node:assert/strict';
import {shouldOfferLighterSettings} from '../Public/content/schedule-i/nova-performance.mjs';
test('performance advice requires sustained slow visible frames',()=>{
 assert.equal(shouldOfferLighterSettings({seconds:3,frames:12}),false);
 assert.equal(shouldOfferLighterSettings({seconds:12,frames:240}),true);
 assert.equal(shouldOfferLighterSettings({seconds:12,frames:360}),false);
 assert.equal(shouldOfferLighterSettings({seconds:12,frames:60,hidden:true}),false);
});
