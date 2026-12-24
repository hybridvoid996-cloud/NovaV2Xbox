import * as T from "/vendor/three/three.module.min.js";

// How builds come apart. Wood snaps into ragged boards and splinters, brick
// bursts into single bricks in a cloud of dust, and metal tears into bent
// sheets that tumble and throw sparks. Looks only, build.mjs owns the rules.
const { sin, cos, PI, min, max, abs, floor, random, hypot } = Math;
const V = T.Vector3, pick = list => list[floor(random() * list.length)], spread = n => (random() - .5) * n;
const chipPaint = {
  wood: [0xe6b877, 0xc88f4f, 0xf2d3a0, 0x8a5a34],
  brick: [0xd9643a, 0xa83a27, 0xe88650, 0x7a4234],
  metal: [0x86c653, 0x62b5a2, 0x5f8bb1, 0x9fafb7, 0x8a4a27],
};
const dustPaint = { wood: 0xead2a8, brick: 0xd9a58c, metal: 0xc3cfd2 };
export const rubbleLife = 1.45;

// A board one unit long with snapped, uneven ends.
export function snappedBoard() {
  const outline = new T.Shape(), teeth = [[.5, -.5], [.4, -.3], [.52, -.1], [.36, .08], [.47, .3], [.42, .5]], left = [[-.44, .5], [-.38, .26], [-.52, .06], [-.4, -.14], [-.5, -.34], [-.43, -.5]];
  [...teeth, ...left].forEach(([x, y], i) => i ? outline.lineTo(x, y) : outline.moveTo(x, y));
  const g = new T.ExtrudeGeometry(outline, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5), p = g.attributes.position, uv = g.attributes.uv;
  // The grain runs along the board. One strip of the wall's plank picture.
  for (let i = 0; i < p.count; i++) uv.setXY(i, (.48 + .4 * 2 * p.getY(i)) / 12, .02 + (p.getX(i) + .55) * .27);
  return g;
}
// A painted brick with every side showing its cell of the brick picture.
function brickBlock() {
  const g = new T.BoxGeometry(), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) { const end = i < 8 ? .26 : 1; uv.setXY(i, (.012 + uv.getX(i) * end * .976) / 4, (.02 + uv.getY(i) * .96) / 4); }
  return g;
}
// A torn sheet: stiff, with one hard crease, a few dents and a folded corner.
export function tornSheet() {
  const g = new T.PlaneGeometry(1, 1, 6, 4), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), rim = max(abs(x), abs(y)) > .49 ? 1 : 0, fold = max(0, x + y - .55);
    uv.setXY(i, (.02 + .96 * (x + .5)) / 4, (.02 + .96 * (y + .5)) / 4);
    p.setXYZ(i, x - fold * .5 + rim * .028 * sin(i * 7.3), y - fold * .5 + rim * .028 * sin(i * 4.1), max(0, x + .12) * .75 + .035 * sin(i * 5.7) + fold * 1.1);
  }
  g.computeVertexNormals();
  return g;
}
function softBall() {
  const el = document.createElement("canvas"); el.width = el.height = 64;
  const pen = el.getContext("2d");
  for (const [x, y, r, a] of [[32, 32, 30, .55], [23, 27, 18, .4], [41, 26, 16, .35], [35, 41, 18, .4]]) {
    const fade = pen.createRadialGradient(x, y, 0, x, y, r);
    fade.addColorStop(0, `rgba(255,255,255,${a})`); fade.addColorStop(1, "rgba(255,255,255,0)");
    pen.fillStyle = fade; pen.fillRect(0, 0, 64, 64);
  }
  return new T.CanvasTexture(el);
}
// Each copy shows its own part of a shared picture.
function picture(material) {
  material.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 cell;")
      .replace("#include <uv_vertex>", "#include <uv_vertex>\nvMapUv += cell;");
  };
  material.customProgramCacheKey = () => "rubble-cell";
  return material;
}
function cloudy(material) {
  material.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float fade;\nvarying float vFade;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFade = fade;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vFade;")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.a *= vFade;");
  };
  material.customProgramCacheKey = () => "rubble-dust";
  return material;
}

export function rubble(scene, { wood, brick, metal }) {
  const kinds = {
    wood: [snappedBoard(), picture(new T.MeshStandardMaterial({ map: wood, roughness: .86 })), 220],
    brick: [brickBlock(), picture(new T.MeshStandardMaterial({ map: brick, roughness: .9 })), 360],
    metal: [tornSheet(), picture(new T.MeshStandardMaterial({ map: metal, roughness: .5, metalness: .08, flatShading: true, side: T.DoubleSide })), 160],
    chip: [new T.TetrahedronGeometry(.6), new T.MeshStandardMaterial({ roughness: .9 }), 320],
    spark: [new T.BoxGeometry(), new T.MeshBasicMaterial({ toneMapped: false }), 90],
    dust: [new T.PlaneGeometry(), cloudy(new T.MeshBasicMaterial({ map: softBall(), transparent: true, depthWrite: false })), 70],
  };
  const pools = {}, pose = new T.Object3D(), tint = new T.Color(), eyeTurn = new T.Quaternion(), basis = new T.Matrix4(), axis = new V(), forward = new V(1, 0, 0);
  for (const [name, [geometry, material, cap]] of Object.entries(kinds)) {
    const mesh = new T.InstancedMesh(geometry, material, cap);
    mesh.name = "rubble-" + name; mesh.frustumCulled = false; mesh.count = 0; mesh.raycast = () => {};
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.setColorAt(0, tint.setHex(0xffffff));
    if (name === "dust") mesh.renderOrder = 3;
    const extra = name === "dust" ? "fade" : material.map ? "cell" : null;
    if (extra) geometry.setAttribute(extra, new T.InstancedBufferAttribute(new Float32Array(cap * (extra === "cell" ? 2 : 1)), extra === "cell" ? 2 : 1).setUsage(T.DynamicDrawUsage));
    pools[name] = { mesh, cap, list: [], extra: extra && geometry.attributes[extra] };
  }
  let last = null;
  function add(kind, b) {
    const { list, cap } = pools[kind];
    if (list.length >= cap) list.shift();
    list.push(Object.assign({ wait: 0, age: 0, spin: 0, turn: new V(1, 0, 0), color: 0xffffff, shade: 1, u: 0, v: 0, drag: 0, bounce: .3, life: rubbleLife * (.72 + .28 * random()) }, b));
  }
  const facing = (right, up, out) => new T.Quaternion().setFromRotationMatrix(basis.makeBasis(right, up, out));
  const anywhere = () => new V(spread(1), spread(1), spread(1)).normalize();
  function dust(stuff, at, size, strength, drift = null, wait = 0) {
    add("dust", { at: at.clone(), go: new V(spread(.9), .25 + random() * .5, spread(.9)).addScaledVector(drift ?? forward, drift ? .8 : 0), size, strength, color: dustPaint[stuff], roll: random() * 6, wait, life: .55 + random() * .4 });
  }
  function chips(stuff, at, out, n, force = 1) {
    for (let i = 0; i < n; i++) {
      const long = stuff === "wood" ? [.3 + .35 * random(), .035, .03] : stuff === "brick" ? [.09, .08, .08] : [.16, .13, .015];
      add("chip", { at: at.clone().add(new V(spread(.16), spread(.16), spread(.16))), go: new V(spread(3), 1 + random() * 2.6, spread(3)).addScaledVector(out, (1 + random() * 2.4)).multiplyScalar(force),
        size: long.map(v => v * (.6 + .8 * random())), pose: new T.Quaternion().setFromAxisAngle(anywhere(), random() * 6), turn: anywhere(), spin: 8 + random() * 14, color: pick(chipPaint[stuff]), shade: .8 + random() * .4, life: .5 + random() * .45 });
    }
  }
  function sparks(at, out, n) {
    for (let i = 0; i < n; i++) add("spark", { at: at.clone(), go: new V(spread(7), 1 + random() * 4, spread(7)).addScaledVector(out, 2 + random() * 3), size: [.16 + random() * .16, .014, .014], color: pick([0xffe9a0, 0xffbe45, 0xff8a2a]), life: .2 + random() * .28, bounce: .45 });
  }
  return {
    pools,
    // One blow that does not bring the piece down.
    chip(stuff, at, out) {
      chips(stuff, at, out, stuff === "metal" ? 4 : 8, .85);
      dust(stuff, at, stuff === "brick" ? .5 : .32, stuff === "metal" ? .25 : .55, out);
      if (stuff === "metal") sparks(at, out, 9);
    },
    // spots: where parts of the piece sat, each { at, right, up, out, w, h }.
    // blow: { point, dir } for a hit, nothing when it simply gives way.
    burst(stuff, spots, { blow = null, ground = 0, light = false } = {}) {
      // When a whole tower falls, spend fewer parts on each piece.
      const { list, cap } = pools[stuff], keep = list.length > cap * .6 ? .45 : list.length > cap * .35 ? .7 : 1;
      let puffs = 0;
      for (const s of spots) {
        const parts = stuff === "metal" ? 1 : 2;
        for (let i = 0; i < parts; i++) {
          if (random() > keep) continue;
          const at = s.at.clone(), full = stuff === "wood" ? { l: s.h * (.8 + random() * .5), w: s.w * .47, d: .07 } : stuff === "brick" ? { l: s.w * .92, w: s.h * .46, d: .2 } : { l: s.w * 1.22, w: s.h * 1.18, d: .42 };
          // Start exactly where they were in the piece, then let go.
          if (stuff === "wood") at.addScaledVector(s.right, (i - .5) * s.w * .5); else if (stuff === "brick") at.addScaledVector(s.up, (i - .5) * s.h * .5).addScaledVector(s.right, (i - .5) * s.w * .5);
          const far = blow ? at.distanceTo(blow.point) : 1.4, push = blow ? 1 / (1 + far * .55) : .16;
          const go = new V(spread(1.5), (blow ? .5 + random() * 2.1 : -.4), spread(1.5));
          if (blow) { go.addScaledVector(blow.dir, (3.6 + random() * 5) * push); axis.subVectors(at, blow.point); if (far > .05) go.addScaledVector(axis, (1.8 + random() * 2.4) * push / far); }
          else go.addScaledVector(s.out, spread(1.6));
          const heavy = stuff === "brick" ? .82 : 1;
          const turned = stuff === "wood" ? facing(s.up, s.right.clone().negate(), s.out) : facing(s.right, s.up, s.out);
          if (stuff === "metal") turned.multiply(new T.Quaternion().setFromAxisAngle(new V(0, 0, 1), spread(.5)));
          const cell = floor(random() * (stuff === "metal" ? 15 : stuff === "brick" ? 15 : 12));
          add(stuff, { at, go: go.multiplyScalar(heavy), size: [full.l, full.w, full.d], pose: turned, turn: stuff === "metal" ? s.right.clone().addScaledVector(anywhere(), .7).normalize() : anywhere(),
            spin: (stuff === "brick" ? 5 : stuff === "metal" ? 4.5 : 6) * (.4 + random()) * (blow ? .6 + push : .5), shade: (stuff === "metal" ? 1.05 : .82) + random() * .3, ground,
            wait: min(.12, far * .03) + random() * .02, bounce: stuff === "metal" ? .42 : stuff === "wood" ? .28 : .2, drag: stuff === "metal" ? .4 : .15,
            u: stuff === "wood" ? cell / 12 : cell % 4 / 4, v: stuff === "wood" ? random() * .42 : floor(cell / 4) / 4 * -1 + .75 });
        }
        const out = blow ? blow.dir : s.out;
        if (random() < (light ? .35 : .55) * keep) chips(stuff, s.at, out, stuff === "metal" ? 1 : 2, .7);
        if (puffs < (stuff === "brick" ? 9 : stuff === "wood" ? 5 : 3) * keep && random() < .6) { puffs++; dust(stuff, s.at, (stuff === "brick" ? 2 : 1.3) * (light ? .6 : 1), stuff === "brick" ? 1 : .6, blow?.dir, .03); }
      }
      if (blow) { dust(stuff, blow.point, light ? .6 : 1.7, .85, blow.dir); if (stuff === "metal") sparks(blow.point, blow.dir.clone().negate(), light ? 8 : 18); }
    },
    clear() { for (const { mesh, list } of Object.values(pools)) { list.length = mesh.count = 0; scene.remove(mesh); } last = null; },
    // camera: parts shrink away before they can cover the screen.
    update(now, camera) {
      const gone = last === null ? 0 : max(0, now - last), dt = min(.05, gone);
      last = now;
      if (camera) eyeTurn.copy(camera.quaternion);
      for (const [name, { mesh, list, extra }] of Object.entries(pools)) {
        let n = 0;
        for (const b of list) {
          b.age += gone;
          const t = b.age - b.wait;
          if (t >= b.life) continue;
          if (t > 0 && dt) {
            const heavy = name === "dust" ? 0 : name === "spark" ? 9 : 14, slow = Math.exp(-(name === "dust" ? 2.2 : b.drag) * dt);
            b.go.x *= slow; b.go.z *= slow; b.go.y = b.go.y * slow - heavy * dt;
            b.at.addScaledVector(b.go, dt);
            const rest = (b.ground ?? -Infinity) + min(b.size?.[1] ?? 0, b.size?.[2] ?? 0, .1) * .5 + .02;
            if (name !== "dust" && b.at.y < rest && b.go.y < 0) {
              b.at.y = rest; b.go.y *= -b.bounce; b.go.x *= .62; b.go.z *= .62; b.spin *= .55;
              if (b.go.y < .5) { b.go.y = 0; b.spin *= .3; }
            }
          }
          const near = camera ? T.MathUtils.smoothstep(b.at.distanceTo(camera.position), .9, name === "dust" ? 3 : 2.1) : 1;
          list[n] = b;
          pose.position.copy(b.at);
          if (name === "dust") {
            const k = max(0, t) / b.life, size = b.size * (.45 + .9 * (1 - (1 - k) ** 2));
            pose.quaternion.copy(eyeTurn); pose.rotateZ(b.roll + k * .5); pose.scale.setScalar(max(.001, size));
            extra.setX(n, t <= 0 ? 0 : b.strength * min(1, k * 9) * (1 - k) ** 1.4 * near);
          } else {
            if (name === "spark") { pose.quaternion.setFromUnitVectors(forward, axis.copy(b.go).normalize()); pose.scale.set(b.size[0] * (1 - t / b.life * .7), b.size[1], b.size[2]); }
            else {
              if (t > 0 && dt && b.spin) b.pose.premultiply(new T.Quaternion().setFromAxisAngle(b.turn, b.spin * dt));
              pose.quaternion.copy(b.pose);
              pose.scale.fromArray(b.size).multiplyScalar(max(.001, 1 - T.MathUtils.smoothstep(t, b.life * .72, b.life)));
            }
            pose.scale.multiplyScalar(max(.001, near));
            if (extra) extra.setXY(n, b.u, b.v);
          }
          pose.updateMatrix(); mesh.setMatrixAt(n, pose.matrix);
          mesh.setColorAt(n, tint.setHex(b.color).multiplyScalar(b.shade)); n++;
        }
        list.length = mesh.count = n;
        if (!n) { if (mesh.parent) scene.remove(mesh); continue; }
        if (!mesh.parent) scene.add(mesh);
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
        if (extra) extra.needsUpdate = true;
      }
    },
  };
}
