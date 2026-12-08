// Secret effects, part 2: four set pieces, each on its own original rage beat (audio.mjs rageSong, 150 BPM).
// Every one follows the same clock: 0-1.2 charge, 1.2-6.0 the lead, 6.0-6.8 the hush, 6.8 THE DROP, 12.4 out.
//   Abduction  - a mothership comes down through a violet sky, beams the scorer up and sends drones out on the drop
//   Flatline   - a heart monitor line races round the court; it flatlines, then the drop shocks a glass heart back
//                to life with speaker stacks and an equaliser ring pumping on every 808
//   Rockstar   - a candy-pink electric guitar rises and plays the lead, then gets slammed into the court
//   Twin Turbo - a hypercar drifts round the court leaving neon trails, jumps a holographic ramp on the drop
//                with a barrel roll, then does donuts until it drives back out through its portal
// Song slots: drop a clip at /src/hoops/audio/<slot>.mp3 (abduct, flatline, rockstar, turbo) and it plays that
// instead; the drop is then found from the clip itself.
import {RAGE,rageEvents} from './audio.mjs?v=17';
export function secretMakers2(K,renderer,sfx){
 const {THREE,V,rand,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,scene,camera,tex,burst,ring,pillar,L,S,bolt}=K;
 const PI=Math.PI,sin=Math.sin,cos=Math.cos,M={};
 const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sm=x=>{x=cl(x);return x*x*(3-2*x)},eo=x=>1-Math.pow(1-cl(x),3);
 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};
 const glow=(col,o=0,side=THREE.FrontSide,map=null)=>new THREE.MeshBasicMaterial({color:col,map,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side});
 const sprite=(col,o=0,map=tex.soft)=>new THREE.Sprite(new THREE.SpriteMaterial({map,color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
 const lathe=(pts,seg=64)=>{const g=new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(Math.max(1e-4,r),y)),seg);g.computeVertexNormals();return g};
 const mesh=(g,m,parent,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;parent?.add(o);return o};
 const flatM=(geo,mat)=>{const m=new THREE.Mesh(geo,mat);m.rotation.x=-PI/2;return m};
 const chrome=()=>new THREE.MeshStandardMaterial({color:0xe8ecf2,metalness:1,roughness:.16});
 const spark=(at,cols,n,s=1,o={})=>burst(at,cols,{n,sp:[3*s,12*s],t:tex.star,size:.26*s,life:1.1,g:-5,...o});
 const motes=(n,life,size,col,place,vel,g=0,t=tex.star)=>particles({count:n,life,size,gravity:g,drag:.94,tex:t,make:(i,p,v,c)=>{place(p,i);vel(v,i);c.set(typeof col==='function'?col(i):col)}});

 // ---------- the world going dark (exposure), shared by everything in this file ----------
 let baseExp=1;const dims=new Set();
 function dimSet(o,v){if(!renderer)return;if(v>.005&&!dims.has(o)){if(!dims.size)baseExp=renderer.toneMappingExposure;dims.add(o)}if(!dims.has(o))return;o.v=v;let f=0;for(const d of dims)f=Math.max(f,d.v);renderer.toneMappingExposure=baseExp*(1-.93*f)}
 function dimEnd(o){if(!dims.delete(o)||!renderer)return;if(!dims.size)renderer.toneMappingExposure=baseExp;else{let f=0;for(const d of dims)f=Math.max(f,d.v);renderer.toneMappingExposure=baseExp*(1-.93*f)}}
 const skyDome=(map,keep)=>{const m=keep(new THREE.Mesh(new THREE.SphereGeometry(372,48,24),new THREE.MeshBasicMaterial({map,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false})));m.frustumCulled=false;m.renderOrder=-4;return m};

 // ---------- timeline: the built-in beat, or a clip in the song slot ----------
 function timeline(kind,song){if(!song||song.riff)return {ev:rageEvents(kind),...RAGE};
  const hits=song.events||[],big=hits.find(e=>e.k==='big'&&e.t>2.5),end=Math.min(song.dur,13),drop=big?big.t:Math.min(RAGE.drop,end-4),hush=Math.max(1.4,drop-.8),out=end-.45;
  const ev=[[hush,'hush'],[drop,'drop'],[out,'out']];let n=0;
  for(const e of hits){if(e.k!=='hit')continue;if(e.t>=RAGE.lead&&e.t<hush)ev.push([e.t,'lead',[12,15,19,22][n++%4]],[e.t,'beat']);else if(e.t>drop+.05&&e.t<out)ev.push([e.t,n++%3===2?'snare':'kick',0])}
  return {ev:ev.sort((a,b)=>a[0]-b[0]),beat:.4,lead:RAGE.lead,hush,drop,out,end}}
 function stage(court,kind,build){sfx?.initAudio?.();let started=false;
  const go=song=>{if(started)return;started=true;run(court,timeline(kind,song),song,build)};
  const riff=()=>{try{return sfx?.rageSong?.(kind)||null}catch{return null}};
  const p=sfx?.playFile?sfx.playFile('/src/hoops/audio/'+kind+'.mp3',{maxDur:13}):null;
  if(p?.then){p.then(s=>go(s||riff()),()=>go(riff()));setTimeout(()=>go(riff()),1200)}else go(riff())}

 // one run: works out where things go, steps the timeline and hands each beat to the set piece
 function run(court,tl,song,build){
  const r=rimOf(court),ctr=court.group.localToWorld(V(RIM_X-6,0,0));
  const who=nearPlayers(r,22).sort((a,b)=>a.pos.distanceTo(r)-b.pos.distanceTo(r))[0]||null;
  const F0=(who?who.pos:ctr).clone(),feet=()=>who?who.pos:F0;
  const objs=[],keep=o=>{scene.add(o);objs.push(o);return o};
  const pa=V(),pb=V();
  const st={t:0,dt:0,f:V(),mid:V(),camF:V(0,0,-1),camR:V(1,0,0),pump:0,flare:0,hush:0,dropped:false,out:false,leave:0,dim:0,who,tl,keep,an:song?.an||null,
   // the highest a point here can be and still show on screen (top = how far below the top edge, in screen units)
   cap(pos,top=.45){if(!camera)return 99;pa.copy(pos).project(camera);pb.copy(pos).setY(pos.y-1).project(camera);if(pa.z>1||pa.z<-1||Math.abs(pa.x)>1.4)return 99;const dy=pa.y-pb.y;if(dy<=1e-4)return 99;return pos.y-(pa.y-(1-top))/dy},
   knock(at,rad,how='stumble'){for(const pl of nearPlayers(at,rad))if(pl!==who)body(pl.group,how,.55)}};
  const me={v:0};let next=0,midSet=false;
  let fx;try{fx=build(st)}catch(e){console.warn('secret build',e);remove(...objs);song?.stop?.();return}
  const END=tl.end+.05;
  const job=add(END+6,(k,t0,dt)=>{const sp=song?.pos?.(),t=sp!=null&&!(t0>.6&&sp<.05)?Math.max(0,sp):t0;if(t>=END){job.t=job.dur;return}
   st.t=t;st.dt=Math.min(dt,.05);
   while(next<tl.ev.length&&t>=tl.ev[next][0]){const [,k,a]=tl.ev[next++];
    if(k==='hush')st.hush=1;else if(k==='drop'){st.hush=0;st.dropped=true;st.flare=1.4;st.pump=1.4}else if(k==='kick')st.pump=Math.max(st.pump,1);else if(k==='snare')st.pump=Math.max(st.pump,.75);else if(k==='beat')st.pump=Math.max(st.pump,.45);else if(k==='out')st.out=true;
    try{fx.hit(k,t,a)}catch(e){console.warn('secret hit',e)}}
   st.pump=Math.max(0,st.pump-st.dt*4);st.flare=Math.max(0,st.flare-st.dt*2.4);
   st.f.copy(feet());if(camera){camera.getWorldDirection(st.camF);st.camF.y=0;if(st.camF.lengthSq()<1e-6)st.camF.set(0,0,-1);st.camF.normalize();st.camR.set(-st.camF.z,0,st.camF.x)}
   pa.set(st.f.x,0,st.f.z).addScaledVector(st.camF,12);if(!midSet){st.mid.copy(pa);midSet=true}else st.mid.lerp(pa,Math.min(1,st.dt*1.1));
   st.leave=sm((t-tl.out)/Math.max(.2,tl.end-tl.out));
   try{fx.tick(st)}catch(e){console.warn('secret tick',e);job.t=job.dur;return}
   dimSet(me,Math.min(.95,st.dim)*(1-st.leave))
  },()=>{me.v=0;dimEnd(me);song?.stop?.();try{fx?.end?.()}catch{}remove(...objs)});
 }

 // =====================================================================================================
 // ABDUCTION
 // =====================================================================================================
 let HULL=null,ALIEN=null,NEB=null,SCAN=null;
 function hullTex(){if(HULL)return HULL;
  const W=2048,H=512,band=[[.18,4],[.34,3],[.5,6],[.62,3],[.8,3]];
  const color=canvas(W,H,(g)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#1c2029');gr.addColorStop(.45,'#4b5262');gr.addColorStop(.55,'#8790a3');gr.addColorStop(.7,'#3d4350');gr.addColorStop(1,'#272b35');g.fillStyle=gr;g.fillRect(0,0,W,H);
   for(let i=0;i<9000;i++){const v=rand(0,255)|0;g.fillStyle=`rgba(${v},${v},${v+10},${rand(.02,.07)})`;g.fillRect(rand(0,W),rand(0,H),rand(1,3),rand(1,3))}
   g.strokeStyle='rgba(10,12,18,.75)';g.lineWidth=3;for(const [v] of band){g.beginPath();g.moveTo(0,v*H);g.lineTo(W,v*H);g.stroke()}
   for(let i=0;i<48;i++){const x=i/48*W;g.beginPath();g.moveTo(x,(i%2?.18:.34)*H);g.lineTo(x,(i%3?.62:.8)*H);g.stroke()}
   g.fillStyle='rgba(220,228,240,.55)';for(const [v] of band)for(let x=6;x<W;x+=24){g.beginPath();g.arc(x,v*H+7,1.8,0,PI*2);g.fill()}
   g.strokeStyle='rgba(255,255,255,.12)';g.lineWidth=1;for(const [v] of band){g.beginPath();g.moveTo(0,v*H+2);g.lineTo(W,v*H+2);g.stroke()}
   for(let i=0;i<32;i++){g.fillStyle='#0b0d12';g.beginPath();g.roundRect(i/32*W+14,.68*H,34,18,6);g.fill()}});
  const em=canvas(W,H,(g)=>{g.fillStyle='#000';g.fillRect(0,0,W,H);g.shadowBlur=14;
   for(let i=0;i<32;i++){g.shadowColor=g.fillStyle=i%2?'#ff4fd8':'#5ef6ff';g.beginPath();g.roundRect(i/32*W+17,.68*H+3,28,12,5);g.fill()}
   g.shadowColor=g.fillStyle='#5ef6ff';g.fillRect(0,.5*H-3,W,6);g.shadowColor=g.fillStyle='#ff4fd8';for(let x=0;x<W;x+=64)g.fillRect(x,.26*H,26,4)});
  return HULL={color,em}}
 function alienTex(){return ALIEN||=canvas(512,512,(g,w)=>{const c=w/2;g.shadowColor='#ff4fd8';g.shadowBlur=16;g.strokeStyle='#ffffff';g.lineCap='round';
  g.lineWidth=8;g.beginPath();g.arc(c,c,236,0,PI*2);g.stroke();g.lineWidth=3;g.beginPath();g.arc(c,c,214,0,PI*2);g.stroke();g.beginPath();g.arc(c,c,120,0,PI*2);g.stroke();
  for(let i=0;i<48;i++){const a=i/48*PI*2,r1=i%4?218:196;g.lineWidth=i%4?2:5;g.beginPath();g.moveTo(c+cos(a)*r1,c+sin(a)*r1);g.lineTo(c+cos(a)*232,c+sin(a)*232);g.stroke()}
  for(let i=0;i<12;i++){const a=i/12*PI*2;g.lineWidth=4;g.beginPath();g.arc(c+cos(a)*165,c+sin(a)*165,14+(i%3)*4,0,PI*2);g.stroke();g.beginPath();g.moveTo(c+cos(a)*122,c+sin(a)*122);g.lineTo(c+cos(a)*150,c+sin(a)*150);g.stroke()}
  g.lineWidth=5;g.beginPath();for(let i=0;i<=3;i++){const a=i/3*PI*2-PI/2;i?g.lineTo(c+cos(a)*110,c+sin(a)*110):g.moveTo(c+cos(a)*110,c+sin(a)*110)}g.stroke();g.beginPath();g.arc(c,c,30,0,PI*2);g.stroke()})}
 function nebTex(){return NEB||=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#05020f');gr.addColorStop(.38,'#1b0838');gr.addColorStop(.5,'#5a1a7a');gr.addColorStop(.53,'#ff6ad5');gr.addColorStop(.58,'#200a3a');gr.addColorStop(1,'#04020a');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<70;i++){const x=rand(0,w),y=rand(h*.1,h*.5),r=rand(30,140),c=g.createRadialGradient(x,y,0,x,y,r);const col=[[255,80,210],[90,240,255],[150,90,255]][i%3];c.addColorStop(0,`rgba(${col},${rand(.08,.22)})`);c.addColorStop(1,`rgba(${col},0)`);g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2)}
  for(let i=0;i<1400;i++){g.fillStyle=`rgba(255,255,255,${rand(.2,1)})`;const z=Math.random()<.06?2.2:1;g.fillRect(rand(0,w),rand(0,h*.52),z,z)}})}
 function scanTex(){if(SCAN)return SCAN;const t=canvas(64,256,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=16){const gr=g.createLinearGradient(0,y,0,y+16);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,y,w,16)}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return SCAN=t}
 const HULL_P=[[0,-.62],[.7,-.6],[1.4,-.55],[2.3,-.44],[3.2,-.3],[4.1,-.14],[4.75,-.02],[5,.06],[4.85,.16],[4.3,.28],[3.5,.42],[2.6,.56],[2,.66],[1.75,.7]];
 function mothership(mini=false){const g=new THREE.Group(),T=hullTex();
  const hullM=new THREE.MeshStandardMaterial({map:T.color,emissive:0xffffff,emissiveMap:T.em,emissiveIntensity:1.6,metalness:.85,roughness:.32});
  mesh(lathe(HULL_P,mini?32:96),hullM,g);
  // the glass dome with its ribs and a glowing core
  const domeG=new THREE.Group();domeG.position.y=.68;domeG.scale.set(1,.72,1);g.add(domeG);
  const domeM=new THREE.MeshPhysicalMaterial({color:0x9fe8ff,metalness:.1,roughness:.04,clearcoat:1,transparent:true,opacity:.42,emissive:0x5ef6ff,emissiveIntensity:.35,depthWrite:false});
  mesh(new THREE.SphereGeometry(1.8,mini?16:48,mini?8:24,0,PI*2,0,PI/2),domeM,domeG);
  const rib=chrome();if(!mini)for(let i=0;i<6;i++){const rb=mesh(new THREE.TorusGeometry(1.81,.035,6,48,PI),rib,domeG);rb.rotation.y=i/6*PI}
  const core=sprite(0xff4fd8,.9);core.scale.setScalar(2.4);core.position.y=1.1;g.add(core);
  // rim lights: a chasing ring
  const n=mini?12:36,rim=new THREE.InstancedMesh(new THREE.SphereGeometry(mini?.22:.13,10,8),new THREE.MeshBasicMaterial({toneMapped:false}),n);const m4=new THREE.Matrix4(),col=new THREE.Color();
  for(let i=0;i<n;i++){const a=i/n*PI*2;m4.makeTranslation(cos(a)*4.99,.06,sin(a)*4.99);rim.setMatrixAt(i,m4);rim.setColorAt(i,col.set(0x222233))}g.add(rim);
  // the spinning outer ring with fins
  const halo=new THREE.Group();g.add(halo);
  if(!mini){mesh(new THREE.TorusGeometry(5.55,.07,8,128),chrome(),halo).rotation.x=PI/2;const fin=new THREE.MeshStandardMaterial({color:0x2a2f3a,metalness:.9,roughness:.3,emissive:0x5ef6ff,emissiveIntensity:.25});
   for(let i=0;i<16;i++){const a=i/16*PI*2,f=mesh(new THREE.BoxGeometry(.62,.16,.07),fin,halo,cos(a)*5.3,0,sin(a)*5.3);f.rotation.y=-a}}
  // underside: engine ring, glowing disc, three pods; antenna on top
  const eng=glow(0x5ef6ff,.9);mesh(new THREE.TorusGeometry(1.5,.16,12,64),eng,g,0,-.6,0).rotation.x=PI/2;
  const disc=flatM(new THREE.CircleGeometry(1.36,48),glow(0xff4fd8,.8,THREE.DoubleSide));disc.position.y=-.61;g.add(disc);
  const pods=[];if(!mini){const podM=new THREE.MeshStandardMaterial({color:0x3a404c,metalness:.9,roughness:.25});for(let i=0;i<3;i++){const a=i/3*PI*2+PI/6;mesh(lathe([[0,0],[.36,-.04],[.44,-.28],[.3,-.55],[0,-.64]],24),podM,g,cos(a)*2.8,-.38,sin(a)*2.8);const tip=sprite(0x5ef6ff,.9);tip.scale.setScalar(1.2);tip.position.set(cos(a)*2.8,-1.05,sin(a)*2.8);g.add(tip);pods.push(tip)}
   mesh(new THREE.CylinderGeometry(.03,.05,1.3,8),chrome(),g,0,1.85,0);const at=sprite(0xff4fd8,1);at.scale.setScalar(.8);at.position.y=2.55;g.add(at);pods.push(at)}
  return {g,rim,halo,core,eng,disc,pods,domeM,hullM,n,col,m4}}
 M.secret_abduct=court=>stage(court,'abduct',st=>{
  const {keep}=st,PINK=0xff4fd8,CY=0x5ef6ff;
  const sky=skyDome(nebTex(),keep);
  const ship=mothership();keep(ship.g);ship.g.visible=false;
  // tractor beam: an outer scanline cone and a bright core, both from the ship down to the scorer
  const beam=keep(new THREE.Group()),bm=glow(PINK,0,THREE.DoubleSide,scanTex()),bc=glow(0xffd8f6,0,THREE.DoubleSide);
  const outer=new THREE.Mesh(new THREE.CylinderGeometry(.5,1,1,48,1,true),bm),inner=new THREE.Mesh(new THREE.CylinderGeometry(.25,.5,1,32,1,true),bc);beam.add(outer,inner);
  const circle=keep(flatM(new THREE.PlaneGeometry(7,7),glow(PINK,0,THREE.FrontSide,alienTex())));
  const pool=keep(flatM(new THREE.PlaneGeometry(9,9),glow(CY,0,THREE.FrontSide,tex.soft)));
  const lamp=K.pl?K.pl(PINK,0,30):null;
  // four drones that come out on the drop and fire on the 808s
  const drones=[0,1,2,3].map(i=>{const d=mothership(true);d.g.scale.setScalar(.001);keep(d.g);const laser=keep(new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,1,8,1,true),glow(i%2?CY:PINK,0,THREE.DoubleSide)));return {...d,laser,a:i/4*PI*2,lz:0,hit:V()}});
  const ship0=V(),tmp=V(),up=V(),Y=V(0,1,0);let chase=0,light=0,beamA=0,ci=0,kickN=0,warp=0,out=false;
  const setRim=(s,fn)=>{for(let i=0;i<s.n;i++){s.rim.setColorAt(i,s.col.copy(fn(i)));}s.rim.instanceColor.needsUpdate=true};
  const cA=new THREE.Color(PINK),cB=new THREE.Color(CY),cW=new THREE.Color(0xffffff),cK=new THREE.Color(0x1a1a26);
  function aim(o,from,to,r){tmp.subVectors(from,to);const len=tmp.length();o.position.copy(to).addScaledVector(tmp,.5);o.quaternion.setFromUnitVectors(Y,tmp.normalize());o.scale.set(r,len,r)}
  S('charge',1,1.3);
  return {
   hit(k,t,a){const f=st.f;
    if(k==='lead'){chase=(a||0)%ship.n;light=1;ring(ship.g.position.clone().setY(ship.g.position.y+.1),'#ff4fd8',{max:3,dur:.35,w:.06,o:.5})}
    else if(k==='hush'){flash('#000000',.3,.4);S('hiss',.6)}
    else if(k==='drop'){flash('#ff6ad5',.7,.6);shake(.9);spark(V(f.x,.6,f.z),['#ffffff','#ff4fd8','#5ef6ff'],220,1.1,{up:6});ring(V(f.x,.08,f.z),'#ff4fd8',{max:16,dur:.9,w:.12});ring(V(f.x,.08,f.z),'#5ef6ff',{max:11,dur:.7,w:.08,delay:.05});
     L(V(f.x,1,f.z),'#ff4fd8',200,40,.6);st.knock(f,10,'launch');S('boom',1);for(let i=0;i<3;i++){const an=rand(0,PI*2),d=rand(5,10);setTimeout(()=>{try{bolt?.(V(f.x+cos(an)*d,0,f.z+sin(an)*d),{color:i%2?CY:PINK,height:34,quiet:i>0})}catch{}},i*80)}}
    else if(k==='kick'){const d=drones[kickN++%4];if(d.g.scale.x<.5)return;const c=st.mid;d.hit.set(c.x+rand(-7,7),.06,c.z+rand(-5,5));d.lz=1;spark(d.hit,['#ffffff',d.laser.material.color.getStyle()],40,.6,{up:3});ring(d.hit,'#'+d.laser.material.color.getHexString(),{max:3.5,dur:.4,w:.1});S('laser',.5)}
    else if(k==='snare'){light=1.4;ring(ship.g.position,'#5ef6ff',{max:9,dur:.6,w:.05});ring(ship.g.position,'#ff4fd8',{max:12,dur:.8,w:.03,delay:.06})}
    else if(k==='roll'){light=1.6}
    else if(k==='out'){out=true;S('whoosh',1)}},
   tick(s){const {t,dt,f,mid}=s;
    // sky and dark
    s.dim=s.hush?.85:s.dropped?.7-.2*s.flare:Math.min(.55,t*.12);sky.material.opacity=Math.min(.97,(s.hush?1:Math.min(1,t/2.2)))*(1-s.leave);sky.rotation.y+=dt*.01;
    // the ship comes down and hovers over the court in front
    ship.g.visible=t>.3;const H0=10.5;tmp.set(mid.x,H0,mid.z);const cap=s.cap(tmp,.42);let H=Math.min(H0,Math.max(6,cap));
    const down=eo((t-.3)/2.6);H+=(1-down)*40+sin(t*1.3)*.25+(s.hush?.9+rand(-.05,.05):0);
    if(out){warp=Math.min(1,warp+dt*1.4);H+=warp*warp*80}
    ship0.set(mid.x+sin(t*.7)*.5,H,mid.z);ship.g.position.copy(ship0);ship.g.rotation.set(sin(t*.9)*.05,ship.g.rotation.y+dt*(.15+s.pump*.6),cos(t*.8)*.05);
    ship.g.scale.set(1,1+warp*3,1).multiplyScalar(1-warp*.5);ship.halo.rotation.y-=dt*(.8+s.pump*2);
    ship.hullM.emissiveIntensity=s.hush?.15:1.2+s.pump*1.2+s.flare;ship.core.material.opacity=s.hush?.15:.6+s.pump*.4;ship.eng.opacity=s.hush?.1:.6+s.pump*.4;ship.disc.material.opacity=s.hush?.1:.5+s.flare*.5;
    for(const p of ship.pods)p.material.opacity=s.hush?.1:.7+.3*sin(t*12);
    // rim lights: chase around on the lead, all white on the snares, dark in the hush
    light=Math.max(0,light-dt*3);chase+=dt*(s.dropped?14:6);
    setRim(ship,i=>{if(s.hush)return cK;const d=((i-chase)%ship.n+ship.n)%ship.n,on=Math.max(0,1-d/6);return d<1&&light>0?cW:(i%2?cA:cB).clone().multiplyScalar(.25+on*.9+light*.3)});
    // the beam: flickers on in the build, locks on at the drop
    const wantB=out?0:s.hush?0:s.dropped?.62+.25*s.pump:t>3.6?.1+.08*sin(t*40):0;beamA+=(wantB-beamA)*Math.min(1,dt*(s.dropped?14:4));
    const top=V(ship0.x,ship0.y-.6,ship0.z),foot=V(f.x,0,f.z);aim(beam,top,foot,1);outer.scale.set(2.6+s.pump*.4,1,2.6+s.pump*.4);inner.scale.set(1.6,1,1.6);
    bm.opacity=beamA*.8;bc.opacity=beamA*.55;bm.map.offset.y-=dt*(s.dropped?2.2:.8);beam.visible=beamA>.01;
    circle.position.set(f.x,.08,f.z);circle.rotation.z+=dt*(.6+s.pump*2);circle.material.opacity=cl(beamA*1.4)*(.75+.25*s.pump);pool.position.set(f.x,.07,f.z);pool.material.opacity=beamA*.7;
    if(lamp){lamp.userData.busy=performance.now();lamp.position.set(f.x,2.5,f.z);lamp.intensity=beamA*90+s.flare*60}
    // motes rising up the beam; the charge before it comes
    if(beamA>.2&&Math.random()<dt*70)motes(2,1.6,.24,i=>i?'#ff9be6':'#ffffff',p=>{const a=rand(0,PI*2),d=rand(0,1.6);p.set(f.x+cos(a)*d,rand(0,1.5),f.z+sin(a)*d)},v=>v.set(rand(-.3,.3),rand(3,7),rand(-.3,.3)));
    if(t<1.3&&Math.random()<dt*50)motes(2,.7,.22,i=>i?'#5ef6ff':'#ff4fd8',p=>{const a=rand(0,PI*2),d=rand(1.5,2.6);p.set(f.x+cos(a)*d,rand(.2,2.2),f.z+sin(a)*d)},v=>v.set(rand(-1,1),rand(1,3),rand(-1,1)));
    // drones: fly out of the ship on the drop and circle, lasers fire on the 808s
    for(const [i,d] of drones.entries()){const live=s.dropped&&!out?1:0,sc=d.g.scale.x+(live*.24-d.g.scale.x)*Math.min(1,dt*(live?3:5));d.g.scale.setScalar(Math.max(.001,sc));d.g.visible=sc>.01;
     d.a+=dt*(1.1+i*.12);const rr=7+i%2*2.2;tmp.set(mid.x+cos(d.a)*rr,Math.min(H-1.5,4.6+sin(t*2+i)*.8),mid.z+sin(d.a)*rr*.6);d.g.position.lerpVectors(ship0,tmp,Math.min(1,sc/.24));d.g.rotation.y+=dt*4;
     setRim(d,j=>(j+((t*10)|0))%3?cK:(i%2?cB:cA));d.lz=Math.max(0,d.lz-dt*6);d.laser.material.opacity=d.lz*.95;d.laser.visible=d.lz>.01;if(d.lz>0)aim(d.laser,d.g.position,d.hit,1+d.lz*.6)}
    // embers after the drop
    if(s.dropped&&!out&&Math.random()<dt*30)motes(1,1.6,.2,Math.random()<.5?'#ff4fd8':'#5ef6ff',p=>p.set(mid.x+rand(-14,14),rand(0,1),mid.z+rand(-10,10)),v=>v.set(0,rand(1,3),0),-1);
    if(out&&warp>.6&&!this.flashed){this.flashed=true;flash('#ffd8f6',.5,.5);spark(ship0,['#ffffff','#ff4fd8','#5ef6ff'],200,1.4)}},
   end(){K.freeL?.(lamp)}}});

 // =====================================================================================================
 // FLATLINE
 // =====================================================================================================
 let GRIDSKY=null,TOLEX=null,GRIDF=null,GRILLE=null;
 function gridSky(){return GRIDSKY||=canvas(1024,512,(g,w,h)=>{g.fillStyle='#010306';g.fillRect(0,0,w,h);const hz=h*.5;
  const gr=g.createLinearGradient(0,hz-90,0,hz+6);gr.addColorStop(0,'rgba(61,242,255,0)');gr.addColorStop(1,'rgba(61,242,255,.55)');g.fillStyle=gr;g.fillRect(0,hz-90,w,96);
  g.strokeStyle='rgba(61,242,255,.5)';g.lineWidth=1.2;for(let i=0;i<40;i++){const y=hz+Math.pow(i/40,2)*h*.5;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}for(let x=0;x<=w;x+=24){g.beginPath();g.moveTo(x,hz);g.lineTo(x,h);g.stroke()}
  for(let i=0;i<500;i++){g.fillStyle=`rgba(200,250,255,${rand(.15,.8)})`;g.fillRect(rand(0,w),rand(0,hz-20),1.2,1.2)}
  g.fillStyle='rgba(0,0,0,.25)';for(let y=0;y<h;y+=3)g.fillRect(0,y,w,1)})}
 function tolex(){if(TOLEX)return TOLEX;const t=canvas(256,256,(g,w,h)=>{g.fillStyle='#121316';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=rand(5,45)|0;g.fillStyle=`rgb(${v},${v},${v+3})`;g.fillRect(rand(0,w),rand(0,h),1.5,1.5)}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return TOLEX=t}
 function gridFloor(){return GRIDF||=canvas(512,512,(g,w)=>{const c=w/2;g.strokeStyle='#ffffff';g.shadowColor='#3df2ff';g.shadowBlur=8;g.lineWidth=2;
  for(let x=0;x<=w;x+=32){g.globalAlpha=.6;g.beginPath();g.moveTo(x,0);g.lineTo(x,w);g.stroke();g.beginPath();g.moveTo(0,x);g.lineTo(w,x);g.stroke()}
  g.globalCompositeOperation='destination-in';const m=g.createRadialGradient(c,c,40,c,c,c);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=1;g.fillStyle=m;g.fillRect(0,0,w,w)})}
 function grille(){return GRILLE||=canvas(256,256,(g,w)=>{g.fillStyle='#0a0b0d';g.fillRect(0,0,w,w);g.fillStyle='#24262b';for(let y=4;y<w;y+=8)for(let x=(y/8%2)*4+4;x<w;x+=8){g.beginPath();g.arc(x,y,2.2,0,PI*2);g.fill()}})}
 function speaker(){const g=new THREE.Group(),cab=new THREE.MeshStandardMaterial({map:tolex(),roughness:.92,metalness:.05}),ch=chrome(),rub=new THREE.MeshStandardMaterial({color:0x0c0c0e,roughness:.7}),coneM=new THREE.MeshStandardMaterial({color:0x17181b,roughness:.55,metalness:.2});
  mesh(new THREE.BoxGeometry(2.4,3.8,1.6),cab,g,0,1.9,0);
  // metal corners, a handle each side, the grille panel round the drivers
  for(const x of [-1.2,1.2])for(const y of [0,3.8])for(const z of [-.8,.8])mesh(new THREE.BoxGeometry(.22,.22,.22),ch,g,x,y,z);
  for(const x of [-1.21,1.21])mesh(new THREE.TorusGeometry(.22,.04,8,20,PI),ch,g,x,2.6,0).rotation.set(0,PI/2,PI);
  const gm=new THREE.MeshStandardMaterial({map:grille(),roughness:.8});mesh(new THREE.PlaneGeometry(2.2,3.6),gm,g,0,1.9,.805);
  const cones=[],leds=[];
  for(const [y,r] of [[1.05,.86],[2.75,.86]]){const d=new THREE.Group();d.position.set(0,y,.81);g.add(d);
   mesh(new THREE.TorusGeometry(r+.06,.05,10,48),ch,d);const led=mesh(new THREE.TorusGeometry(r+.14,.025,8,48),glow(0x3df2ff,.9),d);leds.push(led);
   const cone=new THREE.Group();d.add(cone);
   const cg=lathe([[.14,0],[.3,-.07],[.55,-.18],[r-.06,-.26]],48);mesh(cg,coneM,cone).rotation.x=-PI/2;
   mesh(new THREE.TorusGeometry(r-.03,.055,10,48),rub,cone,0,0,-.24);
   const cap=mesh(new THREE.SphereGeometry(.17,24,12,0,PI*2,0,PI/2),ch,cone,0,0,-.02);cap.rotation.x=PI/2;cones.push(cone)}
  // tweeter horn on top
  const horn=mesh(lathe([[.05,0],[.12,.12],[.3,.3],[.42,.36]],32),ch,g,0,3.95,.2);horn.rotation.x=PI/2;
  return {g,cones,leds}}
 function heartGeo(){const s=new THREE.Shape();s.moveTo(0,-1.05);s.bezierCurveTo(-.25,-.75,-1.05,-.35,-1.05,.22);s.bezierCurveTo(-1.05,.78,-.42,1,0,.58);s.bezierCurveTo(.42,1,1.05,.78,1.05,.22);s.bezierCurveTo(1.05,-.35,.25,-.75,0,-1.05);
  const g=new THREE.ExtrudeGeometry(s,{depth:.36,bevelEnabled:true,bevelThickness:.28,bevelSize:.22,bevelSegments:8,curveSegments:48});g.translate(0,0,-.18);g.computeVertexNormals();return g}
 M.secret_flatline=court=>stage(court,'flatline',st=>{
  const {keep}=st,CY=0x3df2ff,MG=0xff3d9a;
  const sky=skyDome(gridSky(),keep),floor=keep(flatM(new THREE.PlaneGeometry(30,30),glow(CY,0,THREE.FrontSide,gridFloor())));
  // the monitor line: a glowing ribbon round the court, written by a moving head
  const N=420,RAD=8.6,pos=new Float32Array((N+1)*2*3),colA=new Float32Array((N+1)*2*3),val=new Float32Array(N+1),age=new Float32Array(N+1).fill(9),idx=[];
  for(let i=0;i<N;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.BufferAttribute(pos,3));lg.setAttribute('color',new THREE.BufferAttribute(colA,3));lg.setIndex(idx);
  const line=keep(new THREE.Mesh(lg,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side:THREE.DoubleSide})));line.frustumCulled=false;
  const head=keep(sprite(0xffffff,0)),head2=keep(sprite(CY,0));
  // glass heart
  // deep red glass that glows on its own (not dimmed with the world), a bright outline and a core light
  const HR=0xff2a5a,heartM=new THREE.MeshPhysicalMaterial({color:0x7a0820,metalness:.2,roughness:.06,clearcoat:1,clearcoatRoughness:.03,emissive:HR,emissiveIntensity:.6,toneMapped:false});
  const heart=keep(new THREE.Group()),hgeo=heartGeo();mesh(hgeo,heartM,heart);const rimM=glow(HR,.5,THREE.BackSide),rim=mesh(hgeo,rimM,heart);rim.scale.setScalar(1.09);rim.castShadow=false;
  const core=sprite(0xffd0dc,0);core.scale.setScalar(2.6);core.position.z=.7;heart.add(core);const hglow=sprite(HR,0);hglow.scale.setScalar(9);heart.add(hglow);heart.scale.setScalar(.001);
  // speaker stacks and the equaliser ring
  const spk=[0,1,2,3].map(()=>{const s=speaker();keep(s.g);s.g.visible=false;return s});
  const NB=56,bars=keep(new THREE.InstancedMesh(new THREE.CapsuleGeometry(.17,1,4,10),new THREE.MeshBasicMaterial({toneMapped:false}),NB));bars.frustumCulled=false;const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),sc=V(),bp=V(),bc=new THREE.Color();const lv=new Float32Array(NB);
  const fd=st.an?new Uint8Array(st.an.frequencyBinCount):null;
  const lamp=K.pl?K.pl(CY,0,30):null;
  let headA=0,lastBeat=-9,spikeK=1,rise=0,beatS=0,hz=0,dead=false,ekgCol=new THREE.Color(CY),hot=new THREE.Color(0xffffff),kickN=0,eq=0;
  const ekg=(s,k)=>{if(s<0||s>.5)return 0;const bump=(c,w,h)=>h*Math.exp(-Math.pow((s-c)/w,2));return bump(.05,.025,.25)-bump(.14,.008,.35)+bump(.16,.01,2.4*k)-bump(.185,.01,.7*k)+bump(.33,.04,.45)};
  return {
   hit(k,t){const f=st.f,c=st.mid;
    if(k==='beat'){lastBeat=t;spikeK=1;beatS=1}
    else if(k==='lead'&&t<RAGE.lead+.05)S('charge',.6,1);
    else if(k==='hush'){dead=true;flash('#000000',.35,.5)}
    else if(k==='drop'){dead=false;lastBeat=t;spikeK=2.2;beatS=1.6;flash('#ffffff',.8,.55);shake(1);
     const hp=heart.position;for(let i=0;i<4;i++){const a=i/4*PI*2+.4;setTimeout(()=>{try{bolt?.(V(hp.x+cos(a)*3,0,hp.z+sin(a)*3),{color:i%2?MG:CY,height:30,quiet:i>0})}catch{}},i*60)}
     spark(hp,['#ffffff','#3df2ff','#ff3d9a'],260,1.3);ring(hp,'#ffffff',{max:10,flat:false,dur:.5,w:.1});ring(V(c.x,.08,c.z),'#3df2ff',{max:18,dur:1,w:.12});L(hp,'#3df2ff',240,50,.6);st.knock(f,9,'launch');S('boom',1);S('zap',1)}
    else if(k==='kick'){lastBeat=t;spikeK=1.6+.4*((kickN++)%2);beatS=1.2}
    else if(k==='snare'){ring(V(c.x,.08,c.z),kickN%2?'#ff3d9a':'#3df2ff',{max:13,dur:.5,w:.06,o:.7});for(const s of spk)for(const l of s.leds)l.material.color.setHex(kickN%2?MG:CY)}
    else if(k==='roll')beatS=1.4;
    else if(k==='out'){dead=true}},
   tick(s){const {t,dt,f,mid}=s;
    s.dim=s.hush?.9:s.dropped?.75-.2*s.flare:Math.min(.65,t*.16);sky.material.opacity=Math.min(.97,t/1.6)*(1-s.leave);floor.position.set(mid.x,.06,mid.z);floor.material.opacity=Math.min(.55,t*.3)*(s.hush?.3:1)*(1-s.leave)+(s.dropped?s.pump*.2:0);
    beatS=Math.max(0,beatS-dt*5);
    // the heart: grows in, beats with the line, goes grey in the hush, shocked back on the drop
    const hy=Math.min(6.4,Math.max(4,s.cap(V(mid.x,6.4,mid.z),.32)));heart.position.set(mid.x,hy,mid.z);heart.lookAt(camera?camera.getWorldPosition(V()):V(mid.x,hy,mid.z+1));
    const hs=1.6*eo((t-1)/1.2)*(1+.14*beatS+(s.dropped?.08*s.pump:0))*(1-s.leave*.9);heart.scale.setScalar(Math.max(.001,hs));
    const hc=s.dropped&&(kickN%2)?CY:HR;heartM.emissive.setHex(hc);heartM.emissiveIntensity=s.hush?.02:.35+beatS*1.1+s.flare*1.4;heartM.color.setHex(s.hush?0x2a2c30:0x7a0820);rimM.color.setHex(hc);rimM.opacity=s.hush?.05:.35+beatS*.5+s.flare*.4;core.material.opacity=s.hush?0:.35+beatS*.6;hglow.material.opacity=s.hush?0:.18+beatS*.4+s.flare*.4;hglow.material.color.setHex(hc);
    // the monitor head goes round; it writes the trace as it passes
    const w=s.hush?1.2:s.dropped?3.4:1.6+t*.12;const prev=headA;headA+=w*dt;
    const h0=Math.floor(prev/(PI*2)*N),h1=Math.floor(headA/(PI*2)*N);const amp=dead?0:1;
    for(let j=h0+1;j<=h1;j++){const i=((j%N)+N)%N;const tt=t-(h1-j)/(N*w/(PI*2));let v=ekg(tt-lastBeat,spikeK)*amp;if(s.dropped&&!dead)v+=sin(j*.9+t*20)*.05*s.pump;if(!dead&&t<RAGE.lead)v=0;val[i]=v;age[i]=0;if(i===0){val[N]=v;age[N]=0}}
    for(let i=0;i<=N;i++)age[i]+=dt;
    if(s.dropped&&!dead)ekgCol.setHex(kickN%2?MG:CY);else ekgCol.setHex(dead&&t>s.tl.hush&&!s.dropped?0xff4040:CY);
    const yb=3.3,th=.09,vis=1-s.leave,on=Math.min(1,t/.8);
    for(let i=0;i<=N;i++){const a=i/N*PI*2,x=mid.x+cos(a)*RAD,z=mid.z+sin(a)*RAD*.7,y=yb+val[i]*1.25,k3=i*6;pos[k3]=x;pos[k3+1]=y-th;pos[k3+2]=z;pos[k3+3]=x;pos[k3+4]=y+th;pos[k3+5]=z;
     const fade=Math.exp(-age[i]*(s.dropped?.9:.55))*vis*on,hotK=Math.exp(-age[i]*8);for(const o of [0,3]){colA[k3+o]=(ekgCol.r+(hot.r-ekgCol.r)*hotK)*fade;colA[k3+o+1]=(ekgCol.g+(hot.g-ekgCol.g)*hotK)*fade;colA[k3+o+2]=(ekgCol.b+(hot.b-ekgCol.b)*hotK)*fade}}
    lg.attributes.position.needsUpdate=true;lg.attributes.color.needsUpdate=true;
    const hi=((h1%N)+N)%N;head.position.set(pos[hi*6],pos[hi*6+1]+th,pos[hi*6+2]);head2.position.copy(head.position);head.scale.setScalar(.9+beatS*.6);head2.scale.setScalar(2.6+beatS*2);head.material.opacity=on*vis;head2.material.opacity=.6*on*vis;head2.material.color.copy(ekgCol);
    // speakers rise on the drop; cones pump
    rise+=((s.dropped&&!s.out?1:0)-rise)*Math.min(1,dt*(s.dropped&&!s.out?5:2.5));
    for(const [i,sp] of spk.entries()){const a=i/4*PI*2+PI/4,R2=13.5;sp.g.visible=rise>.01;sp.g.position.set(mid.x+cos(a)*R2,-4.2*(1-rise),mid.z+sin(a)*R2*.75);sp.g.lookAt(mid.x,sp.g.position.y,mid.z);sp.g.scale.setScalar(1.1);
     for(const c of sp.cones)c.position.z=.06*s.pump+.02*sin(t*40)*s.pump;for(const l of sp.leds)l.material.opacity=.4+s.pump*.6}
    if(rise>.05&&rise<.9&&Math.random()<dt*40)for(let i=0;i<4;i++){const a=i/4*PI*2+PI/4;motes(1,.8,.6,'#9fdfe8',p=>p.set(mid.x+cos(a)*13.5+rand(-1.3,1.3),.2,mid.z+sin(a)*13.5*.75+rand(-1,1)),v=>v.set(rand(-1,1),rand(.5,2),rand(-1,1)),0,tex.soft)}
    // equaliser ring: the song's own spectrum when there is one, the beat otherwise
    if(fd)st.an.getByteFrequencyData(fd);eq+=((s.dropped&&!s.out?1:0)-eq)*Math.min(1,dt*4);
    for(let i=0;i<NB;i++){const a=i/NB*PI*2,band=Math.abs(i-NB/2)/(NB/2);let target;
     if(fd){const bin=2+Math.floor(band*band*120);target=fd[bin]/255*6}else target=(1.2+4.2*s.pump*(.55+.45*sin(i*1.7+t*11)))*(1-band*.45)+.6*sin(t*6+i);
     lv[i]+=(Math.max(.2,target)-lv[i])*Math.min(1,dt*(target>lv[i]?24:6));const h=Math.max(.01,lv[i]*eq);
     bp.set(mid.x+cos(a)*11.2,h/2+.05,mid.z+sin(a)*11.2*.75);sc.set(1,h,1);m4.compose(bp,q,sc);bars.setMatrixAt(i,m4);bc.setHex(CY).lerp(hot,cl(lv[i]/7)).lerp(new THREE.Color(MG),i%2?.0:cl((lv[i]-3)/4)*.8).multiplyScalar(eq*(1-s.leave));bars.setColorAt(i,bc)}
    bars.instanceMatrix.needsUpdate=true;bars.instanceColor.needsUpdate=true;
    if(lamp){lamp.userData.busy=performance.now();lamp.position.copy(heart.position);lamp.intensity=(s.hush?0:20+beatS*60+s.flare*90)*(1-s.leave)}
    if(s.dropped&&!s.out&&Math.random()<dt*24)motes(1,1.4,.2,Math.random()<.5?'#3df2ff':'#ffffff',p=>p.set(mid.x+rand(-12,12),rand(0,.6),mid.z+rand(-9,9)),v=>v.set(0,rand(1.5,3.5),0),-1)},
   end(){K.freeL?.(lamp)}}});

 // =====================================================================================================
 // ROCKSTAR
 // =====================================================================================================
 let FLAKE=null,STAGE=null,CRACKP=null;
 function flake(){if(FLAKE)return FLAKE;const t=canvas(256,256,(g,w)=>{g.fillStyle='#ff2d95';g.fillRect(0,0,w,w);for(let i=0;i<2200;i++){const v=Math.random();g.fillStyle=v<.5?`rgba(255,255,255,${rand(.2,.7)})`:v<.8?`rgba(255,120,200,${rand(.3,.8)})`:`rgba(120,0,60,${rand(.2,.5)})`;g.fillRect(rand(0,w),rand(0,w),1.4,1.4)}});t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2,2);return FLAKE=t}
 function stageSky(){return STAGE||=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#050008');gr.addColorStop(.35,'#2a0430');gr.addColorStop(.48,'#9a0f6a');gr.addColorStop(.52,'#ff4fa8');gr.addColorStop(.56,'#3a0638');gr.addColorStop(1,'#060008');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let i=0;i<14;i++){const x=i/14*w+rand(0,40);const rg=g.createLinearGradient(x,h*.5,x,0);rg.addColorStop(0,'rgba(255,120,220,.35)');rg.addColorStop(1,'rgba(255,120,220,0)');g.fillStyle=rg;g.beginPath();g.moveTo(x-6,h*.5);g.lineTo(x+rand(-120,120)-30,0);g.lineTo(x+rand(-120,120)+30,0);g.lineTo(x+6,h*.5);g.fill()}
  for(let i=0;i<600;i++){g.fillStyle=`rgba(255,220,240,${rand(.15,.8)})`;g.fillRect(rand(0,w),rand(0,h*.46),1.3,1.3)}})}
 function crackP(){return CRACKP||=canvas(512,512,(g,w)=>{const c=w/2;g.strokeStyle='#ffffff';g.shadowColor='#ff2d95';g.shadowBlur=12;g.lineCap='round';
  for(let i=0;i<14;i++){let a=i/14*PI*2+rand(-.15,.15),x=c,y=c,r=0;g.lineWidth=6;g.beginPath();g.moveTo(x,y);while(r<230){r+=rand(14,30);a+=rand(-.35,.35);x=c+cos(a)*r;y=c+sin(a)*r;g.lineTo(x,y);g.lineWidth=Math.max(1.5,6-r/50)}g.stroke();
   if(i%2){g.lineWidth=2;g.beginPath();g.moveTo(c+cos(a)*r*.6,c+sin(a)*r*.6);g.lineTo(c+cos(a+.5)*r*.8,c+sin(a+.5)*r*.8);g.stroke()}}
  g.lineWidth=4;g.beginPath();g.arc(c,c,60,0,PI*2);g.stroke()})}
 function guitar(){const g=new THREE.Group(),inner=new THREE.Group();g.add(inner);
  const paint=new THREE.MeshPhysicalMaterial({color:0xffffff,map:flake(),metalness:.55,roughness:.22,clearcoat:1,clearcoatRoughness:.04,emissive:0x50001e,emissiveIntensity:.6});
  const ch=chrome(),black=new THREE.MeshStandardMaterial({color:0x0d0d10,roughness:.35,metalness:.3}),pearl=new THREE.MeshPhysicalMaterial({color:0xfff4fb,roughness:.25,metalness:.05,iridescence:1,iridescenceIOR:1.6,clearcoat:.6});
  const ex=(shape,depth,bevel)=>{const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:!!bevel,bevelThickness:bevel||0,bevelSize:bevel||0,bevelSegments:5,curveSegments:48});geo.translate(0,0,-depth/2);geo.computeVertexNormals();return geo};
  // body: an offset-waist shape, carved with bevelled edges
  const b=new THREE.Shape();b.moveTo(0,-.82);b.bezierCurveTo(.5,-.84,.78,-.62,.74,-.3);b.bezierCurveTo(.71,-.06,.5,.02,.52,.18);b.bezierCurveTo(.54,.36,.74,.42,.7,.62);b.bezierCurveTo(.66,.8,.5,.82,.42,.66);b.bezierCurveTo(.34,.5,.22,.42,.12,.44);
  b.lineTo(-.12,.44);b.bezierCurveTo(-.24,.44,-.3,.56,-.4,.74);b.bezierCurveTo(-.5,.94,-.74,.88,-.71,.62);b.bezierCurveTo(-.68,.4,-.5,.3,-.52,.12);b.bezierCurveTo(-.54,-.04,-.78,-.1,-.76,-.36);b.bezierCurveTo(-.74,-.66,-.46,-.84,0,-.82);
  mesh(ex(b,.12,.045),paint,inner);
  const pg=new THREE.Shape();pg.moveTo(-.12,.42);pg.lineTo(.1,.42);pg.bezierCurveTo(.3,.4,.5,.3,.46,.12);pg.bezierCurveTo(.42,-.05,.5,-.2,.36,-.4);pg.bezierCurveTo(.25,-.55,.05,-.5,-.05,-.36);pg.bezierCurveTo(-.2,-.22,-.42,-.25,-.46,-.02);pg.bezierCurveTo(-.5,.2,-.3,.32,-.12,.42);
  mesh(ex(pg,.012,0),pearl,inner,0,0,.1);
  // pickups with pole pieces, bridge with saddles, knobs and a switch
  for(const y of [-.08,.2]){mesh(new THREE.BoxGeometry(.34,.1,.04,4,2,2),black,inner,0,y,.12);for(let i=0;i<6;i++)mesh(new THREE.CylinderGeometry(.012,.012,.015,10),ch,inner,-.125+i*.05,y,.145).rotation.x=PI/2}
  mesh(new THREE.BoxGeometry(.4,.09,.035),ch,inner,0,-.4,.12);for(let i=0;i<6;i++)mesh(new THREE.BoxGeometry(.04,.05,.03),ch,inner,-.125+i*.05,-.39,.145);
  for(const [x,y] of [[.36,-.46],[.5,-.3],[.25,-.62]]){const kb=mesh(new THREE.CylinderGeometry(.05,.055,.06,24),ch,inner,x,y,.13);kb.rotation.x=PI/2}
  mesh(new THREE.CylinderGeometry(.012,.012,.12,8),ch,inner,-.45,.3,.15).rotation.x=.6;
  // neck, fretboard, frets and glowing inlays, headstock and tuners
  const nk=new THREE.Shape();nk.moveTo(-.1,.36);nk.lineTo(.1,.36);nk.lineTo(.085,2.38);nk.lineTo(-.085,2.38);nk.closePath();mesh(ex(nk,.08,.015),new THREE.MeshStandardMaterial({color:0xe2b877,roughness:.45}),inner,0,0,.04);
  const fb=new THREE.Shape();fb.moveTo(-.095,.4);fb.lineTo(.095,.4);fb.lineTo(.082,2.34);fb.lineTo(-.082,2.34);fb.closePath();mesh(ex(fb,.02,0),new THREE.MeshStandardMaterial({color:0x24130c,roughness:.7}),inner,0,0,.095);
  const scale=2.6,nut=2.34,fretY=n=>nut-scale*(1-Math.pow(2,-n/12));const inl=glow(0xff4fd8,1);
  for(let n=1;n<=22;n++){const y=fretY(n);if(y<.42)break;mesh(new THREE.BoxGeometry(.18,.008,.012),ch,inner,0,y,.11)}
  const dots=[3,5,7,9,15,17,19,21];for(const n of dots){const y=(fretY(n)+fretY(n-1))/2;if(y>.42)mesh(new THREE.CircleGeometry(.018,16),inl,inner,0,y,.107)}for(const dx of [-.04,.04])mesh(new THREE.CircleGeometry(.018,16),inl,inner,dx,(fretY(12)+fretY(11))/2,.107);
  const hs=new THREE.Shape();hs.moveTo(-.09,2.36);hs.lineTo(.09,2.36);hs.bezierCurveTo(.16,2.5,.2,2.7,.16,2.92);hs.bezierCurveTo(.1,3.0,-.02,3.0,-.06,2.92);hs.bezierCurveTo(-.12,2.72,-.06,2.55,-.09,2.36);mesh(ex(hs,.05,.012),paint,inner,0,0,.06);
  for(let i=0;i<6;i++){const y=2.45+i*.085;mesh(new THREE.CylinderGeometry(.018,.018,.06,12),ch,inner,.1+i*.008,y,.11).rotation.x=PI/2;const key=mesh(new THREE.BoxGeometry(.07,.04,.02),ch,inner,.2+i*.008,y,.04);mesh(new THREE.CylinderGeometry(.012,.012,.1,8),ch,inner,.15+i*.008,y,.04).rotation.z=PI/2;key.rotation.z=.1}
  // six glowing strings
  const strings=[];for(let i=0;i<6;i++){const x0=-.125+i*.05,x1=-.05+i*.02,len=nut-(-.39);const sm_=glow(0xffd6ef,.85);const st_=mesh(new THREE.CylinderGeometry(.005,.005,len,6),sm_,inner,(x0+x1)/2,(nut-.39)/2,.15);st_.rotation.z=Math.atan2(x0-x1,len);strings.push({m:st_,mat:sm_,v:0,x:(x0+x1)/2})}
  inner.position.y=-1;return {g,inner,paint,strings}}
 M.secret_rockstar=court=>stage(court,'rockstar',st=>{
  const {keep}=st,PK=0xff2d95,VI=0xa64dff;
  const sky=skyDome(stageSky(),keep),G=guitar();keep(G.g);G.g.visible=false;G.g.scale.setScalar(1.7);const A=V();
  const crack=keep(flatM(new THREE.PlaneGeometry(22,22),glow(PK,0,THREE.FrontSide,crackP()))),pool=keep(flatM(new THREE.PlaneGeometry(12,12),glow(PK,0,THREE.FrontSide,tex.soft)));
  // stage spotlights hanging over the court
  const spots=[0,1,2,3].map(i=>{const m=keep(new THREE.Mesh(new THREE.CylinderGeometry(.25,2.2,30,32,1,true),glow([PK,VI,0xffffff,PK][i],0,THREE.DoubleSide)));m.geometry.translate(0,-15,0);return {m,ph:i*1.7}});
  const lamp=K.pl?K.pl(PK,0,32):null;
  let pos=V(),slam=-1,embed=false,shards=null,spin=0,beam=0,kickN=0;const hold=V(),tmp=V();
  function shatter(at){shards=[];const mat=G.paint;for(let i=0;i<70;i++){const s=new THREE.Shape();s.moveTo(0,0);s.lineTo(rand(.2,.6),rand(-.1,.2));s.lineTo(rand(0,.4),rand(.3,.7));s.closePath();const geo=new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:false});
    const m=keep(new THREE.Mesh(geo,i%5?mat:G.strings[0].mat));m.position.copy(at).add(V(rand(-1.2,1.2),rand(0,4),rand(-1.2,1.2)));shards.push({m,v:V(rand(-9,9),rand(4,14),rand(-9,9)),w:V(rand(-9,9),rand(-9,9),rand(-9,9))})}}
  return {
   hit(k,t,a){const f=st.f,c=st.mid;
    if(k==='lead'){const s=G.strings[((a||0)%6+6)%6];s.v=1;if(!st.dropped&&G.g.visible)ring(pos.clone().setY(pos.y+1),'#ff4fd8',{max:2.6,flat:false,dur:.35,w:.05,o:.6})}
    else if(k==='beat'){for(const sp of spots)sp.pulse=1}
    else if(k==='hush'){flash('#000000',.3,.4);S('whoosh',.8)}
    else if(k==='drop'){slam=t}
    else if(k==='kick'){if(!embed)return;kickN++;const top=G.g.localToWorld(V(0,1.9,.2));pillar?.(V(top.x,0,top.z),kickN%2?'#ff4fd8':'#a64dff',{h:30,r:.5,dur:.45,o:.7});spark(top,['#ffffff','#ff2d95','#a64dff'],60,.8);beam=1;for(const s of G.strings)s.v=1}
    else if(k==='snare'){for(const sp of spots)sp.pulse=1.4;ring(V(c.x,.08,c.z),'#ff2d95',{max:12,dur:.5,w:.06,o:.7})}
    else if(k==='roll'){for(const s of G.strings)s.v=1.4}
    else if(k==='out'){const at=G.g.localToWorld(V(0,0,0));G.g.visible=false;shatter(at);flash('#ff9ad5',.6,.5);shake(.6);spark(at,['#ffffff','#ff2d95','#a64dff'],300,1.4);ring(V(at.x,.08,at.z),'#ff2d95',{max:18,dur:.9,w:.12});S('glass',1);S('shimmer',1)}},
   tick(s){const {t,dt,f,mid}=s;
    s.dim=s.hush?.88:s.dropped?.72-.2*s.flare:Math.min(.55,t*.14);sky.material.opacity=Math.min(.97,t/1.8)*(1-s.leave);sky.rotation.y+=dt*.015;
    // the guitar: rises out of the floor and floats, spinning slowly; held high in the hush; slammed on the drop
    G.g.visible=t>1&&!s.out;
    // it plays off to the scorer's side, close enough to read the detail and clear of the hoop
    A.copy(mid).addScaledVector(s.camF,-4.6).addScaledVector(s.camR,3.3);
    if(!embed){const r_=eo((t-1.1)/1.8);let y=-5+r_*8.6;if(s.hush)y+=sm((t-s.tl.hush)/.6)*2;
     pos.set(A.x,y,A.z);spin+=dt*(s.hush?0:1.1);hold.set(s.hush?sin(t*60)*.02:0,0,0);
     G.g.position.copy(pos).add(hold);G.g.rotation.set(s.hush?-.35:sin(t*1.4)*.12,spin,s.hush?.5:sin(t*.9)*.18)}
    if(slam>=0&&!embed){const k=cl((t-slam)/.14);G.g.position.y=pos.y+(2.65-pos.y)*k*k;G.g.rotation.x=-.35+k*.1;G.g.rotation.z=.5-k*.25;
     if(k>=1){embed=true;const at=V(G.g.position.x,0,G.g.position.z);flash('#ff4fa8',.8,.6);shake(1.1);crack.position.set(at.x,.08,at.z);s.flare=1.6;spark(V(at.x,.5,at.z),['#ffffff','#ff2d95','#a64dff'],260,1.3,{up:5});
      burst(V(at.x,.4,at.z),['#2a1a24','#4a3040','#ff2d95'],{n:90,sp:[4,11],t:tex.soft,size:.5,life:1.3,g:-14,up:5});ring(V(at.x,.08,at.z),'#ffffff',{max:10,dur:.5,w:.14});ring(V(at.x,.08,at.z),'#ff2d95',{max:20,dur:1,w:.1,delay:.05});
      L(V(at.x,2,at.z),'#ff2d95',260,44,.6);s.knock(at,12,'launch');S('slam');S('boom',1);for(let i=0;i<5;i++){const an=rand(0,PI*2),d=rand(4,11);setTimeout(()=>{try{bolt?.(V(at.x+cos(an)*d,0,at.z+sin(an)*d),{color:i%2?VI:PK,height:34,quiet:i>0})}catch{}},i*70)}}}
    if(embed&&!s.out){G.g.position.y=2.65+sin(t*30)*.02*s.pump;G.g.rotation.y+=dt*.05}
    // strings ring and glow
    for(const st_ of G.strings){st_.v=Math.max(0,st_.v-dt*3);st_.m.position.x=st_.x+sin(t*90)*.012*st_.v;st_.mat.opacity=.55+st_.v*.45;st_.m.scale.set(1+st_.v*2.5,1,1+st_.v*2.5)}
    G.paint.emissiveIntensity=s.hush?.2:.5+s.pump*1.2+s.flare;
    crack.material.opacity=embed&&!s.out?Math.min(1,.5+s.pump*.5+s.flare*.4):Math.max(0,crack.material.opacity-dt*2);pool.position.set(G.g.position.x,.07,G.g.position.z);pool.material.opacity=(embed?.4+s.pump*.4:G.g.visible?.15+s.pump*.2:0)*(1-s.leave);
    // spotlights sweep and flash
    for(const [i,sp] of spots.entries()){sp.pulse=Math.max(0,(sp.pulse||0)-dt*3);sp.m.position.set(mid.x+(i-1.5)*7,30,mid.z+2);sp.m.rotation.set(sin(t*.9+sp.ph)*.3,0,sin(t*1.2+sp.ph)*.35);sp.m.material.opacity=(s.hush?0:t>1.2?.025+sp.pulse*.07+(s.dropped?.025:0):0)*(1-s.leave)}
    beam=Math.max(0,beam-dt*3);
    if(lamp){lamp.userData.busy=performance.now();lamp.position.copy(G.g.position).setY(Math.max(1.5,G.g.position.y+1));lamp.intensity=(s.hush?5:20+s.pump*60+s.flare*100+beam*40)*(1-s.leave)}
    if(t<1.3&&Math.random()<dt*50)motes(2,.7,.22,i=>i?'#ff2d95':'#ffd6ef',p=>{const a=rand(0,PI*2),d=rand(1.5,2.5);p.set(f.x+cos(a)*d,rand(.2,2.2),f.z+sin(a)*d)},v=>v.set(rand(-1,1),rand(1,3),rand(-1,1)));
    if(embed&&!s.out&&Math.random()<dt*50)motes(1,1,.7,Math.random()<.6?'#ff2d95':'#a64dff',p=>{const a=rand(0,PI*2);p.set(G.g.position.x+cos(a)*1.4,rand(.2,1.6),G.g.position.z+sin(a)*1.4)},v=>v.set(rand(-.4,.4),rand(2,4.5),rand(-.4,.4)),-2,tex.soft);
    if(shards)for(const sh of shards){sh.v.y-=22*dt;sh.m.position.addScaledVector(sh.v,dt);if(sh.m.position.y<.05){sh.m.position.y=.05;sh.v.y*=-.3;sh.v.x*=.7;sh.v.z*=.7}sh.m.rotation.x+=sh.w.x*dt;sh.m.rotation.y+=sh.w.y*dt;sh.m.scale.setScalar(Math.max(.01,1-s.leave))}},
   end(){K.freeL?.(lamp)}}});

 // =====================================================================================================
 // TWIN TURBO
 // =====================================================================================================
 let CITY=null,CHEV=null,PORTAL=null;
 function citySky(){return CITY||=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#01030a');gr.addColorStop(.42,'#071a3a');gr.addColorStop(.5,'#1b6bff');gr.addColorStop(.52,'#7fd6ff');gr.addColorStop(.56,'#061226');gr.addColorStop(1,'#01030a');g.fillStyle=gr;g.fillRect(0,0,w,h);
  for(let x=0;x<w;){const bw=rand(14,40),bh=rand(20,110);g.fillStyle='#02060f';g.fillRect(x,h*.5-bh,bw,bh+2);for(let y=h*.5-bh+5;y<h*.5-4;y+=7)for(let xx=x+3;xx<x+bw-3;xx+=6)if(Math.random()<.35){g.fillStyle=Math.random()<.7?'rgba(127,214,255,.8)':'rgba(255,255,255,.9)';g.fillRect(xx,y,2.4,3)}x+=bw+rand(0,4)}
  g.strokeStyle='rgba(127,214,255,.25)';for(let i=0;i<60;i++){const y=rand(0,h*.4),x=rand(0,w);g.lineWidth=rand(.5,1.5);g.beginPath();g.moveTo(x,y);g.lineTo(x+rand(60,240),y);g.stroke()}
  for(let i=0;i<400;i++){g.fillStyle=`rgba(255,255,255,${rand(.2,.9)})`;g.fillRect(rand(0,w),rand(0,h*.4),1.2,1.2)}})}
 function chev(){if(CHEV)return CHEV;const t=canvas(256,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='#ffffff';g.shadowColor='#7fd6ff';g.shadowBlur=14;g.lineWidth=14;g.lineJoin='round';for(let y=40;y<h;y+=110){g.beginPath();g.moveTo(30,y+60);g.lineTo(w/2,y);g.lineTo(w-30,y+60);g.stroke()}g.lineWidth=6;g.strokeRect(6,6,w-12,h-12)});t.wrapT=THREE.RepeatWrapping;return CHEV=t}
 function portalTex(){return PORTAL||=canvas(512,512,(g,w)=>{const c=w/2;for(let i=0;i<9;i++){g.strokeStyle=i%2?'rgba(127,214,255,.8)':'rgba(255,255,255,.9)';g.shadowColor='#1b6bff';g.shadowBlur=20;g.lineWidth=10-i;g.beginPath();g.arc(c,c,230-i*22,i*.6,i*.6+PI*1.4);g.stroke()}
  const gr=g.createRadialGradient(c,c,0,c,c,200);gr.addColorStop(0,'rgba(200,240,255,.9)');gr.addColorStop(.5,'rgba(27,107,255,.35)');gr.addColorStop(1,'rgba(27,107,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)})}
 function car(){const g=new THREE.Group(),body=new THREE.Group();g.add(body);
  const paint=new THREE.MeshPhysicalMaterial({color:0x1660ff,metalness:.6,roughness:.28,clearcoat:1,clearcoatRoughness:.03,emissive:0x02123a,emissiveIntensity:.5});
  const carbon=new THREE.MeshStandardMaterial({color:0x101114,roughness:.45,metalness:.4}),glass=new THREE.MeshPhysicalMaterial({color:0x07101c,metalness:.4,roughness:.04,clearcoat:1}),ch=chrome();
  const ex=(shape,depth,bevel,seg=6)=>{const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel*.85,bevelSegments:seg,curveSegments:40});geo.translate(0,0,-depth/2);geo.computeVertexNormals();return geo};
  // lower body: low wedge nose, sculpted arches, kicked-up tail
  const s=new THREE.Shape();s.moveTo(-2.3,.3);s.lineTo(-2.34,.66);s.bezierCurveTo(-2.32,.84,-2.1,.88,-1.7,.88);s.lineTo(.7,.88);s.bezierCurveTo(1.3,.84,1.9,.66,2.3,.48);s.bezierCurveTo(2.4,.42,2.4,.34,2.3,.3);s.lineTo(1.8,.27);
  s.bezierCurveTo(1.8,.82,.96,.82,.96,.27);s.lineTo(-1.04,.27);s.bezierCurveTo(-1.04,.82,-1.88,.82,-1.88,.27);s.lineTo(-2.3,.3);
  mesh(ex(s,1.72,.14),paint,body);
  // cabin: a tinted glass bubble with a body-colour roof stripe
  const c=new THREE.Shape();c.moveTo(-1.55,.86);c.bezierCurveTo(-1.05,.92,-.7,1.22,-.2,1.27);c.bezierCurveTo(.25,1.29,.5,1.16,.98,.87);c.lineTo(-1.55,.86);mesh(ex(c,1.24,.1),glass,body);
  const rs=new THREE.Shape();rs.moveTo(-1.2,1.0);rs.bezierCurveTo(-.8,1.24,-.5,1.33,-.2,1.35);rs.bezierCurveTo(.15,1.36,.3,1.3,.5,1.2);rs.lineTo(.48,1.17);rs.bezierCurveTo(.2,1.3,-.5,1.3,-1.2,.97);mesh(ex(rs,.5,.03,3),paint,body);
  // carbon splitter, skirts, diffuser; wing with endplates; side mirrors
  mesh(new THREE.BoxGeometry(.5,.04,2.0),carbon,body,2.15,.24,0);for(const z of [-.97,.97])mesh(new THREE.BoxGeometry(1.9,.1,.08),carbon,body,-.04,.3,z);
  for(let i=0;i<5;i++)mesh(new THREE.BoxGeometry(.4,.14,.02),carbon,body,-2.25,.33,-.6+i*.3);
  mesh(new THREE.BoxGeometry(.42,.05,2.1),carbon,body,-2.08,1.24,0).rotation.z=-.08;for(const z of [-1.05,1.05])mesh(new THREE.BoxGeometry(.48,.24,.03),carbon,body,-2.08,1.18,z);for(const z of [-.5,.5])mesh(new THREE.BoxGeometry(.06,.36,.06),carbon,body,-2.0,1.02,z);
  for(const z of [-.78,.78]){mesh(new THREE.BoxGeometry(.04,.04,.18),carbon,body,.7,1.0,z*1.05);mesh(new THREE.SphereGeometry(.09,16,10),paint,body,.68,1.02,z*1.18).scale.set(1.2,.7,1)}
  // lights: LED strips up front, a full-width tail bar, exhaust tips
  const head=glow(0xe8f6ff,1),tail=glow(0xff2a3a,.95);
  for(const z of [-.62,.62]){const h=mesh(new THREE.BoxGeometry(.05,.05,.5),head,body,2.16,.53,z);h.rotation.y=z>0?-.25:.25;mesh(new THREE.BoxGeometry(.05,.02,.44),glow(0x7fd6ff,1),body,2.22,.46,z*1.02).rotation.y=z>0?-.25:.25}
  mesh(new THREE.BoxGeometry(.04,.05,1.7),tail,body,-2.36,.7,0);
  const pipes=[];for(const z of [-.32,.32]){const p=mesh(new THREE.CylinderGeometry(.08,.07,.22,20,1,true),ch,body,-2.38,.4,z);p.rotation.z=PI/2;pipes.push(V(-2.5,.4,z))}
  // wheels: rounded tyres, ten-spoke rims, glowing brake discs, calipers
  const tyreG=lathe([[.2,-.13],[.3,-.14],[.35,-.12],[.37,-.06],[.37,.06],[.35,.12],[.3,.14],[.2,.13]],40),tyreM=new THREE.MeshStandardMaterial({color:0x141416,roughness:.85});
  const discM=new THREE.MeshStandardMaterial({color:0x6b6f78,metalness:.9,roughness:.35,emissive:0xff5a1a,emissiveIntensity:0}),calM=new THREE.MeshPhysicalMaterial({color:0x7fd6ff,metalness:.3,roughness:.2,clearcoat:1});
  const wheels=[];for(const [x,z] of [[1.38,.92],[1.38,-.92],[-1.46,.92],[-1.46,-.92]]){const hub=new THREE.Group();hub.position.set(x,.37,z);body.add(hub);const spin=new THREE.Group();hub.add(spin);
   const t=mesh(tyreG,tyreM,spin);t.rotation.x=PI/2;const side=z>0?1:-1;
   mesh(new THREE.TorusGeometry(.24,.025,10,40),ch,spin,0,0,side*.1);for(let i=0;i<10;i++){const sp=mesh(new THREE.BoxGeometry(.035,.2,.02),ch,spin,0,0,side*.1);sp.rotation.z=i/10*PI*2;sp.position.set(cos(i/10*PI*2+PI/2)*.12,sin(i/10*PI*2+PI/2)*.12,side*.1)}
   mesh(new THREE.CylinderGeometry(.05,.05,.04,16),ch,spin,0,0,side*.11).rotation.x=PI/2;
   mesh(new THREE.CylinderGeometry(.2,.2,.03,32),discM,spin,0,0,side*.02).rotation.x=PI/2;mesh(new THREE.BoxGeometry(.12,.14,.07),calM,hub,-.14,.1,side*.04);wheels.push({hub,spin,front:x>0})}
  // underglow and nitro flames
  const under=flatM(new THREE.PlaneGeometry(5.4,3.2),glow(0x1b9bff,.7,THREE.FrontSide,tex.soft));under.position.y=-.32;g.add(under);
  const flames=pipes.map(p=>{const f=new THREE.Mesh(new THREE.ConeGeometry(.12,1.2,16,1,true),glow(0x9fe4ff,0,THREE.DoubleSide));f.rotation.z=PI/2;f.position.copy(p).add(V(-.6,0,0));body.add(f);return f});
  body.position.y=.02;return {g,body,paint,wheels,under,flames,pipes,discM,head,tail}}
 M.secret_turbo=court=>stage(court,'turbo',st=>{
  const {keep}=st,BL=0x1b9bff,IC=0x7fd6ff;
  const sky=skyDome(citySky(),keep),C=car();keep(C.g);C.g.scale.setScalar(1.45);C.g.visible=false;
  const portal=keep(new THREE.Mesh(new THREE.PlaneGeometry(7,7),glow(IC,0,THREE.DoubleSide,portalTex())));
  const ramp=keep(new THREE.Mesh(new THREE.PlaneGeometry(3.6,6),glow(IC,0,THREE.DoubleSide,chev())));
  // two glowing tyre trails on the floor
  const NT=260,trails=[0,1].map(()=>{const p=new Float32Array(NT*2*3),c=new Float32Array(NT*2*3),idx=[];for(let i=0;i<NT-1;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setIndex(idx);
   const m=keep(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side:THREE.DoubleSide})));m.frustumCulled=false;return {g,p,c,pts:[]}});
  const lamp=K.pl?K.pl(BL,0,26):null;
  const P=V(),vel=V(),tmp=V(),tgt=V(),P0=V(),P1=V(),port=V(),last=V();let a=-PI*.7,w=0,yaw=0,roll=0,pitch=0,nitro=0,jumpD=V(),launched=false,phase='in',heading=0,kickN=0,lightK=0,inited=false,trailOn=false,donutA=0;
  const C0=V(),wheelW=V(),trailCol=new THREE.Color(IC),trailHot=new THREE.Color(0xffffff);
  function pushTrail(tr,at,dir,on){tr.pts.unshift({x:at.x,z:at.z,dx:-dir.z,dz:dir.x,age:0,on});if(tr.pts.length>NT)tr.pts.pop()}
  return {
   hit(k,t){const f=st.f,c=st.mid;
    if(k==='beat'){lightK=Math.max(lightK,.6)}
    else if(k==='hush'){phase='rev';flash('#000000',.25,.35)}
    else if(k==='drop'){phase='jump';launched=true;nitro=1.6;P0.copy(P);jumpD.copy(C0).sub(P).setY(0).normalize();P1.copy(C0).addScaledVector(jumpD,5);ramp.position.copy(C0).addScaledVector(jumpD,-1.2).setY(.5);ramp.lookAt(V(C0.x,4,C0.z).addScaledVector(jumpD,6));
     flash('#9fe4ff',.6,.5);shake(.8);for(const p of C.pipes){const wp=C.body.localToWorld(p.clone());spark(wp,['#ffffff','#7fd6ff','#1b9bff'],80,1)}S('boom',1);S('whoosh',1)}
    else if(k==='kick'){kickN++;nitro=Math.max(nitro,.9);for(const p of C.pipes){const wp=C.body.localToWorld(p.clone());spark(wp,['#ffffff','#7fd6ff','#ff8a3a'],30,.6,{g:-2})}if(phase==='donut')ring(V(P.x,.08,P.z),'#7fd6ff',{max:6,dur:.45,w:.08,o:.7})}
    else if(k==='snare'){lightK=1.4}
    else if(k==='roll'){lightK=1.6}
    else if(k==='out'){phase='exit';port.copy(C0).addScaledVector(st.camR,-9).addScaledVector(st.camF,2);S('whoosh',1)}},
   tick(s){const {t,dt,f,mid,camR,camF}=s;
    s.dim=s.hush?.82:s.dropped?.68-.2*s.flare:Math.min(.5,t*.13);sky.material.opacity=Math.min(.97,t/1.8)*(1-s.leave);sky.rotation.y-=dt*.01;
    // the car's ground: a circle 8 m out in front, nearer than the far fence
    C0.copy(mid).addScaledVector(camF,-4);
    if(!inited){inited=true;port.copy(C0).addScaledVector(camR,-9).addScaledVector(camF,2);P.copy(port);last.copy(P)}
    // the portal it comes out of (and leaves through)
    const portA=phase==='exit'?Math.min(1,s.leave*3):t<2.4?sm(t/.8)*(1-sm((t-1.8)/.6)):0;portal.position.copy(port).setY(2.6);if(camera)portal.lookAt(camera.getWorldPosition(tmp));portal.rotation.z+=dt*3;portal.scale.setScalar(.4+portA*.9);portal.material.opacity=portA;
    C.g.visible=t>1.15&&!(phase==='exit'&&s.leave>.85);
    // where it wants to be
    if(phase==='in'||phase==='drift'){const R=6.4;if(t>1.15){w+=((t<2.2?.5:1.05+t*.07)-w)*Math.min(1,dt*2);a+=w*dt}tgt.copy(C0).addScaledVector(camR,cos(a)*R).addScaledVector(camF,sin(a)*R*.6);if(t<2.3){tmp.copy(port).lerp(tgt,sm((t-1.15)/1.15));tgt.copy(tmp)}phase=t>2.3?'drift':'in'}
    else if(phase==='rev'){w*=Math.pow(.02,dt)}
    else if(phase==='jump'){const k=cl((t-s.tl.drop)/1.8),k1=sm(k);tgt.copy(P0).lerp(P1,k1);const air=cl((k-.24)/.62);tgt.y=sin(air*PI)*7;roll=air>0&&air<1?sm(air)*PI*2:0;if(k>=1){phase='donut';donutA=Math.atan2(P.z-C0.z,P.x-C0.x);ring(V(P.x,.08,P.z),'#ffffff',{max:10,dur:.5,w:.12});ring(V(P.x,.08,P.z),'#1b9bff',{max:16,dur:.9,w:.1,delay:.05});spark(V(P.x,.3,P.z),['#ffffff','#7fd6ff'],160,1.1,{up:3});shake(.7);s.knock(P,8)}}
    else if(phase==='donut'){donutA+=dt*2.6;tgt.set(C0.x+cos(donutA)*4.4,0,C0.z+sin(donutA)*4.4*.7)}
    else if(phase==='exit'){tgt.copy(port)}
    if(phase!=='rev'){const rate=phase==='jump'?60:phase==='exit'?7:8;P.lerp(tgt,Math.min(1,dt*rate))}
    vel.copy(P).sub(last).divideScalar(Math.max(dt,1e-3));last.copy(P);const spd=Math.hypot(vel.x,vel.z);
    // heading: along the motion, drifting tail-out on the circles; nose to the scorer while it revs
    let want=heading;if(phase==='rev'){want=Math.atan2(-(f.z-P.z),f.x-P.x)}else if(spd>.5){want=Math.atan2(-vel.z,vel.x);if(phase==='drift'||phase==='donut')want+=(phase==='donut'?.95:.55)}if(phase==='jump')want=Math.atan2(-jumpD.z,jumpD.x);
    let d=want-heading;d=Math.atan2(sin(d),cos(d));heading+=d*Math.min(1,dt*(phase==='jump'?20:5));
    pitch=phase==='rev'?sin(t*34)*.03-.05:phase==='jump'&&P.y>.3?-.12:Math.max(-.08,Math.min(.08,-d*.1));
    C.g.position.set(P.x,P.y,P.z);C.g.rotation.set(0,heading,0);C.body.rotation.set(roll,0,pitch+(phase==='drift'||phase==='donut'?0:0));C.body.rotation.x=roll+(phase==='drift'||phase==='donut'?-.06:0);
    for(const wh of C.wheels){wh.spin.rotation.z-=dt*(phase==='rev'?40:spd*2.4+(phase==='donut'?12:0));if(wh.front)wh.hub.rotation.y=phase==='drift'||phase==='donut'?-.45:0}
    C.discM.emissiveIntensity=Math.min(2,(phase==='rev'?2:spd*.1)+nitro);
    nitro=Math.max(0,nitro-dt*1.4);for(const fl of C.flames){fl.material.opacity=Math.min(1,nitro*.9+(phase==='rev'&&sin(t*30)>.6?.7:0));fl.scale.set(1,.6+nitro*1.4+rand(0,.2),1)}
    lightK=Math.max(0,lightK-dt*3);C.head.opacity=.7+lightK*.3;C.under.material.opacity=(.4+s.pump*.5+lightK*.2)*(C.g.visible?1:0)*(P.y>.5?.3:1);C.paint.emissiveIntensity=.4+s.pump*.6;
    // tyre trails: written by the rear wheels while it is on the ground
    const onG=C.g.visible&&P.y<.15&&phase!=='rev',dir=V(cos(heading),0,-sin(heading));
    for(const [i,tr] of trails.entries()){const wl=C.wheels[2+i].hub.getWorldPosition(wheelW);pushTrail(tr,wl,dir,onG&&(phase==='drift'||phase==='donut'||phase==='in'));
     for(const p of tr.pts)p.age+=dt;const n=tr.pts.length;for(let j=0;j<NT;j++){const q=tr.pts[Math.min(j,n-1)]||{x:P.x,z:P.z,dx:0,dz:0,age:9,on:false},o=j*6,hw=.2;
      tr.p[o]=q.x+q.dx*hw;tr.p[o+1]=.05;tr.p[o+2]=q.z+q.dz*hw;tr.p[o+3]=q.x-q.dx*hw;tr.p[o+4]=.05;tr.p[o+5]=q.z-q.dz*hw;
      const fade=j<n&&q.on?Math.exp(-q.age*.5)*(1-s.leave):0,hk=Math.exp(-q.age*5);for(const oo of [0,3]){tr.c[o+oo]=(trailCol.r+(trailHot.r-trailCol.r)*hk)*fade;tr.c[o+oo+1]=(trailCol.g+(trailHot.g-trailCol.g)*hk)*fade;tr.c[o+oo+2]=(trailCol.b+(trailHot.b-trailCol.b)*hk)*fade}}
     tr.g.attributes.position.needsUpdate=true;tr.g.attributes.color.needsUpdate=true}
    if(onG&&(phase==='drift'||phase==='donut')&&Math.random()<dt*40)for(let i=0;i<2;i++){const wl=C.wheels[2+i].hub.getWorldPosition(V());motes(1,1.2,1.1,'#5a7a99',p=>p.copy(wl).setY(.3),v=>v.set(rand(-.6,.6),rand(.4,1.2),rand(-.6,.6)),-.4,tex.soft)}
    // the ramp shows up for the jump
    const rk=phase==='jump'?1-cl((t-s.tl.drop-1)/.6):0;ramp.material.opacity=rk*.85;ramp.material.map.offset.y-=dt*2;
    if(lamp){lamp.userData.busy=performance.now();lamp.position.copy(P).setY(P.y+1.2);lamp.intensity=C.g.visible?(25+s.pump*40+nitro*40)*(1-s.leave):0}
    if(t<1.3&&Math.random()<dt*50)motes(2,.7,.22,i=>i?'#7fd6ff':'#ffffff',p=>{const an=rand(0,PI*2),dd=rand(1.5,2.5);p.set(f.x+cos(an)*dd,rand(.2,2.2),f.z+sin(an)*dd)},v=>v.set(rand(-1,1),rand(1,3),rand(-1,1)));
    if(s.dropped&&!s.out&&Math.random()<dt*20)motes(1,1.6,.2,Math.random()<.5?'#7fd6ff':'#ffffff',p=>p.set(mid.x+rand(-14,14),rand(0,1),mid.z+rand(-10,10)),v=>v.set(0,rand(1,3),0),-1)},
   end(){K.freeL?.(lamp)}}});

 // the stage and helpers are shared with fx-secret3.mjs
 return {makers:M,stage,kit:{canvas,glow,sprite,lathe,mesh,flatM,chrome,spark,motes,skyDome,cl,sm,eo}}}
