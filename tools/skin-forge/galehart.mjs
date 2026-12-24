// Galehart, an original Nova outfit: a knight with a storm shut inside the armor.
// Every plate carries two numbers per point in its UV: metres to the plate's rim
// (for the copper edge) and how cracked it is there (for the lightning).
import * as T from "/vendor/three/three.module.min.js";
import {prepareSkin} from "/stride/outfits.mjs?v=82";
import {broaden} from "/stride/blackout.mjs";
import * as K from "./kit.mjs";
const {V,sin,cos,abs,min,max,PI,sqrt,hypot,exp,pow,clamp,mix,smooth,curve,noise,fbm,material,sheet,tube,solid,net,mats,names}=K;
const v3=(x,y,z)=>new V(x,y,z),bell=x=>exp(-x*x);
const steel=[78,82,96],dark=[40,42,54],cloud=[150,154,172],suit=[24,26,34];
export async function forge(loader){
for(const k in mats)delete mats[k];names.length=0;
const tpl=new T.Group();tpl.add(prepareSkin((await loader.loadAsync('/stride/ramirez.glb')).scene,'ramirez'));tpl.updateMatrixWorld(true);
const J=broaden(tpl.getObjectByProperty('isSkinnedMesh',true).skeleton.bones),at=n=>J.get(n).getWorldPosition(new V);
material('suit',{rough:.8});material('plate',{rough:.38,metal:.7,data:true});material('helm',{rough:.32,metal:.75,data:true});material('cape',{rough:.9,two:true,data:true});
const one=n=>()=>[[n,1]];
const cap=(p,a,b,ra,rb)=>{const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,t=clamp(((p.x-a.x)*bx+(p.y-a.y)*by+(p.z-a.z)*bz)/(bx*bx+by*by+bz*bz));return hypot(p.x-a.x-bx*t,p.y-a.y-by*t,p.z-a.z-bz*t)-mix(ra,rb,t)};
const sm=(a,b,k)=>{const h=max(0,k-abs(a-b))/k;return min(a,b)-h*h*k*.25};
// A plate with thickness. f(u,v) is its outer face; closed ones wrap in u.
function plate(f,{nu=24,nv=12,closed=false,th=.007,mat='plate',color=steel,weigh,crack=()=>0,core,rim=true}){let flip=false;
  const W=nu+1,H=nv+1,P=[],q=new V,a=new V,b=new V;
  for(let j=0;j<H;j++)for(let i=0;i<W;i++)P.push(f(i/nu,j/nv).clone());
  const N=P.map((p,k)=>{const i=k%W,j=k/W|0,l=closed?(i===0?nu-1:i-1):max(0,i-1),r=closed?(i===nu?1:i+1):min(nu,i+1),d=max(0,j-1),u=min(nv,j+1);
    a.subVectors(P[j*W+r],P[j*W+l]);b.subVectors(P[u*W+i],P[d*W+i]);let n=new V().crossVectors(a,b);
    if(n.lengthSq()<1e-14){const jj=j<nv/2?j+1:j-1;a.subVectors(P[jj*W+r],P[jj*W+l]);n.crossVectors(a,b)}
    return n.normalize()});
  // Face away from the body: from the middle of its own row, or from `core`.
  let facing=0;P.forEach((p,k)=>{const j=k/W|0;if(core)q.copy(core(p));else if(closed){q.set(0,0,0);for(let i=0;i<nu;i++)q.add(P[j*W+i]);q.divideScalar(nu)}else q.set(0,p.y,-.01);facing+=a.subVectors(p,q).dot(N[k])});
  if(facing<0){flip=true;for(const n of N)n.negate()}
  // Metres from each point to the nearest open border.
  const D=P.map((p,k)=>{const i=k%W,j=k/W|0;let d=1;const run=(ks)=>{let s=0;for(let z=1;z<ks.length;z++)s+=P[ks[z]].distanceTo(P[ks[z-1]]);return s};
    const col=Array.from({length:H},(_,z)=>z*W+i),row=Array.from({length:W},(_,z)=>j*W+z);
    if(rim===true||rim==='bottom'||rim==='low')d=min(d,run(col.slice(0,j+1)));if(rim===true||rim==='top')d=min(d,run(col.slice(j)));
    if(!closed)d=min(d,run(row.slice(0,i+1)),run(row.slice(i)));return d});
  const pos=[],nor=[],uv=[],ix=[];
  const add=(p,n,d,c)=>{pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);uv.push(d,c);return pos.length/3-1};
  const C=P.map((p,k)=>crack(p,(k%W)/nu,(k/W|0)/nv));
  const quad=(A,B,CC,DD,o)=>o?ix.push(A,CC,B,B,CC,DD):ix.push(A,B,CC,B,DD,CC);
  const outer=P.map((p,k)=>add(p,N[k],D[k],C[k])),inner=P.map((p,k)=>add(q.copy(p).addScaledVector(N[k],-th),N[k].clone().negate(),.02,0));
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const o=j*W+i;quad(outer[o],outer[o+1],outer[o+W],outer[o+W+1],flip);quad(inner[o],inner[o+1],inner[o+W],inner[o+W+1],!flip)}
  const edge=(ks)=>{for(let z=1;z<ks.length;z++){const A=ks[z-1],B=ks[z],m=new V().subVectors(P[B],P[A]),n=new V().crossVectors(m,N[A]).normalize();
    // Point the rim away from the plate's middle.
    const mid=P[(H>>1)*W+(W>>1)];if(!closed&&q.subVectors(P[A],mid).dot(n)<0)n.negate();if(closed&&(ks[0]===0?-1:1)*q.subVectors(P[(H-1)*W],P[0]).dot(n)<0)n.negate();
    const i=[add(P[A],n,0,0),add(P[B],n,0,0),add(q.copy(P[A]).addScaledVector(N[A],-th),n,0,0),add(q.copy(P[B]).addScaledVector(N[B],-th),n,0,0)];
    const g=new V().crossVectors(m,N[A].clone().negate());g.dot(n)>0?ix.push(i[0],i[1],i[2],i[1],i[3],i[2]):ix.push(i[0],i[2],i[1],i[1],i[2],i[3])}};
  const seq=n=>Array.from({length:n},(_,i)=>i);
  edge(seq(W));edge(seq(W).map(i=>nv*W+i));if(!closed){edge(seq(H).map(j=>j*W));edge(seq(H).map(j=>j*W+nu))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);
  solid(mat,g,new T.Matrix4(),{weigh,color});
}
// ---------- shared joint weights ----------
const seg=[['pelvis','pelvis','spine_01',.10],['spine_01','spine_01','spine_02',.10],['spine_02','spine_02','spine_03',.10],['spine_03','spine_03','spine_04',.10],['spine_04','spine_04','spine_05',.10],['spine_05','spine_05','neck_01',.10],['neck_01','neck_01','head',.04]];
for(const k of ['l','r'])seg.push(['clavicle_'+k,'clavicle_'+k,'upperarm_'+k,.04],['upperarm_'+k,'upperarm_'+k,'lowerarm_'+k,.05],['lowerarm_'+k,'lowerarm_'+k,'hand_'+k,.04],['thigh_'+k,'thigh_'+k,'calf_'+k,.08],['calf_'+k,'calf_'+k,'foot_'+k,.05],['foot_'+k,'foot_'+k,'ball_'+k,.04]);
const S=seg.filter(q=>J.get(q[1])&&J.get(q[2])).map(([n,a,b,r])=>[n,at(a),at(b),r]);
const bodyW=p=>{const w=S.filter(([n])=>!(p.x>.03&&n.endsWith('_r'))&&!(p.x<-.03&&n.endsWith('_l'))).map(([n,a,b,r])=>[n,cap(p,a,b,r,r)]),lo=min(...w.map(q=>q[1]));return w.map(([n,d])=>[n,exp(-(d-lo)/.016)])};
// ---------- torso shape ----------
const cw=curve([.88,.135],[.95,.142],[1.02,.130],[1.08,.132],[1.18,.156],[1.28,.173],[1.34,.166],[1.40,.124],[1.44,.090],[1.48,.072]);
const cd=curve([.88,.105],[.95,.108],[1.02,.100],[1.08,.103],[1.18,.122],[1.28,.136],[1.34,.127],[1.40,.102],[1.44,.082],[1.48,.070]);
const cz=curve([.88,-.004],[1.1,-.008],[1.3,-.020],[1.48,-.016]);
const ring=(y,a,o=0,keel=0)=>{const x=sin(a),z=cos(a),n=2.5,k=pow(pow(abs(x),n)+pow(abs(z),n),-1/n),X=(cw(y)+o)*x*k;return v3(X,y,cz(y)+(cd(y)+o)*z*k+(z>0?keel*bell(X/.045):0))};
// ---------- undersuit ----------
{const L=['l','r'].map(k=>({T:at('thigh_'+k).lerp(at('calf_'+k),.22),S:at('upperarm_'+k),E:at('lowerarm_'+k),W:at('hand_'+k),H:at('thigh_'+k),N:at('calf_'+k),F:at('foot_'+k)})),neck=at('neck_01'),head=at('head');
 const sdf=p=>{const y=clamp(p.y,.88,1.46),w=cw(y)-.016,d=cd(y)-.016,k=hypot(p.x/w,(p.z-cz(y))/d);let r=(k-1)*min(w,d);r=max(r,p.y-1.46,.87-p.y);
  r=sm(r,cap(p,neck,head,.056,.052),.03);for(const q of L){r=sm(r,cap(p,q.S,q.E,.060,.047),.035);r=sm(r,cap(p,q.E,q.W,.047,.033),.02);r=sm(r,cap(p,q.T,q.N,.078,.058),.04);r=sm(r,cap(p,q.N,q.F,.058,.030),.02)}return r};
 net('suit',new T.Box3(v3(-.60,.05,-.19),v3(.60,1.56,.17)),.0145,sdf,{weigh:bodyW,color:()=>suit});}
// ---------- chest ----------
const bolt=[[-.13,1.40],[-.05,1.335],[-.075,1.29],[.02,1.235],[-.005,1.185],[.085,1.11],[.06,1.05]];
const toBolt=(x,y)=>{let d=1;for(let i=1;i<bolt.length;i++){const [ax,ay]=bolt[i-1],[bx,by]=bolt[i],t=clamp(((x-ax)*(bx-ax)+(y-ay)*(by-ay))/((bx-ax)**2+(by-ay)**2));d=min(d,hypot(x-ax-(bx-ax)*t,y-ay-(by-ay)*t))}return d};
const wrap=a=>abs(((a+PI)%(2*PI)+2*PI)%(2*PI)-PI);
plate((u,v)=>{const a=u*2*PI+PI,t=wrap(a),lo=1.075-.045*bell(t/.5)-.02*bell((t-PI)/.6),hi=1.425-.165*bell((t-PI/2)/.40);return ring(mix(lo,hi,v),a,.006,.020)},
 {nu:72,nv:22,closed:true,th:.008,color:p=>p.z>.04?steel:dark,weigh:p=>{const y=p.y,w=['spine_02','spine_03','spine_04','spine_05'].map((n,i)=>[n,bell((y-1.08-.085*i)/.07)]);return y>1.34?[['spine_05',1]]:w},crack:p=>p.z>0?bell(toBolt(p.x,p.y)/.030):.25*smooth(.1,.5,noise(p.x*9,p.y*9,3))});
// Gorget.
plate((u,v)=>{const a=u*2*PI+PI,y=mix(1.398,1.512,v)-.016*cos(a)*v,r=mix(.116,.098,v)+.010*smooth(.75,1,v);return v3(sin(a)*r,y,-.016+cos(a)*r*.98)},{nu:40,nv:6,closed:true,color:dark,weigh:()=>[['spine_05',.75],['neck_01',.25]]});
// Belly lames, each tucked under the one above.
for(let i=0;i<3;i++)plate((u,v)=>{const a=u*2*PI+PI,y=.948+i*.040+v*.050-.010*bell(wrap(a)/.45);return ring(y,a,-.001+.0025*(2-i)-.006*v,.012)},{nu:56,nv:4,closed:true,th:.005,color:i%2?steel:dark,weigh:()=>i===0?[['pelvis',.7],['spine_01',.3]]:i===1?[['pelvis',.3],['spine_01',.7]]:[['spine_01',.55],['spine_02',.45]],rim:'low'});
// Belt with a diamond storm-glass buckle.
{const pts=[];for(let i=0;i<20;i++)pts.push(ring(.944,i/20*2*PI,.007));const bw=one('pelvis');tube('suit',pts,.013,{sides:8,closed:true,weigh:bw,color:()=>[74,44,30],flat:.7});
 const f=ring(.944,0,.020);plate((u,v)=>{const a=u*2*PI,r=v*.036;const k=1/(abs(cos(a))+abs(sin(a))*.78);return v3(f.x+cos(a)*r*k,f.y+sin(a)*r*k,f.z+.012*(1-v))},{nu:32,nv:5,closed:true,th:.006,color:cloud,weigh:bw,crack:(p,u,v)=>1.2*(1-v),rim:'top'})}
// Hip plates hang from the belt and swing with the thighs.
for(const s of [1,-1])for(const [c,wide,len] of [[.36,.33,.20],[1.05,.38,.175],[1.80,.38,.160],[2.60,.40,.170]]){const k=s>0?'l':'r';
 plate((u,v)=>{const x=(u-.5)*2,a=s*(c+wide*x*(1-.22*v*v)),y=.948-v*(len-.035*x*x*v)-.004,side=bell((c-1.4)/.75),o=.012+(.050+.055*side)*pow(v,.7)*(1-.18*v)+.006*(1-x*x);const p=ring(max(.90,y),a,o+.004*(c>1&&c<2));p.y=y;return p},
 {nu:14,nv:12,th:.006,color:c<1?steel:dark,weigh:(p)=>{const t=smooth(.93,.80,p.y)*(c<1?.62:.42);return [['pelvis',1-t],['thigh_'+k,t]]},crack:p=>.55*smooth(.05,.45,noise(p.x*11+s*4,p.y*11,p.z*11))*(c<1?1:.5),rim:true})}
// ---------- arms and legs ----------
// A tube plate along a bone. X points outward, Z forward.
const limb=(A,B,s)=>{const d=B.clone().sub(A),L=d.length();d.normalize();const Z=v3(0,0,1).addScaledVector(d,-d.z).normalize(),X=new V().crossVectors(d,Z).normalize();if(X.x*s<0)X.negate();return{L,at:(t,a,r,ridge=0)=>A.clone().addScaledVector(d,t*L).addScaledVector(X,sin(a)*r).addScaledVector(Z,cos(a)*r*(1+ridge*bell(wrap(a)/.35))),X,Z,d}};
for(const s of [1,-1]){const k=s>0?'l':'r',A=at('upperarm_'+k),E=at('lowerarm_'+k),W=at('hand_'+k),H=at('thigh_'+k),N=at('calf_'+k),F=at('foot_'+k),Bl=at('ball_'+k);
 const ua=limb(A,E,s),la=limb(E,W,s),th=limb(H,N,s),ca=limb(N,F,s),fl=s>0;
 const vein=(q,z)=>p=>q*smooth(-.30,.35,noise(p.x*13+z,p.y*10+z,p.z*13));
 // Upper arm, elbow cup, forearm with a flared cuff.
 plate((u,v)=>ua.at(mix(.40,.84,v),u*2*PI*s,mix(.064,.057,v)+.004*bell((v-.5)/.3)),{nu:26,nv:6,closed:true,color:dark,weigh:one('upperarm_'+k)});
 plate((u,v)=>{const a=u*2*PI,r=sin(v*1.35)*.056,h=cos(v*1.35)*.040;return E.clone().addScaledVector(la.Z,-(.022+h)).addScaledVector(ua.d,cos(a)*r*1.1).addScaledVector(la.X,sin(a)*r*s)},{nu:22,nv:7,closed:true,color:steel,weigh:()=>[['upperarm_'+k,.5],['lowerarm_'+k,.5]],rim:'top',core:()=>E});
 const fr=curve([0,.066],[.12,.058],[.35,.057],[.7,.047],[.88,.044],[1,.052]);
 plate((u,v)=>{const a=u*2*PI*s;return la.at(mix(.13+.10*bell(wrap(a)/.9),.97,v),a,fr(v),.10)},{nu:32,nv:14,closed:true,color:steel,weigh:p=>{const t=smooth(.80,1.0,p.clone().sub(E).dot(la.d)/la.L);return [['lowerarm_'+k,1-.35*t],['hand_'+k,.35*t]]},crack:vein(.8,s*7)});
 // Thigh guard leaves the inside open, so the legs can pass.
 plate((u,v)=>{const x=(u-.5)*2;return th.at(mix(.26+.05*x*x,.84,v),(.30+x*1.75)*s,mix(.103,.080,v),.05)},{nu:22,nv:12,color:steel,weigh:one('thigh_'+k),crack:vein(.8,s*3+5),core:p=>H.clone().addScaledVector(th.d,p.clone().sub(H).dot(th.d))});
 // Knee: a pointed cloud-break boss.
 plate((u,v)=>{const a=u*2*PI,q=v*1.4,r=sin(q)*.068*(1+.22*bell((wrap(a))/.3)),h=cos(q)*.036;return N.clone().addScaledVector(ca.Z,.048+h).add(v3(sin(a)*r*.92*s,cos(a)*r*1.12,0))},{nu:28,nv:8,closed:true,color:cloud,weigh:()=>[['thigh_'+k,.45],['calf_'+k,.55]],crack:(p,u,v)=>.9*(1-v),rim:'top',core:()=>N});
 const gr=curve([0,.077],[.13,.070],[.34,.073],[.68,.053],[.86,.047],[1,.060]);
 plate((u,v)=>{const a=u*2*PI*s;return ca.at(mix(.12+.05*(1-bell(wrap(a)/1)),.95,v),a,gr(v),.12)},{nu:34,nv:16,closed:true,color:steel,weigh:p=>{const t=smooth(.85,1,p.clone().sub(N).dot(ca.d)/ca.L);return [['calf_'+k,1-.4*t],['foot_'+k,.4*t]]},crack:vein(.72,s*11)});
 // Boot.
 {const heel=v3(F.x,.045,F.z-.030),toe=v3(Bl.x+.012*s,.034,Bl.z+.075),mid=v3(Bl.x,.044,Bl.z+.01),ank=v3(F.x,F.y+.02,F.z);
  const sdf=p=>{let d=sm(cap(p,heel,mid,.046,.046),cap(p,mid,toe,.045,.022),.02);d=sm(d,cap(p,ank,mid,.050,.036),.03);d=min(d,max(d-.007,p.y-.022));return max(d,.003-p.y)};
  const box=new T.Box3().setFromPoints([heel,toe,mid,ank]).expandByScalar(.065);box.min.y=-.012;
  net('plate',box,.0085,sdf,{uv:p=>[abs(p.y-.024)+.0005,.35*smooth(0,.4,noise(p.x*16,p.y*16,p.z*16))],color:p=>p.y<.022?[22,24,32]:dark,weigh:p=>{const t=smooth(Bl.z-.02,Bl.z+.03,p.z),q=smooth(.12,.17,p.y)*.5;return [['ball_'+k,t*(1-q)],['foot_'+k,(1-t)*(1-q)],['calf_'+k,q]]}})}
 // ---------- hands ----------
 const hb='hand_'+k,d1=la.d,across=at('index_01_'+k).sub(at('pinky_01_'+k)).normalize(),back=new V().crossVectors(across,d1).normalize().multiplyScalar(s);
 const fing=[['index',.0112],['middle',.0115],['ring',.0110],['pinky',.0098],['thumb',.0125]].map(([n,r])=>{const j=[1,2,3].map(i=>at(n+'_0'+i+'_'+k));return{n,r,j:[...j,j[2].clone().add(j[2].clone().sub(j[1]).normalize().multiplyScalar(.018))]}}),meta=['index','middle','ring','pinky'].map(n=>[at(n+'_metacarpal_'+k),at(n+'_01_'+k)]),w0=W.clone().addScaledVector(d1,-.03);
 const sdf=p=>{let d=cap(p,w0,W,.0265,.0275);for(const [a,b] of meta)d=sm(d,cap(p,a,b,.0165,.0145),.016);d=sm(d,cap(p,W,fing[4].j[1],.018,.0135),.016);for(const{r,j}of fing){let e=min(cap(p,j[0],j[1],r*1.1,r),cap(p,j[1],j[2],r*1.05,r*.95),cap(p,j[2],j[3],r*.97,r*.72));d=sm(d,e,.005)}return d};
 const fs=fing.flatMap(({n,j})=>[1,2,3].map(i=>[n+'_0'+i+'_'+k,j[i-1],j[i]]));
 net('suit',new T.Box3().setFromPoints([w0,W,...fing.flatMap(q=>q.j)]).expandByScalar(.034),.0062,sdf,{color:()=>[34,39,52],weigh:p=>{let h=cap(p,w0,W,.02,.02);for(const[a,b]of meta)h=min(h,cap(p,a,b,.01,.008));const w=[[hb,h],...fs.map(([n,a,b])=>[n,cap(p,a,b,.008,.008)])],lo=min(...w.map(q=>q[1]));return w.map(([n,d])=>[n,exp(-(d-lo)/.003)])}});
 {const c=W.clone().lerp(at('middle_01_'+k),.52);plate((u,v)=>{const x=(u-.5)*2,y=(v-.5)*2;return c.clone().addScaledVector(d1,y*.043).addScaledVector(across,x*.040*(1-.12*y)).addScaledVector(back,.030-.010*x*x-.005*y*y)},{nu:12,nv:8,th:.005,color:steel,weigh:one(hb),crack:()=>.5,core:()=>c})}
 // ---------- shoulders ----------
 const cw2=p=>{const t=smooth(-.03,.10,p.clone().sub(A).dot(ua.d));return [['clavicle_'+k,.62-.40*t],['spine_05',.10*(1-t)],['upperarm_'+k,.28+.50*t]]};
 if(s>0){ // the iron thundercloud
  const puffs=[[.000,.045,.000,.066],[.052,.034,.026,.052],[.050,.026,-.040,.050],[-.034,.052,.034,.046],[-.030,.050,-.040,.048],[.070,-.012,.000,.046],[.036,-.014,.056,.040],[.034,-.018,-.066,.040],[.012,.088,-.006,.040],[.086,.020,-.010,.034]].map(([x,y,z,r])=>[A.clone().add(v3(x,y,z)),r]);
  net('plate',new T.Box3().setFromPoints(puffs.map(q=>q[0])).expandByScalar(.075),.0085,p=>{let d=1;for(const[c,r]of puffs)d=sm(d,p.distanceTo(c)-r,.014);return max(d,.018-abs(p.distanceTo(A)-.0)+0.0)},{uv:(p,n)=>[1,.35+.75*smooth(.1,-.6,n.y)],color:(p,n)=>{const t=smooth(-.7,.8,n.y);return [mix(58,cloud[0]+26,t),mix(56,cloud[1]+24,t),mix(82,cloud[2]+22,t)]},weigh:cw2});
 }else for(let i=0;i<3;i++){const ax=v3(-.72,.69,0).normalize(),az=v3(0,0,1),ay=new V().crossVectors(az,ax).normalize();
  plate((u,v)=>{const a=u*2*PI,q=mix(i?.62+i*.26:0,.92+i*.27,v),r=.092+.006*i;return A.clone().addScaledVector(ax,cos(q)*r*.95+.004).addScaledVector(ay,sin(q)*cos(a)*r*1.02).addScaledVector(az,sin(q)*sin(a)*r*1.10).addScaledVector(ua.d,i*.016)},{nu:36,nv:i?4:9,closed:true,th:.006,color:i===1?dark:steel,weigh:cw2,crack:i?()=>.2:(p,u,v)=>.9*bell((v-.3)/.4),rim:'top'})}
}
// ---------- helm: a visor with a thunderhead boiling off the back ----------
{const hd=at('head'),hW=one('head'),hw=curve([1.448,.070],[1.49,.088],[1.55,.101],[1.61,.104],[1.66,.098],[1.70,.078],[1.722,.048],[1.732,.0]),hz=curve([1.448,.084],[1.49,.106],[1.55,.120],[1.61,.121],[1.66,.113],[1.70,.090],[1.722,.056],[1.732,.0]);
 plate((u,v)=>{const a=u*2*PI+PI,x=sin(a),z=cos(a),y=v<.8?mix(1.448,1.68,v/.8):mix(1.68,1.732,1-(1-(v-.8)/.2)**2),n=2.3,k=pow(pow(abs(x),n)+pow(abs(z),n),-1/n);
   let X=hw(y)*x*k,Z=hz(y)*z*k;if(z>0)Z+=.026*bell(X/.026)*smooth(1.448,1.52,y)*smooth(1.715,1.62,y);
   const chin=z>0?-.020*bell(X/.045)*smooth(1.52,1.455,y):.014*smooth(1.50,1.455,y);return v3(X+hd.x,y+chin,Z-.006)},
  {nu:72,nv:34,closed:true,th:.006,mat:'helm',color:steel,weigh:hW,crack:p=>.7*smooth(.02,-.06,p.z)*smooth(1.52,1.60,p.y),rim:'low'});
 // The brow guard, a copper-rimmed ridge that the cloud rises from.
 plate((u,v)=>{const x=(u-.5)*2,a=x*1.75,y=1.634+v*.034+.024*x*x-.012*bell(x/.16)*(1-v),n=2.3,q=abs(sin(a)),z=cos(a),k=pow(pow(q,n)+pow(abs(z),n),-1/n);return v3((hw(y)+.009)*sin(a)*k,y,(hz(y)+.009)*z*k+(z>0?.028*bell(x/.15):0)-.006)},{nu:44,nv:4,th:.007,mat:'helm',color:dark,weigh:hW});
 // Iron cloud: low and tight over the brow, tall and torn towards the back.
 const puffs=[[0,1.690,.052,.040],[.050,1.688,.030,.036],[-.052,1.690,.024,.038],[.024,1.724,.012,.044],[-.032,1.730,-.004,.046],[.074,1.690,-.024,.036],[-.074,1.694,-.030,.036],[.036,1.752,-.046,.047],[-.022,1.768,-.058,.050],[.062,1.716,-.076,.042],[-.066,1.728,-.082,.043],[.010,1.782,-.104,.046],[.040,1.744,-.122,.040],[-.040,1.760,-.134,.040],[.004,1.788,-.158,.034],[.022,1.756,-.176,.026],[-.018,1.782,-.196,.022],[0,1.690,-.100,.046],[-.004,1.800,-.216,.014]];
 net('helm',new T.Box3(v3(-.13,1.63,-.25),v3(.13,1.86,.11)),.0085,p=>{let d=1;for(const[x,y,z,r]of puffs)d=sm(d,hypot(p.x-x,p.y-y,p.z-z)-r,.013);return d},{uv:(p,n)=>[1,.30+.8*smooth(.25,-.7,n.y)],color:(p,n)=>{const t=smooth(-.7,.8,n.y);return [mix(58,cloud[0]+26,t),mix(56,cloud[1]+24,t),mix(82,cloud[2]+22,t)]},weigh:hW});}
// ---------- cape: torn rain cloth ----------
plate((u,v)=>{const x=(u-.5)*2,tear=.045*abs(noise(u*11,2.3))+.05*abs(noise(u*4.3,7.7)),len=.70-tear,y=1.405-v*len-.012*x*x,w=mix(.128,.225,smooth(0,.8,v)),fold=.013*sin(x*8.5+.6)*smooth(.08,.7,v)+.006*sin(x*17)*v;return v3(x*w,y,-.128-.052*smooth(0,.35,v)-.030*v+.032*x*x*(1-.4*v)+fold)},
 {nu:44,nv:30,th:.003,mat:'cape',color:p=>{const t=smooth(1.35,.72,p.y);return [mix(38,74,t),mix(26,46,t),mix(62,122,t)]},weigh:p=>{const y=p.y,g=smooth(1.02,.78,y)*.34,l=smooth(-.09,.09,p.x),sp=smooth(1.0,1.36,y);return [['spine_05',sp],['spine_02',(1-sp)*.45],['pelvis',(1-sp)*.55*(1-g)+(1-sp)*0],['thigh_l',(1-sp)*g*l],['thigh_r',(1-sp)*g*(1-l)]]},crack:(p,u,v)=>smooth(.45,1,v)});
// Two copper clasps hold it.
for(const s of [1,-1])solid('suit',new T.SphereGeometry(.018,14,10),new T.Matrix4().makeTranslation(s*.105,1.408,-.092),{weigh:one('spine_05'),color:[176,98,52]});
const bytes=await K.glb({joints:names.slice()});return {bytes,count:Object.fromEntries(Object.values(mats).map(m=>[m.name,[m.pos.length/3,m.ix.length/3]]))}}
