// Builds the game's gun and tool sounds from public domain (CC0) recordings.
// node scripts/sounds/make.mjs <folder with the recordings>
import { mkdirSync, writeFileSync } from "node:fs";
import * as A from "./dsp.mjs";
const { RATE, pitch, filter, fall, env, drive, level, mix, trim, hits } = A, src = process.argv[2], out = new URL("../../Public/stride/sounds/", import.meta.url), cache = new Map();
const open = (f) => { if (!cache.has(f)) cache.set(f, A.read(src + "/" + f)); return cache.get(f); };
const gun = (f) => open("guns/Prepared SFX Library/" + f + ".wav"), bit = (f, k = 1, at = 0, len = 9) => pitch(open("dec/" + f + ".wav"), k, at, len);
const clips = {}, add = (name, x, file) => { clips[name] = { x, file }; };

// ---------- guns ----------
// Three things you hear as one: the shot itself, short and rounded off, a thump
// under it, and a soft echo that carries the tail. No distortion anywhere.
// from: the recording, k: speed (lower is bigger), len: seconds kept, tight: how
// fast the shot itself dies, low: thump, deep: its pitch, snap: crack, top: where
// the highs stop, wet and tail: how much echo and how long, clack: moving parts.
function shot(from, n, { k = 1, len = .6, hold = .016, tight = .045, low = .7, deep = 62, snap = .16, top = 6500, wet = .3, tail = .14, clack = 0, body = 3 }) {
  const w = gun(from), at = hits(w, { gap: .5 }), start = Math.max(0, at[n % at.length] - .002), sec = Math.min(len, .45);
  let main = filter(filter(pitch(w, k, start, sec), "high", 125), "high", 125);
  main = filter(filter(filter(main, "peak", 260, .8, body - (deep < 62 ? 5 : 0)), "peak", 1050, .6, deep < 62 ? 9 : 6), "peak", 3400, .8, 1);
  main = level(fall(A.squash(filter(main, "low", top), .28, .03), hold, tight), 1);
  // The thump falls in pitch, like a drum skin.
  const thump = new Float32Array(Math.round(.3 * RATE)); let turn = 0; for (let i = 0; i < thump.length; i++) { const t = i / RATE; turn += 2 * Math.PI * (deep + deep * 1.9 * Math.exp(-t / .016)) / RATE; thump[i] = Math.sin(turn) * Math.min(1, t / .002) * Math.exp(-t / (.03 + tight * .55)); }
  const crack = level(fall(filter(filter(pitch(w, k * 1.05, start, .06), "high", 1900), "low", 8200), .003, .011), 1);
  let x = mix([main, 1], [thump, low * (deep < 62 ? .4 : .5)], [crack, snap * 1.9]);
  if (clack) x = mix([x, 1], [level(fall(filter(filter(bit("lock_open_01", 1.1 + n * .05), "high", 500), "low", 5200), .006, .02), 1), clack, .028]);
  const room = level(filter(filter(A.space(x.slice(0, Math.round(.07 * RATE)), { len, tau: tail, from: top * .5, to: 420, seed: 7 + n }), "high", 170), "peak", 900, .7, 3), 1);
  x = A.soften(mix([level(x, 1), 1], [room, wet]), { rise: .0014, bite: -1, top: 10000 });
  return level(trim(drive(level(x, 1), 1.6), len, len * .45), .9);
}
const guns = {
  scar: ["AR-15/D_24P", { k: .9, len: .6, tight: .048, low: .75, deep: 66, clack: .16, top: 5800 }],
  twin: ["Carl Gustav M45/G_20P", { k: 1, len: .36, hold: .012, tight: .03, low: .5, deep: 88, wet: .2, tail: .07, clack: .14, top: 6400 }],
  stinger: ["Bersa/F_41P", { k: 1, len: .36, hold: .012, tight: .032, low: .55, deep: 82, wet: .2, tail: .075, clack: .12, top: 6200 }],
  thunder: ["Mossberg/N_26P", { k: .86, len: .95, hold: .026, tight: .075, low: .95, deep: 52, wet: .36, tail: .2, top: 4800 }],
  tac: ["Nova/O_17P", { k: .98, len: .75, hold: .022, tight: .06, low: .85, deep: 60, wet: .32, tail: .15, top: 5400 }],
  havoc: ["CD/H_16P", { k: .92, len: .9, hold: .024, tight: .07, low: .9, deep: 55, wet: .34, tail: .18, top: 5000 }],
  legendary: ["Model 12/K_17P", { k: .78, len: 1.1, hold: .03, tight: .09, low: 1, deep: 48, wet: .38, tail: .23, top: 4500 }],
  hunting: ["Mosin Nagant/M_26P", { k: .82, len: 1.4, hold: .026, tight: .08, low: .85, deep: 54, snap: .24, wet: .44, tail: .32, top: 5600 }],
  sidekick: ["Walther PPQ/X_31P", { k: .96, len: .45, hold: .014, tight: .038, low: .6, deep: 78, wet: .24, tail: .1, clack: .16, top: 6200 }],
  drumline: ["SKS/U_19P", { k: 1, len: .5, tight: .042, low: .7, deep: 70, tail: .11, clack: .14, top: 5800 }],
  pathfinder: ["Tikka/W_24P", { k: .92, len: .95, hold: .02, tight: .06, low: .8, deep: 58, snap: .2, wet: .38, tail: .21, top: 5800 }],
  whirlwind: ["Walther PPQ/X_31P", { k: .8, len: .32, hold: .012, tight: .028, low: .65, deep: 80, wet: .18, tail: .06, clack: .1, top: 5200 }],
  skyrail: ["Arisaka/E_18P", { k: .7, len: 1.4, hold: .03, tight: .1, low: 1, deep: 46, snap: .24, wet: .44, tail: .32, top: 5200 }],
  doorknocker: ["CD/H_16P", { k: .76, len: 1, hold: .03, tight: .08, low: 1.05, deep: 46, wet: .34, tail: .19, top: 4400 }],
  longhorn: ["Smith & Wesson 642/V_22P", { k: .78, len: .9, hold: .02, tight: .062, low: .9, deep: 58, wet: .36, tail: .19, top: 5400 }],
  nightcap: ["Ruger Mark III/R_30P", { k: .76, len: .26, hold: .01, tight: .026, low: .4, deep: 92, snap: .05, wet: .14, tail: .05, clack: .22, top: 2300 }],
  sunspear: ["AK-47/C_31P", { k: .92, len: .62, tight: .052, low: .8, deep: 60, clack: .12, tail: .15, top: 5600 }],
  kingsroar: ["Mossberg/N_26P", { k: .68, len: 1.25, hold: .034, tight: .1, low: 1.1, deep: 42, wet: .4, tail: .27, top: 4200 }],
  rattletrap: ["PPSh/P_18P", { k: .92, len: .34, hold: .012, tight: .03, low: .55, deep: 84, wet: .18, tail: .065, clack: .18, top: 5600 }],
  switchback: ["Marlin 336/I_17P", { k: .88, len: .95, hold: .022, tight: .065, low: .85, deep: 56, snap: .2, wet: .38, tail: .21, top: 5400 }],
  ironside: ["SKS/U_14P", { k: .84, len: .52, tight: .046, low: .9, deep: 58, clack: .18, tail: .11, top: 5000 }],
  cloudburst: ["Mossberg/N_26P", { k: .54, len: .7, hold: .02, tight: .07, low: .95, deep: 64, snap: 0, wet: .28, tail: .12, top: 1700 }],
  haymaker: ["Nova/O_21P", { k: .86, len: .75, hold: .024, tight: .062, low: .95, deep: 52, clack: .1, wet: .3, tail: .14, top: 4800 }],
  skyhammer: ["Model 12/K_17P", { k: .52, len: 1.2, hold: .03, tight: .1, low: 1, deep: 46, snap: .05, wet: .4, tail: .24, top: 2600 }],
  stormcaller: ["Savage 10 .300 Blackout/T_17P", { k: .96, len: .5, tight: .044, low: .65, deep: 72, tail: .11, top: 6200 }],
};
// The sheet stays small enough to load fast: later guns are on a second one.
const late = new Set(["rattletrap", "switchback", "ironside", "cloudburst", "haymaker", "skyhammer", "stormcaller"]);
for (const [id, [from, how]] of Object.entries(guns)) for (const n of [0, 1]) add(`shot-${id}-${n}`, shot(from, n, { ...how, k: how.k * (n ? .985 : 1) }), late.has(id) ? "more" : "guns");
// Two of them have something extra.
for (const n of [0, 1]) {
  const zap = level(env(filter(bit("metal_spring_02", .7), "high", 500), (t) => Math.exp(-t / .3)), 1); clips[`shot-skyrail-${n}`].x = level(mix([clips[`shot-skyrail-${n}`].x, 1], [zap, .28, .03]), .92);
  // The crossbow: a string that snaps, wood that knocks and a bolt that leaves.
  add(`shot-thornbow-${n}`, level(trim(mix([level(bit("wood_hammer_02", 1.25 - n * .06), 1), .8], [level(fall(filter(bit("metal_spring_01", .8 + n * .05, .02), "low", 5200), .02, .07), 1), .4], [whoosh(.24, 2600, 700, 3 + n, .5), .55, .015]), .5, .15), .85), "guns");
}

// The new ones that do more than bang.
for (const n of [0, 1]) {
  const zap = level(env(filter(filter(bit("metal_spring_01", 1.5 + n * .1), "high", 1400), "low", 9000), (t) => Math.exp(-t / .07) * (.6 + .4 * Math.sin(t * 700))), 1), s = `shot-stormcaller-${n}`; clips[s].x = level(mix([clips[s].x, 1], [zap, .34, .004]), .92);
  const r = `shot-skyhammer-${n}`; clips[r].x = level(trim(mix([clips[r].x, 1], [level(whoosh(1.1, 500, 2600, 41 + n, .16), 1), .5, .03]), 1.3, .3), .92);
  const c = `shot-cloudburst-${n}`; clips[c].x = level(mix([clips[c].x, 1], [level(fall(filter(bit("wood_hit_05", .7 + n * .05), "low", 700), .01, .07), 1), .5]), .92);
  // An explosion: a shotgun slowed to a rumble, a crack in front and rubble after.
  const blast = level(fall(A.squash(filter(pitch(gun("Mossberg/N_26P"), .36 - n * .03, hits(gun("Mossberg/N_26P"), { gap: .5 })[n] - .002, 1.9), "low", 2600), .5), .16, .42), 1), low = level(fall(filter(filter(pitch(gun("Model 12/K_17P"), .2, hits(gun("Model 12/K_17P"), { gap: .5 })[0] - .001, 1.2), "low", 110), "low", 160), .08, .32), 1), snap = level(fall(filter(pitch(gun("Mossberg/N_26P"), .8, hits(gun("Mossberg/N_26P"), { gap: .5 })[n] - .001, .2), "high", 900), .01, .04), 1), rubble = level(fall(filter(bit("wood_breaking_0" + (1 + n), .62), "low", 3200), .1, .4), 1);
  add("boom-" + n, level(trim(drive(mix([blast, 1], [low, .8], [snap, .5], [rubble, .22, .12]), 1.15), 1.9, .5), .94), "more");
}

// ---------- hands on a gun ----------
const rifle = open("dl/rel1.wav"), pistol = open("dl/rel2.wav"), clicks = open("dl/clicks.wav"), cock = open("dl/cock.wav");
const click = (t, k = 1, len = .16) => level(trim(pitch(clicks, k, t - .012, len), len, .07), 1);
const loud = (w, a, b, k = 1) => { const x = pitch({ x: w.x.slice(a * w.rate | 0, b * w.rate | 0), rate: w.rate }, k); return level(trim(x, 9, .05), 1); };
const parts = (w) => hits(w, { gap: .14, min: .12 }), rp = parts(rifle), pp = parts(pistol);
const thud = (k) => level(fall(filter(bit("wood_hit_05", k), "low", 900), .01, .05), 1);
const hand = {
  "out-0": mix([loud(rifle, rp[0] - .01, rp[0] + .22), .8], [click(5.102, .8), .3, .02]),
  "in-0": mix([loud(rifle, rp[1] - .01, rp[1] + .2), .9], [thud(.8), .5, .015]),
  "rack-0": mix([click(19.778, .72), .7], [click(20.902, .7), .8, .1], [thud(1.1), .3, .1]),
  "out-1": mix([loud(pistol, pp[0] - .01, pp[0] + .2, 1.06), .8]),
  "in-1": mix([loud(pistol, pp.at(-2) - .01, pp.at(-2) + .2, 1.04), .9], [thud(1.1), .35, .01]),
  "rack-1": mix([click(4.354, .9), .7], [click(8.638, .85), .75, .075]),
  "shell-0": mix([click(.212, .72), .7], [thud(1.3), .5, .012], [click(.886, .85, .1), .35, .07]),
  "shell-1": mix([click(2.19, .7), .7], [thud(1.2), .5, .01], [click(3.74, .85, .1), .35, .075]),
  "shell-2": mix([click(5.722, .72), .7], [thud(1.25), .5, .014], [click(.212, .8, .1), .35, .065]),
  "pump-0": mix([level(filter(loud(cock, .045, .47, .92), "low", 7500), 1), .75], [thud(.8), .45, .06], [thud(.9), .45, .2]),
  "bolt-0": mix([click(11.438, .75), .7], [click(12.194, .7), .6, .11], [click(13.15, .72), .65, .27], [click(19.778, .68), .8, .37], [thud(1), .35, .37]),
  "dry-0": click(3.74, 1.1, .1),
  // Lifting a gun: cloth, a strap, a hand closing round it.
  "raise-0": mix([whoosh(.22, 900, 2100, 21, .7), .35], [click(17.506, .7), .35, .06], [thud(1), .6, .12], [click(7.25, .7, .12), .4, .15]),
  "raise-1": mix([whoosh(.2, 1000, 2300, 22, .7), .35], [click(7.99, .7), .4, .07], [thud(1.15), .6, .13]),
};
for (const [k, x] of Object.entries(hand)) add(k, level(trim(x, .62, .08), .8), "tools");
const drop = [["keys_04", 1.1], ["hammer_03", 1.5], ["tools_12", 1.2]];
drop.forEach(([f, k], i) => { const t = level(fall(filter(bit(f, k), "high", 2500), .004, .03), 1); add("case-" + i, level(trim(mix([t, .9], [t, .5, .085 + i * .012], [t, .28, .14 + i * .01]), .3, .08), .7), "tools"); });

// Chests: two latches that snap, a lid that swings up on its hinge, and the
// steel clips of an ammo box.
add("latch-0", mix([level(bit("lock_open_01", .92, 0, .2), 1), .55], [level(trim(bit("lock_open_01", .86, .4, .3), .3, .1), 1), .9, .1], [thud(1), .5, .12]), "tools");
add("lid-0", level(trim(mix([level(bit("door_open_01", .8), 1), .9], [level(filter(bit("wood_cracking_02", .8, 0, .5), "low", 3800), 1), .3, .04], [whoosh(.5, 500, 1700, 71, .3), .5, .03], [thud(.7), .5, .34]), .7, .25), .85), "tools");
add("clasp-0", level(trim(mix([level(filter(bit("metal_open_01", 1.15), "low", 4200), 1), .8], [click(5.102, .8), .4, .07], [thud(1.1), .5, .1]), .5, .2), .85), "tools");

// A flask that breaks: thin glass from keys far too fast, then wet air.
for (const n of [0, 1]) add("flask-" + n, level(trim(mix([level(fall(filter(bit("keys_0" + (2 + n), 2.3), "high", 3000), .004, .05), 1), .7], [level(fall(filter(bit("keys_04", 1.9 - n * .1), "high", 2400), .003, .06), 1), .5, .035], [whoosh(.42, 2600, 500, 51 + n, .12), .6, .01]), .55, .15), .8), "tools");
// A gust: wind that swells, rushes past and is gone.
for (const n of [0, 1]) add("gust-" + n, level(trim(mix([whoosh(.95, 260, 1500, 61 + n, .22), 1], [whoosh(.7, 700, 3200, 63 + n, .18), .45, .03], [level(fall(filter(bit("wood_hit_05", .5), "low", 300), .02, .12), 1), .5]), 1, .3), .85), "tools");

// ---------- the pickaxe ----------
// Air pushed aside: a soft band of wind that opens and closes.
function whoosh(len, from, to, seed, lean = .45) {
  const r = A.dice(seed), n = Math.round(len * RATE), y = new Float32Array(n); let a = 0, b = 0, c = 0, slow = 0;
  for (let i = 0; i < n; i++) { const t = i / n, f = from * (to / from) ** t, g = 1 - Math.exp(-2 * Math.PI * f / RATE), h = 1 - Math.exp(-2 * Math.PI * f * .3 / RATE); const v = r() * 2 - 1; a += (v - a) * g; b += (a - b) * g; c += (b - c) * h; slow += (r() - .5 - slow) * .004; const e = t < lean ? Math.sin(t / lean * Math.PI / 2) ** 2.2 : Math.cos((t - lean) / (1 - lean) * Math.PI / 2) ** 1.7; y[i] = (b - c) * e * (1 + slow * 9); }
  return level(y, 1);
}
const swish = (n, k) => level(pitch(open(`sw/swishes/swish-${n}.wav`), k), 1);
[[1, .5, 31], [4, .46, 32], [7, .55, 33]].forEach(([n, k, s], i) => add("swing-" + i, level(trim(mix([whoosh(.3, 700, 2600 + i * 240, s, .5), .75], [swish(n, k), .5, .055], [whoosh(.2, 3400, 1500, s + 9, .4), .22, .08]), .36, .1), .85), "tools"));
// Pull it out: it slides off the back, the head sings a little, the grip lands in the palm.
[[2, .62, "metal_hit_03", .92], [9, .66, "tools_05", .8]].forEach(([n, k, ring, rk], i) => add("draw-" + i, level(trim(mix([whoosh(.26, 800, 3000, 41 + i, .55), .5], [swish(n, k), .35, .03], [level(env(filter(filter(bit(ring, rk), "high", 900), "low", 6500), (t) => Math.min(1, t / .012) * Math.exp(-t / .13)), 1), .34, .07], [level(fall(bit("wood_hit_05", .9 + i * .08), .015, .05), 1), .75, .2], [level(fall(filter(bit("qubodupImpactMeat01", 1.15), "low", 2200), .01, .05), 1), .4, .205]), .55, .12), .85), "tools"));
// Every hit has the tool, the thing it lands on and what comes loose.
const steel = (f, k, len = .09) => level(fall(filter(bit(f, k), "high", 700), .004, len / 3), 1);
const chips = (f, k, seed, n, over) => { const r = A.dice(seed); return mix(...Array.from({ length: n }, (_, i) => { const x = level(fall(bit(f, k * (.8 + r() * .7), .015, .09), .006, .02), 1); return [x, (.35 + r() * .5) * (1 - i / n * .6), .03 + over * r()]; })); };
const base = (f, k, tau = .09) => level(fall(bit(f, k), .02, tau), 1);
["wood_hammer_01", "wood_hit_04", "wood_hammer_02", "wood_hit_08"].forEach((f, i) => add("wood-" + i, level(trim(drive(mix([base(f, .92 - i * .02), 1], [base("qubodupImpactWood", 1 + i * .05), .7], [steel("metal_hit_01", .9 + i * .06), .2], [chips(i & 1 ? "wood_falling_05" : "wood_breaking_01", 1.05, 50 + i, 4, .13), .3]), 1.1), .42, .12), .9), "tools"));
["wood_slam_01", "wood_hit_09", "wood_slam_04"].forEach((f, i) => add("tree-" + i, level(trim(drive(mix([base(f, .86, .11), 1], [base("wood_hammer_01", .74 + i * .05), .6], [steel("metal_hit_03", .8 + i * .06), .14], [chips("wood_cracking_04", .85, 60 + i, 5, .16), .32]), 1.1), .48, .14), .9), "tools"));
[.98, 1.08, .9, 1.02].forEach((k, i) => add("brick-" + i, level(trim(drive(mix([base("qubodupImpactStone", k, .08), 1], [steel(["hammer_04", "hammer_01", "metal_hit_01", "hammer_02"][i], .82 + i * .04, .07), .42], [chips("qubodupImpactStone", 2.6, 70 + i, 7, .2), .3], [chips("hammer_03", .55, 80 + i, 4, .16), .1]), 1.1), .46, .14), .9), "tools"));
["metal_sheet_02", "metal_sheet_05", "metal_sheet_03", "metal_sheet_04"].forEach((f, i) => add("metal-" + i, level(trim(drive(mix([level(fall(bit(f, .82 + i * .03), .02, .13), 1), .9], [base("qubodupImpactMetal", 1 + i * .04), .7], [steel("metal_hit_01", .8 + i * .05), .4], [level(env(filter(bit("metal_hit_03", .7 + i * .05), "band", 1500 + i * 180, 1.2), (t) => Math.exp(-t / .16)), 1), .3]), 1.1), .5, .16), .9), "tools"));
["qubodupImpactMeat01", "qubodupImpactMeat02", "qubodupImpactMeat01"].forEach((f, i) => add("body-" + i, level(trim(drive(mix([base(f, [.95, 1, 1.12][i], .07), 1], [level(fall(filter(bit("wood_hit_09", .95 + i * .08), "low", 420), .01, .06), 1), .7]), 1.1), .3, .1), .88), "tools"));
// Shields are glassy: small bright rings, never a beep.
const glass = (f, k, tau) => level(fall(filter(bit(f, k), "high", 1700), .006, tau), 1);
[["metal_hit_02", 1.05, "keys_02", 1.1], ["tools_11", 1.05, "keys_06", .8]].forEach(([a, k, b, j], i) => add("shield-" + i, level(trim(mix([glass(a, k, .05), .8], [glass(b, j, .06), .5, .006], [level(fall(filter(bit("wood_hit_05", 1.3), "low", 900), .008, .03), 1), .35]), .26, .1), .8), "tools"));
add("shatter-0", level(trim(drive(mix([glass("metal_falling_02", .9, .3), .9], [glass("keys_07", .75, .3), .6, .01], [glass("keys_06", .62, .25), .5, .05], [chips("keys_04", .9, 91, 16, .5), .5], [base("wood_slam_04", .8, .09), .7]), 1.1), .95, .3), .9), "tools");
// Things that give way.
const crash = { wood: (i) => mix([base("wood_slam_01", .78, .16), 1], [level(bit("wood_breaking_0" + (i + 1), .8), 1), .75, .01], [level(bit("wood_falling_0" + [3, 5][i], .85), 1), .55, .1], [level(bit("wood_falling_06", .8), 1), .3, .22]), brick: (i) => mix([base("qubodupImpactStone", .7, .16), 1], [base("wood_slam_04", .7, .16), .6], [base("qubodupImpactStone", 1.2, .08), .6, .09 + i * .02], [base("qubodupImpactStone", 1.5, .06), .45, .2], [chips("qubodupImpactStone", 2.2, 100 + i, 22, .6), .5]), metal: (i) => mix([base("metal_slam_01", .85, .2), 1], [level(bit("metal_sheet_0" + [3, 6][i], .72), 1), .7, .015], [level(bit("metal_falling_01", .85, .05, .95), 1), .4, .1], [level(bit("metal_sheet_02", .65), 1), .4, .2]) };
for (const k in crash) for (const i of [0, 1]) add(`break-${k}-${i}`, level(trim(drive(crash[k](i), 1.1), .95, .35), .92), "tools");
// Building: quick, solid, not tiring to hear a hundred times.
const put = { wood: [["wood_close_01", 1.05], ["wood_misc_06", 1.1]], brick: [["qubodupImpactStone", 1.12], ["qubodupImpactStone", 1.25]], metal: [["metal_sheet_05", 1], ["metal_sheet_05", 1.1]] };
for (const k in put) put[k].forEach(([f, r], i) => add(`put-${k}-${i}`, level(trim(mix([base(f, r, .05), 1], [thud(.8), .5], [whoosh(.14, 1200, 2600, 120 + i, .3), .22]), .24, .08), .75), "tools"));
[["wood_hit_07", 1.2], ["wood_misc_08", 1.15]].forEach(([f, k], i) => add("edit-" + i, level(trim(mix([level(fall(bit(f, k), .008, .03), 1), .8], [whoosh(.16, 2200, 3800, 130 + i, .4), .35]), .2, .08), .7), "tools"));

// ---------- everything small ----------
const small = (name, x, len = .4, out = .1) => add(name, level(trim(x, len, out), .85), "life");
const cloth = (seed, len = .16, from = 700, to = 2200, lean = .35) => whoosh(len, from, to, seed, lean);
// Grit under a sole: a handful of tiny grains, packed close and never even.
function grit(seed, len, n, low, high) { const r = A.dice(seed), x = new Float32Array(Math.round(len * RATE)); for (let j = 0; j < n; j++) { const at = Math.floor(r() ** 1.5 * x.length * .8), tau = (.0012 + r() * .005) * RATE, g = .25 + r() * .75; for (let i = 0; i < tau * 5 && at + i < x.length; i++) x[at + i] += (r() * 2 - 1) * g * Math.exp(-i / tau) * Math.min(1, i / 12); } return level(filter(filter(x, "high", low), "low", high), 1); }
const sole = (k) => level(fall(filter(filter(bit("wood_hit_05", k), "low", 330), "high", 60), .012, .035), 1);
const under = {
  grass: (i) => [[grit(200 + i, .13, 34, 700, 5200), .55], [cloth(210 + i, .14, 900, 2600), .3], [sole(.8 + i * .05), .75]],
  snow: (i) => [[grit(220 + i, .17, 90, 420, 2900), .8], [sole(.7 + i * .04), .5]],
  sand: (i) => [[grit(240 + i, .16, 120, 900, 4200), .5], [cloth(250 + i, .16, 600, 1500), .4], [sole(.66 + i * .04), .55]],
  wood: (i) => [[level(fall(filter(bit(["wood_hit_07", "wood_hit_02", "wood_hit_04", "wood_misc_08"][i], .82 + i * .03), "low", 2600), .012, .035), 1), .8], [sole(.95), .7], [grit(260 + i, .05, 6, 900, 4000), .1]],
  brick: (i) => [[level(fall(filter(bit("qubodupImpactStone", 1.5 + i * .12), "low", 3200), .008, .022), 1), .65], [sole(1.05), .7], [grit(270 + i, .07, 14, 1500, 6000), .2]],
  metal: (i) => [[level(fall(filter(bit(["metal_sheet_01", "metal_sheet_06", "metal_sheet_05", "metal_sheet_02"][i], .8), "low", 2400), .012, .05), 1), .7], [sole(.9), .75]],
};
for (const k in under) for (const i of [0, 1, 2, 3]) small(`step-${k}-${i}`, mix(...under[k](i)), .24, .08);
for (const i of [0, 1]) {
  small("jump-" + i, mix([cloth(300 + i, .22, 500, 1900, .3), .7], [sole(1), .6], [grit(302 + i, .06, 10, 900, 4200), .2]), .26, .1);
  small("land-" + i, mix([level(fall(filter(bit("wood_slam_01", .7 + i * .06), "low", 420), .03, .07), 1), 1], [cloth(306 + i, .2, 1500, 500, .1), .45, .01], [level(filter(bit("tools_12", .8), "low", 3500), 1), .12, .03], [grit(308 + i, .1, 22, 800, 4600), .25]), .42, .15);
  small("slide-" + i, mix([grit(310 + i, .75, 420, 500, 3400), .6], [whoosh(.8, 900, 380, 312 + i, .1), .7]), .8, .4);
}
// Up in the air: cloth that catches the wind, then wind and canopy that go on for as long as you do.
small("glide-0", mix([level(fall(filter(bit("wood_slam_04", .55), "low", 500), .03, .12), 1), .8], [whoosh(.5, 400, 2100, 320, .22), .9], [whoosh(.18, 2600, 900, 321, .1), .5, .02], [whoosh(.2, 1800, 700, 322, .2), .4, .22], [level(filter(bit("metal_open_01", .9), "low", 3000), 1), .22, .05]), .8, .35);
small("fold-0", mix([whoosh(.34, 1900, 500, 323, .3), .8], [level(filter(bit("tools_05", .9), "low", 3000), 1), .25, .06]), .4, .2);
function air(len, seed, low, high, wave) { const r = A.dice(seed), n = Math.round((len + .7) * RATE), x = new Float32Array(n); let g = 1, to = 1; for (let i = 0; i < n; i++) { if (i % 2400 === 0) to = .55 + r() * .45; g += (to - g) * .00012; x[i] = (r() * 2 - 1) * g * (wave ? wave(i / RATE) : 1); } return level(A.loop(filter(filter(filter(x, "low", high), "low", high), "high", low), len), .8); }
add("wind-0", air(4, 330, 120, 900), "life");
add("canopy-0", air(3, 331, 90, 620, (t) => .35 + .65 * Math.max(0, Math.sin(t * 2 * Math.PI * 7 + Math.sin(t * 9) * 1.4)) ** 2), "life");
// What you hit answers at once: flesh is dull, shield is glass, a head rings.
const tap_ = level(bit("metal_hit_02", 1.1, 0, .03), 1), glint = level(bit("keys_02", 1.3, 0, .03), 1);
for (const i of [0, 1, 2]) small("mark-body-" + i, mix([level(fall(filter(bit("wood_hit_07", 1.3 + i * .06), "low", 3600), .004, .014), 1), .9], [level(fall(filter(bit("qubodupImpactMeat01", 1.3), "low", 1200), .008, .025), 1), .6]), .12, .05);
for (const i of [0, 1]) small("mark-shield-" + i, mix([A.chimes(glint, 1500 * (1 + i * .06), .045, [[1, 1], [1.52, .5], [2.7, .3]]), .7], [level(fall(filter(bit("wood_hit_07", 1.6), "low", 3000), .003, .012), 1), .6]), .2, .1);
small("mark-head-0", mix([A.chimes(tap_, 1318, .11), .9], [A.chimes(tap_, 1976, .08), .4, .012], [level(fall(filter(bit("wood_hit_07", 1.2), "low", 2600), .005, .016), 1), .7]), .45, .2);
small("kill-0", mix([base("wood_slam_01", .8, .08), .8], [A.chimes(tap_, 659, .2), .5, .02], [A.chimes(tap_, 988, .22), .6, .09], [A.chimes(glint, 1976, .12), .16, .1], [whoosh(.4, 600, 2400, 340, .3), .25]), 1, .5);
small("knock-0", mix([base("wood_slam_04", .8, .07), .8], [A.chimes(tap_, 587, .16), .55, .02], [A.chimes(tap_, 784, .16), .4, .08]), .7, .35);
// Bells for good news. One of them, played at other speeds, makes every tune in the game.
small("bell-0", A.chimes(level(mix([tap_, 1], [glint, .5]), 1), 784, .24), 1.1, .5);
small("good-0", mix([A.chimes(tap_, 659, .16), .7], [A.chimes(tap_, 988, .2), .8, .08]), .9, .45);
small("ping-0", mix([A.chimes(glint, 1175, .1), .8], [A.chimes(glint, 1568, .13), .7, .07]), .6, .3);
{ const notes = [[523, 0], [659, .13], [784, .26], [1047, .42], [784, .42], [659, .42], [523, .43], [1319, .72], [1047, .72], [784, .73]]; const x = mix(...notes.map(([f, t], i) => [A.chimes(tap_, f, .5), t < .4 ? .5 : .42, t]), ...notes.slice(3, 7).map(([f, t]) => [A.chimes(tap_, f / 2, .7), .4, t]), [level(whoosh(1.2, 300, 3000, 350, .4), 1), .16], [base("wood_slam_04", .6, .2), .5, .42]); add("win-0", level(trim(mix([level(x, 1), 1], [level(A.space(x.slice(0, RATE), { len: 1.2, tau: .4, from: 3000, to: 900, seed: 9 }), 1), .22]), 2.8, 1.4), .85), "life"); }
// Blueprints, tiles and pieces: paper, pencil and small wooden clicks.
small("plan-0", mix([whoosh(.2, 1300, 3600, 360, .25), .7], [grit(361, .12, 18, 1800, 6000), .25, .02], [level(fall(bit("wood_hit_07", 1.35), .006, .02), 1), .5, .07]), .28, .12);
for (const i of [0, 1]) small("piece-" + i, mix([level(fall(filter(bit("wood_misc_08", 1.35 + i * .08), "low", 4200), .005, .016), 1), .8], [cloth(364 + i, .08, 1500, 3000), .25]), .12, .05);
small("open-0", mix([whoosh(.16, 1500, 3400, 366, .3), .6], [level(fall(bit("wood_hit_07", 1.1), .008, .03), 1), .7, .02], [A.chimes(glint, 1175, .05), .18, .03]), .26, .1);
for (const i of [0, 1, 2]) small("tile-" + i, mix([level(fall(filter(bit("wood_hit_07", 1.6 + i * .1), "low", 4600), .004, .012), 1), .9], [A.chimes(glint, 1400 + i * 120, .025), .2]), .1, .05);
// Into the pockets: a gun, rounds, planks, stones, plates, a bottle. And out again.
for (const i of [0, 1]) small("take-gun-" + i, mix([cloth(370 + i, .2), .5], [level(filter(hand["in-" + i], "low", 4200), 1), .6, .07], [thud(1), .55, .1]), .42, .16);
small("take-ammo-0", mix([level(filter(hand["shell-0"], "low", 4400), 1), .7], [level(filter(hand["shell-1"], "low", 4400), 1), .5, .06], [level(filter(hand["shell-2"], "low", 4400), 1), .35, .12], [cloth(374, .2), .3]), .36, .14);
small("take-wood-0", mix([level(fall(bit("wood_close_01", 1.2), .02, .05), 1), .8], [level(fall(bit("wood_hit_07", 1.05), .01, .03), 1), .5, .07]), .28, .1);
small("take-brick-0", mix([level(fall(bit("qubodupImpactStone", 1.5), .012, .035), 1), .7], [level(fall(bit("qubodupImpactStone", 1.9), .01, .025), 1), .5, .07]), .28, .1);
small("take-metal-0", mix([level(fall(filter(bit("metal_sheet_05", 1.3), "low", 4000), .012, .05), 1), .7], [level(fall(filter(bit("metal_sheet_02", 1.5), "low", 4000), .01, .04), 1), .4, .07]), .3, .1);
small("take-item-0", mix([cloth(376, .18), .5], [level(fall(filter(bit("wood_hit_05", 1.4), "low", 1500), .01, .04), 1), .6, .06], [A.chimes(glint, 1760, .04), .2, .06]), .3, .12);
small("drop-0", mix([cloth(378, .16, 1600, 600), .5], [level(fall(filter(bit("wood_hit_05", .9), "low", 1100), .015, .05), 1), .8, .1], [level(filter(hand["out-0"], "low", 3600), 1), .25, .1]), .36, .14);
// Menus: soft and short.
small("over-0", level(fall(filter(bit("wood_hit_07", 1.9), "low", 3000), .003, .01), 1), .07, .04);
small("click-0", mix([level(fall(filter(bit("wood_misc_08", 1.2), "low", 3600), .006, .02), 1), .9], [A.chimes(glint, 988, .04), .22, .004]), .2, .1);
// The storm bites, and warns before it moves.
for (const i of [0, 1]) small("storm-" + i, mix([grit(390 + i, .3, 160, 900, 4800), .5], [whoosh(.32, 1800, 420, 392 + i, .12), .8], [level(fall(filter(bit("wood_hit_05", .5), "low", 220), .03, .1), 1), .6]), .4, .2);
{ const horn = mix(...[[110, 1], [165, .6], [220, .5], [330, .18]].map(([f, g], j) => { const n = Math.round(2.2 * RATE), x = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { const t = i / RATE; p += 2 * Math.PI * f * (1 + .0025 * Math.sin(t * 31 + j)) / RATE; x[i] = Math.tanh(Math.sin(p) * 1.4) * Math.min(1, t / .5) * Math.min(1, (2.2 - t) / .9); } return [x, g]; })); add("warn-0", level(trim(mix([level(filter(horn, "low", 700), 1), .7], [level(whoosh(2.2, 200, 700, 396, .4), 1), .6]), 2.2, .8), .85), "life"); }

// ---------- pack ----------
mkdirSync(out, { recursive: true }); const index = {}, sheets = {};
// Shots are already round. Everything else loses its bite here: knocks keep some
// sparkle, small metal clicks keep the least. Then all of them are made equally
// loud, so the numbers in sounds.mjs say how loud a thing is and nothing else.
const EVEN = 10 ** (-20 / 20), soft = (name) => /^(shot|boom|wind|canopy|bell|good|ping|win|warn|kill|knock|mark-head)/.test(name) ? null : /^(case|dry|out|in|rack|shell|bolt|pump|shatter|flask|shield|clasp|latch)/.test(name) ? { rise: .0009, bite: -7, top: 5600 } : /^(metal|break|draw)/.test(name) ? { rise: .0014, bite: -6, top: 5800 } : { rise: .0014, bite: -4, top: 6800 };
for (const [name, c] of Object.entries(clips)) { const s = soft(name); if (s) { const top = A.peak(c.x); c.x = level(A.soften(c.x, s), top); } c.gain = +Math.min(1.6, EVEN / A.loudness(c.x)).toFixed(3); }
for (const [name, { x, file, gain }] of Object.entries(clips)) { if (x.some((v) => !Number.isFinite(v))) throw new Error("bad sound " + name); const s = sheets[file] ??= { n: 0, list: [] }; index[name] = [file, +(s.n / RATE).toFixed(5), +(x.length / RATE).toFixed(4), gain]; s.list.push(x); s.n += x.length + 441; }
for (const [file, { n, list }] of Object.entries(sheets)) { const all = new Float32Array(n); let at = 0; for (const x of list) { all.set(x, at); at += x.length + 441; } A.write(new URL(file + ".wav", out), all); console.log(file, (n / RATE).toFixed(1) + "s", Math.round(n * 2 / 1024) + " KB"); }
writeFileSync(new URL("../clips.mjs", out), "// Made by scripts/sounds/make.mjs: which sheet a sound is on, where it starts, how long it lasts\n// and the volume that makes it as loud as all the others.\nexport const clips = {\n" + Object.entries(index).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join("") + "};\n");
if (process.argv[3]) for (const [name, { x }] of Object.entries(clips)) A.write(process.argv[3] + "/" + name + ".wav", x);
