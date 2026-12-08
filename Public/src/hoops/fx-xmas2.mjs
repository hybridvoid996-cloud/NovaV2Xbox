// Christmas effects, part 2: 22 make effects and 22 dunks.
// Built from a small kit of Christmas props (trees, snowmen, presents, ornaments, bells, icicles, candles...).
// Laptop rules: every prop shares one geometry and one material per kind (made once, never thrown away),
// only basic / standard materials, short particle bursts that shrink on weaker machines, and props are only
// detached when an effect ends (nothing gets rebuilt next time).
import {flakeTex,giftTex,stripeTex} from './fx-xmas.mjs?v=10';

let KIT=null,MINT=null,AUR=null,BRICK=null;
function brickTex(THREE){if(BRICK)return BRICK;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#e9e2da';g.fillRect(0,0,128,128);
 for(let r=0;r<8;r++)for(let k=-1;k<4;k++){const x=k*32+(r%2?16:0);g.fillStyle=['#8a2a22','#7a241d','#962f26'][(r+k+3)%3];g.fillRect(x+2,r*16+2,28,12)}
 BRICK=new THREE.CanvasTexture(c);BRICK.colorSpace=THREE.SRGBColorSpace;BRICK.wrapS=BRICK.wrapT=THREE.RepeatWrapping;BRICK.repeat.set(1.5,3);return BRICK}
function mintTex(THREE){if(MINT)return MINT;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.fillStyle='#fbfbfb';g.fillRect(0,0,128,128);g.translate(64,64);g.fillStyle='#e0202e';
 for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(30,-10,62,-12);g.lineTo(60,12);g.quadraticCurveTo(26,8,0,0);g.fill()}
 g.fillStyle='#fbfbfb';g.beginPath();g.arc(0,0,9,0,7);g.fill();MINT=new THREE.CanvasTexture(c);MINT.colorSpace=THREE.SRGBColorSpace;return MINT}
function auroraTex(THREE){if(AUR)return AUR;const c=document.createElement('canvas');c.width=8;c.height=128;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,128);
 gr.addColorStop(0,'rgba(0,0,0,1)');gr.addColorStop(.35,'#555');gr.addColorStop(.8,'#fff');gr.addColorStop(1,'#000');g.fillStyle=gr;g.fillRect(0,0,8,128);AUR=new THREE.CanvasTexture(c);return AUR}

// the shared kit: geometry and materials made once
function kit(THREE){if(KIT)return KIT;const sh=m=>{m.userData.shared=true;return m};
 const S=(color,o={})=>sh(new THREE.MeshStandardMaterial({color,roughness:o.r??.5,metalness:o.m??0,emissive:o.e??0x000000,emissiveIntensity:o.ei??1,...(o.map?{map:o.map}:{}),...(o.t?{transparent:true,opacity:o.t}:{}),...(o.ds?{side:THREE.DoubleSide}:{})}));
 const mat={red:S(0xc4161f,{r:.4,m:.2}),pine:S(0x165c34,{r:.7,m:.05}),white:S(0xf4f7fb,{r:.8}),snow:S(0xffffff,{r:.95}),silver:S(0xdfe6ef,{r:.2,m:.85}),silverD:S(0xdfe6ef,{r:.22,m:.85,ds:true}),
  brown:S(0x5b3418,{r:.9}),ginger:S(0xb4692e,{r:.8}),coal:S(0x161616,{r:.9}),carrot:S(0xff7a1a,{r:.6}),ice:S(0xbfe8ff,{r:.08,m:.1,t:.82}),brick:S(0xffffff,{r:.95,map:brickTex(THREE)}),
  glowR:S(0xff1028,{e:0xff0018,ei:1.25}),glowG:S(0x10ff60,{e:0x00e04a,ei:1.15}),glowW:S(0xffffff,{e:0xffffff,ei:1.5}),glowB:S(0x3090ff,{e:0x1a78ff,ei:1.35}),flame:S(0xffa040,{e:0xff6a10,ei:3}),
  gift:S(0xffffff,{r:.55,map:giftTex(THREE)}),stripe:S(0xffffff,{r:.3,map:stripeTex(THREE)}),mint:S(0xffffff,{r:.3,map:mintTex(THREE)}),
  ornR:S(0xd01828,{r:.15,m:.7}),ornG:S(0x168a48,{r:.15,m:.7}),ornB:S(0x2a7fd8,{r:.15,m:.7})};
 const star=new THREE.Shape();for(let i=0;i<10;i++){const a=i/10*Math.PI*2+Math.PI/2,r=i%2?.45:1;i?star.lineTo(Math.cos(a)*r,Math.sin(a)*r):star.moveTo(Math.cos(a)*r,Math.sin(a)*r)}
 const sock=new THREE.Shape();sock.moveTo(-.45,1);sock.lineTo(.45,1);sock.lineTo(.45,-.35);sock.quadraticCurveTo(1.3,-.3,1.3,-.8);sock.quadraticCurveTo(1.2,-1.3,.6,-1.25);sock.lineTo(-.15,-1.25);sock.quadraticCurveTo(-.45,-1.2,-.45,-.85);sock.closePath();
 const ex=(s,d)=>{const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:.06,bevelSize:.05,bevelSegments:1,curveSegments:8});g.center();return g};
 const hook=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,3.2,0),new THREE.Vector3(0,4.3,0),new THREE.Vector3(.35,4.85,0),new THREE.Vector3(.9,4.95,0),new THREE.Vector3(1.35,4.6,0),new THREE.Vector3(1.45,4.1,0)]);
 const geo={sph:new THREE.SphereGeometry(1,16,12),lo:new THREE.SphereGeometry(1,8,6),box:new THREE.BoxGeometry(1,1,1),cone:new THREE.ConeGeometry(1,1,14),hex:new THREE.ConeGeometry(1,1,6),
  cyl:new THREE.CylinderGeometry(1,1,1,18),tube:new THREE.CylinderGeometry(1,1,1,24,1,true),torus:new THREE.TorusGeometry(1,.14,8,32),cap:new THREE.CapsuleGeometry(.5,1,4,8),
  star:ex(star,.35),sock:ex(sock,.5),bell:new THREE.LatheGeometry([[0,0],[.22,-.02],[.32,-.2],[.38,-.6],[.52,-1],[.8,-1.2],[.82,-1.26],[0,-1.26]].map(([x,y])=>new THREE.Vector2(x,y)),20),
  cane:new THREE.TubeGeometry(hook,40,.28,8,false),ring:new THREE.RingGeometry(.85,1,56),disc:new THREE.CircleGeometry(1,40)};
 return KIT={mat,geo}}

export function xmasMakers2(K){
 const {THREE,V,rand,sph,ease,particles,sky,flash,shake,sfx,light,add,nearPlayers,body,scene,textSprite,RIM_X,realKnock,tex,quality}=K;
 const {mat:Mt,geo:G}=kit(THREE);
 const RED=[1,.16,.2],GREEN=[.15,.9,.45],WHITE=[1,1,1],SILVER=[.78,.86,1];
 const pick=(c,i)=>{const p=[RED,GREEN,WHITE,SILVER][((i%4)+4)%4];c.setRGB(p[0],p[1],p[2])};
 const W=(court,x,y,z)=>court.group.localToWorld(V(x,y,z));
 const LW=(court,x,y,z,o)=>court.group.localToWorld(o.set(x,y,z));
 const cq=court=>court.group.getWorldQuaternion(new THREE.Quaternion());
 const toCourt=(court,y=0)=>W(court,RIM_X-18,y,0);
 const q=()=>Math.max(.4,quality());
 const put=o=>{scene.add(o);return o};
 const off=(...os)=>{for(const o of os)o?.parent?.remove(o)};
 const mk=(g,m,sx=1,sy=sx,sz=sx)=>{const o=new THREE.Mesh(g,m);o.scale.set(sx,sy,sz);return o};
 const grp=(...c)=>{const g=new THREE.Group();if(c.length)g.add(...c);return g};
 const popE=u=>u<=0?0:u>=1?1:1+2.70158*Math.pow(u-1,3)+1.70158*Math.pow(u-1,2);
 const clamp01=x=>x<0?0:x>1?1:x;
 const fade=(col,op=1)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:op,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
 // timeline: fire each [time, fn] once, run tick every frame
 function run(dur,ev,tick,end){ev.sort((a,b)=>a[0]-b[0]);let i=0;add(dur,(k,t,dt)=>{while(i<ev.length&&t>=ev[i][0])ev[i++][1](t);tick?.(k,t,dt)},end)}
 // simple falling bodies with a bounce or two
 function phys(B,dt){for(const b of B){if(b.dead)continue;b.v.y-=(b.g??18)*dt;b.o.position.addScaledVector(b.v,dt);if(b.s){b.o.rotation.x+=b.s.x*dt;b.o.rotation.y+=b.s.y*dt;b.o.rotation.z+=b.s.z*dt}
  const fl=b.floor??0;if(b.o.position.y<=fl&&b.v.y<0){b.o.position.y=fl;if((b.bounces??0)>0&&b.v.y<-2.5){b.bounces--;b.v.y*=-.42;b.v.x*=.6;b.v.z*=.6;b.s?.multiplyScalar(.5);b.onBounce?.(b)}else{b.v.set(0,0,0);b.s?.set(0,0,0);b.dead=true;b.onLand?.(b)}}}}

 // ---------- props (front = +z, origin at the bottom unless noted) ----------
 function present(s=1){const g=grp(mk(G.box,Mt.gift,s));g.children[0].position.y=s/2;for(const r of [-1,1]){const b=mk(G.torus,Mt.pine,s*.22);b.position.set(r*s*.18,s*1.04,0);b.rotation.z=r*.6;g.add(b)}return g}
 function tree(h=8){const g=grp(),tr=mk(G.cyl,Mt.brown,h*.045,h*.16,h*.045);tr.position.y=h*.08;g.add(tr);
  for(const [r,hh,y] of [[.4,.34,.1],[.33,.3,.3],[.25,.27,.48],[.16,.24,.66]]){const c=mk(G.cone,Mt.pine,h*r,h*hh,h*r);c.position.y=h*(y+hh/2);c.rotation.y=y*9;g.add(c);const sn=mk(G.cone,Mt.snow,h*r*.55,h*hh*.22,h*r*.55);sn.position.y=h*(y+hh*.9);g.add(sn)}
  const st=mk(G.star,Mt.glowW,h*.11);st.position.y=h*.98;g.add(st);const bulbs=[],gm=[Mt.glowR,Mt.glowG,Mt.glowW,Mt.glowB];
  for(let i=0;i<26;i++){const f=i/26,y=h*(.15+f*.68),r=h*.38*(1-(y/h-.12)/.78)*.92,a=i*2.4,b=mk(G.lo,gm[i%4],h*.042);b.position.set(Math.cos(a)*r,y,Math.sin(a)*r);g.add(b);bulbs.push(b)}
  g.userData.bulbs=bulbs;g.userData.star=st;return g}
 function snowman(s=1){const g=grp();for(const [r,y] of [[.9,.85],[.66,2.1],[.46,3.05]]){const b=mk(G.sph,Mt.snow,r*s);b.position.y=y*s;g.add(b)}
  for(const x of [-.16,.16]){const e=mk(G.lo,Mt.coal,.06*s);e.position.set(x*s,3.15*s,.4*s);g.add(e)}
  const n=mk(G.cone,Mt.carrot,.08*s,.5*s,.08*s);n.rotation.x=Math.PI/2;n.position.set(0,3.04*s,.66*s);g.add(n);
  for(let i=0;i<3;i++){const b=mk(G.lo,Mt.coal,.07*s);b.position.set(0,(1.85+i*.28)*s,.64*s);g.add(b)}
  const sc=mk(G.torus,Mt.red,.48*s,.48*s,.9*s);sc.rotation.x=Math.PI/2;sc.position.y=2.62*s;g.add(sc);
  const hat=grp(mk(G.cyl,Mt.coal,.55*s,.06*s,.55*s),mk(G.cyl,Mt.coal,.34*s,.6*s,.34*s));hat.children[1].position.y=.3*s;const band=mk(G.cyl,Mt.red,.35*s,.1*s,.35*s);band.position.y=.1*s;hat.add(band);hat.position.y=3.45*s;g.add(hat);
  g.userData.hat=hat;g.userData.nose=n;return g}
 function ornament(r=1,m=Mt.ornR){const g=grp(mk(G.sph,m,r)),c=mk(G.cyl,Mt.silver,r*.22,r*.26,r*.22);c.position.y=r*1.02;const l=mk(G.torus,Mt.silver,r*.13);l.position.y=r*1.28;g.add(c,l);return g}
 function bell(s=1){const g=grp(mk(G.bell,Mt.silverD,s)),cl=mk(G.sph,Mt.silver,.18*s);cl.position.y=-1.18*s;const bow=mk(G.torus,Mt.red,.3*s);bow.position.y=.05*s;bow.rotation.y=Math.PI/2;g.add(cl,bow);return g}
 function ginger(s=1){const g=grp(),h=mk(G.sph,Mt.ginger,.55*s);h.position.y=3*s;const b=mk(G.cap,Mt.ginger,1.1*s,1*s,1.1*s);b.position.y=1.9*s;g.add(h,b);
  for(const x of [-1,1]){const a=mk(G.cap,Mt.ginger,.48*s,.85*s,.48*s);a.rotation.z=x*1.15;a.position.set(x*.82*s,2.3*s,0);const l=mk(G.cap,Mt.ginger,.55*s,1.1*s,.55*s);l.rotation.z=x*.35;l.position.set(x*.42*s,.75*s,0);g.add(a,l);
   const e=mk(G.lo,Mt.white,.08*s);e.position.set(x*.18*s,3.1*s,.5*s);g.add(e)}
  for(let i=0;i<3;i++){const d=mk(G.lo,i===1?Mt.glowR:Mt.white,.11*s);d.position.set(0,(1.6+i*.38)*s,.55*s);g.add(d)}
  const sm=mk(G.torus,Mt.white,.2*s);sm.position.set(0,2.85*s,.48*s);sm.scale.y=.08*s;g.add(sm);g.scale.z=.55;return g}
 function stocking(s=1){const g=grp(),b=mk(G.sock,Mt.red,s);b.position.y=-1*s;const c=mk(G.box,Mt.white,1.05*s,.42*s,.62*s);c.position.y=-.02*s;g.add(b,c);return g}
 function icicle(len=2,r=.25){const g=grp(),c=mk(G.hex,Mt.ice,r,len,r);c.rotation.x=Math.PI;c.position.y=-len/2;g.add(c);return g}
 function wreath(r=3){const g=grp(mk(G.torus,Mt.pine,r,r,r*1.6));g.children[0].scale.z=r*1.6;for(let i=0;i<14;i++){const a=i/14*Math.PI*2,b=mk(G.lo,i%2?Mt.glowR:Mt.white,r*.07);b.position.set(Math.cos(a)*r,Math.sin(a)*r,r*.12);g.add(b)}
  const bw=grp(mk(G.torus,Mt.red,r*.18),mk(G.torus,Mt.red,r*.18));bw.children[0].position.x=-r*.15;bw.children[1].position.x=r*.15;bw.position.y=-r;bw.position.z=r*.15;g.add(bw);return g}
 function candle(h=2.5,m=Mt.white){const g=grp(mk(G.cyl,m,.35,h,.35));g.children[0].position.y=h/2;const f=mk(G.lo,Mt.flame,.2,.42,.2);f.position.y=h+.3;f.visible=false;g.add(f);g.userData.flame=f;return g}
 function cracker(len=6){const g=grp(),L=grp(),R=grp(),r=len*.11;for(const [half,sgn] of [[L,-1],[R,1]]){const body=mk(G.cyl,Mt.red,r,len*.27,r);body.rotation.z=Math.PI/2;body.position.x=sgn*len*.135;
   const neck=mk(G.cyl,Mt.white,r*.5,len*.06,r*.5);neck.rotation.z=Math.PI/2;neck.position.x=sgn*len*.3;const end=mk(G.cone,Mt.stripe,r*1.05,len*.16,r*1.05);end.rotation.z=-sgn*Math.PI/2;end.position.x=sgn*len*.41;
   const band=mk(G.cyl,Mt.glowG,r*1.04,len*.03,r*1.04);band.rotation.z=Math.PI/2;band.position.x=sgn*len*.2;half.add(body,neck,end,band);g.add(half)}g.userData.L=L;g.userData.R=R;return g}
 function chimney(s=1){const g=grp(mk(G.box,Mt.brick,2.2*s,4*s,2.2*s)),top=mk(G.box,Mt.brick,2.6*s,.5*s,2.6*s),sn=mk(G.box,Mt.snow,2.7*s,.3*s,2.7*s);g.children[0].position.y=2*s;top.position.y=4.1*s;sn.position.y=4.45*s;g.add(top,sn);return g}
 function peppermint(r=1){const g=grp(mk(G.cyl,Mt.mint,r,.35*r,r));return g}
 function mug(s=1){const g=grp(),w=mk(G.tube,Mt.red,s,1.6*s,s);w.position.y=.8*s;const bt=mk(G.cyl,Mt.red,s,.1*s,s);bt.position.y=.05*s;const coco=mk(G.cyl,Mt.brown,.96*s,.05*s,.96*s);coco.position.y=1.45*s;
  const h=mk(G.torus,Mt.red,.5*s,.5*s,1.4*s);h.position.set(1.05*s,.85*s,0);const band=mk(G.tube,Mt.white,1.01*s,.18*s,1.01*s);band.position.y=1.2*s;g.add(w,bt,coco,h,band);return g}
 function flakeMesh(s=1){const g=grp();for(let i=0;i<6;i++){const p=grp(),arm=grp(mk(G.box,Mt.glowB,.28*s,5*s,.28*s));arm.children[0].position.y=2.5*s;
   for(const [y,l] of [[2.6,1.6],[3.9,1.1]])for(const r of [-1,1]){const br=mk(G.box,Mt.glowB,.2*s,l*s,.2*s);br.position.set(r*Math.sin(.8)*l*s/2,y*s+Math.cos(.8)*l*s/2,0);br.rotation.z=-r*.8;arm.add(br)}
   const tip=mk(G.lo,Mt.glowW,.3*s);tip.position.y=5.1*s;arm.add(tip);p.rotation.z=i/6*Math.PI*2;p.add(arm);g.add(p)}
  g.add(mk(G.sph,Mt.glowW,.6*s,.6*s,.25*s));return g}
 function trainCar(i){const g=grp();if(i===0){const b=mk(G.box,Mt.red,1.1,.5,1.6);b.position.y=.45;const boil=mk(G.cyl,Mt.pine,.42,1.1,.42);boil.rotation.x=Math.PI/2;boil.position.set(0,.95,.25);const cab=mk(G.box,Mt.red,1.05,.9,.6);cab.position.set(0,1.1,-.45);
   const st=mk(G.cyl,Mt.coal,.15,.5,.15);st.position.set(0,1.45,.55);const lamp=mk(G.lo,Mt.glowW,.14);lamp.position.set(0,1,.82);g.add(b,boil,cab,st,lamp);g.userData.stack=st}
  else{const b=mk(G.box,i%2?Mt.pine:Mt.red,1.05,.6,1.5);b.position.y=.5;const p=present(.6);p.position.y=.8;p.rotation.y=i;g.add(b,p)}
  for(const x of [-.55,.55])for(const z of [-.5,.5]){const w=mk(G.cyl,Mt.coal,.22,.12,.22);w.rotation.z=Math.PI/2;w.position.set(x,.22,z);g.add(w)}return g}

 // ---------- bursts ----------
 function snowPuff(at,n=40,up=6){particles({count:n,life:1.4,size:.55,gravity:-5,drag:.95,additive:false,make:(i,p,v,c)=>{p.set(at.x+rand(-.5,.5),at.y+.2,at.z+rand(-.5,.5));sph(v,rand(1,up));v.y=Math.abs(v.y)+1;c.setRGB(.95,.97,1)}})}
 function confetti(at,n=160,sp=9,up=5){particles({count:n,life:2.6,size:.34,gravity:-4,drag:.965,additive:false,tex:tex.square,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(sp*.3,sp));v.y=Math.abs(v.y)+up;pick(c,i)}})}
 function glitter(at,n=120,sp=8,cols){particles({count:n,life:1.6,size:.55,gravity:-2,drag:.95,tex:tex.star,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(sp*.3,sp));cols?c.setRGB(...cols[i%cols.length]):pick(c,i)}})}
 function sparks(at,n=160,sp=10,cols,g=-8,size=.32){particles({count:n,life:1.3,size,gravity:g,drag:.97,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(sp*.35,sp));cols?c.setRGB(...cols[i%cols.length]):pick(c,i)}})}
 function shards(at,n=160,sp=10,cols){particles({count:n,life:1.8,size:.36,gravity:-12,drag:.98,additive:false,tex:tex.square,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(sp*.3,sp));v.y=Math.abs(v.y)*.8+2;c.setRGB(...cols[i%cols.length])}})}
 // a tiny burst that uses the shared pool (cheap enough to fire many at once)
 function pop(at,cols,sp=5){particles({count:14,life:.8,size:.5,gravity:-6,drag:.95,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(sp*.4,sp));c.setRGB(...cols[i%cols.length])}})}
 function ringFx(at,col=0xcff0ff,max=12,dur=1,face){const m=new THREE.Mesh(G.ring,fade(col));m.position.copy(at);if(face)m.lookAt(face);else{m.rotation.x=-Math.PI/2;m.position.y=Math.max(at.y,.07)}put(m);
  add(dur,k=>{m.scale.setScalar(.5+ease(k)*max);m.material.opacity=1-k},()=>{off(m);m.material.dispose()})}
 function firework(at,delay=0,big=1){setTimeout(()=>{particles({count:14,life:.5,size:.35,gravity:0,make:(i,p,v,c)=>{p.set(at.x,at.y-9,at.z);v.set(0,18,0);c.setRGB(1,.85,.8);return {delay:i*.025}}});
  setTimeout(()=>{const col=(Math.random()*3)|0;particles({count:170*big,life:1.6,size:.38,gravity:-3,drag:.965,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(6,10)*big);pick(c,i%3===0?2:col)}});
   particles({count:36,life:1.2,size:.9,gravity:-1,drag:.95,tex:flakeTex(THREE),make:(i,p,v,c)=>{p.copy(at);sph(v,rand(2,5));c.setRGB(.9,.95,1)}});sfx?.boom?.(.35)},500)},delay*1000)}
 function word(text,color,at,dur=2,w=18){const s=textSprite(text,color);s.position.copy(at);put(s);s.material.opacity=0;
  add(dur,(k,t)=>{const o=Math.min(ease(clamp01(t/.25)),ease(clamp01((dur-t)/.4)));s.material.opacity=o;const p=t<.3?1+.3*Math.sin(t/.3*Math.PI):1;s.scale.set(w*o*p,w/4*o*p,1);s.position.y=at.y+t*.4},()=>{off(s);s.material.map?.dispose?.();s.material.dispose()})}
 function knockNear(at,r,power){for(const p of nearPlayers(at,r)){const d=p.pos.distanceTo(at);setTimeout(()=>{if(!realKnock?.(p.group,at,d<r*.5?power:power*.5))body(p.group,'fall',2.2)},d*30)}}
 function slam(at,power=16,r=8){flash('#ffffff',.45,.25);shake(1.2);sfx?.slam?.();knockNear(at,r,power);light(V(at.x,3,at.z),0xff5060,80,24,.8)}
 const ICE=[[.75,.9,1],[1,1,1],[.55,.8,1]],RW=[[1,.15,.2],[1,1,1]],FIRE=[[1,.55,.1],[1,.25,.08],[1,.8,.4]],CRUMB=[[.7,.38,.15],[.55,.28,.1],[1,1,1]];
 const glowCols=[Mt.glowR,Mt.glowG,Mt.glowW,Mt.glowB],glowRGB=[RED,GREEN,WHITE,[.5,.8,1]];

 const M={};
 // =================== MAKE EFFECTS ===================
 // Tree Lighting: a giant tree rises out of the snow and its lights switch on from the bottom up
 M.xmas_tree=court=>{const at=W(court,RIM_X-5,0,0),h=11,t=tree(h),bl=t.userData.bulbs,st=t.userData.star;for(const b of bl)b.visible=false;st.scale.setScalar(.01);t.position.copy(at);t.position.y=-h;put(t);
  snowPuff(at,60,6);sfx?.rumble?.(1,.5);let lit=0;
  run(5.4,[[2.3,()=>{flash('#ffffff',.35,.3);shake(.8);sfx?.chime?.(1);sfx?.shimmer?.(1);light(V(at.x,h,at.z),0xffffff,80,30,1.2);glitter(V(at.x,h*.93,at.z),150,9);for(let i=0;i<4;i++)firework(V(at.x+rand(-10,10),rand(18,24),at.z+rand(-10,10)),.2+i*.3)}]],
   (k,tt)=>{t.position.y=at.y-h*(1-ease(clamp01(tt/.9)))-(tt>4.4?ease(clamp01((tt-4.4)/.9))*h*1.05:0);const n=Math.min(bl.length,Math.floor(Math.max(0,tt-1)/1.2*bl.length));
    while(lit<n){bl[lit++].visible=true;if(lit%6===0)sfx?.twinkle?.(.25)}if(tt>2.3)st.scale.setScalar(h*.11*(1+.3*Math.sin(clamp01((tt-2.3)/.3)*Math.PI)));st.rotation.y=tt*1.5;
    t.rotation.y=Math.sin(tt*.8)*.1},()=>off(t))};

 // Snowman Squad: a ring of snowmen pops out of the snow, throws their hats and bursts
 M.xmas_snowmen=court=>{const cx=RIM_X-6,c=W(court,cx,0,0),men=[],n=6;
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s=snowman(1.3);s.position.copy(W(court,cx+Math.cos(a)*6,0,Math.sin(a)*6));s.lookAt(c.x,s.position.y,c.z);s.scale.setScalar(.01);put(s);men.push({s,d:i*.1,hv:0})}
  sfx?.twinkle?.(.8);snowPuff(c,40,4);
  run(3.6,[[2.8,()=>{for(const m of men){const p=m.s.position.clone();p.y+=2.4;off(m.s);snowPuff(p,40,7);pop(p,RW,6)}flash('#ffffff',.3,.25);shake(.9);sfx?.boom?.(.9);ringFx(c,0xcff0ff,14,1);confetti(V(c.x,3,c.z),160,10,6)}]],
   (k,t,dt)=>{for(const m of men){const u=(t-m.d)/.45;if(t<2.8)m.s.scale.setScalar(Math.max(.01,popE(clamp01(u))));if(u>0&&u<1)m.s.rotation.z=Math.sin(u*20)*.08*(1-u);
    if(t>1.8){const h=m.s.userData.hat,w=t-1.8;h.position.y=3.45*1.3+w*7-w*w*5;h.rotation.x=w*9}}},()=>{for(const m of men)off(m.s)})};

 // Ornament Drop: a giant bauble falls from the sky and shatters into glitter, little baubles bounce out
 M.xmas_ornament=court=>{const at=W(court,RIM_X-4,0,0),r=2.6,ms=[Mt.ornR,Mt.ornG,Mt.ornB],m0=ms[(Math.random()*3)|0],o=ornament(r,m0);o.position.set(at.x,34,at.z);put(o);sfx?.whoosh?.(.7);
  const B=[];let hit=false;const col=m0===Mt.ornR?[1,.15,.2]:m0===Mt.ornG?[.15,.85,.4]:[.25,.55,1];
  run(5,[],(k,t,dt)=>{if(!hit){const y=34-t*t*40;o.rotation.y=t*3;if(y<=r){hit=true;off(o);const c=V(at.x,r,at.z);flash('#ffffff',.5,.3);shake(1.2);sfx?.boom?.(1);sfx?.crack?.(.8);light(V(at.x,3,at.z),0xffffff,90,26,1);
     shards(c,220,12,[col,SILVER,WHITE]);glitter(c,140,10);ringFx(at,0xffffff,12,1);snowPuff(at,40,5);
     for(let i=0;i<7;i++){const b=ornament(.5,[...ms,Mt.silver][i%4]);b.position.copy(c);put(b);const v=V();sph(v,rand(5,9));v.y=Math.abs(v.y)+6;B.push({o:b,v,s:V(rand(-6,6),rand(-6,6),0),floor:.5,bounces:2})}}else o.position.y=y}
    phys(B,dt);if(t>4.2)for(const b of B)b.o.scale.setScalar(Math.max(.01,1-(t-4.2)/.7))},()=>{off(o);for(const b of B)off(b.o)})};

 // Star Topper: a huge star sinks over the rim with turning light rays, then bursts
 M.xmas_star=court=>{const top=W(court,RIM_X-2,9,0),st=mk(G.star,Mt.glowW,.01);st.position.copy(top);st.position.y=26;st.lookAt(toCourt(court,26));put(st);
  const rays=grp(),rm=fade(0xffffff,0);for(let i=0;i<8;i++){const p=grp(),b=mk(G.box,rm,.18,36,.18);b.position.y=18;p.rotation.z=i/8*Math.PI*2;p.add(b);rays.add(p)}rays.position.copy(top);rays.lookAt(toCourt(court,9));put(rays);
  sky({color:0x061226,alpha:.4,dur:4.2,inT:.5,outT:1});sfx?.shimmer?.(.6);
  run(4.2,[[2.8,()=>{flash('#ffffff',.55,.35);shake(1);sfx?.chime?.(1);sfx?.boom?.(.8);light(top,0xffffff,120,40,1);
    particles({count:220,life:1.6,size:.9,gravity:0,drag:.95,tex:tex.star,make:(i,p,v,c)=>{p.copy(top);const a=Math.random()*Math.PI*2;v.set(Math.cos(a),Math.sin(a)*.25,Math.sin(a)).multiplyScalar(rand(10,16));pick(c,i%2?2:3)}});
    sparks(top,240,12,[RED,WHITE,GREEN],-9);ringFx(top,0xffffff,16,.9,toCourt(court,9))}]],
   (k,t)=>{const d=ease(clamp01(t/1.4));st.position.y=26-(26-top.y)*d;st.scale.setScalar(t<2.8?.01+2.6*d:Math.max(.01,2.6*(1-(t-2.8)/.4)));st.rotation.z=t*.6;
    rm.opacity=t<2.8?clamp01((t-.8)/.6)*.3:Math.max(0,.3*(1-(t-2.8)/.6));rays.children.forEach((p,i)=>p.rotation.z=i/8*Math.PI*2+t*.5)},()=>{off(st,rays);rm.dispose()})};

 // Jingle Bells: three bells swing above the rim, every swing rings out a wave
 M.xmas_bells=court=>{const bs=[],face=toCourt(court,8);for(let i=0;i<3;i++){const b=bell(1.6),z=(i-1)*3.4,top=W(court,RIM_X-3,7.6,z),rope=mk(G.cyl,Mt.white,.04,14,.04);rope.position.y=7;b.add(rope);b.position.copy(top);b.position.y=26;b.lookAt(face.x,26,face.z);put(b);bs.push({b,top,ph:i*1.1,last:0})}
  sfx?.bell?.(.5,880);
  run(4.8,[],(k,t)=>{for(const [i,x] of bs.entries()){const env=t<.7?ease(t/.7):t>3.8?1-ease(clamp01((t-3.8)/.8)):1;x.b.position.y=26-(26-x.top.y)*env;const sw=Math.sin(t*4.2+x.ph);x.b.rotation.x=sw*.55;
    const s=Math.sign(Math.cos(t*4.2+x.ph));if(t>.7&&t<3.8&&s!==x.last&&x.last!==0){const mouth=x.b.localToWorld(V(0,-1.9,0));sfx?.bell?.(.35,[660,784,988][i]);ringFx(mouth,0xffffff,6,.7,face);pop(mouth,[WHITE,RED,GREEN],6)}x.last=s}
    if(Math.random()<.2&&t>.7&&t<3.8){const b=bs[(Math.random()*3)|0];pop(b.b.localToWorld(V(0,-1.9,0)),[WHITE,[.8,.9,1]],3)}},()=>{for(const x of bs)off(x.b)})};

 // Gingerbread Run: gingerbread men race round the key, then leap into the rim and crumble
 M.xmas_gingerbread=court=>{const cx=RIM_X-6,n=8,G8=[],rim=W(court,RIM_X,3.4,0),tp=V(),nx=V();for(let i=0;i<n;i++){const g=ginger(.55);g.scale.multiplyScalar(.01);put(g);G8.push({g,from:null,done:false})}
  sfx?.twinkle?.(.6);word('RUN RUN RUN','#e8a25a',W(court,RIM_X-6,8,0),2.2,16);
  run(4.6,[[3.9,()=>{firework(V(rim.x,rim.y+14,rim.z),0,1.1);sfx?.cheer?.(.6)}]],(k,t)=>{for(const [i,x] of G8.entries()){if(x.done)continue;const a=i/n*Math.PI*2+t*1.7;
    if(t<2.6){LW(court,cx+Math.cos(a)*5.5,Math.abs(Math.sin(t*12+i))*.5,Math.sin(a)*5.5,tp);LW(court,cx+Math.cos(a+.1)*5.5,0,Math.sin(a+.1)*5.5,nx);x.g.position.copy(tp);nx.y=tp.y;x.g.lookAt(nx);const s=popE(clamp01(t/.5));x.g.scale.set(s+.01,s+.01,(s+.01)*.55)}
    else{if(!x.from)x.from=x.g.position.clone();const u=clamp01((t-2.6-i*.08)/.7);x.g.position.lerpVectors(x.from,rim,u);x.g.position.y+=Math.sin(u*Math.PI)*6;x.g.rotation.x=u*6;
     if(u>=1){x.done=true;off(x.g);particles({count:40,life:1.2,size:.3,gravity:-10,drag:.97,additive:false,tex:tex.square,make:(j,p,v,c)=>{p.copy(rim);sph(v,rand(2,7));c.setRGB(...CRUMB[j%3])}});pop(rim,[WHITE,RED],5);if(i%2===0)sfx?.crack?.(.25)}}}},
   ()=>{for(const x of G8)off(x.g)})};

 // Stocking Stuffers: stockings on a garland tip over and pour out presents
 M.xmas_stockings=court=>{const x0=RIM_X-5,yy=8.6,rig=grp(),q0=cq(court);const rope=mk(G.cyl,Mt.pine,.12,18,.12);rope.rotation.x=Math.PI/2;rig.add(rope);
  const st=[];for(let i=0;i<5;i++){const s=stocking(1);s.position.z=(i-2)*3.6;s.rotation.y=-Math.PI/2;const hold=grp(s);hold.position.z=s.position.z;s.position.z=0;rig.add(hold);st.push({hold,flip:false,d:1.6+i*.14})}
  rig.position.copy(W(court,x0,26,0));rig.quaternion.copy(q0);put(rig);sfx?.bell?.(.5,988);const B=[];
  run(5,[],(k,t,dt)=>{const env=t<.6?ease(t/.6):t>3.8?1-ease(clamp01((t-3.8)/.9)):1;rig.position.copy(W(court,x0,26-(26-yy)*env,0));
   for(const s of st){if(t<s.d)s.hold.rotation.x=Math.sin(t*18+s.d*9)*.08*clamp01(t-.6);else{s.hold.rotation.x=Math.PI*ease(clamp01((t-s.d)/.35));
     if(!s.flip&&t>s.d+.25){s.flip=true;const from=s.hold.localToWorld(V(0,0,0));for(let j=0;j<3;j++){const p=present(rand(.55,.9));p.position.copy(from);put(p);B.push({o:p,v:V(rand(-3,3),rand(1,4),rand(-3,3)),s:V(rand(-5,5),rand(-5,5),rand(-5,5)),bounces:1,
       onLand:b=>{const at=b.o.position.clone();at.y=.5;off(b.o);confetti(at,40,6,3);pop(at,[RED,GREEN,WHITE],5);sfx?.boom?.(.2)}})}sfx?.whoosh?.(.4)}}}
   phys(B,dt)},()=>{off(rig);for(const b of B)off(b.o)})};

 // Holly Portal: a giant wreath opens over the rim and fires glowing berries that pop like fireworks
 M.xmas_wreath=court=>{const at=W(court,RIM_X-1.8,8.2,0),r=4,w=wreath(r),face=toCourt(court,8),hold=grp(w),dm=fade(0xff3050,0),disc=mk(G.disc,dm,r*.86);hold.add(disc);hold.position.copy(at);hold.lookAt(face);hold.scale.setScalar(.01);put(hold);
  const dir=face.clone().sub(at).normalize(),B=[];let next=1;sfx?.shimmer?.(.7);light(at,0xff3050,60,20,4);
  run(4.6,[[3.1,()=>{flash('#ff8090',.3,.3);sfx?.boom?.(.8);sparks(at,260,13,[RED,GREEN,WHITE]);ringFx(at,0xff5060,14,.9,face)}]],(k,t,dt)=>{const s=t<.5?popE(t/.5):t>3.6?1-ease(clamp01((t-3.6)/.6)):1;hold.scale.setScalar(Math.max(.01,s));w.rotation.z=t*.8;dm.opacity=.32*s*(.75+.25*Math.sin(t*9));
   if(t>next&&t<3){next+=.13;const a=Math.random()*Math.PI*2,b=mk(G.lo,Mt.glowR,.35);b.position.copy(hold.localToWorld(V(Math.cos(a)*r,Math.sin(a)*r,0)));put(b);
    B.push({o:b,v:dir.clone().multiplyScalar(rand(8,13)).add(V(rand(-4,4),rand(3,7),rand(-4,4))),g:10,life:rand(.55,.85),t:0})}
   for(const b of B){if(b.dead)continue;b.t+=dt;b.v.y-=b.g*dt;b.o.position.addScaledVector(b.v,dt);if(b.t>b.life){b.dead=true;off(b.o);pop(b.o.position,[RED,GREEN,WHITE],7);if(Math.random()<.4)sfx?.crack?.(.15)}}},
   ()=>{off(hold);dm.dispose();for(const b of B)off(b.o)})};

 // Icicle Rain: icicles stab into the court all round the hoop and shatter
 M.xmas_icicles=court=>{const at=W(court,RIM_X-5,0,0),n=22,I=[];sky({color:0x0b1f3a,alpha:.35,dur:4.4,inT:.4,outT:1});sfx?.whoosh?.(.6);
  for(let i=0;i<n;i++){const len=rand(1.8,3.2),ic=icicle(len,rand(.22,.36)),a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*9;ic.position.copy(W(court,RIM_X-5+Math.cos(a)*r,30,Math.sin(a)*r));ic.rotation.y=rand(0,6);put(ic);I.push({ic,len,d:i*.07,v:0,stuck:-1,gone:false})}
  run(4.6,[[1,()=>ringFx(at,0xcff0ff,12,1)],[2,()=>ringFx(at,0xcff0ff,16,1)],[3.4,()=>{sfx?.shimmer?.(.8);glitter(V(at.x,2,at.z),100,8,ICE)}]],(k,t,dt)=>{for(const x of I){if(x.gone||t<x.d)continue;
    if(x.stuck<0){x.v+=50*dt;x.ic.position.y-=x.v*dt;if(x.ic.position.y-x.len<=0){x.ic.position.y=x.len*.75;x.stuck=t;pop(V(x.ic.position.x,.3,x.ic.position.z),ICE,4);if(Math.random()<.35)sfx?.crack?.(.2)}}
    else if(t-x.stuck>.8){x.gone=true;off(x.ic);pop(V(x.ic.position.x,x.len*.4,x.ic.position.z),ICE,6)}}},()=>{for(const x of I)off(x.ic)})};

 // Northern Lights: the sky goes dark and red, green and blue curtains of light ripple overhead
 M.xmas_aurora=court=>{const cs=[],spots=[[RIM_X+6,19,0,0x10e070],[RIM_X-6,22,-12,0x1090ff],[RIM_X-16,20,10,0xe01050]];sky({color:0x020814,alpha:.62,dur:5.6,inT:.8,outT:1.2});sfx?.shimmer?.(1);setTimeout(()=>sfx?.twinkle?.(.8),600);
  for(const [x,y,z,col] of spots){const g=new THREE.PlaneGeometry(46,13,30,1),m=new THREE.MeshBasicMaterial({color:col,map:auroraTex(THREE),transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),pl=new THREE.Mesh(g,m);
   pl.position.copy(W(court,x,y,z));pl.lookAt(W(court,RIM_X-6,y-2,0));put(pl);cs.push({pl,g,m,base:Float32Array.from(g.attributes.position.array),ph:Math.random()*6})}
  const c=W(court,RIM_X-6,0,0);particles({count:180,life:4.5,size:.45,gravity:-.6,drag:.99,tex:tex.star,make:(i,p,v,col)=>{p.set(c.x+rand(-14,14),rand(10,22),c.z+rand(-14,14));v.set(0,-rand(.5,1.5),0);pick(col,i%2?2:3);return {delay:rand(0,2.5),life:rand(1.5,3)}}});
  run(5.6,[[4,()=>{firework(V(c.x+rand(-6,6),20,c.z+rand(-6,6)),0);firework(V(c.x+rand(-6,6),22,c.z+rand(-6,6)),.3)}]],(k,t)=>{const env=Math.min(clamp01(t/1.2),clamp01((5.6-t)/1.2));for(const a of cs){a.m.opacity=env*.5;const p=a.g.attributes.position.array;
    for(let j=0;j<p.length;j+=3){const x=a.base[j];p[j+2]=Math.sin(x*.16+t*1.3+a.ph)*3+Math.sin(x*.07-t*.7)*2;p[j+1]=a.base[j+1]+Math.sin(x*.2+t*2+a.ph)*.6}a.g.attributes.position.needsUpdate=true}},
   ()=>{for(const a of cs){off(a.pl);a.g.dispose();a.m.dispose()}})};

 // Blizzard Twister: a tornado of snow spins up round the rim and blows out over the court
 M.xmas_blizzard=court=>{const c=W(court,RIM_X-1,0,0),N=Math.round(520*q()),ph=new Float32Array(N),hy=new Float32Array(N);for(let i=0;i<N;i++){ph[i]=Math.random()*7;hy[i]=Math.random()}
  sky({color:0x8aa4c0,alpha:.28,dur:4,inT:.5,outT:1});sfx?.whoosh?.(1);sfx?.rumble?.(1.2,.5);
  particles({count:520,life:3,size:.42,gravity:0,tex:flakeTex(THREE),make:(i,p,v,col)=>{p.set(c.x,-50,c.z);col.setRGB(.95,.97,1);return {delay:(i%30)*.01,life:2.9}},
   step:(i,pos,vel,age)=>{const a=Math.min(1,age/2.9),j=i*3,k=i%N,h=(hy[k]+a*1.4)%1,r=.6+h*h*6+(a>.8?(a-.8)*40:0),an=ph[k]+a*16;pos[j]=c.x+Math.cos(an)*r;pos[j+1]=c.y+h*15;pos[j+2]=c.z+Math.sin(an)*r}});
  run(3.4,[[2.5,()=>{flash('#e8f6ff',.35,.3);shake(.8);ringFx(c,0xcff0ff,16,1);particles({count:260,life:2,size:.6,gravity:-1,drag:.96,tex:flakeTex(THREE),make:(i,p,v,col)=>{p.set(c.x,rand(1,12),c.z);const a=Math.random()*Math.PI*2;v.set(Math.cos(a)*rand(8,16),rand(-1,2),Math.sin(a)*rand(8,16));col.setRGB(.95,.97,1)}});knockNear(c,6,8)}]])};

 // Candle Ring: candles rise and light one by one, then their flames shoot up and meet in a burst
 M.xmas_candles=court=>{const cx=RIM_X-5.5,c=W(court,cx,0,0),n=10,C=[],top=V(c.x,16,c.z);for(let i=0;i<n;i++){const a=i/n*Math.PI*2,h=i%2?2.2:3,cd=candle(h,i%2?Mt.red:Mt.white);cd.position.copy(W(court,cx+Math.cos(a)*5.5,-h,Math.sin(a)*5.5));put(cd);C.push({cd,h,ball:null,from:null})}
  sky({color:0x050a16,alpha:.4,dur:4.8,inT:.5,outT:1});
  run(4.8,[[3.3,()=>{for(const x of C)if(x.ball){off(x.ball);x.ball=null}flash('#ffd0a0',.4,.3);shake(.9);sfx?.boom?.(1);light(top,0xff9050,120,40,1);sparks(top,300,13,[RED,GREEN,WHITE,[1,.6,.2]],-6,.4);glitter(top,100,10)}]],(k,t,dt)=>{for(const [i,x] of C.entries()){
    x.cd.position.y=-x.h*(1-ease(clamp01(t/.8)))-(t>3.8?ease(clamp01((t-3.8)/.8))*x.h:0);const f=x.cd.userData.flame;
    if(t>.9+i*.1&&t<2.6&&!f.visible){f.visible=true;pop(x.cd.localToWorld(V(0,x.h+.3,0)),FIRE,2);sfx?.twinkle?.(.15)}if(f.visible)f.scale.set(.2,.42*(1+.18*Math.sin(t*23+i*3)),.2);
    if(t>=2.6&&f.visible){f.visible=false;x.from=x.cd.localToWorld(V(0,x.h+.3,0));x.ball=mk(G.lo,Mt.flame,.4);x.ball.position.copy(x.from);put(x.ball);if(i===0)sfx?.whoosh?.(.8)}
    if(x.ball){const u=ease(clamp01((t-2.6)/.7));x.ball.position.lerpVectors(x.from,top,u);x.ball.position.x+=Math.sin(u*Math.PI)*Math.cos(i)*2;if(Math.random()<.5)pop(x.ball.position,FIRE,1.5)}}},
   ()=>{for(const x of C){off(x.cd);off(x.ball)}})};

 // Hot Cocoa: a giant steaming mug fires marshmallows everywhere and splashes cocoa
 M.xmas_cocoa=court=>{const at=W(court,RIM_X-4.5,0,0),s=2.4,m=mug(s),B=[];m.position.copy(at);m.lookAt(toCourt(court));m.scale.setScalar(.01);put(m);const lip=V(at.x,1.5*s,at.z);sfx?.rumble?.(.7,.4);
  particles({count:80,life:2,size:1.6,gravity:2.5,drag:.96,additive:false,make:(i,p,v,c)=>{p.set(lip.x+rand(-1.2,1.2),lip.y,lip.z+rand(-1.2,1.2));v.set(rand(-.4,.4),rand(1,2),rand(-.4,.4));c.setRGB(.85,.85,.9);return {delay:rand(.5,3.4)}}});
  let next=1;
  run(5,[[2.5,()=>{sfx?.boom?.(.6);particles({count:160,life:1.6,size:.4,gravity:-12,drag:.98,additive:false,tex:tex.square,make:(i,p,v,c)=>{p.copy(lip);sph(v,rand(3,8));v.y=Math.abs(v.y)+8;c.setRGB(.42,.22,.1)}})}]],(k,t,dt)=>{
   m.scale.setScalar(t<.7?Math.max(.01,popE(t/.7)):t>4.1?Math.max(.01,1-ease(clamp01((t-4.1)/.7))):1);
   if(t>next&&t<2.3){next+=.1;const b=mk(G.box,Mt.white,.55,.5,.55);b.position.copy(lip);put(b);B.push({o:b,v:V(rand(-5,5),rand(11,16),rand(-5,5)),s:V(rand(-8,8),rand(-8,8),rand(-8,8)),floor:.25,bounces:2,onBounce:()=>{}});sfx?.twinkle?.(.12)}
   phys(B,dt);if(t>4.2)for(const b of B)b.o.scale.setScalar(Math.max(.01,1-(t-4.2)/.6))},()=>{off(m);for(const b of B)off(b.o)})};

 // Present Storm: dozens of presents rain down, bounce and burst into confetti
 M.xmas_giftrain=court=>{const B=[],n=22;sfx?.bell?.(.5,1175);word('SPECIAL DELIVERY','#ff4a55',W(court,RIM_X-5,9,0),2.4,22);
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,r=Math.sqrt(Math.random())*10,p=present(rand(.7,1.6));p.position.copy(W(court,RIM_X-5+Math.cos(a)*r,rand(22,34),Math.sin(a)*r));p.visible=false;put(p);
   B.push({o:p,v:V(0,0,0),s:V(rand(-3,3),rand(-3,3),rand(-3,3)),g:22,bounces:1,d:i*.09,onBounce:b=>{sfx?.boom?.(.15)},onLand:b=>{const at=b.o.position.clone();at.y=.6;off(b.o);confetti(at,36,6,3);pop(at,[RED,GREEN,WHITE],5)}})}
  run(5,[[3.8,()=>{firework(W(court,RIM_X-5,20,0),0,1.2)}]],(k,t,dt)=>{const live=[];for(const b of B){if(t<b.d)continue;b.o.visible=true;live.push(b)}phys(live,dt)},()=>{for(const b of B)off(b.o)})};

 // Christmas Comet: a star comet streaks across the sky and crashes into the rim
 M.xmas_comet=court=>{const from=W(court,RIM_X-60,42,-34),to=W(court,RIM_X,3.4,0),head=grp(mk(G.star,Mt.glowW,1.3),mk(G.sph,Mt.glowW,.9));head.position.copy(from);put(head);
  sky({color:0x030814,alpha:.5,dur:3.6,inT:.3,outT:1});sfx?.whoosh?.(1);let hit=false;
  run(3.8,[],(k,t)=>{if(!hit){const u=clamp01(t/1.2),e=u*u;head.position.lerpVectors(from,to,e);head.rotation.z=t*9;head.lookAt(to);pop(head.position,[WHITE,[.7,.85,1],RED],2.5);
    if(u>=1){hit=true;off(head);flash('#ffffff',.6,.35);shake(1.4);sfx?.boom?.(1);sfx?.chime?.(1);light(to,0xffffff,140,40,1);sparks(to,320,14,null,-7,.38);glitter(to,120,11);ringFx(V(to.x,0,to.z),0xffffff,16,1);
     firework(V(to.x+rand(-6,6),20,to.z+rand(-6,6)),.2);firework(V(to.x+rand(-6,6),22,to.z+rand(-6,6)),.5)}}},()=>off(head))};

 // Giant Snowflake: a glowing snowflake forms over the rim, spins, and breaks into a snow storm
 M.xmas_flake=court=>{const at=W(court,RIM_X-2.5,9,0),f=flakeMesh(1);f.position.copy(at);f.lookAt(toCourt(court,9));f.scale.setScalar(.01);put(f);sfx?.shimmer?.(.8);light(at,0x80c8ff,60,26,3);
  run(4.2,[[2.6,()=>{flash('#dff2ff',.45,.3);shake(.8);sfx?.crack?.(.8);sfx?.shimmer?.(1);particles({count:320,life:2.6,size:.7,gravity:-1.4,drag:.97,tex:flakeTex(THREE),make:(i,p,v,c)=>{p.copy(at);sph(v,rand(3,13));c.setRGB(.9,.96,1)}});ringFx(at,0xbfe8ff,16,1,toCourt(court,9))}]],
   (k,t)=>{const s=t<1?popE(t):1;f.scale.setScalar(Math.max(.01,s));const spin=t<2.6?t*(1+t)*.5:3.38+(t-2.6)*3;for(let i=0;i<6;i++){const p=f.children[i],arm=p.children[0];p.rotation.z=i/6*Math.PI*2+spin;if(t>2.6){arm.position.y=(t-2.6)*16;arm.scale.setScalar(Math.max(.01,1-(t-2.6)/.8))}}f.children[6].visible=t<2.6},()=>off(f))};

 // Light Show: a string of lights spirals up round the key and every bulb pops at the top
 M.xmas_lights=court=>{const cx=RIM_X-5,n=40,L=[],tp=V();for(let i=0;i<n;i++){const b=mk(G.lo,glowCols[i%4],.28);b.visible=false;put(b);L.push({b,gone:false})}sfx?.twinkle?.(.8);
  run(4.6,[[3.1,()=>{firework(W(court,cx,22,0),0,1.3);sfx?.shimmer?.(.8)}]],(k,t)=>{for(const [i,x] of L.entries()){if(x.gone)continue;const s=clamp01((t-i*.035)/2.2);if(s<=0)continue;x.b.visible=true;
    const r=6.5-s*4,an=s*13+i*.02;LW(court,cx+Math.cos(an)*r,.5+s*12,Math.sin(an)*r,tp);x.b.position.copy(tp);x.b.material=glowCols[(i+Math.floor(t*6))%4];
    if(t>2.6+i*.012){x.gone=true;off(x.b);pop(tp,[glowRGB[(i+Math.floor(t*6))%4],WHITE],6)}}},()=>{for(const x of L)off(x.b)})};

 // Christmas Cracker: a giant cracker gets pulled apart over the rim with a bang
 M.xmas_cracker=court=>{const at=W(court,RIM_X-3,7,0),c=cracker(7),{L,R}=c.userData;c.position.copy(at);c.lookAt(toCourt(court,7));c.scale.setScalar(.01);put(c);const crown=mk(G.torus,Mt.glowG,.9,.9,2);crown.visible=false;put(crown);sfx?.whoosh?.(.4);
  let vL=0;
  run(4,[[1.6,()=>{flash('#ffffff',.55,.25);shake(1.2);sfx?.boom?.(1);sfx?.crack?.(1);confetti(at,320,12,4);glitter(at,120,10);light(at,0xffffff,100,30,.8);word('BANG!','#ff3a4a',V(at.x,at.y+4,at.z),1.8,14);crown.visible=true;crown.position.copy(at)}]],(k,t,dt)=>{
   c.scale.setScalar(t<.5?Math.max(.01,popE(t/.5)):1);if(t<1.6){const u=clamp01((t-.5)/1.1),j=Math.sin(t*40)*.06*u;L.position.x=-u*.5+j;R.position.x=u*.5-j;c.rotation.z=Math.sin(t*25)*.04*u}
   else{vL+=dt;const d=.5+vL*9;L.position.x=-d;R.position.x=d;L.position.y=R.position.y=-vL*vL*8;L.rotation.z=vL*3;R.rotation.z=-vL*3;crown.position.y=at.y+vL*7-vL*vL*3;crown.rotation.x=vL*4;crown.rotation.y=vL*6;if(t>3.4)c.visible=false}},()=>off(c,crown))};

 // Toy Train: a toy train loops round the rim puffing steam, then takes off into fireworks
 M.xmas_train=court=>{const cars=[0,1,2,3].map(trainCar),c=W(court,RIM_X-2,6.5,0),tp=V(),nx=V();for(const x of cars){x.scale.setScalar(.01);put(x)}sfx?.bell?.(.5,1318);setTimeout(()=>sfx?.bell?.(.5,1318),180);sfx?.whoosh?.(.5);let puff=0;
  run(5,[[4.3,()=>{for(const x of cars)off(x);const p=W(court,RIM_X-2,16,0);firework(p,0,1);firework(V(p.x+4,p.y+2,p.z),.25);confetti(p,160,10,2);sfx?.cheer?.(.5)}]],(k,t,dt)=>{if(t>4.3)return;
   const sp=t<3.4?2.2:2.2+(t-3.4)*4,lift=t>3.4?(t-3.4)*(t-3.4)*9:0,rad=5+(t>3.4?(t-3.4)*4:0);
   for(const [i,x] of cars.entries()){const a=t*sp-i*.62;LW(court,RIM_X-2+Math.cos(a)*rad,6.5+lift+Math.sin(t*6+i)*.15,Math.sin(a)*rad,tp);LW(court,RIM_X-2+Math.cos(a+.1)*rad,6.5+lift,Math.sin(a+.1)*rad,nx);
    x.position.copy(tp);x.lookAt(nx);x.scale.setScalar(Math.max(.01,1.4*popE(clamp01(t/.6))))}
   if((puff+=dt)>.09){puff=0;pop(cars[0].localToWorld(V(0,1.8,.55)),[[.9,.9,.95],[.7,.7,.75]],1.6)}},()=>{for(const x of cars)off(x)})};

 // Mistletoe: a sprig of mistletoe swings over the rim and showers red and pink sparkles
 M.xmas_mistletoe=court=>{const at=W(court,RIM_X-2.5,8.5,0),g=grp(),face=toCourt(court,8);for(let i=0;i<11;i++){const a=i/11*Math.PI*2,l=mk(G.sph,Mt.pine,.55,.16,1.1);l.position.set(Math.cos(a)*.6,-Math.abs(Math.sin(a))*.4,Math.sin(a)*.6);l.rotation.set(rand(-.5,.5),a,rand(-.4,.4));g.add(l)}
  for(let i=0;i<7;i++){const b=mk(G.lo,Mt.glowW,.16);b.position.set(rand(-.5,.5),rand(-.6,-.2),rand(-.5,.5));g.add(b)}const bow=mk(G.torus,Mt.red,.35);bow.position.y=.45;g.add(bow);const rope=mk(G.cyl,Mt.red,.04,12,.04);rope.position.y=6.4;g.add(rope);
  g.position.copy(at);g.position.y=24;g.lookAt(face.x,24,face.z);put(g);g.scale.setScalar(1.6);sfx?.twinkle?.(.8);light(at,0xff6080,50,22,3.8);
  const PINK=[[1,.35,.55],[1,.15,.25],[1,.8,.9]];particles({count:200,life:2,size:.55,gravity:-1.5,drag:.97,tex:tex.star,make:(i,p,v,c)=>{p.set(at.x+rand(-1,1),at.y-1,at.z+rand(-1,1));sph(v,rand(1,4));c.setRGB(...PINK[i%3]);return {delay:rand(.6,3)}}});
  run(4.4,[[2.2,()=>{sfx?.chime?.(.8);glitter(at,160,9,PINK);ringFx(at,0xff6080,10,.9,face);ringFx(V(at.x,0,at.z),0xff6080,12,1)}]],(k,t)=>{const env=t<.6?ease(t/.6):t>3.6?1-ease(clamp01((t-3.6)/.8)):1;g.position.y=24-(24-at.y)*env;g.rotation.z=Math.sin(t*2.6)*.25},()=>off(g))};

 // Deep Freeze: ice spreads over the floor, crystals shoot up, then everything shatters
 M.xmas_freeze=court=>{const cx=RIM_X-4.5,c=W(court,cx,0,0),im=Mt.ice.clone(),disc=mk(G.disc,im,.01);im.userData={};disc.rotation.x=-Math.PI/2;disc.position.set(c.x,.06,c.z);put(disc);const X=[];
  for(let i=0;i<26;i++){const rr=2+(i%3)*2.8+rand(0,1),a=i*2.4,cr=mk(G.hex,Mt.ice,1);const p=W(court,cx+Math.cos(a)*rr,0,Math.sin(a)*rr);cr.position.copy(p);cr.rotation.set(rand(-.3,.3),rand(0,6),rand(-.3,.3));cr.scale.setScalar(.01);put(cr);X.push({cr,d:rr*.09,h:rand(2,4.2),w:rand(.45,.85)})}
  flash('#cfefff',.4,.35);sky({color:0xbfe8ff,alpha:.18,dur:3.6,inT:.3,outT:1});sfx?.shimmer?.(1);sfx?.crack?.(.4);
  run(3.8,[[2.6,()=>{for(const x of X){off(x.cr);pop(V(x.cr.position.x,x.h*.4,x.cr.position.z),ICE,7)}flash('#e8f6ff',.5,.3);shake(1.1);sfx?.crack?.(1);shards(V(c.x,1,c.z),220,12,ICE);ringFx(c,0xcff0ff,16,1);knockNear(c,9,10)}]],
   (k,t)=>{disc.scale.setScalar(Math.max(.01,10*ease(clamp01(t/.8))));im.opacity=t<2.6?.55:Math.max(0,.55*(1-(t-2.6)/1));for(const x of X){if(t>=2.6)break;const u=clamp01((t-x.d)/.25),s=popE(u);x.cr.scale.set(x.w*s+.01,x.h*s+.01,x.w*s+.01);x.cr.position.y=x.h*s/2}},
   ()=>{off(disc);im.dispose();for(const x of X)off(x.cr)})};

 // Yule Fire: a crackling yule log blazes, the fire twists up into a whirl and bursts red and green
 M.xmas_yule=court=>{const at=W(court,RIM_X-4.5,0,0),g=grp(mk(G.cyl,Mt.brown,.5,3.4,.5),mk(G.cyl,Mt.brown,.42,3,.42));g.children[0].rotation.x=Math.PI/2;g.children[1].rotation.x=Math.PI/2;g.children[1].rotation.z=1.2;g.children[1].position.y=.5;g.position.copy(at);g.position.y=-1.5;put(g);
  const fl=light(V(at.x,2,at.z),0xff7a20,70,22,3);sfx?.rumble?.(.8,.4);
  particles({count:260,life:.9,size:.75,gravity:6,drag:.95,make:(i,p,v,c)=>{p.set(at.x+rand(-1.3,1.3),.7,at.z+rand(-1.3,1.3));v.set(rand(-.6,.6),rand(1,3),rand(-.6,.6));c.setRGB(...FIRE[i%3]);return {delay:rand(.3,2.5)}}});
  const N=Math.round(300*q()),ph=new Float32Array(N);for(let i=0;i<N;i++)ph[i]=Math.random()*7;
  run(4.8,[[2.5,()=>{sfx?.whoosh?.(1);particles({count:300,life:1,size:.5,gravity:0,make:(i,p,v,c)=>{p.copy(at);i%4===0?pick(c,1):c.setRGB(...FIRE[i%3]);return {delay:(i%30)*.01}},
    step:(i,pos,vel,age)=>{const a=Math.min(1,age),j=i*3,k=i%N,r=2.6*(1-a)+.3,an=ph[k]+a*14;pos[j]=at.x+Math.cos(an)*r;pos[j+1]=.6+a*15;pos[j+2]=at.z+Math.sin(an)*r}})}],
   [3.4,()=>{const top=V(at.x,16,at.z);flash('#ffb080',.35,.3);shake(.8);sfx?.boom?.(1);sparks(top,320,13,[RED,GREEN,WHITE,RED,GREEN],-6,.42);glitter(top,100,9)}]],
   (k,t)=>{g.position.y=t<.5?-1.5+ease(t/.5)*1.95:t>3.8?.45-ease(clamp01((t-3.8)/.8))*2:.45},()=>off(g))};

 // =================== DUNKS (all land round the rim) ===================
 const A_=court=>W(court,RIM_X-1,0,0);

 // Snow Quake: the floor cracks with rings of shockwave and walls of snow burst out
 M.xmas_d_quake=court=>{const A=A_(court),B=[];slam(A,16,9);sfx?.rumble?.(1.4,.6);ringFx(A,0xcff0ff,14,.8);setTimeout(()=>ringFx(A,0xffffff,19,.9),250);setTimeout(()=>ringFx(A,0xcff0ff,24,1),500);
  for(const d of [0,.35])particles({count:300,life:1.6,size:.6,gravity:-14,drag:.97,additive:false,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(A.x+Math.cos(a),.2,A.z+Math.sin(a));v.set(Math.cos(a)*rand(9,16),rand(6,11),Math.sin(a)*rand(9,16));c.setRGB(.95,.97,1);return {delay:d}}});
  for(let i=0;i<12;i++){const b=mk(G.sph,Mt.snow,rand(.3,.6));b.position.set(A.x,.5,A.z);put(b);const a=Math.random()*Math.PI*2;B.push({o:b,v:V(Math.cos(a)*rand(5,10),rand(6,11),Math.sin(a)*rand(5,10)),floor:.3,bounces:1,onLand:x=>snowPuff(x.o.position,12,2)})}
  run(3.2,[],(k,t,dt)=>{phys(B,dt);if(t>2.5)for(const b of B)b.o.scale.multiplyScalar(.9)},()=>{for(const b of B)off(b.o)})};

 // Ornament Meteor: a giant bauble rockets down on a fire trail and blows a crater in the snow
 M.xmas_d_meteor=court=>{const A=A_(court),r=3,ms=[Mt.ornR,Mt.ornG,Mt.ornB],m0=ms[(Math.random()*3)|0],o=ornament(r,m0);o.position.set(A.x,44,A.z);put(o);flash('#ffffff',.2,.15);sfx?.whoosh?.(1);let hit=false;
  const col=m0===Mt.ornR?[1,.15,.2]:m0===Mt.ornG?[.15,.85,.4]:[.25,.55,1];
  run(3,[],(k,t)=>{if(hit)return;const y=44-t*t*150;o.rotation.y=t*8;pop(o.position,[col,[1,.6,.2],WHITE],3);if(y<=r){hit=true;off(o);const c=V(A.x,1,A.z);slam(A,18,10);shake(1.5);sfx?.boom?.(1);sfx?.crack?.(1);
    shards(c,260,14,[col,SILVER,WHITE]);snowPuff(A,80,8);glitter(c,120,12);ringFx(A,0xffffff,18,1);ringFx(A,0xff6070,12,.7)}else o.position.y=y},()=>off(o))};

 // Timber!: a giant tree crashes down from the sky, then topples across the lane
 M.xmas_d_timber=court=>{const A=A_(court),h=13,piv=grp(),t=tree(h);piv.quaternion.copy(cq(court));piv.position.copy(W(court,RIM_X-1.5,0,8));piv.add(t);t.position.y=30;put(piv);slam(A,12,6);sfx?.whoosh?.(.8);let land=false,fell=false;
  run(3.8,[[.9,()=>word('TIMBER!','#ffffff',W(court,RIM_X-4,10,2),1.6,16)]],(k,tt)=>{if(!land){const y=30-tt*tt*120;t.position.y=Math.max(0,y);if(y<=0){land=true;shake(.9);sfx?.boom?.(.7);snowPuff(piv.position,60,6)}}
   if(tt>.9&&!fell){const u=clamp01((tt-.9)/.9);t.rotation.x=-Math.PI/2*u*u;if(u>=1){fell=true;shake(1.4);sfx?.boom?.(1);sfx?.crack?.(.6);for(let i=1;i<=6;i++)snowPuff(W(court,RIM_X-1.5,0,8-i*2),26,5);glitter(W(court,RIM_X-1.5,1,8-h*.9),100,8);knockNear(W(court,RIM_X-1.5,0,2),8,16)}}
   if(tt>2.8)t.position.y=-ease(clamp01((tt-2.8)/.8))*3},()=>off(piv))};

 // Snowman Smash: a giant snowman bursts out of the floor and explodes into huge snowballs
 M.xmas_d_snowman=court=>{const A=A_(court),p=W(court,RIM_X-4,0,0),s=snowman(3),B=[];s.position.copy(p);s.position.y=-10;s.lookAt(toCourt(court));put(s);slam(A,14,7);snowPuff(p,120,9);sfx?.rumble?.(1,.5);let gone=false;
  run(3.8,[],(k,t,dt)=>{if(!gone){s.position.y=-10+10*popE(clamp01(t/.4));const w=t>.4?Math.sin(t*22)*.05*(t-.4):0;s.scale.set(3*(1+w)/3,3*(1-w)/3,3*(1+w)/3);
    if(t>1.3){gone=true;const c=s.position.clone();c.y+=4;off(s);flash('#ffffff',.5,.3);shake(1.4);sfx?.boom?.(1);snowPuff(c,200,12);ringFx(p,0xffffff,16,1);knockNear(p,10,18);
     for(let i=0;i<9;i++){const b=mk(G.sph,Mt.snow,rand(.6,1.2));b.position.copy(c);put(b);const v=V();sph(v,rand(8,13));v.y=Math.abs(v.y)+6;B.push({o:b,v,bounces:1,floor:.6,onLand:x=>{snowPuff(x.o.position,24,4);sfx?.boom?.(.15)}})}
     const n=mk(G.cone,Mt.carrot,.25,1.5,.25);n.position.copy(c);put(n);B.push({o:n,v:V(rand(-3,3),16,rand(-3,3)),s:V(9,4,7),floor:.3})}}
   phys(B,dt);if(t>3.2)for(const b of B)b.o.scale.multiplyScalar(.88)},()=>{off(s);for(const b of B)off(b.o)})};

 // Ice Spikes: three waves of ice crystals erupt outward from the dunk
 M.xmas_d_spikes=court=>{const A=A_(court),X=[];slam(A,16,10);flash('#cfefff',.35,.3);
  [[3,10,0],[6,16,.32],[9,22,.64]].forEach(([r,n,d])=>{for(let i=0;i<n;i++){const a=i/n*Math.PI*2+d,p=V(A.x+Math.cos(a)*r,0,A.z+Math.sin(a)*r),cr=mk(G.hex,Mt.ice,.01);cr.position.copy(p);cr.rotation.set(Math.sin(a)*.35,rand(0,6),-Math.cos(a)*.35);cr.scale.setScalar(.01);put(cr);X.push({cr,d,h:rand(2.4,4.2),w:rand(.5,.85)})}
   setTimeout(()=>{sfx?.crack?.(.7);ringFx(A,0xcff0ff,r*1.4,.6);snowPuff(V(A.x+r,0,A.z),20,4)},d*1000)});
  run(2.6,[],(k,t)=>{for(const x of X){const u=t-x.d;if(u<0)continue;const s=u<.15?popE(u/.15):u<.75?1:Math.max(0,1-(u-.75)/.3);x.cr.scale.set(x.w*s+.01,x.h*s+.01,x.w*s+.01);x.cr.position.y=x.h*s/2-.2;if(u>.75&&!x.p){x.p=1;if(Math.random()<.35)pop(x.cr.position,ICE,4)}}},()=>{for(const x of X)off(x.cr)})};

 // Present Slam: a giant present smashes down on the rim area and bursts into smaller gifts
 M.xmas_d_present=court=>{const A=A_(court),p=W(court,RIM_X-4.5,0,0),s=5,g=present(s),B=[];g.position.set(p.x,40,p.z);g.quaternion.copy(cq(court));put(g);slam(A,10,6);sfx?.whoosh?.(.9);let land=-1,gone=false;
  run(3.8,[],(k,t,dt)=>{if(land<0){const y=40-t*t*160;g.position.y=Math.max(0,y);if(y<=0){land=t;shake(1.5);sfx?.boom?.(1);snowPuff(p,200,10);ringFx(p,0xffffff,18,1);knockNear(p,10,18);light(V(p.x,3,p.z),0xff5060,100,26,.8)}}
   else if(!gone){const u=t-land;g.scale.set(1+.25*Math.exp(-u*6)*Math.cos(u*24),1-.3*Math.exp(-u*6)*Math.cos(u*24),1+.25*Math.exp(-u*6)*Math.cos(u*24));
    if(u>.7){gone=true;off(g);const c=V(p.x,s/2,p.z);flash('#ffffff',.5,.3);sfx?.boom?.(1);sfx?.chime?.(.8);confetti(c,320,13,6);glitter(c,120,10);
     for(let i=0;i<8;i++){const b=present(rand(.8,1.3));b.position.copy(c);put(b);const v=V();sph(v,rand(6,11));v.y=Math.abs(v.y)+8;B.push({o:b,v,s:V(rand(-6,6),rand(-6,6),rand(-6,6)),bounces:1,onLand:x=>{const at=x.o.position.clone();at.y=.6;off(x.o);pop(at,[RED,GREEN,WHITE],6)}})}}}
   phys(B,dt)},()=>{off(g);for(const b of B)off(b.o)})};

 // Bell Toll: a colossal bell drops over the dunk and rings so hard the air ripples
 M.xmas_d_bell=court=>{const A=A_(court),p=W(court,RIM_X-1.5,0,0),s=4.5,b=bell(s),face=toCourt(court,4);b.position.set(p.x,32,p.z);put(b);sfx?.whoosh?.(.8);let land=-1;const top=1.26*s;
  run(3.4,[],(k,t)=>{if(land<0){const y=32-t*t*140;b.position.y=Math.max(top,y);if(y<=top){land=t;shake(1.5);sfx?.bell?.(1,196);sfx?.bell?.(.7,294);sfx?.boom?.(.8);slam(A,18,10);
     for(let i=0;i<3;i++)setTimeout(()=>{ringFx(V(p.x,top*.45,p.z),0xffffff,16+i*4,.9,face);ringFx(p,0xcff0ff,16+i*5,.9)},i*230);snowPuff(p,140,8)}}
   else{const u=t-land,w=Math.exp(-u*2.2)*Math.sin(u*40)*.06;b.scale.set(s/s*(1+w),1,1-w);if(t>2.4)b.position.y=top+ease(clamp01((t-2.4)/.8))*30}},()=>off(b))};

 // Starfall: glowing stars rain down in a ring round the dunk
 M.xmas_d_starfall=court=>{const A=A_(court),S=[];slam(A,14,8);sky({color:0x040a18,alpha:.35,dur:2.8,inT:.2,outT:.8});
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2+rand(-.2,.2),r=rand(2.5,9),st=mk(G.star,i%3?Mt.glowW:Mt.glowR,rand(.8,1.3));st.position.set(A.x+Math.cos(a)*r,30+rand(0,8),A.z+Math.sin(a)*r);st.visible=false;put(st);S.push({st,d:i*.07,v:0,done:false})}
  run(2.8,[[1.9,()=>{glitter(V(A.x,2,A.z),200,11);ringFx(A,0xffffff,14,.8);sfx?.shimmer?.(.8)}]],(k,t,dt)=>{for(const x of S){if(x.done||t<x.d)continue;x.st.visible=true;x.v+=70*dt;x.st.position.y-=x.v*dt;x.st.rotation.y+=dt*8;
    if(x.st.position.y<=.5){x.done=true;off(x.st);pop(V(x.st.position.x,.5,x.st.position.z),[WHITE,[.8,.9,1],RED],7);if(Math.random()<.5)sfx?.chime?.(.2)}}},()=>{for(const x of S)off(x.st)})};

 // Avalanche: a wave of snow rolls out from the rim across the court, flattening everyone
 M.xmas_d_avalanche=court=>{const A=A_(court),B=[],dir=W(court,RIM_X-2,0,0).sub(A).normalize(),side=V(-dir.z,0,dir.x);slam(A,10,5);sfx?.rumble?.(1.6,.7);
  for(const d of [0,.15,.3])particles({count:260,life:1.7,size:.7,gravity:-6,drag:.985,additive:false,make:(i,p,v,c)=>{const s=rand(-7,7);p.copy(A).addScaledVector(side,s);p.y=.3;v.copy(dir).multiplyScalar(rand(13,19)).addScaledVector(side,s*.3);v.y=rand(3,7);c.setRGB(.95,.97,1);return {delay:d}}});
  for(let i=0;i<10;i++){const b=mk(G.sph,Mt.snow,.4);b.position.copy(A).addScaledVector(side,rand(-6,6));b.position.y=.4;put(b);B.push({b,v:rand(10,15),d:i*.05})}
  for(const [d,x] of [[.25,4],[.55,9],[.85,14]])setTimeout(()=>knockNear(V(A.x,0,A.z).addScaledVector(dir,x),6,14),d*1000);
  run(3,[],(k,t,dt)=>{for(const x of B){if(t<x.d)continue;x.b.position.addScaledVector(dir,x.v*dt);const s=.4+(t-x.d)*.9;x.b.scale.setScalar(t>2.4?Math.max(.01,s*(1-(t-2.4)/.6)):s);x.b.position.y=x.b.scale.x;x.b.rotateOnWorldAxis(side,-x.v*dt/x.b.scale.x)}},()=>{for(const x of B)off(x.b)})};

 // Holly Shock: a wreath of holly blasts out along the floor
 M.xmas_d_holly=court=>{const A=A_(court),w=wreath(1);w.rotation.x=-Math.PI/2;w.position.set(A.x,.2,A.z);put(w);slam(A,16,10);sfx?.chime?.(.7);
  particles({count:220,life:1.6,size:.45,gravity:-5,drag:.96,additive:false,tex:tex.square,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(A.x,.4,A.z);v.set(Math.cos(a)*rand(8,15),rand(3,7),Math.sin(a)*rand(8,15));i%3?c.setRGB(.12,.6,.3):c.setRGB(1,.15,.2)}});
  sparks(V(A.x,.5,A.z),120,12,[RED,WHITE],-6);ringFx(A,0xff4050,16,.8);setTimeout(()=>ringFx(A,0xffffff,12,.7),180);
  run(2.2,[],(k,t)=>{const s=1+ease(clamp01(t/.7))*13;w.scale.set(s,s,s*.4);w.position.y=.2-Math.max(0,t-1.2)*1.5;w.rotation.z=t*2},()=>off(w))};

 // Gingerbread Giant: a giant gingerbread man lands like a superhero, then crumbles
 M.xmas_d_ginger=court=>{const A=A_(court),p=W(court,RIM_X-4.5,0,0),g=ginger(2.6),B=[];g.position.set(p.x,32,p.z);g.lookAt(toCourt(court,32));put(g);slam(A,10,6);sfx?.whoosh?.(.8);let land=-1,gone=false;
  run(4,[],(k,t,dt)=>{if(land<0){const y=32-t*t*130;g.position.y=Math.max(0,y);if(y<=0){land=t;shake(1.5);sfx?.boom?.(1);knockNear(p,10,18);ringFx(p,0xffffff,16,1);snowPuff(p,140,9);particles({count:120,life:1.4,size:.35,gravity:-10,drag:.97,additive:false,tex:tex.square,make:(i,q2,v,c)=>{q2.set(p.x,.3,p.z);sph(v,rand(4,10));v.y=Math.abs(v.y)+3;c.setRGB(...CRUMB[i%3])}})}}
   else if(!gone){const u=t-land;const sq=Math.exp(-u*5)*Math.cos(u*18)*.18;g.scale.set(1+sq,1-sq,.55);if(u>1.5){gone=true;const c=V(p.x,4,p.z);off(g);sfx?.crack?.(1);
     particles({count:300,life:1.8,size:.42,gravity:-11,drag:.97,additive:false,tex:tex.square,make:(i,q2,v,col)=>{q2.copy(c);q2.y=rand(.5,8);sph(v,rand(3,9));col.setRGB(...CRUMB[i%3])}});
     for(let i=0;i<8;i++){const b=mk(G.sph,Mt.ginger,rand(.4,.8));b.position.set(c.x,rand(1,7),c.z);put(b);const v=V();sph(v,rand(4,8));v.y=Math.abs(v.y)+3;B.push({o:b,v,bounces:1,floor:.4})}}}
   phys(B,dt);if(t>3.3)for(const b of B)b.o.scale.multiplyScalar(.88)},()=>{off(g);for(const b of B)off(b.o)})};

 // Frost Nova: an icy dome blasts out of the dunk and freezes the air
 M.xmas_d_frostnova=court=>{const A=A_(court),dm=fade(0xbfe8ff,.5),d=mk(G.sph,dm,.01);d.position.copy(A);put(d);slam(A,16,11);flash('#cfefff',.7,.45);sfx?.crack?.(1);sfx?.shimmer?.(1);
  particles({count:220,life:1.4,size:.42,gravity:-4,drag:.97,additive:false,tex:tex.square,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(A.x,rand(.3,3),A.z);v.set(Math.cos(a)*rand(10,18),rand(-1,4),Math.sin(a)*rand(10,18));c.setRGB(...ICE[i%3])}});
  particles({count:140,life:2.2,size:.62,gravity:-1,drag:.96,tex:flakeTex(THREE),make:(i,p,v,c)=>{p.set(A.x,1.5,A.z);sph(v,rand(4,12));c.setRGB(.9,.96,1)}});
  ringFx(A,0xcff0ff,18,1);setTimeout(()=>ringFx(A,0xffffff,13,.8),200);
  run(2.4,[],(k,t)=>{const u=clamp01(t/.55);d.scale.setScalar(.01+ease(u)*12);dm.opacity=.5*(1-u)},()=>{off(d);dm.dispose()})};

 // Peppermint Quake: peppermint candies erupt from the floor, spin and shatter
 M.xmas_d_peppermint=court=>{const A=A_(court),B=[];slam(A,14,8);snowPuff(A,60,7);sfx?.rumble?.(.8,.4);
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2,r=rand(2,7),pp=peppermint(rand(.9,1.4));pp.position.set(A.x+Math.cos(a)*r,-.5,A.z+Math.sin(a)*r);pp.rotation.x=Math.PI/2;put(pp);
   B.push({o:pp,v:V(Math.cos(a)*rand(1,3),rand(12,18),Math.sin(a)*rand(1,3)),s:V(rand(-4,4),rand(6,12),rand(-4,4)),floor:.3,onLand:x=>{off(x.o);pop(x.o.position,RW,7);sfx?.crack?.(.2)}})}
  run(3.4,[],(k,t,dt)=>phys(B,dt),()=>{for(const b of B)off(b.o)})};

 // Grand Finale: a ring of spark fountains and a sky full of Christmas fireworks
 M.xmas_d_finale=court=>{const A=A_(court);slam(A,14,8);sfx?.cheer?.(.6);
  for(let f=0;f<8;f++){const a=f/8*Math.PI*2,p=V(A.x+Math.cos(a)*6,.2,A.z+Math.sin(a)*6),col=[RED,GREEN,WHITE,SILVER][f%4];particles({count:80,life:1.1,size:.36,gravity:-14,drag:.99,make:(i,q2,v,c)=>{q2.copy(p);v.set(rand(-1.2,1.2),rand(13,18),rand(-1.2,1.2));c.setRGB(...col);return {delay:rand(0,1.4)}}})}
  for(let i=0;i<6;i++)firework(V(A.x+rand(-10,10),rand(17,24),A.z+rand(-10,10)),.4+i*.28,i===5?1.4:1);ringFx(A,0xffffff,14,.8)};

 // Star Strike: a beam of light hits the rim and a star crashes down it
 M.xmas_d_starstrike=court=>{const A=A_(court),bm=fade(0xffffff,0),beam=mk(G.tube,bm,.9,70,.9);beam.position.set(A.x,35,A.z);put(beam);const st=mk(G.star,Mt.glowW,2.2);st.position.set(A.x,60,A.z);st.lookAt(toCourt(court,60));put(st);
  sky({color:0x040a18,alpha:.4,dur:2.6,inT:.15,outT:.9});sfx?.shimmer?.(.8);let hit=false;
  run(2.6,[],(k,t)=>{bm.opacity=t<.2?t/.2*.5:Math.max(0,.5*(1-(t-.6)/.8));beam.scale.set(.9*(t<.5?1:Math.max(.05,1-(t-.5))),70,.9*(t<.5?1:Math.max(.05,1-(t-.5))));
   if(!hit){const y=60-t*t*240;st.position.y=Math.max(1.5,y);st.rotation.z=t*10;if(y<=1.5){hit=true;slam(A,18,10);shake(1.5);sfx?.boom?.(1);sfx?.chime?.(1);particles({count:200,life:1.4,size:.8,gravity:-3,drag:.95,tex:tex.star,make:(i,p,v,c)=>{p.set(A.x,1.5,A.z);sph(v,rand(5,13));pick(c,i%2?2:0)}});sparks(V(A.x,1,A.z),220,13,[WHITE,RED,[.8,.9,1]]);ringFx(A,0xffffff,17,1)}}
   else st.position.y=1.5-ease(clamp01((t-1.4)/.8))*4},()=>{off(beam,st);bm.dispose()})};

 // Icicle Crown: icicles grow from the rim, shudder, then rain down and shatter
 M.xmas_d_icicles=court=>{const A=A_(court),rc=W(court,RIM_X,3.05,0),I=[];slam(A,12,7);flash('#cfefff',.3,.25);sfx?.crack?.(.5);
  for(let i=0;i<14;i++){const a=i/14*Math.PI*2,ic=icicle(3.2,.3);ic.position.set(rc.x+Math.cos(a)*1.1,rc.y,rc.z+Math.sin(a)*1.1);ic.scale.set(1,.01,1);put(ic);I.push({ic,v:V(Math.cos(a)*rand(4,8),2,Math.sin(a)*rand(4,8)),gone:false})}
  run(2.6,[[.9,()=>{sfx?.crack?.(.8);sfx?.shimmer?.(.6)}]],(k,t,dt)=>{for(const x of I){if(x.gone)continue;if(t<.9){x.ic.scale.y=Math.max(.01,ease(clamp01(t/.3)));if(t>.35)x.ic.rotation.z=Math.sin(t*50)*.04}
    else{x.v.y-=20*dt;x.ic.position.addScaledVector(x.v,dt);x.ic.rotation.x+=dt*3;if(x.ic.position.y<1.4){x.gone=true;off(x.ic);pop(V(x.ic.position.x,.4,x.ic.position.z),ICE,6)}}}},()=>{for(const x of I)off(x.ic)})};

 // Whiteout: the dunk kicks up a blinding blizzard that swirls out and knocks everyone over
 M.xmas_d_whiteout=court=>{const A=A_(court),N=Math.round(520*q()),ph=new Float32Array(N);for(let i=0;i<N;i++)ph[i]=Math.random()*7;
  flash('#ffffff',.8,.6);sky({color:0xeef6ff,alpha:.45,dur:2.4,inT:.1,outT:1.2});slam(A,16,11);sfx?.whoosh?.(1);sfx?.rumble?.(1.4,.6);ringFx(A,0xffffff,20,1);
  particles({count:520,life:2.2,size:.5,gravity:0,tex:flakeTex(THREE),make:(i,p,v,c)=>{p.set(A.x,-50,A.z);c.setRGB(.95,.97,1);return {delay:(i%20)*.008}},
   step:(i,pos,vel,age)=>{const a=Math.min(1,age/2.2),j=i*3,k=i%N,r=1+a*12+(k%7)*.3,an=ph[k]+a*10;pos[j]=A.x+Math.cos(an)*r;pos[j+1]=.3+Math.sin(a*Math.PI)*(3+(k%5))+(k%3)*.4;pos[j+2]=A.z+Math.sin(an)*r}})};

 // Short Circuit: a string of lights wraps the hoop, flickers, and blows in a shower of sparks
 M.xmas_d_circuit=court=>{const A=A_(court),rc=W(court,RIM_X,3.05,0),n=30,L=[];slam(A,8,5);
  for(let i=0;i<n;i++){const b=mk(G.lo,glowCols[i%4],.32);put(b);L.push(b)}const bolts=[],boltM=fade(0xbfe8ff,0);for(let i=0;i<4;i++){const b=mk(G.box,boltM,.12,.12,1);put(b);bolts.push(b)}
  run(2.6,[[1.4,()=>{for(const [i,b] of L.entries()){off(b);if(i%2===0)pop(b.position,[glowRGB[i%4],WHITE],6)}flash('#dff0ff',.55,.3);shake(1.3);sfx?.crack?.(1);sfx?.boom?.(.8);sparks(rc,300,13,[WHITE,[.6,.8,1],[1,.9,.6]],-12,.3);light(rc,0x9fd0ff,120,26,.8);knockNear(A,8,14);
    for(const b of bolts){const end=V(A.x+rand(-6,6),0,A.z+rand(-6,6)),mid=rc.clone().add(end).multiplyScalar(.5);b.position.copy(mid);b.lookAt(end);b.scale.set(.12,.12,rc.distanceTo(end))}}]],(k,t)=>{
   if(t<1.4){for(const [i,b] of L.entries()){const u=clamp01(t/.6),a=i/n*Math.PI*2+(1-u)*8,r=.95+(1-u)*7;b.position.set(rc.x+Math.cos(a)*r,rc.y+(1-u)*10+Math.sin(i*1.3)*.08,rc.z+Math.sin(a)*r);
     b.visible=t<.6||Math.random()>.25;if(t>.6&&Math.random()<.02){pop(b.position,[[.7,.85,1],WHITE],3);sfx?.crack?.(.1)}}}
   boltM.opacity=t>1.4&&t<1.8?(Math.random()>.3?.9:.2):0},()=>{for(const b of L)off(b);for(const b of bolts)off(b);boltM.dispose()})};

 // Aurora Pillar: a column of northern light erupts from the dunk into the sky
 M.xmas_d_aurora=court=>{const A=A_(court),pm=fade(0x30ff9a,0),pil=mk(G.tube,pm,2.2,44,2.2),N=Math.round(360*q()),ph=new Float32Array(N);pil.position.set(A.x,22,A.z);put(pil);for(let i=0;i<N;i++)ph[i]=Math.random()*7;
  slam(A,14,9);sky({color:0x020814,alpha:.45,dur:3,inT:.2,outT:1});sfx?.shimmer?.(1);light(V(A.x,4,A.z),0x30ff9a,100,30,2);
  const cols=[[.2,1,.6],[.25,.8,1],[1,.25,.5]];particles({count:360,life:1.6,size:.45,gravity:0,make:(i,p,v,c)=>{p.set(A.x,-50,A.z);c.setRGB(...cols[i%3]);return {delay:(i%40)*.02}},step:(i,pos,vel,age)=>{const a=Math.min(1.3,age/1.6),j=i*3,k=i%N,an=ph[k]+a*10,r=2.6+Math.sin(a*6+k)*.4;pos[j]=A.x+Math.cos(an)*r;pos[j+1]=a*26;pos[j+2]=A.z+Math.sin(an)*r}});
  for(let i=0;i<3;i++)setTimeout(()=>ringFx(V(A.x,2+i*5,A.z),0x60ffc0,8,.8),i*200);
  run(3,[],(k,t)=>{pm.opacity=t<.25?t/.25*.4:Math.max(0,.4*(1-(t-1.6)/1.2));pm.color.setHSL((.42+t*.25)%1,.9,.55);const w=t<.25?t/.25:1;pil.scale.set(2.2*w,44,2.2*w)},()=>{off(pil);pm.dispose()})};

 // Snowball Barrage: the crowd pelts the dunker with giant snowballs from every side
 M.xmas_d_snowballs=court=>{const A=A_(court),S=[];slam(A,8,5);sfx?.cheer?.(.4);
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2+rand(-.2,.2),st=V(A.x+Math.cos(a)*22,6,A.z+Math.sin(a)*22),en=V(A.x+rand(-3,3),.5,A.z+rand(-3,3)),T=rand(.55,.9),g=20,v=en.clone().sub(st).multiplyScalar(1/T);v.y+=.5*g*T;
   const b=mk(G.sph,Mt.snow,.55);b.position.copy(st);b.visible=false;put(b);S.push({b,v,g,d:i*.06,done:false})}
  run(2.8,[[1,()=>{knockNear(A,6,14);shake(.9);snowPuff(A,80,7)}]],(k,t,dt)=>{for(const [i,x] of S.entries()){if(x.done||t<x.d)continue;x.b.visible=true;x.v.y-=x.g*dt;x.b.position.addScaledVector(x.v,dt);
    if(x.b.position.y<=.4&&x.v.y<0){x.done=true;off(x.b);pop(x.b.position,[WHITE,[.85,.92,1]],6);if(i%3===0){snowPuff(x.b.position,24,4);sfx?.boom?.(.2)}}}},()=>{for(const x of S)off(x.b)})};

 // Cracker Bang: a giant cracker crashes onto the rim and snaps with a massive bang
 M.xmas_d_cracker=court=>{const A=A_(court),at=W(court,RIM_X,3.9,0),c=cracker(12),{L,R}=c.userData;c.position.set(at.x,30,at.z);c.lookAt(toCourt(court,30));put(c);slam(A,8,5);sfx?.whoosh?.(.8);let v=0;const crown=mk(G.torus,Mt.glowR,1.4,1.4,2.5);crown.visible=false;put(crown);
  run(3.2,[[1,()=>{flash('#ffffff',.6,.3);shake(1.5);sfx?.boom?.(1);sfx?.crack?.(1);confetti(at,400,14,5);glitter(at,160,12);knockNear(A,9,18);word('BANG!','#ff3a4a',V(at.x,at.y+5,at.z),1.6,16);crown.visible=true;crown.position.copy(at);light(at,0xffffff,120,30,.8)}]],(k,t,dt)=>{
   if(t<.35)c.position.y=30-(30-at.y)*ease(t/.35);else if(t<1){const u=clamp01((t-.4)/.6),j=Math.sin(t*44)*.08*u;L.position.x=-u*.8+j;R.position.x=u*.8-j;c.position.y=at.y}
   else{v+=dt;L.position.x=-.8-v*12;R.position.x=.8+v*12;L.position.y=R.position.y=-v*v*9;L.rotation.z=v*4;R.rotation.z=-v*4;crown.position.y=at.y+v*9-v*v*4;crown.rotation.x=v*5;crown.rotation.y=v*7;if(t>2.6)c.visible=crown.visible=false}},()=>off(c,crown))};

 // Chimney Drop: a brick chimney bursts out of the floor and rockets presents into the sky
 M.xmas_d_chimney=court=>{const A=A_(court),p=W(court,RIM_X-4.5,0,0),ch=chimney(1.3),B=[];ch.position.copy(p);ch.position.y=-7;ch.quaternion.copy(cq(court));put(ch);slam(A,14,8);snowPuff(p,120,9);sfx?.rumble?.(1,.5);const topY=5.9;let next=.5;
  particles({count:120,life:1.8,size:1.3,gravity:2,drag:.96,additive:false,make:(i,q2,v,c)=>{q2.set(p.x+rand(-.6,.6),topY,p.z+rand(-.6,.6));v.set(rand(-1.5,1.5),rand(3,6),rand(-1.5,1.5));const g=rand(.18,.32);c.setRGB(g,g,g);return {delay:rand(.3,1.4)}}});
  run(3.6,[],(k,t,dt)=>{ch.position.y=t<.3?-7+7*popE(t/.3):t>2.8?-ease(clamp01((t-2.8)/.7))*7:0;
   if(t>next&&t<1.6){next+=.12;sfx?.whoosh?.(.25);const b=present(rand(.7,1.1));b.position.set(p.x,topY,p.z);put(b);B.push({o:b,v:V(rand(-5,5),rand(15,20),rand(-5,5)),s:V(rand(-5,5),rand(-5,5),rand(-5,5)),bounces:1,onLand:x=>{const at=x.o.position.clone();at.y=.6;off(x.o);confetti(at,36,6,3);pop(at,[RED,GREEN,WHITE],5)}})}
   phys(B,dt)},()=>{off(ch);for(const b of B)off(b.o)})};

 return {makers:M}}
