// The fighter's name above the awakening bar: purple gradient letters that ripple, with a dragon circling them.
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
  constructor(canvas, name) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.name = name.toUpperCase(); this.t = 0; this.ph = 0.4; this.acc = 1; this.hot = 0; this.ready = false;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.k = Math.min(2, Math.max(1, devicePixelRatio || 1)); canvas.width = W * this.k; canvas.height = H * this.k;
    this.heads = [false, true].map((hot) => this.drawHead(hot));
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
        const face = (a, b, c, d) => (q) => { const r = q.createLinearGradient(0, 14, 0, 41); r.addColorStop(0, a); r.addColorStop(0.42, b); r.addColorStop(0.55, c); r.addColorStop(1, d); q.strokeStyle = '#120626'; q.lineWidth = 7; q.strokeText(ch, 8, 39); q.strokeStyle = '#3b1380'; q.lineWidth = 2.6; q.strokeText(ch, 8, 39); q.fillStyle = r; q.fillText(ch, 8, 39); };
        const hue = i / this.name.length;
        o.a = draw(face('#f3e6ff', mix('#c08cff', '#a98bff', hue), mix('#8d3dff', '#6d45ff', hue), mix('#5a14d6', '#3b22c9', hue)));
        o.b = draw(face('#ffffff', '#fdf3ff', '#e7c4ff', '#b865ff'));
      }
      x += w + (ch === ' ' ? -1 : 0.5); return o;
    });
    this.len = x;
  }
  update(dt, hot, slow) {
    if (!this.ready) return;
    this.acc += dt; if (this.acc < (this.still ? 1e9 : slow ? 1 / 18 : 1 / 32) && !(this.still && this.acc >= 1 && !this.drawn)) return;
    const d = Math.min(this.acc, 0.1); this.acc = 0; this.drawn = true; this.t += d; this.hot += ((hot ? 1 : 0) - this.hot) * Math.min(1, d * 5); this.ph += d * (1.15 + this.hot * 1.5);
    this.draw(slow);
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
