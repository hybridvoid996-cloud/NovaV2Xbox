// The show-off effects: little pictures that fly about (hearts, stars, petals, notes ...) and short beats to dance to.
// Every picture on screen, from everybody, is one draw call. The beats are made in code from a few notes written below.
import * as THREE from '/vendor/three/three.module.min.js';

const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
export const SPR = { dot: 0, star: 1, heart: 2, note: 3, note2: 4, petal: 5, snow: 6, bubble: 7, leaf: 8, feather: 9, bolt: 10, skull: 11, bit: 12, puff: 13, flame: 14, zed: 15 };
export const PARTY = [0xff3d6a, 0x24e0c4, 0x3d9bff, 0xb45cff, 0xff6a3c, 0xffffff], GLOW = { dot: 1, star: 1, bolt: 1, flame: 1 };

// the 16 pictures, white on clear, drawn once
function atlas() {
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S * 4; const g = c.getContext('2d');
  const at = (i, fn) => { g.save(); g.translate((i % 4) * S + S / 2, Math.floor(i / 4) * S + S / 2); g.beginPath(); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; fn(g); g.restore(); };
  const soft = (r, a, b) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(b, `rgba(255,255,255,${a * 0.55})`); q.addColorStop(1, 'rgba(255,255,255,0)'); return q; };
  at(0, () => { g.fillStyle = soft(30, 1, 0.3); g.fillRect(-30, -30, 60, 60); });
  at(1, () => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = i % 2 ? 7 : 29; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
  at(2, () => { for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU; g.lineTo(1.55 * 16 * Math.sin(a) ** 3, -1.55 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))); } g.fill(); });
  at(3, () => { g.ellipse(-8, 17, 11, 8, -0.4, 0, TAU); g.fill(); g.lineWidth = 5; g.beginPath(); g.moveTo(1, 15); g.lineTo(1, -24); g.quadraticCurveTo(8, -12, 17, -10); g.stroke(); });
  at(4, () => { g.ellipse(-17, 17, 10, 7, -0.4, 0, TAU); g.ellipse(13, 12, 10, 7, -0.4, 0, TAU); g.fill(); g.lineWidth = 5; g.beginPath(); g.moveTo(-9, 16); g.lineTo(-9, -18); g.lineTo(21, -23); g.lineTo(21, 11); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(-8, -16); g.lineTo(20, -21); g.stroke(); });
  at(5, () => { g.moveTo(0, 27); g.bezierCurveTo(-30, 4, -20, -30, -3, -24); g.lineTo(0, -16); g.lineTo(4, -25); g.bezierCurveTo(22, -28, 28, 6, 0, 27); g.fill(); });
  at(6, () => { g.lineWidth = 3.4; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i / 6 * TAU); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -27); g.moveTo(-7, -23); g.lineTo(0, -16); g.lineTo(7, -23); g.moveTo(-5, -13); g.lineTo(0, -8); g.lineTo(5, -13); g.stroke(); g.restore(); } });
  at(7, () => { g.fillStyle = 'rgba(255,255,255,.16)'; g.arc(0, 0, 26, 0, TAU); g.fill(); g.lineWidth = 2.6; g.stroke(); g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 18, 3.5, 4.6); g.stroke(); });
  at(8, () => { g.moveTo(0, 28); g.quadraticCurveTo(-24, 2, 0, -28); g.quadraticCurveTo(24, 2, 0, 28); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 22); g.lineTo(0, -18); g.moveTo(0, 6); g.lineTo(-8, -4); g.moveTo(0, 6); g.lineTo(8, -4); g.stroke(); });
  at(9, () => { g.moveTo(-3, 29); g.bezierCurveTo(-22, 8, -10, -22, 14, -29); g.bezierCurveTo(20, -6, 10, 16, -3, 29); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 2; g.beginPath(); g.moveTo(-4, 26); g.quadraticCurveTo(0, -4, 11, -22); g.stroke(); g.beginPath(); g.moveTo(-14, 6); g.lineTo(-3, 4); g.moveTo(13, 2); g.lineTo(3, 2); g.stroke(); });
  at(10, () => { for (const [x, y] of [[6, -30], [-16, 3], [-2, 3], [-8, 30], [16, -6], [2, -6]]) g.lineTo(x, y); g.fill(); });
  at(11, () => { g.arc(0, -5, 21, 0, TAU); g.fill(); g.fillRect(-11, 10, 22, 16); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(-8, -4, 6.4, 7.4, 0, 0, TAU); g.ellipse(8, -4, 6.4, 7.4, 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(0, 4); g.lineTo(-4, 11); g.lineTo(4, 11); g.fill(); g.fillRect(-5, 17, 2.6, 10); g.fillRect(2.4, 17, 2.6, 10); });
  at(12, () => { g.fillRect(-17, -10, 34, 20); });
  at(13, () => { for (const [x, y, r] of [[0, 2, 22], [-12, 5, 16], [12, 4, 17], [-3, -10, 17]]) { g.save(); g.translate(x, y); g.fillStyle = soft(r, 0.75, 0.6); g.fillRect(-r, -r, r * 2, r * 2); g.restore(); } });
  at(14, () => { g.moveTo(0, 29); g.bezierCurveTo(-28, 22, -18, -4, -6, -12); g.quadraticCurveTo(-4, -2, 1, -4); g.quadraticCurveTo(6, -18, -2, -30); g.bezierCurveTo(26, -14, 28, 22, 0, 29); g.fill(); });
  at(15, () => { g.lineWidth = 8; g.moveTo(-15, -19); g.lineTo(15, -19); g.lineTo(-15, 19); g.lineTo(15, 19); g.stroke(); });
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; return t;
}

let sheet = null; const ONE = document.createElement('canvas');
// one picture drawn on a 2D canvas, in a colour: for the menus
export function stamp(g, kind, x, y, size, color, turn = 0, alpha = 1) {
  if (!sheet) { sheet = atlas().image; ONE.width = ONE.height = 64; } const q = ONE.getContext('2d'), k = SPR[kind]; q.globalCompositeOperation = 'copy'; q.drawImage(sheet, (k % 4) * 64, Math.floor(k / 4) * 64, 64, 64, 0, 0, 64, 64); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#' + color.toString(16).padStart(6, '0'); q.fillRect(0, 0, 64, 64);
  g.save(); g.globalAlpha = alpha; g.translate(x, y); g.rotate(turn); g.drawImage(ONE, -size / 2, -size / 2, size, size); g.restore();
}

export class Show {
  constructor(scene, low) {
    const N = this.N = low ? 260 : 760, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const A = (n) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('a', this.A = A(4)); g.setAttribute('b', this.B = A(4)); g.setAttribute('d', this.D = A(3)); g.instanceCount = 0; this.g = g; this.low = low; this.calm = false; this.C = new THREE.Color();
    const m = this.mat = new THREE.ShaderMaterial({ uniforms: { map: { value: atlas() } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 a,b;attribute vec3 d;varying vec2 u;varying vec4 c;varying float k;void main(){float s=sin(d.x),o=cos(d.x);vec2 p=position.xy*a.w;vec4 v=modelViewMatrix*vec4(a.xyz,1.);v.xy+=vec2(p.x*o-p.y*s,p.x*s+p.y*o);gl_Position=projectionMatrix*v;u=(vec2(mod(d.y,4.),floor(d.y/4.))+vec2(uv.x,1.-uv.y))/4.;c=b;k=d.z;}`,
      fragmentShader: `uniform sampler2D map;varying vec2 u;varying vec4 c;varying float k;void main(){float t=texture2D(map,u).a*c.a;if(t<.01)discard;gl_FragColor=vec4(c.rgb,1.);
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*t,t*(1.-k));}` });
    this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m); this.l = []; this.pool = [];
  }
  // send out n pictures from p. o: n, c (a colour or a list), s (size), v (speed every way), up, dir {x,y,z} (extra push), box (how spread out
  // they start), life, g (falls; minus = floats up), drag, spin, grow (size at the end / start), add (glows), a (how solid), sway
  emit(kind, p, o = {}) {
    let n = o.n || 1; if (n > 2) n = Math.ceil(n * (this.low ? 0.45 : 1) * (this.calm ? 0.6 : 1)); const k = SPR[kind] || 0;
    for (let i = 0; i < n; i++) {
      if (this.l.length >= this.N) return; const q = this.pool.pop() || {}, b = o.box === undefined ? 0.3 : o.box, sp = o.v || 0, th = rnd(0, TAU), cy = rnd(-1, 1), r = Math.sqrt(1 - cy * cy), w = sp * rnd(0.5, 1);
      q.x = p.x + rnd(-b, b); q.y = p.y + rnd(-b, b) * (o.flat ? 0 : 1); q.z = p.z + rnd(-b, b); q.vx = Math.cos(th) * r * w; q.vy = cy * w + (o.up || 0) * rnd(0.6, 1); q.vz = Math.sin(th) * r * w; if (o.dir) { q.vx += o.dir.x; q.vy += o.dir.y; q.vz += o.dir.z; }
      q.t = 0; q.L = (o.life || 1) * rnd(0.75, 1.15); q.s = (o.s || 0.5) * rnd(0.75, 1.2); q.gr = o.grow === undefined ? 0.6 : o.grow; q.g = o.g || 0; q.dr = o.drag || 0; q.r = o.r === undefined ? (k === SPR.note || k === SPR.note2 || k === SPR.zed || k === SPR.skull || k === SPR.heart || k === SPR.flame ? rnd(-0.3, 0.3) : rnd(0, TAU)) : o.r; q.w = (o.spin || 0) * rnd(-1, 1); q.sw = o.sway || 0; q.ph = rnd(0, TAU);
      const c = Array.isArray(o.c) ? o.c[Math.floor(Math.random() * o.c.length)] : o.c === undefined ? 0xffffff : o.c; this.C.set(c); q.cr = this.C.r; q.cg = this.C.g; q.cb = this.C.b; q.al = o.a === undefined ? 1 : o.a; q.k = k; q.ad = o.add === undefined ? (GLOW[kind] ? 0.75 : 0) : o.add; q.fl = o.floor; this.l.push(q);
    }
  }
  // n pictures in a circle, all going outwards
  ring(kind, p, o = {}) { const n = Math.ceil((o.n || 12) * (this.low ? 0.6 : 1)), r = o.r0 || 0.5; for (let i = 0; i < n; i++) { const a = i / n * TAU + (o.turn || 0), q = { x: p.x + Math.cos(a) * r, y: p.y, z: p.z + Math.sin(a) * r }; this.emit(kind, q, { box: 0, ...o, n: 1, r: undefined, dir: { x: Math.cos(a) * (o.out || 8), y: o.lift || 0, z: Math.sin(a) * (o.out || 8) } }); } }
  update(dt) {
    const l = this.l; if (dt > 0) for (let i = l.length - 1; i >= 0; i--) {
      const q = l[i]; if ((q.t += dt) >= q.L) { this.pool.push(q); l[i] = l[l.length - 1]; l.pop(); continue; }
      const d = Math.exp(-q.dr * dt); q.vx *= d; q.vz *= d; q.vy = q.vy * d - q.g * dt; q.x += (q.vx + Math.sin(q.t * 3 + q.ph) * q.sw) * dt; q.y += q.vy * dt; q.z += (q.vz + Math.cos(q.t * 2.6 + q.ph) * q.sw) * dt; q.r += q.w * dt; if (q.fl !== undefined && q.y < q.fl) { q.y = q.fl; q.vx = q.vy = q.vz = q.w = q.sw = 0; }
    }
    const n = l.length, a = this.A.array, b = this.B.array, c = this.D.array;
    for (let i = 0; i < n; i++) { const q = l[i], u = q.t / q.L, f = Math.min(1, q.t * 14) * Math.min(1, (1 - u) * 3), j = i * 4, h = i * 3; a[j] = q.x; a[j + 1] = q.y; a[j + 2] = q.z; a[j + 3] = q.s * (1 + (q.gr - 1) * u); b[j] = q.cr; b[j + 1] = q.cg; b[j + 2] = q.cb; b[j + 3] = q.al * f; c[h] = q.r; c[h + 1] = q.k; c[h + 2] = q.ad; }
    this.g.instanceCount = n; this.m.visible = n > 0; if (n) for (const [x, k] of [[this.A, 4], [this.B, 4], [this.D, 3]]) { x.clearUpdateRanges(); x.addUpdateRange(0, n * k); x.needsUpdate = true; }
  }
}

// ---------- beats ----------
// Each line is 16 steps (four beats), or 32. Drums: x = hit, o = quieter. Notes: 0-9 then a-z, counted up from the root. All written for this game
export const TUNES = {
  groove: { bpm: 112, root: 98, k: 'x...x..ox...x...', s: '....x.......x..o', h: 'o.x.o.x.o.x.o.xx', b: '0..0..7.5..5..3.', l: '....c.f.e...c...........f.h.f.c.', w: 'triangle' },
  twist: { bpm: 132, root: 110, k: 'x.......x..x....', s: '....x.......x...', h: 'x.xxx.xxx.xxx.xx', b: '0.4.7.9.a.9.7.4.', l: 'c...c.g.e.......c...c.j.g.e.c...', w: 'square' },
  feet: { bpm: 140, root: 87, k: 'x..x..x...x..x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.xo', b: '0.....0.8.....7.', l: 'c.f.j.f.k.j.f.c.c.f.j.f.m.k.j.f.', w: 'square' },
  kicks: { bpm: 126, root: 110, k: 'x...x...x...x...', s: '..x...x...x...x.', h: '................', b: '0...7...0...7...', l: 'c.c.e.f.h.f.e.c.b.b.c.e.f.e.c.b.', w: 'triangle' },
  robot: { bpm: 108, root: 65, k: 'x.....x.x.......', s: '....x.......x...', h: 'x.o.x.o.x.o.x.o.', b: '0.0...0.3.3...a.', l: 'c.....c...f...a.', w: 'square' },
  hoop: { bpm: 124, root: 98, k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', b: '..0...0...5...7.', l: 'g...j...l...j...g...e...c.......', w: 'triangle' },
  ballet: { bpm: 96, root: 196, k: '................', s: '................', h: '................', b: '0.......5.......', l: 'c.g.j.g.c.g.k.g.a.f.j.f.b.e.h.e.', w: 'sine' },
  stomp: { bpm: 100, root: 55, k: 'x..xx...x..xx...', s: '......x.......x.', h: '................', b: '0...............', l: '', w: 'sine' },
  glide: { bpm: 104, root: 87, k: 'x.....x...x.....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: '0.0..0..3.3..5..', l: '........j.h.f...........c.f.h...', w: 'triangle' },
  hype: { bpm: 144, root: 55, k: 'x..x..x.x..x....', s: '........x.......', h: 'xoxoxoxxxoxoxxxx', b: '0.....0.0.....1.', l: 'c.......d.......', w: 'sawtooth' },
  disco: { bpm: 120, root: 82, k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', b: '0.c.0.c.3.f.5.h.', l: 'j...m...j.h.f...h...j...f.......', w: 'sawtooth' },
  bigl: { bpm: 132, root: 65, k: 'x.....x.x.......', s: '....x.......x...', h: 'x.x.x.xxx.x.x.xx', b: '0..0..0.6..6..5.', l: 'c...b...a...9.......c.c.9.c.....', w: 'square' },
  zig: { bpm: 150, root: 82, k: 'x...x...x...x.x.', s: '....x..o....x...', h: '..x...x...x...xo', b: '0.0.7.0.3.3.a.3.', l: 'c.f.j...h.f.c...c.f.j...m.j.h...', w: 'square' },
  hot: { bpm: 138, root: 73, k: 'x..x..x.x..x....', s: '....x.......x..o', h: 'x.x.xxx.x.x.xxx.', b: '0..0..0.3..3..5.', l: 'c.....f.c...a.c.', w: 'sawtooth' },
  bass: { bpm: 140, root: 41, k: 'x...x...x...x...x.x.x.x.xxxxxxxxx.....x...x.....x.....x.x.x.....', s: '................x...x...x.x.xxxx........x...............x.......', h: '....................................x...x...x...x...x...x...x.x.', b: '................................0..0..0.........3..3..1.........', l: '', w: 'sawtooth' },
  glitch: { bpm: 120, root: 62, k: 'x..x....x.x.....', s: '....x.....xxx...', h: 'xxx.x.x.xx..xxxx', b: '0...0.6...0.b...', l: 'c.o...n.c..z..i.', w: 'square' },
  coins: { bpm: 92, root: 87, k: 'x......xx.......', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: '0.....0.8...7...', l: 'f...........j.h.f...........c...', w: 'triangle' },
  echo: { bpm: 126, root: 73, k: 'x...x...x...x.x.', s: '....x.......x...', h: 'x.xox.xox.xox.xo', b: '0..0..0.8..8..a.', l: 'c.o.j.o.c.o.k.o.', w: 'square' },
  drums: { bpm: 152, root: 55, k: 'x..x..x.x.x...x.x.x.x.x.x..x..x.', s: '....x..o....x.oo..x...x.xxoxxoxx', h: 'x.x.x.x.x.x.x.x.x.x.x.x.........', b: '', l: '', w: 'sine' },
  rock: { bpm: 138, root: 82, k: 'x...x...x...x...', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', b: '0.0.0.0.3.3.5.5.', l: 'c.f.h.f.j.h.f.c.h.j.m.o.m.j.h.f.', w: 'sawtooth' },
  combo: { bpm: 156, root: 55, k: 'x..x..x.x..x..x.x..x..x.x.x.xxxx', s: '....x.......x.......x.......x.xx', h: 'x.xxx.xxx.xxx.xxx.xxx.xxx.xxx.xx', b: '0..0..0.3..3..0.5..5..5.8..8.a..', l: 'c...f...j...h...c...f...m...o...', w: 'sawtooth' },
  dj: { bpm: 128, root: 55, k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...xx', b: '..0...0...0...3.', l: 'c..c..c.f..f..h.c..c..c.a..a..7.', w: 'sawtooth' },
  camp: { bpm: 84, root: 131, k: '................', s: '................', h: '................', b: '0...7...5...7...', l: 'c.g.j.g...g.e...', w: 'triangle' },
};
const note = (ch) => ch === undefined || ch === '.' ? -1 : parseInt(ch, 36);
export class Beats {
  constructor(sfx) { this.sfx = sfx; this.on = new Set(); }
  // starts a tune; pass where it's coming from to at() every frame, and stop() it
  start(name) { const t = TUNES[name]; if (!t || this.on.size >= 3) return null; const x = { t, i: 0, at: 0, v: 0.5, g: null }; this.on.add(x); return x; }
  near(x, p, ear) { const r = ear ? Math.hypot(p.x - ear.x, p.z - ear.z) : 0; x.v = 0.5 / (1 + (r / 20) ** 2); if (x.v < 0.02) x.v = 0; }
  stop(x) { if (!x) return; this.on.delete(x); if (x.g) { const g = x.g, c = this.sfx.ctx; g.gain.cancelScheduledValues(c.currentTime); g.gain.setTargetAtTime(0, c.currentTime, 0.05); setTimeout(() => g.disconnect(), 700); } }
  update() {
    const c = this.sfx.ctx; if (!c || c.state !== 'running' || this.sfx.muted) { for (const x of this.on) x.at = 0; return; }
    if (!this.noise) { const n = this.noise = c.createBuffer(1, 6000, 24000), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    for (const x of this.on) {
      if (!x.g) { x.g = c.createGain(); x.g.gain.value = x.v; x.g.connect(this.sfx.out); } x.g.gain.setTargetAtTime(x.v, c.currentTime, 0.08);
      const st = 15 / x.t.bpm; if (!x.at || x.at < c.currentTime - 0.3) x.at = c.currentTime + 0.03; while (x.at < c.currentTime + 0.13) { if (x.v > 0) this.step(x, x.i, x.at, st); x.i++; x.at += st; }
    }
  }
  step(x, i, at, st) {
    const { t } = x, q = (s) => s ? s[i % s.length] : '.', k = q(t.k), s = q(t.s), h = q(t.h), b = note(q(t.b)), l = note(q(t.l));
    if (k !== '.') this.tone(x, 'sine', 150, at, 0.2, k === 'x' ? 0.9 : 0.5, 45); if (s !== '.') { this.hiss(x, at, 0.13, s === 'x' ? 0.5 : 0.22, 1800); this.tone(x, 'triangle', 220, at, 0.09, s === 'x' ? 0.3 : 0.12, 130); } if (h !== '.') this.hiss(x, at, 0.04, h === 'x' ? 0.2 : 0.1, 7000);
    if (b >= 0) this.tone(x, 'triangle', t.root * 2 ** (b / 12), at, st * 1.8, 0.5); if (l >= 0) this.tone(x, t.w, t.root * 2 ** ((l + 12) / 12), at, st * 1.7, t.w === 'sine' ? 0.4 : t.w === 'triangle' ? 0.3 : 0.11);
  }
  tone(x, w, f, at, len, v, to) { const c = this.sfx.ctx, o = c.createOscillator(), g = c.createGain(); o.type = w; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + len * 0.6); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(v, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0008, at + len); o.connect(g); g.connect(x.g); o.start(at); o.stop(at + len + 0.02); o.onended = () => g.disconnect(); }
  hiss(x, at, len, v, f) { const c = this.sfx.ctx, s = c.createBufferSource(), g = c.createGain(), q = c.createBiquadFilter(); q.type = 'highpass'; q.frequency.value = f; s.buffer = this.noise; g.gain.setValueAtTime(v, at); g.gain.exponentialRampToValueAtTime(0.0008, at + len); s.connect(q); q.connect(g); g.connect(x.g); s.start(at, Math.random() * 0.08, len + 0.02); s.onended = () => g.disconnect(); }
}
