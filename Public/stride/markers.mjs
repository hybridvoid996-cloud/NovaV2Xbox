// Map markers: a beam of light in the world, with its distance, and a pin on
// the compass and maps. Everyone in a squad has one.
import * as T from "/vendor/three/three.module.min.js";
const { PI, atan2, sin, cos, hypot, round, min, max } = Math;
const pin = '<svg viewBox="0 0 24 30"><path d="M12 29C10 23 2 18 2 11a10 10 0 0 1 20 0c0 7-8 12-10 18z"/><circle cx="12" cy="11" r="4" fill="#fff"/></svg>';
export function markers(scene, compass) {
  const all = new Map(), at = new T.Vector3();
  let beam;
  const clear = (id) => { const m = all.get(id); if (!m) return; m.beam.removeFromParent(); m.beam.material.dispose(); m.tag.remove(); m.dot.remove(); all.delete(id); };
  return {
    get: (id) => all.get(id),
    // place: [x, y, z, name], or nothing to take the marker away.
    set(id, place, tone) {
      clear(id); if (!Array.isArray(place) || !place.slice(0, 3).every((n) => Number.isFinite(n) && Math.abs(n) < 3000)) return;
      const [x, y, z, name] = place;
      if (!beam) {
        beam = new T.CylinderGeometry(.15, .15, 46, 10, 1, true).translate(0, 23, 0);
        // The beam fades out towards the sky.
        beam.setAttribute("color", new T.Float32BufferAttribute(Array.from({ length: beam.attributes.position.count }, (_, i) => beam.attributes.position.getY(i) > 20 ? [1, 1, 1, 0] : [1, 1, 1, 1]).flat(), 4));
      }
      const mesh = new T.Mesh(beam, new T.MeshBasicMaterial({ color: tone, vertexColors: true, transparent: true, opacity: .62, depthWrite: false, fog: false, side: T.DoubleSide }));
      mesh.position.set(x, y, z); scene.add(mesh);
      const tag = document.createElement("div"), dot = document.createElement("span"); tag.className = "isleMark"; dot.className = "pin"; tag.innerHTML = pin; tag.hidden = true;
      const far = document.createElement("b"), what = document.createElement("small"); what.textContent = String(name || "").slice(0, 32); tag.append(far, what);
      tag.style.setProperty("--c", tone); dot.style.setProperty("--c", tone); document.body.append(tag); compass?.append(dot);
      all.set(id, { x, y, z, tone, beam: mesh, tag, far, dot });
    },
    update(camera, me, yaw, hide) {
      for (const m of all.values()) {
        const d = hypot(m.x - me.x, m.y - me.y, m.z - me.z), wide = max(1, d / 32); m.beam.scale.set(wide, max(1, d / 130), wide); m.beam.visible = d > 4;
        at.set(m.x, m.y + 1.2 + d * .02, m.z).project(camera); m.tag.hidden = hide || at.z > 1 || Math.abs(at.x) > 1.1 || Math.abs(at.y) > 1.1;
        if (!m.tag.hidden) { const text = round(d) + " m"; if (m.far.textContent !== text) m.far.textContent = text; m.tag.style.transform = "translate(" + (at.x + 1) * innerWidth / 2 + "px," + (1 - at.y) * innerHeight / 2 + "px) translate(-50%,-100%)"; }
        // The compass shows 2.8 pixels for each degree.
        const turn = atan2(m.x - me.x, m.z - me.z) - yaw, off = atan2(sin(turn), cos(turn)) * 180 / PI * -2.8, edge = (compass?.clientWidth || 300) / 2 - 10;
        m.dot.style.transform = "translateX(" + min(edge, max(-edge, off)) + "px) rotate(-45deg)";
      }
    },
    draw(g, px, pz, size, full) {
      const r = full ? 15 : 12;
      for (const m of all.values()) {
        const x = min(size - r, max(r, px(m.x))), y = min(size - 3, max(r * 2.3, pz(m.z)));
        g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * .3, -r * .7, -r, -r * .9, -r, -r * 1.5); g.arc(0, -r * 1.5, r, PI, 0); g.bezierCurveTo(r, -r * .9, r * .3, -r * .7, 0, 0); g.closePath();
        g.lineWidth = 4; g.strokeStyle = "#0b1530"; g.stroke(); g.fillStyle = m.tone; g.fill(); g.beginPath(); g.arc(0, -r * 1.5, r * .4, 0, PI * 2); g.fillStyle = "#fff"; g.fill(); g.restore();
      }
    },
  };
}
