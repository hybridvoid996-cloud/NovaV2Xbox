// Nova Park casino: a lounge west of the plaza where the games are played in the world itself.
// Blackjack: a dealer deals real cards from a shoe onto the felt, flips the hole card, pushes chips.
// Slots: 3D reels spin and stop one by one, the lever pulls, lights chase, coins burst out on a win.
// Coin flip: a big coin is tossed into the air, spins and lands heads or tails.
// Each station has a glowing spot; standing on it and pressing E opens that game (see casino-ui.mjs).
import * as THREE from '/vendor/three/three.module.min.js';
import {tier} from './perf.mjs?v=16';

const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.6,...o});
const glowM=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const ease=k=>k<0?0:k>1?1:k*k*(3-2*k);
function tex(w,h,draw,{repeat,srgb=true}={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat)}return t}
function label(text,color='#ff7a2f',w=512){const t=tex(w,128,(g)=>{g.fillStyle='rgba(8,9,14,.85)';g.beginPath();g.roundRect(4,4,w-8,120,24);g.fill();g.fillStyle=color;g.fillRect(24,112,w-48,8);g.fillStyle='#fff';g.font='italic 900 64px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,58)});
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false}));s.scale.set(3*w/512,.75,1);return s}

// ---------- textures ----------
const carpetTex=()=>tex(512,512,(g,w,h)=>{g.fillStyle='#3a0f1c';g.fillRect(0,0,w,h);
 for(let y=0;y<h;y+=128)for(let x=0;x<w;x+=128){g.save();g.translate(x+64,y+64);g.strokeStyle='rgba(216,178,90,.55)';g.lineWidth=3;g.beginPath();g.moveTo(0,-50);g.lineTo(50,0);g.lineTo(0,50);g.lineTo(-50,0);g.closePath();g.stroke();
  g.fillStyle='rgba(109,76,255,.35)';g.beginPath();g.moveTo(0,-22);g.lineTo(22,0);g.lineTo(0,22);g.lineTo(-22,0);g.fill();g.fillStyle='rgba(216,178,90,.7)';g.beginPath();g.arc(0,0,5,0,7);g.fill();
  for(const [a,b] of [[-64,-64],[64,-64],[-64,64],[64,64]]){g.fillStyle='rgba(216,178,90,.45)';g.beginPath();g.arc(a,b,8,0,7);g.fill()}g.restore()}
 for(let i=0;i<9000;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.12)':'rgba(255,255,255,.04)';g.fillRect(Math.random()*w,Math.random()*h,2,2)}},{repeat:[6,5]});
const marbleTex=()=>tex(512,512,(g,w,h)=>{g.fillStyle='#0d0d12';g.fillRect(0,0,w,h);for(let i=0;i<40;i++){g.strokeStyle=`rgba(${200+Math.random()*55|0},${180+Math.random()*60|0},140,${.08+Math.random()*.12})`;g.lineWidth=.5+Math.random()*2;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<8;k++){x+=(Math.random()-.5)*120;y+=(Math.random()-.5)*120;g.lineTo(x,y)}g.stroke()}},{repeat:[8,1]});
const wallTex=()=>tex(256,256,(g,w,h)=>{g.fillStyle='#24113a';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){g.fillStyle=(x+y)%64?'rgba(255,255,255,.025)':'rgba(0,0,0,.08)';g.fillRect(x,y,32,32)}
 g.strokeStyle='rgba(216,178,90,.35)';g.lineWidth=1.5;for(let x=16;x<w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke()}},{repeat:[8,1]});
const woodTex=()=>tex(256,64,(g,w,h)=>{g.fillStyle='#3a2212';g.fillRect(0,0,w,h);for(let i=0;i<60;i++){g.strokeStyle=`rgba(${90+Math.random()*50|0},${50+Math.random()*30|0},20,.5)`;g.lineWidth=1+Math.random()*2;const y=Math.random()*h;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(w*.3,y+Math.random()*6-3,w*.7,y+Math.random()*6-3,w,y+Math.random()*4-2);g.stroke()}},{repeat:[6,1]});
function feltTex(){return tex(1024,512,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h*.15,40,w/2,h*.1,w*.7);gr.addColorStop(0,'#1b8a56');gr.addColorStop(1,'#0b4a2c');g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let i=0;i<14000;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.08)':'rgba(255,255,255,.035)';g.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}
 g.strokeStyle='rgba(255,230,160,.8)';g.lineWidth=4;g.beginPath();g.arc(w/2,-h*.35,h*1.08,.22*Math.PI,.78*Math.PI);g.stroke();g.beginPath();g.arc(w/2,-h*.35,h*.82,.24*Math.PI,.76*Math.PI);g.stroke();
 g.fillStyle='rgba(255,230,160,.92)';g.font='italic 900 34px Georgia,serif';g.textAlign='center';g.save();g.translate(w/2,0);
 const arcText=(txt,r,size)=>{g.font='italic 800 '+size+'px Georgia,serif';const chars=txt.split(''),span=chars.length*size*.62/r;let a=Math.PI/2+span/2;for(const ch of chars){g.save();g.rotate(a-Math.PI/2);g.translate(0,r-h*.35);g.rotate(Math.PI);g.fillText(ch,0,0);g.restore();a-=size*.62/r}};
 g.restore();g.font='italic 900 30px Georgia,serif';g.fillText('BLACKJACK PAYS 3 TO 2',w/2,h*.5);g.font='italic 700 22px Georgia,serif';g.fillText('Dealer must stand on 17 · Nova Park Casino',w/2,h*.57);
 // betting circle in front of the player
 g.lineWidth=5;g.beginPath();g.arc(w/2,h*.82,48,0,7);g.stroke();g.lineWidth=2;g.beginPath();g.arc(w/2,h*.82,38,0,7);g.stroke();
 g.font='900 64px system-ui';g.fillStyle='rgba(255,230,160,.18)';g.fillText('N',w/2,h*.28)})}
// playing cards
const SUIT={S:'♠',H:'♥',D:'♦',C:'♣'};const CARD_TEX=new Map();
function cardTex(code){if(CARD_TEX.has(code))return CARD_TEX.get(code);let t;
 if(code==='back')t=tex(128,180,(g,w,h)=>{g.fillStyle='#fff';g.beginPath();g.roundRect(0,0,w,h,12);g.fill();g.fillStyle='#4b2fd6';g.beginPath();g.roundRect(7,7,w-14,h-14,8);g.fill();
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;for(let i=-h;i<w+h;i+=12){g.beginPath();g.moveTo(i,7);g.lineTo(i+h,h-7);g.stroke()}g.fillStyle='#fff';g.font='900 52px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('N',w/2,h/2+2)});
 else{const s=code.slice(-1),r=code.slice(0,-1),red=s==='H'||s==='D';t=tex(128,180,(g,w,h)=>{g.fillStyle='#fdfcf8';g.beginPath();g.roundRect(0,0,w,h,12);g.fill();g.strokeStyle='#d7d2c8';g.lineWidth=2;g.stroke();g.fillStyle=red?'#d4213d':'#15151a';
  g.textAlign='center';g.font='900 30px Georgia,serif';g.fillText(r,20,34);g.font='26px system-ui';g.fillText(SUIT[s],20,60);g.save();g.translate(w-20,h-34);g.rotate(Math.PI);g.font='900 30px Georgia,serif';g.fillText(r,0,0);g.font='26px system-ui';g.fillText(SUIT[s],0,26);g.restore();
  g.font=(['J','Q','K'].includes(r)?'900 58px Georgia,serif':'78px system-ui');g.textBaseline='middle';g.fillText(['J','Q','K'].includes(r)?r+SUIT[s]:SUIT[s],w/2,h/2+4)})}
 CARD_TEX.set(code,t);return t}
const CARD_W=.2,CARD_H=.28;
function makeCard(code){const g=new THREE.Group();const front=new THREE.Mesh(new THREE.PlaneGeometry(CARD_W,CARD_H),new THREE.MeshStandardMaterial({map:cardTex(code==='??'?'back':code),roughness:.5}));front.rotation.x=-Math.PI/2;front.position.y=.0012;
 const back=new THREE.Mesh(new THREE.PlaneGeometry(CARD_W,CARD_H),new THREE.MeshStandardMaterial({map:cardTex('back'),roughness:.5}));back.rotation.x=Math.PI/2;g.add(front,back);g.userData={front,code};g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}
function setCardFace(card,code){card.userData.code=code;card.userData.front.material.map=cardTex(code);card.userData.front.material.needsUpdate=true}
// chips
const CHIP_COL=[0xd9445a,0x2f6fe0,0x15151a,0x38d17a,0x9a5cff];
function chipTex(col){return tex(128,128,(g,w,h)=>{g.fillStyle='#'+new THREE.Color(col).getHexString();g.beginPath();g.arc(64,64,62,0,7);g.fill();g.fillStyle='#fff';for(let i=0;i<8;i++){g.save();g.translate(64,64);g.rotate(i*Math.PI/4);g.fillRect(-6,-62,12,16);g.restore()}g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=3;g.beginPath();g.arc(64,64,40,0,7);g.stroke();g.fillStyle='#fff';g.font='900 30px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('N',64,66)})}
const CHIP_MATS=CHIP_COL.map(c=>[std(c,{roughness:.45}),new THREE.MeshStandardMaterial({map:chipTex(c),roughness:.45}),new THREE.MeshStandardMaterial({map:chipTex(c),roughness:.45})]);
const CHIP_GEO=new THREE.CylinderGeometry(.03,.03,.008,24);
function chipStack(amount){const g=new THREE.Group();const n=Math.max(1,Math.min(14,Math.round(Math.log10(Math.max(100,amount))*3-4)));for(let i=0;i<n;i++){const c=new THREE.Mesh(CHIP_GEO,CHIP_MATS[(i+Math.floor(amount/1000))%CHIP_COL.length]);c.position.y=.004+i*.0085;c.rotation.y=Math.random()*6;c.castShadow=true;g.add(c)}return g}

// ---------- models ----------
function blackjackTable(){const g=new THREE.Group();
 // kidney table: felt top (half disc), padded leather rail, wood skirt, chrome base
 const felt=new THREE.Mesh(new THREE.CircleGeometry(1.5,64,0,Math.PI),new THREE.MeshStandardMaterial({map:feltTex(),roughness:.95}));felt.rotation.x=-Math.PI/2;felt.rotation.z=-Math.PI/2;felt.position.y=.93;
 {const uv=felt.geometry.attributes.uv,p=felt.geometry.attributes.position;for(let i=0;i<uv.count;i++){uv.setXY(i,.5-p.getX(i)/3,1-p.getY(i)/1.5)}}
 const rail=new THREE.Mesh(new THREE.TorusGeometry(1.5,.075,14,64,Math.PI),std(0x1c1210,{roughness:.35}));rail.rotation.set(Math.PI/2,0,-Math.PI/2);rail.position.y=.95;
 const back=new THREE.Mesh(new THREE.BoxGeometry(.12,.1,3.15),std(0x1c1210,{roughness:.35}));back.position.set(-.02,.95,0);
 const skirt=new THREE.Mesh(new THREE.CylinderGeometry(1.5,1.46,.18,64,1,true,0,Math.PI),std(0xffffff,{map:woodTex(),roughness:.5,side:THREE.DoubleSide}));skirt.position.y=.83;
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.22,.45,.75,24),std(0x2a2b33,{metalness:.8,roughness:.25}));base.position.set(.5,.38,0);
 const tray=new THREE.Mesh(new THREE.BoxGeometry(.2,.03,.7),std(0x0f0f12,{metalness:.5,roughness:.3}));tray.position.set(.12,.95,0);
 for(let i=0;i<5;i++){const st=chipStack(1000*(i+1)*3);st.position.set(.12,.965,-.27+i*.135);g.add(st)}
 const shoe=new THREE.Mesh(new THREE.BoxGeometry(.18,.12,.12),std(0x2a1a10,{roughness:.4}));shoe.position.set(.15,1.0,.62);shoe.rotation.z=-.15;
 // low hanging lamp
 const shade=new THREE.Mesh(new THREE.CylinderGeometry(.35,.6,.25,32,1,true),std(0x0b4a2c,{side:THREE.DoubleSide,emissive:0xfff0c8,emissiveIntensity:.2}));shade.position.set(.7,3,0);
 const bulb=new THREE.Mesh(new THREE.SphereGeometry(.12,16,10),glowM(0xfff2d0));bulb.position.set(.7,2.92,0);const cord=new THREE.Mesh(new THREE.CylinderGeometry(.01,.01,3,6),std(0x111111));cord.position.set(.7,4.6,0);
 // stools for players
 for(const z of [-.9,0,.9]){const s=new THREE.Group();const seat=new THREE.Mesh(new THREE.CylinderGeometry(.2,.2,.08,20),std(0x5a0f1c,{roughness:.5}));seat.position.y=.72;const leg=new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,.7,10),std(0xc9a46a,{metalness:.8,roughness:.25}));leg.position.y=.36;s.add(seat,leg);s.position.set(Math.cos(z*.75)*1.95,0,Math.sin(z*.75)*1.95);g.add(s)}
 g.add(felt,rail,back,skirt,base,tray,shoe,shade,bulb,cord);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 g.userData={shoe:V(.15,1.06,.62),dealerAt:V(.42,.955,0),playerAt:V(.92,.955,0),bet:V(1.22,.955,0)};return g}
// slot machine faces +X; reels spin around the Z axis
const SYMS=['star','moon','bolt','gem','crown','nova'],SYM_DRAW={star:['✦','#f2c230'],moon:['☾','#9fb4ff'],bolt:['⚡','#ffb02e'],gem:['◆','#2f9bff'],crown:['♛','#d8b25a'],nova:['N','#6d4cff']};
// reel icons, drawn upright around (0,0) to fit a ~200px box: shiny gradients, a dark outline and a highlight
function lin(g,y0,y1,stops){const gr=g.createLinearGradient(0,y0,0,y1);stops.forEach(([o,c])=>gr.addColorStop(o,c));return gr}
function outline(g,w=7,c='#2a1608'){g.lineJoin='round';g.lineWidth=w;g.strokeStyle=c;g.stroke()}
function shine(g,x,y,rx,ry,rot=-.5,a=.55){g.save();g.fillStyle=`rgba(255,255,255,${a})`;g.beginPath();g.ellipse(x,y,rx,ry,rot,0,Math.PI*2);g.fill();g.restore()}
function drawIcon(g,id){g.save();g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=14;g.shadowOffsetY=6;
 if(id==='star'){g.beginPath();for(let i=0;i<10;i++){const r=i%2?38:84,a=-Math.PI/2+i*Math.PI/5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r+4)}g.closePath();g.fillStyle=lin(g,-84,84,[[0,'#fff3a8'],[.45,'#ffc21a'],[1,'#d96a00']]);g.fill();g.shadowColor='transparent';outline(g,7,'#5a2a00');
  g.beginPath();for(let i=0;i<10;i++){const r=i%2?20:46,a=-Math.PI/2+i*Math.PI/5;g.lineTo(Math.cos(a)*r,Math.sin(a)*r+4)}g.closePath();g.fillStyle='rgba(255,255,255,.35)';g.fill();shine(g,-22,-30,16,8,-.6)}
 else if(id==='moon'){g.shadowColor='transparent';g.save();g.beginPath();g.arc(0,0,80,0,Math.PI*2);g.clip();g.beginPath();g.rect(-120,-120,240,240);g.arc(36,-22,66,0,Math.PI*2,true);g.fillStyle=lin(g,-80,80,[[0,'#ffffff'],[.4,'#c9d6ff'],[1,'#5b6fd6']]);g.fill('evenodd');g.restore();g.shadowColor='transparent';
  // crescent outline: the outer edge outside the cut, and the cut's edge inside the moon
  g.save();g.beginPath();g.rect(-120,-120,240,240);g.arc(36,-22,66,0,Math.PI*2,true);g.clip('evenodd');g.beginPath();g.arc(0,0,80,0,Math.PI*2);outline(g,7,'#1d2a6b');g.restore();
  g.save();g.beginPath();g.arc(0,0,80,0,Math.PI*2);g.clip();g.beginPath();g.arc(36,-22,66,0,Math.PI*2);outline(g,7,'#1d2a6b');g.restore();
  for(const [x,y,r] of [[-42,22,9],[-20,48,6],[-52,-10,5]]){g.fillStyle='rgba(60,80,170,.35)';g.beginPath();g.arc(x,y,r,0,7);g.fill()}shine(g,-40,-36,14,7,-.9,.6)
  g.fillStyle='#fff6b0';for(const [x,y,s] of [[58,40,10],[70,-60,7]]){g.beginPath();for(let i=0;i<8;i++){const r=i%2?s*.35:s,a=i*Math.PI/4;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.fill()}}
 else if(id==='bolt'){g.beginPath();[[22,-88],[-46,8],[-6,8],[-26,88],[50,-14],[8,-14],[30,-88]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=lin(g,-88,88,[[0,'#fffbd0'],[.35,'#ffd12a'],[1,'#ff6a00']]);g.fill();g.shadowColor='transparent';outline(g,7,'#6a2400');
  g.beginPath();[[16,-74],[-28,4],[-4,4]].forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.lineWidth=6;g.strokeStyle='rgba(255,255,255,.7)';g.stroke()}
 else if(id==='gem'){const top=-50,mid=-12,bot=86,W=80,T=44;g.beginPath();g.moveTo(-T,top);g.lineTo(T,top);g.lineTo(W,mid);g.lineTo(0,bot);g.lineTo(-W,mid);g.closePath();g.fillStyle=lin(g,top,bot,[[0,'#bff0ff'],[.4,'#2fa8ff'],[1,'#0a3a9a']]);g.fill();g.shadowColor='transparent';
  // facets
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(-T,top);g.lineTo(-W,mid);g.lineTo(-T*.4,mid);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(-T*.4,mid);g.lineTo(T*.4,mid);g.lineTo(0,bot);g.closePath();g.fill();
  g.fillStyle='rgba(0,20,80,.25)';g.beginPath();g.moveTo(T*.4,mid);g.lineTo(W,mid);g.lineTo(0,bot);g.closePath();g.fill();
  g.beginPath();g.moveTo(-T,top);g.lineTo(T,top);g.lineTo(W,mid);g.lineTo(0,bot);g.lineTo(-W,mid);g.closePath();outline(g,7,'#08245e');
  g.lineWidth=3;g.strokeStyle='rgba(255,255,255,.55)';g.beginPath();g.moveTo(-W,mid);g.lineTo(W,mid);g.moveTo(-T,top);g.lineTo(-T*.4,mid);g.lineTo(0,bot);g.lineTo(T*.4,mid);g.lineTo(T,top);g.moveTo(0,top);g.lineTo(-T*.4,mid);g.moveTo(0,top);g.lineTo(T*.4,mid);g.stroke();shine(g,-24,-34,12,6,-.3,.8)}
 else if(id==='crown'){g.beginPath();g.moveTo(-82,52);g.lineTo(-92,-42);g.lineTo(-46,4);g.lineTo(0,-70);g.lineTo(46,4);g.lineTo(92,-42);g.lineTo(82,52);g.closePath();g.fillStyle=lin(g,-70,52,[[0,'#fff3b0'],[.5,'#ffbe2e'],[1,'#b86a00']]);g.fill();g.shadowColor='transparent';outline(g,7,'#5a3000');
  g.beginPath();g.roundRect(-86,46,172,30,8);g.fillStyle=lin(g,46,76,[[0,'#ffd65a'],[1,'#a85c00']]);g.fill();outline(g,6,'#5a3000');
  for(const [x,y,r,c] of [[-92,-42,10,'#ff3d5a'],[0,-70,12,'#38d17a'],[92,-42,10,'#2f9bff'],[-44,61,8,'#ff3d5a'],[0,61,9,'#2f9bff'],[44,61,8,'#38d17a']]){g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=c;g.fill();outline(g,3,'#3a1a00');shine(g,x-r*.3,y-r*.35,r*.35,r*.2,-.5,.8)}shine(g,-40,-6,18,7,-.8,.45)}
 else{// nova jackpot: glossy purple badge with rays and an N
  g.save();g.shadowColor='transparent';for(let i=0;i<16;i++){g.rotate(Math.PI/8);g.fillStyle=i%2?'rgba(255,215,120,.85)':'rgba(255,140,60,.75)';g.beginPath();g.moveTo(0,-56);g.lineTo(9,-96);g.lineTo(-9,-96);g.closePath();g.fill()}g.restore();
  g.beginPath();g.arc(0,0,70,0,Math.PI*2);g.fillStyle=lin(g,-70,70,[[0,'#c9b8ff'],[.45,'#6d4cff'],[1,'#2a137a']]);g.fill();g.shadowColor='transparent';outline(g,8,'#ffd27a');g.beginPath();g.arc(0,0,58,0,Math.PI*2);outline(g,3,'rgba(255,255,255,.45)');
  g.font='900 92px system-ui';g.textAlign='center';g.textBaseline='middle';g.lineWidth=8;g.strokeStyle='#1a0a4a';g.strokeText('N',0,6);g.fillStyle=lin(g,-40,50,[[0,'#ffffff'],[1,'#ffd9a8']]);g.fillText('N',0,6);shine(g,-26,-36,22,10,-.4,.5)}
 g.restore()}
// small picture of one icon (for the paytable on the game bar)
const ICON_URL={};export function slotIconURL(id){if(ICON_URL[id])return ICON_URL[id];const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.translate(48,50);g.scale(.42,.42);drawIcon(g,id);return ICON_URL[id]=c.toDataURL()}
let REEL=null;function reelTex(){return REEL||=tex(1536,256,(g,w,h)=>{for(let k=0;k<6;k++){const x=k*256;
  // cream cell with a soft vignette and dark separators
  const gr=g.createLinearGradient(x,0,x+256,0);gr.addColorStop(0,'#d9d1c2');gr.addColorStop(.18,'#fbf8f1');gr.addColorStop(.82,'#fbf8f1');gr.addColorStop(1,'#d9d1c2');g.fillStyle=gr;g.fillRect(x,0,256,h);g.fillStyle='rgba(30,20,10,.35)';g.fillRect(x,0,3,h);
  // drawn rotated so it stands upright on the turning reel
  g.save();g.translate(x+128,h/2);g.rotate(Math.PI/2);g.scale(1.05,1.05);drawIcon(g,SYMS[k]);g.restore()}})}
function slotMachine(color){const g=new THREE.Group();const accent=new THREE.Color(color);
 const cab=std(0x15161d,{metalness:.55,roughness:.3}),chrome=std(0xd9dde4,{metalness:.95,roughness:.15}),glow=glowM(color);
 const body=new THREE.Mesh(new THREE.BoxGeometry(.75,1.25,.85),cab);body.position.y=.62;
 const belly=new THREE.Mesh(new THREE.BoxGeometry(.3,.5,.8),cab);belly.position.set(.42,.55,0);belly.rotation.z=.25;
 const head=new THREE.Mesh(new THREE.BoxGeometry(.47,.7,.82),cab);head.position.set(-.135,1.6,0);
 const upper=new THREE.Mesh(new THREE.BoxGeometry(.32,.3,.82),cab);upper.position.set(.26,1.8,0);
 const sideA=new THREE.Mesh(new THREE.BoxGeometry(.32,.42,.06),cab),sideB=sideA.clone();sideA.position.set(.26,1.42,-.38);sideB.position.set(.26,1.42,.38);
 const sill=new THREE.Mesh(new THREE.BoxGeometry(.32,.06,.82),cab);sill.position.set(.26,1.2,0);
 const topper=new THREE.Mesh(new THREE.CylinderGeometry(.41,.41,.72,32,1,false,0,Math.PI),std(color,{emissive:color,emissiveIntensity:.6,roughness:.3}));topper.rotation.x=Math.PI/2;topper.rotation.z=Math.PI/2;topper.position.set(-.02,1.95,0);
 // marquee
 const mq=tex(512,160,(x,w,h)=>{const gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#'+accent.clone().multiplyScalar(.5).getHexString());gr.addColorStop(1,'#0a0a10');x.fillStyle=gr;x.fillRect(0,0,w,h);x.fillStyle='#fff';x.font='italic 900 76px system-ui';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#'+accent.getHexString();x.shadowBlur=24;x.fillText('NOVA SLOTS',w/2,h/2+4)});
 const marquee=new THREE.Mesh(new THREE.PlaneGeometry(.66,.2),new THREE.MeshBasicMaterial({map:mq}));marquee.position.set(.425,1.83,0);marquee.rotation.y=Math.PI/2;
 // reel window: three reels behind glass, chrome frame, chasing bulbs around it
 const win=new THREE.Mesh(new THREE.PlaneGeometry(.7,.42),glowM(0x050507));win.position.set(.09,1.42,0);win.rotation.y=Math.PI/2;
 const reels=[];for(let i=0;i<3;i++){const spin=new THREE.Group();spin.position.set(.24,1.42,-.19+i*.19);const r=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.17,48,1,true),new THREE.MeshStandardMaterial({map:reelTex(),roughness:.4}));r.rotation.x=Math.PI/2;spin.add(r);g.add(spin);reels.push({spin,angle:Math.random()*6.28,target:null,t0:0,from:0,dur:0})}
 const glass=new THREE.Mesh(new THREE.PlaneGeometry(.6,.36),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.12,roughness:.05,metalness:.2,envMapIntensity:2}));glass.position.set(.4,1.42,0);glass.rotation.y=Math.PI/2;
 for(const [y,h,z,w] of [[1.61,.03,0,.68],[1.23,.03,0,.68]]){const b=new THREE.Mesh(new THREE.BoxGeometry(.04,h,w),chrome);b.position.set(.4,y,z);g.add(b)}for(const z of [-.33,.33]){const b=new THREE.Mesh(new THREE.BoxGeometry(.04,.41,.03),chrome);b.position.set(.4,1.42,z);g.add(b)}
 const payline=new THREE.Mesh(new THREE.PlaneGeometry(.6,.008),glowM(0xff3d5a));payline.position.set(.392,1.42,0);payline.rotation.y=Math.PI/2;
 const bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.016,8,6),new THREE.MeshBasicMaterial({color:0xffffff}),22);let bi=0;const m4=new THREE.Matrix4();
 for(let i=0;i<8;i++){m4.makeTranslation(.42,1.64,-.32+i*.0914);bulbs.setMatrixAt(bi++,m4);m4.makeTranslation(.42,1.2,-.32+i*.0914);bulbs.setMatrixAt(bi++,m4)}for(let i=0;i<3;i++){m4.makeTranslation(.42,1.31+i*.11,-.35);bulbs.setMatrixAt(bi++,m4);m4.makeTranslation(.42,1.31+i*.11,.35);bulbs.setMatrixAt(bi++,m4)}
 for(let i=0;i<22;i++)bulbs.setColorAt(i,new THREE.Color(0xffffff));
 // button deck, coin tray, lever on the side
 const deck=new THREE.Mesh(new THREE.BoxGeometry(.18,.04,.72),cab);deck.position.set(.46,1.14,0);deck.rotation.z=-.35;
 for(let i=0;i<4;i++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.02,16),glowM(i===3?0x38d17a:color));b.position.set(.49,1.16,-.22+i*.15);b.rotation.z=-.35;g.add(b)}
 const trayM=new THREE.Mesh(new THREE.BoxGeometry(.2,.06,.5),chrome);trayM.position.set(.48,.3,0);
 const leverPivot=new THREE.Group();leverPivot.position.set(.05,1.25,.45);const arm=new THREE.Mesh(new THREE.CylinderGeometry(.018,.018,.5,10),chrome);arm.position.y=.25;const knob=new THREE.Mesh(new THREE.SphereGeometry(.055,16,12),std(0xd9445a,{roughness:.25,metalness:.2}));knob.position.y=.52;leverPivot.add(arm,knob);
 const boss=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,.08,16),chrome);boss.rotation.x=Math.PI/2;boss.position.set(.05,1.25,.43);
 const stripL=new THREE.Mesh(new THREE.BoxGeometry(.02,1.9,.02),glow),stripR=stripL.clone();stripL.position.set(.38,1.05,-.42);stripR.position.set(.38,1.05,.42);
 g.add(body,belly,head,upper,sideA,sideB,sill,topper,marquee,win,glass,payline,bulbs,deck,trayM,leverPivot,boss,stripL,stripR);g.traverse(o=>{if(o.isMesh&&o!==bulbs){o.castShadow=true;o.receiveShadow=true}});
 g.userData={reels,bulbs,leverPivot,tray:V(.55,.35,0),marquee,topper,lever:0,chase:0,win:0,bulbN:22};return g}
function flipStand(){const g=new THREE.Group();const gold=std(0xd8b25a,{metalness:.9,roughness:.22}),cab=std(0x15161d,{metalness:.5,roughness:.3});
 const col=new THREE.Mesh(new THREE.CylinderGeometry(.55,.7,1,32),cab);col.position.y=.5;
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.6,.03,8,48),gold);ring.rotation.x=Math.PI/2;ring.position.y=1.01;
 const pad=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.03,48),new THREE.MeshStandardMaterial({color:0x0b4a2c,roughness:.9}));pad.position.y=1.02;
 const faceH=tex(256,256,(x)=>{const gr=x.createRadialGradient(128,110,10,128,128,128);gr.addColorStop(0,'#fff3c4');gr.addColorStop(.6,'#e0b44f');gr.addColorStop(1,'#8a6420');x.fillStyle=gr;x.beginPath();x.arc(128,128,126,0,7);x.fill();x.strokeStyle='rgba(90,60,10,.6)';x.lineWidth=6;x.beginPath();x.arc(128,128,108,0,7);x.stroke();x.fillStyle='#6b4a12';x.font='900 130px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('N',128,136)});
 const faceT=tex(256,256,(x)=>{const gr=x.createRadialGradient(128,110,10,128,128,128);gr.addColorStop(0,'#fff3c4');gr.addColorStop(.6,'#e0b44f');gr.addColorStop(1,'#8a6420');x.fillStyle=gr;x.beginPath();x.arc(128,128,126,0,7);x.fill();x.strokeStyle='rgba(90,60,10,.6)';x.lineWidth=6;x.beginPath();x.arc(128,128,108,0,7);x.stroke();x.fillStyle='#6b4a12';x.font='130px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('★',128,138)});
 const coin=new THREE.Mesh(new THREE.CylinderGeometry(.32,.32,.05,48),[gold,new THREE.MeshStandardMaterial({map:faceH,metalness:.85,roughness:.25}),new THREE.MeshStandardMaterial({map:faceT,metalness:.85,roughness:.25})]);coin.position.y=1.06;coin.castShadow=true;
 const dome=new THREE.Mesh(new THREE.SphereGeometry(.62,32,16,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.08,roughness:.05,metalness:.2,depthWrite:false}));dome.position.y=1.02;dome.scale.y=1.4;
 g.add(col,ring,pad,coin,dome);g.traverse(o=>{if(o.isMesh&&o!==dome){o.castShadow=true;o.receiveShadow=true}});g.userData={coin,dome,toss:null};return g}

// prize wheel tables (same as Nova's server): 20 equal segments
export const WHEEL_TABLES={low:[1.5,1.2,1.2,1.2,1.5,0,1.2,1.2,0,1.5,1.2,1.2,1.2,1.5,0,1.2,1.2,0,1.5,0],medium:[0,1.5,0,2,0,1.5,0,3,0,1.5,0,2,0,1.5,0,2.7,0,1.7,0,2],high:[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,19.4]};
// ---------- roulette ----------
export const RED_NUMBERS=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
const ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const rcol=n=>n===0?'#0f8a4a':RED_NUMBERS.includes(n)?'#c4142e':'#111114';
let WHEELTEX=null;function rouletteWheelTex(){return WHEELTEX||=tex(1024,1024,(g,w,h)=>{const cx=512,cy=512;g.fillStyle='#3a2212';g.fillRect(0,0,w,h);
 const N=37,R1=500,R2=360,R3=300;for(let i=0;i<N;i++){const a0=i/N*Math.PI*2-Math.PI/2,a1=(i+1)/N*Math.PI*2-Math.PI/2;g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R1,a0,a1);g.closePath();g.fillStyle=rcol(ORDER[i]);g.fill();g.strokeStyle='#d8b25a';g.lineWidth=4;g.stroke();
  g.save();g.translate(cx,cy);g.rotate((a0+a1)/2+Math.PI/2);g.fillStyle='#fff';g.font='900 44px Georgia,serif';g.textAlign='center';g.fillText(String(ORDER[i]),0,-R1+62);g.restore()}
 g.beginPath();g.arc(cx,cy,R2,0,7);g.fillStyle='#5a3418';g.fill();g.strokeStyle='#d8b25a';g.lineWidth=8;g.stroke();
 const gr=g.createRadialGradient(cx,cy-60,20,cx,cy,R3);gr.addColorStop(0,'#fff3c4');gr.addColorStop(.5,'#d8b25a');gr.addColorStop(1,'#7a5410');g.beginPath();g.arc(cx,cy,R3*.55,0,7);g.fillStyle=gr;g.fill();
 for(let i=0;i<8;i++){g.save();g.translate(cx,cy);g.rotate(i*Math.PI/4);g.fillStyle='#d8b25a';g.fillRect(-10,-R3*.95,20,R3*.45);g.restore()}})}
function rouletteFeltTex(){return tex(1024,512,(g,w,h)=>{g.fillStyle='#0d5a35';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.08)':'rgba(255,255,255,.035)';g.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}
 // number grid: 0 then 3 rows of 12, plus outside bets
 const x0=170,y0=70,cw=62,ch=82;g.strokeStyle='rgba(255,240,200,.9)';g.lineWidth=3;g.font='900 30px Georgia,serif';g.textAlign='center';g.textBaseline='middle';
 g.fillStyle='#0f8a4a';g.beginPath();g.moveTo(x0,y0);g.lineTo(x0-60,y0+ch*1.5);g.lineTo(x0,y0+ch*3);g.closePath();g.fill();g.stroke();g.fillStyle='#fff';g.fillText('0',x0-26,y0+ch*1.5);
 for(let c=0;c<12;c++)for(let r=0;r<3;r++){const n=c*3+(3-r),x=x0+c*cw,y=y0+r*ch;g.strokeRect(x,y,cw,ch);g.fillStyle=rcol(n);g.beginPath();g.ellipse(x+cw/2,y+ch/2,24,30,0,0,7);g.fill();g.fillStyle='#fff';g.fillText(String(n),x+cw/2,y+ch/2+2)}
 const ob=['1–18','EVEN','RED','BLACK','ODD','19–36'];for(let i=0;i<6;i++){const x=x0+i*cw*2,y=y0+ch*3+16;g.strokeRect(x,y,cw*2,64);if(ob[i]==='RED'||ob[i]==='BLACK'){g.fillStyle=ob[i]==='RED'?'#c4142e':'#111114';g.beginPath();g.moveTo(x+cw,y+10);g.lineTo(x+cw*1.6,y+32);g.lineTo(x+cw,y+54);g.lineTo(x+cw*.4,y+32);g.closePath();g.fill()}else{g.fillStyle='#fff';g.font='900 24px Georgia,serif';g.fillText(ob[i],x+cw,y+32)}}
 g.fillStyle='rgba(255,240,200,.85)';g.font='italic 800 26px Georgia,serif';g.fillText('NOVA ROULETTE · color pays 2× · number pays 36×',w/2+60,h-34)})}
function rouletteTable(){const g=new THREE.Group();const wood=std(0xffffff,{map:woodTex(),roughness:.5}),gold=std(0xd8b25a,{metalness:.9,roughness:.25});
 // long table: felt layout along Z, wheel bowl at the -Z end; the player stands on the +X side
 const top=new THREE.Mesh(new THREE.BoxGeometry(1.7,.1,3.6),wood);top.position.set(0,.88,.4);
 const felt=new THREE.Mesh(new THREE.PlaneGeometry(3.3,1.5),new THREE.MeshStandardMaterial({map:rouletteFeltTex(),roughness:.95}));felt.rotation.x=-Math.PI/2;felt.rotation.z=Math.PI/2;felt.position.set(0,.935,.55);
 const rail=new THREE.Mesh(new THREE.BoxGeometry(1.8,.08,.08),std(0x1c1210,{roughness:.35}));for(const z of [-1.4,2.2]){const r=rail.clone();r.position.set(0,.96,z);g.add(r)}for(const x of [-.86,.86]){const r=new THREE.Mesh(new THREE.BoxGeometry(.08,.08,3.6),std(0x1c1210,{roughness:.35}));r.position.set(x,.96,.4);g.add(r)}
 const legs=[[-.7,-1.2],[.7,-1.2],[-.7,2],[.7,2]].map(([x,z])=>{const l=new THREE.Mesh(new THREE.CylinderGeometry(.06,.08,.84,10),gold);l.position.set(x,.42,z);return l});
 // wheel bowl
 const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.62,.55,.18,48),wood);bowl.position.set(0,1.0,-1.9);
 const bowlRim=new THREE.Mesh(new THREE.TorusGeometry(.62,.035,10,48),gold);bowlRim.rotation.x=Math.PI/2;bowlRim.position.set(0,1.09,-1.9);
 const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.5,.5,.04,64),[std(0x3a2212),new THREE.MeshStandardMaterial({map:rouletteWheelTex(),roughness:.35,metalness:.15}),std(0x3a2212)]);wheel.position.set(0,1.1,-1.9);
 const turret=new THREE.Mesh(new THREE.ConeGeometry(.08,.16,16),gold);turret.position.set(0,1.2,-1.9);const ball=new THREE.Mesh(new THREE.SphereGeometry(.022,16,12),std(0xffffff,{roughness:.15,metalness:.1}));ball.position.set(0,1.14,-1.9+.46);
 const bodyLeg=new THREE.Mesh(new THREE.CylinderGeometry(.35,.45,.9,20),wood);bodyLeg.position.set(0,.45,-1.9);
 g.add(top,felt,...legs,bowl,bowlRim,wheel,turret,ball,bodyLeg);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 g.userData={wheel,ball,center:V(0,1.13,-1.9),wheelAngle:0,ballAngle:0,ballR:.46,spin:null};return g}
// ---------- Nova Wheel (big prize wheel on the wall) ----------
let PW_RISK=null,PW_TEX=null;
function prizeTex(table){return tex(1024,1024,(g,w,h)=>{const cx=512,cy=512,N=table.length,R=500;
 for(let i=0;i<N;i++){const a0=i/N*Math.PI*2-Math.PI/2-Math.PI/N,a1=a0+Math.PI*2/N,m=table[i];g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,R,a0,a1);g.closePath();
  const col=m===0?'#22152e':m>=10?'#ff3d5a':m>=2.5?'#ff7a2f':m>=1.9?'#6d4cff':m>=1.4?'#2f9bff':'#38b07a';const gr=g.createRadialGradient(cx,cy,60,cx,cy,R);gr.addColorStop(0,'#000');gr.addColorStop(.25,col);gr.addColorStop(1,col);g.fillStyle=gr;g.fill();g.strokeStyle='#ffe2a8';g.lineWidth=6;g.stroke();
  g.save();g.translate(cx,cy);g.rotate((a0+a1)/2+Math.PI/2);g.fillStyle=m===0?'rgba(255,255,255,.45)':'#fff';g.font='900 '+(m>=10?64:54)+'px system-ui';g.textAlign='center';g.textBaseline='middle';g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=8;g.fillText(m===0?'✕':m+'×',0,-R+90);g.restore()}
 g.beginPath();g.arc(cx,cy,R,0,7);g.lineWidth=18;g.strokeStyle='#d8b25a';g.stroke();
 for(let i=0;i<N;i++){const a=i/N*Math.PI*2-Math.PI/2-Math.PI/N;g.fillStyle='#fff6d0';g.beginPath();g.arc(cx+Math.cos(a)*(R-14),cy+Math.sin(a)*(R-14),10,0,7);g.fill()}
 const hub=g.createRadialGradient(cx,cy-30,10,cx,cy,120);hub.addColorStop(0,'#fff3c4');hub.addColorStop(.6,'#d8b25a');hub.addColorStop(1,'#7a5410');g.beginPath();g.arc(cx,cy,120,0,7);g.fillStyle=hub;g.fill();g.fillStyle='#3a1f05';g.font='900 110px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('N',cx,cy+6)})}
function prizeWheel(table){const g=new THREE.Group();const gold=std(0xd8b25a,{metalness:.9,roughness:.25});
 const back=new THREE.Mesh(new THREE.CylinderGeometry(3.4,3.4,.3,64),std(0x15131c,{roughness:.4}));back.rotation.z=Math.PI/2;back.position.set(0,4.2,0);
 const spinner=new THREE.Group();spinner.position.set(.2,4.2,0);const face=new THREE.Mesh(new THREE.CircleGeometry(3,64),new THREE.MeshStandardMaterial({map:prizeTex(table),roughness:.45,metalness:.1,emissive:0xffffff,emissiveIntensity:.12,emissiveMap:null}));face.rotation.y=Math.PI/2;spinner.add(face);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(3.15,.12,12,96),gold);ring.rotation.y=Math.PI/2;ring.position.set(.22,4.2,0);
 const NB=40,bulbs=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xffffff}),NB);const m4=new THREE.Matrix4();for(let i=0;i<NB;i++){const a=i/NB*Math.PI*2;m4.makeTranslation(.3,4.2+Math.sin(a)*3.4,Math.cos(a)*3.4);bulbs.setMatrixAt(i,m4);bulbs.setColorAt(i,new THREE.Color(0xffd27a))}
 // pointer flapper at the top
 const flap=new THREE.Group();flap.position.set(.5,7.5,0);const tri=new THREE.Mesh(new THREE.ConeGeometry(.22,.6,3),std(0xff3d5a,{roughness:.3,metalness:.3,emissive:0x5a0010}));tri.rotation.z=Math.PI;tri.position.y=-.2;flap.add(tri);
 const stand=new THREE.Mesh(new THREE.BoxGeometry(.6,1.0,2.4),std(0x15131c,{roughness:.4}));stand.position.set(.1,.5,0);const plaque=label('NOVA WHEEL','#ff3d5a',640);plaque.scale.set(3.6,.72,1);plaque.position.set(.6,8.3,0);
 g.add(back,spinner,ring,bulbs,flap,stand,plaque);g.traverse(o=>{if(o.isMesh&&o!==bulbs){o.castShadow=true;o.receiveShadow=true}});
 g.userData={spinner,face,flap,bulbs,NB,angle:0,spin:null,lastSeg:0,N:table.length};return g}
// bar with stools and glowing bottles behind
// ---------- Russian roulette vs bots: a round 4-seat table, a toy revolver on a turntable in the middle ----------
// Seat k sits at angle k*90deg: (cos a, -sin a) on the table. Seat 0 is always you (on the entrance side).
const RR_R=1.05,RR_H=.92,RR_SEAT=1.5;
function rrFeltTex(){return tex(1024,1024,(g,w,h)=>{const C=512;const gr=g.createRadialGradient(C,C,40,C,C,C);gr.addColorStop(0,'#3b1d63');gr.addColorStop(1,'#140924');g.fillStyle=gr;g.fillRect(0,0,w,h);
 for(let i=0;i<9000;i++){g.fillStyle=Math.random()<.5?'rgba(0,0,0,.1)':'rgba(255,255,255,.03)';g.fillRect(Math.random()*w,Math.random()*h,1.5,1.5)}
 g.strokeStyle='rgba(47,214,255,.8)';g.lineWidth=6;g.beginPath();g.arc(C,C,190,0,7);g.stroke();g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=3;g.beginPath();g.arc(C,C,455,0,7);g.stroke();
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2+Math.PI/6;g.fillStyle=i===0?'#ff3d5a':'rgba(255,255,255,.16)';g.beginPath();g.arc(C+Math.cos(a)*255,C+Math.sin(a)*255,22,0,7);g.fill()}
 for(let k=0;k<4;k++){const a=k*Math.PI/2,x=C+Math.cos(a)*370,y=C-Math.sin(a)*370;g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=4;g.beginPath();g.arc(x,y,50,0,7);g.stroke();g.strokeStyle='rgba(47,214,255,.5)';g.beginPath();g.arc(x,y,40,0,7);g.stroke()}
 g.fillStyle='rgba(255,255,255,.7)';g.font='italic 900 40px system-ui';g.textAlign='center';g.textBaseline='middle';
 for(const [a,t] of [[Math.PI/4,'LAST ONE LEFT'],[Math.PI*5/4,'TAKES THE POT']]){g.save();g.translate(C+Math.cos(a)*330,C+Math.sin(a)*330);g.rotate(a+Math.PI/2);g.fillText(t,0,0);g.restore()}})}
function tagTex(text,color){return tex(256,72,(g,w,h)=>{g.fillStyle='rgba(8,9,14,.82)';g.beginPath();g.roundRect(2,2,w-4,h-4,20);g.fill();g.strokeStyle=color;g.lineWidth=4;g.beginPath();g.roundRect(4,4,w-8,h-8,18);g.stroke();g.fillStyle=color;g.font='italic 900 38px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2+2)})}
function rrTable(){const g=new THREE.Group();const wood=std(0xffffff,{map:woodTex(),roughness:.45}),gold=std(0xd8b25a,{metalness:.9,roughness:.22}),dark=std(0x15161d,{metalness:.5,roughness:.35});
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.26,.5,RR_H-.06,24),dark);base.position.y=(RR_H-.06)/2;
 const foot=new THREE.Mesh(new THREE.CylinderGeometry(.62,.66,.05,40),gold);foot.position.y=.025;
 const top=new THREE.Mesh(new THREE.CylinderGeometry(RR_R,RR_R*.95,.08,64),wood);top.position.y=RR_H-.04;
 const felt=new THREE.Mesh(new THREE.CircleGeometry(RR_R-.09,64),new THREE.MeshStandardMaterial({map:rrFeltTex(),roughness:.9}));felt.rotation.x=-Math.PI/2;felt.position.y=RR_H+.002;
 const rim=new THREE.Mesh(new THREE.TorusGeometry(RR_R-.04,.05,12,64),std(0x2a160c,{roughness:.55}));rim.rotation.x=Math.PI/2;rim.position.y=RR_H+.012;
 const trim=new THREE.Mesh(new THREE.TorusGeometry(RR_R+.005,.012,8,64),gold);trim.rotation.x=Math.PI/2;trim.position.y=RR_H-.06;
 const under=new THREE.Mesh(new THREE.TorusGeometry(RR_R*.9,.018,8,64),glowM(0x2fd6ff));under.rotation.x=Math.PI/2;under.position.y=RR_H-.1;
 const floorGlow=new THREE.Mesh(new THREE.RingGeometry(RR_R+.05,RR_R+.2,64),glowM(0x2fd6ff,{transparent:true,opacity:.35,side:THREE.DoubleSide}));floorGlow.rotation.x=-Math.PI/2;floorGlow.position.y=.03;
 // turntable + toy revolver (bright plastic, orange safety tip) lying on its side, pointing along +X
 const spin=new THREE.Group();spin.position.y=RR_H+.01;
 const disc=new THREE.Mesh(new THREE.CylinderGeometry(.22,.24,.03,40),gold);disc.position.y=.015;spin.add(disc);
 const gun=new THREE.Group();gun.position.y=.075;spin.add(gun);const inner=new THREE.Group();inner.rotation.x=-Math.PI/2;gun.add(inner);
 const plastic=std(0x7a4dff,{roughness:.35,metalness:.1}),orange=std(0xff7a2f,{roughness:.4}),chrome=std(0xd0d4de,{metalness:.85,roughness:.2});
 const body=new THREE.Mesh(new THREE.BoxGeometry(.24,.085,.05),plastic);body.position.set(-.02,0,0);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.024,.024,.24,16),plastic);barrel.rotation.z=Math.PI/2;barrel.position.set(.2,.02,0);
 const tip=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,.04,16),orange);tip.rotation.z=Math.PI/2;tip.position.set(.33,.02,0);
 const drum=new THREE.Group();drum.position.set(.04,.005,0);const dm=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.075,6),chrome);dm.rotation.z=Math.PI/2;drum.add(dm);
 const grip=new THREE.Mesh(new THREE.BoxGeometry(.07,.15,.055),orange);grip.position.set(-.12,-.09,0);grip.rotation.z=-.35;
 const guard=new THREE.Mesh(new THREE.TorusGeometry(.035,.008,6,16,Math.PI),chrome);guard.position.set(-.02,-.045,0);guard.rotation.z=Math.PI;
 const hammer=new THREE.Mesh(new THREE.BoxGeometry(.03,.04,.02),chrome);hammer.position.set(-.13,.05,0);hammer.rotation.z=.5;
 inner.add(body,barrel,tip,drum,grip,guard,hammer);
 // the BANG! flag that pops out of the barrel (a stick and a sign)
 const flag=new THREE.Group();flag.position.set(.35,0,0);gun.add(flag);const stick=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.3,8),std(0xffffff));stick.rotation.z=Math.PI/2;stick.position.x=.15;flag.add(stick);
 const bangT=tex(256,128,(x,w,h)=>{x.fillStyle='#fff';x.beginPath();for(let i=0;i<22;i++){const a=i/22*Math.PI*2,r=i%2?48:62;x.lineTo(w/2+Math.cos(a)*r*1.9,h/2+Math.sin(a)*r)}x.closePath();x.fill();x.strokeStyle='#ff3d5a';x.lineWidth=6;x.stroke();x.fillStyle='#ff3d5a';x.font='italic 900 52px system-ui';x.textAlign='center';x.textBaseline='middle';x.fillText('BANG!',w/2,h/2+3)});
 const burst=new THREE.Sprite(new THREE.SpriteMaterial({map:bangT,transparent:true,depthWrite:false}));burst.position.set(.34,.12,0);burst.scale.set(.001,.001,1);flag.add(burst);flag.scale.set(.001,1,1);
 g.add(base,foot,top,felt,rim,trim,under,floorGlow,spin);g.traverse(o=>{if(o.isMesh&&o!==floorGlow&&o!==under){o.castShadow=true;o.receiveShadow=true}});
 const seats=[0,1,2,3].map(k=>{const a=k*Math.PI/2,c=Math.cos(a),sn=-Math.sin(a);return {k,a,at:V(c*RR_SEAT,0,sn*RR_SEAT),betAt:V(c*.72,RR_H+.006,sn*.72),potAt:V(c*.4+sn*.06,RR_H+.006,sn*.4-c*.06)}});
 g.userData={spin,drum,flag,burst,seats,pot:[],stacks:[]};return g}
function bar(){const g=new THREE.Group();const wood=std(0xffffff,{map:woodTex(),roughness:.45}),gold=std(0xd8b25a,{metalness:.9,roughness:.25});
 const counter=new THREE.Mesh(new THREE.BoxGeometry(10,1.1,.8),wood);counter.position.y=.55;const topM=new THREE.Mesh(new THREE.BoxGeometry(10.2,.07,1),std(0x111114,{roughness:.1,metalness:.3}));topM.position.y=1.13;
 const strip=new THREE.Mesh(new THREE.BoxGeometry(10,.04,.04),glowM(0xff3d5a));strip.position.set(0,.2,-.42);
 const shelf=new THREE.Mesh(new THREE.BoxGeometry(9,2.4,.4),std(0x1a1016,{roughness:.6}));shelf.position.set(0,2.2,1.9);
 const bottleGeo=new THREE.CylinderGeometry(.05,.06,.3,10),cols=[0xff3d5a,0x38d17a,0xffb020,0x6ab0ff,0xc86bff];const NBo=60,bot=new THREE.InstancedMesh(bottleGeo,new THREE.MeshStandardMaterial({emissive:0xffffff,emissiveIntensity:.4,transparent:true,opacity:.85,roughness:.1}),NBo);const m4=new THREE.Matrix4();
 for(let i=0;i<NBo;i++){const row=i%3,x=-4.2+Math.floor(i/3)*.44;m4.makeTranslation(x,1.35+row*.7,1.7);bot.setMatrixAt(i,m4);bot.setColorAt(i,new THREE.Color(cols[i%cols.length]))}
 for(let r=0;r<3;r++){const s=new THREE.Mesh(new THREE.BoxGeometry(9,.04,.35),gold);s.position.set(0,1.18+r*.7,1.75);g.add(s)}
 for(let i=0;i<7;i++){const st=new THREE.Group();const seat=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,.08,20),std(0x5a0f1c,{roughness:.5}));seat.position.y=.8;const leg=new THREE.Mesh(new THREE.CylinderGeometry(.03,.06,.8,10),gold);leg.position.y=.4;st.add(seat,leg);st.position.set(-4+i*1.33,0,-.9);g.add(st)}
 const sign=label('NOVA BAR','#ff3d5a');sign.scale.set(2.6,.65,1);sign.position.set(0,3.9,1.8);
 g.add(counter,topM,strip,shelf,bot,sign);g.traverse(o=>{if(o.isMesh&&o!==bot){o.castShadow=true;o.receiveShadow=true}});return g}
// giant dice for the entrance
function giantDie(){const g=new THREE.Group();const die=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,1.6),new THREE.MeshStandardMaterial({color:0xd11a3a,roughness:.15,metalness:.1,transparent:true,opacity:.92}));g.add(die);
 const pip=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.3}),pg=new THREE.SphereGeometry(.13,14,10);const face=(n,axis,s)=>{const P={1:[[0,0]],2:[[-.4,-.4],[.4,.4]],3:[[-.4,-.4],[0,0],[.4,.4]],4:[[-.4,-.4],[.4,-.4],[-.4,.4],[.4,.4]],5:[[-.4,-.4],[.4,-.4],[0,0],[-.4,.4],[.4,.4]],6:[[-.4,-.45],[.4,-.45],[-.4,0],[.4,0],[-.4,.45],[.4,.45]]}[n];
  for(const [a,b] of P){const m=new THREE.Mesh(pg,pip);m.scale.set(1,1,.4);const p=V();p[axis]=s*.8;const o=['x','y','z'].filter(k=>k!==axis);p[o[0]]=a;p[o[1]]=b;m.position.copy(p);m.lookAt(p.clone().multiplyScalar(2));g.add(m)}};
 face(1,'y',1);face(6,'y',-1);face(2,'x',1);face(5,'x',-1);face(3,'z',1);face(4,'z',-1);g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}

export function buildCasino(scene,park,{createPlayer=null,lookFor=null}={}){
 // a big hall west of the plaza; entrance faces the plaza (+X). Local size 40 x 32, walls 8 m.
 const g=new THREE.Group();g.position.set(-140,0,0);scene.add(g);const HX=20,HZ=16,HH=8;
 const m4=new THREE.Matrix4();
 const panelM=std(0xffffff,{map:wallTex(),roughness:.8}),woodM=std(0xffffff,{map:woodTex(),roughness:.55}),goldM=std(0xd8b25a,{metalness:.9,roughness:.25}),stoneM=std(0x2a2630,{roughness:.6}),darkM=std(0x110e18,{roughness:.5});
 // ---- floor ----
 const ct=carpetTex();ct.repeat.set(10,8);const floor=new THREE.Mesh(new THREE.PlaneGeometry(HX*2,HZ*2),std(0xffffff,{map:ct,roughness:.95,metalness:0,envMapIntensity:.2}));floor.rotation.x=-Math.PI/2;floor.position.y=.02;floor.receiveShadow=true;g.add(floor);
 const marble=std(0xffffff,{map:marbleTex(),roughness:.15,metalness:.1,envMapIntensity:1.2});for(const [x,z,w,d] of [[0,-HZ+.5,HX*2,1],[0,HZ-.5,HX*2,1],[-HX+.5,0,1,HZ*2],[HX-3,0,6,10]]){const m=new THREE.Mesh(new THREE.BoxGeometry(w,.03,d),marble);m.position.set(x,.025,z);m.receiveShadow=true;g.add(m)}
 // ---- walls: outside dark stone with gold LED strips, inside wood wainscot + purple panels ----
 const wall=(x,z,len,rot)=>{const grp=new THREE.Group();grp.position.set(x,0,z);grp.rotation.y=rot;g.add(grp);
  const shell=new THREE.Mesh(new THREE.BoxGeometry(len,HH,.5),stoneM);shell.position.y=HH/2;shell.receiveShadow=true;grp.add(shell);
  const plinth=new THREE.Mesh(new THREE.BoxGeometry(len+.1,1,.62),std(0x3a3540,{roughness:.8}));plinth.position.y=.5;grp.add(plinth);
  const low=new THREE.Mesh(new THREE.BoxGeometry(len,1.2,.08),woodM);low.position.set(0,.6,.29);const up=new THREE.Mesh(new THREE.BoxGeometry(len,3.6,.06),panelM);up.position.set(0,3,.29);const trim=new THREE.Mesh(new THREE.BoxGeometry(len,.08,.12),goldM);trim.position.set(0,1.22,.3);const trim2=trim.clone();trim2.position.y=4.82;grp.add(low,up,trim,trim2);
  for(let s=-len/2+3;s<len/2-1;s+=5){const sc=new THREE.Mesh(new THREE.CylinderGeometry(.1,.15,.26,12),std(0xfff0c8,{emissive:0xffd9a0,emissiveIntensity:1.2}));sc.position.set(s,3.1,.4);grp.add(sc);
   const led=new THREE.Mesh(new THREE.BoxGeometry(.08,HH-1.4,.04),glowM(0xd8b25a));led.position.set(s,HH/2+.4,-.27);grp.add(led)}
  const cornice=new THREE.Mesh(new THREE.BoxGeometry(len+.4,.4,.8),goldM);cornice.position.set(0,HH+.1,0);grp.add(cornice)};
 wall(-HX,0,HZ*2,Math.PI/2);wall(0,-HZ,HX*2,0);wall(0,HZ,HX*2,Math.PI);wall(HX,-10.5,11,-Math.PI/2);wall(HX,10.5,11,-Math.PI/2);
 // ---- roof + ceiling with light panels, chandeliers ----
 const roof=new THREE.Mesh(new THREE.BoxGeometry(HX*2+1,.4,HZ*2+1),darkM);roof.position.y=HH+.1;g.add(roof);
 const panelGlow=glowM(0xfff0d6);for(let x=-15;x<=15;x+=6)for(let z=-11;z<=11;z+=5.5){const p=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.3),panelGlow);p.rotation.x=Math.PI/2;p.position.set(x,HH-.11,z);g.add(p)}
 const chand=[];for(const [x,z] of [[-10,-7],[-10,7],[5,-7],[5,7]]){const c=new THREE.Group();c.position.set(x,6.2,z);const crystal=std(0xffffff,{metalness:.2,roughness:.05,emissive:0xfff0d6,emissiveIntensity:.4,transparent:true,opacity:.85});
  for(let ring=0;ring<3;ring++){const r=.5+ring*.35,n=10+ring*6;for(let i=0;i<n;i++){const a=i/n*Math.PI*2,m=new THREE.Mesh(new THREE.OctahedronGeometry(.07+ring*.01),crystal);m.position.set(Math.cos(a)*r,-ring*.3,Math.sin(a)*r);m.scale.y=1.8;c.add(m)}}
  const hub=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),goldM);c.add(hub);const rod=new THREE.Mesh(new THREE.CylinderGeometry(.03,.03,1.8,8),goldM);rod.position.y=.9;c.add(rod);g.add(c);chand.push(c)}
 const neon=[];for(const [x,z,w,d] of [[0,-HZ+.33,HX*2-1,.04],[0,HZ-.33,HX*2-1,.04],[-HX+.33,0,.04,HZ*2-1]]){const n=new THREE.Mesh(new THREE.BoxGeometry(w,.07,d),glowM(0xff3d5a));n.position.set(x,5.2,z);g.add(n);neon.push(n)}
 // every lamp costs on every lit pixel of the whole park, so weak computers get one brighter lamp instead of two
 for(const [x,z,i,d] of tier()==='low'?[[1,0,34,38]]:[[-6,-3,26,30],[8,3,26,30]]){const l=new THREE.PointLight(0xffd0a0,i,d,1.4);l.position.set(x,6.5,z);g.add(l)}
 // ---- facade: grand entrance, tall gold columns, canopy with bulbs, big sign on the roof line ----
 const fac=new THREE.Group();fac.position.set(HX,0,0);g.add(fac);
 for(const z of [-6.2,-3.4,3.4,6.2]){const col=new THREE.Mesh(new THREE.CylinderGeometry(.42,.5,HH,24),goldM);col.position.set(.6,HH/2,z);col.castShadow=true;fac.add(col);const cap=new THREE.Mesh(new THREE.BoxGeometry(1.2,.3,1.2),goldM);cap.position.set(.6,HH+.05,z);fac.add(cap)}
 // flat marquee awning over the doors, lit underneath
 const canopy=new THREE.Mesh(new THREE.BoxGeometry(3.4,.35,11),std(0x15111c,{roughness:.4}));canopy.position.set(2.2,5.2,0);fac.add(canopy);const cedge=new THREE.Mesh(new THREE.BoxGeometry(.1,.4,11.1),goldM);cedge.position.set(3.95,5.2,0);fac.add(cedge);
 const under=new THREE.Mesh(new THREE.PlaneGeometry(3.2,10.6),glowM(0xfff0d6));under.rotation.x=Math.PI/2;under.position.set(2.2,5.02,0);fac.add(under);
 const header=new THREE.Mesh(new THREE.BoxGeometry(1.2,2.6,14.2),stoneM);header.position.set(.6,HH+1.4,0);fac.add(header);
 const signT=tex(1536,256,(x,w,h)=>{x.fillStyle='#0a0710';x.fillRect(0,0,w,h);x.strokeStyle='#d8b25a';x.lineWidth=10;x.strokeRect(8,8,w-16,h-16);x.font='italic 900 170px system-ui';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#ff3dd6';x.shadowBlur=40;x.fillStyle='#ffe6fa';x.fillText('NOVA CASINO',w/2,h/2+8)});
 const sign=new THREE.Mesh(new THREE.PlaneGeometry(13,2.2),new THREE.MeshBasicMaterial({map:signT}));sign.position.set(1.22,HH+1.4,0);sign.rotation.y=Math.PI/2;fac.add(sign);
 const NB=90,mb=new THREE.InstancedMesh(new THREE.SphereGeometry(.08,10,8),new THREE.MeshBasicMaterial({color:0xffffff}),NB);for(let i=0;i<NB;i++){const k=i/NB;let y,z;if(k<.5){z=-6.9+k*2*13.8;y=HH+2.75}else{z=6.9-(k-.5)*2*13.8;y=HH+.05}m4.makeTranslation(1.25,y,z);mb.setMatrixAt(i,m4);mb.setColorAt(i,new THREE.Color(0xffd27a))}fac.add(mb);
 const cb=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xffffff}),24);for(let i=0;i<24;i++){m4.makeTranslation(4.02,5.2,-5.3+i/23*10.6);cb.setMatrixAt(i,m4);cb.setColorAt(i,new THREE.Color(0xfff2c0))}fac.add(cb);
 // neon game signs on the outside of the long walls
 const sideT=tex(2048,256,(x,w,h)=>{x.fillStyle='#07050c';x.fillRect(0,0,w,h);x.strokeStyle='#d8b25a';x.lineWidth=8;x.strokeRect(6,6,w-12,h-12);x.font='italic 900 150px system-ui';x.textAlign='center';x.textBaseline='middle';
  [['SLOTS','#c86bff'],['BLACKJACK','#38d17a'],['ROULETTE','#ff3d5a'],['NOVA WHEEL','#ff7a2f']].forEach(([t,c],i)=>{let f=150;do{x.font='italic 900 '+f+'px system-ui';f-=6}while(x.measureText(t).width>440&&f>40);x.shadowColor=c;x.shadowBlur=36;x.fillStyle=c;x.fillText(t,w*(i+.5)/4,h/2+6);if(i<3){x.shadowBlur=0;x.fillStyle='#d8b25a';x.fillRect(w*(i+1)/4-3,40,6,h-80)}})});
 for(const [z,ry] of [[-HZ-.27,Math.PI],[HZ+.27,0]]){const p=new THREE.Mesh(new THREE.PlaneGeometry(30,3.75),new THREE.MeshBasicMaterial({map:sideT}));p.position.set(0,5.6,z);p.rotation.y=ry;g.add(p)}
 // big spotlights washing the facade
 for(const z of [-9,9]){const cone=new THREE.Mesh(new THREE.ConeGeometry(2.4,9,24,1,true),new THREE.MeshBasicMaterial({color:0xffe0b8,transparent:true,opacity:.07,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));cone.position.set(4,4.5,z);cone.rotation.z=-.35;fac.add(cone);const lamp=new THREE.Mesh(new THREE.CylinderGeometry(.3,.4,.4,16),std(0x2a2b33,{metalness:.7}));lamp.position.set(5.5,.2,z);fac.add(lamp)}
 // ---- more light outside: a neon line round the roof, tall NOVA blade signs, coloured washes up the front ----
 for(const [x,z,w,d] of [[0,-HZ-.3,HX*2+.6,.08],[0,HZ+.3,HX*2+.6,.08],[-HX-.3,0,.08,HZ*2+.6],[HX+.3,-11.2,.08,9.6],[HX+.3,11.2,.08,9.6]]){const n=new THREE.Mesh(new THREE.BoxGeometry(w,.12,d),glowM(0xff3d9a));n.position.set(x,HH+.45,z);g.add(n);neon.push(n)}
 const blades=[];for(const z of [-12.2,12.2]){const b=new THREE.Group();b.position.set(HX+1.2,0,z);g.add(b);const H=9.5;
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.9,H,.5),std(0x0d0b12,{roughness:.4}));body.position.y=4.2+H/2;b.add(body);
  const bt=tex(256,1280,(x,w,h)=>{x.fillStyle='#0b0910';x.fillRect(0,0,w,h);x.font='italic 900 230px system-ui';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#ff3dd6';x.shadowBlur=36;x.fillStyle='#ffe6fa';'NOVA'.split('').forEach((ch,i)=>x.fillText(ch,w/2,170+i*310))});
  for(const s of [1,-1]){const f=new THREE.Mesh(new THREE.PlaneGeometry(1.7,H-.4),new THREE.MeshBasicMaterial({map:bt,toneMapped:false}));f.position.set(0,4.2+H/2,s*.26);if(s<0)f.rotation.y=Math.PI;b.add(f)}
  const NB=70,bb=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),NB*2);for(let i=0;i<NB*2;i++){const k=(i%NB)/NB,s=i<NB?.28:-.28;let px,py;const P=2*(1.8+H-.1);let d=k*P;if(d<1.8){px=-.9+d;py=4.25}else if((d-=1.8)<H-.1){px=.9;py=4.25+d}else if((d-=H-.1)<1.8){px=.9-d;py=4.15+H}else{d-=1.8;px=-.9;py=4.15+H-d}m4.makeTranslation(px,py,s);bb.setMatrixAt(i,m4);bb.setColorAt(i,new THREE.Color(0xfff1c8))}b.add(bb);blades.push(bb);
  const arm=new THREE.Mesh(new THREE.BoxGeometry(1.4,.25,.25),std(0x2a2b33,{metalness:.8}));arm.position.set(-.9,6,0);b.add(arm);const arm2=arm.clone();arm2.position.y=12;b.add(arm2)}
 for(const [z,c] of [[-9.6,0xff3d9a],[9.6,0xff3d9a],[-14.6,0x8f6bff],[14.6,0x8f6bff]]){const cone=new THREE.Mesh(new THREE.ConeGeometry(1.6,8,24,1,true),new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));cone.position.set(HX+.9,4,z);cone.rotation.z=Math.PI+.12;g.add(cone);
  const cup=new THREE.Mesh(new THREE.CylinderGeometry(.22,.28,.25,14),std(0x1a1a20,{metalness:.7,emissive:c,emissiveIntensity:.8}));cup.position.set(HX+1.1,.13,z);g.add(cup)}
 // red carpet, ropes, giant dice and a chip stack outside
 const red=new THREE.Mesh(new THREE.PlaneGeometry(12,3.2),std(0x8a0f22,{roughness:.9}));red.rotation.x=-Math.PI/2;red.position.set(HX+6,.03,0);g.add(red);
 for(const z of [-2,2])for(let i=0;i<5;i++){const post=new THREE.Mesh(new THREE.CylinderGeometry(.05,.08,.95,12),goldM);post.position.set(HX+1.5+i*2.4,.48,z);const top=new THREE.Mesh(new THREE.SphereGeometry(.08,12,8),goldM);top.position.set(HX+1.5+i*2.4,.98,z);g.add(post,top);
  if(i<4){const rope=new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(HX+1.5+i*2.4,.85,z),V(HX+2.7+i*2.4,.55,z),V(HX+3.9+i*2.4,.85,z)),12,.03,6),std(0x8a0f22,{roughness:.6}));g.add(rope)}}
 const dice=[];for(const [z,r] of [[-8,.4],[8,-.3]]){const d=giantDie();d.position.set(HX+3.5,1.2,z);d.rotation.set(.5,r,.3);g.add(d);dice.push(d);park.addCircle(g.position.x+HX+3.5,z,1.3)}
 // ---- stations ----
 const stations=[],LABELS=[];
 const add=(kind,mesh,pos,rot,spot,view,text,labelY=3.4,color)=>{mesh.position.copy(pos);mesh.rotation.y=rot;g.add(mesh);g.updateMatrixWorld(true);const L=v=>g.worldToLocal(mesh.localToWorld(v.clone()));
  const lw=text.length>12?800:512,l=label(text,color||(kind==='slots'?'#c86bff':kind==='flip'?'#d8b25a':kind==='roulette'?'#ff3d5a':kind==='wheel'?'#ff7a2f':'#38d17a'),lw);l.scale.set(2.2*lw/512,.55,1);l.position.copy(pos).setY(labelY);g.add(l);LABELS.push(l);
  const sp=L(spot);const ring=new THREE.Mesh(new THREE.RingGeometry(.48,.6,40),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(sp.x,.045,sp.z);g.add(ring);
  const w=g.localToWorld(sp.clone().setY(0)),mw=mesh.getWorldPosition(V());park.addCircle(mw.x,mw.z,{blackjack:1.3,roulette:1.2,wheel:1.4,russian:1.15}[kind]||.5);
  const st={kind,world:w,ring,mesh,title:text,view:{pos:mesh.localToWorld(view[0].clone()),look:mesh.localToWorld(view[1].clone())}};stations.push(st);return st};
 // blackjack: three tables along the north wall, each with a dealer
 const dealers=[];
 for(const x of [-12,-3,6]){const t=blackjackTable();const st=add('blackjack',t,V(x,0,-11),0,V(2.1,0,0),[V(2.8,2.15,0),V(0,.9,0)],'BLACKJACK',3.6);
  if(createPlayer){const look=lookFor?lookFor('dealer'+x,{jersey:0x111111,number:21}):{jersey:0x111111};const d=createPlayer(g,{...look,jersey:0x15151a,jerseyStyle:'classic',headband:false});d.group.position.set(x-.75,0,-11);g.add(d.group);d.setState('idle');dealers.push(d);st.dealer=d}
  st.table=t;st.cards=[];st.chips=null}
 // slots: two back-to-back rows down the middle
 const SLOT_COLS=[0xc86bff,0xff7a2f,0x2f6fe0,0x38d17a,0xff3d5a];
 for(const [z,rot] of [[-1.5,Math.PI/2],[1.5,-Math.PI/2]])for(let i=0;i<5;i++){const m=slotMachine(SLOT_COLS[(i+(z>0?2:0))%5]);const st=add('slots',m,V(-15+i*3,0,z),rot,V(1.1,0,0),[V(1.8,1.7,.25),V(.3,1.42,0)],'SLOTS',2.75);st.machine=m}
 // roulette on the south side
 {const t=rouletteTable();const st=add('roulette',t,V(4,0,10),0,V(1.35,0,.4),[V(2.3,2.3,.6),V(0,.95,-.4)],'ROULETTE',3.2);st.table=t}
 // the Nova Wheel on the back wall
 {const t=prizeWheel(WHEEL_TABLES.medium);const st=add('wheel',t,V(-HX+.6,0,0),0,V(4,0,0),[V(9.5,4.2,0),V(0,4.2,0)],'NOVA WHEEL',1.6);st.wheel=t;st.risk='medium'}
 // coin flip near the entrance
 {const f=flipStand();const st=add('flip',f,V(12,0,6),0,V(1.6,0,0),[V(3.4,2.6,.6),V(0,2,0)],'COIN FLIP',3.4);st.stand=f}
 // Russian roulette vs bots, between the entrance and the blackjack row
 {const t=rrTable();const st=add('russian',t,V(12,0,-5.5),0,V(RR_SEAT,0,0),[V(3.7,2.55,0),V(0,.95,0)],'RUSSIAN ROULETTE',3.3,'#2fd6ff');st.table=t;const U=t.userData;
  const BOTS=[null,['ACE',0x2fd6ff,7],['DICE',0xff3d5a,11],['LUCKY',0x38d17a,77]];
  for(const s of U.seats){s.nameT=tagTex(s.k?BOTS[s.k][0]:'YOU',s.k?'#'+new THREE.Color(BOTS[s.k][1]).getHexString():'#ffffff');s.outT=tagTex('OUT','#ff3d5a');s.winT=tagTex('WINNER','#38d17a');
   s.tag=new THREE.Sprite(new THREE.SpriteMaterial({map:s.nameT,transparent:true,depthWrite:false}));s.tag.scale.set(.8,.225,1);s.tag.position.copy(s.at).setY(2.3);s.tag.visible=s.k>0;t.add(s.tag);
   const stack=chipStack(1000);stack.position.copy(s.betAt);t.add(stack);U.stacks.push(stack);
   if(s.k&&createPlayer){const pv=new THREE.Group();pv.position.copy(s.at);pv.rotation.y=s.a+Math.PI;t.add(pv);const [nm,col,num]=BOTS[s.k];const look=lookFor?lookFor('rr'+nm,{jersey:col,number:num}):{jersey:col,number:num};
    const b=createPlayer(pv,{...look,jersey:col,number:num});b.setState('idle');dealers.push(b);s.bot=b;s.pivot=pv}
   if(s.k){g.updateMatrixWorld(true);const w=t.localToWorld(s.at.clone());park.addCircle(w.x,w.z,.35)}}}
 // the bar along the south wall
 {const b=bar();b.position.set(-11,0,13.4);g.add(b);g.updateMatrixWorld(true);for(let x=-15;x<=-7;x+=2){const w=g.localToWorld(V(x,0,13.4));park.addCircle(w.x,w.z,.6)}}
 // walls block walking (the +X side has the entrance)
 g.updateMatrixWorld(true);const toW=(x,z)=>g.localToWorld(V(x,0,z));for(const [a,b] of [[[-HX,-HZ],[-HX,HZ]],[[-HX,-HZ],[HX,-HZ]],[[-HX,HZ],[HX,HZ]],[[HX,-HZ],[HX,-5]],[[HX,5],[HX,HZ]]]){const A=toW(...a),B=toW(...b);park.addSeg(A.x,A.z,B.x,B.z)}
 // ---------- live animation (cards in flight, reels, lever, coin, coin showers) ----------
 const anims=new Set();const tmpV=V(),tmpM=new THREE.Matrix4(),tmpQ=new THREE.Quaternion(),tmpS=V(1,1,1);
 const run=(dur,step,done)=>new Promise(res=>{anims.add({t:0,dur,step,done:()=>{done?.();res()}})});
 // coin shower: gold coins thrown up from a point, spinning, bouncing on the floor
 const COINS=160,coinGeo=new THREE.CylinderGeometry(.045,.045,.008,20),coinMesh=new THREE.InstancedMesh(coinGeo,std(0xf2c75a,{metalness:.9,roughness:.2,emissive:0x3a2a05}),COINS);coinMesh.frustumCulled=false;coinMesh.count=0;scene.add(coinMesh);const coins=[];
 function shower(at,n=40,power=1){for(let i=0;i<n&&coins.length<COINS;i++){const a=Math.random()*Math.PI*2,s=(.6+Math.random()*1.4)*power;coins.push({p:at.clone(),v:V(Math.cos(a)*s,(3+Math.random()*3)*power,Math.sin(a)*s),r:V(Math.random()*6,Math.random()*6,0),w:V(Math.random()*20-10,Math.random()*20-10,0),life:2.5+Math.random()})}}
 // confetti: small coloured paper squares that flutter down
 const CONF=220,confMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(.05,.03),new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),CONF);confMesh.frustumCulled=false;confMesh.count=0;scene.add(confMesh);const conf=[];const CONF_COL=[0xff3d5a,0x2fd6ff,0x38d17a,0x9a5cff,0xff7a2f,0xffffff].map(c=>new THREE.Color(c));
 for(let i=0;i<CONF;i++)confMesh.setColorAt(i,CONF_COL[i%CONF_COL.length]);
 function confetti(at,n=90,power=1){for(let i=0;i<n&&conf.length<CONF;i++){const a=Math.random()*Math.PI*2,s=(.4+Math.random()*1.2)*power;conf.push({p:at.clone(),v:V(Math.cos(a)*s,(2+Math.random()*2.5)*power,Math.sin(a)*s),r:V(Math.random()*6,Math.random()*6,Math.random()*6),w:V(Math.random()*16-8,Math.random()*16-8,Math.random()*16-8),life:2.2+Math.random()*1.2})}}
 const wrapTo=(from,to)=>to+Math.PI*2*Math.round((from-to)/(Math.PI*2));
 const api={
  // ---- Russian roulette vs bots ----
  rrReset(st){const U=st.table.userData;for(const c of U.pot)st.table.remove(c);U.pot=[];for(const x of U.stacks)x.visible=true;U.flag.scale.set(.001,1,1);U.burst.scale.set(.001,.001,1);U.fast=false;
   for(const s of U.seats){s.out=false;s.tag.material.map=s.nameT;s.tag.material.needsUpdate=true;s.tag.visible=s.k>0;if(s.bot){s.bot.group.rotation.set(0,0,0);s.bot.group.position.y=0;s.bot.setState('idle')}}},
  // outcome {seat, turns:[[player,bang]], winner} from Nova's server: seats are renumbered so you are seat 0
  async rrPlay(st,o,coins,onTurn){const U=st.table.userData,T=t=>U.fast?t*.45:t;api.rrReset(st);const phys=p=>(p-o.seat+4)%4;
   // everyone antes the same bet: each stack slides into the pot
   for(const s of U.seats){const c=chipStack(coins);c.position.copy(s.betAt);U.stacks[s.k].visible=false;st.table.add(c);U.pot.push(c);s.bot?.setState('pass');window.__casinoSfx?.('chip');await run(.3,k=>{c.position.lerpVectors(s.betAt,s.potAt,ease(k));c.position.y+=Math.sin(Math.PI*k)*.08});s.bot?.setState('idle')}
   let fresh=true;
   for(const [p,bang] of o.turns){const s=U.seats[phys(p)];
    if(fresh){window.__casinoSfx?.('roll');const d0=U.drum.rotation.x;await run(T(.8),k=>{U.drum.rotation.x=d0+(1-Math.pow(1-k,3))*Math.PI*8;U.spin.position.y=RR_H+.01+Math.sin(Math.PI*k)*.04});fresh=false}
    const a0=U.spin.rotation.y,a1=wrapTo(a0,s.a);await run(T(.5),k=>U.spin.rotation.y=a0+(a1-a0)*ease(k));
    await run(T(.45),()=>{});
    if(!bang){window.__casinoSfx?.('tick');const d=U.drum.rotation.x;await run(T(.16),k=>U.drum.rotation.x=d+k*Math.PI/3);onTurn?.(s.k,false);await run(T(.2),()=>{});continue}
    // BANG: the flag pops out with confetti, that seat is out
    window.__casinoSfx?.('bang');await run(.16,k=>{U.flag.scale.set(Math.max(.001,k),1,1);const b=.001+ease(k)*.5;U.burst.scale.set(b,b*.5,1)});
    const tipW=U.burst.getWorldPosition(V());confetti(tipW,80,.8);s.out=true;s.tag.material.map=s.outT;s.tag.material.needsUpdate=true;s.tag.visible=true;onTurn?.(s.k,true);if(s.k===0)U.fast=true;
    if(s.bot){const gB=s.bot.group;await run(.5,k=>{gB.rotation.z=Math.sin(Math.min(1,k*1.6)*Math.PI/2)*.55-(k>.62?(k-.62)/.38*.33:0);gB.position.y=-Math.sin(k*Math.PI)*.05})}else await run(.5,()=>{});
    await run(T(.35),()=>{});await run(.2,k=>{U.flag.scale.set(Math.max(.001,1-k),1,1);const b=.001+(1-k)*.5;U.burst.scale.set(b,b*.5,1)});fresh=true}
   // the last one left takes the pot
   const w=U.seats[phys(o.winner)];w.tag.material.map=w.winT;w.tag.material.needsUpdate=true;w.tag.visible=true;
   const from=U.pot.map(c=>c.position.clone());await run(.6,k=>U.pot.forEach((c,i)=>{c.position.lerpVectors(from[i],w.betAt.clone().add(V((i%2-.5)*.08,0,(i>>1)*.08-.04)),ease(k));c.position.y+=Math.sin(Math.PI*k)*.12}));
   if(w.k===0){shower(st.table.localToWorld(w.betAt.clone().add(V(0,.1,0))),coins>=10000?90:45,1);confetti(st.table.localToWorld(V(0,RR_H+.3,0)),120,1)}
   else if(w.bot){w.bot.setState('shoot');await run(1.1,()=>{});w.bot.setState('idle')}},
  // ---- blackjack ----
  // deal or update the cards on a table: show `hand` ({player:[...], dealer:[...]}); new cards fly in from the shoe
  async bjShow(st,hand,{fast=false}={}){const t=st.table,U=t.userData;const want=[...hand.player.map((c,i)=>({who:'p',i,c})),...hand.dealer.map((c,i)=>({who:'d',i,c}))];
   // deal order like a real table: player, dealer, player, dealer, then extras
   want.sort((a,b)=>(a.i-b.i)||(a.who==='p'?-1:1));
   for(const w of want){let card=st.cards.find(x=>x.userData.who===w.who&&x.userData.i===w.i);const n=w.who==='p'?hand.player.length:hand.dealer.length,base=w.who==='p'?U.playerAt:U.dealerAt;
    const target=base.clone().add(V(0,w.i*.0015,(w.i-(n-1)/2)*.15));
    if(!card){card=makeCard(w.c);card.userData.who=w.who;card.userData.i=w.i;st.cards.push(card);t.add(card);card.position.copy(U.shoe);card.rotation.set(0,0,Math.PI);
     st.dealer?.setState('pass');const from=U.shoe.clone(),fromRot=Math.PI,toRot=w.c==='??'?Math.PI:0;
     await run(fast?.05:.38,(k)=>{const e=ease(k);card.position.lerpVectors(from,target,e);card.position.y+=Math.sin(Math.PI*k)*.22;card.rotation.z=fromRot+(toRot-fromRot)*e;card.rotation.y=(1-e)*.6});
     st.dealer?.setState('idle');window.__casinoSfx?.('card')}
    else{card.position.copy(target);if(card.userData.code!==w.c){// hole card flips over
      const was=card.rotation.z;setCardFace(card,w.c);await run(fast?.05:.35,k=>{card.rotation.z=Math.PI*(1-ease(k));card.position.y=target.y+Math.sin(Math.PI*k)*.08});card.rotation.z=0;window.__casinoSfx?.('card')}}}},
  bjClear(st){for(const c of st.cards)st.table.remove(c);st.cards=[];if(st.chips){st.table.remove(st.chips);st.chips=null}},
  async bjBet(st,amount){if(st.chips)st.table.remove(st.chips);const s=chipStack(amount),U=st.table.userData;s.position.copy(U.bet).add(V(.25,0,0));st.table.add(s);st.chips=s;await run(.3,k=>{s.position.lerpVectors(U.bet.clone().add(V(.25,0,0)),U.bet,ease(k))});window.__casinoSfx?.('chip')},
  // chips go to the player (win) or get swept to the dealer (lose)
  async bjSettle(st,net){const s=st.chips,U=st.table.userData;if(!s)return;if(net>0){const add=chipStack(net);add.position.copy(U.dealerAt).add(V(-.1,0,0));st.table.add(add);await run(.45,k=>add.position.lerpVectors(U.dealerAt,U.bet.clone().add(V(0,0,.12)),ease(k)));shower(st.table.localToWorld(U.bet.clone().add(V(0,.1,0))),18,.5);await run(.5,k=>{for(const x of [s,add])x.position.x=U.bet.x+ease(k)*.5});st.table.remove(add)}
   else if(net<0)await run(.45,k=>s.position.lerpVectors(U.bet,U.dealerAt,ease(k)));st.table.remove(s);st.chips=null},
  // ---- slots ----
  async slotSpin(st,result,mult){const m=st.machine.userData;m.lever=1;window.__casinoSfx?.('lever');
   const now=performance.now()/1000;m.reels.forEach((r,i)=>{const idx=Math.max(0,SYMS.indexOf(result[i])),theta=(idx+.5)/6*Math.PI*2-Math.PI/2;const turns=4+i*2,base=r.angle-((r.angle%(Math.PI*2))+Math.PI*2)%(Math.PI*2);r.from=r.angle;r.target=base+Math.PI*2*turns+theta;r.t0=now+.15;r.dur=1.2+i*.55});
   await run(2.6,()=>{});if(mult>0){m.win=mult>=40?4:2;shower(st.machine.localToWorld(m.tray.clone()),mult>=100?120:mult>=40?70:30,mult>=40?1.3:1)}},
  // ---- coin flip ----
  async flipToss(st,side){const c=st.stand.userData.coin;window.__casinoSfx?.('flip');const spins=6+Math.floor(Math.random()*3),end=Math.PI*2*spins+(side==='tails'?Math.PI:0);
   await run(1.5,k=>{const h=4*1.9*k*(1-k);c.position.y=1.06+h;c.rotation.x=end*ease(Math.min(1,k*1.05));c.rotation.z=Math.sin(k*9)*.15*(1-k)});c.position.y=1.06;c.rotation.x=side==='tails'?Math.PI:0;
   await run(.25,k=>{c.position.y=1.06+Math.sin(Math.PI*k)*.06});window.__casinoSfx?.('land')},
 async rouletteSpin(st,number){const U=st.table.userData,N=37,i=Math.max(0,ORDER.indexOf(number)),th=-((i+.5)/N*Math.PI*2-Math.PI/2);const T=4.6,W0=U.wheelAngle,om=5;U.spin=true;
   const Wt=t=>W0+om*(t-t*t/(2*T)),tLand=3.3,landB=th+Wt(tLand),A=Math.PI*6;window.__casinoSfx?.('roll');
   await run(T,k=>{const t=k*T,W=Wt(t);U.wheel.rotation.y=W;let b,r;if(t<tLand){b=landB-A*(1-ease(t/tLand));r=t<2.7?.47:.47-.09*ease((t-2.7)/.6)}else{b=th+W;r=.38}
    const bounce=t>2.7&&t<3.6?Math.abs(Math.sin(t*18))*.02*(1-(t-2.7)/.9):0;U.ball.position.set(U.center.x+Math.sin(b)*r,U.center.y+.012+bounce,U.center.z+Math.cos(b)*r)});
   U.wheelAngle=Wt(T);U.ballTheta=th;U.spin=false;window.__casinoSfx?.('land')},
  // station signs hide while a game is open (they'd block the view)
  showLabels(v){for(const l of LABELS)l.visible=v},
  wheelRisk(st,risk){st.risk=risk;const U=st.wheel.userData;U.face.material.map?.dispose();U.face.material.map=prizeTex(WHEEL_TABLES[risk]);U.face.material.needsUpdate=true},
  async wheelSpin(st,segment,mult){const U=st.wheel.userData,N=U.N,step=Math.PI*2/N,base=U.angle,cur=((base%(Math.PI*2))+Math.PI*2)%(Math.PI*2),target=base-cur+Math.PI*2*5+segment*step;U.spinning=true;
   await run(5.2,k=>{const e=1-Math.pow(1-k,3);U.angle=base+(target-base)*e;U.spinner.rotation.x=U.angle;const seg=Math.floor(U.angle/step+.5);if(seg!==U.lastSeg){U.lastSeg=seg;U.flapKick=1;window.__casinoSfx?.('tick')}});
   U.angle=target;U.spinning=false;if(mult>0){U.win=mult>=10?4:2;shower(st.wheel.localToWorld(V(1.2,1.4,0)),mult>=10?110:mult>=2?50:25,mult>=10?1.4:1)}},
  shower};
 // everything fully inside the hall (tables, machines, dealers, chandeliers... ~1000 pieces) lives in its own group
 // that is only in the scene when the camera is near: from the plaza or the courts the game never touches it.
 // The outside walls, doors and marquee stay, so the building never pops in.
 const inner=new THREE.Group();inner.position.copy(g.position);inner.rotation.copy(g.rotation);inner.scale.copy(g.scale);
 {const bb=new THREE.Box3();g.updateMatrixWorld(true);for(const c of [...g.children]){bb.setFromObject(c);if(bb.isEmpty())continue;const a=g.worldToLocal(bb.min.clone()),b=g.worldToLocal(bb.max.clone());
  if(Math.max(a.x,b.x)<HX-1&&Math.min(a.x,b.x)>-HX+1&&Math.max(a.z,b.z)<HZ-1&&Math.min(a.z,b.z)>-HZ+1)inner.add(c)}}
 scene.add(inner);let innerFar=false;const center=g.position.clone(),FAR=80;
 // colours the lights flip between every frame: made once (a new colour per bulb per frame made the garbage collector stutter)
 const CC={white:new THREE.Color(0xffffff),bulb:new THREE.Color(0x8a5a10),blade:new THREE.Color(0x7a4a14),warm:new THREE.Color(0xfff2c0),dim:new THREE.Color(0x3a2a10),tmp:new THREE.Color(),e:new THREE.Euler()};
 // ---- from inside the hall the park can only be seen through the entrance: outside things that can't be seen through
 //      it skip drawing (about half the draw calls in here). Anything inside the hall (you, other players, the ball,
 //      effects) always draws. Uses a spare layer, so it never fights the game's own hiding or the distance culling. ----
 const HIDE=1<<29,hidden=new Map(),outside=[],own=new Set(),SP=new THREE.Sphere(),lc=V(),planes=[0,1,2,3].map(()=>new THREE.Plane());let listAt=0;
 g.updateMatrixWorld(true);const door=[V(HX+.3,-.5,-5.4),V(HX+.3,-.5,5.4),V(HX+.3,HH+.3,5.4),V(HX+.3,HH+.3,-5.4)].map(v=>g.localToWorld(v)),doorMid=g.localToWorld(V(HX+.3,HH/2,0)),beyond=V();
 const unhide=()=>{for(const [o,m] of hidden)if(o.layers.mask===HIDE)o.layers.mask=m;hidden.clear()};
 const inHall=v=>{lc.copy(v);g.worldToLocal(lc);return lc.x<HX+.3&&lc.x>-HX&&Math.abs(lc.z)<HZ&&lc.y<HH+.5};
 function portal(cam){const now=performance.now();lc.copy(cam);g.worldToLocal(lc);if(!(lc.x<HX-1&&lc.x>-HX&&Math.abs(lc.z)<HZ&&lc.y<HH)){if(hidden.size)unhide();return}
  if(now>=listAt){listAt=now+1000;outside.length=0;own.clear();g.traverse(o=>own.add(o));inner.traverse(o=>own.add(o));
   scene.traverse(o=>{if((o.isMesh&&!o.isInstancedMesh||o.isSprite)&&o.frustumCulled&&!own.has(o))outside.push(o)})}
  beyond.subVectors(doorMid,cam).setLength(50).add(doorMid);   // a point seen straight through the middle of the doorway
  for(let i=0;i<4;i++){const pl=planes[i].setFromCoplanarPoints(cam,door[i],door[(i+1)%4]);if(pl.distanceToPoint(beyond)<0)pl.negate()}
  for(const o of outside){if(o.isSprite){SP.center.setFromMatrixPosition(o.matrixWorld);SP.radius=Math.max(o.scale.x,o.scale.y)}else{const b=o.boundingSphere||(o.geometry.boundingSphere||(o.geometry.computeBoundingSphere(),o.geometry.boundingSphere));if(!b){continue}SP.copy(b).applyMatrix4(o.matrixWorld)}
   let see=inHall(SP.center);if(!see){see=true;const r=-(SP.radius+6);for(const pl of planes)if(pl.distanceToPoint(SP.center)<r){see=false;break}}
   if(!see){if(o.layers.mask!==HIDE){hidden.set(o,o.layers.mask);o.layers.mask=HIDE}}else if(o.layers.mask===HIDE){o.layers.mask=hidden.get(o)??1;hidden.delete(o)}}}
 return {group:g,inner,stations,api,tick(t,dt=1/60,cam){
   if(cam)portal(cam);else if(hidden.size)unhide();
   const far=!!cam&&cam.distanceTo(center)>FAR;if(far!==innerFar){innerFar=far;if(far)scene.remove(inner);else scene.add(inner)}
   if(far){for(const a of [...anims]){a.t+=dt;const k=Math.min(1,a.t/a.dur);try{a.step(k)}catch{}if(k>=1){anims.delete(a);a.done()}}return}
   for(const s of stations)s.ring.material.opacity=.55+.4*Math.sin(t*3);
   for(const c of chand)c.rotation.y=t*.15;
   for(const [i,n] of neon.entries())n.material.color.setHSL((t*.05+i*.15)%1,1,.6);
   // marquee bulbs chase around the arch
   for(let i=0;i<NB;i++){const on=((i+Math.floor(t*12))%4)===0;mb.setColorAt(i,on?CC.white:CC.bulb)}mb.instanceColor.needsUpdate=true;
   for(const d of dealers)d.update(dt,0,{});
   for(const d of dice)d.rotation.y+=dt*.15;
   for(const bb of blades){const n=bb.count,st=Math.floor(t*16);for(let i=0;i<n;i++)bb.setColorAt(i,((i+st)%5===0)?CC.white:CC.blade);bb.instanceColor.needsUpdate=true}
   for(let i=0;i<24;i++)cb.setColorAt(i,((i+Math.floor(t*8))%3===0)?CC.white:CC.bulb);cb.instanceColor.needsUpdate=true;
   for(const st of stations){if(st.kind==='roulette'){const U=st.table.userData;if(!U.spin){U.wheelAngle+=dt*.25;U.wheel.rotation.y=U.wheelAngle;if(U.ballTheta!=null){const b=U.ballTheta+U.wheelAngle;U.ball.position.set(U.center.x+Math.sin(b)*.38,U.center.y+.012,U.center.z+Math.cos(b)*.38)}}}
    if(st.kind==='wheel'){const U=st.wheel.userData;U.flapKick=Math.max(0,(U.flapKick||0)-dt*8);U.flap.rotation.x=-.6*U.flapKick;U.win=Math.max(0,(U.win||0)-dt);const fast=U.win>0;
     for(let i=0;i<U.NB;i++){const on=((i+Math.floor(t*(fast?22:6)))%(fast?2:4))===0;U.bulbs.setColorAt(i,on?(fast?CC.tmp.setHSL((t*2+i*.03)%1,1,.6):CC.warm):CC.dim)}U.bulbs.instanceColor.needsUpdate=true;if(!U.spinning){U.angle+=dt*.05;U.spinner.rotation.x=U.angle}}}
   for(const st of stations){
    if(st.machine){const m=st.machine.userData;const now=performance.now()/1000;
     for(const r of m.reels){if(r.target!=null){const k=Math.min(1,Math.max(0,(now-r.t0)/r.dur));const e=1-Math.pow(1-k,3);r.angle=r.from+(r.target-r.from)*e;if(k>=1){r.angle=r.target;r.target=null;window.__casinoSfx?.('reel')}}else r.angle+=0;r.spin.rotation.z=-r.angle}
     m.lever=Math.max(0,m.lever-dt*1.6);m.leverPivot.rotation.z=-Math.sin(Math.min(1,m.lever)*Math.PI)*1.1;
     m.win=Math.max(0,m.win-dt);const fast=m.win>0;for(let i=0;i<m.bulbN;i++){const on=((i+Math.floor(t*(fast?24:5)))%(fast?2:3))===0;m.bulbs.setColorAt(i,on?(fast?CC.tmp.setHSL((t*2+i*.05)%1,1,.6):CC.warm):CC.dim)}m.bulbs.instanceColor.needsUpdate=true;
     m.topper.material.emissiveIntensity=fast?.6+.6*Math.abs(Math.sin(t*14)):.6}
    if(st.stand&&!anims.size)st.stand.userData.coin.rotation.y=t*.6}
   for(const a of [...anims]){a.t+=dt;const k=Math.min(1,a.t/a.dur);try{a.step(k)}catch{}if(k>=1){anims.delete(a);a.done()}}
   // coins
   let n=0;for(let i=coins.length-1;i>=0;i--){const c=coins[i];c.life-=dt;if(c.life<=0){coins.splice(i,1);continue}c.v.y-=12*dt;c.p.addScaledVector(c.v,dt);if(c.p.y<.03){c.p.y=.03;c.v.y=Math.abs(c.v.y)*.35;c.v.x*=.6;c.v.z*=.6;c.w.multiplyScalar(.6)}c.r.addScaledVector(c.w,dt)}
   for(const c of coins){tmpQ.setFromEuler(CC.e.set(c.r.x,c.r.y,0));tmpM.compose(c.p,tmpQ,tmpS);coinMesh.setMatrixAt(n++,tmpM)}coinMesh.count=n;coinMesh.instanceMatrix.needsUpdate=true;
   let m=0;for(let i=conf.length-1;i>=0;i--){const c=conf[i];c.life-=dt;if(c.life<=0||c.p.y<.02&&c.life<.3){conf.splice(i,1);continue}c.v.y-=6*dt;c.v.multiplyScalar(1-1.8*dt);c.v.y=Math.max(c.v.y,-1.1);c.p.addScaledVector(c.v,dt);if(c.p.y<.02){c.p.y=.02;c.v.set(0,0,0);c.w.set(0,0,0)}c.r.addScaledVector(c.w,dt)}
   for(let i=0;i<conf.length;i++){const c=conf[i];tmpQ.setFromEuler(CC.e.set(c.r.x,c.r.y,c.r.z));tmpM.compose(c.p,tmpQ,tmpS);confMesh.setMatrixAt(m++,tmpM)}confMesh.count=m;confMesh.instanceMatrix.needsUpdate=true}}}
