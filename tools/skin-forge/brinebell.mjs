// Brinebell, an original Nova outfit: an old diving suit, worn by the jellyfish that found it.
import * as K from "./kit.mjs";import {start,v3,bell} from "./body.mjs";
const {sin,cos,abs,min,max,PI,hypot,mix,smooth,clamp,noise,sheet,tube,net}=K;
const canvas=[66,88,118],worn=[40,54,80],brass=[196,140,66],verd=[74,150,132],lead=[70,76,84],pink=[238,96,108],teal=[20,70,84];
export async function forge(loader){
const B=await start(loader,{suit:{rough:.86},brass:{rough:.34,metal:.85},coral:{rough:.62},jelly:{rough:.25},glass:{rough:.05},rubber:{rough:.55}}),{T,at,one,cap,sm,plate,bodyW,ring,sides,torso,seam,hand,boot,put,aim,oval,wrap,suit,done}=B;
// Baggy canvas, bunched at the elbows, knees and waist.
const nk=at('neck_01'),hd=at('head'),bunch=(p,A,L)=>.0055*sin(p.clone().sub(A).dot(L.d)*150)*bell(p.clone().sub(A).dot(L.d)/.07);
net('suit',new T.Box3(v3(-.62,.05,-.24),v3(.62,1.50,.22)),.0125,p=>{let r=torso(p,y=>.016+.008*bell((y-1.05)/.06)*sin(y*170),.87,1.44);for(const q of sides){r=sm(r,cap(p,q.A,q.E,.080,.068)-bunch(p,q.E,q.ua),.04);r=sm(r,cap(p,q.E,q.W.clone().lerp(q.E,.12),.068,.054)-bunch(p,q.E,q.la),.02);r=sm(r,cap(p,q.T,q.N,.098,.080)-bunch(p,q.N,q.th),.04);r=sm(r,cap(p,q.N,q.F.clone().lerp(q.N,.1),.080,.066)-bunch(p,q.N,q.ca),.02)}return r},
 {weigh:bodyW,uv:p=>[1,seam(p)],color:p=>{const t=smooth(-.1,.5,noise(p.x*7,p.y*7,p.z*7));return K.blend(canvas,worn,t)}});
const cw5=()=>[['spine_05',1]],green=(p,n)=>K.blend(brass,verd,clamp(.15+.9*smooth(-.1,.45,noise(p.x*13+3,p.y*13,p.z*13))*(1.1-n.y*.5)));
// Breastplate the helmet screws on to.
plate((u,v)=>{const a=u*2*PI+PI,q=v*PI/2,w=mix(.225,.128,sin(q)**1.6),d=mix(.176,.126,sin(q)**1.6);return v3(sin(a)*w,mix(1.318,1.462,v)-.045*bell(wrap(a)/.7)*(1-v)-.03*bell((wrap(a)-PI)/.7)*(1-v),-.014+cos(a)*d)},{nu:60,nv:14,closed:true,th:.010,mat:'brass',color:p=>green(p,v3(0,.5,0)),weigh:cw5});
for(let i=0;i<12;i++){const a=(i+.5)/12*2*PI;put('brass',new T.CylinderGeometry(.011,.012,.014,6),aim(v3(sin(a)*.182,1.398-.012*bell(wrap(a)/.6),-.014+cos(a)*.150),v3(sin(a)*.6,.9,cos(a)*.6)),{weigh:cw5,color:brass})}
// ---------- helmet ----------
const C=v3(0,1.618,.004),R=.168,O=.114,hW=one('head'),zf=Math.sqrt(R*R-O*O);
net('brass',new T.Box3().setFromCenterAndSize(C,v3(.38,.38,.38)),.0076,p=>{const l=p.distanceTo(C),x=p.x-C.x,y=p.y-C.y,z=p.z-C.z;let d=max(l-R,R-.016-l);d=max(d,z>0?O-hypot(x,y):-1);return d},
 {weigh:hW,uv:p=>[1,p.distanceTo(C)<R-.008?1:0],color:(p,n)=>p.distanceTo(C)<R-.008?teal:green(p,n)});
const ringed=(c,dir,r,t,col=brass)=>{const m=new T.Matrix4().compose(c,new T.Quaternion().setFromUnitVectors(v3(0,0,1),dir),v3(1,1,1));put('brass',new T.TorusGeometry(r,t,12,44),m,{weigh:hW,color:col});for(let i=0;i<8;i++){const a=i/8*2*PI+.2,q=v3(cos(a)*r,sin(a)*r,t*.8).applyMatrix4(m);put('brass',new T.SphereGeometry(t*.46,8,6),new T.Matrix4().setPosition(q),{weigh:hW,color:K.shade(brass,1.12)})}return m};
ringed(v3(0,C.y,C.z+zf),v3(0,0,1),O,.0155);
for(const s of [1,-1]){const m=ringed(v3(s*R*.97,C.y+.01,C.z-.01),v3(s,0,0),.046,.010);put('brass',new T.CircleGeometry(.044,24),m,{weigh:hW,color:teal},[1,1])}
put('brass',new T.CylinderGeometry(.122,.138,.045,40,1,false),new T.Matrix4().makeTranslation(0,1.470,-.004),{weigh:()=>[['spine_05',.35],['neck_01',.3],['head',.35]],color:K.shade(brass,.8)});
put('brass',new T.CylinderGeometry(.026,.034,.040,14),new T.Matrix4().makeTranslation(-.035,C.y+R+.008,-.03),{weigh:hW,color:brass});put('brass',new T.TorusGeometry(.030,.006,8,20),new T.Matrix4().makeRotationX(PI/2).setPosition(-.035,C.y+R+.030,-.03),{weigh:hW,color:brass});
const th=Math.asin(O/R);sheet('glass',{nu:40,nv:10,closed:true,rect:[0,0,1,1],weigh:hW,color:()=>[190,240,245],f:(u,v)=>{const a=u*2*PI,q=(1-v)*th;return v3(C.x+cos(a)*sin(q)*(R+.002),C.y+sin(a)*sin(q)*(R+.002),C.z+cos(q)*(R+.012*cos(q)))}});
// The jellyfish at the wheel.
{const J=v3(0,C.y+.012,C.z+.030),br=K.curve([0,.001],[.12,.034],[.4,.066],[.72,.080],[.9,.080],[1,.068]),by=K.curve([0,.072],[.12,.068],[.4,.046],[.72,.010],[.9,-.012],[1,-.018]);
 sheet('jelly',{nu:40,nv:16,closed:true,flip:true,rect:[0,0,1,1],weigh:hW,color:()=>[120,236,226],f:(u,v)=>{const a=u*2*PI,r=br(v)*(1+.05*v*v*cos(a*8));return v3(J.x+sin(a)*r,J.y+by(v),J.z+cos(a)*r*.92)}});
 for(let i=0;i<9;i++){const a=i/9*2*PI+.3,r=i%2?.052:.034,x=J.x+sin(a)*r,z=J.z+cos(a)*r*.9;tube('jelly',[0,1,2,3,4].map(j=>v3(x*(1-.05*j)+.007*sin(j*1.9+i),J.y-.010-j*(i%2?.019:.023),z*(1-.04*j)+.006*cos(j*1.7+i))),v=>.0062*(1-.7*v),{sides:6,rect:[0,0,1,1],weigh:hW,color:()=>i%2?[255,150,190]:[150,240,236]})}
 for(const s of [1,-1]){put('rubber',new T.SphereGeometry(.0165,18,14),new T.Matrix4().makeScale(.9,1.2,.6).setPosition(J.x+s*.030,J.y+.008,J.z+.070),{weigh:hW,color:[8,14,26]});put('jelly',new T.SphereGeometry(.0050,8,6),new T.Matrix4().makeTranslation(J.x+s*.030+.005,J.y+.017,J.z+.0795),{weigh:hW,color:[255,255,255]},[.5,2])}}
// ---------- coral ----------
let seed=7;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
const grow=(root,dir,len,r,weigh,depth=4,col=pink)=>{const br=[];const go=(p,d,l,r,n)=>{const e=p.clone().addScaledVector(d,l);br.push([p,e,r,r*.78,(depth-n)/depth,(depth-n+1)/depth]);if(n<=1)return;const k=n===depth?3:2;for(let i=0;i<k;i++)go(e,d.clone().add(v3(rnd()-.5,rnd()*.7-.15,rnd()-.5).multiplyScalar(1.35)).normalize(),l*(.72+.2*rnd()),r*.76,n-1)};go(root,dir.normalize(),len,r,depth);
 const tip=p=>{let b=9,t=0;for(const[a,e,r0,r1,t0,t1]of br){const d=cap(p,a,e,r0,r1);if(d<b){b=d;const q=e.clone().sub(a);t=mix(t0,t1,clamp(p.clone().sub(a).dot(q)/q.lengthSq()))}}return t};
 net('coral',new T.Box3().setFromPoints(br.flatMap(b=>[b[0],b[1]])).expandByScalar(.022),.0058,p=>{let d=9;for(const b of br)d=d>.05?min(d,cap(p,b[0],b[1],b[2],b[3])):sm(d,cap(p,b[0],b[1],b[2],b[3]),.006);return d},{weigh,uv:p=>[1,tip(p)],color:p=>K.blend(K.shade(col,.72),[255,176,150],tip(p)**3*.7)})};
const L=sides[0],Q=sides[1],shW=q=>()=>[['clavicle_'+q.k,.5],['upperarm_'+q.k,.5]];
grow(L.A.clone().add(v3(.030,.060,.000)),v3(.45,1,.1),.062,.0215,shW(L),4);grow(L.A.clone().add(v3(.055,.045,-.045)),v3(.9,.7,-.4),.052,.0175,shW(L),4,[250,140,84]);
grow(v3(.075,C.y+.142,-.035),v3(.5,1,-.25),.048,.0175,hW,4);grow(v3(.115,C.y+.105,-.060),v3(1,.55,-.5),.042,.015,hW,3,[250,140,84]);
grow(Q.N.clone().add(v3(-.050,.045,.075)),v3(-.7,.5,.6),.034,.014,()=>[['thigh_r',.6],['calf_r',.4]],3,[176,110,220]);
// Barnacles.
for(const [x,y,z,r,n] of [[-.10,1.405,.105,.016,'spine_05'],[-.128,1.385,.090,.012,'spine_05'],[-.085,1.378,.128,.011,'spine_05'],[-.105,C.y+.10,.085,.014,'head'],[-.125,C.y+.078,.080,.010,'head'],[-.09,C.y+.125,.066,.009,'head']]){const o=n==='head'?C:v3(0,1.30,-.02),p=v3(x,y,z);put('coral',new T.CylinderGeometry(r*.45,r,r*1.1,8,1,true),aim(p,p.clone().sub(o)),{weigh:one(n),color:[226,216,198]},[1,0])}
// A starfish sits on the chest.
{const c=v3(.070,1.225,.137);net('coral',new T.Box3().setFromCenterAndSize(c,v3(.13,.13,.07)),.0055,p=>{const x=p.x-c.x,y=p.y-c.y,z=(p.z-c.z)+x*.35;let d=9;for(let i=0;i<5;i++){const a=i/5*2*PI+.3;d=sm(d,cap(v3(x,y,z),v3(0,0,0),v3(sin(a)*.044,cos(a)*.044,0),.016,.006),.010)}return d},{weigh:one('spine_03'),uv:()=>[1,.25],color:()=>[246,176,66]})}
// ---------- weights, tanks, hose ----------
{const pts=[];for(let i=0;i<22;i++)pts.push(ring(.945,i/22*2*PI,.020));tube('rubber',pts,.016,{sides:8,closed:true,weigh:one('pelvis'),color:()=>[58,38,28],flat:.6});for(let i=0;i<5;i++){const a=(i-2)*.50,p=ring(.945,a,.034);put('brass',new T.BoxGeometry(.050,.068,.026),new T.Matrix4().makeRotationY(a).setPosition(p),{weigh:one('pelvis'),color:lead})}}
for(const s of [1,-1]){net('brass',new T.Box3(v3(s*.062-.075,1.02,-.32),v3(s*.062+.075,1.42,-.13)),.0098,p=>cap(p,v3(s*.062,1.10,-.222),v3(s*.062,1.335,-.222),.056,.056),{weigh:()=>[['spine_05',.6],['spine_04',.4]],uv:()=>[1,0],color:green});
 for(const y of [1.14,1.29])put('rubber',new T.TorusGeometry(.0575,.0065,8,26),new T.Matrix4().makeRotationX(PI/2).setPosition(s*.062,y,-.222),{weigh:()=>[['spine_05',.6],['spine_04',.4]],color:[50,34,26]});}
tube('rubber',[[-.062,1.385,-.222],[-.080,1.450,-.250],[-.150,1.520,-.215],[-.195,1.585,-.120],[-.190,1.615,-.045],[-.172,1.625,-.020]].map(q=>v3(...q)),.0145,{sides:10,rect:[0,0,1,1],color:()=>[40,46,52],weigh:p=>{const t=smooth(1.42,1.58,p.y);return[['spine_05',1-t],['head',t]]}});
for(const q of sides){const {k,s,N,la,ca}=q;
 plate((u,v)=>la.at(mix(.80,.95,v),u*2*PI*s,.060+.004*sin(v*PI)),{nu:26,nv:5,closed:true,mat:'brass',color:p=>green(p,v3(0,0,0)),weigh:()=>[['lowerarm_'+k,.65],['hand_'+k,.35]]});
 plate((u,v)=>{const a=u*2*PI,w=v*1.35;return N.clone().add(v3(sin(a)*sin(w)*.072*s,cos(a)*sin(w)*.084+.012,.070+cos(w)*.044))},{nu:26,nv:7,closed:true,mat:'brass',color:p=>green(p,v3(0,0,0)),core:()=>N,rim:'top',weigh:()=>[['thigh_'+k,.6],['calf_'+k,.4]]});
 plate((u,v)=>ca.at(mix(.76,.94,v),u*2*PI*s,.074-.004*v),{nu:28,nv:5,closed:true,mat:'rubber',color:[58,38,28],weigh:()=>[['calf_'+k,.75],['foot_'+k,.25]]});
 boot(q,{mat:'brass',color:p=>p.y<.034?lead:p.z>q.Bl.z+.015?green(p,v3(0,.3,0)):[74,48,34],uv:()=>[1,0],fat:1.22,sole:.010,lift:.034});
 hand(q,{mat:'rubber',color:()=>[74,48,34],fat:1.12});}
return done()}
