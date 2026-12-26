// What makes the waiting island feel alive: the star over the pool, strings of
// lights, the dance floor, hot air balloons and the board that counts down.
import * as T from "/vendor/three/three.module.min.js";
const { sin, cos, PI, hypot, max, floor, abs } = Math, V = T.Vector3;
const clock = { value: 0 }, warm = ["#ffd98a", "#ff9ad5", "#8ff0ff", "#ffe27a", "#b9a2ff"];
let spot;
const glowMap = () => { if (spot) return spot; const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, "#fff"); f.addColorStop(.25, "#ffffffa0"); f.addColorStop(1, "#fff0"); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return spot = new T.CanvasTexture(c); };
const halo = (color, size, opacity = .6) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowMap(), color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; };
const light = (fragment, extra = {}) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { time: clock, ...extra }, vertexShader: "varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "uniform float time;varying vec2 at;void main(){" + fragment + "}" });
// A five pointed star with a raised ridge on every arm.
function starShape(R, r, deep) {
  const pos = [], ring = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2 + PI / 2, k = i % 2 ? r : R; return [cos(a) * k, sin(a) * k, 0]; });
  for (const s of [1, -1]) ring.forEach((p, i) => { const q = ring[(i + 1) % 10], tip = [0, 0, deep * s]; pos.push(...(s > 0 ? [tip, p, q] : [tip, q, p]).flat()); });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
const bulb = new T.SphereGeometry(.085, 8, 6), cable = new T.MeshLambertMaterial({ color: 0x2b3048 });

export const dockSights = {
  star(e, spinning) {
    const g = new T.Group(), gold = new T.MeshPhongMaterial({ color: 0xffc62e, emissive: 0xd97a00, emissiveIntensity: .38, specular: 0xffffff, shininess: 90, flatShading: true }), star = new T.Mesh(starShape(1.75, .82, .55), gold);
    const inner = new T.Mesh(starShape(1.05, .48, .72), new T.MeshPhongMaterial({ color: 0xfff1b8, emissive: 0xffc24a, emissiveIntensity: .5, specular: 0xffffff, shininess: 120, flatShading: true })); star.add(inner); star.position.y = 2.9; g.add(star);
    const steel = new T.MeshPhongMaterial({ color: 0x4f83ff, emissive: 0x1b4bd8, emissiveIntensity: .55, specular: 0xffffff, shininess: 100 }), rings = [[2.5, .075, .35], [2.95, .05, -.6]].map(([r, w, lean]) => { const m = new T.Mesh(new T.TorusGeometry(r, w, 8, 56), steel); m.rotation.x = PI / 2 + lean; m.position.y = 2.9; for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.OctahedronGeometry(w * 3.2), gold), a = i / 6 * PI * 2; b.position.set(cos(a) * r, sin(a) * r, 0); m.add(b); } g.add(m); return m; });
    const shine = halo("#ffb52e", 8.5, .42); shine.position.y = 2.9; g.add(shine);
    const pillar = new T.Mesh(new T.CylinderGeometry(1.5, .55, 26, 24, 1, true).translate(0, 13, 0), light("float up=at.y,s=.55+.45*sin(at.x*25.13+time*1.4+up*5.);gl_FragColor=vec4(1.,.78,.32,.2*(1.-up)*(1.-up)*s);")); g.add(pillar);
    g.position.set(e.x, e.y, e.z); spinning.push((t) => { star.rotation.y = t * .7; star.position.y = 2.9 + sin(t * 1.3) * .18; rings[0].rotation.z = t * .5; rings[1].rotation.z = -t * .34; rings[0].rotation.y = sin(t * .4) * .2; shine.material.opacity = .36 + sin(t * 2.1) * .08; }); return g;
  },
  pool(e, spinning) {
    const m = new T.Mesh(new T.PlaneGeometry(5, 5, 1, 1).rotateX(-PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: clock }, vertexShader: "varying vec2 at;void main(){at=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float time;varying vec2 at;void main(){float r=length(at),w=0.;for(int i=0;i<4;i++){float f=float(i);vec2 c=vec2(sin(f*2.4),cos(f*2.4))*1.7;w+=sin(length(at-c)*7.-time*3.2+f);}
      float ring=smoothstep(.55,.95,w*.3+.2),near=1.-smoothstep(.9,2.4,r);vec3 c=mix(vec3(.05,.42,.72),vec3(.24,.86,.95),.5+.14*w);c+=ring*vec3(.5,.55,.5)+near*vec3(.42,.28,.04);gl_FragColor=vec4(c,.86);\n#include <colorspace_fragment>\n}` })), g = new T.Group(); g.add(m);
    // Four jets of water bend in from the corners.
    const n = 72, drops = new T.InstancedMesh(new T.SphereGeometry(.07, 6, 5), new T.MeshBasicMaterial({ color: 0xc9f6ff, transparent: true, opacity: .85 }), n), at = new T.Matrix4(); drops.frustumCulled = false; g.add(drops); g.position.set(e.x, e.y, e.z);
    spinning.push((t, p) => { if (hypot(p.x - e.x, p.z - e.z) > 90) return; for (let i = 0; i < n; i++) { const k = (t * .85 + i * .0556 * 4.03) % 1, a = (i % 4) * PI / 2 + PI / 4, r = 3.7 - 2.5 * k, s = 1.25 - .5 * k; at.makeScale(s, s, s).setPosition(cos(a) * r, .45 + 5.2 * k * (1 - k), sin(a) * r); drops.setMatrixAt(i, at); } drops.instanceMatrix.needsUpdate = true; }); return g;
  },
  beacon(e, spinning) {
    const g = new T.Group(), m = new T.Mesh(new T.SphereGeometry(.3, 14, 10), new T.MeshBasicMaterial({ color: 0xffd25e })), glow = halo("#ffb52e", 3.4, .7); g.add(m, glow); g.position.set(e.x, e.y, e.z);
    const side = e.x * .13; spinning.push((t) => { const k = max(0, sin(t * 3.2 + side)); glow.material.opacity = .15 + .75 * k; m.material.color.setRGB(1, .45 + .45 * k, .1 + .3 * k); }); return g;
  },
  bulbs(e, spinning) {
    const a = new V(...e.from), b = new V(...e.to), far = a.distanceTo(b), n = max(4, floor(far / .85)), sag = far * .09, at = (k) => new V().lerpVectors(a, b, k).setY(a.y + (b.y - a.y) * k - sag * 4 * k * (1 - k)), g = new T.Group();
    g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => at(i / 8))), 16, .022, 4), cable));
    const m = new T.InstancedMesh(bulb, new T.MeshBasicMaterial({ toneMapped: false }), n), p = new T.Matrix4(), c = new T.Color(), tones = Array.from({ length: n }, (_, i) => new T.Color(warm[i % warm.length]));
    for (let i = 0; i < n; i++) { m.setMatrixAt(i, p.setPosition(at((i + .5) / n).add(new V(0, -.1, 0)))); m.setColorAt(i, tones[i]); } m.computeBoundingSphere(); g.add(m); let last = -1;
    spinning.push((t) => { const beat = floor(t * 3); if (beat === last) return; last = beat; for (let i = 0; i < n; i++) m.setColorAt(i, c.copy(tones[i]).multiplyScalar((i + beat) % 3 ? .75 : 1.5)); m.instanceColor.needsUpdate = true; }); return g;
  },
  floor(e, spinning) {
    const g = new T.Group(), top = new T.Mesh(new T.PlaneGeometry(9.6, 9.6).rotateX(-PI / 2), new T.ShaderMaterial({ uniforms: { time: clock }, vertexShader: "varying vec2 at;void main(){at=uv*8.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform float time;varying vec2 at;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
      void main(){vec2 c=floor(at),f=abs(fract(at)-.5);float beat=time*2.1,step_=floor(beat),k=fract(beat);float a=h(c+step_*.37),b=h(c+(step_+1.)*.37),wave=.5+.5*sin(length(c-3.5)*1.4-time*4.2);
      float hue=mix(a,b,smoothstep(.6,1.,k))*.55+.45*wave;vec3 col=.55+.45*cos(6.283*(hue+vec3(0.,.33,.62)));float lit=.35+.85*pow(1.-k,2.)*step(.45,a)+.35*wave;
      float edge=smoothstep(.5,.44,max(f.x,f.y)),in_=smoothstep(.46,.1,max(f.x,f.y));gl_FragColor=vec4(mix(vec3(.02,.025,.06),col*lit*(.65+.5*in_),edge),1.);\n#include <colorspace_fragment>\n}` })); top.position.y = .02; g.add(top);
    const beams = []; for (const [x, z, c] of [[-4.8, -4.8, "#ff5ad0"], [-4.8, 4.8, "#5cf0ff"], [4.8, -4.8, "#ffd25e"], [4.8, 4.8, "#8f6bff"]]) { const col = new T.Color(c), m = new T.Mesh(new T.CylinderGeometry(.05, 1.15, 6.4, 18, 1, true).translate(0, -3.2, 0), light("float k=1.-at.y;gl_FragColor=vec4(tint,.34*(1.-k)*(.8+.2*sin(time*9.)));", { tint: { value: col } })); m.material.fragmentShader = "uniform vec3 tint;" + m.material.fragmentShader; m.position.set(x, 4.9, z); const lamp = halo(c, 1.1, .8); lamp.position.copy(m.position); g.add(m, lamp); beams.push([m, x, z]); }
    g.position.set(e.x, e.y, e.z); spinning.push((t) => beams.forEach(([m, x, z], i) => { m.rotation.x = -z * .1 + sin(t * 1.5 + i * 2) * .42; m.rotation.z = x * .1 + cos(t * 1.2 + i) * .42; })); return g;
  },
  board(e, spinning) {
    const c = document.createElement("canvas"); c.width = 768; c.height = 256; const ink = c.getContext("2d"), map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 4;
    const g = new T.Group(), frame = new T.Mesh(new T.BoxGeometry(5.8, 1.95, .22), new T.MeshLambertMaterial({ color: 0x1d2a52 })), trim = new T.Mesh(new T.BoxGeometry(6, .12, .3), new T.MeshLambertMaterial({ color: 0xffd25e })); trim.position.y = 1; const low = trim.clone(); low.position.y = -1; g.add(frame, trim, low);
    for (const s of [1, -1]) { const m = new T.Mesh(new T.PlaneGeometry(5.6, 1.86), new T.MeshBasicMaterial({ map, toneMapped: false })); m.position.z = s * .115; if (s < 0) m.rotation.y = PI; g.add(m); }
    g.position.set(e.x, e.y, e.z); let said = "";
    const paint = (left) => { const text = left === null ? "BOARDING" : left > 0 ? floor(left / 60) + ":" + String(left % 60).padStart(2, "0") : "GO!"; if (text === said) return; said = text; const hot = left !== null && left <= 5;
      const f = ink.createLinearGradient(0, 0, 0, 256); f.addColorStop(0, hot ? "#7a1530" : "#14235c"); f.addColorStop(1, hot ? "#3a0a1c" : "#0a1236"); ink.fillStyle = f; ink.fillRect(0, 0, 768, 256); ink.fillStyle = "#ffffff10"; for (let y = 0; y < 256; y += 8) ink.fillRect(0, y, 768, 3);
      ink.textBaseline = "middle"; ink.fillStyle = "#8ff0ff"; ink.font = "900 italic 46px Inter,sans-serif"; ink.textAlign = "left"; ink.fillText("NEXT BUS", 40, 84); ink.fillStyle = "#ffffffc0"; ink.font = "700 32px Inter,sans-serif"; ink.fillText("Break. Build. Dance.", 40, 164); ink.textAlign = "right"; ink.fillStyle = hot ? "#fff" : "#ffd95a"; ink.font = "900 " + (text.length > 5 ? 74 : 150) + "px Inter,sans-serif"; ink.fillText(text, 732, 136); map.needsUpdate = true; };
    paint(null); g.userData.paint = paint; return g;
  },
  balloon(e, spinning) {
    const g = new T.Group(), sets = [["#ff5a4d", "#fff3df"], ["#2f8fe0", "#ffd95a"], ["#8a4fd0", "#8ff0ff"], ["#1fa58a", "#fff3df"]][e.tone % 4], bag = new T.LatheGeometry([[.95, -4.4], [1.5, -3.4], [2.75, -1.5], [3.45, .4], [3.35, 1.9], [2.5, 3.25], [1.2, 4], [0, 4.15]].map(([x, y]) => new T.Vector2(x, y)), 24), n = bag.attributes.position.count, col = new Float32Array(n * 3), a = new T.Color(sets[0]), b = new T.Color(sets[1]), p = bag.attributes.position;
    const skin = bag.toNonIndexed(), q = skin.attributes.position, tone = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i += 3) { const x = (q.getX(i) + q.getX(i + 1) + q.getX(i + 2)) / 3, z = (q.getZ(i) + q.getZ(i + 1) + q.getZ(i + 2)) / 3, y = (q.getY(i) + q.getY(i + 1) + q.getY(i + 2)) / 3, k = floor((Math.atan2(z, x) / PI / 2 + 1) * 12) % 2 ? a : b, c = abs(y + .2) < .75 ? b : k; for (let j = 0; j < 3; j++) tone.set([c.r, c.g, c.b], (i + j) * 3); }
    skin.setAttribute("color", new T.BufferAttribute(tone, 3)); g.add(new T.Mesh(skin, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x3a2a18 })));
    const wicker = new T.MeshLambertMaterial({ color: 0x9a6a3c }), rope = new T.MeshLambertMaterial({ color: 0xe9d9b4 }), basket = new T.Mesh(new T.CylinderGeometry(.78, .62, 1.05, 12), wicker), rim = new T.Mesh(new T.TorusGeometry(.79, .09, 6, 18).rotateX(PI / 2), new T.MeshLambertMaterial({ color: 0x6b4426 })); basket.position.y = -6.7; rim.position.y = -6.18; g.add(basket, rim);
    for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2, r = new T.Mesh(new T.CylinderGeometry(.03, .03, 1.95, 4), rope); r.position.set(cos(w) * .85, -5.25, sin(w) * .85); g.add(r); } const fire = halo("#ff9a3a", 2.4, .8); fire.position.y = -4.3; g.add(fire);
    const way = e.tone % 2 ? 1 : -1, far = hypot(e.x + 500, e.z + 490), from = Math.atan2(e.z + 490, e.x + 500);
    spinning.push((t) => { const w = from + way * t * .012; g.position.set(-500 + cos(w) * far, e.y + sin(t * .35 + e.tone * 2) * 1.6, -490 + sin(w) * far); g.rotation.set(sin(t * .5 + e.tone) * .03, t * .05 * way, cos(t * .43) * .03); fire.material.opacity = .25 + .65 * max(0, sin(t * .9 + e.tone * 1.7)); }); return g;
  },
};
export const dockTick = (t) => { clock.value = t; };
