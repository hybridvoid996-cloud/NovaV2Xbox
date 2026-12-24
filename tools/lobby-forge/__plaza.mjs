// The night festival behind the Nova Royale lobby. Drawn once to a picture.
import * as T from "/vendor/three/three.module.min.js";
const { sin, cos, PI, abs, max, min, floor, hypot } = Math;
let seed = 7; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const board = (w, h, draw) => { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; return t; };
const spot = board(256, 256, (x) => { const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "#fff"); g.addColorStop(.12, "#ffffffb0"); g.addColorStop(.4, "#ffffff36"); g.addColorStop(1, "#ffffff00"); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });

export function plaza() {
  const s = new T.Scene(); s.fog = new T.Fog(0x123a8c, 26, 120);
  const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .72, metalness: 0, ...o }), glow = (color, k = 1) => new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), fog: false });
  const add = (geo, m, x = 0, y = 0, z = 0, ry = 0, to = s) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; to.add(o); return o; };
  const box = (w, h, d, m, x, y, z, ry, to) => add(new T.BoxGeometry(w, h, d), m, x, y, z, ry, to), tube = (r0, r1, h, m, x, y, z, to, n = 20) => add(new T.CylinderGeometry(r0, r1, h, n), m, x, y, z, 0, to);
  const shine = (color, size, x, y, z, a = 1, to = s) => { const p = new T.Sprite(new T.SpriteMaterial({ map: spot, color, transparent: true, opacity: a * .5, blending: T.AdditiveBlending, depthWrite: false, fog: false })); p.scale.setScalar(size); p.position.set(x, y, z); to.add(p); return p; };
  const pool = (color, r, x, z, a = .5) => { const p = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: spot, color, transparent: true, opacity: a * .3, blending: T.AdditiveBlending, depthWrite: false, fog: false })); p.position.set(x, .05 + (seed % 97) * .0004, z); s.add(p); return p; };
  const lamp = (color, k, x, y, z, far = 22) => { const l = new T.PointLight(color, k * .2, far, 1.7); l.position.set(x, y, z); s.add(l); return l; };

  // Sky
  const sky = board(4096, 2048, (x, w, h) => { x.scale(2, 2); w /= 2; h /= 2;
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#02062a"); g.addColorStop(.25, "#071a52"); g.addColorStop(.4, "#0d4a84"); g.addColorStop(.5, "#1f8ca6"); g.addColorStop(1, "#1b7fc0"); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "lighter"; x.filter = "blur(26px)";
    for (let i = 0; i < 46; i++) { x.fillStyle = ["#5b2bd638", "#1a6bff38", "#a02bd630", "#00b7ff24"][i % 4]; x.beginPath(); x.ellipse(rnd(0, w), rnd(60, 400), rnd(60, 260), rnd(14, 52), rnd(-.4, .2), 0, 7); x.fill(); } x.filter = "none";
    for (let i = 0; i < 1500; i++) { const r = rnd() ** 7 * 1.1 + .3; x.fillStyle = "rgba(225,240,255," + rnd(.25, 1) + ")"; x.beginPath(); x.arc(rnd(0, w), rnd(0, 470), r, 0, 7); x.fill(); }
  });
  const dome = new T.Mesh(new T.SphereGeometry(190, 48, 32), new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false })); dome.rotation.y = 1.9; s.add(dome);

  // Lights: a cool moon, a warm town and the colours of the stage.
  s.add(new T.HemisphereLight(0x5a78d8, 0x2b3566, 1.15)); const moon = new T.DirectionalLight(0xa8c4f0, 1.15); moon.position.set(-16, 26, 14); moon.castShadow = true; moon.shadow.mapSize.set(4096, 4096); Object.assign(moon.shadow.camera, { left: -40, right: 40, top: 34, bottom: -30, far: 90 }); moon.shadow.radius = 5; s.add(moon);

  // Ground: worn concrete with a painted ring.
  const ground = board(2048, 2048, (x, w) => {
    x.fillStyle = "#74809e"; x.fillRect(0, 0, w, w); x.filter = "blur(16px)"; for (let i = 0; i < 420; i++) { x.fillStyle = rnd() < .5 ? "#7f9ccd30" : "#2b437a34"; x.beginPath(); x.ellipse(rnd(0, w), rnd(0, w), rnd(20, 190), rnd(12, 80), rnd(0, 3), 0, 7); x.fill(); } x.filter = "none";
    for (let i = 0; i < 9000; i++) { x.fillStyle = rnd() < .5 ? "#a9c4ee24" : "#13235030"; x.fillRect(rnd(0, w), rnd(0, w), rnd(1, 3), rnd(1, 3)); }
    x.strokeStyle = "#22386e88"; x.lineWidth = 3; for (let i = 0; i < 26; i++) { let a = rnd(0, w), b = rnd(0, w), d = rnd(0, 6); x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 9; k++) { d += rnd(-.6, .6); a += cos(d) * 34; b += sin(d) * 34; x.lineTo(a, b); } x.stroke(); }
    x.strokeStyle = "#1f356a70"; x.lineWidth = 5; for (let i = 0; i <= 8; i++) { const p = i * w / 8; x.beginPath(); x.moveTo(p, 0); x.lineTo(p, w); x.moveTo(0, p); x.lineTo(w, p); x.stroke(); }
  }); ground.wrapS = ground.wrapT = T.RepeatWrapping; ground.repeat.set(4, 4); ground.offset.set(.045, .03);
  const floorMesh = add(new T.PlaneGeometry(160, 160).rotateX(-PI / 2), mat(0xffffff, { map: ground, roughness: .5, metalness: .12 }), 0, 0, -30); floorMesh.castShadow = false;
  const ring = board(2048, 2048, (x, w) => {
    const c = w / 2, band = (r, t, color) => { x.strokeStyle = color; x.lineWidth = t; x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke(); };
    band(955, 60, "#1746e8"); band(880, 74, "#1fd0ff"); band(800, 44, "#7a35f2"); x.fillStyle = "#19c8c4"; x.beginPath(); x.arc(c, c, 760, 0, 7); x.fill(); band(690, 30, "#8b3cf5"); 
    x.fillStyle = "#7a35f2"; x.beginPath(); for (let i = 0; i < 20; i++) { const a = i * PI / 10 - PI / 2, r = i % 2 ? 270 : 640; x[i ? "lineTo" : "moveTo"](c + cos(a) * r, c + sin(a) * r); } x.fill();
    x.fillStyle = "#4ff2dd"; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, r = i % 2 ? 150 : 380; x[i ? "lineTo" : "moveTo"](c + cos(a) * r, c + sin(a) * r); } x.fill();
    x.globalCompositeOperation = "destination-out"; for (let i = 0; i < 5200; i++) { x.fillStyle = "rgba(0,0,0," + rnd(.1, .6) + ")"; x.beginPath(); x.ellipse(rnd(0, w), rnd(0, w), rnd(1, 15), rnd(1, 5), rnd(0, 3), 0, 7); x.fill(); }
  });
  const paint = add(new T.PlaneGeometry(19, 12.5).rotateX(-PI / 2), mat(0x9aa6c8, { map: ring, transparent: true, roughness: .4, emissive: 0xffffff, emissiveMap: ring, emissiveIntensity: .05 }), 0, .02, -13.6); paint.castShadow = false;

  // Houses
  const siding = (color) => { const t = board(512, 512, (x, w) => { x.fillStyle = color; x.fillRect(0, 0, w, w); for (let i = 0; i < 16; i++) { x.fillStyle = "#0000002c"; x.fillRect(0, i * 32 + 25, w, 7); x.fillStyle = "#ffffff20"; x.fillRect(0, i * 32, w, 4); for (let k = 0; k < 3; k++) { x.fillStyle = "#00000018"; x.fillRect(rnd(0, w), i * 32, 3, 28); } } }); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 1); return mat(0xffffff, { map: t }); };
  const shingle = mat(0xffffff, { map: board(512, 512, (x, w) => { x.fillStyle = "#33427e"; x.fillRect(0, 0, w, w); for (let j = 0; j < 14; j++) for (let i = -1; i < 12; i++) { x.fillStyle = ["#3d4e92", "#2c3a73", "#46589f", "#36468a"][floor(rnd(0, 4))]; x.fillRect(i * 48 + (j % 2) * 24 + 2, j * 37 + 2, 44, 32); } }) });
  const white = mat(0xd7e6ff), warm = [0xffc65a, 0xffa23d, 0xffe08a];
  function house(x, z, ry, w, h, d, color, { sign, awning } = {}) {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; s.add(g); const wall = siding(color); box(w, h, d, wall, 0, h / 2, 0, 0, g); box(w + .3, .35, d + .3, mat(0x46598f, { roughness: .9 }), 0, .17, 0, 0, g);
    const rise = d * .42, tri = new T.Shape([new T.Vector2(-d / 2, 0), new T.Vector2(d / 2, 0), new T.Vector2(0, rise)]), gable = add(new T.ExtrudeGeometry(tri, { depth: w, bevelEnabled: false }), wall, w / 2, h, 0, -PI / 2, g); gable.rotation.y = -PI / 2;
    for (const k of [-1, 1]) { const len = hypot(d / 2, rise) + .5, p = box(w + .8, .16, len, shingle, 0, h + rise / 2 + .02, k * d / 4, 0, g); p.rotation.x = k * Math.atan2(rise, d / 2); }
    for (const k of [-1, 1]) box(.16, h, .16, white, k * w / 2, h / 2, d / 2, 0, g);
    const rows = floor(h / 2.7), cols = max(1, floor(w / 2.3)); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const px = (c - (cols - 1) / 2) * (w / cols), py = 1.6 + r * 2.7, lit = rnd() < .68, tone = warm[floor(rnd(0, 3))]; if (r === 0 && c === floor(cols / 2)) { box(1.35, 2.45, .16, white, px, 1.25, d / 2 + .03, 0, g); box(1.1, 2.25, .2, mat(0x7a3150), px, 1.14, d / 2 + .05, 0, g); continue; }
      box(1.34, 1.64, .14, white, px, py, d / 2 + .03, 0, g); box(1.08, 1.38, .18, lit ? glow(tone, 1.15) : mat(0x24449a, { roughness: .15, metalness: .4 }), px, py, d / 2 + .04, 0, g); box(.07, 1.38, .22, white, px, py, d / 2 + .05, 0, g); box(1.08, .07, .22, white, px, py, d / 2 + .05, 0, g); if (lit) shine(tone, 3.4, px, py, d / 2 + .4, .34, g);
    }
    if (awning) for (let i = 0; i < 10; i++) { const a = box(w / 10, .08, 1.7, mat(i % 2 ? 0xf3f7ff : awning), -w / 2 + (i + .5) * w / 10, 2.95, d / 2 + .75, 0, g); a.rotation.x = .38; }
    if (sign) { const [text, tone] = sign, t = board(1024, 256, (x2) => { x2.font = "italic 900 170px Inter,sans-serif"; x2.textAlign = "center"; x2.textBaseline = "middle"; x2.lineWidth = 12; x2.shadowColor = tone; x2.shadowBlur = 46; x2.strokeStyle = tone; x2.strokeText(text, 512, 132); x2.strokeText(text, 512, 132); x2.shadowBlur = 0; x2.lineWidth = 4; x2.strokeStyle = "#fff"; x2.strokeText(text, 512, 132); }); const p = new T.Mesh(new T.PlaneGeometry(w * .82, w * .205), new T.MeshBasicMaterial({ map: t, transparent: true, fog: false })); p.position.set(0, 3.95, d / 2 + .3); g.add(p); shine(tone, w * 1.1, 0, 3.9, d / 2 + 1, .4, g); const l = new T.PointLight(tone, 7, 13, 1.7); l.position.set(0, 3.7, d / 2 + 1.6); g.add(l); }
    return g;
  }
  house(-20.5, -8, 1.12, 9.5, 6.1, 7, "#5b78c4", { sign: ["ARCADE", "#48ff9e"], awning: 0x7b3ff2 }); house(-18.5, -19.5, .75, 8, 6.4, 6.4, "#8fa5dc"); house(-13.4, -29, .3, 6.6, 5.2, 6, "#6f92d8", { sign: ["DINER", "#ff5bd0"] }); house(-24, -29, .6, 8, 8.6, 7, "#4c62ac");
  house(19.6, -27, -.42, 7.5, 5.6, 6, "#7b9be0", { sign: ["SURF", "#39e6ff"] }); house(27, -19, -.8, 9, 7.4, 7, "#5a6fbd");

  // Palms, round trees and bushes
  const bark = mat(0x8c6d86), leaf = [0x1fb589, 0x18a08c, 0x35cf8c].map((c) => mat(c, { side: T.DoubleSide, roughness: .6 }));
  function frond(len) { const n = 9, p = [], ix = []; for (let i = 0; i <= n; i++) { const t = i / n, y = .5 * t - 1.75 * t * t, w = sin(min(1, t * 1.15 + .07) * PI) * .36 * (i % 2 ? 1 : .72); p.push(t * len, y * len * .45, 0, t * len - .1, y * len * .45 - .16 * w, w, t * len - .1, y * len * .45 - .16 * w, -w); if (i < n) { const a = i * 3; ix.push(a, a + 1, a + 4, a, a + 4, a + 3, a, a + 3, a + 5, a, a + 5, a + 2); } } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
  function palm(x, z, h, lean = .5) { const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = rnd(0, 6); s.add(g); for (let i = 0; i < 11; i++) { const t = i / 11; const b = tube(.17 - t * .05, .23 - t * .06, h / 11 * 1.05, bark, lean * t * t * 1.6, h * (t + .045), 0, g, 10); b.rotation.z = -lean * t * .42; } for (let i = 0; i < 13; i++) { const f = add(frond(rnd(2.3, 3)), leaf[i % 3], lean * 1.6, h, 0, i / 13 * PI * 2 + rnd(-.1, .1), g); f.rotation.z = i % 2 ? .26 : -.06; } for (let i = 0; i < 3; i++) add(new T.SphereGeometry(.17, 12, 10), mat(0x6e4a3e), lean * 1.6 + cos(i * 2) * .2, h - .18, sin(i * 2) * .2, 0, g); }
  palm(-12.2, -14.5, 6.6); palm(-9.8, -23, 6.2, -.4); palm(9.6, -23.5, 6.4, .5); palm(14.6, -15.6, 7.2, -.5); palm(-26, -14, 8.4, .4); palm(23.4, -12.5, 8, .6); palm(-16.2, -34, 9, .3); palm(15, -35, 9.4, -.3);
  const bush = (x, z, r, tone = 0x1c8f86) => { for (let i = 0; i < 7; i++) add(new T.IcosahedronGeometry(r * rnd(.55, .9), 2), mat(tone, { flatShading: true }), x + rnd(-r, r) * .8, r * rnd(.35, 1), z + rnd(-r, r) * .5); };
  for (const [x, z, r] of [[-15.6, -13, .9], [-14.4, -23.5, 1.4], [16.5, -20.5, 1.5], [21, -15, 1.1], [12.6, -28, 1.8], [-9.5, -31, 2.1], [30, -13, 1.7]]) bush(x, z, r); for (let i = 0; i < 26; i++) bush(-52 + i * 4.2, -46 - rnd(0, 9), rnd(2.6, 4.8), 0x135c8c);
  // Hills with tiny lights far away
  for (let i = 0; i < 9; i++) add(new T.IcosahedronGeometry(rnd(15, 25), 2), mat([0x1a47a4, 0x17388f, 0x2054b0][i % 3], { flatShading: true }), -84 + i * 21, -8, -84 - rnd(0, 12)); for (let i = 0; i < 60; i++) shine(warm[i % 3], rnd(.5, 1.3), rnd(-72, 72), rnd(1, 7), -62, .85);

  // Stage
  const steel = mat(0x8fb0ea, { metalness: .75, roughness: .32 }), black = mat(0x18234f, { roughness: .45 }), Z = -25;
  box(17, 1.35, 7.5, black, 0, .67, Z, 0); box(17.2, .14, 7.7, steel, 0, 1.38, Z, 0); for (let i = 0; i < 24; i++) box(.34, .12, .06, glow(i % 2 ? 0x34e7ff : 0xb75cff, 1.5), -8.05 + i * .7, .72, Z + 3.78);
  const truss = (a, b, w = .62) => { const g = new T.Group(), A = new T.Vector3(...a), B = new T.Vector3(...b), L = A.distanceTo(B); g.position.copy(A); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.clone().sub(A).normalize()); s.add(g); for (const i of [-1, 1]) for (const k of [-1, 1]) tube(.055, .055, L, steel, i * w / 2, L / 2, k * w / 2, g, 8); const n = Math.round(L / w); for (let i = 0; i < n; i++) for (const k of [-1, 1]) for (const side of [0, 1]) { const b1 = tube(.03, .03, w * 1.38, steel, side ? k * w / 2 : 0, (i + .5) * L / n, side ? 0 : k * w / 2, g, 6); b1.rotation[side ? "x" : "z"] = (i % 2 ? 1 : -1) * PI / 4; } };
  for (const x of [-8.2, 8.2]) { truss([x, 0, Z + 3], [x, 9.2, Z + 3]); truss([x, 0, Z - 3], [x, 9.2, Z - 3]); truss([x, 9, Z - 3], [x, 9, Z + 3]); } truss([-8.6, 9, Z + 3], [8.6, 9, Z + 3], .8); truss([-8.6, 7.6, Z + 1], [8.6, 7.6, Z + 1]); truss([-8.6, 9, Z - 3], [8.6, 9, Z - 3]);
  const wallpaper = board(1536, 640, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, "#1d1bd0"); g.addColorStop(.5, "#0aa7ef"); g.addColorStop(1, "#a42af0"); x.fillStyle = g; x.fillRect(0, 0, w, h); x.save(); x.translate(w / 2, h * .54); for (let i = 0; i < 40; i++) { x.rotate(PI / 20); x.fillStyle = i % 2 ? "#ffffff24" : "#0b0b7a2a"; x.beginPath(); x.moveTo(0, 0); x.lineTo(1100, -70); x.lineTo(1100, 70); x.fill(); } x.restore(); x.font = "italic 900 330px Inter,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.shadowColor = "#0ff"; x.shadowBlur = 50; x.fillStyle = "#fff"; x.fillText("NOVA", w / 2 - 12, h * .54); });
  box(13.4, 5.7, .3, black, 0, 4.65, Z - 2.4); const screen = new T.Mesh(new T.PlaneGeometry(13, 5.35), new T.MeshBasicMaterial({ map: wallpaper, color: 0xb0b0b0, fog: false })); screen.position.set(0, 4.65, Z - 2.2); s.add(screen); shine(0x2aa8ff, 24, 0, 4.6, Z - 1, .2); lamp(0x37a8ff, 150, 0, 5, Z + 2, 28);
  for (let i = 0; i < 9; i++) { const x = -6.8 + i * 1.7, tone = [0x8dfcff, 0xffffff, 0xc58bff][i % 3], can = tube(.2, .3, .5, black, x, 8.45, Z + 3.35); can.rotation.x = -.7; const bulb = add(new T.CircleGeometry(.25, 20), glow(tone, 2.4), x, 8.27, Z + 3.57); bulb.rotation.x = .55; shine(tone, 2.8, x, 8.2, Z + 3.8, .95); }
  for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { box(2, 1.5, 1.4, black, k * 10.3, .8 + i * 1.55, Z + 2.8, k * -.16); for (const q of [-.45, .45]) { const c = add(new T.CylinderGeometry(.36, .36, .05, 24).rotateX(PI / 2), mat(0x46589c, { metalness: .5, roughness: .35 }), k * 10.3 + q, .8 + i * 1.55, Z + 3.55, 0); add(new T.SphereGeometry(.15, 14, 10), mat(0x9ab6f2), c.position.x, c.position.y, Z + 3.57); } }
  // Drums, keys and boxes on stage
  for (const [x, r, h] of [[-2.7, .55, .7], [-1.7, .42, .6], [-3.6, .4, .55]]) { tube(r, r, h, mat(0xe0459b, { roughness: .35 }), x, 1.45 + h, Z + 1.6); tube(r * 1.02, r * 1.02, .06, white, x, 1.48 + h * 1.5, Z + 1.6); } box(2, .16, .6, black, 3, 2.45, Z + 1.6); for (const k of [-1, 1]) box(.08, 1, .08, steel, 3 + k * .8, 1.95, Z + 1.6);
  // Crowd barriers
  for (let i = 0; i < 14; i++) { const x = -15.6 + i * 2.4; if (abs(x) < .1) continue; for (const y of [.18, 1.15]) { const r = tube(.04, .04, 2.25, steel, x, y, Z + 6.2, s, 8); r.rotation.z = PI / 2; } for (let k = 0; k < 12; k++) tube(.018, .018, .97, steel, x - 1.05 + k * .19, .66, Z + 6.2, s, 6); }

  // Neon pylons with hovering stars
  const star = (r, d) => { const p = []; for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, q = i % 2 ? r * .5 : r; p.push(new T.Vector2(cos(a) * q, sin(a) * q)); } const g = new T.ExtrudeGeometry(new T.Shape(p), { depth: d, bevelEnabled: true, bevelSize: r * .1, bevelThickness: r * .16, bevelSegments: 5 }); g.translate(0, 0, -d / 2); return g; };
  for (const [x, z, tone, tint] of [[-7.4, -19, 0x2fe9ff, 0xff4fd8], [10.8, -17.4, 0x2fe9ff, 0xff4fd8]]) {
    box(.85, 6.4, .85, mat(0x2c46a8), x, 3.2, z); for (let i = 0; i < 9; i++) { box(.93, .1, .93, glow(i % 2 ? 0xb75cff : tone, 1.5), x, .6 + i * .68, z); if (i < 8) box(.4, .12, .96, glow(tone, 1.2), x, .94 + i * .68, z); } shine(tone, 6, x, 3.2, z + .5, .3); lamp(tone, 42, x, 3, z + 2, 14); pool(tone, 4.5, x, z + 1.4, .5);
    const g = add(star(1.35, .42), mat(tint, { emissive: tint, emissiveIntensity: .35, roughness: .25 }), x, 8.3, z, x < 0 ? .3 : -.3); g.rotation.z = .12; const o = add(new T.TorusGeometry(1.95, .13, 14, 60), mat(0x9af4ff, { emissive: tone, emissiveIntensity: .7 }), x, 8.2, z); o.rotation.x = PI / 2 - .2; shine(tint, 8, x, 8.2, z, .5); lamp(tint, 55, x, 7, z + 2.4, 16);
  }
  // Street lamps
  for (const [x, z, k] of [[-10.6, -7.4, 1], [15, -8.5, -1], [-16.8, -15.8, 1]]) { tube(.09, .14, 6.2, steel, x, 3.1, z); const arm = tube(.06, .06, 1.7, steel, x + k * .75, 6.2, z); arm.rotation.z = PI / 2 - k * .12; box(1.05, .2, .42, black, x + k * 1.55, 6.32, z); box(.9, .05, .34, glow(0xfff0c4, 2.4), x + k * 1.55, 6.2, z); shine(0xffe9b8, 5, x + k * 1.55, 6.15, z + .2, .95); lamp(0xffdf9e, 70, x + k * 1.55, 5.7, z + .4, 17); pool(0xffdca0, 4.6, x + k * 1.6, z + .4, .55); }
  // Strings of bulbs and flags
  const strand = (a, b, sag, n, flags) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), at = (t) => A.clone().lerp(B, t).add(new T.Vector3(0, -sag * 4 * t * (1 - t), 0)); add(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => at(i / 11))), 40, .025, 5), black); for (let i = 1; i < n; i++) { const p = at(i / n); if (flags) { const f = add(new T.ShapeGeometry(new T.Shape([new T.Vector2(-.22, 0), new T.Vector2(.22, 0), new T.Vector2(0, -.52)])), new T.MeshStandardMaterial({ color: [0xff4fa8, 0xffd23f, 0x35d6ff, 0x8b5bff, 0x4bea9a][i % 5], side: T.DoubleSide, emissive: 0x334488, emissiveIntensity: .3 }), p.x, p.y, p.z); f.rotation.y = Math.atan2(B.x - A.x, B.z - A.z) - PI / 2; } else { const tone = [0xffd37a, 0xff8ade, 0x8ff2ff, 0xffe8b0][i % 4]; add(new T.SphereGeometry(.095, 10, 8), glow(tone, 2.2), p.x, p.y - .1, p.z); shine(tone, 1.35, p.x, p.y - .1, p.z, .85); } } };
  strand([-9.1, 6, -7.4], [-7.4, 6.5, -19], .9, 17); strand([-16, 6.6, -6.4], [-9.1, 6.1, -7.4], .8, 12); strand([-7.4, 6.4, -19], [-8.2, 8.8, -22], .5, 7); strand([10.8, 6.5, -17.4], [8.2, 8.8, -22], .5, 8); strand([13.4, 6, -8.5], [10.8, 6.4, -17.4], .9, 15); strand([15, 6.2, -8.5], [25, 7.6, -13], 1.1, 16); strand([-15.6, 5, -14], [-8.2, 6.6, -22], 1, 18, true); strand([10.8, 5.6, -17.4], [20, 5, -21], .9, 18, true); strand([-8.4, 6.6, -21.8], [8.4, 6.6, -21.8], .55, 30, true);

  // Tent, fence, crates and tables
  { const x = 14.8, z = -12.6, r = 2.9; for (let i = 0; i < 12; i++) { const g = new T.ConeGeometry(r, 1.9, 1, 1, true, i * PI / 6, PI / 6); add(g, mat(i % 2 ? 0xb026d6 : 0x6b1fc4, { side: T.DoubleSide, emissive: 0x7a1fd0, emissiveIntensity: .28 }), x, 3.95, z); const v = new T.CylinderGeometry(r, r, .42, 1, 1, true, i * PI / 6, PI / 6); add(v, mat(i % 2 ? 0xd453f0 : 0x8733dc, { side: T.DoubleSide }), x, 2.8, z); } for (let i = 0; i < 4; i++) tube(.06, .06, 3, steel, x + cos(i * PI / 2 + .8) * r * .9, 1.5, z + sin(i * PI / 2 + .8) * r * .9, s, 8); add(star(.36, .1), glow(0xffd65a, 1.6), x, 5.1, z); lamp(0xff77e0, 46, x, 2.3, z, 11); pool(0xd050ff, 4.2, x, z, .5); box(2.6, 1, .9, mat(0x8a5fc0), x, .5, z + .5); for (let i = 0; i < 4; i++) tube(.12, .1, .36, glow([0x5dffc9, 0xffb84a, 0xff6fd0, 0x5ad3ff][i], 1.2), x - .9 + i * .6, 1.2, z + .6, s, 12); }
  for (let i = 0; i < 30; i++) { const x = 11.8 + i * .52, z = -20.4 + i * .1; const p = box(.42, 1.7 + (i % 3) * .06, .1, white, x, .85, z); p.rotation.y = -.19; } for (let i = 0; i < 20; i++) box(.42, 1.6, .1, white, -20 + i * .5, .8, -13.4 - i * .28, .5);
  const wood = mat(0xa9764f); for (const [x, z, k] of [[-13.4, -10.6, 1.1], [-12.5, -9.9, .8], [-13.1, -10.4, .7], [12.2, -9.8, 1]]) { box(k, k, k, wood, x, k / 2 + (x === -13.1 ? 1.1 : 0), z, rnd(0, 1)); } for (const [x, z, c] of [[11.2, -10.4, 0xff5a7a], [11.7, -10.9, 0x3ccfff]]) { tube(.42, .42, 1.1, mat(c, { roughness: .4 }), x, .55, z); }

  // Balloons
  const balloon = (x, y, z, r, c) => { const b = add(new T.SphereGeometry(r, 28, 22).scale(1, 1.18, 1), mat(c, { roughness: .16, emissive: c, emissiveIntensity: .12 }), x, y, z); tube(.012, .012, y * .7, mat(0xdfeaff), x, y - r - y * .35, z, s, 5); return b; }, hues = [0xff4fc0, 0x3ddcff, 0x7a5bff, 0x52f0a0, 0xffcf4a];
  for (const [x, y, z] of [[-14.8, 6.6, -11.6], [-11.5, 5.2, -12.5], [-17.4, 4.4, -9.8], [12.2, 5.4, -11], [18.6, 7, -14], [-6.1, 5.4, -23], [6.4, 5.8, -23.4]]) for (let i = 0; i < 3; i++) balloon(x + rnd(-.55, .55), y + rnd(-.6, .6), z + rnd(-.3, .3), rnd(.36, .56), hues[floor(rnd(0, 5))]);
  // Two hot air balloons
  for (const [x, y, z, r, a, b] of [[-31, 21, -60, 5.2, 0x7a35f2, 0x35e4ff], [9.5, 25, -66, 4.4, 0xff4fa8, 0xffd23f]]) { for (let i = 0; i < 16; i++) add(new T.SphereGeometry(r, 3, 24, i * PI / 8, PI / 8).scale(1, 1.14, 1), mat(i % 2 ? a : b, { emissive: i % 2 ? a : b, emissiveIntensity: .16, side: T.DoubleSide, fog: false }), x, y, z); box(1.5, 1.1, 1.5, wood, x, y - r * 1.75, z); for (const i of [-1, 1]) for (const k of [-1, 1]) tube(.04, .04, r * .75, black, x + i * .7, y - r * 1.4, z + k * .7, s, 5); shine(0xffd48a, 7, x, y - r * 1.1, z + r, .5); }

  // Searchlights
  const beam = (x, z, lean, tilt, tone, a = .3, h = 60, w = 3) => { const g = new T.CylinderGeometry(w, .22, h, 40, 1, true).translate(0, h / 2, 0), m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(tone) }, a: { value: a } }, vertexShader: "varying vec2 q;varying vec3 n,v;void main(){q=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}", fragmentShader: "varying vec2 q;varying vec3 n,v;uniform vec3 c;uniform float a;void main(){float e=pow(abs(dot(normalize(n),normalize(v))),2.2);gl_FragColor=vec4(c,.42*a*e*pow(1.-q.y,1.5));}" }); const o = new T.Mesh(g, m); o.position.set(x, .4, z); o.rotation.set(tilt, 0, lean); s.add(o); shine(tone, 3, x, .6, z, .9); };
  beam(-12, -27, .3, .05, 0xa04dff, .75); beam(-6, -30, .12, 0, 0x3fb7ff, .6); beam(6.5, -30, -.14, 0, 0xa04dff, .7); beam(13, -27, -.34, .05, 0x3fe0ff, .7); beam(-23, -24, -.12, 0, 0x4d7dff, .65); beam(24, -26, .16, 0, 0xc04dff, .7);
  for (let i = 0; i < 5; i++) { const x = -5.2 + i * 2.6, tone = [0x49e8ff, 0xc264ff][i % 2]; pool(tone, 3.2, x * 1.5, Z + 7.6, .55); }
  for (const [c, k, x, y, z] of [[0x43ff9a, 60, -14.5, 1, -11], [0xa83bff, 90, -20, 6, -13], [0x2fffc0, 70, 9.5, 1.4, -21], [0xff4fd0, 70, 18, 4, -18], [0x37ff9e, 50, -11, 1.4, -21], [0xffb45a, 60, -15, 2.4, -6], [0xffb45a, 50, 19, 2.6, -20]]) { lamp(c, k, x, y, z, 15); pool(c, 3.4, x, z + 1, .7); }
  pool(0x2f9bff, 14, 0, -3.5, .5); pool(0x7a4dff, 9, -9, -4, .35); pool(0x2fe0ff, 9, 9, -4, .3); lamp(0x55b8ff, 60, 0, 4, -2, 20);
  for (let i = 0; i < 90; i++) shine([0xffffff, 0x9fe8ff, 0xe0a8ff][i % 3], rnd(.07, .22), rnd(-14, 14), rnd(.4, 9), rnd(-20, -4), rnd(.4, .9));
  return s;
}
export function paint(w, h) {
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(w, h, false); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const cam = new T.PerspectiveCamera(47, w / h, .1, 400); cam.position.set(0, 2.35, 5.4); cam.lookAt(0, 3.15, -14); r.render(plaza(), cam);
  return finish(r.domElement, w, h);
}
// Bloom, colour and a soft vignette.
export function finish(src, w, h, bloom = .5) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.filter = "saturate(.92) contrast(1.06)"; x.drawImage(src, 0, 0); x.filter = "none";
  const b = document.createElement("canvas"); b.width = w >> 2; b.height = h >> 2; const y = b.getContext("2d"); y.filter = "brightness(.62) contrast(2.6)"; y.drawImage(src, 0, 0, b.width, b.height); x.globalCompositeOperation = "lighter";
  for (const [px, a] of [[8, .5], [26, .4], [70, .32]]) { x.globalAlpha = a * bloom; x.filter = `blur(${px}px)`; x.drawImage(b, 0, 0, w, h); } x.filter = "none"; x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; return c;
}
