// Other players. Each one is a normal fighter here that gets driven by what their game says.
// Who decides what:
//   - you always decide your own position and health
//   - whoever swings decides if a punch landed, then the one who got hit takes it (unless they were down, safe or blocking)
//   - moves play out in full on everyone's screen, and the fighter in them can say "you missed" if they were busy
import { startMove, stepMove, held, AWAKEN, FIN_DMG } from './moves.mjs?v=161';
import { startSlam, stepSlam } from './slamdown.mjs?v=12';
import { finish } from './move-util.mjs?v=3';
import { joinServer, MAX } from './net.mjs?v=5';
import { POSES } from './emotes.mjs?v=5';
import { byId } from './items.mjs?v=6';
import { Wear } from './wear.mjs?v=10';
import { setFighter } from './dragon-slayer.mjs?v=65';

const F = { ground: 1, block: 2, dash: 4, rush: 8, stance: 16, ko: 32, awake: 64, slam: 128, stick: 256, slide: 512 };
const r2 = (v) => Math.round(v * 100) / 100, num = (v, lo, hi) => Math.min(hi, Math.max(lo, +v || 0));
const KINDS = new Set(['blast', 'pillar', 'jet', 'cannon', 'ignite', 'arm', 'sun', 'flare', 'meteor', 'jabs', 'plain', 'shove', 'hook', 'focus', 'split', 'flip', 'storm', 'skyfall', 'flurry', 'ghost', 'sling', 'drop', 'wall', 'claws', 'maw', 'breath', 'extract', 'awaken', 'slam', 'fin', 'skull', 'grave', 'heel', 'lash', 'mark', 'palm', 'barrage', 'eater', 'turn', 'galaxy', 'reap', 'planet', 'hole', 'bang', 'const', 'undertow', 'rebound', 'blink', 'erase', 'well', 'recoil', 'riftstorm', 'voidline', 'unbind', 'riftborn', 'riptide', 'cascade', 'bubble', 'deeprise', 'floodgate', 'twinfists', 'tidalwave', 'maelstrom', 'abyss', 'faultline', 'vineslam', 'boulder', 'rockjaws', 'overgrow', 'castoff', 'reelspin', 'anchordrop', 'bigcatch', 'deephaul', 'chainstorm', 'anchorfall', 'whirlpool', 'lasthaul', 'rootstorm', 'grovefist', 'thornwood', 'mountain']);
// how far away somebody can be when a move takes hold of them (24 for the rest). FREE = it never takes hold of one person
const REACH = { ghost: 60, claws: 60, extract: 60, breath: 44, lash: 26, grave: 40, mark: 30, eater: 32, reap: 30, planet: 64, hole: 32, bang: 26, const: 28, faultline: 40, vineslam: 36, boulder: 44, rockjaws: 40, rootstorm: 66, grovefist: 86, thornwood: 76, mountain: 166, castoff: 40, reelspin: 20, anchordrop: 46, bigcatch: 36, chainstorm: 66, anchorfall: 90, whirlpool: 40, lasthaul: 80 };

const landWay = (f) => f & F.stick ? 1 : f & F.slide ? 2 : 0;          // how they're landing: fall.mjs

// g = what the game lends us: me, map, dummies, makeFighter(), body(d, dt), ctx, damage, cues ...
export class Online {
  constructor(g) { this.g = g; this.all = new Map(); this.spare = []; this.net = null; this.text = 'Connecting'; this.mode = 'bots'; this.mn = 0; this.atk = 0; this.lastAtk = null; this.lastMove = null; this.bots = [...g.dummies]; this.v = g.vec(); }
  get on() { return this.mode === 'net' && !!this.net; }
  get count() { return this.net ? this.all.size + 1 : 0; }

  async start() {
    if (this.busy || this.net) return; this.busy = true; clearTimeout(this.again);
    try {
      this.net = await joinServer({ info: () => this.g.info(), on: {
        join: (id, p) => this.join(id, p), info: (id, p) => this.info(id, p), leave: (id) => this.leave(id), state: (id, a) => this.state(id, a), event: (id, e) => { const r = this.all.get(id); if (r) this.event(r, e); },
        status: (ok) => { if (!ok && this.text === 'Server 1') this.g.toast('Connection lost', 'Reconnecting by itself. Other players stop moving until it is back'); else if (ok && this.text === 'Reconnecting') this.g.toast('Back online'); this.text = ok ? 'Server 1' : 'Reconnecting'; this.g.people(); } } });
      this.text = 'Server 1'; this.g.toast('Joined Server 1', this.all.size ? this.all.size + (this.all.size === 1 ? ' other player here' : ' other players here') : 'Nobody else is on yet. Warm up on the dummies');
    } catch (e) {
      this.text = e.code === 'signin' ? 'Offline' : e.code === 'full' ? 'Server full' : 'Offline';
      if (e.code === 'signin') this.g.toast('Playing offline', 'Sign in to Nova to fight real players');
      else { if (!this.told) { this.told = true; this.g.toast(e.code === 'full' ? 'Server 1 is full' : 'Could not reach the server', 'Trying again by itself'); } this.again = setTimeout(() => this.start(), 8000); }
    }
    this.busy = false; this.g.people();
  }
  stop() { clearTimeout(this.again); const n = this.net; this.net = null; if (n) n.close(); for (const id of [...this.all.keys()]) this.leave(id); }

  // ---------- coming and going ----------
  join(id, p) {
    if (this.all.has(id) || this.all.size >= MAX + 3) return;
    const r = this.spare.pop() || this.g.makeFighter(); r.id = id; r.buf = []; r.clk = null; r.seen = 0; r.off = this.g.vec(); r.move = null; r.lastMoveEvent = 0; r.locked = false; r.override = null; r.sim = 0; r.hp = 100; r.hpT = 0; r.ko = r.down = r.lie = r.tumble = r.spinX = r.spinZ = r.awT = r.guard = r.strT = r.hurtT = r.dashT = 0;
    r.attack = null; r.emoteId = null; r.aseq = null; r.ready = false; r.lockT = 0; r.pass = undefined; this.g.vouch(r); if (!r.wear) r.wear = new Wear(r.f); if (!r.ctx) r.ctx = this.g.ctxFor(r); r.f.root.visible = false;
    this.all.set(id, r); this.info(id, p, true);
    if (this.net) this.g.toast(r.name + ' joined'); this.g.people();
  }
  info(id, p) {
    const r = this.all.get(id); if (!r) return; r.name = p.name; r.kos = num(p.k, 0, 99999); r.total = num(p.n, 0, 1e7); r.title = byId[p.t] && byId[p.t].kind === 'Title' && !byId[p.t].own ? byId[p.t].name : ''; if (p.w !== r.pass) { r.pass = p.w; this.g.vouch(r, p.w); }      // p.w = signed proof that they're Nova's owner
    const gear = {}; for (const s in p.g || {}) if (byId[p.g[s]]) gear[s] = p.g[s]; try { r.wear.set(gear); } catch { /* unknown item: skip it */ }
    const who = ['garoku', 'gale', 'ember', 'rift', 'water', 'stone', 'rusty'].includes(p.c) ? p.c : 'dragon'; if (!(r.move && r.f.who !== who)) setFighter(r.f, who, p.a); r.auraId = p.a; if (Number.isInteger(p.o) && p.o > 0 && this.g.orbGot) this.g.orbGot(p.o); r.tag.firstChild.textContent = r.name; if (this.g.shadeInfo) this.g.shadeInfo(r, p.h); this.g.people();
  }
  leave(id) {
    const r = this.all.get(id); if (!r) return; this.all.delete(id); if (r.move) this.cancel(r); for (const x of [this.g.me, ...this.all.values()]) if (x.move && held(x.move).includes(r)) this.drop(x, r);
    r.f.rag.stop(); r.f.root.visible = false; r.tag.style.display = 'none'; r.awT = 0; this.g.flames(r, false); r.scars.clear(); const i = this.g.dummies.indexOf(r); if (i >= 0) this.g.dummies.splice(i, 1);
    this.g.forget(r); if (this.g.shadeGone) this.g.shadeGone(r); this.spare.push(r); this.g.people();
  }
  // practice dummies while you're alone, real players as soon as there are any
  swap() {
    const D = this.g.dummies, me = this.g.me, n = this.net, quiet = (r) => n && !r.move && !r.locked && n.now() - (r.lastT || 0) > 8000;
    for (const r of this.all.values()) if (r.ready && quiet(r) && !held(me.move || {}).includes(r)) { const i = D.indexOf(r); if (i >= 0) { D.splice(i, 1); r.f.root.visible = false; r.tag.style.display = 'none'; this.g.forget(r); } }
    const live = [...this.all.values()].filter((r) => r.ready && !quiet(r)), want = live.length ? 'net' : 'bots';
    if (want !== this.mode) {
      if (me.move || me.locked || this.g.clash()) return; this.mode = want; this.g.forget(null); D.length = 0;
      for (const b of this.bots) { const s = want === 'bots'; b.f.root.visible = s; b.tag.style.display = 'none'; if (s) { D.push(b); } } if (want === 'bots') this.g.resetBots(); this.g.people();
    }
    if (want === 'net') for (const r of live) if (!D.includes(r)) { D.push(r); r.f.root.visible = true; }
  }

  // ---------- what I'm doing ----------
  send() {
    const n = this.net, e = this.g.me; if (!n) return;
    if (e.attack && e.attack !== this.lastAtk) this.atk = (this.atk + 1) % 1000; const hit = e.attack !== this.lastAtk; this.lastAtk = e.attack; if (e.attack) this.ak = e.attack.kind;
    const moveChanged = e.move !== this.lastMove; if (e.move && moveChanged) this.sendMove(e.move); this.lastMove = e.move;
    const f = (e.grounded ? F.ground : 0) | (e.block ? F.block : 0) | (e.dashT > 0 ? F.dash : 0) | (e.rush ? F.rush : 0) | (e.stanceT > 0 ? F.stance : 0) | (e.ko > 0 ? F.ko : 0) | (e.awT > 0 ? F.awake : 0) | (e.move ? F.slam : 0) | [0, F.stick, F.slide][this.g.landing(e)];
    n.state([r2(e.pos.x), r2(e.pos.y), r2(e.pos.z), r2(e.yaw), r2(e.vel.x), r2(e.vel.y), r2(e.vel.z), f, Math.ceil(e.hp), this.atk, this.ak || 0, e.down > 0 ? Math.ceil(e.down * 5) / 5 : 0, e.emote && !e.emote.pre ? e.emote.id : 0, this.g.claim ? this.g.claim() : 0], !!(hit && e.attack) || moveChanged, !!(e.move || e.attack || e.dashT > 0));
  }
  sendMove(m) {
    const T = m.T || m.target, p = m.a0; m.nid = ++this.mn; m.sentAt = Math.round(this.net.now());
    this.net.send({ k: 'mv', m: m.kind, n: m.nid, T: T && T.id || 0, A: m.aim && m.aim.id || 0, p: [r2(p.x), r2(p.y), r2(p.z)], y: r2(m.yaw), c: r2(m.camYaw || 0), s: m.kind === 'fin' ? m.v : m.second ? 1 : m.hit ? 2 : m.low ? 3 : m.guarded ? 5 : m.air && m.kind === 'heel' ? 4 : 0, w: m.aw ? 1 : 0, ...(m.more ? { L: m.more.map((o) => o.id || 0) } : {}) });
  }
  again(m) { if (this.net && this.on && m.nid) this.net.send({ k: 're', n: m.nid }); }
  hit(d, o) { if (this.net && d.id) this.net.send({ k: 'hit', to: d.id, ...o }); }
  koed(by) { if (this.net) { this.net.send({ k: 'ko', by: by && by.id || 0 }); this.net.info(); } }

  // ---------- what they're doing ----------
  state(id, a) {
    const r = this.all.get(id), n = this.net; if (!r || !n) return; const t = a[0]; if (!(t > (r.lastT || 0) - 60000)) return; if (r.buf.length && t <= r.buf[r.buf.length - 1].t) return;
    const d = n.now() - t; r.clk = r.clk === null ? d : d < r.clk ? r.clk + (d - r.clk) * 0.4 : r.clk + (d - r.clk) * 0.04;          // how late their news usually is
    const gap = r.lastT ? Math.min(400, t - r.lastT) : 80; r.gap = (r.gap || 80) + (gap - (r.gap || 80)) * 0.1; r.jit = (r.jit || 20) + (Math.min(250, Math.abs(d - r.clk)) - (r.jit || 20)) * 0.1; r.lastT = t;
    const lim = this.g.map.limit || 4000, s = { t, x: num(a[1], -lim, lim), y: num(a[2], -60, 400), z: num(a[3], -lim, lim), yaw: num(a[4], -99, 99), vx: num(a[5], -200, 200), vy: num(a[6], -200, 200), vz: num(a[7], -200, 200), f: a[8] | 0, hp: num(a[9], 0, 100), as: a[10] | 0, ak: num(a[11], 0, 5) | 0, dn: num(a[12], 0, 4), em: a[13] }; r.claim = num(a[14], 0, 100);      // a[14]: how far along they are with the rift orb
    r.buf.push(s); if (r.buf.length > 24) r.buf.shift(); r.news = s; if (!r.ready) { r.ready = true; r.pos.set(s.x, s.y, s.z); r.yaw = r.vyaw = s.yaw; r.aseq = s.as; }
  }
  event(r, e) {
    const g = this.g, me = g.me, mine = this.net && this.net.id;
    if (e.k === 'hit') { if (e.to === mine && this.on && this.net.now() - e.at < 3000) g.hurtMe(r, e); else if (e.to !== mine) { const v = this.all.get(e.to); if (v && !v.locked) { v.hurtT = v.hurtMax = 0.35; v.f.flash(); g.spark(v); } } return; }
    if (e.k === 'sh') { if (this.on && g.shade && this.net.now() - e.at < 2500) g.shade(r, e, e.T && e.T === mine ? me : this.all.get(e.T) || null); return; }      // what their shadow is doing (shade.mjs)
    if (e.k === 'own') { this.g.owned(r, e.tk); return; }      // an owner command. Does nothing unless Nova's server signed it
    if (e.k === 'ko') {
      const by = e.by === mine ? me : this.all.get(e.by); g.koFx(r, by); if (by === me) g.gotKo(r,e); else if (by) by.kos++; g.people(); return;
    }
    // an emote finisher on somebody who's out
    if (e.k === 'ef') {
      const d = e.to === mine ? me : this.all.get(e.to), p = e.p, it = byId[e.f]; if (!d || d === r || !this.on || !it || it.kind !== 'Finisher' || !Array.isArray(p) || !(d.ko > 0) || d.show || d.locked || d.move || this.net.now() - e.at > 2500 || Math.hypot(r.pos.x - p[0], r.pos.z - p[2]) > 40) return;
      if (d !== me) { d.pos.x = num(p[0], -4000, 4000); d.pos.z = num(p[2], -4000, 4000); } g.show(r, d, e.f, num(e.y, -99, 99)); return;
    }
    if (e.k === 're') { if (r.move && r.move.nid === e.n) r.move.re = true; return; }
    if (e.k === 'no') { const a = e.to === mine ? me : this.all.get(e.to), M = a && a.move; if (!M || M.nid !== e.n) return;
      // Blood Lash ran into a guard that went up just before it got there: it bounces off instead
      if (e.b && M.kind === 'lash' && M.T === r) { this.release(r); M.T = null; M.aim = r; M.guarded = true; if (a === me) g.softCd(M); return; }
      if (this.drop(a, r) && a === me) g.popup(e.b ? 'Blocked' : 'Missed', me); return; }
    if (e.k !== 'mv' || !KINDS.has(e.m) || !this.on || !Array.isArray(e.p) || this.net.now() - e.at > 2500) { if (e.k === 'mv' && mine && (e.T === mine || (Array.isArray(e.L) && e.L.includes(mine)))) this.net.send({ k: 'no', to: r.id, n: e.n }); return; }
    if ((r.lastMoveEvent || 0) >= e.i) return; r.lastMoveEvent = e.i;
    // two people finished holding the rift orb at the same moment: the first one has it, on every screen
    if (e.m === 'riftborn') {
      if (!g.orbHere(e.p)) return; const M = me.move; if (M && M.kind === 'riftborn') { const a = M.sentAt || 0; if (a < e.at || (a === e.at && mine < r.id)) return; this.cancel(me); g.orbLost(r.name); this.net.info(); }
      const X = [...this.all.values()].find((x) => x !== r && x.move && x.move.kind === 'riftborn'); if (X) { if (X.move.sentAt < e.at || (X.move.sentAt === e.at && X.id < r.id)) return; this.cancel(X); } g.orbTaken();
    }
    if (e.m === 'fin' && e.s === 11) { this.feast(r, e); return; }
    const fin = e.m === 'fin'; let T = e.T === mine && mine ? me : this.all.get(e.T) || null; if (fin && (!T || !((e.s >= 0 && e.s <= 10) || (e.s >= 20 && e.s <= 32) || (e.s >= 40 && e.s <= 52) || (e.s >= 60 && e.s <= 72) || (e.s >= 80 && e.s <= 92) || (e.s >= 100 && e.s <= 112) || (e.s >= 120 && e.s <= 132) || (e.s >= 140 && e.s <= 152)))) return;
    // Monster Garoku: out of his slam down straight into Grave Toss, with the same person
    const chain = T && r.move && r.move.kind === 'slam' && r.move.target === T && ((e.m === 'grave' && e.s === 2) || (fin && e.s === 28));
    let blocked = false;
    if (T === me) {
      const low = (e.m === 'drop' || e.m === 'skull' || e.m === 'lash') && !e.w && e.s === 3, onFloor = (fin && (e.s === 27 || e.s === 28)) || (e.m === 'grave' && e.s === 2), inIt = chain || (fin && e.s === 10 && r.move && r.move.low && held(r.move).includes(me)),      // low = picked up off the ground. inIt = that pick-up turning into its finisher
        justUp = (low || (e.m === 'grave' && e.s === 2)) && me.guard > 0.45 && me.guard <= 0.8, floorOk = low || onFloor || (!fin && e.s === 1) || (e.m === 'lash' && !e.w), far = Math.hypot(me.pos.x - e.p[0], me.pos.z - e.p[2]) > (fin && (e.s >= 87 && e.s <= 90) || (e.s >= 107 && e.s <= 110) || (e.s >= 127 && e.s <= 130) || (e.s >= 147 && e.s <= 150) ? 74 : fin && e.s === 30 ? 44 : REACH[e.m] || 24);
      // both grabbed each other at the same moment: the same one wins on both screens
      const clashOfMoves = me.move && (me.move.T || me.move.target) === r && me.move.t < 0.6 && mine > r.id; if (clashOfMoves) { const n = me.move.nid; this.cancel(me); this.net.send({ k: 'no', to: mine, n }); }
      if (me.ko > 0 || (fin && me.hp > FIN_DMG) || (me.locked && !inIt) || me.move || far || (me.down > 0 ? !floorOk : me.guard > 0 && !justUp && !inIt)) { this.net.send({ k: 'no', to: r.id, n: e.n }); return; }
      // you can block Blood Lash, unless you're nearly out
      if (me.block && ((e.m === 'lash' && !e.w) || (fin && e.s === 30)) && g.guards(me, e.p[0], e.p[2])) { blocked = true; this.net.send({ k: 'no', to: r.id, n: e.n, b: 1 }); if (fin) { g.guarded(me, r); return; } } else g.grabbed();
    } else if (T && (T.move || T.locked) && !chain && !(fin && e.s === 10 && r.move && r.move.low && held(r.move).includes(T))) { if (fin) return; T = null; }
    if (blocked) T = null;
    if (r.move) this.cancel(r); if (chain) T.lie = 1;
    r.attack = null; r.dashT = 0; r.sim = 0; r.tumble = 0; r.emoteId = null; r.override = null; r.off.set(0, 0, 0); r.pos.set(+e.p[0] || 0, +e.p[1] || 0, +e.p[2] || 0); r.yaw = r.vyaw = +e.y || 0; r.vel.set(0, 0, 0); r.lie = r.down = 0; if (T && T !== me) T.sim = 0;
    const others = this.around(r); r.move = e.m === 'slam' ? startSlam(r, T, others, g.map.groundY) : startMove(e.m, r, T, !!e.w, +e.c || 0, fin ? { v: e.s | 0 } : e.s === 1 ? { second: true } : e.s === 2 ? { hit: true } : (e.m === 'drop' || e.m === 'skull' || e.m === 'lash') && e.s === 3 ? { low: true } : e.m === 'heel' && e.s === 4 ? { air: true } : e.m === 'lash' && (blocked || e.s === 5) ? { guarded: true } : undefined); r.move.aim = blocked || e.A === mine ? me : this.all.get(e.A) || null; r.move.nid = e.n; r.move.sentAt = e.at; r.cue = {}; r.ctx.begin(r.move);
  }
  // one finisher on several people. Anyone who can't be in it is left out, the rest goes ahead
  feast(r, e) {
    const g = this.g, me = g.me, mine = this.net.id, ids = [...new Set([e.T, ...(Array.isArray(e.L) ? e.L : [])])].slice(0, 4), L = [];
    for (const id of ids) {
      if (id === mine) { if (me.ko > 0 || me.hp > FIN_DMG || me.locked || me.move || me.down > 0 || me.guard > 0 || Math.hypot(me.pos.x - e.p[0], me.pos.z - e.p[2]) > 28) this.net.send({ k: 'no', to: r.id, n: e.n }); else { g.grabbed(); L.push(me); } }
      else { const T = this.all.get(id); if (T && T !== r && !T.move && !T.locked) { T.sim = 0; L.push(T); } }
    }
    if (!L.length) return; if (r.move) this.cancel(r);
    r.attack = null; r.dashT = 0; r.sim = 0; r.tumble = 0; r.emoteId = null; r.override = null; r.off.set(0, 0, 0); r.pos.set(+e.p[0] || 0, +e.p[1] || 0, +e.p[2] || 0); r.yaw = r.vyaw = +e.y || 0; r.vel.set(0, 0, 0); r.lie = r.down = 0;
    r.move = startMove('fin', r, L[0], !!e.w, +e.c || 0, { v: 11, more: L.slice(1) }); r.move.yaw = r.yaw = r.vyaw = +e.y || 0; r.move.f.set(Math.sin(r.yaw), 0, Math.cos(r.yaw)); r.move.aim = e.A === mine ? me : this.all.get(e.A) || null; r.move.nid = e.n; r.cue = {}; r.ctx.begin(r.move);
  }
  // r isn't in a's move after all. If it still has somebody else it carries on without them. True = the whole move is off
  drop(a, r) {
    const m = a.move, L = held(m); if (m.more && r !== a) { if (!L.includes(r)) return false; const rest = L.filter((x) => x !== r); if (rest.length) { this.release(r); m.T = rest.shift(); m.more = rest; return false; } }
    this.cancel(a); return true;
  }
  release(T) { if (!T.locked) return; T.locked = false; T.override = null; T.spinX = T.spinZ = 0; T.lie = 0; T.vel.set(0, 0, 0); T.f.root.visible = true; if (T.off) this.ease(T); else T.pos.y = this.g.map.groundY(T.pos.x, T.pos.z); }
  // everyone a fighter's move could catch
  around(r) { const me = this.g.me, o = []; for (const d of this.g.dummies) if (d !== r && !d.move) o.push(d); if (r !== me && !me.move && !(me.ko > 0) && !me.emoteSafe) o.push(me); return o; }
  // a move that didn't count after all: let go of everybody
  cancel(a) {
    const m = a.move; if (!m) return; for (const T of held(m)) this.release(T);
    finish(a, m); a.move = null; a.cancelled = true; a.pos.y = this.g.map.groundY(a.pos.x, a.pos.z); a.vel.set(0, 0, 0); this.g.endShot(a, m); a.cancelled = false; if (a.off) this.ease(a);
  }

  // where they were a moment ago, smoothed between updates (and guessed a little ahead if news is late)
  sample(r) {
    const b = r.buf, t = this.net.now() - r.clk - Math.min(200, r.gap * 1.05 + r.jit * 1.3 + 6), o = this.out || (this.out = {}); let i = b.length - 1; while (i > 0 && b[i].t > t) i--;
    const p = b[i], q = b[i + 1]; o.s = p;
    if (!q || t < p.t) { const k = Math.max(0, Math.min(0.16, (t - p.t) / 1000)); o.x = p.x + p.vx * k; o.y = p.y; o.z = p.z + p.vz * k; o.yaw = p.yaw; o.vx = p.vx; o.vz = p.vz; return o; }
    const h = (q.t - p.t) / 1000, u = (t - p.t) / 1000 / h;
    if (Math.hypot(q.x - p.x, q.z - p.z) > 130 * h + 6) { o.x = q.x; o.y = q.y; o.z = q.z; o.yaw = q.yaw; o.vx = o.vz = 0; return o; }        // they respawned: don't slide there
    const u2 = u * u, u3 = u2 * u, A = 2 * u3 - 3 * u2 + 1, B = (u3 - 2 * u2 + u) * h, C = 3 * u2 - 2 * u3, D = (u3 - u2) * h;
    o.x = A * p.x + B * p.vx + C * q.x + D * q.vx; o.z = A * p.z + B * p.vz + C * q.z + D * q.vz; o.y = p.y + (q.y - p.y) * u; o.yaw = p.yaw + Math.atan2(Math.sin(q.yaw - p.yaw), Math.cos(q.yaw - p.yaw)) * u; o.vx = p.vx + (q.vx - p.vx) * u; o.vz = p.vz + (q.vz - p.vz) * u; return o;
  }
  // step ahead along the way they're already going, so you see them closer to where they really are right now
  lead(r, o, dt) { const k = 1 - Math.exp(-dt * 16), L = r.ko || r.down > 0 || r.lie > 0.1 ? 0 : 0.13; r.lx = (r.lx || 0) + (o.vx * L - (r.lx || 0)) * k; r.lz = (r.lz || 0) + (o.vz * L - (r.lz || 0)) * k; const q = this.v.set(o.x + r.lx, o.y, o.z + r.lz); this.g.map.collide(q); o.x = q.x; o.z = q.z; }
  ease(r) { if (!r.buf.length || !this.net) return; r.lx = r.lz = 0; const o = this.sample(r); r.off.set(r.pos.x - o.x, 0, r.pos.z - o.z); if (r.off.length() > 45) r.off.set(0, 0, 0); r.wasHeld = false; r.downHold = 0.7; }

  step(r, dt) {
    const g = this.g; if (!this.net || !r.news) return; const n = r.news;
    r.hurtT -= dt; r.strT -= dt; r.hpT -= dt; r.downHold = (r.downHold || 0) - dt; if (r.down > 0) r.guard = r.grounded && !r.ko && (r.brace ? !!r.brace.land : r.lie > 0.5) ? 0 : 0.8; else r.guard -= dt;
    if (r.hpT <= 0 && !r.locked) r.hp = n.hp;
    const aw = !!(n.f & F.awake); if (aw !== r.awT > 0 && !r.move) { r.awT = aw ? 1 : 0; g.flames(r, aw); }
    if (r.move) { const m = r.move; if (m.kind === 'ghost' || m.kind === 'sling' || ((m.kind === 'claws' || m.kind === 'breath') && !m.T) || (m.kind === 'grave' && !m.hit) || m.kind === 'tidalwave' || m.kind === 'abyss') { const o = this.sample(r); this.lead(r, o, dt); m.at = { x: o.x, z: o.z, yaw: o.yaw }; } g.cues(r, m); if ((m.kind === 'slam' ? stepSlam : stepMove)(m, r, dt, r.ctx)) { r.move = null; r.vel.set(0, 0, 0); g.endShot(r, m); this.ease(r); } r.grounded = r.pos.y <= g.map.groundY(r.pos.x, r.pos.z) + 0.01; return; }
    if (r.locked) { r.wasHeld = true; if ((r.lockT += dt) > 26) { r.locked = false; r.override = null; } return; } r.lockT = 0;
    if (r.tumble && !(r.sim > 0)) { r.sim = 2.6; r.simT = 0; r.wasHeld = false; }          // thrown by someone here: fly right away, their game catches up
    if (r.sim > 0) {
      r.sim -= dt; r.simT += dt; g.body(r, dt); const agree = n.dn > 0 || n.f & F.ko, way = landWay(n.f);
      if (agree && r.brace !== undefined && way !== (r.brace ? r.brace.kind : 0) && !(r.brace && r.brace.land) && r.tumble === 1) g.fall(r, way);          // they land the way their own game says
      if ((r.simT > 0.7 && !agree && !(r.brace && r.brace.land)) || r.sim <= 0 || (!r.tumble && !r.brace && r.simT > 0.5 && Math.hypot(r.vel.x, r.vel.z) < 2)) { r.sim = 0; r.tumble = 0; r.spinX = 0; r.brace = undefined; this.ease(r); if (!agree) r.down = 0; } return;
    }
    if (r.wasHeld) this.ease(r);
    const o = this.sample(r), s = o.s; this.lead(r, o, dt); r.off.multiplyScalar(Math.exp(-dt * 7)); r.pos.x = o.x + r.off.x; r.pos.z = o.z + r.off.z; r.vel.x = o.vx; r.vel.z = o.vz; r.vel.y = s.vy; r.grounded = !!(s.f & F.ground);
    const gy = g.map.groundY(r.pos.x, r.pos.z); r.pos.y = r.grounded ? gy : Math.max(gy, o.y); r.yaw = o.yaw; r.block = !!(s.f & F.block); r.stanceT = s.f & F.stance ? 1 : 0;
    const ko = !!(s.f & F.ko); if (ko && !r.ko) r.ko = 1; else if (!ko && r.ko) { r.ko = 0; r.f.rag.stop(); r.scars.clear(); r.lie = r.down = 0; r.off.set(0, 0, 0); r.buf.splice(0, r.buf.length - 1); }
    if (r.downHold <= 0) r.down = s.dn; else r.down -= dt; if (r.ko) r.down = Math.max(r.down, 0.5);
    const way = r.ko ? 0 : landWay(s.f); if (way && r.down > 0 && !r.brace) g.fall(r, way); else if (r.brace && !way && (r.ko || !r.brace.land)) { r.brace = undefined; r.spinX = 0; }
    if (r.brace) { r.down = Math.max(r.down, 0.1); g.falling(r, dt); }
    const lie = (r.ko || r.down > 0) && r.grounded ? 1 : 0; if (!r.brace) r.lie += (lie - r.lie) * (1 - Math.exp(-dt * (lie ? 12 : 8)));
    if (s.f & F.dash) { if (!(r.dashT > 0)) { r.rush = !!(s.f & F.rush); r.dashT = r.rush ? 0.46 : 0.26; g.dust(r); } r.dashT = Math.max(0.02, r.dashT - dt); if (g.dashing) g.dashing(r, dt); } else r.dashT = 0;
    if (s.as !== r.aseq) { r.aseq = s.as; if (!r.lie) g.swing(r, s.ak); }
    if (r.attack) g.attack(r, dt);
    if (s.em !== (r.emoteId || 0)) { r.emoteId = s.em || null; const p = r.emoteId && POSES[s.em]; let t = 0; const d0 = this; r.emT = 0; r.override = p ? (P) => p.f(P, r.emT) : null; r.emote = p ? { id: s.em } : null; r.f.unspin(); } if (r.emote) r.emT += dt;
  }
}
export { AWAKEN };
