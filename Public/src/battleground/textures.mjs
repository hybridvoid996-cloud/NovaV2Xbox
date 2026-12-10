// Nova BattleGround textures. Everything is generated in the browser at load time
// (no downloads, nothing borrowed), and every ground texture tiles seamlessly.
import * as THREE from '/vendor/three/three.module.min.js';

const c01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

// tileable value noise
const LAT = new Float32Array(65536);
{ let s = 4242; for (let i = 0; i < LAT.length; i++) { s = (s * 16807) % 2147483647; LAT[i] = s / 2147483647; } }
const lat = (x, y, s) => LAT[(x * 73 + y * 1277 + s * 9176) & 65535];
function noise(x, y, px, py, s) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % px) + px) % px, x1 = (x0 + 1) % px, y0 = ((yi % py) + py) % py, y1 = (y0 + 1) % py;
  return mix(mix(lat(x0, y0, s), lat(x1, y0, s), u), mix(lat(x0, y1, s), lat(x1, y1, s), u), v);
}
function fbm(u, v, px, py, s, oct = 4) {
  let a = 0.5, sum = 0, tot = 0;
  for (let o = 0; o < oct; o++) { sum += a * noise(u * px, v * py, px, py, s + o); tot += a; a *= 0.5; px *= 2; py *= 2; }
  return sum / tot;
}
// nearest-point cells, for leaves and pebbles: returns [distance, id]
function cells(u, v, n, s) {
  const x = u * n, y = v * n, xi = Math.floor(x), yi = Math.floor(y);
  let best = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = (((xi + i) % n) + n) % n, cy = (((yi + j) % n) + n) % n;
    const dx = xi + i + lat(cx, cy, s) - x, dy = yi + j + lat(cx, cy, s + 7) - y, d = dx * dx + dy * dy;
    if (d < best) { best = d; id = lat(cx, cy, s + 13); }
  }
  return [Math.sqrt(best), id];
}

function make(size, fn, sizeY = size) {
  const c = document.createElement('canvas'); c.width = size; c.height = sizeY;
  const g = c.getContext('2d'), img = g.createImageData(size, sizeY), d = img.data;
  for (let y = 0, i = 0; y < sizeY; y++) for (let x = 0; x < size; x++, i += 4) {
    const p = fn(x / size, y / sizeY);
    d[i] = p[0] * 255; d[i + 1] = p[1] * 255; d[i + 2] = p[2] * 255; d[i + 3] = p[3] === undefined ? 255 : p[3] * 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const shade = (c, k) => [c01(c[0] * k), c01(c[1] * k), c01(c[2] * k)];
// thin wandering crack lines
const vein = (u, v, p, s, w) => 1 - smooth(0, w, Math.abs(fbm(u, v, p, p, s, 4) - 0.5));

export function makeTextures(low) {
  const S = low ? 256 : 512;
  return {
    // plaza tiles: 2x2 big smooth slabs per texture, thin dark gaps
    tile: make(S, (u, v) => {
      const fx = (u * 2) % 1, fy = (v * 2) % 1, e = Math.min(fx, 1 - fx, fy, 1 - fy), id = lat((u * 2) | 0, (v * 2) | 0, 3);
      let k = 0.94 + id * 0.05 + (fbm(u, v, 5, 5, 11, 5) - 0.5) * 0.16 + (lat((u * S) | 0, (v * S) | 0, 5) - 0.5) * 0.05;
      k *= 1 - 0.09 * (1 - smooth(0.0, 0.06, e));
      if (e < 0.0075) k *= 0.42;
      return shade([0.60, 0.585, 0.605], k);
    }),
    // sidewalks, steps, curbs
    concrete: make(S, (u, v) => {
      const g = lat((u * S) | 0, (v * S) | 0, 6);
      let k = 0.95 + (fbm(u, v, 4, 4, 15, 5) - 0.5) * 0.2 + (g - 0.5) * 0.07;
      k -= vein(u, v, 3, 34, 0.008) * 0.12 * smooth(0.5, 0.65, fbm(u, v, 3, 3, 50, 2));
      return shade([0.69, 0.685, 0.70], k);
    }),
    asphalt: make(S, (u, v) => {
      const g = lat((u * S) | 0, (v * S) | 0, 2);
      return shade([0.375, 0.37, 0.395], 0.94 + (fbm(u, v, 4, 4, 21, 5) - 0.5) * 0.22 + (g - 0.5) * 0.16 + (g > 0.97 ? 0.12 : 0));
    }),
    grass: make(S, (u, v) => {
      const a = fbm(u, v, 6, 6, 31, 4), b = noise(u * S / 3, v * S / 10, Math.round(S / 3), Math.round(S / 10), 33), q = noise(u * S / 9, v * S / 3, Math.round(S / 9), Math.round(S / 3), 35);
      const k = 0.62 + a * 0.4 + (b - 0.5) * 0.34 + (q - 0.5) * 0.26, y = smooth(0.45, 0.8, fbm(u, v, 4, 4, 38, 3));
      return shade([mix(0.145, 0.21, y), mix(0.335, 0.40, y), mix(0.185, 0.19, y)], k);
    }),
    // slate: smooth faces, faint vertical streaks, a few long cracks
    rock: make(S, (u, v) => {
      let k = 0.88 + (noise(u * 22, v * 3, 22, 3, 43) - 0.5) * 0.12 + (fbm(u, v, 5, 5, 45, 5) - 0.5) * 0.3 + (lat((u * S) | 0, (v * S) | 0, 44) - 0.5) * 0.05;
      k -= vein(u, v, 3, 47, 0.01) * 0.16;
      return shade([0.40, 0.42, 0.50], k);
    }),
    bark: make(S / 2, (u, v) => {
      const k = 0.6 + noise(u * 14 + fbm(u, v, 3, 3, 51, 2) * 2, v * 3, 14, 3, 52) * 0.4 + (fbm(u, v, 8, 8, 54, 3) - 0.5) * 0.3;
      return shade([0.40, 0.255, 0.195], k);
    }),
    leaf: make(S / 2, (u, v) => {
      const [d1, i1] = cells(u, v, 9, 61);
      const k = 0.84 + (1 - smooth(0.1, 0.8, d1)) * 0.2 + (i1 - 0.5) * 0.14 + (fbm(u, v, 6, 6, 63, 3) - 0.5) * 0.2;
      return shade([0.155, 0.365, 0.235], k);
    }),
    sand: make(S / 2, (u, v) => {
      const rip = Math.sin((v * 9 + fbm(u, v, 3, 3, 71, 3) * 1.6) * Math.PI * 2);
      return shade([0.64, 0.57, 0.46], 0.86 + rip * 0.05 + (lat((u * S) | 0, (v * S) | 0, 72) - 0.5) * 0.14);
    }),
    // broken ground inside craters
    dirt: make(S / 2, (u, v) => {
      const [d, id] = cells(u, v, 9, 81), peb = id > 0.5 ? 1 - smooth(0.2, 0.42, d) : 0;
      return shade([mix(0.36, 0.52, peb), mix(0.35, 0.51, peb), mix(0.365, 0.53, peb)], 0.6 + fbm(u, v, 6, 6, 83, 4) * 0.7);
    }),
  };
}

// cracked-wall decal (transparent)
export function crackDecal() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 6, 128, 128, 80);
  gr.addColorStop(0, 'rgba(12,13,17,.95)'); gr.addColorStop(0.5, 'rgba(18,20,26,.6)'); gr.addColorStop(1, 'rgba(18,20,26,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = 'rgba(10,11,15,.95)'; g.lineCap = 'round';
  const branch = (x, y, a, len, w) => {
    g.lineWidth = w; g.beginPath(); g.moveTo(x, y);
    for (let i = 0; i < 5; i++) { a += (Math.random() - 0.5) * 0.8; x += Math.cos(a) * len / 5; y += Math.sin(a) * len / 5; g.lineTo(x, y); }
    g.stroke();
    if (w > 1.5) { branch(x, y, a + 0.5, len * 0.45, w * 0.55); branch(x, y, a - 0.5, len * 0.4, w * 0.5); }
  };
  for (let i = 0; i < 11; i++) branch(128, 128, i / 11 * Math.PI * 2, 66 + Math.random() * 26, 5.5);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// soft dark spot that sits under trees and rocks
export function shadowSpot() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(8,14,20,.6)'); gr.addColorStop(0.5, 'rgba(8,14,20,.28)'); gr.addColorStop(1, 'rgba(8,14,20,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export const HORIZON = 0xa3b9d2;      // fog color, matches the bottom of the sky
