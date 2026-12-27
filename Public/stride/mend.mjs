// Using a healing item: how the body moves, what happens to the item in the
// hand, and the light around whoever gets better.
import * as T from "/vendor/three/three.module.min.js";
import { trinket } from "./goods.mjs?v=149";
const { PI, sin, cos, min, max, floor, sqrt, random } = Math, V = T.Vector3, Q = T.Quaternion;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const SIZE = .36;
export const kindOf = (s) => (s.fill ? "both" : s.shield ? "shield" : "health");

// --- poses ----------------------------------------------------------------------
// k runs from 0 to 1 while you use it, t is any running clock.
// up: how far the item is from the chest to the mouth. lip: the spot on the item
// that touches the lips. tilt, yaw and roll turn the item. spin turns the model
// inside your hands. Hands sit on the item, or in front of the chest.
const bottles = {
  // open: the cap is off, high: at the mouth, low: down again.
  cell: { open: .24, high: .36, low: .9, gulps: 3, lip: .345, cap: .5, right: [-.27, -.1, -.05], spin: 0 },
  fizz: { open: .26, high: .42, low: .76, gulps: 2, lip: .39, cap: .42, right: [-.27, -.1, -.05], spin: 0, pull: true },
  tank: { open: .15, high: .24, low: .93, gulps: 6, lip: .47, cap: .46, right: [-.43, -.1, -.03], left: [.43, -.1, -.03], spin: PI / 2, hinge: true },
  thermos: { open: .11, high: .18, low: .95, gulps: 10, lip: .24, cap: .42, right: [-.405, -.1, 0], spin: PI, screw: true },
};
const chews = {
  // Lowered into the mouth from above, held by the stem.
  pepper: { up: .17, times: [.32, .62], gone: .84, lips: [[-.17, -.34], [-.02, -.16]], holes: [[-.25, -.42, 0, .2], [-.06, -.22, 0, .27]], right: [-.085, .47, 0], roll: .4, tilt: .1, head: -.62 },
  honey: { up: .15, times: [.26, .48, .70], gone: .95, lips: [[-.20, .33], [.13, .30], [-.02, .12]], holes: [[-.23, .36, 0, .19], [.15, .34, 0, .20], [-.03, .13, 0, .19]], right: [0, -.40, 0], roll: 0, tilt: -.45, head: -.08 },
  melon: { up: .13, times: [.24, .4, .57, .74], gone: .93, lips: [[-.2, .13], [.17, .08], [-.06, .03], [.24, .0]], holes: [[-.21, .17, 0, .15], [.17, .1, 0, .17], [-.05, .03, 0, .17], [.27, .03, 0, .14]], right: [-.47, .02, 0], left: [.47, .02, 0], roll: 0, tilt: -.74, head: -.06 },
};
export function mendPose(id, k, t = 0) {
  const p = { up: 0, chest: [-.03, -.13, .35], lip: [0, 0, 0], tilt: 0, yaw: 0, roll: 0, spin: 0, head: [0, 0, 0], lean: 0, turn: 0, drop: 0, right: { on: "item", at: [0, 0, 0], axis: [0, 1, 0] }, left: null, cap: 0, flip: 0, level: 1, bites: null, gone: false, wrap: null, pad: 0 };
  const b = bottles[id], c = chews[id];
  if (b) {
    const free = smooth(b.open * .45, b.open * .95, k) * (1 - smooth(b.low + (1 - b.low) * .35, 1, k)), up = smooth(b.open * .8, b.high, k) * (1 - smooth(b.low, b.low + (1 - b.low) * .6, k));
    const far = clamp((k - b.high) / (b.low - b.high)), n = far * b.gulps, part = n % 1, gulp = up * sin(PI * part) ** 2 * (far < 1 ? 1 : 0);
    Object.assign(p, { up, lip: [0, b.lip, 0], tilt: mix(-.1, -mix(1.32, 2.12, far), up), yaw: -.62 * up, spin: b.spin, level: 1 - min(1, (floor(n) + smooth(.15, .85, part)) / b.gulps),
      head: [-.5 * up - .07 * gulp, -.16 * up, .05 * up], lean: -.1 * up - .02 * gulp, turn: .06 * up });
    p.right.at = b.right;
    // The other hand takes the cap off and keeps it, or helps to hold the jar.
    const over = [0, b.cap, 0], aside = [.33, -.4, .2];
    if (b.hinge) { p.flip = 4.3 * free; p.left = { on: "item", at: over.map((v, i) => mix(v, b.left[i], smooth(b.open * .75, b.high, k) * (1 - smooth(b.low, 1, k)))), axis: [0, 1, 0] }; }
    // The ring of a can: one hand flicks it and lets go.
    else if (b.pull) { const flick = smooth(0, b.open * .5, k) * (1 - smooth(b.open * .8, b.open * 1.25, k)); p.left = flick > 0 ? { on: "item", at: [0, b.cap + .05 * sin(clamp((k - b.open * .5) / (b.open * .4)) * PI), .02], axis: [.25, 1, 0], aside: [.33, -.4, .2], off: 1 - flick } : null; }
    else { p.cap = free; p.capTurn = b.screw ? 7 * smooth(0, b.open * .5, k) : 0; p.left = { on: "item", at: over, axis: [.25, 1, 0], aside, off: free }; }
  } else if (c) {
    const up = smooth(0, c.up, k) * (1 - smooth(c.gone, 1, k)), i = c.times.findIndex((v) => k < v + .035), at = i < 0 ? c.times.length - 1 : i;
    const since = k - (c.times[at - 1] ?? -9), near = c.times.reduce((m, v) => max(m, 1 - smooth(0, .07, Math.abs(k - v))), 0), go = at ? smooth(.03, .12, since) : 1, prev = c.lips[max(0, at - 1)], next = c.lips[at];
    const chew = k > c.times[0] ? sin(t * 17) * (1 - near) : 0;
    Object.assign(p, { up, lip: [mix(prev[0], next[0], go), mix(prev[1], next[1], go), 0], tilt: c.tilt, roll: c.roll * up, away: .055 * (1 - near), head: [c.head * up * (id === "pepper" ? mix(.72, 1, near) : 1) + .045 * chew * up + (id === "melon" ? .16 * near : 0), 0, 0], lean: (id === "pepper" ? -.1 : .05) * up,
      bites: c.holes.map(([x, y, z, r], j) => [x, y, z, r * smooth(c.times[j] - .012, c.times[j] + .012, k)]), gone: k > c.gone });
    p.right = { on: "item", at: c.right, axis: id === "pepper" ? [.1, .35, 1] : [.1, .4, 1] };
    if (c.left) p.left = { on: "item", at: c.left, axis: [-.1, .4, 1] };
    // It is hot: shake it off at the end.
    if (id === "pepper") p.head[1] = .2 * sin(t * 26) * smooth(.68, .74, k) * (1 - smooth(.92, 1, k));
  } else if (id === "bandage") {
    const on = smooth(0, .1, k) * (1 - smooth(.94, 1, k)), far = smooth(.1, .9, k) * .35 + clamp((k - .1) / .8) * .65;
    // Winding a strip round the raised forearm, from the wrist to the elbow.
    Object.assign(p, { wrap: { far, round: far * 6 * 2 * PI, on }, head: [.12 * on, .5 * on, 0], turn: .26 * on, lean: .04 * on });
    p.left = { on: "chest", at: [.36, .07, .33], axis: [-.75, .5, -.35] };
  } else if (id === "kit") {
    const on = smooth(0, .09, k) * (1 - smooth(.94, 1, k)), far = clamp((k - .13) / .79), n = far * 4, i = min(3, floor(n)), c4 = far < 1 ? n - i : 1;
    const spots = [[.25, -.07, .13], [.02, -.17, .25], [.27, -.17, .1], [.05, -.27, .24]][i], out = smooth(.2, .44, c4) * (1 - smooth(.8, 1, c4)), rub = smooth(.42, .5, c4) * (1 - smooth(.74, .82, c4));
    const dip = -.14 * sin(PI * clamp(c4 / .3)) - .1 * (1 - smooth(0, .1, 1 - c4));
    Object.assign(p, { chest: [.2, -.35, .37], tilt: .16, yaw: .34, flip: 1.95 * smooth(.03, .13, k) * (1 - smooth(.92, .99, k)), pad: smooth(.12, .2, c4) * (1 - smooth(.72, .8, c4)) * on, head: [.34 * on, .3 * on, 0], lean: .14 * on, turn: .2 * on, drop: .13 * on, open: true });
    p.right = { on: "item", at: [-.12, .3 + dip, 0], axis: [.2, .5, 1], spot: [spots[0] + .02 * sin(t * 13) * rub, spots[1] + .024 * cos(t * 13) * rub, spots[2] - .02 * rub], off: out };
    p.left = { on: "item", at: [.5, -.16, .02], axis: [0, .35, 1] };
  }
  return p;
}

// --- the item in the hand ----------------------------------------------------------
// Liquid that stays level, bites that stay bitten and lids that come off.
function cuttable(source, inner, cut) {
  const m = source.clone(), before = source.onBeforeCompile, key = source.customProgramCacheKey?.() ?? ""; m.side = T.DoubleSide;
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r); s.uniforms.cutPlane = cut.plane; s.uniforms.cutBites = cut.bites; s.uniforms.cutInner = { value: new T.Color(inner) };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCut;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCut=position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCut;uniform vec4 cutPlane;uniform vec4 cutBites[4];uniform vec3 cutInner;")
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(dot(vCut,cutPlane.xyz)>cutPlane.w)discard;\nfor(int i=0;i<4;i++){float q=cutBites[i].w;if(q>.001&&distance(vCut,cutBites[i].xyz)<q*(1.+.09*sin(vCut.x*61.+vCut.z*47.)*cos(vCut.y*53.)))discard;}")
      .replace("#include <color_fragment>", "#include <color_fragment>\nif(!gl_FrontFacing)diffuseColor.rgb=cutInner;");
  };
  m.customProgramCacheKey = () => "cut" + key; return m;
}
// Which triangles belong to the lid.
const lids = {
  cell: () => true, thermos: (x, y) => y > .262 && y < .7,
  tank: (x, y, z, solid) => { const r = sqrt(x * x + z * z); return solid ? y > .275 && r < .3 : y > .384 && r < .353 && x > -.3; },
  kit: (x, y) => y > .034,
  // The cap over the needle.
  stim: (x, y) => y < -.262,
};
const pivots = { tank: [-.31, .4, 0], kit: [0, .03, .175] };
const insides = { pepper: "#ffb45e", honey: "#ffcf5a", melon: "#8ff0cd" };
function part(geometry, keep) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry, p = g.attributes.position, take = [];
  for (let i = 0; i < p.count; i += 3) if (keep((p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3)) take.push(i, i + 1, i + 2);
  const out = new T.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) { const n = a.itemSize, list = new a.array.constructor(take.length * n); take.forEach((v, i) => { for (let j = 0; j < n; j++) list[i * n + j] = a.array[v * n + j]; }); out.setAttribute(name, new T.BufferAttribute(list, n, a.normalized)); }
  return out;
}
const split = new Map();
const button = (x, y) => y > .372;
function halves(id, mesh) {
  const g = mesh.geometry; if (!split.has(g)) { const solid = mesh.material.type === "MeshLambertMaterial", is = (x, y, z) => lids[id](x, y, z, solid); split.set(g, id === "stim" ? [part(g, (...a) => !is(...a) && !button(...a)), part(g, is), part(g, button)] : [part(g, (...a) => !is(...a)), part(g, is)]); }
  return split.get(g);
}
// The round shapes of the two potions, for finding where the surface lies.
const inside = { cell: [[0, -.455], [.13, -.42], [.21, -.27], [.252, 0], [.25, .03]], tank: Array.from({ length: 11 }, (_, i) => { const a = 1.78 * i / 10; return [.385 * sin(a), -.08 - .385 * cos(a)]; }) };
let gauze, tint;
const cloth = () => gauze ??= new T.MeshLambertMaterial({ color: 0xf1ecdd, side: T.DoubleSide, emissive: 0x2a2822 });
const ink = (color) => (tint ??= new Map()).get(color) ?? tint.set(color, new T.MeshLambertMaterial({ color })).get(color);
export function remedy(id) {
  const g = trinket(id), cut = { plane: { value: new T.Vector4(0, 1, 0, 9) }, bites: { value: Array.from({ length: 4 }, () => new T.Vector4()) } }, lid = new T.Group(), wraps = new T.Group(), extra = new T.Group(), up = new V(), spot = new V(), turn = new Q(), last = new Q();
  g.scale.setScalar(id === "stim" ? .31 : SIZE); let ready = false, bands = [], ribbon, pad, needle;
  // Models arrive a moment later the first time, so take them apart when they are here.
  function prepare() {
    if (ready || !g.children.some((m) => m.isMesh)) return ready; ready = true;
    for (const m of [...g.children]) {
      if (!m.isMesh) continue;
      if (lids[id] && !["MeshBasicMaterial"].includes(m.material.type) && !m.material.transparent) { const juice = inside[id] && m.material.shininess === 70; if (!juice) { const [body, top, knob] = halves(id, m); m.geometry = body; if (knob?.attributes.position.count) { const k = new T.Mesh(knob, m.material); k.castShadow = true; extra.add(k); } if (top.attributes.position.count) { const cap = new T.Mesh(top, m.material); cap.castShadow = true; lid.add(cap); } } }
      const wet = inside[id] && (m.material.shininess === 70 || m.material.type === "MeshBasicMaterial");
      if (id === "stim") { if (m.material.name === "glow") m.material = cuttable(m.material, "#1c5f3c", cut); } else if (wet) m.material = cuttable(m.material, "#5fd3e6", cut); else if (insides[id]) m.material = cuttable(m.material, insides[id], cut); else if (id === "bandage") m.material = cuttable(m.material, "#d8d2c0", cut);
    }
    const at = pivots[id]; if (at) { lid.position.set(...at); for (const m of lid.children) m.position.set(-at[0], -at[1], -at[2]); } g.add(lid);
    if (id === "bandage") {
      for (let i = 0; i < 7; i++) { const b = new T.Mesh(new T.CylinderGeometry(.069 - i * .0014, .0705 - i * .0014, .046, 18, 1, true), cloth()); b.castShadow = true; bands.push(b); wraps.add(b); }
      ribbon = new T.Mesh(new T.BoxGeometry(1, 1, 1), cloth()); extra.add(ribbon);
    }
    if (id === "kit") {
      // What is packed inside, and the pad you press on.
      const add = (shape, color, x, y, z, rx = 0, rz = 0) => { const m = new T.Mesh(shape, ink(color)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); extra.add(m); };
      const roll = new T.CylinderGeometry(.07, .07, .11, 18), hole = new T.CylinderGeometry(.025, .025, .114, 12);
      add(new T.BoxGeometry(.94, .02, .29), "#3a3d44", 0, .02, 0); for (const [x, z] of [[-.36, .06], [-.2, -.05]]) { add(roll, "#efe9da", x, .08, z); add(hole, "#a58f68", x, .08, z); }
      add(new T.CylinderGeometry(.045, .045, .2, 16), "#d8413b", -.02, .11, .04); add(new T.CylinderGeometry(.03, .04, .05, 12), "#f4f4f2", -.02, .235, .04); add(new T.CylinderGeometry(.04, .04, .16, 16), "#3f9bd8", .1, .09, -.05); add(new T.CylinderGeometry(.022, .03, .04, 12), "#f4f4f2", .1, .19, -.05);
      add(new T.BoxGeometry(.2, .09, .17), "#f1ede2", .31, .07, .01); add(new T.BoxGeometry(.2, .012, .05), "#d8413b", .31, .12, .01); add(new T.BoxGeometry(.05, .012, .17), "#d8413b", .31, .121, .01);
      pad = new T.Group(); pad.add(new T.Mesh(new T.BoxGeometry(.095, .095, .022), cloth()), new T.Mesh(new T.BoxGeometry(.06, .018, .024), ink("#d8413b")), new T.Mesh(new T.BoxGeometry(.018, .06, .0245), ink("#d8413b"))); pad.children[0].castShadow = true;
      g.parent?.add(pad); extra.visible = false;
    }
    if (id === "stim") { needle = new T.Mesh(new T.CylinderGeometry(.013, .006, .2, 10).translate(0, -.36, 0), ink("#e6edf2")); needle.castShadow = true; needle.visible = false; g.add(needle); }
    if (id === "kit" || id === "stim") g.add(extra); return true;
  }
  const api = {
    group: g, wraps, extra, prepare, get pad() { return pad; }, get ribbon() { return ribbon; }, get bands() { return bands; },
    // pose from mendPose, frame: how the item is turned right now, cap: where the free
    // hand holds the cap in the item's own space, w: how much of the pose is on.
    set(p, frame, cap, w) {
      if (!prepare()) return; const busy = !!p && w > 0;
      g.visible = !(busy && p.gone);
      if (id === "cell" || id === "thermos") { if (busy && p.cap > 0) lid.position.copy(cap).multiplyScalar(w); else lid.position.set(0, 0, 0);
        // The cork is wide where it plugs the neck. Out of it, it looks better a bit smaller.
        const little = busy && id === "cell" ? 1 - .4 * p.cap * w : 1; lid.scale.setScalar(little); lid.position.y += .5 * (1 - little); lid.rotation.set(0, busy ? p.capTurn || 0 : 0, 0); }
      if (id === "stim") {
        // The cap leaves with the other hand and falls; the green drains as the top goes down.
        const k = busy ? p.cap : 0; lid.visible = !(busy && p.capless); needle.visible = k > .02; extra.position.y = busy ? -.075 * p.push : 0;
        lid.position.set(0, -.12 * min(1, k * 4), 0); if (k > .1 && cap) lid.position.lerp(up.set(0, .38, 0).add(cap), min(1, (k - .1) * 2.2)); lid.rotation.set(1.2 * k, 0, 1.6 * k);
        for (let i = 0; i < 4; i++) cut.bites.value[i].set(0, 0, 0, 0); cut.plane.value.set(0, 1, 0, busy ? -.16 + .4 * p.level : 9); return;
      }
      if (id === "tank") lid.rotation.z = busy ? p.flip * w : 0;
      if (id === "kit") { lid.rotation.x = busy ? p.flip * w : 0; extra.visible = lid.rotation.x > .02; if (pad && !pad.parent) g.parent?.add(pad); if (pad) pad.visible = false; }
      for (let i = 0; i < 4; i++) cut.bites.value[i].set(...(busy && p.bites?.[i] || [0, 0, 0, 0]));
      cut.plane.value.set(0, 1, 0, 9);
      if (id === "bandage" && busy) cut.plane.value.set(1, 0, 0, .3);
      if (inside[id] && busy && p.level < 1) {
        // Down, seen from the bottle. The surface stays flat whichever way it is held.
        up.set(0, 1, 0).applyQuaternion(last.copy(frame).invert()); const side = sqrt(up.x * up.x + up.z * up.z); let lo = 9, hi = -9;
        for (const [r, y] of inside[id]) { hi = max(hi, r * side + y * up.y); lo = min(lo, -r * side + y * up.y); }
        cut.plane.value.set(up.x, up.y, up.z, p.level <= .001 ? -9 : mix(lo, hi, p.level * .94));
      }
    },
  };
  Object.defineProperty(g.userData, "remedy", { value: api }); return g;
}

// --- light ------------------------------------------------------------------------
const colors = { health: ["#7dff86", "#e9ffd8"], shield: ["#46c0ff", "#d9f6ff"], hot: ["#ff9a3c", "#ffe08a"] };
export function mendFx(scene) {
  const CAP = 120, bits = [], card = new T.PlaneGeometry(2, 2);
  // Little cards that always face you: a rounded, lit cross with a glow, or a shiny bubble.
  const glow = (kind) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
    vertexShader: "varying vec2 u;varying vec3 ink;void main(){u=uv*2.-1.;ink=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}",
    fragmentShader: "varying vec2 u;varying vec3 ink;" + (kind === "fire"
      ? "void main(){float r=length(u*vec2(1.15,.92)),w=.1*sin(u.x*7.+u.y*5.)+.07*sin(u.y*11.-u.x*4.),a=1.-smoothstep(.15,.95,r+w);vec3 c=mix(ink,vec3(1.,.93,.62),smoothstep(.45,.95,a));gl_FragColor=vec4(c*1.15,a*.9);"
      : kind === "plus"
      ? "float box(vec2 p,vec2 s){vec2 d=abs(p)-s;return length(max(d,0.))+min(max(d.x,d.y),0.)-.07;}void main(){float d=min(box(u,vec2(.1,.43)),box(u,vec2(.43,.1))),e=fwidth(d)+.012,body=1.-smoothstep(0.,e,d),edge=smoothstep(-.09,-.02,d);vec3 c=mix(ink*(.8+.45*smoothstep(-.6,.6,u.y)),mix(ink,vec3(1.),.72),edge*.75);float halo=exp(-max(d,0.)*7.)*.42*(1.-smoothstep(.75,1.,length(u)));gl_FragColor=vec4(mix(ink,c,body),max(body*.97,halo));"
      : "void main(){float r=length(u),d=r-.62,e=fwidth(r)+.012,body=1.-smoothstep(0.,e,d),rim=smoothstep(.3,.62,r);float shine=1.-smoothstep(.06,.17,length((u-vec2(-.21,.25))*vec2(1.,1.25)));float low=smoothstep(.5,.0,length(u-vec2(.16,-.3)))*.35;vec3 c=mix(ink*.85,mix(ink,vec3(1.),.45),rim*rim);c+=low*ink;c=mix(c,vec3(1.),shine*.95);float halo=exp(-max(d,0.)*8.)*.4*(1.-smoothstep(.75,1.,r));gl_FragColor=vec4(mix(ink,c,body),max(body*mix(.5,.98,max(rim*rim,shine)),halo));")
      + "\n#include <colorspace_fragment>\n}" });
  const flocks = { plus: new T.InstancedMesh(card, glow("plus"), CAP), orb: new T.InstancedMesh(card, glow("orb"), CAP), fire: new T.InstancedMesh(card, glow("fire"), CAP) };
  for (const m of Object.values(flocks)) { m.setColorAt(0, new T.Color()); m.count = 0; m.frustumCulled = false; m.renderOrder = 6; scene.add(m); }
  const add = (shape, x, y, z, vx, vy, vz, size, life, color) => { if (bits.length >= CAP) bits.shift(); bits.push({ shape, x, y, z, vx, vy, vz, size, life, t: 0, color: new T.Color(color), sway: random() * 6 }); };
  // One pulse that climbs up the body: hexagons for shield, streaks for health.
  const shellShape = new T.SphereGeometry(1, 40, 28), ringShape = new T.PlaneGeometry(2, 2).rotateX(-PI / 2);
  const sweep = (flat) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false, uniforms: { t: { value: 0 }, hex: { value: 0 }, ink: { value: new T.Color() }, hot: { value: new T.Color() } },
    vertexShader: "varying vec2 u;varying vec3 n,e;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}",
    fragmentShader: `varying vec2 u;varying vec3 n,e;uniform float t,hex;uniform vec3 ink,hot;
      float cell(vec2 p){p*=vec2(1.,1.732);vec2 a=mod(p,vec2(1.,1.732))-vec2(.5,.866),b=mod(p-vec2(.5,.866),vec2(1.,1.732))-vec2(.5,.866);vec2 q=abs(dot(a,a)<dot(b,b)?a:b);return .5-max(q.x,dot(q,vec2(.5,.866)));}
      void main(){float a;` + (flat ? `vec2 p=u*2.-1.;float r=length(p),g=1.-pow(1.-t,3.);a=smoothstep(g-.22,g-.02,r)*(1.-smoothstep(g-.02,g,r))*.7+(1.-smoothstep(0.,g,r))*.12;a*=1.-smoothstep(.45,1.,t);` : `
        float y=u.y,front=t*1.45,band=smoothstep(front-.5,front-.04,y)*(1.-smoothstep(front-.04,front,y)),rim=1.-abs(dot(n,e));
        float line=hex>.5?smoothstep(.09,.02,cell(vec2(u.x*16.,u.y*5.6))):pow(.5+.5*sin(u.x*88.),9.);
        a=band*(.05+.42*line+.45*rim*rim)*(1.-smoothstep(.7,1.,t))*smoothstep(0.,.1,y)*smoothstep(1.,.9,y);`) + `
        gl_FragColor=vec4(mix(ink,hot,clamp(a*.7,0.,1.)),a);
        #include <colorspace_fragment>
      }` });
  const pulses = Array.from({ length: 5 }, () => { const shell = new T.Mesh(shellShape, sweep(false)), ring = new T.Mesh(ringShape, sweep(true)), g = new T.Group(); shell.renderOrder = ring.renderOrder = 7; shell.scale.set(.54, 1.1, .54); shell.position.y = .92; ring.position.y = .05; ring.scale.setScalar(1.15); g.add(shell, ring); g.visible = false; scene.add(g); return { g, shell, ring, t: 9, who: null }; });
  let nextPulse = 0; const m = new T.Matrix4(), q = new Q(), p = new V(), s = new V(), axis = new V(0, 0, 1), c = new T.Color();
  function pulse(who, kind, after) { const w = pulses[nextPulse++ % pulses.length]; Object.assign(w, { t: -after, who, x: who.x, y: who.y, z: who.z }); for (const part of [w.shell, w.ring]) { const u = part.material.uniforms; u.ink.value.set(colors[kind][0]); u.hot.value.set(colors[kind][1]); u.hex.value = kind === "shield" ? 1 : 0; } }
  return {
    // A few sparks for as long as it lasts, more of them towards the end.
    during(who, kind, k, dt) {
      who.sparks = (who.sparks || 0) + dt * (5 + 13 * k);
      while (who.sparks > 1) { who.sparks--; const one = kind === "both" ? (random() < .5 ? "health" : "shield") : kind, a = random() * 6.28, r = .42 + random() * .2; add(one === "shield" ? "orb" : "plus", who.x + cos(a) * r, who.y + .1 + random() * .9, who.z + sin(a) * r, -sin(a) * .5, .55 + random() * .5, cos(a) * .5, one === "shield" ? .03 + random() * .03 : .07 + random() * .05, .9 + random() * .4, colors[one][random() < .35 ? 1 : 0]); }
    },
    burst(who, kind, hot) {
      const list = kind === "both" ? ["health", "shield"] : [kind];
      list.forEach((one, j) => { pulse(who, one, j * .22); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.28 + random() * .3, r = .3 + random() * .25, v = .5 + random() * .9; add(one === "shield" ? "orb" : "plus", who.x + cos(a) * r, who.y + .15 + random() * 1.3, who.z + sin(a) * r, cos(a) * v, 1 + random() * 1.5, sin(a) * v, one === "shield" ? .04 + random() * .045 : .1 + random() * .08, .7 + random() * .5, colors[one][i % 3 ? 0 : 1]); } });
      if (hot) for (let i = 0; i < 26; i++) { const v = 1.6 + random() * 2.6, a = (who.yaw || 0) + (random() - .5) * .5; add("fire", who.x + sin(a) * .25, who.y + 1.48, who.z + cos(a) * .25, sin(a) * v, .15 + random() * .9, cos(a) * v, .09 + random() * .13, .3 + random() * .4, colors.hot[i % 3 ? 0 : 1]); }
    },
    get count() { return bits.length; },
    // Compile everything behind the loading screen.
    async warm(renderer, camera) { const on = [pulses[0].g, ...Object.values(flocks)].map((o) => [o, o.visible, o.count]); for (const [o] of on) { o.visible = true; if (o.isInstancedMesh) o.count = 1; } try { await renderer.compileAsync(scene, camera, scene); } finally { for (const [o, v, n] of on) { o.visible = v; if (o.isInstancedMesh) o.count = n; } } },
    update(dt, camera) {
      for (const w of pulses) { w.t += dt / .85; const on = w.t >= 0 && w.t < 1; w.g.visible = on; if (!on) continue; w.g.position.set(w.who.x, w.who.y, w.who.z); w.shell.material.uniforms.t.value = w.ring.material.uniforms.t.value = w.t; }
      const n = { plus: 0, orb: 0, fire: 0 };
      for (let i = bits.length - 1; i >= 0; i--) {
        const o = bits[i]; o.t += dt; if (o.t >= o.life) { bits.splice(i, 1); continue; }
        const slow = Math.exp(-dt * 1.7), f = o.t / o.life; o.vx *= slow; o.vz *= slow; o.vy *= Math.exp(-dt * .8); o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
        const size = o.size * min(1, f * 9) * (1 - f * f * f); q.setFromAxisAngle(axis, .28 * sin(o.t * 5 + o.sway)); if (camera) q.premultiply(camera.quaternion);
        const mesh = flocks[o.shape], at = n[o.shape]++; mesh.setMatrixAt(at, m.compose(p.set(o.x, o.y, o.z), q, s.setScalar(size))); mesh.setColorAt(at, c.copy(o.color));
      }
      for (const k in flocks) { const mesh = flocks[k]; mesh.count = n[k]; if (n[k]) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; } mesh.visible = n[k] > 0; }
    },
  };
}
