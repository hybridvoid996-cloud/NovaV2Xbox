import * as T from "/vendor/three/three.module.min.js";
import { bin, clock, cloud, dressed, noiseCode } from "./champion.mjs?v=5";
import { frostStyles } from "./frost-styles.mjs?v=1";
export { frostStyles };

// Frostfang: a bearded axe carried in one hand. Hits charge its head, which
// freezes over and melts back to steel after a while.
const unit = .00186, foot = -.68, bend = -15;
const { sin, cos, PI, min, max } = Math, V = T.Vector3;
const WOOD = 0, WRAP = 1, STEEL = 2, EDGE = 3, GOLD = 4, GEM = 5;

// Shapes are traced from a picture where the handle leans. `head` is its close-up.
const upright = (x, y) => [(x - 128) * .823 + (y - 505) * .569, (x - 128) * .569 - (y - 505) * .823];
const head = ([x, y]) => upright(218 + .6 * x, .598 * y);
const handle = new T.CatmullRomCurve3([[129, 500], [139, 470], [150, 440], [172, 405], [212, 357], [250, 315], [290, 252], [335, 190], [398, 112]].map(([x, y]) => new V(...upright(x, y), 0)));
const tall = 477;
function at(v) { // The handle's middle at a height.
  let a = 0, b = 1; for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (handle.getPoint(m).y < v) a = m; else b = m; }
  return handle.getPoint(a);
}
// A smooth tube along the handle: rows of height, width, depth.
function sleeve(b, rows, kind, grain = 0, sides = 14, corner = 0) {
  const position = [], index = [];
  for (const [v, w, d = w, lift = 0] of rows) {
    const c = at(min(max(v, 8), tall)), y = v < 8 || v > tall ? v : c.y;
    for (let k = 0; k < sides; k++) { const a = k / sides * PI * 2 + corner; position.push(c.x + cos(a) * w, y + lift * cos(a), sin(a) * d); }
  }
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < sides; k++) { const p = i * sides + k, q = i * sides + (k + 1) % sides; index.push(p, p + sides, q, q, p + sides, q + sides); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(position, 3)); g.setIndex(index);
  if (sides > 8) { g.computeVertexNormals(); b.shape(g, kind, grain, true); } else { const flat = g.toNonIndexed(); flat.computeVertexNormals(); b.shape(flat, kind, grain); }
}
// A blade between its root and its edge, thick at the root and sharp outside.
const line = (points) => new T.CatmullRomCurve3(points.map((p) => new V(...head(p), 0)), false, "catmullrom", .35);
function blade(b, { root, edge, top, under }, thick, rows) {
  const steps = [0, .12, .24, .34, .44, .54, .65, .76, .88, 1], high = (s) => (s > .87 ? (1 - s) / .12 * thick * .42 : thick * (.42 + .58 * (1 - s / .88) ** 1.5));
  const R = line(root), E = line(edge), A = line(top), B = line(under);
  const point = (s, t) => {
    const p = R.getPointAt(t).multiplyScalar(1 - s).addScaledVector(E.getPointAt(t), s).addScaledVector(A.getPointAt(s), 1 - t).addScaledVector(B.getPointAt(s), t);
    for (const [q, k] of [[R.getPointAt(0), (1 - s) * (1 - t)], [R.getPointAt(1), (1 - s) * t], [E.getPointAt(0), s * (1 - t)], [E.getPointAt(1), s * t]]) p.addScaledVector(q, -k);
    return p;
  };
  const grid = steps.map((s) => Array.from({ length: rows + 1 }, (_, j) => point(s, j / rows)));
  for (let i = 0; i < steps.length - 1; i++) for (let j = 0; j < rows; j++) {
    const kind = i === steps.length - 2 ? EDGE : STEEL, h = [high(steps[i]), high(steps[i + 1])];
    const p = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]], mid = [(p[0].x + p[2].x) / 2, (p[0].y + p[2].y) / 2, 0];
    for (const s of [-1, 1]) b.face([[p[0].x, p[0].y, h[0] * s], [p[1].x, p[1].y, h[1] * s], [p[2].x, p[2].y, h[1] * s], [p[3].x, p[3].y, h[0] * s]], mid, kind, .5);
  }
  const inside = point(.45, .5).toArray();
  for (const j of [0, rows]) for (let i = 0; i < steps.length - 1; i++) {
    const p = grid[i][j], q = grid[i + 1][j], a = high(steps[i]), c = high(steps[i + 1]);
    b.face(c > .01 ? [[p.x, p.y, a], [q.x, q.y, c], [q.x, q.y, -c], [p.x, p.y, -a]] : [[p.x, p.y, a], [q.x, q.y, 0], [p.x, p.y, -a]], inside, STEEL, .75);
  }
}
const big = { root: [[334, 160], [318, 189], [298, 222]], top: [[334, 160], [356, 181], [388, 211], [425, 240], [466, 261], [514, 274]], under: [[298, 222], [320, 237], [341, 258], [354, 290], [355, 318], [346, 343], [320, 366], [299, 392], [282, 442]],
  edge: [[514, 274], [505, 306], [497, 334], [482, 338], [470, 360], [448, 383], [428, 396], [410, 407], [374, 423], [340, 432], [282, 442]] };
const small = { root: [[312, 140], [294, 166], [272, 194]], top: [[312, 140], [292, 131], [273, 112], [257, 88]], under: [[272, 194], [262, 180], [246, 180], [225, 198]], edge: [[257, 88], [236, 112], [218, 146], [210, 178], [225, 198]] };
function disc(b, v, size, high, kind, grain, n = 12) {
  const c = at(v);
  for (const s of [-1, 1]) {
    const g = new T.CylinderGeometry(size * .78, size, 4, n).rotateX(PI / 2 * s).translate(c.x - 1, v, high * s); b.shape(g, kind, grain, false);
  }
}
function build(b) {
  // Wooden handle, carved at the end, wrapped in leather where it is held.
  sleeve(b, [[-13, .1], [-9, 3], [-3, 6], [2, 12, 11], [10, 16.5, 13], [19, 17.5, 14], [27, 15.5, 13], [33, 12.5, 11.5], [36, 14, 13], [40, 14, 13], [43, 11.5, 11]], WOOD, .95, 16);
  sleeve(b, [[42, 11.5, 11], [70, 11, 11], [118, 11.5, 11.5], [225, 13.5, 12.5], [300, 15.5, 13.5], [380, 17, 14], [458, 17, 14]], WOOD, .3, 16);
  const coils = [[114, 10]]; for (let i = 0; i < 17; i++) { const v = 117 + i * 6.3, r = 14.2 + .9 * sin(i * 2.4) + i * .06; coils.push([v, r - 1.6, r - 1.6, 2.5], [v + 1.6, r, r - .4, 2.5], [v + 4.4, r, r - .4, 2.5]); }
  coils.push([226, 11]); sleeve(b, coils, WRAP, .3, 14);
  for (const [v, r, lift] of [[119, 16, 4], [125, 15.8, -3], [214, 17, 5], [220, 17.4, -4], [168, 16, 6]]) sleeve(b, [[v - 1.8, r - 1.5, r - 1.5, lift], [v, r + .8, r + .3, lift], [v + 1.8, r - 1.5, r - 1.5, lift]], WRAP, .9, 12);
  // Socket, the plates that run down the handle, and the end of the wood.
  sleeve(b, [[446, 18], [450, 22, 19], [458, 23, 20], [462, 20.5, 17.5], [484, 20.5, 17.5], [488, 23.5, 20], [497, 23, 19.5], [500, 16, 14]], STEEL, .6, 8, PI / 8);
  sleeve(b, [[496, 16, 14], [503, 17, 14.5], [511, 15.5, 13], [517, 9, 8], [518, .1, .1]], WOOD, .7, 8, PI / 8);
  for (const s of [-1, 1]) {
    const row = [[352, 2.5], [362, 8], [392, 11], [452, 14]].map(([v, w]) => { const c = at(v); return [c.x, v, w]; });
    for (let i = 0; i < 3; i++) { const [p, q] = [row[i], row[i + 1]], from = [p[0], (p[1] + q[1]) / 2, 0], z = 17.2 * s;
      b.face([[p[0] - p[2], p[1], z], [p[0] + p[2], p[1], z], [q[0] + q[2], q[1], z], [q[0] - q[2], q[1], z]], from, STEEL, .62);
      for (const k of [-1, 1]) b.face([[p[0] + p[2] * k, p[1], z], [q[0] + q[2] * k, q[1], z], [q[0] + (q[2] + 2) * k, q[1], 9 * s], [p[0] + (p[2] + 2) * k, p[1], 9 * s]], from, STEEL, .8); }
  }
  blade(b, big, 13, 22); blade(b, small, 11, 12);
  disc(b, 473, 9, 19, GOLD, .5, 10); disc(b, 473, 5, 21, GOLD, .9, 6);
  for (const v of [440, 416]) { disc(b, v, 8.6, 17.5, GOLD, .4, 14); disc(b, v, 6, 19, GEM, .5, 14); }
  for (const v of [394, 371]) disc(b, v, 2.6, 17.6, EDGE, .5, 6);
}

// Runes of the blade, in the close-up's pixels. Red is the carving, green its glow.
let runes;
function carvings() {
  if (runes) return runes;
  const c = document.createElement("canvas"); c.width = 560; c.height = 480; const g = c.getContext("2d");
  const draw = () => {
    const path = (...p) => { g.beginPath(); g.moveTo(...p[0]); for (const q of p.slice(1)) q.length === 2 ? g.lineTo(...q) : g.quadraticCurveTo(...q); g.stroke(); };
    const gem = (x, y, r) => path([x, y - r], [x + r * .8, y], [x, y + r], [x - r * .8, y], [x, y - r]);
    const flake = (x, y, r, a = 0) => { for (let i = 0; i < 3; i++) { const t = a + i * PI / 3, dx = cos(t) * r, dy = sin(t) * r; path([x - dx, y - dy], [x + dx, y + dy]); for (const s of [-1, 1]) for (const k of [-.5, .5]) path([x + dx * s * .55, y + dy * s * .55], [x + dx * s * .55 + cos(t + k * 1.9) * r * .38 * s, y + dy * s * .55 + sin(t + k * 1.9) * r * .38 * s]); } };
    const ring = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); };
    path([324, 168], [334, 190, 322, 202], [336, 213]); gem(343, 217, 8); path([349, 221], [374, 243]); gem(380, 248, 7); path([386, 252], [408, 262, 413, 284]);
    gem(414, 295, 11); for (const [x, y] of [[458, 286], [440, 262], [382, 303], [446, 318]]) { path([414, 295], [x, y]); }
    path([449, 279], [458, 286], [450, 294]); path([434, 264], [440, 262], [443, 270]); path([390, 296], [382, 303], [392, 307]);
    path([410, 305], [402, 356, 352, 383]); path([414, 307], [414, 372, 384, 388]); path([419, 305], [440, 344, 466, 337]); path([405, 301], [392, 322, 377, 326]); path([417, 306], [428, 358, 420, 386]);
    gem(346, 386, 9); gem(370, 330, 8); path([366, 338], [380, 344, 372, 352]); gem(374, 352, 5); gem(470, 338, 6); path([338, 389], [326, 395]); ring(317, 401, 8); path([308, 401], [326, 401]); path([317, 391], [317, 412]); gem(318, 424, 6);
    flake(421, 257, 9, .3); flake(360, 268, 9, .1); flake(366, 298, 11); flake(384, 389, 9, .4); flake(422, 388, 8); flake(394, 402, 6, .2); path([356, 388], [374, 389]);
    gem(257, 148, 12); path([257, 136], [257, 126]); path([257, 160], [257, 170]); path([247, 148], [238, 150]); path([267, 148], [276, 144]); gem(236, 178, 5);
  };
  g.lineCap = g.lineJoin = "round"; g.globalCompositeOperation = "lighter";
  g.filter = "blur(5px)"; g.strokeStyle = "#0f0"; g.lineWidth = 7; draw(); draw(); g.filter = "none"; g.strokeStyle = "#f00"; g.lineWidth = 2.6; draw();
  runes = new T.CanvasTexture(c); runes.anisotropy = 4; return runes;
}

const look = /* glsl */`
  vec3 face=normalize(normal),eye=normalize(vViewPosition),bounce=reflect(-eye,face);
  float facing=abs(dot(face,eye)),grain=vAura.y,kind=floor(vAura.x+.5);
  float wood=step(kind,.5),wrap=step(abs(kind-1.),.5),metal=step(abs(kind-2.),.5),sharp=step(abs(kind-3.),.5),trim=step(abs(kind-4.),.5),jewel=step(4.5,kind);
  float lit=clamp(.5+.5*dot(bounce,vec3(.28,.78,.55)),0.,1.),rough=fbm(vSpot*26.);
  // Where this spot is in the picture the runes are drawn in.
  vec2 flatSpot=vec2((.013-vSpot.x)/UNIT+(BEND),(vSpot.y-(FOOT))/UNIT);
  vec2 shown=vec2(128.,505.)+vec2(.823,.569)*flatSpot.x+vec2(.569,-.823)*flatSpot.y;
  vec2 spot=vec2((shown.x-218.)/(.6*560.),1.-shown.y/(.598*480.));
  vec4 carved=texture2D(runes,spot)*step(0.,spot.x)*step(spot.x,1.)*step(0.,spot.y)*metal*step(grain,.55);
  vec3 steel=mix(plate[0],plate[1],smoothstep(.12,.62,lit*.8+rough*.35)); steel=mix(steel,plate[2],pow(lit,7.)*.75+.4*pow(1.-facing,3.));
  steel*=.86+.28*noise(vSpot*vec3(160.,22.,90.));
  vec3 sheen=steel;
  STYLE
  sheen*=1.-.3*carved.g;
  // Long streaks of wood, darker in its carvings.
  float streak=fbm(vec3(vSpot.x*95.,vSpot.y*5.,vSpot.z*95.)),knot=step(.9,grain);
  vec3 timber=mix(bark[0],bark[1],clamp((streak-.42)*2.1+lit*.62,0.,1.)); timber*=1.-.6*knot*smoothstep(.1,0.,abs(fbm(vSpot*34.+2.)-.5)); timber+=bark[1]*.35*pow(1.-facing,3.);
  vec3 strap=mix(hide[0],hide[1],clamp(lit*.7+rough*.35-.1+.35*step(.8,grain),0.,1.));
  vec3 honed=edge*(.5+.62*lit)*(.8+.3*noise(vSpot*70.));
  vec3 brass=gold*(.42+.8*lit+.5*pow(lit,9.)),stone=gem*(.55+.5*lit)+.5*pow(lit,12.);
  sheen=sheen*metal+timber*wood+strap*wrap+honed*sharp+brass*trim+stone*jewel;
  sheen=mix(sheen,sheen*.35+rune*(.3+.12*sin(time*1.7+vSpot.y*9.)),carved.r*.85);
  // The charge starts at the blade and creeps down the handle.
  float away=clamp((.2-vSpot.y)/.4,0.,1.4),creep=fbm(vSpot*vec3(15.,11.,15.)+4.);
  float cover=smoothstep(.05,.42,charge*1.5-away*.95-.42+(creep-.5)*1.5)*smoothstep(0.,.06,charge);
  float veins=smoothstep(.08,.5,charge);
  if(charge>.001){
    float frost=fbm(vSpot*vec3(30.,18.,30.)+creep*3.);
    vec3 ice=mix(chill[0],chill[1],smoothstep(.3,.62,frost*.7+lit*.35)); ice=mix(ice,chill[2],smoothstep(.55,.8,frost*.6+lit*.4));
    POWER
    ice=mix(ice,sheen,.2*(1.-sharp)*(1.-frost));
    sheen=mix(sheen,ice*(.6+.34*lit)*(1.-.32*carved.g),cover);
    sheen+=chill[1]*pow(1.-facing,2.)*.45*cover;
    sheen=mix(sheen,max(rune,chill[2]),carved.r*veins);
    sheen+=rune*carved.g*veins*(.34-.26*cover)*(.85+.15*sin(time*5.));
    sheen+=chill[1]*sharp*veins*.22+rune*flash*(metal+sharp)*.7;
  }
  sheen=pow(min(sheen,vec3(1.4)),vec3(2.2));
  diffuseColor.rgb=sheen*.33;
  totalEmissiveRadiance+=sheen*.56;
`.replaceAll("UNIT", String(unit)).replace("BEND", bend.toFixed(1)).replace("FOOT", String(foot));
const tone = (c) => new V(...c);
// Each axe has a material of its own, as each one is charged on its own. They
// still share one compiled shader per style.
function skinOf(id, charge, flash) {
  const s = frostStyles[id], skin = new T.MeshStandardMaterial({ roughness: .45, metalness: 0, emissive: 0x000000, side: T.DoubleSide });
  skin.onBeforeCompile = (p) => {
    Object.assign(p.uniforms, { bark: { value: s.wood.map(tone) }, hide: { value: s.wrap.map(tone) }, plate: { value: s.steel.map(tone) }, chill: { value: s.ice.map(tone) }, edge: { value: tone(s.edge) }, gold: { value: tone(s.gold) }, gem: { value: tone(s.gem) }, rune: { value: tone(s.rune) }, runes: { value: carvings() }, time: clock, charge, flash });
    p.vertexShader = "attribute vec2 aura; varying vec2 vAura; varying vec3 vSpot;\n" + p.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvAura=aura; vSpot=position;");
    p.fragmentShader = "varying vec2 vAura; varying vec3 vSpot;\nuniform sampler2D runes; uniform vec3 bark[2],hide[2],plate[3],chill[3],edge,gold,gem,rune; uniform float time,charge,flash;\n" + noiseCode + p.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + look.replace("STYLE", s.fx).replace("POWER", s.power));
  };
  skin.customProgramCacheKey = () => "frost-2-" + s.name;
  return skin;
}

// How charged a head is, from the time of its last hit.
export const hold = 4, melt = .9;
export const chargeAt = (level, since) => level * (1 - T.MathUtils.smoothstep(since, hold, hold + melt));
let body;
const place = ([u, v], z = 0) => [.013 - (u - bend) * unit, v * unit + foot, .07 - z * unit];
export function frostAxe(id = "frost-axe") {
  if (!(id in frostStyles)) id = "frost-axe";
  if (!body) {
    const b = bin(); build(b);
    // Turned so the big blade faces ahead, like every other tool.
    body = b.build().translate(-bend, 0, 0).scale(unit, unit, unit).rotateY(PI).translate(.013, foot, .07); body.deleteAttribute("bary"); body.computeBoundingSphere();
  }
  const s = frostStyles[id], charge = { value: 0 }, flash = { value: 0 }, middle = place(head([385, 300]));
  const mesh = new T.Mesh(body, skinOf(id, charge, flash)), sparks = cloud(id, s, middle, [[...middle, 1.05]]);
  // Every axe fades its own glow.
  const power = { value: 0 }, air = sparks.material.clone(); air.uniforms = { ...sparks.material.uniforms, power }; sparks.material = air;
  // It comes out frozen and thaws, then freezes again with each hit.
  let level = 1, from = 1, last = performance.now() / 1000 - hold + 1.3;
  const now = (t) => { const since = t - last; return since < .12 ? T.MathUtils.lerp(from, level, since / .12) : chargeAt(level, since); };
  const axe = dressed(new T.Group(), mesh, sparks, { style: id, hit: s.hit, sound: "frost", trail: [.02, .3], oneHand: true,
    struck() { const t = performance.now() / 1000; from = now(t); level = min(1, max(.75, from + .2)); last = t; },
    charge: (t = performance.now() / 1000) => now(t) });
  const tick = mesh.onBeforeRender;
  mesh.onBeforeRender = (renderer) => { tick(renderer); const t = performance.now() / 1000; charge.value = power.value = now(t); flash.value = max(0, 1 - (t - last) / .3) * (from === 1 && level === 1 && t < last + hold - 1 ? .6 : 1) * (charge.value > .01 ? 1 : 0); };
  return axe;
}
