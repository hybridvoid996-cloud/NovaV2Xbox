// Player model. A hand-built athlete (smooth lathed body parts, tank-top jersey, baggy shorts, high-tops)
// with animation written in code: idle, run cycle, low dribble stance, running dribble and a full jump shot
// (dip → rise → set point → release + wrist flick → follow-through → landing).
// If Mixamo files are ever added to /games/hoops/ they are used instead; the API stays the same.
import * as THREE from '/vendor/three/three.module.min.js';
import {FBXLoader} from '/vendor/three/addons/loaders/FBXLoader.js';
import {mergeGeometries} from '/vendor/three/addons/utils/BufferGeometryUtils.js';
import {tier} from './perf.mjs?v=13';
// laptops: jersey textures at half size (a quarter of the memory and upload time per player)
const JS=tier()==='high'?1:.5;

const ASSETS='/games/hoops/';
export const ANIMS=['idle','run','dribble','dribble_run','shoot'];

// jersey designs: 'classic' plus the shop styles. Drawn on a canvas that wraps around the torso
// (front panel centred at x=256, back panel at x=768).
export const JERSEY_STYLES=['classic','pinstripe','city','retro','camo','neon','flames','galaxy','gold','xmas'];
function jerseyTexture(color,number,style='classic'){const c=document.createElement('canvas');c.width=1024*JS;c.height=512*JS;const g=c.getContext('2d');g.scale(JS,JS);
 const base={city:'#111216',neon:'#0b0c12',galaxy:'#120c2a',gold:'#0d0d0f',xmas:'#b8141f'}[style]||color;g.fillStyle=base;g.fillRect(0,0,1024,512);
 const accent={city:'#ff7a2f',neon:color,gold:'#d8b25a',galaxy:'#c9b8ff',xmas:'#ffffff'}[style]||'#ffffff';
 // Holiday Knit: knit texture, a white band with green trees and snowflakes across the chest, snow dots
 if(style==='xmas'){g.globalAlpha=.12;for(let y=0;y<512;y+=8)for(let x=(y/8%2)*5;x<1024;x+=10){g.fillStyle='#000';g.beginPath();g.ellipse(x,y,3,4.5,0,0,7);g.fill()}g.globalAlpha=1;
  g.fillStyle='#f4f4f4';g.fillRect(0,196,1024,112);g.fillStyle='#1c8a4c';g.fillRect(0,196,1024,10);g.fillRect(0,298,1024,10);
  for(let x=20;x<1024;x+=64){g.fillStyle='#1c8a4c';g.beginPath();g.moveTo(x,288);g.lineTo(x+18,222);g.lineTo(x+36,288);g.fill();g.fillStyle='#b8141f';g.fillRect(x+15,288,6,8)}
  g.strokeStyle='#b8141f';g.lineWidth=3;for(let x=52;x<1024;x+=64){g.save();g.translate(x,256);for(let i=0;i<3;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(-11,0);g.lineTo(11,0);g.stroke()}g.restore()}
  g.fillStyle='rgba(255,255,255,.75)';for(let i=0;i<140;i++){const y=Math.random()*512;if(y>180&&y<320)continue;g.beginPath();g.arc(Math.random()*1024,y,1.5+Math.random()*2.5,0,7);g.fill()}}
 if(style==='pinstripe'){g.fillStyle='rgba(255,255,255,.22)';for(let x=6;x<1024;x+=22)g.fillRect(x,0,2,512)}
 if(style==='retro'){const gr=g.createLinearGradient(0,170,0,330);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.28)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,170,1024,160);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,440,1024,72)}
 if(style==='camo'){for(let i=0;i<160;i++){g.fillStyle=['rgba(40,60,30,.55)','rgba(90,80,50,.5)','rgba(20,30,20,.55)','rgba(255,255,255,.08)'][i%4];g.beginPath();g.ellipse(Math.random()*1024,Math.random()*512,20+Math.random()*50,10+Math.random()*30,Math.random()*3,0,7);g.fill()}}
 if(style==='flames'){for(let i=0;i<70;i++){const x=Math.random()*1024,h=120+Math.random()*200,gr=g.createLinearGradient(0,512,0,512-h);gr.addColorStop(0,'rgba(255,90,20,.95)');gr.addColorStop(.6,'rgba(255,180,40,.75)');gr.addColorStop(1,'rgba(255,220,80,0)');g.fillStyle=gr;g.beginPath();g.moveTo(x-28,512);g.quadraticCurveTo(x-10,512-h*.6,x+Math.random()*20-10,512-h);g.quadraticCurveTo(x+18,512-h*.5,x+28,512);g.fill()}}
 if(style==='galaxy'){const gr=g.createRadialGradient(300,220,10,300,220,420);gr.addColorStop(0,'rgba(140,80,255,.55)');gr.addColorStop(1,'rgba(140,80,255,0)');g.fillStyle=gr;g.fillRect(0,0,1024,512);const g2=g.createRadialGradient(780,320,10,780,320,380);g2.addColorStop(0,'rgba(60,160,255,.45)');g2.addColorStop(1,'rgba(60,160,255,0)');g.fillStyle=g2;g.fillRect(0,0,1024,512);
  for(let i=0;i<500;i++){g.fillStyle='rgba(255,255,255,'+(.3+Math.random()*.7)+')';g.fillRect(Math.random()*1024,Math.random()*512,Math.random()<.1?3:1.5,Math.random()<.1?3:1.5)}}
 if(style==='neon'){g.shadowColor=color;g.shadowBlur=18}
 // mesh fabric, side panels, collar trim
 g.globalAlpha=.06;g.fillStyle='#fff';const st=JS<1?12:6;for(let y=0;y<512;y+=st)for(let x=(y/st%2)*st/2;x<1024;x+=st)g.fillRect(x,y,2*st/6,2*st/6);g.globalAlpha=1;
 g.fillStyle=style==='classic'?'rgba(0,0,0,.25)':accent;g.globalAlpha=style==='classic'?1:.85;g.fillRect(0,0,54,512);g.fillRect(458,0,108,512);g.fillRect(970,0,54,512);g.globalAlpha=1;
 g.fillStyle=accent;g.fillRect(0,0,1024,10);
 const label={city:'CITY',gold:'NOVA',galaxy:'NOVA',neon:'NOVA',xmas:'JOLLY'}[style]||'NOVA';
 for(const x of [256,768]){g.textAlign='center';g.textBaseline='middle';g.font=(style==='city'?'italic ':'')+'900 64px system-ui';g.fillStyle=accent;g.fillText(label,x,style==='xmas'?120:150);g.font='900 200px system-ui';g.lineWidth=10;g.strokeStyle=style==='neon'?color:'rgba(0,0,0,.35)';const ny=style==='xmas'?400:320;g.strokeText(String(number),x,ny);g.fillStyle=style==='neon'?'#0b0c12':accent;g.fillText(String(number),x,ny)}
 g.shadowBlur=0;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=JS<1?2:8;t.flipY=false;return t}   // lathe UVs run the other way round, so flip to read correctly

// smooth body part: a lathe from a [radius, y] profile (y goes down from the joint)
function part(profile,mat,{sx=1,sz=1,seg=28}={}){const pts=profile.map(([r,y])=>new THREE.Vector2(Math.max(.0005,r),y)).reverse();const geo=new THREE.LatheGeometry(pts,seg);geo.computeVertexNormals();const m=new THREE.Mesh(geo,mat);m.scale.set(sx,1,sz);m.castShadow=true;m.receiveShadow=true;return m}
const PROFILE={
 torso:[[.15,0],[.157,.06],[.168,.14],[.195,.25],[.222,.34],[.232,.41],[.226,.47],[.18,.53],[.09,.565],[0,.57]],
 chest:[[.0,.0],[.14,.02],[.16,.1],[.15,.17],[.08,.2],[0,.205]],
 upper:[[0,.04],[.054,.02],[.066,-.05],[.07,-.12],[.064,-.2],[.052,-.28],[.046,-.31],[0,-.325]],
 fore:[[0,.02],[.047,.005],[.055,-.05],[.054,-.1],[.044,-.2],[.034,-.27],[0,-.285]],
 thigh:[[0,.04],[.104,.01],[.114,-.07],[.11,-.18],[.096,-.31],[.074,-.42],[.066,-.45],[0,-.47]],
 shin:[[0,.02],[.06,0],[.074,-.07],[.075,-.15],[.06,-.27],[.044,-.38],[.04,-.41],[0,-.425]],
 short:[[.128,.04],[.134,-.06],[.142,-.2],[.15,-.34],[.153,-.42]],
 neck:[[.062,.0],[.064,-.06],[.082,-.11]]};

// a look: skin, hair, beard, build, uniform colours, shoes and accessories (all optional)
const SKINS=[0x3f2516,0x5a3520,0x7a4a2a,0x8d5a36,0xa86f48,0xc68c64,0xe0b08a,0xf1c9a5];
const HAIRS=['fade','buzz','afro','twists','braids','bald'];
const SHOES=[[0xf4f4f6,0x6d4cff],[0x111214,0xff7a2f],[0xf4f4f6,0xd9445a],[0x1b1d24,0xf4f4f6],[0xf4f4f6,0x1f9e69],[0xff7a2f,0x111214]];
export function lookFor(seed,base={}){let h=0;for(const ch of String(seed))h=(h*31+ch.charCodeAt(0))>>>0;const pick=(arr,k)=>arr[(h>>>k)%arr.length];
 const sh=pick(SHOES,3);return {skin:pick(SKINS,1),hair:pick(HAIRS,5),beard:(h>>>9)%3===0,build:.94+((h>>>11)%13)/100,shoe:sh[0],shoeAccent:sh[1],headband:(h>>>14)%2===0,sleeve:(h>>>15)%3!==0,legSleeve:(h>>>16)%4===0,wrist:(h>>>17)%2===0,...base}}

function athlete({jerseyStyle='classic',jersey=0x6d4cff,skin=0x7a4a2a,number=1,hair='fade',beard=false,build=1,shoe=0xf4f4f6,shoeAccent=null,headband=true,sleeve=true,legSleeve=false,wrist=false}={}){
 const root=new THREE.Group(),std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.55,...o});const jc=new THREE.Color(jersey),dark=jc.clone().multiplyScalar(.55);
 const skinM=new THREE.MeshPhysicalMaterial({color:skin,roughness:.46,sheen:.5,sheenColor:new THREE.Color(0xffd6b8),sheenRoughness:.55,clearcoat:.12,clearcoatRoughness:.6});
 const jerseyM=new THREE.MeshStandardMaterial({map:jerseyTexture('#'+jc.getHexString(),number,jerseyStyle),roughness:.78,side:THREE.DoubleSide});
 const sBase=({city:0x111216,neon:0x0b0c12,galaxy:0x1a1240,gold:0x0d0d0f,xmas:0x1c6a3e})[jerseyStyle];const shortsM=std(sBase?new THREE.Color(sBase):jc.clone().multiplyScalar(.9),{roughness:.72,side:THREE.DoubleSide}),trimM=std(0xffffff,{roughness:.6}),stripeM=std(dark,{roughness:.6});
 const hairM=std(0x0b0b0c,{roughness:.95}),eyeW=std(0xf6f3ee,{roughness:.3}),iris=std(0x2a1a10,{roughness:.2,metalness:.1}),lipM=std(new THREE.Color(skin).multiplyScalar(.7),{roughness:.5});
 const acc=std(jc.getHex()===0xffffff?0x111111:0xffffff,{roughness:.7}),blackM=std(0x101012,{roughness:.6});
 const shoeM=std(shoe,{roughness:.38}),accentM=std(shoeAccent??jersey,{roughness:.4}),soleM=std(0xf2f2f2,{roughness:.6}),outM=std(0x17181b,{roughness:.85}),sockM=std(0xffffff,{roughness:.95});
 const J=(parent,x,y,z)=>{const p=new THREE.Group();p.position.set(x,y,z);parent.add(p);return p};
 const ball=(r,mat,sx=1,sy=1,sz=1,seg=24)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,seg,Math.round(seg*.75)),mat);m.scale.set(sx,sy,sz);m.castShadow=true;return m};
 const cap=(r,l,mat)=>{const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,l,6,12),mat);m.castShadow=true;return m};
 const hips=J(root,0,1.0,0),spine=J(hips,0,.04,0),chest=J(spine,0,.22,0),neck=J(chest,0,.34,0),head=J(neck,0,.1,0);
 // torso under a tank-top: chest muscles push the jersey out a touch; collar and armhole trim
 const torso=part(PROFILE.torso,jerseyM,{sx:.66*build,sz:build,seg:36});torso.position.y=-.2;chest.add(torso);
 const collar=new THREE.Mesh(new THREE.TorusGeometry(.105,.014,8,32),trimM);collar.rotation.x=Math.PI/2;collar.scale.set(.72,1,1);collar.position.y=.33;chest.add(collar);
 const waist=part([[.158,.02],[.167,-.06],[.172,-.1]],shortsM,{sx:.72*build,sz:build});spine.add(waist);
 const band=new THREE.Mesh(new THREE.TorusGeometry(.166*build,.016,8,36),trimM);band.rotation.x=Math.PI/2;band.scale.set(.72,1,1);band.position.y=.01;spine.add(band);
 // neck + traps
 const neckM=part(PROFILE.neck,skinM);neckM.position.y=.02;neck.add(neckM);
 for(const s of [-1,1]){const trap=ball(.07,skinM,.9,.55,1.3);trap.position.set(-.01,-.04,s*.1);neck.add(trap)}
 // head: skull, jaw, cheeks, ears, nose, lips, eyes with irises, brows; hair and beard styles
 const skull=ball(.108,skinM,.96,1.08,.9,32);skull.position.y=.115;head.add(skull);
 const jaw=ball(.078,skinM,.98,.82,.86,28);jaw.position.set(.028,.045,0);head.add(jaw);
 for(const s of [-1,1]){const cheek=ball(.03,skinM,.8,.9,.8);cheek.position.set(.075,.085,s*.048);head.add(cheek);const ear=ball(.024,skinM,.55,1,.5);ear.position.set(-.008,.105,s*.098);head.add(ear)}
 const nose=ball(.018,skinM,1.2,1.25,1.25);nose.position.set(.104,.098,0);head.add(nose);const bridge=cap(.009,.03,skinM);bridge.position.set(.099,.118,0);head.add(bridge);
 const lips=ball(.022,lipM,.55,.45,1.3);lips.position.set(.096,.063,0);head.add(lips);
 for(const s of [-1,1]){const eye=ball(.0135,eyeW,.6,.9,1.15);eye.position.set(.092,.128,s*.034);head.add(eye);const ir=ball(.0075,iris,.5,1,1);ir.position.set(.1,.128,s*.034);head.add(ir);
  const brow=new THREE.Mesh(new THREE.BoxGeometry(.012,.008,.034),hairM);brow.position.set(.1,.146,s*.035);brow.rotation.x=s*.12;head.add(brow)}
 if(hair==='fade'||hair==='buzz'){const h2=new THREE.Mesh(new THREE.SphereGeometry(.1115,32,14,0,Math.PI*2,0,Math.PI*(hair==='fade'?.42:.48)),hairM);h2.scale.set(.97,hair==='fade'?1.16:1.1,.93);h2.position.y=.118;h2.rotation.z=.22;head.add(h2)}
 if(hair==='afro'){const a=ball(.15,hairM,1,.9,1.05,28);a.position.set(-.02,.19,0);head.add(a)}
 if(hair==='twists'){for(let i=0;i<26;i++){const a=Math.random()*Math.PI*2,e=Math.random()*1.2,tw=cap(.018,.05,hairM);tw.position.set(-.015+Math.cos(a)*Math.sin(e)*.1,.17+Math.cos(e)*.06,Math.sin(a)*Math.sin(e)*.095);tw.lookAt(head.localToWorld(new THREE.Vector3(0,.4,0)));head.add(tw)}const base=new THREE.Mesh(new THREE.SphereGeometry(.112,24,12,0,Math.PI*2,0,Math.PI*.45),hairM);base.position.y=.118;head.add(base)}
 if(hair==='braids'){for(let i=-3;i<=3;i++){const b=cap(.014,.18,hairM);b.position.set(-.005,.17,i*.026);b.rotation.z=Math.PI/2-.25;head.add(b)}const base=new THREE.Mesh(new THREE.SphereGeometry(.112,24,12,0,Math.PI*2,0,Math.PI*.44),hairM);base.position.y=.118;head.add(base)}
 // beard styles from the shop (look.beard is true for the free one, or a style name)
 if(beard==='goatee'){const t=ball(.026,hairM,.9,1.25,1.05);t.position.set(.09,.028,0);head.add(t);const m=ball(.016,hairM,.5,.35,2.1);m.position.set(.1,.078,0);head.add(m)}
 else if(beard==='chin'){const geo=new THREE.TorusGeometry(.084,.009,6,28,Math.PI);geo.rotateZ(Math.PI);geo.rotateY(Math.PI/2);const s=new THREE.Mesh(geo,hairM);s.scale.set(1,.95,1.02);const g2=new THREE.Group();g2.position.set(.04,.085,0);g2.rotation.z=.55;g2.add(s);head.add(g2);const t=ball(.014,hairM,.8,.9,1.6);t.position.set(.098,.03,0);head.add(t)}
 else if(beard==='santa'){const wM=std(0xf6f6f2,{roughness:.95});const main=ball(.088,wM,.95,1.3,1.12);main.position.set(.055,.005,0);head.add(main);const low=ball(.064,wM,.9,1.1,.95);low.position.set(.07,-.085,0);head.add(low);const tip=ball(.04,wM,.9,1.2,.85);tip.position.set(.075,-.15,0);head.add(tip);
  for(const s of [-1,1]){const side=ball(.05,wM,.9,1.2,.8);side.position.set(.03,.05,s*.07);head.add(side);const m=ball(.026,wM,.9,.6,1.4);m.position.set(.104,.078,s*.026);m.rotation.x=s*.35;head.add(m)}}
 else if(beard==='frost'){const fM=std(0xd8f2ff,{roughness:.25,metalness:.2,emissive:0x3aa8ff,emissiveIntensity:.55});const b=new THREE.Mesh(new THREE.SphereGeometry(.084,24,14,0,Math.PI*2,Math.PI*.42,Math.PI*.58),fM);b.scale.set(1,1,.92);b.position.set(.03,.05,0);head.add(b);const m=ball(.017,fM,.5,.35,2.2);m.position.set(.1,.078,0);head.add(m);
  for(let i=0;i<5;i++){const ic=new THREE.Mesh(new THREE.ConeGeometry(.008,.05,5),fM);ic.rotation.z=Math.PI;ic.position.set(.07+Math.cos((i-2)*.35)*.025,-.035,(i-2)*.024);head.add(ic)}}
 else if(beard==='viking'){const b=new THREE.Mesh(new THREE.SphereGeometry(.086,24,14,0,Math.PI*2,Math.PI*.4,Math.PI*.6),hairM);b.scale.set(1,1.02,.94);b.position.set(.03,.05,0);head.add(b);const m=ball(.018,hairM,.55,.4,2.3);m.position.set(.1,.078,0);head.add(m);const ring=std(0xd8dee8,{roughness:.25,metalness:.85});
  for(const s of [-1,1]){const br=cap(.011,.04,hairM);br.position.set(.08,-.02,s*.024);head.add(br);const r=new THREE.Mesh(new THREE.TorusGeometry(.014,.005,6,14),ring);r.rotation.x=Math.PI/2;r.position.set(.08,-.04,s*.024);head.add(r)}}
 else if(beard){const b=new THREE.Mesh(new THREE.SphereGeometry(.082,24,14,0,Math.PI*2,Math.PI*.42,Math.PI*.58),hairM);b.scale.set(1,.85,.9);b.position.set(.03,.055,0);head.add(b);const m=ball(.016,hairM,.5,.35,2.2);m.position.set(.1,.078,0);head.add(m)}
 if(headband){const hb=new THREE.Mesh(new THREE.TorusGeometry(.106,.015,8,36),acc);hb.rotation.x=Math.PI/2;hb.scale.set(.96,.92,1);hb.position.y=.148;hb.rotation.y=.2;head.add(hb)}
 const limbs={};
 for(const s of [-1,1]){const k=s<0?'L':'R';
  // arm: deltoid, upper arm (biceps), elbow, forearm, wrist, hand with fingers and thumb
  const sh=J(chest,0,.27,s*.24*build);const delt=ball(.078*build,skinM,1.05,1,1.1);delt.position.y=-.01;sh.add(delt);const armTrim=new THREE.Mesh(new THREE.TorusGeometry(.085,.01,6,24),trimM);armTrim.rotation.z=Math.PI/2;armTrim.position.set(0,.03,-s*.02);sh.add(armTrim);
  const up=part(PROFILE.upper,skinM,{sx:build,sz:build});sh.add(up);const el=J(sh,0,-.315,0);el.add(ball(.046,skinM));
  const fo=part(PROFILE.fore,skinM,{sx:build,sz:build});el.add(fo);if(k==='R'&&sleeve){const sl=part([[.056,.02],[.058,-.1],[.05,-.2],[.042,-.26]],blackM);el.add(sl)}if(wrist){const wb=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,.05,16),acc);wb.position.y=-.25;el.add(wb)}
  const wr=J(el,0,-.285,0);const palm=ball(.046,skinM,.5,1,.9);palm.position.y=-.05;wr.add(palm);
  for(let i=0;i<4;i++){const fz=(i-1.5)*.017,fl=.045+(i===1||i===2?.006:0),fg=cap(.0085,fl,skinM);fg.position.set(.012,-.105-fl*.3,fz*-s*0+fz);fg.rotation.z=.25;wr.add(fg)}
  const th=cap(.01,.035,skinM);th.position.set(.03,-.055,-s*.035);th.rotation.set(s*.6,0,.6);wr.add(th);
  // leg: short leg with side stripe, thigh (quads), knee, shin (calf), crew sock, ankle, high-top shoe
  const hip=J(hips,0,-.02,s*.105);const sl=part(PROFILE.short,shortsM);sl.position.y=.02;hip.add(sl);const st=new THREE.Mesh(new THREE.BoxGeometry(.03,.42,.012),stripeM);st.position.set(0,-.18,s*.146);hip.add(st);
  const trim=new THREE.Mesh(new THREE.TorusGeometry(.152,.008,6,30),trimM);trim.rotation.x=Math.PI/2;trim.position.y=-.4;hip.add(trim);
  const thigh=part(PROFILE.thigh,skinM,{sx:build,sz:build});hip.add(thigh);const kn=J(hip,0,-.455,0);kn.add(ball(.064,skinM,1.05,1,1));
  const shin=part(PROFILE.shin,skinM,{sx:build,sz:build});kn.add(shin);if(legSleeve&&k==='L'){const ls=part([[.08,.04],[.078,-.12],[.06,-.3]],blackM);kn.add(ls)}
  const sock=part([[.046,-.24],[.047,-.33],[.048,-.42]],sockM);kn.add(sock);
  const an=J(kn,0,-.42,0);
  // high-top: outsole, midsole, upper, toe cap, heel, collar, laces, logo
  const out=cap(.056,.19,outM);out.rotation.z=Math.PI/2;out.scale.set(.25,1,1.08);out.position.set(.06,-.1,0);an.add(out);
  const mid=cap(.056,.185,soleM);mid.rotation.z=Math.PI/2;mid.scale.set(.32,1,1.05);mid.position.set(.06,-.083,0);an.add(mid);
  const upper=ball(.07,shoeM,1.85,.82,.95,28);upper.position.set(.07,-.035,0);an.add(upper);
  const toe=ball(.05,shoeM,1.1,.7,1.05);toe.position.set(.155,-.05,0);an.add(toe);const heel=ball(.055,accentM,.8,.9,1);heel.position.set(-.02,-.03,0);an.add(heel);
  const collar2=part([[.057,.05],[.06,0],[.062,-.05]],shoeM);an.add(collar2);const tongue=ball(.03,shoeM,1.2,1.6,.7);tongue.position.set(.05,.02,0);an.add(tongue);
  for(let i=0;i<4;i++){const lace=new THREE.Mesh(new THREE.BoxGeometry(.008,.006,.05),soleM);lace.position.set(.04+i*.024,.005-i*.012,0);lace.rotation.z=-.35;an.add(lace)}
  const logo=ball(.032,accentM,1.6,.35,1.02);logo.position.set(.07,-.04,0);an.add(logo);
  limbs[k]={sh,el,wr,hip,kn,an}}
 root.userData={hips,spine,chest,neck,head,limbs,pose:{}};skinBatch(root);return root}
// fewer draw calls: every body part that shares a material becomes one skinned mesh. Each part is tied fully to the
// joint it hangs from (the joints act as the bones), so the code-driven animation moves every part exactly as before,
// but a player draws in ~16 calls instead of ~50 (5v5 with ten players: ~160 instead of ~500).
function skinBatch(root){const joints=[],parts=[];root.traverse(o=>{if(o.isMesh){if(!o.children.length&&!o.material.transparent)parts.push(o)}else joints.push(o)});
 const ji=new Map(joints.map((j,i)=>[j,i])),by=new Map();for(const m of parts){if(!ji.has(m.parent))continue;const l=by.get(m.material);l?l.push(m):by.set(m.material,[m])}
 const skel=new THREE.Skeleton(joints,joints.map(()=>new THREE.Matrix4())),I=new THREE.Matrix4();
 for(const [mat,list] of by){const geos=list.map(m=>{m.updateMatrix();const g=m.geometry.clone();g.applyMatrix4(m.matrix);for(const k of Object.keys(g.attributes))if(!['position','normal','uv'].includes(k))g.deleteAttribute(k);
   const n=g.attributes.position.count,b=ji.get(m.parent),si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){si[i*4]=b;sw[i*4]=1}
   g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));return g});
  const merged=mergeGeometries(geos,false);for(const g of geos)g.dispose();if(!merged)continue;for(const m of list){m.parent.remove(m);m.geometry.dispose()}
  // bind with identity matrices: the geometry is in each joint's own space, so a vertex ends up at joint.matrixWorld × vertex
  const sm=new THREE.SkinnedMesh(merged,mat);sm.castShadow=true;sm.receiveShadow=list.some(m=>m.receiveShadow);sm.bind(skel,I);
  // a fixed sphere around the body (arms up on a dunk included) for culling, instead of working it out from every vertex
  sm.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,1,0),1.9);root.add(sm)}}

// /games/hoops/players.json says whether the Mixamo files are there (checked once per page)
let cfgP=null;const mixamoConfig=()=>cfgP||=fetch(ASSETS+'players.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
export function createPlayer(scene,opts={}){
 const group=new THREE.Group();group.userData.player=1;scene.add(group);let body=athlete(opts);group.add(body);
 const p={group,state:'idle',mixamo:false,t:0,
  // world position of the ball hand (palm)
  hand(out,which='R'){if(this.handBone)return this.handBone.getWorldPosition(out);const w=body.userData.limbs[which==='L'?'L':'R'].wr;return w.localToWorld(out.set(0,-.075,0))},
  setState(s){if(s===this.state)return;this.state=s;if(this.mixer&&this.actions[s]){const next=this.actions[s];next.reset().fadeIn(.18).play();if(this.current&&this.current!==next)this.current.fadeOut(.18);this.current=next}},
  // info: {dribble:0..1, shotT:seconds since the shot started, releasedAt:seconds or null}
  update(dt,speed,info={}){this.t+=dt;if(this.mixer){this.mixer.update(dt*(this.state.includes('run')?Math.max(.7,speed/5):1));return}animate(body.userData,this.state,this.t,dt,speed,info)}};
 p.ready=(async()=>{try{const cfg=await mixamoConfig();if(!cfg.mixamo)return false;const loader=new FBXLoader();const model=await loader.loadAsync(ASSETS+'player.fbx');model.scale.setScalar(.01);model.rotation.y=Math.PI/2;
   model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}if(/RightHand$/.test(o.name)&&!p.handBone)p.handBone=o});
   const mixer=new THREE.AnimationMixer(model),actions={};
   for(const name of ANIMS){try{const ok=await fetch(ASSETS+name+'.fbx',{method:'HEAD'});if(!ok.ok)continue;const a=await loader.loadAsync(ASSETS+name+'.fbx');const clip=a.animations[0];if(!clip)continue;clip.name=name;
     clip.tracks=clip.tracks.filter(t=>!/Hips\.position/.test(t.name)||name==='shoot');const act=mixer.clipAction(clip);if(name==='shoot'){act.setLoop(THREE.LoopOnce,1);act.clampWhenFinished=true}actions[name]=act}catch{}}
   if(!actions.idle)return false;group.remove(body);group.add(model);body=model;Object.assign(p,{mixer,actions,mixamo:true});p.state='';p.setState('idle');return true}catch(e){return false}})();
 return p}

// Which animation a game actor shows. a.act = {name, until} plays a short one-shot pose (pass, catch, grab...).
export function pickAnim(a,has,sp,now){if(a.act&&a.act.until>now&&!a.move&&(a.jumpT<0||a.act.name==='grab')){const n=a.act.name;if(!(n==='call'&&has))return (n==='call'||n==='catch')&&sp>.6&&!has?'run_'+n:n}if(a.move)return a.move;if(a.stun>0)return 'stumble';
 if(a.jumpT>=0)return a.kind==='layup'||a.kind==='dunk'?a.kind:a.kind==='block'?'block':'shoot';if(a.cel&&a.cel.until>now&&sp<.6&&!has)return a.cel.name;return has?(sp>.6?'dribble_run':'dribble'):(sp>.6?'run':'idle')}
// how fast an actor moves forward (fs) and sideways (ls, + = to their right) relative to where they face
export function localVel(a){const v=a.vel;if(!v)return {fs:0,ls:0};const c=Math.cos(a.facing),n=Math.sin(a.facing);return {fs:v.x*c-v.z*n,ls:v.x*n+v.z*c}}
export const ANIM_RE=/^(fly|run|idle|dribble|dribble_run|shoot|layup|dunk|cross|spin|stepback|stumble|pass|catch|block|grab|scoop|steal|call|run_call|run_catch|cel_(flex|shimmy|sky|dab|small|bow|wave|salute|shrug|roof|jacks|chicken|swim|robot|sprinkler|airguitar|floss|griddy|chestpound|dino|moonwalk|spin|coolarms|meditate|powerup|beampose))$/;

// ---------- animation ----------
// Convention: the player faces +X. For limbs hanging down, +rotation.z swings forward; knees bend with −z;
// rotation.x moves a limb sideways (right side: −x = outward, left side: +x = outward).
const smooth=(v,target,dt,rate)=>v+(target-v)*(1-Math.exp(-dt*rate));
const ease=k=>k<0?0:k>1?1:k*k*(3-2*k);
function animate(u,state,t,dt,speed,info){const {L,R}=u.limbs,P={};const set=(o,axis,v)=>{P[o.uuid+axis]=[o,axis,v]};
 const run=state.includes('run'),dribble=state.includes('dribble'),shoot=state==='shoot',k=Math.min(1,speed/6.5);if(u.lastState!==state){u.lastState=state;u.st=0}u.st=(u.st||0)+dt;const st=u.st;
 let hipsY=1.0,rate=14;
 // breathing + weight shift
 const br=Math.sin(t*2.1)*.015;set(u.chest,'z',br);set(u.head,'z',-br*.5);
 if(['cross','spin','stepback','stumble'].includes(state)){rate=24;const mt=info.moveT||0,dir=info.moveDir||1,B=info.hand==='L'?L:R,F=B===L?R:L,out=B===L?1:-1;
  if(state==='cross'){const k=Math.min(1,mt/.32),sw=Math.sin(k*Math.PI);hipsY=.86;for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',.38);set(l.kn,'z',-.8);set(l.an,'z',.4);set(l.hip,'x',o*.16)}
   set(u.spine,'z',-.35);set(u.spine,'x',-dir*.28*sw);set(u.head,'z',.3);set(B.sh,'z',.35+.2*sw);set(B.el,'z',.3);set(B.sh,'x',out*(.15+.35*k));set(B.wr,'z',-.4);set(F.sh,'z',.5);set(F.el,'z',.7);set(F.sh,'x',-out*.45)}
  else if(state==='spin'){hipsY=.88;for(const l of [L,R]){set(l.hip,'z',.3);set(l.kn,'z',-.7);set(l.an,'z',.35)}set(u.spine,'z',-.3);for(const l of [L,R]){set(l.sh,'z',.6);set(l.el,'z',1.45)}set(B.sh,'x',out*.15)}
  else if(state==='stepback'){const k=Math.min(1,mt/.38),hop=Math.sin(k*Math.PI);hipsY=.92+.06*hop;for(const l of [L,R]){set(l.hip,'z',.2-.15*hop);set(l.kn,'z',-.45);set(l.an,'z',.2+.3*hop)}set(u.spine,'z',.06);
   for(const l of [L,R]){set(l.sh,'z',.8);set(l.el,'z',1.8)}set(L.sh,'x',-.22);set(R.sh,'x',.22)}
  else{const w=Math.sin(mt*14);hipsY=.72;for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',.15+o*.15);set(l.kn,'z',-1.0);set(l.hip,'x',o*.12)}set(u.spine,'z',.38);set(u.head,'z',-.2);
   set(L.sh,'z',1.6+.3*w);set(L.sh,'x',.6);set(L.el,'z',.4);set(R.sh,'z',-.5-.3*w);set(R.sh,'x',-.6);set(R.el,'z',.3)}}
 else if(state==='layup'){rate=22;const st=info.shotT||0;
  // gather → one-foot takeoff with the right knee driving up → ball extended to the rim → land
  if(st<.14){const d=ease(st/.14);hipsY=1.0-.12*d;set(L.hip,'z',.45*d);set(L.kn,'z',-.8*d);set(L.an,'z',.35*d);set(R.hip,'z',.2*d);set(R.kn,'z',-.5*d);set(u.spine,'z',-.25*d);
   set(R.sh,'z',.9);set(R.el,'z',1.6);set(L.sh,'z',.8);set(L.el,'z',1.4);set(L.sh,'x',-.25)}
  else if(st<.72){const d=ease((st-.14)/.25);set(R.hip,'z',1.25*d);set(R.kn,'z',-1.5*d);set(R.an,'z',.3);set(L.hip,'z',-.25*d);set(L.kn,'z',-.15);set(L.an,'z',-.5*d);set(u.spine,'z',-.1+.15*d);
   set(R.sh,'z',.9+1.95*d);set(R.el,'z',1.6-1.35*d);set(R.wr,'z',.3*d);set(R.sh,'x',.1);set(L.sh,'z',.8+.7*d);set(L.el,'z',1.4-.6*d);set(L.sh,'x',.35*d)}
  else{const d=ease((st-.72)/.16);hipsY=1.0-.12*d;for(const l of [L,R]){set(l.hip,'z',.35*d);set(l.kn,'z',-.6*d);set(l.an,'z',.3*d)}set(R.sh,'z',2.85-2.4*d);set(R.el,'z',.25+.3*d);set(L.sh,'z',1.5-1.2*d);set(L.el,'z',.8-.4*d)}}
 else if(state==='dunk'){rate=24;const st=info.shotT||0,C=.55;
  // crouch → two-foot takeoff, ball cocked behind the head → slam at C → hang on the rim → drop and land
  if(st<.15){const d=ease(st/.15);hipsY=1.0-.2*d;for(const l of [L,R]){set(l.hip,'z',.65*d);set(l.kn,'z',-1.2*d);set(l.an,'z',.55*d)}set(u.spine,'z',-.35*d);set(R.sh,'z',.7);set(R.el,'z',1.8);set(L.sh,'z',.7);set(L.el,'z',1.8);set(L.sh,'x',-.3);set(R.sh,'x',.3)}
  else if(st<C){const d=ease((st-.15)/(C-.15));for(const l of [L,R]){set(l.hip,'z',.65-.2*d+.35*Math.sin(d*Math.PI));set(l.kn,'z',-1.2+.2*d-.6*Math.sin(d*Math.PI));set(l.an,'z',-.4*d)}set(u.spine,'z',-.35+.55*d);
   set(R.sh,'z',.7+2.5*d);set(R.el,'z',1.8-.3*d);set(L.sh,'z',.7+2.4*d);set(L.el,'z',1.8-.4*d);set(R.sh,'x',.3-.1*d);set(L.sh,'x',-.3+.1*d)}
  else if(st<.92){const d=ease((st-C)/.08);for(const l of [L,R]){set(l.hip,'z',.15);set(l.kn,'z',-.35);set(l.an,'z',-.3)}set(u.spine,'z',.12-.1*d);
   set(R.sh,'z',3.2-.25*d);set(R.el,'z',1.5-1.4*d);set(L.sh,'z',3.1-.2*d);set(L.el,'z',1.4-1.3*d);set(R.sh,'x',.18);set(L.sh,'x',-.18);set(R.wr,'z',.6*d);set(L.wr,'z',.6*d)}
  else{const d=ease((st-.92)/.22);hipsY=1.0-.18*Math.max(0,d-.5)*2;for(const l of [L,R]){set(l.hip,'z',.15+.45*d);set(l.kn,'z',-.35-.65*d);set(l.an,'z',-.3+.6*d)}set(u.spine,'z',-.2*d);
   set(R.sh,'z',2.95-2.5*d);set(R.el,'z',.1+.5*d);set(L.sh,'z',2.9-2.5*d);set(L.el,'z',.1+.5*d)}}
 else if(shoot){rate=26;const st=info.shotT||0,rel=info.releasedAt,G0=.14;
  if(st<G0){const d=ease(st/G0);hipsY=1.0-.18*d;   // gather: sink into the legs, ball dips to the hip pocket
   for(const l of [L,R]){set(l.hip,'z',.58*d);set(l.kn,'z',-1.1*d);set(l.an,'z',.52*d)}set(u.spine,'z',-.2*d);set(u.head,'z',.12*d);
   set(R.sh,'z',.55+.2*d);set(R.el,'z',1.5+.4*d);set(R.wr,'z',-.6);set(R.sh,'x',.12);set(L.sh,'z',.5+.2*d);set(L.el,'z',1.4);set(L.sh,'x',-.28)}
  else if(rel==null||st<rel+.02){const d=ease((st-G0)/.24),tuck=ease((st-G0-.18)/.12);hipsY=.82+.18*d;   // rise: legs fire, ball goes up to the set point, elbow under it
   for(const l of [L,R]){set(l.hip,'z',.58*(1-d)+.06+.16*tuck);set(l.kn,'z',-1.1*(1-d)-.06-.3*tuck);set(l.an,'z',.52*(1-d)-.5*d)}set(u.spine,'z',-.2*(1-d)+.06*d);set(u.head,'z',.12+.1*d);
   set(R.sh,'z',.75+1.8*d);set(R.el,'z',1.9-.15*d);set(R.wr,'z',-.6-.55*d);set(R.sh,'x',.12+.1*d);set(L.sh,'z',.7+1.55*d);set(L.el,'z',1.4);set(L.sh,'x',-.28-.2*d)}
  else{const a=ease((st-rel)/.1),down=ease((st-.95)/.35),land=Math.max(0,Math.min(1,(st-.8)/.12)),hold=1-down;   // release + held follow-through
   set(R.sh,'z',(2.55+.3*a)*hold+.4*down);set(R.el,'z',(1.75-1.67*a)*hold+.45*down);set(R.wr,'z',(-1.15+2.5*a)*hold);set(R.sh,'x',.22*hold);
   set(L.sh,'z',(2.25-.1*a)*hold+.35*down);set(L.el,'z',(1.4-.7*a)*hold+.4*down);set(L.sh,'x',(-.48-.12*a)*hold);set(L.wr,'z',.3*a*hold);set(u.spine,'z',.06);set(u.head,'z',.22);
   const air=1-land;for(const l of [L,R]){set(l.hip,'z',.22*air+.38*land);set(l.kn,'z',-.36*air-.62*land);set(l.an,'z',-.5*air+.32*land)}hipsY=1.0-.12*land*(1-down)}}
 else if(state==='pass'){rate=26;const a=ease(st/.1),b=ease((st-.1)/.13);hipsY=.95;set(L.hip,'z',.38);set(L.kn,'z',-.35);set(L.an,'z',.15);set(R.hip,'z',-.18);set(R.kn,'z',-.2);set(u.spine,'z',-.12-.1*b);set(u.head,'z',.1);
  for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',.8+.7*b);set(l.el,'z',2.0*a*(1-b)+.12*b);set(l.wr,'z',-.4*(1-b)+.55*b);set(l.sh,'x',-o*.18*(1-b))}}
 else if(state==='block'){rate=28;const st=info.shotT||0;
  if(st<.1){const d=ease(st/.1);hipsY=1-.16*d;for(const l of [L,R]){set(l.hip,'z',.55*d);set(l.kn,'z',-1.05*d);set(l.an,'z',.45*d)}set(u.spine,'z',-.25*d);for(const l of [L,R])set(l.sh,'z',-.45*d);set(L.el,'z',.3);set(R.el,'z',.3)}
  else{const up=ease((st-.1)/.16),swat=ease((st-.33)/.1),dn=ease((st-.5)/.18),land=ease((st-.6)/.1)*(1-ease((st-.72)/.15));hipsY=1-.12*land;
   // legs extend then tuck at the top, then reach for the floor
   for(const l of [L,R]){set(l.hip,'z',.55*(1-up)+.35*up*(1-dn)+.4*land);set(l.kn,'z',-1.05*(1-up)-.55*up*(1-dn)-.7*land);set(l.an,'z',-.45*up*(1-land)+.35*land)}
   set(u.spine,'z',-.25*(1-up)+.1*up-.15*swat*(1-dn));set(u.head,'z',.38*up*(1-dn));
   // block arm goes straight up, then chops forward on the swat; the other arm goes out for balance
   set(R.sh,'z',(-.45+3.5*up)*(1-dn)-.35*swat*(1-dn)+.4*dn);set(R.el,'z',.08+.2*dn);set(R.sh,'x',-.08);set(R.wr,'z',.15+1.0*swat*(1-dn));
   set(L.sh,'z',(-.45+2.8*up)*(1-dn)+.35*dn);set(L.el,'z',.35+.3*dn);set(L.sh,'x',.55*up*(1-dn)+.2);set(L.wr,'z',.2)}}
 else if(state==='grab'){rate=26;const a=ease(st/.12);
  for(const l of [L,R]){set(l.hip,'z',.38*a);set(l.kn,'z',-.75*a);set(l.an,'z',.3*a)}set(u.spine,'z',.06);set(u.head,'z',.32);
  set(R.sh,'z',.5+2.55*a);set(L.sh,'z',.5+2.55*a);set(R.el,'z',.45);set(L.el,'z',.45);set(R.sh,'x',.12);set(L.sh,'x',-.12);set(R.wr,'z',-.4);set(L.wr,'z',-.4)}
 else if(state==='fly'){rate=10;const w=Math.sin(st*3);   // superhero: lead fist out front, other arm back along the body, legs trailing
  set(R.sh,'z',3.0);set(R.el,'z',.08);set(R.sh,'x',.05);set(L.sh,'z',-.25);set(L.el,'z',.2);set(L.sh,'x',.18);for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',-.12+.05*w*o);set(l.kn,'z',-.12-.08*Math.max(0,w*o));set(l.an,'z',-.65)}set(u.spine,'z',.08);set(u.head,'z',.35)}
 else if(state==='steal'){rate=30;const lunge=ease(st/.1)*(1-ease((st-.3)/.15)),sw=ease((st-.04)/.16);   // lunge and swipe at the ball
  hipsY=1-.18*lunge;set(L.hip,'z',.8*lunge);set(L.kn,'z',-1.0*lunge);set(L.an,'z',.4*lunge);set(R.hip,'z',-.35*lunge);set(R.kn,'z',-.35*lunge);set(R.an,'z',-.25*lunge);
  set(u.spine,'z',-.5*lunge);set(u.spine,'y',(-.3+.6*sw)*lunge);set(u.head,'z',.3*lunge);
  set(R.sh,'z',1.25*lunge);set(R.el,'z',.12);set(R.sh,'x',(-.55+.95*sw)*lunge);set(R.wr,'z',-.25);set(L.sh,'z',-.5*lunge);set(L.el,'z',.6);set(L.sh,'x',.3)}
 else if(state==='scoop'){rate=24;const a=ease(st/.15);hipsY=1-.26*a;for(const l of [L,R]){set(l.hip,'z',.75*a);set(l.kn,'z',-1.25*a);set(l.an,'z',.5*a)}set(L.hip,'x',.12);set(R.hip,'x',-.12);
  set(u.spine,'z',-.7*a);set(u.head,'z',.55*a);for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',.65*a);set(l.el,'z',.25);set(l.sh,'x',-o*.12)}}
 else if(state.startsWith('cel_')){rate=18;const c=state.slice(4),w=Math.sin(st*9);
  if(c==='flex'){hipsY=.96;for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',.15);set(l.kn,'z',-.3);set(l.hip,'x',o*.14);set(l.sh,'z',.12);set(l.sh,'x',o*1.45);set(l.el,'x',o*(1.7+.25*w));set(l.el,'z',.25);set(l.wr,'z',-.3)}set(u.spine,'z',.12);set(u.head,'z',.25);set(u.chest,'z',.08)}
  else if(c==='shimmy'){const v=Math.sin(st*16);hipsY=.92+.02*Math.abs(v);for(const l of [L,R]){set(l.hip,'z',.3);set(l.kn,'z',-.6);set(l.an,'z',.28)}set(u.spine,'y',v*.38);set(u.chest,'y',v*.18);set(u.spine,'z',.08);set(u.head,'y',-v*.25);set(u.head,'z',.15);
   for(const l of [L,R]){set(l.sh,'z',.75);set(l.el,'z',1.35)}set(L.sh,'x',.35+.2*v);set(R.sh,'x',-.35+.2*v)}
  else if(c==='sky'){set(R.sh,'z',3.05);set(R.el,'z',.05);set(R.sh,'x',-.1);set(L.sh,'z',.85);set(L.el,'z',1.75);set(L.sh,'x',-.35);set(u.spine,'z',.16);set(u.head,'z',.55);set(L.hip,'z',.1);set(R.hip,'z',-.08)}
  else if(c==='dab'){const a=ease(st/.18);set(R.sh,'z',2.25*a);set(R.sh,'x',-.75*a);set(R.el,'z',.05);set(L.sh,'z',1.55*a);set(L.sh,'x',-.55*a);set(L.el,'z',2.1*a);set(u.head,'z',-.45*a);set(u.head,'y',.45*a);set(u.spine,'x',.12*a);set(u.spine,'z',-.1*a);
   set(L.hip,'z',.25);set(L.kn,'z',-.45);set(R.hip,'z',.05);set(R.hip,'x',-.18)}
  else if(c==='small'){hipsY=.8;for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',.75);set(l.kn,'z',-1.3);set(l.an,'z',.5);set(l.hip,'x',o*.25)}set(u.spine,'z',-.35);set(u.head,'z',.25);
   set(R.sh,'z',.55+.18*w);set(R.sh,'x',-.25);set(R.el,'z',.25);set(R.wr,'z',.6);set(L.sh,'z',.4);set(L.sh,'x',.55);set(L.el,'z',.6)}
  else if(c==='bow'){const a=ease(st/.4);set(u.spine,'z',-.95*a);set(u.head,'z',-.15*a);set(R.sh,'z',.55);set(R.el,'z',1.7);set(R.sh,'x',.2);set(L.sh,'z',-.35*a);set(L.el,'z',1.3*a);set(L.sh,'x',.25);set(R.hip,'z',.12);set(L.hip,'z',-.08)}
  // ---- dances from the Groove Crate ----
  else if(c==='wave'){const v=Math.sin(st*10);set(R.sh,'z',2.55);set(R.sh,'x',-.55);set(R.el,'z',.35);set(R.el,'x',-.55*v);set(R.wr,'x',-.3*v);set(L.sh,'z',.15);set(u.head,'z',.15);set(u.head,'y',.15*v);set(u.spine,'x',.06*v)}
  else if(c==='salute'){const a=ease(st/.2);set(R.sh,'z',1.25*a);set(R.sh,'x',-1.15*a);set(R.el,'z',2.25*a);set(R.wr,'z',.25);set(L.sh,'z',0);set(L.sh,'x',.08);set(u.head,'z',.12);for(const l of [L,R])set(l.hip,'z',0)}
  else if(c==='shrug'){const a=ease(st/.25),b=Math.abs(Math.sin(st*4))*.12;hipsY=.99;for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',.55*a);set(l.sh,'x',o*(.7*a+b));set(l.el,'z',1.5*a);set(l.wr,'z',-.6*a)}set(u.spine,'x',.12*a);set(u.head,'x',-.2*a);set(u.head,'z',.08)}
  else if(c==='roof'){const v=Math.sin(st*10);hipsY=.92+.04*Math.abs(v);for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',2.55+.35*v);set(l.sh,'x',o*.35);set(l.el,'z',.9+.55*v);set(l.wr,'z',-.8);set(l.hip,'z',.3);set(l.kn,'z',-.55);set(l.an,'z',.25)}set(u.head,'z',.3+.1*v)}
  else if(c==='jacks'){rate=26;const k=Math.abs(Math.sin(st*6.5));hipsY=1+.14*k;for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'x',o*2.85*k);set(l.sh,'z',.1);set(l.el,'z',.1);set(l.hip,'x',o*.32*k);set(l.an,'z',-.3*k)}set(u.head,'z',.1)}
  else if(c==='chicken'){rate=24;const v=Math.abs(Math.sin(st*12)),p=Math.sin(st*12);hipsY=.9;for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',.25);set(l.sh,'x',o*(.25+.75*v));set(l.el,'z',2.45);set(l.wr,'z',.5);set(l.hip,'z',.35);set(l.kn,'z',-.6);set(l.an,'z',.3)}set(u.spine,'z',-.25);set(u.head,'z',.35*p);set(u.chest,'z',.08*p)}
  else if(c==='swim'){const v=Math.sin(st*5),w=Math.cos(st*5);hipsY=.96;for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',1.7+.4*w);set(l.sh,'x',o*(.35+.85*Math.max(0,v)));set(l.el,'z',.35+.9*Math.max(0,-v));set(l.hip,'z',.15*Math.sin(st*10+(o>0?0:3)))}set(u.spine,'z',-.35);set(u.head,'z',.45+.1*w)}
  else if(c==='robot'){rate=40;const b=Math.floor(st*4)%4,P0=[[1.55,0,1.55,0],[1.55,1.6,0,0],[0,0,1.55,1.6],[.8,1.6,.8,1.6]][b];set(R.sh,'z',P0[0]);set(R.el,'z',P0[1]);set(L.sh,'z',P0[2]);set(L.el,'z',P0[3]);set(u.head,'y',[-.4,.4,0,0][b]);set(u.spine,'y',[0,.25,-.25,0][b]);hipsY=b===3?.94:1;for(const l of [L,R])set(l.wr,'z',-.2)}
  else if(c==='sprinkler'){rate=30;const b=Math.floor(st*6)%10,y=b<7?-.7+b*.2:.7-(b-6)*.45;set(L.sh,'z',2.4);set(L.sh,'x',.95);set(L.el,'z',2.3);set(R.sh,'z',1.55);set(R.sh,'x',-.15);set(R.el,'z',.05);set(u.spine,'y',y);set(u.head,'y',y*.4);hipsY=.94;set(L.hip,'z',.35);set(L.kn,'z',-.6);set(R.hip,'z',-.1)}
  else if(c==='airguitar'){const v=Math.sin(st*16),h=Math.sin(st*8);hipsY=.86;for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',.45);set(l.kn,'z',-.9);set(l.an,'z',.4);set(l.hip,'x',o*.25)}set(L.sh,'z',1.15);set(L.sh,'x',.55);set(L.el,'z',.6);set(L.wr,'z',-.4);set(R.sh,'z',.65);set(R.sh,'x',-.15);set(R.el,'z',1.5+.45*v);set(R.wr,'z',.4*v);set(u.spine,'z',-.25);set(u.head,'z',.35*h)}
  else if(c==='floss'){rate=30;const k=Math.sin(st*9),f=Math.sin(st*18)>0?1:-1;for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'x',.65*k+(o>0?.1:-.1));set(l.sh,'z',.4*f*(o>0?1:-1));set(l.el,'z',.05)}set(u.hips,'x',-.18*k);set(u.spine,'x',.2*k);set(u.head,'x',-.1*k);hipsY=.97}
  else if(c==='griddy'){rate=26;const s2=Math.sin(st*12),b=Math.sin(st*6);hipsY=.9;for(const [l,o] of [[L,1],[R,-1]]){const me=(o>0?b:-b)>0?1:0;set(l.hip,'z',.25+.45*me);set(l.kn,'z',-.5-.5*me);set(l.an,'z',.3-.6*me);set(l.sh,'z',.6+.6*(o>0?s2:-s2));set(l.el,'z',1.6);set(l.sh,'x',o*.15)}set(u.spine,'z',-.32);set(u.head,'z',.3)}
  else if(c==='chestpound'){rate=30;const b=Math.sin(st*12);hipsY=.95;for(const [l,o] of [[L,1],[R,-1]]){const me=(o>0?b:-b);set(l.sh,'z',1.25+.25*me);set(l.sh,'x',-o*.25);set(l.el,'z',2.15-.2*me);set(l.hip,'x',o*.2);set(l.hip,'z',.2);set(l.kn,'z',-.35)}set(u.chest,'z',.1);set(u.head,'z',.45);set(u.spine,'z',.08)}
  else if(c==='dino'){const b=Math.sin(st*7.8);hipsY=.88+.05*Math.abs(b);for(const [l,o] of [[L,1],[R,-1]]){const me=(o>0?b:-b);set(l.sh,'z',.45);set(l.sh,'x',o*.15);set(l.el,'z',2.25);set(l.wr,'z',.9);set(l.hip,'z',.35+.55*Math.max(0,me));set(l.kn,'z',-.55-.6*Math.max(0,me));set(l.an,'z',.3)}set(u.spine,'z',-.45);set(u.head,'z',.55);set(u.head,'y',.25*Math.sin(st*4))}
  else if(c==='moonwalk'){const b=Math.sin(st*5);hipsY=.98;for(const [l,o] of [[L,1],[R,-1]]){const me=(o>0?b:-b);set(l.hip,'z',-.15-.25*Math.max(0,-me)+.15*Math.max(0,me));set(l.kn,'z',-.85*Math.max(0,me));set(l.an,'z',.75*Math.max(0,me));set(l.sh,'z',-.2+.35*me);set(l.el,'z',.6)}set(u.spine,'z',.12);set(u.head,'z',.05);set(u.head,'y',.3)}
  else if(c==='spin'){rate=30;u.spinTo=((st*10+Math.PI)%(Math.PI*2))-Math.PI;hipsY=1.02;for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',.9);set(l.sh,'x',-o*.4);set(l.el,'z',1.9)}set(L.hip,'z',.65);set(L.kn,'z',-1.4);set(L.hip,'x',.2);set(u.head,'z',.15)}
  else if(c==='coolarms'){const a=ease(st/.3);for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',.95*a);set(l.sh,'x',-o*.55*a);set(l.el,'z',1.75*a);set(l.el,'x',-o*.4*a);set(l.hip,'x',o*.18)}set(u.head,'z',.28*a);set(u.head,'y',.35*a);set(u.spine,'z',.08)}
  else if(c==='meditate'){rate=10;hipsY=1.35+.08*Math.sin(st*2.4);for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',1.45);set(l.kn,'z',-2.5);set(l.hip,'x',o*.75);set(l.an,'z',.4);set(l.sh,'z',.35);set(l.sh,'x',o*.35);set(l.el,'z',1.05);set(l.wr,'z',-.3)}set(u.spine,'z',.04);set(u.head,'z',-.05)}
  else if(c==='powerup'){rate=26;const a=ease(st/.4),sh=Math.sin(st*60)*.04;hipsY=1-.2*a;for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',.45*a);set(l.kn,'z',-.85*a);set(l.an,'z',.4*a);set(l.hip,'x',o*.3*a);set(l.sh,'z',.35);set(l.sh,'x',o*.5*a);set(l.el,'z',1.7*a);set(l.wr,'z',.4)}set(u.spine,'z',.12*a+sh);set(u.spine,'x',sh);set(u.head,'z',.45*a);set(u.chest,'z',.12*a)}
  else if(c==='beampose'){const push=st>1.8?ease((st-1.8)/.15):0,a=ease(st/.3);hipsY=1-.16*a;for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',.35*a);set(l.kn,'z',-.75*a);set(l.hip,'x',o*.35);set(l.sh,'z',.45*(1-push)+1.55*push);set(l.sh,'x',(o>0?-.35:.05)*(1-push));set(l.el,'z',2.05*(1-push)+.05*push);set(l.wr,'z',.9*(1-push)-.6*push)}set(u.spine,'y',-.55*(1-push));set(u.spine,'z',-.1);set(u.head,'y',.3*(1-push))}}
 else{
  const fs=info.fs||0,ls=info.ls||0,slide=run&&speed>.8&&Math.abs(ls)>Math.abs(fs)*1.15&&speed<5.2,back=run&&!slide&&fs<-.8;
  if(slide){rate=20;u.ph=((u.ph||0)+dt*speed/1.05*Math.PI*2)%(Math.PI*2000);const s=Math.sin(u.ph),lead=ls>0?R:L,trail=lead===R?L:R,lo=lead===R?-1:1,step=Math.max(0,s);
   // low wide stance; the lead foot reaches out, the trail foot pushes in; feet never cross
   hipsY=.84-.025*Math.abs(Math.cos(u.ph));for(const l of [L,R]){set(l.hip,'z',.5);set(l.kn,'z',-.95);set(l.an,'z',.42)}
   set(lead.hip,'x',lo*(.2+.22*step));set(trail.hip,'x',-lo*(.16+.14*Math.max(0,-s)));set(lead.kn,'z',-.95+.25*step);
   set(u.spine,'z',-.32);set(u.head,'z',.28);set(u.hips,'y',0);
   if(!dribble)for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',.55);set(l.sh,'x',o*.75);set(l.el,'z',.9);set(l.wr,'z',-.3)}}
  else if(run){const sp=Math.max(.9,speed),w=Math.min(1,Math.max(0,(sp-2.2)/3))*(back?.35:1),stride=(1.45+1.05*w)*(back?.75:1);u.ph=((u.ph||0)+(back?-1:1)*dt*sp/stride*Math.PI*2)%(Math.PI*2000);const ph=u.ph;rate=16+6*w;
   for(const [l,o] of [[L,0],[R,Math.PI]]){const s=Math.sin(ph+o),c=Math.cos(ph+o),fwd=Math.max(0,c),back=Math.max(0,-c);
    // thigh swings forward/back; the knee folds while the leg swings through and is nearly straight at contact
    set(l.hip,'z',s*(.36+.3*w)+.05+.12*w+(dribble?.1:0));set(l.kn,'z',-(.08+.1*w+(.45+.95*w)*fwd*Math.max(0,s+.4))-(dribble?.12:0));set(l.an,'z',.18*back*(1-w*.4)-.22*Math.max(0,-s)*w+.08*fwd)}
   const flight=1-Math.abs(Math.sin(ph));hipsY=1.0-.025*w-(dribble?.05:0)+(w>.4?-.045*w*flight:-.022*Math.abs(Math.sin(ph)));
   set(u.spine,'z',(back?.04:-.05-.17*w)-(dribble?.12:0));set(u.spine,'y',Math.sin(ph)*(.08+.1*w));set(u.hips,'y',-Math.sin(ph)*(.07+.05*w));set(u.head,'z',.04+.13*w);set(u.chest,'z',.02*Math.sin(ph*2));
   if(!dribble){const sw=Math.sin(ph);for(const [l,o] of [[L,1],[R,-1]]){const a=-sw*o*(.3+.45*w);set(l.sh,'z',a+.05*w);set(l.el,'z',.2+1.15*w+Math.max(0,a)*.35);set(l.sh,'x',o*(.08+.04*w));set(l.wr,'z',.1)}}}
  else{ // standing: athletic stance with the ball, relaxed without it
   const low=dribble?1:0;hipsY=1.0-.1*low+br*.5;
   for(const [l,o] of [[L,1],[R,-1]]){set(l.hip,'z',.32*low+.03);set(l.kn,'z',-.62*low-.05);set(l.an,'z',.3*low);set(l.hip,'x',o*.06*low)}
   set(u.spine,'z',-.28*low-.03);set(u.spine,'y',0);set(u.hips,'y',0);set(u.head,'z',.22*low);
   if(!dribble){for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',.05+Math.sin(t*1.3+o)*.03);set(l.el,'z',.25);set(l.sh,'x',o*.1)}}}
  if(dribble){// ball arm: push at the top of the bounce, soft hand catching it on the way up; free arm out as a bar
   const B=info.hand==='L'?L:R,F=B===L?R:L,out=B===L?1:-1,d=info.dribble||0,push=Math.cos(d*Math.PI*2);
   set(B.sh,'z',.42+.12*push);set(B.el,'z',.55+.45*push);set(B.wr,'z',-.5+.6*Math.max(0,-Math.sin(d*Math.PI*2)));set(B.sh,'x',.3*out);
   set(F.sh,'z',run?.55:.6);set(F.el,'z',run?1.1:1.15);set(F.sh,'x',-.4*out);set(F.wr,'z',.2)}
  if(state.endsWith('call')){const wv=Math.sin(st*10);set(R.sh,'z',2.9);set(R.sh,'x',-.3+.22*wv);set(R.el,'z',.3+.15*wv);set(R.wr,'z',.25);set(u.head,'z',.12)}
  if(state.endsWith('catch')){for(const [l,o] of [[L,1],[R,-1]]){set(l.sh,'z',1.3);set(l.el,'z',.55);set(l.wr,'z',-.6);set(l.sh,'x',-o*.18)}if(!run){set(u.spine,'z',-.1);hipsY=.97}}}
 u.hips.position.y=smooth(u.hips.position.y,hipsY,dt,rate);
 // reset joints that this pose did not mention back toward neutral, then ease everything to its target
 for(const l of [L,R])for(const j of [l.sh,l.el,l.wr,l.hip,l.kn,l.an])for(const a of ['x','y','z'])if(!P[j.uuid+a])P[j.uuid+a]=[j,a,0];
 for(const j of [u.spine,u.chest,u.head,u.hips])for(const a of ['x','y','z'])if(!P[j.uuid+a])P[j.uuid+a]=[j,a,0];
 for(const [o,a,v] of Object.values(P))o.rotation[a]=smooth(o.rotation[a],v,dt,rate);
 if(u.spinTo!=null){u.hips.rotation.y=u.spinTo;u.spinTo=null}}
