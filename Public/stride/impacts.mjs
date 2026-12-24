import * as T from "/vendor/three/three.module.min.js";

const edges={wood:"#efba78",brick:"#de8861",metal:"#c6e2fb",floor:"#918f91"};
function crater(surface){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=96;
  const ctx=canvas.getContext("2d");
  ctx.translate(48,48);
  if(surface==="wood")ctx.scale(.68,1);
  ctx.strokeStyle="#221611";
  ctx.lineWidth=3;
  for(let i=0;i<9;i++){
    ctx.rotate(2.4);
    ctx.beginPath();
    ctx.moveTo(10,0);
    ctx.lineTo(22,3);
    ctx.lineTo(surface==="metal"?25:30+12*Math.sin(i*7),-2);
    ctx.stroke();
  }
  const fill=ctx.createRadialGradient(0,0,4,0,0,26);
  fill.addColorStop(0,"#07060a");
  fill.addColorStop(.46,"#241916");
  fill.addColorStop(.59,edges[surface]);
  fill.addColorStop(1,"rgba(20,10,5,0)");
  ctx.fillStyle=fill;
  ctx.fillRect(-30,-30,60,60);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
}

export function bulletMarks(scene){
  const materials=new Map(),pool=[],plane=new T.PlaneGeometry(1,1);
  const forward=new T.Vector3(0,0,1);
  let cursor=0;
  for(const surface of Object.keys(edges))materials.set(surface,crater(surface));
  return (point,normal,surface="floor",parent=scene)=>{
    if(!materials.has(surface))materials.set(surface,crater(surface));
    const material=materials.get(surface);
    const mark=pool[cursor]??=new T.Mesh(plane,material);
    cursor=(cursor+1)%48;
    mark.material=material;
    mark.raycast=()=>{};
    mark.renderOrder=2;
    mark.scale.setScalar(.21+Math.random()*.07);
    mark.position.copy(point).addScaledVector(normal,.004);
    mark.quaternion.setFromUnitVectors(forward,normal);
    mark.rotateZ(Math.random()*Math.PI*2);
    // Store the mark in piece space so edits and destruction remove it.
    if(parent!==scene){
      parent.worldToLocal(mark.position);
      mark.quaternion.premultiply(parent.getWorldQuaternion(new T.Quaternion()).invert());
    }
    parent.add(mark);
  };
}
