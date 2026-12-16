import * as T from "/vendor/three/three.module.min.js";

export const skins = { ramirez:"Ramirez", lizard: "Tom Lizard", dahlia: "Dahlia", lara:"Lara Croft" };
export const tools = { starter:"Classic Pickaxe", crowbar: "Crowbar", "ice-breaker": "Ice Breaker", star: "Star Wand" };

export function prepareSkin(model,id) {
  if(id==="lara" || id==="ramirez"){
    // This export starts in a posed stance with a Z-up bind skeleton.
    model.updateMatrixWorld(true);
    const skeleton=model.getObjectByProperty("isSkinnedMesh",true).skeleton;
    skeleton.pose();
    model.rotation.x=Math.PI/2;
    model.scale.setScalar(id==="ramirez"?.586:.937);
  }
  model.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    m.metalness = .06;
    m.roughness = .78;
    m.map ||= m.emissiveMap;
    m.emissiveMap = m.map;
    m.emissive.setRGB(.28,.28,.3);
  });
  return model;
}

// The animation and practice trail use the Star Wand's authored space.
// Fit the two other handles to that space, keeping the GLB transforms intact.
export function prepareTool(id, model) {
  const mount = new T.Group();
  mount.add(model);
  if(id==="starter"){
    const axis=new T.Vector3(-.79,1,.045).normalize();
    mount.quaternion.setFromUnitVectors(axis,new T.Vector3(0,1,0));
    mount.rotateOnWorldAxis(new T.Vector3(0,1,0),-1.48);
    mount.scale.setScalar(2.32);
    mount.position.set(.013,-.359,.07).addScaledVector(
      new T.Vector3(.064,-.095,-.002).applyQuaternion(mount.quaternion),-2.32);
  } else if (id !== "star") {
    const bar = id === "crowbar";
    const grip = bar ? new T.Vector3(2.11,2.015,-.092) : new T.Vector3(-.013,-.57,0);
    const axis = bar ? new T.Vector3(-4.63,3.98,.624).normalize() : new T.Vector3(0,1,0);
    mount.quaternion.setFromUnitVectors(axis, new T.Vector3(0,1,0));
    mount.rotateOnWorldAxis(new T.Vector3(0,1,0), bar ? 1.68 : -1.48);
    const scale = bar ? .112 : .52;
    mount.scale.setScalar(scale);
    mount.position.set(.013,-.359,.07).addScaledVector(grip.applyQuaternion(mount.quaternion),-scale);
  }
  model.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.frustumCulled = false;
    // The field uses direct lights without an environment reflection map.
    if (o.material.metalness > .5) {
      o.material.metalness = .32;
      o.material.roughness = .43;
    }
  });
  return mount;
}
