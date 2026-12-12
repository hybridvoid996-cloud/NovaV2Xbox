// The fighter's name above the awakening bar. Dragon Slayer: purple gradient letters that ripple, with a dragon circling them.
// Monster Garoku: torn red letters that twitch, on a splash of black ink, with claw marks ripping through them.
// It goes behind the top of the word and comes back underneath it, so the name is always readable.
// The dragon is drawn here as flat inked shapes, because it's only about 40 pixels tall on screen.
const W = 400, H = 96, FONT = 'italic 900 31px "Nova Inter","Arial Black",system-ui,sans-serif', TAU = Math.PI * 2;
const INK = '#13052b', SKIN = '#7a35f2', LIGHT = '#b07cff', DEEP = '#4a14b8', BONE = '#f3eaff';
// the head, facing right. 0,0 is where the neck joins
const P = (d) => new Path2D(d), HEAD = {
  mane: [P('M4 -16 C-12 -24 -26 -24 -44 -36 C-36 -18 -24 -10 -4 -4 Z'), P('M2 -8 C-16 -12 -30 -8 -50 -12 C-38 2 -22 6 -2 6 Z'), P('M2 4 C-12 8 -24 14 -38 14 C-26 24 -10 22 8 16 Z')],
  horn: P('M12 -22 C0 -32 -14 -38 -34 -56 C-32 -38 -18 -22 2 -13 Z'), mouth: P('M18 2 L60 -4 L52 16 L20 12 Z'),
  jaw: P('M0 8 L22 8 C32 12 42 13 50 11 C57 11 57 18 51 20 C36 27 14 26 0 18 Z'),
  skull: P('M-8 -12 C0 -26 12 -32 25 -28 L34 -21 C44 -22 54 -20 62 -15 C69 -10 68 -3 61 -2 C50 -1 36 1 25 5 C17 14 4 18 -8 13 Z'),
  shine: P('M0 -17 C8 -26 16 -28 24 -25 L33 -18 C44 -19 53 -17 60 -12 C50 -14 40 -14 31 -13 L22 -19 C14 -21 8 -19 0 -17 Z'),
  teeth: P('M60 -3 L52 -2 L55 8 Z M46 -1 L39 0 L42 7 Z M33 2 L27 4 L30 9 Z M50 12 L44 13 L48 4 Z'), eye: P('M24 -15 L38 -10 L28 -7 Z'), nose: P('M57 -11 L62 -9 L58 -7 Z'),
};

export class NamePlate {
  constructor(canvas, name, who = 'dragon') {
    this.red = who === 'garoku'; canvas.setAttribute('aria-label', name); this.c = canvas; this.g = canvas.getContext('2d'); this.name = name.toUpperCase(); this.t = 0; this.ph = 0.4; this.acc = 1; this.hot = 0; this.ready = false;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.k = Math.min(2, Math.max(1, devicePixelRatio || 1)); canvas.width = W * this.k; canvas.height = H * this.k;
    this.heads = this.red ? [] : [false, true].map((hot) => this.drawHead(hot)); this.rip = -2;
    const go = () => { this.letters(); this.ready = true; this.acc = 1; };
    (document.fonts && document.fonts.load ? document.fonts.load(FONT, this.name) : Promise.resolve()).then(go, go);
  }
  // every letter drawn once: dark outline, gradient face
  letters() {
    const g = this.g; g.font = FONT; let x = 0; const k = this.k * 1.15;
    this.L = [...this.name].map((ch, i) => {
      const w = g.measureText(ch).width, o = { ch, x, w };
      if (ch !== ' ') {
        const draw = (fill) => { const c = document.createElement('canvas'); c.width = (w + 20) * k; c.height = 54 * k; const q = c.getContext('2d'); q.scale(k, k); q.font = FONT; q.lineJoin = 'round'; q.textBaseline = 'alphabetic'; fill(q); return c; };
        const face = (a, b, c, d) => (q) => { const r = q.createLinearGradient(0, 14, 0, 41); r.addColorStop(0, a); r.addColorStop(0.42, b); r.addColorStop(0.55, c); r.addColorStop(1, d); q.strokeStyle = this.red ? '#0a0203' : '#120626'; q.lineWidth = 7; q.strokeText(ch, 8, 39); q.strokeStyle = this.red ? '#5c0710' : '#3b1380'; q.lineWidth = 2.6; q.strokeText(ch, 8, 39); q.fillStyle = r; q.fillText(ch, 8, 39); };
        const hue = i / this.name.length;
        // slivers torn out of every letter, all along the same slant
        const torn = (f) => (q) => { f(q); q.globalCompositeOperation = 'destination-out'; q.lineCap = 'round'; for (let n = 0; n < 3; n++) { const y = 17 + ((i * 13 + n * 9) % 22), x = ((i * 7 + n * 11) % 16) - 2; q.lineWidth = 0.7 + ((i + n) % 3) * 0.45; q.beginPath(); q.moveTo(x, y + 4); q.lineTo(x + w * 0.75, y - 4); q.stroke(); } };
        if (this.gal) { o.a = draw(face('#ffffff', '#cdb8ff', '#8456ff', '#2c1490')); o.b = draw(face('#ffffff', '#f6eeff', '#ff9ae6', '#6fd3ff')); } else if (this.red) { o.a = draw(torn(face('#ffe3df', '#ff5a55', '#e8101e', '#7d000c'))); o.b = draw(torn(face('#ffffff', '#fff0ee', '#ff9a92', '#ff1e2c'))); } else {
        o.a = draw(face('#f3e6ff', mix('#c08cff', '#a98bff', hue), mix('#8d3dff', '#6d45ff', hue), mix('#5a14d6', '#3b22c9', hue)));
        o.b = draw(face('#ffffff', '#fdf3ff', '#e7c4ff', '#b865ff')); }
      }
      x += w + (ch === ' ' ? -1 : 0.5); return o;
    });
    this.len = x;
  }
  update(dt, hot, slow) {
    if (!this.ready) return;
    this.acc += dt; if (this.acc < (this.still ? 1e9 : slow ? 1 / 18 : 1 / 32) && !(this.still && this.acc >= 1 && !this.drawn)) return;
    const d = Math.min(this.acc, 0.1); this.acc = 0; this.drawn = true; this.t += d; this.hot += ((hot ? 1 : 0) - this.hot) * Math.min(1, d * 5); this.ph += d * (1.15 + this.hot * 1.5);
    if (this.gal) this.drawGal(); else if (this.red) this.drawRed(); else this.draw(slow);
  }
  // Galaxy Garoku: the name in starlight, on a patch of night sky, with stars that twinkle and lines that join them
  galaxy(on) {
    if (!this.red || on === !!this.gal) return; this.gal = on; this.name = on ? 'GALAXY GAROKU' : 'MONSTER GAROKU'; this.c.setAttribute('aria-label', on ? 'Galaxy Garoku' : 'Monster Garoku'); this.letters(); this.acc = 1;
  }
  drawGal() {
    const g = this.g, t = this.t, x0 = (W - this.len) / 2, K = () => g.setTransform(this.k, 0, 0, this.k, 0, 0); K(); g.clearRect(0, 0, W, H);
    if (!this.sky) {
      const c = this.sky = document.createElement('canvas'); c.width = W * this.k; c.height = H * this.k; const q = c.getContext('2d'); q.scale(this.k, this.k);
      const blob = (x, y, rx, ry, col) => { q.save(); q.translate(x, y); q.scale(1, ry / rx); const r = q.createRadialGradient(0, 0, 0, 0, 0, rx); r.addColorStop(0, col); r.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = r; q.beginPath(); q.arc(0, 0, rx, 0, TAU); q.fill(); q.restore(); };
      blob(W / 2, H / 2 + 4, 190, 40, 'rgba(14,6,40,.92)'); blob(W * 0.3, H * 0.45, 90, 26, 'rgba(110,40,220,.55)'); blob(W * 0.62, H * 0.55, 100, 24, 'rgba(230,80,200,.35)'); blob(W * 0.8, H * 0.4, 70, 22, 'rgba(70,150,255,.45)'); blob(W * 0.45, H * 0.62, 60, 16, 'rgba(160,110,255,.4)');
      this.pts = Array.from({ length: 30 }, (_, i) => { const z = Math.sin(i * 91.7) * 43758.5, n = z - Math.floor(z), z2 = Math.sin(i * 37.3 + 4) * 24634.6, m = z2 - Math.floor(z2); return [W * 0.12 + n * W * 0.76, H * 0.18 + m * H * 0.64, 0.6 + ((i * 7) % 5) * 0.35, i]; });
    }
    g.globalAlpha = 0.95; g.drawImage(this.sky, Math.sin(t * 0.4) * 3, 0, W, H); g.globalAlpha = 1;
    const P = this.pts; g.lineWidth = 0.8; g.strokeStyle = 'rgba(170,215,255,' + (0.35 + 0.2 * Math.sin(t * 2)).toFixed(2) + ')'; g.beginPath(); for (const [a, b] of [[0, 3], [3, 7], [7, 12], [12, 5], [9, 14], [14, 20], [20, 25], [17, 22], [22, 28]]) { g.moveTo(P[a][0], P[a][1]); g.lineTo(P[b][0], P[b][1]); } g.stroke();
    for (const [x, y, r, i] of P) { const a = 0.4 + 0.6 * Math.max(0, Math.sin(t * (2 + (i % 4)) + i * 1.7)), s = r * (0.8 + a * 0.6); g.globalAlpha = a; g.fillStyle = i % 5 ? '#e8f2ff' : '#ffb3f0'; g.beginPath(); g.moveTo(x, y - s * 2.2); g.lineTo(x + s * 0.5, y - s * 0.5); g.lineTo(x + s * 2.2, y); g.lineTo(x + s * 0.5, y + s * 0.5); g.lineTo(x, y + s * 2.2); g.lineTo(x - s * 0.5, y + s * 0.5); g.lineTo(x - s * 2.2, y); g.lineTo(x - s * 0.5, y - s * 0.5); g.fill(); }
    g.globalAlpha = 1; const sweep = (t * 0.55) % 1.8 - 0.4;
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue; const cx = x0 + l.x + l.w / 2, w = Math.sin(t * 2.2 - i * 0.5), lit = Math.max(0, 1 - Math.abs(sweep - i / this.L.length) * 5) + this.hot * 0.25 * (0.6 + 0.4 * w);
      K(); g.translate(cx, H / 2 + 3 + w * 1.4); g.rotate(w * 0.02); const off = [-l.w / 2 - 8, -28, l.w + 20, 54]; g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = Math.min(1, lit); g.drawImage(l.b, ...off); g.globalAlpha = 1; }
    }
    K();
  }
  // ink behind the word, letters that jerk out of line for a moment, and three claw marks that tear across now and then
  drawRed() {
    const g = this.g, t = this.t, hot = this.hot, x0 = (W - this.len) / 2, K = () => g.setTransform(this.k, 0, 0, this.k, 0, 0); K(); g.clearRect(0, 0, W, H);
    if (t - this.rip > 4.2 - 2.4 * hot) this.rip = t; const r = (t - this.rip) / 0.55, hit = Math.max(0, 1 - r) ** 2;
    if (!this.ink) { const c = this.ink = document.createElement('canvas'); c.width = W * this.k; c.height = H * this.k; const q = c.getContext('2d'); q.scale(this.k, this.k); q.translate(W / 2, H / 2 + 4); for (const [col, s] of [['rgba(190,10,24,.5)', 1.1], ['rgba(8,2,4,.94)', 1]]) { q.fillStyle = col; q.beginPath(); for (let i = 0; i <= 150; i++) { const a = i / 150 * TAU, z = Math.sin(i * 127.1) * 43758.5, n = z - Math.floor(z), e = (i % 2 ? 0.72 + 0.5 * n * n * n : 0.7) * s; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * (this.len / 2 + 22) * e, Math.sin(a) * 33 * e); } q.fill(); } }
    g.globalAlpha = 0.9; g.save(); g.translate(W / 2, H / 2 + 4); const pl = 1 + 0.03 * Math.sin(t * 5) * (0.4 + hot) + 0.07 * hit; g.scale(pl, pl); g.drawImage(this.ink, -W / 2, -H / 2 - 4, W, H); g.restore(); g.globalAlpha = 1;
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue; const beat = Math.floor(t * 9), z = Math.sin(i * 12.9 + beat * 78.2) * 43758.5, n = z - Math.floor(z), jerk = n > 0.93 - 0.14 * hot || hit > 0.25 ? 1 : 0, lit = Math.min(1, hit * 1.4 + jerk * 0.5 + hot * (0.35 + 0.3 * Math.sin(t * 7 - i * 0.7)));
      K(); g.translate(x0 + l.x + l.w / 2 + jerk * (n - 0.5) * 5, H / 2 + 3 + Math.sin(t * 1.9 - i * 0.6) * 1 + jerk * (n * 7 - 5) * 0.6); g.rotate(jerk * (n - 0.5) * 0.16 + (i % 2 ? 0.02 : -0.02)); const off = [-l.w / 2 - 8, -28, l.w + 20, 54]; g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = lit; g.drawImage(l.b, ...off); g.globalAlpha = 1; }
    }
    K(); if (r < 1) { const cx = W / 2 + Math.sin(this.rip * 7) * this.len * 0.28, a = Math.min(1, r * 5), b = Math.max(0, r * 1.3 - 0.3); g.lineCap = 'round'; for (let i = -1; i <= 1; i++) for (const [c, w] of [['#0a0203', 6], ['#ff1e2c', 3.6], ['#ffffff', 1.5]]) { const X = cx + i * 13, P = (u) => [X + 22 - 44 * u, 10 + 76 * u], p = P(b), q = P(a); g.strokeStyle = c; g.lineWidth = w * (1 - r * 0.6); g.beginPath(); g.moveTo(...p); g.quadraticCurveTo((p[0] + q[0]) / 2 + 5, (p[1] + q[1]) / 2, ...q); g.stroke(); } }
  }
  // the path: a stretched ring around the word. z > 0 = in front, and that half runs along under the letters
  at(p) { const tip = Math.sin(this.t * 0.55) * 4, c = Math.cos(p), s = Math.sin(p); return [W / 2 + c * (this.len / 2 + 20), H / 2 + 5 + s * 23 + c * tip + Math.sin(p * 4 + this.t * 2.2) * 2.4, s]; }
  draw(slow) {
    const g = this.g, n = slow ? 30 : 54, seg = []; g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = n; i >= 0; i--) { const u = i / n, p = this.at(this.ph - u * 2.7); seg.push([...p, u]); }
    this.body(seg, false); const h = this.at(this.ph), front = h[2] > 0; if (!front) this.head(h);
    const x0 = (W - this.len) / 2;
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue;
      const cx = x0 + l.x + l.w / 2, near = Math.exp(-(((cx - h[0]) / 34) ** 2)) * (0.55 + 0.45 * h[2]), w = Math.sin(this.t * 2.6 - i * 0.5), y = 25 + w * 1.7 - near * 5, shine = Math.max(0, Math.sin(this.t * 1.5 - i * 0.33) - 0.82) * 4, lit = Math.min(1, Math.max(near, shine, this.hot * (0.45 + 0.3 * w)));
      g.setTransform(this.k, 0, 0, this.k, 0, 0); g.translate(cx, y + 26); g.rotate(w * 0.025 - near * 0.06); const s = 1 + near * 0.12; g.scale(s, s);
      const bw = (l.w + 20), off = [-l.w / 2 - 8, -26, bw, 54];
      g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = lit; g.drawImage(l.b, ...off); g.globalAlpha = 1; }
    }
    g.setTransform(this.k, 0, 0, this.k, 0, 0); this.body(seg, true); if (front) this.head(h);
  }
  // one smooth ribbon from neck to tail: ink outline, flat colour, a lit edge along the back and a row of spines
  body(seg, front) {
    const g = this.g, N = []; g.lineJoin = 'round';
    for (let i = 0; i < seg.length; i++) {
      const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i + 1)], c = seg[i], u = c[3], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, up = b[0] >= a[0] ? 1 : -1;
      N.push({ x: c[0], y: c[1], z: c[2], u, dx: (b[0] - a[0]) / l, dy: (b[1] - a[1]) / l, nx: (b[1] - a[1]) / l * up, ny: -(b[0] - a[0]) / l * up, w: 5.4 * Math.min(1, (1 - u) * 1.25) ** 0.85 * (0.82 + 0.18 * c[2]) });
    }
    const strip = (L, lo, hi) => { g.beginPath(); L.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x + p.nx * p.w * hi, p.y + p.ny * p.w * hi)); for (let i = L.length - 1; i >= 0; i--) g.lineTo(L[i].x + L[i].nx * L[i].w * lo, L[i].y + L[i].ny * L[i].w * lo); g.closePath(); };
    for (let i = 0; i < N.length; i++) {
      if ((N[i].z > 0) !== front) continue; let j = i; while (j + 1 < N.length && (N[j + 1].z > 0) === front) j++;
      const L = N.slice(Math.max(0, i - 1), j + 1); i = j; if (L.length < 2) continue;
      const spines = () => { g.beginPath(); for (const p of L) { const n = Math.round(p.u * (N.length - 1)); if (n % 3 || p.u < 0.1 || p.u > 0.9) continue; const q = p.w * 0.6, h = p.w * 0.9 + 3.6; g.moveTo(p.x + p.dx * 3 + p.nx * q, p.y + p.dy * 3 + p.ny * q); g.lineTo(p.x - p.dx * 5 + p.nx * h, p.y - p.dy * 5 + p.ny * h); g.lineTo(p.x - p.dx * 2.5 + p.nx * q, p.y - p.dy * 2.5 + p.ny * q); g.closePath(); } };
      const tail = L[0].u > 0.97 || L[L.length - 1].u > 0.97 ? N.reduce((a, b) => a.u > b.u ? a : b) : null, tuft = () => { const p = tail; g.beginPath(); g.moveTo(p.x + p.dx * 5, p.y + p.dy * 5); g.quadraticCurveTo(p.x - p.dx * 4 + p.nx * 6, p.y - p.dy * 4 + p.ny * 6, p.x - p.dx * 15 + p.nx * 4, p.y - p.dy * 15 + p.ny * 4); g.quadraticCurveTo(p.x - p.dx * 7, p.y - p.dy * 7, p.x - p.dx * 11 - p.nx * 4, p.y - p.dy * 11 - p.ny * 4); g.quadraticCurveTo(p.x - p.dx * 2 - p.nx * 4, p.y - p.dy * 2 - p.ny * 4, p.x + p.dx * 5, p.y + p.dy * 5); g.closePath(); };
      g.strokeStyle = INK; g.lineWidth = 4; spines(); g.stroke(); if (tail) { tuft(); g.stroke(); } strip(L, -1, 1); g.stroke();
      g.fillStyle = LIGHT; spines(); g.fill(); if (tail) { tuft(); g.fill(); }
      g.fillStyle = front ? this.hot > 0.5 ? '#9250ff' : SKIN : DEEP; strip(L, -1, 1); g.fill(); g.fillStyle = front ? '#dcc6ff' : LIGHT; strip(L, -0.95, -0.35); g.fill();
    }
  }
  drawHead(hot) {
    const k = 1.4, o = document.createElement('canvas'); o.width = 132 * k; o.height = 100 * k; const g = o.getContext('2d'); g.scale(k, k); g.translate(56, 62); g.lineJoin = 'round';
    const D = HEAD, fill = (c, ...l) => { g.fillStyle = c; for (const p of l) g.fill(p); };
    g.strokeStyle = INK; g.lineWidth = 9; for (const p of [...D.mane, D.horn, D.jaw, D.skull, D.mouth]) g.stroke(p);
    fill(hot ? '#c79bff' : LIGHT, ...D.mane); g.lineWidth = 3; for (const p of D.mane) g.stroke(p); fill('#2b0a5e', D.mouth); fill(DEEP, D.jaw); g.stroke(D.jaw); fill(BONE, D.teeth); fill(hot ? '#9250ff' : SKIN, D.skull); fill(hot ? '#d9bcff' : LIGHT, D.shine); g.stroke(D.skull);
    fill(BONE, D.horn); g.stroke(D.horn); g.lineWidth = 4; g.stroke(D.eye); fill('#ffffff', D.eye); fill(INK, D.nose); return o;
  }
  head(h) {
    const q = this.at(this.ph + 0.05), dx = q[0] - h[0], dy = q[1] - h[1], dir = dx > 0 ? 1 : -1, s = 0.5 * (0.88 + 0.12 * h[2]) * (1 + this.hot * 0.1), g = this.g;
    // turning at the ends: squeeze it through the turn instead of flipping in one frame
    const face = Math.max(-1, Math.min(1, dx / 2.2)), sx = Math.abs(face) < 0.3 ? 0.3 * dir : face;
    g.save(); g.translate(h[0], h[1]); g.rotate(Math.max(-0.6, Math.min(0.6, Math.atan2(dy, Math.abs(dx)))) * dir + Math.sin(this.t * 3) * 0.04); g.scale(s * sx, s);
    g.lineCap = 'round'; const w = Math.sin(this.t * 4) * 5; for (const [c, l] of [[INK, 7], [BONE, 3]]) { g.strokeStyle = c; g.lineWidth = l; g.beginPath(); g.moveTo(60, -4); g.bezierCurveTo(74, 4 + w, 60, 26 - w, 40, 30 + w); g.stroke(); }
    g.drawImage(this.heads[this.hot > 0.5 ? 1 : 0], -56, -62, 132, 100); g.restore();
  }
}
const mix = (a, b, t) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
