// Dragon Slayer's dragon: a sculpted head with real eyes, teeth, horns and a flowing mane, and a long scaled
// body with a pale plated belly, fins, four clawed legs and a tail fan. The body follows wherever the head has been.
// The scales are real surface detail (a height map turned into light and shadow), lit by the same sun as the arena,
// with purple light burning in the gaps between them. Everything is made here in code, there is no model to download.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';

const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z), mixn = (a, b, t) => a + (b - a) * t;
const bump = (a, b, w) => Math.exp(-(((a - b) / w) ** 2)), sm = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = (h) => new THREE.Color(h), INDIGO = rgb(0x2a1170), VIOLET = rgb(0x6a34e6), LILAC = rgb(0xa98bf5), BELLY = rgb(0xe2d3ff), DARK = rgb(0x12052e), FLESH = rgb(0x5a1440);
// smooth curve through a table of [z, ...values]
function table(rows, z) {
  let i = 0; while (i < rows.length - 2 && z > rows[i + 1][0]) i++;
  const p0 = rows[Math.max(0, i - 1)], p1 = rows[i], p2 = rows[i + 1], p3 = rows[Math.min(rows.length - 1, i + 2)], t = c01((z - p1[0]) / (p2[0] - p1[0]));
  return p1.slice(1).map((_, k) => { const a = p0[k + 1], b = p1[k + 1], c = p2[k + 1], d = p3[k + 1]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); });
}

// ---------- scales ----------
// h(x, y) gives [how high the surface is, how bright it is]. Gives back the shade and the light direction for every pixel
function relief(N, depth, h) {
  const H = new Float32Array(N * N), col = new Uint8Array(N * N * 4), nor = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const [a, s] = h(x / N, y / N), i = y * N + x; H[i] = a; const k = Math.max(0, Math.min(255, s * 255)); col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = k; col[i * 4 + 3] = Math.min(1, a) * 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = (H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N]) * depth, dy = (H[(y + 1) % N * N + x] - H[(y + N - 1) % N * N + x]) * depth, l = Math.hypot(dx, dy, 1);
    nor[i * 4] = (-dx / l * 0.5 + 0.5) * 255; nor[i * 4 + 1] = (-dy / l * 0.5 + 0.5) * 255; nor[i * 4 + 2] = (1 / l * 0.5 + 0.5) * 255; nor[i * 4 + 3] = 255;
  }
  const tex = (d, srgb) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: tex(col, true), normalMap: tex(nor, false) };
}
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
// the head: small rounded plates of different sizes
function plates(N, C) {
  const px = [], py = []; for (let j = 0; j < C; j++) for (let i = 0; i < C; i++) { px.push(i + 0.15 + 0.7 * hash(i, j)); py.push(j + 0.15 + 0.7 * hash(i + 40, j + 9)); }
  return relief(N, N / 90, (u, v) => {
    const x = u * C, y = v * C, ix = Math.floor(x), iy = Math.floor(y); let a = 9, b = 9, id = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const qx = (ix + i + C) % C, qy = (iy + j + C) % C, k = qy * C + qx, dx = px[k] + (ix + i - qx) - x, dy = py[k] + (iy + j - qy) - y, d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d; }
    const e = sm(0, 0.3, b - a); return [e * (0.75 + 0.25 * (1 - a)), (0.36 + 0.64 * e) * (0.8 + 0.2 * hash(id, 3))];
  });
}
// the body: pointed scales that overlap toward the tail, and wide plates along the belly. u: 0.25 = back, 0.75 = belly
function coat(N, C) {
  return relief(N, N / 80, (u, v) => {
    const be = Math.abs(u - 0.75), y = v * C;
    if (be < 0.125) { const q = (y / 2) % 1, w = 1 - (be / 0.125) ** 4, h = sm(0, 0.12, q) * (0.55 + 0.45 * q) * sm(1, 0.93, q) * (0.35 + 0.65 * w); return [h, 0.42 + 0.58 * sm(0, 0.5, h)]; }
    for (let k = 1; k >= 0; k--) {
      const r = Math.floor(y) - k, l = (y - r) / 1.95, off = ((r % 2) + 2) % 2 * 0.5, x = u * C + off, q = x - Math.floor(x) - 0.5, w = l > 0.35 ? 0.55 * Math.sqrt(Math.max(0, 1 - ((l - 0.35) / 0.65) ** 1.7)) : 0.55;
      if (Math.abs(q) < w) { const s = Math.abs(q) / w, h = (0.4 + 0.5 * l) * (1 - s ** 3 * 0.55) + 0.14 * bump(q, 0, 0.07), id = hash(((Math.floor(x) % C) + C) % C, ((r % C) + C) % C); return [h, (0.4 + 0.5 * sm(0.3, 0.8, h) + 0.2 * bump(q, 0, 0.1) * l) * (0.78 + 0.22 * id)]; }
    }
    return [0, 0.2];
  });
}

// ---------- shapes ----------
// paints every corner of a shape. f(x, y, z, i) -> colour
const paint = (g, f) => { const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), p.getY(i), p.getZ(i), i); c[i * 3] = q.r; c[i * 3 + 1] = q.g; c[i * 3 + 2] = q.b; } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
const lerpC = (a, b, t) => new THREE.Color().copy(a).lerp(b, c01(t));
// a shape pulled along z whose outline comes from a table, then pushed around by `sculpt`. Scales stay the same size everywhere
function loft(rows, z0, z1, nu, nv, sculpt) {
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, z = z0 + (z1 - z0) * (v + 0.06 * Math.sin(Math.PI * v)), [hw, top, bot] = table(rows, z), ring = [];
    for (let i = 0; i <= nu; i++) { const th = Math.PI / 2 + i / nu * TAU, c = Math.cos(th), s = Math.sin(th), x = hw * Math.sign(c) * Math.abs(c) ** 0.86, y = s >= 0 ? top * s ** 0.9 : bot * Math.abs(s) ** 0.55; ring.push(sculpt(x, y, z, s)); }
    let d = 0; const len = [0]; for (let i = 1; i <= nu; i++) { d += Math.hypot(ring[i][0] - ring[i - 1][0], ring[i][1] - ring[i - 1][1], ring[i][2] - ring[i - 1][2]); len.push(d); }
    ring.forEach((p, i) => { pos.push(...p); const l = i / nu > 0.5 ? d - len[i] : len[i]; uv.push(l / 1.7, z / 1.7); });
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // the seam runs along the top: share its normals so it doesn't show
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
// a tube along a curve. r(t) = thickness, flat = squash it into a blade. g.w = how far along each corner is
function limb(pts, r, seg = 10, side = 7, flat = 1) {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, 1, side, false), p = g.attributes.position, q = V(0, 0, 0), w = new Float32Array(p.count), uv = g.attributes.uv, L = c.getLength();
  for (let j = 0; j <= seg; j++) { const t = j / seg, k = r(t); c.getPointAt(t, q); for (let i = 0; i <= side; i++) { const n = j * (side + 1) + i, f = flat === 1 ? 1 : flat + (1 - flat) * Math.abs(Math.cos(i / side * TAU)); p.setXYZ(n, q.x + (p.getX(n) - q.x) * k * f, q.y + (p.getY(n) - q.y) * k * f, q.z + (p.getZ(n) - q.z) * k * f); w[n] = t; uv.setXY(n, i / side * r(0) * 3, t * L / 1.7); } }
  g.computeVertexNormals(); g.w = w; return g;
}
const taper = (r, pow = 0.8) => (t) => r * Math.max(0.004, 1 - t) ** pow;
// horns: ridged rings near the root, dark to pale
const horn = (pts, r, seg = 22) => { const g = limb(pts, (t) => r * Math.max(0.004, 1 - t) ** 0.75 * (1 + 0.1 * Math.sin(t * 62) * (1 - t) ** 1.5), seg, 9), w = g.w; return paint(g, (x, y, z, i) => lerpC(rgb(0x4a3a78), rgb(0xfff6ff), w[i] ** 0.7 * 1.15)); };
const tooth = (p, d, r) => { const g = limb([p, p.clone().addScaledVector(d, 0.55).add(V(0, 0, 0.03)), p.clone().add(d).add(V(0, 0, -0.05))], taper(r, 0.65), 6, 7), w = g.w; return paint(g, (x, y, z, i) => lerpC(rgb(0xd8bfa8), rgb(0xfffdf8), w[i] * 2.4)); };

const UP = [[-1.9, 0.72, 0.78, -0.72], [-1.3, 0.98, 1, -0.6], [-0.6, 1.14, 1.06, -0.34], [0.1, 1.04, 0.9, -0.16], [0.7, 0.78, 0.64, -0.12], [1.3, 0.6, 0.49, -0.13], [1.9, 0.53, 0.42, -0.12], [2.4, 0.58, 0.46, -0.06], [2.8, 0.46, 0.36, 0], [3.02, 0.06, 0.1, 0.06]];
const LOW = [[-0.9, 0.86, 0.02, -0.62], [-0.2, 0.96, 0.02, -0.6], [0.5, 0.78, 0, -0.48], [1.2, 0.56, 0, -0.38], [1.9, 0.48, 0, -0.36], [2.45, 0.46, 0, -0.34], [2.75, 0.3, 0, -0.22], [2.88, 0.03, 0, -0.03]];
// how close a point is to the brow: a ridge from the top of the snout, up and out over the eye
const brow = (ax, z) => { const u = c01((1.15 - z) / 1.75), bx = 0.26 + 0.74 * u ** 0.9; return bump(ax, bx, 0.15) * sm(1.35, 0.95, z) * sm(-1.05, -0.45, z) * (0.5 + 0.7 * u); };
const sculptUp = (x, y, z, s) => {
  const ax = Math.abs(x), sg = x < 0 ? -1 : 1, on = sm(-0.05, 0.3, s);
  y += on * (0.42 * brow(ax, z) + (0.13 + 0.06 * Math.sin(z * 11)) * bump(ax, 0, 0.13) * sm(2.3, 1.9, z) * sm(-1.6, -1, z)                 // brow, and the bony ridge down the middle
    + 0.2 * bump(z, 2.5, 0.26) * bump(ax, 0.34, 0.18) - 0.2 * bump(z, 2.72, 0.12) * bump(ax, 0.33, 0.1)                                    // nostrils
    - 0.14 * bump(ax, 0.24, 0.1) * sm(0.4, 0.9, z) * sm(2.2, 1.7, z) + 0.05 * Math.sin(z * 14) * bump(ax, 0.4, 0.14) * sm(0.9, 1.3, z) * sm(2.3, 1.9, z));        // wrinkled snout
  x -= sg * 0.2 * bump(z, 0.52, 0.3) * bump(y, 0.42, 0.24) * on;                                                                            // eye socket
  x += sg * (0.2 * bump(z, -0.35, 0.42) * bump(s, 0.15, 0.4) + 0.07 * bump(s, 0.05, 0.14) * sm(0, 0.5, z) + 0.06 * bump(z, 1.95, 0.22) * bump(s, 0.1, 0.35));      // cheekbone, lip, fang bulge
  if (s < 0.2) y -= 0.07 * Math.sin(z * 4.6 + 0.6) * sm(-0.2, 0.4, z) * sm(2.8, 2.3, z) * bump(s, 0, 0.5);
  return [x, y, z];
};
const edge = (rows, z, k) => table(rows, z)[0] * k;
const headTone = (x, y, z) => {
  const ax = Math.abs(x), [hw, top] = table(UP, z), h = c01((y + 0.15) / (top + 0.15)), c = lerpC(LILAC, VIOLET, sm(0, 0.4, h)); c.lerp(INDIGO, 0.75 * sm(0.55, 1, h) * (1 - 0.8 * c01(brow(ax, z) * 1.4)));
  c.lerp(LILAC, 0.5 * c01(brow(ax, z))); c.lerp(DARK, 0.85 * bump(z, 0.55, 0.26) * bump(y, 0.42, 0.2) * sm(0.35, 0.55, ax)); c.lerp(DARK, 0.9 * bump(z, 2.74, 0.1) * bump(ax, 0.33, 0.1) * sm(0.2, 0.35, y)); if (y < -0.04 && ax < hw * 0.84) c.copy(z > -0.5 ? FLESH : BELLY); return c;      // roof of the mouth, then its throat
};
const KEEP = new Set(['position', 'normal', 'uv', 'color']);

const N3 = 'float dh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float dn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+1.),f.x),f.y);}';

export class Dragon {
  constructor(scene, low) {
    this.t = 0; this.keep = 0; this.low = low; this.q = V(0, 0, 0); this.hist = [];
    this.U = { dT: { value: 0 }, dA: { value: 1 }, dHot: { value: 0 }, dFire: { value: 0 }, dCel: { value: 0 }, cA: { value: rgb(0) }, cB: { value: rgb(0) }, cC: { value: rgb(0) }, cI: { value: rgb(0) }, dOut: { value: 0.05 } };
    // the outline: every part again, inside out and a little fatter, in one dark colour. Only there in the drawn look
    this.inks = []; const line = (grow) => new THREE.ShaderMaterial({ uniforms: { cI: this.U.cI, g: grow, dA: this.U.dA }, side: THREE.BackSide, vertexShader: 'uniform float g;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normalize(normal)*g,1.);}', fragmentShader: 'uniform vec3 cI;uniform float dA;void main(){if(dA<.5)discard;gl_FragColor=vec4(cI,1.);}' });
    this.inkHead = line({ value: 0.055 }); this.inkBody = line(this.U.dOut); this.ink = (m, to, body) => { const x = new THREE.Mesh(m.geometry, body ? this.inkBody : this.inkHead); x.frustumCulled = false; x.visible = false; x.matrixAutoUpdate = m.matrixAutoUpdate; to.add(x); this.inks.push(x); };
    const root = this.root = new THREE.Group(); root.visible = false; scene.add(root); const head = this.head = new THREE.Group(); root.add(head);
    const skinT = plates(low ? 256 : 512, 14), coatT = coat(low ? 512 : 1024, 24); this.textures = [skinT.map, skinT.normalMap, coatT.map, coatT.normalMap];
    const skin = this.make({ ...skinT, normalScale: new THREE.Vector2(0.9, 0.9) }, 1), coatM = this.make({ ...coatT }, 3), bone = this.make({ roughness: 0.42, metalness: 0.05 }, 0), hair = this.make({ roughness: 0.6, metalness: 0, side: THREE.DoubleSide }, 2);
    const add = (geos, mat, to) => { for (const g of geos) for (const k of Object.keys(g.attributes)) if (!KEEP.has(k) && !(mat === hair && k === 'sway')) g.deleteAttribute(k); const m = new THREE.Mesh(geos.length > 1 ? mergeGeometries(geos) : geos[0], mat); m.frustumCulled = false; m.castShadow = !low; to.add(m); if (to !== root) this.ink(m, to, false); return m; };

    // ---- head ----
    add([paint(loft(UP, -1.9, 3.02, low ? 40 : 64, low ? 48 : 84, sculptUp), headTone)], skin, head);
    const horns = [], mane = []; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const strand = (pts, r, flat = 0.4, tip = 0xe9c6ff, seg = low ? 6 : 10) => { const g = limb(pts, (t) => r * Math.sin(Math.PI * (0.28 + 0.72 * Math.min(1, t))) ** 0.8 + 0.003, seg, seg > 12 ? 7 : 5, flat), w = g.w; paint(g, (x, y, z, i) => w[i] < 0.5 ? lerpC(rgb(0x2c0f80), rgb(0x7c3dff), w[i] * 2) : lerpC(rgb(0x7c3dff), rgb(tip), (w[i] - 0.5) * 2)); g.setAttribute('sway', new THREE.BufferAttribute(w, 1)); return g; };
    for (const m of [-1, 1]) {
      horns.push(horn([V(m * 0.46, 0.92, -0.45), V(m * 0.78, 1.5, -1.1), V(m * 1.02, 1.85, -2.1), V(m * 1.5, 2.35, -3.1), V(m * 1.75, 3.05, -3.75)], 0.27), horn([V(m * 0.96, 1.72, -1.8), V(m * 1.45, 1.95, -2.15), V(m * 1.95, 2.5, -2.35)], 0.13, 12));
      horns.push(horn([V(m * 0.98, 0.45, -0.75), V(m * 1.45, 0.62, -1.3), V(m * 1.75, 0.95, -2.05)], 0.17, 14)); for (let i = 0; i < 3; i++) horns.push(horn([V(m * (1.08 - i * 0.05), 0.08 - i * 0.22, -0.65), V(m * (1.5 - i * 0.1), -i * 0.34, -1.1), V(m * (1.72 - i * 0.14), 0.05 - i * 0.46, -1.7)], 0.13 - i * 0.015, 10));
      horns.push(horn([V(m * 0.2, 0.36, 2.3), V(m * 0.22, 0.74, 2.2), V(m * 0.24, 0.92, 1.96)], 0.12, 10));
      // long whiskers from the nose
      mane.push(strand([V(m * 0.5, 0.16, 2.45), V(m * 1.0, 0.05, 2.75), V(m * 1.5, -0.15, 2.2), V(m * 1.75, 0.1, 1), V(m * 2.2, 0.5, -0.4), V(m * 2.35, 0.25, -2)], 0.07, 1, 0xe9c6ff, 34)); mane.push(strand([V(m * 0.42, -0.02, 2.3), V(m * 0.8, -0.35, 2.3), V(m * 1.05, -0.75, 1.5), V(m * 1.3, -0.7, 0.3)], 0.045, 1, 0xe9c6ff, 26));
    }
    // the mane: long locks in rows around the back of the skull
    for (let r = 0; r < (low ? 3 : 5); r++) for (let i = 0, n = low ? 9 : 13; i < n; i++) {
      const th = -0.55 + (i + 0.5 * (r % 2)) / (n - 1) * (Math.PI + 1.1), z = -0.7 - r * 0.27, [hw, top, bot] = table(UP, Math.max(-1.9, z)), c = Math.cos(th), s = Math.sin(th), x = c * hw * 0.9, y = s > 0 ? s * top * 0.9 : -s * bot * 0.9, L = 1.7 + rnd() * 1.5, k = 0.35 + rnd() * 0.3;
      mane.push(strand([V(x, y, z), V(x * 1.45 + c * 0.1, y * 1.4 + 0.1, z - L * 0.28), V(x * 1.6 + c * k, y * 1.55 + k * 0.5, z - L * 0.65), V(x * 1.5 + c * k * 1.5 + (rnd() - 0.5) * 0.5, y * 1.45 + k, z - L)], 0.17 + rnd() * 0.08, 0.35, rnd() < 0.4 ? 0xffffff : 0xd9a8ff));
    }
    const teeth = [], row = (rows, dir, y0, n, list) => {
      for (const m of [-1, 1]) for (let i = 0; i < n; i++) { const z = 0.25 + 2.3 * i / (n - 1), big = i === n - 2 ? 2.1 : i === n - 5 ? 1.5 : 0.75 + 0.35 * hash(i, dir + 4), x = m * edge(rows, z, 0.86); list.push(tooth(V(x, y0, z), V(m * 0.05, dir * 0.27 * big, 0), 0.075 * Math.min(1.5, 0.6 + big * 0.45))); }
      for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6 * 2 - 1; list.push(tooth(V(q * 0.3, y0 + (dir < 0 ? 0.04 : 0), 2.82 - 0.1 * q * q - (dir > 0 ? 0.14 : 0)), V(0, dir * (0.17 + 0.12 * Math.abs(q)), 0), 0.06)); }
    };
    row(UP, -1, -0.07, low ? 9 : 13, teeth); add([...horns, ...teeth], bone, head);

    // ---- jaw: hinged at the cheeks ----
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -0.22, -0.55); head.add(jaw); const J = (g) => g.translate(0, 0, 0.55);
    add([J(paint(loft(LOW, -0.9, 2.88, low ? 30 : 44, low ? 30 : 48, (x, y, z, s) => [x * (1 + 0.1 * bump(s, 0, 0.2)), y + (s > 0 ? -0.1 * (1 - (x / (table(LOW, z)[0] + 0.01)) ** 2) : 0), z]), (x, y, z) => z > -0.35 && y > -0.09 && Math.abs(x) < table(LOW, z)[0] * 0.86 ? FLESH : lerpC(BELLY, VIOLET, sm(-0.42, -0.05, y))))], skin, jaw);
    const lo = []; row(LOW, 1, 0, low ? 8 : 12, lo);
    const tongue = limb([V(0, -0.12, -0.2), V(0, 0.02, 0.8), V(0, 0.12, 1.6), V(0, 0.05, 2.3)], (t) => 0.3 * (1 - t) ** 0.45 + 0.02, 14, 9, 1); tongue.scale(1, 0.55, 1); paint(tongue, () => rgb(0xd0407a)); add([...lo, tongue].map(J), bone, jaw);
    const beard = []; for (let i = 0, n = low ? 4 : 8; i <= n; i++) { const q = i / n * 2 - 1, h = Math.abs(q); beard.push(J(strand([V(q * 0.3, -0.3, 2.2 - h * 0.9), V(q * 0.4, -0.75, 2.1 - h), V(q * 0.5, -1.25 + 0.3 * h, 1.5 - h), V(q * 0.7, -1.5 + 0.5 * h, 0.7 - h)], 0.14, 0.4))); } add(beard, hair, jaw);

    // ---- eyes: a burning iris with a slit, under a heavy lid ----
    const ec = document.createElement('canvas'); ec.width = ec.height = 128; const eg = ec.getContext('2d'), gr = eg.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, '#fff3c4'); gr.addColorStop(0.35, '#ffb02e'); gr.addColorStop(0.75, '#f2560c'); gr.addColorStop(1, '#5c1000'); eg.fillStyle = gr; eg.fillRect(0, 0, 128, 128);
    eg.strokeStyle = 'rgba(120,25,0,.5)'; for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; eg.lineWidth = 1 + (i % 3); eg.beginPath(); eg.moveTo(64 + Math.cos(a) * 20, 64 + Math.sin(a) * 20); eg.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); eg.stroke(); } eg.fillStyle = '#12010a'; eg.beginPath(); eg.ellipse(64, 64, 8, 52, 0, 0, TAU); eg.fill(); eg.fillStyle = '#fff'; eg.beginPath(); eg.arc(48, 42, 7, 0, TAU); eg.fill();
    const et = new THREE.CanvasTexture(ec); et.colorSpace = THREE.SRGBColorSpace; this.eyeMat = new THREE.MeshBasicMaterial({ map: et, fog: false }); const eyeG = new THREE.SphereGeometry(0.24, 18, 12, 0, Math.PI, 0.4, Math.PI - 0.8), lidG = paint(new THREE.SphereGeometry(0.275, 18, 8, 0, TAU, 0, 1.12), () => INDIGO); this.flare = [];
    const fc = document.createElement('canvas'); fc.width = fc.height = 64; const fg = fc.getContext('2d'), g2 = fg.createRadialGradient(32, 32, 0, 32, 32, 32); g2.addColorStop(0, 'rgba(255,255,255,1)'); g2.addColorStop(0.25, 'rgba(255,255,255,.4)'); g2.addColorStop(1, 'rgba(255,255,255,0)'); fg.fillStyle = g2; fg.fillRect(0, 0, 64, 64); const ft = new THREE.CanvasTexture(fc);
    const glow = (c, x, y, z) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(x, y, z); head.add(s); return s; };
    for (const m of [-1, 1]) {
      const e = new THREE.Group(); e.position.set(m * 0.63, 0.47, 0.5); e.rotation.set(0, m * 0.95, 0); head.add(e); const ball = new THREE.Mesh(eyeG, this.eyeMat), lid = new THREE.Mesh(lidG, skin); lid.rotation.set(0.42, 0, m * -0.4); e.add(ball, lid);
      this.flare.push(glow(0xff7a1e, m * 0.9, 0.5, 0.7));
    }
    this.halo = glow(0x7a3dff, 0, 0, -1.6); this.throat = glow(0xc26bff, 0, -0.35, 0.9); add(mane, hair, head);      // light around it, and in the back of its throat

    // ---- body ----
    const RN = this.RN = low ? 80 : 140, SIDE = this.SIDE = low ? 12 : 20, bg = this.bodyG = new THREE.BufferGeometry(), N = RN * (SIDE + 1), uv = new Float32Array(N * 2), col = new Float32Array(N * 3), idx = [], c = new THREE.Color(), dyn = () => new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage);
    bg.setAttribute('position', dyn()); bg.setAttribute('normal', dyn()); this.LEN = 31; this.gap = this.LEN / RN;
    for (let j = 0; j < RN; j++) for (let i = 0; i <= SIDE; i++) {
      const o = j * (SIDE + 1) + i, u = i / SIDE, n = Math.sin(u * TAU); uv[o * 2] = u; uv[o * 2 + 1] = j * this.gap / 5.2; c.copy(VIOLET); if (n > 0) c.lerp(INDIGO, 0.8 * n ** 1.6); else c.lerp(LILAC, sm(0.1, 0.7, -n)); if (n < -0.68) c.copy(BELLY); col.set([c.r, c.g, c.b], o * 3);
      if (j < RN - 1 && i < SIDE) { const a = o, b = a + SIDE + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    }
    bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); bg.setAttribute('color', new THREE.BufferAttribute(col, 3)); bg.setIndex(idx); const body = this.body = new THREE.Mesh(bg, coatM); body.frustumCulled = false; body.castShadow = !low; root.add(body); this.ink(body, root, true);
    // fins down its back: curved blades, tall at the shoulders
    const fin = limb([V(0, -0.15, 0.25), V(0, 0.5, 0), V(0, 0.95, -0.6), V(0, 1.1, -1.35)], (t) => 0.42 * (1 - t) ** 0.8 + 0.003, 8, 8, 1), fw = fin.w; fin.scale(0.28, 1, 1); paint(fin, (x, y, z, i) => lerpC(rgb(0x3a1499), rgb(0xe6c8ff), fw[i] * 1.2));
    this.fins = new THREE.InstancedMesh(fin, bone, RN); this.fins.frustumCulled = false; this.fins.castShadow = !low; this.fins.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(this.fins);
    // tail fan
    const fan = []; for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.34, l = 3.1 - Math.abs(i - 3) * 0.42; fan.push(strand([V(0, 0, 0.3), V(Math.sin(a) * 0.5, Math.cos(a * 1.2) * 0.15, -l * 0.35), V(Math.sin(a) * 1.4, 0.25 * Math.sin(i * 2), -l * 0.7), V(Math.sin(a) * 1.7, 0.1, -l)], 0.32, 0.3)); } this.tail = add(fan, hair, root); this.tail.matrixAutoUpdate = false;
    // legs: thigh, forearm, and a foot with four long claws
    this.legs = []; for (const [u, k] of [[0.17, 1], [0.54, 0.95]]) for (const m of [-1, 1]) {
      const bits = [], nails = [], r = (a, b, w = 0.1) => (t) => mixn(a, b, t) * (1 + w * Math.sin(Math.PI * t) * 2);
      bits.push(limb([V(m * 0.2, 0.1, 0), V(m * 0.85, -0.25, -0.35), V(m * 1.15, -0.75, -0.95)], r(0.5, 0.27, 0.2), 8, 9), limb([V(m * 1.15, -0.72, -0.98), V(m * 1.2, -1.15, -0.5), V(m * 1.15, -1.5, 0.12)], r(0.28, 0.17, 0.12), 8, 8), limb([V(m * 1.15, -1.42, -0.02), V(m * 1.15, -1.6, 0.2), V(m * 1.15, -1.68, 0.42)], r(0.2, 0.2), 4, 8));
      for (let i = 0; i < 4; i++) { const a = i < 3 ? (i - 1) * 0.62 : Math.PI, b = V(m * 1.15 + Math.sin(a) * 0.14, -1.66, 0.36 + Math.cos(a) * 0.12), d = (l, y) => V(b.x + Math.sin(a) * l, b.y + y, b.z + Math.cos(a) * l); bits.push(limb([b, d(0.25, 0.1), d(0.5, 0)], r(0.12, 0.1), 5, 7)); nails.push(horn([d(0.44, 0.02), d(0.7, 0.02), d(0.95, -0.28)], 0.1, 8)); }
      nails.push(horn([V(m * 1.1, -0.7, -1), V(m * 1.3, -0.55, -1.5), V(m * 1.45, -0.25, -1.95)], 0.14, 8)); for (const g of bits) paint(g, (x, y) => lerpC(VIOLET, INDIGO, sm(-0.4, 0.2, y) * 0.8));
      const L = new THREE.Group(); L.matrixAutoUpdate = false; add(bits, skin, L); add(nails, bone, L); root.add(L); this.legs.push({ L, u, k, m });
    }
    this.M = new THREE.Matrix4(); this.R = new THREE.Matrix4(); this.X = V(0, 0, 0); this.Y = V(0, 0, 0); this.Z = V(0, 0, 0); this.S = V(1, 1, 1); this.W = V(0, 0, 0); this.up = V(0, 1, 0); const list = (x, y, z) => Array.from({ length: RN }, () => V(x, y, z)); this.P = list(0, 0, 0); this.XS = list(1, 0, 0); this.YS = list(0, 1, 0); this.ZS = list(0, 0, 1);
  }
  // normal lit material, plus: breaks apart as it fades, purple at the rim, light in the gaps between scales. kind: 1 = scales, 2 = hair that moves
  make(o, kind) {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.12, ...o }), U = this.U;
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, U);
      if (kind === 2) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sway;uniform float dT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat dk=sway*sway;transformed+=vec3(sin(dT*5.+position.z*1.6+position.y*2.),cos(dT*4.3+position.z*1.4+position.x*2.),0.)*dk*.2;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float dT,dA,dHot,dFire,dCel;uniform vec3 cA,cB,cC,cI;' + N3).replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(dA<.995&&dn(gl_FragCoord.xy*.05)*.75+dh(floor(gl_FragCoord.xy*.5))*.25>dA*1.02)discard;')
        .replace('#include <map_fragment>', kind & 1 ? '#include <map_fragment>\ndiffuseColor.a=1.;' : '#include <map_fragment>')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        float dr=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);totalEmissiveRadiance+=vec3(.42,.2,1.)*dr*(.55+dHot*1.2);${kind & 1 ? 'float dg=smoothstep(.22,.02,texture2D(map,vMapUv).a);totalEmissiveRadiance+=vec3(.55,.16,1.)*dg*(.35+.5*dn(vMapUv*3.+vec2(0.,dT*1.5))+dHot*1.6);' : ''}${kind === 2 ? 'totalEmissiveRadiance+=diffuseColor.rgb*(.4+dHot*.5);' : ''}totalEmissiveRadiance+=diffuseColor.rgb*(.16+dHot*.3);`)
        // made of flame: the same shape, shaded in four flat fire colours that crawl along it
        .replace('#include <opaque_fragment>', `#include <opaque_fragment>
        if(dFire>0.){float fl=dot(gl_FragColor.rgb,vec3(.4,.45,.3))*.9+(dn(gl_FragCoord.xy*.035-vec2(0.,dT*5.))-.5)*.5+dr*.5;vec3 fc=mix(vec3(.3,.0,.0),vec3(.95,.07,.0),smoothstep(.12,.2,fl));fc=mix(fc,vec3(1.,.28,.01),smoothstep(.42,.5,fl));fc=mix(fc,vec3(1.,.72,.2),smoothstep(.78,.86,fl));gl_FragColor.rgb=mix(gl_FragColor.rgb,fc,dFire);}`);
      // drawn: three flat tones, ink between the scales. This writes the finished colour, so nothing washes it out
      s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
        if(dCel>0.){vec3 nn=normalize(normal);float li=dot(nn,normalize(vec3(.3,.85,.45)));vec3 q=li>.18?cA:li>-.42?cB:cC;float ik=0.;
        ${kind === 3 ? `float be=abs(vMapUv.x-.75);vec2 g=vMapUv*vec2(10.,13.);float aa=fwidth(g.x)+fwidth(g.y);
        if(be<.115){q=mix(cA,vec3(1.),.42);float f=fract(g.y*.8);ik=smoothstep(.1+aa,.1,min(f,1.-f)+.0)+smoothstep(.1,.115,be);if(li<-.3)q=mix(q,cB,.6);}
        else for(int k=1;k>=0;k--){float r=floor(g.y)-float(k),l=(g.y-r)/2.,x=g.x+.5*mod(r,2.),c=fract(x)-.5,w=l<.3?.56:.56*(1.-pow((l-.3)/.7,1.25));
          if(abs(c)<w){float d=(w-abs(c))*(l<.3?1.:.85);ik=smoothstep(.085+aa,.085,d);if(c>0.)q=mix(q,cB,.5);if(l>.62)q=mix(q,vec3(1.),.14);if(l<.4)q=mix(q,cC,.55);break;}if(k==0)ik=1.;}` : ''}
        ${kind === 1 ? 'ik=smoothstep(.34,.14,texture2D(map,vMapUv).a)*.75;vec3 vc=vColor.rgb;if(vc.r>.6&&vc.b>.7)q=mix(q,vec3(1.),.4);if(vc.r>vc.b*1.15)q=cC;' : ''}
        ${kind === 0 ? 'q=mix(q,vec3(1.,.97,.92),.72);if(vColor.r>vColor.b*1.15)q=cC;' : ''}${kind === 2 ? 'q=mix(cB,mix(cA,vec3(1.),.3),smoothstep(.2,.75,dot(vColor.rgb,vec3(.4))));if(li<-.2)q=mix(q,cC,.5);' : ''}
        q=mix(q,cI,min(1.,ik));q+=cA*dr*dHot*.35;gl_FragColor.rgb=mix(gl_FragColor.rgb,q,dCel);}`);
    };
    m.customProgramCacheKey = () => 'dragon' + kind; return m;
  }

  // tail = points the body starts out along, from the neck back
  start(tail) { this.hq = null; this.len = 1; this.fire(0); this.drawn(0); this.hist = tail.map((p) => p.clone()); this.root.visible = true; }
  // 0 = itself, 1 = drawn in purple, 2 = drawn in red
  drawn(v) { const U = this.U, set = (a, b, c, i) => { [U.cA, U.cB, U.cC, U.cI].forEach((q, n) => q.value.setHex([a, b, c, i][n], THREE.LinearSRGBColorSpace)); }; U.dCel.value = v ? 1 : 0; if (v === 2) set(0xff3a1c, 0xe01208, 0x8c0404, 0x2a0000); else set(0xb59cff, 0x8560f5, 0x4a24b8, 0x14053a); for (const x of this.inks) x.visible = !!v; this.halo.visible = !v; }
  // 1 = made of fire, 0 = itself
  fire(v) { this.U.dFire.value = v; this.halo.material.color.setHex(v ? 0xff4a14 : 0x7a3dff); this.throat.material.color.setHex(v ? 0xffa040 : 0xc26bff); }
  // call every frame it should be on screen. dir = where it looks, jaw 0..1, eye 0..1, a = how solid, hot = how brightly it burns
  set(pos, dir, scale, jaw = 0, eye = 1, a = 1, hot = 0) {
    this.keep = 0.1; this.root.visible = true; const H = this.head; H.position.copy(pos); this.q.copy(pos).add(dir); H.up.set(0, 1, 0); if (Math.abs(dir.y) > 0.96) H.up.set(-dir.x * Math.sign(dir.y), 0.1, -dir.z * Math.sign(dir.y) - 0.01); H.lookAt(this.q); if (this.hq) H.quaternion.copy(this.hq.slerp(H.quaternion, 0.4)); else this.hq = H.quaternion.clone(); this.hq.copy(H.quaternion); H.scale.setScalar(scale); this.sc = scale;
    this.jaw.rotation.x = 0.04 + jaw * 0.8; this.U.dA.value = a; this.U.dHot.value = hot;
    const e = eye * a; this.eyeMat.color.setScalar(0.25 + 0.95 * eye); for (const s of this.flare) { s.scale.setScalar(0.6 + 0.6 * e); s.material.opacity = e * 0.5; } this.halo.scale.setScalar(8); this.halo.material.opacity = (0.16 + hot * 0.25) * a; this.throat.scale.setScalar(1.6 + hot * 1.5); this.throat.material.opacity = c01(jaw * 1.2) * (0.35 + Math.min(1, hot) * 0.6) * a;
    const h = this.hist; this.U.dOut.value = 0.05 * scale; if (!h.length || h[0].distanceTo(pos) > 0.16 * Math.max(1, scale / 3)) { h.unshift(pos.clone()); if (h.length > 520) h.pop(); } else h[0].copy(pos); this.laid = false;
  }
  hide() { this.root.visible = false; this.hist.length = 0; this.hq = null; }
  // where someone stands on it: on top of the head, between the horns. Writes the spot into out, gives back [forward, up]
  seat(out) { const q = this.head.quaternion; out.set(0, 1.1, 0.02).multiplyScalar(this.sc).applyQuaternion(q).add(this.head.position); return [V(0, 0, 1).applyQuaternion(q), V(0, 1, 0).applyQuaternion(q)]; }
  radius(j) { const u = j / (this.RN - 1); return this.sc * (0.66 + 0.3 * bump(u, 0.2, 0.13) + 0.2 * bump(u, 0.52, 0.12)) * (u > 0.5 ? mixn(1, 0.06, ((u - 0.5) * 2) ** 1.3) : 1) + 0.001; }
  update(dt) {
    if (!this.root.visible) return; this.t += dt; this.keep -= dt; if (this.keep < 0) { this.hide(); return; } this.U.dT.value = this.t; if (!this.laid) this.lay();
  }
  // lay the body along the path the head took
  lay() {
    this.laid = true; const { X, Y, Z, M, S, W, P, RN, SIDE } = this, h = this.hist, s = this.sc, gap = s * this.gap * (this.len || 1);      // len under 1 pulls the body in a little, to get it out of its own way
    let i = 0, left = s * 1.35; const at = this.q.copy(h[0]);
    for (let j = 0; j < RN; j++) {
      while (i < h.length - 1) { const d = at.distanceTo(h[i + 1]); if (d >= left) { at.lerp(h[i + 1], left / d); left = 0; break; } left -= d; at.copy(h[++i]); }
      if (left > 0) { const a = h[h.length - 2] || h[0], b = h[h.length - 1]; at.addScaledVector(X.copy(b).sub(a).normalize(), left); }
      P[j].copy(at); left = gap;
    }
    // round off the corners so the body flows instead of bending in steps
    const Q = this.sm || (this.sm = P.map(() => new THREE.Vector3())); for (let r = 0; r < 3; r++) { for (let j = 1; j < RN - 1; j++) Q[j].copy(P[j]).multiplyScalar(2).add(P[j - 1]).add(P[j + 1]).multiplyScalar(0.25); for (let j = 1; j < RN - 1; j++) P[j].copy(Q[j]); }
    const pos = this.bodyG.attributes.position, nor = this.bodyG.attributes.normal; let k = 0;
    // which way each ring points, before the body starts to sway
    for (let j = 0; j < RN; j++) {
      Z.copy(P[Math.max(0, j - 2)]).sub(P[Math.min(RN - 1, j + 2)]).normalize();
      // keep it from flipping over when it flies straight up or loops
      X.crossVectors(j ? this.YS[j - 1] : W.set(0, 1, 0).applyQuaternion(this.head.quaternion), Z); if (X.lengthSq() < 0.01) X.copy(j ? this.XS[j - 1] : this.up); X.normalize(); Y.crossVectors(Z, X); if (Math.abs(Z.y) < 0.9) { W.crossVectors(this.up, Z).normalize(); if (W.dot(X) > 0) { X.lerp(W, 0.06).normalize(); Y.crossVectors(Z, X).normalize(); X.crossVectors(Y, Z); } }
      this.XS[j].copy(X); this.YS[j].copy(Y); this.ZS[j].copy(Z);
    }
    for (let j = 0; j < RN; j++) {
      const u = j / (RN - 1), r = this.radius(j), p = P[j]; X.copy(this.XS[j]); Y.copy(this.YS[j]); Z.copy(this.ZS[j]); p.addScaledVector(X, Math.sin(this.t * 4.5 - j * 0.22) * 0.16 * s * c01(u * 5 - 0.4));
      for (let q = 0; q <= SIDE; q++) { const th = q / SIDE * TAU, c = Math.cos(th) * r, n = Math.sin(th), f = n * r * (n < 0 ? 1 - 0.14 * n * n : 1.08), o = j * (SIDE + 1) + q; pos.setXYZ(o, p.x + X.x * c + Y.x * f, p.y + X.y * c + Y.y * f, p.z + X.z * c + Y.z * f); nor.setXYZ(o, X.x * c / r + Y.x * n, X.y * c / r + Y.y * n, X.z * c / r + Y.z * n); }
      const step = this.low ? 1 : 2; if (j % step === 0 && j > 2) { const L = (r * 0.5 + s * 0.1) * (j / step % 2 ? 0.72 : 1); M.makeBasis(X, Y, Z).scale(S.set(L, L * 1.05, L)); M.setPosition(p.x + Y.x * r, p.y + Y.y * r, p.z + Y.z * r); this.fins.setMatrixAt(k++, M); }
    }
    this.fins.count = k; pos.needsUpdate = nor.needsUpdate = this.fins.instanceMatrix.needsUpdate = true;
    const e = RN - 1; M.makeBasis(this.XS[e], this.YS[e], this.ZS[e]).scale(S.setScalar(s * 0.85)); M.setPosition(P[e]); this.tail.matrix.copy(M);
    this.legs.forEach((l, i) => { const j = Math.round(Math.min(l.u < 0.3 ? 0.34 : 0.66, l.u / (this.len || 1)) * (RN - 1)), r = this.radius(j), y = this.YS[j], x = this.XS[j]; M.makeBasis(x, y, this.ZS[j]).scale(S.setScalar(s * l.k)); M.setPosition(P[j].x + x.x * l.m * r * 0.45 - y.x * r * 0.35, P[j].y + x.y * l.m * r * 0.45 - y.y * r * 0.35, P[j].z + x.z * l.m * r * 0.45 - y.z * r * 0.35); M.multiply(this.R.makeRotationX(0.45 + 0.28 * Math.sin(this.t * 4 + i * 1.7))); l.L.matrix.copy(M); });
  }
}
