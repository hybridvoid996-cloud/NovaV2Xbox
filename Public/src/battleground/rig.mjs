// Nova BattleGround: loads the fighter model, cuts it into head / torso / arms / legs
// and animates those parts in code (walk, idle, punches, block, dash, hurt).
import * as THREE from '/vendor/three/three.module.min.js';
import { GLTFLoader } from '/vendor/three/addons/loaders/GLTFLoader.js';
import { JOINTS, blankPose, copyPose, mixPose, sample, strideLen, STYLES } from './anims.mjs?v=17';
import { Limb, reach } from './limbs.mjs?v=2';
import { loadFighterModel } from './load-fighter-model.mjs';

let partsPromise = null;

export function loadParts() {
  if (!partsPromise) partsPromise = loadFighterModel(new GLTFLoader()).then(g => splitModel(g.scene)).catch(error => { partsPromise=null; throw error; });
  return partsPromise;
}

// ---------- cutting the model into parts ----------
function splitModel(scene) {
  scene.updateMatrixWorld(true);
  let src = null;
  scene.traverse(o => { if (o.isMesh && !src) src = o; });
  if (!src) throw new Error('No mesh in model');
  const geo = src.geometry.clone();
  geo.applyMatrix4(src.matrixWorld);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);

  // Make the arms run along X, feet on y=0, centered.
  geo.computeBoundingBox();
  const s0 = geo.boundingBox.getSize(new THREE.Vector3());
  if (s0.z > s0.x) geo.rotateY(Math.PI / 2);
  geo.computeBoundingBox();
  const bb = geo.boundingBox, c = bb.getCenter(new THREE.Vector3());
  geo.translate(-c.x, -bb.min.y, -c.z);

  const pos = geo.attributes.position, nor = geo.attributes.normal, idx = geo.index.array, n = pos.count;

  // Find separate pieces (the head is the piece that sits highest).
  const par = new Int32Array(n).map((_, i) => i);
  const find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
  const join = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
  for (let t = 0; t < idx.length; t += 3) { join(idx[t], idx[t + 1]); join(idx[t], idx[t + 2]); }
  const seen = new Map();
  for (let i = 0; i < n; i++) {
    const k = pos.getX(i).toFixed(3) + ',' + pos.getY(i).toFixed(3) + ',' + pos.getZ(i).toFixed(3);
    if (seen.has(k)) join(i, seen.get(k)); else seen.set(k, i);
  }
  const low = new Map();
  for (let i = 0; i < n; i++) { const r = find(i); low.set(r, Math.min(low.get(r) ?? 1e9, pos.getY(i))); }
  let headRoot = -1, best = -1e9;
  if (low.size > 1) for (const [r, y] of low) if (y > best) { best = y; headRoot = r; }

  let H = 0, bodyTop = 0, half = 0;
  for (let i = 0; i < n; i++) {
    H = Math.max(H, pos.getY(i));
    if (headRoot >= 0 && find(i) === headRoot) continue;
    bodyTop = Math.max(bodyTop, pos.getY(i));
    half = Math.max(half, Math.abs(pos.getX(i)));
  }
  if (headRoot < 0) bodyTop = H * 0.78;
  half /= 2;                      // torso half-width (= arm width)
  const legTop = bodyTop / 2, eps = half * 0.01;

  const buckets = { head: [], torso: [], armL: [], armR: [], legL: [], legR: [] };
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t], b = idx[t + 1], d = idx[t + 2];
    const cx = (pos.getX(a) + pos.getX(b) + pos.getX(d)) / 3;
    const cy = (pos.getY(a) + pos.getY(b) + pos.getY(d)) / 3;
    const nx = nor.getX(a) + nor.getX(b) + nor.getX(d);
    const ny = nor.getY(a) + nor.getY(b) + nor.getY(d);
    const ax = Math.abs(cx);
    let p;
    if (headRoot >= 0 ? find(a) === headRoot : cy > bodyTop) p = 'head';
    else if (ax > half + eps) p = cx > 0 ? 'armL' : 'armR';
    else if (ax > half - eps && cy > legTop - eps) p = nx * cx > 0 ? 'torso' : (cx > 0 ? 'armL' : 'armR'); // seam: outward faces stay on the torso
    else if (cy < legTop - eps || (cy < legTop + eps && ny > 0)) {
      const side = Math.abs(cx) > eps ? cx : -nx;
      p = side > 0 ? 'legL' : 'legR';
    } else p = 'torso';
    buckets[p].push(a, b, d);
  }

  const pivots = {
    torso: new THREE.Vector3(0, legTop, 0),
    head: new THREE.Vector3(0, bodyTop, 0),
    armL: new THREE.Vector3(half * 1.5, bodyTop - half / 2, 0),
    armR: new THREE.Vector3(-half * 1.5, bodyTop - half / 2, 0),
    legL: new THREE.Vector3(half / 2, legTop, 0),
    legR: new THREE.Vector3(-half / 2, legTop, 0),
  };
  const geos = {};
  for (const k in buckets) geos[k] = buildPart(pos, nor, buckets[k], pivots[k]);
  return { geos, pivots, dims: { H, bodyTop, legTop, half } };
}

function buildPart(pos, nor, tris, pv) {
  const m = tris.length, P = new Float32Array(m * 3), N = new Float32Array(m * 3);
  for (let i = 0; i < m; i++) {
    const v = tris[i];
    P[i * 3] = pos.getX(v) - pv.x; P[i * 3 + 1] = pos.getY(v) - pv.y; P[i * 3 + 2] = pos.getZ(v) - pv.z;
    N[i * 3] = nor.getX(v); N[i * 3 + 1] = nor.getY(v); N[i * 3 + 2] = nor.getZ(v);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

// ---------- pose ----------
const LEGS = ['legL', 'legR'], copyJoint = (a, b) => { for (const k in b) a[k] = b[k]; };
const ZERO = blankPose(), Q2 = blankPose(), FT = { x: 0, b: 0 };
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const smooth = v => v * v * (3 - 2 * v);
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = v => Math.atan2(Math.sin(v), Math.cos(v));

export class Fighter {
  constructor(parts, colors, style = STYLES.brawler) {
    this.style = style;
    const mats = {
      skin: new THREE.MeshLambertMaterial({ color: colors.skin }),
      shirt: new THREE.MeshLambertMaterial({ color: colors.shirt }),
      pants: new THREE.MeshLambertMaterial({ color: colors.pants }),
    };
    this.mats = Object.values(mats);
    const matFor = { head: mats.skin, torso: mats.shirt, armL: mats.skin, armR: mats.skin, legL: mats.pants, legR: mats.pants };

    this.root = new THREE.Group();
    this.root.rotation.order = 'YXZ';
    // spin = flips/rolls around the middle of the body; body = bob up and down
    this.spin = new THREE.Group();
    this.spin.position.y = parts.dims.H / 2;
    this.root.add(this.spin);
    this.body = new THREE.Group();
    this.body.position.y = -parts.dims.H / 2;
    this.spin.add(this.body);
    this.parts = parts;
    this.extras = [];
    this.j = {}; this.limb = {};
    const pv = parts.pivots;
    const make = (name, parent, rel) => {
      const g = new THREE.Group();
      g.position.copy(rel);
      const li = name[0] === 'l' ? new Limb(parts.geos[name], 1, true) : name.startsWith('arm') ? new Limb(parts.geos[name], -1, false) : null;
      if (li) this.limb[name] = li;
      const m = new THREE.Mesh(li ? li.geo : parts.geos[name], matFor[name]);
      m.castShadow = true;
      g.add(m);
      parent.add(g);
      this.j[name] = g;
    };
    make('legL', this.body, pv.legL);
    make('legR', this.body, pv.legR);
    make('torso', this.body, pv.torso);
    for (const k of ['armL', 'armR', 'head']) make(k, this.j.torso, pv[k].clone().sub(pv.torso));
    // fists: points at the end of each arm (for effects)
    const armLen = parts.dims.bodyTop - parts.dims.legTop;
    this.hand = {};
    for (const k of ['L', 'R']) {
      const h = new THREE.Object3D();
      h.position.y = -(armLen - parts.dims.half / 2) + 0.25;
      this.j['arm' + k].add(h);
      this.hand[k] = h; h.userData.y = h.position.y;
    }

    // Simple eyes so you can tell which way they face.
    const hb = parts.geos.head.boundingBox, eyeMat = this.eyeMat = new THREE.MeshBasicMaterial({ color: 0x15171c });
    this.eyes = [];
    const eyeGeo = new THREE.BoxGeometry(0.16, 0.26, 0.04);
    const ey = (hb.min.y + hb.max.y) / 2 + 0.08;
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(eyeGeo, eyeMat);
      e.position.set(sx * 0.22, ey, hb.max.z + 0.035);
      this.j.head.add(e);
      this.eyes.push(e);
    }

    this.dims = parts.dims;
    this.cur = blankPose(); this.pose = blankPose(); this.tmpPose = blankPose();
    this.rest = {}; for (const n of JOINTS) this.rest[n] = this.j[n].position.clone();
    this.body.rotation.order = 'YXZ';
    this.spr = this.lean = this.hip = this.turn = this.guard = this.lastYaw = this.airT = this.fall = this.landT = this.landA = this.lastHurt = this.steady = 0; this.hurtSide = 1;
    this.phase = 0;
    this.spd = 0;
    this.time = Math.random() * 10;
    this.flashT = 0;
  }

  flash(t = 0.12) { this.flashT = t; }
  // after an emote that spun round and round: the same way they're facing, without unwinding every turn
  unspin() { const C = this.cur; for (const b of ['bx', 'by', 'bz']) C[b] = wrap(C[b]); }

  // s = { speed, rel, grounded, vy, attack:{kind,u}|null, block, dash, hurt(0..1), stance, lie, override }
  // rel = which way they travel compared to where they face (0 forward, +-PI backwards)
  update(dt, s) {
    this.time += dt;
    const St = this.style, t = this.time, L = this.parts.dims.legTop, near = (r) => 1 - Math.exp(-dt * r);
    const P = this.pose, Q = this.tmpPose;
    // ease the speed so starting/stopping blends, and lean into the change
    const push = s.grounded ? Math.max(-1, Math.min(1, (s.speed - this.spd) / 16)) : 0;
    this.spd += (s.speed - this.spd) * near(13);
    this.lean += (push - this.lean) * near(12);
    const run = smooth(clamp01(this.spd / 5)), sprintTo = clamp01((this.spd - 23) / 9);
    this.spr += (sprintTo - this.spr) * near(8);
    const spr = this.spr;

    // hips turn toward the way they actually travel (strafing, backing up) while the chest stays on target
    let rel = s.speed > 2 ? s.rel || 0 : 0, back = Math.abs(rel) > 1.85;
    if (back) rel = wrap(rel - Math.PI);
    this.hip += (Math.max(-1.1, Math.min(1.1, rel)) * run - this.hip) * near(11);
    if (s.grounded && dt > 0) this.phase += dt * this.spd / (strideLen(this.spd) * L / 2) * (back ? -1 : 1);

    // turning leans them into the corner
    const yaw = this.root.rotation.y, rate = dt > 0 ? wrap(yaw - this.lastYaw) / dt : 0; this.lastYaw = yaw;
    this.turn += (Math.max(-8, Math.min(8, rate)) - this.turn) * near(9);

    // idle -> guard -> walk/run
    copyPose(P, ZERO); St.idle(P, t);
    this.guard += ((s.stance ? 1 : 0) - this.guard) * near(9);
    if (this.guard > 0.01) { copyPose(Q, ZERO); St.guard(Q, t); mixPose(P, Q, this.guard); }
    if (run > 0.01) {
      copyPose(Q, ZERO); St.move(Q, L, this.phase, this.spd, spr, t);
      // hands stay up while moving in a fight, unless sprinting
      const g = this.guard * (1 - spr);
      if (g > 0.01) for (const a of ['armL', 'armR']) for (const k in Q[a]) Q[a][k] += (P[a][k] + (k === 'x' ? Q[a].x * 0.15 : 0) - Q[a][k]) * g;
      mixPose(P, Q, run);
      P.bx += (back ? -0.1 : 0) * run; P.bz -= this.turn * this.spd * 0.0011;
    }
    P.bx += this.lean * 0.16;
    P.by += this.hip; P.torso.y -= this.hip * 0.9;

    // in the air
    if (!s.grounded) {
      const up = smooth(clamp01((s.vy + 18) / 40)), fl = Math.sin(t * 17) * 0.06 * (1 - up);
      copyPose(Q, ZERO);
      Q.legL.x = lerp(-0.15, -0.95, up); Q.legL.py = lerp(0.1, 0.5, up); Q.legL.pz = 0.25 * up; Q.legR.x = lerp(0.3, 0.45, up); Q.legR.py = lerp(0.25, 0, up); Q.legL.z = 0.08; Q.legR.z = -0.08;
      Q.legL.b = lerp(0.5, 1.5, up); Q.legR.b = lerp(0.9, 0.55, up); Q.legL.py *= 0.4; Q.legR.py *= 0.4; Q.armL.b = lerp(0.5, 0.9, up); Q.armR.b = lerp(0.5, 0.7, up);
      Q.armL.x = lerp(-0.5, 0.55, up) + fl; Q.armR.x = lerp(-0.3, -1.9, up) - fl; Q.armL.z = lerp(1.15, 0.4, up) + fl; Q.armR.z = lerp(-1.15, -0.2, up) - fl;
      Q.torso.x = lerp(0.22, -0.08, up); Q.torso.y = 0.2 * up; Q.head.x = lerp(0.2, -0.2, up); Q.bx = 0.1 * run;
      mixPose(P, Q, 0.92); this.airT += dt; this.fall = Math.min(this.fall, s.vy);
    } else if (this.airT > 0) {
      if (this.airT > 0.12) { this.landT = 1; this.landA = clamp01(-this.fall / 45); }
      this.airT = 0; this.fall = 0;
    }
    // landing: sink into the knees and come back up
    if (this.landT > 0) {
      this.landT = Math.max(0, this.landT - dt * 3.6);
      const d = Math.sin(Math.PI * this.landT ** 1.6) * this.landA;
      P.bob -= 0.62 * d; P.torso.x += 0.42 * d; P.legL.x -= 0.5 * d; P.legR.x += 0.45 * d; P.armL.z += 0.5 * d; P.armR.z -= 0.5 * d;
    }

    if (s.block) {
      const b = Math.sin(t * 20) * 0.01;
      P.armL.x = -1.2 + b; P.armR.x = -1.05 - b; P.armL.b = 1.5; P.armR.b = 1.55; P.armL.z = -0.62; P.armR.z = 0.6; P.armL.pz = 0.3; P.armR.pz = 0.16;
      P.torso.x = 0.3; P.torso.y = -this.hip * 0.9; P.head.x = 0.12; P.bob -= 0.18;
    }

    // dash: push off hard, glide low, then plant a foot and flow straight back into the run.
    // Everything leans along the way they travel
    if (s.dash) {
      const u = clamp01(s.dashU || 0), rel0 = s.rel || 0, f = Math.cos(rel0), sd = Math.sin(rel0);
      const push = 1 - smooth(clamp01(u / 0.35)), land = smooth(clamp01((u - 0.62) / 0.38)), air = Math.sin(Math.PI * clamp01(u * 1.05));
      copyPose(Q, ZERO);
      if (f > 0.5) {
        Q.bx = 0.34 + 0.16 * push; Q.bob = -0.42 * push - 0.3 * land + 0.16 * air; Q.by = this.hip;
        Q.torso.x = 0.22 + 0.1 * push; Q.torso.y = lerp(0.34, -0.1, u); Q.head.x = -0.42 - 0.12 * push; Q.head.y = -Q.torso.y;
        // front knee drives through and reaches for the floor, back leg stretches out behind
        const go = smooth(u), whip = smooth(clamp01((u - 0.25) / 0.75));
        Q.legL.x = lerp(-1.6, -1.05, go); Q.legL.b = lerp(1.75, 0.3, go); Q.legR.x = lerp(0.72, 0.05, whip); Q.legR.b = lerp(0.05, 1.45, whip); Q.legR.f = 0.1;
        const jab = clamp01((u - 0.1) / 0.16), hitOut = 1 - (1 - jab) ** 3, over = Math.sin(Math.PI * clamp01((u - 0.2) / 0.22));
        Q.armR.x = lerp(0.75, -2.28, hitOut) - 0.12 * over; Q.armR.b = lerp(1.75, 0.03, hitOut); Q.armR.z = lerp(-0.42, 0.06, hitOut); Q.armR.pz = lerp(-0.2, 0.5, hitOut) + 0.14 * over;
        Q.armL.x = lerp(-0.95, 0.75, hitOut); Q.armL.b = lerp(1.1, 1.65, hitOut); Q.armL.z = 0.22;
        Q.torso.y = lerp(-0.6, 0.62, hitOut); Q.by += lerp(-0.1, 0.22, hitOut); Q.head.y = -Q.torso.y - lerp(-0.1, 0.22, hitOut); Q.torso.x += 0.12 * hitOut;
        this.phase = Math.floor(this.phase) + 0.93;              // the run picks up on that front foot
      } else if (f < -0.5) {
        Q.bx = -0.2 + 0.3 * land; Q.bob = -0.35 * push + 0.35 * air - 0.35 * land; Q.by = this.hip;
        Q.torso.x = 0.3; Q.head.x = -0.08; Q.armL.x = -0.6; Q.armR.x = -0.45; Q.armL.z = 0.3 + 0.35 * air; Q.armR.z = -0.3 - 0.35 * air; Q.armL.b = Q.armR.b = 1;
        Q.legL.x = lerp(-0.85, -0.5, land); Q.legL.b = lerp(0.9, 0.5, land); Q.legR.x = lerp(-0.35, 0.45, land); Q.legR.b = lerp(0.95, 0.35, land);
      } else {
        // sidestep: lean into it, lead leg reaches, the other one pushes and follows through
        const k = sd > 0 ? 1 : -1, lead = k > 0 ? Q.legL : Q.legR, tr = k > 0 ? Q.legR : Q.legL, la = k > 0 ? Q.armL : Q.armR, ta = k > 0 ? Q.armR : Q.armL;
        Q.bz = -k * (0.3 * (1 - land) - 0.06 * land); Q.bob = -0.42 - 0.1 * land + 0.14 * air; Q.by = k * 0.3;
        Q.torso.x = 0.22; Q.torso.z = k * 0.1; Q.torso.y = -k * 0.22; Q.head.z = k * 0.14; Q.head.y = -k * 0.08;
        lead.z = k * lerp(0.28, 0.42, air); lead.x = -0.5; lead.b = lerp(0.95, 0.55, land); tr.z = -k * lerp(0.42, 0.05, land); tr.x = 0.15; tr.b = lerp(0.1, 0.75, 1 - push);
        la.x = -0.5; la.b = 1.2; la.z = k * 0.2; ta.x = 0.1; ta.b = 0.7; ta.z = -k * (0.35 + 0.3 * air);
      }
      mixPose(P, Q, 1 - smooth(clamp01((u - 0.72) / 0.28)) * 0.85);
    }

    const a = s.attack;
    let spin = 0;
    // coming out of a punch, dash or move, ease back into the stride instead of snapping to it
    if (a || s.dash || s.override || s.hurt > 0) this.steady = 0;
    if (a && !s.override) {
      const keys = St.punch[a.kind];
      const step = a.kind < 3 && St.limb[a.kind] !== 'legR' && s.grounded ? run * 0.8 : 0;
      if (step > 0) { copyPose(Q, ZERO); St.move(Q, L, this.phase, this.spd, 0, t); for (const k of LEGS) copyJoint(Q2[k], Q[k]); Q2.bob = Q.bob; }
      sample(P, keys, a.u);
      // punching on the move: the legs keep stepping underneath and the twist goes into the waist
      if (step > 0) {
        for (const k of LEGS) for (const q in P[k]) P[k][q] += (Q2[k][q] - P[k][q]) * step;
        P.bob += (Q2.bob - 0.12 - P.bob) * step; const tw = (P.by - this.hip) * step * 0.7; P.by -= tw; P.torso.y += tw * 0.8; P.sz *= 1 - step;
      }
      if (!s.grounded) P.bob = Math.max(-0.35, P.bob);
      if (keys.spin) spin = smooth(clamp01((a.u - keys.spin[0]) / (keys.spin[1] - keys.spin[0]))) * Math.PI * 2 * keys.spin[2];
    }

    if (s.hurt > 0) {
      if (s.hurt > this.lastHurt + 0.05) this.hurtSide = -this.hurtSide;       // rocked the other way each hit
      const h = Math.sin(Math.min(1, s.hurt) * Math.PI * 0.5), d = this.hurtSide;
      mixPose(P, ZERO, 0.8 * h);
      P.bx -= 0.14 * h; P.bob -= 0.15 * h; P.torso.x -= 0.42 * h; P.torso.y += 0.55 * h * d; P.torso.z += 0.18 * h * d; P.head.x -= 0.4 * h; P.head.y += 0.5 * h * d; P.head.z += 0.25 * h * d;
      P.armL.z += 0.75 * h; P.armR.z -= 0.75 * h; P.armL.x -= 0.55 * h; P.armR.x -= 0.4 * h; P.legL.x -= 0.4 * h; P.legR.x += 0.45 * h; P.armL.b = P.armR.b = 0.7 * h;
    }
    this.lastHurt = s.hurt > 0 ? s.hurt : 0;

    // flat on their back, then gathering themselves to get up
    if (s.lie > 0.02) {
      const br = Math.sin(t * 3.4);
      copyPose(Q, ZERO); Q.armL.z = 1.15 + br * 0.03; Q.armR.z = -0.85; Q.armL.x = 0.1; Q.armR.x = -0.12; Q.legL.z = 0.2; Q.legR.z = -0.26; Q.legR.x = -0.75; Q.legR.b = 1.2; Q.armL.b = 0.5; Q.armR.b = 0.9; Q.head.z = 0.22; Q.torso.x = br * 0.03;
      mixPose(P, Q, smooth(clamp01(s.lie)));
    }

    if (s.override) { copyPose(P, ZERO); P.armL.z = 0.07; P.armR.z = -0.07; s.override(P, this); }

    // feet on the floor: when the body sinks the knees bend, instead of the legs going through the ground
    const still = s.override ? (P.bob < -0.05 && !s.override.run ? 1 : 0) : s.grounded && !s.dash ? (a ? 1 - (a.kind < 3 ? run * 0.8 : 0) : s.hurt > 0 ? 1 : 1 - run) * (1 - clamp01(s.lie * 3)) : 0;
    if (still > 0.01) for (const k of ['legL', 'legR']) {
      const g = P[k]; if (g.py > 0.1 || g.pz > 0.3 || P.bob > 0.05 || Math.abs(g.x) > 1.7) continue;
      FT.x = g.x; reach(FT, -Math.sin(g.x) * L * 0.9, Math.max(L * 0.35, L + P.bob), L);
      g.x += (FT.x - g.x) * still; g.b += (FT.b - g.b) * still; g.f += (1 - g.f) * still;
    }

    // smooth toward the target. Heads and arms trail a little behind the body, so motion flows through
    const r = a ? 42 : s.override ? (s.override.run ? 60 : 28) : s.dash ? 26 : s.hurt > 0 ? 30 : lerp(15, 75, run * this.steady ** 2);
    this.steady += ((s.grounded ? 1 : 0) - this.steady) * near(s.grounded ? 8 : 30);       // strides play crisp; takeoffs and landings stay soft
    const C = this.cur, kb = near(r);
    for (const b of ['bob', 'sx', 'sz', 'bx', 'by', 'bz']) C[b] += (P[b] - C[b]) * kb;
    for (const jn of JOINTS) {
      const c = C[jn], p = P[jn], g = this.j[jn], o = this.rest[jn], k = jn === 'head' ? near(r * 0.7) : jn[0] === 'a' && !a ? near(r * 0.75) : kb;
      if (Math.abs(p.x - c.x) > 4.6) c.x += Math.PI * 2 * Math.sign(p.x - c.x);        // an arm going all the way round keeps going
      for (const q in c) c[q] += (p[q] - c[q]) * k;
      g.rotation.set(c.x, c.y, c.z); g.position.set(o.x + c.px, o.y + c.py, o.z + c.pz);
    }
    this.body.position.set(C.sx, -this.parts.dims.H / 2 + C.bob, C.sz);
    this.body.rotation.set(C.bx, C.by + spin, C.bz);
    for (const k in this.limb) {
      const c = C[k], li = this.limb[k], rw = this.rag ? this.rag.w : 0, b = lerp(Math.max(0, c.b), rw ? this.rag.bend[k] : 0, rw);
      li.set(b, li.sole ? Math.max(-1, Math.min(1, -(c.x + b + C.bx) * c.f)) * (1 - rw) : 0);
      if (!li.sole) { const h = this.hand[k[3]], o = li.at(h.userData.y, 0, b); h.position.y = o[0]; h.position.z = o[1]; h.rotation.x = o[2]; }
    }
    if (this.rag) this.rag.apply();
    for (const x of this.extras) x(dt, this, s);

    if (this.flashT > 0) this.flashT -= dt;
    const f = Math.max(0, this.flashT) * 3;
    for (const m of this.mats) m.emissive.setRGB(f, f, f);
  }
}
