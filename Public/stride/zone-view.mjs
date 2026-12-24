import * as T from "/vendor/three/three.module.min.js";
import {bay,course,trailX} from "./zone.mjs?v=140";
export function starfall(scene,world) {
  const root=new T.Group();scene.add(root);
  const turf=new T.PlaneGeometry(course.halfWidth*2,course.end-course.start,42,124).rotateX(-Math.PI/2).translate(0,0,course.center);
  const verts=turf.attributes.position, colors=[];
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),z=verts.getZ(i),y=world.heightAt(x,z);
    verts.setY(i,y);
    const patch=Math.sin(x*.21+z*.07)*Math.cos(z*.13-x*.05);
    const hue=new T.Color(0x4fd65f).lerp(new T.Color(0xb9dc3f),(z-course.start)/248).lerp(new T.Color(0x2fae5e),Math.max(0,patch)*.6)
      .lerp(new T.Color(0xf4cf86),T.MathUtils.smoothstep(1-Math.abs(x-trailX(z))/6.5,.05,.55)).multiplyScalar(.9+.07*Math.random()+.05*Math.cos(x*.75));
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
    ice=new T.MeshBasicMaterial({color:0x75ecff}),edge=new T.MeshBasicMaterial({color:0x8fd4ff,transparent:true,opacity:.045,depthWrite:false});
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
  // Land beyond the walls: it rolls down to the sea instead of ending in a cliff.
  {
    const X=course.halfWidth,edge=v=>[...Array(v)].map((_,i)=>(i/(v-1))),shore=new T.PlaneGeometry(1,1,31,60),p=shore.attributes.position,tint=[];
    const wide=[...edge(15).map(k=>-X-44*(1-k)**1.4),-X+.4,X-.4,...edge(15).map(k=>X+44*k**1.4)],long=[...edge(9).map(k=>course.start-40*(1-k)**1.3),...edge(45).slice(1,-1).map(k=>course.start+k*(course.end-course.start)),...edge(9).map(k=>course.end+40*k**1.3)];
    for(let j=0,n=0;j<=60;j++)for(let i=0;i<=31;i++,n++){
      const x=wide[i],z=long[Math.min(long.length-1,Math.round(j/60*(long.length-1)))],cx=Math.max(-X,Math.min(X,x)),cz=Math.max(course.start,Math.min(course.end,z)),d=Math.hypot(x-cx,z-cz);
      const h=world.heightAt(cx,cz),y=h-.45-(h+7)*Math.min(1,d/42)**1.7+1.6*Math.sin(x*.3+z*.17)*Math.min(1,d/12);
      // Under the course itself it drops away, so it never pokes through a dip.
      const under=!d&&Math.abs(x)<X&&z>course.start+1;
      p.setXYZ(n,x,under?-9:y,z);const c=new T.Color(0x5fcf62).lerp(new T.Color(0xf2d79c),T.MathUtils.smoothstep(4.5-y,0,4)).lerp(new T.Color(0x3fa455),.35*Math.random());tint.push(c.r,c.g,c.b);
    }
    const index=shore.index;for(let i=0;i<index.count;i+=3){const a=index.getX(i),b=index.getX(i+1);index.setX(i,b);index.setX(i+1,a)}
    shore.setAttribute("color",new T.Float32BufferAttribute(tint,3));shore.computeVertexNormals();
    root.add(new T.Mesh(shore,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})));
    const sea=new T.Mesh(new T.CircleGeometry(900,48).rotateX(-Math.PI/2).translate(0,-3,course.center),new T.MeshBasicMaterial({color:0x2aa9dd}));root.add(sea);
  }
  const batches=new Map(),spike=new T.ConeGeometry(1,1,7),gem=new T.OctahedronGeometry();
  function detail(shape,x,y,z,w,h,d,color){
    if(!batches.has(shape))batches.set(shape,[]);
    batches.get(shape).push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),new T.Color(color)]);
  }
  for(const side of [-1,1])for(let i=0;i<32;i++){
    const z=course.start+i*8, x=side*(57+10*Math.sin(i*34)), y=world.heightAt(side*41,z);
    const h=15+13*Math.sin(i*7+side);
    // Snow-capped peaks out at sea, behind the pines on the shore.
    const top=h+40+14*Math.sin(i*2.3),far=side*(118+26*Math.abs(Math.sin(i*5.1)));
    if(i%2===0){detail(spike,far,top/2-8,z,26,top,24,i%4?0x5b86b8:0x4d74a8);detail(spike,far,top*.86-8,z,7.6,top*.28,7,0xf4fbff)}
    if(i%5===0)detail(gem,x-side*8,y+3,z,1.3,3.6,1.3,z>60?0xffa35e:0x5cf2ff);
  }
  for(const s of world.solids){
    const x=(s.x0+s.x1)/2,z=(s.z0+s.z1)/2,y=s.y1,h=y-s.y0;
    if(["pine","stone","arch","cover"].includes(s.tag)){
      detail(cube,x,y-h/2,z,s.x1-s.x0,h,s.z1-s.z0,s.tag==="pine"?0x7a5236:s.tag==="stone"?0xa8977c:s.tag==="arch"?0xc4b190:0x9d9aa8);
      if(s.tag==="pine"){
        for(let j=0;j<3;j++){
          const r=h*(.38-.064*j);
          detail(spike,x,y+h*(j*.22-.31),z,r,h*.72,r,
            (z>80?[0xd4553a,0xf58534,0xffbf45]:[0x1c7a4a,0x2c9f55,0x55c468])[j]);
        }
      }else{
        const w=s.x1-s.x0+.16,d=s.z1-s.z0+.16;
        detail(cube,x,y-.23,z,w,.2,d,s.tag==="stone"?0xc9b48e:0xffd36e);
        if(s.tag==="arch"){
          detail(gem,x,y+2.4,z,1,2,1,0x48faff);
          for(const side of [-1,1])detail(cube,x+side*5,y,z,2.6,.7,2.7,0x2f7de0);
        }
      }
      continue;
    }

    const mesh=block((s.x0+s.x1)/2,(s.y0+s.y1)/2,(s.z0+s.z1)/2,s.x1-s.x0,s.y1-s.y0,s.z1-s.z0,
      s.tag==="gate"?barrier:s.tag==="boundary"?edge:s.color===0x1545c9?blue:ice);
    if(s.tag==="gate") gates.push({solid:s,mesh});
  }
  // Flowers, bushes and stones. Nothing here blocks a shot or a step.
  let grain=11;const roll=()=>(grain=grain*16807%2147483647)/2147483647,ball=new T.IcosahedronGeometry(1,0);
  for(let i=0;i<420;i++){
    const x=(roll()*2-1)*40,z=-64+roll()*224;if(Math.abs(x-trailX(z))<5)continue;const y=world.heightAt(x,z),k=roll();
    if(k<.62){const petal=[0xffffff,0xffd94d,0xff7fb0,0x9d8bff][i%4];for(let j=0;j<3;j++)detail(ball,x+roll()*1.4-.7,y+.17+roll()*.1,z+roll()*1.4-.7,.085,.07,.085,petal)}
    else if(k<.88)for(let j=0;j<6;j++){const tall=.35+roll()*.45;detail(spike,x+roll()*.8-.4,y+tall*.42,z+roll()*.8-.4,.09,tall,.09,z>80?[0xd99a3c,0xc4793a][j%2]:[0x3c9c48,0x67c24f][j%2])}
    else detail(ball,x,y+.05,z,.3+roll()*.4,.2+roll()*.2,.3+roll()*.3,0xb9b3a8);
  }
  // Pines on the shore, outside the walls.
  for(let i=0;i<150;i++){
    const side=i%2?1:-1,x=side*(course.halfWidth+4+roll()*17),z=course.start+roll()*248,d=Math.abs(x)-course.halfWidth,g=world.heightAt(side*course.halfWidth,z),y=g-.6-(g+7)*Math.min(1,d/42)**1.7,h=7+roll()*6;
    if(y<1)continue;detail(cube,x,y+h*.1,z,.5,h*.3,.5,0x6d4a33);for(let j=0;j<3;j++)detail(spike,x,y+h*(.3+j*.2),z,h*(.27-.06*j),h*.42,h*(.27-.06*j),(z>80?[0xc9573a,0xe98234,0xf5b445]:[0x1c7a4a,0x2c9f55,0x4fbb62])[j]);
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
  const storm=new T.Mesh(new T.CylinderGeometry(1,1,1,96,1,true).translate(0,.5,0),
    new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // A low curtain: bright where it meets the grass, gone before it hides the sky.
    fragmentShader:'uniform float time;varying vec2 v;void main(){float band=pow(.5+.5*cos(v.y*62.-time*2.4+2.*sin(v.x*56.+time*.4)),10.);float up=1.-smoothstep(.12,1.,v.y);float foot=exp(-v.y*26.);gl_FragColor=vec4(mix(vec3(.45,.24,1.),vec3(.8,.72,1.),max(band*.7,foot)),(.17+.16*band)*up+.3*foot);}'}));
  storm.visible=false;root.add(storm);
  const picture=document.createElement("canvas");picture.width=picture.height=1024;
  const g=picture.getContext("2d");g.fillStyle="#091337";g.fillRect(0,0,1024,1024);
  const k=1024/course.mapSize;
  g.translate(512,512);g.scale(-k,-k);g.translate(0,-course.center);
  g.fillStyle="#58b45c";g.fillRect(-course.halfWidth,course.start,course.halfWidth*2,course.end-course.start);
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
    zone(z){storm.visible=true;const high=26,r=Math.max(.05,z.r);storm.scale.set(r,high+14,r);storm.position.set(z.x,world.heightAt(z.x,Math.max(course.start,Math.min(course.end,z.z)))-9,z.z)},
    update(time){storm.material.uniforms.time.value=time}};
}
