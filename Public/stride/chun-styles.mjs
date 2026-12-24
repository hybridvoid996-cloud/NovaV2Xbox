// Chun-Li's shop styles. Buying her unlocks all of them. The outfit's own
// texture says what is cloth (blue), trim (orange) or bracelet (white), so each
// style repaints those and leaves skin and face alone.
import * as T from "/vendor/three/three.module.min.js";

const lib = `float ch(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),
mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}
float cf(vec3 p){return .5*cn(p)+.25*cn(p*2.03)+.125*cn(p*4.01)+.0625*cn(p*8.02);}
float cstar(vec3 p,float n,float amount,float t){float h=ch(floor(p*n));
return step(1.-amount,h)*smoothstep(.45,.0,length(fract(p*n)-.5))*(.5+.5*sin(t*3.+h*60.));}
vec2 cscale(vec2 q){float best=9.,id=0.;for(int k=0;k<3;k++){float row=floor(q.y)+float(k),x=q.x+.5*mod(row,2.);
vec2 d=vec2(fract(x)-.5,(q.y-row)*.8);float r=length(d);if(r<.62){return vec2(r/.62,ch(vec3(floor(x),row,1.)));}}return vec2(1.,id);}`;

// Each style sets `col` and `glow` for the cloth from `lum` (how light the
// original cloth is there), `p` (metres), `uv` and `t` (seconds). `trim`, `bangle`
// and `hair` are plain colours; `shine` lights the trim.
export const chunStyles = {
  "chun-li": { name: "Original" },
  "chun-li-crimson": {
    name: "Crimson Dragon", trim: [1, .62, .16], bangle: [1, .8, .42], shine: .35, aura: ["#ffd36b", "#ff5a3c"],
    cloth: `vec2 s=cscale(uv*vec2(44.,44.));col=mix(vec3(.62,.02,.03),vec3(.2,.0,.02),s.x*s.x)*(.45+.75*lum)*(.8+.4*s.y);
float rim=smoothstep(.8,.97,s.x);col=mix(col,vec3(.85,.4,.08),rim*.55);glow=vec3(1.,.28,.05)*rim*smoothstep(.62,.9,cn(p*5.-vec3(0.,t*.7,0.)))*1.1;`,
  },
  "chun-li-jade": {
    name: "Jade Empress", trim: [1, .8, .38], bangle: [.35, .9, .6], shine: .25, aura: ["#c8ffe0", "#3fe39a"],
    cloth: `float n=cf(p*6.+cf(p*9.)*1.6),v=smoothstep(.04,0.,abs(n-.47));col=mix(vec3(.02,.26,.15),vec3(.08,.56,.33),smoothstep(.3,.65,n))*(.5+.7*lum);
col=mix(col,vec3(1.,.86,.5),v*.6);glow=vec3(.5,.36,.08)*v*(.35+.35*sin(t*1.8+p.y*7.))+vec3(1.,.9,.5)*cstar(p,75.,.012,t);`,
  },
  "chun-li-sakura": {
    name: "Sakura Storm", trim: [1, .95, .97], bangle: [1, .62, .78], hair: [.95, .45, .62], shine: .2, aura: ["#ffffff", "#ffb3d2", "#ff7fb0"],
    cloth: `col=mix(vec3(.95,.22,.47),vec3(1.,.55,.72),smoothstep(.2,1.5,p.y))*(.5+.65*lum);
for(int k=0;k<2;k++){float z=k==0?15.:23.;vec2 q=uv*z+vec2(t*.12*(1.+float(k)),0.);vec2 c=floor(q),f=fract(q)-.5;float h=ch(vec3(c,float(k)+2.));
f-=(vec2(h,fract(h*7.3))-.5)*.3;float a=atan(f.y,f.x)+h*6.28+t*.5*(h-.5),r=length(f),e=.2+.1*abs(cos(a*2.5));float m=step(.45,h)*smoothstep(e,e-.05,r);
vec3 petal=mix(vec3(.95,.2,.42),vec3(1.,.95,.97),smoothstep(.03,.17,r));col=mix(col,petal,m);glow+=petal*m*.2;}`,
  },
  "chun-li-thunder": {
    name: "Thunder Fist", trim: [.12, .85, 1], bangle: [.75, .95, 1], shine: 1.1, aura: ["#ffffff", "#7fe9ff", "#3d8bff"],
    cloth: `col=vec3(.05,.07,.17)*(.6+lum);float beat=floor(t*7.);float w=0.;
for(int k=0;k<2;k++){float g=float(k);float n=cn(p*vec3(7.,3.5,7.)+vec3(g*9.,t*.5+g*4.,ch(vec3(beat,g,1.))*.7))+.35*cn(p*24.+beat+g);
w+=smoothstep(.028,0.,abs(n-.66))*(.45+.55*ch(vec3(beat,g,5.)));}
glow=mix(vec3(.12,.5,1.4),vec3(.9,1.2,1.4),w*.6)*w*1.7+vec3(.004,.014,.04)*lum;`,
  },
  "chun-li-tidal": {
    name: "Tidal Wave", trim: [.95, .98, 1], bangle: [.4, .85, .95], shine: .2, aura: ["#e8fcff", "#59d3ff"],
    cloth: `vec2 s=cscale(uv*vec2(24.,30.)+vec2(0.,sin(t*.8)*.12));float ring=.5+.5*cos(s.x*18.-t*2.);
col=mix(vec3(.01,.1,.3),vec3(.03,.42,.6),1.-s.x)*(.55+.7*lum);col=mix(col,vec3(.82,.97,1.),smoothstep(.72,.95,ring)*.62);
glow=vec3(.1,.6,.9)*smoothstep(.55,.9,cn(p*4.+vec3(0.,-t*.6,0.)))*.35;`,
  },
  "chun-li-cosmic": {
    name: "Cosmic Kick", trim: [1, .5, .95], bangle: [.72, .5, 1], hair: [.42, .3, .95], shine: .7, aura: ["#ffffff", "#ff8af0", "#8d6bff"],
    cloth: `vec3 q=p*4.5+vec3(t*.05,-t*.1,0.);float n=cf(q),m=cf(q*1.8+n*2.4);
col=vec3(.045,.02,.14)+vec3(.85,.16,.8)*smoothstep(.42,.78,m)*.75+vec3(.08,.4,1.)*smoothstep(.48,.78,n)*.8;col*=.6+.7*lum;
glow=col*.35+vec3(1.)*cstar(p,64.,.035,t)*1.7;`,
  },
  "chun-li-phoenix": {
    name: "Phoenix", trim: [1, .78, .25], bangle: [1, .55, .12], hair: [.95, .22, .05], shine: .8, aura: ["#fff0a8", "#ff9a2e", "#ff4a1c"],
    cloth: `float up=1.-smoothstep(.05,1.25,p.y),n=cf(p*vec3(9.,4.5,9.)-vec3(0.,t*.9,0.)),f=smoothstep(.32,.95,n*.85+up*.75);
col=vec3(.07,.018,.02)*(.6+lum);vec3 fire=mix(vec3(1.,.12,.01),vec3(1.,.5,.05),smoothstep(.55,1.05,f));col=mix(col,fire*.6,f);
vec2 s=cscale(uv*34.);col*=1.-.35*smoothstep(.75,.97,s.x);glow=fire*f*f*.34;`,
  },
};

const clock = { value: 0 }, tick = () => { clock.value = performance.now() / 1000; };
// Written as they look on screen; the shader works in linear light.
const rgb = (c) => `vec3(${c.map((n) => (n ** 2.2).toFixed(3)).join(",")})`;

function paint(material, id) {
  const s = chunStyles[id], m = material.clone(), hair = /hair/.test(m.name);
  m.onBeforeCompile = (shader) => {
    shader.uniforms.styleTime = clock;
    // The spot is where the cloth was sewn, so patterns move with the body.
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot=position;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vSpot;uniform float styleTime;\n${lib}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
vec3 base=sqrt(max(texture2D(map,vMapUv).rgb,0.)),p=vSpot,col=vec3(0.),glow=vec3(0.);vec2 uv=vMapUv;float t=styleTime;
float top=max(base.r,max(base.g,base.b)),low=min(base.r,min(base.g,base.b)),sat=(top-low)/max(top,.001);
float isCloth=${hair ? "0." : "smoothstep(.0,.06,base.b-base.r)*smoothstep(.2,.32,sat)"};
float isTrim=smoothstep(.52,.62,sat)*smoothstep(.12,.2,base.r-base.b)*smoothstep(.3,.42,top);
float isBangle=smoothstep(.2,.12,sat)*smoothstep(.5,.62,top);
float isHair=${hair && s.hair ? "(1.-isTrim)*(1.-isBangle)" : "0."};
float lum=clamp(dot(base,vec3(.3,.59,.11))/.34,0.,1.5);
{${hair ? "" : s.cloth}}
col=pow(max(col,0.),vec3(1.55));
diffuseColor.rgb=mix(diffuseColor.rgb,col,isCloth);
diffuseColor.rgb=mix(diffuseColor.rgb,${rgb(s.trim)}*top*top*1.15,isTrim);
diffuseColor.rgb=mix(diffuseColor.rgb,${rgb(s.bangle)}*top*top,isBangle);
diffuseColor.rgb=mix(diffuseColor.rgb,${rgb(s.hair || [0, 0, 0])}*(.06+4.5*top*top),isHair);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
float changed=max(max(isCloth,isTrim),max(isBangle,isHair));
totalEmissiveRadiance=mix(totalEmissiveRadiance,diffuseColor.rgb*.28,changed)+glow*isCloth
+${rgb(s.trim)}*isTrim*${s.shine.toFixed(2)}*(.65+.35*sin(t*2.4-p.y*9.));`);
  };
  m.customProgramCacheKey = () => "chun:" + id + ":" + hair;
  return m;
}

// Motes that drift up around her, measured in metres before `unit` scales them.
function aura(colors, unit) {
  const n = 60, at = new Float32Array(n * 3), tint = new Float32Array(n * 3), c = new T.Color();
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = .3 + Math.random() * .22;
    at.set([Math.cos(a) * r, Math.random() * 1.8, Math.sin(a) * r], i * 3);
    c.set(colors[i % colors.length]).toArray(tint, i * 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(at, 3));
  g.setAttribute("color", new T.BufferAttribute(tint, 3));
  const ink = new T.ShaderMaterial({
    uniforms: { styleTime: clock },
    vertexShader: `attribute vec3 color;varying vec3 vColor;varying float vFade;uniform float styleTime;
void main(){vec3 p=position;float y=mod(p.y+styleTime*.28,1.8);p.y=y;p.x+=sin(styleTime*1.2+position.x*20.)*.05;
vFade=sin(3.1416*y/1.8);vColor=color;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
gl_PointSize=(30.+12.*sin(styleTime*4.+position.z*30.))/-mv.z;}`,
    fragmentShader: `varying vec3 vColor;varying float vFade;
void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(vColor*1.3,smoothstep(.5,0.,d)*vFade*.7);}`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  const points = new T.Points(g, ink);
  points.scale.setScalar(unit);
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.raycast = () => {};
  points.onBeforeRender = tick;
  points.name = "styleAura";
  return points;
}

export function styleChun(model, id) {
  // The export tints her arms grey; match them to her face.
  model.traverse((o) => { if (o.isMesh && o.material.name === "chunli_skin") o.material.color.setScalar(.88); });
  const s = chunStyles[id];
  if (!s?.cloth) return model;
  model.traverse((o) => {
    if (!o.isMesh || /head|lips/.test(o.material.name)) return;
    o.material = paint(o.material, id);
    o.onBeforeRender = tick;
  });
  model.add(aura(s.aura, 1 / model.scale.x));
  model.userData.style = id;
  return model;
}
