// The Skydock: the small island where everyone waits for the bus. Only the
// layout lives here. dock-view.mjs draws the star, the lights and the balloons.
const { sin, cos, PI, hypot, abs, floor } = Math;
// Where the bus is tied up, seen from the middle of the island.
export const berth = { x: 0, z: 25, deck: 1.1, yaw: PI / 2 };

// b: the tools isle.mjs builds everything with. h: how high the lawn is.
export function skydock(b, { x, z }, h) {
  const { seeded, begin, end, box, wedge, keep, house, plant, pier, wheel, lighthouse, things, extras, cars, lamps, taken } = b;
  const dice = seeded(4242), pick = (list) => list[floor(dice() * list.length)], S = "stone", P = "planks";
  const reserve = (u, v, r) => taken.push([x + u, z + v, r]);

  // --- the plaza: three round steps with a pool and a star in the middle ---
  reserve(0, 0, 9);
  { const u = begin("brick", 2500);
    for (const [r, y0, y1, c] of [[7, -.3, .22, "#cfc4ad"], [5.4, .22, .5, "#e5dcc8"]]) for (const [a, c2] of [[r, r * .42], [r * .78, r * .78], [r * .42, r]]) box(x - a, h + y0, z - c2, x + a, h + y1, z + c2, c, undefined, S);
    // The rim of the pool, and the block the star floats over.
    for (const [a0, b0, a1, b1] of [[-3, -3, 3, -2.5], [-3, 2.5, 3, 3], [-3, -2.5, -2.5, 2.5], [2.5, -2.5, 3, 2.5]]) box(x + a0, h + .5, z + b0, x + a1, h + 1.12, z + b1, "#f4ecd9", undefined, S);
    for (const a of [-2.75, 2.75]) for (const c of [-2.75, 2.75]) box(x + a - .42, h + .5, z + c - .42, x + a + .42, h + 1.42, z + c + .42, "#3f63c8", undefined, S);
    box(x - .95, h + .5, z - .95, x + .95, h + 1.5, z + .95, "#d8cdb6", undefined, S); box(x - .7, h + 1.5, z - .7, x + .7, h + 2.3, z + .7, "#3f63c8", undefined, S); box(x - .9, h + 2.3, z - .9, x + .9, h + 2.5, z + .9, "#ffd25e", "metal"); end();
    extras.push({ kind: "star", u, x, y: h + 2.5, z, dock: true }, { kind: "pool", u, x, y: h + .95, z, dock: true }); }
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * PI * 2, u = begin("metal", 150), p = { u, x: x + cos(a) * 11.5, y: h, z: z + sin(a) * 11.5, yaw: -a + PI, tone: 0 }; lamps.push(p); keep({ x0: p.x - .14, x1: p.x + .14, z0: p.z - .14, z1: p.z + .14, y0: h, y1: h + 4.4, slope: -1, tag: "metal", hidden: true }); end(); }
  // Benches that look at the star.
  for (const [u, v, along] of [[-9.6, 0, 0], [9.6, 0, 0], [0, -9.6, 1]]) { const w = along ? 1.3 : .32, d = along ? .32 : 1.3; begin("wood", 80); box(x + u - w, h + .42, z + v - d, x + u + w, h + .54, z + v + d, "#c08a58", undefined, P); for (const k of [-1, 1]) box(x + u + (along ? k * .95 : 0) - .12, h, z + v + (along ? 0 : k * .95) - .12, x + u + (along ? k * .95 : 0) + .12, h + .42, z + v + (along ? 0 : k * .95) + .12, "#39465c", "metal"); end(); }

  // --- the berth: a timber deck on stone feet, with the bus tied up alongside ---
  { const { x: u, z: v, deck } = berth, cx = x + u, cz = z + v, top = h + deck; reserve(u, v, 13); reserve(u - 8, v, 9); reserve(u + 8, v, 9);
    begin("brick", 5000); for (let i = -2; i <= 2; i++) for (const k of [-4.6, 4.6]) box(cx + i * 5.6 - .55, h - .3, cz + k - .55, cx + i * 5.6 + .55, top - .25, cz + k + .55, "#9b968b", undefined, S); 
    for (let i = 0; i < 6; i++) box(cx - 12.6 + i * 4.2, top - .25, cz - 5.4, cx - 8.4 + i * 4.2, top, cz + 5.4, i % 2 ? "#b98b5a" : "#ad7f50", undefined, P);
    // Yellow and black edge, so nobody stands under the wheels.
    for (const k of [-3.1, 3.1]) for (let i = 0; i < 20; i++) box(cx - 10 + i, top, cz + k - .14, cx - 9 + i, top + .035, cz + k + .14, i % 2 ? "#2b2f38" : "#ffc83d"); end();
    begin("wood", 5000); for (const a of [-6.3, 0, 6.3]) wedge(cx + a - 1.7, h, cz - 8.6, cx + a + 1.7, top, cz - 5.4, 2, "#c99a62", P); wedge(cx - 15.8, h, cz - 2, cx - 12.6, top, cz + 2, 0, "#c99a62", P); wedge(cx + 12.6, h, cz - 2, cx + 15.8, top, cz + 2, 1, "#c99a62", P); end();
    // The bus itself. Nobody walks through it, and it opens when it takes off.
    extras.push({ kind: "berth", solid: keep({ x0: cx - 9.6, x1: cx + 9.4, z0: cz - 1.95, z1: cz + 1.95, y0: top + .3, y1: top + 5.2, slope: -1, tag: "metal", hidden: true }) });
    // Posts with rope along the back, and four painted mooring towers.
    for (let i = 0; i <= 8; i++) { begin("wood", 60); box(cx - 12.4 + i * 3.1 - .09, top, cz + 5.1, cx - 12.4 + i * 3.1 + .09, top + 1.05, cz + 5.28, "#7a5236"); if (i < 8) box(cx - 12.4 + i * 3.1, top + .78, cz + 5.15, cx - 9.3 + i * 3.1, top + .88, cz + 5.23, "#efe2c4"); end(); }
    for (const a of [-11.6, 11.6]) for (const k of [-4.7, 4.7]) { const m = begin("metal", 400); box(cx + a - .3, top, cz + k - .3, cx + a + .3, top + 6.6, cz + k + .3, "#3f63c8", "metal"); box(cx + a - .42, top, cz + k - .42, cx + a + .42, top + .5, cz + k + .42, "#ffd25e", "metal"); box(cx + a - .42, top + 6.1, cz + k - .42, cx + a + .42, top + 6.7, cz + k + .42, "#ffd25e", "metal"); end(); extras.push({ kind: "beacon", u: m, x: cx + a, y: top + 7, z: cz + k, dock: true }); }
    // Luggage waiting for its owners.
    for (const [a, k, w, t, d, c] of [[-8.6, -4.5, 1.1, .9, .7, "#e2574c"], [-7.5, -4.6, .7, .6, .6, "#f0b53c"], [-8.5, -4.5, .8, .55, .55, "#3aa0a8"], [8.4, -4.5, 1.2, 1, .8, "#bb8550"], [9.6, -4.6, .8, .8, .8, "#a9753f"]]) { const on = a === -8.5 ? .9 : 0; begin("wood", 60); box(cx + a - w / 2, top + on, cz + k - d / 2, cx + a + w / 2, top + on + t, cz + k + d / 2, c, "wood", "carton"); end(); }
    const s = begin("metal", 400); for (const a of [-2.3, 2.3]) box(x + a - .13, h, z + 14.2, x + a + .13, h + 4.2, z + 14.46, "#39465c", "metal"); keep({ x0: x - 2.9, x1: x + 2.9, y0: h + 3.1, y1: h + 5, z0: z + 14.2, z1: z + 14.5, slope: -1, tag: "metal", hidden: true }); end();
    extras.push({ kind: "board", u: s, x, y: h + 4.05, z: z + 14.33, dock: true }); reserve(0, 14.3, 2.6); }

  // --- cabins, the wheel, the lighthouse and a jetty with boats ---
  reserve(26, -4, 8);
  house(x - 28, z - 18, 3, 3, 1, "timber", true); house(x - 30, z + 9, 3, 3, 2, "plaster", true);
  wheel(x - 2, z - 28); lighthouse(x + 24, z - 21);
  { const [far, y] = pier(x - 34, z - .5, -1, 4, 30); extras.push({ kind: "boat", x: far + 5, y: 1, z: z + 5, turn: .15, tone: 1, dock: true }, { kind: "boat", x: far + 13, y: 1, z: z - 6, turn: 3, tone: 3, dock: true }); begin("wood", 100); box(far + 1, y, z - 1.8, far + 2.1, y + 1, z - .8, "#bb8550", "wood", "carton"); end(); }

  // --- the dance floor: the bots love it ---
  { const a = x + 26, c = z - 4, u = begin("metal", 1500); box(a - 5, h - .2, c - 5, a + 5, h + .3, c + 5, "#1c2136", "metal"); end(); extras.push({ kind: "floor", u, x: a, y: h + .3, z: c, dock: true });
    begin("wood", 200); box(a + 2.1, h + .3, c - 1.6, a + 3.4, h + 1.35, c + 1.6, "#6b3fd6", "metal"); box(a + 1.95, h + 1.35, c - 1.75, a + 3.5, h + 1.47, c + 1.75, "#1c2136", "metal"); for (const k of [-.8, .8]) { box(a + 2.3, h + 1.47, c + k - .45, a + 3.2, h + 1.53, c + k + .45, "#0c0f1c"); box(a + 2.55, h + 1.53, c + k - .2, a + 2.95, h + 1.56, c + k + .2, "#ffd25e"); } end();
    for (const k of [-3.6, 3.6]) { begin("metal", 200); box(a + 2.6, h + .3, c + k - .95, a + 4.1, h + 3.5, c + k + .95, "#12162a", "metal"); for (const [y, r] of [[1.1, .7], [2.55, .5]]) { box(a + 2.52, h + y - r + .2, c + k - r, a + 2.62, h + y + r + .2, c + k + r, "#2b3352", "metal"); box(a + 2.46, h + y - r * .5 + .2, c + k - r * .5, a + 2.56, h + y + r * .5 + .2, c + k + r * .5, "#5cf0ff"); } end(); }
    const post = []; for (const [p, q] of [[-4.8, -4.8], [-4.8, 4.8], [4.8, -4.8], [4.8, 4.8]]) { const m = begin("metal", 150); box(a + p - .1, h + .3, c + q - .1, a + p + .1, h + 5.2, c + q + .1, "#2b3352", "metal"); end(); post.push([a + p, c + q, m]); }
    for (const [i, j] of [[0, 1], [1, 3], [3, 2], [2, 0], [0, 3], [1, 2]]) extras.push({ kind: "bulbs", u: post[i][2], from: [post[i][0], h + 5.1, post[i][1]], to: [post[j][0], h + 5.1, post[j][1]], dock: true }); }
  // Strings of lights from lamp to lamp around the plaza.
  for (let i = 0; i < 8; i++) { const p = lamps.at(-8 + i), q = lamps.at(-8 + (i + 1) % 8); extras.push({ kind: "bulbs", u: p.u, from: [p.x, h + 4.4, p.z], to: [q.x, h + 4.4, q.z], dock: true }); }

  // --- the scrapyard: everything here is meant to be smashed ---
  { const cx = x + 25, cz = z + 13;
    const crate = (u, v, y = 0, on, s = .7) => { const id = begin("wood", 100, on); box(cx + u - s, h + y, cz + v - s, cx + u + s, h + y + s * 2, cz + v + s, pick(["#bb8550", "#c4915a", "#a9753f"]), "wood", "carton"); end(); return id; };
    const a = crate(-6, -5), b2 = crate(-4.5, -5), c = crate(-5.25, -3.4), d = crate(-5.2, -4.8, 1.4, [a, b2]); crate(-5.1, -4.3, 2.8, [d], .5); crate(-6.8, -3.3, 0, undefined, .55); 
    // A wall somebody left half finished.
    for (let i = 0; i < 4; i++) { const u = begin("brick", 200); box(cx - 3.2 + i * 2, h, cz + 5.6, cx - 1.2 + i * 2, h + 1.5, cz + 5.95, i % 2 ? "#b4614a" : "#a95a45", undefined, "brick"); end(); if (i < 3) { begin("brick", 200, [u]); box(cx - 3.2 + i * 2, h + 1.5, cz + 5.6, cx - 1.2 + i * 2, h + 3 - i * .45, cz + 5.95, i % 2 ? "#a95a45" : "#b4614a", undefined, "brick"); end(); } }
    for (const [u, v, w, k] of [[3.2, -6.5, 1.3, 3.1]]) { const lo = begin("metal", 400); box(cx + u - w, h, cz + v - k, cx + u + w, h + 2.55, cz + v + k, "#3b7a8c", "metal", "ribbed"); end(); begin("metal", 400, [lo]); box(cx + u - w, h + 2.6, cz + v - k, cx + u + w, h + 5.15, cz + v + k - 1.6, "#e0a43a", "metal", "ribbed"); end(); }
    for (const [u, v, quarter, tone] of [[-1.4, -1.6, 1, .2], [3.8, 1.6, 0, .62]]) { const X = cx + u, Z = cz + v, along = quarter % 2, id = begin("metal", 300); cars.push({ u: id, x: X, y: h, z: Z, yaw: quarter * PI / 2, tone }); const solid = (p, q, lo, hi) => keep({ x0: X - (along ? q : p), x1: X + (along ? q : p), z0: Z - (along ? p : q), z1: Z + (along ? p : q), y0: h + lo, y1: h + hi, slope: -1, tag: "metal", hidden: true }); solid(.95, 2.15, 0, 1.08); solid(.85, 1, 1.08, 1.7); end(); }
    for (const [u, v] of [[-7.6, 1.2], [-6.2, 3], [-7.9, 3.4]]) { begin("wood", 100); box(cx + u - .9, h, cz + v - .7, cx + u + .9, h + 1.2, cz + v + .7, "#e6c25c", "wood", "siding"); end(); }
    reserve(25, 13, 10); }

  // --- green things, and rocks along the shore ---
  for (const [u, v, s, kind] of [[-13, 14, 1.5, "oak"], [-19, 19.5, 1.2, "oak"], [13, -14, 1.35, "oak"], [-15, -14.5, 1.3, "maple"], [15.5, 7.5, 1.1, "oak"], [-12, -6, 1, "maple"], [12, 15.8, 1.1, "maple"]]) if (b.free(x + u, z + v, 1)) plant(x + u, h, z + v, s, kind);
  for (let i = 0; i < 46; i++) { const a = i / 46 * PI * 2 + dice() * .1, r = 38.6 + dice() * 5.5, u = x + cos(a) * r, v = z + sin(a) * r, y = b.heightAt(u, v); if (y < 1.5 || !b.free(u, v, 1.6) || abs(a - PI) < .16) continue; plant(u, y, v, dice() < .3 ? .7 + dice() * .5 : .95 + dice() * .5, dice() < .24 ? "rock" : "palm"); }
  for (const [u, v, c] of [[-6, -9.4, "#e2574c"], [6, -9.4, "#2f86d6"], [-10, 9, "#f0b53c"], [10, 9, "#8a4fd0"]]) { const m = begin("wood", 80); keep({ x0: x + u - .1, x1: x + u + .1, z0: z + v - .1, z1: z + v + .1, y0: h, y1: h + 5.4, slope: -1, hidden: true }); end(); extras.push({ u: m, kind: "pennant", x: x + u, y: h, z: z + v, color: c, dock: true }); }
  for (let i = 0; i < 4; i++) { const a = [.5, 2.1, 3.9, 5.3][i]; extras.push({ kind: "balloon", x: x + cos(a) * (72 + i * 13), y: h + 24 + i * 7, z: z + sin(a) * (72 + i * 13), tone: i, dock: true }); }
}
