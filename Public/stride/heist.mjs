// How the Season 1 battle pass outfits are painted: Channel Zero, Rascoon, Glub and
// Vaultkeeper. originals.mjs turns these into materials. The meshes come from
// tools/skin-forge.
const weave = "vec2 w=vec2(q.x+q.z*.7,q.y)*230.;vec2 c=abs(fract(w)-.5),fw=fwidth(w);diffuseColor.rgb*=mix(.68+.6*smoothstep(.5,.3,max(c.x,c.y)),1.05,smoothstep(.18,.5,max(fw.x,fw.y)));";
const cloth = "float f=gn(q*vec3(38.,60.,38.));height+=f*.0014;diffuseColor.rgb*=.78+.36*f;";
const seams = "if(d.x>.5){diffuseColor.rgb*=1.-.4*smoothstep(.0032,.0012,abs(d.y));float st=smoothstep(.0030,.0016,abs(d.y-.0085))*step(.45,fract(q.y*95.));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.42,.14),st*.7);}";
export const heist = {
  "channel-zero": {
    head: `
float bx(vec2 p,vec2 b){vec2 a=abs(p)-b;return length(max(a,0.))+min(max(a.x,a.y),0.);}
float ink(float s,float w){return 1.-smoothstep(-w,w,s);}`,
    suit: { env: .1, frag: weave + cloth + seams },
    jacket: { env: .12, frag: `float f=gn(q*vec3(34.,52.,34.));height+=f*.0016;diffuseColor.rgb*=.82+.30*f;
bool rib=diffuseColor.r>.8&&diffuseColor.g<.4;if(rib){float ax=abs(q.x)>.3?q.y*.7+q.x*.7:atan(q.x,q.z)*.12;height+=.0010*sin(ax*900.);float s=abs(fract((abs(q.x)>.3?(q.x*sign(q.x)-q.y)*16.:q.y*40.))-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.72,.55),smoothstep(.10,.06,s)*.9);}
else if(d.x<1.5){diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.83,.74,.56)*(.84+.26*f),smoothstep(-.0012,.0012,d.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.20,.02),1.-smoothstep(.0055,.0070,abs(d.y-.012)));height+=smoothstep(-.002,.002,d.y)*.001;vec2 p=vec2(-q.x,q.y-1.215);if(q.z<-.03){float o=abs(length(p*vec2(1.25,1.))-.062)-.017;float k=1.-smoothstep(-.001,.001,o),e=1.-smoothstep(-.001,.001,o-.006);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.72,.55),e);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.20,.02),k);height+=k*.001;}
else if(q.z>.03){vec2 c=vec2(q.x-.085,q.y-1.300);float b=max(abs(c.x)-.026,abs(c.y)-.020),a=1.-smoothstep(-.001,.001,b);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.72,.55),a);float bar=floor((c.x+.026)/.0087);vec3 col=bar<1.?vec3(.9,.75,.05):bar<2.?vec3(.05,.7,.7):bar<3.?vec3(.1,.6,.1):bar<4.?vec3(.75,.1,.6):bar<5.?vec3(.8,.06,.05):vec3(.06,.1,.75);diffuseColor.rgb=mix(diffuseColor.rgb,col,1.-smoothstep(-.001,.001,max(abs(c.x)-.022,abs(c.y)-.016)));height+=a*.0006;}}` },
    shell: { env: .5, frag: `if(d.x<2.5){float g=gn(q*vec3(16.,130.,26.));diffuseColor.rgb*=.86+.22*g;rough+=.10*gn(q*50.);
if(d.x<1.5&&q.z<-.02){float v=step(.5,fract(q.y*62.))*step(abs(q.x),.095)*step(abs(q.y-1.64),.070)*step(q.z,-.10);diffuseColor.rgb*=1.-.75*v;height-=v*.001;}
if(d.x<1.5){float s=smoothstep(.0030,.0014,abs(abs(q.y-1.64)-.116));diffuseColor.rgb*=1.-.35*s;}}` },
    metal: { env: 1.1, frag: "" }, shoe: { env: .35, frag: "diffuseColor.rgb*=.86+.24*gn(q*70.);float s=smoothstep(.0020,.0008,abs(d.x-.0335));diffuseColor.rgb*=1.-.5*s;" },
    // The picture: a face that blinks and grins, and now and then loses the signal.
    screen: { env: .55, frag: `if(d.x>2.){float b=.55+.45*sin(t*3.+q.x*20.);glow+=vec3(1.,.20,.03)*b;}else{
vec2 p=(d-.5)*vec2(2.2,2.);float beat=mod(t,11.),off=step(9.6,beat),bars=step(9.6,beat)*step(beat,10.1),blink=step(2.9,mod(t,3.1));p.x+=off*.0+.012*sin(p.y*30.+t*30.)*step(9.3,beat);
float look=.10*sin(floor(t*.7)*2.4);vec2 e=vec2(abs(p.x-look)-.42,p.y-.20);float a;
if(blink>.5)a=ink(bx(e,vec2(.17,.025)),.02);else if(mod(t,14.)>7.)a=ink(abs(length(vec2(e.x,e.y+.12))-.19)-.052,.02)*step(-.06,e.y);else a=ink(bx(e,vec2(.085,.20))-.05,.02);
vec2 m=p-vec2(look,-.20);float grin=max(abs(length(m*vec2(.72,1.))-.30)-.052,m.y+.06);a=max(a,ink(grin,.02));
float roll=.75+.25*smoothstep(.0,.35,abs(fract(p.y*.5-t*.22)-.5));float scan=.72+.28*step(.35,fract(d.y*56.));
vec3 bg=mix(vec3(.02,.16,.20),vec3(.01,.05,.12),length(p)*.6),face=vec3(.45,1.15,1.05);vec3 pic=(bg+face*a)*roll;
float n=gh(vec3(floor(d*vec2(64.,52.)),floor(t*24.)));float bar=floor(d.x*7.);vec3 col=bar<1.?vec3(.8):bar<2.?vec3(.8,.75,.05):bar<3.?vec3(.05,.7,.75):bar<4.?vec3(.05,.65,.08):bar<5.?vec3(.75,.05,.65):bar<6.?vec3(.8,.05,.04):vec3(.05,.08,.8);
pic=mix(pic,mix(vec3(n)*.75,col,bars),off);diffuseColor.rgb=vec3(.006,.012,.018);glow+=pic*scan*(1.-.35*dot(p,p)*.5);}` },
  },
  rascoon: {
    fur: { env: .05, sheen: "vec3(.34,.33,.38)", frag: "float g=gn(q*vec3(240.,90.,240.)),h=gn(q*vec3(70.,26.,70.)+3.);height+=g*.0012+h*.0010;diffuseColor.rgb*=.62+.42*g+.24*h;" },
    knit: { env: .05, frag: `float s=smoothstep(.47,.50,fract(d.y*15.))*(1.-smoothstep(.97,1.,fract(d.y*15.)));if(d.x<1.5&&diffuseColor.r>.4)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.018,.026),s);
float a=d.x>1.5?d.y*20.:(q.x+q.z)*150.,b=d.x>1.5?q.y*40.:q.y*150.;vec2 c=vec2(a,b);float fw=max(fwidth(c.x),fwidth(c.y)),k=abs(sin(c.x*3.14159+.8*sin(c.y*3.14159)))*(1.-smoothstep(.2,.7,fw))+.6*smoothstep(.2,.7,fw);height+=k*.0010;diffuseColor.rgb*=.60+.52*k;` },
    vest: { env: .32, frag: "float r=(d.y-1.)/.072,s=smoothstep(.06,.02,abs(fract(r+.5)-.5));height-=s*.002;float c=gn(q*vec3(70.,40.,70.));height+=c*.0014;diffuseColor.rgb*=(.76+.34*c)*(1.-.45*s);" },
    suit: { env: .07, frag: weave + cloth + seams },
    leather: { env: .35, frag: "float g=gn(q*110.);height+=g*.0006;diffuseColor.rgb*=.72+.4*g+.1*gn(q*20.);" },
    gold: { env: 1., frag: "rough+=.14*gn(q*60.);" },
    eye: { env: .9, frag: `if(d.x<2.){vec3 c=vec3(.043*sign(q.x),1.611,.0905),n=normalize(q-c);vec2 look=vec2(.20*sin(floor(t*.8)*1.7)*.6,.04);float r=length(n.xy-vec2(sign(q.x)*.10,0.)-look);
diffuseColor.rgb=mix(vec3(.95,.40,.03),vec3(1.,.72,.12),smoothstep(.30,.62,r));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.03,.0),smoothstep(.60,.70,r));diffuseColor.rgb=mix(vec3(.004),diffuseColor.rgb,smoothstep(.30,.34,r));float hi=1.-smoothstep(.12,.17,length(n.xy-vec2(-.18,.34)));glow+=vec3(hi)+diffuseColor.rgb*.22;}` },
  },
  glub: {
    // Light gathers at the edges and bubbles rise at two depths, so it reads as see-through.
    jelly: { env: .75, move: "float wb=clamp((position.y-1.56)*3.2,0.,1.);transformed.x+=sin(stormTime*2.6+position.y*7.)*.016*wb*wb*2.;transformed.z+=cos(stormTime*2.1+position.y*6.)*.010*wb*wb*2.;",
      frag: `if(d.y>2.5){glow+=diffuseColor.rgb*.35;}else{vec3 e=normalize(vViewPosition),nn=normalize(vNormal);float fc=clamp(abs(dot(nn,e)),0.,1.),rim=pow(1.-fc,1.7);vec3 base=diffuseColor.rgb;float b=0.;
for(int i=0;i<2;i++){float z=float(i);vec3 p=q*(26.+z*17.);p.y-=t*(.55+.3*z);p.x+=e.x*2.*(z+1.);vec3 c=floor(p);float r=gh(c+z*9.);vec3 o=fract(p)-.5-(vec3(r,fract(r*7.),fract(r*13.))-.5)*.5;float s=.13+.17*fract(r*31.),l=length(o);b+=step(.74,r)*(smoothstep(s,s-.05,l)*.22+smoothstep(.07,.0,abs(l-s))*.55);}
float swirl=gn(q*9.+vec3(0.,-t*.18,t*.07));diffuseColor.rgb=base*(.30+.30*swirl);glow+=base*(.16+.20*swirl+.30*fc*fc*.5)+mix(base,vec3(.65,1.,.95),.55)*rim*.75+vec3(.55,1.,.95)*b*(.35+.65*fc)*.55;}` },
    vest: { env: .3, frag: "float c=gn(q*vec3(48.,34.,48.));height+=c*.0016;diffuseColor.rgb*=.80+.28*c;if(d.y<1.15||d.y>1.25){float r=abs(fract((d.y-1.010)/.142)-.5);float s=smoothstep(.455,.49,r);height-=s*.0035;diffuseColor.rgb*=1.-.45*s;}float x=smoothstep(.0045,.003,abs(abs(q.x)-.078))*step(1.,d.y)*step(d.y,1.34)*step(abs(q.x),.2);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.85),x*.8);" },
    cloth: { env: .08, frag: cloth + "if(diffuseColor.r<.3){float a=atan(q.z,abs(q.x)-.10);vec2 p=vec2(a*2.2,q.y*17.);vec2 k=floor(p),o=fract(p)-.5;o.x+=.0;float r=gh(vec3(k,sign(q.x)));float an=atan(o.y,o.x)+r*6.,l=length(o)*(1.-.32*cos(an*5.));float s=1.-smoothstep(.20,.23,l);diffuseColor.rgb=mix(diffuseColor.rgb,r>.5?vec3(1.,.36,.06):vec3(.95,.62,.08),s*step(.18,r));}" },
    rubber: { env: .55, frag: "diffuseColor.rgb*=.86+.2*gn(q*40.);" }, gold: { env: 1., frag: "" }, glass: { env: 1.4, frag: "glow+=vec3(.25,.03,.45)*.5+vec3(.0,.35,.55)*smoothstep(1.70,1.75,q.y)*.55;" },
    eye: { env: .9, frag: `if(d.x<2.){vec2 c=vec2(.052*d.y,1.640),p=(q.xy-c)/vec2(.031,.040);vec2 look=vec2(.22*sin(floor(t*.6)*2.1),.10*cos(floor(t*.6)*3.));float blink=step(3.75,mod(t,3.9));float r=length(p-look);diffuseColor.rgb=mix(vec3(.006,.02,.05),vec3(.92,.95,1.),smoothstep(.52,.57,r));float hi=1.-smoothstep(.13,.18,length(p-look-vec2(-.16,.24)));glow+=vec3(hi)*.9+diffuseColor.rgb*.30;if(blink>.5){diffuseColor.rgb=vec3(.04,.42,.40);glow=vec3(.02,.25,.24);}}` },
  },
  vaultkeeper: {
    suit: { env: .16, frag: `float g=gn(q*vec3(300.,120.,300.));diffuseColor.rgb*=.85+.3*g;if(d.x>.5){float x=d.x<1.5?d.y:atan(q.x,q.z+.012)*.115;float s=abs(fract(x*46.)-.5),w=fwidth(x*46.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.40,.12),smoothstep(.055+w,.030,s)*.55*(1.-smoothstep(.25,.6,w)));}` },
    satin: { env: .42, sheen: "vec3(.35,.10,.12)", frag: "if(diffuseColor.r<.45){float g=gn(q*vec3(40.,160.,40.));diffuseColor.rgb*=.8+.4*g;}else if(diffuseColor.b<.3){float s=step(.5,fract((q.x+q.y)*46.));diffuseColor.rgb*=.72+.28*s;}" },
    gold: { env: 1.15, frag: "float g=gn(q*46.);rough+=.16*g;diffuseColor.rgb*=.80+.26*g;glow+=vec3(.30,.13,.015)*.16;if(d.x>1.5){float l=gn(q*vec3(160.));height+=l*.0004;}" },
    steel: { env: .95, frag: `vec2 p=q.xy-vec2(0.,1.610);float r=length(p);if(q.z>.10){float b=gn(vec3(r*900.,1.,1.));diffuseColor.rgb*=.75+.45*b;float a=atan(p.x,p.y)*9.549;float tick=smoothstep(.10,.05,abs(fract(a)-.5))*step(.082,r)*step(r,.092);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.9,.6,.18),tick);}else diffuseColor.rgb*=.8+.3*gn(q*vec3(30.,30.,240.));` },
    shoe: { env: .8, frag: "" },
    light: { env: 0., frag: "float k=.85+.15*sin(t*2.3);if(mod(t,5.2)>5.05)k*=.15;glow+=vec3(1.5,.72,.14)*k;" },
  },
};
// Pickaxes, back bling and gliders share these.
heist.goods = {
  head: heist["channel-zero"].head,
  screen: heist["channel-zero"].screen,
  gloss: { env: .55, frag: "if(d.x<1.5){float g=gn(q*vec3(16.,130.,26.));diffuseColor.rgb*=.88+.2*g;}" },
  matte: { env: .1, frag: "float g=gn(q*vec3(90.,26.,90.));height+=g*.0005;diffuseColor.rgb*=.80+.34*g;if(d.x>4.5&&d.x<5.5){vec2 c=abs(fract(q.xy*70.)-.5);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16),step(length(c),.28));}" },
  metal: { env: 1.05, frag: "float g=gn(q*70.);rough+=.16*g;diffuseColor.rgb*=.80+.28*g;if(d.x<2.5){float r=gn(vec3(length(q.xy-vec2(0.,q.y>.2?.36:0.))*420.,2.,3.));diffuseColor.rgb*=.86+.24*r;}" },
  gold: { env: 1.15, frag: "float g=gn(q*46.);rough+=.14*g;diffuseColor.rgb*=.80+.26*g;glow+=vec3(.30,.13,.015)*.18;" },
  jelly: { env: .75, frag: heist.glub.jelly.frag },
  cloth: { env: .06, frag: "vec2 w=vec2(atan(q.x,q.z)*18.,q.y*110.);vec2 c=abs(fract(w)-.5);height-=max(c.x,c.y)*.0012;diffuseColor.rgb*=(.72+.4*gn(q*vec3(26.,40.,26.)))*(1.-.30*smoothstep(.36,.5,max(c.x,c.y)));" },
  canopy: { env: .32, sheen: "vec3(.5,.3,.06)", frag: "float g=gn(q*vec3(30.,60.,30.));height+=g*.0012;diffuseColor.rgb*=.84+.24*g;if(!gl_FrontFacing)diffuseColor.rgb*=.62;" },
  dish: { env: .5, frag: "float r=length(q.xz);float a=atan(q.x,q.z)*3.8197;float s=smoothstep(.030,.010,abs(fract(a)-.5)*r)+smoothstep(.008,.003,abs(fract(r*4.)-.5)*.25);diffuseColor.rgb*=1.-.35*min(1.,s);float w=1.-smoothstep(.0,.05,abs(fract(r*1.2-t*.5)-.5));if(!gl_FrontFacing)glow+=vec3(.05,.6,.5)*w*.5;" },
  wood: { env: .12, frag: "float w=q.y*9.+gn(q*vec3(60.,5.,60.))*2.2,g=gn(vec3(q.x*110.,q.y*7.,q.z*110.));float ringy=.5+.5*sin(w*6.2832);height+=g*.0009;diffuseColor.rgb*=.62+.42*g+.14*ringy;" },
  stone: { env: .08, frag: "float a=gn(q*38.),b=gn(q*120.);height+=a*.0024+b*.0011;diffuseColor.rgb*=.52+.5*a+.34*b;" },
  lava: { env: .05, frag: "float a=gn(q*34.),b=gn(q*105.),e=crackAt(q*.95),w=.05+.06*a;height+=a*.0022+b*.001;diffuseColor.rgb*=.5+.5*a+.3*b;float o=1.-smoothstep(w*.4,w,e);diffuseColor.rgb*=1.-.9*o;height-=o*.002;float h=.7+.3*sin(t*1.9+q.y*11.);glow+=mix(vec3(1.3,.16,.01),vec3(1.5,.75,.12),1.-smoothstep(0.,w*.6,e))*o*h;" },
  crystal: { env: 1.25, frag: "vec3 e=normalize(vViewPosition);float f=1.-clamp(abs(dot(normalize(vNormal),e)),0.,1.);float g=gn(q*vec3(30.,12.,30.)+e*1.4);vec3 b=diffuseColor.rgb;diffuseColor.rgb*=.35+.5*g;glow+=b*(.12+.55*f*f+.30*smoothstep(.62,.9,g))+vec3(1.)*step(.985,gh(floor(q*120.)))*(.5+.5*sin(t*4.+q.y*80.))*.5;rough-=.35;" },
  stripe: { env: .75, frag: "float s=sin((atan(q.x,q.z)*1.+q.y*46.+q.x*30.)*1.);diffuseColor.rgb=mix(vec3(.86,.84,.80),diffuseColor.rgb,smoothstep(-.10,.10,s));rough-=.30;" },
  leaf: { env: .18, sheen: "vec3(.12,.30,.08)", frag: "float g=gn(q*vec3(50.,18.,50.));height+=g*.001;diffuseColor.rgb*=.70+.44*g;if(!gl_FrontFacing)diffuseColor.rgb*=.7;" },
  fur: { env: .05, sheen: "vec3(.30,.26,.22)", frag: "float g=gn(q*vec3(210.,60.,210.));height+=g*.0016;diffuseColor.rgb*=.62+.55*g;" },
  crumb: { env: .06, frag: "float g=gn(q*150.),h=gn(q*50.);height+=g*.002;diffuseColor.rgb*=.66+.34*g+.18*h;" },
  // 2 beats, 3 is a gem, 4 is a level meter, 6 is a chasing ring.
  light: { env: .4, frag: "float k=.8+.2*sin(t*3.);if(d.x>5.5)k=.25+1.1*pow(.5+.5*cos((d.y-t*.35)*6.2832*2.),3.);if(d.x>3.5&&d.x<4.5){float n=floor((q.x+.1275)/.0255),h=.25+.7*gn(vec3(n*3.1,t*2.6,1.));vec2 c=fract(vec2((q.x+.1275)/.0255,(q.y-.015)/.0135));float on=step((q.y-.015)/.12,h)*step(.18,c.x)*step(.22,c.y);vec3 m=mix(vec3(.05,1.,.75),vec3(1.,.22,.05),smoothstep(.45,.9,(q.y-.015)/.12));diffuseColor.rgb=vec3(.01);glow+=m*(on*1.1+.05);k=0.;}glow+=diffuseColor.rgb*k*1.25;" },
};
// Gold versions: the same outfit, dipped. Screens, eyes and jelly keep their light.
export const gilded = { "channel-zero-gold": "channel-zero", "rascoon-gold": "rascoon", "glub-gold": "glub" };
export const dip = (part) => ({ ...part, gilt: true, env: Math.max(.75, part.env), sheen: "vec3(.55,.24,.02)", frag: part.frag + `
float lum=pow(clamp(dot(diffuseColor.rgb,vec3(.34,.5,.16)),0.,1.),.42);diffuseColor.rgb=mix(vec3(.16,.055,.004),mix(vec3(.68,.27,.018),vec3(.98,.54,.10),smoothstep(.45,1.,lum)),smoothstep(.10,.62,lum));glow=mix(glow,vec3(1.,.62,.16)*dot(glow,vec3(.4,.45,.15))*1.15,.92)+diffuseColor.rgb*.02;rough-=.30;` });
for (const [id, base] of Object.entries({ "channel-zero-gold": "channel-zero", "rascoon-gold": "rascoon", "glub-gold": "glub" })) {
  heist[id] = Object.fromEntries(Object.entries(heist[base]).map(([name, part]) => [name, name === "head" || name === "eye" || name === "screen" ? part : dip(part)]));
}
