import {catalog,cosmetic,restock,wear} from './catalog.mjs';
import {prefs} from "./settings.mjs?v=149";
import {GLTFLoader} from '/vendor/three/addons/loaders/GLTFLoader.js';
import * as T from '/vendor/three/three.module.min.js';
import {clone} from '/vendor/three/addons/utils/SkeletonUtils.js';
import {Runner,rig} from './motion.mjs?v=freebuild-149';
import {items} from './loadout.mjs?v=149';
import {weaponModel} from './weapon-model.mjs?v=149';
import {combat,pain,blow,toneOf,fallTime} from './combat.mjs?v=149';
import {shotEffects} from './shots.mjs?v=123';
import {pitMap,duelMap} from './grounds.mjs?v=149';
import {duelArt} from './duel-art.mjs?v=1';
import {score,duelBoard} from './duel.mjs?v=1';
import {sparring} from './sparring.mjs?v=149';
import {groom} from './groom.mjs?v=147';
import {crowd,fromWire,toWire} from './emote-wheel.mjs?v=2';
import { vitals } from "./vitals.mjs?v=1";
const V=T.Vector3;
const rankInk={Common:0xd5dcea,Uncommon:0x62e03a,Rare:0x36a0ff,Epic:0xbb62ff,Legendary:0xffa03a,Mythic:0xffe14a};
export function arena(scene,mode,builds){
 if(mode==='pit')return pitMap(scene,builds);
 if(mode==='duel')return duelMap(scene,builds,(s,plan)=>duelArt(s,{...plan,ranks:i=>rankInk[items[i].rarity]}));
 const ground=new T.Plane(new V(0,1,0),0),ray=new T.Ray();
 return {constrain(){},spawn:i=>[[0,4,-4,8][i%4],0,-6,0],floorHit(origin,dir,range){
  const point=ray.set(origin,dir).intersectPlane(ground,new V());
  if(point&&origin.distanceTo(point)<=range)return {point,normal:ground.normal};
 }};
}
function badge(id){
 const e=document.createElement('div');e.id=id;document.body.append(e);return e
}
export function match(game,scene,runner,builds,practice,wardrobe,field,doll){
 // Bots keep public rooms busy until a real player walks in.
 const gym=game.room?.public&&field.trace?sparring(game.room,{mode:game.mode,field,builds,runner}):null;
 const fps=badge('frameRate'),room=gym?gym.room:game.room;
 const health=badge('royaleHealth');
 health.setAttribute('role','img');health.dataset.combatHud=modeLabel();function modeLabel(){return game.mode==='pit'||game.mode==='duel'?'arena':'practice'}
 health.innerHTML='<div class="shield"><svg viewBox="0 0 20 20"><path d="M10 1 17 4v6c0 5-4 8-7 9-3-1-7-4-7-9V4z"/></svg><i></i><b></b></div><div class="life"><svg viewBox="0 0 20 20"><path d="M7 2h6v5h5v6h-5v5H7v-5H2V7h5z"/></svg><i></i><b></b></div>';
 // 200 points in total: the first half is health, anything above it is shield.
 const bars=vitals(health);
 function showHealth(total){
 const parts=[Math.max(0,total-100),Math.min(100,total)];
 bars.show(...parts);
 health.classList.toggle('low',total<=50);
 health.setAttribute('aria-label','Shield '+parts[0]+', health '+parts[1])
 }
 showHealth(200);
 const count=badge('royalePlayerCount');count.textContent='1 player';
 const pendingPieces=new Map(),dancers=[],beats=crowd(practice);
 practice.floorHit=field.floorHit;
 const interval=12*60*1000;
 const clock=()=>room?room.db.now():Date.now();
 const period=()=>Math.floor(clock()/interval)*interval;
 let generation=game.mode==='pit'?period():0;
 function clearBuilds(stamp){
   if(!Number.isSafeInteger(stamp)||stamp<=generation)return;
   pendingPieces.clear();builds.reset();gym?.forget();runner.platform=null;runner.catchSurface=null;generation=stamp;
 }
 function checkPeriod(){
   if(game.mode==='pit'&&period()>generation)clearBuilds(period());
 }
 const fx=practice.fx=combat(scene,practice);
 if(!room){
   let yaw=0;
   if(game.mode==='pit'){
     const [x,y,z,heading]=field.spawn(1);
     runner.pos.set(x,y,z);runner.previous.copy(runner.pos);runner.ground=y;yaw=heading;
   }
   return {fps,yaw,tick(dt,yaw,building,camera){checkPeriod();field.constrain(runner);fx.update(dt,camera)}}
 }
 const {db,path,slot,session}=room,remote=new Map(),hud=badge('arenaStats'),feed=badge('arenaFeed');
 const marker=badge('royaleHit'),spectate=badge('royaleKillCam');
 const damageEdge=badge('royaleDamageEdge');
 damageEdge.setAttribute('aria-hidden','true');
 const wince=pain(damageEdge,health);
 // 200 points: whatever is above the first hundred is shield.
 const wound=(total,amount)=>blow(Math.min(100,total),Math.max(0,total-100),amount);
 const chest=p=>p.clone().setY(p.y+1);
 // Names do not show through floors, walls or builds. Looked up a few times a second.
 const look=new V(),head=new V();
 function screened(p,camera){
   if(performance.now()<(p.lookAt||0))return p.screened;
   p.lookAt=performance.now()+140+Math.random()*60;
   head.copy(p.body.pos).setY(p.body.pos.y+1.4);look.subVectors(head,camera.position);const far=look.length();look.divideScalar(far||1);
   return p.screened=!!(field.trace?.(camera.position,look,far-.2)||builds.count&&builds.between(camera.position,head));
 }
 function showIncomingHit(before,amount,from){
   dispatchEvent(new Event('royaleHurt'));
   const w=wound(before,amount),foe=remote.get(String(from))?.body.pos;
   wince(w.kind,w.broke);
   fx.hit(chest(runner.pos),foe&&chest(foe),w.kind,w.broke,0,.62);
   if(foe)fx.from({x:foe.x,z:foe.z},w.kind);
 }
 const eliminate=p=>fx.eliminate(p.avatar,{...p.body.pos,yaw:p.body.yaw,far:p.body.pos.distanceTo(runner.pos)},{gear:p.model});
 const healthChanged=()=>showHealth(hp);
 marker.hidden=spectate.hidden=true;
 let death=null,markerUntil=0;
 const focus=new V(),cameraGoal=new V(),screen=new V();
 const base=path+'/rounds/'+session;
 const write=(p,v)=>db.set(base+'/'+p,v).catch(()=>feed.textContent='Connection interrupted');
 // The first seat in 1v1 is blue, the second orange.
 const side=(+(room.spawn??slot)||0)%2,duel=game.mode==='duel'?score():null,panel=duel&&duelBoard(side);
 if(duel)document.body.classList.add('duel');
 let previousPacket="",published=0;
 let hp=200,kills=0,deaths=0,streak=0,best=0,launches=0,last=-1,life=crypto.randomUUID(),roster={},stamp=0;
 const called=id=>prefs.hideNames?'Player':roster[id]?.name||'';
 const people=()=>[...remote.keys()].filter(id=>!roster[id]?.bot).length;
 function spawn(){
 const [x,y,z,yaw]=field.spawn(room.spawn??slot);runner.pos.set(x,y,z);runner.previous.copy(runner.pos);runner.ground=y;runner.vel.set(0,0,0);runner.vy=0;runner.platform=null;
 return yaw
 }
 const yaw=spawn();
 function message(text){feed.textContent=text;clearTimeout(stamp);stamp=setTimeout(()=>feed.textContent='',3500)}
 const loader=new GLTFLoader(),stylist=groom(scene);
 const outfit=id=>cosmetic(loader,id).then(m=>stylist.ready(m));

 let shot=null;
 practice.onShot=(start,end)=>{
   shot=[db.now(),...[...start.toArray(),...end.toArray()].map(n=>Math.round(n*100)/100)];
 };
 function equipPeer(p,index){
   const item=Number.isInteger(index)?items[index]:null;
   if(p.weapon===item)return;
   p.weapon=item;
   p.model?.root.removeFromParent();
   p.model=null;
   if(!item)return;
   weaponModel(loader,item).then(({shape,tip})=>{
     if(p.weapon!==item||p.model||!p.avatar.actor.parent)return;
     const root=new T.Group();
     root.add(shape.clone());
     root.visible=false;
     p.avatar.actor.add(root);
     p.model={root,item,rise:0,pulse:0,tip:tip.clone(),muzzle:new V()};
   }).catch(()=>{if(p.weapon===item)p.weapon=null});
 }
 async function dress(p,skin,tool,pack){
   // Someone may wear a skin that was published after this page opened.
   if(![skin,tool,pack].every(id=>catalog.has(id)))await restock();
   if(catalog.get(skin)?.type!=='skin'||catalog.get(tool)?.type!=='tool'||catalog.get(pack)?.type!=='pack')return;
   const chosen=p.look=[skin,tool,pack].join('/');
   const [body,axe,back]=await Promise.all([skin,tool,pack].map(outfit));
   if(p.look!==chosen||!p.avatar.actor.parent)return;
   fx.stop(p.avatar);
   const avatar=rig(body,new T.Group());
   wear(avatar,back);
   avatar.actor.name=p.avatar.actor.name;avatar.wand.add(axe);scene.remove(p.avatar.actor);scene.add(avatar.actor);p.avatar=avatar;if(p.model)avatar.actor.add(p.model.root)
 }
 function peer(id){
 const body=new Runner(),model=clone(wardrobe.cast.get('ramirez').actor.children[0]);
 model.getObjectByName('novaPack')?.removeFromParent();
 const avatar=rig(model,new T.Group());
 avatar.wand.add(clone(wardrobe.picks.get('starter')));
 const tag=badge('');tag.className='rival';tag.textContent=roster[id]?.name||'Player';
 avatar.actor.name='Royale opponent '+id;scene.add(avatar.actor);const p={avatar,body,tag,dest:new V(),look:'ramirez/starter/none'};remote.set(id,p);return p
 }
 room.status?.(ok=>{if(!ok)message('Reconnecting to Nova…')});
 const error=()=>message('Room connection lost • return to lobby');
 db.watch(path+'/seats',v=>{roster=v},error);
 db.watch(base+'/pos',v=>{
 for(const [id,data] of Object.entries(v)){
 if(id===String(slot)||!data||typeof data.j!=='string'||data.at<db.now()-6000)continue;
 let a;try{a=JSON.parse(data.j)}catch{continue}
 if(!Array.isArray(a)||![11,12,16,17,18].includes(a.length)||!a.slice(0,8).every(Number.isFinite))continue;
 const p=remote.get(id)||peer(id);
 if(data.at<p.at)continue;
 equipPeer(p,a[12]);
 const pose=a[16];
 if(Array.isArray(pose)&&pose.length===14&&pose.every(Number.isFinite)){
   const r=p.body;
   [r.stride,r.frequency,r.gaitSpeed,r.stepX,r.stepZ,r.strafe,r.backpedal,r.gaitYaw,r.air,r.lift,r.vy,r.lean]=pose;
   r.grounded=r.air<.5;
   if(p.at===undefined||p.life!==a[8])r.phase=pose[12];
   else r.phase+=(pose[12]-r.phase-Math.round(pose[12]-r.phase))*.4;
   if(p.swingSeq!==undefined&&p.swingSeq!==pose[13]&&p.life===a[8])p.swingPending=true;
   p.swingSeq=pose[13];
 }
 p.body.aimPitch=Number.isFinite(a[13])?a[13]:0;
 p.body.emote=a[7]>0?fromWire(a[17],db.now(),p.body.emote):null;
 p.aim=a[14]===1;
 const fire=a[15];
 if(p.weapon&&Array.isArray(fire)&&fire.length===7&&fire.every(Number.isFinite)
    &&fire[0]!==p.lastFire&&Math.abs(db.now()-fire[0])<1000){
   p.lastFire=fire[0];
   p.fire={start:new V(...fire.slice(1,4)),end:new V(...fire.slice(4)),wide:p.weapon.wide};
 }
 const pack=a[11]??'none';
 if(p.look!==[a[9],a[10],pack].join('/'))dress(p,a[9],a[10],pack).catch(()=>{p.look=''});
 p.dest.set(...a.slice(0,3));if(!p.life||p.life!==a[8])p.body.pos.copy(p.dest);
 p.body.yaw=a[3];p.body.run=a[4];p.body.duck=a[5];p.building=!!a[6];p.hp=a[7];p.life=a[8];p.at=data.at
 }
 },error);
 // Anyone in the room can clear the field: at a red ring, with the button or with its key.
 let wiped=-9e9;
 async function resetBuilds(){
   if(performance.now()-wiped<1500)return;wiped=performance.now();
   const stamp=Math.max(generation+1,clock());
   try{
     await db.set(base+'/pieces/reset',{slot:String(slot),author:db.uid,j:String(stamp)});
     clearBuilds(stamp);message('Builds cleared');
   }catch{message('Could not clear the builds. Try again.')}
 }
 if(game.mode==='duel'){
   const button=document.createElement('button');
   button.type='button';button.id='resetDuelBuilds';button.innerHTML='<kbd>P</kbd>Reset builds';
   document.querySelector('#pack').after(button);
   button.onclick=()=>{button.blur();resetBuilds()};
 }
 const sync=(v,key)=>{
   if(!v)return;
   if(key==='reset'){clearBuilds(Number(v.j));return}
   if(v.author===db.uid)return;
   try{
     const data=JSON.parse(v.j);
     checkPeriod();
     if((data.generation||0)<generation)return;
     if(data.generation>generation)clearBuilds(data.generation);
     pendingPieces.set(key,data);
   }catch{}
 };
 db.add(base+'/pieces',sync,error);db.change(base+'/pieces',sync,error);
 // Nobody edits a build that someone else put up.
 builds.owner={id:()=>String(db.uid),mate:()=>false};
 builds.listen((p,removed=false)=>{
 const {type,x,y,z,dir,lane=0,hp,wood,metal}=p;
 const key=[type,x,Math.round(y/3.05),z].join('_');
 pendingPieces.delete(key);
 write('pieces/'+key,{slot:String(slot),author:db.uid,j:JSON.stringify({generation,type,x,y,z,dir,lane,by:p.by||undefined,hp:Math.round(hp*10)/10,wood,metal:metal||undefined,mask:[...p.mask],removed})})
 });
 const seen=new Set();
 db.add(base+'/events',(e,key)=>{
 if(!e||e.at<db.now()-6000||seen.has(key))return;seen.add(key);if(seen.size>256)seen.delete(seen.values().next().value);
 if(game.mode==="grass"||e.to!==slot||e.from===String(slot))return;
 if(e.ko){
   if(duel?.point(1))field.look?.roar();kills++;streak++;best=Math.max(best,streak);field.show?.({kills,deaths,streak,best});
   // Beating a bot is practice, so it pays nothing.
   if(e.bot){message('Eliminated '+(called(String(e.from))||'a bot')+(streak>1?'   ·   '+streak+' in a row':''));return}
   game.record('kills');message('Elimination   +50 V-Bucks   +100 XP');return}
 if(death||field.safe?.(runner.pos)||e.life!==life||!Number.isFinite(e.amount)||e.amount<1||e.amount>150)return;
 const before=hp;hp=Math.max(0,hp-e.amount);healthChanged();showIncomingHit(before,e.amount,e.from);
 if(hp<=0){
 if(duel?.point(-1))field.look?.roar();deaths++;streak=0;field.show?.({kills,deaths,streak,best});if(!gym?.bots.has(String(e.from)))game.record('deaths');send({ko:true,to:room.public?e.from:+e.from});const killer=String(e.from);
 death={killer,seen:performance.now()+fallTime*1000,until:performance.now()+fallTime*1000+1200};
 document.body.classList.add('fallen');
 fx.eliminate(doll(),{...runner.pos,yaw:runner.yaw});spectate.hidden=false;
 spectate.textContent='Eliminated by '+(called(killer)||'opponent');
 feed.textContent='';previousPacket='';

 }
 },error);
 function send(event){
 const key=crypto.randomUUID();
 write('events/'+key,{...event,from:String(slot),at:db.now()});
 setTimeout(()=>write('events/'+key,null),8000)
 }
 if(game.mode!=='grass'){
 const original=practice.pulse.bind(practice);
 practice.pulse=(start,end,amount,build)=>{
 const ray=new T.Ray(start,end.clone().sub(start).normalize());
 let victim,point=new V();
 const stop=field.trace(start,ray.direction,start.distanceTo(end));if(stop)end.copy(stop.point);
 const mercy=field.safe(runner.pos);
 for(const [id,p] of remote){
 if(p.hp<=0||mercy||field.safe(p.body.pos))continue;
 const pos=p.body.pos;
 if(ray.intersectBox(new T.Box3(new V(pos.x-.36,pos.y,pos.z-.36),new V(pos.x+.36,pos.y+1.58-p.body.duck*.4,pos.z+.36)),point)&&point.distanceToSquared(start)<end.distanceToSquared(start)){
 end.copy(point);victim={id,p}
 }
 }
 const result=original(start,end,amount,build);if(result||!victim)return result;
 const w={...wound(victim.p.hp,amount),head:false},tone=toneOf(w),pos=victim.p.body.pos;
 fx.hit(end,start,w.kind,w.broke,start.distanceTo(end));
 victim.p.hp=victim.p.seen=w.health+w.shield;if(victim.p.hp<=0)practice.note?.('kill');victim.p.hush=performance.now()+900;
 marker.dataset.tone=tone;marker.hidden=!prefs.hitMarker;marker.textContent='×';markerUntil=performance.now()+170;
 send({to:room.public?victim.id:+victim.id,life:victim.p.life,amount});
 return {point:end.clone(),damage:amount,left:victim.p.hp,key:victim.id,tone,where:()=>({x:pos.x,y:pos.y+1.78,z:pos.z})}
 }
 }
 // The board and the big screens: who is here and how often they got each other.
 function scoreboard(){
   const s=duel.state;
   // A real player goes before a bot, and stays the rival for as long as they have a seat.
   const others=Object.keys(roster||{}).filter(id=>id!==String(slot)&&roster[id]),foe=others.find(id=>!roster[id].bot)??others[0]??null;
   duel.rival(foe);
   const names=[prefs.hideNames?'You':game.name||'You',foe===null?'Waiting…':called(foe)||'Player'],order=side?[1,0]:[0,1],points=[s.mine,s.theirs];
   panel.paint(s,names,!!roster[foe]?.bot);
   field.look?.score(foe===null?{title:'NOVA ARENA',big:'1V1',small:'WAITING FOR AN OPPONENT'}:{title:'NOVA ARENA',names:order.map(i=>names[i]),points:order.map(i=>points[i]),big:'VS',small:'ELIMINATIONS'});
 }
 return {fps,yaw,quality(detail){field.look?.quality(detail)},resetBuilds:game.mode==='duel'?resetBuilds:null,
 warm(renderer,camera){stylist.bind(renderer,camera);return fx.warm(renderer,camera,doll().actor)},
 // Dress the bots while the loading screen is still up.
 async prepare(say=()=>{}){if(!gym?.active)return;let done=0;const jobs=gym.looks().map(outfit),step=()=>say(++done/jobs.length,'Getting everyone ready');for(const job of jobs)job.then(step,step);await Promise.race([Promise.allSettled(jobs),new Promise(done=>setTimeout(done,30000))])},
 get dead(){return !!death},say:message,
 deathView(dt,camera){
   if(!death)return null;
   if(performance.now()>=death.until){
     fx.stop(doll());document.body.classList.remove('fallen');death=null;spectate.hidden=true;feed.textContent='';hp=200;healthChanged();life=crypto.randomUUID();previousPacket='';
     return spawn();
   }
   // First yourself, from the front corner, then whoever got you.
   const self=performance.now()<death.seen,killer=self?null:remote.get(death.killer);
   focus.copy(killer?.body.pos||runner.pos);focus.y+=self?1:1.25;
   const facing=killer?.body.yaw??(runner.yaw-.64);
   cameraGoal.copy(focus);cameraGoal.x-=Math.sin(facing)*3.4;cameraGoal.z-=Math.cos(facing)*3.4;cameraGoal.y+=1.15;
   camera.position.lerp(cameraGoal,1-Math.exp(-dt*6));camera.lookAt(focus);
   const countdown='Respawning in '+Math.ceil((death.until-performance.now())/1000);if(feed.textContent!==countdown)feed.textContent=countdown;
   return null;
 },
 tick(dt,heading,building,camera,gear,swingSequence){
 checkPeriod();gym?.update(dt);if(duel)scoreboard();field.look?.update(dt);
 // Build broadcasts can arrive in a burst. Keep the newest state per tile
 // and leave time in each frame for input, physics and drawing.
 if(pendingPieces.size){
   const deadline=performance.now()+2;
   for(const [key,piece] of pendingPieces){
     pendingPieces.delete(key);
     builds.receive(piece);
     if(performance.now()>=deadline)break;
   }
 }
 if(!marker.hidden&&performance.now()>markerUntil)marker.hidden=true;
 if(performance.now()-last>80){
 last=performance.now();
 const moves=toWire(runner.emote,db.now());
 const j=JSON.stringify([...runner.pos.toArray(),runner.emote?.face??heading,runner.run,runner.duck,+building,hp].map(v=>Math.round(v*100)/100).concat(life,wardrobe.skin,wardrobe.tool,wardrobe.pack,
 gear?.held?gear.selected:-1,Math.round((runner.aimPitch||0)*100)/100,gear?.model?.aim>.5?1:0,
 [shot&&db.now()-shot[0]<350?shot:null,[runner.stride,runner.frequency,runner.gaitSpeed,runner.stepX,runner.stepZ,runner.strafe,runner.backpedal,runner.gaitYaw,runner.air,runner.lift,runner.vy,runner.lean,runner.phase,swingSequence].map(n=>Math.round(n*100)/100)],moves?[moves]:[]));
 if(j!==previousPacket||last-published>1800){previousPacket=j;published=last;write('pos/'+slot,{at:db.now(),j})}
 }
 dancers.length=0;
 for(const [id,p] of remote){
 if(!roster[id]||db.now()-p.at>6000){fx.stop(p.avatar);p.effects?.dispose();scene.remove(p.avatar.actor);p.tag.remove();remote.delete(id);continue}
 const r=p.body;r.pos.lerp(p.dest,1-Math.exp(-dt*18));r.phase=(r.phase+dt*r.frequency*r.stride*(1-r.air)*(1-r.lift))%1;r.t+=dt;if(p.hp>0)practice.walk?.(r,r.pos.distanceTo(runner.pos),r.pos,camera,()=>'brick');
 if(p.swingPending){if(!p.building&&!p.model&&p.avatar.swing())p.avatar.wand.getObjectByName("adminAxe")?.userData.struck?.();p.swingPending=false}
 if(r.emote){r.emote.t+=dt;if(p.hp>0)dancers.push({key:id,emote:r.emote,far:r.pos.distanceTo(runner.pos)})}
 const firing=p.fire;
 if(firing&&p.model)p.model.pulse=1;
 if(p.model){
   p.model.aim=Number(p.aim);
   p.model.pulse=Math.max(0,p.model.pulse-dt/(p.weapon.wide ? .36 : .145));
 }
 // Show hits from other players, and the light when someone is out.
 if(p.seen>p.hp&&performance.now()>(p.hush||0)){const w=wound(p.seen,p.seen-p.hp);fx.hit(chest(r.pos),null,w.kind,w.broke,r.pos.distanceTo(runner.pos))}
 if(p.hp<=0&&!p.out){p.out=true;if(p.seen!==undefined)eliminate(p)}else if(p.hp>0&&p.out){p.out=false;fx.stop(p.avatar)}
 p.seen=p.hp;
 const going=fx.leaves(p.avatar);
 if(!going)p.avatar.apply(r,dt,{active:p.building},{held:!!p.model&&!p.building,model:p.model});
 const muzzle=p.model?.root.visible?p.model.root.localToWorld(p.model.muzzle.copy(p.model.tip)):null;
 if(firing){
   practice.hear(muzzle||firing.start,camera,firing.wide,p.weapon?.id);
   p.effects??=shotEffects(scene);
   p.effects.burst(muzzle||firing.start,firing.end,camera,firing.wide);
   p.fire=null;
 }
 p.effects?.update(firing?0:dt,muzzle||undefined);
 if(!going)p.avatar.actor.visible=p.hp>0;screen.copy(r.pos);screen.y+=1.95;screen.project(camera);const named=called(id)||'Player';if(p.tag.textContent!==named)p.tag.textContent=named;const hideTag=!prefs.nameTags||p.hp<=0||screened(p,camera)||screen.z>1||screen.z<0||Math.abs(screen.x)>1.15||Math.abs(screen.y)>1.1;
 if(p.tag.hidden!==hideTag)p.tag.hidden=hideTag;
 if(hideTag)continue;
 p.tag.style.transform='translate('+((screen.x+1)*innerWidth/2)+'px,'+((1-screen.y)*innerHeight/2)+'px) translateX(-50%)'
 }
 beats(dancers);
 fx.update(dt,camera);
 const text=(game.mode==='grass'?'Playground':game.balance()+' V  •  '+hp+' HP   •   '+kills+' K   /   '+deaths+' D')+'   •   '+(people()?people()+1+' playing':gym?.active?'Bots until someone joins':game.mode==='duel'?'Waiting for opponent · Free build':'Waiting for players');
 const size=remote.size+1,label=size+' player'+(size===1?'':'s');if(count.textContent!==label)count.textContent=label;
 if(hud.textContent!==text)hud.textContent=text
 }}
}
