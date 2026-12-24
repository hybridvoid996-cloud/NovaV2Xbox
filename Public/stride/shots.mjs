import * as T from "/vendor/three/three.module.min.js";

// Cosmetic only. Each burst uses the existing practice hit point.
export function shotEffects(scene) {
  const glow=document.createElement("canvas");
  // Bake the warm halo and irregular white flare once, then rotate on reuse.
  glow.width=glow.height=256;
  const ctx=glow.getContext("2d");
  ctx.translate(128,128);
  const light=ctx.createRadialGradient(0,0,0,0,0,128);
  for(const [at,color] of [[0,"#ffffff"],[.27,"#fff4bfff"],[.43,"#ffb536e6"],[.62,"#ff5c6399"],[.8,"#ff3b8e40"],[1,"#ff477800"]])
    light.addColorStop(at,color);
  ctx.fillStyle=light;
  ctx.fillRect(-128,-128,256,256);
  function flare(scale,fill,shadow,blur){
    ctx.fillStyle=fill;
    ctx.shadowColor=shadow;
    ctx.shadowBlur=blur;
    ctx.beginPath();
    const radii=[110,65,86,118,70,91,69,104,78,112,66,88];
    radii.forEach((radius,i)=>{
      const angle=i*Math.PI/6;
      for(const [offset,r] of [[-.25,38],[.06,radius],[.1,radius*.75],[.19,49]]){
        ctx.lineTo(Math.cos(angle+offset)*r*scale,Math.sin(angle+offset)*r*scale);
      }
    });
    ctx.closePath();
    ctx.fill();
  }
  flare(1,"#ffac4b","#ff377c",16);
  flare(.92,"#fffac2","#ffdb54",9);
  flare(.8,"#ffffff","#ffffff",13);
  const map=new T.CanvasTexture(glow);
  map.colorSpace=T.SRGBColorSpace;
  const flash=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}));
  flash.renderOrder=2;
  const streaks=new T.InstancedMesh(new T.CylinderGeometry(.42,1,1,6),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}),36);
  streaks.frustumCulled=false;
  // Coloured from the start, or the first shot would rebuild its shader.
  streaks.setColorAt(0,new T.Color(1,1,1));
  streaks.count=0;
  flash.visible=streaks.visible=false;
  scene.add(streaks,flash);
  const up=new T.Vector3(0,1,0), pose=new T.Object3D();
  const gold=new T.Color(0xff9021), hot=new T.Color(0xfffee1);
  const rays=Array.from({length:9},()=>({axis:new T.Vector3()}));
  const origin=new T.Vector3(), right=new T.Vector3(), vertical=new T.Vector3();
  const towardViewer=new T.Vector3();
  let elapsed=1,count=0,length=0;
  function burst(start,end,camera,wide){
    elapsed=0;
    towardViewer.setFromMatrixColumn(camera.matrixWorld,2).normalize();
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
      flash.position.copy(tip).addScaledVector(towardViewer,.046);
      flash.scale.setScalar((count>1?.87:.59)*(1+elapsed*4));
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
      const tail=Math.min(head,length*(count>1?.25:.36),count>1?4.8:8)*(1-.8*elapsed/.145);
      // Start at the flash, then detach the streaks as the flare fades.
      const span=T.MathUtils.lerp(head,tail,T.MathUtils.smoothstep(elapsed,.016,.064));
      const width=(count>1?.012:.023)*(1+head*.055);
      pose.quaternion.setFromUnitVectors(up,axis);
      for(let j=0;j<2;j++){
        const size=j?width*.53:width;
        const len=j?span*.98:span;
        pose.position.copy(origin).addScaledVector(axis,head-len*.5);
        if(j)pose.position.addScaledVector(towardViewer,width*.46);
        pose.scale.set(size,len,size);
        pose.updateMatrix();
        streaks.setMatrixAt(streaks.count,pose.matrix);
        streaks.setColorAt(streaks.count++,j?hot:gold);
      }
    }
    streaks.instanceMatrix.needsUpdate=streaks.instanceColor.needsUpdate=true;
  }
  function dispose(){
    for(const obj of [flash,streaks]){
      obj.removeFromParent();
      obj.dispose?.();
      if(obj===streaks)obj.geometry.dispose();else map.dispose();
      obj.material.dispose();
    }
  }
  return {burst,update,dispose};
}
