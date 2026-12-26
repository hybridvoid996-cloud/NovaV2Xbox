// Small audio kit: read and write WAV, cut, pitch, filter and mix. 44.1 kHz, one channel.
import { readFileSync, writeFileSync } from "node:fs";
export const RATE = 44100;
export function read(file) {
  const b = readFileSync(file); let p = 12, fmt, d;
  while (p + 8 <= b.length) { const id = b.toString("latin1", p, p + 4), n = b.readUInt32LE(p + 4); if (id === "fmt ") fmt = { tag: b.readUInt16LE(p + 8), ch: b.readUInt16LE(p + 10), rate: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) }; if (id === "data") d = b.subarray(p + 8, Math.min(b.length, p + 8 + n)); p += 8 + n + (n & 1); }
  const { ch, bits, rate, tag } = fmt, w = bits / 8, n = Math.floor(d.length / w / ch), x = new Float32Array(n);
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const o = (i * ch + c) * w; x[i] += (bits === 16 ? d.readInt16LE(o) / 32768 : bits === 24 ? d.readIntLE(o, 3) / 8388608 : tag === 3 ? d.readFloatLE(o) : d.readInt32LE(o) / 2147483648) / ch; }
  return { x, rate };
}
export function write(file, x) {
  const b = Buffer.alloc(44 + x.length * 2); b.write("RIFF", 0); b.writeUInt32LE(36 + x.length * 2, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(x.length * 2, 40);
  for (let i = 0; i < x.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x[i])) * 32767), 44 + i * 2); writeFileSync(file, b);
}
// Play at another speed. The filter keeps folded-back highs out.
export function pitch({ x, rate }, k, from = 0, len = Infinity) {
  const step = rate * k / RATE, n = Math.floor(Math.min(len * RATE, (x.length - from * rate) / step)), out = new Float32Array(Math.max(0, n)), W = 12, cut = Math.min(1, 1 / step), R = Math.ceil(W / cut);
  for (let i = 0; i < n; i++) { const c = from * rate + i * step, a = Math.floor(c); let s = 0; for (let j = Math.max(0, a - R + 1); j <= Math.min(x.length - 1, a + R); j++) { const t = (j - c) * cut, q = Math.abs(t) < 1e-6 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t); s += x[j] * q * cut * (.5 + .5 * Math.cos(Math.PI * t / W)) * (Math.abs(t) < W); } out[i] = s; }
  return out;
}
export function filter(x, type, f, q = .707, db = 0) {
  const w = 2 * Math.PI * Math.min(f, RATE * .48) / RATE, c = Math.cos(w), al = Math.sin(w) / 2 / q, A = 10 ** (db / 40); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  if (type === "low") { b0 = b2 = (1 - c) / 2; b1 = 1 - c; } else if (type === "high") { b0 = b2 = (1 + c) / 2; b1 = -1 - c; } else if (type === "band") { b0 = al; b1 = 0; b2 = -al; } else { b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; } return y;
}
export const env = (x, f) => x.map((v, i) => v * f(i / RATE));
// Full level for a moment, then it dies away.
export const fall = (x, hold, tau) => env(x, (t) => t < hold ? 1 : Math.exp(-(t - hold) / tau));
export const drive = (x, k) => x.map((v) => Math.tanh(v * k) / Math.tanh(k));
// Evens out loud and quiet, so the echo of a shot is as rich as its first crack.
export function squash(x, k, release = .05) { const rel = Math.exp(-1 / (release * RATE)), att = Math.exp(-1 / (.0008 * RATE)); let e = 0; const top = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0) || 1; return x.map((v) => { const a = Math.abs(v) / top; e = a > e ? a + (e - a) * att : a + (e - a) * rel; return v / top * (Math.max(e, .012)) ** -k; }); }
export const peak = (x) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
export const level = (x, to = .9) => { const m = peak(x) || 1; return x.map((v) => v * to / m); };
export function mix(...layers) { const n = Math.max(...layers.map(([x, , at = 0]) => x.length + Math.round(at * RATE))), out = new Float32Array(n); for (const [x, g, at = 0] of layers) { const o = Math.round(at * RATE); for (let i = 0; i < x.length; i++) out[o + i] += x[i] * g; } return out; }
// Cut to length with a soft end and no click at the start.
export function trim(x, len, out = .06) { const n = Math.min(x.length, Math.round(len * RATE)), y = x.slice(0, n), f = Math.min(n, Math.round(out * RATE)); for (let i = 0; i < 24 && i < n; i++) y[i] *= i / 24; for (let i = 0; i < f; i++) y[n - 1 - i] *= (i / f) ** 1.5; return y; }
export function dice(seed) { let a = seed >>> 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
// Loud moments that stand apart from what came before.
export function hits({ x, rate }, { gap = .25, min = .3 } = {}) { const h = Math.round(rate * .001), top = peak(x), out = []; let last = -9; for (let i = 0; i < x.length; i += h) { let m = 0; for (let j = i; j < i + h && j < x.length; j++) m = Math.max(m, Math.abs(x[j])); if (m > top * min) { if (i / rate - last > gap) out.push(i / rate); last = i / rate; } } return out; }
export const rms = (x, a = 0, b = .15) => { let s = 0, n = 0; for (let i = Math.round(a * RATE); i < Math.min(x.length, b * RATE); i++) { s += x[i] * x[i]; n++; } return Math.sqrt(s / Math.max(1, n)); };
