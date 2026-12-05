import test from 'node:test';
import assert from 'node:assert/strict';
import {ownerCommand} from '../Public/content/schedule-i/nova-owner.mjs';
test('game tools fail closed for missing, member, and truthy unverified roles',()=>{
  for(const role of [false,null,undefined,'owner','true',1])assert.equal(ownerCommand(role,'heal'),null);
});
test('expanded controls validate roles, bounded selections and exact money amounts',()=>{
  for(const action of ['catalog','fly:on','fly:off','cash:1000','bank:100000','item:0','teleport:9999','bring:12','own:1']){
    assert.equal(ownerCommand(true,action),'nova:'+action);
    assert.equal(ownerCommand(false,action),null);
  }
  for(const action of ['cash:999999999','item:-1','item:10000','item:1;give cash','fly:yes','own:01','teleport:NaN'])assert.equal(ownerCommand(true,action),null);
});
test('owner game commands use a fixed allowlist',()=>{
  assert.equal(ownerCommand(true,'heal'),'sethealth 100');
  assert.equal(ownerCommand(true,'speed2'),'setmovespeed 2');
  for(const action of ['sethealth 999','heal;settime 0','__proto__','constructor',''])assert.equal(ownerCommand(true,action),null);
});
