import test from 'node:test';import assert from 'node:assert/strict';
import {robloxEntitlement,robloxDayWindow,ROBLOX_OPEN_DAY as DAY,robloxControl} from '../server/roblox-entitlements.mjs';
test('scheduled days and subscriptions cannot grant access; only an explicit owner public opening can',()=>{
 for(const config of [{},{publicMode:'scheduled',start:0,end:9999999999999}])for(const now of [DAY.start,DAY.end]){const access=robloxEntitlement({role:'member',config,now,subscription:{until:now+99999}});assert.equal(access.allowed,false);assert.equal(access.publicOpen,false);assert.equal(access.price,0)}
 for(const role of ['owner','admin','moderator','RobloxAccess'])assert.equal(robloxEntitlement({role,now:DAY.end}).allowed,true);
 assert.equal(robloxEntitlement({role:'RobloxAccess',now:100,config:{paused:true}}).allowed,false);assert.equal(robloxEntitlement({role:'owner',now:100,config:{paused:true}}).allowed,true);assert.equal(robloxEntitlement({role:'RobloxAccess',now:100,kickUntil:200}).allowed,false);
});
test('old subscription requests cannot charge coins or grant access',async()=>{await assert.rejects(robloxControl({db:{ref(){throw Error('No database writes allowed')}},uid:'u',role:'member',action:'robloxSubscribe',b:{confirm:true},now:100}),/payments are disabled/)});
test('members cannot manage sessions or change public access',async()=>{
 for(const action of ['robloxAdminStatus','robloxAdminSave','robloxAdminKick'])await assert.rejects(robloxControl({db:{},uid:'u',role:'member',action,b:{},now:1}),/Only owners/);
});

test('owner kick protects owner accounts and records a five-minute suspension',async()=>{const values={'novaChatV2/roles/target':'member'},get=p=>values[p]??null,db={ref:p=>({get:async()=>({val:()=>get(p)}),set:async v=>{values[p]=v},push:async()=>{}})};await robloxControl({db,uid:'owner',role:'owner',action:'robloxAdminKick',b:{uid:'target'},now:500,isProtectedOwner:()=>false});assert.deepEqual(values['novaControl/robloxKicks/target'],{at:500,until:300500});values['novaChatV2/roles/target']='owner';await assert.rejects(robloxControl({db,uid:'owner',role:'owner',action:'robloxAdminKick',b:{uid:'target'},now:600,isProtectedOwner:()=>false}),/protected/);});

test('explicit public opening restores members and closing returns to role access without payments',()=>{const member={role:'member',now:100};assert.equal(robloxEntitlement({...member,config:{publicMode:'open'}}).allowed,true);assert.equal(robloxEntitlement({...member,config:{publicMode:'open',paused:true}}).allowed,false);assert.equal(robloxEntitlement({...member,config:{publicMode:'closed'}}).allowed,false);assert.equal(robloxEntitlement({...member,role:'RobloxAccess',config:{publicMode:'closed'}}).allowed,true)});

test('owner public toggle persists the requested mode and updates the availability signal',async()=>{const values={},db={ref:p=>({set:async v=>values[p]=v,push:async()=>{}})};for(const publicMode of ['open','closed']){await robloxControl({db,uid:'owner',role:'owner',action:'robloxAdminSave',b:{publicMode,paused:false},now:123});assert.equal(values['novaControl/robloxPolicy/config'].publicMode,publicMode);assert.equal(values['novaControl/robloxAvailability'].updatedAt,123)}});
