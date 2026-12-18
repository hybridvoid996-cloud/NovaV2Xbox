// Fighter animation styles. Every character gets its own idle, guard, walk, sprint and
// 4-hit combo here, so they move differently even though they share one body.
//
// Directions: -x on an arm or leg swings it forward. +y on the torso brings the right shoulder
// forward. Arms point outward with +z (left) / -z (right). p* moves the limb off its socket,
// for reaching punches and tucked legs. b bends the knee/elbow, f (0..1) keeps the foot flat.
import { reach } from './limbs.mjs?v=2';

export const JOINTS = ['torso', 'head', 'armL', 'armR', 'legL', 'legR'];
export const blankPose = () => {
  const P = { bob: 0, sx: 0, sz: 0, bx: 0, by: 0, bz: 0 };
  for (const j of JOINTS) P[j] = { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, b: 0, f: 0 };
  return P;
};
const KEYS = ['x', 'y', 'z', 'px', 'py', 'pz', 'b', 'f'], BODY = ['bob', 'sx', 'sz', 'bx', 'by', 'bz'];
const SHORT = { t: 'torso', h: 'head', aL: 'armL', aR: 'armR', lL: 'legL', lR: 'legR' };
const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = (v) => v * v * (3 - 2 * v);
const EASE = { io: smooth, in: (v) => v * v * v, out: (v) => 1 - (1 - v) ** 3, lin: (v) => v };

// { t:[..], aL:[..], bob:.. } -> full pose
const pose = (o) => {
  const P = blankPose();
  for (const k in o) if (SHORT[k]) o[k].forEach((v, i) => { P[SHORT[k]][KEYS[i]] = v; }); else P[k] = o[k];
  // elbows: straight when the arm reaches out, cocked when it's pulled back, folded in a guard
  for (const j of ['armL', 'armR']) {
    const A = P[j]; if (A.pz >= 0.4) A.b = 0.06; else if (A.x < -2.3) { A.b = 0.4; A.x += 0.2; } else if (A.x < -0.65) { A.b = 1.35; A.x += 0.62; } else if (A.x > 0.35) { A.b = 1.45; A.x *= 0.85; } else { A.b = 0.65; A.x += 0.2; }
  }
  for (const j of ['legL', 'legR']) { const G = P[j]; if (G.pz >= 0.5) G.b = 0.05; else if (G.py > 0.1) { G.b = 0.5 + G.py * 1.8; G.x -= G.b * 0.35; } }
  return P;
};
const track = (keys) => keys.map(([u, o, e = 'io']) => ({ u, p: pose(o), e: EASE[e] }));
export function copyPose(to, from) { for (const b of BODY) to[b] = from[b]; for (const j of JOINTS) for (const k of KEYS) to[j][k] = from[j][k]; }
export function mixPose(to, from, w) { if (w <= 0) return; for (const b of BODY) to[b] += (from[b] - to[b]) * w; for (const j of JOINTS) for (const k of KEYS) to[j][k] += (from[j][k] - to[j][k]) * w; }
export function sample(P, keys, u) {
  let i = 0; while (i < keys.length - 2 && u > keys[i + 1].u) i++;
  const a = keys[i], b = keys[i + 1];
  copyPose(P, a.p); mixPose(P, b.p, b.e(c01((u - a.u) / (b.u - a.u))));
}

// ---------- strides ----------
// [speed, how far the foot reaches, part of the cycle it's on the ground, foot lift, knee sink, bounce]
const GAITS = [[0, 0.25, 0.66, 0.12, 0.04, 0], [7, 0.86, 0.6, 0.3, 0.07, 0.035], [21, 1.46, 0.27, 0.92, 0.22, 0.17], [34, 1.72, 0.21, 1.18, 0.3, 0.17]];
const g5 = [0, 0, 0, 0, 0];
function gaitAt(v) {
  let i = 0; while (i < GAITS.length - 2 && v > GAITS[i + 1][0]) i++;
  const a = GAITS[i], b = GAITS[i + 1], t = c01((v - a[0]) / (b[0] - a[0]));
  for (let k = 0; k < 5; k++) g5[k] = a[k + 1] + (b[k + 1] - a[k + 1]) * t;
  return g5;
}
// ground covered by one full cycle (two steps), so planted feet don't slide
export const strideLen = (v) => { const g = gaitAt(v); return 2 * g[0] / g[1] * 0.97; };

// legs + body weight for any speed; each style adds its own arms and posture on top.
// Each foot lands ahead, rolls back under the body, pushes off, then the heel kicks up and the knee drives through
function legs(P, L, ph, v, o) {
  const [A, st, lift, sink, bounce] = gaitAt(v), k = L / 2, runny = c01((v - 8) / 10);
  const hip = L - (sink + bounce * Math.cos(4 * Math.PI * (ph - st / 2))) * k;                     // lowest over the planted foot, highest in the air
  for (const [leg, off] of [[P.legL, 0], [P.legR, 0.5]]) {
    const q = ph + off - Math.floor(ph + off); let z, y, f;
    if (q < st) { const u = q / st; z = A * (1 - 2 * u); y = 0.16 * runny * c01((u - 0.6) / 0.4) ** 2; f = 1 - 0.75 * c01((u - 0.55) / 0.45); }
    else {
      const u = (q - st) / (1 - st), e = smooth(u);
      z = -A + 2 * A * e - 0.42 * runny * Math.sin(Math.PI * Math.min(1, u * 1.9)) + 0.12 * runny * Math.sin(Math.PI * c01((u - 0.5) * 2));
      y = 0.16 * runny * (1 - u) ** 2 + lift * Math.sin(Math.PI * u ** 0.78); f = u < 0.75 ? 0.25 : 0.25 + 0.75 * (u - 0.75) * 4;
    }
    reach(leg, z * k, hip - y * k, L); leg.f = f;
  }
  P.legL.z = o.wide; P.legR.z = -o.wide; P.bob = hip - L;
  const c = Math.cos((ph - 0.04) * Math.PI * 2), s = Math.sin((ph - 0.04) * Math.PI * 2);
  P.torso.y = c * o.twist; P.by = -c * 0.1; P.sx = s * o.sway * (1 - 0.6 * runny); P.torso.z = -s * o.roll; P.head.z = s * o.roll * 0.8;
  P.head.y = -P.torso.y - P.by;
  return c;
}
// quick twitch every few seconds so a standing fighter never looks frozen
const fidget = (t, every, at, dur) => { const u = ((t % every) - at) / dur; return u > 0 && u < 1 ? Math.sin(Math.PI * smooth(u)) : 0; };

// the hit at the end of a forward dash, shared by everyone: skid in low and drive the lead fist through
const DASH_HIT = track([[0, { bob: -0.45, by: 0.1, bx: 0.2, t: [0.4, 0.3], h: [-0.35, -0.7], aL: [0.7, 0, 0.3], aR: [-2.15, 0, 0, 0, 0, 0.45], lL: [-0.7], lR: [0.75] }],
  [0.16, { bob: -0.62, by: 0.1, t: [0.38, 0.05], h: [-0.3, -0.15], aL: [0.2, 0, 0.2], aR: [-1.7, 0, -0.1, 0, 0, -0.05], lL: [-0.6], lR: [0.7] }, 'out'],
  [0.4, { bob: -0.6, sz: 0.6, by: 0.65, t: [0.5, 0.6, 0.06], h: [-0.4, -1.1], aL: [0.85, 0, 0.35, 0, 0.1, -0.2], aR: [-1.9, 0, 0, 0, 0.05, 0.68], lL: [-0.95, 0, 0.06], lR: [0.95, 0, -0.08] }, 'in'],
  [0.76, { bob: -0.64, sz: 0.65, by: 0.75, t: [0.52, 0.68, 0.08], h: [-0.4, -1.25], aL: [0.9, 0, 0.4, 0, 0.1, -0.2], aR: [-1.85, 0, 0.05, 0, 0.05, 0.62], lL: [-0.98, 0, 0.06], lR: [1, 0, -0.08] }, 'out'],
  [1, { bob: -0.3, by: 0.1, t: [0.22, 0.1], h: [-0.15, -0.1], aL: [-0.5, 0, 0.1], aR: [-0.8, 0, 0], lL: [-0.45], lR: [0.45] }]]);

// ---------- Dragon Slayer: stands tall and relaxed, the burning fist held away from his body ----------
const dragon = {
  name: 'Dragon Slayer',
  idle(P, t) {
    const b = Math.sin(t * 1.9), sway = Math.sin(t * 0.8), flex = fidget(t, 7, 3.2, 1.3), crack = fidget(t, 11, 8, 0.8);
    P.bob = -0.04 + b * 0.028; P.sx = sway * 0.05; P.by = -0.12; P.torso.x = 0.03 + b * 0.022; P.torso.y = -0.08 + flex * 0.1; P.torso.z = sway * 0.015;
    P.head.y = 0.2 + 0.08 * Math.sin(t * 0.45) - flex * 0.4; P.head.x = -0.03 - b * 0.018 + flex * 0.22; P.head.z = crack * 0.35;
    P.armL.x = 0.04 + b * 0.03; P.armL.z = 0.13 + b * 0.025; P.armL.py = b * 0.03;
    P.armR.x = -0.12 - b * 0.03 - flex * 0.75; P.armR.z = -0.3 - b * 0.025 + flex * 0.2; P.armR.py = b * 0.03;        // lifts the fist and looks at it now and then
    P.armL.b = 0.2 + b * 0.03; P.armR.b = 0.42 + flex * 0.9;
    P.legL.x = -0.14; P.legL.z = 0.1; P.legR.x = 0.12; P.legR.z = -0.12; P.bob = -0.07 + b * 0.02;
  },
  guard(P, t) {
    const b = Math.sin(t * 3.1), c = Math.sin(t * 1.55);
    P.bob = -0.34 + b * 0.05; P.by = -0.42; P.sz = c * 0.07;
    P.torso.x = 0.28 + b * 0.02; P.torso.y = -0.22; P.head.x = -0.2; P.head.y = 0.6;
    P.armL.x = -0.85 + b * 0.06; P.armL.b = 0.95; P.armR.b = 1.5; P.armL.y = 0.1; P.armL.z = 0.06 + c * 0.05; P.armL.pz = 0.3;
    P.armR.x = 0.5 - b * 0.07; P.armR.z = -0.36; P.armR.py = 0.16; P.armR.pz = -0.22;
    P.legL.x = -0.55; P.legL.z = 0.12; P.legR.x = 0.56; P.legR.y = -0.35; P.legR.z = -0.16;
  },
  move(P, L, ph, v, spr, t) {
    const jog = c01((v - 8) / 10), c = legs(P, L, ph, v, { wide: 0.04, twist: 0.14 + 0.12 * jog, sway: 0.09, roll: 0.035 + 0.045 * jog });
    P.bx = 0.03 * jog + 0.1 * spr; P.torso.x = 0.04 + 0.11 * jog + 0.24 * spr; P.head.x = -0.03 - 0.08 * jog - 0.22 * spr;
    // loose swing at a walk, bent and driving at a jog, hard pump at a sprint. The burning fist rides a little lower
    const A = 0.42 + 0.3 * jog + 0.4 * spr;
    P.armL.x = c * A + 0.12 * jog; P.armR.x = -c * A * 0.88 + 0.16 * jog;
    P.armL.b = 0.22 + 1.05 * jog + 0.25 * spr - c * 0.3 * jog; P.armR.b = 0.25 + 0.8 * jog + 0.35 * spr + c * 0.3 * jog;
    P.armL.z = 0.1 + 0.2 * jog; P.armR.z = -0.16 - 0.2 * jog; P.armL.y = -0.16 * jog; P.armR.y = 0.1 * jog;
  },
  // which limb leaves the glowing trail on each hit, and its colour
  limb: ['armR', 'armL', 'legR', 'armL', 'armR', 'armR'], glow: 0x8a4dff,
  // Each hit: coil, whip through, then HOLD the twisted pose for a beat before settling
  punch: [
    // 1: right hook, the whole body turns side-on behind it
    track([[0, { bob: -0.32, by: -0.1, t: [0.24, -0.05], h: [-0.15, 0.1], aL: [-0.7, 0, 0.1], aR: [-0.1, 0, -0.3], lL: [-0.45], lR: [0.5] }],
      [0.2, { bob: -0.45, by: -0.4, t: [0.15, -0.6, -0.06], h: [-0.1, 0.95], aL: [-1.4, 0, 0, 0, 0, 0.25], aR: [0.3, 0, -0.95, 0, 0.1, -0.2], lL: [-0.35, 0, 0.08], lR: [0.6, 0, -0.1] }, 'out'],
      [0.4, { bob: -0.42, sz: 0.5, by: 0.7, t: [0.3, 0.62, 0.1], h: [-0.2, -1.15], aL: [0.6, 0, 0.4, 0, 0.05, -0.2], aR: [-1.75, 0, 0.1, 0, 0.05, 0.6], lL: [-0.75, 0, 0.06], lR: [0.8, 0, -0.08] }, 'in'],
      [0.74, { bob: -0.46, sz: 0.55, by: 0.86, t: [0.33, 0.78, 0.13], h: [-0.2, -1.4], aL: [0.7, 0, 0.45, 0, 0.05, -0.2], aR: [-1.65, 0, 0.35, 0, 0.05, 0.5], lL: [-0.8, 0, 0.06], lR: [0.84, 0, -0.08] }, 'out'],
      [1, { bob: -0.34, by: 0.25, t: [0.24, 0.2], h: [-0.15, -0.35], aL: [-0.4, 0, 0.15], aR: [-0.9, 0, 0], lL: [-0.5], lR: [0.5] }]]),
    // 2: left hand comes over the top and rips all the way down, head dipping with it
    track([[0, { bob: -0.34, by: 0.25, t: [0.24, 0.2], h: [-0.15, -0.35], aL: [-0.4, 0, 0.15], aR: [-0.9, 0, 0], lL: [-0.5], lR: [0.5] }],
      [0.2, { bob: -0.12, by: 0.45, t: [-0.2, 0.55, -0.2], h: [0.05, -0.8], aL: [-2.7, 0, 0.8, 0, 0.2, -0.1], aR: [-0.9, 0, -0.1], lL: [0.35, 0, 0.1], lR: [-0.2, 0, -0.06] }, 'out'],
      [0.42, { bob: -0.62, sz: 0.5, by: -0.5, bz: 0.1, t: [0.72, -0.7, 0.2], h: [-0.4, 1], aL: [-1.15, 0, -0.5, 0, 0, 0.6], aR: [0.8, 0, -0.6, 0, 0.1, -0.2], lL: [0.8, 0, 0.1], lR: [-0.85, 0, -0.06] }, 'in'],
      [0.74, { bob: -0.7, sz: 0.55, by: -0.68, bz: 0.12, t: [0.8, -0.85, 0.24], h: [-0.42, 1.25], aL: [-0.5, 0, -0.65, 0, 0, 0.45], aR: [0.95, 0, -0.7, 0, 0.1, -0.2], lL: [0.84, 0, 0.1], lR: [-0.88, 0, -0.06] }, 'out'],
      [1, { bob: -0.36, by: -0.3, t: [0.28, -0.2], h: [-0.15, 0.4], aL: [-0.9, 0, 0], aR: [0, 0, -0.25], lL: [0.4], lR: [-0.4] }]]),
    // 3: dragon tail, a kick that starts at the floor and whips up around the right side
    track([[0, { bob: -0.36, by: -0.3, t: [0.28, -0.2], h: [-0.15, 0.4], aL: [-0.9, 0, 0], aR: [0, 0, -0.25], lL: [0.4], lR: [-0.4] }],
      [0.2, { bob: -0.6, by: -0.75, t: [0.45, -0.3, 0.05], h: [-0.2, 0.95], aL: [-0.9, 0, -0.4], aR: [-0.6, 0, 0.4], lL: [-0.45], lR: [0.75, 0, -0.35] }, 'out'],
      [0.42, { bob: 0.1, sz: 0.4, by: 0.75, bx: -0.1, t: [-0.3, -0.25, -0.28], h: [0.2, -0.4], aL: [0.3, 0, 1.15], aR: [0.6, 0, -1], lL: [0.12, 0, 0.05], lR: [-1.62, 0, -0.35, 0, 0.3, 0.62] }, 'in'],
      [0.7, { bob: 0, sz: 0.4, by: 1.1, bx: -0.1, t: [-0.28, -0.4, -0.3], h: [0.2, -0.6], aL: [0.35, 0, 1.2], aR: [0.65, 0, -1.05], lL: [0.15, 0, 0.05], lR: [-1.4, 0, -0.1, 0, 0.25, 0.55] }, 'out'],
      [1, { bob: -0.4, by: 0.3, t: [0.3, 0.2], h: [-0.2, -0.3], aL: [-0.5, 0, 0.35], aR: [-0.4, 0, -0.3], lL: [0.45], lR: [-0.5] }]]),
    // 4: the finisher, a haymaker dragged up from the floor
    track([[0, { bob: -0.4, by: 0.3, t: [0.3, 0.2], h: [-0.2, -0.3], aL: [-0.5, 0, 0.35], aR: [-0.4, 0, -0.3], lL: [0.45], lR: [-0.5] }],
      [0.28, { bob: -0.82, by: 0.55, bz: 0.12, t: [0.5, 0.7, -0.15], h: [-0.4, -1.1], aL: [0.75, 0, 0.75, 0, -0.1, -0.3], aR: [-1.4, 0, 0, 0, 0, 0.2], lL: [0.75, 0, 0.1], lR: [-0.7, 0, -0.1] }, 'out'],
      [0.45, { bob: -0.3, sz: 0.75, by: -0.8, bz: -0.08, t: [0.2, -0.75, 0.1], h: [-0.2, 1.35], aL: [-1.85, 0, -0.15, 0, 0.1, 0.68], aR: [0.9, 0, -0.6, 0, 0.05, -0.25], lL: [0.88, 0, 0.08], lR: [-0.95, 0, -0.06] }, 'in'],
      [0.76, { bob: -0.36, sz: 0.8, by: -1.02, bz: -0.1, t: [0.24, -0.95, 0.12], h: [-0.2, 1.65], aL: [-1.95, 0, -0.5, 0, 0.1, 0.5], aR: [1, 0, -0.65, 0, 0.05, -0.25], lL: [0.92, 0, 0.08], lR: [-0.98, 0, -0.06] }, 'out'],
      [1, { bob: -0.32, by: -0.1, t: [0.24, -0.05], h: [-0.15, 0.1], aL: [-0.7, 0, 0.1], aR: [-0.1, 0, -0.3], lL: [-0.45], lR: [0.5] }]]),
    // uppercut: lean away and sink, then the burning fist goes straight up and stays there
    track([[0, { bob: -0.2, t: [0.2, 0], aL: [-0.5, 0, 0.3], aR: [0, 0, -0.4], lL: [-0.3, 0, 0, 0, 0.2], lR: [0.2, 0, 0, 0, 0.2] }],
      [0.3, { bob: -0.35, by: -0.45, bz: -0.34, t: [0.5, -0.55, -0.12], h: [-0.4, 0.8, 0.2], aL: [-1.2, 0, 0, 0, 0, 0.2], aR: [0.85, 0, -0.5, 0, -0.1, -0.3], lL: [-0.8, 0, 0.1, 0, 0.35], lR: [0.3, 0, -0.1, 0, 0.3] }, 'out'],
      [0.45, { bob: 0.15, sz: 0.4, by: 0.5, bx: -0.1, bz: 0.05, t: [-0.25, 0.5, -0.1], h: [-0.4, -0.6], aL: [0.5, 0, 0.4], aR: [-2.95, 0, 0.1, 0, 0.6, 0.2], lL: [-0.9, 0, 0.05, 0, 0.45], lR: [0.35, 0, -0.05] }, 'in'],
      [0.78, { bob: 0.2, sz: 0.45, by: 0.85, bx: -0.08, t: [-0.22, 0.7, -0.12], h: [-0.45, -0.9], aL: [0.6, 0, 0.5], aR: [-3.05, 0, 0.1, 0, 0.6, 0.15], lL: [-0.7, 0, 0.05, 0, 0.35], lR: [0.4, 0, -0.05] }, 'out'],
      [1, { bob: -0.32, by: -0.1, t: [0.24, -0.05], h: [-0.15, 0.1], aL: [-0.7, 0, 0.1], aR: [-0.1, 0, -0.3], lL: [-0.45], lR: [0.5] }]]),
    DASH_HIT,
  ],
};

// ---------- Brawler: light on the feet, hands up, straight boxing ----------
const brawler = {
  name: 'Brawler',
  idle(P, t) {
    const b = Math.sin(t * 2.3), w = Math.sin(t * 0.7), shift = smooth(c01(w * 1.6 + 0.5)) * 2 - 1, look = fidget(t, 9, 3, 1.6) - fidget(t, 9, 5, 1.6), shake = fidget(t, 9, 7.2, 1.1);
    P.bob = -0.03 + b * 0.03; P.sx = shift * 0.1; P.bz = -shift * 0.025; P.torso.z = shift * 0.05;
    P.torso.x = 0.03 + b * 0.022; P.head.y = look * 0.55; P.head.x = -0.02 + shake * 0.12; P.head.z = -shift * 0.03;
    P.armL.x = -0.08 + b * 0.03; P.armR.x = -0.08 - b * 0.03; P.armL.z = 0.1 + b * 0.03 + shake * 0.12 * Math.sin(t * 34); P.armR.z = -0.1 - b * 0.03 + shake * 0.12 * Math.sin(t * 34 + 1);
    P.armL.py = P.armR.py = b * 0.03; P.armL.b = 0.24 + shake * 0.5; P.armR.b = 0.28 + shake * 0.5; P.bob -= 0.04;
    P.legL.z = 0.07 + shift * 0.04; P.legR.z = -0.07 + shift * 0.04; P.legL.x = -0.05; P.legR.x = 0.07;
  },
  guard(P, t) {
    const h = Math.abs(Math.sin(t * 4.4)), s = Math.sin(t * 4.4), w = Math.sin(t * 2.2);
    P.bob = -0.16 + h * 0.2; P.by = -0.28; P.sx = w * 0.08; P.torso.x = 0.14; P.torso.y = -0.05 + s * 0.04; P.torso.z = w * 0.05; P.head.y = 0.3; P.head.x = 0.04;
    P.armL.x = -0.92 + s * 0.07; P.armL.b = 1.45; P.armR.b = 1.75; P.armL.z = -0.3; P.armL.pz = 0.15; P.armR.x = -0.6 - s * 0.07; P.armR.z = 0.5; P.armR.pz = 0.05;
    P.legL.x = -0.36 + s * 0.05; P.legL.z = 0.06; P.legR.x = 0.38 + s * 0.05; P.legR.z = -0.08;
  },
  move(P, L, ph, v, spr) {
    const jog = c01((v - 8) / 10), c = legs(P, L, ph, v, { wide: 0.06, twist: 0.12 + 0.16 * jog, sway: 0.07, roll: 0.05 + 0.035 * jog });
    P.bx = 0.02 * jog + 0.07 * spr; P.torso.x = 0.02 + 0.07 * jog + 0.2 * spr; P.head.x = -0.02 - 0.05 * jog - 0.17 * spr;
    // fists stay higher, tight boxer's jog
    const A = 0.4 + 0.18 * jog + 0.55 * spr;
    P.armL.x = c * A - 0.05 * jog; P.armR.x = -c * A - 0.05 * jog;
    P.armL.b = 0.2 + 1.6 * jog - 0.15 * spr - c * 0.2 * jog; P.armR.b = 0.2 + 1.6 * jog - 0.15 * spr + c * 0.2 * jog;
    P.armL.z = 0.09 + 0.06 * jog; P.armR.z = -0.09 - 0.06 * jog; P.armL.y = -0.25 * jog; P.armR.y = 0.25 * jog;
  },
  limb: ['armR', 'armL', 'armR', 'armR', 'armR', 'armR'], glow: 0xff7a45,
  punch: [
    // quick lead jab
    track([[0, { bob: -0.12, t: [0.12, 0.05], aL: [-1.5, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [-0.3], lR: [0.3] }],
      [0.17, { bob: -0.2, by: -0.1, t: [0.08, -0.32], h: [0, 0.35], aL: [-1.6, 0, -0.35], aR: [-0.85, 0, 0.3, 0, 0, -0.25], lL: [-0.25], lR: [0.35] }, 'out'],
      [0.4, { bob: -0.18, sz: 0.35, by: 0.15, t: [0.22, 0.5], h: [-0.1, -0.6], aL: [-1.35, 0, -0.5], aR: [-1.82, 0, 0.02, 0, 0, 0.55], lL: [-0.55], lR: [0.5] }, 'in'],
      [0.72, { bob: -0.18, sz: 0.35, by: 0.15, t: [0.22, 0.54], h: [-0.1, -0.64], aL: [-1.35, 0, -0.5], aR: [-1.8, 0, 0.02, 0, 0, 0.5], lL: [-0.55], lR: [0.5] }, 'out'],
      [1, { bob: -0.14, t: [0.12, 0.05], aL: [-1.5, 0, -0.35], aR: [-1.35, 0, 0.45], lL: [-0.32], lR: [0.32] }]]),
    // cross from the other side
    track([[0, { bob: -0.14, t: [0.12, 0.05], aL: [-1.5, 0, -0.35], aR: [-1.35, 0, 0.45], lL: [-0.3], lR: [0.3] }],
      [0.18, { bob: -0.24, by: 0.12, t: [0.08, 0.45], h: [0, -0.45], aL: [-0.8, 0, -0.2, 0, 0, -0.3], aR: [-1.5, 0, 0.4], lL: [0.25], lR: [-0.2] }, 'out'],
      [0.4, { bob: -0.24, sz: 0.45, by: -0.25, t: [0.28, -0.62], h: [-0.12, 0.8], aL: [-1.86, 0, 0, 0, 0, 0.62], aR: [-1.3, 0, 0.55], lL: [0.62], lR: [-0.55] }, 'in'],
      [0.72, { bob: -0.24, sz: 0.45, by: -0.27, t: [0.28, -0.66], h: [-0.12, 0.84], aL: [-1.85, 0, 0, 0, 0, 0.56], aR: [-1.3, 0, 0.55], lL: [0.62], lR: [-0.55] }, 'out'],
      [1, { bob: -0.14, t: [0.12, 0], aL: [-1.45, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [0.3], lR: [-0.3] }]]),
    // wide right hook with the hips behind it
    track([[0, { bob: -0.14, t: [0.12, 0], aL: [-1.45, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [0.3], lR: [-0.3] }],
      [0.22, { bob: -0.34, by: -0.35, t: [0.1, -0.6, 0.08], h: [0, 0.85], aL: [-1.5, 0, -0.4], aR: [-1.2, 0, -0.95, 0, 0, -0.1], lL: [-0.3], lR: [0.42] }, 'out'],
      [0.42, { bob: -0.28, sz: 0.4, by: 0.5, t: [0.2, 0.75, -0.1], h: [-0.1, -1.05], aL: [-1.25, 0, -0.5], aR: [-1.55, 0, 0.35, 0, 0, 0.55], lL: [-0.6], lR: [0.55] }, 'in'],
      [0.74, { bob: -0.3, sz: 0.42, by: 0.68, t: [0.22, 1, -0.12], h: [-0.1, -1.3], aL: [-1.25, 0, -0.5], aR: [-1.5, 0, 0.65, 0, 0, 0.4], lL: [-0.62], lR: [0.58] }, 'out'],
      [1, { bob: -0.16, t: [0.12, 0.1], aL: [-1.45, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [-0.3], lR: [0.3] }]]),
    // 4: big overhand right with everything behind it
    track([[0, { bob: -0.16, t: [0.12, 0.1], aL: [-1.45, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [-0.3], lR: [0.3] }],
      [0.28, { bob: -0.3, by: -0.55, t: [-0.1, -0.7, -0.12], h: [0, 1.1], aL: [-1.6, 0, -0.1, 0, 0, 0.3], aR: [-2.1, 0, -0.9, 0, 0.1, -0.3], lL: [-0.5], lR: [0.6] }, 'out'],
      [0.45, { bob: -0.6, sz: 0.75, by: 0.6, t: [0.6, 0.7, 0.12], h: [-0.35, -1.15], aL: [0.4, 0, 0.3], aR: [-1.6, 0, 0.1, 0, 0, 0.68], lL: [-0.95], lR: [0.9] }, 'in'],
      [0.76, { bob: -0.68, sz: 0.8, by: 0.8, t: [0.7, 0.85, 0.16], h: [-0.4, -1.4], aL: [0.5, 0, 0.35], aR: [-1.15, 0, 0.35, 0, 0, 0.5], lL: [-1], lR: [0.94] }, 'out'],
      [1, { bob: -0.16, t: [0.12, 0.1], aL: [-1.45, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [-0.3], lR: [0.3] }]]),
    // dip and uppercut
    track([[0, { bob: -0.16, t: [0.12, 0.1], aL: [-1.45, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [-0.3], lR: [0.3] }],
      [0.26, { bob: -0.72, by: -0.2, t: [0.5, -0.5, 0.1], h: [-0.35, 0.6], aL: [-1.5, 0, -0.45], aR: [0.3, 0, -0.1, 0, -0.1, -0.15], lL: [-0.8, 0, 0.08, 0, 0.3, 0.2], lR: [0.75, 0, -0.08, 0, 0.25, -0.1] }, 'out'],
      [0.45, { bob: 0.1, sz: 0.45, by: 0.3, t: [-0.22, 0.5], h: [-0.3, -0.6], aL: [-1.1, 0, -0.4], aR: [-2.7, 0, 0.18, 0, 0.45, 0.3], lL: [-0.3], lR: [0.45] }, 'in'],
      [0.78, { bob: 0.15, sz: 0.45, by: 0.4, t: [-0.22, 0.6], h: [-0.3, -0.7], aL: [-1.1, 0, -0.4], aR: [-2.95, 0, 0.15, 0, 0.45, 0.2], lL: [-0.3], lR: [0.45] }, 'out'],
      [1, { bob: -0.3, t: [0.18, 0.1], aL: [-1.45, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [-0.35], lR: [0.35] }]]),
    DASH_HIT,
  ],
};

// ---------- Monster Garoku: hunched over, arms hanging, hands open like claws ----------
const garoku = {
  name: 'Monster Garoku',
  idle(P, t) {
    const b = Math.sin(t * 2.4), sway = Math.sin(t * 0.9), neck = fidget(t, 8, 3, 1.1), twitch = fidget(t, 8, 6, 0.7);
    P.bob = -0.17 + b * 0.035; P.sx = sway * 0.07; P.bx = 0.05; P.by = 0.1; P.torso.x = 0.24 + b * 0.035; P.torso.y = sway * 0.05; P.torso.z = sway * 0.03;
    P.head.x = -0.16 - b * 0.02 + neck * 0.1; P.head.z = neck * 0.5 - sway * 0.04; P.head.y = -0.1 + sway * 0.1 - twitch * 0.5;        // rolls his neck, then snaps his head to the side
    P.armL.x = -0.22 + b * 0.05; P.armL.z = 0.26 + b * 0.02; P.armL.b = 0.5 + twitch * 0.5; P.armR.x = -0.12 - b * 0.05; P.armR.z = -0.3 - b * 0.02; P.armR.b = 0.45 + neck * 0.4; P.armL.py = P.armR.py = b * 0.03;
    P.legL.x = -0.3; P.legL.z = 0.14; P.legL.b = 0.36; P.legR.x = 0.2; P.legR.z = -0.16; P.legR.b = 0.2;
  },
  guard(P, t) {
    const b = Math.sin(t * 3.6), c = Math.sin(t * 1.8);
    P.bob = -0.58 + b * 0.05; P.by = 0.32; P.sx = c * 0.1; P.torso.x = 0.5 + b * 0.025; P.torso.y = 0.24; P.head.x = -0.42; P.head.y = -0.5;
    P.armL.x = 0.35 + b * 0.06; P.armL.z = 0.75; P.armL.b = 0.95; P.armR.x = -1.15 - b * 0.07; P.armR.z = -0.12 + c * 0.06; P.armR.b = 0.5; P.armR.pz = 0.3;        // one claw out in front, the other pulled back and ready
    P.legL.x = 0.55; P.legL.z = 0.2; P.legL.b = 0.45; P.legR.x = -0.85; P.legR.z = -0.16; P.legR.b = 0.85;
  },
  move(P, L, ph, v, spr) {
    const jog = c01((v - 8) / 10), c = legs(P, L, ph, v, { wide: 0.08, twist: 0.16 + 0.1 * jog, sway: 0.11, roll: 0.05 + 0.04 * jog });
    P.bx = 0.06 + 0.06 * jog + 0.12 * spr; P.torso.x = 0.2 + 0.16 * jog + 0.36 * spr; P.head.x = -0.14 - 0.12 * jog - 0.36 * spr;
    // arms swing low and loose, and stream straight out behind him in a sprint
    const A = (0.4 + 0.28 * jog) * (1 - 0.82 * spr), k = spr * 1.15;
    P.armL.x = c * A - 0.12 + k; P.armR.x = -c * A - 0.12 + k; P.armL.z = 0.24 + 0.12 * jog + 0.14 * spr; P.armR.z = -0.24 - 0.12 * jog - 0.14 * spr; P.armL.b = 0.45 + 0.5 * jog - 0.75 * spr - c * 0.15 * jog; P.armR.b = 0.45 + 0.5 * jog - 0.75 * spr + c * 0.15 * jog;
  },
  limb: ['armR', 'armL', 'legR', 'armR', 'legR', 'armR'], glow: 0xff1e2c,
  punch: [
    // 1: right claw rips up from the floor
    track([[0, { bob: -0.5, t: [0.45, 0.1], h: [-0.35, -0.2], aL: [-0.4, 0, 0.4], aR: [0.2, 0, -0.4], lL: [-0.5], lR: [0.5] }],
      [0.18, { bob: -0.8, by: -0.35, t: [0.62, -0.6, 0.12], h: [-0.4, 0.9], aL: [-1.2, 0, 0.1, 0, 0, 0.2], aR: [0.95, 0, -0.75, 0, -0.1, -0.2], lL: [-0.75, 0, 0.1], lR: [0.6, 0, -0.1] }, 'out'],
      [0.4, { bob: -0.2, sz: 0.5, by: 0.6, bx: -0.04, t: [0.02, 0.75, -0.16], h: [-0.2, -1.15], aL: [0.7, 0, 0.6, 0, 0, -0.2], aR: [-2.25, 0, 0.3, 0, 0.15, 0.55], lL: [-0.85, 0, 0.06], lR: [0.85, 0, -0.1] }, 'in'],
      [0.74, { bob: -0.16, sz: 0.55, by: 0.8, bx: -0.06, t: [-0.04, 0.95, -0.2], h: [-0.2, -1.4], aL: [0.8, 0, 0.65, 0, 0, -0.2], aR: [-2.6, 0, 0.55, 0, 0.2, 0.42], lL: [-0.88, 0, 0.06], lR: [0.88, 0, -0.1] }, 'out'],
      [1, { bob: -0.45, by: 0.3, t: [0.4, 0.3], h: [-0.3, -0.4], aL: [0.1, 0, 0.4], aR: [-1, 0, 0], lL: [-0.5], lR: [0.5] }]]),
    // 2: left arm across his chest, then a wide backhand that turns his whole body
    track([[0, { bob: -0.45, by: 0.3, t: [0.4, 0.3], h: [-0.3, -0.4], aL: [0.1, 0, 0.4], aR: [-1, 0, 0], lL: [-0.5], lR: [0.5] }],
      [0.19, { bob: -0.62, by: 0.75, t: [0.5, 0.75, 0.1], h: [-0.3, -1.2], aL: [-1.3, 0, -1, 0, 0, 0.2], aR: [0.4, 0, -0.5], lL: [0.4, 0, 0.1], lR: [-0.45, 0, -0.08] }, 'out'],
      [0.42, { bob: -0.5, sz: 0.5, by: -0.85, t: [0.3, -0.85, -0.1], h: [-0.2, 1.4], aL: [-1.55, 0, 0.35, 0, 0.05, 0.62], aR: [0.75, 0, -0.85, 0, 0, -0.2], lL: [0.8, 0, 0.14], lR: [-0.9, 0, -0.1] }, 'in'],
      [0.74, { bob: -0.52, sz: 0.55, by: -1.1, t: [0.28, -1.05, -0.14], h: [-0.2, 1.7], aL: [-1.45, 0, 0.95, 0, 0.05, 0.45], aR: [0.85, 0, -0.95, 0, 0, -0.2], lL: [0.85, 0, 0.14], lR: [-0.92, 0, -0.1] }, 'out'],
      [1, { bob: -0.4, by: -0.3, t: [0.35, -0.2], h: [-0.25, 0.4], aL: [-0.6, 0, 0.5], aR: [0.1, 0, -0.45], lL: [0.35], lR: [-0.4] }]]),
    // 3: knee right up to his chest, then the foot straight through them
    track([[0, { bob: -0.4, by: -0.3, t: [0.35, -0.2], h: [-0.25, 0.4], aL: [-0.6, 0, 0.5], aR: [0.1, 0, -0.45], lL: [0.35], lR: [-0.4] }],
      [0.2, { bob: -0.1, by: -0.15, t: [0.42, -0.2], h: [-0.2, 0.3], aL: [-0.9, 0, 0.3], aR: [-0.5, 0, -0.5], lL: [0.12], lR: [-1.7, 0, 0, 0, 0.45, 0.1] }, 'out'],
      [0.42, { bob: -0.15, sz: 0.6, by: 0.1, bx: -0.2, t: [-0.48, 0.2, 0.05], h: [0.42, -0.2], aL: [0.45, 0, 0.95], aR: [0.8, 0, -0.9], lL: [0.3, 0, 0.05], lR: [-1.68, 0, 0, 0, 0.1, 0.7] }, 'in'],
      [0.7, { bob: -0.2, sz: 0.65, by: 0.14, bx: -0.22, t: [-0.5, 0.25, 0.05], h: [0.44, -0.25], aL: [0.5, 0, 1], aR: [0.85, 0, -0.95], lL: [0.32, 0, 0.05], lR: [-1.55, 0, 0, 0, 0.05, 0.6] }, 'out'],
      [1, { bob: -0.5, by: 0.1, t: [0.4, 0.1], h: [-0.3, -0.1], aL: [-0.5, 0, 0.5], aR: [-0.5, 0, -0.5], lL: [0.4], lR: [-0.55] }]]),
    // 4: both claws up behind his head, then torn down and across through them
    track([[0, { bob: -0.5, by: 0.1, t: [0.4, 0.1], h: [-0.3, -0.1], aL: [-0.5, 0, 0.5], aR: [-0.5, 0, -0.5], lL: [0.4], lR: [-0.55] }],
      [0.28, { bob: 0.04, bx: -0.16, t: [-0.42, 0], h: [0.1, 0], aL: [-2.75, 0, 0.75, 0, 0.1, -0.15], aR: [-2.75, 0, -0.75, 0, 0.1, -0.15], lL: [0.3, 0, 0.1], lR: [-0.6, 0, -0.1, 0, 0.25, 0.1] }, 'out'],
      [0.45, { bob: -0.95, sz: 0.85, t: [0.85, 0], h: [-0.65, 0], aL: [-1.15, 0, -0.75, 0, 0, 0.65], aR: [-1.15, 0, 0.75, 0, 0, 0.65], lL: [0.95, 0, 0.12], lR: [-1.1, 0, -0.12] }, 'in'],
      [0.76, { bob: -1.02, sz: 0.9, t: [0.95, 0], h: [-0.7, 0], aL: [-0.45, 0, -0.85, 0, 0, 0.45], aR: [-0.45, 0, 0.85, 0, 0, 0.45], lL: [0.98, 0, 0.12], lR: [-1.15, 0, -0.12] }, 'out'],
      [1, { bob: -0.45, t: [0.42, 0], h: [-0.3, 0], aL: [-0.4, 0, 0.35], aR: [-0.4, 0, -0.35], lL: [0.45], lR: [-0.5] }]]),
    // uppercut: sinks, then the knee takes them straight up
    track([[0, { bob: -0.45, t: [0.42, 0], h: [-0.3, 0], aL: [-0.4, 0, 0.35], aR: [-0.4, 0, -0.35], lL: [0.45], lR: [-0.5] }],
      [0.28, { bob: -1, by: 0.2, t: [0.75, 0.2], h: [-0.5, -0.2], aL: [-1.4, 0, 0.1, 0, 0, 0.2], aR: [-1.4, 0, -0.1, 0, 0, 0.2], lL: [-0.8, 0, 0.1], lR: [0.75, 0, -0.1] }, 'out'],
      [0.45, { bob: 0.25, sz: 0.45, bx: -0.12, t: [-0.2, -0.15], h: [-0.35, 0.1], aL: [0.75, 0, 0.6], aR: [0.75, 0, -0.6], lL: [0.35, 0, 0.05], lR: [-1.75, 0, 0, 0, 0.45, 0.35] }, 'in'],
      [0.78, { bob: 0.3, sz: 0.5, bx: -0.14, t: [-0.28, -0.2], h: [-0.45, 0.15], aL: [0.9, 0, 0.7], aR: [0.9, 0, -0.7], lL: [0.42, 0, 0.05], lR: [-1.7, 0, 0, 0, 0.5, 0.3] }, 'out'],
      [1, { bob: -0.45, t: [0.42, 0], h: [-0.3, 0], aL: [-0.4, 0, 0.35], aR: [-0.4, 0, -0.35], lL: [-0.45], lR: [0.5] }]]),
    DASH_HIT,
  ],
};

// Gale Fist moves like a boxer: hands up, light on his feet
const gale = { ...brawler, name: 'Gale Fist', glow: 0x8fe9ff };
// Ember Core moves like one too
const ember = { ...brawler, name: 'Ember Core', glow: 0xff7a1c };
// Riftbound too, calm and light
const rift = { ...brawler, name: 'Riftbound', glow: 0x8a5cff };
// Water Spirit: loose and quick, every punch runs into the next
const water = { ...brawler, name: 'Water Spirit', glow: 0x1ec8ff };
// Wildstone: heavy, every punch has his whole weight behind it. His uppercut starts right down at the floor: he
// sinks into a deep crouch with his fist dragging by his back foot, then the whole body comes up behind it and
// carries him off his feet, his other arm thrown down and back
const STONE_UP = track([[0, { bob: -0.16, t: [0.12, 0.1], aL: [-1.45, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [-0.3], lR: [0.3] }],
  [0.3, { bob: -1.05, by: -0.25, bx: 0.1, t: [0.8, -0.6, 0.12], h: [-0.7, 0.55], aL: [-1.25, 0, -0.55], aR: [0.55, 0, -0.4, 0, -0.25, 0], lL: [-1.05, 0, 0.14, 0, 0.32, 0.4], lR: [0.95, 0, -0.14, 0, 0.3, 0.1] }, 'out'],
  [0.46, { bob: 0.45, sz: 0.55, by: 0.4, t: [-0.4, 0.6, -0.06], h: [-0.5, -0.65], aL: [0.75, 0, 0.6], aR: [-3.1, 0, 0.12, 0, 0.5, 0.25], lL: [-0.2], lR: [0.75] }, 'in'],
  [0.8, { bob: 0.5, sz: 0.55, by: 0.45, t: [-0.44, 0.66, -0.06], h: [-0.55, -0.7], aL: [0.8, 0, 0.62], aR: [-3.2, 0, 0.1, 0, 0.5, 0.2], lL: [-0.25], lR: [0.78] }, 'out'],
  [1, { bob: -0.45, t: [0.3, 0.1], aL: [-1.45, 0, -0.35], aR: [-1.3, 0, 0.45], lL: [-0.45], lR: [0.45] }]]);
const stone = { ...brawler, name: 'Wildstone', glow: 0x6fe03a, punch: [...brawler.punch.slice(0, 4), STONE_UP, DASH_HIT] };
// Rusty Hook: an old man, but every swing of that hook arm is a big one
const rusty = { ...brawler, name: 'Rusty Hook', glow: 0x2ee6c0 };
export const STYLES = { dragon, garoku, brawler, gale, ember, rift, water, stone, rusty };
