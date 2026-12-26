// Rascoon, an original Nova outfit: a raccoon who works nights and leaves with the silver.
import * as K from "./kit.mjs";import {start,v3,bell} from "./body.mjs";
const {sin,cos,abs,min,max,PI,hypot,mix,smooth,clamp,noise,sheet,tube,net}=K;
const grey=[134,132,142],pale=[232,228,222],mask=[34,30,38],wool=[24,24,30],vest=[206,54,44],pants=[62,66,58],leather=[92,58,36],brass=[226,170,62],pad=[44,40,48];
export async function forge(loader){
const B=await start(loader,{fur:{rough:.9},knit:{rough:.92},vest:{rough:.55},suit:{rough:.86},eye:{rough:.08},leather:{rough:.55},gold:{rough:.3,metal:.85}}),{T,at,one,cap,sm,plate,bodyW,ring,sides,torso,suit,hand,boot,put,aim,oval,wrap,done}=B;
const bunch=(p,A,L)=>.005*sin(p.clone().sub(A).dot(L.d)*150)*bell(p.clone().sub(A).dot(L.d)/.07);
// Baggy trousers.
net('suit',new T.Box3(v3(-.32,.08,-.24),v3(.32,1.04,.22)),.0125,p=>{let d=torso(p,.006,.87,1.02);for(const q of sides){d=sm(d,cap(p,q.T,q.N,.098,.082)-bunch(p,q.N,q.th),.04);d=sm(d,cap(p,q.N,q.F.clone().lerp(q.N,.16),.082,.062)-bunch(p,q.N,q.ca),.02)}return d},{weigh:bodyW,uv:p=>[1,B.seam(p)],color:()=>pants});
// Burglar jumper. The second number runs round the body and down each sleeve.
const along=p=>{for(const q of sides){const r=p.clone().sub(q.A);if(p.x*q.s>.155){const e=p.clone().sub(q.E).dot(q.la.d);return 1.345-(e>0?q.ua.L+e:max(0,r.dot(q.ua.d)))}}return p.y};
net('knit',new T.Box3(v3(-.62,.93,-.24),v3(.62,1.50,.22)),.0105,p=>{let d=torso(p,.010,.975,1.45);for(const q of sides){d=sm(d,cap(p,q.A,q.E,.074,.064)-bunch(p,q.E,q.ua),.04);d=sm(d,cap(p,q.E,q.E.clone().lerp(q.W,.9),.064,.050)-bunch(p,q.E,q.la),.02)}return d},{weigh:bodyW,uv:p=>[1,along(p)],color:()=>[236,232,224]});
plate((u,v)=>{const a=u*2*PI+PI,r=mix(.100,.092,v);return v3(sin(a)*r,mix(1.405,1.478,v),-.014+cos(a)*r)},{nu:40,nv:6,closed:true,th:.014,mat:'knit',color:wool,weigh:()=>[['spine_05',.6],['neck_01',.4]]});
// Puffer vest, open at the front.
net('vest',new T.Box3(v3(-.27,.98,-.25),v3(.27,1.48,.22)),.0088,p=>{const puff=.012*Math.sqrt(abs(sin((p.y-1.0)*PI/.072))),o=max(torso(p,.028+puff,1.012,1.435),-torso(p,.010,.8,1.6)),front=p.z>0?.030+.060*smooth(1.28,1.42,p.y)-abs(p.x):-1;let d=max(o,front);for(const q of sides)d=max(d,.088-cap(p,q.A.clone().add(v3(-.02*q.s,0,0)),q.E,0,0));return d},{weigh:bodyW,uv:p=>[1,p.y],color:()=>vest});
// ---------- belt, pouches, lockpicks ----------
{const pts=[];for(let i=0;i<26;i++)pts.push(ring(.965,i/26*2*PI,.018));tube('leather',pts,.016,{sides:8,closed:true,weigh:one('pelvis'),color:()=>leather,flat:.5});
 put('gold',new T.BoxGeometry(.062,.046,.014),new T.Matrix4().setPosition(ring(.965,0,.028)),{weigh:one('pelvis'),color:brass});
 for(const [a,w] of [[-.95,.070],[1.0,.078],[1.75,.066]]){const p=ring(.945,a,.040);const m=new T.Matrix4().makeRotationY(a).setPosition(p);net('leather',new T.Box3().setFromCenterAndSize(p,v3(.15,.15,.15)),.0082,q=>{const l=q.clone().applyMatrix4(m.clone().invert());const x=max(abs(l.x)-w/2+.014,0),y=max(abs(l.y)-.034,0),z=max(abs(l.z)-.012,0);return hypot(x,y,z)-.014},{weigh:one('pelvis'),uv:()=>[1,0],color:()=>leather});put('gold',new T.SphereGeometry(.0075,10,8),m.clone().multiply(new T.Matrix4().makeTranslation(0,-.004,.030)),{weigh:one('pelvis'),color:brass})}}
{const c=ring(.900,.42,.040),g=one('pelvis');put('gold',new T.TorusGeometry(.034,.0035,8,30),new T.Matrix4().makeRotationY(.42).setPosition(c),{weigh:g,color:brass});for(let i=0;i<4;i++){const a=-.55+i*.36,x=sin(a)*.034,y=-cos(a)*.034;put('gold',new T.CylinderGeometry(.0038,.0038,.052,6),new T.Matrix4().makeRotationZ(a*.5).setPosition(c.x+x,c.y+y-.026,c.z+.004*i),{weigh:g,color:i%2?brass:[176,180,190]})}}
// ---------- tail ----------
{const P=[[0,.985,-.105],[.010,.930,-.190],[.030,.840,-.262],[.060,.735,-.300],[.085,.630,-.296],[.098,.545,-.262]].map(q=>v3(...q)),R=[.034,.050,.064,.071,.062,.026],len=[0];for(let i=1;i<P.length;i++)len.push(len[i-1]+P[i].distanceTo(P[i-1]));
 const near=p=>{let b=9,t=0;for(let i=1;i<P.length;i++){const d=cap(p,P[i-1],P[i],R[i-1],R[i]);if(d<b){b=d;const e=P[i].clone().sub(P[i-1]);t=mix(len[i-1],len[i],clamp(p.clone().sub(P[i-1]).dot(e)/e.lengthSq()))}}return[b,t/len.at(-1)]};
 net('fur',new T.Box3().setFromPoints(P).expandByScalar(.09),.0100,p=>{let d=9;for(let i=1;i<P.length;i++)d=sm(d,cap(p,P[i-1],P[i],R[i-1],R[i]),.03);return d-.005*noise(p.x*60,p.y*26,p.z*60)},{weigh:p=>[['pelvis',.86],['spine_01',.14]],uv:p=>[2,near(p)[1]],color:p=>{const t=near(p)[1]*5.4;return t>4.75||(t%1)>.5&&t>.4?mask:grey}})}
// ---------- head ----------
const C=v3(0,1.600,-.004),hW=one('head');
const muz=p=>cap(p,v3(0,1.560,.060),v3(0,1.550,.150),.056,.030);
const tone=p=>{const x=abs(p.x),y=p.y-C.y;if(p.z<-.02&&y<.06)return grey;
  // The mask: a dark band that slants down over the cheeks, pale brow above, pale muzzle below.
  const band=abs(y-.006+x*.42)-(.030+x*.10),front=smooth(-.01,.03,p.z);let c=grey;c=K.blend(c,pale,front*smooth(.012,.002,abs(y-.052+x*.30)-.012));c=K.blend(c,mask,front*smooth(.006,-.004,band)*smooth(.008,.018,x));
  const m=muz(p)-.004;c=K.blend(c,pale,smooth(.010,-.002,m));c=K.blend(c,mask,smooth(.0075,.0035,x)*smooth(1.565,1.58,p.y)*front);c=K.blend(c,pale,smooth(-.055,-.070,y)*front);return c};
net('fur',new T.Box3(v3(-.19,1.44,-.15),v3(.19,1.77,.20)),.0064,p=>{let d=oval(p,C,.112,.104,.108);for(const s of [1,-1]){d=sm(d,oval(p,v3(.092*s,1.560,.012),.050,.050,.052),.03);
  // Ears stand clear of the beanie.
  const e=v3(.092*s,1.695,-.012),l=p.clone().sub(e);const x=l.x*cos(.45*s)+l.y*sin(-.45*s),y=l.x*sin(.45*s)+l.y*cos(.45*s);let ear=(hypot(x/.040,y/.050,l.z/.018)-1)*.018;ear=max(ear,-(hypot(x/.026,(y+.004)/.034,(l.z-.016)/.014)-1)*.012);d=sm(d,ear,.012)}
  d=sm(d,muz(p),.022);d=sm(d,cap(p,v3(0,1.40,-.012),v3(0,1.52,-.006),.066,.070),.02);for(const s of [1,-1])d=max(d,.0245-p.distanceTo(v3(.043*s,1.612,.098)));return d-.0025*noise(p.x*70,p.y*42,p.z*70)},
 {weigh:p=>{const t=smooth(1.44,1.52,p.y);return[['neck_01',1-t],['head',t]]},uv:p=>[1,abs(p.x)>.066&&p.y>1.665&&p.z>-.012?1:0],color:p=>abs(p.x)>.072&&p.y>1.668&&p.z>-.010?[214,160,160]:tone(p)});
for(const s of [1,-1]){put('eye',new T.SphereGeometry(.0245,28,20),aim(v3(.043*s,1.611,.0905),v3(.20*s,.06,1)),{weigh:hW,color:[255,190,60]},[0,0]);
 // Heavy lids make him look like he has already done it.
 net('fur',new T.Box3().setFromCenterAndSize(v3(.043*s,1.616,.092),v3(.07,.06,.07)),.0045,p=>{const r=p.distanceTo(v3(.043*s,1.611,.0905));return max(r-.0275,.0245-r,1.619+(p.x*s-.043)*-.35-p.y)},{weigh:hW,uv:()=>[1,0],color:()=>[58,52,62]});
 for(let i=0;i<4;i++){const a=.5+i*.42;put('fur',new T.ConeGeometry(.014,.052,6),aim(v3(s*(.118+.012*sin(a)),1.578-i*.020,.022-i*.006),v3(s*sin(a)*1.1,-cos(a)*1.1+.25,-.15)),{weigh:hW,color:i%2?pale:grey},[1,0])}
 for(let i=0;i<3;i++)tube('eye',[v3(.026*s,1.552-.006*i,.150),v3(.075*s,1.556-.012*i,.150),v3(.118*s,1.560-.020*i,.128)],.0012,{sides:4,rect:[8,8,0,0],weigh:hW,color:()=>[240,240,240]})}
{const n=v3(0,1.564,.181);net('eye',new T.Box3().setFromCenterAndSize(n,v3(.06,.05,.05)),.0040,p=>oval(p,n,.0185,.0135,.0125),{weigh:hW,uv:()=>[8,8],color:()=>[18,14,18]});
 tube('eye',[v3(-.030,1.538,.150),v3(-.012,1.530,.166),v3(0,1.534,.171),v3(.014,1.529,.166),v3(.036,1.545,.145)],.0026,{sides:6,rect:[8,8,0,0],weigh:hW,color:()=>[30,20,24]});
 put('gold',new T.ConeGeometry(.0052,.016,4),new T.Matrix4().makeRotationZ(PI).setPosition(.022,1.527,.158),{weigh:hW,color:brass})}
// Beanie with a turned-up brim and a gold pin.
net('knit',new T.Box3(v3(-.15,1.60,-.16),v3(.15,1.80,.14)),.0072,p=>{const c=v3(0,1.640,-.018),o=oval(p,c,.111,.122,.114),brim=max(oval(p,c,.120,.130,.123),abs(p.y-1.675-.10*(p.z*-.5))-.021);let d=min(max(o,1.655-p.y),brim);for(const s of [1,-1])d=max(d,-(hypot((p.x-.094*s)/.036,(p.y-1.70)/.060,(p.z+.012)/.026)-1)*.02);return max(d,-oval(p,c,.100,.112,.103))},{weigh:hW,uv:p=>[2,Math.atan2(p.x,p.z+.018)],color:()=>wool});
put('gold',new T.CylinderGeometry(.015,.015,.005,24),aim(v3(.045,1.680,.093),v3(.38,.05,1)),{weigh:hW,color:brass});
// ---------- paws and boots ----------
for(const q of sides){hand(q,{mat:'fur',color:()=>mask,uv:()=>[1,0],fat:1.16});
 plate((u,v)=>q.la.at(mix(.86,.98,v),u*2*PI*q.s,.050),{nu:26,nv:5,closed:true,mat:'knit',color:wool,weigh:()=>[['lowerarm_'+q.k,.6],['hand_'+q.k,.4]]});
 plate((u,v)=>q.ca.at(mix(.66,.95,v),u*2*PI*q.s,.066+.004*sin(v*PI*3)),{nu:28,nv:9,closed:true,mat:'leather',color:leather,weigh:()=>[['calf_'+q.k,.7],['foot_'+q.k,.3]]});
 boot(q,{mat:'leather',color:p=>p.y<.030?pad:leather,uv:p=>[1,0],fat:1.22,sole:.011,lift:.030});
 plate((u,v)=>{const a=u*2*PI,w=v*1.3;return q.N.clone().add(v3(sin(a)*sin(w)*.062*q.s,cos(a)*sin(w)*.070+.008,.060+cos(w)*.036))},{nu:24,nv:7,closed:true,mat:'leather',color:pad,core:()=>q.N,rim:'top',weigh:()=>[['thigh_'+q.k,.55],['calf_'+q.k,.45]]})}
return done()}
