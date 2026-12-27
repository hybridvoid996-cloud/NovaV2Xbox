// The rules of the special modes: where they are played, what is in the chests,
// who is on whose side, how the lava climbs and who has won. Everything comes
// from the match seed, so all screens agree. No drawing in here.
import * as R from "./rules.mjs?v=151";
import { seeded, places, SEA, clamp } from "./isle.mjs?v=147";
export { twistOf, twists, titleOf } from "./twists.mjs?v=1";
const { sin, cos, PI, floor, sqrt, min, max } = Math;
const dice = (seed, salt) => { const r = seeded(Math.imul(seed ^ salt, 2654435761)); r(); return r; };

// --- where and how fast --------------------------------------------------------
// [seconds to wait, seconds to close, radius afterwards, damage a second outside]
const STAY = 99999;
export const quick = [[65, 45, 165, 1], [40, 35, 95, 2], [35, 30, 50, 5], [25, 25, 22, 8], [15, 25, 0, 10]];
const rumble = [[70, 50, 115, 2], [70, 50, 75, 4], [STAY, 1, 75, 6]], fixed = [[STAY, 1, 46, 12]], peak = [[70, 50, 100, 3], [30, 30, 60, 5], [STAY, 1, 60, 7]];
// After this many circles nobody is sent back in any more.
export const REBOOTS = 3;
export const summit = { name: "Frostcrown Peak", x: -236, z: 282, r: 44, level: 14, top: 55 };
const reach = { quick: 270, rumble: 165, lava: 165, ladder: 46 };
const lines = { rumble: ["Crown Central", "Dustbowl Junction", "Skylark Station", "Copper Depot", "Ravenhold", "Maple Hollow"], quick: ["Crown Central", "Skylark Station", "Ravenhold"], ladder: ["Crown Central", "Dustbowl Junction", "Willowbrook", "Copper Depot", "Ravenhold", "Maple Hollow"] };
function over(r, c, wide, height, speed) {
  const yaw = r() * PI * 2, dx = sin(yaw), dz = cos(yaw), length = wide * 2;
  return { yaw, dx, dz, x: c.x - dx * wide, z: c.z - dz * wide, length, seconds: length / speed, height };
}
// The circles, the bus and the storm's clock for one match. Without a twist, or
// when the twist leaves the island alone, it is the usual battle royale.
export function planOf(twist, seed) {
  const kind = twist?.ladder ? "ladder" : twist?.lava ? "lava" : twist?.goal ? "rumble" : twist?.back ? "quick" : "";
  if (!kind) return { rings: R.storm(seed), path: R.route(seed), stages: R.stages };
  const r = dice(seed, 211), pick = r(), name = lines[kind]?.[floor(pick * lines[kind].length)], poi = kind === "lava" ? summit : places.find((p) => p.name === name);
  const stages = { quick, rumble, ladder: fixed, lava: peak }[kind], rings = [{ x: poi.x, z: poi.z, r: reach[kind] }];
  for (const [, , radius] of stages) {
    const last = rings.at(-1), a = r() * PI * 2, d = kind === "quick" ? sqrt(r()) * (last.r - radius) * .85 : kind === "rumble" ? r() * (last.r - radius) * .5 : 0;
    rings.push({ x: last.x + cos(a) * d, z: last.z + sin(a) * d, r: radius });
  }
  const ground = poi.level * 3.05, path = kind === "quick" ? over(r, poi, 300, 215, 46) : kind === "ladder" ? { ...over(r, poi, 60, ground + 60, 40), seconds: .01, poi } : { ...over(r, poi, kind === "lava" ? 120 : 145, ground + 105, 28), poi };
  // Bots only land inside the first circle.
  if (kind === "quick") path.within = { ...rings[0], r: rings[0].r - 20 };
  return { rings, path, stages, poi };
}

// --- sides -----------------------------------------------------------------------
// Two big teams. Friends stay together and real players are shared out evenly.
export function sides(players, crowd) {
  const teams = {}, count = [0, 0], real = [0, 0], groups = new Map(), half = crowd / 2;
  for (const p of [...players].sort((a, b) => a.id < b.id ? -1 : 1)) { const key = p.party ? "p" + p.party : "s" + p.id; groups.set(key, [...groups.get(key) || [], p.id]); }
  for (const ids of [...groups.values()].sort((a, b) => b.length - a.length)) { const side = real[1] < real[0] ? 1 : 0; for (const id of ids) { const at = count[side] < half ? side : 1 - side; teams[id] = at; count[at]++; real[at]++; } }
  for (let i = 0; i < crowd - players.length; i++) { const at = count[1] < count[0] ? 1 : 0; teams["b" + i] = at; count[at]++; }
  return teams;
}
export const seatsOf = (twist, players, size) => !twist ? R.seats(players, size) : size > 4 ? sides(players.slice(0, twist.crowd), twist.crowd) : R.seats(players.slice(0, twist.crowd), size, twist.crowd);

// --- loot --------------------------------------------------------------------------
// Solid Gold: the same chests, but with only the best guns and twice the rest.
export const golden = [0, 6, 11, 12, 27], mythic = [20, 21, 28];
function gild(seed, i, item) {
  if (item?.kind === "mats") return { ...item, n: item.n * 2 };
  if (item?.kind !== "gun" || R.guns[item.index].gadget || golden.includes(item.index) || mythic.includes(item.index)) return item;
  const r = dice(seed + i * 131, 307), n = r(), index = n < .1 ? mythic[floor(r() * 3)] : n < .16 ? 27 : golden[floor(r() * 4)];
  return { kind: "gun", index };
}
export function lootOf(twist, seed) {
  const fit = (list, i) => {
    if (twist?.gold) { const g = gild(seed, i, list.find((x) => x.kind === "gun")), more = R.chestLoot(seed + 77, i).find((x) => x.kind === "supply"); list = list.map((x, k) => x.kind === "gun" && !R.guns[x.index].gadget ? g : x.kind === "ammo" && k === 1 ? { kind: "ammo", type: R.guns[g.index].ammo, n: R.guns[g.index].round * 2 } : gild(seed, i, x)); if (more) list.push(more); }
    return twist?.zero ? list.filter((x) => x.kind !== "mats") : list;
  };
  return { chest: (i) => fit(R.chestLoot(seed, i), i), floor: (i) => twist?.gold ? gild(seed, i + 9000, R.floorItem(seed, i)) : R.floorItem(seed, i) };
}

// --- overshield ----------------------------------------------------------------------
// Sits on top of your shield, and grows back once nobody has hit you for a while.
export const GUARD = 50, GUARD_WAIT = 4, GUARD_RATE = 12;
export function soak(guard, amount) { const taken = min(guard, amount); return { guard: guard - taken, amount: amount - taken }; }
export const regrow = (guard, since, dt) => since < GUARD_WAIT ? guard : min(GUARD, guard + GUARD_RATE * dt);

// --- lava ----------------------------------------------------------------------------
// t: seconds since the match began. Slow at first, quicker once the peak is gone.
export const LAVA_AT = 30, LAVA_HARM = 20;
export function lavaAt(t) {
  if (t < LAVA_AT) return -Infinity;
  const s = t - LAVA_AT, climb = (summit.top - SEA) / .5;
  return min(130, s < climb ? SEA + .1 + s * .5 : summit.top + .1 + (s - climb) * .6);
}

// --- keeping score --------------------------------------------------------------------
// Gun Game goes from the easy guns to the hard ones. The last step is the pickaxe.
export const steps = [0, 28, 21, 2, 26, 24, 5, 9, 17, 23, 8, 7];
export const TOP = steps.length;
export const gunAt = (rung) => rung >= TOP ? -1 : steps[max(0, rung)];
// people: Map of id -> {id, team}. add() hears every elimination once.
export function scores(twist) {
  const points = new Map(), get = (k) => points.get(k) || 0, key = (p) => twist.ladder ? p.id : p.team; let won = null;
  return {
    points, of: (p) => get(key(p)), get,
    // axe: by got them with the pickaxe. Returns who lost a step, if anybody.
    add(p, by, axe) {
      if (won !== null || !by || by === p) return null; const k = key(by), n = get(k);
      if (twist.ladder) { if (n >= TOP) { if (!axe) return null; won = by.id; return null; } points.set(k, n + 1); if (axe && get(p.id) > 0) { points.set(p.id, get(p.id) - 1); return p; } return null; }
      points.set(k, n + 1); if (n + 1 >= twist.goal) won = by.team; return null;
    },
    get winner() { return won; },
    rows: () => [...points], load(rows) { for (const [k, n] of rows) if (Number.isFinite(n)) points.set(k, clamp(n, 0, 999)); },
    // Best first.
    board: (ids) => [...ids].sort((a, b) => get(b) - get(a) || (a < b ? -1 : 1)),
  };
}
