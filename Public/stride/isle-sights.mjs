// The big sights of Stormwake that boxes can't make: the wheel, the
// lighthouse, crystals, boats and flags. Also the weather around you.
import * as T from "/vendor/three/three.module.min.js";
import { climate, camp, clamp } from "./isle.mjs?v=139";
const { sin, cos, PI, hypot, min } = Math, V = T.Vector3;
const box = (w, h, d) => new T.BoxGeometry(w, h, d), tube = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n);

// Joins [shape, colour, x, y, z, rx, ry, rz] into one mesh.
function model(parts, options = {}) {
  const pos = [], nor = [], col = [], tint = new T.Color(), at = new T.Object3D();
  for (const [shape, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parts) {
    const g = shape.index ? shape.toNonIndexed() : shape.clone(); at.position.set(x, y, z); at.rotation.set(rx, ry, rz); at.updateMatrix(); g.applyMatrix4(at.matrix); tint.set(color);
    for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(tint.r, tint.g, tint.b);
  }
  const g = new T.BufferGeometry();
  for (const [k, list] of [["position", pos], ["normal", nor], ["color", col]]) g.setAttribute(k, new T.Float32BufferAttribute(list, 3));
  return new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, ...options }));
}
let glow;
function halo(color, size, opacity = .6) {
  if (!glow) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, "#fff"); f.addColorStop(.3, "#ffffff88"); f.addColorStop(1, "#fff0"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); glow = new T.CanvasTexture(c); }
  const s = new T.Sprite(new T.SpriteMaterial({ map: glow, color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s;
}
const gems = ["#8f6bff", "#45d9ff", "#ff6fd8"];
let shard;
function shardShape() {
  if (shard) return shard; const g = tube(.001, .3, .55, 6).toNonIndexed(), h = tube(.3, .2, 1.95, 6).toNonIndexed(); g.translate(0, 2.225, 0); h.translate(0, .975, 0); g.computeVertexNormals(); h.computeVertexNormals();
  const join = (k) => new T.Float32BufferAttribute([...h.attributes[k].array, ...g.attributes[k].array], 3); shard = new T.BufferGeometry(); shard.setAttribute("position", join("position")); shard.setAttribute("normal", join("normal")); return shard;
}
// Four shards leaning apart, welded into one shape.
let bunch;
function cluster() {
  if (bunch) return bunch; const pos = [], nor = [], at = new T.Object3D(), one = shardShape();
  for (const [x, z, s, lean, way] of [[0, 0, 1, .05, 0], [.32, .1, .62, .34, 1.4], [-.28, .2, .52, .4, -2.4], [.02, -.34, .44, .46, 3]]) { const g = one.clone(); at.position.set(x, 0, z); at.scale.setScalar(s); at.rotation.set(0, -way + PI / 2, 0); at.rotateX(lean); at.updateMatrix(); g.applyMatrix4(at.matrix); for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); }
  bunch = new T.BufferGeometry(); bunch.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); bunch.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); return bunch;
}
const crystalSkin = gems.map((c) => new T.MeshPhongMaterial({ color: c, emissive: c, emissiveIntensity: .32, shininess: 90, specular: 0xffffff, flatShading: true }));

export const landmarks = {
  wheel(e, spinning) {
    const g = new T.Group(), R = 14, n = 12, rim = [], bulbs = ["#ff5a4d", "#ffd25e", "#45d9ff", "#8f6bff"];
    for (const z of [-1.5, 1.5]) for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * PI * 2; rim.push([box(R * 2 * sin(PI / 24) + .12, .34, .3), "#f4f1e6", cos(a) * R, sin(a) * R, z, 0, 0, a + PI / 2], [box(.34, .34, .14), bulbs[i % 4], cos(a) * R, sin(a) * R, z + (z > 0 ? .2 : -.2)]); if (i % 2 === 0) { const b = i / 24 * PI * 2; rim.push([box(R, .16, .16), i % 4 ? "#45b7e8" : "#e2574c", cos(b) * R / 2, sin(b) * R / 2, z, 0, 0, b]); } }
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2; rim.push([box(.14, .14, 3.3), "#c9d2d8", cos(a) * R, sin(a) * R, 0]); } rim.push([tube(1.1, 1.1, 5.4, 16), "#ffd25e", 0, 0, 0, PI / 2]);
    const spin = model(rim); g.add(spin);
    const cars = new T.InstancedMesh(model([[box(.12, 1, .12), "#5d6b74", 0, -.5], [box(2, .14, 1.7), "#ffffff", 0, -2.2], [box(2, .6, .1), "#ffffff", 0, -1.9, .8], [box(2, .6, .1), "#ffffff", 0, -1.9, -.8], [box(.1, .6, 1.7), "#ffffff", .95, -1.9], [box(.1, .6, 1.7), "#ffffff", -.95, -1.9], [box(.09, 1.1, .09), "#f4f1e6", .9, -1.4, .7], [box(.09, 1.1, .09), "#f4f1e6", -.9, -1.4, .7], [box(.09, 1.1, .09), "#f4f1e6", .9, -1.4, -.7], [box(.09, 1.1, .09), "#f4f1e6", -.9, -1.4, -.7], [new T.ConeGeometry(1.6, .6, 4), "#ffffff", 0, -.7, 0, 0, PI / 4]]).geometry, new T.MeshLambertMaterial({ vertexColors: true }), n);
    cars.frustumCulled = false; const m = new T.Matrix4(), c = new T.Color(); for (let i = 0; i < n; i++) cars.setColorAt(i, c.set(bulbs[i % 4])); g.add(cars); g.position.set(e.x, e.y, e.z);
    spinning.push((t) => { const a = t * .12; spin.rotation.z = a; for (let i = 0; i < n; i++) { const b = i / n * PI * 2 + a; cars.setMatrixAt(i, m.makeRotationZ(sin(t * .8 + i) * .05).setPosition(cos(b) * R, sin(b) * R, 0)); } cars.instanceMatrix.needsUpdate = true; }); return g;
  },
  lighthouse(e, spinning) {
    const parts = []; for (let i = 0; i < 6; i++) parts.push([tube(3 - (i + 1) * .22, 3 - i * .22, 4, 20), i % 2 ? "#e2453c" : "#f8f4ea", 0, 2 + i * 4]);
    parts.push([tube(3, 2.5, .4, 20), "#39414d", 0, 24.2], [tube(1.5, 1.5, 2.2, 14), "#cfefff", 0, 25.5], [new T.ConeGeometry(2.1, 1.7, 14), "#e2453c", 0, 27.45], [tube(.07, .07, 1.4, 6), "#39414d", 0, 28.8]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; parts.push([box(.08, 1, .08), "#39414d", cos(a) * 2.85, 24.9, sin(a) * 2.85]); } parts.push([new T.TorusGeometry(2.85, .06, 5, 28), "#39414d", 0, 25.4, 0, PI / 2]);
    for (let i = 0; i < 4; i++) parts.push([box(.8, 1.2, .2), "#4aa6d6", 0, 5 + i * 5, -(2.72 - i * .27)]); parts.push([box(1.5, 2.4, .3), "#6d4a32", 0, 1.2, -2.95]);
    const g = new T.Group(); g.add(model(parts)); const lamp = halo("#fff0b0", 9, .8); lamp.position.y = 25.5; g.add(lamp);
    const ray = new T.CylinderGeometry(.5, 7, 60, 12, 1, true).translate(0, -30, 0).rotateX(PI / 2), light = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: "varying float a;void main(){a=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying float a;void main(){gl_FragColor=vec4(1.,.92,.62,.2*a*a);}" });
    const beams = new T.Group(); beams.position.y = 25.5; for (const y of [0, PI]) { const b = new T.Mesh(ray, light); b.rotation.y = y; beams.add(b); } g.add(beams);
    spinning.push((t) => { beams.rotation.y = t * .5; }); g.position.set(e.x, e.y, e.z); return g;
  },
  crystal(e, spinning) {
    const g = new T.Group(), m = new T.Mesh(cluster(), crystalSkin[Math.floor(e.tone * 3)]); m.scale.setScalar(e.size); m.position.y = -.25; g.add(m);
    const shine = halo(gems[Math.floor(e.tone * 3)], e.size * 3.4, .28); shine.position.y = e.size * 1.1; if (e.size > 2) g.add(shine); g.position.set(e.x, e.y, e.z); g.rotation.y = e.turn;
    if (e.size > 5) spinning.push((t) => { shine.material.opacity = .3 + sin(t * 1.4) * .1; }); return g;
  },
  gem(e, spinning) {
    const g = new T.Group(), m = new T.Mesh(new T.OctahedronGeometry(1.1), new T.MeshPhongMaterial({ color: e.color, emissive: e.color, emissiveIntensity: .5, shininess: 100, flatShading: true })); m.scale.y = 1.5; g.add(m, halo(e.color, 7, .5)); g.position.set(e.x, e.y, e.z);
    spinning.push((t) => { m.rotation.y = t * .8; g.position.y = e.y + sin(t * 1.3) * .25; }); return g;
  },
  pennant(e, spinning) {
    const g = new T.Group(), cloth = new T.Mesh(new T.PlaneGeometry(2.6, 1.3, 10, 1).translate(1.3, 0, 0), new T.MeshLambertMaterial({ color: e.color, side: T.DoubleSide })), p = cloth.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * (1 - p.getX(i) / 2.6 * .85)); const base = p.array.slice(); cloth.position.y = 4.6; g.add(model([[tube(.07, .09, 5.4, 6), "#5d4a3a", 0, 2.7], [new T.SphereGeometry(.16, 8, 6), "#ffd25e", 0, 5.5]]), cloth); g.position.set(e.x, e.y, e.z);
    spinning.push((t, near) => { if (hypot(near.x - e.x, near.z - e.z) > 160) return; for (let i = 0; i < p.count; i++) p.setZ(i, sin(base[i * 3] * 2.6 - t * 7) * .1 * base[i * 3]); p.needsUpdate = true; }); return g;
  },
  boat(e, spinning) {
    const hull = ["#e2574c", "#2f86d6", "#f0b53c", "#1fa58a", "#8a4fd0"][e.tone % 5], g = new T.Group();
    const bow = tube(1.35, .95, 1.3, 3); g.add(model([[box(2.4, 1.3, 5), hull, 0, .25, 0], [bow, hull, 0, .25, 3.1, 0, 0, 0], [box(2.6, .16, 5.2), "#f4ead3", 0, .95, 0], [box(1.7, 1.5, 1.9), "#f8f4ea", 0, 1.75, -.7], [box(1.74, .6, 1.4), "#33506b", 0, 1.95, -.6], [box(2, .14, 2.3), hull, 0, 2.55, -.7], [tube(.07, .07, 2.6, 6), "#6b4a33", 0, 3.7, -.7]]));
    g.position.set(e.x, e.y, e.z); g.rotation.y = e.turn; spinning.push((t) => { g.position.y = e.y + sin(t * .9 + e.x) * .12; g.rotation.z = sin(t * .7 + e.z) * .04; }); return g;
  },
  snowman(e) {
    const ball = (r) => new T.SphereGeometry(r, 14, 10), g = model([[ball(.62), "#f7fbff", 0, .5], [ball(.45), "#f7fbff", 0, 1.25], [ball(.31), "#f7fbff", 0, 1.82], [new T.ConeGeometry(.06, .32, 7), "#ff8a3d", 0, 1.82, .42, PI / 2], [ball(.045), "#1e2530", .11, 1.92, .27], [ball(.045), "#1e2530", -.11, 1.92, .27], [ball(.05), "#1e2530", 0, 1.38, .43], [ball(.05), "#1e2530", 0, 1.16, .44], [tube(.36, .36, .05), "#27303d", 0, 2.06], [tube(.22, .24, .36), "#27303d", 0, 2.25], [tube(.245, .25, .08), "#e2453c", 0, 2.12], [new T.TorusGeometry(.33, .07, 6, 14), "#e2453c", 0, 1.57, 0, PI / 2], [box(.8, .05, .05), "#6b4a33", .7, 1.4, 0, 0, 0, .5], [box(.8, .05, .05), "#6b4a33", -.7, 1.4, 0, 0, 0, -.5]]);
    g.position.set(e.x, e.y, e.z); g.rotation.y = e.turn; return g;
  },
};

// Lily pads, all in one draw.
export function lilies(world) {
  const list = world.extras.filter((e) => e.kind === "lily"); if (!list.length) return null;
  const pad = new T.CircleGeometry(1, 12, .25, PI * 2 - .5).rotateX(-PI / 2).toNonIndexed(), bud = new T.ConeGeometry(.24, .34, 6, 1, true).rotateX(PI).translate(.2, .2, .1).toNonIndexed(), pos = [], nor = [], col = [];
  for (const [g, c] of [[pad, [1, 1, 1]], [bud, [3.2, 1.15, 2.3]]]) for (let i = 0; i < g.attributes.position.count; i++) { pos.push(...[0, 1, 2].map((m) => g.attributes.position.array[i * 3 + m])); nor.push(0, 1, 0); col.push(...c); }
  const g = new T.BufferGeometry(); for (const [k, v] of [["position", pos], ["normal", nor], ["color", col]]) g.setAttribute(k, new T.Float32BufferAttribute(v, 3));
  const mesh = new T.InstancedMesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), list.length), at = new T.Object3D(), c = new T.Color();
  list.forEach((e, i) => { at.position.set(e.x, e.y + e.tone * .015, e.z); at.rotation.y = e.turn; at.scale.set(e.size, 1, e.size); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix); mesh.setColorAt(i, c.set(e.tone < .5 ? "#4d8f3c" : "#6aa845")); });
  mesh.receiveShadow = true; mesh.computeBoundingSphere(); return mesh;
}

// Snowflakes, drifting leaves, desert dust or fireflies, depending on where you are.
export function weather(root, clock) {
  const N = 1100, BOX = 34, seed = new Float32Array(N * 3), kind = new Float32Array(N); for (let i = 0; i < seed.length; i++) seed[i] = Math.random(); for (let i = 0; i < N; i++) kind[i] = Math.random();
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(seed, 3)); g.setAttribute("roll", new T.BufferAttribute(kind, 1));
  const uniforms = { time: clock, eye: { value: new V() }, air: { value: new T.Vector4() }, tall: { value: 600 } };
  const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms,
    vertexShader: `uniform float time;uniform vec3 eye;uniform vec4 air;uniform float tall;attribute float roll;varying vec4 tone;varying float leaf;
      void main(){float pickv=roll*max(1.,air.x+air.y+air.z+air.w);float mode=pickv<air.x?0.:pickv<air.x+air.y?1.:pickv<air.x+air.y+air.z?2.:pickv<air.x+air.y+air.z+air.w?3.:4.;
      float few=mode<.5?1.:mode<1.5?.35:mode<2.5?.16:.12;float on=step(position.x,1.)*step(fract(roll*91.7),few)*step(mode,3.5);
      vec3 go=mode<.5?vec3(.6,-1.7,.35):mode<1.5?vec3(3.2,-.15,1.1):mode<2.5?vec3(.7,-.95,.3):vec3(0.,.05,0.);
      vec3 p=position*${BOX}.+go*time*(.7+roll*.6);p.x+=sin(time*(.7+roll)+position.z*30.)*(mode>1.5?.9:.35);p.z+=cos(time*(.6+roll)+position.x*30.)*(mode>1.5?.9:.35);p.y+=mode>2.5?sin(time*.8+roll*40.)*.7:0.;
      p=mod(p-eye+${BOX / 2}.,${BOX}.)-${BOX / 2}.;float far=length(p);p+=eye;
      vec3 c=mode<.5?vec3(1.):mode<1.5?vec3(1.,.84,.58):mode<2.5?mix(vec3(.95,.36,.12),vec3(1.,.78,.2),fract(roll*37.)):vec3(.85,1.,.4);
      float a=mode<.5?.9:mode<1.5?.4:mode<2.5?1.:.35+.65*max(0.,sin(time*2.+roll*60.));leaf=mode>1.5&&mode<2.5?1.+sin(time*3.+roll*50.)*.7:0.;
      tone=vec4(c,a*on*smoothstep(${BOX / 2}.,${BOX / 2 - 5}.,far)*smoothstep(1.,3.5,far));vec4 q=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*q;
      gl_PointSize=on*tall*(mode<.5?.055+roll*.04:mode<1.5?.05:mode<2.5?.13:.09)/max(.5,-q.z);}`,
    fragmentShader: `varying vec4 tone;varying float leaf;void main(){vec2 p=gl_PointCoord-.5;if(leaf>.0){p.x*=1.1+leaf;}float d=length(p)*2.;float a=leaf>.0?smoothstep(1.,.86,d):smoothstep(1.,.1,d);if(a*tone.a<.02)discard;gl_FragColor=vec4(tone.rgb,a*tone.a);\n#include <colorspace_fragment>\n}`,
  }));
  m.frustumCulled = false; m.renderOrder = 2; root.add(m); const now = uniforms.air.value, want = new T.Vector4(); let asked = -1;
  return { update(p, dt) {
    if (clock.value - asked > .4) { asked = clock.value; const c = hypot(p.x - camp.x, p.z - camp.z) < 120 ? [0, 0, 0, 0] : climate(p.x, p.z); want.set(...c); uniforms.tall.value = innerHeight * min(2, devicePixelRatio); }
    now.lerp(want, clamp(dt * 1.5)); uniforms.eye.value.set(p.x, p.y + 1.5, p.z); m.visible = p.y < 90 && now.x + now.y + now.z + now.w > .02;
  } };
}
