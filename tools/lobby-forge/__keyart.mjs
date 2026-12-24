// The loading picture: Nova's own heroes bursting out of a tunnel of light.
import * as T from "/vendor/three/three.module.min.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { cosmetic } from "./catalog.mjs";
import { Runner, rig } from "./motion.mjs?v=freebuild-109";
import { chestShapes, HINGE } from "./crates.mjs?v=140";
import { finish } from "./__plaza.mjs";
const { sin, cos, PI, random } = Math, V = T.Vector3;
let seed = 11; const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);
const loader = new GLTFLoader();
// Directions are as seen by the hero: x is their left, y up and z forward.
async function hero(id, pose, tool) {
  const box = new T.Group(), model = await cosmetic(loader, id), doll = rig(model, new T.Group()), r = new Runner(); r.pos.set(0, 0, 0); r.sky = { open: 0, steep: .3 }; r.t = 3; doll.apply(r, .016); doll.wand.visible = false; box.add(doll.actor);
  const bone = {}; model.traverse((o) => { if (o.isBone) bone[o.name.replace(/_0\d+$/, "")] = o; }); const at = (k) => bone[k].getWorldPosition(new V()); box.updateMatrixWorld(true);
  const turn = (o, q) => { const p = o.parent.getWorldQuaternion(new T.Quaternion()); o.quaternion.copy(p.clone().invert().multiply(q).multiply(p).multiply(o.quaternion)); box.updateMatrixWorld(true); };
  const aim = (k, child, d) => { if (!bone[k] || !bone[child]) return; turn(bone[k], new T.Quaternion().setFromUnitVectors(at(child).sub(at(k)).normalize(), new V(...d).normalize())); };
  for (const [k, x, y, z] of pose.turn || []) if (bone[k]) turn(bone[k], new T.Quaternion().setFromEuler(new T.Euler(x, y, z, "YXZ")));
  for (const s of ["l", "r"]) { const p = pose[s]; aim("upperarm_" + s, "lowerarm_" + s, p[0]); aim("lowerarm_" + s, "hand_" + s, p[1]); aim("hand_" + s, "middle_01_" + s, p[2] || p[1]); aim("thigh_" + s, "calf_" + s, p[3]); aim("calf_" + s, "foot_" + s, p[4]); if (p[5]) aim("foot_" + s, "ball_" + s, p[5]); }
  if (pose.grip !== false) for (const s of pose.fists || []) for (const f of ["index", "middle", "ring", "pinky", "thumb"]) for (const n of ["01", "02", "03"]) { const b = bone[f + "_" + n + "_" + s]; if (b) { const across = at("pinky_01_" + s in bone ? "pinky_01_" + s : "ring_01_" + s).sub(at("index_01_" + s)).normalize(); turn(b, new T.Quaternion().setFromAxisAngle(across, (s === "l" ? 1 : -1) * (pose.curl ?? 1) * (f === "thumb" ? .3 : 1.25))); } }
  if (tool) { const t = await cosmetic(loader, tool.id), g = new T.Group(); g.add(t); g.scale.setScalar(tool.size || 1); g.position.copy(at("hand_" + tool.hand)).lerp(at("middle_01_" + tool.hand), .85); g.rotation.set(...tool.turn, "YXZ"); box.add(g); box.userData.tool = g; }
  return box;
}
export const heroes = [
  // Galehart dives in with the pickaxe swung back over their shoulder.
  { id: "galehart", at: [-3.25, 1.3, 1.5], turn: [.55, .7, .7], size: 2.15, tool: { id: "starter", hand: "r", turn: [.2, .4, -1.9], size: 1.05 }, pose: { fists: ["r"], turn: [["spine_01", .1, 0, 0], ["head", -.3, .1, 0]], l: [[.85, .75, .5], [.5, .9, .5], [.45, .8, .45], [.25, -.85, .45], [.1, -.75, -.7], [0, -.8, .2]], r: [[-.9, .35, -.25], [-.25, .95, .1], null, [-.28, -.95, -.25], [-.1, -.7, -.75], [0, -.8, .1]] } },
  { id: "mothilde", at: [3.35, 1.35, 1], turn: [.3, -.55, -.42], size: 2.05, pose: { turn: [["head", -.12, 0, .1]], l: [[.95, .2, .1], [.7, .7, .25], null, [.3, -.95, .2], [.15, -.85, -.6], [0, -.8, .3]], r: [[-.9, -.1, .4], [-.4, .5, .85], null, [-.1, -.55, .85], [-.08, -.95, -.2], [0, -.5, .7]] } },
  { id: "brinebell", at: [-2.55, -2.35, 2.1], turn: [-.12, .5, .16], size: 2.35, pose: { fists: ["r"], turn: [["head", -.1, 0, 0]], l: [[.8, .1, .6], [.35, .75, .7], null, [.35, -.9, .3], [.1, -1, -.2]], r: [[-.8, -.45, .4], [-.15, .4, .95], null, [-.35, -.9, .1], [-.1, -1, -.2]] } },
  { id: "kilnfist", at: [3.35, -2.1, 1.6], turn: [.05, -.6, -.14], size: 2.2, pose: { fists: ["l", "r"], turn: [["head", -.08, 0, 0]], l: [[.75, -.45, .45], [.1, .35, .95], null, [.4, -.9, .2], [.2, -.95, -.2]], r: [[-.9, .3, -.1], [-.3, .95, .35], null, [-.4, -.9, .1], [-.2, -.95, -.2]] } },
  { id: "nightlap", at: [.62, -2.35, .4], turn: [.3, -.3, -.2], size: 1.8, pose: { fists: ["l", "r"], turn: [["head", -.2, 0, 0]], l: [[.45, -.75, -.6], [.2, .1, .95], null, [.15, -.35, .95], [.05, -.95, -.35]], r: [[-.5, -.65, .55], [.05, .6, .8], null, [-.2, -.85, -.5], [-.05, -.35, -.95]] } },
];
export async function keyart(w, h, { only } = {}) {
  await document.fonts.load("italic 900 100px Inter");
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(w, h, false); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true;
  const cam = new T.PerspectiveCamera(42, w / h, .1, 100); cam.position.set(0, 0, 9);
  // Behind everyone: a swirl of light.
  const back = new T.Scene(), sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ratio: { value: w / h } }, vertexShader: "varying vec2 q;void main(){q=uv*2.-1.;gl_Position=vec4(position.xy,.99,1.);}", fragmentShader: `varying vec2 q;uniform float ratio;
    float h1(float n){return fract(sin(n*127.1)*43758.5);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
    float n1(float x,float per){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(mod(i,per)),h1(mod(i+1.,per)),f);}
    float n2(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(vec2(mod(i.x,per),i.y)),h2(vec2(mod(i.x+1.,per),i.y)),f.x),mix(h2(vec2(mod(i.x,per),i.y+1.)),h2(vec2(mod(i.x+1.,per),i.y+1.)),f.x),f.y);}
    void main(){vec2 p=q*vec2(ratio,1.)-vec2(.06,-.02);float d=length(p),a=atan(p.y,p.x),tw=a+1.5*log(d+.16)+.25*sin(d*4.);float u=tw/6.28318;
      float cloud=n2(vec2(u*9.,d*1.7+1.),9.)*.6+n2(vec2(u*24.,d*3.4),24.)*.4;
      vec3 c=mix(vec3(.035,.02,.2),vec3(.16,.045,.5),cloud);c=mix(c,vec3(.015,.16,.56),smoothstep(.35,.8,n2(vec2(u*5.+2.,d*.9+4.),5.)));c=mix(c,vec3(.0,.42,.66),smoothstep(.62,.95,n2(vec2(u*6.,d*1.2),6.))*.8);c=mix(c,vec3(.62,.05,.6),smoothstep(.66,.95,n2(vec2(u*7.+3.,d+9.),7.))*.8);
      float s=pow(n1(u*150.,150.),9.)*1.2+pow(n1(u*54.+7.,54.),7.)*.8;s*=smoothstep(.08,.7,d)*(.35+.65*n2(vec2(u*30.,d*3.-1.),30.));vec3 st=mix(vec3(.35,.85,1.),vec3(1.,.45,.95),n1(u*11.,11.));c+=st*s*1.1;
      c+=vec3(.28,.62,1.)*exp(-d*d*3.6)*.95+vec3(.8,.9,1.)*exp(-d*d*22.)*.6;c*=1.-.42*smoothstep(.75,2.,d);gl_FragColor=vec4(pow(c,vec3(.86)),1.);}` })); sky.frustumCulled = false; back.add(sky);
  // Ribbons that spiral out of the middle.
  const ribbon = (a0, spin, near, tone, width, power = 1, to = back) => { const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60, d = .25 + t * t * 8.5, a = a0 + spin * Math.log(1 + t * 5); pts.push(new V(cos(a) * d, sin(a) * d * .8, -9 + t * (near + 9))); } const curve = new T.CatmullRomCurve3(pts); const g = new T.TubeGeometry(curve, 160, width, 8); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { c: { value: new T.Color(tone) }, k: { value: power } }, vertexShader: "varying vec2 q;varying vec3 n,v;void main(){q=uv;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}", fragmentShader: "varying vec2 q;varying vec3 n,v;uniform vec3 c;uniform float k;void main(){float e=abs(dot(normalize(n),normalize(v)));float a=smoothstep(0.,.3,q.x)*smoothstep(1.,.82,q.x)*k;gl_FragColor=vec4(mix(c,vec3(1.),pow(e,6.)*.85),a*pow(e,1.6));}" }); const o = new T.Mesh(g, m); o.frustumCulled = false; to.add(o); };
  for (let i = 0; i < 46; i++) ribbon(i / 46 * PI * 2 + rnd(-.1, .1), rnd(.55, 1), rnd(-1, 5), [0x34c8ff, 0xb14bff, 0xff4fd8, 0x5f6bff, 0x3df2ff][i % 5], rnd(.008, .035) * (i % 9 ? 1 : 2), rnd(.35, .95));
  // The heroes
  const front = new T.Scene(); front.add(new T.HemisphereLight(0xc9d8ff, 0x6a38c0, 1.7)); const light = (c, k, x, y, z) => { const l = new T.DirectionalLight(c, k); l.position.set(x, y, z); front.add(l); return l; }; light(0xfff2e2, 2.3, 2, 5, 8); light(0x38d5ff, 5, -6, 2, -5); light(0xff4fd8, 4.4, 6, 1, -5); light(0x8fdcff, 1.6, 0, -5, -3);
  const cast = await Promise.all(heroes.filter((x) => !only || only.includes(x.id)).map(async (x) => { const g = await hero(x.id, x.pose, x.tool), p = new T.Group(); g.position.y = -1; p.add(g); p.position.set(...x.at); p.rotation.set(...x.turn, "YXZ"); p.scale.setScalar(x.size); front.add(p); return p; }));
  if (!only) {
    // An open treasure chest tumbling out as well.
    const s = chestShapes(), wood = new T.MeshStandardMaterial({ color: 0xb9782e, roughness: .6, vertexColors: true }), gold = new T.MeshStandardMaterial({ color: 0xffc23c, metalness: .55, roughness: .3, vertexColors: true, emissive: 0x7a4a00, emissiveIntensity: .5 }), c = new T.Group(), lid = new T.Group(); for (const m of [wood, gold]) m.vertexColors = !!s.base.attributes.color;
    c.add(new T.Mesh(s.base, wood), new T.Mesh(s.baseTrim, gold)); lid.position.set(...HINGE); lid.rotation.x = -1.25; for (const [g, m] of [[s.lid, wood], [s.lidTrim, gold]]) lid.add(new T.Mesh(g, m)); c.add(lid); c.position.set(.25, 2.02, -.4); c.rotation.set(.95, .3, -.2, "YXZ"); c.scale.setScalar(1.15); front.add(c);
    for (let i = 0; i < 70; i++) { const a = rnd(0, PI * 2), d = rnd(1.4, 6), m = new T.Mesh(i % 3 ? new T.OctahedronGeometry(rnd(.02, .07)) : new T.BoxGeometry(.09, .09, .09).scale(rnd(.6, 1.6), rnd(.4, 1.2), 1), new T.MeshStandardMaterial({ color: [0x4fe3ff, 0xff5fd0, 0xffd23f, 0x9a6bff][i % 4], emissive: [0x4fe3ff, 0xff5fd0, 0xffd23f, 0x9a6bff][i % 4], emissiveIntensity: .45, roughness: .3 })); m.position.set(cos(a) * d, sin(a) * d * .6, rnd(-2, 3.4)); m.rotation.set(rnd(0, 6), rnd(0, 6), 0); front.add(m); }
  }
  const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"), layer = () => x.drawImage(r.domElement, 0, 0);
  r.render(back, cam); layer();
  // Logo
  const k = h / 1440; x.save(); x.translate(w / 2, h * .452); x.scale(.9, .9); x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
  const word = (text, y, size, wide, fill, edge) => { x.save(); x.translate(0, y * k); x.transform(1, 0, -.1, 1, 0, 0); x.scale(wide, 1); x.font = `900 ${size * k}px "Inter Tight",Inter,sans-serif`; try { x.letterSpacing = -size * .035 * k + "px"; } catch {} x.shadowColor = "#38b6ff"; x.shadowBlur = 90 * k; x.fillStyle = "#38b6ff"; x.fillText(text, 0, 0); x.shadowBlur = 46 * k; x.shadowColor = "#c9f3ff"; x.fillText(text, 0, 0); x.shadowBlur = 0; x.strokeStyle = edge; x.lineWidth = size * .075 * k; x.strokeText(text, 0, size * .03 * k); x.fillStyle = fill; x.fillText(text, 0, 0); x.restore(); };
  const g = x.createLinearGradient(0, -230 * k, 0, 200 * k); g.addColorStop(0, "#ffffff"); g.addColorStop(.6, "#e6fbff"); g.addColorStop(1, "#8fe6ff"); word("NOVA", -95, 470, 1.02, g, "#2a3fe8"); word("ROYALE", 208, 232, 1.06, "#ffffff", "#7a35f2"); x.restore();
  r.setClearColor(0, 0); r.render(front, cam); x.shadowColor = "#0a0440"; x.shadowBlur = 34 * k; layer(); x.shadowBlur = 0;
  const near = new T.Scene(); for (let i = 0; i < 7; i++) ribbon([.5, 1.9, 2.75, 3.6, 4.4, 5.3, 6][i], .62, 7.6, [0x5fe9ff, 0xff5fe0, 0x9a6bff][i % 3], rnd(.008, .02), .75, near); r.render(near, cam); x.globalCompositeOperation = "lighter"; layer(); x.globalCompositeOperation = "source-over";
  return finish(c, w, h, .4);
}
