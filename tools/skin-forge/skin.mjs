import * as T from "/vendor/three/three.module.min.js";
import {GLTFLoader} from "/vendor/three/addons/loaders/GLTFLoader.js";
import {prepareSkin} from "/stride/outfits.mjs?v=82";
import {broaden,dress} from "/stride/blackout.mjs";
import * as K from "./kit.mjs";
const {V,sin,cos,abs,min,max,PI,sqrt,hypot,exp,pow,floor,sign,atan2,clamp,mix,smooth,curve,noise,fbm,hex,shade,blend,material,sheet,tube,solid,net,mats,names}=K;
export async function forge(loader){
for(const k in mats)delete mats[k];names.length=0;
const tpl=new T.Group();tpl.add(prepareSkin((await loader.loadAsync('/stride/ramirez.glb')).scene,'ramirez'));tpl.updateMatrixWorld(true);
const J=broaden(tpl.getObjectByProperty('isSkinnedMesh',true).skeleton.bones),at=n=>J.get(n).getWorldPosition(new V);
const bell=x=>exp(-x*x);const v3=(x,y,z)=>new V(x,y,z);
material('leather',{size:2048,rough:.37});material('cloth',{size:2048,rough:.86});material('shoe',{size:1024,rough:.55});material('skin',{size:1024,rough:.52,plain:false});
material('metal',{rough:.26,metal:.85});material('trim',{rough:.6});
const one=n=>()=>[[n,1]];
// ---------- leather ----------------------------------------------------------
const ink=hex(0x10141b);
const leather=(p,edge,wr=1)=>{ // edge: metres to the nearest seam
  const ao=.62+.38*smooth(0,.016,edge),g=fbm(p.x*900,p.y*900,p.z*900,2)*.00004,line=bell((edge-.0035)/.0011);
  const fold=fbm(p.x*26+9,p.y*13,p.z*26,3)*.0013*wr+abs(noise(p.x*60,p.y*9,p.z*60))*.0026*exp(-edge/.014)*wr;
  const stitch=line*(sin((p.x+p.z+p.y)*1500)>0?1:.3);
  return {c:shade(ink,ao*(1+.12*fbm(p.x*18,p.y*18,p.z*18,2))*(1+.35*stitch)),h:fold+g-.0012*bell((edge)/.0016)+.0003*stitch}};
const puff=t=>pow(max(0,1-pow(abs(2*t-1),2.6)),.6);
const band=(list,y)=>{for(let i=1;i<list.length;i++)if(y<=list[i]||i===list.length-1){const a=list[i-1],b=list[i],t=clamp((y-a)/(b-a));return {t,size:b-a,edge:min(y-a,b-y),i}}};
const F=[.930,.957,1.015,1.112,1.218,1.336,1.485],B=[.930,.957,1.058,1.205,1.357,1.485];
const hw=curve([.930,.158],[.957,.163],[1.0,.170],[1.2,.176],[1.3,.184],[1.35,.180],[1.385,.162],[1.415,.135],[1.44,.117],[1.485,.104]),
 hd=curve([.930,.122],[.957,.128],[1.02,.134],[1.2,.140],[1.31,.136],[1.36,.122],[1.41,.104],[1.45,.092],[1.485,.086]),
 cz=curve([.93,-.008],[1.2,-.014],[1.36,-.022],[1.485,-.018]),gapX=curve([.930,.027],[1.02,.036],[1.15,.052],[1.3,.074],[1.42,.094],[1.485,.104]);
const ring=(y,th,o=0)=>{const s=sin(th),c=cos(th),n=2.5,k=pow(pow(abs(s),n)+pow(abs(c),n),-1/n);return v3((hw(y)+o)*s*k,y,cz(y)+(hd(y)+o)*c*k)};
const gapT=(y,x=gapX(y))=>{let a=0,b=1.5;for(let i=0;i<22;i++){const m=(a+b)/2;ring(y,m).x<x?a=m:b=m}return a};
const gt=[];for(let i=0;i<=120;i++)gt.push(gapT(.93+i*.555/120));const gapA=y=>{const k=clamp((y-.93)/.555)*120,i=min(119,floor(k));return mix(gt[i],gt[i+1],k-i)};
const jy=v=>.930+v*.555;
const jacketInfo=(u,v)=>{const y=jy(v),g=gapA(y),th=g+u*(2*PI-2*g),side=1.68;const back=th>side&&th<2*PI-side;const b=band(back?B:F,y+(back?0:.012*sin((th<PI?th:2*PI-th)*1.1))),r=hw(y);const toSide=min(abs(th-side),abs(th-2*PI+side))*r,toEdge=min(th-g,2*PI-g-th)*r;return {y,th,b,toSide,toEdge,back}};
const jacket=(u,v)=>{const q=jacketInfo(u,v),amp=q.b.i===1?.006:q.b.i===(q.back?B:F).length-1?.013*(1-smooth(1.40,1.46,q.y)):.025;
  const round=smooth(0,.05,q.toEdge)**.6*(.25+.75*smooth(0,.035,q.toSide)**.6);
  const p=ring(q.y,q.th,amp*puff(q.b.t)*round+.0035*fbm(q.th*5,q.y*14,3,2)*round);
  // The front edges stand away from the chest.
  const lift=exp(-((q.toEdge/.03)**2));p.z+=.010*lift*smooth(.95,1.1,q.y);return p};
const spine=[['spine_01',1.0],['spine_02',1.08],['spine_03',1.16],['spine_04',1.24],['spine_05',1.33]];
const trunk=y=>{if(y<.97)return [['pelvis',1-smooth(.90,.99,y)*.5],['spine_01',smooth(.90,.99,y)*.5]];const w=spine.map(([n,c])=>[n,exp(-(((y-c)/.055)**2))]);if(y>1.33)return [['spine_05',1]];return w};
const torsoW=p=>{const s=p.x>0?'l':'r',x=abs(p.x),sh=smooth(.125,.215,x)*smooth(1.20,1.33,p.y),w=trunk(p.y),t=w.reduce((a,b)=>a+b[1],0);return [...w.map(([n,k])=>[n,k/t*(1-sh)]),['clavicle_'+s,sh*.62],['upperarm_'+s,sh*.38]]};
const jus=[];{for(let i=0;i<=92;i++){const t=i/92;jus.push(t<.08?t*.6:t>.92?1-(1-t)*.6:.048+(t-.08)/.84*.904)}}
const jvs=[];{const S=[...new Set([...F,...B])].sort((a,b)=>a-b);const all=new Set;for(let i=0;i<=52;i++)all.add(.93+i*.555/52);for(const s of S){all.add(s);all.add(s+.005);all.add(s-.005)}jvs.push(...[...all].filter(y=>y>=.93&&y<=1.485).sort((a,b)=>a-b).filter((y,i,a)=>!i||y-a[i-1]>.0022||i===a.length-1).map(y=>(y-.93)/.555));jvs[jvs.length-1]=1}
sheet('leather',{us:jus,vs:jvs,f:jacket,rect:[0,0,1,.5],weigh:torsoW,paint:(u,v,p)=>{const q=jacketInfo(u,v);return leather(p,min(q.b.edge,q.toSide+.0005,max(.0,q.toEdge-.004)))}});
// Lining folded in behind both front edges and the hem.
for(const s of [0,1])sheet('trim',{nu:2,nv:30,flip:s===1,weigh:torsoW,color:()=>[9,10,12],f:(u,v)=>{const p=jacket(s,v);p.x*=1+.0*u;p.z-=u*.035;p.x+=(s?1:-1)*-.012*u;return p}});
sheet('trim',{nu:40,nv:2,flip:true,weigh:torsoW,color:()=>[9,10,12],f:(u,v)=>{const p=jacket(u,0);p.x*=1-.2*v;p.z*=1-.2*v;p.y+=.018*v;return p}});
// Zips: tape with teeth on both edges, pull at the bottom.
for(const s of [0,1]){const pts=[];for(let i=0;i<=34;i++){const p=jacket(s,i/34);p.z+=.0035;p.x+=(s?1:-1)*.002;pts.push(p)}
  tube('trim',pts,.0052,{sides:5,weigh:torsoW,color:()=>[26,28,31]});
  const c=new T.CatmullRomCurve3(pts),n=128,m=new T.Matrix4,q=new T.Quaternion;for(let i=0;i<n;i++){const t=(i+.5)/n,p=c.getPointAt(t),d=c.getTangentAt(t);q.setFromUnitVectors(v3(0,1,0),d);p.z+=.0046;m.compose(p,q,v3(1,1,1));solid('metal',box(.0060,.0022,.0024),m,{weigh:torsoW,color:[205,210,212]})}
  const p=c.getPointAt(.012);p.z+=.008;solid('metal',box(.009,.026,.004),new T.Matrix4().makeTranslation(p.x,p.y-.01,p.z),{weigh:torsoW,color:[200,205,208]})}
function box(a,b,c){return new T.BoxGeometry(a,b,c)}
// Pocket zips.
for(const s of [1,-1]){const pts=[];for(let i=0;i<=8;i++){const y=1.035+i*.0165,p=ring(y,s*(.98-i*.012),.0235*(.7+.3*sin(i/8*PI)));pts.push(p)}tube('trim',pts,.0042,{sides:5,weigh:torsoW,color:()=>[7,8,10]});tube('metal',pts.map(p=>p.clone().add(v3(s*.0022,0,.0030))),.0011,{sides:4,weigh:torsoW,color:()=>[92,98,104]})}
// ---------- sleeves ----------
const sleeveSeams=[-.091,.112,.222,.322,.440,.505];
for(const s of [1,-1]){const side=s>0?'l':'r';const S=at('upperarm_'+side),E=at('lowerarm_'+side),W=at('hand_'+side);
  const d0=E.clone().sub(S).normalize(),d1=W.clone().sub(E).normalize(),L0=S.distanceTo(E),L1=E.distanceTo(W),L=L0+L1;
  const path=new T.CatmullRomCurve3([S.clone().addScaledVector(d0,-.12),S.clone().addScaledVector(d0,-.055),S,S.clone().addScaledVector(d0,L0*.6),E.clone().addScaledVector(d0,-.012).addScaledVector(d1,.0),W.clone().addScaledVector(d1,-L1*.5),W,W.clone().addScaledVector(d1,.05)],false,'centripetal');
  // Arc length from the shoulder.
  const N=240,pp=path.getPoints(N),len=[0];for(let i=1;i<=N;i++)len.push(len[i-1]+pp[i].distanceTo(pp[i-1]));let i0=0,bd=9;pp.forEach((p,i)=>{const d=p.distanceTo(S);if(d<bd){bd=d;i0=i}});const off=len[i0];
  const on=x=>{x+=off;let i=1;while(i<N&&len[i]<x)i++;const t=(x-len[i-1])/(len[i]-len[i-1]);return pp[i-1].clone().lerp(pp[i],clamp(t))};
  const a0=-.090,a1=.492,fwd=v3(0,0,1);
  const rad=curve([-.090,.006],[-.078,.034],[-.055,.056],[-.025,.072],[0,.078],[.06,.078],[.15,.071],[.25,.069],[.35,.067],[.40,.061],[.440,.046],[.468,.036],[.492,.034]);
  const info=(u,v)=>{const x=mix(a0,a1,v),b=band(sleeveSeams,x);return {x,b,line:min(abs(u-.5),1)*.5}};
  const f=(u,v)=>{const {x,b}=info(u,v),c=on(x),d=on(x+.004).sub(on(x-.004)).normalize(),X=new V().crossVectors(fwd,d).normalize(),Z=new V().crossVectors(d,X).normalize(),a=u*2*PI*s;
    const amp=x>.440?.003:.0135,r=rad(x)+amp*puff(b.t)-.002+.003*fbm(cos(a)*2+s*9,sin(a)*2,x*16,2);
    return c.addScaledVector(X,cos(a)*r*1.0).addScaledVector(Z,sin(a)*r*1.04)};
  const weigh=p=>{const x=p.clone().sub(S).dot(d0),y=p.clone().sub(E).dot(d1),el=smooth(-.045,.045,y+(x-L0)*.5),sh=1-smooth(-.06,.055,x),hd=smooth(L1-.035,L1+.02,y);return [['clavicle_'+side,sh*.55],['spine_05',sh*.15],['upperarm_'+side,(1-sh*.7)*(1-el)],['lowerarm_'+side,el*(1-hd*.6)],['hand_'+side,hd*.6*el]]};
  const vs=[];{const all=new Set;for(let i=0;i<=46;i++)all.add(a0+i*(a1-a0)/46);for(const q of sleeveSeams)for(const e of [-.005,0,.005])all.add(q+e);vs.push(...[...all].filter(x=>x>=a0&&x<=a1).sort((a,b)=>a-b).filter((y,i,a)=>!i||y-a[i-1]>.0022).map(x=>(x-a0)/(a1-a0)));vs[vs.length-1]=1}
  sheet('leather',{nu:36,vs,closed:true,flip:s<0,f,rect:[s>0?0:.5,.5,.5,.25],weigh,paint:(u,v,p)=>{const q=info(u,v);const r=rad(q.x),seam=min(abs(u-.75),abs(u-.25))*2*PI*r;return leather(p,min(q.b.edge,abs(seam-.004)+.0012,.06),1.1)}});
  // Cuff end.
  sheet('trim',{nu:20,nv:2,closed:true,flip:s<0,weigh,color:()=>[8,9,11],f:(u,v)=>f(u,1).lerp(on(a1-.02*v),v*.35)});
  // ---------- wrists and gloves ----------
  const X=d1,hb='hand_'+side,iM=at('index_01_'+side),pM=at('pinky_01_'+side),across=iM.clone().sub(pM).normalize(),palm=new V().crossVectors(across,d1).normalize().multiplyScalar(s); // towards the back of the hand
  const wristQ=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new V().crossVectors(X,palm).normalize(),X.clone(),new V().crossVectors(new V().crossVectors(X,palm).normalize(),X).normalize()));
  const put=(p,k=v3(1,1,1),q=wristQ)=>new T.Matrix4().compose(p,q,k),wr=one(hb);
  const out=new V(0,0,1).applyQuaternion(wristQ).dot(palm)>0?1:-1;
  if(s>0){for(let i=0;i<3;i++){const g=new T.TorusGeometry(.0335+.0006*i,.0034,7,34);g.rotateX(PI/2);const q=wristQ.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.10*(i-1),0,.12*(i-1))));solid('metal',g,put(W.clone().addScaledVector(d1,.000+i*.0095),v3(1.0,1,.92),q),{weigh:wr,color:(l)=>{const a=atan2(l.z,l.x);return sin(a*46)>0?[238,246,240]:[176,190,186]}})}}
  else{const c=W.clone().addScaledVector(d1,.012);const g=new T.CylinderGeometry(.0335,.0335,.019,40,1,true);solid('metal',g,put(c,v3(1.04,1,.94)),{weigh:wr,color:()=>[196,202,206]});
    for(let i=0;i<26;i++){const a=i/26*2*PI,q=wristQ.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,-a,0)));solid('metal',box(.0046,.0195,.0066),put(c.clone().add(v3(cos(a)*.0355,0,sin(a)*.0325).applyQuaternion(wristQ)),v3(1,1,1),q),{weigh:wr,color:i%2?[222,227,230]:[170,178,184]})}
    const face=c.clone().addScaledVector(v3(0,0,1).applyQuaternion(wristQ),out*.0365),fq=wristQ.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(out*PI/2,0,0)));
    solid('metal',new T.CylinderGeometry(.0165,.0185,.009,32),put(face,v3(1,1,1),fq),{weigh:wr,color:()=>[214,219,223]});
    solid('metal',new T.TorusGeometry(.0158,.0022,8,34).rotateX(PI/2),put(face.clone().addScaledVector(v3(0,1,0).applyQuaternion(fq),.0048),v3(1,1,1),fq),{weigh:wr,color:()=>[228,232,236]});
    solid('trim',new T.CylinderGeometry(.0142,.0142,.001,30),put(face.clone().addScaledVector(v3(0,1,0).applyQuaternion(fq),.0052),v3(1,1,1),fq),{weigh:wr,color:()=>[14,18,26]});
    for(const [a,l,w] of [[.5,.0105,.0011],[2.4,.0075,.0015]])solid('metal',box(w,.0006,l).translate(0,0,l/2),put(face.clone().addScaledVector(v3(0,1,0).applyQuaternion(fq),.006),v3(1,1,1),fq.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,a,0)))),{weigh:wr,color:()=>[235,238,240]});
    for(let i=0;i<12;i++){const a=i*PI/6;solid('metal',box(.0009,.0006,.0026),put(face.clone().addScaledVector(v3(0,1,0).applyQuaternion(fq),.0058).add(v3(sin(a)*.0122,0,cos(a)*.0122).applyQuaternion(fq)),v3(1,1,1),fq.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0,a,0)))),{weigh:wr,color:()=>[225,230,234]})}}
  const cap=(p,a,b,ra,rb)=>{const bx=b.x-a.x,by=b.y-a.y,bz=b.z-a.z,t=clamp(((p.x-a.x)*bx+(p.y-a.y)*by+(p.z-a.z)*bz)/(bx*bx+by*by+bz*bz));return hypot(p.x-a.x-bx*t,p.y-a.y-by*t,p.z-a.z-bz*t)-mix(ra,rb,t)};
  const sm=(a,b,k)=>{const h=max(0,k-abs(a-b))/k;return min(a,b)-h*h*k*.25};
  const fing=[['index',.0104],['middle',.0106],['ring',.0102],['pinky',.0090],['thumb',.0118]].map(([n,r])=>{const j=[1,2,3].map(i=>at(n+'_0'+i+'_'+side));const tip=j[2].clone().add(j[2].clone().sub(j[1]).normalize().multiplyScalar(n==='thumb'?.021:.017));return {n,r,j:[...j,tip]}});
  const meta=['index','middle','ring','pinky'].map(n=>[at(n+'_metacarpal_'+side),at(n+'_01_'+side)]);const w0=W.clone().addScaledVector(d1,-.03);
  const sdf=p=>{let d=cap(p,w0,W,.0265,.0275);for(const [a,b] of meta)d=sm(d,cap(p,a,b,.0155,.0135),.016);d=sm(d,cap(p,W,fing[4].j[1],.017,.0125),.016);for(const {r,j} of fing){let e=cap(p,j[0],j[1],r*1.1,r);e=sm(e,cap(p,j[1],j[2],r*1.02,r*.95),.004);e=sm(e,cap(p,j[2],j[3],r*.95,r*.82),.004);d=sm(d,e,.0055)}return d};
  const bx=new T.Box3().setFromPoints([w0,W,...fing.flatMap(q=>q.j)]).expandByScalar(.034);
  const seg=fing.flatMap(({n,j})=>[1,2,3].map(i=>[n+'_0'+i+'_'+side,j[i-1],j[i]]));
  net('cloth',bx,.0041,sdf,{uv:p=>{const q=p.clone().sub(W);return [.5+.25*clamp(.5+q.dot(across)/.17)*.98+.002,.75+.25*clamp((q.dot(d1)+.035)/.25)*.98+.002]},
    weigh:p=>{const w=[];let h=cap(p,w0,W,.02,.02);for(const [a,b] of meta)h=min(h,cap(p,a,b,.01,.008));w.push([hb,h]);for(const [n,a,b] of seg)w.push([n,cap(p,a,b,.008,.008)]);const lo=min(...w.map(q=>q[1]));return w.map(([n,d])=>[n,exp(-(d-lo)/.0030)])}});
}
// Glove cloth: grey green with dark stars, shared by both hands.
{const star=(x,y,r)=>{let a=atan2(y,x),d=hypot(x,y);a=abs(((a+PI/2)/(2*PI/5)%1+1)%1-.5)*2;return d-r*mix(1,.52,1-a)};
 sheet('cloth',{nu:1,nv:1,bakeOnly:1,us:[0,1],vs:[0,1],f:(u,v)=>v3(5+u*.17,5+v*.25,5),rect:[.5,.75,.25,.25],weigh:one('hand_l'),paint:(u,v,p)=>{const x=p.x-5,y=p.y-5,g=.031;let d=1;const r=floor(y/g);for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const row=r+j,c=floor(x/g-(row%2?.5:0))+i,X=(c+.5+(row%2?.5:0))*g+noise(c*3.1,row*1.7)*.005,Y=(row+.5)*g+noise(c*1.3,row*5.7)*.004,q=noise(c*7.7,row*3.3)*4,dx=x-X,dy=y-Y;d=min(d,star(dx*cos(q)-dy*sin(q),dx*sin(q)+dy*cos(q),.0122+.0016*noise(c,row*9)))}
   const t=1-smooth(-.0007,.0007,d+noise(x*420,y*420)*.0015),w=noise(x*2600,y*2600)*.5+noise(x*400,y*400)*.5;return {c:shade(blend(hex(0x3d4a4c),hex(0x20222a),t*.92),1+.14*w),h:w*.00010-.0002*t}}});
 const m=mats.cloth;m.ix.length-=6;m.pos.length-=12;m.nor.length-=12;m.uv.length-=8;m.col.length-=16;m.jo.length-=16;m.we.length-=16}
// ---------- hood ----------
{const R=2.62; // how far round each way
 const px=curve([0,0],[.3,.072],[.6,.116],[.85,.116],[1,.104]),pz=curve([0,-.128],[.3,-.112],[.6,-.052],[.85,.024],[1,.064]),py=curve([0,1.494],[.4,1.492],[.75,1.482],[1,1.462]);
 const r1=curve([0,.066],[.4,.062],[.7,.040],[.88,.019],[1,.004]),r2=curve([0,.070],[.4,.066],[.75,.052],[.9,.038],[1,.012]);
 const seams=[-1,-.74,-.42,-.13,.13,.42,.74,1];
 const c=t=>v3(sign(t)*px(abs(t)),py(abs(t)),pz(abs(t)));
 const info=u=>{const t=u*2-1,b=band(seams,t);return {t,b,edge:b.edge*.24}};
 const f=(u,v)=>{const {t,b}=info(u),p=c(t),e=.01,d=c(min(1,t+e)).sub(c(max(-1,t-e))).normalize(),O=new V().crossVectors(d,v3(0,1,0)).normalize().negate(),Y=v3(0,1,0),a=v*2*PI,k=.95+.085*puff(b.t),tl=.25;
   const n=2.3,sa=sin(a),ca=cos(a),q=pow(pow(abs(sa),n)+pow(abs(ca),n),-1/n);const A=r1(abs(t))*k*ca*q,Bv=r2(abs(t))*k*sa*q+.003*fbm(t*6,a,2,2);return p.addScaledVector(O,-A*cos(tl)+Bv*sin(tl)*.4).addScaledVector(Y,Bv*cos(tl)+A*sin(tl)*-.35)};
 const us=[];{const all=new Set;for(let i=0;i<=64;i++)all.add(i/64);for(const s of seams)for(const e of [-.011,0,.011])all.add((s+1)/2+e);us.push(...[...all].filter(x=>x>=0&&x<=1).sort((a,b)=>a-b).filter((y,i,a)=>!i||y-a[i-1]>.004));us[us.length-1]=1}
 const weigh=p=>[['spine_05',.82],['neck_01',.18]];
 // v runs around the roll, so close it by meeting its own start.
 sheet('leather',{us,nv:26,f:(u,v)=>f(u,v%1),flip:false,rect:[0,.75,1,.25],weigh,paint:(u,v,p)=>{const q=info(u),e=min(q.edge,abs(v-.0)*.4+.002);return leather(p,min(q.edge,.06),.9)}});
 for(const e of [0,1])sheet('trim',{nu:20,nv:3,closed:true,flip:e===1,weigh,color:()=>[13,15,19],f:(u,v)=>f(e,u).lerp(c(e?1:-1),v)});
 // The fleece hood of the hoodie underneath, folding into a V on the chest.
 const ix=curve([0,0],[.35,.062],[.62,.083],[.80,.070],[.92,.036],[1,.004]),iz=curve([0,-.088],[.35,-.066],[.62,-.008],[.80,.062],[.92,.098],[1,.112]),iy=curve([0,1.508],[.35,1.502],[.62,1.478],[.80,1.428],[.92,1.375],[1,1.332]);
 const ic=t=>v3(sign(t)*ix(abs(t)),iy(abs(t)),iz(abs(t)));
 for(const s of [1,-1])sheet('cloth',{nu:34,nv:14,flip:s>0,rect:[.75,.75,.25,.125],weigh:p=>p.y>1.44?[['spine_05',.8],['neck_01',.2]]:[['spine_05',1]],f:(u,v)=>{const t=s*u,p=ic(t||1e-6),d=ic(s*min(1,u+.01)).sub(ic(s*max(0,u-.01)||1e-6)).normalize(),O=v3(0,.25,1).normalize();const side=new V().crossVectors(d,O).normalize(),up=new V().crossVectors(side,d).normalize();const a=v*2*PI,w=mix(.040,.026,u),th=mix(.016,.010,u);return p.addScaledVector(side,cos(a)*w).addScaledVector(up,sin(a)*th)},paint:(u,v,p)=>knit(p,hex(0x101114),.8)});
}
function knit(p,c,k=1){const w=noise(p.x*1500,p.y*1500,p.z*1500),f=fbm(p.x*22,p.y*22,p.z*22,3);return {c:shade(c,1+.22*w+.25*f),h:(w*.00010+f*.0022)*k}}
// ---------- hoodie front ----------
sheet('cloth',{nu:22,nv:30,rect:[.75,.5,.25,.25],weigh:torsoW,f:(u,v)=>{const y=mix(.928,1.43,v),g=gapA(y)+.16,p=ring(y,(u-.5)*2*g,-.006);p.z+=.004*fbm(p.x*18,p.y*9,4,2)-.012*smooth(1.36,1.43,y);return p},paint:(u,v,p)=>{const k=knit(p,hex(0x101114)),x=abs(p.x),fold=.0016*noise(p.x*60,p.y*9);if(x<.0105){const teeth=x<.0035;return {c:teeth?(sin(p.y*2100)>0?[150,154,158]:[86,90,95]):shade(hex(0x2a2c31),1+.2*noise(p.y*900,x*900)),h:teeth?.0011+.0004*(sin(p.y*2100)>0):.0004}}return {c:shade(k.c,x<.016?.75:1),h:k.h+fold}}});
// ---------- balaclava ----------
const HC=v3(0,1.545,-.006);
const skull=d=>{const a=.0845,bz=d.z>0?.096:.104,by=d.y>0?.122:.112,n=2.25;const r=pow(pow(abs(d.x)/a,n)+pow(abs(d.y)/by,n)+pow(abs(d.z)/bz,n),-1/n);return r};
const rimAt=a=>{const x=.0565*cos(a)*(1-.16*max(0,-sin(a))),y=1.5245+.0565*sin(a);let z=.06;for(let i=0;i<12;i++){const d=v3(x,y-HC.y,z).normalize();z=d.multiplyScalar(skull(d)).z}return v3(x,y,z)};
{const back=v3(0,.12,-1).normalize();
 const f=(u,v)=>{const a=u*2*PI,r=rimAt(a).sub(HC).normalize(),w=r.angleTo(back),t=pow(v,1.25),s=sin(w),d=r.clone().multiplyScalar(sin((1-t)*w)/s).addScaledVector(back,sin(t*w)/s).normalize(),e=v*.2;
   let o=.0022-.010*pow(max(0,1-v/.05),2);const p=d.clone().multiplyScalar(skull(d)+o+.0012);return p.add(HC)};
 const ribs=p=>{const a=atan2(p.x,p.z+.006),q=sin(a*92);return q};
 sheet('cloth',{nu:72,vs:[0,.012,.025,.04,.055,.08,.11,.15,.2,.26,.33,.41,.5,.6,.7,.8,.9,1],closed:true,flip:true,f,rect:[0,.75,.5,.25],weigh:p=>{const k=smooth(1.415,1.47,p.y);return [['head',k],['neck_02',1-k]]},paint:(u,v,p)=>{const q=ribs(p),hem=v<.075,w=noise(p.x*1400,p.y*1400,p.z*1400);return {c:shade(hex(hem?0x15171b:0x1b1e23),(hem?1:.82+.30*q)*(1+.2*w)),h:(hem?0:q*.0007)+w*.00012-(abs(v-.08)<.008?.0006:0)}}});
 sheet('cloth',{nu:40,nv:12,closed:true,rect:[.5,.5,.25,.25],weigh:p=>{const k=smooth(1.37,1.44,p.y),h=smooth(1.43,1.49,p.y);return [['spine_05',1-k],['neck_01',k*(1-h)*.6],['neck_02',k*(1-h)*.4],['head',k*h]]},f:(u,v)=>{const a=u*2*PI,y=mix(1.33,1.50,v),r=curve([1.33,.104],[1.38,.092],[1.43,.072],[1.50,.066])(y)+.0035*sin(y*190+1.5*sin(a));return v3(sin(a)*r,y,cos(a)*r*1.04-.016+smooth(1.36,1.48,y)*.012)},paint:(u,v,p)=>{const q=sin(u*2*PI*64),w=noise(p.x*1400,p.y*1400,p.z*1400);return {c:shade(hex(0x191b20),(.82+.3*q)*(1+.2*w)),h:q*.0006+w*.0001}}});
}
// ---------- face ----------
{const G=(x,y,X,Y,a,b)=>exp(-(((x-X)/a)**2)-(((y-Y)/b)**2));
 const depth=(x,y)=>{const X=abs(x),dy=y-1.545,e=max(0,1-(X/.0845)**2.25-(abs(dy)/(dy>0?.122:.112))**2.25);let z=HC.z+.096*pow(e,1/2.25)-.0035;
   z+=-.004*G(X,0,0,0,9,1)*0;
   const br=clamp((1.556-y)/(1.556-1.5105)),nose=y<1.556&&y>1.5?(.0045+.0125*pow(br,1.15))*(1-smooth(1.5095,1.5035,y)):y>=1.556?.005*G(0,y,0,1.556,1,.012):0;
   z+=nose*exp(-((X/mix(.0075,.0098,br))**2.2));z+=.0052*G(x,y,0,1.5105,.0085,.0065);z+=.0078*G(X,y,.0108,1.5088,.0055,.0052);z-=.003*G(X,y,.0065,1.5035,.004,.0024);
   z-=.0125*G(X,y,.0255,1.5475,.0150,.0095);z+=.0062*G(X,y,.0300,1.5465,.0105,.0070);z+=.0042*G(X,y,.026,1.5635,.020,.0058);z+=.0035*G(X,y,.041,1.5235,.014,.013);z-=.0022*G(X,y,.030,1.499,.010,.012);
   z+=.0065*G(x,y,0,1.4855,.023,.0125);z+=.0046*G(x,y,0,1.4888,.0165,.0036)+.0010*G(X,y,.005,1.4905,.005,.0025);z+=.0054*G(x,y,0,1.4785,.0145,.0040);z-=.0042*G(x,y,0,1.4838,.0215,.0013);z-=.0018*G(x,y,0,1.4955,.0022,.004);z-=.0025*G(x,y,0,1.4722,.013,.003);z+=.0045*G(x,y,0,1.4640,.012,.0065);return z};
 const X0=.066,Y0=1.4585,Y1=1.5905,cv=paintFace(1024,X0,Y0,Y1),data=cv.getContext('2d').getImageData(0,0,1024,1024).data;
 const m=mats.skin;const f=(u,v)=>{const a=u*2*PI,r=rimAt(a),k=1.075*sin(v*PI/2),x=r.x*k,y=1.5245+(r.y-1.5245)*k;return v3(x,y,depth(x,y)-.004*smooth(.93,1.07,k))};
 const u2=p=>[(p.x+X0)/(2*X0),1-(p.y-Y0)/(Y1-Y0)];
 sheet('skin',{nu:88,nv:34,closed:true,flip:true,f,rect:[0,0,1,1],bake:false,weigh:one('head')});for(let i=0;i<m.pos.length/3;i++){const q=u2({x:m.pos[i*3],y:m.pos[i*3+1]});m.uv[i*2]=q[0];m.uv[i*2+1]=q[1]}
 m.c.set(data);const N=1024;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const k=(j*N+i)*4,h=q=>data[((clamp(q[1],0,N-1)|0)*N+(clamp(q[0],0,N-1)|0))*4+1],po=(x,y)=>fbm(x*.16,y*.16,1,2);const dx=(h([i+1,j])-h([i-1,j]))*.010+(po(i+1,j)-po(i-1,j))*.22,dy=(h([i,j+1])-h([i,j-1]))*.010+(po(i,j+1)-po(i,j-1))*.22,l=1/hypot(dx,dy,1);m.n[k]=128-127*dx*l;m.n[k+1]=128+127*dy*l;m.n[k+2]=128+127*l}
 // Loose curls escaping the edge.
 const curl=(x,y,r,t0,t1)=>{const pts=[];for(let i=0;i<=8;i++){const a=mix(t0,t1,i/8);const px=x+cos(a)*r,py=y+sin(a)*r;pts.push(v3(px,py,depth(px,py)+.0024))}tube('trim',pts,v=>.00055*(1-v*.6),{sides:4,weigh:one('head'),color:()=>[16,13,12]})};
 curl(.004,1.577,.0062,2.9,6.4);curl(-.012,1.580,.005,3.4,5.6);curl(.047,1.499,.0055,-1.2,3.0);curl(.052,1.510,.004,2,5);curl(-.049,1.503,.0045,.2,3.9);
}
function paintFace(N,X0,Y0,Y1){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),X=x=>(x+X0)/(2*X0)*N,Y=y=>(1-(y-Y0)/(Y1-Y0))*N,S=N/(2*X0);
 g.fillStyle='#cf9a81';g.fillRect(0,0,N,N);
 const blob=(x,y,a,b,col,al)=>{g.save();g.translate(X(x),Y(y));g.scale(a*S,b*S);const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,`rgba(${col},${al})`);r.addColorStop(1,`rgba(${col},0)`);g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore()};
 const both=(x,...r)=>{blob(x,...r);blob(-x,...r)};
 blob(0,1.573,.05,.02,'214,160,132',.6);blob(0,1.535,.009,.032,'220,168,144',.38);blob(0,1.513,.012,.010,'206,132,112',.55);both(.035,1.522,.022,.016,'205,122,100',.45);both(.032,1.534,.018,.008,'218,164,138',.5);blob(0,1.466,.02,.012,'196,138,112',.5);
 both(.030,1.5475,.021,.013,'112,62,50',.60);both(.018,1.550,.010,.011,'105,58,46',.5);both(.030,1.5365,.015,.005,'140,84,70',.35);both(.058,1.53,.02,.06,'120,72,56',.55);both(.013,1.5055,.007,.004,'96,44,36',.6);both(.0062,1.5040,.0038,.0020,'30,12,10',.95);both(.015,1.507,.004,.007,'130,70,56',.5);both(.012,1.53,.006,.02,'150,95,76',.35);
 both(.020,1.498,.008,.009,'150,98,80',.35);blob(0,1.4725,.018,.004,'120,70,58',.5);
 // Short beard shadow.
 g.save();for(let i=0;i<5200;i++){const a=Math.random()*PI*2,r=.75+Math.random()*.45,x=.052*cos(a)*r,y=1.5245+.056*sin(a)*r;if(y>1.505)continue;g.fillStyle=`rgba(44,28,24,${.10+.16*Math.random()})`;g.fillRect(X(x),Y(y),2,3)}g.restore();
 for(const s of [1,-1]){const x=s*.0300,y=1.5462,L=.0135;const eye=()=>{g.beginPath();g.moveTo(X(x-s*L*1.02),Y(y-.0018));g.bezierCurveTo(X(x-s*L*.45),Y(y+.0046),X(x+s*L*.5),Y(y+.0052),X(x+s*L),Y(y+.0014));g.bezierCurveTo(X(x+s*L*.5),Y(y-.0044),X(x-s*L*.4),Y(y-.0052),X(x-s*L*1.02),Y(y-.0018))};
  eye();g.fillStyle='#d9d2cc';g.fill();g.save();eye();g.clip();const ix=x-.0008;let r=g.createRadialGradient(X(ix),Y(y+.0006),0,X(ix),Y(y+.0006),.0056*S);r.addColorStop(0,'#0b0706');r.addColorStop(.40,'#0f0a08');r.addColorStop(.5,'#4a2e1c');r.addColorStop(.86,'#5a3a24');r.addColorStop(1,'#1c110c');g.fillStyle=r;g.beginPath();g.arc(X(ix),Y(y+.0006),.0054*S,0,7);g.fill();g.fillStyle='rgba(255,255,255,.92)';g.beginPath();g.arc(X(ix+.0016),Y(y+.0026),.0009*S,0,7);g.fill();const sh=g.createLinearGradient(0,Y(y+.006),0,Y(y-.001));sh.addColorStop(0,'rgba(20,8,6,.85)');sh.addColorStop(1,'rgba(20,8,6,0)');g.fillStyle=sh;g.fillRect(X(x-.02),Y(y+.007),.04*S,.009*S);g.fillStyle='rgba(196,110,100,.8)';g.beginPath();g.arc(X(x-s*L*.96),Y(y-.0016),.0014*S,0,7);g.fill();g.restore();
  g.lineCap='round';g.strokeStyle='#1a0e0b';g.lineWidth=.0015*S;g.beginPath();g.moveTo(X(x-s*L*1.0),Y(y-.0014));g.bezierCurveTo(X(x-s*L*.45),Y(y+.0050),X(x+s*L*.5),Y(y+.0056),X(x+s*L*1.10),Y(y+.0010));g.stroke();g.strokeStyle='rgba(70,32,26,.65)';g.lineWidth=.0008*S;g.beginPath();g.moveTo(X(x-s*L*.8),Y(y-.0034));g.quadraticCurveTo(X(x+s*L*.2),Y(y-.0058),X(x+s*L),Y(y+.0006));g.stroke();g.strokeStyle='rgba(92,48,38,.7)';g.lineWidth=.0009*S;g.beginPath();g.moveTo(X(x-s*L*.9),Y(y+.0030));g.bezierCurveTo(X(x-s*L*.3),Y(y+.0084),X(x+s*L*.5),Y(y+.0084),X(x+s*L*1.1),Y(y+.0036));g.stroke();
  // Brow: strokes follow its arch, thick inside, tapering out.
  for(let i=0;i<620;i++){const t=Math.random(),bx=mix(.0105,.0475,t),by=1.5566+.0052*sin(min(1,t*1.25)*PI*.62)-.0052*max(0,t-.62)/.38,th=mix(.0050,.0013,pow(t,1.3)),o=(Math.random()*2-1)*th,a=mix(1.05,-.12,min(1,t*1.5))+(Math.random()-.5)*.35,l=.0040+.0022*Math.random();g.strokeStyle=`rgba(${34+Math.random()*16|0},${20+Math.random()*9|0},16,${.55+.35*Math.random()})`;g.lineWidth=1.5+Math.random()*1.3;g.beginPath();g.moveTo(X(s*bx),Y(by+o));g.lineTo(X(s*(bx+cos(a)*l)),Y(by+o+sin(a)*l));g.stroke()}
  // Moustache.
  for(let i=0;i<1150;i++){const t=Math.random(),bx=mix(.0012,.0245,t),by=mix(1.4954,1.4905,pow(t,2.2)),o=(Math.random()*2-1)*mix(.0034,.0026,t),a=mix(-1.1,-.45,t),l=.0028+.0018*Math.random();g.strokeStyle=`rgba(46,29,23,${.16+.26*Math.random()})`;g.lineWidth=1.2+Math.random();g.beginPath();g.moveTo(X(s*bx),Y(by+o));g.lineTo(X(s*(bx+cos(a)*l)),Y(by+o+sin(a)*l));g.stroke()}}
 // Lips.
 const lip=(col,up)=>{g.fillStyle=col;g.beginPath();g.moveTo(X(-.0225),Y(1.4832));if(up){g.bezierCurveTo(X(-.012),Y(1.4900),X(-.006),Y(1.4935),X(-.0030),Y(1.4925));g.quadraticCurveTo(X(0),Y(1.4908),X(.0030),Y(1.4925));g.bezierCurveTo(X(.006),Y(1.4935),X(.012),Y(1.4900),X(.0225),Y(1.4832));g.quadraticCurveTo(X(0),Y(1.4848),X(-.0225),Y(1.4832))}else{g.bezierCurveTo(X(-.012),Y(1.4735),X(.012),Y(1.4735),X(.0225),Y(1.4832));g.quadraticCurveTo(X(0),Y(1.4848),X(-.0225),Y(1.4832))}g.fill()};
 g.filter='blur(2.2px)';lip('#b0655a',true);lip('#cd8375',false);g.filter='none';blob(0,1.4793,.013,.0028,'226,160,146',.6);g.filter='blur(1px)';g.strokeStyle='#4c211c';g.lineWidth=.0011*S;g.beginPath();g.moveTo(X(-.0232),Y(1.4826));g.quadraticCurveTo(X(-.009),Y(1.4852),X(0),Y(1.4838));g.quadraticCurveTo(X(.009),Y(1.4852),X(.0232),Y(1.4826));g.stroke();g.filter='none';
 // Shadow under the knitted edge.
 const d=g.getImageData(0,0,N,N);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)/N*2*X0-X0,y=Y1-(j+.5)/N*(Y1-Y0),dy=(y-1.5245)/.0565,q=hypot(x/(.0565*(1-.16*max(0,-dy))),dy),k=(i+j*N)*4,a=1-.55*smooth(.80,1.0,q)-(y>1.5245?.12*smooth(.5,1,dy):0),n=1+.05*fbm(i*.05,j*.05,2,3);d.data[k]*=a*n;d.data[k+1]*=a*a*n;d.data[k+2]*=a*a*n}g.putImageData(d,0,0);return c}
// ---------- cap ----------
{const G=new T.Matrix4().makeTranslation(0,1.616,-.006).multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(.075,-.36,0,'YXZ'))),tr=p=>p.applyMatrix4(G),olive=hex(0x3d4139);
 const logo=emblem(512),ld=logo.getContext('2d').getImageData(0,0,512,512).data;
 const crown=(u,v)=>{const a=u*2*PI,t=v,n=curve([0,1],[.3,.995],[.5,.95],[.7,.83],[.85,.63],[.95,.37],[1,0])(t),h=.103*curve([0,0],[.3,.36],[.5,.60],[.7,.815],[.85,.93],[.95,.985],[1,1])(t),fr=max(0,cos(a));return tr(v3(sin(a)*.0868*n,h+.004*fr*fr*(1-t)-.013*(1-fr)*(1-t),cos(a)*.1035*n+.006*fr*smooth(.2,.6,t)*(1-smooth(.75,1,t))))};
 sheet('cloth',{nu:60,nv:24,closed:true,f:crown,rect:[0,0,1,.25],weigh:one('head'),paint:(u,v,p)=>{const a=((u+.5)%1)*6,e=abs(a-Math.round(a))/6*2*PI*.1*curve([0,1],[.5,.96],[.85,.67],[1,0])(v),front=u<.08||u>.92;let s=exp(-((e/.0011)**2));if(front&&v<.86)s=0;const st=exp(-(((e-.0045)/.0007)**2))*(sin(v*420)>0);const tw=sin((u*2300+v*480))*.5+noise(p.x*1800,p.y*1800,p.z*1800)*.5;
   const x=((u+.5)%1-.5)*2*PI*.104,y=v*.142-.058,q=.033,i=floor((x/q*.5+.5)*512),j=floor((.5-y/q*.46)*512);let l=0;if(i>=0&&j>=0&&i<512&&j<512)l=ld[(j*512+i)*4+3]/255;
   const c=shade(olive,(1+.10*tw)*(1-.55*s+.12*st)*(.80+.20*smooth(0,.06,v)));return {c:blend(c,shade(hex(0xd6dccf),1+.06*tw),l),h:tw*.00007-.0007*s+l*.0010}}});
 const cb=tr(v3(0,.1035,0));solid('trim',new T.SphereGeometry(.0065,14,8).scale(1,.5,1),new T.Matrix4().makeTranslation(cb.x,cb.y,cb.z),{weigh:one('head'),color:()=>[54,58,50]});
 // Flat brim, pale underneath.
 const brim=(u,v,y)=>{const a=(u-.5)*2.35,n=3.0,s=sin(a),c=cos(a),k=pow(pow(abs(s),n)+pow(abs(c),n),-1/n);const ix=s*.0855,iz=c*.1025,ox=s*k*.0865,oz=.090+.084*pow(max(0,1-pow(abs(s)/.93,3.2)),.5);const x=mix(ix,ox,v),z=mix(iz,max(iz,oz),v);return v3(x,.0035+y-.55*x*x-.10*max(0,z-.10),z)};
 const bl=(side)=>({nu:40,nv:12,weigh:one('head'),f:(u,v)=>tr(brim(u,v,side?.0026:-.0026))});
 sheet('cloth',{...bl(1),flip:false,rect:[0,.25,.25,.25],paint:(u,v,p)=>{const l=[.14,.28,.42,.56,.70,.84,.95].some(q=>abs(v-q)<.010),tw=noise(p.x*1800,p.y*1800,p.z*1800);return {c:shade(olive,(1+.12*tw)*(l?.80:1)*(.6+.4*smooth(0,.12,v))),h:tw*.00006-(l?.0003:0)}}});
 sheet('cloth',{...bl(0),flip:true,rect:[.25,.25,.125,.25],paint:(u,v,p)=>{const l=[.14,.28,.42,.56,.70,.84].some(q=>abs(v-q)<.012),tw=noise(p.x*1800,p.y*1800,p.z*1800);return {c:shade(hex(0x9a9fae),(1+.08*tw)*(l?.86:1)*(.35+.65*smooth(0,.5,v))),h:tw*.00005}}});
 const ed=[];for(let i=0;i<=40;i++)ed.push(tr(brim(i/40,1,0)));tube('trim',ed,.0030,{sides:6,weigh:one('head'),color:()=>[50,54,47]});
}
// Eye in a triangle over a broken ring.
function emblem(N){const c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d');g.scale(N/100,N/100);g.lineJoin=g.lineCap='round';g.strokeStyle='#fff';g.lineWidth=6;g.beginPath();g.arc(50,50,42,0,7);g.stroke();
 const tri=()=>{g.beginPath();g.moveTo(50,8);g.lineTo(90,80);g.lineTo(10,80);g.closePath()};g.globalCompositeOperation='destination-out';g.lineWidth=20;tri();g.stroke();g.fill();g.globalCompositeOperation='source-over';g.fillStyle='#fff';g.lineWidth=9;tri();g.stroke();g.fill();g.globalCompositeOperation='destination-out';g.lineWidth=3;
 g.beginPath();g.moveTo(12,50);g.quadraticCurveTo(50,14,88,50);g.quadraticCurveTo(50,86,12,50);g.fill();g.globalCompositeOperation='source-over';g.lineWidth=4.5;g.beginPath();g.moveTo(17,50);g.quadraticCurveTo(50,22,83,50);g.quadraticCurveTo(50,78,17,50);g.stroke();g.beginPath();g.arc(50,50,12.5,0,7);g.fill();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(50,50,4.5,0,7);g.fill();return c}
// ---------- jeans ----------
{const cx=curve([.10,.146],[.3,.134],[.54,.1225],[.72,.103],[.84,.085],[.93,.080]),zc=curve([.10,-.062],[.3,-.040],[.54,-.008],[.8,-.004],[.93,-.004]),rx=curve([.095,.0455],[.15,.0425],[.28,.047],[.42,.0545],[.54,.058],[.68,.067],[.80,.078],[.88,.080],[.93,.078]),rz=curve([.095,.052],[.15,.049],[.28,.054],[.42,.063],[.54,.066],[.68,.076],[.80,.090],[.88,.098],[.93,.104]);
 const wr=p=>{const k=.35+.9*bell((p.y-.56)/.10)+1.1*bell((p.y-.15)/.07)+.8*bell((p.y-.80)/.07);const n=noise(p.x*13+p.y*9,p.y*34-abs(p.x)*16,p.z*13),m=noise(p.x*22-p.y*7,p.y*52+p.z*18,p.z*20);return ((1-abs(n)*2.2)*.6+(1-abs(m)*2.2)*.3-.3)*k*.5};const waist=curve([.78,.168],[.86,.164],[.905,.157],[.93,.155]),wd=curve([.78,.104],[.86,.107],[.93,.104]);
 for(const s of [1,-1]){const side=s>0?'l':'r';
  const f=(u,v)=>{const y=mix(.095,.928,v),a=u*2*PI,t=smooth(.745,.815,y);const c1=cos(a),s1=sin(a);
    // Creases: bunched at the hem and knee, pulled at the hip.
    const bunch=.0055*exp(-(((y-.14)/.055)**2))+.0036*exp(-(((y-.55)/.06)**2))+.0030*exp(-(((y-.80)/.05)**2))+.0011,fold=bunch*2.5*noise(c1*1.3+s*5,y*24+c1*.8,s1*1.3+3)*(.7+.5*noise(c1*2,y*5,s1*2))+.0030*fbm(c1*1.7+s*4,y*9,s1*1.7,3);
    const leg=v3(cx(y)+(rx(y)+fold)*c1,y,zc(y)+(rz(y)+fold)*s1);
    const W=waist(y)+fold*.4,D=wd(y)+fold*.4;let hip;const b=((u+.25)%1)*2; // 0..1 outer half, 1..2 the hidden inner side
    if(b<=1){const q=(b-.5)*PI;hip=v3(W*pow(abs(cos(q)),.86),y,zc(y)+D*sin(q))}else hip=v3(0,y,zc(y)+D*cos((b-1)*PI));
    const p=leg.lerp(hip,t);if(p.x<0)p.x=0;p.x*=s;return p};
  const weigh=p=>{const hip=smooth(.79,.945,p.y+.0*abs(p.x)),kn=smooth(.48,.60,p.y),an=1-smooth(.075,.15,p.y),o=.5-.5*smooth(0,.07,abs(p.x));const th='thigh_'+side,x=s>0?'r':'l';return [['pelvis',hip],[th,(1-hip)*kn*(1-o*.9)],['thigh_'+x,(1-hip)*kn*o*.9],['calf_'+side,(1-kn)*(1-an)],['foot_'+side,an]]};
  sheet('cloth',{nu:40,nv:64,closed:true,flip:s>0,f,rect:[s>0?.375:.6875,.25,.3125,.25],weigh,paint:(u,v,p)=>{const y=mix(.095,.928,v),tw=sin(p.y*5200+u*900),w=noise(p.x*1500,p.y*900,p.z*1500),x=abs(p.x),z=p.z;const r=.07*2*PI;let seam=min(abs(u-0),abs(u-1))*r,inner=abs(u-.5)*r;if(y>.8)inner=9;let e=min(seam,inner),st=0,dark=exp(-((e/.0016)**2)),dk=.0;
     const line=(d)=>{dark=max(dark,exp(-((d/.0010)**2))*.7);st=max(st,exp(-(((d-.0035)/.0008)**2)))};
     if(z>.03&&y>.80){line(abs(hypot((x-.150)/1.0,(y-.938)/1.05)-.058));if(x<.04){line(abs(x-.0));if(y<.90)line(abs(hypot(x-.0,(y-.835))-.028)*(y<.835?1:0)+(y>=.835?abs(x-.028):0))}}
     if(z<-.03&&y>.76){const px=abs(x-.085),top=.884,bt=.800+px*.22;if(px<.047&&y<top&&y>bt-.004)line(min(abs(px-.044),abs(y-top),abs(y-bt)));line(abs(y-(.900-.12*abs(.10-x))))}
     if(y<.112)line(abs(y-.108));
     const k=abs(y-.55-.02*noise(p.x*30,3))<.002&&z>.02?.4:0;dark=max(dark,k);
     const fade=.5*wr(p)+.16*exp(-(((y-.62)/.16)**2))*(z>0);return {c:shade(hex(0x1b1f27),(1+.16*w+.05*tw+fade)*(1-.5*dark)*(1+.45*st)),h:w*.00009+tw*.00003-.0007*dark+.0003*st+wr(p)*.0042}}});
  sheet('trim',{nu:24,nv:2,closed:true,flip:s<0,weigh,color:()=>[8,9,11],f:(u,v)=>f(u,0).lerp(v3(s*.146,.11,-.062),v*.5)});
 }
 // ---------- belt ----------
 const hipW=p=>[['pelvis',.85],['spine_01',.15]];
 const bp=(a,y,o)=>v3(sin(a)*(waist(y)+o)*pow(abs(sin(a))||1e-6,-.10),y,zc(y)+cos(a)*(wd(y)+o));
 sheet('trim',{nu:64,nv:5,closed:true,weigh:hipW,color:(u,v,p)=>[196,200,192],f:(u,v)=>{const a=u*2*PI,o=.0075*sqrt(max(0,sin(v*PI)))+.0005;return bp(a,mix(.893,.930,v),o)}});
 for(const a of [.62,-.62,1.55,-1.55,2.5,-2.5,PI]){const p=bp(a,.9115,.0085);solid('trim',box(.010,.044,.005),new T.Matrix4().compose(p,new T.Quaternion().setFromEuler(new T.Euler(0,a,0)),v3(1,1,1)),{weigh:hipW,color:[21,23,28]})}
 for(let i=0;i<5;i++){const a=.30+i*.065,p=bp(a,.9115,.0082);solid('metal',new T.TorusGeometry(.0026,.0008,5,12),new T.Matrix4().compose(p,new T.Quaternion().setFromEuler(new T.Euler(0,a,0)),v3(1,1,1)),{weigh:hipW,color:[190,195,198]})}
 // Buckle: the eye, with green stones around it.
 const bc=bp(0,.913,.012),M=(x,y,z)=>new T.Matrix4().makeTranslation(bc.x+x,bc.y+y,bc.z+z);
 solid('metal',new T.CylinderGeometry(.0315,.0325,.005,36).rotateX(PI/2),M(0,0,0),{weigh:hipW,color:[190,196,198]});
 for(let i=0;i<30;i++){const a=i/30*2*PI;solid('metal',new T.SphereGeometry(.0030,7,5),M(cos(a)*.0275,sin(a)*.0275,.0030),{weigh:hipW,color:i%3?[26,168,92]:[214,236,224]})}
 const tr=new T.Shape([new T.Vector2(0,.030),new T.Vector2(.0285,-.019),new T.Vector2(-.0285,-.019)]);const hole=new T.Path;hole.absellipse(0,-.003,.0135,.0078,0,2*PI);tr.holes.push(hole);solid('metal',new T.ExtrudeGeometry(tr,{depth:.003,bevelSize:.0022,bevelThickness:.0016,bevelSegments:2,curveSegments:14}),M(0,0,.002),{weigh:hipW,color:[232,236,238]});
 solid('metal',new T.SphereGeometry(.0058,14,10),M(0,-.003,.0035),{weigh:hipW,color:[226,231,234]});solid('metal',new T.SphereGeometry(.0024,8,6),M(0,-.003,.0090),{weigh:hipW,color:[20,30,28]});
}
// ---------- chain and bus ----------
{const ch=p=>[['spine_05',1]];const pts=[];for(let i=0;i<=24;i++){const t=i/12-1,x=.086*t,y=1.352+.078*pow(abs(t),1.75);const z=.1315-.066*pow(abs(t),2.2);pts.push(v3(x,y,z))}
 const c=new T.CatmullRomCurve3(pts),n=19,up=v3(0,0,1);for(let i=0;i<n;i++){const t=(i+.5)/n,p=c.getPointAt(t),d=c.getTangentAt(t),N=up.clone().addScaledVector(d,-up.dot(d)).normalize(),B=new V().crossVectors(d,N);const m=new T.Matrix4().makeBasis(d,i%2?N:B,i%2?B.clone().negate():N).setPosition(p);
  const L=.0082,W=.0048,r=.0021,k=[];for(const [x,y] of [[L,W*.45],[L*.62,W],[-L*.62,W],[-L,W*.45],[-L,-W*.45],[-L*.62,-W],[L*.62,-W],[L,-W*.45]])k.push(v3(x,y,0).applyMatrix4(m));tube('metal',k,.0017,{sides:5,closed:true,weigh:ch,color:()=>[214,219,222]})}
 const o=v3(0,1.318,.1400),put=(x,y,z,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(v3(o.x+x,o.y+y,o.z+z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),v3(1,1,1)),si=[232,236,236],part=(g,m,col=si,mt='metal')=>solid(mt,g,m,{weigh:ch,color:()=>col});
 part(new T.TorusGeometry(.0058,.0018,7,16),put(.004,.030,.002));part(box(.060,.027,.014),put(.008,.004,0));part(box(.068,.0042,.020),put(.008,.0205,0),[190,197,199]);part(box(.060,.0024,.016),put(.008,.0235,0),[222,227,229]);part(box(.017,.015,.013),put(-.0295,-.003,0));part(box(.012,.011,.012),put(-.031,-.0015,.0005),[150,158,162]);part(box(.0030,.010,.0145),put(-.0385,-.0055,0),[222,227,229]);part(box(.074,.0035,.0165),put(-.001,-.0110,0),[178,186,189]);
 for(const x of [-.010,.008,.026]){part(box(.0135,.0165,.0022),put(x,.0065,.0070),[226,231,232]);part(box(.0102,.0130,.0022),put(x,.0065,.0078),[24,196,104],'trim')}
 for(const x of [-.024,.026])for(const z of [.0062]){part(new T.CylinderGeometry(.0078,.0078,.005,20).rotateX(PI/2),put(x,-.0135,z),[164,172,176]);part(new T.TorusGeometry(.0062,.0017,7,20),put(x,-.0135,z+.0025),[224,229,231]);part(new T.SphereGeometry(.0024,8,6),put(x,-.0135,z+.003),[232,236,238])}
}
// ---------- shoes ----------
for(const s of [1,-1]){const side=s>0?'l':'r',yaw=.07*s,o=v3(s*.1475,0,-.0655),c=cos(yaw),sn=sin(yaw),tr=(x,y,z)=>v3(o.x+x*c+z*sn,y,o.z-x*sn+z*c),a0=-.078,a1=.192;
 const half=curve([-.078,.004],[-.0765,.018],[-.071,.031],[-.06,.0385],[-.02,.040],[.03,.040],[.08,.0470],[.125,.0515],[.16,.0475],[.18,.037],[.192,.018]),bend=curve([-.078,0],[.06,.002],[.13,.005],[.192,-.002]),top=curve([-.078,.034],[-.0765,.070],[-.072,.090],[-.062,.101],[-.045,.108],[0,.108],[.030,.112],[.048,.108],[.075,.094],[.105,.077],[.135,.072],[.160,.065],[.180,.052],[.192,.034]);
 const weigh=p=>{const k=smooth(.055,.115,(p.z-o.z)*c+(p.x-o.x)*sn);return [['foot_'+side,1-k],['ball_'+side,k]]},white=hex(0xbfc7c0);
 const up=(u,v)=>{const l=a0+(a1-a0)*(.5-.5*cos(v*PI)),a=u*PI,w=half(l)-.0012,h=top(l),n=mix(2.6,2.1,smooth(0,.1,l)),ca=cos(a),sa=sin(a),k=pow(pow(abs(ca),n)+pow(abs(sa),n),-1/n);const narrow=1-.22*smooth(.35,1,sa)*(1-smooth(.08,.16,l));return tr(s*-bend(l)*-1+w*ca*k*narrow,.022+(h-.022)*sa*k,l)};
 sheet('shoe',{nu:30,nv:44,flip:false,f:up,rect:[0,0,1,.5],bake:s>0,weigh,paint:(u,v,p)=>{const l=a0+(a1-a0)*(.5-.5*cos(v*PI)),a=u*PI,h=(p.y-.022)/(top(l)-.022),x=(u-.5)*2;let d=1;const q=(k)=>{d=min(d,abs(k))};
   // Toe cap, eyestay, side panel and heel counter.
   q((l-.118-.02*(1-x*x)*0+.030*abs(x))*.8);if(l>.035&&l<.125)q((abs(x)-.34)*.045);if(l<.06&&h<.86)q((h-.50-.35*smooth(-.04,.06,l))*.06+.0);if(l<-.02)q((l+.048+.02*h)*.9);if(h<.5)q((h-.20)*.07);
   const g=exp(-((d/.0017)**2)),st=exp(-(((d-.0038)/.0008)**2))*(sin(l*1900+u*160)>0),n=fbm(p.x*160,p.y*160,p.z*160,3);const dirt=.96+.06*n;return {c:shade(blend(white,[168,178,174],.75*g),dirt*(1-.10*st)*(.78+.22*smooth(0,.16,h))),h:n*.00022-.0020*g+.0003*st+.0012*smooth(.001,.005,d)}}});
 // Sole: a thick rounded slab with a groove.
 const sole=(u,v)=>{const a=u*2*PI,l=(a0+a1)/2+((a1-a0)/2+.004)*sin(a),sd=cos(a)>=0?1:-1,q=curve([0,-.004],[.15,.0035],[.45,.0050],[.60,.0028],[.75,.0052],[1,.0012])(v);const ww=half(clamp(l,a0,a1))*pow(clamp(1-pow(abs(sin(a)),14)),.5);return tr(bend(clamp(l,a0,a1))*s+sd*(ww+q*smooth(0,.3,abs(cos(a)))),v*.037+(v>.5?.004*smooth(.02,-.06,l):0)+.006*smooth(.14,.19,l)*(1-v),l+sign(sin(a))*q*smooth(.75,1,abs(sin(a))))};
 sheet('shoe',{nu:56,nv:8,closed:true,flip:true,f:sole,rect:[0,.5,1,.25],bake:s>0,weigh,paint:(u,v,p)=>{const g=exp(-(((v-.60)/.05)**2)),n=fbm(p.x*120,p.y*120,p.z*120,3),t=v<.22?(sin(u*520)>0?.0006:0):0;return {c:shade(hex(0xa9b2a6),(.92+.1*n)*(1-.30*g)*(.72+.28*smooth(0,.35,v))),h:-.0012*g+t+n*.0002}}});
 sheet('trim',{nu:40,nv:1,closed:true,flip:false,weigh,color:()=>[120,126,120],f:(u,v)=>sole(u,0).lerp(tr(0,0,.05),v)});
 sheet('trim',{nu:40,nv:1,closed:true,flip:true,weigh,color:()=>[196,203,197],f:(u,v)=>sole(u,1).lerp(tr(0,.036,.05),v)});
 // Tongue, collar and laces.
 const pale=()=>[184,192,185];sheet('trim',{nu:14,nv:10,weigh,color:pale,flip:false,f:(u,v)=>{const a=(u-.5)*2,w=.023*(1-.25*v*v),y=mix(.088,.152,v),z=mix(.072,.037,v);return tr(a*w,y-.010*a*a-.004*v*abs(a)**3,z-.010*a*a+.004)}});sheet('trim',{nu:14,nv:10,weigh,color:pale,flip:true,f:(u,v)=>{const a=(u-.5)*2,w=.023*(1-.25*v*v),y=mix(.088,.152,v),z=mix(.072,.037,v);return tr(a*w,y-.010*a*a-.004*v*abs(a)**3,z-.010*a*a-.004)}});
 for(let i=0;i<6;i++){const l=.052+i*.0125,h=top(l)+.0016,w=.0165-.0006*i,row=[];for(let k=0;k<=6;k++){const x=k/6*2-1;row.push(tr(x*w,h+.0022-.0062*x*x,l+(i%2?1:-1)*x*.003))}tube('trim',row,.0020,{sides:5,weigh,color:()=>[226,231,226]})}
 const kn=tr(0,top(.052)+.006,.050);for(const k of [1,-1]){tube('trim',[kn,tr(k*.012,top(.05)+.013,.052),tr(k*.024,top(.05)+.008,.058),tr(k*.022,top(.05)+.000,.064),tr(k*.010,top(.055)+.004,.058),kn].map(p=>p.clone()),.0016,{sides:5,weigh,color:()=>[230,235,230]});tube('trim',[kn,tr(k*.010,top(.06)+.006,.064),tr(k*.018,top(.07)+.0035,.078),tr(k*.023,top(.08)-.004,.086)],.0015,{sides:5,weigh,color:()=>[230,235,230]})}
 solid('trim',new T.SphereGeometry(.0034,8,6),new T.Matrix4().makeTranslation(kn.x,kn.y,kn.z),{weigh,color:()=>[226,231,226]});
}
const out=await K.glb({joints:names.slice()});return {bytes:out,count:Object.fromEntries(Object.values(mats).map(m=>[m.name,[m.pos.length/3,m.ix.length/3]]))}}
