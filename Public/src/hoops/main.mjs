// Nova Hoops: third-person basketball in Nova Park. Walk the park, step into a court's circle, play bots or real players.
// In 1v1 the host's game owns the ball, scoring and rules; each player moves their own player.
import * as THREE from '/vendor/three/three.module.min.js';
import {COURT,RIM_X,swishNet,tickNet} from './arena.mjs?v=5';
import {buildPark} from './park.mjs?v=45';
import {joinPark} from './net-park.mjs?v=47';
import {joinPark as joinFire,onlineReady} from './net-fire.mjs?v=5';
import {pickPark} from './park-picker.mjs?v=5';
import {BUNDLES} from './xmas-shop.mjs?v=2';
import {buildBundleSigns} from './bundle-signs.mjs?v=1';
import {heard,follow} from './smooth.mjs?v=1';
import {createTeamGame} from './team.mjs?v=38';
import {initMenu,SETTINGS,getFx,getFxMode,getDunkFx,ownerFxId,getFxColor,getAura,getFin} from './menu.mjs?v=140';
import {createFx,EFFECTS,DUNKS,AURAS,TIER_COLOR} from './fx.mjs?v=123';
import {buildLocker} from './locker.mjs?v=16';
import {openLocker,closeLocker,lockerOpen} from './locker-ui.mjs?v=119';
import {buildShop} from './shop3d.mjs?v=13';
import {openShop,closeShop,shopOpen} from './crates-ui.mjs?v=104';
import {createOwner} from './owner.mjs?v=108';
import {makeOwnerTag} from './owner-tag.mjs?v=1';
import {initUpdates} from './updates-log.mjs?v=3';
try{initUpdates()}catch(e){console.warn('updates',e)}
import {makeMusicTag,readNowPlaying,onNowPlayingChange,songData,cleanSong} from './music-tag.mjs?v=2';
import {recordResult,streak,makeStreakBadge,streakHud} from './streak.mjs?v=2';
import {initTrade} from './trade-ui.mjs?v=19';
import {startVote} from './mitt.mjs?v=1';
import {readPass,setTestKey,warmKey} from './trust.mjs?v=8';
import {wallet,fmt as fmtC} from './wallet.mjs?v=124';
import {buildCasino} from './casino3d.mjs?v=19';
import {openCasino,casinoView} from './casino-ui.mjs?v=132';
let TG=null;   // the team game being played (2v2 – 5v5)
import {createBall,stepBall,launchVelocity,rimCenter,BALL_R} from './ball.mjs?v=3';
import {createPlayer,lookFor,pickAnim,ANIM_RE,localVel} from './player.mjs?v=28';
import * as sfx from './audio.mjs?v=17';
import {tier,tierScale,bakeStatic,compactGroups,autoQuality,warmShaders,detailCuller,softwareGL,potatoMaterials,cheapenGloss} from './perf.mjs?v=16';
import {startPerfHud} from './perf-hud.mjs?v=7';
import {watchGfx} from './gfx-tip.mjs?v=1';

const $=id=>document.getElementById(id);
const debug=/[?&]debug/.test(location.search);
const canvas=$('hoops-canvas');
// weak computers (school laptops): no antialiasing, lower resolution, cheaper or no shadows (see perf.mjs)
const TIER=tier();let SHADOW_EVERY=1,shadowBase=1,shadowN=0,potatoOn=false,capLast=0,frameAvg=16;
// when the computer is already struggling, effects use fewer particles (1 at 60 FPS, down to 0.45 below 25 FPS)
const fxStrain=()=>{const cap=+SETTINGS.fpsCap||0,ok=cap?1000/cap+4:20;return frameAvg<=ok?1:Math.max(.45,1-(frameAvg-ok)/40)};
// shadow map size: smaller is cheaper every frame (a new size takes effect the next time the shadow is drawn)
const shadowSize=n=>{const sh=park?.sun?.shadow;if(!sh||sh.mapSize.x===n)return;sh.mapSize.set(n,n);sh.map?.dispose();sh.map=null};
const renderer=new THREE.WebGLRenderer({canvas,antialias:TIER==='high',powerPreference:'high-performance',preserveDrawingBuffer:debug});
renderer.setPixelRatio(Math.min(TIER==='high'?1.5:TIER==='medium'?1:.75,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
renderer.shadowMap.enabled=TIER!=='low';renderer.shadowMap.type=TIER==='high'?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(55,1,.1,700);
const park=buildPark(renderer,scene);
// the park never moves: merge its static pieces (fence posts, bleachers, benches, buildings, decorations...) into a
// few big meshes. Anything that moved while the park ran a few test ticks (the star, signs, searchlights) is left alone.
{const objs=[];scene.traverse(o=>objs.push(o));const hoops=[...park.courts,park.practice,park.arena].flatMap(c=>c?.hoop?[c.hoop.rim,c.hoop.net]:[]); // only the rim (it flexes on dunks) and the net (it swishes) move; poles and boards get merged
 const r=bakeStatic(scene,objs,{exclude:hoops,probe:()=>{let t=0;for(const f of [[0,0],[30,10],[-20,-5],[60,40]]){t+=1.37;park.tick(t,1/60,new THREE.Vector3(f[0],0,f[1]))}}});
 if(debug)console.log('baked',r);if(TIER!=='high')park.sun.shadow.mapSize.set(1024,1024)}
const ball=createBall(scene);let fxBusy=false;const culler=detailCuller(scene,camera);
// the ball and every hoop (rim, net, backboard) are always drawn, however far
ball.mesh.userData.noCull=1;if(ball.shadow)ball.shadow.userData.noCull=1;for(const c of [...park.courts,park.practice,park.arena])if(c?.hoop)for(const p of [c.hoop.group,c.hoop.rim,c.hoop.net])p.userData.noCull=1;setTimeout(()=>{try{warmShaders(renderer,scene,camera)}catch(e){console.warn('warm',e)}},2500);const preStrip=new Set();scene.traverse(o=>preStrip.add(o));const casino=buildCasino(scene,park,{createPlayer,lookFor});// the locker sits by the practice hoop on the way to the casino; previews play on that hoop
const locker=buildLocker(scene,park,{promos:shopPromos(),pos:[-59.4,12.2],rot:Math.PI/2,view:{pos:new THREE.Vector3(-50.5,5.5,-1.5),look:new THREE.Vector3(-74.5,2.6,12.9)}});ball.mesh.position.set(0,-5,0);ball.shadow.position.set(0,-5,0);
const shop=buildShop(scene,park,{pos:[-67.6,12.2],rot:Math.PI/2});
// A-frame signs for the bundles: one on the square where you arrive, one at the entrance to the Strip
buildBundleSigns(scene,park,[[3.2,8.6,Math.PI+.5],[-27.5,4.6,-Math.PI/2]],id=>[...EFFECTS,...DUNKS,...AURAS].find(r=>r[0]===id)?.[1]||({xmas:'Holiday Knit jersey',beard_santa:'Snow Beard'})[id]||id);
// the casino, shop, locker and billboards are built after the park was merged, so they drew piece by piece (500-1000
// draw calls on the west side). Merge their still pieces too, but never anything their code keeps a handle on to move,
// hide or swap later, and the materials those pieces use only merge with themselves (so colour and glow changes still show).
{const fresh=[],keep=[];scene.traverse(o=>{if(!preStrip.has(o))fresh.push(o)});
 const refs=(v,d)=>{if(!v||d>3)return;if(v.isObject3D){keep.push(v);return}if(Array.isArray(v)){for(const x of v)refs(x,d+1)}else if(typeof v==='object'&&v.constructor===Object)for(const x of Object.values(v))refs(x,d+1)};
 for(const o of fresh){refs(o.userData,0);if(o.userData.player)keep.push(o)}
 const lock=new Set();for(const k of keep)k.traverse(o=>{for(const m of [].concat(o.material||[]))lock.add(m)});
 const inner=new Set();casino.inner.traverse(o=>inner.add(o));const near=casino.group.position.clone();
 const probe=()=>{for(let i=1;i<=4;i++){const t=i*1.37;casino.tick(t,1/60,near);shop.tick(t,1/60);locker.tick(t,1/60)}};
 const r1=bakeStatic(scene,fresh.filter(o=>inner.has(o)),{exclude:keep,probe,into:casino.inner,lock}),r2=bakeStatic(scene,fresh.filter(o=>!inner.has(o)),{exclude:keep,probe,lock});
 // what's left on moving parts (chandelier crystals, spinning signs...): merge the pieces each moving group holds
 const r3=[casino.group,casino.inner,shop.group,locker.group].map(g=>compactGroups(g,{exclude:keep}));
 culler.markWorld(scene,[ball.mesh,ball.shadow]);
 if(debug)console.log('baked strip',r1,r2,r3)}
// the court a match is being played on (its group is the game's coordinate space)
let court=null;
const arena={get hoop(){return (court||park.courts[0]).hoop},board:{draw(a,b,c){court?.sign.score(a,b,c)}},react(){}};
// hand position in the court's own coordinates (models live inside the court group)
const handLocal=(model,out,which)=>{model.hand(out,which);if(court)court.group.worldToLocal(out);return out};
const clampCourt=p=>{const b=court?court.bounds:{minX:-COURT.L/2-.5,maxX:COURT.L/2+.3,minZ:-COURT.W/2-.8,maxZ:COURT.W/2+.8};p.x=Math.max(b.minX,Math.min(b.maxX,p.x));p.z=Math.max(b.minZ,Math.min(b.maxZ,p.z))};

// ---------- actors ----------
const actor=(model)=>({model,pos:new THREE.Vector3(),vel:new THREE.Vector3(),facing:0,jumpT:-1,jumpY:0,releasedAt:null,dribble:0,anim:'idle',shooting:false,target:null,hand:'R',move:null,moveT:0,moveDir:1,stun:0,burst:null,spinFrom:0,spaceUntil:0});
let me=null,opp=null;
const G={mode:null,role:'host',holder:'host',lastHolder:'host',score:{host:0,guest:0},clear:true,shooter:null,shotValid:true,shotPoints:2,scored:true,shotAt:0,lastTouch:0,over:false,made:0,att:0,streak:0,to:15,stealCd:0,link:null};
const other=id=>id==='host'?'guest':'host';
const actorFor=id=>id===G.role?me:opp;
const keys=new Set(),S={yaw:0,pitch:.22,meter:-1,meterStart:0};
const fwd=()=>new THREE.Vector3(Math.cos(S.yaw),0,Math.sin(S.yaw)),right=()=>new THREE.Vector3(-Math.sin(S.yaw),0,Math.cos(S.yaw));
const distToRim=p=>Math.hypot(p.x-RIM_X,p.z);
const now=()=>S.testClock??performance.now();
const auth=()=>G.mode!=='guest';
const multi=()=>G.mode==='host'||G.mode==='guest'||G.mode==='cpu';
const near=p=>Math.max(.15,Math.min(1,1.8/(1+camera.position.distanceTo(p)*.22)));

// ---------- input ----------
addEventListener('keydown',e=>{sfx.initAudio();if(document.querySelector('.cs,.cz')||document.body.classList.contains('ow-open'))return;if(e.code==='KeyI'&&!e.repeat&&G.mode){invite();return}if(e.code==='KeyM'&&!e.repeat){toggleMute();return}if(vote&&!e.repeat&&vote.key(e.code))return;if(e.code==='KeyC'&&!e.repeat){celebrate(true);return}if(e.code==='KeyH'&&!e.repeat){$('hp-help').hidden=!$('hp-help').hidden;return}
 if(!G.mode){if(!R.model||trade.isOpen)return;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(!e.repeat)roamKey(e.code);return}
 if(e.code==='Escape'){$('hp-pause').hidden?openPause():closePause();return}if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.repeat)return;keys.add(e.code);if(G.mode==='team'){TG?.key(e.code,true);return}
 if(e.code==='Space')press();if(e.code==='KeyE'){if(G.holder===G.role&&ball.held)doMove('spin');else steal()}if(e.code==='KeyQ')doMove('cross');if(e.code==='KeyF')doMove('stepback');if(e.code==='KeyR'&&G.mode==='solo')giveTo(G.role,true);if(e.code==='KeyH')$('hp-help').hidden=!$('hp-help').hidden});
addEventListener('keyup',e=>{keys.delete(e.code);if(G.mode==='team'){TG?.key(e.code,false);return}if(e.code==='Space')releaseShot()});
addEventListener('blur',()=>keys.clear());
canvas.addEventListener('click',()=>{if(document.body.classList.contains('in-park')&&$('hp-pause').hidden&&!document.pointerLockElement)lockMouse()});
// raw input (no OS acceleration) when the browser supports it; plain lock otherwise
const lockMouse=()=>{try{const p=canvas.requestPointerLock?.({unadjustedMovement:true});p?.catch?.(()=>{try{canvas.requestPointerLock()?.catch?.(()=>{})}catch{}})}catch{try{lockMouse()}catch{}}};
document.addEventListener('mousemove',e=>{if(document.pointerLockElement!==canvas)return;if(Math.abs(e.movementX)>400||Math.abs(e.movementY)>400)return;const k=SETTINGS.sens||1;S.yaw+=e.movementX*.0024*k;S.pitch=Math.max(-.6,Math.min(.75,S.pitch+e.movementY*.0016*k*(SETTINGS.invert?-1:1)))});
document.addEventListener('pointerlockchange',()=>{const locked=document.pointerLockElement===canvas;document.body.classList.toggle('unlocked',!locked);if(!locked&&document.body.classList.contains('in-park')&&!pauseSkip)openPause();pauseSkip=false});
let pauseSkip=false;
let drag=null;canvas.addEventListener('pointerdown',e=>{sfx.initAudio();if(document.pointerLockElement)return;drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;S.yaw+=(e.clientX-drag.x)*.006;S.pitch=Math.max(-.6,Math.min(.75,S.pitch+(e.clientY-drag.y)*.003));drag={x:e.clientX,y:e.clientY}});
canvas.addEventListener('pointerup',()=>drag=null);

// ---------- HUD ----------
function crowdFor(text){if(/DUNK|Posterized/.test(text))sfx.cheer(2);else if(/THREE/.test(text)){sfx.cheer(1.4);arena.react(1.4)}else if(/BUCKET|LAYUP|They scored/.test(text)){sfx.cheer(1);arena.react(1)}
 else if(/BLOCK|STUFF/i.test(text)){sfx.thwack();sfx.ooh(1.3);arena.react(1.3)}else if(/ANKLES|Ankles/.test(text)){sfx.ooh(1.6);setTimeout(()=>sfx.cheer(1.2),500);arena.react(1.6,true)}else if(/STOLEN|pocket/.test(text)){sfx.ooh(1)}else if(/Game on/.test(text))sfx.buzzer()}
let calloutTimer=0;function callout(text,cls='white'){crowdFor(text);const c=$('hp-callout');c.textContent=text;c.className='hp-callout on '+cls;clearTimeout(calloutTimer);calloutTimer=setTimeout(()=>c.classList.remove('on'),1300)}
// show a callout here and a matching one on the friend's screen
function both(mineText,mineCls,theirText,theirCls){callout(mineText,mineCls);send({t:'co',text:theirText,cls:theirCls})}
function hud(){if(G.contest){const left=Math.max(0,G.contest.end-now());$('hp-you-label').textContent='SCORE';$('hp-you').textContent=G.contest.score;$('hp-opp-label').textContent='SHOTS';$('hp-opp').textContent=G.att;$('hp-clock').textContent=Math.floor(left/60000)+':'+String(Math.floor(left/1000)%60).padStart(2,'0');$('hp-streak').textContent='Only 3s count · every 5th shot is a money ball';return}if(!multi()){$('hp-you').textContent=G.score.host;$('hp-opp').textContent=G.made+'/'+G.att;$('hp-clock').textContent='SHOOTAROUND';$('hp-streak').textContent=G.streak>=3?'🔥 Heating up · '+G.streak+' in a row':G.streak?G.streak+' in a row':'Make 3 in a row for a heat check';arena.board.draw(G.score.host,G.made+'/'+G.att,G.streak>=3?'ON FIRE':'');return}
 const mine=G.score[G.role],theirs=G.score[other(G.role)];$('hp-you').textContent=mine;$('hp-opp').textContent=theirs;$('hp-clock').textContent=G.voting?'VOTING':'FIRST TO '+G.to+(G.mitt?' · MAKE IT TAKE IT':'');
 const h=G.holder;$('hp-streak').textContent=G.over?'Game over':h===G.role?'Your ball':h?'Their ball':'Loose ball';
 const poss=$('hp-poss');poss.hidden=!h||G.clear;poss.className='hp-poss warn';poss.textContent=h===G.role?'TAKE IT BACK past the 3-point line':'They have to take it back';
 arena.board.draw(mine,String(theirs),G.over?'FINAL':'1V1');
 if(G.horse){const L=w=>'HORSE'.slice(0,G.horse.letters[w])||'–';$('hp-you').textContent=L(G.role);$('hp-opp').textContent=L(other(G.role));$('hp-clock').textContent='HORSE';$('hp-streak').textContent=G.horse.turn===G.role?(G.horse.phase==='match'?'Match the shot':'Your shot · set it'):'Their shot';$('hp-poss').hidden=true}
 if(G.king)$('hp-clock').textContent='KING · CHALLENGER '+G.king.level}

// ---------- network ----------
function send(m){G.link?.send(m)}
function snapshot(a){return {t:'p',x:+a.pos.x.toFixed(3),z:+a.pos.z.toFixed(3),vx:+a.vel.x.toFixed(2),vz:+a.vel.z.toFixed(2),f:+a.facing.toFixed(3),jy:+a.jumpY.toFixed(3),a:a.anim,st:a.jumpT>=0?+a.jumpT.toFixed(3):-1,ra:a.releasedAt,d:+a.dribble.toFixed(3),h:a.hand,m:a.move,mt:+a.moveT.toFixed(3),md:a.moveDir}}
function onMessage(m){if(!m||typeof m!=='object')return;
 if(m.t==='p'){if(opp){opp.target=m;heard(opp.sm||(opp.sm={}),m.x,m.z,m.vx,m.vz)}return}
 if(m.t==='g'&&G.mode==='guest'){const changed=G.holder!==m.h;G.holder=m.h;G.clear=m.c;G.score.host=m.s[0];G.score.guest=m.s[1];
  if(!m.h){const p=new THREE.Vector3(m.b[0],m.b[1],m.b[2]),v=new THREE.Vector3(m.b[3],m.b[4],m.b[5]);if(ball.held||changed){ball.pos.copy(p);ball.vel.copy(v)}else{ball.pos.lerp(p,.35);ball.vel.lerp(v,.5)}}
  ball.held=!!m.h;if(changed)hud();if(m.o&&!G.over)gameOver();return}
 if(m.t==='ankles'){if(me){me.stun=.95;me.move=null}callout('Ankles broken!','red');return}
 if(m.t==='co'){callout(m.text,m.cls);return}
 if(m.t==='fx'){dunkFx();return}
 if(m.t==='made'){myMake(m.k,m.p,typeof m.w==='string'?m.w.slice(0,12):null,Array.isArray(m.ids)?m.ids:null);return}
 if(m.t==='mittv'||m.t==='mitt'){vote?.onMessage(m);return}
 if(m.t==='check'){G.over=false;$('hp-over').hidden=true;placeForCheck(m.off);hud();return}
 if(G.mode!=='host')return;
 // guest → host requests
 if(m.t==='shot'&&G.holder==='guest'){launch(new THREE.Vector3(...m.from),new THREE.Vector3(...m.vel),'guest',m.pts,m.kind);if(m.kind==='stuff')G.scored=true;if(m.kind==='dunk'){dunkFx();send({t:'fx'})}}
 if(m.t==='steal')trySteal('guest');
 if(m.t==='rematch'&&G.over)startMatch(G.score.host<G.score.guest?'host':'guest');
 if(m.t==='hello')hud()}
function onClose(){if(!G.mode)return;if(court){callout('Your opponent left the park','red');setTimeout(leaveCourt,1500);return}callout('Your friend left the game','red');G.link=null;setTimeout(()=>{if(confirm('Your friend disconnected. Back to the lobby?'))location.href=location.pathname},400)}

// ---------- rules (host / solo) ----------
function giveTo(id,keepClear){const prev=G.lastHolder;G.holder=id;G.lastHolder=id;ball.held=true;ball.vel.set(0,0,0);if(!keepClear&&multi()&&id!==prev)G.clear=false;if(!multi())G.clear=true;hud()}
function placeForCheck(off){const o=actorFor(off),d=actorFor(other(off));if(!o||!d)return;o.pos.set(RIM_X-8.2,0,0);d.pos.set(RIM_X-6.6,0,0);o.facing=d.facing=0;
 for(const a of [o,d]){a.vel.set(0,0,0);if(a.target){a.target.x=a.pos.x;a.target.z=a.pos.z}}S.yaw=0}
function checkBall(off){G.holder=off;G.lastHolder=off;G.clear=true;ball.held=true;placeForCheck(off);send({t:'check',off});hud()}
function launch(from,vel,shooter,pts,kind){G.shotKind=kind||'jumper';ball.pos.copy(from);ball.vel.copy(vel);ball.held=false;G.holder=null;G.shooter=shooter;G.shotPoints=pts;G.scored=false;G.shotValid=G.clear||!multi();G.shotAt=now();G.lastTouch=now();if(shooter===G.role)G.att++;hud()}
function trySteal(thief){const victim=other(thief);if(G.holder!==victim||G.over)return;const a=actorFor(thief),b=actorFor(victim);if(thief!==G.role&&G.mode==='cpu')a.act={name:'steal',until:now()+420};
 const near=Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z)<=1.35&&b.jumpT<0,mine=thief===G.role;
 if(!near){if(mine)callout('Too far','white');else send({t:'co',text:'Too far',cls:'white'});return}
 if(Math.random()<stealOdds(a,b)){giveTo(thief);G.lastTouch=now();mine?both('STOLEN!','green','Picked your pocket','red'):both('Picked your pocket','red','STOLEN!','green')}
 else if(mine)callout('Reach','white');else send({t:'co',text:'Reach',cls:'white'})}
function scoreMade(){G.scored=true;swishNet(arena.hoop.net,1);const pts=G.shotPoints,who=G.shooter;if(G.horse){if(who===G.role)myMake(G.shotKind,pts);horseResolve(true,who);return}
 if(G.contest){const mb=G.att%5===0;if(pts===3){myMake(G.shotKind,pts);G.contest.score+=mb?2:1;callout(mb?'MONEY BALL +2':'+1','green');sfx.cheer(.5)}else callout('Step back · only 3s count','white');hud();return}
 const label=G.shotKind==='dunk'?'SLAM DUNK! +2':G.shotKind==='layup'?'LAYUP +2':pts===3?'THREE! +3':'BUCKET! +2';
 if(!multi()){if(pts===3&&S.cam3){S.cam3.made=now();S.cam3.until=now()+1500}myMake(G.shotKind,pts);G.score.host+=pts;G.made++;G.streak++;callout(label,'green');hud();return}
 if(!G.shotValid){both('No basket · take it back','red','No basket · take it back','red');setTimeout(()=>checkBall(other(who)),1200);return}
 G.score[who]+=pts;const fin=!G.king&&G.score[who]>=G.to?G.score[who]+'–'+G.score[other(who)]:null;if(who===G.role&&pts===3&&S.cam3){S.cam3.made=now();S.cam3.until=now()+1500}if(who===G.role){G.made++;myMake(G.shotKind,pts,fin)}else if(G.mode==='host'){const pk=fin?null:fxPickFor(G.peer,G.shotKind,pts);send({t:'made',k:G.shotKind,p:pts,w:fin,ids:pk?.ids});if(pk)playFxFor(G.peer,pk)}const good=label,bad=(G.shotKind==='dunk'?'Posterized · ':G.mode==='cpu'?'CPU scored ':'They scored ')+'+'+pts;
 who===G.role?both(good,'green',bad,'red'):both(bad,'red',good,'green');
 hud();if(G.score[who]>=G.to){G.over=true;send({t:'g',h:null,c:true,o:true,s:[G.score.host,G.score.guest],b:[0,0,0,0,0,0]});setTimeout(gameOver,900);return}
 setTimeout(()=>checkBall(G.mitt?who:other(who)),1300)}
function gameOver(){if(G.king&&G.score[G.role]>G.score[other(G.role)]){G.king.level++;AI.lv=kingLevel(G.king.level);callout('Challenger '+G.king.level+' steps up','green');sfx.cheer(1);setTimeout(()=>{if(G.king)startMatch('guest')},2200);return}if($('hp-over').hidden){sfx.buzzer();setTimeout(()=>sfx.cheer(1.6),300);arena.react(2,true)}G.over=true;const mine=G.score[G.role],theirs=G.score[other(G.role)];$('hp-over').hidden=false;$('hp-over-title').textContent=mine>theirs?'You win':'You lose';$('hp-over-score').textContent=mine+' – '+theirs;$('hp-over-note').textContent=G.mode!=='guest'?'':'Rematch asks the host to start a new game.';hud();
 if(G.king)$('hp-over-note').textContent='You beat '+(G.king.level-1)+' challenger'+(G.king.level===2?'':'s');if(G.horse){$('hp-over-score').textContent=('HORSE'.slice(0,G.horse.letters[G.role])||'–')+'  vs  '+('HORSE'.slice(0,G.horse.letters[other(G.role)])||'–')}
 if(!G.king&&!G.horse&&court&&park.courts.includes(court)){streakEnd(mine>theirs);if(mine>theirs)reward('1v1')}}
function startMatch(first){G.score.host=G.score.guest=0;G.over=false;G.made=G.att=0;$('hp-over').hidden=true;checkBall(first);both('Game on · first to '+G.to,'white','Game on · first to '+G.to,'white')}
$('hp-rematch').onclick=()=>{if(G.contest){G.contest={end:now()+60000,score:0};G.att=0;G.over=false;$('hp-over').hidden=true;giveTo(G.role,true);return}if(G.king){G.king={level:1};AI.lv=kingLevel(1);startMatch('host');return}if(G.horse){G.horse={turn:'host',setter:'host',phase:'set',spot:null,letters:{host:0,guest:0}};G.over=false;$('hp-over').hidden=true;placeHorse();return}if(G.mode==='team'){TG?.rematch();return}if(G.mode==='host'||G.mode==='cpu')startMatch(G.score.host<G.score.guest?'host':'guest');else{send({t:'rematch'});$('hp-over-note').textContent='Asked the host for a rematch…'}};

// ---------- shooting / jumping ----------
const GREEN=[.8,.92],FILL_S=.6;
function press(){if(G.over||!me||me.move||me.stun>0)return;
 if(G.holder===G.role&&ball.held){if(me.jumpT>=0||S.meter>=0)return;const d=distToRim(me.pos),sp=Math.hypot(me.vel.x,me.vel.z),sprint=keys.has('ShiftLeft')||keys.has('ShiftRight');
  const to=new THREE.Vector3(RIM_X-me.pos.x,0,-me.pos.z).normalize(),aligned=sp<.5||(me.vel.x*to.x+me.vel.z*to.z)/sp>.1;
  if(sprint&&sp>3&&aligned&&d>1&&d<4.2)return drive('dunk',to,d);if(d<3.1&&(sp>1.5||d<2.1))return drive('layup',to,d);startShot();return}
 if(me.jumpT<0){me.jumpT=0;me.releasedAt=0;me.shooting=false;me.kind='block'}}   // no ball: jump to contest or block
const ease01=k=>k<0?0:k>1?1:k*k*(3-2*k);
// take off toward the rim: layups glide about a step and a half, dunks fly all the way to the rim
function drive(kind,to,d){me.kind=kind;me.hand='R';me.jumpT=0;me.released=false;me.releasedAt=null;me.shooting=false;me.facing=Math.atan2(-to.z,to.x);
 const from=me.pos.clone(),rimXZ=new THREE.Vector3(RIM_X,0,0);const target=kind==='dunk'?rimXZ.clone().addScaledVector(to,-.42):from.clone().addScaledVector(to,Math.max(0,Math.min(d-.95,1.6)));
 me.path={from,to:target,dir:to};callout(kind==='dunk'?'Going up strong…':'Driving','white')}
// the moment the ball leaves the hands: lay it in, or throw it down
function finish(kind){let contest=1;const dir=me.path.dir;
 if(multi()&&opp){const dd=Math.hypot(opp.pos.x-me.pos.x,opp.pos.z-me.pos.z);if(dd<1.4)contest=opp.jumpY>.2?.45:.75}
 const from=new THREE.Vector3();handLocal(me.model,from);
 if(kind==='dunk'){if(contest<.5&&Math.random()<.5){const vel=new THREE.Vector3(-dir.x*3.2,1.8,-dir.z*3.2+(Math.random()-.5)*2);ship(from,vel,0,'stuff');both('STUFFED!','red','STUFFED AT THE RIM!','green');return}
  const at=rimCenter.clone().addScaledVector(dir,-.05);at.y+=.26;dunkFx();ship(at,new THREE.Vector3(dir.x*.3,-5.5,dir.z*.3),2,'dunk');return}
 const make=Math.random()<.88*contest,target=rimCenter.clone();if(!make){const a=Math.random()*Math.PI*2;target.x+=Math.cos(a)*.24;target.z+=Math.sin(a)*.24}
 from.y=Math.max(from.y,2.6);if(contest<1)callout(contest<.5?'Layup · smothered':'Contested layup',contest<.5?'red':'white');
 ship(from,launchVelocity(from,target,.5),2,'layup')}
// send the ball on its way (the host applies it; a guest shows it right away and tells the host)
function ship(from,vel,pts,kind){if(pts===3&&!G.contest&&SETTINGS.cam3!==false){S.cam3={t0:now(),until:now()+2100,made:0};document.body.classList.add('cine')}if(G.mode==='guest'){send({t:'shot',from:from.toArray(),vel:vel.toArray(),pts,kind});G.att++;ball.pos.copy(from);ball.vel.copy(vel);ball.held=false;G.holder=null}else{launch(from,vel,G.role,pts,kind);if(kind==='stuff')G.scored=true}}
function dunkFx(){S.shake=.4;rimFlex=1;swishNet(arena.hoop.net,1.8);sfx.slam();arena.react(2,true)}
let rimFlex=0;
function startShot(){if(S.meter>=0||me.jumpT>=0)return;S.meter=0;S.meterStart=now();me.releasedAt=null;me.jumpT=0;me.shooting=true;me.kind='shot';me.hand='R';me.facing=Math.atan2(me.pos.z,RIM_X-me.pos.x);
 const m=$('hp-meter');m.hidden=false;m.classList.remove('good');const g=m.querySelector('.hp-green');g.style.bottom=(GREEN[0]*100)+'%';g.style.height=((GREEN[1]-GREEN[0])*100)+'%'}
function releaseShot(){if(S.meter<0)return;const r=Math.min(1,(now()-S.meterStart)/1000/FILL_S);S.meter=-1;me.releasedAt=Math.max(0,me.jumpT);
 const inGreen=r>=GREEN[0]&&r<=GREEN[1],off=inGreen?0:r<GREEN[0]?GREEN[0]-r:r-GREEN[1],q=inGreen?1:Math.max(0,1-off/.35);
 const d=distToRim(me.pos),three=d>COURT.THREE+.05,base=d<1.6?.92:d<4?.72:d<COURT.THREE?.58:d<9?.44:.18;
 // a defender between you and the rim (especially one in the air) makes the shot harder
 let contest=1,cLabel='';if(multi()&&opp){const dd=Math.hypot(opp.pos.x-me.pos.x,opp.pos.z-me.pos.z);if(distToRim(opp.pos)<d){if(dd<1.2)contest=opp.jumpY>.15?.5:.7;else if(dd<1.9)contest=.85}if(contest<1)cLabel=contest<=.5?' · smothered':' · contested'}
 if(now()<(me.spaceUntil||0)){contest=1;cLabel=' · space created'}
 const chance=(inGreen?Math.min(.97,base+.48):base*(.25+.6*q))*contest,make=Math.random()<chance;
 callout((inGreen?'PERFECT RELEASE':off<.08?(r<GREEN[0]?'Slightly early':'Slightly late'):(r<GREEN[0]?'Very early':'Very late'))+cLabel,inGreen&&contest===1?'green':off<.08?'white':'red');
 setTimeout(()=>{$('hp-meter').hidden=true},350);
 const from=new THREE.Vector3();handLocal(me.model,from);from.y=Math.max(from.y,2.3);const target=rimCenter.clone();
 if(make){const a=Math.random()*Math.PI*2,m=Math.random()*.05;target.x+=Math.cos(a)*m;target.z+=Math.sin(a)*m}
 else{const a=Math.random()*Math.PI*2,m=.2+Math.random()*.16;target.x+=Math.cos(a)*m;target.z+=Math.sin(a)*m;if(Math.random()<.25)target.x+=.25}
 const vel=launchVelocity(from,target,Math.min(1.45,.7+d*.075)),pts=three?3:2;if(pts===3&&!G.contest&&SETTINGS.cam3!==false){S.cam3={t0:now(),until:now()+2100,made:0};document.body.classList.add('cine')}
 if(G.mode==='guest'){send({t:'shot',from:from.toArray(),vel:vel.toArray(),pts});G.att++;ball.pos.copy(from);ball.vel.copy(vel);ball.held=false;G.holder=null}   // show it right away; the host confirms
 else launch(from,vel,G.role,pts)}
const MOVE_T={cross:.32,spin:.46,stepback:.38};
function doMove(kind){if(!me||G.over||G.holder!==G.role||!ball.held||me.move||me.jumpT>=0||S.meter>=0||me.stun>0)return;
 const f=me.facing,ahead=new THREE.Vector3(Math.cos(f),0,-Math.sin(f)),side=new THREE.Vector3(Math.sin(f),0,Math.cos(f));me.move=kind;me.moveT=0;sfx.squeak(.6);
 if(kind==='cross'){me.moveDir=me.hand==='R'?-1:1;me.hand=me.hand==='R'?'L':'R';me.burst=side.clone().multiplyScalar(me.moveDir*5.2).addScaledVector(ahead,1.5)}
 else if(kind==='spin'){me.moveDir=me.hand==='R'?1:-1;me.spinFrom=f;me.burst=ahead.clone().multiplyScalar(4.4).addScaledVector(side,me.moveDir*1.6)}
 else{me.moveDir=1;const away=new THREE.Vector3(me.pos.x-RIM_X,0,me.pos.z).normalize();me.burst=away.multiplyScalar(4.4);me.spaceUntil=now()+1300;me.facing=Math.atan2(me.pos.z,RIM_X-me.pos.x)}
 // a move right in the defender's face can break their ankles
 if(multi()&&opp){const to=new THREE.Vector3(opp.pos.x-me.pos.x,0,opp.pos.z-me.pos.z),dd=to.length();if(dd<1.7&&to.normalize().dot(ahead)>.3&&Math.random()<({cross:.24,spin:.2,stepback:.16})[kind]){send({t:'ankles'});if(G.mode==='cpu'){opp.stun=.95;opp.move=null}callout('ANKLES!','green');return}}
 callout(({cross:'Crossover',spin:'Spin move',stepback:'Step-back'})[kind],'white')}
// chance a reach gets the ball: better from the ball side and in front, worse against a move or a fast drive
function stealOdds(a,b){const dx=a.pos.x-b.pos.x,dz=a.pos.z-b.pos.z,d=Math.hypot(dx,dz)||1,c=Math.cos(b.facing),n=Math.sin(b.facing),front=(dx*c-dz*n)/d,side=(dx*n+dz*c)/d*(b.hand==='L'?-1:1),bs=Math.hypot(b.vel?.x||0,b.vel?.z||0);
 return Math.max(.06,.2+(side>.25?.14:0)+(front>.3?.08:0)-(b.move?.14:0)-(bs>4.5?.06:0))}
function steal(){if(!multi()||G.over)return;if(G.stealCd>now())return;G.stealCd=now()+900;if(me&&me.jumpT<0){me.act={name:'steal',until:now()+420};me.stun=Math.max(me.stun||0,.22)}if(G.mode==='host'||G.mode==='cpu')trySteal(G.role);else send({t:'steal'})}

// ---------- movement feel ----------
// quick to get going, a short glide when stopping, and a skid (with a squeak) on hard cuts at speed
function stepVel(vel,want,dt){const sp=Math.hypot(vel.x,vel.z),wl=Math.hypot(want.x,want.z);
 if(wl>.1&&sp>3.6&&(vel.x*want.x+vel.z*want.z)/(sp*wl)<-.2){vel.multiplyScalar(Math.exp(-dt*9));return true}
 vel.lerp(want,1-Math.exp(-dt*(wl>.1?(sp<1.5?13:wl>sp?8.5:10):9.5)));return false}
// lean the whole body into turns
function leanInto(model,st,facing,speed,dt){const d=Math.atan2(Math.sin(facing-(st.prevF??facing)),Math.cos(facing-(st.prevF??facing)));st.prevF=facing;const target=Math.max(-.16,Math.min(.16,-d/Math.max(dt,1e-3)*.025))*Math.min(1,speed/5);
 st.lean=(st.lean||0)+(target-(st.lean||0))*Math.min(1,dt*8);model.group.rotation.order='YXZ';model.group.rotation.x=st.lean}
// ---------- per frame ----------
const tmp=new THREE.Vector3(),camPos=new THREE.Vector3(1,4,1),look=new THREE.Vector3();
// the camera orbit follows the mouse instantly; only the point it follows (the player) is smoothed
const camFoc=new THREE.Vector3(),camF=new THREE.Vector3(),camK={big:1},camFollow=(x,z,dt)=>{if((camFoc.x-x)**2+(camFoc.z-z)**2>144)camFoc.set(x,0,z);else{const a=1-Math.exp(-dt*14);camFoc.x+=(x-camFoc.x)*a;camFoc.z+=(z-camFoc.z)*a}camF.set(Math.cos(S.yaw),0,Math.sin(S.yaw))};
function practiceExit(dt){if(G.mode!=='solo'||court!==park.practice)return false;const b=court.bounds,p=me.pos,out=p.x<b.minX-.05||p.x>b.maxX+.05||p.z<b.minZ-.05||p.z>b.maxZ+.05;S.outT=out?(S.outT||0)+dt:0;if(S.outT>.18){S.outT=0;R.practiceCool=true;leaveCourt();callout('Left the practice court','white');return true}return false}
function moveMe(dt){const inX=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),inZ=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
 const want=fwd().multiplyScalar(inZ).add(right().multiplyScalar(inX));if(want.lengthSq()>1)want.normalize();
 const sprint=keys.has('ShiftLeft')||keys.has('ShiftRight'),maxV=me.jumpT>=0?0:sprint?6.6:4.3;
 if(me.stun>0)me.stun-=dt;
 if(me.move){me.moveT+=dt;const D=MOVE_T[me.move],k=Math.min(1,me.moveT/D);me.vel.copy(me.burst).multiplyScalar(Math.sqrt(1-k));if(me.move==='spin')me.facing=me.spinFrom+me.moveDir*Math.PI*2*ease01(k);if(k>=1){if(me.move==='spin')me.facing=me.spinFrom;me.move=null}}
 else if(stepVel(me.vel,want.multiplyScalar(me.stun>0?.4:maxV),dt)&&now()>(me.squeakAt||0)){sfx.squeak(.45);me.squeakAt=now()+450}
 me.pos.addScaledVector(me.vel,dt);
 // bump off the other player
 if(opp&&multi()){const dx=me.pos.x-opp.pos.x,dz=me.pos.z-opp.pos.z,dd=Math.hypot(dx,dz);if(dd<.72&&dd>1e-4){me.pos.x+=dx/dd*(.72-dd);me.pos.z+=dz/dd*(.72-dd)}}
 if(opp&&multi()){const dx=me.pos.x-opp.pos.x,dz=me.pos.z-opp.pos.z,dd=Math.hypot(dx,dz);if(dd<.72&&dd>1e-4){const k=G.mode==='cpu'?.5:1;me.pos.x+=dx/dd*(.72-dd)*k;me.pos.z+=dz/dd*(.72-dd)*k}}if(practiceExit(dt))return 0;clampCourt(me.pos);if(G.horse&&G.horse.phase==='match'&&G.horse.turn===G.role&&me.jumpT<0&&G.holder===G.role){me.pos.copy(G.horse.spot);me.vel.set(0,0,0)}
 const speed=Math.hypot(me.vel.x,me.vel.z);if(speed>3&&me.lastDir&&me.lastDir.dot(me.vel)/(speed*me.lastDir.length()||1)<.45&&now()>(me.squeakAt||0)){sfx.squeak(.45);me.squeakAt=now()+450}if(speed>2)(me.lastDir||=new THREE.Vector3()).copy(me.vel);
 if(multi()&&opp&&!G.horse&&G.holder===other(G.role)&&ball.held&&me.jumpT<0&&!me.move){const tf=Math.atan2(-(opp.pos.z-me.pos.z),opp.pos.x-me.pos.x);let d=tf-me.facing;d=Math.atan2(Math.sin(d),Math.cos(d));me.facing+=d*Math.min(1,dt*10)}else if(speed>.4&&me.jumpT<0&&!me.move){const t=Math.atan2(-me.vel.z,me.vel.x);let d=t-me.facing;d=Math.atan2(Math.sin(d),Math.cos(d));me.facing+=d*Math.min(1,dt*12)}
 if(S.meter>=0){S.meter=(now()-S.meterStart)/1000/FILL_S;const m=$('hp-meter');m.querySelector('.hp-fill').style.height=Math.min(100,S.meter*100)+'%';m.classList.toggle('good',S.meter>=GREEN[0]&&S.meter<=GREEN[1]);if(S.meter>=1.08)releaseShot()}
 if(me.jumpT>=0){me.jumpT+=dt;const k=me.kind;
  if(k==='layup'||k==='dunk'){const T=k==='layup'?.88:1.14,C=k==='layup'?.72:.55,jt=me.jumpT;me.pos.lerpVectors(me.path.from,me.path.to,ease01(Math.min(1,jt/C)));
   me.jumpY=k==='layup'?Math.max(0,Math.sin(Math.min(1,Math.max(0,jt-.08)/.8)*Math.PI))*.78:jt<.15?0:jt<C?Math.sin((jt-.15)/(C-.15)*Math.PI/2)*1.02:jt<.92?1.02-(jt-C)*.2:Math.max(0,.95*(1-(jt-.92)/.2));
   if(!me.released&&jt>=(k==='layup'?.42:C)){me.released=true;finish(k)}
   if(jt>=T){me.jumpT=-1;me.jumpY=0;me.kind=null}}
  else{const T=me.shooting?.9:.7;me.jumpY=Math.max(0,Math.sin(Math.min(1,me.jumpT/T)*Math.PI))*(me.shooting?.55:.7);if(me.jumpT>=T){me.jumpT=-1;me.jumpY=0;me.shooting=false;me.kind=null}}}
 const has=G.holder===G.role&&ball.held;me.anim=pickAnim(me,has,speed,now());
 me.dribble=(me.dribble+dt*(speed>4.5?2.6:2))%1;return speed}
function moveOpp(dt){const t=opp.target;if(!t)return 0;const k=1-Math.exp(-dt*12);follow(opp.sm||(opp.sm={}),opp.pos,dt,.2);opp.vel.set(t.vx,0,t.vz);
 let d=t.f-opp.facing;d=Math.atan2(Math.sin(d),Math.cos(d));opp.facing+=d*k;opp.jumpY=t.jy;opp.jumpT=t.st<0?-1:(opp.lastSt===t.st?opp.jumpT+dt:t.st);opp.lastSt=t.st;opp.releasedAt=t.ra;opp.anim=t.a;opp.dribble=t.d;opp.hand=t.h||'R';opp.move=t.m||null;opp.moveT=t.mt||0;opp.moveDir=t.md||1;if(opp.move==='spin')opp.facing=t.f;return Math.hypot(t.vx,t.vz)}
function drawActor(a,speed,dt){a.model.group.position.set(a.pos.x,a.jumpY,a.pos.z);a.model.group.rotation.y=a.facing;leanInto(a.model,a,a.facing,speed,dt);a.model.setState(a.anim);a.model.update(dt,speed,{dribble:a.dribble,shotT:Math.max(0,a.jumpT),releasedAt:a.releasedAt,hand:a.hand,moveT:a.moveT,moveDir:a.moveDir,...localVel(a)})}
function ballAtHolder(a,speed,dt){const h=new THREE.Vector3();handLocal(a.model,h,a.hand);
 if(a.jumpT>=0||a.move==='spin'||a.move==='stepback'){if(a.jumpT>=0)h.y+=.08;ball.place(h);return}
 const side=new THREE.Vector3(Math.sin(a.facing),0,Math.cos(a.facing)),ahead=new THREE.Vector3(Math.cos(a.facing),0,-Math.sin(a.facing)),hs=a.hand==='L'?-1:1;let lat=hs*.38,y;
 if(a.move==='cross'){const k=Math.min(1,a.moveT/.32);if((a.prevK??0)<.5&&k>=.5)sfx.bounce(.55*near(a.pos));a.prevK=k;lat=(-hs+2*hs*ease01(k))*.36;y=BALL_R+(.62-BALL_R)*Math.abs(1-2*k)}
 else{a.prevK=0;const top=Math.max(.7,h.y-.06);y=BALL_R+(top-BALL_R)*Math.abs(Math.cos(a.dribble*Math.PI));const ph=a.dribble%1,was=a.prevD??ph;if(was<.5&&ph>=.5)sfx.bounce((.45+Math.min(.4,speed*.05))*near(a.pos));a.prevD=ph}
 tmp.set(a.pos.x+side.x*lat+ahead.x*(.28+speed*.05),y,a.pos.z+side.z*lat+ahead.z*(.28+speed*.05));ball.place(tmp);ball.spinAlong(ahead,dt*speed/BALL_R)}
function outOfBounds(p){if(!court)return false;const b=court.bounds;return p.y<2.6&&(p.x<b.minX-.35||p.x>b.maxX+.35||p.z<b.minZ-.35||p.z>b.maxZ+.35)}
function hostRules(){const t=now();if(G.voting)return;if(G.contest){if(!ball.held&&t-G.shotAt>1300&&!G.over)giveTo(G.role,true);return}
 if(!G.horse&&!ball.held&&t-G.lastTouch>350&&outOfBounds(ball.pos)){G.scored=true;if(!multi()){giveTo(G.role,true);callout('Ball\'s back','white');return}const to=other(G.lastHolder||G.shooter||G.role);both('Out of bounds',to===G.role?'white':'red','Out of bounds',to===G.role?'red':'white');checkBall(to);return}
 // block: the defender's hands meet the ball early in its flight
 if(multi()&&!G.scored&&t-G.shotAt<450){const d=actorFor(other(G.shooter));if(d&&d.jumpY>.25){tmp.set(d.pos.x,2.45+d.jumpY,d.pos.z);if(tmp.distanceTo(ball.pos)<.6){G.scored=true;ball.vel.set(-ball.vel.x*.35,-1.5,ball.vel.z*.4+(Math.random()-.5)*2);
   other(G.shooter)===G.role?both('BLOCKED!','green','Got blocked','red'):both('Got blocked','red','BLOCKED!','green')}}}
 if(!G.scored&&ball.pos.y<.5&&t-G.shotAt>1600){G.scored=true;sfx.aww();if(G.horse)horseResolve(false,G.shooter);if(!multi())G.streak=0;hud()}
 if(t-G.lastTouch<450||G.over||G.horse)return;
 if(!ball.held&&t-G.lastTouch>5500){G.scored=true;if(!multi()){giveTo(G.role,true);return}const a=actorFor('host'),b=actorFor('guest'),id=dist2(a.pos,ball.pos)<=dist2(b.pos,ball.pos)?'host':'guest';both('Ball back in play','white','Ball back in play','white');checkBall(id);return}
 // first player to reach a loose ball gets it
 for(const id of multi()?['host','guest']:[G.role]){const a=actorFor(id);if(!a)continue;if(Math.hypot(ball.pos.x-a.pos.x,ball.pos.z-a.pos.z)<.75&&ball.pos.y<1.9+a.jumpY){if(!G.scored){G.scored=true;if(!multi())G.streak=0}
   const offensive=id===G.lastHolder;a.act={name:ball.pos.y<.9?'scoop':'grab',until:now()+(ball.pos.y<.9?420:360)};giveTo(id,offensive);if(multi()&&!offensive)id===G.role?both('Rebound · take it back','white','Their rebound','red'):both('Their rebound','red','Rebound · take it back','white');break}}}
function clearCheck(){if(!multi()||G.clear||!G.holder)return;const a=actorFor(G.holder);if(distToRim(a.pos)>COURT.THREE+.15){G.clear=true;hud();G.holder===G.role?callout('Cleared','white'):send({t:'co',text:'Cleared',cls:'white'})}}

function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}addEventListener('resize',resize);resize();
const clock=new THREE.Clock();let netT=0;
camera.position.set(2,5,8);camera.lookAt(10,1,0);
function frame(){requestAnimationFrame(frame);const fnow=performance.now(),cap=+SETTINGS.fpsCap||0;if(cap&&fnow-capLast<1000/cap-2)return;capLast=fnow;if(lastFrame&&!document.hidden){const fd=Math.min(100,fnow-lastFrame);frameAvg+=(fd-frameAvg)*.04}lastFrame=fnow;try{AQ.frame(lastFrame)}catch{}update(Math.min(.05,clock.getDelta()))}
// A window in the background (behind another window, minimised, another tab) may get no animation frames at all —
// sometimes even while the browser still calls it visible — so its game would stop: a game it hosts freezes and other
// players see it standing still. A worker ticks ~30 times a second; whenever no frame has run for a moment it runs the
// game itself (without drawing), so the game and the network keep going.
let lastFrame=performance.now(),bgRun=false;
{const bg=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'],{type:'text/javascript'})));
 bg.onmessage=()=>{if(performance.now()-lastFrame<120)return;bgRun=true;try{update(Math.min(.05,clock.getDelta()))}catch(e){console.warn(e)}bgRun=false}}
// auras: mine (if I own it) and everyone else's that their signed pass says they own
const auraOk=new Map();let auraSent=0;
function theirAura(id){const p=(R.world?.players||[]).find(x=>x.id===id);if(!p?.aura||!p.pass)return null;let c=auraOk.get(id);
 if(!c||c.pass!==p.pass||(!c.ok&&!c.busy&&performance.now()>c.retry)){if(!c||c.pass!==p.pass){c={pass:p.pass,fx:[],ok:false,retry:0};auraOk.set(id,c)}c.busy=true;readPass(p.pass,id).then(x=>{c.fx=x?.fx||[];c.ok=!!x}).catch(()=>{}).finally(()=>{c.busy=false;c.retry=performance.now()+5000})}return c.fx.includes(p.aura)?p.aura:null}
// OWNER tags: over me when I'm the owner, over anyone whose signed pass says they are
const TAGS=new Map(),ownerOk=new Map();
function theirOwner(id){const p=(R.world?.players||[]).find(x=>x.id===id);if(!p?.pass)return false;let c=ownerOk.get(id);if(!c||c.pass!==p.pass||(!c.ok&&!c.busy&&performance.now()>c.retry)){if(!c||c.pass!==p.pass){c={pass:p.pass,owner:false,ok:false,retry:0};ownerOk.set(id,c)}c.busy=true;readPass(p.pass,id).then(x=>{c.owner=!!x?.owner;c.ok=!!x}).catch(()=>{}).finally(()=>{c.busy=false;c.retry=performance.now()+5000})}return c.owner}
function ownerTags(){const want=new Set();if(wallet.owner&&R.model)want.add(R.model.group);for(const [id,o] of R.others)if(o.model.group.visible&&theirOwner(id))want.add(o.model.group);
 for(const [g,tag] of TAGS)if(!want.has(g)||tag.group.parent!==g){tag.dispose();TAGS.delete(g)}
 for(const g of want)if(!TAGS.has(g)){const tag=makeOwnerTag();g.add(tag.group);TAGS.set(g,tag)}
 const t=clock.elapsedTime;for(const tag of TAGS.values())tag.tick(t);streakTags(t);try{songTags(t)}catch(e){console.warn('song tag',e)}}
// Nova Music: what you're listening to floats over your head in the album's colours, and everyone sees it
const SONGTAGS=new Map();let songBusy=false;
function shareMusic(){let on=SETTINGS.songTag!==false;try{if(localStorage.getItem('nova_chat_activity')==='false')on=false}catch{}return on}
async function refreshSong(){if(songBusy)return;songBusy=true;try{const s=shareMusic()?await songData(readNowPlaying()):null;if(JSON.stringify(s)!==JSON.stringify(R.mySong||null)){R.mySong=s;R.net?.update({mu:s})}}catch(e){console.warn('song',e)}finally{songBusy=false}}
setInterval(refreshSong,2500);onNowPlayingChange(()=>setTimeout(refreshSong,150));setTimeout(refreshSong,800);
setInterval(()=>{if(R.net&&R.mySong)R.net.update({mu:R.mySong})},6000);
function songTags(t){const want=new Map();if(R.mySong&&R.model&&R.model.group.visible)want.set(R.model.group,R.mySong);
 for(const [id,o] of R.others){if(!o.model.group.visible)continue;const p=(R.world?.players||[]).find(x=>x.id===id);if(o.muRef!==p?.mu){o.muRef=p?.mu;o.mu=cleanSong(p?.mu)}if(o.mu)want.set(o.model.group,o.mu)}
 for(const [g,tag] of SONGTAGS)if(!want.has(g)||tag.group.parent!==g){tag.dispose();SONGTAGS.delete(g)}
 for(const [g,s] of want){let tag=SONGTAGS.get(g);if(!tag){tag=makeMusicTag();g.add(tag.group);SONGTAGS.set(g,tag)}tag.set(s);tag.tick(t,2.95+(TAGS.has(g)?.85:0)+(STREAKS.has(g)?.85:0))}}
// win-streak badges over heads (mine and everyone else's in the park); sits above the OWNER tag when both show
const STREAKS=new Map();
function streakTags(t){const want=new Map();if(R.model&&R.model.group.visible&&streak()>=3)want.set(R.model.group,streak());
 for(const [id,o] of R.others)if(o.model.group.visible){const p=(R.world?.players||[]).find(x=>x.id===id);const n=Math.min(999,Math.max(0,p?.ws|0));if(n>=3)want.set(o.model.group,n)}
 for(const [g,b] of STREAKS)if(!want.has(g)||b.group.parent!==g){b.dispose();STREAKS.delete(g)}
 for(const [g,n] of want){if(n<3)continue;let b=STREAKS.get(g);if(!b){b=makeStreakBadge();g.add(b.group);STREAKS.set(g,b)}b.set(n);b.tick(t,TAGS.has(g)?3.8:2.95)}}
function auraList(dt){const mine=getAura(),list=[];const own=mine&&wallet.owned.includes(mine)?mine:'';
 if((auraSent-=dt)<0){auraSent=1;R.net?.update({aura:own,pass:wallet.pass||null,ws:streak()})}
 const myGroup=G.mode==='team'?TG?.me?.model.group:G.mode&&me?me.model.group:R.model?.group;if(own&&myGroup)list.push({group:myGroup,id:own});
 for(const [id,o] of R.others){const a=theirAura(id);if(a)list.push({group:o.model.group,id:a})}
 if(G.peer&&opp){const a=theirAura(G.peer);if(a)list.push({group:opp.model.group,id:a})}
 if(G.mode==='team')for(const a of TG?.actors||[])if(a.id&&!a.me&&a.id!==R.net?.id){const x=theirAura(a.id);if(x)list.push({group:a.model.group,id:x})}
 return list}
function draw(dt){try{ownerTags()}catch(e){console.warn('owner tag',e)}try{fx.setAuras(auraList(dt))}catch(e){console.warn('auras',e)}fx.tick(dt);owner.tick(dt);
 // effects playing: on weaker computers drop the resolution a little and update shadows less often until they end
 // (no resolution change for effects: resizing the drawing buffer freezes a frame when the effect starts and ends;
 // Auto just doesn't judge the frame rate while effects play, so a short effect never drops the resolution)
 {const busy=fx.load()>0;if(busy!==fxBusy)fxBusy=busy;if(busy&&SETTINGS.quality==='auto')AQ.pause(1500)}
 try{culler.tick(dt)}catch(e){}
 const shEvery=SHADOW_EVERY;
 if(!bgRun){if(shEvery>1){renderer.shadowMap.autoUpdate=false;if(shadowN++%shEvery===0)renderer.shadowMap.needsUpdate=true}else renderer.shadowMap.autoUpdate=true;renderer.render(scene,camera)}}
// front screen coins (top right)
wallet.on(w=>{const c=document.querySelector('#hm-coins b');if(c)c.textContent=w.coins!=null?fmtC(w.coins):w.owner?'Owner':w.signedIn===false?'Sign in':'–'});
// front screen: slow camera moves across the park, one landmark after another
const MENU_SHOTS=[[[-6.5,3.8,-20.5],[6.5,3.8,-20.5],[0,2.4,6]],[[-34,13,8],[34,13,8],[0,1,44]],[[-30,4,-3.5],[-74,4.6,3.5],[-125,4.5,0]],[[29,7,-34],[29,7.5,30],[58,1,8]],[[30,9,-62],[-12,9,-62],[8,1,-40]]];
const MENU_NAMES=[['Nova Square','The middle of the park'],['Center Court','4v4 and 5v5 · north'],['Nova Strip','Shop, Locker, Shootaround, casino · west'],['Street Row','1v1, 2v2, 3v3 · east'],['South Courts','1v1 and 3v3 · south']];let menuShot=-1;
function menuCam(t){const D=11,i=Math.floor(t/D)%MENU_SHOTS.length;if(i!==menuShot){menuShot=i;const L=document.getElementById('hm-loc');if(L){L.classList.add('swap');setTimeout(()=>{L.querySelector('b').textContent=MENU_NAMES[i][0];L.querySelector('span').textContent=MENU_NAMES[i][1];L.classList.remove('swap')},300)}}const k=(t%D)/D,e=k*k*(3-2*k)*.6+k*.4,[a,b,l]=MENU_SHOTS[i];camera.position.set(a[0]+(b[0]-a[0])*e,a[1]+(b[1]-a[1])*e,a[2]+(b[2]-a[2])*e);camera.lookAt(l[0],l[1],l[2])}
function update(dt){const t=clock.elapsedTime;{const v=G.mode==='team'?TG?.me?.vel:G.mode?me?.vel:R.vel,sp=v?Math.hypot(v.x,v.z):0,fv=sp>5.2?61:55;if(Math.abs(camera.fov-fv)>.05){camera.fov+=(fv-camera.fov)*Math.min(1,dt*4);camera.updateProjectionMatrix()}}casino.tick(t,dt,camera.position);shop.tick(t,dt,camera.position);locker.tick(t,dt,camera.position,camera);
 if(!G.mode){updateRoam(dt);syncOthers(dt);park.tick(t,dt,R.model?R.pos:new THREE.Vector3(0,0,0));if(!R.model){if(S.preview&&t<S.preview.until){const g=S.preview.court.group;const hi=S.preview.high;camera.position.copy(g.localToWorld(hi?new THREE.Vector3(RIM_X-15,4.2,11):new THREE.Vector3(RIM_X-9,4.6,7)));camera.lookAt(g.localToWorld(hi?new THREE.Vector3(RIM_X-4.5,5.6,0):new THREE.Vector3(RIM_X,2.2,0)));camera.rotateY(hi?.3:.34);if(S.shake>0){S.shake=Math.max(0,S.shake-dt);camera.position.x+=(Math.random()-.5)*S.shake*.3;camera.position.y+=(Math.random()-.5)*S.shake*.3}}else if(!menu.tick(t,dt)){menuCam(t)}}draw(dt);return}
 if(G.mode==='team'&&TG){TG.update(dt);syncOthers(dt);tickNet(court.hoop.net,dt);const w=court.group.localToWorld((TG.me||TG.actors[0]).pos.clone());park.tick(t,dt,w);R.net?.update({...gameView(),x:+w.x.toFixed(2),z:+w.z.toFixed(2),vx:null,vz:null,f:+((TG.me?.facing||0)+court.def.rot).toFixed(2),a:TG.me?.anim||'idle',jy:+(TG.me?.jumpY||0).toFixed(2),st:TG.me&&TG.me.jumpT>=0?+TG.me.jumpT.toFixed(2):-1,ra:TG.me?.releasedAt??null,court:court.id});draw(dt);return}
 syncOthers(dt);{const w=court?court.group.localToWorld(me.pos.clone()):me.pos;park.tick(t,dt,w);R.net?.update({...gameView(),jy:+me.jumpY.toFixed(2),st:me.jumpT>=0?+me.jumpT.toFixed(2):-1,ra:me.releasedAt??null,x:+w.x.toFixed(2),z:+w.z.toFixed(2),vx:null,vz:null,f:+(me.facing+(court?court.def.rot:0)).toFixed(2),a:me.anim,court:court?.id||null})}
 const sp=moveMe(dt);if(!G.mode||!me){draw(dt);return}const osp=opp&&multi()?(G.mode==='cpu'?moveCpu(dt):moveOpp(dt)):0;drawActor(me,sp,dt);if(opp&&multi())drawActor(opp,osp,dt);
 // ball: on the holder's hand, or loose with physics (the host scores it; the guest only predicts)
 if(G.holder&&ball.held){const a=actorFor(G.holder);if(a)ballAtHolder(a,G.holder===G.role?sp:osp,dt)}
 else{const NS=dt>.034?6:4;for(let i=0;i<NS;i++){const vy=Math.abs(ball.vel.y),sp=ball.vel.length(),ev=stepBall(ball,dt/NS);if(ev==='score'&&auth()&&!G.scored)scoreMade();
  if(ev==='floor')sfx.bounce(Math.min(1,vy/6)*near(ball.pos));else if(ev==='rim')sfx.clank(Math.min(1,sp/7)*near(ball.pos));else if(ev==='board')sfx.board(Math.min(1,sp/8)*near(ball.pos));else if(ev==='score')sfx.swish(near(ball.pos))}ball.place(ball.pos);if(auth())hostRules()}
 if(auth())clearCheck();if(G.contest&&!G.over){hud();if(now()>G.contest.end)endContest()}
 tickNet(arena.hoop.net,dt);if(rimFlex>0){rimFlex=Math.max(0,rimFlex-dt*2.2);arena.hoop.rim.position.y=COURT.RIM_Y-.07*rimFlex*Math.abs(Math.cos(rimFlex*9))}
 // network: 20 updates a second
 netT+=dt;if(multi()&&netT>.05){netT=0;send(snapshot(me));if(G.mode==='host')send({t:'g',h:G.holder,c:G.clear,o:G.over,s:[G.score.host,G.score.guest],b:[ball.pos.x,ball.pos.y,ball.pos.z,ball.vel.x,ball.vel.y,ball.vel.z].map(v=>+v.toFixed(3))})}
 // 3-pointer camera: ride behind the ball to the rim, then swing around the hoop if it drops
 const cam3=S.cam3&&now()<S.cam3.until;if(S.cam3&&!cam3){S.cam3=null;document.body.classList.remove('cine')}
 if(cam3){const rim=new THREE.Vector3(RIM_X,COURT.RIM_Y,0),b=ball.pos,away=new THREE.Vector3(b.x-RIM_X,0,b.z);if(away.lengthSq()<.01)away.set(-1,0,0);away.normalize();let want,lk;
  if(S.cam3.made){const k=Math.min(1,(now()-S.cam3.made)/1500),ang=Math.atan2(away.z,away.x)+k*1.1,rr=4.6-k*1.3;want=new THREE.Vector3(RIM_X+Math.cos(ang)*rr,3.3+k*.7,Math.sin(ang)*rr);lk=rim}
  else{want=b.clone().addScaledVector(away,2.8);want.y=Math.max(1.6,b.y+.9);lk=b.clone().lerp(rim,.55)}
  camPos.lerp(want,1-Math.exp(-dt*(S.cam3.made?3:5.5)));camera.position.copy(camPos);look.lerp(lk,1-Math.exp(-dt*9));camera.lookAt(court?court.group.localToWorld(look.clone()):look)}
 else{
 const up=Math.max(0,-S.pitch),bk=-5.4*(1-up*.45);camFollow(me.pos.x,me.pos.z,dt);camPos.set(camFoc.x+camF.x*bk,Math.max(.45,1.5+S.pitch*6),camFoc.z+camF.z*bk);camera.position.copy(camPos);if(S.shake>0){S.shake=Math.max(0,S.shake-dt);camera.position.x+=(Math.random()-.5)*S.shake*.25;camera.position.y+=(Math.random()-.5)*S.shake*.25}
 look.set(camFoc.x,1.35+me.jumpY*.5+up*10,camFoc.z).addScaledVector(camF,2.2+up*4);camera.lookAt(court?court.group.localToWorld(look.clone()):look)}
 if(S.meter>=0){tmp.set(me.pos.x,2.1+me.jumpY,me.pos.z);if(court)court.group.localToWorld(tmp);tmp.project(camera);const m=$('hp-meter');m.style.left=((tmp.x+1)/2*innerWidth+70)+'px';m.style.top=((1-tmp.y)/2*innerHeight)+'px'}
 draw(dt)}



// ---------- computer opponent ----------
// It plays by the same rules as a friend: the local game is in charge, the CPU just "presses buttons".
const LEVELS={easy:{speed:.8,green:.2,react:.4,jump:.45,steal:.1,move:.15,guard:1.5,rate:.9},normal:{speed:.92,green:.4,react:.25,jump:.7,steal:.22,move:.3,guard:1.25,rate:1},hard:{speed:1,green:.62,react:.14,jump:.85,steal:.38,move:.45,guard:1.05,rate:1.08}};
const AI={lv:LEVELS.normal,plan:null,planT:0,hold:0,react:-1,willJump:false,target:null,sprint:false,spot:null};
const dist2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function spotAt(o,R){let ang=Math.atan2(o.pos.z,o.pos.x-RIM_X);const lim=Math.PI/2+.15;if(Math.abs(ang)<lim)ang=Math.sign(ang||1)*lim;const p=new THREE.Vector3(RIM_X+Math.cos(ang)*R,0,Math.sin(ang)*R);p.z=Math.max(-6.4,Math.min(6.4,p.z));return p}
function cpuThink(dt){const o=opp,L=AI.lv;AI.target=null;AI.sprint=false;if(G.voting)return;if(o.stun>0||o.jumpT>=0||o.move||G.over)return;if(G.horse){cpuHorse(dt);return}
 const has=G.holder==='guest'&&ball.held,mineBall=G.holder===G.role&&ball.held,dMe=dist2(me.pos,o.pos);
 if(has){AI.hold+=dt;const d=distToRim(o.pos),meBetween=distToRim(me.pos)<d&&dMe<2.2;
  if(!G.clear){AI.target=spotAt(o,7.9);AI.sprint=true;return}
  if(!AI.plan||AI.planT<=0){const r=Math.random();AI.plan=r<.42?'drive':r<.72?'mid':'three';AI.planT=2.5;AI.spot=AI.plan==='mid'?spotAt(o,4.6):AI.plan==='three'?spotAt(o,7.4):null}
  AI.planT-=dt;
  // break the defender down when he is right there
  if(dMe<1.5&&meBetween&&Math.random()<L.move*dt*2.5){const k=['cross','spin','stepback'][Math.floor(Math.random()*3)];cpuMove(k);return}
  if(AI.plan==='shoot'||AI.hold>7.5){cpuJumpShot();return}
  if(AI.plan==='drive'){AI.target=new THREE.Vector3(RIM_X,0,0);AI.sprint=!meBetween||dMe>1.6;
   if(d<3.4&&d>1&&AI.sprint&&Math.random()<.75)return cpuDrive('dunk');if(d<2.9)return cpuDrive('layup');
   if(meBetween&&dMe<1.1&&d<5.5&&Math.random()<dt*1.5){AI.plan='mid';AI.spot=spotAt(o,Math.max(4,d))}return}
  AI.target=AI.spot;if(dist2(o.pos,AI.spot)<.45||(dMe>2.4&&distToRim(o.pos)<7.6&&Math.random()<dt*.8))cpuJumpShot();return}
 if(mineBall){// guard: stay between the ball and the rim, react to shots, reach for steals
  const meSp=Math.hypot(me.vel?.x||0,me.vel?.z||0);AI.still=meSp<.9&&me.jumpT<0&&S.meter<0?(AI.still||0)+dt:0;const press=Math.min(1,AI.still/1.2);
  const toRim=new THREE.Vector3(RIM_X-me.pos.x,0,-me.pos.z).normalize();
  // close enough to reach; squeeze up while I stand still; lunge at the ball hand when reaching
  if(AI.lunge>now()){const hand=new THREE.Vector3(Math.sin(me.facing),0,Math.cos(me.facing)).multiplyScalar(me.hand==='L'?-.35:.35);AI.target=me.pos.clone().add(hand);AI.sprint=true}
  else{AI.target=me.pos.clone().addScaledVector(toRim,Math.max(.78,Math.min(1.1,L.guard-.2)-press*.28));AI.sprint=dist2(o.pos,AI.target)>1.2}
  const shooting=S.meter>=0||(me.jumpT>=0&&['shot','layup','dunk'].includes(me.kind));
  if(shooting){if(AI.react<0){AI.react=L.react*(.8+Math.random()*.4);AI.willJump=Math.random()<L.jump&&dMe<2.3}}else AI.react=-1;
  if(AI.react>=0){AI.react-=dt;if(AI.react<0&&AI.willJump){AI.willJump=false;o.kind='block';o.jumpT=0;o.releasedAt=0;o.shooting=false;AI.react=99}}
  if(!shooting&&dMe<1.32&&me.jumpT<0&&Math.random()<(L.steal*2+press*L.steal*3)*dt){if(now()>(AI.stealCd||0)){AI.stealCd=now()+950;AI.lunge=now()+260;trySteal('guest')}}return}
 // loose ball: crash the glass
 AI.plan=null;AI.hold=0;if(!ball.held){AI.target=new THREE.Vector3(ball.pos.x+ball.vel.x*.25,0,ball.pos.z+ball.vel.z*.25);AI.sprint=true}}
function cpuJumpShot(){const o=opp;o.kind='shot';o.jumpT=0;o.shooting=true;o.releasedAt=null;o.released=false;o.hand='R';o.facing=Math.atan2(o.pos.z,RIM_X-o.pos.x);AI.hold=0;AI.plan=null}
function cpuDrive(kind){const o=opp,to=new THREE.Vector3(RIM_X-o.pos.x,0,-o.pos.z).normalize(),d=distToRim(o.pos);o.kind=kind;o.hand='R';o.jumpT=0;o.released=false;o.releasedAt=null;o.shooting=false;o.facing=Math.atan2(-to.z,to.x);
 const from=o.pos.clone(),target=kind==='dunk'?new THREE.Vector3(RIM_X,0,0).addScaledVector(to,-.42):from.clone().addScaledVector(to,Math.max(0,Math.min(d-.95,1.6)));o.path={from,to:target,dir:to};AI.hold=0;AI.plan=null}
function cpuMove(kind){const o=opp,f=o.facing,ahead=new THREE.Vector3(Math.cos(f),0,-Math.sin(f)),side=new THREE.Vector3(Math.sin(f),0,Math.cos(f));o.move=kind;o.moveT=0;sfx.squeak(.5*near(o.pos));
 if(kind==='cross'){o.moveDir=o.hand==='R'?-1:1;o.hand=o.hand==='R'?'L':'R';o.burst=side.clone().multiplyScalar(o.moveDir*5).addScaledVector(ahead,1.5)}
 else if(kind==='spin'){o.moveDir=o.hand==='R'?1:-1;o.spinFrom=f;o.burst=ahead.clone().multiplyScalar(4.2).addScaledVector(side,o.moveDir*1.6)}
 else{o.moveDir=1;o.burst=new THREE.Vector3(o.pos.x-RIM_X,0,o.pos.z).normalize().multiplyScalar(4.2);AI.plan='shoot'}
 const to=new THREE.Vector3(me.pos.x-o.pos.x,0,me.pos.z-o.pos.z),dd=to.length();if(dd<1.7&&to.normalize().dot(ahead)>.3&&Math.random()<({cross:.18,spin:.15,stepback:.12})[kind]*AI.lv.rate){me.stun=.95;me.move=null;S.meter=-1;$('hp-meter').hidden=true;callout('Ankles broken!','red')}}
// the CPU's release: same odds as a player, with timing set by the difficulty
function cpuRelease(kind){const o=opp,L=AI.lv,dMe=dist2(me.pos,o.pos),d=distToRim(o.pos);let contest=1;if(distToRim(me.pos)<d){if(dMe<1.2)contest=me.jumpY>.15?.5:.7;else if(dMe<1.9)contest=.85}
 const from=new THREE.Vector3();handLocal(o.model,from);
 if(kind==='dunk'){if(me.jumpY>.2&&dMe<1.4&&Math.random()<.5){launch(from,new THREE.Vector3(-o.path.dir.x*3.2,1.8,-o.path.dir.z*3.2),'guest',0,'stuff');G.scored=true;callout('STUFFED!','green');return}
  const at=rimCenter.clone().addScaledVector(o.path.dir,-.05);at.y+=.26;dunkFx();launch(at,new THREE.Vector3(o.path.dir.x*.3,-5.5,o.path.dir.z*.3),'guest',2,'dunk');return}
 if(kind==='layup'){const make=Math.random()<.85*contest*L.rate,target=rimCenter.clone();if(!make){const a=Math.random()*Math.PI*2;target.x+=Math.cos(a)*.24;target.z+=Math.sin(a)*.24}from.y=Math.max(from.y,2.6);launch(from,launchVelocity(from,target,.5),'guest',2,'layup');return}
 const green=Math.random()<L.green,q=green?1:.3+Math.random()*.55,three=d>COURT.THREE+.05,base=d<1.6?.92:d<4?.72:d<COURT.THREE?.58:d<9?.44:.18;
 const make=Math.random()<(green?Math.min(.95,base+.45):base*(.25+.6*q))*contest*L.rate,target=rimCenter.clone();
 if(make){const a=Math.random()*Math.PI*2,m=Math.random()*.05;target.x+=Math.cos(a)*m;target.z+=Math.sin(a)*m}else{const a=Math.random()*Math.PI*2,m=.2+Math.random()*.16;target.x+=Math.cos(a)*m;target.z+=Math.sin(a)*m}
 from.y=Math.max(from.y,2.3);launch(from,launchVelocity(from,target,Math.min(1.45,.7+d*.075)),'guest',three?3:2,'jumper')}
function moveCpu(dt){const o=opp,L=AI.lv;cpuThink(dt);if(o.stun>0)o.stun-=dt;
 if(o.move){o.moveT+=dt;const D=MOVE_T[o.move],k=Math.min(1,o.moveT/D);o.vel.copy(o.burst).multiplyScalar(Math.sqrt(1-k));if(o.move==='spin')o.facing=o.spinFrom+o.moveDir*Math.PI*2*ease01(k);if(k>=1){if(o.move==='spin')o.facing=o.spinFrom;o.move=null}}
 else if(o.jumpT<0){const want=new THREE.Vector3();if(AI.target){want.set(AI.target.x-o.pos.x,0,AI.target.z-o.pos.z);const dd=want.length();if(dd>.12){want.multiplyScalar(Math.min(1,dd/1.1)/dd);
   const tx=me.pos.x-o.pos.x,tz=me.pos.z-o.pos.z,td=Math.hypot(tx,tz),wl=want.length();if(td<1.6&&td<dd&&wl>.05&&(tx*want.x+tz*want.z)/(td*wl)>.55){const side=AI.side||(AI.side=Math.random()<.5?-1:1);want.x+=-tz/td*side*.8;want.z+=tx/td*side*.8}
   if(AI.unstick>now()){const px=-want.z*AI.side,pz=want.x*AI.side;want.x=want.x*.35+px;want.z=want.z*.35+pz}}else want.set(0,0,0)}
  o.vel.lerp(want.multiplyScalar((AI.sprint?6.3:4.1)*L.speed*(o.stun>0?.1:1)),1-Math.exp(-dt*9))}
 else o.vel.set(0,0,0);
 o.pos.addScaledVector(o.vel,dt);
 if(AI.target&&o.jumpT<0&&!o.move){const d=dist2(o.pos,AI.target);if(!AI.lastTarget||dist2(AI.lastTarget,AI.target)>1){AI.lastTarget=AI.target.clone();AI.bestD=d;AI.stT=0}
  if(d<AI.bestD-.25||d<.5){AI.bestD=d;AI.stT=0}else AI.stT=(AI.stT||0)+dt;
  if(AI.stT>1.2){AI.stT=0;AI.bestD=d;AI.side=-(AI.side||1);AI.unstick=now()+800;if(G.holder==='guest'&&ball.held&&!G.horse){if(G.clear&&distToRim(o.pos)<7.8)cpuJumpShot();else{AI.plan=null;AI.planT=0}}}}
 {const dx=o.pos.x-me.pos.x,dz=o.pos.z-me.pos.z,dd=Math.hypot(dx,dz);if(dd<.72&&dd>1e-4){o.pos.x+=dx/dd*(.72-dd);o.pos.z+=dz/dd*(.72-dd)}}
 clampCourt(o.pos);
 const speed=Math.hypot(o.vel.x,o.vel.z),has=G.holder==='guest'&&ball.held;
 // face where it is going on offense, face the ball handler on defense
 if(o.jumpT<0&&!o.move){let tf=null;if(G.holder===G.role)tf=Math.atan2(-(me.pos.z-o.pos.z),me.pos.x-o.pos.x);else if(speed>.4)tf=Math.atan2(-o.vel.z,o.vel.x);if(tf!==null){let d=tf-o.facing;d=Math.atan2(Math.sin(d),Math.cos(d));o.facing+=d*Math.min(1,dt*10)}}
 // jumps: jumper (release at the top), layup/dunk flight, or a contest/block jump
 if(o.jumpT>=0){o.jumpT+=dt;const k=o.kind,jt=o.jumpT;
  if(k==='layup'||k==='dunk'){const T=k==='layup'?.88:1.14,C=k==='layup'?.72:.55;o.pos.lerpVectors(o.path.from,o.path.to,ease01(Math.min(1,jt/C)));
   o.jumpY=k==='layup'?Math.max(0,Math.sin(Math.min(1,Math.max(0,jt-.08)/.8)*Math.PI))*.78:jt<.15?0:jt<C?Math.sin((jt-.15)/(C-.15)*Math.PI/2)*1.02:jt<.92?1.02-(jt-C)*.2:Math.max(0,.95*(1-(jt-.92)/.2));
   if(!o.released&&jt>=(k==='layup'?.42:C)){o.released=true;cpuRelease(k)}if(jt>=T){o.jumpT=-1;o.jumpY=0;o.kind=null}}
  else{const T=o.shooting?.9:.7;o.jumpY=Math.max(0,Math.sin(Math.min(1,jt/T)*Math.PI))*(o.shooting?.55:.7);
   if(o.shooting&&!o.released&&jt>=.5){o.released=true;o.releasedAt=.5;cpuRelease('shot')}if(jt>=T){o.jumpT=-1;o.jumpY=0;o.shooting=false;o.kind=null;if(o.kind!=='block')AI.react=-1}}}
 o.anim=pickAnim(o,has,speed,now());
 o.dribble=(o.dribble+dt*(speed>4.5?2.6:2))%1;return speed}
let cpuLevel='normal';try{cpuLevel=localStorage.getItem('nova_hoops_cpu')||'normal'}catch{}
function paintDiff(){for(const b of document.querySelectorAll('.hp-diff button'))b.setAttribute('aria-checked',String(b.dataset.lv===cpuLevel))}
for(const b of document.querySelectorAll('.hp-diff button')){b.setAttribute('role','radio');b.onclick=()=>{cpuLevel=b.dataset.lv;try{localStorage.setItem('nova_hoops_cpu',cpuLevel)}catch{}paintDiff()}}paintDiff();



// ---------- Nova Park: walk around, step into a circle, play ----------
const R={model:null,pos:new THREE.Vector3(0,0,4),vel:new THREE.Vector3(),facing:Math.PI/2,dribble:0,spot:null,mySpot:null,net:null,world:null,others:new Map(),name:'Player',offline:false};
// ---------- make effects and owner tools ----------
const courtById=id=>[...park.courts,park.practice,park.arena].find(c=>c.id===id);
function allPlayers(){const out=[],w=new THREE.Vector3();const push=(id,g)=>{if(g?.parent&&g.visible!==false){g.getWorldPosition(w);out.push({id,group:g,pos:w.clone()})}};
 if(R.model)push(R.net?.id||'me',R.model.group);for(const [id,o] of R.others)push(id,o.model.group);if(opp)push('opp',opp.model.group);for(const a of TG?.actors||[])if(!a.me)push('a'+a.i,a.model.group);return out}
const fx=createFx({knock:(g,from,power)=>knockHook(g,from,power),scene,camera,renderer,quality:()=>(SETTINGS.quality==='auto'?Math.max(.4,tierScale()):({high:1,medium:.65,low:.4,potato:.25})[SETTINGS.quality]??1)*fxStrain(),sfx,shake:a=>{S.shake=Math.max(S.shake||0,a)},players:allPlayers});
// my equipped effect goes off when I score (only effects Nova says I own; others check my signed pass)
// celebration: plays after my make when I picked one (Character tab), or any time with C
function celebrate(manual){const pick=menu.look?.cel&&menu.look.cel!=='off'?menu.look.cel:manual?'flex':null;if(!pick)return;celebrateAs(pick)}
function celebrateAs(pick){const cel={name:'cel_'+pick,until:0};
 if(G.mode==='team'&&TG?.me){cel.until=performance.now()+2400;TG.me.cel=cel;fx.dance(pick,TG.me.model?.group)}else if(G.mode&&me){cel.until=now()+2400;me.cel=cel;fx.dance(pick,me.model?.group)}else if(R.model){cel.until=performance.now()+2400;R.cel=cel;fx.dance(pick,R.model.group)}}
function myGroupNow(){return G.mode==='team'?TG?.me?.model.group:G.mode&&me?me.model.group:R.model?.group}
// the shot that wins the game: my equipped game winner takes over (camera for everyone on this court)
function myMake(kind,pts,win,chosen){setTimeout(()=>celebrate(false),350);const c=court;if(!c)return;const owned=id=>wallet.owned.includes(id);
 // the host already showed my effect to everyone: just play the same one here
 if(!win&&Array.isArray(chosen)){for(const id of chosen.filter(x=>typeof x==='string'&&owned(x)).slice(0,1))fx.make(id,c,{color:getFxColor(id)});return}
 if(win){const fins=getFin().filter(owned);if(fins.length){const id=fins[(Math.random()*fins.length)|0],g=myGroupNow(),at=g?.parent?g.getWorldPosition(new THREE.Vector3()):null,num=String(menu.look?.number??23).slice(0,3),score=typeof win==='string'?win:'';
  fx.make(id,c,{force:true,cam:true,group:g,num,score});if(R.net&&wallet.pass)R.net.shout({t:'fin',id,court:c.id,pass:wallet.pass,at:at?[+at.x.toFixed(2),0,+at.z.toFixed(2)]:null,num,score});return}}
 // owner: the equipped owner effect (Iced Out Bells or Skeleton) takes over on a made 3
 const ofx=ownerFxId();if(pts===3&&ofx&&owned(ofx)){fx.make(ofx,c,{color:getFxColor(ofx)});if(R.net&&wallet.pass)R.net.shout({t:'fx',ids:[ofx],colors:{[ofx]:getFxColor(ofx)},court:c.id,pass:wallet.pass});return}
 const dunks=kind==='dunk'?getDunkFx().filter(owned):[],list=dunks.length?dunks:getFx().filter(owned);if(!list.length)return;
 const ids=[list[0]];
 for(const id of ids)fx.make(id,c,{color:getFxColor(id)});if(R.net&&wallet.pass)R.net.shout({t:'fx',ids,colors:Object.fromEntries(ids.map(id=>[id,getFxColor(id)])),court:c.id,pass:wallet.pass})}
// ---- effects for other players without the extra network trip ----
// Everyone publishes the effects they have on (fxp). When the host of a game sees another player score, it picks
// that player's effect, plays it, and tells the park straight away (before, the shooter heard about the basket
// first and only then told everyone: two trips, about half a second later on school Wi-Fi).
function myFxPicks(){const owned=id=>wallet.owned.includes(id),fxl=getFx().filter(owned).slice(0,8),dl=getDunkFx().filter(owned).slice(0,8),o=ownerFxId(),own=o&&owned(o)?o:'';
 return {fx:fxl,dunk:dl,own,mode:getFxMode()==='all'?'all':'one',c:Object.fromEntries([...fxl,...dl,...(own?[own]:[])].map(id=>[id,String(getFxColor(id)||'').slice(0,20)]))}}
setInterval(()=>{if(R.net&&wallet.pass)R.net.update({fxp:myFxPicks()})},2000);
function fxPickFor(pid,kind,pts){const p=(R.world?.players||[]).find(x=>x.id===pid),f=p?.fxp;if(!f||typeof f!=='object'||!p.pass)return null;const arr=a=>Array.isArray(a)?a.filter(x=>typeof x==='string').slice(0,8):[],col=id=>String(f.c?.[id]||'').slice(0,20);
 if(pts===3&&typeof f.own==='string'&&f.own)return {ids:[f.own],colors:{[f.own]:col(f.own)},pass:p.pass};
 const dunks=kind==='dunk'?arr(f.dunk):[],list=dunks.length?dunks:arr(f.fx);if(!list.length)return null;
 const ids=[list[0]];return {ids,colors:Object.fromEntries(ids.map(i=>[i,col(i)])),pass:p.pass}}
function playFxFor(pid,pk){const c=court;if(!c||!pk)return;for(const id of pk.ids.slice(0,1))fx.make(id,c,{color:pk.colors[id]});R.net?.shout({t:'fx',by:pid,ids:pk.ids,colors:pk.colors,court:c.id,pass:pk.pass})}
// check other players' passes as soon as they arrive, so their first effect isn't held up by the check
const passSeen=new Set();function preCheckPasses(list){for(const p of list||[])if(p?.pass&&!passSeen.has(p.pass)){passSeen.add(p.pass);if(passSeen.size>300)passSeen.clear();readPass(p.pass,p.id).catch(()=>{})}}
const fxGate=new Map();async function onFxMsg(from,d){const who=typeof d.by==='string'&&d.by?d.by:from;if(who===R.net?.id)return;if((fxGate.get(who)||0)>performance.now())return;fxGate.set(who,performance.now()+1500);const p=await readPass(d.pass,who);if(!p)return;const ids=(Array.isArray(d.ids)?d.ids:[d.id]).filter(id=>p.fx.includes(id)).slice(0,1);const c=courtById(d.court);if(!c||!ids.length)return;const at=c.group.getWorldPosition(new THREE.Vector3()),me=R.model?R.model.group.getWorldPosition(new THREE.Vector3()):at;const lite=fxLite()||fxStrain()<.8;if(at.distanceTo(me)<(lite?70:140)&&!(lite&&fx.load()>=4))for(const id of ids)fx.make(id,c,{color:String(d.colors?.[id]||'').slice(0,20)})}
// someone's game winner: verified against their signed pass; the camera only for players in a game on that court
const finGate=new Map();function groupOfPeer(id){if(!id)return null;if(id===R.net?.id)return myGroupNow();if(G.peer===id&&opp)return opp.model.group;const a=G.mode==='team'?TG?.actors?.find(x=>x.id===id):null;return a?.model.group||R.others.get(id)?.model.group||null}
async function onFinMsg(from,d){if((finGate.get(from)||0)>performance.now())return;finGate.set(from,performance.now()+4000);const id=String(d.id||'');if(!id.startsWith('fin_'))return;const p=await readPass(d.pass,from);if(!p||!p.fx.includes(id))return;const c=courtById(d.court);if(!c)return;
 const at=c.group.getWorldPosition(new THREE.Vector3()),mine=R.model?R.model.group.getWorldPosition(new THREE.Vector3()):at,playing=!!(G.mode&&court&&court.id===d.court);if(!playing&&at.distanceTo(mine)>140)return;
 const a=Array.isArray(d.at)&&d.at.length===3?d.at.map(Number):null;fx.make(id,c,{force:true,cam:playing,group:groupOfPeer(from),at:a&&a.every(Number.isFinite)?a:null,num:String(d.num??'').slice(0,3),score:String(d.score||'').slice(0,12)})}
function previewFx(id){if(id.startsWith('fin_')){S.preview={high:false,until:clock.elapsedTime+7.6,court:park.courts[0]};sfx.initAudio();fx.make(id,park.courts[0],{force:true,cam:true,num:String(menu.look?.number??23)});return}S.preview={high:['owner_bells','owner_rackstar','energyclash','twinorbs','firebird','eclipse','coderain','dunk_galaxy','nebula','crimsonmoon','starfall','bigbang','heavensgate','prismcollapse','dragonstorm','kraken','timestop','planetfall','rifteye','thousandcuts','crystalspire','spiritkoi','celestial','cosmicbloom','goldenhour','dunk_titan','dunk_star'].includes(id)||/^(secret_|beast_|ani_|x_|dunk_beast|dunk_ani)/.test(id),until:clock.elapsedTime+({secret_toll:13.4,secret_2093:13,secret_halo:13,secret_horizon:13,secret_totem:13,secret_abduct:13,secret_flatline:13,secret_rockstar:13,secret_turbo:13,secret_3g:13.4,bigbang:7,heavensgate:6.5,abyss:6,dragonstorm:9.4,kraken:6.4,timestop:7.2,planetfall:7.6,rifteye:7,thousandcuts:5,crystalspire:6.2,spiritkoi:6.6,owner_bells:10,owner_skeleton:13.6,owner_che:20.4,owner_gyno:20.4,owner_rackstar:20.4,energyclash:7.2,beast_trex:7.4,beast_whale:8.2,beast_bronto:7,beast_turtle:7,beast_wolf:6.4,beast_kitsune:6,beast_mammoth:5.8,beast_gorilla:5.8,ani_gather:6.6,ani_domain:6,ani_crimson:5.6,x_bassdrop:6,x_ufo:6.5,x_tsunami:6.2,twinorbs:7.8,eclipse:8,firebird:6.6,fireflies:6.4,blizzard:6.2,coderain:6.2,dunk_split:5.6}[id]||5.6),court:park.courts[0]};sfx.initAudio();fx.make(id,park.courts[0],{force:true,color:getFxColor(id)})}
const owner=createOwner({scene,camera,fx,sfx,wallet,ctx:{canvas,myId:()=>R.net?.id||null,myModel:()=>R.model,myFacing:()=>R.facing,myPos:()=>({x:+R.pos.x.toFixed(2),z:+R.pos.z.toFixed(2)}),
 players:()=>(R.world?.players||[]).filter(p=>p.id!==R.net?.id).map(p=>({id:p.id,name:p.name||'Player'})),groupOf:id=>id&&id===R.net?.id?R.model?.group:R.others.get(id)?.model.group,
 nameOf:id=>(R.world?.players||[]).find(p=>p.id===id)?.name||'Someone',shout:d=>R.net?.shout(d),leavePark:()=>{try{R.net?.close()}catch{}R.net=null;R.offline=true;R.world={players:[],courts:{}}},
 labCourt:()=>nearCourt(),
 celebrate:name=>celebrateAs(name),
 roaming:()=>!G.mode&&!!R.model,teleport:(x,z)=>{R.pos.set(x,0,z);R.vel.set(0,0,0)},knockUp:p=>knockUp(p),bellFly:d=>bellFly(d),isRoaming:id=>{const p=(R.world?.players||[]).find(x=>x.id===id);return !!p&&!p.court},powers:()=>({fly:!!R.fly,eyes:!!R.pow?.eyes,big:!!R.pow?.big}),setPower:(k,v)=>setPower(k,v),eyePositions:()=>eyePositions(),
  slamDive:cb=>{if(G.mode||!R.model)return;if(R.y>.8){R.fly=false;R.air={vx:0,vz:0,vy:-46,spin:0,spinRate:0,hold:0,onLand:cb}}else cb({x:+R.pos.x.toFixed(2),z:+R.pos.z.toFixed(2)})},
  respawn:()=>{if(!G.mode&&R.model){R.pos.set((Math.random()-.5)*6,0,4+(Math.random()-.5)*4);R.vel.set(0,0,0);fx.burst(R.pos.clone().setY(1),.38,120,6);callout('Back on the court','white')}},setWeather:(w,ms)=>{ownerWeather={w,until:Date.now()+ms};applyWeather()},callout,clearKeys:()=>keys.clear(),skipPause:()=>{pauseSkip=true},relock:()=>lockMouse()}});
wallet.on(w=>{const b=$('hp-owner');if(b)b.hidden=!w.owner});
const tag=(text,color='#fff')=>{const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.fillStyle='rgba(8,9,14,.7)';g.beginPath();g.roundRect?g.roundRect(8,10,240,44,22):g.rect(8,10,240,44);g.fill();g.fillStyle=color;g.font='800 26px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(text.slice(0,16),128,33);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.scale.set(1.05,.26,1);s.renderOrder=10;return s};
const JERSEYS=[0x6d4cff,0xff7a2f,0x1f9e69,0xd9445a,0x3c9dff,0x111318,0xf2f2f2,0x8a2be2];
const hashCol=id=>JERSEYS[[...String(id)].reduce((a,c)=>a+c.charCodeAt(0),0)%JERSEYS.length];
for(const c of [...park.courts,park.practice,park.arena])for(const s of c.spots)s.world=c.group.localToWorld(s.local.clone());
const prompt=(html)=>{const p=$('hp-prompt');p.hidden=!html;if(html)p.innerHTML=html};
function spotStatus(c,s){const st=R.world?.courts?.[c.id];return {taken:st?.spots?.[s.index]||null,playing:st?.status==='playing'}}
// ---- flying through the air (launched, belled, bombed) and owner powers ----
// knocks: my player flies for real (camera follows, everyone sees it); other park walkers do it on their own screen
function knockHook(g,from,power){if(R.model&&g===R.model.group&&!G.mode){knockFrom(from,power);return true}for(const [id,o] of R.others)if(o.model.group===g){const p=(R.world?.players||[]).find(x=>x.id===id);if(p&&!p.court)return true}return false}
function knockFrom(from,power){let dx=R.pos.x-from.x,dz=R.pos.z-from.z,d=Math.hypot(dx,dz);if(d<.01){const a=Math.random()*6.3;dx=Math.cos(a);dz=Math.sin(a);d=1}R.fly=false;R.air={vx:dx/d*power*.7,vz:dz/d*power*.7,vy:power*.75,spin:0,spinRate:9,hold:0};R.y=Math.max(R.y,.05)}
function knockUp(power){R.fly=false;R.air={vx:(Math.random()-.5)*4,vz:(Math.random()-.5)*4,vy:power,spin:0,spinRate:8,hold:0};R.y=Math.max(R.y,.05)}
function bellFly(dir){R.fly=false;R.air={hold:1.9,liftTo:7,vx:dir.x*30,vz:dir.z*30,vy:13,spin:0,spinRate:14};R.vel.set(0,0,0)}
function respawnMe(msg){R.air=null;R.y=0;R.fly=false;R.pos.set((Math.random()-.5)*6,0,4+(Math.random()-.5)*4);R.vel.set(0,0,0);fx.burst(R.pos.clone().setY(1),.38,120,6);callout(msg||'Back on the court','white')}
R.y=0;R.pow={eyes:false,big:false};
function airStep(dt,m){const a=R.air;if(!a)return;
 if(a.hold>0){a.hold-=dt;R.y+=(a.liftTo-R.y)*Math.min(1,dt*3)}else{a.vy-=18*dt;R.pos.x+=a.vx*dt;R.pos.z+=a.vz*dt;R.y+=a.vy*dt;a.spin+=dt*a.spinRate;const dr=Math.pow(.995,dt*60);a.vx*=dr;a.vz*=dr}
 if(R.y<=0&&a.hold<=0&&a.vy<0){R.y=0;R.air=null;const out=Math.abs(R.pos.x)>145||Math.abs(R.pos.z)>145;if(a.onLand){a.onLand({x:+R.pos.x.toFixed(2),z:+R.pos.z.toFixed(2)});return}
  if(out)respawnMe('You flew out of the park');else{fx.body(m.group,'fall',1.3);sfx.bounce?.(1);S.shake=Math.max(S.shake||0,.35)}}}
// owner red eyes, on whichever model they belong to
const EYES=new Map();let EYEGLOW=null;function setEyes(g,on){let e=EYES.get(g);if(!on){if(e){e.parent?.remove(e);EYES.delete(g)}return}if(e&&e.parent)return;let head=null;g.traverse(o=>{if(!head&&o.userData?.head)head=o.userData.head});if(!head)return;
 e=new THREE.Group();const core=new THREE.MeshBasicMaterial({color:0xff2a2a});EYEGLOW||=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.3,'rgba(255,255,255,.5)');gr.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();for(const s of [-1,1]){const b=new THREE.Mesh(new THREE.SphereGeometry(.016,10,8),core);b.position.set(.103,.128,s*.034);e.add(b);const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:EYEGLOW,color:0xff2020,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));gl.scale.setScalar(.09);gl.position.copy(b.position).x+=.01;e.add(gl)}
 head.add(e);EYES.set(g,e)}
function eyePositions(){const e=EYES.get(R.model?.group);if(!e)return [R.model.group.getWorldPosition(new THREE.Vector3()).setY(1.9)];return e.children.filter(o=>o.isMesh).map(o=>o.getWorldPosition(new THREE.Vector3()))}
function setPower(k,v){if(!wallet.owner)return;if(k==='fly'){R.fly=!!v;if(R.fly){R.air=null;if(R.y<.5)R.y=1.2}else if(R.y>0)R.air={vx:R.vel.x,vz:R.vel.z,vy:0,spin:0,spinRate:0,hold:0}}else R.pow[k]=!!v}
function updateRoam(dt){const m=R.model;if(!m)return;
 if(!wallet.owner){R.fly=false;R.pow.eyes=R.pow.big=false}airStep(dt,m);if(!R.model)return;
 if(R.fly&&!R.air){const v=(keys.has('Space')?1:0)-(keys.has('KeyX')?1:0);R.y=Math.max(0,Math.min(70,R.y+v*10*dt))}
 m.group.scale.setScalar(R.pow.big?2.6:1);setEyes(m.group,R.pow.eyes);
 const inX=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),inZ=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);
 const want=fwd().multiplyScalar(inZ).add(right().multiplyScalar(inX));if(want.lengthSq()>1)want.normalize();if(fx.isDown(m.group)||R.air)want.set(0,0,0);const sprint=keys.has('ShiftLeft')||keys.has('ShiftRight');
 if(stepVel(R.vel,want.multiplyScalar(R.fly?(sprint?20:11):sprint?6.6:4.3),dt)&&!R.fly&&performance.now()>(R.squeakAt||0)){sfx.squeak(.35);R.squeakAt=performance.now()+450}if(R.air)R.vel.set(0,0,0);else{R.pos.addScaledVector(R.vel,dt);R.pos.x=Math.max(-145,Math.min(145,R.pos.x));R.pos.z=Math.max(-145,Math.min(145,R.pos.z));if(R.y<3.4)park.collide(R.pos,.35)}for(const [,o] of R.others){if(!o.model.group.visible)continue;const dx=R.pos.x-o.pos.x,dz=R.pos.z-o.pos.z,dd=Math.hypot(dx,dz);if(dd<.7&&dd>1e-4){R.pos.x+=dx/dd*(.7-dd);R.pos.z+=dz/dd*(.7-dd)}}
 const speed=Math.hypot(R.vel.x,R.vel.z);if(speed>.4){const t=Math.atan2(-R.vel.z,R.vel.x);let d=t-R.facing;d=Math.atan2(Math.sin(d),Math.cos(d));const mx=dt*(speed>4.5?7:12);R.facing+=Math.max(-mx,Math.min(mx,d*Math.min(1,dt*14)))}
 R.dribble=(R.dribble+dt*(speed>4.5?2.6:2))%1;const high=R.fly&&R.y>.3;m.group.visible=!casinoView();m.group.position.set(R.pos.x,R.y,R.pos.z);m.group.rotation.y=R.facing;leanInto(m,R,R.facing,speed,dt);m.group.rotation.z=R.air?R.air.spin:high?-Math.min(1.1,speed/9):0;const celOn=R.cel&&R.cel.until>performance.now()&&speed<.6;m.setState(R.air?'stumble':high?'fly':celOn?R.cel.name:owner.gunOn?(speed>.6?'run':'idle'):(speed>.6?'dribble_run':'dribble'));m.update(dt,speed,{dribble:R.dribble,hand:'R'});
 if(R.ball&&!owner.gunOn&&!celOn&&!R.air&&!high){R.ball.mesh.visible=R.ball.shadow.visible=true;dribbleAt(m,R.pos,R.facing,R.dribble,speed,R.ball,R)}else if(R.ball)R.ball.mesh.visible=R.ball.shadow.visible=false;
 // which circle am I standing in?
 let here=null;for(const c of [...park.courts,park.practice,park.arena])for(const s of c.spots)if(Math.hypot(s.world.x-R.pos.x,s.world.z-R.pos.z)<.62)here={c,s};
 if(R.mySpot&&(!here||here.s!==R.mySpot.s)){leaveSpot()}if(here?.c===park.practice&&R.mySpot)leaveSpot();
 R.spot=here;
 {const pc=park.practice,lp=pc.group.worldToLocal(R.pos.clone()),b=pc.bounds,inside=lp.x>b.minX+.2&&lp.x<b.maxX-.2&&lp.z>b.minZ+.2&&lp.z<b.maxZ-.2;
  if(inside&&!R.practiceCool&&!R.mySpot){playOnCourt(pc,{practice:true});if(me){me.pos.set(Math.min(Math.max(lp.x,b.minX+.5),b.maxX-.5),0,Math.min(Math.max(lp.z,b.minZ+.5),b.maxZ-.5));me.facing=Math.atan2(-me.pos.z,RIM_X-me.pos.x)}return}if(!inside)R.practiceCool=false}
 let st=null;for(const c of [...casino.stations,...locker.stations,...shop.stations])if(Math.hypot(c.world.x-R.pos.x,c.world.z-R.pos.z)<(c.kind==='locker'||c.kind==='shop'?1.1:.75))st=c;R.station=st;
 {let best=null,bd=3.5;if(R.net&&!R.offline)for(const [id,o] of R.others){if(!o.model.group.visible)continue;const d=Math.hypot(o.pos.x-R.pos.x,o.pos.z-R.pos.z);if(d<bd){const p=(R.world?.players||[]).find(x=>x.id===id);if(p&&!p.court){bd=d;best={peer:id,name:p.name||'Player',pass:p.pass||null}}}}R.tradeNear=best;trade.hint(best)}
if(lockerOpen()&&st?.kind!=='locker')closeLocker();if(shopOpen()&&st?.kind!=='shop'&&!R.menuShop)closeShop();
 if(st&&!lockerOpen()&&!shopOpen()&&!casinoView())prompt('<b>'+st.title+'</b><span><kbd>E</kbd> '+(st.kind==='locker'?'your effects, dances, auras and jerseys':st.kind==='shop'?'open crates for new effects, dunks and dances':'play with Nova Coins')+'</span>');
 else if(here&&here.c===park.arena)prompt(arenaPrompt(here.s));
 else if(here&&here.c===park.practice)prompt('<b>SHOOTAROUND · practice hoop</b><span><kbd>E</kbd> grab a ball and shoot</span>');
 else if(here){const {taken,playing}=spotStatus(here.c,here.s),mine=R.mySpot&&R.mySpot.s===here.s,n=here.c.size;
  const teams=here.c.def.full?'Full court':'Half court',filled=R.world?.courts?.[here.c.id]?.spots?.filter(Boolean).length||0;
  if(playing&&!mine)prompt('<b>'+(here.c.def.label||here.c.id).toUpperCase()+' · game in progress</b><small>Wait for it to finish</small>');
  else if(taken&&!mine)prompt('<b>Spot taken</b><small>Try another circle</small>');
  else if(mine)prompt('<b>'+(here.c.def.label||here.c.id).toUpperCase()+' · waiting for players '+filled+'/'+(n*2)+'</b><span><kbd>E</kbd> start now with bots <kbd>Q</kbd> leave</span>');
  else prompt('<b>'+(here.c.def.label||here.c.id).toUpperCase()+' · '+teams+' · team '+(here.s.team?'Orange':'Purple')+'</b><span><kbd>E</kbd> play vs bots <kbd>Q</kbd> wait for players</span>')}
 else prompt('');
 R.net?.update({ow:wallet.owner?{f:R.fly?1:0,e:R.pow.eyes?1:0,b:R.pow.big?1:0}:null,g:null,jy:+R.y.toFixed(2),st:-1,x:+R.pos.x.toFixed(2),z:+R.pos.z.toFixed(2),vx:+R.vel.x.toFixed(2),vz:+R.vel.z.toFixed(2),f:+R.facing.toFixed(2),a:celOn?R.cel.name:speed>.6?'dribble_run':'dribble',d:+R.dribble.toFixed(2),court:R.mySpot?.c.id||(R.spot?.c===park.arena&&R.spot.s.mode!=='play'?'vote:'+R.spot.s.mode:null)});
 // camera behind the player in the world
 const up=Math.max(0,-S.pitch);camK.big+=((R.pow?.big?2.2:1)-camK.big)*(1-Math.exp(-dt*4));const big=camK.big,bk=-5.6*big*(1-up*.45);camFollow(R.pos.x,R.pos.z,dt);camPos.set(camFoc.x+camF.x*bk,Math.max(.45,1.7*big+S.pitch*6)+(R.y||0),camFoc.z+camF.z*bk);camera.position.copy(camPos);// a fence between me and the camera: come in a little, and rise enough to look over it (fences are 3.2 m)
 {const t=park.camHit(R.pos.x,R.pos.z,camPos.x,camPos.z);if(t<1){const k=Math.max(.55,t-.06);camera.position.x=R.pos.x+(camPos.x-R.pos.x)*k;camera.position.z=R.pos.z+(camPos.z-R.pos.z)*k;if(k>t)camera.position.y=Math.min(7.5,Math.max(camera.position.y,1.6+1.8*k/Math.max(t,.05)))}}if(S.shake>0){S.shake=Math.max(0,S.shake-dt);camera.position.x+=(Math.random()-.5)*S.shake*.25;camera.position.y+=(Math.random()-.5)*S.shake*.25}look.set(camFoc.x,1.4*big+up*10+(R.y||0),camFoc.z).addScaledVector(camF,2.4+up*4);camera.lookAt(look);const vw=lockerOpen()?locker.view:casinoView();if(vw){lkCam.lerp(vw.pos,1-Math.exp(-dt*3));lkLook.lerp(vw.look,1-Math.exp(-dt*3));camera.position.copy(lkCam);camera.lookAt(lkLook)}else{lkCam.copy(camera.position);lkLook.copy(look)}}
function roamKey(code){if(!G.mode&&code==='KeyT'&&R.tradeNear){trade.open(R.tradeNear);return}if(!G.mode&&R.station&&code==='KeyE'){openStation(R.station);return}if(!G.mode&&code==='KeyI'){invite();return}if(G.mode||!R.spot)return;if(R.spot.c===park.arena){if(code==='KeyE'&&R.spot.s.mode==='play')startMode(featured);return}if(R.spot.c===park.practice){if(code==='KeyE')playOnCourt(park.practice,{practice:true});return}const {c,s}=R.spot,{taken,playing}=spotStatus(c,s),mine=R.mySpot&&R.mySpot.s===s;if(playing&&!mine)return;
 if(code==='KeyE'){if(!R.net||R.offline){const sp=Array(c.size*2).fill(null);sp[s.index]='me';playOnCourt(c,{bots:true,spots:sp});return}
  if(taken&&!mine)return;if(!mine){R.net.court('join',c.id,s.index);R.mySpot={c,s}}if(c.size>1)callout('Starting in 3 s · bots fill the empty spots','white');setTimeout(()=>R.net.court('bots',c.id),120)}
 if(code==='KeyQ'){if(mine){leaveSpot();return}if(taken||!R.net||R.offline){if(!R.net||R.offline)callout('Offline: you can only play bots','white');return}R.net.court('join',c.id,s.index);R.mySpot={c,s};callout('Waiting for players…','white')}}
function leaveSpot(){if(R.mySpot&&R.net)R.net.court('leave',R.mySpot.c.id);R.mySpot=null}
// ---- games other people are playing: their bots and ball, so the park sees the whole game ----
// I share it when my game is the one in charge of the ball: CPU / practice games, the host of a 1v1, the runner of a team game
function gameView(){if(!court||!G.mode)return {g:null};const host=G.mode==='team'?R.teamAuth:G.mode!=='guest';if(!host)return {g:null};
 const W=v=>court.group.localToWorld(v.clone()),r=n=>+n.toFixed(2),bots=G.mode==='team'?(TG?.actors||[]).filter(a=>a.bot):G.mode==='cpu'&&opp?[opp]:[];
 const b=W(ball.pos),o=bots.map(a=>{const p=W(a.pos);return [r(p.x),r(p.z),r(a.facing+court.def.rot),a.anim||'idle',r(a.jumpY||0),a.jumpT>=0?r(a.jumpT):-1,a.releasedAt??null,a.hand||'R',r(a.dribble||0)]});
 const key=court.id+':'+bots.map(a=>a.look?a.look.hair+a.look.skin+a.look.jersey:'x').join('|');
 return {g:{c:court.id,b:[r(b.x),r(b.y),r(b.z)],o},gl:bots.length?{k:key,L:bots.map(a=>a.look||null)}:null}}
function syncViews(dt,p,o){const g=p.g,mineCourt=court&&g&&g.c===court.id;
 if(!g||mineCourt){if(o.view){for(const m of o.view.bots)scene.remove(m.model.group);scene.remove(o.view.ball.mesh,o.view.ball.shadow);o.view=null}return}
 const V=o.view||(o.view={ball:createBall(scene),bots:[],key:null,bp:new THREE.Vector3(g.b[0],g.b[1],g.b[2])});
 // (re)build the bots when the count changes or their looks arrive
 const key=(p.gl?.k||'')+':'+g.o.length;if(V.key!==key||V.bots.length!==g.o.length){for(const m of V.bots)scene.remove(m.model.group);V.key=key;
  V.bots=g.o.map((x,i)=>{const look=p.gl?.L?.[i];const model=createPlayer(scene,look?{...look}:lookFor('bot'+i+p.id,{jersey:i%2?0xff7a2f:0x6d4cff}));return {model,pos:new THREE.Vector3(x[0],0,x[1]),facing:x[2],sm:{},seen:null,jy:0,st:-1,lastSt:null}})}
 g.o.forEach((x,i)=>{const m=V.bots[i];if(!m)return;const sig=x[0]+','+x[1];if(sig!==m.seen||p.s!==m.ss){m.seen=sig;m.ss=p.s;heard(m.sm,x[0],x[1])}
  const sp=follow(m.sm,m.pos,dt,.2);let d=x[2]-m.facing;d=Math.atan2(Math.sin(d),Math.cos(d));m.facing+=d*Math.min(1,dt*12);m.jy+=(x[4]-m.jy)*Math.min(1,dt*20);m.st=x[5]>=0?(m.lastSt===x[5]?m.st+dt:x[5]):-1;m.lastSt=x[5];
  m.model.group.position.set(m.pos.x,m.jy,m.pos.z);m.model.group.rotation.y=m.facing;const anim=ANIM_RE.test(x[3]||'')?x[3]:'idle';if(anim!==m.lastAnim&&anim.startsWith('cel_'))fx.dance(anim.slice(4),m.model.group);m.lastAnim=anim;m.model.setState(anim);
  m.model.update(dt,anim.includes('run')?Math.max(1.5,sp):0,{dribble:x[8]||0,hand:x[7]||'R',shotT:m.st>=0?m.st:0,releasedAt:x[6],fs:sp,ls:0})});
 // the ball glides between updates (it moves fast, so ease quickly)
 V.bp.lerp(new THREE.Vector3(g.b[0],g.b[1],g.b[2]),Math.min(1,dt*18));V.ball.mesh.visible=V.ball.shadow.visible=true;V.ball.place(V.bp)}
// other players walking around the park
function syncOthers(dt){const list=R.world?.players||[];const seen=new Set();
 for(const p of list){if(p.id===R.net?.id)continue;seen.add(p.id);let o=R.others.get(p.id);
  if(!o){const model=createPlayer(scene,p.look?{...p.look}:lookFor(p.name||p.id,{jersey:hashCol(p.id),number:((p.name||p.id).length*7)%40+1}));const label=tag(p.name||'Player');model.group.add(label);label.position.y=2.35;o={model,pos:new THREE.Vector3(p.x,0,p.z),facing:p.f||0,ball:createBall(scene),ph:0,lref:p.look,lk:JSON.stringify(p.look||null)};R.others.set(p.id,o)}
  // their look changed (new jersey, face, colours): rebuild their model in place
  else if(p.look&&p.look!==o.lref){o.lref=p.look;const k=JSON.stringify(p.look);if(k!==o.lk){o.lk=k;swapModel(o,createPlayer(scene,{...p.look}))}}
  o.target=p;if(p.s!==o.seen||p.x!==o.lx||p.z!==o.lz){o.seen=p.s;o.lx=p.x;o.lz=p.z;heard(o,p.x,p.z,p.vx,p.vz)}}
 for(const [id,o] of R.others){if(!seen.has(id)){scene.remove(o.model.group);disposeModel(o.model.group,true);scene.remove(o.ball.mesh);scene.remove(o.ball.shadow);disposeModel(o.ball.mesh);disposeModel(o.ball.shadow);if(o.view){for(const m of o.view.bots)scene.remove(m.model.group);scene.remove(o.view.ball.mesh,o.view.ball.shadow)}R.others.delete(id);continue}const p=o.target,k=1-Math.exp(-dt*8);try{syncViews(dt,p,o)}catch(e){console.warn('view',e)}
  const hidden=(G.mode&&opp&&G.peer===id)||(G.mode==='team'&&!!R.teamIds?.has(id)),playing=!!p.court&&['shoot','layup','dunk','cross','spin','stepback','stumble'].includes(p.a);o.model.group.visible=!hidden;o.ball.mesh.visible=o.ball.shadow.visible=!hidden&&!p.court;if(hidden)continue;
  const nsp=follow(o,o.pos,dt);let d=(p.f||0)-o.facing;d=Math.atan2(Math.sin(d),Math.cos(d));o.facing+=d*k;
  {const ow=p.ow&&theirOwner(id)?p.ow:null;o.model.group.scale.setScalar(ow?.b?2.6:1);setEyes(o.model.group,!!ow?.e);o.model.group.rotation.z=p.a==='fly'?-Math.min(1.1,(o.spd||0)/9):p.a==='stumble'&&(p.jy||0)>.6?(o.model.group.rotation.z||0)+dt*10:0}o.jy=(o.jy||0)+((p.jy||0)-(o.jy||0))*Math.min(1,dt*20);o.st=p.st>=0?(o.lastSt===p.st?o.st+dt:p.st):-1;o.lastSt=p.st;o.model.group.position.set(o.pos.x,o.jy,o.pos.z);o.model.group.rotation.y=o.facing;{const sh=camera.getWorldPosition(TMPC).distanceToSquared(o.model.group.getWorldPosition(TMPV))<SHADOW_D2;if(sh!==o.sh){o.sh=sh;o.model.group.traverse(m=>{if(m.isMesh)m.castShadow=sh})}}const anim=ANIM_RE.test(p.a||'')?p.a:'idle';if(anim!==o.lastAnim&&anim.startsWith('cel_'))fx.dance(anim.slice(4),o.model.group);o.lastAnim=anim;o.model.setState(anim);o.spd=(o.spd||0)+(Math.min(9,nsp)-(o.spd||0))*Math.min(1,dt*8);const osp=anim.includes('run')?Math.max(1.2,o.spd):0;o.ph=(o.ph+dt*(osp>4?2.6:2))%1;o.model.update(dt,osp,{dribble:o.ph,hand:'R',shotT:o.st>=0?o.st:0,releasedAt:p.ra??null,fs:osp?osp:0,ls:0});if(o.ball.mesh.visible)dribbleAt(o.model,o.pos,o.facing,o.ph,osp,o.ball,null)}}
// bounce a ball beside a walker's right hand (world space); plays the bounce sound for my own ball
function dribbleAt(model,pos,facing,ph,speed,b,owner){const h=new THREE.Vector3();model.hand(h,'R');const side=new THREE.Vector3(Math.sin(facing),0,Math.cos(facing)),ahead=new THREE.Vector3(Math.cos(facing),0,-Math.sin(facing));
 const top=Math.max(.7,h.y-.06),y=BALL_R+(top-BALL_R)*Math.abs(Math.cos(ph*Math.PI));b.place(new THREE.Vector3(pos.x+side.x*.38+ahead.x*(.28+speed*.05),y,pos.z+side.z*.38+ahead.z*(.28+speed*.05)));b.spinAlong(ahead,.016*speed/BALL_R);
 if(owner){const was=owner.prevPh??ph;if(was<.5&&ph>=.5)sfx.bounce(.4+Math.min(.3,speed*.04));owner.prevPh=ph}}
function onWorld(w){if(w.wx&&w.wx!==R.parkWeather){R.parkWeather=w.wx;applyWeather()}const old=new Map((R.world?.players||[]).map(p=>[p.id,p]));for(const p of w.players||[]){const o=old.get(p.id);if(o){if(p.look===undefined&&o.look)p.look=o.look;if(p.name===undefined&&o.name)p.name=o.name;if(p.pass===undefined&&o.pass)p.pass=o.pass;if(p.fxp===undefined&&o.fxp)p.fxp=o.fxp;if(p.mu===undefined&&o.mu!==undefined)p.mu=o.mu}if(o&&o.s!=null&&(p.s==null||p.s<o.s)){const {look,name}=p;Object.assign(p,o,look?{look}:{},name?{name}:{})}}R.world=w;preCheckPasses(w.players);{const near=new URLSearchParams(location.search).get('near');if(near&&!R.nearDone&&R.model){const p=w.players?.find(x=>x.id===near);if(p){R.nearDone=true;R.pos.set(p.x+1.6,0,p.z+1.6);callout('You joined '+(p.name||'your friend'),'white')}}}$('hp-online').textContent=(w.players?.length||1)+' online';
 for(const c of park.courts){const st=w.courts?.[c.id];for(const s of c.spots)s.taken=st?.spots?.[s.index]||null;if(!(G.mode&&court===c)){const n=st?.spots?.filter(Boolean).length||0;st?.status==='playing'?c.sign.draw((c.def.label||c.id).toUpperCase(),'GAME ON','#ffb38a'):c.sign.draw((c.def.label||c.id).toUpperCase(),n?'WAITING '+n+'/'+c.size*2:'OPEN · '+c.size*2+' SPOTS',n?'#9fe3bd':'#ffffff')}
  {const n2=st?.spots?.filter(Boolean).length||0;st?.status==='playing'?c.mark('GAME ON','#ffb38a'):st?.status==='starting'?c.mark('BOTS FILL IN 3s · JOIN NOW','#ffd0a8'):c.mark(n2?'WAITING '+n2+'/'+c.size*2:'OPEN','#9fe3bd')}}
 // the other player in my game left the park
 if(G.mode&&G.peer&&!w.players?.some(p=>p.id===G.peer)&&!G.over)onClose()}
// minimap: courts, me (white arrow), everyone else (dots)
const MAP={x0:-72,x1:72,z0:-52,z1:54};
function drawMinimap(){const cv=$('hp-minimap');if(!cv)return;const g=cv.getContext('2d'),W=cv.width,C=W/2,sc=C/58;
 // centred on me and turned with the camera, so "up" is always where I'm looking
 const tm=G.mode==='team'?TG?.me:G.mode?me:null,mePos=tm&&court?court.group.localToWorld(tm.pos.clone()):R.pos,yaw=S.yaw+(tm&&court?-court.def.rot:0);
 const ca=Math.cos(yaw),sa=Math.sin(yaw),P=(x,z)=>{const dx=x-mePos.x,dz=z-mePos.z;return [C+(-dx*sa+dz*ca)*sc,C-(dx*ca+dz*sa)*sc]};
 const poly=(pts,fill,stroke)=>{g.beginPath();pts.forEach(([a,b],i)=>i?g.lineTo(a,b):g.moveTo(a,b));g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}};
 const box=(x0,z0,x1,z1,fill,stroke)=>poly([P(x0,z0),P(x1,z0),P(x1,z1),P(x0,z1)],fill,stroke);
 g.clearRect(0,0,W,W);g.save();g.beginPath();g.arc(C,C,C-2,0,7);g.clip();
 g.fillStyle='#2c3d28';g.fillRect(0,0,W,W);
 {const [cx,cy]=P(0,0);g.strokeStyle='rgba(60,62,68,.95)';g.lineWidth=9*sc;g.beginPath();g.arc(cx,cy,119*sc,0,7);g.stroke()}
 for(const m of park.mapShapes||[]){if(m.rect){const [x0,x1,z0,z1]=m.rect;box(x0,z0,x1,z1,m.color)}else if(m.circle){const [x,z,r]=m.circle,[a,b]=P(x,z),[a2,b2]=P(x+r,z);g.fillStyle=m.color;g.beginPath();g.arc(a,b,Math.hypot(a2-a,b2-b),0,7);g.fill()}}
 const icon=(x,z,glyph,color)=>{const [a,b]=P(x,z);g.fillStyle='rgba(8,9,14,.85)';g.beginPath();g.arc(a,b,8,0,7);g.fill();g.strokeStyle=color;g.lineWidth=1.5;g.stroke();g.fillStyle=color;g.font='bold 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(glyph,a,b+.5)};
 for(const c of [...park.courts,park.practice,park.arena]){const x0=c.def.full?-14.3:0,x1=14.3,L=(x,z)=>c.group.localToWorld(new THREE.Vector3(x,0,z));const pts=[L(x0,-7.6),L(x1,-7.6),L(x1,7.6),L(x0,7.6)].map(v=>P(v.x,v.z));
  poly(pts,c.def.paint,'rgba(255,255,255,.55)');const ctr=L((x0+x1)/2,0),[a,b]=P(ctr.x,ctr.z),st=R.world?.courts?.[c.id];
  g.fillStyle='#fff';g.font='bold 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(c===park.practice?'SHOOT':c===park.arena?'★':(c.def.label||c.id).toUpperCase(),a,b);
  if(st?.status==='playing'){g.fillStyle='#ff7a2f';g.beginPath();g.arc(a+12,b-8,3,0,7);g.fill()}}
 {const cg=casino.group,L=(x,z)=>cg.localToWorld(new THREE.Vector3(x,0,z));poly([L(-12,-9),L(12,-9),L(12,9),L(-12,9)].map(v=>P(v.x,v.z)),'#1d1b26','rgba(255,122,47,.8)');const c0=L(0,0);icon(c0.x,c0.z,'$','#d8b25a')}
 {const w=locker.group.position,[a,b]=P(w.x,w.z);g.fillStyle='#6d4cff';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.roundRect(a-6,b-6,12,12,3);g.fill();g.stroke();g.fillStyle='#fff';g.font='900 9px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('L',a,b+.5)}for(const [id,o] of R.others){const [a,b]=P(o.pos.x,o.pos.z);g.fillStyle='#'+new THREE.Color(hashCol(id)).getHexString();g.strokeStyle='#000';g.lineWidth=1;g.beginPath();g.arc(a,b,3.2,0,7);g.fill();g.stroke()}
 // me: arrow in the middle pointing the way I face
 {const fw=tm&&court?tm.facing+court.def.rot:R.facing,[ax,ay]=P(mePos.x+Math.cos(fw)*3,mePos.z-Math.sin(fw)*3),ang=Math.atan2(ay-C,ax-C);g.save();g.translate(C,C);g.rotate(ang);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=1.2;g.beginPath();g.moveTo(8,0);g.lineTo(-5,5);g.lineTo(-2,0);g.lineTo(-5,-5);g.closePath();g.fill();g.stroke();g.restore()}
 g.restore();
 // rim + north marker
 g.strokeStyle='rgba(255,255,255,.85)';g.lineWidth=2;g.beginPath();g.arc(C,C,C-2,0,7);g.stroke();
 {const [nx,ny]=P(mePos.x,mePos.z-500),a=Math.atan2(ny-C,nx-C),x=C+Math.cos(a)*(C-11),y=C+Math.sin(a)*(C-11);g.fillStyle='#ff7a2f';g.beginPath();g.arc(x,y,8,0,7);g.fill();g.fillStyle='#0a0b0f';g.font='bold 10px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText('N',x,y+.5)}}
// ---------- Nova Coins ----------
// a finished park game moves the win streak (the HUD chip and badge update; a new tier gets a banner)
function streakEnd(won){const r=recordResult(!!won);auraSent=0;if(won&&r.cur>=2&&!r.newTier)setTimeout(()=>callout(r.cur+' wins in a row','green'),1400);if(!won&&r.lost>=3)callout('Streak of '+r.lost+' ended','white')}
streakHud();
// trading: T next to another player in the park
const trade=initTrade({wallet,net:()=>R.net,callout,sfx,onOpen:()=>{pauseSkip=true;document.exitPointerLock?.();keys.clear();R.vel.set(0,0,0)},onClose:()=>lockMouse()});
function reward(mode,bots=G.mode==='cpu'){wallet.win(mode,bots).then(r=>{callout('+'+fmtC(r.pay)+' Nova Coins','green');sfx.cheer(.8)}).catch(e=>callout(/sign in/i.test(e.message)?'Sign in to Nova to earn Nova Coins':e.message,'white'))}
wallet.on(w=>{const el=$('hp-coins');if(el)el.textContent=w.coins==null?(w.signedIn===false?'Sign in to earn Nova Coins':''):fmtC(w.coins)+' Nova Coins'});
// ---------- casino ----------
// ---- Nova Locker ----
// promos for the billboards: the top items of every kind, plus a few headlines
function shopPromos(){const tierCol={Common:['#9aa3b5','#ffffff','#5a6070'],Rare:['#3c9dff','#9fd4ff','#ffffff'],Epic:['#a66bff','#ff3dd6','#ffffff'],Legendary:['#ff7a2f','#ffb020','#ffffff'],Mythic:['#ff3d5a','#ff9a5a','#ffffff']};
 const pick=(L,kind)=>L.filter(x=>x[3]==='Mythic'||x[3]==='Legendary').map(([id,name,price,tier,desc,,cols])=>({id,name,price,tier,desc,kicker:kind+' · '+tier,tierColor:TIER_COLOR[tier],colors:cols||tierCol[tier]}));
 const head=[{name:'50 New Effects',kicker:'New in the shop',desc:'A new make effect for every shot. Try any of them on the demo hoop.',colors:['#3ce0ff','#a040ff','#ffffff'],tierColor:'#3ce0ff'},
  {name:'Auras Are Here',kicker:'New',desc:'Flame, Frost, Galaxy, Angel, God Mode. Glow around your player everywhere you go.',colors:['#ffb020','#ff5a10','#ffffff'],tierColor:'#ffb020'},
  {name:'20 Ways To Slam',kicker:'Dunk effects',desc:'Thunder Hammer, Titan Slam, Zero Gravity and more.',colors:['#ff3dd6','#6d4cff','#ffffff'],tierColor:'#ff3dd6'}];
 const items=[...pick(EFFECTS,'Make effect'),...pick(DUNKS,'Dunk effect'),...pick(AURAS,'Aura')];const out=[];let i=0;
 // a headline after every few items, items in a shuffled-but-fixed order
 items.sort((a,b)=>((a.id.length*7+a.price)%13)-((b.id.length*7+b.price)%13));
 // bundles show up often: every third board, and the first board on the square always shows one
 const bundles=BUNDLES.map(b=>({id:'bundle_'+b.id,bundle:true,name:b.name,kicker:'Bundle · '+b.tag,desc:b.desc,price:b.price,colors:['#e5404b','#25a96c','#ffffff'],tierColor:'#ff8a92',where:'BUNDLES  ·  MAIN MENU  →  SHOP  →  BUNDLES'}));
 for(const it of items){if(bundles.length&&i%3===0)out.push(bundles[(i/3|0)%bundles.length]);if(i++%4===0)out.push(head[(i>>2)%head.length]);out.push(it)}return out}
const lkCam=new THREE.Vector3(),lkLook=new THREE.Vector3();
function openLockerHere(){pauseSkip=true;document.exitPointerLock?.();keys.clear();prompt('');R.vel.set(0,0,0);
 // turn so the demo hoop is in view
 lkCam.copy(camera.position);
 openLocker({getLook:()=>menu.look,setLook:p=>menu.setLook(p),preview:id=>{sfx.initAudio();fx.make(id,park.practice,id.startsWith('fin_')?{force:true,cam:true,group:R.model?.group,num:String(menu.look?.number??23)}:{force:true,color:getFxColor(id)})},
  celebrate:name=>{R.cel={name:'cel_'+name,until:performance.now()+2400};fx.dance(name,R.model.group)},onClose:()=>{lockMouse()},
  openShop:()=>{closeLocker();setTimeout(()=>{R.menuShop=true;openShop(shopApi(false))},60)}})}
// Nova Shop: crates. From the stall the counter crate rattles and bursts; from the menu it just opens the crate screen.
// the court nearest me (the one I am on during a game): where owner tests and shop previews play
function nearCourt(){if(G.mode&&court)return court;const all=[...park.courts,park.practice,park.arena].filter(Boolean),w=new THREE.Vector3();let best=all[0],bd=1e9;for(const c of all){c.group.getWorldPosition(w);const d=Math.hypot(w.x-R.pos.x,w.z-R.pos.z);if(d<bd){bd=d;best=c}}return best}
function shopApi(fromMenu){return {getLook:()=>menu.look,setLook:p=>menu.setLook(p),sfx,preview:id=>{sfx.initAudio();fx.make(id,nearCourt(),id.startsWith('fin_')?{force:true,cam:true,group:R.model?.group,num:String(menu.look?.number??23)}:{force:true,color:getFxColor(id)})},
 celebrate:name=>{R.cel={name:'cel_'+name,until:performance.now()+2400};fx.dance(name,R.model?.group)},
 onOpen:(c,tier)=>{shop.opening(c[0]);if(fromMenu)return;setTimeout(()=>{const at=shop.heroWorld();fx.burst(at,[.02,.6,.78,.08,.98][['Common','Rare','Epic','Legendary','Mythic'].indexOf(tier)]??.6,160,7);S.shake=.25},350)},
 onClose:()=>{R.menuShop=false;if(!fromMenu)lockMouse()}}}
function openShopHere(){pauseSkip=true;document.exitPointerLock?.();keys.clear();prompt('');R.vel.set(0,0,0);openShop(shopApi(false))}
addEventListener('nova-open-crates',()=>{R.menuShop=true;openShop(shopApi(true))});
// my look changed (jersey, celebration): rebuild my park player and tell everyone
function rebuildMe(look){R.net?.update({look});if(!R.model)return;const was=R.model,holder={model:was};swapModel(holder,createPlayer(scene,look));R.model=holder.model;if(me&&me.model===was)me.model=R.model}
// swap a player model for a new one in the same place (keeps the name tag) and free the old one's GPU memory
function swapModel(o,next){const old=o.model.group,label=old.children.find(c=>c.isSprite),par=old.parent||scene;if(label)next.group.add(label);par.remove(old);if(next.group.parent!==par)par.add(next.group);next.group.position.copy(old.position);next.group.rotation.copy(old.rotation);next.group.scale.copy(old.scale);next.group.visible=old.visible;if(o.lastAnim)next.setState(o.lastAnim);disposeModel(old);o.model=next}
// free a model's GPU memory (sprites = its name tag too); the shared ball textures stay
function disposeModel(g,sprites=false){g.traverse(m=>{if(m.isSprite&&!sprites)return;if(!m.isSprite)m.geometry?.dispose();m.skeleton?.dispose();for(const mt of [].concat(m.material||[])){if(mt.map&&!mt.map.userData.shared)mt.map.dispose();mt.dispose()}})}
// other players only cast shadows near the camera (a far shadow is a few pixels but costs a full extra draw)
const TMPV=new THREE.Vector3(),TMPC=new THREE.Vector3(),SHADOW_D2=16*16;
const peerLook=id=>id&&R.world?.players?.find(p=>p.id===id)?.look||null;
function openStation(st){if(st.kind==='locker'){openLockerHere();return}if(st.kind==='shop'){openShopHere();return}pauseSkip=true;document.exitPointerLock?.();keys.clear();prompt('');R.vel.set(0,0,0);lkCam.copy(camera.position);openCasino(st.kind,{audio:sfx,station:st,api:casino.api,onClose:()=>{lockMouse()}})}
// ---------- invite ----------
async function invite(){const url=location.origin+location.pathname+'?'+(R.room&&R.room!=='PARK1'?'room='+R.room+'&':'')+'near='+encodeURIComponent(R.net?.id||'');try{if(navigator.share&&!document.pointerLockElement)await navigator.share({title:'Nova Park',text:'Come hoop with me in Nova Park',url});else{await navigator.clipboard.writeText(url);callout('Invite link copied','white')}}catch{callout('Invite: '+url,'white')}}
// ---------- game modes arena ----------
const MODES={horse:'HORSE',king:'King of the Court',three:'3-Point Contest'};let featured='horse',lastVotes={};
function tallyVotes(){const c={horse:0,king:0,three:0};for(const p of R.world?.players||[])if(p.id!==R.net?.id&&typeof p.court==='string'&&p.court.startsWith('vote:'))c[p.court.slice(5)]=(c[p.court.slice(5)]||0)+1;
 if(R.spot?.c===park.arena&&R.spot.s.mode&&R.spot.s.mode!=='play')c[R.spot.s.mode]++;const best=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];if(best[1]>0&&best[1]>(c[featured]||0))featured=best[0];
 if(JSON.stringify(c)!==JSON.stringify(lastVotes)||!lastVotes.f||lastVotes.f!==featured){lastVotes={...c,f:featured};for(const p of park.votes)p.set(MODES[p.mode]==='HORSE'?'HORSE':p.mode==='king'?'KING':'3PT',c[p.mode]+' vote'+(c[p.mode]===1?'':'s'));park.playPad.set('PLAY',MODES[featured]);park.arena.sign.draw('GAME MODES','NEXT · '+MODES[featured].toUpperCase(),'#c9bbff')}}
setInterval(()=>{if(R.model)tallyVotes()},500);
function arenaPrompt(s){if(s.mode==='play')return '<b>'+MODES[featured]+'</b><span><kbd>E</kbd> play it</span>';return '<b>Voting for '+MODES[s.mode]+'</b><small>Stay on the pad · the mode with the most votes is played next</small>'}
const kingLevel=l=>({speed:Math.min(1.05,.8+.04*l),green:Math.min(.75,.2+.08*l),react:Math.max(.1,.4-.05*l),jump:Math.min(.9,.45+.08*l),steal:Math.min(.45,.1+.05*l),move:Math.min(.5,.15+.06*l),guard:Math.max(1,1.5-.08*l),rate:Math.min(1.12,.9+.04*l)});
function startMode(mode){if(G.mode)return;const c=park.arena;court=c;R.mySpot=null;prompt('');document.body.classList.add('in-game');for(const o of R.model.group.children)if(o.isSprite)o.visible=false;if(R.ball)R.ball.mesh.visible=R.ball.shadow.visible=false;
 c.group.add(R.model.group);ball.setParent(c.group);c.group.add(camera);camPos.set(2,4,0);G.peer=null;G.link=null;
 if(mode==='three'){start('solo','host');G.contest={end:now()+60000,score:0};G.att=0;me.pos.set(RIM_X-7.4,0,0);callout('3-Point Contest · 60 seconds','white');sfx.buzzer();return}
 if(mode==='king'){AI.lv=kingLevel(1);start('cpu','host');G.king={level:1};G.to=7;hud();callout('King of the Court · first to 7','white');return}
 AI.lv=LEVELS.normal;start('cpu','host');G.horse={turn:'host',setter:'host',phase:'set',spot:null,letters:{host:0,guest:0}};placeHorse();hud();callout('HORSE · make a shot, they must match it','white')}
function placeHorse(){const h=G.horse;if(!h||G.over)return;const sh=actorFor(h.turn),wait=actorFor(other(h.turn));if(h.phase==='match')sh.pos.copy(h.spot);else if(h.turn===G.role)sh.pos.set(RIM_X-6.4,0,0);wait.pos.set(RIM_X-9.6,0,6.4);
 for(const a of [sh,wait])a.vel.set(0,0,0);G.holder=h.turn;G.lastHolder=h.turn;ball.held=true;G.clear=true;G.scored=true;AI.spot=null;AI.wait=0;hud()}
function horseResolve(made,who){const h=G.horse;if(!h||G.over)return;const o2=other(who);
 if(h.phase==='set'){if(made){h.phase='match';h.spot=actorFor(who).pos.clone();h.spot.y=0;h.setter=who;h.turn=o2;callout(who===G.role?'Made it · they must match':'They made it · match it','white')}else{h.turn=o2;h.setter=o2;callout(who===G.role?'Missed · their shot':'They missed · your shot','white')}}
 else{if(!made){h.letters[who]++;callout((who===G.role?'You get ':'They get ')+'HORSE'[h.letters[who]-1],who===G.role?'red':'green');if(h.letters[who]>=5){G.score[o2]=1;G.score[who]=0;G.over=true;setTimeout(gameOver,900);return}}else callout(who===G.role?'Matched!':'They matched it','white');h.phase='set';h.turn=h.setter}
 G.holder=null;setTimeout(placeHorse,1100)}
function cpuHorse(dt){const o=opp,h=G.horse;if(h.turn!=='guest'||G.holder!=='guest'||!ball.held){AI.target=new THREE.Vector3(RIM_X-9.6,0,6.4);return}
 if(h.phase==='match'){o.pos.copy(h.spot);AI.wait=(AI.wait||0)+dt;if(AI.wait>1.1){AI.wait=0;cpuJumpShot()}return}
 if(!AI.spot){const a=Math.PI/2+.35+Math.random()*(Math.PI-.7),R2=2.6+Math.random()*4.8;AI.spot=new THREE.Vector3(RIM_X+Math.cos(a)*R2,0,Math.sin(a)*R2)}AI.target=AI.spot;if(dist2(o.pos,AI.spot)<.45){AI.spot=null;cpuJumpShot()}}
function endContest(){G.over=true;let best=0;try{best=+localStorage.getItem('nova_hoops_3pt')||0;if(G.contest.score>best)localStorage.setItem('nova_hoops_3pt',G.contest.score)}catch{}$('hp-over').hidden=false;$('hp-over-title').textContent='Score '+G.contest.score;$('hp-over-score').textContent=G.contest.score>best?'New best!':'Best '+best;$('hp-over-note').textContent='';sfx.buzzer()}
// a match starts on a court: move my player, the ball and the camera into that court
function playOnCourt(c,m){if(G.mode)return;if(c.size>1){court=c;R.mySpot=null;prompt('');document.body.classList.add('in-game');for(const o of R.model.group.children)if(o.isSprite)o.visible=false;if(R.ball)R.ball.mesh.visible=R.ball.shadow.visible=false;
  ball.setParent(c.group);c.group.add(camera);camPos.set(4,4,0);const myId=R.net&&!R.offline?R.net.id:'me',humans=m.spots.filter(Boolean),authId=humans[0];R.teamIds=new Set(humans);
  R.teamAuth=authId===myId;const tnet={authority:authId===myId,myId,spots:m.spots,send:d=>R.net?.relay(authId,{t:'team',m:d}),broadcast:d=>{for(const id of humans)if(id!==myId)R.net?.relay(id,{t:'team',m:d})}};
  G.mode='team';G.peer=null;TG=createTeamGame({onMake:(k,p,w,ids)=>myMake(k,p,w,ids),pickFx:(id,k,p)=>{const pk=fxPickFor(id,k,p);if(pk)playFxFor(id,pk);return pk?.ids||null},onEnd:won=>{streakEnd(won);if(won)reward(c.size+'v'+c.size,!m.spots.slice(m.spots.indexOf(myId)<c.size?c.size:0,m.spots.indexOf(myId)<c.size?c.size*2:c.size).some(Boolean))},court:c,ball,keys,S,camera,camPos,look,sfx,callout,fwd,right,net:tnet,myModel:R.model,myLook:menu.look,lookOf:peerLook,difficulty:({easy:.3,normal:.6,hard:1})[cpuLevel]??.6});return}
 court=c;R.mySpot=null;prompt('');if(R.ball)R.ball.mesh.visible=R.ball.shadow.visible=false;for(const o of R.model.group.children)if(o.isSprite)o.visible=false;document.body.classList.add('in-game');c.group.add(R.model.group);ball.setParent(c.group);c.group.add(camera);camPos.set(2,4,0);if(m.practice){G.peer=null;G.link=null;start('solo','host');callout('Shootaround · R gets the ball back','white');return}
 const myIdx=m.spots.indexOf(R.net?.id||'me');if(m.bots){G.peer=null;G.link=null;AI.lv=LEVELS[cpuLevel]||LEVELS.normal;start('cpu','host');return}
 const otherId=m.spots[myIdx===0?1:0];G.peer=otherId;G.link={send:d=>R.net.relay(otherId,{t:'game',m:d}),open:true};start(myIdx===0?'host':'guest',myIdx===0?'host':'guest')}
function leaveCourt(){if(!court)return;vote?.close();vote=null;G.voting=false;S.cam3=null;document.body.classList.remove('cine');if(TG){TG.dispose();TG=null}const c=court;R.net?.court('done',c.id);c.sign.reset();if(opp){c.group.remove(opp.model.group)}
 // step out next to the court's entrance
 const exit=c.group.localToWorld(new THREE.Vector3(c.def.full?0:7,0,-COURT.W/2-3.4));R.pos.copy(exit);scene.add(R.model.group);scene.add(ball.mesh);scene.add(ball.shadow);ball.mesh.position.set(0,-5,0);ball.shadow.position.set(0,-5,0);c.group.remove(camera);
 for(const o of R.model.group.children)if(o.isSprite)o.visible=true;court=null;me=null;opp=null;G.mode=null;G.horse=null;G.king=null;G.contest=null;G.link=null;G.peer=null;G.over=false;$('hp-over').hidden=true;$('hp-meter').hidden=true;S.meter=-1;document.body.classList.remove('in-game');camPos.copy(camera.position)}
// when a game ends nobody should be left standing on the court: count down, then walk everyone back to the park.
// "Run it back" restarts the game (or, for a guest, gives the host 20s to answer).
{const OVER_WAIT=10;let endAt=0;const ov=$('hp-over'),line=document.createElement('small');line.id='hp-over-auto';line.style.cssText='display:block;margin-top:6px;opacity:.7;font-variant-numeric:tabular-nums';ov.append(line);
 // asking the host for a rematch waits longer for an answer
 $('hp-rematch').addEventListener('click',()=>{endAt=performance.now()+20000});
 setInterval(()=>{if(ov.hidden||!court){endAt=0;if(line.textContent)line.textContent='';return}const t=performance.now();if(!endAt)endAt=t+OVER_WAIT*1000;const left=Math.ceil((endAt-t)/1000);
  if(left<=0){endAt=0;line.textContent='';leaveCourt();return}const txt='Back to the park in '+left+'s';if(line.textContent!==txt)line.textContent=txt},250)}
// Private games: a clear "Game code" chip under the park name; click to copy it for friends.
function showCode(code){const park=$('hp-park');if(!park)return;let el=$('hp-code');
 if(!el){el=document.createElement('button');el.type='button';el.id='hp-code';el.className='hp-code';el.title='Copy the game code';park.querySelector('b')?.after(el)}
 el.hidden=!code;if(!code)return;el.replaceChildren('Game code',Object.assign(document.createElement('b'),{textContent:code}),Object.assign(document.createElement('i'),{textContent:'click to copy'}));
 el.onclick=async e=>{e.stopPropagation();const i=el.querySelector('i');try{await navigator.clipboard.writeText(code);i.textContent='copied'}catch{i.textContent='tell friends: '+code}setTimeout(()=>i.textContent='click to copy',1800)}}
async function enterPark(choice){const name=($('hp-name').value||'').trim().slice(0,16)||'Player'+Math.floor(Math.random()*900+100);R.name=name;try{localStorage.setItem('nova_hoops_name',name)}catch{}
 $('hp-lobby').hidden=true;document.body.classList.add('in-park');sfx.initAudio();sfx.setCrowd(.35);sfx.ambience();R.ball=createBall(scene);setInterval(drawMinimap,100);menu.hidePreview();R.model=createPlayer(scene,menu.look);const label=tag(name,'#c9bbff');R.model.group.add(label);label.position.y=2.35;
 camPos.set(0,4,-2);$('hp-park-status').textContent='Connecting to the park…';
 if(!choice||choice.offline){R.offline=true;$('hp-park-status').textContent='Offline · bots only';return}
 const room=choice.room||'PARK1';R.room=room;R.roomCode=choice.code||'';{const b=$('hp-park')?.querySelector('b');if(b)b.textContent=room==='PARK1'?'NOVA PARK · SERVER 1':'PRIVATE GAME · '+room}
 showCode(room==='PARK1'?'':room);
 const opts={name,room,courtSizes:Object.fromEntries(park.courts.map(c=>[c.id,c.size])),on:{world:onWorld,status:t=>{$('hp-park-status').textContent=t},
   match:m=>{const c=park.courts.find(x=>x.id===m.court);if(c)playOnCourt(c,m)},move:(id,p)=>{if(!R.world||id===R.net?.id)return;const list=R.world.players||(R.world.players=[]);const e=list.find(x=>x.id===id);if(!e)return;if(p.s!=null&&e.s!=null&&p.s<=e.s)return;Object.assign(e,p)},relay:(from,d)=>{if(d?.t==='game'&&from===G.peer)onMessage(d.m);if(d?.t==='team')TG?.onMsg(from,d.m);if(from===R.net?.id)return;if(d?.t==='fx')onFxMsg(from,d);if(d?.t==='fin')onFinMsg(from,d);if(d?.t==='own')owner.onCommand(from,d.tok);if(typeof d?.t==='string'&&d.t.startsWith('trade')&&d.to===R.net?.id)trade.onMsg(d)}}};
 try{
  // Nova's own database first (works on school Wi-Fi); a direct browser link only for players without an account
  if(await onlineReady())try{R.net=await joinFire(opts)}catch(e){if(/full|Sign in/i.test(e.message))throw e;console.warn('[park] database link failed, trying direct',e)}
  if(!R.net)R.net=await joinPark(opts);
  R.net.update({name,look:menu.look});wallet.peer=R.net.id;wallet.refresh().then(()=>setTimeout(()=>trade.check(),1500));warmKey()}
 catch(e){R.offline=true;$('hp-park-status').textContent='Offline · bots only ('+e.message+')';if(/full/i.test(e.message))callout(e.message,'red')}}
let picking=false;
async function choosePark(){if(picking||document.body.classList.contains('in-park'))return;picking=true;const choice=await pickPark({presetCode:new URLSearchParams(location.search).get('room')||''});picking=false;if(!choice)return;
 enterPark(choice);setTimeout(()=>lockMouse(),50);
 watchGfx({SETTINGS,soft:softwareGL(),force:/[?&]gfxtip/.test(location.search),busy:()=>fxBusy||!$('hp-pause').hidden,apply:()=>menu.saveSettings(),onOpen:()=>{pauseSkip=true;document.exitPointerLock?.();keys.clear()},onClose:()=>lockMouse()})}
$('hp-enter').onclick=()=>choosePark();
// ---- pause menu ----
function openPause(){if(!document.body.classList.contains('in-park'))return;$('hp-pause').hidden=false;$('hp-pause-leave').hidden=!court;keys.clear()}
function closePause(){$('hp-pause').hidden=true;$('hp-pause-settings-host').hidden=true;menu.settingsBack();lockMouse()}
$('hp-resume').onclick=closePause;
$('hp-pause-leave').onclick=()=>{leaveCourt();closePause()};
$('hp-pause-settings').onclick=()=>{const h=$('hp-pause-settings-host');h.hidden=!h.hidden;if(!h.hidden)menu.settingsInto(h);else menu.settingsBack()};
$('hp-invite').onclick=()=>invite();
$('hp-owner').onclick=()=>{pauseSkip=true;$('hp-pause').hidden=true;owner.openMenu()};
$('hp-pause-menu').onclick=()=>{location.href=location.pathname};
// ---- settings: volume, weather, graphics, hints ----
const WEATHER_CYCLE=['sunset','day','rain','night'];let weatherNow=null;
let ownerWeather=null;
// the park's weather is the same for everyone: the park host picks it (owner weather first, then the cycle) and
// shares it with the roster; a player's own Weather setting (anything but Auto) changes only their screen
function sharedWeather(){if(ownerWeather&&Date.now()<ownerWeather.until)return ownerWeather.w;return WEATHER_CYCLE[Math.floor(Date.now()/240000)%4]}
function resolveWeather(){if(ownerWeather&&Date.now()<ownerWeather.until)return ownerWeather.w;if(SETTINGS.weather!=='auto')return SETTINGS.weather;return (R.net&&!R.offline&&!R.net.isHost&&R.parkWeather)||sharedWeather()}
function applyWeather(){if(R.net&&!R.offline&&R.net.isHost)R.net.setWeather(sharedWeather());const w=resolveWeather();if(w!==weatherNow){weatherNow=w;park.setWeather(w);fogBase=scene.fog?{near:scene.fog.near,far:scene.fog.far}:null;applyView();sfx.rain(false)}}
// Auto graphics: when frames get slow, first the resolution drops, then shadows update less often, then grass hides
const grassOn=v=>scene.traverse(o=>{if(o.userData.grass)o.visible=v});
const AQ=autoQuality({renderer,resize,steps:[{on:()=>shadowSize(512),off:()=>shadowSize(TIER==='high'?2048:1024)},{on:()=>{SHADOW_EVERY=15},off:()=>{}},{on:()=>grassOn(false),off:()=>grassOn(true)}]});
startPerfHud({renderer,settings:SETTINGS});
// battery saver: on a laptop running on battery, Windows slows the CPU/GPU down, so draw less while unplugged
let onBattery=false;try{navigator.getBattery?.().then(b=>{const u=()=>{const v=!!b&&!b.charging;if(v!==onBattery){onBattery=v;applySettings()}};u();b.addEventListener?.('chargingchange',u)}).catch(()=>{})}catch{}
const saverOn=()=>SETTINGS.saver==='on'||(onBattery&&SETTINGS.saver!=='off');
function fxLite(){return saverOn()||SETTINGS.quality==='low'||SETTINGS.quality==='potato'||(SETTINGS.quality==='auto'&&TIER==='low')}
// render distance: the park past it is hidden (fog hides the edge); effects, players and the ball always show
const VIEW={far:260,medium:160,near:100},viewAuto={high:260,medium:180,low:130};let fogBase=null;
function viewFar(){const v=VIEW[SETTINGS.view]||viewAuto[TIER]||180;return SETTINGS.quality==='potato'?Math.min(v,80):saverOn()?Math.min(v,110):v}
function applyView(){const v=viewFar();culler.setRange(v);if(fogBase&&scene.fog){const f=Math.min(fogBase.far,v*.95);scene.fog.far=f;scene.fog.near=Math.min(fogBase.near,f*.45)}}
// players who arrive later get matte materials too
// weaker computers: no glossy floor coat or cloth sheen (players who join later too); effects are left alone
if(TIER!=='high')cheapenGloss(scene);
setInterval(()=>{if(potatoOn)potatoMaterials(scene,true);if(TIER!=='high')for(const o of [R.model,...R.others.values()].map(x=>x?.model||x))if(o?.group)cheapenGloss(o.group)},4000);
function applySettings(){sfx.setVolume(SETTINGS.volume??.9);const saver=saverOn(),pot=SETTINGS.quality==='potato',q=pot?'potato':softwareGL()?'auto':saver?'low':SETTINGS.quality,dpr=devicePixelRatio||1,res=+SETTINGS.res||0;
 if(q==='auto'&&!res){AQ.enable(true);renderer.shadowMap.enabled=TIER!=='low'}
 else{AQ.enable(false);SHADOW_EVERY=shadowBase;const qq=q==='auto'?TIER:q;grassOn(qq==='high'||qq==='medium');
  renderer.setPixelRatio(res?Math.min(res,dpr):saver?Math.min(.7,dpr):qq==='high'?Math.min(1.5,dpr):qq==='medium'?Math.min(1,dpr):qq==='potato'?Math.min(.5,dpr):Math.min(.75,dpr));renderer.shadowMap.enabled=qq!=='low'&&qq!=='potato'}
 if(SETTINGS.shadows==='off')renderer.shadowMap.enabled=false;else if(SETTINGS.shadows==='on')renderer.shadowMap.enabled=true;
 // Potato: matte materials everywhere and no extra lamps (every lamp costs on every pixel)
 if(pot!==potatoOn){potatoOn=pot;potatoMaterials(scene,pot);scene.traverse(o=>{if(o.isPointLight||o.isSpotLight)o.visible=!pot})}
 {const still=SETTINGS.boards==='off'||(SETTINGS.boards!=='on'&&(pot||saver||TIER!=='high'));locker.setStill?.(still);shop.setStill?.(still)}resize();applyView();$('hp-help').hidden=!SETTINGS.hints;weatherNow=null;applyWeather()}
park.onThunder=()=>sfx.thunder();setInterval(applyWeather,5000);
const menu=initMenu({scene,camera,createPlayer,lookFor,onSettings:applySettings,onPreviewFx:id=>previewFx(id),onLookChange:rebuildMe});
applySettings();$('hp-name').value=(()=>{try{return localStorage.getItem('nova_hoops_name')||''}catch{return ''}})();
$('hp-name').addEventListener('keydown',e=>{if(e.key==='Enter')choosePark()});
$('hp-leave').onclick=()=>leaveCourt();
// ---------- lobby ----------
let vote=null;
function start(mode,role){vote?.close();vote=null;G.voting=false;G.mitt=false;G.to=15;G.horse=null;G.king=null;G.contest=null;$('hp-you-label').textContent='YOU';sfx.initAudio();G.mode=mode;G.role=role;$('hp-lobby').hidden=true;
 const purple={jersey:0x6d4cff,number:1},orange={jersey:0xff7a2f,number:2,skin:0x5a3520};
 me=actor(R.model||createPlayer(scene,role==='host'?purple:orange));me.pos.set(6.5,0,1.5);camPos.set(1,4,1.5);
 if(mode!=='solo'){const real=mode==='cpu'?null:peerLook(G.peer),oppLook=real?{...real}:lookFor(mode==='cpu'?'cpu'+Date.now():(G.peer||'friend'),role==='host'?orange:purple);opp=actor(createPlayer(scene,oppLook));opp.look=oppLook;if(court)court.group.add(opp.model.group);opp.pos.set(5,0,-1.5);$('hp-opp-box').className='hp-team opp';$('hp-opp-label').textContent=mode==='cpu'?'CPU':'FRIEND'}
 if(mode==='solo'){$('hp-you-label').textContent='PTS';$('hp-opp-label').textContent='FG';$('hp-opp-box').className='hp-team stat';G.score.host=0;G.made=G.att=0;G.streak=0;G.over=false;G.holder=G.role;G.lastHolder=G.role;ball.held=true;hud()}
 const oneVone=court&&court!==park.arena&&court!==park.practice;
 if(mode==='host'||mode==='cpu'){if(oneVone){G.voting=true;hud();vote=startVote({host:true,cpu:mode==='cpu',send,sfx,done:r=>{vote=null;G.mitt=r;G.voting=false;startMatch('host')}})}else startMatch('host')}
 else{hud();send({t:'hello'});if(oneVone){G.voting=true;vote=startVote({host:false,cpu:false,send,sfx,done:r=>{vote=null;G.mitt=r;G.voting=false;hud()}})}}}
function toggleMute(){sfx.setMuted(!sfx.isMuted());paintMute()}
function paintMute(){const b=$('hp-mute');if(b){b.textContent=sfx.isMuted()?'🔇':'🔊';b.setAttribute('aria-label',sfx.isMuted()?'Turn sound on':'Mute sound')}}
$('hp-mute').onclick=()=>{sfx.initAudio();toggleMute()};paintMute();

// test hook (only with ?debug): step the game with a fixed clock while the tab is in the background
if(debug)window.__hoops={renderer,scene,camera,camPos,casino,shop,locker,culler,AQ,playOnCourt,get TG(){return TG},fx,owner,wallet,setTestKey,myMake,allPlayers,G,S,ball,R,park,get court(){return court},get me(){return me},get opp(){return opp},start,step(n=1,dt=1/60){for(let i=0;i<n;i++){S.testClock=(S.testClock??performance.now())+dt*1000;update(dt)}},key(t,c){dispatchEvent(new KeyboardEvent(t,{code:c}))}};

// start the loop once everything above exists
frame();setTimeout(()=>$('hoops-loading').classList.add('done'),400);
