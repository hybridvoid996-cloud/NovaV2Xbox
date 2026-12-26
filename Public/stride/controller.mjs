import {currentPad,mapping,syncHints} from "./pad-guide.mjs?v=141";
import {prefs,mouseStep} from "./settings.mjs?v=141";
// How far one step of the mouse turns the view, sideways and up or down.
export function mouseTurn(p,{editing,building,armed,aiming,scoped}){
  const mode=editing?p.editSpeed:building?p.buildSpeed:armed?p.gearSpeed:p.lookSpeed;
  const zoom=aiming&&!building&&!editing?(scoped?p.scope:p.ads)/100:1;
  const step=mouseStep*mode/100*zoom/100;
  return [step*p.sensX,step*p.sensY*(p.invert?-1:1)]
}
// Keyboard movement with your own angles. x is positive to the left, z forward.
export function steer(x,z,p){
  if(!p.diagonals||!x)return [x,z];
  const angle=(z>0?p.angleForward:z<0?p.angleBack:p.angleStrafe)*Math.PI/180;
  return [Math.sign(x)*Math.sin(angle),Math.cos(angle)]
}
// Stick travel past the dead zone, from 0 to 1, with the chosen response curve.
export function travel(x,y,zone,curve="Linear"){
  const r=Math.hypot(x,y),d=zone/100;
  if(r<=d)return [0,0];
  let out=(Math.min(1,r)-d)/(1-d);
  if(curve==="Exponential")out=out**2.2;
  return [x/r*out,y/r*out]
}
export function rumble(ms,strength){
  if(!prefs.vibrate||!document.body.classList.contains("padLook"))return;
  const pad=currentPad();
  pad?.vibrationActuator?.playEffect?.("dual-rumble",{duration:ms,strongMagnitude:strength,weakMagnitude:Math.min(1,strength*1.4)})?.catch(()=>{})
}
export function controller(){
 let lastPad,prev=[],piece=0,trigger=-1,aimed=false,editing=false,shooting=false;
 return function poll(pad,v,dt,ctx){
  const state={x:0,z:0,fast:false,low:false,turn:0,tilt:0,center:false};
  if(lastPad!==pad?.index){
    if(aimed)ctx.aim(false);
    if(shooting)ctx.fire(false);
    if(trigger>=0)ctx.hold(false);
    if(editing)ctx.paint(false,false);
    aimed=shooting=editing=false;trigger=-1;prev=[];lastPad=pad?.index;
  }
  const physical=pad?.buttons?.map((b,i)=>i===6||i===7?b.value>v.trigger/100:b.pressed)??[];
  const bindsForMode=mapping(pad,ctx.editing?2:ctx.building?1:0,v.pad);
  const buttons=bindsForMode.map(i=>physical[i]);
  const hit=i=>buttons[i]&&!prev[bindsForMode[i]];
  if(pad&&typeof document!=="undefined")syncHints(pad,v.pad);
  if(aimed&&!buttons[6]){ctx.aim(false);aimed=false}
  if(shooting&&!buttons[7]){ctx.fire(false);shooting=false}
  if(trigger>=0&&!buttons[trigger]){ctx.hold(false);trigger=-1}
  if(editing&&!buttons[7]){ctx.paint(false,!!pad);editing=false}
  if(!pad){prev=[];return state}
  const [x,y]=travel(pad.axes[0]||0,pad.axes[1]||0,v.deadL),[rx,ry]=travel(pad.axes[2]||0,pad.axes[3]||0,v.deadR,v.curve);
  state.x=-x;state.z=-y;state.fast=buttons[10];state.low=buttons[11];
  state.center=!!(rx||ry||buttons.some(Boolean)||x||y);
  const aiming=buttons[6]&&!ctx.building&&!ctx.editing;
  const scale=dt*.65*(ctx.editing?v.padEdit/100:ctx.building?v.padBuild/100:1);
  const boost=!aiming&&Math.abs(rx)>.94?1+v.boost/100:1;
  state.turn=-rx*scale*boost*(aiming?v.aim:v.stick);
  state.tilt=ry*scale*.72*(aiming?v.aimY:v.stickY)*(v.flip?-1:1);
  if(hit(8))ctx.map?.();
  if(hit(13))ctx.emote?.();
  if(hit(9))ctx.menu();
  else if(hit(12))ctx.edit();
  else if(hit(1))ctx.mode(ctx.building?null:(piece=v.resetBuild?0:piece));
  else if(hit(3))ctx.swap();
  else if(ctx.editing){
    if(hit(5))ctx.reset();
    else if(hit(7)){ctx.paint(true);editing=true}
  }else if(ctx.building){
    if(v.pad==="Builder Pro"){
      const binds=[7,5,6,4],next=binds.findIndex(hit);
      if(next>=0){
        ctx.hold(false);trigger=-1;
        const place=v.instant||piece===next;
        piece=next;ctx.mode(piece);
        if(place){trigger=binds[next];ctx.place()}
      }
    }else{
      if(hit(4)||hit(5)){piece=(piece+(hit(5)?1:3))%4;ctx.mode(piece)}
      if(hit(7)){trigger=7;ctx.place()}
    }
    if(hit(2))ctx.rotate();
  }else{
    if(hit(4)||hit(5))ctx.cycle(hit(5)?1:-1);
    if(hit(2))ctx.reload();
    if(hit(6)){ctx.aim(true);aimed=true}
    if(hit(7)){ctx.fire(true);shooting=true}
  }
  if(hit(0))ctx.jump();
  prev=physical;
  return state
 }
}
