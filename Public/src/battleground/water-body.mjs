// What Water Spirit wears, all of it water: a crest like a breaking wave instead of hair, fins on his forearms and
// shoulders, long tails of sea hanging from his waist, a ring of water turning round him, water over both fists and
// drops floating about him. When he's awakened the crest and fins grow, two wings of water open on his back and
// everything runs faster. (The skin itself is in addAura in dragon-slayer.mjs.)
import * as THREE from '/vendor/three/three.module.min.js';
import { E, C, R, both, sculpt, waterMat } from './sea-spirit.mjs?v=4';

// every fighter that gets built can turn into him, so the shapes are only made once
let shapes = null;
// a few locks of water growing out of a base. Each one goes from deep blue at its root to white at its tip
const lock = (base, list, step, melt) => { const g = sculpt([...base, ...Array.from({ length: list.length / 2 }, (_, i) => R(list[i * 2], list[i * 2 + 1])).flat()], step, melt), P = g.attributes.position, F = g.attributes.foam; const L = Array.from({ length: list.length / 2 }, (_, i) => list[i * 2]); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); let d = 9, u = 0; for (const q of L) for (let k = 1; k < q.length; k++) { const [a, b] = [q[k - 1], q[k]], X = b[0] - a[0], Y = b[1] - a[1], Z = b[2] - a[2], h = Math.min(1, Math.max(0, ((x - a[0]) * X + (y - a[1]) * Y + (z - a[2]) * Z) / (X * X + Y * Y + Z * Z))), e = Math.hypot(x - a[0] - X * h, y - a[1] - Y * h, z - a[2] - Z * h) * (1.5 - 0.5 * (k - 1 + h) / (q.length - 1)); if (e < d) { d = e; u = (k - 1 + h) / (q.length - 1); } } F.setX(i, u); } return g; };
// the skirts of his coat: a sheet of water from his waist that gets wider going down and ends in points. a0 to a1 = how
// far round him it goes (0 = front), p = how many points
const skirt = (a0, a1, len, p) => { const n = 40, m = 12, P = [], N = [], F = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / m, w = a0 + (a1 - a0) * u, tip = Math.abs(((u * p) % 1) - 0.5) * 2, l = len * (1 - 0.34 * tip ** 1.4) * (0.82 + 0.18 * Math.sin(Math.PI * u)), r = 0.56 + 0.34 * v * v + 0.1 * v; P.push(Math.sin(w) * r, -l * v, Math.cos(w) * r * 0.92); N.push(Math.sin(w), 0.25, Math.cos(w)); F.push(v); if (i < n && j < m) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('foam', new THREE.Float32BufferAttribute(F, 1)); g.setIndex(I); return g; };
const make = () => shapes || (shapes = {
  // measured in head widths. The crest is a splash, caught: five big spikes of water fanned out over his head and swept
  // back, shorter ones behind his ears and down his neck, and two small ones falling over his forehead
  crest: lock([E(0, 0.3, -0.06, 0.57, 0.28, 0.58), E(0, 0.02, -0.44, 0.54, 0.5, 0.18)], [
    [[0, 0.36, 0.22], [0.02, 0.86, 0.2], [0.05, 1.32, -0.12], [0.1, 1.66, -0.72]], [0.3, 0.25, 0.15, 0.012],
    ...[-1, 1].flatMap((s) => [[[s * 0.26, 0.34, 0.16], [s * 0.46, 0.76, 0.1], [s * 0.7, 1.08, -0.22], [s * 0.92, 1.26, -0.74]], [0.24, 0.2, 0.12, 0.012], [[s * 0.42, 0.2, 0.06], [s * 0.72, 0.42, -0.06], [s * 1.0, 0.54, -0.36], [s * 1.2, 0.54, -0.76]], [0.2, 0.16, 0.1, 0.012], [[s * 0.4, -0.1, -0.2], [s * 0.64, -0.08, -0.44], [s * 0.84, -0.2, -0.78]], [0.17, 0.12, 0.012], [[s * 0.24, -0.15, -0.5], [s * 0.3, -0.5, -0.68], [s * 0.34, -0.92, -0.86]], [0.18, 0.13, 0.012], [[s * 0.2, 0.46, 0.4], [s * 0.34, 0.36, 0.6], [s * 0.45, 0.1, 0.62]], [0.12, 0.09, 0.012]]),
    [[0, 0.3, -0.45], [0, 0.55, -0.85], [0, 0.5, -1.35]], [0.26, 0.18, 0.012], [[0, -0.2, -0.5], [0, -0.6, -0.76], [0, -1.1, -0.92]], [0.2, 0.14, 0.012]], 0.05, 0.07),
  fin: sculpt([C([0, 0.35, 0], [0, -0.35, 0], 0.16, 0.14), ...R([[0, 0.2, -0.05], [0, 0.65, -0.5], [0, 1.2, -0.75]], [0.15, 0.13, 0.01]), ...R([[0, -0.15, -0.05], [0, 0.15, -0.45], [0, 0.5, -0.65]], [0.13, 0.1, 0.01])], 0.05, 0.08),
  pad: sculpt([E(0, 0, 0, 0.6, 0.3, 0.55), ...R([[0.1, 0.1, 0], [0.5, 0.5, -0.1], [0.62, 1.0, -0.4]], [0.24, 0.17, 0.01]), ...R([[0.3, 0, 0.05], [0.78, 0.2, -0.1], [1.05, 0.55, -0.35]], [0.2, 0.14, 0.01])], 0.06, 0.1),
  wing: sculpt([...R([[0, 0, 0], [0.8, 0.9, -0.45], [1.9, 1.45, -0.7], [3.1, 1.25, -0.8]], [0.24, 0.3, 0.2, 0.01]), ...R([[0.5, 0.5, -0.3], [1.4, 0.35, -0.65], [2.35, -0.1, -0.8]], [0.22, 0.19, 0.01]), ...R([[0.3, 0.2, -0.2], [0.95, -0.3, -0.5], [1.5, -0.95, -0.65]], [0.2, 0.15, 0.01])], 0.085, 0.14),
  coat: [1, -1].map((s) => skirt(s * 0.75, s * 3.0, 2.15, 4)), sash: skirt(-0.3, 0.3, 1.5, 1),
  drop: new THREE.IcosahedronGeometry(1, 1), ball: new THREE.IcosahedronGeometry(1, 4),
});

export function waterOutfit(f, put, { T, Hd, arm, tw, th, td, tx, tz, waist }) {
  const G = make(), U = { t: { value: 0 }, gone: { value: 0 }, hot: { value: 0 } }, body = waterMat(U, 1.3, 0.45, true), fine = waterMat(U, 2, 0.35, true), lit = new THREE.MeshBasicMaterial({ color: 0xdffcff }), aqua = new THREE.MeshBasicMaterial({ color: 0x1ee6ff });
  const add = (joint, geo, p, s, rot, m = body) => { const o = put('water', joint, geo, p, m, rot); if (s.length) o.scale.set(...s); else o.scale.setScalar(s); o.userData.s = o.scale.clone(); o.frustumCulled = false; return o; };
  const hw = Hd.max.x - Hd.min.x, hy = (Hd.max.y + Hd.min.y) / 2, hz = (Hd.max.z + Hd.min.z) / 2, hx = (Hd.max.x + Hd.min.x) / 2;
  const crest = add('head', G.crest, [hx, hy + (Hd.max.y - Hd.min.y) * 0.26, hz], hw * 1.0), fins = [], tails = [];
  for (const k of ['L', 'R']) {
    const a = arm(k), q = a.x >= 0 ? 1 : -1, out = f.j['arm' + k].position.x >= 0 ? 1 : -1;
    fins.push(add('arm' + k, G.fin, [a.x + out * a.w * 0.52, a.y0 + 0.95, a.z - a.d * 0.1], [1, 1, 1], [0, out * 0.9, out * -0.12]));
    fins.push(add('arm' + k, G.pad, [a.x + out * a.w * 0.06, a.y1 - 0.06, a.z], [out * a.w * 0.95, a.w * 0.95, a.d * 1.0]));
  }
  // his coat: water hanging from the waist, open at the front, with a sash down the middle
  for (const g of [...G.coat, G.sash]) { const i = tails.length, o = add('torso', g, [tx, waist + 0.04, tz], [tw * 1.0, 1, td * 1.16], [0, 0, 0]); o.userData.r = [0, 0, i * 2]; tails.push(o); }
  // his face: two eyes lit up in the water, almond shaped and slanted, each sitting in a soft dark-blue hollow with a glow
  // round it. They blink now and then, and burn white when he's awakened
  const eyes = [], AQ0 = new THREE.Color(0x1ee6ff), AQW = new THREE.Color(0xd8fdff); { const hh = Hd.max.y - Hd.min.y, ew = hw * 0.15, eh = hh * 0.08, fz = Hd.max.z, sk = new THREE.MeshBasicMaterial({ color: 0x0a2f8a }), glow = new THREE.MeshBasicMaterial({ color: 0x1ee6ff, transparent: true, opacity: 0.35, depthWrite: false });
    const almond = (w, h, tip) => { const p = new THREE.Shape(); p.moveTo(-w, -h * 0.15); p.quadraticCurveTo(-w * 0.2, h * 1.3, w * tip, h * 0.35); p.quadraticCurveTo(w * 0.1, -h * 1.05, -w, -h * 0.15); return new THREE.ShapeGeometry(p, 8); };
    for (const q of [-1, 1]) { const g = new THREE.Group(); g.position.set(hx + q * hw * 0.25, hy + hh * 0.07, fz + 0.03); g.rotation.z = q * 0.22; g.scale.x = q; const pc = (geo, m, z) => { const o = new THREE.Mesh(geo, m); o.position.z = z; o.castShadow = false; g.add(o); return o; };
      pc(new THREE.CircleGeometry(1, 16).scale(ew * 1.12, eh * 1.6, 1), sk, 0); pc(almond(ew * 1.22, eh * 1.4, 1.2), glow, 0.01); pc(almond(ew, eh, 1.15), aqua, 0.02); const c = pc(almond(ew * 0.5, eh * 0.55, 1.1), lit, 0.03); c.position.x = ew * 0.12;
      const holder = put('water', 'head', new THREE.BoxGeometry(0.001, 0.001, 0.001), [0, 0, 0], lit); holder.parent.add(g); holder.parent.remove(holder); eyes.push(g); } }
  // a band of water round his waist, and the light in his chest
  const belt = add('torso', new THREE.TorusGeometry(0.5, 0.085, 8, 30).rotateX(Math.PI / 2), [tx, waist, tz], [tw * 1.16, 1.3, td * 1.34], undefined, fine);
  const cy = T.min.y + th * 0.66, gem = put('water', 'torso', new THREE.SphereGeometry(0.2, 14, 10).scale(1, 1, 0.5), [tx, cy, T.max.z + 0.05], aqua), gem2 = put('water', 'torso', new THREE.SphereGeometry(0.11, 12, 8).scale(1, 1, 0.5), [tx, cy, T.max.z + 0.12], lit); gem.castShadow = gem2.castShadow = false; gem2.material = lit;
  // wings, only when he's awakened
  const wings = [-1, 1].map((s) => add('torso', G.wing, [tx + s * tw * 0.16, T.max.y - th * 0.22, T.min.z - 0.08], [s, 1, 1])); for (const w of wings) w.visible = false;
  // water over his fists, and drops floating round him
  const fists = ['L', 'R'].map((k) => { const o = new THREE.Mesh(G.ball, fine); o.visible = false; o.frustumCulled = false; f.hand[k].add(o); return o; });
  const drops = Array.from({ length: 7 }, () => { const o = put('water', 'torso', G.drop, [0, 0, 0], aqua); o.castShadow = false; return o; });
  for (const o of [crest, belt, ...fins, ...tails, ...wings]) { o.castShadow = o !== belt; o.receiveShadow = false; }
  let k = 0, T0 = 0, sw = 0; f.waterHot = 0;          // waterHot = how much water his fists carry, set by his moves (0 to 1) and draining by itself
  f.extras.push((dt, fi, st) => {
    const on = fi.who === 'water'; for (const o of fists) if (o.visible !== on) o.visible = on; if (!on) return; const go = Math.min(1, (st && st.speed || 0) / 30), wild = fi.wild ? 1 : 0, hit = st && st.attack ? 1 : 0;
    k += (wild - k) * (1 - Math.exp(-dt * 4)); sw += (go - sw) * (1 - Math.exp(-dt * 6)); T0 += dt * (1 + go + k * 1.2); U.t.value = T0; U.hot.value += (wild * 0.35 - U.hot.value) * (1 - Math.exp(-dt * 4)); fi.waterHot = Math.max(0, fi.waterHot - dt * 1.6);
    { const bl = (T0 % 4.3) < 0.12 ? 0.12 : 1; for (const e of eyes) { e.scale.y = bl * (1 + 0.15 * k); e.scale.x = Math.sign(e.scale.x) * (1 + 0.1 * k); } aqua.color.copy(AQ0).lerp(AQW, k * 0.7); }
    crest.scale.copy(crest.userData.s).multiplyScalar(1 + 0.16 * k); crest.rotation.x = -0.05 - 0.12 * sw + 0.025 * Math.sin(T0 * 3); for (const o of fins) o.scale.copy(o.userData.s).multiplyScalar(1 + 0.4 * k);
    for (const o of tails) { const [, , ph] = o.userData.r; o.rotation.x = (ph > 3 ? -0.12 * sw : 0.5 * sw) + 0.04 * Math.sin(T0 * 3.1 + ph); o.rotation.z = 0.035 * Math.sin(T0 * 2.3 + ph * 1.7); o.scale.y = 1 + 0.05 * Math.sin(T0 * 2.7 + ph) + 0.15 * k; }
    wings.forEach((w, i) => { w.visible = k > 0.03; const s = i ? 1 : -1, b = k * (1 + 0.03 * Math.sin(T0 * 3)); w.scale.set(s * b * 1.35, b * 1.35, b * 1.2); w.rotation.y = s * (0.15 + 0.16 * Math.sin(T0 * 2.4)); });
    const big = 0.36 + 0.06 * Math.sin(T0 * 7) + 0.12 * k + 0.16 * hit + 0.5 * fi.waterHot; for (const o of fists) { o.scale.set(big, big * 1.1, big); o.rotation.y = T0 * 3; }
    gem.scale.setScalar(1 + 0.12 * Math.sin(T0 * 4) + 0.5 * k); drops.forEach((o, i) => { const w = T0 * (0.9 + 0.12 * i) + i * 0.9, r = tw * (0.95 + 0.16 * (i % 3)), s = 0.075 + 0.035 * (i % 3); o.position.set(tx + Math.cos(w) * r, waist + 0.5 + ((i * 0.53) % 2.1) + 0.25 * Math.sin(T0 * 1.7 + i * 2), tz + Math.sin(w) * r); o.scale.set(s, s * 1.25, s); });
  });
}
