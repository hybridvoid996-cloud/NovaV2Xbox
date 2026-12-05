// Nova Hoops arena: hardwood court (drawn on a canvas), glass backboards, rims with nets, stands with a crowd,
// arena lighting and a reflection environment. Real NBA court sizes, in metres. Court runs along X.
import * as THREE from '/vendor/three/three.module.min.js';

export const COURT={L:28.65,W:15.24,RIM_Y:3.05,RIM_R:.2286,BOARD_X:13.105,THREE:6.75};
export const RIM_X=COURT.BOARD_X-.15-COURT.RIM_R;   // rim centre, right-hand hoop

const PX=72;   // canvas pixels per metre
function courtTexture(){
 const pad=2.2,w=Math.round((COURT.L+pad*2)*PX),h=Math.round((COURT.W+pad*2)*PX),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 // planks: maple strips with grain, staggered joints
 const rnd=(a=1)=>Math.random()*a,plank=.1*PX;
 for(let y=0;y<h;y+=plank){let x=-rnd(3*PX);while(x<w){const len=(1.5+rnd(2.5))*PX,l=58+rnd(10),s=52+rnd(10);g.fillStyle=`hsl(${30+rnd(6)},${s}%,${l}%)`;g.fillRect(x,y,len,plank);
   g.globalAlpha=.07;for(let k=0;k<6;k++){g.strokeStyle=rnd()<.5?'#5a3416':'#fff3e0';g.lineWidth=1+rnd(1.5);g.beginPath();const yy=y+rnd(plank);g.moveTo(x,yy);g.bezierCurveTo(x+len*.3,yy+rnd(4)-2,x+len*.6,yy+rnd(4)-2,x+len,yy+rnd(4)-2);g.stroke()}g.globalAlpha=1;
   g.fillStyle='rgba(60,30,10,.35)';g.fillRect(x+len-1,y,1.5,plank);x+=len}g.fillStyle='rgba(60,30,10,.25)';g.fillRect(0,y,w,1)}
 // apron outside the lines, darker stain
 const X=m=>(m+COURT.L/2+pad)*PX,Y=m=>(m+COURT.W/2+pad)*PX;
 g.fillStyle='rgba(30,12,60,.78)';g.fillRect(0,0,w,Y(-COURT.W/2));g.fillRect(0,Y(COURT.W/2),w,h);g.fillRect(0,0,X(-COURT.L/2),h);g.fillRect(X(COURT.L/2),0,w,h);
 // painted keys (Nova purple, semi-transparent so the wood shows)
 g.fillStyle='rgba(109,76,255,.55)';for(const s of [-1,1]){const x0=s>0?X(COURT.L/2-5.8):X(-COURT.L/2);g.fillRect(x0,Y(-2.44),5.8*PX,4.88*PX)}
 // centre circle fill + logo
 g.fillStyle='rgba(109,76,255,.35)';g.beginPath();g.arc(X(0),Y(0),1.8*PX,0,7);g.fill();
 g.save();g.translate(X(0),Y(0));g.rotate(-Math.PI/2);g.fillStyle='rgba(255,255,255,.92)';g.font='900 '+(.9*PX)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('NOVA',0,0);g.restore();
 // lines
 g.strokeStyle='#fdfdfd';g.lineWidth=.05*PX;const line=(pts)=>{g.beginPath();pts.forEach(([a,b],i)=>i?g.lineTo(X(a),Y(b)):g.moveTo(X(a),Y(b)));g.stroke()};
 g.strokeRect(X(-COURT.L/2),Y(-COURT.W/2),COURT.L*PX,COURT.W*PX);line([[0,-COURT.W/2],[0,COURT.W/2]]);
 g.beginPath();g.arc(X(0),Y(0),1.8*PX,0,7);g.stroke();g.beginPath();g.arc(X(0),Y(0),.6*PX,0,7);g.stroke();
 for(const s of [-1,1]){const base=s*COURT.L/2,rim=s*(COURT.L/2-1.575);
  g.strokeRect(s>0?X(base-5.8):X(base),Y(-2.44),5.8*PX,4.88*PX);
  g.beginPath();g.arc(X(base-s*5.8),Y(0),1.8*PX,s>0?Math.PI/2:-Math.PI/2,s>0?Math.PI*1.5:Math.PI/2);g.stroke();
  // three-point line: corners 6.7 m from centre line of the court, arc 7.24 m from the rim
  const cy=6.7,ang=Math.asin(cy/7.24),cx=Math.cos(ang)*7.24;line([[base,-cy],[rim-s*cx,-cy]]);line([[base,cy],[rim-s*cx,cy]]);
  g.beginPath();if(s>0)g.arc(X(rim),Y(0),7.24*PX,Math.PI-ang,Math.PI+ang);else g.arc(X(rim),Y(0),7.24*PX,-ang,ang);g.stroke();
  g.beginPath();g.arc(X(rim),Y(0),1.22*PX,s>0?Math.PI/2:-Math.PI/2,s>0?Math.PI*1.5:Math.PI/2);g.stroke()}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;return {tex,size:[COURT.L+pad*2,COURT.W+pad*2]}}

// soft "arena" reflection environment: dark room with bright light panels overhead
function environment(renderer){
 const s=new THREE.Scene();s.add(new THREE.Mesh(new THREE.BoxGeometry(60,30,40),new THREE.MeshBasicMaterial({color:0x07070c,side:THREE.BackSide})));
 const panel=new THREE.MeshBasicMaterial({color:0xffffff});for(let i=-2;i<=2;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(6,2),panel);m.position.set(i*9,14,0);m.rotation.x=Math.PI/2;s.add(m)}
 const warm=new THREE.MeshBasicMaterial({color:0x6d4cff});for(const z of [-19,19]){const m=new THREE.Mesh(new THREE.PlaneGeometry(50,1.2),warm);m.position.set(0,6,z);m.rotation.y=z>0?Math.PI:0;s.add(m)}
 const pm=new THREE.PMREMGenerator(renderer);const env=pm.fromScene(s,.04).texture;pm.dispose();return env}

export function hoop(side){
 const g=new THREE.Group(),s=side,bx=s*COURT.BOARD_X;
 const metal=new THREE.MeshStandardMaterial({color:0x2a2d35,metalness:.85,roughness:.32}),pad=new THREE.MeshStandardMaterial({color:0x1d2a5c,roughness:.7}),concrete=new THREE.MeshStandardMaterial({color:0x8e8a84,roughness:.95});
 const px=s*(COURT.L/2+1.55);
 // footing, round steel pole with a padded sleeve at the bottom
 const foot=new THREE.Mesh(new THREE.CylinderGeometry(.42,.48,.12,24),concrete);foot.position.set(px,.06,0);foot.receiveShadow=true;
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.09,.115,3.75,24),metal);pole.position.set(px,1.875,0);pole.castShadow=true;
 const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,1.7,24),pad);sleeve.position.set(px,.97,0);sleeve.castShadow=true;
 const cap=new THREE.Mesh(new THREE.TorusGeometry(.19,.025,8,24),new THREE.MeshStandardMaterial({color:0xff7a2f,roughness:.5}));cap.rotation.x=Math.PI/2;cap.position.set(px,1.82,0);
 // gooseneck: the pole curves forward to hold the board
 const neck=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(new THREE.Vector3(px,3.7,0),new THREE.Vector3(px,4.15,0),new THREE.Vector3(px-s*.55,4.05,0),new THREE.Vector3(s*(COURT.BOARD_X+.62),3.75,0)),24,.085,12),metal);neck.castShadow=true;
 const arm=new THREE.Mesh(new THREE.BoxGeometry(.6,.1,.1),metal);arm.position.set(s*(COURT.BOARD_X+.33),3.72,0);arm.castShadow=true;
 // board bracket: two struts to the back of the board
 const strutA=new THREE.Mesh(new THREE.BoxGeometry(.05,.75,.05),metal),strutB=strutA.clone();strutA.position.set(s*(COURT.BOARD_X+.06),3.45,-.32);strutB.position.set(s*(COURT.BOARD_X+.06),3.45,.32);
 const brace=new THREE.Mesh(new THREE.BoxGeometry(.05,.05,.7),metal);brace.position.set(s*(COURT.BOARD_X+.06),3.72,0);
 // backboard: tinted glass, aluminium border, white shooter's square, padded bottom edge
 const glass=new THREE.Mesh(new THREE.BoxGeometry(.035,1.07,1.83),new THREE.MeshStandardMaterial({color:0xdfeeff,roughness:.04,metalness:.1,transparent:true,opacity:.28,envMapIntensity:1.6,depthWrite:false}));glass.position.set(bx,2.9+.535,0);
 const frameM=new THREE.MeshStandardMaterial({color:0xb8bec8,metalness:.8,roughness:.3}),white=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.4});
 const box=(w,h,y,z,m,d=.05)=>{const e=new THREE.Mesh(new THREE.BoxGeometry(d,h,w),m);e.position.set(bx,y,z);e.castShadow=true;g.add(e);return e};
 box(1.87,.045,2.9+1.07,0,frameM);box(.045,1.11,2.9+.535,-.935,frameM);box(.045,1.11,2.9+.535,.935,frameM);
 const padStrip=box(1.87,.09,2.86,0,pad,.09);
 const sq=(w,h,y,z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.04,h,w),white);m.position.set(bx-s*.004,y,z);g.add(m)};
 sq(1.83,.04,2.92+1.03,0);sq(.04,1.0,2.9+.535,-.895);sq(.04,1.0,2.9+.535,.895);
 sq(.61,.04,3.05+.15,0);sq(.61,.04,3.05+.15+.45,0);sq(.04,.45,3.05+.15+.225,-.285);sq(.04,.45,3.05+.15+.225,.285);
 // rim: thicker ring, back plate and spring housing, little net hooks
 const orange=new THREE.MeshStandardMaterial({color:0xff5a1f,metalness:.55,roughness:.32});
 const rim=new THREE.Mesh(new THREE.TorusGeometry(COURT.RIM_R,.014,12,56),orange);rim.rotation.x=Math.PI/2;rim.position.set(s*RIM_X,COURT.RIM_Y,0);rim.castShadow=true;
 const mount=new THREE.Mesh(new THREE.BoxGeometry(.2,.06,.12),orange);mount.position.set(bx-s*.1,COURT.RIM_Y,0);
 const plate=new THREE.Mesh(new THREE.BoxGeometry(.03,.22,.26),orange);plate.position.set(bx-s*.025,COURT.RIM_Y-.05,0);
 const spring=new THREE.Mesh(new THREE.BoxGeometry(.09,.09,.16),orange);spring.position.set(bx-s*.07,COURT.RIM_Y-.07,0);
 const hooks=new THREE.InstancedMesh(new THREE.TorusGeometry(.012,.003,4,8),orange,12),hm=new THREE.Matrix4();for(let i=0;i<12;i++){const a=i/12*Math.PI*2;hm.makeTranslation(s*RIM_X+Math.cos(a)*COURT.RIM_R,COURT.RIM_Y-.012,Math.sin(a)*COURT.RIM_R);hooks.setMatrixAt(i,hm)}
 g.add(foot,pole,sleeve,cap,neck,arm,strutA,strutB,brace,mount,plate,spring,hooks);
 const base=foot;
 // net: 12 strands that zig-zag down and taper; the vertices sway when the ball goes through
 const strands=14,rows=7,pts=[];for(let r=0;r<rows;r++)for(let i=0;i<strands;i++){const a0=(i+(r%2)*.5)/strands*Math.PI*2,a1=(i+((r+1)%2)*.5)/strands*Math.PI*2,r0=COURT.RIM_R*(1-r*.065),r1=COURT.RIM_R*(1-(r+1)*.065),y0=-r*.068,y1=-(r+1)*.068;
  pts.push(Math.cos(a0)*r0,y0,Math.sin(a0)*r0,Math.cos(a1)*r1,y1,Math.sin(a1)*r1,Math.cos(a0)*r0,y0,Math.sin(a0)*r0,Math.cos(a0+(a1>a0?-1:1)*Math.PI/strands)*r1,y1,Math.sin(a0+(a1>a0?-1:1)*Math.PI/strands)*r1)}
 const netGeo=new THREE.BufferGeometry();netGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));const net=new THREE.LineSegments(netGeo,new THREE.LineBasicMaterial({color:0xf4f4f4,transparent:true,opacity:.9}));net.position.copy(rim.position);
 net.userData.base=Float32Array.from(pts);
 glass.castShadow=false;glass.renderOrder=2;g.add(glass,rim,net);return {group:g,net,rim,glass}}

function crowd(){
 const g=new THREE.Group();const step=new THREE.MeshStandardMaterial({color:0x101118,roughness:.9});
 const rows=9,seats=[];
 for(const side of [-1,1]){for(let r=0;r<rows;r++){const z=side*(COURT.W/2+3.2+r*.9),y=.25+r*.45;const tier=new THREE.Mesh(new THREE.BoxGeometry(COURT.L+8,.45,.9),step);tier.position.set(0,y,z);tier.receiveShadow=true;g.add(tier);
   for(let x=-COURT.L/2-3;x<=COURT.L/2+3;x+=.62)if(Math.random()<.86)seats.push([x+Math.random()*.1,y+.22,z,side])}}
 for(const end of [-1,1])for(let r=0;r<rows;r++){const x=end*(COURT.L/2+5+r*.9),y=.25+r*.45;const tier=new THREE.Mesh(new THREE.BoxGeometry(.9,.45,COURT.W+4),step);tier.position.set(x,y,0);g.add(tier);for(let z=-COURT.W/2-1;z<=COURT.W/2+1;z+=.62)if(Math.random()<.8)seats.push([x,y+.22,z+Math.random()*.1,0])}
 // instanced fans: rounded bodies + heads, varied shirt colours; they bob a little
 const body=new THREE.CapsuleGeometry(.17,.38,4,10),head=new THREE.SphereGeometry(.11,12,10);const bm=new THREE.MeshStandardMaterial({roughness:.8}),hm=new THREE.MeshStandardMaterial({roughness:.7});
 const bodies=new THREE.InstancedMesh(body,bm,seats.length),heads=new THREE.InstancedMesh(head,hm,seats.length);const m=new THREE.Matrix4(),col=new THREE.Color();
 const shirts=[0x6d4cff,0x2a2d3a,0xffffff,0x1f9e69,0xd9445a,0x3c9dff,0x1a1a1a,0x8a8f9e],skins=[0x8d5524,0xc68642,0xe0ac69,0xf1c27d,0x5c3a1e,0xffdbac];
 seats.forEach(([x,y,z],i)=>{m.makeTranslation(x,y+.3,z);bodies.setMatrixAt(i,m);m.makeTranslation(x,y+.72,z);heads.setMatrixAt(i,m);bodies.setColorAt(i,col.setHex(shirts[i%shirts.length]).multiplyScalar(.6+Math.random()*.4));heads.setColorAt(i,col.setHex(skins[Math.floor(Math.random()*skins.length)]))});
 g.add(bodies,heads);g.userData={bodies,heads,seats,phase:seats.map(()=>Math.random()*6)};return g}

function scoreboard(){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const box=new THREE.Group(),frame=new THREE.MeshStandardMaterial({color:0x0b0c12,metalness:.6,roughness:.4}),screen=new THREE.MeshBasicMaterial({map:tex});
 const core=new THREE.Mesh(new THREE.BoxGeometry(5,2.2,5),frame);box.add(core);
 for(let i=0;i<4;i++){const p=new THREE.Mesh(new THREE.PlaneGeometry(4.6,1.15),screen);const a=i*Math.PI/2;p.position.set(Math.sin(a)*2.51,.2,Math.cos(a)*2.51);p.rotation.y=a;box.add(p)}
 const ring=new THREE.Mesh(new THREE.BoxGeometry(5.2,.12,5.2),new THREE.MeshBasicMaterial({color:0x6d4cff}));ring.position.y=-1.05;box.add(ring);
 box.position.set(0,11,0);
 const draw=(you,fg,text)=>{const g=c.getContext('2d');g.fillStyle='#05060a';g.fillRect(0,0,1024,256);g.fillStyle='#6d4cff';g.fillRect(0,0,1024,10);g.fillStyle='#fff';g.font='900 120px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(String(you),250,140);g.font='700 44px system-ui';g.fillStyle='rgba(255,255,255,.6)';g.fillText('YOU',250,40);g.fillText('FG '+fg,780,40);g.fillStyle='#ff7a2f';g.font='900 64px system-ui';g.fillText(text||'NOVA HOOPS',730,150);tex.needsUpdate=true};
 draw(0,'0/0');return {group:box,draw}}

export function buildArena(renderer,scene){
 scene.background=new THREE.Color(0x05060a);scene.fog=new THREE.Fog(0x05060a,30,70);scene.environment=environment(renderer);
 const {tex,size}=courtTexture();
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(size[0],size[1]),new THREE.MeshPhysicalMaterial({map:tex,roughness:.38,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:.9}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const outer=new THREE.Mesh(new THREE.PlaneGeometry(120,120),new THREE.MeshStandardMaterial({color:0x0a0a10,roughness:.9}));outer.rotation.x=-Math.PI/2;outer.position.y=-.01;scene.add(outer);
 // lights: soft fill + one big shadow-casting key over the half court + coloured rims from the stands
 scene.add(new THREE.HemisphereLight(0xbfd0ff,0x1a1020,.45));
 const key=new THREE.DirectionalLight(0xfff4e6,2.4);key.position.set(6,18,6);key.target.position.set(8,0,0);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:2,far:40});key.shadow.bias=-.0004;key.shadow.normalBias=.02;key.shadow.radius=3;scene.add(key,key.target);
 for(const [x,z,c] of [[-10,-12,0x6d4cff],[10,12,0x3c9dff],[0,-14,0xff7a2f]]){const l=new THREE.PointLight(c,30,40,2);l.position.set(x,8,z);scene.add(l)}
 const spots=[];for(const x of [-9,0,9]){const s=new THREE.SpotLight(0xffffff,60,40,Math.PI/5,.6,1.5);s.position.set(x,15,0);s.target.position.set(x,0,0);scene.add(s,s.target);spots.push(s)}
 // light rig + banners
 const truss=new THREE.MeshBasicMaterial({color:0xfff6e8});for(const x of [-12,-6,0,6,12]){const b=new THREE.Mesh(new THREE.BoxGeometry(.4,.08,10),truss);b.position.set(x,15.5,0);scene.add(b)}
 const hoops=[hoop(1),hoop(-1)];for(const h of hoops)scene.add(h.group);
 const fans=crowd();scene.add(fans);const board=scoreboard();scene.add(board.group);
 // LED ad boards around the court
 const ledC=document.createElement('canvas');ledC.width=1024;ledC.height=64;const lg=ledC.getContext('2d');const grad=lg.createLinearGradient(0,0,1024,0);grad.addColorStop(0,'#3c25a8');grad.addColorStop(.5,'#6d4cff');grad.addColorStop(1,'#3c25a8');lg.fillStyle=grad;lg.fillRect(0,0,1024,64);lg.fillStyle='#fff';lg.font='900 40px system-ui';lg.textBaseline='middle';for(let x=20;x<1024;x+=340)lg.fillText('NOVA HOOPS',x,34);
 const ledTex=new THREE.CanvasTexture(ledC);ledTex.wrapS=THREE.RepeatWrapping;ledTex.colorSpace=THREE.SRGBColorSpace;ledTex.repeat.set(3,1);
 const led=new THREE.MeshBasicMaterial({map:ledTex});for(const z of [-1,1]){const m=new THREE.Mesh(new THREE.BoxGeometry(COURT.L+2,.8,.12),led);m.position.set(0,.4,z*(COURT.W/2+2.4));scene.add(m)}
 // phone/camera flashes in the stands (lit up after big plays)
 const {seats}=fans.userData,fl=Math.min(220,seats.length),flPos=new Float32Array(fl*3),flCol=new Float32Array(fl*3);for(let i=0;i<fl;i++){const s=seats[Math.floor(Math.random()*seats.length)];flPos.set([s[0]+(Math.random()-.5)*.3,s[1]+1.05,s[2]],i*3)}
 const flGeo=new THREE.BufferGeometry();flGeo.setAttribute('position',new THREE.BufferAttribute(flPos,3));flGeo.setAttribute('color',new THREE.BufferAttribute(flCol,3));
 const flashes=new THREE.Points(flGeo,new THREE.PointsMaterial({size:.45,vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));scene.add(flashes);
 let hype=0,flashT=0,frame=0;const m4=new THREE.Matrix4(),{bodies,heads,phase}=fans.userData,stands=seats.map(()=>Math.random()<.75);
 return {hoop:hoops[0],hoops,board,fans,ledTex,
  // level 0..2: how loud the building gets; flashes for highlight plays
  react(level=1,flash=false){hype=Math.max(hype,level);if(flash)flashT=1.6},
  tick(t,dt=1/60){ledTex.offset.x=(t*.03)%1;hype=Math.max(0,hype-dt*.45);frame++;
   // fans sway all game and jump out of their seats on big plays (every other frame to stay cheap)
   if(frame%2===0){for(let i=0;i<seats.length;i++){const s=seats[i],p=phase[i];let y=Math.sin(t*2.1+p)*.015;if(hype>.05&&stands[i])y+=Math.min(1,hype)*(.12+Math.max(0,Math.sin(t*8+p*3))*.22);
     m4.makeTranslation(s[0],s[1]+.3+y,s[2]);bodies.setMatrixAt(i,m4);m4.makeTranslation(s[0],s[1]+.72+y,s[2]);heads.setMatrixAt(i,m4)}bodies.instanceMatrix.needsUpdate=heads.instanceMatrix.needsUpdate=true}
   flashT=Math.max(0,flashT-dt);const col=flGeo.attributes.color;for(let i=0;i<fl;i++){const on=flashT>0&&Math.random()<.05*flashT;col.setXYZ(i,on?1:0,on?1:0,on?1:0)}col.needsUpdate=true}}}

// make the net jump when the ball goes through
export function swishNet(net,amount=1){net.userData.swish=Math.max(net.userData.swish||0,amount)}
export function tickNet(net,dt){const s=net.userData.swish||0;if(s<=0)return;net.userData.swish=Math.max(0,s-dt*1.6);const pos=net.geometry.attributes.position,b=net.userData.base,k=Math.sin((1-net.userData.swish)*Math.PI*3)*net.userData.swish;
 for(let i=0;i<pos.count;i++){const y=b[i*3+1];const f=-y/.45;pos.setXYZ(i,b[i*3]*(1-.25*k*f),y*(1+.35*k),b[i*3+2]*(1-.25*k*f))}pos.needsUpdate=true}
