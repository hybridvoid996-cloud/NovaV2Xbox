// The Nova Locker: a stall in the plaza where you equip and buy everything without leaving the park,
// by the practice hoop on the way to the casino (previews play on that hoop), plus animated billboards around the park promoting shop items.
import * as THREE from '/vendor/three/three.module.min.js';
import {tier} from './perf.mjs?v=15';
// redrawing a canvas and sending it to the graphics card is slow on laptops: only boards on screen are redrawn,
// and on weaker computers one board at a time and without the blurred glow
let rr=0;const LITE=tier()!=="high",FR=new THREE.Frustum(),PM=new THREE.Matrix4(),BS=new THREE.Sphere();

const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,...o});
const glow=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});
function canvasTex(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return {c,g:c.getContext('2d'),t}}
const fmt=n=>Number(n||0).toLocaleString();

export function buildLocker(scene,park,{promos=[],pos=[-47,10],rot=Math.PI/2,view=null}={}){
 const g=new THREE.Group();g.position.set(pos[0],0,pos[1]);g.rotation.y=rot;scene.add(g);   // the stall's open side is its local +X
 // ---- stall: back wall, side walls, counter, canopy with a neon sign ----
 const wallM=std(0x1b1d27),trim=glow(0x6d4cff),trim2=glow(0xff3dd6);
 const back=new THREE.Mesh(new THREE.BoxGeometry(.3,3.4,5.6),wallM);back.position.set(-1.4,1.7,0);g.add(back);
 for(const s of [-1,1]){const w=new THREE.Mesh(new THREE.BoxGeometry(2.6,3.4,.25),wallM);w.position.set(-.2,1.7,s*2.75);g.add(w);
  const strip=new THREE.Mesh(new THREE.BoxGeometry(.06,3.2,.06),s>0?trim:trim2);strip.position.set(1.12,1.7,s*2.88);g.add(strip)}
 const counter=new THREE.Mesh(new THREE.BoxGeometry(.8,1.05,3.4),std(0x262935,{metalness:.4,roughness:.35}));counter.position.set(.55,.52,0);g.add(counter);
 const counterGlow=new THREE.Mesh(new THREE.BoxGeometry(.04,.06,3.4),trim);counterGlow.position.set(.97,1.02,0);g.add(counterGlow);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(3.4,.22,6.2),std(0x15161d));roof.position.set(-.1,3.5,0);g.add(roof);
 const roofEdge=new THREE.Mesh(new THREE.BoxGeometry(.05,.08,6.2),trim2);roofEdge.position.set(1.62,3.4,0);g.add(roofEdge);
 // the sign: "NOVA LOCKER" with a light that sweeps across it
 const S=canvasTex(1024,256),sign=new THREE.Mesh(new THREE.PlaneGeometry(5.4,1.35),new THREE.MeshBasicMaterial({map:S.t,transparent:true}));sign.position.set(1.66,4.25,0);sign.rotation.y=Math.PI/2;g.add(sign);
 function drawSign(t){const x=S.g;x.clearRect(0,0,1024,256);x.fillStyle='rgba(10,10,18,.92)';x.beginPath();x.roundRect(8,8,1008,240,28);x.fill();x.lineWidth=6;x.strokeStyle='#6d4cff';x.stroke();
  x.font='italic 900 150px "Barlow Condensed",system-ui';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#ff3dd6';x.shadowBlur=LITE?0:30;x.fillStyle='#ffffff';x.fillText('NOVA LOCKER',512,124);x.shadowBlur=0;
  const sx=((t*.35)%1.6-.3)*1024,gr=x.createLinearGradient(sx-120,0,sx+120,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');x.globalCompositeOperation='source-atop';x.fillStyle=gr;x.fillRect(0,0,1024,256);x.globalCompositeOperation='source-over';S.t.needsUpdate=true}
 // back wall screen: cycles through what's in the shop
 const W2={...canvasTex(512,512),i:7},screen=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.6),new THREE.MeshBasicMaterial({map:W2.t}));screen.position.set(-1.24,1.95,0);screen.rotation.y=Math.PI/2;g.add(screen);
 // hologram on the counter: a spinning ring and a floating jersey-shaped card
 const holo=new THREE.Group();holo.position.set(.55,1.7,0);g.add(holo);
 const rings=[0,1,2].map(i=>{const m=new THREE.Mesh(new THREE.TorusGeometry(.42+i*.12,.012,6,48),glow(i%2?0xff3dd6:0x3ce0ff,{transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));holo.add(m);return m});
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,1.4,24,1,true),glow(0x6d4cff,{transparent:true,opacity:.15,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));beam.position.y=-.1;holo.add(beam);
 const sparks=new THREE.Points(new THREE.BufferGeometry(),new THREE.PointsMaterial({size:.05,color:0xc9a6ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));{const n=60,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,r=Math.random()*.5;p.set([Math.cos(a)*r,Math.random()*1.3-.7,Math.sin(a)*r],i*3)}sparks.geometry.setAttribute('position',new THREE.BufferAttribute(p,3))}holo.add(sparks);
 // stand-here ring in front of the counter
 const spot=new THREE.Vector3(2.9,0,0),ring=new THREE.Mesh(new THREE.RingGeometry(.55,.7,48),glow(0xc9a6ff,{transparent:true,opacity:.9,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(spot.x,.03,0);g.add(ring);
 const disc=new THREE.Mesh(new THREE.CircleGeometry(.55,48),glow(0xc9a6ff,{transparent:true,opacity:.18}));disc.rotation.x=-Math.PI/2;disc.position.set(spot.x,.025,0);g.add(disc);
 // collision so you can't walk through the stall or the hoop pole
 g.updateMatrixWorld(true);for(const z of [0,1.8,-1.8]){const w=g.localToWorld(new THREE.Vector3(-.3,0,z));park.addCircle(w.x,w.z,z?1.4:2.2)}
 const world=g.localToWorld(spot.clone());
 // ---- promo billboards: big boards on poles around the park ----
 // on the lawns around Nova Square, facing the middle
 const boards=[[21.9,21.9,-3*Math.PI/4],[-21.9,21.9,3*Math.PI/4],[21.9,-21.9,-Math.PI/4],[-44,24,3*Math.PI/4]].map(([x,z,ry],i)=>billboard(scene,park,x,z,ry,i));
 const BUN=promos.filter(p=>p.bundle);let still=false,stillK=-1;let pi=0,tScreen=0,tBoard=0;const show=new Map();
 function drawPromo(B,p,t){const x=B.g,w=B.c.width,h=B.c.height,[c1,c2,c3]=p.colors;x.save();
  const bg=x.createLinearGradient(0,0,w,h);bg.addColorStop(0,shade(c1,.18));bg.addColorStop(1,'#07080c');x.fillStyle=bg;x.fillRect(0,0,w,h);
  // art: rotating rays and a glowing orb in the item's colours
  const ox=w*.78,oy=h*.5,R=h*.42;x.translate(ox,oy);x.rotate(t*.4);for(let i=0;i<14;i++){x.rotate(Math.PI*2/14);x.fillStyle=i%2?hexA(c2,.16):hexA(c1,.12);x.beginPath();x.moveTo(0,0);x.lineTo(R*1.6,-R*.14);x.lineTo(R*1.6,R*.14);x.fill()}x.setTransform(1,0,0,1,0,0);
  const og=x.createRadialGradient(ox,oy,0,ox,oy,R);og.addColorStop(0,'#ffffff');og.addColorStop(.25,c1);og.addColorStop(.6,hexA(c2,.5));og.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=og;x.beginPath();x.arc(ox,oy,R*(1+.05*Math.sin(t*3)),0,Math.PI*2);x.fill();
  for(let i=0;i<26;i++){const a=i*2.4+t*(.6+i%3*.2),r=R*(.6+((i*37)%50)/60),sx=ox+Math.cos(a)*r,sy=oy+Math.sin(a)*r*.8,s=1.5+(i%4);x.fillStyle=i%2?c3:'#fff';x.globalAlpha=.5+.5*Math.sin(t*4+i);x.fillRect(sx,sy,s,s)}x.globalAlpha=1;
  // words
  x.textBaseline='alphabetic';x.textAlign='left';x.fillStyle=p.tierColor;x.font='800 '+Math.round(h*.085)+'px system-ui';x.fillText((p.kicker||p.tier).toUpperCase(),w*.05,h*.2);
  x.fillStyle='#fff';x.font='italic 900 '+Math.round(h*.2)+'px "Barlow Condensed",system-ui';x.shadowColor=c1;x.shadowBlur=LITE?0:18;fitText(x,p.name.toUpperCase(),w*.05,h*.44,w*.58);x.shadowBlur=0;
  x.fillStyle='rgba(255,255,255,.75)';x.font='600 '+Math.round(h*.065)+'px system-ui';wrap(x,p.desc,w*.05,h*.57,w*.56,h*.08,2);
  if(p.price){x.fillStyle='#ffffff';x.font='900 '+Math.round(h*.1)+'px system-ui';x.fillText(fmt(p.price)+' coins',w*.05,h*.86)}
  x.fillStyle=hexA('#000000',.55);x.fillRect(0,h*.91,w,h*.09);x.fillStyle='#c9a6ff';x.font='800 '+Math.round(h*.055)+'px system-ui';x.fillText(p.where||'GET IT AT THE NOVA LOCKER  ·  PLAZA  ·  PRESS E',w*.05,h*.975);
  // light sweep
  const sx=((t*.25+B.i*.3)%1.8-.4)*w,gr=x.createLinearGradient(sx-w*.12,0,sx+w*.12,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.12)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,w,h);x.restore();B.t.needsUpdate=true}
 return {stations:[{kind:'locker',world,ring,title:'Nova Locker',mesh:g}],group:g,
  // where the camera should look when the locker opens
  // camera spot while the drawer is open: stall and practice hoop on the left of the screen
  view:view||{pos:g.localToWorld(new THREE.Vector3(9,4.5,-6)),look:g.localToWorld(new THREE.Vector3(0,2.2,4))},
  tick(t,dt,cam,camera){for(const [i,m] of rings.entries()){m.rotation.x=Math.PI/2+Math.sin(t*.8+i)*.5;m.rotation.y=t*(1+i*.4)}sparks.rotation.y=t*.6;ring.material.opacity=.55+.4*Math.sin(t*3);
   tScreen-=dt;tBoard-=dt;if(tBoard<=0){tBoard=LITE?.12:.15;
    let vis=()=>true;if(camera){camera.updateMatrixWorld();PM.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);FR.setFromProjectionMatrix(PM);vis=o=>{o.updateMatrixWorld();BS.set(new THREE.Vector3().setFromMatrixPosition(o.matrixWorld),7);return FR.intersectsSphere(BS)}}
    // each billboard shows a different promo; they move on every 7 s
    const k=Math.floor(t/7),jobs=[];if(still&&k===stillK)return;if(vis(sign))jobs.push(()=>drawSign(t));
    for(const B of boards){if(cam&&B.g0.position.distanceTo(cam)>80)continue;if(!vis(B.g0))continue;const p=B.i===0&&BUN.length?BUN[k%BUN.length]:promos[(k+B.i*3)%Math.max(1,promos.length)];if(p)jobs.push(()=>drawPromo(B,p,t))}
    if(promos.length&&vis(g))jobs.push(()=>drawPromo(W2,promos[(k*2+1)%promos.length],t));
    if(still){stillK=k;for(const j of jobs)j()}else if(LITE){if(jobs.length)jobs[(rr++)%jobs.length]()}else for(const j of jobs)j()}},
  // still: draw each board once per promo (every 7 s) instead of animating it
  setStill(v){if(still!==!!v){still=!!v;stillK=-1}}}}

function billboard(scene,park,x,z,ry,i){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 const poleM=std(0x2b2e36,{metalness:.7,roughness:.35});for(const s of [-1,1]){const p=new THREE.Mesh(new THREE.CylinderGeometry(.14,.18,6,10),poleM);p.position.set(s*3,3,0);g.add(p);park.addCircle(x+Math.cos(ry)*s*3,z-Math.sin(ry)*s*3,.25)}
 const frame=new THREE.Mesh(new THREE.BoxGeometry(10.4,5.4,.3),std(0x15161d));frame.position.set(0,8.6,-.1);g.add(frame);
 const B={...canvasTex(640,320),i,g0:g};const face=new THREE.Mesh(new THREE.PlaneGeometry(10,5),new THREE.MeshBasicMaterial({map:B.t,fog:false}));face.position.set(0,8.6,.06);g.add(face);
 const edge=new THREE.Mesh(new THREE.BoxGeometry(10.5,.08,.08),glow(i%2?0xff3dd6:0x6d4cff));edge.position.set(0,11.33,.1);g.add(edge);const edge2=edge.clone();edge2.position.y=5.87;g.add(edge2);
 return B}
// small canvas helpers
function hexA(h,a){const n=parseInt(h.slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')'}
function shade(h,k){const n=parseInt(h.slice(1),16);return 'rgb('+Math.round((n>>16&255)*k)+','+Math.round((n>>8&255)*k)+','+Math.round((n&255)*k)+')'}
function fitText(x,s,px,py,max){let size=parseInt(x.font.match(/(\d+)px/)[1]);while(x.measureText(s).width>max&&size>20){size-=4;x.font=x.font.replace(/\d+px/,size+'px')}x.fillText(s,px,py)}
function wrap(x,s,px,py,max,lh,lines){const words=String(s).split(' ');let line='',n=0;for(const w of words){const t=line?line+' '+w:w;if(x.measureText(t).width>max&&line){x.fillText(line,px,py+n*lh);line=w;if(++n>=lines)return}else line=t}if(line&&n<lines)x.fillText(line,px,py+n*lh)}
