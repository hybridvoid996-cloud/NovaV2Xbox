// Admin styles for the Travis Scott outfit. A mask painted from his textures
// marks clothes (red), tattoo ink (green) and jewellery or trim (blue); each
// style repaints the clothes, lights the ink and the chain, and adds an aura.
// Skin and face keep their own colours in every style.
import * as T from "/vendor/three/three.module.min.js";

const lib = `float th(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float tn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(th(i),th(i+vec3(1,0,0)),f.x),mix(th(i+vec3(0,1,0)),th(i+vec3(1,1,0)),f.x),f.y),
mix(mix(th(i+vec3(0,0,1)),th(i+vec3(1,0,1)),f.x),mix(th(i+vec3(0,1,1)),th(i+vec3(1,1,1)),f.x),f.y),f.z);}
float tf(vec3 p){return .5*tn(p)+.25*tn(p*2.03)+.125*tn(p*4.01)+.0625*tn(p*8.02);}
float twinkle(vec3 p,float n,float amount,float t){vec3 c=floor(p*n);float h=th(c);
return step(1.-amount,h)*smoothstep(.45,.0,length(fract(p*n)-.5))*(.5+.5*sin(t*3.+h*60.));}`;

// Each style sets `col` (the clothes' new colour) and `glow` (light they give
// off) from `base`, `lum` (how bright the original cloth was), `p` (position on
// the body in metres) and `t` (seconds). `ink` lights the tattoos.
export const travisStyles = {
  travis: { name: "Original" },
  "travis-galaxy": {
    name: "Galaxy", ink: [1, .4, .95], aura: ["#ff7df2", "#8a4dff", "#65dcff", "#ffffff"],
    cloth: `vec3 q=p*5.+vec3(0.,-t*.12,t*.05);float n=tf(q),m=tf(q*1.9+n*2.);
col=(vec3(.07,.03,.17)+vec3(.95,.22,.85)*smoothstep(.45,.8,m)*.8+vec3(.12,.45,1.)*smoothstep(.5,.8,n)*.7)*(.55+.9*lum);
glow=col*.3+vec3(1.)*twinkle(p,70.,.025,t)*1.6;`,
  },
  "travis-inferno": {
    name: "Inferno", ink: [1, .45, .08], aura: ["#ffe27a", "#ff8a24", "#ff4a12"],
    cloth: `col=vec3(.09,.05,.045)*(.5+lum);float n=tf(p*vec3(7.,5.,7.)-vec3(0.,t*.45,0.)+tf(p*11.)*.8),c=smoothstep(.09,0.,abs(n-.5));
glow=mix(vec3(1.,.18,.02),vec3(1.3,.85,.25),c*c)*c*1.7*(.8+.2*sin(t*2.3+p.y*4.));`,
  },
  "travis-frost": {
    name: "Frostbite", ink: [.5, .9, 1], aura: ["#ffffff", "#a9f0ff", "#4fc3ff"],
    cloth: `col=mix(vec3(.5,.76,1.),vec3(.95,1.,1.),tf(p*9.))*(.42+.75*lum);float c=smoothstep(.045,0.,abs(tf(p*14.)-.5));
glow=vec3(.3,.7,1.)*c*.9+vec3(1.)*twinkle(p,90.,.03,t)*1.2;`,
  },
  "travis-toxic": {
    name: "Toxic", ink: [.6, 1, .15], aura: ["#eaff7a", "#8dff3a", "#2fe86a"],
    cloth: `col=vec3(.07,.22,.06)*(.5+lum);float n=tf(vec3(p.x*10.,p.y*5.+t*.5,p.z*10.)),d=smoothstep(.5,.56,n);
col=mix(col,vec3(.35,1.,.12)*(.7+.5*n),d);glow=vec3(.4,1.,.1)*d*.6;`,
  },
  "travis-gold": {
    name: "Royal Gold", ink: [1, .8, .3], aura: ["#fff6cf", "#ffd257", "#ffab1f"],
    cloth: `col=vec3(1.,.68,.2)*(.12+1.25*lum*lum);float g=fract(p.y*.6+p.x*.4-t*.35);
glow=vec3(1.,.85,.45)*smoothstep(.06,0.,abs(g-.5))*1.2+vec3(.22,.14,.03)+vec3(1.,.9,.6)*twinkle(p,60.,.012,t);`,
  },
  "travis-neon": {
    name: "Neon Night", ink: [1, .2, .75], aura: ["#ff3fb0", "#3de9ff", "#a64dff"],
    cloth: `col=vec3(.035,.035,.055)*(.6+lum);float w=.5+.5*sin(t*2.+p.y*6.+p.x*4.);vec3 neon=mix(vec3(1.2,.12,.75),vec3(.1,1.05,1.25),w);
float l=smoothstep(.07,0.,abs(fract(p.y*8.+tn(p*3.)*.7)-.5));glow=neon*l*1.4;`,
  },
  "travis-rainbow": {
    name: "Rainbow", ink: "hue", aura: ["#ff5d7d", "#ffe45c", "#5dffa0", "#5dbdff", "#d77dff"],
    cloth: `vec3 hue=.56+.46*cos(6.2832*(vec3(0.,.33,.67)+p.y*.9+p.x*.5-t*.25));col=hue*(.35+.8*lum);glow=hue*.25;`,
  },
};

const masks = new Map(), clock = { value: 0 };
function mask(file) {
  if (!masks.has(file)) {
    const tex = new T.TextureLoader().load(file);
    tex.flipY = false;
    tex.colorSpace = T.NoColorSpace;
    masks.set(file, tex);
  }
  return masks.get(file);
}
const tick = () => { clock.value = performance.now() / 1000; };

function paint(material, id, maskFile) {
  const s = travisStyles[id], m = material.clone();
  const ink = s.ink === "hue" ? "(.56+.46*cos(6.2832*(vec3(0.,.33,.67)+p.y*.9-t*.25)))" : `vec3(${s.ink.join(",")})`;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.styleMask = { value: mask(maskFile) };
    shader.uniforms.styleTime = clock;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace("#include <skinning_vertex>", "#include <skinning_vertex>\nvSpot=transformed*1e-4;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vSpot;uniform sampler2D styleMask;uniform float styleTime;\n${lib}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
vec3 styleArea=texture2D(styleMask,vMapUv).rgb,p=vSpot,base=diffuseColor.rgb,col=base,glow=vec3(0.);float t=styleTime;
float lum=dot(base,vec3(.3,.59,.11))/.32;
{${s.cloth}}
diffuseColor.rgb=mix(base,col,styleArea.r);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
totalEmissiveRadiance=mix(totalEmissiveRadiance,diffuseColor.rgb*.28,styleArea.r)+glow*styleArea.r
+${ink}*styleArea.g*(.5+.35*sin(t*2.5+p.y*6.))+${ink}*styleArea.b*(.25+.25*sin(t*3.+p.y*20.));`);
  };
  m.customProgramCacheKey = () => "travis:" + id + ":" + maskFile;
  return m;
}

// Sparks that drift up around him, in model units (1e6 per metre).
function aura(colors) {
  const n = 140, at = new Float32Array(n * 3), tint = new Float32Array(n * 3), c = new T.Color();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = (.28 + Math.random() * .22) * 1e6;
    at.set([Math.cos(a) * r, Math.random() * 1.9e6, Math.sin(a) * r], i * 3);
    c.set(colors[i % colors.length]).toArray(tint, i * 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(at, 3));
  g.setAttribute("color", new T.BufferAttribute(tint, 3));
  const ink = new T.ShaderMaterial({
    uniforms: { styleTime: clock },
    vertexShader: `attribute vec3 color;varying vec3 vColor;varying float vFade;uniform float styleTime;
void main(){vec3 p=position;float h=1.9e6,y=mod(p.y+styleTime*.35e6,h);p.y=y;
float w=sin(styleTime*1.3+position.x*1e-5)*.05e6;p.x+=w;vFade=sin(3.1416*y/h);vColor=color;
vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(42.+18.*sin(styleTime*4.+position.z*1e-5))/-mv.z;}`,
    fragmentShader: `varying vec3 vColor;varying float vFade;
void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vColor*1.4,smoothstep(.5,0.,d)*vFade*.85);}`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  const p = new T.Points(g, ink);
  p.frustumCulled = false;
  p.renderOrder = 5;
  p.raycast = () => {};
  p.onBeforeRender = tick;
  p.name = "styleAura";
  return p;
}

export function styleTravis(model, id) {
  const s = travisStyles[id];
  if (!s?.cloth) return model;
  model.traverse((o) => {
    if (!o.isMesh) return;
    const name = o.material.name;
    const file = /Body/.test(name) ? "./shop/travis-mask.webp" : /Head/.test(name) ? "./shop/travis-head-mask.webp" : "./shop/travis-trim-mask.webp";
    o.material = paint(o.material, id, file);
    o.onBeforeRender = tick;
  });
  model.add(aura(s.aura));
  model.userData.style = id;
  return model;
}
