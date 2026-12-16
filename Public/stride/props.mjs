import * as T from "/vendor/three/three.module.min.js";

// Freeze the supplied GLBs in their authored pose. A static prop does not
// need a separate skeleton evaluation on each rendered frame.
export function propGeometry(source) {
  source.updateMatrixWorld(true);
  const group = new T.Group(),
    v = new T.Vector3();
  source.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const geo = mesh.geometry.clone(),
      position = geo.attributes.position;
    if (mesh.isSkinnedMesh) {
      for (let i = 0; i < position.count; i++) {
        mesh.getVertexPosition(i, v);
        position.setXYZ(i, v.x, v.y, v.z);
      }
      geo.deleteAttribute("skinIndex");
      geo.deleteAttribute("skinWeight");
      geo.computeVertexNormals();
    }
    geo.applyMatrix4(mesh.matrixWorld);
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    const part = new T.Mesh(geo, mesh.material);
    part.castShadow = true;
    part.material.metalness = 0.12;
    part.material.roughness = 0.58;
    part.material.emissiveMap = part.material.map;
    part.material.emissive.setRGB(0.21, 0.21, 0.24);
    group.add(part);
  });
  const box = new T.Box3().setFromObject(group, true),
    dim = box.getSize(new T.Vector3());
  const center = box.getCenter(new T.Vector3());
  const length = Math.max(dim.x, dim.z);
  for (const part of group.children) {
    part.geometry.translate(-center.x, -center.y, -center.z);
    if (dim.x > dim.z) part.geometry.rotateY(-Math.PI / 2);
    part.geometry.scale(1 / length, 1 / length, 1 / length);
  }
  return group;
}
