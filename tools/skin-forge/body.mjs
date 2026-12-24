// The parts every Nova original shares: joints, weights, plates, suit, hands, boots.
import * as T from "/vendor/three/three.module.min.js";
import {prepareSkin} from "/stride/outfits.mjs?v=82";
import {broaden} from "/stride/blackout.mjs";
import * as K from "./kit.mjs";
const {V,sin,cos,abs,min,max,PI,sqrt,hypot,exp,pow,clamp,mix,smooth,curve,noise,material,sheet,tube,solid,net,mats,names}=K;
export const v3=(x,y,z)=>new V(x,y,z),bell=x=>exp(-x*x);
export async function start(loader,looks){
for(const k in mats)delete mats[k];names.length=0;
const tpl=new T.Group();tpl.add(prepareSkin((await loader.loadAsync('/stride/ramirez.glb')).scene,'ramirez'));tpl.updateMatrixWorld(true);
const J=broaden(tpl.getObjectByProperty('isSkinnedMesh',true).skeleton.bones),at=n=>J.get(n).getWorldPosition(new V);
for(const k in looks)material(k,{data:true,...looks[k]});
const wrap=a=>abs(((a+PI)%(2*PI)+2*PI)%(2*PI)-PI);
const one=n=>()=>[[n,1]];
const cap=(p,a,b,ra,rb)=>{const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,t=clamp(((p.x-a.x)*bx+(p.y-a.y)*by+(p.z-a.z)*bz)/(bx*bx+by*by+bz*bz));return hypot(p.x-a.x-bx*t,p.y-a.y-by*t,p.z-a.z-bz*t)-mix(ra,rb,t)};
const sm=(a,b,k)=>{const h=max(0,k-abs(a-b))/k;return min(a,b)-h*h*k*.25};
// A plate with thickness. f(u,v) is its outer face; closed ones wrap in u.
function plate(f,{nu=24,nv=12,closed=false,th=.007,mat='plate',color=[120,120,130],weigh,crack=()=>0,core,rim=true}){let flip=false;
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

const limb=(A,B,s)=>{const d=B.clone().sub(A),L=d.length();d.normalize();const Z=v3(0,0,1).addScaledVector(d,-d.z).normalize(),X=new V().crossVectors(d,Z).normalize();if(X.x*s<0)X.negate();return{L,at:(t,a,r,ridge=0)=>A.clone().addScaledVector(d,t*L).addScaledVector(X,sin(a)*r).addScaledVector(Z,cos(a)*r*(1+ridge*bell(wrap(a)/.35))),X,Z,d}};
const side=k=>{const s=k==='l'?1:-1,A=at('upperarm_'+k),E=at('lowerarm_'+k),W=at('hand_'+k),H=at('thigh_'+k),N=at('calf_'+k),F=at('foot_'+k),Bl=at('ball_'+k);return{k,s,A,E,W,H,N,F,Bl,T:H.clone().lerp(N,.22),ua:limb(A,E,s),la:limb(E,W,s),th:limb(H,N,s),ca:limb(N,F,s)}};
const sides=['l','r'].map(side);
// Distance to the trunk, g metres outside the usual shape.
const torso=(p,g=0,y0=.87,y1=1.46)=>{const y=clamp(p.y,.88,1.46),q=typeof g==='function'?g(y):g,w=cw(y)+q,d=cd(y)+q,k=hypot(p.x/w,(p.z-cz(y))/d);return max((k-1)*min(w,d),p.y-y1,y0-p.y)};
// Metres round the limb from its outer seam, for stripes.
const seam=p=>{let best=.06,near=9;for(const q of sides){if(p.x*q.s<-.02)continue;for(const [L,A] of [[q.ua,q.A],[q.la,q.E],[q.th,q.H],[q.ca,q.N]]){const r=p.clone().sub(A),t=r.dot(L.d);if(t<-.03||t>L.L+.03)continue;const x=r.dot(L.X),z=r.dot(L.Z),d=hypot(x,z);if(d<near){near=d;best=x>0?min(.06,abs(z)):.06;seam.x=x;seam.z=z}}}return near<.13?best:.06};
function suit({mat='suit',color,uv=()=>[1,0],g=-.016,arm=[.060,.047,.033],leg=[.078,.058,.030],step=.0145,neck=.054}){
 const nk=at('neck_01'),hd=at('head');
 net(mat,new T.Box3(v3(-.62,.03,-.24),v3(.62,1.56,.22)),step,p=>{let r=torso(p,g);r=sm(r,cap(p,nk,hd,neck,neck),.03);for(const q of sides){r=sm(r,cap(p,q.A,q.E,arm[0],arm[1]),.035);r=sm(r,cap(p,q.E,q.W,arm[1],arm[2]),.02);r=sm(r,cap(p,q.T,q.N,leg[0],leg[1]),.04);r=sm(r,cap(p,q.N,q.F,leg[1],leg[2]),.02)}return r},{uv,weigh:bodyW,color})}
function hand(q,{mat='suit',color,uv=()=>[1,0],fat=1,step=.0062}){const {k,s,W}=q,hb='hand_'+k,d1=q.la.d,across=at('index_01_'+k).sub(at('pinky_01_'+k)).normalize(),back=new V().crossVectors(across,d1).normalize().multiplyScalar(s);
 const fing=[['index',.0112],['middle',.0115],['ring',.0110],['pinky',.0098],['thumb',.0125]].map(([n,r])=>{r*=fat;const j=[1,2,3].map(i=>at(n+'_0'+i+'_'+k));return{n,r,j:[...j,j[2].clone().add(j[2].clone().sub(j[1]).normalize().multiplyScalar(.018))]}}),meta=['index','middle','ring','pinky'].map(n=>[at(n+'_metacarpal_'+k),at(n+'_01_'+k)]),w0=W.clone().addScaledVector(d1,-.03);
 const sdf=p=>{let d=cap(p,w0,W,.0265*fat,.0275*fat);for(const [a,b] of meta)d=sm(d,cap(p,a,b,.0165*fat,.0145*fat),.016);d=sm(d,cap(p,W,fing[4].j[1],.018*fat,.0135*fat),.016);for(const{r,j}of fing)d=sm(d,min(cap(p,j[0],j[1],r*1.1,r),cap(p,j[1],j[2],r*1.05,r*.95),cap(p,j[2],j[3],r*.97,r*.72)),.005);return d};
 const fs=fing.flatMap(({n,j})=>[1,2,3].map(i=>[n+'_0'+i+'_'+k,j[i-1],j[i]]));
 net(mat,new T.Box3().setFromPoints([w0,W,...fing.flatMap(q=>q.j)]).expandByScalar(.034*fat),step,sdf,{uv,color,weigh:p=>{let h=cap(p,w0,W,.02,.02);for(const[a,b]of meta)h=min(h,cap(p,a,b,.01,.008));const w=[[hb,h],...fs.map(([n,a,b])=>[n,cap(p,a,b,.008,.008)])],lo=min(...w.map(q=>q[1]));return w.map(([n,d])=>[n,exp(-(d-lo)/.003)])}});
 return {hb,back,across,palm:W.clone().lerp(at('middle_01_'+k),.52)}}
function boot(q,{mat='shell',color,uv=p=>[abs(p.y-.024)+.0005,0],fat=1,step=.0085,sole=.007,lift=.022}){const {k,s,F,Bl}=q,f=fat,heel=v3(F.x,.045*f,F.z-.030),toe=v3(Bl.x+.012*s,.034*f,Bl.z+.075),mid=v3(Bl.x,.044*f,Bl.z+.01),ank=v3(F.x,F.y+.02,F.z);
 const box=new T.Box3().setFromPoints([heel,toe,mid,ank]).expandByScalar(.068*f);box.min.y=-.012;
 net(mat,box,step,p=>{let d=sm(cap(p,heel,mid,.046*f,.046*f),cap(p,mid,toe,.045*f,.022*f),.02);d=sm(d,cap(p,ank,mid,.050*f,.036*f),.03);d=min(d,max(d-sole,p.y-lift));return max(d,.003-p.y)},{uv,color,weigh:p=>{const t=smooth(Bl.z-.02,Bl.z+.03,p.z),c=smooth(.12,.17,p.y)*.5;return [['ball_'+k,t*(1-c)],['foot_'+k,(1-t)*(1-c)],['calf_'+k,c]]}})}
// A three.js shape with one value for all of its points.
const put=(mat,geo,m,o,uv=[1,0])=>{const n=geo.attributes.position.count,a=new Float32Array(n*2);for(let i=0;i<n;i++){a[i*2]=uv[0];a[i*2+1]=uv[1]}geo.setAttribute('uv',new T.BufferAttribute(a,2));solid(mat,geo,m,o)};
// Y of the shape points along dir.
const aim=(p,dir,sx=1,sy=1,sz=1)=>new T.Matrix4().compose(p,new T.Quaternion().setFromUnitVectors(v3(0,1,0),dir.clone().normalize()),v3(sx,sy,sz));
const oval=(p,c,rx,ry,rz)=>{const x=p.x-c.x,y=p.y-c.y,z=p.z-c.z,a=hypot(x/rx,y/ry,z/rz),b=hypot(x/rx/rx,y/ry/ry,z/rz/rz);return b?a*(a-1)/b:-min(rx,ry,rz)};
const hang=(q,p,c)=>{const t=smooth(.93,.76,p.y)*(c<1?.62:.42);return [['pelvis',1-t],['thigh_'+q,t]]};
const done=async()=>{const bytes=await K.glb({joints:names.slice()});return{bytes,count:Object.fromEntries(Object.values(mats).map(m=>[m.name,[m.pos.length/3,m.ix.length/3]]))}};
return {T,at,one,cap,sm,plate,bodyW,ring,cw,cd,cz,limb,sides,torso,seam,suit,hand,boot,put,aim,oval,hang,wrap,done}}
