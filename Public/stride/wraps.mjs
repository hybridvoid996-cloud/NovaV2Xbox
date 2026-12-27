import {axeStyles} from "./axe-styles.mjs?v=1";
import {wrapIds as passIds} from "./pass.mjs?v=2";
import {wrapList,noise} from "./shop-drop.mjs?v=1";
import {seasonWraps} from "./season.mjs?v=1";
import {noiseCode} from "./champion.mjs?v=5";
export const finishes=[
 ["Original","#7685a2","#3e506c","#26354b"],
 ["Solar flare","#fe4322","#ffd032","#471336"],
 ["Glacier","#04aedf","#ccffff","#13296b"],
 ["Voltage","#9835e8","#ff71ce","#241645"],
 ["Circuit","#11ac81","#ceff36","#03273b"],
 ["Gold rush","#cc8021","#ffec93","#221822"]
];
export const standardCount=finishes.length;
const styles=["galaxy","inferno","frost","toxic","gold","shadow","rainbow"].map(key=>axeStyles["champion-axe-"+key]);
for(const style of styles)finishes.push([style.name,style.sparks[0],style.sparks[1],style.halo[0]]);
// The first pass wraps, the ones from the shop, then the rest of the pass. Guns save a wrap by its number, so
// new ones only go at the end. Each paints its own pattern: p is the spot on the gun.
const firstPass=finishes.length,wrapIds=[...passIds,...wrapList.map(w=>w.id),...seasonWraps.map(w=>w.id)];
export const passWrap=i=>wrapIds[i-firstPass];
export const wrapNumber=id=>firstPass+wrapIds.indexOf(id);
const patterns=[
 ["Test Card","#19c7c7","#f0d21e","#20243c",`float u=fract(p.z*2.6+.1)*7.;vec3 c=u<1.?vec3(.78):u<2.?vec3(.80,.66,.03):u<3.?vec3(.02,.58,.62):u<4.?vec3(.04,.50,.07):u<5.?vec3(.62,.03,.52):u<6.?vec3(.70,.04,.03):vec3(.03,.06,.62);dye=mix(vec3(.02,.022,.04),c,step(.16,fract(p.y*7.+.3)));`],
 ["Jailbird","#f2efe8","#14141c","#ce362c",`float s=smoothstep(-.06,.06,sin((p.z*1.0+p.y*.55)*58.));dye=mix(vec3(.012,.012,.018),vec3(.84,.82,.76),s);`],
 ["Bubble Pop","#3cd6c4","#c9fff5","#1c78be",`vec2 g=vec2(p.z*15.,p.y*15.-time*.45);vec2 k=floor(g);float r=fract(sin(dot(k,vec2(12.98,78.23)))*43758.5);vec2 o=fract(g)-.5-(r-.5)*.3;float l=length(o),z=.16+.24*r;dye=mix(vec3(.02,.20,.42),vec3(.03,.62,.52),.5+.5*sin(p.z*7.+p.y*9.+time*.8));dye=mix(dye,vec3(.55,1.,.92),(1.-smoothstep(.02,.06,abs(l-z)))*.9+step(l,z)*.16);shine=.22;`],
 ["Vault Gold","#ecb03a","#fff0b0","#6e3a0a",`float a=.5+.5*sin(p.z*20.+p.y*14.),q=pow(max(0.,sin(p.z*6.-p.y*5.-time*1.7)),14.);dye=mix(vec3(.72,.30,.015),vec3(1.,.62,.06),a);dye=mix(dye,vec3(.40,.13,.01),smoothstep(.985,.995,abs(sin(p.z*30.))));dye+=vec3(1.,.75,.3)*q*.8;shine=.24+q*.5;`]
];
for(const {name,colors,code} of [...wrapList,...seasonWraps])patterns.push([name,...colors,code]);
for(const [name,a,b,c] of patterns)finishes.push([name,a,b,c]);
const clock={get value(){return performance.now()*.001}};
function animatedFinish(shader,style){
  shader.uniforms.time=clock;
  shader.fragmentShader="uniform float time;\n"+noiseCode+shader.fragmentShader.replace("#include <emissivemap_fragment>",`
    #include <emissivemap_fragment>
    {
      vec3 vSpot=wrapPoint;
      float facing=abs(dot(normal,normalize(vViewPosition)));
      float band=sin(vSpot.z*15.+vSpot.y*10.+time);
      float plate=1.-smoothstep(.04,.24,length(diffuseColor.rgb));
      float letter=pow(1.-facing,3.);
      vec3 sheen=mix(vec3(${style.ramp[3]}),vec3(${style.ramp[0]}),.4+.28*band+.26*letter);
      ${style.fx}
      vec3 pigment=pow(max(sheen,vec3(0.)),vec3(2.2));
      float detail=.3+.7*clamp(length(diffuseColor.rgb)*1.6,0.,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,pigment*detail,.89);
      totalEmissiveRadiance=pigment*(.16+.35*letter)*detail;
    }
  `);
}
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
   const style=styles[index-standardCount],pattern=patterns[index-firstPass]?.[4];
   material.customProgramCacheKey=()=>"royale"+index;
   material.onBeforeCompile=s=>{
     s.vertexShader="varying vec3 wrapPoint;\n"+s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nwrapPoint=position;");
     s.fragmentShader="varying vec3 wrapPoint;\n"+s.fragmentShader;
     if(style)return animatedFinish(s,style);
     if(pattern){
       s.uniforms.time=clock;
       s.fragmentShader="uniform float time;\n"+noise+s.fragmentShader.replace("#include <map_fragment>",`#include <map_fragment>
       vec3 p=wrapPoint,dye=vec3(0.);float shine=.06;{${pattern}}
       float worn=.55+min(.9,length(diffuseColor.rgb)*1.6);diffuseColor.rgb=dye*worn;vec3 lit=dye*shine*worn;`).replace("#include <emissivemap_fragment>","#include <emissivemap_fragment>\ntotalEmissiveRadiance+=lit;");
       return;
     }
     s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>",`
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
