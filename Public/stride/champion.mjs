// The Champion's Axe: a two sided trophy shield with wings, a laurel and a
// telescopic handle, built in code. Its colours shift with the viewing angle.
import * as T from "/vendor/three/three.module.min.js";
const { PI, sin, cos, abs, max, min, random } = Math, V = T.Vector3;
import { axeStyles, styleOf } from "./axe-styles.mjs?v=1";

const unit = .0016, jointY = .33;

// One bin of flat triangles. `aura` is colour shift and how much is plain
// steel. `bary` marks the sharp edges, which the shader draws as bright lines.
export function bin() {
  const position = [], normal = [], aura = [], tris = [];
  const a = new V(), b = new V(), c = new V();
  function tri(p, q, r, shift, steel, normals, flat) {
    a.subVectors(q, p); b.subVectors(r, p); c.crossVectors(a, b);
    if (c.lengthSq() < 1e-9) return;
    c.normalize(); if (flat) c.copy(flat); tris.push({ n: c.clone(), smooth: !!normals });
    [p, q, r].forEach((v, i) => { position.push(v.x, v.y, v.z); const n = normals?.[i] ?? c; normal.push(n.x, n.y, n.z); aura.push(shift, steel); });
  }
  return {
    // A flat convex face, turned to look away from `from`.
    face(points, from, shift = 0, steel = 0) {
      const p = points.map((v) => new V(...v)), mid = p.reduce((s, v) => s.add(v), new V()).divideScalar(p.length), n = new V();
      for (let i = 1; i < p.length - 1; i++) n.add(a.subVectors(p[i], p[0]).clone().cross(b.subVectors(p[i + 1], p[0])));
      if (n.dot(mid.sub(new V(...from))) < 0) p.reverse();
      n.normalize(); if (n.dot(c.crossVectors(a.subVectors(p[1], p[0]), b.subVectors(p[2], p[0]))) < 0) n.negate();
      for (let i = 1; i < p.length - 1; i++) tri(p[0], p[i], p[i + 1], shift, steel, null, n);
    },
    shape(geometry, shift = 0, steel = 0, smooth = false) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, n = g.attributes.normal, at = (s, i) => new V().fromBufferAttribute(s, i);
      for (let i = 0; i < p.count; i += 3) tri(at(p, i), at(p, i + 1), at(p, i + 2), shift, steel, smooth && [at(n, i), at(n, i + 1), at(n, i + 2)]);
    },
    // Scales everything added so far about the point where the handle starts.
    grow(k) { for (let i = 0; i < position.length; i++) position[i] *= k; },
    build() {
      // An edge is sharp unless a second triangle continues in the same plane.
      const id = (i) => [0, 1, 2].map((k) => Math.round(position[i * 3 + k] * 20)).join(), edges = new Map();
      tris.forEach((t, f) => { for (let e = 0; e < 3; e++) { const key = [id(f * 3 + e), id(f * 3 + (e + 1) % 3)].sort().join("|"); (edges.get(key) ?? edges.set(key, []).get(key)).push([f, e]); } });
      const bary = new Float32Array(tris.length * 9), soft = tris.map(() => [0, 0, 0]);
      for (const list of edges.values()) for (const [f, e] of list) if (tris[f].smooth || list.some(([g]) => g !== f && tris[g].n.dot(tris[f].n) > .995)) soft[f][(e + 2) % 3] = 1;
      tris.forEach((t, f) => { for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) bary[f * 9 + i * 3 + k] = k === i || soft[f][k] ? 1 : 0; });
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(position, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3));
      g.setAttribute("aura", new T.Float32BufferAttribute(aura, 2)); g.setAttribute("bary", new T.BufferAttribute(bary, 3));
      return g;
    },
  };
}

// The shield, seen from the front. The handle meets it at 0, 0.
const heart = [0, 118], outline = [[0, 216], [78, 183], [62, 72], [0, 26], [-62, 72], [-78, 183]];
const ringAt = (k, z) => outline.map(([x, y]) => [x * k, heart[1] + (y - heart[1]) * k, z]);
function shield(b) {
  const steps = [[1, 9], [.955, 19], [.905, 19], [.865, 12]], mid = [0, heart[1], 0];
  for (const s of [-1, 1]) {
    for (let i = 0; i < steps.length - 1; i++) {
      const p = ringAt(steps[i][0], steps[i][1] * s), q = ringAt(steps[i + 1][0], steps[i + 1][1] * s);
      // The inner lip faces the middle, the rest faces out.
      for (let j = 0; j < 6; j++) { const k = (j + 1) % 6; b.face([p[j], p[k], q[k], q[j]], i === 2 ? [(p[j][0] + p[k][0]) * .9, heart[1] + ((p[j][1] + p[k][1]) / 2 - heart[1]) * 1.8, 0] : mid, i === 1 ? .1 : 0, .12); }
    }
    b.face(ringAt(.865, 12 * s), mid, .45, .06);
  }
  const front = ringAt(1, 9), back = ringAt(1, -9);
  for (let j = 0; j < 6; j++) b.face([front[j], front[(j + 1) % 6], back[(j + 1) % 6], back[j]], mid);
}
// The four letters, traced from the front of the shield.
const glyphs = [
  [[-57, 185], [-8, 192], [-8, 176], [-41, 170], [-39, 160], [-9, 160], [-9, 144], [-36, 144], [-35, 133], [-51, 137]],
  [[-2, 192], [14, 183], [29, 153], [33, 171], [50, 160], [39, 114], [25, 118], [12, 140], [12, 121], [-3, 125]],
  [[-49, 130], [-11, 119], [-13, 103], [-32, 108], [-31, 92], [-13, 79], [-11, 59], [-29, 70], [-47, 90]],
  [[-4, 118], [39, 106], [36, 90], [14, 96], [34, 83], [31, 74], [-4, 56], [-5, 73], [10, 82], [-5, 91]],
];
function letters(b) {
  for (const points of glyphs) {
    const g = new T.ExtrudeGeometry(new T.Shape(points.map((p) => new T.Vector2(...p))), { depth: 3.4, bevelEnabled: true, bevelSize: 1.8, bevelOffset: -1.8, bevelThickness: 2.8, bevelSegments: 1, curveSegments: 1 }).translate(0, 0, 13);
    b.shape(g, -.2); b.shape(g.clone().rotateY(PI), -.2);
  }
}
// A wing blade: inner and outer base, outer corner, tip. A ridge runs up the
// middle, so each blade catches three colours.
function blade(b, side, [a, o, c, t], high, z = 0, shift = 0) {
  const mid = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], m = mid(a, o, .52), r = mid(c, mid(a, t, .62), .34), thin = high * .22;
  const at = ([x, y], h) => [x * side, y, h], core = at([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], z);
  for (const s of [-1, 1]) {
    const e = z + thin * s, h = z + high * s;
    b.face([at(a, e), at(t, e), at(r, h), at(m, h)], core, shift); b.face([at(t, e), at(c, e), at(r, h)], core, shift); b.face([at(c, e), at(o, e), at(m, h), at(r, h)], core, shift); b.face([at(a, e), at(m, h), at(o, e)], core, shift);
  }
  const loop = [a, t, c, o]; loop.forEach((p, i) => { const q = loop[(i + 1) % 4]; b.face([at(p, z + thin), at(q, z + thin), at(q, z - thin), at(p, z - thin)], core, shift); });
}
const wing = [
  [[[40, 215], [83, 174], [127, 203], [131, 274]], 17, 0, 0],
  [[[70, 190], [72, 146], [112, 158], [133, 206]], 8, -3, -.1],
  [[[68, 152], [69, 112], [101, 120], [119, 160]], 7, 3, -.1],
  [[[72, 170], [71, 148], [97, 144], [109, 168]], 15, 0, .08], [[[70, 140], [67, 119], [91, 112], [102, 136]], 14, 0, 0],
  [[[67, 111], [63, 90], [85, 80], [96, 104]], 12, 0, .1], [[[63, 84], [56, 66], [75, 52], [87, 75]], 11, 0, 0],
];
function crown(b) {
  const s = new T.Shape([[-24, 206], [24, 206], [31, 235], [0, 260], [-31, 235]].map((p) => new T.Vector2(...p))); s.holes.push(new T.Path([[-9, 220], [-12, 232], [0, 242], [12, 232], [9, 220]].map((p) => new T.Vector2(...p))));
  b.shape(new T.ExtrudeGeometry(s, { depth: 10, bevelEnabled: true, bevelSize: 2.5, bevelOffset: -2.5, bevelThickness: 4, bevelSegments: 1 }).translate(0, 0, -5));
  for (const k of [-1, 1]) { const p = [[17, 208], [18, 230], [54, 218], [50, 194]].map(([x, y]) => [x * k, y]), at = (h) => p.map(([x, y]) => [x, y, h]), f = at(9), r = at(-9), mid = [k * 34, 210, 0]; b.face(f, mid); b.face(r, mid); f.forEach((_, i) => b.face([f[i], f[(i + 1) % 4], r[(i + 1) % 4], r[i]], mid)); }
}
function laurel(b) {
  for (const side of [-1, 1]) {
    const path = new T.CatmullRomCurve3([[6, -2], [36, 1], [60, 16], [77, 48], [82, 92]].map(([x, y]) => new V(x * side, y, 0)));
    b.shape(new T.TubeGeometry(path, 18, 1.6, 5), 0, .4, true);
    for (let i = 0; i < 8; i++) {
      const p = path.getPointAt(.05 + i * .115), t = path.getTangentAt(.05 + i * .115), size = 1.05 - .3 * abs(i / 7 - .4);
      for (const s of [-1, 1]) {
        const d = t.clone().applyAxisAngle(new V(0, 0, 1), s * .5), w = new V(-d.y, d.x, 0), tip = p.clone().addScaledVector(d, 29 * size), wide = p.clone().addScaledVector(d, 8 * size), z = s * 2;
        const l = [p.clone(), wide.clone().addScaledVector(w, 6.6 * size), tip, wide.clone().addScaledVector(w, -6.6 * size)].map((v) => [v.x, v.y, z]);
        for (const h of [-1, 1]) { const top = [wide.x, wide.y, z + h * 5.5 * size]; l.forEach((v, j) => b.face([v, l[(j + 1) % 4], top], [wide.x, wide.y, z], .04 * (i % 3), .1)); }
      }
    }
  }
}
function stick(b) {
  const turned = (points, n = 20) => new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)).reverse(), n);
  const rod = (p, q, r0, r1, n = 10) => { const a = new V(...p), d = new V(...q).sub(a), g = new T.CylinderGeometry(r1, r0, d.length(), n); return g.applyMatrix4(new T.Matrix4().compose(a.clone().addScaledVector(d, .5), new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), d.normalize()), new V(1, 1, 1))); };
  for (const s of [-1, 1]) b.shape(rod([0, -10, 0], [s * 61, 78, 0], 10, 6.5), 0, .8, true);
  // Neck, thin middle and the wider grip, each with its collar.
  b.shape(turned([[0, 8], [9, 6], [13, -6], [13, -54], [15.5, -57], [16, -61], [15.5, -65], [11, -68], [10.5, -410], [13.5, -412], [15, -416], [15, -424], [13.2, -427], [13.2, -605], [14.5, -613], [19, -625], [19, -635], [15, -638], [0, -638]]), 0, 1, true);
  b.shape(turned([[6.5, -636], [6.5, -654]], 10), -.3, .5, true);
  b.shape(turned([[0, -648], [10, -650], [15, -658], [16, -676], [12, -686], [0, -688]], 12), .1, .9, true);
  for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + PI / 6; b.shape(rod([cos(a) * 5, -668, sin(a) * 5], [cos(a) * 36, -730, sin(a) * 36], 13, 7, 6), .06, .75); }
}

export const noiseCode = /* glsl */`
float hash(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15;}
`;
const tools = "uniform vec3 ramp[6],metal[3],edge[2]; uniform float time;\n" + noiseCode;
const look = /* glsl */`
  vec3 face=normalize(normal),eye=normalize(vViewPosition),bounce=reflect(-eye,face);
  float facing=abs(dot(face,eye));
  float k=clamp(facing+.2*bounce.x+.1*bounce.y+vAura.x+.05*sin(vSpot.y*21.+vSpot.x*13.),0.,1.);
  vec3 sheen=mix(ramp[0],ramp[1],smoothstep(.02,.22,k));
  sheen=mix(sheen,ramp[2],smoothstep(.22,.42,k));
  sheen=mix(sheen,ramp[3],smoothstep(.44,.56,k));
  sheen=mix(sheen,ramp[4],smoothstep(.6,.78,k));
  sheen=mix(sheen,ramp[5],smoothstep(.8,.97,k));
  float side=.5+.5*bounce.x;
  vec3 steel=mix(metal[0],metal[1],smoothstep(.2,.66,side));
  steel=mix(steel,metal[2],smoothstep(.7,.84,side)*.8+smoothstep(.5,.15,facing)*.75*(1.-smoothstep(.7,.84,side)));
  // Soft bands like light sliding over brushed metal.
  float band=bounce.y*.8+bounce.x*.5+.22*sin(vSpot.x*15.-vSpot.y*11.);
  sheen*=.84+.22*smoothstep(-.8,.6,band);
  sheen=mix(sheen,steel,vAura.y);
  float letter=step(vAura.x,-.15)*step(vAura.y,.1),plate=step(.4,vAura.x);
  STYLE
  // Edges keep a steady width on screen and fade out when they get crowded.
  vec3 gap=fwidth(vBary),line=smoothstep(vec3(0.),gap*1.5,vBary);
  float rim=(1.-min(line.x,min(line.y,line.z)))*(1.-smoothstep(.1,.45,max(gap.x,max(gap.y,gap.z))));
  sheen=mix(sheen,mix(edge[0],edge[1],NEON),rim*GLOW);
  sheen+=.2*pow(max(0.,dot(bounce,vec3(.36,.6,.71))),9.)*(1.-.5*rim);
  sheen=pow(min(sheen,vec3(LIMIT)),vec3(2.2));
  diffuseColor.rgb=sheen*.33;
  totalEmissiveRadiance+=sheen*.56;
`;
let body;
export const clock = { value: 0 };
const skins = new Map(), screen = { value: 1 }, size = new T.Vector2();
const colour = (c) => new V(...c);
function skinOf(id) {
  if (skins.has(id)) return skins.get(id);
  const s = styleOf(id), skin = new T.MeshStandardMaterial({ roughness: .5, metalness: 0, emissive: 0x000000, side: T.DoubleSide });
  const code = look.replace("STYLE", s.fx).replace("NEON", s.neon ? ".5+.5*sin(time*2.+vSpot.y*9.+vSpot.x*6.)" : "smoothstep(-.3,.5,bounce.y+bounce.x)").replace("GLOW", s.neon ? "1." : ".8").replace("LIMIT", s.fx ? "1.3" : "1.05");
  skin.onBeforeCompile = (p) => {
    Object.assign(p.uniforms, { ramp: { value: s.ramp.map(colour) }, metal: { value: s.steel.map(colour) }, edge: { value: s.line.map(colour) }, time: clock });
    p.vertexShader = "attribute vec2 aura; attribute vec3 bary; varying vec2 vAura; varying vec3 vBary; varying vec3 vSpot;\n" + p.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAura=aura; vBary=bary; vSpot=position;");
    p.fragmentShader = "varying vec2 vAura; varying vec3 vBary; varying vec3 vSpot;\n" + tools + p.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + code);
  };
  skin.customProgramCacheKey = () => "axe-6-" + s.name;
  skins.set(id, skin); return skin;
}
// A soft halo and sparks that rise around the head, all in one draw.
const clouds = new Map();
// `lamps` are the points that glow: x, y, z and how wide. With `pulse` they
// breathe in time with the buds of the thorn pickaxe.
export function cloud(id, s, [x, y, z] = [.013, jointY + .23, .07], lamps = [[x, y, z, .98]], pulse = 0) {
  if (!s.sparks) return null;
  if (!clouds.has(id)) {
    const n = 34 + lamps.length, at = new Float32Array(n * 3), seed = new Float32Array(n * 4), tint = new Float32Array(n * 3), c = new T.Color();
    for (let i = 0; i < n; i++) {
      const lamp = lamps[i];
      at.set(lamp ? lamp.slice(0, 3) : [x, y, z], i * 3); seed.set(lamp ? [0, 0, 0, -lamp[3]] : [i * 2.399, .06 + .2 * ((i * .618) % 1), (i * .377) % 1, .6 + (i % 5) * .22], i * 4);
      c.set(lamp ? s.halo[0] : s.sparks[i % s.sparks.length]); tint.set([c.r, c.g, c.b], i * 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(at, 3)); g.setAttribute("seed", new T.BufferAttribute(seed, 4)); g.setAttribute("tint", new T.BufferAttribute(tint, 3));
    clouds.set(id, [g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { time: clock, screen, halo: { value: s.halo[1] }, pulse: { value: pulse }, power: { value: 1 } },
      vertexShader: `attribute vec4 seed;attribute vec3 tint;uniform float time,screen,pulse;varying vec3 vTint;varying float vLife;void main(){float big=step(seed.w,0.),t=fract(seed.z+time*(.2+.12*seed.w)),a=seed.x+time*.5;vec3 p=position+vec3(cos(a)*seed.y,(t-.5)*.62,sin(a)*seed.y)*(1.-big);vTint=tint;vLife=mix(sin(t*3.1416)*(.65+.35*sin(time*9.+seed.x*5.)),-(1.-pulse*(.5-.5*sin(time*2.4))),big);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);gl_PointSize=mix(.021*seed.w,-seed.w,big)*projectionMatrix[1][1]*screen*.5/gl_Position.w;}`,
      fragmentShader: `uniform float halo,power;varying vec3 vTint;varying float vLife;void main(){vec2 p=gl_PointCoord*2.-1.;float d=length(p),o=max(0.,1.-d);if(vLife<0.)gl_FragColor=vec4(vTint,o*o*halo*-vLife*power);else{float s=o*o+.6*max(0.,1.-d)*smoothstep(.16,0.,min(abs(p.x),abs(p.y)));gl_FragColor=vec4(mix(vTint,vec3(1.),smoothstep(.45,0.,d)*.8),s*vLife*power);}}` })]);
  }
  const p = new T.Points(...clouds.get(id)); p.frustumCulled = false; p.renderOrder = 5; p.raycast = () => {}; return p;
}
export function championAxe(id = "champion-axe") {
  if (!body) {
    const b = bin(); shield(b); letters(b); crown(b); laurel(b);
    for (const side of [-1, 1]) for (const [points, high, z, shift] of wing) blade(b, side, points, high, z, shift);
    b.grow(1.3); stick(b);
    // Turned on its handle so the shield, not its edge, faces whoever is looking.
    body = b.build().scale(unit, unit, unit).rotateY(1.35).translate(.013, jointY, .07); body.computeBoundingSphere();
  }
  const g = new T.Group(), mesh = new T.Mesh(body, skinOf(id)), sparks = cloud(id, styleOf(id));
  // What swings and hits use: colours, recordings, and where the trail runs.
  return dressed(g, mesh, sparks, { style: id in axeStyles ? id : "champion-axe", hit: styleOf(id).hit, sound: "champion", trail: [.36, .68] });
}
export function dressed(g, mesh, sparks, look) {
  g.name = "adminAxe"; g.userData = look; mesh.castShadow = true; mesh.frustumCulled = false; g.add(mesh);
  mesh.onBeforeRender = (renderer) => { clock.value = performance.now() / 1000 % 3600; screen.value = renderer.getDrawingBufferSize(size).y; };
  if (sparks) g.add(sparks);
  return g;
}

// What its hits look like: a star of light, a thin ring, haze and flying chips.
export const flareTime = .46;
export function championHit(scene) {
  const group = new T.Group(); group.name = "championHit"; group.visible = false; scene.add(group);
  const soft = (code) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { color: { value: new T.Color() }, power: { value: 0 } },
    vertexShader: "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 p;uniform vec3 color;uniform float power;void main(){" + code + "}" });
  const flat = new T.PlaneGeometry(1, 1), beam = new T.PlaneGeometry(1, 1).translate(.5, 0, 0);
  // Beams narrow toward both the hit and their far end.
  const rayCode = "float a=(p.x+1.)*.5,w=mix(.25,1.,smoothstep(0.,.5,a))*(1.-a*.35),e=1.-smoothstep(w*.55,w,abs(p.y)),c=1.-smoothstep(0.,w*.6,abs(p.y));gl_FragColor=vec4(mix(color,vec3(1.),c*.75),e*power*(1.-smoothstep(.72,1.,a)));";
  const rays = [[.1, 1.05, 0x8feaff], [1.5, .95, 0x5fe9ff], [1.12, 1.15, 0xbff6ff], [2.6, .8, 0x36d8ff], [2.1, .9, 0xe6b8ff], [3.55, .5, 0x9ff2ff], [4.05, .85, 0x3fe0ff], [4.4, .6, 0xc2f7ff], [4.75, 1.05, 0xa9e6ff], [5.8, 1.1, 0xd5c4ff], [6.1, .6, 0xe3a6ff], [3.1, .55, 0x2aa9ff]].map(([a, l, color]) => { const m = new T.Mesh(beam, soft(rayCode)); m.material.uniforms.color.value.set(color); m.rotation.z = a; m.userData = { l }; group.add(m); return m; });
  const round = (code, color) => { const m = new T.Mesh(flat, soft(code)); m.material.uniforms.color.value.set(color); group.add(m); return m; };
  const glow = round("float d=length(p);gl_FragColor=vec4(mix(color,vec3(1.),smoothstep(.45,0.,d)),pow(max(0.,1.-d),2.2)*power);", 0xb58cff), ring = round("float d=length(p);gl_FragColor=vec4(color,(1.-smoothstep(0.,.035,abs(d-.93)))*power+.12*smoothstep(.3,.93,d)*step(d,.93)*power);", 0x55c8ff), haze = round("float d=length(p);gl_FragColor=vec4(color,(1.-smoothstep(.55,1.,d))*power);", 0x9fc4ff);
  const chips = Array.from({ length: 14 }, (_, i) => { const m = new T.Mesh(beam, soft("gl_FragColor=vec4(vec3(1.),(1.-smoothstep(.3,1.,abs(p.y)))*(1.-smoothstep(.6,1.,abs(p.x)))*power);")); group.add(m); m.userData = { i }; return m; });
  for (const m of group.children) { m.renderOrder = 6; m.frustumCulled = false; m.raycast = () => {}; }
  const own = group.children.map((m) => m.material.uniforms.color.value.clone()), ink = (c) => paint.set(c), paint = new T.Color();
  let age = flareTime, turn = 0, warm = true;
  return {
    group,
    get live() { return age < flareTime; },
    play(point, hit) {
      for (const [i, m] of group.children.entries()) m.material.uniforms.color.value.copy(hit ? ink(hit[i % hit.length]) : own[i]);
      age = 0; turn = random() * PI * 2; group.position.copy(point); for (const m of chips) Object.assign(m.userData, { a: random() * PI * 2, v: .9 + random() * 1.5, far: .1 + random() * .16, s: .7 + random() * .6 }); },
    update(dt, camera) {
      // One invisible frame up front, so the first hit has nothing to compile.
      if (warm) { warm = false; if (age >= flareTime) { group.visible = true; return; } }
      group.visible = age < flareTime; if (!group.visible) return;
      const t = age; age += dt; group.quaternion.copy(camera.quaternion);
      const set = (m, p) => { m.material.uniforms.power.value = max(0, p); m.visible = p > .004; }, flash = 1 - T.MathUtils.smoothstep(t, .035, .085);
      for (const m of rays) { m.rotation.z += 0; set(m, flash); m.scale.set(m.userData.l * (.7 + .3 * min(1, t / .03)) * .95, .082 * (1 - .4 * t / .085), 1); }
      rays[0].parent.rotateZ(turn);
      set(glow, 1.25 * (1 - T.MathUtils.smoothstep(t, .05, .17))); glow.scale.setScalar(.95);
      set(ring, .3 * (1 - T.MathUtils.smoothstep(t, .05, .19))); ring.scale.setScalar(.5 + 1.1 * (1 - (1 - min(1, t / .19)) ** 2));
      set(haze, .13 * T.MathUtils.smoothstep(t, .02, .1) * (1 - T.MathUtils.smoothstep(t, .16, .4))); haze.scale.setScalar(.7 + .9 * min(1, t / .2));
      for (const m of chips) { const { a, v, far, s } = m.userData, d = far + v * (t - t * t * .9); m.position.set(cos(a) * d, sin(a) * d - .5 * t * t, 0); m.rotation.z = a; m.scale.set(.075 * s, .014 * s, 1); set(m, 1 - T.MathUtils.smoothstep(t, .26, flareTime)); }
    },
  };
}
