// The battle bus and everything that moves on it. The model itself is player
// supplied and credited in shop/credits.md. The flames, the lights, the clouds
// and all the movement are made here.
import * as T from "/vendor/three/three.module.min.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
const { sin, cos, PI, max, min, exp, random, floor } = Math, V = T.Vector3;
export const BUS_SCALE = 1.9, BUS_DROP = 3;
// How far the nose, the wheels and the balloon are from the middle, in model units.
const FRONT = [.56, 3.75], REAR = [.53, -2.56], BURNER = -1.02;

function spotMap(stops) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), f = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, s] of stops) f.addColorStop(k, s); g.fillStyle = f; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); }
// A fat summer cloud: a pile of soft balls, lit from above.
function puffMap() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"); let s = 77; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (const [tone, lift, many] of [["150,182,226", 14, 30], ["226,238,252", 0, 44], ["255,255,255", -14, 34]]) for (let i = 0; i < many; i++) {
    const k = r() * 2 - 1, x = 256 + k * 178, big = (30 + r() * 40) * (1 - Math.abs(k) * .52), y = 150 - (1 - k * k) * 44 * r() + lift, f = g.createRadialGradient(x, y, 0, x, y, big); f.addColorStop(0, `rgba(${tone},.5)`); f.addColorStop(.55, `rgba(${tone},.26)`); f.addColorStop(1, `rgba(${tone},0)`); g.fillStyle = f; g.fillRect(x - big, y - big, big * 2, big * 2);
  }
  const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; return m;
}
const noise = "float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}";

export function battleBus(scene) {
  const root = new T.Group(), hull = new T.Group(), body = new T.Group(); root.name = "bus"; root.visible = false; root.add(hull); hull.add(body); body.scale.setScalar(BUS_SCALE); body.position.y = -BUS_DROP; scene.add(root);
  const time = { value: 0 }, burn = { value: 0 }, thrust = { value: 0 }, sway = { value: new T.Vector2() }, spin = { value: 0 };
  const additive = (fragment, uniforms = {}, vertex = "") => new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { time, burn, thrust, ...uniforms }, vertexShader: `uniform float time;uniform float burn;uniform float thrust;varying vec2 at;void main(){at=uv;vec3 p=position;${vertex}gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`, fragmentShader: `uniform float time;uniform float burn;uniform float thrust;varying vec2 at;${noise}void main(){${fragment}}` });

  // The balloon breathes and trails behind the bus, the wheels freewheel and the
  // dish searches the sky, all worked out per corner on the graphics card.
  const alive = (m) => { m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { busTime: time, busBurn: burn, busSway: sway, busSpin: spin });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float busTime;uniform float busBurn;uniform float busSpin;uniform vec2 busSway;varying vec3 busAt;\nvec2 roll_(vec2 p,vec2 c,float a){p-=c;float s=sin(a),k=cos(a);return c+vec2(p.x*k-p.y*s,p.x*s+p.y*k);}")
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        busAt=position;vec3 q=position;
        if(abs(q.x)>.5&&distance(q.yz,vec2(${FRONT}))<.47)q.yz=roll_(q.yz,vec2(${FRONT}),busSpin);
        if(abs(q.x)>.5&&distance(q.yz,vec2(${REAR}))<.44)q.yz=roll_(q.yz,vec2(${REAR}),busSpin);
        if(q.x<-1.15&&q.y>3.5&&q.y<5.1&&q.z>-1.3&&q.z<.7)q.xz=mix(q.xz,roll_(q.xz,vec2(-1.2,-.35),.42*sin(busTime*.55)),smoothstep(-1.15,-1.4,q.x));
        float up=smoothstep(4.6,7.2,q.y),breath=1.+up*(.012*sin(busTime*1.7+q.y*.8)+.02*busBurn);q.xz=vec2(0.,-.86)+(q.xz-vec2(0.,-.86))*breath;
        q.xz+=busSway*max(0.,q.y-4.6)*.2;q.x+=up*.035*sin(busTime*.9);
        transformed=q;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform float busTime;uniform float busBurn;varying vec3 busAt;${noise}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        // The flame that came with the model burns, and lights the balloon from inside.
        if(length(busAt.xz-vec2(0.,${BURNER}))<.33&&busAt.y>3.86&&busAt.y<4.86){float k=clamp((busAt.y-3.9)/.85+(n(vec2(busAt.x*9.+busAt.z*9.,busAt.y*5.-busTime*6.))-.5)*.5,0.,1.);diffuseColor.rgb=vec3(0.);totalEmissiveRadiance+=mix(vec3(1.7,1.5,.9),vec3(1.5,.32,.03),k);}
        float inside=smoothstep(5.2,5.6,busAt.y)*(1.-smoothstep(6.,8.6,busAt.y));totalEmissiveRadiance+=vec3(1.,.5,.14)*inside*(.05+.42*busBurn);`);
  }; m.customProgramCacheKey = () => "bus"; return m; };
  const ready = new GLTFLoader().loadAsync("./bus.glb").then((g) => {
    g.scene.traverse((o) => { if (o.isMesh) { const m = o.material; o.material = alive(new T.MeshLambertMaterial({ map: m.map, color: m.color.clone().multiplyScalar(1.7), side: T.DoubleSide })); o.castShadow = true; o.frustumCulled = false; } }); body.add(g.scene);
  }).catch((error) => console.warn("The bus could not load", error));

  const spot = spotMap([[0, "#fff"], [.25, "#ffffffa0"], [1, "#fff0"]]);
  const halo = (color, size, opacity = .7) => { const s = new T.Sprite(new T.SpriteMaterial({ map: spot, color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; };
  // --- burner: roars into the balloon every few seconds ---
  const fire = new T.Mesh(new T.CylinderGeometry(.5, .1, 1, 14, 1, true).translate(0, .5, 0), additive("float k=at.y,w=n(vec2(at.x*9.,k*3.-time*7.)),a=(1.-k)*smoothstep(.1,.55,w+.5*(1.-k));gl_FragColor=vec4(mix(vec3(1.,.9,.55),vec3(1.,.32,.05),k),a*(.25+.75*burn));")); fire.position.set(0, 4.3, BURNER); body.add(fire);
  const roar = halo("#ffa23a", 2.2); roar.position.set(0, 4.8, BURNER); body.add(roar);
  // --- two jets on the back bumper ---
  const steel = new T.MeshPhongMaterial({ color: 0x454d5c, specular: 0xaab6c8, shininess: 60 }), brass = new T.MeshPhongMaterial({ color: 0xd9a13a, specular: 0xffe6a8, shininess: 80 }), jets = [], glow = [];
  for (const x of [-.62, .62]) {
    const g = new T.Group(); g.position.set(x, .92, -5.02); body.add(g); const tube = (a, b, h, z, m) => { const o = new T.Mesh(new T.CylinderGeometry(a, b, h, 18, 1, m === steel && h > .3).rotateX(PI / 2), m); o.position.z = z; g.add(o); return o; };
    tube(.17, .27, .62, -.1, steel).material.side = T.DoubleSide; tube(.29, .29, .07, -.4, brass); tube(.2, .2, .08, .16, brass); for (let i = 0; i < 6; i++) { const f = new T.Mesh(new T.BoxGeometry(.035, .12, .4), brass), a = i / 6 * PI * 2; f.position.set(cos(a) * .27, sin(a) * .27, -.08); f.rotation.z = a - PI / 2; g.add(f); }
    for (const [r, long, inner] of [[.27, 2.9, 0], [.15, 1.8, 1]]) { const m = new T.Mesh(new T.CylinderGeometry(.03, r, 1, 16, 6, true).translate(0, .5, 0).rotateX(-PI / 2), additive(`float k=at.y,w=n(vec2(at.x*10.,k*4.-time*13.));float a=(1.-k)*(1.-k)*(.55+.6*w);gl_FragColor=vec4(${inner ? "mix(vec3(1.),vec3(.45,.9,1.),k)" : "mix(vec3(.3,.75,1.),vec3(.42,.16,1.),k)"},a*(.35+.65*thrust));`)); m.position.z = -.4; m.userData.long = long; g.add(m); jets.push(m); }
    const h = halo("#5cc8ff", 1.5); h.position.z = -.55; g.add(h); glow.push(h);
    // A thin trail of vapour that the wind pulls apart.
    for (const turn of [0, PI / 2]) { const m = new T.Mesh(new T.PlaneGeometry(1, 1, 1, 1).translate(0, -.5, 0).rotateX(PI / 2).rotateZ(turn), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { time, thrust }, vertexShader: "varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: `uniform float time;uniform float thrust;varying vec2 at;${noise}void main(){float k=1.-at.y,wide=mix(.1,.48,k),side=abs(at.x-.5);float a=smoothstep(wide,wide*.25,side)*smoothstep(0.,.12,k)*(1.-k)*(.35+.65*n(vec2(at.x*5.,k*16.+time*7.)));gl_FragColor=vec4(.93,.97,1.,a*.5*thrust);}` })); m.scale.set(1.5, 1.5, 20); m.position.z = -1.6; m.frustumCulled = false; g.add(m); }
  }
  // --- lights: headlamps, and party bulbs that chase each other round the roof ---
  for (const x of [-.72, .72]) { const beam = new T.Mesh(new T.CylinderGeometry(1.5, .13, 7, 18, 1, true).translate(0, 3.5, 0).rotateX(PI / 2), additive("float k=1.-at.y;gl_FragColor=vec4(1.,.93,.7,.2*k*k);")); beam.position.set(x, .86, 4.55); beam.rotation.x = .07; const h = halo("#fff0b8", 1.1, .8); h.position.set(x, .86, 4.6); body.add(beam, h); }
  const rail = []; for (let i = 0; i < 21; i++) { const z = -4.75 + i * .4; rail.push([-1.02, 2.5, z], [1.02, 2.5, z]); } for (const x of [-.6, -.2, .2, .6]) rail.push([x, 2.55, -4.98]);
  const bulbs = new T.InstancedMesh(new T.SphereGeometry(.05, 8, 6), new T.MeshBasicMaterial({ toneMapped: false }), rail.length), at = new T.Matrix4(), tone = new T.Color(), tones = ["#ffd25e", "#ff5ad0", "#5cf0ff", "#ffffff"].map((c) => new T.Color(c)); rail.forEach((p, i) => { bulbs.setMatrixAt(i, at.makeTranslation(...p)); bulbs.setColorAt(i, tones[i % 4]); }); bulbs.frustumCulled = false; body.add(bulbs);
  const beacons = [[0, 10.72, -.86, "#ff4d4d"], [-2.32, 8.4, -.86, "#ff4d4d"], [2.32, 8.4, -.86, "#45ff9a"]].map(([x, y, z, c]) => { const h = halo(c, 1.7); h.position.set(x, y, z); body.add(h); return h; });

  // --- clouds to fly past and to fall through ---
  const MANY = 46, seat = new T.InstancedBufferAttribute(new Float32Array(MANY * 4), 4), card = new T.InstancedBufferGeometry(), flat = new T.PlaneGeometry(1, .5); card.index = flat.index; card.setAttribute("position", flat.attributes.position); card.setAttribute("uv", flat.attributes.uv); card.setAttribute("seat", seat); card.instanceCount = MANY;
  const clouds = new T.Mesh(card, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: puffMap() }, time }, vertexShader: "attribute vec4 seat;uniform float time;varying vec2 at;varying float far;void main(){at=uv;if(fract(seat.w*7.3)>.5)at.x=1.-at.x;vec3 c=seat.xyz;c.x+=sin(time*.05+seat.w)*3.;vec4 p=viewMatrix*vec4(c,1.);far=-p.z;p.xy+=position.xy*seat.w;gl_Position=projectionMatrix*p;}",
    fragmentShader: "uniform sampler2D map;varying vec2 at;varying float far;void main(){vec4 c=texture2D(map,at);c.a*=smoothstep(5.,30.,far)*(1.-smoothstep(300.,620.,far))*.9;if(c.a<.01)discard;gl_FragColor=c;\n#include <colorspace_fragment>\n}" })); clouds.frustumCulled = false; clouds.visible = false; clouds.renderOrder = 4; scene.add(clouds);

  const lean = { roll: 0, rv: 0, pitch: 0, pv: 0, heave: 0, hv: 0 }; let gust = 0, chase = -1, next = 2, roaring = 0;
  return {
    root, ready, clouds,
    // Lay the clouds along the way, some beside the bus and some below it.
    route(path, floor_ = 0) {
      const high = path.height ?? 265, side = [path.dz, -path.dx];
      for (let i = 0; i < MANY; i++) { const low = i % 3 === 0, k = (i + random() * .8) / MANY * 1.3 - .15, off = (random() < .5 ? -1 : 1) * (low ? random() * 120 : 26 + random() * 120), y = low ? floor_ + (high - floor_) * (.42 + random() * .3) : high + (random() - .55) * 46; seat.setXYZW(i, path.x + path.dx * path.length * k + side[0] * off, y, path.z + path.dz * path.length * k + side[1] * off, 26 + random() * 44); } seat.needsUpdate = true; clouds.visible = true;
    },
    // Somebody jumped out: the bus gets lighter and bounces.
    kick(hard = 1) { lean.hv += 1.6 * hard; lean.rv += (random() - .5) * .22 * hard; },
    // power 0 … 1: how hard the jets push.
    update(t, dt, power = .7) {
      if (clouds.visible) time.value = t; if (!root.visible) return; time.value = t; dt = min(dt, .05);
      thrust.value += (power - thrust.value) * (1 - exp(-dt * 2.5)); spin.value += dt * (1.2 + thrust.value * 5);
      if (t > next) { roaring = 1; next = t + 3.2 + random() * 2.6; } roaring *= exp(-dt * 1.15); burn.value += ((roaring > .25 || power > .95 ? 1 : .12) - burn.value) * (1 - exp(-dt * 7));
      // Springs: it leans, dips its nose when it speeds up and always comes back.
      const wantRoll = sin(t * .62) * .045 + sin(t * 1.37) * .014, wantPitch = -.05 * thrust.value + sin(t * .48 + 1) * .022;
      lean.rv += ((wantRoll - lean.roll) * 9 - lean.rv * 2.2) * dt; lean.roll += lean.rv * dt; lean.pv += ((wantPitch - lean.pitch) * 7 - lean.pv * 2.4) * dt; lean.pitch += lean.pv * dt; lean.hv += (-lean.heave * 16 - lean.hv * 2.6) * dt; lean.heave += lean.hv * dt;
      hull.rotation.set(lean.pitch, sin(t * .31) * .02, lean.roll); hull.position.y = lean.heave + sin(t * 1.1) * .22;
      gust += ((-.5 * thrust.value + .3 * sin(t * .7)) - gust) * (1 - exp(-dt * 1.4)); sway.value.set(-lean.roll * 5 + .12 * sin(t * .8), gust);
      for (const j of jets) j.scale.z = j.userData.long * (.3 + .9 * thrust.value) * (.9 + .1 * sin(t * 41 + j.id)); for (const h of glow) h.material.opacity = .25 + .6 * thrust.value;
      fire.scale.y = .5 + 1.5 * burn.value; roar.material.opacity = .25 + .7 * burn.value; roar.scale.setScalar(1.5 + 1.6 * burn.value);
      beacons.forEach((b, i) => { b.material.opacity = max(0, sin(t * 3.4 + i * 2)) ** 3; });
      const beat = floor(t * 7); if (beat !== chase) { chase = beat; for (let i = 0; i < rail.length; i++) bulbs.setColorAt(i, tone.copy(tones[(i >> 1) % 4]).multiplyScalar(((i >> 1) + beat) % 4 ? .5 : 1.8)); bulbs.instanceColor.needsUpdate = true; }
    },
  };
}
