// The small sounds of being there: feet, cloth, wind, pockets, blueprints, hit
// markers and menus. Nothing here changes how the game plays.
// Each note: the clip, how loud it is, how fast it plays and whose volume slider it follows.
const notes = {
  "take-gun": ["take-gun", .34, 1, "tools"], "take-ammo": ["take-ammo", .3, 1, "tools"], "take-item": ["take-item", .3, 1, "tools"],
  "take-wood": ["take-wood", .26, 1, "tools"], "take-brick": ["take-brick", .26, 1, "tools"], "take-metal": ["take-metal", .24, 1, "tools"], drop: ["drop", .3, 1, "tools"],
  plan: ["plan", .26, 1, "build"], piece: ["piece", .2, 1, "build"], open: ["open", .3, 1, "build"], tile: ["tile", .26, 1, "build"],
  aim: ["raise", .1, 1.45, "guns"], lower: ["raise", .07, 1.25, "guns"],
  kill: ["kill", .62, 1, "guns"], knock: ["knock", .55, 1, "guns"], good: ["good", .42, 1, "tools"], win: ["win", .75, 1, "tools"],
  ping: ["ping", .36, 1, "ui"], over: ["over", .07, 1, "ui"], click: ["click", .17, 1, "ui"],
  storm: ["storm", .42, 1, "tools"], warn: ["warn", .42, 1, "ui"], glide: ["glide", .55, 1, "tools"], fold: ["fold", .3, 1, "tools"],
};
const marks = { body: ["mark-body", .5], shield: ["mark-shield", .5], head: ["mark-head", .62] };
// What a gun sounds like when it comes up: every kind has its own hand movement.
const shotguns = ["thunder", "tac", "havoc", "legendary", "kingsroar", "haymaker"], bolts = ["hunting", "skyrail", "switchback"], small = ["sidekick", "nightcap", "twin", "stinger", "whirlwind", "rattletrap", "longhorn"], heavy = ["skyhammer", "cloudburst", "doorknocker"];
export function draws(id) {
  if (shotguns.includes(id)) return [["raise", .3, .92, 0], ["pump", .16, 1.06, .17]];
  if (bolts.includes(id)) return [["raise", .32, .85, 0], ["bolt", .15, 1.12, .16]];
  if (small.includes(id)) return [["raise", .26, 1.22, 0], ["rack-1", .17, 1.1, .11]];
  if (heavy.includes(id)) return [["raise", .36, .76, 0], ["out-0", .2, .8, .18]];
  return [["raise", .3, 1, 0], ["in-0", .17, 1.04, .15]];
}
// Which foot came down between two moments of a walk, if any. Heels land at 0 and .5.
export const landed = (was, now) => { const a = Math.floor(was * 2), b = Math.floor(now * 2); return a !== b; };

// Tunes with notes in them. Two together clash, so the more important one is heard alone.
const jingles = { ping: [1, .5], good: [2, .7], knock: [3, .6], kill: [4, .9], warn: [5, 1.6], win: [6, 2.8] };

export function foley({ audio, bus, real }) {
  let ringing = null;
  const wind = {}; let was = 0, up = false, fall = 0, slid = false, low = false, aloft = false, aimed = false, blown = -1e4;
  const play = (name, gain, rate, on, more) => real.play(name, { gain, rate, out: on && bus(on), ...more });
  // A sound that goes on until it is faded out.
  function keep(name, level, rate, dt) {
    let w = wind[name]; const ctx = audio(); if (!ctx) return;
    if (!w) { if (level < .004) return; const source = real.play(name, { gain: 0, vary: 0, gap: 0, out: bus("tools"), on: true }); if (!source) return; w = wind[name] = { source, level: 0 }; }
    w.level += (level - w.level) * Math.min(1, dt * 5);
    if (level < .004 && w.level < .004) { w.source.stop(); delete wind[name]; return; }
    w.source.volume.gain.setTargetAtTime(w.level * w.source.even, ctx.currentTime, .04); w.source.playbackRate.setTargetAtTime(rate, ctx.currentTime, .08);
  }
  let place = { wind: 0, canopy: 0, rate: 1 };
  return {
    note(kind) {
      const n = notes[kind], j = jingles[kind], now = audio()?.currentTime ?? 0; if (!n) return;
      if (j && ringing && now < ringing.until) { if (j[0] < ringing.rank) return; ringing.source?.volume?.gain.setTargetAtTime(0, now, .03); }
      const source = play(n[0], n[1], n[2], n[3]); if (j && source) ringing = { rank: j[0], until: now + j[1], source };
    },
    // Is a tune playing that others should wait for?
    get busy() { return !!ringing && (audio()?.currentTime ?? 0) < ringing.until; },
    // Your shot or swing landed on somebody.
    mark(tone) { const m = marks[tone] ?? marks.body; play(m[0], m[1], 1, "guns", { vary: .02, gap: .03 }); },
    draw(id) { for (const [name, gain, rate, after] of draws(id)) play(name, gain, rate, "guns", { after }); },
    aim(on) { if (on === aimed) return; aimed = on; this.note(on ? "aim" : "lower"); },
    // pace: how fast the air goes by, from 0 to 1. open: how far the glider is out.
    air(pace, open = 0) { blown = performance.now(); aloft = true; place = { wind: .1 + .5 * pace * (1 - open * .55), canopy: .34 * open, rate: .8 + .55 * pace }; },
    // Once per frame. `ground` tells what is under your feet and is only asked for a step.
    feet(dt, r, ground) {
      const blowing = performance.now() - blown < 250; keep("wind", blowing ? place.wind : 0, place.rate, dt); keep("canopy", blowing ? place.canopy : 0, .95, dt);
      if (blowing) { up = true; was = r.phase; return; }
      const step = (gain, rate = 1) => play("step-" + (ground?.() || "grass"), gain, rate, "tools", { vary: .06, gap: .09 });
      if (!r.grounded) { if (!up && r.vy > 5) { play("jump", .24, 1, "tools"); step(.14, 1.1); } up = true; fall = Math.max(fall * (r.vy < 0 ? 1 : 0), -r.vy); }
      else if (up) { up = false; if (!aloft && fall > 2) { const hard = Math.min(1, fall / 16); step(.2 + .2 * hard, .9); play("land", .14 + .42 * hard, 1.08 - .16 * hard, "tools"); } aloft = false; fall = 0; }
      if (r.slide > 0 !== slid) { slid = r.slide > 0; if (slid) play("slide", .34, 1, "tools"); }
      if (r.duck > .5 !== low) { low = r.duck > .5; if (!slid && r.grounded) play("raise", .09, low ? 1.3 : 1.45, "tools"); }
      if (r.grounded && !slid && r.stride > .3 && r.gaitSpeed > .8 && landed(was, r.phase)) step(low ? .07 : r.gaitSpeed > 5 ? .25 : .18, r.gaitSpeed > 5 ? 1.04 : .97);
      was = r.phase;
    },
    // Somebody else's feet, louder than your own: hearing them come matters.
    walk(r, far, spot, ground) {
      const old = r.trod ?? r.phase; r.trod = r.phase;
      if (far > 26 || r.duck > .5 || r.air > .5 || r.lift > .5 || !(r.stride > .3) || !(r.gaitSpeed > 1.5) || !landed(old, r.phase)) return;
      const out = spot(); if (out) real.play("step-" + (ground?.() || "grass"), { gain: r.gaitSpeed > 5 ? .8 : .62, vary: .06, gap: .05, out, dull: Math.max(1400, 9000 - far * 260) });
    },
    // Somebody building close by.
    nearby(stuff, far) { real.play("put-" + stuff, { gain: .4 / (1 + far * .12), vary: .06, dull: Math.max(900, 9000 - far * 300), out: bus("others") }); },
    get airborne() { return !!wind.wind; },
  };
}
