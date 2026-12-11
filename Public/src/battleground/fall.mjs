// What happens when a hit sends someone flying. It depends on how much health they have left:
//   healthy  flips over in the air, lands on their feet and skids to a stop
//   middle   lands on their back, slides, rolls over and gets straight back up
//   low      goes limp and stays down (that part is ragdoll.mjs). Getting knocked out always does this
// A really hard hit counts as one step worse, and a light shove on someone low only makes them slide.
import { c01, ease, out, lerp, seg } from './move-util.mjs?v=3';

export const FALL = { healthy: 55, low: 25, hard: 70, light: 24 };
export const STICK = 1, SLIDE = 2;
const TAU = Math.PI * 2, HOLD = 42;            // HOLD = how much gravity is taken off while they fly

export function fallKind(e) {
  if (e.ko > 0 || e.hp <= 0) return 0; const v = Math.hypot(e.vel.x, e.vel.z), hard = v >= FALL.hard;
  if (e.hp <= FALL.low) return v <= FALL.light && e.vel.y < 30 ? SLIDE : 0;
  return e.hp > FALL.healthy ? hard ? SLIDE : STICK : hard ? 0 : SLIDE;
}
// e.brace: undefined = not decided yet, null = limp, otherwise the landing they're in the middle of
export function startFall(e, kind, gravity, ground) {
  if (!kind) { e.brace = null; return; }
  const g = gravity - HOLD, h = Math.max(0, e.pos.y - ground(e.pos.x, e.pos.z)), vy = e.vel.y, v = Math.hypot(e.vel.x, e.vel.z);
  const b = e.brace = { kind, t: 0, p: 0, T: Math.max(0.12, (vy + Math.sqrt(vy * vy + 2 * g * h)) / g), land: false, side: Math.random() < 0.5 ? -1 : 1, puff: 0 };
  b.flips = kind === STICK && b.T > 0.36 ? b.T > 0.95 ? 2 : 1 : 0; b.D = kind === SLIDE ? 1.02 : b.flips ? 0.6 : 0.42;
  if (v > 3) e.yaw = Math.atan2(-e.vel.x, -e.vel.z); b.pose = (P) => pose(b, P);
}
export const drag = (e) => e.brace && e.brace.land ? e.brace.kind === SLIDE ? 3.4 : 5 : 7;

// move = false when their own game is moving them and we only play the animation. True when it's over
export function stepFall(e, dt, env, move = true) {
  const b = e.brace; b.t += dt;
  if (!b.land) {
    const u = c01(b.t / b.T); if (move) { e.vel.y += HOLD * dt; e.down = Math.max(e.down, b.D + 0.1); }
    if (b.kind === SLIDE) { e.lie = ease(u); e.spinX = 0; } else { e.lie = 0; e.spinX = -TAU * b.flips * ease(seg(u, 0.06, 0.86)); }
    if (e.grounded && b.t > 0.06) {
      b.land = true; e.spinX = 0; e.lie = b.kind === SLIDE ? 1 : 0; const v = Math.hypot(e.vel.x, e.vel.z), k = v > 34 ? 34 / v : 1;
      if (move) { e.tumble = 0; e.vel.x *= k; e.vel.z *= k; }
      env.land(e, b.kind, v);
    }
    return false;
  }
  b.p += dt; const p = b.p; if (move) e.down = Math.max(0.02, b.D - p);
  if (b.kind === SLIDE) { const q = ease(seg(p, 0.4, 0.72)); e.lie = 1 - q; e.spinX = -TAU * q; } else { e.lie = 0; e.spinX = 0; }
  const v = Math.hypot(e.vel.x, e.vel.z); if (v > 5 && e.grounded && (b.puff -= dt) <= 0) { b.puff = 0.045; env.skid(e, v); }
  if (p < b.D) return false;
  e.brace = undefined; e.spinX = e.lie = 0; if (move) e.down = 0; return true;
}

// down on one hand and one knee, the other arm thrown out behind. c = how low
function crouch(P, c, s) {
  const near = s > 0 ? P.armR : P.armL, far = s > 0 ? P.armL : P.armR, front = s > 0 ? P.legL : P.legR, back = s > 0 ? P.legR : P.legL;
  P.bob = -1.15 * c; P.torso.x = 0.82 * c; P.torso.y = 0.3 * s * c; P.head.x = -0.62 * c; P.head.y = -0.22 * s * c;
  near.x = -1.0 * c; near.b = 0.08; near.z = -0.1 * s * c; near.pz = 0.2 * c; far.x = 0.95 * c; far.z = s * (0.1 + 0.85 * c); far.b = 0.35;
  front.x = -1.05 * c; front.z = 0.22 * s * c; back.x = 0.85 * c; back.z = -0.22 * s * c;
}
function pose(b, P) {
  const s = b.side;
  if (!b.land) {
    const u = c01(b.t / b.T), hurt = 1 - ease(seg(u, 0, 0.22));
    if (b.kind === SLIDE) {                    // thrown on their back, arms and legs trailing in front
      P.torso.x = lerp(-0.45, 0.25, u); P.head.x = 0.4 * u; P.armL.x = -1.1; P.armR.x = -0.8; P.armL.z = 0.7; P.armR.z = -0.8; P.armL.b = P.armR.b = 0.5;
      P.legL.x = -0.75; P.legR.x = -0.35; P.legL.b = 0.7; P.legR.b = 0.95; return;
    }
    const open = b.flips ? ease(seg(u, 0.68, 0.96)) : u, tuck = b.flips ? (1 - hurt) * (1 - open) : 0;
    P.torso.x = -0.5 * hurt + 0.75 * tuck + 0.35 * open; P.head.x = -0.4 * hurt + 0.45 * tuck - 0.3 * open;
    P.armL.x = P.armR.x = -0.5 * hurt - 1.15 * tuck - 0.2 * open; P.armL.z = 0.9 * hurt + 0.1 * tuck + 1.15 * open; P.armR.z = -P.armL.z; P.armL.b = P.armR.b = 0.5 * hurt + 1.5 * tuck + 0.35 * open;
    P.legL.x = -0.4 * hurt - 1.75 * tuck - 0.55 * open; P.legR.x = 0.4 * hurt - 1.6 * tuck + 0.3 * open; P.legL.b = 0.4 * hurt + 2.1 * tuck + 0.45 * open; P.legR.b = 0.5 * hurt + 2 * tuck + 0.5 * open; return;
  }
  const p = b.p, D = b.D;
  if (b.kind === SLIDE) {
    if (p < 0.4) {                             // on their back, one arm scraping the floor
      const w = Math.sin(p * 26) * 0.06 * (1 - p / 0.4), g = ease(seg(p, 0.24, 0.4)); P.by = s * 0.22 * (1 - g); P.torso.x = 0.25 + 0.35 * g; P.head.x = 0.5 + w;
      P.armL.x = P.armR.x = -0.35 - 0.8 * g; P.armL.z = 1.15 - 0.6 * g + w; P.armR.z = -1.0 + 0.6 * g - w; P.armL.b = P.armR.b = 0.5 + 0.5 * g; P.legL.x = -0.7 - 1.1 * g; P.legR.x = -0.3 - 1.4 * g; P.legL.b = 0.8 + 1.1 * g; P.legR.b = 0.6 + 1.2 * g; return;
    }
    const q = seg(p, 0.4, 0.72);
    if (q < 1) {                               // knees in, over the shoulder, hands push off
      const k = 1 - ease(seg(q, 0.6, 1)), n = 1 - k; P.torso.x = 0.6 * k + 0.82 * n; P.head.x = 0.5 * k - 0.62 * n; P.armL.x = P.armR.x = lerp(-1.0, -2.6 * Math.sin(Math.PI * q) - 1.0 * q, k); P.armL.b = P.armR.b = 1.0 * k; P.armL.z = 0.4; P.armR.z = -0.4;
      P.legL.x = -1.8 * k - 1.0 * n; P.legR.x = -1.7 * k + 0.8 * n; P.legL.b = 1.95 * k + 0.5 * n; P.legR.b = 1.85 * k + 0.4 * n; P.bob = -1.0 * n; return;
    }
    crouch(P, 1 - ease(seg(p, 0.8, D)), s); return;
  }
  const up = 1 - ease(seg(p, D * 0.55, D));
  if (b.flips) { crouch(P, Math.min(1, 0.55 + p / 0.11) * up, s); return; }
  // a small push: they stay on their feet and dig their heels in, arms up in front
  const c = up * out(c01(0.4 + p / 0.1)); P.bob = -0.55 * c; P.bx = -0.1 * c; P.torso.x = 0.42 * c; P.torso.y = 0.25 * s * c; P.head.x = -0.25 * c; P.armL.x = -1.35 * c; P.armR.x = -1.15 * c; P.armL.b = P.armR.b = 1.5 * c; P.armL.z = -0.4 * c; P.armR.z = 0.4 * c;
  P.legL.x = -0.75 * s * c; P.legR.x = 0.75 * s * c; P.legL.z = 0.15; P.legR.z = -0.15;
}
