// Nova Weed fishing: buy a rod and bait at Bait & Tackle by the pier, cast into open water, hook the bite,
// then reel it in by keeping the line tension in the green zone. Catches are sold back at the stand.
import * as THREE from '/vendor/three/three.module.min.js';
import {islandK} from './env.mjs?v=39';
import {fishModel} from './models.mjs?v=13';

export const FISH={
 sardine:{name:'Silver Sardine',model:'fish1',len:[.18,.32],price:[6,12],weight:42,pull:.55},
 snapper:{name:'Red Snapper',model:'fish3',len:[.3,.55],price:[16,30],weight:26,pull:.8},
 bass:{name:'Blue Sea Bass',model:'fish2',len:[.4,.75],price:[28,48],weight:18,pull:1},
 tuna:{name:'Bluefin Tuna',model:'fish2',len:[.9,1.5],price:[70,120],weight:8,pull:1.4,night:true,tint:'#2c4f7c'},
 shark:{name:'Reef Shark',model:'shark',len:[1.4,2.2],price:[220,340],weight:2.2,pull:1.85}
};
const WATER_Y=-.45,lerp=(a,b,k)=>a+(b-a)*k;

export function createFishing(G,{scene,camera,player,fx,sfx,h,money}){
 const S=()=>G.S;
 let state='idle',t0=0,biteAt=0,biteEnd=0,fishId=null,bait=false,reel=null,show=null;
 // bobber + line
 const bobber=new THREE.Group();
 const top=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8,0,Math.PI*2,0,Math.PI/2),new THREE.MeshStandardMaterial({color:'#e8352c',roughness:.4}));
 const bot=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8,0,Math.PI*2,Math.PI/2,Math.PI/2),new THREE.MeshStandardMaterial({color:'#f4f2ec',roughness:.4}));
 const stick=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.12,6),new THREE.MeshStandardMaterial({color:'#1b1b1e'}));stick.position.y=.1;
 bobber.add(top,bot,stick);bobber.visible=false;scene.add(bobber);
 const lineGeo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3()]);
 const line=new THREE.Line(lineGeo,new THREE.LineBasicMaterial({color:'#eeeeee',transparent:true,opacity:.75}));line.frustumCulled=false;line.visible=false;scene.add(line);
 const tip=new THREE.Vector3(),from=new THREE.Vector3(),target=new THREE.Vector3();
 const now=()=>performance.now()/1000;

 function castTarget(){
  const f=player.forward();f.y=0;f.normalize();
  for(let d=22;d>=4;d--){const x=player.pos.x+f.x*d,z=player.pos.z+f.z*d;if(islandK(x,z)>1.09)return target.set(x,WATER_Y,z).clone()}
  return null;
 }
 function pickFish(){
  const night=!!G.night,pool=Object.entries(FISH).map(([id,f])=>[id,f.weight*(f.night&&night?2.5:1)*(!bait&&f.weight<10?.5:1)]);
  let sum=pool.reduce((a,[,w])=>a+w,0),r=Math.random()*sum;for(const [id,w] of pool){r-=w;if(r<=0)return id}return 'sardine';
 }
 function splash(n=6){const p=bobber.position;for(let i=0;i<n;i++)fx?.emit({x:p.x+(Math.random()-.5)*.3,y:WATER_Y+.05,z:p.z+(Math.random()-.5)*.3,vx:(Math.random()-.5)*1.2,vy:1.2+Math.random()*1.4,vz:(Math.random()-.5)*1.2,size:.16,grow:.4,life:.7,alpha:.75,color:'#e8f6ff',drag:1.2,rise:-3.2})}
 function stop(){state='idle';bobber.visible=false;line.visible=false;endReel()}

 function click(){
  const s=S();if(!s.inv.fishing_rod)return;
  if(state==='idle'){
   const t=castTarget();if(!t){G.toast('Face the open sea to cast. Wade into the shallows or walk out on the pier.');return}
   bait=(s.inv.bait||0)>0;if(bait){s.inv.bait--;G.onInventory?.()}
   from.copy(tipWorld());state='cast';t0=now();target.copy(t);bobber.position.copy(from);bobber.visible=true;line.visible=true;sfx.click();player.swing?.();return}
  if(state==='wait'){stop();G.toast('You reeled in.');return}
  if(state==='bite'){startReel();return}
 }
 function tipWorld(){return player.rodTip?player.rodTip.getWorldPosition(tip):tip.copy(camera.position).add(player.forward().multiplyScalar(1.2))}

 // ---------- reel-in minigame ----------
 let holding=false,keyDown=e=>{if(state!=='reel'||e.code!=='Space')return;e.preventDefault();e.stopImmediatePropagation();holding=true},
  keyUp=e=>{if(e.code==='Space'&&state==='reel'){e.stopImmediatePropagation();holding=false}},mDown=e=>{if(state==='reel'&&e.button===0)holding=true},mUp=e=>{if(e.button===0)holding=false};
 addEventListener('keydown',keyDown,true);addEventListener('keyup',keyUp,true);addEventListener('mousedown',mDown,true);addEventListener('mouseup',mUp,true);
 function startReel(){
  state='reel';const f=FISH[fishId];sfx.click();
  const zone=h('i',{class:'nw-reel-zone'}),needle=h('b',{class:'nw-reel-needle'}),bar=h('div',{class:'nw-reel-bar'},zone,needle),prog=h('i',{}),pbar=h('div',{class:'nw-reel-prog'},prog);
  const box=h('div',{class:'nw-reel'},h('strong',{},'Fish on!'),h('p',{},'Hold Space or the mouse to reel. Keep the tension in the green zone.'),bar,pbar);
  const st=document.createElement('style');st.textContent='.nw-reel{position:fixed;left:50%;bottom:20%;transform:translateX(-50%);z-index:60;width:min(440px,88vw);padding:16px 18px;border-radius:14px;background:rgba(10,18,24,.86);border:1px solid #ffffff22;color:#fff;font:600 14px Segoe UI,system-ui,sans-serif;text-align:center;box-shadow:0 18px 50px #0008}.nw-reel strong{font-size:18px}.nw-reel p{margin:6px 0 12px;color:#b9c4cc;font-weight:500}.nw-reel-bar{position:relative;height:18px;border-radius:9px;background:linear-gradient(90deg,#3a5566,#c0392b);overflow:hidden}.nw-reel-zone{position:absolute;top:0;bottom:0;left:30%;width:42%;background:#2fbf71cc}.nw-reel-needle{position:absolute;top:-3px;width:6px;height:24px;border-radius:3px;background:#fff;box-shadow:0 0 8px #fff}.nw-reel-prog{height:8px;border-radius:4px;background:#2a2f36;margin-top:12px;overflow:hidden}.nw-reel-prog i{display:block;height:100%;background:#3fb7f5;width:25%}';box.append(st);document.body.append(box);
  reel={box,needle,prog,tension:.45,progress:.25,lunge:0,nextLunge:.8,slack:0,pull:f.pull};holding=false;
 }
 function endReel(){if(reel){reel.box.remove();reel=null}holding=false}
 function updateReel(dt){
  const r=reel;r.nextLunge-=dt;if(r.nextLunge<=0){r.lunge=.32;r.nextLunge=.5+Math.random()*1.1/r.pull}
  if(r.lunge>0){r.lunge-=dt;r.tension+=dt*.9*r.pull}
  r.tension+=(holding?.5:-.62)*dt;r.tension=Math.max(0,r.tension);
  const inZone=r.tension>=.3&&r.tension<=.72;
  r.progress+=(holding?(inZone?.2/r.pull:.03):-.05)*dt;
  bobber.position.x+=(Math.random()-.5)*dt*1.5;bobber.position.z+=(Math.random()-.5)*dt*1.5;if(Math.random()<dt*4)splash(1);
  r.needle.style.left='calc('+Math.min(100,r.tension*100)+'% - 3px)';r.prog.style.width=Math.max(0,Math.min(100,r.progress*100))+'%';
  if(r.tension>=1){stop();sfx.deny();G.toast('The line snapped! The fish got away.','bad');return}
  if(r.tension<.05){r.slack+=dt;if(r.slack>2.6){stop();G.toast('Too much slack. It slipped the hook.','bad');return}}else r.slack=0;
  if(r.progress<=0){stop();G.toast('It swam off with your bait.','bad');return}
  if(r.progress>=1)caught();
 }
 function caught(){
  const f=FISH[fishId],s=S(),k=Math.random(),len=+lerp(f.len[0],f.len[1],k).toFixed(2),value=Math.round(lerp(f.price[0],f.price[1],k));
  s.fishBag=s.fishBag||[];s.fishBag.push({id:fishId,len,v:value});s.stats.fish=(s.stats.fish||0)+1;
  stop();sfx.cash();G.addXP?.(f.weight<10?20:6);G.toast('🎣 Caught a '+len+' m '+f.name+' (worth '+money(value)+')','good');G.save?.();
  const m=fishModel(f.model,Math.min(.9,len*1.1),f.tint);if(m){m.g.position.set(.05,-.12,-.75);m.g.rotation.set(0,Math.PI/2,.2);camera.add(m.g);show={...m,t:2.4}}
 }
 // ---------- selling at the stand ----------
 const bagValue=()=>(S().fishBag||[]).reduce((a,f)=>a+f.v,0);
 function sell(){const s=S(),n=(s.fishBag||[]).length,v=bagValue();if(!n)return;s.money+=v;s.fishBag=[];sfx.cash();G.toast('Sold '+n+' fish for '+money(v)+'.','good');G.save?.()}
 function interact(P){
  const c=G.tackleClerk;if(!c)return;const p=c.position,out=G.tackleFront||{x:0,z:-1};
  P(p.x+out.x*1.8,p.z+out.z*1.8,2.6,'Bait & Tackle',()=>G.openShop('tackle'));
  const v=bagValue();if(v>0)P(p.x+out.x*1.8+1.6,p.z+out.z*1.8,2,'Sell your fish ('+money(v)+')',sell);
 }

 function update(dt){
  const t=now();
  if(show){show.t-=dt;show.mixer.update(dt*2.2);show.g.rotation.z=.2+Math.sin(t*14)*.25;if(show.t<=0){camera.remove(show.g);show=null}}
  if(state==='idle')return;
  if(!G.holdingRod||G.driving||G.paused&&state!=='reel'){stop();return}
  if(Math.hypot(bobber.position.x-player.pos.x,bobber.position.z-player.pos.z)>22){stop();G.toast('You walked too far. The line came in.');return}
  if(state==='cast'){const k=Math.min(1,(t-t0)/.6);bobber.position.lerpVectors(from,target,k);bobber.position.y+=Math.sin(k*Math.PI)*2.2;
   if(k>=1){state='wait';bobber.position.copy(target);splash(5);sfx.water?.();biteAt=t+(3+Math.random()*6)*(bait?1:1.8)}}
  else if(state==='wait'){bobber.position.y=WATER_Y+Math.sin(t*2.2)*.02;if(t>biteAt){state='bite';biteEnd=t+1.3;fishId=pickFish();splash(8);sfx.water?.();G.toast('Bite! Click to hook it!')}}
  else if(state==='bite'){bobber.position.y=WATER_Y-.12+Math.sin(t*22)*.05;if(t>biteEnd){state='wait';biteAt=t+2+Math.random()*4;G.toast('Too slow, it stole a nibble.')}}
  else if(state==='reel')updateReel(dt);
  tipWorld();const a=line.geometry.attributes.position;a.setXYZ(0,tip.x,tip.y,tip.z);a.setXYZ(1,bobber.position.x,bobber.position.y+.12,bobber.position.z);a.needsUpdate=true;
 }
 const api={click,update,interact,stop,state:()=>state,bagValue};G.fishing=api;G.fishingInteract=interact;return api;
}
