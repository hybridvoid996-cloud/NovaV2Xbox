// The drawn cutscene in Dragon Maw: ink-splattered purple, two white silhouettes, and the dragon opening up
// around them. Every layer is painted once on the side, so each frame is only a few pictures being moved.
const W = 1280, H = 720, TAU = Math.PI * 2, c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, ease = (v) => v * v * (3 - 2 * v), out = (v) => 1 - (1 - v) ** 3, seg = (t, a, b) => c01((t - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
let seed = 11; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); };
const SKIN = '#3d0f74', DARK = '#2a0757', LINE = '#1a033b', LIT = '#5a1fa3', EDGE = '#7a37cc', FANG = '#8f63c9';

function layer(w, h, q, draw) { const c = document.createElement('canvas'); c.width = w * q; c.height = h * q; const g = c.getContext('2d'); g.scale(q, q); g.lineJoin = g.lineCap = 'round'; draw(g); c.w = w; c.h = h; return c; }
// draws f for both sides of the face
const both = (g, f) => { for (const m of [1, -1]) { g.save(); g.scale(m, 1); f(g, m); g.restore(); } };
// ragged fur outline: tips joined by curves that dip inward
function fur(g, tips, dip = 0.3, cx = 0, cy = 0) { for (let i = 1; i < tips.length; i++) { const a = tips[i - 1], b = tips[i], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; g.quadraticCurveTo(mx + (cx - mx) * dip, my + (cy - my) * dip, b[0], b[1]); } }
const shape = (g, pts, fill, stroke, w = 4) => { g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) g.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); } };
// brush line that swells in the middle and tapers off
function brush(g, p, w, col) { g.fillStyle = col; const n = 22, L = [], R = []; for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t, B = (k) => s ** 3 * p[k] + 3 * s * s * t * p[k + 2] + 3 * s * t * t * p[k + 4] + t ** 3 * p[k + 6], D = (k) => 3 * s * s * (p[k + 2] - p[k]) + 6 * s * t * (p[k + 4] - p[k + 2]) + 3 * t * t * (p[k + 6] - p[k + 4]), dx = D(0), dy = D(1), l = Math.hypot(dx, dy) || 1, r = w * Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.15)) / 2; L.push([B(0) - dy / l * r, B(1) + dx / l * r]); R.unshift([B(0) + dy / l * r, B(1) - dx / l * r]); } g.beginPath(); [...L, ...R].forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q))); g.fill(); }
function blot(g, x, y, r, n = 9) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * TAU, k = r * rnd(0.6, 1.25); const px = x + Math.cos(a) * k, py = y + Math.sin(a) * k; i ? g.quadraticCurveTo(x + Math.cos(a - 0.35) * r * 0.75, y + Math.sin(a - 0.35) * r * 0.75, px, py) : g.moveTo(px, py); } g.fill(); }
// a fang: thick root, slight curve, sharp tip
function fang(g, x, y, w, l, dir, lean = 0) { g.beginPath(); g.moveTo(x - w / 2, y); g.quadraticCurveTo(x - w * 0.42 + lean * 0.3, y + dir * l * 0.6, x + lean, y + dir * l); g.quadraticCurveTo(x + w * 0.46 + lean * 0.3, y + dir * l * 0.55, x + w / 2, y); g.closePath(); g.fillStyle = FANG; g.fill(); g.strokeStyle = LINE; g.lineWidth = 3; g.stroke(); g.beginPath(); g.moveTo(x + w * 0.12, y); g.quadraticCurveTo(x + w * 0.2 + lean * 0.3, y + dir * l * 0.5, x + lean, y + dir * l); g.quadraticCurveTo(x + w * 0.46 + lean * 0.3, y + dir * l * 0.55, x + w / 2, y); g.fillStyle = 'rgba(42,7,87,.5)'; g.fill(); }

function backdrop(g) {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6b3479'); gr.addColorStop(0.6, '#532562'); gr.addColorStop(1, '#3b1848'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.save(); g.translate(W / 2, H / 2); g.rotate(-0.62);
  for (let i = 0; i < 46; i++) { const y = rnd(-620, 620), x = rnd(-800, 400), l = rnd(200, 900), k = Math.random() < 0.5; brush(g, [x, y, x + l * 0.3, y + rnd(-12, 12), x + l * 0.7, y + rnd(-12, 12), x + l, y], rnd(2, 26), i % 4 ? 'rgba(46,16,62,.28)' : 'rgba(128,72,148,.18)'); } g.restore();
  // dry brush circle
  for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(38,12,54,${rnd(0.15, 0.4)})`; g.lineWidth = rnd(1, 7); const a = rnd(0, 6), r = 292 + rnd(-13, 13); g.beginPath(); g.arc(W / 2, H / 2 - 5, r, a, a + rnd(2.5, 5.5)); g.stroke(); }
  // splatter: heavy in the top left corner, speckled toward the bottom right
  g.fillStyle = '#12021f'; for (let i = 0; i < 40; i++) { const q = rnd() ** 1.6, x = q * 330 + rnd(-20, 60), y = (1 - q) * 210 * rnd(0.1, 1.2); g.save(); g.translate(x, y); g.rotate(-0.85 + rnd(-0.15, 0.15)); g.scale(rnd(1.4, 3.6), 1); blot(g, 0, 0, rnd(3, 19)); g.restore(); }
  for (let i = 0; i < 95; i++) { const a = rnd() ** 0.7, x = 620 + a * 660, y = 700 - a * 480 + rnd(-110, 150); g.fillStyle = `rgba(26,6,40,${rnd(0.2, 0.6)})`; blot(g, x, y, rnd(1.5, 15)); if (rnd() < 0.25) { g.strokeStyle = 'rgba(26,6,40,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, rnd(10, 20), 0, TAU); g.stroke(); } }
  const v = g.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 780); v.addColorStop(0, 'rgba(20,2,34,0)'); v.addColorStop(1, 'rgba(20,2,34,.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}

const whiskers = (g, y) => both(g, () => { brush(g, [118, y, 230, y - 70, 330, y - 10, 455, y + 34], 15, DARK); brush(g, [108, y + 34, 190, y + 60, 260, y + 10, 318, y + 88], 10, DARK); });
const mane = (g, k = 1) => {           // ragged fur and horns behind the face
  g.beginPath(); const R = [[0, -262], [46, -318], [82, -262], [150, -316], [158, -240], [238, -276], [226, -206], [312, -206], [256, -142], [338, -104], [262, -70], [318, -2], [236, -6], [268, 74], [196, 58], [206, 138], [150, 120], [142, 214], [0, 260]];
  g.moveTo(0, -262); fur(g, R, 0.2); fur(g, R.slice().reverse().map((p) => [-p[0], p[1]]), 0.2); g.fillStyle = DARK; g.fill(); g.strokeStyle = LINE; g.lineWidth = 5; g.stroke();
  both(g, () => {
    shape(g, [70, -214, 92, -330, 214, -388, 168, -322, 138, -196], SKIN, LINE, 5); brush(g, [92, -226, 108, -296, 140, -340, 196, -374], 8, EDGE);
    for (const [x, y, a, b] of [[196, -188, 268, -228], [226, -120, 310, -132], [218, -50, 284, -30], [188, 18, 236, 50], [150, 78, 182, 118]]) { brush(g, [x - 60, y + 30, x - 20, y + 10, x + 8, y, a, b], 11, LIT); brush(g, [x - 70, y + 50, x - 30, y + 28, x, y + 18, a - 12, b + 14], 6, LINE); }
  });
};
// the face with its mouth shut
function face(g) {
  g.translate(480, 420); mane(g); whiskers(g, 62);
  // skull and long snout
  g.beginPath(); const R = [[0, -232], [72, -226], [134, -176], [172, -96], [158, -10], [118, 48], [112, 128], [122, 190], [84, 250], [40, 284], [0, 330]];
  g.moveTo(0, -232); for (let i = 1; i < R.length; i++) g.lineTo(...R[i]); for (let i = R.length - 2; i >= 0; i--) g.lineTo(-R[i][0], R[i][1]); g.closePath(); const gr = g.createLinearGradient(0, -230, 0, 320); gr.addColorStop(0, '#4c1690'); gr.addColorStop(0.5, SKIN); gr.addColorStop(1, '#2f0a60'); g.fillStyle = gr; g.fill(); g.strokeStyle = LINE; g.lineWidth = 7; g.stroke();
  shape(g, [0, -205, 34, -120, 22, -30, 34, 60, 0, 120, -34, 60, -22, -30, -34, -120, 0, -205], 'rgba(106,48,184,.45)');
  both(g, () => {
    // brow, eye socket, cheek plates, nostril, wrinkles
    shape(g, [24, -62, 70, -78, 152, -152, 160, -110, 138, -72, 92, -38, 24, -62], DARK, LINE, 4); shape(g, [22, -70, 82, -100, 160, -178, 124, -190, 60, -140, 34, -110, 22, -70], LIT, LINE, 5);
    brush(g, [34, -104, 70, -126, 110, -158, 138, -178], 7, EDGE); brush(g, [12, -190, 30, -150, 34, -120, 14, -78], 9, LINE); brush(g, [40, -204, 66, -176, 70, -160, 46, -124], 7, LINE); brush(g, [74, -206, 100, -186, 106, -176, 92, -150], 5, LINE);
    shape(g, [120, -40, 150, 0, 116, 44, 96, 20, 92, -18, 110, -26, 120, -40], LIT, LINE, 4); brush(g, [60, 0, 84, 30, 92, 60, 88, 104], 8, LINE); brush(g, [40, 14, 58, 46, 62, 76, 54, 110], 6, LINE);
    for (let i = 0; i < 3; i++) brush(g, [8, 26 + i * 22, 30, 12 + i * 22, 48, 20 + i * 22, 62, 38 + i * 22], 5, LINE);
    shape(g, [18, 160, 34, 122, 72, 124, 92, 152, 64, 168, 42, 176, 18, 160], DARK, LINE, 4); shape(g, [34, 154, 46, 138, 70, 146, 58, 160, 34, 154], LINE);
    brush(g, [106, 60, 120, 100, 108, 130, 112, 176], 7, EDGE);
    for (let i = 0; i < 4; i++) shape(g, [112 - i * 8, 196 + i * 26, 146 - i * 14, 204 + i * 30, 122 - i * 12, 236 + i * 26, 106 - i * 10, 226 + i * 24, 98 - i * 8, 216 + i * 24], SKIN, LINE, 4);
  });
  // clenched grin
  shape(g, [-96, 196, -40, 226, 0, 222, 40, 226, 96, 196, 78, 262, 0, 270, -78, 262, -96, 196], LINE, LINE, 5); for (let i = -4; i <= 4; i++) { const y = 222 - Math.abs(i) ** 1.7 * 2.2; fang(g, i * 18, y, 17, 25, 1); fang(g, i * 17 + 8, y + 42 - Math.abs(i) * 1.5, 15, 20, -1); }
  shape(g, [0, 330, 24, 310, 30, 284, 0, 400, -30, 284, -24, 310, 0, 330], DARK, LINE, 4);
}
function eyes(g) { g.translate(480, 420); both(g, () => { g.shadowColor = '#ff8a12'; g.shadowBlur = 42; for (let i = 0; i < 3; i++) shape(g, [40, -58, 84, -78, 140, -128, 138, -84, 92, -48, 66, -44, 40, -58], '#ffa51f'); g.shadowBlur = 0; shape(g, [52, -60, 88, -76, 128, -108, 122, -82, 88, -56, 70, -50, 52, -60], '#ffe08a'); shape(g, [86, -82, 98, -70, 90, -52, 82, -66, 86, -82], '#7a2600'); }); }
// inside the open mouth
function gullet(g) { g.translate(400, 520); const gr = g.createRadialGradient(0, 0, 20, 0, 0, 420); gr.addColorStop(0, '#0e0122'); gr.addColorStop(0.6, '#1d0440'); gr.addColorStop(1, '#2d0a5c'); shape(g, [0, -430, 190, -300, 208, 0, 190, 300, 0, 430, -190, 300, -208, 0, -190, -300, 0, -430], gr, LINE, 6); both(g, () => { for (let i = 0; i < 5; i++) brush(g, [60 + i * 24, -250 + i * 24, 110 + i * 20, -100, 110 + i * 20, 100, 60 + i * 24, 250 - i * 24], 6, 'rgba(90,36,160,.35)'); }); }
// upper half (dir 1) and lower half (dir -1) of the open jaws, hinged around the middle
const half = (dir) => (g) => {
  g.translate(480, dir > 0 ? 560 : 60); const s = -dir, P = (a) => a.map((v, i) => (i % 2 ? v * s : v));
  const tips = dir > 0 ? [[0, 490], [54, 486], [96, 428], [152, 400], [150, 348], [212, 318], [196, 268], [262, 236], [232, 188], [318, 158], [270, 112], [340, 62], [276, 48], [306, -20], [214, 0]] : [[0, 505], [34, 452], [70, 442], [78, 396], [130, 372], [124, 322], [180, 286], [168, 240], [232, 204], [206, 158], [282, 110], [238, 70], [296, 12], [214, 0]];
  const T = tips.map(([x, y]) => [x, y * s]); g.beginPath(); g.moveTo(...T[0]); fur(g, T, 0.12); g.quadraticCurveTo(206, 190 * s, 0, 408 * s); g.quadraticCurveTo(-206, 190 * s, -214, 0); fur(g, T.slice().reverse().map((p) => [-p[0], p[1]]), 0.12); g.closePath(); g.fillStyle = SKIN; g.fill(); g.strokeStyle = LINE; g.lineWidth = 7; g.stroke();
  both(g, () => {
    brush(g, P([18, 438, 130, 350, 224, 190, 232, 20]), 15, LIT); brush(g, P([30, 462, 150, 366, 262, 200, 262, 60]), 7, LINE); for (let i = 0; i < 6; i++) { const u = i / 5, x = 70 + 175 * u, y = 410 - 360 * u; brush(g, P([x, y, x + 20, y + 4, x + 30, y - 6, x + 42, y - 22]), 8, i % 2 ? EDGE : LINE); }
    if (dir > 0) { shape(g, P([22, 452, 34, 478, 66, 462, 60, 440, 22, 452]), LINE); brush(g, P([150, 262, 260, 320, 380, 300, 520, 214]), 15, DARK); brush(g, P([176, 214, 280, 250, 340, 190, 420, 178]), 9, DARK); }
    // gums and two rows of long fangs along the curve
    for (let i = 0; i < 9; i++) { const u = (i + 0.4) / 9, x = 206 * Math.sin(u * 1.5), y = 404 * Math.cos(u * 1.52), L = (i === 2 ? 150 : 96 - i * 5) * (1 + 0.18 * Math.sin(i * 4)); fang(g, x, y * s, 33, L, -s, -x * 0.16 - 6); }
  });
  fang(g, 0, 408 * s, 32, 92, -s);
};
// row of huge teeth for the bite. Drawn pointing down
function bite(g) { g.fillStyle = DARK; g.fillRect(0, 0, 1400, 150); for (let i = 0; i < 17; i++) { const x = 20 + i * 84 + rnd(-10, 10), w = 104 * rnd(0.85, 1.1), l = rnd(330, 470); g.beginPath(); g.moveTo(x - w / 2, 130); g.quadraticCurveTo(x - w * 0.36, 130 + l * 0.55, x, 130 + l); g.quadraticCurveTo(x + w * 0.4, 130 + l * 0.5, x + w / 2, 130); g.fillStyle = SKIN; g.fill(); g.strokeStyle = LINE; g.lineWidth = 6; g.stroke(); brush(g, [x - w * 0.22, 150, x - w * 0.2, 130 + l * 0.4, x - w * 0.08, 130 + l * 0.6, x - 2, 130 + l * 0.84], 9, LIT); } g.beginPath(); g.moveTo(0, 0); for (let i = 0; i <= 17; i++) g.quadraticCurveTo(i * 84 - 42, 196, i * 84, 150); g.lineTo(1430, 0); g.fillStyle = DARK; g.fill(); g.strokeStyle = LINE; g.stroke(); }

// two fighters in solid white: one fist buried in the other's stomach
function pair(g) {
  g.translate(200, 190); g.strokeStyle = g.fillStyle = '#fff'; const limb = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); }, body = (x, y, a, w, h) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 13); g.fill(); g.restore(); }, head = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.roundRect(-21, -23, 42, 46, 17); g.fill(); g.restore(); };
  // attacker drives in low from the left
  head(-62, -72, 0.25); body(-74, -12, 0.42, 66, 78); limb(31, -86, 30, -62, 62, -84, 102); limb(31, -100, 22, -132, 60, -158, 92); limb(29, -50, -34, 2, -10, 46, -8); limb(28, -104, -30, -140, -4, -122, 22);
  // the other folds over the punch, feet off the floor
  head(40, -70, 0.75); body(68, -16, -0.62, 64, 80); limb(30, 94, 14, 104, 52, 138, 84); limb(30, 80, 24, 80, 66, 108, 104); limb(27, 56, -44, 22, -22, 4, 16); limb(27, 84, -44, 60, 4, 30, 34);
}
// hard black and white frames, like the peak of a fight on a comic page
const manga = (k) => (g) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#000'; const cx = W * (k ? 0.5 : 0.42), cy = H * (k ? 0.52 : 0.46);
  for (let i = 0; i < 150; i++) { const a = i / 150 * TAU + rnd(-0.02, 0.02), w = rnd(0.004, k ? 0.014 : 0.03), r = rnd(k ? 300 : 210, 520); g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r * 0.8); g.lineTo(cx + Math.cos(a - w) * 1500, cy + Math.sin(a - w) * 1500); g.lineTo(cx + Math.cos(a + w) * 1500, cy + Math.sin(a + w) * 1500); g.fill(); }
  if (!k) { // claw marks torn through the page
    g.save(); g.translate(cx, cy); g.rotate(-0.5); for (let i = -1; i <= 2; i++) { g.beginPath(); g.moveTo(-620, i * 96 - 20); g.quadraticCurveTo(0, i * 96 - 62, 640, i * 96 + 14); g.quadraticCurveTo(0, i * 96 + 26, -620, i * 96 - 20); g.fill(); } g.restore(); for (let i = 0; i < 26; i++) blot(g, cx + rnd(-420, 420), cy + rnd(-260, 260), rnd(2, 17));
  }
};

export class Ink {
  constructor(low) {
    const c = this.c = document.createElement('canvas'); this.q = low ? 0.6 : 1; c.width = W * this.q; c.height = H * this.q; c.id = 'ink'; c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;display:none'; const ui = document.getElementById('ui'); ui ? ui.before(c) : document.body.append(c);
    this.g = c.getContext('2d', { alpha: true }); this.g.lineJoin = this.g.lineCap = 'round'; this.on = false; this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const q = this.q, L = this.L = {}; L.bg = layer(W, H, q, backdrop); L.face = layer(960, 840, q, face); L.eyes = layer(960, 840, q, eyes); L.gullet = layer(800, 1040, q, gullet); L.up = layer(960, 620, q, half(1)); L.low = layer(960, 620, q, half(-1)); L.bite = layer(1400, 640, q, bite); L.pair = layer(400, 320, q * 1.6, pair); L.ink0 = layer(W, H, q, manga(0)); L.ink1 = layer(W, H, q, manga(1));
  }
  play() { this.t = 0; this.on = true; this.c.style.display = 'block'; this.draw(0); }
  hide() { if (!this.on) return; this.on = false; this.c.style.display = 'none'; }
  update(dt) { if (!this.on) return; this.t += dt; if (this.t > Ink.TIME) { this.hide(); return; } this.draw(this.t); }
  // picture centred on x, y
  put(l, x, y, s, a = 1, rot = 0, flip = 1) { if (a <= 0) return; const g = this.g; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(rot); g.scale(s, s * flip); g.drawImage(l, -l.w / 2, -l.h / 2, l.w, l.h); g.restore(); }
  draw(t) {
    const g = this.g, L = this.L, q = this.q, cx = W / 2, cy = H / 2; g.setTransform(q, 0, 0, q, 0, 0); g.globalAlpha = 1;
    const jit = Math.floor(t * 12), jx = this.calm ? 0 : Math.sin(jit * 7.3) * 2.5, jy = this.calm ? 0 : Math.cos(jit * 5.1) * 2.5;
    if (t < 2.02) {
      this.put(L.bg, cx + jx, cy + jy, 1.05 + t * 0.035);
      if (t < 1.5) {                           // it rises behind them, eyes light up, then the jaws open around them
        const a = ease(seg(t, 0.12, 0.5)), o = out(seg(t, 0.66, 1.05)), s = 0.5 + 0.12 * a;
        if (o < 1) { this.put(L.face, cx - jx, cy + 26 - 30 * a, s + o * 0.25, a * (1 - o)); this.put(L.eyes, cx - jx, cy + 26 - 30 * a, s + o * 0.25, seg(t, 0.42, 0.56) * (1 - o)); }
        if (o > 0) { const k = 0.5 + 0.3 * o + 0.1 * seg(t, 1, 1.5), gap = 14 * o; g.save(); g.globalAlpha = Math.min(1, o * 2); g.translate(cx - jx, cy); g.scale(k * (0.55 + 0.45 * o), k * (0.45 + 0.55 * o)); g.drawImage(L.gullet, -400, -520, 800, 1040); g.drawImage(L.up, -480, -560 - gap, 960, 620); g.drawImage(L.low, -480, -60 + gap, 960, 620); g.restore(); }
        this.put(L.pair, cx + 6, cy + 14, 1.02 + t * 0.05);
      } else {                                 // face to face, then it lunges
        const u = seg(t, 1.5, 2.02), z = 1.08 + 0.16 * u + 2.2 * seg(t, 1.8, 2.02) ** 2.4; this.put(L.face, cx - jx, cy + 40 - 200 * (z - 1.1) * 0.9, z); this.put(L.eyes, cx - jx, cy + 40 - 200 * (z - 1.1) * 0.9, z, 0.5 + 0.5 * seg(t, 1.5, 1.62));
      }
      return;
    }
    if (t < 2.36) {                            // the bite: teeth close over hot purple light
      const u = seg(t, 2.02, 2.26), k = u ** 2.2; const gr = g.createRadialGradient(cx, cy, 10, cx, cy, 760); gr.addColorStop(0, '#fff'); gr.addColorStop(0.22, '#f3b8ff'); gr.addColorStop(0.55, '#a43cff'); gr.addColorStop(1, '#3a0a8c'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 9; i++) brush(g, [cx, cy, cx + Math.cos(i * 0.7 + t) * 300, cy + Math.sin(i * 0.9) * 120, cx + Math.cos(i * 0.7) * 500, cy + Math.sin(i * 0.7) * 300, cx + Math.cos(i * 0.7) * 800, cy + Math.sin(i * 0.7) * 600], 26, 'rgba(255,235,255,.5)');
      const sh = t > 2.26 && !this.calm ? Math.sin(t * 160) * 9 : 0; g.drawImage(L.bite, -60, mix(-600, -120, k) + sh, 1400, 640); g.save(); g.translate(W, H); g.rotate(Math.PI); g.drawImage(L.bite, -18, mix(-600, -120, k) - sh, 1400, 640); g.restore(); return;
    }
    if (this.calm) { g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); return; }
    const f = Math.floor((t - 2.36) / 0.09); this.put(f % 2 ? L.ink1 : L.ink0, cx, cy, 1.05 + (t - 2.36) * 0.5, 1, f === 2 ? Math.PI : 0); if (f === 1) { g.globalCompositeOperation = 'difference'; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  }
}
Ink.TIME = 2.74;
