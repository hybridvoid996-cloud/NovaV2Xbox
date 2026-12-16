import * as T from "/vendor/three/three.module.min.js";

// Cosmetic only. Each burst uses the existing practice hit point.
export function shotEffects(scene) {
  const glow=document.createElement("canvas");
  glow.width=glow.height=96;
  const ctx=glow.getContext("2d");
  const light=ctx.createRadialGradient(48,48,0,48,48,48);
  for(const [at,color] of [[0,"#fff"],[.17,"#fffccb"],[.35,"#ffdf39cc"],[.65,"#ff9e0033"],[1,"#ff920000"]])
    light.addColorStop(at,color);
  ctx.fillStyle=light;
  ctx.fillRect(0,0,96,96);
  ctx.fillStyle="#fffbd4";
  ctx.beginPath();
  for(let i=0;i<16;i++){
    const angle=i*Math.PI/8, r=i%2?7:i%4?26:44;
    ctx.lineTo(48+r*Math.cos(angle),48+r*Math.sin(angle));
  }
  ctx.fill();
  const map=new T.CanvasTexture(glow);
  map.colorSpace=T.SRGBColorSpace;
  const flash=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}));
  const streaks=new T.InstancedMesh(new T.CylinderGeometry(.42,1,1,6),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false}),36);
  streaks.frustumCulled=false;
  streaks.count=0;
  flash.visible=streaks.visible=false;
  scene.add(streaks,flash);
  const up=new T.Vector3(0,1,0), pose=new T.Object3D();
  const gold=new T.Color(0xffb400), hot=new T.Color(0xfff9ac);
  const rays=Array.from({length:9},()=>({axis:new T.Vector3()}));
  const origin=new T.Vector3(), right=new T.Vector3(), vertical=new T.Vector3();
  let elapsed=1,count=0,length=0;
  function burst(start,end,camera,wide){
    elapsed=0;
    origin.copy(start);
    flash.position.copy(start);
    flash.material.rotation+=.83;
    count=wide?9:1;
    right.setFromMatrixColumn(camera.matrixWorld,0);
    vertical.setFromMatrixColumn(camera.matrixWorld,1);
    length=Math.min(46,start.distanceTo(end));
    for(let i=0;i<count;i++){
      const angle=2.4*i+flash.material.rotation;
      const width=Math.sqrt(i/8)*Math.min(.98,length*.048);
      const ray=rays[i];
      ray.axis.subVectors(end,start).normalize().multiplyScalar(length)
        .addScaledVector(right,width*Math.cos(angle))
        .addScaledVector(vertical,width*Math.sin(angle)).normalize();
      ray.speed=1-i*.029;
    }
  }
  function update(dt,tip=origin){
    elapsed+=dt;
    flash.visible=!!tip && elapsed<.078;
    if(flash.visible){
      flash.position.copy(tip);
      flash.scale.setScalar((count>1?.49:.31)*(1+elapsed*4));
      flash.material.opacity=1-(elapsed/.078)**2;
    }
    streaks.visible=elapsed<.145 && length>.01;
    if(!streaks.visible)return;
    streaks.count=0;
    streaks.material.opacity=1-T.MathUtils.smoothstep(elapsed,.077,.145);
    for(let i=0;i<count;i++){
      const {axis,speed}=rays[i];
      const progress=Math.min(1,.37+elapsed*speed*7.8);
      const head=length*progress;
      const span=Math.min(head,length*(count>1?.25:.36),count>1?4.8:8)*(1-.8*elapsed/.145);
      const width=(count>1?.009:.016)*(1+head*.085);
      pose.quaternion.setFromUnitVectors(up,axis);
      for(let j=0;j<2;j++){
        const size=j?width*.55:width;
        const len=j?span*.7:span;
        pose.position.copy(origin).addScaledVector(axis,head-len*.5);
        pose.scale.set(size,len,size);
        pose.updateMatrix();
        streaks.setMatrixAt(streaks.count,pose.matrix);
        streaks.setColorAt(streaks.count++,j?hot:gold);
      }
    }
    streaks.instanceMatrix.needsUpdate=streaks.instanceColor.needsUpdate=true;
  }
  return {burst,update};
}
