// Winter and weather for Nova Square.
//   snow      settles on everything flat: the lawns and treetops go white, the stone gets patches. Rain makes it all look wet
//   lights    Christmas lights strung between the lamp posts round the plaza, and a big decorated tree with a star on top
//   day/night the sky goes from day to sunset to a starry night and back every 10 minutes. The lamps and the lights come on at night
//   weather   snow and rain showers come and go
// The time of day and the weather are worked out from the clock, so everybody on a server sees the same sky without sending anything.
// Cheap on purpose: snow and rain are moved on the graphics card, every light is one flat glow, the snow is a few lines in the ground shader.
import * as THREE from '/vendor/three/three.module.min.js';

export const DAY = 600, SLOT = 150;              // seconds in a whole day; seconds each spell of weather lasts
const TAU = Math.PI * 2, c01 = (v) => Math.max(0, Math.min(1, v)), sstep = (a, b, v) => { const t = c01((v - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (p, c, w) => Math.max(0, 1 - Math.abs(p - c) / w);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// where the day is at: night 0..1, dusk 0..1 (the orange at sunset and sunrise)
export function dayAt(now) { const p = (now % DAY) / DAY; return { p, night: sstep(0.55, 0.66, p) * (1 - sstep(0.9, 0.995, p)), dusk: Math.max(bump(p, 0.6, 0.07), bump(p, 0.955, 0.055)) }; }
// the weather for this spell: 0 clear, 1 snow, 2 rain
export function weatherAt(now, winter) { const h = hash(Math.floor(now / SLOT)); return winter ? (h < 0.35 ? 0 : h < 0.8 ? 1 : 2) : (h < 0.6 ? 0 : 2); }

// ---------- snow lying on the map: patched into every map material's shader ----------
const SN = { uSnow: { value: 0 }, uWet: { value: 0 } };
function snowify(m, k = 1) {
  if (!m || !m.isMeshLambertMaterial || m.userData.snow) return; m.userData.snow = true;
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = function (sh, r) {
    prev.call(this, sh, r); sh.uniforms.uSnow = SN.uSnow; sh.uniforms.uWet = SN.uWet;
    sh.vertexShader = 'varying vec3 vSnP, vSnN;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
	{ vec4 snp = vec4(transformed, 1.0); vec3 snn = objectNormal;
#ifdef USE_INSTANCING
	snp = instanceMatrix * snp; snn = mat3(instanceMatrix) * snn;
#endif
	vSnP = (modelMatrix * snp).xyz; vSnN = normalize(mat3(modelMatrix) * snn); }`);
    sh.fragmentShader = 'uniform float uSnow, uWet;\nvarying vec3 vSnP, vSnN;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
	{ vec3 q = vSnP; float n = 0.5 + 0.25 * sin(q.x * 0.043 + 1.7 * sin(q.z * 0.031)) + 0.25 * sin(q.z * 0.057 - q.x * 0.021 + 1.3 * sin(q.x * 0.11));
	  float fine = fract(sin(dot(floor(q.xz * 1.3), vec2(12.9898, 78.233))) * 43758.5453), green = smoothstep(0.015, 0.07, diffuseColor.g - max(diffuseColor.r, diffuseColor.b));
	  float cov = smoothstep(0.3, 0.72, normalize(vSnN).y) * max(smoothstep(0.38, 0.62, n + fine * 0.1), green) * uSnow * ${k.toFixed(2)};
	  diffuseColor.rgb *= 1.0 - 0.3 * uWet * (1.0 - cov);
	  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.91, 0.97) * (0.95 + 0.07 * fine), cov); }`);
  };
  m.customProgramCacheKey = () => key + '|snow' + k; m.needsUpdate = true;
}

// ---------- every light is a flat glow that always faces you: a hot centre and a soft halo, brighter and bigger at night ----------
// ph < -1.5: always lit (the star). -1.5 < ph < 0: only at night (the lamps). ph >= 0: Christmas bulbs, twinkling
function glowMaterial(time, glow) {
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uGlow: { value: 0 } }]), fog: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 at; attribute vec3 col; attribute float ph, sz; uniform float uT, uGlow; varying vec3 vC; varying vec2 vQ; varying float vA;
#include <fog_pars_vertex>
void main() {
	float s = ph < -1.5 ? sz * (0.75 + 0.35 * uGlow) : ph < 0.0 ? sz * uGlow : sz * (0.5 + 1.1 * uGlow);
	vA = ph < 0.0 ? 0.9 + 0.1 * sin(uT * 2.0 + at.x) : 0.5 + 0.5 * sin(uT * (1.3 + fract(ph * 3.7) * 2.2) + ph * 40.0); vC = col; vQ = position.xy;
	vec4 mvPosition = modelViewMatrix * vec4(at, 1.0); mvPosition.xy += position.xy * s; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float uGlow; varying vec3 vC; varying vec2 vQ; varying float vA;
#include <fog_pars_fragment>
void main() {
	float r = length(vQ); if (r > 1.0) discard;
	vec3 c = vC * pow(1.0 - r, 2.4) * (0.3 + 0.9 * uGlow) * (0.45 + 0.55 * vA) + mix(vC, vec3(1.0), 0.5) * smoothstep(0.3, 0.1, r) * (0.55 + 0.45 * vA);
#ifdef USE_FOG
	c *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
#endif
	gl_FragColor = vec4(c, 1.0);
}` });
  m.uniforms.uT = time; m.uniforms.uGlow = glow; return m;
}
function glows(list, time, glow) {
  const g = new THREE.InstancedBufferGeometry(); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  const at = new Float32Array(list.length * 3), col = new Float32Array(list.length * 3), ph = new Float32Array(list.length), sz = new Float32Array(list.length), c = new THREE.Color();
  list.forEach((b, i) => { at.set(b.p, i * 3); c.set(b.c); col.set([c.r, c.g, c.b], i * 3); ph[i] = b.ph; sz[i] = b.s; });
  g.setAttribute('at', new THREE.InstancedBufferAttribute(at, 3)); g.setAttribute('col', new THREE.InstancedBufferAttribute(col, 3)); g.setAttribute('ph', new THREE.InstancedBufferAttribute(ph, 1)); g.setAttribute('sz', new THREE.InstancedBufferAttribute(sz, 1));
  g.instanceCount = list.length; const o = new THREE.Mesh(g, glowMaterial(time, glow)); o.frustumCulled = false; o.renderOrder = 5; o.userData.size = sz.slice(); return o;
}

// ---------- falling snow and rain: a box of flakes or drops that follows the camera, moved on the graphics card ----------
const FALL_V = `attribute float rnd; uniform float uT, uAmt, uPx, uSp, uSway; uniform vec3 uC; varying float vA;
const float W = 90.0, H = 60.0;
vec3 place() {
	vec3 b = position; float t = uT * uSp * (0.75 + 0.5 * rnd);
	float x = b.x + sin(uT * 0.9 + rnd * 40.0) * uSway + uT * 1.4, z = b.z + cos(uT * 0.7 + rnd * 30.0) * uSway * 0.8;
	return vec3(uC.x + mod(x - uC.x + W * 0.5, W) - W * 0.5, uC.y - 22.0 + mod(b.y - t, H), uC.z + mod(z - uC.z + W * 0.5, W) - W * 0.5);
}
float fade(vec3 w) { return step(rnd, uAmt) * (1.0 - smoothstep(W * 0.32, W * 0.5, length(w.xz - uC.xz))) * smoothstep(0.0, 6.0, w.y - uC.y + 22.0) * (1.0 - smoothstep(H - 10.0, H, w.y - uC.y + 22.0)); }`;
function snowfall(n, time) {
  const p = new Float32Array(n * 3), r = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 90; p[i * 3 + 1] = Math.random() * 60; p[i * 3 + 2] = Math.random() * 90; r[i] = Math.random(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(r, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: time, uAmt: { value: 0 }, uPx: { value: 300 }, uSp: { value: 4.5 }, uSway: { value: 1.6 }, uC: { value: new THREE.Vector3() }, uNight: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: FALL_V + `\nvoid main() { vec3 w = place(); vec4 mv = modelViewMatrix * vec4(w, 1.0); gl_Position = projectionMatrix * mv; vA = fade(w); gl_PointSize = vA > 0.0 ? (0.3 + 0.26 * fract(rnd * 7.3)) * uPx / max(1.0, -mv.z) : 0.0; }`,
    fragmentShader: 'uniform float uNight; varying float vA; void main() { float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(vec3(0.96, 0.98, 1.0) * (1.0 - 0.45 * uNight), vA * smoothstep(0.5, 0.12, d) * 0.95); }' });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}
function rainfall(n, time) {
  const p = new Float32Array(n * 6), r = new Float32Array(n * 2), e = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const x = Math.random() * 90, y = Math.random() * 60, z = Math.random() * 90, q = Math.random(); p.set([x, y, z, x, y, z], i * 6); r[i * 2] = r[i * 2 + 1] = q; e[i * 2 + 1] = 1; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('rnd', new THREE.BufferAttribute(r, 1)); g.setAttribute('e', new THREE.BufferAttribute(e, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uT: time, uAmt: { value: 0 }, uPx: { value: 300 }, uSp: { value: 62 }, uSway: { value: 0 }, uC: { value: new THREE.Vector3() }, uNight: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: FALL_V + `\nattribute float e;\nvoid main() { vec3 w = place() + vec3(0.35, 2.6, 0.0) * e; vA = fade(w) * (1.0 - 0.6 * e); gl_Position = projectionMatrix * modelViewMatrix * vec4(w, 1.0); }`,
    fragmentShader: 'uniform float uNight; varying float vA; void main() { gl_FragColor = vec4(vec3(0.82, 0.87, 0.95) * (1.0 - 0.5 * uNight), vA * 0.62); }' });
  const o = new THREE.LineSegments(g, m); o.frustumCulled = false; o.renderOrder = 6; return o;
}

// ---------- the big tree ----------
function bigTree(map, x, z, bulbs) {
  const g = new THREE.Group(), y0 = map.baseY(x, z), L = (c, o) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, ...o });
  g.position.set(x, y0, z);
  const needle = L(0x1f7040), needle2 = L(0x195a33), add = (geo, m, p, rot) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); if (rot) o.rotation.set(...rot); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(2.2, 3, 8, 8), L(0x5a3a24), [0, 4, 0]); add(new THREE.CylinderGeometry(6.5, 7.5, 1.6, 8), L(0x7a2030), [0, 0.8, 0]);
  const LAY = [[17, 15, 6], [14.5, 14, 14], [12, 13, 22], [9.5, 12, 30], [7, 11, 38], [4.6, 10, 45]], rAt = (y) => { for (const [r, h, b] of LAY) if (y < b + h * 0.62) return r * (1 - (y - b) / h); return 1; };
  LAY.forEach(([r, h, b], i) => { add(new THREE.ConeGeometry(r, h, 11), i % 2 ? needle2 : needle, [0, b + h / 2, 0], [0, i * 0.3, 0]); });
  snowify(needle, 0.22); snowify(needle2, 0.22);
  // a star on top
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? 1.35 : 3.2; i ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new THREE.ExtrudeGeometry(st, { depth: 0.7, bevelEnabled: false }).translate(0, 0, -0.35); add(sg, new THREE.MeshBasicMaterial({ color: 0xffd25a }), [0, 58.5, 0]); add(sg, new THREE.MeshBasicMaterial({ color: 0xffd25a }), [0, 58.5, 0], [0, Math.PI / 2, 0]);
  bulbs.push({ p: [x, y0 + 58.5, z], c: 0xffd98a, ph: -2, s: 9 });
  // baubles
  const BC = [0xd8283a, 0x2a6cff, 0xe6b42e, 0xd8dce8, 0x9a3cff, 0x26b860], bm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.85, 1), new THREE.MeshLambertMaterial({ emissive: 0x222222 }), 70), M = new THREE.Matrix4(), C = new THREE.Color();
  for (let i = 0; i < 70; i++) { const y = 8 + ((i * 37) % 64) / 64 * 42, a = i * 2.39996, r = rAt(y) + 0.35; M.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); bm.setMatrixAt(i, M); bm.setColorAt(i, C.set(BC[i % BC.length])); }
  bm.castShadow = true; g.add(bm);
  // a garland of lights wound round it
  for (let i = 0; i < 150; i++) { const t = i / 150, y = 7 + t * 46, a = t * TAU * 6.5, r = rAt(y) + 0.5; bulbs.push({ p: [x + Math.cos(a) * r, y0 + y, z + Math.sin(a) * r], c: [0xff3048, 0x3aff7a, 0x4a8cff, 0xffc84a, 0xfff2d8][i % 5], ph: i * 0.137 % 1, s: 0.9 }); }
  // presents round the bottom
  for (const [px, pz, w, h, c, rc] of [[9, 3, 4, 3, 0xd8283a, 0xf2e6c8], [7, -7, 3.2, 2.4, 0x2a6cff, 0xffd25a], [-8, 6, 3.6, 3.6, 0x26b860, 0xd8283a], [-9, -4, 4.4, 2.6, 0xe8e6f0, 0xd8283a], [2, 10, 3, 2.2, 0x9a3cff, 0xf2e6c8], [-2, -10, 3.4, 3, 0xd8283a, 0x26b860], [11, -2, 2.6, 2, 0xffd25a, 0x2a6cff]]) {
    const ry = px * 0.3; add(new THREE.BoxGeometry(w, h, w), L(c), [px, h / 2, pz], [0, ry, 0]); const rb = L(rc); add(new THREE.BoxGeometry(w + 0.08, h + 0.06, 0.5), rb, [px, h / 2, pz], [0, ry, 0]); add(new THREE.BoxGeometry(0.5, h + 0.06, w + 0.08), rb, [px, h / 2, pz], [0, ry, 0]); }
  g.userData.solid = map.addSolid(x, z, 9.5);
  return g;
}

// ---------- everything together ----------
export function buildSeason(scene, map, { low }) {
  const time = { value: 0 }, glow = { value: 0 }, bulbs = [], group = new THREE.Group(); scene.add(group);
  map.group.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => snowify(m)); });

  // lights strung between the lamp posts round the plaza, sagging between them
  const lamps = map.lamps || [], strands = [], wire = [], CURB = 0.6, H = CURB + 12.4, LAMP = [0xff3048, 0x3aff7a, 0x4a8cff, 0xffc84a, 0xff6ad8, 0xfff2d8];
  lamps.forEach((l) => { const i0 = bulbs.length; bulbs.push({ p: [l.x, l.y + 14.2, l.z], c: 0xffe2b0, ph: -1, s: 4.2 }); l._glow = [i0, i0 + 1]; });
  for (let i = 0; i < lamps.length; i++) {
    const a = lamps[i], b = lamps[(i + 1) % lamps.length], d = Math.hypot(b.x - a.x, b.z - a.z); if (d > 80) continue;
    const n = Math.max(4, Math.round(d / 2.1)), sag = 2.2 + d * 0.05, at = (t) => [a.x + (b.x - a.x) * t, H - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t], from = bulbs.length;
    for (let k = 1; k < n; k++) bulbs.push({ p: at(k / n), c: LAMP[(k + i) % LAMP.length], ph: ((k * 0.173 + i * 0.31) % 1), s: 0.95 });
    const w0 = wire.length / 3; for (let k = 0; k < 12; k++) wire.push(...at(k / 12), ...at((k + 1) / 12));
    strands.push({ a, b, from, to: bulbs.length, w0, w1: wire.length / 3 });
  }
  const winterBits = new THREE.Group(); group.add(winterBits);
  const treeFrom = bulbs.length, tree = bigTree(map, 0, -140, bulbs), treeTo = bulbs.length; winterBits.add(tree);
  const lights = glows(bulbs, time, glow); group.add(lights);
  const wg = new THREE.BufferGeometry(), won = new Float32Array(wire.length / 3).fill(1); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); wg.setAttribute('on', new THREE.BufferAttribute(won, 1));
  const wires = new THREE.LineSegments(wg, new THREE.ShaderMaterial({ uniforms: THREE.UniformsLib.fog, fog: true, vertexShader: 'attribute float on; varying float vOn;\n#include <fog_pars_vertex>\nvoid main() { vOn = on; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}', fragmentShader: 'varying float vOn;\n#include <fog_pars_fragment>\nvoid main() { if (vOn < 0.5) discard; gl_FragColor = vec4(0.09, 0.1, 0.12, 1.0);\n#include <fog_fragment>\n}' }));
  wires.frustumCulled = false; winterBits.add(wires);
  // pools of lamplight on the ground at night
  const tex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const poolM = new THREE.MeshBasicMaterial({ map: tex, color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(22, 22).rotateX(-Math.PI / 2), poolM, Math.max(1, lamps.length)), PM = new THREE.Matrix4(); pools.count = lamps.length; pools.frustumCulled = false; group.add(pools);
  lamps.forEach((l, i) => pools.setMatrixAt(i, PM.makeTranslation(l.x, l.y + 0.12, l.z)));

  // snow and rain
  const many = low ? 0.5 : 1, snow = snowfall(Math.round(2600 * many), time), rain = rainfall(Math.round(2200 * many), time); group.add(snow, rain);

  let winter = true, cycle = true, weather = true, potato = false, first = true;
  const st = { night: 0, dusk: 0, cast: 0, snow: 0, rain: 0, winter: 1 }, up = lamps.map(() => true), sizes = lights.geometry.getAttribute('sz'), base = lights.userData.size, Z = new THREE.Matrix4().makeScale(0, 0, 0), dbs = new THREE.Vector2();

  // a lamp that has been knocked over loses its glow, its pool and the lights strung to it. With winter off only the lamps light up
  let dirty = true;
  function refresh() {
    const ar = sizes.array; ar.fill(0); lamps.forEach((l, i) => { if (up[i]) ar[l._glow[0]] = base[l._glow[0]]; pools.setMatrixAt(i, up[i] ? PM.makeTranslation(l.x, l.y + 0.12, l.z) : Z); });
    for (const s of strands) { const lit = winter && up[lamps.indexOf(s.a)] && up[lamps.indexOf(s.b)]; if (lit) for (let k = s.from; k < s.to; k++) ar[k] = base[k]; for (let k = s.w0; k < s.w1; k++) won[k] = lit ? 1 : 0; }
    if (winter) for (let k = treeFrom; k < treeTo; k++) ar[k] = base[k];
    sizes.needsUpdate = true; pools.instanceMatrix.needsUpdate = true; wg.getAttribute('on').needsUpdate = true; dirty = false;
  }
  function lampsCheck() { lamps.forEach((l, i) => { const on = l.st === 'up'; if (on !== up[i]) { up[i] = on; dirty = true; } }); if (dirty) refresh(); }

  return {
    state: st,
    set(s) { winter = !!s.winter; cycle = !!s.daynight; weather = !!s.weather; potato = !!s.potato; winterBits.visible = winter; tree.userData.solid.r = winter ? 9.5 : 0; dirty = true; },
    update(dt, camera, renderer) {
      time.value += dt; const now = Date.now() / 1000, d = cycle ? dayAt(now) : { night: 0, dusk: 0 }, w = weather ? weatherAt(now, winter) : 0, k = first ? 1 : 1 - Math.exp(-dt * 0.25);
      st.night = d.night; st.dusk = d.dusk; st.snow += ((w === 1 ? 1 : 0) - st.snow) * k; st.rain += ((w === 2 ? 1 : 0) - st.rain) * k; st.winter += ((winter ? 1 : 0) - st.winter) * (first ? 1 : 1 - Math.exp(-dt * 3)); first = false;
      st.cast = Math.max(st.snow * 0.65, st.rain);
      SN.uSnow.value = st.winter; SN.uWet.value = st.rain;
      glow.value = Math.max(st.night, st.dusk * 0.6, st.cast * 0.35);
      poolM.opacity = 0.55 * Math.max(st.night, st.dusk * 0.4); pools.visible = poolM.opacity > 0.01;
      lights.visible = winter || glow.value > 0.01;
      lampsCheck();
      const amt = potato ? 0.4 : 1; renderer.getDrawingBufferSize(dbs); const px = dbs.y * 0.5 / Math.tan(camera.fov * Math.PI / 360);
      for (const [o, a] of [[snow, st.snow], [rain, st.rain]]) { const u = o.material.uniforms; o.visible = a > 0.01; u.uAmt.value = a * amt; u.uPx.value = px; u.uC.value.copy(camera.position); u.uNight.value = st.night; }
    },
  };
}
