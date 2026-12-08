// Trading in the park: walk up to a player and press T to swap make effects. The server checks who owns what and
// does the swap (hoopsReward trade ops); park messages only tell the other player there's an offer waiting.
import {EFFECTS,DUNKS,OWNER_FX,AURAS} from './fx.mjs?v=121';
import {FINISHERS,DANCES} from './fx-list2.mjs?v=12';
import {readPass} from './trust.mjs?v=8';

const NAMES=new Map(),TIER=new Map();for(const L of [EFFECTS,DUNKS,OWNER_FX,AURAS,FINISHERS,DANCES])for(const r of L||[]){NAMES.set(r[0],r[1]);if(r[3])TIER.set(r[0],r[3])}
const pretty=id=>NAMES.get(id)||id.replace(/^(secret_|war_|xmas_d_|xmas_|x_|ani_|beast_)/,'').replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
const TC={Common:'#9aa3b5',Rare:'#3c9dff',Epic:'#b45cff',Legendary:'#ffb02e',Mythic:'#ff3d7a',Secret:'#2bffb0'};
const tierOf=id=>TIER.get(id)||(/^(secret_|war_)/.test(id)?'Secret':/^xmas/.test(id)?'Legendary':'Rare');
const MAX=8,esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');

const CSS=`.tr-hint{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:25;padding:8px 16px;border-radius:999px;background:rgba(10,10,18,.85);border:1px solid rgba(255,255,255,.18);
 font:700 14px system-ui,sans-serif;color:#fff;pointer-events:none;display:none}
.tr-hint b{display:inline-grid;place-items:center;width:24px;height:24px;margin-right:8px;border-radius:6px;background:#ffb02e;color:#111}
body.in-park .tr-hint.on{display:block}body.in-game .tr-hint{display:none!important}
.tr-win{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(4,4,10,.55);font-family:system-ui,sans-serif;color:#fff}
.tr-box{width:min(860px,94vw);max-height:88vh;display:flex;flex-direction:column;gap:12px;padding:20px;border-radius:18px;background:linear-gradient(180deg,#191626,#0c0b14);border:1px solid rgba(255,255,255,.14);box-shadow:0 20px 60px rgba(0,0,0,.6)}
.tr-box h2{margin:0;font-size:22px}.tr-box h2 small{display:block;font-size:12px;font-weight:600;color:#a9a3c4;margin-top:4px}
.tr-cols{display:grid;grid-template-columns:1fr 1fr;gap:14px;min-height:0;flex:1}
.tr-col{display:flex;flex-direction:column;min-height:0;border-radius:12px;background:rgba(255,255,255,.04);padding:10px}
.tr-col h3{margin:0 0 8px;font-size:13px;letter-spacing:.06em;color:#c9c2e8;display:flex;justify-content:space-between}
.tr-list{overflow:auto;display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start;max-height:46vh}
.tr-it{border:1px solid var(--t);background:rgba(0,0,0,.3);color:#fff;border-radius:999px;padding:6px 11px;font:700 12px system-ui;cursor:pointer}
.tr-it[aria-pressed=true]{background:var(--t);color:#0b0b12;box-shadow:0 0 12px var(--t)}
.tr-empty{color:#8f89aa;font-size:13px;padding:8px}
.tr-row{display:flex;gap:10px;justify-content:flex-end;align-items:center}.tr-row .msg{flex:1;color:#ffcf6e;font-size:13px}
.tr-btn{border:0;border-radius:10px;padding:10px 18px;font:800 14px system-ui;cursor:pointer;background:#2b2840;color:#fff}.tr-btn.go{background:linear-gradient(#ffc24a,#ff8a1a);color:#1a1000}.tr-btn:disabled{opacity:.45;cursor:default}
.tr-offer{position:fixed;right:18px;bottom:120px;z-index:55;width:min(360px,92vw);padding:14px;border-radius:14px;background:linear-gradient(180deg,#201b33,#0f0d18);border:1px solid #ffb02e;box-shadow:0 0 24px rgba(255,176,46,.35);font:600 13px system-ui;color:#fff;animation:tr-in .35s cubic-bezier(.2,1.4,.4,1)}
.tr-offer h4{margin:0 0 6px;font-size:15px}.tr-offer .side{margin:6px 0;color:#c9c2e8}.tr-offer .side span{color:#fff}
.tr-offer .tr-row{margin-top:10px}.tr-offer .t{color:#8f89aa;font-size:11px;margin-right:auto}
@keyframes tr-in{from{transform:translateY(30px) scale(.9);opacity:0}}`;

export function initTrade({wallet,net,callout,onOpen,onClose,sfx}){
 const st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 const hint=document.createElement('div');hint.className='tr-hint';document.body.append(hint);let hintFor=null;
 const shown=new Set();let win=null;
 const myFx=async()=>{if(!wallet.pass||!wallet.peer)return [];const p=await readPass(wallet.pass,wallet.peer).catch(()=>null);const fx=(p?.fx||[]).filter(i=>!i.startsWith('owner_'));return wallet.owner?fx:fx.filter(i=>wallet.owned.includes(i))};
 const chips=(list,sel,box,count)=>{box.replaceChildren();if(!list.length){box.innerHTML='<div class="tr-empty">Nothing to trade here</div>';return}
  for(const id of list.sort((a,b)=>pretty(a).localeCompare(pretty(b)))){const b=document.createElement('button');b.type='button';b.className='tr-it';b.style.setProperty('--t',TC[tierOf(id)]);b.textContent=pretty(id);b.title=tierOf(id);b.setAttribute('aria-pressed',String(sel.has(id)));
   b.onclick=()=>{if(sel.has(id))sel.delete(id);else if(sel.size<MAX)sel.add(id);b.setAttribute('aria-pressed',String(sel.has(id)));count()};box.append(b)}};
 function close(){if(!win)return;win.remove();win=null;onClose?.()}
 async function open(target){if(win)return;if(!wallet.signedIn&&!wallet.owner){callout('Sign in to Nova to trade','white');return}
  onOpen?.();win=document.createElement('div');win.className='tr-win';
  win.innerHTML=`<div class="tr-box"><h2>Trade with ${esc(target.name)}<small>Pick what you give and what you want back · up to ${MAX} each · they have 2 minutes to accept</small></h2>
   <div class="tr-cols"><div class="tr-col"><h3>YOU GIVE <span class="cg">0</span></h3><div class="tr-list lg"><div class="tr-empty">Loading…</div></div></div>
   <div class="tr-col"><h3>YOU GET <span class="cw">0</span></h3><div class="tr-list lw"><div class="tr-empty">Loading…</div></div></div></div>
   <div class="tr-row"><span class="msg"></span><button type="button" class="tr-btn no">Cancel</button><button type="button" class="tr-btn go" disabled>Send offer</button></div></div>`;
  document.body.append(win);const $=s=>win.querySelector(s),give=new Set(),get=new Set(),msg=$('.msg'),go=$('.go');
  $('.no').onclick=close;win.addEventListener('mousedown',e=>{if(e.target===win)close()});win.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  const count=()=>{$('.cg').textContent=give.size;$('.cw').textContent=get.size;go.disabled=!give.size&&!get.size};
  const [mine,theirs]=await Promise.all([myFx(),target.pass?readPass(target.pass,target.peer).then(p=>p?.fx||[]).catch(()=>[]):[]]);if(!win)return;
  const tset=new Set(theirs),mset=new Set(mine);
  chips(mine.filter(i=>!tset.has(i)),give,$('.lg'),count);chips(wallet.owner?[]:theirs.filter(i=>!mset.has(i)&&!i.startsWith('owner_')),get,$('.lw'),count);
  if(wallet.owner)$('.lw').innerHTML='<div class="tr-empty">Owner accounts already have everything: you can gift effects</div>';
  if(!target.pass)msg.textContent=target.name+' is not signed in to Nova, so they can\'t trade.';
  go.onclick=async()=>{go.disabled=true;msg.textContent='Sending…';try{const r=await wallet.tradeOffer(target.peer,[...give],[...get]);net()?.shout({t:'trade',to:target.peer,id:r.id});sfx?.chime?.(.6);callout('Trade offer sent to '+target.name,'green');close()}
   catch(e){msg.textContent=e.message;go.disabled=false}}}
 // an offer for me: show it with Accept / Decline until it expires
 function card(o){if(shown.has(o.id))return;shown.add(o.id);const el=document.createElement('div');el.className='tr-offer';
  const list=a=>a.length?a.map(i=>`<span style="color:${TC[tierOf(i)]}">${esc(pretty(i))}</span>`).join(', '):'<span>nothing</span>';
  el.innerHTML=`<h4>🤝 ${esc(o.fromName)} wants to trade</h4><div class="side">You get: ${list(o.give)}</div><div class="side">You give: ${list(o.get)}</div>
   <div class="tr-row"><span class="t"></span><button type="button" class="tr-btn no">Decline</button><button type="button" class="tr-btn go">Accept</button></div>`;
  document.body.append(el);sfx?.chime?.(.8);const t=el.querySelector('.t');
  const tick=setInterval(()=>{const s=Math.max(0,Math.round((o.expires-Date.now())/1000));t.textContent=s+'s left';if(!s)done()},500);
  function done(){clearInterval(tick);el.remove()}
  el.querySelector('.no').onclick=async()=>{done();try{await wallet.tradeDecline(o.id)}catch{}if(o.fromPeer)net()?.shout({t:'tradeNo',to:o.fromPeer})};
  el.querySelector('.go').onclick=async e=>{e.target.disabled=true;try{const r=await wallet.tradeAccept(o.id);done();sfx?.cheer?.(.7);callout('Trade done! You got '+(o.give.map(pretty).join(', ')||'nothing'),'green');if(o.fromPeer)net()?.shout({t:'tradeOk',to:o.fromPeer})}
   catch(err){done();callout(err.message,'white')}}}
 async function check(){try{const r=await wallet.tradeList();for(const o of r.offers||[])card(o)}catch{}}
 return {open,close,check,get isOpen(){return !!win},
  // park message for me
  onMsg(d){if(d.t==='trade')check();if(d.t==='tradeOk'){wallet.refresh();callout('Your trade went through!','green');sfx?.cheer?.(.6)}if(d.t==='tradeNo')callout('Your trade offer was declined','white')},
  hint(target){const k=target?target.peer:null;if(k===hintFor)return;hintFor=k;hint.classList.toggle('on',!!target);if(target)hint.innerHTML='<b>T</b>Trade with '+esc(target.name)}}}
