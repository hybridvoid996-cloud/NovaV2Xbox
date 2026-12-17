export function controller(){
 let prev=[],piece=0,trigger=-1,aiming=false,editing=false,shooting=false;
 return function poll(pad,v,dt,ctx){
  const state={x:0,z:0,fast:false,low:false,turn:0,tilt:0,center:false};
  const buttons=pad?.buttons.map(b=>b.pressed)??[];
  const hit=i=>buttons[i]&&!prev[i];
  if(aiming&&!buttons[6]){ctx.aim(false);aiming=false}
  if(shooting&&!buttons[7]){ctx.fire(false);shooting=false}
  if(trigger>=0&&!buttons[trigger]){ctx.hold(false);trigger=-1}
  if(editing&&!buttons[7]){ctx.paint(false,!!pad);editing=false}
  if(!pad){prev=[];return state}
  const stick=(i)=>{
    const x=pad.axes[i]||0,y=pad.axes[i+1]||0,r=Math.hypot(x,y),d=v.dead/100;
    const scale=r>d?(Math.min(1,r)-d)/((1-d)*r):0;
    return [x*scale,y*scale]
  };
  const [x,y]=stick(0),[rx,ry]=stick(2);
  state.x=-x;state.z=-y;state.fast=buttons[10];state.low=buttons[11];
  state.center=!!(rx||ry||buttons.some(Boolean)||x||y);
  const speed=dt*.65*(ctx.editing?v.stick*v.padEdit/100:ctx.building?v.stick*v.padBuild/100:buttons[6]?v.aim:v.stick);
  state.turn=-rx*speed;state.tilt=ry*speed*.72*(v.flip?-1:1);
  if(hit(9))ctx.menu();
  else if(hit(12))ctx.edit();
  else if(hit(1))ctx.mode(ctx.building?null:piece);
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
    if(hit(6)){ctx.aim(true);aiming=true}
    if(hit(7)){ctx.fire(true);shooting=true}
  }
  if(hit(0))ctx.jump();
  prev=buttons;
  return state
 }
}
