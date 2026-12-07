// The Warrior Bundle: five power-up effects (40M each), every one in seven colours (WARRIOR_PAL).
//   Ascension       - a towering animated flame aura with crackling lightning; rocks float up, then it explodes outward
//   Destroyer       - the world goes black, a glitter comet spirals into the sky, then a giant neon pillar slams the hoop
//                     and burns down to a laser (toxic green and yellow by default)
//   Earth Breaker   - power gathers in the feet, then a stomp craters the court and a ring of rock spikes erupts
//   Burst Beam      - an energy ball charges in front of the scorer, then a huge beam fires across the sky
//   Blink Strike    - glowing afterimages blink round the hoop striking the air, then dive from the sky into the rim
//   Limit Break     - three transformations, each bigger, ending in an aura pillar that reaches the clouds
// All original: the aura is a shader made here, rocks are noise-shaped meshes, no outside assets.
import {mergeVertices} from '/vendor/three/addons/utils/BufferGeometryUtils.js';
export const WARRIOR_IDS=['war_destroyer','war_aura','war_stomp','war_beam','war_blink','war_limit'];
// colours: a = main aura, b = deep edge, c = white-hot core
export const WARRIOR_PAL=[['gold','Gold',{a:0xffb81a,b:0xff5a10,c:0xfff4c8}],['azure','Azure',{a:0x3cc8ff,b:0x1a4cff,c:0xe6f8ff}],['crimson','Crimson',{a:0xff2a3a,b:0x9a0010,c:0xffd6da}],
 ['violet','Violet',{a:0xb06bff,b:0x5a10d0,c:0xf2e6ff}],['emerald','Emerald',{a:0x38ff7a,b:0x0a9a3a,c:0xe2ffe9}],['rose','Rose',{a:0xff4fa8,b:0xb0105a,c:0xffe0f0}],['silver','Silver',{a:0xdbe6ff,b:0x7a8aa8,c:0xffffff}]];
export const DESTROYER_PAL=[['toxic','Toxic',{a:0x39ff14,b:0x0b8a00,c:0xf2ff3a}],...WARRIOR_PAL];
export function warriorMakers(K,renderer){
 const {THREE,V,rand,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,scene,camera,tex,burst,ring,pillar,L,S,bolt}=K;
 const PI=Math.PI,sin=Math.sin,cos=Math.cos,M={};
 const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=x=>{x=cl(x);return x*x*(3-2*x)},eo=x=>1-Math.pow(1-cl(x),3);
 const hex=c=>'#'+new THREE.Color(c).getHexString();
 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 const glow=(col,o=0,side=THREE.FrontSide,map=null)=>new THREE.MeshBasicMaterial({color:col,map,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side});
 const sprite=(col,o=0,map=tex.soft)=>new THREE.Sprite(new THREE.SpriteMaterial({map,color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
 const flatM=(geo,mat)=>{const m=new THREE.Mesh(geo,mat);m.rotation.x=-PI/2;return m};
 const motes=(n,life,size,col,place,vel,g=0,t=tex.star)=>particles({count:n,life,size,gravity:g,drag:.94,tex:t,make:(i,p,v,c)=>{place(p,i);vel(v,i);c.set(typeof col==='function'?col(i):col)}});
 const palOf=o=>{const L=o?.list||WARRIOR_PAL;return (L.find(p=>p[0]===o?.color)||L[0])[2]};

 // ---------- the world dimming (exposure) ----------
 let baseExp=1;const dims=new Set();
 function dimSet(o,v){if(!renderer)return;if(v>.005&&!dims.has(o)){if(!dims.size)baseExp=renderer.toneMappingExposure;dims.add(o)}if(!dims.has(o))return;o.v=v;let f=0;for(const d of dims)f=Math.max(f,d.v);renderer.toneMappingExposure=baseExp*(1-.97*f)}
 function dimEnd(o){if(!dims.delete(o)||!renderer)return;if(!dims.size)renderer.toneMappingExposure=baseExp;else{let f=0;for(const d of dims)f=Math.max(f,d.v);renderer.toneMappingExposure=baseExp*(1-.9*f)}}

 // ---------- noise, rocks and spikes ----------
 const hash3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)};
 function vnoise(x,y,z){const xi=Math.floor(x),yi=Math.floor(y),zi=Math.floor(z),xf=x-xi,yf=y-yi,zf=z-zi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf),w=zf*zf*(3-2*zf);let s=0;
  for(let i=0;i<8;i++){const a=i&1,b=i>>1&1,c=i>>2&1;s+=hash3(xi+a,yi+b,zi+c)*(a?u:1-u)*(b?v:1-v)*(c?w:1-w)}return s}
 const ROCKS=[],SPIKES=[];let ROCKM=null,CRATER=null,CRACKG=null;
 function rockMat(){if(ROCKM)return ROCKM;const t=canvas(256,256,(g,w)=>{g.fillStyle='#5b544d';g.fillRect(0,0,w,w);for(let i=0;i<7000;i++){const v=rand(40,130)|0;g.fillStyle=`rgba(${v},${v*.94|0},${v*.86|0},${rand(.15,.5)})`;const z=rand(1,3);g.fillRect(rand(0,w),rand(0,w),z,z)}
   g.strokeStyle='rgba(20,16,14,.5)';for(let i=0;i<40;i++){g.lineWidth=rand(.5,1.6);g.beginPath();let x=rand(0,w),y=rand(0,w);g.moveTo(x,y);for(let k=0;k<5;k++){x+=rand(-20,20);y+=rand(-20,20);g.lineTo(x,y)}g.stroke()}});t.wrapS=t.wrapT=THREE.RepeatWrapping;
  return ROCKM=new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.04,roughness:.95,metalness:.02,color:0xd8cfc4})}
 function displace(g,seed,amt,keep){const p=g.attributes.position,v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(keep&&keep(v))continue;const n=vnoise(v.x*1.7+seed,v.y*1.7+seed*.7,v.z*1.7)*.65+vnoise(v.x*4.3+seed,v.y*4.3,v.z*4.3+seed)*.35;v.multiplyScalar(1+(n-.5)*amt*2);p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g}
 function rockGeo(){if(ROCKS.length<5){const g=mergeVertices(new THREE.IcosahedronGeometry(1,3));displace(g,ROCKS.length*9.3+1,.32);g.scale(1,rand(.6,.85),rand(.8,1));ROCKS.push(g)}return ROCKS[(Math.random()*ROCKS.length)|0]}
 function spikeGeo(){if(SPIKES.length<4){const g=mergeVertices(new THREE.ConeGeometry(1,1,10,7));g.translate(0,.5,0);const p=g.attributes.position,v=V(),s=SPIKES.length*5.1+2;
   for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);if(v.y>.98)continue;const n=vnoise(v.x*2.2+s,v.y*3+s,v.z*2.2)*.7+vnoise(v.x*6+s,v.y*6,v.z*6)*.3,k=1+(n-.5)*.8;v.x*=k;v.z*=k;v.x+=(n-.5)*.1;p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();SPIKES.push(g)}return SPIKES[(Math.random()*SPIKES.length)|0]}
 function crater(){return CRATER||=canvas(512,512,(g,w)=>{const c=w/2;const gr=g.createRadialGradient(c,c,10,c,c,c);gr.addColorStop(0,'rgba(8,6,6,.95)');gr.addColorStop(.35,'rgba(24,18,16,.85)');gr.addColorStop(.62,'rgba(40,32,28,.55)');gr.addColorStop(.7,'rgba(70,60,52,.7)');gr.addColorStop(.78,'rgba(30,24,20,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,w,w);
  g.strokeStyle='rgba(0,0,0,.8)';g.lineCap='round';for(let i=0;i<26;i++){let a=i/26*PI*2+rand(-.1,.1),r=rand(30,80);g.lineWidth=rand(2,5);g.beginPath();g.moveTo(c+cos(a)*r,c+sin(a)*r);while(r<250){r+=rand(10,24);a+=rand(-.25,.25);g.lineTo(c+cos(a)*r,c+sin(a)*r)}g.stroke()}})}
 function crackGlow(){return CRACKG||=canvas(512,512,(g,w)=>{const c=w/2;g.strokeStyle='#ffffff';g.shadowColor='#ffffff';g.shadowBlur=10;g.lineCap='round';for(let i=0;i<22;i++){let a=i/22*PI*2+rand(-.12,.12),r=rand(20,50);g.lineWidth=5;g.beginPath();g.moveTo(c+cos(a)*r,c+sin(a)*r);while(r<240){r+=rand(10,22);a+=rand(-.3,.3);g.lineTo(c+cos(a)*r,c+sin(a)*r);g.lineWidth=Math.max(1.2,5-r/60)}g.stroke()}
  const gr=g.createRadialGradient(c,c,0,c,c,90);gr.addColorStop(0,'rgba(255,255,255,.8)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)})}

 // ---------- the aura: animated flame shells (shader) ----------
 const AURA_VS=`varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`;
 const AURA_FS=`uniform float uT,uA,uSpd,uSpike,uSeed;uniform vec3 uC1,uC2,uC3;varying vec2 vUv;varying vec3 vN;varying vec3 vV;
 float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
 float nw(vec2 p,float k){p.x=mod(p.x,k);vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 j=vec2(mod(i.x+1.,k),i.y);return mix(mix(h(i),h(vec2(j.x,i.y)),f.x),mix(h(i+vec2(0,1)),h(vec2(j.x,i.y+1.)),f.x),f.y);}
 float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*nw(p,7.*pow(2.,float(i)));p*=2.;a*=.5;}return s;}
 void main(){float u=vUv.x,v=vUv.y;vec2 q=vec2(u*7.,v*2.4-uT*uSpd+uSeed);float f=fbm(q+vec2(0.,fbm(q*vec2(1.,1.6)+uT*.35)*1.2));
  float sp=pow(nw(vec2(u*uSpike,uT*1.6+uSeed),uSpike),3.)*.9;
  float flame=f*1.35+sp*smoothstep(.3,1.,v)-v*1.08;
  float body=smoothstep(.02,.34,flame)*smoothstep(0.,.07,v);
  float fr=pow(1.-abs(dot(vN,vV)),1.4);
  float a=body*(.22+fr*1.15)*uA;
  vec3 col=mix(uC2,uC1,smoothstep(.25,.75,f));col=mix(col,uC3,smoothstep(.62,.95,f+(1.-v)*.15)*.85);
  gl_FragColor=vec4(col,a);}`;
 const AURA_P=[[.3,0],[.6,.1],[.78,.3],[.8,.5],[.68,.7],[.48,.86],[.26,.96],[.06,1]];
 let AURAG=null;
 function aura(P){const g=new THREE.Group();AURAG||=(()=>{const geo=new THREE.LatheGeometry(AURA_P.map(([r,y])=>new THREE.Vector2(r,y)),48,24);geo.computeVertexNormals();return geo})();
  const shells=[[1,2.2,9,P.a,P.b,P.c,0],[.78,3,12,P.a,P.b,P.c,3.7],[.55,3.8,7,P.c,P.a,0xffffff,8.1]].map(([s,spd,spike,c1,c2,c3,seed])=>{
   const m=new THREE.ShaderMaterial({uniforms:{uT:{value:0},uA:{value:0},uSpd:{value:spd},uSpike:{value:spike},uSeed:{value:seed},uC1:{value:new THREE.Color(c1)},uC2:{value:new THREE.Color(c2)},uC3:{value:new THREE.Color(c3)}},
    vertexShader:AURA_VS,fragmentShader:AURA_FS,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false,fog:false});
   const me=new THREE.Mesh(AURAG,m);me.scale.set(s,s,s);me.frustumCulled=false;me.renderOrder=3;g.add(me);return {m,s}});
  const core=sprite(P.c,0);core.position.y=.38;core.scale.set(2.2,3.4,1);g.add(core);const pool=flatM(new THREE.PlaneGeometry(1,1),glow(P.a,0,THREE.FrontSide,tex.soft));pool.position.y=.04;g.add(pool);
  const api={g,shells,core,pool,H:3.2,R:1.15,
   set(t,a,scale=1){g.scale.set(api.R*scale,api.H*scale,api.R*scale);for(const [i,s] of shells.entries()){s.m.uniforms.uT.value=t;s.m.uniforms.uA.value=a*(i===2?.85:1)}core.material.opacity=a*.55;core.scale.set(1.9/scale,1.1/(scale*1.0),1);pool.scale.setScalar(4/api.R);pool.material.opacity=a*.7;g.visible=a>.005},
   colors(c1,c2,c3){shells[0].m.uniforms.uC1.value.setHex(c1);shells[0].m.uniforms.uC2.value.setHex(c2);shells[1].m.uniforms.uC1.value.setHex(c1);shells[1].m.uniforms.uC2.value.setHex(c2);shells[2].m.uniforms.uC1.value.setHex(c3);shells[2].m.uniforms.uC2.value.setHex(c1);core.material.color.setHex(c3);pool.material.color.setHex(c1)}};
  return api}

 // ---------- crackling lightning arcs round a body ----------
 function arcs(n,col){const SEG=12,mk=(w,c,o)=>{const pos=new Float32Array(n*SEG*2*3),idx=[];for(let k=0;k<n;k++)for(let i=0;i<SEG-1;i++){const a=(k*SEG+i)*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);const m=new THREE.Mesh(g,glow(c,o,THREE.DoubleSide));m.frustumCulled=false;m.userData.w=w;return m};
  const core=mk(.022,0xffffff,1),halo=mk(.085,col,.7),grp=new THREE.Group();grp.add(halo,core);const cp=V(),dir=V(),vw=V(),side=V(),pts=Array.from({length:SEG},()=>V());
  grp.userData.regen=(c,R,H,on=1)=>{grp.visible=on>0;if(!on)return;if(camera)camera.getWorldPosition(cp);for(let k=0;k<n;k++){let a=rand(0,PI*2),y=rand(.1,H*.9);const sa=rand(-.3,.3);
    for(let i=0;i<SEG;i++){a+=sa+rand(-.25,.25);y+=rand(-.2,.22);const rr=R*rand(.75,1.2);pts[i].set(c.x+cos(a)*rr,c.y+y,c.z+sin(a)*rr)}
    for(const m of [core,halo]){const pos=m.geometry.attributes.position.array,w=m.userData.w;for(let i=0;i<SEG;i++){const p=pts[i];dir.subVectors(pts[Math.min(SEG-1,i+1)],pts[Math.max(0,i-1)]).normalize();vw.copy(cp).sub(p).normalize();side.crossVectors(dir,vw).normalize().multiplyScalar(w);const o=(k*SEG+i)*6;
      pos[o]=p.x+side.x;pos[o+1]=p.y+side.y;pos[o+2]=p.z+side.z;pos[o+3]=p.x-side.x;pos[o+4]=p.y-side.y;pos[o+5]=p.z-side.z}m.geometry.attributes.position.needsUpdate=true}}};
  return grp}

 // ---------- shared run: where it happens, cleanup, dimming ----------
 function run(court,opts,dur,build){const P=palOf(opts),r=rimOf(court),ctr=court.group.localToWorld(V(RIM_X-6,0,0));
  const who=nearPlayers(r,22).sort((a,b)=>a.pos.distanceTo(r)-b.pos.distanceTo(r))[0]||null;const F0=(who?who.pos:ctr).clone(),feet=()=>who?who.pos:F0;
  const objs=[],keep=o=>{scene.add(o);objs.push(o);return o};const me={v:0};
  const st={P,r:r.clone(),who,f:F0.clone(),camF:V(0,0,-1),camR:V(1,0,0),keep,dim:0,t:0,dt:0,
   knock(at,rad,how='stumble'){for(const pl of nearPlayers(at,rad))if(pl!==who)body(pl.group,how,.55)}};
  if(camera){camera.getWorldDirection(st.camF);st.camF.y=0;if(st.camF.lengthSq()<1e-6)st.camF.set(0,0,-1);st.camF.normalize();st.camR.set(-st.camF.z,0,st.camF.x)}
  // angles that point back at the camera: rocks and spikes stay out of that slice so nothing fills the screen
  const ca=Math.atan2(-st.camF.z,-st.camF.x);st.clear=a=>{let d=a-ca;d=Math.atan2(Math.sin(d),Math.cos(d));return Math.abs(d)>1.05};
  let fx;try{fx=build(st)}catch(e){console.warn('warrior build',e);remove(...objs);return}
  const job=add(dur,(k,t,dt)=>{st.t=t;st.dt=Math.min(dt,.05);st.f.copy(feet());if(camera){camera.getWorldDirection(st.camF);st.camF.y=0;if(st.camF.lengthSq()<1e-6)st.camF.set(0,0,-1);st.camF.normalize();st.camR.set(-st.camF.z,0,st.camF.x)}
   try{fx.tick(st)}catch(e){console.warn('warrior tick',e);job.t=job.dur;return}dimSet(me,Math.min(1,st.dim))},()=>{me.v=0;dimEnd(me);try{fx.end?.()}catch{}remove(...objs)});}
 // timed beats inside a run
 const cues=list=>{let i=0;list.sort((a,b)=>a[0]-b[0]);return t=>{while(i<list.length&&t>=list[i][0])list[i++][1]()}};
 // floating rocks round a point; they tremble, orbit and get thrown
 function rockField(keep,n,c,r0,r1,clear=()=>true){const m=rockMat();return Array.from({length:n},(_,i)=>{const s=rand(.18,.5),o=keep(new THREE.Mesh(rockGeo(),m));o.castShadow=true;o.scale.setScalar(s);let a=i/n*PI*2+rand(-.2,.2);for(let k=0;k<12&&!clear(a);k++)a=rand(0,PI*2);const d=rand(r0,r1);o.position.set(c.x+cos(a)*d,-.3,c.z+sin(a)*d);
  return {o,s,a,d,h:rand(.6,3.2),spin:V(rand(-1,1),rand(-1,1),rand(-1,1)),v:V(),free:false}})}
 function rocksTick(R,c,dt,t,lift,orbit,throwing){for(const k of R){if(k.free){k.v.y-=18*dt;k.o.position.addScaledVector(k.v,dt);if(k.o.position.y<k.s*.4){k.o.position.y=k.s*.4;k.v.multiplyScalar(.4);k.v.y=Math.abs(k.v.y)*.3}k.o.rotation.x+=k.spin.x*dt*3;k.o.rotation.y+=k.spin.y*dt*3;continue}
   k.a+=dt*orbit/Math.max(1,k.d*.5);const y=-.3+(k.h+.3)*lift+sin(t*2+k.a*3)*.12*lift;k.o.position.set(c.x+cos(k.a)*k.d+rand(-.02,.02)*lift,y,c.z+sin(k.a)*k.d+rand(-.02,.02)*lift);k.o.rotation.x+=k.spin.x*dt*.6;k.o.rotation.z+=k.spin.z*dt*.6;
   if(throwing){k.free=true;k.v.set(cos(k.a)*rand(6,14),rand(3,9),sin(k.a)*rand(6,14))}}}
 // a crater decal plus glowing cracks in the effect colour
 function craterAt(keep,at,size,col){const d=keep(flatM(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({map:crater(),transparent:true,opacity:0,depthWrite:false,fog:false}))),g=keep(flatM(new THREE.PlaneGeometry(size*.95,size*.95),glow(col,0,THREE.FrontSide,crackGlow())));
  d.position.set(at.x,.06,at.z);g.position.set(at.x,.075,at.z);d.rotation.z=g.rotation.z=rand(0,PI*2);d.renderOrder=1;g.renderOrder=2;return {d,g}}
 const dust=(at,n,R=1)=>motes(n,1.6,1.6,i=>i%2?'#8a7f74':'#b0a598',p=>p.set(at.x+rand(-R,R),rand(.1,.6),at.z+rand(-R,R)),v=>v.set(rand(-3,3),rand(.5,3),rand(-3,3)),-.5,tex.soft);
 const embers=(at,P,R,dt,rate=30)=>{if(Math.random()<dt*rate)motes(2,1.2,.22,i=>i?hex(P.a):hex(P.c),p=>{const a=rand(0,PI*2),d=rand(.2,R);p.set(at.x+cos(a)*d,rand(.1,1.6),at.z+sin(a)*d)},v=>v.set(rand(-.5,.5),rand(2.5,6),rand(-.5,.5)))};

 // =========================================================================================
 // ASCENSION
 // =========================================================================================
 M.war_aura=(court,opts)=>{S('rumble',2,.8);S('charge',1.1,1);run(court,opts,6.4,st=>{const {P,keep}=st,f0=st.f.clone();
  const A=aura(P);keep(A.g);const arc=arcs(4,P.a);keep(arc);const rocks=rockField(keep,14,f0,1.6,3.5,st.clear);const cr=craterAt(keep,f0,9,P.a);const lamp=K.pl?K.pl(P.a,0,22):null;
  let burstT=-1,pulse=0,arcT=0,thrown=false;
  const cue=cues([[1.1,()=>{burstT=1;const f=st.f;flash(hex(P.c),.7,.5);shake(.9);ring(V(f.x,.08,f.z),hex(P.c),{max:12,dur:.6,w:.12});ring(V(f.x,.08,f.z),hex(P.a),{max:18,dur:1,w:.08,delay:.06});ring(V(f.x,1.4,f.z),hex(P.a),{max:7,flat:false,dur:.5,w:.06});
    pillar?.(V(f.x,0,f.z),hex(P.a),{h:40,r:1.3,dur:1.4,o:.6});L(V(f.x,1.5,f.z),hex(P.a),220,30,.8);burst(V(f.x,1,f.z),[hex(P.c),hex(P.a),'#ffffff'],{n:220,sp:[5,13],t:tex.star,size:.26,life:1,up:3});dust(f,40,1.5);st.knock(f,6);S('boom',1);S('roar',.9,.7)}],
   ...[1.6,2.2,2.8,3.4,4.0,4.6].map(t=>[t,()=>{pulse=1;ring(V(st.f.x,.08,st.f.z),hex(P.a),{max:7,dur:.55,w:.05,o:.6})}]),[5.1,()=>{thrown=true}]]);
  return {tick(s){const {t,dt,f}=s;cue(t);pulse=Math.max(0,pulse-dt*3);
   const a=t<1.1?.25+t*.25:t<5.2?1:Math.max(0,1-(t-5.2)/1.1),sc=t<1.1?.7+t*.1:1+.08*pulse+(burstT>0?.25*Math.exp(-(t-1.1)*5):0);
   A.g.position.set(f.x,0,f.z);A.set(t,a*(1+.25*pulse),sc);
   arcT-=dt;if(arcT<=0){arcT=.06;arc.userData.regen(V(f.x,0,f.z),.55,2.1,t>1.1&&t<5.4?1:0)}
   rocksTick(rocks,f0,dt,t,sm(t/1.2),t>1.1?1.4:0,thrown);if(thrown)thrown=false;
   cr.d.material.opacity=t>1.1?Math.min(.9,(t-1.1)*6)*(1-sm((t-5.4)/1)):0;cr.g.material.opacity=t>1.1?(.5+.5*pulse)*(1-sm((t-4.8)/1.2)):0;
   s.dim=t<1.1?t*.3:t<5.2?.45:Math.max(0,.45*(1-(t-5.2)/1.1));
   if(t>1.1&&t<5.2){embers(f,P,1.2,dt,40);if(Math.random()<dt*6)shake(.06)}
   if(t<1.1&&Math.random()<dt*40)motes(1,.8,.5,'#9c9184',p=>{const an=rand(0,PI*2),d=rand(2,5);p.set(f.x+cos(an)*d,.1,f.z+sin(an)*d)},v=>v.set(rand(-.3,.3),rand(.3,1),rand(-.3,.3)),0,tex.soft);
   if(lamp){lamp.userData.busy=performance.now();lamp.position.set(f.x,1.4,f.z);lamp.intensity=a*(40+pulse*40)}},end(){K.freeL?.(lamp)}}})};

 // =========================================================================================
 // EARTH BREAKER
 // =========================================================================================
 M.war_stomp=(court,opts)=>{S('charge',.9,1);run(court,opts,6.6,st=>{const {P,keep}=st;
  const A=aura(P);keep(A.g);const foot=keep(sprite(P.c,0)),gp=keep(flatM(new THREE.PlaneGeometry(6,6),glow(P.a,0,THREE.FrontSide,tex.soft)));
  const rm=rockMat(),spikes=[],chunks=[];let at=null,cr=null;const T0=.9;
  // a shock dome that sweeps out from the stomp
  const domeM=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color(P.a)},uA:{value:0}},vertexShader:`varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform vec3 uC;uniform float uA;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(vN,vV)),2.2);gl_FragColor=vec4(uC*(.6+f),f*uA);}`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false});
  const dome=keep(new THREE.Mesh(new THREE.SphereGeometry(1,48,24,0,PI*2,0,PI/2),domeM));dome.visible=false;dome.frustumCulled=false;
  const lamp=K.pl?K.pl(P.a,0,30):null;let shock=0;
  function stomp(){const f=st.f;at=V(f.x,0,f.z);cr=craterAt(keep,at,13,P.a);flash(hex(P.c),.8,.55);shake(1.3);dome.visible=true;
   ring(V(at.x,.08,at.z),'#ffffff',{max:10,dur:.45,w:.16});ring(V(at.x,.08,at.z),hex(P.a),{max:22,dur:1.1,w:.1,delay:.05});ring(V(at.x,.08,at.z),hex(P.b),{max:28,dur:1.4,w:.06,delay:.12});
   L(V(at.x,1,at.z),hex(P.a),300,40,.7);burst(V(at.x,.4,at.z),[hex(P.c),hex(P.a),'#ffffff'],{n:200,sp:[6,16],t:tex.star,size:.28,life:1,up:4});dust(at,70,2.5);st.knock(at,14,'launch');S('slam');S('boom',1.2);S('crack',1);
   // the spike ring: two rings that burst up as the shock passes
   for(let ringI=0;ringI<2;ringI++){const n=ringI?20:13,R=ringI?9.5:5.2;for(let i=0;i<n;i++){const a=i/n*PI*2+rand(-.12,.12)+ringI*.2;if(!st.clear(a))continue;const d=R+rand(-1,1),h=(ringI?rand(2.2,4.2):rand(1.5,3))*1,w=h*rand(.28,.38);
     const o=keep(new THREE.Mesh(spikeGeo(),rm));o.castShadow=true;o.position.set(at.x+cos(a)*d,-.1,at.z+sin(a)*d);const tilt=rand(.25,.5);o.lookAt(o.position.clone().add(V(cos(a)*tilt,1,sin(a)*tilt)));o.rotateX(PI/2);
     o.scale.set(w,.001,w);spikes.push({o,born:T0+d*.04,h,w})}}
   for(let i=0;i<34;i++){const o=keep(new THREE.Mesh(rockGeo(),rm));const s=rand(.12,.4);o.scale.setScalar(s);o.position.set(at.x+rand(-1.5,1.5),.3,at.z+rand(-1.5,1.5));const a=rand(0,PI*2),sp=rand(5,15);chunks.push({o,s,v:V(cos(a)*sp,rand(5,13),sin(a)*sp),w:V(rand(-8,8),rand(-8,8),rand(-8,8))})}}
  const cue=cues([[T0,stomp],[2.3,()=>{if(!at)return;shock=1;shake(.45);ring(V(at.x,.08,at.z),hex(P.a),{max:16,dur:.8,w:.08});S('thunder')}]]);
  return {tick(s){const {t,dt,f}=s;cue(t);shock=Math.max(0,shock-dt*2);
   // gather: the aura pulls down into the legs and the floor glows
   const g=t<T0?sm(t/T0):Math.max(0,1-(t-T0)*1.6);A.g.position.set(f.x,0,f.z);A.set(t,g*.9,.8+g*.2);foot.position.set(f.x,.35,f.z);foot.scale.setScalar(1+g*3+(t<T0?sin(t*40)*.2:0));foot.material.opacity=g*.9;gp.position.set(f.x,.05,f.z);gp.material.opacity=g*.8;gp.scale.setScalar(.5+g);
   if(t<T0&&Math.random()<dt*60)motes(1,.5,.3,hex(P.a),p=>{const a=rand(0,PI*2),d=rand(1.5,3);p.set(f.x+cos(a)*d,rand(.1,1.6),f.z+sin(a)*d)},v=>v.set(0,0,0),0);
   if(at){const k=t-T0;dome.position.copy(at);dome.scale.setScalar(.5+eo(k/.9)*15);domeM.uniforms.uA.value=Math.max(0,1-k/.9)*1.2;dome.visible=k<.95;
    for(const sp of spikes){const e=t-sp.born;if(e<0)continue;const up=e<.14?eo(e/.14)*1.12:e<.3?1.12-.12*sm((e-.14)/.16):1;const sink=sm((t-4.8)/1.4);sp.o.scale.set(sp.w,Math.max(.001,sp.h*up*(1-sink)),sp.w);if(!sp.fx&&e>=0){sp.fx=true;if(Math.random()<.5)dust(sp.o.position,6,.6)}}
    for(const c of chunks){c.v.y-=20*dt;c.o.position.addScaledVector(c.v,dt);if(c.o.position.y<c.s*.4){c.o.position.y=c.s*.4;c.v.multiplyScalar(.35);c.v.y=Math.abs(c.v.y)*.4}c.o.rotation.x+=c.w.x*dt;c.o.rotation.y+=c.w.y*dt;c.o.scale.setScalar(c.s*(1-sm((t-5.6)/.9)))}
    cr.d.material.opacity=Math.min(.95,k*8)*(1-sm((t-5.6)/1));cr.g.material.opacity=Math.max(0,(1-k*.5))*.9+shock*.7;}
   s.dim=t<T0?t*.35:Math.max(0,.4-(t-T0)*.08);
   if(lamp){lamp.userData.busy=performance.now();lamp.position.set(f.x,1,f.z);lamp.intensity=g*50+(at?Math.max(0,120*(1-(t-T0)*1.5)):0)+shock*60}},end(){K.freeL?.(lamp)}}})};

 // =========================================================================================
 // BURST BEAM
 // =========================================================================================
 let BEAMT=null;
 function beamTex(){if(BEAMT)return BEAMT;const t=canvas(256,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<220;i++){const x=rand(0,w),y=rand(0,h),l=rand(30,160);const gr=g.createLinearGradient(0,y,0,y+l);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,`rgba(255,255,255,${rand(.2,.8)})`);gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(x,y,rand(2,7),l)}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return BEAMT=t}
 M.war_beam=(court,opts)=>{S('charge',1.6,1.1);run(court,opts,5.6,st=>{const {P,keep}=st;
  const A=aura(P);keep(A.g);const orb=keep(sprite(P.c,0)),orb2=keep(sprite(P.a,0)),orbCore=keep(new THREE.Mesh(new THREE.SphereGeometry(.5,24,16),glow(0xffffff,0)));const arc=arcs(3,P.a);keep(arc);
  const beam=keep(new THREE.Group()),Y=V(0,1,0);beam.visible=false;
  const outM=glow(P.a,0,THREE.DoubleSide,beamTex()),midM=glow(P.b,0,THREE.DoubleSide,beamTex()),coreM=glow(P.c,0,THREE.DoubleSide);
  const outer=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,40,1,true),outM),mid=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,32,1,true),midM),core=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,24,1,true),coreM);for(const m of [outer,mid,core]){m.geometry.translate(0,.5,0);m.frustumCulled=false;beam.add(m)}
  const head=keep(sprite(P.c,0)),muzzle=keep(sprite(P.a,0)),scorch=keep(flatM(new THREE.PlaneGeometry(1,1),glow(P.a,0,THREE.FrontSide,tex.soft)));
  const lamp=K.pl?K.pl(P.a,0,30):null;const O=V(),D=V(),T=V(),tmp=V();let len=0,set=false,boomed=false;
  const cue=cues([[1.6,()=>{flash(hex(P.c),.6,.4);shake(.8);S('beam',2.2,1.1);S('boom',.8);ring(O,hex(P.c),{max:5,flat:false,dur:.4,w:.12})}],[3.9,()=>{boomed=true;burst(T,[hex(P.c),hex(P.a),'#ffffff'],{n:260,sp:[8,24],t:tex.star,size:.6,life:1.4});ring(T,hex(P.a),{max:30,flat:false,dur:1,w:.1});ring(T,'#ffffff',{max:18,flat:false,dur:.6,w:.15});L(T,hex(P.a),400,90,.8);S('boom',1.2)}]]);
  return {tick(s){const {t,dt,f}=s;cue(t);
   // it fires across the screen (sideways and a little away), towards the side the hoop is on, rising into the sky
   if(!set||t<1.6){set=true;const side=Math.sign(tmp.copy(st.r).sub(f).dot(s.camR))||1;D.copy(s.camR).multiplyScalar(side).addScaledVector(s.camF,.55).normalize();O.copy(f).add(V(0,1.25,0)).addScaledVector(D,.65);T.copy(O).addScaledVector(D,46).add(V(0,13,0))}
   // charge: the ball grows, energy pulls in from all round
   const ch=sm(t/1.6),fire=t>1.6&&t<3.9,thin=t>3.4?Math.max(0,1-(t-3.4)/.5):1;
   A.g.position.set(f.x,0,f.z);A.set(t,(t<1.6?.4+ch*.4:fire?.9:Math.max(0,.9-(t-3.9)))*1,.85);
   const os=t<1.6?.2+ch*1.1+sin(t*30)*.08:fire?1.6*thin:0;orb.position.copy(O);orb2.position.copy(O);orbCore.position.copy(O);orb.scale.setScalar(os*1.6+.01);orb2.scale.setScalar(os*3.2+.01);orbCore.scale.setScalar(os*.6+.01);
   orb.material.opacity=os>0?1:0;orb2.material.opacity=os>0?.7:0;orbCore.material.opacity=os>0?.95:0;
   arc.userData.regen(O.clone().setY(O.y-.6),.55,1.2,t<1.7?1:0);
   if(t<1.6&&Math.random()<dt*80)motes(2,.5,.25,i=>i?hex(P.c):hex(P.a),p=>{tmp.set(rand(-1,1),rand(-1,1),rand(-1,1)).normalize().multiplyScalar(rand(2.5,4));p.copy(O).add(tmp)},v=>{v.copy(tmp).multiplyScalar(-1.8)},0);
   // the beam itself
   if(fire){len=Math.min(1,len+dt*6);beam.visible=true;tmp.subVectors(T,O);const L_=tmp.length()*eo(len);beam.position.copy(O);beam.quaternion.setFromUnitVectors(Y,tmp.normalize());
    const w=thin*(1+.08*sin(t*50));outer.scale.set(1.25*w,L_,1.25*w);mid.scale.set(.85*w,L_,.85*w);core.scale.set(.42*w,L_,.42*w);outM.opacity=.85;midM.opacity=.7;coreM.opacity=1;
    for(const m of [outM,midM]){m.map.offset.y-=dt*(m===outM?3:5);m.map.repeat.set(1,L_/6)}
    head.position.copy(O).addScaledVector(tmp,L_);head.scale.setScalar(6*w);head.material.opacity=thin;muzzle.position.copy(O);muzzle.scale.setScalar(5*w+sin(t*40)*.4);muzzle.material.opacity=thin;
    const gL=Math.min(L_,16);scorch.position.copy(O).addScaledVector(D,gL/2).setY(.06);scorch.rotation.z=Math.atan2(D.x,D.z)+PI;scorch.scale.set(2.6*w,gL,1);scorch.material.opacity=.7*thin;
    if(Math.random()<dt*60)motes(2,.6,.3,i=>i?hex(P.c):'#ffffff',p=>{p.copy(O).addScaledVector(tmp,rand(0,L_)).add(V(rand(-1.2,1.2)*w,rand(-1.2,1.2)*w,rand(-1.2,1.2)*w))},v=>v.copy(tmp).multiplyScalar(rand(8,16)),0);
    if(Math.random()<dt*12)shake(.12)}else{beam.visible=false;head.material.opacity=0;muzzle.material.opacity=0;scorch.material.opacity=Math.max(0,scorch.material.opacity-dt)}
   s.dim=t<1.6?ch*.5:fire?.6:Math.max(0,.6-(t-3.9)*.5);
   if(lamp){lamp.userData.busy=performance.now();lamp.position.copy(O);lamp.intensity=(t<1.6?ch*60:fire?140*thin:0)}},end(){K.freeL?.(lamp)}}})};

 // =========================================================================================
 // BLINK STRIKE
 // =========================================================================================
 // a player's body is skinned (one mesh per material, moved by its joints): freeze its current pose into plain geometry
 function posed(o,inv){const K=o.skeleton.bones.map(b=>new THREE.Matrix4().multiplyMatrices(inv,b.matrixWorld).elements),G=o.geometry,P=G.attributes.position,N=G.attributes.normal,S=G.attributes.skinIndex,n=P.count,p=new Float32Array(n*3),q=new Float32Array(n*3);
  for(let i=0;i<n;i++){const e=K[S.getX(i)],x=P.getX(i),y=P.getY(i),z=P.getZ(i),a=N.getX(i),b=N.getY(i),c=N.getZ(i),j=i*3;
   p[j]=e[0]*x+e[4]*y+e[8]*z+e[12];p[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];p[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];q[j]=e[0]*a+e[4]*b+e[8]*c;q[j+1]=e[1]*a+e[5]*b+e[9]*c;q[j+2]=e[2]*a+e[6]*b+e[10]*c}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(q,3));if(G.index)g.setIndex(G.index.clone());g.computeBoundingSphere();return g}
 function ghostOf(who,col){const g=new THREE.Group(),m=glow(col,.9);const src=who?.group;
  if(src){src.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(src.matrixWorld).invert();src.traverse(o=>{if(!o.isMesh||!o.geometry||o.material?.blending===THREE.AdditiveBlending)return;const sk=o.isSkinnedMesh&&o.skeleton;const c=new THREE.Mesh(sk?posed(o,inv):o.geometry,m);c.matrixAutoUpdate=false;if(!sk)c.matrix.multiplyMatrices(inv,o.matrixWorld);g.add(c)})}
  if(!g.children.length){const c=new THREE.Mesh(new THREE.CapsuleGeometry(.32,1.1,6,16),m);c.position.y=.9;g.add(c)}
  const shell=glow(col,.35,THREE.BackSide);for(const c of [...g.children]){const s=new THREE.Mesh(c.geometry,shell);s.matrixAutoUpdate=c.matrixAutoUpdate;s.matrix.copy(c.matrix);if(c.matrixAutoUpdate){s.position.copy(c.position)}s.scale.setScalar(1.08);if(!c.matrixAutoUpdate)s.matrix.multiply(new THREE.Matrix4().makeScale(1.08,1.08,1.08));g.add(s)}
  return {g,m,shell}}
 M.war_blink=(court,opts)=>{S('whoosh',1);run(court,opts,5.4,st=>{const {P,keep,r}=st;
  const ghosts=[],streaks=[];const lamp=K.pl?K.pl(P.a,0,26):null;let last=st.f.clone().setY(1),fin=null,cr=null;
  const pts=[0,1,2,3,4].map(i=>{const a=i/5*PI*2+rand(-.3,.3)+1,d=rand(3.5,5.5);return V(r.x+cos(a)*d,rand(1.5,4.2),r.z+sin(a)*d)});
  function streak(a,b,col,life=.35,w=.35){const m=keep(new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,12,1,true),glow(col,.9,THREE.DoubleSide)));const d=V().subVectors(b,a);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());m.scale.set(w,d.length(),w);streaks.push({m,born:st.t,life,w})}
  function appear(at,face,big=1){const G=ghostOf(st.who,P.a);keep(G.g);G.g.position.copy(at).add(V(0,-1,0));G.g.rotation.y=face;if(st.who){G.g.rotation.copy(st.who.group.rotation);G.g.rotation.y=face}ghosts.push({...G,born:st.t});
   streak(last,at,P.c,.3,.12*big);streak(last,at,P.a,.4,.32*big);last=at.clone();
   flash(hex(P.c),.25,.2);ring(at,hex(P.c),{max:4*big,flat:false,dur:.35,w:.12});ring(at,hex(P.a),{max:7*big,flat:false,dur:.55,w:.06,delay:.04});
   burst(at,[hex(P.c),hex(P.a),'#ffffff'],{n:70*big,sp:[4,11],t:tex.star,size:.22,life:.7});L(at,hex(P.a),120,20,.3);shake(.25*big);S('slash',.9);S('whoosh',.6)}
  const cue=cues([...pts.map((p,i)=>[.25+i*.42,()=>{appear(p,rand(0,PI*2))}]),
   [2.6,()=>{fin=V(r.x,15,r.z);appear(fin,0,1.3)}],
   [3.0,()=>{const g=V(r.x,0,r.z);streak(fin,g.clone().setY(.5),P.c,.4,.25);streak(fin,g.clone().setY(.5),P.a,.5,.7);cr=craterAt(keep,g,11,P.a);flash(hex(P.c),.8,.5);shake(1.2);pillar?.(g,hex(P.a),{h:36,r:1.4,dur:1.1,o:.7});
     ring(V(g.x,.08,g.z),'#ffffff',{max:9,dur:.45,w:.15});ring(V(g.x,.08,g.z),hex(P.a),{max:18,dur:1,w:.1,delay:.05});burst(V(g.x,.5,g.z),[hex(P.c),hex(P.a),'#ffffff'],{n:260,sp:[6,16],t:tex.star,size:.28,life:1.1,up:4});dust(g,50,2);st.knock(g,12,'launch');S('boom',1.2);S('slam');
     for(let i=0;i<4;i++){const a=rand(0,PI*2),d=rand(3,8);setTimeout(()=>{try{bolt?.(V(g.x+cos(a)*d,0,g.z+sin(a)*d),{color:i%2?P.a:P.c,height:30,quiet:i>0})}catch{}},i*70)}}]]);
  return {tick(s){const {t,dt}=s;cue(t);
   for(const g of ghosts){const e=t-g.born,a=Math.max(0,1-e/.75);g.m.opacity=.85*a;g.shell.opacity=.35*a;g.g.visible=a>0;g.g.scale.setScalar(1+e*.15)}
   for(const k of streaks){const e=(t-k.born)/k.life,a=Math.max(0,1-e);k.m.material.opacity=.9*a;k.m.scale.x=k.m.scale.z=k.w*a+.001;k.m.visible=a>0}
   if(cr){const k=t-3;cr.d.material.opacity=Math.min(.95,k*8)*(1-sm((t-4.6)/.8));cr.g.material.opacity=Math.max(0,1-k*.6)}
   s.dim=t<3?Math.min(.5,t*.5):Math.max(0,.5-(t-3)*.25);
   if(lamp){lamp.userData.busy=performance.now();lamp.position.copy(last);lamp.intensity=40}},end(){K.freeL?.(lamp)}}})};

 // =========================================================================================
 // LIMIT BREAK
 // =========================================================================================
 M.war_limit=(court,opts)=>{S('rumble',3,1);S('charge',1.6,.9);run(court,opts,8.4,st=>{const {P,keep}=st,f0=st.f.clone();
  const A=aura(P);keep(A.g);const arc=arcs(6,P.a);keep(arc);const rocks=rockField(keep,22,f0,2,6.5,st.clear);const lamp=K.pl?K.pl(P.a,0,40):null;let cr=null,stage=0,stT=0,arcT=0,thrown=false,pulse=0;
  // the final pillar: a tall aura column that reaches the clouds
  const col=aura(P);keep(col.g);col.H=60;col.R=3;col.set(0,0,1);
  const domeM=new THREE.ShaderMaterial({uniforms:{uC:{value:new THREE.Color(P.a)},uA:{value:0}},vertexShader:`varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform vec3 uC;uniform float uA;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(vN,vV)),2.);gl_FragColor=vec4(uC*(.55+f*.8),(f*.7+.03)*uA);}`,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false});
  const dome=keep(new THREE.Mesh(new THREE.SphereGeometry(1,48,24),domeM));dome.visible=false;dome.frustumCulled=false;let domeT=-1;
  const up=(n,c1,c2,c3)=>{stage=n;stT=st.t;A.colors(c1,c2,c3);const f=st.f;flash(hex(c3),.35+n*.15,.45);shake(.4+n*.3);ring(V(f.x,.08,f.z),hex(c1),{max:8+n*6,dur:.6+n*.2,w:.1});ring(V(f.x,1.3,f.z),hex(c3),{max:4+n*3,flat:false,dur:.45,w:.08});
   burst(V(f.x,1,f.z),[hex(c3),hex(c1),'#ffffff'],{n:120+n*90,sp:[4+n*2,10+n*4],t:tex.star,size:.24,life:1,up:2});dust(f,20+n*20,1+n);st.knock(f,4+n*3,n===3?'launch':'stumble');S('boom',.6+n*.25);if(n>1)S('roar',.8,.6+n*.1)};
  const cue=cues([[.35,()=>up(1,P.b,P.b,P.a)],[2.3,()=>{up(2,P.a,P.b,P.c);cr=craterAt(keep,st.f,10,P.a)}],
   [4.4,()=>{up(3,P.c,P.a,0xffffff);thrown=true;const f=st.f;pillar?.(V(f.x,0,f.z),hex(P.a),{h:60,r:2.2,dur:2.4,o:.5});for(let i=0;i<6;i++){const a=i/6*PI*2+rand(-.3,.3),d=rand(5,11);setTimeout(()=>{try{bolt?.(V(f.x+cos(a)*d,0,f.z+sin(a)*d),{color:i%2?P.a:P.c,height:40,quiet:i>0})}catch{}},i*90)}}],
   [6.7,()=>{domeT=st.t;dome.visible=true;flash(hex(P.c),.9,.6);shake(1.3);S('boom',1.3);const f=st.f;ring(V(f.x,.08,f.z),'#ffffff',{max:20,dur:.7,w:.14});ring(V(f.x,.08,f.z),hex(P.a),{max:30,dur:1.3,w:.1,delay:.06});st.knock(f,18,'launch')}],
   ...[2.8,3.3,3.8,5.0,5.5,6.0].map(t=>[t,()=>{pulse=1}])]);
  return {tick(s){const {t,dt,f}=s;cue(t);pulse=Math.max(0,pulse-dt*3);const e=t-stT,pop=Math.exp(-e*5)*.3;
   const fade=t>7?Math.max(0,1-(t-7)/1.2):1,sc=[.65,.8,1.15,1.6][stage]+pop+pulse*.06;A.g.position.set(f.x,0,f.z);A.set(t,(stage?1:t*2)*fade*(1+pulse*.2),sc);
   const cs=stage===3?sm(e/.5)*fade:0;col.g.position.set(f.x,0,f.z);col.set(t*.6,cs*.55,1);
   arcT-=dt;if(arcT<=0){arcT=.055;arc.userData.regen(V(f.x,0,f.z),.5*sc,2.2*sc,stage>=2&&t<7.2?1:0)}
   rocksTick(rocks,f0,dt,t,sm(t/1.5),stage>=2?2.2:stage?.8:0,thrown);if(thrown)thrown=false;
   if(cr){cr.d.material.opacity=Math.min(.95,(t-2.3)*6)*(1-sm((t-7.4)/1));cr.g.material.opacity=(stage===3?.9:.5+pulse*.4)*(1-sm((t-7)/1.2))}
   if(domeT>=0){const k=t-domeT;dome.position.set(f.x,0,f.z);dome.scale.setScalar(1+eo(k/1.1)*18);domeM.uniforms.uA.value=Math.max(0,1-k/1.1);dome.visible=k<1.15}
   s.dim=[.25,.35,.55,.8][stage]*fade;if(stage===3&&t<6.8&&Math.random()<dt*14)shake(.15);
   if(stage)embers(f,P,1.4*sc,dt,30+stage*20);
   if(lamp){lamp.userData.busy=performance.now();lamp.position.set(f.x,1.5,f.z);lamp.intensity=(30+stage*40+pulse*40)*fade}},end(){K.freeL?.(lamp)}}})};

 // =========================================================================================
 // DESTROYER: the world goes black, a glitter comet spirals up into the sky and bursts, then a giant neon
 // pillar slams down on the hoop, lights the floor and slowly burns down to a thin laser before it goes out
 // =========================================================================================
 M.war_destroyer=(court,opts)=>{S('charge',1.4,1);S('whoosh',1);run(court,{...opts,list:DESTROYER_PAL},8.6,st=>{const {P,keep,r}=st;
  const sky=keep(new THREE.Mesh(new THREE.SphereGeometry(372,32,16),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false})));sky.frustumCulled=false;sky.renderOrder=-4;
  const head=keep(sprite(P.c,0)),head2=keep(sprite(P.a,0)),star=keep(sprite(P.a,0,tex.star)),flare=keep(sprite(P.c,0));
  // the pillar: neon shading, yellow-hot where it faces you, green at the edges; a soft green halo round it
  const pM=new THREE.ShaderMaterial({uniforms:{uA:{value:0},uC:{value:new THREE.Color(P.c)},uE:{value:new THREE.Color(P.a)},uT:{value:0}},transparent:true,depthWrite:false,toneMapped:false,side:THREE.DoubleSide,
   vertexShader:`varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform float uA,uT;uniform vec3 uC,uE;varying vec3 vN;varying vec3 vV;varying vec2 vUv;void main(){float f=abs(dot(normalize(vN),normalize(vV)));float k=smoothstep(.25,.9,f);
    float flick=.94+.06*sin(vUv.y*180.-uT*40.);vec3 col=mix(uE,uC,k)*flick*1.25;gl_FragColor=vec4(col,uA*(.82+.18*k));}`});
  const pillarG=new THREE.CylinderGeometry(1,1,1,48,1,true);pillarG.translate(0,.5,0);const pillar=keep(new THREE.Mesh(pillarG,pM));pillar.frustumCulled=false;pillar.renderOrder=6;pillar.visible=false;
  const halo=keep(new THREE.Mesh(pillarG,glow(P.a,0,THREE.DoubleSide)));halo.frustumCulled=false;halo.visible=false;
  const floor=keep(flatM(new THREE.PlaneGeometry(1,1),glow(P.a,0,THREE.FrontSide,tex.soft))),floor2=keep(flatM(new THREE.PlaneGeometry(1,1),glow(P.c,0,THREE.FrontSide,tex.soft)));
  const base=keep(flatM(new THREE.RingGeometry(.92,1,72),glow(P.c,0,THREE.DoubleSide)));
  const lamp=K.pl?K.pl(P.a,0,60):null;
  const T0=1.85,HGT=150,R0=5.6,G=V(r.x,0,r.z),hp=V(),last=V();let comet=0,slam=false,hum=false;
  const cue=cues([[1.6,()=>{flare.position.copy(hp);burst(hp,[hex(P.a),hex(P.c),'#ffffff'],{n:260,sp:[4,14],t:tex.star,size:.4,life:1.1,g:-3});S('crack',1)}],
   [T0,()=>{slam=true;flash(hex(P.a),.95,.7);shake(1.4);S('boom',1.4);S('thunder');ring(V(G.x,.08,G.z),hex(P.c),{max:16,dur:.6,w:.14});ring(V(G.x,.08,G.z),hex(P.a),{max:30,dur:1.3,w:.1,delay:.05});
     burst(V(G.x,.6,G.z),[hex(P.a),hex(P.c),'#ffffff'],{n:320,sp:[8,20],t:tex.star,size:.32,life:1.2,up:3});st.knock(G,14,'launch')}],
   [T0+.25,()=>{if(!hum){hum=true;S('beam',5.6,.9)}}]]);
  return {tick(s){const {t,dt,f}=s;cue(t);
   // black out: in fast, held through the pillar, back as it burns out
   const out=t<.45?sm(t/.45):t<7.2?1:Math.max(0,1-(t-7.2)/1.3);sky.material.opacity=.98*out;s.dim=out;
   // the glitter comet: spirals up from the scorer and leaves a thick sparkle trail
   if(t<1.6){const k=Math.max(0,(t-.2)/1.4),y=1.2+Math.pow(k,1.6)*30,w=7,rr=1.3+k*2.2;hp.set(f.x+cos(t*w)*rr,y,f.z+sin(t*w)*rr);comet=t>.2?1:0;
    const n=Math.round(dt*1700);if(comet&&n>0){const a=last.lengthSq()?last.clone():hp.clone();particles({count:n,life:1.5,size:.42,gravity:-1.2,drag:.95,tex:tex.star,make:(i,p,v,c)=>{p.copy(a).lerp(hp,Math.random()).add(V(rand(-.35,.35),rand(-.35,.35),rand(-.35,.35)));v.set(rand(-.6,.6),rand(-.4,.6),rand(-.6,.6));c.set(Math.random()<.65?hex(P.a):Math.random()<.6?hex(P.c):'#ffffff')}})}
    last.copy(hp)}else comet=Math.max(0,comet-dt*6);
   head.position.copy(hp);head2.position.copy(hp);head.scale.setScalar(1);head2.scale.setScalar(2.2);head.material.opacity=comet;head2.material.opacity=comet*.8;
   const fl=t>1.6?Math.max(0,1-(t-1.6)/.5):0;flare.scale.setScalar(4+fl*10);flare.material.opacity=fl;star.position.copy(hp);star.scale.setScalar(2+fl*14);star.material.opacity=fl;star.material.rotation+=dt*2;
   // the pillar: drops out of the sky in a blink, then slowly thins down to a laser line
   if(t>=T0){const e=t-T0,drop=eo(e/.12),thin=Math.pow(1-sm((e-.5)/5.6),1.35),R=Math.max(.06,R0*thin+(e<.5?(.5-e)*1.4:0)),end=t>7.6?Math.max(0,1-(t-7.6)/.5):1;
    pillar.visible=halo.visible=end>0;const bottom=HGT*(1-drop);pillar.position.set(G.x,bottom,G.z);pillar.scale.set(R,HGT,R);halo.position.copy(pillar.position);halo.scale.set(R*1.5+.3,HGT,R*1.5+.3);
    pM.uniforms.uA.value=end;pM.uniforms.uT.value=t;halo.material.opacity=.32*end;
    const gl=drop*end;floor.position.set(G.x,.05,G.z);floor.scale.setScalar(R*7+3);floor.material.opacity=.95*gl;floor2.position.set(G.x,.06,G.z);floor2.scale.setScalar(R*3+1);floor2.material.opacity=.9*gl;
    base.position.set(G.x,.07,G.z);base.scale.setScalar(R*1.08);base.material.opacity=gl*(.7+.3*sin(t*30));
    if(Math.random()<dt*(20+R*12))motes(2,1.6,.28,i=>i?hex(P.a):hex(P.c),p=>{const a=rand(0,PI*2),d=R+rand(.2,2.5);p.set(G.x+cos(a)*d,rand(0,2),G.z+sin(a)*d)},v=>v.set(0,rand(1.5,4),0),-1);
    if(e<3&&Math.random()<dt*10)shake(.1);
    if(lamp){lamp.userData.busy=performance.now();lamp.position.set(G.x,3,G.z);lamp.intensity=(18+R*6)*gl}}
   else if(lamp){lamp.userData.busy=performance.now();lamp.position.copy(hp);lamp.intensity=comet*30}},end(){K.freeL?.(lamp)}}})};

 return {makers:M}}
