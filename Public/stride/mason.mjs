// How bots build and edit. Both kinds of bot use this: the sparring partners in
// 1v1 and The Pit, and the drifters on the island. It decides which pieces go
// where and which way to walk. The caller places them. No drawing in here.
// One storey, the same as in build.mjs.
export const H = 3.05;
const { abs, atan2, sin, cos, round, floor, max, min, hypot, random, PI } = Math, W = 4;
export const wayOf = (yaw) => ((round(yaw / (PI / 2)) % 4) + 4) % 4;
export const stepOf = (way) => [round(sin(way * PI / 2)), round(cos(way * PI / 2))];
export const cellOf = (x, z) => [round(x / W) * W, round((z + 6) / W) * W - 6];
const keyOf = (d) => [d.type, d.x, d.y, d.z].join("/");
export const wallAt = (cx, y, cz, way) => { const [fx, fz] = stepOf(way); return { type: 0, way, x: cx + fx * W / 2, y, z: cz + fz * W / 2 }; };
// Which third of a wall a line crosses, counted the way its squares are.
export function third(p, a, b) {
  const [dx, dz] = stepOf(p.dir), n = dx ? "x" : "z", d = b[n] - a[n], t = abs(d) < 1e-6 ? 0 : (p[n] - a[n]) / d;
  const col = (dx ? a.z + (b.z - a.z) * t - p.z : a.x + (b.x - a.x) * t - p.x) * (dx ? -dx : dz) + W / 2;
  return max(0, min(2, floor(col / (W / 3))));
}
// Where the middle of that third is, to walk through it.
export function thirdSpot(p, i) { const [dx, dz] = stepOf(p.dir), off = (i - 1) * W / 3; return dx ? { x: p.x, z: p.z - off * dx } : { x: p.x + off * dz, z: p.z }; }

// builds: the builder. now(): seconds. put(b, d): place a piece, false when it
// may not go there. show(b, d): the same piece again with other squares cut out.
export function mason(builds, { now, put, show }) {
  const quick = (b) => .15 - b.skill * .07, pause = (b, s) => { b.hand.next = now() + s; };
  const mine = (b, p) => { const own = p && b.hand.own.get(keyOf(p)); return own && builds.lookup(p) === own.ref ? own : null; };
  const base = (y) => max(0, round(y / H - .2)) * H;
  function begin(b) { b.hand = { queue: [], own: new Map(), cuts: [], next: 0, plan: null, rest: 0 }; }
  function lay(b, piece) {
    const d = { type: piece.type, x: piece.x, y: piece.y, z: piece.z, dir: piece.way, lane: 0, mask: [], wood: true, hp: builds.fresh(piece.type, true) };
    if (builds.has(d)) return true;
    if (!put(b, d)) return false;
    b.hand.laid = (b.hand.laid || 0) + 1; const own = b.hand.own; own.set(keyOf(d), { d, ref: builds.lookup(d) }); if (own.size > 40) own.delete(own.keys().next().value);
    return true;
  }
  // Cut squares out of an own piece and put them back a moment later.
  function cut(b, own, mask, seconds, door) {
    const d = { ...own.d, hp: own.ref.hp, mask }; show(b, d); own.ref = builds.lookup(d); b.hand.edits = (b.hand.edits || 0) + 1;
    b.hand.cuts = b.hand.cuts.filter((c) => c.own !== own); if (mask.length) b.hand.cuts.push({ own, till: now() + seconds, door });
  }
  // Open a window where the line from a to b meets an own wall.
  function peek(b, piece, a, to) {
    const own = mine(b, piece); if (!own || piece.type !== 0 || piece.mask.size || now() < (b.hand.peeked || 0)) return false;
    b.hand.peeked = now() + 1.5 - b.skill * .6; cut(b, own, [3 + third(own.d, a, to)], .8 + random() * .7); return true;
  }
  // Open a door in an own wall. Returns the spot to walk through.
  function door(b, piece, a, to) {
    const own = mine(b, piece); if (!own || piece.type !== 0) return null;
    const i = third(own.d, a, to); if (!piece.mask.has(i) || !piece.mask.has(i + 3)) cut(b, own, [i, i + 3], 1.1, true);
    return thirdSpot(own.d, i);
  }
  const box = (b, p, yaw, roof = true) => {
    const way = wayOf(yaw), [x, z] = cellOf(p.x, p.z), y = base(p.y);
    b.hand.queue = [0, 1, 3, 2].map((k) => wallAt(x, y, z, (way + k) % 4)); if (roof) b.hand.queue.push({ type: 1, way, x, y: y + H, z });
    b.hand.plan = { kind: "box", fails: 0, x, y, z, way, till: now() + 5 + random() * 2.5 };
  };
  // One wall towards whoever is shooting.
  const cover = (b, p, yaw) => { const way = wayOf(yaw), [x, z] = cellOf(p.x, p.z); b.hand.queue = [wallAt(x, base(p.y), z, way)]; pause(b, 0); };
  function rush(b, p, yaw, left) {
    const way = wayOf(yaw), [x, z] = cellOf(p.x, p.z);
    b.hand.queue = []; b.hand.plan = { kind: "rush", way, x, z, y: max(0, floor((p.y + .4) / H)) * H, left, fails: 0, till: now() + 2 + left * 1.3 };
  }
  const stop = (b, rest = 1) => { b.hand.plan = null; b.hand.queue.length = 0; b.hand.rest = now() + rest; };
  // Place the next piece, shut what was opened, and say where to walk.
  function work(b, p, grounded) {
    const h = b.hand, t = now();
    for (let i = h.cuts.length - 1; i >= 0; i--) {
      const c = h.cuts[i]; if (c.till > t) continue; const live = builds.lookup(c.own.d) === c.own.ref;
      // Never shut a door on yourself.
      if (live && c.door && hypot(p.x - c.own.d.x, p.z - c.own.d.z) < .9) { c.till = t + .15; continue; }
      h.cuts.splice(i, 1); if (live) cut(b, c.own, [], 0);
    }
    const plan = h.plan; let to = null;
    if (plan && t > plan.till) stop(b, plan.kind === "box" ? 2.5 : .8);
    else if (plan?.kind === "rush") {
      const [fx, fz] = stepOf(plan.way), along = (p.x - plan.x) * fx + (p.z - plan.z) * fz, nx = plan.x + fx * W, nz = plan.z + fz * W;
      if (abs((p.x - plan.x) * fz) + abs((p.z - plan.z) * fx) > 2.4 || along < -5.5 || p.y < plan.y - H - .8) stop(b);
      else {
        if (!h.queue.length && along > -.6 && plan.done !== true) {
          // The wall goes first and takes the bullets, the stairs follow.
          if (plan.left > 0) h.queue.push({ ...wallAt(nx, plan.y, nz, plan.way), rush: true }, { type: 2, way: plan.way, x: nx, y: plan.y, z: nz, rush: true, main: true });
          else h.queue.push({ type: 1, way: plan.way, x: nx, y: plan.y, z: nz, rush: true, main: true }, { ...wallAt(nx, plan.y, nz, plan.way), rush: true });
        }
        to = { x: nx, z: nz, run: true };
      }
    } else if (plan?.kind === "box") to = { x: plan.x, z: plan.z, hold: true };
    else if (plan?.kind === "perch") { const here = abs(p.x - plan.x) < 2.2 && abs(p.z - plan.z) < 2.2 && p.y > plan.y - 1; if (here) plan.soon = 0; if (!here && t > plan.soon) stop(b, .3); else to = { x: plan.x, z: plan.z, hold: here, run: !here }; }
    if (h.queue.length && t >= h.next && (grounded || h.queue[0].rush)) {
      const piece = h.queue.shift(); h.next = t + quick(b); const ok = lay(b, piece), now_ = h.plan;
      // No room for a box here: do not stand and wait in half of one.
      if (!ok && now_?.kind === "box" && piece.type === 0 && ++now_.fails > 1) { stop(b, 2); return null; }
      if (piece.main && now_?.kind === "rush") {
        if (!ok) stop(b);
        else {
          const [fx, fz] = stepOf(now_.way); now_.x += fx * W; now_.z += fz * W;
          if (now_.left > 0) { now_.left--; now_.y += H; } else { now_.done = true; h.plan = { kind: "perch", x: now_.x, y: now_.y, z: now_.z, way: now_.way, soon: t + 1.4, till: t + 4 + random() * 3 }; to = { x: now_.x, z: now_.z, run: true }; }
        }
      }
    }
    return to;
  }
  return { begin, work, mine, peek, door, box, cover, rush, stop, busy: (b) => !!b.hand.plan || now() < b.hand.rest || b.hand.queue.length > 0 };
}
