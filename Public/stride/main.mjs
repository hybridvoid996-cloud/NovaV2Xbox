import {currentPad,watchPads} from "./pad-guide.mjs?v=151";
import {controller,rumble,mouseTurn,steer} from "./controller.mjs?v=151";
import {prefs,defaults,save,graphics,runtime,verticalFov,pictureFilter,styleCrosshair} from "./settings.mjs?v=151";
import {openSettings,settingsOpen} from "./preferences.mjs?v=151";
import { bindings } from "./bindings.mjs?v=151";
import { guard } from "./tabguard.mjs?v=1";
import { gadgets, flights, punch } from "./gadgets.mjs?v=151";
import { loadout, items } from "./loadout.mjs?v=151";
import { recoilState, recoilPush, recoilStep, recoilClear } from "./recoil.mjs?v=1";
import { scopeState, scopeStep, scopeView, eyeTo } from "./scope.mjs?v=2";
import * as T from "/vendor/three/three.module.min.js";
import { mouseFilter } from "./mouse.mjs?v=146";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { Runner } from "./motion.mjs?v=freebuild-151";
import { locker } from "./locker.mjs?v=151";
import { island } from "./island.mjs?v=145";
import { meet, shadowKit, rehearse } from "./groom.mjs?v=147";
import { starPractice } from "./stars.mjs?v=151";
import { pack } from "./pack.mjs?v=151";
import { twistOf, titleOf } from "./twists.mjs?v=1";
import { emoteWheel } from "./emote-wheel.mjs?v=2";
import { builder } from "./build.mjs?v=151";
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
let trackedRemote, lastHeading, tracked, trackedHp, trackedEditing, editStatus;
function hud() {
  const degrees = ((((-yaw * 180) / Math.PI) % 360) + 360) % 360;
  if (degrees !== lastHeading) {
    heading.textContent = Math.round(degrees) % 360;
    tape.style.transform = "translateX(" + -degrees * 2.8 + "px)";
    lastHeading = degrees;
  }
  const nearby = builds.count ? builds.focus(camera) : null;
  // A gun can hit beyond edit reach. Keep the actual struck piece visible after recoil.
  const target = (!builds.active && builds.recentHit) || nearby;
  const targetHp = target && Math.ceil(target.hp);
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
    targetHp === trackedHp &&
    trackedEditing === builds.editing
  )
    return;
  trackedRemote = remote;
  actionHint.hidden = remote;
  tracked = target;
  trackedHp = targetHp;
  trackedEditing = builds.editing;
  document.body.classList.toggle("editing", trackedEditing);
  focusBar.hidden = trackedEditing || !target;
  if (!target) return;
  actionHint.hidden = remote || !builds.editable(target);
  health.textContent = targetHp + " / " + target.maxHp;
  health.style.setProperty("--hp", (targetHp / target.maxHp) * 100 + "%");
  actionHint.innerHTML =
    '<kbd data-bind="KeyG">' + binds.name("KeyG") + "</kbd> Edit";
}
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(verticalFov(prefs.fov), 1, 0.04, 250);
const renderer = new T.WebGLRenderer({ antialias: prefs.antialias, alpha:true });
const picker=$("#locker");
// Builds between the camera and the player are cut open.
renderer.localClippingEnabled = true;
// Checking every shader for mistakes makes the game wait for the graphics card.
renderer.debug.checkShaderErrors = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
document.body.append(renderer.domElement);
function resize() {
  if(picker.open)return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
  // A window that is hidden while it loads has no size at all.
  const w = innerWidth || 1280, h = innerHeight || 720;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
resize();
addEventListener("resize", resize);
const loader = new GLTFLoader();
// Crouch and forward (Ctrl + W) must not close the tab in the middle of a match.
let inMatch=false;
const tab=guard({crouch:()=>bindings().translate("ControlLeft")==="KeyC"?"ControlLeft":"",playing:()=>inMatch&&!picker.open});
const wardrobe=await locker(renderer,loader);
watchPads();
let doll=await wardrobe.choose();
inMatch=true;
// Let the loading screen paint before the scene setup holds the main thread.
await Promise.race([new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))),new Promise(done=>setTimeout(done,150))]);
resize();
const game=wardrobe.lounge;
// Battle royale runs on its own island. The other modes share the small field.
const dropping=!!twistOf(game.mode)||["lateSolo","lateDuos","lateTrios","zone","zonePrivate","solo","duos","trios","squads"].includes(game.mode);
const {arena,match,battle,newKit}=await import(dropping?'./royale.mjs?v=151':'./arena.mjs?v=151');
document.body.classList.toggle("dropping",dropping);
if(dropping){camera.near=.07;camera.far=1700;camera.updateProjectionMatrix()}
if(game.mode==='pit'||game.mode==='duel'){camera.far=460;camera.updateProjectionMatrix()}
const video=prefs;
const world = island(scene, dropping);
if(game.mode==="pit")world.bare(true,.0016);
if(game.mode==="duel")world.bare(false,.0032);
if(game.mode!=="grass"&&!dropping)$("#surface").textContent="Tile";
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
// A whole tower can fall at once. A few cracks tell that story better than forty.
let crumbled = 0, crumbles = 0;
function crumble(stuff, far) {
  const now = performance.now(); if (now - crumbled > 260) { crumbled = now; crumbles = 0; }
  if (far < 60 && crumbles++ < 3) practice.crack(stuff, far);
}
const builds = builder(scene, runner, $("#buildbar"), (action = "place", stuff, far) => {
  if (action === "break") return void crumble(stuff, far);
  if (action === "tile" || action === "open" || action === "near") return practice.cue(action, stuff, far);
  practice.cue(action, stuff);
  doll.signal(action);
});
const equipment = new T.Group();
doll.actor.add(equipment);
const gear = loadout(loader, equipment, scene, practice, builds, wardrobe.wraps, dropping?newKit():null,game.mode==="pit"||game.mode==="duel");
document.querySelector("header small").textContent=({lateSolo:"Late Game · Solo",lateDuos:"Late Game · Duos",lateTrios:"Late Game · Trios",zone:"Zone Wars",zonePrivate:"Zone Wars · Private",duel:"1v1",pit:"The Pit",grass:"Playground",solo:"Battle Royale · Solo",duos:"Battle Royale · Duos",trios:"Battle Royale · Trios",squads:"Battle Royale · Squads"})[game.mode]||titleOf(game.mode);
const field=dropping?null:arena(scene,game.mode,builds);
if(field?.limit)runner.limit=field.limit;
const wheel=emoteWheel({slots:()=>wardrobe.emotes,runner,practice,ready:()=>!online.dead&&!online.waiting&&runner.grounded&&!runner.sky&&!runner.knees&&!builds.active});
const online=dropping?battle({game,scene,runner,builds,practice,wardrobe,kit:gear.kit,gear,doll:()=>doll,equip:(i)=>equip(i)}):match(game,scene,runner,builds,practice,wardrobe,field,()=>doll);
const binds = bindings();
// The Playground has the movement gear too, with charges that never run out.
const trick=game.mode==="grass"?gadgets({scene,runner,practice,cast(o,d,far){
  const floor=practice.floorHit?.(o,d,far),found={at:1},end={x:o.x+d.x*far,y:o.y+d.y*far,z:o.z+d.z*far},wall=builds.count&&builds.between(o,end,found);
  const reach=Math.min(floor?floor.point.distanceTo(o):Infinity,wall?found.at*far:Infinity);
  return reach<Infinity?{point:o.clone().addScaledVector(d,reach)}:null;
},touch(a,b){
  // A practice star on the way sets it off.
  let met=false;practice.splash(b,d=>{met||=d<.85;return 0});return met?b.clone():null;
},popped(at,id){
  const how=flights[id].boom;if(!how)return;
  for(const hit of practice.splash(at,d=>punch(how,Math.max(0,d-.4))))practice.fx?.number(hit,()=>hit.at,hit.damage,"body");
  for(const [p,d] of builds.within(at,how.reach*.8))builds.harm(p,how.wreck*(1-.55*d/how.reach),at);
}}):null;
const trickTip=new T.Vector3();
if(trick)gear.onGadget=(item,origin,dir,muzzle)=>trick.fire(item.id,origin,dir,muzzle);
let bagged=null;
{
  // Maps and the inventory need the mouse. Give it back when they close.
  let recapture=false;
  const onPanel=open=>{
    if(open){recapture||=locked()||requesting;gear.cancel();releaseMouse()}
    else {if(recapture&&!online.dead)captureMouse(true);recapture=false}
  };
  const useKey=()=>binds.name("KeyE"),closeKey=code=>binds.translate(code)==="Tab";
  if(dropping)Object.assign(online,{interactKey:useKey,bagKey:closeKey,onPanel});
  else bagged=pack({scene,runner,gear,builds,practice,equip:i=>equip(i),panel:onPanel,closeKey,useKey,floats:game.mode==="grass",pads:field?.racks,stations:field?.stations,use:station});
  $("#pack").onclick=()=>{$("#pack").blur();openBag()};
}
// Rings on the arena floors that do something when you press the interact key.
function station({kind}) {
  if (kind === "kit") return bagged.outfit();
  if (kind === "reset") return online.resetBuilds?.();
  if (kind === "lift") {
    const [x,y,z,turned] = field.spawn(Math.floor(Math.random()*12));
    runner.pos.set(x,y,z);runner.previous.copy(runner.pos);runner.ground=y;runner.vel.set(0,0,0);runner.vy=0;runner.grounded=true;runner.platform=null;
    yaw=turned;height=y+shoulderHeight;practice.cue("draw");
  }
}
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
  if (video.effects!=="Low" && runner.grounded && (!grounded || (runner.speed > 5.7 && interval < 0))) {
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
const cameraDistance = 2.62, sprintFov = 5, shoulderHeight = 1.245, initialPitch = 0.095;
// Aiming brings the camera right up behind the shoulder.
const aimDistance = 1.02, scopeDistance = 1.7, aimSide = .06;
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
const mats = document.querySelectorAll("#mats button");
const stuff = { wood: true, brick: false, metal: "metal" };
for (const button of mats) button.onclick = () => { prefs.timber = stuff[button.dataset.stuff]; syncSettings(); };
function syncSettings(write = true) {
  builds.timber = prefs.timber;
  for (const button of mats) button.setAttribute("aria-pressed", String(stuff[button.dataset.stuff] === prefs.timber));
  $("#release").textContent = prefs.releaseEdit
    ? "Edit on release"
    : "Manual confirm";
  $("#release").setAttribute("aria-pressed", String(prefs.releaseEdit));
  if (write) save();
}
let sure;
$("#defaults").onclick = (e) => {
  // This clears every tab and the keybinds, so ask for a second click.
  const button = e.currentTarget, done = () => { clearTimeout(sure); sure = 0; button.textContent = "Reset all settings"; };
  if (!sure) {
    button.textContent = "Click again to reset";
    sure = setTimeout(done, 3500);
    return;
  }
  done();
  Object.assign(prefs, defaults);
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
let sampledYaw = 0, sampledPitch = 0;
function place() {
  if(online.dead)return;
  sampledYaw = yaw;
  sampledPitch = pitch;
  builds.place(yaw, buildPitch(), shoulder(), jump);
}
let swingSequence=0;
function swingPickaxe(){
  if(!doll.swing())return false;
  swingSequence=(swingSequence+1)%65536;
  return true;
}
function swing() {
  if(online.locked||online.waiting)return;
  if (gear.selected >= 0) {
    practice.enableSound();
    gear.use();
    return;
  }

  practice.enableSound();
  // Buffer one follow-up so a fast double click still plays both arcs.
  queued = swingPickaxe() ? 0 : 0.65;
}
// What you are standing on, for your steps.
function underfoot() { const p = runner.platform; return p ? (p.metal ? "metal" : p.wood ? "wood" : "brick") : online.footing?.() ?? (game.mode === "grass" ? "grass" : "brick"); }
// Buttons answer softly. While you play the mouse belongs to the game, so this is for menus.
const pressable = "button,select,input,[role=button],[role=tab],[role=option]"; let overOne = null;
document.addEventListener("pointerover", (e) => { const b = e.target.closest?.(pressable); if (b !== overOne) { overOne = b; if (b && !b.disabled && e.pointerType === "mouse") practice.note("over"); } });
document.addEventListener("click", (e) => { if (e.isTrusted && e.target.closest?.(pressable)) { practice.enableSound(); practice.note("click"); } }, true);
let lastPiece = 0;
function buildMode(i, keepCapture = false) {
  if(i!==null&&online.plain){online.refuse();return}
  if(online.locked&&i!==null)return;
  gear.cancel();
  const entering = !builds.active && i !== null;
  if (entering) practice.note("plan"); else if (i !== null && i !== lastPiece) practice.note("piece");
  if (i !== null) lastPiece = i;
  if (builds.editing && prefs.releaseEdit && builds.edited) builds.finishEdit(true);
  const continueBuilding =
    i !== null && (builds.active ? placing : locked() && lockedSwing);
  fromTool = false;
  painting = lockedSwing = false;
  if (builds.active && i === null && gear.selected < 0) practice.cue("axe");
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
$("#build").onclick = () => buildMode(builds.active ? null : prefs.resetBuild ? 0 : lastPiece);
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
$("#openPrefs").onclick = () => {
  menu.close();
  openSettings(() => menu.showModal());
};
const paused = () => menu.open || settingsOpen();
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
    // Not every browser can skip the system's mouse acceleration.
    if (prefs.rawMouse)
      canvas.requestPointerLock({ unadjustedMovement: true })
        ?.catch((error) => error.name === "NotSupportedError" ? canvas.requestPointerLock() : Promise.reject(error))
        ?.catch(captureFailed);
    else canvas.requestPointerLock()?.catch(captureFailed);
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
  if (captured) tab.captured();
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
  // Empty hotbar slots do nothing.
  if(index===null||online.locked&&index!==-1)return;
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
  practice.cue(index === -1 ? "axe" : "gun", undefined, items[index]?.id);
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
$("#bag").onclick = $("#gear").onclick = (e) => {
  const button = e.target.closest("[data-slot]");
  if (button) equip(gear.pick(Number(button.dataset.slot)));
};
function editAction(){
    if(online.locked&&!builds.editing)return;
    if(builds.editing)return finishEdit(true);
    const heldBuild = placing;
    const wasTool = !builds.active;
    // Mouse input can turn the view between frames, especially just after capture.
    updateCamera();
    const aimed=builds.focus(camera);
    if(aimed&&!builds.editable(aimed)){online.say?.("You can only edit your own builds");return}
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
      if (wasTool && !usingPad && prefs.autoLock) captureMouse(true);
    }
}
function openBag(){if(online.dead)return;if(dropping)return online.bag();keys.clear();bagged.toggle()}
function keyDown(e) {
  if(online.dead)return;
  if (picker.open || paused() || e.metaKey) return;
  document.body.classList.remove("padLook");
  if(e.ctrlKey){
    if(binds.translate("ControlLeft")!=="KeyC" || (e.code!=="ControlLeft"&&!keys.has("KeyC")))return;
    e.preventDefault();
  }
  if (wheel.open) {
    if (e.code === "Escape") { e.preventDefault(); wheel.close(); return; }
    if (/^Digit[1-8]$/.test(e.code)) { e.preventDefault(); if (!e.repeat) wheel.digit(Number(e.code.slice(5))); return; }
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
  if(code==="KeyO"){keys.delete(code);if(builds.active&&!builds.editing)buildMode(null);wheel.toggle(yaw);return}
  if(code==="Tab"){wheel.close();return openBag()}
  if(code==="KeyE"&&bagged?.interact())return;
  if(dropping){
    if(code==="KeyM")return online.map();
    if(code==="KeyN")return online.ping(camera);
    if(code==="KeyJ")return online.discard();
    if(code==="KeyE"&&online.interact())return;
  }
  if (code === "KeyM" && !game.room) $("#floor").click();
  if (code === "KeyP" && online.resetBuilds) return online.resetBuilds();
  if (code === "KeyP") {
    targets = !targets;
    firstGear = false;
  }
  if (code === "KeyB") buildMode(builds.active ? null : prefs.resetBuild ? 0 : lastPiece);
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
  // The reload key turns the piece while a blueprint is out.
  if (code === "KeyR" && builds.active) {
    if (!builds.editing) builds.rotate();
    return;
  }
  if (code === "KeyZ") {
    if (builds.editing) restorePiece();
    else if (builds.active || builds.canUndoEdit) builds.undo();
  }
  if (code === "Space") jump = true;
  if (code === "KeyF" && !builds.active) swing();

  if (code === "Digit1") equip(-1);
  if (code === "KeyE")
    equip(gear.selected < 0 || builds.active ? gear.last : -1);
  if (code === "KeyX") equip(gear.beside(1));
  const item = items.findIndex((it) => it.code === code);
  if (item >= 0) equip(gear.pick(item));
  if (code === "KeyR") {
    if (gear.selected>=0 && !builds.active && !e.shiftKey) return gear.reload();
    keys.delete("KeyF");
    if(game.room)return;
    setAutoRun(false);
    runner.reset();
    trick?.clear();
    practice.resetHealth();
    gear.cancel();
    bagged?.restore();
    builds.reset();
    buildMode(null);
    queued = 0;
    doll.cancel();
    practice.reset();
    yaw = 0;
    pitch = initialPitch;
    height = shoulderHeight;
    slopeLook = camRun = 0;
    cloud.length = 0;
    grounded = true;
  }
}
addEventListener("keydown", keyDown);
addEventListener("keyup", (e) => { const code = binds.translate(e.code); keys.delete(code); if (code === "KeyO") wheel.release(); });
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
// With toggle targeting, the second press lets go instead of the release.
function aimPress() { gear.focused = prefs.toggleAim ? !gear.focused : true; }
function aimRelease() { if (!prefs.toggleAim) gear.focused = false; }
canvas.onpointerdown = (e) => {
  if(online.dead)return;
  if (sideButton(e)) return;
  if (wheel.open) { if (e.button === 0) wheel.choose(); else wheel.close(); return; }
  if(dropping&&e.button===1){e.preventDefault();return online.ping(camera)}
  if(e.pointerType==="mouse" && e.button===0 && !locked() && prefs.autoLock){usingPad=false;captureMouse(true)}
  if (gear.held && e.button === 2) aimPress();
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
  if (builds.active && !builds.editing && e.button === 2 && locked()) {
    const order = [true, false, "metal"];
    prefs.timber = order[(order.indexOf(prefs.timber) + 1) % 3];
    syncSettings();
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
    aimRelease();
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
  if (e.button === 0 && repeating() && (yaw !== sampledYaw || pitch !== sampledPitch)) place();
  placing = painting = lockedSwing = false;
  if (drag && clickStart && e.button === 0) swing();
  drag = false;
  clickStart = null;
};
canvas.onlostpointercapture = () => {
  if (locked()) return;
  aimRelease();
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
    aimPress();
    if (!locked()) drag = true;
  }
});
document.addEventListener("mouseup", (e) => {
  if (!gear.held || !e.buttons) return;
  if (e.button === 0) lockedSwing = false;
  if (e.button === 2) {
    aimRelease();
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
// A mouse stroke owns the view until the player deliberately moves the right stick.
let mouseView = true, stickReleased = false;
function takeMouseView() {
  if (!mouseView) {
    // Preserve the displayed angle when switching away from a tilted controller view.
    pitch = T.MathUtils.clamp(buildPitch() + (online.tilt || 0), -1.22, 1.36);
    slopeLook = 0;
    mouseView = true;
  }
  stickReleased = false;
}
const steady = mouseFilter();
function turnView([turn, rise]) {
  if (!turn && !rise) return;
  yaw += turn;
  pitch = T.MathUtils.clamp(pitch + rise, -1.22, 1.36);
}
// The separate mouse readings inside the step that comes next.
let readings = null;
document.addEventListener("pointermove", e => { readings = locked() ? e.getCoalescedEvents?.().map(q => [q.movementX, q.movementY]) : null; }, { capture: true, passive: true });
function look(e) {
  if (!e.movementX && !e.movementY) return;
  const [movedX, movedY] = locked() ? steady.step(e.movementX, e.movementY, e.timeStamp, readings) : [e.movementX, e.movementY];
  if (!movedX && !movedY) return;
  if (wheel.open) return wheel.point(movedX, movedY);
  takeMouseView();
  if (
    locked() &&
    rightStart &&
    Math.abs(e.movementX) + Math.abs(e.movementY) > 3
  )
    rightStart = null;
  const [across, upward] = mouseTurn(prefs, {
    editing: builds.editing, building: builds.active, armed: gear.selected >= 0,
    aiming: gear.focused, scoped: gear.scoped || items[gear.selected]?.long,
  });
  // The glass zooms in further than it used to, so the mouse slows down with it.
  const calm = gear.scoping ? .68 : 1;
  const turn = -movedX * across * calm;
  const rise = movedY * upward * calm;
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
  turnView([turn, rise]);
  // Physics samples at 120 Hz. Only check extra points for fast mouse strokes.
  if (repeating() && Math.max(Math.abs(yaw-sampledYaw), Math.abs(pitch-sampledPitch)) >= .045) place();
}
document.addEventListener("mousemove", (e) => {
  padAim=false;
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
  if (paused() || e.ctrlKey) return;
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
document.addEventListener("pointerlockchange", () => { if (locked()) steady.captured(performance.now()); });
document.addEventListener("visibilitychange",()=>{
  last=performance.now();
  debt=0;
});
let elapsed=0,frames=0,stable=0,ceilingTier=3;
let lazyShadows=0,shadowTurn=0;
function quality(){
 const detail=graphics(prefs,runtime.tier,devicePixelRatio);
 world.quality(detail.shadows==="Off"&&video.quality==="Auto"?{...detail,shadows:"Medium"}:detail);online.quality?.(detail);
 const ratio=Math.min(devicePixelRatio,1.35)*detail.res/100;
 if(renderer.getPixelRatio()!==ratio){
  // Resizing clears the picture, so draw it again in case the match is paused.
  renderer.setPixelRatio(ratio);renderer.render(scene,camera)
 }
 // Switching shadows off rebuilds every shader, which freezes the picture. In
 // the middle of a match Auto keeps them and refreshes them less often.
 lazyShadows=detail.shadows==="Off"&&video.quality==="Auto"?3:0;
 if(!lazyShadows)renderer.shadowMap.autoUpdate=true;
 renderer.shadowMap.enabled=lazyShadows>0||detail.shadows!=="Off";
 canvas.style.filter=pictureFilter()
}
// The settings screen can change anything at any time, even mid match.
function applySettings(){
 quality();syncSettings(false);
 styleCrosshair($("#sight"));
 const body=document.body;
 body.style.setProperty("--hud",prefs.hudScale/100);
 for(const [key,name] of Object.entries({compass:"noCompass",slots:"noSlots",hints:"noHints",buildHealth:"noBuildHealth"}))body.classList.toggle(name,!prefs[key]);
}
addEventListener("royaleSettings",applySettings);addEventListener('resize',()=>{if(!picker.open)quality()});applySettings();
gear.onFire=item=>rumble(item.wide?140:70,item.wide?.8:.35);
addEventListener("royaleHurt",()=>rumble(180,.6));
const soundMark=document.createElement("div");soundMark.id="soundMark";soundMark.hidden=true;document.body.append(soundMark);
let soundTimer;
practice.onHear=point=>{
 if(!prefs.showSounds)return;
 const p=point.clone().applyMatrix4(camera.matrixWorldInverse);
 soundMark.style.rotate=Math.atan2(p.x,-p.z)+"rad";
 soundMark.style.opacity=T.MathUtils.clamp(1.15-p.length()/70,.35,1);
 soundMark.hidden=false;clearTimeout(soundTimer);soundTimer=setTimeout(()=>soundMark.hidden=true,650)
};
// Toggles flip on the press, so one key can work as hold or as switch.
let sprintOn=false,crouchOn=false,sprintWas=false,crouchWas=false;
function stance(sprintKey,crouchKey,moving){
 if(sprintKey&&!sprintWas){sprintOn=prefs.toggleSprint&&!sprintOn;crouchOn=false}
 if(crouchKey&&!crouchWas){crouchOn=prefs.toggleCrouch&&!crouchOn;if(crouchOn)sprintOn=false}
 if(!moving)sprintOn=false;
 if(jump)crouchOn=false;
 sprintWas=sprintKey;crouchWas=crouchKey;
 return {sprint:prefs.toggleSprint?sprintOn:sprintKey,crouch:prefs.toggleCrouch?crouchOn:crouchKey}
}
const pollPad=controller();
let usingPad=false,padAim=false;
const commands={
  get building(){return builds.active},get editing(){return builds.editing},
  mode:buildMode,edit:editAction,reset:restorePiece,rotate:()=>builds.rotate(),
  menu:()=>$("#info").click(),jump:()=>{if(wheel.open)wheel.choose();else jump=true},emote:()=>{if(builds.active&&!builds.editing)buildMode(null);wheel.toggle(yaw)},
  swap:()=>equip(gear.selected<0||builds.active?gear.last:-1),
  cycle:d=>equip(gear.beside(d)),
  map:()=>online.map?.(),reload:()=>{if(online.interact?.()||bagged?.interact())return;if(gear.held)gear.reload()},aim:v=>v?aimPress():aimRelease(),
  fire:v=>{lockedSwing=v;if(v)swing()},
  hold:v=>placing=v,place:()=>{placing=true;place()},
  paint:(v,confirm)=>{
    painting=v&&!!builds.editing;
    if(painting)builds.mark(camera,innerWidth/2,innerHeight/2,true);
    else if(confirm&&builds.editing&&prefs.releaseEdit&&builds.edited)finishEdit(true);
  }
};
let heldGear = -1, resetForDeath = false, steadyFrames = 0, coldFrames = 0, skyView = 0;
function frame(ms) {
  if(video.limit&&ms-last<1000/video.limit-1){requestAnimationFrame(frame);return}
  const dt = Math.max(0, Math.min(0.1, (ms - last) * 0.001));
  // One pause, or a tab in the background, says nothing about this computer.
  if (ms - last > 250) elapsed = frames = 0;
  last = ms;
  if (picker.open || paused() || document.hidden) {
    requestAnimationFrame(frame);
    return;
  }
  if(online.dead){
    if (!resetForDeath) {
      resetForDeath = true;
      bagged?.restore();
    }
    wheel.update(0,true);gear.cancel();keys.clear();setAutoRun(false);jump=placing=painting=lockedSwing=false;queued=0;clickStart=null;debt=0;
    doll.actor.visible=false;
    const spawnYaw=online.deathView(dt,camera);
    if(spawnYaw!==null){resetForDeath=false;yaw=spawnYaw;doll.actor.visible=true;doll.actor.position.copy(runner.pos);updateCamera(0,runner.pos)}
    online.tick(dt,yaw,false,camera,null,swingSequence);
    // The sky, sun and shadows follow whoever you are watching.
    if(dropping)world({pos:camera.position,t:ms/1000},camera,builds);
    renderer.render(scene,camera);requestAnimationFrame(frame);return;
  }
  resetForDeath = false;
  if(game.zoneSpawn){game.zoneSpawn=false;doll.actor.visible=true;contact.visible=true;placing=painting=lockedSwing=false;jump=false;queued=0;yaw=online.facing||0;pitch=initialPitch;height=runner.pos.y+shoulderHeight;}
  const pad=video.pad!=="Off" && !video.noPad && currentPad();
  usingPad=true;
  const stick=pollPad(pad,video,dt,commands);
  usingPad=false;
  if(paused()){requestAnimationFrame(frame);return}
  if(stick.center&&!video.lockMouse)document.body.classList.add("padLook");
  padAim=stick.center||padAim&&!!pad;
  if(!pad||video.lockMouse)document.body.classList.remove("padLook");
  document.body.classList.toggle("proBinds",video.pad==="Builder Pro");
  if(stick.z)setAutoRun(false);
  if (video.lockMouse) takeMouseView();
  const deflection = Math.hypot(pad?.axes[2] || 0, pad?.axes[3] || 0);
  if (deflection < .23) stickReleased = true;
  if (!video.lockMouse && stickReleased && deflection > .32 && (stick.turn || stick.tilt) && mouseView) {
    // The fall adds its own tilt for a controller. Take it out of the view first, or every switch adds more.
    pitch = T.MathUtils.clamp(pitch - (online.tilt || 0), -1.22, 1.36);
    mouseView = false;
  }
  if (wheel.open && (stick.turn || stick.tilt)) { wheel.point(-stick.turn * 900, stick.tilt * 900); stick.turn = stick.tilt = 0; }
  if (!mouseView) {
    yaw += stick.turn;
    pitch = T.MathUtils.clamp(pitch + stick.tilt, -1.22, 1.36);
  }
  elapsed+=dt;frames++;
  if(elapsed>=1){
    const rate=frames/elapsed;
    online.fps.textContent=video.fps?Math.round(rate)+" FPS"+(steady.blocked?" · "+steady.blocked+" mouse jumps blocked":""):"";
    if(video.quality==='Auto'){
      const target=Math.min(video.limit||60,60);
      stable=rate<target*.75?Math.min(-1,stable-1):rate>target*.95?Math.max(1,stable+1):0;
      if(stable<=-2&&runtime.tier>0){
        ceilingTier=--runtime.tier;stable=0;quality();
      }else if(stable>=6&&runtime.tier<ceilingTier){
        runtime.tier++;stable=0;quality();
      }
    }
    elapsed=frames=0;
  }
  const [keyX,keyZ]=steer(held("KeyA", "ArrowLeft") - held("KeyD", "ArrowRight"), (autoRun ? 1 : held("KeyW", "ArrowUp")) - held("KeyS", "ArrowDown"), prefs);
  const moveX=stick.x || (stick.z ? 0 : keyX), moveZ=stick.z || (stick.x ? 0 : keyZ);
  const body=stance(!!(stick.fast||held("ShiftLeft", "ShiftRight")),!!(stick.low||held("KeyC")),!!(moveX||moveZ));
  Object.assign(input, {
    yaw,
    x: moveX,
    z: moveZ,
    fast: autoRun || body.sprint !== video.sprint,
    slow: held("KeyQ"),
    low: body.crouch,
    allowSlide: prefs.allowSlide,
  });
  debt += dt;
  while (debt >= 1 / 120) {
    input.jump = jump;
    const move = dropping ? {...input} : input;
    if(!online.motion?.(1 / 120, move, runner)) {
      trick?.drive(1 / 120, move.jump);
      runner.step(1 / 120, move, builds);
    }
    field?.constrain(runner);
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
    if (gear.selected >= 0) {if(!online.waiting)gear.use();}
    else if (swingPickaxe()) queued = 0;
    else queued = Math.max(0, queued - dt);
  }
  const ramp = runner.platform;
  const facingRamp =
    runner.grounded && ramp?.type === 2
      ? Math.sin(yaw) * ramp.dx + Math.cos(yaw) * ramp.dz
      : 0;
  if (!mouseView && !builds.active && !builds.editing) slopeLook +=
    ((prefs.steadyCamera ? 0 : facingRamp) *
      0.205 *
      (1 - T.MathUtils.smoothstep(Math.abs(pitch), 0.2, 0.65)) -
      slopeLook) *
    (1 - Math.exp(-dt * 10));
  const cameraPace =
    runner.stride *
    (0.25 + 0.75 * T.MathUtils.smoothstep(runner.gaitSpeed, 2, 5.7));
  camRun += (cameraPace - camRun) * (1 - Math.exp(-dt * 8));
  wheel.update(dt, moveX || moveZ || !runner.grounded || builds.active || doll.swinging || lockedSwing || queued > 0 || gear.focused || body.crouch || runner.sky || runner.knees || (heldGear !== (heldGear = gear.selected)));
  runner.aimPitch = buildPitch();
  gear.reloadKey=binds.name("KeyR");
  gear.preparePose(dt,camera);
  runner.toss=gear.toss;
  doll.apply(runner, dt, builds, gear);
  practice.feet(dt, runner, underfoot);
  practice.aim(!!(gear.held && gear.focused && !builds.active));
  online.pose?.(doll);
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
  const wasHeight = height;
  height +=
    (prefs.steadyCamera ? shoulderHeight + visual.y - runner.duck * .29 - height : shoulderHeight -
      0.055 * camRun +
      visual.y -
      Math.min(0.22, Math.max(0, runner.pos.y - runner.ground) * 0.16) -
      runner.duck * .29 -
      runner.lift * 0.19 -
      height) *
    (1 - Math.exp(-dt * (prefs.steadyCamera ? 32 : 16)));
  // Falling is quick: the camera stays on the player instead of easing after.
  // Changing from the bus to the fall is a jump, so that part glides.
  if(online.boom){
    const goal=visual.y+shoulderHeight,step=skyMode!==online.hidden&&skyMode!==null?wasHeight-goal:0;
    if(Math.abs(step)<12)skyLag+=step;
    skyDrift+=(-20*skyLag-9*skyDrift)*Math.min(dt,.04);skyLag+=skyDrift*Math.min(dt,.04);height=goal+skyLag;skyMode=online.hidden;
  }else{skyMode=null;skyLag=skyDrift=0}
  updateCamera(dt,visual);
  online.settle?.(doll,dt);
  if(online.hidden){doll.actor.visible=contact.visible=false}
  world(runner, camera, builds);
  if (builds.editing) {
    const centered=locked()||padAim;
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
  online.tick(dt,yaw,builds.active,camera,gear,swingSequence,buildPitch());
  if(online.rush!==undefined)skyView+=(online.rush-skyView)*(1-Math.exp(-dt*3));
  gear.hipFov=verticalFov(prefs.fov)+(prefs.sprintZoom?sprintFov*sprintView+9*skyView:0);
  gear.sprinting=!!input.fast&&input.z>.2&&!input.low&&runner.speed>4.6;
  gear.update(dt, camera);
  {
    // The gun pushes the view. Building, editing and dying end it right there.
    if(builds.active||builds.editing||online.dead||online.boom)recoilClear(recoil);
    const [side,down]=recoilStep(recoil,yaw-kickYaw,pitch-kickPitch,Math.min(dt,.05));
    turnView([side,down]);kickYaw=yaw;kickPitch=pitch;
  }
  if(glass.open){
    // How far away the thing in the middle is, a few times a second.
    if((rangeAt-=dt)<0){rangeAt=.12;const from=camera.position,way=camera.getWorldDirection(new T.Vector3()),hit=online.range?.(from,way,400)??practice.floorHit?.(from,way,400);rangeTo=hit?.point?hit.point.distanceTo(from):0}
    scopeGlass.show(glass,items[gear.selected]?.scope?items[gear.selected].id:glassGun,gear.charge,rangeTo,runner.t);
    if(items[gear.selected]?.scope)glassGun=items[gear.selected].id;
  }else scopeGlass.show(glass,"",0,0,0);
  bagged?.update(dt,camera);
  if(trick){
    if(gear.held)gear.model.root.localToWorld(trickTip.copy(gear.model.tip));else trickTip.copy(runner.pos).setY(runner.pos.y+1.1);
    trick.update(dt,trickTip);
  }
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
  builds.clearView(aim, camera.position, sightline);
  if (lazyShadows) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = shadowTurn++ % lazyShadows === 0; }
  renderer.render(scene, camera);
  // Lift the curtain once the match runs smoothly.
  if (!$("#boot").hidden) {
    steadyFrames = performance.now() - ms < 24 ? steadyFrames + 1 : 0;
    if (steadyFrames >= 12 || ++coldFrames > 150) $("#boot").hidden = true;
  }
  requestAnimationFrame(frame);
}
const pivot = new T.Vector3();
const sightline = new T.Vector3(), behind = new T.Vector3();
let closeUp = 0;
// Up close your own character turns glassy, so it never hides the crosshair.
const faded = new Map();
function fadeDoll(amount) {
  if (amount > .98) {
    if (!faded.size) return;
    for (const [m, was] of faded) Object.assign(m, was);
    faded.clear();
    return;
  }
  doll.actor.traverse(o => {
    if (!o.isMesh) return;
    for (const m of [].concat(o.material)) {
      if (!faded.has(m)) {
        const { transparent, opacity, blending, blendSrc, blendDst, blendAlpha, forceSinglePass } = m;
        faded.set(m, { transparent, opacity, blending, blendSrc, blendDst, blendAlpha, forceSinglePass });
        // Let the graphics card do the mixing. The shaders stay as they are;
        // see-through ones would freeze the game while they are made.
        if (!transparent) Object.assign(m, { transparent: true, forceSinglePass: true, blending: T.CustomBlending, blendSrc: T.ConstantAlphaFactor, blendDst: T.OneMinusConstantAlphaFactor });
      }
      const was = faded.get(m);
      if (was.transparent) m.opacity = was.opacity * amount; else m.blendAlpha = amount;
    }
  });
}
let skyMode = null, skyLag = 0, skyDrift = 0, boomDrift = 0;
const recoil = recoilState();
let kickYaw = yaw, kickPitch = pitch;
const glass = scopeState(), scopeGlass = scopeView();
let glassGun = "skyrail", glassYaw = yaw, glassPitch = pitch, shotsFired = 0, glassShots = 0, rangeAt = 0, rangeTo = 0;
{const fire=gear.onFire;gear.onFire=item=>{shotsFired++;recoilPush(recoil,item.id,{aimed:gear.focused,scoped:gear.scoping,low:!!input.low});fire?.(item)}}
let shoulderRoom = 1, boomLength = cameraDistance, sprintView = 0, aimView = 0;
function updateCamera(dt = 0, pos = doll.actor.position) {
  const a = yaw,
    offset = shoulder() + aimSide * aimView,
    tilt = T.MathUtils.clamp(buildPitch()+(mouseView ? 0 : online.tilt||0),-1.22,1.36);
  const right = Math.cos(a),
    forward = Math.sin(a);
  aim.set(
    pos.x - offset * right,
    Math.max(height - .075 * aimView, pos.y + 0.72),
    pos.z + offset * forward,
  );
  pivot.set(pos.x, aim.y, pos.z);
  // Beside a wall the shoulder tucks in, so the crosshair stays on your side.
  // It goes by where you stand, never by where you look, so turning is steady.
  if (offset) {
    // Hold still during an edit, so only the mouse moves the crosshair.
    if (dt && !builds.editing) shoulderRoom += (Math.min(1, builds.wallRoom(pivot) / Math.abs(offset)) - shoulderRoom) * (1 - Math.exp(-dt * 12));
    aim.lerpVectors(pivot, aim, shoulderRoom);
  }
  // Blueprint switches must preserve follow distance and sprint zoom.

  // Long moves, like leaving the bus, take their time.
  // It is a soft spring, so it neither starts nor stops with a jolt.
  if(dt){const step=Math.min(dt,.04),pull=online.boom?4.2:8;boomDrift+=(((online.boom||cameraDistance)-boomLength)*pull*pull-2*pull*boomDrift)*step;boomLength+=boomDrift*step}
  if(dt){
    const fast=(!mouseView || !prefs.steadyCamera) && runner.speed>5.2 && !gear.focused ? 1 : 0;
    sprintView+=(fast-sprintView)*(1-Math.exp(-dt*7));
  }
  if(dt)aimView+=(Number(gear.held&&gear.focused&&!gear.model?.item.model&&!online.boom)-aimView)*(1-Math.exp(-dt*15));
  if(dt){
    scopeStep(glass,gear.scoping&&!online.boom&&!online.dead&&!online.locked,yaw-glassYaw,pitch-glassPitch,shotsFired!==glassShots,dt);
    glassYaw=yaw;glassPitch=pitch;glassShots=shotsFired;
  }
  // Up to the glass: right where you aimed from, so shots go the same way.
  const distance = (boomLength+((gear.scoped||items[gear.selected]?.long?scopeDistance:aimDistance)-boomLength)*aimView)*(1-eyeTo(glass.open));
  camera.position
    .set(-forward * Math.cos(tilt), Math.sin(tilt), -right * Math.cos(tilt))
    .multiplyScalar(distance)
    .add(aim);
  // Looking up, the camera must stay above your feet. Half of that comes from
  // sliding along the ground and half from moving in, so you stay in view.
  const drop = aim.y - camera.position.y, maxDrop = aim.y - pos.y - .3;
  if (drop > maxDrop && !online.hidden) {
    camera.position.lerp(aim, (1 - maxDrop / drop) * .5);
    camera.position.y = aim.y - maxDrop;
  }
  camera.rotation.set(-tilt, a + Math.PI, 0, "YXZ");
  // Stay on your side of the builds behind you. Moving along the line of sight
  // keeps the crosshair on the same spot, and the speed limit only shows when a
  // build appears or ends: normal turns follow the wall with no lag.
  camera.getWorldDirection(sightline);
  const depth = Math.max(0, sightline.dot(aim) - sightline.dot(camera.position));
  behind.copy(camera.position).addScaledVector(sightline, depth);
  const want = Math.max(0, depth - builds.cameraReach(behind, camera.position));
  if (dt) closeUp += T.MathUtils.clamp(want - closeUp, -dt * 28, dt * 28);
  camera.position.addScaledVector(sightline, Math.min(closeUp, depth));
  (field||online).protect?.(camera,aim);
  const gap = camera.position.distanceTo(pivot);
  doll.actor.visible = gap > .5 && glass.open < .4;
  fadeDoll(T.MathUtils.clamp((gap - .5) / .8, .15, 1));
  camera.getWorldDirection(sightline);
  builds.sight = gear.sight = Math.max(0, sightline.dot(aim) - sightline.dot(camera.position));
  camera.updateMatrixWorld();
}
if (game.mode === 'pit' || game.mode === 'duel') {
  const hotbar = document.querySelector('#quickbar');
  hotbar.classList.add('arenaHotbar');
  practice.enableSound();
  const thumbnails = [...hotbar.querySelectorAll('#mats img')].map(img => img.decode().catch(() => {}));
  await Promise.all(thumbnails);
}
// Prepare every build, edit and effect while the loading screen is up.
updateCamera();
const bootNote = (part, text) => { $("#boot").classList.remove("entering"); $("#boot span").textContent = text; $("#loadBar").value = part * 100; $("#pct").textContent = Math.round(part * 100) + "%"; };
bootNote(.08, "Setting up your builds");
await builds.warm(renderer,camera,doll.buildProps);
bootNote(.2, "Lighting the arena");
await shadowKit(renderer,camera,scene).catch(error=>console.warn('Could not prepare the shadows',error));
await Promise.race([renderer.compileAsync(scene,camera),new Promise(done=>setTimeout(done,6000))]);
bootNote(.35, "Loading the weapons");
if (game.mode === "pit" || game.mode === "duel") { await gear.warm(renderer,camera); await bagged?.warm(renderer,camera); }
online.warm?.(renderer,camera);
await online.prepare?.((part, text) => bootNote(.4 + part * .5, text));
bootNote(.92, "Final touches");
// Guns and healing items too. These used to load while you were already playing.
if (game.mode !== "pit" && game.mode !== "duel") await Promise.race([gear.warmQuietly(renderer,camera), new Promise(done=>setTimeout(done,online.spare ?? 12000))]);
await meet(renderer);
// Everything gets drawn once before the curtain goes up.
try { rehearse(renderer, scene, camera, await online.cast?.()); } catch (error) { console.warn("Could not rehearse", error); }
online.begin?.();
last = performance.now();
frame(performance.now());
