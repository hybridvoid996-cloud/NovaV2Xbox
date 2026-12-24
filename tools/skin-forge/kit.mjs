// Small modelling kit: parametric sheets, baked atlases, surface nets, GLB out.
import * as T from "/vendor/three/three.module.min.js";
export const V=T.Vector3,{sin,cos,abs,min,max,PI,sqrt,hypot,exp,pow,floor,sign,atan2}=Math;
export const clamp=(x,a=0,b=1)=>min(b,max(a,x)),mix=(a,b,t)=>a+(b-a)*t,smooth=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const curve=(...k)=>x=>{if(x<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(x<=k[i][0]){const a=k[max(0,i-2)],b=k[i-1],c=k[i],d=k[min(k.length-1,i+1)],h=c[0]-b[0],t=(x-b[0])/h,m=(c[1]-a[1])/(c[0]-a[0])*h,n=(d[1]-b[1])/(d[0]-b[0])*h,q=t*t,r=q*t;return (2*r-3*q+1)*b[1]+(r-2*q+t)*m+(3*q-2*r)*c[1]+(r-q)*n}return k.at(-1)[1]};
const H=(x,y,z)=>{let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,2147483647)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295};
export const noise=(x,y=0,z=0)=>{const a=floor(x),b=floor(y),c=floor(z);x-=a;y-=b;z-=c;const u=x*x*(3-2*x),v=y*y*(3-2*y),w=z*z*(3-2*z),l=mix;return l(l(l(H(a,b,c),H(a+1,b,c),u),l(H(a,b+1,c),H(a+1,b+1,c),u),v),l(l(H(a,b,c+1),H(a+1,b,c+1),u),l(H(a,b+1,c+1),H(a+1,b+1,c+1),u),v),w)*2-1};
export const fbm=(x,y,z,o=4)=>{let s=0,a=.5;for(;o--;){s+=a*noise(x,y,z);x=x*2.03+7;y=y*2.03+3;z=z*2.03+5;a*=.5}return s};
export const hex=h=>[h>>16&255,h>>8&255,h&255];
export const shade=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
export const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
export const names=[];const idx=n=>{let i=names.indexOf(n);if(i<0)i=names.push(n)-1;return i};
export const mats={};
export function material(name,o){mats[name]={name,pos:[],nor:[],uv:[],col:[],jo:[],we:[],ix:[],...o};if(o.size){const n=o.size;mats[name].c=new Uint8ClampedArray(n*n*4).fill(255);mats[name].n=new Uint8ClampedArray(n*n*4).fill(255);for(let i=0;i<n*n;i++){mats[name].n[i*4]=mats[name].n[i*4+1]=128;mats[name].c[i*4]=mats[name].c[i*4+1]=mats[name].c[i*4+2]=20}}return mats[name]}
function vert(m,p,n,uv,c,w){m.pos.push(p.x,p.y,p.z);m.nor.push(n.x,n.y,n.z);m.uv.push(uv?uv[0]:0,uv?uv[1]:0);m.col.push(...(c||[255,255,255]),255);w=w.filter(q=>q[1]>.004).sort((a,b)=>b[1]-a[1]).slice(0,4);const s=w.reduce((a,b)=>a+b[1],0)||1;let left=255;for(let i=0;i<4;i++){const q=w[i];let k=q?(i===w.length-1?left:Math.round(q[1]/s*255)):0;k=min(k,left);left-=k;m.jo.push(q?idx(q[0]):0);m.we.push(k)}return m.pos.length/3-1}
// f(u,v) gives a point. rect is [x,y,w,h] in atlas units, paint(u,v,p) -> {c,h}.
export function sheet(mat,{nu,nv,f,rect,paint,weigh,flip=false,closed=false,us,vs,tile=[1,1],color,bake=true}){
  const m=mats[mat],U=us||Array.from({length:nu+1},(_,i)=>i/nu),W=vs||Array.from({length:nv+1},(_,i)=>i/nv);nu=U.length-1;nv=W.length-1;
  const G0=m.size?4/m.size:0,e=1e-3,a=new V,b=new V,at=[],g=(u,v)=>f(closed?(u%1+1)%1:clamp(u),clamp(v));
  for(const v of W)for(const u of U){const p=g(u,v).clone();a.subVectors(g(closed?u+e:min(1,u+e),v).clone(),g(closed?u-e:max(0,u-e),v).clone());b.subVectors(g(u,min(1,v+e)).clone(),g(u,max(0,v-e)).clone());let n=new V().crossVectors(a,b);if(n.lengthSq()<1e-16){const v2=v<.5?v+.01:v-.01;a.subVectors(g(closed?u+e:min(1,u+e),v2).clone(),g(closed?u-e:max(0,u-e),v2).clone());b.subVectors(g(u,v2+e).clone(),g(u,v2-e).clone());n.crossVectors(a,b)}n.normalize();if(flip)n.negate();
    at.push(vert(m,p,n,rect&&[rect[0]+G0+(rect[2]-2*G0)*u*tile[0],rect[1]+G0+(rect[3]-2*G0)*v*tile[1]],color&&color(u,v,p),weigh(p,u,v)))}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const o=j*(nu+1)+i,q=[at[o],at[o+1],at[o+nu+1],at[o+nu+2]];flip?m.ix.push(q[0],q[2],q[1],q[1],q[2],q[3]):m.ix.push(q[0],q[1],q[2],q[1],q[3],q[2])}
  if(!rect||!paint||!bake)return;
  const N=m.size,x0=Math.round(rect[0]*N),y0=Math.round(rect[1]*N),w=Math.round(rect[2]*N),h=Math.round(rect[3]*N),G=40,grid=[];
  for(let j=0;j<=G;j++)for(let i=0;i<=G;i++)grid.push(g(i/G,j/G).clone());
  const P=new V,hs=new Float32Array((w+2)*(h+2)),px=new V,qx=new V;
  const su=new Float32Array(G*G),sv=new Float32Array(G*G);for(let j=0;j<G;j++)for(let i=0;i<G;i++){const o=j*(G+1)+i;su[j*G+i]=max(1e-4,px.subVectors(grid[o+1],grid[o]).length()*G);sv[j*G+i]=max(1e-4,px.subVectors(grid[o+G+1],grid[o]).length()*G)}
  for(let j=-1;j<=h;j++)for(let i=-1;i<=w;i++){const u=clamp((i+.5-4)/(w-8)),v=clamp((j+.5-4)/(h-8)),gi=min(G-1,floor(u*G)),gj=min(G-1,floor(v*G)),fu=u*G-gi,fv=v*G-gj,o=gj*(G+1)+gi;
    P.lerpVectors(grid[o],grid[o+1],fu);px.lerpVectors(grid[o+G+1],grid[o+G+2],fu);P.lerp(px,fv);
    const s=paint(u,v,P);hs[(j+1)*(w+2)+i+1]=s.h||0;if(i>=0&&j>=0&&i<w&&j<h){const k=((y0+j)*N+x0+i)*4;m.c[k]=s.c[0];m.c[k+1]=s.c[1];m.c[k+2]=s.c[2]}}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(j+1)*(w+2)+i+1,c=min(G-1,floor((i+.5)/w*G))+min(G-1,floor((j+.5)/h*G))*G;let x=-(hs[o+1]-hs[o-1])*.5*w/su[c],y=-(hs[o+w+2]-hs[o-w-2])*.5*h/sv[c];const l=1/sqrt(x*x+y*y+1),k=((y0+j)*N+x0+i)*4;m.n[k]=128+127*x*l;m.n[k+1]=128-127*y*l;m.n[k+2]=128+127*l}
}
// Closed or open tube along points, for zips, laces, chain links.
export function tube(mat,pts,r,{sides=6,closed=false,weigh,color,rect,flat=1,up}){
  const c=new T.CatmullRomCurve3(pts,closed,'centripetal'),n=closed?pts.length*3:(pts.length-1)*3,fr=c.computeFrenetFrames(n,closed),p=new V;
  const P=Array.from({length:n+1},(_,i)=>c.getPointAt(closed&&i===n?0:i/n));
  sheet(mat,{nu:sides,nv:n,closed:true,rect,bake:false,weigh,color,f:(u,v)=>{const k=v*n,i=min(n-1,floor(k)),t=k-i,a=u*2*PI;p.lerpVectors(P[i],P[i+1],t);const N=fr.normals[i].clone().lerp(fr.normals[i+1],t),B=fr.binormals[i].clone().lerp(fr.binormals[i+1],t);const R=typeof r==='function'?r(v):r;return p.clone().addScaledVector(N,cos(a)*R).addScaledVector(B,sin(a)*R*flat)}});
}
export function solid(mat,geo,matrix,{weigh,color}){geo=geo.index?geo:geo;const m=mats[mat],P=geo.attributes.position,Nn=geo.attributes.normal,nm=new T.Matrix3().getNormalMatrix(matrix),o=m.pos.length/3,c=Array.isArray(color)?()=>color:color||(()=>[255,255,255]);
  for(let i=0;i<P.count;i++){const p=new V().fromBufferAttribute(P,i),l=p.clone();p.applyMatrix4(matrix);const n=new V().fromBufferAttribute(Nn,i).applyMatrix3(nm).normalize();vert(m,p,n,geo.attributes.uv&&m.data?[geo.attributes.uv.getX(i),geo.attributes.uv.getY(i)]:null,c(l,n),weigh(p))}
  if(geo.index)for(const i of geo.index.array)m.ix.push(o+i);else for(let i=0;i<P.count;i++)m.ix.push(o+i)}
// Surface nets over a distance function, normals from its gradient.
export function net(mat,box,step,sdf,{uv,weigh,color}){
  const m=mats[mat],n=['x','y','z'].map(k=>Math.ceil((box.max[k]-box.min[k])/step)+1),[X,Y,Z]=n,F=new Float32Array(X*Y*Z),p=new V;
  for(let k=0,o=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)F[o++]=sdf(p.set(box.min.x+i*step,box.min.y+j*step,box.min.z+k*step));
  const id=new Int32Array(X*Y*Z).fill(-1),off=[0,1,X,X+1,X*Y,X*Y+1,X*Y+X,X*Y+X+1],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){const o=i+j*X+k*X*Y;let c=0,sx=0,sy=0,sz=0;for(const [a,b] of E){const A=F[o+off[a]],B=F[o+off[b]];if(A<0===B<0)continue;const t=A/(A-B);c++;sx+=mix(a&1,b&1,t);sy+=mix(a>>1&1,b>>1&1,t);sz+=mix(a>>2,b>>2,t)}if(!c)continue;
    const q=new V(box.min.x+(i+sx/c)*step,box.min.y+(j+sy/c)*step,box.min.z+(k+sz/c)*step),e=step*.5,g=()=>new V(sdf(p.set(q.x+e,q.y,q.z))-sdf(p.set(q.x-e,q.y,q.z)),sdf(p.set(q.x,q.y+e,q.z))-sdf(p.set(q.x,q.y-e,q.z)),sdf(p.set(q.x,q.y,q.z+e))-sdf(p.set(q.x,q.y,q.z-e))).normalize();const nn=g();q.addScaledVector(nn,-sdf(p.copy(q)));id[o]=vert(m,q,nn,uv&&uv(q,nn),color&&color(q,nn),weigh(q))}
  const D=[1,X,X*Y];for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const o=i+j*X+k*X*Y;for(let d=0;d<3;d++){const A=F[o]<0,B=F[o+D[d]]<0;if(A===B)continue;const a=D[(d+1)%3],b=D[(d+2)%3],q=[id[o],id[o-a],id[o-a-b],id[o-b]];if(q.some(x=>x<0))continue;A?m.ix.push(q[0],q[1],q[2],q[0],q[2],q[3]):m.ix.push(q[0],q[2],q[1],q[0],q[3],q[2])}}
}
export async function glb(extra){
  const chunks=[];let len=0;const views=[],acc=[],J={asset:{version:"2.0",generator:"Nova skin forge"},extensionsUsed:["KHR_mesh_quantization"],extensionsRequired:["KHR_mesh_quantization"],scene:0,scenes:[{nodes:[0]}],nodes:[{name:"body",children:[],extras:extra}],meshes:[],materials:[],textures:[],images:[],samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],accessors:acc,bufferViews:views,buffers:[{}],extras:{}};
  const put=(a,o={})=>{const b=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);views.push({buffer:0,byteOffset:len,byteLength:b.length,...o});chunks.push(b);len+=b.length;const pad=-len&3;if(pad){chunks.push(new Uint8Array(pad));len+=pad}return views.length-1};
  const img=async(d,n,type,q)=>{const c=new OffscreenCanvas(n,n);c.getContext('2d').putImageData(new ImageData(d,n,n),0,0);const b=new Uint8Array(await(await c.convertToBlob({type,quality:q})).arrayBuffer());J.images.push({bufferView:put(b),mimeType:type});J.textures.push({source:J.images.length-1,sampler:0});return J.textures.length-1};
  for(const m of Object.values(mats)){if(!m.ix.length)continue;const n=m.pos.length/3,nor=new Int8Array(n*4);for(let i=0;i<n;i++)for(let k=0;k<3;k++)nor[i*4+k]=Math.round(clamp(m.nor[i*3+k],-1,1)*127);
    const lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<n*3;i++){lo[i%3]=min(lo[i%3],m.pos[i]);hi[i%3]=max(hi[i%3],m.pos[i])}
    const A=(v,componentType,type,o={},vo={})=>{acc.push({bufferView:put(v,vo),componentType,count:o.count??n,type,...o});return acc.length-1};
    const at={POSITION:A(new Float32Array(m.pos),5126,'VEC3',{min:lo.map(Math.fround),max:hi.map(Math.fround)},{target:34962}),NORMAL:A(nor,5120,'VEC3',{normalized:true},{target:34962,byteStride:4}),JOINTS_0:A(new Uint8Array(m.jo),5121,'VEC4',{},{target:34962}),WEIGHTS_0:A(new Uint8Array(m.we),5121,'VEC4',{normalized:true},{target:34962})};
    if(m.size||m.data)at.TEXCOORD_0=A(new Float32Array(m.uv),5126,'VEC2',{},{target:34962});if(!m.size){const c=new Uint8Array(m.col.length);for(let i=0;i<c.length;i++)c[i]=i%4===3?255:pow(m.col[i]/255,2.2)*255+.5;at.COLOR_0=A(c,5121,'VEC4',{normalized:true},{target:34962})}
    const ix=A(new Uint32Array(m.ix),5125,'SCALAR',{count:m.ix.length},{target:34963});
    const M={name:m.name,doubleSided:!!m.two,pbrMetallicRoughness:{metallicFactor:m.metal||0,roughnessFactor:m.rough}};if(m.size){M.pbrMetallicRoughness.baseColorTexture={index:await img(m.c,m.size,'image/webp',.9)};if(!m.plain)M.normalTexture={index:await img(m.n,m.size,'image/webp',.92)}}
    J.materials.push(M);J.meshes.push({name:m.name,primitives:[{attributes:at,indices:ix,material:J.materials.length-1}]});J.nodes.push({name:m.name,mesh:J.meshes.length-1});J.nodes[0].children.push(J.nodes.length-1)}
  J.buffers[0].byteLength=len;let js=new TextEncoder().encode(JSON.stringify(J));const jp=-js.length&3,out=new Uint8Array(12+8+js.length+jp+8+len),d=new DataView(out.buffer);d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,out.length,true);d.setUint32(12,js.length+jp,true);d.setUint32(16,0x4e4f534a,true);out.fill(32,20,20+js.length+jp);out.set(js,20);let o=20+js.length+jp;d.setUint32(o,len,true);d.setUint32(o+4,0x4e4942,true);o+=8;for(const c of chunks){out.set(c,o);o+=c.length}return out}
