// Fighter #1: Dragon Slayer. Plain avatar with a purple dragon glow,
// eyes and fist. His moves are in moves.mjs.
import * as THREE from '/vendor/three/three.module.min.js';

export const DRAGON_SLAYER = {
  id: 'dragon-slayer',
  name: 'Dragon Slayer',
  colors: { skin: 0xc68e6a, shirt: 0x33507f, pants: 0x2c2f36 },   // same plain avatar for everyone
};

// ---------- look ----------
// Every fighter wears the same plain avatar. What makes Dragon Slayer different is
// the purple glow: a soft rim light around the body plus glowing eyes, which flare
// up during his moves (main.mjs sets f.auraTarget).
export function dressDragonSlayer(f) { addAura(f, 0x8f5cff, 0xd8c8ff, 0.18); fistFlame(f, 0x8a4dff, 0xe9dcff); }

// a live flame around the right fist: always smouldering, roars when he swings
function fistFlame(f, color, core) {
  const u = { uT: { value: 0 }, uK: { value: 0.5 }, uC: { value: new THREE.Color(color) }, uW: { value: new THREE.Color(core) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec2 vUv; uniform float uK; void main() { vUv = uv; vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = 2.3 + uK * 0.9; p.xy += vec2(position.x * s, (position.y + 0.14) * s * 1.2); p.z += 0.7; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying vec2 vUv; uniform float uT, uK; uniform vec3 uC, uW;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
void main() { vec2 q = vUv - vec2(0.5, 0.36); float up = max(q.y, 0.0);
	q.x += (n(vec2(q.x * 5.0, q.y * 5.0 - uT * 4.0)) - 0.5) * 0.45 * up * 2.0; float r = length(q * vec2(1.0 + up * 2.2, q.y > 0.0 ? 0.62 : 1.25));
	float f = smoothstep(0.34, 0.06, r + (n(q * 9.0 - vec2(0.0, uT * 6.0)) - 0.5) * 0.2);
	gl_FragColor = vec4((uC * f + uW * pow(f, 4.0) * 0.8) * min(1.0, 0.1 + uK * 1.2) * (0.35 + 0.65 * uK), 1.0); }` }));
  m.frustumCulled = false; f.hand.R.add(m); f.fist = u;
  f.extras.push((dt, fi, s) => { u.uT.value += dt; const to = s.emote ? 0 : s.attack || s.override ? 1 : s.stance ? 0.7 : 0.42; u.uK.value += (to - u.uK.value) * (1 - Math.exp(-dt * 14)); });
}

// rim glow + lit eyes for any fighter. rest = how strong it is while standing around
export function addAura(f, color, eye, rest) {
  const uAura = { value: rest }, uAuraC = { value: new THREE.Color(color) };
  for (const m of f.mats) {
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uAura = uAura; sh.uniforms.uAuraC = uAuraC;
      sh.fragmentShader = 'uniform float uAura;\nuniform vec3 uAuraC;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
	float nbgRim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.2);
	totalEmissiveRadiance += uAuraC * nbgRim * uAura;`);
    };
    m.customProgramCacheKey = () => 'nbg-aura';
    m.needsUpdate = true;
  }
  const eyeDark = new THREE.Color(0x15171c), eyeGlow = new THREE.Color(eye);
  f.auraTarget = f.auraRest = rest; f.auraC = uAuraC.value; f.auraEye = eyeGlow;      // so aura colors can be swapped
  f.extras.push((dt, fi) => {
    uAura.value += (fi.auraTarget - uAura.value) * (1 - Math.exp(-dt * 8));
    fi.eyeMat.color.copy(eyeDark).lerp(eyeGlow, Math.min(1, uAura.value * 0.9));
  });
}
