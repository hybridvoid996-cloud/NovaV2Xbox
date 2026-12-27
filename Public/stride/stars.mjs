import { playTune, MINE, OTHERS } from "./emote-music.mjs?v=2";
import * as T from "/vendor/three/three.module.min.js";
import { prefs } from "./settings.mjs?v=150";
import { championHit } from "./champion.mjs?v=5";

const V = T.Vector3;
const { sin, cos, PI } = Math;

function practiceStar() {
  const group = new T.Group();
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const angle = (i * PI) / 5,
      radius = i % 2 ? 0.109 : 0.211;
    shape[i ? "lineTo" : "moveTo"](sin(angle) * radius, cos(angle) * radius);
  }
  shape.closePath();
  const gold = new T.MeshStandardMaterial({
    color: 0xffbf2b,
    emissive: 0x7c4105,
    roughness: 0.36,
  });
  const star = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.045,
      bevelThickness: 0.021,
      bevelSize: 0.012,
      bevelSegments: 2,
    }),
    gold,
  );
  star.position.z = -0.0225;
  star.castShadow = true;
  group.add(star);
  const rim = new T.Mesh(
    new T.TorusGeometry(0.285, 0.013, 8, 48),
    new T.MeshBasicMaterial({ color: 0xfff2ac }),
  );
  group.add(rim);
  const trim = new T.Mesh(
    new T.TorusGeometry(0.304, 0.008, 6, 38, PI * 0.68),
    new T.MeshBasicMaterial({ color: 0x36e6ff }),
  );
  const opposite = trim.clone();
  opposite.rotation.z = PI;
  group.add(trim, opposite);
  return group;
}

// Short ribbon built from recent positions of the star in world space.
function ribbon(scene) {
  const geometry = new T.BufferGeometry();
  const coordinates = new T.BufferAttribute(new Float32Array(18 * 6), 3);
  const colors = new T.BufferAttribute(new Float32Array(18 * 8), 4);
  geometry.setAttribute("position", coordinates);
  geometry.setAttribute("color", colors);
  const indices = [];
  for (let i = 0; i < 34; i += 2)
    indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
  geometry.setIndex(indices);
  const mesh = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      vertexColors: true,
    }),
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const history = [];
  const head = new T.Color(), tail = new T.Color();
  return (dt, tip, shaft, hit) => {
    if (hit) { head.set(hit[0]); tail.set(hit[1]); } else { head.setRGB(1, 0.88, 0.38); tail.setRGB(1, 0.06, 0.43); }
    for (const sample of history) sample.age += dt;
    while (history.length && history[0].age > 0.135) history.shift();
    if (tip) {
      if (history.length === 18) history.shift();
      history.push({ age: 0, tip: tip.clone(), shaft: shaft.clone() });
    }
    mesh.visible = history.length >= 2;
    if (!mesh.visible) return;
    history.forEach(({ age, tip, shaft }, i) => {
      const alpha = 1 - age / 0.135;
      coordinates.setXYZ(i * 2, tip.x, tip.y, tip.z);
      coordinates.setXYZ(i * 2 + 1, shaft.x, shaft.y, shaft.z);
      colors.setXYZW(i * 2, head.r, head.g, head.b, alpha * 0.88);
      colors.setXYZW(i * 2 + 1, tail.r, tail.g, tail.b, alpha * (hit ? 0.3 : 0.08));
    });
    geometry.setDrawRange(0, (history.length - 1) * 6);
    coordinates.needsUpdate = colors.needsUpdate = true;
  };
}

import { soundbox, earshot } from "./sounds.mjs?v=150";
import { foley } from "./foley.mjs?v=150";

export function starPractice(scene, currentDoll, shimmer) {
  const template = practiceStar();
  const targets = [
    [-0.48, -4.74],
    [0, 2],
    [-3.7, 9],
    [3.7, 15],
  ].map(([x, z]) => {
    const object = template.clone();
    scene.add(object);
    return { object, base: new V(x, 1.29, z), age: 1, hp: 150, respawn: 0 };
  });
  const sweep = ribbon(scene);
  const ring = new T.Mesh(
    new T.RingGeometry(0.92, 1, 48),
    new T.MeshBasicMaterial({
      color: 0xfff3b2,
      transparent: true,
      depthWrite: false,
    }),
  );
  const burst = new T.Group();
  burst.add(ring);
  const sparks = Array.from({ length: 16 }, (_, i) => {
    const sprite = new T.Sprite(shimmer);
    burst.add(sprite);
    const a = i * 2.4;
    return {
      sprite,
      dir: new V(cos(a), sin(a), sin(a * 3.2)).multiplyScalar(
        0.42 + (i % 4) * 0.15,
      ),
    };
  });
  scene.add(burst);
  const flare = championHit(scene);
  let audio,
    elapsed = 1,
    connected = false,
    previous = Infinity,
    whoosh = false;
  const path = new T.Line3(),
    nearest = new V(),
    shaft = new V(),
    far = new V();
  // One volume control per kind of sound, all feeding the main volume.
  const buses={},MAKEUP=.8;
  // A page that opens behind another one stays quiet too.
  let away=globalThis.document?.hidden??false;
  function bus(name){
    if(!audio)return null;
    if(!buses.main){buses.main=audio.createGain();const limit=audio.createDynamicsCompressor();limit.threshold.value=-10;limit.knee.value=10;limit.ratio.value=3;limit.attack.value=.004;limit.release.value=.2;
      // Browsers quietly turn a compressor up again; this takes that back.
      const calm=audio.createGain();calm.gain.value=MAKEUP;buses.main.connect(limit).connect(calm).connect(audio.destination)}
    if(!buses[name]){buses[name]=audio.createGain();buses[name].connect(buses.main)}
    mix();
    return buses[name];
  }
  // Tones and air go through a small dark room: no hard edges, a soft end.
  const rooms=new Map();
  function soft(out){
    if(rooms.has(out))return rooms.get(out);
    const into=audio.createGain(),low=audio.createBiquadFilter(),echo=audio.createConvolver(),wet=audio.createGain(),n=Math.floor(audio.sampleRate*.7),ir=audio.createBuffer(2,n,audio.sampleRate);
    for(let c=0;c<2;c++){const d=ir.getChannelData(c);let a=0;for(let i=0;i<n;i++){const t=i/n;a+=(Math.random()*2-1-a)*(.34-.28*t);d[i]=a*Math.min(1,i/300)*Math.exp(-t*5.5)}}
    echo.buffer=ir;low.type="lowpass";low.frequency.value=4200;low.Q.value=.5;wet.gain.value=.55;
    into.connect(low);low.connect(out);low.connect(echo).connect(wet).connect(out);rooms.set(out,into);return into;
  }
  function mix(){
    if(!buses.main)return;
    buses.main.gain.value=away&&!prefs.background?0:prefs.volume/100;
    for(const [name,key] of Object.entries({guns:"volGuns",build:"volBuild",tools:"volTools",others:"volOthers",emotes:"volEmotes"}))
      if(buses[name])buses[name].gain.value=prefs[key]/100;
  }
  addEventListener("royaleSettings",mix);
  addEventListener("blur",()=>{away=true;mix()});
  globalThis.document?.addEventListener?.("visibilitychange",()=>{away=document.hidden||!document.hasFocus();mix()});
  addEventListener("focus",()=>{away=false;mix()});
  const real = soundbox({ audio: () => audio, bus }), crowd = earshot(), life = foley({ audio: () => audio, bus, real });
  // Where something is, as you hear it with your camera.
  function spotted(point, camera, near, rolloff) {
    if (!audio || !prefs.volOthers || !prefs.volume) return null;
    const at = point.clone().applyMatrix4(camera.matrixWorldInverse), panner = new PannerNode(audio, { panningModel: prefs.headphones ? "HRTF" : "equalpower", distanceModel: "inverse", refDistance: near, rolloffFactor: rolloff, positionX: at.x, positionY: at.y, positionZ: at.z });
    panner.connect(bus("others")); setTimeout(() => panner.disconnect(), 900); return panner;
  }
  // Fetched ahead of time, once the page has settled.
  if (globalThis.OfflineAudioContext) setTimeout(() => real.warm(), 1200);
  let noise;
  function swish(length, high, low, level, out=bus("tools")) {
    if (!audio) return;
    if (!noise) {
      noise = audio.createBuffer(
        1,
        Math.floor(audio.sampleRate * 0.45),
        audio.sampleRate,
      );
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const source = audio.createBufferSource(),
      filter = audio.createBiquadFilter(),
      gain = audio.createGain(),
      now = audio.currentTime;
    source.buffer = noise;
    filter.type = "bandpass";
    filter.Q.value = 1.35;
    filter.frequency.setValueAtTime(high, now);
    filter.frequency.exponentialRampToValueAtTime(low, now + length);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + length * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    source.connect(filter).connect(gain).connect(soft(out));
    source.start(now);
    source.stop(now + length);
  }
  // Recorded sounds, loaded once the axe that uses them is in hand.
  const clips = {};
  let special;
  function load(name) {
    if (!audio || clips[name]) return;
    const clip = clips[name] = {};
    fetch("./shop/" + name + ".wav?v=1").then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })
      .then((data) => audio.decodeAudioData(data)).then((buffer) => { clip.buffer = buffer; })
      .catch((error) => console.warn("Could not load " + name, error));
  }
  function play(name, level) {
    const buffer = clips[name]?.buffer;
    if (!audio || !buffer) return false;
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = buffer;
    // Never quite the same twice in a row.
    source.playbackRate.value = .975 + Math.random() * .05;
    gain.gain.value = level;
    source.connect(gain).connect(bus("tools"));
    source.start();
    return true;
  }
  // Each at the volume that makes it as loud as an ordinary pickaxe.
  const axeLevel = { champion: [.32, .19], frost: [.39, .23], goldaxe: [.36, .17], thorn: [.24, .26] };
  const level = (axe, hit) => axeLevel[axe]?.[hit ? 0 : 1] ?? .3;
  const cued = { action: "", at: 0 };
  // Hit points ring higher the longer you keep hitting them.
  let streak = 0;
  function chime(n) { real.play("bell", { gain: .4, rate: 2 ** ((Math.min(n, 9) * 2 - 2) / 12), vary: 0 }); }
  function sound(frequency, end, length, volume, out=bus("tools")) {
    if (!audio) return;
    const oscillator = audio.createOscillator(),
      gain = audio.createGain(),
      now = audio.currentTime;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + length);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(.018, length * .3));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
    oscillator.connect(gain).connect(soft(out));
    oscillator.start(now);
    oscillator.stop(now + length);
  }
  function reset() {
    previous = Infinity;
    connected = false;
    elapsed = 1;
    sweep(1);
    targets.forEach((t) => (t.age = 1));
  }
  function update(dt, time, camera, hideTargets = false, builds) {
    const doll = currentDoll(), wand = doll.wand;
    const t = doll.swingTime;
    special = wand.getObjectByName("adminAxe")?.userData;
    if (special) { load(special.sound + "-hit"); load(special.sound + "-swing"); }
    const began = doll.swinging && t < previous;
    if (t < previous) connected = false;
    if (began) whoosh = !!special && play(special.sound + "-swing", level(special.sound));
    const active = doll.swinging && t >= 0.21 && previous < 0.42;
    if (t >= 0.21 && previous < 0.21 && active && !whoosh) {
      real.play("swing", { gain: .3, vary: .06 });
    }
    elapsed += dt;
    flare.update(dt, camera);
    if (doll.swinging) {
      path.start.copy(path.end);
      wand.localToWorld(path.end.set(0.014, 0.49, 0.07));
      if (t < previous) path.start.copy(path.end);
    }
    if (active) wand.localToWorld(shaft.set(0.014, 0.24, 0.07));
    // Its trail runs off the head, higher than where tools connect.
    if (special && active) { wand.localToWorld(far.set(0.014, special.trail[1], 0.07)); wand.localToWorld(shaft.set(0.014, special.trail[0], 0.07)); }
    sweep(dt, active ? (special ? far : path.end) : null, shaft, special?.hit);
    if (active && !connected && builds?.count) {
      const point = builds.strike(path, t);
      if (point) {
        connected = true;
        elapsed = 0;
        burst.position.copy(point);
        doll.impact();
        if (special) { flare.play(point, special.hit); special.struck?.(); elapsed = 1; }
        if (!special || !play(special.sound + "-hit", level(special.sound, true))) {
          real.hit(builds.struck ?? "wood");
        }
        // A clean hit on the hit point rings.
        streak = builds.critical ? streak + 1 : 0;
        if (streak) chime(streak);
      }
    }
    previous = t;
    for (const target of targets) {
      const { object, base } = target;
      if (target.respawn > 0) {
        target.respawn = Math.max(0, target.respawn - dt);
        if (!target.respawn) target.hp = 150;
      }
      if (hideTargets || target.respawn > 0) {
        object.visible = false;
        continue;
      }
      target.age += dt;
      object.position.copy(base);
      object.position.y += 0.043 * sin(time * 3 + base.z);
      if (
        active &&
        !connected &&
        path
          .closestPointToPoint(object.position, true, nearest)
          .distanceTo(object.position) < 0.415
      ) {
        connected = true;
        elapsed = target.age = 0;
        burst.position.copy(nearest);
        doll.impact();
        if (special) { flare.play(nearest, special.hit); special.struck?.(); elapsed = 1; }
        if (!special || !play(special.sound + "-hit", level(special.sound, true))) {
          sound(720, 1040, 0.18, 0.09);
          sound(1560, 2080, 0.32, 0.045);
        }
      }
      const p = Math.min(1, target.age / 0.53);
      object.position.y += 0.32 * sin(p * PI) * (1 - p);
      object.rotation.y =
        0.21 * sin(time * 2.4 + base.z) + 2 * PI * (1 - (1 - p) ** 3);
      object.scale.setScalar(1 - 0.36 * sin(PI * p * 3) * (1 - p));
      object.children[2].rotation.z = time * 1.8;
      object.children[3].rotation.z = time * 1.8 + PI;
      // Never let a hovering star cover the character from behind.
      const toStar = object.position.clone().sub(doll.actor.position);
      const toCamera = camera.position.clone().sub(doll.actor.position);
      toStar.y = toCamera.y = 0;
      object.visible =
        toStar.dot(toCamera) <= 0 ||
        toStar.lengthSq() > toCamera.lengthSq() ||
        Math.abs(toStar.x * toCamera.z - toStar.z * toCamera.x) >
          0.52 * toCamera.length();
    }
    burst.visible = elapsed < 0.41;
    if (burst.visible) {
      const p = elapsed / 0.41;
      ring.quaternion.copy(camera.quaternion);
      ring.scale.setScalar(0.09 + 0.62 * (1 - (1 - p) ** 3));
      ring.material.opacity = Math.max(0, 1 - p * 2);
      for (const { sprite, dir } of sparks) {
        sprite.position.copy(dir).multiplyScalar(1 - (1 - p) ** 3);
        sprite.position.y -= 0.19 * p * p;
        sprite.scale.setScalar((0.19 + 0.08 * sin(p * PI)) * (1 - p));
      }
    }
    return elapsed < 0.23;
  }
  return {
    pulse(origin, end, amount, builds) {
      const ray = new T.Ray(origin, end.clone().sub(origin).normalize());
      let nearestStar = null;
      const point = new V();
      for (const target of targets) {
        if (!target.object.visible || !target.hp) continue;
        if (
          ray.intersectSphere(
            new T.Sphere(target.object.position, 0.31),
            point,
          ) &&
          point.distanceToSquared(origin) < end.distanceToSquared(origin)
        ) {
          nearestStar = target;
          end.copy(point);
        }
      }
      let result = builds.pulse(origin, end, amount);
      const wall = !!result;
      if (!result && nearestStar) {
        const damage = Math.min(amount, nearestStar.hp);
        nearestStar.hp -= damage;
        nearestStar.age = 0;
        if (!nearestStar.hp) {
          nearestStar.respawn = 1.4;
          nearestStar.object.visible = false;
        }
        result = { damage, left: nearestStar.hp, point: end };
      }
      if (result) {
        elapsed = 0;
        burst.position.copy(result.point);
        // The bullet lands: what it hit answers a moment later.
        if (wall) this.land(builds.struck ?? "wood", origin.distanceTo(result.point));
        else life.mark(result.left ? "body" : "head");
      }
      return result;
    },
    // A blast near the practice stars. Returns what it did to each.
    splash(at, damageAt) {
      const out = [];
      for (const t of targets) {
        if (!t.object.visible || !t.hp) continue; const n = Math.min(damageAt(t.object.position.distanceTo(at)), t.hp); if (!(n > 0)) continue;
        t.hp -= n; t.age = 0; out.push({ damage: n, at: t.object.position.clone() }); if (!t.hp) { t.respawn = 1.4; t.object.visible = false; }
      }
      return out;
    },
    // Pickaxe against a tree, a rock, a wall or a player of the island.
    strike(kind, point) {
      if (special) { flare.play(point, special.hit); special.struck?.(); }
      if (!special || !play(special.sound + "-hit", level(special.sound, true))) real.hit(kind);
    },
    // One shot of the gun in your hands.
    note: (kind) => life.note(kind), mark: (tone) => life.mark(tone), aim: (on) => life.aim(on), air: (pace, open) => life.air(pace, open), nearby: (stuff, far) => life.nearby(stuff, far),
    feet: (dt, r, ground) => { if (audio) life.feet(dt, r, ground); },
    walk: (r, far, point, camera, ground) => { if (audio) life.walk(r, far, () => spotted(point, camera, 3, 1.5), ground); },
    shot(item) { this.enableSound(); real.shot(item.id); },
    // Hands on the gun while it reloads, and a click when it is empty.
    handle(item, was, now) { for (const [at, name] of real.steps(item.id)) if (was < at && now >= at) real.hand(name); },
    dry() { real.hand("dry"); },
    land(kind, far) { real.play(kind, { gain: .22 / (1 + far * .02), rate: 1.25, after: Math.min(.12, far / 343), out: bus("guns") }); },
    // Something gave way: a low boom with a crackle that fits the material.
    crack(stuff, far = 0, out = bus("tools")) {
      const k = 1 / (1 + far * .09);
      real.play("break-" + stuff, { gain: 1.05 * k, vary: .06, dull: far > 8 ? 14000 * k : 0, out });
    },
    ring: chime,
    // Glass when a shield takes it, a thump when a body does.
    hurt(kind, broke, far = 0) {
      // Your own hits have their marker sound; strangers hitting each other stays in the background.
      if (far > 34) return; const k = 1 / (1 + far * .11);
      real.play(kind === "shield" ? "shield" : "body", { gain: .5 * k, vary: .06 });
      if (broke) real.play("shatter", { gain: .62 * k });
    },
    // The light comes down, hums and takes them away.
    farewell(far = 0) { const k = 1 / (1 + far * .05); sound(240, 980, .7, .06 * k); setTimeout(() => { sound(700, 1500, .9, .04 * k); swish(.45, 900, 5200, .2 * k); }, 420); setTimeout(() => { sound(1500, 3100, .6, .035 * k); swish(.44, 3200, 7800, .16 * k); }, 1300); },
    // The glitter of a chest close by, and the fanfare when it opens.
    glitter(k) { if (!life.busy) real.play("bell", { gain: .15 * k, rate: [1.5, 1.68, 2, 2.24, 2.52][Math.floor(Math.random() * 5)], vary: 0 }); },
    // The latch rattles and snaps, the lid creaks up, a chord blooms and every
    // piece of loot leaves with a pop.
    fanfare() {
      real.play("latch", { gain: .5 }); real.play("lid", { gain: .55, after: .17 }); setTimeout(() => swish(.75, 600, 5200, .12), 165);
      [.5, .667, .84, 1, 1.335, 1.68].forEach((rate, i) => real.play("bell", { gain: .26, rate, vary: 0, gap: .03, after: .2 + i * .055 }));
      [2, 2.52, 3].forEach((rate, i) => real.play("bell", { gain: .08, rate, vary: 0, after: .56 + i * .085 }));
      for (let i = 0; i < 4; i++) real.play("raise", { gain: .2, rate: 1.3 + i * .08, after: .3 + i * .1 });
    },
    // The clips of an ammo box, its steel lid and a rattle of rounds.
    clasp() {
      real.play("clasp", { gain: .5 });
      for (let i = 0; i < 4; i++) real.play("shell", { gain: .2 - i * .03, rate: 1.1 + i * .07, after: .2 + i * .075 });
    },
    // Movement gear, quieter the further away it goes off.
    gadget(kind, far = 0) {
      const k = 1 / (1 + far * .07);
      if (kind === "pop") { sound(170, 620, .22, .16 * k); sound(520, 1500, .16, .06 * k); swish(.3, 700, 4200, .4 * k); }
      else if (kind === "toss") { swish(.16, 900, 3600, .22); sound(420, 640, .1, .04); }
      else if (kind === "rope") { swish(.34, 2400, 6800, .26 * k); sound(980, 520, .12, .06 * k); setTimeout(() => sound(300, 190, .09, .1 * k), 90); }
      else if (kind === "boom") real.play("boom", { gain: 1.6 * k, dull: far > 25 ? 2600 : 0, after: Math.min(.3, far / 343) });
      else if (kind === "splash") { real.play("flask", { gain: .6 * k }); real.play("shield", { gain: .34 * k, rate: .72, after: .05 }); }
      else if (kind === "gust") real.play("gust", { gain: .62 * k });
      else if (kind === "lamp") { real.play("rack", { gain: .28 * k, rate: .8 }); real.play("gust", { gain: .2 * k, rate: 1.5, after: .12 }); }
      else if (kind === "place") { sound(260, 140, .12, .12); sound(880, 1320, .2, .04); }
      else if (kind === "spring") { sound(140, 780, .34, .16); swish(.5, 500, 5200, .42); }
      else { sound(310, 220, .09, .06); setTimeout(() => sound(250, 180, .09, .05), 90); }
    },
    // Both feet on the ground after a long way down.
    thud(soft) { real.play("tree", { gain: soft ? .4 : .6, rate: .62, dull: 1400 }); real.play("raise", { gain: .22, rate: .8, after: .03 }); },
    // Working with your hands on a healing item: cloth for bandages, a cap that
    // comes off, glass when it is empty. Returns how many of the steps were heard.
    mend(s, k, step = 0, far = 0) {
      const k_ = 1 / (1 + far * .09), glassy = s.id === "cell" || s.id === "tank" || s.id === "fizz";
      if (s.revive) {
        // The cap, the jab, the hiss of the tube emptying, and a deep breath.
        const steps = [[.03, "raise", .3, 1.15], [.2, "clasp", .24, 1.3], [.27, "out", .3, 1.25], [.4, "swing", .3, 1.15], [.465, "body", .42, .9], [.49, "gust", .3, 1.5], [.76, "in", .28, 1.2], [.85, "case", .3, .8], [.93, "raise", .34, .85]];
        if (k >= 1) { real.play("good", { gain: .42 * k_, vary: 0 }); return 0; }
        while (step < steps.length && k >= steps[step][0]) { const [, name, gain, rate] = steps[step++]; real.play(name, { gain: gain * k_, rate }); } return step;
      }
      if (k >= 1) { real.play("raise", { gain: .4 * k_, rate: .92 }); if (s.shield || s.fill) real.play("shield", { gain: .5 * k_, rate: .62, vary: 0 }); return 0; }
      const steps = s.id === "bandage" ? [[.1, "raise", .32, 1.3], [.26, "raise", .26, 1.45], [.42, "raise", .28, 1.38], [.58, "raise", .26, 1.5], [.74, "raise", .28, 1.4], [.92, "edit", .3, 1.1]]
        : s.id === "kit" ? [[.03, "rack", .3, .9], [.17, "raise", .3, 1.2], [.36, "raise", .28, 1.3], [.56, "raise", .3, 1.2], [.76, "raise", .28, 1.35], [.95, "out", .32, .9]]
        : glassy || s.id === "thermos" ? [[.04, "raise", .26, 1.2], [s.id === "cell" ? .16 : s.id === "fizz" ? .2 : .09, glassy ? "edit" : "rack", .34, glassy ? .85 : .8]] : [[.02, "raise", .28, 1.25]];
      while (step < steps.length && k >= steps[step][0]) { const [, name, gain, rate] = steps[step++]; real.play(name, { gain: gain * k_, rate }); }
      return step;
    },
    chime(up) {
      if (up) life.note("good"); else real.play("knock", { gain: .4, rate: .7 });
    },
    resetHealth() {
      for (const t of targets) {
        t.hp = 150;
        t.respawn = 0;
      }
    },
    reset,
    update,
    cue(action, stuff = "wood", id) {
      this.enableSound();
      if (action === "tile" || action === "open") return life.note(action);
      if (action === "near") return life.nearby(stuff, id);
      // Leaving the blueprints and picking a tool can both ask for the same sound.
      const now = performance.now(); if (action === cued.action && now - cued.at < 70 && action !== "place") return; cued.action = action; cued.at = now;
      if (action === "axe") real.play("draw", { gain: .4 });
      else if (action === "gun") life.draw(id);
      else if (action === "draw") real.play("raise", { gain: .22, rate: 1.12 });
      else if (action === "edit") {
        const out=bus("build");
        real.play("edit", { gain: .4, out });
      } else {
        const out=bus("build");
        real.play("put-" + stuff, { gain: .56, vary: .06, out });
      }
    },
    // Another player's shot, placed where it happened.
    hear(point, camera, wide, id) {
      this.onHear?.(point);
      if (!audio || !prefs.volOthers || !prefs.volume) return;
      const place = point.clone().applyMatrix4(camera.matrixWorldInverse);
      if (!crowd(place.length(), audio.currentTime)) return;
      const panner = new PannerNode(audio, {
        panningModel: prefs.headphones ? "HRTF" : "equalpower",
        distanceModel: "inverse", refDistance: 7, rolloffFactor: 1.35,
        positionX: place.x, positionY: place.y, positionZ: place.z,
      });
      panner.connect(bus("others"));
      real.far(id ?? (wide ? "tac" : "scar"), place.length(), panner);
      setTimeout(() => panner.disconnect(), 2600);
    },
    // The beat of one emote, from t seconds in. Yours may switch the sound on.
    tune(id, t, mine = false) {
      if (mine) this.enableSound();
      return audio?.state === "closed" || !audio ? null : playTune(audio, bus("emotes"), id, t, mine ? MINE : OTHERS);
    },
    enableSound() {
      if (window.AudioContext) {
        audio ??= new AudioContext();
        if (audio.state === "suspended") audio.resume().catch(() => {});
      }
    },
  };
}
