// Fewer triangles for the same shape: joins the edges that change it least, until
// the next one would move the surface by more than `slack` metres.
export function slim(pos, ix, slack = .0007) {
  const n = pos.length / 3, tris = ix.length / 3, Q = new Float64Array(n * 10), F = Int32Array.from(ix), dead = new Uint8Array(tris), at = Array.from({ length: n }, () => []), stamp = new Int32Array(n), P = Float64Array.from(pos), limit = slack * slack;
  const normal = (a, b, c) => { const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; };
  for (let t = 0; t < tris; t++) { const a = F[t * 3], b = F[t * 3 + 1], c = F[t * 3 + 2]; let [x, y, z] = normal(a, b, c); const l = Math.hypot(x, y, z); if (l < 1e-14) { dead[t] = 1; continue; } x /= l; y /= l; z /= l; const d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]), q = [x * x, x * y, x * z, x * d, y * y, y * z, y * d, z * z, z * d, d * d]; for (const v of [a, b, c]) { at[v].push(t); for (let k = 0; k < 10; k++) Q[v * 10 + k] += q[k] / 3; } }
  const cost = (u, v, x, y, z) => { const q = (k) => Q[u * 10 + k] + Q[v * 10 + k]; return q(0) * x * x + 2 * q(1) * x * y + 2 * q(2) * x * z + 2 * q(3) * x + q(4) * y * y + 2 * q(5) * y * z + 2 * q(6) * y + q(7) * z * z + 2 * q(8) * z + q(9); };
  const heap = []; const up = (i) => { const e = heap[i]; while (i) { const p = i - 1 >> 1; if (heap[p][0] <= e[0]) break; heap[i] = heap[p]; i = p; } heap[i] = e; }, pop = () => { const top = heap[0], e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= e[0]) break; heap[i] = heap[c]; i = c; } heap[i] = e; } return top; };
  const edge = (u, v) => { const a = [P[u * 3], P[u * 3 + 1], P[u * 3 + 2]], b = [P[v * 3], P[v * 3 + 1], P[v * 3 + 2]], m = [0, 1, 2].map((k) => (a[k] + b[k]) / 2); let best, low = 1e9; for (const p of [m, a, b]) { const c = cost(u, v, ...p); if (c < low) { low = c; best = p; } } const len = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); low = Math.max(low, 0) + len * len * limit * .6; if (low < limit && len < .045) { heap.push([low, u, v, stamp[u], stamp[v], best]); up(heap.length - 1); } };
  const near = (v) => { const s = new Set(); for (const t of at[v]) if (!dead[t]) for (let k = 0; k < 3; k++) if (F[t * 3 + k] !== v) s.add(F[t * 3 + k]); return s; };
  for (let v = 0; v < n; v++) for (const w of near(v)) if (v < w) edge(v, w);
  while (heap.length) {
    const [, u, v, su, sv, p] = pop(); if (stamp[u] !== su || stamp[v] !== sv) continue;
    const A = near(u), B = near(v); let shared = 0; for (const x of A) if (B.has(x)) shared++; if (shared !== 2) continue;
    // Never fold a triangle over.
    let bad = false; for (const w of [u, v]) for (const t of at[w]) { if (dead[t]) continue; const f = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]]; if (f.includes(u) && f.includes(v)) continue; const o = normal(...f), k = w * 3, keep = [P[k], P[k + 1], P[k + 2]]; P[k] = p[0]; P[k + 1] = p[1]; P[k + 2] = p[2]; const q = normal(...f); [P[k], P[k + 1], P[k + 2]] = keep; if (o[0] * q[0] + o[1] * q[1] + o[2] * q[2] < .35 * Math.hypot(...o) * Math.hypot(...q)) { bad = true; break; } } if (bad) continue;
    P[u * 3] = p[0]; P[u * 3 + 1] = p[1]; P[u * 3 + 2] = p[2]; for (let k = 0; k < 10; k++) Q[u * 10 + k] += Q[v * 10 + k];
    for (const t of at[v]) { if (dead[t]) continue; const f = t * 3; if (F[f] === u || F[f + 1] === u || F[f + 2] === u) { dead[t] = 1; continue; } for (let k = 0; k < 3; k++) if (F[f + k] === v) F[f + k] = u; at[u].push(t); }
    at[u] = at[u].filter((t) => !dead[t]); at[v] = []; stamp[u]++; stamp[v]++; for (const w of near(u)) edge(u, w);
  }
  const id = new Int32Array(n).fill(-1), outP = [], outI = []; for (let t = 0; t < tris; t++) if (!dead[t]) for (let k = 0; k < 3; k++) { const v = F[t * 3 + k]; if (id[v] < 0) { id[v] = outP.length / 3; outP.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); } outI.push(id[v]); }
  return [outP, outI];
}
