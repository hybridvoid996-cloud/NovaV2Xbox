// Nova BattleGround: the game itself. Menus live in ui.mjs, progress in save.mjs.
import * as THREE from '/vendor/three/three.module.min.js';
import {fighterStartupError} from './startup-error.mjs';
import { loadParts, Fighter } from './rig.mjs?v=29';
import { Ragdoll } from './ragdoll.mjs?v=1';
import { Blood } from './blood.mjs?v=1';
import { Scars } from './scars.mjs?v=2';
import { STYLES } from './anims.mjs?v=17';
import { ClashFX } from './clash-fx.mjs?v=3';
import { FX, PURPLE, PALE } from './fx.mjs?v=15';
import { DRAGON_SLAYER, FIGHTERS, dressFighter, setFighter, addAura } from './dragon-slayer.mjs?v=68';
import { MOVES, AWAKE_MOVES, KITS, AWAKEN, DOWN, findTarget, floored, startMove, stepMove, held as holding, FIN_DMG } from './moves.mjs?v=161';
import { MoveFX } from './fx-moves.mjs?v=9';
import { dropSlab } from './moves-gale.mjs?v=30';
import { dropEmber } from './moves-ember.mjs?v=29';
import { dropRift } from './rift-kit.mjs?v=3';
import { RiftFX } from './fx-rift.mjs?v=3';
import { WaterFX } from './fx-water.mjs?v=4';
import { SeaSpirit } from './sea-spirit.mjs?v=4';
import { StoneFX } from './fx-stone.mjs?v=4';
import { OldGrove } from './stone-giant.mjs?v=4';
import { HookFX } from './fx-hook.mjs?v=1';
import { RiftOrb, ORB } from './rift-orb.mjs?v=5';
import { InkFX } from './fx-ink.mjs?v=1';
import { AwakeFX } from './fx-awake.mjs?v=10';
import { BreathFX } from './fx-breath.mjs?v=12';
import { ArtCard } from './fx-art.mjs?v=5';
import { BrushCard } from './fx-brush.mjs?v=2';
const brush = new BrushCard();
import { NamePlate } from './nameplate.mjs?v=14';
import { GalaxyFX } from './fx-galaxy.mjs?v=6';
import { GALAXY_MOVES, GALAXY_TIME, GALAXY_WINDOW } from './moves-galaxy.mjs?v=14';
import { SLAM, findSlamTarget, startSlam, stepSlam } from './slamdown.mjs?v=12';
import { Trail } from './trail.mjs?v=5';
import { Sound } from './sound.mjs?v=7';
import { buildMap, SUN_DIR, HORIZON } from './arena.mjs?v=15';
import { buildSeason } from './season.mjs?v=10';
import { canClash, startClash, stepClash, mash, CLASH } from './clash.mjs?v=13';
import { Save } from './save.mjs?v=22';
import { createUI } from './ui.mjs?v=186';
import { createLobby } from './lobby.mjs?v=6';
import { POSES } from './emotes.mjs?v=9';
import { Wear } from './wear.mjs?v=13';
import { byId } from './items.mjs?v=9';
import { Show, Beats } from './fx-show.mjs?v=3';
import { Stage } from './emote-fx.mjs?v=7';
import { Combo, COMBO } from './combo.mjs?v=3';
import { Boxed, BOXED } from './boxed.mjs?v=2';
import { Finishers } from './emote-fin.mjs?v=11';
import { Shades, ShadeBar, OATH } from './shade.mjs?v=3';
import { Flair, trailOf } from './flair.mjs?v=14';
import { fallKind, startFall, stepFall, drag } from './fall.mjs?v=2';
import { Online } from './online.mjs?v=179';
import { OwnerPowers } from './owner.mjs?v=9';
import { ownerPlate } from './owner-menu.mjs?v=7';
import { createTrust } from './owner-trust.mjs?v=1';
import { OWNER_CMDS } from './owner-cmds.mjs?v=1';
import { MAX, countServer } from './net.mjs?v=5';
import { Statue, postScore, readScores, ranks, drawBoard, boardTitles, monthKey } from './tops.mjs?v=44';

const $ = id => document.getElementById(id);
// loading screen (battleground.html): say what's next, then let the browser draw it before the heavy work
const loading = window.nbgLoad, nextPaint = () => new Promise(r => { requestAnimationFrame(() => setTimeout(r)); setTimeout(r, 80); });
let startupStage='Starting the game';
const step = (p, text) => { startupStage=text; loading.to(p, text); return nextPaint(); };
const canvas = $('bg-canvas');
const save = new Save(), set = save.set, eye = { p: new THREE.Vector3(), d: new THREE.Vector3(), len: 1 };
let ui = null, low = set.fast || set.potato, lobby = null, joined = false, lobbyT = 0;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: !low, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const SHADOW = 78;                // how far around the player real shadows reach
const scene = new THREE.Scene();
scene.background = new THREE.Color(HORIZON);
scene.fog = new THREE.Fog(HORIZON, 170, 1450);
const camera = new THREE.PerspectiveCamera(70, 1, 0.4, 1800);

const hemi = new THREE.HemisphereLight(0xc3d2ea, 0x6c6872, 1.3);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff3e2, 2.7);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -SHADOW, right: SHADOW, top: SHADOW, bottom: -SHADOW, near: 1, far: 320 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06;
scene.add(sun, sun.target);

// The arena
await step(52, 'Building the arena');
const map = buildMap(scene, low);
const season = buildSeason(scene, map, { low }); season.set(set);
let fogNear0 = 170, fogFar0 = 1450;

function applyQuality() {
  renderer.setPixelRatio((set.potato ? 0.42 : low ? 0.6 : Math.min(devicePixelRatio, 1.5)) * set.res);
  camera.far = (set.potato ? 800 : 1800) * set.far; scene.fog.far = (set.potato ? 760 : 1450) * set.far; scene.fog.near = 170 * Math.min(1, set.far + 0.2); fogNear0 = scene.fog.near; fogFar0 = scene.fog.far;
  sun.castShadow = !low && set.shadows > 0;
  const sz = set.shadows > 1 ? 2048 : 1024; if (sun.shadow.mapSize.x !== sz) { sun.shadow.mapSize.set(sz, sz); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  map.leaves = set.leaves && !low; map.clouds = set.clouds;
  if (fx) { fx.low = low; fx.amt = set.vfx * (low ? 0.5 : 1); blood.low = low || set.vfx < 0.6; }
  scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
  resize();
}
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
addEventListener('resize', resize);

// ---------- input ----------
const keys = new Set(), keyOf = e => /^Digit[1-5]$/.test(e.code) ? e.code[5] : e.key.toLowerCase();
let clickBuf = 0, camYaw = 0, camPitch = 0.3, camD = set.zoom, camExtra = 0, dragging = false, lastX = 0, lastY = 0, slow = false;
addEventListener('keydown', e => {
  if (!ui || e.target.tagName === 'INPUT') return;
  // main menu up: only Enter does anything (the menu's own buttons take care of the rest)
  if (lobby && lobby.on) { if (e.key === 'Enter' && !ui.open && e.target.tagName !== 'BUTTON') { e.preventDefault(); lobby.play(); } return; }
  if (e.key === 'Escape' && lobby && !ui.open && !cine && !me.move && !me.attack && !clash) { openLobby(); return; }
  if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return;      // picking something in a menu with the keyboard
  const k = keyOf(e);
  if (!keys.has(k)) {
    if (k === 'shift' && set.shiftLock && !(ui && ui.open)) setShiftLock(!shiftLock);
    if (k === 'c') toggleLock();
    if (k === 'x') startShow();
    if (k === 'z' && !flying() || k === 'h' || k === 'n') { if (!(ui && ui.open) && shades) shades.command(SHADE_KEYS[k]); }
    if (k === 'w' || k === 'arrowup') { const n = performance.now(); sprint = n - lastW < 300; lastW = n; }
    if (k === ' ') jumpBuf = 0.15;
    if (k === 'q') dashBuf = 0.15;
    if (k >= '1' && k <= '5') { abilityBuf = 0.25; abilityKey = k - 1; }
    if (k === 'g') awakeBuf = 0.25;
    if (k === 'e') { eBuf = 0.2; humanMash(); }
    if (k === 't' && !online.on) { slow = !slow; }
    if (k === 'm') { set.sound = !set.sound; save.soon(); setting('sound'); if (ui) { ui.redraw(); ui.toast(set.sound ? 'Sound on' : 'Sound off'); } }
    if (k === 'r' && !online.on) { bringDummies(); resetDummies(); }
    if (k === 'p') nextPractice();
  }
  keys.add(k);
  if (k === ' ') e.preventDefault();
});
addEventListener('keyup', e => { const k = keyOf(e); keys.delete(k); if (k === 'w' || k === 'arrowup') sprint = false; });
addEventListener('blur', () => { keys.clear(); held = false; sprint = false; });
canvas.addEventListener('mousedown', e => {
  if (ui && ui.open && e.button === 0) { ui.close(); return; }          // clicking the game closes the menu first
  if (shiftLock && !document.pointerLockElement && !(lobby && lobby.on)) { try { const p = canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* cursor stays visible */ } }      // shift lock is on but the browser didn't take the mouse yet
  if (e.button === 0) { clickBuf = 0.32; held = true; humanMash(); }
  if (e.button === 2) { dragging = true; lastX = e.clientX; lastY = e.clientY; }
});
addEventListener('mouseup', e => { if (e.button === 0) held = false; if (e.button === 2) dragging = false; });
addEventListener('mousemove', e => {
  if (shiftLock) {
    if (Math.abs(e.movementX) + Math.abs(e.movementY) > 1) camHands = 0.7;
    if (!camOn()) camYaw -= e.movementX * 0.0034 * set.turn;
    camPitch = Math.min(1.3, Math.max(-0.35, camPitch + e.movementY * 0.0028 * set.turn * (set.invY ? -1 : 1)));
    return;
  }
  if (!dragging) return;
  camHands = 0.7;
  if (!camOn()) camYaw -= (e.clientX - lastX) * 0.006 * set.turn;
  camPitch = Math.min(1.3, Math.max(-0.35, camPitch + (e.clientY - lastY) * 0.005 * set.turn * (set.invY ? -1 : 1)));
  lastX = e.clientX; lastY = e.clientY;
});
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { camD = Math.min(40, Math.max(7, camD * (e.deltaY > 0 ? 1.1 : 0.9))); e.preventDefault(); }, { passive: false });
let held = false, jumpBuf = 0, dashBuf = 0, abilityBuf = 0, abilityKey = 0, awakeBuf = 0, eBuf = 0, sprint = false, lastW = 0;

// ---------- shift lock: mouse turns the camera, the fighter always faces where you look ----------
let shiftLock = false, hadPointer = false, camHands = 0;      // camHands: time left where the player's own mouse wins over lock-on
function setShiftLock(v) {
  shiftLock = v; hadPointer = false; dragging = false;
  document.body.classList.toggle('shiftlock', v);
  if (v) { try { const p = canvas.requestPointerLock && canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch { /* still works, the cursor just stays visible */ } }
  else if (document.pointerLockElement) document.exitPointerLock();
}
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) hadPointer = true;
  else if (hadPointer && shiftLock) setShiftLock(false);      // Esc
});

// ---------- lock-on: hit someone and the camera stays on them ----------
// cam = you landed a hit on them, so the camera holds on to them and the mouse can't turn it away (up and down still works, uppercuts
// and slams need it). It lets go when someone is knocked out, they get far away (or a bit away with no hit for a while), you run off, or C
let lock = null;                  // { d, t, hard, cam, far, away }
const LOCK = { time: 5, range: 55, near: 28 };
let freeT = 0;                    // just let go with C: hits don't grab the camera again for a moment
const STEERED = new Set(['tidalwave', 'abyss']), steering = () => !!me && !!me.move && STEERED.has(me.move.kind);      // moves you aim with the mouse: the camera lock lets you
const camOn = () => !!lock && !steering() && (lock.hard || (lock.cam && set.hitCam));
function landedOn(d) { if (!set.hitCam || freeT > 0 || d === me || d.ko > 0) return; if (!lock || lock.d.ko) lockOn(d); if (lock && lock.d === d) { lock.cam = true; lock.t = LOCK.time; lock.away = 0; } }
// a target picked with C is only let go of with C (or when they're out or far away), never because somebody else got hit
function lockOn(d, hard) { if (!hard && lock && lock.hard && lock.d !== d && !lock.d.ko) return; lock = { d, t: LOCK.time, hard: !!hard || !!(lock && lock.d === d && lock.hard), cam: !!(lock && lock.d === d && lock.cam), far: 0, away: 0 }; }
// whoever is closest to where you're looking
function lookedAt(range) {
  let best = null, bd = 1e9; const lx = -Math.sin(camYaw), lz = -Math.cos(camYaw);
  for (const d of dummies) { const dx = d.pos.x - me.pos.x, dz = d.pos.z - me.pos.z, r = Math.hypot(dx, dz) || 1, s = r * (1.6 - (dx * lx + dz * lz) / r); if (!d.ko && r < range && s < bd) { bd = s; best = d; } } return best;
}
function toggleLock() {
  if (camOn()) { lock = null; freeT = 3; return; }
  if (lock && !lock.d.ko) { lockOn(lock.d, true); return; }      // already fighting someone: stay on them
  const best = lookedAt(LOCK.range); if (best) lockOn(best, true);
}
function stepLock(dt) {
  camHands -= dt; freeT -= dt;
  if (!lock) return;
  const { d } = lock, dx = me.pos.x - d.pos.x, dz = me.pos.z - d.pos.z, r = Math.hypot(dx, dz);
  if (!clash && !me.move) lock.t -= dt;
  const on = camOn(); lock.far = r > LOCK.range ? lock.far + dt : 0;
  if (d.ko || me.ko > 0 || lock.far > (lock.cam ? 0.6 : 0) || (!lock.hard && lock.t <= 0 && !(on && r < LOCK.near))) { lock = null; return; }
  if (on && !lock.hard && !me.move && !clash && !(me.down > 0)) {      // running off on purpose
    const run = dir.lengthSq() > 0 && r > 20 && (dx * dir.x + dz * dir.z) / r > 0.5;
    lock.away = run ? lock.away + dt : 0; if (lock.away > 0.8) { lock = null; return; }
  }
  // swing the camera around behind you, a little over one shoulder so you don't hide them
  if (r > (on ? 1.2 : 2.2) && !soft && (on || (camHands <= 0 && !dragging && !cine && !shiftLock && !steering() && fighting()))) {
    const turn = wrap(Math.atan2(dx, dz) + (shiftLock ? 0.1 : 0.24) - camYaw) * (1 - Math.exp(-dt * (on ? Math.min(13, 2 + r * 1.3) : 2.2))), most = 7 * dt; camYaw += Math.max(-most, Math.min(most, turn));      // never whips round
  }
}
// Hitting someone only keeps you turned to them while you stay on them. Run off and you run normally.
// Pressing C (hard) always keeps you facing them.
const fighting = () => lock && (lock.hard || me.attack || (lock.cam && set.hitCam && Math.hypot(lock.d.pos.x - me.pos.x, lock.d.pos.z - me.pos.z) < LOCK.near) || (lock.t > LOCK.time - 0.9 && Math.hypot(lock.d.pos.x - me.pos.x, lock.d.pos.z - me.pos.z) < 9 && (lock.d.pos.x - me.pos.x) * dir.x + (lock.d.pos.z - me.pos.z) * dir.z >= -0.5));
const faceLock = () => lock && Math.hypot(lock.d.pos.x - me.pos.x, lock.d.pos.z - me.pos.z) > 0.4 ? Math.atan2(lock.d.pos.x - me.pos.x, lock.d.pos.z - me.pos.z) : null;
let clash = null;
// ---------- sound ----------
const sfx = new Sound(), ear = { pos: null, yaw: 0 };
const say = (name, v, rate, p) => { ear.pos = me.pos; ear.yaw = camYaw; sfx.play(name, v, rate, p && p !== me.pos ? p : null, ear); };
// moves tick off their moments (leap, dive, impact...) as they happen; each one has a sound
const CUES = {
  flurry: { jump: ['rise', 0.7] },
  ghost: { stomp: ['dash', 1, 0.7], gear: ['dash', 1, 1.25], skid: ['land', 0.8, 0.8], leap: ['swingBig', 0.8, 1.2], kick: ['heavy', 1, 0.95], land: ['land', 0.5], slam: ['slam', 0.9, 1.1] },
  sling: { charge: ['swingBig', 0.6, 0.8], launch: ['dash', 1, 0.8], hang: ['rise', 0.7], dive: ['dash', 0.9, 0.8], impact: ['slam', 1, 0.9], land: ['land', 0.7], g: ['swingBig', 0.5] },
  drop: { charge: ['swing', 0.5], spring: ['slam', 0.9, 1.25], hang: ['charge', 0.6, 1.4], impact: ['slam', 1, 0.8], land: ['land', 0.7], g: ['swingBig', 0.5] },
  wall: { hop: ['swingBig', 0.8, 0.8], rip: ['slam', 1, 0.8], break: ['slam', 1, 0.65] },
  claws: { charge: ['dash', 1, 0.8], impact: ['slam', 1, 0.85], g: ['swingBig', 0.6] },
  maw: { g: ['swingBig', 0.6] },
  breath: { g: ['swingBig', 0.8, 0.8] }, extract: { g: ['slam', 0.7, 0.9] },
  awaken: {},
  slam: { hop: ['jump', 0.5], swing: ['swingBig', 0.7, 0.9], hit: ['slam', 0.85, 1.12] },
};
let cueMove = null, cueSeen = null, cueClash = null, cueBeat = -1, cuePhase = '', footN = 0, wasAir = false, fallV = 0;
function stepSound() {
  const m = me.move;
  if (m) {
    if (m !== cueMove) { cueMove = m; cueSeen = {}; }
    const C = CUES[m.kind] || {};
    for (const k in m.done) if (!cueSeen[k]) { cueSeen[k] = true; const q = C[k]; if (q) say(...q); }
  }
  if (clash !== cueClash) { cueClash = clash; cueBeat = -1; cuePhase = ''; if (clash) say('charge', 0.8, 0.9); }
  if (clash) {
    if (clash.beat !== cueBeat) { cueBeat = clash.beat; say('hit', 0.55, 0.9 + (cueBeat % 4) * 0.09); }
    const ph = clash.phase === 'clash' && clash.locked ? 'locked' : clash.phase;
    if (ph !== cuePhase) { cuePhase = ph; if (ph === 'clash') say('heavy', 0.8); if (ph === 'locked') say('slam', 0.9, 1.1); if (ph === 'out') say('slam', 1, 0.85); }
  }
  sfx.hum(clash && cuePhase === 'locked' && !paused ? 0.15 + Math.abs(clash.power) * 0.85 : 0);
  // footsteps land when a foot does, louder the faster you go
  const sp = Math.hypot(me.vel.x, me.vel.z), n = Math.floor(me.f.phase * 2 + 0.06);
  if (n !== footN) { footN = n; if (me.grounded && sp > 4 && !m && !clash && me.dashT <= 0 && me.down <= 0) say('step', 0.1 + Math.min(1, sp / 34) * 0.2); }
  if (!me.grounded) { wasAir = true; fallV = Math.min(fallV, me.vel.y); }
  else if (wasAir) { if (!m && !clash && fallV < -12) say('land', Math.min(0.7, -fallV / 60)); wasAir = false; fallV = 0; }
}
function humanMash() { if (clash && me) { if (clash.def === me) mash(clash, +1); else if (clash.att === me) mash(clash, -1); } }

// ---------- combat tuning ----------
const MOVE = { walk: 21, sprint: 34, block: 7, accel: 17, airAccel: 6, gravity: 125, jump: 42, hop: 25, dash: 64, dashT: 0.26, dashCd: 0.85, rush: 76, rushT: 0.46, rushCd: 1.4 };
// Stamina: dashing and sprinting use it up, anything else lets it come back after a short breather.
// Under "low" you get slower bit by bit: walk, sprint and dash are the speeds left when it's empty
const STAM = { max: 100, rush: 28, dash: 18, sprint: 13, regen: 24, wait: 0.7, low: 40, walk: 0.8, run: 0.62, dashK: 0.5 };
const tired = (e, least) => least + (1 - least) * Math.min(1, e.stam / STAM.low);
const spend = (e, n) => { e.stam = Math.max(0, e.stam - n); e.stamWait = STAM.wait; };
// M4 in the air: camera tilted up past this = uppercut, otherwise slam down
const LOOK_UP = 0.22;
const PUNCH = [
  // at = when it lands (0..1 of the swing), key = where the contact pose sits in the animation.
  // Landing early and holding the pose is what makes a punch snap
  { dur: 0.46, at: 0.24, key: 0.40, dmg: 3, push: 5 },
  { dur: 0.46, at: 0.26, key: 0.42, dmg: 3, push: 5 },
  { dur: 0.50, at: 0.28, key: 0.42, dmg: 4, push: 6 },
  { dur: 0.66, at: 0.28, key: 0.45, dmg: 7, push: 34, lift: 18, fling: 1.6 },      // M4 on the ground: knocks them away
  { dur: 0.68, at: 0.36, key: 0.45, dmg: 6, push: 9, lift: 46, fling: 1.6 },       // M4 jumping, looking up: uppercut
  { dur: 0.48, at: 0.22, key: 0.40, dmg: 4, push: 14 },                            // end of a forward dash
];
const CHAIN = 0.66;               // how far through a hit the next one can cut in
// Nobody can be held in a combo forever. These rules sit on whoever is being hit, so no button order gets around them:
// - a dash that lands on someone you're already hitting knocks them away (it can open a combo, not restart one)
// - so does the light hit after `max` light hits in a row (dash + M1 M2 M3 is the longest string before M4)
// - punches can't touch someone who is knocked down, or for `guard` seconds after they get up
const STRING = { max: 4, reset: 1.1, guard: 0.8 };
const KNOCK = { push: 28, lift: 15, fling: 1.3 };
// knocked down and flying = can't be touched. Once they've landed and are lying there, you can run over and hit them again: it picks them up
const lying = d => d.down > 0 && d.grounded && !(d.ko > 0) && (d.brace ? !!d.brace.land : !d.tumble);      // landed, whichever way they fell
const safe = d => (d.down > 0 && !lying(d)) || d.guard > 0;
const AIM = { range: 10, reach: 7, window: 0.1 };      // how far a punch carries you, how far it lands on who it's meant for, how long it can still connect
const open = d => !d.ko && !d.locked && !d.move && !safe(d) && (d.lie < 0.5 || lying(d));
// The one you're already hitting comes first, whoever else is standing around. Otherwise whoever is closest to where you're aiming
function aimAt(e, face, aimed) {
  const L = lock && lock.d, gap = d => Math.hypot(d.pos.x - e.pos.x, d.pos.z - e.pos.z), dot = (d, x, z, r) => ((d.pos.x - e.pos.x) * x + (d.pos.z - e.pos.z) * z) / (r || 1);
  if (L && open(L) && Math.abs(L.pos.y - e.pos.y) < 5) { const r = gap(L); if (r < (lock.hard ? 16 : AIM.range + 1) && (lock.hard || !aimed || r < 4.5 || dot(L, face.x, face.z, r) > -0.5)) return L; }
  let best = null, bs = 1e9; const bx = Math.sin(e.yaw), bz = Math.cos(e.yaw);
  for (const d of foes()) {
    if (!open(d) || Math.abs(d.pos.y - e.pos.y) > 5) continue; const r = gap(d); if (r > AIM.range) continue;
    const c = Math.max(dot(d, face.x, face.z, r), aimed ? -1 : dot(d, bx, bz, r)); if (r >= 4.5 && c < 0.4) continue;      // right up against you counts whichever way you're walking
    const s = r - c * 4; if (s < bs) { bs = s; best = d; }
  }
  return best;
}
const REACH = 5.4, COMBO_WINDOW = 0.9, COMBO_CD = 0.45;

function makeEntity(f, x, z) {
  f.rag = new Ragdoll(f); scene.add(f.root);
  return { f, scars: new Scars(f), pos: new THREE.Vector3(x, 0, z), vel: new THREE.Vector3(), yaw: 0, grounded: true,
    hp: 100, stam: STAM.max, stamWait: 0, hurtT: 0, hurtMax: 0.35, stanceT: 0, attack: null, combo: 0, comboT: 0, cd: 0, str: 0, strT: 0, guard: 0, dashT: 0, dashCd: 0, dashDir: new THREE.Vector3(), ko: 0, home: new THREE.Vector3(x, 0, z),
    spinX: 0, spinZ: 0, lie: 0, down: 0, locked: false, override: null, move: null, cds: [[0, 0, 0, 0], [0, 0, 0, 0, 0]], cdMax: [[1, 1, 1, 1], [1, 1, 1, 1, 1]], again: null, aw: 0, awT: 0, wakes: 0 };
}

let me = null;
const dummies = [];
// what a fighter has on 1 to 4, what colour his hits are, and which way he awakens
const isG = e => !!e && e.f.who === 'garoku', isGale = e => !!e && e.f.who === 'gale', isEmber = e => !!e && e.f.who === 'ember', isRift = e => !!e && e.f.who === 'rift', isWater = e => !!e && e.f.who === 'water', isStone = e => !!e && e.f.who === 'stone', isHook = e => !!e && e.f.who === 'rusty', kitOf = (e, aw) => aw && e.gal ? GALAXY_MOVES : (KITS[e.f.who] || KITS.dragon)[aw ? 1 : 0], mainC = e => !e || e.f.who === undefined ? RED : isG(e) ? 0xff1e2c : isGale(e) ? 0x5fd8ff : isEmber(e) ? 0xff7a1c : isRift(e) ? 0x7f6bff : isWater(e) ? 0x1ec8ff : isStone(e) ? 0x6fe03a : isHook(e) ? 0x2ee6c0 : PURPLE, paleC = e => isG(e) ? 0xffc2bd : isGale(e) ? 0xe6fbff : isEmber(e) ? 0xffe2b0 : isRift(e) ? 0xe2dcff : isWater(e) ? 0xd6fbff : isStone(e) ? 0xe6ffc8 : isHook(e) ? 0xd8fff4 : PALE, waking = m => !!m && (m.kind === 'unbind' || m.kind === 'floodgate' || m.kind === 'overgrow' || m.kind === 'deephaul' || m.kind === 'riftborn' || m.kind === 'awaken' || m.kind === 'turn' || m.kind === 'focus' || m.kind === 'ignite' || m.kind === 'galaxy');
const SPLIT = { skull: 9, grave: 19, heel: 24, lash: 18, undertow: 18, rebound: 16, blink: 16, erase: 24, riptide: 18, cascade: 18, bubble: 18, deeprise: 18, faultline: 18, vineslam: 18, boulder: 16, rockjaws: 18, castoff: 12, reelspin: 13, anchordrop: 16, bigcatch: 14 };      // what his moves do to someone's health, so the last one becomes a finisher
const clashC = (d, a) => [d, a].map((e, i, l) => e.f.who === undefined ? (isG(l[1 - i]) ? 0xe8e4f5 : RED) : mainC(e));
let rfx = null, wfx = null, spirit = null, sfxS = null, hfx = null, giant = null, orb = null, gfx = null, hitstop = 0, shake = 0, kick = 0, shakeT = 0, H = 5, fx = null, mfx = null, awk = null, brt = null, ink = null, card = null, trail = null, trail2 = null, trailR = null, trailR2 = null, online = null, plate = null, blood = null;

// ---------- emotes ----------
// An emote poses the whole body until it ends or you do anything else
function startEmote(id, force) {
  const p = POSES[id], e = me;
  if (!p || !(force || save.has(id)) || clash || e.ko || e.down > 0 || e.locked || e.move || e.attack || e.dashT > 0 || !e.grounded) return false;
  stopEmote(e); const em = e.emote = { id, t: 0, dur: p.dur || 0, pose: null }; em.pose = (P) => p.f(P, em.t); e.override = em.pose;
  e.combo = 0; sprint = false; if (lock && !lock.hard) lock = null; save.add('emotes');
  // KO emotes are for showing off next to someone you just knocked out
  const down = byId[id].ko && dummies.find(d => d.ko > 0 && !d.shown && !d.show && Math.hypot(d.pos.x - e.pos.x, d.pos.z - e.pos.z) < 14);
  if (down) { down.shown = true; down.ko = Math.max(down.ko, 2.5); save.xp += 10; save.soon(); ui.toast('Style points', '+10 XP'); fx.big.whirl(e.pos, 6, 0.5); fx.ring(e.pos, 8, 0.45, e.f.style.glow); }
  return true;
}
function stopEmote(e) { if (!e.emote) return; if (e.override === e.emote.pose) e.override = null; e.emote = null; e.f.unspin(); }

// ---------- emote finishers ----------
// Knock somebody out, walk up and press X: the finisher you picked plays on them, on everyone's screen. Once per knockout
let combo = null, boxed = null; const filming = () => shades.film.on || combo.on || boxed.on;      // a finisher's film is playing for you
let shades = null, shadeBar = null, byShade = false, foeNow = null; const SHADE_KEYS = { z: 'go', h: 'hurl', n: 'call' };
let show = null, beats = null, stage3 = null, fins = null, flair = null, finAt = null, finT = 0, tryOn = null, mann = null, room = null;
const SHOWS = { range: 26 }, wearing = () => tryOn && tryOn.gear ? tryOn.gear : save.gear, auraNow = () => tryOn && tryOn.aura ? tryOn.aura : save.aura;
// the body X would be used on
function bodyNear() {
  if (!fins || !me || me.ko > 0 || me.down > 0 || me.locked || me.move || me.attack || clash || !me.grounded || me.emote && me.emote.id[0] === 'f') return null; let best = null, bd = SHOWS.range;
  for (const d of dummies) { const r = Math.hypot(d.pos.x - me.pos.x, d.pos.z - me.pos.z); if (r < bd && d.grounded && Math.abs(d.pos.y - me.pos.y) < 4 && fins.ok(d)) { bd = r; best = d; } } return best;
}
// ---------- Shadow Oath (shade.mjs): what the shadows need from the game ----------
// who you're in a fight with: whoever you're locked onto, or the last one who hit you or got hit by you
const fightingWith = () => lock && !(lock.d.ko > 0) && (lock.hard || lock.cam || me.fightT > 0) ? lock.d : me.fightT > 2 && foeNow && !(foeNow.ko > 0) && dummies.includes(foeNow) ? foeNow : null;
// your shadow hit somebody. A dummy takes it here. A real player's own game decides, so this only shows it
function shadeHit(d, dmg, x, z, big) {
  d.lastHitBy = me; if (!d.remote) { d.hurtT = d.hurtMax = big ? 0.35 : 0.22; d.vel.x += x * (big ? 16 : 3); d.vel.z += z * (big ? 16 : 3); d.yaw = Math.atan2(-x, -z); }
  fx.big.spark(v3.copy(d.pos).setY(d.pos.y + H * 0.62), big ? 4 : 2.4, 0x46dcff); say('hit', big ? 0.9 : 0.6, big ? 0.9 : 1.15, d.pos); byShade = true; try { damage(d, dmg, big); } finally { byShade = false; }
}
function dressShade(b, s) {
  const gear = {}; for (const k in s.gear) { const i = byId[s.gear[k]]; if (i && i.slot === k && k !== 'pet' && k !== 'trail') gear[k] = i.id; }
  const real = Object.hasOwn(FIGHTERS, s.who); setFighter(b.f, real ? s.who : 'dragon'); if (!real) { b.f.who = 'plain'; b.f.style = STYLES.brawler; }      // a dummy has no outfit
  if (s.col) b.f.mats.forEach((m, i) => m.color.setHex(s.col[i] & 0xffffff)); try { b.wear.set(gear); } catch { /* unknown item: skip it */ }
}
function pose(e, id) { const p = POSES[id], em = e.emote = { id, t: 0, dur: p.dur || 0, pose: null }; em.pose = P => p.f(P, em.t); e.override = em.pose; return em; }
function startShow() {
  const d = bodyNear(), id = save.fin; if (!d) return false;
  const yaw = Math.atan2(d.pos.x - me.pos.x, d.pos.z - me.pos.z); stopEmote(me); if (!playShow(me, d, id, yaw)) return false;
  pose(me, id); me.vel.set(0, 0, 0); me.combo = 0; me.dashT = 0; sprint = false; if (lock && !lock.hard) lock = null;
  if (d.remote) online.net && online.net.send({ k: 'ef', to: d.id, f: id, p: [d.pos.x, d.pos.y, d.pos.z].map(v => Math.round(v * 100) / 100), y: Math.round(yaw * 100) / 100 });
  if (!practicing()) { save.add('shows', 1, !!d.remote); popup('+' + (d.remote ? 10 : 3) + ' coins', v3.copy(me.pos).setY(me.pos.y + 6.6), true); }
  return true;
}
// a does finisher id on d. Whoever's doing it steps to the right distance first
function playShow(a, d, id, yaw) {
  const x = fins.start(a, d, id, yaw); if (!x) return null; a.yaw = yaw;
  if (a === me || a === mann) { const r = fins.near(id); x.slide = { t: 0, T: Math.max(0.28, Math.min(0.5, Math.hypot(d.pos.x - a.pos.x, d.pos.z - a.pos.z) / 55)), x: a.pos.x, z: a.pos.z, tx: d.pos.x - Math.sin(yaw) * r, tz: d.pos.z - Math.cos(yaw) * r, a }; }
  if (d === me) { stopEmote(me); me.ko = Math.max(me.ko, 0.5); } return x;
}
function stepShows(dt) {
  for (const x of fins.on) { const s = x.slide; if (!s || s.t >= s.T) continue; s.t += dt; const u = Math.min(1, s.t / s.T), k = u * u * (3 - 2 * u); s.a.pos.x = s.x + (s.tx - s.x) * k; s.a.pos.z = s.z + (s.tz - s.z) * k; map.collide(s.a.pos); s.a.pos.y = map.groundY(s.a.pos.x, s.a.pos.z); s.a.yaw = x.yaw; }
  // while it's you doing it you keep facing them, and the camera swings round a little so you aren't in the way
  for (const x of fins.on) { const s = x.slide; if (!s || s.a !== me || !me.emote || me.emote.id[0] !== 'f') continue; me.yaw = x.yaw; if (!room && s.v === undefined) s.v = 0; if (!room && s.v < 0.7) { s.v += dt; view.yaw += 0.95 * dt; } }
  fins.update(dt);
}

// Riftbound on loan: whoever takes a fallen rift orb is him until they're knocked out or the time is up. It's never
// saved as your fighter, so it can't follow you out of the game
let borrow = null; const whoNow = () => borrow ? 'rift' : save.who;
function become() {
  me.hp = 100; me.stam = STAM.max; me.aw = AWAKEN.max; me.again = me.chain = null; me.combo = 0; me.wakes = 0; for (const c of me.cds) c.fill(0); if (save.who !== 'rift') borrow = { t: ORB.lasts, told: false }; dress();
}
function giveBack(why) {
  if (!borrow) return; borrow = null; if (me.awT > 0 || me.f.wild) sleepAgain(me); me.aw = 0; me.again = me.chain = null; me.combo = 0; for (const c of me.cds) c.fill(0); dress();
  const p = v3.set(me.pos.x, me.pos.y + 3, me.pos.z).clone(); rfx.shatter(p, 12, 0.5); rfx.shards(p, 26, 24, 0.6); fx.ring(me.pos, 9, 0.45, mainC(me)); ui.toast('Riftbound is gone', why);
}
function makeOrb() {
  orb = new RiftOrb({ ctx: moveCtx, me, map, others: () => online && online.on ? dummies : [], now: () => online && online.net ? online.net.now() : Date.now(), live: () => !!(joined && online && online.net),
    free: () => !clash && !(lobby && lobby.on) && !me.move && !me.locked && !(me.ko > 0) && !ui.open, name: r => r.name, holdE: () => keys.has('e') && !me.attack && !(me.dashT > 0) && me.grounded && !ui.open && !clash, screen: p => toScreen(p), toast: (a, b) => ui.toast(a, b),
    begin(at, id) {
      stopEmote(me); if (me.attack) { trail.stop(); me.attack = null; } if (me.awT > 0) sleepAgain(me); me.override = null; me.block = false; if (lock) lock = null; me.yaw = Math.atan2(at[0] - me.pos.x, at[2] - me.pos.z); me.got = id;
      me.move = startMove('riftborn', me, null, true, camYaw, { at, orb: id }); if (online && online.net) online.net.info();
    } });
}

function dress() {
  wear.set(wearing()); setFighter(me.f, whoNow(), auraNow()); mfx.flameM.material.uniforms.c.value.copy(me.f.auraC); document.body.classList.toggle('garoku', isG(me)); document.body.classList.toggle('gale', isGale(me)); document.body.classList.toggle('ember', isEmber(me)); document.body.classList.toggle('rift', isRift(me)); document.body.classList.toggle('water', isWater(me)); document.body.classList.toggle('stone', isStone(me)); document.body.classList.toggle('rusty', isHook(me));
  if (!plate || plate.who !== whoNow()) { const w = whoNow(); plate = new NamePlate($('plate'), FIGHTERS[w].name, w); plate.who = w; }
  if (byId[save.title].own) titleEl.replaceChildren(ownerPlate('Owner')); else titleEl.textContent = byId[save.title].name; titleEl.className = 'htitle' + (byId[save.title].look ? ' tl-' + byId[save.title].look : ''); if (ui) ui.drawPeople(); if (online && online.net) online.net.info();
}
// pick somebody else to play. Not in the middle of a fight
// Riftbound is for Nova's owner only. Nova's server says whether you are (the same check Nova Hoops uses for its owner
// menu). Anyone else who had him picked goes back to Dragon Slayer
let admin = false, answered = false;
// ?owner=1 shows the owner's menu when the game runs on this computer, to try it in Practice. It can't reach anybody else's game
const HERE_ONLY = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).get('owner') === '1';
const adminCheck = (async () => { if (HERE_ONLY) return admin = answered = true; try { const { control } = await import('/src/control-client.js'); const r = await control('hoopsReward', { op: 'status' }); answered = !!r; if (r && r.owner) admin = true; } catch (e) { answered = /sign in/i.test(e && e.message); /* not signed in, or Nova is offline */ } return admin; })();
// the owner has everything in the game, and "Owner" over their head in place of Rookie
function crowned(ok) {
  if (ok) { const first = save.owner(true); if (first && save.title === 't_rookie') save.title = 't_owner'; } else if (answered) save.owner(false); if (!save.all && save.title === 't_owner') save.title = 't_rookie';
  save.soon(); if (ui) { dress(); ui.redraw(); }
}

// ---------- the owner's commands (owner.mjs does them, owner-menu.mjs is the menu, owner-trust.mjs checks they're real) ----------
let askNova = async (data) => { const { control } = await import('/src/control-client.js'); return control('battlegroundGift', data); };
let powers = null, trust = null; const pw = { god: false, ready: false, fast: false, fly: false }, proof = { id: '', tok: '', busy: false, wait: 0 };
// my own proof for everyone else's screen. Needs a new one each time I join. Wear another title and nobody can tell
function prove(real) { if (!admin || HERE_ONLY || !online || !online.net || proof.busy || proof.id === online.net.id || (proof.wait -= real) > 0) return; const id = online.net.id; proof.busy = true; askNova({ op: 'ownerPass', from: id }).then(r => { proof.id = id; proof.tok = r.token; if (online.net && online.net.id === id) online.net.info(); }).catch(() => { proof.wait = 20; }).finally(() => { proof.busy = false; }); }
function plateFor(r, on) { r.owner = on; const t = r.tag, old = t.querySelector('.oplate'); if (on && !old) t.prepend(ownerPlate('Owner')); else if (!on && old) old.remove(); if (ui) ui.drawPeople(); }
function vouch(r, tok, n = 0) { if (r.owner !== false) plateFor(r, false); if (!tok) return; trust.pass(tok, r.id).then(p => { if (online.all.get(r.id) !== r || r.pass !== tok) return; if (p) plateFor(r, true); else if (n < 3) setTimeout(() => { if (online.all.get(r.id) === r && r.pass === tok && !r.owner) vouch(r, tok, n + 1); }, 9000); }); }
const ownerTitle = r => r.owner ? 'Nova Owner' : r.title;
// who = the fighter the command came from
function obey(c, who) {
  if (!Object.hasOwn(OWNER_CMDS, c.cmd)) return; if (OWNER_CMDS[c.cmd] === 'world') { powers.run(c, []); return; }
  const mine = online.net ? online.net.id : 'me', L = c.to === 'all' ? [me, ...dummies].filter(e => e !== who) : c.to === mine ? [me] : [online.all.get(c.to) || dummies[['d0', 'd1'].indexOf(c.to)]].filter(Boolean); if (L.length) powers.run(c, L);
}
const alone = () => !online || !online.net || !online.all.size;
async function command(cmd, to, arg) {
  if (!admin) throw Error('Only Nova owners can do that.'); if (lobby && lobby.on) throw Error('Press Play or Practice first.');
  if (alone()) { if (cmd === 'say' && !(arg.text = String(arg.text).replace(/\s+/g, ' ').trim().slice(0, 80))) throw Error('Write a message first.'); obey({ cmd, to, arg, by: online.net ? online.net.name : 'the owner', n: String(Math.random()) }, me); return; }
  const net = online.net, r = await askNova({ op: 'ownerCmd', cmd, to, arg, from: net.id }); if (online.net !== net) throw Error('You left the server.'); net.send({ k: 'own', tk: r.token });
  const c = await trust.cmd(r.token, net.id); if (!c) throw Error('Nova did not sign that. Try again.'); obey(c, me);
}
const owned = (r, tok) => trust.cmd(tok, r.id).then(c => { if (c && online.all.get(r.id) === r) obey(c, r); });
// things the commands need from the game. They say false when the fighter is busy, and owner.mjs tries again a moment later
const free = e => !e.move && !e.locked && !(e.ko > 0) && !(clash && (clash.def === e || clash.att === e)) && !(orb && orb.holding && e === me);
function hurl(e, up, x = 0, z = 0) { if (!free(e)) return false; if (e === me) { stopEmote(e); trail.stop(); e.combo = 0; e.dashT = 0; } e.attack = null; e.block = false; e.vel.set(x, up, z); e.grounded = false; e.pos.y += 0.1; e.down = 1.3; e.tumble = 1; e.brace = undefined; e.lie = 0; e.spinX = 0; e.hold = 0; return true; }
function knock(e) { if (!hurl(e, 30)) return false; const run = save.s.streak; e.hp = Math.max(1, e.hp); if (e === me) { e.lastHitBy = null; damage(e, Math.ceil(e.hp), true); save.s.streak = run; } else { e.hp = 0; e.ko = 6; e.shown = false; say('ko', 0.9, 1, e.pos); popup('KO', v3.copy(e.pos).setY(e.pos.y + 6.4), true); } return true; }
function place(e, x, z, yaw) { if (!free(e)) return false; if (e === me) stopEmote(e); e.attack = null; e.vel.set(0, 0, 0); e.pos.set(x, map.groundY(x, z), z); map.collide(e.pos, 2); e.pos.y = map.groundY(e.pos.x, e.pos.z); e.yaw = yaw; e.down = e.lie = 0; e.tumble = e.spinX = 0; e.brace = undefined; if (e === me) { camYaw = view.yaw = yaw + Math.PI; camT.set(e.pos.x, e.pos.y + 4.2, e.pos.z); lock = null; } return true; }
function danceFor(e, id) { if (e === me) { stopEmote(e); return startEmote(id, true); } if (!free(e) || e.down > 0) return false; const m = pose(e, id); m.left = 8; return true; }
function fill(n) { if (me.awT > 0 || waking(me.move)) return; me.aw = Math.min(AWAKEN.max, me.aw + n); if (me.aw >= AWAKEN.max) say('charge', 0.5, 1.4); }
function kickedBy(by) { if (admin) { ui.toast('Nice try', by + ' tried to kick you'); return; } if (lobby && lobby.on) return; if (me.move || me.locked) { setTimeout(kickedBy, 250, by); return; } if (joined) { joined = false; online.stop(); } powers.clear(); openLobby(); online.text = 'Not joined'; ui.drawPeople(); ui.toast('You were kicked', by + ' sent you back to the menu'); }
const banner = (() => { const b = document.createElement('div'), p = document.createElement('p'); b.id = 'osays'; b.hidden = true; b.setAttribute('role', 'status'); document.body.append(b); let t = 0; return (text, by) => { p.textContent = text; b.replaceChildren(ownerPlate(by), p); b.hidden = false; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(t); t = setTimeout(() => { b.hidden = true; }, 5000 + text.length * 45); }; })();
// the owner's own powers, every frame: before and after the fighter moves
let flyY = 0; const flying = () => pw.fly && free(me) && !(me.down > 0) && !me.emote;
function powersBefore() { flyY = me.pos.y; if (pw.god) { me.guard = Math.max(me.guard, 2); if (!(me.ko > 0)) me.hp = 100; } if (pw.ready) { me.stam = STAM.max; for (const c of me.cds) c.fill(0); me.dashCd = Math.min(me.dashCd, 0); if (!(me.awT > 0) && !me.move) me.aw = AWAKEN.max; } }
function powersAfter(dt) {
  if (pw.fast && free(me) && !(me.down > 0)) { me.pos.x += me.vel.x * dt * 0.9; me.pos.z += me.vel.z * dt * 0.9; map.collide(me.pos); if (me.grounded) me.pos.y = map.groundY(me.pos.x, me.pos.z); }
  if (flying()) { const g = map.groundY(me.pos.x, me.pos.z), go = (keys.has(' ') ? 28 : 0) - (keys.has('z') ? 28 : 0); if (go > 0 || flyY > g + 0.3) { me.pos.y = Math.min(g + 70, Math.max(g, flyY + go * dt)); me.vel.y = 0; me.grounded = me.pos.y <= g + 0.01; } }
}
function makePowers() {
  trust = createTrust({ ask: d => askNova(d), now: () => online && online.net ? online.net.now() : Date.now() });
  powers = new OwnerPowers({ scene, me, show, fx, mfx, awk, beats, low, save, say, hurl, knock, place, fill, banner, bolt: (p, h, w) => brt.bolt(p, h, w, 0.24, 2), ground: (x, z) => map.groundY(x, z), shake: (v, p) => { const r = Math.hypot(p.x - me.pos.x, p.z - me.pos.z); if (r < 60) shake = Math.max(shake, v * (1 - r / 60)); }, popup: (t, p) => popup(t, p, false),
    sky: to => season.force(to), toast: (a, b) => ui.toast(a, b), dance: danceFor, kick: kickedBy, safe: e => e === me && pw.god, calmDown: () => { stopEmote(me); sprint = false; }, fighters: () => [me, ...dummies] });
}
function pickFighter(who) {
  if (!FIGHTERS[who] || who === save.who) return false;
  if (FIGHTERS[who].admin && !admin) { ui.toast('Admin only', FIGHTERS[who].name + ' is only for Nova admins'); return false; }
  if (me.move || me.locked || clash || me.ko > 0 || me.down > 0 || me.awT > 0 || me.attack || me.stun > 0 || me.hurtT > 0 || me.fightT > 0) { ui.toast('Not right now', me.awT > 0 ? 'Wait until your awakening is over' : me.fightT > 0 || me.stun > 0 || me.hurtT > 0 ? 'You are in a fight. Try again in ' + Math.max(1, Math.ceil(me.fightT || 0)) + 's' : 'Finish what you are doing first'); return false; }
  stopEmote(me); borrow = null; save.who = who; save.soon(); me.again = me.chain = null; me.combo = 0; me.wakes = 0; me.f.wild = false; for (const c of me.cds) c.fill(0); if (practicing()) setPractice(-1);
  dress(); fx.ring(me.pos, 9, 0.45, mainC(me)); fx.burst(v3.set(me.pos.x, me.pos.y + 3, me.pos.z), 16, 16, mainC(me), 5); mfx.blast(me.pos, 12, paleC(me)); say('charge', 0.7, isG(me) ? 0.7 : 1.1); if (isG(me)) ink.scraps(v3.set(me.pos.x, me.pos.y + 3, me.pos.z), 14, 18, 0.9); return true;
}

function resetDummies() {
  if (!me) return;
  for (const e of [me, ...dummies]) if (e) e.scars.clear();
  blood.clear();
  for (const d of dummies) { d.f.rag.stop(); d.pos.copy(d.home); d.vel.set(0, 0, 0); d.hp = 100; d.ko = 0; d.shown = false; d.hurtT = 0; d.lie = 0; d.down = 0; d.spinX = 0; d.tumble = 0; d.brace = undefined; d.guard = 0; d.str = 0; d.strT = 0; d.yaw = Math.PI / 2; d.luck = undefined; if (!d.locked) d.override = null; }
}

// ---------- damage numbers + hp bars (DOM, pooled) ----------
const pops = [];
for (let i = 0; i < 10; i++) { const el = document.createElement('div'); el.className = 'pop'; $('ui').appendChild(el); pops.push({ el, t: 0, p: new THREE.Vector3() }); }
let popI = 0;
function popup(text, p, big) {
  if (!set.numbers && typeof text === 'number') return;
  const o = pops[popI++ % pops.length];
  o.el.textContent = text; o.el.classList.toggle('big', !!big);
  o.p.copy(p); o.t = 0.8;
}
const v3 = new THREE.Vector3();
function toScreen(p) {
  v3.copy(p).project(camera);
  return [(v3.x * 0.5 + 0.5) * innerWidth, (-v3.y * 0.5 + 0.5) * innerHeight, v3.z < 1];
}

// ---------- update ----------
const fwd = new THREE.Vector3(), right = new THREE.Vector3(), dir = new THREE.Vector3(), tmp = new THREE.Vector3();
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

function startAttack(e, kind, T = null) {
  const gap = T ? Math.hypot(T.pos.x - e.pos.x, T.pos.z - e.pos.z) : 0;
  e.attack = { kind, t: 0, hit: false, T, got: [] };
  e.stanceT = 1.4;
  // the punch carries you to who it's for. Otherwise a short step
  const home = gap > 3.6, step = gap && gap <= 3.6 ? 0 : kind === 3 ? 13 : kind === 5 ? 0 : 7;
  e.attack.home = home ? T : null;
  if (T && e.dashT <= 0) { e.vel.x *= 0.2; e.vel.z *= 0.2; }      // a dash still sliding you along doesn't carry you past who you're swinging at
  e.vel.addScaledVector(tmp.set(Math.sin(e.yaw), 0, Math.cos(e.yaw)), step);
  if (kind === 4) say('rise', 0.7); else say(kind >= 3 ? 'swingBig' : 'swing', kind >= 3 ? 0.6 : 0.42, 1 - (kind < 3 ? kind * 0.05 : 0));
  const st = e.f.style, limb = st.limb[kind];
  if (limb !== 'legR') fx.glow(limb === 'armL' ? e.f.hand.L : e.f.hand.R, kind >= 3 ? 0.34 : 0.2, kind >= 3 ? 1.9 : 1.2);
  e.attack.limb = limb;
}
function endAttack(e) {
  const k = e.attack.kind, ender = e.attack.ender; e.attack = null; trail.stop();
  if (ender) { e.combo = 0; e.cd = COMBO_CD; return; }
  if (k === 5) { e.combo = 0; return; }
  e.combo = k + 1;
  if (e.combo > 3) { e.combo = 0; e.cd = COMBO_CD; } else e.comboT = COMBO_WINDOW;
}

// a move that started on thin air but caught someone costs its full recharge
function endMove(e, m) {
  const M = kitOf(e, m.set)[m.slot], T = m.T; if (!M) return;
  if (T && !M.charges && e.cdMax[m.set][m.slot] < M.cd && !practicing()) { e.cds[m.set][m.slot] += M.cd - M.miss; e.cdMax[m.set][m.slot] = M.cd; lockOn(T); }
  if (M.twice && T && m.hit && m.landed && !T.ko) e.again = { T, t: M.twice };
}
function charge(e, n) { if (e !== me || e.awT > 0 || waking(e.move)) return; const was = e.aw; e.aw = Math.min(AWAKEN.max, e.aw + n); if (was < AWAKEN.max && e.aw >= AWAKEN.max) say('charge', 0.8, 1.3); }
function sleepAgain(e) { e.awT = 0; e.aw = 0; e.f.wild = false; mfx.flames(null); document.body.classList.remove('awake'); say('land', 0.5, 0.7); if (e.gal) { e.gal = false; e.f.gal = false; document.body.classList.remove('galaxy'); mfx.flameM.material.uniforms.c.value.copy(e.f.auraC); } }
// Galaxy Garoku: the scene calls this the moment he's back on the square
function goGalaxy(e) { e.gal = true; e.f.gal = true; e.f.wild = true; e.awT = GALAXY_TIME; e.chain = null; e.cds[1].fill(0); e.hp = Math.min(100, e.hp + 40); document.body.classList.add('awake', 'galaxy'); mfx.flames(e.f.spin, e.f); mfx.flameM.material.uniforms.c.value.setHex(0x8a5cff); ui.toast('Galaxy Garoku', 'Five galaxy moves on 1 to 5'); }
// the one you beat, standing in the scene to hand over the gift
let giverE = null, PARTS = null;
function giverFor(T) {
  if (T === undefined) { if (giverE) giverE.live = 0; return null; }
  if (!PARTS) return null;
  if (!giverE || giverE.src !== T) { if (giverE) scene.remove(giverE.f.root); const c = T && T.f ? T.f.mats.map(m => m.color.getHex()) : [0xb9bec6, 0x7a3434, 0x3a3d45], f = new Fighter(PARTS, { skin: c[0], shirt: c[1], pants: c[2] }, STYLES.brawler); if (T && T.f && T.f.who) { dressFighter(f); setFighter(f, T.f.who); } f.root.visible = false; scene.add(f.root); giverE = { f, src: T, pos: new THREE.Vector3(), yaw: 0, override: null, live: 0 }; }
  giverE.live = 0.15; return giverE;
}

// back to the middle of the square, not always on the exact same spot
// Somewhere random on the map every time: on open ground, not on top of anybody, but not so far off that you can't find them.
// You start out facing whoever is closest. With only the dummies around, they come along and stand in front of you
const SPAWN = { in: 35, out: 330, gap: 55, far: 260 };
function spot(e) {
  const P = e.pos, them = dummies.filter(d => d !== e && d.remote && !(d.ko > 0)), gap = (x, z) => them.reduce((m, d) => Math.min(m, Math.hypot(d.pos.x - x, d.pos.z - z)), 1e9); let ok = false;
  for (let i = 0; i < 60 && !ok; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(SPAWN.in ** 2 + Math.random() * (SPAWN.out ** 2 - SPAWN.in ** 2)), x = Math.sin(a) * r, z = Math.cos(a) * r, n = gap(x, z);
    if (them.length && (n < SPAWN.gap || (n > SPAWN.far && i < 45))) continue;
    P.set(x, map.groundY(x, z), z); ok = !map.collide(P, 4);
  }
  if (!ok) { P.set(map.spawn[0] + (Math.random() - 0.5) * 34, 0, map.spawn[1]); map.collide(P); } P.y = map.groundY(P.x, P.z);
  const T = them.sort((p, q) => p.pos.distanceTo(P) - q.pos.distanceTo(P))[0]; e.yaw = T ? Math.atan2(T.pos.x - P.x, T.pos.z - P.z) : Math.atan2(-P.x, -P.z);
  if (e !== me) return; camYaw = view.yaw = e.yaw + Math.PI; camPitch = 0.3; camT.set(P.x, P.y + 4.2, P.z);
  bringDummies();
}
// the practice dummies' places, a little way in front of you
function bringDummies() {
  const bots = online ? online.bots : dummies; if (!bots.length || practicing()) return; const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
  bots.forEach((d, i) => { const q = i % 2 ? 15 : -15; d.home.set(me.pos.x + s * 34 + c * q, 0, me.pos.z + c * 34 - s * q); map.collide(d.home, 2); d.home.y = map.groundY(d.home.x, d.home.z); });
  if (!online || !online.on) resetDummies();
}
// everyone you could grab. Nobody can be pulled out of a move they're in the middle of
const foes = () => online && online.on ? dummies.filter(d => !d.move) : dummies;

let wish = null;          // the way the keys are pushing right now, for moves you can steer
function stepPlayer(dt) {
  const e = me;
  fwd.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
  right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));
  dir.set(0, 0, 0)
    .addScaledVector(fwd, (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0))
    .addScaledVector(right, (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0));
  // rocked by a hit from another player: no swinging or running until it passes
  if (e.stun > 0) { e.stun -= dt; dir.set(0, 0, 0); clickBuf = jumpBuf = dashBuf = abilityBuf = awakeBuf = 0; }
  // the rift orb: while it falls everyone watches and nobody can be hit. Holding on to it, you can't do anything else
  const still = !!orb && (orb.filming || orb.holding) || filming(); if (still) { dir.set(0, 0, 0); clickBuf = jumpBuf = dashBuf = abilityBuf = awakeBuf = 0; e.dashT = 0; if (filming() || orb.filming) e.guard = Math.max(e.guard, 0.4); }
  if (e.down > 0) e.guard = lying(e) ? 0 : STRING.guard; else e.guard -= dt;
  const moving = dir.lengthSq() > 0;
  if (moving) dir.normalize();
  wish = moving ? Math.atan2(dir.x, dir.z) : null;
  // timers
  if (!(e.attack && e.attack.kind === 5 && clickBuf > 0)) clickBuf -= dt; jumpBuf -= dt; if (!(e.attack && (e.attack.kind === 3 || e.attack.kind === 4) && abilityBuf > 0)) abilityBuf -= dt; awakeBuf -= dt;      // a click during the dash hit waits for it, so the combo always comes out after. A move pressed during the punch that knocks them away waits for it too
  if (!(e.attack && e.dashCd <= 0)) dashBuf -= dt;                 // pressed mid-punch: it waits for the punch instead of being lost
  e.cd -= dt; e.dashCd -= dt; e.comboT -= dt; e.stanceT -= dt; for (const c of e.cds) for (let i = 0; i < c.length; i++) c[i] -= dt; if (e.again && (e.again.t -= dt) <= 0) e.again = null; if (e.chain && !e.move && (e.chain.t -= dt) <= 0) { e.chain = null; e.cds[0][0] = e.cdMax[0][0] = moveCd(kitOf(e)[0].cd); } e.hurtT -= dt; e.stamWait -= dt; e.fightT = (e.fightT || 0) - dt; stepCombo(dt);
  if (e.stamWait <= 0) e.stam = Math.min(STAM.max, e.stam + STAM.regen * dt);
  if (e.awT > 0) {                        // awakened: never out of breath, slowly heals, burns the bar down
    if (!waking(e.move)) e.awT -= dt; e.stam = STAM.max; if (!(e.ko > 0)) e.hp = Math.min(100, e.hp + AWAKEN.heal * dt);
    e.aw = Math.max(0, e.awT / (e.gal ? GALAXY_TIME : AWAKEN.time) * AWAKEN.max); if (e.awT <= 0 || e.ko > 0) sleepAgain(e);
  }
  if (e.galReady > 0 && !waking(e.move) && (e.galReady -= dt) <= 0) { e.galReady = 0; if (e === me) ui.toast('Galaxy faded', 'Death Mark them, then Sky Eater the same one'); }
  if (borrow && !e.move && !(e.ko > 0)) { borrow.t -= dt; if (borrow.t < 20 && !borrow.told) { borrow.told = true; ui.toast('20 seconds left', 'Then you are ' + FIGHTERS[save.who].name + ' again'); } if (borrow.t <= 0 && e.awT <= 0 && !e.locked && !e.attack && !clash) giveBack('Your time with it is up'); }
  if (held && set.holdPunch && !still && clickBuf < 0.05 && !(e.stun > 0)) clickBuf = 0.05;                  // holding click keeps the combo going
  if (set.autoRun) sprint = keys.has('w') || keys.has('arrowup');
  if (e.ko > 0 && !e.locked) { e.ko -= dt; e.down = Math.max(e.down, 0.4); if (e.ko <= 0) { e.ko = 0; e.f.rag.stop(); e.hp = 100; e.down = e.lie = 0; e.stam = STAM.max; e.tumble = e.spinX = e.stun = 0; e.vel.set(0, 0, 0); spot(e); e.guard = online.on ? 2.5 : 0; e.scars.clear(); if (borrow && e === me) giveBack('You were knocked out'); } }
  if (e.emote) {
    const em = e.emote; em.t += dt;
    if (moving || jumpBuf > 0 || dashBuf > 0 || clickBuf > 0 || abilityBuf > 0 || awakeBuf > 0 || (keys.has('f') && !filming()) || e.hurtT > 0 || e.down > 0 || e.locked || (em.dur && em.t >= em.dur)) stopEmote(e);
    else { e.vel.x *= Math.exp(-dt * 14); e.vel.z *= Math.exp(-dt * 14); e.block = false; e.stanceT = 0; physics(e, dt); return; }
  }

  if (!(e.down > 0)) e.luck = undefined;
  eBuf -= dt;
  if (e.locked) { e.block = false; return; }          // in a clash
  // knocked down: lie there; press E to Clash if health is low
  if (e.down > 0) {
    e.down -= dt; e.attack = null; e.block = false;
    if (e.grounded) { const fr = Math.exp(-dt * drag(e)); e.vel.x *= fr; e.vel.z *= fr; }
    physics(e, dt); stepTumble(e, dt);
    if (!e.brace) e.lie += ((e.grounded ? 1 : 0) - e.lie) * (1 - Math.exp(-dt * 12));
    if (eBuf > 0 && canClash(e, e.lastHitBy)) { eBuf = 0; clash = startClash(e, e.lastHitBy, clashC(e, e.lastHitBy)); }
    return;
  }
  e.lie += (0 - e.lie) * (1 - Math.exp(-dt * 8));
  // running a move: it controls everything until it ends
  if (e.move) {
    const m = e.move;
    if (abilityBuf > 0 && m.re === false && m.slot === abilityKey && e === me) { m.re = true; abilityBuf = 0; if (online) online.again(m); }      // pressed again mid-move (Skull Dive: come down now)
    // 2 during Monster Garoku's slam down: he has them again while they're still bouncing off the floor
    if (m.kind === 'slam' && e === me && m.target && isG(e) && !(e.awT > 0) && abilityBuf > 0 && abilityKey === 1 && e.cds[0][1] <= 0) { m.grab = true; abilityBuf = 0; }
    if (m.grab && m.t >= SLAM.grab && !(m.target.ko > 0)) {
      const T = m.target; T.lie = 1; e.cds[0][1] = e.cdMax[0][1] = moveCd(kitOf(e, 0)[1].cd); e.spinX = 0; e.combo = 0; lockOn(T);
      if (lastHit(8, T, SPLIT.grave)) { save.add('moves'); startFinish(T, 8); } else e.move = startMove('grave', e, T, false, camYaw, { hit: true, slot: 1, set: 0 }); return;
    }
    if ((m.kind === 'slam' ? stepSlam : stepMove)(m, e, dt, moveCtx)) {
      // the run reached somebody: straight into the kick
      if (m.next) { const T = m.next, v = m.fin || 8; if (m.kind === 'grave') { if (lastHit(8, T, SPLIT.grave)) { save.add('moves'); startFinish(T, 8); return; } e.move = startMove('grave', e, T, false, camYaw, { hit: true, slot: m.slot, set: m.set }); lockOn(T); return; } if (m.kind === 'claws' || m.kind === 'breath') { e.cds[m.set][m.slot] = e.cdMax[m.set][m.slot] = moveCd(AWAKE_MOVES[m.slot].cd); e.move = startMove(m.kind, e, T, true, camYaw, { hit: true, slot: m.slot, set: m.set }); lockOn(T); return; } if (m.fin || lastHit(8, T, 10)) { e.cds[m.set][m.slot] = e.cdMax[m.set][m.slot] = moveCd(MOVES[m.slot].cd); startFinish(T, v, m.more); return; } e.move = startMove('ghost', e, T, false, camYaw, { hit: true, slot: m.slot, set: m.set }); lockOn(T); return; }
      if (m.galaxy && e === me && isG(e) && !e.gal) { e.galReady = GALAXY_WINDOW; e.galFrom = m.galaxy; gfx.unmark(m.galaxy); ui.toast('Galaxy Garoku unlocked', 'Press G now, quick!'); say('charge', 1, 1.6); }
      if (m.kills && m.kind === 'extract') { e.wakes = 0; e.cds[m.set][m.slot] = e.cdMax[m.set][m.slot] = moveCd(AWAKE_MOVES[m.slot].cd); }      // it got somebody without aiming at them: that's used up too
      e.move = null; if (m.slot !== undefined) endMove(e, m); e.vel.set(0, 0, 0); e.stanceT = 1.2; cine = null; document.body.classList.remove('shot'); }
    e.grounded = e.pos.y <= map.groundY(e.pos.x, e.pos.z) + 0.01;
    e.block = false;
    return;
  }
  // G while Galaxy is unlocked: the scene, and he comes out of it made of the night sky
  if (awakeBuf > 0 && e.galReady > 0 && isG(e) && !e.gal && !e.attack && e.dashT <= 0 && e.grounded) {
    awakeBuf = 0; abilityBuf = 0; if (lock && !lock.hard && !lock.cam) lock = null; const from = e.galFrom || null; e.galReady = 0; e.galFrom = null;
    mfx.flames(null); e.move = startMove('galaxy', e, null, true, camYaw, { from }); return;
  }
  // G: awaken once the bar is full
  if (awakeBuf > 0 && e.aw >= AWAKEN.max && e.awT <= 0 && !e.attack && e.dashT <= 0 && e.grounded) {
    awakeBuf = 0; abilityBuf = 0; if (lock && !lock.hard && !lock.cam) lock = null;
    e.yaw = shiftLock ? camYaw + Math.PI : e.yaw; e.move = startMove(isG(e) ? 'turn' : isGale(e) ? 'focus' : isEmber(e) ? 'ignite' : isRift(e) ? 'unbind' : isWater(e) ? 'floodgate' : isStone(e) ? 'overgrow' : isHook(e) ? 'deephaul' : 'awaken', e, null, false, camYaw); return;
  }
  // moves 1 to 4. While awakened each one is swapped for its stronger version
  if (abilityBuf > 0 && (e.awT <= 0 || (isG(e) && !e.gal)) && abilityKey > 3) abilityBuf = 0;      // 5 only exists while he's awakened
  if (abilityBuf > 0 && !e.attack && e.dashT <= 0) {
    const i = abilityKey, aw = e.awT > 0 ? 1 : 0, M = kitOf(e, aw)[i]; if (!M) { abilityBuf = 0; return; } const gk = isG(e), ag = e.again, again = !aw && i === 1 && ag && !ag.T.ko && !ag.T.locked && ag.T.pos.distanceTo(e.pos) < 60;
    if (M.wakes && e.wakes < M.wakes && !practicing()) { abilityBuf = 0; const n = M.wakes - e.wakes; ui.toast(M.name + ' is locked', 'Awaken ' + n + ' more ' + (n === 1 ? 'time' : 'times') + ' to use it'); return; }
    if (again || ((e.grounded || (M.air && !aw)) && e.cds[aw][i] <= 0)) {
      abilityBuf = 0;
      // moves go where you're looking or walking. Someone you fought earlier only counts if they're on that side of you
      const want = moving && !shiftLock ? Math.atan2(dir.x, dir.z) : camYaw + Math.PI, near = lock && Math.hypot(lock.d.pos.x - e.pos.x, lock.d.pos.z - e.pos.z) < (M.chase || M.range) + 2, fl = near ? faceLock() : null;
      e.yaw = fl !== null && (lock.hard || Math.cos(fl - want) > 0.2) ? fl : want;
      if (again) { e.again = null; e.move = startMove('ghost', e, ag.T, false, camYaw, { second: true }); lockOn(ag.T); return; }
      let T = findTarget(e, foes(), M.range, lock && lock.d, M.floor); if (T && M.free && (T.pos.x - e.pos.x) * Math.sin(e.yaw) + (T.pos.z - e.pos.z) * Math.cos(e.yaw) < 0) T = null;
      if (T && (gk || isRift(e) || isWater(e) || isStone(e) || isHook(e)) && !aw && lastHit(7 + i, T, SPLIT[M.kind])) { e.cds[0][i] = e.cdMax[0][i] = moveCd(M.cd); e.chain = null; save.add('moves'); startFinish(T, gk && M.air && !e.grounded ? 12 : 7 + i); return; }
      const wall = T && M.kind === 'lash' && guards(T, e.pos.x, e.pos.z) ? T : null; if (wall) T = null;      // they're blocking it
      const low = T && gk ? (M.floor && floored(T) ? { low: true } : null) : T && M.floor && floored(T) ? { low: true, fin: lastHit(10, T, 28) ? 10 : 0 } : null;      // on the ground: pick them up first
      if (T && !gk && !low && !aw && !M.free && lastHit(i ? 10 : 7, T, i ? 28 : 20)) { e.cds[aw][i] = e.cdMax[aw][i] = moveCd(M.cd); save.add('moves'); startFinish(T, i ? 10 : 7); return; }
      if (!T && M.chase) { T = findTarget(e, foes(), M.chase, lock && lock.d, 4); if (T && (T.pos.x - e.pos.x) * Math.sin(e.yaw) + (T.pos.z - e.pos.z) * Math.cos(e.yaw) < 0) T = null; }      // knocked back, or lying there
      e.move = startMove(M.kind, e, M.free ? null : T, !!aw, camYaw, M.free ? { slot: i, set: aw, aim: T } : wall ? { slot: i, set: aw, aim: wall, guarded: true } : { slot: i, set: aw, ...low, ...(M.air && !e.grounded ? { air: true } : null) }); e.again = null; e.combo = 0;
      e.cds[aw][i] = e.cdMax[aw][i] = moveCd(M.full || (T && !M.free) ? M.cd : wall ? M.miss * 2 : M.miss);
      // three in a row before it has to recharge
      if (M.charges && T) { const n = e.chain ? e.chain.n + 1 : 1; e.chain = n < M.charges && !practicing() ? { n, t: M.window || 4, w: M.window || 4 } : null; if (e.chain) { e.cds[aw][i] = 0; e.cdMax[aw][i] = 1; } }
      if (M.wakes && T) e.wakes = 0;
      save.add('moves'); if (M.stat && (T || M.full)) save.add(M.stat); if (T) lockOn(T);
      return;
    }
  }
  const block = keys.has('f') && !e.attack && e.dashT <= 0 && !(e.stun > 0);      // no putting your guard up while you're still rocked
  if (e.comboT <= 0 && !e.attack && e.grounded) e.combo = 0;

  // dash
  // a dash waits for your punch to land first: it can't cancel one, and the punch still counts toward the combo
  if (dashBuf > 0 && e.dashCd <= 0 && (!e.attack || (e.attack.hit && e.attack.t >= PUNCH[e.attack.kind].dur * CHAIN))) {
    if (e.attack) endAttack(e);
    fx.big.dust(e.pos, 5, 1.5, 7, 2.6);
    dashBuf = 0;
    e.dashDir.copy(moving ? dir : tmp.set(Math.sin(e.yaw), 0, Math.cos(e.yaw)));
    // forward = a long charge that ends in a hit. Sideways and back stay short
    const fl = lock && lock.hard ? faceLock() : null, face = fl !== null ? fl : shiftLock ? camYaw + Math.PI : null;
    e.rush = e.grounded && (face === null || Math.cos(Math.atan2(e.dashDir.x, e.dashDir.z) - face) > 0.5);
    const woke = e.awT > 0; e.dashK = woke ? 1.12 : tired(e, STAM.dashK); if (!woke) spend(e, e.rush ? STAM.rush : STAM.dash);      // awake: dashes cost nothing and come back right away      // a tired dash is slower and shorter
    say('dash', (e.rush ? 0.75 : 0.5) * e.dashK, (e.rush ? 0.95 : 1.25) * (0.75 + 0.25 * e.dashK));
    if (e.rush) { fx.glow(e.f.hand.R, MOVE.rushT + 0.1, 3); trail.start(e.f, 'armR', e.f.style.glow, 1.3); }
    e.dashCd = woke ? 0.18 : e.rush ? MOVE.rushCd : MOVE.dashCd; e.dashT = e.rush ? MOVE.rushT : MOVE.dashT; e.trailT = 0; e.wokeT = 0;
    if (woke) { const c = mainC(e), q = v3.set(e.pos.x, e.pos.y + 2.6, e.pos.z); mfx.spin.ghost(e.f, 0.45, c, 0.9); mfx.spin.wave(q.clone(), e.dashDir, 1, 7, 0.3, 0xffffff, { thick: 0.22 }); fx.ring(e.pos, 7, 0.3, c); fx.burst(q.clone(), 10, 18, c, 4); say('swingBig', 0.5, 1.4); }
    if (e.rush) { const y = Math.atan2(e.dashDir.x, e.dashDir.z); v3.set(e.pos.x, e.pos.y + 2.8, e.pos.z); trail.gate(v3.addScaledVector(e.dashDir, -0.8), y); }
    if (isStone(e)) stoneDash(e, e.rush, e.dashDir); if (isHook(e)) hookDash(e, e.rush, e.dashDir);
    if (!(lock && lock.hard) && !shiftLock) e.yaw = Math.atan2(e.dashDir.x, e.dashDir.z);
  }

  // punches. The 4th hit has three versions: on the ground it knocks them away; with a small jump
  // your camera picks, look up = uppercut, look down = slam down
  const chain = e.attack && e.attack.kind < 3 && e.attack.hit && e.attack.t >= PUNCH[e.attack.kind].dur * CHAIN;
  if (clickBuf > 0 && chain) endAttack(e);
  if (clickBuf > 0 && !e.attack && e.cd <= 0 && !block && e.dashT <= 0) {
    clickBuf = 0;
    // aim help: swing at whoever is right in front of you
    const face = moving && !shiftLock ? dir : fwd;
    const T = aimAt(e, face, moving || shiftLock); if (T) { if (!lock || lock.d !== T) lockOn(T); } else if (lock && !lock.hard && !lock.cam && moving && lock.d.pos.distanceTo(e.pos) > 4.5 && (lock.d.pos.x - e.pos.x) * dir.x + (lock.d.pos.z - e.pos.z) * dir.z < -0.5) lock = null;      // turned away from them on purpose
    e.yaw = T && T.pos.distanceTo(e.pos) > 0.4 ? Math.atan2(T.pos.x - e.pos.x, T.pos.z - e.pos.z) : T ? e.yaw : Math.atan2(face.x, face.z);
    const air = e.combo === 3 && (!e.grounded || keys.has(' ') || jumpBuf > 0);
    if (air && camPitch >= LOOK_UP) {
      jumpBuf = 0; e.combo = 0; e.cd = COMBO_CD;
      const target = findSlamTarget(e, foes(), T || (lock && lock.d));
      if (target && target.hp <= SLAM.dmg && mayFinish(6)) { startFinish(target, 6); return; }
      e.move = startSlam(e, target, foes(), map.groundY);
      if (target) lockOn(target);
      return;
    }
    startAttack(e, air ? 4 : e.combo, T);
    if (air) { jumpBuf = 0; const h = e.pos.y - map.groundY(e.pos.x, e.pos.z); e.vel.y = Math.max(0, 15 - h * 4); e.grounded = false; e.pos.y += 0.06; }
  }

  // movement
  const hm = e.attack && !e.attack.got.length && e.attack.t < PUNCH[e.attack.kind].dur * PUNCH[e.attack.kind].at + AIM.window && e.attack.home && !e.attack.home.ko && !e.attack.home.locked ? e.attack.home : null;
  if (hm) {
    // slide in so the fist arrives exactly when the hit lands
    const dx = hm.pos.x - e.pos.x, dz = hm.pos.z - e.pos.z, g = Math.hypot(dx, dz) || 1, P = PUNCH[e.attack.kind], v = Math.min(66, Math.max(0, g - 3.3) / Math.max(0.03, P.dur * P.at - e.attack.t));
    e.vel.x = dx / g * v; e.vel.z = dz / g * v; e.yaw = Math.atan2(dx, dz);
  } else if (e.dashT > 0) {
    e.dashT -= dt;
    if (e.rush) {
      // charge: you can steer it a little, it kicks up the ground, and it ends in a hit
      const want = lock && lock.hard && faceLock() !== null ? faceLock() : moving ? Math.atan2(dir.x, dir.z) : shiftLock ? camYaw + Math.PI : e.yaw;
      e.yaw += wrap(want - e.yaw) * (1 - Math.exp(-dt * 5)); e.dashDir.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      if ((e.trailT -= dt) <= 0) { e.trailT = 0.045; fx.big.puff(e.pos.x, e.pos.y + 0.35, e.pos.z, -e.dashDir.x * 6, 1.6, -e.dashDir.z * 6, 1.5, 0.42, 0xc9c6cc, 0.38, 0.9); }
      // bends toward whoever you're charging at, and swings once they're in reach. The one you were fighting wins if several are
      let close = null, cs = 1e9, pull = null, ps = 1e9;
      for (const d of foes()) {
        if (!open(d) || Math.abs(d.pos.y - e.pos.y) > 5) continue; const dx = d.pos.x - e.pos.x, dz = d.pos.z - e.pos.z, r = Math.hypot(dx, dz) || 1, c = (dx * e.dashDir.x + dz * e.dashDir.z) / r, s = r - (lock && lock.d === d ? 8 : 0);
        if (r < 6.5 && c > (r < 3.5 ? 0 : 0.4) && s < cs) { cs = s; close = d; } if (r < 24 && c > 0.86 && s < ps) { ps = s; pull = d; }
      }
      if (pull && !close) e.yaw += wrap(Math.atan2(pull.pos.x - e.pos.x, pull.pos.z - e.pos.z) - e.yaw) * (1 - Math.exp(-dt * 7));
      // hits whoever you run into, or swings early if you click. Otherwise you just keep running
      if (close || clickBuf > 0.06) { clickBuf = 0; e.dashT = 0; e.rush = false; const T = close || aimAt(e, e.dashDir, true); if (T) { lockOn(T); e.yaw = Math.atan2(T.pos.x - e.pos.x, T.pos.z - e.pos.z); } startAttack(e, 5, T); e.vel.x *= close ? 0.3 : 0.7; e.vel.z *= close ? 0.3 : 0.7; }
    }
    if (e.dashT <= 0 && !e.attack) trail.stop();
    if (e.dashT > 0 && e.awT > 0 && (e.wokeT = (e.wokeT || 0) - dt) <= 0) {      // awake dash: afterimages and streaks of his colour peel off behind him
      e.wokeT = 0.045; const c = mainC(e), b = v3.set(e.pos.x, e.pos.y + 2.4, e.pos.z); mfx.spin.ghost(e.f, 0.32, (e.wokeN = (e.wokeN || 0) + 1) % 2 ? c : paleC(e), 0.7);
      for (const w of [-0.9, 0.9]) awk.streak(b.clone().add(tmp.set(e.dashDir.z * w, w * 0.4, -e.dashDir.x * w)), tmp.copy(e.dashDir).negate(), 9, 0.25, 0.3, w > 0 ? c : 0xffffff);
    }
    if (e.dashT > 0 && isStone(e)) stoneTrail(e, dt, e.dashDir); if (e.dashT > 0 && isHook(e)) hookTrail(e, dt, e.dashDir);
    if (e.dashT > 0) { const v = e.dashK * (e.rush ? MOVE.rush : MOVE.dash) * (0.38 + 0.62 * Math.sin(Math.min(1, e.dashT / (e.rush ? MOVE.rushT : MOVE.dashT) * 1.35) * Math.PI / 2));          // fast out of the gate, slides to a stop
    e.vel.x = e.dashDir.x * v; e.vel.z = e.dashDir.z * v; }
  } else {
    let sp = (e.awT > 0 ? AWAKEN.speed : 1) * (block ? MOVE.block : sprint ? MOVE.sprint * tired(e, STAM.run) : MOVE.walk * tired(e, STAM.walk));
    if (sprint && moving && !block && !e.attack && e.grounded) spend(e, STAM.sprint * dt);
    if (e.attack) sp = e.attack.kind === 5 ? 0 : Math.min(sp, MOVE.walk) * (e.attack.kind >= 3 ? 0.25 : 0.5);
    const a = 1 - Math.exp(-dt * (!e.grounded ? MOVE.airAccel : e.attack && e.attack.kind === 5 ? 7 : MOVE.accel));
    e.vel.x += (dir.x * sp - e.vel.x) * a;
    e.vel.z += (dir.z * sp - e.vel.z) * a;
  }
  // after the 3rd hit you can hop straight into an uppercut or slam. It's a small jump, just off the floor
  const combo3 = e.attack ? e.attack.kind === 2 && e.attack.hit && e.attack.t > PUNCH[2].dur * 0.5 : e.combo === 3;
  if (jumpBuf > 0 && e.grounded && (!e.attack || combo3)) { if (e.attack) endAttack(e); say('jump', 0.4); jumpBuf = 0; e.vel.y = combo3 ? MOVE.hop : MOVE.jump; e.grounded = false; e.dashT = 0; }
  if (!e.attack && e.dashT <= 0) {
    const fl = sprint || !fighting() ? null : faceLock(), to = fl !== null ? fl : shiftLock ? camYaw + Math.PI : moving ? Math.atan2(dir.x, dir.z) : null;
    if (to !== null) e.yaw += wrap(to - e.yaw) * (1 - Math.exp(-dt * (shiftLock && fl === null ? 30 : 17)));
  }

  // punch progress + hit check
  const at = e.attack;
  if (at) {
    const P = PUNCH[at.kind];
    if (!(e.hold > 0)) at.t += dt;
    if (!at.trail && at.t > P.dur * P.at * 0.3) { at.trail = true; trail.start(e.f, at.limb, e.f.style.glow, at.kind >= 3 && at.kind < 5 ? 1.7 : 1); }
    if (at.trail && at.t > P.dur * P.at + 0.09) trail.stop();
    if (at.kind === 4) e.vel.y += MOVE.gravity * 0.62 * dt;                  // hang for a moment behind the fist
    if (at.T && !at.hit && !at.T.ko && at.T.pos.distanceTo(e.pos) > 0.5) e.yaw += wrap(Math.atan2(at.T.pos.x - e.pos.x, at.T.pos.z - e.pos.z) - e.yaw) * (1 - Math.exp(-dt * 25));      // keep facing them while it winds up
    if (!at.hit && at.t >= P.dur * P.at) {
      at.hit = true;
      tmp.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
      fx.arc(v3.set(e.pos.x, e.pos.y + H * (at.kind === 4 ? 0.5 : 0.62), e.pos.z).addScaledVector(tmp, 0.6), e.yaw, at.kind === 4 || at.kind === 1, at.limb === 'armL' ? -1 : 1, e.f.style.glow);
      // Garoku's punches: claw marks, a black and red heel, both hands torn down through the air
      if (isG(e)) { const q = v3.set(e.pos.x + tmp.x * 2.6, e.pos.y + 3.2, e.pos.z + tmp.z * 2.6).clone(), n = at.kind; if (n === 2) mfx.spin.wave(q, tmp, 0.6, 4.6, 0.24, 0xff1e2c, { thick: 0.3 }); else awk.claws(q, [1.15, 0.12, 0, 1.45, 1.5, 0.3][n] * (Math.sin(e.yaw - view.yaw) > 0 ? -1 : 1), n === 3 ? 11 : 7, n === 3 ? 0.6 : 0.36, 0.2, n === 3 ? 5 : 3, n === 3 ? 0.95 : 0.8, n % 2 ? 0xffc2bd : 0xff1e2c); if (n === 3) { mfx.spin.wave(q, tmp, 1, 7, 0.3, 0xffffff, { thick: 0.22 }); fx.cracks(v3.set(e.pos.x + tmp.x * 3, e.pos.y, e.pos.z + tmp.z * 3), 0.9); fx.debris(v3, 7, 0.7); } if (n === 4) mfx.spin.wave(q, UPV, 0.8, 6, 0.3, 0xff1e2c, { thick: 0.26 }); }
      // Water Spirit's punches: a crescent of water behind every fist and a burst off the end of it
      if (isWater(e)) waterPunch(e, at.kind); if (at.kind >= 3) map.bash(e.pos, e.yaw, 0.5);
      if (isStone(e)) stonePunch(e, at.kind); if (isHook(e)) hookPunch(e, at.kind);
      if (at.kind === 4) { fx.big.whirl(e.pos, 7, 0.32, isG(e) ? 0xff2a36 : isWater(e) ? 0x1ec8ff : isStone(e) ? 0x6fe03a : isHook(e) ? 0x2ee6c0 : undefined); fx.ring(e.pos, 6, 0.3, paleC(e)); }
    }
    // it can connect for a few frames, not just one, so a step back or a slow frame doesn't make it whiff. Who it's for goes first
    if (at.hit && at.t <= P.dur * P.at + AIM.window + dt) {
      for (const d of at.T ? [at.T, ...dummies.filter(o => o !== at.T)] : [...dummies]) {
        if (d.ko || d.move || d.locked || at.got.includes(d)) continue;
        const main = d === at.T, dx = d.pos.x - e.pos.x, dz = d.pos.z - e.pos.z, dist = Math.hypot(dx, dz); tmp.set(Math.sin(e.yaw), 0, Math.cos(e.yaw));
        if (dist > (main ? AIM.reach : REACH) || (dist > 0.5 && (dx * tmp.x + dz * tmp.z) / dist < (main ? (dist < 4.5 ? -0.5 : 0) : 0.35)) || Math.abs(d.pos.y - e.pos.y) > (main ? 5 : 4)) continue;
        at.got.push(d); if (safe(d)) { if (d.down <= 0) popup('Safe', v3.copy(d.pos).setY(d.pos.y + 5.4), false); continue; }
        if (at.home) { e.vel.x *= 0.08; e.vel.z *= 0.08; }
        hitDummy(d, P, at.kind === 3 || at.kind === 4, main || !at.T); if (e.move) return;
      }
    }
    // once the pose has landed you can walk out of it instead of waiting for it to finish
    if (e.attack && (at.t >= P.dur || (moving && clickBuf <= 0 && at.t > P.dur * (at.kind === 5 ? 0.6 : at.kind >= 3 ? 0.68 : 0.8)))) endAttack(e);
  }

  // fighters are solid: you stop at them instead of sliding past, and stay at arm's length mid-punch
  for (const d of dummies) {
    if (d.ko || d.lie > 0.4 || Math.abs(d.pos.y - e.pos.y) > 4) continue;
    const dx = d.pos.x - e.pos.x, dz = d.pos.z - e.pos.z, g = Math.hypot(dx, dz) || 1, into = (e.vel.x * dx + e.vel.z * dz) / g;
    if (g < (e.attack ? 3.3 : 2.5) && into > 0) {
      e.vel.x -= dx / g * into; e.vel.z -= dz / g * into;
      if (e.attack) { e.vel.x *= 0.4; e.vel.z *= 0.4; }
    }
  }
  // don't stand inside each other
  for (const d of dummies) {
    if (d.ko || d.lie > 0.4 || Math.abs(d.pos.y - e.pos.y) > 4) continue;
    const dx = e.pos.x - d.pos.x, dz = e.pos.z - d.pos.z, g = Math.hypot(dx, dz);
    if (g < 2.3 && g > 0.01) { const k = (2.3 - g) / g * Math.min(1, dt * 18); e.pos.x += dx * k; e.pos.z += dz * k; }
  }
  // kicked-up dust while sprinting
  if (sprint && moving && e.grounded && Math.floor(e.f.phase * 2 - 0.5) !== e.stepN) { e.stepN = Math.floor(e.f.phase * 2 - 0.5); fx.big.puff(e.pos.x, e.pos.y + 0.4, e.pos.z, -dir.x * 4, 1.5, -dir.z * 4, 1.9, 0.5, 0xc9c6cc, 0.4, 0.9); }
  physics(e, dt);
  e.block = block;
}

const bloodDir = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
function spiritOut(p, by) { const q = new THREE.Vector3(p.x, p.y + 3, p.z); if (isG(by)) { ink.scraps(q, 22, 26, 1.1); ink.spears(p, 8, 0.45); brt.spark(q, 8, 0.28, [0x1a0004, 0xe8101e, 0xffffff]); mfx.spin.wave(q, UPV, 1.5, 10, 0.5, 0xff1e2c); return; } if (isGale(by)) { awk.star(q, 8, 0.32, 0xffffff); mfx.spin.wave(q, UPV, 1.5, 10, 0.5, 0x8fe9ff); mfx.spin.wave(q, UPV, 1, 7, 0.45, 0xffffff, { wait: 0.06 }); brt.spark(q, 6, 0.26, [0x0b3550, 0x5fd8ff, 0xffffff]); return; } if (isEmber(by)) { brt.ball(q, 4, 0.6); brt.spark(q, 7, 0.28, [0x5a1000, 0xff7a1c, 0xfff1c8]); mfx.spin.wave(q, UPV, 1.5, 10, 0.5, 0xffc14a); awk.billow(p, 6, 2, 8, 3, 1.1, 3, 3, 0.7); return; } if (isRift(by)) { awk.star(q, 9, 0.32, 0xe2ccff); awk.dome(q, 5, 0.4, 0x9b4dff); brt.spark(q, 7, 0.28, [0x2a0a6a, 0x9b4dff, 0xffffff]); mfx.spin.wave(q, UPV, 1.5, 10, 0.5, 0x2f86ff); mfx.spin.wave(q, UPV, 1, 8, 0.45, 0xff2238, { wait: 0.06 }); return; } if (isWater(by)) { wfx.splat(q, 8, 0.4, 14); wfx.crown(p, 7, 6, 0.7, 17); wfx.drops(q, 40, 28, 0.3); wfx.pool(p, 7, 1.6); mfx.spin.wave(q, UPV, 1.5, 10, 0.5, 0x1ee6ff); say('splash', 1, 0.8, p); return; } if (isStone(by)) { sfxS.ring(p, 4.5, 9, 0.8, 4.4, { lean: 0.5, dur: 1.8 }); sfxS.tree(p, 7.5, { dur: 2.6 }); sfxS.grove(p, 7, 26, { dur: 2.8 }); sfxS.patch(p, 7, 3); sfxS.chips(q, 30, 24, 0.3); sfxS.leaves(q, 30, 18, 0.7); mfx.spin.wave(q, UPV, 1.5, 10, 0.5, 0x6fe03a); say('crack', 1, 0.8, p); say('rustle', 1, 0.9, p); return; } mfx.spirit(q, new THREE.Vector3(p.x, p.y + 15, p.z), 1, 4, 13, moveCtx.camRight({ x: Math.sin(me.yaw), z: Math.cos(me.yaw) })); awk.star(q, 8, 0.32); mfx.spin.wave(q, new THREE.Vector3(0, 1, 0), 1.5, 10, 0.5, 0x9a4dff); }
// You can't swap fighters for this long after you hit someone or get hit
const FIGHT_TAG = 6;
// How long a hit from another player stuns you. Long enough that the next punch of their combo lands before you can move again
const STUN = { light: 0.65, big: 0.8 };
// your hits on the same person, one after another: the counter on the right
const comboEl = (() => { const el = document.createElement('div'); el.className = 'combo'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<b></b><small>HITS</small>'; document.body.appendChild(el); return el; })();
let comboN = 0, comboT = 0, comboOn = null;
function comboHit(d) {
  comboN = comboOn === d && comboT > 0 ? comboN + 1 : 1; comboOn = d; comboT = 1.4;
  if (comboN < 2) return; const b = comboEl.firstChild; b.textContent = comboN; comboEl.classList.add('on'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}
function stepCombo(dt) { if (comboT > 0 && (comboT -= dt) <= 0) { comboN = 0; comboOn = null; comboEl.classList.remove('on'); } }
function damage(d, dmg, big) {
  // another player's health belongs to them: show the hit now, their game has the last word
  const real = Math.min(d.hp, dmg); d.hp = Math.max(d.remote || (d !== me && practicing() && PRACTICE[practice][2] >= 0 && !(me.move && me.move.kind === 'fin')) ? 1 : 0, d.hp - dmg); if (d.remote) d.hpT = 0.9;
  d.f.flash();
  popup(dmg, v3.copy(d.pos).setY(d.pos.y + 5.4), big);
  fx.burst(v3.copy(d.pos).setY(d.pos.y + H * 0.6), big ? 14 : 7, big ? 16 : 11, (w => isG(w) ? (big ? 0xff1e2c : 0xffc2bd) : isGale(w) ? (big ? 0x5fd8ff : 0xe6fbff) : isEmber(w) ? (big ? 0xff7a1c : 0xffc14a) : isRift(w) ? (big ? 0x9b4dff : 0xa8dcff) : big ? PURPLE : PALE)(d === me || d.remote ? d.lastHitBy : me));
  // blood flies away from whoever hit them, and marks show up on the side that got hit
  const by = d === me || d.remote ? d.lastHitBy : me;
  if (by === me && d !== me && !byShade) { comboHit(d); if (shades) shades.last = null; }
  if ((by === me && d !== me && !byShade) || d === me) { me.fightT = FIGHT_TAG; foeNow = d === me ? by : d; }
  if (by === me && d !== me && real > 0 && !byShade) { save.add('dmg', real); charge(me, real * AWAKEN.gain); }
  if (by) {
    const dx = d.pos.x - by.pos.x, dz = d.pos.z - by.pos.z, r = Math.hypot(dx, dz) || 1, a = wrap(Math.atan2(-dx, -dz) - d.yaw);
    blood.spray(v3.copy(d.pos).setY(d.pos.y + H * (d.lie > 0.5 ? 0.2 : 0.7)), bloodDir.set(dx / r, 0, dz / r), d.hp <= 0 ? 1 : big ? 0.7 : 0.15);
    if (set.marks) d.scars.hurt(dmg, Math.abs(a) < 0.8 ? 'f' : Math.abs(a) > 2.35 ? 'b' : a > 0 ? 'l' : 'r', blood.on);
  }
  if (d.hp <= 0 && !d.ko) {
    if (flair && !d.remote) flair.ko(gearOf(by), d.pos);
    if (by === me && d !== me) { if (!practicing() && !byShade) save.add('kos'); } else if (d === me) { save.s.streak = 0; if (by) by.kos = (by.kos || 0) + 1; }
    if (d === me && by && by.remote) online.koed(by);
    d.shown = false; if (ui) ui.drawPeople();
    if (!(by && by.move && by.move.kind === 'fin')) spiritOut(d.pos, by);
    d.ko = d === me ? 4.5 : practicing() ? 2.2 : 6; say('ko', 0.9, 1, d.pos); popup('KO', v3.copy(d.pos).setY(d.pos.y + 6.4), true); }
}
const gearOf = e => e === me ? wearing() : e && e.wear ? e.wear.gear : null;
const facing = d => Math.cos(Math.atan2(-tmp.x, -tmp.z) - (d.vyaw === undefined ? d.yaw : d.vyaw)) > 0.1;
// Blood Lash can be blocked: guard up, facing it, and more than LASH_LOW health left. Any lower and it goes straight through
const LASH_LOW = 20, guards = (d, x, z) => !!d.block && d.hp > LASH_LOW && Math.cos(Math.atan2(x - d.pos.x, z - d.pos.z) - (d.vyaw === undefined ? d.yaw : d.vyaw)) > 0.1;
function guardHit(d, by) {
  const q = new THREE.Vector3(d.pos.x, d.pos.y + H * 0.62, d.pos.z); popup('Blocked', q.clone().setY(d.pos.y + 5.4), false); fx.big.spark(q, 3.4, 0xffffff); say('heavy', 0.6, 1.5, d.pos); say('hit', 0.6, 0.7, d.pos);
  if (d === me && !me.move && !me.locked) { const x = me.pos.x - by.pos.x, z = me.pos.z - by.pos.z, l = Math.hypot(x, z) || 1; me.vel.x += x / l * 16; me.vel.z += z / l * 16; me.stanceT = 1.4; shake = Math.max(shake, 0.25); }
}
const softCd = m => { const M = kitOf(me, m.set)[m.slot]; if (M) me.cds[m.set][m.slot] = Math.min(me.cds[m.set][m.slot], moveCd(M.miss * 2)); };
// would this move knock them out? Then it turns into finisher v instead
const lastHit = (v, d, dmg) => d.hp <= Math.min(dmg, FIN_DMG) && mayFinish(v), moveCd = s => practicing() ? Math.min(s, 1) : s;
// finisher practice: the dummies always have one hit left. Pick a finisher and only that hit ends it, so you can do the whole combo first
const PRACTICE = [['Any finisher', 'Hit a dummy with any punch or move', -1], ['M1', 'Land your first punch', 0], ['M2', 'Punch twice', 1], ['M3', 'Punch three times', 2], ['M4', 'Punch four times, stay on the ground', 3], ['Uppercut', 'Punch three times, then hold Space, look up and click', 4], ['Slam down', 'Punch three times, then hold Space, look down and click', 6], ['Dash hit', 'Back up, then press Q to dash into a dummy', 5], ['Fang Flurry', 'Get close and press 1', 7], ['Ghost Kick', 'Look at a dummy, press 2 and run into it', 8], ['Dragon Sling', 'Look at a dummy and press 3', 9], ['Sky Drop', 'Get close and press 4', 10], ['Dragon Sling on two', 'Press 3 and land on both dummies', 11]], ONE_HIT = 3;
// the same list for Monster Garoku's moves
const PRACTICE_G = { 7: ['Skull Dive', 'Get close and press 1'], 8: ['Grave Toss', 'Get close and press 2'], 9: ['Heel Drop', 'Get close and press 3'], 10: ['Blood Lash', 'Look at a dummy and press 4'], 11: ['Wall finisher', 'Punch a dummy with a tree behind it'] };
// and Gale Fist's
const PRACTICE_F = { 7: ['Hundred Fists', 'Get close and press 1'], 8: ['Plain Punch', 'Get close and press 2'], 9: ['Gust Shove', 'Get close and press 3'], 10: ['Rising Hook', 'Get close and press 4'] };
// and Ember Core's
const PRACTICE_E = { 7: ['Ember Rush', 'Get close and press 1'], 8: ['Flare Pillar', 'Look at a dummy and press 2'], 9: ['Jet Heel', 'Look at a dummy and press 3'], 10: ['Ember Cannon', 'Look at a dummy and press 4'] };
// and Riftbound's
const PRACTICE_R = { 7: ['Undertow', 'Look at a dummy and press 1'], 8: ['Rebound', 'Look at a dummy and press 2'], 9: ['Blink', 'Look at a dummy and press 3'], 10: ['Erasure', 'Look at a dummy and press 4'] };
const PRACTICE_W = { 7: ['Riptide', 'Look at a dummy and press 1'], 8: ['Cascade', 'Look at a dummy and press 2'], 9: ['Bubble Prison', 'Look at a dummy and press 3'], 10: ['Deep Rise', 'Look at a dummy and press 4'] };
const PRACTICE_H = { 7: ['Cast Off', 'Look at a dummy and press 1'], 8: ['Reel Spin', 'Stand next to a dummy and press 2'], 9: ['Anchor Drop', 'Look at a dummy and press 3'], 10: ['Big Catch', 'Look at a dummy and press 4'] };
const PRACTICE_S = { 7: ['Fault Line', 'Look at a dummy and press 1'], 8: ['Vine Lash', 'Look at a dummy and press 2'], 9: ['Boulder Toss', 'Look at a dummy and press 3'], 10: ['Stone Jaws', 'Look at a dummy and press 4'] };
const prac = n => isHook(me) && PRACTICE_H[PRACTICE[n][2]] || isStone(me) && PRACTICE_S[PRACTICE[n][2]] || isWater(me) && PRACTICE_W[PRACTICE[n][2]] || isG(me) && PRACTICE_G[PRACTICE[n][2]] || isGale(me) && PRACTICE_F[PRACTICE[n][2]] || isEmber(me) && PRACTICE_E[PRACTICE[n][2]] || isRift(me) && PRACTICE_R[PRACTICE[n][2]] || PRACTICE[n];
let practice = -1, pracEl = null;
const practicing = () => practice >= 0 && !online.on, wallPractice = () => practicing() && isG(me) && PRACTICE[practice][2] === 11, mayFinish = v => !practicing() || PRACTICE[practice][2] < 0 || PRACTICE[practice][2] === v || (wallPractice() && v < 6);
function setPractice(n) {
  practice = n; resetDummies(); if (wallPractice()) { const W = map.near(me.pos, 600, true); if (W && Math.hypot(W.x - me.pos.x, W.z - me.pos.z) > 30) { const a = Math.atan2(me.pos.x - W.x, me.pos.z - W.z); me.pos.set(W.x + Math.sin(a) * 17, 0, W.z + Math.cos(a) * 17); map.collide(me.pos); me.pos.y = map.groundY(me.pos.x, me.pos.z); } } if (n >= 0) me.cds[0].fill(0); if (n >= 0) for (const d of dummies) beside(d);
}
function nextPractice() { if (online.on) { tool('practice'); return; } if (me.move || me.ko || clash) return; setPractice(practice + 1 < PRACTICE.length ? practice + 1 : -1); if (ui && ui.open === 'settings') ui.redraw(); }
// dummies get back up close to you instead of back in the middle
function beside(d) {
  const W = wallPractice() && map.near(me.pos, 60, true); if (W) { const k = dummies.indexOf(d), a = Math.atan2(me.pos.x - W.x, me.pos.z - W.z) + (k ? 1.3 : 0); d.pos.set(W.x + Math.sin(a) * (W.r + 5), 0, W.z + Math.cos(a) * (W.r + 5)); map.collide(d.pos); d.pos.y = map.groundY(d.pos.x, d.pos.z); d.yaw = a; if (!k) camYaw = a; return; }
  const s = dummies.indexOf(d) ? 1 : -1, w = camYaw + Math.PI + s * 0.32; d.pos.set(me.pos.x + Math.sin(w) * 13, 0, me.pos.z + Math.cos(w) * 13); map.collide(d.pos); d.pos.y = map.groundY(d.pos.x, d.pos.z); d.yaw = Math.atan2(me.pos.x - d.pos.x, me.pos.z - d.pos.z); }
function practiceLabel() {
  if (!pracEl) { pracEl = document.createElement('div'); pracEl.id = 'prac'; pracEl.setAttribute('role', 'status'); document.body.append(pracEl); }
  const t = practicing() ? practice : -1; if (pracEl.n === t) return; pracEl.n = t; pracEl.hidden = t < 0; if (t < 0) return;
  const b = document.createElement('b'), p = document.createElement('span'), k = document.createElement('kbd'); b.textContent = 'Finisher practice: ' + prac(t)[0]; p.textContent = prac(t)[1] + '. '; k.textContent = 'P'; p.append(k, t + 1 < PRACTICE.length ? ' next one' : ' turn off'); pracEl.replaceChildren(b, p);
}
// where his fist went there's water: M1 and M2 cross each other, M3 comes up from under, M4 is a whole wave of it
function waterPunch(e, n) {
  const D = new THREE.Vector3(Math.sin(e.yaw), 0, Math.cos(e.yaw)), q = new THREE.Vector3(e.pos.x + D.x * 2.4, e.pos.y + 3, e.pos.z + D.z * 2.4), [tilt, turn, r, life] = [[0.15, 0.35, 4.6, 0.28], [0.15, 2.8, 4.6, 0.28], [1.35, 1.5, 5, 0.3], [0.1, 0.1, 6.2, 0.36], [1.5, -1.5, 5.4, 0.36], [0, 0, 4.4, 0.28]][n] || [0, 0, 4, 0.26];
  e.f.waterHot = n >= 3 ? 1 : 0.6; wfx.cut(q, r, life, tilt, e.yaw, turn, D.clone().multiplyScalar(n === 3 ? 26 : 12)); wfx.drops(q, n >= 3 ? 24 : 9, n >= 3 ? 30 : 20, n >= 3 ? 0.22 : 0.15, { dir: n === 4 ? UPV : D, wide: 0.6 }); say('splash', n >= 3 ? 0.7 : 0.3, n >= 3 ? 1 : 1.35 + 0.1 * n, e.pos);
  const p = new THREE.Vector3(e.pos.x + D.x * 3, map.groundY(e.pos.x + D.x * 3, e.pos.z + D.z * 3), e.pos.z + D.z * 3);
  if (n < 3) wfx.splat(q.clone().addScaledVector(D, 1.4), 2.6 + 0.5 * n, 0.2, 9);
  if (n === 2) mfx.spin.wave(q, D, 0.6, 4.4, 0.24, 0x1ee6ff, { thick: 0.22 }); if (n === 3) { wfx.cut(q, 5, 0.34, 1.2, e.yaw, 0.6, D.clone().multiplyScalar(20)); wfx.splat(q, 5.5, 0.26, 12); wfx.crown(p, 5, 4.2, 0.55, 15); wfx.pool(p, 4.5, 1); mfx.spin.wave(q, D, 1, 8, 0.3, 0xd6fbff, { thick: 0.18 }); } if (n === 4) { wfx.geyser(p, 1.5, 13, 0.6); wfx.crown(p, 4.6, 4, 0.5, 13); } if (n === 5) { mfx.spin.wave(q, D, 0.6, 6, 0.28, 0x1ee6ff, { thick: 0.2 }); wfx.splat(q, 4, 0.22, 10); }
}
// Rusty Hook's punches: the hook and his other fist throw sea spray and rust. M3 sends a splash along the floor, the
// uppercut brings a spout of water up under them
function hookPunch(e, n) {
  if (!wfx) return; const D = new THREE.Vector3(Math.sin(e.yaw), 0, Math.cos(e.yaw)), q = new THREE.Vector3(e.pos.x + D.x * 2.4, e.pos.y + 3, e.pos.z + D.z * 2.4), [tilt, turn, r, life] = [[0.15, 0.35, 4.2, 0.26], [0.15, 2.8, 4.2, 0.26], [1.35, 1.5, 5, 0.3], [0.1, 0.1, 6, 0.34], [1.5, -1.5, 5.2, 0.34], [0, 0, 4.4, 0.28]][n] || [0, 0, 4, 0.26];
  e.f.hookHot = n >= 3 ? 1 : 0.6; wfx.cut(q, r, life, tilt, e.yaw, turn, D.clone().multiplyScalar(n === 3 ? 22 : 10)); brt.spark(q.clone().addScaledVector(D, 1.2), n >= 3 ? 1.8 : 1.1, 0.12, [0x3a1406, 0xc2602e, 0xffe2cc]); wfx.drops(q, n >= 3 ? 14 : 5, n >= 3 ? 20 : 13, 0.15, { dir: n === 4 ? UPV : D, wide: 0.7 }); say('clank', n >= 3 ? 0.5 : 0.28, 1.15 + 0.05 * n, e.pos);
  const p = new THREE.Vector3(e.pos.x + D.x * 3.4, 0, e.pos.z + D.z * 3.4); p.y = map.groundY(p.x, p.z);
  if (n === 2) mfx.spin.wave(q, D, 0.6, 4.2, 0.24, 0x2ee6c0, { thick: 0.22 }); if (n === 3) { wfx.crown(p, 3.4, 2.6, 0.5, 13); wfx.pool(p, 3.4, 1); mfx.spin.wave(q, D, 1, 7.5, 0.3, 0xd8fff4, { thick: 0.18 }); say('splash', 0.5, 1.3, e.pos); }
  if (n === 4) wfx.geyser(p, 1.2, 7, 0.5); if (n === 5) { mfx.spin.wave(q, D, 0.6, 5.6, 0.26, 0x2ee6c0, { thick: 0.2 }); wfx.splat(q, 3, 0.22, 10); }
}
// Rusty Hook's dash: a wake of sea water behind him, spray, and a teal ghost
function hookDash(e, rush, D0) {
  if (!wfx) return; const D = dashWay(e, D0), back = new THREE.Vector3(-D.x, 0, -D.z), p = e.pos.clone(), q = new THREE.Vector3(p.x, p.y + 1.2, p.z);
  e.f.hookHot = 1; e.hkT = 0; wfx.pool(p, rush ? 3.4 : 2.6, 0.8); wfx.splat(q, rush ? 3.6 : 2.6, 0.24, 10); wfx.drops(q, rush ? 16 : 9, 15, 0.18, { dir: back, wide: 0.8 }); mfx.shock(p, rush ? 7 : 5, 0.3, 0x2ee6c0); mfx.spin.ghost(e.f, 0.4, 0x2ee6c0, 0.85); mfx.spin.wave(new THREE.Vector3(p.x, p.y + 2.4, p.z), D, 0.7, rush ? 6 : 4.5, 0.26, 0xd8fff4, { thick: 0.2 }); say('splash', 0.35, 1.4, e.pos);
}
function hookTrail(e, dt, D0) {
  if (!wfx || (e.hkT = (e.hkT || 0) - dt) > 0) return; const low = wfx.low; e.hkT = low ? 0.09 : 0.05; const D = dashWay(e, D0), p = e.pos, b = new THREE.Vector3(p.x - D.x * 0.8, p.y + 0.4, p.z - D.z * 0.8);
  wfx.drops(b, low ? 1 : 3, 6, 0.14, { dir: UPV, wide: 0.6 }); if (!low) awk.streak(new THREE.Vector3(p.x, p.y + 2.4, p.z), new THREE.Vector3(-D.x, 0, -D.z), 6, 0.2, 0.22, 0x2ee6c0);
}
// Wildstone's punches: stone chipping off every fist. M3 brings a spike up under them, M4 breaks the floor in front of him
function stonePunch(e, n) {
  const D = new THREE.Vector3(Math.sin(e.yaw), 0, Math.cos(e.yaw)), q = new THREE.Vector3(e.pos.x + D.x * 2.4, e.pos.y + 3, e.pos.z + D.z * 2.4), [tilt, turn, r, life] = [[0.15, 0.35, 4.2, 0.26], [0.15, 2.8, 4.2, 0.26], [1.35, 1.5, 4.6, 0.28], [0.1, 0.1, 5.8, 0.34], [1.5, -1.5, 5, 0.34], [0, 0, 4.2, 0.26]][n] || [0, 0, 4, 0.26];
  e.f.stoneHot = n >= 3 ? 1 : 0.6; sfxS.cut(q, r, life, tilt, e.yaw, turn, D.clone().multiplyScalar(n === 3 ? 22 : 10)); sfxS.chips(q, n >= 3 ? 14 : 5, n >= 3 ? 22 : 15, n >= 3 ? 0.24 : 0.16, { dir: n === 4 ? UPV : D, wide: 0.7 }); say('crack', n >= 3 ? 0.6 : 0.28, n >= 3 ? 1 : 1.3 + 0.08 * n, e.pos);
  const p = new THREE.Vector3(e.pos.x + D.x * 3.4, 0, e.pos.z + D.z * 3.4);
  if (n < 3) sfxS.hit(q.clone().addScaledVector(D, 1.4), 2.2 + 0.4 * n, 0.18, 8);
  if (n === 1) sfxS.leaves(q, 4, 8, 0.45, { dir: D }); if (n === 2) { mfx.spin.wave(q, D, 0.6, 4.2, 0.24, 0x6fe03a, { thick: 0.22 }); sfxS.spike(p, 0.55, 2.2, { lean: 0.4, dir: e.yaw, dur: 0.5, up: 0.08 }); }
  if (n === 3) { sfxS.hit(q, 5, 0.26, 12); for (let i = 0; i < 4; i++) sfxS.spike(new THREE.Vector3(e.pos.x + D.x * (2.6 + 1.6 * i), 0, e.pos.z + D.z * (2.6 + 1.6 * i)), 0.5 + 0.12 * i, 1.6 + 0.6 * i, { lean: 0.5, dir: e.yaw, dur: 0.55, wait: i * 0.035, up: 0.08 }); sfxS.patch(p, 3.6, 1); mfx.spin.wave(q, D, 1, 7.5, 0.3, 0xe6ffc8, { thick: 0.18 }); say('slam', 0.5, 1.3, e.pos); }
  if (n === 4) { sfxS.spike(p, 1, 5.5, { lean: 0.1, dur: 0.6, up: 0.08 }); sfxS.chips(new THREE.Vector3(p.x, map.groundY(p.x, p.z) + 1, p.z), 10, 16, 0.24, { dir: UPV }); }
  if (n === 5) { mfx.spin.wave(q, D, 0.6, 5.6, 0.26, 0x6fe03a, { thick: 0.2 }); sfxS.hit(q, 3.4, 0.22, 10); }
}
// v = what it was: 0 to 3 = punches, 4 = uppercut, 5 = dash, 6 = slam down, 7 to 10 = moves 1 to 4, 11 = move 3 on more than one person (more = the others)
function startFinish(d, v, more) {
  trail.stop(); me.attack = null; me.combo = 0; me.cd = COMBO_CD; me.dashT = 0; me.rush = false; me.again = null; d.str = d.strT = 0; d.hurtT = 0; d.lastHitBy = me;
  if (more) for (const o of more) { o.str = o.strT = 0; o.hurtT = 0; o.lastHitBy = me; }
  // Gale Fist has one of his own, whatever led up to it
  if (isGale(me)) { v = 40 + Math.min(v, 12); more = null; }
  // so does Ember Core
  if (isEmber(me)) { v = 60 + Math.min(v, 12); more = null; }
  // and Riftbound
  if (isRift(me)) { v = 80 + Math.min(v, 12); more = null; }
  // and Water Spirit
  if (isWater(me)) { v = 100 + Math.min(v, 12); more = null; }
  // and Wildstone
  if (isHook(me)) { v = 140 + Math.min(v, 12); more = null; }
  if (isStone(me)) { v = 120 + Math.min(v, 12); more = null; }
  // Monster Garoku has his own. Something to nail them to close by? Then a punch turns into that one
  if (isG(me)) { if (v < 6 && (!practicing() || PRACTICE[practice][2] < 0 || PRACTICE[practice][2] === 11) && map.near(d.pos, 14)) v = 11; v += 20; more = null; }
  if (v !== 9 && v !== 11) me.pos.y = map.groundY(me.pos.x, me.pos.z); me.spinX = 0; me.move = startMove('fin', me, d, me.awT > 0, camYaw, more ? { v, more } : { v }); lockOn(d);
}
// own = this punch was meant for them. Someone caught next to them doesn't take the lock
function hitDummy(d, P, finisher, own = true) {
  if (lying(d)) { d.brace = undefined; d.tumble = 0; d.down = 0; d.lie = 0; d.spinX = 0; d.vel.y = 14; d.grounded = false; d.pos.y += 0.1; if (d.f.rag) d.f.rag.stop(); }      // picked up off the floor by the hit
  if (own) { lockOn(d); landedOn(d); } d.lastHitBy = me; save.add('hits'); if (P === PUNCH[4]) save.add('uppercuts'); if (P === PUNCH[5]) save.add('dashHits');
  const dmg = Math.round(P.dmg * (me.awT > 0 ? AWAKEN.punch : 1)), inString = d.strT > 0 ? d.str : 0;
  const which = me.attack ? me.attack.kind : PUNCH.indexOf(P);
  if (dmg >= d.hp && dmg <= FIN_DMG && mayFinish(which) && !(d.remote && d.block && !finisher && facing(d))) { startFinish(d, which); return; }
  if (!finisher && (inString >= STRING.max || (P === PUNCH[5] && inString > 0))) { P = KNOCK; finisher = true; if (me.attack) me.attack.ender = true; }
  d.str = finisher ? 0 : inString + 1; d.strT = finisher ? 0 : STRING.reset;
  if (finisher) say('heavy', 1, P === PUNCH[4] ? 1.12 : 1, d.pos); else say('hit', 0.8, P === PUNCH[2] ? 0.88 : P === PUNCH[5] ? 0.8 : 1, d.pos);
  d.hurtMax = d.hurtT = finisher ? 0.7 : 0.35;
  d.vel.addScaledVector(tmp, P.push);
  if (P.lift) { d.vel.y = P.lift; d.grounded = false; d.pos.y += 0.1; }
  if (P.fling) { d.down = P.fling; d.tumble = 1; d.brace = undefined; d.lastHitBy = me; fx.ring(d.pos, 9, 0.35, PALE); fx.cracks(d.pos, 0.6); fx.debris(d.pos, 8, 0.7); }
  fx.big.spark(v3.copy(d.pos).setY(d.pos.y + H * 0.62).addScaledVector(tmp, -0.9), finisher ? 6 : 3.2);
  d.yaw = Math.atan2(-tmp.x, -tmp.z);
  if (d.remote) { if (!(d.block && !finisher && d.f && Math.cos(d.yaw - d.vyaw) > 0.1)) (me.landed || (me.landed = new Map())).set(d, online.net ? online.net.now() : Date.now()); online.hit(d, { d: dmg, x: +tmp.x.toFixed(2), z: +tmp.z.toFixed(2), p: P.push, l: P.lift || 0, w: P.fling || 0, b: finisher ? 1 : 0 }); }
  if (d.remote && d.block && !finisher && d.f && Math.cos(d.yaw - d.vyaw) > 0.1) { popup('Blocked', v3.copy(d.pos).setY(d.pos.y + 5.4), false); d.hurtT = 0; return; }
  damage(d, dmg, finisher);
  // light hits hold just the two fighters for a moment; only finishers stop the whole game
  if (finisher) hitstop = 0.09; else { me.hold = d.hold = 0.055; kick = 0.16; }
  if (finisher) { shake = 0.5; map.rattle(d.pos, 26); }
}
const moveCtx = {
  get rfx() { return rfx; }, get wfx() { return wfx; }, get spirit() { return spirit; }, get sfs() { return sfxS; }, get giant() { return giant; }, get hfx() { return hfx; }, become: () => become(),
  // Wildstone's sky: green and stormy, like the inside of a forest. Call it every frame
  forest: v => { const n = performance.now(); if (n - forAt > 12 || v >= forT) forT = v; forAt = n; },
  // Water Spirit's storm: the same dark sky, but the colour of the sea. Call it every frame
  sea: v => { const n = performance.now(); if (n - seaAt > 12 || v >= seaT) seaT = v; seaAt = n; },
  // Riftbound's sky. Call it every frame: it goes back by itself. v = how much of it, pull = how hard it winds up
  sky: (v, pull = 0) => { const n = performance.now(); if (n - skyAt > 12 || v >= skyT) { skyT = v; skyP = pull; } skyAt = n; },
  get fx() { return fx; }, get mfx() { return mfx; }, get awk() { return awk; }, get ink() { return ink; }, get gfx() { return gfx; }, giver: T => giverFor(T), galaxy: () => goGalaxy(me), near: (p, r) => map.near(p, r), nudge: (W, r) => { if (W) map.rattle(W, r); }, smash: (W, e) => { if (W) map.smash(W.cliff ? 'cliff' : W, e, 60); }, collide: p => map.collide(p), hud: on => document.body.classList.toggle('shot', !on), get H() { return H; }, get others() { return foes(); }, watching: true, say: (n, v, r, p) => say(n, v, r, p),
  // aiming with the camera: mouse, or A and D. Starts out facing the way the move does
  aim: (m, dt) => { if (!m.aimed) { m.aimed = true; camYaw = m.yaw + Math.PI; } camYaw += ((keys.has('a') || keys.has('arrowleft') ? 1 : 0) - (keys.has('d') || keys.has('arrowright') ? 1 : 0)) * 1.9 * dt; return camYaw + Math.PI; },
  // something huge going through here: whatever stands in the way goes down
  sweep: (pts, r, yaw) => { map.crush(pts, r); for (const p of pts) map.bash(p, yaw, 0.6); },
  steer: () => wish, last: (v, d, dmg) => lastHit(v, d, dmg), find: (r, floor) => findTarget(me, foes(), r, lock && lock.d, floor), camRight: f => f.x * Math.cos(view.yaw) - f.z * Math.sin(view.yaw) > 0,
  // redraw your own picture. Nothing flashes for people who asked for less motion
  grade: (...q) => { if (!calm || q[0] < 3 || q[0] === 13) brt.grade(...q); }, back: (...q) => { if (!calm || q[0] === 1 || q[0] > 3) brt.back(...q); }, get brt() { return brt; },
  awake: () => { me.awT = AWAKEN.time; me.f.wild = true; me.chain = null; if (++me.wakes === 3 && me.f.who === 'dragon') ui.toast('Dragon Extract unlocked', 'Press 5 while you are awakened'); me.cds[1].fill(0); me.hp = Math.min(100, me.hp + 25); save.add('awakens'); mfx.flames(me.f.spin, me.f); document.body.classList.add('awake'); },
  hit: (d, dmg, big, by) => { if (d === me && me.ko > 0) return; if (by) d.lastHitBy = by; if (by === me && !clash) { landedOn(d); save.add('hits'); if (big && me.move && (me.move.kind === 'slam' || me.move.v === 6 || me.move.v === 26)) save.add('slams'); } damage(d, dmg, big); },
  shake: v => { shake = Math.max(shake, v); }, guarded: (d, by) => guardHit(d, by),
  hitstop: v => { hitstop = Math.max(hitstop, v); },
  flash: v => { flashV = Math.max(flashV, v); },
  slowmo: (dur, scale) => { tsT = dur; tsScale = scale; },
  // normal attacks never take the camera off you: it keeps your angle and just follows (and backs up a little). Only finishers and awakened moves get film shots
  cine: v => { const m = me.move, own = v && m && !m.aw && OWN_CAM.has(m.kind); cine = own ? null : v; soft = own ? { look: m.kind === 'ghost' ? null : v.look, dist: v.dist } : null; },
  trail: (e, limb, w, c) => trail.start(e.f, limb, c || e.f.style.glow, w), trail2: (e, limb, w, c) => trail2.start(e.f, limb, c || e.f.style.glow, w), trailEnd: () => { trail.stop(); trail2.stop(); },
  ground: (x, z) => map.groundY(x, z),
  slam: (p, r, power, whole) => map.slam(p, r, power, whole),
  get clashFx() { return clashFx; }, get low() { return low; },
  dim: v => { dimT = v; },
  // the painted dragon panel behind a finishing blow
  art: (look, dur, who, at, f) => { if (!calm) card.play(look, dur, who, at, moveCtx.camRight(f)); },
  paint: (u, a) => { if (!calm) brush.show(u, a); }, unpaint: () => brush.hide(),
  // one hard black-and-white frame at the moment of impact
  impact: () => { if (!calm) impactT = 0.07; },
};
// ---------- other players ----------
// the same moves, seen from outside: their camera, slow motion and screen flashes stay on their own screen
// (and in endShot: a Dragon Extract that never reached them isn't used up)
const FILMED = new Set(['sun', 'storm', 'jabs', 'maw', 'fin', 'claws', 'breath', 'extract', 'mark', 'barrage', 'eater', 'bang', 'const', 'hole']);
function ctxFor(r) {
  let m = null; const mine = () => !!m && holding(m).includes(me), film = () => mine() && FILMED.has(m.kind), near = p => { const d = Math.hypot((p || r.pos).x - me.pos.x, (p || r.pos).z - me.pos.z); return Math.max(0, 1 - d / 75); };
  const own = {
    begin: x => { m = x; }, say: (n, v, rate, p) => say(n, v, rate, p || r.pos), find: (n, floor) => findTarget(r, online.around(r), n, null, floor), camRight: () => true, steer: null, aim: null,
    awake: () => { r.awT = 1; flames(r, true); }, giver: () => null, galaxy: () => { r.f.gal = true; }, shake: v => { shake = Math.max(shake, v * (mine() ? 1 : near() * 0.8)); }, hitstop: v => { if (mine()) hitstop = Math.max(hitstop, v); }, slowmo: (d, k) => { if (mine()) { tsT = d; tsScale = k; } },
    flash: v => { flashV = Math.max(flashV, v * (mine() ? 0.8 : near() * 0.4)); }, impact: () => { if (mine() && !calm) impactT = 0.07; }, art: (...q) => { if (mine()) moveCtx.art(...q); }, paint: (...q) => { if (film()) moveCtx.paint(...q); }, unpaint: () => { if (film()) moveCtx.unpaint(); }, dim: () => {}, cine: v => { if (film()) cine = v; }, hud: on => { if (film()) document.body.classList.toggle('shot', !on); },
    become: () => { setFighter(r.f, 'rift', undefined); r.hp = 100; },
    // one of Riftbound's impact frames close to you shows on your screen too, if nothing else is using it
    grade: (...q) => { if (film()) moveCtx.grade(...q); else if (q[0] === 17 || q[0] === 18 || q[0] === 20) { const g = brt.grading; if (!q[1]) { if (g.mode === q[0] && !(orb && orb.filming)) moveCtx.grade(...q); } else if (!me.move && !(orb && orb.filming) && near() > 0.35 && (g.mode === q[0] || !g.mode)) moveCtx.grade(...q); } }, back: (...q) => { if (film()) moveCtx.back(...q); }, trail: (e, limb, w, c) => trailR.start(e.f, limb, c || e.f.style.glow, w), trail2: (e, limb, w, c) => trailR2.start(e.f, limb, c || e.f.style.glow, w), trailEnd: () => { trailR.stop(); trailR2.stop(); },
  };
  const c = Object.create(moveCtx, Object.getOwnPropertyDescriptors(own));
  Object.defineProperty(c, 'others', { get: () => online.around(r) }); Object.defineProperty(c, 'watching', { get: film }); return c;
}
const flames = (r, on) => { r.f.wild = on; if (!on) r.f.gal = false; if (on) { mfx.wild.add(r.f); say('charge', 0.7, 0.8, r.pos); } else mfx.wild.delete(r.f); };
// somebody's punch landed on you
// from = where it came from, when it wasn't their own fist: their shadow. Those sting, but they don't stop what you're doing
function hurtMe(by, h, from = null) {
  const n = (v, a, b) => Math.min(b, Math.max(a, +v || 0)), big = !!h.b, src = from || by.pos, gap = Math.hypot(me.pos.x - src.x, me.pos.z - src.z);
  if (me.ko > 0 || (me.down > 0 && !lying(me)) || me.guard > 0 || me.locked || me.move || gap > 17) return;
  if (lying(me)) { me.brace = undefined; me.tumble = 0; me.down = 0; me.lie = 0; me.spinX = 0; me.vel.y = 14; me.grounded = false; me.pos.y += 0.1; if (me.f.rag) me.f.rag.stop(); }
  let x = n(h.x, -1, 1), z = n(h.z, -1, 1); const l = Math.hypot(x, z) || 1; x /= l; z /= l; let dmg = Math.round(n(h.d, 0, 13));
  // both swung at once: the punch that landed first wins on both screens, and the other one never happened.
  // (If yours landed first, they were already stunned when they swung.) Same moment exactly: the lower id wins, like grabs do
  const mine = me.landed && me.landed.get(by), at = +h.at || 0, id = online && online.net ? online.net.id : '';
  if (!from && mine && at && at - mine >= 0 && at - mine <= STUN.light * 1000 && (at > mine || String(id) < String(by.id))) { fx.big.spark(v3.copy(me.pos).setY(me.pos.y + H * 0.62), 2, 0xffffff); return; }
  if (me.emote) stopEmote(me); me.lastHitBy = by; me.stanceT = 1.4;
  if (me.block && !big && Math.cos(Math.atan2(-x, -z) - me.yaw) > 0.1) { me.vel.x += x * 4; me.vel.z += z * 4; say('hit', 0.45, 0.7); popup('Blocked', v3.copy(me.pos).setY(me.pos.y + 5.4), false); fx.big.spark(v3.copy(me.pos).setY(me.pos.y + H * 0.62), 2.4, 0xffffff); return; }
  if (!from) { if (me.attack) { trail.stop(); me.attack = null; } me.combo = 0; me.dashT = 0; me.hold = big ? 0 : 0.055; }
  const p = n(h.p, 0, 40), up = n(h.l, 0, 50), w = n(h.w, 0, 2); me.vel.x += x * p; me.vel.z += z * p; me.hurtMax = me.hurtT = big ? 0.7 : from ? 0.2 : 0.35; if (!from) me.stun = big ? STUN.big : STUN.light;
  if (up) { me.vel.y = up; me.grounded = false; me.pos.y += 0.1; } if (w) { me.down = w; me.tumble = 1; me.brace = undefined; fx.ring(me.pos, 9, 0.35, PALE); fx.debris(me.pos, 8, 0.7); }
  say(big ? 'heavy' : 'hit', big ? 1 : 0.8); fx.big.spark(v3.copy(me.pos).setY(me.pos.y + H * 0.62), big ? 6 : 3.2); damage(me, dmg, big); shake = Math.max(shake, big ? 0.5 : 0.14);
}
// Wildstone's dash: the ground cracks green where he pushes off, rock chips and leaves blow out behind him, a ring of
// green light goes out from his feet, and a charge kicks a spike up out of the floor behind him
const dashWay = (e, D) => D || new THREE.Vector3(Math.sin(e.yaw), 0, Math.cos(e.yaw));
function stoneDash(e, rush, D0) {
  if (!sfxS) return; const D = dashWay(e, D0), back = new THREE.Vector3(-D.x, 0, -D.z), p = e.pos.clone(), q = new THREE.Vector3(p.x, p.y + 1.2, p.z), low = sfxS.low;
  e.f.stoneHot = 1; e.stT = 0; e.stN = 0; sfxS.patch(p, rush ? 3.2 : 2.4, 0.9); sfxS.chips(q, low ? 6 : rush ? 16 : 10, 16, 0.2, { dir: back, wide: 0.8 }); sfxS.leaves(q, low ? 3 : rush ? 10 : 6, 10, 0.5, { dir: back, wide: 0.9 });
  mfx.shock(p, rush ? 7 : 5, 0.3, 0x6fe03a); mfx.spin.ghost(e.f, 0.4, 0x6fe03a, 0.85); fx.burst(new THREE.Vector3(p.x, p.y + 2.4, p.z), low ? 5 : 9, 14, 0x8ff05a, 3); mfx.spin.wave(new THREE.Vector3(p.x, p.y + 2.4, p.z), D, 0.7, rush ? 6 : 4.5, 0.26, 0xe6ffc8, { thick: 0.2 }); say('crack', 0.35, 1.4, e.pos);
  if (rush) sfxS.spike(new THREE.Vector3(p.x + back.x * 1.4, 0, p.z + back.z * 1.4), 0.6, 2.4, { lean: 0.6, dir: Math.atan2(back.x, back.z), dur: 0.5, up: 0.06 });
}
// ...and while he runs: green streaks off his sides, chips and leaves kicked up behind him, and on a charge a line of
// small spikes popping up in his footsteps
function stoneTrail(e, dt, D0) {
  if (!sfxS || (e.stT = (e.stT || 0) - dt) > 0) return; const low = sfxS.low; e.stT = low ? 0.09 : 0.05; const D = dashWay(e, D0), p = e.pos, b = new THREE.Vector3(p.x - D.x * 0.8, p.y + 0.5, p.z - D.z * 0.8), n = (e.stN = (e.stN || 0) + 1);
  sfxS.chips(b, low ? 1 : 3, 6, 0.15, { dir: UPV, wide: 0.6 }); if (n % 2) sfxS.leaves(new THREE.Vector3(b.x, p.y + 2, b.z), 1, 4, 0.45, { dir: UPV });
  if (!low || n % 2) { const c = new THREE.Vector3(p.x, p.y + 2.4, p.z), w = n % 2 ? 0.9 : -0.9; awk.streak(c.add(new THREE.Vector3(D.z * w, 0.3 * w, -D.x * w)), new THREE.Vector3(-D.x, 0, -D.z), 7, 0.22, 0.25, n % 4 < 2 ? 0x6fe03a : 0xe6ffc8); }
  if (n % (low ? 4 : 2) === 0) mfx.spin.ghost(e.f, 0.26, n % 4 ? 0xe6ffc8 : 0x6fe03a, 0.55);
  if (e.rush && n % 3 === 0) sfxS.spike(new THREE.Vector3(b.x, 0, b.z), 0.4, 1.4, { lean: 0.5, dir: Math.atan2(-D.x, -D.z), dur: 0.4, up: 0.06 });
}
function swingR(r, kind) { const limb = r.f.style.limb[kind]; r.attack = { kind, t: 0, hit: true, limb }; r.wp = false; say(kind >= 3 ? 'swingBig' : 'swing', kind >= 3 ? 0.6 : 0.42, 1, r.pos); if (limb !== 'legR') fx.glow(limb === 'armL' ? r.f.hand.L : r.f.hand.R, 0.22, 1.4); }
function attackR(r, dt) {
  const at = r.attack, P = PUNCH[at.kind]; if (!(r.hold > 0)) at.t += dt;
  if (!at.trail && at.t > P.dur * P.at * 0.3) { at.trail = true; trailR.start(r.f, at.limb, r.f.style.glow, at.kind >= 3 && at.kind < 5 ? 1.7 : 1); } if (at.trail && at.t > P.dur * P.at + 0.09) trailR.stop();
  if (!r.wp && at.t >= P.dur * P.at) { r.wp = true; if (at.kind >= 3) map.bash(r.pos, r.yaw, 0.5); if (isWater(r)) waterPunch(r, at.kind); if (isStone(r)) stonePunch(r, at.kind); if (isHook(r)) hookPunch(r, at.kind); }
  if (at.t >= P.dur) r.attack = null;
}
function makeTag(d, name) { const t = document.createElement('div'), b = document.createElement('b'), bar = document.createElement('span'); t.className = 'tag'; b.textContent = name || ''; bar.className = 'hp'; bar.appendChild(document.createElement('i')); t.append(b, bar); t.style.display = 'none'; $('ui').appendChild(t); d.tag = t; d.bar = bar.firstChild; }
function makeOnline(parts) {
  return new Online({ me, map, dummies, ctxFor, flames, hurtMe, popup: (t, e) => popup(t, v3.copy(e.pos).setY(e.pos.y + 6), false), vec: () => new THREE.Vector3(), clash: () => clash, toast: (a, b) => ui.toast(a, b), people: () => { if (ui) ui.drawPeople(); },
    vouch, owned, guards, guarded: guardHit, softCd,
    shade: (r, e, T) => shades.hear(r, e, T), shadeInfo: (r, h) => shades.claim(r, h), shadeGone: r => shades.gone(r),
    info: () => ({ h: shades.info(), ...(proof.tok && save.title === 't_owner' && online.net && proof.id === online.net.id ? { w: proof.tok } : {}), c: whoNow(), ...(me.got ? { o: me.got } : {}), k: save.session, n: save.kos, t: save.title, g: save.gear, a: save.aura }), resetBots: () => { bringDummies(); resetDummies(); }, landing: e => e.brace ? e.brace.kind : e.tumble === 1 && e.brace === undefined ? fallKind(e) : 0, fall: (r, k) => startFall(r, k, MOVE.gravity, map.groundY), falling: (r, dt) => stepFall(r, dt, landing, false),
    body: (d, dt) => { if (d.grounded) { const k = Math.exp(-dt * drag(d)); d.vel.x *= k; d.vel.z *= k; } physics(d, dt); stepTumble(d, dt); if (!d.brace) d.lie += ((d.grounded && d.down > 0 ? 1 : 0) - d.lie) * (1 - Math.exp(-dt * 12)); },
    makeFighter() { const f = new Fighter(parts, DRAGON_SLAYER.colors, STYLES.dragon); dressFighter(f); const r = makeEntity(f, 0, 0); r.remote = true; makeTag(r); return r; },
    orbHere: p => !!orb && orb.ok(p), orbTaken: () => { if (orb && orb.ev) { orb.ev.tookAt = orb.ev.tookAt || orb.g.now(); orb.taken(orb.ev.id); } }, orbGot: id => { if (orb) orb.taken(id); }, orbLost: name => { me.got = 0; ui.toast('Too slow', name + ' got the rift orb first'); }, claim: () => orb ? Math.round(orb.p / ORB.hold * 100) : 0,
    forget(r) { if (lock && (!r || lock.d === r)) lock = null; if (me.again && (!r || me.again.T === r)) me.again = null; },
    grabbed() { stopEmote(me); me.attack = null; trail.stop(); me.dashT = 0; me.stun = 0; me.tumble = 0; if (shiftLock === false) camHands = 0; },
    cues(r, m) { const C = CUES[m.kind] || {}; for (const k in m.done) if (!r.cue[k]) { r.cue[k] = true; const q = C[k]; if (q) say(q[0], q[1], q[2], r.pos); } },
    endShot(a, m) { const on = holding(m).includes(me); if (a === me || on) { cine = null; document.body.classList.remove('shot'); } if (a === me) { trail.stop(); trail2.stop(); } else { trailR.stop(); trailR2.stop(); } if ((m.kind === 'maw' || m.kind === 'awaken' || m.kind === 'breath' || m.kind === 'extract') && a.cancelled) { awk.dragon.hide(); if (m.kind === 'breath' || m.kind === 'extract') { brt.stop(); a.f.root.visible = true; if (m.T) m.T.f.root.visible = true; if (a === me && m.kind === 'extract' && m.T) { me.wakes = Math.max(me.wakes, AWAKE_MOVES[4].wakes); me.cds[1][4] = me.cdMax[1][4] = AWAKE_MOVES[4].miss; } } } if (a.cancelled && a.f.who === 'garoku') { ink.stop(); if (m.kind === 'fin' || kitOf(a, 1).some(q => q.kind === m.kind) || m.kind === 'turn') { brt.stop(); brt.grade(0, 0, 60, { snap: true }); } } if (m.kind === 'fin' && (a === me || on)) card.stop(); if (a.cancelled && (a.f.who === 'rift' || m.kind === 'riftborn')) { dropRift(m); brt.grade(0, 0, 60, { snap: true }); } if (a.f.who === 'water') { for (const k of ['o1', 'o2']) if (m[k]) { wfx.drop(m[k], 0.15); m[k] = null; } if (a.cancelled) brt.grade(0, 0, 60, { snap: true }); for (const T of [m.T, ...(m.more || [])]) if (T) T.f.root.visible = true; } if (a.f.who === 'stone') { dropStone(m); if (a.cancelled) brt.grade(0, 0, 60, { snap: true }); for (const T of [m.T, ...(m.more || [])]) if (T) T.f.root.visible = true; } dropSlab(m); if (m.kind === 'focus' && a === me) brush.hide(); if (a.cancelled && a.f.who === 'gale') { brt.grade(0, 0, 60, { snap: true }); } dropEmber(m, a); if (a.cancelled && a.f.who === 'ember') { brt.stop(); brt.grade(0, 0, 60, { snap: true }); } if (m.v === 11 && a.cancelled) awk.dragon.hide(); },
    show: (a, d, id, yaw) => playShow(a, d, id, yaw),
    swing: swingR, attack: attackR, dust: r => { if (r.rush) fx.glow(r.f.hand.R, MOVE.rushT + 0.1, 3); fx.big.dust(r.pos, 5, 1.5, 7, 2.6); say('dash', 0.6, 1, r.pos); if (isStone(r)) stoneDash(r, r.rush); if (isHook(r)) hookDash(r, r.rush); }, dashing: (r, dt) => { if (isStone(r)) stoneTrail(r, dt); if (isHook(r)) hookTrail(r, dt); }, spark: r => { fx.big.spark(v3.copy(r.pos).setY(r.pos.y + H * 0.62), 3); say('hit', 0.7, 1, r.pos); },
    koFx(r, by) { r.ko = r.ko || 1; if (flair) flair.ko(gearOf(by), r.pos); r.shown = false; say('ko', 0.9, 1, r.pos); popup('KO', v3.copy(r.pos).setY(r.pos.y + 6.4), true); }, gotKo(r,event) { if(online?.net?.id&&event?.i)void import('./coin-reward.mjs').then(m=>m.claimKOReward({killer:online.net.id,victim:r.id,event:event.i,notify:text=>ui.toast(text)}));save.add('kos', 1, true); if (lock && lock.d === r) lock = null; if (shades.gotKo(r)) { save.earn(OATH.bonus, ''); ui.toast('Your shadow knocked out ' + r.name, '+' + OATH.bonus + ' coins on top'); } else ui.toast('Knocked out ' + r.name); online.net.info(); },
  });
}
const RED = 0xff4a3d;
let calm = !!set.calm;      // Settings > Effects > Calmer Effects. Used to follow the computer's "reduce motion", which a lot of school laptops have on, so they never saw the ink and black-sky shots
let clashFx = null, dimT = 0, dimV = 0, impactT = 0;
const fogDusk = new THREE.Color(0xd8907a), fogCast = new THREE.Color(0xa4abb6), fogNight = new THREE.Color(0x141c33), sunDusk = new THREE.Color(0xff9a5a), sunMoon = new THREE.Color(0x8fa8ff), hemiNight = new THREE.Color(0x34406e), snowGround = new THREE.Color(0xc4c8d6);
const fogDay = new THREE.Color(HORIZON), fogStorm = new THREE.Color(0x24163f), fogRift = new THREE.Color(0x4a2a9c), RIFT_DIM = new Set(['well', 'recoil', 'riftstorm', 'voidline', 'twinfists', 'tidalwave', 'maelstrom', 'abyss', 'rootstorm', 'grovefist', 'thornwood', 'mountain', 'chainstorm', 'anchorfall', 'whirlpool', 'lasthaul']);
let forT = 0, forV = 0, forAt = 0; const fogFor = new THREE.Color(0x1e4a20);
let seaT = 0, seaV = 0, seaAt = 0; const fogSea = new THREE.Color(0x0c4a72), fogMix = new THREE.Color();
let skyT = 0, skyV = 0, skyP = 0, skyQ = 0, skyAt = 0;
function stepMood(real) {
  if (!clash && !(me.move && (waking(me.move) || me.move.kind === 'extract' || me.move.kind === 'breath' || RIFT_DIM.has(me.move.kind) || (me.move.kind === 'fin' && me.move.v >= 100))) && !(orb && orb.filming)) dimT = 0;
  const sw = performance.now() - skyAt < 300 ? skyT : 0, skyMoved = Math.abs(sw - skyV) > 0.001; if (skyMoved) { skyV += (sw - skyV) * (1 - Math.exp(-real * 6)); if (Math.abs(sw - skyV) < 0.004) skyV = sw; } skyQ += (skyP - skyQ) * (1 - Math.exp(-real * 5)); if (skyMoved || skyV > 0) map.riftSky(skyV, skyQ);
  const seaTo = performance.now() - seaAt < 300 ? seaT : 0, seaMoved = Math.abs(seaTo - seaV) > 0.001; if (seaMoved) { seaV = dimV < 0.01 && seaTo > 0 ? seaTo : seaV + (seaTo - seaV) * (1 - Math.exp(-real * 8)); if (Math.abs(seaTo - seaV) < 0.004) seaV = seaTo; map.seaSky(seaV); }
  const forTo = performance.now() - forAt < 300 ? forT : 0, forMoved = Math.abs(forTo - forV) > 0.001; if (forMoved) { forV = dimV < 0.01 && forTo > 0 ? forTo : forV + (forTo - forV) * (1 - Math.exp(-real * 8)); if (Math.abs(forTo - forV) < 0.004) forV = forTo; map.forestSky(forV); }
  {
    dimV += (dimT - dimV) * (1 - Math.exp(-real * 9)); if (Math.abs(dimT - dimV) < 0.004) dimV = dimT;
    // the time of day and the weather: darker and bluer at night, orange at sunset, grey and closer fog when it snows or rains
    const Z = season.state, cast = Z.cast; map.seasonSky(Z.night, Z.dusk, cast);
    fogDay.set(HORIZON).lerp(fogDusk, Z.dusk * 0.45).lerp(fogCast, cast * 0.7).lerp(fogNight, Z.night * 0.92);
    sun.color.set(0xfff3e2).lerp(sunDusk, Z.dusk * 0.8).lerp(sunMoon, Z.night); hemi.color.set(0xc3d2ea).lerp(hemiNight, Z.night); hemi.groundColor.set(0x6c6872).lerp(snowGround, Z.winter * 0.6).lerp(hemiNight, Z.night * 0.7);
    scene.fog.near = fogNear0 * (1 - 0.55 * cast); scene.fog.far = fogFar0 * (1 - 0.5 * cast);
    sun.intensity = 2.7 * (1 - 0.74 * dimV) * (1 - 0.8 * Z.night) * (1 - 0.45 * cast); hemi.intensity = 1.3 * (1 - 0.6 * dimV) * (1 - 0.5 * Z.night) * (1 - 0.12 * cast);
    scene.fog.color.lerpColors(fogDay, fogMix.copy(fogStorm).lerp(fogSea, seaV).lerp(fogFor, forV), dimV).lerp(fogRift, skyV * 0.75); map.dim = dimV; scene.background.copy(scene.fog.color);      // the lowest graphics setting has no sky, only this colour
    fx.big.shade = 1 - 0.8 * dimV;     // smoke goes dark with the sky
  }
  const f = impactT > 0 ? 'grayscale(1) contrast(3.2) brightness(.8)' : '';
  if (canvas.style.filter !== f) canvas.style.filter = f;
  impactT -= real;
}
let flashV = 0, tsT = 0, tsScale = 1, cine = null, soft = null, camK = 28; const OWN_CAM = new Set(['ghost', 'sling', 'drop', 'skull', 'grave', 'heel', 'lash', 'plain', 'shove', 'hook']);

function physics(e, dt) {
  e.vel.y -= MOVE.gravity * dt;
  e.pos.addScaledVector(e.vel, dt);
  const hit = map.collide(e.pos);
  // knocked into something hard: it breaks
  if (hit && (e.hurtT > 0 || e.down > 0)) {
    const sp = Math.hypot(e.vel.x, e.vel.z);
    if (sp > 15 && map.smash(hit, e, sp)) {
      if (e.brace) { e.brace = null; e.spinX = 0; e.down = Math.max(e.down, 1.3); }      // slammed into something: nobody lands that
      const k = hit === 'cliff' ? -0.3 : 0.35; e.vel.x *= k; e.vel.z *= k;
      shake = Math.max(shake, 0.7); hitstop = Math.max(hitstop, 0.07);
    }
  }
  const g = map.groundY(e.pos.x, e.pos.z);
  // stick to slopes (crater sides, bridge ramps) instead of hopping down them
  if (e.grounded && e.vel.y <= 0 && e.pos.y - g < 1.2) e.pos.y = g;
  if (e.pos.y <= g) {
    e.pos.y = g;
    if (e.vel.y < 0) e.vel.y = 0;
    e.grounded = true;
  } else e.grounded = e.pos.y - g < 0.05 && e.vel.y <= 0;
}

// test option: dummies circle you with their guard up
let walkers = false;
function strollDummy(d, dt) {
  d.walk = d.grounded && !d.ko && d.down <= 0 && d.hurtT <= 0 && d.lie < 0.1;
  if (!d.walk) return;
  const dx = me.pos.x - d.pos.x, dz = me.pos.z - d.pos.z, r = Math.hypot(dx, dz) || 1, s = d === dummies[0] ? 1 : -1, far = Math.max(-1, Math.min(1, (r - 11) / 4));
  const vx = (dx / r * far - dz / r * s * 0.7) * 11, vz = (dz / r * far + dx / r * s * 0.7) * 11, k = 1 - Math.exp(-dt * 8);
  d.vel.x += (vx - d.vel.x) * k; d.vel.z += (vz - d.vel.z) * k;
  d.yaw += wrap(Math.atan2(dx, dz) - d.yaw) * (1 - Math.exp(-dt * 10)); d.stanceT = r < 16 ? 1 : 0;
}

// sent flying: tumble, bounce once, then slide to a stop on their back
// the other ways to land: on their feet, or sliding and rolling back up (fall.mjs)
const landing = {
  land(e, kind, v) { fx.big.dust(e.pos, kind === 2 ? 7 : 6, 1.5, 9, 3); if (v > 20) fx.debris(e.pos, 4, 0.4); if (kind === 1) fx.ring(e.pos, 6, 0.3, PALE); if (kind === 1 && v > 20) fx.cracks(e.pos, 0.5); say('land', kind === 2 ? 0.8 : 0.65, kind === 2 ? 0.85 : 1.1, e.pos); if (e === me) shake = Math.max(shake, 0.2); },
  skid(e, v) { const k = Math.min(1, v / 26); fx.big.puff(e.pos.x - e.vel.x * 0.03, e.pos.y + 0.35, e.pos.z - e.vel.z * 0.03, e.vel.x * 0.12, 1.8, e.vel.z * 0.12, 1.4 + k, 0.5, 0xc9c6cc, 0.45, 0.9); },
};
function stepTumble(d, dt) {
  if (d.brace && d.ko > 0) { d.brace = null; d.spinX = 0; if (!d.grounded) d.tumble = 1; }
  if (d.tumble === 1 && d.brace === undefined) startFall(d, fallKind(d), MOVE.gravity, map.groundY);
  if (d.brace) { stepFall(d, dt, landing); return; }
  if (d.tumble) {
    if (!d.grounded) { if (d.tumble === 1) d.vel.y += 42 * dt; d.spinX -= dt * 13; d.down = Math.max(d.down, 1.5); }
    else {
      fx.big.dust(d.pos, 6, 1.5, 9, 3.2); fx.debris(d.pos, 6, 0.5);
      say('land', d.tumble === 1 ? 0.9 : 0.5, 0.85, d.pos);
      d.f.rag.jolt = d.tumble === 1 ? 15 : 0; if (d.ko && blood.on) blood.mark(d.pos.x, d.pos.z, 1.8);
      if (d.tumble === 1) { d.tumble = 2; d.vel.y = 17; d.grounded = false; shake = Math.max(shake, 0.25); }
      else { d.tumble = 0; d.spinX = 0; d.lie = 1; }
    }
  }
}

function stepDummy(d, dt) {
  d.hurtT -= dt; d.strT -= dt;
  if (d.down > 0) d.guard = lying(d) ? 0 : STRING.guard; else d.guard -= dt;
  if (d.locked) return;                 // someone's move is moving them
  if (practicing() && !d.ko) d.hp = ONE_HIT;
  if (walkers) strollDummy(d, dt);
  if (d.grounded && !d.walk) { const fr = Math.exp(-dt * drag(d)); d.vel.x *= fr; d.vel.z *= fr; }
  physics(d, dt);
  stepTumble(d, dt);
  d.down -= dt; if (d.down <= 0) d.luck = undefined;
  // computer "presses E" a moment after landing if its health is low
  if (!clash && !practicing() && d.down > 0 && d.down < DOWN - 0.5 && d.grounded && canClash(d, d.lastHitBy)) {
    clash = startClash(d, d.lastHitBy, clashC(d, d.lastHitBy));
    return;
  }
  const lieTo = (d.ko || d.down > 0) && d.grounded ? 1 : 0;
  if (!d.brace) d.lie += (lieTo - d.lie) * (1 - Math.exp(-dt * (lieTo ? 12 : 7)));
  if (d.ko) {
    d.ko -= dt; if (d.ko <= 0 && practicing() && me.move) d.ko = 0.1;      // not in the middle of your finisher
    if (d.ko <= 0) { d.f.rag.stop(); d.ko = 0; d.hp = 100; d.shown = false; d.lie = 0; d.down = 0; d.guard = 0; d.strT = 0; d.tumble = 0; d.spinX = 0; d.pos.copy(d.home); d.vel.set(0, 0, 0); if (practicing()) beside(d); }
  }
}

const turnTo = (a, b, k) => a + wrap(b - a) * k;
const swing = (P, u) => u < P.at ? u / P.at * P.key : P.key + (1 - P.key) * ((u - P.at) / (1 - P.at)) ** 1.35;
// knocked down = limp. The body drops from the pose it was in, then eases back into control just before getting up
function stepRag(e, dt) {
  // decide how they'll land on the frame they get hit, so a healthy fighter never goes limp first
  if (e.locked || e.move || !(e.down > 0 || e.ko > 0)) { if (e.brace && !e.locked && !e.move) e.spinX = e.lie = 0; e.brace = undefined; } else if (e.tumble === 1 && e.brace === undefined) startFall(e, fallKind(e), MOVE.gravity, map.groundY);
  const g = e.f.rag, limp = (e.down > 0 || e.ko > 0) && !e.locked && !e.move && !e.override && !e.brace;
  if (limp && !g.on) {
    const v = Math.hypot(e.vel.x, e.vel.z);
    if (v > 4) tmp.set(e.vel.x / v, 0, e.vel.z / v); else tmp.set(-Math.sin(e.yaw), 0, -Math.cos(e.yaw));
    g.start(e.vel, tmp, e.lie > 0.5 ? 0 : e.tumble ? 8 : 4);
  }
  if (!g.on) return;
  const up = !limp || (e.down < 0.35 && !e.ko);
  g.w = Math.max(0, Math.min(1, g.w + (up ? -dt / (e.locked || e.move ? 0.1 : 0.6) : dt / 0.07)));
  if (!limp && g.w <= 0) { g.stop(); return; }
  g.step(dt, e.pos, e.grounded, e.tumble === 1 ? MOVE.gravity - 42 : MOVE.gravity, map.groundY);
  if (limp && g.up && Math.abs(g.up.y) < 0.85) e.yaw = e.vyaw = Math.atan2(-g.up.x, -g.up.z);      // so they get up the way they landed
}

function syncFighter(e, dt) {
  stepRag(e, dt); e.scars.update(dt);
  e.f.root.position.copy(e.pos);
  e.f.root.position.y += (0.55 - H / 2) * e.lie * e.f.root.scale.y;
  // the body swings round to a new direction instead of popping to it
  e.vyaw = e.vyaw === undefined || e.locked || e.move ? e.yaw : turnTo(e.vyaw, e.yaw, 1 - Math.exp(-dt * 34));
  e.f.root.rotation.y = e.vyaw;
  const slowed = e.hold > 0 ? 0.06 : 1; e.hold = (e.hold || 0) - dt;
  // character glow: soft at rest, brighter while fighting, blazing during moves and clashes
  if (e.f.auraTarget !== undefined) e.f.auraTarget = e.move && e.move.aura !== undefined ? e.move.aura : clash && (clash.def === e || clash.att === e) ? 1.9 : e.move ? (e.awT > 0 ? 2.4 : 1.5) : e.awT > 0 ? 1.9 : (e.attack || e.stanceT > 0 ? 2 : 1) * e.f.auraRest;
  e.f.spin.rotation.set(e.spinX - Math.PI / 2 * e.lie, 0, e.spinZ || 0);
  const P = e.attack && PUNCH[e.attack.kind];
  e.f.update(dt * slowed, {
    speed: e.locked ? 0 : Math.hypot(e.vel.x, e.vel.z), rel: wrap(Math.atan2(e.vel.x, e.vel.z) - e.vyaw), lie: e.lie, grounded: e.grounded || e.locked, vy: e.vel.y,
    attack: e.attack ? { kind: e.attack.kind, u: swing(P, e.attack.t / P.dur) } : null,
    block: !!e.block, dash: e.dashT > 0, dashU: e.dashT > 0 ? 1 - e.dashT / (e.rush ? MOVE.rushT : MOVE.dashT) : 0, stance: e.stanceT > 0, override: e.override || (e.brace ? e.brace.pose : null), emote: !!e.emote, hurt: e.hurtT > 0 ? Math.min(1, e.hurtT / e.hurtMax * 1.5) : 0,
  });
  if (e.show) e.show.paint();
}

// ---------- hud ----------
const flashEl = $('flash'), clashEl = $('clash'), clashKnob = clashEl.querySelector('.knob'), clashL = clashEl.querySelector('.l'), promptEl = $('prompt');
const finEl = document.createElement('div'); finEl.id = 'finprompt'; finEl.hidden = true; finEl.append(Object.assign(document.createElement('kbd'), { textContent: 'X' }), document.createElement('span')); document.body.append(finEl);
const slotsEl = $('slots'), slots = AWAKE_MOVES.map((M, i) => {
  const el = document.createElement('div'); el.className = 'slot'; el.innerHTML = '<i class="fill"></i><span class="key"></span><span class="slotname"></span><span class="time"></span><small hidden>Press again</small>';
  const q = c => el.querySelector(c); q('.key').textContent = i + 1; slotsEl.appendChild(el);
  if (M.wakes) { el.classList.add('last'); el.hidden = true; }
  return { el, fill: q('.fill'), name: q('.slotname'), time: q('.time'), more: q('small'), shown: '' };
});
const awEl = $('awake'), awBox = awEl.parentNode, awHint = $('awhint'), hpEl = $('myhp'), hpBox = $('vital'), hpNum = hpBox.querySelector('b'); let awShown = -1, awOn = null, grOn = null;
const hpColor = h => h > 50 ? '#46d184' : h > 25 ? '#f08a35' : '#ee3f36';
const aimEl = $('aim'), reticle = $('reticle'), clashWord = clashEl.querySelector('b');
const stamEl = $('stam'), stamBox = stamEl.parentNode; let stamShown = -1;
const titleEl = document.createElement('div'); titleEl.className = 'htitle'; $('ui').appendChild(titleEl);
const loanEl = document.createElement('div'); loanEl.className = 'loan'; loanEl.hidden = true; $('ui').appendChild(loanEl);
let wasClash = false, m4Shown = -1, wear = null;
let fpsN = 0, fpsT = 0, hpShown = -1;
function hud(dt) {
  practiceLabel();
  { const on = !!borrow && !(me.move && me.move.kind === 'riftborn'), w = on ? 'Riftbound for ' + (Math.max(0, borrow.t) / 60 | 0) + ':' + String(Math.max(0, borrow.t) % 60 | 0).padStart(2, '0') : ''; if (loanEl.hidden === on) loanEl.hidden = !on; if (loanEl.textContent !== w) loanEl.textContent = w; }
  fpsN++; fpsT += dt;
  if (fpsT >= 0.5) { ui.fps(Math.round(fpsN / fpsT)); fpsN = 0; fpsT = 0; }
  const stm = Math.round(me.stam * 2) / 2;
  if (stm !== stamShown) { stamShown = stm; stamEl.style.transform = 'scaleX(' + stm / STAM.max + ')'; stamBox.classList.toggle('low', stm < STAM.low); stamBox.classList.toggle('full', stm >= STAM.max); stamBox.setAttribute('aria-valuenow', Math.round(stm)); }
  const hp = Math.ceil(me.hp); if (hp !== hpShown) { hpShown = hp; hpEl.style.transform = 'scaleX(' + hp / 100 + ')'; hpEl.style.background = hpColor(hp); hpNum.textContent = hp; hpBox.setAttribute('aria-valuenow', hp); hpBox.classList.toggle('bad', hp <= 25); }
  // awakening bar: fills when you land hits (never from getting hit), drains while you're awakened
  const gr = me.galReady > 0, aw = gr ? Math.round(me.galReady / GALAXY_WINDOW * 200) / 2 : Math.round(me.aw * 2) / 2, on = me.awT > 0, full = !on && !gr && aw >= AWAKEN.max;
  if (aw !== awShown || on !== awOn || gr !== grOn) { awShown = aw; awOn = on; if (gr !== grOn) { awHint.innerHTML = gr ? '<kbd>G</kbd>Galaxy' : '<kbd>G</kbd>Awaken'; awHint.classList.toggle('gal', gr); } grOn = gr; awEl.style.transform = 'scaleX(' + aw / AWAKEN.max + ')'; awBox.classList.toggle('full', full); awBox.classList.toggle('galready', gr); awBox.setAttribute('aria-valuenow', Math.round(aw)); awHint.hidden = !(full || gr); }
  plate.galaxy(!!me.gal); plate.update(dt, on, low);
  const L = kitOf(me, on), ci = on ? 1 : 0, five = on && L.length > 4;
  // the fifth one is only there while he's awakened, and shows how many awakenings it still needs
  { const S = slots[4], need = AWAKE_MOVES[4].wakes, shut = on && !me.gal && me.wakes < need && !practicing(); if (S.el.hidden === five) S.el.hidden = !five; if (five) { S.el.classList.toggle('shut', shut); S.more.hidden = !shut; const w = Math.min(me.wakes, need) + ' / ' + need; if (S.more.textContent !== w) S.more.textContent = w; } }
  for (let i = 0; i < L.length; i++) {
    const S = slots[i], c = Math.max(0, me.cds[ci][i]), left = !on && i === 0 && me.chain, again = !!left || (!on && i === 1 && !!me.again && !me.again.T.ko), text = c > 0 && !again && set.cooldowns ? (c >= 1 ? Math.ceil(c) : c.toFixed(1)) : '';
    if (S.shown !== L[i].name) { S.shown = L[i].name; S.name.textContent = S.shown; }
    S.fill.style.transform = 'scaleY(' + (left ? Math.max(0, left.t / left.w) : again ? me.again.t / MOVES[1].twice : Math.min(1, c / me.cdMax[ci][i])) + ')';
    if (S.time.textContent !== String(text)) S.time.textContent = text;
    if (i < 4) { const w = left ? (L[0].charges - left.n) + ' more' : 'Press again'; if (again && S.more.textContent !== w) S.more.textContent = w; }
    if (i < 4 && S.more.hidden === again) { S.more.hidden = !again; S.el.classList.toggle('again', again); }
  }
  // M4 hint: shows which finisher your camera is aiming right now, lit up when it's ready
  const m4 = !!(me.combo === 3 || (me.attack && me.attack.kind === 2 && me.attack.hit)), up = camPitch < LOOK_UP, key = (m4 ? 1 : 0) + (up ? 2 : 0);
  if (key !== m4Shown) { m4Shown = key; aimEl.hidden = !m4; aimEl.classList.toggle('up', up); }
  const inClash = !!clash;
  if (inClash !== wasClash) { wasClash = inClash; document.body.classList.toggle('cinema', inClash); if (inClash) { const [l, r] = clashEl.querySelectorAll('.names span'); const foe = clash.att === me ? clash.def : clash.att; l.textContent = me.f.style.name; r.textContent = foe.f.style.name; } }
  // marker on whoever you're locked onto
  const lk = lock && !clash ? lock.d : null;
  if (reticle.hidden === !!lk) reticle.hidden = !lk;
  if (lk) { const [x, y, on] = toScreen(v3.copy(lk.pos).setY(lk.pos.y + (lk.lie > 0.5 ? 0.8 : 3))); reticle.style.transform = `translate(${x}px,${y}px)`; reticle.style.opacity = on ? 1 : 0; reticle.classList.toggle('hard', lock.hard); }
  const showClash = !!clash && clash.phase === 'clash';
  if (clashEl.hidden === showClash) clashEl.hidden = !showClash;
  if (showClash) {
    // left = you, right = them; the knob moves toward whoever is losing
    const mine = clash.att === me ? -clash.power : clash.power;
    const p = 50 + mine * 50;
    clashKnob.style.left = p + '%'; clashL.style.width = p + '%';
    clashEl.classList.toggle('danger', mine < -0.45); clashEl.classList.toggle('winning', mine > 0.45);
    const word = clash.locked ? 'PUSH' : 'CLASH'; if (clashWord.textContent !== word) { clashWord.textContent = word; clashWord.style.animation = 'none'; void clashWord.offsetWidth; clashWord.style.animation = ''; }
  }
  // the finisher prompt sits on the body it would be used on
  if ((finT -= dt) <= 0) { finT = 0.1; finAt = ui.open || (lobby && lobby.on) ? null : bodyNear(); if (finAt && finEl.lastChild.textContent !== byId[save.fin].name) finEl.lastChild.textContent = byId[save.fin].name; }
  if (finAt && !(finAt.ko > 0 && !finAt.show)) finAt = null; { const at = finAt && toScreen(v3.copy(finAt.pos).setY(finAt.pos.y + 3)), on = !!at && at[2]; if (finEl.hidden === on) finEl.hidden = !on; if (on) finEl.style.transform = `translate(${at[0]}px,${at[1]}px) translate(-50%,-100%)`; }
  const canE = me.down > 0 && canClash(me, me.lastHitBy);
  if (promptEl.hidden === canE) promptEl.hidden = !canE;
  // your title floats over your head
  if (set.names && !clash && !me.ko && ui.open !== 'emotes') { const [x, y, on] = toScreen(v3.copy(me.pos).setY(me.pos.y + (me.lie > 0.5 ? 2 : 6.1) * me.f.root.scale.y + (byId[save.title].own ? 0.5 : 0))); titleEl.style.display = on ? '' : 'none'; titleEl.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; } else titleEl.style.display = 'none';
  for (const d of dummies) {
    const far = Math.hypot(d.pos.x - me.pos.x, d.pos.z - me.pos.z) > 170, [x, y, on] = toScreen(v3.copy(d.pos).setY(d.pos.y + (d.lie > 0.5 ? 2.4 : 6.3) * d.f.root.scale.y)), show = on && !d.ko && !clash && !far;
    if (d.tagOn !== show) { d.tagOn = show; d.tag.style.display = show ? '' : 'none'; } if (!show) continue;
    d.tag.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    if (d.hpOn !== d.hp) { d.hpOn = d.hp; d.bar.style.width = d.hp + '%'; d.bar.style.background = hpColor(d.hp); }
  }
  for (const o of pops) {
    if (o.t <= 0) { o.el.style.display = 'none'; continue; }
    o.t -= dt;
    o.p.y += dt * 2.5;
    const [x, y, on] = toScreen(o.p);
    o.el.style.display = on ? '' : 'none';
    o.el.style.opacity = Math.min(1, o.t * 3);
    o.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`;
  }
}

// Shadows follow the player, leaning toward where the camera looks. Moving in whole
// shadow pixels stops the edges from shimmering.
const sunR = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), SUN_DIR).normalize(), sunU = new THREE.Vector3().crossVectors(SUN_DIR, sunR), sunT = new THREE.Vector3();
function aimSun() {
  sunT.set(me.pos.x - Math.sin(view.yaw) * 34, 0, me.pos.z - Math.cos(view.yaw) * 34);
  const px = SHADOW * 2 / sun.shadow.mapSize.x, r = sunT.dot(sunR), u = sunT.dot(sunU);
  sunT.addScaledVector(sunR, Math.round(r / px) * px - r).addScaledVector(sunU, Math.round(u / px) * px - u);
  sun.target.position.copy(sunT);
  sun.position.copy(sunT).addScaledVector(SUN_DIR, 170);
}

// ---------- loop ----------
const clock = new THREE.Clock();
const camT = new THREE.Vector3(0, 4.2, 0), lockV = new THREE.Vector3(), lockS = new THREE.Vector3();
let shoulder = 0, roll = 0, lastCut = 0;
const view = { yaw: 0, pitch: 0.3, dist: 17 };
const TIMER_LOOP = new URLSearchParams(location.search).has("timer"); // testing only: for previews that pause animation frames
if (TIMER_LOOP) window.__nbg = { map, renderer, scene, camera, get gfx() { return gfx; }, get wfx() { return wfx; }, get spirit() { return spirit; }, get sfs() { return sfxS; }, get giant() { return giant; }, get hfx() { return hfx; }, get lock() { return lock; }, get trail() { return trail; }, get blood() { return blood; }, sfx, get view() { return view; }, get shiftLock() { return shiftLock; }, get cine() { return cine; }, get clashFx() { return clashFx; }, get ui() { return ui; }, get online() { return online; }, keys, click() { clickBuf = 0.32; }, save, get wear() { return wear; }, startEmote, startShow, preview, openRoom, get show() { return show; }, get fins() { return fins; }, get shades() { return shades; }, get combo() { return combo; }, get boxed() { return boxed; }, get flair() { return flair; }, get stage3() { return stage3; }, get room() { return room; }, get mann() { return mann; }, look: dress, get mfx() { return mfx; }, get awk() { return awk; }, get brt() { return brt; }, get rfx() { return rfx; }, get orb() { return orb; }, get borrow() { return borrow; }, get me2() { return me; }, get ink() { return ink; }, pick: pickFighter, get card() { return card; }, finish(v, d = dummies[0], more) { startFinish(d, v, more); }, use(i) { abilityKey = i; abilityBuf = 0.25; }, awaken() { me.aw = AWAKEN.max; awakeBuf = 0.25; }, MOVES, AWAKE_MOVES, hurt: damage, get me() { return me; }, get dummies() { return dummies; }, cam(y, p, d) { camYaw = y; camPitch = p; camD = d; }, pause(v) { paused = v; }, get clash() { return clash; }, get fx() { return fx; }, downDummy(i) { const d = dummies[i]; d.down = DOWN; d.hp = 20; d.lastHitBy = me; }, CLASH };
let paused = false, playT = 0;
// ---------- main menu ----------
function openLobby() {
  if (ui && ui.open) ui.close(); if (shiftLock) setShiftLock(false); keys.clear(); clickBuf = 0; lobbyT = 0; document.body.classList.add('lobby'); lobby.show();
  // first time in: your fighter waits in front of the Christmas tree, with the sun going down. From a fight (Esc) you stay where you were
  if (!played && !me.move) { stage = true; me.pos.set(24, 0, -46); me.pos.y = map.groundY(24, -46); me.vel.set(0, 0, 0); me.yaw = 0.5; season.stage = true; }
}
function leaveLobby(play) {
  if (stage) { stage = false; season.stage = false; spot(me); } played = true;
  document.body.classList.remove('lobby'); keys.clear(); camYaw = view.yaw; camPitch = 0.3; camD = set.zoom;
  if (play) { joined = true; online.start(); }
  else { if (joined) { joined = false; online.stop(); powers.clear(); } online.text = 'Offline'; ui.drawPeople && ui.drawPeople(); ui.toast('Practice', 'Offline with the dummies. Press Esc for the menu'); }
  if (set.autoLock && set.shiftLock && !shiftLock) setShiftLock(true);      // the mouse turns the camera right away (best on laptops with a touchpad). Shift or Esc gives the cursor back
}
// the camera slowly circles your fighter, who stands off to the right so the menu has the left side
let stage = false, played = false;
function lobbyCam(dt) {
  if (stage) {                  // in front of the tree it only sways a little, so the tree stays between the menu and your fighter
    lobbyT += dt; const a = 0.1 * Math.sin(lobbyT * 0.23), r = 13.4 + 0.7 * Math.sin(lobbyT * 0.31), P = me.pos; camera.position.set(P.x + Math.sin(a) * r, P.y + 3.1 + 0.4 * Math.sin(lobbyT * 0.19), P.z + Math.cos(a) * r); me.yaw = 0.45;
    const wide = Math.min(1, camera.aspect / 1.7); camera.lookAt(P.x - Math.cos(a) * 5.4 * wide, P.y + 5.9, P.z + Math.sin(a) * 5.4 * wide); view.yaw = a; if (Math.abs(camera.fov - 52) > 0.05) { camera.fov = 52; camera.updateProjectionMatrix(); } return;
  }
  lobbyT += dt; const a = 0.6 + lobbyT * 0.09, r = 12.5 + 2.5 * Math.sin(lobbyT * 0.21), P = me.pos;
  camera.position.set(P.x + Math.sin(a) * r, P.y + 4.4 + 1.2 * Math.sin(lobbyT * 0.17), P.z + Math.cos(a) * r); map.clampCamera(camera.position);
  const rx = Math.cos(a), rz = -Math.sin(a); camera.lookAt(P.x - rx * 3.6, P.y + 3.6, P.z - rz * 3.6); view.yaw = a;
  if (Math.abs(camera.fov - 52) > 0.05) { camera.fov = 52; camera.updateProjectionMatrix(); }
}
// ---------- the dressing room: the camera comes round to your front, and the menu takes the left side ----------
function openRoom(on) {
  if (!on) { if (room) { const r = room; room = null; preview(null); if (r.yaw !== undefined && !me.move && !me.locked) me.yaw = r.yaw; } document.body.classList.remove('inroom'); return false; }
  if (room) return true; if (!me.grounded || me.move || me.locked || me.ko > 0 || me.down > 0 || me.hurtT > 0 || me.fightT > 0 || clash || (orb && (orb.filming || orb.holding))) return false;
  stopEmote(me); room = { yaw: me.yaw, a: me.yaw + 0.35, t: 0, r: 10.5, s: 5, h: 3.1, x: me.pos.x, z: me.pos.z, live: !(lobby && lobby.on) }; document.body.classList.add('inroom'); return true;
}
// show something before you own it. Only on your own screen. o = { gear, aura } to wear, { emote }, { fin }, { trail }, { ko }, or null for back to normal
function preview(o) {
  if (!me || !fins) return; shades.endDemo(); const K = o || {}; for (const x of [...fins.on]) if (x.d === mann) { x.drop(); fins.on.splice(fins.on.indexOf(x), 1); } if (mann) { mann.on = false; mann.f.root.visible = false; mann.show = null; mann.locked = false; }
  if (room) { room.trail = null; room.wide = false; } if (me.emote && me.emote.pre) stopEmote(me);
  if (room) room.face = K.slot === 'back' || /^g_(ctail|sash)$/.test(K.id || '') ? 2.55 : 0; const was = tryOn; tryOn = K.gear || K.aura ? { gear: K.gear || null, aura: K.aura || null } : null; if (tryOn || was) dress(); if (!room) return; me.yaw = room.yaw;
  if (K.trail) room.trail = K.trail; if (K.ko) flair.ko({ kofx: K.ko }, v3.set(me.pos.x + Math.sin(room.a) * 1.5, me.pos.y, me.pos.z + Math.cos(room.a) * 1.5).clone()); if (K.emote && me.grounded) pose(me, K.emote).pre = true;
  if (K.fin) {
    if (K.fin === OATH.id && !shades.film.dome) { shades.ready(); renderer.compileAsync(scene, camera).catch(() => {}); }
    if (!mann) { mann = makeEntity(new Fighter(PARTS, { skin: 0xb9bec6, shirt: 0x7a3434, pants: 0x3a3d45 }, STYLES.brawler), 0, 0); } const yaw = Math.atan2(Math.cos(room.a), -Math.sin(room.a)), r = fins.near(K.fin);
    mann.pos.set(me.pos.x + Math.sin(yaw) * r, 0, me.pos.z + Math.cos(yaw) * r); mann.pos.y = map.groundY(mann.pos.x, mann.pos.z); mann.on = true; mann.ko = 1; mann.lie = 1; mann.shown = false; mann.locked = false; mann.f.root.visible = true; mann.f.rag.stop(); room.wide = true;
    if (playShow(me, mann, K.fin, yaw)) pose(me, K.fin).pre = true;
  }
}
function roomCam(dt) {
  const R = room; if (R.live && (me.hurtT > 0 || me.ko > 0 || me.fightT > 0 || me.locked || Math.hypot(me.pos.x - R.x, me.pos.z - R.z) > 14)) { ui.close(); openRoom(false); return; }
  R.t += dt; if (R.trail) { R.tt = (R.tt || 0) + dt; while (R.tt > 0.035) { R.tt -= 0.035; const q = R.t * 3.2, L = trailOf(R.trail); R.n = (R.n || 0) + 1; const [k, o] = L[R.n % L.length]; flair.puff(k, o, { x: me.pos.x + Math.cos(q) * 2.6, y: me.pos.y + 0.6 + 1.4 * (0.5 + 0.5 * Math.sin(R.t * 2)), z: me.pos.z + Math.sin(q) * 2.6 }); } }
  if (R.wide && mann && !mann.on) R.wide = false; if (mann && mann.on && !mann.show && mann.ko <= 0.4) { mann.on = false; mann.f.root.visible = false; me.yaw = R.yaw; R.wide = false; }
  const pet = !R.wide && !me.emote && wearing().pet, W = Math.min(1, camera.aspect / 1.7), k = R.first ? 1 - Math.exp(-dt * 5) : 1; R.first = true; const big = R.wide ? 1 : 0, tall = me.emote && /^e_(bigl|hot|bass|coins|gift|disco|rocket|orbit|nova|wings|dj|drum|throne|rain)$/.test(me.emote.id) ? 1 : 0;
  R.r += ((big ? 23 : tall ? 16 : pet ? 12.5 : 10.5) - R.r) * k; R.s += ((big ? 9.5 : tall ? 8 : pet ? 7 : 5.2) * W - R.s) * k; R.h += ((big ? 5.5 : tall ? 4.2 : 3.1) - R.h) * k; R.o = (R.o || 0) + ((big ? 3.2 : 0) - (R.o || 0)) * k;
  R.f = (R.f || 0) + ((R.face || 0) - (R.f || 0)) * k; const a = R.a + R.f + 0.05 * Math.sin(R.t * 0.5), c = Math.cos(a), s = Math.sin(a), P = me.pos, X = P.x + c * R.o, Z = P.z - s * R.o; camera.position.set(X + s * R.r, P.y + R.h + R.r * 0.08, Z + c * R.r); map.clampCamera(camera.position); camera.lookAt(X - c * R.s, P.y + R.h - 0.1, Z + s * R.s); view.yaw = a;
  if (Math.abs(camera.fov - 52) > 0.05) { camera.fov = 52; camera.updateProjectionMatrix(); }
}
// trails, pets, changing auras, and everything that goes with an emote, for everybody who's here
const here = new Set();
function stepFlair(dt) {
  here.clear(); here.add(me); stage3.step(me, me.emote && me.emote.id, me.emote ? me.emote.t : 0, dt); flair.step(me, wearing(), auraNow(), dt);
  for (const d of dummies) if (!d.remote && d.emote) { const m = d.emote; here.add(d); m.t += dt; if ((m.left -= dt) <= 0 || d.ko > 0 || d.down > 0 || d.locked || d.hurtT > 0) { if (d.override === m.pose) d.override = null; d.emote = null; d.f.unspin(); } else stage3.step(d, m.id, m.t, dt); }
  for (const d of dummies) if (d.remote) { here.add(d); const on = d.emote && !d.ko && !(d.lie > 0.5); stage3.step(d, on ? d.emoteId : null, d.emT || 0, dt); flair.step(d, d.wear && d.wear.gear, d.auraId, dt); }
  if (mann && mann.on) here.add(mann); stage3.keep(here); flair.update(dt, here); show.calm = calm; show.update(dt); beats.update();
}
let lastF = 0, oopsN = 0, oopsT = 0;
// Something went wrong for one fighter (usually a player on an older copy of the game sending something this one
// doesn't expect). Before, that stopped the whole frame before it was drawn, every frame, so the screen froze.
// Now that fighter's move is called off, everything else carries on, and the frame still gets drawn.
// anything of Wildstone's a move was carrying about
// Rusty Hook's anchors, and his hook back on his arm
function dropHook(m, a) { if (m && hfx) for (const k of ['o1', 'o2', 'o3', 'o4', 's0', 's1', 's2', 's3', 's4']) if (hfx.owns(m[k])) { hfx.drop(m[k]); m[k] = null; } if (a && a.f) a.f.hookOut = false; }
function dropStone(m) { if (m && sfxS) for (const k of ['o1', 'o2', 'o3', 'o4']) if (sfxS.owns(m[k])) { sfxS.drop(m[k]); m[k] = null; } }
function letGo(m, a) { dropSlab(m); dropStone(m); dropHook(m, a); dropEmber(m, a); dropRift(m); if (m && m.kind === 'focus') brush.hide(); try { for (const T of holding(m)) { T.locked = false; T.override = null; T.spinX = 0; T.f.root.visible = true; } } catch { /* nothing held */ } }
function keepGoing(fn, who) {
  try { fn(); } catch (err) {
    if (performance.now() - oopsT > 5000) { oopsT = performance.now(); console.error('BattleGround kept going after an error', err); }
    if (!who) return;
    try {
      if (who === me) { if (me.move) { letGo(me.move, me); me.move = null; } me.attack = null; me.locked = false; me.override = null; me.spinX = 0; cine = null; document.body.classList.remove('shot'); }
      else if (who.remote) { if (who.move) online.cancel(who); who.locked = false; who.override = null; who.spinX = 0; }
      else { if (who.move) { letGo(who.move, who); who.move = null; } who.locked = false; who.override = null; who.spinX = 0; }
    } catch { /* leave it */ }
    if (++oopsN > 300 && who.remote) { oopsN = 0; try { online.leave(who.id); } catch { /* gone anyway */ } }      // keeps breaking: drop them, they come back on their next update
  }
}
function frame() {
  if (TIMER_LOOP) setTimeout(frame, 16); else requestAnimationFrame(frame);
  // FPS limit: skip screen refreshes until it's time for the next frame
  if (set.cap && !TIMER_LOOP) { const now = performance.now(); if (now - lastF < 1000 / set.cap - 1.5) return; lastF = now; }
  let dt = Math.min(clock.getDelta(), 0.05);
  const real = dt;
  if (slow) dt *= 0.25;
  if (tsT > 0) { tsT -= real; dt *= tsScale; }
  if (paused) dt = 0;
  if (hitstop > 0) { hitstop -= real; dt = 0; }
  if (dt > 0) {
    CLASH.rest -= dt;
    if (admin) powersBefore(); keepGoing(() => stepPlayer(dt), me); if (admin) powersAfter(dt);
    keepGoing(() => online.swap()); for (const d of [...dummies]) keepGoing(() => { if (d.remote) online.step(d, dt); else stepDummy(d, dt); }, d);
    if (clash && stepClash(clash, dt, moveCtx, { def: clash.def === me ? 0 : 6.5, att: clash.att === me ? 0 : 6.5 })) { save.add('clashes'); if (clash.winner === me) save.add('clashWins'); clash = null; }
    if ((playT += dt) >= 5) { save.add('time', playT); playT = 0; }
  }
  if (dt > 0) keepGoing(stepSound); keepGoing(() => online.send());
  if (dt > 0) keepGoing(() => stepShows(dt));
  if (mann && mann.on) keepGoing(() => { mann.grounded = true; if (mann.show && mann.show.over) mann.ko -= dt; syncFighter(mann, dt); });
  keepGoing(() => syncFighter(me, dt), me);
  for (const d of [...dummies]) keepGoing(() => syncFighter(d, dt), d);
  if (giverE) { const G = giverE; G.live -= dt; G.f.root.visible = G.live > 0; if (G.live > 0) { G.f.root.position.copy(G.pos); G.f.root.rotation.y = G.yaw; G.f.update(dt, { speed: 0, rel: 0, lie: 0, grounded: true, vy: 0, attack: null, block: false, dash: false, dashU: 0, stance: false, override: G.override, emote: false, hurt: 0 }); } }
  keepGoing(() => shades.step(dt)); keepGoing(() => combo.step()); keepGoing(() => boxed.step()); shadeBar.update(!!room || !!(ui && ui.open) || !!(lobby && lobby.on));
  keepGoing(() => stepFlair(dt)); keepGoing(() => powers.update(dt)); prove(real);
  fx.update(dt); blood.update(dt); trail.update(dt); trail2.update(dt); trailR.update(dt); trailR2.update(dt); mfx.update(dt); awk.update(dt); brt.update(dt, camera); rfx.update(dt, camera); wfx.update(dt, camera); spirit.update(dt); sfxS.update(dt, camera); giant.update(dt); hfx.update(dt); ink.update(dt, camera); gfx.update(dt, camera); card.update(real, camera);
  map.update(dt, me.pos); season.update(real, camera, renderer);
  clashFx.update(dt, camera);
  if (orb) keepGoing(() => orb.update(real));
  stepMood(real);
  stepLock(real);

  // camera: follows the player, or a move's cinematic shot (cine), blending smoothly between them
  // a cut jumps straight to the new shot
  const cut = cine && cine.cut && cine.cut !== lastCut; if (cine && cine.cut) lastCut = cine.cut;
  const kc = cut ? 1 : 1 - Math.exp(-real * (cine ? cine.k || (cine.cut ? 11 : 7) : 5));
  if (soft && (!me.move || !OWN_CAM.has(me.move.kind))) soft = null;
  const want = cine ? cine.look : soft && soft.look ? tmp.set(soft.look.x, me.pos.y + 4.2 + set.camH, soft.look.z) : tmp.set(me.pos.x, me.pos.y + 4.2 + set.camH + (shiftLock ? set.slY : 0), me.pos.z);
  if (!cine && lock && (lock.hard || fighting())) { lockV.set(lock.d.pos.x - me.pos.x, (lock.d.pos.y - me.pos.y) * 0.6, lock.d.pos.z - me.pos.z).multiplyScalar(0.3).clampLength(0, 5); lockS.lerp(lockV, 1 - Math.exp(-real * 6)); }
  else lockS.multiplyScalar(Math.exp(-real * 6));
  // shift lock sits over the right shoulder
  shoulder += ((shiftLock && !cine ? set.slX : 0) - shoulder) * (1 - Math.exp(-real * 10));
  if (!cine) { want.add(lockS); want.x += Math.cos(view.yaw) * shoulder; want.z -= Math.sin(view.yaw) * shoulder; }
  camK = soft && soft.look ? 22 : Math.min(28, camK + real * 40);      // eases back to following tightly afterwards
  camT.lerp(want, cine ? kc : 1 - Math.exp(-real * camK));
  view.yaw += wrap((cine ? cine.yaw : camYaw) - view.yaw) * (cine ? kc : 1 - Math.exp(-real * (shiftLock ? 45 : 16)));
  view.pitch += ((cine ? cine.pitch : camPitch) - view.pitch) * (cine ? kc : 1 - Math.exp(-real * (shiftLock ? 45 : 16)));
  view.dist += ((cine ? cine.dist : soft ? Math.max(camD, Math.min(camD + 4, soft.dist)) : steering() ? Math.max(camD, 25) : camD) - view.dist) * kc;
  const fovT = cine && cine.fov ? cine.fov : me.move && me.move.fov ? set.fov + me.move.fov : sprint && Math.hypot(me.vel.x, me.vel.z) > 26 ? set.fov + 9 : me.dashT > 0 ? set.fov + 4 : set.fov;
  if (Math.abs(camera.fov - fovT) > 0.05) { camera.fov += (fovT - camera.fov) * kc; camera.updateProjectionMatrix(); }
  // a bad number from a shot would leave the camera stuck nowhere for good: drop back to the player instead
  if (!Number.isFinite(camT.x + camT.y + camT.z + view.yaw + view.pitch + view.dist)) { cine = null; if (!Number.isFinite(camT.x + camT.y + camT.z)) camT.set(me.pos.x, me.pos.y + 4.2, me.pos.z); if (!Number.isFinite(view.yaw)) view.yaw = camYaw; if (!Number.isFinite(view.pitch)) view.pitch = camPitch; if (!Number.isFinite(view.dist)) view.dist = camD; }
  const t = camT, camDist = view.dist;
  camera.position.set(
    t.x + Math.sin(view.yaw) * Math.cos(view.pitch) * camDist,
    t.y + Math.sin(view.pitch) * camDist,
    t.z + Math.cos(view.yaw) * Math.cos(view.pitch) * camDist);
  if (!cine || !cine.free) map.clampCamera(camera.position); else camera.position.y = Math.max(camera.position.y, map.groundY(camera.position.x, camera.position.z) + 0.7);
  // shake is a fast wobble that dies away, and light hits nudge the view forward
  shakeT += real;
  if (shake > 0) { shake -= real; const s = set.shake ? Math.max(0, shake) * 0.5 : 0; camera.position.x += Math.sin(shakeT * 71) * s * Math.cos(view.yaw); camera.position.z -= Math.sin(shakeT * 71) * s * Math.sin(view.yaw); camera.position.y += Math.sin(shakeT * 89 + 1) * s * 0.8; }
  if (kick > 0.002) { kick *= Math.exp(-real * 13); camera.position.lerp(t, kick * 0.16); }
  camera.lookAt(t); fx.eye = cine ? eye : null; if (cine) { eye.p.copy(camera.position); eye.d.copy(t).sub(camera.position); eye.len = eye.d.length() || 1; eye.d.divideScalar(eye.len); }      // loose rocks keep out of film shots
  roll += ((cine && cine.roll || 0) - roll) * kc;
  if (Math.abs(roll) > 0.0005) camera.rotateZ(roll);
  if (lobby && lobby.on && !room) lobbyCam(real); if (room) keepGoing(() => roomCam(real));
  map.see(camera, me.pos);
  aimSun();

  renderer.render(scene, camera); if (combo) { combo.lens(renderer); boxed.lens(renderer); } brt.draw(renderer, real);
  if (flashV > 0.01) { flashV *= Math.exp(-real * 7); flashEl.style.opacity = Math.min(1, flashV).toFixed(3); } else if (flashEl.style.opacity !== '0') flashEl.style.opacity = '0';
  hud(real);
}

// ---------- start ----------
// a setting changed in the menu
function setting(k) {
  if (k === 'sound' || k === 'vol') { sfx.set(set.vol, !set.sound); if (k === 'vol' && me) say('hit', 0.8); }
  if (k === 'zoom') camD = set.zoom;
  if (k === 'calm') calm = !!set.calm;
  if (k === 'winter' || k === 'daynight' || k === 'weather' || k === 'potato') season.set(set);
  if (k === 'fast' || k === 'potato' || k === 'vfx' || k === 'res' || k === 'shadows' || k === 'far' || k === 'leaves' || k === 'clouds') { low = set.fast || set.potato; applyQuality(); }
  if (k === 'blood') { blood.set(set.blood); if (!set.blood) for (const f of [me, ...dummies]) f.scars.noBlood(); }
  if (k === 'marks' && !set.marks) for (const f of [me, ...dummies]) f.scars.clear();
  if (k === 'shiftLock' && !set.shiftLock && shiftLock) setShiftLock(false);
  if (k === 'ring' || k === 'ringSize') { const c = $('cross'); c.style.display = set.ring ? '' : 'none'; c.style.scale = set.ringSize; }
  if (k === 'players' && ui) ui.drawPeople();
  if (k === 'autoRun' && !set.autoRun) sprint = false;
}
// buttons in Settings > Training. peek = only report how it's set now
function tool(name, peek) {
  if (!peek && online.on) { ui.toast('Only while you are alone', 'Training tools are off with other players here'); return undefined; }
  if (name === 'walk') { if (peek) return walkers; walkers = !walkers; for (const d of dummies) d.walk = false; }
  if (name === 'practice') { if (peek) return practice < 0 ? 'Off' : prac(practice)[0]; if (!me.move) setPractice(practice + 1 < PRACTICE.length ? practice + 1 : -1); }
  if (name === 'slow') { if (peek) return slow; slow = !slow; }
  if (name === 'style') { if (peek) return me.f.style.name; if (me.f.style.punch === STYLES.brawler.punch) dress(); else me.f.style = { ...STYLES.brawler, glow: me.f.style.glow }; }
  if (peek) return undefined;
  if (name === 'orb') { if (!admin) return undefined; if (online.net) { ui.toast('Practice only', 'Go back to the menu and pick Practice first'); return undefined; } if (me.move || clash) return undefined; if (orb.summon()) ui.close(); else ui.toast('There is one already', 'Follow the marker'); return undefined; }
  if (name === 'reset') { bringDummies(); resetDummies(); ui.toast('Dummies reset'); }
  if (name === 'galaxy') { if (!isG(me)) { ui.toast('That one is Monster Garoku\'s', 'Switch fighters at the top first'); return; } me.galReady = GALAXY_WINDOW * 4; me.galFrom = dummies[0] || null; ui.toast('Galaxy Garoku ready', 'Press G'); }
  if (name === 'awaken') { if (me.awT <= 0) me.aw = AWAKEN.max; ui.toast('Awakening ready', 'Press G'); }
  if (name === 'extract') { if (me.f.who !== 'dragon') { ui.toast('That one is Dragon Slayer\'s', 'Switch fighters at the top first'); return; } me.wakes = AWAKE_MOVES[4].wakes; ui.toast('Dragon Extract unlocked', 'Awaken, then press 5'); }
  if (name === 'clash') { for (const d of dummies) d.hp = CLASH.maxHp; CLASH.force = true; ui.toast('Knock a dummy down to clash'); }
}
let lockBack = false;
const hooks = {
  setting, tool, look: dress, room: openRoom, preview, turn: v => { if (room) room.a += v; }, show: startShow, fighter: pickFighter, emote: id => startEmote(id), admin: () => admin,
  owner: {
    act: command, alone, orb: () => tool('orb'), here: () => ({ x: me.pos.x, z: me.pos.z }), where: () => lobby && lobby.on ? 'Not in a game yet' : alone() ? 'On your own with the dummies' : 'Server 1, ' + (online.all.size + 1) + ' players',
    power: (k, peek) => { if (!peek) { pw[k] = !pw[k]; if (!pw.god && k === 'god') me.guard = 0; } return pw[k]; },
    targets: () => [{ id: 'all', name: 'Everyone else' }, { id: online && online.net ? online.net.id : 'me', name: 'Me', img: FIGHTERS[save.who].img }, ...(online && online.all.size ? [...online.all.values()].map(r => ({ id: r.id, name: r.name, img: (FIGHTERS[r.f.who] || FIGHTERS.dragon).img })) : dummies.slice(0, 2).map((d, i) => ({ id: 'd' + i, name: 'Dummy ' + (i + 1), img: FIGHTERS.dragon.img })))],
  },
  // menus need the mouse, so shift lock lets go and comes back after
  menu: open => { held = false; if (open) { if (shiftLock) { lockBack = true; setShiftLock(false); } } else if (lockBack) { lockBack = false; setShiftLock(true); } },
  where: () => online ? online.net ? online.text + ' · ' + online.count + '/' + MAX : online.text : 'People',
  players: () => online && online.on && online.net ? [{ name: online.net.name + ' (you)', me: true, title: byId[save.title].name, kos: save.session, total: save.kos }, ...[...online.all.values()].map(r => ({ name: r.name, title: ownerTitle(r), kos: r.kos, total: r.total }))].sort((a, b) => b.kos - a.kos) : [{ name: 'You', me: true, title: byId[save.title].name, kos: save.session, total: save.kos }, ...dummies.map((d, i) => ({ name: 'Dummy ' + (i + 1), kos: d.kos || 0, total: null }))],
};

// ---------- the All-time / Monthly boards and the statue of number one (tops.mjs) ----------
// Your KOs from online fights go up when they change (checked every few seconds), and everyone's are read again every minute
const tops = { statue: null, last: -1, busy: false, t: 0 };
function drawBoards(r, note, note2) {
  for (let i = 0; i < 2; i++) {
    const B = map.boards[i]; if (!B) continue; const rows = r ? (i ? r.month : r.all) : [];
    drawBoard(B.cv, { ...boardTitles(i), rows, note: note || (r && !rows.length ? (i ? 'No KOs this month yet' : 'No KOs yet') : ''), note2: note ? note2 : 'Win an online fight to get on the board' }); B.tex.needsUpdate = true;
  }
}
async function refreshTops() {
  if (tops.busy) return; tops.busy = true; tops.t = performance.now();
  try {
    const k = save.kos, mo = monthKey(), main = Object.entries(save.chars).sort((a, b) => b[1].kos - a[1].kos)[0][0];
    if (k > 0 && k !== tops.last && await postScore({ k, m: save.month.mo === mo ? save.month.k : 0, mo, c: main })) tops.last = k;
    const list = await readScores();
    if (!list) { drawBoards(null, 'Sign in to Nova to see the scores', 'Only KOs in online fights count'); tops.statue.set(null); }
    else { const r = ranks(list); drawBoards(r); tops.statue.set(r.all[0] || null); }
  } catch { tops.last = save.kos; drawBoards(null, 'Could not load the scores', 'Trying again in a minute'); }      // no retrying every few seconds
  tops.busy = false;
}
function startTops(parts) {
  tops.statue = new Statue(scene, parts, map.statueAt, low); map.addSolid(map.statueAt.x, map.statueAt.z, 9.6);
  drawBoards(null, 'Loading the scores...', ''); refreshTops();
  setInterval(() => { if ((save.kos > 0 && save.kos !== tops.last) || performance.now() - tops.t > 60000) refreshTops(); }, 6000);
}

await step(70, 'Calling in the fighters');
loadParts().then(async parts => {
  PARTS = parts;
  await step(80, 'Getting the effects ready');
  H = parts.dims.H;
  fx = new FX(scene, low); trail = new Trail(scene); trail2 = new Trail(scene); trailR = new Trail(scene); trailR2 = new Trail(scene); mfx = new MoveFX(scene, fx, low); mfx.camera = camera; awk = new AwakeFX(scene, fx, low); awk.camera = camera; brt = new BreathFX(scene, fx, low); brt.warm(renderer); rfx = new RiftFX(scene, fx, low); wfx = new WaterFX(scene, fx, low); spirit = new SeaSpirit(scene, low); sfxS = new StoneFX(scene, fx, low); giant = new OldGrove(scene, low); hfx = new HookFX(scene, fx, low); ink = new InkFX(scene, fx, low); gfx = new GalaxyFX(scene, fx, low, ink.tex); card = new ArtCard(scene);
  blood = new Blood(scene, map.groundY); blood.low = low;
  fx.ground = map.baseY; fx.dent = map.groundY;
  map.fx = fx;
  clashFx = new ClashFX(scene, low);
  show = new Show(scene, low); beats = new Beats(sfx);
  { const c = { scene, camera, renderer, show, beats, fx, mfx, awk, gfx, low, prep: () => renderer.compileAsync(scene, camera).catch(() => {}), say: (n, v, r, p) => say(n, v, r, p), ear: () => me.pos, shake: (v, p) => { const r = Math.hypot(p.x - me.pos.x, p.z - me.pos.z); if (r < 50) shake = Math.max(shake, v * (1 - r / 50)); }, bolt: (p, h, w) => brt.bolt(p, h, w, 0.24, 2), ground: (x, z) => map.groundY(x, z), here: d => d === me || d === mann || dummies.includes(d) };
    Object.defineProperty(c, 'me', { get: () => me }); shades = new Shades(Object.assign(c, { demo: d => d === mann, collide: p => map.collide(p), gear: d => gearOf(d), makeBody() { const f = new Fighter(parts, DRAGON_SLAYER.colors, STYLES.dragon); dressFighter(f); return { f, wear: new Wear(f) }; }, dress: dressShade,
      busy: d => !!d.locked || !!d.move || safe(d) || d.down > 0 || d.lie > 0.5, hit: shadeHit, hurt: hurtMe, send: m => { if (online && online.net) online.net.send(m); }, changed: () => { if (online && online.net) online.net.info(); }, mark: fightingWith, look: lookedAt, away: () => !!(lobby && lobby.on), toast: (a, b) => ui.toast(a, b),
      room: () => !!room, calm: () => calm, hud: on => document.body.classList.toggle('shot', !on), flash: v => { flashV = Math.max(flashV, v); }, grade: (...q) => brt.grade(...q), cine: v => { cine = v; }, turn: yaw => { camYaw = yaw; camPitch = 0.28; } })); c.shades = shades; c.combo = combo = new Combo(c); c.boxed = boxed = new Boxed(c); shadeBar = new ShadeBar(shades, k => shades.command(k));
    stage3 = new Stage(c); fins = new Finishers(c); flair = new Flair(c); }
  map.onSound = (n, v, r, p) => say(n, v, r, p);
  map.onShake = (x, z, v) => { const d = Math.hypot(x - me.pos.x, z - me.pos.z); if (d < 60) shake = Math.max(shake, v * (1 - d / 60)); };
  const hero = new Fighter(parts, DRAGON_SLAYER.colors, STYLES.dragon);
  dressFighter(hero, save.who);
  me = makeEntity(hero, map.spawn[0], map.spawn[1]);
  spot(me);
  for (const [x, z] of map.dummySpots.slice(0, 2)) {
    const d = makeEntity(new Fighter(parts, { skin: 0xb9bec6, shirt: 0x7a3434, pants: 0x3a3d45 }, STYLES.brawler), x, z);
    addAura(d.f, RED, 0xffb3a6, 0);
    d.yaw = Math.PI / 2;   // face the middle of the crater
    dummies.push(d);
    makeTag(d);
  }
  startTops(parts);
  if (window.__nbg && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) { window.__nbg.grant = () => { admin = true; crowned(true); }; window.__nbg.own = { command, obey, get powers() { return powers; }, pw, ask: f => { askNova = f; } }; }   // testing on this computer only
  adminCheck.then((ok) => { crowned(ok); if (!ok && FIGHTERS[save.who].admin) { save.who = 'dragon'; save.soon(); if (ui) dress(); } });
  await step(88, 'Suiting up ' + FIGHTERS[save.who].name);
  makePowers(); online = makeOnline(parts); online.spare.push(online.g.makeFighter()); online.spare[0].f.root.visible = true;      // one ready to go, so the first player to walk in doesn't cause a hitch
  wear = new Wear(hero); sfx.vol = set.vol; sfx.muted = !set.sound; for (const k of ['fast', 'blood', 'ring']) setting(k);
  ui = createUI({ save, renderer, parts, hooks }); dress(); makeOrb(); save.check();
  renderer.initTexture(ink.tex); renderer.initTexture(card.map2);
  for (const x of awk.dragon.textures) renderer.initTexture(x);
  if (save.has(OATH.id)) shades.ready(); if (save.has(COMBO.id)) combo.ready(); if (save.has(BOXED.id)) boxed.ready();
  renderer.compile(scene, camera);      // get every effect ready now, so the first move doesn't stutter
  await step(95, 'Stepping into the square');
  // the dragon is in that first frame too, or it would freeze for a moment the first time it's called
  { const D = awk.dragon, p = me.pos.clone(); p.y += 12; D.start([p.clone(), p.clone().setX(p.x + 60)]); D.set(p, new THREE.Vector3(-1, 0, 0), 1); for (const o of [awk.wall.m, awk.mound.m, awk.shards, awk.bits]) o.visible = true; }
  frame();                    // the first frame is the slow one, so it happens behind the loading screen
  await nextPaint(); await nextPaint(); loading.done(); awk.dragon.hide(); for (const o of [awk.wall, awk.mound]) if (!o.on) o.m.visible = false; awk.shards.visible = false;
  online.spare[0] && (online.spare[0].f.root.visible = false);
  if (TIMER_LOOP && window.__fire) (await import('./net.mjs?v=5')).useFirebase(window.__fire);      // testing only
  // the main menu: nothing joins a server until they press Play
  lobby = createLobby({ play: () => leaveLobby(true), practice: () => leaveLobby(false), menu: id => ui.show(id), busy: () => !!ui.open, owner: () => admin, who: () => FIGHTERS[save.who], fighters: () => Object.values(FIGHTERS).filter(F => !F.admin || admin), pick: id => id !== save.who && pickFighter(id), count: countServer, max: MAX });
  online.text = 'Not joined'; ui.drawPeople && ui.drawPeople(); openLobby();
  // a tab nobody is looking at leaves the server after a while and comes back by itself
  let away = 0; document.addEventListener('visibilitychange', () => { clearTimeout(away); if (document.hidden) away = setTimeout(() => online.stop(), 25000); else if (joined) online.start(); });
  addEventListener('pagehide', () => online.stop());
}).catch(err => {
  console.error(err);
  loading.fail(fighterStartupError(startupStage,err));
});
