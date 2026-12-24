// Galehart, an original Nova outfit. tools/skin-forge/galehart.mjs builds the
// mesh; this paints the steel, the copper rims and the lightning in the cracks.
import * as T from "/vendor/three/three.module.min.js";
import { dress, room } from "./blackout.mjs?v=2";

export const clock = { value: 0 }, tick = () => { clock.value = performance.now() / 1000; };
export const lib = `float gh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float gn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),
mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float crackAt(vec3 p){vec3 q=p*17.+2.2*vec3(gn(p*21.),gn(p*21.+9.),gn(p*21.+4.));vec3 c=floor(q);float a=9.,b=9.;
for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){vec3 o=c+vec3(i,j,k);vec3 r=o+vec3(gh(o),gh(o+7.),gh(o+13.))-q;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}
return sqrt(b)-sqrt(a);}
float boltLine(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
// Now and then the storm inside flares.
float flare(float t){float b=floor(t*1.6);return step(.62,gh(vec3(b,3.,1.)))*exp(-fract(t*1.6)*5.)*(.6+.4*sin(t*70.));}`;
const face = `
{vec2 q=vec2(abs(vSpot.x),vSpot.y);float front=smoothstep(.02,.05,vSpot.z);
float eye=max(abs(q.y-(1.598+q.x*.30))-(.0125-q.x*.06),max(.012-q.x,q.x-.078));
float scar=min(boltLine(vSpot.xy,vec2(.040,1.606),vec2(.052,1.566)),min(boltLine(vSpot.xy,vec2(.052,1.566),vec2(.034,1.556)),boltLine(vSpot.xy,vec2(.034,1.556),vec2(.048,1.512))))-.0032;
float line=min(eye,scar);slitLine=line;slit=smoothstep(.0012,-.0008,line)*front;socket=smoothstep(.009,.001,line)*front;
float vents=max(abs(q.x-.030)-.018,abs(fract((q.y-1.492)*62.)-.5)/62.-.0032);vents=max(vents,max(1.492-q.y,q.y-1.538));socket=max(socket,smoothstep(.001,-.0005,vents)*front*step(vSpot.x,.0));}`;

function forge(material) {
  const kind = material.name, m = material;
  if (m.userData.stormy) return m;
  m.userData.stormy = true;
  m.envMap = room();
  m.envMapIntensity = { plate: 0.85, helm: 0.95, suit: 0.14, cape: 0.08 }[kind];
  m.onBeforeCompile = (shader) => {
    shader.uniforms.stormTime = clock;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;varying vec2 vPlate;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvSpot=position;vPlate=${kind === "suit" ? "vec2(1.,0.)" : "uv"};`);
    const plate = kind === "plate" || kind === "helm";
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vSpot;varying vec2 vPlate;uniform float stormTime;\n${lib}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
float t=stormTime,rim=0.,groove=0.,slit=0.,slitLine=0.,socket=0.,open=0.,hot=0.,wear=0.,height=0.;
${plate ? `rim=1.-smoothstep(.0072,.0082,vPlate.x);groove=smoothstep(.0076,.0090,vPlate.x)*(1.-smoothstep(.0095,.0125,vPlate.x));
if(vPlate.y>.03){float e=crackAt(vSpot),w=.17*clamp(vPlate.y,0.,1.1)*(1.-rim);float thin=smoothstep(.035,.075,w);open=(1.-smoothstep(w*.55,w,e))*thin;hot=1.-smoothstep(0.,w*.62,e);height-=open*.0022;
diffuseColor.rgb*=1.-.35*(1.-smoothstep(w,w+.10,e))*clamp(vPlate.y,0.,1.)*thin;}
${kind === "helm" ? face : ""}
float grain=gn(vSpot*vec3(420.,60.,420.)),blot=gn(vSpot*24.);wear=smoothstep(.56,.80,gn(vSpot*vec3(210.,95.,210.))*.45+gn(vSpot*31.)*.3+blot*.25)*(1.-smoothstep(.009,.030,vPlate.x));
diffuseColor.rgb*=.84+.16*grain+.22*(blot-.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.47,.52),wear*.45);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.27,.10)*(.75+.5*blot),rim);
diffuseColor.rgb*=1.-.72*groove;diffuseColor.rgb*=1.-.93*max(open,socket);height+=rim*.0016-groove*.0008-socket*.0025;` : ""}
${kind === "suit" ? `if(vColor.r<vColor.b*1.2){vec2 h=vec2(vSpot.x+vSpot.z*.7,vSpot.y)*210.;h.x+=.5*mod(floor(h.y),2.);vec2 c=abs(fract(h)-.5);diffuseColor.rgb*=.62+.75*smoothstep(.5,.32,max(c.x,c.y));}` : ""}
${kind === "cape" ? `float rain=smoothstep(.93,1.,gn(vec3(vSpot.x*150.,vSpot.y*9.+t*2.6,2.)));diffuseColor.rgb*=.72+.5*gn(vSpot*vec3(60.,14.,60.));diffuseColor.rgb*=.85+.15*sin(vSpot.x*900.)*sin(vSpot.y*900.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.50,.27,.12),(1.-smoothstep(.0075,.0085,vPlate.x))*smoothstep(1.25,1.38,vSpot.y));` : ""}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+wear*.12-rim*.08+max(open,socket)*.4,.12,1.);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
vec3 g=sign(det)*(clamp(dFdx(height),-.002,.002)*r1+clamp(dFdy(height),-.002,.002)*r2);normal=normalize(abs(det)*normal-g*1.0);}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
{float pulse=.62+.38*sin(t*2.1-vSpot.y*7.+gn(vSpot*6.+t*.6)*5.),f=flare(t);vec3 violet=vec3(.50,.10,1.35),white=vec3(1.0,.72,1.6);
totalEmissiveRadiance+=diffuseColor.rgb*.10;
${plate ? `totalEmissiveRadiance+=mix(violet,white,hot*hot*(.35+.5*pulse))*open*(.6+.9*pulse+2.*f)*clamp(vPlate.y*1.6,0.,1.);
totalEmissiveRadiance+=violet*.07*vPlate.y*(1.-open)*(.5*pulse+1.6*f)*(1.-rim);` : ""}
${kind === "helm" ? "totalEmissiveRadiance+=mix(violet*1.3,white,smoothstep(.0012,-.0042,slitLine))*slit*(1.35+.35*pulse+1.4*f);" : ""}
${kind === "cape" ? "totalEmissiveRadiance+=violet*(rain*.5+.05)*vPlate.y*(.6+.4*pulse+f);" : ""}}`);
  };
  m.customProgramCacheKey = () => "galehart:" + kind;
  return m;
}
// template is the starter in its rest pose, model is the mesh from the forge.
export function galehart(template, model) {
  model.traverse((o) => { if (o.isMesh) forge(o.material); });
  const body = dress(template, model);
  body.traverse((o) => {
    if (!o.isSkinnedMesh || !o.material.userData.stormy) return;
    o.material.envMapIntensity = { plate: 0.85, helm: 0.95, suit: 0.14, cape: 0.08 }[o.material.name];
    o.onBeforeRender = tick;
  });
  return body;
}
