// Secret effects, part 3: three more set pieces on their own original rage beats (audio.mjs rageSong), on the same
// clock as part 2: 0-1.2 charge, 1.2-6.0 the lead, 6.0-6.8 the hush, 6.8 THE DROP (impact frames), 12.4 out.
//   Black Halo     - an obsidian crown of spikes comes down out of a red eclipse; each lead note lights a gem. In the
//                    hush it turns to face you, on the drop it slams round the scorer and throws red lightning
//   Event Horizon  - a black hole with a glowing accretion disk pulls chunks of the court up into it, implodes in the
//                    hush, then the drop blows a shock dome out and fires jets out of both poles
//   Shock Totem    - a floating crystal totem rises out of a glowing hex grid and arcs lightning to the floor on every
//                    note; on the drop it slams together and chains lightning to every player nearby
// Shared: impact frames (single inverted black-and-white frames with manga focus lines) and fresnel shock domes.
// Song slots like part 2: /src/hoops/audio/<halo|horizon|totem>.mp3 plays instead of the built-in beat.
import {tier} from './perf.mjs?v=10';
export function secretMakers3(K,renderer,sfx,base){
 const {THREE,V,rand,particles,flash,shake,add,remove,nearPlayers,body,scene,camera,tex,ring,L,S,bolt}=K;
 const {stage,kit}=base,{canvas,glow,sprite,mesh,flatM,spark,motes,skyDome,cl,sm,eo}=kit;
 const PI=Math.PI,sin=Math.sin,cos=Math.cos,M={},Y=V(0,1,0);

 // ---------- impact frames ----------
 let LINES=null;
 function focusLines(){if(LINES)return LINES;const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d'),m=512;
  for(let i=0;i<240;i++){const a=rand(0,PI*2),w=rand(.003,.02),r0=rand(290,470);g.fillStyle=`rgba(0,0,0,${rand(.55,.95)})`;g.beginPath();g.moveTo(m+cos(a)*r0,m+sin(a)*r0);g.lineTo(m+cos(a-w)*780,m+sin(a-w)*780);g.lineTo(m+cos(a+w)*780,m+sin(a+w)*780);g.closePath();g.fill()}
  return LINES=c.toDataURL()}
 // seq: [kind, ms] - 'inv' inverted black and white, 'bw' hard black and white tinted, '' a normal frame in between
 function impact(seq=[['inv',70],['',40],['bw',70]],tint='rgba(255,255,255,0)'){let at=0;
  for(const [k,ms] of seq){const t0=at;at+=ms;if(!k)continue;
   setTimeout(()=>{const d=document.createElement('div'),f=k==='inv'?'grayscale(1) invert(1) contrast(8)':'grayscale(1) contrast(9) brightness(1.15)';
    if(tier()!=='high'){d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;'+(k==='inv'?'background:#fff;mix-blend-mode:difference':'background:#808080;mix-blend-mode:color');document.body.appendChild(d);setTimeout(()=>d.remove(),ms);return}
    d.style.cssText=`position:fixed;inset:0;pointer-events:none;z-index:60;backdrop-filter:${f};-webkit-backdrop-filter:${f};background:url(${focusLines()}) center/cover no-repeat`+(k==='bw'?`;box-shadow:inset 0 0 0 100vmax ${tint}`:'');
    document.body.appendChild(d);setTimeout(()=>d.remove(),ms)},t0)}}

 // ---------- shock domes: a fresnel bubble that blows out and fades ----------
 const FRES={vertexShader:'varying vec3 vN;varying vec3 vV;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform vec3 col;uniform float op;uniform float pw;varying vec3 vN;varying vec3 vV;void main(){float f=pow(1.-abs(dot(vN,vV)),pw);gl_FragColor=vec4(col*(f*1.6+.04)*op,1.);}'};
 const fresM=(col,pw=2.4)=>new THREE.ShaderMaterial({uniforms:{col:{value:new THREE.Color(col)},op:{value:0},pw:{value:pw}},...FRES,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
 function shock(at,col,{max=12,dur=.8,o=1.4,pw=2.4,squash=.6,floor=true}={}){const m=new THREE.Mesh(new THREE.SphereGeometry(1,40,20),fresM(col,pw));m.position.copy(at);m.frustumCulled=false;scene.add(m);
  add(dur,k=>{const e=eo(k),r=.2+e*max;m.scale.set(r,r*squash,r);m.material.uniforms.op.value=o*(1-k)*(1-k)},()=>remove(m));
  if(floor){const c='#'+new THREE.Color(col).getHexString();ring(V(at.x,.08,at.z),'#ffffff',{max:max*.9,dur:dur*.8,w:.05});ring(V(at.x,.08,at.z),c,{max:max*1.15,dur:dur*1.2,w:.12,delay:.04})}}
 // ---------- electric arcs: a jagged glowing line that crackles for a moment ----------
 function arc(a,b,{col=0x7fe8ff,life=.28,amp=.6,w=.6}={}){const len=a.distanceTo(b),n=Math.max(8,Math.min(60,len*3|0)),pos=new Float32Array(n*3),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const lm=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
  const pm=new THREE.PointsMaterial({color:col,map:tex.soft,size:w,transparent:true,opacity:1,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
  const g=new THREE.Group(),line=new THREE.Line(geo,lm),pts=new THREE.Points(geo,pm);line.frustumCulled=pts.frustumCulled=false;g.add(line,pts);scene.add(g);
  const A=a.clone(),B=b.clone();let j=0;
  const jag=()=>{for(let i=0;i<n;i++){const k=i/(n-1),e=(i&&i<n-1)?sin(PI*k)*amp*Math.min(3,len*.14):0;pos[i*3]=A.x+(B.x-A.x)*k+rand(-e,e);pos[i*3+1]=A.y+(B.y-A.y)*k+rand(-e,e);pos[i*3+2]=A.z+(B.z-A.z)*k+rand(-e,e)}geo.attributes.position.needsUpdate=true};jag();
  add(life,k=>{if(++j%2===0)jag();lm.opacity=pm.opacity=1-k*k},()=>remove(g))}
 // ---------- floor cracks, tinted by the material ----------
 let CRK=null;
 function crackTex(){return CRK||=canvas(512,512,(g,w)=>{const c=w/2;g.strokeStyle='#ffffff';g.shadowColor='#ffffff';g.shadowBlur=9;g.lineCap='round';
  const br=(x,y,a,len,lw)=>{if(len<12||lw<.6)return;g.lineWidth=lw;g.beginPath();g.moveTo(x,y);let px=x,py=y;const n=4+(Math.random()*4|0);for(let i=0;i<n;i++){a+=rand(-.5,.5);px+=cos(a)*len/n;py+=sin(a)*len/n;g.lineTo(px,py)}g.stroke();
   if(Math.random()<.7)br(px,py,a+rand(-.9,.9),len*.6,lw*.7);br(px,py,a+rand(-.3,.3),len*.68,lw*.75)};
  for(let i=0;i<12;i++)br(c,c,i/12*PI*2+rand(-.2,.2),rand(110,190),rand(4,6.5));
  const gr=g.createRadialGradient(c,c,0,c,c,80);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)})}
 // where a hero piece hangs: above and in front of the scorer, kept on screen
 const heroAt=(st,out,fwd,h,top=.42)=>{out.set(st.f.x,h,st.f.z).addScaledVector(st.camF,fwd);const c=st.cap(out,top);out.y=Math.min(h,Math.max(st.f.y+3,c));return out};
 const inflow=(to,rMin,rMax,life,cols,yr=1.5,size=.2)=>particles({count:1,life,size,gravity:0,drag:1,tex:tex.star,make:(i,p,v,c)=>{const an=rand(0,PI*2),d=rand(rMin,rMax);p.set(to.x+cos(an)*d,to.y+rand(-yr,yr),to.z+sin(an)*d);v.subVectors(to,p).multiplyScalar(1/life);c.set(cols[(Math.random()*cols.length)|0])}});
 const face=(o,from)=>{if(camera)o.lookAt(camera.position);else o.lookAt(from.x,from.y,from.z+1)};

 // =====================================================================================================
 // BLACK HALO
 // =====================================================================================================
 let SKYH=null,ECL=null;
 function haloSky(){return SKYH||=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#020001');gr.addColorStop(.38,'#0d0204');gr.addColorStop(.48,'#3a0508');gr.addColorStop(.505,'#ff2a3a');gr.addColorStop(.53,'#1a0204');gr.addColorStop(1,'#000000');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<40;i++){const x=rand(0,w),y=rand(h*.15,h*.48),r=rand(40,150),c=g.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,`rgba(140,0,20,${rand(.06,.16)})`);c.addColorStop(1,'rgba(140,0,20,0)');g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2)}
  for(let i=0;i<600;i++){g.fillStyle=`rgba(255,${rand(150,230)|0},${rand(150,230)|0},${rand(.1,.7)})`;g.fillRect(rand(0,w),rand(0,h*.47),1,1)}})}
 function eclipseTex(){return ECL||=canvas(512,512,(g,w)=>{const c=w/2;const co=g.createRadialGradient(c,c,60,c,c,250);co.addColorStop(0,'rgba(255,90,100,1)');co.addColorStop(.12,'rgba(255,40,60,.9)');co.addColorStop(.4,'rgba(200,0,30,.3)');co.addColorStop(1,'rgba(120,0,20,0)');g.fillStyle=co;g.fillRect(0,0,w,w);
  g.strokeStyle='rgba(255,200,200,.5)';g.lineWidth=2;for(let i=0;i<60;i++){const a=rand(0,PI*2),r=rand(70,90),l=rand(20,90);g.beginPath();g.moveTo(c+cos(a)*r,c+sin(a)*r);g.lineTo(c+cos(a)*(r+l),c+sin(a)*(r+l));g.stroke()}
  g.fillStyle='#000';g.beginPath();g.arc(c,c,64,0,PI*2);g.fill()})}
 function crown(){const g=new THREE.Group(),obs=new THREE.MeshStandardMaterial({color:0x0d0a0c,metalness:.92,roughness:.16,emissive:0x5a0010,emissiveIntensity:1.8});
  mesh(new THREE.TorusGeometry(3,.2,14,96),obs,g).rotation.x=PI/2;
  mesh(new THREE.TorusGeometry(3.02,.08,8,96),obs,g,0,.44,0).rotation.x=PI/2;
  mesh(new THREE.TorusGeometry(3.02,.08,8,96),obs,g,0,-.2,0).rotation.x=PI/2;
  const line=new THREE.Mesh(new THREE.TorusGeometry(3.04,.045,8,160),glow(0xff2a3a,.9));line.rotation.x=PI/2;line.position.y=.22;g.add(line);
  const N=12,sg=new THREE.ConeGeometry(.24,1,6);sg.translate(0,.5,0);const spikes=[],gems=[];
  for(let i=0;i<N;i++){const a=i/N*PI*2,h=i%2?1.25:2.5,lean=.22;
   const s=mesh(sg,obs,g,cos(a)*3,.3,sin(a)*3);s.scale.set(1,h,1);s.rotation.set(sin(a)*lean,0,-cos(a)*lean);s.userData.h=h;spikes.push(s);
   const gm=new THREE.MeshStandardMaterial({color:0x220004,emissive:0xff2a3a,emissiveIntensity:.3,metalness:.3,roughness:.1});
   const gem=mesh(new THREE.OctahedronGeometry(.22,0),gm,g,cos(a)*3.23,.1,sin(a)*3.23);gem.scale.set(.8,1.3,.8);gem.rotation.y=-a;gems.push(gem)}
  const core=flatM(new THREE.CircleGeometry(2.9,64),glow(0xff2a3a,0,THREE.DoubleSide,tex.soft));core.position.y=.22;g.add(core);
  return {g,spikes,gems,line,core,obs}}
 M.secret_halo=court=>stage(court,'halo',st=>{
  const {keep}=st,RED=0xff2a3a;
  const sky=skyDome(haloSky(),keep);
  const ecl=keep(sprite(0xffffff,0,eclipseTex()));ecl.material.blending=THREE.NormalBlending;
  const C=crown();keep(C.g);C.g.visible=false;
  const cracks=keep(flatM(new THREE.PlaneGeometry(20,20),glow(RED,0,THREE.FrontSide,crackTex())));
  const aura=keep(sprite(RED,0)),backGlow=keep(sprite(RED,0));const lamp=K.pl?K.pl(RED,0,26):null;
  const pos=V(),tgt=V(),q=new THREE.Quaternion(),qUp=new THREE.Quaternion(),qT=new THREE.Quaternion(),toCam=V();let tilt=0;
  const gemL=new Array(12).fill(0);let gi=0,spin=0,spinV=.5,slam=0,slamT=-9,crk=0,up=0,leaveY=0;
  S('charge',1,1.2);
  return {
   hit(k,t,a){const f=st.f;
    if(k==='lead'){const i=gi++%12;gemL[i]=1;if(C.g.visible)spark(C.gems[i].getWorldPosition(V()),['#ffffff','#ff5a66'],10,.35,{g:-2})}
    else if(k==='beat'){ring(pos.clone(),'#ff2a3a',{max:4.5,flat:false,dur:.4,w:.05,o:.7})}
    else if(k==='hush'){S('hiss',.7);flash('#000000',.35,.4)}
    else if(k==='drop'){impact([['inv',70],['',35],['bw',70],['',30],['inv',40]],'rgba(255,0,40,.38)');
     setTimeout(()=>{slamT=st.t;flash('#ff5a66',.75,.6);shake(1);crk=1;S('boom',1.2);S('crack',1);
      shock(V(f.x,.1,f.z),RED,{max:20,dur:1,o:1.6});shock(V(f.x,1.2,f.z),0xffffff,{max:9,dur:.5,o:1.2,squash:.9,floor:false});
      spark(V(f.x,.4,f.z),['#ffffff','#ff2a3a','#ff8a94'],320,1.3,{up:6});L(V(f.x,1,f.z),'#ff2a3a',260,40,.7);st.knock(f,12,'launch');
      for(let i=0;i<8;i++){const an=i/8*PI*2+rand(-.2,.2),d=rand(5,9);setTimeout(()=>{try{bolt?.(V(f.x+cos(an)*d,0,f.z+sin(an)*d),{color:RED,height:36,quiet:i>0})}catch{}},i*55)}},120)}
    else if(k==='kick'){const p=C.g.position;spinV+=2.5;for(let i=0;i<2;i++){const s=C.spikes[(rand(0,6)|0)*2],tip=s.localToWorld(V(0,1,0)),an=rand(0,PI*2),d=rand(3,7);arc(tip,V(f.x+cos(an)*d,.05,f.z+sin(an)*d),{col:RED,w:.42});spark(V(f.x+cos(an)*d,.1,f.z+sin(an)*d),['#ffffff','#ff2a3a'],24,.5,{up:3})}
     shock(V(p.x,p.y,p.z),RED,{max:6,dur:.45,o:.9,squash:.35,floor:false});S('zap',.5)}
    else if(k==='snare'){impact([['inv',45]]);for(let i=0;i<12;i++)gemL[i]=1;ring(V(f.x,.08,f.z),'#ff2a3a',{max:13,dur:.6,w:.1})}
    else if(k==='roll'){gi=0}
    else if(k==='out'){S('whoosh',1);ring(C.g.position.clone(),'#ffffff',{max:8,flat:false,dur:.5,w:.06})}},
   tick(s){const {t,dt,f}=s;
    s.dim=s.hush?.99:s.dropped?.95-.15*s.flare:Math.min(.94,t*.45);
    sky.material.opacity=Math.min(.97,t/1.6)*(1-s.leave);
    ecl.position.set(f.x,60,f.z).addScaledVector(s.camF,150);ecl.scale.setScalar(70*(1+.04*s.pump));ecl.material.opacity=Math.min(1,Math.max(0,(t-.6)/1.5))*(1-s.leave);
    // the charge: red embers spiral into the scorer
    aura.position.set(f.x,f.y+1.1,f.z);aura.scale.setScalar(3.5+s.pump);aura.material.opacity=(t<1.4?Math.min(1,t)*.7:.25+.25*s.pump)*(1-s.leave);
    if(t<1.4&&Math.random()<dt*60)inflow(V(f.x,f.y+1.1,f.z),2,3.4,.6,['#ff2a3a','#ffb0b8'],1.2,.24);
    // where the crown goes: hero spot over the scorer, slammed round them on the drop, then a halo over their head
    C.g.visible=t>.8;const sl=s.dropped?st.t-slamT:-1,slamming=sl>=0&&sl<.75;
    heroAt(s,tgt,sl>=.75?7:9,sl>=.75?5.4:6.2,.66);tgt.y+=sin(t*1.7)*.2;const desc=eo((t-.8)/2.2);tgt.y+=(1-desc)*36;
    if(slamming)tgt.set(f.x,.35,f.z).addScaledVector(s.camF,3.6);
    if(s.out){leaveY+=dt*(6+leaveY*3);tgt.y+=leaveY}
    pos.lerp(tgt,Math.min(1,dt*(sl>=0&&sl<.2?40:sl>=.75?2.5:5)));C.g.position.copy(pos);
    // spin; in the hush it turns to face the camera and shivers
    spinV+=((s.hush?0:s.dropped?2.2:.7)-spinV)*Math.min(1,dt*2);spin+=dt*spinV;
    up+=((s.hush?1:0)-up)*Math.min(1,dt*5);
    tilt+=((slamming?0:.5)-tilt)*Math.min(1,dt*4);qT.setFromAxisAngle(s.camR,-tilt);qUp.setFromAxisAngle(Y,spin).premultiply(qT);
    if(up>.001&&camera){toCam.subVectors(camera.position,pos).normalize();q.setFromUnitVectors(Y,toCam).multiply(qT.setFromAxisAngle(Y,spin));C.g.quaternion.copy(qUp).slerp(q,up)}else C.g.quaternion.copy(qUp);
    if(s.hush)C.g.position.add(V(rand(-.05,.05),rand(-.05,.05),rand(-.05,.05)));
    const sc=Math.max(.01,eo((t-.8)/.8))*(slamming?1.25:1)*(1+.06*s.pump);C.g.scale.setScalar(sc);
    // gems light on the lead; the spikes stretch on the kicks
    for(let i=0;i<12;i++){gemL[i]=Math.max(0,gemL[i]-dt*1.6);C.gems[i].material.emissiveIntensity=s.hush?(Math.random()<.2?3:.1):.4+gemL[i]*5+s.flare*2}
    for(const sp of C.spikes){sp.scale.y=sp.userData.h*(1+.35*s.pump+.3*s.flare)}
    C.obs.emissiveIntensity=1.8+s.pump*3+s.flare*4;
    backGlow.position.copy(pos);backGlow.scale.setScalar(sc*11*(1+.12*s.pump));backGlow.material.opacity=C.g.visible&&!(sl>=0&&sl<.75)?(s.hush?.35:.55+.3*s.pump)*(1-s.leave):0;C.line.material.opacity=s.hush?.25:.7+.3*s.pump;C.core.material.opacity=(s.dropped?.25+.35*s.pump:.08)*(1-s.leave);
    crk=Math.max(0,crk-dt*.18);cracks.position.set(f.x,.07,f.z);cracks.material.opacity=Math.min(1,crk*1.3)*(.8+.2*sin(t*24))*(1-s.leave);
    if(lamp){lamp.userData.busy=performance.now();lamp.position.set(pos.x,pos.y+1,pos.z);lamp.intensity=(s.hush?5:30+s.pump*60+s.flare*80)*(1-s.leave)}
    if(s.dropped&&!s.out&&Math.random()<dt*24)motes(1,1.4,.22,Math.random()<.5?'#ff2a3a':'#ffd0d4',p=>{const an=rand(0,PI*2),d=rand(2.6,3.4);p.set(pos.x+cos(an)*d,pos.y,pos.z+sin(an)*d)},v=>v.set(0,rand(-2,-.5),0),-2)},
   end(){K.freeL?.(lamp)}}});

 // =====================================================================================================
 // EVENT HORIZON
 // =====================================================================================================
 let SPACE=null;
 function spaceSky(){return SPACE||=canvas(1024,512,(g,w,h)=>{g.fillStyle='#010104';g.fillRect(0,0,w,h);
  for(let i=0;i<50;i++){const x=rand(0,w),y=rand(h*.05,h*.6),r=rand(40,170),c=g.createRadialGradient(x,y,0,x,y,r);const col=[[255,140,60],[90,120,255],[200,90,255]][i%3];c.addColorStop(0,`rgba(${col},${rand(.04,.12)})`);c.addColorStop(1,`rgba(${col},0)`);g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2)}
  for(let i=0;i<1800;i++){g.fillStyle=`rgba(255,${rand(220,255)|0},${rand(200,255)|0},${rand(.15,1)})`;const z=Math.random()<.05?2:1;g.fillRect(rand(0,w),rand(0,h*.56),z,z)}
  const gr=g.createLinearGradient(0,h*.47,0,h*.56);gr.addColorStop(0,'rgba(255,140,60,0)');gr.addColorStop(.6,'rgba(255,140,60,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,h*.47,w,h*.09)})}
 const DISK={vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float t;uniform float op;uniform float r0;uniform float r1;uniform float dop;uniform vec3 hot;uniform vec3 warm;varying vec2 vP;
  void main(){float r=length(vP),a=atan(vP.y,vP.x),k=clamp((r-r0)/(r1-r0),0.,1.);
   float sw=a*2.+t*2.2-5.*log(r);float bands=.55+.45*sin(sw*3.)*sin(sw*7.+r*2.3)+.25*sin(a*9.-t*5.+r*4.);
   float heat=pow(1.-k,2.);vec3 c=mix(warm,hot,heat)*(.45+.55*bands)*(heat*2.4+.12);
   float edge=smoothstep(0.,.06,k)*smoothstep(1.,.55,k);float d=.55+.6*max(0.,cos(a-dop));
   gl_FragColor=vec4(c*edge*d*op,1.);}`};
 const diskM=(r0,r1)=>new THREE.ShaderMaterial({uniforms:{t:{value:0},op:{value:0},r0:{value:r0},r1:{value:r1},dop:{value:2.2},hot:{value:new THREE.Color(0xfff4dc)},warm:{value:new THREE.Color(0xff7a1a)}},...DISK,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
 function jetGeo(){const g=new THREE.CylinderGeometry(1.4,.25,1,32,1,true);g.translate(0,.5,0);const p=g.attributes.position,c=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const k=Math.pow(1-p.getY(i),1.8)*.95+.05;c[i*3]=c[i*3+1]=c[i*3+2]=k}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g}
 M.secret_horizon=court=>stage(court,'horizon',st=>{
  const {keep}=st,ORA=0xff7a1a,BLUE=0x7fa8ff,RH=1.35,R0=1.7,R1=5.6;
  const sky=skyDome(spaceSky(),keep);
  const G=keep(new THREE.Group());G.visible=false;
  const hole=new THREE.Mesh(new THREE.SphereGeometry(RH,48,24),new THREE.MeshBasicMaterial({color:0x000000,fog:false}));G.add(hole);
  const disk=new THREE.Mesh(new THREE.RingGeometry(R0,R1,160,4),diskM(R0,R1)),lens=new THREE.Mesh(new THREE.RingGeometry(RH*1.05,R1*.62,128,2),diskM(RH*1.05,R1*.62));keep(disk);keep(lens);
  const photon=keep(new THREE.Mesh(new THREE.TorusGeometry(RH*1.06,.035,8,128),glow(0xffe2b0,0)));
  const corona=keep(sprite(ORA,0));
  const jets=[1,-1].map(sg=>{const m=new THREE.MeshBasicMaterial({color:BLUE,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side:THREE.DoubleSide,vertexColors:true});
   const j=keep(new THREE.Mesh(jetGeo(),m)),core=keep(new THREE.Mesh(jetGeo(),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side:THREE.DoubleSide,vertexColors:true})));j.frustumCulled=core.frustumCulled=false;return {j,core,sg}});
  // chunks of the court that get pulled up into it during the build
  const rockM=new THREE.MeshStandardMaterial({color:0x3a3d48,roughness:.8,metalness:.1,emissive:0xff6a1a,emissiveIntensity:.15,flatShading:true});
  const rocks=[...Array(16)].map((_,i)=>{const m=keep(new THREE.Mesh(new THREE.DodecahedronGeometry(rand(.18,.42),0),rockM));m.visible=false;m.userData={t0:1.3+i*.28,fw:rand(3,10),sd:rand(-7,7),sp:rand(-3,3)};return m});
  const pos=V(),tgt=V(),tmp=V(),lamp=K.pl?K.pl(ORA,0,30):null;let size=0,spin=0,jet=0,boom=0,coll=0;
  S('rumble',2,.6);
  return {
   hit(k,t){const f=st.f;
    if(k==='lead'){if(st.dropped)spark(pos.clone().add(V(rand(-3,3),rand(-.3,.3),rand(-3,3))),['#ffffff','#ffb060'],8,.3,{g:0})}
    else if(k==='beat'){ring(pos.clone(),'#ffb060',{max:7,flat:false,dur:.5,w:.03,o:.6})}
    else if(k==='hush'){S('charge',1,1.8);flash('#000000',.3,.4)}
    else if(k==='drop'){impact([['inv',80],['',30],['bw',60],['',30],['inv',40]],'rgba(255,120,20,.35)');
     setTimeout(()=>{boom=1;flash('#fff1dc',.85,.7);shake(1.1);S('boom',1.3);S('thunder',.8);
      shock(pos.clone(),0xffd8a0,{max:34,dur:1.3,o:1.6,squash:1,floor:false});shock(V(f.x,.1,f.z),ORA,{max:22,dur:1.1,o:1.2});
      spark(pos.clone(),['#ffffff','#ffd08a','#ff7a1a','#7fa8ff'],380,1.6,{g:0});L(pos.clone(),'#ffb060',300,60,.8);st.knock(f,12,'launch')},110)}
    else if(k==='kick'){jet=Math.max(jet,1.3);shock(pos.clone(),ORA,{max:9,dur:.55,o:.9,squash:.25,floor:false});S('drop',.4)}
    else if(k==='snare'){impact([['inv',40]]);shock(pos.clone(),0xffffff,{max:6,dur:.35,o:1,squash:1,floor:false})}
    else if(k==='out'){S('whoosh',1)}},
   tick(s){const {t,dt,f}=s;
    s.dim=s.hush?.99:s.dropped?.95-.15*s.flare:Math.min(.95,t*.45);
    sky.material.opacity=Math.min(.98,t/1.6)*(1-s.leave);
    // where it hangs; grows in the build, implodes in the hush, blows up on the drop, collapses at the end
    heroAt(s,tgt,9,8.5,.5);pos.lerp(tgt,Math.min(1,dt*3));if(pos.lengthSq()<1e-6||t<.05)pos.copy(tgt);
    boom=Math.max(0,boom-dt*1.5);
    let want=t<.6?0:s.hush?.12:s.dropped?1.25+.25*boom:sm((t-.6)/2.6);if(s.out){coll=Math.min(1,coll+dt*3.2);want*=1-coll}
    size+=(want-size)*Math.min(1,dt*(s.hush?2.5:s.dropped&&boom>.8?14:3));G.visible=size>.01;
    if(s.out&&coll>=1&&!this.popped){this.popped=true;flash('#ffffff',.6,.4);spark(pos.clone(),['#ffffff','#ffd08a','#7fa8ff'],260,1.3,{g:0});shock(pos.clone(),0xffffff,{max:14,dur:.6,o:1.4,squash:1,floor:false})}
    const sz=Math.max(.001,size*(1+.05*s.pump));G.position.copy(pos);G.scale.setScalar(sz);
    spin+=dt*(1.1+s.pump*1.5+(s.hush?-.8:0));
    const op=Math.min(1,size)*(s.hush?.5:1);
    for(const [m,o] of [[disk,1.25],[lens,.75]]){m.position.copy(pos);m.scale.setScalar(sz);m.material.uniforms.t.value=spin;m.material.uniforms.op.value=o*op*(1+.4*s.pump+.6*boom);face(m,pos)}
    disk.rotateX(-1.22);disk.material.uniforms.dop.value=PI;lens.material.uniforms.dop.value=PI;
    photon.position.copy(pos);face(photon,pos);photon.scale.setScalar(sz);photon.material.opacity=op*(.8+.4*s.pump);
    corona.position.copy(pos);corona.scale.setScalar(sz*RH*7*(1+.2*s.pump));corona.material.opacity=op*.55;
    // jets out of the poles after the drop, pumping on the kicks
    jet=Math.max(0,jet-dt*2.5);const jo=s.dropped&&!s.out?Math.min(1,(.55+.45*jet)):Math.max(0,0);
    for(const J of jets){for(const [m,w,o] of [[J.j,1.4,.85],[J.core,.45,1]]){m.position.copy(pos);m.quaternion.setFromUnitVectors(Y,V(0,J.sg,0));m.scale.set(sz*w*(1+.3*jet),sz*(26+10*jet),sz*w*(1+.3*jet));m.material.opacity=jo*o*Math.min(1,size)}}
    // rocks spiral up into it during the build
    for(const r of rocks){const u=r.userData,k=(t-u.t0)/2.4;if(k<0||k>=1||s.dropped){r.visible=false;if(k>=1&&!u.gone&&!s.dropped){u.gone=true;spark(pos.clone(),['#ffd08a','#ffffff'],12,.4,{g:0})}continue}
     r.visible=true;const e=k*k,sw=sin(k*4)*(1-e)*2;tmp.set(f.x,0,f.z).addScaledVector(s.camF,u.fw).addScaledVector(s.camR,u.sd+sw);r.position.lerpVectors(tmp,pos,e);r.position.y+=(1-e)*(.2+k*2.5);
     r.rotation.x+=dt*u.sp;r.rotation.y+=dt*u.sp*.7;r.scale.setScalar(1-e*.7);if(k<.04&&Math.random()<.5)spark(V(tmp.x,.1,tmp.z),['#a8a8b8','#ffb060'],6,.3,{up:2})}
    // matter pouring in
    if(size>.2&&!s.out&&Math.random()<dt*(s.hush?120:50))inflow(pos,6,10,s.hush?.5:1,['#ffb060','#ffb060','#ffffff']);
    if(lamp){lamp.userData.busy=performance.now();lamp.position.copy(pos);lamp.intensity=size*(40+s.pump*50+boom*200)*(1-s.leave)}},
   end(){K.freeL?.(lamp)}}});

 // =====================================================================================================
 // SHOCK TOTEM
 // =====================================================================================================
 let HEX=null;
 function hexTex(){return HEX||=canvas(512,512,(g,w)=>{const c=w/2,R=22,hh=R*Math.sqrt(3);g.strokeStyle='#ffffff';g.shadowColor='#7fe8ff';g.shadowBlur=6;g.lineWidth=2;
  for(let y=-hh;y<w+hh;y+=hh)for(let x=-R*3;x<w+R*3;x+=R*3)for(const [ox,oy] of [[0,0],[R*1.5,hh/2]]){g.beginPath();for(let i=0;i<=6;i++){const a=i/6*PI*2;const px=x+ox+cos(a)*R,py=y+oy+sin(a)*R;i?g.lineTo(px,py):g.moveTo(px,py)}g.stroke()}
  g.globalCompositeOperation='destination-in';const m=g.createRadialGradient(c,c,30,c,c,c);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.7,'rgba(0,0,0,.6)');m.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=m;g.fillRect(0,0,w,w)})}
 let STORM=null;
 function stormSky(){return STORM||=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#02030a');gr.addColorStop(.4,'#0a0e24');gr.addColorStop(.5,'#1c2a5a');gr.addColorStop(.52,'#7fe8ff');gr.addColorStop(.55,'#0a0e20');gr.addColorStop(1,'#010206');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<90;i++){const x=rand(0,w),y=rand(h*.08,h*.48),r=rand(40,150),c=g.createRadialGradient(x,y,0,x,y,r);const col=i%3?[40,60,120]:[110,80,200];c.addColorStop(0,`rgba(${col},${rand(.1,.25)})`);c.addColorStop(1,`rgba(${col},0)`);g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2)}
  for(let i=0;i<300;i++){g.fillStyle=`rgba(200,230,255,${rand(.1,.6)})`;g.fillRect(rand(0,w),rand(0,h*.46),1,1)}})}
 function crystal(h,r){const pts=[[0,-h/2],[r*.75,-h*.32],[r,-h*.12],[r,h*.18],[r*.7,h*.36],[0,h/2]].map(([x,y])=>new THREE.Vector2(x,y));const g=new THREE.LatheGeometry(pts,6);g.computeVertexNormals();return g}
 M.secret_totem=court=>stage(court,'totem',st=>{
  const {keep}=st,CY=0x7fe8ff,VI=0xb07aff;let SC=1;const sky=skyDome(stormSky(),keep);let skyF=0;
  const iceM=new THREE.MeshStandardMaterial({color:0x16365e,metalness:.35,roughness:.12,emissive:0x1a6cff,emissiveIntensity:.3,flatShading:true,transparent:true,opacity:.78,depthWrite:false});
  const edgeM=new THREE.LineBasicMaterial({color:0xbff4ff,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
  const segs=[[1.9,.8,1.3,1],[2.8,1.0,3.75,-1],[1.5,.66,5.85,1]].map(([h,r,y,dir])=>{const g=keep(new THREE.Group());const cg=crystal(h,r),body=new THREE.Mesh(cg,iceM);body.renderOrder=2;g.add(body);
   g.add(new THREE.LineSegments(new THREE.EdgesGeometry(cg,20),edgeM));
   const core=new THREE.Mesh(crystal(h*.78,r*.38),glow(0xdffaff,.8));g.add(core);const cs=sprite(CY,.6);cs.scale.setScalar(h*1.2);g.add(cs);
   const seam=new THREE.Mesh(new THREE.TorusGeometry(r*1.02,.04,6,6),glow(CY,.9));seam.rotation.x=PI/2;g.add(seam);
   g.visible=false;return {g,h0:h,h,r,y,dir,core,seam,cs,flash:0,spin:rand(0,PI)}});
  const grid=keep(flatM(new THREE.PlaneGeometry(26,26),glow(CY,0,THREE.FrontSide,hexTex())));
  const pool=keep(flatM(new THREE.PlaneGeometry(10,10),glow(VI,0,THREE.FrontSide,tex.soft)));
  const crown=keep(sprite(CY,0));const lamp=K.pl?K.pl(CY,0,26):null;
  const base=V(),tip=V(),tmp=V();let rise=0,gap=0,gapV=0,slamT=-9,gridF=0,crackle=0,sink=0;
  const segPos=(sg,o=V())=>o.set(base.x,base.y+(sg.y+(sg.y-1.3)*gap)*SC,base.z);
  S('zap',.8);
  return {
   hit(k,t,a){const f=st.f;
    if(k==='lead'&&rise>.6){const sg=segs[(a||0)%3],from=segPos(sg).add(V(rand(-.5,.5),rand(-.6,.6),rand(-.5,.5))),an=rand(0,PI*2),d=rand(3,7),to=V(base.x+cos(an)*d,.05,base.z+sin(an)*d);
     arc(from,to,{col:st.dropped?VI:CY,life:.26});spark(to,['#ffffff','#7fe8ff'],10,.35,{up:2});sg.flash=Math.max(sg.flash,.6)}
    else if(k==='beat'){gridF=Math.max(gridF,.5);if(Math.random()<.35)skyF=1}
    else if(k==='hush'){S('charge',1,1.6);flash('#000000',.3,.4)}
    else if(k==='drop'){impact([['inv',60],['',30],['bw',60],['',25],['inv',45],['',25],['bw',40]],'rgba(60,200,255,.35)');
     setTimeout(()=>{slamT=st.t;flash('#bff4ff',.8,.6);shake(1);gridF=1.5;S('thunder',1);S('boom',1);
      for(const sg of segs)sg.flash=1.5;skyF=1.5;shock(V(base.x,.1,base.z),CY,{max:22,dur:1.1,o:1.5});shock(segPos(segs[1]),0xffffff,{max:10,dur:.5,o:1.2,squash:1,floor:false});
      spark(segPos(segs[1]),['#ffffff','#7fe8ff','#b07aff'],320,1.4,{g:-2});L(segPos(segs[1]),'#7fe8ff',300,50,.8);
      for(let i=0;i<8;i++){const an=i/8*PI*2+rand(-.2,.2),d=rand(5,10);setTimeout(()=>{try{bolt?.(V(base.x+cos(an)*d,0,base.z+sin(an)*d),{color:i%2?CY:VI,height:38,quiet:i>0})}catch{}},i*60)}
      // chain lightning to everyone close by
      const top=segPos(segs[2]);for(const pl of nearPlayers(base,16)){arc(top,pl.pos.clone().setY(pl.pos.y+1.2),{col:CY,life:.55,w:.8});if(pl!==st.who)body(pl.group,'stumble',.6)}},100)}
    else if(k==='kick'){tip.copy(segPos(segs[2])).y+=segs[2].h*.5;for(let i=0;i<3;i++){const an=rand(0,PI*2),d=rand(3,8),to=V(base.x+cos(an)*d,.05,base.z+sin(an)*d);arc(tip,to,{col:i%2?VI:CY,life:.32,w:.75});spark(to,['#ffffff','#7fe8ff'],20,.5,{up:3});ring(to,'#7fe8ff',{max:2.5,dur:.35,w:.12})}
     shock(V(base.x,.1,base.z),CY,{max:8,dur:.5,o:.8,squash:.3,floor:false});gridF=Math.max(gridF,1);S('zap',.6)}
    else if(k==='snare'){impact([['inv',40]]);for(const sg of segs)sg.flash=1.2;skyF=1}
    else if(k==='roll'){crackle=.5}
    else if(k==='out'){S('rumble',1.2,.8)}},
   tick(s){const {t,dt,f}=s;
    s.dim=s.hush?.98:s.dropped?.94-.15*s.flare:Math.min(.92,t*.45);
    // the totem stands in front of the scorer, on the far side from the camera
    if(t<.1||!st.based){base.set(f.x,0,f.z).addScaledVector(s.camF,6.5).addScaledVector(s.camR,3.8);st.based=true;const c=s.cap(V(base.x,6.7,base.z),.08);SC=Math.max(.85,Math.min(1.3,(c<99?c:6.7)/6.7))}
    skyF=Math.max(0,skyF-dt*4);sky.material.opacity=Math.min(.97,t/1.4)*(1-s.leave);sky.material.color.setScalar(1+skyF*2.5);
    rise=Math.min(1,Math.max(0,(t-.9)/2));const r=eo(rise);if(s.out)sink=Math.min(1,sink+dt*1.6);
    // in the hush the segments pull apart and hang; on the drop they slam back together
    const sl=s.dropped?s.t-slamT:-1;const want=s.hush?.55:0;gapV+=((want-gap)*60-gapV*9)*dt;gap+=gapV*dt;if(sl>=0&&sl<.08){gap=Math.min(gap,0)}
    gridF=Math.max(0,gridF-dt*1.5);crackle=Math.max(0,crackle-dt);
    for(const [i,sg] of segs.entries()){sg.h=sg.h0*SC;sg.g.scale.setScalar(SC);sg.g.visible=rise>0&&sink<1;sg.cs.material.opacity=Math.min(1,.35+.5*s.pump+sg.flash*.5);sg.spin+=dt*sg.dir*(s.hush?.05:s.dropped?2.4+s.pump*3:.9);
     segPos(sg,tmp);tmp.y=tmp.y*r-(1-r)*12-sink*sink*14+sin(t*1.6+i)*.12*(s.hush?0:1);if(s.hush)tmp.add(V(rand(-.03,.03),0,rand(-.03,.03)));
     sg.g.position.copy(tmp);sg.g.rotation.set(0,sg.spin,0);sg.flash=Math.max(0,sg.flash-dt*2.5);
     sg.core.material.opacity=Math.min(1,.35+.4*s.pump+sg.flash*.6);sg.seam.material.opacity=Math.min(1,.5+sg.flash+s.pump*.5)}
    const fl=Math.max(...segs.map(x=>x.flash));iceM.emissiveIntensity=.25+s.pump*.8+fl*1.6;edgeM.opacity=Math.min(1,.55+.4*s.pump+fl*.5);
    // crackling between the segments in the hush and on rolls
    if((s.hush||crackle>0)&&rise>.9&&Math.random()<dt*14){const i=rand(0,2)|0,A=segs[i].g.position.clone(),B=segs[i+1].g.position.clone();A.y+=segs[i].h*.45;B.y-=segs[i+1].h*.45;arc(A,B,{col:VI,life:.14,amp:.8,w:.5})}
    if(s.hush&&Math.random()<dt*90)inflow(tmp.set(base.x,3.75*SC,base.z).clone(),5,8,.5,['#7fe8ff','#ffffff'],3.5);
    // the hex grid, the glow pool and the crown light on top
    grid.position.set(base.x,.06,base.z);grid.material.opacity=Math.min(1,(Math.min(1,t/1.2)*.35+gridF*.6+s.pump*.2))*(s.hush?.3:1)*(1-s.leave);grid.rotation.z+=dt*.05;
    pool.position.set(base.x,.07,base.z);pool.material.opacity=(.25+.35*s.pump+.3*gridF)*r*(1-sink);
    tip.copy(segs[2].g.position);tip.y+=segs[2].h*.55;crown.position.copy(tip);crown.scale.setScalar(2.4+s.pump*2+s.flare*3);crown.material.opacity=r*(1-sink)*(s.hush?.3:.85);
    if(rise>0&&rise<1&&Math.random()<dt*40)spark(V(base.x+rand(-1,1),.1,base.z+rand(-1,1)),['#ffffff','#7fe8ff','#a8b8c8'],4,.4,{up:4});
    if(lamp){lamp.userData.busy=performance.now();lamp.position.set(base.x,3,base.z);lamp.intensity=r*(1-sink)*(s.hush?6:25+s.pump*45+gridF*40)}},
   end(){K.freeL?.(lamp)}}});

 // make the first one of these not hitch: paint the big canvases and the focus lines when the browser is idle
 {const idle=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:400}):f=>setTimeout(f,50);const up=t=>{try{renderer?.initTexture?.(t)}catch{}};
  const jobs=[()=>focusLines(),()=>up(haloSky()),()=>up(eclipseTex()),()=>up(crackTex()),()=>up(spaceSky()),()=>up(hexTex()),()=>up(stormSky())];
  const go=()=>{const j=jobs.shift();if(!j)return;try{j()}catch{}idle(go)};setTimeout(()=>idle(go),7000)}

 return {makers:M}}
