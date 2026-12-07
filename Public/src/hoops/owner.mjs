// Owner tools for Nova Park: the owner menu (F8), the troll gun (G) and what everyone sees when the owner uses them.
// Every command is signed by Nova's server (only real owners get a signature) and checked by each player.
import * as THREE from '/vendor/three/three.module.min.js';
import {readCommand} from './trust.mjs?v=8';
import {EFFECTS,DUNKS,DANCES,OWNER_FX,TIER_COLOR} from './fx.mjs?v=106';
import {PACK2,DUNK_PACK2,SECRETS} from './fx-list2.mjs?v=12';

const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const btn=(text,cls,on)=>{const b=el('button',cls,text);b.type='button';b.onclick=on;return b};
const CROWN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18h18l-1.5-10-5 4.5L12 5l-2.5 7.5-5-4.5z" fill="currentColor"/></svg>';

// ---- the troll gun model ----
function buildGun(){const g=new THREE.Group(),M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.35,metalness:.6,...o});
 const body=new THREE.Mesh(new THREE.BoxGeometry(.34,.1,.08),M(0x15161c));body.position.x=.12;
 const top=new THREE.Mesh(new THREE.BoxGeometry(.22,.04,.06),M(0x6d4cff,{emissive:0x6d4cff,emissiveIntensity:.9}));top.position.set(.1,.07,0);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,.24,14),M(0x2a2c35));barrel.rotation.z=Math.PI/2;barrel.position.x=.38;
 const coils=[0,1,2].map(i=>{const t=new THREE.Mesh(new THREE.TorusGeometry(.045,.012,8,20),M(0xff7a2f,{emissive:0xff7a2f,emissiveIntensity:1.4}));t.rotation.y=Math.PI/2;t.position.x=.31+i*.06;g.add(t);return t});
 const tip=new THREE.Mesh(new THREE.SphereGeometry(.03,12,10),new THREE.MeshBasicMaterial({color:0xffb08a}));tip.position.x=.51;
 const grip=new THREE.Mesh(new THREE.BoxGeometry(.06,.14,.06),M(0x0d0e12,{roughness:.8}));grip.position.set(.0,-.09,0);grip.rotation.z=.25;
 const cell=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.1,12),M(0x38d17a,{emissive:0x38d17a,emissiveIntensity:1.2}));cell.position.set(.06,-.0,.05);cell.rotation.z=Math.PI/2;
 g.add(body,top,barrel,tip,grip,cell);g.userData={coils,tip,top};g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g}

export function createOwner({scene,camera,fx,sfx,wallet,ctx}){
 const $=id=>document.getElementById(id);
 // ---------- what every player does with a verified command ----------
 const groupOf=id=>ctx.groupOf(id),everyone=()=>ctx.players().map(p=>p.id).concat(ctx.myId()?[ctx.myId()]:[]);
 const stagger=(ids,f,gap=180)=>ids.forEach((id,i)=>setTimeout(()=>f(id),i*gap));
 async function onCommand(from,tok){const c=await readCommand(tok);if(!c)return;apply(c,from)}
 const dirOf=(n,k=0)=>{let h=7;for(const ch of String(n||'x')+k)h=(h*31+ch.charCodeAt(0))>>>0;const a=h/4294967296*Math.PI*2;return {x:Math.cos(a),z:Math.sin(a)}};
 // a player walking in the park flies for real on their own screen; everyone else just sees their real position
 const realFly=id=>id===ctx.myId()?ctx.roaming():ctx.isRoaming(id);
 function apply(c,from){const me=ctx.myId(),T=c.target,targets=T==='all'?everyone().filter(id=>id!==from):[T],name=id=>id===me?'You':ctx.nameOf(id);
  switch(c.cmd){
   case 'kick':if(T===me){kicked(c.by);return}{const g=groupOf(T);if(g){fx.body(g,'launch',2.6,14);fx.burst(g.getWorldPosition(new THREE.Vector3()).setY(1.2),.78,140,9)}ctx.callout(name(T)+' got hit by the troll gun','red')}return;
   case 'launch':case 'launchall':stagger(targets,id=>{if(id===me&&ctx.roaming())ctx.knockUp(24);else if(!realFly(id))fx.body(groupOf(id),'launch',3.4,26)});if(c.cmd==='launchall')banner(c.by,'Everybody up!');return;
   case 'freeze':for(const id of targets)fx.body(groupOf(id),'freeze',6);return;
   case 'tiny':case 'giant':for(const id of targets)fx.body(groupOf(id),'scale',20,c.cmd==='tiny'?.35:2.4);return;
   case 'strike':case 'storm':stagger(targets,id=>{const g=groupOf(id);if(g)fx.bolt(g.getWorldPosition(new THREE.Vector3()).setY(0),{knock:g})},c.cmd==='storm'?320:0);if(c.cmd==='storm'){fx.flash('#0a0c16',.6,2);banner(c.by,'Lightning storm')}return;
   case 'dance':for(const id of targets)fx.body(groupOf(id),'dance',6);banner(c.by,'Dance party');return;
   case 'bighead':for(const id of targets)fx.body(groupOf(id),'bighead',25);banner(c.by,'Big head mode');return;
   case 'bring':if(me!==from&&ctx.roaming()){ctx.teleport(c.arg.x+(Math.random()-.5)*4,c.arg.z+(Math.random()-.5)*4);ctx.callout('The owner summoned you','white')}return;
   case 'fireworks':fx.fireworks(c.arg?.x!=null?c.arg:{x:0,z:10});banner(c.by,'Fireworks');return;
   case 'weather':ctx.setWeather(c.arg,180000);banner(c.by,'Weather: '+(c.arg==='rain'?'snow':c.arg));return;
   case 'announce':banner(c.by,c.arg,8000);return;
   case 'bellsmash':stagger(targets,id=>{const g=groupOf(id);if(!g)return;const dir=dirOf(c.n,id),real=realFly(id);fx.bellSmash(g,{dir,real});if(id===me){ctx.callout('BELLED by the owner!','green');if(real)ctx.bellFly(dir)}},T==='all'?650:0);if(T==='all')banner(c.by,'The bell tolls for everyone');else ctx.callout(name(T)+' got BELLED','green');return;
   case 'slam':fx.slam(c.arg);return;
   case 'ownfx':{const a=c.arg||{};if(a.x==null)return;if(a.k==='meteor')fx.meteor?.(a);else if(a.k==='blackhole')fx.blackHole?.(a);return}
   case 'dragonshot':{const a=c.arg||{};if(a.tx==null)return;fx.dragonShot?.({x:a.fx,y:a.fy,z:a.fz},{x:a.tx,y:a.ty,z:a.tz},{skin:a.sk});return}
   case 'bomb':if(c.arg?.x!=null){fx.bomb(c.arg);return}stagger(targets,id=>{const g=groupOf(id);if(g)fx.bomb(g.getWorldPosition(new THREE.Vector3()))},T==='all'?380:0);if(T==='all')banner(c.by,'Bomb rain');return}}

 // ---------- announcement banner ----------
 const ban=el('div','ow-banner');ban.hidden=true;document.body.append(ban);let banT=0;
 function banner(by,text,ms=5000){ban.replaceChildren();const tag=el('span','ow-banner-tag');tag.innerHTML=CROWN;tag.append(' OWNER');ban.append(tag,el('b','',text),el('small','',by||''));ban.hidden=false;ban.classList.remove('go');ban.offsetHeight;ban.classList.add('go');clearTimeout(banT);banT=setTimeout(()=>{ban.hidden=true},ms);sfx.chime?.(.8)}

 // ---------- "you got kicked" screen ----------
 function kicked(by){ctx.leavePark();document.exitPointerLock?.();closeMenu();setGun(false);sfx.zap?.(1);sfx.boom?.(.8);
  const k=el('section','ow-kicked');k.setAttribute('role','alertdialog');k.setAttribute('aria-label','Kicked');
  const card=el('div','ow-kicked-card'),big=el('h1','ow-glitch','KICKED');big.dataset.text='KICKED';
  const shot=el('p','ow-shot');shot.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6" stroke="currentColor" stroke-width="2"/></svg>';shot.append(' Shot by ',el('b','',by||'the owner'));
  const back=btn('Come back to the park','hm-cta',()=>location.reload());back.innerHTML='Come back to the park<b aria-hidden="true">→</b>';
  card.append(el('span','ow-kicked-kicker','Nova Park'),big,el('p','ow-kicked-line','You have been kicked by the owner'),el('p','ow-kicked-joke','Not banned lol. Come back, it was a troll gun.'),shot,back);k.append(card);document.body.append(k);setTimeout(()=>back.focus(),50)}

 // ---------- sending a command ----------
 async function run(cmd,target,arg,b){if(b){b.disabled=true}try{let why='';const tok=await wallet.ownerCmd(cmd,target,arg).catch(e=>{why=e?.message||String(e);return null});const c=tok&&await readCommand(tok);
  if(c){apply(c,ctx.myId());ctx.shout({t:'own',tok})}else{apply({cmd,target,arg:arg??null,by:'You'},ctx.myId());toast('Only you can see that one'+(why?': '+why:''))}}
  catch(e){toast(e.message)}finally{if(b)setTimeout(()=>{b.disabled=false},400)}}
 const toastEl=el('div','ow-toast');toastEl.hidden=true;document.body.append(toastEl);let toastT=0;
 function toast(t){toastEl.textContent=t;toastEl.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>{toastEl.hidden=true},2600)}

 // ---------- owner menu ----------
 const panel=el('section','ow-panel');panel.hidden=true;panel.setAttribute('aria-label','Owner menu');document.body.append(panel);let tab='players';
 function paint(){panel.replaceChildren();const head=el('header','ow-head');const t=el('h2');t.innerHTML=CROWN;t.append(' Owner');head.append(t,btn('×','ow-x',closeMenu));
  const nav=el('nav','ow-tabs');for(const [id,l] of [['players','Players'],['all','Everyone'],['tools','Weapons'],['powers','Powers'],['lab','FX Lab']]){const b=btn(l,'',()=>{tab=id;paint()});b.setAttribute('aria-pressed',String(tab===id));nav.append(b)}
  const body=el('div','ow-body');panel.append(head,nav,body);
  if(tab==='players'){const list=ctx.players();if(!list.length)body.append(el('p','ow-empty','Nobody else is in the park right now.'));
   for(const p of list){const row=el('div','ow-row');row.append(el('b','',p.name));const acts=el('div','ow-acts');
    for(const [cmd,l,cls] of [['kick','Kick','hot'],['bellsmash','Bell smash','bell'],['bomb','Bomb','hot'],['launch','Launch'],['strike','Lightning'],['freeze','Freeze'],['tiny','Tiny'],['giant','Giant']]){const b=btn(l,'ow-btn '+(cls||''),()=>run(cmd,p.id,null,b));acts.append(b)}row.append(acts);body.append(row)}}
  if(tab==='all'){const grid=el('div','ow-grid');
   for(const [cmd,l,d] of [['bellsmash','Bell everyone','The giant bell hits everyone'],['bomb','Bomb rain','A bomb on everyone'],['storm','Lightning storm','Strikes everyone'],['launchall','Launch everyone','Sends them flying'],['dance','Dance party','Everyone spins'],['bighead','Big heads','25 seconds'],['fireworks','Fireworks','Over the park'],['bring','Bring everyone','To where you stand']]){
    const b=el('button','ow-card');b.type='button';b.append(el('b','',l),el('small','',d));b.onclick=()=>run(cmd,'all',cmd==='bring'||cmd==='fireworks'?ctx.myPos():null,b);grid.append(b)}
   body.append(grid,el('h3','','Weather for everyone'));const w=el('div','ow-weather');for(const v of ['sunset','day','rain','night']){const b=btn(v==='rain'?'Snow':v[0].toUpperCase()+v.slice(1),'ow-btn',()=>run('weather','all',v,b));w.append(b)}body.append(w);
   body.append(el('h3','','Announcement'));const f=el('form','ow-say'),i=el('input');i.maxLength=80;i.placeholder='Say something to the whole park';const s=el('button','ow-btn hot','Send');s.type='submit';f.append(i,s);f.onsubmit=e=>{e.preventDefault();const v=i.value.trim();if(v){run('announce','all',v,s);i.value=''}};body.append(f)}
  if(tab==='powers'){const P=ctx.powers();body.append(el('p','ow-keys','V  fly (Space up · X down) · N  red eyes · B  ground slam'));const grid=el('div','ow-weapons');
   for(const [k,l,d,col] of [['fly','Fly','Fly anywhere over the park','#9fd4ff'],['eyes','Red eyes','Glowing red demon eyes','#ff2a3a'],['big','Giant','Become a giant','#2bff88']]){const b=el('button','ow-weapon'+(P[k]?' on':''));b.type='button';b.style.setProperty('--wc',col);b.append(el('kbd','',P[k]?'ON':'OFF'),el('b','',l),el('small','',d));b.onclick=()=>{ctx.setPower(k,!ctx.powers()[k]);paint()};grid.append(b)}
   const sl=el('button','ow-weapon');sl.type='button';sl.style.setProperty('--wc','#ffffff');sl.append(el('kbd','','B'),el('b','','Ground slam'),el('small','','Slam the ground and throw everyone close'));sl.onclick=()=>{closeMenu();slam()};grid.append(sl);body.append(grid)}
  if(tab==='lab')paintLab(body);
  if(tab==='tools'){body.append(el('p','ow-keys','G  take out / put away · 1–6  switch weapon · Click  shoot'));const grid=el('div','ow-weapons');
   MODES.forEach(([id,l,d,col],i)=>{const b=el('button','ow-weapon'+(gun.mode===id&&gun.on?' on':''));b.type='button';b.style.setProperty('--wc',col);b.append(el('kbd','',String(i+1)),el('b','',l),el('small','',d));b.onclick=()=>{setMode(id);setGun(true);closeMenu()};grid.append(b)});
   body.append(grid);if(gun.on)body.append(btn('Put the weapon away','ow-btn',()=>{setGun(false);paint()}));
   if(wallet.testOwner&&!wallet.realOwner){const t=el('div','ow-test');t.append(el('b','','Owner test mode'),el('p','','Signed with your owner code, so every player in the park sees what you do.'),btn('Turn off test mode','ow-btn',()=>{setGun(false);wallet.disableTest();closeMenu()}));body.append(t)}}}
 // ---------- FX Lab: try every effect, dunk and dance (only you see these) ----------
 const NEW=new Set([...PACK2,...DUNK_PACK2,...DANCES,...SECRETS].map(r=>r[0]));
 const LAB_ROWS=()=>[...OWNER_FX.map(r=>[...r,'owner']),...EFFECTS.map(r=>[...r.slice(0,5),'fx']),...DUNKS.map(r=>[...r.slice(0,5),'dunk']),...DANCES.map(r=>[...r.slice(0,5),'cel'])];
 const LAB_FILTERS=[['new','New'],['all','All'],['fx','Make'],['dunk','Dunk'],['cel','Dances'],['beast','Animals'],['ani','Anime'],['Mythic','Mythic'],['Secret','Secret']];
 const KIND={fx:'Make',dunk:'Dunk',cel:'Dance',owner:'Owner'};
 let labF='new',labQ='',lab=null;
 const labList=()=>LAB_ROWS().filter(r=>{const [id,name,,tier,,k]=r;if(labQ&&!(name+' '+id).toLowerCase().includes(labQ))return false;
  return labF==='all'||labF==='new'&&NEW.has(id)||labF===k||labF==='beast'&&id.includes('beast')||labF==='ani'&&id.includes('ani_')||labF===tier});
 function playLab(row){const [id,,,,,k]=row;try{sfx.initAudio?.()}catch{}if(k==='cel')ctx.celebrate?.(id.slice(4));else fx.make(id,ctx.labCourt(),{color:''})}
 function paintLab(body){body.append(el('p','ow-keys','Plays at the hoop nearest to you. Only you see these tests. Stand back from the rim to see the big ones.'));
  const bar=el('div','ow-labf');for(const [k,l] of LAB_FILTERS){const b=btn(l,'ow-chip',()=>{labF=k;paint()});b.setAttribute('aria-pressed',String(labF===k));bar.append(b)}body.append(bar);
  const q=el('input','ow-labq');q.placeholder='Search effects';q.value=labQ;q.oninput=()=>{labQ=q.value.trim().toLowerCase();const at=q.selectionStart;paint();const n=panel.querySelector('.ow-labq');n?.focus();n?.setSelectionRange(at,at)};body.append(q);
  const list=labList();const top=el('div','ow-labtop');top.append(el('span','',list.length+' to try'));
  top.append(btn('▶ Play all ('+list.length+')','ow-btn hot',()=>{if(list.length){startAuto(list,0);closeMenu()}}));body.append(top);
  const g=el('div','ow-lab');for(const [i,r] of list.entries()){const [id,name,,tier,desc,k]=r,row=el('div','ow-labrow');row.style.setProperty('--tier',TIER_COLOR[tier]||'#2bff88');
   const info=el('div','');info.append(el('b','',name),el('small','',(NEW.has(id)?'NEW · ':'')+tier+' · '+KIND[k]));row.title=desc||'';
   const p=btn('▶','ow-play',()=>playLab(r));p.title='Play '+name;const from=btn('⏵⏵','ow-play ghost',()=>{startAuto(list,i);closeMenu()});from.title='Auto-play from here';row.append(info,p,from);g.append(row)}body.append(g)}
 // auto-play bar: steps through a list on a timer, with prev / pause / next
 function startAuto(list,i){stopAuto();const barEl=el('div','ow-labbar');document.body.append(barEl);lab={list,i,t:0,gap:7,paused:false,el:barEl};playNow()}
 function playNow(){const r=lab.list[lab.i];lab.t=0;playLab(r);drawBar()}
 function drawBar(){if(!lab)return;const r=lab.list[lab.i],b=lab.el;b.replaceChildren();b.style.setProperty('--tier',TIER_COLOR[r[3]]||'#2bff88');
  const info=el('div','ow-labnow');info.append(el('small','',(lab.i+1)+' / '+lab.list.length+' · '+r[3]+' · '+KIND[r[5]]),el('b','',r[1]));
  const prog=el('i','ow-labprog');prog.style.setProperty('--p','0');
  const go=d=>{lab.i=(lab.i+d+lab.list.length)%lab.list.length;playNow()};
  const gap=el('select','ow-labgap');for(const v of [4,6,7,9,12]){const o=el('option','',v+' s');o.value=v;if(v===lab.gap)o.selected=true;gap.append(o)}gap.onchange=()=>{lab.gap=+gap.value};gap.title='Time per effect';
  b.append(info,btn('⏮','ow-play',()=>go(-1)),btn(lab.paused?'▶':'⏸','ow-play',()=>{lab.paused=!lab.paused;drawBar()}),btn('↻','ow-play',()=>playNow()),btn('⏭','ow-play',()=>go(1)),gap,btn('✕','ow-play ghost',stopAuto),prog)}
 function stopAuto(){if(!lab)return;lab.el.remove();lab=null}
 let labLast=performance.now();(function labTick(now){const dt=Math.min(.1,(now-labLast)/1000);labLast=now;if(lab&&!lab.paused){lab.t+=dt;lab.el.querySelector('.ow-labprog')?.style.setProperty('--p',String(Math.min(1,lab.t/lab.gap)));if(lab.t>=lab.gap){if(lab.i<lab.list.length-1){lab.i++;playNow()}else stopAuto()}}requestAnimationFrame(labTick)})(labLast);

 // owner test code box (F8 when you are not an owner)
 function openCode(){document.exitPointerLock?.();ctx.skipPause();ctx.clearKeys();panel.replaceChildren();const head=el('header','ow-head');const t=el('h2');t.innerHTML=CROWN;t.append(' Owner code');head.append(t,btn('×','ow-x',closeMenu));
  const body=el('div','ow-body'),f=el('form','ow-say'),i=el('input');i.type='password';i.autocomplete='off';i.placeholder='Enter the owner test code';i.setAttribute('aria-label','Owner test code');const go=el('button','ow-btn hot','Unlock');go.type='submit';f.append(i,go);const msg=el('p','ow-empty','');
  f.onsubmit=async e=>{e.preventDefault();go.disabled=true;msg.textContent='Checking…';let ok=false;try{ok=await wallet.enableTest(i.value)}catch(err){msg.textContent='Could not turn on owner mode: '+(err?.message||err);go.disabled=false;return}go.disabled=false;if(ok){toast(wallet.localOnly?'Owner mode on (this browser is too old for others to see your commands)':'Owner mode on · everyone sees your commands');closeMenu();setTimeout(openMenu,50)}else{msg.textContent='That code is not right.';i.select()}};
  body.append(el('p','','Unlocks the owner menu, every shop item and the owner-only effects. Owner mode was reset by the last update, so enter the code once more.'),f,msg);panel.append(head,body);panel.hidden=false;document.body.classList.add('ow-open');setTimeout(()=>i.focus(),30)}
 function openMenu(){if(!wallet.owner)return;pauseSkip();document.exitPointerLock?.();ctx.clearKeys();paint();panel.hidden=false;document.body.classList.add('ow-open')}
 function closeMenu(){if(panel.hidden)return;panel.hidden=true;document.body.classList.remove('ow-open');ctx.relock()}
 const pauseSkip=()=>ctx.skipPause();
 setInterval(()=>{if(!panel.hidden&&tab==='players'&&!panel.contains(document.activeElement))paint()},3000);

 // ---------- troll gun ----------
 // weapons: [id, name, what it does, colour]
 const MODES=[['troll','Troll gun','Kicks them with a "you got trolled" screen','#8f6bff'],['eyes','Laser eyes','Red lasers from your eyes launch them','#ff2a3a'],['bell','Bell gun','The giant bell smashes them across the sky','#2bff88'],['bomb','Bomb launcher','Drops a bomb where you aim','#ff5a2a'],['launch','Launcher','Sends them flying straight up','#3ce0ff'],['freeze','Freeze ray','Freezes them in a block of ice','#bfe8ff'],['dragon','Dragon gun','Fires a dragon that explodes where it hits','#ff7a2a'],['meteor','Meteor gun','Calls a burning meteor down where you aim','#ff4a1a'],['blackhole','Black hole gun','Opens a black hole that drags players in, then blows up','#a040ff']];
 const gun={on:false,mesh:buildGun(),cool:0,mode:'troll'};gun.mesh.visible=false;scene.add(gun.mesh);
 const hair=el('div','ow-crosshair');hair.hidden=true;hair.innerHTML='<i></i><span>TROLL GUN</span><small>Click to shoot · 1–6 switch · G to put away</small>';document.body.append(hair);
 function setMode(m){gun.mode=m;if(m==='eyes')ctx.setPower('eyes',true);const d=MODES.find(x=>x[0]===m);hair.querySelector('span').textContent=d[1].toUpperCase();hair.style.setProperty('--wc',d[3]);gun.mesh.userData.top.material.color.set(d[3]);gun.mesh.userData.top.material.emissive.set(d[3]);sfx.chime?.(.4)}
 function setGun(on){gun.on=on&&wallet.owner;gun.mesh.visible=gun.on;hair.hidden=!gun.on;document.body.classList.toggle('ow-gun-on',gun.on);if(gun.on)sfx.chime?.(.5)}
 const hand=new THREE.Vector3(),ray=new THREE.Ray(),tmp=new THREE.Vector3();
 function fire(){if(!gun.on||gun.cool>0||!ctx.roaming())return;gun.cool=.5;
  camera.getWorldPosition(ray.origin);camera.getWorldDirection(ray.direction);let best=null,bestT=120;
  for(const p of ctx.players()){const g=groupOf(p.id);if(!g?.visible)continue;g.getWorldPosition(tmp);tmp.y+=1*(g.scale.y||1);const t=tmp.clone().sub(ray.origin).dot(ray.direction);if(t<1||t>bestT)continue;const d=ray.distanceSqToPoint(tmp);if(d<.55*.55*(g.scale.y||1)**2){best=p;bestT=t}}
  // the bomb launcher can hit the ground too
  let to=ray.at(bestT,new THREE.Vector3());if(!best&&(gun.mode==='bomb'||gun.mode==='dragon'||gun.mode==='meteor'||gun.mode==='blackhole')&&ray.direction.y<-.02){const t=-ray.origin.y/ray.direction.y;if(t<90)to=ray.at(t,new THREE.Vector3())}
  if(gun.mode==='dragon'){gun.cool=.9;if(!best&&bestT>=120)to=ray.at(60,new THREE.Vector3());if(best)to.y=Math.max(.6,to.y-.4);const from=gun.mesh.userData.tip.getWorldPosition(new THREE.Vector3()),r2=v=>+v.toFixed(2);run('dragonshot','all',{fx:r2(from.x),fy:r2(from.y),fz:r2(from.z),tx:r2(to.x),ty:r2(Math.max(0,to.y)),tz:r2(to.z),sk:['storm','inferno','jade','void'][(Math.random()*4)|0]});return}
  const col=MODES.find(x=>x[0]===gun.mode)[3];if(gun.mode==='eyes'){for(const p of ctx.eyePositions())beam(p,to,!!best,col);sfx.zap?.(1.2);sfx.crack?.(.5)}else{const from=gun.mesh.userData.tip.getWorldPosition(new THREE.Vector3());beam(from,to,!!best,col);sfx.zap?.(1)}
  if(gun.mode==='bomb'){run('bomb','all',{x:+to.x.toFixed(2),z:+to.z.toFixed(2)});return}
  if(gun.mode==='meteor'||gun.mode==='blackhole'){gun.cool=1.2;run('ownfx','all',{k:gun.mode,x:+to.x.toFixed(2),z:+to.z.toFixed(2)});return}
  if(best)run({troll:'kick',eyes:'launch',bell:'bellsmash',launch:'launch',freeze:'freeze'}[gun.mode],best.id)}
 function beam(a,b,hit,col=0x8f6bff){const len=a.distanceTo(b),mid=a.clone().add(b).multiplyScalar(.5);
  const core=new THREE.Mesh(new THREE.CylinderGeometry(.025,.025,len,6,1,true),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true})),glow=new THREE.Mesh(new THREE.CylinderGeometry(.12,.12,len,10,1,true),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));
  for(const m of [core,glow]){m.position.copy(mid);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize());scene.add(m)}
  fx.burst(a,.08,30,3);fx.burst(b,hit?.78:.62,hit?160:50,hit?10:5);let t=0;const id=setInterval(()=>{t+=.03;core.material.opacity=glow.material.opacity=Math.max(0,1-t/.3);core.scale.x=core.scale.z=glow.scale.x=glow.scale.z=1+t*3;if(t>=.3){clearInterval(id);for(const m of [core,glow]){scene.remove(m);m.geometry.dispose();m.material.dispose()}}},30)}
 // ground slam: dive down if in the air, then slam where you land
 function slam(){ctx.slamDive(pos=>run('slam','all',pos))}
 function tick(dt){if(gun.cool>0)gun.cool-=dt;if(!gun.on)return;const m=ctx.myModel();if(!m||!ctx.roaming()){gun.mesh.visible=false;return}gun.mesh.visible=true;gun.mesh.visible=gun.mode!=='eyes';m.hand(hand,'R');gun.mesh.position.copy(hand);gun.mesh.rotation.set(0,ctx.myFacing(),0);
  for(const [i,c] of gun.mesh.userData.coils.entries())c.material.emissiveIntensity=1+Math.sin(performance.now()/120+i)*.6+(gun.cool>0?2:0)}

 // ---------- input ----------
 addEventListener('keydown',e=>{if(e.repeat)return;if(e.target?.closest?.('input,textarea'))return;
  if(e.code==='F8'){e.preventDefault();if(!wallet.owner){panel.hidden?openCode():closeMenu();return}panel.hidden?openMenu():closeMenu();return}
  if(e.code==='Escape'&&!panel.hidden&&!wallet.owner){e.stopPropagation();closeMenu();return}
  if(!wallet.owner)return;
  if(e.code==='KeyG'&&panel.hidden&&ctx.roaming()&&!document.querySelector('.cs,.cz')){setGun(!gun.on)}
  if(panel.hidden&&ctx.roaming()&&!document.querySelector('.cs,.cz,.lk:not([hidden])')){if(e.code==='KeyV'){ctx.setPower('fly',!ctx.powers().fly);toast(ctx.powers().fly?'Flying · Space up · X down':'Flying off')}if(e.code==='KeyN'){ctx.setPower('eyes',!ctx.powers().eyes)}if(e.code==='KeyB')slam()}
  if(gun.on&&panel.hidden&&/^Digit[1-9]$/.test(e.code)){setMode(MODES[+e.code.slice(5)-1][0])}
  if(e.code==='Escape'&&!panel.hidden){e.stopPropagation();closeMenu()}},true);
 addEventListener('mousedown',e=>{if(e.button===0&&gun.on&&e.target===ctx.canvas&&(document.pointerLockElement===ctx.canvas))fire()});
 return {onCommand,openMenu,closeMenu,tick,get gunOn(){return gun.on},setGun,apply,fire}}
