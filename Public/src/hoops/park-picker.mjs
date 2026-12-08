// "Where do you want to play?" — shown after Enter the park.
// Servers: the one public park (15 players), with a live player count.
// Private games: join with a code, or host one and share its code.
// Resolves {room, label, code?} or {offline:true}.
import {PUBLIC_ROOM,MAX_PLAYERS,watchRoom,hostPrivate,checkRoom,onlineReady,cleanCode} from './net-fire.mjs?v=4';

const ALPHA='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const h=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};

export function pickPark({presetCode=''}={}){return new Promise(done=>{
 const wrap=h('div','pk');wrap.setAttribute('role','dialog');wrap.setAttribute('aria-label','Choose where to play');
 const card=h('div','pk-card');wrap.append(card);
 const head=h('header','pk-head');head.append(h('h2',null,'Where do you want to play?'));const x=h('button','pk-x','×');x.type='button';x.setAttribute('aria-label','Back');head.append(x);
 const tabs=h('nav','pk-tabs');const tS=h('button','on','Servers'),tP=h('button',null,'Private games');for(const t of [tS,tP]){t.type='button';tabs.append(t)}
 const note=h('p','pk-note');note.hidden=true;
 // ---- servers ----
 const pS=h('section','pk-pane');
 const row=h('div','pk-server');const dot=h('i','pk-dot');const info=h('div','pk-info');const nm=h('b',null,'Server 1');const sub=h('small',null,'Nova Park · everyone welcome');info.append(nm,sub);
 const meter=h('div','pk-meter');const fill=h('span');meter.append(fill);const cnt=h('em','pk-count','…');
 const joinS=h('button','hm-cta pk-join','Join');joinS.type='button';
 row.append(dot,info,h('div','pk-load'),joinS);row.querySelector('.pk-load').append(cnt,meter);pS.append(row);
 // ---- private ----
 const pP=h('section','pk-pane');pP.hidden=true;
 const jl=h('label','hm-label','Join a private game');const jr=h('div','pk-code-row');const inp=h('input','hm-input pk-code-in');inp.maxLength=5;inp.placeholder='CODE';inp.autocomplete='off';inp.spellcheck=false;
 const joinP=h('button','hm-cta pk-join','Join');joinP.type='button';jr.append(inp,joinP);
 const or=h('div','pk-or');or.append(h('span',null,'or'));
 const hostB=h('button','hm-ghost pk-host','Host private game');hostB.type='button';
 const made=h('div','pk-made');made.hidden=true;const codeBig=h('b','pk-code');const copy=h('button','hm-ghost pk-copy','Copy code');copy.type='button';
 const goP=h('button','hm-cta pk-join','Start');goP.type='button';made.append(h('small',null,'Your game code — friends type it in Private games'),codeBig,copy,goP);
 pP.append(jl,jr,or,hostB,made);
 const foot=h('footer','pk-foot');const off=h('button','pk-offline','Play offline with bots');off.type='button';foot.append(off);
 card.append(head,tabs,note,pS,pP,foot);document.body.append(wrap);
 requestAnimationFrame(()=>wrap.classList.add('in'));

 let online=null,stopWatch=()=>{},full=false,busy=false;
 const say=(t,bad)=>{note.textContent=t||'';note.hidden=!t;note.classList.toggle('bad',!!bad)};
 const finish=v=>{stopWatch();wrap.classList.remove('in');wrap.classList.add('out');setTimeout(()=>wrap.remove(),220);removeEventListener('keydown',esc,true);done(v)};
 const esc=e=>{if(e.key==='Escape'){e.stopPropagation();finish(null)}};addEventListener('keydown',esc,true);
 const tab=p=>{tS.classList.toggle('on',p===pS);tP.classList.toggle('on',p===pP);pS.hidden=p!==pS;pP.hidden=p!==pP;say('');if(p===pP)setTimeout(()=>inp.focus(),30)};
 tS.onclick=()=>tab(pS);tP.onclick=()=>tab(pP);x.onclick=()=>finish(null);off.onclick=()=>finish({offline:true});
 const paint=n=>{if(n==null){cnt.textContent=online===false?'Online':'—';fill.style.width='0';full=false;return}
  cnt.textContent=n+' / '+MAX_PLAYERS+' online';fill.style.width=Math.min(100,n/MAX_PLAYERS*100)+'%';full=n>=MAX_PLAYERS;
  row.classList.toggle('full',full);joinS.textContent=full?'Full':'Join';joinS.disabled=full;dot.classList.toggle('busy',n>0)};
 onlineReady().then(ok=>{online=ok;if(ok)stopWatch=watchRoom(PUBLIC_ROOM,paint);else{paint(null);say('Sign in to Nova so your friends can see you on school Wi-Fi. Without an account the game tries a direct link, which many schools block.')}});
 joinS.onclick=()=>{if(!full)finish({room:PUBLIC_ROOM,label:'Server 1'})};
 inp.oninput=()=>{const v=cleanCode(inp.value);if(v!==inp.value)inp.value=v};
 inp.onkeydown=e=>{if(e.key==='Enter')joinP.click()};
 joinP.onclick=async()=>{const code=cleanCode(inp.value);if(code.length!==5){say('Codes are 5 letters and numbers.',true);return}if(busy)return;busy=true;joinP.disabled=true;say('Looking for '+code+'…');
  try{if(online){const n=await checkRoom(code);if(n>=MAX_PLAYERS)throw Error('That game is full ('+MAX_PLAYERS+'/'+MAX_PLAYERS+').')}finish({room:code,label:'Private game',code})}
  catch(e){say(e.message||'Could not join.',true)}finally{busy=false;joinP.disabled=false}};
 let myCode='';
 hostB.onclick=async()=>{if(busy)return;busy=true;hostB.disabled=true;say('Making your game…');
  try{myCode=online?await hostPrivate():Array.from({length:5},()=>ALPHA[Math.random()*ALPHA.length|0]).join('');codeBig.textContent=myCode;made.hidden=false;hostB.hidden=true;say('')}
  catch(e){say(e.message||'Could not host a game.',true)}finally{busy=false;hostB.disabled=false}};
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(myCode);copy.textContent='Copied'}catch{copy.textContent=myCode}setTimeout(()=>copy.textContent='Copy code',1600)};
 goP.onclick=()=>finish({room:myCode,label:'Private game',code:myCode,hosting:true});
 const pre=cleanCode(presetCode);if(pre.length===5){tab(pP);inp.value=pre}
})}
