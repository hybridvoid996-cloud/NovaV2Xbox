import * as T from "/vendor/three/three.module.min.js";
import { tagParts } from "./wear.mjs?v=1";

// Brick pieces built from real bricks: long thin courses, each brick a little
// crooked, with painted light edges. One shared mesh per shape, like timber.
const cols = 4, rows = 4, courses = 15;
const { sin, floor, max, min, abs, PI } = Math;
const chance = n => { const v = sin(n * 127.1 + 3.7) * 43758.5453; return v - floor(v); };

// Fifteen painted bricks, and a last cell of plain mortar.
export function clayMap() {
  const w = 256, h = 128;
  const make = fill => { const el = document.createElement("canvas"); el.width = cols * w; el.height = rows * h; const pen = el.getContext("2d"); pen.fillStyle = fill; pen.fillRect(0, 0, el.width, el.height); return pen; };
  const c = make("#5a2a20"), b = make("#808080");
  const clay = ["#d9643a", "#e2773f", "#c9522f", "#dd6c42", "#a83a27", "#e88650", "#cf5b35", "#8f3024", "#d86038", "#e57d49", "#bf4a2d", "#dc6a3c", "#9c3526", "#e0713f", "#cb5532"];
  for (let i = 0; i < cols * rows; i++) {
    const x = i % cols * w, y = floor(i / cols) * h;
    if (i === cols * rows - 1) { c.fillStyle = "#6d4537"; c.fillRect(x, y, w, h); continue; }
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.fillStyle = clay[i]; c.fillRect(x, y, w, h);
    // Broad dry brush strokes, warm on top and deep below.
    for (let j = 0; j < 9; j++) {
      c.fillStyle = j % 2 ? "#ffb37a30" : "#5a14102a"; c.beginPath();
      c.ellipse(x + w * chance(i * 9 + j), y + h * chance(i * 5 + j + 40), 24 + 46 * chance(i + j * 7), 5 + 9 * chance(j + i * 3), .25 * (chance(i * j + 2) - .5), 0, 2 * PI); c.fill();
    }
    const shade = c.createLinearGradient(0, y, 0, y + h);
    shade.addColorStop(0, "#ffd9a638"); shade.addColorStop(.35, "#ffffff00"); shade.addColorStop(1, "#4d0f1048"); c.fillStyle = shade; c.fillRect(x, y, w, h);
    // Worn light edges, brightest along the top, broken here and there.
    c.lineJoin = "round"; c.strokeStyle = "#ffc79a"; c.lineWidth = 9; c.strokeRect(x + 3, y + 5, w - 6, h - 10);
    c.strokeStyle = "#ffe6c8"; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 6, y + 5); c.lineTo(x + w - 6, y + 5); c.stroke();
    c.strokeStyle = clay[i]; c.lineWidth = 10;
    for (let j = 0; j < 3; j++) { const u = x + 20 + (w - 70) * chance(i * 11 + j), v = j % 2 ? y + 4 : y + h - 4; c.beginPath(); c.moveTo(u, v); c.lineTo(u + 14 + 22 * chance(i + j), v); c.stroke(); }
    c.restore();
    b.fillStyle = "#b4b4b4"; b.fillRect(x, y, w, h); b.fillStyle = "#e4e4e4"; b.fillRect(x + 12, y + 14, w - 24, h - 28);
  }
  const map = new T.CanvasTexture(c.canvas), relief = new T.CanvasTexture(b.canvas);
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = relief.anisotropy = 4;
  return { map, relief };
}

export function masonryFactory(width, height, corners, roofHeight, cornerCut) {
  const cache = new Map(), half = width / 2, V = T.Vector3;
  // The six sides of a box: outward axis, then the axes its picture follows.
  const sides = [[2, 1, 0, 1], [2, -1, 0, 1], [1, 1, 0, 2], [1, -1, 0, 2], [0, 1, 2, 1], [0, -1, 2, 1]];
  return function masonry(type, mask) {
    const id = type + ":" + [...mask].sort().join("");
    if (cache.has(id)) return cache.get(id);
    const positions = [], normals = [], uv = [], phases = [], indices = [], starts = [], p = new V();
    let serial = 0, backed = type !== 2;
    // A box at `at`, with its length, height and depth along three axes.
    function block(at, axes, size, phase, mortar = false) {
      // Only bricks with mortar behind them can fall out.
      starts.push([positions.length / 3, mortar ? null : backed]);
      const cell = mortar ? cols * rows - 1 : floor(chance(++serial * 3.3) * (cols * rows - 1)), cu = cell % cols, cv = rows - 1 - floor(cell / cols);
      for (const [n, sign, a, b] of sides) {
        const k = positions.length / 3;
        for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          p.copy(at).addScaledVector(axes[n], sign * size[n] / 2).addScaledVector(axes[a], s * size[a] / 2).addScaledVector(axes[b], t * size[b] / 2);
          positions.push(p.x, p.y, p.z); normals.push(axes[n].x * sign, axes[n].y * sign, axes[n].z * sign);
          // The short ends show only the end of the painted brick.
          const u = n === 0 ? (s + 1) * .13 : (s + 1) / 2;
          uv.push((cu + .012 + u * .976) / cols, (cv + .02 + (t + 1) / 2 * .96) / rows); phases.push(phase);
        }
        const cross = new V().crossVectors(axes[a], axes[b]).dot(axes[n]) * sign > 0;
        indices.push(...(cross ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2]));
      }
    }
    // One course from x0 to x1. Joints stay on the same bond after an edit.
    function course(row, x0, x1, tall, deep, long, place, phase, loose = 1) {
      if (x1 - x0 < .04) return;
      const shift = (row % 2) * .5 + .13 * (chance(row * 7.7) - .5);
      for (let i = floor((x0 + half) / long - shift) - 1; ; i++) {
        const joint = n => -half + (n + shift + .16 * (chance(n * 3.1 + row * 17) - .5)) * long;
        let a = max(x0, joint(i)), b = min(x1, joint(i + 1));
        if (joint(i) >= x1) break;
        if (b - a < .05) continue;
        const n = row * 31 + i, wob = chance(n * 1.9) - .5;
        place((a + b) / 2, b - a - .014, tall - .013, deep + loose * (.034 * chance(n * 5.3)), wob * loose, phase + .12 * chance(n * 2.3));
      }
    }
    function spans(count, solid, emit) { let i = 0; while (i < count) { if (!solid(i)) { i++; continue; } const from = i++; while (i < count && solid(i)) i++; emit(from, i); } }
    const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1), at = new V();
    function wall() {
      const cut = cornerCut(mask), tall = height / courses;
      for (let row = 0; row < courses; row++) {
        const y = (row + .5) * tall, phase = .04 + .78 * row / courses, runs = [];
        if (cut) { const reach = cut.widthAt(y) - half; runs.push(cut.side > 0 ? [-half, reach] : [-reach, half]); }
        else spans(3, c => !mask.has(floor(row / 5) * 3 + c), (a, b) => runs.push([a * width / 3 - half, b * width / 3 - half]));
        for (const [a, b] of runs) {
          if (b - a < .05) continue;
          block(at.set((a + b) / 2, y, 0), [X, Y, Z], [b - a - .05, tall + .002, .1], phase, true);
          course(row, a, b, tall, .135, .69, (x, long, high, deep, wob, when) => {
            const turn = wob * .022, u = new V(Math.cos(turn), sin(turn), 0), v = new V(-sin(turn), Math.cos(turn), 0);
            block(at.set(x, y, wob * .022), [u, v, Z], [long, high, deep], when);
          }, phase);
        }
      }
    }
    function floorSlab() {
      const n = 12, tall = width / n;
      for (let row = 0; row < n; row++) {
        const z = (row + .5) * tall - half, line = floor(row / (n / 2));
        spans(2, c => !mask.has(c + line * 2), (a, b) => {
          const x0 = a * half - half, x1 = b * half - half;
          block(at.set((x0 + x1) / 2, -.052, z), [X, Z, Y], [x1 - x0 - .04, tall + .002, .08], .05 + .7 * row / n, true);
          course(row, x0, x1, tall, .1, .8, (x, long, high, deep, wob, when) => block(at.set(x, -.045, z), [X, Z, Y], [long, high, min(deep, .118)], when), .05 + .72 * row / n, .5);
        });
      }
    }
    function stairs() {
      const n = 14, deep = width / n, rise = height / n, along = new V(0, height, width).normalize(), out = new V(0, width, -height).normalize();
      // The slab under the steps, in the same courses so it reads from below.
      for (let row = 0; row < 16; row++) {
        const t = (row + .5) / 16, size = Math.hypot(height, width) / 16;
        course(row, -half, half, size, .09, .8, (x, long, high, d, wob, when) =>
          block(at.set(x, height * t, width * t - half).addScaledVector(out, -.12), [X, along, out], [long, high, .1], when), .04 + .75 * t, .4);
      }
      for (let i = 0; i < n; i++)
        course(i, -half, half, rise, deep, .69, (x, long, high, d, wob, when) =>
          block(at.set(x, (i + .5) * rise - .076, (i + .5) * deep - half + wob * .012), [X, Y, Z], [long, .166, deep - .004], when), .08 + .76 * i / n, .4);
    }
    function cone() {
      const apex = new V(0, height / 2, 0), tips = corners.map(([x, z]) => new V(x * half, roofHeight(mask, x, z), z * half));
      const n = 10;
      for (let side = 0; side < 4; side++) {
        backed = true;
        const a = tips[side], b = tips[(side + 1) % 4], face = a.clone().sub(apex).cross(b.clone().sub(apex)).normalize();
        if (face.y < 0) face.negate();
        const span = a.clone().sub(apex).cross(b.clone().sub(apex)).length() / a.distanceTo(b), dir = b.clone().sub(a).normalize(), down = new V().crossVectors(face, dir).normalize();
        for (let j = 0; j < n; j++) {
          const t = (j + .5) / n, A = apex.clone().lerp(a, t).addScaledVector(face, -.05), B = apex.clone().lerp(b, t).addScaledVector(face, -.05), long = A.distanceTo(B), pieces = max(1, Math.round(long / .69));
          block(A.clone().lerp(B, .5).addScaledVector(face, -.012), [dir, down, face], [long, span / n + .004, .05], .1 + .75 * (1 - t), true);
          for (let k = 0; k < pieces; k++) {
            const bias = pieces > 1 ? (j % 2 ? .13 : -.13) : 0, edge = i => i <= 0 ? 0 : i >= pieces ? 1 : (i + bias) / pieces, from = edge(k), to = edge(k + 1), wob = chance(side * 40 + j * 9 + k) - .5;
            block(A.clone().lerp(B, (from + to) / 2).addScaledVector(face, .012 * wob), [dir, down, face], [long * (to - from) - .014, span / n - .012, .09], .08 + .8 * (1 - t) + .08 * wob);
          }
        }
        // Ridge bricks cover where two faces meet.
        backed = false;
        const ridge = a.clone().sub(apex), length = ridge.length(), r = ridge.clone().normalize(), across = new V().crossVectors(Y, r).normalize(), top = new V().crossVectors(r, across).normalize(), count = 5;
        for (let k = 0; k < count; k++) block(apex.clone().addScaledVector(r, length * (k + .5) / count).addScaledVector(top, .004), [r, across, top], [length / count - .014, .15, .1], .3 + .5 * k / count);
      }
    }
    [wall, floorSlab, stairs, cone][type]();
    const g = new T.BufferGeometry();
    g.setIndex(indices);
    for (const [name, data, size] of [["position", positions, 3], ["normal", normals, 3], ["uv", uv, 2], ["boardPhase", phases, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(data, size));
    tagParts(g, starts);
    g.computeBoundingSphere();
    cache.set(id, g);
    return g;
  };
}
