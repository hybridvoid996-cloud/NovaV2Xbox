import test from 'node:test';import assert from 'node:assert/strict';import {parseAvatarOBJ} from '../Public/src/roblox-avatar-3d.mjs';
import {avatarAssetURL,redrawAvatarThumbnail} from '../Public/src/roblox-avatar-3d.mjs';

test('Roblox vertex colors do not corrupt the XYZ position buffer',()=>{
 const model=parseAvatarOBJ('v 0 100 0 1 1 1 1\nv 1 100 0 1 1 1 1\nv 0 101 0 1 1 1 1\nusemtl body\nf 1 2 3').get('body');
 assert.deepEqual(model.positions,[0,100,0,1,100,0,0,101,0]);
 assert.equal(model.normals.length,model.positions.length);
 assert.equal(model.uvs.length,6);
});

test('manifest hashes resolve to Roblox CDN shards rather than the manifest host',()=>{
 assert.equal(avatarAssetURL('30DAY-f3bdcf619a8c2652ef45749da539fcb7','https://t0.rbxcdn.com/manifest'),'https://t6.rbxcdn.com/30DAY-f3bdcf619a8c2652ef45749da539fcb7');
 assert.equal(avatarAssetURL('30DAY-ff55b1fe9566f0be25e613fcc5095811','https://t0.rbxcdn.com/manifest'),'https://t1.rbxcdn.com/30DAY-ff55b1fe9566f0be25e613fcc5095811');
 assert.throws(()=>avatarAssetURL('https://other.example/asset','https://t0.rbxcdn.com/manifest'),/Invalid/);
 assert.throws(()=>avatarAssetURL(undefined,'https://t0.rbxcdn.com/manifest'),/missing/);
});

test('redraw refreshes the thumbnail with CSRF retry and preserves verification challenges',async()=>{
 let calls=0;await redrawAvatarThumbnail(async request=>{calls++;assert.match(request.url,/avatar\/redraw-thumbnail$/);assert.deepEqual(JSON.parse(new TextDecoder().decode(request.body)),{});return calls===1?{status:403,headers:[['x-csrf-token','fixture']]}:{status:200,headers:[]}});assert.equal(calls,2);
 calls=0;await assert.rejects(redrawAvatarThumbnail(async()=>{calls++;return {status:403,headers:[['rblx-challenge-id','fixture']]}}),/verification/);assert.equal(calls,1);
});
test('avatar models triangulate polygons and preserve material groups and UVs',()=>{const model=parseAvatarOBJ('v 0 0 0\nv 1 0 0\nv 1 1 0\nv 0 1 0\nvt 0 0\nvt 1 0\nvt 1 1\nvt 0 1\nusemtl shirt\nf 1/1 2/2 3/3 4/4\nusemtl face\nf -4/1 -3/2 -2/3');assert.equal(model.get('shirt').positions.length,18);assert.equal(model.get('shirt').uvs.length,12);assert.deepEqual(model.get('face').positions,[0,0,0,1,0,0,1,1,0]);});
