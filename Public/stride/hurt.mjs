// Knocked down: how the body falls, crawls, gets help, jabs itself with a
// Comeback Stim and gets up again. Numbers only, motion.mjs moves the bones.
const { PI, sin, cos, min, max, exp } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const blend = (a, b, k) => Array.isArray(a) ? a.map((v, i) => blend(v, b[i], k)) : mix(a, b, k);
export const FALL = .62, RISE = .72, AID = 5;

// z: where the hips are. lean: hips to upper back, how far each bends forward.
// legs: thigh, calf and how far the foot tips, x points away from the body.
const both = (thigh, calf, foot) => ({ l: [thigh, calf, foot], r: [thigh, calf, foot] });
const stances = {
  fours: { z: -.30, lean: [1.12, 1.34, 1.52, 1.52], neck: .86, head: .3, legs: both([.2, -1, .3], [.03, -.1, -1], 1.5) },
  sit: { z: -.14, lean: [.06, .14, .24, .3], neck: .36, head: .42, legs: both([.27, -.6, .8], [.06, -.1, -1], 1.42) },
  // One foot planted, ready to push up.
  half: { z: -.1, lean: [.2, .3, .4, .44], neck: .3, head: .12, legs: { l: [[.22, -.1, 1], [0, -1, -.1], 0], r: [[.14, -1, -.06], [.04, -.14, -1], 1.3] } },
};
const between = (a, b, k) => ({ z: mix(a.z, b.z, k), lean: blend(a.lean, b.lean, k), neck: mix(a.neck, b.neck, k), head: mix(a.head, b.head, k), legs: { l: blend(a.legs.l, b.legs.l, k), r: blend(a.legs.r, b.legs.r, k) } });

// --- the stim -------------------------------------------------------------------
// k runs from 0 to 1 in five seconds. Spots are seen from between the shoulders.
export const beats = { draw: .06, cap: .2, drop: .29, wind: .4, jab: .465, empty: .72, out: .76, toss: .85 };
const track = [
  // when, where the item is, which way its top points
  [0, [-.25, -.46, -.02], [0, 1, .5]], [.14, [-.07, -.15, .36], [-.55, .8, .1]], [.27, [-.07, -.13, .37], [-.6, .75, .1]],
  [.33, [-.16, .0, .36], [-.15, 1, .05]], [.43, [-.33, .17, .17], [-.12, 1, -.42]], [.466, [-.2, -.42, .3], [-.05, 1, -.1]], [.74, [-.2, -.42, .3], [-.05, 1, -.1]],
  [.79, [-.27, -.2, .32], [-.3, 1, .1]], [.87, [-.66, -.22, .1], [-1, .4, .1]], [1, [-.66, -.22, .1], [-1, .4, .1]],
];
export function stimPose(k, t = 0) {
  let i = 0; while (i < track.length - 2 && k > track[i + 1][0]) i++;
  const [a, from, top] = track[i], [b, to, top2] = track[i + 1], slam = i === 4, f = slam ? clamp((k - a) / (b - a)) ** 2 : smooth(a, b, k);
  const since = (k - beats.jab) * 5, hit = since > 0 ? min(1, since / .05) * exp(-since * 5) : 0, in_ = smooth(beats.wind + .05, beats.jab, k) * (1 - smooth(.73, .76, k));
  const pump = smooth(beats.jab, beats.jab + .03, k) * (1 - smooth(beats.empty, .75, k)), over = smooth(.84, .93, k), shiver = pump * .02 * sin(t * 43);
  return {
    at: blend(from, to, f), top: blend(top, top2, f), thigh: in_, held: smooth(0, .05, k) * (1 - smooth(.8, .86, k)), gone: k <= .025 || k >= beats.toss, flung: smooth(.8, beats.toss, k),
    // The free hand pulls the cap, then presses down on top.
    cap: smooth(beats.cap, beats.drop, k), capless: k > beats.drop, grab: smooth(.1, .17, k) * (1 - smooth(beats.drop, beats.drop + .06, k)), press: smooth(beats.jab + .015, beats.jab + .06, k) * (1 - smooth(beats.empty, .76, k)),
    level: 1 - smooth(beats.jab + .03, beats.empty, k), push: smooth(beats.jab + .02, beats.jab + .07, k),
    lean: .1 * smooth(.05, .14, k) * (1 - smooth(.3, .4, k)) - .16 * smooth(.33, .43, k) * (1 - smooth(.44, .466, k)) + .3 * hit + .12 * pump + shiver - .3 * over,
    turn: -.2 * smooth(.33, .43, k) * (1 - smooth(.44, .5, k)), head: .22 * smooth(.05, .14, k) * (1 - smooth(.3, .38, k)) - .8 * smooth(.02, .16, since) * (1 - smooth(.8, 1.7, since)) - .55 * over + shiver * 2,
    shake: .1 * sin(t * 27) * pump * (1 - smooth(.6, .72, k)), fists: smooth(.86, .93, k), over, hit,
  };
}

// --- everything together ------------------------------------------------------------
export const hurtState = () => ({ down: 0, rise: 0, sit: 0, aid: 0, pace: 0, phase: 0, plant: 0, stim: 0, stimW: 0, prop: null });
// down: on the ground. stim: how far the jab is, 0 to 1. aided: someone helps.
// aiding: you help. pace: crawling speed from 0 to 1.
export function hurtStep(h, { down = false, stim = 0, aided = false, aiding = false, pace = 0 }, dt) {
  const ease = (v, to, s) => v < to ? min(to, v + dt / s) : max(to, v - dt / s);
  if (down) { h.down = min(1, h.down + dt / FALL); h.rise = 0; } else if (h.down > 0) { h.rise += dt / RISE; if (h.rise >= 1) h.down = h.rise = h.sit = h.plant = 0; }
  h.sit = down ? ease(h.sit, stim > 0 || aided ? 1 : 0, .32) : h.sit; h.aid = ease(h.aid, aiding && !down ? 1 : 0, .28); h.pace += ((stim > 0 || aided ? 0 : clamp(pace)) - h.pace) * (1 - exp(-dt * 8)); h.plant = ease(h.plant, h.pace > .12 ? 1 : 0, .24); h.phase = (h.phase + dt * h.pace * 1.15) % 1;
  if (stim > 0) h.stim = stim; h.stimW = ease(h.stimW, stim > 0 ? 1 : 0, .16); if (!h.stimW) h.stim = 0;
  return h;
}
export const hurting = (h) => !!h && (h.down > 0 || h.aid > 0);
export function hurtPose(h, t = 0) {
  if (!(h.down > 0)) {
    // Helping someone up: one knee down, both hands working.
    const w = smooth(0, 1, h.aid), work = sin(t * 5.2), s = between(stances.half, stances.half, 0); s.lean = s.lean.map((v, i) => v + .12 + .05 * i + .03 * work); s.neck = .62; s.head = .7;
    return { ...s, w, drop: 0, turn: 0, roll: 0, shake: .05 * sin(t * 1.7), floor: [0, 0], hands: { l: [.12, .5 + .05 * work, .66 + .03 * work], r: [.1, .5 - .05 * work, .7 - .03 * work] }, spot: "world", fist: .35, stim: null };
  }
  const { down, rise, sit } = h, breath = sin(t * 3.1), k = smooth(0, 1, sit), stim = h.stimW > 0 ? stimPose(h.stim, t) : null, sw = stim ? smooth(0, 1, h.stimW) : 0;
  // Knees first, then the hands catch you.
  const drop = smooth(.36, 1, down) * (1 - k), up = smooth(0, .5, rise);
  let s = between(stances.sit, stances.fours, drop); if (rise > 0) s = between(s, stances.half, up);
  const p = h.pace * drop * (1 - up), turnOf = (n) => sin((h.phase + n) * 2 * PI), raise = (n) => max(0, cos((h.phase + n) * 2 * PI));
  s.legs.l[0][2] += .42 * p * turnOf(0); s.legs.r[0][2] += .42 * p * turnOf(.5);
  const heave = .03 * breath * (1 - p), hurtLean = [.3, .6, 1, 1.1].map((v) => v * (heave + (stim ? stim.lean * sw : 0)));
  s.lean = s.lean.map((v, i) => v + hurtLean[i]);
  // Look up now and then: is anybody coming?
  const plea = drop * max(0, sin(t * .9)) ** 3 * .5; s.head += -plea + .03 * breath + (stim ? stim.head * sw : 0); s.neck += -.4 * plea + (stim ? stim.head * .45 * sw : 0);
  const lift = (n) => .1 * p * raise(n);
  return { ...s, w: smooth(0, .42, down) * (1 - smooth(.42, 1, rise)), drop, turn: .09 * p * turnOf(.25) + (stim ? stim.turn * sw : 0), roll: .05 * p * turnOf(0) + .05 * drop * (1 - p), shake: (stim ? stim.shake * sw : 0) + .16 * drop * sin(t * .53),
    // How much each hand rests on the floor. Standing still, one holds the sore side.
    floor: [drop * smooth(0, 1, h.plant) * (1 - up), drop], step: { l: [.24 * p * turnOf(.5), lift(.5)], r: [.24 * p * turnOf(0), lift(0)] }, hands: { l: [.16, .3, .3], r: [.2, .3, .3] }, spot: "lap", fist: mix(.25, 1, stim ? stim.fists * sw : 0), stim, sw };
}
