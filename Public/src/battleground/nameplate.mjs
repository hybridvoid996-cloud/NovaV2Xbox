// The fighter's name above the awakening bar. Dragon Slayer: purple gradient letters that ripple, with a dragon circling them.
// Monster Garoku: torn red letters that twitch, on a splash of black ink, with claw marks ripping through them.
// Ember Core: on a slab of cooling lava with flames licking up behind it.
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
    this.red = who === 'garoku'; this.blue = who === 'gale'; this.fire = who === 'ember'; this.rift = who === 'rift'; this.water = who === 'water'; this.stone = who === 'stone'; this.hook = who === 'rusty'; canvas.setAttribute('aria-label', name); this.c = canvas; this.g = canvas.getContext('2d'); this.name = name.toUpperCase(); this.t = 0; this.ph = 0.4; this.acc = 1; this.hot = 0; this.ready = false;
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.k = Math.min(2, Math.max(1, devicePixelRatio || 1)); canvas.width = W * this.k; canvas.height = H * this.k;
    this.heads = this.red || this.blue || this.fire || this.rift || this.water || this.stone || this.hook ? [] : [false, true].map((hot) => this.drawHead(hot)); this.rip = -2;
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
        const face = (a, b, c, d) => (q) => { const r = q.createLinearGradient(0, 14, 0, 41); r.addColorStop(0, a); r.addColorStop(0.42, b); r.addColorStop(0.55, c); r.addColorStop(1, d); q.strokeStyle = this.hook ? '#06161a' : this.stone ? '#0c1408' : this.water ? '#021028' : this.rift ? '#07041a' : this.gal ? '#04051a' : this.red ? '#0a0203' : this.blue ? '#03121c' : this.fire ? '#140602' : '#120626'; q.lineWidth = 7; q.strokeText(ch, 8, 39); q.strokeStyle = this.hook ? '#7a3412' : this.stone ? '#2f6a1a' : this.water ? '#0a4fc0' : this.rift ? '#4a1fb0' : this.gal ? '#2b2c9e' : this.red ? '#5c0710' : this.blue ? '#0d4a6e' : this.fire ? '#7a2004' : '#3b1380'; q.lineWidth = 2.6; q.strokeText(ch, 8, 39); q.fillStyle = r; q.fillText(ch, 8, 39); };
        const hue = i / this.name.length;
        // slivers torn out of every letter, all along the same slant
        const torn = (f) => (q) => { f(q); q.globalCompositeOperation = 'destination-out'; q.lineCap = 'round'; for (let n = 0; n < 3; n++) { const y = 17 + ((i * 13 + n * 9) % 22), x = ((i * 7 + n * 11) % 16) - 2; q.lineWidth = 0.7 + ((i + n) % 3) * 0.45; q.beginPath(); q.moveTo(x, y + 4); q.lineTo(x + w * 0.75, y - 4); q.stroke(); } };
        if (this.hook) { o.a = draw(face('#f0fffb', '#9ff3e0', '#2ec8b0', '#0f6f7a')); o.b = draw(face('#ffffff', '#ffffff', '#ffd8c0', '#e07a40')); } else if (this.stone) { o.a = draw(face('#f4ffe6', '#c9d2c0', '#7f8a78', '#3c4436')); o.b = draw(face('#ffffff', '#f0ffd8', '#a8f070', '#4fc21c')); } else if (this.water) { o.a = draw(face('#ffffff', '#a8f6ff', '#1ec8ff', '#0a55e0')); o.b = draw(face('#ffffff', '#ffffff', '#b8fbff', '#3fdcff')); } else if (this.rift) { o.a = draw(face('#ffffff', mix('#bfe2ff', '#ffc4cc', hue), mix('#8a6bff', '#b25cff', hue), mix('#2f5cff', '#d8204a', hue))); o.b = draw(face('#ffffff', '#ffffff', '#e8dcff', '#b98cff')); } else if (this.gal) { o.a = draw(face('#ffffff', '#e6eeff', '#8ea2ff', '#3a2fc9')); o.b = draw(face('#ffffff', '#ffffff', '#ffc6f2', '#8fe6ff')); } else if (this.blue) { o.a = draw(face('#ffffff', '#cdf6ff', '#5fd8ff', '#1680b8')); o.b = draw(face('#ffffff', '#ffffff', '#bff1ff', '#5fd8ff')); } else if (this.fire) { o.a = draw(face('#fff6e0', '#ffc14a', '#ff7a1c', '#b8300a')); o.b = draw(face('#ffffff', '#fff6e0', '#ffd27a', '#ff7a1c')); } else if (this.red) { o.a = draw(torn(face('#ffe3df', '#ff5a55', '#e8101e', '#7d000c'))); o.b = draw(torn(face('#ffffff', '#fff0ee', '#ff9a92', '#ff1e2c'))); } else {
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
    if (this.gal) this.drawGal(); else if (this.red) this.drawRed(); else if (this.blue) this.drawGale(); else if (this.fire) this.drawEmber(); else if (this.rift) this.drawRift(); else if (this.water) this.drawWater(); else if (this.stone) this.drawStone(); else if (this.hook) this.drawHook(); else this.draw(slow);
  }
  // Galaxy Garoku: the name in starlight, on a patch of night sky, with stars that twinkle and lines that join them
  galaxy(on) {
    if (!this.red || on === !!this.gal) return; this.gal = on; this.name = on ? 'GALAXY GAROKU' : 'MONSTER GAROKU'; this.c.setAttribute('aria-label', on ? 'Galaxy Garoku' : 'Monster Garoku'); this.letters(); this.acc = 1;
  }
  // Gale Fist: thin streaks of wind running behind the letters, faster when he's fighting
  drawGale() {
    const g = this.g, t = this.t, hot = this.hot, x0 = (W - this.len) / 2; g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const y = H / 2 - 14 + i * 6.5, ph = (t * (0.45 + 0.12 * i) * (1 + hot) + i * 0.37) % 1, x = -40 + (W + 80) * ph, L = 46 + 18 * (i % 3); g.strokeStyle = i % 2 ? 'rgba(143,233,255,' + (0.3 + 0.4 * hot) + ')' : 'rgba(255,255,255,' + (0.25 + 0.4 * hot) + ')'; g.lineWidth = i % 3 ? 1.4 : 2.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - L * 0.5, y - 3, x - L, y + 1.5); g.stroke(); }
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue; const lit = Math.min(1, hot * (0.4 + 0.35 * Math.sin(t * 6 - i * 0.6)));
      g.setTransform(this.k, 0, 0, this.k, 0, 0); g.translate(x0 + l.x + l.w / 2 + Math.sin(t * 2.4 - i * 0.5) * 0.8, H / 2 + 3 + Math.sin(t * 1.7 - i * 0.6) * 1); const off = [-l.w / 2 - 8, -28, l.w + 20, 54]; g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = lit; g.drawImage(l.b, ...off); g.globalAlpha = 1; }
    }
  }
  // Water Spirit: the word floats in the sea. One line of swell rolls along behind the letters and another in front of
  // their feet, the letters bob on it, and bubbles come up past them. Rougher when he's fighting
  drawWater() {
    const g = this.g, t = this.t, hot = this.hot, x0 = (W - this.len) / 2, cy = H / 2 + 3, L0 = x0 - 34, L1 = W - L0;
    const sea = (x, o) => Math.sin(x * 0.045 + t * 2.2 + o) * (2 + 2.6 * hot) + Math.sin(x * 0.11 - t * 3.1 + o * 2) * (0.9 + hot);
    const band = (y, o, top, low, foam) => { g.beginPath(); g.moveTo(L0, H); for (let x = L0; x <= L1; x += 6) { const e = Math.min(1, Math.min(x - L0, L1 - x) / 40); g.lineTo(x, y + sea(x, o) + (1 - e) * 24); } g.lineTo(L1, H); g.closePath(); const q = g.createLinearGradient(0, y - 4, 0, y + 24); q.addColorStop(0, top); q.addColorStop(1, low); g.fillStyle = q; g.fill(); g.beginPath(); for (let x = L0 + 14; x <= L1 - 14; x += 6) { const e = Math.min(1, Math.min(x - L0, L1 - x) / 40); g.lineTo(x, y + sea(x, o) + (1 - e) * 24); } g.strokeStyle = foam; g.lineWidth = 1.8; g.lineJoin = 'round'; g.stroke(); };
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, W, H); band(cy - 9, 1.7, 'rgba(10,80,220,.75)', 'rgba(4,20,80,0)', 'rgba(120,225,255,.55)');
    for (let i = 0; i < 9; i++) { const u = (t * (0.28 + 0.05 * (i % 4)) * (1 + hot) + i * 0.37) % 1, x = L0 + 26 + ((i * 97) % Math.max(1, L1 - L0 - 52)) + Math.sin(t * 3 + i) * 3, y = cy + 20 - 44 * u, r = 1.4 + (i % 3) * 1.1; g.globalAlpha = Math.min(1, u * 5) * (1 - u); g.strokeStyle = '#d6fbff'; g.lineWidth = 1.1; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue; const x = x0 + l.x + l.w / 2, lit = Math.min(1, 0.1 + hot * (0.4 + 0.4 * Math.sin(t * 5 - i * 0.7)));
      g.setTransform(this.k, 0, 0, this.k, 0, 0); g.translate(x, cy + sea(x, 0) * 0.55); g.rotate((sea(x + 6, 0) - sea(x - 6, 0)) * 0.03); const off = [-l.w / 2 - 8, -28, l.w + 20, 54]; g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = lit; g.drawImage(l.b, ...off); g.globalAlpha = 1; }
    }
    g.setTransform(this.k, 0, 0, this.k, 0, 0); band(cy + 12, 0, 'rgba(30,200,255,.62)', 'rgba(6,60,200,0)', 'rgba(230,253,255,.9)');
  }
  // Wildstone: the word sits on a broken ledge of rock with moss on top. Two vines grow along it and curl up round the
  // ends, and leaves drift down past the letters. The cracks in the rock glow green and the letters shake when he's fighting
  drawStone() {
    const g = this.g, t = this.t, hot = this.hot, x0 = (W - this.len) / 2, cy = H / 2 + 3, L0 = x0 - 26, L1 = W - L0, top = cy + 12;
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, W, H);
    const edge = (x) => top + ((Math.floor(x / 9) * 37) % 5) - 2;
    g.beginPath(); g.moveTo(L0, top + 3); for (let x = L0 + 9; x <= L1 - 9; x += 9) g.lineTo(x, edge(x)); g.lineTo(L1, top + 3); g.lineTo(L1 - 12, top + 15); for (let x = L1 - 20; x > L0 + 12; x -= 13) g.lineTo(x, top + 14 + ((Math.floor(x / 13) * 29) % 6)); g.lineTo(L0 + 10, top + 15); g.closePath();
    const r = g.createLinearGradient(0, top - 3, 0, top + 18); r.addColorStop(0, 'rgba(120,130,112,.95)'); r.addColorStop(1, 'rgba(40,46,36,.2)'); g.fillStyle = r; g.fill(); g.strokeStyle = '#0c1408'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke();
    g.strokeStyle = 'rgba(111,224,58,' + (0.25 + 0.65 * hot * (0.6 + 0.4 * Math.sin(t * 6))) + ')'; g.lineWidth = 1.3; g.beginPath(); for (let x = L0 + 30; x < L1 - 20; x += 47) { g.moveTo(x, top + 1); g.lineTo(x + 5, top + 7); g.lineTo(x + 1, top + 13); } g.stroke();
    g.fillStyle = '#4fae24'; for (let x = L0 + 8; x < L1 - 8; x += 7) { const h = 2 + ((x * 13) % 4); g.beginPath(); g.moveTo(x - 4, edge(x) + 1); g.quadraticCurveTo(x, edge(x) - h, x + 4, edge(x) + 1); g.fill(); }
    const vine = (s) => { g.beginPath(); for (let i = 0; i <= 40; i++) { const u = i / 40, x = s > 0 ? lerpN(L0 - 2, L1 - 30, u) : lerpN(L1 + 2, L0 + 30, u), y = top + 3 + Math.sin(u * 14 + t * 1.6 * s) * 2.2; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.strokeStyle = '#2f6a1a'; g.lineWidth = 2.2; g.stroke(); const ex = s > 0 ? L0 : L1; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 4.4, rr = 11 - i * 0.5; g.lineTo(ex - s * 2 + Math.cos(a + 1.6) * rr * -s, top - 2 - Math.sin(a + 1.6) * rr * 0.9 - 6); } g.stroke(); for (let i = 1; i < 8; i++) { const u = i / 8, x = s > 0 ? lerpN(L0, L1 - 30, u) : lerpN(L1, L0 + 30, u), y = top + 3 + Math.sin(u * 14 + t * 1.6 * s) * 2.2; leaf(x, y, (i % 2 ? -1 : 1) * 0.9 + Math.sin(t * 2 + i) * 0.15, 3.4); } };
    const leaf = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s, -s * 0.8, s * 2.2, 0); g.quadraticCurveTo(s, s * 0.8, 0, 0); g.fillStyle = '#6fe03a'; g.fill(); g.restore(); };
    for (let i = 0; i < 7; i++) { const u = (t * (0.12 + 0.03 * (i % 3)) * (1 + hot) + i * 0.29) % 1, x = L0 + 30 + ((i * 89) % Math.max(1, L1 - L0 - 60)) + Math.sin(t * 2 + i * 2) * 6, y = cy - 26 + 44 * u; g.globalAlpha = Math.min(1, u * 5) * (1 - u); leaf(x, y, t * 2 + i, 2.6); } g.globalAlpha = 1;
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue; const x = x0 + l.x + l.w / 2, lit = Math.min(1, 0.1 + hot * (0.4 + 0.4 * Math.sin(t * 5 - i * 0.7))), j = hot * 0.7;
      g.setTransform(this.k, 0, 0, this.k, 0, 0); g.translate(x + Math.sin(t * 31 + i * 3) * j, cy + Math.sin(t * 27 + i * 5) * j); g.rotate(((i * 7) % 5 - 2) * 0.012); const off = [-l.w / 2 - 8, -28, l.w + 20, 54]; g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = lit; g.drawImage(l.b, ...off); g.globalAlpha = 1; }
    }
    g.setTransform(this.k, 0, 0, this.k, 0, 0); vine(1); vine(-1);
  }
  // Rusty Hook: the name on a rocking sea. Waves run under the letters, a rusty chain hangs under them, and at the end
  // of it a fishing hook swings. Choppier when he's fighting
  drawHook() {
    const g = this.g, t = this.t, hot = this.hot, x0 = (W - this.len) / 2, cy = H / 2 + 3, L0 = x0 - 22, L1 = W - L0, sea = cy + 14;
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round';
    const wave = (y, a, f, sp, c, w) => { g.beginPath(); for (let x = L0 - 10; x <= L1 + 10; x += 4) { const v = y + Math.sin(x * f + t * sp) * a + Math.sin(x * f * 2.3 - t * sp * 0.7) * a * 0.35; x === L0 - 10 ? g.moveTo(x, v) : g.lineTo(x, v); } g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
    const ch = 1 + hot * 1.4; wave(sea + 6, 1.6 * ch, 0.05, 2.2, 'rgba(15,111,122,.75)', 3); wave(sea + 2, 2 * ch, 0.06, -2.8, 'rgba(46,230,192,' + (0.45 + 0.4 * hot) + ')', 2.2); wave(sea - 1, 1.4 * ch, 0.08, 3.4, 'rgba(216,255,244,' + (0.35 + 0.35 * hot) + ')', 1.3);
    // the chain: links along a sag under the name, rocking with the sea
    const sw = Math.sin(t * 1.6) * (0.18 + 0.2 * hot), ex = L1 - 6, ey = sea + 3, P = (u) => [lerpN(L0 + 4, ex, u), cy - 16 + (ey - cy + 16) * u + Math.sin(Math.PI * u) * 5];
    for (let i = 0; i < 26; i++) { const u = i / 26, [x, y] = P(u), [x2, y2] = P(u + 0.02), a = Math.atan2(y2 - y, x2 - x); g.save(); g.translate(x, y); g.rotate(a + (i % 2 ? Math.PI / 2 * 0.0 : 0)); g.beginPath(); g.ellipse(0, 0, 4.2, i % 2 ? 1.2 : 2.4, 0, 0, TAU); g.strokeStyle = '#2a0e04'; g.lineWidth = 3.4; g.stroke(); g.strokeStyle = i % 3 ? '#c2602e' : '#e07a40'; g.lineWidth = 1.6; g.stroke(); g.restore(); }
    // the hook hanging off the end of it
    g.save(); g.translate(ex, ey); g.rotate(sw); const hk = () => { g.beginPath(); g.moveTo(0, -2); g.lineTo(0, 14); g.arc(-7, 14, 7, 0, Math.PI, false); g.lineTo(-14, 7); g.moveTo(-14, 7); g.lineTo(-10.5, 10.5); }; hk(); g.strokeStyle = '#2a0e04'; g.lineWidth = 6; g.stroke(); hk(); g.strokeStyle = '#c2602e'; g.lineWidth = 3; g.stroke();
    g.beginPath(); g.arc(0, -4, 3, 0, TAU); g.strokeStyle = '#e07a40'; g.lineWidth = 1.8; g.stroke(); g.fillStyle = 'rgba(46,230,192,' + (0.5 + 0.5 * hot * (0.6 + 0.4 * Math.sin(t * 7))) + ')'; g.beginPath(); g.arc(-14, 6.5, 2.2, 0, TAU); g.fill(); g.restore();
    // spray drops jumping out of the waves
    for (let i = 0; i < 6; i++) { const u = (t * (0.5 + 0.1 * (i % 3)) * (1 + hot) + i * 0.17) % 1, x = L0 + 20 + ((i * 71) % Math.max(1, L1 - L0 - 40)), y = sea - Math.sin(Math.PI * u) * (10 + 6 * hot); g.globalAlpha = Math.sin(Math.PI * u) * 0.9; g.fillStyle = i % 2 ? '#d8fff4' : '#2ee6c0'; g.beginPath(); g.arc(x + u * 6, y, 1.4, 0, TAU); g.fill(); } g.globalAlpha = 1;
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue; const x = x0 + l.x + l.w / 2, lit = Math.min(1, 0.1 + hot * (0.4 + 0.4 * Math.sin(t * 5 - i * 0.7))), b = Math.sin(t * 1.8 - i * 0.45) * (1.4 + hot);
      g.setTransform(this.k, 0, 0, this.k, 0, 0); g.translate(x, cy + b); g.rotate(Math.sin(t * 1.8 - i * 0.45 + 1) * 0.04); const off = [-l.w / 2 - 8, -28, l.w + 20, 54]; g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = lit; g.drawImage(l.b, ...off); g.globalAlpha = 1; }
    }
  }
  // Riftbound: a thin purple ring behind the word that turns slowly, and a blue orb and a red orb chasing each other
  // round the name, passing behind it at the top and in front of it at the bottom. Faster and brighter when he's fighting
  drawRift() {
    const g = this.g, t = this.t, hot = this.hot, x0 = (W - this.len) / 2, cx = W / 2, cy = H / 2 + 3, rx = this.len / 2 + 22, ry = 24;
    g.setTransform(this.k, 0, 0, this.k, 0, 0); g.clearRect(0, 0, W, H);
    const bg = g.createRadialGradient(cx, cy, 4, cx, cy, rx); bg.addColorStop(0, 'rgba(70,30,160,' + (0.35 + 0.25 * hot) + ')'); bg.addColorStop(1, 'rgba(20,8,60,0)'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.lineWidth = 1.6; g.strokeStyle = 'rgba(170,120,255,' + (0.35 + 0.35 * hot) + ')'; g.setLineDash([18, 10]); g.lineDashOffset = -t * 30; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.stroke(); g.setLineDash([]);
    const orbsAt = (front) => { for (const [i, c] of [[0, '#2f86ff'], [1, '#ff2238']]) { const w = t * (1.2 + 1.4 * hot) + i * Math.PI, s = Math.sin(w); if ((s > 0) !== front) continue; const x = cx + Math.cos(w) * rx, y = cy + s * ry, r = 5 + 2 * s; const q = g.createRadialGradient(x, y, 0, x, y, r * 2.4); q.addColorStop(0, '#ffffff'); q.addColorStop(0.3, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r * 2.4, 0, TAU); g.fill(); for (let k = 1; k < 6; k++) { const v = w - k * 0.09; g.fillStyle = c; g.globalAlpha = 0.25 * (1 - k / 6); g.beginPath(); g.arc(cx + Math.cos(v) * rx, cy + Math.sin(v) * ry, r * (1 - k / 8), 0, TAU); g.fill(); } g.globalAlpha = 1; } };
    orbsAt(false);
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue; const lit = Math.min(1, 0.15 + hot * (0.4 + 0.35 * Math.sin(t * 5 - i * 0.7)));
      g.setTransform(this.k, 0, 0, this.k, 0, 0); g.translate(x0 + l.x + l.w / 2, cy + Math.sin(t * 2 - i * 0.5) * 1.2); const off = [-l.w / 2 - 8, -28, l.w + 20, 54]; g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = lit; g.drawImage(l.b, ...off); g.globalAlpha = 1; }
    }
    g.setTransform(this.k, 0, 0, this.k, 0, 0); orbsAt(true);
  }
  // Ember Core: the name on a slab of cooling lava with glowing cracks in it, a row of flames licking up behind the letters,
  // embers drifting off the top and a white-hot flash running along the word now and then. All of it burns harder when he's fighting
  emberSlab() {
    const c = document.createElement('canvas'), k = this.k; c.width = W * k; c.height = H * k; const q = c.getContext('2d'); q.scale(k, k);
    const cy = H / 2 + 3, L0 = (W - this.len) / 2 - 24, L1 = (W + this.len) / 2 + 24, n = 46, rnd = (i) => { const z = Math.sin(i * 91.7 + 13.1) * 43758.5; return z - Math.floor(z); };
    const top = [], bot = []; for (let i = 0; i <= n; i++) { const u = i / n, x = L0 + (L1 - L0) * u, end = Math.min(1, Math.min(u, 1 - u) * 7); top.push([x, cy - (4 + 13 * end) - rnd(i) * 4 * end]); bot.push([x, cy + (3 + 12 * end) + rnd(i + 50) * 4 * end]); }
    const shape = () => { q.beginPath(); q.moveTo(L0 - 8, cy - 1); for (const p of top) q.lineTo(...p); q.lineTo(L1 + 8, cy + 1); for (const p of bot.reverse()) q.lineTo(...p); bot.reverse(); q.closePath(); };
    q.save(); q.shadowColor = 'rgba(255,90,20,.9)'; q.shadowBlur = 10; shape(); q.fillStyle = '#ff5a14'; q.fill(); q.restore();
    shape(); const body = q.createLinearGradient(0, cy - 18, 0, cy + 18); body.addColorStop(0, '#2a0f07'); body.addColorStop(0.5, '#140604'); body.addColorStop(1, '#2e0d05'); q.fillStyle = body; q.fill();
    q.lineWidth = 1.6; q.strokeStyle = '#ff7a1c'; q.stroke();
    // the cracks: a few zigzags running along the slab, drawn on their own canvas so they can pulse
    const k2 = document.createElement('canvas'); k2.width = c.width; k2.height = c.height; const r = k2.getContext('2d'); r.scale(k, k); r.lineCap = r.lineJoin = 'round';
    for (let j = 0; j < 7; j++) { let x = L0 + 6 + rnd(j * 7) * (L1 - L0 - 40), y = cy + (rnd(j * 3 + 1) - 0.5) * 22; r.beginPath(); r.moveTo(x, y); for (let s = 0; s < 5; s++) { x = Math.min(L1 - 16, x + 6 + rnd(j * 11 + s) * 10); y += (rnd(j * 5 + s * 3) - 0.5) * 9; y = Math.max(cy - 13, Math.min(cy + 12, y)); r.lineTo(x, y); }
      for (const [col, w] of [['rgba(255,90,20,.55)', 4], ['#ffb347', 1.6], ['#fff1c8', 0.6]]) { r.strokeStyle = col; r.lineWidth = w; r.stroke(); } }
    this.slab = c; this.cracks = k2; this.slabFor = this.len;
  }
  drawEmber() {
    const g = this.g, t = this.t, hot = this.hot, x0 = (W - this.len) / 2, cy = H / 2 + 3, K = () => g.setTransform(this.k, 0, 0, this.k, 0, 0); K(); g.clearRect(0, 0, W, H);
    if (this.slabFor !== this.len) this.emberSlab();
    // flames behind everything, licking up off the top of the slab
    const base = cy - 8, n = 17;
    for (const [lay, tall, wide, a] of [[0, 1, 1, 1], [1, 0.62, 0.5, 1]]) {
      const grad = g.createLinearGradient(0, base, 0, base - 46 * tall); grad.addColorStop(0, lay ? 'rgba(255,246,200,' + a + ')' : 'rgba(255,110,24,' + a + ')'); grad.addColorStop(0.5, lay ? 'rgba(255,196,70,' + a * 0.9 + ')' : 'rgba(240,60,12,' + a * 0.85 + ')'); grad.addColorStop(1, lay ? 'rgba(255,140,30,0)' : 'rgba(150,20,0,0)'); g.fillStyle = grad;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n, x = x0 - 14 + (this.len + 28) * u, fl = Math.sin(t * (7 + i % 4) + i * 2.3) * 0.5 + Math.sin(t * 13.1 + i * 5.7) * 0.25, h = (30 + 10 * fl + 12 * hot) * tall * (0.65 + 0.35 * Math.sin(u * Math.PI)), w = (16 + 5 * Math.sin(i * 1.9)) * wide, sw = Math.sin(t * 5 + i) * 4 + (i % 2 ? 2 : -2);
        g.beginPath(); g.moveTo(x - w / 2, base + 4); g.bezierCurveTo(x - w * 0.7, base - h * 0.35, x - w * 0.1 + sw * 0.6, base - h * 0.6, x + sw, base - h); g.bezierCurveTo(x + w * 0.2 + sw * 0.3, base - h * 0.62, x + w * 0.7, base - h * 0.3, x + w / 2, base + 4); g.closePath(); g.fill();
      }
    }
    // the slab and its cracks, glowing brighter in waves
    g.drawImage(this.slab, 0, 0, W, H); g.globalAlpha = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.6)) + 0.2 * hot; g.drawImage(this.cracks, 0, 0, W, H); g.globalAlpha = 1;
    // a white-hot flash running along the word every few seconds
    const sweep = (t * 0.38) % 1.6 - 0.3;
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue; const lit = Math.min(1, Math.max(0, 1 - Math.abs(sweep - i / this.L.length) * 5) + hot * (0.35 + 0.3 * Math.sin(t * 7 - i * 0.6)) + 0.1 * Math.max(0, Math.sin(t * 3.1 + i * 1.7)));
      K(); g.translate(x0 + l.x + l.w / 2, cy + Math.sin(t * 4 + i * 0.9) * 0.7 + Math.sin(t * 11 + i * 2.3) * 0.6 * hot); const off = [-l.w / 2 - 8, -28, l.w + 20, 54]; g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = lit; g.drawImage(l.b, ...off); g.globalAlpha = 1; }
    }
    // embers drifting up off it
    K(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) { const ph = (t * (0.32 + 0.05 * (i % 5)) * (1 + 1.2 * hot) + i * 0.137) % 1, x = x0 - 12 + ((i * 53) % 97) / 97 * (this.len + 24) + Math.sin(t * 2 + i) * 4 * ph, y = cy - 14 - ph * 36, r = (2.2 - ph * 1.6) * (i % 3 ? 1 : 1.5); g.fillStyle = (i % 3 ? 'rgba(255,140,40,' : 'rgba(255,230,170,') + ((1 - ph) * (0.5 + 0.5 * hot)) + ')'; g.beginPath(); g.arc(x, y, Math.max(0.3, r), 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }
  drawGal() {
    const g = this.g, t = this.t, x0 = (W - this.len) / 2, K = () => g.setTransform(this.k, 0, 0, this.k, 0, 0); K(); g.clearRect(0, 0, W, H);
    const cy = H / 2 + 3, L0 = x0 - 26, L1 = x0 + this.len + 26;
    // a thin band of night behind the name, fading out at both ends
    const band = g.createLinearGradient(L0, 0, L1, 0); band.addColorStop(0, 'rgba(5,7,30,0)'); band.addColorStop(0.18, 'rgba(5,7,30,.82)'); band.addColorStop(0.82, 'rgba(5,7,30,.82)'); band.addColorStop(1, 'rgba(5,7,30,0)');
    g.fillStyle = band; g.fillRect(L0, cy - 17, L1 - L0, 34);
    const line = g.createLinearGradient(L0, 0, L1, 0); line.addColorStop(0, 'rgba(120,220,255,0)'); line.addColorStop(0.3, 'rgba(120,220,255,.9)'); line.addColorStop(0.7, 'rgba(190,120,255,.9)'); line.addColorStop(1, 'rgba(190,120,255,0)');
    g.fillStyle = line; g.fillRect(L0, cy + 16, L1 - L0, 1.5); g.globalAlpha = 0.45; g.fillRect(L0 + 30, cy - 17, L1 - L0 - 60, 1); g.globalAlpha = 1;
    // a few stars with cross spikes, two little constellations between them
    const P = [[-0.04, -0.9, 0], [0.12, -0.55, 2], [0.27, -0.95, 1], [0.5, -1.0, 2], [0.7, -0.6, 0], [0.86, -0.92, 1], [1.04, -0.5, 2], [0.2, 0.95, 2], [0.62, 1.0, 0], [0.95, 0.9, 2]].map(([u, v, c]) => [x0 + u * this.len, cy + v * 15, c]);
    const COL = ['#8fe6ff', '#ff8fe0', '#ffffff'];
    g.lineWidth = 0.8; for (const [path, c] of [[[0, 1, 2], 'rgba(255,140,225,.6)'], [[4, 5, 6], 'rgba(140,225,255,.6)']]) { g.strokeStyle = c; g.beginPath(); path.forEach((i, j) => g[j ? 'lineTo' : 'moveTo'](P[i][0], P[i][1])); g.stroke(); }
    for (const [i, [x, y, c]] of P.entries()) {
      const a = 0.45 + 0.55 * Math.max(0, Math.sin(t * (1.6 + (i % 3) * 0.7) + i * 2.1)), r = (i % 3 === 2 ? 3.2 : 5.5) * (0.75 + 0.35 * a); g.globalAlpha = a; g.strokeStyle = g.fillStyle = COL[c];
      g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); g.beginPath(); g.arc(x, y, 1.1, 0, TAU); g.fill();
    }
    g.globalAlpha = 1; const sweep = (t * 0.45) % 1.8 - 0.4;
    for (const [i, l] of this.L.entries()) {
      if (!l.a) continue; const cx = x0 + l.x + l.w / 2, w = Math.sin(t * 2 - i * 0.5), lit = Math.max(0, 1 - Math.abs(sweep - i / this.L.length) * 6) + this.hot * 0.2;
      K(); g.translate(cx, cy + w * 0.8); const off = [-l.w / 2 - 8, -28, l.w + 20, 54]; g.drawImage(l.a, ...off); if (lit > 0.03) { g.globalAlpha = Math.min(1, lit); g.drawImage(l.b, ...off); g.globalAlpha = 1; }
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
const lerpN = (a, b, t) => a + (b - a) * t;
