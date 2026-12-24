import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

// Resolve the game's browser imports against Nova's shipped Three.js files.
const hooks = registerHooks({
  resolve(name, context, next) {
    if (name.startsWith("/vendor/"))
      return {
        shortCircuit: true,
        url: new URL("../Public" + name, import.meta.url).href,
      };
    return next(name, context);
  },
});
const T = await import("/vendor/three/three.module.min.js");
const { builder, validEdit, completeEdit } = await import("../Public/stride/build.mjs");
const { Runner } = await import("../Public/stride/motion.mjs");
const { layout, restoreLayout } = await import("../Public/stride/bindings.mjs");
hooks.deregister();

function setup(t) {
  // Texture painting needs a canvas, but collision tests need no GPU.
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {} }) });
  globalThis.document = {
    createElement: () => ({ getContext: () => context }),
  };
  t.after(() => {
    delete globalThis.document;
  });
  const scene = new T.Scene(),
    player = new Runner();
  const hud = { querySelector: () => ({}), querySelectorAll: () => [] };
  const builds = builder(scene, player, hud, () => {});
  return { scene, player, builds };
}

test("jump turns can be chained in either direction with fast and staggered placement", (t) => {
  const { player, builds } = setup(t);
  const level = 3.05;
  let yaw;
  const place = (type) => {
    builds.select(type);
    builds.place(yaw, 0.22, 0.45);
  };
  for (const fast of [false, true])
    for (const direction of [-1, 1])
      for (const jumpLead of [0.45, 0.78, 1.1])
        for (const floorDelay of [4, 13, 22])
          for (const rampDelay of [0, 10]) {
            const step = (jump = false) =>
              player.step(1 / 120, { yaw, z: 1, x: 0, jump, fast }, builds);
            player.reset();
            builds.reset();
            yaw = 0;
            place(2);
            for (let turn = 1; turn <= 4; turn++) {
              let ticks = 0;
              while (
                !player.grounded ||
                player.pos.y < turn * level - jumpLead
              ) {
                assert.ok(++ticks < 190, "Missed the ramp before turn " + turn);
                step();
              }
              place(0);
              step(true);
              yaw += (direction * Math.PI) / 2;
              place(0);
              for (let i = 0; i < floorDelay; i++) step();
              place(1);
              for (let i = 0; i < rampDelay; i++) step();
              place(2);
              for (let i = 0; i < 8; i++) {
                step();
                builds.place(yaw, 0.22, 0.45);
              }
              assert.equal(builds.count, 1 + 4 * turn);
            }
            for (let i = 0; i < 120; i++) step();
            assert.ok(player.pos.y > 4 * level + 2);
          }
});

test("holding ramp while running builds one continuous staircase", (t) => {
  const { player, builds } = setup(t);
  builds.select(2);
  for (let i = 0; i < 550; i++) {
    builds.place(0, 0.13, 0.45);
    player.step(1 / 120, { yaw: 0, x: 0, z: 1 }, builds);
  }
  assert.ok(player.pos.y > 9);
  assert.equal(builds.count, 6);
});

test("a 256-level stack keeps its base, accepts undo and collapses when cut", t=>{
  const {player,builds}=setup(t);
  builds.select(0);
  const tick=dt=>{ player.t+=dt; builds.update(0,null,.13,.32); };
  for(let level=0;level<256;level++){
    player.pos.y=player.ground=level*3.05;
    builds.place(0,.13,.32);
    tick(.08);
  }
  tick(3);
  assert.equal(builds.count,256);
  builds.undo();
  tick(.1);
  assert.equal(builds.count,255);
  builds.place(0,.13,.32);
  tick(1);
  assert.equal(builds.count,256);
  const from=new T.Vector3(0,1,-6), to=new T.Vector3(0,1,-3);
  assert.equal(builds.pulse(from,to,300).left,0);
  tick(0);
  tick(1);
  assert.equal(builds.count,0);
  builds.reset();
  player.reset();
  builds.select(0);
  builds.place(0,.13,.32);
  tick(1);
  assert.equal(builds.count,1);
});

test("a wall behind the player shortens the camera arm and stays visible", (t) => {
  const { scene, builds } = setup(t);
  const camera = new T.PerspectiveCamera();
  camera.position.set(0, 1.5, -3);
  builds.select(0);
  builds.place(0, 0.137, 0.45);
  const wall = scene.children.at(-1);
  builds.update(0, camera, 0.137, 0.45);
  assert.ok(wall.visible);
  const origin = new T.Vector3(0, 1.5, -6);
  assert.ok(builds.cameraReach(origin, camera.position) < 2);
  builds.undo();
  assert.equal(builds.cameraReach(origin, camera.position), 3);
});

function run(player, builds, frames, yaw = 0, jump = false) {
  for (let i = 0; i < frames; i++)
    player.step(
      1 / 120,
      { x: 0, z: 1, yaw, fast: true, jump: jump && i === 0 },
      builds,
    );
}

test("running into a wall can't place stairs outside it", t => {
  const {player,builds}=setup(t);
  builds.select(0);
  builds.place(0,.13,.32);
  run(player,builds,60);
  assert.ok(Math.abs(player.pos.z+4.3)<.01);
  builds.select(2);
  builds.place(0,.13,.32);
  assert.equal(builds.count,1);
  builds.place(Math.PI/2,.13,.32);
  assert.equal(builds.count,2);
});

test("solid ramp underside blocks movement but the high end is open underneath", (t) => {
  const { player, builds } = setup(t);
  builds.select(2);
  builds.place(0, 0.137, 0.45);
  player.pos.set(0, 0, 1);
  run(player, builds, 140, Math.PI);
  assert.ok(
    Math.abs(player.pos.z - (-4 + (player.bodyHeight + .19)*4/3.05)) < .07,
    "stop where the player's head meets the slope",
  );
  assert.equal(player.pos.y, 0);
  run(player, builds, 140, Math.PI / 2);
  assert.ok(player.pos.x > 2.3, "slide sideways into free space");
  run(player, builds, 126, Math.PI);
  assert.ok(
    player.pos.z < -4,
    "walk past the stair without an invisible barrier",
  );
});

test("stairs cannot be entered through a solid side or from a jump below them", (t) => {
  const { player, builds } = setup(t);
  builds.select(2);
  builds.place(0, 0.137, 0.45);
  player.pos.set(-3, 0, -2.3);
  run(player, builds, 70, Math.PI / 2);
  assert.ok(player.pos.x <= -2);
  player.reset();
  player.pos.set(0, 0, -1);
  let peak = 0;
  for (let i = 0; i < 90; i++) {
    player.step(1 / 120, { z: 0, x: 0, yaw: 0, jump: i === 0 }, builds);
    peak = Math.max(player.pos.y, peak);
  }
  assert.ok(Math.abs(peak - (3.05 * .75 - .19 - player.bodyHeight)) < .01);
  assert.equal(player.pos.y, 0);
});

test("an edited doorway opens immediately and undo restores only the wall", (t) => {
  const { player, builds, scene } = setup(t);
  builds.select(0);
  builds.place(0, 0.137, 0.45);
  const camera = new T.PerspectiveCamera(53, 1.6, 0.04, 250);
  camera.position.set(0, 1.6, -8);
  camera.lookAt(0, 1.4, -4);
  camera.updateMatrixWorld();
  globalThis.innerWidth = 1000;
  globalThis.innerHeight = 625;
  t.after(() => {
    delete globalThis.innerWidth;
    delete globalThis.innerHeight;
  });
  assert.ok(builds.edit(camera));
  const wall = scene.children.at(-1);
  for (const id of [1, 4]) {
    const panel = wall.children.find((o) => o.userData.tile === id);
    const pt = panel.getWorldPosition(new T.Vector3()).project(camera);
    builds.mark(camera, 500 * (1 + pt.x), 312.5 * (1 - pt.y), id === 1);
  }
  builds.finishEdit(true);
  assert.equal(
    builds.pulse(new T.Vector3(0, 1, -6), new T.Vector3(0, 1, 3), 35),
    undefined,
  );
  run(player, builds, 177);
  assert.ok(player.pos.z > -3);
  player.reset();
  player.pos.x = 1.2;
  run(player, builds, 177);
  assert.ok(player.pos.z <= -4.3);
  builds.undo();
  player.reset();
  run(player, builds, 177);
  assert.ok(player.pos.z <= -4.3);
  builds.undo();
  run(player, builds, 126);
  assert.ok(player.pos.z > -3);
});

test("a steep look angle doesn't create a floating starter ramp", (t) => {
  const { scene, builds } = setup(t);
  builds.select(2);
  builds.place(0, -0.75, 0.45);
  assert.equal(scene.children.at(-1).position.y, 0);
});

test("switching tools mid-jump preserves the takeoff and air steering", () => {
  const a = new Runner(),
    b = new Runner();
  for (let i = 0; i < 90; i++) {
    const input = { x: 0, z: 1, yaw: i < 33 ? 0 : Math.PI / 2, jump: i === 24 };
    a.step(1 / 120, input);
    b.step(1 / 120, input, { active: i >= 33 && i < 64, resolve() {} });
    assert.ok(a.pos.distanceTo(b.pos) < 1e-8);
    assert.equal(a.leadFoot, b.leadFoot);
  }
  assert.ok(a.pos.x > 1 && !a.grounded);
});

test("wood and brick previews become solid without replacing the build or losing damage", (t) => {
  const { scene, player, builds } = setup(t);
  for (const timber of [true, false]) {
    for (const type of [0, 1, 2, 3]) {
      builds.reset();
      builds.timber = timber;
      builds.select(type);
      builds.place(0, 0.137, 0.45);
      const root = scene.children.at(-1);
      assert.equal(root.children[0].material.transparent, true);
      if (type === 0) {
        const hit = builds.pulse(
          new T.Vector3(0, 1, -6),
          new T.Vector3(0, 1, 2),
          32,
        );
        assert.equal(hit.left, timber ? 58 : 67);
      }
      player.t += 1.25;
      {
        builds.update(0,null,.137,.45);
        assert.equal(root.children[0].material.transparent,true);
        player.t+=1.5;
      }
      builds.update(0, null, 0.137, 0.45);
      assert.equal(root, scene.children.at(-1));
      assert.equal(root.children[0].material.transparent, false);
      if (type === 0) {
        const hit = builds.pulse(
          new T.Vector3(0, 1, -6),
          new T.Vector3(0, 1, 2),
          32,
        );
        assert.equal(hit.left, timber ? 68 : 86);
      }
    }
  }
});

test("a new piece hardens over time and keeps the damage it took", t => {
  const { player, builds } = setup(t);
  const shot = amount => builds.pulse(new T.Vector3(0, 1, -6), new T.Vector3(0, 1, 2), amount);
  for (const [timber, start, full, seconds] of [[true, 90, 150, 4], [false, 99, 300, 11], ["metal", 110, 500, 20]]) {
    builds.reset();
    builds.timber = timber;
    builds.select(0);
    builds.place(0, .13, .45);
    assert.equal(shot(10).left, start - 10);
    player.t += seconds / 2;
    builds.update(0, null, .13, .45);
    assert.ok(Math.abs(shot(0).left - (start + full) / 2 + 10) <= 1);
    player.t += seconds;
    builds.update(0, null, .13, .45);
    assert.equal(shot(0).left, full - 10);
  }
});

test("a friend's new wall hardens here too, but an old damaged one does not", t => {
  const { player, builds } = setup(t);
  const wall = { type: 0, dir: 0, lane: 0, x: 0, y: 0, z: -4, mask: [], wood: true };
  const left = () => builds.pulse(new T.Vector3(0, 1, -6), new T.Vector3(0, 1, 2), 0).left;
  for (const [hp, expected] of [[90, 150], [40, 40]]) {
    builds.receive({ ...wall, hp });
    player.t += 5;
    builds.update(0, null, .13, .45);
    assert.equal(left(), expected);
    builds.receive({ ...wall, hp, removed: true });
  }
});

test("the pickaxe deals 50, or 100 when aimed at the weak spot", t => {
  const { scene, player, builds } = setup(t);
  builds.receive({ type: 0, dir: 0, lane: 0, x: 0, y: 0, z: -4, hp: 300, mask: [], wood: false });
  player.pos.set(0, 0, -5.2);
  const camera = new T.PerspectiveCamera(53, 1.6, .04, 250);
  const look = point => {
    camera.position.set(0, 1.4, -7.5);
    camera.lookAt(point);
    camera.updateMatrixWorld(true);
    builds.update(0, camera, .1, .3);
  };
  const path = new T.Line3(new T.Vector3(0, 1.2, -5), new T.Vector3(0, 1.2, -3.6));
  const left = () => builds.pulse(new T.Vector3(0, 1, -6), new T.Vector3(0, 1, 2), 0).left;
  look(new T.Vector3(0, 1.2, -4));
  assert.ok(builds.strike(path, .3));
  assert.equal(builds.critical, false);
  assert.equal(left(), 250);
  look(new T.Vector3(0, 1.2, -4));
  const spot = scene.children.find(o => o.name === "hitMark");
  assert.ok(spot, "weak spot is shown");
  look(spot.position.clone());
  builds.strike(path, .3);
  assert.equal(builds.critical, true);
  assert.equal(left(), 150);
  player.t += 5;
  look(new T.Vector3(0, 1.2, -4));
  assert.ok(!spot.parent, "it goes away when ignored");
  builds.strike(path, .3);
  look(new T.Vector3(0, 1.2, -4));
  assert.ok(spot.parent, "the next swing brings it back");
  player.pos.z = -12;
  look(new T.Vector3(0, 1.2, -4));
  assert.ok(!spot.parent, "it goes away when you walk off");
});

test("arcade damage stops at the first build, respects range and removes depleted pieces", (t) => {
  const { player, builds } = setup(t);
  builds.select(0);
  builds.place(0, 0.13, 0.45);
  player.pos.z = 2;
  builds.place(0, 0.13, 0.45);
  player.reset();
  const start = new T.Vector3(0, 1, -6),
    end = new T.Vector3(0, 1, 9);
  assert.equal(builds.pulse(start, new T.Vector3(0, 1, -5), 32), undefined);
  const hit = builds.pulse(start, end, 32);
  assert.equal(hit.left, 58);
  assert.ok(hit.point.z < 0);
  assert.equal(builds.pulse(start, end, 300).damage, 58);
  assert.equal(builds.count, 1);
  const second = builds.pulse(start, end, 50);
  assert.equal(second.left, 40);
  assert.ok(second.point.z > 0);
  builds.undo();
  assert.equal(builds.count, 0);
});

test("both layouts reach every action without collisions", () => {
  for (const classic of [true, false]) {
    const map = layout(classic);
    assert.equal(new Set(Object.values(map)).size, Object.keys(map).length);
    const actions=["Digit2","Digit3","Digit4","Digit5","KeyG","Digit1"];
    assert.deepEqual(actions.map(id=>map[id]),classic?actions:["KeyZ","KeyX","KeyC","KeyV","KeyQ","KeyF"]);
  }
});

test("default controls and legacy saves keep movement independent of building",()=>{
  for(const classic of [false,true]){
    const map=layout(classic);
    for(const id of ["KeyW","KeyS","KeyA","KeyD","Space","ShiftLeft","Equal"])assert.equal(map[id],id);
    assert.equal(map.KeyC,"ControlLeft");
    const previous={...map,Digit2:"KeyQ",Digit3:"KeyC",Digit4:"KeyV",Digit5:"KeyG",KeyX:"KeyX",KeyG:"KeyF",Digit1:"KeyZ"};
    if(!classic){
      assert.deepEqual(restoreLayout(previous),map);
      assert.deepEqual(restoreLayout({version:2,keys:previous}),previous);
    }
    const old=classic?{...map,KeyC:"KeyC"}:{...previous,KeyC:"KeyG"};
    if(!classic)Object.assign(old,{Digit5:"ShiftLeft",ShiftLeft:"CapsLock"});
    delete old.Equal;
    assert.deepEqual(restoreLayout(old),map);
    old.KeyP="Equal";
    const migrated=restoreLayout(old);
    assert.equal(migrated.KeyP,"Equal");
    assert.notEqual(migrated.Equal,"Equal");
    for(const [id,key] of Object.entries(old))assert.equal(migrated[id],key);
    assert.deepEqual(restoreLayout(JSON.parse(JSON.stringify({version:2,keys:migrated}))),migrated);
  }
});
test("strafe reverses quickly, stops cleanly and diagonals are capped", () => {
  const player = new Runner();
  function move(x,z,ticks) {
    for (let i=0;i<ticks;i++) player.step(1/120,{x,z,yaw:0});
  }
  move(1,0,30);
  const top = player.speed;
  move(-1,0,6);
  assert.ok(player.vel.x < 0);
  move(1,1,40);
  assert.ok(Math.abs(player.speed-top)<0.001);
  move(0,0,8);
  assert.equal(player.speed,0);
});

test("quick reset restores the targeted opening and leaves untouched walls alone", t => {
  const {builds,scene} = setup(t);
  builds.select(0);
  builds.place(0,0.137,0.45);
  const camera = new T.PerspectiveCamera(61,1.6,0.04,250);
  camera.position.set(0,1.6,-8);
  camera.lookAt(0,1.5,-4);
  camera.updateMatrixWorld();
  assert.equal(builds.edit(camera,true),false);
  assert.ok(builds.edit(camera));
  globalThis.innerWidth=1000;
  globalThis.innerHeight=625;
  t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight;});
  const tile=scene.children.at(-1).children.find(o=>o.userData.tile===4);
  const pt=tile.getWorldPosition(new T.Vector3()).project(camera);
  builds.mark(camera,500*(1+pt.x),312.5*(1-pt.y),true);
  builds.finishEdit(true);
  assert.ok(builds.edit(camera,true));
  builds.undo();
  builds.finishEdit(true);
  assert.equal(builds.edit(camera,true),false);
  assert.equal(builds.count,1);
});

test("every allowed wall keeps one connected shape anchored at the bottom", () => {
  for (let bits=0;bits<512;bits++) {
    const ids=Array.from({length:9},(_,i)=>i);
    const removed=new Set(ids.filter(i=>bits & (1<<i)));
    if (!validEdit(0,removed)) continue;
    const left=ids.filter(i=>!removed.has(i));
    assert.ok(left[0]<3);
    const seen=new Set([left[0]]);
    for(const i of seen) for(const j of left)
      if(Math.abs(i%3-j%3)+Math.abs(Math.floor(i/3)-Math.floor(j/3))===1) seen.add(j);
    assert.equal(seen.size,left.length);
  }
  for(const mask of [[4],[0,3],[1,4],[2,5],[5,7,8],[6,7,8]]) assert.ok(validEdit(0,new Set(mask)));
  assert.equal(validEdit(0,new Set([1,2,3,5,6,7])),false);
  for(const type of [1,2,3]) assert.equal(validEdit(type,new Set([0,1,2,3])),false);
  assert.equal(validEdit(1,new Set([0,3])),false);
  assert.equal(validEdit(1,new Set([1,2])),false);
  assert.ok(validEdit(1,new Set([0,2])));
});

test("confirming an invalid wall cut leaves collision and history untouched", t => {
  const {builds,scene,player}=setup(t);
  builds.select(0);
  builds.place(0,0.137,0.45);
  const camera=new T.PerspectiveCamera(61,1.6,0.04,250);
  camera.position.set(0,1.6,-8);
  camera.lookAt(0,1.5,-4);
  camera.updateMatrixWorld();
  globalThis.innerWidth=1000;
  globalThis.innerHeight=625;
  t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight;});
  const before=builds.version;
  assert.ok(builds.edit(camera));
  const wall=scene.children.at(-1);
  for(const id of [1,2,3,5,6,7]) {
    const tile=wall.children.find(o=>o.userData.tile===id);
    const pt=tile.getWorldPosition(new T.Vector3()).project(camera);
    builds.mark(camera,500*(1+pt.x),312.5*(1-pt.y),true);
  }
  assert.equal(builds.selectedCount,6);
  assert.equal(builds.validSelection,false);
  builds.finishEdit(true);
  assert.equal(builds.version,before);
  assert.equal(builds.canUndoEdit,false);
  run(player,builds,85);
  assert.ok(player.pos.z<=-4.3);
});

test("both hands of upper and lower corner cuts use one sloping face", t => {
  const {builds,scene}=setup(t);
  const camera=new T.PerspectiveCamera(64,1.6,.04,250);
  camera.position.set(0,1.6,-8);
  camera.lookAt(0,1.5,-4);
  camera.updateMatrixWorld();
  globalThis.innerWidth=1000;
  globalThis.innerHeight=625;
  t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight});
  for(const ids of [[0,1,3],[1,2,5],[7,6,3],[7,8,5]]){
    builds.reset();
    builds.select(0);
    builds.place(0,.137,.45);
    const wall=scene.children.at(-1);
    assert.ok(builds.edit(camera));
    for(const id of ids){
      const panel=wall.children.find(o=>o.userData.tile===id);
      const pt=panel.getWorldPosition(new T.Vector3()).project(camera);
      builds.mark(camera,500*(1+pt.x),312.5*(1-pt.y),ids.includes(1)||id===ids[0]);
    }
    builds.finishEdit(true);
    assert.equal(wall.children.length,1);
    const frame=wall.children[0];
    assert.ok(frame.geometry.hasAttribute("boardPhase"));
    assert.equal(frame.children[0].children[0].geometry.type,"ExtrudeGeometry");
    // The continuous rail must cross the gap between the two middle studs.
    const visibleWood=new T.Mesh(frame.geometry,frame.material);
    const railY=ids.includes(1)?3.05-.075:.075;
    const railRay=new T.Raycaster(new T.Vector3(0,railY,1),new T.Vector3(0,0,-1));
    assert.ok(railRay.intersectObject(visibleWood).length);
    const side=ids.includes(0)||ids.includes(6)?-1:1;
    const y=ids.includes(1)?.45:2.6;
    const ray=new T.Raycaster(new T.Vector3(side*1.4,y,-6),new T.Vector3(0,0,1));
    assert.equal(ray.intersectObject(wall,true).length,0);
    if(ids.includes(1)){
      // The slimmer foot now gives standing clearance on the open side.
      ray.ray.origin.set(side*.6,1.6,-6);
      assert.equal(ray.intersectObject(wall,true).length,0);
      ray.ray.origin.set(side*1.4,y,-6);
    }
    ray.ray.origin.x*=-1;
    assert.ok(ray.intersectObject(wall,true).length);
  }
});

test("a ramp clears a half-floor edit but stops beneath the intact floor", t => {
  const {player,builds,scene}=setup(t);
  builds.select(2);
  builds.place(0,.13,.32);
  builds.select(1);
  builds.place(0,-.63,.32);
  const floor=scene.children.at(-1);
  assert.equal(floor.position.y,3.05);
  assert.equal(floor.position.z,-2);
  run(player,builds,187);
  assert.ok(Math.abs(player.pos.y + player.bodyHeight - (3.05-.105)) < .055);
  const camera=new T.PerspectiveCamera(53,1.6,.04,250);
  camera.position.set(0,1,-3.5);
  camera.lookAt(0,3.05,-1);
  camera.updateMatrixWorld();
  globalThis.innerWidth=1000;
  globalThis.innerHeight=625;
  t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight});
  assert.ok(builds.edit(camera));
  for(const id of [2,3]){
    const tile=floor.children.find(o=>o.userData.tile===id);
    const pt=tile.getWorldPosition(new T.Vector3()).project(camera);
    builds.mark(camera,500*(1+pt.x),312.5*(1-pt.y),id===2);
  }
  assert.equal(builds.selectedCount,2);
  builds.finishEdit(true);
  run(player,builds,52);
  assert.ok(player.pos.z > -1 && player.pos.y>2);
});

test("a bridge stays up until its last support breaks, then cascades and clears debris",t=>{
  const {player,builds,scene}=setup(t);
  const update=dt=>{player.t+=dt; builds.update(0,null,.13,.32)};
  const place=(type,pitch)=>{ builds.select(type); builds.place(0,pitch,.32); };
  place(0,.13);
  place(1,-.63);
  player.pos.z=-2;
  place(1,-.63);
  player.pos.z=2;
  place(0,.13);
  update(0);update(1);
  assert.equal(builds.count,4);
  const hit=z=>builds.pulse(new T.Vector3(0,1,z),new T.Vector3(0,1,z+3),300);
  hit(-6);
  update(0);update(1);
  assert.equal(builds.count,3);
  hit(2);
  update(0);update(.25);
  assert.equal(builds.count,1);
  update(.1);
  assert.equal(builds.count,0);
  assert.ok(scene.children.some(o=>o.isInstancedMesh && o.name!=='boards' && o.count>0));
  update(1.6);
  assert.ok(!scene.children.some(o=>o.isInstancedMesh && o.count>0));
});

test("holding turbo build cannot keep the player afloat after the last support breaks",t=>{
  const {player,builds}=setup(t);
  const level=3.05, dt=1/120;
  const step=()=>player.step(dt,{x:0,z:0,yaw:0},builds);
  builds.select(0);
  builds.place(0,.13,.32);
  builds.select(1);
  builds.place(0,-.63,.32);
  builds.update(0,null,.13,.32);
  player.pos.set(0,level,-2);
  player.ground=level;
  step();
  assert.equal(player.platform?.type,1);
  const cut=builds.pulse(new T.Vector3(0,1,-6),new T.Vector3(0,1,-3),300);
  assert.equal(cut.left,0);
  let previous=level;
  for(let i=0;i<120;i++){
    step();
    if(i===0)assert.ok(!player.grounded && player.vy<0,"fall starts before the next render");
    // Same order as the game loop, with four physics ticks per frame.
    builds.place(0,.96,.32);
    if(i%4===3)builds.update(0,null,.96,.32);
    assert.ok(player.pos.y<=previous,"a replacement floor cannot lift a falling player");
    previous=player.pos.y;
  }
  assert.equal(player.pos.y,0);
  assert.equal(player.grounded,true);
});

test("a floating ramp cannot catch a fall but a connected lower floor can",t=>{
  const {player,builds}=setup(t);
  const step=()=>player.step(1/120,{x:0,z:0,yaw:0},builds);
  builds.select(0);
  builds.place(0,.13,.32);
  builds.select(1);
  builds.place(0,-.63,.32);
  player.pos.set(0,6.1,-2);
  player.grounded=false;
  player.takeoff.y=6.1;
  player.vy=-1;
  builds.select(2);
  builds.place(0,.65,.32);
  assert.equal(player.catchSurface?.type,2);
  step();
  assert.equal(player.catchSurface,null);
  assert.ok(player.pos.y<6.1);
  for(let i=0;i<100;i++){
    step();
    builds.update(0,null,.65,.32);
  }
  assert.equal(player.grounded,true);
  assert.equal(player.pos.y,3.05);
  assert.equal(player.platform?.type,1);
});

test("a support added during the placement grace period rescues the floor",t=>{
  const {player,builds}=setup(t);
  builds.select(1); builds.place(0,-.63,.32);
  builds.update(0,null,.13,.32);
  player.t+=.15;
  builds.select(0); builds.place(0,.13,.32);
  builds.update(0,null,.13,.32);
  player.t+=1;
  builds.update(0,null,.13,.32);
  assert.equal(builds.count,2);
  builds.undo();
  builds.update(0,null,.13,.32);
  player.t+=.3;
  builds.update(0,null,.13,.32);
  assert.equal(builds.count,0);
});
test("stair direction pads, drag, cancel and reset use the flat deck", t=>{
  const {builds,scene}=setup(t);
  builds.select(2);
  builds.place(0,.13,.32);
  const ramp=scene.children.at(-1);
  const camera=new T.PerspectiveCamera(60,1.6,.04,250);
  camera.position.set(0,5,-6);
  camera.lookAt(0,1,-2);
  camera.updateMatrixWorld();
  globalThis.innerWidth=1000;
  globalThis.innerHeight=625;
  t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight});
  function pad(id,start=true){
    const tile=ramp.children.find(o=>o.userData.tile===id);
    const pt=(id===4?ramp.localToWorld(new T.Vector3(0,.085,0)):tile.getWorldPosition(new T.Vector3())).project(camera);
    builds.mark(camera,500*(1+pt.x),312.5*(1-pt.y),start);
  }
  assert.ok(builds.edit(camera));
  assert.equal(ramp.children.filter(o=>o.userData.tile!=null).length,8);
  pad(3); pad(4,false); pad(5,false);
  assert.equal(ramp.rotation.y,0);
  builds.finishEdit(true);
  assert.equal(ramp.rotation.y,Math.PI/2);
  assert.ok(builds.edit(camera));
  pad(1);
  builds.finishEdit(false);
  assert.equal(ramp.rotation.y,Math.PI/2);
  assert.ok(builds.edit(camera));
  pad(1);
  builds.finishEdit(true);
  assert.equal(ramp.rotation.y,3*Math.PI/2);
  assert.ok(builds.edit(camera));
  builds.undo();
  builds.finishEdit(true);
  assert.equal(ramp.rotation.y,0);
});

for(const side of [-1,1]) test("outer stair stroke leaves an open lane, side "+side,t=>{
  const {builds,scene,player}=setup(t);
  builds.select(2);
  builds.place(0,.13,.32);
  const ramp=scene.children.at(-1);
  const camera=new T.PerspectiveCamera(60,1.6,.04,250);
  camera.position.set(0,5,-6);
  camera.lookAt(0,1,-2);
  camera.updateMatrixWorld();
  globalThis.innerWidth=1000;
  globalThis.innerHeight=625;
  t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight});
  assert.ok(builds.edit(camera));
  for(const z of [-1.35,0,1.35]){
    const pt=ramp.localToWorld(new T.Vector3(side*1.35,.085,z)).project(camera);
    builds.mark(camera,500*(1+pt.x),312.5*(1-pt.y),z<0);
  }
  const tiles=ramp.children.filter(o=>o.userData.tile!=null);
  assert.equal(tiles.filter(m=>m.material.color.getHex()===0x79767a).length,5);
  builds.finishEdit(true);
  assert.equal(ramp.children[0].scale.x,.5);
  for(const x of [-side,side]){
    player.pos.set(x,0,-6);
    run(player,builds,177);
    if(x===side) assert.ok(player.pos.y>.5);
    else assert.equal(player.pos.y,0);
  }
  builds.undo();
  assert.equal(ramp.children[0].scale.x,1);
});

test("looking up caps a stair with both floor and cone as the runner climbs",t=>{
  const {builds,player,scene}=setup(t);
  for(const [rise,extend,z,y] of [[.6,false,-2,3.05],[2,false,2,3.05],[2,true,2,6.1]]){
    builds.reset();
    player.reset();
    builds.select(2);
    builds.place(0,.13,.32);
    for(let i=0;i<160 && player.pos.y<rise;i++) run(player,builds,1);
    assert.ok(player.pos.y>=rise);
    if(extend) builds.place(0,.13,.32);
    for(const type of [1,3]){
      const count=builds.count;
      builds.select(type);
      builds.place(0,extend?-.85:-.42,.32);
      assert.equal(builds.count,count+1);
      assert.deepEqual(scene.children.at(-1).position.toArray(),[0,y,z]);
    }
  }
});

test("a running double edit targets the cone through the new opening and clears the ramp", t=>{
  const {builds,player,scene}=setup(t);
  globalThis.innerWidth=1000;
  globalThis.innerHeight=625;
  t.after(()=>{delete globalThis.innerWidth;delete globalThis.innerHeight});
  builds.select(2);
  builds.place(0,.13,.32);
  run(player,builds,114);
  for(const type of [1,3]){
    builds.select(type);
    builds.place(0,-.58,.32);
  }
  const camera=new T.PerspectiveCamera(53,1.6,.04,250);
  for(const type of [1,3]){
    camera.position.set(-.36,1.25,-3.5);
    camera.lookAt(-.36,3.05,-1);
    camera.updateMatrixWorld();
    const target=builds.focus(camera);
    assert.equal(target?.type,type);
    assert.ok(builds.edit(camera));
    assert.equal(builds.focus(camera),target);
    for(const id of [2,3]){
      const tile=target.root.children.find(o=>o.userData.tile===id);
      const pt=tile.getWorldPosition(new T.Vector3()).project(camera);
      builds.mark(camera,500*(1+pt.x),312.5*(1-pt.y),id===2);
    }
    assert.equal(builds.selectedCount,2);
    builds.finishEdit(true);
    run(player,builds,21);
  }
  run(player,builds,30);
  assert.ok(player.pos.z>-.95 && player.pos.y>2.25);
  assert.equal(builds.count,3);
});

test("looking at empty sky never grabs a nearby wall and center seams remain editable",t=>{
  const {builds}=setup(t);
  builds.select(0);
  builds.place(0,.1,.32);
  const camera=new T.PerspectiveCamera(53,1.6,.04,250);
  camera.position.set(0,1.25,-8.23);
  camera.lookAt(0,3.6,-4);
  camera.updateMatrixWorld();
  assert.equal(builds.focus(camera),null);
  assert.equal(builds.edit(camera),false);
  camera.lookAt(0,1.525,-4);
  camera.updateMatrixWorld();
  assert.equal(builds.focus(camera)?.type,0);
  assert.ok(builds.edit(camera));
});

test("fast floor and cone switches keep both pieces together across the ramp midpoint", t=>{
  const {builds,player,scene}=setup(t);
  for(const order of [[1,3],[3,1]]){
    builds.reset();
    player.reset();
    builds.select(2);
    builds.place(0,.1,.32);
    for(let i=0;i<130 && player.pos.y<1.44;i++) run(player,builds,1);
    builds.select(order[0]);
    builds.place(0,-.55,.32);
    const first=scene.children.at(-1);
    run(player,builds,9);
    // A full floor blocks the head before the threshold. A cone allows the runner past it.
    if(order[0]===1) assert.ok(player.pos.y<=1.56);
    else assert.ok(player.pos.y>1.56);
    builds.select(order[1]);
    builds.place(0,-.55,.32);
    assert.equal(builds.count,3);
    assert.deepEqual(scene.children.at(-1).position.toArray(),first.position.toArray());
  }
});

test("one floor click during a cone jump lands on the wall tops, even off center", t=>{
  const {builds,player,scene}=setup(t);
  const step=jump=>player.step(1/120,{yaw:0,x:0,z:0,jump},builds);
  for(const [x,ticks] of [[0,116],[.38,116],[-.6,116],[0,153]]) for(const delay of [0,1,18,44,52]){
    builds.reset();
    player.reset();
    player.pos.x=x;
    builds.select(1);
    builds.place(0,.12,.32);
    builds.select(3);
    builds.place(0,.12,.32);
    run(player,builds,ticks);
    player.vel.set(0,0,0);
    assert.equal(player.platform?.type,3);
    builds.select(0);
    builds.place(0,.1,.32);
    builds.select(1);
    for(let i=0;i<delay;i++)step(i===0);
    builds.place(0,.91,.32,delay===0);
    for(let i=delay;i<126;i++){
      step(i===0);
      builds.update(0,null,.91,.32);
    }
    assert.equal(builds.count,4,'offset '+x+' delay '+delay);
    assert.deepEqual(scene.children.at(-1).position.toArray(),[0,3.05,-2]);
    assert.equal(player.platform?.type,1);
    assert.equal(player.pos.y,3.05);
  }
});

test("a replicated wall collides, edits and disappears without echoing back", t=>{
  const {builds,player}=setup(t);
  const wall={type:0,dir:0,lane:0,x:0,y:0,z:-4,hp:300,mask:[],wood:true};
  const sent=[];
  builds.listen((...args)=>sent.push(args));
  builds.receive(wall);
  run(player,builds,60);
  assert.ok(Math.abs(player.pos.z+4.3)<.01);
  builds.receive({...wall,mask:[1,4]});
  run(player,builds,60);
  assert.ok(player.pos.z>-4);
  builds.receive({...wall,removed:true});
  assert.equal(builds.count,0);
  assert.deepEqual(sent,[]);
});
test("raised arena platforms support builds while neighboring floating pieces break", t=>{
  const {builds,player}=setup(t);
  builds.anchor=p=>p.y===6.1&&p.z===20;
  const wall={type:0,dir:0,lane:0,x:0,y:6.1,z:20,hp:300,mask:[],wood:true};
  builds.receive(wall);
  builds.receive({...wall,z:4});
  for(let i=0;i<100;i++){player.step(1/120,{x:0,z:0,yaw:0},builds);builds.update(0,null,.1,.32)}
  assert.equal(builds.count,1);
  builds.receive({...wall,removed:true});
  assert.equal(builds.count,0);
});

test("aiming down through a corner edit places a wall below without replacing the edit",t=>{
  const {player,builds}=setup(t);
  const base={dir:0,lane:0,hp:280,wood:true};
  builds.receive({...base,type:1,x:0,z:-6,y:3.05,mask:[]});
  builds.receive({...base,type:0,x:0,z:-4,y:3.05,mask:[1,2,5]});
  player.ground=3.05;
  player.pos.set(-1,3.05,-4.45);
  builds.select(0);
  const placed=[];
  builds.listen(p=>placed.push([p.x,p.y,p.z]));
  builds.place(0,.85,0);
  assert.equal(placed.length,0,"solid side");
  player.pos.x=1;
  builds.place(0,.1,0);
  assert.equal(placed.length,0,"level aim");
  builds.place(0,.85,0);
  builds.place(0,.85,0);
  assert.deepEqual(placed,[[0,0,-4]]);
});
test("a floor cutout allows a lower wall only over the missing tile",t=>{
  const {player,builds}=setup(t);
  builds.receive({dir:0,lane:0,hp:280,wood:true,type:1,x:0,z:-6,y:3.05,mask:[3]});
  player.ground=3.05;
  player.pos.set(1,3.05,-6.1);
  builds.select(0);
  const heights=[];
  builds.listen(p=>heights.push(p.y));
  builds.place(0,.95,0);
  assert.deepEqual(heights,[0]);
});

test("a ramp, cone or floor follows the opening beyond a diagonal wall edit",t=>{
  for(const type of [1,2,3]){
    const {player,builds}=setup(t);
    const base={dir:0,lane:0,hp:280,wood:true};
    builds.receive({...base,type:1,x:0,z:-6,y:3.05,mask:[]});
    builds.receive({...base,type:0,x:0,z:-4,y:3.05,mask:[1,2,5]});
    builds.receive({...base,type:1,x:0,z:-2,y:3.05,mask:[1]});
    player.pos.set(1.15,3.05,-4.48);
    player.ground=3.05;
    const placed=[];
    builds.listen(p=>placed.push([p.type,p.x,p.y,p.z]));
    builds.select(type);
    builds.place(0,.85,.327);
    assert.deepEqual(placed,[[type,0,0,-2]]);
  }
});
test("older saved keys keep working and gain an inventory key", () => {
  const { Tab, ...before } = layout();
  assert.equal(Tab, "Tab");
  assert.deepEqual(restoreLayout({ version: 2, keys: before }), layout());
  // Someone already using Tab for something else keeps it there.
  const taken = restoreLayout({ version: 2, keys: { ...before, KeyP: "Tab" } });
  assert.equal(taken.KeyP, "Tab");
  assert.equal(new Set(Object.values(taken)).size, Object.keys(taken).length);
});

// Every opening a person can walk through, with the middle of its clear part.
const openings={
  door:[[1,4],0],leftDoor:[[0,3],-1.33],rightDoor:[[2,5],1.33],leftArch:[[0,3,5],-1.33],rightArch:[[2,3,5],1.33],
  leftCorner:[[0,1,3],-1.3],rightCorner:[[1,2,5],1.3],wideLeft:[[0,1,3,4],-.67],wideRight:[[1,2,4,5],.67],
  leftColumn:[[0,1,3,4,6,7],-.67],rightColumn:[[1,2,4,5,7,8],.67]
};
// Builds around a wall, described as if walking away from the viewer, then
// turned to one of the four directions. Walks the runner at the wall.
function walk(t,pieces,{dir=0,across=0,level=0,frames=150,ramp=false,fast=true,skew=0}){
  const {player,builds}=setup(t),H=3.05,s=[0,1,0,-1][dir],c=[1,0,-1,0][dir],mid=-6;
  const spot=(x,z)=>[x*c+z*s,mid+z*c-x*s];
  for(const [type,y,z,mask=[],turn=0,x=0] of pieces){
    const at=spot(x,z),way=(dir+turn)%4;
    builds.receive({type,x:Math.round(at[0]),y:Math.round(y/1)*H,z:Math.round(at[1]),dir:way,lane:0,mask,hp:100,wood:true,metal:false,removed:false});
  }
  const from=ramp?-1.6:-.6,at=spot(across,from),foot=level*H+(ramp?.4*H/4:0);
  player.pos.set(at[0],foot,at[1]);player.ground=foot;player.grounded=true;
  const yaw=dir*Math.PI/2+skew;
  for(let i=0;i<frames;i++)player.step(1/120,{x:0,z:1,yaw,fast,jump:false},builds);
  return {depth:(player.pos.x)*s+(player.pos.z-mid)*c,side:player.pos.x*c-(player.pos.z-mid)*s,y:player.pos.y};
}

test("a ramp runs straight through every edited wall above another wall, at any height", t=>{
  for(const [name,[mask,across]] of Object.entries(openings))for(const dir of [0,1,2,3])for(const level of [0,2,4])for(const fast of [false,true]){
    const stack=Array.from({length:level},(_,i)=>[0,i,2]);
    for(const beyond of [[1,level+1,4],[2,level+1,4]]){
      const end=walk(t,[...stack,[2,level,0],[0,level,2],[0,level+1,2,mask],beyond],{dir,across,level,ramp:true,fast});
      assert.ok(end.depth>2.4,`${name} direction ${dir} level ${level} stopped at ${end.depth.toFixed(2)}`);
      assert.ok(end.y>level*3.05+2.9,`${name} fell to ${end.y}`);
    }
  }
});

test("a solid wall above a ramp and an open edge at its top still stop you", t=>{
  for(const dir of [0,1,2,3]){
    assert.ok(walk(t,[[2,0,0],[0,0,2],[0,1,2],[1,1,4]],{dir,ramp:true}).depth<1.75);
    assert.ok(walk(t,[[2,0,0],[0,0,2]],{dir,ramp:true}).depth<1.75);
    // Windows are openings too, but not for walking.
    assert.ok(walk(t,[[2,0,0],[0,0,2],[0,1,2,[4]],[1,1,4]],{dir,ramp:true}).depth<1.75);
  }
});

test("clipping the side of an opening slides you in instead of stopping you", t=>{
  for(const dir of [0,1,2,3])for(const [mask,places] of [
    [[1,4],[-.75,-.64,-.5,-.3,.3,.5,.64,.75]],[[0,3],[-1.7,-.9,-.72]],[[2,5],[.72,.9,1.7]],[[0,1,3,4],[-1.5,0,.64]],[[0,1,3],[-1.6,-.6,-.3]],[[1,2,5],[.3,.6,1.6]]
  ])for(const across of places)for(const skew of [-.15,0,.15]){
    const end=walk(t,[[0,0,2,mask]],{dir,across:across-Math.tan(skew)*2.3,skew});
    assert.ok(end.depth>2.4,`${mask} at ${across} turned ${skew} direction ${dir}: stopped at ${end.depth.toFixed(2)}`);
  }
});

test("sliding never goes through the solid part or a side wall", t=>{
  for(const dir of [0,1,2,3]){
    for(const across of [-1.6,-1.2,-.9,.9,1.2,1.6])assert.ok(walk(t,[[0,0,2,[1,4]]],{dir,across}).depth<1.75,"solid at "+across);
    for(const [mask,across,skew] of [[[0,3],-1.1,-.5],[[2,5],1.1,.5],[[0,1,3],-1,-.6],[[1,2,5],1,.6]]){
      const end=walk(t,[[0,0,2,mask],[0,0,0,[],1,-2],[0,0,0,[],1,2],[0,0,4,[],1,-2],[0,0,4,[],1,2]],{dir,across,skew,frames:60});
      assert.ok(Math.abs(end.side)<=1.75,"left the box at "+end.side);
    }
  }
});

test("from uneven ground you step up through a doorway onto its floor", t=>{
  const {player,builds}=setup(t),H=3.05;builds.terrain=()=>H-.35;
  for(const [type,z,y,mask=[]] of [[0,-4,0],[0,-4,H,[1,4]],[1,-2,H]])builds.receive({type,x:0,y,z,dir:0,lane:0,mask,hp:100,wood:true,metal:false,removed:false});
  player.pos.set(0,H-.35,-6.5);player.ground=H-.35;player.grounded=true;
  run(player,builds,90);
  assert.ok(player.pos.z>-3.4,"stopped at "+player.pos.z);assert.ok(Math.abs(player.pos.y-H)<.01);
});

test("every piece builds through a window, and nothing floats high up",t=>{
  const at=(type,y,extra=[])=>{
    const {player,builds}=setup(t);
    const base={dir:0,lane:0,hp:280,wood:true};
    for(const p of extra) builds.receive({...base,mask:[],...p});
    builds.receive({...base,type:0,x:0,z:-4,y,mask:[4]});
    player.ground=y;player.pos.set(0,y,-5.2);
    builds.update(0,null,.1,.32);
    const placed=[];builds.select(type);builds.listen(p=>placed.push([p.type,p.x,p.y,p.z]));
    builds.place(0,-.02,0);builds.place(0,-.02,0);
    return placed;
  };
  assert.deepEqual(at(0,0),[[0,0,0,0]]);
  for(const type of [1,2,3]) assert.deepEqual(at(type,0),[[type,0,0,-2]],"type "+type);
  assert.deepEqual(at(0,3.05,[{type:0,x:0,z:-4,y:0},{type:1,x:0,z:-6,y:3.05}]),[]);
});
test("a piece past a window can be edited, one past a solid wall cannot",t=>{
  const see=(mask,z)=>{
    const {player,builds}=setup(t);
    const base={type:0,dir:0,lane:0,hp:280,wood:true,x:0,y:0};
    builds.receive({...base,z:-4,mask});builds.receive({...base,z,mask:[]});
    player.pos.set(0,0,-5.2);
    const camera=new T.PerspectiveCamera(60,1,.1,100);camera.position.set(0,1.4,-7);camera.lookAt(0,1.4,0);camera.updateMatrixWorld();
    return builds.focus(camera)?.z;
  };
  assert.equal(see([4],0),0);
  assert.equal(see([],0),-4);
});
test("a wall behind you never pushes the camera and never takes the edit",t=>{
  const {player,builds}=setup(t);
  const base={type:0,dir:0,lane:0,hp:280,wood:true,x:0,y:0,mask:[]};
  builds.receive({...base,z:-8});builds.receive({...base,z:-4});
  player.pos.set(0,0,-7.5);
  const from=new T.Vector3(0,1.4,-7.5),camera=new T.PerspectiveCamera(60,1,.1,100);
  camera.position.set(0,1.4,-9.5);camera.lookAt(0,1.4,0);camera.updateMatrixWorld();
  assert.equal(builds.cameraReach(from,camera.position,builds.holdsPlayer),2);
  builds.sight=2;
  assert.equal(builds.focus(camera).z,-4);
});

test("metal scrap sheets never hang into an edited opening and all face outward",t=>{
  const {builds,scene}=setup(t);
  const wall={type:0,dir:0,lane:0,x:0,y:0,z:0,hp:300,wood:false,metal:true};
  const p=new T.Vector3(),n=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
  for(const [type,mask] of [[0,[]],[0,[4]],[0,[1,4]],[0,[3,4]],[0,[0,1,3]],[0,[1,2,5]],[0,[3,6,7]],[0,[5,7,8]],[1,[]],[1,[0]],[1,[1,3]],[2,[]],[3,[]]]){
    builds.reset();
    builds.receive({...wall,type,mask});
    const mesh=scene.children.at(-1).children[0],{position,normal}=mesh.geometry.attributes,index=mesh.geometry.index;
    assert.ok(position.count>200 && index.count/3<5200,type+" "+mask+" "+index.count/3);
    for(let i=0;i<position.count;i++){
      p.fromBufferAttribute(position,i);n.fromBufferAttribute(normal,i);
      assert.ok(Number.isFinite(p.x+p.y+p.z+n.x+n.y+n.z));
      assert.ok(Math.abs(p.x)<2.1 && Math.abs(p.z)<2.2 && p.y>-.3 && p.y<3.25,type+": "+p.toArray());
      if(type===0 && mask.length<3){
        const u=(p.x+2)/4*3,v=p.y/3.05*3,col=Math.floor(u),row=Math.floor(v),e=.03;
        const inside=col>=0&&col<3&&row>=0&&row<3&&u-col>e&&col+1-u>e&&v-row>e&&row+1-v>e;
        assert.ok(!(inside&&mask.includes(row*3+col)),"hangs into "+mask);
      }
      if(type===1 && mask.length){
        const u=(p.x+2)/2,v=(p.z+2)/2,col=Math.floor(u),row=Math.floor(v),e=.03;
        assert.ok(!(col>=0&&col<2&&row>=0&&row<2&&u-col>e&&col+1-u>e&&v-row>e&&row+1-v>e&&mask.includes(col+row*2)),"floor "+mask);
      }
    }
    let wrong=0;
    for(let i=0;i<index.count;i+=3){
      p.fromBufferAttribute(position,index.getX(i));
      a.fromBufferAttribute(position,index.getX(i+1)).sub(p);b.fromBufferAttribute(position,index.getX(i+2)).sub(p);
      a.cross(b);n.fromBufferAttribute(normal,index.getX(i));
      if(a.length()>1e-6 && a.normalize().dot(n)<0)wrong++;
    }
    assert.ok(wrong/(index.count/3)<.01,type+" "+mask+" faces the wrong way: "+wrong+"/"+index.count/3);
  }
});

test("builds behind you open up instead of moving the camera",t=>{
  const {builds,scene,player}=setup(t);
  for(const [dir,x,z] of [[1,2,0],[1,-2,0],[0,0,2],[0,0,-2]]) builds.receive({type:0,dir,lane:0,x,y:0,z,hp:300,mask:[],wood:true});
  const camAt=(from,turn,far=2.62)=>from.clone().add(new T.Vector3(-Math.sin(turn),.12,-Math.cos(turn)).normalize().multiplyScalar(far));
  // Square behind you the wall is cut open, and it stays solid ahead.
  player.pos.set(0,0,-1.6);
  const from=new T.Vector3(0,1.4,-1.6), mesh=scene.children.at(-1).children[0], whole=mesh.material;
  builds.clearView(from,camAt(from,0),new T.Vector3(0,0,1));
  assert.notEqual(mesh.material,whole);
  const [plane]=mesh.material.clippingPlanes;
  assert.ok(plane.distanceToPoint(new T.Vector3(0,1.4,-2))<0,"behind you is open");
  assert.ok(plane.distanceToPoint(new T.Vector3(2,1.4,0))>0,"ahead is solid");
});

test("the ramp you stand on opens up when it rises behind you",t=>{
  const {builds,scene,player}=setup(t);
  builds.receive({type:2,dir:0,lane:0,x:0,y:0,z:0,hp:300,mask:[],wood:true});
  const mesh=scene.children.at(-1).children[0], whole=mesh.material;
  player.pos.set(0,1.5,0);player.platform=[...builds.pieces??[]][0]??null;
  const from=new T.Vector3(0,2.75,0), up=new T.Vector3(0,2.85,2.62), down=new T.Vector3(0,2.85,-2.62);
  const cut=cam=>{builds.clearView(from,cam,from.clone().sub(cam).setY(0).normalize());return mesh.material!==whole};
  // Only the side where the ramp climbs past the camera is cut.
  assert.deepEqual([cut(up),cut(down)].sort(),[false,true]);
});

test("a wall edit that is one square short of a shape still goes through",t=>{
  for(const [got,want] of [[[0,3,4],"0134"],[[1,3,4],"0134"],[[1,2,4],"1245"],[[3,4],"34"],[[4],"4"],[[0,2,6],"026"]])
    assert.equal([...completeEdit(0,new Set(got))].sort().join(""),want);
  assert.equal(completeEdit(1,new Set([0,1,2,3])).size,4);
});

test("room beside a wall depends on where you stand, not where you look",t=>{
  const {builds}=setup(t);
  builds.receive({type:0,dir:0,lane:0,x:0,y:0,z:0,hp:300,mask:[],wood:true});
  const room=(x,y,z)=>builds.wallRoom(new T.Vector3(x,y,z));
  assert.ok(Math.abs(room(0,1.2,.5)-.38)<1e-9);
  assert.ok(Math.abs(room(0,1.2,-.5)-.38)<1e-9);
  assert.equal(room(0,1.2,.05),0);
  assert.ok(room(3,1.2,0)>.8);
  assert.ok(room(0,4,0)>5);
});

test("a bot can shoot and smash wood, brick and metal without stopping the match", t=>{
  const {player,builds}=setup(t);
  for(const [k,look] of [{wood:true},{wood:false},{wood:false,metal:true}].entries())for(const type of [0,1,2,3]){
    const d={type,x:type?k*12:k*12+2,y:0,z:type*8-6,dir:type?0:1,lane:0,hp:80,mask:[],...look};
    builds.receive(d);const p=builds.lookup(d);assert.ok(p,"piece "+type);const full=p.hp;
    builds.harm(p,20,{x:d.x+3,y:1,z:d.z+4});assert.equal(p.hp,full-20);
    // Shots can also come from nowhere in particular, or from exactly on it.
    builds.harm(p,10);builds.harm(p,10,p.root.position);assert.equal(p.hp,full-40);
    builds.harm(p,999,{x:d.x,y:1,z:d.z-4});assert.equal(builds.has(d),false);
    player.t+=.1;builds.update(0,null,.13,.32);
  }
});

test("a cone goes over the stair you stand on and lifts you onto it", t=>{
  for(const dir of [0,1,2,3])for(const full of [false,true])for(const rise of [1.2,1.8,2.3,2.7]){
    const {builds,player,scene}=setup(t),yaw=dir*Math.PI/2,fx=Math.round(Math.sin(yaw)),fz=Math.round(Math.cos(yaw)),H=3.05;
    builds.receive({type:2,x:0,y:0,z:-2,dir,lane:0,mask:[],hp:100,wood:true});
    const along=(rise/H-.5)*4;
    player.pos.set(fx*along,rise,-2+fz*along);player.previous.copy(player.pos);player.ground=rise;player.grounded=true;
    const go=(n,z=0)=>{for(let i=0;i<n;i++)player.step(1/120,{yaw,x:0,z,jump:false},builds)};
    go(5);assert.equal(player.platform?.type,2);
    if(full)builds.receive({type:3,x:4*fx,y:H,z:-2+4*fz,dir:0,lane:0,mask:[],hp:100,wood:true});
    const count=builds.count;builds.select(3);builds.place(yaw,-.42,.32);
    assert.equal(builds.count,count+1);
    assert.ok(scene.children.at(-1).position.distanceTo(new T.Vector3(0,H,-2))<1e-9);
    go(60);
    // Low on the stair the cone is a roof. Near the top you end up on it.
    if(rise>2){assert.equal(player.platform?.type,3);assert.ok(player.pos.y>H)}
    else assert.equal(player.platform?.type,2);
    assert.ok(player.grounded);
  }
});
