// Turns a character's parts into one model that hangs on the game's skeleton, with
// two painted pictures: colour (shade, folds, stitches, wear) and bumps.
import { T } from "../forge/shapes.mjs";
const V = T.Vector3, SIZE = 4096;
export const kinds = { cloth: 0, leather: 1, metal: 2, plastic: 3, skin: 4, knit: 5, fur: 6, hair: 7, denim: 8, rubber: 9, glow: 10, eye: 11, bone: 12, wood: 13, stone: 14, glass: 15, plush: 16 };
const bins = { metal: "shine", leather: "gloss", plastic: "gloss", eye: "gloss", glow: "glow", glass: "glass" };
const hex = (h) => new V(...[1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255));
const vert = `attribute vec3 rim;attribute vec2 spot,tag;varying vec3 P,N,R;varying vec2 S,G;void main(){P=position;N=normal;R=rim;S=spot;G=tag;gl_Position=vec4(spot*2.-1.,0.,1.);}`;
// How each material is painted. Only the one in use is compiled, which keeps it quick.
const coats = {
  0: `{vec2 k=flat_*2100.;col=c*(.90+.12*big)*(.955+.09*sin(k.x)*sin(k.y));col+=e*.05;}`,
  1: `{float g=ns(q*330.)*.6+ns(q*700.)*.4;float cr=ns(q*vec3(34.,22.,34.)+2.*ns(q*20.));h+=g*.00022+cr*.0016*amt;col=c*(.84+.20*big+.07*g);float wr=clamp(e*1.1+smoothstep(.55,.72,fine*.6+big*.5)*.35*wear,0.,1.);col=mix(col,c*1.35+.07,wr*wear*.75);}`,
  2: `{float st=ns(vec3(flat_.x*40.,flat_.y*700.,1.));col=c*(.80+.12*st+.16*big);col*=.80+.34*up;float ch=smoothstep(.62,.68,fine*.75+(1.-smoothstep(0.,rimW*3.,edge))*.34)*wear;col=mix(col,mix(c2,c*1.4+.12,.5),ch*.6);col+=e*.14;col=mix(col,col*vec3(.74,.62,.52),smoothstep(.58,.75,fb(q*17.))*.35*wear);h-=ch*.0002;}`,
  3: `{col=c*(.92+.12*big);col+=e*.10;float ch=smoothstep(.66,.70,fine*.75+(1.-smoothstep(0.,rimW*3.,edge))*.34)*wear;col=mix(col,c2,ch*.7);}`,
  4: `{col=c*(.97+.06*big);float por=ns(q*620.);col*=.975+.04*por;h+=por*.00005;}`,
  5: `{vec2 k=flat_*scale;float v=abs(fract(k.x)-.5);float s=fract(k.y*1.15+v*1.1);float kn=sin(s*3.1416)*(1.-smoothstep(.34,.5,v));h+=kn*.0011;col=c*(.70+.36*kn+.10*big);}`,
  6: `{vec3 w=q*vec3(230.,46.,230.)+3.*vec3(ns(q*30.),0.,ns(q*30.+4.));float s=ns(w)*.6+ns(w*2.1)*.4;h+=s*.0026*amt;col=mix(c*.70,c*1.14,s);col*=.88+.22*big;}`,
  7: `{float s=ns(vec3(G.x*scale,G.y*3.+seed.x,seed.y))*.6+ns(vec3(G.x*scale*2.6,G.y*5.,seed.z))*.4;h+=s*.0016*amt;col=mix(c*.62,c*1.20,smoothstep(.2,.85,s));col=mix(col,c2,smoothstep(.25,1.,G.y)*c3.x);col+=.10*pow(s,3.)*c;}`,
  8: `{float d=sin((flat_.x+flat_.y)*2400.);col=c*(.86+.16*big+.06*d);float f=smoothstep(.35,.9,fold)*.5+e*.8+smoothstep(.55,.75,fb(q*11.))*.35;col=mix(col,c2,clamp(f,0.,1.)*.42);}`,
  9: `{col=c*(.90+.14*big+.05*ns(q*300.));col+=e*.05;}`,
  12: `{col=c*(.90+.14*big);float cr=smoothstep(.03,.0,abs(fb(q*12.)-.5));col*=1.-cr*.16;col=mix(col,c2,smoothstep(.55,.8,fb(q*9.))*.4);col+=e*.07;h+=fine*.0006;}`,
  13: `{float w=fb(q*vec3(16.,2.2,16.));float g=sin(p.x*300.+w*34.);col=mix(c*.7,c*1.2,.5+.5*g*.7);h+=g*.0003;col+=e*.09;}`,
  14: `{float r=fb(q*22.);h+=r*.006*amt+fine*.0012;col=c*(.62+.62*r);col=mix(col,c2,smoothstep(.6,.8,fb(q*9.)));col+=e*.08;}`,
  16: `{float f=ns(q*vec3(420.));h+=f*.0008;col=c*(.80+.24*f+.10*big);}`,
};
const folded = [0, 1, 5, 8, 16];
const frag = (kind, code) => `precision highp float;varying vec3 P,N,R;varying vec2 S,G;
uniform int mode;uniform vec3 c,c2,c3,seed;uniform float amt,scale,wear,rimW,art,dens;uniform sampler2D shade,artF,artB;uniform vec4 frame;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3+1.)*.08;}
float tri(float x){return abs(fract(x)-.5)*2.;}
float ln(float x,float w){return 1.-smoothstep(w*.7,w,abs(x));}
float inside(float x,float a,float b){return smoothstep(a-.0008,a+.0008,x)*(1.-smoothstep(b-.0008,b+.0008,x));}
float ridge(vec3 p){return pow(1.-abs(ns(p)*2.-1.),1.6);}
float sky(){vec2 s=texture2D(shade,S).rg;return s.g<.02?.7:clamp(s.r/s.g,0.,1.);}
void main(){vec3 n=normalize(N),p=P,q=P+seed;float ao=sky(),edge=min(R.x,min(R.y,R.z)),big=fb(q*7.),fine=fb(q*60.),h=0.,up=n.y*.5+.5,fold=0.,e=1.-smoothstep(0.,rimW*(.4+1.2*ns(q*90.)),edge),front=step(0.,p.z),ax=abs(p.x),shine=0.;vec3 col=c;
 vec3 a=abs(n);vec2 flat_=a.x>a.y&&a.x>a.z?p.zy:a.y>a.z?p.xz:p.xy;
 ${folded.includes(kind) ? `{vec3 w=q+.045*vec3(ns(q*8.),ns(q*8.+5.),ns(q*8.+9.));fold=ridge(w*vec3(15.,10.,15.))*.65+ridge(w*vec3(31.,17.,31.)+3.)*.35;h+=fold*${kind === 1 ? ".0022" : ".0036"}*amt;}` : ""}
 ${coats[kind] || ""}
 vec3 base=col;
 ${code}
 vec4 k=vec4(0.);if(art>.5){vec2 u=(p.xy-frame.xy)/frame.zw;k=n.z>0.?texture2D(artF,u):texture2D(artB,u);k*=smoothstep(.12,.3,abs(n.z));if(k.a>.004)col=mix(col,k.rgb/k.a*(.90+.14*big)*(1.-.10*fold),k.a*(1.-.45*wear*smoothstep(.60,.70,fine)));}
 float hx=dFdx(h),hy=dFdy(h);
 if(mode==1){vec2 s=clamp(vec2(hx,hy)*dens,-1.3,1.3);vec3 m=normalize(vec3(-s.x,s.y,1.));gl_FragColor=vec4(m*.5+.5,1.);return;}
 vec3 sx=dFdx(P),sy=dFdy(P),r1=cross(sy,n),r2=cross(n,sx);float det=dot(sx,r1);vec3 nb=normalize(abs(det)*n-sign(det)*(hx*r1+hy*r2)+1e-12*n);
 ${kind === 10 || kind === 11 ? "" : `{float dn=nb.y-n.y;col*=.88+.20*up;col*=1.+clamp(dn,-.6,.6)*.85;${[0, 1, 5, 8].includes(kind) ? "col*=mix(1.,mix(.84,1.08,fold),amt*.8);" : ""}
  float k2=${kind === 4 ? ".62" : kind === 2 ? ".34" : ".30"};vec3 warm=${kind === 4 ? "vec3(1.05,.70,.62)" : "vec3(.92,.86,.92)"};col=mix(col*warm,col,smoothstep(.1,.8,ao));col*=mix(k2,1.05,pow(ao,.9));}`}
 gl_FragColor=vec4(clamp(col,0.,1.),1.);}`;

// Weld a part, give it smooth weighted normals and measure how far each point
// is from a sharp outer edge.
function prepare(part) {
  let g = part.geo; g = g.index ? g.toNonIndexed() : g.clone(); const p = g.attributes.position.array; let tris = p.length / 9;
  let vol = 0; for (let i = 0; i < p.length; i += 9) vol += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  if (vol < 0 && !part.o.open) for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
  const tag = g.attributes.tag, tags = [];
  const ids = new Map(), id = [], pts = [], faces = [], norms = [], areas = [], keep = [];
  for (let i = 0; i < p.length; i += 3) { const key = [p[i], p[i + 1], p[i + 2]].map((v) => Math.round(v * 2e4)).join(); if (!ids.has(key)) { ids.set(key, pts.length); pts.push(new V(p[i], p[i + 1], p[i + 2])); tags.push(tag ? [tag.getX(i / 3), tag.getY(i / 3)] : [0, 0]); } id.push(ids.get(key)); }
  const a = new V(), b = new V();
  for (let t = 0; t < tris; t++) { const f = id.slice(t * 3, t * 3 + 3); if (f[0] === f[1] || f[1] === f[2] || f[0] === f[2]) continue; const n = a.subVectors(pts[f[1]], pts[f[0]]).cross(b.subVectors(pts[f[2]], pts[f[0]])).clone(), s = n.length(); if (s < 1e-10) continue; faces.push(f); norms.push(n.divideScalar(s)); areas.push(s); }
  const edges = new Map(), at = pts.map(() => []);
  faces.forEach((f, t) => f.forEach((v, k) => { at[v].push(t); const w = f[(k + 1) % 3], key = v < w ? v + "_" + w : w + "_" + v; (edges.get(key) || edges.set(key, []).get(key)).push([t, f[(k + 2) % 3]]); }));
  const crease = cos((part.o.crease ?? 52)), sharpAt = cos(27);
  function cos(d) { return Math.cos(d * Math.PI / 180); }
  const normals = faces.map((f, t) => f.map((v) => { const n = new V(); for (const o of at[v]) if (norms[o].dot(norms[t]) > crease) n.addScaledVector(norms[o], areas[o]); return n.normalize(); }));
  const near = faces.map(() => []), rims = faces.map((f, t) => {
    const d = [[9, 9, 9], [9, 9, 9], [9, 9, 9]];
    f.forEach((v, k) => { const w = f[(k + 1) % 3], opp = f[(k + 2) % 3], list = edges.get(v < w ? v + "_" + w : w + "_" + v); for (const [o] of list) if (o !== t) near[t].push(o);
      const other = list.find(([o]) => o !== t); if (!other) return; const out = a.subVectors(pts[other[1]], pts[v]).dot(norms[t]);
      if (norms[other[0]].dot(norms[t]) < sharpAt && out < 0) { const len = b.subVectors(pts[w], pts[v]).length(), h = areas[t] / len; d[k][k] = 0; d[(k + 1) % 3][k] = 0; d[(k + 2) % 3][k] = h; } });
    return d; });
  // Charts: neighbours that face the same way.
  const axis = norms.map((n) => { const q = [n.x * 1.12, -n.x * 1.12, n.y, -n.y, n.z * .96, -n.z * .96]; return q.indexOf(Math.max(...q)); });
  // Straighten the borders: a triangle joins its neighbours when it nearly faces their way.
  const lean = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].map(([k, s]) => (n) => n.getComponent(k) * s);
  for (let i = 0; i < 8; i++) faces.forEach((_, t) => { if (near[t].length < 2) return; const n = near[t].map((o) => axis[o]); for (const a of n) if (a !== axis[t] && n.filter((b) => b === a).length > n.length / 2 && lean[a](norms[t]) > .38) { axis[t] = a; break; } });
  const chart = faces.map(() => -1), charts = [];
  faces.forEach((_, t) => { if (chart[t] >= 0) return; const c = { part, axis: axis[t], tris: [] }, todo = [t]; chart[t] = charts.length; while (todo.length) { const q = todo.pop(); c.tris.push(q); for (const o of near[q]) if (chart[o] < 0 && axis[o] === axis[t]) { chart[o] = charts.length; todo.push(o); } } charts.push(c); });
  return { part, pts, tags, at, faces, normals, rims, charts };
}
const flat = [(p) => [p.z, p.y], (p) => [-p.z, p.y], (p) => [p.z, p.x], (p) => [p.z, -p.x], (p) => [p.x, p.y], (p) => [-p.x, p.y]];
function pack(charts, size) {
  const pad = 7; charts.sort((a, b) => b.h - a.h || b.w - a.w);
  const place = (s) => {
    let sky = [[0, 0, size]];
    for (const c of charts) {
      const w = Math.ceil(c.w * s * c.k) + pad * 2, h = Math.ceil(c.h * s * c.k) + pad * 2; let best;
      for (let i = 0; i < sky.length; i++) { const x = sky[i][0]; if (x + w > size) break; let y = 0, left = w, j = i; while (left > 0) { y = Math.max(y, sky[j][1]); left -= sky[j][2] - (j === i ? x - sky[j][0] : 0); j++; } if (y + h <= size && (!best || y < best[1])) best = [x, y]; }
      if (!best) return false; [c.x, c.y] = best; c.s = s * c.k;
      const next = []; for (const [x, y, l] of sky) { const e = x + l; if (e <= c.x || x >= c.x + w) next.push([x, y, l]); else { if (x < c.x) next.push([x, y, c.x - x]); if (e > c.x + w) next.push([c.x + w, y, e - c.x - w]); } }
      next.push([c.x, c.y + h, w]); sky = next.sort((a, b) => a[0] - b[0]);
    }
    return true;
  };
  let lo = 50, hi = 6000; for (let i = 0; i < 15; i++) { const m = (lo + hi) / 2; place(m) ? lo = m : hi = m; } place(lo); return lo;
}

const gl = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); gl.setPixelRatio(1); gl.outputColorSpace = T.LinearSRGBColorSpace;
// To remake a character: serve this folder next to the site, call bake(recipe) in a
// browser and save `file` as Public/stride/shop/<id>.glb.
export async function bake(recipe, { size = 2048, bumps = 1024, quality = .84 } = {}) {
  const parts = [], add = (m, geo, weigh, o = {}) => { if (!m || !geo || !weigh) throw new Error("missing part " + parts.length); parts.push({ m, geo, weigh, o: { ...m.o, ...o } }); };
  const times = {}; let clock = performance.now(); const lap = (k) => { const n = performance.now(); times[k] = (times[k] || 0) + Math.round(n - clock); clock = n; };
  await recipe.make(add); lap("make");
  const all = new T.Box3(); for (const p of parts) { p.geo.computeBoundingBox(); all.union(p.geo.boundingBox); }
  const ready = parts.map(prepare); lap("weld"); const seen = await visible(ready, all); lap("see"); let charts = [];
  ready.forEach((r) => r.charts.forEach((c) => { c.tris = c.tris.filter((t) => seen.has(r.first + t)); if (!c.tris.length) return; c.r = r; const f = flat[c.axis]; let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const t of c.tris) for (const v of r.faces[t]) { const [x, y] = f(r.pts[v]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } c.x0 = x0; c.y0 = y0; c.w = x1 - x0; c.h = y1 - y0; c.k = r.part.o.sharp ?? 1; if (c.w > c.h) { c.turn = true; [c.w, c.h] = [c.h, c.w]; } charts.push(c); }));
  const density = pack(charts, SIZE); lap("pack"); const scene = new T.Scene(), out = {}, shadeRT = new T.WebGLRenderTarget(2048, 2048, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const frame = new T.Vector4(-.4, .1, .8, 1.7), art = [recipe.front, recipe.back].map((d, i) => drawArt(d, frame, i ? -1 : 1)), joints = [];
  let seedN = 0;
  for (const r of ready) {
    const mine = charts.filter((c) => c.r === r); if (!mine.length) continue;
    const { m, o } = r.part, pos = [], nor = [], rim = [], spot = [], tag = [], bin = out[bins[m.kind] || "soft"] ||= { v: [], i: [] }, hung = [];
    const hang = (v) => hung[v] ||= weights(r.part.weigh(r.pts[v]), joints);
    for (const c of mine) { const f = flat[c.axis], made = new Map(); for (const t of c.tris) r.faces[t].forEach((v, k) => {
      const p = r.pts[v], n = r.normals[t][k]; let [x, y] = f(p); x -= c.x0; y -= c.y0; if (c.turn) [x, y] = [y, x]; const u = (c.x + 7 + x * c.s) / SIZE, w = (c.y + 7 + y * c.s) / SIZE;
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); rim.push(...r.rims[t][k]); spot.push(u, w); tag.push(...r.tags[v]);
      const key = v + "|" + [n.x, n.y, n.z].map((q) => Math.round(q * 60)).join(); if (!made.has(key)) { made.set(key, bin.v.length); bin.v.push([p.x, p.y - 1, p.z, n.x, n.y, n.z, u, w, ...hang(v)]); } bin.i.push(made.get(key));
    }); }
    const g = new T.BufferGeometry(); for (const [k, a, s] of [["position", pos, 3], ["normal", nor, 3], ["rim", rim, 3], ["spot", spot, 2], ["tag", tag, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s));
    seedN = (seedN * 7 + 3) % 97;
    const U = { mode: 0, c: hex(o.c || m.c), c2: hex(m.c2 || "#8a8d94"), c3: new V(m.dip ?? 0, 0, 0), seed: new V(seedN * .37, seedN * .11, seedN * .23), amt: o.amt ?? 1, scale: o.scale ?? (m.kind === "knit" ? 190 : 24), wear: o.wear ?? .5, rimW: o.rim ?? .005, art: o.art ? 1 : 0, dens: density * (o.sharp ?? 1), shade: shadeRT.texture, artF: art[0], artB: art[1], frame };
    const mat = new T.ShaderMaterial({ vertexShader: vert, fragmentShader: frag(kinds[m.kind], [m.code, r.part.o.code].filter((x, i, l) => x && l.indexOf(x) === i).join("\n")), side: T.DoubleSide, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(U).map(([k, value]) => [k, { value }])) });
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.userData.bake = mat; scene.add(mesh);
  }
  lap("mesh"); shadows(scene, ready, all, shadeRT); lap("shade");
  for (const m of scene.children) m.material = m.userData.bake;
  // Let the graphics card build all the paint programs side by side first.
  await gl.compileAsync(scene, new T.Camera()); lap("compile");
  const paint = async (mode, S, q) => {
    const rt = new T.WebGLRenderTarget(SIZE, SIZE, { type: T.UnsignedByteType }), eye = new T.Camera(); for (const m of scene.children) m.material.uniforms.mode.value = mode;
    gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, eye); const px = new Uint8Array(SIZE * SIZE * 4); gl.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, px); gl.setRenderTarget(null); rt.dispose(); spread(px, SIZE, 7); lap("paint");
    const big = document.createElement("canvas"); big.width = big.height = SIZE; big.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(px.buffer), SIZE, SIZE), 0, 0);
    const pic = document.createElement("canvas"); pic.width = pic.height = S; const x = pic.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(big, 0, 0, S, S);
    // Fill what is left with nearby colour, so nothing dark creeps in from a distance.
    x.globalCompositeOperation = "destination-over"; let last = big; for (let s = S / 2; s >= 8; s /= 2) { const c = document.createElement("canvas"); c.width = c.height = s; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(last, 0, 0, s, s); last = c; for (let i = 0; i < 4; i++) x.drawImage(c, 0, 0, S, S); }
    x.fillStyle = mode ? "#8080ff" : "#444"; x.fillRect(0, 0, S, S);
    return [new Uint8Array(await (await new Promise((f) => pic.toBlob(f, "image/webp", q))).arrayBuffer()), pic];
  };
  const [colour, pic] = await paint(0, size, quality), [bump, normals] = await paint(1, bumps, .8); shadeRT.dispose();
  for (const m of scene.children) { m.geometry.dispose(); m.userData.bake.dispose(); }
  lap("save"); const file = glb(out, colour, bump, joints);
  return { file, pic, normals, stats: { parts: parts.length, density: Math.round(density), tris: Object.fromEntries(Object.entries(out).map(([k, b]) => [k, b.i.length / 3])), all: Object.values(out).reduce((n, b) => n + b.i.length / 3, 0), kb: Math.round(file.length / 1024), pic: Math.round(colour.length / 1024), bump: Math.round(bump.length / 1024), charts: charts.length, times } };
}
function weights(list, joints) {
  const w = list.filter((q) => q[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4), sum = w.reduce((a, q) => a + q[1], 0) || 1, ids = [0, 0, 0, 0], amounts = [0, 0, 0, 0]; let left = 255;
  w.forEach(([name, k], i) => { let j = joints.indexOf(name); if (j < 0) j = joints.push(name) - 1; ids[i] = j; amounts[i] = Math.min(left, Math.round(k / sum * 255)); left -= amounts[i]; }); amounts[0] += left;
  return [...ids, ...amounts];
}
const around = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new V(Math.cos(a) * r, y, Math.sin(a) * r); });
function views(all, n, see) { const c = all.getCenter(new V()), r = all.getSize(new V()).length() / 2 * 1.02, cam = new T.OrthographicCamera(-r, r, r, -r, .01, r * 4); for (const d of around(n)) { cam.position.copy(c).addScaledVector(d, r * 2); cam.up.set(0, 1, 0); if (Math.abs(d.y) > .95) cam.up.set(1, 0, 0); cam.lookAt(c); cam.updateMatrixWorld(); see(cam, d); } }
// Which triangles can be seen from anywhere outside.
async function visible(ready, all) {
  const scene = new T.Scene(), S = 1024, rt = new T.WebGLRenderTarget(S, S, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), pos = [], code = []; let n = 0;
  for (const r of ready) { r.first = n; for (const f of r.faces) { n++; if (r.part.m.kind === "glass") continue; for (const v of f) { pos.push(...r.pts[v].toArray()); code.push((n & 255) / 255, (n >> 8 & 255) / 255, (n >> 16 & 255) / 255); } } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("code", new T.Float32BufferAttribute(code, 3));
  scene.add(new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: "attribute vec3 code;varying vec3 k;void main(){k=code;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 k;void main(){gl_FragColor=vec4(k,1.);}" })));
  const seen = new Set(), px = new Uint8Array(S * S * 4), w = new Uint32Array(px.buffer); let last = 0;
  views(all, 60, (cam) => { gl.setRenderTarget(rt); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(rt, 0, 0, S, S, px); for (let i = 0; i < w.length; i++) { const v = w[i] & 0xffffff; if (v !== last) { last = v; if (v) seen.add(v - 1); } } });
  gl.setRenderTarget(null); rt.dispose();
  // Keep a border round what shows: clothes slide when a character moves.
  for (const r of ready) { if (r.part.m.kind === "glass") { r.faces.forEach((_, t) => seen.add(r.first + t)); continue; } let mine = new Set([...r.faces.keys()].filter((t) => seen.has(r.first + t))); for (let i = 0; i < (r.part.o.border ?? 3); i++) { const more = new Set(mine); for (const t of mine) for (const v of r.faces[t]) for (const o of r.at[v]) more.add(o); mine = more; } for (const t of mine) seen.add(r.first + t); }
  return seen;
}
// How much open sky each spot sees, added up over many directions.
function shadows(scene, ready, all, target) {
  const S = 1024, depth = new T.WebGLRenderTarget(S, S, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, type: T.FloatType }), solid = new T.Scene(), pos = [], eye = new T.Camera(), N = 150;
  for (const r of ready) if (r.part.m.kind !== "glass") for (const f of r.faces) for (const v of f) pos.push(...r.pts[v].toArray());
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); solid.add(new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: "varying float d;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);d=gl_Position.z;}", fragmentShader: "varying float d;void main(){gl_FragColor=vec4(d,0.,0.,1.);}" })));
  const sum = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { map: { value: depth.texture }, m: { value: new T.Matrix4() }, d: { value: new V() } },
    vertexShader: "attribute vec2 spot;uniform mat4 m;varying vec4 q;varying vec3 n;void main(){n=normal;q=m*vec4(position+normal*.0030,1.);gl_Position=vec4(spot*2.-1.,0.,1.);}", fragmentShader: `uniform sampler2D map;uniform vec3 d;varying vec4 q;varying vec3 n;void main(){float k=max(dot(normalize(n),d),0.);vec2 u=q.xy*.5+.5;float z=texture2D(map,u).r;gl_FragColor=vec4(k*step(q.z,z+.0030)*${(4 / N).toFixed(6)},${(1 / N).toFixed(6)},0.,1.);}` });
  for (const m of scene.children) m.material = sum;
  gl.setRenderTarget(target); gl.setClearColor(0, 0); gl.clear(); gl.autoClear = false;
  views(all, N, (cam, d) => { gl.setRenderTarget(depth); gl.setClearColor(0xffffff, 1); gl.clear(); gl.render(solid, cam); sum.uniforms.m.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); sum.uniforms.d.value.copy(d); gl.setRenderTarget(target); gl.render(scene, eye); });
  gl.autoClear = true; gl.setRenderTarget(null); depth.dispose();
}
// Pictures and words on the front and back, drawn in metres.
function drawArt(draw, f, side) {
  const c = document.createElement("canvas"); c.width = 1928; c.height = 4096; const x = c.getContext("2d");
  if (draw) { x.setTransform(c.width / f.z, 0, 0, -c.height / f.w, -f.x * c.width / f.z, c.height + f.y * c.height / f.w); x.lineCap = x.lineJoin = "round";
    draw(x, { side, text(words, cx, cy, h, color, font = "900 100px Inter,Arial,sans-serif", turn = 0) { x.save(); x.translate(cx, cy); x.rotate(turn); x.scale(side * h / 100, -h / 100); x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = color; x.fillText(words, 0, 0); x.restore(); } }); }
  const t = new T.CanvasTexture(c); t.anisotropy = 8; t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t;
}
// Grow every painted island a little so nothing bleeds at its border.
function spread(px, S, rounds) {
  const w = new Uint32Array(px.buffer); let rim = []; const nb = [1, -1, S, -S];
  for (let i = S; i < w.length - S; i++) if (!w[i]) for (const o of nb) if (w[i + o]) { rim.push(i); break; }
  for (let r = 0; r < rounds; r++) { const put = []; for (const i of rim) if (!w[i]) for (const o of nb) if (w[i + o]) { put.push(i, w[i + o]); break; } const next = []; for (let k = 0; k < put.length; k += 2) w[put[k]] = put[k + 1]; for (let k = 0; k < put.length; k += 2) for (const o of nb) { const j = put[k] + o; if (j > S && j < w.length - S && !w[j]) next.push(j); } rim = next; }
}
function glb(out, colour, bump, joints) {
  const views = [], access = [], bits = []; let size = 0;
  const put = (a, target) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); views.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...(target ? { target } : {}) }); bits.push([size, b]); size = Math.ceil((size + b.length) / 4) * 4; return views.length - 1; };
  const meshes = [];
  for (const k of ["soft", "shine", "gloss", "glow", "glass"]) { if (!out[k]?.i.length) continue; const { v, i } = out[k], n = v.length;
    const pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), uv = new Uint16Array(n * 2), jo = new Uint8Array(n * 4), we = new Uint8Array(n * 4), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
    v.forEach((q, m) => { for (let a = 0; a < 3; a++) { const w = Math.round(Math.max(-1, Math.min(1, q[a])) * 32767); pos[m * 4 + a] = w; lo[a] = Math.min(lo[a], w); hi[a] = Math.max(hi[a], w); nor[m * 4 + a] = Math.round(q[3 + a] * 127); } uv[m * 2] = Math.round(q[6] * 65535); uv[m * 2 + 1] = Math.round(q[7] * 65535); for (let a = 0; a < 4; a++) { jo[m * 4 + a] = q[8 + a]; we[m * 4 + a] = q[12 + a]; } });
    const at = access.length, strided = (a, s) => { const b = put(a, 34962); views[b].byteStride = s; return b; };
    access.push({ bufferView: strided(pos, 8), componentType: 5122, normalized: true, count: n, type: "VEC3", min: lo, max: hi }, { bufferView: strided(nor, 4), componentType: 5120, normalized: true, count: n, type: "VEC3" }, { bufferView: strided(uv, 4), componentType: 5123, normalized: true, count: n, type: "VEC2" }, { bufferView: strided(jo, 4), componentType: 5121, count: n, type: "VEC4" }, { bufferView: strided(we, 4), componentType: 5121, normalized: true, count: n, type: "VEC4" },
      { bufferView: put(n < 65536 ? new Uint16Array(i) : new Uint32Array(i), 34963), componentType: n < 65536 ? 5123 : 5125, count: i.length, type: "SCALAR" });
    meshes.push({ primitives: [{ attributes: { POSITION: at, NORMAL: at + 1, TEXCOORD_0: at + 2, JOINTS_0: at + 3, WEIGHTS_0: at + 4 }, indices: at + 5, material: meshes.length }], name: k }); }
  const images = [colour, bump].map((b) => ({ mimeType: "image/webp", bufferView: put(b) })), ext = ["KHR_mesh_quantization", "EXT_texture_webp"];
  const json = { asset: { version: "2.0", generator: "Nova people workshop" }, extensionsUsed: ext, extensionsRequired: ext, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ name: "body", children: meshes.map((_, i) => i + 1), extras: { joints } }, ...meshes.map((m, i) => ({ mesh: i, name: m.name }))], meshes,
    materials: meshes.map((m) => ({ name: m.name, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0, roughnessFactor: .8 }, ...(m.name === "glow" || m.name === "glass" ? {} : { normalTexture: { index: 1 } }) })), textures: [0, 1].map((source) => ({ sampler: 0, extensions: { EXT_texture_webp: { source } } })), images, samplers: [{ magFilter: 9729, minFilter: 9987 }], accessors: access, bufferViews: views, buffers: [{ byteLength: size }] };
  let text = new TextEncoder().encode(JSON.stringify(json)); const pad = (4 - text.length % 4) % 4, total = 12 + 8 + text.length + pad + 8 + size, file = new Uint8Array(total), d = new DataView(file.buffer);
  d.setUint32(0, 0x46546c67, true); d.setUint32(4, 2, true); d.setUint32(8, total, true); d.setUint32(12, text.length + pad, true); d.setUint32(16, 0x4e4f534a, true); file.set(text, 20); file.fill(32, 20 + text.length, 20 + text.length + pad); const o = 20 + text.length + pad; d.setUint32(o, size, true); d.setUint32(o + 4, 0x4e4942, true); for (const [at, b] of bits) file.set(b, o + 8 + at); return file;
}
