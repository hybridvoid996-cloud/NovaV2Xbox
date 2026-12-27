// Someone to fight while you wait for real players in 1v1 and The Pit. The bots
// speak the same language as the room, so hits, names, outfits and eliminations
// all go through the normal path. They leave as soon as a real player joins.
import {Runner} from './motion.mjs?v=freebuild-151';
import {items} from './loadout.mjs?v=151';
import {botNames,falloff,guns} from './rules.mjs?v=151';
import {H,LEDGE,inHole} from './grounds.mjs?v=151';
import {mason} from './mason.mjs?v=141';
const {hypot,atan2,sin,cos,min,max,abs,PI,random,round}=Math;
const turn=(a,b)=>atan2(sin(b-a),cos(b-a)),clamp=(v,a=0,b=1)=>max(a,min(b,v));
const EYE=1.15,TICK=1/60;
export const closet=['drift','ikonik','wilder','elite-agent','jax','raven-team-leader','freddy','wildcat','chaos-agent','foxy'],axes=['starter','ice-breaker','banana','ninja','crowbar'];
// A room on this computer only: nobody to send to, nothing to wait for.
export function soloRoom(){
 const none=()=>{};
 return {local:true,public:true,path:'local',slot:'me',spawn:0,session:'solo',status:none,close:none,
  db:{uid:'me',now:Date.now,watch:none,add:none,change:none,set:async()=>{}}};
}
export function sparring(room,{mode,field,builds,runner}){
 const inner=room.db,bots=new Map(),ears={},want=mode==='pit'?6:1,seed=(Date.now()/1000|0)%9973,names=botNames(seed);
 const me={id:String(room.slot),hp:200,life:null,armed:false,since:0};
 let seats={},real=0,clock=0,debt=0,sent=0,laid=[],shots=0,order=0,on=true;
 const looks=Array.from({length:want},(_,i)=>[closet[(seed+i*3)%closet.length],axes[(seed+i)%axes.length],'none']);
 // --- standing in for the network
 const roster=()=>({...seats,...Object.fromEntries([...bots.values()].map(b=>[b.id,{name:b.name,bot:true}]))});
 function crowd(list){
  seats=list||{};real=Object.keys(seats).filter(id=>id!==me.id).length;
  if(real&&bots.size){bots.clear();for(const d of laid)builds.receive({...d,removed:true});laid=[]}
  if(!real)fill();
  ears.seats?.(roster());
 }
 const db={...inner,uid:inner.uid,now:()=>inner.now(),
  watch(path,fn,bad){
   if(path.endsWith('/seats')){ears.seats=fn;inner.watch(path,crowd,bad);if(room.local)crowd({[me.id]:{name:'You'}})}
   else{if(path.endsWith('/pos'))ears.pos=fn;inner.watch(path,fn,bad)}
  },
  add(path,fn,bad){if(path.endsWith('/events'))ears.events=fn;inner.add(path,fn,bad)},
  change:(...a)=>inner.change(...a),
  set(path,value){
   const own=path.endsWith('/pos/'+room.slot);
   if(own&&value?.j){const a=JSON.parse(value.j);me.hp=a[7];if(me.life!==a[8]){me.life=a[8];me.since=clock}if(a[12]>=0)me.armed=true}
   if(path.includes('/events/')&&value&&bots.has(String(value.to))){
    const b=bots.get(String(value.to));
    if(!value.ko&&value.life===b.life)harm(b,value.amount,me.id);
    return Promise.resolve();
   }
   if(path.includes('/events/')&&value?.to==null)return Promise.resolve();
   return Promise.resolve(inner.set(path,value));
  }};
 // --- the fighters
 function fill(){for(let i=0;i<want;i++){const id='spar'+i;if(!bots.has(id))bots.set(id,born({id,i,name:names[i%names.length]||'Sparring '+(i+1),skill:mode==='duel'?.72:.4+(i*37%50)/100,look:looks[i],body:new Runner(),kills:0}))}}
 function born(b){
  const [x,y,z,yaw]=field.spawn(mode==='pit'?1+b.i+(b.outs||0)*5:(+room.spawn||0)%2?0:1),r=b.body;
  r.limit=field.limit;r.pos.set(x+(mode==='pit'?random()*3-1.5:0),y,z);r.previous.copy(r.pos);r.ground=y;r.vel.set(0,0,0);r.vy=0;r.grounded=true;r.yaw=yaw;r.platform=null;crew.begin(b);
  return Object.assign(b,{hp:200,life:'s'+b.id+(++order),dead:0,yaw,pitch:0,wait:mode==='pit'?.6+random()*3+(b.outs?0:b.i*.8):1,target:null,seen:0,cool:.4,think:0,strafe:random()<.5?-1:1,flip:0,main:[0,1,2,0,2,1][(b.i+(b.outs||0))%6],side:[3,4,5,4][(b.i+(b.outs||0))%4],gun:0,clip:20,shot:null,hurtBy:null,hurtAt:-9,built:0,stuck:0,boxAt:0,through:null,reload:0,mark:r.pos.clone(),markAt:clock,goal:null,jump:false});
 }
 function harm(b,amount,by){
  if(b.dead||field.safe(b.body.pos))return;
  b.hp=max(0,b.hp-amount);b.hurtBy=by;b.hurtAt=clock;if(b.target!==by&&random()<.7){b.target=by;b.seen=.15}
  if(b.hp>0)return;
  b.dead=clock+(mode==='pit'?3.5:2.6);b.outs=(b.outs||0)+1;
  if(by===me.id)ears.events?.({ko:true,bot:true,to:room.slot,from:b.id,at:db.now()},'ko'+(++shots));else if(bots.has(by)){const k=bots.get(by);k.kills++;k.hp=min(200,k.hp+50)}
  for(const o of bots.values())if(o.target===b.id)o.target=null;
 }
 // Anyone who may be shot at: id, where, whether they are up.
 const where=id=>id===me.id?(me.hp>0&&me.life?runner.pos:null):bots.get(id)&&!bots.get(id).dead?bots.get(id).body.pos:null;
 const crew=mason(builds,{now:()=>clock,put,show:(b,d)=>builds.receive(d)});
 const eye={x:0,y:0,z:0},goal={x:0,y:0,z:0},dir={x:0,y:0,z:0};
 function sight(from,to){
  Object.assign(eye,{x:from.x,y:from.y+EYE,z:from.z});Object.assign(goal,{x:to.x,y:to.y+.95,z:to.z});
  const dx=goal.x-eye.x,dy=goal.y-eye.y,dz=goal.z-eye.z,d=hypot(dx,dy,dz)||1;Object.assign(dir,{x:dx/d,y:dy/d,z:dz/d});
  if(field.trace(from.clone().setY(eye.y),runner.pos.clone().set(dir.x,dir.y,dir.z),d-.3))return {land:true};
  return {piece:builds.count?builds.between(eye,goal):null};
 }
 const open=v=>!v.land&&!v.piece;
 function pick(b){
  let best=null,score=Infinity;const p=b.body.pos,busy=new Map();
  for(const o of bots.values())if(o!==b&&!o.dead&&o.target)busy.set(o.target,(busy.get(o.target)||0)+1);
  for(const id of [me.id,...bots.keys()]){
   if(id===b.id)continue;const q=where(id);if(!q||field.safe(q))continue;
   // Give a new arrival a moment to find a gun.
   if(id===me.id&&(clock-me.since<2.5||!me.armed&&clock-me.since<14))continue;
   // Two on one is enough, unless they are close or have just hit this one.
   const others=busy.get(id)||0,stung=id===b.hurtBy&&clock-b.hurtAt<4,far=p.distanceTo(q);if(others>1&&far>12&&!stung)continue;
   const s=far-(id===b.target?9:0)-(stung?16:0)+others*14-(200-(id===me.id?me.hp:bots.get(id).hp))*.05+(id!==b.target&&bots.size>1&&!open(sight(p,q))?12:0);
   if(s<score){score=s;best=id}
  }
  return score<(mode==='pit'?95:150)?best:null;
 }
 // --- building
 function put(b,d){
  const {type,x,y,z}=d;d.dx=round(sin(d.dir*PI/2));d.dz=round(cos(d.dir*PI/2));
  if(y<0||(type===2||type===3)&&builds.has({...d,type:5-type})||builds.forbidden?.(d)||abs(x)>field.limit-2||abs(z)>field.limit-2)return false;
  // Never on top of someone.
  if(type===2)for(const id of [me.id,...bots.keys()]){const q=id!==b.id&&where(id);if(q&&abs(q.x-x)<2.3&&abs(q.z-z)<2.3&&abs(q.y-y)<H)return false}
  d.by=b.id;builds.receive(d);laid.push(d);
  while(laid.length>(mode==='pit'?130:80))builds.receive({...laid.shift(),removed:true});
  return true;
 }
 // What to build next, decided a few times a second.
 function scheme(b,q,d,up){
  const p=b.body.pos,h=where(b.hurtBy)||q,hurt=clock-b.hurtAt<.5,to=v=>atan2(v.x-p.x,v.z-p.z);
  if(!b.body.grounded||clock<b.built)return;
  // Nearly down: close all four sides and patch up. Otherwise block the shots,
  // and most of the time climb over the top of them.
  if(hurt&&b.hp<95&&d>3&&clock>b.boxAt&&random()<.35+b.skill*.5){crew.box(b,p,to(h));b.boxAt=clock+11;b.built=clock+1.5}
  else if(crew.busy(b))return;
  else if(hurt&&random()<.25+b.skill*.5){if(d>8&&random()<.6)crew.rush(b,p,to(h),1+(random()*2|0));else crew.cover(b,p,to(h));b.built=clock+1.6-b.skill*.8}
  // Reloading in the open is asking for it.
  else if(b.reload>clock&&d>5&&d<45&&open(b.view||{})&&random()<b.skill*.4){crew.cover(b,p,to(q));b.built=clock+1.8}
  // Never stay below somebody.
  else if(up>2.2&&d<26&&d>2.5){crew.rush(b,p,to(q),min(4,Math.ceil(up/H)));b.built=clock+1}
  // Push whoever hides, or simply take the high ground.
  else if(d>9&&d<48&&random()<(b.view?.piece?.05:.025)+b.skill*.04){crew.rush(b,p,to(q),1+(random()*3|0));b.built=clock+2.5-b.skill}
 }
 // --- one step of thinking and moving
 const facade={active:false,editing:null,resolve:(r,before)=>builds.resolve(r,before)};
 function step(b,dt){
  if(b.dead){if(clock>b.dead)born(b);return}
  const r=b.body,p=r.pos,input={x:0,z:0,yaw:b.yaw,fast:false,slow:false,low:false,jump:false,allowSlide:false};
  let way=null;const above=mode==='pit'&&p.y>LEDGE-3;
  b.cool-=dt;
  if(b.wait>0){b.wait-=dt}
  else if(above){
   // Straight over the edge.
   const a=atan2(-p.x,-p.z);b.yaw+=turn(b.yaw,a)*min(1,dt*7);input.z=1;input.fast=true;
  }else{
   if((b.think-=dt)<=0){
    b.think=.1+random()*.06;const was=b.target;b.target=pick(b);if(b.target!==was)b.seen=0;
    const q=b.target&&where(b.target);b.view=q?sight(p,q):null;
    if(q&&!field.safe(q))scheme(b,q,p.distanceTo(q),q.y-p.y);
    // Behind an own wall: cut a window and shoot through it.
    if(q&&b.view.piece&&(b.hand.plan?.kind!=='box'||b.hp>110)&&b.hand.plan?.kind!=='rush'&&random()<.12+b.skill*.3){
     if(crew.peek(b,b.view.piece,{x:p.x,y:p.y+EYE,z:p.z},{x:q.x,y:q.y+.95,z:q.z}))b.view=sight(p,q);
    }
   }
   way=crew.work(b,p,r.grounded);
   const q=b.target&&where(b.target);
   if(q&&!field.safe(q)){
    const dx=q.x-p.x,dz=q.z-p.z,d=hypot(dx,dz),up=q.y-p.y,a=atan2(dx,dz),open=b.view&&!b.view.land&&!b.view.piece;
    b.yaw+=turn(b.yaw,a)*min(1,dt*(5+b.skill*7));b.pitch+=(-atan2(up,max(1,d))-b.pitch)*min(1,dt*8);
    // Shotgun up close, rifle at range, with a short pause to swap.
    const gun=d<(b.gun===b.side?11:8)?b.side:b.main;if(gun!==b.gun){b.gun=gun;b.clip=gun===b.side?5:22;b.cool=max(b.cool,.35)}
    if(clock>b.flip){b.strafe=-b.strafe;b.flip=clock+.45+random()*1.1;if(random()<.22+b.skill*.25&&d<22)input.jump=true}
    const ideal=b.gun===b.side?4.5:b.hp<70?22:13,push=open?clamp((d-ideal)/4,-.8,1):1;
    input.z=push;input.x=b.strafe*(d>30?.25:open?.85:.45);input.fast=d>26||!open&&d>9;
    if(open||b.view?.piece)b.seen+=dt;else b.seen=max(0,b.seen-dt);
    shoot(b,q,d,a,open);
   }else{
    // Nobody around: patrol the floor.
    if(!b.goal||hypot(b.goal.x-p.x,b.goal.z-p.z)<3||clock>b.goalTill){b.goalTill=clock+9;const s=mode==='pit'?44:26;do b.goal={x:(random()*2-1)*s,z:(random()*2-1)*s};while(mode==='pit'&&!inHole(b.goal.x,b.goal.z,3))}
    const a=atan2(b.goal.x-p.x,b.goal.z-p.z);b.yaw+=turn(b.yaw,a)*min(1,dt*5);b.pitch*=.95;input.z=.9;
   }
   if(way){
    // Following a build: straight up the stairs, or keep to the middle of the box.
    const dx=way.x-p.x,dz=way.z-p.z,d=hypot(dx,dz),k=way.hold?(d>.45?min(.8,d*.7):0):1,wx=d?dx/d*k:0,wz=d?dz/d*k:0;
    input.z=wx*sin(b.yaw)+wz*cos(b.yaw);input.x=wx*cos(b.yaw)-wz*sin(b.yaw);input.fast=!!way.run;input.jump=false;b.through=null;
    if(b.hand.plan?.kind==='box'&&clock-b.hurtAt>1)b.hp=min(150,b.hp+dt*24);
   }else if(r.grounded&&builds.count){
    // An own wall in the way: edit a door, walk through, and it shuts behind.
    const wx=input.z*sin(b.yaw)+input.x*cos(b.yaw),wz=input.z*cos(b.yaw)-input.x*sin(b.yaw),n=hypot(wx,wz);
    if(!b.through&&n>.3){
     const from={x:p.x,y:p.y+.8,z:p.z},to={x:p.x+wx/n*1.1,y:p.y+.8,z:p.z+wz/n*1.1},piece=builds.between(from,to),spot=piece&&crew.mine(b,piece)&&crew.door(b,piece,from,to);
     if(spot){const s=hypot(spot.x-p.x,spot.z-p.z)||1,[nx,nz]=piece.dx?[Math.sign(piece.x-p.x)||1,0]:[0,Math.sign(piece.z-p.z)||1];b.through={x:spot.x,z:spot.z,nx,nz,till:clock+1.1}}
    }
    if(b.through){
     const g=b.through,past=(p.x-g.x)*g.nx+(p.z-g.z)*g.nz,side=abs((p.x-g.x)*g.nz)+abs((p.z-g.z)*g.nx);
     if(past>.8||clock>g.till)b.through=null;
     else{const lead=side>.3&&past>-.9?-.7:1,tx=g.x+g.nx*lead-p.x,tz=g.z+g.nz*lead-p.z,s=hypot(tx,tz)||1;input.z=(tx*sin(b.yaw)+tz*cos(b.yaw))/s;input.x=(tx*cos(b.yaw)-tz*sin(b.yaw))/s;input.jump=false}
    }
   }
   if(b.hp<200&&clock-b.hurtAt>7)b.hp=min(200,b.hp+dt*14);
  }
  // Not getting anywhere: hop, go round, then break through.
  if(clock-b.markAt>.7){
   const moved=hypot(p.x-b.mark.x,p.z-b.mark.z);b.mark.copy(p);b.markAt=clock;
   if(hypot(input.x,input.z)>.5&&!way?.hold&&moved<.8){if(way)crew.stop(b,1.2);b.stuck++;b.strafe=-b.strafe;b.flip=clock+1;b.goal=null;if(b.stuck>1)smash(b)}else b.stuck=0;
  }
  if(b.stuck&&r.grounded&&!b.through){input.jump=true;input.x=b.strafe}
  input.yaw=b.yaw;r.aimPitch=b.pitch;r.step(dt,input,facade);field.constrain(r);
  // Safety net, should anything ever push a bot out of the world.
  if(!(p.y>-2)||!Number.isFinite(p.x+p.z))born(b);
 }
 function smash(b){
  const p=b.body.pos,piece=builds.count&&builds.between({x:p.x,y:p.y+.8,z:p.z},{x:p.x+sin(b.yaw)*2.4,y:p.y+.8,z:p.z+cos(b.yaw)*2.4});
  if(piece)builds.harm(piece,60,p);
 }
 function shoot(b,q,d,a,open){
  // Healing up behind closed walls comes first.
  if(b.hand.plan?.kind==='box'&&b.hp<110&&!open)return;
  if(b.cool>0||b.seen<.5-b.skill*.32||abs(turn(b.yaw,a))>.2||d>min(85,guns[b.gun].reach))return;
  // Look again right before every shot: a wall may have gone up since.
  b.view=sight(b.body.pos,q);if(b.view.land)return;open=!b.view.piece;
  const item=items[b.gun],close=b.gun===b.side;
  if(b.clip--<=0){b.clip=close?5:22;b.cool=1.4+random()*.5;b.reload=clock+b.cool;return}
  // Bursts with small breaks, like a person tapping the trigger.
  b.cool=item.delay*(close?1.15:1.5)+(random()<.14?.35:0);
  const piece=b.view?.piece;if(!open&&!piece)return;
  const speed=b.target===me.id?runner.speed:bots.get(b.target).body.speed,steady=min(.12,b.seen*.05),odds=clamp((close?.44:.23)+b.skill*.28+steady-d/(close?46:230)-speed*.01,.06,.72),hit=open&&random()<odds,p=b.body.pos;
  const side=hit?random()*.3-.15:(random()<.5?-1:1)*(.45+random()*(.6+d*.03)),end=[q.x+cos(a)*side,q.y+(hit?1:.5+random()*1.3),q.z-sin(a)*side];
  // Whatever build the bullet meets first stops it and takes the damage.
  const from={x:p.x,y:p.y+EYE,z:p.z},found={at:1};if(piece){end[0]=q.x;end[1]=q.y+.95;end[2]=q.z}
  const wall=builds.count&&builds.between(from,{x:end[0],y:end[1],z:end[2]},found);
  if(wall){['x','y','z'].forEach((k,i)=>end[i]=from[k]+(end[i]-from[k])*found.at);builds.harm(wall,item.damage*.55,p)}
  b.shot=[db.now(),p.x+sin(b.yaw)*.6,p.y+EYE,p.z+cos(b.yaw)*.6,...end].map((n,i)=>i?round(n*100)/100:n);
  const amount=max(1,round(item.damage*(close?.55:.62)*falloff(b.gun,d)));
  if(!hit||wall)return;
  if(b.target===me.id){
   ears.events?.({to:room.slot,from:b.id,life:me.life,amount:min(150,amount),at:db.now()},'hit'+(++shots));
   me.hp-=amount;if(me.hp<=0){b.kills++;b.target=null}
  }else harm(bots.get(b.target),amount,b.id);
 }
 function speak(){
  const at=db.now(),out={},two=n=>round(n*100)/100;
  for(const b of bots.values()){
   const r=b.body,p=r.pos,fresh=b.shot&&at-b.shot[0]<350?b.shot:null;
   out[b.id]={at,j:JSON.stringify([two(p.x),two(p.y),two(p.z),two(r.yaw),two(r.run),two(r.duck),0,b.dead?0:round(b.hp),b.life,...b.look,b.gun,two(b.pitch),b.seen>.1?1:0,fresh,[r.stride,r.frequency,r.gaitSpeed,r.stepX,r.stepZ,r.strafe,r.backpedal,r.gaitYaw,r.air,r.lift,r.vy,r.lean,r.phase,0].map(two)])};
  }
  ears.pos?.(out);
 }
 return {room:{...room,db},bots,looks:()=>[...new Set(looks.flat())].filter(id=>id!=='none'),guns:()=>[...new Set([0,1,2,3,4,5])],get active(){return bots.size>0},set on(v){on=v},
  update(dt){
   if(!bots.size||!on)return;
   debt=min(debt+dt,.1);
   while(debt>=TICK){debt-=TICK;clock+=TICK;for(const b of bots.values())step(b,TICK)}
   if(clock-sent>.08){sent=clock;speak()}
  },
  // Builds were wiped, so there is nothing of ours left to clean up.
  forget(){laid=[]}};
}
