import * as T from "/vendor/three/three.module.min.js";
import { mendPose } from "./mend.mjs?v=150";
import { hurtPose, hurting } from "./hurt.mjs?v=1";
import { tossPose } from "./throws.mjs?v=1";
import { edge } from "./island.mjs?v=145";
const { sin, cos, PI, abs, min, max, hypot, exp } = Math;
const V = T.Vector3,
  Q = T.Quaternion;
const ease = (v, t, s, dt) => v + (t - v) * (1 - exp(-s * dt));
const clamp = (v, l = 0, h = 1) => max(l, min(h, v));
// The skeleton is solved in model space. Foot travel must cover the
// same world distance as the runner after scaling the character.
const actorScale = 1.39 / 1.69;
const turn = (a, b) => Math.atan2(sin(b - a), cos(b - a));
// Pad each end with its periodic neighbor for a continuous tangent when
// the left and right legs exchange roles. The first column is cycle time.
function poseTrack(keys, loop=false) {
  if (loop) keys = [
    [keys.at(-2)[0]-1, ...keys.at(-2).slice(1)], ...keys,
    [keys[1][0]+1, ...keys[1].slice(1)],
  ];
  const size=keys[0].length-1;
  return new T.CubicInterpolant(keys.map(k=>k[0]),keys.flatMap(k=>k.slice(1)),size,new Float32Array(size));
}
// Time from toe-off to heel strike, reach in half-strides, ankle height
// above rest, sole pitch and lateral heel sweep in model space.
const jogFoot=poseTrack([
  [0,   -1,    .076, .47,   0],
  [.10, -1.43, .205, .96,  .023],
  [.24, -1.46, .431, 1.34, .033],
  [.36, -1.04, .472, 1.21, .038],
  [.52, -.24,  .351, .71,  .039],
  [.67,  .51,  .237, .29,  .005],
  [.82,  1.09, .131,-.085,-.01],
  [.92,  1.22, .061,-.16, -.006],
  [1,    1,    .016,-.11,  0],
]);
const walkFoot=poseTrack([
  [0,   -1,    .076, .47,   0],
  [.13, -1.12, .137, .74,  .021],
  [.32, -.77,  .171, .52,  .045],
  [.53,  .08,  .139, .13,  .032],
  [.76,  .94,  .087,-.23,  .006],
  [.91,  1.11, .048,-.26,  0],
  [1,    1,    .016,-.11,  0],
]);
// These swings are measured along the travel direction. Backpedaling
// releases the heel first and reaches behind the body with a pointed toe.
const backFoot=poseTrack([
  [0,   -1,    .023,-.14,  0],
  [.14, -1.22, .108,-.18, .025],
  [.33, -.64,  .205, .17, .033],
  [.54,  .38,  .237, .59, .017],
  [.73,  1.16, .189, .62, .004],
  [.91,  1.19, .098, .47,  0],
  [1,    1,    .052, .31,  0],
]);
// On a strafe the leading foot passes behind the planted leg. The
// trailing foot lifts in front of it and reaches across the midline.
const sideFoot=poseTrack([
  [0,   -1,    .043, .21,  0],
  [.15, -1.31, .131, .36, .025],
  [.30, -1.14, .231, .48, .068],
  [.49, -.32,  .265, .31, .082],
  [.68,  .68,  .186, .12, .046],
  [.87,  1.31, .085, .02, .009],
  [1,    1,    .022, .06,  0],
]);
const lowFoot=poseTrack([
  [0,   -1,    .049, .31,  0],
  [.12, -1.14, .091, .37, .012],
  [.31, -.84,  .142, .32, .041],
  [.52,  .08,  .149, .13, .047],
  [.74,  .97,  .084,-.04, .021],
  [.90,  1.12, .044,-.10, 0],
  [1,    1,    .012,-.06, 0],
]);
const footTracks=[walkFoot,jogFoot,backFoot,sideFoot,lowFoot];
const swingSamples=footTracks.map(track=>track.resultBuffer);
const liftOff=footTracks.map(track=>track.evaluate(0).slice());
const touchDown=footTracks.map(track=>track.evaluate(1).slice());
// Carry follows the opposite leg. Hold the low pose through contact,
 // then bring the leading hand up as the other foot passes.
const carryCycle=poseTrack([
  // phase, lateral shift, height, depth, handle pitch, chest turn
  [0,    -.055, -.03, -.024, .22, -.13],
  [.12,  -.082, -.06, -.038, .15, -.22],
  [.26,  -.058, -.04, -.01,  .25, -.16],
  [.39,  -.019,  .01,  .018, .47, -.04],
  [.53,   .038,  .077, .025, .83,  .19],
  [.63,   .042,  .068, .018, .78,  .21],
  [.77,   .014,  .006, .005, .52,  .08],
  [.9,   -.021, -.009,-.007, .32, -.02],
  [1,    -.055, -.03, -.024, .22, -.13],
],true);
// One complete stride. Compression, weight shift, shoulder drive, bank.
// The chest follows the footfall slightly later than the hips.
const bodyCycle=poseTrack([
  [0,    .54,  .36,  .91, -.26],
  [.09, 1,     .96,  .48,  .59],
  [.19,  .54,  .71, -.19, 1],
  [.30,  .07,  .08, -.81,  .41],
  [.38,  0,   -.15,-1,    -.08],
  [.50,  .54, -.36, -.91,  .26],
  [.59, 1,    -.96, -.48, -.59],
  [.69,  .54, -.71,  .19,-1],
  [.80,  .07, -.08,  .81, -.41],
  [.88,  0,    .15, 1,     .08],
  [1,    .54,  .36,  .91, -.26],
],true);
export class Runner {
  constructor() {
    this.limit = edge;
    this.reset();
  }
  reset() {
    this.pos = new V(0, 0, -6);
    this.previous = this.pos.clone();
    this.platform = null;
    this.takeoff = { y: 0, platform: null };
    this.coyote = 0;
    this.catchSurface = null;
    this.catchHeight = -Infinity;
    this.impact = 0;
    // Seconds of extra running speed left.
    this.zest = 0;
    // Thrown by movement gear: speed carries through the air and landing is soft.
    this.flung = false;
    this.ground = 0;
    this.launchLean = 0;
    this.gaitYaw = 0;
    this.strafe = this.backpedal = 0;
    this.leadFoot = 1;
    this.trailYaw = null;
    this.stepX = 0;
    this.stepZ = 0;
    this.gaitSpeed = 0;
    this.lastAnkles = [null, null];
    this.footPlants = [null, null];
    this.frequency = 0.9;
    this.vel = new V();
    this.yaw =
      this.phase =
      this.air =
      this.vy =
      this.jumpTime =
      this.crouchTime =
      this.duck =
      this.slide =
      this.land =
      this.lean =
      this.run =
      this.forward =
      this.side =
      this.stride =
      this.lift =
      this.t =
        0;
    this.grounded = true;
    this.label = "Idle";
    this.lastSlide = false;
    this.speed = 0;
  }
  // Fit under a half-edited floor at the midpoint of a ramp (1.42 units).
  get bodyHeight() { return 1.39 - this.duck * .25; }
  step(dt, input, builds) {
    this.previous.copy(this.pos);
    this.t += dt;
    const { x, z, yaw, slow, fast, low } = input,
      n = hypot(x, z),
      active = n > 0.05;
    const slideStart =
      input.allowSlide && low && !this.lastSlide && this.grounded && this.speed > 3.9;
    this.lastSlide = low;
    if (slideStart) {
      this.slide = 1.05;
      this.vel.multiplyScalar(1.14);
    }
    if (!input.allowSlide || !low || input.jump) this.slide = 0;
    this.slide = max(0, this.slide - dt);
    const sprint = fast && z > 0.2 && !low && !slow && !builds?.active && !builds?.editing;
    // Four world units per floor. Stay at a controllable pace during edits.
    const top = low ? 2.4 : slow ? 2.2 : (sprint ? 5.95 : z < 0 ? 3.6 : 4.3) * (this.zest > 0 ? 1.22 : 1);
    this.zest = max(0, this.zest - dt);
    const right = x / max(n, 1),
      fwd = z / max(n, 1);
    const ax = cos(yaw) * right + sin(yaw) * fwd,
      az = cos(yaw) * fwd - sin(yaw) * right;
    if (this.slide) {
      this.vel.multiplyScalar(exp(-dt * 1.12));
      this.vel.x += ax * dt * 2.6;
      this.vel.z += az * dt * 2.6;
    } else {
      const dvx = ax * top - this.vel.x,
        dvz = az * top - this.vel.z;
      // Brake faster on reversals without accelerating diagonal inputs.
      const reverse = this.vel.x * ax + this.vel.z * az < 0;
      const acceleration = this.grounded
        ? (!active ? 92 : reverse ? 118 : 62)
        : this.flung ? (active ? 7 : .6) : (!active ? 3 : reverse ? 52 : 26);
      const change = min(
        1,
        (dt * acceleration) /
          max(0.001, hypot(dvx, dvz)),
      );
      this.vel.x += dvx * change;
      this.vel.z += dvz * change;
    }
    this.pos.addScaledVector(this.vel, dt);
    // Keep both feet on the baseplate.
    for (const axis of ["x", "z"])
      if (abs(this.pos[axis]) > this.limit - 0.4) {
        this.pos[axis] = Math.sign(this.pos[axis]) * (this.limit - 0.4);
        this.vel[axis] = 0;
      }
    // Keep the launch plane across the lip of a ramp. The surface below
    // the player can change several times during a single jump.
    if (this.grounded) {
      this.coyote = 0.105;
      this.takeoff.y = this.ground;
      this.takeoff.platform = this.platform;
    } else this.coyote = max(0, this.coyote - dt);
    const ceiling = builds?.resolve(this, this.previous) ?? Infinity;
    if (this.grounded) {
      if (this.pos.y - this.ground > 0.14) this.grounded = false;
      else this.pos.y = this.ground;
    }
    const speed = this.vel.length();
    this.launchLean = ease(
      this.launchLean,
      clamp((speed - this.speed) / dt / 42, -1, 1) * (z >= 0 ? 1 : -1),
      11,
      dt,
    );
    this.speed = speed;
    if (input.jump) this.jumpTime = 0.155;
    if (this.jumpTime > 0 && (this.grounded || this.coyote > 0)) {
      if (this.grounded) {
        this.takeoff.y = this.ground;
        this.takeoff.platform = this.platform;
      }
      this.coyote = 0;
      // Follow the last push-off through the jump, even when swapping tools.
      this.leadFoot = this.phase < 0.5 ? -1 : 1;
      // A full sprint carries a little extra height into the jump.
      this.vy = this.speed > 5.2 ? 7.7 : 7.25;
      this.grounded = false;
      this.jumpTime = 0;
      this.land = 0;
    }
    this.jumpTime = max(0, this.jumpTime - dt);
    if (!this.grounded) {
      this.vy -= 20 * dt;
      this.pos.y += this.vy * dt;
      // Meet the top of a freshly built step over several physics ticks
      // instead of teleporting up or slipping through the slope.
      if (this.catchSurface) {
        if (
          this.catchHeight + this.bodyHeight > ceiling ||
          this.pos.y > this.catchHeight + 0.12
        ) {
          this.catchSurface = null;
        } else {
          this.pos.y = max(
            this.pos.y,
            min(this.catchHeight, this.previous.y + 12 * dt),
          );
          if (this.pos.y >= this.catchHeight) {
            this.ground = this.catchHeight;
            this.platform = this.catchSurface;
            this.catchSurface = null;
            // A floor placed under a rising jump shouldn't consume the
            // rest of the jump before the player can select their ramp.
            if (this.platform.type === 2) this.vy = 0;
          }
        }
      }
      if (this.vy > 0 && this.pos.y + this.bodyHeight >= ceiling) {
        this.vy = 0;
        this.pos.y = max(this.previous.y, ceiling - this.bodyHeight);
      }
      if (
        this.pos.y < this.ground ||
        (this.pos.y === this.ground && this.vy <= 0)
      ) {
        this.land = 0.25;
        // How hard the feet hit, for the modes with fall damage.
        if (!this.flung) this.impact = max(this.impact, -this.vy);
        this.flung = false;
        this.vy = 0;
        this.pos.y = this.ground;
        this.grounded = true;
      }
    }
    this.land = max(0, this.land - dt);
    // The chest stays on aim. The pelvis and knees turn toward actual
    // travel, including during the braking step of a direction change.
    // Let the feet finish transferring weight when a key is released or
    // reversed. Collision and input still use the actual velocity.
    const response = speed > this.gaitSpeed ? 32 : 26;
    this.stepX = ease(this.stepX, this.vel.x, response, dt);
    this.stepZ = ease(this.stepZ, this.vel.z, response, dt);
    this.gaitSpeed = hypot(this.stepX, this.stepZ);
    const across = this.stepX * cos(yaw) - this.stepZ * sin(yaw);
    const along = this.stepZ * cos(yaw) + this.stepX * sin(yaw);
    const norm=max(.35,this.gaitSpeed);
    // Squared projections give diagonal travel a continuous blend. Use the
    // view axes, so turning the hips does not feed back into the weights.
    this.strafe=ease(this.strafe,(across/norm)**2,23,dt);
    this.backpedal=ease(this.backpedal,(min(0,along)/norm)**2,23,dt);
    const gait=Math.atan2(across,max(.8,abs(along))) * clamp(1+along,-1,1);
    const diff = turn(this.yaw, yaw + (builds?.active ? .035 : .07) * gait);
    this.yaw += diff * (1 - exp(-dt * ((builds?.active ? 55 : 34) + 15 * abs(diff))));
    this.gaitYaw = ease(this.gaitYaw, clamp(gait * .98, -1.08, 1.08), 15, dt);
    this.side = this.vel.x * cos(this.yaw) - this.vel.z * sin(this.yaw);
    this.forward = this.vel.z * cos(this.yaw) + this.vel.x * sin(this.yaw);
    // Bank into a running turn even when momentum still points down the
    // previous heading. Use intended strafe rather than that residual drift.
    this.trailYaw ??= yaw;
    this.trailYaw += turn(this.trailYaw, yaw) * (1 - exp(-21 * dt));
    const bank = turn(this.trailYaw, yaw) * clamp(this.gaitSpeed / 3.6);
    this.lean = ease(
      this.lean,
      clamp(-1.8 * bank - .21 * right, -.31, .31),
      abs(bank) > 0.05 ? 20 : 10,
      dt,
    );
    // A short weight transfer, reversible at any point during a tap.
    this.crouchTime = clamp(this.crouchTime + (low && this.grounded ? dt/.135 : -dt/.155));
    this.duck = T.MathUtils.smoothstep(this.crouchTime,0,1);
    this.lift = ease(this.lift, this.slide ? 1 : 0, 19, dt);
    this.air = ease(this.air, this.grounded ? 0 : 1, 20, dt);
    this.stride = ease(this.stride, clamp(this.gaitSpeed / 1.65), 20, dt);
    this.run = ease(this.run, clamp((this.gaitSpeed - 2.2) / 3.75)*(1-this.duck), 13, dt);
    // Walk through the planted leg, bound into a jog, and quicken the
    // shorter crouch steps without restarting the current foot cycle.
    const pace = T.MathUtils.smoothstep(this.gaitSpeed,2.2,4.3);
    const upright = 1.15 + .42*pace - pace*(.135*this.backpedal-.05*this.strafe)
      + .2 * max(0,this.gaitSpeed-4.3);
    this.frequency = T.MathUtils.lerp(upright,1.08-.105*this.strafe+.03*this.backpedal,this.duck);
    this.phase =
      (this.phase +
        dt *
          this.frequency *
          clamp((this.speed + this.gaitSpeed) / 2.1) *
          (1 - this.air) *
          (1 - this.lift)) %
      1;
    this.label = this.slide
      ? "Sliding"
      : !this.grounded
        ? this.vy > 0
          ? "Jumping"
          : "Falling"
        : this.land > 0.13
          ? "Landing"
          : low
            ? "Crouching"
            : this.speed < 0.1
              ? "Idle"
              : slow
                ? "Walking"
                : sprint
                  ? "Sprinting"
                  : abs(this.side) > 2
                    ? "Strafing"
                    : this.forward < 0
                      ? "Backpedaling"
                      : "Running";
  }
}

let sharedTools;
function buildingTools() {
  if (sharedTools) return sharedTools;
  const sheet = document.createElement("canvas");
  sheet.width = 384;
  sheet.height = 256;
  const pen = sheet.getContext("2d");
  pen.fillStyle = "#066cd2";
  pen.fillRect(0, 0, 384, 256);
  pen.strokeStyle = "#80dcff";
  pen.lineWidth = 1;
  for (let i = 0; i < 384; i += 16) {
    pen.strokeRect(i, 0, 16, 256);
    pen.strokeRect(0, i, 384, 16);
  }
  pen.strokeStyle = "white";
  pen.lineWidth = 4;
  pen.strokeRect(8, 8, 368, 240);
  pen.strokeRect(42, 43, 196, 154);
  pen.strokeRect(252, 43, 89, 87);
  pen.strokeRect(105, 107, 69, 90);
  pen.fillStyle = "white";
  pen.font = "bold 24px Arial";
  pen.fillText("NOVA", 256, 195);
  const texture = new T.CanvasTexture(sheet);
  texture.repeat.x = -1;
  texture.offset.x = 1;
  texture.colorSpace = T.SRGBColorSpace;
  const blueprint = new T.Mesh(
    new T.BoxGeometry(0.51, 0.005, 0.35),
    new T.MeshBasicMaterial({ map: texture }),
  );
  const pencil = new T.Mesh(
    new T.CylinderGeometry(0.009, 0.012, 0.24, 8),
    new T.MeshStandardMaterial({ color: 0xffbc26 }),
  );
  return sharedTools = { blueprint, pencil };
}

// Solve in the character's rest coordinate system. Bone axes differ across
// limbs, so aim each segment from its original world direction.
export function rig(model, wand) {
  const actor = new T.Group();
  // Turn first, then tip over, so falling leans the way you face.
  actor.rotation.order = "YXZ";
  actor.add(model, wand);
  const { blueprint: plan, pencil: pen } = buildingTools();
  const blueprint = plan.clone(), pencil = pen.clone();
  actor.add(blueprint, pencil);
  const bones = {};
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (o.isMesh) {
      o.frustumCulled = false;
      o.castShadow = true;
    }
    if (!o.isBone) return;
    const key = o.name.replace(/_0\d+$/, "");
    bones[key] = {
      o,
      q: o.getWorldQuaternion(new Q()),
      p: o.getWorldPosition(new V()),
      local: o.position.clone(),
    };
  });
  // Three-fingered rigs use the ring joint for the outside of the palm.
  for(const side of ["l","r"])bones["pinky_01_"+side] ??= bones["ring_01_"+side];
  const get = (k) => bones[k].o;
  // Read the actual bind pose so different outfits share the same foot
  // targets without assuming identical thigh, shin or palm proportions.
  const legs = {};
  for (const side of ["l", "r"]) {
    const knee = bones["calf_" + side].p, ankle = bones["foot_" + side].p;
    legs[side] = {
      thigh: knee.distanceTo(bones["thigh_" + side].p),
      shin: knee.distanceTo(ankle),
      height: ankle.y + .001,
    };
  }
  const tail = ["tail1","tail2","tail3","tail4"].filter(k=>bones[k]);
  const fingers = [];

  for (const side of ["r", "l"]) {
    const thumb = get("thumb_01_" + side);
    const thumbAxis = new V(0.45, 0, side === "l" ? 1 : -1)
      .normalize()
      .applyQuaternion(thumb.getWorldQuaternion(new Q()).invert());
    fingers.push({
      side,
      bone: thumb,
      rest: thumb.quaternion.clone(),
      closed: thumb.quaternion
        .clone()
        .multiply(new Q().setFromAxisAngle(thumbAxis, 0.46)),
    });
    for (const name of ["index", "middle", "ring", "pinky"]) {
      for (const [i, angle] of [1.05, 1.08, 0.62].entries()) {
        const bone = bones[name + "_0" + (i + 1) + "_" + side]?.o;
        if (!bone || bone === bones["ring_01_"+side]?.o && name==="pinky") continue;
        const localAxis = new V(0, 0, side === "l" ? -1 : 1).applyQuaternion(
          bone.getWorldQuaternion(new Q()).invert(),
        );
        fingers.push({
          side,
          bone,
          rest: bone.quaternion.clone(),
          closed: bone.quaternion
            .clone()
            .multiply(new Q().setFromAxisAngle(localAxis, angle)),
        });
      }
    }
  }
  const point = (k) => get(k).getWorldPosition(new V());
  function orient(key, q) {
    const o = get(key);
    o.quaternion
      .copy(o.parent.getWorldQuaternion(new Q()).invert())
      .multiply(q);
  }
  function rotate(key, x, y, z) {
    orient(
      key,
      new Q().setFromEuler(new T.Euler(x, y, z, "YXZ")).multiply(bones[key].q),
    );
  }
  function direct(key, end, vector) {
    const base = bones[end].p.clone().sub(bones[key].p).normalize();
    orient(
      key,
      new Q()
        .setFromUnitVectors(base, vector.normalize())
        .multiply(bones[key].q),
    );
  }
  const pelvis = get("pelvis");
  const up = new V(0, 1, 0);
  let showWand = true,
    equip = 1;
  wand.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  // The shaft is offset from the GLB origin. Align the actual handle with
  // the center of the closed palm, independently of the model's pivot.

  const shaftCenter = new V(0.013, -0.359, 0.07);
  const halfSpacing = 0.151;
  // Right palm offsets and shaft directions sampled along the shoulder draw.
  // The head sweeps behind the shoulder, arcs forward, then meets the left hand.
  const drawFrames = [
    [0, -0.21, 0.02, 0.16, 0.55, 0.57, -0.61],
    [0.045, -0.13, 0.235, -0.04, 0.76, 0.2, -0.62],
    [0.095, 0.04, 0.275, -0.19, 0.62, -0.64, -0.45],
    [0.132, 0.06, 0.32, -0.16, 0.4, -0.77, -0.51],
    [0.165, -0.077, 0.36, 0.027, -0.19, -0.31, -0.92],
    [0.205, -0.137, 0.215, 0.24, -0.58, 0.59, -0.55],
    [0.245, -0.094, 0.033, 0.34, -0.49, 0.84, 0.19],
    [0.29, -0.066, -0.084, 0.34, -0.8, 0.55, 0.24],
    [0.325, -0.046, -0.135, 0.328, -0.88, 0.43, 0.19],
  ];
  const drawDuration = drawFrames.at(-1)[0];
  const drawTrack = new T.CubicInterpolant(
    drawFrames.map((k) => k[0]),
    drawFrames.flatMap((k) => k.slice(1)),
    6,
    new Float32Array(6),
  );
  const wandRoll = new Q().setFromAxisAngle(up, 1.48);
  function gripFrame(axis, reach) {
    const across = new V().crossVectors(axis, reach).normalize();
    const along = new V().crossVectors(across, axis);
    return new Q().setFromRotationMatrix(
      new T.Matrix4().makeBasis(across, axis, along),
    );
  }

  const arms = [-1, 1].map((sign) => {
    const side = sign < 0 ? "r" : "l";
    const arm = "upperarm_" + side,
      elbow = "lowerarm_" + side,
      hand = "hand_" + side;
    const offset = bones["index_01_" + side].p.clone()
      .lerp(bones["pinky_01_" + side].p, .5)
      .add(new V(-sign*.026, -.001, .002)).sub(bones[hand].p);
    const palmAxis = bones["index_01_" + side].p
      .clone()
      .sub(bones["pinky_01_" + side].p)
      .normalize();
    return {
      arm,
      elbow,
      hand,
      side,
      sign,
      offset,
      upper: bones[arm].p.distanceTo(bones[elbow].p),
      lower: bones[elbow].p.distanceTo(bones[hand].p),
      restGrip: gripFrame(palmAxis, offset).invert(),
    };
  });

  // Solve both arms from a shared shaft. The wrist sits behind the grip,
  // so refine its target with the actual elbow direction before posing it.
  function carryArm(
    a,
    center,
    axis,
    blend,
    gripDistance = -a.sign * halfSpacing,
  ) {
    const { arm, elbow, hand, sign, offset, upper, lower, restGrip } = a;
    const shoulder = point(arm);
    const target = center.clone().addScaledVector(axis, gripDistance);
    const pole = new V(sign * 0.68, -0.9, -0.38);
    const reach = new V(-sign * 0.35, 0, 1);
    let pose, wrist, joint;
    for (let pass = 0; pass < 3; pass++) {
      pose = gripFrame(axis, reach).multiply(restGrip);
      wrist = target.clone().sub(offset.clone().applyQuaternion(pose));
      const line = wrist.clone().sub(shoulder);
      const length = clamp(
        line.length(),
        abs(upper - lower) + 0.001,
        upper + lower - 0.001,
      );
      line.normalize();
      const along =
        (upper * upper - lower * lower + length * length) / (2 * length);
      const bend = pole
        .clone()
        .addScaledVector(line, -pole.dot(line))
        .normalize();
      joint = shoulder
        .clone()
        .addScaledVector(line, along)
        .addScaledVector(
          bend,
          Math.sqrt(max(0, upper * upper - along * along)),
        );
      reach.subVectors(wrist, joint);
    }
    const free =
      blend < 1
        ? [arm, elbow, hand].map((k) => get(k).quaternion.clone())
        : null;
    direct(arm, elbow, joint.sub(shoulder));
    direct(elbow, hand, reach);
    orient(hand, pose.multiply(bones[hand].q));
    if (free)
      [arm, elbow, hand].forEach((k, i) =>
        get(k).quaternion.slerp(free[i], 1 - blend),
      );
  }
  // Time, grip center relative to shoulders, shaft direction, torso yaw, lean.
  // Uneven timing gives the star a short acceleration and a longer recovery.
  const rest = [-0.052, -0.213, 0.338, -0.92, 0.37, 0.19, 0.1, 0];
  // Alternate shoulder leads. The outgoing grip stays low until the next
  // lift, so chained strokes pass around the hip instead of through idle.
  // In camera space +x points left. The head travels around the outside
  // of the leading shoulder while the grip stays in front of that shoulder.
  const swingKeys = [
    [0,...rest],
    [.075,-.24,.035,.20,.51,.49,-.71,-.68,-.06],
    [.144,-.22,.156,.17,.54,.72,-.43,-.86,-.13],
    [.202,-.18,.245,.22,.08,.99,.04,-.72,-.11],
    [.245,-.14,.187,.30,-.35,.78,.51,-.42,-.01],
    [.296,-.049,-.032,.39,-.11,.06,.99,.17,.19],
    [.343,.128,-.24,.305,.40,-.68,.61,.72,.32],
    [.396,.237,-.305,.20,.66,-.73,-.11,.91,.29],
    [.462,.29,-.195,.10,.18,-.41,-.90,1.03,.17],
    [.522,.268,-.035,.085,-.51,.06,-.86,.94,.052],
    [.575,.231,.079,.13,-.64,.45,-.62,.77,-.028],
    [.677,.028,-.09,.34,-.87,.41,.28,.27,.04],
    [.79,...rest],
  ];
  const returnKeys = [
    [0,...rest],
    [.077,.207,.139,.153,-.45,.72,-.53,.86,-.09],
    [.15,.188,.207,.183,-.28,.88,-.30,.81,-.122],
    [.207,.144,.262,.233,.23,.95,.14,.64,-.092],
    [.254,.086,.124,.34,.43,.61,.68,.38,.043],
    [.295,.004,-.055,.39,.19,.045,.98,-.19,.192],
    [.353,-.171,-.254,.295,-.52,-.68,.52,-.72,.315],
    [.407,-.257,-.292,.17,-.63,-.75,-.18,-.94,.28],
    [.471,-.301,-.176,.09,-.12,-.55,-.83,-1.02,.168],
    [.532,-.292,-.083,.076,.53,-.29,-.80,-.89,.091],
    [.575,-.254,.014,.11,.77,.18,-.61,-.78,.022],
    [.63,-.214,.067,.23,.50,.8,.31,-.67,-.045],
    [.701,-.102,-.104,.31,-.65,.62,.44,-.28,.012],
    [.79,...rest],
  ];
  const opener = [
    [0,...rest],
    [.076,-.201,.024,.24,-.75,.64,.16,-.56,-.06],
    [.14,-.205,.177,.189,-.36,.93,-.11,-.79,-.11],
    ...swingKeys.slice(3)
  ];
  const tracks = [swingKeys, returnKeys, opener].map(
    (keys) =>
      new T.CubicInterpolant(
        keys.map((row) => row[0]),
        keys.flatMap((row) => row.slice(1)),
        8,
      ),
  );
  // Axes carried in the right hand only. It chops down across the body, then
  // swings back the other way. The left arm stays free for balance.
  // Time, hand, shaft direction, cutting side, torso yaw, lean.
  const restOne = [-.29, -.46, .14, -.5, .46, .75, -.3, -.85, .35, .1, 0];
  const chop = [
    [0, ...restOne],
    [.05, -.36, -.14, .16, -.25, .95, .15, -.1, -.15, 1, -.5, -.05],
    [.11, -.35, .2, .06, .45, .62, -.64, .1, .75, .65, -.82, -.12],
    [.165, -.32, .28, .1, .35, .85, -.4, .1, .45, .9, -.78, -.12],
    [.21, -.3, .24, .24, .02, .98, .2, .05, -.2, 1, -.42, -.03],
    [.25, -.2, .06, .38, .14, .42, .9, .1, -.9, .42, .02, .14],
    [.3, -.06, -.18, .37, .58, -.32, .75, .1, -.95, -.3, .5, .26],
    [.355, .05, -.3, .31, .9, -.3, .3, .05, -.95, 0, .78, .24],
    [.43, .08, -.29, .3, .88, .36, .3, .35, -.9, .2, .7, .12],
    [.5, .05, -.25, .34, .56, .76, .34, .4, -.5, .75, .52, .02],
    [.57, -.02, -.28, .35, .2, .9, .4, .15, -.4, .9, .36, 0],
    [.64, -.12, -.34, .31, -.12, .8, .58, -.05, -.6, .8, .22, 0],
    [.71, -.21, -.41, .23, -.34, .62, .7, -.2, -.75, .58, .14, 0],
    [.79, ...restOne],
  ];
  const across = [
    [0, -.02, -.28, .35, .2, .9, .4, .15, -.4, .9, .36, 0],
    [.077, .07, -.17, .28, .82, .55, .05, .25, -.4, .88, .76, -.04],
    [.14, .11, -.12, .24, .95, .12, -.28, .25, .1, .96, .95, -.04],
    [.2, .07, -.1, .33, .85, .04, .5, -.5, .05, .86, .62, .02],
    [.25, -.05, -.07, .42, .3, .06, .95, -.95, .05, .3, .06, .12],
    [.3, -.19, -.02, .41, -.56, .14, .82, -.82, .05, -.56, -.45, .15],
    [.36, -.32, -.01, .29, -.95, .24, .2, -.22, .05, -.95, -.68, .1],
    [.43, -.37, -.1, .2, -.76, .64, -.02, -.6, -.65, -.4, -.6, .02],
    [.5, -.36, -.24, .18, -.5, .86, .12, -.8, -.45, .35, -.36, 0],
    [.57, -.33, -.34, .17, -.46, .76, .42, -.6, -.6, .5, -.16, 0],
    [.66, -.3, -.42, .15, -.48, .58, .64, -.4, -.75, .42, 0, 0],
    [.79, ...restOne],
  ];
  const oneHand = [chop, across, chop].map((keys) => new T.CubicInterpolant(keys.map((row) => row[0]), keys.flatMap((row) => row.slice(1)), 11));
  // The tool is looked up again whenever another one is put in the hand.
  let carried, single = false;
  const tracksNow = () => (single ? oneHand : tracks);
  const duration = swingKeys.at(-1)[0];
  let direction = 0,
    nextDirection = 0,
    previousPose = null;
  let swingTime = duration,
    pause = 0;
  function cancel() {
    swingTime = duration;
    pause = 0;
    nextDirection = 0;
    previousPose = null;
  }
  const recovery = (time) => 1 - T.MathUtils.smoothstep(time, 0.58, duration);
  let raisePlan = 0,
    handFrom = [];
  let building = false,
    draw = 1,
    mark = 0,
    gestureTime = 1,
    confirm = false;
  // Falling and gliding. The body is posed upright here and tipped over by
  // air.mjs, so +z is the ground and +y the way you travel while falling.
  function soar({ sky, t }) {
    const { open = 0, steep = 0, swing = 0, bank = 0, push = 0, tuck = 0, hold } = sky, mix = T.MathUtils.lerp;
    const still = 1 - open, ride = !!hold?.ride, hang = ride ? 0 : open, lean = bank;
    // Wind shakes loose limbs quickly. Slow paddling keeps the balance.
    const wind = (i) => (sin(t * 17 + i * 2.1) * .03 + sin(t * 10.3 + i * 3.7) * .04) * (1 + steep * .5) * still;
    const blend3 = (spread, dart, under, ball) => new V(...[0, 1, 2].map((i) => mix(mix(mix(spread[i], dart[i], steep), ball[i], tuck * still), under[i], open)));
    wand.visible = blueprint.visible = pencil.visible = false;
    const curl = tuck * still, breathe = .03 * sin(t * 1.9), paddle = sin(t * 2.3);
    rotate("pelvis", mix(.14 - .12 * steep, 0, open) - swing * .5 * hang, .1 * sin(t * 1.1) * hang + .06 * paddle * still * (1 - steep), lean * .3);
    rotate("spine_01", mix(-.14 + .12 * steep, ride ? .12 : swing * .16, open) + curl * .5, lean * .15, lean * .28);
    rotate("spine_03", mix(-.26 + .22 * steep, ride ? .2 : .05 + swing * .2, open) + breathe + curl * .5, -lean * .3 - .05 * paddle * still, lean * .35);
    rotate("spine_05", mix(-.3 + .24 * steep, ride ? .24 : -.06, open) + curl * .3, -lean * .3, lean * .3);
    rotate("neck_01", mix(-.4 + .12 * steep, .04 + .1 * push, open) + curl * .8, -lean * .5, lean * .15);
    rotate("head", mix(-.62 + .2 * steep, ride ? 0 : .14 + .12 * push, open) + .05 * sin(t * 2.2) + curl * .9, -lean * .85 + .14 * sin(t * .8) * hang, lean * .1);
    for (const a of arms) {
      const s = a.sign, w = wind(s * 1.7), reach = lean * s, stroke = .13 * sin(t * 2.3 + s * 1.2) * (1 - steep);
      const upper = blend3([s * .95, .2 + w - reach * .7 + stroke, -.24 + w + reach * .45], [s * (.72 + reach * .5), -.66 + w * .6, -.3 + w * .5], [s * .4, .9, .2], [s * .45, -.55, .8]);
      const lower = blend3([s * .42, .84 + w * 1.5 - reach * .5 + stroke, -.2 - w * 1.4], [s * (.42 + reach * .4), -.9, -.1 - w], [s * .1, 1, .15], [-s * .3, -.55, .6]);
      direct(a.arm, a.elbow, upper);
      direct(a.elbow, a.hand, lower.clone());
      direct(a.hand, bones["hand_attach_" + a.side] ? "hand_attach_" + a.side : "middle_01_" + a.side, lower.add(new V(s * .16 * still, 0, (-.2 + w * 2) * still)));
      if (hold && open > .02) {
        const grip = hold.grip.clone(), bar = hold.bar.clone();
        if (s < 0) { grip.x *= -1; bar.x *= -1; }
        if (ride) grip.y += .025 * sin(t * 7); else grip.y += .03 * sin(t * 1.7);
        // One hand grabs first, the other follows.
        carryArm(a, grip, ride ? new V(-s * .25, .95, .2).normalize() : new V(-s * Math.abs(bar.x), bar.y, bar.z * s * -Math.sign(bar.x || 1)).normalize(), T.MathUtils.smoothstep(open, s > 0 ? .02 : .25, s > 0 ? .55 : .85), 0);
      }
    }
    for (const s of [-1, 1]) {
      const side = s > 0 ? "l" : "r", w = wind(s * 2.3 + 5), kick = sin(t * 1.75 + s * 1.45), swim = .16 * sin(t * 2.3 + s * 1.6) * (1 - steep);
      // Hanging legs trail behind, swing with your weight and slowly cycle.
      const trail = swing * 1.15 - .05 + .17 * kick, knee = trail - .55 - .28 * kick - .25 * push, out = s * .13 - lean * .75;
      direct("thigh_" + side, "calf_" + side, blend3([s * .42, -.9, .12 + w + swim - lean * s * .25], [s * .16, -1, -.06 + w * .5], ride ? [s * .8, -.42, .62 + .05 * sin(t * 7)] : [out, -cos(trail), sin(trail)], [s * .28, -.1, 1]));
      direct("calf_" + side, "foot_" + side, blend3([s * .1, -.52 + w - swim, -.86], [s * .1, -1, -.24 + w], ride ? [s * .12, -.95, -.42 - .06 * sin(t * 7)] : [out * .8, -cos(knee), sin(knee)], [s * .1, -.95, -.35]));
      rotate("foot_" + side, mix(mix(1.95, 1.5, steep) + w, ride ? .35 : 1.1 + .25 * kick, open), s * .12, 0);
    }
  }
  // Beaten: down on both knees, chest folded, arms hanging open.
  const kneeling = ["pelvis", "spine_01", "spine_03", "spine_05", "neck_01", "head", ...arms.flatMap((a) => [a.arm, a.elbow, a.hand]), ...["l", "r"].flatMap((s) => ["thigh_" + s, "calf_" + s, "foot_" + s])];
  function kneel({ knees: k, t }) {
    const from = kneeling.map((key) => get(key).quaternion.clone()), hips = pelvis.position.clone(), breath = sin(t * 2.6), leg = legs.l;
    pelvis.position.copy(pelvis.parent.worldToLocal(new V(bones.pelvis.p.x, .075 + leg.thigh * .86 + bones.pelvis.p.y - bones.thigh_l.p.y, bones.pelvis.p.z - .13)));
    rotate("pelvis", .16, 0, 0); rotate("spine_01", .3, .02, 0); rotate("spine_03", .46 + .03 * breath, .05, .02); rotate("spine_05", .58 + .04 * breath, .08, .03); rotate("neck_01", .72, .05, .03); rotate("head", .86 + .03 * breath, .06, .04);
    for (const a of arms) {
      const s = a.sign, sway = .05 * sin(t * 2.1 + s);
      direct(a.arm, a.elbow, new V(s * (.62 + sway), -.78, .16)); direct(a.elbow, a.hand, new V(s * .34, -.72, .52 + sway)); direct(a.hand, bones["hand_attach_" + a.side] ? "hand_attach_" + a.side : "middle_01_" + a.side, new V(s * .3, -.5, .8));
    }
    for (const s of [-1, 1]) { const side = s > 0 ? "l" : "r"; direct("thigh_" + side, "calf_" + side, new V(s * .26, -.86, .5)); direct("calf_" + side, "foot_" + side, new V(s * .07, -.06, -1)); rotate("foot_" + side, 1.35, s * .12, 0); }
    if (k < 1) { pelvis.position.lerpVectors(hips, pelvis.position.clone(), k); kneeling.forEach((key, i) => get(key).quaternion.slerp(from[i], 1 - k)); }
    for (const { bone, rest } of fingers) bone.quaternion.slerp(rest, k * .8);
  }
  // Knocked down, getting back up, or kneeling beside someone who is. hurt.mjs
  // says where everything goes; hands and knees are kept on the ground here.
  function reachTo(a, target, pole, palm) {
    const shoulder = point(a.arm), line = target.clone().sub(shoulder), far = clamp(line.length(), abs(a.upper - a.lower) + .001, a.upper + a.lower - .002); line.normalize();
    const along = (a.upper ** 2 - a.lower ** 2 + far ** 2) / (2 * far), bend = pole.addScaledVector(line, -pole.dot(line)).normalize(), joint = line.clone().multiplyScalar(along).addScaledVector(bend, Math.sqrt(max(0, a.upper ** 2 - along ** 2)));
    direct(a.arm, a.elbow, joint.clone()); direct(a.elbow, a.hand, line.multiplyScalar(far).sub(joint)); direct(a.hand, bones["hand_attach_" + a.side] ? "hand_attach_" + a.side : "middle_01_" + a.side, palm);
  }
  function suffer(h, t) {
    const mix = T.MathUtils.lerp, p = hurtPose(h, t); if (!(p.w > 0)) return 0; const from = kneeling.map((key) => get(key).quaternion.clone()), hips = pelvis.position.clone(), way = {}; let high = 0;
    for (const side of ["l", "r"]) {
      const s = side === "l" ? 1 : -1, [thigh, calf, foot] = p.legs[side], a = new V(s * thigh[0], thigh[1], thigh[2]).normalize(), b = new V(s * calf[0], calf[1], calf[2]).normalize(), leg = legs[side];
      way[side] = [a, b, foot]; high = max(high, -a.y * leg.thigh + max(.075, -b.y * leg.shin + legs[side].height * (1 - .45 * min(1, foot))));
    }
    pelvis.position.copy(pelvis.parent.worldToLocal(new V(bones.pelvis.p.x, high + bones.pelvis.p.y - bones.thigh_l.p.y, bones.pelvis.p.z + p.z)));
    const [a0, a1, a2, a3] = p.lean; rotate("pelvis", a0, p.turn * .3, p.roll); rotate("spine_01", a1, p.turn * .6, p.roll * .6); rotate("spine_03", a2, p.turn, p.roll * .3); rotate("spine_05", a3, p.turn * 1.2, 0);
    rotate("neck_01", p.neck, p.turn * .6 + p.shake * .5, 0); rotate("head", p.head, p.turn * .3 + p.shake, p.shake * .3);
    for (const side of ["l", "r"]) { const [a, b, foot] = way[side]; direct("thigh_" + side, "calf_" + side, a); direct("calf_" + side, "foot_" + side, b); rotate("foot_" + side, foot, side === "l" ? .1 : -.1, 0); }
    const middle = point("upperarm_l").lerp(point("upperarm_r"), .5);
    for (const a of arms) {
      const s = a.sign, side = a.side, shoulder = point(a.arm), i = s > 0 ? 0 : 1, floor = p.floor[i], step = p.step?.[side] || [0, 0];
      const down = new V(shoulder.x + s * .05, .075 + step[1], shoulder.z + .06 + step[0]), spot = p.hands[side];
      // Off the ground a hand rests on the thigh, holds the ribs, or helps.
      const rest = p.spot === "world" ? new V(s * spot[0], spot[1], spot[2]) : point("thigh_" + side).lerp(point("calf_" + side), .66).add(new V(s * -.02, .085, 0)).lerp(point("spine_03").add(new V(s * .13, -.1, .13)), p.drop);
      reachTo(a, rest.lerp(down, floor), new V(s * .75, -.15, -.8 + floor * .1), new V(s * mix(-.25, -.05, floor), mix(-.35, -.3, floor), 1));
    }
    let close = [p.fist, p.fist];
    const s = p.stim, prop = h.prop;
    if (s && prop) {
      const w = p.sw, kit = prop.userData.remedy, size = kit?.group.scale.x || .36, top = new V(...s.top).normalize(), at = new V(...s.at).add(middle);
      const sore = point("thigh_r").lerp(point("calf_r"), .6).add(new V(0, .07, 0)).addScaledVector(top, size * .46); at.lerp(sore, s.thigh);
      if (s.flung) at.y += .16 * sin(PI * s.flung);
      prop.position.copy(at); prop.quaternion.setFromUnitVectors(up, top);
      carryArm(arms[0], at.clone().addScaledVector(top, .05), top, s.held * w, 0);
      const tip = at.clone().addScaledVector(top, -size * .42), aside = new V(.34, -.42, .24).add(middle), pull = tip.clone().addScaledVector(top, -.1).lerp(aside, s.cap);
      if (s.grab) carryArm(arms[1], tip.lerp(pull, min(1, s.cap * 1.2)), top.clone().lerp(new V(.2, 1, .1), s.cap).normalize(), s.grab * w, 0);
      if (s.press) carryArm(arms[1], at.clone().addScaledVector(top, size * .5), new V(-.8, .5, .3).normalize(), s.press * w, 0);
      const hold = point("hand_l").add(arms[1].offset.clone().applyQuaternion(get("hand_l").getWorldQuaternion(new Q()).multiply(bones.hand_l.q.clone().invert()))).sub(at).applyQuaternion(prop.quaternion.clone().invert()).divideScalar(size);
      kit?.set(s, prop.quaternion, hold, w); prop.visible = !s.gone && w > .3; close = [max(p.fist, .85 * max(s.grab, s.press)), max(p.fist, s.held)];
    } else if (prop) prop.visible = false;
    if (p.w < 1) { pelvis.position.lerpVectors(hips, pelvis.position.clone(), p.w); kneeling.forEach((key, i) => get(key).quaternion.slerp(from[i], 1 - p.w)); }
    for (const { bone, rest, closed, side } of fingers) bone.quaternion.slerp(rest.clone().slerp(closed, side === "l" ? close[0] : close[1]), p.w);
    if (p.w > .25) wand.visible = blueprint.visible = pencil.visible = false; return p.w;
  }
  // Throwing something or putting it down. The legs keep doing what they do.
  function hurl(toss, prop, aim) {
    const p = tossPose(toss.t, toss.kind); if (!(p.w > 0)) return;
    const face = ["neck_01", "head"].map((key) => [key, get(key).getWorldQuaternion(new Q())]);
    for (const [key, part] of [["spine_01", .3], ["spine_03", .35], ["spine_05", .35]]) orient(key, new Q().setFromEuler(new T.Euler(p.lean * p.w * part, p.turn * p.w * part, 0, "YXZ")).multiply(get(key).getWorldQuaternion(new Q())));
    for (const [key, q] of face) orient(key, get(key).getWorldQuaternion(new Q()).slerp(q, toss.kind === "place" ? .45 : .85));
    const middle = point("upperarm_l").lerp(point("upperarm_r"), .5), tilt = new Q().setFromAxisAngle(new V(1, 0, 0), toss.kind === "place" ? 0 : clamp(aim, -.9, 1.1) * .7), to = (v) => new V(...v).applyQuaternion(tilt);
    const right = to(p.right).add(middle), axis = to(p.axis).normalize();
    if (prop) {
      prop.root.visible = !p.empty; if (p.empty) prop.rise = 0;
      if (p.holding) { const q = new Q().setFromUnitVectors(up, axis); prop.root.quaternion.slerp(q, p.w); prop.root.position.lerp(right.clone().sub(prop.item.right.clone().applyQuaternion(prop.root.quaternion)), p.w); }
    }
    carryArm(arms[0], right, axis, p.w, 0); carryArm(arms[1], to(p.left).add(middle), new V(0, .4, 1).normalize(), p.w, 0);
    for (const { bone, rest, closed, side } of fingers) bone.quaternion.slerp(rest.clone().slerp(closed, side === "l" ? .3 : p.fist), p.w);
    if (p.w > .3) wand.visible = false;
  }
  // Healing. How far along it is comes from whoever uses the item; the pose fades in
  // and out by itself, so stopping halfway never snaps.
  let tended = null;
  function mending(prop, held, dt, t) {
    if (tended && tended !== prop) { const old = tended.root.children[0]?.userData.remedy; tended.mendK = tended.mendW = 0; old?.set(null); old?.wraps.removeFromParent(); tended = null; }
    const kit = prop?.root.children[0]?.userData.remedy; if (!kit) return null;
    if (held && prop.mend > 0) { prop.mendK = prop.mend; prop.mendW = min(1, (prop.mendW || 0) + dt / .13); }
    else if (prop.mendK) { prop.mendW = held ? prop.mendW - dt / .17 : 0; if (!(prop.mendW > 0)) { if (prop.mendK > .9) prop.rise = 0; prop.mendK = prop.mendW = 0; kit.set(null); kit.wraps.removeFromParent(); } }
    else kit.prepare();
    if (!prop.mendK) return null;
    tended = prop; const care = mendPose(prop.item.id, prop.mendK, t); care.kit = kit; care.w = T.MathUtils.smoothstep(prop.mendW, 0, 1); return care;
  }
  // Bring the item to the mouth or the chest and put both hands on it.
  function tend(care, prop, right, left, palmR, palmL) {
    const { root } = prop, { kit, w } = care, middle = point("upperarm_l").lerp(point("upperarm_r"), .5), chest = (v) => new V(...v).add(middle);
    if (care.wrap) {
      // The arm goes up first; the roll then circles around it.
      left.lerp(chest(care.left.at), w); palmL.lerp(new V(...care.left.axis), w).normalize(); carryArm(arms[1], left, palmL, 1, 0);
      const elbow = point("lowerarm_l"), wrist = point("hand_l"), along = wrist.clone().sub(elbow), long = along.length(); along.normalize();
      const side = new V(0, 1, 0).cross(along).normalize(), high = along.clone().cross(side), a = care.wrap.round, away = side.multiplyScalar(cos(a)).addScaledVector(high, sin(a));
      care.arm = { elbow, along, long, away }; const spot = elbow.clone().addScaledVector(along, long * (.86 - .6 * care.wrap.far)).addScaledVector(away, .17), k = w * care.wrap.on;
      const q = new Q().setFromRotationMatrix(new T.Matrix4().makeBasis(away.clone().cross(along).negate(), away, along));
      root.position.lerp(spot, k); root.quaternion.slerp(q, k); right.lerp(root.position.clone().addScaledVector(along, -.05), k); palmR.lerp(along, k).normalize(); kit.set(care, root.quaternion, null, w); return;
    }
    const frame = new Q().setFromEuler(new T.Euler(care.tilt, care.yaw, care.roll, "YXZ")), spun = frame.clone().multiply(new Q().setFromAxisAngle(up, care.spin)), size = kit.group.scale.x;
    const skull = get("head").getWorldQuaternion(new Q()).multiply(bones.head.q.clone().invert()), mouth = point("head").add(new V(0, .065, .135 + (care.away || 0)).applyQuaternion(skull));
    const at = chest(care.chest).lerp(mouth.sub(new V(...care.lip).multiplyScalar(size).applyQuaternion(frame)), care.up);
    root.position.lerp(at, w); root.quaternion.slerp(spun, w);
    const facing = root.quaternion.clone().multiply(new Q().setFromAxisAngle(up, -care.spin * w)), item = (v) => new V(...v).multiplyScalar(size).applyQuaternion(facing).add(root.position), axis = (v) => new V(...v).normalize().applyQuaternion(facing);
    const hand = item(care.right.at); if (care.right.off) hand.lerp(chest(care.right.spot), care.right.off); right.lerp(hand, w); palmR.lerp(axis(care.right.axis), w).normalize();
    let cap = null;
    if (care.left) { const spot = item(care.left.at); if (care.left.off) spot.lerp(chest(care.left.aside), care.left.off); left.lerp(spot, w); palmL.lerp(axis(care.left.axis), w).normalize(); if (care.left.aside) cap = spot.sub(root.position).applyQuaternion(root.quaternion.clone().invert()).divideScalar(size).sub(new V(...care.left.at)); }
    kit.set(care, root.quaternion, cap, w);
    if (kit.pad && care.pad > .02) { const palm = arms[0]; kit.pad.visible = true; kit.pad.scale.setScalar(care.pad); kit.pad.position.copy(right).add(new V(.02, -.005, -.035)).sub(root.position).applyQuaternion(root.quaternion.clone().invert()); kit.pad.quaternion.copy(root.quaternion).invert(); }
  }
  // The strip on the forearm, and the piece still coming off the roll.
  function wind(care, prop) {
    const { kit, arm, w, wrap } = care, { elbow, along, long, away } = arm; if (!kit.ribbon) return; if (kit.wraps.parent !== actor) actor.add(kit.wraps);
    const turn = new Q().setFromUnitVectors(up, along), n = kit.bands.length;
    kit.bands.forEach((band, i) => { const grown = clamp(wrap.far * (n + .4) - i); band.visible = grown > 0; band.position.copy(elbow).addScaledVector(along, long * (.86 - .6 * (i + .5) / n)); band.quaternion.copy(turn); band.scale.set(w, max(.05, grown) , w); });
    const spot = elbow.clone().addScaledVector(along, long * (.86 - .6 * wrap.far)), ribbon = kit.ribbon; if (ribbon.parent !== kit.wraps) kit.wraps.add(ribbon);
    const from = spot.addScaledVector(away, .064); ribbon.visible = wrap.on > .5 && wrap.far < 1; ribbon.position.copy(from).addScaledVector(away, .03); ribbon.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(away.clone().cross(along).negate(), away, along)); ribbon.scale.set(.006, .075, .07);
  }
  // Emotes. A pose from emotes.mjs says where everything goes; the feet are solved
  // so they stay where the dance puts them, whatever the hips are doing.
  let danced = 0, lastSteps = null;
  function dance(pose, k) {
    const from = kneeling.map((key) => get(key).quaternion.clone()), hips = pelvis.position.clone();
    const turnOf = (e, m = 1) => new Q().setFromEuler(new T.Euler(e[0] * m, e[1] * m, e[2] * m, "YXZ"));
    pelvis.position.copy(pelvis.parent.worldToLocal(bones.pelvis.p.clone().add(new V(...pose.h))));
    const hipTurn = turnOf(pose.p), lay = (key, q) => orient(key, q.clone().multiply(bones[key].q));
    lay("pelvis", hipTurn);
    let chest = hipTurn;
    for (const [key, part] of [["spine_01", .3], ["spine_03", .4], ["spine_05", .3]]) if (bones[key]) { chest = chest.clone().multiply(turnOf(pose.s, part)); lay(key, chest); }
    const face = chest.clone().slerp(hipTurn, .45);
    lay("neck_01", face.clone().multiply(turnOf(pose.n, .4))); lay("head", face.clone().multiply(turnOf(pose.n)));
    const carried = chest.clone().slerp(new Q(), .15);
    for (const a of arms) {
      const v = a.sign > 0 ? pose.L : pose.R, way = (i) => new V(v[i] * a.sign, v[i + 1], v[i + 2]).applyQuaternion(carried);
      direct(a.arm, a.elbow, way(0)); const fore = way(3); direct(a.elbow, a.hand, fore.clone());
      direct(a.hand, bones["hand_attach_" + a.side] ? "hand_attach_" + a.side : "middle_01_" + a.side, fore);
    }
    for (const side of ["l", "r"]) {
      const s = side === "l" ? 1 : -1, [x, y, z, turn, heel] = pose[side], leg = legs[side], hip = point("thigh_" + side);
      const goal = bones["foot_" + side].p.clone().add(new V(s * x, y + .12 * Math.max(0, heel), z)), line = goal.sub(hip);
      const reach = clamp(line.length(), .2, leg.thigh + leg.shin - .003); line.normalize();
      const out = turn * s, pole = new V(sin(out), 0, cos(out)).addScaledVector(line, -line.dot(new V(sin(out), 0, cos(out)))).normalize();
      const along = (leg.thigh ** 2 + reach ** 2 - leg.shin ** 2) / (2 * reach), knee = line.clone().multiplyScalar(along).addScaledVector(pole, Math.sqrt(max(0, leg.thigh ** 2 - along ** 2)));
      direct("thigh_" + side, "calf_" + side, knee.clone()); direct("calf_" + side, "foot_" + side, line.multiplyScalar(reach).sub(knee)); rotate("foot_" + side, heel, out, 0);
    }
    if (k < 1) { pelvis.position.lerpVectors(hips, pelvis.position.clone(), k); kneeling.forEach((key, i) => get(key).quaternion.slerp(from[i], 1 - k)); }
    for (const { bone, rest, closed, side } of fingers) bone.quaternion.slerp(rest.clone().slerp(closed, side === "l" ? pose.fist[0] : pose.fist[1]), k);
    wand.visible = blueprint.visible = pencil.visible = false;
  }
  function apply(r, dt = 0, builds, gear) {
    // Temporarily isolate the root from the camera-relative heading.
    actor.scale.setScalar(1);
    actor.position.set(0, 0, 0);
    actor.rotation.set(0, 0, 0);
    actor.updateMatrix();
    const { phase, run, air, duck, lift, stride } = r;
    const descent = air * T.MathUtils.smoothstep(-r.vy, 4, 13);
    const nextBuild = !!builds?.active;
    const heldProp = gear?.held,
      prop = gear?.model;
    if (building && !nextBuild && showWand && !heldProp) draw = 0;
    if (heldProp) draw = 1;
    const care = mending(prop, heldProp && !nextBuild, dt, r.t);
    if (nextBuild && !building) {
      raisePlan = 0;
      handFrom = arms.map((a) => get(a.hand).localToWorld(a.offset.clone()));
    }
    building = nextBuild;
    if (wand.children[0] !== carried) {
      carried = wand.children[0];
      const one = !!wand.getObjectByName("adminAxe")?.userData.oneHand;
      if (one !== single) { single = one; cancel(); }
    }
    raisePlan = clamp(raisePlan + dt / 0.062);
    gestureTime += dt;
    mark = sin(PI * clamp(gestureTime / (confirm ? 0.15 : 0.16)));
    draw = clamp(draw + dt / drawDuration);
    const overhead = building ? 0 : 1 - T.MathUtils.smoothstep(draw, 0.72, 1);
    equip = clamp(equip + dt * (showWand || building ? 6 : -6));
    const carry = T.MathUtils.smoothstep(equip, 0, 0.65);
    const size = T.MathUtils.smoothstep(equip, 0.09, 0.53);
    swingTime = min(duration, swingTime + max(0, dt - pause));
    pause = max(0, pause - dt);
    let weight =
      T.MathUtils.smoothstep(swingTime, 0, 0.089) * recovery(swingTime);
    let pose = tracksNow()[previousPose ? direction : 2].evaluate(swingTime);
    if (previousPose && swingTime < 0.115) {
      // Continue from the exact point where the last follow-through was
      // interrupted. A held input never snaps through the idle stance.
      const mix = 1 - (1 - swingTime / 0.115) ** 2;
      weight = T.MathUtils.lerp(previousPose.weight, 1, mix);
      const start = tracksNow()[direction].evaluate(.04 + .075 * swingTime / .115);
      pose = previousPose.values.map((value, i) =>
        T.MathUtils.lerp(value, start[i], mix),
      );
    }
    const turnBody =
      pose[single ? 9 : 6] * weight -
      0.32 * overhead * sin(PI * draw) +
      (building ? 0.14 : heldProp ? -0.32 : 0.21) *
        carry *
        (1 - weight) *
        (1 - overhead);
    const loose = single && !building && !heldProp;
    for (const { bone, rest, closed, side } of fingers)
      bone.quaternion.slerpQuaternions(rest, closed, size * (loose && side === "l" ? .22 : 1));
    wand.visible = size > 0 && !building && !heldProp;
    blueprint.visible = pencil.visible = building;
    wand.scale.setScalar(size);
    const cycle = phase * 2 * PI,
      travel = stride * (1 - air) * (1 - lift);
    const land = sin((PI * r.land) / 0.25);
    const lowStep = duck * (1-lift);
    // Sideways the hips open toward the travel direction and the legs keep
    // running under them, with a little of the crossing step left in.
    const lateral = .45*r.strafe, back = r.backpedal;
    const sidling = r.strafe*stride*(1-air)*(1-lift);
    const ahead = max(0,1-lateral-back);
    const acrossStep = lateral*travel;
    const reverseStep = back*travel;
    const pace = T.MathUtils.smoothstep(r.gaitSpeed, 2.2, 3.65) * (1-lowStep);
    const walk = 1 - T.MathUtils.smoothstep(r.gaitSpeed, 2.3, 3.65) * (1-lowStep);
    // Both soles support a walk briefly. The hips rise over the standing
    // leg, then sink into the next heel strike. A run has a flight phase.
    const advance = r.gaitSpeed / (max(1, r.frequency)*actorScale);
    // Shorten the planted part of the stride at speed. Clipping the foot's
    // travel instead would drag a planted boot along the ground.
    const span=T.MathUtils.lerp(.72-.055*back-.19*r.strafe,.45-.085*r.strafe,lowStep);
    const stance = min(.52 - .05*lowStep, span / max(.1,advance));
    const [load, shift, drive, bank] = bodyCycle.evaluate(phase);
    const [carryX,carryY,carryZ,carryPitch,chestTurn]=carryCycle.evaluate(phase);
    const movingTool=building||heldProp?0:travel*carry*(1-weight)*(1-overhead);
    const pump=movingTool*(ahead+.32*lateral+.42*back)*(1-.72*lowStep);

    const uprightStep=travel*(1-lowStep);
    const shoulders=uprightStep*(1-weight)*(1-overhead)*(1-(prop?.aim ?? 0))
      *(ahead+.23*lateral+.39*back);
    const settle = 0.5 + 0.5 * cos(2 * cycle - 0.54);
    const bob =
      travel *
      T.MathUtils.lerp((.046 + .01*run - .019*lateral - .01*back)*load,
        (.036 - .021*lowStep)*settle,walk);
    const drop =
      0.029 +
      weight * (0.025 + 0.135 * max(0, pose[single ? 10 : 7])) +
      (.013 + .006 * walk) * stride +
      0.012 * run +
      .28*duck + (.052 - .056*travel)*lowStep + .012*acrossStep + .05*sidling*(1-lowStep) -
      .009*reverseStep*(1-lowStep) +
      0.2 * lift +
      land * 0.108 +
      bob + (care ? care.drop * care.w : 0);
    const twist =
      drive * travel * (1 - 0.84 * weight) *
      (1 - .22*walk - .46*lowStep) * (ahead + .24*lateral - .54*back);
    const hip = bones.pelvis.p
      .clone()
      .add(
        new V(
          (.035 + .009*walk - .019*lowStep) * shift * travel +
            0.071 * turnBody * (1 - air) -
            0.114 * r.lean,
          -drop + 0.005 * sin(r.t * 2.9),
          -.085*duck - .025*lowStep - .014*uprightStep + .016*reverseStep,
        ),
      );
    pelvis.position.copy(pelvis.parent.worldToLocal(hip));

    rotate(
      "pelvis",
      0,
      r.gaitYaw * .74 - .265 * twist + .39 * turnBody - .15 * lowStep -
        .21 * reverseStep,
      -.085 * bank * travel * (1-.74*lowStep) + .21 * r.lean,
    );
    const cheek = heldProp && !building ? prop?.aim ?? 0 : 0;
    const look = clamp(r.aimPitch ?? 0, -0.83, 1.23);
    for (let i=0;i<tail.length;i++) {
      // Lag the tip slightly behind the hips instead of rotating a rigid tail.
      const sway = .085*sin(r.t*2-i*.45)+.19*travel*sin(cycle-i*.58);
      rotate(tail[i], .045*sin(2*cycle-i*.55)*travel+.09*lowStep,
        .35*r.gaitYaw+sway-.3*r.lean, 0);
    }
    const pitch =
      .035 * r.launchLean * (1 - air) * (1-lowStep) +
      (0.12 + 0.23 * weight) * look +
      0.065 +
      .028 * uprightStep * ahead +
      .04 * lowStep * travel +
      .022 * load * shoulders * (1-.5*walk) +
      (building ? 0.033 : 0) +
      .105 * T.MathUtils.smoothstep(r.gaitSpeed,3.65,5.15) +
      0.12 * air + 0.15 * descent +
      .28 * duck + .04 * lowStep +
      .15 * sidling * (1-lowStep) * (heldProp || building ? 1 : .5) -
      0.95 * lift +
      0.2 * land +
      0.014 * sin(r.t * 2.9) +
      weight * pose[single ? 10 : 7] + (care ? care.lean * care.w : 0);
    rotate(
      "spine_01",
      pitch * 0.5,
      r.gaitYaw * 0.43 - 0.055 * twist + 0.54 * turnBody,
      r.lean * 0.87,
    );
    rotate(
      "spine_03",
      pitch * 0.8 + .075*pump,
      r.gaitYaw * .19 + .138 * twist + .84 * turnBody,
      r.lean + .052 * bank * shoulders,
    );
    rotate(
      "spine_05",
      pitch + .09*pump,
      (.13 * twist + (.095 + .09 * run) * drive * shoulders)*(1-pump) + turnBody - 1.35*chestTurn*pump + (care ? care.turn * care.w : 0),
      r.lean + .092 * shoulders * bank - .12 * turnBody,
    );
    rotate(
      "neck_01",
      pitch * .55 - .095 * lowStep,
      0.08 * twist + 0.35 * turnBody,
      r.lean * 0.62,
    );
    rotate(
      "head",
      pitch * .3 - .086 * lowStep + .52 * look * (1 - (care?.w ?? 0) * .7) + .018 * sin(r.t * 2.3) + .1 * cheek + (care ? care.head[0] * care.w : 0),
      -0.15 * r.gaitYaw + 0.17 * turnBody + 0.018 * sin(r.t) * (1 - cheek) + (care ? care.head[1] * care.w : 0),
      r.lean * 0.2 + .16 * cheek + (care ? care.head[2] * care.w : 0),
    );
    const ca = cos(r.yaw),
      sa = sin(r.yaw);
    const stepSpeed = max(0.1, r.gaitSpeed);
    const forward = (r.stepZ * ca + r.stepX * sa) / stepSpeed;
    const sideStep = (r.stepX * ca - r.stepZ * sa) / stepSpeed;
    // Blend ankle paths, not rotations. Both feet keep the same phase
    // through diagonal turns and entering or leaving crouch.
    const sideMix=lateral*(1-.24*lowStep);
    const backMix=back*(1-.29*lowStep);
    const lowMix=lowStep*(ahead+.24*lateral+.29*back);
    const jogMix=ahead*pace;
    const walkMix=ahead*(1-lowStep)-jogMix;
    const mix=(tracks,i)=>tracks[0][i]*walkMix+tracks[1][i]*jogMix+
      tracks[2][i]*backMix+tracks[3][i]*sideMix+tracks[4][i]*lowMix;
    const heading=r.gaitYaw;
    // Reverse the passing lane as the hips open into a backward diagonal.
    const lane=1-2*T.MathUtils.smoothstep(-forward,.18,.65);
    const width=T.MathUtils.lerp(.15+travel*(-.025-.046*sideMix-.031*backMix-.033*ahead),.112-.02*lateral,lowStep);
    const reach=advance*stance*.5*travel;
    for (const sign of [-1, 1]) {
      const side = sign > 0 ? "l" : "r";
      const thigh = "thigh_" + side,
        calf = "calf_" + side,
        foot = "foot_" + side;
      const leg=legs[side];
      const t = (phase + (sign === 1 ? 0 : 0.5)) % 1;
      const contact=t/stance;
      const u = clamp((t - stance) / (1 - stance));
      // Use the same endpoint values on either side of the plant so a
      // changing direction cannot introduce a pop at heel strike.
      let distance,heel,sole,sweep=0;
      if(contact<1){
        const down=1-T.MathUtils.smoothstep(contact,0,.28);
        const push=T.MathUtils.smoothstep(contact,.58,1);
        distance=reach*(1-2*contact);
        heel=mix(touchDown,1)*down+mix(liftOff,1)*push;
        sole=mix(touchDown,2)*down+mix(liftOff,2)*push;
      }else{
        for(const track of footTracks)track.evaluate(u);
        distance=reach*mix(swingSamples,0);
        heel=mix(swingSamples,1);
        sole=mix(swingSamples,2);
        sweep=travel*mix(swingSamples,3)*(.7-.45*lowStep);
      }
      sole*=travel;
      // Offset the crossing legs in depth, mirrored for A and D. The
      // supporting shoe tracks the ground while the other clears its calf.
      const pass=sideMix*sideStep*sign*travel*lane;
      const clearance=.146+.115*sin(PI*u);
      const ankle = new V(
        sign*(width*cos(heading)+sweep*(1-sideMix)) + sideStep*distance*(1-.98*lowStep*backMix),
        leg.height + travel*heel*(1-.33*lowStep*sideMix),
        -.043 - sign*width*sin(heading) + forward*distance -
          pass*clearance - sign*.042*backMix*travel +
          sign*(.069+.025*lowStep)*(1-travel) - (.076-.044*travel)*lowStep,
      );
      // Keep the support foot in world space as the body changes direction.
      const index = sign > 0 ? 0 : 1,
        plant = r.footPlants[index];
      if (t < stance && travel > 0.36 && r.grounded) {
        if (!plant || plant.phase > t) {
          r.footPlants[index] = {
            phase: t,
            x: r.pos.x + actorScale * (ca * ankle.x + sa * ankle.z),
            z: r.pos.z + actorScale * (ca * ankle.z - sa * ankle.x),
          };
        } else {
          const dx = (plant.x - r.pos.x) / actorScale,
            dz = (plant.z - r.pos.z) / actorScale;
          const x = dx * ca - dz * sa,
            z = dx * sa + dz * ca;
          const strength =
            T.MathUtils.smoothstep(travel, 0.36, 0.92) *
            (1 - T.MathUtils.smoothstep(t / stance, 0.72, 1)) *
            (1 -
              T.MathUtils.smoothstep(
                hypot(x - ankle.x, z - ankle.z),
                0.045,
                0.22,
              ));
          ankle.x += (x - ankle.x) * strength;
          ankle.z += (z - ankle.z) * strength;
          plant.phase = t;
        }
      } else r.footPlants[index] = null;
      // Limit sudden target jumps during a reversal or when a plant
      // releases. Leave normal swing speed and airborne poses alone.
      const last = r.lastAnkles[index];
      if (last && dt > 0 && air < 0.05 && lift < 0.05) {
        const limit = dt * (5.6 + 4.4 * pace + 1.4 * run + 1.5*lowStep + 2*sideMix);
        const delta = last.distanceTo(ankle);
        if (delta > limit) ankle.lerp(last, 1 - limit / delta);
      }
      (r.lastAnkles[index] ??= new V()).copy(ankle);
      const ramp = r.grounded && r.platform?.type === 2 ? r.platform : null;
      const slope = ramp ? ramp.slope * (ca * ramp.dz + sa * ramp.dx) : 0;
      const crossSlope = ramp ? ramp.slope * (ca * ramp.dx - sa * ramp.dz) : 0;
      if (ramp)
        ankle.y += clamp(slope * ankle.z + crossSlope * ankle.x, -0.09, 0.35);
      const lead = sign === r.leadFoot;
      const tuck = T.MathUtils.smoothstep(r.vy, -6.5, -0.4);
      const reachAir = lead ? 0.12 + 0.17 * tuck : -0.18 - 0.25 * tuck;
      ankle.lerp(
        new V(
          sign * 0.16 + reachAir * sideStep * 0.55,
          lead ? 0.17 + 0.352 * tuck : 0.135 + 0.16 * tuck,
          reachAir * (0.62 + 0.38 * forward),
        ),
        air,
      );
      ankle.lerp(new V(sign * .24, lead ? .24 : .10, lead ? .08 : -.32), descent);
      ankle.lerp(new V(sign * 0.21, 0.11, sign > 0 ? 0.68 : 0.29), lift);
      const origin = point(thigh),
        dir = ankle.clone().sub(origin);
      const length = clamp(dir.length(), 0.1, leg.thigh+leg.shin-.002);
      dir.normalize();
      const pole = new V(
        sin(heading) + sign * (.085 + .015*duck + .11*lowStep*lateral),
        0,
        cos(heading),
      );
      pole.addScaledVector(dir, -pole.dot(dir)).normalize();
      const along = (leg.thigh ** 2 - leg.shin ** 2 + length ** 2) / (2 * length);
      const knee = origin
        .clone()
        .addScaledVector(dir, along)
        .addScaledVector(pole, Math.sqrt(max(0, leg.thigh ** 2 - along ** 2)));
      direct(thigh, calf, knee.sub(origin));
      direct(calf, foot, ankle.clone().sub(point(calf)));
      rotate(
        foot,
        sole +
          (lead ? 0.17 : 0.59) * air * tuck -
          0.8 * lift -
          Math.atan(slope),
        heading + sign * (.065 + .025 * lowStep),
        0,
      );
    }
    const relaxed = single && !building && !heldProp;
    if (carry < 1 || relaxed)
      for (const { arm, elbow, hand, sign, side } of arms) {
        // The hand with the axe hangs lower on a run, the empty one flies out.
        const heavy = relaxed && sign < 0 ? carry : 0, fling = relaxed && sign > 0 ? weight : 0;
        const pump = -sign * cos(cycle - 0.7) * travel;
        const armAngle =
          -0.16 +
          (0.32 + 0.6 * run) * pump -
          0.26 * run +
          0.13 * duck +
          sign * 0.42 * air;
        const bend = (0.42 + run * 1.17 + 0.25 * duck + air * 0.52) * (1 - .5 * heavy) - .1 * heavy;
        direct(
          arm,
          elbow,
          new V(
            sign * (0.24 + 0.18 * air + 0.31 * lift + .95 * fling),
            -cos(armAngle),
            sin(armAngle) - .25 * fling,
          ),
        );
        const fore = new V(
          sign * (0.08 - 0.29 * run * (1 - .6 * heavy) + .7 * fling),
          -cos(armAngle + bend),
          sin(armAngle + bend),
        );
        direct(elbow, hand, fore);
        direct(
          hand,
          bones["hand_attach_" + side] ? "hand_attach_" + side : "middle_01_" + side,
          fore.clone().add(new V(0, -0.15, 0)),
        );
      }
    if (prop && (!heldProp || building)) {
      prop.root.visible = false;
      prop.rise = 0;
    }
    if (building) {
      const mid = point("upperarm_l").lerp(point("upperarm_r"), 0.5);
      const low = 0.1 * duck + 0.12 * lift + 0.08 * air;
      const pump = drive * travel * (1-.62*lowStep);
      const left = mid
        .clone()
        .add(new V(.29, -.17 + low - .057 * pump, .32 - .106 * pump));
      const right = mid
        .clone()
        .add(
          new V(
            -0.32 + 0.12 * mark,
            -.146 + .09 * pump + low + (confirm ? .3 : .22) * mark,
            .27 + .073 * mark + .137 * pump,
          ),
        );
      const blend = T.MathUtils.smoothstep(raisePlan, 0, 1);
      left.lerp(handFrom[1], 1 - blend);
      right.lerp(handFrom[0], 1 - blend);
      const stylus = new V(
        0.17 + 0.45 * mark,
        0.82,
        -0.48 + 0.35 * mark,
      ).normalize();
      blueprint.scale.setScalar(0.58 + 0.42 * blend);
      carryArm(arms[0], right, stylus, carry, 0);
      carryArm(arms[1], left, new V(-1, 0.12, 0).normalize(), carry, 0);
      pencil.position.copy(right);
      pencil.quaternion.setFromUnitVectors(up, stylus);
      blueprint.position.copy(left).add(new V(0.025, 0.035, 0.096));
      blueprint.rotation.set(
        -0.63 - 0.19 * pump - 0.38 * (1 - blend),
        0.17,
        0.09 + 0.12 * twist + 0.18 * (1 - blend),
      );
    } else if (heldProp) {
      const { root, item, pulse, aim = 0 } = prop;
      const progress=prop.mag?.progress ?? 0;
      const reload=T.MathUtils.smoothstep(progress,0,.24)*(1-T.MathUtils.smoothstep(progress,.71,1));
      const sweep=sin(PI*T.MathUtils.smoothstep(progress,.15,.79));
      prop.rise = clamp(prop.rise + dt * (item.model ? 4.9 : 2.95));
      const lower = item.model ? 1 - T.MathUtils.smoothstep(prop.rise, 0, 1) : 0;
      // A gun comes out over the shoulder: held flat across the head, the
      // barrel dips, levels off and then swings round to the front.
      const out = item.model ? 0 : (1 - T.MathUtils.smoothstep(prop.rise, .52, 1)) * (1 - .55 * aim);
      const dip = sin(PI * T.MathUtils.smoothstep(prop.rise, .04, .62));
      // Loose weight: the barrel trails a change of direction and settles.
      const step = min(dt, .033);
      const drag = (r.stepX * cos(r.yaw) - r.stepZ * sin(r.yaw)) / 4.3 + 2.1 * turn(r.yaw, r.trailYaw ?? r.yaw);
      prop.swayV = (prop.swayV ?? 0) + ((clamp(drag, -1.3, 1.3) - (prop.sway ?? 0)) * 210 - (prop.swayV ?? 0) * 17) * step;
      prop.sway = (prop.sway ?? 0) + prop.swayV * step;
      const loose = prop.sway * (1 - .72 * aim) * (1 - out), roll8 = travel * sin(cycle) * (1 - .75 * aim) * (1 - out);
      const beat=1-pulse;
      const kick=(.37+.63*T.MathUtils.smoothstep(beat,0,.18))*
        (1-T.MathUtils.smoothstep(beat,.18,.86))-.065*sin(PI*clamp((beat-.7)/.3));
      const strideBob = travel * sin(cycle * 2) * .014 * (1-.7*aim);
      const mid = point("upperarm_l").lerp(point("upperarm_r"), 0.5);
      const axisAngle =
        (item.model ? look * .28 : clamp(r.aimPitch ?? 0,-1.22,1.36)) +
        (item.wide ? .015 : .115) * (1 - aim) +
        .12 * run * (1-aim) +
        .75 * lower -
        kick * (item.wide ? .38 : .105) - .44*reload - .05 * abs(loose) + .022 * roll8 +
        out * (.36 * dip - .1);
      const carry = item.model ? 1 : 1 - T.MathUtils.smoothstep(abs(look),.12,.85);
      const facing = 1.04 * carry * (1 - aim) - .04 * aim + .42 * lower + .035 * twist + .37*reload - .15 * loose + .035 * roll8 +
        out * (1.6 - 1.04 + 1.08 * aim);
      root.visible = true;
      root.rotation.set(axisAngle, facing, -.06-.38*lower-.06*kick-.65*reload - .13*loose - .04*roll8 - .2*out, "YXZ");
      const right = mid.add(
        new V(
          -.123 - .045 * aim + .06*lower - .032*loose + .015*roll8 + .05*out,
          -.10 + .155 * aim - (item.model ? 0 : .13 * sin(axisAngle)) + strideBob + .16 * lower + .03 * air + .026*kick - .075*reload - .012*abs(loose) + out * (.31 - .155*aim - .035*dip),
          .274 - (item.wide ? .071 : .03)*kick - .02 * aim - .12 * out,
        ),
      );
      root.position
        .copy(right)
        .sub(item.right.clone().applyQuaternion(root.quaternion));
      const left = item.left
        .clone()
        .applyQuaternion(root.quaternion)
        .add(root.position);
      // Offset the hands from the prop center for the SCAR mesh.
      if (item.id === "scar") {
        right.add(new V(0, -.145, -.034).applyQuaternion(root.quaternion));
        left.add(new V(0, -.046, -.018).applyQuaternion(root.quaternion));
      }
      left.lerp(point("upperarm_l").add(new V(.06,-.46,.18)),sweep);
      // Until the barrel comes round, the other hand crosses the waist.
      if (out > 0) left.lerp(point("upperarm_l").add(new V(-.2, -.36, .23)), min(1, out * 1.25));
      const palmR = new V(0.02, 0.98, 0.17).normalize().applyQuaternion(root.quaternion), palmL = new V(0, 0.45, 0.9).normalize().applyQuaternion(root.quaternion);
      if (care) tend(care, prop, right, left, palmR, palmL);
      carryArm(
        arms[0],
        right,
        palmR,
        1,
        0,
      );
      carryArm(
        arms[1],
        left,
        palmL,
        1,
        0,
      );
      if (care?.wrap) wind(care, prop);
    } else if (carry > 0 && single) {
      const middle = point("upperarm_l").lerp(point("upperarm_r"), 0.5);
      const holder = arms[0], palm = get(holder.hand).localToWorld(holder.offset.clone());
      const sway = sin(cycle - .55) * travel, jog = travel * (.45 + .55 * run);
      // Carried low: the head up in front when standing, dipping on a run.
      const center = palm.clone(), axis = new V(-.58 - .06 * jog, .46 - .6 * jog + .06 * sway - .1 * air + .012 * sin(r.t * 2.9), .85).normalize();
      const cut = new V(-.35, -.85 + .2 * jog, .3 + .2 * jog);
      center.x -= .035 + .03 * jog; center.z += .05 * (1 - travel); center.y += .015 * duck;
      if (weight > 0) {
        const value = pose, aim = clamp(look - 0.09, -0.82, 1.1) * 0.91, xAxis = new V(1, 0, 0);
        const reach = new V().fromArray(value); reach.y += .1 * duck + .105 * lift; reach.z -= .065 * lift;
        center.lerp(reach.applyAxisAngle(xAxis, aim * .72).add(middle), weight);
        axis.lerp(new V().fromArray(value, 3).normalize().applyAxisAngle(xAxis, aim), weight).normalize();
        cut.normalize().lerp(new V().fromArray(value, 6).normalize().applyAxisAngle(xAxis, aim), weight);
      }
      if (overhead > 0) {
        const sample = drawTrack.evaluate(draw * drawDuration);
        center.lerp(point("upperarm_r").add(new V().fromArray(sample)), overhead);
        axis.lerp(new V().fromArray(sample, 3).normalize(), overhead).normalize();
      }
      carryArm(holder, center, axis, carry, 0);
      // The cutting side is -x on every tool.
      cut.addScaledVector(axis, -cut.dot(axis)).normalize().negate();
      wand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(cut, axis, new V().crossVectors(cut, axis)));
      wand.position.copy(center).addScaledVector(shaftCenter.clone().applyQuaternion(wand.quaternion), -size);
    } else if (carry > 0) {
      // Counter-swing the shoulders once per stride, with a smaller bounce
      // on each footfall. Keep the shaft in front of the knees when low.
      const sway = sin(cycle - .55) * travel * (1 - .34 * walk - .38*lowStep) * (1-.72*lateral-.48*back),
        bounce = cos(cycle * 2 - 1.35) * travel * (1 - .52 * walk - .23*lowStep);
      const center = point("upperarm_l").lerp(point("upperarm_r"), 0.5);
      const swingCenter = center.clone().add(new V().fromArray(pose));
      swingCenter.y += 0.1 * duck + 0.105 * lift;
      swingCenter.z -= 0.065 * lift;
      const swingAim = clamp(look - 0.09, -0.82, 1.1) * 0.91;
      const aimedAxis = new V().fromArray(pose, 3);
      if (weight > 0) {
        // Aim from the shoulders, keeping the wrists on one handle.
        const xAxis = new V(1, 0, 0);
        const reach = swingCenter.clone().sub(center);
        reach.applyAxisAngle(xAxis, swingAim * 0.72);
        swingCenter.copy(center).add(reach);
        aimedAxis.applyAxisAngle(xAxis, swingAim);
      }
      center.x += -.076 + .037 * sway + .03 * r.lean - .036 * travel + .074*drive*shoulders;
      center.y +=
        -0.213 +
        -0.045 * travel +
        0.119 * duck +
        0.09 * lift +
        0.072 * air +
        0.041 * land +
        0.019 * bounce +
        (.042 * drive - .008) * shoulders + .052 * reverseStep +
        0.008 * sin(r.t * 2.9);
      center.z += .317 + .032 * twist - .033 * run + .026 * lift - .046 * shoulders;
      center.x += pump*(carryX-.074*drive*shoulders-.037*sway);
      center.y += pump*(carryY-.042*drive*shoulders);
      center.z += pump*carryZ;
      const baseAngle =
        0.5 -
        0.074 * travel +
        0.085 * abs(r.lean) +
        0.093 * sway +
        (.115 + .12*run) * drive * shoulders +
        0.012 * bounce +
        0.07 * air -
        .066 * duck +
        0.014 * sin(r.t * 2.9);
      const angle = T.MathUtils.lerp(baseAngle,carryPitch+.04,pump);
      const axis = new V(
        -cos(angle),
        sin(angle),
        .19 + .095 * twist + .12 * r.lean + .202*drive*shoulders,
      ).normalize();
      if (weight > 0) {
        center.lerp(swingCenter, weight);
        axis.lerp(aimedAxis, weight).normalize();
      }
      if (overhead > 0) {
        const sample = drawTrack.evaluate(draw * drawDuration);
        const raised = point("upperarm_r").add(new V().fromArray(sample));
        const flourish = new V().fromArray(sample, 3).normalize();
        raised.addScaledVector(flourish, -halfSpacing);
        center.lerp(raised, overhead);
        axis.lerp(flourish, overhead).normalize();
      }
      // Spread the hands along the handle while carrying, then return
      // to the tighter grip used by the draw and impact poses.
      const spacing = halfSpacing + weight * (0.032 - 0.052 * Math.max(0, pose[5])) + 0.041 * (1 - weight) * (1 - overhead);
      for (const arm of arms) {
        if (arm.sign > 0 && overhead > 0) {
          const catchWeight = 1 - T.MathUtils.smoothstep(draw, 0.62, 0.91);
          const free = point(arm.arm).add(
            new V(0.12, -0.3 + 0.11 * twist, 0.24),
          );
          const target = center
            .clone()
            .addScaledVector(axis, -halfSpacing)
            .lerp(free, catchWeight);
          carryArm(
            arm,
            target,
            axis
              .clone()
              .lerp(new V(-0.2, 1, 0.15), catchWeight)
              .normalize(),
            carry,
            0,
          );
        } else carryArm(arm, center, axis, carry, -arm.sign * spacing);
      }
      wand.quaternion.setFromUnitVectors(up, axis).multiply(wandRoll);
      wand.position
        .copy(center)
        .addScaledVector(
          shaftCenter.clone().applyQuaternion(wand.quaternion),
          -size,
        );
    }
    // r.toss: { t, kind }, see throws.mjs.
    if (r.toss && !r.sky && !building && !hurting(r.hurt)) hurl(r.toss, heldProp && prop && !prop.item.model ? prop : null, r.aimPitch ?? look);
    if (r.sky) {
      // After landing the pose melts back into standing instead of snapping.
      const fade = r.sky.fade ?? 1;
      if (fade >= 1) soar(r);
      else { const from = kneeling.map((key) => get(key).quaternion.clone()), seen = [wand, blueprint, pencil].map((o) => o.visible); soar(r); kneeling.forEach((key, i) => get(key).quaternion.slerp(from[i], 1 - fade)); [wand, blueprint, pencil].forEach((o, i) => { o.visible = seen[i]; }); }
    }
    // r.hurt: see hurtStep in hurt.mjs.
    if (hurting(r.hurt) && !r.sky && suffer(r.hurt, r.t) > .25 && prop) prop.root.visible = false;
    if (r.knees) kneel(r);
    // r.emote: { pose(t), t, face }, or null. It eases in and out over a fifth of a second.
    const steps = !r.sky && !r.knees && !hurting(r.hurt) && r.emote;
    if (steps) lastSteps = steps;
    danced = clamp(danced + (dt || .016) * (steps ? 5 : -6));
    let spin = 0;
    if (danced > 0 && lastSteps && !r.sky && !r.knees && !building) {
      const now = lastSteps.pose(max(0, lastSteps.t));
      dance(now, danced * danced * (3 - 2 * danced)); spin = steps ? now.yaw : 0;
      if (prop) prop.root.visible = false;
    }
    // Solve the skeleton at native scale, then resize the entire rig together.
    actor.scale.setScalar(actorScale);
    actor.position.copy(r.pos);
    actor.rotation.y = (steps?.face ?? r.yaw) + spin;
  }
  return {
    actor,
    wand,
    buildProps: [blueprint, pencil],
    apply,
    signal(action) {
      confirm = action === "edit";
      gestureTime = 0;
    },
    get swingTime() {
      return swingTime;
    },
    get swinging() {
      return swingTime < duration;
    },
    swing() {
      if (building || draw < 1 || !showWand || equip < 1 || swingTime < 0.57)
        return false;
      previousPose =
        swingTime < .655
          ? {
              values: tracksNow()[direction].evaluate(swingTime).slice(),
              weight: recovery(swingTime),
            }
          : null;
      direction = previousPose ? nextDirection : 0;
      nextDirection = 1 - direction;
      swingTime = 0;
      return true;
    },
    impact() {
      pause = 0.03;
    },
    drawWand() {
      cancel();
      draw = 0;
      showWand = true;
    },
    cancel,
    toggle() {
      cancel();
      showWand = !showWand;
      draw = showWand ? 0 : 1;
      return showWand;
    },
  };
}
