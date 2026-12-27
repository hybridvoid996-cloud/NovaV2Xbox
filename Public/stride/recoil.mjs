// Recoil. Every shot pushes the view up and a little to a side; it climbs while
// you keep firing and settles once you stop. Pulling the mouse down against it
// counts: what you already took back is not taken back again.
const { exp, max, min, abs, sign, PI } = Math, RAD = PI / 180;
// up: degrees a shot kicks. side: which way it drifts, shot after shot (left is
// plus), always the same so you can learn it. most: how far a long spray climbs.
export const kicks = {
  scar: { up: .52, side: [0, .1, .16, .1, -.06, -.2, -.24, -.12, .08], most: 5 }, sunspear: { up: .48, side: [0, -.1, -.16, 0, .16, .2, .06, -.12], most: 4.6 }, stormcaller: { up: .4, side: [.1, -.14, .16, -.18, .2, -.16], most: 4.2 },
  twin: { up: .36, side: [.08, .16, .2, .06, -.14, -.22, -.12], most: 4.4 }, stinger: { up: .4, side: [-.1, -.18, -.1, .12, .22, .12], most: 4.6 }, nightcap: { up: .27, side: [.06, .1, -.06, -.12], most: 3.2 }, rattletrap: { up: .4, side: [.24, -.3, .16, .3, -.26, -.1], most: 5 },
  whirlwind: { up: .2, side: [.12, -.1, .16, -.18, .08, -.12, .14], most: 4 }, ironside: { up: .46, side: [.14, .22, .1, -.12, -.24, -.16, .06], most: 5.6 }, drumline: { up: .5, side: [.06, .1, -.14], most: 4 },
  sidekick: { up: .85, side: [.12, -.14, .06], most: 4.5 }, longhorn: { up: 2, side: [.3, -.24, .2], most: 6.5 }, thornbow: { up: .9, side: [.1], most: 3 },
  pathfinder: { up: 1.25, side: [.16, -.2, .12], most: 5 }, switchback: { up: 1.5, side: [-.2, .24], most: 5 }, hunting: { up: 3, side: [.35, -.3], most: 5 }, skyrail: { up: 2.4, side: [-.25, .3], most: 5 },
  tac: { up: 1.9, side: [.24, -.2, -.1, .22], most: 6 }, haymaker: { up: 1.7, side: [.24, -.28, .2, -.1], most: 6.5 }, thunder: { up: 2.5, side: [.3, -.26], most: 6 }, havoc: { up: 2.3, side: [-.28, .24], most: 6 }, legendary: { up: 3, side: [.3, -.34], most: 6 }, kingsroar: { up: 3.1, side: [-.32, .3], most: 6 }, doorknocker: { up: 3.4, side: [.4, -.4], most: 6.5 },
  cloudburst: { up: 1.6, side: [.2, -.2], most: 5 }, skyhammer: { up: 2.8, side: [.3], most: 5 },
};
export const recoilState = () => ({ up: 0, side: 0, owedUp: 0, owedSide: 0, count: 0, since: 9 });
export function recoilPush(s, id, { aimed = false, scoped = false, low = false } = {}) {
  const kick = kicks[id]; if (!kick) return; if (s.since > .45) s.count = 0;
  const k = (scoped ? .6 : aimed ? .78 : 1) * (low ? .82 : 1) * RAD, room = max(.03, 1 - (s.up + s.owedUp) / (kick.most * RAD));
  // The top of a spray wanders sideways more than it climbs.
  s.owedUp += kick.up * k * room; s.owedSide += (kick.side[s.count % kick.side.length] + (Math.random() - .5) * .06) * k * (kick.up > 1 ? 1.4 : 1 + .5 * (1 - room)); s.count++; s.since = 0;
}
// turned, tilted: what the player did to the view since the last step (down and
// left are plus). Returns how far to turn it now, the same way round.
export function recoilStep(s, turned, tilted, dt) {
  s.since += dt; if (tilted > 0) s.up = max(0, s.up - tilted); if (turned && sign(turned) !== sign(s.side)) s.side = sign(s.side) * max(0, abs(s.side) - abs(turned));
  // The kick itself is quick but never a jump.
  const go = 1 - exp(-dt * 42), up = s.owedUp * go, side = s.owedSide * go; s.owedUp -= up; s.owedSide -= side; s.up += up; s.side += side;
  const back = s.since > .2 ? 1 - exp(-dt * min(9, (s.since - .2) * 60)) : 0, down = s.up * back, home = s.side * back; s.up -= down; s.side -= home;
  if (s.up < 1e-5 && s.since > 1) s.up = 0; return [side - home, down - up];
}
export function recoilClear(s) { s.up = s.side = s.owedUp = s.owedSide = 0; }
