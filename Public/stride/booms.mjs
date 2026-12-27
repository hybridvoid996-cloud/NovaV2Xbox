// Explosions, splashes and gusts: stylised puffs that burn away, a ring over the
// ground and bits that fly off. Looks only; gadgets.mjs decides what they do.
import * as T from "/vendor/three/three.module.min.js";
const { sin, cos, PI, random, min, max, sqrt } = Math, V = T.Vector3;
const PUFFS = 170, BITS = 90, RINGS = 6;
// hot: the first moment, ink: the body, ash: what it burns down to.
const looks = {
  fire: { hot: "#fff6c8", ink: "#ff8a24", ash: "#8d8288", bits: "#4a4147", ring: "#ffc36a" },
  frost: { hot: "#ffffff", ink: "#c9ecff", ash: "#e8f6ff", bits: "#ffffff", ring: "#c6f1ff" },
  tonic: { hot: "#f2fff4", ink: "#4fe0a0", ash: "#a8f5cd", bits: "#5ff0b0", ring: "#8dffc8" },
};
for (const l of Object.values(looks)) for (const k in l) l[k] = new T.Color(l[k]);
const noise = `float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export function booms(scene) {
  const own = (geometry, material, n) => { const m = new T.InstancedMesh(geometry, material, n); m.frustumCulled = false; m.count = 1; m.setMatrixAt(0, new T.Matrix4().makeScale(0, 0, 0)); scene.add(m); return m; };
  const ball = new T.IcosahedronGeometry(1, 3), attr = (n, k) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * k), k); a.setUsage(T.DynamicDrawUsage); return a; };
  const life = attr(PUFFS, 2), hot = attr(PUFFS, 3), ink = attr(PUFFS, 3), ash = attr(PUFFS, 3);
  for (const [k, a] of Object.entries({ life, hot, ink, ash })) ball.setAttribute(k, a);
  const puffs = own(ball, new T.ShaderMaterial({ toneMapped: false,
    vertexShader: noise + "attribute vec2 life;attribute vec3 hot,ink,ash;varying vec3 vN,vP,vV,vHot,vInk,vAsh;varying float t;void main(){t=life.x;vHot=hot;vInk=ink;vAsh=ash;vP=position*1.7+life.y;vec3 p=position*(1.+.42*(ns(position*2.1+life.y+t*1.4)-.5));float near=smoothstep(.8,3.2,-(modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).z);vec4 m=modelViewMatrix*instanceMatrix*vec4(p*near,1.);vN=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}",
    fragmentShader: noise + "varying vec3 vN,vP,vV,vHot,vInk,vAsh;varying float t;void main(){float n=ns(vP*1.5)*.62+ns(vP*3.7)*.38;if(n<smoothstep(.62,1.05,t)*.8)discard;float f=max(dot(normalize(vN),normalize(vV)),0.),h=clamp(t*2.5+(n-.5)*.9+.12-f*.34,0.,1.4);vec3 c=mix(vHot,vInk,smoothstep(.0,.42,h));c=mix(c,vAsh,smoothstep(.62,1.15,h));c*=mix(1.,.60+.58*max(normalize(vN).y,0.),smoothstep(.3,.9,h));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}" }), PUFFS);
  const bits = own(new T.TetrahedronGeometry(.5), new T.MeshLambertMaterial({ color: 0xffffff }), BITS); bits.setColorAt(0, new T.Color());
  const hoops = Array.from({ length: RINGS }, () => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false, uniforms: { t: { value: 1 }, ink: { value: new T.Color() } }, vertexShader: "varying vec2 u;varying float d;void main(){u=uv*2.-1.;vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}", fragmentShader: "varying vec2 u;varying float d;uniform float t;uniform vec3 ink;void main(){float r=length(u),g=1.-pow(1.-t,3.),w=.20*(1.-t)+.03,a=smoothstep(g-w,g-w*.2,r)*(1.-smoothstep(g-w*.2,g,r));a+=(1.-smoothstep(0.,g,r))*.18*(1.-t);gl_FragColor=vec4(ink,a*(1.-t*t)*smoothstep(1.2,4.5,d));\n#include <colorspace_fragment>\n}" })); m.scale.setScalar(0); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return { m, t: 1, size: 1 }; });
  const cloud = [], shards = []; let turn = 0; const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new V(), s = new V();
  function puff(at, v, size, seconds, look = "fire", wait = 0) { if (cloud.length >= PUFFS) cloud.shift(); cloud.push({ x: at.x, y: at.y, z: at.z, vx: v.x, vy: v.y, vz: v.z, size, seconds, t: -wait, seed: random() * 40, look: looks[look], spin: random() * 6 }); }
  function hoop(at, size, look, facing) { const h = hoops[turn++ % RINGS]; h.t = 0; h.size = size; h.m.position.set(at.x, at.y, at.z); if (facing) h.m.lookAt(at.x + facing.x, at.y + facing.y, at.z + facing.z); else h.m.rotation.set(-PI / 2, 0, 0); h.m.material.uniforms.ink.value.copy(looks[look].ring); }
  const dot = (a) => new V(sin(a.x) * cos(a.y), sin(a.y), cos(a.x) * cos(a.y));
  return {
    puff, hoop,
    // Something went off. `size` is how far it reaches.
    blast(at, size, look = "fire") {
      const wet = look === "tonic", k = size / (wet ? 5.6 : 4), n = wet ? 14 : 26; hoop({ x: at.x, y: at.y + .12, z: at.z }, size * 1.15, look); if (!wet) hoop(at, size * .9, look, { x: random() - .5, y: 1.4, z: random() - .5 });
      puff(at, { x: 0, y: .4, z: 0 }, (wet ? 1.25 : 1.05) * k, wet ? .3 : .34, look);
      for (let i = 0; i < n; i++) { const d = dot({ x: i * 2.4, y: -.25 + 1.5 * ((i * .618) % 1) }), v = (wet ? 7 : 8.5) * k * (.55 + random() * .5); puff({ x: at.x + d.x * .3 * k, y: at.y + d.y * .3 * k, z: at.z + d.z * .3 * k }, { x: d.x * v, y: d.y * v + 1, z: d.z * v }, (wet ? .42 : .62) * k * (.7 + random() * .5), (wet ? .40 : .58) + random() * .42, look, random() * .05); }
      for (let i = 0; i < (wet ? 22 : 26); i++) { if (shards.length >= BITS) shards.shift(); const d = dot({ x: random() * 6.3, y: random() * 1.4 }), v = 5 + random() * 8; shards.push({ x: at.x, y: at.y, z: at.z, vx: d.x * v * k, vy: d.y * v * k + 2, vz: d.z * v * k, size: (wet ? .10 : .13) * (.5 + random()), t: 0, life: .7 + random() * .5, spin: random() * 9, c: looks[look].bits }); }
    },
    // Wind that leaves in one direction.
    gust(at, dir) { for (let i = 0; i < 3; i++) hoop({ x: at.x - dir.x * i * .9, y: at.y - dir.y * i * .9, z: at.z - dir.z * i * .9 }, 1.9 - i * .4, "frost", dir); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, side = { x: cos(a) * dir.z, y: sin(a), z: -cos(a) * dir.x }, v = 4 + random() * 4; puff({ x: at.x + side.x * .3, y: at.y + side.y * .3, z: at.z + side.z * .3 }, { x: -dir.x * v + side.x * 2.4, y: -dir.y * v + side.y * 2.4, z: -dir.z * v + side.z * 2.4 }, .20 + random() * .16, .34 + random() * .2, "frost"); } },
    get busy() { return cloud.length + shards.length; },
    update(dt) {
      let n = 0;
      for (let i = cloud.length - 1; i >= 0; i--) { const c = cloud[i]; c.t += dt; if (c.t >= c.seconds) { cloud.splice(i, 1); continue; } if (c.t < 0) continue; const slow = Math.exp(-dt * 5.2), f = c.t / c.seconds; c.vx *= slow; c.vy = c.vy * slow + dt * 1.6; c.vz *= slow; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; if (n >= PUFFS) continue;
        puffs.setMatrixAt(n, m4.compose(p.set(c.x, c.y, c.z), q.setFromEuler(e.set(c.spin, c.spin * 2 + c.t, 0)), s.setScalar(c.size * (.35 + .75 * sqrt(min(1, f * 3.2)) + .22 * f) * (1 - max(0, (f - .55) / .45) ** 2 * .8)))); life.setXY(n, f, c.seed); c.look.hot.toArray(hot.array, n * 3); c.look.ink.toArray(ink.array, n * 3); c.look.ash.toArray(ash.array, n * 3); n++; }
      if (n || puffs.count > 1) { if (!n) puffs.setMatrixAt(0, m4.makeScale(0, 0, 0)); puffs.count = max(1, n); puffs.instanceMatrix.needsUpdate = life.needsUpdate = hot.needsUpdate = ink.needsUpdate = ash.needsUpdate = true; }
      n = 0;
      for (let i = shards.length - 1; i >= 0; i--) { const c = shards[i]; c.t += dt; if (c.t >= c.life) { shards.splice(i, 1); continue; } c.vy -= 17 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt; bits.setMatrixAt(n, m4.compose(p.set(c.x, c.y, c.z), q.setFromEuler(e.set(c.spin * c.t, c.spin, c.spin * 1.3 * c.t)), s.setScalar(c.size * (1 - (c.t / c.life) ** 3)))); bits.setColorAt(n, c.c); n++; }
      if (n || bits.count > 1) { if (!n) bits.setMatrixAt(0, m4.makeScale(0, 0, 0)); bits.count = max(1, n); bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true; }
      for (const h of hoops) if (h.t < 1) { h.t = min(1, h.t + dt / .42); h.m.material.uniforms.t.value = h.t; h.m.scale.setScalar(h.t < 1 ? h.size : 0); }
    },
  };
}
