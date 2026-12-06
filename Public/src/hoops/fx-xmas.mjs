// Christmas effects: Gift Blast, Snow Globe, Sleigh Ride (make effects) and Candy Cane Crash (dunk).
// Laptop friendly: only basic / standard materials (already compiled at start-up), pooled particles,
// textures drawn once and shared, geometry shared inside each effect and freed when it ends.
let STRIPE=null,GIFT=null,FLAKE=null;
export function stripeTex(THREE){if(STRIPE)return STRIPE;const c=document.createElement('canvas');c.width=64;c.height=256;const g=c.getContext('2d');g.fillStyle='#fbfbfb';g.fillRect(0,0,64,256);
 g.fillStyle='#e0202e';for(let y=-64;y<320;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(64,y+40);g.lineTo(64,y+66);g.lineTo(0,y+26);g.fill()}
 g.fillStyle='#1fa060';for(let y=-64;y<320;y+=64){g.beginPath();g.moveTo(0,y+30);g.lineTo(64,y+70);g.lineTo(64,y+76);g.lineTo(0,y+36);g.fill()}
 STRIPE=new THREE.CanvasTexture(c);STRIPE.colorSpace=THREE.SRGBColorSpace;STRIPE.wrapS=STRIPE.wrapT=THREE.RepeatWrapping;STRIPE.repeat.set(1,6);return STRIPE}
export function giftTex(THREE){if(GIFT)return GIFT;const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#c81e2c';g.fillRect(0,0,256,256);
 g.fillStyle='rgba(255,255,255,.14)';for(let i=0;i<40;i++){const x=Math.random()*256,y=Math.random()*256;g.beginPath();g.arc(x,y,4+Math.random()*6,0,7);g.fill()}
 g.fillStyle='#f4f4f4';g.fillRect(108,0,40,256);g.fillRect(0,108,256,40);g.fillStyle='#1fa060';g.fillRect(118,0,20,256);g.fillRect(0,118,256,20);
 GIFT=new THREE.CanvasTexture(c);GIFT.colorSpace=THREE.SRGBColorSpace;return GIFT}
export function flakeTex(THREE){if(FLAKE)return FLAKE;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.translate(32,32);g.strokeStyle='#fff';g.lineCap='round';g.lineWidth=4;g.shadowColor='#bfe8ff';g.shadowBlur=6;
 for(let i=0;i<6;i++){g.rotate(Math.PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-26);g.moveTo(0,-14);g.lineTo(-8,-21);g.moveTo(0,-14);g.lineTo(8,-21);g.stroke()}
 FLAKE=new THREE.CanvasTexture(c);FLAKE.colorSpace=THREE.SRGBColorSpace;return FLAKE}

export function xmasMakers(K){
 const {THREE,V,rand,sph,ease,particles,sky,flash,shake,sfx,light,add,remove,nearPlayers,body,scene,camera,quality,textSprite,RIM_X,realKnock,tex}=K;
 const RED=[1,.16,.2],GREEN=[.15,.9,.45],WHITE=[1,1,1],SILVER=[.78,.86,1];
 const pick=(c,i)=>{const p=[RED,GREEN,WHITE,SILVER][i%4];c.setRGB(p[0],p[1],p[2])};
 const W=(court,x,y,z)=>court.group.localToWorld(V(x,y,z));
 const q=()=>Math.max(.4,quality());
 // a firework in the sky: a rising spark, then a burst in Christmas colours
 function firework(at,delay=0,big=1){setTimeout(()=>{particles({count:14,life:.5,size:.35,gravity:0,make:(i,p,v,c)=>{p.set(at.x,at.y-9,at.z);v.set(0,18,0);c.setRGB(1,.85,.8);return {delay:i*.025}}});
  setTimeout(()=>{const col=(Math.random()*3)|0;particles({count:180*big,life:1.6,size:.38,gravity:-3,drag:.965,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(6,10)*big);pick(c,i%3===0?2:col)}});
   particles({count:40,life:1.2,size:.9,gravity:-1,drag:.95,tex:flakeTex(THREE),make:(i,p,v,c)=>{p.copy(at);sph(v,rand(2,5));c.setRGB(.9,.95,1)}});sfx?.boom?.(.35)},500)},delay*1000)}
 function snowPuff(at,n=40,up=6){particles({count:n,life:1.4,size:.55,gravity:-5,drag:.95,additive:false,make:(i,p,v,c)=>{p.set(at.x+rand(-.5,.5),at.y+.2,at.z+rand(-.5,.5));sph(v,rand(1,up));v.y=Math.abs(v.y)+1;c.setRGB(.95,.97,1)}})}
 function frostRing(at,max=12,dur=1){const m=new THREE.Mesh(new THREE.RingGeometry(.8,1.1,64),new THREE.MeshBasicMaterial({color:0xcff0ff,transparent:true,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(at.x,.07,at.z);scene.add(m);add(dur,k=>{m.scale.setScalar(.6+ease(k)*max);m.material.opacity=1-k},()=>remove(m))}
 function knockNear(at,r,power){for(const p of nearPlayers(at,r)){const d=p.pos.distanceTo(at);setTimeout(()=>{if(!realKnock?.(p.group,at,d<r*.5?power:power*.5))body(p.group,'fall',2.2)},d*30)}}

 const M={};
 // ---------------- Gift Blast ----------------
 M.xmas_gifts=court=>{const at=W(court,RIM_X-3.6,0,0);const s=3.2,mat=new THREE.MeshStandardMaterial({map:giftTex(THREE),roughness:.55});
  const box=new THREE.Mesh(new THREE.BoxGeometry(s,s,s),mat),lid=new THREE.Group(),lidBox=new THREE.Mesh(new THREE.BoxGeometry(s*1.08,.45,s*1.08),mat);lid.add(lidBox);
  const bowM=new THREE.MeshStandardMaterial({color:0x1fa060,roughness:.4,metalness:.2});for(const r of [-1,1]){const b=new THREE.Mesh(new THREE.TorusGeometry(.42,.12,10,24),bowM);b.position.set(r*.38,.55,0);b.rotation.set(0,0,r*.5);lid.add(b)}
  const g=new THREE.Group();g.position.copy(at);g.add(box,lid);box.position.y=s/2;lid.position.y=s+.22;scene.add(g);g.position.y=-s-.6;
  sfx?.rumble?.(1.2,.6);snowPuff(at,50,5);let popped=false;
  add(5,(k,t)=>{if(t<.7)g.position.y=at.y-(s+.6)*(1-ease(t/.7))+Math.sin(t/.7*Math.PI)*.6;else if(!popped)g.position.y=at.y;
   if(t>.7&&t<1.7){const w=(t-.7)/1;g.rotation.z=Math.sin(t*38)*.06*w;g.rotation.x=Math.cos(t*31)*.05*w;g.scale.set(1+.06*w*Math.sin(t*20),1-.05*w*Math.sin(t*20),1+.06*w*Math.sin(t*20))}
   if(t>=1.7&&!popped){popped=true;g.rotation.set(0,0,0);g.scale.set(1,1,1);flash('#ffffff',.45,.3);shake(1.1);sfx?.boom?.(1);sfx?.chime?.(1);light(V(at.x,3,at.z),0xff5a5a,90,30,1);
    const top=V(at.x,s+.4,at.z);
    // ribbons: three spirals that curl up out of the box
    const n=Math.round(240*q());const ph=new Float32Array(n);for(let i=0;i<n;i++)ph[i]=(i%3)/3*Math.PI*2;
    particles({count:240,life:1.8,size:.42,gravity:0,make:(i,p,v,c)=>{p.copy(top);pick(c,i%3);return {delay:(i/3|0)*.012,life:1.8}},step:(i,pos,vel,a)=>{const j=i*3,r=.6+a*2.2,an=ph[i%n]+a*5.5;pos[j]=top.x+Math.cos(an)*r;pos[j+1]=top.y+a*9;pos[j+2]=top.z+Math.sin(an)*r}});
    particles({count:260,life:2.2,size:.3,gravity:-9,drag:.98,make:(i,p,v,c)=>{p.copy(top);v.set(rand(-4,4),rand(12,20),rand(-4,4));pick(c,i)}});
    particles({count:120,life:2.8,size:.36,gravity:-2.5,drag:.97,additive:false,tex:tex.square,make:(i,p,v,c)=>{p.copy(top);sph(v,rand(3,9));v.y=Math.abs(v.y)+4;pick(c,i)}});
    for(let i=0;i<5;i++)firework(V(at.x+rand(-9,9),rand(16,22),at.z+rand(-9,9)),.35+i*.32,i===4?1.3:1)}
   if(popped){const u=t-1.7;lid.position.y=s+.22+u*14-u*u*6;lid.rotation.x=u*7;lid.rotation.z=u*4;lidBox.material.opacity=1}
   if(t>3.9)g.position.y=at.y-ease((t-3.9)/1.1)*(s+.8)},
   ()=>{remove(g);bowM.dispose()})};

 // ---------------- Snow Globe ----------------
 M.xmas_globe=court=>{const c=W(court,RIM_X-4,0,0),R=7.5;
  const dome=new THREE.Mesh(new THREE.SphereGeometry(R,40,18,0,Math.PI*2,0,Math.PI/2),new THREE.MeshBasicMaterial({color:0xbfe8ff,transparent:true,opacity:.13,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));
  const shine=new THREE.Mesh(new THREE.SphereGeometry(R*1.003,40,18,Math.PI*.15,Math.PI*.35,Math.PI*.12,Math.PI*.22),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));
  const base=new THREE.Mesh(new THREE.CylinderGeometry(R+.25,R+.6,.7,56,1,true),new THREE.MeshStandardMaterial({color:0x9a1622,roughness:.45,metalness:.25,side:THREE.DoubleSide}));base.position.y=.35;
  const trim=new THREE.Mesh(new THREE.TorusGeometry(R+.3,.09,8,72),new THREE.MeshStandardMaterial({color:0xe8eef6,roughness:.25,metalness:.7}));trim.rotation.x=Math.PI/2;trim.position.y=.72;
  const g=new THREE.Group();g.position.copy(c);g.add(base,trim,dome,shine);scene.add(g);g.scale.setScalar(.01);
  sky({color:0x0a1830,alpha:.45,dur:5.6,inT:.6,outT:1});sfx?.twinkle?.(.8);
  // the snow inside: each flake circles the middle; the swirl speeds up when the globe gets shaken
  const N=Math.round(520*q()),rr=new Float32Array(N),ph=new Float32Array(N),hy=new Float32Array(N),sp=new Float32Array(N);for(let i=0;i<N;i++){rr[i]=Math.sqrt(Math.random())*(R-.8);ph[i]=Math.random()*7;hy[i]=Math.random();sp[i]=rand(.4,1)}
  let spin=0,spinV=.3;
  const snow=particles({count:520,life:3.5,size:.32,gravity:0,tex:flakeTex(THREE),make:(i,p,v,col)=>{p.set(c.x,-50,c.z);col.setRGB(.95,.97,1);return {delay:.3+(i%40)*.01,life:3.4}},
   step:(i,pos,vel,a)=>{const j=i*3,k=i%N,maxH=Math.sqrt(Math.max(0,R*R-rr[k]*rr[k]))-.4,y=(1-((hy[k]+a*.12*sp[k]+spin*.05)%1))*maxH,an=ph[k]+spin*sp[k];pos[j]=c.x+Math.cos(an)*rr[k];pos[j+1]=c.y+Math.max(.15,y);pos[j+2]=c.z+Math.sin(an)*rr[k]}});
  let broke=false;
  add(5.8,(k,t,dt)=>{spinV=t>2.2&&t<3.6?4.5:.35;spin+=spinV*dt;
   if(!broke){g.scale.setScalar(Math.max(.01,ease(t/.8)));if(t>2.2&&t<3.6){const w=Math.sin((t-2.2)*16)*.035;g.rotation.z=w;g.rotation.x=-w*.7;if(Math.random()<.05)shake(.25)}}
   if(t>=3.7&&!broke){broke=true;g.remove(dome,shine);remove(dome,shine);if(snow?.parent)snow.parent.remove(snow);flash('#e8f6ff',.6,.4);shake(1.3);sfx?.crack?.(1);sfx?.shimmer?.(1);light(V(c.x,4,c.z),0xbfe8ff,120,40,1);
    particles({count:320,life:1.8,size:.4,gravity:-6,drag:.97,tex:tex.square,make:(i,p,v,col)=>{const u=Math.random(),a=Math.random()*Math.PI*2,r=Math.sqrt(1-u*u)*R;p.set(c.x+Math.cos(a)*r,c.y+u*R,c.z+Math.sin(a)*r);v.set(Math.cos(a),u*.8+.3,Math.sin(a)).multiplyScalar(rand(5,12));col.setRGB(.75,.9,1)}});
    particles({count:360,life:3,size:.55,gravity:-1.2,drag:.96,tex:flakeTex(THREE),make:(i,p,v,col)=>{p.set(c.x+rand(-2,2),rand(1,5),c.z+rand(-2,2));sph(v,rand(4,14));v.y=Math.abs(v.y)*.6+2;col.setRGB(.95,.97,1)}});
    frostRing(c,16,1.2);frostRing(c,10,.8);knockNear(c,R,12)}
   if(broke)g.position.y=c.y-ease((t-4.2)/1.4)*1.2},()=>remove(g))};

 // ---------------- Sleigh Ride ----------------
 M.xmas_sleigh=court=>{
  const red=new THREE.MeshStandardMaterial({color:0xc4161f,roughness:.4,metalness:.25}),white=new THREE.MeshStandardMaterial({color:0xf2f4f8,roughness:.6}),
   metal=new THREE.MeshStandardMaterial({color:0xd8dee8,roughness:.25,metalness:.85}),fur=new THREE.MeshStandardMaterial({color:0x7a4a26,roughness:.85}),dark=new THREE.MeshStandardMaterial({color:0x3a2412,roughness:.8}),
   sack=new THREE.MeshStandardMaterial({color:0x2a7a40,roughness:.8}),nose=new THREE.MeshStandardMaterial({color:0xff2a2a,emissive:0xff2020,emissiveIntensity:2});
  const geos=[];const G=x=>{geos.push(x);return x};
  const sleigh=new THREE.Group();{const body=new THREE.Mesh(G(new THREE.BoxGeometry(2.6,1,1.5)),red);body.position.y=.9;const back=new THREE.Mesh(G(new THREE.BoxGeometry(.5,1.4,1.5)),red);back.position.set(-1.1,1.4,0);
   const rim=new THREE.Mesh(G(new THREE.BoxGeometry(2.7,.14,1.6)),white);rim.position.y=1.42;const bag=new THREE.Mesh(G(new THREE.SphereGeometry(.75,14,10)),sack);bag.position.set(-.3,1.7,0);bag.scale.set(1,1.15,1);
   sleigh.add(body,back,rim,bag);for(const z of [-.65,.65]){const run=new THREE.Mesh(G(new THREE.TorusGeometry(1.5,.06,6,24,Math.PI*.9)),metal);run.rotation.z=Math.PI;run.position.set(0,.45,z);run.scale.set(1,.25,1);sleigh.add(run)}
   for(let i=0;i<4;i++){const gift=new THREE.Mesh(G(new THREE.BoxGeometry(.45,.45,.45)),new THREE.MeshStandardMaterial({map:giftTex(THREE),roughness:.5}));gift.position.set(.5+i%2*.45,1.6,-.4+i*.27);gift.rotation.y=i;sleigh.add(gift);geos.push({dispose:()=>gift.material.dispose()})}}
  const legs=[];const deer=()=>{const d=new THREE.Group();const b=new THREE.Mesh(G(new THREE.CapsuleGeometry(.32,1,4,8)),fur);b.rotation.z=Math.PI/2;b.position.y=1.2;const neck=new THREE.Mesh(G(new THREE.CylinderGeometry(.14,.2,.7,8)),fur);neck.position.set(.7,1.6,0);neck.rotation.z=-.6;
   const head=new THREE.Mesh(G(new THREE.SphereGeometry(.24,10,8)),fur);head.position.set(.95,1.95,0);head.scale.set(1.4,1,1);d.add(b,neck,head);
   for(const z of [-.14,.14]){const ant=new THREE.Mesh(G(new THREE.CylinderGeometry(.03,.04,.55,5)),dark);ant.position.set(.85,2.3,z);ant.rotation.z=.35;ant.rotation.x=z*2.5;d.add(ant)}
   for(const [x,z] of [[.45,.18],[.45,-.18],[-.45,.18],[-.45,-.18]]){const l=new THREE.Mesh(G(new THREE.CylinderGeometry(.06,.05,.9,6)),fur);l.geometry.translate(0,-.45,0);l.position.set(x,1,z);d.add(l);legs.push(l)}d.userData.head=head;return d};
  const team=new THREE.Group();const lead=[];for(let i=0;i<4;i++){const d=deer();d.position.set(3+(i>>1)*2.4,0,(i%2?.7:-.7));team.add(d);lead.push(d)}
  {const rn=new THREE.Mesh(G(new THREE.SphereGeometry(.11,8,6)),nose);rn.position.set(.33,0,0);lead[3].userData.head.add(rn)}
  const rig=new THREE.Group();rig.add(sleigh,team);rig.scale.setScalar(1.5);scene.add(rig);
  const pts=[W(court,RIM_X+34,20,-36),W(court,RIM_X+8,14,-10),W(court,RIM_X-6,11.5,2),W(court,RIM_X-26,15,18),W(court,RIM_X-52,24,40)];const path=new THREE.CatmullRomCurve3(pts);
  const word=textSprite('HO HO HOOP','#ff3a4a');word.position.copy(W(court,RIM_X-6,15,0));scene.add(word);word.material.opacity=0;
  sfx?.bell?.(.6,880);setTimeout(()=>sfx?.bell?.(.5,1175),220);setTimeout(()=>sfx?.twinkle?.(.8),500);sfx?.whoosh?.(.8);sky({color:0x061226,alpha:.4,dur:6.2,inT:.7,outT:1.2});
  const tp=V(),ahead=V(),gifts=[];let nextGift=.7,trailAcc=0;
  add(6.2,(k,t,dt)=>{const u=Math.min(1,t/4.6);path.getPointAt(u,tp);path.getPointAt(Math.min(1,u+.01),ahead);rig.position.copy(tp);rig.lookAt(ahead);rig.rotateY(-Math.PI/2);rig.visible=u<1;
   for(let i=0;i<legs.length;i++)legs[i].rotation.z=Math.sin(t*14+i*1.7)*.6;team.position.y=Math.sin(t*7)*.12;
   // starlight trail from the runners
   if(u<1&&(trailAcc+=dt)>.03){trailAcc=0;const back=V(-2.2,.6,0).applyQuaternion(rig.quaternion).multiplyScalar(1.5).add(tp);particles({count:8,life:1.4,size:.55,gravity:-.4,drag:.97,make:(i,p,v,c)=>{p.copy(back).add(V(rand(-.5,.5),rand(-.3,.3),rand(-.5,.5)));v.set(rand(-.4,.4),rand(-.6,.2),rand(-.4,.4));i%3?c.setRGB(1,.95,.9):pick(c,(Math.random()*2)|0)}})}
   // presents dropped over the court
   if(t>nextGift&&t<3.6){nextGift+=.42;const gm=new THREE.Mesh(G(new THREE.BoxGeometry(.8,.8,.8)),new THREE.MeshStandardMaterial({map:giftTex(THREE),roughness:.5}));gm.position.copy(tp);gm.position.y-=1;scene.add(gm);gifts.push({m:gm,v:V(rand(-2,2),2,rand(-2,2)),spin:V(rand(-5,5),rand(-5,5),rand(-5,5)),done:false})}
   for(const g of gifts){if(g.done)continue;g.v.y-=16*dt;g.m.position.addScaledVector(g.v,dt);g.m.rotation.x+=g.spin.x*dt;g.m.rotation.y+=g.spin.y*dt;
    if(g.m.position.y<.4){g.done=true;const at=g.m.position.clone();at.y=.4;remove(g.m);sfx?.boom?.(.45);shake(.25);
     particles({count:90,life:1.6,size:.3,gravity:-7,drag:.97,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(3,8));v.y=Math.abs(v.y)+3;pick(c,i)}});
     particles({count:16,life:.9,size:1.4,gravity:0,drag:.9,tex:tex.star,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(2,5));pick(c,2)}});snowPuff(at,24,4)}}
   {const w=t-2;const o=w<0?0:Math.min(ease(w/.4),ease((3.6-w)/.6));word.material.opacity=o;const pop=w>0&&w<.4?1+.3*Math.sin(w/.4*Math.PI):1;word.scale.set(20*o*pop,5*o*pop,1);word.position.y=15+Math.max(0,w)*.5}
   if(t>4.4&&!rig.userData.fw){rig.userData.fw=1;for(let i=0;i<3;i++)firework(W(court,RIM_X-6+rand(-8,8),rand(18,24),rand(-8,8)),i*.3)}},
   ()=>{remove(rig,word);for(const g of gifts)if(!g.done)remove(g.m);for(const x of geos)x.dispose?.();for(const m of [red,white,metal,fur,dark,sack,nose])m.dispose()})};

 // ---------------- Candy Cane Crash (dunk) ----------------
 M.xmas_dunk=court=>{const at=W(court,RIM_X-1,0,0),n=8,Rr=4.6;
  const hook=new THREE.CatmullRomCurve3([V(0,0,0),V(0,3.2,0),V(0,4.3,0),V(.35,4.85,0),V(.9,4.95,0),V(1.35,4.6,0),V(1.45,4.1,0)]);
  const geo=new THREE.TubeGeometry(hook,48,.28,10,false),mat=new THREE.MeshStandardMaterial({map:stripeTex(THREE),roughness:.3,metalness:.05}),canes=[];
  const fwd=court.group.getWorldQuaternion(new THREE.Quaternion());
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,m=new THREE.Mesh(geo,mat);const pos=V(Math.cos(a)*Rr,0,Math.sin(a)*Rr).applyQuaternion(fwd).add(at);m.position.set(pos.x,30,pos.z);
   m.lookAt(at.x,30,at.z);m.rotateY(-Math.PI/2);m.scale.setScalar(1.6);scene.add(m);canes.push({m,land:pos,delay:.05*i,hit:false})}
  flash('#ffffff',.5,.25);shake(1.2);sfx?.slam?.();sfx?.bell?.(.5,660);frostRing(at,14,1);frostRing(at,9,.7);
  particles({count:240,life:1.6,size:.5,gravity:-9,drag:.97,additive:false,make:(i,p,v,c)=>{p.set(at.x+rand(-1,1),.3,at.z+rand(-1,1));sph(v,rand(4,12));v.y=Math.abs(v.y)+5;c.setRGB(.96,.98,1)}});
  particles({count:120,life:1.2,size:.6,gravity:0,drag:.93,tex:flakeTex(THREE),make:(i,p,v,c)=>{p.set(at.x,rand(.5,2.5),at.z);const a=Math.random()*Math.PI*2;v.set(Math.cos(a)*rand(8,14),rand(-1,2),Math.sin(a)*rand(8,14));c.setRGB(.85,.95,1)}});
  light(V(at.x,3,at.z),0xff4a5a,100,26,.9);knockNear(at,7,18);
  add(4,(k,t)=>{for(const c of canes){const u=t-c.delay;if(u<0)continue;if(!c.hit){const y=30-u*u*55;if(y<=0){c.hit=true;c.m.position.y=0;snowPuff(c.land,30,5);sfx?.boom?.(.4);if(c===canes[0])shake(.6)}else c.m.position.y=y}
    else if(t>2.8)c.m.position.y=-ease((t-2.8)/1.1)*8.4;else{const w=Math.max(0,.25-(u-Math.sqrt(30/55)))*4;c.m.rotation.z=Math.sin(u*40)*.05*w}}},
   ()=>{for(const c of canes)remove(c.m);geo.dispose();mat.dispose()})};
 return {makers:M}}
