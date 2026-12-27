// Everything you see when someone gets hurt: the blue shield splash and the
// moment it shatters, red hits, the numbers over their head, which way a shot
// came from, and the light that carries an eliminated player away.
import * as T from "/vendor/three/three.module.min.js";
import { prefs } from "./settings.mjs?v=151";
import { Runner } from "./motion.mjs?v=freebuild-151";
const { sin, cos, PI, min, max, random, atan2, hypot } = Math, V = T.Vector3;
const smooth = T.MathUtils.smoothstep;
// What a hit did. Shield soaks damage first, anything left goes to health.
export function blow(health, shield, amount) {
  const soaked = min(shield, amount);
  return { health: max(0, health - amount + soaked), shield: shield - soaked, kind: soaked > 0 ? "shield" : "health", broke: shield > 0 && shield - soaked <= 0 };
}
// Blue while the shield holds, yellow for the head, white for the body.
export const toneOf = (hit) => hit.kind === "shield" ? "shield" : hit.head ? "head" : "body";
export const fallTime = 2.5;
const lifeOf = { shield: .56, health: .3, broke: .62 };

export function combat(scene, practice) {
  const layer = document.createElement("div"); layer.id = "hitNumbers"; layer.setAttribute("aria-hidden", "true"); document.body.append(layer);
  const compass = document.createElement("div"); compass.id = "hurtFrom"; compass.setAttribute("aria-hidden", "true"); document.body.append(compass);

  // --- splashes ---------------------------------------------------------------
  const plane = new T.PlaneGeometry(1, 1), splashes = Array.from({ length: 10 }, () => {
    const ink = new T.ShaderMaterial({
      transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
      uniforms: { t: { value: 1 }, seed: { value: 0 }, hot: { value: new T.Color() }, deep: { value: new T.Color() }, crack: { value: 0 }, flesh: { value: 0 } },
      vertexShader: "varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec2 p;uniform float t,seed,crack,flesh;uniform vec3 hot,deep;
        float hash(vec2 q){return fract(sin(dot(q,vec2(41.7,289.3)))*45758.5);}
        float noise(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
        float cell(vec2 q){vec2 i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=vec2(hash(i+g),hash(i+g+7.3));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
        void main(){
          float r=length(p),a=atan(p.y,p.x),grow=1.-pow(1.-min(1.,t*3.2),3.),edge=.94*grow;
          if(r>edge)discard;float q=r/max(.01,edge);
          // Brushed streaks that wind around the middle, like stirred glass.
          float wind=noise(vec2(a*1.6+q*5.+seed-t*3.,q*9.))*.6+noise(vec2(a*3.2-q*4.+seed,q*21.))*.4;
          float rim=smoothstep(.72,.97,q)*(1.-smoothstep(.985,1.,q)),core=1.-smoothstep(0.,.3,q);
          float cut=crack*(1.-smoothstep(.0,.07,cell(p*3.4+seed)));
          float alpha=(.46+.34*wind*smoothstep(.1,.8,q)+rim*.6+core*.4*(1.-t)+cut)*(1.-smoothstep(.35,1.,t));
          vec3 c=mix(deep,hot,clamp(rim*.62+core*(1.-t)*.6+pow(wind,3.)*1.15+cut,0.,1.));
          if(flesh>.5){
            // A body takes it as a burst: uneven red spikes around a hot middle.
            float spike=.34+.66*pow(noise(vec2(a*4.3+seed,seed)),1.4)*(.55+.45*noise(vec2(a*11.+seed,3.)));
            float ray=1.-smoothstep(spike*.55,spike,r/max(.01,grow)),heart=1.-smoothstep(0.,.3,r/max(.01,grow));
            alpha=(ray*.85+heart)*(1.-smoothstep(.25,1.,t));c=mix(deep,hot,clamp(heart*1.3*(1.-t),0.,1.));
          }
          gl_FragColor=vec4(c,clamp(alpha,0.,.95));
          #include <colorspace_fragment>
        }`,
    });
    const m = new T.Mesh(plane, ink); m.visible = false; m.renderOrder = 7; m.frustumCulled = false; scene.add(m); return { m, u: ink.uniforms, t: 9, life: 1 };
  });
  const tones = { shield: ["#c4efff", "#0f6dff"], health: ["#ffe3d6", "#ff2b2b"], broke: ["#f2fcff", "#1a7cff"] };
  let nextSplash = 0;
  function splash(at, toward, look, size) {
    const s = splashes[nextSplash++ % splashes.length]; s.t = 0; s.life = lifeOf[look];
    s.u.hot.value.set(tones[look][0]); s.u.deep.value.set(tones[look][1]); s.u.seed.value = random() * 40; s.u.crack.value = look === "broke" ? 1 : 0; s.u.flesh.value = look === "health" ? 1 : 0;
    s.m.position.copy(at); s.m.up.set(0, 1, 0); s.m.lookAt(at.x + toward.x, at.y + toward.y, at.z + toward.z); s.m.rotateZ(random() * .5 - .25); s.m.scale.set(size * .74, size, 1);
  }
  // Glass from a broken shield, red sparks from a body, light from a goodbye.
  const CAP = 160, shard = new T.BufferGeometry(); shard.setAttribute("position", new T.Float32BufferAttribute([-.5, -.4, 0, .55, -.25, 0, .05, .6, 0, -.5, -.4, 0, .05, .6, 0, -.42, .3, 0], 3));
  const glass = new T.InstancedMesh(shard, new T.MeshBasicMaterial({ side: T.DoubleSide, transparent: true, opacity: .92, depthWrite: false, toneMapped: false, fog: false }), CAP), bits = [];
  glass.frustumCulled = false; glass.count = 0; glass.renderOrder = 8; glass.setColorAt(0, new T.Color()); scene.add(glass);
  function bit(x, y, z, vx, vy, vz, size, life, color, weight = 9) { if (bits.length >= CAP) bits.shift(); bits.push({ x, y, z, vx, vy, vz, size, life, t: 0, color: new T.Color(color), weight, a: random() * 6, b: random() * 6, spin: random() * 14 - 7 }); }
  const away = new V(), spot = new V();
  // at: where it landed. from: where the shot came from (optional).
  function hit(at, from, kind, broke, far = 0, scale = 1) {
    if (from) away.set(from.x - at.x, from.y - at.y, from.z - at.z); else away.set(random() - .5, .1, random() - .5);
    if (away.lengthSq() < .01) away.set(0, 0, 1); away.normalize(); spot.copy(at).addScaledVector(away, .34);
    if (kind === "shield") splash(spot, away, "shield", 1.55 * scale); else splash(spot, away, "health", .95 * scale);
    if (broke) {
      splash(spot, away, "broke", 2.2 * scale);
      for (let i = 0; i < 22; i++) { const a = random() * PI * 2, up = random() * 2 - .7, r = .35 + random() * .2; bit(at.x + cos(a) * r, at.y + up * .5, at.z + sin(a) * r, cos(a) * (1.4 + random() * 3), up * 2.4 + 1.4, sin(a) * (1.4 + random() * 3), (.07 + random() * .13) * scale ** 1.6, .55 + random() * .5, i % 3 ? "#f4fdff" : "#8fdcff"); }
    } else for (let i = 0; i < (kind === "shield" ? 5 : 9); i++) bit(at.x, at.y, at.z, away.x * 2 + (random() - .5) * 4, random() * 2.6, away.z * 2 + (random() - .5) * 4, .025 + random() * .045, .28 + random() * .2, kind === "shield" ? "#c9f1ff" : i % 3 ? "#ff4536" : "#ffd0b0");
    if (far < 70) practice.hurt?.(kind, broke, far);
  }

  // --- numbers ------------------------------------------------------------------
  // Newest at the bottom. Every new hit pushes the older ones up the stack.
  const stacks = new Map(), screen = new V();
  function number(key, where, amount, tone) {
    practice.mark?.(tone);
    if (prefs.damage === "Off") return; const now = performance.now();
    let s = stacks.get(key); if (!s) stacks.set(key, s = { rows: [], where, last: 0, y: 0 }); s.where = where;
    const sum = prefs.damage === "Cumulative", old = s.rows[0];
    if (sum && old && now - s.last < 1400) { old.n += amount; old.node.textContent = Math.round(old.n); old.node.dataset.tone = tone; old.born = now; old.pop = now; }
    else { const node = document.createElement("b"); node.dataset.tone = tone; node.textContent = Math.round(amount); layer.append(node); s.rows.unshift({ node, n: amount, born: now, pop: now, up: 0 }); while (s.rows.length > 7) s.rows.pop().node.remove(); }
    s.last = now;
  }
  function numbers(dt, camera) {
    const now = performance.now(), zoom = parseFloat(document.body.style.getPropertyValue("--hud")) || 1;
    for (const [key, s] of stacks) {
      const w = s.where(); screen.set(w.x, w.y, w.z); const d = screen.distanceTo(camera.position); screen.project(camera); const shown = screen.z > 0 && screen.z < 1, size = min(46, max(23, 30 * (50 / camera.fov) * (1.25 - min(.45, d / 120)))) * zoom;
      const x = (screen.x + 1) * innerWidth / 2, y = (1 - screen.y) * innerHeight / 2;
      for (let i = s.rows.length - 1; i >= 0; i--) {
        const r = s.rows[i], age = (now - r.born) / 1000; if (age > 1.25) { r.node.remove(); s.rows.splice(i, 1); continue; }
        r.up += (i - r.up) * (1 - Math.exp(-dt * 20)); const k = min(1, (now - r.pop) / 110), pop = .55 + .45 * k + .42 * sin(PI * min(1, (now - r.pop) / 190));
        r.node.style.opacity = shown ? min(1, (1.25 - age) * 3.6) : 0; r.node.style.fontSize = size + "px";
        r.node.style.transform = `translate(${x}px,${y - r.up * size * .84 - age * 9}px) translate(-50%,-100%) scale(${pop})`;
      }
      if (!s.rows.length) stacks.delete(key);
    }
  }

  // --- which way it came from -----------------------------------------------------
  const arcs = [], gaze = new V();
  function from(point, kind) {
    if (!prefs.damageFlash || !point) return; let a = arcs.find((q) => hypot(q.x - point.x, q.z - point.z) < 3);
    if (!a) { const node = document.createElement("i"); node.innerHTML = '<svg viewBox="-50 -50 100 100"><path d="M-17 -38A42 42 0 0 1 17 -38"/></svg>'; compass.append(node); arcs.push(a = { node }); if (arcs.length > 5) arcs.shift().node.remove(); }
    Object.assign(a, { x: point.x, z: point.z, t: 0 }); a.node.dataset.kind = kind;
  }
  function pointers(dt, camera) {
    if (!arcs.length) return; camera.getWorldDirection(gaze); const face = atan2(gaze.x, gaze.z);
    for (let i = arcs.length - 1; i >= 0; i--) { const a = arcs[i]; a.t += dt; if (a.t > 1.5) { a.node.remove(); arcs.splice(i, 1); continue; } a.node.style.transform = `rotate(${face - atan2(a.x - camera.position.x, a.z - camera.position.z)}rad) scale(${1 + .22 * max(0, 1 - a.t * 7)})`; a.node.style.opacity = min(1, (1.5 - a.t) * 2); }
  }

  // --- goodbye --------------------------------------------------------------------
  const beamInk = (strength) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
    uniforms: { t: { value: 0 }, on: { value: 0 }, strength: { value: strength } },
    vertexShader: "varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 q;uniform float t,on,strength;float h(float n){return fract(sin(n*91.7)*43758.5);}
      float band(float x,float n){float i=floor(x*n),f=fract(x*n);return mix(h(i),h(mod(i+1.,n)),f*f*(3.-2.*f));}
      void main(){float a=band(fract(q.x+t*.02),34.)*.6+band(fract(q.x-t*.035),13.)*.55;a=pow(a,2.3);
        float rise=.75+.25*sin(q.y*26.+t*9.),ends=smoothstep(0.,.1,q.y)*mix(.55,1.,q.y);
        gl_FragColor=vec4(mix(vec3(.09,.36,1.),vec3(.78,.94,1.),a*a),clamp((.3+a*.75)*rise*ends*on*strength,0.,.92));}`,
  });
  const cone = new T.CylinderGeometry(.2, 1.12, 1, 44, 1, true).translate(0, .5, 0), tube = new T.CylinderGeometry(.14, .62, 1, 30, 1, true).translate(0, .5, 0);
  const pool = document.createElement("canvas"); pool.width = pool.height = 128; { const g = pool.getContext("2d"), r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r?.addColorStop?.(0, "#d6f4ffcc"); r?.addColorStop?.(.4, "#49b0ff88"); r?.addColorStop?.(1, "#1c6bff00"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }
  const poolMap = new T.CanvasTexture(pool); poolMap.colorSpace = T.SRGBColorSpace;
  // The little helper that lowers the light: a rounded body with four rotors.
  function helper() {
    const g = new T.Group(), shell = new T.MeshStandardMaterial({ color: 0xe9eef6, roughness: .4 }), dark = new T.MeshStandardMaterial({ color: 0x27324a, roughness: .5 }), glow = new T.MeshBasicMaterial({ color: 0x7fdcff, toneMapped: false }), blur = new T.MeshBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: .34, side: T.DoubleSide, depthWrite: false });
    const add = (geo, ink, x, y, z) => { const m = new T.Mesh(geo, ink); m.position.set(x, y, z); m.frustumCulled = false; g.add(m); return m; };
    add(new T.SphereGeometry(.17, 20, 12).scale(1.15, .62, 1), shell, 0, 0, 0); add(new T.CylinderGeometry(.12, .15, .07, 20), dark, 0, -.1, 0); add(new T.CylinderGeometry(.1, .1, .03, 20), glow, 0, -.14, 0); add(new T.SphereGeometry(.05, 12, 8), glow, 0, .01, .16);
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const arm = add(new T.BoxGeometry(.035, .03, .24), dark, x * .16, .02, z * .16); arm.rotation.y = x * z * PI / 4; add(new T.TorusGeometry(.105, .014, 6, 22).rotateX(PI / 2), shell, x * .25, .05, z * .25); add(new T.CircleGeometry(.095, 20).rotateX(-PI / 2), blur, x * .25, .05, z * .25); }
    return g;
  }
  const rays = Array.from({ length: 5 }, () => {
    const g = new T.Group(), outer = new T.Mesh(cone, beamInk(.62)), inner = new T.Mesh(tube, beamInk(.6)), glow = new T.Mesh(plane, new T.MeshBasicMaterial({ map: poolMap, transparent: true, depthWrite: false, toneMapped: false })), drone = helper();
    glow.rotation.x = -PI / 2; glow.position.y = .05; glow.scale.setScalar(3); outer.renderOrder = inner.renderOrder = 6; outer.frustumCulled = inner.frustumCulled = false; g.add(outer, inner, glow, drone); g.visible = false; scene.add(g); return { g, outer, inner, glow, drone, busy: null };
  });
  // The body turns into blue light and comes apart from the boots up. Every
  // outfit shares one kind of material, so there is only one to prepare. That is
  // why see-through edges are cut by a uniform here and not by alphaTest.
  const blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true;
  function ghost(actor, u) {
    const worn = [];
    actor.traverse((o) => {
      if (!o.isMesh || !o.material) return; worn.push([o, o.material]);
      const next = [o.material].flat().map((m) => {
        const c = new T.MeshLambertMaterial({ map: m.map || blank, color: m.color || 0xffffff, side: T.DoubleSide, transparent: true });
        c.onBeforeCompile = (s) => {
          Object.assign(s.uniforms, u, { gEdge: { value: m.alphaTest || 0 } });
          s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vGone;").replace("#include <project_vertex>", "#include <project_vertex>\nvGone=(modelMatrix*vec4(transformed,1.)).xyz;");
          s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vGone;uniform float gCut,gBlue,gT,gEdge;\nfloat gh(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}")
            .replace("#include <alphatest_fragment>", "if(diffuseColor.a<gEdge)discard;")
            .replace("#include <dithering_fragment>", "#include <dithering_fragment>\nfloat gn=gh(floor(vGone*26.)),ge=vGone.y-gCut-gn*.32;if(ge<0.)discard;\nfloat gl=dot(gl_FragColor.rgb,vec3(.3,.59,.11)),gs=.5+.5*sin(vGone.y*150.-gT*16.);\nvec3 gc=mix(vec3(.03,.2,.75),vec3(.6,.92,1.),clamp(gl*1.25+gs*.16,0.,1.));\ngl_FragColor.rgb=mix(gl_FragColor.rgb,gc,gBlue);gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.82,.97,1.),(1.-smoothstep(0.,.11,ge))*step(.01,gBlue));gl_FragColor.a=1.;");
        };
        c.customProgramCacheKey = () => "gone"; return c;
      });
      o.material = Array.isArray(o.material) ? next : next[0];
    });
    return () => { for (const [o, m] of worn) { for (const c of [o.material].flat()) c.dispose(); o.material = m; } };
  }
  const leaving = [];
  // avatar: what rig() returned. gear is whatever prop should be put away.
  function eliminate(avatar, at, { gear = null, done, loot } = {}) {
    stop(avatar); const u = { gCut: { value: -999 }, gBlue: { value: 0 }, gT: { value: 0 } }, body = new Runner(); body.pos.set(at.x, at.y, at.z); body.yaw = at.yaw || 0; body.t = random() * 9; body.grounded = true; if (at.hurt?.down) body.hurt = { ...at.hurt, stimW: 0, aid: 0, pace: 0, prop: null };
    const ray = rays.find((r) => !r.busy) || rays.reduce((a, b) => a.busy.t > b.busy.t ? a : b); if (ray.busy) ray.busy.ray = null;
    const e = { avatar, body, u, gear, done, loot, ray, t: 0, undo: null }; ray.busy = e; ray.g.position.set(at.x, at.y, at.z); ray.g.rotation.y = body.yaw; leaving.push(e); practice.farewell?.(at.far || 0); return e;
  }
  function end(e) { e.undo?.(); e.avatar.actor.visible = false; e.avatar.actor.rotation.x = e.avatar.actor.rotation.z = 0; if (e.ray) { e.ray.g.visible = false; e.ray.busy = null; } e.done?.(); }
  function stop(avatar) { const i = leaving.findIndex((e) => e.avatar === avatar); if (i >= 0) end(leaving.splice(i, 1)[0]); }
  function goodbyes(dt) {
    for (let i = leaving.length - 1; i >= 0; i--) {
      const e = leaving[i], { body, u, ray, avatar } = e; e.t += dt; const t = e.t; if (t >= fallTime) { leaving.splice(i, 1); end(e); continue; }
      body.t += dt; body.knees = smooth(t, 0, .34); avatar.apply(body, dt, { active: false }, { held: false, model: e.gear }); avatar.wand.visible = false; const a = avatar.actor; a.visible = true; a.rotation.x = a.rotation.z = 0;
      a.position.y += .22 * smooth(t, 1.25, 2.3);
      if (t > .28) e.undo ??= ghost(a, u);
      const gone = smooth(t, 1.2, 2.25); u.gT.value = t; u.gBlue.value = .16 + .72 * smooth(t, .28, .8); u.gCut.value = gone > 0 ? body.pos.y - .34 + gone * 2.1 : -999;
      if (gone > 0 && gone < .95 && random() < dt * 60) { const b = random() * PI * 2, r = random() * .34; bit(body.pos.x + cos(b) * r, body.pos.y + gone * 1.4, body.pos.z + sin(b) * r, cos(b) * .3, 1.4 + random() * 1.8, sin(b) * .3, .02 + random() * .045, .5 + random() * .4, random() < .4 ? "#ffffff" : "#62c4ff", -1.5); }
      if (ray) {
        const on = smooth(t, .16, .5) * (1 - smooth(t, 2.1, 2.45)), high = 3.1 + 2.6 * (1 - smooth(t, 0, .5)) + 3.4 * smooth(t, 2, 2.5) + .05 * sin(t * 5), wide = .55 + .45 * smooth(t, .16, .6);
        ray.g.visible = true; for (const m of [ray.outer, ray.inner]) { m.material.uniforms.t.value = t; m.material.uniforms.on.value = on; m.scale.set(wide, high - .12, wide); }
        ray.glow.material.opacity = on * .9; ray.drone.position.set(0, high, 0); ray.drone.rotation.set(.1 * sin(t * 3), t * .7, .08 * cos(t * 2.4));
      }
    }
  }
  // Loot left behind flickers into place between thin lines of light.
  const lineInk = new T.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending }), thread = new T.InstancedMesh(new T.CylinderGeometry(.006, .006, 1, 4).translate(0, .5, 0), lineInk, 90), threads = [], pose = new T.Object3D(); thread.frustumCulled = false; thread.count = 0; scene.add(thread);
  function arrive(x, y, z) { for (let i = 0; i < 6 && threads.length < 90; i++) threads.push({ x: x + (random() - .5) * .8, y, z: z + (random() - .5) * .5, h: .5 + random() * 1.1, t: -random() * .3 }); }

  // Build every effect once while the match loads, so the first hit is smooth.
  let kept = null;
  function warm(renderer, camera, actor) {
    const u = { gCut: { value: -999 }, gBlue: { value: 0 }, gT: { value: 0 } }, prop = new T.Mesh(plane, new T.MeshBasicMaterial()), worn = [], seen = actor.visible; actor.add(prop); actor.visible = true;
    actor.traverse((o) => { if (o.isMesh) worn.push([o, o.material]); }); ghost(actor, u);
    const hidden = [rays[0].g, splashes[0].m].filter((o) => !o.visible); for (const o of hidden) o.visible = true; glass.count = thread.count = 1; renderer.render(scene, camera); glass.count = thread.count = 0; for (const o of hidden) o.visible = false;
    // Keep these copies: letting go of them would throw the work away.
    kept = worn.map(([o, m]) => { const copy = o.material; o.material = m; return copy; }); prop.removeFromParent(); actor.visible = seen; return kept;
  }

  // --- every frame -------------------------------------------------------------------
  function update(dt, camera) {
    for (const s of splashes) { s.t += dt; const k = s.t / s.life; s.m.visible = k < 1; if (k < 1) s.u.t.value = k; }
    glass.count = 0;
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.t += dt; if (b.t >= b.life) { bits.splice(i, 1); continue; } b.vy -= b.weight * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.a += b.spin * dt; b.b += b.spin * .7 * dt;
      pose.position.set(b.x, b.y, b.z); pose.rotation.set(b.a, b.b, b.a * .6); pose.scale.setScalar(b.size * min(1, (1 - b.t / b.life) * 2.4)); pose.updateMatrix(); glass.setMatrixAt(glass.count, pose.matrix); glass.setColorAt(glass.count++, b.color);
    }
    if (glass.count) glass.instanceMatrix.needsUpdate = glass.instanceColor.needsUpdate = true;
    thread.count = 0; pose.rotation.set(0, 0, 0);
    for (let i = threads.length - 1; i >= 0; i--) { const l = threads[i]; l.t += dt; if (l.t > 1.1) { threads.splice(i, 1); continue; } if (l.t < 0) continue; const k = sin(PI * l.t / 1.1); pose.position.set(l.x, l.y, l.z); pose.scale.set(k, l.h * min(1, l.t * 5), k); pose.updateMatrix(); thread.setMatrixAt(thread.count++, pose.matrix); }
    if (thread.count) thread.instanceMatrix.needsUpdate = true;
    goodbyes(dt); numbers(dt, camera); pointers(dt, camera);
  }
  return { warm, hit, number, from, eliminate, stop, arrive, update, leaves: (avatar) => leaving.some((e) => e.avatar === avatar) };
}

// The screen edge and the health bars when it is you who got hit.
export function pain(edge, health) {
  let timer;
  return (kind, broke) => {
    const bar = health.querySelector(kind === "shield" ? ".shield" : ".life"); bar?.animate([{ filter: "brightness(2.6) saturate(.5)", transform: "translateX(-4px)" }, { transform: "translateX(3px)", offset: .3 }, { filter: "none", transform: "none" }], { duration: broke ? 460 : 280 });
    if (!prefs.damageFlash) return; edge.dataset.kind = broke ? "broke" : kind; edge.classList.add("active"); clearTimeout(timer); timer = setTimeout(() => edge.classList.remove("active"), broke ? 300 : 180);
  };
}
