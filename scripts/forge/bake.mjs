// Turns a list of parts into one model with one painted picture: shade in the
// corners, worn edges, grain and scratches are all baked in.
import { T } from "./shapes.mjs";
const V = T.Vector3, SIZE = 2048;
const kinds = { metal: 0, paint: 1, poly: 2, wood: 3, rubber: 4, glow: 5, cloth: 6, bone: 7, skin: 8 };
const pats = { none: 0, knurl: 1, ribsZ: 2, stipple: 3, ribsY: 4, dots: 5, ribsA: 6, twist: 7, ribsX: 8 };
const hex = (h) => new V(...[1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16) / 255));
const noise = `
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.03+7.)*.27+ns(p*4.1+3.)*.15+ns(p*8.3+1.)*.08;}`;
const vert = `attribute vec3 rim;attribute vec2 spot;varying vec3 P,N,R;varying vec2 S;void main(){P=position;N=normal;R=rim;S=spot;gl_Position=vec4(spot*2.-1.,0.,1.);}`;
const frag = `precision highp float;varying vec3 P,N,R;varying vec2 S;
uniform int kind,pat,nl;uniform vec3 c,c2,seed;uniform float wear,scale,deep,art,rimW,lens,tone;uniform vec4 lines[10];uniform sampler2D shade,artL,artR;uniform vec4 frame;uniform vec4 fade;uniform vec3 fadeC;uniform float hot,face;
${noise}
float tri(float x){return abs(fract(x)-.5)*2.;}
float high(vec3 p){float h=0.;for(int i=0;i<10;i++){if(i>=nl)break;float d=abs(dot(lines[i].xyz,p)-lines[i].w);h-=1.-smoothstep(.0009,.0030,d);}
 vec3 a=abs(N);vec2 q=a.x>=a.y&&a.x>=a.z?p.zy:a.y>=a.z?p.zx:p.xy;
 if(pat==1){vec2 k=vec2(q.x+q.y,q.x-q.y)*scale;h+=min(tri(k.x),tri(k.y))*1.3;}
 else if(pat==2)h+=smoothstep(.25,.5,tri(p.z*scale))*1.1;
 else if(pat==3)h+=smoothstep(.35,.75,ns(p*scale*6.))*.9;
 else if(pat==4)h+=smoothstep(.25,.5,tri(p.y*scale))*1.1;
 else if(pat==5){vec2 k=q*scale;k.x+=.5*mod(floor(k.y),2.);h-=1.-smoothstep(.22,.34,length(fract(k)-.5));}
 else if(pat==6)h+=smoothstep(.2,.55,tri((p.x+p.y*.93)*scale*3.))*1.;
 else if(pat==7)h+=smoothstep(.1,.8,tri((p.z+p.x+p.y)*scale))*1.2;
 else if(pat==8)h+=smoothstep(.25,.5,tri(p.x*scale))*1.1;
 return h*deep;}
void main(){vec3 n=normalize(N),p=P+seed;float ao=clamp(texture2D(shade,S).r,0.,1.);
 float edge=min(R.x,min(R.y,R.z)),big=fb(p*6.),fine=fb(p*46.);vec3 col=c;
 float e=1.-smoothstep(0.,rimW*(.35+1.3*ns(p*70.)),edge);
 float lift=high(P)-high(P+vec3(0.,.0022,.0009));float dip=high(P);
 float up=n.y*.5+.5;
 if(kind==0||kind==1){
   vec3 base=kind==0?c:c2;float st=ns(vec3(p.xy*150.,p.z*7.));vec3 met=base*(.80+.24*st+.18*big);
   met*=.74+.42*smoothstep(-.5,.85,n.y);met+=.13*exp(-pow((n.y-.5)/.2,2.));met+=e*(.07+.10*length(base));
   met=mix(met,met*vec3(.80,.66,.52),smoothstep(.56,.72,fb(p*13.+4.))*.35*wear);
   col=met;
   if(kind==1){vec3 pt=c*(.80+.20*big+.05*fine);pt*=.86+.20*up;pt+=e*.085;
     float near=1.-smoothstep(0.,rimW*3.2,edge),chip=smoothstep(.60,.66,fine*.72+near*.42*wear+(1.-ao)*.0+ns(p*17.)*.16);
     chip=max(chip*wear,0.);float lip=smoothstep(.52,.60,fine*.72+near*.42*wear+ns(p*17.)*.16)*wear;
     pt=mix(pt,pt*.72,lip*.6);col=mix(pt,met,clamp(chip,0.,1.));}
 }else if(kind==2){col=c*(.90+.16*big+.08*ns(p*230.));col*=.84+.24*up;col+=e*.075;}
 else if(kind==3){vec3 q=vec3(p.xy*vec2(9.,9.),p.z*1.1);float w=fb(q);float g=sin((p.y*1.2+p.x*.5)*62.+w*17.);float por=smoothstep(.60,.78,ns(vec3(p.xy*170.,p.z*8.)));
   col=mix(c*.66,c*1.24,.5+.5*g*.72);col=mix(col,c2,smoothstep(.5,.8,w)*.35);col*=1.-por*.30;col*=.86+.22*up;col+=e*vec3(.13,.10,.06);}
 else if(kind==4){col=c*(.84+.22*fine+.1*ns(p*260.));col*=.85+.22*up;col+=e*.05;}
 else if(kind==5){col=c*(.93+.10*big);col=mix(col,vec3(1.),.35*smoothstep(.55,.8,fb(p*20.)));}
 else if(kind==6){vec2 k=(abs(n.x)>.6?p.zy:p.zx+p.yy)*260.;float wv=.5+.5*sin(k.x)*sin(k.y);col=c*(.80+.20*wv+.16*big);col*=.86+.2*up;}
 else if(kind==7){col=c*(.93+.09*big);float cr=smoothstep(.035,.0,abs(fb(p*9.)-.5))*.10;col*=1.-cr;col*=.88+.16*up;col+=e*.05;}
 else {col=mix(c,c2,smoothstep(.35,.7,fb(p*5.)));col*=.92+.14*fine;col*=.84+.24*up;col+=e*.03;}
 if(fade.w!=0.){float f=smoothstep(0.,1.,dot(fade.xyz,P)/fade.w+hot);col=mix(col,fadeC*(.85+.3*big),clamp(f,0.,1.));}
 if(lens>.5){float r=length((P-vec3(0.,0.,0.)).xy);col=mix(c*.35,c,smoothstep(-.6,.9,n.y+n.x*.5))+.30*smoothstep(.72,.78,sin((P.x+P.y)*70.)*.5+.5)*.5;}
 if(art>.5&&(face>.5?abs(n.z):abs(n.x))>.55){vec2 u=((face>.5?P.xy:P.zy)-frame.xy)/frame.zw;vec4 k=(face>.5?-n.z:n.x)>0.?texture2D(artR,u):texture2D(artL,u);float worn=art>1.5?1.:1.-.4*smoothstep(.66,.74,fine+.06*wear);col=mix(col,k.a>.001?k.rgb/k.a*(.86+.24*big):col,k.a*worn);}
 col*=1.+clamp(lift,-1.,1.)*.42;col*=1.+min(dip,0.)*.42;
 if(kind<4&&wear>0.){vec3 q=vec3(p.z*4.+p.y*11.,p.y*150.-p.z*47.,p.x*3.);float s=smoothstep(.83,.87,ns(q))*smoothstep(.5,.7,ns(p*9.));col+=s*.10*wear;}
 if(kind!=5){float a=pow(ao,.85);col=mix(col*vec3(.86,.80,.80),col,smoothstep(.1,.75,ao+.25*(fine-.5)));col*=mix(.24,1.06,a);}
 gl_FragColor=vec4(clamp(col*tone,0.,1.),1.);}`;

// Weld a part, give it smooth weighted normals and measure how far each point
// is from a sharp outer edge.
function prepare(part) {
  let g = part.geo; g = g.index ? g.toNonIndexed() : g.clone(); const p = g.attributes.position.array; let tris = p.length / 9;
  let vol = 0; for (let i = 0; i < p.length; i += 9) vol += p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) - p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) + p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  if (vol < 0 && !part.o.open) for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
  const ids = new Map(), id = [], pts = [], faces = [], norms = [], areas = [], keep = [];
  for (let i = 0; i < p.length; i += 3) { const key = [p[i], p[i + 1], p[i + 2]].map((v) => Math.round(v * 2e4)).join(); if (!ids.has(key)) { ids.set(key, pts.length); pts.push(new V(p[i], p[i + 1], p[i + 2])); } id.push(ids.get(key)); }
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
  const axis = norms.map((n) => { const q = [n.x * 1.12, -n.x * 1.12, n.y, -n.y, n.z * .96, -n.z * .96]; return q.indexOf(Math.max(...q)); }), chart = faces.map(() => -1), charts = [];
  faces.forEach((_, t) => { if (chart[t] >= 0) return; const c = { part, axis: axis[t], tris: [] }, todo = [t]; chart[t] = charts.length; while (todo.length) { const q = todo.pop(); c.tris.push(q); for (const o of near[q]) if (chart[o] < 0 && axis[o] === axis[t]) { chart[o] = charts.length; todo.push(o); } } charts.push(c); });
  return { part, pts, faces, normals, rims, charts };
}
const flat = [(p) => [p.z, p.y], (p) => [-p.z, p.y], (p) => [p.z, p.x], (p) => [p.z, -p.x], (p) => [p.x, p.y], (p) => [-p.x, p.y]];
function pack(charts, size) {
  const pad = 5; charts.sort((a, b) => b.h - a.h || b.w - a.w);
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
// To remake a model (recipes.mjs, arsenal.mjs and goods.mjs): serve this folder next to the site, call bake(recipe) in a
// browser and save `file` as Public/stride/gear/<id>.glb. Wares use { keep: true }.
export async function bake(recipe, { size = 1024, keep = false, quality = .86 } = {}) {
  const parts = [], add = (m, geo, o = {}) => { if (!m || !geo) throw new Error("missing part " + parts.length); parts.push({ m, geo, o: { ...m.o, ...o } }); };
  recipe.make(add);
  // Guns end up one unit long around their own middle.
  const all = new T.Box3(); for (const p of parts) { p.geo.computeBoundingBox(); all.union(p.geo.boundingBox); }
  const mid = keep ? new V() : all.getCenter(new V()), len = keep ? 1 : all.max.z - all.min.z, ready = parts.map(prepare);
  const seen = await visible(ready, all); let charts = [];
  ready.forEach((r) => r.charts.forEach((c) => { if (!c.tris.some((t) => seen.has(r.first + t))) return; c.r = r; const f = flat[c.axis]; let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const t of c.tris) for (const v of r.faces[t]) { const [x, y] = f(r.pts[v]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } Object.assign(c, { x0, y0, w: x1 - x0, h: y1 - y0, k: r.part.o.dense ?? (c.axis === 3 ? .72 : 1) }); if (c.h > c.w) { c.turn = true; [c.w, c.h] = [c.h, c.w]; } charts.push(c); }));
  const density = pack(charts, SIZE), scene = new T.Scene(), out = { solid: { v: [], i: [] }, glow: { v: [], i: [] } }, shadeRT = new T.WebGLRenderTarget(SIZE, SIZE, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const frame = keep ? new T.Vector4(-.8, -.8, 1.6, 1.6) : new T.Vector4(all.min.z, all.min.y, all.max.z - all.min.z, all.max.y - all.min.y), art = [1, -1].map((s) => drawArt(recipe.art, frame, s));
  let seedN = 0;
  for (const r of ready) {
    const mine = charts.filter((c) => c.r === r); if (!mine.length) continue;
    const pos = [], nor = [], rim = [], spot = [], bin = out[r.part.m.kind === "glow" ? "glow" : "solid"];
    for (const c of mine) { const f = flat[c.axis], made = new Map(); for (const t of c.tris) r.faces[t].forEach((v, k) => {
      const p = r.pts[v], n = r.normals[t][k]; let [x, y] = f(p); x -= c.x0; y -= c.y0; if (c.turn) [x, y] = [y, x]; const u = (c.x + 5 + x * c.s) / SIZE, w = (c.y + 5 + y * c.s) / SIZE;
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); rim.push(...r.rims[t][k]); spot.push(u, w);
      const key = v + "|" + [n.x, n.y, n.z].map((q) => Math.round(q * 60)).join(); if (!made.has(key)) { made.set(key, bin.v.length); bin.v.push([(p.x - mid.x) / len, (p.y - mid.y) / len, (p.z - mid.z) / len, n.x, n.y, n.z, u, w]); } bin.i.push(made.get(key));
    }); }
    const g = new T.BufferGeometry(); for (const [k, a, s] of [["position", pos, 3], ["normal", nor, 3], ["rim", rim, 3], ["spot", spot, 2]]) g.setAttribute(k, new T.Float32BufferAttribute(a, s));
    const { m, o } = r.part, lines = (o.lines || []).map(([ax, at]) => ax === "z" ? new T.Vector4(0, 0, 1, at) : ax === "y" ? new T.Vector4(0, 1, 0, at) : ax === "x" ? new T.Vector4(1, 0, 0, at) : new T.Vector4(...ax, at)), n = lines.length; while (lines.length < 10) lines.push(new T.Vector4());
    seedN = (seedN * 7 + 3) % 97;
    const mat = new T.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, side: T.DoubleSide, depthTest: false, depthWrite: false, uniforms: { kind: { value: kinds[m.kind] }, pat: { value: pats[o.pat || "none"] }, nl: { value: n }, lines: { value: lines }, c: { value: hex(m.c) }, c2: { value: hex(m.c2 || "#7d8187") }, seed: { value: new V(seedN * .37, seedN * .11, o.flow ?? seedN * .23) }, wear: { value: o.wear ?? .6 }, scale: { value: o.scale ?? 60 }, deep: { value: o.deep ?? 1 }, art: { value: o.art ? +o.art : 0 }, rimW: { value: o.rim ?? .006 }, lens: { value: o.lens ? 1 : 0 }, tone: { value: o.tone ?? 1 }, shade: { value: shadeRT.texture }, artR: { value: art[0] }, artL: { value: art[1] }, frame: { value: frame }, fade: { value: new T.Vector4(...(o.fade || [0, 0, 0, 0])) }, fadeC: { value: hex(o.fadeC || "#000000") }, hot: { value: o.hot || 0 }, face: { value: o.face ? 1 : 0 } } });
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.userData.bake = mat; scene.add(mesh);
  }
  shadows(scene, ready, all, shadeRT);
  const rt = new T.WebGLRenderTarget(SIZE, SIZE, { type: T.UnsignedByteType }), eye = new T.Camera(); for (const m of scene.children) m.material = m.userData.bake;
  gl.setRenderTarget(rt); gl.setClearColor(0, 0); gl.clear(); gl.render(scene, eye); const px = new Uint8Array(SIZE * SIZE * 4); gl.readRenderTargetPixels(rt, 0, 0, SIZE, SIZE, px); gl.setRenderTarget(null);
  spread(px, SIZE, 6);
  const big = document.createElement("canvas"); big.width = big.height = SIZE; big.getContext("2d").putImageData(new ImageData(new Uint8ClampedArray(px.buffer), SIZE, SIZE), 0, 0);
  const pic = document.createElement("canvas"); pic.width = pic.height = size; const x = pic.getContext("2d"); x.imageSmoothingQuality = "high"; x.fillStyle = "#333"; x.fillRect(0, 0, size, size); x.drawImage(big, 0, 0, size, size);
  const blob = await new Promise((f) => pic.toBlob(f, "image/webp", quality)); rt.dispose(); shadeRT.dispose();
  const file = glb(out, new Uint8Array(await blob.arrayBuffer()));
  return { file, pic, stats: { parts: parts.length, charts: charts.length, density: Math.round(density), tris: (out.solid.i.length + out.glow.i.length) / 3, verts: out.solid.v.length + out.glow.v.length, kb: Math.round(file.length / 1024), pic: Math.round(blob.size / 1024) } };
}
const around = (n) => Array.from({ length: n }, (_, i) => { const y = 1 - (i + .5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new V(Math.cos(a) * r, y, Math.sin(a) * r); });
function views(all, n, see) { const c = all.getCenter(new V()), r = all.getSize(new V()).length() / 2 * 1.02, cam = new T.OrthographicCamera(-r, r, r, -r, .01, r * 4); for (const d of around(n)) { cam.position.copy(c).addScaledVector(d, r * 2); cam.up.set(0, 1, 0); if (Math.abs(d.y) > .95) cam.up.set(1, 0, 0); cam.lookAt(c); cam.updateMatrixWorld(); see(cam, d); } }
// Which triangles can be seen from anywhere outside.
async function visible(ready, all) {
  const scene = new T.Scene(), S = 1024, rt = new T.WebGLRenderTarget(S, S, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), pos = [], code = []; let n = 0;
  for (const r of ready) { r.first = n; for (const f of r.faces) { n++; for (const v of f) { pos.push(...r.pts[v].toArray()); code.push((n & 255) / 255, (n >> 8 & 255) / 255, (n >> 16 & 255) / 255); } } }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("code", new T.Float32BufferAttribute(code, 3));
  scene.add(new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: "attribute vec3 code;varying vec3 k;void main(){k=code;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 k;void main(){gl_FragColor=vec4(k,1.);}" })));
  const seen = new Set(), px = new Uint8Array(S * S * 4), w = new Uint32Array(px.buffer); let last = 0;
  views(all, 44, (cam) => { gl.setRenderTarget(rt); gl.setClearColor(0, 1); gl.clear(); gl.render(scene, cam); gl.readRenderTargetPixels(rt, 0, 0, S, S, px); for (let i = 0; i < w.length; i++) { const v = w[i] & 0xffffff; if (v !== last) { last = v; if (v) seen.add(v - 1); } } });
  gl.setRenderTarget(null); rt.dispose(); return seen;
}
// How much open sky each spot sees, added up over many directions.
function shadows(scene, ready, all, target) {
  const S = 1024, depth = new T.WebGLRenderTarget(S, S, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, type: T.FloatType }), solid = new T.Scene(), pos = [], eye = new T.Camera(), N = 150;
  for (const r of ready) for (const f of r.faces) for (const v of f) pos.push(...r.pts[v].toArray());
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); solid.add(new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: "varying float d;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);d=gl_Position.z;}", fragmentShader: "varying float d;void main(){gl_FragColor=vec4(d,0.,0.,1.);}" })));
  const sum = new T.ShaderMaterial({ side: T.DoubleSide, depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, uniforms: { map: { value: depth.texture }, m: { value: new T.Matrix4() }, d: { value: new V() } },
    vertexShader: "attribute vec2 spot;uniform mat4 m;varying vec4 q;varying vec3 n;void main(){n=normal;q=m*vec4(position+normal*.0022,1.);gl_Position=vec4(spot*2.-1.,0.,1.);}", fragmentShader: `uniform sampler2D map;uniform vec3 d;varying vec4 q;varying vec3 n;void main(){float k=max(dot(normalize(n),d),0.);vec2 u=q.xy*.5+.5;float z=texture2D(map,u).r;gl_FragColor=vec4(k*step(q.z,z+.0035)*${(4 / N).toFixed(6)},0.,0.,1.);}` });
  for (const m of scene.children) m.material = sum;
  gl.setRenderTarget(target); gl.setClearColor(0, 0); gl.clear(); gl.autoClear = false;
  views(all, N, (cam, d) => { gl.setRenderTarget(depth); gl.setClearColor(0xffffff, 1); gl.clear(); gl.render(solid, cam); sum.uniforms.m.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); sum.uniforms.d.value.copy(d); gl.setRenderTarget(target); gl.render(scene, eye); });
  gl.autoClear = true; gl.setRenderTarget(null); depth.dispose();
}
function drawArt(draw, f, side) {
  const c = document.createElement("canvas"); c.width = 2048; c.height = 1024; const x = c.getContext("2d");
  if (draw) { x.setTransform(2048 / f.z, 0, 0, -1024 / f.w, -f.x * 2048 / f.z, 1024 + f.y * 1024 / f.w); x.lineCap = x.lineJoin = "round";
    draw(x, { side, text(words, z, y, h, color, font = "800 100px Inter,Arial,sans-serif") { x.save(); x.translate(z, y); x.scale(-side * h / 100, -h / 100); x.font = font; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = color; x.fillText(words, 0, 0); x.restore(); } }); }
  const t = new T.CanvasTexture(c); t.anisotropy = 8; t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t;
}
// Grow every painted island a little so nothing bleeds at its border.
function spread(px, S, rounds) {
  const w = new Uint32Array(px.buffer); let rim = []; const nb = [1, -1, S, -S];
  for (let i = S; i < w.length - S; i++) if (!w[i]) for (const o of nb) if (w[i + o]) { rim.push(i); break; }
  for (let r = 0; r < rounds; r++) { const put = []; for (const i of rim) if (!w[i]) for (const o of nb) if (w[i + o]) { put.push(i, w[i + o]); break; } const next = []; for (let k = 0; k < put.length; k += 2) w[put[k]] = put[k + 1]; for (let k = 0; k < put.length; k += 2) for (const o of nb) { const j = put[k] + o; if (j > S && j < w.length - S && !w[j]) next.push(j); } rim = next; }
}
function glb(out, pic) {
  const views = [], access = [], bits = []; let size = 0;
  const put = (a, target) => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); views.push({ buffer: 0, byteOffset: size, byteLength: b.length, ...(target ? { target } : {}) }); bits.push([size, b]); size = Math.ceil((size + b.length) / 4) * 4; return views.length - 1; };
  const meshes = [];
  for (const k of ["solid", "glow"]) { const { v, i } = out[k]; if (!i.length) continue;
    const pos = new Int16Array(v.length * 4), nor = new Int8Array(v.length * 4), uv = new Uint16Array(v.length * 2), lo = [9, 9, 9], hi = [-9, -9, -9];
    v.forEach((q, n) => { for (let a = 0; a < 3; a++) { const w = Math.round(q[a] * 32767); pos[n * 4 + a] = w; lo[a] = Math.min(lo[a], w); hi[a] = Math.max(hi[a], w); nor[n * 4 + a] = Math.round(q[3 + a] * 127); } uv[n * 2] = Math.round(q[6] * 65535); uv[n * 2 + 1] = Math.round(q[7] * 65535); });
    const at = access.length, strided = (a, s) => { const b = put(a, 34962); views[b].byteStride = s; return b; };
    access.push({ bufferView: strided(pos, 8), componentType: 5122, normalized: true, count: v.length, type: "VEC3", min: lo, max: hi }, { bufferView: strided(nor, 4), componentType: 5120, normalized: true, count: v.length, type: "VEC3" }, { bufferView: strided(uv, 4), componentType: 5123, normalized: true, count: v.length, type: "VEC2" }, { bufferView: put(v.length < 65536 ? new Uint16Array(i) : new Uint32Array(i), 34963), componentType: v.length < 65536 ? 5123 : 5125, count: i.length, type: "SCALAR" });
    meshes.push({ primitives: [{ attributes: { POSITION: at, NORMAL: at + 1, TEXCOORD_0: at + 2 }, indices: at + 3, material: meshes.length }], name: k }); }
  const image = put(pic), json = { asset: { version: "2.0", generator: "Nova workshop" }, extensionsUsed: ["KHR_mesh_quantization", "EXT_texture_webp"], extensionsRequired: ["KHR_mesh_quantization", "EXT_texture_webp"], scene: 0, scenes: [{ nodes: meshes.map((_, i) => i) }], nodes: meshes.map((m, i) => ({ mesh: i, name: m.name })), meshes, materials: meshes.map((m) => ({ name: m.name, pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: .1, roughnessFactor: .6 } })), textures: [{ sampler: 0, extensions: { EXT_texture_webp: { source: 0 } } }], images: [{ mimeType: "image/webp", bufferView: image }], samplers: [{ magFilter: 9729, minFilter: 9987 }], accessors: access, bufferViews: views, buffers: [{ byteLength: size }] };
  let text = new TextEncoder().encode(JSON.stringify(json)); const pad = (4 - text.length % 4) % 4, total = 12 + 8 + text.length + pad + 8 + size, file = new Uint8Array(total), d = new DataView(file.buffer);
  d.setUint32(0, 0x46546c67, true); d.setUint32(4, 2, true); d.setUint32(8, total, true); d.setUint32(12, text.length + pad, true); d.setUint32(16, 0x4e4f534a, true); file.set(text, 20); file.fill(32, 20 + text.length, 20 + text.length + pad); const o = 20 + text.length + pad; d.setUint32(o, size, true); d.setUint32(o + 4, 0x4e4942, true); for (const [at, b] of bits) file.set(b, o + 8 + at); return file;
}
