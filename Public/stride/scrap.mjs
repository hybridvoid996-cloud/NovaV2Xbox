import * as T from "/vendor/three/three.module.min.js";
import { tagParts } from "./wear.mjs?v=1";

// Metal pieces patched together from painted scrap sheets: green, teal and
// blue, some corrugated, overlapping at odd angles with bent, rusty edges.
const { sin, cos, floor, max, min, abs, PI, hypot, round } = Math;
const chance = n => { const v = sin(n * 91.7 + 5.3) * 43758.5453; return v - floor(v); };
const paints = ["#86c653", "#c3cb68", "#62b5a2", "#5da0bb", "#5f8bb1", "#96cdb8", "#70b06c", "#9fafb7", "#85adc1", "#93b0bd", "#549a97", "#a6bf5b", "#6d8096", "#73c18d", "#4f84a8", "#59626a"];
const ribbed = new Set([8, 9]), dark = 15;

export function scrapMap() {
  const w = 256, make = fill => { const el = document.createElement("canvas"); el.width = el.height = 4 * w; const pen = el.getContext("2d"); pen.fillStyle = fill; pen.fillRect(0, 0, 4 * w, 4 * w); return pen; };
  const c = make("#456"), b = make("#a0a0a0");
  for (let i = 0; i < 16; i++) {
    const x = i % 4 * w, y = floor(i / 4) * w, r = j => chance(i * 37 + j);
    for (const pen of [c, b]) { pen.save(); pen.beginPath(); pen.rect(x, y, w, w); pen.clip(); }
    c.fillStyle = paints[i]; c.fillRect(x, y, w, w);
    if (ribbed.has(i)) for (let k = 0; k < 128; k++) {
      const wave = .5 + .5 * cos(k / 128 * 9 * 2 * PI), up = round(60 + 180 * wave);
      c.fillStyle = `rgba(${wave > .5 ? "225,240,248" : "22,38,56"},${abs(wave - .5) * .75})`; c.fillRect(x + k * 2, y, 2.4, w);
      b.fillStyle = `rgb(${up},${up},${up})`; b.fillRect(x + k * 2, y, 2.4, w);
    }
    // Broad faded patches, then rain streaks and scratches down to the steel.
    const smudge = (u, v, size, color, wide = 1) => {
      const [red, green, blue, strength] = color, fade = c.createRadialGradient(0, 0, 0, 0, 0, size);
      for (const [at, k] of [[0, 1], [.45, .8], [1, 0]]) fade.addColorStop(at, `rgba(${red},${green},${blue},${strength * k})`);
      c.save(); c.translate(u, v); c.scale(wide, 1); c.fillStyle = fade; c.fillRect(-size, -size, 2 * size, 2 * size); c.restore();
    };
    for (let j = 0; j < 8; j++) smudge(x + w * r(j), y + w * r(j + 20), 40 + 60 * r(j + 40), j % 2 ? [246, 255, 226, .3] : [16, 48, 66, .22], .6 + r(j + 60));
    // A dent: lit from above, shaded under it.
    for (let j = 0; j < 2; j++) { const u = x + w * (.25 + .5 * r(j + 90)), v = y + w * (.25 + .5 * r(j + 95)); smudge(u, v - 9, 26, [255, 255, 240, .26], 1.7); smudge(u, v + 9, 24, [14, 40, 56, .24], 1.7); }
    for (let j = 0; j < 7; j++) { c.strokeStyle = j % 3 ? "#e9f6f266" : "#1c334455"; c.lineWidth = 1.5 + 2 * r(j + 100); const u = x + w * r(j + 120), v = y + w * r(j + 140); c.beginPath(); c.moveTo(u, v); c.lineTo(u + 60 * (r(j + 160) - .5), v + 20 + 50 * r(j + 180)); c.stroke(); }
    if (i !== dark) {
      // Rust creeps in from two corners and the lower edge.
      for (let j = 0; j < 46; j++) {
        const side = j % 4, along = r(j + 200), deep = .05 * r(j + 220) ** 2, u = side < 2 ? along : side === 2 ? deep : 1 - deep, v = side < 2 ? (j % 8 < 6 ? 1 - deep : deep) : along;
        smudge(x + u * w, y + v * w, 5 + 15 * r(j + 240), [[118, 60, 32, .85], [186, 104, 52, .75], [84, 44, 30, .7]][j % 3], .7 + 1.1 * r(j + 250));
      }
      for (const [u, v] of [[.1, .1], [.9, .1], [.1, .9], [.9, .9], [.5, .09]]) {
        c.fillStyle = "#1d2c38a0"; c.beginPath(); c.arc(x + u * w + 2, y + v * w + 3, 8, 0, 2 * PI); c.fill();
        c.fillStyle = "#d5dfdd"; c.beginPath(); c.arc(x + u * w, y + v * w, 5.5, 0, 2 * PI); c.fill();
        b.fillStyle = "#fff"; b.beginPath(); b.arc(x + u * w, y + v * w, 7, 0, 2 * PI); b.fill();
      }
      // A torn hole with a bright bent lip.
      if (i === 0 || i === 3 || i === 7) {
        const u = x + w * (.3 + .4 * r(300)), v = y + w * (.3 + .4 * r(301)), ring = size => { c.beginPath(); for (let k = 0; k < 9; k++) { const s = size * (.7 + .6 * r(310 + k)); c.lineTo(u + cos(k / 9 * 2 * PI) * s, v + sin(k / 9 * 2 * PI) * s * .8); } c.closePath(); c.fill(); };
        c.fillStyle = "#dfe8df"; ring(15); c.fillStyle = "#8a4a27"; ring(12); c.fillStyle = "#22303a"; ring(9.5);
      }
    }
    c.restore(); b.restore();
  }
  const map = new T.CanvasTexture(c.canvas), relief = new T.CanvasTexture(b.canvas);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = relief.anisotropy = 4;
  return { map, relief };
}

// Keep the part of a convex outline where a*x + b*y <= limit.
function clip(points, a, b, limit) {
  const out = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], dp = a * p[0] + b * p[1] - limit, dq = a * q[0] + b * q[1] - limit;
    if (dp <= 0) out.push(p);
    if (dp < 0 && dq > 0 || dp > 0 && dq < 0) { const t = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
  });
  return out;
}
const within = (points, [x0, y0, x1, y1]) => clip(clip(clip(clip(points, -1, 0, -x0), 1, 0, x1), 0, -1, -y0), 0, 1, y1);

// The loose sheets over a wall, in thirds of its width and height, laid out
// like the scrap wall: warm greens left, blues in the middle, bright green right.
const patches = [
  [.45, .5, .95, 1.05, .05, 5], [1.35, .42, .8, .95, -.07, 9], [2.5, .55, 1.05, 1.05, .04, 0],
  [.4, 1.4, .85, 1.1, -.06, 11], [1.02, 1.05, .8, 1.15, .1, 2], [1.72, 1.42, .82, 1.25, .03, 3],
  [2.52, 1.5, 1.05, .95, -.06, 6], [.42, 2.45, .9, 1, .08, 1], [1.05, 2.2, .72, 1.05, -.12, 8],
  [1.75, 2.5, 1.05, .8, .05, 10], [2.5, 2.42, .95, .85, -.09, 7],
];

export function scrapFactory(width, height, corners, roofHeight, cornerCut) {
  const cache = new Map(), half = width / 2, V = T.Vector3;
  const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), minus = v => v.clone().negate();
  return function scrap(type, mask) {
    const id = type + ":" + [...mask].sort().join("");
    if (cache.has(id)) return cache.get(id);
    const positions = [], normals = [], uv = [], colors = [], phases = [], indices = [], starts = [], p = new V();
    let serial = 0, patch = false;
    const square = ([x, y, w, h, turn]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + cos(turn) * a * w / 2 - sin(turn) * b * h / 2, y + sin(turn) * a * w / 2 + cos(turn) * b * h / 2]);
    // One sheet. `outline` is what is left of `spec` after trimming. It faces
    // N of the frame at `top`; `under` gives it a second face below.
    function sheet({ o, U, V: W, N }, spec, outline, top, under, cell, phase, ragged = .26) {
      if (outline.length < 3) return;
      const seed = ++serial * 13.7, [x, y, w, h, turn] = spec, points = [];
      const cx = outline.reduce((s, q) => s + q[0], 0) / outline.length, cy = outline.reduce((s, q) => s + q[1], 0) / outline.length;
      const size = min(...outline.map(q => hypot(q[0] - cx, q[1] - cy)));
      if (size < .05) return;
      starts.push([positions.length / 3, patch]);
      outline.forEach((q, i) => {
        const r = outline[(i + 1) % outline.length], long = hypot(r[0] - q[0], r[1] - q[1]);
        if (long < .01) return;
        const parts = max(1, round(long / ragged));
        for (let k = 0; k < parts; k++) {
          const t = k ? (k + .5 * (chance(seed + i * 9 + k) - .5)) / parts : 0, bite = min(.065, size * .22) * chance(seed + i * 17 + k * 3) ** 1.5;
          const a = q[0] + (r[0] - q[0]) * t, b = q[1] + (r[1] - q[1]) * t, d = hypot(cx - a, cy - b) || 1;
          points.push([a + (cx - a) / d * bite, b + (cy - b) / d * bite]);
        }
      });
      const n = points.length, cu = cell % 4, cv = 3 - floor(cell / 4), tone = .92 + .16 * chance(seed + 1), leanU = .11 * (chance(seed + 2) - .5), leanV = .11 * (chance(seed + 3) - .5);
      const vertex = (a, b, z, nx, ny, nz, tint) => {
        const da = a - x, db = b - y, s = (cos(turn) * da + sin(turn) * db) / w + .5, t = (-sin(turn) * da + cos(turn) * db) / h + .5;
        p.copy(o).addScaledVector(U, a).addScaledVector(W, b).addScaledVector(N, z); positions.push(p.x, p.y, p.z);
        p.set(0, 0, 0).addScaledVector(U, nx).addScaledVector(W, ny).addScaledVector(N, nz).normalize(); normals.push(p.x, p.y, p.z);
        uv.push((cu + .02 + .96 * min(1, max(0, s))) / 4, (cv + .02 + .96 * min(1, max(0, t))) / 4); colors.push(...tint); phases.push(phase);
        return positions.length / 3 - 1;
      };
      // Bare bright steel along the bent lip on some sheets, rust on others.
      const lip = min(.034, size * .16), edge = cell === dark ? [.8, .8, .8] : chance(seed + 4) < .55 ? [1.55, 1.5, 1.42] : [1.15, .56, .34];
      const inner = points.map(([a, b]) => { const d = hypot(cx - a, cy - b) || 1; return [a + (cx - a) / d * lip, b + (cy - b) / d * lip]; });
      for (const [z, sign] of under === null ? [[top, 1]] : [[top, 1], [under, -1]]) {
        const tri = (a, b, c) => sign > 0 ? indices.push(a, b, c) : indices.push(a, c, b), plain = [tone, tone, tone];
        const mid = vertex(cx, cy, z, leanU, leanV, sign, plain), fan = inner.map(([a, b]) => vertex(a, b, z, leanU, leanV, sign, plain));
        const near = inner.map(([a, b]) => vertex(a, b, z, 0, 0, sign, edge)), far = points.map(([a, b]) => vertex(a, b, z, (a - cx) * .5, (b - cy) * .5, sign, edge));
        for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(mid, fan[i], fan[j]); tri(near[i], far[i], far[j]); tri(near[i], far[j], near[j]); }
      }
      const base = under ?? top - .014, rim = [.42, .36, .34];
      for (let i = 0; i < n; i++) {
        const [a, b] = points[i], [c, d] = points[(i + 1) % n], nx = d - b, ny = a - c;
        const k = [vertex(a, b, base, nx, ny, 0, rim), vertex(c, d, base, nx, ny, 0, rim), vertex(c, d, top, nx, ny, 0, rim), vertex(a, b, top, nx, ny, 0, rim)];
        indices.push(k[0], k[1], k[2], k[0], k[2], k[3]);
      }
    }
    const strip = (frame, x0, y0, x1, y1, top, under, cell, phase, ragged) => { const spec = [(x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, 0]; sheet(frame, spec, square(spec), top, under, cell, phase, ragged); };
    // A surface of n by n tiles. Solid sheets fill the tiles that are left and
    // loose ones cross their seams, but nothing hangs into an opening.
    function patchwork(frame, n, x0, y0, w, h, open, { back = null, trim = q => q, when = t => .04 + .74 * t, side = 0, fill = true, count = patches.length, ragged } = {}) {
      const tw = w / n, th = h / n, jag = seed => .035 * (chance(seed) - .35);
      const ok = (c, r) => c >= 0 && r >= 0 && c < n && r < n && !open(c, r);
      if (fill) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        if (!ok(c, r)) continue;
        // Overlap up and down only where that cannot poke a corner into an opening.
        const over = to => ok(c, to) && [-1, 1].every(q => !ok(c + q, r) || ok(c + q, to)) ? .06 : 0;
        const a = x0 + c * tw - (ok(c - 1, r) ? .06 : 0), b = x0 + (c + 1) * tw + (ok(c + 1, r) ? .06 : 0), d = y0 + r * th - over(r - 1), e = y0 + (r + 1) * th + over(r + 1);
        const thick = .03 + .004 * ((c + 2 * r) % 5), spec = [(a + b) / 2, (d + e) / 2, b - a, e - d, 0];
        sheet(frame, spec, trim(square(spec)), thick, -thick, [4, 10, 13, 14, 12, 2, 7, 3, 6][(r * 3 + c * 4) % 9], when((r + .4) / n) + .08 * chance(r * 5 + c), ragged);
      }
      for (const [face, flip] of back ? [[frame, 0], [back, 1]] : [[frame, side]]) patches.slice(0, count).forEach(([px, py, pw, ph, turn, cell], i) => {
        const cx = px / 3 * n, cy = (flip ? 3 - py : py) / 3 * n, k = n / 3 * (n < 3 ? 1.12 : 1);
        const own = [min(n - 1, floor(cx)), min(n - 1, floor(cy))], openAt = (c, r) => !ok(flip && back ? n - 1 - c : c, r);
        if (openAt(...own)) return;
        // Cross into a neighbour only when every tile it touches is still there.
        let c0 = max(0, floor(cx - pw * k / 2 + .06)), c1 = min(n - 1, floor(cx + pw * k / 2 - .06)), r0 = max(0, floor(cy - ph * k / 2 + .06)), r1 = min(n - 1, floor(cy + ph * k / 2 - .06));
        for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) if (openAt(c, r)) { [c0, r0] = own; [c1, r1] = own; }
        const left = back && flip ? -(x0 + w) : x0, out = .02, spec = [left + cx * tw, y0 + cy * th, pw * k * tw, ph * k * th, turn * (flip ? -1.3 : 1)];
        let outline = within(square(spec), [left + c0 * tw - (c0 ? 0 : out + jag(i)), y0 + r0 * th, left + (c1 + 1) * tw + (c1 < n - 1 ? 0 : out + jag(i + 9)), y0 + (r1 + 1) * th]);
        if (back && flip) outline = trim(outline.map(([a, b]) => [-a, b]).reverse()).map(([a, b]) => [-a, b]).reverse(); else outline = trim(outline);
        patch = true;
        sheet(face, spec, outline, .049 + .0026 * i, null, flip ? [0, 3, 1, 8, 6, 2, 11, 9, 5, 0, 4][i] : cell, min(.98, when(cy / n) + .1 + .08 * chance(i * 3.1)), ragged);
        patch = false;
      });
    }
    function wall() {
      const cut = cornerCut(mask), o = new V();
      const slope = cut && (cut.upper ? 1 : -1) * width / height, limit = cut && cut.widthAt(cut.upper ? height : 0) - half + (cut.upper ? width : 0);
      patchwork({ o, U: X, V: Y, N: Z }, 3, -half, 0, width, height, (c, r) => !cut && mask.has(r * 3 + c), { back: { o, U: minus(X), V: Y, N: minus(Z) }, trim: cut ? q => clip(q, cut.side, slope, limit) : q => q });
      // A battered pipe rides along the top where the wall is whole.
      if (!mask.size) for (let i = 0; i < 3; i++) strip({ o, U: X, V: Y, N: Z }, -half + i * width / 3, height - .1, -half + (i + 1) * width / 3 + (i < 2 ? .03 : 0), height - .012, .083 + .003 * i, -.083 - .003 * i, dark, .86 + .04 * i);
    }
    function floorSlab() {
      const o = new V(0, -.045, 0), down = minus(Y);
      patchwork({ o, U: X, V: minus(Z), N: Y }, 2, -half, -half, width, width, (c, r) => mask.has(c + (1 - r) * 2));
      patchwork({ o, U: X, V: Z, N: down }, 2, -half, -half, width, width, (c, r) => mask.has(c + r * 2), { fill: false, side: 1 });
    }
    function stairs() {
      const n = 14, deep = width / n, rise = height / n, up = new V(0, height, width).normalize(), out = new V(0, width, -height).normalize(), long = hypot(height, width);
      const o = new V(0, 0, -half).addScaledVector(out, -.12);
      patchwork({ o, U: minus(X), V: up, N: out }, 3, -half, 0, width, long, () => false, { count: 0 });
      patchwork({ o, U: X, V: up, N: minus(out) }, 3, -half, 0, width, long, () => false, { fill: false });
      // Bent treads, patched from two or three sheets each.
      const tread = [3, 2, 8, 5, 0, 7, 4, 13, 9, 6];
      for (let i = 0; i < n; i++) {
        const split = [-half, ...(i % 3 ? [-.3 + 1.3 * (chance(i) - .5)] : [-.9 + .5 * chance(i), .75 + .5 * chance(i + 7)]), half], at = new V(0, 0, (i + .5) * deep - half);
        for (let k = 0; k < split.length - 1; k++) {
          const cell = tread[(i * 3 + k * 4) % 10], when = .08 + .76 * i / n + .05 * k, y = (i + .5) * rise + .007 - .004 * (k % 2);
          strip({ o: at, U: X, V: minus(Z), N: Y }, split[k] + .004, -deep / 2 + .002, split[k + 1] - .004, deep / 2 + .012, y, null, cell, when, .9);
          strip({ o: new V(0, 0, i * deep - half), U: minus(X), V: Y, N: minus(Z) }, -split[k + 1] + .004, y - rise - .004, -split[k] - .004, y - .008, .004, null, cell, when, .9);
        }
      }
    }
    function cone() {
      const apex = new V(0, height / 2, 0), tips = corners.map(([x, z]) => new V(x * half, roofHeight(mask, x, z), z * half));
      for (let side = 0; side < 4; side++) {
        const a = tips[side], b = tips[(side + 1) % 4], N = a.clone().sub(apex).cross(b.clone().sub(apex)).normalize();
        if (N.y < 0) N.negate();
        const U = b.clone().sub(a).normalize(), W = new V().crossVectors(N, U), flat = q => { const d = q.clone().sub(apex); return [d.dot(U), d.dot(W)]; };
        const A = flat(a), B = flat(b), o = apex.clone().addScaledVector(N, -.045), upright = A[1] < 0;
        const [L, R] = A[0] < B[0] ? [A, B] : [B, A], low = min(L[1], R[1], 0), top = max(L[1], R[1], 0), tall = top - low;
        // Trim everything to the triangle.
        const tri = upright ? [[0, 0], L, R] : [[0, 0], R, L];
        const trim = q => { tri.forEach((s, i) => { const e = tri[(i + 1) % 3]; q = q.length ? clip(q, e[1] - s[1], s[0] - e[0], (e[1] - s[1]) * s[0] + (s[0] - e[0]) * s[1]) : q; }); return q; };
        const wide = R[0] - L[0], when = t => .06 + .7 * (upright ? t : 1 - t);
        patchwork({ o, U, V: W, N }, 3, L[0], low, wide, tall, () => false, { trim, when, ragged: .42 });
        const ridge = a.clone().sub(apex), long = ridge.length(), r = ridge.clone().normalize(), across = new V().crossVectors(Y, r).normalize(), lift = new V().crossVectors(r, across).normalize();
        for (let k = 0; k < 3; k++) strip({ o: apex, U: r, V: across, N: lift }, long * k / 3, -.075, long * (k + 1) / 3 + (k < 2 ? .04 : 0), .075, .05 + .004 * k, -.04 - .004 * k, [dark, 7, 12][k], .35 + .45 * k / 3, .6);
      }
    }
    [wall, floorSlab, stairs, cone][type]();
    const g = new T.BufferGeometry();
    g.setIndex(indices);
    for (const [name, data, size] of [["position", positions, 3], ["normal", normals, 3], ["uv", uv, 2], ["color", colors, 3], ["boardPhase", phases, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(data, size));
    tagParts(g, starts);
    g.computeBoundingSphere();
    cache.set(id, g);
    return g;
  };
}
