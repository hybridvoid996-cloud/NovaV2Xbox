// The rift orb. Once in a while it opens up over the server, everyone's camera turns to it, and it falls out of the sky and
// hits the square. Hold E next to it for ten seconds (while everybody else tries to stop you) and you go up and
// get it: that's 'riftborn' in moves-rift-awake.mjs, and you are Riftbound until you're knocked out or the time runs out.
//
// When and where it falls isn't sent by anybody. It's worked out from the server's clock, so every player gets the same one at
// the same moment and there is nothing to fake. What does get sent: how far along you are with holding E (in the
// position updates), the riftborn move, and "I took orb number n" in your info, for people who join later.
import { c01, ease, lerp, seg, V, TAU } from './move-util.mjs?v=3';
import { film, rnd } from './garoku-kit.mjs?v=1';
import { RED, PURP, LILAC, WHITE, COLS, TB, TR, TP, TRI, tk, frames, pullFx, boom, reach } from './rift-kit.mjs?v=3';

export const ORB = { slot: 300000, chance: 0.25, film: 7.8, land: 5.7, stay: 150, hold: 10, reach: 11, lasts: 180 };
// open places to land, away from the statue, the boards and the trees
export const SPOTS = [[0, 10], [62, 34], [-64, 30], [48, 92], [-50, 90], [86, -18], [-88, -14], [30, -44], [-34, -42], [0, 112]];

// a number from 0 to 1 that only depends on n and k, the same on every computer
export function roll(n, k) { let h = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul(k + 1, 0x85ebca6b)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
// the orb of the five minutes that `now` (server time, ms) is in, or null: most of them have none
export function due(now) {
  const id = Math.floor(now / ORB.slot); if (roll(id, 1) >= ORB.chance) return null;
  const at = id * ORB.slot + 15000 + Math.floor(roll(id, 2) * (ORB.slot - 30000 - (ORB.film + ORB.stay) * 1000)), s = Math.floor(roll(id, 3) * SPOTS.length); return { id, at, spot: s };
}

const HIGH = 250, el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

// g = what the game lends us: ctx (like a move's), me, others(), map, now(), live() (joined to a server), free() (may the
// camera be taken?), name(r), holdE(), begin(at) starts riftborn for you, screen(v) -> [x, y, in front], toast
export class RiftOrb {
  constructor(g) {
    this.g = g; this.ev = null; this.gone = new Set(); this.p = 0; this.sent = 0; this.filming = false; this.t = 0; this.n = 0; this.pose = (P) => reach(0.9, 0.012 * Math.sin(this.t * 44))(P);
    const ui = document.getElementById('ui'); this.mark = el('div', 'orbmark'); this.mark.append(el('i'), this.far = el('b')); this.box = el('div', 'orbclaim'); this.word = el('p'); const bar = el('span'); bar.append(this.fill = el('i')); this.box.append(this.word, bar); this.mark.hidden = this.box.hidden = true; ui.append(this.mark, this.box);
  }
  // put one up now, for practice on your own
  summon(spot = Math.floor(Math.random() * SPOTS.length)) { if (this.ev) return false; this.start({ id: -1 - this.n++, at: this.g.now(), spot, own: true }); return true; }
  start(d) { const [x, z] = SPOTS[d.spot], L = V(x, 0, z), w = d.spot * 1.7 + 0.6; this.ev = { ...d, L, side: d.spot % 2 ? 1 : -1, m: { t: 0 }, done: {}, S: V(x + Math.sin(w) * 170, HIGH, z + Math.cos(w) * 170), f: V(-Math.sin(w), 0, -Math.cos(w)), landed: false }; this.p = 0; }
  get up() { return !!this.ev && this.ev.landed && !this.ev.taken; }
  // where it hangs once it's down
  at() { const L = this.ev.L; return V(L.x, this.g.map.baseY(L.x, L.z) + 4.4, L.z); }
  // somebody has it. Everyone else's game hears about it from their riftborn move (or their info, if you just joined)
  taken(id) { this.gone.add(id); if (this.ev && this.ev.id === id) { this.ev.taken = true; this.p = 0; this.letGo(); } }
  // is this player's riftborn real? Only if there's an orb on the floor right here, next to them
  ok(p) { const e = this.ev; return !!e && e.landed && Math.hypot(p[0] - e.L.x, p[2] - e.L.z) < 30 && (!e.taken || this.g.now() - e.tookAt < 4000); }
  end() { const c = this.g.ctx; if (this.ev && this.ev.m.o3) c.rfx.drop(this.ev.m.o3, 0.4); if (this.filming) this.cutBack(); this.ev = null; this.p = 0; this.letGo(); }
  cutBack() { const c = this.g.ctx; this.filming = false; this.shot = null; c.cine(null); c.hud(true); c.grade(17, 0, 60, { snap: true }); }

  // every frame, with real seconds
  update(real) {
    const g = this.g, now = g.now(), live = g.live(); this.t += real;
    if (!this.ev) { if (live && tk(this, 'due', 0.5)) { const d = due(now), age = d ? (now - d.at) / 1000 : -1; if (d && age >= 0 && age < ORB.film + ORB.stay - 5 && !this.gone.has(d.id)) this.start(d); } if (!this.ev) { this.hud(); return; } }
    const e = this.ev; if (!e.own && !live) { this.end(); this.hud(); return; }
    const t = e.m.t = (now - e.at) / 1000, once = (k) => { if (e.done[k]) return false; e.done[k] = true; return true; };
    if (e.taken) { if (e.m.o3) { g.ctx.rfx.drop(e.m.o3, 0.05); e.m.o3 = null; } if (this.filming) this.cutBack(); if (t > ORB.film + ORB.stay || now - (e.tookAt || (e.tookAt = now)) > 20000) this.end(); this.hud(); return; }
    if (t < ORB.film) this.fall(e, t, once); else if (this.filming) this.cutBack();
    if (t >= ORB.land) { if (!e.landed) { e.landed = true; if (t < ORB.film) this.crash(e); } this.lie(e, t, real, once); }
    if (t > ORB.film + ORB.stay) { this.g.ctx.rfx.nova(this.at(), 16, 0.8); this.g.ctx.rfx.shatter(this.at(), 14, 0.5); g.toast('The rift orb is gone', 'Nobody took it in time'); this.gone.add(e.id); this.end(); }
    this.hud();
  }

  // ---------- out of the sky ----------
  fall(e, t, once) {
    const g = this.g, ctx = g.ctx, { rfx, awk, brt, mfx } = ctx, m = e.m, me = g.me, low = awk.low, sd = e.side, T1 = 2.5, T2 = 3.3, T3 = ORB.land;
    const S = e.S, land = V(e.L.x, g.map.baseY(e.L.x, e.L.z) + 3, e.L.z), dir = land.clone().sub(S).normalize(), cam = g.free(); if (cam && !this.filming && t < T3 + 0.6) { this.filming = true; ctx.hud(false); } else if (!cam && this.filming) this.cutBack();
    const shot = (...q) => { if (this.filming) film(ctx, m, ...q); }, flick = (...q) => { if (this.filming) frames(ctx, m, ...q, 0, 0.09); };
    ctx.sky(0.9 * seg(t, 0.1, 1.8) * (1 - seg(t, T3 + 0.8, ORB.film)), seg(t, 0.4, T1)); if (this.filming) ctx.dim(t < T3 ? 0.6 : 0.2);
    if (t < T3 && !m.o3) m.o3 = rfx.orb(S, 2, TRI, true);
    if (t < T1) {                             // it opens, far up, from wherever you were standing
      const u = seg(t, 0, T1); if (once('open')) { ctx.say('charge', 1, 0.35); ctx.say('rise', 0.9, 0.5); } if (t > 0.5 && once('hum')) ctx.say('roar', 0.5, 0.5);
      m.o3.p.copy(S); m.o3.r = lerp(1, 46, ease(u)) + 0.5 * Math.sin(t * 14); rfx.disc(2, S, m.o3.r * 2.1, TRI, 0.5, 0.3, u); pullFx(ctx, m, S, 90, TRI, low ? 0.05 : 0.02); ctx.shake(0.05 + 0.2 * u);
      if (tk(m, 'ring', 0.5)) { mfx.spin.wave(S, V(0.3, 1, 0.2 * sd), 20, 120, 0.9, COLS[m._ring % 3], { thick: 0.12 }); ctx.say('land', 0.5, 0.4); }
      const d = V(S.x - me.pos.x, 0, S.z - me.pos.z).normalize(), k = ease(c01(t / 0.9)); shot('look', V(me.pos.x - d.x * 13, me.pos.y + 4.6, me.pos.z - d.z * 13), V(me.pos.x, me.pos.y + 4, me.pos.z).lerp(S, k), lerp(66, 34, ease(u)), 0, 0); return;
    }
    if (t < T2) {                             // it cracks
      const u = seg(t, T1, T2); m.o3.p.copy(S); m.o3.r = lerp(46, 30, ease(u)) + 0.9 * Math.sin(t * 46); if (once('crack')) { ctx.say('slam', 1, 0.5); ctx.say('heavy', 1, 0.4); ctx.shake(1.6); rfx.shatter(S, 130, 0.8); rfx.nova(S, 95, 0.9); awk.star(S, 100, 0.5, WHITE); rfx.shards(S, 40, 70, 3, COLS); }
      rfx.disc(2, S, m.o3.r * 2.1, TRI, 0.5, 0.3); flick('a', T1, S, [1, 2, 3]); ctx.shake(0.5); shot('crack', S.clone().addScaledVector(e.f, 100).add(V(40 * sd * e.f.z, -46, -40 * sd * e.f.x)), S, 58, 0, 0.09 * sd); return;
    }
    if (t < T3) {                             // and it comes down
      const u = seg(t, T2, T3), p = S.clone().lerp(land, u ** 1.7), r = lerp(30, 9, u); m.o3.p.copy(p); m.o3.r = r; if (once('drop')) { ctx.say('dash', 1, 0.35); ctx.shake(1.2); }
      const back = p.clone().addScaledVector(dir, -Math.min(150, p.distanceTo(S))); brt.comet(p, dir, r * 1.12, 2.4, 1, TP); rfx.helix(0, back, p, r * 1.15); rfx.helix(1, back, p, r * 0.7); rfx.lance(0, back, p, r * 0.3, PURP, 0.8); ctx.shake(0.4 + u); if (tk(m, 'wh', 0.4)) ctx.say('dash', 0.8, 0.5 + u * 0.5);
      if (tk(m, 'sk', low ? 0.05 : 0.02)) { const q = V(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(r * 1.8); awk.streak(p.clone().add(q).addScaledVector(dir, -r * 2), dir, r * 3, 0.9, 0.25, COLS[m._sk % 3]); } if (tk(m, 'ha', low ? 0.16 : 0.08)) mfx.spin.wave(p, dir, r, r * 2.4, 0.45, COLS[m._ha % 3], { thick: 0.16 });
      if (tk(m, 'bt', low ? 0.3 : 0.14)) { const w = rnd(0, TAU), q = rnd(10, 60); brt.bolt(V(land.x + Math.cos(w) * q, 0, land.z + Math.sin(w) * q), 70, 10, 0.26, [TB, TR, TP][m._bt % 3]); }
      flick('b', T3 - 0.42, p, [4]);
      if (u < 0.5) shot('chase', p.clone().addScaledVector(dir, -r * 2.6).add(V(r * 1.1 * sd * e.f.z, r * 1.5, -r * 1.1 * sd * e.f.x)), p.clone().addScaledVector(dir, 40), 76, 0, 0.12 * sd);
      else shot('under', V(land.x + e.f.x * 46 + e.f.z * 20 * sd, land.y - 0.5, land.z + e.f.z * 46 - e.f.x * 20 * sd), p, 74, 0, -0.07 * sd); return;
    }
    flick('c', T3, land, [1, 0, 4]); const u = seg(t, T3, ORB.film); if (u > 0.97 && this.filming) { this.cutBack(); return; } if (u < 0.6 && tk(m, 'af', 0.3)) mfx.shock(land, 70 + 20 * u, 1, COLS[m._af % 3]);
    shot('bang', V(land.x + e.f.x * 62 + e.f.z * 46 * sd, land.y + lerp(16, 24, u), land.z + e.f.z * 62 - e.f.x * 46 * sd), V(land.x, land.y + lerp(14, 4, ease(u)), land.z), lerp(70, 60, u), 0, 0.03 * sd);
  }
  crash(e) {
    const { ctx, map } = this.g, L = e.L, G = V(L.x, map.baseY(L.x, L.z), L.z), far = this.filming ? 1 : 0.4; ctx.flash(0.6 * far); ctx.shake(3 * far); boom(ctx, V(L.x, G.y + 4, L.z), 2, 14); map.slam(V(L.x, 0, L.z), 13, 1.6, false); ctx.mfx.blast(G, 44, PURP); ctx.brt.bolt(G, 120, 22, 0.4, TP);
  }

  // ---------- lying there, until somebody has it ----------
  lie(e, t, real, once) {
    const g = this.g, ctx = g.ctx, { rfx, awk, brt, mfx } = ctx, me = g.me, m = e.m, p = this.at(), low = awk.low;
    if (!m.o3 || !m.o3.on || !m.o3.live) m.o3 = rfx.orb(p, 2.4, TRI, true); p.y += 0.35 * Math.sin(t * 1.8); m.o3.p.copy(p); m.o3.r = 2.4 + 0.12 * Math.sin(t * 5);
    rfx.light(V(p.x, p.y - 4, p.z), 3.4, 260, 0.8); rfx.disc(2, p, 5.4, TRI, 0.32, 0.16, 0.9); if (tk(m, 'scar', 5)) rfx.scar(V(p.x, 0, p.z), 17, 6); if (tk(m, 'pl', low ? 0.3 : 0.12)) pullFx(ctx, { t, _pf: m._pl }, p, 9, TRI, 0.0001); if (tk(m, 'bt', 1.4)) { const w = rnd(0, TAU); brt.bolt(V(p.x + Math.cos(w) * 8, 0, p.z + Math.sin(w) * 8), 16, 3.4, 0.22, [TB, TR, TP][m._bt % 3]); }
    if (t > ORB.film && once('tell')) g.toast('A rift orb fell', 'Hold E next to it for 10 seconds to become Riftbound');
    // you: hold E, stay close, don't get hit
    const near = Math.hypot(me.pos.x - p.x, me.pos.z - p.z) < ORB.reach && Math.abs(me.pos.y - p.y) < 12, can = near && !(me.ko > 0) && !(me.down > 0) && !(me.stun > 0) && !(me.hurtT > 0) && !me.locked && !me.move && !this.filming && t > ORB.film; this.near = near && !this.filming;
    if (can && g.holdE()) { this.p += real; this.holding = true; } else { this.holding = false; if (me.hurtT > 0 || me.down > 0 || me.ko > 0 || me.locked) { if (this.p > 0.6) { ctx.say('land', 0.7, 1.4); rfx.shatter(p, 8, 0.3, RED); } this.p = 0; } else this.p = Math.max(0, this.p - real * 2); }
    this.hold(me, this.holding); if (this.holding) me.yaw = Math.atan2(p.x - me.pos.x, p.z - me.pos.z);
    this.lead = null; let best = 0; for (const r of g.others()) { const q = r.claim || 0; this.hold(r, q > 1 && !r.locked && !r.move && !(r.down > 0)); if (q > 0 && !r.move && Math.hypot(r.pos.x - p.x, r.pos.z - p.z) < ORB.reach + 6) { if (q > best) { best = q; this.lead = r; } this.tie(r, p, q / 100, r === this.lead ? 4 : 3, m); } }
    if (this.holding) { this.tie(me, p, this.p / ORB.hold, 3, m); ctx.shake(0.04 + 0.14 * this.p / ORB.hold); if (tk(m, 'tone', 1)) ctx.say('charge', 0.45, 0.7 + this.p * 0.08); }
    if (this.p >= ORB.hold) { this.p = 0; this.holding = false; this.letGo(); e.tookAt = g.now(); const q = this.at(); this.taken(e.id); rfx.drop(m.o3, 0.05); m.o3 = null; mfx.shock(q, 40, 0.6, LILAC); g.begin([q.x, q.y, q.z], e.id); }
  }
  hold(r, on) { if (on) { if (!r.override) r.override = this.pose; } else if (r.override === this.pose) r.override = null; }
  letGo() { this.holding = false; this.hold(this.g.me, false); for (const r of this.g.others()) this.hold(r, false); }
  // the line between somebody and the orb, thicker the further along they are
  tie(r, p, k, i, m) {
    const { rfx, awk } = this.g.ctx, h = V(); r.f.hand.R.getWorldPosition(h); rfx.lance(i, p, h, 0.12 + 0.4 * k, COLS[Math.floor(this.t * 6) % 3], 0.9); const d = h.clone().sub(p), L = d.length() || 1; if (tk(m, 'ti' + i, 0.07)) awk.streak(p.clone().lerp(h, Math.random()), d.divideScalar(L), 1.6 + 2 * k, 0.16 + 0.2 * k, 0.16, COLS[m['_ti' + i] % 3]);
  }

  hud() {
    const g = this.g, show = this.up && !this.filming && !document.body.classList.contains('shot') && !document.body.classList.contains('lobby'); let mark = show, box = false;
    if (show) {
      const p = this.at(), d = Math.hypot(g.me.pos.x - p.x, g.me.pos.z - p.z), [x, y, on] = g.screen(V(p.x, p.y + 4.4, p.z)), W = innerWidth, H = innerHeight; let X = on ? x : W - x, Y = on ? y : H * 0.2; X = Math.min(W - 60, Math.max(60, X)); Y = Math.min(H - 190, Math.max(96, Y));
      mark = d > 13; this.mark.style.transform = `translate(${X.toFixed(0)}px,${Y.toFixed(0)}px) translate(-50%,-100%)`; const w = Math.round(d / 3) + ' m'; if (this.far.textContent !== w) this.far.textContent = w;
      const mine = this.p > 0 || this.near, k = mine && !(this.lead && this.p <= 0) ? this.p / ORB.hold : this.lead ? this.lead.claim / 100 : 0; box = mine || !!this.lead;
      if (box) { const left = Math.max(0, Math.ceil(ORB.hold - this.p)), say = this.p > 0 ? (this.holding ? 'Taking the orb, ' + left + 's' : 'Hold E, do not let go') : this.lead ? g.name(this.lead) + ' is taking the orb' : 'Hold E to take the orb'; if (this.word.textContent !== say) this.word.textContent = say; this.fill.style.transform = 'scaleX(' + c01(k).toFixed(3) + ')'; this.box.classList.toggle('them', this.p <= 0 && !!this.lead); }
    }
    if (this.mark.hidden === mark) this.mark.hidden = !mark; if (this.box.hidden === box) this.box.hidden = !box;
  }
}
