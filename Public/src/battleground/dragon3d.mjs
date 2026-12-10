// Dragon Slayer's dragon in full 3D: a smooth head that opens its jaw, plus a long scaled body that
// follows wherever the head has been. Everything is sculpted here in code, there is no model to download.
import * as THREE from '/vendor/three/three.module.min.js';
import { mergeGeometries } from '/vendor/three/addons/utils/BufferGeometryUtils.js';

const c01 = (v) => v < 0 ? 0 : v > 1 ? 1 : v, TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const bump = (a, b, w) => Math.exp(-(((a - b) / w) ** 2));
// smooth curve through a table of [z, ...values]
function table(rows, z) {
  let i = 0; while (i < rows.length - 2 && z > rows[i + 1][0]) i++;
  const p0 = rows[Math.max(0, i - 1)], p1 = rows[i], p2 = rows[i + 1], p3 = rows[Math.min(rows.length - 1, i + 2)], t = c01((z - p1[0]) / (p2[0] - p1[0]));
  return p1.slice(1).map((_, k) => { const a = p0[k + 1], b = p1[k + 1], c = p2[k + 1], d = p3[k + 1]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); });
}
// what each piece is painted with: 0 skin, 1 dark line, 2 tooth, 3 inside the mouth, 4 pale horn
const tone = (g, v) => { g.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
function loft(rows, z0, z1, nu, nv, shape, mouth) {
  const pos = [], uv = [], tn = [], idx = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const v = j / nv, z = z0 + (z1 - z0) * v, th = i / nu * TAU, c = Math.cos(th), s = Math.sin(th), [hw, top, bot] = table(rows, z);
    let x = hw * Math.sign(c) * Math.abs(c) ** 0.82, y = s >= 0 ? top * Math.abs(s) ** 0.86 : bot * Math.abs(s) ** 0.6;
    const p = shape(x, y, z, s); pos.push(p[0], p[1], p[2]); uv.push(i / nu, v); tn.push(mouth(s, z) ? 3 : 0);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('tone', new THREE.Float32BufferAttribute(tn, 1)); g.setIndex(idx);
  g.computeVertexNormals();
  // the seam runs along the side: share its normals so it doesn't show
  const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
// a horn, hair or whisker: thick at the start, sharp at the end
function spike(pts, r, seg = 7, side = 6, pow = 1) {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, 1, side, false), p = g.attributes.position, q = V(0, 0, 0);
  for (let j = 0; j <= seg; j++) { c.getPointAt(j / seg, q); const k = r * (1 - j / seg) ** pow; for (let i = 0; i <= side; i++) { const n = j * (side + 1) + i; p.setXYZ(n, q.x + (p.getX(n) - q.x) * k, q.y + (p.getY(n) - q.y) * k, q.z + (p.getZ(n) - q.z) * k); } }
  return g;
}

const UP = [[-1.6, 0.8, 0.95, -0.5], [-0.9, 1.12, 1.16, -0.45], [-0.2, 1.2, 1.12, -0.2], [0.4, 1.02, 0.84, -0.1], [0.95, 0.78, 0.52, -0.12], [1.5, 0.66, 0.4, -0.14], [2, 0.68, 0.43, -0.1], [2.35, 0.52, 0.3, -0.05], [2.52, 0.04, 0.04, 0]];
const LOW = [[-0.8, 0.9, 0.02, -0.5], [-0.1, 1, 0.02, -0.55], [0.6, 0.82, 0, -0.5], [1.3, 0.62, 0, -0.42], [1.9, 0.54, 0, -0.4], [2.25, 0.36, 0, -0.26], [2.36, 0.03, 0, -0.02]];
const shapeUp = (x, y, z, s) => {
  const ax = Math.abs(x), on = s > 0 ? 1 : 0;
  y += on * (0.3 * bump(z, 0.42, 0.26) * bump(ax, 0.56, 0.3) - 0.2 * bump(z, 0.86, 0.2) * bump(ax, 0.6, 0.22) + 0.17 * bump(z, 2.02, 0.2) * bump(ax, 0.32, 0.17) + 0.1 * bump(ax, 0, 0.14) * c01((1.9 - z) / 0.5) * c01((z + 0.4) / 0.5) - 0.12 * bump(ax, 0.2, 0.1) * bump(z, 0.5, 0.35));
  x *= 1 + 0.12 * bump(z, -0.1, 0.4) * bump(y, 0.1, 0.4);
  return [x, y, z];
};
const edge = (rows, z, k = 0.94) => { const [hw] = table(rows, z); return hw * k; };

// painted lines: mirrored around the middle of the head. u: 0.25 = top, 0.5 = side
function skinMap() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 512); g.lineCap = 'round'; g.lineJoin = 'round';
  const X = (u, m) => (0.25 + m * u) * 1024, Y = (v) => (1 - v) * 512;
  const stroke = (w, pts) => { for (const m of [-1, 1]) { g.strokeStyle = '#000'; const n = pts.length; for (let i = 0; i < n - 1; i++) { const u = i / (n - 1); g.lineWidth = w * (0.35 + Math.sin(Math.PI * (u * 0.8 + 0.2))); g.beginPath(); g.moveTo(X(pts[i][0], m), Y(pts[i][1])); g.lineTo(X(pts[i + 1][0], m), Y(pts[i + 1][1])); g.stroke(); } } };
  const curve = (w, a, b, d, e) => { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14, s = 1 - t; p.push([0, 1].map((k) => s ** 3 * a[k] + 3 * s * s * t * b[k] + 3 * s * t * t * d[k] + t ** 3 * e[k])); } stroke(w, p); };
  // brows sweeping back, forehead flames, snout wrinkles, nostrils, cheek lines
  curve(9, [0.035, 0.6], [0.09, 0.58], [0.15, 0.5], [0.2, 0.38]); curve(6, [0.03, 0.55], [0.06, 0.46], [0.1, 0.42], [0.13, 0.28]);
  curve(6, [0.012, 0.52], [0.02, 0.42], [0.06, 0.36], [0.05, 0.2]); curve(5, [0.12, 0.44], [0.16, 0.38], [0.17, 0.3], [0.15, 0.2]);
  for (let i = 0; i < 4; i++) { const v = 0.68 + i * 0.05; curve(4, [0.02, v], [0.06, v + 0.03], [0.1, v + 0.01], [0.135, v - 0.025]); }
  curve(10, [0.06, 0.93], [0.1, 0.95], [0.13, 0.9], [0.11, 0.865]); curve(6, [0.2, 0.6], [0.22, 0.5], [0.24, 0.42], [0.2, 0.3]); curve(5, [0.17, 0.7], [0.2, 0.62], [0.22, 0.56], [0.235, 0.5]);
  for (let i = 0; i < 5; i++) curve(4, [0.15 + i * 0.016, 0.26 - i * 0.03], [0.17 + i * 0.012, 0.2], [0.19, 0.16], [0.17 + i * 0.015, 0.06]);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}`;
// glowing spirit skin: soft cartoon shading, marbled like the icon, bright at the rim, breaks apart as it fades
const skin = (body, map) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 0 }, hot: { value: 0 }, map: { value: map } },
  vertexShader: `${body ? '' : 'attribute float tone;'}varying float vT;varying vec2 vUv;varying vec3 vN,vP,vO;void main(){vT=${body ? '0.' : 'tone'};vUv=uv;vO=position;
  ${body ? '' : ''}vec4 p=vec4(position,1.);vec3 nn=normal;
  #ifdef USE_INSTANCING
  p=instanceMatrix*p;nn=mat3(instanceMatrix)*nn;vT=4.;
  #endif
  vN=normalMatrix*nn;p=modelViewMatrix*p;vP=p.xyz;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `varying float vT;varying vec2 vUv;varying vec3 vN,vP,vO;uniform float t,a,hot;uniform sampler2D map;${NOISE}
  void main(){vec3 N=normalize(vN),E=normalize(-vP);if(dot(N,E)<0.)N=-N;vec2 sc=gl_FragCoord.xy*.02;
  if(n(sc*3.)*.75+h(floor(gl_FragCoord.xy*.5))*.25>a*1.02)discard;
  float l=dot(N,normalize(vec3(-.35,.8,.5)))*.5+.5,rim=pow(1.-max(0.,dot(N,E)),2.4);
  vec3 deep=vec3(.3,.12,.8),mid=vec3(.52,.3,.97),lit=vec3(.77,.6,1.);
  float m=${body ? 'n(vUv*vec2(9.,60.)+vec2(0.,t*.6))' : 'n(vO.xz*1.9+vO.y+vec2(0.,t*.35))*.6+n(vO.xy*4.3-vec2(t*.5,0.))*.4'};
  vec3 c=mix(deep,mid,smoothstep(.22,.42,l+(m-.5)*.16));c=mix(c,lit,smoothstep(.62,.78,l+(m-.5)*.4));
  ${body ? `if(vT<3.5){vec2 q=vUv*vec2(14.,64.);q.x+=mod(floor(q.y),2.)*.5;vec2 f=fract(q)-.5;float d=length(f*vec2(1.,.95)+vec2(0.,-.08)),id=h(mod(floor(q),vec2(14.,997.)));
  c=mix(deep*.75,c,smoothstep(.56,.44,d));c=mix(c,lit,smoothstep(.36,.18,length(f-vec2(-.04,.12)))*(.35+.5*id));}` : `float ink=1.-texture2D(map,vUv).r;if(vT<.5)c=mix(c,vec3(.2,.05,.62),ink*.92);`}
  c=mix(c,vec3(.93,.82,1.),rim*.55);c+=vec3(.35,.2,.4)*hot*.45;
  if(vT>.5&&vT<1.5)c=vec3(.25,.08,.7)+rim*vec3(.5,.3,.9);
  if(vT>1.5&&vT<2.5)c=mix(vec3(.75,.62,1.),vec3(1.),smoothstep(.2,.55,l))*1.05;
  if(vT>2.5&&vT<3.5)c=vec3(.13,.03,.42)+vec3(.35,.12,.9)*n(vO.xz*4.+t)*.5;
  if(vT>3.5)c=mix(mid*.85,vec3(.92,.84,1.),smoothstep(.35,.8,l))+rim*.35;
  gl_FragColor=vec4(c,1.);
  }` });

const RINGS = 46, SIDE = 14;
export class Dragon {
  constructor(scene, low) {
    this.t = 0; this.keep = 0; this.low = low; this.q = V(0, 0, 0); this.hist = [];
    const root = this.root = new THREE.Group(); root.visible = false; scene.add(root);
    const head = this.head = new THREE.Group(); root.add(head);
    const map = skinMap(), mat = this.mat = skin(false, map), bodyMat = this.bodyMat = skin(true, map);

    // ---- upper head ----
    const up = [loft(UP, -1.6, 2.52, 40, 46, shapeUp, (s) => s < -0.25)];
    for (const m of [-1, 1]) {
      up.push(tone(spike([V(m * 0.42, 1.02, -0.3), V(m * 0.85, 1.65, -0.75), V(m * 1.5, 2.25, -1.5), V(m * 2.2, 2.95, -2)], 0.24, 12, 8, 0.8), 4));       // horns
      up.push(tone(spike([V(m * 0.75, 0.62, -0.3), V(m * 1.35, 1, -0.9), V(m * 2.1, 1.3, -1.6)], 0.17, 8, 7, 0.8), 4));
      // whiskers curl out from the snout, little curls over the brows
      up.push(tone(spike([V(m * 0.6, 0.1, 1.95), V(m * 1.1, -0.1, 2.25), V(m * 1.6, 0.05, 1.9), V(m * 2.15, 0.38, 1.6), V(m * 2.7, 0.2, 1.45), V(m * 3.2, 0.5, 1.1)], 0.085, 26, 6, 0.7), 1));
      up.push(tone(spike([V(m * 0.3, 0.9, 0.3), V(m * 0.42, 1.25, 0.4), V(m * 0.75, 1.42, 0.3), V(m * 0.95, 1.22, 0.25), V(m * 0.8, 1.1, 0.3)], 0.05, 18, 6, 0.7), 1));
      // ear fins
      for (let i = 0; i < 4; i++) up.push(tone(spike([V(m * 1, 0.35 - i * 0.28, -0.7), V(m * (1.55 - i * 0.06), 0.5 - i * 0.36, -1.15), V(m * (2.1 - i * 0.14), 0.62 - i * 0.5, -1.9 - i * 0.1)], 0.2 - i * 0.015, 7, 6, 0.9), i % 2 ? 0 : 4));
    }
    // mane: rows of flame-shaped hair flowing back
    let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) {
      const th = -0.35 + (i + 0.5 * (r % 2)) / 10 * (Math.PI + 0.7), z = -0.55 - r * 0.36, [hw, top] = table(UP, Math.max(-1.6, z)), x = Math.cos(th) * hw * 0.92, y = Math.max(-0.35, Math.sin(th) * top * 0.92), L = 0.9 + rnd() * 0.9 + r * 0.12;
      up.push(tone(spike([V(x, y, z), V(x * 1.5, y * 1.42 + 0.12, z - L * 0.4), V(x * 1.95, y * 1.75 + 0.1 + rnd() * 0.3, z - L * 0.9)], 0.2 + rnd() * 0.07, 6, 5, 0.85), rnd() < 0.3 ? 4 : 0));
    }
    const fangs = (rows, dir, y0, list, from, to, n) => {
      for (const m of [-1, 1]) for (let i = 0; i < n; i++) { const z = from + (to - from) * (i / (n - 1)), big = i === n - 3 ? 1.75 : 1 + 0.25 * Math.sin(i * 2.3), x = m * edge(rows, z, i > n - 3 ? 0.8 : 0.9), L = (0.2 + 0.05 * Math.sin(i * 5)) * big; list.push(tone(spike([V(x, y0, z), V(x * 1.02, y0 + dir * L * 0.55, z + 0.02), V(x * 0.97, y0 + dir * L, z - 0.02)], 0.085 * Math.min(1.35, big), 4, 6, 0.75), 2)); }
      // and a row across the front
      const zf = dir < 0 ? 2.36 : 2.2, wf = dir < 0 ? 0.42 : 0.28; for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6 * 2 - 1, L = 0.2 + 0.1 * Math.abs(q), z = zf - 0.12 * q * q; list.push(tone(spike([V(q * wf, y0, z), V(q * wf, y0 + dir * L * 0.55, z + 0.02), V(q * wf * 0.96, y0 + dir * L, z - 0.02)], 0.085, 4, 6, 0.75), 2)); }
    };
    fangs(UP, -1, -0.06, up, 0, 2.34, this.low ? 10 : 14);
    const upM = new THREE.Mesh(mergeGeometries(up), mat); head.add(upM);

    // ---- jaw: hinged at the cheeks ----
    const jaw = this.jaw = new THREE.Group(); jaw.position.set(0, -0.2, -0.55); head.add(jaw);
    const lo = [loft(LOW, -0.8, 2.36, 32, 30, (x, y, z) => [x, y, z], (s) => s >= 0)]; fangs(LOW, 1, 0, lo, 0.1, 2.2, this.low ? 9 : 12);
    lo.push(tone(spike([V(0, -0.3, 1.9), V(0, -0.85, 1.95), V(0, -1.5, 1.6)], 0.26, 9, 7, 0.8), 0));                                                        // beard
    for (const m of [-1, 1]) { lo.push(tone(spike([V(m * 0.3, -0.35, 1.5), V(m * 0.42, -0.75, 1.4), V(m * 0.5, -1.1, 1)], 0.17, 7, 6, 0.85), 0)); for (let i = 0; i < 4; i++) lo.push(tone(spike([V(m * 0.8, -0.3, 0.9 - i * 0.4), V(m * 1.15, -0.55, 0.6 - i * 0.45), V(m * 1.4, -0.7, 0 - i * 0.5)], 0.17, 6, 6, 0.85), i % 2 ? 4 : 0)); }
    const loG = mergeGeometries(lo); loG.translate(0, -0.02, 0.55); jaw.add(new THREE.Mesh(loG, mat));

    // ---- eyes: slanted and furious ----
    const es = new THREE.Shape(); es.moveTo(-0.26, -0.06); es.quadraticCurveTo(0, -0.17, 0.3, 0.17); es.quadraticCurveTo(0.02, 0.1, -0.26, -0.06);
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0xff9a1a, side: THREE.DoubleSide, toneMapped: false, fog: false }); this.flare = [];
    const fc = document.createElement('canvas'); fc.width = fc.height = 64; const fg = fc.getContext('2d'), gr = fg.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); fg.fillStyle = gr; fg.fillRect(0, 0, 64, 64); const ft = new THREE.CanvasTexture(fc);
    for (const m of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.ShapeGeometry(es, 8), this.eyeMat); e.scale.set(m * 1.15, 1.35, 1); e.position.set(m * 0.55, 0.55, 1.02); e.rotation.set(-0.62, m * 0.5, 0); head.add(e);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, color: 0xff8a1e, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(m * 0.58, 0.55, 1.1); head.add(s); this.flare.push(s);
    }
    // soft purple light around the whole head
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: ft, color: 0x7a3dff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.halo.position.z = -1.2; head.add(this.halo);

    // ---- body ----
    const bg = this.bodyG = new THREE.BufferGeometry(), N = RINGS * (SIDE + 1), uv = new Float32Array(N * 2), idx = [];
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)); bg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    for (let j = 0; j < RINGS; j++) for (let i = 0; i <= SIDE; i++) { uv[(j * (SIDE + 1) + i) * 2] = i / SIDE; uv[(j * (SIDE + 1) + i) * 2 + 1] = j / RINGS; if (j < RINGS - 1 && i < SIDE) { const a = j * (SIDE + 1) + i, b = a + SIDE + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); } }
    bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); bg.setIndex(idx);
    const body = this.body = new THREE.Mesh(bg, bodyMat); body.frustumCulled = false; root.add(body);
    this.SP = RINGS * 3; const sg = spike([V(0, 0, 0), V(0, 0.75, -0.5), V(0, 1.05, -1.7)], 0.34, 5, 5, 0.85);
    this.hair = new THREE.InstancedMesh(sg, bodyMat, this.SP); this.hair.frustumCulled = false; this.hair.instanceMatrix.setUsage(THREE.DynamicDrawUsage); root.add(this.hair);
    root.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    this.M = new THREE.Matrix4(); this.X = V(0, 0, 0); this.Y = V(0, 0, 0); this.Z = V(0, 0, 0); this.P = Array.from({ length: RINGS }, () => V(0, 0, 0)); this.S = V(1, 1, 1); this.up = V(0, 1, 0);
  }

  // tail = points the body starts out along, from the neck back
  start(tail) { this.hist = tail.map((p) => p.clone()); this.root.visible = true; }
  // call every frame it should be on screen. dir = where it looks, jaw 0..1, eye 0..1, a = how solid
  set(pos, dir, scale, jaw = 0, eye = 1, a = 1, hot = 0) {
    this.keep = 0.1; this.root.visible = true; const H = this.head; H.position.copy(pos); this.q.copy(pos).add(dir); H.up.set(0, Math.abs(dir.y) > 0.96 ? 0.2 : 1, 0); if (Math.abs(dir.y) > 0.96) H.up.set(-dir.x, 0.1, -dir.z - 0.01); H.lookAt(this.q); H.scale.setScalar(scale); this.sc = scale;
    this.jaw.rotation.x = 0.07 + jaw * 0.92; this.mat.uniforms.a.value = this.bodyMat.uniforms.a.value = a; this.mat.uniforms.hot.value = this.bodyMat.uniforms.hot.value = hot;
    const e = eye * a; this.eyeMat.color.setRGB(1, 0.3 + 0.2 * eye, 0.02).multiplyScalar(0.4 + 0.6 * eye); for (const s of this.flare) { s.scale.setScalar(0.5 + 0.7 * e); s.material.opacity = e * 0.6; }
    this.halo.scale.setScalar(6.5); this.halo.material.opacity = 0.35 * a;
    const h = this.hist; if (!h.length || h[0].distanceTo(pos) > 0.35) { h.unshift(pos.clone()); if (h.length > 260) h.pop(); } else h[0].copy(pos);
  }
  hide() { this.root.visible = false; this.hist.length = 0; }

  update(dt) {
    if (!this.root.visible) return;
    this.t += dt; this.keep -= dt; if (this.keep < 0) { this.hide(); return; }
    this.mat.uniforms.t.value = this.bodyMat.uniforms.t.value = this.t;
    // lay the body along the path the head took
    const h = this.hist, s = this.sc, P = this.P, gap = s * 0.42; let i = 0, left = s * 0.9; const at = this.q.copy(h[0]);
    for (let j = 0; j < RINGS; j++) {
      while (i < h.length - 1) { const d = at.distanceTo(h[i + 1]); if (d >= left) { at.lerp(h[i + 1], left / d); left = 0; break; } left -= d; at.copy(h[++i]); }
      if (left > 0) { const a = h[h.length - 2] || h[0], b = h[h.length - 1]; at.addScaledVector(this.X.copy(b).sub(a).normalize(), left); }
      P[j].copy(at); left = gap;
    }
    const pos = this.bodyG.attributes.position, nor = this.bodyG.attributes.normal, { X, Y, Z, M, S } = this; let k = 0;
    for (let j = 0; j < RINGS; j++) {
      const u = j / (RINGS - 1), r = s * (0.72 + 0.36 * Math.sin(Math.PI * Math.min(1, u * 1.7))) * (u > 0.5 ? (1 - (u - 0.5) * 2) ** 0.7 : 1) + 0.001;
      Z.copy(P[Math.max(0, j - 1)]).sub(P[Math.min(RINGS - 1, j + 1)]).normalize(); X.crossVectors(Math.abs(Z.y) > 0.97 ? (j ? Y : this.up) : this.up, Z).normalize(); if (X.lengthSq() < 0.5) X.set(1, 0, 0); Y.crossVectors(Z, X);
      const w = Math.sin(this.t * 5 - j * 0.5) * 0.1 * s;
      for (let q = 0; q <= SIDE; q++) { const th = q / SIDE * TAU, c = Math.cos(th), n = Math.sin(th), nx = X.x * c + Y.x * n, ny = X.y * c + Y.y * n, nz = X.z * c + Y.z * n, o = j * (SIDE + 1) + q; pos.setXYZ(o, P[j].x + X.x * w + nx * r, P[j].y + ny * r, P[j].z + X.z * w + nz * r); nor.setXYZ(o, nx, ny, nz); }
      for (const tilt of [0, 0.75, -0.75]) {          // three rows of back spikes
        const c = Math.cos(tilt), n = Math.sin(tilt), L = r * (tilt ? 0.8 : 1.15) * (0.8 + 0.3 * Math.sin(j * 2.7 + tilt * 4)); S.copy(Y).multiplyScalar(c).addScaledVector(X, n); this.up2 = this.up2 || V(0, 0, 0); this.up2.crossVectors(S, Z);
        M.makeBasis(this.up2, S, Z).scale(this.S2 = (this.S2 || V(0, 0, 0)).set(L, L, L)); M.setPosition(P[j].x + X.x * w + S.x * r * 0.85, P[j].y + S.y * r * 0.85, P[j].z + X.z * w + S.z * r * 0.85); this.hair.setMatrixAt(k++, M);
      }
    }
    pos.needsUpdate = nor.needsUpdate = this.hair.instanceMatrix.needsUpdate = true;
  }
}
