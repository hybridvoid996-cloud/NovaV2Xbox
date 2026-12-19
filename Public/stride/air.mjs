// How a body moves between the battle bus and the ground. Only numbers live
// here: motion.mjs turns them into a pose and gliders.mjs moves the glider.
const { min, max, sin, cos, exp, PI } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const airborne = () => ({ open: 0, steep: 0, swing: 0, rate: 0, bank: 0, roll: 0, push: 0, age: 0, tuck: 0, was: false, hold: null });

// glide: the glider is out. steep 0 flat … 1 head first. push: how hard you
// fly forward, -1 … 1. lean: how hard you turn.
export function drift(s, dt, { glide = false, steep = 0, push = 0, lean = 0 }) {
  for (let left = min(dt, .25); left > 1e-5; left -= .02) {
    const d = min(left, .02); s.age += d;
    // Opening yanks you upright. Your weight then swings out and settles.
    if (glide && !s.was) s.rate += 8.5; s.was = glide;
    s.open = clamp(s.open + (glide ? d / .55 : -d / .28));
    s.steep += ((glide ? 0 : steep) - s.steep) * (1 - exp(-d * 4.2));
    s.push += (push - s.push) * (1 - exp(-d * 3.4));
    s.rate += ((-.42 * s.push - s.swing) * 21 - s.rate * 2.7) * d; s.swing = clamp(s.swing + s.rate * d, -1.1, 1.1);
    s.roll += ((lean - s.bank) * 26 - s.roll * 4.2) * d; s.bank = clamp(s.bank + s.roll * d, -.7, .7);
  }
  // One tucked somersault on the way out of the bus.
  s.tuck = glide ? s.tuck * exp(-dt * 12) : sin(PI * clamp(s.age / .95)) ** 2; return s;
}
// Lean the whole body over. It turns around its middle while it falls and
// around the hands while it hangs from a glider.
export function tip(a, s, yaw, t) {
  const open = ease(s.open), ride = !!s.hold?.ride, still = 1 - open;
  const prone = (1.4 + .74 * s.steep + .07 * sin(t * 1.7) + .05 * s.push) * ease(s.age / .5) + PI * 2 * (s.age < .95 ? ease(s.age / .95) - 1 : 0);
  const x = prone * still + (ride ? .06 + .12 * s.push + .05 * sin(t * 3.4) : .1 + .16 * s.push + .035 * sin(t * 1.3)) * open, mid = .82;
  a.rotation.x = x;
  a.rotation.z = -s.bank * (still * 1.25 + open * .6) + still * ((.1 + .05 * s.steep) * sin(t * 1.15) + .07 * s.steep * sin(t * 2.7)) + open * .045 * sin(t * .9);
  a.position.y += mid - mid * cos(x) + open * .05 * sin(t * 1.9);
  a.position.x -= sin(yaw) * mid * sin(x) * still; a.position.z -= cos(yaw) * mid * sin(x) * still;
}
