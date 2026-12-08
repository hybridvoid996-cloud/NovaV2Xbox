// Nova Hoops sound: everything is generated with the Web Audio API (no sound files).
// Ball bounces, sneaker squeaks, swish, rim clank, backboard, dunk slam, buzzer, and a live crowd
// (murmur bed, cheers with claps and whistles, "ooh", groans).
let ctx=null,master=null,crowdBus=null,white=null,brown=null,muted=false,excite=0;
try{muted=localStorage.getItem('nova_hoops_mute')==='1'}catch{}

function noiseBuffer(kind){const len=ctx.sampleRate*2,b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);let last=0;
 for(let i=0;i<len;i++){const w=Math.random()*2-1;if(kind==='brown'){last=(last+.02*w)/1.02;d[i]=last*3.5}else d[i]=w}return b}
const T=()=>ctx.currentTime;
function env(g,peak,a,dur,at=T()){g.gain.cancelScheduledValues(at);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),at+a);g.gain.exponentialRampToValueAtTime(.0001,at+a+dur)}
function noise(buf=white,loop=false){const s=ctx.createBufferSource();s.buffer=buf;s.loop=loop;return s}
function chain(...nodes){for(let i=0;i<nodes.length-1;i++)nodes[i].connect(nodes[i+1]);return nodes[nodes.length-1]}
function filt(type,freq,q=1){const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;return f}

export function initAudio(){if(ctx){if(ctx.state==='suspended')ctx.resume();return}
 try{ctx=new (window.AudioContext||window.webkitAudioContext)()}catch{return}
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;master=ctx.createGain();master.gain.value=muted?0:.9;master.connect(comp);comp.connect(ctx.destination);
 white=noiseBuffer('white');brown=noiseBuffer('brown');crowdBus=ctx.createGain();crowdBus.gain.value=.55;crowdBus.connect(master);startCrowd()}
export const audioReady=()=>!!ctx;
export function setMuted(m){muted=m;try{localStorage.setItem('nova_hoops_mute',m?'1':'0')}catch{}if(master)master.gain.setTargetAtTime(m?0:.9*vol,T(),.05)}
export const isMuted=()=>muted;
// outdoor park: no crowd bed, softer reactions
export function setCrowd(v){crowdLevel=v;if(crowdBus)crowdBus.gain.setTargetAtTime(.55*v,T(),.2);if(bed)bed.g.gain.setTargetAtTime(.0001,T(),.2)}
let crowdLevel=1;

// ---------- crowd bed: low rumble + overlapping "voices" (noise through moving vowel filters) ----------
let bed=null;
function startCrowd(){const g=ctx.createGain();g.gain.value=.12;const src=noise(brown,true);chain(src,filt('lowpass',900,.5),g,crowdBus);src.start();
 const voices=[];for(let i=0;i<5;i++){const s=noise(white,true),f=filt('bandpass',400+i*260,4),vg=ctx.createGain();vg.gain.value=.018;chain(s,f,vg,crowdBus);s.start(ctx.currentTime+Math.random());voices.push({f,vg})}
 bed={g,voices};setInterval(()=>{if(!ctx)return;for(const v of voices){v.f.frequency.setTargetAtTime(300+Math.random()*1600,T(),.25);v.vg.gain.setTargetAtTime((.012+Math.random()*.02)*(1+excite*2),T(),.3)}
  excite=Math.max(0,excite-.08);g.gain.setTargetAtTime(crowdLevel<1?.0001:.1+excite*.12,T(),.4)},350)}

// ---------- ball + court ----------
export function bounce(vol=.6){if(!ctx||vol<.03)return;const t=T(),o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(55,t+.09);chain(o,g,master);env(g,.9*vol,.004,.13,t);o.start(t);o.stop(t+.2);
 const ring=ctx.createOscillator(),rg=ctx.createGain();ring.frequency.value=380+Math.random()*40;chain(ring,rg,master);env(rg,.08*vol,.002,.09,t);ring.start(t);ring.stop(t+.15);
 const n=noise(),ng=ctx.createGain();chain(n,filt('lowpass',1600),ng,master);env(ng,.35*vol,.001,.04,t);n.start(t);n.stop(t+.08)}
export function squeak(vol=.35){if(!ctx)return;const t=T(),o=ctx.createOscillator(),g=ctx.createGain(),lfo=ctx.createOscillator(),lg=ctx.createGain();o.type='triangle';const f0=2300+Math.random()*900;o.frequency.setValueAtTime(f0,t);o.frequency.linearRampToValueAtTime(f0+500+Math.random()*500,t+.11);
 lfo.frequency.value=38+Math.random()*20;lg.gain.value=180;lfo.connect(lg);lg.connect(o.frequency);chain(o,filt('highpass',1500),g,master);env(g,.11*vol,.01,.12,t);o.start(t);lfo.start(t);o.stop(t+.2);lfo.stop(t+.2)}
export function swish(vol=.8){if(!ctx)return;const t=T(),n=noise(),g=ctx.createGain(),f=filt('bandpass',3800,.7);f.frequency.setValueAtTime(5200,t);f.frequency.exponentialRampToValueAtTime(2600,t+.3);chain(n,f,g,master);env(g,.5*vol,.02,.32,t);n.start(t);n.stop(t+.45)}
export function clank(vol=.7){if(!ctx)return;const t=T();for(const [fr,a] of [[440,1],[1046,.7],[1740,.5],[2510,.35],[3315,.25]]){const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=fr*(.97+Math.random()*.06);chain(o,g,master);env(g,.16*vol*a,.002,.35+Math.random()*.4,t);o.start(t);o.stop(t+1)}
 const n=noise(),ng=ctx.createGain();chain(n,filt('highpass',2000),ng,master);env(ng,.25*vol,.001,.03,t);n.start(t);n.stop(t+.06)}
export function board(vol=.6){if(!ctx)return;const t=T(),o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(70,t+.12);chain(o,g,master);env(g,.5*vol,.003,.16,t);o.start(t);o.stop(t+.25);
 const n=noise(),ng=ctx.createGain();chain(n,filt('bandpass',900,1.2),ng,master);env(ng,.3*vol,.001,.08,t);n.start(t);n.stop(t+.12)}
export function slam(){if(!ctx)return;const t=T(),o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(90,t);o.frequency.exponentialRampToValueAtTime(38,t+.35);chain(o,g,master);env(g,1,.005,.4,t);o.start(t);o.stop(t+.5);clank(1);setTimeout(()=>clank(.45),120);
 const n=noise(),ng=ctx.createGain();chain(n,filt('lowpass',3000),ng,master);env(ng,.5,.002,.18,t);n.start(t);n.stop(t+.25)}
export function thwack(){if(!ctx)return;const t=T(),n=noise(),g=ctx.createGain();chain(n,filt('bandpass',700,1.5),g,master);env(g,.8,.002,.12,t);n.start(t);n.stop(t+.2);bounce(.5)}
export function buzzer(){if(!ctx)return;const t=T(),g=ctx.createGain(),f=filt('lowpass',2200);chain(f,g,master);env(g,.22,.01,.85,t);for(const fr of [233,239,466]){const o=ctx.createOscillator();o.type='square';o.frequency.value=fr;o.connect(f);o.start(t);o.stop(t+.95)}}

// ---------- crowd reactions ----------
export function cheer(size=1){if(!ctx)return;excite=Math.min(1.5,excite+.5*size);const t=T(),dur=1.6+size*1.4;
 // roar: noise through a rising, widening band
 const n=noise(white,true),f=filt('bandpass',900,.8),g=ctx.createGain();f.frequency.setValueAtTime(700,t);f.frequency.linearRampToValueAtTime(1600,t+.5);f.frequency.linearRampToValueAtTime(1100,t+dur);chain(n,f,g,crowdBus);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.32*size,t+.35);g.gain.setTargetAtTime(.0001,t+.6+size*.6,dur/3);n.start(t);n.stop(t+dur+1);
 // claps
 const claps=Math.floor(18*size);for(let i=0;i<claps;i++){const at=t+.15+Math.random()*(dur*.8),c=noise(),cg=ctx.createGain();chain(c,filt('bandpass',1400+Math.random()*1400,2),cg,crowdBus);env(cg,.09+Math.random()*.08,.001,.04,at);c.start(at);c.stop(at+.08)}
 // a few whistles
 for(let i=0;i<Math.round(2*size);i++){const at=t+.2+Math.random()*.8,o=ctx.createOscillator(),og=ctx.createGain(),f0=1800+Math.random()*900;o.frequency.setValueAtTime(f0,at);o.frequency.linearRampToValueAtTime(f0+700,at+.25);o.frequency.linearRampToValueAtTime(f0+200,at+.5);chain(o,og,crowdBus);env(og,.05,.03,.45,at);o.start(at);o.stop(at+.6)}}
function vowel(from,to,dur,peak){if(!ctx)return;const t=T(),n=noise(white,true),f=filt('bandpass',from,5),f2=filt('bandpass',from*2.4,5),g=ctx.createGain(),mix=ctx.createGain();f.frequency.setValueAtTime(from,t);f.frequency.linearRampToValueAtTime(to,t+dur);f2.frequency.setValueAtTime(from*2.4,t);f2.frequency.linearRampToValueAtTime(to*2.4,t+dur);
 n.connect(f);n.connect(f2);f.connect(mix);f2.connect(mix);chain(mix,g,crowdBus);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+dur*.35);g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.start(t);n.stop(t+dur+.1)}
export function ooh(size=1){excite=Math.min(1.5,excite+.3*size);vowel(330,520,1.1+size*.4,.5*size)}
export function aww(){vowel(620,330,1.2,.28)}

// ---------- park ambience: a soft breeze and birds now and then ----------
let ambOn=false;
export function ambience(){if(!ctx||ambOn)return;ambOn=true;
 const w=noise(brown,true),wf=filt('lowpass',420,.4),wg=ctx.createGain();wg.gain.value=.05;chain(w,wf,wg,master);w.start();
 setInterval(()=>{if(!ctx)return;wg.gain.setTargetAtTime(.03+Math.random()*.05,T(),1.5)},2500);
 const chirp=()=>{if(!ctx)return;const t=T(),n=2+Math.floor(Math.random()*4),base=2600+Math.random()*1800;
  for(let i=0;i<n;i++){const at=t+i*(.09+Math.random()*.06),o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(base,at);o.frequency.exponentialRampToValueAtTime(base*(1.25+Math.random()*.3),at+.05);o.frequency.exponentialRampToValueAtTime(base*.9,at+.09);
   chain(o,g,master);env(g,.035+Math.random()*.02,.008,.08,at);o.start(at);o.stop(at+.15)}
  setTimeout(chirp,1500+Math.random()*5500)};setTimeout(chirp,1200)}

// ---------- weather + volume ----------
let rainNode=null,vol=.9;
export function setVolume(v){vol=v;if(master&&!muted)master.gain.setTargetAtTime(.9*v,T(),.05)}
export function rain(on){if(!ctx)return;if(on&&!rainNode){const n=noise(white,true),hp=filt('highpass',900,.5),lp=filt('lowpass',7000,.5),g=ctx.createGain();g.gain.value=.0001;chain(n,hp,lp,g,master);n.start();g.gain.setTargetAtTime(.13,T(),1.2);rainNode={n,g}}
 else if(!on&&rainNode){const r=rainNode;rainNode=null;r.g.gain.setTargetAtTime(.0001,T(),.8);setTimeout(()=>{try{r.n.stop()}catch{}},3000)}}
export function thunder(){if(!ctx)return;const t=T(),n=noise(brown),lp=filt('lowpass',180,.7),g=ctx.createGain();chain(n,lp,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.9,t+.08);g.gain.exponentialRampToValueAtTime(.0001,t+2.6);n.start(t);n.stop(t+2.8)}
// ---- effect sounds (make effects, owner tools) ----
export function zap(v=1){if(!ctx)return;const t=T(),o=ctx.createOscillator(),o2=ctx.createOscillator(),g=ctx.createGain();o.type='sawtooth';o2.type='square';o.frequency.setValueAtTime(1800,t);o.frequency.exponentialRampToValueAtTime(90,t+.32);o2.frequency.setValueAtTime(2600,t);o2.frequency.exponentialRampToValueAtTime(140,t+.28);
 const f=filt('lowpass',5000,2);o.connect(f);o2.connect(f);chain(f,g,master);env(g,.35*v,.005,.33,t);o.start(t);o2.start(t);o.stop(t+.4);o2.stop(t+.4)}
export function boom(v=1){if(!ctx)return;const t=T(),n=noise(brown),lp=filt('lowpass',420,.8),g=ctx.createGain();chain(n,lp,g,master);env(g,.95*v,.01,1.4,t);n.start(t);n.stop(t+1.6);
 const o=ctx.createOscillator(),og=ctx.createGain();o.frequency.setValueAtTime(120,t);o.frequency.exponentialRampToValueAtTime(32,t+.5);chain(o,og,master);env(og,.6*v,.005,.55,t);o.start(t);o.stop(t+.6)}
export function crack(v=1){if(!ctx)return;const t=T(),n=noise(white),hp=filt('highpass',1200,.6),g=ctx.createGain();chain(n,hp,g,master);env(g,.7*v,.002,.22,t);n.start(t);n.stop(t+.3);setTimeout(()=>thunder(),120)}
export function whoosh(v=1){if(!ctx)return;const t=T(),n=noise(white),bp=filt('bandpass',400,1.2),g=ctx.createGain();bp.frequency.setValueAtTime(300,t);bp.frequency.exponentialRampToValueAtTime(3200,t+.6);chain(n,bp,g,master);env(g,.4*v,.15,.6,t);n.start(t);n.stop(t+.9)}
export function shimmer(v=1){if(!ctx)return;const t=T();for(let i=0;i<6;i++){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=1800+i*420+Math.random()*120;chain(o,g,master);env(g,.07*v,.01,.9,t+i*.06);o.start(t+i*.06);o.stop(t+i*.06+1)}}
export function rumble(dur=3,v=1){if(!ctx)return;const t=T(),n=noise(brown,true),lp=filt('lowpass',90,.9),g=ctx.createGain();chain(n,lp,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.9*v,t+.4);g.gain.setValueAtTime(.9*v,t+dur-.5);g.gain.exponentialRampToValueAtTime(.0001,t+dur);n.start(t);n.stop(t+dur+.1)}
export function chime(v=1){if(!ctx)return;const t=T();[880,1320,1760].forEach((f,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=f;chain(o,g,master);env(g,.12*v,.01,.5,t+i*.07);o.start(t+i*.07);o.stop(t+i*.07+.6)})}

// struck bell: inharmonic partials (hum, prime, tierce, quint, nominal) ringing out, plus the strike click
export function bell(v=1,f=740){if(!ctx)return;const t=T();for(const [m,g0,d] of [[.5,.2,4.4],[1,.5,3.8],[1.19,.16,2.6],[1.5,.18,2.4],[2.01,.3,2.6],[2.76,.2,1.9],[4.07,.12,1.3],[5.43,.08,1]]){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f*m*(1+(Math.random()-.5)*.004);chain(o,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(g0*v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.05)}
 const n=noise(white),hp=filt('highpass',3200,.7),ng=ctx.createGain();chain(n,hp,ng,master);env(ng,.4*v,.001,.07,t);n.start(t);n.stop(t+.12)}

// energy charging up: a rising whine with a fast tremolo over a swelling hiss
export function charge(dur=1.3,v=1){if(!ctx)return;const t=T(),o=ctx.createOscillator(),o2=ctx.createOscillator(),lp=filt('lowpass',900,1.2),g=ctx.createGain(),trem=ctx.createOscillator(),tg=ctx.createGain();
 o.type='sawtooth';o2.type='square';o.frequency.setValueAtTime(70,t);o.frequency.exponentialRampToValueAtTime(520,t+dur);o2.frequency.setValueAtTime(140,t);o2.frequency.exponentialRampToValueAtTime(1040,t+dur);lp.frequency.setValueAtTime(700,t);lp.frequency.exponentialRampToValueAtTime(4200,t+dur);
 trem.frequency.setValueAtTime(8,t);trem.frequency.linearRampToValueAtTime(26,t+dur);tg.gain.value=.5;trem.connect(tg);tg.connect(g.gain);o.connect(lp);o2.connect(lp);chain(lp,g,master);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22*v,t+dur*.8);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.08);for(const x of [o,o2,trem]){x.start(t);x.stop(t+dur+.1)}
 const n=noise(white,true),bp=filt('bandpass',800,.8),ng=ctx.createGain();bp.frequency.setValueAtTime(500,t);bp.frequency.exponentialRampToValueAtTime(5000,t+dur);chain(n,bp,ng,master);ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.18*v,t+dur);ng.gain.exponentialRampToValueAtTime(.0001,t+dur+.1);n.start(t);n.stop(t+dur+.15)}
// a beam firing: a roaring band of noise over a detuned buzz, held for dur
export function beam(dur=2,v=1){if(!ctx)return;const t=T(),n=noise(white,true),bp=filt('bandpass',650,.6),lp=filt('lowpass',3200,.7),g=ctx.createGain();chain(n,bp,lp,g,master);
 const a=ctx.createOscillator(),b=ctx.createOscillator(),bl=filt('lowpass',900,1),bg=ctx.createGain();a.type=b.type='sawtooth';a.frequency.value=98;b.frequency.value=103;a.connect(bl);b.connect(bl);chain(bl,bg,master);
 for(const x of [g,bg]){x.gain.setValueAtTime(.0001,t);x.gain.exponentialRampToValueAtTime((x===g?.5:.16)*v,t+.06);x.gain.setValueAtTime((x===g?.5:.16)*v,t+dur);x.gain.exponentialRampToValueAtTime(.0001,t+dur+.45)}
 n.start(t);n.stop(t+dur+.5);a.start(t);b.start(t);a.stop(t+dur+.5);b.stop(t+dur+.5)}

// ---- creature + anime effect sounds (all synthesised) ----
const osc=(type,f)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=f;return o};
// big beast roar: growling saw stack through a sweeping vowel filter, plus breath noise
export function roar(v=1,pitch=1){if(!ctx)return;const t=T(),d=1.5,f=filt('bandpass',500*pitch,1.4),lp=filt('lowpass',2200,.7),g=ctx.createGain(),lfo=osc('sine',23),lg=ctx.createGain();lg.gain.value=40*pitch;lfo.connect(lg);
 const oo=[osc('sawtooth',70*pitch),osc('sawtooth',73*pitch),osc('square',36*pitch)];for(const o of oo){lg.connect(o.frequency);o.frequency.setValueAtTime(o.frequency.value*1.4,t);o.frequency.exponentialRampToValueAtTime(o.frequency.value*.75,t+d);o.connect(f)}
 f.frequency.setValueAtTime(380*pitch,t);f.frequency.linearRampToValueAtTime(900*pitch,t+.35);f.frequency.exponentialRampToValueAtTime(260*pitch,t+d);chain(f,lp,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.55*v,t+.12);g.gain.setValueAtTime(.5*v,t+d*.6);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 for(const o of [...oo,lfo]){o.start(t);o.stop(t+d+.05)}const n=noise(white),nf=filt('bandpass',1200*pitch,.6),ng=ctx.createGain();chain(n,nf,ng,master);env(ng,.35*v,.08,d*.8,t);n.start(t);n.stop(t+d)}
// wolf howl: a sine that rises, holds with vibrato and falls
export function howl(v=1){if(!ctx)return;const t=T(),o=osc('sine',300),o2=osc('triangle',600),g=ctx.createGain(),vib=osc('sine',5.5),vg=ctx.createGain();vg.gain.value=9;vib.connect(vg);vg.connect(o.frequency);vg.connect(o2.frequency);
 for(const [x,m] of [[o,1],[o2,2]]){x.frequency.setValueAtTime(330*m,t);x.frequency.exponentialRampToValueAtTime(620*m,t+.5);x.frequency.setValueAtTime(620*m,t+1.3);x.frequency.exponentialRampToValueAtTime(380*m,t+2.1)}
 const f=filt('lowpass',1800,.7);o.connect(f);o2.connect(f);chain(f,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22*v,t+.35);g.gain.setValueAtTime(.2*v,t+1.6);g.gain.exponentialRampToValueAtTime(.0001,t+2.2);for(const x of [o,o2,vib]){x.start(t);x.stop(t+2.3)}}
// bird of prey screech
export function screech(v=1){if(!ctx)return;const t=T(),o=osc('sawtooth',2400),g=ctx.createGain(),f=filt('bandpass',2800,3);o.frequency.setValueAtTime(3200,t);o.frequency.exponentialRampToValueAtTime(1500,t+.7);const am=osc('sine',60),ag=ctx.createGain();ag.gain.value=.5;am.connect(ag);ag.connect(g.gain);
 chain(o,f,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.2*v,t+.04);g.gain.exponentialRampToValueAtTime(.0001,t+.75);o.start(t);am.start(t);o.stop(t+.8);am.stop(t+.8)}
// water splash
export function splash(v=1){if(!ctx)return;const t=T(),n=noise(white),f=filt('lowpass',3500,.8),g=ctx.createGain();f.frequency.setValueAtTime(5200,t);f.frequency.exponentialRampToValueAtTime(500,t+.8);chain(n,f,g,master);env(g,.55*v,.005,.85,t);n.start(t);n.stop(t+1);
 for(let i=0;i<8;i++){const at=t+.05+Math.random()*.5,o=osc('sine',500+Math.random()*900),og=ctx.createGain();o.frequency.exponentialRampToValueAtTime(1600+Math.random()*900,at+.06);chain(o,og,master);env(og,.05*v,.003,.06,at);o.start(at);o.stop(at+.1)}}
// a blade cutting the air
export function slash(v=1){if(!ctx)return;const t=T(),n=noise(white),f=filt('bandpass',2000,2.5),g=ctx.createGain();f.frequency.setValueAtTime(900,t);f.frequency.exponentialRampToValueAtTime(7000,t+.16);chain(n,f,g,master);env(g,.5*v,.01,.18,t);n.start(t);n.stop(t+.25);
 const o=osc('sine',5200),og=ctx.createGain();o.frequency.exponentialRampToValueAtTime(2600,t+.4);chain(o,og,master);env(og,.05*v,.02,.4,t);o.start(t);o.stop(t+.45)}
// a big distorted power chord (rock hit)
export function powerchord(v=1,root=82){if(!ctx)return;const t=T(),sh=ctx.createWaveShaper(),cur=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;cur[i]=Math.tanh(x*6)}sh.curve=cur;const lp=filt('lowpass',2600,.8),g=ctx.createGain();chain(sh,lp,g,master);
 for(const m of [1,1.5,2,3]){const o=osc('sawtooth',root*m);o.detune.value=(Math.random()-.5)*14;o.connect(sh);o.start(t);o.stop(t+2.2)}g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22*v,t+.01);g.gain.exponentialRampToValueAtTime(.06*v,t+.5);g.gain.exponentialRampToValueAtTime(.0001,t+2.1)}
// temple gong
export function gong(v=1){if(!ctx)return;const t=T();for(const [m,a,d] of [[1,.35,5],[1.48,.2,4],[2.2,.16,3.2],[2.9,.1,2.6],[3.8,.07,2],[.5,.25,5.5]]){const o=osc('sine',110*m*(1+(Math.random()-.5)*.01)),g=ctx.createGain();chain(o,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(a*v,t+.02+m*.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d)}
 const n=noise(brown),ng=ctx.createGain();chain(n,filt('lowpass',600),ng,master);env(ng,.4*v,.002,.25,t);n.start(t);n.stop(t+.3)}
// two heart thumps
export function heartbeat(v=1,n=2){if(!ctx)return;const t=T();for(let i=0;i<n;i++)for(const [dt,a] of [[0,1],[.18,.7]]){const at=t+i*.75+dt,o=osc('sine',62),g=ctx.createGain();o.frequency.setValueAtTime(70,at);o.frequency.exponentialRampToValueAtTime(40,at+.12);chain(o,g,master);env(g,.7*v*a,.005,.16,at);o.start(at);o.stop(at+.22)}}
// bubbles popping
export function bubbles(v=1,n=10){if(!ctx)return;const t=T();for(let i=0;i<n;i++){const at=t+Math.random()*.9,o=osc('sine',300+Math.random()*500),g=ctx.createGain();o.frequency.exponentialRampToValueAtTime(1400+Math.random()*1200,at+.07);chain(o,g,master);env(g,.08*v,.003,.07,at);o.start(at);o.stop(at+.12)}}
// sparkly rising arpeggio
export function twinkle(v=1){if(!ctx)return;const t=T(),sc=[0,4,7,11,12,16,19,24];sc.forEach((s,i)=>{const o=osc('triangle',880*Math.pow(2,s/12)),g=ctx.createGain();chain(o,g,master);env(g,.07*v,.005,.35,t+i*.05);o.start(t+i*.05);o.stop(t+i*.05+.45)})}
// insect swarm buzz
export function buzz(dur=2,v=1){if(!ctx)return;const t=T(),g=ctx.createGain(),f=filt('bandpass',450,2);chain(f,g,master);for(let i=0;i<5;i++){const o=osc('sawtooth',190+i*17),l=osc('sine',3+i),lg=ctx.createGain();lg.gain.value=25;l.connect(lg);lg.connect(o.frequency);o.connect(f);o.start(t);l.start(t);o.stop(t+dur);l.stop(t+dur)}
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.08*v,t+.3);g.gain.setValueAtTime(.08*v,t+dur-.4);g.gain.exponentialRampToValueAtTime(.0001,t+dur)}
// snake hiss
export function hiss(v=1){if(!ctx)return;const t=T(),n=noise(white),f=filt('highpass',4200,.8),g=ctx.createGain();chain(n,f,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.3*v,t+.15);g.gain.exponentialRampToValueAtTime(.0001,t+1.1);n.start(t);n.stop(t+1.2)}
// elephant / mammoth trumpet
export function trumpet(v=1){if(!ctx)return;const t=T(),o=osc('sawtooth',420),o2=osc('square',423),f=filt('bandpass',1100,2),g=ctx.createGain();for(const x of [o,o2]){x.frequency.setValueAtTime(380,t);x.frequency.linearRampToValueAtTime(520,t+.2);x.frequency.linearRampToValueAtTime(470,t+.9);x.connect(f)}
 chain(f,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.28*v,t+.08);g.gain.setValueAtTime(.24*v,t+.8);g.gain.exponentialRampToValueAtTime(.0001,t+1.1);for(const x of [o,o2]){x.start(t);x.stop(t+1.15)}}
// digital glitch stutter
export function glitch(v=1){if(!ctx)return;const t=T();for(let i=0;i<10;i++){const at=t+i*.045,o=osc('square',100+Math.random()*1800),g=ctx.createGain();chain(o,g,master);env(g,.07*v,.002,.03,at);o.start(at);o.stop(at+.05)}}
// bass drop: sub sweep with a hit
export function drop(v=1){if(!ctx)return;const t=T(),o=osc('sine',160),g=ctx.createGain();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(34,t+.9);chain(o,g,master);env(g,.85*v,.005,1,t);o.start(t);o.stop(t+1.1);const n=noise(white),ng=ctx.createGain();chain(n,filt('highpass',6000),ng,master);env(ng,.25*v,.001,.12,t);n.start(t);n.stop(t+.15)}
// choir "aah": stacked formant voices
export function choir(dur=2.5,v=1){if(!ctx)return;const t=T(),g=ctx.createGain();g.connect(master);for(const s of [0,4,7,12]){const o=osc('sawtooth',220*Math.pow(2,s/12)),o2=osc('sawtooth',220*Math.pow(2,s/12)*1.004),f1=filt('bandpass',730,6),f2=filt('bandpass',1090,8);for(const x of [o,o2]){x.connect(f1);x.connect(f2);x.start(t);x.stop(t+dur+.1)}f1.connect(g);f2.connect(g)}
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.5*v,t+.6);g.gain.setValueAtTime(.5*v,t+dur-.7);g.gain.exponentialRampToValueAtTime(.0001,t+dur)}
// laser pew
export function laser(v=1){if(!ctx)return;const t=T(),o=osc('square',2200),g=ctx.createGain();o.frequency.exponentialRampToValueAtTime(180,t+.22);chain(o,filt('lowpass',4000),g,master);env(g,.16*v,.002,.22,t);o.start(t);o.stop(t+.26)}
// flapping wings
export function flap(v=1,n=4){if(!ctx)return;const t=T();for(let i=0;i<n;i++){const at=t+i*.22,s=noise(white),f=filt('lowpass',900,.8),g=ctx.createGain();chain(s,f,g,master);env(g,.3*v,.03,.12,at);s.start(at);s.stop(at+.2)}}
// bright crate-opening fanfare (tier 0..4)
export function fanfare(tier=2,v=1){if(!ctx)return;const t=T(),notes=[[0,4,7],[0,4,7,12],[0,4,7,11,14],[0,7,12,16,19],[0,7,12,16,19,24]][Math.max(0,Math.min(4,tier))];
 notes.forEach((s,i)=>{for(const ty of ['triangle','sawtooth']){const o=osc(ty,392*Math.pow(2,s/12)),g=ctx.createGain(),f=filt('lowpass',ty==='sawtooth'?2200:8000);chain(o,f,g,master);const at=t+i*.09;env(g,(ty==='sawtooth'?.05:.1)*v,.01,.9+tier*.15,at);o.start(at);o.stop(at+1.3+tier*.15)}});if(tier>=3)setTimeout(()=>shimmer(v),notes.length*90)}
// crate shake rattle
export function rattle(v=1){if(!ctx)return;const t=T();for(let i=0;i<6;i++){const at=t+i*.05,n=noise(white),f=filt('bandpass',500+Math.random()*700,3),g=ctx.createGain();chain(n,f,g,master);env(g,.25*v,.002,.04,at);n.start(at);n.stop(at+.06)}}

// ---------- "Toxic Toll" (secret effect): an original 12-second bell riff ----------
// Three phrases ~4.1 s apart: three heavy bell hits, a soft pickup, then a big low toll with a long distorted 808.
// Times are returned so the visuals can follow the same clock.
let tollVerb=null;
function verb(){if(tollVerb)return tollVerb;const len=ctx.sampleRate*2.6,b=ctx.createBuffer(2,len,ctx.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.4)}
 const cv=ctx.createConvolver();cv.buffer=b;const g=ctx.createGain();g.gain.value=.32;cv.connect(g);g.connect(master);return tollVerb=cv}
function bellAt(t,v,f,out){for(const [m,g0,d] of [[.5,.22,3.6],[1,.5,3.2],[1.19,.16,2.2],[1.5,.16,2],[2.01,.28,2.2],[2.76,.16,1.6],[4.07,.1,1.1]]){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f*m*(1+(Math.random()-.5)*.003);o.connect(g);g.connect(master);g.connect(out);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(g0*v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.05)}
 const n=noise(white),hp=filt('highpass',2600,.7),ng=ctx.createGain();chain(n,hp,ng,master);env(ng,.35*v,.001,.06,t);n.start(t);n.stop(t+.1)}
let crunch=null;function crunchCurve(){if(crunch)return crunch;const k=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;k[i]=Math.tanh(x*3.2)}return crunch=k}
function b808(t,f,len,v){const o=ctx.createOscillator(),ws=ctx.createWaveShaper(),lp=filt('lowpass',900,.7),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f*2.4,t);o.frequency.exponentialRampToValueAtTime(f,t+.06);o.frequency.setValueAtTime(f,t+len*.7);o.frequency.exponentialRampToValueAtTime(f*.82,t+len);
 ws.curve=crunchCurve();chain(o,ws,lp,g,master);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.55*v,t+.008);g.gain.setValueAtTime(.5*v,t+len*.6);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.start(t);o.stop(t+len+.05)}
function hat(t,v){const n=noise(white),f=filt('highpass',7500,.6),g=ctx.createGain();chain(n,f,g,master);env(g,.09*v,.001,.035,t);n.start(t);n.stop(t+.06)}
function crash(t,v){const n=noise(white),f=filt('bandpass',5200,.5),g=ctx.createGain();chain(n,f,g,master);g.connect(verb());env(g,.22*v,.003,1.4,t);n.start(t);n.stop(t+1.5)}
export const TOLL={start:.9,phrase:4.1,hits:[0,.42,.84,1.26,1.6],end:13.2};
export function tollSong(v=1){if(!ctx)return;const t0=T()+.03,rv=verb();
 // the bell rising: low swell and a shimmer
 const sw=osc('sawtooth',55),sl=filt('lowpass',200,4),sg=ctx.createGain();sl.frequency.setValueAtTime(120,t0);sl.frequency.exponentialRampToValueAtTime(1600,t0+.9);chain(sw,sl,sg,master);env(sg,.18*v,.7,.25,t0);sw.start(t0);sw.stop(t0+1.1);
 const notes=[[164.8,146.8,110,98],[164.8,146.8,110,123.5],[196,164.8,123.5,110]];
 for(let p=0;p<3;p++){const s=t0+TOLL.start+p*TOLL.phrase,N=notes[p],H=TOLL.hits;
  for(let i=0;i<3;i++){bellAt(s+H[i],.85*v,N[i]*2,rv);b808(s+H[i],N[i]/2,.34,.75*v)}
  bellAt(s+H[3],.4*v,N[3]*2,rv);
  // the drop: deep toll, long 808, crash
  const big=s+H[4];bellAt(big,1.1*v,65.4*2,rv);bellAt(big,.45*v,65.4*4,rv);b808(big,p===2?36.7:41.2,p===2?2.8:2.3,1.05*v);crash(big,v);
  for(let k=0;k<12;k++)hat(big+.2+k*.205,(k%2?.5:1)*v)}
 return t0}

// ---------- play a song file (used by the secret effect when its song slot has a file) ----------
// Resolves to null when the file is not there (remembered, so a missing file is only asked for once).
// Returns {an, dur, events, stop}. events: [{t,k}] found once when the file loads: 'hit' on every sharp onset,
// 'big' where the low end swells and stays (the drops). an is a live analyser for the glow.
const songCache=new Map(),songEv=new WeakMap(),rawCache=new Map();let curSong=null;
// Fetch a song in the background so it is ready the moment an effect needs it (decoded once audio is on).
export function preloadFile(url){if(ctx)return void loadSong(url);if(!rawCache.has(url)&&!songCache.has(url))rawCache.set(url,fetch(url).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null))}
function loadSong(url){if(!songCache.has(url)){const raw=rawCache.get(url)||fetch(url).then(r=>r.ok?r.arrayBuffer():null);rawCache.delete(url);songCache.set(url,raw.then(b=>b?ctx.decodeAudioData(b):null).catch(()=>null))}return songCache.get(url)}
function findEvents(buf,maxDur){const sr=buf.sampleRate,F=1024,n=Math.min(buf.length,Math.floor(maxDur*sr)),chs=[...Array(buf.numberOfChannels)].map((_,c)=>buf.getChannelData(c));
 const nf=Math.floor(n/F),E=new Float32Array(nf),Lo=new Float32Array(nf),a=1-Math.exp(-2*Math.PI*150/sr);let lp=0;
 for(let f=0;f<nf;f++){let e=0,l=0;for(let i=f*F;i<(f+1)*F;i++){let x=0;for(const c of chs)x+=c[i];x/=chs.length;lp+=a*(x-lp);e+=x*x;l+=lp*lp}E[f]=e;Lo[f]=l}
 const fps=sr/F,maxE=Math.max(...E),ev=[];let last=-9;
 for(let f=8;f<nf;f++){let m=0;for(let j=f-8;j<f;j++)m+=E[j];m/=8;const t=f/fps;if(E[f]>m*1.7&&E[f]>maxE*.08&&t-last>.2){ev.push({t,k:'hit'});last=t}}
 const W=Math.round(.5*fps),P=Math.round(1*fps),avg=new Float32Array(nf);for(let f=0;f<nf;f++){let m=0,c=0;for(let j=f;j<Math.min(nf,f+W);j++){m+=Lo[j];c++}avg[f]=m/c}
 const top=Math.max(...avg);let lastB=-9;
 for(let f=P;f<nf;f++){let pre=0;for(let j=f-P;j<f;j++)pre+=Lo[j];pre/=P;const t=f/fps;if(avg[f]>top*.55&&avg[f]>pre*2.2&&t-lastB>2){ev.push({t,k:'big'});lastB=t}}
 return ev.filter(e=>e.k==='big'||!ev.some(b=>b.k==='big'&&Math.abs(b.t-e.t)<.25)).sort((x,y)=>x.t-y.t)}
export async function playFile(url,{maxDur=16,v=1,at=0,from=0}={}){if(!ctx)return null;
 const buf=await loadSong(url);if(!buf)return null;if(!songEv.has(buf))songEv.set(buf,findEvents(buf,maxDur));
 const t=T()+.02+at,src=ctx.createBufferSource(),g=ctx.createGain(),an=ctx.createAnalyser();an.fftSize=1024;an.smoothingTimeConstant=.25;src.buffer=buf;chain(src,g,master);g.connect(an);
 const dur=Math.min(buf.duration-from,maxDur);g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,t+Math.max(0,dur-.8));g.gain.linearRampToValueAtTime(.0001,t+dur);src.start(t,from);src.stop(t+dur+.05);
 // one song at a time: a new one fades the last one out
 curSong?.stop();const song={an,dur:at+dur,pos:()=>ctx.state==='running'?ctx.currentTime-(t-at):null,events:songEv.get(buf),stop:()=>{if(curSong===song)curSong=null;try{g.gain.setTargetAtTime(.0001,T(),.1);src.stop(T()+.4)}catch{}}};curSong=song;return song}

// ---------- rage beats for the newer secret effects (all original, made right here) ----------
// 150 BPM: one beat = 0.4 s. 0-1.2 riser, 1.2-6.0 the lead, 6.0-6.8 the hush, 6.8 the drop, 12.4 out, 12.8 end.
// rageEvents(kind) is the same timeline as a list the visuals follow: [t,'lead',note] [t,'beat'] [t,'hush'] [t,'drop']
// [t,'kick'] [t,'snare'] [t,'roll'] [t,'out']. Works with sound off too.
export const RAGE={beat:.4,lead:1.2,hush:6,drop:6.8,out:12.4,end:12.8};
const mtof=m=>440*Math.pow(2,(m-69)/12);
const RIFF={
 abduct:{root:49,lead:[12,15,19,22,24,22,19,15,12,15,19,22,27,24,22,19],bass:[0,0,-2,-5]},
 flatline:{root:41,lead:[24,24,27,24,31,29,27,24],bass:[0,0,3,-4]},
 rockstar:{root:40,lead:[12,15,17,19,22,19,17,15,12,15,17,22,24,22,19,17],bass:[0,0,3,5]},
 turbo:{root:43,lead:[12,15,17,19,22,19,17,15,12,15,17,19,24,22,19,17],bass:[0,0,-4,-2]},
 halo:{root:38,lead:[12,13,17,12,19,17,13,12,12,13,17,20,19,17,13,10],bass:[0,0,1,-2]},
 horizon:{root:45,lead:[12,19,24,19,15,19,22,19,12,19,24,27,26,22,19,15],bass:[0,-4,-2,-7]},
 totem:{root:42,lead:[24,24,22,24,27,24,22,19],bass:[0,0,-2,3]},
 // Black Rackstar (owner): dark, low and minor, heavy distorted 808s
 blackrack:{root:37,lead:[12,13,15,12,19,18,15,13,12,13,15,20,19,15,13,8],bass:[0,0,-4,-2]}};
const E8=RAGE.beat/2;
export function rageEvents(kind){const R=RIFF[kind]||RIFF.abduct,ev=[];
 for(let i=0;i<24;i++){const t=RAGE.lead+i*E8;ev.push([t,'lead',R.lead[i%R.lead.length]]);if(i%2===0)ev.push([t,'beat'])}
 ev.push([RAGE.hush,'hush'],[RAGE.drop,'drop']);
 for(let i=0;i<28;i++){const t=RAGE.drop+i*E8;if(t>=RAGE.out-.01)break;const e=i%8,bar=i>>3;
  if(e===0||e===3||e===6||(bar%2&&e===5))ev.push([t,'kick',R.bass[bar%4]]);if(e===4)ev.push([t,'snare']);if(e===7&&bar%2===0)ev.push([t,'roll']);
  ev.push([t,'lead',R.lead[(i+24)%R.lead.length]])}
 ev.push([RAGE.out,'out']);return ev.sort((a,b)=>a[0]-b[0])}
function rKick(t,out,v=1){const o=osc('sine',150),g=ctx.createGain();o.frequency.setValueAtTime(160,t);o.frequency.exponentialRampToValueAtTime(42,t+.12);chain(o,g,out);env(g,.9*v,.002,.32,t);o.start(t);o.stop(t+.4)}
function rClap(t,out,wet,v=1){for(let i=0;i<3;i++){const at=t+i*.011,n=noise(white),f=filt('bandpass',1400,1.1),g=ctx.createGain();chain(n,f,g,out);g.connect(wet);env(g,.42*v,.001,i===2?.16:.02,at);n.start(at);n.stop(at+.2)}}
function rHat(t,out,v=1){const n=noise(white),f=filt('highpass',8000,.7),g=ctx.createGain();chain(n,f,g,out);env(g,.08*v,.001,.03,t);n.start(t);n.stop(t+.05)}
function r808(t,f,len,out,v=1){const o=ctx.createOscillator(),ws=ctx.createWaveShaper(),lp=filt('lowpass',700,.7),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(f*1.9,t);o.frequency.exponentialRampToValueAtTime(f,t+.05);
 ws.curve=crunchCurve();chain(o,ws,lp,g,out);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.6*v,t+.006);g.gain.setValueAtTime(.55*v,t+len*.7);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.start(t);o.stop(t+len+.05)}
function rRiser(t,d,out,v=1){const n=noise(white),f=filt('bandpass',300,1.4),g=ctx.createGain();f.frequency.setValueAtTime(300,t);f.frequency.exponentialRampToValueAtTime(7000,t+d);chain(n,f,g,out);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.22*v,t+d*.95);g.gain.exponentialRampToValueAtTime(.0001,t+d+.05);n.start(t);n.stop(t+d+.1)}
// leads
function lSaw(t,f,d,out,wet,v,open){const lp=filt('lowpass',600+open*4200,2),g=ctx.createGain(),vib=osc('sine',5.6),vg=ctx.createGain();vg.gain.value=f*.012;vib.connect(vg);chain(lp,g,out);g.connect(wet);
 for(const [ty,dt] of [['sawtooth',-9],['square',7],['sawtooth',3]]){const o=osc(ty,f);o.detune.value=dt;vg.connect(o.frequency);o.connect(lp);o.start(t);o.stop(t+d+.1)}vib.start(t);vib.stop(t+d+.1);env(g,.07*v,.006,d,t)}
function lBeep(t,f,d,out,wet,v){const o=osc('sine',f),o2=osc('triangle',f*2),g=ctx.createGain();o.connect(g);o2.connect(g);chain(g,out);g.connect(wet);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16*v,t+.004);g.gain.setValueAtTime(.16*v,t+d*.8);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.start(t);o.stop(t+d+.02);o2.start(t);o2.stop(t+d+.02)}
function lPluck(t,f,d,out,wet,v){const ws=ctx.createWaveShaper(),k=new Float32Array(512);for(let i=0;i<512;i++){const x=i/255.5-1;k[i]=Math.tanh(x*8)}ws.curve=k;const lp=filt('lowpass',3200,1.2),g=ctx.createGain();lp.frequency.setValueAtTime(5200,t);lp.frequency.exponentialRampToValueAtTime(900,t+d);chain(ws,lp,g,out);g.connect(wet);
 for(const m of [1,1.5,2]){const o=osc('sawtooth',f*m);o.detune.value=(Math.random()-.5)*12;o.connect(ws);o.start(t);o.stop(t+d+.05)}env(g,.06*v,.003,d,t)}
function lBell(t,f,d,out,wet,v){for(const [m,g0,dd] of [[1,.5,1.6],[2.01,.26,1.1],[2.76,.14,.8],[4.07,.08,.5],[.5,.12,1.4]]){const o=osc('sine',f*m),g=ctx.createGain();chain(o,g,out);g.connect(wet);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(g0*.3*v,t+.003);g.gain.exponentialRampToValueAtTime(.0001,t+dd*Math.min(1.4,d*3));o.start(t);o.stop(t+dd*1.4+.05)}}
// dark lead: detuned saws pushed through distortion, the filter opens up into the drop
function lRack(t,f,d,out,wet,v,open){const ws=ctx.createWaveShaper(),k=new Float32Array(512);for(let i=0;i<512;i++){const x=i/255.5-1;k[i]=Math.tanh(x*4)}ws.curve=k;const lp=filt('lowpass',400+open*2600,3),g=ctx.createGain();chain(ws,lp,g,out);g.connect(wet);
 for(const [ty,dt,m] of [['sawtooth',-14,1],['sawtooth',12,1],['square',0,.5]]){const o=osc(ty,f*m);o.detune.value=dt;o.frequency.setValueAtTime(f*m*1.02,t);o.frequency.exponentialRampToValueAtTime(f*m,t+.05);o.connect(ws);o.start(t);o.stop(t+d+.08)}env(g,.06*v,.004,d,t)}
const LEADS={blackrack:lRack,abduct:lSaw,flatline:lBeep,rockstar:lPluck,turbo:lBell,halo:lSaw,horizon:lBell,totem:lBeep};
// play a rage beat; returns {pos,dur,stop,riff:true} like playFile so the effect follows its clock
export function rageSong(kind,v=1){if(!ctx)return null;const R=RIFF[kind]||RIFF.abduct,t0=T()+.04,bus=ctx.createGain(),wet=ctx.createGain();bus.gain.value=v;wet.gain.value=.5*v;bus.connect(master);wet.connect(verb());
 const lead=LEADS[kind]||lSaw,ev=rageEvents(kind);
 rRiser(t0,RAGE.lead,bus,.8);{const s=osc('sawtooth',mtof(R.root-24)),lp=filt('lowpass',120,3),g=ctx.createGain();lp.frequency.setValueAtTime(90,t0);lp.frequency.exponentialRampToValueAtTime(900,t0+RAGE.lead);chain(s,lp,g,bus);env(g,.16,RAGE.lead*.8,.3,t0);s.start(t0);s.stop(t0+RAGE.lead+.4)}
 for(const [t,k,a] of ev){const at=t0+t,dropped=t>=RAGE.drop;
  if(k==='lead'){const open=dropped?1:Math.min(1,(t-RAGE.lead)/(RAGE.hush-RAGE.lead));lead(at,mtof(R.root+a),kind==='flatline'||kind==='totem'?.12:E8*.95,bus,wet,dropped?1.1:.8,open);
   if(!dropped&&t>=3.6){const i=Math.round((t-RAGE.lead)/E8);rHat(at,bus,i%2?.6:1);if(i%4===2)rClap(at,bus,wet,.7)}if(dropped)rHat(at,bus,.8)}
  else if(k==='kick'){rKick(at,bus,kind==='blackrack'?1.15:1);r808(at,mtof(R.root-24+a),kind==='blackrack'?.62:.42,bus,kind==='blackrack'?1.25:1)}
  else if(k==='snare')rClap(at,bus,wet,1);
  else if(k==='roll')for(let i=1;i<4;i++)rHat(at+i*E8/4,bus,.7);
  else if(k==='drop'){const n=noise(white),f=filt('bandpass',4800,.5),g=ctx.createGain();chain(n,f,g,bus);g.connect(wet);env(g,.3,.003,1.3,at);n.start(at);n.stop(at+1.4);r808(at,mtof(R.root-24),1.2,bus,1.1)}}
 // the hush: the beat cuts, a riser pulls into the drop; each beat has its own hush sound
 const h=t0+RAGE.hush;rRiser(h+.1,RAGE.drop-RAGE.hush-.1,bus,1);
 if(kind==='flatline'){const o=osc('sine',mtof(R.root+36)),g=ctx.createGain();chain(o,g,bus);g.gain.setValueAtTime(.0001,h);g.gain.exponentialRampToValueAtTime(.14,h+.01);g.gain.setValueAtTime(.14,h+.7);g.gain.exponentialRampToValueAtTime(.0001,h+.78);o.start(h);o.stop(h+.8)}
 if(kind==='turbo'){for(let i=0;i<3;i++){const at=h+i*.24,o=osc('sawtooth',55),lp=filt('lowpass',900,4),g=ctx.createGain();o.frequency.setValueAtTime(55,at);o.frequency.exponentialRampToValueAtTime(190+i*40,at+.18);o.frequency.exponentialRampToValueAtTime(70,at+.24);chain(o,lp,g,bus);env(g,.2,.02,.2,at);o.start(at);o.stop(at+.26)}}
 if(kind==='rockstar'){const sh=ctx.createWaveShaper(),k2=new Float32Array(512);for(let i=0;i<512;i++){const x=i/255.5-1;k2[i]=Math.tanh(x*7)}sh.curve=k2;const lp=filt('lowpass',2600,.8),g=ctx.createGain();chain(sh,lp,g,bus);g.connect(wet);
  for(const m of [1,1.5,2]){const o=osc('sawtooth',mtof(R.root)*m);o.connect(sh);o.start(h);o.stop(h+.8)}g.gain.setValueAtTime(.0001,h);g.gain.exponentialRampToValueAtTime(.16,h+.01);g.gain.exponentialRampToValueAtTime(.0001,h+.78)}
 // Black Rackstar: a tape-stop down into a sub drop, then silence before the hit
 if(kind==='blackrack'){const sh=ctx.createWaveShaper(),k3=new Float32Array(512);for(let i=0;i<512;i++){const x=i/255.5-1;k3[i]=Math.tanh(x*5)}sh.curve=k3;const lp=filt('lowpass',1800,1),g=ctx.createGain();chain(sh,lp,g,bus);g.connect(wet);
  for(const m of [1,1.01,.5]){const o=osc('sawtooth',mtof(R.root+12)*m);o.frequency.setValueAtTime(mtof(R.root+12)*m,h);o.frequency.exponentialRampToValueAtTime(mtof(R.root-12)*m,h+.6);o.connect(sh);o.start(h);o.stop(h+.66)}g.gain.setValueAtTime(.0001,h);g.gain.exponentialRampToValueAtTime(.14,h+.01);g.gain.setValueAtTime(.14,h+.5);g.gain.exponentialRampToValueAtTime(.0001,h+.64);
  const sub=osc('sine',mtof(R.root-12)),sg=ctx.createGain();sub.frequency.setValueAtTime(mtof(R.root-12),h);sub.frequency.exponentialRampToValueAtTime(28,h+.75);chain(sub,sg,bus);env(sg,.5,.01,.72,h);sub.start(h);sub.stop(h+.8)}
 if(kind==='abduct'){const o=osc('sine',300),g=ctx.createGain(),l=osc('sine',9),lg=ctx.createGain();lg.gain.value=120;l.connect(lg);lg.connect(o.frequency);o.frequency.setValueAtTime(300,h);o.frequency.exponentialRampToValueAtTime(1400,h+.8);chain(o,g,bus);g.connect(wet);env(g,.08,.05,.7,h);o.start(h);o.stop(h+.8);l.start(h);l.stop(h+.8)}
 const dur=RAGE.end+.4,song={dur,riff:true,pos:()=>ctx.state==='running'?Math.max(0,ctx.currentTime-t0):null,stop:()=>{try{bus.gain.setTargetAtTime(.0001,T(),.08);wet.gain.setTargetAtTime(.0001,T(),.08)}catch{}}};return song}
