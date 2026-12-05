// Iced-out diamond bell (owner-only effect). A pavé-set bell like a chain piece: flared lip with a stone band,
// tapered body, stepped shoulder and crown, a diamond bail on top and a clapper inside. Emerald baguette bands
// and green fire give it the owner's colour. Built once; each effect clones it.
import * as THREE from '/vendor/three/three.module.min.js';

let BASE=null,ENV=null,ICE=null,GEM=null;
export const bellGem=()=>GEM;
// the shared diamond material, so the effect can make the bells flare on a hit
export const bellIce=()=>ICE;
const rnd=(a,b)=>a+Math.random()*(b-a);

// pavé: rows of round brilliant stones, each with its own highlight, packed in offset rows
function paveTex(tint){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle='#8c938f';g.fillRect(0,0,512,512);
 const r=9;for(let row=0,y=r;y<512+r;row++,y+=r*1.72)for(let x=(row%2?r:0);x<512+r;x+=r*2){const b=rnd(.55,1);
  const gr=g.createRadialGradient(x-r*.35,y-r*.35,0,x,y,r);gr.addColorStop(0,'#ffffff');gr.addColorStop(.35,`rgba(${tint[0]*b|0},${tint[1]*b|0},${tint[2]*b|0},1)`);gr.addColorStop(.85,`rgba(${tint[0]*.7|0},${tint[1]*.72|0},${tint[2]*.75|0},1)`);gr.addColorStop(1,'#5b625e');
  g.fillStyle=gr;g.beginPath();g.arc(x,y,r*.92,0,Math.PI*2);g.fill();
  // facet glints
  if(Math.random()<.35){g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=1;g.beginPath();g.moveTo(x-r*.5,y);g.lineTo(x+r*.5,y);g.moveTo(x,y-r*.5);g.lineTo(x,y+r*.5);g.stroke()}}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t}
// baguettes: long rectangular stones side by side (the bands)
function bagTex(){const c=document.createElement('canvas');c.width=512;c.height=64;const g=c.getContext('2d');g.fillStyle='#04140b';g.fillRect(0,0,512,64);
 for(let x=2;x<512;x+=22){const gr=g.createLinearGradient(x,0,x+20,64);gr.addColorStop(0,'#c8ffe0');gr.addColorStop(.4,'#2bff88');gr.addColorStop(.7,'#0a8a45');gr.addColorStop(1,'#bfffd9');g.fillStyle=gr;g.fillRect(x,4,19,56);g.fillStyle='rgba(255,255,255,.7)';g.fillRect(x+3,8,3,48)}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return t}
// four-point star for the sparkles
let STAR=null;export function starTex(){return STAR||=makeStar()}
function makeStar(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,12);gr.addColorStop(0,'#fff');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
 g.fillStyle='#fff';for(const [w,h] of [[2.2,30],[30,2.2]]){g.beginPath();g.ellipse(32,32,w,h,0,0,Math.PI*2);g.fill()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t}
// a "jeweller's light box": dark room with bright strip lights, so every stone catches a hard highlight
function jewelEnv(renderer){if(ENV||!renderer)return ENV;const s=new THREE.Scene();s.background=new THREE.Color(0x30353a);const lm=new THREE.MeshBasicMaterial({color:0xffffff}),gm=new THREE.MeshBasicMaterial({color:0x6dffb0});
 for(let i=0;i<24;i++){const p=new THREE.Mesh(new THREE.PlaneGeometry(rnd(.6,3),rnd(.2,.8)),i%6===0?gm:lm);const a=Math.random()*Math.PI*2,e=rnd(-.6,1.2);p.position.set(Math.cos(a)*Math.cos(e)*5,Math.sin(e)*5,Math.sin(a)*Math.cos(e)*5);p.lookAt(0,0,0);s.add(p)}
 const pm=new THREE.PMREMGenerator(renderer);ENV=pm.fromScene(s,.01).texture;pm.dispose();return ENV}

function build(renderer){const env=jewelEnv(renderer),pave=paveTex([255,255,255]),bag=bagTex();
 const ice=ICE=new THREE.MeshPhysicalMaterial({color:0xffffff,map:pave,metalness:.85,roughness:.1,envMap:env,envMapIntensity:3.4,clearcoat:1,clearcoatRoughness:.03,emissive:0xe4f7ee,emissiveMap:pave,emissiveIntensity:.45,side:THREE.DoubleSide});
 const emerald=GEM=new THREE.MeshPhysicalMaterial({color:0x7dffb6,map:bag,metalness:.35,roughness:.05,envMap:env,envMapIntensity:2,clearcoat:1,emissive:0x0bd46a,emissiveIntensity:.55});
 const inner=new THREE.MeshStandardMaterial({color:0x0c1410,metalness:.9,roughness:.4,side:THREE.BackSide});
 const g=new THREE.Group();
 // bell body: lathe profile from the lip (y=0) up to the shoulder
 const P=[[0.98,0.0],[1.1,0.02],[1.14,0.08],[1.12,0.15],[1.02,0.2],[0.92,0.27],[0.84,0.38],[0.78,0.55],[0.74,0.75],[0.71,0.95],[0.7,1.08],[0.73,1.15],[0.79,1.2],[0.8,1.24],[0.66,1.3],[0.52,1.33]].map(([x,y])=>new THREE.Vector2(x,y));
 const bodyG=new THREE.LatheGeometry(P,96);pave.repeat.set(1,1);const body=new THREE.Mesh(bodyG,ice);body.material.map.repeat.set(10,3);
 const lining=new THREE.Mesh(new THREE.LatheGeometry(P.map(v=>new THREE.Vector2(v.x*.94,v.y+.02)),64),inner);
 // stone bands: lip, waist and shoulder
 const band=(r,y,tube)=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,tube,12,120),emerald);m.rotation.x=Math.PI/2;m.position.y=y;m.material.map.repeat.set(18,1);return m};
 // stepped shoulder tiers and crown, like the chain piece
 const tier=(rt,rb,h,y,mat=ice)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,72,1,false),mat);m.position.y=y;return m};
 const capTop=new THREE.Mesh(new THREE.CircleGeometry(.5,48),ice);capTop.rotation.x=-Math.PI/2;capTop.position.y=1.335;
 // bail: a diamond loop on a post
 const post=tier(.12,.14,.22,1.8),loop=new THREE.Mesh(new THREE.TorusGeometry(.24,.075,18,48),ice);loop.position.y=2.12;
 const loopBand=new THREE.Mesh(new THREE.TorusGeometry(.24,.03,10,48),emerald);loopBand.position.set(0,2.12,.05);
 // clapper on a rod inside
 const rod=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,.9,10),inner),clap=new THREE.Mesh(new THREE.SphereGeometry(.17,24,16),ice);rod.position.y=.85;clap.position.y=.35;const clapper=new THREE.Group();clapper.name='clapper';clapper.add(rod,clap);
 g.add(body,lining,band(1.115,.1,.055),band(.74,.78,.03),band(.8,1.22,.045),tier(.5,.56,.12,1.39),tier(.42,.48,.14,1.52),band(.44,1.52,.03),tier(.33,.38,.12,1.64),tier(.26,.3,.1,1.74,emerald),capTop,post,loop,loopBand,clapper);
 // sparkle points scattered over the surface; they twinkle independently
 const N=180,pos=new Float32Array(N*3),col=new Float32Array(N*3),ph=new Float32Array(N);for(let i=0;i<N;i++){const k=Math.random()*(P.length-1)|0,a=P[k],b=P[k+1],f=Math.random(),r=a.x+(b.x-a.x)*f+.02,y=a.y+(b.y-a.y)*f,an=Math.random()*Math.PI*2;pos.set([Math.cos(an)*r,y,Math.sin(an)*r],i*3);ph[i]=Math.random()*20}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));sg.setAttribute('color',new THREE.BufferAttribute(col,3));
 const sparks=new THREE.Points(sg,new THREE.PointsMaterial({size:.42,map:starTex(),vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));sparks.name='sparks';g.add(sparks);
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}

// a fresh bell (shares geometry/materials with the first one; sparkles get their own colours)
// (nothing heavy lives in userData: three.js copies userData through JSON when cloning)
export function makeBell(renderer){BASE||=build(renderer);const b=BASE.clone(true);const sp=b.getObjectByName('sparks');sp.geometry=sp.geometry.clone();
 const ph=new Float32Array(sp.geometry.attributes.position.count).map(()=>Math.random()*20);b.userData.clapper=b.getObjectByName('clapper');b.userData.sparks=sp;sp.userData.ph=ph;
 b.userData.twinkle=(t,boost=1)=>{const c=sp.geometry.attributes.color,ph=sp.userData.ph;for(let i=0;i<ph.length;i++){const v=Math.pow(Math.max(0,Math.sin(t*3+ph[i])),10)*boost;c.setXYZ(i,v*.85,v,v*.9)}c.needsUpdate=true};return b}
export function prewarmBells(renderer){BASE||=build(renderer)}
