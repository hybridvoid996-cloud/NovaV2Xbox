import * as T from "/vendor/three/three.module.min.js";
// The hit point that shows up after a pickaxe swing: a glowing blue disc with
// four orange corners. Your builds and everything on the island share this one,
// so it looks, lasts and counts the same.
const { sin, cos, PI, min, max, random } = Math;
export const markSeconds = 4;
// How close to the middle you have to aim for double damage.
export const markReach = .3;
// The next one lands a little away from the last hit, but still on the same
// thing. It goes away when you walk off.
export const markTries = 22, markSpread = 1.15, markRange = 4.2;
export function nextSpot(out, near, camera, i = 0) {
  const a = random() * PI * 2, r = (.5 - i * .012) * (.75 + random() * .5), e = camera.matrixWorld.elements, x = cos(a) * r, y = sin(a) * r * .85;
  return out.set(near.x + e[0] * x + e[4] * y, near.y + e[1] * x + e[5] * y, near.z + e[2] * x + e[6] * y);
}
function disc(draw) {
  const ink = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, fog: false });
  const canvas = globalThis.document?.createElement?.("canvas"), g = canvas?.getContext?.("2d");
  if (g) {
    canvas.width = canvas.height = 256; g.translate(128, 128); draw(g);
    ink.map = new T.CanvasTexture(canvas); ink.map.colorSpace = T.SRGBColorSpace;
  }
  const m = new T.Mesh(new T.PlaneGeometry(1, 1), ink); m.renderOrder = 6; return m;
}
export function hitMark() {
  const swirl = disc((g) => {
    const halo = g.createRadialGradient(0, 0, 20, 0, 0, 92); for (const [at, color] of [[0, "#0b3f8c59"], [.55, "#1c8cffa6"], [.8, "#5fe1ffd9"], [1, "#2a9dff00"]]) halo.addColorStop(at, color);
    g.fillStyle = halo; g.beginPath(); g.arc(0, 0, 92, 0, PI * 2); g.fill();
    g.lineCap = "round"; g.shadowColor = "#39b6ff"; g.shadowBlur = 14; g.strokeStyle = "#e9fbff";
    for (const [r, w, from, long] of [[66, 9, .3, 1.5], [66, 9, 2.4, 1.5], [66, 9, 4.5, 1.5], [36, 6, 1.2, 2.2], [36, 6, 4.3, 2.2]]) { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, from, from + long); g.stroke(); }
    g.fillStyle = "#fff"; g.beginPath(); g.arc(0, 0, 9, 0, PI * 2); g.fill();
  });
  const corners = disc((g) => {
    g.fillStyle = "#ff9c38"; g.shadowColor = "#ff7a1a"; g.shadowBlur = 10;
    for (let i = 0; i < 4; i++) { g.save(); g.rotate(PI / 4 + i * PI / 2); g.beginPath(); g.moveTo(0, -96); g.lineTo(17, -120); g.lineTo(-17, -120); g.closePath(); g.fill(); g.restore(); }
  });
  const mark = new T.Group(), toward = new T.Vector3(); mark.name = "hitMark"; mark.add(swirl, corners);
  // t: seconds since it appeared.
  mark.show = (point, t, camera) => {
    // Draw it a little in front, so bumpy bark or planks never hide it.
    toward.copy(camera.position).sub(point); const l = toward.length(), off = min(.45, l * .3);
    mark.position.copy(point).addScaledVector(toward, off / l); mark.quaternion.copy(camera.quaternion);
    const k = 1 - off / l, s = (.5 + .03 * sin(t * 9)) * k * min(1, t * 9 + .2) * (1 + .7 * max(0, 1 - t * 6));
    mark.scale.setScalar(s); swirl.rotation.z = -t * 2.6; corners.scale.setScalar(1.06 + .09 * sin(t * 7));
    swirl.material.opacity = corners.material.opacity = max(0, min(1, (markSeconds - t) * 3));
  };
  return mark;
}
