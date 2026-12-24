import {catalog,cosmetic,restock,wear} from './catalog.mjs';
import {prefs} from "./settings.mjs?v=124";
import {GLTFLoader} from '/vendor/three/addons/loaders/GLTFLoader.js';
import * as T from '/vendor/three/three.module.min.js';
import {clone} from '/vendor/three/addons/utils/SkeletonUtils.js';
import {Runner,rig} from './motion.mjs?v=freebuild-109';
import {items} from './loadout.mjs?v=124';
import {weaponModel} from './weapon-model.mjs';
import {combat,pain,blow,toneOf,fallTime} from './combat.mjs?v=124';
import {shotEffects} from './shots.mjs?v=123';
const V=T.Vector3;
export function arena(scene,mode,builds){
 const surfaces=[];
 const shotRay=new T.Raycaster();
 const ground=new T.Plane(new V(0,1,0),0);
 function floorHit(origin,dir,range){
   shotRay.set(origin,dir);
   shotRay.far=range;
   const hit=shotRay.intersectObjects(surfaces,false)[0];
   if(hit){
     const normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(hit.object.matrixWorld));
     if(normal.dot(dir)>0)normal.negate();
     return {point:hit.point,normal};
   }
   const point=shotRay.ray.intersectPlane(ground,new V());
   if(point&&origin.distanceTo(point)<=range)return {point,normal:ground.normal};
 }
 const pit=mode==='pit',limit=pit?144:mode==='duel'?44:64;
 if(mode==='grass')return {floorHit,constrain(){},spawn:i=>[i?4:0,0,-6,0]};
 const inner=limit-12,ring=limit-6,rampLength=78,rampWidth=12,ledgeHeight=42.7;
 const cube=new T.BoxGeometry(),solids=[];
 function box(x,y,z,w,h,d,material){
 const mesh=new T.Mesh(cube,material);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);scene.add(mesh);mesh.receiveShadow=true;return mesh
 }
 function grid(a,b,line,n,m){
 const c=document.createElement('canvas');c.width=c.height=512;
 const ctx=c.getContext('2d');ctx.fillStyle=line;ctx.fillRect(0,0,512,512);
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){
 const g=ctx.createLinearGradient(0,j*256,0,j*256+256);
 g.addColorStop(0,i===j?a:b);g.addColorStop(1,new T.Color(i===j?a:b).multiplyScalar(.62).getStyle());
 ctx.fillStyle=g;ctx.fillRect(i*256+3,j*256+3,250,250);
 ctx.strokeStyle='#ffffff55';ctx.strokeRect(i*256+5,j*256+5,246,246)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(n,m);map.anisotropy=4;
 return new T.MeshBasicMaterial({map})
 }
 const neon=new T.MeshBasicMaterial({color:0x6cffff});
 function panel(x,y,z,w,h,color,turn=0){
 const obj=new T.Mesh(new T.PlaneGeometry(w,h),color);obj.position.set(x,y,z);obj.rotation.y=turn;scene.add(obj);surfaces.push(obj);return obj
 }
 const deck=grid(...(pit?['#ffac18','#2871ff','#173692']:['#444271','#3a3968','#7276ac']),limit/4,limit/4);
 panel(0,.008,0,limit*2,limit*2,deck).rotation.x=-Math.PI/2;
 if(pit){
 builds.anchor=p=>Math.abs(p.y-ledgeHeight)<.01&&Math.max(Math.abs(p.x),Math.abs(p.z))>=inner;
 const top=grid('#ffac18','#2871ff','#183285',6,1),side=grid('#ff9215','#ffab1b','#6e311c',4,1);
 const compassStripe=new T.MeshBasicMaterial({color:0x88dbff});
 const centerRing=new T.Mesh(new T.RingGeometry(6.6,6.78,48),compassStripe);centerRing.rotation.x=-Math.PI/2;centerRing.position.y=.024;scene.add(centerRing);
 const quadrantColors=[0x52fff1,0xff8b49,0xca95ff,0xffe969];
 for(const [i,[sx,sz]] of [[1,1],[-1,1],[-1,-1],[1,-1]].entries()){
   const trim=new T.MeshBasicMaterial({color:quadrantColors[i]});
   for(const axis of [0,1]){
     const corner=box(sx*(inner-(axis?0:9)),.06,sz*(inner-(axis?9:0)),axis?.25:18,.1,axis?18:.25,trim);
     corner.name='Quadrant '+(i+1);
   }
   // Different beacon patterns identify the four upper-deck corners from the floor.
   for(let j=0;j<=i;j++)box(sx*(limit-2-j*1.1),ledgeHeight+2,sz*(limit-2),.55,4,.55,trim);
 }
 const high=grid('#28bdff','#2987fc','#1b62ae',6,2);
 for(let i=0;i<4;i++){
 const a=i*Math.PI/2,s=Math.sin(a),c=Math.cos(a);
 const laneStripe=box(s*24,.024,c*24,.12,.025,30,compassStripe);laneStripe.rotation.y=a;
 const ledge=panel(ring*s,ledgeHeight,ring*c,i%2?inner*2:limit*2,12,top,a);ledge.rotateX(-Math.PI/2);
 panel(inner*s,ledgeHeight/2,inner*c,inner*2,ledgeHeight,high,a+Math.PI);
 panel(limit*s,ledgeHeight+8,limit*c,limit*2,16,high,a+Math.PI);
 const ramp=panel((inner-rampLength/2)*s,ledgeHeight/2,(inner-rampLength/2)*c,rampWidth,Math.hypot(rampLength,ledgeHeight),top,a);
 ramp.rotateX(Math.atan2(rampLength,ledgeHeight));ramp.material.side=T.DoubleSide;
 solids.push(ramp);
 const edge=box(inner*s,ledgeHeight+.01,inner*c,inner*2,.07,.08,neon);edge.rotation.y=a;
 solids.push(new T.Box3().setFromCenterAndSize(new V(ring*s,ledgeHeight/2,ring*c),new V(i%2?12:limit*2,ledgeHeight,i%2?limit*2:12)))
 }
 }else{
 builds.anchor=p=>Math.abs(p.y-3.05)<.01&&Math.abs(p.x)<=4&&Math.abs(p.z)<=4;
 const rail=new T.MeshBasicMaterial({color:0x8977ff});
 for(const sign of [-1,1]){
 const team = new T.MeshBasicMaterial({color:sign>0?0xffa565:0x54e4ff});
 box(limit*sign,.04,0,.14,.09,2*limit,rail);box(0,.04,limit*sign,2*limit,.09,.14,team);
 box(0,.03,sign*12,12,.025,.16,team);
 for(const side of [-1,1]) {
   box(side*6,.03,sign*9,.16,.025,6,team);
   box(side*(limit-2),2.5,sign*(limit-2),.45,5,.45,team);
 }
 const a=-sign*Math.atan2(3.05,4);
 for(const x of [-2,2]){
 const incline=box(x,1.45,2*sign,4,.12,5.03,new T.MeshStandardMaterial({color:0x978ed6}));
 incline.rotation.x=a;
 for(const offset of [-1.95,1.95])box(x+offset,1.56,2*sign,.08,.08,5.03,neon).rotation.x=a;
 solids.push(incline);surfaces.push(incline)
 }
 for(let j=-3;j<=3;j++)box(j*8,.025,sign*20,.055,.04,24,rail)
 }
 const dust=[];for(let n=0;n<1300;n++)dust.push(Math.random()*150-75,Math.random()*55,Math.random()*150-75);
 scene.add(new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(dust,3)),new T.PointsMaterial({color:0xd9acff,size:.12})))
 }
 builds.terrain=(r,before)=>{
 const p=r.pos;
 if(pit){
 const depth=Math.max(Math.abs(p.x),Math.abs(p.z));
 const lane=Math.min(Math.abs(p.x),Math.abs(p.z))<rampWidth/2;
 if(lane&&depth>=inner-rampLength&&depth<=inner+.25)return ledgeHeight*T.MathUtils.clamp((depth-inner+rampLength)/rampLength,0,1);
 if(depth>inner&&before.y<ledgeHeight-.005){p.x=T.MathUtils.clamp(p.x,-inner,inner);p.z=T.MathUtils.clamp(p.z,-inner,inner)}
 return depth>=inner&&before.y>=ledgeHeight-.005?ledgeHeight:0
 }
 if(Math.abs(p.x)>4||Math.abs(p.z)>4)return 0;
 const y=Math.abs(p.z)*3.05/4;
 if(y>before.y+.15){p.x=before.x;p.z=before.z;return 0}
 return y
 };
 function pitSpawn(i){
   const side=Math.floor((i%12)/3), along=[0,ring,-ring*.52][i%3];
   const x=[along,ring,-along,-ring][side],z=[ring,-along,-ring,along][side];
   return [x,ledgeHeight,z,Math.atan2(-x,-z)];
 }
 return {floorHit,limit,lootPads:pit?[-1,1].flatMap(x=>[-1,1].map(z=>[x*ring,ledgeHeight,z*ring])):[[0,0,-9],[0,0,9]],solids,protect(camera,aim){
 const pos=camera.position;
 if(!pit&&Math.abs(pos.x)<4.1&&Math.abs(pos.z)<4.2&&Math.abs(aim.z)<4.1){
 const minY=Math.abs(pos.z)*3.05/4+.25;
 // Clip along the existing sightline instead of steering the reticle up or down.
 if(pos.y<minY){
   const clearance=aim.y-Math.abs(aim.z)*3.05/4-.25;
   pos.lerp(aim,(minY-pos.y)/Math.max(.001,minY-pos.y+Math.max(0,clearance)));
 }
 }
 },spawn:i=>pit?[...pitSpawn(i)]:[0,2.86,i?3.75:-3.75,i?Math.PI:0],
 constrain(r){for(const k of ['x','z'])r.pos[k]=T.MathUtils.clamp(r.pos[k],.25-limit,limit-.25)}};
}
function badge(id){
 const e=document.createElement('div');e.id=id;document.body.append(e);return e
}
export function match(game,scene,runner,builds,practice,wardrobe,field,doll){
 const fps=badge('frameRate'),room=game.room;
 const health=badge('royaleHealth');
 health.setAttribute('role','img');health.dataset.combatHud=modeLabel();function modeLabel(){return game.mode==='pit'||game.mode==='duel'?'arena':'practice'}
 health.innerHTML='<div class="shield"><svg viewBox="0 0 20 20"><path d="M10 1 17 4v6c0 5-4 8-7 9-3-1-7-4-7-9V4z"/></svg><i></i><b></b></div><div class="life"><svg viewBox="0 0 20 20"><path d="M7 2h6v5h5v6h-5v5H7v-5H2V7h5z"/></svg><i></i><b></b></div>';
 // 200 points in total: the first half is health, anything above it is shield.
 function showHealth(total){
 const parts=[Math.max(0,total-100),Math.min(100,total)];
 [...health.children].forEach((bar,i)=>{bar.style.setProperty('--fill',parts[i]+'%');bar.lastChild.textContent=parts[i]});
 health.classList.toggle('low',total<=50);
 health.setAttribute('aria-label','Shield '+parts[0]+', health '+parts[1])
 }
 showHealth(200);
 const count=badge('royalePlayerCount');count.textContent='1 player';
 const pendingPieces=new Map();
 practice.floorHit=field.floorHit;
 const interval=12*60*1000;
 const clock=()=>room?room.db.now():Date.now();
 const period=()=>Math.floor(clock()/interval)*interval;
 let generation=game.mode==='pit'?period():0;
 function clearBuilds(stamp){
   if(!Number.isSafeInteger(stamp)||stamp<=generation)return;
   pendingPieces.clear();builds.reset();runner.platform=null;runner.catchSurface=null;generation=stamp;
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
 let previousPacket="",published=0;
 let hp=200,kills=0,deaths=0,last=-1,life=crypto.randomUUID(),roster={},stamp=0;
 const called=id=>prefs.hideNames?'Player':roster[id]?.name||'';
 function spawn(){
 const [x,y,z,yaw]=field.spawn(room.spawn??slot);runner.pos.set(x,y,z);runner.previous.copy(runner.pos);runner.ground=y;runner.vel.set(0,0,0);runner.vy=0;runner.platform=null;
 return yaw
 }
 const yaw=spawn();
 function message(text){feed.textContent=text;clearTimeout(stamp);stamp=setTimeout(()=>feed.textContent='',3500)}
 const loader=new GLTFLoader();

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
   const [body,axe,back]=await Promise.all([skin,tool,pack].map(id=>cosmetic(loader,id)));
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
 if(!Array.isArray(a)||![11,12,16,17].includes(a.length)||!a.slice(0,8).every(Number.isFinite))continue;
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
 if(game.mode==='duel'){
   const button=document.createElement('button');
   button.type='button';button.id='resetDuelBuilds';button.textContent='Reset builds';
   document.querySelector('#pack').after(button);
   button.onclick=async()=>{
     const stamp=Math.max(generation+1,clock());
     try{
       await db.set(base+'/pieces/reset',{slot:String(slot),author:db.uid,j:String(stamp)});
       clearBuilds(stamp);message('Builds reset');
     }catch{message('Could not reset builds. Try again.')}
   };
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
 builds.listen((p,removed=false)=>{
 const {type,x,y,z,dir,lane=0,hp,wood,metal}=p;
 const key=[type,x,Math.round(y/3.05),z].join('_');
 pendingPieces.delete(key);
 write('pieces/'+key,{slot:String(slot),author:db.uid,j:JSON.stringify({generation,type,x,y,z,dir,lane,hp:Math.round(hp*10)/10,wood,metal:metal||undefined,mask:[...p.mask],removed})})
 });
 const seen=new Set();
 db.add(base+'/events',(e,key)=>{
 if(!e||e.at<db.now()-6000||seen.has(key))return;seen.add(key);if(seen.size>256)seen.delete(seen.values().next().value);
 if(game.mode==="grass"||e.to!==slot||e.from===String(slot))return;
 if(e.ko){kills++;game.record('kills');message('Elimination   +50 V-Bucks   +100 XP');return}
 if(death||e.life!==life||!Number.isFinite(e.amount)||e.amount<1||e.amount>150)return;
 const before=hp;hp=Math.max(0,hp-e.amount);healthChanged();showIncomingHit(before,e.amount,e.from);
 if(hp<=0){
 deaths++;game.record('deaths');send({ko:true,to:room.public?e.from:+e.from});const killer=String(e.from);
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
 for(const solid of field.solids){
 const hit=solid.isBox3?ray.intersectBox(solid,point):new T.Raycaster(start,ray.direction).intersectObject(solid)[0]?.point;
 if(hit&&hit.distanceToSquared(start)<end.distanceToSquared(start))end.copy(hit)
 }
 for(const [id,p] of remote){
 if(p.hp<=0)continue;
 const pos=p.body.pos;
 if(ray.intersectBox(new T.Box3(new V(pos.x-.36,pos.y,pos.z-.36),new V(pos.x+.36,pos.y+1.58-p.body.duck*.4,pos.z+.36)),point)&&point.distanceToSquared(start)<end.distanceToSquared(start)){
 end.copy(point);victim={id,p}
 }
 }
 const result=original(start,end,amount,build);if(result||!victim)return result;
 const w={...wound(victim.p.hp,amount),head:false},tone=toneOf(w),pos=victim.p.body.pos;
 fx.hit(end,start,w.kind,w.broke,start.distanceTo(end));
 victim.p.hp=victim.p.seen=w.health+w.shield;victim.p.hush=performance.now()+900;
 marker.dataset.tone=tone;marker.hidden=!prefs.hitMarker;marker.textContent='×';markerUntil=performance.now()+170;
 send({to:room.public?victim.id:+victim.id,life:victim.p.life,amount});
 return {point:end.clone(),damage:amount,left:victim.p.hp,key:victim.id,tone,where:()=>({x:pos.x,y:pos.y+1.78,z:pos.z})}
 }
 }
 return {fps,yaw,warm:(renderer,camera)=>fx.warm(renderer,camera,doll().actor),get dead(){return !!death},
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
 checkPeriod();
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
 const j=JSON.stringify([...runner.pos.toArray(),heading,runner.run,runner.duck,+building,hp].map(v=>Math.round(v*100)/100).concat(life,wardrobe.skin,wardrobe.tool,wardrobe.pack,
 gear?.held?gear.selected:-1,Math.round((runner.aimPitch||0)*100)/100,gear?.model?.aim>.5?1:0,
 [shot&&db.now()-shot[0]<350?shot:null,[runner.stride,runner.frequency,runner.gaitSpeed,runner.stepX,runner.stepZ,runner.strafe,runner.backpedal,runner.gaitYaw,runner.air,runner.lift,runner.vy,runner.lean,runner.phase,swingSequence].map(n=>Math.round(n*100)/100)]));
 if(j!==previousPacket||last-published>1800){previousPacket=j;published=last;write('pos/'+slot,{at:db.now(),j})}
 }
 for(const [id,p] of remote){
 if(!roster[id]||db.now()-p.at>6000){fx.stop(p.avatar);p.effects?.dispose();scene.remove(p.avatar.actor);p.tag.remove();remote.delete(id);continue}
 const r=p.body;r.pos.lerp(p.dest,1-Math.exp(-dt*18));r.phase=(r.phase+dt*r.frequency*r.stride*(1-r.air)*(1-r.lift))%1;r.t+=dt;
 if(p.swingPending){if(!p.building&&!p.model&&p.avatar.swing())p.avatar.wand.getObjectByName("adminAxe")?.userData.struck?.();p.swingPending=false}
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
   practice.hear(muzzle||firing.start,camera,firing.wide);
   p.effects??=shotEffects(scene);
   p.effects.burst(muzzle||firing.start,firing.end,camera,firing.wide);
   p.fire=null;
 }
 p.effects?.update(firing?0:dt,muzzle||undefined);
 if(!going)p.avatar.actor.visible=p.hp>0;screen.copy(r.pos);screen.y+=1.95;screen.project(camera);const named=called(id)||'Player';if(p.tag.textContent!==named)p.tag.textContent=named;const hideTag=!prefs.nameTags||p.hp<=0||screen.z>1||screen.z<0||Math.abs(screen.x)>1.15||Math.abs(screen.y)>1.1;
 if(p.tag.hidden!==hideTag)p.tag.hidden=hideTag;
 if(hideTag)continue;
 p.tag.style.transform='translate('+((screen.x+1)*innerWidth/2)+'px,'+((1-screen.y)*innerHeight/2)+'px) translateX(-50%)'
 }
 fx.update(dt,camera);
 const text=(game.mode==='grass'?'Playground':game.balance()+' V  •  '+hp+' HP   •   '+kills+' K   /   '+deaths+' D')+'   •   '+(remote.size?remote.size+1+' playing':game.mode==='duel'?'Waiting for opponent · Free build':'Waiting for players');
 const size=remote.size+1,label=size+' player'+(size===1?'':'s');if(count.textContent!==label)count.textContent=label;
 if(hud.textContent!==text)hud.textContent=text
 }}
}
