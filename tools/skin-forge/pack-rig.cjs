// Slims a Sketchfab rig: node pack.cjs in.glb out.glb tex0.webp tex1.webp ...
const f=require('fs'),[,,inp,out,...tex]=process.argv,b=f.readFileSync(inp),n=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+n)),O=28+n;
const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],k=size[a.type],w=a.componentType===5123?2:4,st=v.byteStride||k*w,r=[];let p=O+(v.byteOffset||0)+(a.byteOffset||0);for(let q=0;q<a.count;q++,p+=st)for(let c=0;c<k;c++)r.push(a.componentType===5126?b.readFloatLE(p+c*4):w===2?b.readUInt16LE(p+c*2):b.readUInt32LE(p+c*4));return r};
const bufs=[],views=[],acc=[];let off=0;
const view=(buf,target)=>{while(off%4){bufs.push(Buffer.alloc(1));off++}views.push({buffer:0,byteOffset:off,byteLength:buf.length,...(target?{target}:{})});bufs.push(buf);off+=buf.length;return views.length-1};
const put=(arr,type,ct,target,extra={})=>{const T={5126:Float32Array,5125:Uint32Array,5123:Uint16Array,5121:Uint8Array}[ct],t=new T(arr);acc.push({bufferView:view(Buffer.from(t.buffer),target),componentType:ct,count:arr.length/size[type],type,...extra});return acc.length-1};
const sk=j.skins[0],used=new Set();
for(const m of j.meshes)for(const p of m.primitives){const a=read(p.attributes.JOINTS_0),w=read(p.attributes.WEIGHTS_0);a.forEach((x,i)=>{if(w[i]>.002)used.add(x)})}
const keep=sk.joints.map((id,i)=>i).filter(i=>used.has(i)||!/_end_/.test(j.nodes[sk.joints[i]].name)),slot=new Map(keep.map((x,i)=>[x,i]));
console.log('joints',keep.length,'vertices per mesh',j.meshes.map(m=>j.accessors[m.primitives[0].attributes.POSITION].count));
const inv=read(sk.inverseBindMatrices),drop=new Set(sk.joints.filter((_,i)=>!slot.has(i)));
for(const m of j.meshes)for(const p of m.primitives){const A=p.attributes,P=read(A.POSITION),J=read(A.JOINTS_0),W=read(A.WEIGHTS_0),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];P.forEach((x,i)=>{lo[i%3]=Math.min(lo[i%3],x);hi[i%3]=Math.max(hi[i%3],x)});
 const w8=[];for(let i=0;i<W.length;i+=4){const q=W.slice(i,i+4),s=q.reduce((a,c)=>a+c,0)||1,r=q.map(x=>Math.round(x/s*255));r[r.indexOf(Math.max(...r))]+=255-r.reduce((a,c)=>a+c,0);w8.push(...r)}
 p.attributes={POSITION:put(P,'VEC3',5126,34962,{min:lo.map(Math.fround),max:hi.map(Math.fround)}),NORMAL:put(read(A.NORMAL),'VEC3',5126,34962),TEXCOORD_0:put(read(A.TEXCOORD_0),'VEC2',5126,34962),JOINTS_0:put(J.map(x=>slot.get(x)??0),'VEC4',keep.length<256?5121:5123,34962),WEIGHTS_0:put(w8,'VEC4',5121,34962,{normalized:true})};
 p.indices=put(read(p.indices),'SCALAR',5123,34963)}
sk.inverseBindMatrices=put(keep.flatMap(i=>inv.slice(i*16,i*16+16)),'MAT4',5126);sk.joints=keep.map(i=>sk.joints[i]);
for(const x of j.nodes){if(x.children)x.children=x.children.filter(c=>!drop.has(c));if(x.children&&!x.children.length)delete x.children;x.name=x.name?.replace(/_\d+_\d+$/,'')}
j.images=tex.map(t=>({mimeType:'image/webp',bufferView:view(f.readFileSync(t))}));
j.textures=j.textures.map(t=>({sampler:t.sampler,extensions:{EXT_texture_webp:{source:t.source}}}));
j.extensionsUsed=j.extensionsRequired=['EXT_texture_webp'];delete j.animations;
while(off%4){bufs.push(Buffer.alloc(1));off++}
Object.assign(j,{accessors:acc,bufferViews:views,buffers:[{byteLength:off}]});
let s=Buffer.from(JSON.stringify(j));s=Buffer.concat([s,Buffer.alloc((4-s.length%4)%4,32)]);const h=Buffer.alloc(20),c=Buffer.alloc(8);
h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+s.length+off,8);h.writeUInt32LE(s.length,12);h.write('JSON',16);c.writeUInt32LE(off);c.write('BIN\0',4,'latin1');
f.writeFileSync(out,Buffer.concat([h,s,c,...bufs]));console.log(28+s.length+off);
