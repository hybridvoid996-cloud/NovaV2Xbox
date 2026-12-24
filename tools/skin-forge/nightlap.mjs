// Nightlap, an original Nova outfit: a street racer who drives by their own light.
import * as K from "./kit.mjs";import {start,v3,bell} from "./body.mjs";
const {sin,cos,abs,min,max,PI,hypot,mix,smooth,sheet,tube,net}=K;
const coal=[30,31,38],bone=[214,216,224],pit=[17,18,23],slate=[62,65,76];
export async function forge(loader){
const B=await start(loader,{suit:{rough:.72},jacket:{rough:.46},shell:{rough:.24,metal:.15},visor:{rough:.08},cord:{rough:.4}}),{T,at,one,cap,sm,plate,bodyW,ring,sides,torso,seam,suit,hand,boot,put,aim,oval,wrap,done}=B;
suit({color:()=>coal,uv:p=>{if(p.y>.93)return[-1,.06];seam(p);return[seam.x,seam.z]}});
// Jacket: cropped, padded, a white yoke over the shoulders.
const ends=sides.map(q=>q.E.clone().lerp(q.W,.84));
net('jacket',new T.Box3(v3(-.60,.94,-.24),v3(.60,1.50,.22)),.0098,p=>{let d=torso(p,.012+.006*abs(sin(p.y*62)),.985,1.445);sides.forEach((q,i)=>{const t=p.clone().sub(q.E).dot(q.la.d),puff=.004*abs(sin(t*70));d=sm(d,cap(p,q.A,q.E,.077,.066)-puff,.04);d=sm(d,cap(p,q.E,ends[i],.066,.052)-puff,.02)});return d},
 {weigh:bodyW,uv:p=>[p.x*p.x<.03?p.y-.985:.2,abs(p.x)>.19?seam(p):.06],color:p=>{const y=p.y-abs(p.x)*-.05;return abs(p.x)>.33?coal:pit}});
// Collar, cuffs and belt.
plate((u,v)=>{const a=u*2*PI+PI,r=mix(.122,.128,v)+.012*bell((v-.5)/.35);return v3(sin(a)*r,mix(1.405,1.500,v)-.030*bell(wrap(a)/.5)*v,-.016+cos(a)*r*.96)},{nu:44,nv:8,closed:true,th:.014,mat:'shell',color:pit,weigh:()=>[['spine_05',.8],['neck_01',.2]]});
for(const q of sides)plate((u,v)=>q.la.at(mix(.83,.95,v),u*2*PI*q.s,.055),{nu:26,nv:4,closed:true,mat:'shell',color:slate,weigh:()=>[['lowerarm_'+q.k,.7],['hand_'+q.k,.3]]});
plate((u,v)=>ring(mix(.925,.968,v),u*2*PI+PI,.008),{nu:48,nv:4,closed:true,mat:'shell',color:slate,weigh:one('pelvis')});
for(const q of sides){const {k,s,A,E,N,ua,la,th,ca}=q;
 // Shoulder cups: layered, swept outwards.
 for(let i=0;i<2;i++)plate((u,v)=>{const x=(u-.5)*2,a=x*(1.25-.2*i),t=mix(-.20+.24*i,.26+.22*i,v),r=.094+.010*i-.006*x*x+.012*sin(v*PI);return ua.at(t,a+PI/2,r)},{nu:20,nv:9,th:.008,mat:'shell',color:i?pit:bone,core:()=>A,weigh:()=>[['clavicle_'+k,.4],['upperarm_'+k,.6]]});
 // Elbow and knee sliders.
 plate((u,v)=>{const a=u*2*PI,w=v*1.35,r=sin(w)*.060;return E.clone().addScaledVector(la.Z,-(.040+cos(w)*.036)).addScaledVector(ua.d,cos(a)*r*1.2).addScaledVector(la.X,sin(a)*r*s)},{nu:22,nv:6,closed:true,mat:'shell',color:slate,core:()=>E,rim:'top',weigh:()=>[['upperarm_'+k,.5],['lowerarm_'+k,.5]]});
 plate((u,v)=>{const x=(u-.5)*2,y=mix(.082,-.105,v),n=(1-.42*(2*v-1)**4)*(1-.18*v),a=x*1.12*n;return N.clone().add(v3(sin(a)*.074*s,y+.012*x*x*(1-2*v),.002+cos(a)*(.076+.020*bell((v-.42)/.28))-.018*v*v))},{nu:20,nv:16,th:.009,mat:'shell',color:bone,core:()=>N,weigh:()=>[['thigh_'+k,.42],['calf_'+k,.58]]});
 // Thigh guards: a long outer panel with a lit slot.
 plate((u,v)=>{const x=(u-.5)*2;return th.at(mix(.10+.07*x*x,.74-.10*x*x,v),PI*.36+x*mix(.95,.62,v),mix(.112,.084,v)+.004*sin(v*PI))},{nu:20,nv:16,th:.008,mat:'shell',color:bone,core:p=>q.H.clone().addScaledVector(th.d,p.clone().sub(q.H).dot(th.d)),weigh:p=>{const t=smooth(.95,.86,p.y);return[['thigh_'+k,.6+.4*t],['pelvis',.4*(1-t)]]}});
 // Tall racing boot with a lit sole.
 plate((u,v)=>ca.at(mix(.40+.05*bell(wrap(u*2*PI)/.8)*-1,.94,v),u*2*PI*s,mix(.073,.056,v)+.004*sin(v*PI),.08),{nu:30,nv:10,closed:true,mat:'shell',color:pit,weigh:p=>{const t=smooth(.8,1,p.clone().sub(N).dot(ca.d)/ca.L);return[['calf_'+k,1-.4*t],['foot_'+k,.4*t]]}});
 plate((u,v)=>ca.at(mix(.40,.84,v),(u-.5)*1.5,mix(.082,.066,v),.10),{nu:14,nv:10,mat:'shell',color:bone,core:p=>N.clone().addScaledVector(ca.d,p.clone().sub(N).dot(ca.d)),weigh:one('calf_'+k)});
 boot(q,{color:()=>coal,uv:p=>[4,p.z-q.Bl.z],fat:1.08,sole:.010,lift:.030});
 const h=hand(q,{color:()=>coal,uv:()=>[-1,.06]});
 plate((u,v)=>{const x=(u-.5)*2,y=(v-.5)*2;return h.palm.clone().addScaledVector(la.d,y*.036).addScaledVector(h.across,x*.036).addScaledVector(h.back,.031-.010*x*x-.004*y*y)},{nu:10,nv:7,th:.006,mat:'shell',color:bone,core:()=>h.palm,weigh:one(h.hb)});
}
// ---------- helmet ----------
const C=v3(0,1.602,.004),hW=one('head');
net('shell',new T.Box3(v3(-.17,1.42,-.27),v3(.17,1.80,.19)),.0072,p=>{let d=oval(p,C,.128,.140,.150);d=sm(d,oval(p,v3(0,1.525,.062),.078,.052,.088),.035);
  // A blade that starts at the brow and leaves the back of the helmet.
  d=sm(d,max(oval(p,v3(0,1.655,-.085),.5,.090,.150),abs(p.x)-.010),.022);for(const s of [1,-1])d=sm(d,oval(p,v3(.112*s,1.60,-.055),.030,.034,.085),.02);return max(d,1.462-p.y)},
 {weigh:hW,uv:()=>[3,0],color:()=>bone});
const vis=(u,v,o=1)=>{const x=(u-.5)*2,a=x*1.30,y=mix(1.553,1.662,v)-.014*x*x*(1-v)+.004*x*x,k=Math.sqrt(max(.02,1-((y-C.y)/.140)**2));return v3(sin(a)*.128*k*1.035*o,y,C.z+cos(a)*.150*k*1.045*o)};
sheet('visor',{nu:44,nv:14,f:vis,rect:[0,0,1,1],weigh:hW,color:()=>[8,9,14]});
{const e=[];for(let i=0;i<=14;i++)e.push(vis(i/14,0));for(let i=1;i<4;i++)e.push(vis(1,i/4));for(let i=14;i>=0;i--)e.push(vis(i/14,1));for(let i=3;i>0;i--)e.push(vis(0,i/4));tube('shell',e,.0065,{sides:7,closed:true,weigh:hW,color:()=>pit})}
// Three lengths of light cable run out of the helmet like a ponytail.
for(let i=0;i<3;i++){const x=(i-1)*.022,pts=[[x*.5,1.655,-.145],[x,1.640,-.205],[x*1.6,1.580,-.246],[x*2.3,1.500,-.256],[x*2.0,1.420,-.246],[x*3.0,1.345-.03*(i%2),-.252]].map(q=>v3(...q));
 tube('cord',pts,v=>.0125*(1-.45*v),{sides:8,rect:[0,0,1,1],color:()=>pit,weigh:p=>{const t=smooth(1.64,1.36,p.y)*.8;return[['head',1-t],['spine_05',t]]}});}
put('shell',new T.CylinderGeometry(.034,.040,.035,16),aim(v3(0,1.652,-.150),v3(0,.15,-1)),{weigh:hW,color:slate});
return done()}
