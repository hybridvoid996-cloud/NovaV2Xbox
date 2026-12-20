import * as T from "/vendor/three/three.module.min.js";
import { bin, clock, cloud, dressed, noiseCode } from "./champion.mjs?v=4";
import { thornStyles } from "./thorn-styles.mjs?v=1";
export { thornStyles };

// Nightthorn: a crystal pick wrapped in twisted, thorny vines with three buds
// that light up. Measured in pixels of its picture, with the handle upright.
const unit = .00185, foot = -.69;
const { sin, cos, PI, min, max, hypot } = Math, V = T.Vector3;
const GEM = 0, VINE = 1, BUD = 2, CUFF = 3, TIP = 4;
const seeded = (n) => () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
const ease = (a, b, t) => T.MathUtils.smoothstep(t, a, b);

const core = new T.CatmullRomCurve3([[0, 0], [1, 120], [-1, 250], [1, 370], [2, 450], [13, 496], [38, 530], [74, 545]].map(([x, y]) => new V(x, y, 0)));
const coreWidth = (t) => 9 + 4 * ease(0, .06, t) + 7 * ease(.1, .6, t) + 7 * ease(.6, .9, t);
const pick = new T.CatmullRomCurve3([[56, 592], [72, 570], [98, 543], [140, 508], [178, 474], [212, 438]].map(([x, y]) => new V(x, y, 0)));
const pickWidth = (t) => (t < .22 ? 14 + 17 * ease(0, .22, t) : 31 * (1 - (t - .22) / .78) ** .82);

// Rings of uneven corners, so the surface breaks into facets.
function crystal(b, curve, width, rings, sides, seed) {
  const r = seeded(seed), frames = curve.computeFrenetFrames(rings), all = [];
  for (let i = 0; i <= rings; i++) {
    const t = i / rings, ring = [], end = i === 0 || i === rings;
    for (let k = 0; k < sides; k++) {
      const u = end ? t : min(1, max(0, t + (r() - .5) * .62 / rings)), a = (k + (i % 2) / 2 + (r() - .5) * .34) / sides * PI * 2, w = width(u) * (.87 + r() * .24);
      ring.push(curve.getPointAt(u).addScaledVector(frames.normals[i], cos(a) * w).addScaledVector(frames.binormals[i], sin(a) * w));
    }
    all.push(ring);
  }
  const put = (p, from, grain) => b.face(p.map((v) => v.toArray()), from.toArray(), GEM, grain);
  for (let i = 0; i < rings; i++) {
    const mid = curve.getPointAt((i + .5) / rings), odd = i % 2;
    for (let k = 0; k < sides; k++) {
      const n = (k + 1) % sides, [p, q] = [all[i], all[i + 1]], g = r(), h = r() < .4 ? g : r();
      if (odd) { put([p[k], p[n], q[n]], mid, g); put([p[k], q[n], q[k]], mid, h); } else { put([p[k], p[n], q[k]], mid, g); put([p[n], q[n], q[k]], mid, h); }
    }
  }
  for (const [ring, t, push] of [[all[0], 0, -1], [all[rings], 1, 1]]) {
    const at = curve.getPointAt(t), tip = at.clone().addScaledVector(curve.getTangentAt(t), push * width(t) * .5), inside = at.clone().addScaledVector(curve.getTangentAt(t), -push * 20);
    ring.forEach((v, k) => put([v, ring[(k + 1) % sides], tip], inside, r()));
  }
}

// A helix around a curve. Two strands twist around each other along it.
class Winding extends T.Curve {
  constructor(curve, width, from, to, turns, start, strand, thick) { super(); Object.assign(this, { curve, width, from, to, turns, start, strand, thick }); }
  // Where the pair runs, and the way out from the crystal there.
  spine(t) {
    const u = this.from + (this.to - this.from) * t, a = this.start + t * this.turns * PI * 2, d = this.curve.getTangentAt(u), side = new V(-d.y, d.x, 0), out = side.multiplyScalar(cos(a)); out.z = sin(a);
    return { out, d, at: this.curve.getPointAt(u).addScaledVector(out, this.width(u) + this.thick * .9) };
  }
  getPoint(t, target = new V()) {
    const { out, d, at } = this.spine(t), a = t * this.turns * PI * 5.2 + this.strand * PI;
    return target.copy(at).addScaledVector(out, cos(a) * this.thick * .95).addScaledVector(d, sin(a) * this.thick * .95);
  }
}
function thorn(b, at, out, long) {
  const turn = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), out);
  const part = (points, kind, grain) => b.shape(new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), 7).applyQuaternion(turn).translate(...at.toArray()), kind, grain, true);
  part([[4.3, -2], [4.1, long * .45]], CUFF, .5);
  part([[4.1, long * .45], [3.7, long * .85], [2.3, long * .97], [0, long]], TIP, .5);
}
function vines(b) {
  const r = seeded(77), thick = 3.9;
  for (const [curve, width, from, to, turns, start, segments, thorns] of [[core, coreWidth, .015, .97, -5.3, 1.2, 190, 22], [core, coreWidth, .66, .98, -2.1, 3.6, 70, 7], [pick, pickWidth, .1, .47, -2.4, 2.4, 72, 4]]) {
    for (const strand of [0, 1]) b.shape(new T.TubeGeometry(new Winding(curve, width, from, to, turns, start, strand, thick), segments, thick, 5), VINE, .5, true);
    const line = new Winding(curve, width, from, to, turns, start, 0, thick);
    for (let i = 0; i < thorns; i++) {
      const { at, out, d } = line.spine((i + .35 + r() * .5) / thorns);
      thorn(b, at, out.clone().addScaledVector(d, (r() - .5) * .9).normalize(), 19 + r() * 6);
    }
  }
}
// Buds: a blue cuff, then petals folded into a point.
const buds = [[[58, 583, 20], [-.15, .72, .68]], [[60, 586, -20], [-.35, .62, -.7]], [[116, 560, 4], [.78, .62, .08]]].map(([at, way]) => ({ at: new V(...at), way: new V(...way).normalize() }));
function bud(b, { at, way }) {
  const turn = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), way), sides = 18;
  const point = (radius, y, k) => { const a = (k / sides + y * .006) * PI * 2, fold = 1 + .07 * cos(k / sides * PI * 12); return new V(cos(a) * radius * fold, y, sin(a) * radius * fold).applyQuaternion(turn).add(at).toArray(); };
  const rings = [[8, -6], [9, 4], [11.5, 11], [16, 17], [17.8, 25], [16.2, 33], [11, 41], [5, 47], [0, 50]];
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) {
    const [p, q] = [rings[i], rings[i + 1]], mid = at.clone().addScaledVector(way, (p[1] + q[1]) / 2).toArray(), corners = [point(...p, k), point(...p, k + 1), point(...q, k + 1), point(...q, k)];
    b.face(q[0] ? corners : corners.slice(0, 3), mid, i < 2 ? CUFF : BUD, i < 2 ? .5 : [.05, .2, .95, .7, .4, .15][k % 6]);
  }
  // The stem that holds it.
  const stem = new T.CatmullRomCurve3([at.clone().addScaledVector(way, -30).add(new V(-14, -16, 0)), at.clone().addScaledVector(way, -16).add(new V(-5, -5, 0)), at.clone().addScaledVector(way, -3)]);
  b.shape(new T.TubeGeometry(stem, 8, 5.6, 6), VINE, .5, true);
}

const look = /* glsl */`
  vec3 face=normalize(normal),eye=normalize(vViewPosition),bounce=reflect(-eye,face);
  float facing=abs(dot(face,eye)),grain=vAura.y,kind=floor(vAura.x+.5),pulse=.5+.5*sin(time*2.4);
  float gem=step(kind,.5),vine=step(abs(kind-1.),.5),bud=step(abs(kind-2.),.5),cuff=step(abs(kind-3.),.5);
  float lit=clamp(.5+.5*dot(bounce,vec3(.28,.78,.55)),0.,1.);
  // Crystal: every facet has its own depth, with a bright edge of light around.
  float depth=clamp(lit*.56+grain*.56-.06+.34*(noise(vSpot*24.)-.5)+(vBary.x-.4)*(grain-.35)*.75,0.,1.);
  vec3 stone=mix(crystal[0],crystal[1],smoothstep(.1,.5,depth)); stone=mix(stone,crystal[2],smoothstep(.55,.98,depth));
  vec3 gap=fwidth(vBary),line=smoothstep(vec3(0.),gap*1.4,vBary);
  float rim=(1.-min(line.x,min(line.y,line.z)))*(1.-smoothstep(.1,.45,max(gap.x,max(gap.y,gap.z))));
  stone=mix(stone,crystal[2],rim*.14);
  vec3 sheen=stone;
  STYLE
  sheen=mix(sheen,backlight,pow(1.-facing,2.4)*.6*gem);
  // Light from behind catches one side.
  sheen=mix(sheen,backlight*.45+.75,smoothstep(.52,.86,(1.-facing)*1.05+.16*(face.x-face.y))*gem*.85);
  vec3 bark=mix(wood[0],wood[1],pow(lit,2.6)); bark+=wood[1]*.5*pow(1.-facing,3.);
  vec3 petal=mix(flower[0],flower[1],smoothstep(.3,.9,grain)*(.45+.55*lit));
  petal=mix(petal,glow*(.82+.45*grain),pulse*.88); petal+=glow*.3*pow(1.-facing,2.);
  vec3 spike=mix(flower[0]*.8,flower[1]*1.1,pow(lit,2.2))+glow*.28*pulse;
  sheen=mix(sheen,bark,vine); sheen=mix(sheen,petal,bud); sheen=mix(sheen,ring*(.62+.55*lit),cuff); sheen=mix(sheen,spike,step(3.5,kind));
  sheen=pow(min(sheen,vec3(1.35)),vec3(2.2));
  diffuseColor.rgb=sheen*.33;
  totalEmissiveRadiance+=sheen*.56;
`;
const skins = new Map(), tone = (c) => new V(...c);
function skinOf(id) {
  if (skins.has(id)) return skins.get(id);
  const s = thornStyles[id], skin = new T.MeshStandardMaterial({ roughness: .4, metalness: 0, emissive: 0x000000, side: T.DoubleSide });
  skin.onBeforeCompile = (p) => {
    Object.assign(p.uniforms, { crystal: { value: s.crystal.map(tone) }, backlight: { value: tone(s.rim) }, wood: { value: s.vine.map(tone) }, flower: { value: s.bud.map(tone) }, glow: { value: tone(s.glow) }, ring: { value: tone(s.cuff) }, time: clock });
    p.vertexShader = "attribute vec2 aura; attribute vec3 bary; varying vec2 vAura; varying vec3 vBary; varying vec3 vSpot;\n" + p.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAura=aura; vBary=bary; vSpot=position;");
    p.fragmentShader = "varying vec2 vAura; varying vec3 vBary; varying vec3 vSpot;\nuniform vec3 crystal[3],wood[2],flower[2],backlight,glow,ring; uniform float time;\n" + noiseCode + p.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + look.replace("STYLE", s.fx));
  };
  skin.customProgramCacheKey = () => "thorn-2-" + s.name;
  skins.set(id, skin); return skin;
}
let body;
// Turned so the spike points ahead when held and lands first in a swing.
const place = (v) => [.013 - v.x * unit, v.y * unit + foot, .07 - v.z * unit];
export function thornAxe(id = "thorn-axe") {
  if (!(id in thornStyles)) id = "thorn-axe";
  if (!body) {
    const b = bin(); crystal(b, core, coreWidth, 27, 8, 11); crystal(b, pick, pickWidth, 11, 8, 23); vines(b); for (const one of buds) bud(b, one);
    body = b.build().scale(unit, unit, unit).rotateY(PI).translate(.013, foot, .07); body.computeBoundingSphere();
  }
  const s = thornStyles[id], lamps = buds.map(({ at, way }) => [...place(at.clone().addScaledVector(way, 26)), s.halo[2] ?? .27]);
  return dressed(new T.Group(), new T.Mesh(body, skinOf(id)), cloud(id, s, place(new V(80, 540, 0)), lamps, .75), { style: id, hit: s.hit, sound: "thorn", trail: [.14, .4] });
}
