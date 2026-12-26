// Channel Zero, an original Nova outfit: a late-night TV set in a varsity jacket.
import * as K from "./kit.mjs";import {start,v3,bell} from "./body.mjs";
const {sin,cos,abs,min,max,PI,hypot,mix,smooth,clamp,sheet,tube,net}=K;
const denim=[38,46,78],violet=[96,44,168],cream=[236,222,196],orange=[250,120,34],set=[244,138,42],dark=[26,24,34],cloth=[52,50,66],chrome=[196,200,212];
export async function forge(loader){
const B=await start(loader,{suit:{rough:.85},jacket:{rough:.72},shell:{rough:.32},screen:{rough:.12},metal:{rough:.25,metal:.8},shoe:{rough:.5}}),{T,at,one,cap,sm,plate,bodyW,ring,sides,torso,suit,hand,boot,put,aim,wrap,done}=B;
const bunch=(p,A,L)=>.005*sin(p.clone().sub(A).dot(L.d)*150)*bell(p.clone().sub(A).dot(L.d)/.07);
// Hoodie underneath, then loose jeans.
suit({color:()=>cloth,uv:()=>[0,0],step:.017});
net('suit',new T.Box3(v3(-.32,.06,-.24),v3(.32,1.02,.22)),.0125,p=>{let d=torso(p,.004,.87,1.0);for(const q of sides){d=sm(d,cap(p,q.T,q.N,.094,.076)-bunch(p,q.N,q.th),.04);d=sm(d,cap(p,q.N,q.F.clone().lerp(q.N,.06),.076,.066)-bunch(p,q.N,q.ca)-bunch(p,q.F,q.ca),.02)}return d},{weigh:bodyW,uv:p=>[1,B.seam(p)],color:()=>denim});
// Varsity jacket: violet body, cream sleeves, ribbed hem.
const ends=sides.map(q=>q.E.clone().lerp(q.W,.80));
net('jacket',new T.Box3(v3(-.62,.95,-.25),v3(.62,1.50,.24)),.0100,p=>{let d=torso(p,.020+.010*bell((p.y-1.04)/.05),.985,1.445);sides.forEach((q,i)=>{const t=p.clone().sub(q.E).dot(q.la.d),puff=.004*sin(t*85)*bell(t/.12);d=sm(d,cap(p,q.A,q.E,.080,.072)-puff,.04);d=sm(d,cap(p,q.E,ends[i],.072,.062)-puff,.02)});return d},
 {weigh:bodyW,uv:p=>{let b=-1;for(const q of sides)if(p.x*q.s>.05)b=max(b,min(p.clone().sub(q.A).dot(q.ua.d)-.030,(p.x*q.s-.165)));return[1,b]},color:()=>violet});
plate((u,v)=>ring(mix(.945,1.005,v),u*2*PI+PI,.022-.006*bell((v-.5)/.6)),{nu:56,nv:6,closed:true,th:.012,mat:'jacket',color:orange,weigh:()=>[['pelvis',.6],['spine_01',.4]]});
for(const q of sides)plate((u,v)=>q.la.at(mix(.76,.92,v),u*2*PI*q.s,.055),{nu:28,nv:6,closed:true,mat:'jacket',color:orange,weigh:()=>[['lowerarm_'+q.k,.75],['hand_'+q.k,.25]]});
// Collar and the rolled hood behind the neck.
plate((u,v)=>{const a=u*2*PI+PI,r=mix(.118,.128,v);return v3(sin(a)*r,mix(1.410,1.470,v)-.035*bell(wrap(a)/.6),-.016+cos(a)*r*.96)},{nu:44,nv:7,closed:true,th:.014,mat:'jacket',color:orange,weigh:()=>[['spine_05',.8],['neck_01',.2]]});
for(let r=0;r<2;r++)tube('suit',Array.from({length:13},(_,i)=>{const a=PI+(i/12-.5)*3.5,k=.118+.020*r;return v3(sin(a)*k,1.470-.030*r-.030*(1-abs(i/12-.5)*2)*r+.010*bell((i-6)/3),-.030+cos(a)*k*.92)}),v=>.024*(.45+.55*sin(v*PI)),{sides:10,rect:[0,0,0,0],weigh:()=>[['spine_05',1]],color:()=>cloth});
for(let i=0;i<5;i++){const p=ring(1.055+i*.075,0,.027);put('metal',new T.CylinderGeometry(.0095,.0095,.008,14),aim(p,v3(0,0,1)),{weigh:one(i<2?'spine_02':'spine_04'),color:cream})}
for(const s of [1,-1]){const a=s*.17;tube('metal',[ring(1.425,a*1.2,.016),ring(1.37,a,.030),ring(1.30,a*.9,.033),ring(1.24,a*.85,.031)],.0045,{sides:6,color:()=>cream,weigh:one('spine_05')})}
// ---------- the set ----------
const C=v3(0,1.640,.006),hW=one('head'),box=(p,x,y,z,r)=>{const a=max(abs(p.x)-x+r,0),b=max(abs(p.y)-y+r,0),c=max(abs(p.z)-z+r,0);return hypot(a,b,c)-r+min(max(abs(p.x)-x+r,abs(p.y)-y+r,abs(p.z)-z+r),0)};
const L=v3();net('shell',new T.Box3(v3(-.21,1.47,-.20),v3(.21,1.81,.18)),.0070,p=>{L.subVectors(p,C);const k=1-.30*smooth(.02,-.17,L.z);let d=box(v3(L.x/k,L.y/k,L.z),.172,.138,.150,.036);
  const face=box(v3(L.x+.026,L.y,L.z-.150),.118,.108,.022,.040);return max(d,-face)},
 {weigh:hW,uv:p=>[p.z>C.z+.119&&abs(p.x+.026)<.117&&abs(p.y-C.y)<.107?2:1,p.x],color:p=>p.z>C.z+.119&&abs(p.x+.026)<.117&&abs(p.y-C.y)<.107?dark:set});
sheet('screen',{nu:30,nv:24,rect:[0,0,1,1],weigh:hW,color:()=>[10,14,22],f:(u,v)=>{const x=(u-.5)*2,y=(v-.5)*2,X=x*Math.sqrt(1-y*y*.20),Y=y*Math.sqrt(1-x*x*.20);return v3(C.x-.026+X*.112,C.y+Y*.102,C.z+.128+.020*(1-x*x)*(1-y*y))}});
// Knobs, speaker and aerials.
for(const [y,r] of [[.070,.021],[.014,.017]]){put('metal',new T.CylinderGeometry(r,r*1.12,.022,20),aim(v3(C.x+.134,C.y+y,C.z+.156),v3(0,0,1)),{weigh:hW,color:chrome});put('shell',new T.BoxGeometry(.006,r*1.7,.012),new T.Matrix4().makeRotationZ(y*9).setPosition(C.x+.134,C.y+y,C.z+.168),{weigh:hW,color:dark},[3,0])}
for(let i=0;i<5;i++)put('shell',new T.BoxGeometry(.036,.0055,.010),new T.Matrix4().makeTranslation(C.x+.134,C.y-.032-i*.014,C.z+.147),{weigh:hW,color:dark},[3,0]);
put('shell',new T.SphereGeometry(.040,24,10,0,2*PI,0,PI/2),new T.Matrix4().makeTranslation(0,C.y+.132,-.02),{weigh:hW,color:dark},[3,0]);
for(const s of [1,-1]){const a=v3(.012*s,C.y+.155,-.02),b=v3(.120*s,C.y+(s>0?.315:.275),-.045);tube('metal',[a,a.clone().lerp(b,.5),b],v=>.0052*(1-.45*v),{sides:8,color:()=>chrome,weigh:hW});put('screen',new T.SphereGeometry(.0125,14,10),new T.Matrix4().setPosition(b),{weigh:hW,color:orange},[5,5])}
put('shell',new T.CylinderGeometry(.066,.074,.075,24),new T.Matrix4().makeTranslation(0,1.485,-.006),{weigh:()=>[['neck_01',.5],['head',.5]],color:dark},[3,0]);
// ---------- hands and shoes ----------
for(const q of sides){hand(q,{mat:'suit',color:()=>dark,uv:()=>[0,0],fat:1.1});
 boot(q,{mat:'shoe',color:p=>p.y<.030?cream:p.z>q.Bl.z+.045?cream:orange,uv:p=>[p.y,p.z-q.Bl.z],fat:1.22,sole:.012,lift:.030});
 for(let i=0;i<4;i++){const z=q.Bl.z-.035+i*.020,y=.098-i*.0105;tube('shoe',[v3(q.Bl.x-.030,y-.006,z),v3(q.Bl.x,y+.006,z+.004),v3(q.Bl.x+.030,y-.006,z)],.0048,{sides:6,color:()=>cream,weigh:one('foot_'+q.k)})}}
return done()}
