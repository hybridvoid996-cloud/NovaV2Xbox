// Nova's own outfits: Nightlap, Brinebell, Kilnfist and Mothilde. The meshes come
// from tools/skin-forge; this paints their surfaces and makes them glow. Every
// point carries two numbers in its UV, and what they mean depends on the surface.
import { dress, room } from "./blackout.mjs?v=2";
import { lib, clock, tick } from "./galehart.mjs?v=6";
import { heist, gilded } from "./heist.mjs?v=1";
import { recolours } from "./shop-drop.mjs?v=1";

// q: rest pose position, d: the two numbers, t: seconds. A look may change
// diffuseColor, glow, rough and height (metres). `move` bends the mesh.
const weave = "vec2 w=vec2(q.x+q.z*.7,q.y)*230.;vec2 c=abs(fract(w)-.5),fw=fwidth(w);diffuseColor.rgb*=mix(.68+.6*smoothstep(.5,.3,max(c.x,c.y)),1.05,smoothstep(.18,.5,max(fw.x,fw.y)));";
const line = "float ln(float x,float w){return smoothstep(w+.0012,w-.0004,abs(x));}";
const neon = "vec3 neon(float k){k=smoothstep(.15,.85,.5+.5*sin(k));vec3 v=vec3(.30,.05,.95);return k<.5?mix(vec3(.0,.62,.52),v,k*2.):mix(v,vec3(.95,.015,.40),k*2.-1.);}";
const looks = {
  ...heist,
  nightlap: {
    head: line + neon + `
float bit(vec2 p,int kind){p=floor(p);float x=abs(p.x),y=p.y;
if(kind==0)return step(2.,x)*step(x,6.)*step(abs(y-(x-4.)*.5),1.1);
if(kind==1)return step(2.,x)*step(x,6.)*step(abs(y),.1);
float s=mod(p.x+64.,8.);return step(abs(s-4.+abs(y)),.6)*step(abs(y),3.);}
float digits(vec2 p){p=floor(p);if(p.y<0.||p.y>4.)return 0.;float r=0.;
if(p.x>=0.&&p.x<3.)r=(p.x==1.&&p.y>0.&&p.y<4.)?0.:1.;
if(p.x>=4.&&p.x<7.)r=(p.y==4.||p.x==6.)?1.:0.;return r;}`,
    suit: { env: 0.12, frag: weave + "float s=ln(d.y,.0050)*step(.02,d.x);glow+=neon(q.y*7.-t*3.)*s*(.75+.5*sin(q.y*26.+t*7.));" },
    jacket: { env: 0.3, frag: `float crease=gn(q*vec3(40.,95.,40.));height+=crease*.0012;diffuseColor.rgb*=.86+.24*crease;
float ax0=abs(q.x),yoke=smoothstep(1.3440,1.3455,q.y+ax0*.05)*step(ax0,.33);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.67,.73)*(.86+.24*crease),yoke);float front=step(.03,q.z),back=step(q.z,-.05),ax=abs(q.x);
float s=ln(d.y,.005);s=max(s,front*step(ax,.125)*max(ln(q.y-1.275+ax*.62,.0052),ln(q.y-1.235+ax*.62,.0030)));
s=max(s,ln(d.x-.012,.0040));float zip=front*ln(q.x,.0022)*step(q.y,1.40);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35),zip*step(.5,fract(q.y*170.)));
vec2 n=(vec2(-q.x,q.y)-vec2(-.056,1.195))/.016;float led=digits(n)*back*step(.10,min(fract(n.x),fract(n.y)))*step(max(fract(n.x),fract(n.y)),.92);
glow+=neon(q.y*7.-t*3.+ax*4.)*(s*(.85+.35*sin(q.y*26.+t*7.))+led*1.05);` },
    shell: { env: 0.85, frag: `vec3 white=vec3(.66,.67,.73),black=vec3(.010,.010,.014),grey=vec3(.05,.055,.075);float g=0.,ax=abs(q.x);
if(d.x>3.5){float k=smoothstep(.019,.0205,d.y);diffuseColor.rgb=mix(diffuseColor.rgb,white,k);g=1.-smoothstep(.0290,.0300,q.y);diffuseColor.rgb*=1.-g;}
else if(d.x>2.5){diffuseColor.rgb=white;float st=(1.-smoothstep(.0295,.0305,ax))*smoothstep(1.60,1.601,q.y);st=max(st,1.-smoothstep(1.524,1.5255,q.y));diffuseColor.rgb=mix(diffuseColor.rgb,black,st);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.015,.26),smoothstep(.0340,.0350,ax)*(1.-smoothstep(.0400,.0410,ax))*smoothstep(1.665,1.666,q.y));
diffuseColor.rgb=mix(diffuseColor.rgb,grey,smoothstep(.1065,.1078,ax));g=(1.-smoothstep(.0085,.0100,ax))*smoothstep(1.700,1.704,q.y)*(1.-smoothstep(-.03,-.02,q.z));}
glow+=neon(q.y*7.-t*3.+q.z*6.)*g*1.15;float e=1.-smoothstep(.0035,.0050,d.x);glow+=neon(q.y*7.-t*3.)*e*.0;
diffuseColor.rgb*=1.-.45*e;height+=smoothstep(.002,.006,d.x)*.0009;rough+=.10*gn(q*60.);` },
    visor: { env: 1.1, frag: `vec2 g=vec2((d.x-.5)*46.,(d.y-.5)*15.);vec2 c=abs(fract(g)-.5);float dot_=smoothstep(.44,.30,max(c.x,c.y));
float beat=mod(t,9.),on;if(beat>7.2)on=bit(vec2(g.x-floor(t*14.),g.y+.5),2);else if(mod(t,3.1)>2.96)on=bit(g+vec2(0.,.5),1);else on=bit(g+vec2(0.,.5),0);
glow+=neon(d.x*3.+t*.9)*(on*1.55+.035)*dot_;` },
    cord: { env: 0.4, frag: "float run=fract(d.y*2.-t*.9);float s=.35+1.2*smoothstep(.55,1.,run);glow+=neon(d.y*5.-t*3.)*s*step(.03,d.y);" },
  },
  brinebell: {
    suit: { env: 0.1, frag: weave + "float f=gn(q*vec3(34.,60.,34.));height+=f*.0022;diffuseColor.rgb*=.72+.42*f;float st=smoothstep(.0035,.0020,abs(d.y-.008))*step(.45,fract(q.y*95.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.55,.32),st*.8);diffuseColor.rgb*=1.-.35*smoothstep(.0030,.0010,abs(d.y));" },
    brass: { env: 0.8, frag: `float g=gn(q*vec3(55.));diffuseColor.rgb*=.78+.34*g;rough+=.22*gn(q*24.);height+=gn(q*150.)*.0003;
if(d.y>.5){float up=smoothstep(1.50,1.76,q.y);vec3 deep=mix(vec3(.004,.05,.085),vec3(.03,.30,.33),up);float ray=.7+.3*sin(q.x*46.+t*.8+sin(q.y*20.+t));
vec2 b=vec2(q.x*42.,q.y*42.-t*1.6);vec2 k=floor(b);float r=gh(vec3(k,2.));vec2 o=fract(b)-.5-(r-.5)*.5;float bub=step(.80,r)*smoothstep(.05,.02,abs(length(o)-.16*r));
diffuseColor.rgb=vec3(.01);rough=.9;metal=0.;glow+=deep*ray*.9+vec3(.25,.75,.75)*bub*.6;}else diffuseColor.rgb*=1.-.4*(1.-smoothstep(.002,.006,d.x));` },
    coral: { env: 0.12, frag: "float g=gn(q*260.);height+=g*.0009;diffuseColor.rgb*=.75+.4*g;float p=.65+.35*sin(t*1.7+q.x*22.+q.y*14.);glow+=diffuseColor.rgb*pow(clamp(d.y,0.,1.),2.)*p*.55;" },
    jelly: { env: 0.5, move: "float sw=clamp((1.640-position.y)*9.,0.,1.);transformed.x+=sin(stormTime*2.1+position.y*48.)*.0055*sw;transformed.z+=cos(stormTime*1.7+position.y*40.)*.0035*sw;",
      frag: "float p=.7+.3*sin(t*2.1);float ribs=.6+.4*pow(abs(sin(d.x*25.13)),6.);glow+=diffuseColor.rgb*(d.y>1.5?1.:(.34+.42*p*ribs*(.35+.65*d.y)));" },
    glass: { env: 1.3, clear: true, frag: "" },
    rubber: { env: 0.35, frag: "diffuseColor.rgb*=.8+.3*gn(q*80.);" },
  },
  kilnfist: {
    head: `vec3 heat(float x){x=clamp(x,0.,1.4);return vec3(1.35*smoothstep(.0,.60,x),.62*smoothstep(.36,1.15,x),.30*smoothstep(.95,1.4,x));}
float melt(vec3 p,float t){vec3 o=vec3(0.,-t*.10,t*.05);float a=gn(p*13.+o),b=gn(p*30.+a*3.+o*2.);return a*.65+b*.45;}`,
    melt: { env: 0.05, frag: `float m=melt(q,t);float crust=smoothstep(.60,.44,m);float h=.10+.85*m+.10*sin(t*1.8+q.y*9.);if(d.y>2.5)h=1.35;else if(d.y<.8)h*=.42;else if(d.y>1.5){h=.78+.55*m;crust=0.;}
diffuseColor.rgb=vec3(.03,.012,.01);height+=crust*.002;glow+=heat(h)*(1.-.92*crust*step(d.y,1.5))*.95;` },
    rock: { env: 0.06, frag: `float a=gn(q*36.),b=gn(q*110.),v=gn(q*9.);height+=a*.0024+b*.0012;diffuseColor.rgb*=.55+.45*a+.32*b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.29,.27),smoothstep(.62,.85,v)*.35);
if(d.y<.75){float e=smoothstep(-.0050,-.0005,-d.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.31,.29),e*.45*b);}
float seamy=d.y>.75?.13:.085*smoothstep(.50,.72,gn(q*7.+3.)),e=crackAt(q*.85);float w=seamy*(.7+.6*a);float open=(1.-smoothstep(w*.45,w,e))*smoothstep(.02,.05,seamy);
diffuseColor.rgb*=1.-.9*open;height-=open*.002;glow+=heat(.35+.75*(1.-smoothstep(0.,w,e))+.22*sin(t*1.8+q.y*9.))*open*1.05;` },
    brick: { env: 0.06, frag: `float a=gn(q*90.);height+=a*.0012;diffuseColor.rgb*=.62+.55*a;if(q.y>1.36&&q.z<-.05){float r=q.y*44.;float x=atan(q.x+.095,q.z+.145)*2.546+.5*mod(floor(r),2.);float m=max(smoothstep(.40,.47,abs(fract(r)-.5)),smoothstep(.43,.48,abs(fract(x)-.5)));
diffuseColor.rgb=mix(diffuseColor.rgb*(.8+.4*gh(vec3(floor(r),floor(x),1.))),vec3(.10,.085,.08),m);height-=m*.002;glow+=heat(.75)*smoothstep(1.60,1.64,q.y)*.18;}else glow+=heat(.4+.1*sin(t*3.))*.035;` },
    iron: { env: 0.9, frag: "if(d.y>.75){diffuseColor.rgb*=.8;glow+=heat(.30+.25*sin(t*1.6+q.x*30.))*smoothstep(1.765,1.70,q.y)*.55;}else glow+=heat(.3+.1*sin(t*3.))*.05;" },
  },
  mothilde: {
    head: line + "const vec3 moon=vec3(.10,.95,.82);",
    suit: { env: 0.06, frag: "diffuseColor.rgb*=.8+.35*gn(q*vec3(300.,70.,300.));" },
    velvet: { env: 0.10, sheen: "vec3(.55,.24,.30)", frag: `float n=gn(q*vec3(240.,60.,240.));diffuseColor.rgb*=.78+.36*n;float rim=1.-smoothstep(.0042,.0052,d.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.42,.13),rim);rough-=.40*rim;height+=rim*.0008;
float s=ln(d.x-.013,.0012);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.42,.13),s*.7);
if(q.y>1.03&&q.y<1.34&&q.z>.03&&abs(q.x)<.13){vec2 c=vec2(abs(q.x),q.y-1.175);float a=atan(c.x,c.y),r=length(c);float leaf=ln(r-.075*(.55+.45*abs(cos(a*2.5))),.0016);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.50,.18),leaf*.85);glow+=moon*ln(r-.016,.0022)*(.5+.3*sin(t*1.6));}` },
    gold: { env: 1.0, frag: "diffuseColor.rgb*=.85+.25*gn(q*90.);rough+=.12*gn(q*40.);" },
    fur: { env: 0.05, sheen: "vec3(.42,.34,.28)", frag: "diffuseColor.rgb*=mix(.62,1.10,smoothstep(0.,.7,d.y))*(.86+.24*gn(q*vec3(260.,90.,260.)));" },
    gem: { env: 1.2, frag: `if(d.y>1.5){vec2 h=vec2(abs(q.x)*.8+q.z*.8,q.y)*230.;h.x+=.5*mod(floor(h.y),2.);vec2 c=abs(fract(h)-.5);float cell=smoothstep(.5,.36,max(c.x,c.y));diffuseColor.rgb*=.5+.8*cell;float up=smoothstep(1.565,1.650,q.y);glow+=mix(vec3(.62,.05,.26),vec3(1.0,.42,.14),up)*cell*(.30+.12*sin(t*1.4+q.y*40.));}else glow+=moon*(.50+.2*sin(t*1.6));` },
    wing: { env: 0.04, sheen: "vec3(.30,.18,.22)", move: "float fl=clamp((1.38-position.y)*1.5,0.,1.)*(.35+abs(position.x)*2.2);transformed.z-=(sin(stormTime*1.9-position.y*3.)*.5+.5)*.030*fl;",
      frag: `float ax=abs(q.x);bool top=q.z<-.150-.0*ax&&ax>(1.38-q.y)*.34;vec2 p=vec2(ax,q.y);
vec2 r0=p-vec2(.02,1.39);float a=atan(r0.x,-r0.y),r=length(r0);
float vein=smoothstep(.10,.02,abs(fract(a*7.6)-.5)*r*1.3);float dust=gn(q*vec3(170.,170.,20.));
vec3 base=mix(vec3(.42,.20,.20),vec3(.78,.62,.46),smoothstep(.10,.50,r+.05*sin(a*15.)));
float band=smoothstep(.035,.0,abs(r-.50-.018*sin(a*22.)));base=mix(base,vec3(.12,.035,.075),band*.85);
base=mix(base,vec3(.15,.05,.10),smoothstep(.055,.020,d.x));base=mix(base,vec3(.86,.70,.50),smoothstep(.010,.006,abs(d.x-.028))*step(.25,fract(a*19.)));
base=mix(base,base*.55,vein*.5);
vec2 e=(p-vec2(.262,1.075))*vec2(1.,.86);float w=length(e);vec2 e2=(p-vec2(.098,.800))*vec2(1.,.80);float w2=length(e2)*1.15;w=min(w,w2);
base=mix(base,vec3(.90,.72,.42),smoothstep(.086,.080,w));base=mix(base,vec3(.10,.03,.09),smoothstep(.072,.066,w));base=mix(base,vec3(.55,.10,.24),smoothstep(.050,.046,w));base=mix(base,vec3(.02,.05,.07),smoothstep(.034,.031,w));
diffuseColor.rgb=base*(.78+.36*dust);float pu=.65+.35*sin(t*1.5);glow+=moon*(smoothstep(.006,.001,abs(w-.040))*.95+smoothstep(.013,.006,length((w2<length(e)?e2:e)-vec2(-.009,.011)))*.9)*pu;
glow+=moon*step(.93,gh(floor(q*190.)))*smoothstep(.07,.02,d.x)*.35*(.5+.5*sin(t*3.+q.x*90.));` },
  },
};
// Shop recolours: turn every colour round the wheel, then lean towards one tint.
const vec = (c) => `vec3(${c.map((n) => Number(n).toFixed(3))})`;
for (const [id, [, , base, turn, colour, light, tint, much, lamp]] of Object.entries(recolours)) {
  gilded[id] = base;
  const swing = `{float c=cos(${turn.toFixed(3)}),s=sin(${turn.toFixed(3)});vec3 k=vec3(.57735);
#define SWING(v) (v*c+cross(k,v)*s+k*dot(k,v)*(1.-c))
float was=dot(diffuseColor.rgb,vec3(.3,.55,.15));vec3 n=max(SWING(diffuseColor.rgb),0.);n=max(mix(vec3(dot(n,vec3(.3,.55,.15))),n,${colour.toFixed(3)}),0.);n*=min(3.,(was+.002)/(dot(n,vec3(.3,.55,.15))+.002));n=mix(n,${vec(tint)}*(was*1.9+.012),${much.toFixed(3)});diffuseColor.rgb=n*${light.toFixed(3)};
float lit=dot(glow,vec3(.3,.55,.15));vec3 g=max(SWING(glow),0.);glow=g*min(2.5,(lit+.001)/(dot(g,vec3(.3,.55,.15))+.001));${lamp ? `glow=${vec(lamp)}*lit*1.5;` : ""}
#undef SWING
}`;
  looks[id] = Object.fromEntries(Object.entries(looks[base]).map(([name, part]) => [name, name === "head" || part.clear ? part : { ...part, frag: part.frag + swing }]));
}
function paint(id, material) {
  const look = looks[id], part = look[material.name], m = material;
  if (!part || m.userData.original) return;
  m.userData.original = true;
  if (part.clear) { m.transparent = true; m.depthWrite = false; }
  m.onBeforeCompile = (shader) => {
    shader.uniforms.stormTime = clock;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;varying vec2 vPlate;uniform float stormTime;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvSpot=position;vPlate=uv;${part.move || ""}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vSpot;varying vec2 vPlate;uniform float stormTime;\n${lib}\n${look.head || ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
vec3 q=vSpot,glow=vec3(0.);vec2 d=vPlate;float t=stormTime,rough=0.,height=0.,metal=1.;
{${part.frag}}`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor+rough,.06,1.);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor*=metal;")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);
vec3 g=sign(det)*(clamp(dFdx(height),-.002,.002)*r1+clamp(dFdy(height),-.002,.002)*r2);normal=normalize(abs(det)*normal-g);}`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance+=diffuseColor.rgb*.08+glow;
${part.sheen ? `{float s=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),2.5);totalEmissiveRadiance+=${part.sheen}*s*.45;}` : ""}
${part.clear ? "{float s=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);diffuseColor.a=.10+.55*s*s;}" : ""}`);
  };
  m.customProgramCacheKey = () => id + ":" + m.name;
}
export const originals = new Set(Object.keys(looks));
// Paints something that isn't worn: a pickaxe, back bling or glider.
export function finish(id, group) {
  group.traverse((o) => {
    const part = o.isMesh && looks[id][o.material.name];
    if (!part) return;
    paint(id, o.material);
    o.material.envMap = room(); o.material.envMapIntensity = part.env;
    o.onBeforeRender = tick;
  });
  return group;
}
// template is the starter in its rest pose, model is the mesh from the forge.
export function original(id, template, model) {
  model.traverse((o) => {
    if (!o.isMesh) return;
    // Two outfits can share a mesh, and copies of a model share their materials.
    if (id in gilded) { o.material = o.material.clone(); o.material.userData = {}; if (looks[id][o.material.name]?.gilt) o.material.metalness = .5; }
    paint(id, o.material);
  });
  const body = dress(template, model);
  body.traverse((o) => {
    const part = o.isSkinnedMesh && o.material.userData.original && looks[id][o.material.name];
    if (!part) return;
    o.material.envMap = room();
    o.material.envMapIntensity = part.env;
    o.onBeforeRender = tick;
    if (part.clear) { o.castShadow = o.receiveShadow = false; o.renderOrder = 2; }
  });
  return body;
}
