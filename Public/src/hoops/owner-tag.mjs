// The OWNER tag that floats above the owner's head: an iced-out emerald plate with a crown, a light sweeping across it,
// a soft glow, a spinning halo ring and sparkles orbiting it. Everyone in the park sees it (checked against the owner key).
import * as THREE from '/vendor/three/three.module.min.js';

let GLOW=null,SPARK=null;
const soft=()=>GLOW||=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.35,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const star=()=>SPARK||=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);const gr=g.createRadialGradient(0,0,0,0,0,10);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,10,0,7);g.fill();g.fillStyle='#fff';for(const r of [0,Math.PI/2]){g.save();g.rotate(r);g.beginPath();g.moveTo(-30,0);g.lineTo(0,-2.2);g.lineTo(30,0);g.lineTo(0,2.2);g.fill();g.restore()}return new THREE.CanvasTexture(c)})();

function draw(g,w,h,t,name){g.clearRect(0,0,w,h);const x0=40,y0=30,pw=w-80,ph=h-70,r=ph/2;
 g.save();g.shadowColor='#2bff88';g.shadowBlur=34;
 // plate: deep emerald with a mint rim
 const bg=g.createLinearGradient(0,y0,0,y0+ph);bg.addColorStop(0,'#0f3d27');bg.addColorStop(.55,'#062216');bg.addColorStop(1,'#03130c');g.fillStyle=bg;g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.fill();g.restore();
 const rim=g.createLinearGradient(x0,0,x0+pw,0);rim.addColorStop(0,'#2bff88');rim.addColorStop(.5,'#e8fff3');rim.addColorStop(1,'#2bff88');g.lineWidth=6;g.strokeStyle=rim;g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.stroke();
 // pavé diamonds along the plate
 g.save();g.beginPath();g.roundRect(x0+6,y0+6,pw-12,ph-12,r-6);g.clip();for(let i=0;i<70;i++){const sx=x0+((i*53)%pw),sy=y0+8+((i*37)%(ph-16)),tw=.35+.65*Math.max(0,Math.sin(t*3+i*1.7));g.fillStyle=`rgba(200,255,225,${.08+.22*tw})`;g.beginPath();g.arc(sx,sy,1.6+tw*1.4,0,7);g.fill()}g.restore();
 // crown
 const cx=x0+r+4,cy=y0+ph/2;g.save();g.translate(cx,cy);g.scale(1.25,1.25);g.shadowColor='#2bff88';g.shadowBlur=18;const cg=g.createLinearGradient(0,-26,0,20);cg.addColorStop(0,'#ffffff');cg.addColorStop(1,'#7dffb6');g.fillStyle=cg;
 g.beginPath();g.moveTo(-26,16);g.lineTo(-30,-16);g.lineTo(-13,-2);g.lineTo(0,-24);g.lineTo(13,-2);g.lineTo(30,-16);g.lineTo(26,16);g.closePath();g.fill();g.fillStyle='#062216';for(const px of [-13,0,13]){g.beginPath();g.arc(px,7,3.4,0,7);g.fill()}g.restore();
 // OWNER
 g.save();g.font='italic 900 '+Math.round(ph*.62)+'px "Barlow Condensed",system-ui';g.textBaseline='middle';g.textAlign='left';const tx=cx+r+8,ty=y0+ph/2+(name?-ph*.1:3);
 const tg=g.createLinearGradient(0,y0,0,y0+ph);tg.addColorStop(0,'#ffffff');tg.addColorStop(.6,'#c8ffe0');tg.addColorStop(1,'#7dffb6');g.fillStyle=tg;g.shadowColor='#2bff88';g.shadowBlur=22;g.fillText('OWNER',tx,ty);g.shadowBlur=0;
 if(name){g.font='800 '+Math.round(ph*.2)+'px system-ui';g.fillStyle='rgba(200,255,225,.85)';g.fillText(name.toUpperCase().slice(0,16),tx+4,y0+ph*.84)}g.restore();
 // light sweep
 g.save();g.beginPath();g.roundRect(x0,y0,pw,ph,r);g.clip();const sx=x0+((t*.55)%1.6-.3)*pw,sw=g.createLinearGradient(sx-70,0,sx+70,0);sw.addColorStop(0,'rgba(255,255,255,0)');sw.addColorStop(.5,'rgba(255,255,255,.45)');sw.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=sw;g.translate(sx,0);g.transform(1,0,-.35,1,0,0);g.translate(-sx,0);g.fillRect(x0-80,y0,pw+160,ph);g.restore()}

export function makeOwnerTag(name=''){const group=new THREE.Group();
 const c=document.createElement('canvas');c.width=640;c.height=220;const g=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const plate=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false,fog:false}));plate.scale.set(2.2,.76,1);plate.renderOrder=5;group.add(plate);
 const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:soft(),color:0x2bff88,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glow.scale.set(3.4,1.6,1);glow.renderOrder=4;group.add(glow);
 // halo ring spinning above the head, under the plate
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.42,.022,8,48),new THREE.MeshBasicMaterial({color:0x7dffb6,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));ring.rotation.x=Math.PI/2;ring.position.y=-.55;group.add(ring);
 const sparks=[];for(let i=0;i<6;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:star(),color:i%2?0xffffff:0xc8ffe0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));s.scale.setScalar(.22);group.add(s);sparks.push(s)}
 let last=-1;
 return {group,tick(t){group.position.y=2.95+Math.sin(t*2.2)*.06;glow.material.opacity=.32+.18*Math.sin(t*3.1);const p=1+.035*Math.sin(t*3.1);plate.scale.set(2.2*p,.76*p,1);
   ring.rotation.z=t*1.6;ring.material.opacity=.55+.3*Math.sin(t*4);
   sparks.forEach((s,i)=>{const a=t*1.3+i/6*Math.PI*2;s.position.set(Math.cos(a)*1.2,Math.sin(a*2)*.18,Math.sin(a)*.35);const k=.5+.5*Math.sin(t*5+i*2);s.material.opacity=k;s.scale.setScalar(.12+.16*k)});
   // redraw the plate ~15 times a second for the shimmer
   if(t-last>.066){last=t;draw(g,c.width,c.height,t,name);tex.needsUpdate=true}},
  dispose(){group.parent?.remove(group);tex.dispose();plate.material.dispose();glow.material.dispose();ring.geometry.dispose();ring.material.dispose();for(const s of sparks)s.material.dispose()}}}
