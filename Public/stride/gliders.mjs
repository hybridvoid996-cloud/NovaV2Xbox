// Gliders: how each model hangs over a player, opens, and moves in the air.
// The models are player supplied and credited in shop/credits.md.
import * as T from "/vendor/three/three.module.min.js";
import { catalog, cosmetic } from "./catalog.mjs";
const V = T.Vector3, Q = T.Quaternion, { sin, cos, PI, max } = Math;
const X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1);

// Beating wings with a late tip, and tops that turn over your head.
const flier = (rate, beat, late) => (b, t, open, lean) => { const fold = 1 - open, w = sin(t * rate), k = sin(t * rate - .9); b("left", Z, 1.1 * fold + beat * w + lean * .25); b("right", Z, -1.1 * fold - beat * w + lean * .25); b("leftTip", Z, late * k); b("rightTip", Z, -late * k); };
const spinner = (rate) => (b, t, open, lean) => { b("canopy", Y, t * rate + lean * .5); };

// Sizes are in the body's own space, where a person is 1.69 tall. The grip is
// where the left hand closes, with the bar it closes around.
const rigs = {
  "default-glider": { size: .0094, grip: [.3, 1.83, .16], at: [0, 2.16, -.28], bar: [-.35, -.2, .9],
    move(b, t, open, lean) {
      const fold = 1 - open, shake = .05 * sin(t * 11) * (.4 + fold);
      b("Wing_Base_l", Z, 1.25 * fold + .075 * sin(t * 2.1) + lean * .22); b("Wing_Base_r", Z, -1.25 * fold - .075 * sin(t * 2.1) + lean * .22);
      b("Wing_Flap_l", X, .16 * sin(t * 3) + lean * .9); b("Wing_Flap_r", X, .16 * sin(t * 3) - lean * .9);
      for (const [n, k] of [["Parachute_Front_l", 0], ["Parachute_Front_r", 1.2], ["Parachute_Back_l", 2], ["Parachute_Back_r", 3.1]]) b(n, X, shake + .13 * sin(t * 4.2 + k) + fold * .5);
    } },
  "og-glider": { size: 1.16, grip: [.48, 1.8, .1], at: [0, 2.26, .37], bar: [1, 0, .1],
    move(b, t, open, lean) {
      b("parachute_corner_F_L", X, .17 * sin(t * 5)); b("parachute_corner_F_R", X, .17 * sin(t * 5 + 1)); b("parachute_corner_B_L", X, .17 * sin(t * 5 + 2)); b("parachute_corner_B_R", X, .17 * sin(t * 5 + 3));
      b("Wing_L", Z, 1.1 * (1 - open) + .1 * sin(t * 2.4) + lean * .3); b("Wing_R", Z, -1.1 * (1 - open) - .1 * sin(t * 2.4) + lean * .3);
      b("Door_L", Z, .5 * (1 - open)); b("Door_R", Z, -.5 * (1 - open));
    } },
  "chicken-glider": { size: 1.22, grip: [.46, 1.82, .1], at: [0, 2.23, .38], bar: [.9, 0, -.42],
    move(b, t, open, lean) {
      const beat = t * 7.5, flap = sin(beat), late = sin(beat - .75), tip = sin(beat - 1.4), fold = 1 - open;
      b("wing_01_l", Z, -.34 * flap + fold); b("wing_01_r", Z, .34 * flap - fold);
      b("wing_02_l", Z, -.26 * late); b("wing_02_r", Z, .26 * late);
      b("wing_03_l", Z, -.2 * tip); b("wing_03_r", Z, .2 * tip);
      b("neck_01", X, .1 * sin(beat - .4)); b("head", Y, .35 * sin(t * 1.7) - lean * .6); b("beak_bot_01", X, -.18 * max(0, sin(t * 3.1)));
      for (const k of "ABCDE") b("tail" + k + "_01", X, .13 * sin(t * 8 + k.charCodeAt(0)));
      b("hairA_01", X, .2 * sin(beat)); b("hairB_01", X, .2 * sin(beat - .4)); b("hairC_01", X, .2 * sin(beat - .8));
    } },
  // Too big to hang from, so you ride it.
  "cerberus-glider": { size: .0118, ride: true, grip: [.2, 1.23, .36], at: [0, .52, .7], bar: [.6, .1, .75],
    move(b, t, open, lean) {
      const run = t * 7, front = sin(run), rear = sin(run + 2.4);
      for (const [s, k] of [["l", 0], ["r", .55]]) {
        const a = sin(run + k), c = sin(run + 2.4 + k);
        b("upperarm_" + s, X, .55 * a); b("lowerarm_" + s, X, .35 + .4 * sin(run + k - .9)); b("paw_" + s, X, .3 * sin(run + k - 1.6));
        b("thigh_" + s, X, .5 * c); b("calf_" + s, X, -.25 + .4 * sin(run + 1.5 + k)); b("foot_" + s, X, .3 * sin(run + .9 + k));
      }
      b("midBack", X, .06 * front); b("lowerBack", X, .08 * rear); b("neckBase", X, -.08 * front);
      for (const [s, k] of [["c", 0], ["l", 1.4], ["r", 2.7]]) { b("neck_01_" + s, Y, .12 * sin(t * 1.9 + k) - lean * .4); b("head_" + s, X, .1 * sin(run + k)); b("jaw_" + s, X, -.16 - .16 * sin(t * 4.2 + k * 2)); }
      b("tail_01", Y, .3 * sin(t * 5)); b("tail_02", Y, .3 * sin(t * 5 - .7)); b("tail_03", Y, .3 * sin(t * 5 - 1.4));
    } },
  // Battle pass gliders, built in heist-goods.mjs.
  "getaway-parasol": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { b("canopy", Y, t * .55 + lean * .5); b("handle", Z, .04 * sin(t * 1.6)); } },
  "dish-drop": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { b("canopy", Z, .05 * sin(t * 1.5) + lean * .12); b("feed", Y, -t * 2.2); b("handle", Z, .03 * sin(t * 1.9)); } },
  // The big shop drop, built in arsenal.mjs.
  "paper-route": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { const fold = 1 - open; b("left", Z, .9 * fold + .05 * sin(t * 3.1) + lean * .15); b("right", Z, -.9 * fold - .05 * sin(t * 3.1) + lean * .15); b("handle", Z, .03 * sin(t * 1.6)); } },
  "night-flyer": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { const fold = 1 - open, flap = sin(t * 5.2); b("left", Z, 1.1 * fold + .24 * flap + lean * .25); b("right", Z, -1.1 * fold - .24 * flap + lean * .25); b("body", X, .05 * sin(t * 5.2 + .8)); b("handle", Z, .03 * sin(t * 1.9)); } },
  "balloon-bunch": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { b("canopy", Z, .07 * sin(t * 1.4) + lean * .3); b("bow", X, .12 * sin(t * 3)); b("handle", Z, .04 * sin(t * 1.6)); } },
  "falling-leaf": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { b("canopy", Z, .15 * sin(t * 1.9) + lean * .3); b("bug", Z, .15 * sin(t * 1.9) + lean * .3); b("handle", Z, .05 * sin(t * 1.9 - .8)); } },
  "manta-drift": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { const fold = 1 - open, flap = sin(t * 2.2); b("left", Z, 1. * fold + .17 * flap + lean * .25); b("right", Z, -1. * fold - .17 * flap + lean * .25); b("tail", Y, .16 * sin(t * 2.2 - .9)); b("handle", Z, .03 * sin(t * 1.7)); } },
  "extra-large": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { b("canopy", Z, .08 * sin(t * 2.1) + lean * .2); b("handle", Z, .03 * sin(t * 1.9)); } },
  "cloud-nine": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { b("canopy", Z, .06 * sin(t * 1.6) + lean * .15); b("rain", X, .10 * sin(t * 2.6)); b("handle", Z, .03 * sin(t * 1.6)); } },
  "dragonfly": { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1],
    move(b, t, open, lean) { const fold = 1 - open, buzz = sin(t * 17); b("left", Z, .8 * fold + .10 * buzz + lean * .2); b("right", Z, -.8 * fold - .10 * buzz + lean * .2); b("body", X, .03 * sin(t * 2.4)); b("handle", Z, .02 * sin(t * 2)); } },
  // Battle pass levels 31 to 100. season-goods.mjs gives them their joints.
  ...Object.fromEntries(Object.entries({
    "pixel-dragon": flier(4.6, .30, .20), "grand-chandelier": spinner(.35), "big-top": spinner(.8),
    "paper-dragon"(b, t, open, lean) { b("neck", Y, .22 * sin(t * 2.6) - lean * .4); b("neck", X, .10 * sin(t * 2.1)); b("tail", Y, .26 * sin(t * 2.6 - 1.2) + lean * .3); b("tip", Y, .34 * sin(t * 2.6 - 2.1) + lean * .3); },
    "moo-saucer": spinner(1.5), "storm-griffin": flier(3.8, .30, .26), sunbird: flier(3.2, .32, .28),
  }).map(([id, move]) => [id, { size: 1, face: 0, grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1], move }])),
};
export const gliderIds = Object.keys(rigs);
// Gliders from the Manager System come in one piece, already sized and facing forward.
export const madeRig = (ride) => ({ size: 1, face: 0, ride, move() {}, ...(ride ? { grip: [.2, 1.23, .36], at: [0, .5, 0], bar: [.6, .1, .75] } : { grip: [.46, 1.84, .1], at: [0, 2.1, 0], bar: [1, 0, .1] }) });
export const isGlider = (id) => catalog.get(id)?.type === "glider";

// One glider for one person. pose(time, 0 packed … 1 open, lean) moves it.
export async function glider(loader, id) {
  if (!isGlider(id)) id = "default-glider";
  const model = await cosmetic(loader, id);
  let ride = false; model.traverse((o) => { ride ||= !!o.userData.ride; });
  return hang(id, model, rigs[id] ?? madeRig(ride));
}
export function hang(id, model, spec) {
  const root = new T.Group(), holder = new T.Group(), bones = new Map();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; }
    if (!o.isBone) return;
    const above = o.parent.getWorldQuaternion(new Q());
    bones.set(o.name.replace(/_\d+$/, ""), { o, rest: o.quaternion.clone(), above, below: above.clone().invert() });
  });
  // The models face away from the way a player faces.
  holder.rotation.y = spec.face ?? PI; holder.scale.setScalar(spec.size); holder.add(model);
  root.add(holder); root.position.fromArray(spec.at); root.visible = false;
  const turn = new Q(), used = new Map();
  // Turn a joint around the glider's own left, up or forward line.
  const b = (name, axis, angle) => { const j = bones.get(name); if (!j) return; used.set(name, j); j.o.quaternion.copy(j.below).multiply(turn.setFromAxisAngle(axis, angle)).multiply(j.above).multiply(j.rest); };
  const grip = new V().fromArray(spec.grip), bar = new V().fromArray(spec.bar).normalize();
  return {
    id, root, ride: !!spec.ride, grip, bar,
    pose(t, open, lean = 0) {
      root.visible = open > .01; if (!root.visible) return;
      // A quick pop with a little overshoot, then a slow float.
      const k = open < 1 ? 1 + 2.3 * (open - 1) ** 3 + 1.3 * (open - 1) ** 2 : 1;
      root.scale.setScalar(Math.max(.05, k));
      const drop = Math.max(0, 1 - open) ** 2;
      root.position.set(spec.at[0], spec.at[1] + .03 * sin(t * 1.7) * Number(!spec.ride) - .7 * drop, spec.at[2] - .45 * drop);
      // It leaves your back edge first, then catches the air.
      root.rotation.set(.05 * sin(t * 1.3) - 1.2 * drop, spec.ride ? 0 : .04 * sin(t * .8), -lean * (spec.ride ? .15 : .3) + .04 * sin(t * 1.1));
      spec.move(b, t, Math.min(1, open), lean);
    },
    dispose() { root.removeFromParent(); },
  };
}
