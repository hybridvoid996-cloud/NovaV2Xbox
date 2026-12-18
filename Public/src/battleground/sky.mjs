// The sky: deep blue with big puffy clouds that drift and change shape, and a glowing sun.
// Drawn on one dome with a handful of texture reads per pixel.
// uDim (0..1) turns it into a dark purple storm, used while two fighters clash.
import * as THREE from '/vendor/three/three.module.min.js';

// tileable cloud noise: red = puffy, green = soft
function cloudNoise(size) {
  const P = 256, rnd = new Float32Array(P * P); let s = 977;
  for (let i = 0; i < rnd.length; i++) { s = (s * 16807) % 2147483647; rnd[i] = s / 2147483647; }
  const at = (x, y, per, o) => rnd[(((x % per) + per) % per + o * 37) % P + ((((y % per) + per) % per + o * 91) % P) * P];
  const val = (u, v, per, o) => {
    const x = u * per, y = v * per, xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy);
    return (at(xi, yi, per, o) * (1 - a) + at(xi + 1, yi, per, o) * a) * (1 - b) + (at(xi, yi + 1, per, o) * (1 - a) + at(xi + 1, yi + 1, per, o) * a) * b;
  };
  const d = new Uint8Array(size * size * 4);
  for (let y = 0, i = 0; y < size; y++) for (let x = 0; x < size; x++, i += 4) {
    const u = x / size, v = y / size; let puff = 0, soft = 0, a = 0.5, per = 5;
    for (let o = 0; o < 6; o++) { const n = val(u, v, per, o), m = val(u, v, per, o + 9); puff += a * (o < 1 ? n : 1 - Math.abs(m * 2 - 1)); soft += a * n; a *= 0.5; per *= 2; }
    d[i] = Math.min(255, puff * 255); d[i + 1] = Math.min(255, soft * 259); d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

export function buildSky(sunDir, low) {
  const u = { uN: { value: cloudNoise(low ? 256 : 512) }, uT: { value: 0 }, uSun: { value: sunDir }, uDim: { value: 0 }, uRift: { value: 0 }, uPull: { value: 0 }, uSea: { value: 0 }, uForest: { value: 0 }, uNight: { value: 0 }, uDusk: { value: 0 }, uCast: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1400, 40, 20), new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false, defines: low ? { LOW: 1 } : {},
    vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
uniform sampler2D uN; uniform float uT, uDim, uRift, uPull, uSea, uForest, uNight, uDusk, uCast; uniform vec3 uSun; varying vec3 vD;
float dens(vec2 p) {
	float a = texture2D(uN, p * 0.040 + vec2(uT * 0.0011, uT * 0.0004)).g;
	float b = texture2D(uN, p * 0.115 + vec2(uT * 0.0019, -uT * 0.0006)).r;
#ifdef LOW
	return a * 0.62 + b * 0.38;
#else
	return a * 0.52 + b * 0.31 + texture2D(uN, p * 0.36 - vec2(uT * 0.0016, 0.0)).r * 0.17;
#endif
}
void main() {
	vec3 d = normalize(vD); float y = max(d.y, 0.0), s = max(dot(d, uSun), 0.0);
	vec3 hor = vec3(0.639, 0.725, 0.824);
	vec3 col = mix(hor, vec3(0.33, 0.56, 0.86), smoothstep(0.0, 0.30, y));
	col = mix(col, vec3(0.10, 0.29, 0.66), smoothstep(0.18, 0.92, y));
	col += vec3(1.0, 0.66, 0.40) * pow(s, 5.0) * 0.20;                       // warm side of the sky
	float storm = uDim;
	// sunset, night and grey weather
	col += vec3(1.0, 0.42, 0.22) * uDusk * (1.0 - smoothstep(0.0, 0.42, y)) * (0.55 + 0.6 * pow(s, 2.0));
	col = mix(col, mix(vec3(0.28, 0.2, 0.42), vec3(0.16, 0.18, 0.4), smoothstep(0.0, 0.5, y)), uDusk * 0.35 * smoothstep(0.1, 0.6, y));
	{ vec3 nc = mix(vec3(0.07, 0.09, 0.19), vec3(0.008, 0.014, 0.05), smoothstep(0.0, 0.55, y));
	  vec2 g = floor(d.xz / (y + 0.3) * 150.0); float h = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453);
	  nc += step(0.9955, h) * (0.55 + 0.45 * sin(uT * 2.0 + h * 700.0)) * smoothstep(0.05, 0.3, y) * (1.0 - uCast) * vec3(0.9, 0.95, 1.0);
	  col = mix(col, nc, uNight); }
	col = mix(col, mix(vec3(0.6, 0.64, 0.7), vec3(0.06, 0.07, 0.11), uNight), uCast * 0.8);
	float sunOn = (1.0 - uNight) * (1.0 - uCast * 0.85);

	// night side for a clash: deep purple with stars
	if (storm > 0.01) {
		vec3 nc = mix(vec3(0.20, 0.10, 0.36), vec3(0.030, 0.020, 0.090), smoothstep(0.0, 0.6, y));
		nc = mix(nc, mix(vec3(0.02, 0.42, 0.62), vec3(0.0, 0.05, 0.20), smoothstep(0.0, 0.6, y)), uSea);
		nc = mix(nc, mix(vec3(0.22, 0.46, 0.18), vec3(0.02, 0.08, 0.03), smoothstep(0.0, 0.6, y)), uForest);
		vec2 g = floor(d.xz / (y + 0.3) * 170.0); float h = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453);
		nc += step(0.995, h) * (0.5 + 0.5 * sin(uT * 3.0 + h * 900.0)) * 0.8;
		col = mix(col, nc + col * 0.12, storm);
	}

	col += vec3(1.0, 0.90, 0.72) * (pow(s, 48.0) * 0.32 + pow(s, 420.0) * 0.6) * (1.0 - storm) * sunOn;
	col = mix(col, vec3(1.0, 0.99, 0.94), smoothstep(0.9988, 0.9993, s) * (1.0 - storm) * sunOn);
	col += vec3(0.6, 0.7, 1.0) * pow(s, 60.0) * 0.25 * uNight * (1.0 - uCast) * (1.0 - storm); col = mix(col, vec3(0.86, 0.9, 1.0), smoothstep(0.9990, 0.9994, s) * uNight * (1.0 - uCast) * (1.0 - storm));      // the moon

	if (d.y > 0.01) {
		vec2 p = d.xz / (y + 0.12) * 2.4;
		// thin high wisps
#ifndef LOW
		float w = texture2D(uN, vec2(p.x * 0.018 + p.y * 0.006, p.y * 0.075) + uT * 0.0007).g;
		col = mix(col, mix(vec3(0.97, 0.98, 1.0), vec3(0.36, 0.24, 0.62), storm), smoothstep(0.5, 0.78, w) * 0.22 * smoothstep(0.08, 0.4, y));
#endif
		float n = dens(p), cov = smoothstep(0.475 - storm * 0.05 - uCast * 0.22, 0.545 - uCast * 0.12, n) * smoothstep(0.015, 0.13, y);
		if (cov > 0.002) {
			vec2 sd = normalize(uSun.xz);
			float lit = clamp(0.56 + (n - dens(p + sd * 0.42)) * 4.2 - (n - 0.53) * 2.2, 0.0, 1.0);
			vec3 cc = mix(vec3(0.56, 0.60, 0.70), vec3(0.99, 0.975, 0.945), smoothstep(0.1, 0.8, lit));
			cc += vec3(1.0, 0.80, 0.55) * pow(s, 16.0) * (1.0 - cov * 0.75) * 0.4;         // bright rims near the sun
			cc = mix(cc, hor, (1.0 - smoothstep(0.03, 0.30, y)) * 0.55);
			cc = mix(cc, cc * vec3(0.62, 0.64, 0.7), uCast); cc += vec3(1.0, 0.45, 0.3) * uDusk * 0.35 * lit; cc = mix(cc, vec3(0.06, 0.08, 0.15) + vec3(0.1, 0.12, 0.2) * lit, uNight);
			vec3 sc = mix(vec3(0.07, 0.04, 0.15), vec3(0.42, 0.26, 0.72), lit) + vec3(0.5, 0.35, 0.9) * pow(max(0.0, sin(uT * 7.0 + n * 9.0) * sin(uT * 2.3)), 14.0) * 0.5;
			sc = mix(sc, mix(vec3(0.0, 0.07, 0.20), vec3(0.10, 0.50, 0.72), lit) + vec3(0.5, 0.95, 1.0) * pow(max(0.0, sin(uT * 7.0 + n * 9.0) * sin(uT * 2.3)), 14.0) * 0.8, uSea);      // Water Spirit's storm is the colour of the sea
			sc = mix(sc, mix(vec3(0.04, 0.1, 0.04), vec3(0.36, 0.62, 0.26), lit) + vec3(0.75, 1.0, 0.5) * pow(max(0.0, sin(uT * 5.0 + n * 9.0) * sin(uT * 1.9)), 14.0) * 0.6, uForest);      // and Wildstone's is green, like being under trees
			col = mix(col, mix(cc, sc, storm), cov * 0.97);
		}
	}
	// Riftbound: the sky itself winds up into blue, purple and red, round a hole straight above
	if (uRift > 0.004) {
		float yy = max(d.y, 0.0), rr = acos(clamp(yy, 0.0, 1.0)) / 1.5708, an = atan(d.z, d.x) + uT * 0.16 + (1.0 - rr) * (3.2 + 2.2 * uPull);
		vec2 q = vec2(cos(an), sin(an)) * (0.35 + rr);
		float a = texture2D(uN, q * 0.16 + uT * 0.004).g, b = textureLod(uN, vec2(an * 0.15915 * 2.0, rr * 0.55 - uT * 0.03 * (1.0 + uPull)), 1.0).r;
		float w = fract(an / 6.28318 + (a - 0.5) * 0.5) * 3.0; vec3 B = vec3(0.05, 0.30, 1.0), P = vec3(0.42, 0.12, 0.95), R = vec3(1.0, 0.05, 0.16);
		vec3 c3 = w < 1.0 ? mix(B, P, smoothstep(0.35, 1.0, w)) : w < 2.0 ? mix(P, R, smoothstep(0.35, 1.0, w - 1.0)) : mix(R, B, smoothstep(0.35, 1.0, w - 2.0));
		float band = smoothstep(0.42, 0.72, b * 0.72 + a * 0.4), hot = smoothstep(0.66, 0.86, b * 0.72 + a * 0.42);
		vec3 rc = c3 * (0.10 + 0.95 * band) + mix(c3, vec3(1.0), 0.65) * hot * 0.9;
		rc += mix(P, vec3(1.0), 0.6) * exp(-abs(rr - 0.13) * 42.0) * 0.9; rc *= mix(0.04, 1.0, smoothstep(0.07, 0.16, rr));                                  // the hole and the bright edge round it
		rc = mix(rc, c3 * 0.55 + vec3(0.08, 0.05, 0.16), smoothstep(0.8, 1.0, rr));
		col = mix(col, rc, uRift);
	}
	gl_FragColor = vec4(col, 1.0);
}` }));
  m.renderOrder = -10; m.frustumCulled = false;
  return { mesh: m, set dim(v) { u.uDim.value = v; }, rift(v, pull = 0) { u.uRift.value = v; u.uPull.value = pull; }, sea(v) { u.uSea.value = v; }, season(n, d, c) { u.uNight.value = n; u.uDusk.value = d; u.uCast.value = c; }, forest(v) { u.uForest.value = v; }, update(t, focus) { u.uT.value = t; if (focus) m.position.set(focus.x, 0, focus.z); } };
}
