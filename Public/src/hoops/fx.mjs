// Nova Park effects: the make effects sold in the shop (they go off at the hoop when you score) and the
// body effects the owner tools use (lightning knock-downs, launches, ice blocks, shrink/grow, dance, big heads).
// Body effects are applied after each frame's animation, so they sit on top of whatever the player is doing.
import * as THREE from '/vendor/three/three.module.min.js';
import {COURT,RIM_X} from './arena.mjs?v=5';
import {tier} from './perf.mjs?v=16';
import {XMAS_FX} from './xmas-shop.mjs?v=2';
import {xmasMakers} from './fx-xmas.mjs?v=10';
import {xmasMakers2} from './fx-xmas2.mjs?v=10';
import {makeBell,prewarmBells,starTex,bellIce,bellGem} from './bells.mjs?v=6';
import {PACK,DUNK_PACK,AURAS,packMakers} from './fx-pack.mjs?v=11';
import {PACK2,DUNK_PACK2,DANCES,packMakers2} from './fx-pack2.mjs?v=11';
import {SECRETS,secretMakers} from './fx-secret.mjs?v=55';
import {warriorMakers,WARRIOR_IDS,WARRIOR_PAL,DESTROYER_PAL} from './fx-warrior.mjs?v=9';
import {secretMakers2} from './fx-secret2.mjs?v=6';
import {secretMakers3} from './fx-secret3.mjs?v=20';
import {skeletonMakers} from './fx-skeleton.mjs?v=4';
import {cheMakers} from './fx-che.mjs?v=12';
import {gynoMakers} from './fx-gyno.mjs?v=6';
import {rackstarMakers} from './fx-rackstar.mjs?v=9';
export {SECRETS};
export {DANCES};
import {FINISHERS,finishMakers} from './fx-finish.mjs?v=12';
export {FINISHERS};
export {AURAS};

// [id, name, price, tier, description]
export const EFFECTS=[
 ['sparks','Spark Shower',10000,'Common','Orange sparks burst off the rim'],
 ['bubbles','Bubble Pop',12000,'Common','Shiny soap bubbles drift up off the rim and pop'],
 ['hearts','Hearts',15000,'Common','Hearts float up from the rim'],
 ['confetti','Confetti Cannon',20000,'Common','Party confetti rains on the court'],
 ['fireflies','Firefly Night',30000,'Rare','The sky dims and glowing fireflies swarm the court'],
 ['fire','Fire Net',35000,'Rare','The rim and net catch fire'],
 ['neonrings','Neon Pulse',40000,'Rare','Neon rings pulse up out of the rim'],
 ['rainbow','Rainbow Arc',45000,'Rare','A rainbow arcs over the court and the sky brightens'],
 ['ice','Deep Freeze',50000,'Rare','The hoop freezes solid and shatters'],
 ['money','Money Rain',60000,'Rare','Cash rains down all over the court'],
 ['shockwave','Shockwave',75000,'Epic','A blast ring knocks everyone back'],
 ['sakura','Cherry Blossom',85000,'Epic','Pink petals swirl around the court and the sky blushes'],
 ['aurora','Aurora',90000,'Epic','The sky goes dark and northern lights roll in'],
 ['disco','Disco Court',95000,'Epic','A disco ball drops and lights the court up'],
 ['portal','Portal',100000,'Epic','A portal rips open above the rim, then snaps shut'],
 ['blizzard','Blizzard',105000,'Epic','A snowstorm blows in, frost spreads and the closest players freeze'],
 ['coderain','Code Rain',110000,'Epic','The sky turns into falling green code and the court glitches'],
 ['blackhole','Black Hole',120000,'Epic','A black hole opens at the rim, then implodes'],
 ['meteors','Meteor Shower',150000,'Legendary','Meteors rain down around the court'],
 ['tornado','Tornado',160000,'Legendary','A tornado tears across the court and throws people'],
 ['galaxysky','Galaxy Sky',180000,'Legendary','The sky turns into deep space with shooting stars'],
 ['thunder','Thunder God',200000,'Legendary','Lightning strikes every player near the court'],
 ['volcano','Volcano',220000,'Legendary','A volcano bursts out of the court and erupts'],
 ['firebird','Firebird',240000,'Legendary','A bird made of fire swoops through the hoop and bursts into feathers'],
 ['eclipse','Eclipse',260000,'Legendary','The moon covers the sun, the corona flares, then the day flashes back'],
 ['quake','Court Breaker',300000,'Mythic','The court cracks in half over lava, then slams shut'],
 ['supernova','Supernova',400000,'Mythic','A star explodes over the park and knocks everyone down'],
 ['energyclash','Energy Clash',450000,'Mythic','Two energy beams clash in the sky, then one blasts down and wrecks the court'],
 ['twinorbs','Twin Orbs',500000,'Mythic','A blue orb and a red orb spiral together into one huge orb that crashes down']];
// dunk effects: play when you dunk (instead of your make effect)
export const DUNKS=[
 ['dunk_rattle','Rim Rattle',15000,'Common','The rim flashes and sparks ring out on the slam'],
 ['dunk_fire','Fire Slam',50000,'Rare','A ring of fire blasts out from the rim'],
 ['dunk_ice','Frost Slam',60000,'Rare','Ice spikes burst out of the floor and freeze the closest players'],
 ['dunk_lightning','Thunder Dunk',70000,'Rare','Lightning hits the rim the moment you slam it'],
 ['dunk_glass','Glass Breaker',120000,'Epic','The backboard shatters into pieces, then comes back'],
 ['dunk_shock','Sonic Boom',140000,'Epic','A sonic boom rips out of the rim and knocks everyone close down'],
 ['dunk_crater','Meteor Slam',180000,'Legendary','The court cracks into a crater and everyone falls'],
 ['dunk_galaxy','Star Slam',220000,'Legendary','The sky flips to space and a spinning galaxy explodes out of the rim'],
 ['dunk_poster','Posterizer',300000,'Mythic','Spotlights, fireworks and POSTERIZED across the sky'],
 ['dunk_split','Earth Splitter',400000,'Mythic','The ground splits to half court and rock pillars throw players in the air']];
// colour themes some effects can be played in: [id, label, colours, swatch css]
const css=n=>'#'+n.toString(16).padStart(6,'0');
// the effect pack adds 50 make effects and 10 dunk effects; lists stay in price order
EFFECTS.push(...PACK,...PACK2,...SECRETS);EFFECTS.sort((a,b)=>a[2]-b[2]);DUNKS.push(...DUNK_PACK,...DUNK_PACK2);DUNKS.sort((a,b)=>a[2]-b[2]);
// the Christmas drop (xmas-shop.mjs): make effects, a dunk and an aura
for(const r of XMAS_FX)(r[7]==='dunk'?DUNKS:r[7]==='aura'?AURAS:EFFECTS).push(r.slice(0,7));
export const PALETTES={
 energyclash:[['classic','Blue vs Gold',{a1:0x3cc8ff,a2:0x1a5cff,b1:0xffb020,b2:0xff5a10}],['crimson','Red vs Violet',{a1:0xff3d5a,a2:0xb0001a,b1:0xa66bff,b2:0x5a1aff}],['toxic','Green vs Pink',{a1:0x38ff7a,a2:0x0a9a3a,b1:0xff5cd0,b2:0xc0108a}],['void','Violet vs Cyan',{a1:0xb06bff,a2:0x5a10d0,b1:0x3ce0ff,b2:0x0a8ab0}],['inferno','Orange vs Ice',{a1:0xff7a1a,a2:0xc02a00,b1:0x9fe6ff,b2:0x3c8cff}]],
 owner_bells:[['emerald','Emerald',{gem:0x2bff88,mid:0x7dffb6,light:0xc8ffe0,sky:0x06c45e,dark:0x010f07}],['sapphire','Sapphire',{gem:0x3c9dff,mid:0x8cc4ff,light:0xd4e8ff,sky:0x0b5ed4,dark:0x01071a}],['ruby','Ruby',{gem:0xff3d5a,mid:0xff8a9a,light:0xffd0d6,sky:0xc40e2a,dark:0x140106}],
  ['amethyst','Amethyst',{gem:0xa66bff,mid:0xc9a6ff,light:0xeadcff,sky:0x6a1fd4,dark:0x0a0318}],['rose','Rose',{gem:0xff5cc1,mid:0xff9ad8,light:0xffd6ef,sky:0xc4128a,dark:0x140110}],['diamond','Pure Ice',{gem:0xbfe6ff,mid:0xe0f2ff,light:0xffffff,sky:0x7aa8c8,dark:0x05070a}],['rainbow','Rainbow',{gem:0xff3d5a,mid:0xff8a9a,light:0xffffff,sky:0xc40e2a,dark:0x05050a,rainbow:true}]],
 twinorbs:[['classic','Blue + Red',{a:0x3c7dff,b:0xff2a3a,m:0xa040ff}],['toxic','Green + Magenta',{a:0x38ff7a,b:0xff3dd6,m:0xe8e0ff}],['solar','Cyan + Orange',{a:0x3ce0ff,b:0xff7a1a,m:0xfff0c0}]]};
for(const id of WARRIOR_IDS)PALETTES[id]=id==='war_destroyer'?DESTROYER_PAL:WARRIOR_PAL;
for(const L of Object.values(PALETTES))for(const p of L){const c=p[2];p[3]=css(c.a1??c.gem??c.a)+','+css(c.b1??c.mid??c.b)}
// the palette for an effect (unknown or missing choice falls back to the first)
function pal(id,opts){const L=PALETTES[id];const p=(L.find(x=>x[0]===opts?.color)||L[0])[2];const o={...p};for(const k in p)if(typeof p[k]==='number')o[k+'Css']=css(p[k]);return o}
// owner-only: plays on a made 3 instead of the usual make effect
export const OWNER_FX=[['owner_bells','Iced Out Bells',0,'Owner','Two iced-out diamond bells dance over the court, clash, and turn the whole sky green. Plays on 3-pointers.'],
 ['owner_gyno','Gynecologist',0,'Owner','Green rings rise round the court, a green beam slams the hoop and turns the sky green, then two iced-out chains (the YVL piece and the spiked pendant) dangle over the court and crash into the hoop. Plays on 3-pointers.'],
 ['owner_rackstar','Black Rackstar',0,'Owner','The park goes black and red bass bars bounce round the court, then on the drop a red beam slams the hoop, the floor cracks red, laser fans sweep the court and a giant black star spins over it. Plays on 3-pointers.'],
 ['owner_che','Che',0,'Owner','A giant purple beam slams into the hoop, the sky and court turn purple, and two diamond-crowned chrome skulls circle the court to the bass, clash, spin and crash into the hoop. Plays on 3-pointers.'],
 ['owner_skeleton','Skeleton',0,'Owner','The sky bleeds red, red equalizer bars dance round the court, red stars crash down, and three pins circle the court before smashing into the hoop. Plays on 3-pointers.']];
export const TIER_COLOR={Common:'#9aa3b5',Rare:'#3c9dff',Epic:'#a66bff',Legendary:'#ff7a2f',Mythic:'#ff3d5a',Secret:'#3dff4a',Bundle:'#ff5a1f',Holiday:'#e8363f',Owner:'#2bff88'};

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const ease=k=>k<0?0:k>1?1:k*k*(3-2*k);
function spriteTex(kind){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');
 if(kind==='square'){g.fillStyle='#fff';g.fillRect(14,20,36,24)}else{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.7)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
// flowing energy for beams and blasts (built once): bright streaks running along the length, with turbulence
let ENERGY=null;function energyTex(){if(ENERGY)return ENERGY;const c=document.createElement('canvas');c.width=256;c.height=512;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,256,512);
 for(let i=0;i<70;i++){const x=Math.random()*256,w=1+Math.random()*7,gr=g.createLinearGradient(0,0,0,512);const a=.25+Math.random()*.6;gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(Math.random()*.4+.1,'rgba(255,255,255,'+a+')');gr.addColorStop(Math.random()*.3+.6,'rgba(255,255,255,'+a*.6+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,0,w,512)}
 for(let i=0;i<260;i++){const x=Math.random()*256,y=Math.random()*512,r=4+Math.random()*26,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(255,255,255,'+(.2+Math.random()*.4)+')');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
 ENERGY=new THREE.CanvasTexture(c);ENERGY.wrapS=ENERGY.wrapT=THREE.RepeatWrapping;ENERGY.repeat.set(2,3);return ENERGY}
// soap bubble: clear middle, shiny rim and a highlight
let BUB=null;function bubbleTex(){if(BUB)return BUB;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,18,32,32,31);gr.addColorStop(0,'rgba(255,255,255,0.05)');gr.addColorStop(.8,'rgba(255,255,255,0.35)');gr.addColorStop(.95,'rgba(255,255,255,0.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
 g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.ellipse(22,20,6,3.5,-.7,0,Math.PI*2);g.fill();BUB=new THREE.CanvasTexture(c);return BUB}
// falling green code for the sky
let CODE=null;function codeTex(){if(CODE)return CODE;const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,512,512);g.font='bold 15px monospace';g.textAlign='center';const CH='0123456789ABCDEF<>/=+*#';
 for(let x=8;x<512;x+=16){const head=Math.random()*512,len=120+Math.random()*260;for(let y=0;y<512;y+=16){const d=((head-y)%512+512)%512;if(d>len)continue;const k=1-d/len;g.fillStyle=d<16?'rgba(220,255,230,'+(.95)+')':'rgba(40,255,120,'+(k*.85)+')';g.fillText(CH[Math.floor(Math.random()*CH.length)],x,y)}}
 CODE=new THREE.CanvasTexture(c);CODE.colorSpace=THREE.SRGBColorSpace;CODE.wrapS=CODE.wrapT=THREE.RepeatWrapping;CODE.repeat.set(6,3);return CODE}
// the sun's corona: a glowing ring with soft rays
let COR=null;function coronaTex(){if(COR)return COR;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.translate(128,128);
 for(let i=0;i<90;i++){const a=Math.random()*Math.PI*2,l=60+Math.random()*68;g.strokeStyle='rgba(255,255,255,'+(.05+Math.random()*.12)+')';g.lineWidth=1+Math.random()*3;g.beginPath();g.moveTo(Math.cos(a)*46,Math.sin(a)*46);g.lineTo(Math.cos(a)*l,Math.sin(a)*l);g.stroke()}
 const gr=g.createRadialGradient(0,0,40,0,0,128);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.12,'rgba(255,255,255,.7)');gr.addColorStop(.4,'rgba(255,255,255,.18)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.beginPath();g.arc(0,0,128,0,Math.PI*2);g.fill();COR=new THREE.CanvasTexture(c);return COR}
// shared green aurora texture (built once)
let AUR=null;function greenAurora(){if(AUR)return AUR;const ac=document.createElement('canvas');ac.width=512;ac.height=128;const ag=ac.getContext('2d');for(let x=0;x<512;x+=2){const h=.5+.5*Math.sin(x*.045)*Math.sin(x*.011+1),gr=ag.createLinearGradient(0,128,0,0);gr.addColorStop(0,'rgba(255,255,255,'+(.95*h)+')');gr.addColorStop(.5,'rgba(230,230,230,'+(.45*h)+')');gr.addColorStop(1,'rgba(160,160,160,0)');ag.fillStyle=gr;ag.fillRect(x,0,2,128)}
 AUR=new THREE.CanvasTexture(ac);AUR.wrapS=THREE.RepeatWrapping;AUR.repeat.x=3;return AUR}
let SOFT=null,SQUARE=null,HEART=null,BILL=null,PETAL=null;
function heartTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.beginPath();g.moveTo(32,54);g.bezierCurveTo(6,36,4,14,20,12);g.bezierCurveTo(28,11,32,18,32,22);g.bezierCurveTo(32,18,36,11,44,12);g.bezierCurveTo(60,14,58,36,32,54);g.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function billTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#e8ffe8';g.fillRect(6,20,52,26);g.fillStyle='#9fd9a8';g.fillRect(10,24,44,18);g.fillStyle='#1d6b33';g.font='bold 18px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('$',32,34);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function petalTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#fff';g.beginPath();g.ellipse(32,32,12,22,.6,0,Math.PI*2);g.fill();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
function textSprite(text,color){const c=document.createElement('canvas');c.width=1024;c.height=256;const g=c.getContext('2d');g.font='italic 900 170px "Barlow Condensed",system-ui';g.textAlign='center';g.textBaseline='middle';g.shadowColor=color;g.shadowBlur=40;g.fillStyle=color;g.fillText(text,512,132);g.shadowBlur=0;g.fillStyle='#fff';g.fillText(text,512,128);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,fog:false}));s.scale.set(28,7,1);return s}

export function createFx({scene,camera,sfx,shake,players,renderer,quality=()=>1,knock=null}){
 SOFT||=spriteTex('soft');SQUARE||=spriteTex('square');HEART||=heartTex();BILL||=billTex();PETAL||=petalTex();
 const live=new Set(),bodies=new Map();
 // effect flash lights: fewer on laptops (each one costs every lit pixel, even when it's off)
 const POOL=[];for(let i=0,n=tier()==='high'?4:tier()==='medium'?2:1;i<n;i++){const l=new THREE.PointLight(0xffffff,0,10,1.6);l.userData.busy=0;scene.add(l);POOL.push(l)}
 function pl(color,intensity,dist,at){const l=POOL.find(x=>!x.userData.busy)||POOL.reduce((a,b)=>a.userData.busy<b.userData.busy?a:b);l.userData.busy=performance.now();l.color.set(color);l.intensity=intensity;l.distance=dist;if(at)l.position.copy(at);return l}
 const freeL=(...ls)=>{for(const l of ls)if(l){l.intensity=0;l.userData.busy=0}};
 // full-screen flash (lightning, implosions)
 const flashEl=document.createElement('div');flashEl.className='fx-flash';flashEl.style.visibility='hidden';document.body.append(flashEl);
 function flash(color='#fff',alpha=.8,dur=.35){flashEl.style.mixBlendMode=parseInt(color.slice(1,3),16)<80?'normal':'screen';flashEl.style.transition='none';flashEl.style.background=color;flashEl.style.opacity=String(alpha);flashEl.offsetHeight;flashEl.style.transition='opacity '+dur+'s ease-out';flashEl.style.opacity='0';
  // a full-screen blended layer costs the compositor every frame even at opacity 0: drop it once faded
  flashEl.style.visibility='visible';clearTimeout(flashEl._t);flashEl._t=setTimeout(()=>{flashEl.style.mixBlendMode='normal';flashEl.style.visibility='hidden'},dur*1000+60)}
 // effects never stack: while one is playing (its own animations are still running, or its song is), a new one is
 // skipped instead of piling on top. Previews and game-winning finishers pass force and always play.
 let tagCur=null,holdUntil=0;const busyJobs=new Set();
 const HOLD=id=>/^owner_/.test(id)?20.5:/^secret_/.test(id)?13.5:/^fin_/.test(id)?7.6:1.2;
 const busy=()=>busyJobs.size>0||performance.now()<holdUntil;
 function add(dur,update,dispose){const e={t:0,dur,update,dispose};live.add(e);if(tagCur&&dur<60)busyJobs.add(e);return e}
 const own=[];const keep=o=>{own.push(o);return o};
 // custom shader materials (shock domes, lightning, disks...) are not disposed: disposing frees their compiled shader,
 // and the next time the effect plays the graphics card has to compile it again (a 200+ ms freeze on laptops).
 // Undisposed, the material itself is still garbage-collected; only its compiled shader stays cached.
 function remove(...objs){for(const o of objs){o.parent?.remove(o);o.traverse?.(n=>{n.geometry?.dispose?.();for(const m of [].concat(n.material||[]))if(m&&!m.userData?.shared&&!m.isShaderMaterial)m.dispose?.()})}}

 // ---- pooled sprays: small additive bursts (trails, motes, sparks called every frame) all share one big Points
 //      cloud per texture instead of each making its own geometry, material and draw call, which caused GC stalls ----
 const SPR=new Map(),SPR_N=8192,_p=new THREE.Vector3(),_v=new THREE.Vector3(),_c=new THREE.Color();
 function sprayPool(tx){let P=SPR.get(tx);if(P)return P;const N=SPR_N,F=n=>new Float32Array(n);
  P={pos:F(N*3),col:F(N*3),ps:F(N),base:F(N*3),vel:F(N*3),age:F(N),lives:F(N),delay:F(N),grav:F(N),drg:F(N),sz:F(N),head:0,hi:0,alive:0,stub:{pooled:true,material:{},position:new THREE.Vector3(),visible:true}};
  const geo=new THREE.BufferGeometry(),at=(a,n)=>new THREE.BufferAttribute(a,n).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position',at(P.pos,3));geo.setAttribute('color',at(P.col,3));geo.setAttribute('psize',at(P.ps,1));geo.setDrawRange(0,0);
  const mat=new THREE.PointsMaterial({size:1,map:tx,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,sizeAttenuation:true});
  mat.onBeforeCompile=sh=>{sh.vertexShader='attribute float psize;\n'+sh.vertexShader.replace('gl_PointSize = size;','gl_PointSize = size * psize;')};
  mat.customProgramCacheKey=()=>'spray-psize';mat.userData.shared=true;
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);P.geo=geo;P.pts=pts;SPR.set(tx,P);return P}
 function spray(tx,count,life,size,gravity,drag,make){const P=sprayPool(tx),N=SPR_N,{pos,col,ps,base,vel,age,lives,delay,grav,drg,sz}=P;
  for(let k=0;k<count;k++){const i=P.head;P.head=(i+1)%N;if(i+1>P.hi)P.hi=i+1;const j=i*3;
   _p.set(0,0,0);_v.set(0,0,0);_c.set(0xffffff);const o=make(k,_p,_v,_c)||{};
   pos[j]=_p.x;pos[j+1]=_p.y;pos[j+2]=_p.z;vel[j]=_v.x;vel[j+1]=_v.y;vel[j+2]=_v.z;base[j]=_c.r;base[j+1]=_c.g;base[j+2]=_c.b;col[j]=col[j+1]=col[j+2]=0;ps[i]=0;
   lives[i]=(o.life??life)*(.7+Math.random()*.6);delay[i]=o.delay||0;age[i]=0;grav[i]=gravity;drg[i]=drag;sz[i]=size}
  P.alive+=count;P.geo.setDrawRange(0,P.hi);return P.stub}
 function sprayTick(dt){for(const P of SPR.values()){if(!P.alive)continue;const {pos,col,ps,base,vel,age,lives,delay,grav,drg,sz}=P;let alive=0,lastD=-1,dr=1;
  for(let i=0;i<P.hi;i++){if(lives[i]<=0)continue;const j=i*3,a=(age[i]+=dt)-delay[i];
   if(a>lives[i]){lives[i]=0;ps[i]=0;col[j]=col[j+1]=col[j+2]=0;continue}alive++;if(a<0)continue;
   if(drg[i]!==lastD){lastD=drg[i];dr=Math.pow(lastD,dt*60)}
   vel[j+1]+=grav[i]*dt;vel[j]*=dr;vel[j+1]*=dr;vel[j+2]*=dr;pos[j]+=vel[j]*dt;pos[j+1]+=vel[j+1]*dt;pos[j+2]+=vel[j+2]*dt;
   const f=Math.min(1,(1-a/lives[i])*1.6);col[j]=base[j]*f;col[j+1]=base[j+1]*f;col[j+2]=base[j+2]*f;ps[i]=sz[i]}
  P.alive=alive;if(!alive){P.hi=0;P.head=0;P.geo.setDrawRange(0,0)}
  const A=P.geo.attributes;A.position.needsUpdate=A.color.needsUpdate=A.psize.needsUpdate=true}}

 // ---- particles: one Points cloud per burst, each particle with its own life, colour and delay ----
 function particles({count:want,life=1.4,size=.14,gravity=-9,drag=.985,additive=true,tex,make,step,parent=scene}){
  const count=Math.max(6,Math.round(want*quality()));
  if(additive&&!step&&parent===scene&&want<=16)return spray(tex||SOFT,count,life,size,gravity,drag,make);const pos=new Float32Array(count*3),col=new Float32Array(count*3),base=new Float32Array(count*3),vel=new Float32Array(count*3),age=new Float32Array(count),lives=new Float32Array(count),delay=new Float32Array(count);
  const p=V(),v=V(),c=new THREE.Color();let longest=0;
  for(let i=0;i<count;i++){p.set(0,0,0);v.set(0,0,0);c.set(0xffffff);const o=make(i,p,v,c)||{};pos.set([p.x,p.y,p.z],i*3);vel.set([v.x,v.y,v.z],i*3);base.set([c.r,c.g,c.b],i*3);lives[i]=(o.life??life)*(.7+Math.random()*.6);delay[i]=o.delay||0;longest=Math.max(longest,lives[i]+delay[i])}
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const mat=new THREE.PointsMaterial({size,map:tex||SOFT,vertexColors:true,transparent:true,depthWrite:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending,sizeAttenuation:true});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;parent.add(pts);
  // normal-blended particles can't hide by turning black: park the unborn and the dead far below the floor instead
  const init=additive?null:pos.slice(),born=additive?null:new Uint8Array(count);if(!additive)for(let i=0;i<count;i++){if(delay[i]>0)pos[i*3+1]=-1e4;else born[i]=1}
  add(longest+.05,(k,t,dt)=>{const dr=Math.pow(drag,dt*60);for(let i=0;i<count;i++){const a=t-delay[i];const j=i*3;if(a<0||a>lives[i]){col[j]=col[j+1]=col[j+2]=0;if(born&&a>lives[i])pos[j+1]=-1e4;continue}if(born&&!born[i]){born[i]=1;pos[j]=init[j];pos[j+1]=init[j+1];pos[j+2]=init[j+2]}
    if(step)step(i,pos,vel,a,dt);else{vel[j+1]+=gravity*dt;vel[j]*=dr;vel[j+1]*=dr;vel[j+2]*=dr;pos[j]+=vel[j]*dt;pos[j+1]+=vel[j+1]*dt;pos[j+2]+=vel[j+2]*dt}
    const f=additive?Math.min(1,(1-a/lives[i])*1.6):1;col[j]=base[j]*f;col[j+1]=base[j+1]*f;col[j+2]=base[j+2]*f}
   geo.attributes.position.needsUpdate=geo.attributes.color.needsUpdate=true;if(!additive)mat.opacity=Math.min(1,(1-k)*4)},()=>remove(pts));return pts}
 function light(at,color,intensity,dist,dur){const l=pl(color,intensity,dist,at);add(dur,k=>{l.intensity=intensity*(1-k)},()=>freeL(l));return l}
 const rand=(a,b)=>a+Math.random()*(b-a);
 // sky overlay: a sphere just inside the sky dome (radius 400), centred on the camera, tinting or replacing the sky
 function sky({color=0x000000,alpha=.6,dur=4,inT=.6,outT=1.2,map=null,spin=0,additive=false}){const m=new THREE.Mesh(new THREE.SphereGeometry(380,48,24),new THREE.MeshBasicMaterial({color,map,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,blending:additive?THREE.AdditiveBlending:THREE.NormalBlending}));
  m.frustumCulled=false;m.renderOrder=-3;scene.add(m);add(dur,(k,t)=>{if(camera)m.position.copy(camera.position);m.material.opacity=alpha*Math.max(0,Math.min(ease(t/inT),ease((dur-t)/outT)));if(spin)m.rotation.y=t*spin},()=>remove(m));return m}
 let SPACE=null;function spaceTex(){if(SPACE)return SPACE;const c=document.createElement('canvas');c.width=2048;c.height=1024;const g=c.getContext('2d');g.fillStyle='#03030a';g.fillRect(0,0,2048,1024);
  for(const [x,y,r,col] of [[500,380,420,'rgba(120,60,255,.35)'],[1300,520,520,'rgba(255,60,150,.22)'],[1700,300,360,'rgba(40,140,255,.3)'],[900,700,300,'rgba(255,140,60,.16)']]){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
  g.save();g.translate(1024,512);g.rotate(-.35);const band=g.createLinearGradient(0,-140,0,140);band.addColorStop(0,'rgba(255,255,255,0)');band.addColorStop(.5,'rgba(220,210,255,.28)');band.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=band;g.fillRect(-1400,-140,2800,280);g.restore();
  for(let i=0;i<4200;i++){const b=Math.random();g.fillStyle='rgba(255,255,255,'+(.3+b*.7)+')';const sz=b>.985?2.6:b>.9?1.6:1;g.fillRect(Math.random()*2048,Math.random()*1024,sz,sz)}
  SPACE=new THREE.CanvasTexture(c);SPACE.colorSpace=THREE.SRGBColorSpace;return SPACE}
 function shootingStar(){const a=V(rand(-200,200),rand(110,170),rand(-200,200)),d=V(rand(-1,1),-rand(.2,.5),rand(-1,1)).normalize();if(camera)a.add(camera.position);
  particles({count:40,life:.6,size:1.4,gravity:0,make:(i,p,v,c)=>{p.copy(a).addScaledVector(d,i*1.2);v.copy(d).multiplyScalar(140);c.setHSL(.6,.4,.9);return {delay:i*.004}}})}
 const sph=(v,s)=>{const u=Math.random()*2-1,a=Math.random()*Math.PI*2,r=Math.sqrt(1-u*u);return v.set(r*Math.cos(a)*s,u*s,r*Math.sin(a)*s)};

 // ---- lightning bolt from the sky to a point ----
 function bolt(to,{color=0xbfd8ff,height=42,knock=null,quiet=false}={}){
  const pts=[V(to.x+rand(-4,4),to.y+height,to.z+rand(-4,4))];const n=14;for(let i=1;i<n;i++){const k=i/n;pts.push(V(THREE.MathUtils.lerp(pts[0].x,to.x,k)+rand(-1.3,1.3)*(1-k*.6),THREE.MathUtils.lerp(pts[0].y,to.y,k),THREE.MathUtils.lerp(pts[0].z,to.z,k)+rand(-1.3,1.3)*(1-k*.6)))}pts.push(to.clone());
  const curve=new THREE.CatmullRomCurve3(pts,false,'catmullrom',.1),core=new THREE.Mesh(new THREE.TubeGeometry(curve,80,.07,5),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true})),glow=new THREE.Mesh(new THREE.TubeGeometry(curve,80,.32,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.45,blending:THREE.AdditiveBlending,depthWrite:false}));
  scene.add(core,glow);add(.55,k=>{const on=k<.15||(k>.25&&k<.4);core.material.opacity=on?1:.15*(1-k);glow.material.opacity=on?.5:.1*(1-k)},()=>remove(core,glow));
  // scorch mark
  const scorch=new THREE.Mesh(new THREE.CircleGeometry(1,28),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.55,depthWrite:false}));scorch.rotation.x=-Math.PI/2;scorch.position.set(to.x,.035,to.z);scene.add(scorch);add(5,k=>{scorch.material.opacity=.55*(1-ease(k))},()=>remove(scorch));
  particles({count:70,life:.8,size:.16,gravity:-12,make:(i,p,v,c)=>{p.copy(to).y+=.1;sph(v,rand(3,8));v.y=Math.abs(v.y)+2;c.setHSL(.58,.8,.75)}});
  light(V(to.x,to.y+2,to.z),color,90,30,.5);if(!quiet){flash('#dfe9ff',.85,.45);shake(.6)}sfx.crack?.(quiet?.5:1);
  if(knock)body(knock,'fall',2.8)}

 // ---- body effects on a player model group ----
 function body(group,kind,dur,arg){if(!group)return;const prev=bodies.get(group);if(prev?.ice)remove(prev.ice);const b={kind,t:0,dur,arg};bodies.set(group,b);
  if(kind==='freeze'){const ice=new THREE.Mesh(new THREE.BoxGeometry(1.1,2.3,1.1),new THREE.MeshStandardMaterial({color:0xaee6ff,transparent:true,opacity:.55,roughness:.08,metalness:.1,emissive:0x2a6a8a,emissiveIntensity:.35}));
   const edges=new THREE.LineSegments(new THREE.EdgesGeometry(ice.geometry),new THREE.LineBasicMaterial({color:0xe8fbff}));ice.add(edges);scene.add(ice);b.ice=ice;sfx.shimmer?.()}
  if(kind==='launch')sfx.whoosh?.();return b}
 const isDown=group=>{const b=bodies.get(group);return !!b&&['fall','launch','freeze'].includes(b.kind)};
 const headOf=g=>{let h=null;g.traverse(o=>{if(!h&&o.userData?.head)h=o.userData.head});return h};
 const wp=V();
 function tickBodies(dt){for(const [g,b] of bodies){b.t+=dt;const k=b.t/b.dur,end=b.t>=b.dur||!g.parent;
   if(end){g.rotation.z=0;g.scale.setScalar(1);const h=headOf(g);if(h)h.scale.setScalar(1);if(b.ice)remove(b.ice);bodies.delete(g);continue}
   if(b.kind==='fall'){const down=b.t<b.dur-.7?ease(b.t/.3):ease((b.dur-b.t)/.7);g.rotation.z=down*1.42;g.position.y+=down*.16}
   else if(b.kind==='stumble'){g.rotation.z=Math.sin(Math.PI*k)*.55}
   else if(b.kind==='launch'){g.position.y+=4*(b.arg||28)*k*(1-k);g.rotation.z=b.t*9;g.rotation.y+=b.t*4}
   else if(b.kind==='dance'){g.rotation.y+=b.t*7;g.position.y+=Math.abs(Math.sin(b.t*8))*.35}
   else if(b.kind==='scale'){const s=b.arg||1,e=Math.min(ease(b.t/.4),ease((b.dur-b.t)/.4));g.scale.setScalar(1+(s-1)*e)}
   else if(b.kind==='bighead'){const h=headOf(g);if(h)h.scale.setScalar(1+1.5*Math.min(ease(b.t/.3),ease((b.dur-b.t)/.3)))}
   else if(b.kind==='bellsmash'){const t=b.t,d=b.arg.dir,L=b.arg.lift;let x=0,y=0,z=0,s=1;
    if(t<1.2){y=L*ease(t/1.2);g.rotation.y+=dt*2}else if(t<1.9){y=L+Math.sin(t*9)*.15;g.rotation.z=Math.sin(t*14)*.12}
    else{const k=Math.min(1,(t-1.9)/1.7);x=d.x*46*k;z=d.z*46*k;y=L+22*Math.sin(Math.PI*k*.85);g.rotation.z=t*14;g.rotation.y+=dt*9;s=k>.82?Math.max(0,1-(k-.82)/.18):1}
    g.position.x+=x;g.position.y+=y;g.position.z+=z;g.scale.setScalar(s)}
   else if(b.kind==='freeze'&&b.ice){g.getWorldPosition(wp);b.ice.position.set(wp.x,1.15,wp.z);b.ice.rotation.y=g.rotation.y;const a=Math.min(1,(b.dur-b.t)/.5);b.ice.material.opacity=.55*a;
    if(b.t+dt>=b.dur-.05&&!b.shattered){b.shattered=true;sfx.shimmer?.();particles({count:60,life:1,size:.18,gravity:-10,make:(i,p,v,c)=>{p.set(wp.x+rand(-.5,.5),rand(.2,2.2),wp.z+rand(-.5,.5));sph(v,rand(2,5));c.set(0xcff3ff)}})}}}}

 // ---- make effects at a court's hoop ----
 function rimOf(court){return court.group.localToWorld(V(RIM_X,COURT.RIM_Y,0))}
 function nearPlayers(at,r){return players().filter(p=>p.pos.distanceTo(at)<r)}
 const MAKE={
  sparks(court){const r=rimOf(court);particles({count:160,life:1.1,size:.13,gravity:-11,make:(i,p,v,c)=>{p.copy(r);sph(v,rand(2,7));v.y=Math.abs(v.y)*1.2+1;c.setHSL(rand(.05,.11),1,rand(.55,.75))}});light(r,0xff8a3a,40,14,.6);sfx.chime?.()},
  confetti(court){const r=rimOf(court);const hues=[0,.08,.15,.33,.55,.75,.88];
   particles({count:320,life:3.4,size:.16,gravity:-2.2,drag:.95,additive:false,tex:SQUARE,make:(i,p,v,c)=>{p.copy(r);p.y+=.4;sph(v,rand(4,10));v.y=Math.abs(v.y)+5;c.setHSL(hues[i%hues.length],.85,.6)},
    step:(i,pos,vel,a,dt)=>{const j=i*3;vel[j+1]=Math.max(vel[j+1]-9*dt,-1.6);vel[j]*=.97;vel[j+2]*=.97;pos[j]+=vel[j]*dt+Math.sin(a*6+i)*dt*.8;pos[j+1]+=vel[j+1]*dt;pos[j+2]+=vel[j+2]*dt+Math.cos(a*5+i)*dt*.8;if(pos[j+1]<.05){pos[j+1]=.05;vel[j]=vel[j+2]=0}}});sfx.boom?.(.35);sfx.cheer?.(1.2)},
  fire(court){const r=rimOf(court),R=COURT.RIM_R;const ring=keep(new THREE.Mesh(new THREE.TorusGeometry(R,.035,10,40),new THREE.MeshBasicMaterial({color:0xff7a1a})));ring.rotation.x=Math.PI/2;ring.position.copy(r);scene.add(ring);
   particles({count:420,life:.75,size:.26,gravity:3,drag:.97,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2,down=Math.random()<.45?rand(0,.42):0;p.set(r.x+Math.cos(a)*R*(1-down),r.y-down,r.z+Math.sin(a)*R*(1-down));v.set(rand(-.3,.3),rand(1.2,2.6),rand(-.3,.3));c.setHSL(rand(.02,.1),1,rand(.45,.6));return {delay:Math.random()*2.4}}});
   particles({count:80,life:1.6,size:.07,gravity:2,make:(i,p,v,c)=>{p.copy(r);v.set(rand(-1,1),rand(1,3),rand(-1,1));c.setHSL(.07,1,.6);return {delay:Math.random()*2.4}}});
   const l=pl(0xff6a1a,30,12,r);add(2.9,(k,t)=>{l.intensity=(22+Math.sin(t*40)*6+Math.random()*6)*(1-ease((k-.8)*5));ring.material.color.setHSL(.06,1,.5+Math.sin(t*30)*.1)},()=>{remove(ring);freeL(l)});sfx.whoosh?.(.6)},
  ice(court){const r=rimOf(court);const frost=new THREE.Mesh(new THREE.TorusGeometry(COURT.RIM_R,.07,10,40),new THREE.MeshStandardMaterial({color:0xcff3ff,roughness:.1,emissive:0x3aa0d0,emissiveIntensity:.6,transparent:true}));frost.rotation.x=Math.PI/2;frost.position.copy(r);scene.add(frost);
   const shards=[];for(let i=0;i<22;i++){const s=new THREE.Mesh(new THREE.ConeGeometry(rand(.04,.09),rand(.25,.6),5),new THREE.MeshStandardMaterial({color:0xbfeeff,roughness:.05,emissive:0x2a7aa0,emissiveIntensity:.4,transparent:true}));s.position.copy(r);const v=sph(V(),rand(3,7));v.y=Math.abs(v.y)+1;s.userData.v=v;s.userData.spin=V(rand(-9,9),rand(-9,9),rand(-9,9));scene.add(s);shards.push(s)}
   particles({count:260,life:3.2,size:.1,gravity:-.6,drag:.99,make:(i,p,v,c)=>{p.set(r.x+rand(-8,4),r.y+rand(1,6),r.z+rand(-6,6));v.set(rand(-.2,.2),-rand(.4,.9),rand(-.2,.2));c.set(0xe8f8ff)}});
   light(r,0x7fd4ff,40,16,2);flash('#bfeaff',.35,.6);sfx.shimmer?.();
   add(3,(k,t,dt)=>{frost.material.opacity=1-ease((k-.7)/.3);for(const s of shards){const v=s.userData.v;v.y-=9.8*dt;s.position.addScaledVector(v,dt);if(s.position.y<.05){s.position.y=.05;v.set(v.x*.4,Math.abs(v.y)*.25,v.z*.4)}s.rotation.x+=s.userData.spin.x*dt;s.rotation.y+=s.userData.spin.y*dt;s.material.opacity=1-ease((k-.75)/.25)}},()=>remove(frost,...shards))},
  shockwave(court){const r=rimOf(court),floor=V(r.x,.06,r.z);const ring=new THREE.Mesh(new THREE.RingGeometry(.8,1,64),new THREE.MeshBasicMaterial({color:0x9fd0ff,transparent:true,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.copy(floor);
   const ring2=ring.clone();ring2.material=ring.material.clone();ring2.material.color.set(0xffffff);ring2.rotation.set(0,0,0);ring2.position.copy(r);const dome=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.MeshBasicMaterial({color:0x6fb8ff,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false}));dome.position.copy(r);scene.add(ring,ring2,dome);
   particles({count:200,life:1.2,size:.35,gravity:0,drag:.94,additive:false,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(floor.x,rand(.05,.4),floor.z);v.set(Math.cos(a)*rand(8,16),rand(0,1.5),Math.sin(a)*rand(8,16));c.setRGB(.55,.52,.48)}});
   add(1.4,k=>{const e=1-Math.pow(1-k,3);ring.scale.setScalar(1+e*22);ring.material.opacity=1-k;ring2.scale.setScalar(1+e*10);ring2.material.opacity=1-k;dome.scale.setScalar(.5+e*5);dome.material.opacity=.35*(1-k)},()=>remove(ring,ring2,dome));
   for(const p of nearPlayers(floor,16))setTimeout(()=>body(p.group,'stumble',.7),p.pos.distanceTo(floor)*45);flash('#cfe6ff',.4,.4);shake(.8);sfx.boom?.(1)},
  blackhole(court){sky({color:0x1a0630,alpha:.6,dur:3.4,inT:.6,outT:.6});const r=rimOf(court),c=r.clone();c.y+=1.4;const hole=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.MeshBasicMaterial({color:0x000000}));hole.position.copy(c);hole.scale.setScalar(.01);
   const dc=document.createElement('canvas');dc.width=dc.height=256;const dg=dc.getContext('2d'),gr=dg.createRadialGradient(128,128,40,128,128,128);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.32,'rgba(255,220,180,1)');gr.addColorStop(.5,'rgba(190,90,255,.9)');gr.addColorStop(1,'rgba(40,0,90,0)');dg.fillStyle=gr;dg.fillRect(0,0,256,256);
   const dt2=new THREE.CanvasTexture(dc);const disk=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:dt2,transparent:true,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));disk.position.copy(c);disk.rotation.x=-Math.PI/2+.35;scene.add(hole,disk);
   const N=360,ang=new Float32Array(N),rad=new Float32Array(N),hy=new Float32Array(N);
   particles({count:N,life:2.4,size:.12,make:(i,p,v,col)=>{ang[i]=Math.random()*Math.PI*2;rad[i]=rand(3,8);hy[i]=rand(-1.5,1.5);col.setHSL(rand(.72,.85),.9,rand(.55,.75));return {delay:Math.random()*.8}},
    step:(i,pos,vel,a,dt)=>{rad[i]=Math.max(.05,rad[i]-dt*(1.5+3/rad[i]));ang[i]+=dt*(5/rad[i]+1);hy[i]*=Math.pow(.2,dt);const j=i*3;pos[j]=c.x+Math.cos(ang[i])*rad[i];pos[j+1]=c.y+hy[i];pos[j+2]=c.z+Math.sin(ang[i])*rad[i]}});
   const l=pl(0xa060ff,25,18,c);sfx.rumble?.(2.6,.7);
   add(3.1,(k,t)=>{const grow=t<2.4?ease(t/.6):1-ease((t-2.4)/.25);hole.scale.setScalar(Math.max(.01,.85*grow));disk.scale.setScalar(Math.max(.01,4.2*grow));disk.rotation.z=t*2.5;l.intensity=25*grow;
    if(t>2.65&&!hole.userData.boom){hole.userData.boom=true;flash('#f3e6ff',.9,.6);shake(.7);sfx.boom?.(1.2);particles({count:260,life:1.2,size:.2,gravity:-3,make:(i,p,v,col)=>{p.copy(c);sph(v,rand(6,16));col.setHSL(rand(.7,.85),.9,.7)}});light(c,0xd0a0ff,120,30,.7)}},()=>{remove(hole,disk);freeL(l)});
   for(const p of nearPlayers(c,11))setTimeout(()=>body(p.group,'stumble',.8),2650)},
  thunder(court){const r=rimOf(court);flash('#0a0c16',.65,1.6);sfx.thunder?.();sky({color:0x0a0d18,alpha:.75,dur:4,inT:.3});
   const targets=nearPlayers(r,30);const spots=targets.length?targets:[{pos:V(r.x-4,0,r.z+2)},{pos:V(r.x-8,0,r.z-3)}];
   spots.forEach((p,i)=>setTimeout(()=>bolt(V(p.pos.x,0,p.pos.z),{knock:p.group}),350+i*260));setTimeout(()=>bolt(V(r.x,r.y+.2,r.z),{height:38}),200);
   particles({count:500,life:1.2,size:.06,gravity:-30,drag:1,make:(i,p,v,c)=>{p.set(r.x+rand(-14,10),rand(10,18),r.z+rand(-10,10));v.set(0,-18,0);c.setRGB(.7,.75,.85);return {delay:Math.random()*2.5}}})},
  hearts(court){const r=rimOf(court);sky({color:0xff8ab8,alpha:.16,dur:3.5,additive:true});sfx.chime?.(.8);
   particles({count:90,life:2.6,size:.42,gravity:1.3,drag:.985,tex:HEART,make:(i,p,v,c)=>{p.copy(r);p.x+=rand(-.3,.3);p.z+=rand(-.3,.3);v.set(rand(-1.4,1.4),rand(1.5,4),rand(-1.4,1.4));c.setHSL(rand(.92,1),.85,rand(.6,.72));return {delay:Math.random()*.9}},
    step:(i,pos,vel,a,dt)=>{const j=i*3;vel[j+1]+=dt*.6;pos[j]+=vel[j]*dt+Math.sin(a*4+i)*dt*.5;pos[j+1]+=vel[j+1]*dt*.6;pos[j+2]+=vel[j+2]*dt}});light(r,0xff6aa8,25,12,1.2)},
  neonrings(court){const r=rimOf(court),rings=[];for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(.45,.045,8,48),new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(i/6,1,.6),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=Math.PI/2;m.position.copy(r);scene.add(m);rings.push(m)}
   light(r,0x9f6bff,30,14,1.6);sfx.chime?.(.6);setTimeout(()=>sfx.chime?.(.5),350);
   add(2.4,(k,t)=>{for(const [i,m] of rings.entries()){const lt=t-i*.16;if(lt<0)continue;const e=Math.min(1,lt/1.4);m.position.y=r.y+e*7;m.scale.setScalar(1+e*5);m.material.opacity=Math.max(0,1-e)*.95;m.material.color.setHSL((i/6+t*.4)%1,1,.6)}},()=>remove(...rings));
   particles({count:80,life:1,size:.12,gravity:2,make:(i,p,v,c)=>{p.copy(r);sph(v,rand(1,3));v.y=Math.abs(v.y)+1;c.setHSL(Math.random(),1,.7)}})},
  money(court){sfx.chime?.(1);for(let i=1;i<5;i++)setTimeout(()=>sfx.chime?.(.5),i*260);
   particles({count:220,life:4,size:.5,gravity:0,additive:false,tex:BILL,make:(i,p,v,c)=>{court.group.localToWorld(p.set(RIM_X-rand(0,14),rand(9,15),rand(-7,7)));v.set(0,-rand(1.6,2.6),0);c.setHSL(.33,rand(.2,.45),rand(.8,.95));return {delay:Math.random()*1.2}},
    step:(i,pos,vel,a,dt)=>{const j=i*3;pos[j]+=Math.sin(a*3+i)*dt*1.2;pos[j+1]=Math.max(.05,pos[j+1]+vel[j+1]*dt);pos[j+2]+=Math.cos(a*2.6+i)*dt*1.2}})},
  sakura(court){sky({color:0xffb6d9,alpha:.24,dur:5.5,additive:true});const ctr=court.group.localToWorld(V(RIM_X-6,0,0)),N=360,an=new Float32Array(N),rad=new Float32Array(N),hy=new Float32Array(N);sfx.shimmer?.(.6);sfx.whoosh?.(.4);
   particles({count:N,life:5.5,size:.3,gravity:0,additive:false,tex:PETAL,make:(i,p,v,c)=>{an[i]=Math.random()*Math.PI*2;rad[i]=rand(3,11);hy[i]=rand(4,10);c.setHSL(rand(.9,.97),rand(.55,.8),rand(.78,.9));return {delay:Math.random()*1.5}},
    step:(i,pos,vel,a,dt)=>{an[i]+=dt*(.9+2/rad[i]);hy[i]=Math.max(.05,hy[i]-dt*rand(.4,1));const j=i*3;pos[j]=ctr.x+Math.cos(an[i])*rad[i];pos[j+1]=hy[i]+Math.sin(a*3+i)*.15;pos[j+2]=ctr.z+Math.sin(an[i])*rad[i]}})},
  disco(court){const ctr=court.group.localToWorld(V(RIM_X-6,0,0)),top=ctr.clone().add(V(0,8,0));sky({color:0x07040f,alpha:.72,dur:6.4,inT:.5});
   const ball=new THREE.Mesh(new THREE.IcosahedronGeometry(.9,2),new THREE.MeshStandardMaterial({color:0xdfe6ff,metalness:1,roughness:.18,flatShading:true,emissive:0x333344}));ball.position.copy(top).y+=8;scene.add(ball);
   const beams=[];for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(1.4,8,24,1,true),new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(i/6,1,.6),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));m.userData.a=i/6*Math.PI*2;scene.add(m);beams.push(m)}
   const spots=beams.map((b,i)=>{const d=new THREE.Mesh(new THREE.CircleGeometry(1.3,32),new THREE.MeshBasicMaterial({color:b.material.color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));d.rotation.x=-Math.PI/2;scene.add(d);return d});
   const l=pl(0xff5ab0,0,30,top);for(let i=0;i<8;i++)setTimeout(()=>sfx.chime?.(.35),400+i*560);
   add(6.4,(k,t)=>{const drop=ease(t/1),fade=Math.min(1,(6.4-t)/.6);ball.position.y=top.y+8*(1-drop);ball.rotation.y=t*1.6;l.color.setHSL((t*.5)%1,1,.6);l.intensity=40*drop*fade;l.position.copy(ball.position);
    for(const [i,b] of beams.entries()){const a=b.userData.a+t*1.3,fx=ctr.x+Math.cos(a)*5,fz=ctr.z+Math.sin(a)*4;const tgt=V(fx,0,fz),dir=tgt.clone().sub(ball.position),len=dir.length();b.position.copy(ball.position).addScaledVector(dir,.5);b.scale.set(1,len/8,1);b.quaternion.setFromUnitVectors(V(0,-1,0),dir.normalize());b.material.opacity=.22*drop*fade;spots[i].position.set(fx,.05,fz);spots[i].material.opacity=.55*drop*fade}},()=>{remove(ball,...beams,...spots);freeL(l)})},
  portal(court){const r=rimOf(court),c=r.clone().add(V(0,2.6,0)),toward=court.group.localToWorld(V(RIM_X-8,c.y,0));
   const pc=document.createElement('canvas');pc.width=pc.height=256;const pg=pc.getContext('2d'),gr=pg.createRadialGradient(128,128,10,128,128,128);gr.addColorStop(0,'#ffffff');gr.addColorStop(.25,'#7fe9ff');gr.addColorStop(.6,'#6d4cff');gr.addColorStop(1,'rgba(20,0,60,0)');pg.fillStyle=gr;pg.fillRect(0,0,256,256);pg.strokeStyle='rgba(255,255,255,.55)';pg.lineWidth=5;for(let k=0;k<5;k++){pg.beginPath();for(let a=0;a<9;a+=.1){const rr=8+a*13;pg.lineTo(128+Math.cos(a+k*1.25)*rr,128+Math.sin(a+k*1.25)*rr)}pg.stroke()}
   const tex=new THREE.CanvasTexture(pc);const disc=new THREE.Mesh(new THREE.CircleGeometry(1.6,48),new THREE.MeshBasicMaterial({map:tex,transparent:true,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false,fog:false}));const ring=new THREE.Mesh(new THREE.TorusGeometry(1.62,.08,10,64),new THREE.MeshBasicMaterial({color:0x7fe9ff,fog:false}));
   for(const m of [disc,ring]){m.position.copy(c);m.lookAt(toward);m.scale.setScalar(.01);scene.add(m)}const l=pl(0x7fe9ff,0,20,c);sfx.whoosh?.(.8);sfx.rumble?.(2.4,.5);
   particles({count:240,life:1.2,size:.14,gravity:0,make:(i,p,v,col)=>{sph(p,rand(3,5)).add(c);v.copy(c).sub(p).multiplyScalar(rand(.8,1.2)/1.2);col.setHSL(rand(.5,.75),1,.7);return {delay:.3+Math.random()*1.6}}});
   add(3,(k,t)=>{const o=t<.5?ease(t/.5):t<2.5?1:1-ease((t-2.5)/.25);disc.scale.setScalar(Math.max(.01,o));ring.scale.setScalar(Math.max(.01,o));disc.rotation.z=t*4;l.intensity=35*o;
    if(t>2.72&&!disc.userData.snap){disc.userData.snap=true;flash('#bff4ff',.5,.4);sfx.boom?.(.7);burst(c,.55,160,9)}},()=>{remove(disc,ring);freeL(l)})},
  volcano(court){const ctr=court.group.localToWorld(V(RIM_X-8,0,0));sky({color:0x3a0a00,alpha:.6,dur:6,inT:.7});sfx.rumble?.(6,1);
   const cone=new THREE.Mesh(new THREE.ConeGeometry(3.2,2.8,28,1,true),new THREE.MeshStandardMaterial({color:0x2a2220,roughness:1,flatShading:true,side:THREE.DoubleSide}));const crater=new THREE.Mesh(new THREE.CircleGeometry(.9,24),new THREE.MeshBasicMaterial({color:0xff6a10}));crater.rotation.x=-Math.PI/2;
   const g=new THREE.Group();g.position.copy(ctr);cone.position.y=1.4;crater.position.y=2.75;g.add(cone,crater);g.scale.set(1,.01,1);scene.add(g);const l=pl(0xff5a10,0,30,ctr.clone().setY(4));let blown=false;
   add(6,(k,t)=>{const up=t<.9?ease(t/.9):t>5.2?1-ease((t-5.2)/.8):1;g.scale.set(1,Math.max(.01,up),1);shake(t<5?.2:0);l.intensity=up*(t>1?60+Math.sin(t*30)*10:15);
    if(t>1&&!blown){blown=true;flash('#ff7a2f',.5,.6);sfx.boom?.(1.4);for(const p of nearPlayers(ctr,9))body(p.group,p.pos.distanceTo(ctr)<4?'launch':'stumble',p.pos.distanceTo(ctr)<4?2.4:.8,8);
     const tip=ctr.clone().setY(2.8);particles({count:420,life:2.4,size:.34,gravity:-9,make:(i,p,v,c)=>{p.copy(tip);v.set(rand(-3,3),rand(9,16),rand(-3,3));c.setHSL(rand(.02,.09),1,rand(.5,.6));return {delay:Math.random()*3}}});
     particles({count:60,life:2.6,size:.6,gravity:-9,additive:false,make:(i,p,v,c)=>{p.copy(tip);v.set(rand(-5,5),rand(8,14),rand(-5,5));c.setRGB(.15,.12,.1);return {delay:Math.random()*2}}});
     particles({count:140,life:4,size:2.2,gravity:.6,drag:.99,additive:false,make:(i,p,v,c)=>{p.copy(tip);v.set(rand(-.5,.5),rand(3,5),rand(-.5,.5));const g2=rand(.18,.3);c.setRGB(g2,g2,g2);return {delay:Math.random()*3}}})}},()=>{remove(g);freeL(l)})},
  // ---- dunk effects (court = where I dunked) ----
  dunk_rattle(court){const r=rimOf(court);flash('#ffffff',.35,.25);shake(.9);sfx.boom?.(.6);light(r,0xffffff,60,14,.4);
   particles({count:140,life:.8,size:.12,gravity:-6,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(r.x+Math.cos(a)*.24,r.y,r.z+Math.sin(a)*.24);v.set(Math.cos(a)*rand(4,8),rand(0,2),Math.sin(a)*rand(4,8));c.setHSL(rand(.05,.12),1,.7)}})},
  dunk_fire(court){const r=rimOf(court),floor=V(r.x,.1,r.z);flash('#ff9a5a',.35,.4);shake(.7);sfx.boom?.(.8);sfx.whoosh?.(.7);light(r,0xff6a1a,70,18,1.2);
   particles({count:260,life:.9,size:.4,gravity:1,drag:.95,make:(i,p,v,c)=>{const a=i/260*Math.PI*2;p.copy(r);v.set(Math.cos(a)*rand(7,10),rand(-.5,.5),Math.sin(a)*rand(7,10));c.setHSL(rand(.02,.09),1,.55)}});
   particles({count:220,life:1,size:.45,gravity:4,make:(i,p,v,c)=>{p.set(floor.x+rand(-.6,.6),.1,floor.z+rand(-.6,.6));v.set(rand(-.4,.4),rand(3,7),rand(-.4,.4));c.setHSL(rand(.02,.09),1,.55);return {delay:Math.random()*.8}}})},
  dunk_lightning(court){const r=rimOf(court);bolt(V(r.x,r.y+.1,r.z),{height:34});for(const p of nearPlayers(r,5))body(p.group,'stumble',.7);
   particles({count:120,life:.6,size:.1,gravity:0,make:(i,p,v,c)=>{p.copy(r);sph(v,rand(3,6));c.setHSL(.58,.9,.8);return {delay:Math.random()*.6}}})},
  dunk_glass(court){const glass=court.hoop.glass;if(!glass||court.group.userData.glass)return;court.group.userData.glass=true;const at=glass.getWorldPosition(V()),q=glass.getWorldQuaternion(new THREE.Quaternion());glass.visible=false;
   flash('#e8f4ff',.6,.4);shake(1);sfx.crack?.(1);sfx.boom?.(.9);setTimeout(()=>sfx.shimmer?.(1),100);
   const mat=new THREE.MeshStandardMaterial({color:0xdfeeff,roughness:.05,transparent:true,opacity:.7,emissive:0x203040});const shards=[];
   for(let i=0;i<46;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(.02,rand(.12,.32),rand(.12,.32)),mat);m.position.copy(at).add(V(0,rand(-.5,.5),rand(-.9,.9)).applyQuaternion(q));m.quaternion.copy(q);const v=V(rand(-3,3),rand(1,5),rand(-3,3));m.userData={v,s:V(rand(-12,12),rand(-12,12),rand(-12,12))};scene.add(m);shards.push(m)}
   particles({count:200,life:1.4,size:.08,gravity:-7,make:(i,p,v,c)=>{p.copy(at).add(V(0,rand(-.5,.5),rand(-.9,.9)).applyQuaternion(q));sph(v,rand(2,6));c.setHSL(.58,.4,.9)}});
   add(3.4,(k,t,dt)=>{for(const m of shards){const d=m.userData;d.v.y-=9.8*dt;m.position.addScaledVector(d.v,dt);if(m.position.y<.03){m.position.y=.03;d.v.multiplyScalar(.3);d.v.y=Math.abs(d.v.y)*.3}m.rotation.x+=d.s.x*dt*(m.position.y>.05?1:0);m.rotation.y+=d.s.y*dt*(m.position.y>.05?1:0)}mat.opacity=t>2.6?.7*(1-(t-2.6)/.8):.7},
    ()=>{remove(...shards);mat.dispose();glass.visible=true;court.group.userData.glass=false;burst(at,.58,60,2)})},
  dunk_crater(court){const r=rimOf(court),at=V(r.x,0,r.z).lerp(court.group.localToWorld(V(RIM_X-1.5,0,0)),.5);flash('#ffffff',.5,.5);shake(1.5);sfx.boom?.(1.6);setTimeout(()=>sfx.rumble?.(1.8,.8),60);
   const scorch=new THREE.Mesh(new THREE.CircleGeometry(3,40),new THREE.MeshBasicMaterial({color:0x0a0604,transparent:true,opacity:.75,depthWrite:false}));scorch.rotation.x=-Math.PI/2;scorch.position.set(at.x,.04,at.z);scene.add(scorch);
   const cracks=new THREE.Group();cracks.position.set(at.x,.05,at.z);for(let i=0;i<9;i++){const len=rand(2.5,6),m=new THREE.Mesh(new THREE.PlaneGeometry(len,.09),new THREE.MeshBasicMaterial({color:0xff6a1a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;const a=i/9*Math.PI*2+rand(-.2,.2);m.rotation.z=a;m.position.set(Math.cos(a)*len/2,0,-Math.sin(a)*len/2);cracks.add(m)}scene.add(cracks);
   const ring=new THREE.Mesh(new THREE.RingGeometry(.8,1.1,64),new THREE.MeshBasicMaterial({color:0xffc08a,transparent:true,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.set(at.x,.07,at.z);scene.add(ring);
   particles({count:90,life:1.8,size:.55,gravity:-12,additive:false,make:(i,p,v,c)=>{p.set(at.x+rand(-1,1),.2,at.z+rand(-1,1));v.set(rand(-5,5),rand(6,12),rand(-5,5));c.setRGB(.3,.26,.22)}});
   particles({count:240,life:1.6,size:.7,gravity:0,drag:.93,additive:false,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(at.x,rand(.1,.5),at.z);v.set(Math.cos(a)*rand(8,14),rand(0,1.2),Math.sin(a)*rand(8,14));c.setRGB(.6,.56,.5)}});
   light(V(at.x,1,at.z),0xff7a2f,90,20,.8);for(const p of nearPlayers(at,11))setTimeout(()=>body(p.group,'fall',2.6),p.pos.distanceTo(at)*40);
   add(5,(k,t)=>{const e=Math.min(1,t/.8);ring.scale.setScalar(1+e*14);ring.material.opacity=Math.max(0,1-e);for(const m of cracks.children)m.material.opacity=Math.max(0,1-t/4.5);scorch.material.opacity=.75*(1-ease((t-3.5)/1.5))},()=>remove(scorch,cracks,ring))},
  dunk_poster(court){const r=rimOf(court),ctr=court.group.localToWorld(V(RIM_X-7,0,0));sky({color:0x04050c,alpha:.75,dur:6,inT:.4});sfx.cheer?.(2.2);sfx.boom?.(1);
   const word=textSprite('POSTERIZED','#ff7a2f');word.position.copy(ctr).y=16;word.scale.multiplyScalar(.01);scene.add(word);
   const beams=[];for(let i=0;i<4;i++){const m=new THREE.Mesh(new THREE.ConeGeometry(2.2,30,24,1,true),new THREE.MeshBasicMaterial({color:0xfff1d6,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));const base=ctr.clone().add(V((i%2?1:-1)*18,24,(i<2?1:-1)*14));m.userData.base=base;scene.add(m);beams.push(m)}
   for(let i=0;i<3;i++)setTimeout(()=>{const at=ctr.clone().add(V(rand(-10,10),rand(14,20),rand(-8,8)));particles({count:200,life:1.6,size:.32,gravity:-3,drag:.97,make:(j,p,v,c)=>{p.copy(at);sph(v,rand(6,10));c.setHSL((i*.3+j%3*.07)%1,1,.65)}});sfx.boom?.(.5)},700+i*650);
   add(6,(k,t)=>{const o=Math.min(ease(t/.4),ease((6-t)/.8));const pop=t<.6?1+.3*Math.sin(t/.6*Math.PI):1;word.scale.set(28*o*pop,7*o*pop,1);word.material.opacity=o;
    for(const [i,b] of beams.entries()){const tgt=r.clone().add(V(Math.sin(t*1.5+i)*2.5,-3,Math.cos(t*1.2+i)*2.5)),dir=tgt.clone().sub(b.userData.base),len=dir.length();b.position.copy(b.userData.base).addScaledVector(dir,.5);b.scale.set(1,len/30,1);b.quaternion.setFromUnitVectors(V(0,-1,0),dir.normalize());b.material.opacity=.16*o}},()=>{remove(word,...beams)})},
  owner_bells(court,opts){const P=pal('owner_bells',opts),HUE=()=>new THREE.Color(P.gem).getHSL({}).h;const gemM=bellGem();if(gemM){gemM.color.set(P.mid);gemM.emissive.set(P.gem)}const c=court.group.localToWorld(V(RIM_X-4.5,0,0));c.y=6.2;const STAR=starTex();
   // three clashes, each harder than the last; the sky answers every one
   const CL=[2.3,3.75,5.3],POW=[.55,.78,1],PITCH=[740,880,988],END=9.4;
   const A=makeBell(renderer),B=makeBell(renderer);
   const add2=o=>{scene.add(o);return o},spr=(map,color,op=0)=>add2(new THREE.Sprite(new THREE.SpriteMaterial({map,color,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));
   const torus=(r,tube,color)=>add2(new THREE.Mesh(new THREE.TorusGeometry(r,tube,8,120),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));
   // each bell: green aura, two emerald halos spinning around it, diamond glint flares
   const kit=[A,B].map(b=>{b.scale.setScalar(.01);b.position.copy(c);scene.add(b);
    return {b,aura:spr(SOFT,P.gem),halo:torus(1.45,.035,P.mid),halo2:torus(1.25,.022,0xffffff),flares:[0,1,2].map(i=>({s:spr(STAR,0xffffff),ph:i*.45,off:V()}))}});
   // sky layers: a dark green base for contrast, the green wash, and an additive glow — all drawn before other effects
   const sphere=(r,color,addv,order)=>{const m=add2(new THREE.Mesh(new THREE.SphereGeometry(r,48,24),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,blending:addv?THREE.AdditiveBlending:THREE.NormalBlending})));m.frustumCulled=false;m.renderOrder=order;return m};
   const skyDark=sphere(378,P.dark,false,-4),skyM=sphere(372,P.sky,false,-3),glowM=sphere(366,P.mid,true,-2);
   // northern lights in green, rolling in after the first clash
   const atex=greenAurora();
   const aur=add2(new THREE.Group()),bands=[0,1,2].map(i=>{const t=atex;const m=new THREE.Mesh(new THREE.CylinderGeometry(190-i*30,190-i*30,62,96,1,true,i*1.7,Math.PI*1.25),new THREE.MeshBasicMaterial({map:t,color:P.gem,transparent:true,opacity:0,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.position.y=82+i*16;m.renderOrder=-1;aur.add(m);return m});
   const floorGlow=add2(new THREE.Mesh(new THREE.RingGeometry(.2,7,64),new THREE.MeshBasicMaterial({color:P.gem,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide})));floorGlow.rotation.x=-Math.PI/2;floorGlow.position.set(c.x,.06,c.z);
   // crackling arcs between the bells as they close in
   const arcs=[0,1,2].map(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(18*3),3));const l=add2(new THREE.Line(g,new THREE.LineBasicMaterial({color:P.light,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));l.frustumCulled=false;return l});
   const lA=pl(P.mid,0,14,c),lB=pl(0xffffff,0,14,c);let main=null;
   particles({count:240,life:.8,size:.22,gravity:0,tex:STAR,make:(i,p,v,col)=>{sph(p,rand(4,9)).add(c);v.copy(c).sub(p).multiplyScalar(1/.75);col.setHSL((HUE()+rand(-.03,.03)+1)%1,1,rand(.6,.85))}});
   sfx.shimmer?.(1);setTimeout(()=>sfx.bell?.(.3,1480),250);setTimeout(()=>sfx.bell?.(.25,1240),520);
   const trail=(b)=>{const born=new Uint8Array(300);particles({count:300,life:.75,size:.2,gravity:-.6,tex:STAR,make:(i,p,v,col)=>{col.setHSL((HUE()+(i%3?0:.02))%1,i%4?1:.2,i%4?.62:.95);return {delay:.45+i/300*(CL[2]+.6)}},
     step:(i,pos,vel,a,dt)=>{const j=i*3;if(!born[i]){born[i]=1;pos[j]=b.position.x+rand(-.5,.5);pos[j+1]=b.position.y+rand(0,1.6)*b.scale.y;pos[j+2]=b.position.z+rand(-.5,.5);vel[j]=rand(-.4,.4);vel[j+1]=rand(-.6,.2);vel[j+2]=rand(-.4,.4)}pos[j]+=vel[j]*dt;pos[j+1]+=vel[j+1]*dt;pos[j+2]+=vel[j+2]*dt}})};
   trail(A);trail(B);
   const fxs=[],done=new Set();// timed pieces spawned by each clash: {m, t0, kind, p}
   function clash(i,at){const p=POW[i],last=i===CL.length-1;
    flash(last?P.lightCss:P.midCss,last?.55:.35+.4*p,.4+.4*p);shake(.45+.9*p);sfx.bell?.(.55+.45*p,PITCH[i]);setTimeout(()=>sfx.bell?.(.45*p,PITCH[i]*1.335),45);
    if(last){setTimeout(()=>sfx.bell?.(.75,PITCH[i]*1.5),90);setTimeout(()=>sfx.bell?.(.55,PITCH[i]*2),160);sfx.boom?.(1.4)}else sfx.boom?.(.45*p);
    if(!main)main=pl(P.gem,0,60,at);main.position.copy(at);main.userData.kick=(main.userData.kick||0)+260*p;
    // shock rings at the bells: flat, standing and tilted
    for(const [rx,ry,col] of [[Math.PI/2,0,P.gem],[0,court.group.rotation.y,P.light],[Math.PI/2.6,.8+i,P.mid]]){const m=torus(1,.05,col);m.position.copy(at);m.rotation.set(rx,ry,0);fxs.push({m,t0:i,kind:'ring',p})}
    // a ring rippling across the whole sky
    {const m=torus(1,.012+.008*p,P.mid);m.position.set(c.x,70+i*8,c.z);m.rotation.x=Math.PI/2;m.renderOrder=-1;fxs.push({m,t0:i,kind:'sky',p})}
    // light rays fanning out from the hit
    for(let r=0;r<8+6*i;r++){const m=add2(new THREE.Mesh(new THREE.PlaneGeometry(.35,26),new THREE.MeshBasicMaterial({color:r%2?P.gem:P.light,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})));m.geometry.translate(0,13,0);m.position.copy(at);m.rotation.set(rand(-1.3,1.3),Math.random()*Math.PI*2,rand(-1.3,1.3));fxs.push({m,t0:i,kind:'ray',p,spin:rand(-.6,.6)})}
    particles({count:Math.round(180+300*p),life:1.6,size:.3,gravity:-4,drag:.975,tex:STAR,make:(j,pp,v,col)=>{pp.copy(at);sph(v,rand(5,10+8*p));col.setHSL((HUE()+(j%3?0:.04))%1,j%5?1:.1,j%5?.6:.95)}});
    particles({count:Math.round(80+120*p),life:2.2,size:.12,gravity:-9,drag:.99,make:(j,pp,v,col)=>{pp.copy(at);sph(v,rand(3,9));v.y=Math.abs(v.y)+2;col.setHSL(HUE(),.4,.9)}});
    for(const pl2 of nearPlayers(V(at.x,0,at.z),6+5*p))body(pl2.group,last?'fall':'stumble',last?2.4:.7);
    if(last){
     // a pillar of green light shooting into the sky
     const m=add2(new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,220,32,1,true),new THREE.MeshBasicMaterial({color:P.gem,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})));m.position.set(at.x,at.y+110,at.z);fxs.push({m,t0:i,kind:'pillar',p});
     // green lightning around the court
     for(let b=0;b<5;b++)setTimeout(()=>{const a=b/5*Math.PI*2+rand(-.3,.3),rr=rand(7,12);bolt(V(c.x+Math.cos(a)*rr,0,c.z+Math.sin(a)*rr),{color:P.gem,height:48,quiet:true})},120+b*170);
     // diamonds raining down over the court
     particles({count:340,life:3.2,size:.26,gravity:-5,drag:.99,tex:STAR,make:(j,pp,v,col)=>{pp.set(c.x+rand(-14,14),rand(18,28),c.z+rand(-10,10));v.set(0,-rand(2,5),0);col.setHSL((HUE()+(j%3?0:.02))%1,j%3?.9:.1,j%3?.62:.95);return {delay:.3+Math.random()*2}}})}}
   add(END,(k,t,dt)=>{
    const grow=ease(t/.7),leave=t>END-1.3?1-ease((t-(END-1.3))/1.1):1,S=.95*Math.max(.01,Math.min(grow,leave));
    // how close to a clash we are: 0 at the moment of impact, 1 away from it
    let f=1;for(const ci of CL)f=Math.min(f,ease(Math.abs(t-ci)/.5));const after=Math.max(0,t-CL[CL.length-1]);
    const th=t*2.1+t*t*.12;let R=.62+(2.4-.62)*f+Math.sin(t*1.7)*.25*f,bob=Math.sin(t*2.6)*.5*f;
    if(after>0){R=.62+(1.9-.62)*(1-Math.exp(-after*3))+Math.sin(after*14)*.12*Math.exp(-after*2.5);bob=Math.sin(after*2)*.15}
    const rise=t>END-1.3?(t-(END-1.3))*4:0;
    for(const [i,K] of kit.entries()){const b=K.b,ang=th+(i?Math.PI:0);b.scale.setScalar(S);b.position.set(c.x+Math.cos(ang)*R,c.y+bob*(i?-1:1)+rise-.9,c.z+Math.sin(ang)*R);
     // ringing: swing between clashes, a hard ring after each hit, leaning in just before impact
     let ring=Math.sin(t*5.5+i*Math.PI)*.3*f;for(const [n,ci] of CL.entries())if(t>ci)ring+=Math.sin((t-ci)*16+i*Math.PI)*.5*POW[n]*Math.exp(-(t-ci)*1.6);
     b.rotation.set(0,-ang+Math.PI/2,(i?-1:1)*(ring+.45*(1-f)));b.rotation.y+=t<.7?(1-grow)*6:0;b.userData.clapper.rotation.z=-ring*1.6;
     let hitGlow=0;for(const [n,ci] of CL.entries())if(t>ci)hitGlow+=POW[n]*Math.exp(-(t-ci)*2.5);b.userData.twinkle(t+i*3,1.2+hitGlow*2);
     const mid=b.position.clone();mid.y+=.95*S;K.aura.position.copy(mid);K.aura.scale.setScalar(S*(4.2+Math.sin(t*4+i)*.4+hitGlow*5));K.aura.material.opacity=Math.min(1,.32+hitGlow*.6)*Math.min(1,S*1.5);
     K.halo.position.copy(mid);K.halo.rotation.set(Math.PI/2+Math.sin(t*1.3+i)*.5,t*1.6,0);K.halo.scale.setScalar(S*(1+hitGlow*.4));K.halo.material.opacity=.6*Math.min(1,S*1.5);
     K.halo2.position.copy(mid);K.halo2.rotation.set(Math.PI/2+Math.cos(t*1.1+i)*.7,-t*2.2,.6);K.halo2.scale.setScalar(S*(1+hitGlow*.3));K.halo2.material.opacity=.45*Math.min(1,S*1.5);
     for(const F of K.flares){const cyc=1.3,ph=((t+F.ph)%cyc)/.32;if(ph<.05||!F.off.lengthSq())sph(F.off,.85);const v=ph<1?Math.sin(ph*Math.PI):0;F.s.position.copy(mid).addScaledVector(F.off,S);F.s.scale.setScalar((1.2+hitGlow)*v*S);F.s.material.opacity=v}}
    {let hg=0;for(const [n,ci] of CL.entries())if(t>ci)hg+=POW[n]*Math.exp(-(t-ci)*2.2);const ice=bellIce();if(ice)ice.emissiveIntensity=.45+Math.min(1.3,hg*1.3)+Math.max(0,.25*Math.sin(t*7))*f*.4}
    const pa=A.position.clone().setY(A.position.y+.95*S),pb=B.position.clone().setY(B.position.y+.95*S),mid=pa.clone().add(pb).multiplyScalar(.5);
    lA.position.copy(pa);lB.position.copy(pb);lA.intensity=18*S;lB.intensity=10*S;
    // electric arcs while they close in for a hit
    const arcOn=f<.85&&after===0?(1-f):0;for(const l of arcs){const pos=l.geometry.attributes.position;for(let n=0;n<18;n++){const q=n/17,pt=pa.clone().lerp(pb,q);if(n&&n<17)pt.add(V(rand(-.25,.25),rand(-.25,.25),rand(-.25,.25)));pos.setXYZ(n,pt.x,pt.y,pt.z)}pos.needsUpdate=true;l.material.opacity=arcOn*(Math.random()<.7?.9:.2)}
    for(const [n,ci] of CL.entries())if(t>=ci&&!done.has(n)){done.add(n);clash(n,mid)}
    if(main){main.userData.kick*=Math.exp(-dt*2.4);main.intensity=main.userData.kick;main.position.copy(mid)}
    // sky: faint green during the dance, a green flood on every hit (stronger each time), held after the last, then back to normal
    let g=.14*grow;for(const [n,ci] of CL.entries())if(t>ci)g+=.75*POW[n]*Math.exp(-(t-ci)*1.4);if(after>0)g=Math.max(g,.8);
    const fade=t>END-2.2?Math.max(0,1-(t-(END-2.2))/1.8):1;g=Math.min(.92,g)*fade;
    const dark=(t>CL[0]?Math.min(1,(t-CL[0])/.4):0)*.55*fade;
    if(P.rainbow){const hc=new THREE.Color().setHSL((t*.18)%1,1,.55),lc=new THREE.Color().setHSL((t*.18)%1,1,.8);P.gem=hc.getHex();skyM.material.color.copy(hc).multiplyScalar(.7);glowM.material.color.copy(lc);floorGlow.material.color.copy(hc);for(const m of bands)m.material.color.copy(hc);for(const K of kit){K.aura.material.color.copy(hc);K.halo.material.color.copy(lc)}if(gemM){gemM.color.copy(lc);gemM.emissive.copy(hc)}}
    for(const m of [skyDark,skyM,glowM])m.position.copy(camera.position);skyDark.material.opacity=dark;skyM.material.opacity=g*.85;
    let pulse=0;for(const [n,ci] of CL.entries())if(t>ci)pulse+=POW[n]*Math.exp(-(t-ci)*4);glowM.material.opacity=Math.min(.6,(g*.25+pulse*.5))*fade;
    // aurora: rolls in after the first hit and flares on each one
    aur.position.set(camera.position.x,0,camera.position.z);const aa=(t>CL[0]?Math.min(1,(t-CL[0])/1.2):0)*fade;
    for(const [n,m] of bands.entries()){m.material.opacity=Math.min(1,.7*aa+pulse*.5*aa);if(n===0)atex.offset.x=t*.04;m.rotation.y=Math.sin(t*.35+n)*.15+t*(.01+n*.006);m.scale.y=1+Math.sin(t*1.3+n*2)*.15+pulse*.3}
    floorGlow.material.opacity=Math.min(.75,.1*grow+pulse*.5)*fade;floorGlow.scale.setScalar(1+pulse*.6);
    for(const F of fxs){const a=t-CL[F.t0];if(a<0)continue;
     if(F.kind==='ring'){const e=1-Math.exp(-a*2.2);F.m.scale.setScalar(1+e*(14+22*F.p));F.m.material.opacity=Math.max(0,1-a/1.6)}
     else if(F.kind==='sky'){const e=1-Math.exp(-a*1.4);F.m.scale.setScalar(1+e*220);F.m.material.opacity=Math.max(0,.8*(1-a/2.2))}
     else if(F.kind==='ray'){F.m.material.opacity=Math.max(0,.55*F.p*(1-a/1.6))*(.7+.3*Math.sin(t*20));F.m.scale.set(1+a*.8,.4+Math.min(1,a*3)*(1+F.p*.5),1);F.m.rotation.y+=dt*F.spin}
     else if(F.kind==='pillar'){F.m.material.opacity=Math.max(0,.6*(1-a/2.2));F.m.scale.set(1+a*2.5,1,1+a*2.5)}}
    if(t>END-1.3+.5&&!A.userData.gone){A.userData.gone=true;for(const K of kit)burst(K.b.position.clone().setY(K.b.position.y+1),HUE(),140,6);sfx.shimmer?.(.8)}
   },()=>{if(gemM){gemM.color.set(0x7dffb6);gemM.emissive.set(0x0bd46a)}scene.remove(A,B);if(bellIce())bellIce().emissiveIntensity=.45;for(const b of [A,B])b.userData.sparks.geometry.dispose();
    for(const m of bands)m.material.map=null;remove(skyDark,skyM,glowM,aur,floorGlow,...arcs,...fxs.map(F=>F.m),...kit.flatMap(K=>[K.aura,K.halo,K.halo2,...K.flares.map(F=>F.s)]));freeL(lA,lB,main)})},
  energyclash(court,opts){const P=pal('energyclash',opts),HA=new THREE.Color(P.a1).getHSL({}).h,HB=new THREE.Color(P.b1).getHSL({}).h,CA=new THREE.Color(P.a1).lerp(new THREE.Color(0xffffff),.35),CB=new THREE.Color(P.b1).lerp(new THREE.Color(0xffffff),.35);const q=court.group.getWorldQuaternion(new THREE.Quaternion()),axis=V(0,0,1).applyQuaternion(q),ctr=court.group.localToWorld(V(RIM_X-6,0,0)),clashP=ctr.clone().setY(12);
   const srcA=clashP.clone().addScaledVector(axis,-34).setY(27),srcB=clashP.clone().addScaledVector(axis,34).setY(25),sky=V(ctr.x,70,ctr.z);
   const TEX=energyTex(),STAR=starTex(),T0=1.25,WIN=3.4,HIT=3.62,END=7;const add2=o=>{scene.add(o);return o};
   const mat=(color,op=1)=>new THREE.MeshBasicMaterial({color,map:TEX,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
   const glow=(color,size)=>{const s=add2(new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));s.scale.setScalar(size);return s};
   // a beam: white core, coloured body and a soft outer shell, all scrolling energy texture
   function beam(cols,r){const g=add2(new THREE.Group()),parts=cols.map((c,i)=>{const geo=new THREE.CylinderGeometry(r*[.35,.7,1.15][i],r*[.35,.7,1.15][i],1,32,1,true);geo.translate(0,.5,0);const m=new THREE.Mesh(geo,mat(c,[1,.85,.4][i]));g.add(m);return m});g.visible=false;
    return {g,parts,aim(from,to,w=1){const d=to.clone().sub(from),L=d.length();g.position.copy(from);g.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());g.scale.set(w,Math.max(.01,L),w);g.visible=L>.05&&w>.01}}}
   const orb=(color)=>{const m=add2(new THREE.Mesh(new THREE.SphereGeometry(1,32,20),mat(color,.9)));m.scale.setScalar(.01);const core=add2(new THREE.Mesh(new THREE.SphereGeometry(.55,24,16),new THREE.MeshBasicMaterial({color:0xffffff,fog:false})));core.scale.setScalar(.01);return {m,core,glow:glow(color,1)}};
   const OA=orb(P.a1),OB=orb(P.b1),BA=beam([0xffffff,P.a1,P.a2],1.1),BB=beam([0xffffff,P.b1,P.b2],1.1),DOWN=beam([0xffffff,P.a1,P.a2],2.6);
   const clashBall=add2(new THREE.Mesh(new THREE.SphereGeometry(1,36,22),mat(0xffffff,.95)));clashBall.scale.setScalar(.01);const clashGlow=glow(0xffffff,1);
   // sky: deep night purple while the energy builds, flickering with the struggle, white-blue at the impact
   const sphere=(color,addv,order)=>{const m=add2(new THREE.Mesh(new THREE.SphereGeometry(372-order*4,48,24),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,blending:addv?THREE.AdditiveBlending:THREE.NormalBlending})));m.frustumCulled=false;m.renderOrder=order;return m};
   const skyDark=sphere(0x07041a,false,-4),skyTint=sphere(P.a1,true,-3);
   // rocks lift off the ground while the energy charges, then get thrown by the blast
   const rockM=new THREE.MeshStandardMaterial({color:0x4a4038,roughness:1,flatShading:true});const rocks=[];
   for(let i=0;i<22;i++){const m=add2(new THREE.Mesh(new THREE.DodecahedronGeometry(rand(.15,.45),0),rockM));const a=Math.random()*Math.PI*2,rr=rand(3,13);m.position.set(ctr.x+Math.cos(a)*rr,.1,ctr.z+Math.sin(a)*rr);m.userData={y0:rand(1,5),spin:V(rand(-2,2),rand(-2,2),rand(-2,2)),v:null};rocks.push(m)}
   // crackling arcs around the clash point
   const arcs=[0,1,2,3].map(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12*3),3));const l=add2(new THREE.Line(g,new THREE.LineBasicMaterial({color:0xd8f4ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));l.frustumCulled=false;return l});
   const lA=pl(P.a1,0,40,srcA),lB=pl(P.b1,0,40,srcB),lC=pl(0xffffff,0,50,clashP);let boom=null;
   // charging: energy streaming into both orbs, dust lifting off the court
   for(const [src,h] of [[srcA,HA],[srcB,HB]])particles({count:220,life:.7,size:.3,gravity:0,tex:STAR,make:(i,p,v,c)=>{sph(p,rand(8,16)).add(src);v.copy(src).sub(p).multiplyScalar(1/.65);c.setHSL(h+rand(-.03,.03),1,rand(.6,.85));return {delay:Math.random()*(T0-.6)}}});
   particles({count:160,life:1.6,size:.45,gravity:1.2,additive:false,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2,rr=rand(2,14);p.set(ctr.x+Math.cos(a)*rr,.1,ctr.z+Math.sin(a)*rr);v.set(0,rand(.6,1.6),0);c.setRGB(.42,.38,.34);return {delay:Math.random()*T0}}});
   sfx.charge?.(T0+.2,1);sfx.rumble?.(T0+.3,.6);
   let fired=false,won=false,hit=false,cp=clashP.clone(),wave=[],crater=null;
   function impact(){hit=true;flash('#e8f6ff',1,.9);shake(1.9);sfx.boom?.(1.6);setTimeout(()=>sfx.boom?.(1.1),120);sfx.crack?.(1);sfx.rumble?.(2.4,1);
    boom=add2(new THREE.Mesh(new THREE.SphereGeometry(1,40,24),mat(P.a1,.9)));boom.position.copy(ctr);const ring=(col,y)=>{const m=add2(new THREE.Mesh(new THREE.RingGeometry(.8,1.2,72),new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})));m.rotation.x=-Math.PI/2;m.position.set(ctr.x,y,ctr.z);wave.push(m)};ring(0xffffff,.08);ring(P.a1,.1);ring(P.a2,.12);
    crater=add2(new THREE.Group());const sc=new THREE.Mesh(new THREE.CircleGeometry(5,48),new THREE.MeshBasicMaterial({color:0x050306,transparent:true,opacity:.8,depthWrite:false}));sc.rotation.x=-Math.PI/2;sc.position.y=.04;crater.add(sc);
    for(let i=0;i<12;i++){const len=rand(4,11),m=new THREE.Mesh(new THREE.PlaneGeometry(len,.12),new THREE.MeshBasicMaterial({color:P.a1,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;const a=i/12*Math.PI*2+rand(-.2,.2);m.rotation.z=a;m.position.set(Math.cos(a)*len/2,.06,-Math.sin(a)*len/2);crater.add(m)}crater.position.set(ctr.x,0,ctr.z);
    particles({count:520,life:1.8,size:.4,gravity:-6,drag:.97,tex:STAR,make:(i,p,v,c)=>{p.copy(ctr).y+=.5;sph(v,rand(8,24));v.y=Math.abs(v.y)*.8+2;c.setHSL((HA+rand(-.05,.05)+1)%1,1,rand(.6,.9))}});
    particles({count:320,life:2.6,size:1.1,gravity:-1,drag:.95,additive:false,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(ctr.x,rand(.2,1),ctr.z);v.set(Math.cos(a)*rand(10,22),rand(0,3),Math.sin(a)*rand(10,22));const g=rand(.45,.6);c.setRGB(g,g*.96,g*.92)}});
    particles({count:200,life:4,size:2.4,gravity:.8,drag:.99,additive:false,make:(i,p,v,c)=>{p.set(ctr.x+rand(-3,3),rand(1,4),ctr.z+rand(-3,3));v.set(rand(-.6,.6),rand(2,5),rand(-.6,.6));const g=rand(.12,.22);c.setRGB(g,g,g*1.1);return {delay:.2+Math.random()*1.2}}});
    particles({count:180,life:3,size:.16,gravity:1.5,make:(i,p,v,c)=>{p.set(ctr.x+rand(-8,8),rand(.2,2),ctr.z+rand(-8,8));v.set(rand(-.3,.3),rand(1,3),rand(-.3,.3));c.setHSL(HA,1,.7);return {delay:.4+Math.random()*2}}});
    for(const r of rocks){const d=r.position.clone().sub(ctr);d.y=0;d.normalize();r.userData.v=d.multiplyScalar(rand(10,20)).setY(rand(6,14))}
    for(const p of nearPlayers(ctr,18))setTimeout(()=>body(p.group,'fall',3),p.pos.distanceTo(ctr)*35)}
   add(END,(k,t,dt)=>{TEX.offset.y=-t*2.2;TEX.offset.x=t*.3;
    const fade=t>END-1.6?Math.max(0,1-(t-(END-1.6))/1.5):1,charge=Math.min(1,t/T0);
    // orbs charging at both sources (the gold one dies when it loses)
    for(const [O,src,l,lost] of [[OA,srcA,lA,false],[OB,srcB,lB,true]]){let s=.4+2.2*ease(charge)+Math.sin(t*22)*.12;if(lost&&t>WIN)s*=Math.max(0,1-(t-WIN)/.35);if(!lost&&t>HIT)s*=Math.max(0,1-(t-HIT)/.5);s=Math.max(.01,s);
     O.m.position.copy(src);O.core.position.copy(src);O.glow.position.copy(src);O.m.scale.setScalar(s);O.core.scale.setScalar(s*.9);O.m.rotation.y=t*3;O.glow.scale.setScalar(s*6);O.glow.material.opacity=Math.min(1,s*.5);l.position.copy(src);l.intensity=s*25}
    // the struggle: the clash point shoves back and forth between the beams
    if(t>=T0&&!fired){fired=true;flash(P.a1Css,.5,.4);shake(.6);sfx.beam?.(WIN-T0+.6,1);sfx.boom?.(.6)}
    if(fired&&t<HIT){const s=t-T0,reach=Math.min(1,s/.3);cp.copy(clashP).addScaledVector(axis,Math.sin(s*2.4)*2.4+Math.sin(s*6.3)*.7).setY(clashP.y+Math.sin(s*3.1)*.6);
     if(t>WIN)cp.addScaledVector(axis,(t-WIN)*40);// blue pushes through
     const tA=srcA.clone().lerp(cp,reach),tB=srcB.clone().lerp(cp,reach);BA.aim(srcA,tA,1+Math.sin(t*30)*.06);BB.aim(srcB,t>WIN?srcB.clone().lerp(cp,Math.max(0,1-(t-WIN)/.25)):tB,(t>WIN?Math.max(0,1-(t-WIN)/.25):1)*(1+Math.sin(t*27)*.06));
     const bs=reach*(1.4+Math.min(2.6,s*1.1)+Math.sin(t*18)*.25);clashBall.position.copy(cp);clashBall.scale.setScalar(Math.max(.01,bs));clashBall.rotation.set(t*2,t*3,0);clashGlow.position.copy(cp);clashGlow.scale.setScalar(bs*7);clashGlow.material.opacity=reach*.9;
     clashBall.material.color.copy(t>WIN?CA:CA.clone().lerp(CB,.5-.5*Math.sin(s*2.4)));lC.position.copy(cp);lC.intensity=60*reach;
     if(reach>=1)shake(.12+.1*Math.abs(Math.sin(s*9)));
     for(const l of arcs){const pos=l.geometry.attributes.position;let p0=cp.clone();for(let n=0;n<12;n++){pos.setXYZ(n,p0.x,p0.y,p0.z);p0=p0.add(V(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(bs*.45))}pos.needsUpdate=true;l.material.opacity=reach*(Math.random()<.6?1:.15)}
     if(reach>=1&&Math.random()<dt*12)particles({count:24,life:.6,size:.25,gravity:-6,tex:STAR,make:(i,p,v,c)=>{p.copy(cp);sph(v,rand(6,14));c.setHSL(Math.random()<.5?HA:HB,1,.7)}})}
    // blue wins: the clash ball drives straight down onto the court
    if(t>=WIN&&!won){won=true;flash(P.a1Css,.6,.4);sfx.boom?.(.8);BB.g.visible=false}
    if(won&&t<HIT+1.1){const a=t-WIN;DOWN.aim(sky,ctr.clone().setY(.1),Math.min(1,a/.2)*(t>HIT+.5?Math.max(.01,1-(t-HIT-.5)/.6):1)*(1+Math.sin(t*40)*.08));
     const ballP=clashP.clone().lerp(ctr,Math.min(1,a/(HIT-WIN)));if(!hit){clashBall.position.copy(ballP);clashGlow.position.copy(ballP);lC.position.copy(ballP)}}
    if(t>=HIT&&!hit){impact();for(const l of arcs)l.material.opacity=0;BA.g.visible=false}
    if(hit){const a=t-HIT;clashBall.scale.setScalar(Math.max(.01,4*(1-a/.25)));clashGlow.material.opacity=Math.max(0,.9-a);lC.intensity=Math.max(0,400*Math.exp(-a*2.5));
     const e=1-Math.exp(-a*2.6);boom.scale.setScalar(1+e*13);boom.material.opacity=Math.max(0,.9*(1-a/1.4));
     for(const [i,m] of wave.entries()){const e2=1-Math.exp(-a*(2.4-i*.5));m.scale.setScalar(1+e2*(34-i*6));m.material.opacity=Math.max(0,1-a/(1.4+i*.3))}
     for(const c2 of crater.children)c2.material.opacity=Math.max(0,(c2.geometry.type==='CircleGeometry'?.8:1)*(1-Math.max(0,a-2)/1.6))}
    // rocks: float up while charging, then fly off in the blast
    for(const r of rocks){const u=r.userData;if(u.v){u.v.y-=9.8*dt;r.position.addScaledVector(u.v,dt);if(r.position.y<.1){r.position.y=.1;u.v.multiplyScalar(.4);u.v.y=Math.abs(u.v.y)*.3}}else r.position.y=.1+u.y0*ease(Math.min(1,t/WIN))+Math.sin(t*2+u.y0)*.2;r.rotation.x+=u.spin.x*dt;r.rotation.y+=u.spin.y*dt;r.scale.setScalar(Math.max(.01,fade))}
    // sky: dark while charging, flickering blue/gold through the struggle, blown out white-blue at impact
    skyDark.position.copy(camera.position);skyTint.position.copy(camera.position);skyDark.material.opacity=.82*Math.min(1,t/.8)*fade;
    let tint=0;if(fired&&t<HIT){tint=.18+.12*Math.abs(Math.sin((t-T0)*9));skyTint.material.color.set(t>WIN||Math.sin((t-T0)*2.4)>0?P.a1:P.b1)}if(hit){const a=t-HIT;tint=Math.max(tint,.7*Math.exp(-a*1.2));skyTint.material.color.set(P.a1)}skyTint.material.opacity=tint*fade},
   ()=>{remove(OA.m,OA.core,OA.glow,OB.m,OB.core,OB.glow,BA.g,BB.g,DOWN.g,clashBall,clashGlow,skyDark,skyTint,...rocks,...arcs,...wave);if(boom)remove(boom);if(crater)remove(crater);rockM.dispose();freeL(lA,lB,lC)})},
  twinorbs(court,opts){const P=pal('twinorbs',opts),q=court.group.getWorldQuaternion(new THREE.Quaternion()),axis=V(0,0,1).applyQuaternion(q),ctr=court.group.localToWorld(V(RIM_X-6,0,0)),hub=ctr.clone().setY(13);
   const TEX=energyTex(),STAR=starTex(),MERGE=2.5,DROP=3.1,HIT=3.8,END=7.6;const add2=o=>{scene.add(o);return o};
   const HA=new THREE.Color(P.a).getHSL({}).h,HB=new THREE.Color(P.b).getHSL({}).h,HM=new THREE.Color(P.m).getHSL({}).h;
   const emat=(color,op=1)=>new THREE.MeshBasicMaterial({color,map:TEX,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
   const glow=(color)=>add2(new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));
   const ring=(color,r=1,tube=.05)=>add2(new THREE.Mesh(new THREE.TorusGeometry(r,tube,8,96),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));
   // an orb: energy shell, white-hot core, glow, and rings (pulling in for the blue one, pushing out for the red one)
   const orb=(color)=>({shell:add2(new THREE.Mesh(new THREE.SphereGeometry(1,40,24),emat(color,.95))),core:add2(new THREE.Mesh(new THREE.SphereGeometry(.6,24,16),new THREE.MeshBasicMaterial({color:0xffffff,fog:false}))),glow:glow(color),rings:[ring(color),ring(0xffffff,1,.03),ring(color)]});
   const OA=orb(P.a),OB=orb(P.b);for(const O of [OA,OB]){O.shell.scale.setScalar(.01);O.core.scale.setScalar(.01)}
   // the merged orb: a dark centre with a blazing rim, energy shell, spinning rings and crackling lightning
   const M={shell:add2(new THREE.Mesh(new THREE.SphereGeometry(1,48,28),emat(P.m,.95))),rim:add2(new THREE.Mesh(new THREE.SphereGeometry(1.08,48,28),new THREE.MeshBasicMaterial({color:P.m,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.BackSide,fog:false}))),
    dark:add2(new THREE.Mesh(new THREE.SphereGeometry(.62,32,20),new THREE.MeshBasicMaterial({color:0x05010a,fog:false}))),glow:glow(P.m),rings:[ring(P.m,1.6,.06),ring(0xffffff,1.9,.035),ring(P.m,2.3,.05)]};
   for(const o of [M.shell,M.rim,M.dark])o.scale.setScalar(.01);
   const sphere=(color,addv,order)=>{const m=add2(new THREE.Mesh(new THREE.SphereGeometry(372-order*4,48,24),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,blending:addv?THREE.AdditiveBlending:THREE.NormalBlending})));m.frustumCulled=false;m.renderOrder=order;return m};
   const skyDark=sphere(0x04010a,false,-4),skyTint=sphere(P.m,true,-3);
   const arcs=[0,1,2,3,4].map(()=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(12*3),3));const l=add2(new THREE.Line(g,new THREE.LineBasicMaterial({color:0xf0e0ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));l.frustumCulled=false;return l});
   const trailCore=add2(new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,32,1,true).translate(0,.5,0),new THREE.MeshBasicMaterial({color:0x0a0214,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false,fog:false}))),trailGlow=add2(new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,32,1,true).translate(0,.5,0),emat(P.m,0)));
   const lA=pl(P.a,0,40,hub),lB=pl(P.b,0,40,hub),lM=pl(P.m,0,60,hub);let merged=false,dropped=false,hit=false,impactParts=[];
   // the blue orb pulls energy in, the red orb throws it out
   const born=new Uint8Array(260);particles({count:260,life:.6,size:.28,gravity:0,tex:STAR,make:(i,p,v,c)=>{c.setHSL(HA+rand(-.03,.03),1,rand(.6,.85));return {delay:.3+Math.random()*(MERGE-.6)}},step:(i,pos,vel,a,dt)=>{const j=i*3,o=OA.shell.position;if(!born[i]){born[i]=1;const d=sph(V(),rand(5,9));pos[j]=o.x+d.x;pos[j+1]=o.y+d.y;pos[j+2]=o.z+d.z}const k=Math.min(1,dt*4);pos[j]+=(o.x-pos[j])*k;pos[j+1]+=(o.y-pos[j+1])*k;pos[j+2]+=(o.z-pos[j+2])*k}});
   const bornB=new Uint8Array(260);particles({count:260,life:.7,size:.28,gravity:0,tex:STAR,make:(i,p,v,c)=>{c.setHSL(HB+rand(-.03,.03),1,rand(.55,.8));return {delay:.3+Math.random()*(MERGE-.6)}},step:(i,pos,vel,a,dt)=>{const j=i*3,o=OB.shell.position;if(!bornB[i]){bornB[i]=1;pos[j]=o.x;pos[j+1]=o.y;pos[j+2]=o.z;const d=sph(V(),rand(6,12));vel[j]=d.x;vel[j+1]=d.y;vel[j+2]=d.z}pos[j]+=vel[j]*dt;pos[j+1]+=vel[j+1]*dt;pos[j+2]+=vel[j+2]*dt}});
   sfx.charge?.(MERGE-.2,.8);sfx.rumble?.(MERGE,.5);
   function impact(){hit=true;flash(P.flash,1,1);shake(2);sfx.boom?.(1.7);setTimeout(()=>sfx.boom?.(1.2),140);sfx.crack?.(1);sfx.rumble?.(2.6,1);
    const dome=add2(new THREE.Mesh(new THREE.SphereGeometry(1,44,26),emat(P.m,.9)));dome.position.copy(ctr);impactParts.push({m:dome,k:'dome'});
    for(const [i,col] of [[0,0xffffff],[1,P.m],[2,P.a],[3,P.b]]){const m=add2(new THREE.Mesh(new THREE.RingGeometry(.8,1.15,80),new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})));m.rotation.x=-Math.PI/2;m.position.set(ctr.x,.08+i*.01,ctr.z);impactParts.push({m,k:'wave',i})}
    const pillar=add2(new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,240,40,1,true),emat(P.m,0)));pillar.position.set(ctr.x,120,ctr.z);impactParts.push({m:pillar,k:'pillar'});
    // the void left behind: a black pit ringed with glowing cracks
    const pit=add2(new THREE.Group());pit.position.set(ctr.x,0,ctr.z);const disk=new THREE.Mesh(new THREE.CircleGeometry(6,56),new THREE.MeshBasicMaterial({color:0x020004,transparent:true,opacity:.9,depthWrite:false}));disk.rotation.x=-Math.PI/2;disk.position.y=.04;pit.add(disk);
    const rim=new THREE.Mesh(new THREE.RingGeometry(5.6,6.3,72),new THREE.MeshBasicMaterial({color:P.m,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));rim.rotation.x=-Math.PI/2;rim.position.y=.05;pit.add(rim);
    for(let i=0;i<14;i++){const len=rand(3,9),m=new THREE.Mesh(new THREE.PlaneGeometry(len,.14),new THREE.MeshBasicMaterial({color:i%2?P.a:P.b,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;const a=i/14*Math.PI*2;m.rotation.z=a;m.position.set(Math.cos(a)*(6+len/2),.06,-Math.sin(a)*(6+len/2));pit.add(m)}impactParts.push({m:pit,k:'pit'});
    particles({count:600,life:2,size:.42,gravity:-5,drag:.97,tex:STAR,make:(i,p,v,c)=>{p.copy(ctr).y+=.6;sph(v,rand(8,26));v.y=Math.abs(v.y)*.9+2;c.setHSL([HA,HB,HM][i%3]+rand(-.03,.03),1,rand(.6,.9))}});
    particles({count:300,life:2.8,size:1.2,gravity:-1,drag:.95,additive:false,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(ctr.x,rand(.2,1),ctr.z);v.set(Math.cos(a)*rand(12,24),rand(0,3),Math.sin(a)*rand(12,24));c.setRGB(.2,.17,.24)}});
    particles({count:220,life:3.4,size:.18,gravity:2,make:(i,p,v,c)=>{p.set(ctr.x+rand(-7,7),rand(.2,2),ctr.z+rand(-7,7));v.set(rand(-.3,.3),rand(1.5,4),rand(-.3,.3));c.setHSL(HM,1,.7);return {delay:.3+Math.random()*2.2}}});
    for(const p of nearPlayers(ctr,20))setTimeout(()=>body(p.group,'fall',3.2),p.pos.distanceTo(ctr)*30)}
   add(END,(k,t,dt)=>{TEX.offset.y=-t*1.6;TEX.offset.x=t*.4;const fade=t>END-1.8?Math.max(0,1-(t-(END-1.8))/1.6):1;
    // the twin orbs: grow apart, then spiral into each other
    const grow=ease(t/.9),sp=t<MERGE?Math.max(0,(t-.9)/(MERGE-.9)):1,R=9*(1-ease(sp)),ang=sp*sp*Math.PI*3;
    for(const [i,O,l] of [[0,OA,lA],[1,OB,lB]]){const a=ang+(i?Math.PI:0),pos=hub.clone().addScaledVector(axis,Math.cos(a)*R*(i?1:-1)).add(V(0,Math.sin(a)*R*.25,0)),s=merged?0.01:Math.max(.01,1.6*grow+Math.sin(t*20+i)*.08);
     O.shell.position.copy(pos);O.core.position.copy(pos);O.glow.position.copy(pos);O.shell.scale.setScalar(s);O.core.scale.setScalar(s*.75);O.shell.rotation.set(t*2,t*3*(i?-1:1),0);O.glow.scale.setScalar(s*6);O.glow.material.opacity=merged?0:Math.min(1,s*.55);l.position.copy(pos);l.intensity=merged?0:s*28;
     for(const [n,r] of O.rings.entries()){const ph=(t*.9+n/3)%1,rs=i===0?s*(2.6-2*ph):s*(1+2.2*ph);r.position.copy(pos);r.scale.setScalar(Math.max(.01,rs));r.rotation.set(Math.PI/2+n*.6,t*(i?-1:1),n);r.material.opacity=merged?0:(i===0?ph:1-ph)*.9*grow}}
    // arcs leap between them as they close in
    const dAB=OA.shell.position.distanceTo(OB.shell.position);for(const [n,l] of arcs.entries()){const pos=l.geometry.attributes.position;if(!merged&&dAB<8){for(let m=0;m<12;m++){const p0=OA.shell.position.clone().lerp(OB.shell.position,m/11);if(m&&m<11)p0.add(V(rand(-.5,.5),rand(-.5,.5),rand(-.5,.5)));pos.setXYZ(m,p0.x,p0.y,p0.z)}l.material.opacity=Math.random()<.6?(1-dAB/8):.1}
     else if(merged&&!hit){let p0=M.shell.position.clone();for(let m=0;m<12;m++){pos.setXYZ(m,p0.x,p0.y,p0.z);p0=p0.add(V(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(M.shell.scale.x*.5))}l.material.opacity=Math.random()<.6?1:.2}else l.material.opacity=0;pos.needsUpdate=true}
    if(t>=MERGE&&!merged){merged=true;flash(P.flash,.75,.6);shake(1.1);sfx.boom?.(1);sfx.crack?.(.8);burst(hub,HM,260,14);
     for(const [n,col] of [[0,P.a],[1,P.b]]){const m=ring(col,1,.08);m.position.copy(hub);m.rotation.set(Math.PI/2*n,0,0);impactParts.push({m,k:'mring',t0:t})}}
    // the merged orb swells, then crashes down
    if(merged&&!hit){const a=t-MERGE,s=Math.min(4.6,ease(a/.45)*4.2+Math.sin(t*16)*.15);let pos=hub.clone();
     if(t>=DROP){if(!dropped){dropped=true;sfx.whoosh?.(1);sfx.beam?.(HIT-DROP,.8)}const d=(t-DROP)/(HIT-DROP);pos=hub.clone().lerp(ctr.clone().setY(2.5),d*d)}
     M.shell.position.copy(pos);M.rim.position.copy(pos);M.dark.position.copy(pos);M.glow.position.copy(pos);M.shell.scale.setScalar(s);M.rim.scale.setScalar(s);M.dark.scale.setScalar(s*.95);M.rim.material.opacity=.7;M.shell.rotation.set(t,t*1.7,0);M.glow.scale.setScalar(s*7);M.glow.material.opacity=.95;lM.position.copy(pos);lM.intensity=90;
     for(const [n,r] of M.rings.entries()){r.position.copy(pos);r.scale.setScalar(s/2.2);r.rotation.set(Math.PI/2+Math.sin(t+n)*.8,t*(2+n)*(n%2?-1:1),n*.7);r.material.opacity=.9}
     shake(dropped?.35:.15);
     if(dropped){const L=hub.distanceTo(pos);for(const [m,w] of [[trailCore,.55],[trailGlow,1.1]]){m.position.copy(hub);m.quaternion.setFromUnitVectors(V(0,1,0),pos.clone().sub(hub).normalize());m.scale.set(s*w,Math.max(.01,L),s*w)}trailCore.material.opacity=.85;trailGlow.material.opacity=.8}}
    if(t>=HIT&&!hit){impact();for(const o of [M.shell,M.rim,M.dark])o.scale.setScalar(.01);M.glow.material.opacity=0;for(const r of M.rings)r.material.opacity=0}
    if(hit){const a=t-HIT;lM.position.copy(ctr).setY(3);lM.intensity=Math.max(0,500*Math.exp(-a*2.2));trailCore.material.opacity=Math.max(0,.85*(1-a/.6));trailGlow.material.opacity=Math.max(0,.8*(1-a/.8));
     for(const P2 of impactParts){const m=P2.m;if(P2.k==='dome'){const e=1-Math.exp(-a*2.4);m.scale.setScalar(1+e*15);m.material.opacity=Math.max(0,.9*(1-a/1.5));m.rotation.y=a}
      else if(P2.k==='wave'){const e=1-Math.exp(-a*(2.6-P2.i*.4));m.scale.setScalar(1+e*(40-P2.i*7));m.material.opacity=Math.max(0,1-a/(1.4+P2.i*.3))}
      else if(P2.k==='pillar'){m.material.opacity=Math.max(0,.75*(1-a/1.8));m.scale.set(1+a*2,1,1+a*2)}
      else if(P2.k==='pit'){for(const c2 of m.children)c2.material.opacity=Math.max(0,(c2.geometry.type==='CircleGeometry'?.9:1)*(1-Math.max(0,a-2.2)/1.4))}}}
    for(const P2 of impactParts)if(P2.k==='mring'){const a=t-P2.t0,e=1-Math.exp(-a*2.5);P2.m.scale.setScalar(1+e*26);P2.m.material.opacity=Math.max(0,1-a/1.3)}
    // sky: night falls, flickers blue/red as they spiral, floods with the merged colour, flares on impact
    skyDark.position.copy(camera.position);skyTint.position.copy(camera.position);skyDark.material.opacity=.85*Math.min(1,t/.8)*fade;
    let tint=0;if(!merged){tint=.08+.1*sp;skyTint.material.color.set(Math.sin(t*7)>0?P.a:P.b)}else{skyTint.material.color.set(P.m);tint=.28+.1*Math.sin(t*9)}if(hit)tint=Math.max(tint,.75*Math.exp(-(t-HIT)*1.1));skyTint.material.opacity=tint*fade},
   ()=>{remove(OA.shell,OA.core,OA.glow,...OA.rings,OB.shell,OB.core,OB.glow,...OB.rings,M.shell,M.rim,M.dark,M.glow,...M.rings,skyDark,skyTint,...arcs,trailCore,trailGlow,...impactParts.map(p=>p.m));freeL(lA,lB,lM)})},
  // ---- soap bubbles drift up off the rim and pop ----
  bubbles(court){const r=rimOf(court);sfx.chime?.(.5);
   particles({count:110,life:3.2,size:.55,gravity:.9,drag:.985,tex:bubbleTex(),make:(i,p,v,c)=>{p.set(r.x+rand(-.3,.3),r.y-.2,r.z+rand(-.3,.3));sph(v,rand(.6,2.2));v.y=Math.abs(v.y)+.4;c.setHSL(rand(.45,.95),.7,.75);return {delay:Math.random()*1.1}}});
   for(let i=0;i<6;i++)setTimeout(()=>sfx.chime?.(.18),1400+i*260)},
  // ---- fireflies: the sky dims and glowing bugs swarm out of the net and wander over the court ----
  fireflies(court){const ctr=court.group.localToWorld(V(RIM_X-5,0,0)),r=rimOf(court);sky({color:0x020616,alpha:.6,dur:6.4,inT:.8,outT:1.6});sfx.shimmer?.(.6);
   const N=Math.round(240*quality()),ph=new Float32Array(N*3);for(let i=0;i<N*3;i++)ph[i]=Math.random()*20;
   particles({count:240,life:5.8,size:.22,gravity:0,make:(i,p,v,c)=>{p.set(r.x+rand(-.2,.2),r.y-.3,r.z+rand(-.2,.2));sph(v,rand(1.5,4));c.setHSL(rand(.2,.3),1,rand(.55,.7));return {delay:Math.random()*.9}},
    step:(i,pos,vel,a,dt)=>{const j=i*3,q=ph[(i%N)*3]||0;
     // wander: a slow turning push, a pull back toward the middle of the court, and a glow that blinks
     vel[j]+=(Math.sin(a*1.7+q)*3+(ctr.x-pos[j])*.25)*dt;vel[j+1]+=(Math.cos(a*1.3+q)*2+(2.6-pos[j+1])*.6)*dt;vel[j+2]+=(Math.cos(a*1.9+q*1.3)*3+(ctr.z-pos[j+2])*.25)*dt;
     const d=Math.pow(.97,dt*60);vel[j]*=d;vel[j+1]*=d;vel[j+2]*=d;pos[j]+=vel[j]*dt;pos[j+1]+=vel[j+1]*dt;pos[j+2]+=vel[j+2]*dt}});
   light(V(ctr.x,3,ctr.z),0x9dff6a,18,22,5.5)},
  // ---- blizzard: white-out sky, snow blowing sideways, a frost ring on the court, the closest players freeze ----
  blizzard(court){const ctr=court.group.localToWorld(V(RIM_X-6,0,0)),r=rimOf(court);sky({color:0xcfdcea,alpha:.5,dur:6,inT:.6,outT:1.4});sfx.whoosh?.(1);sfx.shimmer?.(.8);setTimeout(()=>sfx.whoosh?.(.7),1600);
   const wind=V(rand(-1,1),0,rand(-1,1)).normalize().multiplyScalar(7);
   particles({count:1000,life:3,size:.16,gravity:-2.2,drag:1,make:(i,p,v,c)=>{p.set(ctr.x+rand(-24,24)-wind.x*1.2,rand(6,16),ctr.z+rand(-24,24)-wind.z*1.2);v.set(wind.x+rand(-1,1),rand(-2,-1),wind.z+rand(-1,1));c.setHSL(.58,.3,rand(.82,.95));return {delay:Math.random()*3}}});
   const frost=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({color:0xe6f6ff,transparent:true,opacity:0,depthWrite:false}));frost.rotation.x=-Math.PI/2;frost.position.set(r.x,.04,r.z);scene.add(frost);
   const rimIce=new THREE.Mesh(new THREE.TorusGeometry(COURT.RIM_R,.06,8,40),new THREE.MeshStandardMaterial({color:0xe6f6ff,roughness:.15,emissive:0x5ab0e0,emissiveIntensity:.5,transparent:true}));rimIce.rotation.x=Math.PI/2;rimIce.position.copy(r);scene.add(rimIce);
   for(const p of nearPlayers(V(r.x,0,r.z),4.5))setTimeout(()=>body(p.group,'freeze',2.2),500);
   add(6,(k,t)=>{const e=ease(t/1.4),o=Math.min(1,(6-t)/1.2);frost.scale.setScalar(.5+e*9);frost.material.opacity=.55*e*o;rimIce.material.opacity=o},()=>remove(frost,rimIce))},
  // ---- code rain: the sky turns into falling green code and squares glitch up out of the court ----
  coderain(court){const ctr=court.group.localToWorld(V(RIM_X-6,0,0));const m=sky({color:0xffffff,map:codeTex(),alpha:.95,dur:6,inT:.4,outT:1.2});
   flash('#2bff88',.25,.2);sfx.zap?.(.6);for(let i=0;i<5;i++)setTimeout(()=>sfx.zap?.(.25),300+i*500);
   add(6,(k,t)=>{codeTex().offset.y=t*.35});
   particles({count:260,life:1.8,size:.3,gravity:3,tex:SQUARE,make:(i,p,v,c)=>{p.set(ctr.x+rand(-9,9),.1,ctr.z+rand(-6,6));v.set(0,rand(1,4),0);c.setHSL(.38,1,rand(.45,.7));return {delay:Math.random()*4}}});
   const grid=new THREE.GridHelper(26,26,0x2bff88,0x0a7a3a);grid.position.set(ctr.x,.05,ctr.z);grid.rotation.y=court.group.rotation.y;for(const gm of [grid.material].flat()){gm.transparent=true;gm.opacity=0;gm.depthWrite=false}scene.add(grid);
   add(6,(k,t)=>{const o=Math.min(ease(t/.5),ease((6-t)/1))*(t%0.8<.06?.3:1);for(const gm of [grid.material].flat())gm.opacity=.7*o},()=>remove(grid))},
  // ---- firebird: a bird made of fire swoops through the hoop, climbs into the sky and bursts into feathers ----
  firebird(court){const r=rimOf(court),q=court.group.getWorldQuaternion(new THREE.Quaternion()),A=V(1,0,0).applyQuaternion(q),Z=V(0,0,1).applyQuaternion(q);
   const P=k=>r.clone().addScaledVector(A,k),path=new THREE.CatmullRomCurve3([P(-34).addScaledVector(Z,-18).setY(22),P(-16).addScaledVector(Z,-6).setY(9),r.clone().add(V(0,1.2,0)),P(-10).addScaledVector(Z,9).setY(10),P(-20).addScaledVector(Z,4).setY(34)]);
   const DUR=3.2;sky({color:0x2a0800,alpha:.45,dur:6,inT:.5});sfx.whoosh?.(1);setTimeout(()=>sfx.whoosh?.(1),1300);
   const up=V(0,1,0),pt=V(),tn=V(),sd=V();
   // the body and wings: each spark is born where the bird is at that moment, spread out along its wings
   particles({count:2600,life:.7,size:.42,gravity:1.5,drag:.94,make:(i,p,v,c)=>{const d=Math.random()*DUR,u=d/DUR;path.getPoint(u,pt);path.getTangent(u,tn);sd.crossVectors(tn,up).normalize();
     const s=Math.random()<.35?rand(-.25,.25):(Math.random()<.5?-1:1)*Math.pow(Math.random(),.7),flap=Math.sin(d*11)*1.8*Math.abs(s);
     p.copy(pt).addScaledVector(sd,s*5).add(V(0,flap-Math.abs(s)*.6,0)).addScaledVector(tn,-Math.abs(s)*1.6);v.copy(tn).multiplyScalar(-rand(1,4)).add(V(rand(-.5,.5),rand(0,1),rand(-.5,.5)));
     c.setHSL(rand(.0,.1),1,Math.abs(s)<.3?rand(.65,.85):rand(.45,.6));return {delay:d}}});
   const head=new THREE.Mesh(new THREE.SphereGeometry(.55,16,10),new THREE.MeshBasicMaterial({color:0xffd9a8,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));scene.add(head);const L=pl(0xff7a2a,90,26);
   add(DUR,(k)=>{path.getPoint(k,head.position);L.position.copy(head.position);head.scale.setScalar(1+.3*Math.sin(k*40));if(k>.38&&k<.42&&!head.userData.hit){head.userData.hit=1;shake(.5);sfx.boom?.(.7);flash('#ff9a4a',.3,.3)}},
    ()=>{const at=head.position.clone();remove(head);freeL(L);flash('#ffb070',.55,.5);shake(.7);sfx.boom?.(1.2);
     particles({count:520,life:2.2,size:.38,gravity:-2,drag:.96,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(5,16));c.setHSL(rand(0,.1),1,rand(.5,.7))}});
     // feathers drifting down over the court
     particles({count:300,life:4,size:.3,gravity:-1.2,drag:.95,make:(i,p,v,c)=>{p.copy(at).add(V(rand(-8,8),rand(-4,4),rand(-8,8)));v.set(rand(-1,1),rand(-1,0),rand(-1,1));c.setHSL(rand(.02,.08),1,.6);return {delay:.2+Math.random()*.8}}});light(at,0xff8a3a,120,60,1.2)})},
  // ---- eclipse: the moon slides across the sun, the corona flares, then a diamond-ring flash brings the day back ----
  eclipse(court){const ctr=court.group.localToWorld(V(RIM_X-6,0,0)),cam=camera?camera.position.clone():ctr.clone().add(V(0,6,16));
   const look=camera?camera.getWorldDirection(V()):ctr.clone().sub(cam),dir=look.setY(0).normalize().add(V(0,.26,0)).normalize(),at=cam.clone().addScaledVector(dir,150);
   sky({color:0x010208,alpha:.9,dur:7.6,inT:2.6,outT:1.2});sfx.rumble?.(3,.4);
   const g=new THREE.Group();g.position.copy(at);g.lookAt(cam);scene.add(g);
   const mk=(geo,col,glowy)=>{const m=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0,depthWrite:false,fog:false,blending:glowy?THREE.AdditiveBlending:THREE.NormalBlending}));m.renderOrder=-1;g.add(m);return m};
   const glow=mk(new THREE.PlaneGeometry(60,60),0xffb070,true);glow.material.map=SOFT;const sun=mk(new THREE.CircleGeometry(9,48),0xfff3dc,true);
   const corona=mk(new THREE.PlaneGeometry(46,46),0xcfe4ff,true);corona.material.map=coronaTex();const moon=mk(new THREE.CircleGeometry(9.15,48),0x000000,false);moon.position.z=.5;
   const ringFlash=mk(new THREE.PlaneGeometry(16,16),0xffffff,true);ringFlash.material.map=starTex();ringFlash.position.z=.8;
   particles({count:400,life:6.6,size:.9,gravity:0,drag:1,make:(i,p,v,c)=>{p.copy(cam).add(sph(V(),rand(120,160)));if(p.y<cam.y+20)p.y=cam.y+20+Math.random()*90;c.setHSL(.6,.3,rand(.6,.95));return {delay:1.2+Math.random()*.6}}});
   let flashed=false;
   add(7.6,(k,t)=>{const o=Math.min(ease(t/.8),ease((7.6-t)/1));glow.material.opacity=o*(t<4.6?1-ease((t-1)/2.6)*.85:.9);sun.material.opacity=o;moon.material.opacity=Math.min(1,o*1.2);
    // the moon crosses from the left, sits in front of the sun, then the light breaks out on one edge
    const mx=t<3.6?-22*(1-ease(t/3.6)):t<4.8?0:3.2*ease((t-4.8)/2.4);moon.position.x=mx;corona.material.opacity=o*Math.max(0,1-Math.abs(mx)/9)*(.9+.1*Math.sin(t*9));corona.rotation.z=t*.05;
    if(t>4.8&&!flashed){flashed=true;flash('#ffffff',.6,.7);sfx.chime?.(1);sfx.shimmer?.(1);light(V(ctr.x,8,ctr.z),0xfff3dc,120,60,1.4)}
    ringFlash.position.x=-9;ringFlash.material.opacity=t>4.8?Math.max(0,1-(t-4.8)/1.8)*o:0;ringFlash.scale.setScalar(1+(t>4.8?(t-4.8)*.6:0));if(camera)g.lookAt(camera.position)},()=>{remove(g)})},
  // ---- dunk: a ring of ice spikes bursts out of the floor, the closest players freeze, then it all shatters ----
  dunk_ice(court){const r=rimOf(court),at=V(r.x,0,r.z);flash('#cfeeff',.4,.35);shake(.8);sfx.crack?.(.9);sfx.shimmer?.(1);
   const mat=new THREE.MeshStandardMaterial({color:0xcff3ff,roughness:.08,metalness:.1,emissive:0x3aa0d0,emissiveIntensity:.45,transparent:true,opacity:.9});const spikes=[];
   for(let i=0;i<18;i++){const a=i/18*Math.PI*2+rand(-.1,.1),d=rand(1.3,3.4),h=rand(1.2,2.8),m=new THREE.Mesh(new THREE.ConeGeometry(rand(.18,.34),h,6),mat);m.position.set(at.x+Math.cos(a)*d,-h/2,at.z+Math.sin(a)*d);m.rotation.set(Math.sin(a)*.35,0,-Math.cos(a)*.35);m.userData.h=h;m.userData.at=i*.03;scene.add(m);spikes.push(m)}
   for(const p of nearPlayers(at,3.2))body(p.group,'freeze',1.8);light(V(at.x,1,at.z),0x9fdcff,70,16,1);
   add(2.6,(k,t)=>{for(const m of spikes){const e=ease((t-m.userData.at)/.18);m.position.y=-m.userData.h/2+e*m.userData.h*.5}mat.opacity=t>2.3?.9*(1-(t-2.3)/.3):.9},
    ()=>{sfx.shimmer?.(1);for(const m of spikes){const p0=m.position.clone();particles({count:24,life:1,size:.16,gravity:-10,make:(i,p,v,c)=>{p.copy(p0).y+=rand(0,m.userData.h*.5);sph(v,rand(2,5));c.set(0xcff3ff)}})}remove(...spikes);mat.dispose()})},
  // ---- dunk: a sonic boom rips out of the rim, dust flies and everyone close gets knocked over ----
  dunk_shock(court){const r=rimOf(court),at=V(r.x,0,r.z);flash('#ffffff',.55,.3);shake(1.6);sfx.boom?.(1.5);sfx.whoosh?.(1.2);
   const cone=new THREE.Mesh(new THREE.ConeGeometry(1,1.6,40,1,true),new THREE.MeshBasicMaterial({color:0xe8f2ff,transparent:true,opacity:.6,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}));cone.position.copy(r);cone.rotation.x=Math.PI;scene.add(cone);
   const rings=[0,.1,.22].map(d=>{const m=new THREE.Mesh(new THREE.TorusGeometry(1,.06,6,64),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=Math.PI/2;m.position.set(r.x,.3+d*4,r.z);m.userData.d=d;scene.add(m);return m});
   particles({count:320,life:1.4,size:.8,gravity:0,drag:.93,additive:false,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(at.x,rand(.1,.4),at.z);v.set(Math.cos(a)*rand(10,18),rand(0,1.5),Math.sin(a)*rand(10,18));c.setRGB(.72,.7,.66)}});
   particles({count:160,life:.5,size:.12,gravity:0,make:(i,p,v,c)=>{p.copy(r);sph(v,rand(14,24));c.set(0xffffff)}});
   for(const p of nearPlayers(at,10)){const d=p.pos.distanceTo(at);setTimeout(()=>body(p.group,d<4.5?'fall':'stumble',d<4.5?2.2:.8),d*30)}
   add(1.4,(k,t)=>{cone.scale.set(1+t*14,1+t*3,1+t*14);cone.material.opacity=.6*(1-k);for(const m of rings){const e=Math.max(0,t-m.userData.d);m.scale.setScalar(1+e*30);m.material.opacity=Math.max(0,1-e/1.1)}},()=>remove(cone,...rings))},
  // ---- dunk: the sky flips to deep space and a spinning galaxy of stars explodes out of the rim ----
  dunk_galaxy(court){const r=rimOf(court);sky({color:0xffffff,map:spaceTex(),alpha:1,dur:3.8,inT:.25,outT:1.2,spin:.04});flash('#c9b8ff',.45,.4);shake(.9);sfx.boom?.(.9);sfx.shimmer?.(1);setTimeout(()=>sfx.chime?.(.8),300);
   const N=Math.round(700*quality()),arm=new Float32Array(N),rad=new Float32Array(N);for(let i=0;i<N;i++){arm[i]=(i%3)/3*Math.PI*2;rad[i]=Math.pow(Math.random(),.6)*7}
   particles({count:700,life:3.2,size:.22,gravity:0,make:(i,p,v,c)=>{p.copy(r);const hue=[.6,.78,.9][i%3];c.setHSL(hue,.8,rand(.6,.9))},
    step:(i,pos,vel,a,dt)=>{const j=i*3,n=i%N,R=rad[n]*Math.min(1,a/1.2),ang=arm[n]+R*.55+a*(2.2-R*.12);pos[j]=r.x+Math.cos(ang)*R;pos[j+1]=r.y+Math.sin(R*2+a)*.25*R*.2;pos[j+2]=r.z+Math.sin(ang)*R}});
   particles({count:260,life:1.1,size:.3,gravity:-3,make:(i,p,v,c)=>{p.copy(r);sph(v,rand(4,10));c.setHSL(rand(.55,.95),.8,.8)}});
   const core=new THREE.Mesh(new THREE.SphereGeometry(.5,16,10),new THREE.MeshBasicMaterial({color:0xf2e8ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));core.position.copy(r);scene.add(core);light(r,0xb08cff,90,24,2.6);
   add(3.2,(k,t)=>{core.scale.setScalar(1+Math.sin(t*12)*.2+t*.4);core.material.opacity=1-k},()=>remove(core))},
  // ---- dunk: the ground splits open in a line from the rim to half court; rock pillars burst up and throw players ----
  dunk_split(court){const r=rimOf(court),q=court.group.getWorldQuaternion(new THREE.Quaternion()),A=V(-1,0,0).applyQuaternion(q),Z=V(0,0,1).applyQuaternion(q),start=V(r.x,0,r.z);
   sky({color:0x2a0600,alpha:.55,dur:5.4,inT:.3});flash('#ffd0a0',.55,.4);shake(2);sfx.boom?.(1.8);sfx.rumble?.(3.2,1);
   const rock=new THREE.MeshStandardMaterial({color:0x5a4c40,roughness:.95}),lava=new THREE.MeshBasicMaterial({color:0xff5a10,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
   const crack=new THREE.Mesh(new THREE.PlaneGeometry(1,.5),lava);crack.rotation.x=-Math.PI/2;crack.rotation.z=Math.atan2(-A.z,A.x);crack.position.copy(start).y=.05;scene.add(crack);
   const rocks=[];const LEN=15;
   for(let i=0;i<22;i++){const u=i/22*LEN+rand(0,.4),h=rand(1,2.6)*(1.2-u/LEN*.5),m=new THREE.Mesh(new THREE.BoxGeometry(rand(.6,1.1),h,rand(.6,1.1)),rock);const side=(i%2?1:-1)*rand(.4,1);m.position.copy(start).addScaledVector(A,u).addScaledVector(Z,side);m.position.y=-h/2;m.rotation.set(rand(-.3,.3),rand(0,3),side*.25);m.userData={h,at:u*.06};scene.add(m);rocks.push(m)}
   for(let i=0;i<6;i++)setTimeout(()=>{const p0=start.clone().addScaledVector(A,i*2.6);particles({count:60,life:1.2,size:.55,gravity:-11,additive:false,make:(j,p,v,c)=>{p.copy(p0).add(V(rand(-.6,.6),.2,rand(-.6,.6)));v.set(rand(-3,3),rand(5,10),rand(-3,3));c.setRGB(.4,.34,.28)}});particles({count:40,life:.8,size:.3,gravity:-6,make:(j,p,v,c)=>{p.copy(p0).y=.2;sph(v,rand(2,5));v.y=Math.abs(v.y)+2;c.setHSL(.06,1,.6)}});sfx.boom?.(.5)},i*90);
   for(const p of players()){const rel=p.pos.clone().sub(start),u=rel.dot(A),off=Math.abs(rel.dot(Z));if(u>-1&&u<LEN+1&&off<3.2)setTimeout(()=>body(p.group,'launch',1.4,16),Math.max(0,u)*60)}
   light(V(start.x,1,start.z).addScaledVector(A,6),0xff6a1a,110,26,3.4);
   add(5.4,(k,t)=>{const grow=ease(t/.9);crack.scale.set(LEN*grow,1+Math.sin(t*20)*.15,1);crack.position.copy(start).addScaledVector(A,LEN*grow/2).y=.05;lava.opacity=Math.max(0,1-Math.max(0,t-3.8)/1.6);
    for(const m of rocks){const d=m.userData,up=ease((t-d.at)/.16),down=ease((t-4)/1.2);m.position.y=-d.h/2+d.h*.55*up-d.h*.6*down}},()=>{remove(crack,...rocks);rock.dispose();lava.dispose()})},
  rainbow(court){const r=rimOf(court),g=new THREE.Group(),mid=court.group.localToWorld(V(RIM_X-5,0,0));g.position.copy(mid);g.rotation.y=court.group.rotation.y+Math.PI/2;scene.add(g);g.updateMatrixWorld(true);
   const arcs=[];for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(15-i*.5,.26,8,120,Math.PI),new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(i/7*.78,1,.6),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));g.add(m);arcs.push(m)}
   sky({color:0xbfe6ff,alpha:.28,dur:5,additive:true});light(r,0xfff2d0,30,30,2);sfx.chime?.(1);setTimeout(()=>sfx.chime?.(.8),300);
   particles({count:240,life:2.4,size:.18,gravity:-1.2,make:(i,p,v,c)=>{const a=Math.random()*Math.PI;p.set(Math.cos(a)*15,Math.sin(a)*15,0);g.localToWorld(p);v.set(rand(-.3,.3),-rand(.2,.8),rand(-.3,.3));c.setHSL(a/Math.PI*.78,1,.7);return {delay:Math.random()*2.5}}});
   add(5,(k,t)=>{const grow=ease(t/1.2),fade=Math.min(1,(5-t)/1.2);for(const [i,m] of arcs.entries()){m.material.opacity=.75*Math.min(grow,fade);m.scale.set(1,Math.max(.01,grow),1)}},()=>remove(g))},
  aurora(court){sky({color:0x04081a,alpha:.82,dur:7,inT:1.2,outT:1.6});const g=new THREE.Group();if(camera)g.position.set(camera.position.x,0,camera.position.z);scene.add(g);
   const c=document.createElement('canvas');c.width=512;c.height=128;const cx=c.getContext('2d');for(let x=0;x<512;x+=2){const h=.5+.5*Math.sin(x*.05)*Math.sin(x*.013),gr=cx.createLinearGradient(0,128,0,0);gr.addColorStop(0,'rgba(60,255,160,'+(.9*h)+')');gr.addColorStop(.45,'rgba(80,220,255,'+(.5*h)+')');gr.addColorStop(1,'rgba(170,80,255,0)');cx.fillStyle=gr;cx.fillRect(x,0,2,128)}
   const tex=new THREE.CanvasTexture(c);tex.wrapS=THREE.RepeatWrapping;tex.repeat.x=3;const bands=[];
   for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(200-i*35,200-i*35,55,96,1,true,i*1.3,Math.PI*1.1),new THREE.MeshBasicMaterial({map:tex.clone(),transparent:true,opacity:0,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.material.map.repeat.x=3;m.material.map.wrapS=THREE.RepeatWrapping;m.material.map.needsUpdate=true;m.position.y=90+i*14;g.add(m);bands.push(m)}
   sfx.shimmer?.(.6);add(7,(k,t)=>{const a=Math.min(ease((t-.6)/1.5),ease((7-t)/1.6));for(const [i,m] of bands.entries()){m.material.opacity=.85*a;m.material.map.offset.x=t*(.03+i*.015);m.rotation.y=Math.sin(t*.3+i)*.12;m.scale.y=1+Math.sin(t*1.3+i*2)*.15}},()=>remove(g));
   for(let i=0;i<4;i++)setTimeout(shootingStar,1200+i*1100)},
  meteors(court){const r=rimOf(court);sky({color:0x2a0c04,alpha:.5,dur:5.2});sfx.rumble?.(4,.6);
   for(let i=0;i<9;i++)setTimeout(()=>{const hit=court.group.localToWorld(V(RIM_X-rand(2,16),0,rand(-7,7))),dir=V(rand(-.6,.6),1,rand(-.6,.6)).normalize(),from=hit.clone().addScaledVector(dir,90);
     const head=new THREE.Mesh(new THREE.SphereGeometry(.7,16,12),new THREE.MeshBasicMaterial({color:0xfff0c0,fog:false}));head.position.copy(from);scene.add(head);const hl=pl(0xff8a3a,40,30,from);const born=new Uint8Array(140);
     particles({count:140,life:.55,size:.9,gravity:0,make:(j,p,v,c)=>{c.setHSL(rand(.03,.1),1,.6);return {delay:j/140*.8}},step:(j,pos,vel,a,dt)=>{const q=j*3;if(!born[j]){born[j]=1;pos[q]=head.position.x+rand(-.3,.3);pos[q+1]=head.position.y+rand(-.3,.3);pos[q+2]=head.position.z+rand(-.3,.3)}}});
     add(.8,(k)=>{head.position.lerpVectors(from,hit,k*k);hl.position.copy(head.position)},()=>{remove(head);freeL(hl);fx_impact(hit)})},300+i*480);
   function fx_impact(at){particles({count:150,life:1,size:.3,gravity:-9,make:(j,p,v,c)=>{p.copy(at).y+=.2;sph(v,rand(4,10));v.y=Math.abs(v.y)+2;c.setHSL(rand(.02,.1),1,.6)}});particles({count:60,life:1.6,size:.6,gravity:-2,additive:false,make:(j,p,v,c)=>{p.copy(at).y+=.2;sph(v,rand(1,4));v.y=Math.abs(v.y);c.setRGB(.25,.22,.2)}});
    const scorch=new THREE.Mesh(new THREE.CircleGeometry(1.4,24),new THREE.MeshBasicMaterial({color:0x120804,transparent:true,opacity:.7,depthWrite:false}));scorch.rotation.x=-Math.PI/2;scorch.position.set(at.x,.04,at.z);scene.add(scorch);add(6,k=>{scorch.material.opacity=.7*(1-ease(k))},()=>remove(scorch));
    light(V(at.x,1.5,at.z),0xff7a2f,80,22,.6);sfx.boom?.(.8);shake(.5);for(const p of nearPlayers(at,6))body(p.group,'stumble',.7)}},
  tornado(court){const g=new THREE.Group();scene.add(g);const start=court.group.localToWorld(V(RIM_X-1,0,-4)),end=court.group.localToWorld(V(RIM_X-14,0,5));g.position.copy(start);const N=700,h=new Float32Array(N),an=new Float32Array(N);
   sky({color:0x2c3138,alpha:.55,dur:6.5});sfx.rumble?.(6,.8);for(let i=0;i<6;i++)setTimeout(()=>sfx.whoosh?.(.8),i*900);
   particles({count:N,life:6,size:.55,gravity:0,additive:false,parent:g,make:(i,p,v,c)=>{h[i]=Math.random()*22;an[i]=Math.random()*Math.PI*2;const l=rand(.35,.6);c.setRGB(l,l*.95,l*.9);return {delay:Math.random()*.6}},
    step:(i,pos,vel,a,dt)=>{an[i]+=dt*(9-h[i]*.25);h[i]+=dt*rand(1,3);if(h[i]>22)h[i]=0;const rr=.5+h[i]*h[i]*.018+Math.sin(a*3+i)*.15,q=i*3;pos[q]=Math.cos(an[i])*rr;pos[q+1]=h[i];pos[q+2]=Math.sin(an[i])*rr}});
   const debris=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(rand(.15,.4),rand(.1,.3),rand(.15,.4)),new THREE.MeshStandardMaterial({color:[0x6b5a45,0x3a3f48,0x8a6a3a][i%3]}));m.userData={a:Math.random()*6,h:rand(1,14)};g.add(m);debris.push(m)}
   const hit=new Set();add(6.4,(k,t)=>{g.position.lerpVectors(start,end,ease(k));const fade=Math.min(1,(6.4-t)/.8);g.scale.setScalar(Math.max(.01,Math.min(ease(t/.6),fade)));
     for(const m of debris){m.userData.a+=.12;const rr=1+m.userData.h*.35;m.position.set(Math.cos(m.userData.a)*rr,m.userData.h,Math.sin(m.userData.a)*rr);m.rotation.x+=.2;m.rotation.y+=.15}
     for(const p of nearPlayers(g.position,3.2))if(!hit.has(p.group)){hit.add(p.group);body(p.group,'launch',2.6,9)}},()=>remove(g))},
  galaxysky(court){sky({color:0xffffff,map:spaceTex(),alpha:1,dur:7.5,inT:1,outT:1.5,spin:.02});sfx.shimmer?.(.8);setTimeout(()=>sfx.chime?.(.7),600);
   for(let i=0;i<9;i++)setTimeout(shootingStar,700+i*620);const r=rimOf(court);particles({count:200,life:2.5,size:.14,gravity:.4,make:(i,p,v,c)=>{p.copy(r);sph(v,rand(1,4));c.setHSL(rand(.6,.85),.8,.75);return {delay:Math.random()*1.5}}})},
  supernova(court){const r=rimOf(court),c=r.clone().add(V(0,48,0));sky({color:0x000000,alpha:.92,dur:7,inT:.8,outT:2});sfx.rumble?.(2.4,.7);
   const star=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.MeshBasicMaterial({color:0xfff6e0,fog:false}));star.position.copy(c);const corona=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.MeshBasicMaterial({color:0xffb060,transparent:true,opacity:.35,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));corona.position.copy(c);scene.add(star,corona);
   const sl=pl(0xffe0b0,0,200,c);let boom=false,shell=null,rings=[];
   add(7,(k,t)=>{if(t<2.4){const s=1+ease(t/2.4)*5+Math.sin(t*20)*.2*t;star.scale.setScalar(s);corona.scale.setScalar(s*1.8);sl.intensity=40*t}
    else{if(!boom){boom=true;remove(star,corona);flash('#ffffff',1,1.2);shake(1.5);sfx.boom?.(1.6);setTimeout(()=>sfx.boom?.(1),250);
      shell=new THREE.Mesh(new THREE.SphereGeometry(1,40,20),new THREE.MeshBasicMaterial({color:0xffc890,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false,side:THREE.DoubleSide}));shell.position.copy(c);scene.add(shell);
      for(const [col,tilt] of [[0x8f6bff,.4],[0x3c9dff,-.7],[0xff5c9a,1.2]]){const ring=new THREE.Mesh(new THREE.TorusGeometry(1,.06,8,90),new THREE.MeshBasicMaterial({color:col,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));ring.position.copy(c);ring.rotation.set(Math.PI/2+tilt,tilt,0);scene.add(ring);rings.push(ring)}
      particles({count:700,life:3,size:1.1,gravity:0,drag:.99,make:(i,p,v,col)=>{p.copy(c);sph(v,rand(20,60));col.setHSL(rand(.0,.9),.9,.7)}});
      for(const p of nearPlayers(r,60))setTimeout(()=>body(p.group,'fall',3.2),p.pos.distanceTo(c)*8)}
     const e=ease((t-2.4)/3.5);shell.scale.setScalar(5+e*160);shell.material.opacity=Math.max(0,.55*(1-e));for(const ring of rings){ring.scale.setScalar(6+e*190);ring.material.opacity=Math.max(0,1-e)}sl.intensity=Math.max(0,600*(1-e*2))}},
    ()=>{remove(star,corona);freeL(sl);if(shell)remove(shell);remove(...rings)})},
  quake(court){sky({color:0x5a0e00,alpha:.5,dur:4.8,inT:.8});const floor=court.floor;if(!floor||court.group.userData.quake)return;court.group.userData.quake=true;floor.material.userData.shared=true;const {width:sx,height:sy}=floor.geometry.parameters,cx=floor.position.x,g=court.group;
   const half=top=>{const geo=new THREE.PlaneGeometry(sx,sy/2),uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setY(i,top?.5+uv.getY(i)*.5:uv.getY(i)*.5);
    const piv=new THREE.Group();piv.position.set(cx,.01,top?-sy/2:sy/2);const m=new THREE.Mesh(geo,floor.material);m.rotation.x=-Math.PI/2;m.position.z=top?sy/4:-sy/4;m.receiveShadow=true;
    const slab=new THREE.Mesh(new THREE.BoxGeometry(sx,.6,sy/2),new THREE.MeshStandardMaterial({color:0x3a3430,roughness:1}));slab.position.set(0,-.31,m.position.z);piv.add(m,slab);g.add(piv);return piv};
   const A=half(true),B=half(false);floor.visible=false;
   const lc=document.createElement('canvas');lc.width=256;lc.height=64;const lg=lc.getContext('2d');for(let i=0;i<900;i++){lg.fillStyle=`hsl(${rand(5,35)},100%,${rand(35,65)}%)`;lg.fillRect(Math.random()*256,Math.random()*64,rand(2,10),rand(2,6))}
   const lt=new THREE.CanvasTexture(lc);lt.wrapS=lt.wrapT=THREE.RepeatWrapping;lt.repeat.set(4,1);const lava=new THREE.Mesh(new THREE.PlaneGeometry(sx,1.7),new THREE.MeshBasicMaterial({map:lt}));lava.rotation.x=-Math.PI/2;lava.position.set(cx,.025,0);g.add(lava);
   const crack=new THREE.Mesh(new THREE.PlaneGeometry(1,.18),new THREE.MeshBasicMaterial({color:0xff6a1a,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));crack.rotation.x=-Math.PI/2;crack.position.set(cx-sx/2,.03,0);g.add(crack);
   const glow=pl(0xff5a10,0,26,g.localToWorld(V(cx,1.2,0)));
   const world=g.localToWorld(V(cx,0,0));sfx.rumble?.(4.6,1);
   const onCourt=()=>players().filter(p=>{const l=g.worldToLocal(p.pos.clone());return Math.abs(l.x-cx)<sx/2&&Math.abs(l.z)<sy/2});
   let fell=false,slammed=false;
   add(4.8,(k,t)=>{shake(t<4.1?.18:0);
    // crack runs across the court
    const c1=ease((t-.4)/.8);crack.scale.x=Math.max(.001,c1*sx);crack.position.x=cx-sx/2+c1*sx/2;crack.material.opacity=t<1.4?1:0;
    // halves split open, then slam shut
    const open=t<1.2?0:t<2.1?ease((t-1.2)/.9):t<3.6?1:1-ease((t-3.6)/.35);A.rotation.x=-open*.14;B.rotation.x=open*.14;A.position.z=-sy/2-open*.7;B.position.z=sy/2+open*.7;glow.intensity=open*60;lt.offset.x=t*.15;
    if(t>1.2&&!fell){fell=true;flash('#ff7a2f',.35,.8);for(const p of onCourt())body(p.group,'fall',3);particles({count:220,life:2.2,size:.3,gravity:-9,additive:false,parent:g,make:(i,p,v,c)=>{p.set(cx+rand(-sx/2,sx/2),.1,rand(-.5,.5));v.set(rand(-1,1),rand(4,10),rand(-2,2));c.setRGB(.3,.27,.24)}});
     particles({count:160,life:2.4,size:.22,gravity:2,parent:g,make:(i,p,v,c)=>{p.set(cx+rand(-sx/2,sx/2),.1,rand(-.6,.6));v.set(rand(-.4,.4),rand(2,5),rand(-.4,.4));c.setHSL(rand(.02,.08),1,.55);return {delay:Math.random()*2}}})}
    if(t>3.95&&!slammed){slammed=true;shake(1.2);flash('#ffffff',.3,.4);sfx.boom?.(1.3);particles({count:260,life:1.6,size:.45,gravity:-1,drag:.95,additive:false,parent:g,make:(i,p,v,c)=>{p.set(cx+rand(-sx/2,sx/2),.15,rand(-.3,.3));v.set(rand(-2,2),rand(.5,2.5),rand(-6,6));c.setRGB(.6,.57,.52)}})}},
    ()=>{remove(A,B,lava,crack);freeL(glow);floor.visible=true;g.userData.quake=false})}};
 // ---- owner: the giant bell ----
 function bellSmash(g,{dir=null,real=false}={}){if(!g)return;const p0=g.getWorldPosition(V()),L=7;dir=dir?V(dir.x,0,dir.z).normalize():V(rand(-1,1),0,rand(-1,1)).normalize();p0.y=0;
  // real: that player's own game flies them for real (and everyone sees it over the network); otherwise animate the model
  if(!real)body(g,'bellsmash',4.3,{dir,lift:L});sfx.whoosh?.(.8);
  particles({count:90,life:1.1,size:.18,gravity:1,make:(i,p,v,c)=>{p.copy(p0).add(V(rand(-.4,.4),rand(0,1.5),rand(-.4,.4)));v.set(rand(-.3,.3),rand(3,6),rand(-.3,.3));c.setHSL(.38,.9,.75);return {delay:Math.random()*1.1}}});
  const bell=makeBell(renderer),R0=13,S=3.8,axis=V(0,1,0).cross(dir).normalize(),pivot=p0.clone().add(V(0,L+1+R0,0));bell.scale.setScalar(.01);scene.add(bell);
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,R0,8),new THREE.MeshStandardMaterial({color:0xd9e8e0,metalness:.9,roughness:.2}));scene.add(arm);
  const glowS=new THREE.Sprite(new THREE.SpriteMaterial({map:starTex(),color:0x9dffc8,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));scene.add(glowS);
  let hit=false;const q=new THREE.Quaternion(),hang=V();
  add(3.6,(k,t)=>{const grow=ease((t-.4)/.6);bell.scale.setScalar(Math.max(.01,S*grow*(t>2.9?1-ease((t-2.9)/.7):1)));
   // swing: from far behind, accelerating into the player at t=1.9, then on through
   const th=t<1.9?-1.45*(1-ease(Math.max(0,(t-.4)/1.5))**1.6):Math.min(.75,(t-1.9)*1.6);
   q.setFromAxisAngle(axis,th);hang.set(0,-R0,0).applyQuaternion(q);bell.position.copy(pivot).add(hang);bell.quaternion.copy(q);
   arm.position.copy(pivot).addScaledVector(hang,.5);arm.quaternion.copy(q);arm.visible=grow>.05;arm.scale.set(1,1,1);
   glowS.position.copy(bell.position);glowS.scale.setScalar(8*grow);glowS.material.opacity=.35*grow*(t>2.9?1-ease((t-2.9)/.7):1);
   if(t>=1.9&&!hit){hit=true;const at=p0.clone().add(V(0,L,0));flash('#eafff4',.7,.5);shake(1.4);sfx.bell?.(1.2,330);sfx.bell?.(.8,660);sfx.boom?.(1.2);
    light(at,0x9dffc8,140,40,1.2);particles({count:420,life:1.4,size:.32,gravity:-4,tex:starTex(),make:(i,p,v,c)=>{p.copy(at);sph(v,rand(5,15));c.setHSL(rand(.36,.42),.8,rand(.7,.95))}});
    for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(1,.05,8,64),new THREE.MeshBasicMaterial({color:0xc8ffe0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.copy(at);m.lookAt(at.clone().add(dir));scene.add(m);add(.9,kk=>{m.scale.setScalar(1+kk*(10+i*4));m.material.opacity=1-kk},()=>remove(m))}
    const w=textSprite('BELLED!','#2bff88');w.position.copy(at).y+=4;scene.add(w);add(2,(kk,tt)=>{const o=Math.min(ease(tt/.2),ease((2-tt)/.5)),pop=tt<.35?1+.4*Math.sin(tt/.35*Math.PI):1;w.scale.set(14*o*pop,3.5*o*pop,1);w.material.opacity=o;w.position.y+=.01},()=>remove(w));
    // sparkle trail behind the flying player
    particles({count:260,life:.7,size:.3,gravity:0,tex:starTex(),make:(i,p,v,c)=>{const kk=Math.random();p.set(p0.x+dir.x*46*kk,L+22*Math.sin(Math.PI*kk*.85),p0.z+dir.z*46*kk);v.set(rand(-.5,.5),rand(-.5,.5),rand(-.5,.5));c.setHSL(rand(.36,.42),.9,.8);return {delay:kk*1.7}}})}
  },()=>{remove(arm,glowS);scene.remove(bell)})}
 // ---- owner: a bomb falls, ticks, and blows up ----
 function bomb(at){at=V(at.x,0,at.z);const g=new THREE.Group();const shell=new THREE.Mesh(new THREE.SphereGeometry(.55,24,16),new THREE.MeshStandardMaterial({color:0x15161b,metalness:.6,roughness:.35}));g.add(shell);
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,.18,12),new THREE.MeshStandardMaterial({color:0x50545e,metalness:.8,roughness:.3}));cap.position.y=.58;g.add(cap);
  const fuse=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.35,6),new THREE.MeshStandardMaterial({color:0x8a6a40}));fuse.position.set(.05,.8,0);fuse.rotation.z=-.3;g.add(fuse);
  const blink=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),new THREE.MeshBasicMaterial({color:0xff2a2a}));blink.position.set(0,.2,.53);g.add(blink);g.position.copy(at).y=32;scene.add(g);sfx.whoosh?.(.7);
  const L=pl(0xff3a2a,0,8);const ring=new THREE.Mesh(new THREE.RingGeometry(1.6,2,48),new THREE.MeshBasicMaterial({color:0xff3a2a,transparent:true,opacity:.6,side:THREE.DoubleSide,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.copy(at).y=.05;scene.add(ring);
  let boomed=false,landed=false;
  add(2.3,(k,t)=>{const fall=Math.min(1,t/.9);g.position.y=Math.max(.55,32*(1-fall*fall));g.rotation.x=t*3;if(fall>=1&&!landed){landed=true;shake(.4);sfx.bounce?.(.8);g.rotation.set(0,0,0)}
   const on=Math.sin(t*(6+t*10))>0;blink.material.color.set(on?0xff2a2a:0x400000);L.position.copy(g.position).y+=1;L.intensity=on?30:0;ring.material.opacity=on?.7:.25;ring.scale.setScalar(1+.15*Math.sin(t*12));
   const fp=fuse.getWorldPosition(V());if(Math.random()<.6)particles({count:6,life:.3,size:.1,gravity:-3,make:(i,p,v,c)=>{p.copy(fp).y+=.15;sph(v,rand(.5,2));c.setHSL(.08,1,.7)}});
   if(landed&&!boomed&&t>1.15&&Math.floor(t*6)!==Math.floor((t-.016)*6))sfx.chime?.(.15)},
   ()=>{boomed=true;remove(g,ring);freeL(L);const c=at.clone().add(V(0,1,0));flash('#ffd0a0',.75,.5);shake(1.8);sfx.boom?.(2);setTimeout(()=>sfx.rumble?.(1.6,.8),80);
    light(c,0xff7a2a,180,45,1.2);
    const fire=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.MeshBasicMaterial({color:0xffb050,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));fire.position.copy(c);scene.add(fire);add(.9,kk=>{fire.scale.setScalar(.5+ease(kk)*6);fire.material.opacity=1-kk;fire.material.color.setHSL(.09-.06*kk,1,.6-.2*kk)},()=>remove(fire));
    particles({count:420,life:1.2,size:.55,gravity:-2,drag:.94,make:(i,p,v,c2)=>{p.copy(c);sph(v,rand(4,14));v.y=Math.abs(v.y)*.8+2;c2.setHSL(rand(.02,.12),1,rand(.45,.65))}});
    particles({count:160,life:3,size:1.4,gravity:1.4,drag:.97,additive:false,make:(i,p,v,c2)=>{p.copy(c).add(V(rand(-1,1),rand(0,1),rand(-1,1)));sph(v,rand(1,4));v.y=Math.abs(v.y)+1.5;c2.setRGB(.22,.21,.2);return {delay:Math.random()*.4}}});
    particles({count:90,life:1.6,size:.3,gravity:-12,additive:false,make:(i,p,v,c2)=>{p.copy(c);sph(v,rand(6,13));v.y=Math.abs(v.y)+4;c2.setRGB(.25,.2,.16)}});
    const ring2=new THREE.Mesh(new THREE.RingGeometry(.8,1.2,64),new THREE.MeshBasicMaterial({color:0xffd0a0,transparent:true,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));ring2.rotation.x=-Math.PI/2;ring2.position.copy(at).y=.08;scene.add(ring2);add(.8,kk=>{ring2.scale.setScalar(1+ease(kk)*14);ring2.material.opacity=1-kk},()=>remove(ring2));
    const sc=new THREE.Mesh(new THREE.CircleGeometry(3.4,40),new THREE.MeshBasicMaterial({color:0x0a0706,transparent:true,opacity:.8,depthWrite:false}));sc.rotation.x=-Math.PI/2;sc.position.copy(at).y=.03;scene.add(sc);add(7,(kk,tt)=>{sc.material.opacity=.8*(1-ease((tt-4)/3))},()=>remove(sc));
    for(const p of nearPlayers(at,11)){const d=p.pos.distanceTo(at);setTimeout(()=>{if(!knock?.(p.group,at,d<5?24:10))body(p.group,d<5?'launch':'fall',d<5?2.6:2.2,d<5?20:undefined)},d*30)}})}
 // ---- owner: ground slam — shock rings, cracks and dust, everyone close is thrown ----
 function slam(at){at=V(at.x,0,at.z);flash('#ffffff',.6,.35);shake(1.8);sfx.boom?.(1.8);setTimeout(()=>sfx.rumble?.(1.4,.8),60);light(V(at.x,1.5,at.z),0x9fd4ff,160,40,1);
  for(let i=0;i<3;i++){const m=new THREE.Mesh(new THREE.RingGeometry(.85,1,72),new THREE.MeshBasicMaterial({color:i?0x9fd4ff:0xffffff,transparent:true,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.set(at.x,.08+i*.02,at.z);scene.add(m);add(1.1,k=>{const e=ease(Math.max(0,k-i*.12));m.scale.setScalar(.5+e*(18+i*6));m.material.opacity=1-e},()=>remove(m))}
  const cracks=new THREE.Group();cracks.position.set(at.x,.05,at.z);for(let i=0;i<12;i++){const len=rand(3,8),m=new THREE.Mesh(new THREE.PlaneGeometry(len,.12),new THREE.MeshBasicMaterial({color:0x9fd4ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;const a=i/12*Math.PI*2+rand(-.2,.2);m.rotation.z=a;m.position.set(Math.cos(a)*len/2,0,-Math.sin(a)*len/2);cracks.add(m)}scene.add(cracks);add(3,(k,t)=>{for(const m of cracks.children)m.material.opacity=Math.max(0,1-t/2.6)},()=>remove(cracks));
  particles({count:300,life:1.5,size:.75,gravity:0,drag:.93,additive:false,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(at.x,rand(.1,.5),at.z);v.set(Math.cos(a)*rand(9,16),rand(0,1.5),Math.sin(a)*rand(9,16));c.setRGB(.72,.7,.66)}});
  particles({count:140,life:1.6,size:.35,gravity:-12,additive:false,make:(i,p,v,c)=>{p.set(at.x+rand(-1,1),.2,at.z+rand(-1,1));v.set(rand(-4,4),rand(6,12),rand(-4,4));c.setRGB(.4,.36,.32)}});
  for(const p of nearPlayers(at,13)){const d=p.pos.distanceTo(at);if(d<.8)continue;setTimeout(()=>{if(!knock?.(p.group,at,d<7?22:12))body(p.group,d<7?'launch':'fall',2.2,d<7?16:undefined)},d*25)}}
 const PK=packMakers({THREE,V,rand,sph,ease,particles,sky,flash,shake,sfx,light,add,remove,rimOf,nearPlayers,body,bolt,scene,camera,quality,textSprite,RIM_X,make:(...a)=>make(...a),realKnock:knock,
  tex:{soft:SOFT,square:SQUARE,star:starTex(),bubble:bubbleTex(),heart:HEART,petal:PETAL,energy:energyTex()}});
 const PK2=packMakers2({THREE,V,rand,sph,ease,particles,sky,flash,shake,light,add,remove,rimOf,nearPlayers,body,bolt,scene,camera,quality,textSprite,RIM_X,realKnock:knock,tex:{soft:SOFT,square:SQUARE,star:starTex(),bubble:bubbleTex(),heart:HEART,petal:PETAL,energy:energyTex()},...PK.H});
 const PKS=secretMakers({THREE,V,rand,sph,ease,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,bolt,pl,freeL,scene,camera,tex:{soft:SOFT,star:starTex()},...PK.H},renderer,sfx);
 const PKS2=secretMakers2({THREE,V,rand,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,bolt,pl,freeL,scene,camera,tex:{soft:SOFT,star:starTex()},...PK.H},renderer,sfx);
 const PKS3=secretMakers3({THREE,V,rand,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,bolt,pl,freeL,scene,camera,tex:{soft:SOFT,star:starTex()},...PK.H},renderer,sfx,PKS2);
 const PKW=warriorMakers({THREE,V,rand,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,bolt,pl,freeL,scene,camera,tex:{soft:SOFT,star:starTex()},...PK.H},renderer);
 const PKF=finishMakers({THREE,V,rand,sph,ease,particles,sky,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,bolt,pl,freeL,scene,camera,realKnock:knock,tex:{soft:SOFT,square:SQUARE,star:starTex(),petal:PETAL,bill:BILL,heart:HEART}},renderer,sfx);
 const PKX=xmasMakers({THREE,V,rand,sph,ease,particles,sky,flash,shake,sfx,light,add,remove,nearPlayers,body,scene,camera,quality,textSprite,RIM_X,realKnock:knock,tex:{soft:SOFT,square:SQUARE,star:starTex()}});const PKX2=xmasMakers2({THREE,V,rand,sph,ease,particles,sky,flash,shake,sfx,light,add,remove,nearPlayers,body,scene,camera,quality,textSprite,RIM_X,realKnock:knock,tex:{soft:SOFT,square:SQUARE,star:starTex()}});
 // effects start one per frame: several at once (all-at-once mode, other players' effects, a finisher) used to build
 // every mesh, texture and particle system in the same frame and freeze it on slower laptops
 const pend=[];function make(id,court,opts){if(!opts?.force&&(busy()||pend.length))return false;pend.push([id,court,opts]);if(pend.length>3)pend.shift();return true}
 const PKSK=skeletonMakers({THREE,V,rand,ease,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,bolt,pl,freeL,scene,camera,tex:{soft:SOFT,star:starTex()},...PK.H},renderer,sfx);
 const PKCHE=cheMakers({THREE,V,rand,ease,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,bolt,pl,freeL,scene,camera,tex:{soft:SOFT,star:starTex()},...PK.H},renderer,sfx);
 const PKGY=gynoMakers({THREE,V,rand,ease,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,bolt,pl,freeL,scene,camera,tex:{soft:SOFT,star:starTex()},...PK.H},renderer,sfx);
 const PKRS=rackstarMakers({THREE,V,rand,ease,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,bolt,pl,freeL,scene,camera,tex:{soft:SOFT,star:starTex()},...PK.H},renderer,sfx);
 function makeNow(id,court,opts){if(!opts?.force&&busy())return;holdUntil=Math.max(holdUntil,performance.now()+HOLD(id)*1000);tagCur=id;try{(PKRS.makers[id]||PKSK.makers[id]||PKCHE.makers[id]||PKGY.makers[id]||PKX.makers[id]||PKX2.makers[id]||MAKE[id]||PK.makers[id]||PK2.makers[id]||PKS.makers[id]||PKS2.makers[id]||PKS3.makers[id]||PKW.makers[id]||PKF.makers[id])?.(court,opts)}catch(e){console.warn('effect failed',e)}finally{tagCur=null}}
 const SKY_FX=new Set(['aurora','galaxysky','supernova','rainbow','thunder','meteors','quake','blackhole','tornado']);

 // ---- fireworks (owner) ----
 function fireworks(center,count=12){for(let i=0;i<count;i++)setTimeout(()=>{const at=V(center.x+rand(-25,25),rand(22,34),center.z+rand(-25,25)),hue=Math.random();
  particles({count:40,life:.9,size:.12,gravity:0,make:(j,p,v,c)=>{p.set(at.x,2,at.z);v.set(0,(at.y-2)/.9,0);c.setHSL(.1,1,.7);return {life:.9,delay:j*.02}}});sfx.whoosh?.(.3);
  setTimeout(()=>{particles({count:220,life:1.8,size:.32,gravity:-3,drag:.97,make:(j,p,v,c)=>{p.copy(at);sph(v,rand(7,11));c.setHSL((hue+(j%3)*.08)%1,1,.65)}});light(at,new THREE.Color().setHSL(hue,1,.6),60,60,.8);sfx.boom?.(.5)},900)},i*550+Math.random()*300)}

 function warm(){try{prewarmBells(renderer);const g=new THREE.Group();g.position.y=-500;g.add(makeBell(renderer));
  g.add(new THREE.Sprite(new THREE.SpriteMaterial({map:starTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false})));{const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(6),3));const ln=new THREE.Line(lg,new THREE.LineBasicMaterial({transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));ln.frustumCulled=false;g.add(ln)}
  {const m=new THREE.Mesh(new THREE.PlaneGeometry(.1,.1),new THREE.MeshBasicMaterial({map:greenAurora(),transparent:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));g.add(m)}const tex=spaceTex();const mats=[
   new THREE.PointsMaterial({size:.1,map:SOFT,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),new THREE.PointsMaterial({size:.1,map:SQUARE,vertexColors:true,transparent:true}),
   new THREE.MeshBasicMaterial({color:0xffffff,transparent:true}),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false}),
   new THREE.MeshBasicMaterial({map:tex,transparent:true,side:THREE.BackSide,fog:false,depthWrite:false}),new THREE.MeshBasicMaterial({color:0,transparent:true,side:THREE.BackSide,fog:false,depthWrite:false}),
   new THREE.MeshBasicMaterial({color:0xffffff,fog:false}),new THREE.MeshBasicMaterial({map:SOFT,transparent:true,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false,fog:false}),
   new THREE.MeshStandardMaterial({color:0xaee6ff,transparent:true,opacity:.5,emissive:0x2a6a8a}),new THREE.MeshStandardMaterial({color:0x6b5a45}),new THREE.MeshStandardMaterial({color:0x4a4038,flatShading:true}),new THREE.MeshBasicMaterial({map:energyTex(),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false})];
  const pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(new Float32Array(3),3));pg.setAttribute('color',new THREE.BufferAttribute(new Float32Array(3),3));
  for(const m of mats){const o=m.isPointsMaterial?new THREE.Points(pg,m):new THREE.Mesh(new THREE.PlaneGeometry(.1,.1),m);o.frustumCulled=false;g.add(o)}
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.1,.1,.1)),new THREE.LineBasicMaterial({color:0xffffff})));
  scene.add(g);renderer?.compile?.(scene,camera);if(renderer?.initTexture){renderer.initTexture(tex);renderer.initTexture(starTex());renderer.initTexture(greenAurora());renderer.initTexture(energyTex());renderer.initTexture(bubbleTex());renderer.initTexture(codeTex());renderer.initTexture(coronaTex());renderer.initTexture(SOFT);renderer.initTexture(SQUARE)}scene.remove(g);PKRS.warm?.()}catch(e){console.warn('fx warm-up skipped',e)}}
 (window.requestIdleCallback||setTimeout)(warm,{timeout:2500});
 // one broken effect must never stop the game: drop it and carry on
 function tick(dt){if(pend.length){const [id,c,o]=pend.shift();makeNow(id,c,o)}try{sprayTick(dt)}catch(err){console.warn(err)}for(const e of live){e.t+=dt;const k=Math.min(1,e.t/e.dur);try{e.update?.(k,e.t,dt)}catch(err){console.warn('effect stopped',err);e.t=e.dur}if(e.t>=e.dur){live.delete(e);busyJobs.delete(e);try{e.dispose?.()}catch{}}}try{tickBodies(dt)}catch(err){console.warn(err)}PK.auras.tick(dt)}
 function burst(at,hue=.78,n=90,speed=6){particles({count:n,life:.7,size:.15,gravity:-6,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(speed*.4,speed));c.setHSL(hue+rand(-.04,.04),1,.65)}});light(at,new THREE.Color().setHSL(hue,1,.6),30,10,.35)}
 return {make,busy,load:()=>live.size+pend.length,finBusy:()=>PKF.busy(),bolt,body,isDown,fireworks,flash,burst,tick,bodies,sky,SKY_FX,bellSmash,bomb,slam,dragonShot:(a,b,o)=>{try{PK.dragonShot(a,b,o)}catch(e){console.warn("dragon shot failed",e)}},meteor:at=>{try{PK.meteorAt(at)}catch(e){console.warn("meteor failed",e)}},blackHole:at=>{try{PK.blackHoleAt(at)}catch(e){console.warn("black hole failed",e)}},setAuras:list=>PK.auras.set(list),dance:(name,group)=>{try{PK2.dance(name,group)}catch(e){console.warn('dance fx failed',e)}}}}
