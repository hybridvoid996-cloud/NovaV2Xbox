// Every sound in the game, made from scratch in code: no files to download, nothing borrowed.
// Each one is drawn once, a few milliseconds at a time while the page settles, then just replayed.
const R = 24000, TAU = Math.PI * 2;
const rnd = () => Math.random() * 2 - 1;
const mix = (a, b, t) => a + (b - a) * t;

// seconds, fn(t, u) -> sample
function draw(dur, fn, peak = 0.9) {
  const n = Math.floor(dur * R), d = new Float32Array(n); let m = 0;
  for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(d[i] = fn(i / R, i / n)));
  const edge = Math.min(n, R * 0.012);                                   // fade the very end so nothing clicks
  for (let i = 0; i < n; i++) d[i] *= peak / (m || 1) * Math.min(1, (n - i) / edge);
  return d;
}
// a tone whose pitch slides from f0 to f1; k = how fast it gets there
const slide = (f0, f1, k) => { let p = 0; return (t) => { p += (f1 + (f0 - f1) * Math.exp(-t * k)) / R; return Math.sin(p * TAU); }; };
// noise through a moving filter. band: the airy part, low: the dull part
const hiss = (q) => { let lo = 0, bd = 0; const o = { band: 0, low: 0 }; return (f) => { const g = 2 * Math.sin(Math.PI * Math.min(0.16, f / R)); lo += g * bd; const hi = rnd() - lo - q * bd; bd += g * hi; o.band = bd; o.low = lo; return o; }; };
const sat = (v, k) => Math.tanh(v * k);

const whoosh = (dur, f0, f1, at, body = 0) => { const h = hiss(0.55), s = slide(120, 60, 8); return draw(dur, (t, u) => { const e = u < at ? (u / at) ** 2 : ((1 - u) / (1 - at)) ** 1.7; return h(mix(f0, f1, Math.sin(Math.PI * u))).band * e + s(t) * body * e; }); };
const punch = (top, low, tone, len) => { const b = slide(top, low, 34), h = hiss(0.9); return draw(len, (t) => { const n = h(600 + tone * Math.exp(-t * 60)); return sat(b(t) * Math.exp(-t * 22) * 1.3 + n.low * Math.exp(-t * 42) * 1.5 + n.band * Math.exp(-t * 110) * 0.9, 1.5); }); };
const step = (f) => { const b = slide(f, 60, 40), h = hiss(1); return draw(0.09, (t) => b(t) * Math.exp(-t * 55) * 0.7 + h(900).low * Math.exp(-t * 70)); };

const RECIPES = {
  swing: () => [whoosh(0.17, 500, 2300, 0.45), whoosh(0.16, 600, 2700, 0.4), whoosh(0.19, 450, 2000, 0.5)],
  swingBig: () => [whoosh(0.3, 260, 1700, 0.5, 0.25)],
  rise: () => { const h = hiss(0.45); return [draw(0.34, (t, u) => h(mix(350, 3000, u * u)).band * Math.sin(Math.PI * u ** 0.8))]; },
  hit: () => [punch(210, 62, 3600, 0.2), punch(185, 56, 3000, 0.2), punch(235, 68, 4200, 0.19)],
  heavy: () => { const b = slide(170, 40, 22), c = slide(420, 90, 60), h = hiss(0.8); return [draw(0.5, (t) => { const n = h(500 + 4200 * Math.exp(-t * 32)); return sat(b(t) * Math.exp(-t * 9) * 1.4 + c(t) * Math.exp(-t * 45) * 0.8 + n.low * Math.exp(-t * 16) * 1.3 + n.band * Math.exp(-t * 80), 1.9); })]; },
  // ground breaking: sub drop, rumble, then bits of stone
  slam: () => {
    const b = slide(120, 30, 12), h = hiss(0.9), r = hiss(0.5), ticks = []; for (let i = 0; i < 16; i++) ticks.push([0.07 + Math.random() ** 1.5 * 0.75, 700 + Math.random() * 1900, 0.15 + Math.random() * 0.3]);
    return [draw(1.15, (t) => { const n = h(160 + 3200 * Math.exp(-t * 18)); let v = b(t) * Math.exp(-t * 4.5) * 1.5 + n.low * Math.exp(-t * 5) * 1.8 + n.band * Math.exp(-t * 60); for (const [at, f, a] of ticks) if (t > at && t < at + 0.06) v += r(f).band * Math.exp(-(t - at) * 90) * a * 1.6; return sat(v, 1.7); })];
  },
  dash: () => { const h = hiss(0.5), b = slide(150, 50, 25); return [draw(0.36, (t, u) => h(mix(2600, 420, u ** 0.7)).band * Math.min(1, t * 90) * (1 - u) ** 1.6 + b(t) * Math.exp(-t * 26) * 0.7)]; },
  jump: () => [whoosh(0.15, 380, 1200, 0.35, 0.3)],
  land: () => { const b = slide(120, 48, 30), h = hiss(1); return [draw(0.2, (t) => b(t) * Math.exp(-t * 24) + h(750).low * Math.exp(-t * 30) * 1.2)]; },
  step: () => [step(130), step(110), step(145)],
  // energy building up
  charge: () => { const a = slide(70, 330, 2.2), b = slide(105, 497, 2.2), h = hiss(0.35); return [draw(0.5, (t, u) => ((a(t) + b(t) * 0.5) * (0.75 + 0.25 * Math.sin(t * TAU * 27)) * 0.6 + h(mix(500, 2600, u)).band * 0.5) * Math.sin(Math.PI * u ** 1.6) )]; },
  // water: something going into it, a lot of it moving, a bubble, and one drop
  splash: () => [0, 1].map((i) => { const h = hiss(0.7), r = hiss(0.3), b = slide(150, 50, 18), bl = []; for (let n = 0; n < 14; n++) bl.push([0.05 + Math.random() ** 1.4 * 0.5, 420 + Math.random() * 1300, 0.12 + Math.random() * 0.25]); return draw(0.75, (t, u) => { const n = h(500 + 4200 * Math.exp(-t * 7)); let v = n.band * Math.min(1, t * 60) * Math.exp(-t * (6 + i)) * 1.1 + n.low * Math.exp(-t * 9) + b(t) * Math.exp(-t * 14) * 0.8 + r(2600).band * (1 - u) ** 3 * 0.25 * (0.6 + 0.4 * Math.sin(t * 61)); for (const [at, f, a] of bl) if (t > at && t < at + 0.07) { const q = t - at; v += Math.sin(TAU * (f * q + f * 5 * q * q)) * Math.exp(-q * 55) * a; } return sat(v, 1.5); }); }),
  surge: () => { const h = hiss(0.8), r = hiss(0.4); return [draw(1.5, (t, u) => { const e = Math.sin(Math.PI * u ** 0.6) ** 1.3, w = 0.7 + 0.3 * Math.sin(t * 9 + 3 * Math.sin(t * 4)); return sat((h(mix(260, 900, Math.sin(Math.PI * u))).low * 2.2 + r(mix(700, 2600, Math.sin(Math.PI * u))).band * 0.55 * w) * e, 1.5); })]; },
  bubble: () => [0, 1].map((i) => { let p = 0; return draw(0.22, (t) => { p += (260 + i * 60 + 900 * (1 - Math.exp(-t * 11))) / R; return Math.sin(p * TAU) * Math.min(1, t * 160) * Math.exp(-t * 17); }); }),
  // iron: a heavy chain rattling, rusty links knocking together with a ring to them
  clank: () => [0, 1].map((i) => { const L = []; for (let n = 0; n < 6 + i * 3; n++) L.push([Math.random() ** 1.3 * 0.24, 900 + Math.random() * 2200, 0.4 + Math.random() * 0.6]); const h = hiss(0.5); return draw(0.42, (t) => { let v = h(2600).band * Math.exp(-t * 40) * 0.5; for (const [at, f, a] of L) if (t > at) { const q = t - at; v += (Math.sin(TAU * f * q) * 0.6 + Math.sin(TAU * f * 2.76 * q) * 0.3 + Math.sin(TAU * f * 5.4 * q) * 0.15) * Math.exp(-q * 34) * a; } return sat(v, 1.4); }); }),
  // rock: a sharp split, the ground grinding, and a lot of leaves moving
  crack: () => [0, 1, 2].map((i) => { const b = slide(260 + i * 40, 70, 50), h = hiss(0.7), r = hiss(0.25), tk = []; for (let n = 0; n < 7; n++) tk.push([0.012 + Math.random() ** 1.6 * 0.2, 1400 + Math.random() * 2600]); return draw(0.36, (t) => { const n = h(900 + 5200 * Math.exp(-t * 80)); let v = n.band * Math.exp(-t * 70) * 1.6 + n.low * Math.exp(-t * 30) * 1.1 + b(t) * Math.exp(-t * 28) * 0.8; for (const [at, f] of tk) if (t > at && t < at + 0.03) v += r(f).band * Math.exp(-(t - at) * 160) * 1.3; return sat(v, 1.8); }); }),
  rumble: () => { const b = slide(55, 34, 1.5), h = hiss(0.9), r = hiss(0.5); return [draw(1.6, (t, u) => { const e = Math.sin(Math.PI * Math.min(1, u * 1.3)) ** 0.8, w = 0.7 + 0.3 * Math.sin(t * 23 + 4 * Math.sin(t * 7)); return sat((b(t) * 0.9 + h(140 + 220 * Math.sin(t * 5) ** 2).low * 2.6 * w + r(900).band * 0.18 * (Math.random() < 0.02 ? 6 : 1)) * e, 1.6); })]; },
  rustle: () => { const h = hiss(0.4), g = hiss(0.6); return [draw(0.9, (t, u) => { const e = Math.sin(Math.PI * u ** 0.7), fl = 0.45 + 0.55 * Math.abs(Math.sin(t * 31 + 5 * Math.sin(t * 9))); return (h(mix(2200, 4800, Math.sin(Math.PI * u))).band * fl + g(1300).band * 0.4) * e; })]; },
  drop: () => { let p = 0; const h = hiss(0.12); return [draw(0.9, (t) => { p += (900 + 900 * Math.exp(-((t - 0.05) ** 2) * 900)) / R; return Math.sin(p * TAU) * Math.min(1, t * 200) * Math.exp(-t * 13) + h(1500).band * 0.12 * Math.exp(-t * 5) + (t > 0.16 ? Math.sin(p * TAU * 1.5) * Math.exp(-(t - 0.16) * 11) * 0.3 : 0); })]; },
  // the dragon waking up: a growl that swells and falls away
  roar: () => { const a = slide(150, 46, 1.6), b = slide(226, 70, 1.6), h = hiss(0.5), h2 = hiss(0.8); return [draw(1.5, (t, u) => { const e = Math.min(1, t * 9) * (1 - u) ** 1.2, g = 0.55 + 0.45 * Math.sin(t * TAU * (31 - u * 9)); return sat((a(t) * 1.2 + b(t) * 0.6 + h(mix(1500, 380, u)).band * 1.1) * g * 1.8 + h2(260).low * 0.7, 1.5) * e; })]; },
  ko: () => { const b = slide(220, 44, 7), c = slide(330, 66, 7), h = hiss(0.9); return [draw(0.9, (t) => sat(b(t) * Math.exp(-t * 4) * 1.3 + c(t) * Math.exp(-t * 7) * 0.5 + h(300 + 3800 * Math.exp(-t * 26)).low * Math.exp(-t * 10), 2))]; },
  // two fighters' power pushing on each other. Exactly one second of whole waves, so it loops with no seam
  hum: () => [draw(1.012, (t) => sat((Math.sin(t * TAU * 55) + Math.sin(t * TAU * 111) * 0.6 + Math.sin(t * TAU * 166) * 0.35 + Math.sin(t * TAU * 331) * 0.14) * (0.72 + 0.28 * Math.sin(t * TAU * 9)), 1.4), 0.6)],
};

export class Sound {
  constructor() {
    this.ctx = null; this.bank = {}; this.live = 0; this.last = {}; this.loop = null;
    const v = parseFloat(localStorage.getItem('nbg.vol')); this.vol = v >= 0 && v <= 1 ? v : 0.6;
    this.muted = localStorage.getItem('nbg.mute') === '1';
    this.raw = {}; const todo = Object.keys(RECIPES);
    const next = () => { const k = todo.shift(); if (!k) return; this.raw[k] = RECIPES[k](); if (this.ctx) this.load(k); setTimeout(next, 25); };
    setTimeout(next, 60);
    const go = () => this.unlock(); for (const e of ['pointerdown', 'mousedown', 'keydown']) addEventListener(e, go);
    document.addEventListener('visibilitychange', () => this.sleep());
  }
  // browsers only allow sound after you press something
  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      this.ctx = new C(); this.out = this.ctx.createGain(); this.out.gain.value = this.level();
      const c = this.ctx.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 5; c.attack.value = 0.002; c.release.value = 0.16;
      this.out.connect(c); c.connect(this.ctx.destination); this.end = c;
      for (const k in this.raw) this.load(k);
    }
    if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => {});
  }
  load(k) { this.bank[k] = this.raw[k].map((d) => { const b = this.ctx.createBuffer(1, d.length, R); b.copyToChannel(d, 0); return b; }); delete this.raw[k]; }
  level() { return this.muted ? 0 : this.vol ** 1.6; }
  sleep() { if (this.ctx) { if (document.hidden || this.muted) this.ctx.suspend(); else this.ctx.resume().catch(() => {}); } }
  set(vol, muted) {
    this.vol = vol; this.muted = muted; localStorage.setItem('nbg.vol', vol); localStorage.setItem('nbg.mute', muted ? '1' : '0');
    if (!muted) this.unlock(); if (this.ctx) this.out.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.02); this.sleep();
  }
  // v = loudness, rate = pitch, p = where it happened, ear = { pos, yaw } so it comes from the right side
  play(name, v = 1, rate = 1, p = null, ear = null) {
    const c = this.ctx;
    if (!c || this.muted || c.state !== 'running' || !this.bank[name]) return;
    const now = c.currentTime, big = name === 'slam' || name === 'heavy' || name === 'ko' || name === 'roar';
    if (now - (this.last[name] || -1) < 0.035 || (this.live >= 14 && !big)) return;
    let pan = 0;
    if (p && ear) { const dx = p.x - ear.pos.x, dz = p.z - ear.pos.z, r = Math.hypot(dx, dz); v *= 1 / (1 + (r / 32) ** 2); if (v < 0.02) return; pan = Math.max(-0.7, Math.min(0.7, (dx * Math.cos(ear.yaw) - dz * Math.sin(ear.yaw)) / 26)); }
    this.last[name] = now;
    const set = this.bank[name], s = c.createBufferSource(), g = c.createGain(); s.buffer = set[Math.floor(Math.random() * set.length)];
    s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); g.gain.value = v; s.connect(g);
    let tail = g; if (pan && c.createStereoPanner) { tail = c.createStereoPanner(); tail.pan.value = pan; g.connect(tail); } tail.connect(this.out);
    this.live++; s.onended = () => { this.live--; tail.disconnect(); }; s.start(); if (this.log) this.log.push([name, +now.toFixed(3)]);
  }
  // the clash hum: on while power > 0, pitch climbs as someone gets close to winning
  hum(power) {
    const c = this.ctx; if (!c || c.state !== 'running') return;
    if (power > 0 && !this.loop && this.bank.hum) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.bank.hum[0]; s.loop = true; s.loopEnd = 1; g.gain.value = 0; s.connect(g); g.connect(this.out); s.start(); this.loop = { s, g }; }
    if (!this.loop) return;
    if (power > 0) { this.loop.g.gain.setTargetAtTime(0.3 + power * 0.2, c.currentTime, 0.05); this.loop.s.playbackRate.setTargetAtTime(1 + power * 0.5, c.currentTime, 0.08); }
    else { const { s, g } = this.loop; g.gain.setTargetAtTime(0, c.currentTime, 0.05); s.stop(c.currentTime + 0.4); s.onended = () => g.disconnect(); this.loop = null; }
  }
}
