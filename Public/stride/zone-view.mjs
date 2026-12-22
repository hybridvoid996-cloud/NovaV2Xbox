import * as T from "/vendor/three/three.module.min.js";
import {bay,course,trailX} from "./zone.mjs?v=120";
export function starfall(scene,world) {
  const root=new T.Group();scene.add(root);
  const turf=new T.PlaneGeometry(course.halfWidth*2,course.end-course.start,21,62).rotateX(-Math.PI/2).translate(0,0,course.center);
  const verts=turf.attributes.position, colors=[];
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),z=verts.getZ(i),y=world.heightAt(x,z);
    verts.setY(i,y);
    const hue=new T.Color(0x32c983).lerp(new T.Color(0xd5de43),(z-course.start)/248)
      .lerp(new T.Color(0xffbf67),Math.max(0,1-Math.abs(x-trailX(z))/6)).multiplyScalar(.74+.2*Math.random()+.06*Math.cos(x*.75));
    colors.push(hue.r,hue.g,hue.b);
  }
  turf.setAttribute("color",new T.Float32BufferAttribute(colors,3));turf.computeVertexNormals();
  const canvas=document.createElement("canvas");canvas.width=canvas.height=512;
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#c4df9c";ctx.fillRect(0,0,512,512);
  for(let i=0;i<34000;i++){
    ctx.fillStyle=i%2?"#53772a33":"#f2ff9977";
    ctx.fillRect(Math.random()*512,Math.random()*512,1.2,1+Math.random()*5);
  }
  const grass=new T.CanvasTexture(canvas);
  grass.wrapS=grass.wrapT=T.RepeatWrapping;grass.repeat.set(10.5,31);grass.anisotropy=4;
  const lawn=new T.Mesh(turf,new T.MeshLambertMaterial({map:grass,vertexColors:true}));
  lawn.receiveShadow=true;root.add(lawn);
  const cube=new T.BoxGeometry(),blue=new T.MeshStandardMaterial({color:0x1646ca,roughness:.6}),
    ice=new T.MeshBasicMaterial({color:0x75ecff}),edge=new T.MeshBasicMaterial({color:0x449fff,transparent:true,opacity:.09,depthWrite:false});
  function block(x,y,z,w,h,d,m){
    const o=new T.Mesh(cube,m);o.scale.set(w,h,d);o.position.set(x,y,z);root.add(o);return o;
  }
  const gates=[];
  const glass=document.createElement("canvas");glass.width=512;glass.height=384;
  const paint=glass.getContext("2d");
  const glow=paint.createLinearGradient(0,0,0,384);
  glow.addColorStop(0,"#1f82ffe0");glow.addColorStop(.52,"#1696f857");glow.addColorStop(1,"#2aeaffdf");
  paint.fillStyle=glow;paint.fillRect(0,0,512,384);
  paint.strokeStyle="#bcffff66";paint.lineWidth=2;
  for(let x=0;x<512;x+=64)for(let y=0;y<384;y+=64)paint.strokeRect(x,y,64,64);
  paint.strokeStyle="#dffeff";paint.lineWidth=6;paint.strokeRect(2,2,508,380);
  const grid=new T.CanvasTexture(glass);grid.colorSpace=T.SRGBColorSpace;
  const barrier=new T.MeshBasicMaterial({map:grid,transparent:true,depthWrite:false});
  const batches=new Map(),spike=new T.ConeGeometry(1,1,7),gem=new T.OctahedronGeometry();
  function detail(shape,x,y,z,w,h,d,color){
    if(!batches.has(shape))batches.set(shape,[]);
    batches.get(shape).push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),new T.Color(color)]);
  }
  for(const side of [-1,1])for(let i=0;i<32;i++){
    const z=course.start+i*8, x=side*(57+10*Math.sin(i*34)), y=world.heightAt(side*41,z);
    const h=15+13*Math.sin(i*7+side);
    detail(spike,x+side*10,y-6,z,12,h+22,14,i%2?0x383479:0x525290);
    if(i%3===0)detail(gem,x,y+h,z,2,6,2,z>60?0xff9761:0x51faff);
  }
  for(const s of world.solids){
    const x=(s.x0+s.x1)/2,z=(s.z0+s.z1)/2,y=s.y1,h=y-s.y0;
    if(["pine","stone","arch","cover"].includes(s.tag)){
      detail(cube,x,y-h/2,z,s.x1-s.x0,h,s.z1-s.z0,s.color);
      if(s.tag==="pine"){
        for(let j=0;j<3;j++){
          const r=h*(.38-.064*j);
          detail(spike,x,y+h*(j*.22-.31),z,r,h*.72,r,
            (z>80?[0xc34e39,0xf47832,0xffb638]:[0x085164,0x038581,0x28b799])[j]);
        }
      }else{
        const w=s.x1-s.x0+.16,d=s.z1-s.z0+.16;
        detail(cube,x,y-.23,z,w,.17,d,0xffcf65);
        if(s.tag==="arch"){
          detail(gem,x,y+2.4,z,1,2,1,0x48faff);
          for(const side of [-1,1])detail(cube,x+side*5,y,z,2.6,.7,2.7,0x504379);
        }
      }
      continue;
    }

    const mesh=block((s.x0+s.x1)/2,(s.y0+s.y1)/2,(s.z0+s.z1)/2,s.x1-s.x0,s.y1-s.y0,s.z1-s.z0,
      s.tag==="gate"?barrier:s.tag==="boundary"?edge:s.color===0x1545c9?blue:ice);
    if(s.tag==="gate") gates.push({solid:s,mesh});
  }
  for(const [shape,list] of batches){
    const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial({flatShading:true}),list.length);
    list.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
    root.add(mesh);
  }
  for(let i=0;i<10;i++){
    const {x,y,z,upper}=bay(i);
    block(x,y+.015,z,3.84,.03,8,blue);
    for(const dx of [-1.8,1.8]){
      block(x+dx,y+.04,z,.045,.04,8,ice);
      block(x+dx,y+2.96,z,.06,.06,8,ice);
    }
    for(const side of [-1,1]){
      for(const h of [.32,2.68]) block(x+side*1.89,y+h,z,.065,.1,8,ice);
      for(const dz of [-3,-1,1,3])block(x+side*1.88,y+1.5,z+dz,.07,2.2,.06,ice);
    }
    for(const dz of [-2,2]){
      if(upper){
      const roof=new T.Mesh(new T.ConeGeometry(2.8,1.45,4),blue);
      roof.rotation.y=Math.PI/4;roof.position.set(x,y+3.94,z+dz);root.add(roof);
      }
      for(const side of [-1,1])block(x+.31*side,y+.046,z+dz,.11,.025,.87,ice).rotation.y=-side*.82;
    }
    const c=document.createElement("canvas");c.width=512;c.height=128;
    const g=c.getContext("2d");g.fillStyle="#112e87";g.fillRect(0,0,512,128);
    g.fillStyle="#9cfaff";g.font="italic 900 92px Arial";g.textAlign="center";g.fillText("NOVA  "+String(i+1).padStart(2,"0"),256,96);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
    const sign=new T.Mesh(new T.PlaneGeometry(3,.75),new T.MeshBasicMaterial({map}));
    sign.position.set(x,y+1.7,-79.98);root.add(sign);
  }
  const storm=new T.Mesh(new T.CylinderGeometry(1,1,160,96,1,true),
    new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform float time;varying vec2 v;void main(){float band=pow(.5+.5*cos(v.y*470.-time*4.+sin(v.x*87.)),8.);gl_FragColor=vec4(.41+.37*band,.16+.52*band,1.,.22+.24*band);}'}));
  storm.visible=false;root.add(storm);
  const picture=document.createElement("canvas");picture.width=picture.height=1024;
  const g=picture.getContext("2d");g.fillStyle="#091337";g.fillRect(0,0,1024,1024);
  const k=1024/course.mapSize;
  g.translate(512,512);g.scale(-k,-k);g.translate(0,-course.center);
  g.fillStyle="#479757";g.fillRect(-course.halfWidth,course.start,course.halfWidth*2,course.end-course.start);
  g.beginPath();
  for(let z=course.start;z<=course.end;z++)g.lineTo(trailX(z),z);
  g.strokeStyle="#d6bd72";g.lineWidth=5;g.stroke();
  for(const s of world.solids){
    if(s.tag==="pine"){g.fillStyle=s.z0>80?"#ff9834":"#105648";g.fillRect(s.x0-1,s.z0-1,3,3)}
    if(["arch","cover"].includes(s.tag)){g.fillStyle="#cac4ef";g.fillRect(s.x0,s.z0,s.x1-s.x0,s.z1-s.z0)}
  }
  g.fillStyle="#3154e6";g.fillRect(-10,-80,20,8);
  return {picture,
    gates(open,elapsed=0){
      if(!open)storm.visible=false;
      for(const {solid,mesh} of gates){
        solid.open=open;
        mesh.scale.y=(solid.y1-solid.y0)*(open?Math.max(0,1-elapsed*4):1);
        mesh.visible=mesh.scale.y>0;
        mesh.position.y=solid.y0+mesh.scale.y/2;
      }
    },trunks:{near:[]},liner:new T.Group(),stock(){},quality(){},
    zone(z){storm.visible=true;storm.scale.set(Math.max(.05,z.r),1,Math.max(.05,z.r));storm.position.set(z.x,70,z.z)},
    update(time){storm.material.uniforms.time.value=time}};
}
