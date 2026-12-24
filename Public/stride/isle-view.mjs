// Everything you can see on Stormwake. The bus is a player supplied model,
// credited in shop/credits.md. The rest is built in code.
import * as T from "/vendor/three/three.module.min.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { plants, foliage, surfaces, skins, layer, LAYER, trimmings, carShape, lampShape } from "./isle-art.mjs?v=139";
import { landmarks, lilies, weather } from "./isle-sights.mjs?v=139";
import { seeded, SPAN, CELL, X0, Z0, SEA, H, noise, roadAt, climate, paved, places, camp, clamp, smooth } from "./isle.mjs?v=139";
const V = T.Vector3, { sin, cos, PI, floor, hypot, abs, min, max } = Math;
const UP = new V(0, 1, 0);

// Join painted shapes into one mesh that draws in a single call.
export function fuse(parts) {
  const pos = [], nor = [], col = [], tint = new T.Color();
  for (const [shape, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, scale = 1] of parts) {
    const g = (shape.index ? shape.toNonIndexed() : shape.clone());
    g.applyMatrix4(new T.Matrix4().compose(new V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new V().setScalar(scale)));
    g.computeVertexNormals(); tint.set(color);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(tint.r, tint.g, tint.b);
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  out.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  return out;
}
export const painted = () => new T.MeshLambertMaterial({ vertexColors: true });
const cubeOf = (w, h, d) => new T.BoxGeometry(w, h, d);
const tube = (a, b, h, n = 8) => new T.CylinderGeometry(a, b, h, n);

// One picture serves as the ground texture, the minimap and the big map.
export function atlas(world, size = 2048) {
  const canvas = document.createElement("canvas"); canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d"), image = ctx.createImageData(size, size), data = image.data, side = SPAN * CELL;
  // Slow lookups happen once per terrain corner. In between they are blended.
  const n1 = world.side, know = 8, lay = new Float32Array(n1 * n1 * know);
  for (let j = 0; j < n1; j++) for (let i = 0; i < n1; i++) {
    const x = X0 + i * CELL, z = Z0 + j * CELL, k = (j * n1 + i) * know, c = climate(x, z);
    let town = 0; for (const p of paved) town = max(town, 1 - hypot(x - p.x, z - p.z) / p.r);
    lay[k] = min(30, roadAt(x, z)); lay[k + 1] = town; lay[k + 6] = noise(x / 9, z / 9); lay[k + 7] = noise(x / 60 + 20, z / 60); for (let m = 0; m < 4; m++) lay[k + 2 + m] = c[m];
  }
  const got = new Float64Array(know), under = [176, 152, 108, 255], c = [0, 0, 0];
  const mix = (r, g, b, t) => { if (t <= 0) return; if (t > 1) t = 1; c[0] += (r - c[0]) * t; c[1] += (g - c[1]) * t; c[2] += (b - c[2]) * t; };
  const crater = places.find((p) => p.kind === "crater");
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = X0 + (i + .5) / size * side, z = Z0 + (j + .5) / size * side;
    const u = (i + .5) / size * SPAN, v = (j + .5) / size * SPAN, a = floor(u), b = floor(v), fx = u - a, fz = v - b, k = (b * n1 + a) * know;
    const w0 = (1 - fx) * (1 - fz), w1 = fx * (1 - fz), w2 = (1 - fx) * fz, w3 = fx * fz, k1 = k + know, k2 = k + n1 * know, k3 = k2 + know, H0 = world.heights, q = b * n1 + a;
    const h = H0[q] * w0 + H0[q + 1] * w1 + H0[q + n1] * w2 + H0[q + n1 + 1] * w3;
    if (h < .05) { data.set(under, (j * size + i) * 4); continue; }
    for (let m = 0; m < know; m++) got[m] = lay[k + m] * w0 + lay[k1 + m] * w1 + lay[k2 + m] * w2 + lay[k3 + m] * w3;
    const road = got[0], town = got[1], cold = got[2], sand = got[3], autumn = got[4], swamp = got[5], n = got[6], big = got[7], fine = noise(x / 2.7, z / 2.7);
    const dry = smooth(.35, .75, big); c[0] = 62 + 54 * dry; c[1] = 144 + 26 * dry; c[2] = 48 + 6 * dry;
    mix(178 + 44 * dry, 118 + 34 * dry, 44, autumn * .94); mix(84 + 22 * dry, 104 + 14 * dry, 52, swamp);
    mix(226 + 14 * n, 178 + 16 * n, 108 + 16 * n, sand); mix(232 + 10 * n, 242 + 6 * n, 252, max(cold, smooth(26, 32, h + n * 4)));
    // Shores: sand, dark mud in the swamp and grey pebbles in the snow.
    const shore = 1 - smooth(SEA + .25, 2.7, h + n * .3), wet = 1 - smooth(SEA - .1, SEA + .5, h);
    mix(238, 216, 160, shore * (1 - cold * .8) * (1 - swamp)); mix(92, 82, 54, shore * swamp); mix(206, 219, 232, shore * cold); mix(176, 152, 108, wet * (1 - cold) * (1 - swamp * .5));
    if (h > SEA + .5) {
      // Two worn wheel tracks with a grassy middle.
      const way = road + (n - .5) * 1.6 + (fine - .5) * .8, dust = 1 - smooth(3.4, 4.8, way), middle = 1 - smooth(.3, 1, way);
      if (dust > 0) { const k = dust * .92; mix(208 - 34 * sand - 14 * cold, 170 - 26 * sand + 18 * cold, 116 - 26 * sand + 76 * cold, k); mix(150 + 40 * sand, 142 + 10 * sand, 92, middle * .3 * dust * (1 - cold)); }
      const slab = smooth(.02, .16, town + (n - .5) * .1); if (slab > 0) mix(172 + 40 * sand + 26 * cold, 170 + 8 * sand + 34 * cold, 168 - 34 * sand + 48 * cold, slab * .92);
      const far = hypot(x - crater.x, z - crater.z); if (far < 74) { const burn = 1 - smooth(44, 70, far + n * 12); mix(86 + 24 * n, 74 + 18 * n, 118 + 26 * n, burn * .9); }
    }
    const light = .9 + n * .12 + fine * .07, at = (j * size + i) * 4;
    data[at] = c[0] * light; data[at + 1] = c[1] * light; data[at + 2] = c[2] * light; data[at + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}
// The map is drawn with north (+z) at the top and west (+x) on the left.
export const onMap = (x, z) => [1 - (x - X0) / (SPAN * CELL), 1 - (z - Z0) / (SPAN * CELL)];
export function mapPicture(world, ground) {
  const size = 1200, c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d");
  g.save(); g.translate(size, size); g.scale(-1, -1); g.drawImage(ground, 0, 0, size, size); g.restore();
  const water = g.getImageData(0, 0, size, size), side = SPAN * CELL;
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = X0 + (1 - i / size) * side, z = Z0 + (1 - j / size) * side, h = world.heightAt(x, z), at = (j * size + i) * 4;
    if (h < SEA) { const d = h / SEA; water.data[at] = 24 + 40 * d; water.data[at + 1] = 112 + 60 * d; water.data[at + 2] = 168 + 26 * d; }
    else { const shade = 1 + clamp((h - world.heightAt(x + 4, z + 4)) / 14, -.28, .28); for (let k = 0; k < 3; k++) water.data[at + k] *= shade; }
  }
  g.putImageData(water, 0, 0);
  g.fillStyle = "#5a4636cc";
  for (const s of world.solids) if (!s.hidden && s.x1 - s.x0 > 3.5 && s.z1 - s.z0 > 3.5) { const [a, b] = onMap(s.x1, s.z1), k = size / side; g.fillRect(a * size, b * size, (s.x1 - s.x0) * k, (s.z1 - s.z0) * k); }
  return c;
}

export function isleView(scene, world, ground) {
  const root = new T.Group(); root.name = "Stormwake"; scene.add(root); const clock = { value: 0 };
  // --- ground ---
  const paint = new T.CanvasTexture(ground); paint.colorSpace = T.SRGBColorSpace; paint.flipY = false; paint.anisotropy = 8;
  const soil = new T.MeshLambertMaterial({ map: paint }), towns = paved.map((p) => new V(p.x, p.z, p.r));
  soil.onBeforeCompile = (s) => {
    s.uniforms.towns = { value: towns };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 spot;").replace("varying vec3 spot;", "varying vec3 spot;varying vec3 lean;varying vec4 clime;attribute vec4 climate;").replace("#include <begin_vertex>", "#include <begin_vertex>\nspot=position;lean=normal;clime=climate;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      varying vec3 spot;varying vec3 lean;varying vec4 clime;uniform vec3 towns[${towns.length}];
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
      float away=length(vViewPosition),near=1.-smoothstep(30.,170.,away);
      // Brush strokes: soft patches with a painted edge.
      float patch_=vn(spot.xz*.16)*.65+vn(spot.xz*.55)*.35;diffuseColor.rgb*=mix(.9,1.1,smoothstep(.42,.56,patch_));
      diffuseColor.rgb*=1.+near*((vn(spot.xz*2.3)-.5)*.16+(vn(spot.xz*vec2(7.,11.))-.5)*.16);
      // Grey ground is paved: big slabs with worn joints.
      float grey=0.;for(int i=0;i<${towns.length};i++)grey=max(grey,1.-smoothstep(.8,.9,distance(spot.xz,towns[i].xy)/towns[i].z));
      vec2 slabs=spot.xz/vec2(3.2,3.2);slabs.x+=floor(slabs.y)*.5;vec2 fs=min(fract(slabs),1.-fract(slabs));float joint=1.-smoothstep(.008,.02,min(fs.x,fs.y));
      float worn=smoothstep(.5,.56,vn(spot.xz*.4+40.));diffuseColor.rgb*=mix(1.,(.9+h2(floor(slabs))*.16)*(1.-.32*joint*(1.-worn*.7)),grey*near);
      float crack=1.-smoothstep(.0,.035,abs(vn(spot.xz*.7+9.)-.5));diffuseColor.rgb*=1.-.22*crack*grey*near*worn;
      // Steep ground turns into chunky layered stone with a grassy lip.
      float steep=1.-normalize(lean).y+(vn(spot.xz*1.1)-.5)*.07,cliff=smoothstep(.07,.11,steep)*step(1.4,spot.y);
      float layer=spot.y*1.25+vn(spot.xz*.5)*1.3,row=floor(layer),side_=abs(lean.x)>abs(lean.z)?spot.z:spot.x;
      float cell=side_*.42+row*.5+vn(vec2(row*7.,side_*.3))*.6,tone=h2(vec2(floor(cell),row)),e=min(min(fract(layer),1.-fract(layer))*1.1,min(fract(cell),1.-fract(cell))*2.2);
      vec3 stone=mix(vec3(.2,.23,.3),vec3(.46,.5,.56),tone*.7+.3*fract(layer));
      stone=mix(stone,mix(vec3(.46,.17,.09),vec3(.83,.42,.2),tone*.55+.45*h2(vec2(row,3.))),clime.y);stone=mix(stone,mix(vec3(.2,.3,.45),vec3(.6,.75,.88),tone*.7+.3*fract(layer)),clime.x*.8);stone=mix(stone,mix(vec3(.2,.17,.12),vec3(.4,.37,.27),tone),clime.w);
      stone*=mix(.55,1.1,smoothstep(.02,.16,e));
      // Wind draws ripples in sand and drifts in snow. Snow glitters up close.
      float ripple=sin((spot.x*.8+spot.z*.6)*2.6+vn(spot.xz*.35)*9.);diffuseColor.rgb*=1.+near*(1.-grey)*(1.-cliff)*(clime.y*.07*ripple+clime.x*.03*sin((spot.x*.5-spot.z*.7)*1.3+vn(spot.xz*.2)*8.));
      float glint=step(.985,h2(floor(spot.xz*9.)))*(1.-smoothstep(6.,26.,away));diffuseColor.rgb+=glint*clime.x*.35*(1.-cliff);
      diffuseColor.rgb=mix(diffuseColor.rgb,spot.y>26.?mix(stone,diffuseColor.rgb,.35):stone,cliff);`);
  };
  const block = 50;
  for (let bj = 0; bj < SPAN; bj += block) for (let bi = 0; bi < SPAN; bi += block) {
    const n = block + 1, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), uv = new Float32Array(n * n * 2), air = new Float32Array(n * n * 4), index = [];
    const at = (i, j) => world.heights[clamp(j, 0, SPAN) * world.side + clamp(i, 0, SPAN)], v = new V();
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, gi = bi + i, gj = bj + j;
      pos.set([X0 + gi * CELL, at(gi, gj), Z0 + gj * CELL], k * 3); uv.set([gi / SPAN, gj / SPAN], k * 2); air.set(climate(X0 + gi * CELL, Z0 + gj * CELL), k * 4);
      v.set(at(gi - 1, gj) - at(gi + 1, gj), CELL * 2, at(gi, gj - 1) - at(gi, gj + 1)).normalize(); nor.set([v.x, v.y, v.z], k * 3);
      if (i < block && j < block) index.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setAttribute("climate", new T.BufferAttribute(air, 4)); g.setIndex(index);
    const m = new T.Mesh(g, soil); m.receiveShadow = true; root.add(m);
  }
  // The sea knows how deep it is, so shores and rivers get clear shallows and foam.
  const bed = new Uint8Array(world.side * world.side); for (let i = 0; i < bed.length; i++) bed[i] = 255 * clamp(world.heights[i] / 2);
  const depth = new T.DataTexture(bed, world.side, world.side, T.RedFormat, T.UnsignedByteType); depth.magFilter = depth.minFilter = T.LinearFilter; depth.unpackAlignment = 1; depth.needsUpdate = true;
  const marsh = places.find((p) => p.kind === "lake"), sea = new T.Mesh(new T.PlaneGeometry(5200, 5200), new T.ShaderMaterial({
    transparent: true, fog: true, uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), time: clock, depth: { value: depth }, marsh: { value: new V(marsh.x, marsh.z, marsh.r) } },
    vertexShader: `varying vec3 w;\n#include <fog_pars_vertex>\nvoid main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;vec4 mvPosition=viewMatrix*p;gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform float time;uniform sampler2D depth;uniform vec3 marsh;varying vec3 w;\n#include <common>\n#include <fog_pars_fragment>
      float wave(vec2 p){return sin(p.x+sin(p.y*1.3+time*.6))*sin(p.y*.9-time*.5+sin(p.x*.7));}
      float k2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float k3(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(k2(i),k2(i+vec2(1,0)),f.x),mix(k2(i+vec2(0,1)),k2(i+1.),f.x),f.y);}
      void main(){
      vec2 at=(w.xz-vec2(${X0}.,${Z0}.))/${SPAN * CELL}.;float out_=step(1.,max(abs(at.x-.5),abs(at.y-.5))*2.);
      float low=mix(texture2D(depth,(at*${SPAN}.+.5)/${SPAN + 1}.).r*2.,0.,out_),shoal=smoothstep(0.,1.,low);
      float away=length(w-cameraPosition),fine=1.-smoothstep(60.,220.,away);
      float n=wave(w.xz*.22)*.5+wave(w.xz*.61+9.)*.5,n2=k3(w.xz*.9+time*.35)*.6+k3(w.xz*2.1-time*.5)*.4;
      vec3 deep=mix(vec3(.015,.2,.4),vec3(.04,.4,.58),n*.5+.5);
      vec3 c=mix(deep,vec3(.16,.72,.74),shoal*.85);float bog=1.-smoothstep(marsh.z*.9,marsh.z*1.7,distance(w.xz,marsh.xy));c=mix(c,mix(vec3(.08,.17,.1),vec3(.2,.32,.15),n2*.6+.2),bog*.92);
      c+=smoothstep(.62,.95,n)*.11*(1.-bog)*(1.-shoal*.5)+fine*(smoothstep(.62,.7,n2)*.12-.03)*(1.-bog*.8);
      // Foam rolls in where the ground nearly reaches the surface.
      float line=low+(n2-.5)*.28+sin(time*.9+w.x*.08+w.z*.06)*.05,foam=smoothstep(.8,.9,line)+smoothstep(.6,.64,line)*(1.-smoothstep(.66,.7,line))*.6;
      c=mix(c,vec3(.93,.98,1.),clamp(foam,0.,1.)*.8*(1.-bog*.8));
      float clear=mix(mix(.8,.55,shoal),.9,bog);clear=mix(clear,1.,smoothstep(430.,560.,max(abs(w.x),abs(w.z))));
      gl_FragColor=vec4(c,max(clear,clamp(foam,0.,1.)*.85));\n#include <colorspace_fragment>\n#include <fog_fragment>\n}`
  }));
  sea.rotation.x = -PI / 2; sea.position.y = SEA; root.add(sea);

  // --- buildings and props, batched by neighbourhood ---
  const cube = new T.BoxGeometry(); cube.translate(0, 0, 0);
  const slab = new T.BufferGeometry();
  {
    // Unit wedge climbing towards +x.
    const a = [-.5, -.5, -.5], b = [.5, -.5, -.5], c = [.5, .5, -.5], d = [-.5, -.5, .5], e = [.5, -.5, .5], f = [.5, .5, .5];
    const tris = [a, c, b, d, e, f, a, d, f, a, f, c, b, c, f, b, f, e, a, b, e, a, e, d];
    slab.setAttribute("position", new T.Float32BufferAttribute(tris.flat(), 3)); slab.computeVertexNormals();
  }
  // Where every breakable unit is drawn, so it can shake and disappear.
  const drawn = new Map(), track = (u, mesh, i, kind = "") => { if (u === undefined) return; if (!drawn.has(u)) drawn.set(u, []); drawn.get(u).push({ mesh, i, kind }); };
  const walls = surfaces();
  const fill = new T.Object3D(), tint = new T.Color(), groups = new Map();
  for (const s of world.solids) {
    if (s.hidden) continue;
    const k = floor((s.x0 + 700) / 110) + "/" + floor((s.z0 + 700) / 110) + "/" + (s.slope >= 0);
    if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s);
  }
  for (const [k, list] of groups) {
    const coat = new Float32Array(list.length), rank = new Float32Array(list.length), mesh = new T.InstancedMesh((k.endsWith("true") ? slab : cube).clone(), walls, list.length);
    list.forEach((s, i) => {
      rank[i] = layer(s.color, s.skin); const grow = rank[i] * LAYER * 2, w = s.x1 - s.x0 + grow, h = s.y1 - s.y0 + grow, d = s.z1 - s.z0 + grow;
      fill.position.set((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2); fill.rotation.set(0, 0, 0); fill.scale.set(w, h, d);
      if (s.slope === 1) fill.rotation.y = PI;
      if (s.slope > 1) { fill.rotation.y = s.slope === 2 ? -PI / 2 : PI / 2; fill.scale.set(d, h, w); }
      fill.updateMatrix(); mesh.setMatrixAt(i, fill.matrix); mesh.setColorAt(i, tint.set(s.color)); coat[i] = skins[s.skin] || 0; track(s.u, mesh, i);
    });
    mesh.geometry.setAttribute("skin", new T.InstancedBufferAttribute(coat, 1)); mesh.geometry.setAttribute("rank", new T.InstancedBufferAttribute(rank, 1)); mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); root.add(mesh);
  }

  // --- trim ---
  // Anything in fading is hidden once you are further away than its reach.
  const fading = [], trim = trimmings(world);
  const fade = (mesh, low, high) => { mesh.computeBoundingSphere(); const c = mesh.boundingSphere.center; fading.push({ mesh, x: c.x, z: c.z, low, high }); root.add(mesh); return mesh; };
  const areas = (list, size, at) => { const out = new Map(); for (const it of list) { const [x, z] = at(it), k = floor((x + 700) / size) + "/" + floor((z + 700) / size); if (!out.has(k)) out.set(k, []); out.get(k).push(it); } return out.values(); };
  for (const [list, size, reach] of [[trim.far, 120, 420], [trim.near, 60, 95]]) for (const part of areas(list, size, (b) => [b[0], b[2]])) {
    const coat = new Float32Array(part.length), rank = new Float32Array(part.length), mesh = new T.InstancedMesh(cube.clone(), walls, part.length);
    part.forEach(([x, y, z, w, h, d, color, skin, yaw, pitch, roll, u], i) => { track(u, mesh, i); fill.position.set(x, y, z); fill.rotation.set(pitch, yaw, roll, "YXZ"); rank[i] = layer(color, skin, list === trim.far ? 1 : 2); const grow = rank[i] * LAYER * 2; fill.scale.set(w + grow, h + grow, d + grow); fill.updateMatrix(); mesh.setMatrixAt(i, fill.matrix); mesh.setColorAt(i, tint.set(color)); coat[i] = skin; });
    mesh.geometry.setAttribute("skin", new T.InstancedBufferAttribute(coat, 1)); mesh.geometry.setAttribute("rank", new T.InstancedBufferAttribute(rank, 1)); mesh.castShadow = list === trim.far; mesh.receiveShadow = true; fade(mesh, 0, reach);
  }
  fill.rotation.order = "XYZ";
  const gloss = painted();
  for (const [list, shape, colors] of [[world.cars, carShape(fuse), ["#ff5a4d", "#2f8fe0", "#ffc83d", "#f4f1e6", "#3fae6a", "#8a5fd0", "#ff8a3d"]], [world.lamps, lampShape(fuse), null]]) for (const part of areas(list, 200, (p) => [p.x, p.z])) {
    const mesh = new T.InstancedMesh(shape, gloss, part.length);
    part.forEach((p, i) => { track(p.u, mesh, i, "loose"); fill.position.set(p.x, p.y, p.z); fill.rotation.set(0, p.yaw, 0); fill.scale.setScalar(1); fill.updateMatrix(); mesh.setMatrixAt(i, fill.matrix); mesh.setColorAt(i, tint.set(colors ? colors[floor(p.tone * colors.length)] : "#ffffff")); });
    mesh.castShadow = mesh.receiveShadow = true; fade(mesh, 0, 330);
  }

  // --- trees, rocks and flowers ---
  const { shapes: plant, map: leafMap } = plants(), leaf = foliage(leafMap, clock), still = painted(), low = foliage(leafMap, clock, 7), treeMeshes = [], dice = seeded(808);
  function grove(list, kind, size, mat, near, reach) {
    for (const part of areas(list, size, (t) => [t.x, t.z])) plant[kind].forEach((shape, far) => {
      if (far && reach) return;
      const mesh = new T.InstancedMesh(shape, mat, part.length);
      part.forEach((t, i) => { track(t.u, mesh, i, far ? "far" : t.kind === "rock" ? "loose" : "tree"); fill.position.set(t.x, t.y - .08, t.z); fill.rotation.set(0, t.turn, 0); fill.scale.setScalar(t.size); fill.updateMatrix(); mesh.setMatrixAt(i, fill.matrix); mesh.setColorAt(i, tint.setHSL(.16, .25, .9 + t.tone * .08).multiplyScalar(.82 + t.tone * .3)); });
      mesh.castShadow = !far; mesh.receiveShadow = !far; fade(mesh, far ? near : 0, far ? 1e9 : reach || near); if (!far) treeMeshes.push(mesh);
    });
  }
  const looks = (t) => {
    const patch = noise(t.x / 80 + 50, t.z / 80), air = t.kind === "rock" || t.kind === "fir" ? climate(t.x, t.z) : null;
    if (t.kind === "rock") return air[0] > .4 ? "icerock" : air[1] > .4 ? "redrock" : "rock";
    if (t.kind === "fir") return air[0] > .4 || t.y > 26 ? "frost" : "fir";
    return t.kind === "oak" && patch > .62 ? "birch" : t.kind === "maple" && patch > .52 ? "gold" : t.kind;
  };
  const species = new Map(); for (const t of world.trees) { const k = looks(t); if (!species.has(k)) species.set(k, []); species.get(k).push(t); }
  for (const [kind, list] of species) grove(list, kind, 75, kind.endsWith("rock") || kind === "cactus" ? still : leaf, 130);
  const beds = { shrub: [], fern: [], daisy: [], poppy: [], bell: [], buttercup: [] }, petals = ["daisy", "poppy", "bell", "buttercup"];
  for (const [x, y, z, size] of trim.shrubs) beds.shrub.push({ x, y, z, size, turn: dice() * 6, tone: dice() });
  for (let i = 0; i < 26000; i++) {
    const x = (dice() - .5) * 940 + 30, z = (dice() - .5) * 940 + 20, h = world.heightAt(x, z), roll = dice(), tone = dice(), turn = dice() * 6, meadow = noise(x / 22 + 11, z / 22);
    if (h < 2.5 || h > 25 || roadAt(x, z) < 6 || abs(world.heightAt(x + 1, z) - h) + abs(world.heightAt(x, z + 1) - h) > .25) continue;
    const air = climate(x, z); if (air[0] > .35 || air[1] > .3 || hypot(x - 52, z - 318) < 62) continue;
    if (paved.some((p) => hypot(x - p.x, z - p.z) < p.r) || world.around(x, z, .7).some((s) => s.tag !== "tree")) continue;
    if (meadow > .6) beds[petals[floor(noise(x / 34, z / 34 + 70) * 3.999)]].push({ x, y: h, z, size: .7 + roll * .6, turn, tone });
    else if (roll < .3) beds.fern.push({ x, y: h, z, size: .8 + tone * .8, turn, tone }); else if (roll < .42) beds.shrub.push({ x, y: h, z, size: .8 + tone * .9, turn, tone });
  }
  for (const kind in beds) grove(beds[kind], kind, 60, low, 0, kind === "shrub" ? 120 : 70);

  // --- landmarks that move ---
  const spinning = [];
  for (const e of world.extras) {
    if (e.kind === "sails") {
      const m = new T.Mesh(fuse([0, 1, 2, 3].flatMap((i) => { const a = i * PI / 2; return [[cubeOf(.22, 7, .14), "#6b4a33", -sin(a) * 3.5, cos(a) * 3.5, 0, 0, 0, a], [cubeOf(1.3, 5, .06), "#f4ead3", -sin(a) * 4.2 + cos(a) * .7, cos(a) * 4.2 + sin(a) * .7, .02, 0, 0, a]]; })), painted());
      track(e.u, m, -1); m.position.set(e.x, e.y, e.z); root.add(m); spinning.push((t) => m.rotation.z = t * .5);
    }
    if (e.kind === "dish") {
      const m = new T.Mesh(fuse([[tube(.8, 1.4, 4, 10), "#8a97a1", 0, 2], [new T.SphereGeometry(5.4, 20, 9, 0, PI * 2, 0, 1.05), "#f2f5f7", 0, 11.6, 0, PI - .75], [tube(.1, .1, 5, 6), "#59656e", 0, 8.8, 2, .8]]), painted());
      m.material.side = T.DoubleSide; track(e.u, m, -1); m.position.set(e.x, e.y, e.z); root.add(m); spinning.push((t) => m.rotation.y = t * .12);
    }
    if (landmarks[e.kind]) { const m = landmarks[e.kind](e, spinning, clock); track(e.u, m, -1); m.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = o.receiveShadow = true; }); root.add(m); }
    if (e.kind === "flag") {
      const m = new T.Mesh(new T.PlaneGeometry(4.4, 2.2, 14, 1), new T.MeshLambertMaterial({ color: 0xff7a59, side: T.DoubleSide }));
      const p = m.geometry.attributes.position, base = p.array.slice(); track(e.u, m, -1); m.position.set(e.x + 2.2, e.y - .8, e.z); root.add(m);
      spinning.push((t) => { for (let i = 0; i < p.count; i++) p.setZ(i, sin(base[i * 3] * 1.7 - t * 6) * .12 * (base[i * 3] + 2.2)); p.needsUpdate = true; });
    }
  }

  // --- grass that follows you, rooted on the terrain ---
  const field = new Float32Array(world.side * world.side * 4);
  for (let j = 0; j < world.side; j++) for (let i = 0; i < world.side; i++) {
    const h = world.heights[j * world.side + i], x = X0 + i * CELL, z = Z0 + j * CELL;
    const air = climate(x, z), bare = air[0] > .35 || air[1] > .3 || hypot(x - 52, z - 318) < 62 || paved.some((p) => hypot(x - p.x, z - p.z) < p.r);
    field.set([h, h > 2.6 && h < 25 && roadAt(x, z) > 5 && !bare && max(abs(world.heightAt(x + 2, z) - h), abs(world.heightAt(x, z + 2) - h), abs(world.heightAt(x - 2, z) - h), abs(world.heightAt(x, z - 2) - h)) < 1.15 ? 1 : 0, 0, 1], (j * world.side + i) * 4);
  }
  const relief = new T.DataTexture(field, world.side, world.side, T.RGBAFormat, T.FloatType); relief.needsUpdate = true;
  const blades = new T.BufferGeometry(), count = 30000; {
    const pos = [], col = [], base = [];
    for (let i = 0; i < count; i++) {
      const x = Math.random() * 52, z = Math.random() * 52, a = Math.random() * PI * 2, h = .16 + Math.random() ** 1.6 * .24, b = .026 + Math.random() * .026, g = .92 + Math.random() * .3, c = cos(a), s = sin(a), lean = h * .5;
      // Each blade is a curved ribbon: a wide foot, a waist and a tip.
      const p = [[-b * c, 0, -b * s], [b * c, 0, b * s], [-b * .8 * c + lean * .3 * s, h * .55, -b * .8 * s - lean * .3 * c], [b * .8 * c + lean * .3 * s, h * .55, b * .8 * s - lean * .3 * c], [lean * s, h, -lean * c]], shade = [.62, .62, 1.05 * g, 1.05 * g, 1.5 * g];
      for (const k of [0, 1, 2, 2, 1, 3, 2, 3, 4]) { pos.push(...p[k]); col.push(shade[k], shade[k], shade[k] * .9); base.push(x, z); }
    }
    blades.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); blades.setAttribute("color", new T.Float32BufferAttribute(col, 3)); blades.setAttribute("base", new T.Float32BufferAttribute(base, 2));
    const up = new Float32Array(pos.length); for (let i = 1; i < up.length; i += 3) up[i] = 1; blades.setAttribute("normal", new T.BufferAttribute(up, 3));
  }
  const center = { value: new T.Vector2() }, blade = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  blade.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { center, time: clock, relief: { value: relief }, soilMap: { value: paint } });
    s.vertexShader = "attribute vec2 base;uniform vec2 center;uniform float time;uniform sampler2D relief;uniform sampler2D soilMap;\n" + s.vertexShader.replace("#include <begin_vertex>", `
      vec2 rel=mod(base-center+26.,52.)-26.;vec2 at=rel+center;
      vec2 g=(at-vec2(${X0}.,${Z0}.))/${CELL}.;vec2 c=floor(g),f=fract(g);ivec2 ic=ivec2(clamp(c,vec2(0.),vec2(${SPAN - 1}.)));
      vec4 ga=texelFetch(relief,ic,0),gb=texelFetch(relief,ic+ivec2(1,0),0),gc=texelFetch(relief,ic+ivec2(0,1),0),gd=texelFetch(relief,ic+1,0);
      float high=f.x+f.y<1.?ga.r+(gb.r-ga.r)*f.x+(gc.r-ga.r)*f.y:gd.r+(gc.r-gd.r)*(1.-f.x)+(gb.r-gd.r)*(1.-f.y);
      float grow=min(min(ga.g,gb.g),min(gc.g,gd.g))*(1.-smoothstep(17.,26.,length(rel)))*(.62+.75*smoothstep(.2,.8,sin(at.x*.31+sin(at.y*.23)*2.)*.5+.5));
      // Every blade borrows the colour of the ground it stands on.
      vColor.rgb*=texture2D(soilMap,(at-vec2(${X0}.,${Z0}.))/${SPAN * CELL}.).rgb;
      vec3 transformed=position*grow;transformed.x+=transformed.y*(.3*sin(at.x*.8+at.y*.5+time*2.)+.12);transformed.xz+=at;transformed.y+=high-.01;`);
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", T.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""));
  };
  const meadow = new T.Mesh(blades, blade); meadow.frustumCulled = false; meadow.receiveShadow = true; root.add(meadow);

  // --- supplies ---
  // The chest is a player supplied model, credited in shop/credits.md. Only
  // the ones nearby are drawn. Each remembers how far its lid is open.
  const tins = tinsView(root, world), trunks = chestsView(root, world);

  const pads = lilies(world); if (pads) root.add(pads);
  const sky = weather(root, clock);
  // --- the battle bus ---
  const liner = new T.Group(); liner.visible = false; scene.add(liner);
  new GLTFLoader().loadAsync("./bus.glb").then((g) => {
    g.scene.traverse((o) => { if (o.isMesh) { const m = o.material; o.material = new T.MeshLambertMaterial({ map: m.map, color: m.color.multiplyScalar(1.7), side: T.DoubleSide }); o.castShadow = true; } });
    g.scene.scale.setScalar(1.9); g.scene.position.y = -3; liner.add(g.scene);
  }).catch(() => {});

  // --- the storm: a tall curtain of purple cloud ---
  const wall = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 128, 1, true), new T.ShaderMaterial({
    transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: { time: clock, radius: { value: 500 } },
    vertexShader: `varying vec2 at;varying float up;varying float far;uniform float radius;void main(){at=vec2(atan(position.x,position.z)*radius,position.y*420.);up=position.y+.5;vec4 p=modelViewMatrix*vec4(position,1.);far=-p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float time;varying vec2 at;varying float up;varying float far;
      float r(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+1.),f.x),f.y);}
      void main(){float a=n(vec2(at.x*.09,at.y*.06-time*.9)),b=n(vec2(at.x*.5+time*.6,at.y*.4-time*2.2)),streak=smoothstep(.55,.95,n(vec2(at.x*.9,at.y*.05-time*1.4)));
      float k=a*.6+b*.4;vec3 c=mix(vec3(.13,.02,.42),vec3(.55,.2,.98),k)+streak*vec3(.4,.22,.5);
      gl_FragColor=vec4(c,(.46+.4*smoothstep(.3,.75,k)+.14*streak)*(1.-smoothstep(.3,.95,up)));\n#include <colorspace_fragment>\n}`
  }));
  wall.frustumCulled = false; wall.renderOrder = 3; wall.visible = false; scene.add(wall);

  // Swap leafy trees for simple ones with distance, a few times a second.
  let sorted = -1, detail = 1;
  function sort(p) {
    if (abs(clock.value - sorted) < .2) return; sorted = clock.value;
    for (const f of fading) { const d = hypot(f.x - p.x, f.z - p.z, max(0, p.y - 12)), r = f.mesh.boundingSphere.radius; f.mesh.visible = f.low ? d - r * .5 >= f.low * detail : d - r * .5 < f.high * detail; }
  }

  // --- things that shake and break ---
  const shaking = new Map(), home = new V(), axis = new V(), spin = new T.Matrix4(), there = new T.Matrix4(), hither = new T.Matrix4(), next = new T.Matrix4(), squash = new T.Matrix4();
  // Knock a unit: trees rock at the root, walls and cars jolt back.
  function shake(id, dx, dz, hard = 1) {
    const old = shaking.get(id), refs = drawn.get(id); if (!refs) return; if (old) { old.t = 0; old.dx = dx; old.dz = dz; old.hard = hard; return; }
    shaking.set(id, { t: 0, dx, dz, hard, parts: refs.filter((p) => p.i >= 0).map((p) => { const m = new T.Matrix4(); p.mesh.getMatrixAt(p.i, m); return { ...p, m }; }) });
  }
  function jolt(dt) {
    for (const [id, s] of shaking) {
      s.t += dt; const k = max(0, 1 - s.t / .42), wave = sin(s.t * 34) * k * k * s.hard;
      for (const p of s.parts) {
        if (k === 0) next.copy(p.m);
        else if (p.kind) {
          home.setFromMatrixPosition(p.m); axis.set(s.dz, 0, -s.dx);
          const turn = wave * (p.kind === "loose" ? .05 : .055), dip = 1 - .05 * k * k * abs(sin(s.t * 30));
          next.copy(there.makeTranslation(home.x, home.y, home.z)).multiply(spin.makeRotationAxis(axis, turn)).multiply(squash.makeScale(2 - dip, dip, 2 - dip)).multiply(hither.makeTranslation(-home.x, -home.y, -home.z)).multiply(p.m);
        } else next.copy(there.makeTranslation(s.dx * wave * .07, 0, s.dz * wave * .07)).multiply(p.m);
        p.mesh.setMatrixAt(p.i, next); p.mesh.instanceMatrix.needsUpdate = true;
      }
      if (k === 0) shaking.delete(id);
    }
  }
  const none = new T.Matrix4().makeScale(0, 0, 0);
  // Stop drawing a unit. Returns what a standing tree looked like.
  function vanish(id) {
    const s = shaking.get(id); shaking.delete(id); let tree = null;
    for (const p of drawn.get(id) || []) {
      if (p.i < 0) { p.mesh.visible = false; continue; }
      if (p.kind === "tree") { const m = s?.parts.find((q) => q.mesh === p.mesh && q.i === p.i)?.m || new T.Matrix4(), c = new T.Color(); if (!s) p.mesh.getMatrixAt(p.i, m); p.mesh.getColorAt(p.i, c); tree = [p.mesh.geometry, p.mesh.material, m, c]; }
      p.mesh.setMatrixAt(p.i, none); p.mesh.instanceMatrix.needsUpdate = true;
    }
    return tree;
  }

  return {
    root, liner, wall, tins, shake, vanish, trunks,
    stock(chests, boxes) { trunks.stock(chests); tins.stock(boxes); },
    openCrate(i) { trunks.open(i); },
    moveTin() { tins.moved(); },
    openTin(i) { tins.open(i); },
    zone(z) { wall.visible = z.r < 655; wall.position.set(z.x, 160, z.z); wall.scale.set(max(.1, z.r), 420, max(.1, z.r)); wall.material.uniforms.radius.value = max(1, z.r); },
    update(t, p) { const dt = clamp(t - clock.value, 0, .1); clock.value = t; jolt(dt); trunks.update(t, dt, p); tins.update(t, dt, p); center.value.set(p.x, p.z); meadow.visible = p.y < 60; for (const fn of spinning) fn(t, p); sky.update(p, dt); sort(p); },
    quality({ view, effects }) {
      detail = { Low: .4, Medium: .65, High: 1, Epic: 1.25 }[effects] || 1; sorted = -1;
      blades.setDrawRange(0, 9 * floor(count * { Low: .15, Medium: .4, High: .75, Epic: 1 }[effects]));
      for (const m of treeMeshes) m.castShadow = effects !== "Low";
    },
  };
}

// Ammo boxes: a steel case with a hinged lid and rows of rounds inside. Only
// the ones nearby are drawn. An opened one stays behind, open and empty.
function tinsView(root, world) {
  const MOST = 48, SIZE = 1.12, green = "#4f7f45", dark = "#33542f", brass = "#f0b53c", steel = "#c9d2cb", hinge = new V(0, .37, -.22);
  const rounds = []; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = -.26 + i * .104, z = -.11 + j * .11; rounds.push([tube(.036, .036, .2, 7), brass, x, .2, z], [new T.ConeGeometry(.036, .08, 7), "#c9713a", x, .34, z]); }
  const shapes = [
    fuse([[cubeOf(.76, .05, .46), dark, 0, .025], [cubeOf(.76, .34, .04), green, 0, .2, .21], [cubeOf(.76, .34, .04), green, 0, .2, -.21], [cubeOf(.04, .34, .38), green, .36, .2], [cubeOf(.04, .34, .38), green, -.36, .2], [cubeOf(.68, .02, .38), "#1c2a1b", 0, .07],
      [cubeOf(.78, .07, .012), brass, 0, .12, .236], [cubeOf(.012, .07, .48), brass, .386, .12], [cubeOf(.012, .07, .48), brass, -.386, .12], [cubeOf(.12, .13, .03), steel, 0, .3, .245], ...[-1, 0, 1].flatMap((k) => [[cubeOf(.035, .09, .012), "#fff3df", -.23 + k * .06, .24, .236], [cubeOf(.022, .03, .012), "#fff3df", -.23 + k * .06, .3, .236]]), [cubeOf(.05, .06, .2), dark, .4, .28], [cubeOf(.05, .06, .2), dark, -.4, .28]]),
    fuse([[cubeOf(.8, .07, .5), green, 0, .405], [cubeOf(.7, .03, .4), dark, 0, .45], [cubeOf(.84, .03, .06), brass, 0, .4, .22], [cubeOf(.05, .07, .05), steel, .13, .48], [cubeOf(.05, .07, .05), steel, -.13, .48], [cubeOf(.31, .04, .06), steel, 0, .525]]),
    fuse(rounds)];
  const [base, lid, filling] = shapes.map((g) => { const m = new T.InstancedMesh(g, painted(), MOST); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; root.add(m); return m; });
  const state = world.ammo.map(() => ({ here: false, t: -1 })), body = new T.Matrix4(), turn = new T.Matrix4(), a = new T.Matrix4(), b = new T.Matrix4(), q = new T.Quaternion(), one = new V(SIZE, SIZE, SIZE), at = new V(), gone = new T.Matrix4().makeScale(0, 0, 0);
  let sorted = -9, close = [], busy = true;
  return {
    state, meshes: [base, lid, filling],
    stock(full) { state.forEach((s, i) => Object.assign(s, { here: full.has(i), t: -1 })); sorted = -9; },
    open(i) { state[i].t = 0; busy = true; }, moved() { busy = true; },
    update(t, dt, p) {
      if (t - sorted > .3 || t < sorted) { sorted = t; busy = true; close = world.ammo.filter((c) => state[c.i].here && hypot(c.x - p.x, c.z - p.z) < 90).map((c) => [hypot(c.x - p.x, c.z - p.z, (c.y - p.y) * 2), c]).sort((m, n) => m[0] - n[0]).slice(0, MOST).map((r) => r[1]); }
      if (!busy) return; busy = false;
      close.forEach((c, k) => {
        const s = state[c.i]; if (s.t >= 0 && s.t < 1) { s.t += dt; busy = true; }
        const x = s.t < 0 ? 0 : min(1, s.t / .42), swing = s.t < 0 ? 0 : 1.95 * (1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2), hop = s.t < 0 ? 0 : sin(min(1, s.t / .25) * PI) * .06;
        body.compose(at.set(c.x, c.y + hop, c.z), q.setFromAxisAngle(UP, c.yaw), one); base.setMatrixAt(k, body); filling.setMatrixAt(k, s.t > .2 ? gone : body);
        lid.setMatrixAt(k, turn.copy(body).multiply(a.makeTranslation(hinge.x, hinge.y, hinge.z)).multiply(b.makeRotationX(-swing)).multiply(a.makeTranslation(-hinge.x, -hinge.y, -hinge.z)));
      });
      for (const m of [base, lid, filling]) { m.count = close.length; m.instanceMatrix.needsUpdate = true; }
    },
  };
}

// Treasure chests: a glowing seam while shut, a burst of light when opened.
function chestsView(root, world) {
  const SIZE = .6, HIGH = .68 * SIZE, MOST = 30, hinge = new V(0, .2, -.58), state = world.chests.map((c) => ({ here: false, lid: 0, t: -1, y: c.y, v: 0 }));
  const group = new T.Group(); root.add(group); let base = null, lid = null;
  new GLTFLoader().loadAsync("./chest.glb").then((g) => {
    const pick = (name) => { const o = g.scene.getObjectByName(name), m = new T.InstancedMesh(o.geometry, new T.MeshLambertMaterial({ map: o.material.map, side: T.DoubleSide }), MOST); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; group.add(m); return m; };
    base = pick("base"); lid = pick("lid"); sorted = -9;
  }).catch((e) => console.warn("Chest failed to load", e));
  const soft = document.createElement("canvas"); soft.width = soft.height = 128; const ctx = soft.getContext("2d"), fade = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, color] of [[0, "#fff6c9ff"], [.22, "#ffdf6bb8"], [.55, "#ffb52b40"], [1, "#ff9a0000"]]) fade.addColorStop(at, color); ctx.fillStyle = fade; ctx.fillRect(0, 0, 128, 128);
  const map = new T.CanvasTexture(soft), shine = (color, opacity) => new T.MeshBasicMaterial({ map, color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false, side: T.DoubleSide });
  // Gold that fills the box. Its colour fades once the chest has been emptied.
  const gold = new T.InstancedMesh(new T.PlaneGeometry(1.5, .9).rotateX(-PI / 2), new T.MeshBasicMaterial({ toneMapped: false }), MOST); gold.frustumCulled = false; gold.count = 0; group.add(gold);
  const beamShape = new T.CylinderGeometry(1.15, .5, 2.6, 24, 1, true).translate(0, 1.3, 0), beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { power: { value: 0 }, time: { value: 0 } }, vertexShader: "varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 at;uniform float power;uniform float time;void main(){float rays=.55+.45*sin(at.x*50.+time*1.3)*sin(at.x*31.-time*.9);gl_FragColor=vec4(vec3(1.,.8,.34)*rays,power*pow(1.-at.y,1.6));}" });
  const GLOWS = 7, glows = Array.from({ length: GLOWS }, () => {
    const g = new T.Group(), halo = new T.Sprite(new T.SpriteMaterial({ map, color: 0xffd25a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })), pool = new T.Mesh(new T.PlaneGeometry(3, 2.6).rotateX(-PI / 2), shine(0xffc63f, .5)), ray = new T.Mesh(beamShape, beamMat.clone()), dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(new Float32Array(42), 3)), new T.PointsMaterial({ map, color: 0xffe9a0, size: .13, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
    dust.frustumCulled = false; pool.position.y = .03; halo.position.y = .42; ray.position.y = .42; g.add(halo, pool, ray, dust); g.visible = false; group.add(g); return { g, halo, pool, ray, dust };
  });
  const lamp = new T.PointLight(0xffc04a, 0, 8, 1.5); root.add(lamp);
  let sorted = -9, close = []; const body = new T.Matrix4(), turn = new T.Matrix4(), a = new T.Matrix4(), b = new T.Matrix4(), tone = new T.Color(), one = new V(SIZE, SIZE, SIZE), q = new T.Quaternion(), spot = new V();
  return {
    stock(full) { state.forEach((s, i) => Object.assign(s, { here: full.has(i), lid: 0, t: -1, y: world.chests[i].y, v: 0 })); sorted = -9; },
    open(i) { state[i].t = 0; },
    get near() { return close; }, state,
    update(t, dt, p) {
      if (!base) return;
      if (t - sorted > .3) { sorted = t; close = world.chests.filter((c) => state[c.i].here && hypot(c.x - p.x, c.z - p.z) < 95).sort((m, n) => hypot(m.x - p.x, m.z - p.z, (m.y - p.y) * 2) - hypot(n.x - p.x, n.z - p.z, (n.y - p.y) * 2)).slice(0, MOST); }
      close.forEach((c, k) => {
        const s = state[c.i];
        // The floor may have been broken from under it.
        if (s.y > c.y + .001) { s.v += 18 * dt; s.y = max(c.y, s.y - s.v * dt); } else { s.y = c.y; s.v = 0; }
        if (s.t >= 0) { s.t += dt; const x = min(1, s.t / .5); s.lid = 1.85 * (1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2); }
        // It rattles every now and then, as if something wants out.
        const rest = s.t < 0 ? max(0, sin(t * 1.15 + c.i) - .93) * 14 : 0, hop = s.t >= 0 ? sin(min(1, s.t / .3) * PI) * .09 : abs(sin(t * 30)) * rest * .02;
        body.compose(spot.set(c.x, s.y + HIGH + hop, c.z), q.setFromAxisAngle(UP, c.yaw + sin(t * 34) * rest * .02), one); base.setMatrixAt(k, body);
        turn.copy(body).multiply(a.makeTranslation(hinge.x, hinge.y, hinge.z)).multiply(b.makeRotationX(-s.lid - rest * .05)).multiply(a.makeTranslation(-hinge.x, -hinge.y, -hinge.z)); lid.setMatrixAt(k, turn);
        const left = s.t < 0 ? 1 : clamp(1.6 - s.t / 1.1); gold.setMatrixAt(k, turn.copy(body).multiply(a.makeTranslation(0, -.02 - .4 * (1 - left), 0))); gold.setColorAt(k, tone.setRGB(.12 + 1.5 * left, .07 + 1 * left, .03 + .36 * left));
      });
      base.count = lid.count = gold.count = close.length; for (const m of [base, lid, gold]) m.instanceMatrix.needsUpdate = true; if (gold.instanceColor) gold.instanceColor.needsUpdate = true;
      let brightest = null, n = 0;
      for (const c of close) {
        const s = state[c.i], burst = s.t < 0 ? 0 : s.t < 1.7 ? min(1, s.t / .18) * clamp((1.7 - s.t) / 1.1) : -1; if (burst < 0) continue; if (n >= GLOWS) break; const w = glows[n++], pulse = .8 + .2 * sin(t * 2.6 + c.i);
        w.g.visible = true; w.g.position.set(c.x, s.y, c.z); w.halo.scale.setScalar(1.9 + burst * 1.3); w.halo.material.opacity = s.t < 0 ? .5 * pulse : .6 * burst; w.pool.material.opacity = s.t < 0 ? .42 * pulse : .6 * burst; w.pool.scale.setScalar(1 + burst * .5);
        w.ray.visible = burst > 0; w.ray.material.uniforms.power.value = burst * .85; w.ray.material.uniforms.time.value = t * 3;
        const d = w.dust.geometry.attributes.position; for (let i = 0; i < 14; i++) { const u = (t * (.28 + burst * .9 + i % 4 * .05) + i * .618) % 1, r = (.35 + (i * 7 % 5) * .13) * (1 + burst * u), g = i * 2.4 + t * .6; d.setXYZ(i, cos(g) * r, .2 + u * (1.15 + burst * 1.6), sin(g) * r); } d.needsUpdate = true; w.dust.material.opacity = s.t < 0 ? .9 : burst;
        if (!brightest) { brightest = c; lamp.position.set(c.x, s.y + .95, c.z); lamp.intensity = s.t < 0 ? 4.5 * pulse : 3 + 6 * burst; }
      }
      for (; n < GLOWS; n++) glows[n].g.visible = false; if (!brightest || hypot(brightest.x - p.x, brightest.z - p.z) > 22) lamp.intensity = 0;
    },
  };
}
