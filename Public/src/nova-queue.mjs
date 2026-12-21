import {createQueueAdmission} from './queue-admission.mjs';
import {mountQueueLounge} from './queue-lounge.mjs';
import {ownerQueueView,queueActivity} from './queue-owner-view.mjs';
import {db} from './account-firebase.js';
import {ref,onValue} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
import {mountQueueChat} from './queue-chat.mjs';
// Nova player queue (browser side). Keeps Nova to a set number of players at once.
// The server decides who is in; this file heartbeats, shows the queue screen, and gives
// owners a panel to manage the line. Admission requires a server-confirmed lease.
import {control} from './control-client.js';
import {auth} from './account-firebase.js';

const previewOnly=['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).has('queue-preview');
const ACTIVE_BEAT=55000,WAIT_POLL=12000,STAFF_POLL=8000;
// A duplicated browser tab copies sessionStorage; each document needs its own queue lease.
const tab=typeof crypto.randomUUID==='function'?crypto.randomUUID():'tab'+Math.random().toString(36).slice(2,22);
let disposeQueueChat,disposeOwnerChat,ownerChat,lounge,queueBadge,loungeItem=null,queuePresence='';
function updateQueuePresence(){
 const activity=loungeItem?.kind==='ai'?'Using Nova AI':loungeItem?'Playing '+loungeItem.name:'';
 const label=state?.state==='waiting'
  ? (activity?'In queue: '+activity[0].toLowerCase()+activity.slice(1):'In queue')
  : state?.state==='active'?activity:'';
 if(label===queuePresence)return;
 queuePresence=label;window.novaQueueActivity=label;window.dispatchEvent(new Event('nova-queue-activity'));
}
function paintQueueBadge(s){if(s?.staff&&!lounge?.playing)return;style();if(!queueBadge){queueBadge=el('div','nq-player-status');queueBadge.setAttribute('role','status');document.body.append(queueBadge)}const waiting=s?.state==='waiting';queueBadge.dataset.state=waiting?'waiting':'active';const label=el('strong',null,waiting?'In queue · #'+(s.position||'…'):'You’re in Nova');const detail=el('small',null,loungeItem?.kind==='ai'?'Using Nova AI':loungeItem?'Playing '+loungeItem.name:waiting?'Your spot updates automatically':s?.enabled?s.online+'/'+s.max+' players':'Queue is off');queueBadge.replaceChildren(label,detail);}

let queueBusy=false,signalTimer=0,stopSignal=()=>{},stopOwner=()=>{},ownerWatching=false,ownerLive=false;
const admission=createQueueAdmission();let checking=null,accountUid=null,leaseTimer=0;
const gatedElements=new Map();
let state=null,timer=0,hiddenAt=document.hidden?Date.now():0,token='',overlay=null,panel=null,pill=null,closing=false;

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const initials=name=>String(name||'?').trim().split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase()||'?';
function avatar(p,size='md'){const a=el('span','nq-av '+size);if(p?.photo&&/^(https:\/\/|\/|data:image\/)/.test(p.photo)){const i=el('img');i.src=p.photo;i.alt='';i.referrerPolicy='no-referrer';i.onerror=()=>{i.remove();a.textContent=initials(p.name)};a.append(i)}else a.textContent=initials(p?.name);return a}
const since=t=>{const m=Math.max(0,Math.round((Date.now()-t)/60000));return m<1?'just now':m<60?m+' min':Math.floor(m/60)+'h '+(m%60)+'m'};

function style(){if(document.getElementById('nova-queue-style'))return;const l=document.createElement('link');l.id='nova-queue-style';l.rel='stylesheet';l.href='/src/nova-queue.css?v=20261213-home-only';document.head.append(l)}

async function call(action,extra={}){
 const hiddenFor=document.hidden&&hiddenAt?Date.now()-hiddenAt:0;
 const res=await control(action,{tab,hiddenFor,...extra});
 try{token=await auth.currentUser?.getIdToken()||token}catch{}
 return res;
}
function watchQueueSignal(){stopSignal();let first=true;stopSignal=onValue(ref(db,'novaQueueSignal'),()=>{if(first){first=false;return}clearTimeout(signalTimer);signalTimer=setTimeout(()=>{if(!document.hidden)tick()},250)},()=>{});}
function schedule(ms){clearTimeout(timer);timer=setTimeout(tick,ms)}
async function tick(){
 if(closing||previewOnly||queueBusy||!accountUid)return;queueBusy=true;const generation=admission.generation;
 try{const next=await call(admission.action());if(admission.accept(next,generation))apply(next)}
 catch{if(admission.current(generation)){if(!admission.canEnter()&&state?.state!=='waiting')showAdmissionCheck(true);schedule(4000)}}finally{queueBusy=false;if(!admission.current(generation))schedule(0)}
}
function showAdmissionCheck(failed=false){
 style();if(!checking){checking=el('div','nq-checking');checking.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;background:#090a0c;color:#eee;padding:24px;box-sizing:border-box';checking.setAttribute('role','dialog');checking.setAttribute('aria-modal','true');checking.innerHTML='<section><img src="/Nova12.png" alt=""><h2></h2><p></p><button type="button">Retry connection</button></section>';checking.querySelector('button').onclick=()=>tick();document.body.append(checking)}
 checking.querySelector('h2').textContent=failed?'Reconnecting to the queue':'Checking your Nova spot';checking.querySelector('p').textContent=failed?'Your entry has not been confirmed. Nova will retry automatically.':'Please wait while Nova checks for an available spot.';checking.querySelector('button').hidden=!failed;
 for(const child of document.body.children)if(child!==checking&&!gatedElements.has(child)){gatedElements.set(child,child.inert);child.inert=true}
}
function hideAdmissionCheck(){checking?.remove();checking=null;for(const [child,inert]of gatedElements)child.inert=inert;gatedElements.clear()}
function apply(next){if(next.state!=='approval'&&state?.state!=='approval'&&Number(next.revision)<Number(state?.revision))return;
 if(next.state==='approval'){clearTimeout(leaseTimer);state=next;updateQueuePresence();hideAdmissionCheck();hideQueue(false,true);queueBadge?.remove();queueBadge=null;void import('./account-approval-gate.mjs').then(m=>m.waitForAccountApproval()).then(()=>tick()).catch(()=>schedule(4000));schedule(12000);return}
 clearTimeout(leaseTimer);if(next.state==='active')leaseTimer=setTimeout(()=>{if(!admission.canEnter()){showAdmissionCheck(true);tick()}},150000);
 const was=state?.state;state=next;window.dispatchEvent(new CustomEvent('nova-queue-state',{detail:{state:next.state}}));updateQueuePresence();if(next.staff&&!ownerWatching&&!previewOnly){ownerWatching=true;const ownerGeneration=admission.generation,ownerUid=accountUid;stopOwner=onValue(ref(db,'novaQueue'),snap=>{if(!admission.current(ownerGeneration)||accountUid!==ownerUid)return;ownerLive=true;apply(ownerQueueView(snap.val()||{},ownerUid))},()=>{ownerLive=false})}if(!next.staff&&ownerWatching){stopOwner();ownerWatching=false;ownerLive=false;pill?.remove();pill=null;panel?.remove();panel=null}window.dispatchEvent(new CustomEvent('nova-queue-status',{detail:{enabled:next.enabled,max:next.max}}));
 lounge?.update(next);if(next.state==='none'){showAdmissionCheck();schedule(1500);return}paintQueueBadge(next);
 if(next.state==='waiting'){showQueue(next);hideAdmissionCheck();schedule(WAIT_POLL)}
 else{hideAdmissionCheck();if(was==='waiting')hideQueue(true);schedule(next.staff&&panel&&!panel.hidden&&!ownerLive?STAFF_POLL:ACTIVE_BEAT)}
 if(next.staff){showPill(next);if(panel&&!panel.hidden)paintPanel(next)}
}

// ---------- queue screen ----------
function showQueue(s){
 window.NovaHomeBoot?.hide();style();
 if(!overlay){
  overlay=el('div','nq-overlay');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Nova queue');
  overlay.innerHTML=`<div class="nq-top"><span class="nq-brand"><img src="/Nova12.png" alt="" onerror="this.remove()">Nova</span><button class="nq-btn ghost chat" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg>Queue chat ↘</button></div>
   <div class="nq-shell"><section class="nq-main"><p class="nq-label">YOU’RE ON THE LIST</p><h1 class="nq-title">Good things are worth<br>a little wait.</h1><span class="nq-position-label">Your place in line</span><b class="nq-num">–</b><p class="nq-note"></p>
    <ol class="nq-line" aria-label="Your place in line"></ol></section>
   <aside class="nq-side"><p class="nq-label">Players online</p><p class="nq-count"><b class="nq-online">–</b><span class="nq-max">/ 15</span><em class="nq-status"></em></p><div class="nq-meter" aria-hidden="true"></div>
    <dl class="nq-stats"><div><dt>Waiting</dt><dd class="nq-waiting">–</dd></div><div><dt>Away limit</dt><dd class="nq-idle">20 min</dd></div></dl>
    <p class="nq-hint">A spot opens when someone closes Nova or is away too long. Keep this tab open and you'll get in on your own.</p></aside></div>
   <div class="nq-chat" hidden><header><b>Chat</b><button type="button" class="nq-x" aria-label="Close chat">×</button></header><iframe title="Nova Chat" loading="lazy"></iframe></div>`;
  overlay.querySelector('.chat').onclick=()=>{const c=overlay.querySelector('.nq-chat');const f=c.querySelector('iframe');if(!f.src)f.src='/chat.html';c.hidden=!c.hidden};
  overlay.querySelector('.nq-x').onclick=()=>{overlay.querySelector('.nq-chat').hidden=true};
  const room=el('section','nq-room');overlay.querySelector('.nq-shell').append(room);disposeQueueChat=mountQueueChat(room,{preview:previewOnly});overlay.querySelector('.chat').onclick=()=>{room.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth',block:'center'});room.querySelector('input').focus({preventScroll:true})};document.body.append(overlay);document.documentElement.classList.add('nova-queued');lounge=mountQueueLounge(overlay,{onActiveExit:()=>hideQueue(false,true),onPlaying:(_name,item)=>{loungeItem=item||null;updateQueuePresence();paintQueueBadge(state)}});
  requestAnimationFrame(()=>overlay.classList.add('in'));
 }
 const q=k=>overlay.querySelector(k);
 q('.nq-num').textContent=s.position||'…';
 q('.nq-note').textContent=s.reason==='idle'?'You were away from Nova for a while, so your spot went to someone waiting. You’re back in line.':s.reason==='owner'?'A Nova owner moved you back into the line to make room.':s.position===1?'You’re next. You’ll get in as soon as a spot opens.':'Nova is full right now. The line moves as people leave.';
 const line=q('.nq-line'),nextRows=[[s.ahead,'Next in'],[s.me,'You'],[s.behind,'Behind you']].filter(([p])=>p);const rowSignature=JSON.stringify(nextRows);
 if(line.novaRows!==rowSignature){line.novaRows=rowSignature;const previous=new Map([...line.children].map(n=>[n.dataset.uid,n])),nodes=[];for(const [p,tag]of nextRows){const key=p.uid||tag,signature=JSON.stringify([p,tag]);let li=previous.get(key);if(!li||li.novaSignature!==signature){li=el('li',tag==='You'?'me':'');li.dataset.uid=key;li.novaSignature=signature;li.append(el('span','nq-rank',String(p.position)),avatar(p),el('span','nq-name',tag==='You'?'You':p.name),el('span','nq-tag',tag==='You'?'':tag))}nodes.push(li)}line.replaceChildren(...nodes)}
 q('.nq-online').textContent=s.online;q('.nq-max').textContent='/ '+s.max;
 const meter=q('.nq-meter');if(s.max<=60){if(meter.childElementCount!==s.max){meter.replaceChildren(...Array.from({length:s.max},()=>el('i')))}meter.classList.remove('bar');[...meter.children].forEach((c,i)=>c.classList.toggle('on',i<s.online))}else{meter.classList.add('bar');meter.replaceChildren(el('i','on'));meter.firstChild.style.width=Math.min(100,s.online/s.max*100)+'%'}
 q('.nq-status').textContent=s.online>=s.max?'Full':s.max-s.online+' open';
 q('.nq-status').classList.toggle('full',s.online>=s.max);
 q('.nq-waiting').textContent=s.waiting;q('.nq-idle').textContent=s.idleMinutes+' min';
 document.title='('+(s.position||'…')+') In line · Nova';
}
function hideQueue(admitted,force=false){
 if(!force&&lounge?.playing){lounge.update(state);paintQueueBadge(state);return}
 if(!overlay)return;lounge?.dispose();lounge=null;loungeItem=null;updateQueuePresence();const o=overlay;overlay=null;disposeQueueChat?.();disposeQueueChat=null;document.documentElement.classList.remove('nova-queued');
 if(admitted){o.classList.add('done');const t=el('div','nq-toast','You’re in. Welcome back to Nova.');document.body.append(t);setTimeout(()=>t.remove(),4200)}
 o.classList.remove('in');setTimeout(()=>o.remove(),admitted?900:400);document.title=document.title.replace(/^\(\S+\) In line · /,'');
}

// ---------- owner / admin panel ----------
function showPill(s){
 style();
 if(!pill){pill=el('button','nq-pill');pill.type='button';pill.onclick=()=>togglePanel();document.body.append(pill)}
 pill.replaceChildren(el('i','dot'+(s.online>=s.max?' full':'')),el('span',null,s.online+'/'+s.max+' online'),s.waiting?el('b',null,s.waiting+' waiting'):'');
}
function togglePanel(){
 if(!panel){panel=el('div','nq-panel');panel.setAttribute('aria-label','Owner queue manager');panel.hidden=true;panel.addEventListener('focusout',()=>setTimeout(()=>{if(!panel?.hidden)paintPanel(state)},0));document.body.append(panel)}
 panel.hidden=!panel.hidden;if(!panel.hidden){paintPanel(state);tick()}
}
async function admin(op,uid,extra={}){try{const generation=admission.generation,next=await control('queueAdmin',{op,uid,...extra});if(admission.accept(next,generation)){apply(next);if(next.notice==='full')alert('Nova is full. A player must leave before another person can enter.')}}catch(e){alert(e.message||'That didn’t work.')}}
function paintPanel(s){
 if(!panel||!s?.config)return;const people=new Map((window.novaOSMembers||[]).map(p=>[p.key,p]));const signature=JSON.stringify([s.config,s.activeList.map(p=>[p.uid,p.name,p.photo,p.staff,p.hiddenSince,queueActivity(people.get(p.uid))]),s.waitingList.map(p=>[p,people.get(p.uid)?.activity])]);if(panel.novaPaintKey===signature)return;if(panel.contains(document.activeElement)&&document.activeElement.matches('input,select,textarea'))return;panel.novaPaintKey=signature;const oldScroll=panel.scrollTop;panel.replaceChildren();
 const head=el('header');head.append(el('b',null,'Nova queue'),el('span','nq-badge',s.config.enabled?'On':'Off'));const x=el('button','nq-x','×');x.type='button';x.setAttribute('aria-label','Close');x.onclick=()=>{panel.hidden=true};head.append(x);panel.append(head);const chat=el('button','nq-btn ghost','Open queue chat ↗');chat.onclick=()=>{if(ownerChat){ownerChat.remove();ownerChat=null;disposeOwnerChat?.();return}ownerChat=el('section','nq-owner-room');const close=el('button','nq-x','×');close.setAttribute('aria-label','Close queue chat');close.onclick=()=>{disposeOwnerChat?.();ownerChat.remove();ownerChat=null};const room=el('div');ownerChat.append(close,room);document.body.append(ownerChat);disposeOwnerChat=mountQueueChat(room,{preview:previewOnly})};panel.append(chat);
 // settings
 const set=el('div','nq-set');
 const num=(label,val,min,max,key)=>{const w=el('label');w.append(el('span',null,label));const i=el('input');i.type='number';i.min=min;i.max=max;i.value=val;i.onchange=()=>admin('config',null,{config:{[key]:Number(i.value)}});w.append(i);return w};
 set.append(num('Max players',s.config.max,1,500,'max'),num('Away kick (min)',s.config.idleMinutes,5,240,'idleMinutes'));
 const tog=el('button','nq-btn small',s.config.enabled?'Turn queue off':'Turn queue on');tog.type='button';tog.onclick=()=>admin('config',null,{config:{enabled:!s.config.enabled}});set.append(tog);panel.append(set);
 // online
 panel.append(el('p','nq-label',`Player slots · ${s.online}/${s.max}`),el('p','nq-hint','Owners are listed below but do not use a player slot.'));
 const on=el('ul','nq-list');
 for(const p of s.activeList){const li=el('li');li.append(avatar(p,'sm'));const t=el('div','nq-who');t.append(el('b',null,p.name),el('span','nq-activity',queueActivity(people.get(p.uid))),el('small',null,(p.staff?'Owner · ':'')+'on for '+since(p.since)+(p.hiddenSince?' · away '+since(p.hiddenSince):'')));li.append(t);
  if(!p.staff){const b=el('button','nq-btn small ghost','Send to queue');b.type='button';b.onclick=()=>admin('toQueue',p.uid);li.append(b)}on.append(li)}
 if(!s.activeList.length)on.append(el('li','nq-empty','Nobody online.'));panel.append(on);
 // waiting
 panel.append(el('p','nq-label',`Waiting · ${s.waitingList.length}`));
 const wl=el('ul','nq-list');
 for(const p of s.waitingList){const li=el('li');li.append(el('span','nq-rank','#'+p.position),avatar(p,'sm'));const t=el('div','nq-who');t.append(el('b',null,p.name),el('span','nq-activity',people.get(p.uid)?.activity?.startsWith('In queue')?people.get(p.uid).activity:'Waiting for a spot'),el('small',null,'waiting '+since(p.joinedAt)+(p.reason==='idle'?' · was away':p.reason==='owner'?' · moved by staff':'')));li.append(t);
  const tools=el('div','nq-tools');for(const [label,op,title] of [['↑','up','Move up'],['↓','down','Move down'],['⤒','front','Move to front']]){const b=el('button','nq-icon',label);b.type='button';b.title=title;b.setAttribute('aria-label',title+': '+p.name);b.onclick=()=>admin(op,p.uid);tools.append(b)}
  const ok=el('button','nq-btn small','Let in');ok.type='button';ok.onclick=()=>admin('admit',p.uid);const rm=el('button','nq-icon danger','×');rm.type='button';rm.title='Remove from line';rm.setAttribute('aria-label','Remove '+p.name+' from the line');rm.onclick=()=>admin('remove',p.uid);tools.append(ok,rm);li.append(tools);wl.append(li)}
 if(!s.waitingList.length)wl.append(el('li','nq-empty','No one is waiting.'));panel.append(wl);panel.scrollTop=oldScroll;
}

// ---------- lifecycle ----------
document.addEventListener('visibilitychange',()=>{if(document.hidden)hiddenAt=Date.now();else{hiddenAt=0;if(state)tick()}});
addEventListener('nova-guide-data',()=>{if(state?.staff&&panel&&!panel.hidden)paintPanel(state)});
addEventListener('pagehide',()=>{closing=true;stopSignal();stopOwner();ownerWatching=false;ownerLive=false;clearTimeout(leaseTimer);clearTimeout(signalTimer);clearTimeout(timer);disposeQueueChat?.();disposeOwnerChat?.();if(!token)return;try{fetch('/api/owner-control',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'queueLeave',tab})})}catch{}});
addEventListener('pageshow',e=>{if(e.persisted){closing=false;admission.reset();state=null;updateQueuePresence();if(!previewOnly){showAdmissionCheck();watchQueueSignal()}tick()}});

if(!previewOnly){
 showAdmissionCheck();
 auth.onAuthStateChanged(user=>{
  const uid=user&&!user.isAnonymous?user.uid:null;if(uid===accountUid){if(!uid)hideAdmissionCheck();return}
  accountUid=uid;admission.reset();state=null;token='';stopSignal();stopOwner();ownerWatching=false;ownerLive=false;clearTimeout(leaseTimer);clearTimeout(timer);hideQueue(false,true);queueBadge?.remove();queueBadge=null;pill?.remove();pill=null;panel?.remove();panel=null;
  if(!uid){hideAdmissionCheck();return}
  showAdmissionCheck();watchQueueSignal();tick();
 });
}
// Local design preview only: http://localhost:8780/home.html?queue-preview
if(previewOnly){const demo={state:'waiting',position:3,waiting:7,online:15,max:15,idleMinutes:20,staff:false,ahead:{name:'Kai Vega',position:2},me:{name:'You',position:3},behind:{name:'Mae Park',position:4},config:{enabled:true,max:15,idleMinutes:20},activeList:[{uid:'a',name:'Rosa Chen',since:Date.now()-3.6e6,staff:false},{uid:'b',name:'Hybrid Void',since:Date.now()-6e5,staff:true},{uid:'c',name:'Theo Russo',since:Date.now()-1.2e6,staff:false,hiddenSince:Date.now()-9e5}],waitingList:[{uid:'d',name:'Lena Diaz',position:1,joinedAt:Date.now()-5e5},{uid:'e',name:'Kai Vega',position:2,joinedAt:Date.now()-3e5,reason:'idle'},{uid:'f',name:'You',position:3,joinedAt:Date.now()-1e5}]};setTimeout(()=>{state=demo;showQueue(demo);paintQueueBadge(demo);const badge=el('span','nq-label','PREVIEW · sample queue');overlay.querySelector('.nq-top').append(badge)},300);window.__queueDemo={demo,paintPanel:()=>{togglePanel();paintPanel(demo)}}}
window.NovaQueue={open:()=>state?.staff&&togglePanel(),canEnter:()=>admission.canEnter(),get state(){return state}};
