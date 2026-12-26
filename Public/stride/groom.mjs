// Gets an outfit or weapon ready for its first appearance: shaders compile in
// the background and pictures go to the graphics card one at a time, so nobody
// walking into view ever freezes the game.
import * as T from "/vendor/three/three.module.min.js";
// Everything that throws a shadow needs one of a handful of small shaders: still,
// moving or repeated, plain or pictured, front or back. The renderer only makes
// each one when it first turns up, mid-fight, so make them all while loading.
const shades = [];
export async function shadowKit(renderer, camera, scene) {
  if (shades.length) return;
  const shape = new T.BoxGeometry(.01, .01, .01), count = shape.attributes.position.count, map = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); map.needsUpdate = true;
  shape.setAttribute("skinIndex", new T.Uint16BufferAttribute(new Uint16Array(count * 4), 4)); shape.setAttribute("skinWeight", new T.Float32BufferAttribute(new Float32Array(count * 4).fill(.25), 4));
  const kinds = [(m) => new T.Mesh(shape, m), (m) => { const o = new T.SkinnedMesh(shape, m), bone = new T.Bone(); o.add(bone); o.bind(new T.Skeleton([bone])); return o; }, (m) => new T.InstancedMesh(shape, m, 1), (m) => { const o = new T.InstancedMesh(shape, m, 1); o.setColorAt(0, new T.Color()); return o; }];
  const group = new T.Group(), target = new T.WebGLRenderTarget(4, 4);
  for (const make of kinds) for (const side of [T.FrontSide, T.BackSide, T.DoubleSide]) for (const picture of [null, map]) { const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side, map: picture }); shades.push(m); group.add(make(m)); }
  // Shadows are drawn without fog into a picture of their own, and shaders depend on both.
  const was = renderer.getRenderTarget(), fog = scene.fog; renderer.setRenderTarget(target); scene.fog = null; let made;
  try { made = renderer.compileAsync(group, camera, scene); } finally { renderer.setRenderTarget(was); scene.fog = fog; }
  await made; target.dispose();
}
const pause = (ms) => new Promise((done) => setTimeout(done, ms));
// The first use of a finished shader waits for the graphics card to describe it.
// Ask early, a few at a time, instead of the moment something walks into view.
const met = new WeakSet();
export async function meet(renderer) {
  let at = performance.now();
  for (const program of [...renderer.info.programs]) {
    if (met.has(program) || !program.isReady()) continue; met.add(program);
    try { program.getUniforms(); program.getAttributes(); } catch { continue; }
    if (performance.now() - at > 6) { await pause(0); at = performance.now(); }
  }
}
// A dress rehearsal behind the loading screen: draw everything there is once, seen
// or not, near or far, and wait for the graphics card to finish. Whatever turns
// up later has then been drawn before. extra: things that are not on stage yet.
export function rehearse(renderer, scene, camera, extra = []) {
  const wing = new T.Group(), was = []; for (const o of new Set(extra)) if (o?.isObject3D && !o.parent) wing.add(o);
  // Switching a light on or off would change every shader, so those stay as they are.
  const lit = (o) => { let found = false; o.traverse((c) => { found ||= !!c.isLight; }); return found; };
  wing.position.y = -40; scene.add(wing);
  scene.traverse((o) => {
    if (o.isLight) return; const mine = [o, o.visible, o.frustumCulled, o.count];
    if (!o.visible && !lit(o)) o.visible = true;
    if (o.isMesh || o.isPoints || o.isLine || o.isSprite) { o.frustumCulled = false; if (o.isInstancedMesh && !o.count && o.instanceMatrix.count) o.count = 1; }
    was.push(mine);
  });
  try { renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
  finally { for (const [o, visible, culled, count] of was) { o.visible = visible; o.frustumCulled = culled; if (count !== undefined) o.count = count; } wing.removeFromParent(); for (const o of [...wing.children]) wing.remove(o); }
}
export function groom(scene) {
  let tools = null, wake; const live = new Promise((done) => wake = done), done = new WeakMap(), sent = new WeakSet(); let line = Promise.resolve();
  async function prepare(model) {
    const { renderer, camera } = await live;
    await renderer.compileAsync(model, camera, scene); await meet(renderer);
    const maps = []; model.traverse((o) => { for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture && v.image && !sent.has(v)) { sent.add(v); maps.push(v); } });
    for (const map of maps) { const at = performance.now(); renderer.initTexture(map); await pause(performance.now() - at > 4 ? 24 : 8); }
  }
  return {
    bind(renderer, camera) { tools = { renderer, camera }; wake(tools); },
    // Resolves with the model. One at a time, and never fails.
    ready(model) { if (!model) return Promise.resolve(model); if (!done.has(model)) { line = line.then(() => prepare(model)).catch((e) => console.warn("Could not prepare a model", e)); done.set(model, line.then(() => model)); } return done.get(model); },
  };
}
