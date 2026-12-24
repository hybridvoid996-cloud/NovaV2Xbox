// Mothilde, an original Nova outfit: queen of the moths, her folded wings worn as a cape.
import * as K from "./kit.mjs";import {start,v3,bell} from "./body.mjs";
const {V,sin,cos,abs,min,max,PI,hypot,mix,smooth,clamp,noise,sheet,tube,net}=K;
const cream=[238,222,198],rose=[190,96,110],plum=[70,38,66],wine=[112,42,66],gold=[214,160,76],dusk=[44,28,48];
export async function forge(loader){
const B=await start(loader,{suit:{rough:.92},velvet:{rough:.8},gold:{rough:.28,metal:.85},fur:{rough:.95},wing:{rough:.8,two:true},gem:{rough:.12}}),{T,at,one,cap,sm,plate,bodyW,ring,sides,torso,suit,hand,boot,put,aim,oval,hang,wrap,done}=B;
const slim=y=>-.020-.020*bell((y-1.06)/.075);
suit({g:slim,arm:[.049,.040,.029],leg:[.076,.053,.029],neck:.043,step:.0125,color:p=>K.blend(plum,dusk,smooth(.9,.4,p.y))});
let seed=5;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
// One lock of fur: a bent, tapering spike.
const lock=(p,dir,len,r,weigh,color,droop=.35)=>{const d=dir.clone().normalize(),e=p.clone().addScaledVector(d,len*.55),f=e.clone().addScaledVector(d,len*.45).add(v3(0,-len*droop,0)),g=new T.BufferGeometry(),X=new V().crossVectors(d,abs(d.y)>.8?v3(1,0,0):v3(0,1,0)).normalize(),Y=new V().crossVectors(d,X),P=[],N=[],U=[],I=[];
 for(const [c,k,t] of [[p,1,0],[e,.72,.55]])for(let i=0;i<5;i++){const a=i/5*2*PI,n=X.clone().multiplyScalar(cos(a)).addScaledVector(Y,sin(a));P.push(...c.clone().addScaledVector(n,r*k).toArray());N.push(...n.addScaledVector(d,.35).normalize().toArray());U.push(1,t)}P.push(...f.toArray());N.push(...d.toArray());U.push(1,1);
 for(let i=0;i<5;i++){const j=(i+1)%5;I.push(i,j,5+i,j,5+j,5+i,5+i,5+j,10)}g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);K.solid('fur',g,new T.Matrix4(),{weigh,color})};
// ---------- bodice ----------
plate((u,v)=>{const a=u*2*PI+PI,t=wrap(a),y=mix(1.000-.050*bell(t/.35),1.385-.10*bell((t-PI/2)/.42),v);return ring(y,a,slim(y)+.012,.010)},{nu:68,nv:22,closed:true,th:.007,mat:'velvet',color:p=>K.blend(wine,rose,smooth(1.02,1.36,p.y)*.7),weigh:p=>['spine_01','spine_02','spine_03','spine_04','spine_05'].map((n,i)=>[n,bell((p.y-1.00-.085*i)/.06)])});
plate((u,v)=>{const a=u*2*PI+PI,y=mix(.965,.998,v)-.030*bell(wrap(a)/.35);return ring(y,a,slim(y)+.018,.010)},{nu:56,nv:4,closed:true,mat:'gold',color:gold,weigh:()=>[['pelvis',.6],['spine_01',.4]]});
{const p=ring(.950,0,.004);put('gem',new T.OctahedronGeometry(.022).toNonIndexed(),new T.Matrix4().makeScale(.8,1.35,.5).setPosition(p.x,p.y+.002,p.z+.012),{weigh:one('pelvis'),color:[70,220,200]},[1,1])}
// ---------- petals ----------
for(let layer=0;layer<2;layer++)for(const q of sides)for(const [c,wide,len] of (layer?[[.62,.40,.315],[1.42,.42,.330],[2.25,.44,.335]]:[[.27,.34,.235],[1.00,.38,.255],[1.82,.40,.260],[2.68,.42,.270]]))
 plate((u,v)=>{const x=(u-.5)*2,taper=1-.62*v**2.6,a=q.s*(c+wide*x*taper),y=.965-v*(len-.03*x*x*v),side=bell((c-1.4)/.8),p=ring(max(.90,y),a,-.006+(layer?.001:.010)+(.045+.045*side)*v**.75+.010*sin(x*PI*1.5)*v*.4);p.y=y;return p},{nu:14,nv:14,th:.004,mat:'velvet',color:p=>{const t=smooth(.95,.66,p.y);return layer?K.blend(plum,dusk,t):K.blend(rose,cream,t*.9)},weigh:p=>hang(q.k,p,c)});
// ---------- arms and legs ----------
for(const q of sides){const {k,s,A,E,N,ua,la,th,ca}=q;
 plate((u,v)=>la.at(mix(.22,.95,v)+.10*bell(wrap(u*2*PI)/.7)*(1-v)*-1,u*2*PI*s,mix(.050,.037,v)),{nu:28,nv:12,closed:true,th:.005,mat:'velvet',color:p=>K.blend(rose,wine,smooth(-.1,.2,abs(p.x)-.45)),weigh:p=>{const t=smooth(.85,1,p.clone().sub(E).dot(la.d)/la.L);return[['lowerarm_'+k,1-.3*t],['hand_'+k,.3*t]]}});
 for(let j=0;j<2;j++)for(let i=0;i<20;i++){const a=(i+j*.5)/20*2*PI,p=la.at(.20+.05*j,a,.044),o=p.clone().sub(E.clone().addScaledVector(la.d,la.L*(.20+.05*j)));lock(p,o.normalize().addScaledVector(la.d,-.7),.050+.016*rnd(),.0095,()=>[['lowerarm_'+k,.75],['upperarm_'+k,.25]],K.blend(cream,rose,.25*rnd()),.15)}
 plate((u,v)=>ca.at(mix(.05+.10*(1-bell(wrap(u*2*PI)/.9)),.94,v),u*2*PI*s,K.curve([0,.071],[.3,.068],[.7,.051],[1,.047])(v),.08),{nu:30,nv:14,closed:true,th:.005,mat:'velvet',color:p=>K.blend(wine,plum,smooth(.5,.15,p.y)),weigh:p=>{const t=smooth(.85,1,p.clone().sub(N).dot(ca.d)/ca.L);return[['calf_'+k,1-.4*t],['foot_'+k,.4*t]]}});
 for(let i=0;i<24;i++){const a=i/24*2*PI,p=ca.at(.17-.07*bell(wrap(a)/.9),a,.066);lock(p,v3(p.x-N.x,.055,p.z-N.z),.044+.014*rnd(),.0095,one('calf_'+k),K.blend(cream,rose,.25*rnd()),.5)}
 boot(q,{mat:'velvet',color:p=>p.y<.022?gold:plum,uv:p=>[abs(p.y-.024)+.0005,0],fat:.90});
 hand(q,{color:()=>cream,fat:.92});
 const h=ua.at(.62,PI/2,0);plate((u,v)=>ua.at(mix(.58,.68,v),u*2*PI*s,.052),{nu:24,nv:3,closed:true,th:.004,mat:'gold',color:gold,weigh:one('upperarm_'+k)});}
// ---------- the ruff ----------
net('fur',new T.Box3(v3(-.26,1.28,-.22),v3(.26,1.50,.20)),.0125,p=>{const a=hypot(p.x/.155,(p.z+.016)/.112),r=(a-1)*.11;return hypot(r,(p.y-1.395-.02*(1-a))/1.1)-.040},{weigh:()=>[['spine_05',1]],uv:()=>[1,.25],color:()=>K.shade(cream,.82)});
for(let j=0;j<6;j++){const n=54-j*3;for(let i=0;i<n;i++){const a=(i+.5*(j%2)+.3*rnd())/n*2*PI,t=j/5,rx=mix(.205,.105,t),rz=mix(.158,.088,t),y=mix(1.352,1.462,t)-.012*bell(wrap(a)/.6),p=v3(sin(a)*rx,y,-.016+cos(a)*rz),front=bell(wrap(a)/.7);
 lock(p,v3(sin(a),mix(-.55,.75,t),cos(a)),mix(.088,.066,t)*(.8+.45*rnd())+.016*front,.0135,abs(p.x)>.12?(()=>[['spine_05',.72],['clavicle_'+(p.x>0?'l':'r'),.28]]):one('spine_05'),K.blend(cream,j<2?rose:[255,246,230],j<2?.35+.35*rnd():.6*rnd()),j<3?.5:.1)}}
// ---------- head ----------
{const hW=one('head'),C=v3(0,1.598,.0);
 net('fur',new T.Box3(v3(-.15,1.44,-.16),v3(.15,1.75,.16)),.0085,p=>{let d=oval(p,C,.092,.106,.098);d=sm(d,oval(p,v3(0,1.553,.066),.044,.036,.042),.03);return d+.0022*noise(p.x*130,p.y*60,p.z*130)},{weigh:hW,uv:(p,n)=>[1,.45+.3*n.y],color:p=>K.blend(cream,[255,248,236],smooth(1.52,1.64,p.y))});
 for(let i=0;i<190;i++){const y=1-1.45*(i+.5)/190,a=i*2.39996,r=Math.sqrt(1-y*y),d=v3(cos(a)*r,y,sin(a)*r);if(d.z>.30&&y<.86)continue;const p=v3(d.x*.090,C.y+d.y*.104,d.z*.096);lock(p,d.clone().add(v3(0,.10,-.75)),.044+.022*rnd(),.0115,hW,K.blend(cream,y>.55?rose:[255,246,230],y>.55?.25+.3*rnd():rnd()*.6),.3)}
 for(const s of [1,-1]){const m=new T.Matrix4().makeRotationY(s*.62).multiply(new T.Matrix4().makeRotationZ(-s*.22)).setPosition(.054*s,1.606,.066);put('gem',new T.SphereGeometry(1,28,20),m.clone().multiply(new T.Matrix4().makeScale(.034,.045,.024)),{weigh:hW,color:[64,14,44]},[1,2]);put('gold',new T.TorusGeometry(1,.09,8,36),m.clone().multiply(new T.Matrix4().makeScale(.0355,.0465,.030)),{weigh:hW,color:gold});
  // Feathered antennae.
  const root=v3(.030*s,1.690,.052),c=new T.CatmullRomCurve3([root,v3(.052*s,1.760,.078),v3(.098*s,1.838,.062),v3(.158*s,1.888,.012),v3(.205*s,1.892,-.050)]);tube('gold',c.points,v=>.0056*(1-.6*v),{sides:7,rect:[0,0,1,1],weigh:hW,color:()=>gold});
  for(let i=0;i<34;i++){const t=.16+.84*i/33,p=c.getPoint(t),tan=c.getTangent(t),n=new V().crossVectors(tan,v3(0,.25,1)).normalize(),l=.056*Math.pow(sin(PI*(.10+.86*(i/33))),.7);for(const e of [1,-1])lock(p,n.clone().multiplyScalar(e).addScaledVector(tan,.65),l,.0030,hW,K.blend(cream,rose,i/33),.0)}}
 // The curled tongue and a crescent crown.
 tube('gold',Array.from({length:14},(_,i)=>{const a=i*.62,r=.019*(1-i/16);return v3(.0015*i-.008,1.532-.010+cos(a)*r,.108+sin(a)*r)}),v=>.0034*(1-.5*v),{sides:6,rect:[0,0,1,1],weigh:hW,color:()=>gold});
 {const m=v3(0,1.722,.076);net('gold',new T.Box3().setFromCenterAndSize(m,v3(.13,.13,.05)),.0045,p=>{const x=p.x-m.x,y=p.y-m.y,z=p.z-m.z+y*.35;return max(hypot(x,y)-.044,.038-hypot(x,y-.018),abs(z)-.0065)},{weigh:hW,uv:()=>[1,0],color:()=>gold});put('gem',new T.OctahedronGeometry(.0105).toNonIndexed(),new T.Matrix4().makeTranslation(0,1.732,.078),{weigh:hW,color:[70,220,200]},[1,1]);
  for(const s of [1,-1])tube('gold',[v3(0,1.684,.092),v3(.040*s,1.688,.078),v3(.078*s,1.676,.030),v3(.088*s,1.655,-.030)],.0050,{sides:7,weigh:hW,rect:[0,0,1,1],color:()=>gold})}}
// ---------- wings ----------
const wing=(s,{root,from,to,len,z,nu,nv,mark})=>plate((u,v)=>{const a=mix(from,to,u),r=len(u)*(1-.030*(1-abs(cos(u*PI*4.5)))*smooth(.6,1,v)),t=mix(.05,1,v)*r,x=root[0]+cos(a)*t,y=root[1]+sin(a)*t;return v3(x*s,y,root[2]-z(u,t)-.004*sin(u*PI*9)*v)},
 {nu,nv,th:.0025,mat:'wing',color:mark,core:()=>v3(0,1.1,.3),weigh:p=>{const t=smooth(1.36,.80,p.y);return[['spine_05',1-.62*t],['spine_03',.40*t],['pelvis',.22*t]]}});
for(const s of [1,-1]){
 wing(s,{root:[.018,1.375,-.140],from:-1.62,to:-1.08,len:K.curve([0,.70],[.3,.80],[.6,.82],[.85,.70],[1,.52]),z:(u,t)=>.030+.055*t,nu:30,nv:26,mark:()=>[150,96,112]});
 wing(s,{root:[.030,1.395,-.150],from:-1.40,to:-.62,len:K.curve([0,.40],[.25,.52],[.6,.66],[.85,.67],[1,.50]),z:(u,t)=>.045+.060*t-.10*u*t,nu:36,nv:26,mark:()=>[196,150,130]});}
return done()}
