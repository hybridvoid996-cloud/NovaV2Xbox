// The Nova Shop: a crate stall in the plaza next to the Nova Locker. Shelves of glowing crates, a big crate
// on the counter that bobs and turns, and a stand-here ring. Opening a crate (crates-ui.mjs) makes the
// counter crate rattle and burst. Station kind 'shop'.
import * as THREE from '/vendor/three/three.module.min.js';
import {CRATES} from './fx-list2.mjs?v=12';

const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,metalness:.15,...o});
const glow=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');draw(g,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return {c,g,t}}
// one face of a crate: dark panel, glowing rim, cross straps and an emblem
function crateFace([c1,c2,c3],emblem){return canvasTex(256,256,(g,w,h)=>{g.fillStyle=c3;g.fillRect(0,0,w,h);const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(0,'rgba(255,255,255,.12)');gr.addColorStop(1,'rgba(0,0,0,.25)');g.fillStyle=gr;g.fillRect(0,0,w,h);
 g.strokeStyle=c1;g.lineWidth=18;g.strokeRect(9,9,w-18,h-18);g.globalAlpha=.55;g.lineWidth=14;g.beginPath();g.moveTo(20,20);g.lineTo(w-20,h-20);g.moveTo(w-20,20);g.lineTo(20,h-20);g.stroke();g.globalAlpha=1;
 const rg=g.createRadialGradient(w/2,h/2,4,w/2,h/2,60);rg.addColorStop(0,'#ffffff');rg.addColorStop(.35,c2);rg.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=rg;g.beginPath();g.arc(w/2,h/2,60,0,7);g.fill();
 g.fillStyle=c3;g.font='900 64px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(emblem,w/2,h/2+3)}).t}
function crateMesh(c,size){const cols=c[5],face=crateFace(cols,c[1][0]),top=crateFace(cols,'★');const mats=[face,top].map(t=>new THREE.MeshStandardMaterial({map:t,roughness:.4,metalness:.25,emissive:new THREE.Color(cols[0]),emissiveIntensity:.18,emissiveMap:t}));
 const m=new THREE.Mesh(crateBox(size),mats);m.castShadow=true;const halo=new THREE.Sprite(new THREE.SpriteMaterial({color:cols[0],transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false,map:softTex()}));halo.scale.setScalar(size*2.6);m.add(halo);return m}
// a box whose four sides and bottom are one draw (the side picture) and whose top is another: 2 draws per crate, not 6
function crateBox(size){const g=new THREE.BoxGeometry(size,size,size),idx=g.index.array,out=[],top=[];for(const gr of g.groups)(gr.materialIndex===2?top:out).push(...idx.slice(gr.start,gr.start+gr.count));
 g.setIndex([...out,...top]);g.clearGroups();g.addGroup(0,out.length,0);g.addGroup(out.length,top.length,1);return g}
let SOFT=null;function softTex(){if(SOFT)return SOFT;SOFT=canvasTex(64,64,(g,w,h)=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,w,h)}).t;return SOFT}

export function buildShop(scene,park,{pos=[-67.6,12.2],rot=Math.PI/2}={}){
 const g=new THREE.Group();g.position.set(pos[0],0,pos[1]);g.rotation.y=rot;scene.add(g);   // open side is local +X
 const wallM=std(0x161a24),trim=glow(0x3ce0ff),trim2=glow(0x38ff7a);
 const back=new THREE.Mesh(new THREE.BoxGeometry(.3,3.4,5.6),wallM);back.position.set(-1.4,1.7,0);g.add(back);
 for(const s of [-1,1]){const w=new THREE.Mesh(new THREE.BoxGeometry(2.6,3.4,.25),wallM);w.position.set(-.2,1.7,s*2.75);g.add(w);const strip=new THREE.Mesh(new THREE.BoxGeometry(.06,3.2,.06),s>0?trim:trim2);strip.position.set(1.12,1.7,s*2.88);g.add(strip)}
 const counter=new THREE.Mesh(new THREE.BoxGeometry(.8,1.05,3.4),std(0x222833,{metalness:.4,roughness:.35}));counter.position.set(.55,.52,0);g.add(counter);
 const cg=new THREE.Mesh(new THREE.BoxGeometry(.04,.06,3.4),trim);cg.position.set(.97,1.02,0);g.add(cg);
 const roof=new THREE.Mesh(new THREE.BoxGeometry(3.4,.22,6.2),std(0x12151c));roof.position.set(-.1,3.5,0);g.add(roof);const re=new THREE.Mesh(new THREE.BoxGeometry(.05,.08,6.2),trim2);re.position.set(1.62,3.4,0);g.add(re);
 // sign
 const S=canvasTex(1024,256,()=>{}),sign=new THREE.Mesh(new THREE.PlaneGeometry(5.4,1.35),new THREE.MeshBasicMaterial({map:S.t,transparent:true}));sign.position.set(1.66,4.25,0);sign.rotation.y=Math.PI/2;g.add(sign);
 function drawSign(t){const x=S.g;x.clearRect(0,0,1024,256);x.fillStyle='rgba(8,12,18,.92)';x.beginPath();x.roundRect(8,8,1008,240,28);x.fill();x.lineWidth=6;x.strokeStyle='#3ce0ff';x.stroke();
  x.font='italic 900 150px "Barlow Condensed",system-ui';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#38ff7a';x.shadowBlur=still?0:30;x.fillStyle='#ffffff';x.fillText('NOVA SHOP',512,124);x.shadowBlur=0;
  if(!still){const sx=((t*.35+.5)%1.6-.3)*1024,gr=x.createLinearGradient(sx-120,0,sx+120,0);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.35)');gr.addColorStop(1,'rgba(255,255,255,0)');x.globalCompositeOperation='source-atop';x.fillStyle=gr;x.fillRect(0,0,1024,256);x.globalCompositeOperation='source-over'}S.t.needsUpdate=true}
 // shelves of crates on the back wall
 const shelfM=std(0x2a3040,{metalness:.5,roughness:.3}),crates=[];
 for(const [row,y] of [[0,1.05],[1,2.15]]){const sh=new THREE.Mesh(new THREE.BoxGeometry(.7,.08,4.6),shelfM);sh.position.set(-1,y-.04,0);g.add(sh);const lg=new THREE.Mesh(new THREE.BoxGeometry(.02,.03,4.6),trim);lg.position.set(-.64,y-.02,0);g.add(lg);
  for(let i=0;i<3;i++){const c=CRATES[row*3+i];if(!c)continue;const m=crateMesh(c,.62);m.position.set(-1,y+.34,(i-1)*1.45);m.rotation.y=.4;m.userData.ph=row*3+i;g.add(m);crates.push(m)}}
 // the big crate on the counter
 const hero=crateMesh(CRATES[CRATES.length-1],.75);hero.position.set(.55,1.65,0);g.add(hero);let heroIdx=CRATES.length-1,heroT=0,shake=0;
 const ringH=new THREE.Mesh(new THREE.TorusGeometry(.62,.02,8,48),glow(0x3ce0ff,{transparent:true,opacity:.8,blending:THREE.AdditiveBlending,depthWrite:false}));ringH.rotation.x=Math.PI/2;ringH.position.set(.55,1.1,0);g.add(ringH);
 // stand-here ring
 const spot=new THREE.Vector3(2.9,0,0),ring=new THREE.Mesh(new THREE.RingGeometry(.55,.7,48),glow(0x7dd8ff,{transparent:true,opacity:.9,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(spot.x,.03,0);g.add(ring);
 const disc=new THREE.Mesh(new THREE.CircleGeometry(.55,48),glow(0x7dd8ff,{transparent:true,opacity:.18}));disc.rotation.x=-Math.PI/2;disc.position.set(spot.x,.025,0);g.add(disc);
 g.updateMatrixWorld(true);for(const z of [0,1.8,-1.8]){const w=g.localToWorld(new THREE.Vector3(-.3,0,z));park.addCircle(w.x,w.z,z?1.4:2.2)}
 const world=g.localToWorld(spot.clone());let tSign=0,still=false,drawn=false;const signW=new THREE.Vector3();
 return {group:g,stations:[{kind:'shop',world,ring,title:'Nova Shop',mesh:g}],
  view:{pos:g.localToWorld(new THREE.Vector3(9,4.5,-6)),look:g.localToWorld(new THREE.Vector3(0,2.2,4))},
  // a crate is being opened: the counter crate becomes that crate and rattles
  opening(crateId){const i=CRATES.findIndex(c=>c[0]===crateId);if(i>=0&&i!==heroIdx){const old=hero.material,nm=crateMesh(CRATES[i],.75);hero.material=nm.material;nm.geometry.dispose();nm.children[0].material.dispose();heroIdx=i;for(const m of old){m.map?.dispose?.();m.dispose()}}shake=1.6},
  setStill(v){if(still!==!!v){still=!!v;drawn=false}},
  heroWorld:()=>hero.getWorldPosition(new THREE.Vector3()),
  // the sign is a 1024x256 canvas sent to the graphics card each redraw: only animate it while someone is close
  // enough to see it, and on weaker computers (still) draw it once and leave it
  tick(t,dt,cam){tSign-=dt;if(tSign<=0){tSign=.15;if(still){if(!drawn){drawn=true;drawSign(0)}}else{if(cam)sign.getWorldPosition(signW);if(!cam||signW.distanceTo(cam)<45||!drawn){drawn=true;drawSign(t)}}}ring.material.opacity=.55+.4*Math.sin(t*3);
   for(const m of crates){m.rotation.y=.4+Math.sin(t*.8+m.userData.ph)*.25;m.position.y+=Math.sin(t*2+m.userData.ph)*.0008}
   heroT+=dt;shake=Math.max(0,shake-dt);const s=shake>0?Math.sin(t*60)*.06*Math.min(1,shake):0;hero.position.y=1.65+Math.sin(heroT*1.6)*.06;hero.rotation.set(s,heroT*.7,s*.6);ringH.rotation.z=t;ringH.scale.setScalar(1+Math.sin(t*2)*.05)}}}
