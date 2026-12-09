import test from 'node:test';import assert from 'node:assert/strict';
import {robloxEntitlement,robloxDayWindow,ROBLOX_OPEN_DAY as DAY,purchaseRobloxMonth,ROBLOX_MONTH_MS,robloxControl} from '../server/roblox-entitlements.mjs';
test('public day is exactly Dec 9 in New York, then expires without an owner action',()=>{
 const access=now=>robloxEntitlement({role:'member',now});assert.equal(access(DAY.start-1).allowed,false);assert.equal(access(DAY.start).allowed,true);assert.equal(access(DAY.end-1).allowed,true);assert.equal(access(DAY.end).allowed,false);
 assert.deepEqual(robloxDayWindow('2026-12-09'),DAY);assert.equal(robloxDayWindow('2027-03-14').end-robloxDayWindow('2027-03-14').start,23*3600000);assert.throws(()=>robloxDayWindow('2026-02-31'));
});
test('owner overrides, subscriptions, bans via pause and individual kicks preserve role boundaries',()=>{
 const base={role:'member',now:DAY.end};assert.equal(robloxEntitlement({...base,config:{publicMode:'open'}}).allowed,true);assert.equal(robloxEntitlement({...base,config:{publicMode:'closed'}}).allowed,false);
 for(const role of ['owner','admin','moderator','RobloxAccess'])assert.equal(robloxEntitlement({...base,role,config:{publicMode:'closed'}}).allowed,true);
 assert.equal(robloxEntitlement({...base,subscription:{until:DAY.end+1}}).allowed,true);assert.equal(robloxEntitlement({...base,subscription:{until:DAY.end}}).allowed,false);
 assert.equal(robloxEntitlement({...base,role:'admin',config:{paused:true}}).allowed,false);assert.equal(robloxEntitlement({...base,role:'owner',config:{paused:true}}).allowed,true);assert.equal(robloxEntitlement({...base,role:'RobloxAccess',kickUntil:DAY.end+1}).allowed,false);
});
test('monthly purchase is atomic, repeat safe and charges only Nova coins',()=>{
 const root={progress:{u:{coins:100000000}}},id='11111111-1111-4111-8111-111111111111';const sub=purchaseRobloxMonth(root,'u',id,1000);assert.equal(root.progress.u.coins,50000000);assert.equal(sub.until,1000+ROBLOX_MONTH_MS);purchaseRobloxMonth(root,'u',id,2000);assert.equal(root.progress.u.coins,50000000);purchaseRobloxMonth(root,'u','22222222-2222-4222-8222-222222222222',2000);assert.equal(root.progress.u.coins,0);assert.equal(root.robloxSubscriptions.u.until,1000+2*ROBLOX_MONTH_MS);const before=structuredClone(root);assert.throws(()=>purchaseRobloxMonth(root,'u','33333333-3333-4333-8333-333333333333',2000),/50,000,000/);assert.deepEqual(root,before);
});
test('members cannot manage sessions or change public access',async()=>{
 for(const action of ['robloxAdminStatus','robloxAdminSave','robloxAdminKick'])await assert.rejects(robloxControl({db:{},uid:'u',role:'member',action,b:{},now:1}),/Only owners/);
});

test('owner kick protects owner accounts and records a five-minute suspension',async()=>{const values={'novaChatV2/roles/target':'member'},get=p=>values[p]??null,db={ref:p=>({get:async()=>({val:()=>get(p)}),set:async v=>{values[p]=v},push:async()=>{}})};await robloxControl({db,uid:'owner',role:'owner',action:'robloxAdminKick',b:{uid:'target'},now:500,isProtectedOwner:()=>false});assert.deepEqual(values['novaControl/robloxKicks/target'],{at:500,until:300500});values['novaChatV2/roles/target']='owner';await assert.rejects(robloxControl({db,uid:'owner',role:'owner',action:'robloxAdminKick',b:{uid:'target'},now:600,isProtectedOwner:()=>false}),/protected/);});
