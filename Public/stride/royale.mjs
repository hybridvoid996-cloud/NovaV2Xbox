import {course,zoneMode,capacity,zoneSeats,bay,zoneStorm,gateSeconds,roundResult,winsToTakeSet} from "./zone.mjs?v=140";
import {starfall} from "./zone-view.mjs?v=140";
// One battle royale match on Stormwake, from the waiting islet to the last team.
import * as T from "/vendor/three/three.module.min.js";
import { clone } from "/vendor/three/addons/utils/SkeletonUtils.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { prefs } from "./settings.mjs?v=151";
import { catalog, cosmetic, picture as portrait, restock, wear } from "./catalog.mjs";
import { Runner, rig } from "./motion.mjs?v=freebuild-151";
import { items } from "./loadout.mjs?v=151";
import { flashPoint } from "./magazine.mjs?v=151";
import { weaponModel } from "./weapon-model.mjs?v=151";
import { shotEffects } from "./shots.mjs?v=123";
import { isle, places, camp, climate, LIMIT, SEA, SPAN, CELL, H, clamp } from "./isle.mjs?v=147";
import { atlas, mapPicture, onMap, isleView } from "./isle-view.mjs?v=151";
import { scoreboard } from "./score.mjs?v=151";
import { berth } from "./skydock.mjs?v=1";
import { trinket, iconOf, stocked } from "./goods.mjs?v=151";
import { remedy, mendFx, kindOf } from "./mend.mjs?v=151";
import { vitals as gauges } from "./vitals.mjs?v=2";
import { groundLook, arc, card, plain, follow, FLIGHT } from "./drops.mjs?v=143";
import { combat, pain, blow as wound, toneOf } from "./combat.mjs?v=151";
import { glider, gliderIds, isGlider } from "./gliders.mjs?v=151";
import { inventory } from "./inventory.mjs?v=151";
import { markers } from "./markers.mjs?v=85";
import { crewView } from "./crewview.mjs?v=151";
import { hurtState, hurtStep, AID } from "./hurt.mjs?v=1";
import { helpSigns } from "./helpsign.mjs?v=1";
import { downedView, foeCard, rescue } from "./downed.mjs?v=1";
import * as R from "./rules.mjs?v=151";
import * as M from "./modes.mjs?v=1";
import { modeHud, buddies } from "./modehud.mjs?v=1";
import { victoryArt, placeArt } from "./isle-signs.mjs?v=1";
import { groom } from "./groom.mjs?v=147";
import { crowd as music, fromWire, toWire } from "./emote-wheel.mjs?v=2";
import { emoteIds } from "./emotes.mjs?v=2";
import { gadgets, mantle, flights, punch, fling } from "./gadgets.mjs?v=151";
import { throwKinds, WIND, OVER } from "./throws.mjs?v=1";
import { herd } from "./bots.mjs?v=151";
import { wreck } from "./wreck.mjs?v=151";
import { airborne, drift, tip } from "./air.mjs?v=1";
const V = T.Vector3, { hypot, sin, cos, atan2, min, max, round, floor, abs, PI } = Math;
const el = (tag, name, text, host) => { const n = document.createElement(tag); if (name) n.className = name; if (text !== undefined) n.textContent = text; host?.append(n); return n; };
const tidy = (n, k = 100) => Math.round(n * k) / k;
const clock = (s) => floor(s / 60) + ":" + String(floor(s % 60)).padStart(2, "0");

// What you carry. The hotbar in loadout.mjs draws this.
export function newKit() {
  return {
    slots: Array(5).fill(null), ammo: { light: 0, medium: 0, shells: 0, heavy: 0 }, mats: { wood: 0, brick: 0, metal: 0 }, guns: R.guns,
    goods: R.supplies.map((s) => ({ ...s, kind: "Supply", delay: 0, icon: iconOf(s.id), model: () => remedy(s.id), right: new V(0, -.02, -.02), left: new V(0, -.03, .1) })),
    refresh() {}, ready: () => true, used() {}, progress() {},
  };
}

export function battle({ game, scene, runner, builds, practice, wardrobe, kit, gear, doll, equip }) {
  const room = game.room, size = room.state.size || 1, squads = size > 1 && size < 5, crew = ["", "", "duo", "trio", "squad"][size] || "team", rand = Math.random;
  // The special modes bend the rules here and there. No twist is plain battle royale.
  const twist = M.twistOf(game.mode), sided = size > 4, armed = game.mode.startsWith("late") || !!twist?.armed, plain_ = !!(twist?.zero || twist?.noBuild);
  const late=game.mode.startsWith("late");
  const wars=zoneMode(game.mode), crowdSize=wars?capacity:twist?.crowd||R.CROWD;
  const world=isle(wars), ground=wars?null:atlas(world);
  const view=wars?starfall(scene,world):isleView(scene,world,ground);
  const picture=wars?view.picture:mapPicture(world,ground), rubble=wreck(scene,world);
  const loader = new GLTFLoader(), sky = new V();
  runner.limit = LIMIT;

  // --- screen ---------------------------------------------------------------
  const badge = (id) => { const e = document.createElement("div"); e.id = id; document.body.append(e); return e; };
  const fps = badge("frameRate"), health = badge("royaleHealth"), marker = badge("royaleHit"), edge = badge("royaleDamageEdge"), haze = badge("staticHaze");
  health.setAttribute("role", "img");
  health.innerHTML = '<div class="shield"><svg viewBox="0 0 20 20"><path d="M10 1 17 4v6c0 5-4 8-7 9-3-1-7-4-7-9V4z"/></svg><i></i><b></b></div><div class="life"><svg viewBox="0 0 20 20"><path d="M7 2h6v5h5v6h-5v5H7v-5H2V7h5z"/></svg><i></i><b></b></div>';
  if (twist?.zero) health.insertAdjacentHTML("beforeend", '<div class="guard"><svg viewBox="0 0 20 20"><path d="M10 .6 18 4v6c0 5.4-4.4 8.6-8 9.6C6.400 18.600 2 15.400 2 10V4zM10 3 4.200 5.500V10c0 3.900 3 6.300 5.800 7.300z" fill-rule="evenodd"/></svg><i></i><b></b></div>');
  document.body.classList.toggle("noBuild", plain_); document.body.dataset.twist = twist ? game.mode : "";
  const bars = gauges(health);
  marker.hidden = true; marker.textContent = "×";
  const corner = badge("islePanel"), mini = el("canvas", "", undefined, corner); mini.width = mini.height = 320; mini.setAttribute("aria-label", "Minimap");
  const tally = el("div", "tally", undefined, corner), stormBox = el("span", "", undefined, tally), aliveBox = el("span", "", undefined, tally), elimBox = el("span", "", undefined, tally);
  const feed = badge("isleFeed"), banner = badge("isleBanner"), prompt = badge("islePrompt"), squadBox = badge("isleSquad"), ammoBox = badge("isleAmmo"), ring = badge("isleRing"), chart = badge("isleChart"), results = badge("isleResults");
  feed.setAttribute("aria-live", "polite"); banner.setAttribute("role", "status");
  prompt.hidden = ring.hidden = chart.hidden = results.hidden = true;
  ring.innerHTML = '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="25"/><circle cx="30" cy="30" r="25" pathLength="1"/></svg><b></b>';
  const big = el("canvas", "", undefined, chart); big.width = big.height = 1000; el("p", "", "Stormwake", chart);
  for (const type of Object.keys(R.ammoNames)) { const b = el("span", type, undefined, ammoBox); b.title = R.ammoNames[type]; const pic = el("img", "", undefined, b); pic.src = iconOf(type); pic.alt = R.ammoNames[type]; el("b", "", "0", b); }
  el("small", "", "Click to place a marker  ·  Right click to remove it", chart);
  let bannerTimer, bag = null;
  function announce(text, note = "", seconds = 4.2) { banner.replaceChildren(el("strong", "", text), el("small", "", note)); banner.classList.add("on"); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => banner.classList.remove("on"), seconds * 1000); }
  function tell(text, mine) { const line = el("p", mine ? "mine" : "", text, feed); while (feed.children.length > 5) feed.firstChild.remove(); setTimeout(() => line.remove(), 7000); }
  const mats = document.querySelectorAll("#mats button b");
  function pockets() {
    mats.forEach((b) => { const n = kit.mats[b.parentElement.dataset.stuff]; b.textContent = n; b.parentElement.classList.toggle("short", n < 10); });
    for (const b of ammoBox.children) { b.lastChild.textContent = kit.ammo[b.className]; b.hidden = !kit.ammo[b.className]; }
    kit.refresh(); bag?.refresh();
  }

  // --- people ----------------------------------------------------------------
  const people = new Map(), names = R.botNames(room.state.id);
  const me = { id: room.id, name: game.name || "You", team: -1, real: true, x: 0, y: 0, z: 0, yaw: 0, speed: 0, health: 100, shield: 0, mode: "camp", dead: false, down: false, riding: false, sky: false, bleed: 100, kills: 0, low: false, guard: 0 };
  people.set(me.id, me);
  let loot = M.lootOf(twist, room.state.id), score = twist?.goal || twist?.ladder ? M.scores(twist) : null, stages;
  let liftoff = false, over = false, rings = null, path = null, flock = null, matchId = room.state.id, began = 0, reviving = null, watching = null, place = 0;
  const t = () => (room.now() - room.state.start) / 1000;
  const called = (p) => !p ? "" : p.real && prefs.hideNames && p !== me ? "Player" : p.name;
  const alive = () => [...people.values()].filter((p) => !p.dead);
  const mates = () => [...people.values()].filter((p) => p.team === me.team && p !== me);
  function person(id, i) { let p = people.get(id); if (!p) people.set(id, p = { id, name: i >= 0 ? names[i] : "Player", team: -1, x: camp.x, y: H, z: camp.z, yaw: 0, speed: 0, health: 100, shield: 0, gun: -1, dead: false, down: false, bot: i >= 0, i, at: room.now() }); return p; }
  function roster() {
    const connected = room.players();
    const seats = wars ? (room.state.teams || zoneSeats(connected)) : late && room.state.teams;
    const here = seats ? connected.filter(p=>Object.hasOwn(seats,p.id)) : connected;
    const ids = new Set(here.map(p=>p.id));
    // People only looking for a room pass through after liftoff. Ignore them.
    for (const p of here) if (p.id !== me.id && (!liftoff || people.has(p.id))) { const q = person(p.id, -1); q.real = true; q.name = p.name || "Player"; q.gone = 0; }
    for (const p of people.values()) if (p.real && p !== me && !ids.has(p.id)) { if (!liftoff) removeFighter(p); else p.gone ||= room.now(); }
    if (!liftoff) {
      // Real players take seats away from bots until the Skyliner leaves.
      const want = max(0, crowdSize - here.length);
      for (let i = 0; i < crowdSize; i++) { const id = "b" + i, p = people.get(id); if (i < want && !p) person(id, i); else if (i >= want && p) { removeFighter(p); flock?.remove(id); } }
    }
  }
  function removeFighter(p) { p.avatar?.actor.removeFromParent(); people.delete(p.id); }
  room.on.roster = roster;
  room.on.status = (ok) => { if (!ok) announce("Reconnecting to Nova…", "", 3); };

  // --- loot ------------------------------------------------------------------
  const full = new Set(), tins = new Set(), loose = new Map(); let serial = 0;
  const label = (it) => it.kind === "gun" ? items[it.index].name : it.kind === "supply" ? R.supplies[it.index].name : it.kind === "ammo" ? R.ammoNames[it.type] : R.materials[R.matOf(it)];
  function lay(id, x, y, z, item, settle = true, from = null, wait = 0) {
    if (loose.has(id)) return;
    if (settle) { const p = { x, z }; const f = world.touch(p, y + .4, .6, .45, .25); x = p.x; z = p.z; y = f.ground; }
    loose.set(id, { i: id, x, y, z, item, born: performance.now() + wait, from });
  }
  function lift(id) { const it = loose.get(id); if (!it) return null; it.mesh?.removeFromParent(); loose.delete(id); return it.item; }
  // Ammo and materials you walk over fly into your pockets.
  const flying = [];
  function gather(id) { const it = loose.get(id), mesh = it?.mesh, item = lift(id); if (mesh) { scene.add(mesh); flying.push({ mesh, from: mesh.position.clone(), t: 0 }); } return item; }
  function scatter(prefix, x, y, z, list, yaw = 0, high = .5) { list.forEach((item, k) => { const a = yaw + (k - (list.length - 1) / 2) * .62; lay(prefix + ":" + k, x + sin(a) * 1.45, y, z + cos(a) * 1.45, item, true, [x, y + high, z], k * 85); }); }
  function openChest(i, bot) {
    if (!full.has(i)) return; full.delete(i); view.openCrate(i); beacons.get(i)?.removeFromParent();
    const c = world.chests[i], match = matchId; if (hypot(c.x - me.x, c.z - me.z) < 16 && abs(c.y - me.y) < 4) practice.fanfare();
    // The loot hops out one by one once the lid is up.
    if (!bot) setTimeout(() => { if (matchId === match) scatter("c" + i, c.x, c.y, c.z, loot.chest(i), c.yaw); }, 230);
  }
  // A golden light stands over every Star Chest, so you can spot it from far off.
  const beacons = new Map(), beam = new T.CylinderGeometry(.5, .75, 34, 20, 1, true).translate(0, 17, 0), shine = new T.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false });
  function light() {
    for (const m of beacons.values()) m.removeFromParent(); beacons.clear();
    for (const c of world.chests) if (full.has(c.i) && R.starChest(matchId, c.i)) { const m = new T.Mesh(beam, shine); m.position.set(c.x, c.y, c.z); scene.add(m); beacons.set(c.i, m); }
  }
  function openTin(i) { if (!tins.has(i)) return; tins.delete(i); view.openTin(i); const c = world.ammo[i]; const match = matchId; if (hypot(c.x - me.x, c.z - me.z) < 16 && abs(c.y - me.y) < 4) practice.clasp(); setTimeout(() => { if (matchId === match) scatter("a" + i, c.x, c.y, c.z, R.ammoLoot(matchId, i), c.yaw, .3); }, 210); }
  const gunShape = (index) => weaponModel(loader, items[index]).then((made) => made.shape);
  const serialOf = (id) => { let n = 7; for (const c of String(id)) n = (n * 31 + c.charCodeAt(0)) % 9973; return n; };
  function show(it) {
    const item = it.item, rarity = item.kind === "gun" ? items[item.index].rarity : item.kind === "supply" ? R.supplies[item.index].rarity : "Common", look = groundLook(item.kind, rarity, serialOf(it.i)), g = look.root; g.userData.look = look;
    if (item.kind === "gun") gunShape(item.index).then((s) => look.add(s.clone())).catch(() => {}); else { const m = trinket(item.kind === "supply" ? R.supplies[item.index].id : item.kind === "ammo" ? item.type : R.matOf(item)); m.scale.setScalar(item.kind === "supply" ? .5 : item.kind === "ammo" ? .54 : .52); look.add(m); }
    g.position.set(it.x, it.y, it.z); it.mesh = g; scene.add(g);
  }
  // Dropped things fly out of where someone stood and land in rings around it.
  const burst = (x, y, z, k, n) => { if (n < 2) return [tidy(x), tidy(y), tidy(z)]; const inner = min(n, 6), far = k < inner ? 1.15 : 2.1, a = k < inner ? k / inner * PI * 2 : (k - inner) / (n - inner) * PI * 2 + .5; return [tidy(x + cos(a) * far), tidy(y), tidy(z + sin(a) * far)]; };
  function toss(rows, from) { for (const r of rows) lay(...r, true, from); room.shout({ k: "drop", rows, from }); }
  const tokenOf = (s) => s.kind === "gun" ? s.index : items.length + s.index;
  const spare = (index) => !!R.guns[index].gadget;
  const inHand = () => kit.slots.findIndex((s) => s && tokenOf(s) === gear.selected);
  function spill(slot) {
    const s = kit.slots[slot]; if (!s) return null; kit.slots[slot] = null;
    return s.kind === "gun" ? { kind: "gun", index: s.index, clip: kit.mags[s.index].ammo } : { kind: "supply", index: s.index, n: s.n };
  }
  function put(list, x = me.x + sin(me.yaw) * .9, z = me.z + cos(me.yaw) * .9) {
    const all = list.filter((q) => q && !(plain_ && q.kind === "mats")), rows = all.map((item, k) => [me.id.slice(-6) + serial++, ...burst(x, me.y, z, k, all.length), item]);
    if (!rows.length) return; toss(rows, [tidy(x), tidy(me.y), tidy(z)]);
    // Ammo and materials you threw away stay put until you walk off.
    for (const r of rows) { const it = loose.get(r[0]); if (it) it.left = true; }
  }
  // Put something in your pockets. Returns false when it stays on the ground.
  function pocket(item) {
    if (item.kind === "mats" && plain_) return true;
    if (item.kind === "ammo") { kit.ammo[item.type] += item.n; pockets(); return true; }
    if (item.kind === "mats") { const k = R.matOf(item); kit.mats[k] = min(R.STACK, kit.mats[k] + item.n); pockets(); return true; }
    if (item.kind === "supply") {
      const s = R.supplies[item.index], have = kit.slots.find((q) => q?.kind === "supply" && q.index === item.index);
      if (have) { if (have.n >= s.stack) { announce("You can’t carry more " + s.name, "", 1.8); return false; } const rest = have.n + item.n - s.stack; have.n = min(s.stack, have.n + item.n); if (rest > 0) put([{ ...item, n: rest }]); pockets(); return true; }
    } else if (spare(item.index) && kit.slots.some((q) => q?.kind === "gun" && q.index === item.index)) {
      const m = kit.mags[item.index]; if (m.ammo >= m.capacity) { announce("You can’t carry more " + items[item.index].name, "", 1.8); return false; }
      m.ammo = min(m.capacity, m.ammo + (item.clip ?? R.guns[item.index].clip)); pockets(); return true;
    } else if (kit.slots.some((q) => q?.kind === "gun" && q.index === item.index)) {
      // A second copy of the same gun is only good for its ammo.
      const g = R.guns[item.index]; kit.ammo[g.ammo] += max(2, round(g.round / 3)); pockets(); return true;
    }
    let at = kit.slots.indexOf(null), old = null;
    if (at < 0) { at = max(0, inHand()); const held = gear.selected; old = spill(at); if (held >= 0) equip(-1); }
    kit.slots[at] = item.kind === "gun" ? { kind: "gun", index: item.index } : { kind: "supply", index: item.index, n: item.n };
    if (item.kind === "gun") kit.mags[item.index].ammo = item.clip ?? R.guns[item.index].clip ?? kit.mags[item.index].capacity;
    pockets(); if (old) { put([old]); equip(tokenOf(kit.slots[at])); } else if (item.kind === "gun" && gear.selected < 0 && !builds.active) equip(item.index);
    return true;
  }
  kit.ready = (s) => { if (s.revive) { if (performance.now() > (kit.until || 0)) { kit.until = performance.now() + 1500; announce("Save it", "Use it when you’re knocked", 1.8); } return false; } if (s.passive || s.fill) { if (!s.passive && R.use(s, me.health, me.shield)) return true; if (performance.now() > (kit.until || 0)) { kit.until = performance.now() + 1500; announce(s.passive ? "It works by itself when you need it" : "You’re already full", "", 1.8); } return false; } if (R.use(s, me.health, me.shield)) return true; if (kit.said !== s.id || performance.now() > (kit.until || 0)) { kit.said = s.id; kit.until = performance.now() + 1500; announce(s.health ? me.health >= 100 ? "You’re at full health" : "Bandages only heal to 75" : me.shield >= 100 ? "Your shield is full" : "Mini Shields only reach 50", "", 1.5); } return false; };
  kit.used = (s) => {
    const r = R.use(s, me.health, me.shield); if (!r) return; Object.assign(me, r); vitals(); glow.burst(me, kindOf(s), s.zest); practice.mend?.(s, 1); if (s.zest) { runner.zest = s.zest; announce("Zest!", "Extra speed for " + s.zest + " seconds", 1.8); }
    const at = kit.slots.findIndex((q) => q?.kind === "supply" && R.supplies[q.index].id === s.id), q = kit.slots[at]; if (!q) return;
    if (--q.n <= 0) { kit.slots[at] = null; pockets(); equip(gear.last); } else pockets();
  };
  // The last charge of a piece of movement gear is gone.
  kit.spent = (index) => { const at = kit.slots.findIndex((q) => q?.kind === "gun" && q.index === index); if (at >= 0) kit.slots[at] = null; pockets(); setTimeout(() => { if (gear.selected === index) equip(gear.last); }, 260); };
  let hum = 0, healing = 0, healLabel = "";
  const glow = mendFx(scene); let mendStep = 0;
  kit.progress = (p, s) => {
    // The bars show where this will get you before you are done.
    if (p) { const r = healing ? null : R.use(s, me.health, me.shield); if (r) bars.soon(r.shield, r.health); mendStep = practice.mend?.(s, p, mendStep) ?? 0; } else if (healing) { bars.soon(); mendStep = 0; }
    healing = p; if (p) healLabel = s.name;
  };

  // --- health and knock downs ---------------------------------------------------
  function vitals() {
    bars.show(...(me.down ? [0, me.bleed, 0] : [me.shield, me.health, me.guard]));
    health.classList.toggle("low", me.down || me.health <= 35); health.setAttribute("aria-label", "Shield " + Math.ceil(me.shield) + ", health " + Math.ceil(me.health));
  }
  const fx = practice.fx = combat(scene, practice), wince = pain(edge, health);
  const sting = (kind, broke) => { dispatchEvent(new Event("royaleHurt")); wince(kind, broke); };
  const chest = (p) => new V(p.x, p.y + (p.down ? .45 : 1), p.z), above = (p) => () => ({ x: p.x, y: p.y + (p.down ? 1 : 1.78), z: p.z });
  // Remember what we already showed, so one hit never splashes twice.
  function showHit(p, at, from, n, head) {
    const w = wound(p.health, (p.shield || 0) + (p.guard || 0), n); fx.hit(at, from, w.kind, w.broke, p.far || 0); p.seenHealth = w.health; p.seenShield = w.shield; p.hush = performance.now() + 700; return { ...w, head };
  }
  function hurtMe(amount, by, stormy) {
    if (me.dead || over || !liftoff || (wars && t()<0) || me.mode === "ride" || !(amount > 0) || amount > 400 || performance.now() < (me.sunny || 0)) return;
    if (by) me.hitBy = by;
    if (!stormy) { const w = wound(me.health, me.down ? 0 : me.shield + me.guard, amount), foe = people.get(by); sting(w.kind, w.broke); fx.hit(chest(me), foe && foe !== me ? chest(foe) : null, w.kind, w.broke, 0, .62); if (foe && foe !== me) fx.from({ x: foe.x, z: foe.z }, w.kind); }
    if (me.down) { me.bleed -= amount * 1.6; if (me.bleed <= 0) die(by || me.hitBy); return vitals(); }
    me.sore = performance.now(); if (me.guard && !stormy) { const s = M.soak(me.guard, amount); me.guard = s.guard; amount = s.amount; }
    Object.assign(me, R.hurt(me.health, me.shield, amount, stormy));
    if (me.health <= 0 && kit.slots.some((q) => q?.kind === "supply" && q.index === R.SECOND_SUN)) {
      // The Second Sun burns up instead of you.
      const slot = kit.slots.findIndex((q) => q?.kind === "supply" && q.index === R.SECOND_SUN), held = inHand() === slot; kit.slots[slot] = null;
      me.health = 60; me.shield = 40; me.sunny = performance.now() + 1500; pockets(); if (held) equip(-1); practice.fanfare(); announce("Second Sun", "You’re back in the fight", 2.6);
      const at = [tidy(me.x), tidy(me.y + .5), tidy(me.z)]; trick.receive({ k: "pop", at, seen: 1 }); room.shout({ k: "pop", at, seen: 1 });
    }
    if (me.health <= 0) {
      me.fell = stormy === "fall"; me.burnt = stormy === "lava";
      if (hope()) {
        me.down = true; me.jab = 0; me.aided = null; reviving && help(null); me.bleed = 100; me.health = 1; equip(-1); bag.close(); gear.cancel(); practice.thud?.(true);
        room.shout({ k: "down", id: me.id, by: by || null }); fell(me, people.get(by));
      } else die(by);
    }
    vitals();
  }
  // Landing too hard hurts, whatever shield you have. Shallow water breaks the fall.
  function touchdown(speed) {
    const amount = R.fallHarm(speed); if (!amount || me.dead || !liftoff || over || me.mode !== "ground" || !wars && runner.ground < SEA - .4) return;
    sting("health"); fx.hit(chest(me), null, "health", false, 0, .62); hurtMe(amount, null, "fall");
  }
  const fell = (p, by) => { p.down = true; tell(by && by !== p ? called(by) + " knocked " + (p === me ? "you" : called(p)) : p === me ? "You were knocked" : called(p) + " is knocked", p === me || by === me); if (by === me) practice.note("knock"); if (p !== me && squads && p.team === me.team && !me.dead && !me.down) practice.note("warn"), announce(called(p) + " needs help", "Get to them and pick them up", 3); };
  // --- getting up again ---------------------------------------------------------
  const stimAt = () => kit.slots.findIndex((q) => q?.kind === "supply" && q.index === R.STIM);
  // Down is not out while a teammate is up, or somebody still has a stim.
  const hope = () => twist?.back !== "all" && (stimAt() >= 0 || mates().some((p) => !p.dead && (!p.down || p.stim)));
  // Someone starts or stops helping p up. Everyone hears about it.
  function aid(p, by, on, loud = true) { if (!p) return; p.aided = on ? { by, at: performance.now(), of: people.get(by)?.bot ? 6 : AID } : null; const who = people.get(by); if (who) who.aiding = on ? p.id : null; if (loud) room.shout({ k: "aid", id: p.id, by, on }); }
  function help(p) { if (reviving) aid(reviving.p, me.id, false); reviving = p ? { p, t: 0 } : null; if (p) aid(p, me.id, true); }
  const cared = (p) => p.jab > 0 ? { kind: "stim", k: min(1, p.jab / R.supplies[R.STIM].seconds) } : p.aided ? { kind: "aid", k: min(1, (performance.now() - p.aided.at) / 1000 / p.aided.of) } : null;
  function jab() { if (!me.down || me.dead) return false; if (me.jab) { me.jab = 0; jabStep = 0; } else if (stimAt() >= 0) { me.jab = .0001; jabStep = 0; } return true; }
  let jabStep = 0, criedAt = 0;
  function cry() { const now = performance.now(); if (now - criedAt < 2500) return; criedAt = now; room.shout({ k: "sos", id: me.id }); practice.note("ping"); announce("You called for help", "", 1.6); }
  function healUp(dt) {
    if (me.aided && performance.now() - me.aided.at > me.aided.of * 1000 + 1500) me.aided = null;
    if (me.jab) {
      const s = R.supplies[R.STIM], at = stimAt(); if (at < 0) return void (me.jab = 0); me.jab += dt; const k = min(1, me.jab / s.seconds); jabStep = practice.mend?.(s, k, jabStep) ?? 0; if (k > .47) glow.during(me, "health", k, dt * 1.6);
      if (k >= 1) { const q = kit.slots[at]; if (--q.n <= 0) kit.slots[at] = null; pockets(); stand(); room.shout({ k: "up", id: me.id }); }
    } else if (!me.aided) me.bleed -= dt * 2;
  }
  // How the body moves, for you and for everybody else.
  function limp(p, dt, avatar, pace) {
    const h = p.hurt ??= hurtState(), k = p.jab > 0 ? min(1, p.jab / R.supplies[R.STIM].seconds) : 0;
    if (k && !h.prop) { h.prop = remedy("stim"); h.prop.visible = false; } if (h.prop && h.prop.parent !== avatar.actor) avatar.actor.add(h.prop); if (h.prop && !k) h.prop.visible = false;
    return hurtStep(h, { down: p.down && !p.dead, stim: k, aided: !!p.aided, aiding: !!p.aiding && pace < .5 && !p.down, pace: pace / 1.15 }, dt);
  }
  // Kneel close to and facing whoever you help.
  function beside(p, a) { const q = p.aiding && people.get(p.aiding), w = p.hurt?.aid || 0; if (!q || !w) return; const dx = q.x - p.x, dz = q.z - p.z, d = hypot(dx, dz), turn = atan2(dx, dz) - a.rotation.y, near = clamp(d - .95, 0, .5) * w; a.rotation.y += atan2(sin(turn), cos(turn)) * w; if (d > .1) { a.position.x += dx / d * near; a.position.z += dz / d * near; } }
  const signs = helpSigns(scene), knocked = downedView(() => jab());
  const faceOf = (p) => portrait(p.bot ? styleOf(p)[0] : catalog.has(p.look?.[0]) ? p.look[0] : "ramirez");
  function killer() { const foe = people.get(me.hitBy); if (!foe || foe === me) return foeCard({ cause: me.burnt ? "The lava got you" : me.fell ? "You fell too far" : "The storm got you" }); const gun = items[foe.gun]; return foeCard({ name: called(foe), face: faceOf(foe), gun: gun?.name, icon: gun && "./gear/" + gun.id + ".png", life: foe.dead ? 0 : (foe.health || 0) + (foe.shield || 0), far: hypot(foe.x - me.x, foe.y - me.y, foe.z - me.z) }); }
  const farewell = badge("isleGone"); farewell.hidden = true;
  function stand() { me.down = false; me.jab = 0; me.aided = null; glow.burst(me, "health"); me.health = 30; me.shield = 0; announce("Back on your feet", "", 2.5); vitals(); }
  const empty = () => { for (const k in kit.ammo) kit.ammo[k] = 0; for (const k in kit.mats) kit.mats[k] = 0; };
  function die(by) {
    if (me.dead) return; bag.close(); if (!chart.hidden) map(); me.dead = true; me.down = false; me.jab = 0; me.aided = null; help(null); if (me.hurt?.prop) me.hurt.prop.visible = false; me.health = 0; farewell.replaceChildren(killer()); farewell.hidden = false; place = ranking();
    if (twist?.ladder) {} else if (twist?.keep) put([{ kind: "supply", index: 2, n: 2 }, { kind: "ammo", type: "medium", n: 30 }, R.mats("wood", 50)], me.x, me.z); else put([...kit.slots.map((_, i) => spill(i)), ...Object.entries(kit.ammo).filter(([, n]) => n).map(([type, n]) => ({ kind: "ammo", type, n })), ...Object.entries(kit.mats).filter(([, n]) => n).map(([k, n]) => R.mats(k, n))], me.x, me.z);
    if (!twist?.keep) empty(); pockets(); equip(-1); me.fell &&= !by; me.burnt &&= !by;
    room.shout({ k: "out", id: me.id, by: by || null, fell: !!me.fell, burnt: !!me.burnt }); game.record("deaths"); document.body.classList.add("fallen"); ended(me, people.get(by)); watching = by && people.get(by) && !people.get(by).dead ? by : null; vitals();
  }
  // --- coming back in ---------------------------------------------------------------
  const others = (p) => [...people.values()].some((q) => q !== p && q.team === p.team && !q.dead);
  const reboots = () => twist?.back === "all" || twist?.back === "squad" && zone().stage < M.REBOOTS;
  function count(p, by) {
    p.backAt = !p.left && !over && reboots() && (twist.back === "all" || others(p)) ? room.now() + twist.wait * 1000 : 0;
    // Every elimination brings your own team back sooner.
    if (twist?.back === "squad" && by && by !== p) for (const q of people.values()) if (q.dead && q.backAt && q.team === by.team) q.backAt -= 5000;
    if (!score || over) return; const rung = score.of(me), axe = by && (by === me ? gear.selected : by.gun ?? -1) < 0, slipped = score.add(p, by, axe);
    if (!twist.ladder) return;
    if (by && by !== p && by.bot) flock?.step(by.id, score.of(by)); if (slipped?.bot && flock) flock.step(slipped.id, score.of(slipped));
    if (score.of(me) > rung && !me.dead) { rise(); announce(score.of(me) >= M.TOP ? "Last step: your pickaxe" : items[M.gunAt(score.of(me))].name, score.of(me) >= M.TOP ? "One elimination with it wins the game" : "Step " + (score.of(me) + 1) + " of " + (M.TOP + 1), 2.2); }
    else if (slipped === me) announce("Knocked back a step", "Somebody got you with their pickaxe", 2.6);
  }
  // Gun Game: put the gun of your step in your hand.
  function rise() {
    const index = M.gunAt(score.of(me)); gear.cancel(); kit.slots.fill(null); for (const k in kit.ammo) kit.ammo[k] = 300;
    if (index >= 0) { kit.slots[0] = { kind: "gun", index }; kit.mags[index].ammo = kit.mags[index].capacity; } pockets(); equip(index); practice.note("take-gun");
    const r = R.use({ fill: 50 }, me.health, me.shield); if (r && !me.dead) { Object.assign(me, r); vitals(); glow.burst(me, "shield"); }
  }
  // Somewhere to come back: away from enemies, inside the circle and out of the lava.
  function arrival(p) {
    const z = zone(); let best = null, top = -Infinity;
    for (let n = 0; n < 14; n++) {
      const a = rand() * PI * 2, d = Math.sqrt(rand()) * min(z.r, 180) * (twist.ground ? .92 : .7), x = clamp(z.x + cos(a) * d, -LIMIT + 20, LIMIT - 20), q = clamp(z.z + sin(a) * d, -LIMIT + 20, LIMIT - 20), h = world.heightAt(x, q);
      if (h < SEA + .4 || twist.ground && world.around(x, q, 1).some((s) => !s.hidden && s.y1 > h + .3)) continue;
      let foe = 90, mate = 90; for (const o of people.values()) if (o !== p && !o.dead && !o.riding) { const far = hypot(o.x - x, o.z - q); if (o.team === p.team) mate = min(mate, far); else foe = min(foe, far); }
      const worth = foe - (size > 1 ? mate * .6 : 0); if (worth > top) { top = worth; best = { x: tidy(x), y: tidy(twist.ground ? h : h + 95), z: tidy(q) }; }
    }
    return best || { x: tidy(z.x), y: tidy(world.heightAt(z.x, z.z) + (twist.ground ? .1 : 95)), z: tidy(z.z) };
  }
  // Someone is in the match again, seen from every screen.
  function back(p, at) {
    if (p.leaving && p.avatar) fx.stop(p === me ? doll() : p.avatar); if (p === me && me.leaving) fx.stop(doll());
    Object.assign(p, { dead: false, down: false, gone: 0, backAt: 0, health: 100, shield: 50, guard: 0, jab: 0, aided: null, hitBy: null, fire: null, leaving: false, seenHealth: undefined, x: at.x, y: at.y, z: at.z, tx: at.x, ty: at.y, tz: at.z, ox: undefined, oz: undefined, sky: !twist?.ground, glide: false });
  }
  function reenter() {
    const at = arrival(me); back(me, at); document.body.classList.remove("fallen"); farewell.hidden = true; results.hidden = true; watching = null;
    Object.assign(me, { bleed: 100, fell: false, burnt: false, again: true, riding: false, canGlide: false, hop: false, opened: false, air: null, touch: 0, guard: twist.zero ? M.GUARD : 0, shield: twist.keep ? 100 : 50, mode: twist.ground ? "ground" : "dive", sunny: performance.now() + (twist.ground ? 2000 : 0) });
    put_(at.x, at.y, at.z); runner.grounded = !!twist.ground; runner.vy = twist.ground ? 0 : -3; runner.sky = null; runner.flung = false; runner.zest = 0; trick.clear();
    room.shout({ k: "back", id: me.id, at: [at.x, at.y, at.z] }); game.zoneSpawn = true;
    if (twist.ladder) rise(); else if (!twist.keep) {
      kit.slots.fill(null); [22, 4].forEach((index, i) => { kit.slots[i] = { kind: "gun", index }; kit.mags[index].ammo = kit.mags[index].capacity; }); kit.slots[2] = { kind: "supply", index: 2, n: 2 };
      Object.assign(kit.ammo, { light: 90, shells: 16 }); Object.assign(kit.mats, { wood: 100, brick: 50 });
    } else { for (const [k, n] of Object.entries({ medium: 120, shells: 24, light: 120, heavy: 12 })) kit.ammo[k] = max(kit.ammo[k], n); for (const k in kit.mats) kit.mats[k] = max(kit.mats[k], 150); for (const s of kit.slots) if (s?.kind === "gun" && !R.guns[s.index].gadget) kit.mags[s.index].ammo = kit.mags[s.index].capacity; }
    pockets(); vitals();
  }
  function returns() {
    if (!twist?.back || !liftoff || over) return;
    for (const p of people.values()) {
      if (!p.dead || !p.backAt || p.left) continue;
      // The whole team is down: nobody comes back.
      if (twist.back === "squad" && !others(p)) { p.backAt = 0; if (p === me && !me.leaving && results.hidden) finish(false); continue; }
      if (room.now() < p.backAt) continue;
      if (p === me) reenter();
      else if (p.bot && flock) { if (!flock.bots.has(p.id)) flock.add(p.id, p.name, p.team, p.i); const at = arrival(p); flock.rejoin(p.id, at, score?.of(p)); back(p, at); room.shout({ k: "back", id: p.id, at: [at.x, at.y, at.z] }); }
    }
  }
  // Everyone hears about an elimination exactly once.
  function ended(p, by) {
    if (p.gone !== "out") {
      count(p, by);
      p.gone = "out"; p.dead = true; p.down = false; p.jab = 0; p.aided = p.aiding = null; if (p.hurt?.prop) p.hurt.prop.visible = false;
      const cause = by && by !== p ? called(by) + " eliminated " + (p === me ? "you" : called(p)) : p.left ? called(p) + " left" : called(p) + (p.fell ? " fell too far" : p.burnt ? " touched the lava" : p === me ? " were lost to the storm" : " was lost to the storm");
      tell(cause, p === me || by === me);
      if (by === me && p !== me) { me.kills++; award(20, "Elimination"); game.record("kills"); practice.note("kill"); announce("Eliminated " + called(p), "+50 V-Bucks  ·  +100 XP", 2.6); } else if (by) by.kills = (by.kills || 0) + 1;
    }
    // Watch yourself go before the results come up.
    if (p === me) me.leaving = true, fx.eliminate(doll(), { x: me.x, y: me.y, z: me.z, yaw: runner.yaw, hurt: me.hurt }, { gear: gear.model, done() { me.leaving = false; farewell.hidden = true; if (!wars && results.hidden && me.dead && !me.backAt) finish(false); } });
    else if (p.avatar?.actor.visible && p.far < 160) { p.leaving = true; fx.eliminate(p.avatar, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, far: p.far, hurt: p.hurt }, { gear: p.model, done() { p.leaving = false; } }); }
    if (p === me || p.leaving) setTimeout(() => { for (const it of loose.values()) if (hypot(it.x - p.x, it.z - p.z) < 2.9 && abs(it.y - p.y) < 2 && performance.now() - it.born < 1500) fx.arrive(it.x, it.y, it.z); }, 320);
    if(late&&liftoff&&!over){
      const left=teamsLeft();
      const paid=left.has(me.team)&&R.placement(remaining,left.size);
      if(paid)award(paid,left.size===1?"Victory":"Top "+R.awards.filter(([rank])=>rank>=left.size).at(-1)[0]);
      hype.left(left.size);
      remaining=Math.min(remaining,left.size);
    }
    review();
  }
  let remaining=0,earned=0;
  const hype=late?scoreboard(corner):null;
  if(late){hype.set(game.earnArena(0),0);hype.left(crowdSize/size)}
  function award(n,why){
    if(!late||!n)return;
    earned+=n;
    hype.set(game.earnArena(n),earned);hype.pop(n,why);
  }
  const teamsLeft = () => new Set(alive().map((p) => p.team));
  const ranking = () => { const left = teamsLeft(); left.delete(me.team); return left.size + 1; };
  function review() {
    if (!liftoff || over || t() < 2) return;
    if (score) { if (room.host && room.state.won === undefined && score.winner !== null) room.setState({ ...room.state, won: score.winner }); return; }
    const left = teamsLeft(); if (left.size > 1) return;
    if(wars){
      if(room.host && !room.state.next) room.setState(roundResult(room.state,alive()[0]?.id,room.now()));
      return;
    }
    over = true; const won = left.has(me.team); if (won) place = 1; if (won && me.down) { stand(); room.shout({ k: "up", id: me.id }); } if (won && !me.dead) practice.note("win"); finish(won);
  }
  // Team Rumble and Gun Game end on points. The host says who won.
  function conclude() {
    over = true; const won = room.state.won === (twist.ladder ? me.id : me.team); gear.cancel(); bag.close(); if (!chart.hidden) map(); for (const p of people.values()) p.backAt = 0;
    if (me.leaving) fx.stop(doll()); farewell.hidden = true; place = won ? 1 : twist.ladder ? max(2, score.board(people.keys()).indexOf(me.id) + 1) : 2; if (won) practice.note("win");
    finish(won);
  }
  const outcome = (won) => { if (twist?.ladder) { const who = people.get(room.state.won); return won ? "You finished the whole list first" : (who ? called(who) + " finished the list first" : "Somebody else finished first") + " · you reached step " + min(M.TOP + 1, score.of(me) + 1); } return (won ? "Your team wins " : "The other team wins ") + max(score.get(0), score.get(1)) + " to " + min(score.get(0), score.get(1)); };
  function finish(won) {
    const button = (text, fn) => { const b = el("button", "", text); b.onclick = fn; return b; };
    const out = squads && !won && mates().some((p) => !p.dead) && !over;
    const spot_ = place || ranking(), foe = people.get(me.hitBy), stat = (n, text) => { const s = el("span"); el("b", "", String(n), s); el("i", "", text, s); return s; };
    const art = el("div", "art"); art.innerHTML = won ? victoryArt() : placeArt(spot_); art.setAttribute("role", "img"); art.setAttribute("aria-label", won ? "Number 1. Victory Royale" : "You placed number " + spot_);
    const stats = el("div", "stats"); stats.append(stat(me.kills, me.kills === 1 ? "Elimination" : "Eliminations"), stat(clock(max(0, (room.now() - began) / 1000)), "Survived"), stat(late?"+"+earned:won ? "+" + me.kills * 100 : crowdSize, late?"Arena points":won ? "XP earned" : "Players"));
    results.replaceChildren(art, el("small", "", score ? outcome(won) : won ? squads ? "Your " + crew + " is the last one standing" : "You are the last one standing" : out ? "Your " + crew + " is still in it" : foe && foe !== me ? "Better luck next time" : me.burnt ? "The lava got you" : "The storm got you"), ...(!won && foe && foe !== me && me.dead ? [killer()] : []), stats);
    const row = el("div", "choices", undefined, results);
    if (!won && !over && !score) row.append(button("Watch next", () => next(1)));
    row.append(button("Play again", async () => { try { sessionStorage.setItem("royale-again", game.mode); } catch {} await game.leave(); location.reload(); }), button("Back to lobby", async () => { await game.leave(); location.reload(); }));
    if (won && !me.dead && !score) row.append(button("Keep exploring", () => { results.hidden = true; }));
    banner.classList.remove("on"); results.hidden = false; results.classList.toggle("victory", won);
    if (document.pointerLockElement) document.exitPointerLock();
  }
  function next(step) {
    const list = alive().filter((p) => p !== me && !p.riding), mine = list.filter((p) => p.team === me.team), from = mine.length ? mine : list;
    if (from.length) watching = from[(from.findIndex((p) => p.id === watching) + step + from.length) % from.length].id;
  }
  addEventListener("keydown", (e) => { if (me.dead && e.code === "Space" && !e.repeat && !document.querySelector("dialog[open]")) { e.preventDefault(); next(1); } });

  // --- network ---------------------------------------------------------------------
  const fresh = new Map();
  const pieceKey = (d) => [d.type, d.x, round(d.y / H), d.z].join("_");
  // Your own builds and your team's can be edited, nobody else's.
  builds.owner = { id: () => String(me.id), mate: (id) => !!id && people.get(id)?.team === me.team };
  builds.listen((p, removed = false) => { const { type, x, y, z, dir, lane = 0, hp, wood, metal } = p; room.shout({ k: "piece", d: { type, x, y, z, dir, lane, by: p.by || undefined, hp: tidy(hp, 10), wood, metal: metal || undefined, mask: [...p.mask], removed } }); });
  room.on.message = (m, from) => {
    if(wars && (!liftoff || over || t()<0))return;
    if (m.t === "p") { if (from === room.hostId) birds(m.b); return; }
    const who = people.get(m.id), by = people.get(m.by);
    if (["pop", "toss", "rope", "plate", "lamp", "gust"].includes(m.k)) { const p = people.get(from); if (p && p !== me) { if (m.k === "toss" && throwKinds[m.id]) p.toss = { t: WIND - .05, kind: "lob" }; else if (m.k === "plate" || m.k === "lamp") p.toss = { t: 0, kind: "place" }; } trick.receive(m, p && p !== me ? () => p.dead ? null : new V(p.x, p.y + 1.1, p.z) : null); return; }
    // The last builds from the waiting island may still be on their way after liftoff.
    if (m.k === "piece" && liftoff && !wars && hypot(m.d?.x - camp.x, m.d?.z - camp.z) < 110) return;
    if (m.k === "piece") { try { builds.receive(m.d); } catch {} }
    else if (m.k === "chest") openChest(m.i, m.bot); else if (m.k === "tin") openTin(m.i);
    else if (m.k === "dent") { if (Array.isArray(m.rows)) for (const [id, hp] of m.rows.slice(0, 40)) { const u = world.units[id]; if (u && !u.gone && Number.isFinite(hp) && u.hp !== Infinity && hp < u.hp) { u.hp = max(0, hp); view.shake(id, .7, .7); if (u.hp <= 0) crumble(u, sin(id), cos(id)); } } }
    else if (m.k === "take") lift(m.id);
    else if (m.k === "drop" && Array.isArray(m.rows)) for (const r of m.rows.slice(0, 18)) lay(...r.slice(0, 5), true, Array.isArray(m.from) && m.from.length === 3 && m.from.every(Number.isFinite) ? m.from : null);
    else if (m.k === "hurt" && m.id === undefined) hurtMe(m.amount, m.by || from);
    else if (m.k === "hurt" && flock) { if (m.amount > 0 && m.amount < 400) flock.harm(m.id, m.amount, from); }
    else if (m.k === "down" && who && !who.dead && who !== me) fell(who, by);
    else if (m.k === "back" && who && who !== me && Array.isArray(m.at) && m.at.every(Number.isFinite)) back(who, { x: m.at[0], y: m.at[1], z: m.at[2] });
    else if (m.k === "score" && score && from === room.hostId && Array.isArray(m.rows)) { const was = score.of(me); score.load(m.rows.slice(0, 40)); if (twist.ladder && !me.dead && score.of(me) !== was) rise(); }
    else if (m.k === "out" && who && who !== me) { who.fell = m.fell === true; who.burnt = m.burnt === true; ended(who, by); }
    else if (m.k === "lift" && m.id === me.id && me.down) { stand(); room.shout({ k: "up", id: me.id }); }
    else if (m.k === "lift" && flock) { flock.raise(m.id); room.shout({ k: "up", id: m.id }); }
    else if (m.k === "up" && who) { who.down = false; who.jab = 0; who.aided = null; }
    else if (m.k === "aid" && who && by && by !== me) { if (who.team === by.team && (!m.on || who.down)) aid(who, by.id, !!m.on, false); }
    else if (m.k === "sos" && who && who.down && who !== me && who.team === me.team) { if (performance.now() - (who.cried || 0) > 2000) { who.cried = performance.now(); if (!me.dead) { practice.note("warn"); announce(called(who) + " is calling for help", round(hypot(who.x - me.x, who.z - me.z)) + " m away", 2.4); } } }
    else if (m.k === "mark" && squads && from !== me.id && people.get(from)?.team === me.team) marks.set(from, m.at, shade(from));
  };
  room.on.move = (id, a) => {
    if (id === me.id || liftoff && !people.has(id) || !a.slice(0, 10).every(Number.isFinite)) return;
    const p = person(id, -1); p.real = true;
    const f = a[9]; Object.assign(p, { tx: a[0], ty: a[1], tz: a[2], yaw: a[3], pitch: a[4], run: a[5], duck: a[6], health: a[7], shield: a[8], gun: Number.isInteger(a[10]) ? a[10] : -1, at: room.now() });
    p.building = !!(f & 1); p.aim = !!(f & 2); p.down = !!(f & 4) && !p.dead; p.sky = !!(f & 24); p.glide = !!(f & 16); p.riding = !!(f & 32); p.curing = (f >> 6 & 15) - 1; p.stim = !!(f & 1024); p.guard = (f >> 11 & 7) * 10;
    p.look = [a[11], a[12], a[13]]; p.ride = rideId(a[17]); p.emote = p.down || p.sky || p.dead ? null : fromWire(a[18], room.now(), p.emote); p.pose = Array.isArray(a[16]) && a[16].length === 13 && a[16].every(Number.isFinite) ? a[16] : null;
    if (p.swung !== undefined && a[15] !== p.swung) p.swing = true; p.swung = a[15];
    const s = a[14]; if (Array.isArray(s) && s.length === 7 && s.every(Number.isFinite) && s[0] !== p.lastShot && abs(room.now() - s[0]) < 1200) { p.lastShot = s[0]; if (liftoff && !items[p.gun]?.quiet) flock?.hear(p.id, p.x, p.z, p.team); p.fire = { from: new V(s[1], s[2], s[3]), to: new V(s[4], s[5], s[6]) }; }
    if (p.x === camp.x && p.y === H) { p.x = p.tx; p.y = p.ty; p.z = p.tz; }
  };
  function birds(rows) {
    if (!Array.isArray(rows) || flock) return;
    for (const a of rows) {
      if (!Array.isArray(a) || a.length < 14 || !a.every(Number.isFinite)) continue;
      const p = people.get("b" + a[0]); if (!p) continue; const f = a[7];
      if (p.at0 === undefined) { p.x = a[1]; p.y = a[2]; p.z = a[3]; } p.at0 = 1;
      Object.assign(p, { tx: a[1], ty: a[2], tz: a[3], yaw: a[4], health: a[5], shield: a[6], gun: a[8], speed: a[9], pitch: a[14] || 0, at: room.now() });
      p.down = !!(f & 1) && !p.dead; p.sky = !!(f & 2); p.glide = !!(f & 4); p.riding = !!(f & 8); p.aim = !!(f & 16); p.curing = (f >> 6 & 15) - 1; p.stim = !!(f & 1024); p.guard = (f >> 11 & 7) * 10;
      if (p.seq !== undefined && a[10] !== p.seq) { if (p.gun < 0) p.swing = true; else p.fire = { to: new V(a[11], a[12], a[13]) }; } p.seq = a[10];
    }
  }
  // --- movement gear -------------------------------------------------------------
  const found = { at: 1 }, tipOf = new V();
  const cast = (o, d, far) => {
      const c = world.ray(o.x, o.y, o.z, d.x, d.y, d.z, far, 1); let reach = c.distance < far ? c.distance : Infinity;
      if (builds.count) { found.at = 1; const wall = builds.between(o, { x: o.x + d.x * far, y: o.y + d.y * far, z: o.z + d.z * far }, found); if (wall) reach = min(reach, found.at * far); }
      return reach < Infinity ? { point: new V(o.x + d.x * reach, o.y + d.y * reach, o.z + d.z * reach) } : null;
  };
  const trick = gadgets({
    scene, runner, practice, send: (m) => room.shout(m), cast,
    launched() { me.canGlide = !wars; }, 
    popped(at, id, mine) { const how = flights[id]; if (how.boom) { if (mine) boom(at, how.boom); } else if (how.cure) mended(at, how.cure.reach, how.cure.fill, true); else flock?.shove(at); },
    warmed: (at, reach, fill) => mended(at, reach, fill),
    // Whoever a shell or an egg flies into, on the way from a to b.
    touch(a, b) {
      let best = null, far = a.distanceTo(b); const ray = new T.Ray(a, b.clone().sub(a).normalize()), box = new T.Box3(), at = new V();
      for (const p of people.values()) { if (p === me || p.dead || p.riding || liftoff && p.team === me.team || hypot(p.x - a.x, p.z - a.z) > 4) continue; const tall = tallOf(p); box.min.set(p.x - .42, p.y, p.z - .42); box.max.set(p.x + .42, p.y + tall, p.z + .42); if (box.containsPoint(a)) return a.clone(); if (ray.intersectBox(box, at) && at.distanceTo(a) < far) { far = at.distanceTo(a); best = at.clone(); } }
      return best;
    },
  });
  // Healing that reaches everyone around a spot. The host looks after the bots.
  function mended(at, reach, fill, loud) {
    flock?.mend(at, reach, fill); if (me.dead || me.down || me.mode === "ride" || hypot(me.x - at.x, me.y + 1 - at.y, me.z - at.z) >= reach) return;
    const was = me.health, r = R.use({ fill }, me.health, me.shield); if (!r) return; Object.assign(me, r); vitals(); if (loud) glow.burst(me, was < 100 ? "health" : "shield"); else glow.during(me, was < 100 ? "health" : "shield", 1, .16);
  }
  // Your own blast. Walls take it for whoever stands behind them.
  function boom(at, how) {
    const from = { x: at.x, y: at.y + .15, z: at.z }; let got = null;
    if (liftoff && !over) for (const p of people.values()) {
      if (p.dead || p.riding || p !== me && p.team === me.team) continue; const c = chest(p), d = max(0, hypot(c.x - at.x, c.y - at.y, c.z - at.z) - .45), n = punch(how, d); if (!n) continue;
      if (d > .8) { if (builds.count && builds.between(from, c)) continue; const w = { x: c.x - from.x, y: c.y - from.y, z: c.z - from.z }, l = hypot(w.x, w.y, w.z) || 1; if (world.ray(from.x, from.y, from.z, w.x / l, w.y / l, w.z / l, l, 1).distance < l - .5) continue; }
      if (p === me) { hurtMe(round(n * .5), me.id); continue; }
      const w = showHit(p, c, at, n), tone = toneOf(w); got ??= tone; fx.number(p.id, above(p), n, tone); hit(p, n, me.id);
    }
    for (const [p, d] of builds.within(at, how.reach * .8)) builds.harm(p, how.wreck * (1 - .55 * d / how.reach), at);
    const broken = new Set(); for (const s of [...world.around(at.x, at.z, how.reach * .5)]) { const u = world.units[s.u]; if (!u || u.gone || broken.has(u) || s.y1 < at.y - 1.5 || s.y0 > at.y + how.reach * .6) continue; broken.add(u); dent(u, how.wreck * .7, new V(at.x, at.y, at.z), { x: (s.x0 + s.x1) / 2 - at.x, y: 0, z: (s.z0 + s.z1) / 2 - at.z }, 6); if (broken.size > 5) break; }
    if (got) flag(got);
  }
  gear.onGadget = (item, origin, dir, muzzle) => !me.dead && !me.down && me.mode === "ground" && !runner.held && trick.fire(item.id, origin, dir, muzzle);
  // The top of whatever solid thing is in front of you, if there is room up there.
  const ledge = (p, dx, dz) => {
    let top = null;
    for (const h of [.55, 1, 1.45]) { const c = world.ray(p.x, p.y + h, p.z, dx, 0, dz, .62, 0); if (c.solid && c.distance < .62) { const y = world.topOf(c.solid, p.x + dx * (c.distance + .06), p.z + dz * (c.distance + .06)); if (top === null || y > top) top = y; } }
    if (top === null) return null;
    const to = { x: p.x + dx * .72, y: top + .3, z: p.z + dz * .72 };
    if (!world.clear(p.x, top + .3, p.z, to.x, to.y, to.z) || !world.clear(p.x, top + 1.3, p.z, to.x, top + 1.3, to.z) || !world.clear(p.x, p.y + 1, p.z, p.x, top + 1.35, p.z) || !world.clear(to.x, to.y, to.z, to.x, top + 1.4, to.z)) return null;
    if (builds.count && (builds.between({ x: p.x, y: p.y + .9, z: p.z }, { x: p.x, y: top + 1.3, z: p.z }) || builds.between({ x: p.x, y: top + .5, z: p.z }, { x: to.x, y: top + .5, z: to.z }))) return null;
    return top;
  };
  let shot = null, sentAt = 0, streamed = 0, round_ = 0;
  practice.onShot = (a, b) => { if (liftoff && !me.dead && !items[gear.selected]?.quiet) flock?.hear(me.id, me.x, me.z, me.team); shot = [room.now(), ...[...a.toArray(), ...b.toArray()].map((n) => tidy(n))]; };
  function publish(pitch, swings) {
    const now = performance.now(), r = runner;
    // Full speed only while someone real is close enough to notice.
    const watched = !room.local && [...people.values()].some((p) => p.real && p !== me && !p.gone && (p.dead || hypot(p.x - me.x, p.z - me.z) < 130));
    if (now - sentAt > (watched ? 90 : 320) && !room.local) {
      sentAt = now;
      const flags = (builds.active ? 1 : 0) | (gear.held && gear.focused ? 2 : 0) | (me.down ? 4 : 0) | (me.mode === "dive" ? 8 : 0) | (me.glide ? 16 : 0) | (me.mode === "ride" ? 32 : 0) | (healing && gear.held && gear.selected >= items.length ? (gear.selected - items.length + 1) << 6 : me.jab ? (R.STIM + 1) << 6 : 0) | (me.stim ? 1024 : 0) | round(me.guard / 10) << 11;
      room.update([tidy(me.x), tidy(me.y), tidy(me.z), tidy(r.emote?.face ?? me.yaw), tidy(pitch), tidy(r.run), tidy(r.duck), round(me.health), round(me.shield), flags, gear.held && gear.selected < items.length ? gear.selected : -1, wardrobe.skin, wardrobe.tool, wardrobe.pack,
        shot && room.now() - shot[0] < 400 ? shot : 0, swings, !watched ? 0 : [r.stride, r.frequency, r.gaitSpeed, r.stepX, r.stepZ, r.strafe, r.backpedal, r.gaitYaw, r.air, r.lift, r.vy, r.lean, r.phase].map((n) => tidy(n)), wardrobe.glider, ...(r.emote ? [toWire(r.emote, room.now())] : [])]);
    }
    if (flock && !room.local && now - streamed > 190) {
      streamed = now; round_++;
      const rows = []; for (const b of flock.bots.values()) if (!b.dead) { const s = b.shotAt || [0, 0, 0], f = (b.down ? 1 : 0) | (b.state === "dive" ? 2 : 0) | (b.glide ? 4 : 0) | (b.state === "ride" ? 8 : 0) | (b.state === "fight" ? 16 : 0) | (b.heal > 0 && b.remedy >= 0 ? (b.remedy + 1) << 6 : 0) | (b.bag[R.STIM] > 0 ? 1024 : 0) | round((b.guard || 0) / 10) << 11; rows.push([b.i, tidy(b.x), tidy(b.y), tidy(b.z), tidy(b.yaw), round(b.health), round(b.shield), f, b.gun, tidy(b.speed, 10), b.shots || 0, ...s.map((n) => tidy(n, 10)), tidy(b.pitch)]); }
      for (const p of people.values()) if (p.real && p !== me && !p.gone) {
        // Close bots go out five times a second, distant ones about once.
        const list = rows.filter((r) => round_ % 5 === r[0] % 5 || hypot(r[1] - p.x, r[3] - p.z) < 125); if (list.length) room.stream(p.id, { b: list });
      }
    }
  }

  // --- running the bots (host only) ---------------------------------------------------
  const zoneNow = () => wars ? zoneStorm(matchId,t()) : late?R.stormAt(rings,t(),R.lateStages):R.stormAt(rings, t() - path.seconds * .75, stages);
  const lava = () => twist?.lava && liftoff ? M.lavaAt(t()) : -Infinity;
  let cached = null, cachedAt = -1, frame = 0;
  const zone = () => { if (cachedAt !== frame) { cachedAt = frame; cached = rings ? zoneNow() : { x: 0, z: 0, r: 9999, next: { x: 0, z: 0, r: 9999 }, left: 999, harm: 0 }; } return cached; };
  const eye = (p, up = 1.15) => ({ x: p.x, y: p.y + up, z: p.z });
  function hit(p, amount, by) {
    if (p === me) return hurtMe(amount, by);
    if (p.bot) { if (flock) flock.harm(p.id, amount, by); else room.send(room.hostId, { k: "hurt", id: p.id, amount }); }
    else room.send(p.id, { k: "hurt", amount, by });
  }
  let raised = [];
  const hooks = {
    everyone: () => hooks.list, zone,
    lava, loot: (i) => loot.chest(i), spot: (b) => arrival(people.get(b.id) || me),
    unopened: (i) => full.has(i), open: (i, b) => { openChest(i, true); room.shout({ k: "chest", i, bot: 1 }); },
    loose: (x, z, r) => { const out = []; for (const it of loose.values()) if (abs(it.x - x) < r && abs(it.z - z) < r) out.push(it); return out; },
    grab: (id) => { const it = lift(id); if (it) room.shout({ k: "take", id }); return it; },
    blocked: (a, b) => builds.count ? builds.between({ x: a.x, y: a.y + .8, z: a.z }, b) : null,
    smash(b, piece, dt) { b.bash = (b.bash || 0) + dt; if (b.bash > .55) { b.bash = 0; b.swing = (b.swing || 0) + 1; b.shots = (b.shots || 0) + 1; people.get(b.id).swing = true; builds.harm(piece, 50, b); } },
    shoot(b, target, amount, landed, end) {
      b.shots = (b.shots || 0) + 1; const p = people.get(b.id), goal = people.get(target.id);
      if (!end) { p.swing = true; if (goal && !(builds.count && builds.between(eye(b), eye(goal, .95)))) hit(goal, amount, b.id); return; }
      const from = eye(b), found = { at: 1 }, wall = builds.count && builds.between(from, end, found);
      // The bullet's trail ends at the build it hits.
      if (wall) for (const k of ["x", "y", "z"]) end[k] = from[k] + (end[k] - from[k]) * found.at;
      b.shotAt = [end.x, end.y, end.z]; p.fire = { to: new V(end.x, end.y, end.z) };
      if (wall) builds.harm(wall, items[b.gun].damage * .6, b); else if (landed && goal && amount > 0) hit(goal, amount, b.id);
    },
    builds, deck: (x, z, reach) => builds.count ? builds.deck(x, z, reach) : -Infinity,
    // A bot puts up a piece. Only where somebody real is close enough to see it.
    put(b, d) {
      if (wars && (!liftoff || over || t() < 0) || ![...people.values()].some((p) => (p.real || p === me) && !p.sky && hypot(p.x - b.x, p.z - b.z) < 120)) return false;
      if (builds.forbidden(d) || world.around(d.x, d.z, 1.6).some((s) => !s.hidden && s.y1 > d.y + .5 && s.y0 < d.y + H)) return false;
      if (d.type === 2 && hooks.list.some((p) => p.id !== b.id && abs(p.x - d.x) < 2.3 && abs(p.z - d.z) < 2.3 && abs(p.y - d.y) < H)) return false;
      // Old bot builds make room for new ones, the ones out of sight first.
      raised = raised.filter((r) => builds.has(r));
      if (raised.length > (twist?.lava ? 340 : 240)) { let k = raised.findIndex((r) => r.y < lava() - 4 || hypot(r.x - me.x, r.z - me.z) > 50); if (k < 0) k = 0; const old = { ...raised.splice(k, 1)[0], removed: true }; builds.receive(old); room.shout({ k: "piece", d: old }); }
      if (builds.count > 600) return false;
      d.by = b.id; builds.receive(d); if (!builds.has(d)) return false; raised.push(d); room.shout({ k: "piece", d }); return true;
    },
    show(b, d) { builds.receive(d); room.shout({ k: "piece", d }); },
    // A bot throws a ball at its own feet to get away or to catch up.
    bounce(b) { const at = { x: b.x - sin(b.yaw) * .7, y: b.y + .15, z: b.z - cos(b.yaw) * .7 }; if ([...people.values()].some((p) => p.id !== b.id && !p.dead && hypot(p.x - b.x, p.z - b.z) < 7)) return false; trick.receive({ k: "pop", at: [at.x, at.y, at.z], seen: 1 }); room.shout({ k: "pop", at: [tidy(at.x), tidy(at.y), tidy(at.z)], seen: 1 }); return true; },
    revived(mate) { const p = people.get(mate.id); p.aided = null; p.jab = 0; if (p === me) { if (me.down) { stand(); room.shout({ k: "up", id: me.id }); } } else if (p.bot) { flock.raise(p.id); p.down = false; room.shout({ k: "up", id: p.id }); } else room.send(p.id, { k: "lift", id: p.id }); },
    down(b, by) { fell(people.get(b.id), people.get(by)); room.shout({ k: "down", id: b.id, by: by || null }); },
    out(b, by) {
      if (twist?.ladder) { room.shout({ k: "out", id: b.id, by: by || null }); return ended(people.get(b.id), people.get(by)); }
      // Everything they carried, and always some ammo, healing and materials.
      const own = R.guns[b.gun]?.ammo, kinds = Object.keys(R.ammoNames), spare = kinds[(b.i + matchId) % 4], bag = [];
      if (b.hops > 0) bag.push({ kind: "gun", index: R.GEAR, clip: b.hops });
      if (own) bag.push({ kind: "gun", index: b.gun }, { kind: "ammo", type: own, n: R.guns[b.gun].round });
      bag.push({ kind: "ammo", type: spare === own ? kinds[(b.i + matchId + 1) % 4] : spare, n: { light: 40, medium: 35, shells: 10, heavy: 6 }[spare === own ? kinds[(b.i + matchId + 1) % 4] : spare] });
      b.bag.forEach((n, index) => n && bag.push({ kind: "supply", index, n })); if (!b.bag.some(Boolean)) { const index = [0, 2, 1, 3][b.i % 4]; bag.push({ kind: "supply", index, n: R.supplies[index].give }); }
      bag.push(R.mats("wood", 60), R.mats(b.i % 3 ? "brick" : "metal", 30));
      // Where people come back again and again, they leave less behind each time.
      if (twist?.keep) { bag.splice(0, bag.length, { kind: "supply", index: 2, n: 2 }, { kind: "ammo", type: "medium", n: 30 }, R.mats("wood", 50)); const old = [...loose.values()].filter((it) => String(it.i).startsWith("b")); for (const it of old.slice(0, max(0, old.length - 90))) { lift(it.i); room.shout({ k: "take", id: it.i }); } }
      if (plain_) for (let i = bag.length - 1; i >= 0; i--) if (bag[i].kind === "mats") bag.splice(i, 1);
      const lot = twist?.back ? b.id + "-" + serial++ : b.id;
      toss(bag.map((item, k) => [lot + "-" + k, ...burst(b.x, b.y, b.z, k, bag.length), item]), [tidy(b.x), tidy(b.y), tidy(b.z)]);
      const fell = !by && !!b.fell, burnt = !by && !!b.burnt; people.get(b.id).fell = fell; people.get(b.id).burnt = burnt; room.shout({ k: "out", id: b.id, by: by || null, fell, burnt }); ended(people.get(b.id), people.get(by));
    },
  };
  function list() { hooks.list = [...people.values()].filter((p) => !p.dead && p.team >= 0); }
  function shepherd() {
    if (!room.host || flock) return;
    flock = herd(world, hooks, items, wars, twist); hooks.list = [];
    for (const p of people.values()) if (p.bot && !p.dead) { const b = flock.add(p.id, p.name, p.team, p.i); if (p.at0 !== undefined) { b.x = p.x; b.y = p.y; b.z = p.z; } else { p.x = b.x; p.y = b.y; p.z = b.z; } }
    if (liftoff) {
      // Taking over from a host who left: carry on from what everyone saw last.
      flock.start(matchId, path, lead);
      for (const b of flock.bots.values()) { const p = people.get(b.id); if (p.riding) continue; Object.assign(b, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, health: max(1, p.health), shield: p.shield, gun: p.gun, clip: 6, state: p.sky ? "dive" : "roam", glide: !!p.glide, down: p.down, bleed: 60 }); }
    }
  }
  const lead = (team) => [...people.values()].find((p) => p.team === team && p.real && !p.dead)?.id;
  function guide(dt) {
    if (!flock) return;
    for (const p of people.values()) if (p.bot && !p.dead && !flock.bots.has(p.id)) { const b = flock.add(p.id, p.name, p.team, p.i); p.x = b.x; p.y = b.y; p.z = b.z; }
    list(); if (over && score) return;
    if (liftoff && !wars) flock.ride(t(), R.shipAt(path, t()));
    for (let left = min(dt, 1.2); left > 0; left -= .05) flock.update(min(left, .05));
    for (const b of flock.bots.values()) {
      const p = people.get(b.id); if (!p) continue;
      Object.assign(p, { x: b.x, y: b.y, z: b.z, yaw: b.yaw, pitch: b.pitch, speed: b.speed, health: b.health, shield: b.shield, gun: b.gun, down: b.down, glide: b.glide, stim: b.bag[R.STIM] > 0, guard: b.guard || 0, sky: b.state === "dive" || b.state === "ride", riding: b.state === "ride", aim: b.state === "fight", dead: b.dead, vx: b.vx, vz: b.vz, aloft: !b.grounded });
    }
    for (const b of flock.bots.values()) {
      const p = people.get(b.id); if (!p) continue; b.helped = !!p.aided; const to = !b.dead && b.state === "help" && b.reviving > 0 ? b.helping : null;
      if ((p.aiding || null) !== to) { if (p.aiding) aid(people.get(p.aiding), p.id, false); if (to) aid(people.get(to), p.id, true); }
    }
    if (liftoff && !over) for (const p of people.values()) if (p.bot && p.down && !p.dead && !p.stim && !hooks.list.some((q) => q.team === p.team && q !== p && (!q.down || q.stim) && !q.dead)) flock.finish(flock.bots.get(p.id));
  }
  let stormTick = 0;
  function weather(dt) {
    if (!liftoff || over) return; stormTick += dt; if (stormTick < 1) return; stormTick = 0;
    const z = zone(); if (z.harm && (wars || t() > path.seconds)) {
      if (flock) for (const b of flock.bots.values()) if (!b.dead && b.state !== "ride" && b.state !== "dive" && !R.inside(z, b.x, b.z)) flock.harm(b.id, z.harm, null, true);
      if (!me.dead && me.mode === "ground" && !R.inside(z, me.x, me.z)) { hurtMe(z.harm, null, true); practice.note("storm"); }
    }
    for (const p of people.values()) if (p.real && p !== me && !p.dead && typeof p.gone === "number" && p.gone && room.now() - p.gone > 9000) { p.left = true; ended(p, null); }
    if (me.down && !hope()) die(me.hitBy);
  }

  // --- liftoff ------------------------------------------------------------------------
  const spawn = wars ? [bay(0).x,bay(0).z] : (() => { for (let n = 0; ; n++) { const x = camp.x + (rand() - .5) * 18, z = camp.z - 13 - rand() * 5; if (n > 40 || !world.around(x, z, .7).length) return [x, z]; } })();
  function put_(x, y, z) { runner.pos.set(x, y, z); runner.previous.copy(runner.pos); runner.ground = y; runner.vel.set(0, 0, 0); runner.vy = 0; runner.platform = null; runner.catchSurface = null; }
  { const p = { x: spawn[0], z: spawn[1] }, f = world.touch(p, wars?bay(0).y:8); put_(p.x, f.ground, p.z); Object.assign(me, { x: p.x, y: f.ground, z: p.z }); }
  builds.terrain = (r, before) => { const f = world.touch(r.pos, before.y, r.bodyHeight, r.grounded ? .46 : .3); r.overhead = f.roof; return f.ground; };
  builds.groundAt = (x, z) => world.heightAt(x, z);
  builds.anchor = (p) => p.y <= world.heightAt(p.x, p.z) + 2 || world.around(p.x, p.z, .3).some((s) => !s.hidden && abs(world.topOf(s, p.x, p.z) - p.y) < 1);
  // Building with a material you ran out of falls back to the next one.
  const stuffs = { wood: true, brick: false, metal: "metal" };
  builds.purse = () => Object.values(kit.mats).some((n) => n >= 10);
  builds.pay = (stuff) => {
    if(wars && (!liftoff || over || t()<0))return null;
    const own = Object.keys(stuffs).find((k) => stuffs[k] === stuff), k = [own, ...Object.keys(stuffs)].find((k) => kit.mats[k] >= 10);
    if (!k) { if (performance.now() > (kit.poor || 0)) { kit.poor = performance.now() + 2500; announce("Out of materials", liftoff ? "Swing your pickaxe at trees, rocks and walls" : "Swing your pickaxe at anything here", 2.4); } return null; }
    kit.mats[k] -= 10; pockets(); return stuffs[k];
  };
  let prime = () => {}, shelved = null, prepFrom = 0;
  // Draw every effect and one of each kind of loot and gun out of sight, once,
  // behind the loading screen, so the first fight never stutters.
  function shelve() {
    return shelved ??= (async () => {
      await stocked();
      const shelf = new T.Group(), show = (kind, rarity, model) => { const look = groundLook(kind, rarity).add(model); look.update(0); shelf.add(look.root); };
      for (const s of R.supplies) show("supply", s.rarity, trinket(s.id)); for (const k of Object.keys(R.ammoNames)) show("ammo", "Common", trinket(k)); for (const k of Object.keys(kit.mats)) show("mats", "Common", trinket(k));
      await Promise.allSettled(R.guns.map((_, index) => gunShape(index).then((s) => { show("gun", items[index].rarity, s.clone()); shelf.add(s.clone()); })));
      shelf.add(new T.Mesh(beam, shine));
      await stylist.ready(shelf);
      shelf.traverse((o) => { o.frustumCulled = false; }); shelf.position.y = -60; scene.add(shelf); prime(); shelf.removeFromParent();
    })().catch((error) => console.warn("Could not prepare the loot", error));
  }
  function launch() {
    liftoff = true; began = room.now(); matchId = room.state.id; if(late)({rings,path}=R.lateDrop(matchId));else ({ rings, path, stages } = M.planOf(twist, matchId));
    loot = M.lootOf(twist, matchId); if (score) score = M.scores(twist);
    const teams = room.state.teams || (wars ? zoneSeats(room.players()) : M.seatsOf(twist, room.players().slice(0,crowdSize), size));
    if(late||twist){
      if(!Object.hasOwn(teams,me.id)){room.close();location.reload();return}
      for(const p of [...people.values()])if(!Object.hasOwn(teams,p.id)){removeFighter(p);flock?.remove(p.id)}
    }
    for (const p of people.values()) { p.team = teams[p.id] ?? 900 + (p.i ?? 99); p.health = 100; p.shield = 0; p.down = p.dead = false; p.jab = 0; p.aided = p.aiding = null; }
    for (const id in teams) if (id.startsWith("b")) { const p = person(id, +id.slice(1)); p.team = teams[id]; }
    trick.clear(); me.canGlide = me.hop = false; runner.flung = false; runner.mantle = null;
    builds.reset(); full.clear(); tins.clear(); for (const it of [...loose.keys()]) lift(it);
    if (!twist?.bare) { for (const c of world.chests) if (R.chestThere(matchId, c)) full.add(c.i); for (const c of world.ammo) tins.add(c.i); }
    light(); runner.zest = 0; me.sunny = 0;
    view.stock(full, tins); if (!twist?.bare) for (const f of world.floorLoot) { const item = loot.floor(f.i); if (item) lay("f" + f.i, f.x, f.y, f.z, item, false); }
    Object.assign(me, { mode: "ride", riding: true, sky: true, health: 100, shield: 0, kills: 0, guard: twist?.zero ? M.GUARD : 0, backAt: 0, again: false }); kit.slots.fill(null); empty(); equip(-1); pockets(); vitals();
    if(armed){
      if(late)remaining=new Set(Object.values(teams)).size;
      if(late){hype.set(game.earnArena(0),earned);hype.left(remaining)}
      me.shield=100;
      R.lateGuns(matchId,me.id).forEach((index,i)=>{
        kit.slots[i]={kind:"gun",index};kit.mags[index].ammo=kit.mags[index].capacity;
      });
      kit.slots[3]={kind:"supply",index:2,n:3};
      // Something to get around with instead of a Med Kit. It differs per match.
      {const g=R.starterGear(matchId);kit.slots[4]={kind:"gun",index:g.index};kit.mags[g.index].ammo=g.clip}
      Object.assign(kit.ammo,{medium:180,shells:48,light:180,heavy:24});
      Object.assign(kit.mats,{wood:400,brick:300,metal:200});
      pockets();vitals();
    }
    if (flock) { for (const b of flock.bots.values()) b.team = people.get(b.id).team; flock.start(matchId, path, lead); }
    shelve();
    if(wars){
      room.joinable=false;
      const slot=teams[me.id];
      if(slot===undefined){room.close();location.reload();return}
      for(const p of [...people.values()]) {
        if(teams[p.id]===undefined){removeFighter(p);flock?.remove(p.id);continue}
        const start=bay(teams[p.id],room.state.round||1);
        Object.assign(p,start,{tx:start.x,ty:start.y,tz:start.z,leaving:false,gone:0,left:false,kills:0,hitBy:null,fire:null,sky:false,riding:false,shield:100,health:100,mode:"ground"});
        const b=flock?.bots.get(p.id);
        if(b) Object.assign(b,start,{state:"roam",health:100,shield:100,gun:0,clip:22,clips:{},grounded:true,
          // The same guns everyone gets, a steady hand, and time to run out of the box.
          kit:[0,3+matchId%4,1+matchId%2],hops:2,push:null,soft:false,skill:.36+(b.i*37%38)/100,fresh:7,lost:0,veer:0,bag:[2,1,0,0],target:null,hitBy:null,alert:0,wallAt:0,boxAt:0,hand:null,through:null,last:null,heard:null,mats:600,
          goal:null,trail:null,aim:null,vy:0,vx:0,vz:0,yaw:0,home:{x:0,z:0}});
      }
      put_(me.x,me.y,me.z);
      runner.yaw=0;game.zoneSpawn=true;
      runner.grounded=true;
      const guns=[0,3+matchId%4,1+matchId%2];
      guns.forEach((index,i)=>{kit.slots[i]={kind:"gun",index};kit.mags[index].ammo=kit.mags[index].capacity});
      kit.slots[3]={kind:"supply",index:2,n:3};
      {const g=R.starterGear(matchId);kit.slots[4]={kind:"gun",index:g.index};kit.mags[g.index].ammo=g.clip}
      Object.assign(kit.ammo,{medium:180,shells:48,light:180});
      Object.assign(kit.mats,{wood:300,brick:200,metal:100});
      pockets();equip(0);vitals();squad();
      view.gates(false);
      return;
    }
    room.joinable = false; hud?.start();
    if (twist?.ground) {
      // Gun Game skips the bus: everyone stands in town with their first gun.
      const at = arrival(me); Object.assign(me, { mode: "ground", riding: false, sky: false, shield: 50, sunny: performance.now() + 2500 }); put_(at.x, at.y, at.z); runner.grounded = true; view.liner.visible = false; view.bus.clouds.visible = false; rise(); veil(false); game.zoneSpawn = true;
      for (const b of flock?.bots.values() || []) Object.assign(people.get(b.id), { x: b.x, y: b.y, z: b.z }); announce("Gun Game", "Every elimination gives you the next gun", 4); return;
    }
    announce("The battle bus is off", armed?path.poi.name+" · Loadout ready":"Open the map and pick a place to land", 4); view.liner.visible = true; squad();
    flightAt = null; aboard = Infinity; view.bus.route(path, path.poi ? path.poi.level * H : 20); veil(false);
    { const s = R.shipAt(path, flight(0)); put_(s.x, s.y, s.z); }
  }
  room.joinable = !room.local;

  // --- falling, gliding, crawling --------------------------------------------------------
  // Someone may ride a glider that was published after this page opened.
  function rideId(id) { if (isGlider(id)) return id; if (/^made-[a-z-]{1,27}$/.test(id)) restock().catch(() => {}); return "default-glider"; }
  // Everyone's glider loads when they first need it. Until then they just fall.
  function wingOf(p, id, host) {
    if (p.wingId !== id) { p.wingId = id; p.wing?.dispose(); p.wing = null; glider(loader, id).then((w) => { if (p.wingId === id) p.wing = w; }).catch((e) => { p.wingId = ""; console.warn("Glider failed to load", id, e); }); }
    if (p.wing && p.wing.root.parent !== host) host.add(p.wing.root); return p.wing;
  }
  const rideOf = (p) => p === me ? wardrobe.glider : p.bot ? ["default-glider", "og-glider", "default-glider", "chicken-glider", "og-glider", "cerberus-glider", "og-glider"][(p.i + room.state.id) % 7] : p.ride || "default-glider";
  // Move someone's fall along. air.mjs has the physics, motion.mjs the pose.
  function fall(p, dt, o, host) { const s = p.air ??= airborne(); s.hold = wingOf(p, rideOf(p), host); return drift(s, dt, { glide: !!p.glide, ...o }); }
  // After landing the glider folds itself away above your head.
  function pack(p, t, dt) { const s = p.air; if (!s) return; s.open = max(0, s.open - dt / .3); s.hold?.pose(t, s.open, 0); if (!s.open) p.air = null; }
  let jumpWas = false;
  // The bus flies on its own steady clock. Asking the real one several times a
  // frame makes everything on board tremble.
  let flightAt = null, aboard = Infinity;
  function flight(dt) { const now = t(), ahead = flightAt + dt; return flightAt = flightAt === null || abs(now - ahead) > .4 ? now : ahead + (now - ahead) * min(1, dt * 1.5); }
  // A white flash carries you from the island to the sky.
  const flash = wars ? null : badge("busFlash"); let veilOn = 0, veiled = false;
  function veil(on) { if (on) veiled = true; else { veiled = false; veilOn = 1.12; } }
  function flare(dt) { if (!flash) return; veilOn = veiled ? min(1, veilOn + dt / .36) : max(0, veilOn - dt / .85); const seen = min(1, veilOn); if (seen || flash.style.opacity !== "0") { flash.hidden = !seen; flash.style.opacity = seen * seen; } }
  // Before liftoff the bus is tied up at the Skydock. It fires up, rises and turns away.
  const slip = wars ? null : world.extras.find((e) => e.kind === "berth");
  function moor(now, dt) {
    const left = -t(), up = clamp((4.2 - left) / 4.2), rise = up * up * (3 - 2 * up) * up; view.liner.visible = true; slip.solid.open = up > 0;
    view.liner.position.set(camp.x + berth.x + rise * 26, H + berth.deck + 3.3 + rise * 44, camp.z + berth.z); view.liner.rotation.y = berth.yaw - rise * .35;
    view.countdown(left > 90 ? null : max(0, Math.ceil(left))); view.bus.update(now / 1000, dt, left < 6 ? 1 : .12); if (left < .4) veil(true);
  }
  // Nobody to wait for offline, so you may leave early.
  if (room.local && !wars) addEventListener("keydown", (e) => { if (e.code === "Enter" && !e.repeat && !liftoff && t() < -6 && !document.querySelector("dialog[open]")) room.shift((-t() - 5.5) * -1000); });
  function motion(dt, input, r) {
    if(wars && (!liftoff || over)){r.t+=dt;return true;}
    const tap = input.jump && !jumpWas; jumpWas = input.jump;
    if (me.mode === "ride") {
      const s = R.shipAt(path, flight(dt)); r.previous.copy(r.pos); r.pos.set(s.x, s.y, s.z); r.yaw = input.yaw; r.t += dt; r.grounded = false;
      if (t() > R.ship.doors && (tap || t() >= path.seconds * R.ship.last)) { me.mode = "dive"; me.riding = false; me.glide = false; put_(s.x, s.y - 4, s.z); r.vel.set(path.dx * 20, 0, path.dz * 20); r.vy = -3; view.bus.kick(1.4); announce("", "", .1); }
      return true;
    }
    if (me.mode === "dive") {
      r.previous.copy(r.pos); r.t += dt; const high = r.pos.y - max(SEA, world.heightAt(r.pos.x, r.pos.z));
      if (high < 46) me.glide = true; else if (tap) me.glide = !me.glide; if (me.glide && !me.opened) { me.opened = true; practice.note("glide"); } else if (!me.glide) { if (me.opened) practice.note("fold"); me.opened = false; }
      const n = max(1, hypot(input.x, input.z)), x = input.x / n, z = input.z / n, steep = me.glide ? 0 : clamp(lastPitch / 1.05);
      me.push = z; me.turn = -x;
      const top = me.glide ? 14.5 : 23 - steep * 9, drift = !x && !z ? 5 : top, fx = !x && !z ? 0 : x, fz = !x && !z ? 1 : z;
      let gx = (cos(input.yaw) * fx + sin(input.yaw) * fz) * drift, gz = (cos(input.yaw) * fz - sin(input.yaw) * fx) * drift, k = 1 - Math.exp(-dt * 2.6);
      if(armed&&!me.again&&!x&&!z){
        gx=clamp((path.poi.x-r.pos.x)*.5,-8,8);
        gz=clamp((path.poi.z-r.pos.z)*.5,-8,8);
      }
      r.vel.x += (gx - r.vel.x) * k; r.vel.z += (gz - r.vel.z) * k; r.vy += ((me.glide ? -6.4 : -25 - steep * 17) - r.vy) * (1 - Math.exp(-dt * 3));
      const foot = r.pos.y; r.pos.x = clamp(r.pos.x + r.vel.x * dt, -LIMIT, LIMIT); r.pos.z = clamp(r.pos.z + r.vel.z * dt, -LIMIT, LIMIT); r.pos.y += r.vy * dt;
      const f = world.touch(r.pos, foot, 1.4, .3); r.ground = f.ground; r.grounded = false; r.air = 1; r.stride = r.gaitSpeed = r.stepX = r.stepZ = 0; r.speed = hypot(r.vel.x, r.vel.z); r.label = me.glide ? "Gliding" : "Falling";
      r.yaw += atan2(sin(input.yaw - r.yaw), cos(input.yaw - r.yaw)) * (1 - Math.exp(-dt * 9)); r.lean = clamp(-x * .4, -.4, .4);
      if (r.pos.y <= f.ground) { r.pos.y = f.ground; r.vy = 0; r.grounded = true; r.land = .25; r.lean = 0; me.touch = 1; me.last = r.sky ? { ...r.sky, fade: .999 } : null; r.sky = me.last; r.vel.multiplyScalar(.3); me.mode = "ground"; me.sky = me.glide = me.opened = false; for (let i = 0; i < 7; i++) rubble.puff(r.pos.x + (rand() - .5), f.ground + .1, r.pos.z + (rand() - .5), .22 + rand() * .2); practice.thud(true); if(me.hop)me.hop=false;else{if(armed||me.again)equip(kit.slots[0]?.index??-1); announce(near(r.pos.x, r.pos.z), twist?.lava?"The lava is coming. Get up high":me.again?"You’re back in":armed?"Stay inside the storm circle":"Find a weapon", 3);} }
      return true;
    }
    runner.held = me.down || me.dead || over;
    if (r.grounded) me.canGlide = false;
    // A launch plate throws you high enough to open the glider again.
    else if (me.canGlide && tap && r.vy < 14 && r.pos.y - max(SEA, world.heightAt(r.pos.x, r.pos.z)) > 4) { me.canGlide = false; me.hop = true; me.mode = "dive"; me.sky = me.glide = true; me.opened = true; r.flung = false; practice.note("glide"); return true; }
    if (!me.down && !gear.using && !trick.roped && mantle(r, input, dt, ledge)) return true;
    trick.drive(dt, tap);
    if (me.down) { input.low = true; input.fast = false; input.jump = false; input.x *= .45; input.z *= .45; if (me.jab || me.aided) input.x = input.z = 0; }
    if (r.ground < SEA - .4 && r.pos.y < .5 || gear.using) { input.slow = true; input.fast = false; }
    return false;
  }
  const near = (x, z) => places.find((p) => hypot(p.x - x, p.z - z) < p.r * 1.25)?.name || "Stormwake";
  // Runs after the camera has moved, so leaning over never shakes the view.
  function settle(d, dt) {
    const a = d.actor; rush.visible = me.mode === "dive";
    if (me.mode === "dive") practice.air?.(min(1, hypot(runner.vel.x, runner.vy, runner.vel.z) / 48), runner.sky?.open ?? Number(me.glide)); else if (me.mode === "ride") practice.air?.(.2, 0);
    if (me.mode === "dive") {
      const s = runner.sky = fall(me, dt, { steep: clamp(lastPitch / 1.05), push: me.push || 0, lean: runner.lean }, a); tip(a, s, runner.yaw, runner.t); s.hold?.pose(runner.t, s.open, s.bank);
      rush.material.opacity = .42 - .27 * s.open; streaks(a.position, dt, s.steep);
      me.tipX = a.rotation.x; me.tipZ = a.rotation.z;
    } else {
      pack(me, runner.t, dt); me.touch = max(0, (me.touch || 0) - dt / .32); const left = me.touch * me.touch * (3 - 2 * me.touch);
      runner.sky = left && me.last ? Object.assign(me.last, { fade: min(.999, left) }) : null;
      a.rotation.x = (me.tipX || 0) * left; a.rotation.z = (me.tipZ || 0) * left; beside(me, a);
    }
  }
  // Thin white lines that race past while you fall.
  const rushAt = Array.from({ length: 34 }, () => [rand() * PI * 2, 1.6 + rand() * 5, rand() * 14 - 7, .5 + rand()]), rush = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(new Float32Array(34 * 6), 3)), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .42, depthWrite: false, fog: false }));
  rush.frustumCulled = false; rush.visible = false; scene.add(rush);
  function streaks(p, dt, steep) {
    const at = rush.geometry.attributes.position, v = new V(runner.vel.x, runner.vy, runner.vel.z), pace = v.length(); v.normalize();
    rushAt.forEach((s, i) => {
      s[2] -= dt * (26 + pace * .7); if (s[2] < -7) { s[2] = 7; s[0] = rand() * PI * 2; }
      const x = p.x + cos(s[0]) * s[1] + v.x * s[2], y = p.y + .8 + v.y * s[2], z = p.z + sin(s[0]) * s[1] + v.z * s[2], l = s[3] * (.8 + steep * 1.3);
      at.setXYZ(i * 2, x, y, z); at.setXYZ(i * 2 + 1, x - v.x * l, y - v.y * l, z - v.z * l);
    }); at.needsUpdate = true;
  }

  // --- using things ------------------------------------------------------------------------
  let focus = null;
  function look() {
    focus = null; if (me.dead || me.down || me.mode !== "ground") return;
    let best = 9; const fx = sin(me.yaw), fz = cos(me.yaw);
    const weigh = (x, y, z, reach, make) => { const dx = x - me.x, dz = z - me.z, d = hypot(dx, dz); if (d > reach || abs(y - me.y) > 1.7) return; const s = d - (dx * fx + dz * fz) / max(d, .2) * .7; if (s < best) { best = s; focus = Object.assign({ x, y, z, high: .5 }, make()); } };
    if (squads) for (const p of mates()) if (p.down && !p.dead) weigh(p.x, p.y, p.z, 2.3, () => ({ kind: "mate", p, verb: "Revive", name: called(p) }));
    for (const c of world.chests) if (full.has(c.i) && abs(c.x - me.x) < 3) weigh(c.x, c.y, c.z, 2.3, () => ({ kind: "chest", c, verb: "Open", name: R.starChest(matchId, c.i) ? "Star Chest" : "Chest", rarity: R.starChest(matchId, c.i) ? "Mythic" : undefined, high: .75 }));
    for (const c of world.ammo) if (tins.has(c.i) && abs(c.x - me.x) < 3) weigh(c.x, c.y, c.z, 2.2, () => ({ kind: "tin", c, verb: "Open", name: "Ammo box" }));
    for (const it of loose.values()) {
      if (abs(it.x - me.x) > 2 || abs(it.z - me.z) > 2 || abs(it.y - me.y) > 1.7) continue;
      // Ammo and materials hop into your pockets when you walk over them.
      if (it.left) { if (hypot(it.x - me.x, it.z - me.z) > 1.8) it.left = false; else if (it.item.kind === "ammo" || it.item.kind === "mats") continue; }
      if (it.item.kind === "ammo" || it.item.kind === "mats") { if (hypot(it.x - me.x, it.z - me.z) < 1.5 && performance.now() - it.born > FLIGHT) { const item = gather(it.i); room.shout({ k: "take", id: it.i }); pocket(item); practice.note(item.kind === "ammo" ? "take-ammo" : "take-" + (R.matOf(item) || "wood")); tell("+" + item.n + " " + label(item), true); } continue; }
      const item = it.item, dup = item.kind === "gun" && kit.slots.some((q) => q?.kind === "gun" && q.index === item.index), packed = !dup && !kit.slots.includes(null) && !(item.kind === "supply" && kit.slots.some((q) => q?.kind === "supply" && q.index === item.index));
      if (it.from) continue;
      weigh(it.x, it.y, it.z, 2, () => ({ kind: "item", it, verb: dup ? item.kind === "gun" && spare(item.index) ? "Pick up" : "Take ammo" : packed ? "Swap" : "Pick up", name: label(item), rarity: item.kind === "gun" ? items[item.index].rarity : R.supplies[item.index].rarity, icon: item.kind === "gun" && !spare(item.index) ? iconOf(R.guns[item.index].ammo) : "", count: item.kind === "gun" ? item.clip ?? R.guns[item.index].clip ?? kit.mags[item.index].capacity : item.n > 1 ? item.n : "" }));
    }
  }
  function interact() {
    if (me.down) return jab();
    if (!focus) return false; const f = focus;
    if (f.kind === "chest") { openChest(f.c.i); room.shout({ k: "chest", i: f.c.i }); }
    else if (f.kind === "tin") { openTin(f.c.i); room.shout({ k: "tin", i: f.c.i }); }
    else if (f.kind === "mate") { if (!reviving) help(f.p); }
    else { const item = loose.get(f.it.i)?.item; if (item && pocket(item)) { lift(f.it.i); room.shout({ k: "take", id: f.it.i }); practice.note(item.kind === "gun" ? "take-gun" : "take-item"); } }
    focus = null; return true;
  }
  function discard() { const at = inHand(); if (at < 0) return; drop("slot", at, Infinity); }
  // Throw out some of one thing. Dropping a whole slot puts it out of your hand.
  function drop(kind, id, n) {
    if (me.dead || me.down) return; let item;
    if (kind === "slot") {
      const s = kit.slots[id]; if (!s) return;
      if (s.kind === "supply" && n < s.n) { s.n -= n; item = { kind: "supply", index: s.index, n }; }
      else { const held = inHand() === id; item = spill(id); if (held) equip(-1); }
    } else { const from = kind === "ammo" ? kit.ammo : kit.mats, k = min(n, from[id]); if (!k) return; from[id] -= k; item = kind === "ammo" ? { kind: "ammo", type: id, n: k } : R.mats(id, k); }
    // Throw things in a fan, so a few in a row don't land in one pile.
    const a = me.yaw + [0, .5, -.5, 1, -1, 1.5, -1.5][serial % 7]; put([item], me.x + sin(a) * 1.35, me.z + cos(a) * 1.35); practice.note("drop"); pockets();
  }
  let onPanel = () => {}, bagKey = (code) => code === "Tab";
  bag = inventory({ kit, items, rules: R, drop, panel: (on) => onPanel(on), closeKey: (code) => bagKey(code), equip, move(a, b) { [kit.slots[a], kit.slots[b]] = [kit.slots[b], kit.slots[a]]; pockets(); } });

  // Markers: one each, seen by your squad in the world and on every map.
  const tones = ["#ffd84a", "#4fd2ff", "#ff82d4", "#92f06a"], shade = (id) => tones[max(0, [me, ...mates()].map((p) => p.id).sort().indexOf(id)) % 4];
  const pals = crewView(squadBox, document.querySelector("#compass"));
  const marks = markers(scene, document.querySelector("#compass"));
  function mark(at) { marks.set(me.id, at, shade(me.id)); if (liftoff && squads) room.shout({ k: "mark", at }); if (at) practice.note("ping"); }
  function ping(camera) {
    if (me.dead) return; if (me.down) return void (squads && cry()); const d = camera.getWorldDirection(new V()), o = camera.position, c = world.ray(o.x, o.y, o.z, d.x, d.y, d.z, 700, 2); if (!(c.distance < 699)) return;
    const x = o.x + d.x * c.distance, y = o.y + d.y * c.distance, z = o.z + d.z * c.distance, old = marks.get(me.id);
    if (old && hypot(old.x - x, old.z - z) < max(2.5, c.distance * .04)) return mark(null);
    let name = ""; for (const it of loose.values()) if (hypot(it.x - x, it.z - z) < 1.1 && abs(it.y - y) < 1.4) { name = label(it.item); break; }
    mark([tidy(x), tidy(y), tidy(z), name]);
  }
  big.onpointerdown = (e) => {
    const b = big.getBoundingClientRect(), span = side - 60, x = (.5 - (e.clientX - b.left) / b.width) * span, z = (.5 - (e.clientY - b.top) / b.height) * span; e.preventDefault(); drawnAt = 0;
    const old = marks.get(me.id); mark(e.button === 2 || old && hypot(old.x - x, old.z - z) < 14 ? null : [tidy(x), tidy(max(SEA, world.heightAt(x, z))), tidy(z), ""]);
  };
  chart.oncontextmenu = (e) => e.preventDefault();
  function map() { if (me.dead) return; bag.close(); chart.hidden = !chart.hidden; drawnAt = 0; onPanel(!chart.hidden); }
  addEventListener("keydown", (e) => { if (!chart.hidden && (e.code === "Escape" || e.code === "Tab") && !document.querySelector("dialog[open]")) { e.preventDefault(); e.stopImmediatePropagation(); map(); } }, true);
  // --- breaking the island ---
  const ruins = [], dents = new Map(); let dentAt = 0;
  // A unit is finished: take it out of the world, show it and drop whatever
  // it was holding up a moment later.
  function crumble(u, dx = 0, dz = 1, n = 1) {
    if (u.gone) return; const next = world.fell(u.id), tree = view.vanish(u.id), far = u.solids[0] ? hypot(u.solids[0].x0 - me.x, u.solids[0].z0 - me.z) : 999;
    if (far < 130 && u.solids.length) { if (tree) rubble.topple(tree, u, dx, dz); else rubble.shatter(u, n); if (far < 60 && n > .3) practice.crack(u.stuff, far); }
    for (const id of next) ruins.push({ u: world.units[id], at: performance.now() + 90 + rand() * 260, dx, dz });
    builds.stir(); if (u.solids.length) lower(u);
  }
  function settleRuins(now) {
    if (dents.size && now > dentAt) { dentAt = now + 110; room.shout({ k: "dent", rows: [...dents] }); dents.clear(); }
    let heavy = 0; for (let i = 0; i < ruins.length; i++) if (ruins[i].at <= now) { const [q] = ruins.splice(i--, 1); crumble(q.u, q.dx, q.dz, heavy++ < 5 ? .6 : .2); if (heavy > 40) break; }
  }
  // Chests, boxes and loot that stood on it fall to whatever is below.
  function lower(u) {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, y = -1e9; for (const s of u.solids) { x0 = min(x0, s.x0); x1 = max(x1, s.x1); z0 = min(z0, s.z0); z1 = max(z1, s.z1); y = max(y, s.y1); }
    const over = (p) => p.x > x0 - .6 && p.x < x1 + .6 && p.z > z0 - .6 && p.z < z1 + .6 && p.y > y - 4 && p.y < y + 2;
    for (const c of world.chests) if (over(c)) c.y = world.floorAt(c.x, c.z, c.y);
    for (const c of world.ammo) if (over(c)) { c.y = world.floorAt(c.x, c.z, c.y); view.moveTin(c.i, tins.has(c.i)); }
    for (const it of loose.values()) if (over(it)) { const floor_ = world.floorAt(it.x, it.z, it.y); if (floor_ < it.y - .05) { if (it.mesh && !it.from) { it.from = [it.x, it.y, it.z]; it.born = performance.now(); } it.y = floor_; } }
  }
  // Take health off part of the island and tell everyone else.
  function dent(u, amount, p, d, n) {
    if (!u || u.gone || u.hp === Infinity) return false; u.hp = max(0, u.hp - amount); dents.set(u.id, tidy(u.hp, 10)); rubble.health(u, u.hp > 0 ? 1.8 : .45);
    const l = hypot(d.x, d.z) || 1; rubble.chips(p, { x: -d.x / l, z: -d.z / l }, u, n); view.shake(u.id, d.x / l, d.z / l, n > 5 ? 1 : .5);
    if (u.hp <= 0) crumble(u, d.x / l, d.z / l); return true;
  }
  // What the pickaxe would hit: whatever the crosshair is on within reach,
  // or else whatever is right in front of you.
  const gaze = new V(), blow = { u: null, solid: null, p: new V(), d: new V() };
  function reachFor(camera) {
    blow.solid = blow.u = null; camera.getWorldDirection(gaze); const o = camera.position, back = hypot(o.x - me.x, o.y - me.y - 1, o.z - me.z);
    const take = (c, x, y, z, d) => { blow.p.set(x + d.x * c.distance, y + d.y * c.distance, z + d.z * c.distance); if (!c.solid || hypot(blow.p.x - me.x, blow.p.z - me.z) > 2.35 || abs(blow.p.y - me.y - 1) > 2.2) return false; blow.solid = c.solid; blow.u = world.units[c.solid.u] || null; blow.d.copy(d); return true; };
    if (take(world.ray(o.x, o.y, o.z, gaze.x, gaze.y, gaze.z, back + 3, 0), o.x, o.y, o.z, gaze)) return blow;
    // A swing is wide: aiming through a window still catches its frame.
    const down = clamp(lastPitch, -.6, .9); for (const [a, b] of [[0, 0], [0, .42], [.35, .1], [-.35, .1], [0, -.45], [.7, .1], [-.7, .1]]) { const p = down + b, w = me.yaw + a, d = { x: sin(w) * cos(p), y: -sin(p), z: cos(w) * cos(p) }; if (take(world.ray(me.x, me.y + 1, me.z, d.x, d.y, d.z, 2.1, 0), me.x, me.y + 1, me.z, d)) return blow; } return null;
  }
  // Pickaxe: break the island for materials, or hit whoever is in front of you.
  // On your own feet: on the waiting island, or after landing.
  const afoot = () => me.mode === "ground" || me.mode === "camp" && !wars;
  let swungAt = 9, lastPitch = 0, streak = 0;
  function chop(camera) {
    const d = doll(), s = d.swinging ? d.swingTime : 9; const now = s >= .24 && swungAt < .24 && s < 9; swungAt = s; if (!afoot() || me.down) return;
    if (!now) { if (gear.selected < 0 && !builds.active && frame % 6 === 0) { const b = reachFor(camera); if (b?.u && b.u.hp < b.u.max) rubble.health(b.u, .3); } return; }
    const dx = sin(me.yaw), dz = cos(me.yaw);
    if (liftoff) for (const p of people.values()) if (p !== me && !p.dead && p.team !== me.team && hypot(p.x + 0 - me.x - dx, p.z - me.z - dz) < 1.15 && abs(p.y - me.y) < 1.4) { const w = showHit(p, chest(p).add(new V(-dx * .3, .1, -dz * .3)), me, 20), tone = toneOf(w); fx.number(p.id, above(p), 20, tone); hit(p, 20, me.id); flag(tone); return practice.strike("body", chest(p)); }
    const b = reachFor(camera); if (!b) return; if (builds.count && builds.between(eye(me, 1), b.p)) return;
    const { u, solid } = b; d.impact(); practice.strike(solid.tag === "tree" ? "tree" : u?.stuff || "brick", b.p); if (!u) { rubble.puff(b.p.x, b.p.y, b.p.z, .2); return; }
    const sharp = rubble.struck(camera, u), big = solid.tag === "tree" || solid.tag === "rock", n = round((big ? 18 + rand() * 6 : 11 + rand() * 5) * (sharp ? 1.75 : 1)), stuff = u.stuff, at = b.p.clone();
    streak = sharp ? streak + 1 : 0; if (sharp) practice.ring(streak);
    dent(u, sharp ? 100 : 50, at, b.d, sharp ? 16 : 10); if (!plain_) { pocket(R.mats(stuff, n)); rubble.haul(stuff, n, at, camera, sharp); }
    if (u.gone) rubble.clearAim(); else rubble.aim(u, at, camera);
  }
  let markerUntil = 0;
  function flag(head) { if (!prefs.hitMarker) return; marker.hidden = false; marker.dataset.tone = head || "body"; markerUntil = performance.now() + 170; }
  const pulse = practice.pulse.bind(practice), box = new T.Box3(), at = new V();
  practice.pulse = (start, end, amount, pieces, index) => {
    const ray = new T.Ray(start, end.clone().sub(start).normalize()), far = start.distanceTo(end), d = ray.direction;
    const c = world.ray(start.x, start.y, start.z, d.x, d.y, d.z, far, 2); if (c.distance < far) end.copy(start).addScaledVector(d, c.distance); const part = c.distance < far ? world.units[c.solid?.u] : null;
    let victim = null, head = false;
    for (const p of people.values()) {
      if (p === me || p.dead || p.riding || liftoff && p.team === me.team) continue;
      const tall = tallOf(p); if (hypot(p.x - start.x, p.z - start.z) > far + 2) continue;
      box.min.set(p.x - .36, p.y, p.z - .36); box.max.set(p.x + .36, p.y + tall, p.z + .36);
      if (ray.intersectBox(box, at) && at.distanceToSquared(start) < end.distanceToSquared(start)) { end.copy(at); victim = p; head = !p.down && at.y > p.y + tall - .36; }
    }
    const faded = index >= 0 && index < R.guns.length ? R.falloff(index, start.distanceTo(end)) : 1, result = pulse(start, end, amount, pieces);
    if (!result && !victim && part && amount * faded >= 1) { dent(part, amount * faded, end, d, 4); flag(); practice.land(part.stuff, start.distanceTo(end)); }
    if (result || !victim || !liftoff) return result;
    const dealt = max(1, round(amount * faded * (head ? R.guns[index]?.ammo === "shells" ? 1.25 : 1.6 : 1))), w = showHit(victim, end, start, dealt, head), tone = toneOf(w); flag(tone); hit(victim, dealt, me.id);
    return { point: end.clone(), damage: dealt, left: round(w.health + w.shield), key: victim.id, where: above(victim), tone };
  };

  // --- everyone you can see -------------------------------------------------------------------
  const bare = wardrobe.cast.get("ramirez").actor.children[0], starter = wardrobe.picks.get("starter");
  // Bots wear the same outfits players do. A match picks a handful, and bots
  // in the same outfit share one model, so this stays light.
  const closet = ["drift", "ikonik", "chaos-agent", "wilder", "human-tsuki", "freddy", "bonnie", "elite-agent", "chica", "huggy-wuggy", "foxy", "wildcat", "jax", "raven-team-leader", "mira", "rumi", ...[...catalog.values()].filter((it) => it.crew).map((it) => it.id)], axes = ["starter", "ice-breaker", "banana", "ninja", "tung", "crowbar"], loads = new Map();
  const stylist = groom(scene);
  const deal = R.shuffle(room.state.id, closet).slice(0, 7), styleOf = (p) => { const n = (p.i * 5 + room.state.id) % (deal.length + 1); return [deal[n] || "ramirez", axes[(p.i * 3 + room.state.id) % axes.length]]; };
  const share = (id) => { if (!loads.has(id)) loads.set(id, cosmetic(loader, id).then((m) => stylist.ready(m)).catch((e) => { loads.delete(id); throw e; })); return loads.get(id); };
  async function costume(p) {
    const [skin, tool] = styleOf(p); p.worn = skin;
    const [body, axe] = await Promise.all([skin, tool].map(share)); if (!p.avatar || p.dead) return;
    const avatar = rig(clone(body), new T.Group()); avatar.wand.add(clone(axe)); avatar.drawWand();
    p.avatar.actor.removeFromParent(); scene.add(avatar.actor); p.avatar = avatar; if (p.model) avatar.actor.add(p.model.root);
  }
  // Warm the closet while everyone waits for the bus.
  (async () => { for (const id of [...gliderIds, ...deal, ...axes]) await share(id).catch(() => {}); })();
  wingOf(me, wardrobe.glider, doll().actor);
  function embody(p) {
    const body = new Runner(); body.limit = 9999; const skeleton = clone(bare); skeleton.getObjectByName("novaPack")?.removeFromParent();
    const avatar = rig(skeleton, new T.Group());
    avatar.wand.add(clone(starter)); avatar.drawWand(); scene.add(avatar.actor); p.body = body; p.avatar = avatar; p.worn = p.bot ? "" : "ramirez/starter/none"; body.phase = rand();
  }
  async function dress(p, [skin, tool, pack]) {
    // Someone may wear a skin that was published after this page opened.
    if (![skin, tool, pack].every((id) => catalog.has(id))) await restock();
    if (catalog.get(skin)?.type !== "skin" || catalog.get(tool)?.type !== "tool" || catalog.get(pack)?.type !== "pack") return;
    const want = p.worn = [skin, tool, pack].join("/"), [body, axe, back] = await Promise.all([skin, tool, pack].map((id) => cosmetic(loader, id).then((m) => stylist.ready(m))));
    if (p.worn !== want || !p.avatar) return; const avatar = rig(body, new T.Group()); wear(avatar, back); avatar.wand.add(axe); avatar.drawWand();
    p.avatar.actor.removeFromParent(); scene.add(avatar.actor); p.avatar = avatar; if (p.model) avatar.actor.add(p.model.root);
  }
  function arm(p, index) {
    if (p.armed === index) return; p.armed = index; p.model?.root.removeFromParent(); p.model = null; if (!(index >= 0)) return;
    gunShape(index).then((shape) => { if (p.armed !== index || p.model || !p.avatar) return; const root = new T.Group(); root.add(shape.clone()); root.visible = false; p.avatar.actor.add(root); p.model = { root, item: items[index], rise: 0, pulse: 0, aim: 0, tip: flashPoint(shape), muzzle: new V() }; }).catch(() => { p.armed = -2; });
  }
  // Someone else healing: their item, how far along they are, and the glow once it is done.
  function cure(p, dt, never) {
    const mind = p.bot && flock?.bots.get(p.id); if (mind) p.curing = mind.heal > 0 ? mind.remedy ?? -1 : -1;
    const s = never ? undefined : R.supplies[p.curing], was = p.cures;
    if (was && (!s || was.s !== s || was.k >= 1)) { if (was.k > .86 && !p.dead && !p.down) { glow.burst(p, kindOf(was.s), was.s.zest); if (p.far < 26) practice.mend?.(was.s, 1, 0, p.far); } was.k = 0; if (!s || was.s !== s) { p.cures = null; was.prop.root.visible = false; if (p.model) p.model.rise = 0; } }
    if (!s || s.passive || p.far > 90) return p.cures ? (p.cures.prop.root.visible = false, p.cures = null) : null;
    if (!p.cures) {
      const shelf = p.shelf ??= new Map(); if (!shelf.has(s.id)) { const root = new T.Group(); root.add(remedy(s.id)); root.visible = false; shelf.set(s.id, { root, item: kit.goods[p.curing], rise: 0, pulse: 0, aim: 0, tip: new V(), muzzle: new V() }); }
      p.cures = { s, k: 0, prop: shelf.get(s.id) }; p.cures.prop.rise = 0; if (p.model) p.model.root.visible = false;
    }
    const c = p.cures; if (c.prop.root.parent !== p.avatar.actor) p.avatar.actor.add(c.prop.root); c.k += dt / s.seconds; c.prop.mend = min(1, c.k); if (p.far < 45) glow.during(p, kindOf(s), c.prop.mend, dt); return c.prop;
  }
  // Give a body without full network data a walk that matches its speed.
  const dancers = [], beats = music(practice), pace_ = (p) => hypot(p.tx - p.x || 0, p.tz - p.z || 0) + (p.speed || 0);
  // Which dance a bot does, and when, comes from its number and the clock, so everyone sees the same.
  function idle(p, was) {
    const i = Number(String(p.id).slice(1)) || 0, clock = room.now() / 1000 + i * 7.3, turn = floor(clock / 21), into = clock - turn * 21;
    return into > 17 ? null : fromWire([(i * 5 + turn * 7) % emoteIds.length, round((turn * 21 - i * 7.3) * 1000)], room.now(), was);
  }
  function stroll(r, p, dt) {
    const vx = (p.x - (p.ox ?? p.x)) / max(dt, .001), vz = (p.z - (p.oz ?? p.z)) / max(dt, .001); p.ox = p.x; p.oz = p.z; const k = 1 - Math.exp(-dt * 9);
    r.stepX += (clamp(vx, -7, 7) - r.stepX) * k; r.stepZ += (clamp(vz, -7, 7) - r.stepZ) * k; const g = r.gaitSpeed = hypot(r.stepX, r.stepZ), along = r.stepZ * cos(p.yaw) + r.stepX * sin(p.yaw), across = r.stepX * cos(p.yaw) - r.stepZ * sin(p.yaw);
    r.stride = clamp(g / 1.65); r.run = clamp((g - 2.2) / 3.75); r.strafe = (across / max(.35, g)) ** 2; r.backpedal = (min(0, along) / max(.35, g)) ** 2; r.frequency = 1.57 + .2 * max(0, g - 4.3); r.gaitYaw = clamp(atan2(across, max(.8, abs(along))) * .73, -.81, .81);
    const up = p.sky || p.aloft; r.air += ((up ? 1 : 0) - r.air) * k; r.grounded = !up; r.vy = up ? -2 : 0; r.duck += ((p.down ? 1 : 0) - r.duck) * k;
  }
  const tallOf = (p) => p.down ? (p.jab || p.aided ? 1 : .75) : 1.56 - (p.duck || 0) * .4;
  const effects = [shotEffects(scene), shotEffects(scene), shotEffects(scene), shotEffects(scene)]; let nextEffect = 0;
  const muzzle = new V(), screen = new V();
  // What somebody stands on: a floor of the island, snow, sand or grass.
  function footing(p) {
    if (wars) return "brick"; const h = world.heightAt(p.x, p.z);
    if (p.y > h + .2) { const c = world.ray(p.x, p.y + .3, p.z, 0, -1, 0, .7, 0); return c.distance < .7 && world.units[c.solid?.u]?.stuff || "brick"; }
    const [snow, sand] = climate(p.x, p.z); return h < SEA + 1.1 || sand > .45 ? "sand" : snow > .45 || h > 28 ? "snow" : "grass";
  }
  function crowd(dt, camera) {
    const close = [], reach = { Near: 120, Medium: 190, Far: 270 }[prefs.view] || 190, cap = prefs.effects === "Low" ? 6 : 10;
    for (const p of people.values()) {
      if (p === me) continue;
      if (p.tx !== undefined && !(p.bot && flock)) { const k = 1 - Math.exp(-dt * (p.sky ? 9 : 14)); if (hypot(p.tx - p.x, p.tz - p.z) > 40) { p.x = p.tx; p.y = p.ty; p.z = p.tz; } p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k; }
      if (p.dead || p.riding) { if (p.avatar && !p.leaving) p.avatar.actor.visible = false; p.fire = null; continue; }
      p.far = hypot(p.x - camera.position.x, p.y - camera.position.y, p.z - camera.position.z); if (p.far < reach || p.team === me.team && liftoff) close.push(p); else if (p.avatar) p.avatar.actor.visible = false;
      // Fights between other people splash too. The storm does not.
      if (p.seenHealth !== undefined && liftoff && !p.sky && p.far < 90 && performance.now() > (p.hush || 0)) {
        const soaked = p.seenShield - p.shield - (p.guard || 0), lost = p.seenHealth - p.health; if (soaked >= 1 || lost >= 1 && R.inside(zone(), p.x, p.z)) fx.hit(chest(p), null, soaked >= 1 ? "shield" : "health", soaked >= 1 && p.shield + (p.guard || 0) <= 0, p.far);
      }
      p.seenHealth = p.health; p.seenShield = p.shield + (p.guard || 0);
      if (p.fire) {
        // Shots are seen and heard even when the shooter is too far to draw.
        const from = p.fire.from || new V(p.x + sin(p.yaw) * .6, p.y + 1.15, p.z + cos(p.yaw) * .6);
        if (p.model?.root.visible) p.model.root.localToWorld(from.copy(p.model.tip));
        const wide = !!items[p.gun]?.wide; if (p.far < 260) { effects[nextEffect++ % effects.length].burst(from, p.fire.to, camera, wide); practice.hear(from, camera, wide, items[p.gun]?.id); } if (p.model) p.model.pulse = 1; p.fire = null;
      }
    }
    close.sort((a, b) => a.far - b.far); let built = 0; dancers.length = 0;
    close.forEach((p, i) => {
      if (i >= cap) { if (p.avatar) p.avatar.actor.visible = false; } else {
        if (!p.avatar) { if (built++) return; embody(p); }
        if (p.bot && !p.worn) costume(p).catch(() => { p.worn = "ramirez"; });
        if (p.real && p.look && p.worn !== p.look.join("/")) dress(p, p.look).catch(() => { p.worn = ""; });
        const item = !p.building && !p.sky && !p.down && !p.dead && !(p.bot && flock && !(flock.bots.get(p.id)?.heal > 0)) ? cure(p, dt) : cure(p, dt, true); if (!item) arm(p, p.gun); const r = p.body;
        if (p.down && p.curing === R.STIM) { p.jab = (p.jab || 0) + dt; const s = R.supplies[R.STIM], k = min(1, p.jab / s.seconds); if (p.far < 45 && k > .47 && k < 1) glow.during(p, "health", k, dt); if (p.far < 26 && k < 1) p.jabStep = practice.mend?.(s, k, p.jabStep || 0, p.far) ?? 0; } else p.jab = p.jabStep = 0;
        if (p.wasDown && !p.down && !p.dead && p.far < 60) { glow.burst(p, "health"); if (p.far < 26) practice.mend?.(R.supplies[R.STIM], 1, 0, p.far); } p.wasDown = p.down; r.pos.set(p.x, p.y, p.z); r.yaw = p.yaw; r.aimPitch = p.pitch || 0; r.t += dt;
        if (p.pose && p.real) { const q = p.pose; [r.stride, r.frequency, r.gaitSpeed, r.stepX, r.stepZ, r.strafe, r.backpedal, r.gaitYaw, r.air, r.lift, r.vy, r.lean] = q; r.run = p.run; r.duck = p.duck; r.grounded = r.air < .5; r.phase += (q[12] - r.phase - round(q[12] - r.phase)) * .12; } else stroll(r, p, dt);
        r.phase = (r.phase + dt * r.frequency * r.stride * (1 - r.air) * (1 - r.lift) + 1) % 1;
        if (!p.sky && !p.down) practice.walk?.(r, p.far, r.pos, camera, () => footing(p));
        if (p.swing) { if (!p.model && p.avatar.swing()) p.avatar.wand.getObjectByName("adminAxe")?.userData.struck?.(); p.swing = false; }
        if (p.model) { p.model.aim += (Number(!!p.aim) - p.model.aim) * min(1, dt * 12); p.model.pulse = max(0, p.model.pulse - dt / .16); }
        // Bots pass the time before liftoff with a dance.
        if (p.bot) p.emote = !liftoff && pace_(p) < .15 ? idle(p, p.emote) : null;
        if (p.toss && (p.toss.t += dt) >= OVER) p.toss = null; r.toss = p.toss;
        r.hurt = limp(p, dt, p.avatar, hypot(r.stepX, r.stepZ)); r.emote = p.emote || null; if (r.emote) { r.emote.t += dt; dancers.push({ key: p.id, emote: r.emote, far: p.far }); }
        // Far away characters animate at half rate.
        const pace = hypot(r.stepX, r.stepZ); r.sky = p.sky ? fall(p, dt, { steep: p.bot ? .3 : clamp((p.pitch || 0) / 1.05), push: clamp(pace / 7) * .8, lean: p.bot ? clamp(((p.yaw - (p.yawWas ?? p.yaw) + PI * 3) % (PI * 2) - PI) / max(dt, .01) * -.4, -.4, .4) : r.lean || 0 }, p.avatar.actor) : null; p.yawWas = p.yaw; if (!p.sky && p.air) pack(p, r.t, dt);
        p.lag = (p.lag || 0) + dt; if (i < 5 || (frame + i) % 2) { p.avatar.apply(r, p.lag, { active: !!p.building }, { held: !!(item || p.model) && !p.building && !p.sky && !p.down, model: item || p.model }); p.lag = 0; } else { p.avatar.actor.position.copy(r.pos); p.avatar.actor.rotation.y = r.yaw; }
        const a = p.avatar.actor; a.visible = true; if (p.sky) { tip(a, r.sky, r.yaw, r.t); r.sky.hold?.pose(r.t, r.sky.open, r.sky.bank); } else beside(p, a);
      }
    });
    beats(dancers); for (const e of effects) e.update(dt); fx.update(dt, camera);
  }

  // --- maps and panels ------------------------------------------------------------------------
  const side = wars ? course.mapSize : SPAN * CELL;
  function chartOn(g, size, cx, cz, span, full) {
    const k = size / span, px = (x) => size / 2 - (x - cx) * k, pz = (z) => size / 2 - (z - cz) * k, [u, v] = wars ? [.5-cx/side,.5-(cz-course.center)/side] : onMap(cx, cz), s = picture.width;
    g.fillStyle = "#1870a8"; g.fillRect(0, 0, size, size); g.drawImage(picture, (u - span / side / 2) * s, (v - span / side / 2) * s, span / side * s, span / side * s, 0, 0, size, size);
    if (liftoff) {
      const z = zone(); g.save(); g.beginPath(); g.rect(0, 0, size, size); g.arc(px(z.x), pz(z.z), max(0, z.r * k), 0, PI * 2, true); g.fillStyle = "#7a14d6a8"; g.fill("evenodd"); g.lineWidth = full ? 4 : 3; g.strokeStyle = "#d9a2ff"; g.beginPath(); g.arc(px(z.x), pz(z.z), max(0, z.r * k), 0, PI * 2); g.stroke();
      if (z.next && z.next.r !== z.r) { g.strokeStyle = "#fff"; g.lineWidth = full ? 3 : 2; g.beginPath(); g.arc(px(z.next.x), pz(z.next.z), z.next.r * k, 0, PI * 2); g.stroke(); if (!me.dead && hypot(me.x - z.next.x, me.z - z.next.z) > z.next.r) { g.setLineDash([7, 6]); g.beginPath(); g.moveTo(px(me.x), pz(me.z)); g.lineTo(px(z.next.x), pz(z.next.z)); g.stroke(); } } g.restore();
      if (!wars && t() < path.seconds) { const a = R.shipAt(path, 0), b = R.shipAt(path, 999), s = R.shipAt(path, t()); g.save(); g.setLineDash([12, 9]); g.lineWidth = full ? 5 : 3; g.strokeStyle = "#8ffbe0"; g.beginPath(); g.moveTo(px(a.x), pz(a.z)); g.lineTo(px(b.x), pz(b.z)); g.stroke(); g.restore(); g.fillStyle = "#ffb45e"; g.beginPath(); g.arc(px(s.x), pz(s.z), full ? 11 : 7, 0, PI * 2); g.fill(); }
    }
    const melt = lava(); if (melt > 0) { const n = full ? 125 : 53, c = size / n; g.fillStyle = "#ff5a12c4"; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (world.heightAt(cx - ((i + .5) * c - size / 2) / k, cz - ((j + .5) * c - size / 2) / k) < melt) g.fillRect(i * c, j * c, c + .6, c + .6); }
    marks.draw(g, px, pz, size, full);
    if (full && !wars) { g.font = "900 19px Inter,sans-serif"; g.textAlign = "center"; g.lineWidth = 5; g.lineJoin = "round"; for (const p of places) { g.strokeStyle = "#10203cd9"; g.strokeText(p.name, px(p.x), pz(p.z)); g.fillStyle = "#fff"; g.fillText(p.name, px(p.x), pz(p.z)); } }
    const dart = (p, color, r) => { g.save(); g.translate(clamp(px(p.x), 8, size - 8), clamp(pz(p.z), 8, size - 8)); g.rotate(-p.yaw); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .72, r * .8); g.lineTo(0, r * .35); g.lineTo(-r * .72, r * .8); g.closePath(); g.fillStyle = color; g.strokeStyle = "#0b1530"; g.lineWidth = 3; g.stroke(); g.fill(); g.restore(); };
    if (size > 1 && liftoff) for (const p of mates()) if (!p.dead && !p.riding) {
      dart(p, p.down ? "#ff4d58" : sided ? "#4fc3ff" : shade(p.id), full ? 16 : sided ? 10 : 13);
      if (full && squads) { g.font = "800 20px Inter,sans-serif"; g.textAlign = "center"; g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = "#0b1530"; const x = clamp(px(p.x), 60, size - 60), y = clamp(pz(p.z), 40, size - 14) - 24; g.strokeText(called(p), x, y); g.fillStyle = shade(p.id); g.fillText(called(p), x, y); }
    }
    if (!me.dead && me.mode !== "ride") dart({ x: me.x, z: me.z, yaw: heading }, "#fff", full ? 16 : 14);
  }
  const hud = twist ? modeHud(game.mode, twist, document.body) : null, friends = sided ? buddies(scene) : null, iconAxe = portrait(wardrobe.tool);
  let heading = 0, drawnAt = 0;
  // Your teammates: the cards by your health, and their names in the world.
  let crewmates = [];
  function squad() {
    if (!squads || !liftoff) return; crewmates = mates(); const now = performance.now();
    pals.cards(crewmates.map((p) => {
      // Only the host knows how long a knocked bot has left. For others, count along.
      if (!p.down) p.downAt = 0; else p.downAt ||= now;
      const mind = p.bot && flock?.bots.get(p.id), care = p.down ? cared(p) : null; if (care && !mind) p.downAt += now - (p.careAt ?? now); p.careAt = care ? now : undefined;
      const bleed = mind?.down ? max(0, mind.bleed) : clamp(1 - (now - p.downAt) / (p.bot ? 45500 : 50000)) * 100;
      const using = p.down || p.dead ? null : R.supplies[p.curing];
      return { id: p.id, name: called(p), tone: shade(p.id), skin: faceOf(p), mend: using ? iconOf(using.id) : "", bleed: p.bleeds = bleed, care, cry: now - (p.cried || -9e9) < 3000, health: p.health, shield: p.shield, down: p.down, dead: p.dead, riding: p.riding, sky: p.sky, far: me.dead ? 0 : hypot(p.x - me.x, p.y - me.y, p.z - me.z) };
    }));
  }
  function panel() {
    const now = performance.now(); if (now - drawnAt < 110) return; drawnAt = now;
    const left = t(), target = me.dead && watching && people.get(watching) || me;
    chartOn(mini.getContext("2d"), 320, wars ? 0 : clamp(target.x, -500, 500), wars ? clamp(target.z,-32,112) : clamp(target.z, -500, 500), wars ? 108 : me.mode === "ride" || me.mode === "dive" ? 420 : 210);
    if (!chart.hidden) chartOn(big.getContext("2d"), 1000, 0, wars?course.center:0, wars?side:side - 60, true);
    const set = (n, text) => { if (n.textContent !== text) n.textContent = text; };
    if (!liftoff) { const n = min(crowdSize,room.players().length); set(stormBox, wars ? "Start "+clock(Math.max(0,Math.ceil(-left))) : left < 0 ? "Liftoff " + clock(Math.ceil(-left)) : "Liftoff"); set(aliveBox, wars ? n+"/10" : n + (n === 1 ? " player" : " players")); set(elimBox, crowdSize - n + " bots"); tally.dataset.state = "camp"; }
    else { const z = zone(); set(stormBox, wars && (left<0||over) ? "Round "+(room.state.round||1) : over ? "Match over" : z.left > 9000 ? twist?.lava ? "Climb" : "Circle stays" : z.left ? clock(Math.ceil(z.left)) : "Final circle"); tally.dataset.state = z.closing ? "closing" : "calm"; set(aliveBox, twist?.ladder ? "Step " + min(M.TOP + 1, score.of(me) + 1) : score ? alive().filter((p) => p.team === me.team).length + " v " + alive().filter((p) => p.team !== me.team).length : twist?.back ? teamsLeft().size + " teams" : alive().length + " left"); set(elimBox, me.kills + (me.kills === 1 ? " elim" : " elims")); const out = !over && !me.dead && me.mode === "ground" && !R.inside(z, me.x, me.z); haze.classList.toggle("on", out); scene.fog.color.setRGB(...(out ? [.3, .12, .62] : [.49, .87, 1])); }
    squad(); hud?.update({ me, t: left, zone: liftoff ? zone() : null, lava: lava(), score, people, called, over, live: liftoff, teams: liftoff && !score ? teamsLeft().size : 0, reboots: !!twist?.back && liftoff && reboots(), stages, lavaIn: M.LAVA_AT - t(), icon: (i) => i < 0 ? iconAxe : "./gear/" + items[i].id + ".png", gunName: (i) => i < 0 ? "Pickaxe" : items[i].name, now: room.now(), spectating: me.dead && watching ? called(people.get(watching)) : "" });
    if (focus && !reviving) { const key = document.body.classList.contains("padLook") ? "X" : interactKey(); card(prompt, { ...focus, key }); }
    else if (me.mode === "ride" && left > R.ship.doors) plain(prompt, "Space", "Jump");
    else if (me.mode === "dive" && !me.glide || me.canGlide && !runner.grounded) plain(prompt, "Space", "Open glider");
    else if (trick.roped) plain(prompt, "Space", "Let go");
    else if (room.local && !wars && !liftoff && left < -6) { plain(prompt, "Enter", "Leave now"); prompt.classList.add("low"); }
    else prompt.hidden = true;
  }
  let interactKey = () => "E", stageWas = "", saidTeam = false;

  // --- the clock ----------------------------------------------------------------------------------
  let lastTick = performance.now(), scoredAt = 0, refusedAt = 0;
  let prepared=0, lastCount=-1;
  const roundHud=wars?badge("zoneRound"):null;haze.classList.toggle("wars",wars);
  function roundClock(){
    const now=room.now();
    let state=room.state;
    if(state.next && room.host && now>=state.next){
      room.setState({kind:"drop",id:state.id+1,size:1,round:(state.round||1)+1,
        start:now+gateSeconds*1000,teams:zoneSeats(room.players()),
        scores:state.setWon?{}:state.scores});
      state=room.state;
    }
    const round=state.round||1;
    const score=state.scores?.[me.id]||0;
    const line="ROUND "+round+"    /    "+score+(score===1?" WIN":" WINS")+"    /    FIRST TO "+winsToTakeSet;
    if(roundHud.textContent!==line)roundHud.textContent=line;
    if(state.next){
      if(!over){
        over=true;gear.cancel();bag.close();
        const winner=people.get(state.winner);
        const name=winner===me?"You":winner?called(winner):"";
        const title=!name?"Draw":name+(winner===me?" won":" wins")+(state.setWon?" the set":" round "+round);
        if(winner===me)practice.note("win");
        const board=Object.entries(state.scores||{}).sort((a,b)=>b[1]-a[1]).slice(0,3)
          .map(([id,n])=>(id===me.id?"You":called(people.get(id))||"Player")+" "+n).join("  ·  ");
        announce(title,board+"  /  "+(state.setWon?"New set":"Next round")+" in 5s",4.5);
      }
      return true;
    }
    if(!state.teams && room.host && t()>=-gateSeconds){
      room.setState({...state,round,teams:zoneSeats(room.players()),start:now+gateSeconds*1000});
      state=room.state;
    }
    if(!state.teams){
      const count=Math.ceil(-t()-gateSeconds);
      if(lastCount!==count){lastCount=count;announce("Waiting for players",room.players().length+" / 10 · Bots fill open boxes",1.5)}
      return true;
    }
    if(prepared!==round){
      prepared=round;over=false;liftoff=false;watching=null;stageWas="";stormTick=0;shot=null;
      feed.replaceChildren();results.hidden=true;document.body.classList.remove("fallen");haze.classList.remove("on");
      flock=null;
      roster();
      for(const p of people.values())p.dead=false;
      shepherd();
      launch();
      lastCount=-1;
    }
    const elapsed=t(),count=Math.max(0,Math.ceil(-elapsed));
    if(lastCount!==count){
      lastCount=count;
      announce(count?"Gates open in "+count:"GO!",count?"Round "+round+" · Get ready":"Stay ahead of the storm",1.1);
    }
    view.gates(elapsed>=0,elapsed);
    return elapsed<0;
  }
  function advance(dt) {
    frame++;
    if(wars && roundClock())return;
    const s = t();
    if (room.host) { shepherd(); if (!liftoff && s > -2.5 && !room.state.teams) room.setState({ ...room.state, teams: (wars ? zoneSeats(room.players()) : M.seatsOf(twist, room.players().slice(0,crowdSize), size)) }); } else if (flock) flock = null;
    if (!liftoff && s >= 0 && (room.state.teams || s > 3)) launch();
    if (room.state.won !== undefined && score && liftoff && !over) return conclude();
    guide(dt); weather(dt); returns(); if (score) { review(); if (room.host && !room.local && performance.now() > scoredAt) { scoredAt = performance.now() + 4000; room.shout({ k: "score", rows: score.rows() }); } }
    if(wars)review();
    if (liftoff && !over) {
      const z = zone(), stage = z.stage + (z.closing ? "c" : "w");
      if (z.left < 9000 && stage !== stageWas && (wars || s > path.seconds * .75)) { stageWas = stage; if (twist?.back === "squad" && z.stage === M.REBOOTS && !z.closing && !me.noMore) { me.noMore = true; practice.note("warn"); announce("Reboots are off", "From now on, every life counts", 4.5); } else if (!me.dead && z.stage < (wars?5:R.stages.length) && (!wars || z.stage || z.closing)) z.closing && practice.note("warn"), announce(z.closing ? "The storm is closing in" : "The circle moves in " + clock(Math.ceil(z.left)), z.closing ? "Get inside the white circle" : "", 3.6); }
      if (squads && !saidTeam && s > 5) { saidTeam = true; const list_ = mates().map(called); if (list_.length) announce("Your " + crew, list_.join("  ·  "), 4); }
    }
  }
  // The lava burns, throws you up, and hands out materials to outrun it.
  let meltShown = false, seared = 0, alms = 0;
  function melt(dt, now) {
    const y = lava(), hot = y > -Infinity; if (hot || meltShown) { view.lava(hot ? y : null); } if (hot && !meltShown) { meltShown = true; practice.note("warn"); announce("The floor is lava", "It keeps rising. Build up", 4); }
    if (!liftoff || over || me.dead || me.mode !== "ground") return;
    if ((alms += dt) > 1) { alms = 0; for (const [k, n] of [["wood", 8], ["brick", 6], ["metal", 4]]) kit.mats[k] = min(R.STACK, kit.mats[k] + n); pockets(); }
    if (!hot || runner.pos.y > y + .12) return;
    runner.pos.y = max(runner.pos.y, y - .1); fling(runner, { x: runner.vel.x * .8, y: 11.5, z: runner.vel.z * .8 }); for (let i = 0; i < 5; i++) rubble.puff(runner.pos.x + (rand() - .5), y + .2, runner.pos.z + (rand() - .5), .2 + rand() * .2);
    if (now > seared) { seared = now + 450; sting("health"); hurtMe(M.LAVA_HARM, null, "lava"); }
  }
  // Menus and hidden tabs must not freeze the match for everybody else.
  setInterval(() => { const now = performance.now(), gap = (now - lastTick) / 1000; if (gap < .4 || room.local) return; lastTick = now; advance(min(gap, 1.2)); publish(0, 0); }, 250);

  vitals(); pockets(); roster(); view.stock(new Set(), new Set());
  if(wars) view.gates(false);
  else if (twist) announce(M.titleOf(game.mode), twist.line, 7);
  else if (room.local) announce("Welcome to the Skydock", "Break anything for materials and build. It is all cleared when the bus leaves.", 7);
  else announce("Welcome to Stormwake", squads ? ["Duos: teams of two", "Trios: teams of three", "Squads: teams of four"][size - 2] + " · bots fill the empty seats" : "Solo · real players and bots mixed together", 5);
  return {
    fps, yaw: wars ? 0 : atan2(camp.x - me.x, camp.z - me.z), world, view, state: { me, people, loose, full, get flock() { return flock; }, get over() { return over; }, launch, hurtMe, zone, t },
    get dead() { return me.dead; },
    say: (text) => announce(text, "", 1.8), range: cast,
    get hidden() { return me.mode === "ride"; },
    // How fast you are falling, 0 … 1, for the camera.
    get rush() { return me.mode === "dive" ? clamp((-runner.vy - 10) / 30) * (1 - (me.air?.open || 0)) : 0; },
    get boom() { return me.mode === "ride" ? 27 : me.mode === "dive" ? me.glide ? 6.6 : 5.4 : 0; },
    // The camera rises over your back while you dive, so you see yourself.
    get tilt() { return me.mode === "dive" && me.air ? (.2 + .24 * me.air.steep) * (1 - me.air.open) + .1 * me.air.open : 0; },
    // Guns, blueprints and edits stay away until you are on the ground and up.
    get locked() { return !afoot() || me.down || (wars && over); },
    // Modes without building say so when you try.
    plain: plain_, refuse() { if (performance.now() > refusedAt) { refusedAt = performance.now() + 2500; announce(twist.title || M.titleOf(game.mode), "There is no building in this mode", 1.8); } },
    get facing() { return me.again || twist?.ground ? atan2((rings?.at(-1).x ?? 0) - me.x, (rings?.at(-1).z ?? 0) - me.z) : 0; },
    get waiting(){return wars && (!liftoff || t()<0 || over)},
    // Everyone gets dressed behind the loading screen, so no outfit or gun can freeze
    // the match later. An online bus won't wait, so there it gets less time.
    async prepare(say = () => {}) {
      prepFrom = performance.now(); const jobs = [...[...deal, ...axes, ...(wars ? [] : gliderIds)].map(share), shelve(), view.ready]; let done = 0;
      const step = () => say(++done / jobs.length, "Getting everyone ready"); for (const job of jobs) Promise.resolve(job).then(step, step);
      const patience = room.local ? 40000 : wars ? 15000 : max(4000, -t() * 1000 - 6000);
      await Promise.race([Promise.allSettled(jobs), new Promise((done) => setTimeout(done, patience))]);
    },
    // How long the last bits of loading may take. Only a real bus won't wait.
    get spare() { return room.local || wars ? 12000 : max(0, -t() * 1000 - 4000); },
    // The curtain is about to go up. Offline the countdown starts from here.
    begin() { if (room.local) room.shift(performance.now() - prepFrom); },
    // Everything that may walk, fly or drop into view later.
    async cast() { const got = await Promise.allSettled([...loads.values()].map((job) => Promise.race([job, Promise.resolve(null)]))); return got.map((r) => r.value).filter(Boolean); },
    warm(renderer, camera) { stylist.bind(renderer, camera); prime = () => fx.warm(renderer, camera, doll().actor); prime(); glow.warm(renderer, camera).catch(() => {}); signs.warm(renderer, camera).catch(() => {}); },
    motion, settle, footing: () => footing(me), interact, discard, quality: view.quality, map, ping,
    bag() { if (me.dead) return; if (!chart.hidden) map(); bag.show(inHand()); },
    set onPanel(fn) { onPanel = fn; },
    set bagKey(fn) { bagKey = fn; },
    set interactKey(fn) { interactKey = fn; },
    constrain() {},
    protect(camera, aim) {
      if (me.mode === "ride") return;
      const p = runner.pos, dx = camera.position.x - p.x, dy = camera.position.y - aim.y, dz = camera.position.z - p.z, d = hypot(dx, dy, dz); if (d < .01) return;
      const c = world.ray(p.x, aim.y, p.z, dx / d, dy / d, dz / d, d + .25, 1);
      if (c.distance < d + .24) { const k = max(.05, c.distance - .24) / d; camera.position.set(p.x + dx * k, aim.y + dy * k, p.z + dz * k); }
      const low = world.heightAt(camera.position.x, camera.position.z) + .22; if (camera.position.y < low) camera.position.y = low;
    },
    deathView(dt, camera) {
      if (me.leaving) {
        // Swing around beside yourself while the light comes down.
        const a = runner.yaw + 2.5, x = me.x + sin(a) * 3.3, z = me.z + cos(a) * 3.3; sky.set(x, max(me.y + 1.6, world.heightAt(x, z) + .6), z); camera.position.lerp(sky, 1 - Math.exp(-dt * 5)); if (camera.fov !== gear.hipFov && gear.hipFov) { camera.fov += (gear.hipFov - camera.fov) * (1 - Math.exp(-dt * 9)); camera.updateProjectionMatrix(); }
        const dx = camera.position.x - me.x, dy = camera.position.y - me.y - 1, dz = camera.position.z - me.z, d = hypot(dx, dy, dz) || 1, c = world.ray(me.x, me.y + 1, me.z, dx / d, dy / d, dz / d, d, 1); if (c.distance < d) { const k = max(.5, c.distance - .2) / d; camera.position.set(me.x + dx * k, me.y + 1 + dy * k, me.z + dz * k); }
        camera.lookAt(me.x, me.y + .95, me.z); camera.updateMatrixWorld(); view.update(performance.now() / 1000, camera.position); prompt.hidden = true; return null;
      }
      let p = watching && people.get(watching); if (!p || p.dead || p.riding) { next(1); p = watching && people.get(watching); } if (!p || p.dead || p.riding) p = me;
      sky.set(p.x - sin(p.yaw) * 4.4, p.y + 2.5, p.z - cos(p.yaw) * 4.4); if (camera.position.distanceTo(sky) > 60) camera.position.copy(sky); camera.position.lerp(sky, 1 - Math.exp(-dt * 5));
      const dx = camera.position.x - p.x, dy = camera.position.y - p.y - 1.3, dz = camera.position.z - p.z, d = hypot(dx, dy, dz) || 1, c = world.ray(p.x, p.y + 1.3, p.z, dx / d, dy / d, dz / d, d, 1); if (c.distance < d) camera.position.set(p.x + dx / d * max(.4, c.distance - .25), p.y + 1.3 + dy / d * max(.4, c.distance - .25), p.z + dz / d * max(.4, c.distance - .25));
      camera.lookAt(p.x, p.y + 1.2, p.z); camera.updateMatrixWorld(); view.update(performance.now() / 1000, camera.position);
      if (prompt.hidden === false) prompt.hidden = true; return null;
    },
    tick(dt, yaw, building, camera, _gear, swings, pitch = 0) {
      const now = performance.now(), gap = now - lastTick; lastTick = now;
      // Offline, opening the menu really does pause the match.
      if (room.local && gap > 400 && !wars) room.shift(gap - 16);
      heading = yaw; lastPitch = pitch; if (!me.dead) { const p = runner.pos; Object.assign(me, { x: p.x, y: p.y, z: p.z, yaw: afoot() ? yaw : runner.yaw, speed: runner.speed, duck: runner.duck, low: runner.duck > .5 }); }
      { const hard = runner.impact; runner.impact = 0; if (hard) touchdown(hard); }
      me.stim = !me.dead && stimAt() >= 0; if (me.down) { healUp(dt); vitals(); if (me.down && me.bleed <= 0) die(me.hitBy); }
      runner.hurt = me.dead ? null : limp(me, dt, doll(), runner.speed);
      { const near = me.down ? rescue(mates(), me) : null, care = me.down ? cared(me) : null; knocked.update(me.down && !me.dead ? { bleed: max(0, me.bleed), stims: me.stim ? kit.slots[stimAt()].n : 0, jab: care?.kind === "stim" ? care.k : 0, aid: care?.kind === "aid" ? care.k : 0, helper: called(people.get(me.aided?.by)), near: near && { name: called(near.p), d: near.d }, key: document.body.classList.contains("padLook") ? "X" : interactKey() } : null, now); }
      if (twist?.zero && !me.dead && me.guard < M.GUARD) { const g = M.regrow(me.guard, (now - (me.sore || 0)) / 1000, dt); if (g !== me.guard) { me.guard = g; vitals(); } }
      if (twist?.lava) melt(dt, now);
      friends?.update(liftoff && !over ? mates() : [], camera, dt);
      if (squads) signs.update(mates().filter((p) => p.down && !p.dead).map((p) => ({ x: p.x, y: p.y, z: p.z, left: (p.bleeds ?? 100) / 100, care: cared(p)?.k || 0 })), dt);
      advance(dt); if (!me.dead) { look(); chop(camera); }
      if (reviving) { const p = reviving.p; reviving.t += dt; if (p.dead || !p.down || hypot(p.x - me.x, p.z - me.z) > 2.8 || me.down) help(null); else if (reviving.t >= AID) { help(null); if (p.bot && flock) hooks.revived(p); else room.send(p.bot ? room.hostId : p.id, { k: "lift", id: p.id }); p.down = false; practice.chime(true); } }
      if (healing && gear.held && !me.dead) glow.during(me, kindOf(gear.model.item), healing, dt); glow.update(dt, camera);
      const k = healing || (reviving ? reviving.t / 5 : 0); ring.hidden = !k; if (k) { ring.style.setProperty("--p", k); const text = reviving ? "Reviving " + called(reviving.p) : healLabel; if (ring.lastChild.textContent !== text) ring.lastChild.textContent = text; }
      if (!marker.hidden && now > markerUntil) marker.hidden = true;
      publish(pitch, swings); crowd(dt, camera);
      if (squads && liftoff) pals.tags(camera, crewmates, me, yaw, prefs.nameTags, over || !chart.hidden || bag.open || !results.hidden);
      { const m = marks.get(me.id); if (m && me.mode === "ground" && hypot(m.x - me.x, m.z - me.z) < 5) mark(null); for (const p of mates()) if (p.dead && marks.get(p.id)) marks.set(p.id, null); marks.update(camera, me, yaw, me.dead || !chart.hidden || bag.open); }
      // Chests glitter louder the closer you get.
      if (now > hum) { hum = now + 240 + rand() * 320; let d = 15; if (!me.dead && me.mode === "ground") for (const c of view.trunks.near) if (full.has(c.i)) d = min(d, hypot(c.x - me.x, c.z - me.z) + abs(c.y - me.y) * 1.6); if (d < 15) practice.glitter((1 - d / 15) ** 1.4); }
      if (gear.held) gear.model.root.localToWorld(tipOf.copy(gear.model.tip)); else tipOf.set(me.x, me.y + 1.1, me.z);
      trick.update(dt, tipOf);
      settleRuins(now); rubble.update(dt, camera, me);
      for (const it of loose.values()) {
        const d = hypot(it.x - camera.position.x, it.z - camera.position.z); if (d < 62 && !it.mesh) show(it); if (!it.mesh) continue;
        const k = it.from ? clamp((now - it.born) / FLIGHT) : 1; it.mesh.visible = d < 70 && (!it.from || now >= it.born);
        if (it.from) { const { along, hop } = arc(k), f = it.from; it.mesh.position.set(f[0] + (it.x - f[0]) * along, f[1] + (it.y - f[1]) * along + hop, f[2] + (it.z - f[2]) * along); if (k === 1) it.from = null; }
        if (d < 34 || k < 1) it.mesh.userData.look.update(now / 1000, k);
      }
      for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]; f.t += dt / .2; if (f.t >= 1) { f.mesh.removeFromParent(); flying.splice(i, 1); continue; } const k = f.t * f.t; f.mesh.position.set(f.from.x + (me.x - f.from.x) * k, f.from.y + (me.y + .9 - f.from.y) * k + sin(f.t * PI) * .35, f.from.z + (me.z - f.from.z) * k); f.mesh.scale.setScalar(1 - .75 * k); }
      if (focus && !prompt.hidden) follow(prompt, camera, focus.x, focus.y + focus.high, focus.z);
      if (liftoff && wars && t()>=0) view.zone(zone());
      else if (!wars && liftoff) {
        // While you ride, the bus sits exactly where the camera thinks you are.
        const at_ = me.mode === "ride" ? doll().actor.position : R.shipAt(path, flight(dt)); view.liner.visible = !twist?.ground && t() < path.seconds + 3; view.liner.position.copy(at_); view.liner.rotation.y = path.yaw;
        let on = 0; for (const p of people.values()) if (p.riding && !p.dead) on++; if (on < aboard && aboard < Infinity) view.bus.kick(min(1, (aboard - on) * .35)); aboard = on;
        view.bus.update(now / 1000, dt, .8); if (view.bus.clouds.visible && t() > path.seconds + 25) view.bus.clouds.visible = false; view.zone(zone());
      } else if (!wars) moor(now, dt); flare(dt);
      view.update(now / 1000, me.dead ? camera.position : runner.pos); panel();
    },
  };
}
