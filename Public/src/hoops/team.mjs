// Nova Hoops team games (2v2 – 5v5) on a park court. Half-court streetball: first to 15, 2s and 3s,
// check ball after a make, take it back after a steal or defensive rebound.
// The "authority" (the first real player in the game) runs the ball, the bots and the score; every real player
// moves their own player and sends their shots; everyone else just draws what the authority sends.
import * as THREE from '/vendor/three/three.module.min.js';
import {COURT,RIM_X,swishNet} from './arena.mjs?v=5';
import {stepBall,launchVelocity,rimCenter,BALL_R} from './ball.mjs?v=3';
import {heard,follow} from './smooth.mjs?v=1';
import {createPlayer,lookFor,pickAnim,localVel} from './player.mjs?v=28';

const TO=15,GREEN=[.8,.92],FILL_S=.6;
const COLORS=[0x6d4cff,0xff7a2f];
const SPOTS=[[RIM_X-7.6,0],[RIM_X-6.4,-4.6],[RIM_X-6.4,4.6],[RIM_X-1.6,-6.6],[RIM_X-1.6,6.6]];   // top, wings, corners
const ease01=k=>k<0?0:k>1?1:k*k*(3-2*k);
const d2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const toRim=p=>Math.hypot(p.x-RIM_X,p.z);

export function createTeamGame(o){
 const {court,ball,keys,S,camera,camPos,look,sfx,callout,fwd,right,net,difficulty=1,onEnd}=o;
 const camFoc=new THREE.Vector3(1e9,0,0);
 const n=court.size,G={score:[0,0],off:0,holder:null,lastHolder:null,clear:true,shooter:null,shotPts:2,shotValid:true,scored:true,shotAt:0,lastTouch:0,over:false,pass:null,hold:0,checkAt:0};
 const now=()=>performance.now();
 // ---- team colours: my team wears my jersey; the other team gets a colour that stands apart from it ----
 const myIdx=net.spots.indexOf(net.myId),myTeam=myIdx<0?-1:(myIdx<n?0:1),myJersey=o.myLook?.jersey??null,myStyle=o.myLook?.jerseyStyle||'classic';
 const near=(a,b)=>{const A=new THREE.Color(a),B=new THREE.Color(b);return Math.hypot(A.r-B.r,A.g-B.g,A.b-B.b)<.42};
 const teamColor=t=>{if(myTeam<0||myJersey==null)return COLORS[t];if(t===myTeam)return myJersey;return [COLORS[t],...COLORS,0x2fd17a,0xf2f2f5,0x1a1b22].find(c=>!near(c,myJersey))};
 const cssCol=c=>'#'+new THREE.Color(c).getHexString();
 // ---- actors: slots 0..n-1 are team 0, n..2n-1 team 1 ----
 const actors=[];for(let i=0;i<n*2;i++){const team=i<n?0:1,id=net.spots[i]||null;
  const real=id&&id!==net.myId?o.lookOf?.(id):null,look=id===net.myId&&o.myModel?null:{...lookFor(id||('bot'+i+court.id+Math.random())),...(real||{}),jersey:teamColor(team),...(team===myTeam?{jerseyStyle:myStyle}:real?{}:{jerseyStyle:'classic'}),number:real?.number??[1,3,7,11,23,0,2,8,13,30][i]},model=look?createPlayer(court.group,look):o.myModel;court.group.add(model.group);
  actors.push({i,team,id,me:id===net.myId,bot:!id,model,look,pos:new THREE.Vector3(),vel:new THREE.Vector3(),facing:0,jumpT:-1,jumpY:0,kind:null,releasedAt:null,dribble:Math.random(),anim:'idle',stun:0,ai:{},target:null,hand:'R'})}
 const me=actors.find(a=>a.me);
 // a TEAMMATE tag over everyone on my team, in my team colour, and a ring of the same colour under them
 const tagTex=myTeam<0?null:(()=>{const c=document.createElement('canvas');c.width=512;c.height=160;const g=c.getContext('2d'),col=cssCol(teamColor(myTeam));
  const pill=(x,y,w,h,r)=>{g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()};
  g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=14;g.shadowOffsetY=4;g.fillStyle='rgba(12,13,18,.9)';pill(36,14,440,96,22);g.fill();g.shadowColor='transparent';
  g.fillStyle=col;pill(36,14,24,96,12);g.fill();g.strokeStyle=col;g.lineWidth=4;pill(36,14,440,96,22);g.stroke();
  g.beginPath();g.moveTo(236,108);g.lineTo(276,108);g.lineTo(256,142);g.closePath();g.fill();
  g.fillStyle='#fff';g.font='italic 800 60px "Barlow Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('TEAMMATE',268,64);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t})();
 const tagMat=tagTex&&new THREE.SpriteMaterial({map:tagTex,transparent:true,depthTest:false,depthWrite:false});
 for(const a of actors){if(a.me||a.team!==myTeam||!tagMat)continue;const sp=new THREE.Sprite(tagMat);sp.scale.set(1.25,.39,1);sp.renderOrder=20;sp.position.y=2.55;const ph=a.i*1.3;sp.onBeforeRender=()=>{sp.position.y=2.55+Math.sin(performance.now()/380+ph)*.05};a.model.group.add(sp);a.tag=sp;
  a.mRing=new THREE.Mesh(new THREE.RingGeometry(.4,.48,32),new THREE.MeshBasicMaterial({color:teamColor(myTeam),transparent:true,opacity:.75,depthWrite:false}));a.mRing.rotation.x=-Math.PI/2;court.group.add(a.mRing)}
 {const you=document.getElementById('hp-you')?.parentElement,opp=document.getElementById('hp-opp-box');if(myTeam>=0&&you&&opp){const g=c=>{const C=new THREE.Color(c),L=C.clone().lerp(new THREE.Color(0xffffff),.18);return 'linear-gradient(180deg,#'+L.getHexString()+',#'+C.getHexString()+')'};you.style.background=g(teamColor(myTeam));opp.style.background=g(teamColor(1-myTeam))}}
const mates=a=>actors.filter(b=>b.team===a.team&&b!==a),foes=a=>actors.filter(b=>b.team!==a.team);
 const isAuth=net.authority;
 // ---- placement for a check ball: offense on the perimeter spots, defense between them and the rim ----
 function setup(off){G.off=off;G.clear=true;G.scored=true;G.pass=null;G.rs=(G.rs||0)+1;for(const a of actors){a.jumpT=-1;a.jumpY=0;a.kind=null;a.path=null;a.released=false;a.releasedAt=null;a.move=null;a.stun=0;if(a.ai)a.ai.plan=null}const O=actors.filter(a=>a.team===off),D=actors.filter(a=>a.team!==off);
  O.forEach((a,k)=>{a.pos.set(...SPOTS[k%5].slice(0,1),0);a.pos.set(SPOTS[k%5][0],0,SPOTS[k%5][1]);a.facing=0;a.vel.set(0,0,0)});
  D.forEach((a,k)=>{const m=O[k%O.length].pos;a.pos.set(m.x+(RIM_X-m.x)*.18,0,m.z*.82);a.facing=Math.PI;a.vel.set(0,0,0)});
  give(O[0]);G.lastHolder=O[0];ball.held=true}
 function give(a){G.holder=a;G.lastHolder=a;ball.held=true;ball.vel.set(0,0,0);G.pass=null;G.hold=0}
 // ---- local input / bots produce a desired velocity per actor ----
 const meter={on:false,start:0};
 function myWant(){const inX=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),inZ=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
  const w=fwd().multiplyScalar(inZ).add(right().multiplyScalar(inX));if(w.lengthSq()>1)w.normalize();return w.multiplyScalar(keys.has('ShiftLeft')||keys.has('ShiftRight')?6.6:4.3)}
 function moveActor(a,want,dt){if(a.stun>0){a.stun-=dt;want.multiplyScalar(.15)}
  if(a.move){a.moveT+=dt;const k=Math.min(1,a.moveT/.32);a.vel.copy(a.burst).multiplyScalar(Math.sqrt(1-k));if(k>=1)a.move=null}
  else if(a.jumpT<0)a.vel.lerp(want,1-Math.exp(-dt*(want.lengthSq()?9:12)));else if(!a.path)a.vel.set(0,0,0);
  a.pos.addScaledVector(a.vel,dt);
  for(const b of actors){if(b===a)continue;const dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z,dd=Math.hypot(dx,dz);if(dd<.7&&dd>1e-4){a.pos.x+=dx/dd*(.7-dd)*.5;a.pos.z+=dz/dd*(.7-dd)*.5}}
  const bd=court.bounds;a.pos.x=Math.max(bd.minX,Math.min(bd.maxX,a.pos.x));a.pos.z=Math.max(bd.minZ,Math.min(bd.maxZ,a.pos.z));
  const sp=Math.hypot(a.vel.x,a.vel.z);if(a.jumpT<0&&!a.move){let tf=null;if(sp>.4)tf=Math.atan2(-a.vel.z,a.vel.x);else if(G.holder&&G.holder.team!==a.team)tf=Math.atan2(-(G.holder.pos.z-a.pos.z),G.holder.pos.x-a.pos.x);
   if(tf!==null){let d=tf-a.facing;d=Math.atan2(Math.sin(d),Math.cos(d));a.facing+=d*Math.min(1,dt*11)}}
  stepJump(a,dt);const has=G.holder===a&&ball.held;
  a.anim=pickAnim(a,has,sp,now());a.dribble=(a.dribble+dt*(sp>4.5?2.6:2))%1;return sp}
 // ---- jumps: jumper, layup/dunk flight, contest ----
 function stepJump(a,dt){if(a.jumpT<0)return;a.jumpT+=dt;const k=a.kind,jt=a.jumpT;
  if(k==='layup'||k==='dunk'){const T=k==='layup'?.88:1.14,C=k==='layup'?.72:.55;a.pos.lerpVectors(a.path.from,a.path.to,ease01(Math.min(1,jt/C)));
   a.jumpY=k==='layup'?Math.max(0,Math.sin(Math.min(1,Math.max(0,jt-.08)/.8)*Math.PI))*.78:jt<.15?0:jt<C?Math.sin((jt-.15)/(C-.15)*Math.PI/2)*1.02:jt<.92?1.02-(jt-C)*.2:Math.max(0,.95*(1-(jt-.92)/.2));
   if(!a.released&&jt>=(k==='layup'?.42:C)){a.released=true;if(a.me||(a.bot&&isAuth))finishDrive(a)}if(jt>=T){a.jumpT=-1;a.jumpY=0;a.kind=null;a.path=null}return}
  const T=k==='shot'?.9:.7;a.jumpY=Math.max(0,Math.sin(Math.min(1,jt/T)*Math.PI))*(k==='shot'?.55:.7);
  if(k==='shot'&&a.bot&&isAuth&&!a.released&&jt>=.5){a.released=true;a.releasedAt=.5;release(a,Math.random()<.2+.25*difficulty?.86:.55+Math.random()*.2)}
  if(jt>=T){a.jumpT=-1;a.jumpY=0;a.kind=null}}
 function contestOf(a){let c=1;for(const d of foes(a)){const dd=d2(d.pos,a.pos);if(toRim(d.pos)<toRim(a.pos)+.3){if(dd<1.2)c=Math.min(c,d.jumpY>.15?.5:.7);else if(dd<1.9)c=Math.min(c,.85)}}return c}
 // a shot leaves the hand: the shooter's machine decides make/miss and the launch, the authority applies it
 function release(a,r){const inGreen=r>=GREEN[0]&&r<=GREEN[1],off=inGreen?0:r<GREEN[0]?GREEN[0]-r:r-GREEN[1],q=inGreen?1:Math.max(0,1-off/.35),d=toRim(a.pos),three=d>COURT.THREE+.05;
  const base=d<1.6?.92:d<4?.72:d<COURT.THREE?.58:d<9?.44:.18,ct=contestOf(a),make=Math.random()<(inGreen?Math.min(.96,base+.46):base*(.25+.6*q))*ct;
  if(a.me)callout((inGreen?'PERFECT RELEASE':off<.08?'Slightly '+(r<GREEN[0]?'early':'late'):'Very '+(r<GREEN[0]?'early':'late'))+(ct<1?' · contested':''),inGreen&&ct===1?'green':off<.08?'white':'red');
  const from=new THREE.Vector3();a.model.hand(from);court.group.worldToLocal(from);from.y=Math.max(from.y,2.3);const target=rimCenter.clone(),ang=Math.random()*Math.PI*2,m=make?Math.random()*.05:.2+Math.random()*.16;target.x+=Math.cos(ang)*m;target.z+=Math.sin(ang)*m;
  ship(a,from,launchVelocity(from,target,Math.min(1.45,.7+d*.075)),three?3:2,'jumper')}
 function startDrive(a,kind){const to=new THREE.Vector3(RIM_X-a.pos.x,0,-a.pos.z).normalize(),d=toRim(a.pos);a.kind=kind;a.jumpT=0;a.released=false;a.facing=Math.atan2(-to.z,to.x);
  a.path={from:a.pos.clone(),to:kind==='dunk'?new THREE.Vector3(RIM_X,0,0).addScaledVector(to,-.42):a.pos.clone().addScaledVector(to,Math.max(0,Math.min(d-.95,1.6))),dir:to}}
 function finishDrive(a){const ct=contestOf(a),from=new THREE.Vector3();a.model.hand(from);court.group.worldToLocal(from);const dir=a.path.dir;
  if(a.kind==='dunk'){if(ct<.6&&Math.random()<.45){ship(a,from,new THREE.Vector3(-dir.x*3,1.8,-dir.z*3),0,'stuff');return}const at=rimCenter.clone().addScaledVector(dir,-.05);at.y+=.26;ship(a,at,new THREE.Vector3(dir.x*.3,-5.5,dir.z*.3),2,'dunk');return}
  const make=Math.random()<.86*ct,target=rimCenter.clone();if(!make){const ang=Math.random()*Math.PI*2;target.x+=Math.cos(ang)*.24;target.z+=Math.sin(ang)*.24}from.y=Math.max(from.y,2.6);ship(a,from,launchVelocity(from,target,.5),2,'layup')}
 function ship(a,from,vel,pts,kind){if(isAuth)launch(a,from,vel,pts,kind);else{net.send({k:'launch',i:a.i,from:from.toArray(),vel:vel.toArray(),pts,kind});ball.held=false;G.holder=null;ball.pos.copy(from);ball.vel.copy(vel)}}
 function launch(a,from,vel,pts,kind){ball.pos.copy(from);ball.vel.copy(vel);ball.held=false;G.holder=null;G.shooter=a;G.shotPts=pts;G.kind=kind;G.scored=kind==='stuff';G.shotValid=G.clear;G.shotAt=now();G.lastTouch=now();G.pass=null;
  if(kind==='dunk'){swishNet(court.hoop.net,1.8);sfx.slam();say('SLAM DUNK!',a.team)}if(kind==='stuff')say('STUFFED!',1-a.team)}
 // ---- passing ----
 function passFrom(a,to){if(G.holder!==a||!to)return;const from=new THREE.Vector3();a.model.hand(from);court.group.worldToLocal(from);from.y=Math.max(1.2,from.y);
  const lead=to.pos.clone().addScaledVector(to.vel,.25);lead.y=1.3;const t=Math.max(.25,from.distanceTo(lead)/13);const vel=launchVelocity(from,lead,t);
  if(!isAuth){net.send({k:'pass',i:a.i,to:to.i,from:from.toArray(),vel:vel.toArray()});}
  a.facing=Math.atan2(-(lead.z-a.pos.z),lead.x-a.pos.x);to.act={name:'catch',until:now()+t*1000+250};a.act={name:'pass',until:now()+380};ball.pos.copy(from);ball.vel.copy(vel);ball.held=false;G.holder=null;G.pass={to,at:now()};G.lastTouch=now()-300;sfx.bounce(.25)}
 function bestPassTarget(a,dir){let best=null,score=-9;for(const m of mates(a)){const v=new THREE.Vector3(m.pos.x-a.pos.x,0,m.pos.z-a.pos.z),dist=v.length();v.normalize();const open=Math.min(...foes(a).map(f=>d2(f.pos,m.pos)));const calling=m.act&&m.act.name==='call'&&m.act.until>now()||/call/.test(m.anim||'');const s=(dir?v.dot(dir)*2:0)+open*.6-dist*.08+(calling?3:0);if(s>score){score=s;best=m}}return best}
 // ---- rules (authority) ----
 function say(text,goodTeam){const mine=me?me.team===goodTeam:true;callout(text,mine?'green':'red');net.broadcast({k:'co',text,team:goodTeam})}
 function rules(){const t=now();
  if(!ball.held&&!G.holder&&!G.over&&t-G.lastTouch>5500){let best=null,bd=1e9;for(const a of actors){const dd=d2(a.pos,ball.pos);if(dd<bd){bd=dd;best=a}}if(best){G.scored=true;G.clear=false;give(best);G.off=best.team;G.lastTouch=t;say('Ball back in play',best.team);return}}if(!ball.held&&t-G.lastTouch>350&&!G.over){const b=court.bounds,p=ball.pos;if(p.y<2.6&&(p.x<b.minX-.35||p.x>b.maxX+.35||Math.abs(p.z)>b.maxZ+.35)){G.scored=true;const lt=G.lastHolder?G.lastHolder.team:G.off;say('Out of bounds',1-lt);setup(1-lt);return}}
  if(!ball.held&&!G.scored&&t-G.shotAt<450&&G.shooter){for(const d of foes(G.shooter)){if(d.jumpY>.25){const hp=new THREE.Vector3(d.pos.x,2.45+d.jumpY,d.pos.z);if(hp.distanceTo(ball.pos)<.6){G.scored=true;ball.vel.set(-ball.vel.x*.35,-1.5,ball.vel.z*.4+(Math.random()-.5)*2);sfx.thwack();say('BLOCKED!',d.team);break}}}}
  if(!ball.held&&!G.scored&&ball.pos.y<.5&&t-G.shotAt>1600&&G.shooter)G.scored=true;
  if(!ball.held&&t-G.lastTouch>380&&!G.over){let best=null,bd=9;for(const a of actors){const dd=d2(ball.pos,a.pos);if(dd<.8&&ball.pos.y<1.9+a.jumpY&&dd<bd){bd=dd;best=a}}
   if(best){if(!G.scored&&G.shooter)G.scored=true;const keep=G.lastHolder&&best.team===G.lastHolder.team;if(!keep){G.clear=false;G.off=best.team;if(!G.pass)say(G.pass?'Picked off!':'Rebound · take it back',best.team)}else if(G.pass&&G.pass.to!==best&&best.team!==G.pass.to.team)say('Picked off!',best.team);best.act={name:G.pass&&G.pass.to===best?'catch':ball.pos.y<.9?'scoop':'grab',until:now()+380};give(best);G.off=best.team}}
  if(G.holder&&!G.clear&&toRim(G.holder.pos)>COURT.THREE+.15){G.clear=true}
  if(G.holder)G.hold+=1/60}
 function scored(){G.scored=true;swishNet(court.hoop.net,1);const a=G.shooter;if(!G.shotValid){say('No basket · take it back',1-a.team);setTimeout(()=>{if(!G.over)setup(1-a.team)},1200);return}
  G.score[a.team]+=G.shotPts;const fin=G.score[a.team]>=TO?G.score[a.team]+'–'+G.score[1-a.team]:null;if(a.me)o.onMake?.(G.kind,G.shotPts,fin);else if(a.id){const ids=fin?null:o.pickFx?.(a.id,G.kind,G.shotPts);net.broadcast({k:'made',i:a.i,kd:G.kind,pd:G.shotPts,w:fin,ids})}say(G.kind==='dunk'?'SLAM DUNK! +2':G.kind==='layup'?'LAYUP +2':G.shotPts===3?'THREE! +3':'BUCKET! +2',a.team);sfx.cheer(G.shotPts===3?1.3:1);
  if(G.score[a.team]>=TO){G.over=true;net.broadcast({k:'end',score:G.score});end();return}setTimeout(()=>{if(!G.over)setup(1-a.team)},1300)}
 function end(){G.over=true;const mine=me?me.team:0,w=G.score[mine]>G.score[1-mine];sfx.buzzer();const $=id=>document.getElementById(id);$('hp-over').hidden=false;$('hp-over-title').textContent=w?'You win':'You lose';$('hp-over-score').textContent=G.score[mine]+' – '+G.score[1-mine];$('hp-over-note').textContent=isAuth?'':'The first player in the game starts the rematch.';onEnd?.(w)}
 // ---- bots ----
 const lv=difficulty;
 // bots: steer around players in the way, and get unstuck (sidestep; with the ball, shoot or pass)
 function botWant(a,dt){const w=botPlan(a,dt),ai=a.ai,sp=w.length();if(sp<.5||a.jumpT>=0||a.move){ai.stT=0;ai.stP=null;return w}
  for(const b of actors){if(b===a||b===ai.mark)continue;const tx=b.pos.x-a.pos.x,tz=b.pos.z-a.pos.z,td=Math.hypot(tx,tz);if(td>1.5||td<1e-3)continue;if((tx*w.x+tz*w.z)/(td*sp)>.6){const side=ai.side||(ai.side=Math.random()<.5?-1:1),f=sp*.7*(1.5-td);w.x+=-tz/td*side*f;w.z+=tx/td*side*f}}
  ai.stT=(ai.stT||0)+dt;if(!ai.stP)ai.stP=a.pos.clone();if(d2(a.pos,ai.stP)>.4){ai.stP.copy(a.pos);ai.stT=0}
  if(ai.stT>1.2){ai.stT=0;ai.side=-(ai.side||1);ai.unstick=now()+800;if(G.holder===a&&ball.held){if(G.clear&&toRim(a.pos)<8.2){a.kind='shot';a.jumpT=0;a.released=false;a.facing=Math.atan2(a.pos.z,RIM_X-a.pos.x);ai.plan=null}else{const m=bestPassTarget(a);if(m)passFrom(a,m)}}}
  if(ai.unstick>now()){const px=-w.z*ai.side,pz=w.x*ai.side;w.x=w.x*.35+px;w.z=w.z*.35+pz}
  return w}
 function botPlan(a,dt){const ai=a.ai,w=new THREE.Vector3(),go=(x,z,fast)=>{w.set(x-a.pos.x,0,z-a.pos.z);const dd=w.length();if(dd>.15)w.multiplyScalar(Math.min(1,dd/1.1)/dd*(fast?6.2:4.1)*(.85+.15*lv));else w.set(0,0,0)};
  if(a.jumpT>=0||a.move||G.over)return w;const hasBall=G.holder===a&&ball.held,ourBall=G.holder&&G.holder.team===a.team;
  if(!ball.held&&!G.holder){go(ball.pos.x+ball.vel.x*.25,ball.pos.z+ball.vel.z*.25,true);
   // only the two closest on each team chase it; the rest hold their spots
   const near=actors.filter(b=>b.team===a.team).sort((x,y)=>d2(x.pos,ball.pos)-d2(y.pos,ball.pos)).slice(0,2);if(!near.includes(a)){const k=actors.filter(b=>b.team===a.team).indexOf(a);go(SPOTS[k%5][0],SPOTS[k%5][1],false)}return w}
  if(hasBall){ai.t=(ai.t||0)+dt;const d=toRim(a.pos),guard=Math.min(...foes(a).map(f=>d2(f.pos,a.pos))),between=foes(a).some(f=>toRim(f.pos)<d&&d2(f.pos,a.pos)<1.6);
   if(!G.clear){const ang=Math.atan2(a.pos.z,a.pos.x-RIM_X),lim=Math.PI/2+.15,an=Math.abs(ang)<lim?Math.sign(ang||1)*lim:ang;go(RIM_X+Math.cos(an)*7.9,Math.sin(an)*7.9,true);return w}
   if(!ai.plan||ai.t>2.6){ai.plan=['drive','shoot','pass','pass'][Math.floor(Math.random()*4)];ai.t=0}
   if(ai.plan==='pass'||G.hold>5.5){const m=bestPassTarget(a);if(m&&ai.t>.6){passFrom(a,m);ai.plan=null;return w}}
   if(ai.plan==='drive'){if(d<3.4&&d>1&&!between&&Math.random()<.6){startDrive(a,'dunk');return w}if(d<2.8){startDrive(a,'layup');return w}go(RIM_X,0,!between);if(between&&Math.random()<dt*.8)ai.plan='shoot';return w}
   if(ai.plan==='shoot'||G.hold>7){if((guard>1.7||G.hold>7)&&d<8.2){a.kind='shot';a.jumpT=0;a.released=false;a.facing=Math.atan2(a.pos.z,RIM_X-a.pos.x);ai.plan=null;return w}if(Math.random()<dt*.6*lv){a.move='cross';a.moveT=0;const side=new THREE.Vector3(Math.sin(a.facing),0,Math.cos(a.facing));a.burst=side.multiplyScalar((Math.random()<.5?-1:1)*5);sfx.squeak(.3)}}
   return w}
  if(ourBall){// off the ball: hold a spot, sometimes cut to the rim; put a hand up when open
   if(!a.act||a.act.until<now()){const open=Math.min(...foes(a).map(f=>d2(f.pos,a.pos)));if(open>2.6&&Math.random()<dt*.25)a.act={name:'call',until:now()+900}}
   const k=actors.filter(b=>b.team===a.team&&b!==G.holder).indexOf(a)+1;ai.cut=(ai.cut||0)-dt;if(ai.cut<-4&&Math.random()<dt*.3)ai.cut=1.4;
   if(ai.cut>0)go(RIM_X-1.2,(k%2?1:-1)*1.2,true);else go(SPOTS[k%5][0],SPOTS[k%5][1],false);return w}
  // defense: guard your man, sag off when he doesn't have the ball, contest and reach
  const O=actors.filter(b=>b.team!==a.team),man=O[actors.filter(b=>b.team===a.team).indexOf(a)%O.length],onBall=G.holder===man;
  // on the ball: play close enough to reach, and squeeze up the longer the handler stands still
  if(onBall){ai.mark=man;const sp=Math.hypot(man.vel.x,man.vel.z);ai.still=sp<.9&&man.jumpT<0?(ai.still||0)+dt:0}else{ai.mark=null;ai.still=0}
  const press=onBall?Math.min(1,ai.still/1.2):0;
  const tr=new THREE.Vector3(RIM_X-man.pos.x,0,-man.pos.z).normalize(),gap=onBall?1.02+(1-lv)*.22-press*.28:2.2;
  if(onBall&&ai.lunge>now()){const hand=new THREE.Vector3(Math.sin(man.facing),0,Math.cos(man.facing)).multiplyScalar(man.hand==='L'?-.35:.35);go(man.pos.x+hand.x,man.pos.z+hand.z,true)}
  else go(man.pos.x+tr.x*gap,man.pos.z+tr.z*gap,d2(a.pos,man.pos)>2.5);
  if(onBall){const shooting=man.jumpT>=0&&['shot','layup','dunk'].includes(man.kind);if(shooting){if(ai.react==null){ai.react=(.4-.25*lv)*(.8+Math.random()*.4);ai.jump=Math.random()<.45+.4*lv&&d2(a.pos,man.pos)<2.3}}else ai.react=null;
   if(ai.react!=null){ai.react-=dt;if(ai.react<0&&ai.jump){ai.jump=false;a.kind='block';a.jumpT=0}}
   if(!shooting&&d2(a.pos,man.pos)<1.32&&Math.random()<dt*((.3+.55*lv)+press*(.5+.7*lv))){ai.lunge=now()+260;trySteal(a)}}
  return w}
 function trySteal(a){const h=G.holder;if(now()<(a.stealCd||0)||a.jumpT>=0)return;a.stealCd=now()+800;a.act={name:'steal',until:now()+420};a.stun=Math.max(a.stun||0,.22);if(!h||h.team===a.team||d2(a.pos,h.pos)>1.35||h.jumpT>=0)return;
  const dx=a.pos.x-h.pos.x,dz=a.pos.z-h.pos.z,d=Math.hypot(dx,dz)||1,c=Math.cos(h.facing),n=Math.sin(h.facing),front=(dx*c-dz*n)/d,side=(dx*n+dz*c)/d*(h.hand==='L'?-1:1),odds=Math.max(.06,.2+(side>.25?.14:0)+(front>.3?.08:0)-(h.move?.14:0)+(Math.hypot(h.vel.x,h.vel.z)<.9?.04:0)),roll=Math.random();
  if(roll<odds){G.clear=false;give(a);G.off=a.team;G.lastTouch=now();say('STOLEN!',a.team)}
  // tipped loose: the ball pops away and anyone can grab it
  else if(roll<odds+.12){const away=new THREE.Vector3(-dx,0,-dz).normalize();G.holder=null;ball.held=false;G.pass=null;ball.pos.set(h.pos.x+away.x*.5,.9,h.pos.z+away.z*.5);ball.vel.set(away.x*4+(Math.random()-.5)*2,2.5,away.z*4+(Math.random()-.5)*2);G.lastTouch=now()-200;say('Tipped!',a.team)}}
 // ---- keys for my player ----
 function key(code,down){if(!me||G.over)return;const has=G.holder===me&&ball.held;
  if(code==='Space'&&down){if(me.jumpT>=0)return;if(has){const d=toRim(me.pos),sp=Math.hypot(me.vel.x,me.vel.z),sprint=keys.has('ShiftLeft')||keys.has('ShiftRight');if(sprint&&sp>3&&d>1&&d<4.2){startDrive(me,'dunk');return}if(d<3.1&&(sp>1.5||d<2.1)){startDrive(me,'layup');return}
    me.kind='shot';me.jumpT=0;me.released=false;me.releasedAt=null;me.facing=Math.atan2(me.pos.z,RIM_X-me.pos.x);meter.on=true;meter.start=now();const m=document.getElementById('hp-meter');m.hidden=false;const g=m.querySelector('.hp-green');g.style.bottom=(GREEN[0]*100)+'%';g.style.height=((GREEN[1]-GREEN[0])*100)+'%'}
   else{me.kind='block';me.jumpT=0}}
  if(code==='Space'&&!down&&meter.on)releaseMine();
  if(code==='KeyE'&&down){if(has){passFrom(me,bestPassTarget(me,fwd()));}else if(G.holder&&G.holder.team!==me.team){if(isAuth)trySteal(me);else if(now()>(me.stealCd||0)){me.stealCd=now()+800;me.act={name:'steal',until:now()+420};me.stun=.22;net.send({k:'steal',i:me.i})}}else if(G.holder&&G.holder.team===me.team){if(isAuth)callFor(me);else{me.act={name:'call',until:now()+1100};net.send({k:'call',i:me.i})}}}
  if(code==='KeyQ'&&down&&has&&!me.move&&me.jumpT<0){me.move='cross';me.moveT=0;const side=new THREE.Vector3(Math.sin(me.facing),0,Math.cos(me.facing));me.burst=side.multiplyScalar((me.hand==='R'?-1:1)*5.2);me.hand=me.hand==='R'?'L':'R';sfx.squeak(.6)}}
 function releaseMine(){const r=Math.min(1,(now()-meter.start)/1000/FILL_S);meter.on=false;me.releasedAt=Math.max(0,me.jumpT);me.released=true;setTimeout(()=>{document.getElementById('hp-meter').hidden=true},300);release(me,r)}
 function callFor(a){a.act={name:'call',until:now()+1100};const h=G.holder;if(h&&h.bot&&h.team===a.team&&h.jumpT<0){h.ai.plan=null;setTimeout(()=>{if(G.holder===h&&h.jumpT<0&&!G.over)passFrom(h,a)},220)}}
 // ---- messages between players ----
 function onMsg(from,m){if(m.k==='p'){const a=actors[m.i];if(a&&!a.me&&a.id===from){a.net=m;heard(a.sm||(a.sm={}),m.x,m.z)}return}
  if(m.k==='co'){const mine=me?me.team===m.team:true;callout(m.text,mine?'green':'red');if(/DUNK/.test(m.text)){swishNet(court.hoop.net,1.8);sfx.slam()}else if(/BUCKET|THREE|LAYUP/.test(m.text)){swishNet(court.hoop.net,1);sfx.cheer(1)}return}
  if(m.k==='made'){if(actors[m.i]?.me)o.onMake?.(m.kd,m.pd,typeof m.w==='string'?m.w.slice(0,12):null,Array.isArray(m.ids)?m.ids:null);return}
  if(m.k==='end'){G.score=m.score;end();return}
  if(m.k==='s'&&!isAuth){G.score=m.sc;G.clear=m.c;const h=m.h>=0?actors[m.h]:null;G.holder=h;ball.held=!!h;if(!h){const p=new THREE.Vector3(m.b[0],m.b[1],m.b[2]);if(ball.pos.distanceTo(p)>1)ball.pos.copy(p);else ball.pos.lerp(p,.35);ball.vel.set(m.b[3],m.b[4],m.b[5])}
   const reset=m.rs!=null&&m.rs!==G.rs&&G.rs!=null;G.rs=m.rs??G.rs;
   for(const [i,x,z,f,jy,an,st,dr,hand] of m.a){const a=actors[i];if(a.me){if(reset){a.pos.set(x,0,z);a.facing=f;a.vel.set(0,0,0);a.jumpT=-1;a.jumpY=0;a.kind=null;a.path=null;a.released=false}continue}
    if(reset){a.pos.set(x,0,z);a.sm={};a.lastSt=-1}a.net={x,z,f,jy,a:an,st,d:dr,h:hand};heard(a.sm||(a.sm={}),x,z)}if(m.restart){document.getElementById('hp-over').hidden=true;G.over=false}return}
  if(!isAuth)return;if(m.k==='rematch'){if(G.over)rematch();return}const a=actors[m.i];if(!a||a.id!==from)return;
  if(m.k==='launch'&&G.holder===a)launch(a,new THREE.Vector3(...m.from),new THREE.Vector3(...m.vel),m.pts,m.kind);
  if(m.k==='pass'&&G.holder===a){ball.pos.fromArray(m.from);ball.vel.fromArray(m.vel);ball.held=false;G.holder=null;G.pass={to:actors[m.to],at:now()};G.lastTouch=now()-300}
  if(m.k==='steal')trySteal(a);if(m.k==='call')callFor(a)}
 // remote real players: follow what they send
 function followNet(a,dt){const t=a.net;if(!t)return 0;const k=1-Math.exp(-dt*12);const sp=follow(a.sm||(a.sm={}),a.pos,dt,.2);a.vel.set(a.sm.nvx||0,0,a.sm.nvz||0);let d=t.f-a.facing;d=Math.atan2(Math.sin(d),Math.cos(d));a.facing+=d*k;a.jumpY=t.jy;a.jumpT=(t.st??-1)<0?-1:(a.lastSt===t.st?a.jumpT+dt:t.st);a.lastSt=t.st;a.anim=t.a;a.dribble=t.d??a.dribble;a.hand=t.h||'R';return t.a?.includes('run')?Math.max(2,sp):0}
 // ---- per frame ----
 let netT=0;const tmp=new THREE.Vector3();
 function update(dt){const sp={};
  for(const a of actors){if(a.me)sp[a.i]=moveActor(a,myWant(),dt);else if(a.bot&&isAuth)sp[a.i]=moveActor(a,botWant(a,dt),dt);else if(!isAuth||!a.bot)sp[a.i]=followNet(a,dt)}
  if(meter.on){const v=(now()-meter.start)/1000/FILL_S,m=document.getElementById('hp-meter');m.querySelector('.hp-fill').style.height=Math.min(100,v*100)+'%';m.classList.toggle('good',v>=GREEN[0]&&v<=GREEN[1]);if(v>=1.08)releaseMine()}
  for(const a of actors){a.model.group.position.set(a.pos.x,a.jumpY,a.pos.z);a.model.group.rotation.y=a.facing;a.model.setState(a.anim);a.model.update(dt,sp[a.i]||0,{dribble:a.dribble,shotT:Math.max(0,a.jumpT),releasedAt:a.releasedAt,hand:a.hand,...localVel(a)})}
  // ball
  if(G.holder&&ball.held){const a=G.holder,h=new THREE.Vector3();a.model.hand(h,a.hand);court.group.worldToLocal(h);
   if(a.jumpT>=0){h.y+=.08;ball.place(h)}else{const side=new THREE.Vector3(Math.sin(a.facing),0,Math.cos(a.facing)),ahead=new THREE.Vector3(Math.cos(a.facing),0,-Math.sin(a.facing)),hs=a.hand==='L'?-1:1,s=sp[a.i]||0;
    const top=Math.max(.7,h.y-.06),y=BALL_R+(top-BALL_R)*Math.abs(Math.cos(a.dribble*Math.PI));ball.place(tmp.set(a.pos.x+side.x*.38*hs+ahead.x*(.28+s*.05),y,a.pos.z+side.z*.38*hs+ahead.z*(.28+s*.05)));
    if(a.me){const was=a.prevPh??a.dribble;if(was<.5&&a.dribble>=.5)sfx.bounce(.45);a.prevPh=a.dribble}}}
  else{const NS=dt>.034?6:4;for(let k=0;k<NS;k++){const vy=Math.abs(ball.vel.y),ev=stepBall(ball,dt/NS);if(ev==='score'&&isAuth&&!G.scored&&G.shooter)scored();if(ev==='floor')sfx.bounce(Math.min(1,vy/6)*.6);else if(ev==='rim')sfx.clank(.6);else if(ev==='board')sfx.board(.5);else if(ev==='score')sfx.swish(.8)}ball.place(ball.pos)}
  // rules run every frame (taking it back past the line and the shot clock count while someone holds the ball)
  if(isAuth)rules();
  // network
  netT+=dt;if(netT>.06){netT=0;if(me&&!isAuth)net.send({k:'p',i:me.i,x:+me.pos.x.toFixed(2),z:+me.pos.z.toFixed(2),f:+me.facing.toFixed(2),jy:+me.jumpY.toFixed(2),a:me.anim,st:me.jumpT>=0?+me.jumpT.toFixed(2):-1,d:+me.dribble.toFixed(2),h:me.hand});
   if(isAuth)net.broadcast({k:'s',a:actors.map(a=>[a.i,+a.pos.x.toFixed(2),+a.pos.z.toFixed(2),+a.facing.toFixed(2),+a.jumpY.toFixed(2),a.anim,a.jumpT>=0?+a.jumpT.toFixed(2):-1,+a.dribble.toFixed(2),a.hand]),h:G.holder?G.holder.i:-1,c:G.clear,sc:G.score,rs:G.rs||0,b:[ball.pos.x,ball.pos.y,ball.pos.z,ball.vel.x,ball.vel.y,ball.vel.z].map(v=>+v.toFixed(2))})}
  hud();
  // camera behind me
  // orbit follows the mouse instantly; only the followed player position is smoothed
  const focus=me||actors[0],up=Math.max(0,-S.pitch),bk=-6.2*(1-up*.45),cf=fwd();if((camFoc.x-focus.pos.x)**2+(camFoc.z-focus.pos.z)**2>144)camFoc.set(focus.pos.x,0,focus.pos.z);else{const a=1-Math.exp(-dt*14);camFoc.x+=(focus.pos.x-camFoc.x)*a;camFoc.z+=(focus.pos.z-camFoc.z)*a}camPos.set(camFoc.x+cf.x*bk,Math.max(.45,1.8+S.pitch*6),camFoc.z+cf.z*bk);camera.position.copy(camPos);
  look.set(camFoc.x,1.35+focus.jumpY*.5+up*10,camFoc.z).addScaledVector(cf,2.4+up*4);camera.lookAt(court.group.localToWorld(look.clone()));
  if(meter.on&&me){tmp.set(me.pos.x,2.1+me.jumpY,me.pos.z);court.group.localToWorld(tmp);tmp.project(camera);const m=document.getElementById('hp-meter');m.style.left=((tmp.x+1)/2*innerWidth+70)+'px';m.style.top=((1-tmp.y)/2*innerHeight)+'px'}
  // marker on my player so I can find myself in a crowd
  if(me&&!me.ring){me.ring=new THREE.Mesh(new THREE.RingGeometry(.42,.5,32),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8}));me.ring.rotation.x=-Math.PI/2;court.group.add(me.ring)}if(me)me.ring.position.set(me.pos.x,.03,me.pos.z);for(const a of actors)if(a.mRing)a.mRing.position.set(a.pos.x,.03,a.pos.z)}
 function hud(){const $=id=>document.getElementById(id),mine=me?me.team:0;$('hp-you').textContent=G.score[mine];$('hp-opp').textContent=G.score[1-mine];$('hp-you-label').textContent='YOUR TEAM';$('hp-opp-label').textContent=n+'V'+n;$('hp-clock').textContent='FIRST TO '+TO;
  const h=G.holder;$('hp-streak').textContent=G.over?'Game over':h?(h===me?'Your ball · E to pass':h.team===mine?'Your team':'Defense · E to steal'):'Loose ball';const poss=$('hp-poss');poss.hidden=!h||G.clear;poss.className='hp-poss warn';poss.textContent=h&&h.team===mine?'TAKE IT BACK past the 3-point line':'They have to take it back';court.sign.score(G.score[0],G.score[1],n+'V'+n)}
 function rematch(){if(!isAuth){net.send({k:'rematch'});return}G.score=[0,0];G.over=false;document.getElementById('hp-over').hidden=true;setup(0);net.broadcast({k:'s',a:[],h:G.holder.i,c:true,sc:G.score,b:[0,0,0,0,0,0],restart:true});callout('Game on · first to '+TO,'white');sfx.buzzer()}
 function dispose(){for(const a of actors){if(a.mRing){court.group.remove(a.mRing);a.mRing.geometry.dispose();a.mRing.material.dispose()}if(a.me)continue;court.group.remove(a.model.group)}if(me?.ring)court.group.remove(me.ring);tagMat?.dispose();tagTex?.dispose();
  const you=document.getElementById('hp-you')?.parentElement,opp=document.getElementById('hp-opp-box');if(you)you.style.background='';if(opp)opp.style.background=''}
 if(isAuth){setup(Math.random()<.5?0:1);callout(n+'V'+n+' · first to '+TO,'white');sfx.buzzer()}
 return {update,key,onMsg,rematch,dispose,me,actors,G}}
