// Secret effects. "Toxic Toll": a green orb charges in the scorer's hand, a glowing engraved bell grows out of it
// and flies big loops around the court, tumbling the whole time and getting knocked into a new spin on every hit. On the
// drops the whole world goes black under a toxic-green sky and the bell turns into a dark shape with a green glow.
//
// Music: if a song file is in the song slot (SONG_URL) it plays that, timed by SONG_CUE. Without a file it plays the
// original riff in audio.mjs (tollSong).
import {SECRETS} from './fx-list2.mjs?v=12';
import {tier} from './perf.mjs?v=10';
import {TOLL} from './audio.mjs?v=16';
export {SECRETS};
export const SONG_URL='/src/hoops/audio/toxic-toll.mp3';
// The timeline for the clip in the song slot (12.3 s of "get busy (slowed + reverb)" from 106.24 s, the part the
// reference video uses). Times are seconds into the effect. The song comes in at 0.88 s, from 0.915 s into the clip,
// so the effect lines up with the video. Each phrase (4.1 s): three quick hits, a hit, then a big boom. The 2nd and
// 3rd phrases turn the world green for about 0.8 s. Change these if you swap the clip, or set SONG_CUE=null to let
// the game find the beats by itself.
export const SONG_CUE={at:.88,from:.915,events:[[.98,'hit'],[1.14,'hit'],[1.29,'hit'],[2.12,'hit'],[2.79,'boom'],
 [5.1,'hit'],[5.22,'green',.78],[5.28,'hit'],[5.43,'hit'],[6.41,'hit'],[6.88,'boom'],[8.38,'hit'],
 [9.12,'green',.85],[9.21,'hit'],[9.37,'hit'],[9.52,'hit'],[10.5,'hit'],[10.98,'boom']]};
export function secretMakers(K,renderer,sfx){
 const {THREE,V,rand,ease,particles,flash,shake,add,remove,rimOf,RIM_X,nearPlayers,body,scene,camera,tex,burst,ring,pillar,L,S,bolt}=K;
 const PI=Math.PI,sin=Math.sin,cos=Math.cos;
 const GREEN=0x3dff4a,LIME=0xb6ff9a;
 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t};

 // ---------- textures (made once) ----------
 // an original rune alphabet: little geometric marks built from lines, arcs and dots
 function glyph(g,x,y,s,k){g.beginPath();const a=s*.42;
  switch(k%8){case 0:g.moveTo(x-a,y+a);g.lineTo(x,y-a);g.lineTo(x+a,y+a);g.moveTo(x-a*.5,y+a*.1);g.lineTo(x+a*.5,y+a*.1);break;
   case 1:g.arc(x,y,a*.8,0,PI*2);g.moveTo(x,y-a);g.lineTo(x,y+a);break;
   case 2:g.moveTo(x-a,y-a);g.lineTo(x+a,y-a*.3);g.lineTo(x-a,y+a*.3);g.lineTo(x+a,y+a);break;
   case 3:g.moveTo(x-a,y);g.lineTo(x,y-a);g.lineTo(x+a,y);g.lineTo(x,y+a);g.closePath();g.moveTo(x,y-a*.3);g.lineTo(x,y+a*.3);break;
   case 4:g.moveTo(x-a,y-a);g.lineTo(x-a,y+a);g.lineTo(x+a,y+a);g.moveTo(x-a,y);g.lineTo(x+a*.6,y-a*.8);break;
   case 5:g.arc(x,y+a*.3,a*.6,PI,0);g.moveTo(x,y-a);g.lineTo(x,y+a);break;
   case 6:g.moveTo(x-a,y+a);g.lineTo(x+a,y-a);g.moveTo(x-a,y-a);g.lineTo(x+a,y+a);g.moveTo(x-a,y);g.arc(x,y,a*.25,0,PI*2);break;
   default:g.moveTo(x-a,y-a);g.lineTo(x+a,y-a);g.lineTo(x,y+a);g.closePath();g.moveTo(x,y-a*.1);g.arc(x,y-a*.1,a*.15,0,PI*2)}g.stroke()}
 // the bell's skin: aged green bronze with patina, brushed streaks, engraved bands, a rune frieze and rivets.
 // Canvas top = crown, bottom = lip (the lathe runs lip to crown).
 const BANDS=[[492,14],[454,6],[300,10],[186,6],[96,8]];
 // 2093's bell: blackened gunmetal, scratched and brushed, with silver-edged bands, a glowing rune frieze and
 // green energy veins running up from the lip. Same layout as skin(): canvas top = crown, bottom = lip.
 let SKIN93=null,DARK93=null;
 // one shared material for the dark bell (kept between runs so its shader is only compiled once)
 function dark93(){if(DARK93)return DARK93;const S=skin93();DARK93=new THREE.MeshStandardMaterial({map:S.color,bumpMap:S.color,bumpScale:.05,emissive:0xffffff,emissiveMap:S.glow,emissiveIntensity:2.2,metalness:.82,roughness:.3,side:THREE.DoubleSide});DARK93.userData.shared=true;return DARK93}
 function skin93(){if(SKIN93)return SKIN93;
  const veins=[];for(let i=0;i<9;i++){const pts=[];let x=i*114+rand(10,90),y=500;while(y>200){pts.push([x,y]);x+=rand(-18,18);y-=rand(14,30)}veins.push(pts)}
  const runes=(g)=>{for(let i=0;i<16;i++)glyph(g,32+i*64,380,44,i*5+2)};
  const vein=(g,lw)=>{g.lineWidth=lw;for(const pts of veins){g.beginPath();pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}};
  const color=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1a2436');gr.addColorStop(.5,'#0c1322');gr.addColorStop(1,'#05080f');g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(let i=0;i<6000;i++){const v=rand(0,40)|0;g.fillStyle='rgba('+v+','+(v+rand(5,25)|0)+','+(v+rand(20,50)|0)+','+rand(.08,.3)+')';const z=rand(1,4);g.fillRect(rand(0,w),rand(0,h),z,z)}
   g.globalAlpha=.1;for(let i=0;i<320;i++){g.strokeStyle=Math.random()<.5?'#c8d4ea':'#000000';g.lineWidth=rand(.5,1.4);const x=rand(0,w);g.beginPath();g.moveTo(x,rand(0,h));g.lineTo(x+rand(-5,5),rand(0,h));g.stroke()}
   g.globalAlpha=.25;g.strokeStyle='#9fb0cc';for(let i=0;i<90;i++){const x=rand(0,w),y=rand(0,h);g.lineWidth=rand(.5,1.2);g.beginPath();g.moveTo(x,y);g.lineTo(x+rand(-25,25),y+rand(-6,6));g.stroke()}g.globalAlpha=1;
   for(const [y,hh] of BANDS){g.fillStyle='#03050a';g.fillRect(0,y-hh/2-4,w,hh+8);g.fillStyle='#6f7f9a';g.fillRect(0,y-hh/2-4,w,2);g.fillRect(0,y+hh/2+2,w,2);g.fillStyle='#2bd63a';g.fillRect(0,y-1.5,w,3);
    g.fillStyle='#c9d3e3';for(let x=10;x<w;x+=36){g.beginPath();g.arc(x,y-hh/2-10,2.4,0,PI*2);g.arc(x+18,y+hh/2+10,2.4,0,PI*2);g.fill()}}
   g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,340,w,82);g.strokeStyle='#7dff7a';g.lineWidth=4;g.lineCap='round';g.lineJoin='round';runes(g);
   g.strokeStyle='rgba(61,255,74,.55)';g.lineCap='round';vein(g,2.2);
   g.strokeStyle='rgba(160,180,210,.35)';g.lineWidth=3;for(let i=0;i<24;i++){const x=i*42.7+21;g.beginPath();g.moveTo(x,24);g.lineTo(x,80);g.stroke()}});
  const glow=canvas(1024,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.shadowColor='#3dff4a';g.shadowBlur=14;
   for(const [y] of BANDS){g.fillStyle='#3dff4a';g.fillRect(0,y-1.5,w,3)}g.strokeStyle='#c8ffbf';g.lineWidth=4;g.lineCap='round';g.lineJoin='round';runes(g);g.strokeStyle='#3dff4a';vein(g,2.4)});
  glow.colorSpace=THREE.SRGBColorSpace;return SKIN93={color,glow}}
 let SKIN=null;
 function skin(){if(SKIN)return SKIN;
  const color=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#2a9a38');gr.addColorStop(.55,'#167a26');gr.addColorStop(1,'#0c4d17');g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(let i=0;i<5200;i++){const s=rand(1,5);g.fillStyle=`rgba(${rand(20,120)|0},${rand(150,255)|0},${rand(60,140)|0},${rand(.05,.22)})`;g.fillRect(rand(0,w),rand(0,h),s,s)}
   g.globalAlpha=.12;for(let i=0;i<260;i++){g.strokeStyle=Math.random()<.5?'#ffffff':'#001a05';g.lineWidth=rand(.5,1.6);const x=rand(0,w);g.beginPath();g.moveTo(x,rand(0,h));g.lineTo(x+rand(-6,6),rand(0,h));g.stroke()}g.globalAlpha=1;
   for(const [y,hh] of BANDS){g.fillStyle='#04220a';g.fillRect(0,y-hh/2-3,w,hh+6);const bg=g.createLinearGradient(0,y-hh/2,0,y+hh/2);bg.addColorStop(0,'#c8ffbf');bg.addColorStop(.5,'#3dff4a');bg.addColorStop(1,'#0f6a1e');g.fillStyle=bg;g.fillRect(0,y-hh/2,w,hh);
    g.fillStyle='#e6ffe0';for(let x=8;x<w;x+=32){g.beginPath();g.arc(x,y-hh/2-7,2.6,0,PI*2);g.arc(x+16,y+hh/2+7,2.6,0,PI*2);g.fill()}}
   g.fillStyle='rgba(0,20,6,.55)';g.fillRect(0,330,w,100);g.strokeStyle='#b6ff9a';g.lineWidth=4;g.lineCap='round';g.lineJoin='round';for(let i=0;i<16;i++)glyph(g,32+i*64,380,46,i*3+1);
   g.strokeStyle='rgba(182,255,154,.55)';g.lineWidth=3;for(let i=0;i<32;i++){const x=i*32+16;g.beginPath();g.moveTo(x,20);g.lineTo(x+10,70);g.stroke()}
   g.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<24;i++){g.beginPath();g.arc(rand(0,w),rand(120,280),rand(6,22),0,PI*2);g.fill()}});
  const glow=canvas(1024,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.shadowColor='#3dff4a';g.shadowBlur=18;
   for(const [y,hh] of BANDS){g.fillStyle='#3dff4a';g.fillRect(0,y-hh/2,w,hh)}g.strokeStyle='#d8ffd0';g.lineWidth=5;g.lineCap='round';g.lineJoin='round';for(let i=0;i<16;i++)glyph(g,32+i*64,380,46,i*3+1)});
  glow.colorSpace=THREE.SRGBColorSpace;return SKIN={color,glow}}
 // ---------- the bell ----------
 let PROFILE=null,GEO=null;
 function geo(){if(GEO)return GEO;PROFILE=[[1.06,0],[1.02,.05],[.9,.16],[.76,.34],[.66,.56],[.6,.8],[.56,1.05],[.54,1.25],[.5,1.4],[.4,1.52],[.24,1.6],[0,1.63]].map(([x,y])=>new THREE.Vector2(x,y));return GEO=new THREE.LatheGeometry(PROFILE,72)}
 const glowM=c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false});
 function makeBell(small=false){const g=new THREE.Group(),S_=skin();
  const metal=small?new THREE.MeshStandardMaterial({color:0x2bdc3a,emissive:GREEN,emissiveIntensity:.9,metalness:.6,roughness:.3,side:THREE.DoubleSide})
   :new THREE.MeshStandardMaterial({map:S_.color,bumpMap:S_.color,bumpScale:.035,emissive:0xffffff,emissiveMap:S_.glow,emissiveIntensity:1.1,metalness:.72,roughness:.32,side:THREE.DoubleSide});
  const b=new THREE.Mesh(geo(),metal);b.position.y=-.8;g.add(b);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(1.05,.06,10,72),glowM(LIME));lip.rotation.x=PI/2;lip.position.y=-.78;g.add(lip);
  const crown=new THREE.Mesh(new THREE.TorusGeometry(.2,.07,10,32),metal);crown.position.y=.98;g.add(crown);
  const clap=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),glowM(LIME));clap.position.y=-.58;g.add(clap);
  let shellM=null,halo=null;
  if(!small){const rod=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,1.2,8),metal);rod.position.y=.05;g.add(rod);
   // horns on the crown: two curved spikes
   for(const s of [-1,1]){const h=new THREE.Mesh(new THREE.ConeGeometry(.09,.55,10),metal);h.position.set(s*.28,1.05,0);h.rotation.z=-s*.7;g.add(h)}
   shellM=new THREE.MeshBasicMaterial({color:0x6dff6a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side:THREE.DoubleSide});
   const shell=new THREE.Mesh(geo(),shellM);shell.position.y=-.8;shell.scale.setScalar(1.04);g.add(shell)}
  halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:GREEN,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));halo.scale.setScalar(small?2:4.6);g.add(halo);
  return {g,shellM,halo,clap}}

 // ---------- the world going dark under a green sky ----------
 // the sky shell ignores tone mapping, everything else follows the exposure. Several bells share one level.
 const dims=new Set();let baseExp=1;
 function dimStart(o){if(!dims.size)baseExp=renderer?.toneMappingExposure??1;dims.add(o)}
 function dimApply(){if(!renderer)return;let f=0;for(const o of dims)f=Math.max(f,o.v);renderer.toneMappingExposure=baseExp*(1-.95*f)}
 function dimEnd(o){if(!dims.delete(o))return;dimApply();if(!dims.size&&renderer)renderer.toneMappingExposure=baseExp}
 function greenSky(){const m=new THREE.Mesh(new THREE.SphereGeometry(376,48,24),new THREE.MeshBasicMaterial({color:GREEN,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false}));m.frustumCulled=false;m.renderOrder=-4;scene.add(m);return m}

 // ---------- how loud the song is right now (drives the glow) ----------
 function level0(an){const fd=new Uint8Array(an.frequencyBinCount);return ()=>{an.getByteFrequencyData(fd);let all=0;for(let i=1;i<160;i++)all+=fd[i];return Math.min(1,all/159/140)}}

 const M={};
 // get the songs early so other players hear them the moment the effect fires
 setTimeout(()=>{try{sfx?.preloadFile?.(SONG_URL);sfx?.preloadFile?.(SONG_2093)}catch{}},5000);
 // paint 2093's big canvas textures ahead of time, one per idle slot, so the effect doesn't hitch when it starts
 {const idle=window.requestIdleCallback?f=>requestIdleCallback(f,{timeout:400}):f=>setTimeout(f,50);const up=t=>{try{renderer?.initTexture?.(t)}catch{}};
  const jobs=[()=>{const s=skin93();up(s.color);up(s.glow)},()=>up(nightSky()),()=>up(cracks()),()=>up(spiral()),
   // and compile the dark bell's shader against the park's lights, so the slam doesn't hitch when the bell first shows
   ()=>{if(!renderer?.compileAsync||!camera)return;const b=makeBell();b.g.traverse(n=>{if(n.isMesh&&n.material?.map)n.material=dark93()});renderer.compileAsync(b.g,camera,scene).catch(()=>{})}];
  const go=()=>{const j=jobs.shift();if(!j)return;try{j()}catch{}idle(go)};setTimeout(()=>idle(go),6000)}
 M.secret_toll=(court)=>{
  sfx?.initAudio?.();
  const p=sfx?.playFile?sfx.playFile(SONG_URL,SONG_CUE?{at:SONG_CUE.at,from:SONG_CUE.from}:{}):null;
  if(p?.then)p.then(song=>run(court,song),()=>run(court,null));else run(court,null)};

 function run(court,song){
  const r=rimOf(court),ctr=court.group.localToWorld(V(RIM_X-6,0,0));
  // the one who scored: the player closest to the hoop (falls back to a spot in front of the rim)
  const who=nearPlayers(r,22).sort((a,b)=>a.pos.distanceTo(r)-b.pos.distanceTo(r))[0]||null;
  const feet=()=>who?who.pos:ctr;
  const B=makeBell(),sk=greenSky(),SC=2.3,me={v:0};
  B.g.scale.setScalar(.01);scene.add(B.g);
  // a green light that travels with the bell, and a glow on the floor under it
  const lamp=K.pl?K.pl(GREEN,0,26):null;
  const spot=new THREE.Mesh(new THREE.PlaneGeometry(7,7),new THREE.MeshBasicMaterial({map:tex.soft,color:GREEN,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));spot.rotation.x=-PI/2;scene.add(spot);
  // the green orb in the player's hand: it charges first, the bell grows out of it
  const orb=new THREE.Group(),orbCore=new THREE.Mesh(new THREE.SphereGeometry(.17,16,12),glowM(LIME)),
   orbGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:GREEN,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  orbGlow.scale.setScalar(1.1);orb.add(orbCore,orbGlow);orb.scale.setScalar(.01);scene.add(orb);
  const END=song?song.dur+.5:TOLL.end;
  if(!song)S('tollSong',1);S('charge',.9,.6);
  const ev=song?(SONG_CUE?SONG_CUE.events.map(([t,k,d])=>({t,k,d})):(song.events||[]).filter(e=>e.t<song.dur-.8).map(e=>({t:e.t,k:e.k==='big'?'green':'hit',d:.8})))
   :[];if(!song)for(let p=0;p<3;p++)TOLL.hits.forEach((h,i)=>{const t=TOLL.start+p*TOLL.phrase+h;if(i<4)ev.push({t,k:'hit'});else{ev.push({t,k:'boom'});if(p)ev.push({t:t-.05,k:'green',d:.8})}});
  ev.sort((a,b)=>a.t-b.t);
  const live=song?level0(song.an):null;
  let spin=PI*.9,midSet=false;const mid=V();
  const camR=V(),camF=V(),tmp=V(),pa=V(),pb=V(),last=V(),home=V(),born=V();
  const q=new THREE.Quaternion(),dq=new THREE.Quaternion(),w=V(rand(-1,1),rand(-1,1),rand(-1,1)).normalize().multiplyScalar(3.5),axis=V();
  let next=0,glow=0,pop=0,dip=0,dim=0,dimUntil=-1,dimOn=false,gone=false,capY=99,greens=0,first=true;
  // the highest the bell can float and still be in the top part of my view
  function capFor(pos){if(!camera)return 99;pa.copy(pos).project(camera);pb.copy(pos).setY(pos.y-1).project(camera);if(pa.z>1||pa.z<-1||Math.abs(pa.x)>1.4)return 99;const dy=pa.y-pb.y;if(dy<=1e-4)return 99;return pos.y-(pa.y-.32)/dy}
  function kick(s){axis.set(rand(-1,1),rand(-1,1),rand(-1,1)).normalize();w.addScaledVector(axis,s)}
  function trail(at){particles({count:1,life:.6,size:1.5,gravity:0,drag:.9,tex:tex.soft,make:(i,p,v,c)=>{p.set(at.x+rand(-.4,.4),at.y+rand(-.4,.4),at.z+rand(-.4,.4));v.set(0,0,0);c.set('#1c9a2a')}});
   particles({count:1,life:1,size:.35,gravity:-1,drag:.97,tex:tex.star,make:(i,p,v,c)=>{p.set(at.x+rand(-1,1),at.y+rand(-1.2,.6),at.z+rand(-1,1));v.set(rand(-.5,.5),rand(-.5,.5),rand(-.5,.5));c.set('#d8ffd0')}})}
  function aura(at,n=3){particles({count:n,life:.9,size:1.8,gravity:-.6,drag:.95,tex:tex.soft,make:(i,p,v,c)=>{p.set(at.x+rand(-1.2,1.2),at.y+rand(-1.6,.9),at.z+rand(-1.2,1.2));v.set(rand(-.6,.6),rand(.1,1),rand(-.4,.4));c.set(i%3?'#178a24':'#4cd65a')}})}
  function hit(e,t){const at=B.g.position.clone();
   if(e.k==='hit'){glow=Math.max(glow,1);pop=Math.max(pop,.55);kick(rand(5,8));
    burst(at,['#3dff4a','#b6ff9a','#ffffff'],{n:40,sp:[2,6],t:tex.star,size:.18,life:.7,g:-2});L(at,'#3dff4a',60,22,.3);
    if(first){first=false;burst(orb.position,['#3dff4a','#ffffff'],{n:60,sp:[1,5],t:tex.star,size:.2,life:.8,g:-1});ring(orb.position,'#b6ff9a',{max:3,flat:false,dur:.4,w:.1})}}
   else if(e.k==='boom'){glow=1.6;pop=1;dip=1;ring(V(at.x,.08,at.z),'#b6ff9a',{max:12,dur:.9,w:.1});kick(rand(9,13));shake(.35);
    ring(at,'#b6ff9a',{max:6,flat:false,dur:.5,w:.1});ring(at,'#3dff4a',{max:9,flat:false,dur:.7,w:.05,delay:.05});
    burst(at,['#3dff4a','#b6ff9a','#ffffff'],{n:160,sp:[4,12],t:tex.star,size:.26,life:1.1,g:-3});L(at,'#3dff4a',180,40,.6);
    const fl=feet();ring(V(fl.x,.08,fl.z),'#3dff4a',{max:10,dur:.8,w:.08})}
   else if(e.k==='green'){greens++;dimUntil=t+(e.d||.8);glow=1.8;pop=1;kick(10);flash('#3dff4a',.25,.45);shake(.45);
    const fl=feet();ring(V(fl.x,.08,fl.z),'#3dff4a',{max:16,dur:1,w:.1});
    for(let i=0;i<2;i++){const a=rand(0,PI*2),d=rand(3,7);setTimeout(()=>{try{bolt?.(V(fl.x+cos(a)*d,0,fl.z+sin(a)*d),{color:GREEN,height:34,quiet:i>0})}catch{}},i*140)}
    for(const pl of nearPlayers(fl,10))if(pl!==who)body(pl.group,'stumble',.5)}}
  const job=add(END+8,(k,t0,dt)=>{
   const sc0=song?.pos?.(),t=sc0!=null&&!(t0>.6&&sc0<.05)?Math.max(0,sc0):t0;if(t>=END){job.t=job.dur;return}
   const level=live?live():0;while(next<ev.length&&t>=ev[next].t){hit(ev[next],t);next++}
   glow=Math.max(0,glow-dt*1.6);pop=Math.max(0,pop-dt*3.2);
   const leave=Math.max(0,(t-(END-.7))/.7);
   if(leave>0&&!gone){gone=true;const at=B.g.position.clone();burst(at,['#3dff4a','#b6ff9a','#ffffff'],{n:300,sp:[4,16],t:tex.star,size:.28,life:1.4,g:-2});flash('#b6ff9a',.25,.5);S('shimmer',1)}
   // where things are: the orb at the hand, the bell up beside the player's head, toward my side of them
   const f=feet();if(camera){camera.getWorldDirection(camF);camF.y=0;camF.normalize();camR.set(-camF.z,0,camF.x)}else{camF.set(0,0,-1);camR.set(1,0,0)}
   orb.position.set(f.x,f.y+1.15,f.z).addScaledVector(camR,.5).addScaledVector(camF,-.35);
   const charge=Math.min(1,t/.85);orb.scale.setScalar(Math.max(.01,(.4+.6*ease(charge))*(1+.25*sin(t*14)*(1-charge)+.3*pop)*(1-leave)));
   orbGlow.material.opacity=.6+.4*Math.max(glow*.6,charge*(1-charge)*4);orbCore.material.opacity=.9;
   // wander: a slow loop around its spot, never still
   // flight: a big loop around the whole court, faster on the hits; dips on the booms, climbs and swells on the drops
   dip=Math.max(0,dip-dt*1.6);if(t>1.2)spin+=dt*(.5+glow*.9+level*.4);
   // the loop is centred over the court in front of the player, so it stays in view as it sweeps side to side
   tmp.set(f.x,0,f.z).addScaledVector(camF,13);if(!midSet){mid.copy(tmp);midSet=true}else mid.lerp(tmp,Math.min(1,dt*1.2));
   home.copy(mid).addScaledVector(camR,cos(spin)*10).addScaledVector(camF,sin(spin)*4);home.y=f.y+7.5+sin(t*1.3)*.7+cos(t*.47)*.4-sin(dip*PI)*3+dim*1.6;
   if(camera){tmp.copy(home).sub(camera.position);const d=tmp.length();if(d<18)home.copy(camera.position).addScaledVector(tmp,18/Math.max(d,1e-3))}
   {const c=capFor(home);capY+=(Math.max(f.y+3.5,c)-capY)*Math.min(1,dt*3);if(home.y>capY)home.y=capY}
   // the bell grows out of the orb (from 0.9 s), then floats to its spot; on the way out it shoots up
   const grow=ease(Math.min(1,Math.max(0,(t-.9)/1.1)));
   if(t<.9)born.copy(orb.position);
   tmp.lerpVectors(born,home,grow);if(grow>=1){B.g.position.lerp(home,Math.min(1,dt*4))}else B.g.position.copy(tmp);
   B.g.position.y+=leave*leave*dt*90;
   B.g.scale.setScalar(SC*Math.max(.01,grow)*(1+.12*pop+.05*level+.2*dim)*(1-leave*.5));
   const bp=B.g.position;if(lamp){lamp.userData.busy=performance.now();lamp.position.copy(bp);lamp.intensity=(25+glow*55+level*30)*grow*(1-leave)}
   spot.position.set(bp.x,.06,bp.z);spot.scale.setScalar(1+glow*.4+dim*.6);spot.material.opacity=(.3+glow*.3+dim*.4)*grow*(1-leave);
   // tumbling: always turning, every hit knocks it into a new spin
   const sp=w.length(),base=3.2+level*2;if(sp>base)w.multiplyScalar(Math.max(base/sp,1-dt*1.8));
   if(sp>1e-4){axis.copy(w).divideScalar(sp);dq.setFromAxisAngle(axis,sp*dt);q.premultiply(dq)}B.g.quaternion.copy(q);
   B.clap.position.x=sin(t*11)*.12*(glow+.3);
   const gl=Math.min(1,glow*.5+level*.4);
   B.shellM.opacity=Math.min(.8,gl*.6)*(1-dim);B.halo.material.opacity=.55+gl*.35+dim*.3;B.halo.scale.setScalar(1.7+glow*.8+level*.5+.6*dim);
   if(!gone&&grow>.2&&Math.random()<dt*14)aura(B.g.position,1);if(!gone&&grow>.3)trail(B.g.position);
   // the drop: world black, sky toxic green, the bell a black shape with a green glow
   const want=t<dimUntil?1:0;dim+=(want-dim)*Math.min(1,dt*(want?16:4));
   if(dim>.01&&!dimOn){dimOn=true;dimStart(me)}if(dimOn){me.v=dim*(.94+.06*sin(t*30));dimApply();if(dim<=.01){dimOn=false;me.v=0;dimEnd(me)}}
   sk.material.opacity=Math.min(.97,dim*1.05);sk.material.color.setHex(GREEN).multiplyScalar(.9+.1*sin(t*12));
  },()=>{me.v=0;dimEnd(me);song?.stop?.();K.freeL?.(lamp);remove(B.g,sk,orb,spot)});
 }

 // ---------- 2093 ----------
 // A stomp in three acts, timed to its own clip (song slot SONG_2093, 10.9 s, effect time = clip time):
 //  0.85  green spikes burst out of the floor around the scorer, then a green sphere closes around them
 //  1.92  the slam: the sky snaps to night, the floor cracks green, lightning, crescent slashes, two blasts,
 //        and a dark bell rises out of it inside a glowing green halo, high over the court
 //  4.8-6 the build: every kick pulses the bell; at 5.7 a ring of fire on the floor, at 6.0 the floor turns into a
 //        huge spinning green vortex with lightning pillars while the bell spins in it
 //  7.05  THE DROP: impact frame (black and white, inverted), white flash, the bell slams and flares, then hangs
 //        high in front of the camera and swings from its crown like it's being rung: hard on every beat, with
 //        gyro rings spinning round it, comets circling it, a cone of green light down to a ring on the floor and
 //        lightning around the cone; the floor goes dark so the green reads
 //  10.6  last toll: the bell bursts into a green orb of light and the day comes back; the orb circles the
 //        scorer, then fades out with one last crescent slash at 12.2
 let CRACKS=null,SPIRAL=null,NIGHT=null;
  function nightSky(){return NIGHT||=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#010208');gr.addColorStop(.36,'#030916');gr.addColorStop(.47,'#0b1a33');gr.addColorStop(.5,'#16304f');gr.addColorStop(.53,'#050a14');gr.addColorStop(1,'#000000');g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(let i=0;i<700;i++){const y=Math.pow(Math.random(),1.4)*h*.46,r=Math.random()<.06?rand(1.2,2):rand(.4,1);g.fillStyle='rgba(255,255,255,'+rand(.25,.9)*(1-y/(h*.5))+')';g.beginPath();g.arc(rand(0,w),y,r,0,PI*2);g.fill()}
   const gl=g.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,w*.45);gl.addColorStop(0,'rgba(61,255,74,.10)');gl.addColorStop(1,'rgba(61,255,74,0)');g.fillStyle=gl;g.fillRect(0,0,w,h)})}
 function cracks(){return CRACKS||=canvas(512,512,(g,w)=>{const c=w/2;g.strokeStyle='#ffffff';g.shadowColor='#3dff4a';g.shadowBlur=10;g.lineCap='round';
  const branch=(x,y,a,len,lw)=>{if(len<14||lw<.6)return;g.lineWidth=lw;g.beginPath();g.moveTo(x,y);let px=x,py=y;const n=4+(Math.random()*4|0);
   for(let i=0;i<n;i++){a+=rand(-.5,.5);px+=cos(a)*len/n;py+=sin(a)*len/n;g.lineTo(px,py)}g.stroke();
   if(Math.random()<.7)branch(px,py,a+rand(-.9,.9),len*.62,lw*.7);branch(px,py,a+rand(-.3,.3),len*.7,lw*.75)};
  for(let i=0;i<11;i++)branch(c,c,i/11*PI*2+rand(-.2,.2),rand(120,190),rand(4,6));
  const gr=g.createRadialGradient(c,c,0,c,c,70);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,w,w)})}
 function spiral(){return SPIRAL||=canvas(512,512,(g,w)=>{const c=w/2;
  const bg=g.createRadialGradient(c,c,30,c,c,256);bg.addColorStop(0,'rgba(255,255,255,0)');bg.addColorStop(.25,'rgba(255,255,255,.35)');bg.addColorStop(.7,'rgba(255,255,255,.18)');bg.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=bg;g.fillRect(0,0,w,w);
  g.lineCap='round';g.shadowColor='#ffffff';g.shadowBlur=22;
  for(let k=0;k<6;k++){for(let s=0;s<3;s++){g.beginPath();for(let r=34;r<250;r+=3){const a=k/6*PI*2+r*.021+s*.09;const x=c+cos(a)*r,y=c+sin(a)*r;r===34?g.moveTo(x,y):g.lineTo(x,y)}
   g.strokeStyle=`rgba(255,255,255,${[.85,.4,.2][s]})`;g.lineWidth=[9,18,30][s];g.stroke()}}})}
 const SONG_2093='/src/hoops/audio/2093.mp3';
 // kicks and hats measured from the clip
 const K93={spikes:.85,slam:1.92,build:[4.78,5.03,5.31],ring:5.71,wave:5.98,pulse:[6.39,6.65,6.85],impact:7.05,hats:[...Array(14)].map((_,i)=>+(7.36+i*.2407).toFixed(3)),beats:[8.33,9.29,10.25],finale:10.6,orbEnd:12.2,end:12.5};
 M.secret_2093=(court)=>{sfx?.initAudio?.();
  const p=sfx?.playFile?sfx.playFile(SONG_2093,{maxDur:11}):null;
  if(p?.then)p.then(s=>run93(court,s),()=>run93(court,null));else run93(court,null)};

 function run93(court,song){
  const r=rimOf(court),ctr=court.group.localToWorld(V(RIM_X-6,0,0));
  const who=nearPlayers(r,22).sort((a,b)=>a.pos.distanceTo(r)-b.pos.distanceTo(r))[0]||null;
  const F0=(who?who.pos:ctr).clone(),feet=()=>who?who.pos:F0;
  const me={v:0},objs=[];const keep=o=>{scene.add(o);objs.push(o);return o};
  const glowMat=(col,o=0,side=THREE.FrontSide)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side});
  const sprite=(col,o=0)=>new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  // night sky
  const sky=keep(new THREE.Mesh(new THREE.SphereGeometry(376,48,24),new THREE.MeshBasicMaterial({map:nightSky(),color:0xffffff,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false})));sky.frustumCulled=false;sky.renderOrder=-4;
  // the sphere that closes around the scorer
  const shell=keep(new THREE.Mesh(new THREE.SphereGeometry(1,40,24),glowMat(GREEN,0,THREE.BackSide))),shellIn=keep(new THREE.Mesh(new THREE.SphereGeometry(1,40,24),glowMat(LIME,0))),shellGlow=keep(sprite(GREEN));
  // the dark bell with its halo
  const B=makeBell(),dark=dark93();dark.emissiveIntensity=2.2;
  B.g.traverse(n=>{if(n.isMesh&&n.material?.map)n.material=dark});B.halo.material.opacity=0;keep(B.g);B.g.visible=false;
  const halo=keep(new THREE.Mesh(new THREE.TorusGeometry(1,.075,10,120),glowMat(LIME,0))),halo2=keep(new THREE.Mesh(new THREE.TorusGeometry(1,.03,8,120),glowMat(GREEN,0))),haloGlow=keep(sprite(GREEN));
  // floor: cracks, fire ring, vortex
  const flat=(geo,mat)=>{const m=keep(new THREE.Mesh(geo,mat));m.rotation.x=-PI/2;return m};
  const crackM=flat(new THREE.PlaneGeometry(22,22),new THREE.MeshBasicMaterial({map:cracks(),color:GREEN,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  const fireRing=flat(new THREE.RingGeometry(4.6,5.4,96),glowMat(GREEN,0,THREE.DoubleSide));
  const vortex=flat(new THREE.CircleGeometry(16,64),new THREE.MeshBasicMaterial({map:spiral(),color:GREEN,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  const vortex2=flat(new THREE.CircleGeometry(9,64),new THREE.MeshBasicMaterial({map:spiral(),color:LIME,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  const floorRing=flat(new THREE.RingGeometry(.93,1,128),glowMat(LIME,0,THREE.DoubleSide)),floorGlow=flat(new THREE.CircleGeometry(1,64),glowMat(GREEN,0));
  // lightning pillars for the vortex
  // the drop: gyro rings round the bell, a cone of light under it, comets circling it and a glowing ring on the floor
  const gyro=[0,1,2].map(i=>{const m=keep(new THREE.Mesh(new THREE.TorusGeometry(1,i===1?.022:.038,8,120),glowMat(i===1?0xffffff:LIME,0)));m.userData.ax=V(rand(-1,1),rand(-1,1),rand(-1,1)).normalize();m.userData.sp=(i%2?-1:1)*rand(1.6,2.6);m.rotation.set(rand(0,PI),rand(0,PI),0);return m});
  const coneGeo=()=>{const g=new THREE.CylinderGeometry(.35,1,1,48,1,true);g.translate(0,-.5,0);const p=g.attributes.position,c=new Float32Array(p.count*3);
   for(let i=0;i<p.count;i++){const k=.12+.88*Math.pow(1+p.getY(i),1.6);c[i*3]=c[i*3+1]=c[i*3+2]=k}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};
  const coneM=(col)=>{const m=glowMat(col,0,THREE.DoubleSide);m.vertexColors=true;return m};
  const cone=keep(new THREE.Mesh(coneGeo(),coneM(GREEN))),cone2=keep(new THREE.Mesh(coneGeo(),coneM(LIME)));cone.frustumCulled=cone2.frustumCulled=false;
  const comets=[0,1,2].map(()=>keep(sprite(LIME)));
  const pills=[0,1,2,3,4].map(i=>{const m=keep(new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,40,6,1,true),glowMat(LIME,0)));m.userData.a=i/5*PI*2+rand(-.3,.3);m.userData.d=rand(5,10);return m});
  // the orb left at the end
  const orb=keep(new THREE.Mesh(new THREE.SphereGeometry(1,32,20),glowMat(LIME,0))),orbShell=keep(new THREE.Mesh(new THREE.SphereGeometry(1,32,20),glowMat(GREEN,0,THREE.BackSide))),orbGlow=keep(sprite(GREEN));
  // crescent slashes: partial rings that whip round and fade
  function slash(at,{R=4,n=1,dur=.55,col=LIME,w=.14}={}){for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.TorusGeometry(R*rand(.7,1.2),w,8,80,PI*rand(.9,1.3)),glowMat(col,.95));m.position.copy(at);m.rotation.set(rand(-1.2,1.2),rand(0,PI*2),rand(-1.2,1.2));scene.add(m);const sp=rand(5,9)*(Math.random()<.5?-1:1),r0=m.rotation.z;
   add(dur,k=>{m.rotation.z=r0+sp*k*.6;m.scale.setScalar(.5+ease(k)*.8);m.material.opacity=.95*(1-k*k)},()=>remove(m))}}
  function blast(at,s=1){burst(at,['#ffffff','#b6ff9a','#3dff4a'],{n:140*s,sp:[4,14*s],t:tex.star,size:.3,life:1,g:-6,up:4});pillar?.(at,'#b6ff9a',{h:16*s,r:1.1*s,dur:.9,o:.55});
   particles({count:20,life:1.2,size:2.2*s,gravity:-1.5,drag:.94,tex:tex.soft,make:(i,p,v,c)=>{p.set(at.x+rand(-1,1),at.y+rand(0,2),at.z+rand(-1,1));v.set(rand(-3,3),rand(2,7),rand(-3,3));c.set(i%2?'#e8ffe0':'#3dff4a')}});L(at,'#3dff4a',200,40,.6)}
  // a crown of glowing spikes that shoot out of the floor, lean outwards and burn off
  function spikeRing(f){const g=new THREE.Group();g.position.set(f.x,0,f.z);scene.add(g);const n=26;
   for(let i=0;i<n;i++){const a=i/n*PI*2+rand(-.1,.1),d=rand(.8,2.6),h=rand(1.6,4)*(1.2-d*.15),lean=.15+d*.17;
    for(const [w,col,o] of [[rand(.14,.24),GREEN,.85],[.06,0xeaffe4,.95]]){const geo=new THREE.ConeGeometry(w,h,6,1,true);geo.translate(0,h/2,0);const m=new THREE.Mesh(geo,glowMat(col,o));
     m.position.set(cos(a)*d,0,sin(a)*d);m.rotation.set(sin(a)*lean,0,-cos(a)*lean);m.userData.o=o;m.userData.del=rand(0,.08);g.add(m)}}
   add(1.4,(k,t)=>{for(const m of g.children){const u=Math.max(0,t-m.userData.del);m.scale.set(1,Math.max(.01,ease(Math.min(1,u/.14))*(1+.06*sin(t*40))),1);m.material.opacity=m.userData.o*Math.min(1,Math.max(0,(1.4-t)/.6))}},()=>remove(g))}
  function impactFrame(ms=140){const d=document.createElement('div');if(tier()!=='high'){d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;background:#fff;mix-blend-mode:difference';document.body.appendChild(d);setTimeout(()=>d.remove(),ms);return}d.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:60;backdrop-filter:grayscale(1) invert(1) contrast(7);-webkit-backdrop-filter:grayscale(1) invert(1) contrast(7)';document.body.appendChild(d);setTimeout(()=>d.remove(),ms)}
  const pa=V(),pb=V(),tmp=V(),bellPos=V(),orbPos=V(),camF=V();let capY=99;
  function capFor(pos,top=.55){if(!camera)return 99;pa.copy(pos).project(camera);pb.copy(pos).setY(pos.y-1).project(camera);if(pa.z>1||pa.z<-1||Math.abs(pa.x)>1.4)return 99;const dy=pa.y-pb.y;if(dy<=1e-4)return 99;return pos.y-(pa.y-top)/dy}
  const ev=[[K93.spikes,'spikes'],[K93.slam,'slam'],...K93.build.map(t=>[t,'kick']),[K93.ring,'ring'],[K93.wave,'wave'],...K93.pulse.map(t=>[t,'pulse']),[K93.impact,'impact'],...K93.hats.map(t=>[t,'hat']),...K93.beats.map(t=>[t,'beat']),[K93.finale,'finale'],[K93.orbEnd,'orbEnd']].sort((a,b)=>a[0]-b[0]);
  const END=K93.end+.1;if(!song)S('charge',1,1.6);
  let next=0,night=0,nightT=0,pump=0,crack=0,fire=0,vort=0,spinV=.6,spin=0,flipT=9,flipLen=.45,turns=0,flipAxis=0,orbA=0,orbAmt=0,tumble=0,bellOn=false,orbOn=false,orbT=0,dimOn=false,kick=0,drop=0,flare=0,dk=0,swA=0,swV=0;
  const mixA=(a,b,k)=>{const d=((b-a+PI)%(PI*2)+PI*2)%(PI*2)-PI;return a+d*k};
  function hit(k,t){const f=feet(),fl=V(f.x,.06,f.z);
   if(k==='spikes'){spikeRing(f);ring(fl,'#b6ff9a',{max:6,dur:.5,w:.12});burst(V(f.x,.5,f.z),['#3dff4a','#b6ff9a'],{n:90,sp:[3,9],t:tex.star,size:.22,life:.8,up:5});L(V(f.x,1,f.z),'#3dff4a',120,20,.5);shake(.18);S('charge',.9,.8)}
   else if(k==='slam'){nightT=1;crack=1;flash('#d8ffd0',.85,.5);shake(.9);bellOn=true;B.g.visible=true;bellPos.set(f.x,f.y+1.4,f.z);flipT=0;turns=2;flipLen=1.1;flipAxis=0;
    ring(fl,'#ffffff',{max:16,dur:.7,w:.06});ring(fl,'#3dff4a',{max:24,dur:1.4,w:.1,delay:.05});
    slash(V(f.x,f.y+1.5,f.z),{R:4.5,n:6,dur:.7});
    const a=rand(0,PI*2);blast(V(f.x+cos(a)*4,0,f.z+sin(a)*4),1.2);setTimeout(()=>blast(V(f.x+cos(a+2.4)*5,0,f.z+sin(a+2.4)*5),1),90);
    for(let i=0;i<5;i++){const b=rand(0,PI*2),d=rand(3,10);setTimeout(()=>{try{bolt?.(V(f.x+cos(b)*d,0,f.z+sin(b)*d),{color:GREEN,height:36,quiet:i>0})}catch{}},i*80)}
    burst(V(f.x,f.y+1.4,f.z),['#ffffff','#b6ff9a','#3dff4a'],{n:260,sp:[5,16],t:tex.star,size:.3,life:1.2,g:-3});
    // the dust ring that rolls out after
    setTimeout(()=>ring(V(f.x,.1,f.z),'#7f93ad',{max:15,dur:2.6,w:.25,o:.35}),300);
    for(const pl of nearPlayers(fl,12))if(pl!==who)body(pl.group,'stumble',.6)}
   else if(k==='kick'){pump=1;kick++;flipT=0;turns=1;flipLen=.45;flipAxis^=1;ring(bellPos,'#b6ff9a',{max:4+kick,flat:false,dur:.4,w:.08});burst(bellPos,['#3dff4a','#ffffff'],{n:40,sp:[2,6],t:tex.star,size:.2,life:.6});shake(.15)}
   else if(k==='ring'){pump=1;fire=1;flipT=0;turns=1;flipLen=.5;flipAxis^=1;blast(V(f.x+3,0,f.z-2),.9);setTimeout(()=>blast(V(f.x-3.5,0,f.z+1.5),.8),120);shake(.3)}
   else if(k==='wave'){pump=1.3;vort=1;spinV=7;flash('#3dff4a',.45,.5);shake(.6);ring(fl,'#b6ff9a',{max:22,dur:.9,w:.12});burst(V(f.x,.4,f.z),['#3dff4a','#b6ff9a','#ffffff'],{n:220,sp:[6,18],t:tex.star,size:.3,life:1.1,g:-2})}
   else if(k==='pulse'){pump=1;spinV+=2;flipT=0;turns=1;flipLen=.35;flipAxis^=1;ring(fl,'#3dff4a',{max:14,dur:.5,w:.1});const b=rand(0,PI*2),d=rand(4,9);try{bolt?.(V(f.x+cos(b)*d,0,f.z+sin(b)*d),{color:GREEN,height:34,quiet:true})}catch{}}
   else if(k==='impact'){impactFrame(150);setTimeout(()=>{flash('#ffffff',.95,.7);nightT=.88;fire=0;crack=1;drop=1;flare=1.4;pump=1.6;swV=7;
     slash(bellPos,{R:5,n:6,dur:.8});ring(bellPos,'#ffffff',{max:10,flat:false,dur:.6,w:.12});ring(V(f.x,.08,f.z),'#3dff4a',{max:26,dur:1.2,w:.14});L(bellPos,'#3dff4a',300,50,.7);
     burst(bellPos,['#ffffff','#b6ff9a','#3dff4a'],{n:360,sp:[5,20],t:tex.star,size:.32,life:1.4,g:-2});
     particles({count:60,life:2.2,size:.28,gravity:.4,drag:.97,tex:tex.star,make:(i,p,v,c)=>{p.set(f.x+rand(-8,8),rand(.3,3),f.z+rand(-8,8));v.set(rand(2,5),rand(.2,1),rand(-1,1));c.set(i%2?'#3dff4a':'#e8ffe0')}})},150);
    shake(1);for(const pl of nearPlayers(fl,12))if(pl!==who)body(pl.group,'launch',.7)}
   else if(k==='hat'){if(bellOn){pump=.7;flare=Math.max(flare,.5);burst(bellPos,['#b6ff9a','#ffffff'],{n:10,sp:[1,3],t:tex.star,size:.16,life:.5})}}
   else if(k==='beat'){pump=1.4;flare=1.2;swV+=6.5*(swV>=0?1:-1);slash(bellPos,{R:3.8,n:3,dur:.8,w:.12});ring(V(bellPos.x,.1,bellPos.z),'#3dff4a',{max:14,dur:.7,w:.12});
    for(let i=0;i<3;i++){const b=rand(0,PI*2),d=rand(3.5,6.5),bp=bellPos.clone();setTimeout(()=>{try{bolt?.(V(bp.x+cos(b)*d,0,bp.z+sin(b)*d),{color:GREEN,height:30,quiet:i>0})}catch{}},i*70)}ring(bellPos,'#ffffff',{max:7,flat:false,dur:.45,w:.1});
    burst(bellPos,['#ffffff','#b6ff9a','#3dff4a'],{n:90,sp:[3,10],t:tex.star,size:.24,life:.8});L(bellPos,'#3dff4a',180,40,.5);crack=Math.max(crack,.7);shake(.25)}
   else if(k==='finale'){bellOn=false;B.g.visible=false;nightT=0;drop=0;vort=0;orbOn=true;orbT=0;orbPos.copy(B.g.position);const at=orbPos.clone();flash('#b6ff9a',.55,.5);shake(.4);L(at,'#3dff4a',260,40,.8);
    burst(at,['#ffffff','#b6ff9a','#3dff4a'],{n:320,sp:[4,16],t:tex.star,size:.3,life:1.3,g:-3});slash(at,{R:3.6,n:4,dur:.7});
    ring(V(f.x,.08,f.z),'#b6ff9a',{max:14,dur:.9,w:.12});ring(at,'#ffffff',{max:7,flat:false,dur:.5,w:.1});
    particles({count:80,life:1.6,size:.3,gravity:-5,drag:.97,tex:tex.star,make:(i,p,v,c)=>{const a=rand(0,PI*2),d=rand(0,2.5);p.set(f.x+cos(a)*d,.2,f.z+sin(a)*d);v.set(cos(a)*rand(.5,2),rand(4,10),sin(a)*rand(.5,2));c.set(i%2?'#3dff4a':'#e8ffe0')}})}
   else if(k==='orbEnd'){orbOn=false;const at=orbPos.clone();burst(at,['#ffffff','#b6ff9a','#3dff4a'],{n:200,sp:[3,12],t:tex.star,size:.26,life:1.1,g:-3});slash(at,{R:3,n:3,dur:.7});ring(at,'#b6ff9a',{max:6,flat:false,dur:.45,w:.08});L(at,'#3dff4a',140,30,.5)}}
  const job=add(END+8,(k,t0,dt)=>{
   const sc0=song?.pos?.(),t=sc0!=null&&!(t0>.6&&sc0<.05)?Math.max(0,sc0):t0;if(t>=END){job.t=job.dur;return}
   while(next<ev.length&&t>=ev[next][0]){hit(ev[next][1],t);next++}
   pump=Math.max(0,pump-dt*4);crack=Math.max(0,crack-dt*.25);flare=Math.max(0,flare-dt*2.4);dk+=(drop-dk)*Math.min(1,dt*5);swV+=(-24*swA-1.4*swV)*dt;swA=Math.max(-.95,Math.min(.95,swA+swV*dt));dark.emissiveIntensity=2.2+flare*4+pump*1.2;
   const f=feet();
   // night: creeps in during the charge, snaps on at the slam, gone at the impact
   const creep=t>1.1&&t<K93.slam?(t-1.1)/(K93.slam-1.1)*.45:0;const want=Math.max(nightT,creep);night+=(want-night)*Math.min(1,dt*(want>night?(nightT?20:3):3.5));
   sky.material.opacity=Math.min(.98,night*1.05);
   if(night>.01&&!dimOn){dimOn=true;dimStart(me)}if(dimOn){me.v=Math.max(0,night*(.86+.1*dk)-vort*.2*(1-dk));dimApply();if(night<=.01){dimOn=false;me.v=0;dimEnd(me)}}
   // the sphere around the scorer
   const sg=t>.95&&t<K93.slam?ease(Math.min(1,(t-.95)/.7)):0;const sc=V(f.x,f.y+1.1,f.z);
   shell.position.copy(sc);shellIn.position.copy(sc);shellGlow.position.copy(sc);const R=.3+sg*1.5+sin(t*30)*.04*sg;
   shell.scale.setScalar(R);shellIn.scale.setScalar(R*.97);shell.material.opacity=sg*.55;shellIn.material.opacity=sg*.12;shellGlow.scale.setScalar(R*4);shellGlow.material.opacity=sg*.8;
   if(sg>.05&&Math.random()<dt*40)particles({count:2,life:.5,size:.2,gravity:0,drag:.9,tex:tex.star,make:(i,p,v,c)=>{const a=rand(0,PI*2),e=rand(-1,1),d=rand(2.5,4);p.set(sc.x+cos(a)*d,sc.y+e*d*.6,sc.z+sin(a)*d);v.set(-cos(a)*d*2,-e*d*1.2,-sin(a)*d*2);c.set('#b6ff9a')}});
   // the bell: rises out of the slam, high over the court, inside its halo
   if(bellOn){const up=ease(Math.min(1,(t-K93.slam)/2.6));if(camera){camera.getWorldDirection(camF);camF.y=0;camF.normalize()}
    // rises up and out in front of the scorer, so it hangs high in the sky in front of the camera
    const tgt=V(f.x,f.y+1.4+up*8+dk*1.2+sin(t*1.4)*.3,f.z).addScaledVector(camF,up*(9-2.5*dk));
    if(camera){tmp.copy(tgt).sub(camera.position);const d=tmp.length();if(d<17)tgt.copy(camera.position).addScaledVector(tmp,17/Math.max(d,1e-3))}
    {const c=capFor(tgt,.4-.18*dk);capY+=(Math.max(f.y+3,c)-capY)*Math.min(1,dt*3);if(tgt.y>capY)tgt.y=capY}
    bellPos.lerp(tgt,Math.min(1,dt*5));B.g.position.copy(bellPos);
    const s=1.7*ease(Math.min(1,(t-K93.slam)/.8))*(1+.1*pump)*(1+.08*dk);B.g.scale.setScalar(Math.max(.01,s));
    spinV+=(.6-spinV)*Math.min(1,dt*(vort?.4:1.5));spin+=dt*spinV;
    flipT+=dt;const fk=Math.min(1,flipT/flipLen),flipA=(1-Math.pow(1-fk,3))*turns*PI*2;
    orbAmt+=((vort&&!drop?1:0)-orbAmt)*Math.min(1,dt*3);orbA+=dt*(3.6+pump*3)*orbAmt;tumble+=dt*7*orbAmt;
    B.g.position.x+=cos(orbA)*3.6*orbAmt;B.g.position.z+=sin(orbA)*3.6*orbAmt;B.g.position.y+=sin(orbA*2)*.8*orbAmt;
    const swing=sin(t*2.3)*.42*(1-orbAmt);
    B.g.rotation.set((flipAxis?0:flipA)+tumble+cos(orbA)*.5*orbAmt,spin,(flipAxis?flipA:0)+swing-sin(orbA)*.5*orbAmt,'YXZ');
    if(dk>.001){const yaw=camera?Math.atan2(camera.position.x-B.g.position.x,camera.position.z-B.g.position.z):spin,r=B.g.rotation;
     r.set(mixA(r.x,sin(t*1.1)*.08,dk),mixA(r.y,yaw+sin(t*.7)*.3,dk),mixA(r.z,swA,dk),'YXZ');
     const L=.9*s*dk;B.g.position.x+=cos(r.y)*sin(swA)*L;B.g.position.z-=sin(r.y)*sin(swA)*L;B.g.position.y+=(1-cos(swA))*L}
    if(orbAmt>.3)particles({count:2,life:.5,size:1.4,gravity:0,drag:.9,tex:tex.soft,make:(i,p,v,c)=>{p.copy(B.g.position).add(V(rand(-.4,.4),rand(-.6,.6),rand(-.4,.4)));v.set(0,0,0);c.set(i?'#3dff4a':'#b6ff9a')}});
    B.clap.position.x=sin(t*8)*.08*(1-dk)+(-swA*.5+(flare>.8?sin(t*60)*.1:0))*dk;
    for(const [m,rs,o] of [[halo,2.5,.95],[halo2,2.95,.6]]){m.position.copy(B.g.position);if(camera)m.lookAt(camera.position);m.scale.setScalar(rs*s/1.3*(1+.12*pump));m.material.opacity=o*(1-.45*dk)}
    haloGlow.position.copy(B.g.position);haloGlow.scale.setScalar(7*s/1.3*(1+.3*pump));haloGlow.material.opacity=Math.min(1,.75+.25*flare);
    if(dk>.01){const bp=B.g.position;
     gyro.forEach((m,i)=>{m.position.copy(bp);m.rotateOnAxis(m.userData.ax,dt*m.userData.sp*(1+pump*1.5));m.scale.setScalar(s*(1.12+i*.14)*(1+.08*pump));m.material.opacity=dk*(i===1?.4:.6)*(.8+.4*flare)});
     const lipY=bp.y-.8*s,H=Math.max(.5,lipY-.05);
     for(const [m,w,o] of [[cone,1,.08],[cone2,.55,.11]]){m.position.set(bp.x,lipY,bp.z);m.scale.set(3.1*s*w*(1+.12*pump),H,3.1*s*w*(1+.12*pump));m.material.opacity=Math.min(.35,o*dk*(1+.7*pump+.5*flare))}
     floorRing.position.set(bp.x,.11,bp.z);floorRing.rotation.z+=dt*.8;floorRing.scale.setScalar(3.1*s*(1+.18*pump));floorRing.material.opacity=.85*dk;
     floorGlow.position.set(bp.x,.1,bp.z);floorGlow.scale.setScalar(3.4*s);floorGlow.material.opacity=Math.min(.3,.1*dk*(1+pump+flare));
     comets.forEach((c,i)=>{const a=t*(3+i*.7)+i*2.1,rr=2.3*s;c.position.set(bp.x+cos(a)*rr,bp.y+sin(a)*(i-1)*.45*rr+sin(t*2+i)*.3,bp.z+sin(a)*rr);c.scale.setScalar(.5*s*(1+.4*pump));c.material.opacity=.95*dk;
      if(Math.random()<dt*45)particles({count:1,life:.45,size:.32*s,gravity:0,drag:.9,tex:tex.soft,make:(j,p,v,col)=>{p.copy(c.position);v.set(0,0,0);col.set(i===1?'#e8ffe0':'#3dff4a')}})})}
    if(Math.random()<dt*24)particles({count:1,life:1,size:.22,gravity:0,drag:.95,tex:tex.star,make:(i,p,v,c)=>{const a=rand(0,PI*2),d=rand(2.6,3.6);p.set(bellPos.x+cos(a)*d,bellPos.y+rand(-2,2),bellPos.z+sin(a)*d);v.set(-sin(a)*2,rand(-.3,.3),cos(a)*2);c.set(i%2?'#ffffff':'#3dff4a')}})}
   else{halo.material.opacity=0;halo2.material.opacity=0;haloGlow.material.opacity=0;for(const m of [...gyro,cone,cone2,floorRing,floorGlow,...comets])m.material.opacity=0}
   // floor layers
   crackM.position.set(f.x,.07,f.z);crackM.material.opacity=Math.min(1,crack*1.2)*(.8+.2*sin(t*20));
   fireRing.position.set(f.x,.09,f.z);fire=t>K93.ring&&t<K93.impact?Math.min(1,fire+dt*6):Math.max(0,fire-dt*3);fireRing.material.opacity=fire*(.7+.3*sin(t*25));fireRing.scale.setScalar(1+pump*.15);
   if(fire>.3&&Math.random()<dt*50)particles({count:2,life:.6,size:.7,gravity:-6,drag:.95,tex:tex.soft,make:(i,p,v,c)=>{const a=rand(0,PI*2),d=rand(4.7,5.3);p.set(f.x+cos(a)*d,.2,f.z+sin(a)*d);v.set(0,rand(1,3),0);c.set(i?'#3dff4a':'#b6ff9a')}});
   const vo=vort?Math.min(1,(t-K93.wave)/.25):0;
   vortex.position.set(f.x,.1,f.z);vortex.rotation.z-=dt*(2.2+pump*3);vortex.material.opacity=vo*(.85+.15*pump)*(1-.7*dk);vortex.scale.setScalar(.6+vo*.4+pump*.05);
   vortex2.position.set(f.x,.12,f.z);vortex2.rotation.z+=dt*3.4;vortex2.material.opacity=vo*.7*(1-.7*dk);
   for(const m of pills){m.position.set(f.x+cos(m.userData.a+t*.8)*m.userData.d,20,f.z+sin(m.userData.a+t*.8)*m.userData.d);m.material.opacity=vo*(1-.5*dk)*(Math.random()<.75?.9:.15);m.scale.x=m.scale.z=1+pump*2}
   if(vo>.3&&Math.random()<dt*60)particles({count:2,life:1.1,size:.35,gravity:-5,drag:.96,tex:tex.star,make:(i,p,v,c)=>{const a=rand(0,PI*2),d=rand(1,12);p.set(f.x+cos(a)*d,.2,f.z+sin(a)*d);v.set(-sin(a)*4,rand(2,6),cos(a)*4);c.set(i%2?'#3dff4a':'#e8ffe0')}});
   // the orb that stays after the impact: drifts down a little, pulses on the hats, then fades
   if(orbOn){orbT+=dt;const life=Math.min(1,orbT/.3);pump=Math.max(pump,.35+.35*sin(orbT*12));const oa=t*2.1;tmp.set(f.x+cos(oa)*3.4,f.y+3.1+sin(t*3.1)*.7,f.z+sin(oa)*3.4);orbPos.lerp(tmp,Math.min(1,dt*(orbT<.6?1.5:4)));
    // comet tail and wind
    particles({count:1,life:.55,size:1.3*life,gravity:0,drag:.9,tex:tex.soft,make:(i,p,v,c)=>{p.copy(orbPos).add(V(rand(-.2,.2),rand(-.2,.2),rand(-.2,.2)));v.set(0,0,0);c.set('#2bd63a')}});
    if(Math.random()<dt*30)particles({count:1,life:1.1,size:.2,gravity:0,drag:1,tex:tex.star,make:(i,p,v,c)=>{p.set(f.x-10,rand(.3,4),f.z+rand(-8,8));v.set(rand(12,20),rand(-.3,.3),rand(-1,1));c.set(i%2?'#b6ff9a':'#ffffff')}});
    const s=(1.15+.35*pump)*life;orb.position.copy(orbPos);orbShell.position.copy(orbPos);orbGlow.position.copy(orbPos);
    orb.scale.setScalar(Math.max(.01,s*.55));orbShell.scale.setScalar(Math.max(.01,s*1.1));orbGlow.scale.setScalar(s*4.5);
    orb.material.opacity=.9*life;orbShell.material.opacity=.4*life;orbGlow.material.opacity=.8*life;
    if(life>.05&&Math.random()<dt*20)particles({count:1,life:.8,size:.18,gravity:-.5,drag:.95,tex:tex.star,make:(i,p,v,c)=>{p.set(orbPos.x+rand(-1.2,1.2),orbPos.y+rand(-1.2,1.2),orbPos.z+rand(-1.2,1.2));v.set(rand(-.5,.5),rand(0,1),rand(-.5,.5));c.set('#b6ff9a')}})}
  },()=>{me.v=0;dimEnd(me);song?.stop?.();remove(...objs)});
 }
 // ---------- 3G ----------
 // Two red bells, timed to their own clip (song slot SONG_3G, 0:03-0:16 of the track, effect time = clip time):
 //  0-2.2  a red charge swirls around the scorer, two red orbs rise and the bells grow out of them
 //  2.2-8  the bells circle the court, faster and faster, tolling on the vocal hits; the sky bleeds red
 //  8.0    the hush before the drop: the world goes black, the bells pull back and shiver
 //  8.512  THE DROP: the bells slam together mouth to mouth and ring; red flash, cracks, lightning, a burning 3G seal
 //  then   they clash again on every 808 (10.05, 10.56, 11.07, 12.10, 12.61), the sky shakes on every hi-hat,
 //  12.85  last ring: both bells burst into red sparks and the day comes back
 let SKIN3G=null,SKY3G=null,SEAL3G=null;
 function skin3g(){if(SKIN3G)return SKIN3G;
  const veins=[];for(let i=0;i<10;i++){const pts=[];let x=i*102+rand(10,80),y=500;while(y>150){pts.push([x,y]);x+=rand(-20,20);y-=rand(12,28)}veins.push(pts)}
  const runes=g=>{for(let i=0;i<16;i++)glyph(g,32+i*64,380,44,i*7+3)};
  const vein=(g,lw)=>{g.lineWidth=lw;for(const pts of veins){g.beginPath();pts.forEach(([x,y],j)=>j?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}};
  const color=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#4a0a0e');gr.addColorStop(.5,'#240407');gr.addColorStop(1,'#0c0103');g.fillStyle=gr;g.fillRect(0,0,w,h);
   for(let i=0;i<6000;i++){const v=rand(20,90)|0;g.fillStyle='rgba('+v+','+(v*.15|0)+','+(v*.2|0)+','+rand(.08,.3)+')';const z=rand(1,4);g.fillRect(rand(0,w),rand(0,h),z,z)}
   g.globalAlpha=.12;for(let i=0;i<320;i++){g.strokeStyle=Math.random()<.5?'#ffb3a8':'#000000';g.lineWidth=rand(.5,1.4);const x=rand(0,w);g.beginPath();g.moveTo(x,rand(0,h));g.lineTo(x+rand(-5,5),rand(0,h));g.stroke()}g.globalAlpha=1;
   for(const [y,hh] of BANDS){g.fillStyle='#070001';g.fillRect(0,y-hh/2-4,w,hh+8);g.fillStyle='#b08a86';g.fillRect(0,y-hh/2-4,w,2);g.fillRect(0,y+hh/2+2,w,2);g.fillStyle='#ff2a1f';g.fillRect(0,y-1.5,w,3);
    g.fillStyle='#e9c9c2';for(let x=10;x<w;x+=36){g.beginPath();g.arc(x,y-hh/2-10,2.4,0,PI*2);g.arc(x+18,y+hh/2+10,2.4,0,PI*2);g.fill()}}
   g.fillStyle='rgba(0,0,0,.5)';g.fillRect(0,340,w,82);g.strokeStyle='#ff6a4a';g.lineWidth=4;g.lineCap='round';g.lineJoin='round';runes(g);
   g.strokeStyle='rgba(255,40,30,.6)';vein(g,2.2);
   g.fillStyle='rgba(255,255,255,.9)';g.font='italic 900 64px system-ui';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<4;i++)g.fillText('3G',128+i*256,240)});
  const glow=canvas(1024,512,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.shadowColor='#ff2a1f';g.shadowBlur=16;
   for(const [y] of BANDS){g.fillStyle='#ff2a1f';g.fillRect(0,y-1.5,w,3)}g.strokeStyle='#ffc2b0';g.lineWidth=4;g.lineCap='round';g.lineJoin='round';runes(g);g.strokeStyle='#ff2a1f';vein(g,2.6);
   g.fillStyle='#ff5a40';g.font='italic 900 64px system-ui';g.textAlign='center';g.textBaseline='middle';for(let i=0;i<4;i++)g.fillText('3G',128+i*256,240)});
  glow.colorSpace=THREE.SRGBColorSpace;return SKIN3G={color,glow}}
 function sky3g(){return SKY3G||=canvas(1024,512,(g,w,h)=>{const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#0a0000');gr.addColorStop(.3,'#3a0204');gr.addColorStop(.45,'#9a0a0a');gr.addColorStop(.5,'#ff3a1c');gr.addColorStop(.54,'#5a0306');gr.addColorStop(1,'#080000');g.fillStyle=gr;g.fillRect(0,0,w,h);
  // torn red clouds
  for(let i=0;i<260;i++){const y=rand(h*.12,h*.48),x=rand(0,w),rw=rand(30,160),rh=rand(3,12);g.fillStyle=Math.random()<.5?'rgba(255,60,40,'+rand(.05,.22)+')':'rgba(0,0,0,'+rand(.1,.35)+')';g.beginPath();g.ellipse(x,y,rw,rh,0,0,PI*2);g.fill()}
  const sun=g.createRadialGradient(w*.5,h*.47,0,w*.5,h*.47,120);sun.addColorStop(0,'rgba(255,200,170,.9)');sun.addColorStop(.15,'rgba(255,60,30,.6)');sun.addColorStop(1,'rgba(255,0,0,0)');g.fillStyle=sun;g.fillRect(0,0,w,h)})}
 function seal3g(){return SEAL3G||=canvas(512,512,(g,w)=>{const c=w/2;g.shadowColor='#ff2a1f';g.shadowBlur=18;g.strokeStyle='#ffffff';g.lineWidth=10;g.beginPath();g.arc(c,c,230,0,PI*2);g.stroke();g.lineWidth=4;g.beginPath();g.arc(c,c,200,0,PI*2);g.stroke();
  for(let i=0;i<24;i++)glyph(g,c+cos(i/24*PI*2)*215,c+sin(i/24*PI*2)*215,20,i);
  g.lineWidth=5;g.beginPath();for(let i=0;i<=6;i++){const a=i/6*PI*2-PI/2;i?g.lineTo(c+cos(a)*195,c+sin(a)*195):g.moveTo(c+cos(a)*195,c+sin(a)*195)}g.stroke();
  g.fillStyle='#ffffff';g.font='italic 900 190px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('3G',c,c+8)})}
 const SONG_3G='/src/hoops/audio/3g.mp3';
 // measured from the clip: one beat = 0.512 s (hi-hats on the half beats after the drop)
 const K3G={beat0:.32,beat:.512,tolls:[1.088,1.94,2.86,5.14,7.34],hush:8.0,drop:8.512,clash:[8.512,10.048,10.56,11.072,12.096,12.608],burst:12.85,end:13.05};
 setTimeout(()=>{try{sfx?.preloadFile?.(SONG_3G)}catch{}},6000);
 M.secret_3g=(court)=>{sfx?.initAudio?.();
  const p=sfx?.playFile?sfx.playFile(SONG_3G,{maxDur:13.05}):null;
  if(p?.then)p.then(s=>run3g(court,s),()=>run3g(court,null));else run3g(court,null)};

 function run3g(court,song){
  const RED=0xff2a1f,HOT=0xff6a4a;
  const r=rimOf(court),ctr=court.group.localToWorld(V(RIM_X-6,0,0));
  const who=nearPlayers(r,22).sort((a,b)=>a.pos.distanceTo(r)-b.pos.distanceTo(r))[0]||null;
  const F0=(who?who.pos:ctr).clone(),feet=()=>who?who.pos:F0;
  const me={v:0},objs=[];const keep=o=>{scene.add(o);objs.push(o);return o};
  const glowMat=(col,o=0,side=THREE.FrontSide)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false,side});
  const sprite=(col,o=0)=>new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  const sky=keep(new THREE.Mesh(new THREE.SphereGeometry(376,48,24),new THREE.MeshBasicMaterial({map:sky3g(),color:0xffffff,transparent:true,opacity:0,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false})));sky.frustumCulled=false;sky.renderOrder=-4;
  // the two red bells
  const S3=skin3g(),redM=new THREE.MeshStandardMaterial({map:S3.color,bumpMap:S3.color,bumpScale:.05,emissive:0xffffff,emissiveMap:S3.glow,emissiveIntensity:1.9,metalness:.8,roughness:.28,side:THREE.DoubleSide});
  const bells=[0,1].map(i=>{const B=makeBell();B.g.traverse(n=>{if(!n.isMesh)return;if(n.material?.map)n.material=redM;else if(n.material?.blending===THREE.AdditiveBlending)n.material.color.setHex(n===B.clap?0xffd0c0:HOT)});
   B.shellM.color.setHex(RED);B.halo.material.color.setHex(RED);keep(B.g);B.g.scale.setScalar(.01);
   const orb=keep(sprite(RED,0)),core=keep(new THREE.Mesh(new THREE.SphereGeometry(.16,16,12),glowMat(0xffd0c0,0)));
   const lamp=K.pl?K.pl(RED,0,28):null;
   return {...B,orb,core,lamp,pos:V(),born:V(),ring:0,q:new THREE.Quaternion(),spin:i*PI,side:i?1:-1}});
  // floor: cracks, burning seal, glow pool
  const flat=(geo,mat)=>{const m=keep(new THREE.Mesh(geo,mat));m.rotation.x=-PI/2;return m};
  const crackM=flat(new THREE.PlaneGeometry(24,24),new THREE.MeshBasicMaterial({map:cracks(),color:RED,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  const seal=flat(new THREE.PlaneGeometry(10,10),new THREE.MeshBasicMaterial({map:seal3g(),color:RED,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  const pool=flat(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:tex.soft,color:RED,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}));
  const fireRing=flat(new THREE.RingGeometry(5.2,5.9,96),glowMat(RED,0,THREE.DoubleSide));
  // where the bells meet: a glowing flare
  const meet=keep(sprite(0xffb0a0,0)),meet2=keep(sprite(RED,0));
  // events
  const ev=[...K3G.tolls.map(t=>[t,'toll']),[K3G.hush,'hush'],...K3G.clash.map((t,i)=>[t,i?'clash':'drop']),[K3G.burst,'burst']];
  for(let t=K3G.beat0;t<K3G.hush-.05;t+=K3G.beat)ev.push([t,'beat']);
  for(let t=K3G.drop+.256;t<12.8;t+=.256)ev.push([t,'hat']);
  ev.sort((a,b)=>a[0]-b[0]);
  const END=song?Math.min(song.dur,K3G.end)+.05:K3G.end;if(!song)S('charge',1,1.6);
  const pa=V(),pb=V(),tmp=V(),camF=V(),camR=V(),mid=V(),axis=V(),up=V(),Y=V(0,1,0),qt=new THREE.Quaternion(),qs=new THREE.Quaternion();let midSet=false,capY=99;
  function capFor(pos,top=.5){if(!camera)return 99;pa.copy(pos).project(camera);pb.copy(pos).setY(pos.y-1).project(camera);if(pa.z>1||pa.z<-1||Math.abs(pa.x)>1.4)return 99;const dy=pa.y-pb.y;if(dy<=1e-4)return 99;return pos.y-(pa.y-top)/dy}
  let next=0,red=0,redT=0,dimOn=false,theta=0,omega=.3,pump=0,crack=0,sealA=0,fire=0,hush=0,flare=0,gone=false,dropped=false,clashN=0,skyJ=0;
  // ring waves coming off a bell
  function chime(b,big=1){const at=b.g.position;ring(at,'#ff6a4a',{max:4*big,flat:false,dur:.45,w:.09});ring(at,'#ffd0c0',{max:6*big,flat:false,dur:.65,w:.04,delay:.06});b.ring=Math.max(b.ring,big)}
  function sparks(at,n,s=1){burst(at,['#ffffff','#ffb0a0','#ff2a1f'],{n,sp:[4*s,16*s],t:tex.star,size:.28,life:1.2,g:-4});
   particles({count:Math.round(n/6),life:.9,size:2*s,gravity:-1,drag:.92,tex:tex.soft,make:(i,p,v,c)=>{p.copy(at).add(V(rand(-.6,.6),rand(-.6,.6),rand(-.6,.6)));v.set(rand(-4,4),rand(-2,5),rand(-4,4));c.set(i%2?'#ff2a1f':'#ff9a80')}})}
  function hit(k,t){const f=feet(),fl=V(f.x,.06,f.z),cm=mid.clone();
   if(k==='beat'){pump=Math.max(pump,.6);for(const b of bells)b.halo.material.opacity=1;if(t>2.2)ring(V(cm.x,.08,cm.z),'#ff2a1f',{max:7,dur:.45,w:.05,o:.55})}
   else if(k==='toll'){pump=1;for(const b of bells)if(t>1.5)chime(b,.8);else{burst(b.orb.position,['#ff2a1f','#ffffff'],{n:40,sp:[1,5],t:tex.star,size:.2,life:.7})}shake(.12);S('chime',.5)}
   else if(k==='hush'){hush=1;flash('#000000',.35,.5)}
   else if(k==='drop'||k==='clash'){const big=k==='drop'?1.6:clashN===4?1.3:1;clashN++;hush=0;dropped=true;pump=1.4;flare=1.3*big;
    const at=bells[0].g.position.clone().lerp(bells[1].g.position,.5);
    flash(k==='drop'?'#ff3a1c':'#ff6a4a',k==='drop'?.75:.35,k==='drop'?.6:.35);shake(k==='drop'?1:.55);
    for(const b of bells)chime(b,big*1.2);sparks(at,Math.round(180*big),big);
    ring(at,'#ffffff',{max:8*big,flat:false,dur:.5,w:.12});ring(at,'#ff2a1f',{max:14*big,flat:false,dur:.8,w:.07,delay:.04});
    ring(V(at.x,.08,at.z),'#ff2a1f',{max:16*big,dur:.9,w:.12});L(at,'#ff2a1f',220*big,44,.6);
    pillar?.(V(at.x,0,at.z),'#ff6a4a',{h:22,r:1.2*big,dur:.7,o:.5});
    for(let i=0;i<(k==='drop'?5:2);i++){const a=rand(0,PI*2),d=rand(4,11);setTimeout(()=>{try{bolt?.(V(at.x+cos(a)*d,0,at.z+sin(a)*d),{color:RED,height:36,quiet:i>0})}catch{}},i*70)}
    if(k==='drop'){crack=1;sealA=1;fire=1;redT=1;burst(V(f.x,.5,f.z),['#ff2a1f','#ffffff'],{n:160,sp:[5,14],t:tex.star,size:.26,life:1,up:6})}else crack=Math.max(crack,.7);
    for(const pl of nearPlayers(fl,12))if(pl!==who)body(pl.group,k==='drop'?'launch':'stumble',.55)}
   else if(k==='hat'){skyJ=1;shake(.07);pump=Math.max(pump,.5)}
   else if(k==='burst'){gone=true;flash('#ffd0c0',.6,.6);shake(.6);for(const b of bells){sparks(b.g.position,260,1.3);chime(b,1.6)}
    ring(V(mid.x,.08,mid.z),'#ff6a4a',{max:20,dur:1,w:.14});S('shimmer',1)}}
  const job=add(END+8,(k,t0,dt)=>{
   const sc0=song?.pos?.(),t=sc0!=null&&!(t0>.6&&sc0<.05)?Math.max(0,sc0):t0;if(t>=END){job.t=job.dur;return}
   while(next<ev.length&&t>=ev[next][0]){hit(ev[next][1],t);next++}
   pump=Math.max(0,pump-dt*4);flare=Math.max(0,flare-dt*3.2);crack=Math.max(0,crack-dt*.18);skyJ=Math.max(0,skyJ-dt*9);
   const f=feet();if(camera){camera.getWorldDirection(camF);camF.y=0;camF.normalize();camR.set(-camF.z,0,camF.x)}else{camF.set(0,0,-1);camR.set(1,0,0)}
   // the sky bleeds in through the intro, goes nearly black in the hush, and burns after the drop
   const leave=Math.max(0,(t-K3G.burst)/(END-K3G.burst));
   const want=dropped?1:Math.min(.75,Math.max(0,(t-.6)/7)*.75+.0);red+=(want*(1-leave)-red)*Math.min(1,dt*(dropped?18:2));
   sky.material.opacity=Math.min(.98,red*1.05+hush*.6)*(1-leave);
   const hb=hush?.18:dropped?.85+.15*pump+.3*flare:.75;sky.material.color.setRGB(hb,hb*(hush?.4:.9),hb*(hush?.4:.9));
   sky.rotation.set((Math.random()-.5)*.012*skyJ,sky.rotation.y+dt*.02+(Math.random()-.5)*.02*skyJ,(Math.random()-.5)*.012*skyJ);
   const dimV=(dropped?.8-.25*flare:Math.min(.45,red*.6))+hush*.5;
   if(dimV*(1-leave)>.01&&!dimOn){dimOn=true;dimStart(me)}if(dimOn){me.v=Math.min(.95,dimV)*(1-leave);dimApply();if(t>K3G.burst&&leave>=.99){dimOn=false;me.v=0;dimEnd(me)}}
   // the orbit: centred on the court in front of me so the bells stay in view as they sweep round
   tmp.set(f.x,0,f.z).addScaledVector(camF,12);if(!midSet){mid.copy(tmp);midSet=true}else mid.lerp(tmp,Math.min(1,dt*1.2));
   let H=f.y+6.8+sin(t*1.1)*.5;{tmp.copy(mid).setY(H);const c=capFor(tmp,.45);capY+=(Math.max(f.y+4,c)-capY)*Math.min(1,dt*3);if(H>capY)H=capY}mid.y=H;
   // speed: slow then faster through the intro, frozen in the hush, racing after the drop
   const wantW=hush?0:dropped?2.6+pump*1.6:.35+Math.min(1,t/8)*1.1;omega+=(wantW-omega)*Math.min(1,dt*(hush?8:3));theta+=omega*dt;
   // clash pull: the bells rush together just before each hit and spring apart after it
   let c=0;for(const tc of K3G.clash){const d=t-tc;if(d>-.17&&d<0)c=Math.max(c,Math.pow((d+.17)/.17,2));else if(d>=0&&d<.9)c=Math.max(c,Math.exp(-d*7.5))}
   if(gone)c=0;
   const rise=ease(Math.min(1,Math.max(0,(t-.9)/1.3)));
   for(const [i,b] of bells.entries()){
    // the orb at the scorer's side first
    const side=V(f.x,f.y+1.2,f.z).addScaledVector(camR,b.side*.9).addScaledVector(camF,-.3);
    const orbLife=t<1.2?Math.min(1,t/.6):Math.max(0,1-(t-1.2)/.5);b.orb.position.copy(side);b.core.position.copy(side);
    b.orb.scale.setScalar((1.1+.25*sin(t*16))*orbLife+.001);b.orb.material.opacity=.95*orbLife;b.core.material.opacity=.95*orbLife;b.core.scale.setScalar(Math.max(.01,orbLife*(1+.3*pump)));
    if(t<.9)b.born.copy(side);
    // where it flies: an oval round the court, opposite each other, together on the clashes
    const a=theta+i*PI,Rx=9*(1+hush*.25),Rz=4.8*(1+hush*.25);
    const dir=tmp.copy(camR).multiplyScalar(cos(a)*Rx).addScaledVector(camF,sin(a)*Rz);const dl=dir.length()||1;
    const reach=Math.max(1.55,dl*(1-c));const home=mid.clone().addScaledVector(dir,reach/dl);home.y=mid.y+(1-c)*sin(a*2+t)*.6;
    if(hush)home.add(V(rand(-.08,.08),rand(-.08,.08),rand(-.08,.08)));
    if(camera){pa.copy(home).sub(camera.position);const d=pa.length();if(d<15&&c<.3)home.copy(camera.position).addScaledVector(pa,15/Math.max(d,1e-3))}
    if(rise<1)b.pos.lerpVectors(b.born,home,rise);else b.pos.lerp(home,Math.min(1,dt*(c>.2?30:7)));
    if(gone)b.pos.y+=leave*leave*dt*60;
    b.g.position.copy(b.pos);
    const s=1.75*Math.max(.01,rise)*(1+.08*pump+.12*flare)*(1-leave*.6);b.g.scale.setScalar(s);
    // facing: upright while flying, mouths turn toward each other for the clash; always spinning, rocking when it rings
    up.copy(b.pos).sub(mid);up.y=0;up.normalize();const tilt=Math.min(1,c*1.4)*1.25;up.multiplyScalar(Math.sin(tilt)).add(V(0,Math.cos(tilt),0)).normalize();
    b.ring=Math.max(0,b.ring-dt*1.6);b.spin+=dt*(1.2+omega*.8+b.ring*6);
    qt.setFromUnitVectors(Y,up);qs.setFromAxisAngle(Y,b.spin);b.q.copy(qt).multiply(qs);
    axis.set(cos(b.spin*.7),0,sin(b.spin*.7));const rock=sin(t*28)*.28*b.ring+sin(t*2.2+i)*.12*(1-c);qs.setFromAxisAngle(axis,rock);b.g.quaternion.copy(b.q).premultiply(qs);
    b.clap.position.x=sin(t*(20+b.ring*20))*.14*(b.ring+.25);
    const gl=Math.min(1,.4+pump*.5+flare*.6+b.ring*.4);b.shellM.opacity=Math.min(.85,gl*.6);b.halo.material.opacity=(.55+gl*.4)*rise*(1-leave);b.halo.scale.setScalar(1.8+gl*1.2+flare*.8);
    if(b.lamp){b.lamp.userData.busy=performance.now();b.lamp.position.copy(b.pos);b.lamp.intensity=(30+pump*40+flare*90)*rise*(1-leave)}
    if(rise>.3&&!gone){particles({count:1,life:.55,size:1.5,gravity:0,drag:.9,tex:tex.soft,make:(j,p,v,cc)=>{p.copy(b.pos).add(V(rand(-.4,.4),rand(-.6,.4),rand(-.4,.4)));v.set(0,0,0);cc.set(dropped?'#ff2a1f':'#b0140c')}});
     if(Math.random()<dt*(dropped?26:12))particles({count:1,life:1,size:.24,gravity:-1,drag:.96,tex:tex.star,make:(j,p,v,cc)=>{p.copy(b.pos).add(V(rand(-1.3,1.3),rand(-1.6,.6),rand(-1.3,1.3)));v.set(rand(-.6,.6),rand(-.6,.6),rand(-.6,.6));cc.set(j%2?'#ffd0c0':'#ff2a1f')}})}}
   // the charge swirling round the scorer before the bells come
   if(t<1.6&&Math.random()<dt*50)particles({count:2,life:.6,size:.22,gravity:0,drag:.9,tex:tex.star,make:(i,p,v,cc)=>{const a=rand(0,PI*2),d=rand(1.6,2.6);p.set(f.x+cos(a)*d,f.y+rand(.2,2.2),f.z+sin(a)*d);v.set(-sin(a)*5-cos(a)*2,rand(-.5,1),cos(a)*5-sin(a)*2);cc.set(i%2?'#ff2a1f':'#ffd0c0')}});
   // the flare where they meet
   const mp=bells[0].pos.clone().lerp(bells[1].pos,.5);meet.position.copy(mp);meet2.position.copy(mp);meet.scale.setScalar(2+flare*7);meet2.scale.setScalar(4+flare*12);meet.material.opacity=Math.min(1,flare*.9);meet2.material.opacity=Math.min(.85,flare*.6);
   // floor layers under the meeting point
   const fx_=mid.x,fz_=mid.z;
   crackM.position.set(fx_,.07,fz_);crackM.material.opacity=Math.min(1,crack*1.3)*(.8+.2*sin(t*22))*(1-leave);
   sealA=dropped&&!gone?Math.min(1,sealA+dt*3):Math.max(0,sealA-dt*2);seal.position.set(fx_,.085,fz_);seal.rotation.z+=dt*(.4+pump*1.5);seal.scale.setScalar(1+pump*.08+flare*.1);seal.material.opacity=sealA*(.75+.25*pump);
   pool.position.set(fx_,.065,fz_);pool.scale.setScalar(1+flare*.6);pool.material.opacity=Math.min(1,(red*.35+flare*.5+pump*.15))*(1-leave);
   fire=dropped&&!gone?Math.min(1,fire+dt*4):Math.max(0,fire-dt*3);fireRing.position.set(fx_,.09,fz_);fireRing.scale.setScalar(1+pump*.12);fireRing.material.opacity=fire*(.6+.4*sin(t*27));
   if(fire>.3&&Math.random()<dt*55)particles({count:2,life:.7,size:.8,gravity:-6,drag:.95,tex:tex.soft,make:(i,p,v,cc)=>{const a=rand(0,PI*2),d=rand(5.3,5.8);p.set(fx_+cos(a)*d,.2,fz_+sin(a)*d);v.set(0,rand(1,3.5),0);cc.set(i?'#ff2a1f':'#ff9a40')}});
   // red embers drifting up all over the court after the drop
   if(dropped&&!gone&&Math.random()<dt*40)particles({count:2,life:1.6,size:.2,gravity:-1.2,drag:.98,tex:tex.star,make:(i,p,v,cc)=>{p.set(fx_+rand(-14,14),rand(0,1),fz_+rand(-10,10));v.set(rand(-.4,.4),rand(1,3),rand(-.4,.4));cc.set(i%2?'#ff2a1f':'#ffb0a0')}});
  },()=>{me.v=0;dimEnd(me);song?.stop?.();for(const b of bells)K.freeL?.(b.lamp);remove(...objs)});
 }
 return {makers:M}}
