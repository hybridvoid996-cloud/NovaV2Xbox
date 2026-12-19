// What you see when something on the island is hit or breaks: splinters,
// puffs of dust, falling trees, the weak point and the materials that fly
// into your pockets. No rules here, royale.mjs decides the damage.
import * as T from "/vendor/three/three.module.min.js";
import { iconOf } from "./goods.mjs?v=85";
const V = T.Vector3, { sin, cos, PI, min, max, random, hypot, floor } = Math;
const shades = { wood: ["#c98d4e", "#e5b071", "#8a5a34", "#b0763f"], brick: ["#b5614c", "#a0503f", "#c97a5f", "#b9aa9b"], metal: ["#9db1c6", "#6f8094", "#d3dee9", "#54616f"], leaf: ["#7cc142", "#4e9a3a", "#a9d957"], rock: ["#9fb0bd", "#6d7b8d", "#c3d2db"] };
// Width, height and depth of one piece of each material.
const cuts = { wood: [.1, .62, .07], brick: [.24, .16, .2], metal: [.3, .02, .22], leaf: [.15, .01, .22], rock: [.24, .2, .22] };

export function wreck(scene, world) {
  // --- flying pieces ---
  const CAP = 420, bits = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), CAP), list = [], pose = new T.Object3D(), tint = new T.Color();
  bits.castShadow = true;
  // Dust is a soft ball: solid in the middle, gone at the rim.
  const ball = new T.IcosahedronGeometry(1, 2); ball.setAttribute("normal", ball.attributes.position.clone());
  const smoke = new T.MeshLambertMaterial({ color: 0xfff4e0, emissive: 0x6b6256, transparent: true, depthWrite: false });
  smoke.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat core=abs(dot(normalize(vViewPosition),normal));diffuseColor.a=.62*smoothstep(.05,.95,core);"); };
  const PUFFS = 90, puffs = new T.InstancedMesh(ball, smoke, PUFFS), clouds = [];
  for (const m of [bits, puffs]) { m.frustumCulled = false; m.count = 0; m.setColorAt(0, tint.set("#fff")); scene.add(m); }
  function bit(x, y, z, vx, vy, vz, kind, size = 1, life = 1) {
    if (list.length >= CAP) list.splice(0, list.length - CAP + 1);
    const c = shades[kind][floor(random() * shades[kind].length)], f = cuts[kind];
    list.push({ x, y, z, vx, vy, vz, kind, life: life * (.75 + random() * .5), t: 0, floor: world.floorAt(x, z, y) + .03, size: f.map((n) => n * size * (.65 + random() * .7)), color: c, a: random() * 6, b: random() * 6, spin: (random() - .5) * 16 });
  }
  function puff(x, y, z, size, color = "#fff6e6") { if (clouds.length >= PUFFS) clouds.shift(); const a = random() * PI * 2; clouds.push({ x, y, z, vx: cos(a) * .8, vy: .5 + random() * .7, vz: sin(a) * .8, size, t: 0, life: .5 + random() * .35, color }); }
  const look = (u) => u.solids[0]?.tag === "rock" ? "rock" : u.stuff;
  // A few chips from one blow. out points back at whoever swung.
  function chips(p, out, u, n = 9) {
    const kind = look(u), tree = u.solids[0]?.tag === "tree";
    for (let i = 0; i < n; i++) bit(p.x, p.y, p.z, out.x * (1 + random() * 2.6) + (random() - .5) * 3, 1.2 + random() * 3, out.z * (1 + random() * 2.6) + (random() - .5) * 3, kind, .5, .7);
    if (tree && n > 4) { const s = u.solids[0], h = s.y1 - s.y0; for (let i = 0; i < 7; i++) { const a = random() * PI * 2, r = random() * 1.5; bit(p.x + cos(a) * r, s.y0 + h * (.75 + random() * .35), p.z + sin(a) * r, (random() - .5) * 1.6, -.2, (random() - .5) * 1.6, "leaf", 1, 1.5); } }
    puff(p.x + out.x * .12, p.y, p.z + out.z * .12, .16 + n * .012);
  }
  // Everything a unit was made of comes apart where it stood.
  function shatter(u, share = 1) {
    const kind = look(u), size = (s) => (s.x1 - s.x0) * (s.y1 - s.y0) * (s.z1 - s.z0), total = u.solids.reduce((a, s) => a + size(s) ** .5, 0) || 1, n = min(64, 16 + total * 9) * share;
    for (const s of u.solids) {
      const part = max(2, n * size(s) ** .5 / total), cx = (s.x0 + s.x1) / 2, cz = (s.z0 + s.z1) / 2;
      for (let i = 0; i < part; i++) {
        const x = s.x0 + random() * (s.x1 - s.x0), y = s.y0 + random() * (s.y1 - s.y0), z = s.z0 + random() * (s.z1 - s.z0), d = max(.4, hypot(x - cx, z - cz));
        bit(x, y, z, (x - cx) / d * 2 + (random() - .5) * 3.4, 1 + random() * 3.6, (z - cz) / d * 2 + (random() - .5) * 3.4, kind, 1.15, 1.25);
        if (i % 4 === 0) puff(x, y, z, .35 + random() * .4);
      }
    }
  }

  // --- falling trees ---
  const falls = [];
  // look: [geometry, material, matrix, colour] of the tree as it stood.
  function topple([shape, mat, matrix, color], u, dx, dz) {
    const m = new T.InstancedMesh(shape, mat, 1); m.setMatrixAt(0, matrix); if (color) m.setColorAt(0, color); m.castShadow = true; m.frustumCulled = false; scene.add(m);
    const d = hypot(dx, dz) || 1, at = new V().setFromMatrixPosition(matrix); falls.push({ m, matrix: matrix.clone(), at, axis: new V(dz / d, 0, -dx / d), t: 0, u, dx: dx / d, dz: dz / d, tall: u.solids[0].y1 - u.solids[0].y0 });
    for (let i = 0; i < 8; i++) puff(at.x + (random() - .5), at.y + .25 + random() * .4, at.z + (random() - .5), .3 + random() * .25);
    for (let i = 0; i < 12; i++) bit(at.x, at.y + .5, at.z, (random() - .5) * 5, 2 + random() * 3, (random() - .5) * 5, "wood", .9, 1);
  }
  const turn = new T.Matrix4(), shift = new T.Matrix4(), back = new T.Matrix4(), out = new T.Matrix4();
  function fallen(dt) {
    for (let i = falls.length - 1; i >= 0; i--) {
      const f = falls[i]; f.t += dt; const k = min(1, f.t / .95), angle = 1.5 * k ** 2.6, gone = max(0, (f.t - 1) / .22);
      if (f.t > .95 && !f.boom) {
        f.boom = true; f.land?.();
        for (let j = 0; j < 26; j++) { const r = (.3 + random() * .8) * f.tall * 1.25, w = (random() - .5) * 2.4, x = f.at.x + f.dx * r + f.dz * w, z = f.at.z + f.dz * r - f.dx * w; bit(x, f.at.y + .5 + random(), z, (random() - .5) * 4, 1.5 + random() * 3, (random() - .5) * 4, j % 3 ? "leaf" : "wood", 1.3, 1.5); if (j % 3 === 0) puff(x, f.at.y + .5, z, .55 + random() * .5); }
      }
      if (gone >= 1) { f.m.removeFromParent(); f.m.dispose(); falls.splice(i, 1); continue; }
      out.copy(shift.makeTranslation(f.at.x, f.at.y, f.at.z)).multiply(turn.makeRotationAxis(f.axis, angle)); if (gone) out.multiply(turn.makeScale(1 - gone, 1 - gone, 1 - gone));
      out.multiply(back.makeTranslation(-f.at.x, -f.at.y, -f.at.z)).multiply(f.matrix); f.m.setMatrixAt(0, out); f.m.instanceMatrix.needsUpdate = true;
    }
  }

  // --- the weak point: a glowing blue disc with four orange corners ---
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); g.translate(128, 128);
  const halo = g.createRadialGradient(0, 0, 20, 0, 0, 92); for (const [at, color] of [[0, "#0b3f8c59"], [.55, "#1c8cffa6"], [.8, "#5fe1ffd9"], [1, "#2a9dff00"]]) halo.addColorStop(at, color);
  g.fillStyle = halo; g.beginPath(); g.arc(0, 0, 92, 0, PI * 2); g.fill();
  g.lineCap = "round"; g.shadowColor = "#39b6ff"; g.shadowBlur = 14; g.strokeStyle = "#e9fbff";
  for (const [r, w, from, long] of [[66, 9, .3, 1.5], [66, 9, 2.4, 1.5], [66, 9, 4.5, 1.5], [36, 6, 1.2, 2.2], [36, 6, 4.3, 2.2]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, from, from + long); g.stroke(); }
  g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 9, 0, PI * 2); g.fill();
  const c2 = document.createElement("canvas"); c2.width = c2.height = 256; const h = c2.getContext("2d"); h.translate(128, 128); h.fillStyle = "#ff9c38"; h.shadowColor = "#ff7a1a"; h.shadowBlur = 10;
  for (let i = 0; i < 4; i++) { h.save(); h.rotate(PI / 4 + i * PI / 2); h.beginPath(); h.moveTo(0, -96); h.lineTo(17, -120); h.lineTo(-17, -120); h.closePath(); h.fill(); h.restore(); }
  const disc = (canvas) => { const map = new T.CanvasTexture(canvas); map.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false })); m.renderOrder = 6; return m; };
  const swirl = disc(c), corners = disc(c2), mark = new T.Group(); mark.add(swirl, corners); mark.visible = false; scene.add(mark);
  let weak = null; const toward = new V();
  // Hop to a new spot on the same thing, close to the last blow.
  function aim(u, from, camera) {
    const right = new V().setFromMatrixColumn(camera.matrixWorld, 0), up = new V().setFromMatrixColumn(camera.matrixWorld, 1), o = camera.position, spot = new V(), d = new V(); weak = null;
    for (let i = 0; i < 22 && !weak; i++) {
      const a = random() * PI * 2, r = (.5 - i * .012) * (.75 + random() * .5);
      spot.copy(from).addScaledVector(right, cos(a) * r).addScaledVector(up, sin(a) * r * .85); d.copy(spot).sub(o); const l = d.length(); d.divideScalar(l);
      const hit = world.ray(o.x, o.y, o.z, d.x, d.y, d.z, l + 1.6, 0); if (hit.solid?.u !== u.id) continue;
      spot.copy(o).addScaledVector(d, hit.distance); if (spot.distanceTo(from) < 1.15) weak = { u, at: spot.clone(), t: 0 };
    }
  }
  const struck = (camera, u) => { if (weak?.u !== u) return false; camera.getWorldDirection(toward); const v = weak.at.clone().sub(camera.position), along = v.dot(toward); return v.addScaledVector(toward, -along).length() < .3; };

  // --- materials on their way to you ---
  const layer = document.createElement("div"); layer.id = "isleHaul"; document.body.append(layer);
  function haul(stuff, n, from, camera, big) {
    const goal = document.querySelector("#mats [data-stuff=" + stuff + "]")?.getBoundingClientRect(); if (!goal?.width) return;
    const p = new V().copy(from).project(camera), x = (p.x + 1) / 2 * innerWidth, y = (1 - p.y) / 2 * innerHeight, count = big ? 6 : 3, tx = goal.left + goal.width * .3, ty = goal.top + goal.height / 2;
    for (let i = 0; i < count; i++) {
      const icon = document.createElement("img"); icon.src = iconOf(stuff); icon.alt = ""; layer.append(icon);
      const a = random() * PI * 2, r = 34 + random() * 50, px = x + cos(a) * r, py = y + sin(a) * r * .7 - 26, at = (u, v, s, turn) => "translate(" + (u - 24) + "px," + (v - 24) + "px) scale(" + s + ") rotate(" + turn + "deg)";
      // Pop out, hang for a moment, then curve into the counter.
      const move = icon.animate([
        { transform: at(x, y, .2, 0), opacity: 0, offset: 0 }, { transform: at(px, py, 1.05, a * 40), opacity: 1, offset: .24, easing: "ease-in-out" }, { transform: at(px, py + 5, .95, a * 44), opacity: 1, offset: .42, easing: "cubic-bezier(.5,0,.9,.5)" },
        { transform: at(px + (tx - px) * .55, py + (ty - py) * .3, .8, a * 44 + 120), opacity: 1, offset: .75 }, { transform: at(tx, ty, .42, a * 44 + 260), opacity: .9, offset: 1 },
      ], { duration: 620 + i * 85, delay: i * 35, fill: "both" });
      move.onfinish = () => { icon.remove(); const b = document.querySelector("#mats [data-stuff=" + stuff + "]"); b?.classList.add("bump"); setTimeout(() => b?.classList.remove("bump"), 110); };
    }
    const text = document.createElement("b"); text.className = big ? "big" : ""; text.textContent = "+" + n; layer.append(text);
    text.animate([{ transform: "translate(" + (x + 46) + "px," + (y - 30) + "px) scale(.5)", opacity: 0 }, { transform: "translate(" + (x + 52) + "px," + (y - 44) + "px) scale(" + (big ? 1.25 : 1) + ")", opacity: 1, offset: .2 }, { transform: "translate(" + (x + 54) + "px," + (y - 52) + "px) scale(1)", opacity: 1, offset: .7 }, { transform: "translate(" + (x + 56) + "px," + (y - 74) + "px) scale(.9)", opacity: 0 }], { duration: 850, fill: "both" }).onfinish = () => text.remove();
  }

  // --- health of what you are hitting ---
  const bar = document.createElement("div"); bar.id = "isleHealth"; bar.hidden = true; bar.innerHTML = "<i></i><em></em><b></b>"; document.body.append(bar);
  let shown = null, until = 0, said = -1;
  function health(u, seconds = 1.8) { if (!u || u.gone && u.hp > 0) return; if (shown !== u) { shown = u; said = -1; bar.firstChild.style.transition = bar.children[1].style.transition = "none"; } until = performance.now() + seconds * 1000; }

  return {
    chips, shatter, topple, aim, struck, haul, health, puff,
    clearAim() { weak = null; }, get weak() { return weak; }, get busy() { return list.length + clouds.length + falls.length; },
    update(dt, camera, player) {
      let n = 0;
      for (const p of list) {
        p.t += dt; if (p.t >= p.life) continue; const leaf = p.kind === "leaf"; p.vy -= (leaf ? 3.2 : 15) * dt; if (leaf) { p.vy = max(p.vy, -1.5); p.vx += sin(p.t * 7 + p.a) * dt * 3; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < p.floor) { p.y = p.floor; p.vy = leaf ? 0 : -p.vy * .34; p.vx *= .6; p.vz *= .6; p.spin *= .5; }
        p.a += p.spin * dt; p.b += p.spin * .7 * dt; const k = min(1, (p.life - p.t) / .25);
        pose.position.set(p.x, p.y, p.z); pose.rotation.set(p.a, p.b, p.a * .5); pose.scale.set(p.size[0] * k, p.size[1] * k, p.size[2] * k); pose.updateMatrix(); bits.setMatrixAt(n, pose.matrix); bits.setColorAt(n, tint.set(p.color)); list[n++] = p;
      }
      list.length = bits.count = n; if (n) bits.instanceMatrix.needsUpdate = bits.instanceColor.needsUpdate = true;
      n = 0; for (const p of clouds) { p.t += dt; if (p.t >= p.life) continue; const k = p.t / p.life, s = p.size * (1 - (1 - min(1, k * 2.2)) ** 3) * (1 - max(0, k - .4) / .6); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; pose.position.set(p.x, p.y, p.z); pose.rotation.set(k, k * 2, 0); pose.scale.setScalar(max(.001, s)); pose.updateMatrix(); puffs.setMatrixAt(n, pose.matrix); puffs.setColorAt(n, tint.set(p.color)); clouds[n++] = p; }
      clouds.length = puffs.count = n; if (n) puffs.instanceMatrix.needsUpdate = puffs.instanceColor.needsUpdate = true;
      fallen(dt);
      if (weak) { weak.t += dt; if (weak.u.gone || weak.t > 4 || hypot(weak.at.x - player.x, weak.at.z - player.z) > 4.2) weak = null; }
      mark.visible = !!weak;
      if (weak) {
        // Draw it a little in front, so bumpy bark never hides it.
        toward.copy(camera.position).sub(weak.at); const l = toward.length(), off = min(.45, l * .3); mark.position.copy(weak.at).addScaledVector(toward, off / l); mark.quaternion.copy(camera.quaternion);
        const k = 1 - off / l, s = (.5 + .03 * sin(weak.t * 9)) * k * min(1, weak.t * 9 + .2) * (1 + .7 * max(0, 1 - weak.t * 6)); mark.scale.setScalar(s); swirl.rotation.z = -weak.t * 2.6; corners.scale.setScalar(1.06 + .09 * sin(weak.t * 7)); swirl.material.opacity = corners.material.opacity = min(1, (4 - weak.t) * 3);
      }
      const on = shown && performance.now() < until; if (bar.hidden === !!on) bar.hidden = !on;
      if (on) { const hp = max(0, Math.ceil(shown.hp)); if (hp !== said) { const first = said < 0; said = hp; bar.style.setProperty("--hp", hp / shown.max); bar.lastChild.textContent = hp + " | " + shown.max; if (!first) { bar.classList.remove("hit"); void bar.offsetWidth; bar.classList.add("hit"); bar.firstChild.style.transition = bar.children[1].style.transition = ""; } } } else shown = null;
    },
  };
}
