// Builds the game's gun and tool sounds from public domain (CC0) recordings.
// node scripts/sounds/make.mjs <folder with the recordings>
import { mkdirSync, writeFileSync } from "node:fs";
import * as A from "./dsp.mjs";
const { RATE, pitch, filter, fall, env, drive, level, mix, trim, hits } = A, src = process.argv[2], out = new URL("../../Public/stride/sounds/", import.meta.url), cache = new Map();
const open = (f) => { if (!cache.has(f)) cache.set(f, A.read(src + "/" + f)); return cache.get(f); };
const gun = (f) => open("guns/Prepared SFX Library/" + f + ".wav"), bit = (f, k = 1, at = 0, len = 9) => pitch(open("dec/" + f + ".wav"), k, at, len);
const clips = {}, add = (name, x, file) => { clips[name] = { x, file }; };

// ---------- guns ----------
// from: the recording, k: speed (lower is bigger), len: seconds kept, tail: how
// fast the echo dies, low: weight, snap: crack, dull: cut the highs above this.
function shot(from, n, { k = 1, len = .7, hold = .05, tail = .16, low = .8, snap = .35, dull, push = 2.2, body = 0 }) {
  const w = gun(from), at = hits(w, { gap: .5 }), start = Math.max(0, at[n % at.length] - .0015);
  let main = filter(filter(pitch(w, k, start, len), "high", 62), "high", 62); main = filter(filter(filter(main, "peak", 95, .5, -9), "peak", 420, .8, 4), "peak", 2300, .7, 7); main = level(fall(A.squash(main, .5), hold, tail), 1);
  const deep = level(fall(filter(filter(pitch(w, k * .46, start, Math.min(len, .4)), "low", 150), "low", 210), .02, .085), 1);
  const crack = level(fall(filter(pitch(w, k * 1.05, start, .09), "high", 2600), .006, .02), 1);
  let x = mix([main, 1], [deep, low * .32], [crack, snap]);
  if (body) x = filter(x, "peak", 230, .9, body);
  x = drive(level(x, 1), push); if (dull) x = filter(filter(x, "low", dull), "low", dull * 1.3);
  return level(trim(x, len, Math.min(.2, len * .4)), .92);
}
const guns = {
  scar: ["AR-15/D_24P", { k: .94, len: .62, tail: .13, low: .95, snap: .4, body: 3 }],
  twin: ["Carl Gustav M45/G_20P", { k: 1.08, len: .34, hold: .035, tail: .07, low: .5, snap: .45 }],
  stinger: ["Bersa/F_41P", { k: 1.12, len: .34, hold: .03, tail: .075, low: .6, snap: .4 }],
  thunder: ["Mossberg/N_26P", { k: .9, len: 1.0, tail: .22, low: 1.1, snap: .3, push: 2.8 }],
  tac: ["Nova/O_17P", { k: 1.04, len: .8, tail: .16, low: .95, snap: .35, push: 2.6 }],
  havoc: ["CD/H_16P", { k: .96, len: .95, tail: .2, low: 1.05, snap: .35, push: 2.7 }],
  legendary: ["Model 12/K_17P", { k: .82, len: 1.15, tail: .26, low: 1.25, snap: .3, push: 3 }],
  hunting: ["Mosin Nagant/M_26P", { k: .86, len: 1.6, hold: .07, tail: .42, low: 1.1, snap: .4, push: 2.6 }],
  sidekick: ["Walther PPQ/X_31P", { k: 1.02, len: .45, tail: .1, low: .6, snap: .4 }],
  drumline: ["SKS/U_19P", { k: 1.08, len: .5, tail: .1, low: .75, snap: .4 }],
  pathfinder: ["Tikka/W_24P", { k: 1, len: 1.05, tail: .26, low: .95, snap: .4 }],
  whirlwind: ["Walther PPQ/X_31P", { k: .84, len: .3, hold: .03, tail: .06, low: .85, snap: .3, body: 2 }],
  skyrail: ["Arisaka/E_18P", { k: .74, len: 1.5, hold: .09, tail: .4, low: 1.3, snap: .5, push: 3.2 }],
  doorknocker: ["CD/H_16P", { k: .8, len: 1.05, tail: .22, low: 1.35, snap: .25, push: 3.2 }],
  longhorn: ["Smith & Wesson 642/V_22P", { k: .8, len: .95, tail: .22, low: 1.1, snap: .35, push: 2.6 }],
  nightcap: ["Ruger Mark III/R_30P", { k: .8, len: .24, hold: .02, tail: .045, low: .45, snap: .12, dull: 2300, push: 1.5 }],
  sunspear: ["AK-47/C_31P", { k: .97, len: .62, tail: .14, low: .95, snap: .4, body: 2 }],
  kingsroar: ["Mossberg/N_26P", { k: .72, len: 1.35, hold: .08, tail: .32, low: 1.4, snap: .3, push: 3.4 }],
};
for (const [id, [from, how]] of Object.entries(guns)) for (const n of [0, 1]) add(`shot-${id}-${n}`, shot(from, n, { ...how, k: how.k * (n ? .985 : 1) }), "guns");
// Two of them have something extra.
for (const n of [0, 1]) {
  const zap = level(env(filter(bit("metal_spring_02", .7), "high", 500), (t) => Math.exp(-t / .3)), 1); clips[`shot-skyrail-${n}`].x = level(mix([clips[`shot-skyrail-${n}`].x, 1], [zap, .28, .03]), .92);
  // The crossbow: a string that snaps, wood that knocks and a bolt that leaves.
  add(`shot-thornbow-${n}`, level(trim(mix([level(bit("wood_hammer_02", 1.25 - n * .06), 1), .8], [level(fall(filter(bit("metal_spring_01", .8 + n * .05, .02), "low", 5200), .02, .07), 1), .4], [whoosh(.24, 2600, 700, 3 + n, .5), .55, .015]), .5, .15), .85), "guns");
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
["wood_hammer_01", "wood_hit_04", "wood_hammer_02", "wood_hit_08"].forEach((f, i) => add("wood-" + i, level(trim(drive(mix([base(f, .92 - i * .02), 1], [base("qubodupImpactWood", 1 + i * .05), .7], [steel("metal_hit_01", .9 + i * .06), .2], [chips(i & 1 ? "wood_falling_05" : "wood_breaking_01", 1.05, 50 + i, 4, .13), .3]), 1.7), .42, .12), .9), "tools"));
["wood_slam_01", "wood_hit_09", "wood_slam_04"].forEach((f, i) => add("tree-" + i, level(trim(drive(mix([base(f, .86, .11), 1], [base("wood_hammer_01", .74 + i * .05), .6], [steel("metal_hit_03", .8 + i * .06), .14], [chips("wood_cracking_04", .85, 60 + i, 5, .16), .32]), 1.7), .48, .14), .9), "tools"));
[.98, 1.08, .9, 1.02].forEach((k, i) => add("brick-" + i, level(trim(drive(mix([base("qubodupImpactStone", k, .08), 1], [steel(["hammer_04", "hammer_01", "metal_hit_01", "hammer_02"][i], .82 + i * .04, .07), .42], [chips("qubodupImpactStone", 2.6, 70 + i, 7, .2), .3], [chips("hammer_03", .55, 80 + i, 4, .16), .1]), 1.9), .46, .14), .9), "tools"));
["metal_sheet_02", "metal_sheet_05", "metal_sheet_03", "metal_sheet_04"].forEach((f, i) => add("metal-" + i, level(trim(drive(mix([level(fall(bit(f, .82 + i * .03), .02, .13), 1), .9], [base("qubodupImpactMetal", 1 + i * .04), .7], [steel("metal_hit_01", .8 + i * .05), .4], [level(env(filter(bit("metal_hit_03", .7 + i * .05), "band", 1500 + i * 180, 1.2), (t) => Math.exp(-t / .16)), 1), .3]), 1.6), .5, .16), .9), "tools"));
["qubodupImpactMeat01", "qubodupImpactMeat02", "qubodupImpactMeat01"].forEach((f, i) => add("body-" + i, level(trim(drive(mix([base(f, [.95, 1, 1.12][i], .07), 1], [level(fall(filter(bit("wood_hit_09", .95 + i * .08), "low", 420), .01, .06), 1), .7]), 1.6), .3, .1), .88), "tools"));
// Shields are glassy: small bright rings, never a beep.
const glass = (f, k, tau) => level(fall(filter(bit(f, k), "high", 1700), .006, tau), 1);
[["metal_hit_02", 1.05, "keys_02", 1.1], ["tools_11", 1.05, "keys_06", .8]].forEach(([a, k, b, j], i) => add("shield-" + i, level(trim(mix([glass(a, k, .05), .8], [glass(b, j, .06), .5, .006], [level(fall(filter(bit("wood_hit_05", 1.3), "low", 900), .008, .03), 1), .35]), .26, .1), .8), "tools"));
add("shatter-0", level(trim(drive(mix([glass("metal_falling_02", .9, .3), .9], [glass("keys_07", .75, .3), .6, .01], [glass("keys_06", .62, .25), .5, .05], [chips("keys_04", .9, 91, 16, .5), .5], [base("wood_slam_04", .8, .09), .7]), 1.4), .95, .3), .9), "tools");
// Things that give way.
const crash = { wood: (i) => mix([base("wood_slam_01", .78, .16), 1], [level(bit("wood_breaking_0" + (i + 1), .8), 1), .75, .01], [level(bit("wood_falling_0" + [3, 5][i], .85), 1), .55, .1], [level(bit("wood_falling_06", .8), 1), .3, .22]), brick: (i) => mix([base("qubodupImpactStone", .7, .16), 1], [base("wood_slam_04", .7, .16), .6], [base("qubodupImpactStone", 1.2, .08), .6, .09 + i * .02], [base("qubodupImpactStone", 1.5, .06), .45, .2], [chips("qubodupImpactStone", 2.2, 100 + i, 22, .6), .5]), metal: (i) => mix([base("metal_slam_01", .85, .2), 1], [level(bit("metal_sheet_0" + [3, 6][i], .72), 1), .7, .015], [level(bit("metal_falling_01", .85, .05, .95), 1), .4, .1], [level(bit("metal_sheet_02", .65), 1), .4, .2]) };
for (const k in crash) for (const i of [0, 1]) add(`break-${k}-${i}`, level(trim(drive(crash[k](i), 1.7), .95, .35), .92), "tools");
// Building: quick, solid, not tiring to hear a hundred times.
const put = { wood: [["wood_close_01", 1.05], ["wood_misc_06", 1.1]], brick: [["qubodupImpactStone", 1.12], ["qubodupImpactStone", 1.25]], metal: [["metal_sheet_05", 1], ["metal_sheet_05", 1.1]] };
for (const k in put) put[k].forEach(([f, r], i) => add(`put-${k}-${i}`, level(trim(mix([base(f, r, .05), 1], [thud(.8), .5], [whoosh(.14, 1200, 2600, 120 + i, .3), .22]), .24, .08), .75), "tools"));
[["wood_hit_07", 1.2], ["wood_misc_08", 1.15]].forEach(([f, k], i) => add("edit-" + i, level(trim(mix([level(fall(bit(f, k), .008, .03), 1), .8], [whoosh(.16, 2200, 3800, 130 + i, .4), .35]), .2, .08), .7), "tools"));

// ---------- pack ----------
mkdirSync(out, { recursive: true }); const index = {}, sheets = {};
for (const [name, { x, file }] of Object.entries(clips)) { if (x.some((v) => !Number.isFinite(v))) throw new Error("bad sound " + name); const s = sheets[file] ??= { n: 0, list: [] }; index[name] = [file, +(s.n / RATE).toFixed(5), +(x.length / RATE).toFixed(4)]; s.list.push(x); s.n += x.length + 441; }
for (const [file, { n, list }] of Object.entries(sheets)) { const all = new Float32Array(n); let at = 0; for (const x of list) { all.set(x, at); at += x.length + 441; } A.write(new URL(file + ".wav", out), all); console.log(file, (n / RATE).toFixed(1) + "s", Math.round(n * 2 / 1024) + " KB"); }
writeFileSync(new URL("../clips.mjs", out), "// Made by scripts/sounds/make.mjs: which sheet a sound is on, where it starts and how long it lasts.\nexport const clips = {\n" + Object.entries(index).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},\n`).join("") + "};\n");
if (process.argv[3]) for (const [name, { x }] of Object.entries(clips)) A.write(process.argv[3] + "/" + name + ".wav", x);
