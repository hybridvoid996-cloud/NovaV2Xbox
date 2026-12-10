// The fighter's name above the awakening bar: purple gradient letters that ripple, with the dragon flying
// rings around them. It passes behind the word, then in front, and letters light up as it goes by.
const W = 400, H = 96, FONT = 'italic 900 31px "Nova Inter","Arial Black",system-ui,sans-serif', TAU = Math.PI * 2;
const HEAD = { x: 0.33, y: 0.6 };              // where the neck joins, so the body grows out of the right spot

export class NamePlate {
  constructor(canvas, name) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.name = name.toUpperCase(); this.t = 0; this.ph = 0.4; this.acc = 1; this.hot = 0; this.ready = false;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.k = Math.min(2, Math.max(1, devicePixelRatio || 1)); canvas.width = W * this.k; canvas.height = H * this.k;
    const im = new Image(); im.onload = () => {
      // shrink it once, both ways round
      this.heads = [false, true].map((flip) => { const s = 116, o = document.createElement('canvas'); o.width = o.height = s; const x = o.getContext('2d'); x.imageSmoothingQuality = 'high'; if (flip) { x.translate(s, 0); x.scale(-1, 1); } x.drawImage(im, 0, 0, s, s); return o; });
      this.acc = 1;
    }; im.src = '/Img/battleground/dragon-slayer.png';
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
    const d = Math.min(this.acc, 0.1); this.acc = 0; this.drawn = !!this.heads; this.t += d; this.hot += ((hot ? 1 : 0) - this.hot) * Math.min(1, d * 5); this.ph += d * (1.15 + this.hot * 1.5);
    this.draw(slow);
  }
  // the path: a stretched ring around the word that slowly tips up and down. z > 0 = in front
  at(p) { const tip = Math.sin(this.t * 0.55) * 9, c = Math.cos(p), s = Math.sin(p); return [W / 2 + c * (this.len / 2 + 22), H / 2 + 2 + s * 17 + c * tip + Math.sin(p * 3 + this.t * 2) * 3, s]; }
  draw(slow) {
    const g = this.g, n = slow ? 22 : 40, seg = []; g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, W, H);
    for (let i = n; i >= 0; i--) { const u = i / n, p = this.at(this.ph - u * 2.5); seg.push([...p, u]); }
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
  // tapering body made of short strokes, with little fins; fades out toward the tail
  body(seg, front) {
    const g = this.g; g.lineCap = 'round';
    for (const [pass, col, add] of [[0, '#14062e', 4], [1, null, 0]]) for (let i = 1; i < seg.length; i++) {
      const a = seg[i - 1], b = seg[i]; if ((b[2] > 0) !== front) continue;
      const u = b[3], d = 0.72 + 0.28 * b[2], w = (1.2 + 7.5 * (1 - u) ** 0.8) * d; g.globalAlpha = Math.min(1, (1 - u) * 2.4) * (front ? 1 : 0.75);
      g.strokeStyle = col || `hsl(${262 + 14 * Math.sin(i * 0.6 - this.t * 5)} 100% ${(58 + 16 * Math.sin(i * 0.9 - this.t * 7) + this.hot * 10) * (front ? 1 : 0.72)}%)`; g.lineWidth = w + add; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      if (pass && i % 4 === 0 && u < 0.85) { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, k = dx > 0 ? 1 : -1; g.fillStyle = '#e3ccff'; g.beginPath(); g.moveTo(b[0] - dx / l * 3, b[1] - dy / l * 3 - w * 0.3); g.lineTo(b[0] - dx / l * 7, b[1] - w * 0.5 - 5.5 * d * (1 - u)); g.lineTo(b[0] + dx / l * 2, b[1] - w * 0.3); g.fill(); void k; }
    }
    g.globalAlpha = 1;
  }
  head(h) {
    if (!this.heads) return; const q = this.at(this.ph + 0.05), dx = q[0] - h[0], dy = q[1] - h[1], right = dx > 0, s = 52 * (0.8 + 0.2 * h[2]) * (1 + this.hot * 0.12), g = this.g;
    g.save(); g.translate(h[0], h[1]); g.rotate(Math.max(-0.7, Math.min(0.7, Math.atan2(dy, Math.abs(dx)) * (right ? 1 : -1))) + Math.sin(this.t * 6) * 0.05); if (h[2] < 0) g.filter = 'none', g.globalAlpha = 0.85;
    g.drawImage(this.heads[right ? 1 : 0], right ? -s * HEAD.x : -s * (1 - HEAD.x), -s * HEAD.y, s, s); g.restore();
  }
}
const mix = (a, b, t) => { const p = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join(''); };
