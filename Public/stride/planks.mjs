import * as T from "/vendor/three/three.module.min.js";

// Loose boards that swoop in when a piece goes up and spring away when an
// edit cuts it. Each one bows like a bent plank, then straightens as it lands.
export const boardLife = { cut: .42, build: .3 };
const { sin, PI, min, max, random } = Math;
const room = 64;

export function bowedBoard() {
  // One unit long, bowed by half a unit. The bow is scaled per board.
  const g = new T.BoxGeometry(1, 1, 1, 10, 1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * .3 + .5 * Math.cos(p.getX(i) * PI));
  g.computeVertexNormals();
  return g;
}

export function boards(scene) {
  const mesh = new T.InstancedMesh(bowedBoard(), new T.MeshStandardMaterial({ roughness: .8, emissive: 0x4a2d0c }), room);
  mesh.name = "boards"; mesh.frustumCulled = false; mesh.count = 0; mesh.raycast = () => {};
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Stay in the scene so the first board does not have to compile a shader.
  mesh.setColorAt(0, new T.Color(1, 1, 1)); scene.add(mesh);
  const list = [], node = new T.Object3D(), tint = new T.Color(), gold = new T.Color(0xffc43d);
  const colors = { wood: 0xd0a05f, brick: 0xc66f48, metal: 0x5f9f9a };
  return {
    list,
    // at: where the board belongs, out: the way the surface faces, along: its grain.
    add(kind, at, out, along, length, stuff, now, wait = 0) {
      list.push({ kind, at: at.clone(), out: out.clone(), along: along.clone(), length, stuff, start: now + wait, spin: (random() - .5) * 5, roll: (random() - .5) * 7,
        side: (random() - .5) * 2.4, lift: .5 + random() * 1.9, speed: 2.4 + random() * 2.6, bow: .55 + random() * .6, shade: .78 + random() * .34 });
      if (list.length > room) list.splice(0, list.length - room);
    },
    clear() { list.length = 0; mesh.count = 0; },
    // eye: the camera. Boards shrink away before they can cover the screen.
    update(now, eye) {
      let n = 0, kept = 0;
      for (const b of list) {
        const t = now - b.start, life = boardLife[b.kind];
        if (t >= life || t < -1) continue;
        list[kept++] = b;
        if (t < 0) continue;
        const k = t / life;
        // Away: quick burst that slows. In: the same path played backwards.
        const far = b.kind === "cut" ? 1 - (1 - k) ** 2 : (1 - k) ** 2, size = b.kind === "cut" ? 1 - T.MathUtils.smoothstep(k, .5, 1) : T.MathUtils.smoothstep(k, 0, .3);
        node.position.copy(b.at).addScaledVector(b.out, b.speed * life * far).addScaledVector(b.along, b.side * life * far);
        node.position.y += b.lift * life * far - (b.kind === "cut" ? 5.5 * t * t : 0);
        node.quaternion.setFromRotationMatrix(basis(b));
        node.rotateZ(b.spin * life * far); node.rotateX(b.roll * life * far);
        const near = eye ? T.MathUtils.smoothstep(node.position.distanceTo(eye), 1.8, 3.2) : 1;
        if (near < .02) continue;
        const bend = b.bow * min(1, far * 1.9) + .04;
        node.scale.set(b.length * size * (1 - .2 * bend), max(.01, .24 * size * (.35 + bend)), .17 * size).multiplyScalar(near);
        node.updateMatrix();
        mesh.setMatrixAt(n, node.matrix);
        tint.setHex(colors[b.stuff] ?? colors.wood).multiplyScalar(b.shade);
        if (b.kind === "build") tint.lerp(gold, .8 * (1 - k)).multiplyScalar(1 + .5 * sin(PI * k));
        mesh.setColorAt(n++, tint);
      }
      list.length = kept; mesh.count = n;
      if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
    },
  };
}
const x = new T.Vector3(), y = new T.Vector3(), z = new T.Vector3(), m = new T.Matrix4();
function basis(b) {
  x.copy(b.along).normalize(); z.crossVectors(x, b.out).normalize(); y.crossVectors(z, x);
  return m.makeBasis(x, y, z);
}
