// Fight damage you can see: bruises, cuts, scratches, ripped shirt and scuffed pants.
// Every spot is moulded onto the model once when the game loads. Each fighter then just switches spots on,
// so a beaten-up fighter costs at most one extra draw call per body part.
import * as THREE from '/vendor/three/three.module.min.js';

// picture sheet, 4 x 2
const CELL = { bruise: 0, bruise2: 1, cut: 2, scratch: 3, rip: 4, dirt: 5, eye: 6, lip: 7 };
function sheet() {
  const el = document.createElement('canvas'); el.width = 512; el.height = 256; const g = el.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  const cell = (n, fn) => { g.save(); g.beginPath(); g.rect((n % 4) * 128, (n >> 2) * 128, 128, 128); g.clip(); g.translate((n % 4) * 128 + 64, (n >> 2) * 128 + 64); fn(); g.restore(); };
  const blob = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.55, `rgba(${col},${a * 0.6})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(-64, -64, 128, 128); };
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  const slash = (pts, w) => { line(pts, w + 9, 'rgba(150,40,45,.28)'); line(pts, w + 2, 'rgba(96,12,18,.9)'); line(pts, w * 0.5, 'rgba(176,28,34,1)'); };
  cell(0, () => { blob(0, 0, 58, '120,62,70', 0.55); blob(-6, 4, 42, '78,38,92', 0.85); blob(10, -8, 20, '52,26,70', 0.7); });
  cell(1, () => { blob(6, 0, 56, '132,82,66', 0.5); blob(8, 6, 34, '96,40,62', 0.8); blob(-16, -10, 24, '80,40,86', 0.7); });
  cell(2, () => { slash([[-40, 26], [-14, 6], [8, -2], [40, -26]], 6); });
  cell(3, () => { for (const o of [-22, 0, 22]) slash([[-34 + o * 0.3, o + 14], [0, o], [36 + o * 0.2, o - 16]], 3.4); });
  cell(4, () => { g.fillStyle = 'rgba(0,0,0,.45)'; const rag = (k) => { g.beginPath(); [[-46, 4], [-24, -9], [-10, -5], [12, -18], [44, -10], [22, 2], [30, 10], [4, 9], [-12, 19], [-20, 8]].forEach(([x, y], i) => (i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k))); g.closePath(); g.fill(); }; rag(1.12); g.fillStyle = '#b88d7a'; rag(1); slash([[-26, 4], [0, -4], [24, -8]], 3); });
  cell(5, () => { for (let i = 0; i < 9; i++) blob(Math.random() * 64 - 32, Math.random() * 64 - 32, 14 + Math.random() * 18, '126,118,112', 0.42); for (let i = 0; i < 7; i++) { const x = Math.random() * 60 - 30, y = Math.random() * 60 - 30; line([[x - 12, y + 4], [x + 12, y - 4]], 2, 'rgba(160,152,146,.6)'); } });
  cell(6, () => { blob(0, 4, 54, '92,40,78', 0.8); blob(0, 14, 34, '54,24,70', 0.85); });
  cell(7, () => { blob(0, 0, 34, '140,50,52', 0.5); slash([[-12, -14], [-4, 0], [-8, 16]], 5); line([[-8, 16], [-7, 34]], 4, 'rgba(140,18,24,.85)'); });
  const t = new THREE.CanvasTexture(el); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// [part, picture, across -1..1, up 0..1, which side, size, turn, shows blood]
const SPOTS = [
  ['head', 'eye', 0.36, 0.56, 'f', 0.62, 0, 0], ['head', 'cut', -0.42, 0.8, 'f', 0.46, 0.3, 1], ['head', 'lip', 0.12, 0.2, 'f', 0.42, 0.2, 1], ['head', 'bruise', -0.5, 0.3, 'f', 0.56, 0, 0], ['head', 'scratch', 0.1, 0.45, 'l', 0.56, 0.2, 1], ['head', 'bruise2', 0, 0.5, 'r', 0.6, 0, 0], ['head', 'bruise2', 0.1, 0.5, 'b', 0.6, 1, 0],
  ['torso', 'rip', -0.36, 0.7, 'f', 0.95, 0.35, 1], ['torso', 'dirt', 0.4, 0.35, 'f', 1.05, 0, 0], ['torso', 'rip', 0.42, 0.66, 'f', 0.75, -0.5, 1], ['torso', 'rip', -0.1, 0.25, 'f', 0.8, 0.1, 1], ['torso', 'dirt', -0.3, 0.6, 'b', 1.2, 0.8, 0], ['torso', 'rip', 0.3, 0.45, 'b', 0.95, 0.5, 1], ['torso', 'dirt', 0.35, 0.2, 'b', 1, 2, 0],
  ['armL', 'bruise', 0, 0.5, 'f', 0.72, 0, 0], ['armL', 'scratch', 0, 0.42, 'l', 0.7, 0.2, 1], ['armL', 'cut', 0.1, 0.6, 'b', 0.6, 1, 1], ['armR', 'cut', 0.1, 0.5, 'f', 0.62, -0.4, 1], ['armR', 'bruise2', 0, 0.45, 'r', 0.74, 0, 0], ['armR', 'scratch', 0, 0.5, 'b', 0.66, 0.6, 1],
  ['legL', 'dirt', 0, 0.45, 'f', 0.85, 0, 0], ['legL', 'dirt', 0, 0.5, 'b', 0.85, 1, 0], ['legR', 'rip', 0, 0.45, 'f', 0.7, 0.5, 1], ['legR', 'dirt', 0, 0.45, 'b', 0.85, 2, 0],
];
const SIDE = { f: [0, 0, 1], b: [0, 0, -1], l: [1, 0, 0], r: [-1, 0, 0] }, G = 5;
let kit = null;

// press a little grid of points onto the surface of the part, like a sticker
function build(f) {
  const map = sheet(), mat = new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const parts = {}, ray = new THREE.Raycaster(), n = new THREE.Vector3(), u = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), mid = new THREE.Vector3(), solid = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  SPOTS.forEach(([part, pic, x, y, side, size, turn, red], id) => {
    const li = f.limb[part], geo = f.parts.geos[part]; geo.computeBoundingBox();
    const b = geo.boundingBox.clone(); if (li) b.min.y = li.top;                // limbs: stay above the knee/elbow so it never stretches
    const P = parts[part] || (parts[part] = { pos: [], nor: [], uv: [], spots: [] }), mesh = new THREE.Mesh(geo, solid); mesh.updateMatrixWorld();
    b.getCenter(mid); n.fromArray(SIDE[side]); u.crossVectors(up, n);
    const half = new THREE.Vector3().subVectors(b.max, b.min).multiplyScalar(0.5), w = Math.abs(u.x) > 0.5 ? half.x : half.z, cx = x * w, cy = b.min.y + (b.max.y - b.min.y) * y;
    const co = Math.cos(turn), si = Math.sin(turn), c = CELL[pic], base = P.pos.length / 3, ok = [], idx = [];
    for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) {
      const a = (i / G - 0.5) * size, d = (j / G - 0.5) * size, px = cx + a * co - d * si, py = cy + a * si + d * co;
      o.copy(mid).addScaledVector(u, px).addScaledVector(n, 4); o.y = py; ray.set(o, n.clone().negate());
      const h = ray.intersectObject(mesh)[0], good = h && py <= b.max.y + 0.01 && (!li || py >= b.min.y - 0.01);
      ok.push(!!good); const s = good ? h.point.addScaledVector(h.face.normal, 0.014) : o, fn = good ? h.face.normal : n;
      P.pos.push(s.x, s.y, s.z); P.nor.push(fn.x, fn.y, fn.z); P.uv.push((c % 4 + 0.02 + i / G * 0.96) / 4, 1 - ((c >> 2) + 0.98 - j / G * 0.96) / 2);
    }
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const k = j * (G + 1) + i, q = [k, k + 1, k + G + 2, k + G + 1]; if (q.every((v) => ok[v])) idx.push(...[q[0], q[1], q[2], q[0], q[2], q[3]].map((v) => v + base)); }
    P.spots.push({ id, part, side, red, idx });
  });
  for (const k in parts) { const P = parts[k], A = (a, s) => new THREE.BufferAttribute(new Float32Array(a), s); P.position = A(P.pos, 3); P.normal = A(P.nor, 3); P.uvs = A(P.uv, 2); }
  return { mat, parts, spots: Object.values(parts).flatMap((p) => p.spots) };
}

export class Scars {
  constructor(f) {
    if (!kit) kit = build(f);
    this.f = f; this.has = []; this.wear = 0; this.calm = 0; this.mesh = {};
    for (const k in kit.parts) {
      const P = kit.parts[k], g = new THREE.BufferGeometry(); g.setAttribute('position', P.position); g.setAttribute('normal', P.normal); g.setAttribute('uv', P.uvs);
      const ix = new THREE.BufferAttribute(new Uint16Array(P.spots.reduce((s, x) => s + x.idx.length, 0)), 1); g.setIndex(ix); g.setDrawRange(0, 0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
      const m = new THREE.Mesh(g, kit.mat); m.visible = false; f.j[k].add(m); this.mesh[k] = m;
    }
  }
  // from = which side the hit came from: f, b, l, r. Every 8 damage or so leaves a new mark
  hurt(dmg, from, blood) {
    this.calm = 0; this.wear += dmg;
    while (this.wear >= 8) {
      this.wear -= 8;
      const free = kit.spots.filter((s) => !this.has.includes(s) && (blood || !s.red)); if (!free.length) return;
      const near = free.filter((s) => s.side === from), list = near.length ? near : free, face = list.filter((s) => s.part === 'head' || s.part === 'torso'), pick = face.length && Math.random() < 0.7 ? face : list;
      this.has.push(pick[Math.floor(Math.random() * pick.length)]); this.draw();
    }
  }
  draw() {
    for (const k in this.mesh) {
      const m = this.mesh[k], ix = m.geometry.index; let n = 0; for (const s of this.has) if (s.part === k) { ix.array.set(s.idx, n); n += s.idx.length; }
      ix.needsUpdate = true; m.geometry.setDrawRange(0, n); m.visible = n > 0;
    }
  }
  // marks stay after the fight, then heal one by one once nobody has hit them for a good while
  update(dt) { if (this.has.length && (this.calm += dt) > 60) { this.calm = 50; this.has.shift(); this.draw(); } }
  noBlood() { this.has = this.has.filter((s) => !s.red); this.draw(); }
  clear() { this.has.length = 0; this.wear = 0; this.draw(); }
}
