// Nova Movies opening: a short cinematic Nova "N" intro, then the "Who's watching?" picker.
// Plays once per tab session; click or press any key to skip. Original Nova animation and sound.
const KEY='nova-movies-intro-at';
const reduced=()=>{try{return localStorage.getItem('nova_reduce_motion')==='true'||matchMedia('(prefers-reduced-motion: reduce)').matches}catch{return false}};
const el=(tag,cls,html)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(html)n.innerHTML=html;return n};

function css(){if(document.querySelector('link[data-movie-intro]'))return;const l=document.createElement('link');l.rel='stylesheet';l.href='/src/movie-intro.css?v=3';l.dataset.movieIntro='';document.head.append(l)}

// A soft original "whoom": a low swell, a bright shimmer and a deep hit as the N lands.
function sound(){
 try{if(localStorage.getItem('nova_movie_intro_sound')==='off')return}catch{}
 try{
  const ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();const t=ac.currentTime+.05,out=ac.createGain();out.gain.value=.32;out.connect(ac.destination);
  const tone=(f1,f2,start,len,type,vol)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f1,t+start);o.frequency.exponentialRampToValueAtTime(f2,t+start+len);g.gain.setValueAtTime(.0001,t+start);g.gain.exponentialRampToValueAtTime(vol,t+start+len*.35);g.gain.exponentialRampToValueAtTime(.0001,t+start+len);o.connect(g).connect(out);o.start(t+start);o.stop(t+start+len+.05)};
  tone(48,62,0,1.1,'sine',.5);tone(220,330,.05,.9,'triangle',.05);tone(660,990,.25,.8,'sine',.035);tone(70,38,.95,1.4,'sine',.9);tone(140,70,.95,.9,'triangle',.12);
  const noise=ac.createBufferSource(),buf=ac.createBuffer(1,ac.sampleRate*1.6,ac.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;noise.buffer=buf;
  const bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=.8;bp.frequency.setValueAtTime(400,t);bp.frequency.exponentialRampToValueAtTime(5000,t+1);const ng=ac.createGain();ng.gain.setValueAtTime(.0001,t);ng.gain.exponentialRampToValueAtTime(.12,t+.9);ng.gain.exponentialRampToValueAtTime(.0001,t+1.5);noise.connect(bp).connect(ng).connect(out);noise.start(t);noise.stop(t+1.6);
  setTimeout(()=>ac.close().catch(()=>{}),4000);
 }catch{}
}

function intro(){
 return new Promise(resolve=>{
  const root=el('div','nmi nmi-minimal');root.setAttribute('aria-label','Nova Movies');
  const word=el('div','nmi-minimal-word');word.textContent='NOVA';
  const caption=el('span','nmi-minimal-caption');caption.textContent='MOVIES';
  const skip=el('button','nmi-skip','Skip');skip.type='button';root.append(word,caption,skip);document.body.append(root);
  let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);removeEventListener('keydown',finish);root.classList.add('is-out');setTimeout(()=>{root.remove();resolve()},250)};
  const timer=setTimeout(finish,950);root.addEventListener('click',finish);addEventListener('keydown',finish);requestAnimationFrame(()=>root.classList.add('is-play'));
 });
}

// "Who's watching?" picker: reuse Nova Movies' own profile section, styled and animated.
function showPicker(){
 const profiles=document.getElementById('movie-profiles');if(!profiles)return;
 profiles.classList.add('nmp');profiles.hidden=false;
}

export async function playMovieIntro({force=false}={}){
 css();
 let seen=0;try{seen=Number(sessionStorage.getItem(KEY))||0}catch{}
 const fresh=force||Date.now()-seen>30*60*1000;
 // The picker always gets the new look, even when the intro is skipped and Nova Movies shows it itself.
 const profiles=document.getElementById('movie-profiles');if(profiles){const keep=profiles.hidden;showPicker();if(!fresh)profiles.hidden=keep}
 if(fresh&&!reduced()){try{sessionStorage.setItem(KEY,String(Date.now()))}catch{};await intro()}
 if(fresh)showPicker();
}
playMovieIntro();
