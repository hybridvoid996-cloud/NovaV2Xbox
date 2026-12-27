import * as T from "/vendor/three/three.module.min.js";

// How a build shows what it has been through. Every hit leaves a broken spot,
// cracks spread from it as the piece weakens, boards and sheets work loose,
// and bricks, patches and braces drop off while the layer behind them stays.
// Looks only: what you can walk or shoot through is decided in build.mjs.
export const MARKS = 6;
const { min, max, hypot } = Math;
const looks = {
  wood: { core: 0x2e180c, lip: 0xffe2ad, grain: [1.9, .62], web: .95, dent: 0 },
  brick: { core: 0x3a1a12, lip: 0xffb58e, grain: [1.15, 1.45], web: .85, dent: 0 },
  metal: { core: 0x141c24, lip: 0xeef7f8, grain: [.62, .7], web: .5, dent: 1 },
};

// Tell the parts of a shape apart. starts: [first vertex, can it drop off].
// null instead of true or false: the layer at the back, which never moves.
export function tagParts(geometry, starts) {
  const p = geometry.attributes.position, n = p.count, chunk = new Float32Array(n * 4), size = new Float32Array(n);
  starts.forEach(([from, loose], i) => {
    const to = starts[i + 1]?.[0] ?? n, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (let v = from; v < to; v++) for (let a = 0; a < 3; a++) { const k = p.array[v * 3 + a]; low[a] = min(low[a], k); high[a] = max(high[a], k); }
    const half = max(.05, hypot(...high.map((h, a) => h - low[a])) / 2), roll = Math.sin(i * 78.233 + 1.3) * 43758.5453, seed = (roll - Math.floor(roll)) * .98;
    for (let v = from; v < to; v++) { for (let a = 0; a < 3; a++) chunk[v * 4 + a] = (low[a] + high[a]) / 2; chunk[v * 4 + 3] = loose === null ? -1 : seed + (loose ? 1 : 0); size[v] = half; }
  });
  geometry.setAttribute("chunk", new T.BufferAttribute(chunk, 4));
  geometry.setAttribute("chunkSize", new T.BufferAttribute(size, 1));
  return geometry;
}

const near = `
uniform float harm; uniform vec4 marks[${MARKS}];
float wearAt(vec3 p){float k=0.;for(int i=0;i<${MARKS};i++)k+=marks[i].w*(1.-smoothstep(.1,1.35,distance(p,marks[i].xyz)));return k;}`;
const vertexHead = `attribute vec4 chunk; attribute float chunkSize; varying vec3 vWear;${near}\n`;
const vertexBody = `#include <begin_vertex>
vWear=position;
if(harm>.001&&chunk.w>=0.){
  float level=min(1.4,harm*.6+wearAt(chunk.xyz)*.75), seed=fract(chunk.w), other=fract(seed*7.31);
  vec3 rel=transformed-chunk.xyz, about=normalize(vec3(sin(seed*91.),sin(seed*57.+2.),sin(seed*133.+4.))+.001);
  float slack=smoothstep(seed*.5+.12,seed*.5+.62,level);
  transformed+=cross(about,rel)*slack*min(.17,.055/chunkSize)+about*.018*slack;
  if(chunk.w>=1.){float gone=.42+.62*other;transformed=mix(transformed,chunk.xyz,smoothstep(gone,gone+.07,level));}
}`;
const pixelHead = `varying vec3 vWear; uniform vec3 wearCore; uniform vec3 wearLip; uniform vec2 wearGrain; uniform vec2 wearKind;${near}
uniform sampler2D wearNet;
// How far it is to the nearest crack, in cells.
float wearCrack(vec2 q){return texture2D(wearNet,q/8.).r*.5;}
`;
const pixelBody = `#include <map_fragment>
if(harm>.001){
  vec2 q=vWear.xy+vWear.z*vec2(.6,.8), aa2=fwidth(q); float aa=max(.002,.6*(aa2.x+aa2.y));
  float jag=.5*sin(q.x*21.+3.*sin(q.y*17.))+.5*sin(q.y*27.+2.6*sin(q.x*13.+1.));
  float level=clamp(harm*.62+wearAt(vWear)*.6+.07*jag,0.,1.3);
  vec2 bent=q+.045*sin(q.yx*7.3+1.1)+.016*sin(q.yx*23.);
  float s=min(wearGrain.x,wearGrain.y);
  float wide=.021*smoothstep(.12,1.05,level), far=level>.08 ? wearCrack(bent*wearGrain)/s : 9.;
  // Cracks come and go instead of covering everything like a net.
  float drift=.5+.25*sin(q.x*2.3+1.7*sin(q.y*1.9))+.25*sin(q.y*3.1+2.1*sin(q.x*1.3+2.));
  float open=smoothstep(.12,.34,level*(.55+.9*drift)-.1)*wearKind.x;
  float split=(1.-smoothstep(wide,wide+aa+.004,far))*open;
  float lit=(1.-smoothstep(wide*1.6+.004,wide*1.6+aa+.016,far))*open;
  float thin=.010*smoothstep(.42,1.1,level), close=level>.45 ? wearCrack(bent*wearGrain*2.7+9.)/(s*2.7) : 9.;
  split=max(split,(1.-smoothstep(thin,thin+aa+.003,close))*smoothstep(.55,.8,level*(.6+.8*drift))*.8*wearKind.x);
  float pit=0.,rim=0.;
  for(int i=0;i<${MARKS};i++){
    float w=marks[i].w; if(w<.01)continue;
    vec3 k=vWear-marks[i].xyz; if(dot(k,k)>.2)continue; float r=.045+.2*w, d=length(k)+.055*jag*min(1.,r*6.)+.02*sin(atan(k.y+k.z,k.x)*7.);
    pit=max(pit,1.-smoothstep(r-aa-.004,r+aa,d)); rim=max(rim,1.-smoothstep(r+.02,r+.05+aa,d));
  }
  // Sheets buckle: dents catch the light on one side and go dark on the other.
  vec2 bump=vec2(cos(q.x*5.1+1.9*sin(q.y*3.7)),sin(q.y*5.9+1.6*sin(q.x*3.1)));
  diffuseColor.rgb*=1.+wearKind.y*smoothstep(.15,.9,level)*.42*(bump.x*bump.y);
  diffuseColor.rgb*=1.-.3*smoothstep(.15,1.1,level);
  diffuseColor.rgb=mix(diffuseColor.rgb,wearLip,max(rim*.8,(lit-split)*.42)*(1.-split));
  diffuseColor.rgb=mix(diffuseColor.rgb,wearCore,split*.92);
  diffuseColor.rgb=mix(diffuseColor.rgb,wearCore*(.75+.35*jag),pit*.94);
}`;
const none = Array.from({ length: MARKS }, () => new T.Vector4());

// The crack pattern, worked out once: how far every point is from the nearest
// edge between eight by eight crooked cells. It repeats without a seam.
let net = null;
function crackNet(size = 384, cells = 8) {
  if (net) return net;
  const spot = [], data = new Uint16Array(size * size), roll = n => { const v = Math.sin(n) * 43758.5453; return v - Math.floor(v); }, wrap = n => (n + cells * 2) % cells;
  for (let i = 0; i < cells * cells; i++) spot.push([.08 + .84 * roll(i * 127.1 + 3.1), .08 + .84 * roll(i * 311.7 + 7.7)]);
  const near = new Float64Array(50);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const px = x / size * cells, py = y / size * cells, cx = Math.floor(px), cy = Math.floor(py); let best = 9, home = 0;
    for (let j = -2, k = 0; j <= 2; j++) for (let i = -2; i <= 2; i++, k += 2) {
      const s = spot[wrap(cx + i) + cells * wrap(cy + j)], dx = near[k] = cx + i + s[0] - px, dy = near[k + 1] = cy + j + s[1] - py, d = dx * dx + dy * dy;
      if (d < best) { best = d; home = k; }
    }
    const hx = near[home], hy = near[home + 1]; let edge = 9;
    for (let k = 0; k < 50; k += 2) { if (k === home) continue; const ax = near[k] - hx, ay = near[k + 1] - hy, d = ((hx + near[k]) * ax + (hy + near[k + 1]) * ay) / (2 * Math.sqrt(ax * ax + ay * ay)); if (d < edge) edge = d; }
    data[y * size + x] = T.DataUtils.toHalfFloat(max(0, edge * 2));
  }
  net = new T.DataTexture(data, size, size, T.RedFormat, T.HalfFloatType);
  net.wrapS = net.wrapT = T.RepeatWrapping; net.magFilter = T.LinearFilter; net.minFilter = T.LinearMipmapLinearFilter; net.generateMipmaps = true; net.needsUpdate = true;
  return net;
}
// Teach a material to show damage. It stays as new until it is dressed.
export function wearable(material, stuff) {
  const { core, lip, grain, web, dent } = looks[stuff], before = material.onBeforeCompile;
  const own = material.wear = { harm: { value: 0 }, marks: { value: none }, wearCore: { value: new T.Color(core) }, wearLip: { value: new T.Color(lip) }, wearGrain: { value: new T.Vector2(...grain) }, wearNet: { value: crackNet() }, wearKind: { value: new T.Vector2(web, dent) } };
  material.onBeforeCompile = (shader, renderer) => {
    before?.call(material, shader, renderer);
    Object.assign(shader.uniforms, own);
    shader.vertexShader = vertexHead + shader.vertexShader.replace("#include <begin_vertex>", vertexBody);
    shader.fragmentShader = pixelHead + shader.fragmentShader.replace("#include <map_fragment>", pixelBody);
  };
  return material;
}
// Put one piece's damage on a material, or take it off again.
export function dress(material, wear) {
  material.wear.harm.value = wear?.shown ?? 0;
  material.wear.marks.value = wear?.marks ?? none;
}

export const newWear = () => ({ harm: 0, shown: 0, marks: none.map(v => v.clone()), goal: new Array(MARKS).fill(0) });
// One more hit: at in the piece's own space, share is how much of it went.
export function addMark(wear, at, share, harm) {
  wear.harm = max(wear.harm, min(1, harm));
  let slot = -1, best = Infinity;
  for (let i = 0; i < MARKS; i++) { const d = wear.goal[i] ? hypot(wear.marks[i].x - at.x, wear.marks[i].y - at.y, wear.marks[i].z - at.z) : .42; if (d < best) { best = d; slot = i; } }
  const m = wear.marks[slot];
  if (!wear.goal[slot]) m.set(at.x, at.y, at.z, 0);
  wear.goal[slot] = min(1, wear.goal[slot] + .22 + .75 * share);
}
// Damage spreads over a moment instead of popping up. False once it is done.
export function spread(wear, dt) {
  const k = 1 - Math.exp(-7 * dt); let left = Math.abs(wear.harm - wear.shown);
  wear.shown += (wear.harm - wear.shown) * k;
  wear.goal.forEach((g, i) => { const m = wear.marks[i]; left = max(left, Math.abs(g - m.w)); m.w += (g - m.w) * k; });
  if (left > .004) return true;
  wear.shown = wear.harm; wear.goal.forEach((g, i) => { wear.marks[i].w = g; });
  return false;
}
