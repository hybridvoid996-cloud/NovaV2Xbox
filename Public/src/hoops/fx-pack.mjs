// Effect pack: 50 more make effects, 10 more dunk effects and player auras.
// Each effect is a short recipe built from shared pieces (bursts, spirals, rings, pillars, comets, sky tints...),
// each with its own colours and timing. The pieces use the effects engine's helpers (fx.mjs passes them in as K).
//
// List rows: [id, name, price, tier, description, shop-art style, [three colours]]
export const PACK=[
 // ---- Common ----
 ['glitter','Glitter Pop',11000,'Common','A pop of pink and silver glitter off the rim','burst',['#ff7ad9','#ffffff','#c9a6ff']],
 ['mintfizz','Mint Fizz',12000,'Common','Fizzy mint bubbles shoot up out of the net','fountain',['#7dffc8','#d6fff0','#3ce0b0']],
 ['snowpuff','Snow Puff',13000,'Common','A soft puff of snowflakes drifts down','rain',['#ffffff','#cfe8ff','#9fd0ff']],
 ['candyswirl','Candy Swirl',14000,'Common','Candy-stripe sparks swirl up around the hoop','helix',['#ff3d6e','#ffffff','#ff9ac0']],
 ['clovers','Lucky Clovers',16000,'Common','Green clovers and sparkles burst out','burst',['#38d86a','#9dff9a','#ffffff']],
 ['bluebirds','Blue Jays',17000,'Common','A flock of blue sparks flutters off the rim','orbit',['#3c9dff','#9fd4ff','#ffffff']],
 ['rosepetals','Rose Petals',18000,'Common','Red rose petals float down over the court','rain',['#ff3d5a','#ff8a9a','#ffd0d6']],
 ['popcorn','Popcorn',19000,'Common','The net pops like a popcorn machine','fountain',['#fff3dc','#ffffff','#ffcf9a']],
 ['neonspark','Neon Sparks',21000,'Common','Electric pink and cyan sparks crackle','burst',['#ff3dd6','#3ce0ff','#ffffff']],
 ['dusttrail','Comet Dust',23000,'Common','A single comet streaks into the rim','comet',['#ffd9a8','#ffffff','#ff9a5a']],
 // ---- Rare ----
 ['plasmajet','Plasma Jet',28000,'Rare','A plasma geyser blasts up through the hoop','fountain',['#a040ff','#ff3dd6','#ffffff']],
 ['aquageyser','Aqua Geyser',30000,'Rare','Water bursts up from the floor and rains back down','fountain',['#3cc8ff','#bff0ff','#1a7cff']],
 ['emberspiral','Ember Spiral',33000,'Rare','Embers spiral up the pole and scatter','helix',['#ff5a10','#ff9a3a','#ffd9a8']],
 ['toxicsplash','Toxic Splash',36000,'Rare','Toxic goo splashes out and the floor glows green','burst',['#7dff3a','#2bd45a','#d6ff9a']],
 ['crystalrain','Crystal Rain',38000,'Rare','Tiny crystals rain and twinkle on the court','rain',['#bfe6ff','#e8d6ff','#ffffff']],
 ['starorbit','Star Orbit',42000,'Rare','Stars orbit the rim, then fling outward','orbit',['#ffffff','#9fd0ff','#ffd9f0']],
 ['ripples','Ripple Rings',44000,'Rare','Rings ripple across the floor like water','rings',['#3ce0ff','#7d9dff','#ffffff']],
 ['prismburst','Prism Burst',47000,'Rare','White light splits into every colour','burst',['#ff3d5a','#38ff7a','#3c9dff']],
 ['thunderclap','Thunderclap',52000,'Rare','Two lightning bolts hit beside the hoop','bolt',['#bfd8ff','#ffffff','#6a9dff']],
 ['neonhalo','Neon Halo',55000,'Rare','A glowing halo rises off the rim','rings',['#ff3dd6','#a040ff','#ffffff']],
 ['cottoncandy','Cotton Candy Sky',58000,'Rare','The sky turns pink and blue and sparkles fall','sky',['#ff9ad8','#9fd4ff','#ffffff']],
 ['oceanwave','Ocean Wave',64000,'Rare','A wave of blue light rolls across the court','rings',['#1a7cff','#3ce0ff','#d6f4ff']],
 // ---- Epic ----
 ['dragonbreath','Dragon Breath',78000,'Epic','Fire jets blast up in a ring around the hoop','pillar',['#ff5a10','#ffb020','#ff2a10']],
 ['frostnova','Frost Nova',82000,'Epic','An icy blast freezes the floor and spikes burst up','spikes',['#cff3ff','#7dc8ff','#ffffff']],
 ['voidrift','Void Rift',88000,'Epic','A purple rift pulls in light, then bursts','vortex',['#a040ff','#1a0630','#ff3dd6']],
 ['solarflare','Solar Flare',92000,'Epic','A blinding flare and a ring of sun-fire','burst',['#ffb020','#ff5a10','#fff3dc']],
 ['nebula','Nebula Bloom',98000,'Epic','A coloured nebula blooms in the sky','sky',['#a040ff','#3c9dff','#ff3dd6']],
 ['spiritwisps','Spirit Wisps',104000,'Epic','Ghostly wisps drift up from the court','orbit',['#9fffe0','#c9a6ff','#ffffff']],
 ['crimsonmoon','Crimson Moon',112000,'Epic','The sky goes red and a crimson moon glows','sky',['#ff2a3a','#5a0010','#ff9a9a']],
 ['sandstorm','Sandstorm',118000,'Epic','A swirl of sand and dust sweeps the court','vortex',['#d9a86a','#f0d6a8','#8a6a40']],
 ['quantumhelix','Quantum Helix',126000,'Epic','A double helix of light twists up to the sky','helix',['#3ce0ff','#ff3dd6','#ffffff']],
 ['pixelstorm','Pixel Storm',134000,'Epic','Pixel blocks storm up and glitch out','fountain',['#38ff7a','#3c9dff','#ff3dd6']],
 ['emeraldstorm','Emerald Storm',142000,'Epic','Green lightning and emerald rain','bolt',['#2bff88','#9dffc8','#ffffff']],
 ['holorings','Holo Rings',148000,'Epic','Hologram rings stack up into the sky','rings',['#3ce0ff','#a6f0ff','#ffffff']],
 // ---- Legendary ----
 ['celestial','Celestial Pillar',165000,'Legendary','A pillar of light falls from the heavens','pillar',['#fff3dc','#9fd4ff','#ffffff']],
 ['infernorings','Inferno Rings',175000,'Legendary','Rings of fire explode out one after another','rings',['#ff5a10','#ffb020','#ff2a10']],
 ['northstorm','Northern Storm',185000,'Legendary','Aurora sky with lightning and snow','sky',['#2bff88','#3c9dff','#a040ff']],
 ['phantoms','Phantom Swarm',198000,'Legendary','A swarm of dark phantoms circles and dives','vortex',['#6a3cff','#1a0a3a','#c9a6ff']],
 ['crystalhall','Crystal Cathedral',210000,'Legendary','Giant crystals burst out of the floor','spikes',['#c9a6ff','#7dc8ff','#ffffff']],
 ['starfall','Starfall',225000,'Legendary','Shooting stars rain down onto the court','comet',['#ffffff','#9fd4ff','#ffd9f0']],
 ['tidalsurge','Tidal Surge',238000,'Legendary','A tidal ring of water crashes across the court','rings',['#1a7cff','#3ce0ff','#ffffff']],
 ['plasmacyclone','Plasma Cyclone',252000,'Legendary','A plasma cyclone spins up out of the hoop','vortex',['#ff3dd6','#3ce0ff','#a040ff']],
 ['goldenhour','Golden Hour',268000,'Legendary','The sky goes golden and light rays pour down','sky',['#ffb020','#ff7a2f','#fff3dc']],
 ['cosmicbloom','Cosmic Bloom',285000,'Legendary','A flower of stars opens over the court','burst',['#ff9ad8','#a040ff','#3ce0ff']],
 // ---- Mythic ----
 ['bigbang','Big Bang',330000,'Mythic','Everything collapses to a point, then explodes into a new universe','vortex',['#ffffff','#ffb020','#a040ff']],
 ['heavensgate','Heaven\'s Gate',360000,'Mythic','The clouds open, golden rings descend and light floods the court','pillar',['#fff3dc','#ffd9a8','#ffffff']],
 ['abyss','The Abyss',390000,'Mythic','The floor opens into a black abyss with red eyes of light','vortex',['#ff2a3a','#05000a','#ff7a5a']],
 ['hypernova','Hypernova Ring',430000,'Mythic','A giant ring of light expands across the whole park','rings',['#ffffff','#3ce0ff','#ff3dd6']],
 ['prismcollapse','Prism Collapse',470000,'Mythic','The sky shatters into rainbow glass and falls','sky',['#ff3d5a','#38ff7a','#3c9dff']],
 ['dragonstorm','Storm Dragon',520000,'Mythic','Two storm dragons circle the hoop and crash together','helix',['#6ab0ff','#ffffff','#a040ff']],
 ['kraken','Kraken',540000,'Mythic','Giant tentacles burst out of the court, wrap the hoop and slam down','fountain',['#3ce0ff','#a040ff','#1a0630']],
 ['timestop','Time Stop',565000,'Mythic','A giant clock freezes time into glass, then runs it backwards and shatters it','rings',['#9fe8ff','#ffe2a0','#ffffff']],
 ['planetfall','Planetfall',590000,'Mythic','A ringed planet sinks out of space and bursts into a galaxy','orbit',['#ffb070','#ff9ad8','#a05aff']],
 ['rifteye','The Rift',615000,'Mythic','The sky tears open and a giant eye fires a beam at the hoop','vortex',['#ff2a6a','#ff6aff','#05000a']],
 ['thousandcuts','Thousand Cuts',640000,'Mythic','Slashes of light cut the air, a beat of silence, then everything splits','bolt',['#ff2a3a','#ffffff','#9fe8ff']],
 ['crystalspire','Crystal Spire',670000,'Mythic','Rainbow crystals erupt, a floating gem lights them up, then they shatter','spikes',['#bfe8ff','#ff9ad8','#ffe08a']],
 ['spiritkoi','Spirit Koi',700000,'Mythic','Two glowing koi chase each other in a yin-yang circle and dive through the rim','helix',['#ff7a6a','#ffc860','#9fe8ff']]];

export const DUNK_PACK=[
 ['dunk_neon','Neon Slam',45000,'Rare','Neon rings blast out of the rim','rings',['#ff3dd6','#3ce0ff','#ffffff']],
 ['dunk_hammer','Thunder Hammer',80000,'Epic','Three bolts slam down with the ball','bolt',['#bfd8ff','#ffffff','#6a9dff']],
 ['dunk_lava','Lava Burst',95000,'Epic','Lava sprays up from under the rim','fountain',['#ff5a10','#ffb020','#ff2a10']],
 ['dunk_rainbow','Rainbow Slam',110000,'Epic','A rainbow shockwave and confetti','burst',['#ff3d5a','#38ff7a','#3c9dff']],
 ['dunk_pixel','Pixel Slam',125000,'Epic','The rim glitches and pixels explode','fountain',['#38ff7a','#3c9dff','#ff3dd6']],
 ['dunk_gravity','Zero Gravity',160000,'Legendary','Everyone nearby floats up into the air','orbit',['#a6f0ff','#c9a6ff','#ffffff']],
 ['dunk_void','Void Slam',190000,'Legendary','A void dome swallows the hoop, then bursts','vortex',['#a040ff','#1a0630','#ff3dd6']],
 ['dunk_phoenix','Phoenix Slam',240000,'Legendary','Fire wings spread out from the rim','helix',['#ff5a10','#ffb020','#fff3dc']],
 ['dunk_star','Starburst Slam',280000,'Mythic','A star explodes at the rim and lights up the sky','burst',['#ffffff','#ffd9a8','#9fd4ff']],
 ['dunk_titan','Titan Slam',450000,'Mythic','The court shakes, a pillar of light hits and everyone flies','pillar',['#ffb020','#ffffff','#ff5a10']]];

// player auras: always on around your player (park and games). [.., style, colours]
export const AURAS=[
 ['aura_flame','Flame Aura',40000,'Rare','Flames lick up around you','rise',['#ff5a10','#ffb020','#ff2a10']],
 ['aura_frost','Frost Aura',45000,'Rare','Cold mist and snow drift around you','rise',['#cff3ff','#7dc8ff','#ffffff']],
 ['aura_toxic','Toxic Aura',50000,'Rare','Green fumes bubble up around you','rise',['#7dff3a','#2bd45a','#d6ff9a']],
 ['aura_hearts','Love Aura',55000,'Rare','Hearts float up around you','hearts',['#ff5c9a','#ff9ac0','#ffffff']],
 ['aura_electric','Electric Aura',85000,'Epic','Electric sparks crackle all over you','spark',['#6ab0ff','#ffffff','#3ce0ff']],
 ['aura_shadow','Shadow Aura',90000,'Epic','Dark smoke pours off you','smoke',['#1a0a2a','#3a1a5a','#a040ff']],
 ['aura_galaxy','Galaxy Aura',110000,'Epic','Stars orbit around you','orbit',['#ffffff','#a040ff','#3c9dff']],
 ['aura_sakura','Sakura Aura',95000,'Epic','Cherry blossoms swirl around you','petals',['#ffb6d9','#ff8ac0','#ffffff']],
 ['aura_diamond','Diamond Aura',160000,'Legendary','Diamond sparkles orbit you with a glowing ring','orbit',['#bfe6ff','#ffffff','#e8d6ff']],
 ['aura_angel','Angel Aura',200000,'Legendary','A golden halo and soft light','halo',['#fff3dc','#ffd9a8','#ffffff']],
 ['aura_demon','Demon Aura',220000,'Legendary','Red fire and dark smoke rise off you','rise',['#ff2a3a','#5a0010','#ff7a5a']],
 ['aura_rainbow','Rainbow Aura',260000,'Legendary','Every colour flows up around you','rainbow',['#ff3d5a','#38ff7a','#3c9dff']],
 ['aura_god','God Mode',500000,'Mythic','Lightning, a halo, a glowing ring and light rising off you','god',['#ffffff','#9fd4ff','#ffb020']]];

// ---------------------------------------------------------------------------------------------
export function packMakers(K){
 const {THREE,V,rand,sph,ease,particles,sky,flash,shake,sfx,light,add,remove,rimOf,nearPlayers,body,bolt,scene,camera,quality,tex,textSprite,RIM_X}=K;
 const C=h=>new THREE.Color(h),pick=(c,cols)=>c.set(cols[(Math.random()*cols.length)|0]);
 const S=(n,...a)=>{try{sfx[n]?.(...a)}catch{}};
 const glowMat=(col,o=1)=>new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:o,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});
 // ---- building pieces ----
 const burst=(at,cols,{n=200,sp=[3,9],size=.18,life=1.2,g=-6,t,delay=0,drag=.98,up=0}={})=>particles({count:n,life,size,gravity:g,drag,tex:t,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(sp[0],sp[1]));v.y+=up;pick(c,cols);return delay?{delay:Math.random()*delay}:null}});
 const fountain=(at,cols,{n=260,h=10,spread=1.6,size=.2,life=1.8,g=-9,t,delay=.5}={})=>particles({count:n,life,size,gravity:g,tex:t,make:(i,p,v,c)=>{p.copy(at);v.set(rand(-spread,spread),Math.sqrt(2*-g*h)*rand(.7,1),rand(-spread,spread));pick(c,cols);return {delay:Math.random()*delay}}});
 const helix=(at,cols,{n=320,h=9,r=1.2,turns=3,life=1.8,size=.2,strands=2,spd=1}={})=>{const N=Math.max(6,Math.round(n*quality()));const ph=new Float32Array(N);for(let i=0;i<N;i++)ph[i]=(i%strands)/strands*Math.PI*2;
  return particles({count:n,life,size,gravity:0,make:(i,p,v,c)=>{p.copy(at);c.set(cols[i%strands%cols.length]);return {delay:Math.random()*.9}},step:(i,pos,vel,a,dt)=>{const j=i*3,k=a/life,ang=ph[i%N]+k*turns*Math.PI*2*spd,rr=r*(1+k*.5);pos[j]=at.x+Math.cos(ang)*rr;pos[j+1]=at.y+k*h;pos[j+2]=at.z+Math.sin(ang)*rr}})};
 const vortex=(at,cols,{n=500,r=8,life=1.6,size=.22,pull=true}={})=>{const N=Math.max(6,Math.round(n*quality())),a0=new Float32Array(N),r0=new Float32Array(N),y0=new Float32Array(N);for(let i=0;i<N;i++){a0[i]=Math.random()*Math.PI*2;r0[i]=r*rand(.4,1);y0[i]=rand(-1,3)}
  return particles({count:n,life,size,gravity:0,make:(i,p,v,c)=>{p.copy(at);pick(c,cols);return {life}},step:(i,pos,vel,a,dt)=>{const j=i*3,m=i%N,k=Math.min(1,a/life),rr=pull?r0[m]*(1-ease(k)):r0[m]*ease(k),ang=a0[m]+k*7;pos[j]=at.x+Math.cos(ang)*rr;pos[j+1]=at.y+y0[m]*(pull?1-k:k);pos[j+2]=at.z+Math.sin(ang)*rr}})};
 const ring=(at,col,{max=10,dur=1,w=.12,flat=true,delay=0,o=1}={})=>setTimeout(()=>{const m=new THREE.Mesh(new THREE.RingGeometry(1-w,1,72),glowMat(col,o));if(flat)m.rotation.x=-Math.PI/2;else if(camera)m.lookAt(camera.position);m.position.copy(at);scene.add(m);add(dur,k=>{m.scale.setScalar(.3+ease(k)*max);m.material.opacity=o*(1-k)},()=>remove(m))},delay*1000);
 const dome=(at,col,{max=6,dur=1.1,o=.6}={})=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),glowMat(col,o));m.position.copy(at);scene.add(m);add(dur,k=>{m.scale.setScalar(.2+ease(k)*max);m.material.opacity=o*(1-k)},()=>remove(m))};
 const pillar=(at,col,{h=40,r=1.2,dur=2.2,o=.8,from='down'}={})=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32,1,true),new THREE.MeshBasicMaterial({color:col,map:tex.energy,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false}));m.position.set(at.x,at.y+h/2,at.z);scene.add(m);
  add(dur,(k,t)=>{const o2=Math.min(ease(t/.2),ease((dur-t)/.6));m.material.opacity=o*o2;m.scale.set(1+.15*Math.sin(t*30),from==='down'?Math.min(1,t/.25):1,1+.15*Math.sin(t*30));if(m.material.map)m.material.map.offset.y-=.04},()=>remove(m))};
 const orbit=(at,cols,{n=160,r=2.4,life=2.4,size=.24,fling=true,h=1.5,t}={})=>{const N=Math.max(6,Math.round(n*quality())),a0=new Float32Array(N),hy=new Float32Array(N);for(let i=0;i<N;i++){a0[i]=Math.random()*Math.PI*2;hy[i]=rand(-h,h)}
  return particles({count:n,life,size,gravity:0,tex:t,make:(i,p,v,c)=>{p.copy(at);pick(c,cols);return {life}},step:(i,pos,vel,a,dt)=>{const j=i*3,m=i%N,k=a/life,rr=r*(fling&&k>.7?1+(k-.7)*14:Math.min(1,k*5)),ang=a0[m]+a*3.2;pos[j]=at.x+Math.cos(ang)*rr;pos[j+1]=at.y+hy[m]+Math.sin(a*4+m)*.2;pos[j+2]=at.z+Math.sin(ang)*rr}})};
 const rain=(ctr,cols,{n=500,area=14,h=14,t,size=.2,g=-5,life=3,spread=2}={})=>particles({count:n,life,size,gravity:g,drag:.99,tex:t,make:(i,p,v,c)=>{p.set(ctr.x+rand(-area,area),h+rand(0,4),ctr.z+rand(-area,area));v.set(rand(-.5,.5),rand(-2,0),rand(-.5,.5));pick(c,cols);return {delay:Math.random()*spread}}});
 const fireworks=(ctr,cols,{n=4,h=[12,20],spread=10,gap=.35,size=.3}={})=>{for(let i=0;i<n;i++)setTimeout(()=>{const at=ctr.clone().add(V(rand(-spread,spread),rand(h[0],h[1]),rand(-spread*.7,spread*.7)));burst(at,[cols[i%cols.length],'#ffffff'],{n:180,sp:[5,9],size,g:-3,life:1.6});S('boom',.4)},300+i*gap*1000)};
 const comets=(ctr,cols,{n=6,spread=10,dur=1.2,trail=60}={})=>{for(let i=0;i<n;i++)setTimeout(()=>{const to=ctr.clone().add(V(rand(-spread,spread),0,rand(-spread*.6,spread*.6)));to.y=.2;const from=to.clone().add(V(rand(-14,14),rand(26,36),rand(-10,10))),d=to.clone().sub(from);
   particles({count:trail,life:.45,size:.5,gravity:0,make:(j,p,v,c)=>{const k=j/trail;p.copy(from).addScaledVector(d,k);pick(c,cols);return {delay:k*.42}}});setTimeout(()=>{burst(to,cols,{n:90,sp:[3,7],size:.2,up:3});ring(to,cols[0],{max:4,dur:.6});S('boom',.35)},430)},i*dur/n*1000)};
 const bolts=(at,col,{n=3,gap=.18,r=3,height=34}={})=>{for(let i=0;i<n;i++)setTimeout(()=>bolt(at.clone().add(V(rand(-r,r),0,rand(-r,r))).setY(.05),{color:C(col).getHex(),height,quiet:i>0}),i*gap*1000)};
 const spikes=(at,col,{n=14,rmin=1,rmax=3.6,hmin=1.2,hmax=3,dur=2.6}={})=>{const mat=new THREE.MeshStandardMaterial({color:col,roughness:.1,metalness:.2,emissive:col,emissiveIntensity:.5,transparent:true,opacity:.92});const L=[];
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2+rand(-.15,.15),d=rand(rmin,rmax),h=rand(hmin,hmax),m=new THREE.Mesh(new THREE.ConeGeometry(rand(.2,.4),h,6),mat);m.position.set(at.x+Math.cos(a)*d,-h/2,at.z+Math.sin(a)*d);m.rotation.set(Math.sin(a)*.3,0,-Math.cos(a)*.3);m.userData.h=h;m.userData.at=i*.025;scene.add(m);L.push(m)}
  add(dur,(k,t)=>{for(const m of L){const e=ease((t-m.userData.at)/.2);m.position.y=-m.userData.h/2+e*m.userData.h*.5}mat.opacity=t>dur-.35?.92*(dur-t)/.35:.92},()=>{for(const m of L)burst(m.position.clone().setY(.6),[col,'#ffffff'],{n:18,sp:[2,5],size:.15,life:.8,g:-10});remove(...L);mat.dispose()})};
 const floorGlow=(at,col,{r=7,dur=3,o=.6}={})=>{const m=new THREE.Mesh(new THREE.CircleGeometry(r,48),new THREE.MeshBasicMaterial({color:col,map:tex.soft,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));m.rotation.x=-Math.PI/2;m.position.set(at.x,.06,at.z);scene.add(m);add(dur,(k,t)=>{m.material.opacity=o*Math.min(ease(t/.3),ease((dur-t)/.8))},()=>remove(m))};
 const rays=(at,cols,{n=8,h=26,dur=2.6,r=5}={})=>{const L=[];for(let i=0;i<n;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(.12,.45,h,10,1,true),glowMat(cols[i%cols.length],0));const a=i/n*Math.PI*2;m.position.set(at.x+Math.cos(a)*r,h/2,at.z+Math.sin(a)*r);m.userData.a=a;scene.add(m);L.push(m)}
  add(dur,(k,t)=>{for(const m of L){m.material.opacity=.5*Math.min(ease(t/.3),ease((dur-t)/.7))*(.7+.3*Math.sin(t*12+m.userData.a*3));const a=m.userData.a+t*.6;m.position.x=at.x+Math.cos(a)*r;m.position.z=at.z+Math.sin(a)*r}},()=>remove(...L))};
 const word=(text,col,ctr)=>{const s=textSprite(text,col);s.position.copy(ctr).y=13;scene.add(s);add(2.4,(k,t)=>{const o=Math.min(ease(t/.25),ease((2.4-t)/.6)),pop=t<.4?1+.35*Math.sin(t/.4*Math.PI):1;s.scale.set(22*o*pop,5.5*o*pop,1);s.material.opacity=o;s.position.y=13+t*.6},()=>remove(s))};
 const skyT=(col,alpha=.55,dur=4,o={})=>sky({color:C(col).getHex(),alpha,dur,inT:.4,outT:1.2,...o});
 const knock=(at,r,kind='stumble',dur=1)=>{for(const p of nearPlayers(at,r))setTimeout(()=>body(p.group,kind,dur,kind==='launch'?14:undefined),p.pos.distanceTo(at)*35)};
 const L=(at,col,i=70,d=18,t=.9)=>light(at,C(col).getHex(),i,d,t);
 // where things happen on a court
 const spots=court=>{const r=rimOf(court),ctr=court.group.localToWorld(V(RIM_X-6,0,0)),floor=V(r.x,.08,r.z);return {r,ctr,floor}};
 const M={};
 const E=(id,fn)=>{M[id]=(court,opts)=>{const o=spots(court);fn(o.r,o.ctr,o.floor,PAL[id],court)}};
 const PAL=Object.fromEntries([...PACK,...DUNK_PACK].map(x=>[x[0],x[6]]));

 // ======================= make effects =======================
 E('glitter',(r,ctr,f,P)=>{burst(r,P,{n:240,sp:[2,7],size:.12,t:tex.star,g:-4});S('chime',.6)});
 E('mintfizz',(r,ctr,f,P)=>{fountain(r,P,{n:160,h:4,spread:.8,size:.4,g:-2,t:tex.bubble,life:2.2});S('shimmer',.5)});
 E('snowpuff',(r,ctr,f,P)=>{burst(r,P,{n:120,sp:[1,4],size:.25,g:-1,life:2.4,drag:.95});rain(r,P,{n:200,area:4,h:r.y+3,size:.16,g:-1.2,life:3});S('shimmer',.4)});
 E('candyswirl',(r,ctr,f,P)=>{helix(f,P,{n:260,h:5,r:.8,turns:2.5,size:.22});S('chime',.6)});
 E('clovers',(r,ctr,f,P)=>{burst(r,P,{n:200,sp:[3,8],size:.22,t:tex.petal,g:-5});burst(r,['#ffffff'],{n:60,sp:[2,5],size:.1,t:tex.star});S('chime',.7)});
 E('bluebirds',(r,ctr,f,P)=>{orbit(r,P,{n:120,r:1.6,life:2,size:.2,h:.6});S('whoosh',.5)});
 E('rosepetals',(r,ctr,f,P)=>{rain(ctr,P,{n:320,area:9,h:12,t:tex.petal,size:.3,g:-1.4,life:4});S('chime',.5)});
 E('popcorn',(r,ctr,f,P)=>{for(let i=0;i<6;i++)setTimeout(()=>{burst(r,P,{n:40,sp:[2,5],size:.26,g:-9,life:1.2,up:4});S('bounce',.3)},i*130)});
 E('neonspark',(r,ctr,f,P)=>{burst(r,P,{n:260,sp:[4,11],size:.13,g:-8,life:.9});L(r,P[0],60,14,.4);S('zap',.6)});
 E('dusttrail',(r,ctr,f,P)=>{comets(r.clone().setY(0),P,{n:1,spread:.1});setTimeout(()=>burst(r,P,{n:160,sp:[2,6]}),450)});
 E('plasmajet',(r,ctr,f,P)=>{fountain(r,P,{n:400,h:14,spread:.6,size:.26});pillar(r,P[0],{h:16,r:.4,dur:1.2,from:'up'});L(r,P[0],80,20,1.2);S('zap',.8);S('whoosh',.8)});
 E('aquageyser',(r,ctr,f,P)=>{fountain(f,P,{n:500,h:9,spread:1.2,size:.24,life:2.4});ring(f,P[0],{max:6,dur:1.2});S('whoosh',.8)});
 E('emberspiral',(r,ctr,f,P)=>{helix(f,P,{n:360,h:9,r:1,turns:3,strands:3,size:.22});setTimeout(()=>burst(r.clone().setY(9),P,{n:160,sp:[3,7],g:-4}),1500);S('whoosh',.6)});
 E('toxicsplash',(r,ctr,f,P)=>{burst(r,P,{n:300,sp:[3,8],size:.32,g:-12,life:1.4});floorGlow(f,P[0],{r:6,dur:3});S('boom',.4)});
 E('crystalrain',(r,ctr,f,P)=>{rain(ctr,P,{n:600,area:10,h:14,t:tex.star,size:.22,g:-6,life:2.6});S('shimmer',1)});
 E('starorbit',(r,ctr,f,P)=>{orbit(r,P,{n:200,r:1.8,life:2.4,t:tex.star,size:.3});S('shimmer',.7)});
 E('ripples',(r,ctr,f,P)=>{for(let i=0;i<5;i++)ring(f,P[i%3],{max:9,dur:1.6,delay:i*.25,w:.06});S('chime',.6)});
 E('prismburst',(r,ctr,f,P)=>{flash('#ffffff',.25,.25);burst(r,['#ff3d5a','#ffb020','#38ff7a','#3ce0ff','#3c9dff','#a040ff'],{n:420,sp:[4,12],size:.2,g:-4});L(r,'#ffffff',90,22,.6);S('chime',1)});
 E('thunderclap',(r,ctr,f,P)=>{bolts(f,P[0],{n:2,gap:.22,r:2.5});knock(f,4,'stumble',.7)});
 E('neonhalo',(r,ctr,f,P)=>{for(let i=0;i<3;i++)ring(r.clone().setY(r.y+i*.6),P[i%2],{max:2.2,dur:1.6,delay:i*.2,w:.12});burst(r,P,{n:120,sp:[1,3],size:.15,g:2});S('shimmer',.7)});
 E('cottoncandy',(r,ctr,f,P)=>{skyT(P[0],.45,4.5,{additive:true});rain(ctr,P,{n:400,area:12,h:14,t:tex.star,size:.2,g:-3});S('chime',.8)});
 E('oceanwave',(r,ctr,f,P)=>{ring(f,P[0],{max:16,dur:1.8,w:.25,o:.8});ring(f,P[1],{max:14,dur:1.8,w:.12,delay:.15});particles({count:500,life:1.6,size:.24,gravity:-6,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2;p.set(f.x,.2,f.z);v.set(Math.cos(a)*rand(6,10),rand(2,5),Math.sin(a)*rand(6,10));pick(c,P)}});S('whoosh',1)});
 E('dragonbreath',(r,ctr,f,P)=>{for(let i=0;i<6;i++){const a=i/6*Math.PI*2,at=f.clone().add(V(Math.cos(a)*3,0,Math.sin(a)*3));setTimeout(()=>{fountain(at,P,{n:120,h:6,spread:.4,size:.45,g:-2,life:1.1,delay:.6});L(at,P[0],50,10,1)},i*90)}shake(.5);S('whoosh',1);S('boom',.6)});
 E('frostnova',(r,ctr,f,P)=>{flash('#dff4ff',.35,.3);ring(f,P[0],{max:10,dur:1,w:.3});floorGlow(f,P[1],{r:7,dur:3,o:.5});spikes(f,P[0],{n:14});knock(f,3.2,'freeze',1.8);S('crack',.9);S('shimmer',1)});
 E('voidrift',(r,ctr,f,P)=>{skyT('#0a0218',.6,3.2);vortex(r,P,{n:500,r:7,life:1.4});setTimeout(()=>{burst(r,P,{n:300,sp:[6,14],g:0,drag:.95});dome(r,P[0],{max:5});flash('#2a0a4a',.4,.4);shake(.6);S('boom',1)},1400);S('rumble',1.5,.6)});
 E('solarflare',(r,ctr,f,P)=>{flash('#fff3dc',.6,.5);dome(r,P[0],{max:4,o:.8});ring(f,P[1],{max:12,dur:1.2,w:.2});burst(r,P,{n:360,sp:[5,13],size:.24,g:-2});L(r,P[0],120,30,1);shake(.4);S('boom',.8)});
 E('nebula',(r,ctr,f,P)=>{skyT('#05020f',.7,5);const at=ctr.clone().setY(18);particles({count:900,life:4.4,size:.9,gravity:0,drag:.99,make:(i,p,v,c)=>{p.copy(at);sph(v,rand(.5,4));v.y*=.4;pick(c,P);return {delay:Math.random()*.6}}});rain(ctr,['#ffffff'],{n:200,area:16,h:20,t:tex.star,g:-2});S('shimmer',1)});
 E('spiritwisps',(r,ctr,f,P)=>{skyT('#020a10',.45,4.5);particles({count:90,life:3.6,size:.5,gravity:1.2,drag:.98,make:(i,p,v,c)=>{p.set(ctr.x+rand(-8,8),.3,ctr.z+rand(-6,6));v.set(rand(-.5,.5),rand(.5,1.5),rand(-.5,.5));pick(c,P);return {delay:Math.random()*1.2}}});orbit(r,P,{n:80,r:1.4,size:.35,life:3});S('shimmer',.8)});
 E('crimsonmoon',(r,ctr,f,P)=>{skyT('#1a0004',.8,5.5);const g=new THREE.Mesh(new THREE.CircleGeometry(9,48),glowMat(P[0],0));const at=ctr.clone().add(V(0,40,-60));if(camera){const d=camera.getWorldDirection(V()).setY(0).normalize();at.copy(camera.position).addScaledVector(d,140).add(V(0,40,0))}g.position.copy(at);if(camera)g.lookAt(camera.position);const halo=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshBasicMaterial({color:P[0],map:tex.soft,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));halo.position.copy(at);halo.quaternion.copy(g.quaternion);scene.add(g,halo);
  add(5.5,(k,t)=>{const o=Math.min(ease(t/1),ease((5.5-t)/1));g.material.opacity=o;halo.material.opacity=.7*o},()=>remove(g,halo));rain(ctr,P,{n:200,area:14,h:16,t:tex.petal,size:.25,g:-1.5,life:4});S('rumble',2,.5)});
 E('sandstorm',(r,ctr,f,P)=>{skyT('#6a4a20',.45,4);particles({count:900,life:2.6,size:.35,gravity:0,additive:false,make:(i,p,v,c)=>{p.set(ctr.x+rand(-16,16),rand(.2,5),ctr.z+rand(-12,12));v.set(9,rand(-.3,.3),rand(-1,1));pick(c,P);return {delay:Math.random()*2}}});vortex(f,P,{n:300,r:4,life:2,pull:false});S('whoosh',1);S('rumble',2,.4)});
 E('quantumhelix',(r,ctr,f,P)=>{helix(f,P,{n:500,h:24,r:1.3,turns:5,strands:2,size:.25,life:2.2});pillar(f,P[2],{h:30,r:.25,dur:2,o:.6});L(r,P[0],80,20,2);S('zap',.7);S('shimmer',.8)});
 E('pixelstorm',(r,ctr,f,P)=>{fountain(r,P,{n:420,h:10,spread:2.2,size:.4,t:tex.square,g:-7});setTimeout(()=>flash('#38ff7a',.15,.1),300);setTimeout(()=>flash('#3c9dff',.15,.1),600);S('zap',.8);S('zap',.4)});
 E('emeraldstorm',(r,ctr,f,P)=>{skyT('#012a14',.6,4);bolts(f,P[0],{n:4,gap:.3,r:5});rain(ctr,P,{n:500,area:12,h:16,t:tex.star,size:.2,g:-8,life:2.4});knock(f,5,'stumble',.8)});
 E('holorings',(r,ctr,f,P)=>{for(let i=0;i<8;i++)setTimeout(()=>{const m=new THREE.Mesh(new THREE.TorusGeometry(1.4,.03,6,64),glowMat(P[i%2],0));m.rotation.x=Math.PI/2;m.position.copy(f);scene.add(m);add(2.4,(k,t)=>{m.position.y=f.y+ease(k)*14;m.material.opacity=.9*(1-k);m.rotation.z=t*2},()=>remove(m))},i*130);S('shimmer',.8)});
 E('celestial',(r,ctr,f,P)=>{skyT('#0a1430',.5,4);pillar(f,P[0],{h:60,r:1.6,dur:2.6});dome(f.clone().setY(.5),P[1],{max:7,dur:1.4});ring(f,P[2],{max:12,dur:1.4,w:.15});rain(f,P,{n:300,area:3,h:20,t:tex.star,size:.2,g:-10,life:2});flash('#ffffff',.4,.5);L(f.clone().setY(3),P[0],120,30,2.4);S('chime',1);S('boom',.6)});
 E('infernorings',(r,ctr,f,P)=>{skyT('#2a0600',.45,3.4);for(let i=0;i<5;i++)setTimeout(()=>{ring(f,P[i%3],{max:8+i*2,dur:1,w:.3,o:.9});particles({count:120,life:.8,size:.4,gravity:3,make:(j,p,v,c)=>{const a=j/120*Math.PI*2;p.copy(f);v.set(Math.cos(a)*(8+i*2),rand(0,1.5),Math.sin(a)*(8+i*2));pick(c,P)}});S('boom',.5)},i*260);shake(.5)});
 E('northstorm',(r,ctr,f,P)=>{K.make('aurora',court0(ctr));bolts(f,'#bfd8ff',{n:3,gap:.5,r:7});rain(ctr,['#ffffff','#cfe8ff'],{n:500,area:14,h:14,size:.14,g:-3,life:3})});
 E('phantoms',(r,ctr,f,P)=>{skyT('#05020f',.6,4.5);orbit(r.clone().setY(5),P,{n:260,r:6,life:3,size:.5,h:2.5});setTimeout(()=>{vortex(f,P,{n:300,r:6,life:.9});setTimeout(()=>{burst(f.clone().setY(.5),P,{n:240,sp:[5,10]});knock(f,6,'fall',2);shake(.8);S('boom',1)},900)},2000);S('whoosh',1)});
 E('crystalhall',(r,ctr,f,P)=>{flash('#e8d6ff',.3,.3);spikes(ctr,P[0],{n:22,rmin:2,rmax:9,hmin:2.5,hmax:6,dur:3.4});floorGlow(ctr,P[1],{r:10,dur:3.4,o:.4});burst(r,P,{n:200,sp:[2,6],t:tex.star});shake(.7);S('crack',1);S('shimmer',1)});
 E('starfall',(r,ctr,f,P)=>{skyT('#020414',.7,4.5);comets(ctr,P,{n:9,spread:12,dur:3});S('shimmer',1)});
 E('tidalsurge',(r,ctr,f,P)=>{skyT('#021a3a',.4,3.6);for(let i=0;i<3;i++)ring(f,P[i],{max:18,dur:2,w:.3,delay:i*.3,o:.8});particles({count:900,life:2,size:.3,gravity:-9,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2,s=rand(7,12);p.set(f.x,.3,f.z);v.set(Math.cos(a)*s,rand(4,8),Math.sin(a)*s);pick(c,P);return {delay:Math.random()*.6}}});knock(f,9,'stumble',1);S('whoosh',1.2);S('rumble',1.5,.6)});
 E('plasmacyclone',(r,ctr,f,P)=>{skyT('#10021a',.55,4);helix(f,P,{n:700,h:16,r:2.2,turns:6,strands:3,size:.26,life:2.6});vortex(f,P,{n:300,r:6,life:2.2,pull:false});knock(f,5,'launch',1.2);S('whoosh',1.2);S('zap',.8)});
 E('goldenhour',(r,ctr,f,P)=>{skyT(P[1],.5,5,{additive:true});rays(ctr,P,{n:10,h:30,r:7,dur:4});rain(ctr,P,{n:300,area:12,h:14,t:tex.star,size:.2,g:-1.5,life:4});S('chime',1);S('shimmer',1)});
 E('cosmicbloom',(r,ctr,f,P)=>{skyT('#04020c',.6,4.5);const at=ctr.clone().setY(16);particles({count:700,life:2.6,size:.3,gravity:0,drag:.97,make:(i,p,v,c)=>{const petal=i%8,a=petal/8*Math.PI*2+rand(-.15,.15),s=rand(2,9);p.copy(at);v.set(Math.cos(a)*s,Math.sin(a*2)*1.5,Math.sin(a)*s);pick(c,P);return {delay:rand(0,.3)}}});fireworks(ctr,P,{n:3});S('shimmer',1)});
 E('bigbang',(r,ctr,f,P)=>{skyT('#000000',.95,6,{inT:.6});const at=ctr.clone().setY(12);vortex(at,['#ffffff',P[2]],{n:900,r:22,life:2});setTimeout(()=>{flash('#ffffff',.9,.8);shake(1.6);S('boom',1.8);dome(at,P[0],{max:30,dur:1.6,o:.7});burst(at,P,{n:900,sp:[8,26],size:.4,g:0,drag:.96,life:2.4});K.make('galaxysky',court0(ctr));knock(f,14,'fall',2.4)},2000);S('rumble',2,.8)});
 E('heavensgate',(r,ctr,f,P)=>{skyT('#fff3dc',.5,6,{additive:true});for(let i=0;i<4;i++)setTimeout(()=>{const m=new THREE.Mesh(new THREE.TorusGeometry(3+i,.08,8,80),glowMat(P[i%2],0));m.rotation.x=Math.PI/2;m.position.copy(f).setY(30);scene.add(m);add(3,(k,t)=>{m.position.y=30-ease(k)*28;m.material.opacity=Math.min(1,t*3)*(1-ease((k-.8)/.2));m.rotation.z=t},()=>remove(m))},i*350);
  setTimeout(()=>{pillar(f,P[2],{h:70,r:3,dur:2.4});flash('#ffffff',.6,.6);rain(ctr,P,{n:400,area:12,h:18,t:tex.petal,size:.3,g:-1,life:4});S('chime',1);S('cheer',1.5)},2200);rays(ctr,P,{n:12,h:40,r:9,dur:5});S('shimmer',1)});
 E('abyss',(r,ctr,f,P)=>{skyT('#0a0000',.85,5.4);const pit=new THREE.Mesh(new THREE.CircleGeometry(1,48),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.95,depthWrite:false}));pit.rotation.x=-Math.PI/2;pit.position.set(ctr.x,.05,ctr.z);scene.add(pit);
  add(5.4,(k,t)=>{pit.scale.setScalar(8*Math.min(ease(t/.8),ease((5.4-t)/1)))},()=>remove(pit));ring(ctr.clone().setY(.07),P[0],{max:8,dur:5,w:.04,o:.9});
  particles({count:24,life:4,size:1.2,gravity:0,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2,d=rand(1,6);p.set(ctr.x+Math.cos(a)*d,.3,ctr.z+Math.sin(a)*d);c.set(P[0]);return {delay:1+Math.random()*1.5}}});vortex(ctr.clone().setY(1),P,{n:400,r:9,life:2});for(const p of nearPlayers(ctr,8))body(p.group,'fall',3);shake(1);S('rumble',4,1)});
 E('hypernova',(r,ctr,f,P)=>{flash('#ffffff',.7,.6);for(let i=0;i<3;i++)ring(f.clone().setY(.1+i*1.5),P[i],{max:60,dur:2.6,w:.04,delay:i*.2,o:1});dome(r,P[1],{max:10,dur:1.4,o:.8});burst(r,P,{n:600,sp:[10,30],size:.3,g:0,drag:.97});knock(f,30,'fall',2.2);shake(1.4);S('boom',1.6);L(r,'#ffffff',150,60,1.6)});
 E('prismcollapse',(r,ctr,f,P)=>{skyT('#ffffff',.35,4.6,{additive:true});const cols=['#ff3d5a','#ffb020','#38ff7a','#3ce0ff','#3c9dff','#a040ff'];setTimeout(()=>{flash('#ffffff',.5,.3);S('crack',1);particles({count:900,life:3,size:.5,gravity:-9,tex:tex.square,make:(i,p,v,c)=>{p.set(ctr.x+rand(-16,16),rand(20,30),ctr.z+rand(-14,14));v.set(rand(-1,1),rand(-2,0),rand(-1,1));pick(c,cols);return {delay:Math.random()*.8}}});setTimeout(()=>S('shimmer',1),900)},700);rays(ctr,cols,{n:6,h:30,r:6,dur:4})});
 // ---- reusable serpent dragon: an instanced, scaled body that follows the trail of its head ----
 // colours: hue0..hue0+span runs head → tail; the head, eyes, mouth and mane each get their own colour.
 const DRAGON_SKINS={
  storm:{hue0:.52,span:.62,emissive:0x3a1a7a,headHue:.52,headEm:0x0a5a8a,eye:0xfff27a,pupil:0xff2a00,mouth:0x6ad8ff,maneHue:.85,horn:0xffd27a},
  inferno:{hue0:.96,span:.1,emissive:0x7a1400,headHue:.0,headEm:0x8a1a00,eye:0x7affea,pupil:0x001a40,mouth:0xffa040,maneHue:.08,horn:0x2a2a30},
  jade:{hue0:.33,span:.2,emissive:0x0a4a20,headHue:.36,headEm:0x0a6a3a,eye:0xffffff,pupil:0x00a0ff,mouth:0x9affc0,maneHue:.15,horn:0xffe08a},
  void:{hue0:.72,span:.18,emissive:0x2a0a5a,headHue:.76,headEm:0x4a0a8a,eye:0xff3d6a,pupil:0x000000,mouth:0xd08aff,maneHue:.9,horn:0xd8d8ff}};
 const scalesTex=()=>tex.scales||(tex.scales=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,256,256);
  for(let y=0;y<9;y++)for(let x=0;x<9;x++){const cx=x*32+(y%2?16:0),cy=y*32;const gr=g.createRadialGradient(cx,cy-6,2,cx,cy,20);gr.addColorStop(0,'#ffffff');gr.addColorStop(.7,'#c8c8d8');gr.addColorStop(1,'#6a6a80');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,18,0,Math.PI);g.fill();g.strokeStyle='rgba(40,40,60,.55)';g.lineWidth=2;g.stroke()}
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,2);return t})());
 function buildDragon({N0=78,scale=1,skin='storm',start=V(),back=V(-1,.2,0)}={}){
  const sk=DRAGON_SKINS[skin]||DRAGON_SKINS.storm,N=Math.max(18,Math.round(N0*Math.max(.6,quality()))),SP=.36*scale,scaleT=scalesTex();
  const bodyM=new THREE.MeshStandardMaterial({map:scaleT,roughness:.35,metalness:.35,emissive:sk.emissive,emissiveIntensity:.55});
  const gM=new THREE.MeshBasicMaterial({transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
  const gold=new THREE.MeshStandardMaterial({color:sk.horn,metalness:.9,roughness:.2,emissive:new THREE.Color(sk.horn).multiplyScalar(.35),emissiveIntensity:.6});
  const belly=new THREE.MeshStandardMaterial({color:0xfff0c8,roughness:.5,emissive:0x3a2a10,emissiveIntensity:.3});
  const hue=i=>(sk.hue0+i/N*sk.span+1)%1;
  const segGeo=new THREE.SphereGeometry(1,20,14),body=new THREE.InstancedMesh(segGeo,bodyM,N),shell=new THREE.InstancedMesh(segGeo,gM,N);
  const spikeGeo=new THREE.ConeGeometry(.16,.7,6);spikeGeo.translate(0,.35,0);const spikes=new THREE.InstancedMesh(spikeGeo,new THREE.MeshStandardMaterial({roughness:.3,metalness:.3,emissive:0xffffff,emissiveIntensity:.35}),N);
  const plates=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),belly,N);
  const col=new THREE.Color();for(let i=0;i<N;i++){col.setHSL(hue(i),1,.55);body.setColorAt(i,col);shell.setColorAt(i,col.clone().offsetHSL(0,0,.1));spikes.setColorAt(i,col.clone().offsetHSL(.08,0,.15))}
  for(const m of [body,shell,spikes,plates]){m.frustumCulled=false;scene.add(m)}body.castShadow=true;
  const rad=i=>{const k=i/(N-1);return (k<.08?.55+k*4:1-k*.82)*.78*scale};
  const legAt=[Math.round(N*.12),Math.round(N*.18),Math.round(N*.46),Math.round(N*.52)],legs=legAt.map((s,j)=>{const g=new THREE.Group();const up=new THREE.Mesh(new THREE.CylinderGeometry(.13,.1,.8,8),bodyM);up.position.y=-.4;const lo=new THREE.Mesh(new THREE.CylinderGeometry(.09,.07,.7,8),bodyM);lo.position.set(.25,-.95,0);lo.rotation.z=.6;g.add(up,lo);
   for(let c=0;c<3;c++){const cl=new THREE.Mesh(new THREE.ConeGeometry(.05,.3,6),gold);cl.position.set(.5,-1.2,(c-1)*.1);cl.rotation.z=-1.9;g.add(cl)}scene.add(g);return {g,s,side:j%2?1:-1}});
  const fin=new THREE.Group();for(let i=0;i<5;i++){const h=hue(N-1);const m=new THREE.Mesh(new THREE.ConeGeometry(.14,1.4,4),new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL((h+i*.03)%1,1,.6),emissive:new THREE.Color().setHSL(h,1,.4),emissiveIntensity:.6,transparent:true,opacity:.9}));m.position.y=.6;const p=new THREE.Group();p.rotation.x=(i-2)*.35;p.add(m);fin.add(p)}scene.add(fin);
  const head=new THREE.Group();scene.add(head);const headM=new THREE.MeshStandardMaterial({map:scaleT,color:new THREE.Color().setHSL(sk.headHue,1,.6),roughness:.3,metalness:.35,emissive:sk.headEm,emissiveIntensity:.6});
  const skull=new THREE.Mesh(new THREE.SphereGeometry(.75,24,16),headM);skull.scale.set(1.25,.85,.95);
  const snout=new THREE.Mesh(new THREE.CylinderGeometry(.32,.55,1.3,16),headM);snout.rotation.z=-Math.PI/2;snout.position.set(1.05,-.05,0);
  const nose=new THREE.Mesh(new THREE.SphereGeometry(.34,16,12),headM);nose.position.set(1.7,-.02,0);nose.scale.set(1,.8,1.1);
  const jawPivot=new THREE.Group();jawPivot.position.set(.35,-.25,0);const jaw=new THREE.Mesh(new THREE.BoxGeometry(1.5,.18,.6),headM);jaw.position.set(.75,-.08,0);jawPivot.add(jaw);
  const toothM=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.2,emissive:0x444444});for(let i=0;i<6;i++){const tt=new THREE.Mesh(new THREE.ConeGeometry(.04,.16,5),toothM);tt.position.set(.4+i*.2,.06,(i%2?.2:-.2));jawPivot.add(tt);const tu=tt.clone();tu.rotation.z=Math.PI;tu.position.set(1.1+i*.12,-.28,(i%2?.22:-.22));head.add(tu)}
  const mouthGlow=new THREE.Mesh(new THREE.SphereGeometry(.28,12,10),new THREE.MeshBasicMaterial({color:sk.mouth,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));mouthGlow.position.set(1.15,-.3,0);
  const eyes=[-1,1].map(s=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.14,14,10),new THREE.MeshBasicMaterial({color:sk.eye}));e.position.set(.62,.28,s*.42);const pupil=new THREE.Mesh(new THREE.SphereGeometry(.06,10,8),new THREE.MeshBasicMaterial({color:sk.pupil}));pupil.position.set(.1,0,s*.04);e.add(pupil);
   const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:sk.eye,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));gl.scale.setScalar(.8);e.add(gl);return e});
  const horns=[-1,1].map(s=>{const h=new THREE.Mesh(new THREE.ConeGeometry(.13,1.5,10),gold);h.position.set(-.35,.75,s*.4);h.rotation.set(s*.35,0,.95);return h});
  const horns2=[-1,1].map(s=>{const h=new THREE.Mesh(new THREE.ConeGeometry(.08,.8,8),gold);h.position.set(.05,.6,s*.55);h.rotation.set(s*.7,0,.6);return h});
  const whiskers=[-1,1].map(s=>{const curve=new THREE.CatmullRomCurve3([V(1.6,-.05,s*.3),V(1.3,-.3,s*1.1),V(.6,-.6,s*1.7),V(-.4,-.4,s*2.1),V(-1.3,-.9,s*2.4)]);return new THREE.Mesh(new THREE.TubeGeometry(curve,24,.035,6),gold)});
  const mane=[];for(let i=0;i<14;i++){const a=i/14*Math.PI*2,h=(sk.maneHue+i*.04)%1,m=new THREE.Mesh(new THREE.ConeGeometry(.12,1.1,6),new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(h,1,.6),emissive:new THREE.Color().setHSL(h,1,.35),emissiveIntensity:.8}));m.position.set(-.7,Math.sin(a)*.55,Math.cos(a)*.55);m.rotation.x=-a;m.rotateZ(Math.PI/2+.5);mane.push(m)}
  head.add(skull,snout,nose,jawPivot,mouthGlow,...eyes,...horns,...horns2,...whiskers,...mane);head.traverse(o=>{if(o.isMesh)o.castShadow=true});head.scale.setScalar(1.25*scale);
   const trail=[];const tmp=V(),q=new THREE.Quaternion(),X=V(1,0,0),Mx=new THREE.Matrix4();let dir=V(1,0,0);
  const bk=back.clone().normalize();for(let i=0;i<N;i++)trail.push(start.clone().addScaledVector(bk,i*SP));
  const pointOnTrail=d=>{let acc=0;for(let i=1;i<trail.length;i++){const l=trail[i].distanceTo(trail[i-1]);if(l>0&&acc+l>=d){const k=(d-acc)/l;return [trail[i-1].clone().lerp(trail[i],k),trail[i-1].clone().sub(trail[i]).normalize()]}acc+=l}const last=trail[trail.length-1];return [last.clone(),dir.clone()]};
  const step=(t,hp,{roar=0,weave=.15,light=1}={})=>{trail.unshift(hp.clone());while(trail.length>N*3+40)trail.pop();
   const d=trail.length>2?hp.clone().sub(trail[2]):V();if(d.lengthSq()>1e-6)dir=d.normalize();
   head.position.copy(hp);q.setFromUnitVectors(X,dir);head.quaternion.copy(q);head.rotateX(Math.sin(t*6)*weave);
   jawPivot.rotation.z=-.15-roar*.85;mouthGlow.material.opacity=roar*.55;mouthGlow.scale.setScalar(.6+roar*.7);
   for(let i=0;i<N;i++){const [p,tg]=pointOnTrail((i+1)*SP*1.05);const wob=Math.sin(t*7-i*.45)*.25*scale;const side=V(-tg.z,0,tg.x);if(side.lengthSq()>1e-6)p.addScaledVector(side.normalize(),wob*(i/N));
    const R0=rad(i),hidden=p.y<-.2;q.setFromUnitVectors(X,tg);const sc=hidden?0:R0;
    Mx.compose(p,q,tmp.set(sc*1.7,sc,sc));body.setMatrixAt(i,Mx);Mx.compose(p,q,tmp.set(sc*2,sc*1.3,sc*1.3));shell.setMatrixAt(i,Mx);
    const bkv=V(0,1,0).applyQuaternion(q).multiplyScalar(R0*.85);Mx.compose(p.clone().add(bkv),q,tmp.set(i%3?0:sc*1.2,i%3?0:sc*1.5,i%3?0:sc*1.2));spikes.setMatrixAt(i,Mx);
    Mx.compose(p.clone().add(bkv.clone().multiplyScalar(-.55)),q,tmp.set(sc*1.1,sc*.45,sc*.8));plates.setMatrixAt(i,Mx);
    col.setHSL((hue(i)+t*.08*sk.span)%1,1,.55+.1*Math.sin(t*5-i*.3));body.setColorAt(i,col);shell.setColorAt(i,col);
    const li=legAt.indexOf(i);if(li>=0){const Lg=legs[li];Lg.g.position.copy(p).addScaledVector(V(0,0,1).applyQuaternion(q),Lg.side*R0*.9);Lg.g.quaternion.copy(q);Lg.g.rotateX(Lg.side*.5);Lg.g.rotateZ(Math.sin(t*6+li)*.5);Lg.g.scale.setScalar(hidden?0:1.2*scale)}
    if(i===N-1){fin.position.copy(p);fin.quaternion.copy(q);fin.rotateZ(Math.PI/2);fin.scale.setScalar(hidden?0:1.1*scale)}}
   for(const m of [body,shell,spikes,plates])m.instanceMatrix.needsUpdate=true;body.instanceColor.needsUpdate=shell.instanceColor.needsUpdate=true;
   gM.opacity=.18+.08*Math.sin(t*9)};
  const fade=f=>{bodyM.transparent=true;bodyM.opacity=f;gM.opacity*=f};
  // break apart into rising light, tinted down the body
  const shatter=(delay=.012)=>{for(let i=0;i<N;i+=2){const [p]=pointOnTrail((i+1)*SP*1.05);if(p.y<0)continue;const c=new THREE.Color().setHSL(hue(i),1,.65);particles({count:Math.max(6,Math.round(16*scale)),life:1.6,size:.4*Math.max(.5,scale),gravity:3,drag:.95,make:(j,pp,v,cc)=>{pp.copy(p);v.set(rand(-1.5,1.5),rand(1,4),rand(-1.5,1.5));cc.copy(c);return {delay:i*delay}}})}};
  const dispose=()=>remove(body,shell,spikes,plates,head,fin,...legs.map(l=>l.g));
  return {N,SP,sk,head,step,pointOnTrail,fade,shatter,dispose,hue,mouthAt:()=>head.localToWorld(V(1.6,-.3,0)),get dir(){return dir}}}

 // real flight when the engine can do it (players get thrown and land), otherwise the stumble animation
 const throwNear=(at,r,force=18)=>{for(const p of nearPlayers(at,r)){const d=p.pos.distanceTo(at);setTimeout(()=>{const f=force*(1-d/r*.5);if(!K.realKnock?.(p.group,at,f))body(p.group,d<r*.6?'launch':'fall',1.8,d<r*.6?f*.8:undefined)},d*30)}};

 // ---- Storm Dragon: two dragons (storm-rainbow and inferno-red) burst out of a storm from opposite sides,
 //      chase each other round the hoop in a double helix, roar lightning at each other, then dive
 //      together and collide on the court in one huge blast ----
 E('dragonstorm',(r,ctr,f,P)=>{
  const T_END=9,T_DIVE=5.8,T_HIT=6.5;
  skyT('#07021a',.88,T_END,{inT:.6,outT:1.5});S('rumble',2.8,.9);S('thunder');
  const at=f.clone();at.y=0;const hub=r.clone();
  const skins=['storm','inferno'],sides=[-1,1];
  const sky0=sides.map(s=>ctr.clone().add(V(38*s,40,24*s)));
  const D=skins.map((sk,j)=>buildDragon({N0:70,skin:sk,start:sky0[j],back:V(sides[j],.25,.3*sides[j])}));
  const entry=sides.map(s=>hub.clone().add(V(7*s,5,0)));
  const circ=(j,t)=>{const s=t-1.3,a=s*2.5+(j?Math.PI:0),R0=7-Math.sin(s*1.4)*1.2;return V(hub.x+Math.cos(a)*R0,4+s*2.1+Math.sin(a*1.5+(j?Math.PI:0))*1.8,hub.z+Math.sin(a)*R0)};
  const top=at.clone().add(V(0,22,0));
  const headPath=(j,t)=>{if(t<1.3){const k=ease(t/1.3);const p=sky0[j].clone().lerp(entry[j],k);p.y+=Math.sin(k*Math.PI)*8;p.x+=Math.sin(t*5+j)*1.5;return p}
   if(t<T_DIVE-.6)return circ(j,t);
   if(t<T_DIVE){const k=ease((t-(T_DIVE-.6))/.6);return circ(j,t).lerp(top.clone().add(V(sides[j]*5,0,0)),k)}
   // the dive: both spiral down round each other and meet at the same spot
   const k=Math.min(1.2,(t-T_DIVE)/(T_HIT-T_DIVE)),a=(j?Math.PI:0)+k*Math.PI*1.6,rr=5*Math.max(0,1-k);return at.clone().add(V(Math.cos(a)*rr,22-28*k*k,Math.sin(a)*rr))};
  // storm particles swirling around the coils
  particles({count:600,life:2.2,size:.32,gravity:0,drag:.97,make:(i,p,v,c)=>{p.copy(hub).add(V(rand(-10,10),rand(2,15),rand(-10,10)));v.set(rand(-1,1),rand(-.5,1),rand(-1,1));c.setHSL(i%2?rand(.5,.95):rand(.98,1.1)%1,1,.62);return {delay:1+Math.random()*4.4}}});
  S('whoosh',1.2);setTimeout(()=>S('whoosh',1.1),250);
  let hit=false,roared=false,lastBolt=0,clash=null;
  add(T_END,(k,t)=>{
   const roar=t>3.1&&t<4.4?Math.sin((t-3.1)/1.3*Math.PI):0,dive=t>T_DIVE?1:0;
   D.forEach((d,j)=>{const hp=headPath(j,t);d.step(t,hp,{roar,light:1+dive});d.head.visible=t<T_HIT});
   // roar: each dragon breathes at the other; the two breaths clash in the middle
   if(roar>.3&&!roared){roared=true;S('rumble',1.6,1);S('thunder');flash('#e8d8ff',.4,.35);shake(1);
    const m0=D[0].mouthAt(),m1=D[1].mouthAt();clash=m0.clone().lerp(m1,.5);
    D.forEach((d,j)=>{const from=j?m1:m0,to=clash.clone().sub(from),len=to.length();to.normalize();const sk=d.sk;
     particles({count:380,life:.9,size:.38,gravity:0,drag:.99,make:(i,p,v,c)=>{p.copy(from);v.copy(to).multiplyScalar(len/.6*rand(.8,1.1)).add(V(rand(-1.5,1.5),rand(-1.5,1.5),rand(-1.5,1.5)));c.setHSL(j?rand(.0,.1):rand(.5,.62),1,rand(.6,.85));return {delay:Math.random()*.8,life:.62}}});
     setTimeout(()=>bolt(clash.clone(),{color:j?0xffa040:0x9fe0ff,height:3,quiet:true}),200+j*150)});
    setTimeout(()=>{burst(clash,['#ffffff','#9fe0ff','#ffa040','#ff3dd6'],{n:500,sp:[4,14],size:.32,g:-2,life:1.4});dome(clash,'#ffffff',{max:3.5,dur:.6,o:.9});ring(clash,'#ffd8a0',{max:9,dur:.8,flat:false,w:.08});L(clash,'#ffffff',160,40,.9);S('boom',1.2);shake(1.2)},560);
    setTimeout(()=>{burst(clash,['#9fe0ff','#ffa040'],{n:300,sp:[3,10],size:.26,g:-3,life:1.2,delay:.6})},900)}
   // lightning keeps striking the coils of both dragons
   if(t>1.4&&t<T_DIVE&&t-lastBolt>.45){lastBolt=t;const d=D[(Math.random()*2)|0];const [p]=d.pointOnTrail(rand(2,d.N*d.SP*.8));bolt(p.clone(),{color:new THREE.Color().setHSL(d.hue((Math.random()*d.N)|0),1,.75).getHex(),height:30,quiet:true})}
   // dive trails: sparks pour off both heads as they spiral down
   if(dive&&t<T_HIT&&Math.random()<.9)D.forEach((d,j)=>particles({count:10,life:.6,size:.5,gravity:-1,make:(i,p,v,c)=>{p.copy(d.head.position);v.set(rand(-2,2),rand(1,4),rand(-2,2));c.setHSL(j?rand(0,.1):rand(.5,.6),1,.65)}}));
   // the collision
   if(t>=T_HIT&&!hit){hit=true;flash('#ffffff',1,.9);shake(3.2);S('boom',2.6);S('thunder');setTimeout(()=>S('boom',2),140);setTimeout(()=>S('rumble',3,1),80);
    const cols=['#ff3d5a','#ffb020','#38ff7a','#3ce0ff','#a040ff','#ff3dd6'];
    cols.forEach((c,i)=>ring(at.clone().setY(.08+i*.02),c,{max:24+i*4,dur:1.6,w:.12,delay:i*.06,o:.9}));
    ['#ffffff','#9fe0ff','#ffa040'].forEach((c,i)=>ring(at.clone().setY(2+i),c,{max:16+i*5,dur:1.1,w:.06,delay:.05+i*.08,o:.8,flat:false}));
    // fireball: hot core inside a cooler shell, both swelling then fading
    dome(at.clone().setY(1),'#ffffff',{max:6,dur:.8,o:1});dome(at.clone().setY(1),'#ffa040',{max:11,dur:1.4,o:.75});dome(at.clone().setY(1),'#6ad8ff',{max:15,dur:1.8,o:.45});
    pillar(at,'#c9a6ff',{h:90,r:2.6,dur:2,from:'up'});pillar(at,'#ff8a3a',{h:70,r:1.4,dur:1.7,from:'up'});
    particles({count:1200,life:2.4,size:.44,gravity:-6,drag:.96,make:(i,p,v,c)=>{p.copy(at).setY(.6);const a=Math.random()*Math.PI*2,s=rand(6,28);v.set(Math.cos(a)*s,rand(4,20),Math.sin(a)*s);c.setHSL(i%2?rand(.5,.95):rand(.95,1.12)%1,1,.62)}});
    particles({count:360,life:3.2,size:1.1,gravity:1.5,drag:.97,additive:false,make:(i,p,v,c)=>{p.copy(at).add(V(rand(-2,2),rand(0,1),rand(-2,2)));const a=Math.random()*Math.PI*2;v.set(Math.cos(a)*rand(3,11),rand(1,5),Math.sin(a)*rand(3,11));c.setRGB(.3,.28,.36);return {delay:Math.random()*.3}}});
    // embers that drift down for a while after
    particles({count:300,life:3.5,size:.22,gravity:-1.2,drag:.99,make:(i,p,v,c)=>{p.copy(at).add(V(rand(-12,12),rand(8,18),rand(-12,12)));v.set(rand(-.6,.6),rand(-.5,.5),rand(-.6,.6));c.setHSL(rand(.02,.12),1,.6);return {delay:.4+Math.random()*1.5}}});
    // a second shockwave a beat later
    setTimeout(()=>{ring(at.clone().setY(.12),'#ffffff',{max:34,dur:1.2,w:.05,o:.9});shake(1.4);S('boom',1.4)},380);
    // glowing cracks that cool from white-hot to dark
    const cracks=new THREE.Group();cracks.position.copy(at).setY(.06);for(let i=0;i<22;i++){const len=rand(5,14),m=new THREE.Mesh(new THREE.PlaneGeometry(len,.18),new THREE.MeshBasicMaterial({color:new THREE.Color().setHSL(i%2?.55+i/60:.04+i/80,1,.6),transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));m.rotation.x=-Math.PI/2;const a=i/22*Math.PI*2+rand(-.12,.12);m.rotation.z=a;m.position.set(Math.cos(a)*len/2,0,-Math.sin(a)*len/2);cracks.add(m)}scene.add(cracks);
    add(4.5,(kk,tt)=>{for(const m of cracks.children)m.material.opacity=Math.max(0,1-tt/4)},()=>remove(cracks));
    floorGlow(at,'#ff8a3a',{r:10,dur:3.2,o:.7});
    L(at.clone().setY(3),'#ffffff',260,70,1.8);throwNear(at,16,22);
    D.forEach(d=>d.shatter());
    setTimeout(()=>word('STORM DRAGONS','#c9a6ff',ctr),350)}
   // after the hit the rest of the bodies keep pouring into the ground, then fade
   if(t>T_HIT){const fade=Math.max(0,1-(t-T_HIT)/1.3);D.forEach(d=>d.fade(fade))}
  },()=>D.forEach(d=>d.dispose()))});

 // ---- dragon gun (owner): a small dragon leaves the hand, snakes through the air to the target and explodes ----
 const SHOT_SKINS=['storm','inferno','jade','void'];
 function dragonShot(from,to,{skin}={}){
  from=V(from.x,from.y,from.z);to=V(to.x,Math.max(0,to.y||0),to.z);
  skin=SHOT_SKINS.includes(skin)?skin:SHOT_SKINS[(Math.random()*SHOT_SKINS.length)|0];
  const span=to.clone().sub(from),dist=Math.max(1,span.length()),flat=V(span.x,0,span.z),side=V(-flat.z,0,flat.x);if(side.lengthSq()<1e-6)side.set(1,0,0);side.normalize();
  const dur=Math.min(2,Math.max(.8,dist/20)),arc=Math.min(9,2+dist*.22),wig=Math.min(2.2,.6+dist*.05),T_END=dur+1.6;
  const back=span.clone().normalize().negate();
  const d=buildDragon({N0:40,scale:.45,skin,start:from,back});const sk=d.sk;
  const pathAt=k=>{const p=from.clone().lerp(to,k);p.y+=Math.sin(Math.min(1,k)*Math.PI)*arc;p.addScaledVector(side,Math.sin(k*Math.PI*3)*wig*(1-k));if(k>1)p.y=to.y-(k-1)*dur*14;return p};
  const tint=new THREE.Color().setHSL(sk.headHue,1,.6).getStyle(),tint2=new THREE.Color(sk.mouth).getStyle();
  // muzzle: a flash and a ring where it leaves the hand
  burst(from,[tint,tint2,'#ffffff'],{n:60,sp:[2,6],size:.18,life:.5,g:0});ring(from,tint,{max:1.8,dur:.35,flat:false,w:.15});S('whoosh',.9);S('zap',.5);
  let hit=false;
  add(T_END,(k,t)=>{const kk=t/dur;d.step(t,pathAt(kk),{roar:kk>.7&&kk<1?1:.4,weave:.25,light:1.2});d.head.visible=kk<1;
   if(!hit&&Math.random()<.8)particles({count:6,life:.5,size:.32,gravity:0,make:(i,p,v,c)=>{p.copy(d.head.position);v.set(rand(-1,1),rand(-1,1),rand(-1,1));c.setHSL((sk.hue0+Math.random()*sk.span)%1,1,.65)}});
   if(kk>=1&&!hit){hit=true;
    const g=to.clone().setY(Math.max(.1,to.y));flash(tint2,.45,.35);shake(1.3);S('boom',1.4);setTimeout(()=>S('rumble',1.2,.7),60);
    dome(g,'#ffffff',{max:2.2,dur:.45,o:1});dome(g,tint2,{max:4.5,dur:.9,o:.7});dome(g,tint,{max:6,dur:1.2,o:.35});
    [tint,tint2,'#ffffff'].forEach((c,i)=>ring(g.clone().setY(.1+i*.02),c,{max:7+i*2,dur:.9,w:.14,delay:i*.06}));ring(g,'#ffffff',{max:5,dur:.6,flat:false,w:.07});
    particles({count:420,life:1.4,size:.34,gravity:-7,drag:.96,make:(i,p,v,c)=>{p.copy(g);const a=Math.random()*Math.PI*2,s=rand(4,13);v.set(Math.cos(a)*s,rand(3,11),Math.sin(a)*s);c.setHSL((sk.hue0+Math.random()*sk.span)%1,1,rand(.55,.75))}});
    particles({count:90,life:2.2,size:.8,gravity:1.2,drag:.97,additive:false,make:(i,p,v,c)=>{p.copy(g).add(V(rand(-.8,.8),rand(0,.6),rand(-.8,.8)));const a=Math.random()*Math.PI*2;v.set(Math.cos(a)*rand(1,5),rand(1,3),Math.sin(a)*rand(1,5));c.setRGB(.28,.26,.32)}});
    floorGlow(g,tint2,{r:4,dur:1.6,o:.6});L(g.clone().setY(1.5),tint2,140,26,.9);throwNear(g,6.5,16);d.shatter(.006)}
   if(t>dur){d.fade(Math.max(0,1-(t-dur)/1))}
  },()=>d.dispose())}


 // ======================= creative pack 2 =======================
 const canvasTex=(key,w,h,draw)=>tex[key]||(tex[key]=(()=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})());
 const backOut=x=>{x=Math.min(1,Math.max(0,x));const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};
 // a flat ring whose texture runs from the inner edge (u=0) to the outer edge (u=1)
 const radialRing=(r0,r1,seg=96)=>{const g=new THREE.RingGeometry(r0,r1,seg,1),pos=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<pos.count;i++){uv.setXY(i,(Math.hypot(pos.getX(i),pos.getY(i))-r0)/(r1-r0),.5)}return g};

 // ---- Kraken: six huge tentacles burst out of the court, hook over the hoop, then whip down and splash ----
 E('kraken',(r,ctr,f,P)=>{
  const T=6.2,NT=6,NS=24,at=f.clone().setY(0),hub=r.clone();
  skyT('#021a2a',.65,T,{inT:.5,outT:1.2});S('rumble',2,.8);S('whoosh',1);
  floorGlow(at,'#0a6a8a',{r:9,dur:T,o:.55});ring(at.clone().setY(.08),'#3ce0ff',{max:10,dur:1.2,w:.1});
  const segs=new THREE.InstancedMesh(new THREE.SphereGeometry(1,14,10),new THREE.MeshStandardMaterial({roughness:.35,metalness:.15,emissive:0x1a0630,emissiveIntensity:.6}),NT*NS);
  const suck=new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6),new THREE.MeshStandardMaterial({color:0xffc8e8,roughness:.3,emissive:0x5a2040,emissiveIntensity:.5}),NT*NS);
  const col=new THREE.Color();for(let j=0;j<NT;j++)for(let i=0;i<NS;i++){const k=i/(NS-1);col.setHSL(.78-k*.28,.85,.28+k*.3);segs.setColorAt(j*NS+i,col)}
  for(const m of [segs,suck]){m.frustumCulled=false;scene.add(m)}segs.castShadow=true;
  const TT=[];for(let j=0;j<NT;j++){const a=j/NT*Math.PI*2+rand(-.2,.2),R0=rand(4.5,6.5);TT.push({base:V(at.x+Math.cos(a)*R0,0,at.z+Math.sin(a)*R0),u:V(Math.cos(a),0,Math.sin(a)),w:V(-Math.sin(a),0,Math.cos(a)),delay:j*.12,H:rand(9,11),ph:rand(0,6),hit:false})}
  TT.forEach(o=>setTimeout(()=>{fountain(o.base.clone().setY(.1),['#3ce0ff','#ffffff','#1a7cff'],{n:120,h:4,spread:1.2,size:.22,life:1.2,delay:.3});ring(o.base.clone().setY(.08),'#9fe8ff',{max:3,dur:.7});S('whoosh',.4)},(.3+o.delay)*1000));
  const M4=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=V(0,1,0),sc=V(),p=V(),d=V(),n=V();let inked=false;
  add(T,(k,t)=>{for(let j=0;j<NT;j++){const o=TT[j],lt=t-o.delay;
    const rise=ease(Math.min(1,Math.max(0,(lt-.3)/1)))*(lt>4.6?Math.max(0,1-(lt-4.6)/.9):1);
    // curl: sway, then hook over the hoop, then whip down and outward
    let th;if(lt<1.4)th=.3+Math.sin(lt*3+o.ph)*.2;else if(lt<3.3)th=.3+ease((lt-1.4)/1.2)*2+Math.sin(lt*4+o.ph)*.15;else if(lt<3.65)th=2.3-ease((lt-3.3)/.35)*3.9;else th=-1.6+Math.sin(lt*2)*.05;
    const seg=o.H/NS;p.copy(o.base);p.y=-o.H*(1-rise);
    for(let i=0;i<NS;i++){const s=i/(NS-1),a=th*Math.pow(s,1.4);
     d.copy(Y).multiplyScalar(Math.cos(a)).addScaledVector(o.u,-Math.sin(a)).addScaledVector(o.w,Math.sin(t*3+o.ph+i*.35)*.25*s).normalize();
     n.copy(o.u).multiplyScalar(-Math.cos(a)).addScaledVector(Y,-Math.sin(a));
     const rad=(1-s*.85)*.75,vis=p.y>-.3?1:0;q.setFromUnitVectors(Y,d);
     M4.compose(p,q,sc.set(rad*vis,seg*.75*vis,rad*vis));segs.setMatrixAt(j*NS+i,M4);
     M4.compose(p.clone().addScaledVector(n,rad*.85),q,sc.setScalar(i%2?0:rad*.32*vis));suck.setMatrixAt(j*NS+i,M4);
     p.addScaledVector(d,seg)}
    if(!o.hit&&lt>=3.62){o.hit=true;const tip=p.clone().setY(.1);ring(tip,'#3ce0ff',{max:6,dur:.8,w:.15});fountain(tip,['#3ce0ff','#ffffff'],{n:160,h:5,spread:2.2,size:.25,life:1.2,delay:.1});shake(.7);S('boom',.7)}}
   segs.instanceMatrix.needsUpdate=suck.instanceMatrix.needsUpdate=true;
   if(!inked&&t>3.75){inked=true;flash('#1a0630',.35,.3);shake(1.4);S('boom',1.4);S('rumble',1.5,.8);throwNear(at,10,15);
    particles({count:500,life:2.4,size:.9,gravity:-1,drag:.95,additive:false,make:(i,pp,v,c)=>{pp.copy(hub);sph(v,rand(3,10));c.setRGB(.12,.03,.2)}});
    burst(hub,['#3ce0ff','#a040ff','#ffffff'],{n:300,sp:[4,12],size:.25});setTimeout(()=>word('KRAKEN','#3ce0ff',ctr),200)}
  },()=>remove(segs,suck))});

 // ---- Time Stop: a giant clock opens in the sky, time freezes into hanging glass, then runs backwards and shatters ----
 const clockTex=()=>canvasTex('clock',512,512,(g)=>{const C0=256;const gr=g.createRadialGradient(C0,C0,40,C0,C0,250);gr.addColorStop(0,'rgba(20,40,90,.55)');gr.addColorStop(.85,'rgba(10,20,60,.35)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,512,512);
  g.strokeStyle='#9fe8ff';g.lineWidth=8;g.shadowColor='#3ce0ff';g.shadowBlur=24;g.beginPath();g.arc(C0,C0,228,0,Math.PI*2);g.stroke();g.lineWidth=3;g.beginPath();g.arc(C0,C0,200,0,Math.PI*2);g.stroke();
  g.strokeStyle='#ffe2a0';g.shadowColor='#ffb020';for(let i=0;i<60;i++){const a=i/60*Math.PI*2,big=i%5===0,r0=big?168:184;g.lineWidth=big?7:2;g.beginPath();g.moveTo(C0+Math.sin(a)*r0,C0-Math.cos(a)*r0);g.lineTo(C0+Math.sin(a)*196,C0-Math.cos(a)*196);g.stroke()}
  g.fillStyle='#ffe2a0';g.font='bold 38px Georgia,serif';g.textAlign='center';g.textBaseline='middle';['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'].forEach((s,i)=>{const a=i/12*Math.PI*2;g.fillText(s,C0+Math.sin(a)*135,C0-Math.cos(a)*135)});
  g.strokeStyle='rgba(159,232,255,.7)';g.shadowColor='#3ce0ff';g.lineWidth=3;g.beginPath();g.arc(C0,C0,70,0,Math.PI*2);g.stroke();for(let i=0;i<24;i++){const a=i/24*Math.PI*2;g.beginPath();g.moveTo(C0+Math.sin(a)*70,C0-Math.cos(a)*70);g.lineTo(C0+Math.sin(a)*84,C0-Math.cos(a)*84);g.stroke()}});
 E('timestop',(r,ctr,f,P)=>{
  const T=7,at=f.clone().setY(0),C=r.clone().add(V(0,6.8,0));
  skyT('#0a1430',.7,T,{inT:.3,outT:1.2});S('shimmer',1.2);S('whoosh',.8);
  const face=new THREE.Group();face.position.copy(C);scene.add(face);
  const disc=new THREE.Mesh(new THREE.PlaneGeometry(12,12),new THREE.MeshBasicMaterial({map:clockTex(),transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false}));face.add(disc);
  const handM=new THREE.MeshBasicMaterial({color:0xffe2a0,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,fog:false});handM.userData.shared=false;
  const mkHand=(len,w)=>{const g=new THREE.Group();const m=new THREE.Mesh(new THREE.PlaneGeometry(w,len),handM);m.position.y=len/2-.3;g.add(m);g.position.z=.03;face.add(g);return g};
  const hr=mkHand(3.2,.34),mn=mkHand(5,.2),sec=mkHand(5.6,.08);
  const NS=Math.round(220*Math.max(.5,quality())),sh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(.2,0),new THREE.MeshBasicMaterial({transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),NS);sh.frustumCulled=false;scene.add(sh);
  const sp=[],vel=[],cc=new THREE.Color();for(let i=0;i<NS;i++){const v=V();sph(v,rand(1.5,7.5));sp.push(r.clone().add(v).setY(Math.max(.4,r.y+v.y)));vel.push(v.clone().normalize().multiplyScalar(rand(8,20)));cc.setHSL(i%5?rand(.5,.58):.12,1,rand(.6,.9));sh.setColorAt(i,cc)}
  const M4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),one=V(),ang={h:0,m:0,s:0};let froze=false,broke=false;
  add(T,(k,t,dt)=>{const o=Math.min(ease(t/.5),ease((T-t)/.6));disc.material.opacity=o*.95;handM.opacity=o;if(camera)face.quaternion.copy(camera.quaternion);
   const spd=t<1.4?1+t*8:t<4.2?0:-(t-4.2)*14;ang.s+=spd*dt*2;ang.m+=spd*dt*.4;ang.h+=spd*dt*.06;sec.rotation.z=-ang.s;mn.rotation.z=-ang.m;hr.rotation.z=-ang.h;
   face.scale.setScalar(t<1.4?.6+ease(t/1.4)*.4:1);
   if(!froze&&t>=1.4){froze=true;flash('#cfe8ff',.55,.25);S('crack',1);S('chime',1);shake(.5);ring(C,'#9fe8ff',{max:12,dur:.8,flat:false,w:.05});ring(at.clone().setY(.08),'#9fe8ff',{max:22,dur:1.2,w:.04})}
   const so=froze?Math.min(1,(t-1.4)/.25):0;
   for(let i=0;i<NS;i++){const p=sp[i];if(broke){p.addScaledVector(vel[i],dt);vel[i].y-=9*dt}e.set(t*.5+i,i*1.3+(broke?t*6:0),0);q.setFromEuler(e);M4.compose(p,q,one.setScalar(froze?1:0));sh.setMatrixAt(i,M4)}
   sh.instanceMatrix.needsUpdate=true;sh.material.opacity=so*(broke?Math.max(0,1-(t-4.2)/1.6):.9);
   if(!broke&&t>=4.2){broke=true;flash('#ffffff',.6,.4);shake(1.5);S('boom',1.4);S('shimmer',1);dome(r,'#9fe8ff',{max:7,dur:1,o:.7});['#9fe8ff','#ffe2a0','#ffffff'].forEach((c,i)=>ring(at.clone().setY(.08+i*.02),c,{max:14+i*4,dur:1.2,delay:i*.08}));burst(r,['#9fe8ff','#ffe2a0','#ffffff'],{n:360,sp:[4,14],size:.24,t:tex.star,g:-3});throwNear(at,8,12);setTimeout(()=>word('TIME STOP','#ffe2a0',ctr),200)}
  },()=>remove(face,sh))});

 // ---- Planetfall: a ringed planet with moons sinks out of space over the court, charges up and bursts into a ring galaxy ----
 const planetTex=()=>canvasTex('planet',512,256,(g)=>{const cols=['#ffb070','#ff7a5a','#ffd9a8','#c86a9a','#ff9ad8','#ffb020','#a05aff','#ffd0b0'];let y=0;while(y<256){const h=rand(6,26);g.fillStyle=cols[(Math.random()*cols.length)|0];g.fillRect(0,y,512,h+1);y+=h}
  for(let i=0;i<50;i++){g.fillStyle='rgba(255,255,255,'+rand(.05,.2)+')';g.beginPath();g.ellipse(rand(0,512),rand(0,256),rand(10,60),rand(2,7),0,0,Math.PI*2);g.fill()}
  g.fillStyle='rgba(170,30,40,.75)';g.beginPath();g.ellipse(330,160,34,14,0,0,Math.PI*2);g.fill()});
 const pringTex=()=>canvasTex('pring',256,4,(g)=>{for(let x=0;x<256;x++){const a=(.35+.6*Math.abs(Math.sin(x*.21)*Math.sin(x*.047)))*(x<10||x>246?0:1);g.fillStyle='hsla('+(20+x*.35)+',85%,'+(68+Math.sin(x*.5)*10)+'%,'+a+')';g.fillRect(x,0,1,4)}});
 E('planetfall',(r,ctr,f,P)=>{
  const T=7.4,at=f.clone().setY(0),end=r.clone().add(V(0,7.5,0)),start=r.clone().add(V(-6,46,-18));
  skyT('#05020f',.85,T,{inT:.8,outT:1.4});S('rumble',3,.8);
  const g=new THREE.Group();scene.add(g);
  const planet=new THREE.Mesh(new THREE.SphereGeometry(4,48,32),new THREE.MeshStandardMaterial({map:planetTex(),roughness:.8,emissive:0xffffff,emissiveMap:planetTex(),emissiveIntensity:.35}));planet.rotation.z=.3;g.add(planet);
  const atmo=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:0xff9ad8,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));atmo.scale.setScalar(13);g.add(atmo);
  const ringM=new THREE.Mesh(radialRing(5.4,9.5),new THREE.MeshBasicMaterial({map:pringTex(),transparent:true,side:THREE.DoubleSide,depthWrite:false,fog:false}));ringM.rotation.set(-Math.PI/2+.45,.2,0);g.add(ringM);
  const moons=[0,1,2].map(i=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.5+i*.15,20,14),new THREE.MeshStandardMaterial({color:[0xcfd8ff,0xffd0a0,0x9affc0][i],emissive:[0x3a4a8a,0x6a3a10,0x0a5a3a][i],emissiveIntensity:.7}));g.add(m);return m});
  g.position.copy(start);let boom=false;
  add(T,(k,t)=>{g.position.copy(start).lerp(end,ease(Math.min(1,t/3.2)));planet.rotation.y+=.01;ringM.rotation.z+=.004;
   moons.forEach((m,i)=>{const a=t*(1.2+i*.4)+i*2.1,R=11+i*1.6;m.position.set(Math.cos(a)*R,Math.sin(a*.7)*1.5,Math.sin(a)*R)});
   const charge=t>3.4&&t<4.4?(t-3.4):0;planet.material.emissiveIntensity=.35+charge*2.5;atmo.material.opacity=Math.min(1,.7+charge*.3);
   g.scale.setScalar(boom?Math.max(0,1-(t-4.4)*5):charge?1-.12*charge+.04*Math.sin(t*40):1);
   if(charge&&Math.random()<.5){const C=g.position.clone();particles({count:20,life:.8,size:.3,gravity:0,make:(i,p,v,c)=>{const d=V();sph(d,rand(8,14));p.copy(C).add(d);v.copy(d).multiplyScalar(-1/.8);c.setHSL(rand(.9,1.1)%1,1,.7)}})}
   if(!boom&&t>=4.4){boom=true;const C=g.position.clone();flash('#ffd9f0',.9,.6);shake(2.2);S('boom',2.2);setTimeout(()=>S('rumble',2.5,1),100);
    dome(C,'#ffffff',{max:8,dur:.8,o:1});dome(C,'#ff9ad8',{max:14,dur:1.4,o:.6});
    const nrm=V(0,0,1).applyEuler(ringM.rotation),ax=Math.abs(nrm.y)>.9?V(1,0,0):V(0,1,0),u=ax.clone().cross(nrm).normalize(),w=nrm.clone().cross(u);
    particles({count:900,life:2.6,size:.35,gravity:0,drag:.985,make:(i,p,v,c)=>{const a=Math.random()*Math.PI*2,s=rand(8,22);p.copy(C);v.copy(u).multiplyScalar(Math.cos(a)*s).addScaledVector(w,Math.sin(a)*s);c.setHSL((.05+i/900*.9)%1,1,.65)}});
    burst(C,['#ffb070','#ff9ad8','#a05aff','#ffffff'],{n:500,sp:[5,16],size:.3,g:-4,life:2});
    comets(at,['#ffb070','#ff9ad8','#ffffff'],{n:8,spread:12,dur:1.4,trail:50});
    setTimeout(()=>{ring(at.clone().setY(.1),'#ff9ad8',{max:22,dur:1.4,w:.08});throwNear(at,12,14)},500);
    setTimeout(()=>word('PLANETFALL','#ff9ad8',ctr),300)}
  },()=>remove(g))});

 // ---- The Rift: the sky tears open, a giant eye looks around the park, locks on the hoop and fires a beam ----
 const riftTex=()=>canvasTex('rift',256,512,(g,W,H)=>{const pts=[];for(let i=0;i<=40;i++){const y=8+i/40*(H-16),w=100*Math.sin(Math.PI*i/40)+(i%2?rand(-9,0):rand(0,9))*(i>0&&i<40?1:0);pts.push([y,w])}
  const path=()=>{g.beginPath();g.moveTo(W/2,8);for(const [y,w] of pts)g.lineTo(W/2-w,y);for(let i=pts.length-1;i>=0;i--){const [y,w]=pts[i];g.lineTo(W/2+w*.92,y)}g.closePath()};
  g.shadowColor='#c040ff';g.shadowBlur=36;g.fillStyle='#05000a';path();g.fill();g.shadowBlur=18;g.strokeStyle='#ff6aff';g.lineWidth=5;path();g.stroke();g.shadowBlur=0;g.strokeStyle='rgba(255,220,255,.9)';g.lineWidth=1.5;path();g.stroke();
  const gr=g.createRadialGradient(W/2,H/2,10,W/2,H/2,110);gr.addColorStop(0,'rgba(120,0,160,.45)');gr.addColorStop(1,'rgba(0,0,0,0)');g.save();path();g.clip();g.fillStyle=gr;g.fillRect(0,0,W,H);
  for(let i=0;i<60;i++){g.fillStyle='rgba(255,'+((Math.random()*200)|0)+',255,'+rand(.3,.9)+')';g.fillRect(rand(30,W-30),rand(20,H-20),1.5,1.5)}g.restore()});
 const scleraTex=()=>canvasTex('sclera',256,256,(g)=>{const gr=g.createRadialGradient(128,128,20,128,128,128);gr.addColorStop(0,'#ffffff');gr.addColorStop(.75,'#ffe0e6');gr.addColorStop(1,'#d07090');g.fillStyle=gr;g.fillRect(0,0,256,256);
  g.strokeStyle='rgba(200,20,50,.55)';for(let i=0;i<18;i++){let a=Math.random()*Math.PI*2,x=128+Math.cos(a)*126,y=128+Math.sin(a)*126;g.lineWidth=rand(.6,2);g.beginPath();g.moveTo(x,y);for(let s=0;s<6;s++){a+=rand(-.5,.5);x-=Math.cos(a)*rand(6,12);y-=Math.sin(a)*rand(6,12);g.lineTo(x,y)}g.stroke()}});
 const irisTex=()=>canvasTex('iris',256,256,(g)=>{const gr=g.createRadialGradient(128,128,10,128,128,128);gr.addColorStop(0,'#200010');gr.addColorStop(.25,'#ff2a6a');gr.addColorStop(.6,'#ffb020');gr.addColorStop(.88,'#ff4a1a');gr.addColorStop(1,'#2a0008');g.fillStyle=gr;g.fillRect(0,0,256,256);
  g.strokeStyle='rgba(255,240,200,.35)';g.lineWidth=1.2;for(let i=0;i<70;i++){const a=i/70*Math.PI*2;g.beginPath();g.moveTo(128+Math.cos(a)*30,128+Math.sin(a)*30);g.lineTo(128+Math.cos(a+.08)*118,128+Math.sin(a+.08)*118);g.stroke()}
  g.fillStyle='#000';g.beginPath();g.ellipse(128,128,13,70,0,0,Math.PI*2);g.fill();g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(96,92,13,0,Math.PI*2);g.fill()});
 E('rifteye',(r,ctr,f,P)=>{
  const T=6.8,at=f.clone().setY(0),C=r.clone().add(V(0,6.2,0));
  skyT('#12001a',.8,T,{inT:.4,outT:1.3});S('rumble',2.2,.9);S('crack',1);
  const g=new THREE.Group();g.position.copy(C);g.scale.set(0,.3,1);scene.add(g);
  const rift=new THREE.Mesh(new THREE.PlaneGeometry(6.4,11.5),new THREE.MeshBasicMaterial({map:riftTex(),transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false}));g.add(rift);
  const eye=new THREE.Group();eye.position.z=.05;eye.scale.y=0;g.add(eye);
  const sclera=new THREE.Mesh(new THREE.CircleGeometry(2.4,48),new THREE.MeshBasicMaterial({map:scleraTex(),transparent:true,depthWrite:false,fog:false}));eye.add(sclera);
  const iris=new THREE.Mesh(new THREE.CircleGeometry(1.2,48),new THREE.MeshBasicMaterial({map:irisTex(),transparent:true,depthWrite:false,fog:false}));iris.position.z=.02;eye.add(iris);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:0xff2a6a,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));glow.position.z=.1;glow.scale.setScalar(5);eye.add(glow);
  particles({count:500,life:1.4,size:.3,gravity:0,drag:1,make:(i,p,v,c)=>{const d=V();sph(d,rand(8,14));p.copy(C).add(d);v.copy(d).multiplyScalar(-1/1.4);c.setHSL(rand(.75,.92),1,.65);return {delay:Math.random()*3}}});
  let fired=false;
  add(T,(k,t)=>{if(camera)g.quaternion.copy(camera.quaternion);
   const open=t<5.4?ease(Math.min(1,t/.9)):Math.max(0,1-ease((t-5.4)/.8));g.scale.set(open,.3+.7*open,1);
   let lid=ease(Math.min(1,Math.max(0,(t-1)/.35)));if(t>2.35&&t<2.6)lid=Math.abs(Math.cos((t-2.35)/.25*Math.PI));if(t>5.1)lid=Math.max(0,1-(t-5.1)/.3);eye.scale.y=lid;
   if(t<3)iris.position.set(Math.cos(t*1.7)*.85,Math.sin(t*2.3)*.55,.02);else iris.position.lerp(V(0,-.75,.02),.15);
   const charge=t>3&&t<3.6?(t-3)/.6:t>=3.6&&t<4.9?1:0;glow.material.opacity=charge*.9;glow.position.copy(iris.position).setZ(.1);iris.scale.setScalar(1+charge*.15*Math.sin(t*40));
   if(!fired&&t>=3.6){fired=true;flash('#ff2a6a',.5,.3);shake(1.8);S('boom',1.6);S('beam',1.4);
    pillar(at,'#ff2a6a',{h:C.y,r:1.3,dur:1.4,from:'up'});pillar(at,'#ffffff',{h:C.y,r:.45,dur:1.2,from:'up'});
    floorGlow(at,'#ff2a6a',{r:7,dur:2.4,o:.8});['#ff2a6a','#ffb020','#ff6aff'].forEach((c,i)=>ring(at.clone().setY(.08+i*.02),c,{max:12+i*4,dur:1.1,delay:i*.08}));
    fountain(at.clone().setY(.2),['#ff2a6a','#ffb020','#ffffff'],{n:400,h:6,spread:3,size:.28,life:1.4,delay:.6});throwNear(at,9,16);setTimeout(()=>word('THE RIFT','#ff6aff',ctr),250)}
  },()=>remove(g))});

 // ---- Thousand Cuts: slashes of light cut the air around the hoop one by one, a beat of silence, then it all splits ----
 E('thousandcuts',(r,ctr,f,P)=>{
  const T=4.6,at=f.clone().setY(0),NC=Math.round(30*Math.max(.6,quality()));
  skyT('#100008',.55,T,{inT:.15,outT:1});
  const cuts=[];for(let i=0;i<NC;i++){const len=rand(7,13),m=new THREE.Mesh(new THREE.PlaneGeometry(len,.09),glowMat('#ffffff',1));const c=r.clone().add(V(rand(-2.2,2.2),rand(-1.5,2.5),rand(-2.2,2.2)));m.position.copy(c);m.rotation.set(rand(0,Math.PI),rand(0,Math.PI),rand(0,Math.PI));m.scale.x=0;
   const col=['#ff2a3a','#9fe8ff','#ffffff'][i%3];m.material.color.set(col);m.userData={at:.1+i*(1.5/NC),len,c,col};scene.add(m);cuts.push(m)}
  let cut=false,silent=false;
  add(T,(k,t)=>{for(const m of cuts){const u=m.userData,a=t-u.at;if(a<0)continue;if(!u.seen){u.seen=true;S('whoosh',.25)}
    m.scale.x=Math.min(1,a/.07);m.scale.y=cut?1+(t-2.4)*6:1;m.material.opacity=cut?Math.max(0,1-(t-2.4)/.7):a<.1?1:.75+.25*Math.sin(t*20+u.len)}
   if(!silent&&t>=1.75){silent=true;flash('#000000',.45,.5)}
   if(!cut&&t>=2.4){cut=true;flash('#ffffff',.8,.35);shake(1.8);S('boom',1.6);S('crack',1.2);
    for(const m of cuts){const u=m.userData,dir=V(1,0,0).applyQuaternion(m.quaternion),nrm=V(0,1,0).applyQuaternion(m.quaternion);particles({count:30,life:1,size:.2,gravity:-4,drag:.95,make:(i,p,v,c)=>{p.copy(u.c).addScaledVector(dir,rand(-u.len/2,u.len/2));v.copy(nrm).multiplyScalar(rand(-8,8));c.set(u.col)}})}
    dome(r,'#ffffff',{max:4,dur:.5,o:.9});ring(r,'#ff2a3a',{max:10,dur:.7,flat:false,w:.06});ring(at.clone().setY(.08),'#ffffff',{max:14,dur:.9,w:.06});throwNear(at,7,13);setTimeout(()=>word('THOUSAND CUTS','#ff5a6a',ctr),150)}
  },()=>remove(...cuts))});

 // ---- Crystal Spire: rainbow crystals erupt in a ring, a floating gem shoots light through them, then they shatter ----
 E('crystalspire',(r,ctr,f,P)=>{
  const T=6,at=f.clone().setY(0),NSp=11;
  skyT('#0a0a24',.55,T,{inT:.4,outT:1.2});S('rumble',1.4,.6);
  const spires=[];for(let i=0;i<NSp;i++){const a=i/NSp*Math.PI*2,d=rand(4.5,6.5),h=rand(3.2,6.8),rad=rand(.4,.75),hue=i/NSp;
   const mat=new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(hue,.8,.72),emissive:new THREE.Color().setHSL(hue,1,.35),emissiveIntensity:.8,roughness:.05,metalness:.1,transparent:true,opacity:.84,flatShading:true});
   const g=new THREE.Group();g.position.set(at.x+Math.cos(a)*d,0,at.z+Math.sin(a)*d);g.rotation.set(Math.sin(a)*.28,rand(0,3),-Math.cos(a)*.28);
   const shaft=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad*1.1,h*.75,6),mat);shaft.position.y=h*.375;const tip=new THREE.Mesh(new THREE.ConeGeometry(rad,h*.25,6),mat);tip.position.y=h*.875;
   const core=new THREE.Mesh(new THREE.CylinderGeometry(rad*.35,rad*.35,h*.9,6),glowMat('#ffffff',.35));core.position.y=h*.45;
   const small=[0,1].map(s=>{const sm=new THREE.Mesh(new THREE.ConeGeometry(rad*.5,h*.45,6),mat);sm.position.set((s?1:-1)*rad*1.2,h*.2,0);sm.rotation.z=(s?-1:1)*.45;return sm});
   g.add(shaft,tip,core,...small);g.scale.y=0;g.userData={at:.2+i*.08,hue,mat,h,grown:false};scene.add(g);spires.push(g)}
  const gemM=new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:.6,roughness:.05,flatShading:true,transparent:true,opacity:.92});
  const gem=new THREE.Mesh(new THREE.OctahedronGeometry(1.1,0),gemM);gem.position.copy(r).add(V(0,3,0));gem.scale.setScalar(0);scene.add(gem);
  const beam=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,1,8,1,true),glowMat('#ffffff',0));scene.add(beam);
  const Y=V(0,1,0),tmp=V();let broke=false;
  add(T,(k,t)=>{for(const g of spires){const u=g.userData,a=t-u.at;if(broke)continue;if(a>0&&!u.grown){u.grown=true;burst(g.position.clone().setY(.2),['#8a7a6a','#ffffff'],{n:30,sp:[2,5],size:.18,life:.7,g:-12,up:3});ring(g.position.clone().setY(.07),'#bfe8ff',{max:2.4,dur:.5});S('crack',.4)}
    g.scale.y=a>0?backOut(a/.55):0;u.mat.color.setHSL((u.hue+t*.15)%1,.8,.72);u.mat.emissive.setHSL((u.hue+t*.15)%1,1,.35)}
   gem.scale.setScalar(broke?0:ease(Math.min(1,Math.max(0,(t-.8)/.6))));gem.rotation.y+=.04;gem.rotation.x=Math.sin(t)*.3;gemM.emissive.setHSL((t*.3)%1,1,.5);
   // a rainbow beam jumps from the gem to each crystal tip in turn
   if(t>1.8&&t<4.1&&!broke){const g=spires[Math.floor((t-1.8)/.14)%NSp];tmp.set(0,g.userData.h,0);g.localToWorld(tmp);const a=gem.position,len=a.distanceTo(tmp);beam.position.copy(a).lerp(tmp,.5);beam.quaternion.setFromUnitVectors(Y,tmp.clone().sub(a).normalize());beam.scale.set(1,len,1);beam.material.opacity=.8;beam.material.color.setHSL((t*1.3)%1,1,.65);
    if(Math.random()<.35)burst(tmp,[beam.material.color.getStyle(),'#ffffff'],{n:14,sp:[1,3],size:.18,life:.5,g:0})}else beam.material.opacity=0;
   if(!broke&&t>=4.2){broke=true;flash('#e8f4ff',.7,.4);shake(1.4);S('boom',1.2);S('shimmer',1.4);S('crack',1);
    for(const g of spires){const c=new THREE.Color().setHSL((g.userData.hue+t*.15)%1,1,.7),mid=g.position.clone().setY(g.userData.h*.5);particles({count:60,life:1.6,size:.3,gravity:-9,drag:.97,tex:tex.square,make:(i,p,v,cc)=>{p.copy(g.position).setY(rand(.2,g.userData.h));sph(v,rand(3,9));v.y+=3;cc.copy(c)}});g.visible=false}
    burst(gem.position,['#ffffff','#bfe8ff','#ff9ad8','#ffe08a'],{n:300,sp:[5,13],size:.3,t:tex.star,g:-3});dome(gem.position,'#ffffff',{max:5,dur:.7,o:.8});
    ['#ff3d5a','#ffb020','#38ff7a','#3ce0ff','#a040ff'].forEach((c,i)=>ring(at.clone().setY(.08+i*.02),c,{max:12+i*2.5,dur:1.1,delay:i*.05}));throwNear(at,9,13);setTimeout(()=>word('CRYSTAL SPIRE','#bfe8ff',ctr),200)}
  },()=>remove(gem,beam,...spires))});

 // ---- Spirit Koi: two glowing koi rise out of a rippling pool, chase each other in a yin-yang circle, then dive through the rim ----
 const yinTex=()=>canvasTex('yinyang',512,512,(g)=>{const C0=256,R=240;g.save();g.translate(C0,C0);
  const half=(col,rot)=>{g.save();g.rotate(rot);g.fillStyle=col;g.beginPath();g.arc(0,0,R,-Math.PI/2,Math.PI/2);g.arc(0,R/2,R/2,Math.PI/2,-Math.PI/2,true);g.arc(0,-R/2,R/2,Math.PI/2,-Math.PI/2);g.fill();g.restore()};
  half('rgba(255,90,70,.85)',0);half('rgba(255,200,80,.85)',Math.PI);g.fillStyle='rgba(255,240,220,.95)';g.beginPath();g.arc(0,-R/2,R/7,0,Math.PI*2);g.fill();g.beginPath();g.arc(0,R/2,R/7,0,Math.PI*2);g.fill();
  g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=8;g.beginPath();g.arc(0,0,R,0,Math.PI*2);g.stroke();g.restore()});
 function koi(pat){const N=16,geo=new THREE.SphereGeometry(1,14,10);
  const body=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({roughness:.3,metalness:.25,emissive:0xffffff,emissiveIntensity:.18}),N),shell=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({transparent:true,opacity:.28,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}),N);
  const c=new THREE.Color(),glowC=new THREE.Color(pat==='kohaku'?0xff6a5a:0xffc860);for(let i=0;i<N;i++){if(pat==='kohaku')c.set((i>2&&i<6)||(i>8&&i<11)?0xff3a2a:0xfff6f0);else c.set((i>1&&i<4)||(i>9&&i<12)?0x15151c:0xffc040);body.setColorAt(i,c);shell.setColorAt(i,glowC)}
  const finM=new THREE.MeshStandardMaterial({color:pat==='kohaku'?0xffe8e0:0xffd88a,emissive:glowC,emissiveIntensity:.5,transparent:true,opacity:.75,side:THREE.DoubleSide});
  const tail=new THREE.Group();[-1,1].forEach(s=>{const fm=new THREE.Mesh(new THREE.ConeGeometry(.5,1.6,10),finM);fm.scale.set(1,1,.12);fm.rotation.z=Math.PI/2+s*.5;fm.position.x=-.7;tail.add(fm)});
  const fins=[-1,1].map(s=>{const fm=new THREE.Mesh(new THREE.SphereGeometry(.45,10,8),finM);fm.scale.set(1,.08,.6);return {m:fm,s}});
  const head=new THREE.Group();[-1,1].forEach(s=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshBasicMaterial({color:0x111111}));e.position.set(.45,.12,s*.26);head.add(e)});
  const whisk=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.015,.01,.5,4),finM);m.rotation.z=Math.PI/2+.5;m.rotation.x=s*.6;m.position.set(.6,-.1,s*.12);return m});head.add(...whisk);
  for(const m of [body,shell]){m.frustumCulled=false;scene.add(m)}scene.add(tail,head,...fins.map(f=>f.m));
  const trail=[],q=new THREE.Quaternion(),X=V(1,0,0),M4=new THREE.Matrix4(),sc=V(),SP=.32;let dir=V(1,0,0);
  const at=d=>{let acc=0;for(let i=1;i<trail.length;i++){const l=trail[i].distanceTo(trail[i-1]);if(l>0&&acc+l>=d){const k=(d-acc)/l;return [trail[i-1].clone().lerp(trail[i],k),trail[i-1].clone().sub(trail[i]).normalize()]}acc+=l}const p=trail[trail.length-1]||V();return [p.clone(),dir.clone()]};
  const rad=i=>{const k=i/(N-1);return (.28+.5*Math.sin(Math.PI*Math.min(1,(k+.12)/1.05)))*(1-k*.55)};
  return {head,step(t,hp,vis=1){if(!trail.length)for(let i=0;i<N*3;i++)trail.push(hp.clone());trail.unshift(hp.clone());while(trail.length>N*4)trail.pop();const d=hp.clone().sub(trail[2]);if(d.lengthSq()>1e-6)dir=d.normalize();
    for(let i=0;i<N;i++){const [p,tg]=at(i*SP);const side=V(-tg.z,0,tg.x);if(side.lengthSq()>1e-6)p.addScaledVector(side.normalize(),Math.sin(t*9-i*.5)*.12*(i/N));q.setFromUnitVectors(X,tg);const R0=rad(i)*vis;
     M4.compose(p,q,sc.set(R0*1.5,R0,R0*.9));body.setMatrixAt(i,M4);M4.compose(p,q,sc.set(R0*1.8,R0*1.3,R0*1.2));shell.setMatrixAt(i,M4);
     if(i===0){head.position.copy(p);head.quaternion.copy(q);head.scale.setScalar(vis)}
     if(i===3)for(const fn of fins){fn.m.position.copy(p).addScaledVector(V(0,0,1).applyQuaternion(q),fn.s*R0*.95).addScaledVector(V(0,1,0).applyQuaternion(q),-R0*.3);fn.m.quaternion.copy(q);fn.m.rotateX(fn.s*(.5+Math.sin(t*8)*.35));fn.m.scale.set(vis,.08*vis,.6*vis)}
     if(i===N-1){tail.position.copy(p);tail.quaternion.copy(q);tail.rotateY(Math.sin(t*9)*.45);tail.scale.setScalar(vis)}}
    body.instanceMatrix.needsUpdate=shell.instanceMatrix.needsUpdate=true;shell.material.opacity=.22+.08*Math.sin(t*6)},
   pos:()=>head.position.clone(),dispose:()=>remove(body,shell,tail,head,...fins.map(f=>f.m))}}
 E('spiritkoi',(r,ctr,f,P)=>{
  const T=6.4,at=f.clone().setY(0),HIT=4.6;
  skyT('#04122a',.6,T,{inT:.5,outT:1.3});S('shimmer',1.4);S('chime',.8);
  const pool=new THREE.Mesh(new THREE.CircleGeometry(6.5,64),new THREE.MeshBasicMaterial({map:yinTex(),transparent:true,opacity:0,depthWrite:false,fog:false}));pool.rotation.x=-Math.PI/2;pool.position.copy(at).setY(.07);scene.add(pool);
  for(let i=0;i<4;i++)ring(at.clone().setY(.08),'#9fe8ff',{max:7+i*1.5,dur:1.4,w:.05,delay:i*.3,o:.7});
  const fish=[koi('kohaku'),koi('ogon')];const top=r.clone().add(V(0,6,0));
  const path=(j,t)=>{const ph=j*Math.PI;
   if(t<1){const k=ease(t);const a=t*1.8+ph,R=6;return V(at.x+Math.cos(a)*R,-1.5+k*(r.y+.5),at.z+Math.sin(a)*R)}
   if(t<3.3){const s=t,a=s*1.9+ph,R=6-ease((t-1)/2.3)*3.4;return V(at.x+Math.cos(a)*R,r.y+.5+Math.sin(a*2)*.6+(t-1)*.4,at.z+Math.sin(a)*R)}
   if(t<4.1){const k=ease((t-3.3)/.8),a=t*1.9+ph+k*3,R=2.6*(1-k)+.8;return V(r.x+Math.cos(a)*R,r.y+1.4+k*4.6,r.z+Math.sin(a)*R)}
   const k=Math.min(1.3,(t-4.1)/(HIT-4.1)),a=ph+k*2;return V(r.x+Math.cos(a)*.5*(1-k),top.y-(top.y-r.y+2)*k*k,r.z+Math.sin(a)*.5*(1-k))};
  let hit=false;
  add(T,(k,t)=>{pool.material.opacity=Math.min(ease(t/.8),ease((T-t)/1))*.8;pool.rotation.z=t*.6;
   fish.forEach((fs,j)=>{fs.step(t,path(j,t),t<HIT?1:Math.max(0,1-(t-HIT)*6))});
   if(t<HIT&&Math.random()<.6)fish.forEach((fs,j)=>particles({count:4,life:.9,size:.25,gravity:.5,make:(i,p,v,c)=>{p.copy(fs.pos());v.set(rand(-.4,.4),rand(0,.6),rand(-.4,.4));c.set(j?'#ffd070':'#ff8a7a')}}));
   if(!hit&&t>=HIT){hit=true;flash('#ffe8f0',.55,.4);shake(1);S('boom',1);S('chime',1.2);S('shimmer',1);
    particles({count:600,life:2.6,size:.42,gravity:-1.2,drag:.97,tex:tex.petal,make:(i,p,v,c)=>{p.copy(r);sph(v,rand(3,10));v.y+=3;c.set(['#ffb0d0','#ffffff','#ff7a9a','#ffe0a0'][i%4])}});
    for(let i=0;i<6;i++)ring(at.clone().setY(.09),i%2?'#ffd070':'#9fe8ff',{max:6+i*2.5,dur:1.6,w:.05,delay:i*.12});
    fountain(at.clone().setY(.1),['#9fe8ff','#ffffff'],{n:260,h:5,spread:1.5,size:.24,life:1.4,delay:.2});floorGlow(at,'#9fe8ff',{r:7,dur:2,o:.6});throwNear(at,6,9);setTimeout(()=>word('SPIRIT KOI','#ffb0d0',ctr),200)}
  },()=>{fish.forEach(fs=>fs.dispose());remove(pool)})});

 // ======================= owner gun effects at a spot =======================
 // meteor: a burning rock falls out of the sky onto the spot
 function meteorAt(to){to=V(to.x,0,to.z);const from=to.clone().add(V(rand(-14,14),46,rand(-14,14))),dur=1.15;
  const geo=new THREE.IcosahedronGeometry(1.3,1),pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const v=V(pos.getX(i),pos.getY(i),pos.getZ(i)),s=1+Math.sin(v.x*3.1+v.y*2.3)*.12+Math.cos(v.z*4.2)*.1;pos.setXYZ(i,v.x*s,v.y*s,v.z*s)}geo.computeVertexNormals();
  const rock=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x2a1a14,roughness:.9,emissive:0xff4a10,emissiveIntensity:.9,flatShading:true}));
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.soft,color:0xff7a2a,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));halo.scale.setScalar(6);rock.add(halo);rock.position.copy(from);scene.add(rock);
  for(let i=0;i<3;i++)ring(to.clone().setY(.08),'#ff3a1a',{max:4,dur:.4,w:.12,delay:i*.35,o:.8});floorGlow(to,'#ff4a1a',{r:3,dur:1.3,o:.5});S('whoosh',1.4);
  add(dur,k=>{rock.position.copy(from).lerp(to,k*k);rock.rotation.x+=.2;rock.rotation.y+=.13;const p=rock.position.clone();
   particles({count:12,life:.6,size:.7,gravity:0,make:(i,pp,v,c)=>{pp.copy(p).add(V(rand(-.6,.6),rand(-.6,.6),rand(-.6,.6)));v.set(rand(-1,1),rand(1,3),rand(-1,1));c.setHSL(rand(.02,.12),1,rand(.5,.7))}});
   particles({count:4,life:1.2,size:1,gravity:1,additive:false,make:(i,pp,v,c)=>{pp.copy(p);v.set(rand(-.5,.5),rand(.5,1.5),rand(-.5,.5));c.setRGB(.22,.2,.22)}})},
   ()=>{remove(rock);flash('#ff9a4a',.5,.4);shake(1.8);S('boom',1.8);S('rumble',1.4,.8);
    dome(to.clone().setY(.5),'#ffffff',{max:2.5,dur:.4,o:1});dome(to.clone().setY(.5),'#ff7a2a',{max:5.5,dur:1,o:.7});['#ff3a1a','#ffb020','#ffffff'].forEach((c,i)=>ring(to.clone().setY(.08+i*.02),c,{max:8+i*2,dur:.9,w:.14,delay:i*.06}));
    fountain(to.clone().setY(.2),['#ff4a1a','#ffb020','#ffe08a'],{n:300,h:6,spread:3.5,size:.3,life:1.5,delay:.15});
    particles({count:80,life:1.6,size:.5,gravity:-14,drag:.98,additive:false,make:(i,p,v,c)=>{p.copy(to).setY(.4);sph(v,rand(4,10));v.y=Math.abs(v.y)+4;c.setRGB(.2,.15,.13)}});
    particles({count:120,life:2.6,size:1.2,gravity:1.2,drag:.97,additive:false,make:(i,p,v,c)=>{p.copy(to).add(V(rand(-1,1),rand(0,1),rand(-1,1)));const a=Math.random()*Math.PI*2;v.set(Math.cos(a)*rand(1,5),rand(1,3),Math.sin(a)*rand(1,5));c.setRGB(.25,.22,.24)}});
    floorGlow(to,'#ff4a1a',{r:4,dur:3,o:.75});L(to.clone().setY(2),'#ff7a2a',160,30,1);throwNear(to,8,20)})}
 // black hole: a singularity opens, drags players in, then collapses and blows them away
 const diskTex=()=>canvasTex('bhdisk',256,4,(g)=>{const gr=g.createLinearGradient(0,0,256,0);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.15,'rgba(255,220,150,1)');gr.addColorStop(.45,'rgba(255,110,40,.85)');gr.addColorStop(.75,'rgba(160,40,255,.5)');gr.addColorStop(1,'rgba(60,0,120,0)');g.fillStyle=gr;g.fillRect(0,0,256,4)});
 function blackHoleAt(spot){const base=V(spot.x,0,spot.z),C=base.clone().setY(2.8),T=3.6;
  const g=new THREE.Group();g.position.copy(C);g.scale.setScalar(0);scene.add(g);
  const core=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.MeshBasicMaterial({color:0x000000}));g.add(core);
  const disk=new THREE.Mesh(radialRing(1.25,4.2),new THREE.MeshBasicMaterial({map:diskTex(),transparent:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));disk.rotation.x=-Math.PI/2+.35;g.add(disk);
  const halo=new THREE.Mesh(radialRing(1,1.6),new THREE.MeshBasicMaterial({map:diskTex(),transparent:true,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,fog:false}));g.add(halo);
  skyT('#08001a',.45,T+1,{inT:.3,outT:.8});S('rumble',2.2,.9);S('charge',1);
  vortex(C,['#a040ff','#ff7a2a','#ffffff'],{n:500,r:10,life:1.6,size:.24,pull:true});setTimeout(()=>vortex(C,['#a040ff','#3ce0ff','#ffffff'],{n:500,r:10,life:1.6,size:.24,pull:true}),1400);
  // the pull: knocking from a point behind each player sends them toward the hole
  const pull=f=>{for(const p of nearPlayers(base,13)){const d=p.pos.clone().sub(base).setY(0);if(d.length()<1.2)continue;const from=p.pos.clone().add(d);if(!K.realKnock?.(p.group,from,f))body(p.group,'stumble',1)}};
  setTimeout(()=>pull(8),400);setTimeout(()=>pull(9),1500);
  let blown=false;
  add(T+.1,(k,t)=>{const grow=t<.5?ease(t/.5):t<T-.45?1+.05*Math.sin(t*14):Math.max(0,1-(t-(T-.45))/.4);g.scale.setScalar(grow*1.3);disk.rotation.z+=.09;if(camera)halo.quaternion.copy(camera.quaternion);
   if(!blown&&t>=T){blown=true;flash('#d8b0ff',.7,.45);shake(2);S('boom',2);S('crack',1);
    dome(C,'#ffffff',{max:3,dur:.4,o:1});dome(C,'#a040ff',{max:8,dur:1.1,o:.6});ring(C,'#ffffff',{max:10,dur:.7,flat:false,w:.05});['#a040ff','#ff7a2a','#3ce0ff'].forEach((c,i)=>ring(base.clone().setY(.08+i*.02),c,{max:12+i*3,dur:1,w:.1,delay:i*.07}));
    burst(C,['#a040ff','#ff7a2a','#ffffff','#3ce0ff'],{n:500,sp:[6,16],size:.3,g:-2,life:1.6});L(C,'#a040ff',180,30,1);throwNear(base,10,22)}
  },()=>remove(g))}

 // ======================= dunk effects =======================
 E('dunk_neon',(r,ctr,f,P)=>{flash('#ff3dd6',.25,.2);shake(.7);for(let i=0;i<4;i++)ring(r,P[i%2],{max:5+i,dur:.8,delay:i*.08,w:.15});burst(r,P,{n:200,sp:[5,10],size:.15});S('boom',.7);S('zap',.6)});
 E('dunk_hammer',(r,ctr,f,P)=>{bolts(f,P[0],{n:3,gap:.12,r:1.2,height:30});ring(f,P[1],{max:9,dur:.9,w:.2});knock(f,5,'fall',1.8);shake(1.2)});
 E('dunk_lava',(r,ctr,f,P)=>{flash('#ff7a2a',.3,.3);fountain(f,P,{n:500,h:7,spread:2,size:.35,g:-9,life:1.6,delay:.4});floorGlow(f,P[0],{r:4,dur:2.6,o:.7});shake(.9);S('boom',1);S('rumble',1.4,.6)});
 E('dunk_rainbow',(r,ctr,f,P)=>{const cols=['#ff3d5a','#ffb020','#38ff7a','#3ce0ff','#3c9dff','#a040ff'];cols.forEach((c,i)=>ring(f,c,{max:8+i,dur:1,w:.1,delay:i*.05}));burst(r,cols,{n:400,sp:[4,11],size:.22,g:-6,t:tex.square});shake(.8);S('boom',.8);S('cheer',1)});
 E('dunk_pixel',(r,ctr,f,P)=>{flash('#38ff7a',.2,.1);fountain(r,P,{n:400,h:6,spread:3,size:.45,t:tex.square,g:-10});setTimeout(()=>flash('#ff3dd6',.2,.1),150);shake(.7);S('zap',1)});
 E('dunk_gravity',(r,ctr,f,P)=>{orbit(f.clone().setY(1.5),P,{n:200,r:4,life:2.6,size:.25,fling:false,h:1.5});dome(f,P[0],{max:6,dur:2,o:.3});for(const p of nearPlayers(f,8))body(p.group,'launch',2.4,3.5);S('whoosh',1);S('shimmer',1)});
 E('dunk_void',(r,ctr,f,P)=>{skyT('#0a0218',.6,2.6);const m=new THREE.Mesh(new THREE.SphereGeometry(1,32,16),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.9,depthWrite:false}));m.position.copy(r);scene.add(m);add(1.4,(k,t)=>{m.scale.setScalar(.2+Math.sin(k*Math.PI)*3)},()=>{remove(m);burst(r,P,{n:400,sp:[6,14],g:0,drag:.95});ring(f,P[0],{max:10,dur:.9});flash('#a040ff',.4,.3);knock(f,7,'fall',2);shake(1.2);S('boom',1.2)});vortex(r,P,{n:300,r:5,life:1.3});S('rumble',1.3,.6)});
 E('dunk_phoenix',(r,ctr,f,P)=>{flash('#ffb070',.35,.3);shake(.8);S('whoosh',1);S('boom',.8);const q=new THREE.Vector3();if(camera)camera.getWorldDirection(q);const side=V(-q.z,0,q.x).normalize();
  particles({count:900,life:1.6,size:.4,gravity:2,drag:.95,make:(i,p,v,c)=>{const s=i%2?1:-1,k=Math.random();p.copy(r).addScaledVector(side,s*k*6).add(V(0,Math.sin(k*Math.PI)*2.2-k*.8,0));v.set(rand(-.4,.4),rand(.5,2),rand(-.4,.4));pick(c,P);return {delay:k*.35}}});L(r,P[0],100,24,1.4)});
 E('dunk_star',(r,ctr,f,P)=>{flash('#ffffff',.6,.5);skyT('#020414',.7,3);dome(r,P[0],{max:5,dur:1,o:.9});burst(r,P,{n:500,sp:[6,16],t:tex.star,size:.35,g:-2});fireworks(ctr,P,{n:4,gap:.25});shake(1);S('boom',1.2)});
 E('dunk_titan',(r,ctr,f,P)=>{skyT('#1a0c00',.6,4);shake(2.2);flash('#fff3dc',.7,.6);pillar(f,P[1],{h:80,r:2.5,dur:2});dome(f,P[0],{max:9,dur:1.3,o:.8});for(let i=0;i<3;i++)ring(f,P[i],{max:16+i*4,dur:1.4,w:.25,delay:i*.15});spikes(f,'#6b5a45',{n:16,rmin:2,rmax:6,hmin:1.5,hmax:3.2,dur:3});knock(f,12,'launch',1.6);L(f.clone().setY(3),P[0],160,40,1.6);S('boom',2);S('rumble',2.5,1)});

 // auras: shown in the shop preview at the court for a few seconds
 for(const [id] of AURAS)M[id]=court=>{const o=new THREE.Group();o.position.copy(court.group.localToWorld(V(RIM_X-6,0,0)));scene.add(o);auras.hold(o,id,5);add(5,()=>{},()=>scene.remove(o))};
 // court-like stand-in for effects that call the engine's own effects at a spot
 function court0(ctr){return {group:{localToWorld:v=>v.add(ctr).sub(V(RIM_X-6,0,0)),getWorldQuaternion:q=>q.identity(),getWorldPosition:v=>v.copy(ctr),rotation:{y:0},userData:{}},hoop:{},floor:null}}

 // ======================= auras =======================
 const auras=createAuras(K);
 return {makers:M,auras,dragonShot,meteorAt,blackHoleAt,
  // building pieces, shared with effect pack 2
  H:{burst,fountain,helix,vortex,ring,dome,pillar,orbit,rain,fireworks,comets,bolts,spikes,floorGlow,rays,word,skyT,knock,L,throwNear,glowMat,canvasTex,backOut,radialRing,buildDragon,S,C}}}

// one particle cloud per player, kept in the world so it trails behind a moving player
function createAuras(K){const {THREE,V,rand,scene,quality,tex}=K;const live=new Map();const DEF=Object.fromEntries(AURAS.map(a=>[a[0],a]));const wp=new THREE.Vector3();
 function build(id){let [,,,,,style,cols]=DEF[id];if(id==='aura_xmas')style='xmas';/* Christmas Glow: a spiral string of twinkling bulbs + snow */const N=Math.round((style==='god'?150:style==='smoke'?70:style==='rise'||style==='rainbow'?130:95)*Math.max(.4,quality()));const pos=new Float32Array(N*3),col=new Float32Array(N*3),base=new Float32Array(N*3),vel=new Float32Array(N*3),age=new Float32Array(N),life=new Float32Array(N),ang=new Float32Array(N);
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));
  const t=style==='hearts'?tex.heart:style==='petals'?tex.petal:(style==='orbit'||style==='god')?tex.star:tex.soft,smoke=style==='smoke';
  const mat=new THREE.PointsMaterial({size:smoke?.55:style==='xmas'?.24:style==='orbit'?.16:style==='hearts'||style==='petals'?.22:style==='rise'||style==='rainbow'?.3:.2,map:t,vertexColors:true,transparent:true,depthWrite:false,blending:smoke?THREE.NormalBlending:THREE.AdditiveBlending,opacity:smoke?.55:1});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;scene.add(pts);const C=cols.map(c=>new THREE.Color(c));
  for(let i=0;i<N;i++){age[i]=-Math.random()*1.4;life[i]=1;ang[i]=Math.random()*Math.PI*2}
  const extra=[];let ring=null,halo=null;
  if(['orbit','god','halo','spark','rainbow','xmas'].includes(style)||id==='aura_diamond'||id==='aura_demon'){ring=new THREE.Mesh(new THREE.RingGeometry(.55,.75,48),new THREE.MeshBasicMaterial({color:C[0],map:tex.soft,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;scene.add(ring);extra.push(ring)}
  if(style==='halo'||style==='god'){halo=new THREE.Mesh(new THREE.TorusGeometry(.2,.025,8,32),new THREE.MeshBasicMaterial({color:style==='god'?0xffd9a8:C[0],transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));halo.rotation.x=Math.PI/2;scene.add(halo);extra.push(halo)}
  return {id,style,N,pos,col,base,vel,age,life,ang,geo,pts,C,ring,halo,extra,t:0,arc:0}}
 function spawn(s,i,x,z){const j=i*3,c=s.C[(Math.random()*s.C.length)|0],st=s.style;s.age[i]=0;
  if(st==='rainbow'){c.setHSL((s.t*.25+Math.random()*.15)%1,1,.6)}
  s.base[j]=c.r;s.base[j+1]=c.g;s.base[j+2]=c.b;const a=Math.random()*Math.PI*2,rr=st==='rise'||st==='rainbow'?rand(.15,.45):st==='smoke'?rand(.1,.4):rand(.3,.6);
  s.pos[j]=x+Math.cos(a)*rr;s.pos[j+1]=st==='hearts'||st==='petals'?rand(.4,1.8):rand(0,st==='smoke'?.6:1.2);s.pos[j+2]=z+Math.sin(a)*rr;
  if(st==='rise'||st==='rainbow'){s.vel[j]=rand(-.15,.15);s.vel[j+1]=rand(.7,1.5);s.vel[j+2]=rand(-.15,.15);s.life[i]=rand(.45,.85)}
  else if(st==='smoke'){s.vel[j]=rand(-.2,.2);s.vel[j+1]=rand(.5,1.2);s.vel[j+2]=rand(-.2,.2);s.life[i]=rand(.9,1.6)}
  else if(st==='spark'){s.vel[j]=rand(-1.5,1.5);s.vel[j+1]=rand(-1,2);s.vel[j+2]=rand(-1.5,1.5);s.pos[j+1]=rand(.2,1.9);s.life[i]=rand(.12,.3)}
  else if(st==='hearts'||st==='petals'){s.vel[j]=rand(-.2,.2);s.vel[j+1]=st==='hearts'?rand(.4,.9):rand(-.3,.1);s.vel[j+2]=rand(-.2,.2);s.life[i]=rand(1.2,2)}
  else{s.ang[i]=a;s.vel[j]=s.vel[j+2]=0;s.vel[j+1]=st==='halo'?rand(1.95,2.3):rand(.2,1.8);s.life[i]=rand(1,2)}}  // orbit / halo / god: height in vel y
 function step(s,g,dt){s.t+=dt;g.getWorldPosition(wp);const x=wp.x,z=wp.z,y0=wp.y,vis=visible(g);s.pts.visible=vis;for(const e of s.extra)e.visible=vis;if(!vis)return;
  const st=s.style;
  for(let i=0;i<s.N;i++){const j=i*3;s.age[i]+=dt;if(s.age[i]<0){s.col[j]=s.col[j+1]=s.col[j+2]=0;continue}if(s.age[i]>s.life[i])spawn(s,i,x,z);const k=s.age[i]/s.life[i];
   if(st==='xmas'){const u=i/s.N;if(i%5===0){const h=2.4-((u*7.3+s.t*.35)%1)*2.4,a=s.ang[i],r=.3+u*.5;s.pos[j]=x+Math.cos(a)*r;s.pos[j+1]=y0+h;s.pos[j+2]=z+Math.sin(a)*r;s.col[j]=s.col[j+1]=s.col[j+2]=.75;continue}
    const h=(u+s.t*.08)%1,an=u*Math.PI*10+s.t*.9,r=.7-h*.34;s.pos[j]=x+Math.cos(an)*r;s.pos[j+1]=y0+.1+h*2.05;s.pos[j+2]=z+Math.sin(an)*r;const f=Math.sin(s.t*5+i*2.3)>.2?1.3:.35;s.col[j]=s.base[j]*f;s.col[j+1]=s.base[j+1]*f;s.col[j+2]=s.base[j+2]*f;continue}
   if(st==='orbit'||st==='halo'||st==='god'&&i%2){const a=s.ang[i]+s.t*(st==='halo'?1:2.2)*(i%3?1:-1),rr=st==='halo'?.5:.75+.1*Math.sin(s.t*2+i);s.pos[j]=x+Math.cos(a)*rr;s.pos[j+1]=y0+s.vel[j+1]+Math.sin(s.t*1.5+i)*.08;s.pos[j+2]=z+Math.sin(a)*rr}
   else{s.pos[j]+=s.vel[j]*dt;s.pos[j+1]+=s.vel[j+1]*dt;s.pos[j+2]+=s.vel[j+2]*dt;if(st==='rise'||st==='rainbow'){s.pos[j]+=(x-s.pos[j])*dt*1.5;s.pos[j+2]+=(z-s.pos[j+2])*dt*1.5}if(st==='petals'){s.pos[j]+=Math.sin(s.t*2+i)*dt*.5}}
   const f=st==='smoke'?1:Math.sin(Math.PI*Math.min(1,k))*(st==='spark'?(Math.random()<.5?1.4:.3):1.1);s.col[j]=s.base[j]*f;s.col[j+1]=s.base[j+1]*f;s.col[j+2]=s.base[j+2]*f}
  s.geo.attributes.position.needsUpdate=s.geo.attributes.color.needsUpdate=true;
  if(s.ring){s.ring.position.set(x,y0+.04,z);s.ring.material.opacity=.35+.2*Math.sin(s.t*4);s.ring.scale.setScalar(1+.08*Math.sin(s.t*3));if(st==='rainbow')s.ring.material.color.setHSL(s.t*.25%1,1,.6);if(st==='xmas')s.ring.material.color.copy(s.C[Math.floor(s.t*1.5)%2])}
  if(s.halo){s.halo.position.set(x,y0+2.15,z);s.halo.scale.setScalar(1+.05*Math.sin(s.t*3))}
  // lightning auras: now and then a crackle of sparks bursts off you
  if((st==='spark'||st==='god')&&(s.arc-=dt)<0){s.arc=rand(.6,1.6);K.particles({count:22,life:.25,size:.12,gravity:0,make:(i,p,v,c)=>{p.set(x,y0+rand(.3,1.8),z);v.set(rand(-6,6),rand(-3,6),rand(-6,6));c.set(s.C[0])}})}}
 function visible(g){for(let o=g;o;o=o.parent)if(o.visible===false)return false;return true}
 function drop(g){const s=live.get(g);if(!s)return;scene.remove(s.pts,...s.extra);s.geo.dispose();s.pts.material.dispose();for(const e of s.extra){e.geometry.dispose();e.material.dispose()}live.delete(g)}
 const held=new Map();
 return {
  // list: [{group, id}] for every player that should show an aura this frame
  set(list){const want=new Map();for(const {group,id} of list)if(group&&DEF[id])want.set(group,id);for(const [g,h] of held)if(h.until>performance.now())want.set(g,h.id);
   for(const [g,s] of live)if(want.get(g)!==s.id)drop(g);for(const [g,id] of want)if(!live.has(g)&&DEF[id])live.set(g,build(id))},
  hold(g,id,secs){held.set(g,{until:performance.now()+secs*1000,id});if(!live.has(g))live.set(g,build(id));setTimeout(()=>{held.delete(g);drop(g)},secs*1000)},
  tick(dt){for(const [g,s] of live){if(!g.parent){drop(g);continue}try{step(s,g,dt)}catch(e){console.warn('aura',e);drop(g)}}}}}
