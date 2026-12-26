// Vaultkeeper, an original Nova outfit: the bank's front door, dressed for the evening.
import * as K from "./kit.mjs";import {start,v3,bell} from "./body.mjs";
const {sin,cos,abs,min,max,PI,hypot,mix,smooth,clamp,sheet,tube,net}=K;
const black=[30,28,38],lining=[150,28,48],gold=[236,176,58],pale=[255,214,112],shirt=[238,234,226],steel=[84,88,104],ink=[16,15,20];
export async function forge(loader){
const B=await start(loader,{suit:{rough:.62},satin:{rough:.36},gold:{rough:.26,metal:.9},steel:{rough:.34,metal:.8},shoe:{rough:.18},light:{rough:.4}}),{T,at,one,cap,sm,plate,bodyW,ring,sides,torso,suit,hand,boot,put,aim,wrap,hang,done}=B;
const bunch=(p,A,L)=>.0035*sin(p.clone().sub(A).dot(L.d)*150)*bell(p.clone().sub(A).dot(L.d)/.06);
// Metres round a sleeve or trouser leg, so the pinstripes run along it.
const run=(p,a,b,A,E)=>{const q=sides[p.x>0?0:1],low=p.clone().sub(q[E]).dot(q[b].d)>0,L=q[low?b:a],r=p.clone().sub(q[low?E:A]);return Math.atan2(r.dot(L.Z),r.dot(L.X)*1)*.066};
// Trousers and a fitted jacket.
net('suit',new T.Box3(v3(-.30,.07,-.24),v3(.30,1.02,.22)),.0125,p=>{let d=torso(p,-.004,.87,1.0);for(const q of sides){d=sm(d,cap(p,q.T,q.N,.086,.066)-bunch(p,q.N,q.th),.04);d=sm(d,cap(p,q.N,q.F.clone().lerp(q.N,.04),.066,.058)-bunch(p,q.F,q.ca),.02)}return d},{weigh:bodyW,uv:p=>[1,run(p,'th','ca','H','N')],color:()=>black});
const ends=sides.map(q=>q.E.clone().lerp(q.W,.88));
net('suit',new T.Box3(v3(-.62,.90,-.24),v3(.62,1.49,.22)),.0100,p=>{let d=torso(p,.012-.006*bell((p.y-1.05)/.06),.925,1.448);sides.forEach((q,i)=>{d=sm(d,cap(p,q.A.clone().add(v3(0,.010,0)),q.E,.080,.062)-bunch(p,q.E,q.ua),.035);d=sm(d,cap(p,q.E,ends[i],.062,.050)-bunch(p,q.E,q.la),.02)});return d},{weigh:bodyW,uv:p=>{for(const q of sides)if(p.x*q.s>.165&&p.clone().sub(q.A).dot(q.ua.d)>-.02)return[1,run(p,'ua','la','A','E')];return[2,0]},color:()=>black});
// Shirt front, tie, lapels.
const v0=1.150,v1=1.440;
sheet('satin',{nu:16,nv:20,rect:[2,0,0,0],weigh:bodyW,color:()=>shirt,f:(u,v)=>ring(mix(v0,v1,v),(u-.5)*2*mix(.03,.50,v),.0155)});
{const y=v=>mix(1.165,1.405,v);sheet('satin',{nu:8,nv:20,rect:[1,0,0,1],weigh:one('spine_04'),color:()=>gold,f:(u,v)=>{const w=mix(.040,.016,v)*(v<.10?v/.10*.8+.2:1),p=ring(y(v),0,.022+.004*(1-(2*u-1)**2));p.x=(u-.5)*2*w*.62;return p}});
 put('satin',new T.SphereGeometry(.018,12,10),new T.Matrix4().makeScale(1,.85,.6).setPosition(0,1.415,ring(1.41,0,.022).z),{weigh:one('spine_05'),color:gold},[1,.5])}
for(const s of [1,-1]){plate((u,v)=>{const a=mix(.055,.58,v),w=mix(.10,.30,sin(clamp(v*1.02)*PI*.62))*(v>.86?mix(1,.72,(v-.86)/.14):1);return ring(mix(v0-.012,1.436,v),s*(a+u*w),.0225+.004*sin(u*PI))},{nu:9,nv:24,th:.005,mat:'satin',color:lining,weigh:bodyW});
 // Collar wings.
 plate((u,v)=>{const a=s*mix(.16,1.5,u),r=mix(.094,.086,v);return v3(sin(a)*r,mix(1.408,1.472,v)-.022*(1-u)*(1-v),-.012+cos(a)*r*1.05)},{nu:14,nv:5,th:.006,mat:'satin',color:shirt,weigh:()=>[['spine_05',.5],['neck_01',.5]]});}
plate((u,v)=>{const a=u*2*PI+PI,r=mix(.090,.082,v);return v3(sin(a)*r,mix(1.405,1.468,v),-.014+cos(a)*r)},{nu:36,nv:5,closed:true,th:.010,mat:'satin',color:shirt,weigh:()=>[['spine_05',.5],['neck_01',.5]]});
for(const [y,x] of [[1.120,.030],[1.060,.032],[1.120,-.040],[1.060,-.042]]){const p=ring(y,x/.13,.020);put('gold',new T.CylinderGeometry(.0105,.0105,.008,18),aim(p,v3(x*2,0,1)),{weigh:one('spine_02'),color:pale},[1,0])}
// Tailcoat: two long panels with a red lining.
for(const s of [1,-1])plate((u,v)=>{const y=mix(1.010,.470,v),a=PI-s*mix(.04+.05*v,1.45-.62*v,u),p=ring(max(y,.90),a,.020+.045*v+.010*sin(u*PI*3)*v);p.y=y+.055*u*v;p.z-=.030*v;return p},{nu:18,nv:24,th:.006,mat:'suit',color:black,weigh:p=>{const t=smooth(.96,.55,p.y)*.55;return[['pelvis',1-t],['thigh_'+(p.x>0?'l':'r'),t]]}});
for(const s of [1,-1])sheet('satin',{nu:14,nv:18,flip:s>0,rect:[0,0,1,1],color:()=>lining,weigh:p=>{const t=smooth(.96,.55,p.y)*.55;return[['pelvis',1-t],['thigh_'+(p.x>0?'l':'r'),t]]},f:(u,v)=>{const y=mix(1.000,.476,v),a=PI-s*mix(.05+.05*v,1.42-.62*v,u),p=ring(max(y,.90),a,.012+.045*v+.010*sin(u*PI*3)*v);p.y=y+.055*u*v;p.z-=.030*v;return p}});
// ---------- shoulders: safe corners with rivets ----------
for(const q of sides){const {k,s,A,ua}=q,g=()=>[['clavicle_'+k,.45],['upperarm_'+k,.55]];
 for(let i=0;i<2;i++)plate((u,v)=>{const x=(u-.5)*2,t=mix(-.22+.26*i,.20+.24*i,v);const a=x*(1.30-.16*i)+PI/2;const sq=1+.10*pow4(sin(2*(a-PI/2)));return ua.at(t,a,(.094+.007*i)*sq+.008*sin(v*PI))},{nu:28,nv:9,th:.010,mat:'gold',color:i?gold:pale,core:()=>A,weigh:g});
 for(let i=0;i<5;i++){const a=PI/2+(i-2)*.52,p=ua.at(.12,a,.112);put('steel',new T.SphereGeometry(.0085,10,8),new T.Matrix4().setPosition(p),{weigh:g,color:steel},[1,0])}
 // Shirt cuffs with links, then gold hands.
 plate((u,v)=>q.la.at(mix(.86,.97,v),u*2*PI*s,.047),{nu:26,nv:4,closed:true,mat:'satin',color:shirt,weigh:()=>[['lowerarm_'+k,.6],['hand_'+k,.4]]});put('gold',new T.BoxGeometry(.016,.016,.010),aim(q.la.at(.92,PI/2,.051),q.la.X),{weigh:one('lowerarm_'+k),color:pale},[1,0]);
 hand(q,{mat:'gold',color:()=>gold,uv:()=>[2,0],fat:1.10});
 boot(q,{mat:'shoe',color:p=>p.y<.022?[70,46,30]:ink,uv:()=>[1,0],fat:1.04,sole:.007,lift:.022});
 plate((u,v)=>q.ca.at(mix(.84,.97,v),u*2*PI*s,.060),{nu:26,nv:4,closed:true,mat:'gold',color:gold,weigh:()=>[['calf_'+k,.6],['foot_'+k,.4]]})}
function pow4(x){return x*x*x*x}
// ---------- the door ----------
const C=v3(0,1.610,0),hW=one('head'),Z=new T.Matrix4().makeRotationX(PI/2),disk=(r0,r1,d,z,n=56)=>{const g=new T.CylinderGeometry(r0,r1,d,n);g.applyMatrix4(new T.Matrix4().makeRotationX(PI/2));return[g,new T.Matrix4().makeTranslation(C.x,C.y,z)]};
{const o=c=>({weigh:hW,color:c});
 put('steel',...disk(.128,.122,.200,-.010),o(steel),[1,0]);put('gold',...disk(.136,.144,.040,.092),o(gold),[1,0]);put('gold',new T.TorusGeometry(.131,.0115,12,64),new T.Matrix4().makeTranslation(0,C.y,.114),o(pale),[1,0]);
 put('steel',...disk(.118,.118,.020,.112),o([54,56,70]),[2,0]);put('gold',new T.TorusGeometry(.098,.0035,8,64),new T.Matrix4().makeTranslation(0,C.y,.124),o(gold),[1,0]);
 for(let i=0;i<12;i++){const a=i/12*2*PI+.26;put('gold',new T.CylinderGeometry(.0085,.0095,.012,6),aim(v3(sin(a)*.109,C.y+cos(a)*.109,.126),v3(0,0,1)),o(pale),[1,0])}
 for(let i=0;i<8;i++){const a=i/8*2*PI;put('steel',new T.CylinderGeometry(.013,.013,.036,12),aim(v3(sin(a)*.146,C.y+cos(a)*.146,.040),v3(sin(a),cos(a),0)),o(steel),[1,0])}
 // Eyes: two slots with the light left on inside.
 for(const s of [1,-1]){put('light',new T.BoxGeometry(.050,.0165,.010),new T.Matrix4().makeRotationZ(-s*.16).setPosition(.044*s,C.y+.038,.1265),o([255,200,90]),[1,0]);
  put('gold',new T.BoxGeometry(.062,.0095,.022),new T.Matrix4().makeRotationZ(-s*.16).setPosition(.045*s,C.y+.0535,.124),o(gold),[1,0]);put('gold',new T.BoxGeometry(.058,.0055,.016),new T.Matrix4().makeRotationZ(-s*.16).setPosition(.044*s,C.y+.0255,.124),o(gold),[1,0])}
 // The wheel.
 const w=v3(0,C.y-.034,.150);put('gold',new T.TorusGeometry(.040,.0060,10,44),new T.Matrix4().setPosition(w),o(pale),[1,0]);put('gold',new T.CylinderGeometry(.014,.018,.044,20),aim(v3(0,w.y,.140),v3(0,0,1)),o(gold),[1,0]);put('steel',new T.SphereGeometry(.0115,14,10),new T.Matrix4().makeTranslation(0,w.y,.163),o(steel),[1,0]);
 for(let i=0;i<5;i++){const a=i/5*2*PI,e=v3(sin(a)*.056,w.y+cos(a)*.056,.150);tube('gold',[v3(0,w.y,.150),e.clone().lerp(w,.4),e],.0044,{sides:8,rect:[1,0,0,0],weigh:hW,color:()=>gold});put('gold',new T.SphereGeometry(.0078,12,8),new T.Matrix4().setPosition(e),o(pale),[1,0])}
 // Hinges at one side.
 for(const y of [.050,-.050]){put('steel',new T.CylinderGeometry(.013,.013,.046,14),new T.Matrix4().makeTranslation(-.150,C.y+y,.070),o(steel),[1,0]);put('gold',new T.BoxGeometry(.040,.026,.014),new T.Matrix4().makeTranslation(-.134,C.y+y,.074),o(gold),[1,0])}
 put('steel',...disk(.092,.110,.030,-.120),o(steel),[1,0]);put('steel',new T.CylinderGeometry(.060,.066,.080,24),new T.Matrix4().makeTranslation(0,1.472,-.008),{weigh:()=>[['neck_01',.5],['head',.5]],color:ink},[1,0]);
 // Top hat, tipped a little.
 const H=new T.Matrix4().makeRotationZ(-.13).premultiply(new T.Matrix4().makeRotationX(-.05)).setPosition(.012,C.y+.124,-.006),lathe=(r)=>new T.LatheGeometry(r.map(([x,y])=>new T.Vector2(x,y)),56);
 put('suit',lathe([[0,-.004],[.120,-.004],[.166,.002],[.176,.010],[.170,.013],[.118,.008],[.100,.012],[.098,.060],[.104,.120],[.108,.142],[.104,.147],[0,.147]]),H,o([34,31,42]),[0,0]);
 put('satin',lathe([[.1005,.010],[.1035,.012],[.1035,.044],[.1005,.046]]),H,o(gold),[1,.5]);put('gold',new T.CylinderGeometry(.021,.021,.007,28),H.clone().multiply(new T.Matrix4().makeRotationX(PI/2).setPosition(.050,.030,.092)),o(pale),[1,0])}
// ---------- watch chain and the big key ----------
{const pts=[];for(let i=0;i<=16;i++){const t=i/16,p=ring(1.055-.060*sin(t*PI),mix(-.18,-.95,t),.026);pts.push(p)}for(let i=0;i<pts.length;i++){const m=new T.Matrix4().makeRotationY(i%2?PI/2:0).setPosition(pts[i]);put('gold',new T.TorusGeometry(.0068,.0022,6,12),m,{weigh:one('spine_01'),color:pale},[1,0])}
 const k=ring(.905,1.15,.050),g=()=>[['pelvis',.8],['thigh_l',.2]],R=new T.Matrix4().makeRotationY(1.15).setPosition(k),o={weigh:g,color:gold},m=(x,y,z=0)=>R.clone().multiply(new T.Matrix4().makeTranslation(x,y,z));
 put('gold',new T.TorusGeometry(.030,.0070,10,28),m(0,.030),o,[1,0]);put('gold',new T.CylinderGeometry(.0065,.0065,.130,12),m(0,-.062),o,[1,0]);for(const [y,w] of [[-.120,.036],[-.098,.026]])put('gold',new T.BoxGeometry(w,.012,.009),m(w/2,y),o,[1,0]);put('gold',new T.TorusGeometry(.014,.003,8,18),m(0,.066),{weigh:g,color:pale},[1,0])}
return done()}
