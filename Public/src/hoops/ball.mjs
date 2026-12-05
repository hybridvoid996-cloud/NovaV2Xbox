// Basketball: textured sphere (pebbled leather + black seams) and simple physics against floor, rim and backboard.
import * as THREE from '/vendor/three/three.module.min.js';
import {COURT,RIM_X} from './arena.mjs';

export const BALL_R=.12;
const G=-9.81;

// every ball looks the same, so they share one painted texture set
let BT=null;const ballTextures=()=>BT||=(t=>{t.map.userData.shared=t.bump.userData.shared=true;return t})(paintBall());
function paintBall(){
 const w=1024,h=512,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 g.fillStyle='#d8621f';g.fillRect(0,0,w,h);
 // leather tone variation
 for(let i=0;i<9000;i++){g.fillStyle=`rgba(${Math.random()<.5?'120,40,8':'255,160,90'},${.05+Math.random()*.06})`;g.fillRect(Math.random()*w,Math.random()*h,2,2)}
 // seams on the equirect map: equator, one meridian pair, and two curved seams
 g.strokeStyle='#161010';g.lineWidth=7;const seam=f=>{g.beginPath();for(let x=0;x<=w;x+=4){const y=f(x);x?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()};
 seam(()=>h/2);for(const x0 of [w/4,w*3/4]){g.beginPath();g.moveTo(x0,0);g.lineTo(x0,h);g.stroke()}
 seam(x=>h/2+Math.sin(x/w*Math.PI*2)*h*.32);seam(x=>h/2-Math.sin(x/w*Math.PI*2)*h*.32);
 const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
 // pebble bump
 const b=document.createElement('canvas');b.width=w;b.height=h;const bg=b.getContext('2d');bg.fillStyle='#808080';bg.fillRect(0,0,w,h);
 for(let i=0;i<26000;i++){const v=150+Math.random()*100|0;bg.fillStyle=`rgb(${v},${v},${v})`;bg.beginPath();bg.arc(Math.random()*w,Math.random()*h,1.4,0,7);bg.fill()}
 bg.drawImage(c,0,0);bg.globalCompositeOperation='multiply';bg.fillStyle='#888';bg.fillRect(0,0,w,h);
 const bump=new THREE.CanvasTexture(b);return {map,bump}}

export function createBall(scene){
 const {map,bump}=ballTextures();
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(BALL_R,48,32),new THREE.MeshPhysicalMaterial({map,bumpMap:bump,bumpScale:.6,roughness:.62,clearcoat:.15,clearcoatRoughness:.6}));mesh.castShadow=true;scene.add(mesh);
 const shadow=new THREE.Mesh(new THREE.CircleGeometry(BALL_R*1.2,24),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.35,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.004;scene.add(shadow);
 const ball={mesh,shadow,setParent(g){g.add(mesh);g.add(shadow)},pos:new THREE.Vector3(8,BALL_R,0),vel:new THREE.Vector3(),spin:new THREE.Vector3(),held:true,shot:null,onBounce:null,
  place(p){this.pos.copy(p);this.mesh.position.copy(p);shadow.position.set(p.x,.004,p.z);const s=Math.max(.3,1-p.y/4);shadow.scale.setScalar(s);shadow.material.opacity=.35*s},
  spinAlong(dir,amount){this.mesh.rotateOnWorldAxis(new THREE.Vector3(dir.z,0,-dir.x).normalize(),amount)}};
 return ball}

// launch velocity so the ball goes from `from` to `to` in `t` seconds
export function launchVelocity(from,to,t){return new THREE.Vector3((to.x-from.x)/t,(to.y-from.y-.5*G*t*t)/t,(to.z-from.z)/t)}

const rimCenter=new THREE.Vector3(RIM_X,COURT.RIM_Y,0);
// One physics step for a loose ball. Returns 'score' when it drops cleanly through the rim this step.
export function stepBall(ball,dt){
 let event=null;const p=ball.pos,v=ball.vel,prevY=p.y;
 v.y+=G*dt;p.addScaledVector(v,dt);
 // rim: a ring of radius RIM_R with a thin tube; push the ball out along the closest-point normal
 const dx=p.x-rimCenter.x,dz=p.z-rimCenter.z,hd=Math.hypot(dx,dz)||1e-6,cx=rimCenter.x+dx/hd*COURT.RIM_R,cz=rimCenter.z+dz/hd*COURT.RIM_R;
 const nx=p.x-cx,ny=p.y-rimCenter.y,nz=p.z-cz,nd=Math.hypot(nx,ny,nz),min=BALL_R+.01;
 if(nd<min){const n=new THREE.Vector3(nx/nd,ny/nd,nz/nd);p.addScaledVector(n,min-nd);const vn=v.dot(n);if(vn<0){v.addScaledVector(n,-(1+.55)*vn);v.multiplyScalar(.82);event='rim'}}
 // backboard (front face) inside its rectangle
 const face=COURT.BOARD_X-.015;if(p.x+BALL_R>face&&p.x<face+.2&&p.y>2.9&&p.y<3.97&&Math.abs(p.z)<.915&&v.x>0){p.x=face-BALL_R;v.x*=-.62;v.y*=.9;v.z*=.9;event='board'}
 // stanchion pad behind the baseline
 if(p.x>COURT.L/2+.8&&p.y<1.1+BALL_R&&Math.abs(p.z)<.6+BALL_R&&p.x<COURT.L/2+2.4){p.x=COURT.L/2+.8;v.x*=-.5}
 // floor
 if(p.y<BALL_R){p.y=BALL_R;if(v.y<-.4){v.y*=-.74;event=event||'floor'}else v.y=0;v.x*=.985;v.z*=.985}
 // keep it in the building
 for(const [k,lim] of [['x',COURT.L/2+6],['z',COURT.W/2+3]])if(Math.abs(p[k])>lim){p[k]=Math.sign(p[k])*lim;v[k]*=-.5}
 // score: centre crosses the rim plane going down, well inside the ring
 if(prevY>=COURT.RIM_Y&&p.y<COURT.RIM_Y&&v.y<0&&Math.hypot(p.x-rimCenter.x,p.z-rimCenter.z)<COURT.RIM_R-BALL_R*.35)event='score';
 ball.mesh.position.copy(p);const sp=Math.hypot(v.x,v.z);if(sp>.05)ball.spinAlong(v,sp*dt/BALL_R);
 return event}
export {rimCenter};
