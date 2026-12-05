// Nova loading screen (canvas). White dots spiral in and form the Nova N, the solid N fades in on top
// (CSS), a ring of dots spins around it as the loading indicator, and when Nova is ready the N shatters
// into dots that explode outward with a shockwave (NovaBootParticles.burst(), called from home-boot.js).
(()=>{
 'use strict';
 const start=()=>{
  const host=document.getElementById('nova-home-boot');if(!host||!host.classList.contains('nbp'))return;
  const canvas=host.querySelector('.nbp-canvas');if(!canvas)return;const ctx=canvas.getContext('2d');
  const reduced=document.documentElement.classList.contains('reduce-motion');
  let W=0,H=0,S=240,CX=0,CY=0,parts=[],ring=[],stray=[],t0=performance.now(),raf=0,bursting=0,alive=true,img=null;
  const ease4=k=>1-(1-k)**4,ease3=k=>1-(1-k)**3;
  function size(){const dpr=Math.min(1.5,devicePixelRatio||1);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);
   S=Math.min(330,Math.max(200,Math.min(W,H)*.46));CX=W/2;CY=H*.42;
   host.style.setProperty('--nbp-size',Math.round(S)+'px');host.style.setProperty('--nbp-gap',Math.round(S*.36+30)+'px')}
  function build(){
   // the N: sample the logo's opaque pixels
   const off=document.createElement('canvas');off.width=off.height=200;const o=off.getContext('2d',{willReadFrequently:true});o.drawImage(img,0,0,200,200);
   const data=o.getImageData(0,0,200,200).data,step=W<600?3:2.4,far=Math.max(W,H);parts=[];
   for(let y=0;y<200;y+=step)for(let x=0;x<200;x+=step){if(data[(((y|0)*200+(x|0))*4)+3]<=110)continue;
    const tx=CX+(x/200-.5)*S,ty=CY+(y/200-.5)*S,a=Math.random()*Math.PI*2,r=far*(.55+Math.random()*.5);
    parts.push({tx,ty,x:tx,y:ty,sx:CX+Math.cos(a)*r-tx,sy:CY+Math.sin(a)*r-ty,sw:1.4+Math.random()*1.4,d:Math.random()*.9,s:.7+Math.random()*1.1,tw:Math.random()*6.28})}
   // the loading ring: dots on a circle around the N
   const RR=S*.56,n=W<600?110:150;ring=[];
   for(let i=0;i<n;i++){const a=i/n*Math.PI*2;ring.push({a,r:RR+(Math.random()-.5)*3,s:1+Math.random()*.9,d:.9+(i/n)*.5,x:0,y:0})}
   stray=Array.from({length:Math.round(parts.length*.05)},()=>({x:Math.random()*W,y:Math.random()*H,vx:(Math.random()-.5)*12,vy:(Math.random()-.5)*12,s:.5+Math.random(),a:.12+Math.random()*.3}));
  }
  let last=performance.now();
  function frame(now){
   if(!alive)return;raf=requestAnimationFrame(frame);
   const t=reduced?99:(now-t0)/1000,dt=Math.min(.05,(now-last)/1000);last=now;ctx.clearRect(0,0,W,H);ctx.fillStyle='#fff';
   const B=bursting?Math.min(1,(now-bursting)/1100):0;
   // idle float of the whole mark (matches the CSS float of the solid N)
   const fy=0;
   // background dust
   for(const s of stray){s.x+=s.vx*dt;s.y+=s.vy*dt;if(s.x<0)s.x=W;if(s.x>W)s.x=0;if(s.y<0)s.y=H;if(s.y>H)s.y=0;ctx.globalAlpha=s.a*(1-B);ctx.fillRect(s.x,s.y,s.s,s.s)}
   // the N
   const sweep=t>1.9?CX-S*.7+(((t-1.9)%3)/3)*S*1.6:-1e4,dim=Math.min(1,Math.max(0,(t-1.3)/.8));
   for(const p of parts){
    if(bursting){const e=ease3(B),z=p.s*(1+B*.6);p.x=p.bx+p.vx*e;p.y=p.by+p.vy*e+90*B*B;ctx.globalAlpha=(1-B)**1.4;ctx.fillRect(p.x,p.y,z,z);continue}
    const k=Math.min(1,Math.max(0,(t-p.d*.45)/1.05)),e=ease4(k),m=1-e,ang=m*p.sw,c=Math.cos(ang),s=Math.sin(ang);
    if(k<1){p.x=p.tx+(p.sx*c-p.sy*s)*m;p.y=p.ty+(p.sx*s+p.sy*c)*m;ctx.globalAlpha=.85}
    else{p.x=p.tx+Math.sin(t*1.3+p.tw)*.35;p.y=p.ty+fy+Math.cos(t*1.1+p.tw)*.35;const lit=Math.exp(-(((p.tx-sweep)/34)**2));
     ctx.globalAlpha=Math.min(1,(.45+.35*Math.sin(t*2.2+p.tw+p.tx*.02))*(1-dim*.7)+lit*.9)}
    ctx.fillRect(p.x,p.y,p.s,p.s);
   }
   // the loading ring: a bright head with a fading tail spins around the N
   const err=host.classList.contains('boot-error'),head=(t*3.4)%(Math.PI*2);
   for(const q of ring){
    if(bursting){const e=ease3(B);q.x=q.bx+q.vx*e;q.y=q.by+q.vy*e;ctx.globalAlpha=(1-B)**1.2*.9;ctx.fillRect(q.x,q.y,q.s,q.s);continue}
    const k=Math.min(1,Math.max(0,(t-q.d)/.6)),e=ease4(k);if(k<=0)continue;
    const r=q.r*(.6+.4*e)+Math.sin(t*2+q.a*6)*1.2;q.x=CX+Math.cos(q.a)*r;q.y=CY+fy*.6+Math.sin(q.a)*r;
    let behind=(head-q.a)%(Math.PI*2);if(behind<0)behind+=Math.PI*2;
    const tail=err?0:Math.max(0,1-behind/(Math.PI*1.1));
    ctx.globalAlpha=e*(.13+.87*tail**1.6);const z=q.s*(1+tail*.7);ctx.fillRect(q.x-z/2,q.y-z/2,z,z);
   }
   // outro: a flash and a shockwave ring as the N shatters
   if(bursting){
    const fl=Math.max(0,1-B*4);if(fl>0){const g=ctx.createRadialGradient(CX,CY,0,CX,CY,S*.9);g.addColorStop(0,'rgba(255,255,255,'+(.35*fl)+')');g.addColorStop(1,'rgba(255,255,255,0)');ctx.globalAlpha=1;ctx.fillStyle=g;ctx.fillRect(CX-S,CY-S,S*2,S*2);ctx.fillStyle='#fff'}
    const e=ease3(B);ctx.globalAlpha=.55*(1-B);ctx.strokeStyle='#fff';ctx.lineWidth=2.2*(1-B)+.3;ctx.beginPath();ctx.arc(CX,CY,S*.35+e*Math.max(W,H)*.7,0,Math.PI*2);ctx.stroke();
    if(B>=1){alive=false;cancelAnimationFrame(raf)}
   }
   ctx.globalAlpha=1;
  }
  size();
  addEventListener('resize',()=>{if(!alive||bursting)return;size();if(img?.complete)build()});
  img=new Image();img.decoding='async';img.onload=()=>{build();last=performance.now();raf=requestAnimationFrame(frame)};img.src='/Nova12.png';
  window.NovaBootParticles={
   burst(){
    if(bursting)return;if(!parts.length){alive=false;return}
    bursting=performance.now();
    // every dot of the N (the solid logo hides under them) flies out from the centre
    for(const p of parts){const dx=p.tx-CX,dy=p.ty-CY,d=Math.hypot(dx,dy)||1,a=Math.atan2(dy,dx)+(Math.random()-.5)*.5,f=120+Math.random()*380+d*1.6;
     p.bx=p.tx;p.by=p.ty;p.vx=Math.cos(a)*f;p.vy=Math.sin(a)*f}
    for(const q of ring){q.bx=q.x||CX+Math.cos(q.a)*q.r;q.by=q.y||CY+Math.sin(q.a)*q.r;const f=160+Math.random()*260;q.vx=Math.cos(q.a+.35)*f;q.vy=Math.sin(q.a+.35)*f}
    if(document.hidden)alive=false;
   },
   stop(){alive=false;cancelAnimationFrame(raf)}
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else if(alive){last=performance.now();raf=requestAnimationFrame(frame)}});
 };
 if(document.getElementById('nova-home-boot'))start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
