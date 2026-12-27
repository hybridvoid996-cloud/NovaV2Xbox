import * as T from "/vendor/three/three.module.min.js";
import { tagParts } from "./wear.mjs?v=1";

// One shared mesh per shape. Each beam carries a strip of grain along its
// long axis, with narrow chamfers that catch the light on both faces.
export function timberFactory(width, height, corners, roofHeight, cornerCut) {
  const cache = new Map(), half=width/2;
  const V=T.Vector3;
  return function timber(type,mask){
    const key=type+":"+[...mask].sort().join("");
    if(cache.has(key)) return cache.get(key);
    const positions=[], normals=[], uv=[], phases=[], indices=[], starts=[];
    let serial=0, dropping=false;
    // Strips 0 to 3 are pale, 4 to 7 honey and 8 to 11 dark, weathered boards.
    const mixed=[0,2,1,0,1,2,0,0,1,0,2,1];
    function beam(a,b,w,d,face,phase,tone=mixed[serial%12]){
      const axis=b.clone().sub(a);
      const length=axis.length();
      if(length<.025) return;
      starts.push([positions.length/3,dropping]);
      axis.normalize();
      const across=new V().crossVectors(face,axis).normalize();
      const out=new V().crossVectors(axis,across);
      const u=w/2,v=d/2,r=Math.min(.016,u*.32,v*.35);
      const ring=[[-u+r,-v],[u-r,-v],[u,-v+r],[u,v-r],
        [u-r,v],[-u+r,v],[-u,v-r],[-u,-v+r]];
      const strip=tone*4+(serial++*3)%4;
      const start=.05+.21*(1+Math.sin(serial*47))*(1-Math.min(1,length/4));
      const end=Math.min(.965,start+.9*length/4);
      function vertex(origin,i,n,t){
        const [x,y]=ring[i];
        positions.push(origin.x+across.x*x+out.x*y,origin.y+across.y*x+out.y*y,origin.z+across.z*x+out.z*y);
        normals.push(n.x,n.y,n.z);
        uv.push((strip+.48+.4*(Math.abs(n.dot(across))>.9?y/v:x/u))/12,t);
        phases.push(phase);
      }
      for(let i=0;i<8;i++){
        const j=(i+1)%8,k=positions.length/3;
        const n=across.clone().multiplyScalar(ring[j][1]-ring[i][1])
          .addScaledVector(out,ring[i][0]-ring[j][0]).normalize();
        vertex(a,i,n,start);vertex(a,j,n,start);
        vertex(b,i,n,end);vertex(b,j,n,end);
        indices.push(k,k+1,k+2,k+2,k+1,k+3);
      }
      for(const endCap of [false,true]){
        const k=positions.length/3, n=axis.clone().multiplyScalar(endCap?1:-1);
        for(let i=0;i<8;i++) vertex(endCap?b:a,i,n,start+.02+ring[i][1]*.12);
        for(let i=1;i<7;i++) indices.push(k,k+i+(endCap?0:1),k+i+(endCap?1:0));
      }
    }

    // Merge adjacent occupied cells before cutting boards, so grain never
    // restarts at a tile boundary inside a solid part of the wall.
    function spans(count,occupied,emit){
      let i=0;
      while(i<count){
        if(!occupied(i)){i++;continue;}
        const start=i++;
        while(i<count && occupied(i)) i++;
        emit(start,i);
      }
    }
    const front=new V(0,0,1),up=new V(0,1,0);
    const widths=[.24,.16,.21,.17,.22], tones=[1,0,2,0,1, 0,2,2,1,0, 0,1,2,1,0];
    function wall(){
      const corner=cornerCut(mask), dx=width/3,dy=height/3;
      const solid=(x,y)=>x>=0&&x<3&&y>=0&&y<3&&!mask.has(x+y*3);
      function stick(x,y,X,Y,w=.14,z=0,phase=0,depth=.145,tone=0){
        beam(new V(x,y,z),new V(X,Y,z),w,depth,front,phase,tone);
      }
      function brace(x,y,X,Y){
        // Both sides are visible from inside a box.
        dropping=true;
        for(const z of [-.082,.082]) stick(x,y,X,Y,.125,z,.84,.055,2);
        dropping=false;
      }
      // Short bands and a rope tie the loose boards together.
      function band(x,y,w,tone=2,tilt=0){
        dropping=true;
        for(const z of [-.079,.079]) for(const k of [-.034,.034]) stick(x-w/2,y+k-tilt,x+w/2,y+k+tilt,.06,z,.9,.045,tone);
        dropping=false;
      }
      if(corner){
        const side=corner.side;
        // The wide edge is the sill on an upper cut and the header on a lower cut.
        const dir=corner.upper?1:-1, base=corner.upper?0:height;
        const reach=corner.widthAt(height-base);
        const bend=base+dir*height*reach/width;
        const start=base+dir*.075, end=height-start;
        const tip=side*(reach-half);
        // Fit the ends of the uprights and the brace to the same sloped
        // rail, including the lean of each board and both mirror images.
        const railY=x=>bend+(end-bend)*Math.min(1,(half-side*x-.05)/(width-reach-.05));
        stick(-side*half,start,side*half,start,.15,0,0,.175);
        stick(-side*(half-.065),start,-side*(half-.065),end,.13);
        stick(side*(half-.055),start,side*(half-.055),bend,.11);
        stick(side*(half-.05),bend,tip,end,.16,0,.06,.19);
        stick(-side*half,end,tip,end,.15,0,0,.166);
        for(let i=1;i<13;i++){
          const t=i/13, x=side*(half-width*t);
          const joint=x+side*.028*Math.sin(i*7);
          stick(x,start,joint,railY(joint),.284+.012*Math.cos(i*4),0,
            .12+.68*((i*5)%13)/13,.104,mixed[(i*5)%12]);
        }
        const join=-side*.23;
        brace(-side*(half-.07),base+dir*height*.12,join,railY(join)-dir*.067);
        return;
      }
      for(let col=0;col<3;col++){
        spans(3,row=>solid(col,row),(start,end)=>{
          // Boards of every width, some a little short, with thin gaps between.
          let left=start===end?0:-half+col*dx;
          for(let j=0;j<5;j++){
            const i=col*5+j,w=widths[(i*4+col)%5]*dx,x=left+w/2;
            left+=w;
            const lean=.02*Math.sin(3.73*i+.7), short=.03+.05*Math.abs(Math.sin(i*2.3));
            stick(x-lean,start*dy+short*.6,x+lean,end*dy-short,
              w-.01-.012*Math.abs(Math.sin(i*5.2)),.022*Math.sin(i*2.9),.1+.67*((i*7)%15)/15,.095+.02*Math.sin(i*4.1),tones[i]);
          }
        });
      }
      for(let i=0;i<=3;i++){
        spans(3,x=>solid(x,i-1)!==solid(x,i),(a,b)=>{
          const y=i*dy+(solid(a,i)?.068:-.068);
          stick(a*dx-half,y,b*dx-half,y,i===3?.17:.136,0,.025,.2);
        });
        spans(3,y=>solid(i-1,y)!==solid(i,y),(a,b)=>{
          const x=i*dx-half+(solid(i,a)?.064:-.064);
          if(i>0&&i<3||mask.size) stick(x,a*dy,x,b*dy,.12,0,0,.165,1);
        });
      }
      if(!mask.size){
        brace(-1.42,1.12,1.84,.66);
        band(-.86,2.55,.62);band(-.02,1.72,.44,0);band(1.3,1.42,.6);band(-1.2,.8,.5,0,.01);
        // A rope looped over the top beam.
        for(const z of [-.112,.112]) for(let k=0;k<3;k++)
          stick(.36+k*.05,height-.19,.52+k*.05,height+.01,.045,z,.93,.05,2);
      }else{
        for(let row=0;row<3;row++) spans(3,x=>solid(x,row),(a,b)=>{
          if(b-a>1) brace(a*dx-half+.09,row*dy+.11,b*dx-half-.09,(row+1)*dy-.11);
        });
      }
    }
    function platform(ramp){
      const slope=ramp?height/width:0;
      const face=new V(0,1,-slope).normalize();
      const point=(x,z)=>new V(x,(z+half)*slope,z).addScaledVector(face,-.069);
      const rows=ramp?16:14;
      const solid=(x,z)=>x>=0&&x<2&&z>=0&&z<2&&!mask.has(x+2*z);
      for(let i=0;i<rows;i++){
        const z=(i+.5)*width/rows-half, row=Math.floor(i*2/rows);
        spans(2,x=>solid(x,row),(a,b)=>{
          beam(point(a*half-half,z),point(b*half-half,z),
            width/rows*Math.hypot(1,slope)*(ramp?.89:.96),.12,face,.09+.86*i/rows);
        });
      }
      for(let i=0;i<=2;i++){
        spans(2,z=>solid(i-1,z)!==solid(i,z),(a,b)=>{
          const x=i*half-half+(solid(i,a)?.055:-.055);
          beam(point(x,a*half-half),point(x,b*half-half),.113,.151,face,0);
        });
      }
    }
    function cone(){
      const apex=new V(0,height/2,0);
      const tips=corners.map(([x,z])=>new V(x*half,roofHeight(mask,x,z),z*half));
      for(let i=0;i<4;i++){
        const a=tips[i],b=tips[(i+1)%4];
        const n=a.clone().sub(apex).cross(b.clone().sub(apex)).normalize();
        if(n.y<0)n.negate();
        for(let j=0;j<9;j++){
          const t=(j+.5)/9;
          const A=apex.clone().lerp(a,t).addScaledVector(n,-.05);
          const B=apex.clone().lerp(b,t).addScaledVector(n,-.05);
          const span=a.clone().sub(apex).cross(b.clone().sub(apex)).length()/a.distanceTo(b);
          beam(A,B,span*.105,.094,n,.1+.82*(1-t));
        }
        beam(a,b,.13,.135,up,0);
        beam(a,apex,.145,.149,up,.035);
      }
    }
    if(type===0) wall();
    else if(type===3) cone();
    else platform(type===2);
    const g=new T.BufferGeometry();
    g.setIndex(indices);
    for(const [name,data,size] of [["position",positions,3],["normal",normals,3],["uv",uv,2],["boardPhase",phases,1]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,size));
    tagParts(g,starts);
    g.computeBoundingSphere();
    cache.set(key,g);
    return g;
  };
}
