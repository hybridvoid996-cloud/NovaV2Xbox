// A full screen black card with a mark painted on it by one fast brush: Gale Fist's awakening shows it for a moment.
// The mark is ours: a ring of wind brushed in one go and one hard slash through the middle, sky blue and white, with spatter.
// show(u, a): u = how far the brush has got (0..1), a = how much the card covers the game. hide() takes it away.
// The painting is worked out once and drawn bit by bit, so a frame only ever adds a few hundred little dabs.
const S = 1024, B = 26;

export class BrushCard {
  constructor() { this.el = null; this.n = 0; this.u = -1; }
  _make() {
    const d = document.createElement('div'); d.className = 'brush-card';
    d.style.cssText = 'position:fixed;inset:0;z-index:30;pointer-events:none;background:#020406;display:none;overflow:hidden';
    const c = document.createElement('canvas'); c.width = c.height = S;
    c.style.cssText = 'position:absolute;left:50%;top:50%;height:92vh;width:92vh;transform:translate(-50%,-50%);filter:drop-shadow(0 0 22px rgba(43,184,232,.75))';
    d.append(c); document.body.append(d); this.el = d; this.c = c; this.g = c.getContext('2d'); this._plan();
  }
  // every dab of every stroke, in the order the brush lays them down
  _plan() {
    let s = 3; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, dabs = [];
    const dry = Array.from({ length: B }, () => R());                     // some bristles run out of ink sooner than others
    // the ring: starts thick and wet at the top left, thins and breaks up as it comes round
    const N1 = 620, a0 = -2.2, sweep = Math.PI * 1.82;
    for (let i = 0; i < N1; i++) {
      const u = i / N1, a = a0 + sweep * u, r = 330 + 14 * Math.sin(u * 9) + 8 * Math.sin(u * 23), w = 175 * Math.min(1, u * 9) * (1 - 0.55 * u);
      dabs.push({ x: S / 2 + Math.cos(a) * r, y: S / 2 + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a), w, dry: 0.08 + 0.55 * u * u, first: i === 0 });
    }
    // the slash: low left to high right, fast, so it frays at the end
    const N2 = 230, x0 = 250, y0 = 760, x1 = 790, y1 = 250, L = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    for (let i = 0; i < N2; i++) {
      const u = i / N2, w = 150 * Math.min(1, u * 6) * (1 - 0.65 * u * u);
      dabs.push({ x: x0 + (x1 - x0) * u + nx * 10 * Math.sin(u * 5), y: y0 + (y1 - y0) * u + ny * 10 * Math.sin(u * 5), nx, ny, w, dry: 0.04 + 0.6 * u * u * u, first: i === 0 });
    }
    // spatter thrown off the end of each stroke
    for (let i = 0; i < 70; i++) {
      const k = R() < 0.5, bx = k ? x1 : S / 2 + Math.cos(a0 + sweep) * 330, by = k ? y1 : S / 2 + Math.sin(a0 + sweep) * 330, a = k ? Math.atan2(y1 - y0, x1 - x0) + (R() - 0.5) * 1.2 : a0 + sweep + Math.PI / 2 + (R() - 0.5) * 1.4, d = 20 + R() * 190;
      dabs.push({ x: bx + Math.cos(a) * d, y: by + Math.sin(a) * d, drop: 4 + R() * 22 * (1 - d / 260) });
    }
    this.dabs = dabs; this.dry = dry; this.split = [N1 / dabs.length, (N1 + N2) / dabs.length];
  }
  _dab(d) {
    const g = this.g;
    if (d.drop) { g.fillStyle = d.drop > 9 ? '#ffffff' : '#5fd8ff'; g.beginPath(); g.arc(d.x, d.y, d.drop, 0, 6.283); g.fill(); return; }
    // each bristle drags a short line from where it was on the last dab: solid streaks, not dots. Three colours, three strokes a dab
    const p = d.first ? d : this.last; this.last = d; g.lineCap = 'round'; g.lineWidth = Math.max(2, d.w / B * 1.9);
    for (const [lo, hi, col] of [[0.72, 1.01, '#2bb8e8'], [0.4, 0.72, '#8fe9ff'], [0, 0.4, '#ffffff']]) {
      g.strokeStyle = col; g.beginPath();
      for (let j = 0; j < B; j++) {
        const k = j / (B - 1) - 0.5, edge = Math.abs(k) * 2; if (edge < lo || edge >= hi || this.dry[j] < d.dry) continue;   // a dry bristle leaves a streak of black
        g.moveTo(p.x + p.nx * k * p.w, p.y + p.ny * k * p.w); g.lineTo(d.x + d.nx * k * d.w, d.y + d.ny * k * d.w);
      }
      g.stroke();
    }
  }
  show(u, a = 1) {
    if (!this.el) this._make();
    if (u < this.u) { this.g.clearRect(0, 0, S, S); this.n = 0; }
    this.u = u; this.el.style.display = 'block'; this.el.style.opacity = a;
    const want = Math.min(this.dabs.length, Math.floor(this.dabs.length * u));
    while (this.n < want) this._dab(this.dabs[this.n++]);
    const k = 1.02 + 0.06 * u; this.c.style.transform = `translate(-50%,-50%) scale(${k}) rotate(${-2 + 3 * u}deg)`;   // the paper drifts toward you while it's painted
  }
  hide() { if (!this.el) return; this.el.style.display = 'none'; this.g.clearRect(0, 0, S, S); this.n = 0; this.u = -1; }
}
