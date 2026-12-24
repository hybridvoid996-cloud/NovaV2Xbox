// Kilnfist, an original Nova outfit: a walking kiln, basalt slabs around a body of melt.
import * as K from "./kit.mjs";import {start,v3,bell} from "./body.mjs";
const {V,sin,cos,abs,min,max,PI,hypot,mix,smooth,clamp,noise,sheet,tube,net}=K;
const rock=[74,66,66],ash=[112,102,98],dark=[42,37,40],brick=[158,78,52],iron=[34,34,38],glassy=[26,20,30];
export async function forge(loader){
const B=await start(loader,{melt:{rough:.75},rock:{rough:.88},brick:{rough:.9},iron:{rough:.42,metal:.8}}),{T,at,one,cap,sm,plate,bodyW,ring,sides,torso,suit,hand,put,aim,oval,wrap,done}=B;
suit({mat:'melt',color:()=>[60,20,12],uv:()=>[1,1],g:-.012,arm:[.056,.050,.040],leg:[.074,.058,.042],neck:.056});
let seed=11;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647};
// A slab: an oval cut by flat faces. X,Y,Z give its own directions.
function slab(c,r,weigh,{X=v3(1,0,0),Y=v3(0,1,0),Z=v3(0,0,1),faces=15,color=rock,cut=.80,step,clip,hole}={}){
 const N=[],spin=rnd()*6;for(let i=0;i<faces;i++){const y=1-2*(i+.5)/faces,a=i*2.39996+spin,q=Math.sqrt(1-y*y);N.push([v3(cos(a)*q+(rnd()-.5)*.45,y+(rnd()-.5)*.4,sin(a)*q+(rnd()-.5)*.45).normalize(),mix(cut,1,rnd())])}
 const m=min(...r),R=max(...r)*1.12,tone=.86+.28*rnd(),faceOf=p=>{const o=p.clone().sub(c),l=v3(o.dot(X)/r[0],o.dot(Y)/r[1],o.dot(Z)/r[2]);let a=-9,b=-9;for(const[n,d]of N){const e=l.dot(n)-d;if(e>a){b=a;a=e}else if(e>b)b=e}return[a,b]};
 net('rock',new T.Box3().setFromCenterAndSize(c,v3(R*2+.03,R*2+.03,R*2+.03)),step||max(.0100,m/5.4),p=>{const[a]=faceOf(p);let d=a*m+.004*noise(p.x*45,p.y*45,p.z*45);if(clip)d=max(d,clip-p.y);if(hole)d=max(d,hole(p));return d},
  {weigh,uv:p=>{const[a,b]=faceOf(p);return[(a-b)*m,smooth(.62,.98,hypot(p.x-c.x,p.y-c.y,p.z-c.z)/R)*0+.5]},color:(p,n)=>K.shade(K.blend(color,ash,smooth(.1,.9,n.y)*.55),tone)})}
const w=(...a)=>()=>a,front=p=>.066-hypot(p.x,p.y-1.235);
for(const q of sides){const {k,s,A,E,W,H,N,F,Bl,ua,la,th,ca}=q,x=(a,b,c)=>v3(a*s,b,c);
 // Trunk.
 slab(x(.092,1.315,.052),[.100,.095,.088],w(['spine_05',.8],['spine_04',.2]),{hole:front});slab(x(.098,1.165,.056),[.088,.075,.078],w(['spine_03',1]),{hole:front});
 slab(x(.098,1.325,-.105),[.115,.115,.080],w(['spine_05',1]));slab(x(.090,1.155,-.095),[.098,.080,.066],w(['spine_03',1]));
 slab(x(.145,1.075,-.012),[.056,.060,.080],w(['spine_02',1]));slab(x(.055,1.055,.076),[.060,.050,.048],w(['spine_02',1]),{color:dark});
 slab(x(.120,.955,.010),[.070,.062,.098],w(['pelvis',.75],['thigh_'+k,.25]));slab(x(.062,.965,-.090),[.074,.066,.052],w(['pelvis',1]));
 // Arms: small above the elbow, furnace doors below it.
 slab(A.clone().add(x(.030,.040,0)),[.122,.104,.122],w(['clavicle_'+k,.45],['upperarm_'+k,.55]),{faces:18});slab(A.clone().add(x(.010,.118,-.030)),[.066,.046,.070],w(['clavicle_'+k,.6],['upperarm_'+k,.4]),{color:dark});
 const on=(L,O,t,out,fwd)=>O.clone().addScaledVector(L.d,L.L*t).addScaledVector(L.X,out).addScaledVector(L.Z,fwd),ax=L=>({X:L.X,Y:L.d,Z:L.Z});
 slab(on(ua,A,.66,.010,0),[.080,.078,.084],w(['upperarm_'+k,1]),ax(ua));
 slab(on(la,E,.24,.012,-.004),[.080,.058,.082],w(['lowerarm_'+k,1]),ax(la));slab(on(la,E,.62,.012,.004),[.096,.062,.098],w(['lowerarm_'+k,1]),{...ax(la),faces:18});slab(on(la,E,.90,.006,0),[.080,.032,.084],w(['lowerarm_'+k,.7],['hand_'+k,.3]),{...ax(la),color:dark});
 slab(E.clone().addScaledVector(la.Z,-.052),[.046,.050,.040],w(['upperarm_'+k,.5],['lowerarm_'+k,.5]),{color:dark});
 const h=hand(q,{mat:'rock',color:()=>dark,uv:()=>[1,1],fat:1.42,step:.0088});slab(h.palm.clone().addScaledVector(h.back,.030),[.052,.054,.026],w([h.hb,1]),{X:h.across,Y:la.d,Z:h.back,step:.0085});
 slab(x(.050,1.440,-.020),[.052,.044,.062],w(['spine_05',.6],['neck_01',.4]),{color:dark});slab(x(.080,1.075,-.088),[.074,.052,.050],w(['spine_01',.5],['spine_02',.5]),{color:dark});
 // Legs.
 slab(on(th,H,.34,.018,.010),[.098,.112,.106],w(['thigh_'+k,1]),ax(th));slab(on(th,H,.73,.008,.004),[.088,.086,.096],w(['thigh_'+k,1]),{...ax(th),color:dark});
 slab(N.clone().add(x(.002,.0,.060)),[.056,.062,.044],w(['thigh_'+k,.45],['calf_'+k,.55]));
 slab(on(ca,N,.32,.008,-.004),[.086,.094,.094],w(['calf_'+k,1]),ax(ca));slab(on(ca,N,.71,.008,.002),[.096,.092,.102],w(['calf_'+k,1]),{...ax(ca),faces:18});
 slab(v3(F.x+.004*s,.058,F.z+.030),[.076,.062,.098],w(['foot_'+k,1]),{clip:.004,faces:18});for(const o of [-.036,0,.036])slab(v3(Bl.x+o,.036,Bl.z+.055-abs(o)*.3),[.024,.034,.046],w(['ball_'+k,1]),{clip:.004,color:dark,step:.0088});
}
slab(v3(0,.945,.082),[.066,.060,.040],w(['pelvis',1]));slab(v3(0,1.415,-.105),[.090,.054,.060],w(['spine_05',1]),{color:dark});slab(v3(0,1.250,-.150),[.050,.120,.036],w(['spine_04',1]),{color:dark});
// ---------- the kiln in the chest ----------
{const c=v3(0,1.235,.112),g=()=>[['spine_04',.6],['spine_05',.4]];
 for(let i=0;i<12;i++){const a=i/12*2*PI,m=new T.Matrix4().makeRotationZ(-a).setPosition(c.x+sin(a)*.077,c.y+cos(a)*.077,c.z+.004*(i%2));put('brick',new T.BoxGeometry(.036,.031,.060),m,{weigh:g,color:K.shade(brick,.82+.32*rnd())},[1,0])}
 put('melt',new T.SphereGeometry(.064,24,12),new T.Matrix4().makeScale(1,1,.45).setPosition(c.x,c.y,c.z-.018),{weigh:g,color:[90,30,14]},[1,2]);
 for(const x of [-.034,0,.034])put('iron',new T.CylinderGeometry(.0062,.0062,2*Math.sqrt(.068**2-x*x),8),new T.Matrix4().makeTranslation(x,c.y,c.z+.030),{weigh:g,color:iron},[1,.5]);
 put('iron',new T.CylinderGeometry(.0055,.0055,.128,8),new T.Matrix4().makeRotationZ(PI/2).setPosition(0,c.y,c.z+.032),{weigh:g,color:iron},[1,.5]);}
// ---------- head ----------
{const hW=one('head'),g=w(['head',1]);net('melt',new T.Box3(v3(-.12,1.46,-.12),v3(.12,1.72,.12)),.0125,p=>oval(p,v3(0,1.590,.004),.078,.098,.084),{weigh:hW,uv:()=>[1,.6],color:()=>[90,28,14]});
 slab(v3(0,1.672,-.012),[.108,.062,.112],g,{faces:20});for(const s of [1,-1])slab(v3(.045*s,1.646,.088),[.062,.022,.044],g,{color:dark,X:v3(1,.30*s,0).normalize(),Y:v3(-.30*s,1,0).normalize(),step:.0085});slab(v3(0,1.512,.036),[.096,.042,.088],g,{faces:18});
 for(const s of [1,-1]){slab(v3(.086*s,1.590,-.010),[.034,.066,.074],g);slab(v3(.056*s,1.566,.078),[.034,.020,.030],g,{step:.006});
  put('melt',new T.SphereGeometry(.0165,16,10),new T.Matrix4().makeRotationZ(s*.32).multiply(new T.Matrix4().makeScale(1.45,.70,.6)).setPosition(.042*s,1.613,.092),{weigh:hW,color:[255,220,140]},[1,3]);
  slab(v3(.036*s,1.556,.104),[.009,.018,.009],g,{color:ash,step:.0045,faces:9});}
 slab(v3(0,1.588,.094),[.016,.026,.018],g,{step:.006});slab(v3(0,1.585,-.092),[.082,.078,.034],g,{color:dark});
 // Obsidian shards for a crown.
 for(const [x,y,z,h,tx,tz] of [[0,1.735,.020,.075,0,.10],[.050,1.722,.004,.060,.35,.02],[-.052,1.722,.000,.064,-.38,0],[.028,1.735,-.050,.082,.2,-.35],[-.030,1.733,-.056,.070,-.22,-.42],[.078,1.695,-.040,.046,.7,-.2],[-.080,1.695,-.040,.048,-.7,-.2]]){const m=aim(v3(x,y+h*.45,z),v3(tx,1,tz));put('iron',new T.ConeGeometry(.021,h*1.5,5,1).toNonIndexed(),m,{weigh:hW,color:glassy},[1,1])}}
// ---------- chimney ----------
{const g=()=>[['spine_05',.85],['clavicle_r',.15]],c=[-.095,-.145];
 plate((u,v)=>{const a=u*2*PI,r=mix(.062,.046,v)+(v>.84?.010:0);return v3(c[0]+sin(a)*r,mix(1.370,1.640,v),c[1]+cos(a)*r)},{nu:28,nv:16,closed:true,th:.014,mat:'brick',color:brick,weigh:g});
 put('melt',new T.CircleGeometry(.036,20),new T.Matrix4().makeRotationX(-PI/2).setPosition(c[0],1.612,c[1]),{weigh:g,color:[90,30,14]},[1,2]);
 for(const y of [1.440,1.545])put('iron',new T.TorusGeometry(mix(.062,.046,(y-1.37)/.27)+.002,.005,8,28),new T.Matrix4().makeRotationX(PI/2).setPosition(c[0],y,c[1]),{weigh:g,color:iron},[1,.5]);}
return done()}
