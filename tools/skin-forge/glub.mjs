// Glub, an original Nova outfit: a friendly blob of jelly who never forgets a life vest.
import * as K from "./kit.mjs";import {start,v3,bell} from "./body.mjs";
const {sin,cos,abs,min,max,PI,hypot,mix,smooth,clamp,noise,sheet,tube,net}=K;
const jelly=[60,214,196],deep=[24,120,190],orange=[255,112,36],strap=[34,36,52],lemon=[255,214,64],short=[52,54,120],white=[240,244,250],rubber=[46,48,66];
export async function forge(loader){
const B=await start(loader,{jelly:{rough:.10},vest:{rough:.5},cloth:{rough:.85},rubber:{rough:.5},eye:{rough:.06},glass:{rough:.04},gold:{rough:.3,metal:.8}}),{T,at,one,cap,sm,plate,bodyW,ring,sides,torso,suit,hand,boot,put,aim,oval,wrap,done}=B;
const tint=p=>K.blend(jelly,deep,smooth(1.35,.25,p.y)*.85);
// Smooth round body with no seams at all.
const nk=at('neck_01');
net('jelly',new T.Box3(v3(-.62,.04,-.24),v3(.62,1.52,.22)),.0125,p=>{let d=torso(p,-.004,.87,1.46);d=sm(d,cap(p,nk,v3(0,1.56,0),.078,.092),.05);for(const q of sides){d=sm(d,cap(p,q.A,q.E,.064,.054),.05);d=sm(d,cap(p,q.E,q.W,.054,.040),.03);d=sm(d,cap(p,q.T,q.N,.088,.068),.05);d=sm(d,cap(p,q.N,q.F,.068,.052),.03)}return d},{weigh:bodyW,uv:()=>[1,0],color:tint});
// ---------- head: one tall wobbling drop ----------
const C=v3(0,1.620,.002),hW=p=>{const t=smooth(1.47,1.56,p.y);return[['neck_01',1-t],['head',t]]};
net('jelly',new T.Box3(v3(-.20,1.44,-.19),v3(.20,1.93,.20)),.0076,p=>{let d=oval(p,C,.142,.150,.136);d=sm(d,cap(p,v3(0,1.70,-.01),v3(.012,1.805,-.030),.075,.030),.06);d=sm(d,cap(p,v3(.012,1.805,-.030),v3(.050,1.850,-.050),.026,.017),.02);
 // Drips along the jaw.
 for(const [a,l,r] of [[-1.9,.050,.020],[-1.1,.030,.017],[1.25,.060,.021],[2.2,.036,.018],[3.1,.055,.020]]){const x=sin(a)*.112,z=cos(a)*.106;d=sm(d,cap(p,v3(x,1.55,z),v3(x*1.02,1.515-l,z*1.02),r*1.2,r*.8),.024)}return d},{weigh:p=>[['head',1]],uv:()=>[1,1],color:p=>K.blend(jelly,[150,255,214],smooth(1.62,1.86,p.y)*.7)});
const face=(x,y)=>{const k=Math.sqrt(max(.02,1-(x/.142)**2-((y-C.y)/.150)**2));return v3(x,y,C.z+.136*k)};
for(const s of [1,-1]){const p=face(.052*s,1.640);put('eye',new T.SphereGeometry(.036,28,20),aim(p.clone().add(v3(0,0,-.012)),v3(.18*s,1,0).normalize(),.86,1.12,.62),{weigh:one('head'),color:white},[0,s]);
 put('jelly',new T.SphereGeometry(.018,14,10),new T.Matrix4().makeScale(1.3,.7,.5).setPosition(face(.092*s,1.588)),{weigh:one('head'),color:[255,130,170]},[1,3])}
{const pts=[];for(let i=0;i<=10;i++){const x=(i/10-.5)*.084,p=face(x,1.578+.40*x*x*10*.55);p.z+=.002;pts.push(p)}tube('eye',pts,v=>.0052*(.45+.55*sin(v*PI)),{sides:8,rect:[8,8,0,0],weigh:one('head'),color:()=>[16,42,70]});
 net('eye',new T.Box3().setFromCenterAndSize(face(0,1.568),v3(.08,.06,.05)),.0045,p=>{const c=face(0,1.578);return max(oval(p,v3(0,1.577,c.z-.004),.030,.024,.012),p.y-1.579)},{weigh:one('head'),uv:()=>[8,8],color:p=>p.y<1.562?[255,120,140]:[20,40,66]})}
// Swim goggles pushed up on the forehead.
{const g=one('head');for(const s of [1,-1]){const c=v3(.050*s,1.724,.100),n=v3(.32*s,.50,1);put('rubber',new T.TorusGeometry(.036,.0095,10,28),new T.Matrix4().compose(c,new T.Quaternion().setFromUnitVectors(v3(0,0,1),n.clone().normalize()),v3(1.12,.9,1)),{weigh:g,color:orange});put('glass',new T.SphereGeometry(.036,22,8,0,2*PI,0,.9),aim(c.clone().addScaledVector(n.clone().normalize(),-.018),n,1.12,1,.9),{weigh:g,color:[60,30,90]})}
 tube('rubber',[v3(-.014,1.732,.114),v3(0,1.735,.117),v3(.014,1.732,.114)],.007,{sides:8,weigh:g,color:()=>orange});
 for(const y of [0])tube('rubber',Array.from({length:15},(_,i)=>{const a=.62+i/14*(2*PI-1.24),yy=1.722-.030*smooth(.6,3.1,a>PI?2*PI-a:a),k=Math.sqrt(max(.05,1-((yy-C.y)/.150)**2));return v3(sin(a)*.146*k*1.03,yy,C.z+cos(a)*.140*k*1.03)}),.0085,{sides:8,weigh:g,color:()=>strap,flat:1.6})}
// ---------- life vest ----------
net('vest',new T.Box3(v3(-.29,.98,-.27),v3(.29,1.50,.26)),.0092,p=>{const o=max(torso(p,.050-.010*smooth(1.30,1.44,p.y),1.010,1.440),-torso(p,.004,.8,1.6)),gap=p.z>0?.010-abs(p.x):-1,row=.0105-abs(((p.y-1.010)/.142)%1-.0)*.142;let d=max(o,gap);for(const q of sides)d=max(d,.092-cap(p,q.A.clone().add(v3(-.012*q.s,0,0)),q.E,0,0));d=max(d,.092-hypot(p.x,(p.z-.012)*.95)-max(0,1.415-p.y)*3);return d-.004},{weigh:bodyW,uv:p=>[1,p.y],color:p=>p.y>1.335?lemon:orange});
for(const y of [1.095,1.235]){const g=()=>[[y<1.15?'spine_02':'spine_04',1]];tube('rubber',Array.from({length:34},(_,i)=>ring(y,i/34*2*PI,.058)),.012,{sides:8,closed:true,flat:.32,up:1,weigh:g,color:()=>strap});put('rubber',new T.BoxGeometry(.070,.042,.020),new T.Matrix4().setPosition(ring(y,0,.064)),{weigh:g,color:[24,24,34]});put('gold',new T.BoxGeometry(.026,.022,.008),new T.Matrix4().setPosition(ring(y,0,.077)),{weigh:g,color:lemon})}
{const c=ring(1.325,-.62,.052),g=one('spine_05');tube('rubber',[ring(1.41,-.50,.040),ring(1.36,-.58,.058),c],.0035,{sides:6,weigh:g,color:()=>strap});put('gold',new T.CylinderGeometry(.013,.013,.040,14),new T.Matrix4().makeRotationZ(PI/2).setPosition(c),{weigh:g,color:lemon});put('gold',new T.CylinderGeometry(.018,.018,.020,16),new T.Matrix4().makeRotationX(PI/2).setPosition(c.x-.014,c.y-.010,c.z),{weigh:g,color:lemon})}
// ---------- board shorts ----------
net('cloth',new T.Box3(v3(-.32,.50,-.24),v3(.32,1.03,.22)),.0110,p=>{let d=torso(p,.012,.86,1.005);for(const q of sides){const e=q.T.clone().lerp(q.N,.80);d=sm(d,max(cap(p,q.T,e.clone().addScaledVector(q.th.d,.08),.108,.118)-.004*sin(p.y*70)*bell((p.y-.75)/.14),p.clone().sub(e).dot(q.th.d)),.03)}return d},{weigh:bodyW,uv:p=>[1,B.seam(p)],color:()=>short});
tube('cloth',[ring(.985,-.12,.016),v3(-.030,.950,.128),v3(-.036,.905,.128)],.0045,{sides:6,weigh:one('pelvis'),color:()=>white});tube('cloth',[ring(.985,.12,.016),v3(.028,.955,.128),v3(.040,.920,.128)],.0045,{sides:6,weigh:one('pelvis'),color:()=>white});
// ---------- hands, arm bands, rubber boots ----------
for(const q of sides){hand(q,{mat:'jelly',color:tint,uv:()=>[1,0],fat:1.22});
 net('vest',new T.Box3().setFromCenterAndSize(q.A.clone().lerp(q.E,.60),v3(.27,.27,.27)),.0085,p=>{const r=p.clone().sub(q.A.clone().lerp(q.E,.60)),t=r.dot(q.ua.d),h=r.addScaledVector(q.ua.d,-t).length();return hypot(max(abs(t)-.030,0),h-.072)-.021},{weigh:one('upperarm_'+q.k),uv:()=>[1,1.2],color:()=>lemon});
 plate((u,v)=>q.ca.at(mix(.50,.96,v),u*2*PI*q.s,mix(.078,.068,v)+(v<.12?.006:0)),{nu:30,nv:12,closed:true,th:.010,mat:'rubber',color:p=>orange,weigh:p=>{const t=smooth(.78,1,p.clone().sub(q.N).dot(q.ca.d)/q.ca.L);return[['calf_'+q.k,1-.4*t],['foot_'+q.k,.4*t]]}});
 boot(q,{mat:'rubber',color:p=>p.y<.032?rubber:orange,uv:()=>[1,0],fat:1.30,sole:.011,lift:.032})}
return done()}
