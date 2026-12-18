import {controller} from "./controller.mjs?v=67";
import { bindings } from "./bindings.mjs?v=69";
import { loadout, items } from "./loadout.mjs?v=68";
import * as T from "/vendor/three/three.module.min.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { Runner } from "./motion.mjs?v=freebuild-58";
import { locker } from "./locker.mjs?v=74";
import { island } from "./island.mjs?v=freebuild-51";
import { starPractice } from "./stars.mjs?v=freebuild-41";
import { builder } from "./build.mjs?v=freebuild-65";
const $ = (s) => document.querySelector(s);
const tape = $("#tape"),
  heading = $("#compass b"),
  focusBar = $("#focus"),
  health = $("#focus b"),
  actionHint = $("#focus span");
const bearings = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
for (let i = -9; i <= 33; i++) {
  const tick = document.createElement("span"),
    degree = (i * 15 + 360) % 360;
  tick.textContent = bearings[degree / 45] ?? String(degree);
  tick.className =
    degree % 90 === 0 ? "cardinal" : degree % 45 === 0 ? "ordinal" : "";
  tick.style.left = i * 42 + "px";
  tape.append(tick);
}
let trackedRemote, lastHeading, tracked, trackedHp, trackedEditing, trackedPlan, editStatus;
function hud() {
  const degrees = ((((-yaw * 180) / Math.PI) % 360) + 360) % 360;
  if (degrees !== lastHeading) {
    heading.textContent = Math.round(degrees) % 360;
    tape.style.transform = "translateX(" + -degrees * 2.8 + "px)";
    lastHeading = degrees;
  }
  const nearby = builds.count ? builds.focus(camera) : null;
  // A gun can hit beyond edit reach. Keep the actual struck piece visible after recoil.
  const target = (gear.held && !builds.active && builds.recentHit) || nearby;
  const remote = target !== nearby;
  if (builds.editing) {
    const count = builds.selectedCount;
    const value = !builds.validSelection ? "Invalid edit · original kept" : builds.editingRamp
      ? "Arrow: full · Drag along a side: half"
      : count
        ? count + " tile" + (count === 1 ? "" : "s") + " selected"
        : "Select tiles";
    if (value !== editStatus) $("#tileStatus").textContent = editStatus = value;
  }
  if (
    remote === trackedRemote &&
    target === tracked &&
    target?.hp === trackedHp &&
    trackedEditing === builds.editing &&
    trackedPlan === builds.plan
  )
    return;
  trackedRemote = remote;
  actionHint.hidden = remote;
  tracked = target;
  trackedHp = target?.hp;
  trackedEditing = builds.editing;
  trackedPlan = builds.plan;
  document.body.classList.toggle("editing", trackedEditing);
  focusBar.hidden = trackedEditing || (!target && !trackedPlan);
  if (!target && trackedPlan) {
    health.textContent = trackedPlan + " HP";
    health.style.setProperty("--hp", "0%");
    actionHint.innerHTML =
      '<kbd>Left click</kbd> Build &nbsp; <kbd data-bind="KeyG">' +
      binds.name("KeyG") +
      "</kbd> Edit";
  }
  if (!target) return;
  health.textContent = target.hp + " / " + target.maxHp;
  health.style.setProperty("--hp", (target.hp / target.maxHp) * 100 + "%");
  actionHint.innerHTML =
    '<kbd data-bind="KeyG">' + binds.name("KeyG") + "</kbd> Edit";
}
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(53, 1, 0.04, 250);
const renderer = new T.WebGLRenderer({ antialias: true, alpha:true });
const picker=$("#locker");
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.append(renderer.domElement);
function resize() {
  if(picker.open)return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize();
addEventListener("resize", resize);
const loader = new GLTFLoader();
const wardrobe=await locker(renderer,loader);
let doll=await wardrobe.choose();
resize();
const game=wardrobe.lounge;
const {arena,match}=await import('./arena.mjs?v=75');
const {video,defaultsVideo}=await import('./lounge.mjs?v=74');
const world = island(scene);
if(game.mode!=="grass"){world.toggleFloor();$("#surface").textContent="Tile";}
let record=wardrobe.best;
const runner = new Runner();
scene.add(doll.actor);
// Tiny, staggered glints around the star. The sprites share a single texture.
const gleam = document.createElement("canvas");
gleam.width = gleam.height = 64;
const ink = gleam.getContext("2d");
ink.fillStyle = "#fffbd3";
ink.shadowColor = "#ffbd39";
ink.shadowBlur = 6;
ink.beginPath();
ink.moveTo(32, 1);
ink.quadraticCurveTo(34, 29, 59, 32);
ink.quadraticCurveTo(34, 35, 32, 63);
ink.quadraticCurveTo(30, 35, 5, 32);
ink.quadraticCurveTo(30, 29, 32, 1);
ink.fill();
const shimmer = new T.SpriteMaterial({
  map: new T.CanvasTexture(gleam),
  depthWrite: false,
});
const practice = starPractice(scene, () => doll, shimmer);
const builds = builder(scene, runner, $("#buildbar"), (action = "place") => {
  practice.cue(action);
  doll.signal(action);
});
const equipment = new T.Group();
doll.actor.add(equipment);
const gear = loadout(loader, equipment, scene, practice, builds, wardrobe.wraps);
document.querySelector("header small").textContent=({duel:"1v1",pit:"The Pit",grass:"Playground"})[game.mode];
const field=arena(scene,game.mode,builds);
const online=match(game,scene,runner,builds,practice,wardrobe,field);
const binds = bindings();
const glints = [
  [0.19, 0.54],
  [-0.15, 0.43],
  [-0.07, 0.66],
].map(([z, y]) => {
  const sprite = new T.Sprite(shimmer);
  sprite.position.set(0.014, y, z + 0.07);
  wardrobe.picks.get("star")?.add(sprite);
  return sprite;
});
const shadowMask = document.createElement("canvas");
shadowMask.width = shadowMask.height = 128;
const c = shadowMask.getContext("2d"),
  g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
g.addColorStop(0, "#110a1a9e");
g.addColorStop(1, "#110a1a00");
c.fillStyle = g;
c.fillRect(0, 0, 128, 128);
const contact = new T.Mesh(
  new T.PlaneGeometry(1.35, 0.86),
  new T.MeshBasicMaterial({
    transparent: true,
    map: new T.CanvasTexture(shadowMask),
    depthWrite: false,
  }),
);
contact.rotation.x = -Math.PI / 2;
scene.add(contact);
const dust = new T.InstancedMesh(
  new T.IcosahedronGeometry(1, 0),
  new T.MeshBasicMaterial({
    color: 0xffe3ad,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  }),
  28,
);
dust.frustumCulled = false;
scene.add(dust);
const cloud = [],
  puff = new T.Object3D();
let interval = 0,
  grounded = true;
function trail(dt) {
  interval -= dt;
  if (runner.grounded && (!grounded || (runner.speed > 5.7 && interval < 0))) {
    const count = !grounded ? 8 : runner.slide ? 3 : 1;
    for (let i = 0; i < count && cloud.length < 28; i++) {
      const p = runner.pos.clone().addScaledVector(runner.vel, -0.047);
      p.x += Math.random() * 0.45 - 0.225;
      p.z += Math.random() * 0.45 - 0.225;
      cloud.push({ p, life: 0.32, dir: Math.random() - 0.5 });
    }
    interval = runner.slide ? 0.04 : 0.115;
  }
  grounded = runner.grounded;
  for (let i = cloud.length - 1; i >= 0; i--) {
    const d = cloud[i];
    d.life -= dt;
    if (d.life <= 0) {
      cloud.splice(i, 1);
      continue;
    }
    d.p.y += dt * 0.51;
    d.p.x += d.dir * dt;
    puff.position.copy(d.p);
    puff.scale.setScalar(0.078 * Math.sin((d.life / 0.32) * Math.PI));
    puff.updateMatrix();
    dust.setMatrixAt(i, puff.matrix);
  }
  dust.count = cloud.length;
  dust.instanceMatrix.needsUpdate = true;
}
let autoRun=false;
function setAutoRun(on){
  autoRun=on;
  $("#autoRun").hidden=!on;
}
const keys = new Set(),
  canvas = renderer.domElement;
const cameraDistance = 2.23, shoulderHeight = 1.245, initialPitch = 0.095;
let yaw = online.yaw,
  pitch = initialPitch,
  jump = false,
  drag = false;
let targets = false,
  firstGear = true,
  fromTool = false,
  lockedSwing = false,
  painting = false;
const locked = () => document.pointerLockElement === canvas;
const pointer = { x: innerWidth / 2, y: innerHeight / 2 };
let rightStart = null;
const prefsKey = "nova.stride.controls.v1";
const defaults = {
  releaseEdit: true,
  autoLock: true,
  stayLocked: true,
  steadyCamera: true,
  allowSlide: false,
  quickReset: true,
  timber: true,
  turbo: true,
  lookSpeed: 100,
  buildSpeed: 100,
  editSpeed: 100,
  gearSpeed: 100,
};
let prefs = { ...defaults };
try {
  const stored = JSON.parse(localStorage.getItem(prefsKey));
  for (const key of Object.keys(defaults)) {
    const value = stored?.[key];
    if (typeof value === typeof defaults[key])
      prefs[key] =
        typeof value === "number" ? T.MathUtils.clamp(value, 25, 200) : value;
  }
} catch {}
function syncSettings(save = true) {
  builds.timber = prefs.timber;
  for (const key of Object.keys(defaults)) {
    const field = document.getElementById(key);
    if (field.type === "checkbox") field.checked = prefs[key];
    else {
      field.value = prefs[key];
      field.nextElementSibling.textContent = prefs[key] + "%";
    }
  }
  $("#release").textContent = prefs.releaseEdit
    ? "Edit on release"
    : "Manual confirm";
  $("#release").setAttribute("aria-pressed", String(prefs.releaseEdit));
  if (save) {
    try {
      localStorage.setItem(prefsKey, JSON.stringify(prefs));
    } catch {
      $("#saveStatus").textContent = "Saved for this session only";
    }
  }
}
$("#options").oninput = ({ target }) => {
  if (!Object.hasOwn(defaults, target.id)) return;
  prefs[target.id] =
    target.type === "checkbox" ? target.checked : target.valueAsNumber;
  syncSettings();
};
$("#defaults").onclick = () => {
  prefs = { ...defaults };
  defaultsVideo();
  binds.reset();
  syncSettings();
};
function toggleRelease() {
  prefs.releaseEdit = !prefs.releaseEdit;
  syncSettings();
}
$("#release").onclick = toggleRelease;
syncSettings(false);
function finishEdit(save) {
  painting = placing = false;
  rightStart = null;
  builds.finishEdit(save);
  if (fromTool) buildMode(null, prefs.stayLocked);
}
$("#confirmEdit").onclick = () => finishEdit(true);
$("#cancelEdit").onclick = () => finishEdit(false);
function restorePiece() {
  painting = false;
  builds.undo();
  if (prefs.releaseEdit) finishEdit(true);
}
$("#resetEdit").onclick = restorePiece;
let clickStart = null,
  placing = false,
  queued = 0;
let pressTime = 0,
  slopeLook = 0,
  camRun = 0;
// Keep the same over-shoulder sightline on both wide and narrow screens.
const shoulder = () => Math.min(0.36, 0.218 * camera.aspect);
const repeating = () =>
  prefs.turbo && builds.active && !builds.editing && placing;
const buildPitch = () => pitch - slopeLook;
function place() {
  if(online.dead)return;
  builds.place(yaw, buildPitch(), shoulder(), jump);
}
let swingSequence=0;
function swingPickaxe(){
  if(!doll.swing())return false;
  swingSequence=(swingSequence+1)%65536;
  return true;
}
function swing() {
  if (gear.selected >= 0) {
    practice.enableSound();
    gear.use();
    return;
  }

  practice.enableSound();
  // Buffer one follow-up so a fast double click still plays both arcs.
  queued = swingPickaxe() ? 0 : 0.65;
}
function buildMode(i, keepCapture = false) {
  gear.cancel();
  const entering = !builds.active && i !== null;
  if (builds.editing && prefs.releaseEdit && builds.edited) builds.finishEdit(true);
  const continueBuilding =
    i !== null && (builds.active ? placing : locked() && lockedSwing);
  fromTool = false;
  painting = lockedSwing = false;
  if (builds.active && i === null && gear.selected < 0) practice.cue("draw");
  builds.select(i);
  placing = continueBuilding;
  // Don't drop the floor in a quick wall → floor → ramp sequence
  // when multiple key presses arrive before the next physics step.
  if (repeating()) place();
  clickStart = null;
  queued = 0;
  doll.cancel();
  if (builds.active) practice.reset();
  $("#build").setAttribute("aria-pressed", String(builds.active));
  document.body.classList.toggle("building", builds.active);
  if (entering && prefs.autoLock) captureMouse(true);
  if (
    !builds.active &&
    !keepCapture &&
    gear.selected < 0 &&
    (autoCapture || retryOnClick)
  )
    releaseMouse();
}
$("#build").onclick = () => buildMode(builds.active ? null : 0);
document
  .querySelectorAll("[data-type]")
  .forEach((button, i) => (button.onclick = () => buildMode(i)));
$("#floor").hidden=game.mode!=="grass";
$("#floor").onclick = () => {
  $("#surface").textContent = world.toggleFloor() ? "Grass" : "Tile";
};
const menu = $("#options");
$("#leaveMatch").onclick=async()=>{await game.leave();location.reload()};
let resumeLock = false,
  resumeAuto = false;
$("#info").onclick = () => {
  gear.cancel();
  resumeLock = locked();
  resumeAuto = autoCapture;
  setAutoRun(false);
  keys.clear();
  jump = drag = painting = placing = lockedSwing = false;
  clickStart = rightStart = null;
  queued = 0;
  releaseMouse();
  menu.showModal();
};
$("#resume").onclick = () => {
  menu.close();
  if (resumeLock && (!resumeAuto || prefs.autoLock)) captureMouse(resumeAuto);
};
$("#changeKit").onclick = async () => {
  menu.close();
  if(builds.editing)builds.finishEdit(false);
  equip(-1);
  scene.remove(doll.actor);
  equipment.removeFromParent();
  doll=await wardrobe.choose();
  resize();quality();
  doll.actor.add(equipment);
  scene.add(doll.actor);
  gear.select(-1);
  last=performance.now();
  debt=0;
  canvas.focus({preventScroll:true});
};
// A build shortcut is a user gesture. Request lock here, never on a frame
// or after Esc. Keep manual free look independent of the selected tool.
let autoCapture = false,
  requesting = false,
  retryOnClick = false;
canvas.tabIndex = -1;
function captureFailed() {
  if (!requesting) return;
  requesting = false;
  autoCapture = false;
  $("#look").textContent = binds.name("KeyL") + " · Retry capture";
  $("#aimHint").textContent = retryOnClick
    ? "Click field to capture"
    : "Right drag to look";
}
function captureMouse(auto = false, allowRetry = auto) {
  if(usingPad)return;
  if (locked() || requesting) return;
  autoCapture = auto;
  requesting = true;
  retryOnClick = allowRetry && !!canvas.requestPointerLock;
  canvas.focus({ preventScroll: true });
  if (!canvas.requestPointerLock) return captureFailed();
  try {
    canvas.requestPointerLock()?.catch(captureFailed);
  } catch {
    captureFailed();
  }
}
function releaseMouse() {
  autoCapture = retryOnClick = requesting = false;
  $("#aimHint").textContent = binds.name("KeyL") + " capture mouse";
  if (locked()) document.exitPointerLock();
}
function mouseLook() {
  if (locked() || requesting) releaseMouse();
  else captureMouse();
}
$("#look").onclick = mouseLook;
document.addEventListener("pointerlockerror", captureFailed);
document.addEventListener("pointerlockchange", () => {
  const captured = locked();
  if (captured && !requesting) return releaseMouse();
  requesting = retryOnClick = false;
  $("#look").textContent = captured
    ? "Esc · Release"
    : binds.name("KeyL") + " · Capture mouse";
  $("#aimHint").textContent = captured
    ? "Mouse to aim"
    : binds.name("KeyL") + " capture mouse";
  document.body.classList.toggle("locked", captured);
  if (!captured) {
    gear.cancel();
    autoCapture = painting = placing = lockedSwing = false;
    keys.delete("KeyF");
  }
  drag = false;
  rightStart = null;
  clickStart = null;
});

function equip(index) {
  gear.cancel();
  const previous = gear.selected;
  if (previous === index && !builds.active && gear.held) return;
  if (builds.active) buildMode(null, index >= 0 || prefs.stayLocked);
  clickStart = rightStart = null;
  drag = lockedSwing = placing = painting = false;
  queued = 0;
  doll.cancel();
  gear.select(index);
  practice.reset();
  practice.cue("draw");
  if (index === -1) {
    if (previous >= 0) doll.drawWand();
  } else {
    if (firstGear) {
      targets = true;
      firstGear = false;
    }
    if (prefs.autoLock) captureMouse(true);
  }
}
$("#wand").onclick = () => equip(-1);
$("#gear").onclick = (e) => {
  const button = e.target.closest("[data-slot]");
  if (button) equip(Number(button.dataset.slot));
};
function editAction(){
    if(builds.editing)return finishEdit(true);
    const heldBuild = placing;
    const wasTool = !builds.active;
    // Mouse input can turn the view between frames, especially just after capture.
    updateCamera();
    if (builds.edit(camera)) {
      placing=false;
      painting=heldBuild;
      if (painting) builds.mark(camera,usingPad||locked()?innerWidth/2:pointer.x,usingPad||locked()?innerHeight/2:pointer.y,true);
      gear.cancel();
      drag = lockedSwing = false;
      clickStart = null;
      queued = 0;
      doll.cancel();
      practice.reset();
      fromTool = wasTool;
      $("#build").setAttribute("aria-pressed", "true");
      document.body.classList.add("building");
      if (wasTool && prefs.autoLock) captureMouse(true);
    }
}
function keyDown(e) {
  if(online.dead)return;
  if (picker.open || menu.open || e.metaKey) return;
  document.body.classList.remove("padLook");
  if(e.ctrlKey){
    if(binds.translate("ControlLeft")!=="KeyC" || (e.code!=="ControlLeft"&&!keys.has("KeyC")))return;
    e.preventDefault();
  }
  if (e.code === "Comma" && !e.repeat) {
    e.preventDefault();
    $("#info").click();
    return;
  }
  const code = binds.translate(e.code);
  if (!code) return;
  if (e.code === "Tab" || e.code === "Space") e.preventDefault();
  if (code === "Space") e.preventDefault();
  if (e.repeat) return;
  if(code==="Equal"){e.preventDefault();setAutoRun(!autoRun);return}
  if(["KeyW","KeyS","ArrowUp","ArrowDown","Escape"].includes(code))setAutoRun(false);
  keys.add(code);
  if (code === "KeyL") mouseLook();
  if (code === "KeyM" && !game.room) $("#floor").click();
  if (code === "KeyP") {
    targets = !targets;
    firstGear = false;
  }
  if (code === "KeyB") buildMode(builds.active ? null : 0);
  if (/^Digit[2-5]$/.test(code)) buildMode(Number(code.slice(-1)) - 2);
  if (code === "Escape" && (locked() || requesting)) {
    releaseMouse();
    return;
  }
  if (code === "Escape" && builds.active) {
    if (builds.editing) finishEdit(false);
    else buildMode(null);
  }
  if (builds.editing && code === "KeyH") toggleRelease();
  if(code==="KeyG" || (builds.editing && code==="Enter")){e.preventDefault();editAction()}
  if (code === "KeyT") builds.rotate();
  if (code === "KeyZ") {
    if (builds.editing) restorePiece();
    else if (builds.active || builds.canUndoEdit) builds.undo();
  }
  if (code === "Space") jump = true;
  if (code === "KeyF" && !builds.active) swing();

  if (code === "Digit1") equip(-1);
  if (code === "KeyE")
    equip(gear.selected < 0 || builds.active ? gear.last : -1);
  if (code === "KeyX") equip((gear.selected + 1) % items.length);
  const item = items.findIndex((it) => it.code === code);
  if (item >= 0) equip(item);
  if (code === "KeyR") {
    if (gear.selected>=0 && !builds.active && !e.shiftKey) return gear.reload();
    keys.delete("KeyF");
    if(game.room)return;
    setAutoRun(false);
    runner.reset();
    practice.resetHealth();
    gear.cancel();
    builds.reset();
    buildMode(null);
    queued = 0;
    doll.cancel();
    practice.reset();
    yaw = 0;
    pitch = initialPitch;
    boomDistance = Infinity;
    height = shoulderHeight;
    slopeLook = camRun = 0;
    cloud.length = 0;
    grounded = true;
  }
}
addEventListener("keydown", keyDown);
addEventListener("keyup", (e) => keys.delete(binds.translate(e.code)));
function sideButton(e) {
  if (e.button !== 1 && e.button !== 3 && e.button !== 4) return false;
  const code = "Mouse" + (e.button === 1 ? 3 : e.button + 1);
  if (binds.translate(code) === code) return false;
  e.preventDefault();
  if (e.type === "pointerdown")
    keyDown({ code, preventDefault: () => e.preventDefault() });
  else keys.delete(binds.translate(code));
  return true;
}
addEventListener("blur", () => {
  gear.cancel();
  releaseMouse();
  setAutoRun(false);
  keys.clear();
  placing = false;
  jump = drag = lockedSwing = painting = false;
  clickStart = null;
  queued = 0;
});
function captureDrag(e) {
  // Pointer lock may complete between the click and the drag request.
  if (document.pointerLockElement || requesting) return;
  try { canvas.setPointerCapture(e.pointerId); }
  catch (error) {
    if (!["InvalidStateError","NotFoundError"].includes(error.name)) throw error;
  }
}
canvas.onpointerdown = (e) => {
  if(online.dead)return;
  if (sideButton(e)) return;
  if(e.pointerType==="mouse" && e.button===0 && !locked() && prefs.autoLock){usingPad=false;captureMouse(true)}
  if (gear.held && e.button === 2) gear.focused = true;
  if (!builds.active && gear.selected >= 0 && e.button === 0) {
    if (!locked()) captureDrag(e);
    lockedSwing = true;
    swing();
    return;
  }
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  if (builds.editing && e.button === 2) {
    rightStart = [e.clientX, e.clientY];
    if (!locked()) {
      drag = true;
      captureDrag(e);
    }
    return;
  }
  if (builds.active && e.button === 0) {
    if (
      retryOnClick &&
      !requesting &&
      !builds.editing &&
      e.pointerType === "mouse"
    ) {
      captureMouse(true, false);
    }
    if (builds.editing) {
      painting = true;
      if (!locked()) captureDrag(e);
      updateCamera();
      builds.mark(
        camera,
        locked() ? innerWidth / 2 : e.clientX,
        locked() ? innerHeight / 2 : e.clientY,
        true,
      );
    } else {
      placing = true;
      place();
      if (!locked()) captureDrag(e);
    }
    return;
  }
  if (locked() || requesting) {
    if (e.button === 0) {
      lockedSwing = true;
      swing();
    }
    return;
  }
  pressTime = runner.t;
  clickStart = e.button === 0 ? [e.clientX, e.clientY] : null;
  drag = true;
  captureDrag(e);
};
canvas.onpointerup = (e) => {
  if (sideButton(e)) return;
  if (e.button === 2 && gear.focused) {
    gear.focused = false;
    if (!locked()) drag = false;
    return;
  }
  if (builds.editing && e.button === 2 && rightStart) {
    restorePiece();
  }
  rightStart = null;
  if (painting && builds.editing && e.button === 0) {
    if (locked()) { updateCamera(); builds.mark(camera, innerWidth / 2, innerHeight / 2, false); }
    else builds.mark(camera, e.clientX, e.clientY, false);
    if (prefs.releaseEdit && builds.edited) finishEdit(true);
  }
  placing = painting = lockedSwing = false;
  if (drag && clickStart && e.button === 0) swing();
  drag = false;
  clickStart = null;
};
canvas.onlostpointercapture = () => {
  if (locked()) return;
  gear.focused = false;
  placing = lockedSwing = painting = false;
  drag = false;
  clickStart = null;
};
canvas.oncontextmenu = (e) => e.preventDefault();
// Pointer events only report the first pressed and last released mouse
// button. Handle the middle of a two-button gesture as well.
canvas.addEventListener("mousedown", (e) => {
  if (!gear.held || (e.buttons & 3) !== 3) return;
  if (e.button === 0) {
    lockedSwing = true;
    swing();
  }
  if (e.button === 2) {
    gear.focused = true;
    if (!locked()) drag = true;
  }
});
document.addEventListener("mouseup", (e) => {
  if (!gear.held || !e.buttons) return;
  if (e.button === 0) lockedSwing = false;
  if (e.button === 2) {
    gear.focused = false;
    drag = false;
  }
});
canvas.onpointermove = (e) => {
  pointer.x = e.clientX;
  pointer.y = e.clientY;
  if (
    rightStart &&
    Math.hypot(e.clientX - rightStart[0], e.clientY - rightStart[1]) > 4
  )
    rightStart = null;
  if (locked()) return;
  if (builds.editing && painting && e.buttons & 1)
    builds.mark(camera, e.clientX, e.clientY, false);
  if (drag) {
    if (
      clickStart &&
      Math.hypot(e.clientX - clickStart[0], e.clientY - clickStart[1]) > 4
    )
      clickStart = null;
    look(e);
  }
};
function look(e) {
  if (
    locked() &&
    rightStart &&
    Math.abs(e.movementX) + Math.abs(e.movementY) > 3
  )
    rightStart = null;
  const sensitivity =
    (0.0035 *
      (builds.editing
        ? prefs.editSpeed
        : builds.active
          ? prefs.buildSpeed
          : gear.selected >= 0
            ? prefs.gearSpeed
            : prefs.lookSpeed)) /
    100;
  const targeting=gear.focused&&!builds.active?video.ads/100:1;
  const turn = -e.movementX * sensitivity * video.mouseX/100 * targeting;
  const rise = e.movementY * sensitivity * video.mouseY/100 * targeting * (video.invert?-1:1);
  // Sample the arc of a flick while holding build, even at low frame rates.
  if (repeating()) {
    const steps = Math.min(12, Math.ceil(Math.abs(turn) / 0.48));
    for (let i = 1; i < steps; i++) {
      const mix = i / steps;
      const aim = T.MathUtils.clamp(
        pitch + rise * mix,
        -1.22,
        1.36,
      );
      builds.place(yaw + turn * mix, aim - slopeLook, shoulder(), jump);
    }
  }
  yaw += turn;
  pitch = T.MathUtils.clamp(pitch + rise, -1.22, 1.36);
  if (repeating()) place();
}
document.addEventListener("mousemove", (e) => {
  document.body.classList.remove("padLook");
  if (locked()) {
    look(e);
    // The last input in a fast stroke can arrive after the previous
    // render but before pointerup. Sample it while the button is down.
    if (painting && builds.editing) {
      updateCamera();
      builds.mark(camera, innerWidth / 2, innerHeight / 2, false);
    }
  }
});
let lastReset = -Infinity;
canvas.onwheel = (e) => {
  if (menu.open || e.ctrlKey) return;
  e.preventDefault();
  if (prefs.quickReset && !e.altKey) {
    if (e.deltaY <= 0 || e.timeStamp - lastReset < 180) return;
    const wasTool = !builds.active;
    if (!builds.editing) {
      updateCamera();
      if (!builds.edit(camera, true)) return;
      fromTool = wasTool;
    }
    lastReset = e.timeStamp;
    builds.undo();
    finishEdit(true);
    return;
  }

};
const held = (...codes) => (codes.some((key) => keys.has(key)) ? 1 : 0);
const aim = new T.Vector3(),
  input = {};
let last = performance.now(),
  debt = 0,
  height = shoulderHeight;
document.addEventListener("visibilitychange",()=>{
  last=performance.now();
  debt=0;
});
let autoTier=2,elapsed=0,frames=0,stable=0,ceilingTier=3;
function quality(){
 const tier=({Low:0,Medium:1,High:2,Epic:3})[video.quality]??autoTier;
 const scale=[.65,.85,1,1.35][tier];
 world.quality(tier);
 const label=document.querySelector("#video .adjust button:last-child");
 if(label)label.textContent=video.quality==="Auto"?"Auto · "+["Low","Medium","High","Epic"][tier]:"Auto";
 renderer.setPixelRatio(Math.min(devicePixelRatio,scale));
 renderer.shadowMap.enabled=scale>=.85;
 canvas.style.filter=video.brightness===100?'':'brightness('+video.brightness+'%)'
}
addEventListener('royaleQuality',quality);addEventListener('resize',()=>{if(!picker.open)quality()});quality();
const pollPad=controller();
let usingPad=false;
const commands={
  get building(){return builds.active},get editing(){return builds.editing},
  mode:buildMode,edit:editAction,reset:restorePiece,rotate:()=>builds.rotate(),
  menu:()=>$("#info").click(),jump:()=>jump=true,
  swap:()=>equip(gear.selected<0||builds.active?gear.last:-1),
  cycle:d=>equip(gear.selected<0?(d>0?0:items.length-1):(gear.selected+d+items.length)%items.length),
  reload:()=>{if(gear.held)gear.reload()},aim:v=>gear.focused=v,
  fire:v=>{lockedSwing=v;if(v)swing()},
  hold:v=>placing=v,place:()=>{placing=true;place()},
  paint:(v,confirm)=>{
    painting=v&&!!builds.editing;
    if(painting)builds.mark(camera,innerWidth/2,innerHeight/2,true);
    else if(confirm&&builds.editing&&prefs.releaseEdit&&builds.edited)finishEdit(true);
  }
};
function frame(ms) {
  if(video.limit&&ms-last<1000/video.limit-1){requestAnimationFrame(frame);return}
  const dt = Math.max(0, Math.min(0.1, (ms - last) * 0.001));
  last = ms;
  if (picker.open || menu.open || document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  if(online.dead){
    gear.cancel();keys.clear();setAutoRun(false);jump=placing=painting=lockedSwing=false;queued=0;clickStart=null;debt=0;
    doll.actor.visible=false;
    const spawnYaw=online.deathView(dt,camera);
    if(spawnYaw!==null){yaw=spawnYaw;doll.actor.visible=true;doll.actor.position.copy(runner.pos);updateCamera(0,runner.pos)}
    online.tick(dt,yaw,false,camera,null,swingSequence);renderer.render(scene,camera);requestAnimationFrame(frame);return;
  }
  const pad=video.pad!=="Off" && navigator.getGamepads?.()?.find(p=>p?.mapping==="standard");
  usingPad=true;
  const stick=pollPad(pad,video,dt,commands);
  usingPad=false;
  if(menu.open){requestAnimationFrame(frame);return}
  if(stick.center)document.body.classList.add("padLook");
  if(!pad)document.body.classList.remove("padLook");
  document.body.classList.toggle("proBinds",video.pad==="Builder Pro");
  if(stick.z)setAutoRun(false);
  yaw+=stick.turn;pitch=T.MathUtils.clamp(pitch+stick.tilt,-1.22,1.36);
  elapsed+=dt;frames++;
  if(elapsed>=1){
    const rate=frames/elapsed;
    online.fps.textContent=video.fps?Math.round(rate)+' FPS':'';
    if(video.quality==='Auto'){
      const target=Math.min(video.limit||60,60);
      stable=rate<target*.75?Math.min(-1,stable-1):rate>target*.95?Math.max(1,stable+1):0;
      if(stable<=-2&&autoTier>0){
        ceilingTier=--autoTier;stable=0;quality();
      }else if(stable>=6&&autoTier<ceilingTier){
        autoTier++;stable=0;quality();
      }
    }
    elapsed=frames=0;
  }
  Object.assign(input, {
    yaw,
    x: stick.x || held("KeyA", "ArrowLeft") - held("KeyD", "ArrowRight"),
    z: stick.z || (autoRun ? 1 : held("KeyW", "ArrowUp")) - held("KeyS", "ArrowDown"),
    fast: autoRun || !!(stick.fast||held("ShiftLeft", "ShiftRight")) !== video.sprint,
    slow: held("KeyQ"),
    low: stick.low||held("KeyC"),
    allowSlide: prefs.allowSlide,
  });
  debt += dt;
  while (debt >= 1 / 120) {
    input.jump = jump;
    runner.step(1 / 120, input, builds);
    field.constrain(runner);
    if (repeating()) place();
    jump = false;
    debt -= 1 / 120;
  }
  // A short press is a single swing. A stationary held click repeats,
  // while a drag still turns the camera without swinging.
  if (!builds.active && clickStart && runner.t - pressTime > 0.115) {
    clickStart = null;
    lockedSwing = true;
    swing();
  }
  if (!builds.active && (queued > 0 || keys.has("KeyF") || lockedSwing)) {
    if (gear.selected >= 0) gear.use();
    else if (swingPickaxe()) queued = 0;
    else queued = Math.max(0, queued - dt);
  }
  const ramp = runner.platform;
  const facingRamp =
    runner.grounded && ramp?.type === 2
      ? Math.sin(yaw) * ramp.dx + Math.cos(yaw) * ramp.dz
      : 0;
  slopeLook +=
    ((prefs.steadyCamera ? 0 : facingRamp) *
      0.205 *
      (1 - T.MathUtils.smoothstep(Math.abs(pitch), 0.2, 0.65)) -
      slopeLook) *
    (1 - Math.exp(-dt * 10));
  const cameraPace =
    runner.stride *
    (0.25 + 0.75 * T.MathUtils.smoothstep(runner.gaitSpeed, 2, 5.7));
  camRun += (cameraPace - camRun) * (1 - Math.exp(-dt * 8));
  runner.aimPitch = buildPitch();
  gear.reloadKey=binds.name("KeyR");
  gear.preparePose(dt,camera);
  doll.apply(runner, dt, builds, gear);
  // Interpolate only the displayed transform. Placement and collision
  // continue to use the authoritative 120 Hz physics position.
  const visual=doll.actor.position;
  if(runner.previous.distanceToSquared(runner.pos)<1)
    visual.lerpVectors(runner.previous,runner.pos,debt*120);
  for (let i = 0; i < glints.length; i++) {
    const phase = (runner.t * 0.52 + i / 3) % 1;
    glints[i].visible = phase < 0.22;
    if (glints[i].visible)
      glints[i].scale.setScalar(0.105 * Math.sin((Math.PI * phase) / 0.22));
  }
  trail(dt);
  contact.position.set(visual.x, runner.ground + 0.022, visual.z);
  contact.visible = !runner.platform || runner.platform.type === 1;
  contact.material.opacity = 0.9 / (1 + (runner.pos.y - runner.ground) * 3);
  height +=
    (prefs.steadyCamera ? shoulderHeight + visual.y - runner.duck * .29 - height : shoulderHeight -
      0.055 * camRun +
      visual.y -
      Math.min(0.22, Math.max(0, runner.pos.y - runner.ground) * 0.16) -
      runner.duck * .29 -
      runner.lift * 0.19 -
      height) *
    (1 - Math.exp(-dt * (prefs.steadyCamera ? 32 : 16)));
  updateCamera(dt,visual);
  world(runner, camera, builds);
  if (builds.editing) {
    const centered=locked()||document.body.classList.contains("padLook");
    const x = centered ? innerWidth / 2 : pointer.x,
      y = centered ? innerHeight / 2 : pointer.y;
    if (painting) builds.mark(camera, x, y, false);
    else builds.hover(camera, x, y);
  }
  builds.update(yaw, camera, buildPitch(), shoulder(), prefs, binds.name);
  if(builds.count>record){
    record=builds.count;
    try{localStorage.setItem("royale.best",String(record));}catch{}
  }
  const hit = practice.update(
    dt,
    runner.t,
    camera,
    !!game.room || builds.active || !targets,
    builds,
  );
  online.tick(dt,yaw,builds.active,camera,gear,swingSequence);
  gear.update(dt, camera);
  const label = $("#state b");
  const action = builds.editing
    ? "Editing"
    : hit
      ? targets
        ? "Star hit!"
        : "Hit!"
      : doll.swinging
        ? "Swing"
        : runner.label;
  if (label.textContent !== action) label.textContent = action;
  const speed = runner.speed.toFixed(1) + " m/s";
  if ($("#state span").textContent !== speed)
    $("#state span").textContent = speed;
  hud();
  renderer.render(scene, camera);
  if (!$("#boot").hidden) $("#boot").hidden = true;
  requestAnimationFrame(frame);
}
const pivot = new T.Vector3();
let boomDistance = Infinity;
let stairOffset=0, stairTarget=0, stairFocus=null;
function updateCamera(dt = 0, pos = doll.actor.position) {
  const stair=builds.editingRamp ? builds.focus(camera) : null;
  if(stair!==stairFocus){
    stairFocus=stair;
    stairTarget=stair ? Math.atan2(height-stair.y-.085,
      Math.max(.85,Math.hypot(stair.x-runner.pos.x,stair.z-runner.pos.z)))-buildPitch() : 0;
  }
  if(stair && painting) stairTarget=stairOffset;
  stairOffset+=(stairTarget-stairOffset)*(1-Math.exp(-24*dt));
  const a = yaw,
    offset = shoulder(),
    tilt = T.MathUtils.clamp(buildPitch()+stairOffset,-1.22,1.36);
  const right = Math.cos(a),
    forward = Math.sin(a);
  aim.set(
    pos.x - offset * right,
    Math.max(height, pos.y + 0.72),
    pos.z + offset * forward,
  );
  pivot.set(pos.x, aim.y, pos.z);
  if (offset)
    aim.lerpVectors(pivot, aim, builds.cameraReach(pivot, aim) / offset);
  const distance = cameraDistance;
  camera.position
    .set(-forward * Math.cos(tilt), Math.sin(tilt), -right * Math.cos(tilt))
    .multiplyScalar(distance)
    .add(aim);
  // Looking up on a high platform must not orbit the camera below
  // the player's feet. Shorten the arm along the aim line instead.
  const drop = aim.y - camera.position.y;
  const maxDrop = aim.y - pos.y - 0.42;
  if (drop > maxDrop) camera.position.lerp(aim, 1 - maxDrop / drop);
  camera.lookAt(aim);
  const reach = builds.cameraReach(aim, camera.position);
  // Retract immediately, ease back out after clearing a corner.
  boomDistance =
    boomDistance >= reach
      ? reach
      : boomDistance + (reach - boomDistance) * (1 - Math.exp(-21 * dt));
  const full = camera.position.distanceTo(aim);
  if (boomDistance < full) camera.position.lerp(aim, 1 - boomDistance / full);
  field.protect?.(camera,aim);
  doll.actor.visible = camera.position.distanceToSquared(pivot) > 0.095;
  camera.updateMatrixWorld();
}
frame(performance.now());
