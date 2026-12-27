// Match rules shared by every player: loot, the closing storm, the Skyliner's
// route and who plays with whom. Everything comes from the match seed, so all
// screens agree without sending it over the network.
import { seeded, places, clamp } from "./isle.mjs?v=147";
const { hypot, sin, cos, PI, floor, min } = Math;
export const CROWD = 30, STACK = 500;
// How many people share a team in each battle royale mode.
export const teamSizes = { lateSolo:1, lateDuos:2, lateTrios:3, solo: 1, duos: 2, trios: 3, squads: 4 };
export const ammoNames = { light: "Light ammo", medium: "Medium ammo", shells: "Shells", heavy: "Heavy ammo" };
// Same order as the weapon list in loadout.mjs.
export const guns = [
  { ammo: "medium", odds: 10, reach: 190, round: 60 }, { ammo: "light", odds: 14, reach: 80, round: 60 },
  { ammo: "light", odds: 24, reach: 90, round: 60 }, { ammo: "shells", odds: 12, reach: 30, round: 16 },
  { ammo: "shells", odds: 26, reach: 30, round: 16 }, { ammo: "shells", odds: 12, reach: 30, round: 12 },
  { ammo: "shells", odds: 5, reach: 34, round: 10 }, { ammo: "heavy", odds: 13, reach: 400, round: 10 },
  { ammo: "light", odds: 22, reach: 95, round: 48 }, { ammo: "medium", odds: 16, reach: 210, round: 60 },
  { ammo: "heavy", odds: 9, reach: 330, round: 14 }, { ammo: "light", odds: 5, reach: 95, round: 90 }, { ammo: "heavy", odds: 4, reach: 420, round: 9 },
  // Movement gear shares the numbers but needs no ammo. `clip` is what you find.
  { gadget: true, ammo: null, odds: 0, share: 5, reach: 0, round: 0, clip: 3 }, { gadget: true, ammo: null, odds: 0, share: 3, reach: 0, round: 0, clip: 8 }, { gadget: true, ammo: null, odds: 0, share: 3, reach: 0, round: 0, clip: 1 },
  { ammo: "shells", odds: 9, reach: 24, round: 12 }, { ammo: "heavy", odds: 8, reach: 150, round: 12 },
  { ammo: "light", odds: 13, reach: 85, round: 56 }, { ammo: "heavy", odds: 7, reach: 170, round: 8 },
  // Mythics only come out of Star Chests.
  { ammo: "medium", odds: 0, reach: 220, round: 90, myth: true }, { ammo: "shells", odds: 0, reach: 36, round: 18, myth: true },
  { ammo: "light", odds: 20, reach: 80, round: 60 }, { ammo: "medium", odds: 14, reach: 260, round: 24 }, { ammo: "medium", odds: 8, reach: 180, round: 90 },
  // These two throw something that goes off where it lands (see flights in gadgets.mjs).
  { ammo: "heavy", odds: 4, reach: 130, round: 12, blast: true }, { ammo: "shells", odds: 7, reach: 27, round: 24 }, { ammo: "heavy", odds: 2, reach: 260, round: 5, blast: true },
  { ammo: "medium", odds: 0, reach: 230, round: 90, myth: true },
  { gadget: true, ammo: null, odds: 0, share: 5, reach: 0, round: 0, clip: 4 }, { gadget: true, ammo: null, odds: 0, share: 3, reach: 0, round: 0, clip: 3 },
  { gadget: true, ammo: null, odds: 0, share: 2, reach: 0, round: 0, clip: 1 }, { gadget: true, ammo: null, odds: 0, share: 4, reach: 0, round: 0, clip: 5 },
];
export const GEAR = guns.findIndex((g) => g.gadget);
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
  // The rare ones. `fill` goes to health first and what is left to shield.
  { id: "pepper", name: "Zest Pepper", rarity: "Rare", note: "Heals 20 and you run faster for 15 seconds", stack: 4, give: 2, seconds: 1.2, health: 20, cap: 100, zest: 15, odds: 13, tint: 0xff6a3a },
  { id: "fizz", name: "Berry Fizz", rarity: "Uncommon", note: "One quick gulp, 20 shield", stack: 6, give: 2, seconds: 1, shield: 20, cap: 100, odds: 16, tint: 0xb45cf0 },
  { id: "honey", name: "Honeycomb", rarity: "Rare", note: "Restores 40, health first, then shield", stack: 3, give: 1, seconds: 1.8, fill: 40, odds: 11, tint: 0xffc23a },
  { id: "melon", name: "Moon Melon", rarity: "Epic", note: "Restores 60, health first, then shield", stack: 2, give: 1, seconds: 2.4, fill: 60, odds: 9, tint: 0x9fe8c0 },
  { id: "thermos", name: "Comet Thermos", rarity: "Legendary", note: "Fills your health and shield all the way", stack: 1, give: 1, seconds: 8, fill: 200, odds: 4, tint: 0xffb03a },
  { id: "sunheart", name: "Second Sun", rarity: "Mythic", note: "Just carry it. The first time you would go out, it brings you back", stack: 1, give: 1, seconds: 1, passive: true, odds: 0, tint: 0xffe066 },
  { id: "stim", name: "Comeback Stim", rarity: "Epic", note: "Knocked down? Jab it in and get yourself back up. Works in solo too", stack: 2, give: 1, seconds: 5, revive: true, health: 30, odds: 18, tint: 0x4dff86 },
];
export const SECOND_SUN = supplies.findIndex((s) => s.passive), STIM = supplies.findIndex((s) => s.revive);
export function shuffle(seed, list) { const r = dice(seed, 97, 1), out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; }
// What someone gets from using a supply, or null when it would do nothing.
export function use(supply, health, shield) {
  if (supply.passive || supply.revive) return null;
  if (supply.fill) { const up = min(100 - health, supply.fill); return health >= 100 && shield >= 100 ? null : { health: health + up, shield: min(100, shield + supply.fill - up) }; }
  if (supply.zest) return { health: min(supply.cap, health + supply.health), shield };
  if (supply.health) return health >= supply.cap ? null : { health: min(supply.cap, health + supply.health), shield };
  return shield >= supply.cap ? null : { health, shield: min(supply.cap, shield + supply.shield) };
}
// Fall damage from the speed at touchdown. Three walls and a jump are free, about
// seven and a half are deadly. Like the storm it goes past the shield.
export function fallHarm(speed) {
  const walls = speed * speed / 40 / 3.05;
  return walls <= 3.6 ? 0 : Math.min(100, Math.round(10 + (walls - 3.6) * 22));
}
export const BLAST = 4.6;
// How a bounce at `at` throws a body standing at `p`, or null when out of reach.
export function shove(p, at) {
  const x = p.x - at.x, y = p.y + .9 - at.y, z = p.z - at.z, d = hypot(x, y, z);
  if (d > BLAST) return null;
  const k = d < .01 ? 0 : 18 / d, near = 1 - .35 * d / BLAST;
  return { x: x * k * near, y: Math.max(10.5, y * k * .55 + 6), z: z * k * near };
}
// Shield soaks damage before health does.
export function hurt(health, shield, amount, storm = false) {
  const soaked = storm ? 0 : min(shield, amount);
  return { health: Math.max(0, health - amount + soaked), shield: shield - soaked };
}
const draw = (list, roll) => { let n = roll * list.reduce((a, b) => a + b.odds, 0); return list.findIndex((it) => (n -= it.odds) < 0); };
const dice = (seed, salt, i) => { const r = seeded(Math.imul(seed ^ salt, 2654435761) + i * 7919); r(); return r; };
const gun = (r) => { const index = draw(guns, r()); return { kind: "gun", index }; };
export const gadget = (roll) => { const index = draw(guns.map((g) => ({ odds: g.share || 0 })), roll); return { kind: "gun", index, clip: guns[index].clip }; };
const rounds = (type, n) => ({ kind: "ammo", type, n });
export const materials = { wood: "Wood", brick: "Brick", metal: "Metal" };
export const mats = (name, n) => ({ kind: "mats", wood: name === "wood", metal: name === "metal", n });
export const matOf = (item) => item.metal ? "metal" : item.wood ? "wood" : "brick";
const supply = (r) => { const index = draw(supplies, r()); return { kind: "supply", index, n: supplies[index].give }; };
export const chestThere = (seed, chest) => dice(seed, 11, chest.i)() < chest.odds;
// A few chests per match hold the best there is: a Mythic or Legendary gun,
// rare healing and now and then a Second Sun.
export const starChest = (seed, i) => dice(seed, 83, i)() < .024;
function starLoot(seed, i) {
  const r = dice(seed, 89, i), best = guns.map((g, k) => g.myth ? { k, odds: 5 } : [0, 6, 11, 12, 27].includes(k) ? { k, odds: 3 } : null).filter(Boolean), index = best[draw(best, r())].k;
  const heal = r() < .4 ? SECOND_SUN : r() < .5 ? SECOND_SUN - 1 : SECOND_SUN - 2;
  return [{ kind: "gun", index }, rounds(guns[index].ammo, guns[index].round * 2), { kind: "supply", index: heal, n: 1 }, mats(r() < .5 ? "metal" : "brick", 100), gadget(r())];
}
export function chestLoot(seed, i) {
  if (starChest(seed, i)) return starLoot(seed, i);
  const r = dice(seed, 23, i), g = gun(r), type = guns[g.index].ammo;
  const roll = r();
  const loot = [g, rounds(type, guns[g.index].round), supply(r), mats(roll < .5 ? "wood" : roll < .8 ? "brick" : "metal", 40)];
  // About every third chest also has something to get around with.
  if (r() < .34) loot.push(gadget(r()));
  return loot;
}
export function ammoLoot(seed, i) {
  const r = dice(seed, 37, i), types = Object.keys(ammoNames), a = floor(r() * 4);
  return [types[a], types[(a + 1 + floor(r() * 3)) % 4]].map((t) => rounds(t, { light: 60, medium: 50, shells: 12, heavy: 8 }[t]));
}
export function floorItem(seed, i) {
  const r = dice(seed, 41, i), roll = r();
  if (roll > .87) return null;
  if (roll > .82) return gadget(r());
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
export function shipAt(path, t) { const d = clamp(t / path.seconds) * path.length; return { x: path.x + path.dx * d, y: path.height ?? ship.height, z: path.z + path.dz * d }; }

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
export function stormAt(rings, t, stagesOverride = stages) {
  let start = 0;
  for (let i = 0; i < stagesOverride.length; i++) {
    const [wait, close, , harm] = stagesOverride[i], from = rings[i], to = rings[i + 1];
    if (t < start + wait) return { x: from.x, z: from.z, r: from.r, harm: i ? stagesOverride[i - 1][3] : harm, next: to, left: start + wait - t, closing: false, stage: i };
    start += wait;
    if (t < start + close) {
      const k = (t - start) / close;
      return { x: from.x + (to.x - from.x) * k, z: from.z + (to.z - from.z) * k, r: from.r + (to.r - from.r) * k, harm, next: to, left: start + close - t, closing: true, stage: i };
    }
    start += close;
  }
  const end = rings.at(-1);
  return { x: end.x, z: end.z, r: 0, harm: stagesOverride.at(-1)[3], next: end, left: 0, closing: false, stage: stagesOverride.length };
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
export function seats(players, size = 1, crowd = CROWD) {
  const teams = {}, real = [...players].sort((a, b) => a.id < b.id ? -1 : 1);
  const bots = Array.from({ length: Math.max(0, crowd - real.length) }, (_, i) => "b" + i);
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
  // Some modes only play on part of the island.
  const open = places.filter((p) => (!path.within || inside(path.within, p.x, p.z)) && Math.abs((p.x - path.x) * path.dz - (p.z - path.z) * path.dx) < 330);
  const list = open.length ? open : path.within ? [...places].sort((a, b) => hypot(a.x - path.within.x, a.z - path.within.z) - hypot(b.x - path.within.x, b.z - path.within.z)).slice(0, 2) : places;
  // On a small island every team gets its own spot as far as they go round.
  if (path.within) return shuffle(seed, list)[team % list.length];
  return list[floor(r() * list.length)];
}
// The moment along the route that is closest to a place.
export const bail = (path, p) => clamp(((p.x - path.x) * path.dx + (p.z - path.z) * path.dz) / path.length, .1, .9) * path.seconds;

export const lateStages=[[12,29,87,2],[5,23,55,4],[4,20,30,6],[3,17,14,8],[2,14,0,12]];
export function lateDrop(seed){
  const rng=seeded(seed),poi=places[Math.floor(rng()*places.length)];
  const yaw=rng()*2*Math.PI,dx=Math.sin(yaw),dz=Math.cos(yaw);
  const path={poi,yaw,dx,dz,x:poi.x-dx*106,z:poi.z-dz*106,length:212,seconds:9,height:poi.level*3.05+96};
  const rings=[{x:poi.x,z:poi.z,r:122}];
  for(const [,,r] of lateStages){
    const prev=rings.at(-1),angle=rng()*2*Math.PI,d=(prev.r-r)*.65;
    rings.push({x:prev.x+d*Math.sin(angle),z:prev.z+d*Math.cos(angle),r});
  }
  return {path,rings};
}
export function lateGuns(seed,id){
  let n=seed;
  for(const c of id)n=Math.imul(n^c.charCodeAt(0),16777619);
  const r=seeded(n);
  const main=r(),far=r(),pick=r();
  return [main<.5?0:main<.7?9:main<.88?24:11,[3,4,5,6,26][floor(r()*5)],far<.24?[7,10,12,17,23][floor(pick*5)]:[1,2,8,18,22][floor(pick*5)]];
}
// The movement gear everyone starts a Late Game or Zone Wars round with.
export const starterGear=n=>({kind:"gun",index:GEAR+Math.abs(n)%3,clip:guns[GEAR+Math.abs(n)%3].clip});
export const awards=[[25,15],[20,10],[15,10],[10,15],[5,15],[3,10],[2,25],[1,50]];
export function placement(before,after){
  return awards.reduce((sum,[rank,value])=>sum+(before>rank&&after<=rank?value:0),0);
}
