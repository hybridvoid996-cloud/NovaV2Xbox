// Match rules shared by every player: loot, the closing storm, the Skyliner's
// route and who plays with whom. Everything comes from the match seed, so all
// screens agree without sending it over the network.
import { seeded, places, clamp } from "./isle.mjs?v=2";
const { hypot, sin, cos, PI, floor, min } = Math;
export const CROWD = 30, STACK = 500;
// How many people share a team in each battle royale mode.
export const teamSizes = { solo: 1, duos: 2, trios: 3, squads: 4 };
export const ammoNames = { light: "Light ammo", medium: "Medium ammo", shells: "Shells", heavy: "Heavy ammo" };
// Same order as the weapon list in loadout.mjs.
export const guns = [
  { ammo: "medium", odds: 10, reach: 190, round: 60 }, { ammo: "light", odds: 14, reach: 80, round: 60 },
  { ammo: "light", odds: 24, reach: 90, round: 60 }, { ammo: "shells", odds: 12, reach: 30, round: 16 },
  { ammo: "shells", odds: 26, reach: 30, round: 16 }, { ammo: "shells", odds: 12, reach: 30, round: 12 },
  { ammo: "shells", odds: 5, reach: 34, round: 10 }, { ammo: "heavy", odds: 13, reach: 400, round: 10 },
];
// Shotguns hit hard up close and fade quickly. Other guns fade late.
export function falloff(index, distance) {
  const reach = guns[index].reach;
  if (distance > reach) return 0;
  return guns[index].ammo === "shells" ? 1 - .75 * clamp((distance - 6) / (reach - 6)) : 1 - .35 * clamp((distance - reach * .45) / (reach * .55));
}
export const supplies = [
  { id: "bandage", name: "Bandages", rarity: "Common", note: "Heals 15, up to 75", stack: 15, give: 5, seconds: 2.6, health: 15, cap: 75, odds: 30, tint: 0xf2efe6 },
  { id: "kit", name: "Med Kit", rarity: "Uncommon", note: "Heals to full", stack: 3, give: 1, seconds: 7, health: 100, cap: 100, odds: 20, tint: 0xff5a5a },
  { id: "cell", name: "Mini Shield", rarity: "Uncommon", note: "25 shield, up to 50", stack: 6, give: 3, seconds: 1.9, shield: 25, cap: 50, odds: 30, tint: 0x4fd1ff },
  { id: "tank", name: "Big Shield", rarity: "Rare", note: "50 shield", stack: 3, give: 1, seconds: 4.4, shield: 50, cap: 100, odds: 20, tint: 0x2f7bff },
];
export function shuffle(seed, list) { const r = dice(seed, 97, 1), out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; }
// What someone gets from using a supply, or null when it would do nothing.
export function use(supply, health, shield) {
  if (supply.health) return health >= supply.cap ? null : { health: min(supply.cap, health + supply.health), shield };
  return shield >= supply.cap ? null : { health, shield: min(supply.cap, shield + supply.shield) };
}
// Shield soaks damage before health does.
export function hurt(health, shield, amount, storm = false) {
  const soaked = storm ? 0 : min(shield, amount);
  return { health: Math.max(0, health - amount + soaked), shield: shield - soaked };
}
const draw = (list, roll) => { let n = roll * list.reduce((a, b) => a + b.odds, 0); return list.findIndex((it) => (n -= it.odds) < 0); };
const dice = (seed, salt, i) => { const r = seeded(Math.imul(seed ^ salt, 2654435761) + i * 7919); r(); return r; };
const gun = (r) => { const index = draw(guns, r()); return { kind: "gun", index }; };
const rounds = (type, n) => ({ kind: "ammo", type, n });
export const materials = { wood: "Wood", brick: "Brick", metal: "Metal" };
export const mats = (name, n) => ({ kind: "mats", wood: name === "wood", metal: name === "metal", n });
export const matOf = (item) => item.metal ? "metal" : item.wood ? "wood" : "brick";
const supply = (r) => { const index = draw(supplies, r()); return { kind: "supply", index, n: supplies[index].give }; };
export const chestThere = (seed, chest) => dice(seed, 11, chest.i)() < chest.odds;
export function chestLoot(seed, i) {
  const r = dice(seed, 23, i), g = gun(r), type = guns[g.index].ammo;
  const roll = r();
  return [g, rounds(type, guns[g.index].round), supply(r), mats(roll < .5 ? "wood" : roll < .8 ? "brick" : "metal", 40)];
}
export function ammoLoot(seed, i) {
  const r = dice(seed, 37, i), types = Object.keys(ammoNames), a = floor(r() * 4);
  return [types[a], types[(a + 1 + floor(r() * 3)) % 4]].map((t) => rounds(t, { light: 60, medium: 50, shells: 12, heavy: 8 }[t]));
}
export function floorItem(seed, i) {
  const r = dice(seed, 41, i), roll = r();
  if (roll > .82) return null;
  if (roll < .42) return gun(r);
  return roll < .64 ? supply(r) : ammoLoot(seed, i + 5000)[0];
}

// --- the Skyliner --------------------------------------------------------------
export const ship = { height: 265, speed: 46, doors: 3, last: .84 };
export function route(seed) {
  const r = dice(seed, 53, 1), a = r() * PI * 2, off = (r() - .5) * 260, length = 1240;
  const dx = sin(a), dz = cos(a), x = 30 + dz * off, z = 20 - dx * off;
  return { dx, dz, yaw: a, x: x - dx * length / 2, z: z - dz * length / 2, length, seconds: length / ship.speed };
}
export function shipAt(path, t) { const d = clamp(t / path.seconds) * path.length; return { x: path.x + path.dx * d, y: ship.height, z: path.z + path.dz * d }; }

// --- the storm -------------------------------------------------------------------
// Seconds to wait, seconds to close, radius afterwards, damage a second outside.
export const stages = [[70, 50, 300, 1], [55, 45, 175, 1], [45, 40, 95, 2], [35, 30, 48, 5], [25, 25, 20, 8], [20, 30, 0, 10]];
const OPEN = 660;
export function storm(seed) {
  const r = dice(seed, 67, 1), rings = [{ x: 30, z: 20, r: OPEN }];
  for (const [, , radius] of stages) {
    const last = rings.at(-1), a = r() * PI * 2;
    // The first circle always covers a good part of the land.
    const room = rings.length === 1 ? 130 : last.r - radius, d = Math.sqrt(r()) * room * .92;
    rings.push({ x: last.x + cos(a) * d, z: last.z + sin(a) * d, r: radius });
  }
  return rings;
}
export function stormAt(rings, t) {
  let start = 0;
  for (let i = 0; i < stages.length; i++) {
    const [wait, close, , harm] = stages[i], from = rings[i], to = rings[i + 1];
    if (t < start + wait) return { x: from.x, z: from.z, r: from.r, harm: i ? stages[i - 1][3] : harm, next: to, left: start + wait - t, closing: false, stage: i };
    start += wait;
    if (t < start + close) {
      const k = (t - start) / close;
      return { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k, r: from.r + (to.r - from.r) * k, harm, next: to, left: start + close - t, closing: true, stage: i };
    }
    start += close;
  }
  const end = rings.at(-1);
  return { x: end.x, z: end.z, r: 0, harm: stages.at(-1)[3], next: end, left: 0, closing: false, stage: stages.length };
}
export const inside = (zone, x, z) => hypot(x - zone.x, z - zone.z) <= zone.r;

// --- who plays ---------------------------------------------------------------------
const first = ["Pip", "Juno", "Moss", "Kestrel", "Bram", "Ozzy", "Wren", "Tully", "Fig", "Marlow", "Nix", "Sable", "Rook", "Clover", "Dune", "Ember", "Otis", "Vela", "Cog", "Lark"];
const second = ["", "", "", "42", "_x", "Jr", "Fox", "Bee", "99", "TV", "Byte", "Moth", "07"];
export function botNames(seed) {
  const r = dice(seed, 71, 1), used = new Set(), out = [];
  while (out.length < CROWD) { const n = first[floor(r() * first.length)] + second[floor(r() * second.length)]; if (!used.has(n)) { used.add(n); out.push(n); } }
  return out;
}
// players: [{id, party}]. Friends stay together, strangers fill the gaps and
// bots take every seat that is left. Returns id -> team, bots included.
export function seats(players, size = 1) {
  const teams = {}, real = [...players].sort((a, b) => a.id < b.id ? -1 : 1);
  const bots = Array.from({ length: Math.max(0, CROWD - real.length) }, (_, i) => "b" + i);
  if (size < 2) { [...real.map((p) => p.id), ...bots].forEach((id, i) => teams[id] = i); return teams; }
  const groups = [];
  for (const p of real.filter((p) => p.party)) {
    let g = groups.find((g) => g.party === p.party && g.ids.length < size);
    if (!g) groups.push(g = { party: p.party, ids: [] });
    g.ids.push(p.id);
  }
  for (const p of real.filter((p) => !p.party)) {
    let g = groups.find((g) => g.ids.length < size);
    if (!g) groups.push(g = { ids: [] });
    g.ids.push(p.id);
  }
  for (const id of bots) {
    let g = groups.find((g) => g.ids.length < size);
    if (!g) groups.push(g = { ids: [] });
    g.ids.push(id);
  }
  groups.forEach((g, i) => g.ids.forEach((id) => teams[id] = i));
  return teams;
}
// Where a team of bots heads first: somewhere they can reach from the route.
export function landing(seed, team, path) {
  const r = dice(seed, 83, team);
  const open = places.filter((p) => Math.abs((p.x - path.x) * path.dz - (p.z - path.z) * path.dx) < 330);
  const list = open.length ? open : places;
  return list[floor(r() * list.length)];
}
// The moment along the route that is closest to a place.
export const bail = (path, p) => clamp(((p.x - path.x) * path.dx + (p.z - path.z) * path.dz) / path.length, .1, .9) * path.seconds;
