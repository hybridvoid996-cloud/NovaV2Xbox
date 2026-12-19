import * as T from "/vendor/three/three.module.min.js";

export const skins = { ramirez:"Ramirez", lizard: "Tom Lizard", dahlia: "Dahlia", lara:"Lara Croft" };
export const tools = { starter:"Classic Pickaxe", crowbar: "Crowbar", "ice-breaker": "Ice Breaker", star: "Star Wand" };

// Put a downloaded rig into its bind pose. Joints that no vertex uses can be
// saved with an empty bind matrix, which would drop an elbow or knee at the
// feet, so rebuild those from the bone they hang on.
export function restPose(model) {
  model.updateMatrixWorld(true);
  const loaded=new Map(), bind=new Map(), meshes=[], bones=[];
  const read=matrix=>{
    const p=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3();
    matrix.decompose(p,q,s);
    return {p,q,s};
  };
  model.traverse(o=>{
    if(o.isSkinnedMesh)meshes.push(o);
    if(o.isBone){bones.push(o);loaded.set(o,read(o.matrixWorld));}
  });
  for(const {skeleton} of meshes)skeleton.bones.forEach((bone,i)=>{
    const pose=read(skeleton.boneInverses[i].clone().invert());
    if(!(bind.get(bone)?.s.x>=pose.s.x))bind.set(bone,pose);
  });
  meshes[0].skeleton.pose();
  const size=Math.max(...[...bind.values()].map(b=>b.s.x));
  const known=new Set([...bind].filter(([,b])=>b.s.x>size*.1).map(([bone])=>bone));
  let length=0,unit=1;
  for(const bone of known){
    if(!known.has(bone.parent))continue;
    const d=bind.get(bone).p.distanceTo(bind.get(bone.parent).p);
    if(d>length){length=d;unit=d/loaded.get(bone).p.distanceTo(loaded.get(bone.parent).p);}
  }
  const repaired=new Set(), matrix=b=>new T.Matrix4().compose(b.p,b.q,b.s);
  for(const bone of bones){
    const {parent}=bone;
    if(bind.has(bone) && !known.has(bone) && known.has(parent)){
      const was=loaded.get(bone),from=loaded.get(parent),base=bind.get(parent);
      const turn=base.q.clone().multiply(from.q.clone().invert());
      bind.set(bone,{p:was.p.clone().sub(from.p).multiplyScalar(unit).applyQuaternion(turn).add(base.p),
        q:turn.multiply(was.q),s:base.s.clone()});
      known.add(bone);
      repaired.add(bone);
    }
    if(bind.has(bone) && (repaired.has(bone) || repaired.has(parent)))
      matrix(bind.get(parent)).invert().multiply(matrix(bind.get(bone))).decompose(bone.position,bone.quaternion,bone.scale);
  }
  model.updateMatrixWorld(true);
  // Some exports skin the arms to helper bones beside the real ones.
  const named=new Map(bones.map(b=>[b.name.replace(/_0\d+$/,""),b]));
  for(const [name,bone] of named){
    const main=name.replace(/^(upperarm|lowerarm|hand)_retarget_([lr])[ft]$/,"$1_$2")
      .replace(/^dyn_((?:upperarm|lowerarm|index|middle|pinky|thumb)_.*[lr])$/,"$1");
    if(main!==name)named.get(main)?.attach(bone);
  }
}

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
    mount.scale.setScalar(1.98);
    mount.position.set(.013,-.359,.07).addScaledVector(
      new T.Vector3(.064,-.095,-.002).applyQuaternion(mount.quaternion),-1.98);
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
