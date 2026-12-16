export const finishes=[
 ["Original","#7685a2","#3e506c","#26354b"],
 ["Solar flare","#fe4322","#ffd032","#471336"],
 ["Glacier","#04aedf","#ccffff","#13296b"],
 ["Voltage","#9835e8","#ff71ce","#241645"],
 ["Circuit","#11ac81","#ceff36","#03273b"],
 ["Gold rush","#cc8021","#ffec93","#221822"]
];
const original=new WeakMap();
export function paint(shape,id){
 const index=finishes[id]?Number(id):0;
 if(shape.userData.finish===index)return;
 shape.userData.finish=index;
 for(const part of shape.children){
   if(!original.has(part))original.set(part,part.material);
   const base=original.get(part);
   if(part.material!==base)part.material.dispose();
   part.material=base;
   if(!index)continue;
   const material=part.material=base.clone();
   const colors=finishes[index].slice(1).map(hex=>"vec3("+[1,3,5].map(i=>Math.pow(parseInt(hex.slice(i,i+2),16)/255,2.2).toFixed(4)).join(",")+")");
   material.customProgramCacheKey=()=>"royale"+index;
   material.onBeforeCompile=s=>{
     s.vertexShader="varying vec3 wrapPoint;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nwrapPoint=position;");
     s.fragmentShader="varying vec3 wrapPoint;\n"+s.fragmentShader.replace("#include <map_fragment>",`
       #include <map_fragment>
       float band=fract(6.0*wrapPoint.z+3.0*wrapPoint.y+abs(wrapPoint.x)*4.0);
       vec3 dye=mix(${colors[0]},${colors[1]},smoothstep(0.0,0.7,band));
       dye=mix(dye,${colors[2]},smoothstep(.7,.73,band));
       diffuseColor.rgb=dye*(.38+min(1.0,length(diffuseColor.rgb)*1.4));
     `);
   };
   material.emissive.setScalar(.065);
 }
}
