import {iconFor} from './shop-game-icons.mjs?v=2';
// Shop layout pass (no colour changes): the Gambling tab gets its own tab bar so one group shows at a time
// instead of one 3,000px column. Existing elements are MOVED into groups, never rebuilt, so every game keeps
// its state and listeners. Re-applies itself if the shop redraws the Gambling panel.
const GROUPS=[{id:'arcade',icon:'🎲',label:'Arcade',hint:'Instant games · one click'},{id:'rounds',icon:'💣',label:'Round games',hint:'Mines · Crash · Chicken'},{id:'casino',icon:'🃏',label:'Casino',hint:'Blackjack · live multiplayer'},{id:'stats',icon:'🏆',label:'Leaderboard',hint:'Who’s up · your history'}];
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};

function arrange(panel){
 const games=panel.querySelector('.shop-games');if(!games||games.dataset.arranged)return;games.dataset.arranged='1';
 const heading=games.querySelector(':scope > .shop-section-heading');
 const bar=document.createElement('div');bar.className='gl-bar';bar.setAttribute('role','tablist');bar.setAttribute('aria-label','Gambling sections');
 const groups={};for(const g of GROUPS){const box=document.createElement('div');box.className='gl-group';box.dataset.group=g.id;box.setAttribute('role','tabpanel');groups[g.id]=box}
 // walk the existing children in order and sort them into groups
 let current='arcade';
 for(const child of [...games.children]){if(child===heading)continue;
  if(child.matches('h3.arc-more-title')){const t=child.textContent.toLowerCase();current=t.includes('round')?'rounds':t.includes('casino')?'casino':current;child.classList.add('gl-title');groups[current].append(child);continue}
  if(child.matches('.gb,.shop-live-results'))current='stats';
  groups[current].append(child)}
 const history=panel.querySelector(':scope > .shop-history');if(history)groups.stats.append(history);
 const buttons={};
 const show=id=>{store('nova_shop_gamble_group',id);for(const g of GROUPS){const on=g.id===id;groups[g.id].hidden=!on;buttons[g.id].setAttribute('aria-selected',String(on));buttons[g.id].tabIndex=on?0:-1}};
 for(const g of GROUPS){const b=document.createElement('button');b.type='button';b.className='gl-tab';b.setAttribute('role','tab');b.dataset.group=g.id;
  const ic=document.createElement('i');ic.className='gl-ic';ic.textContent=g.icon;ic.setAttribute('aria-hidden','true');const name=document.createElement('span');name.textContent=g.label;const hint=document.createElement('small');hint.textContent=g.hint;b.append(ic,name,hint);b.onclick=()=>{show(g.id);bar.scrollIntoView({block:'nearest',behavior:'smooth'})};buttons[g.id]=b;bar.append(b)}
 {const t=document.createElement('button');t.type='button';t.className='gl-tab gl-trade';const ic=document.createElement('i');ic.className='gl-ic';ic.textContent='📈';const n=document.createElement('span');n.textContent='Trading';const h=document.createElement('small');h.textContent='Day-trade Nova games · full screen';t.append(ic,n,h);t.onclick=()=>window.NovaShopMarket?.();bar.append(t)}
 bar.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;const ids=GROUPS.map(g=>g.id),i=ids.indexOf(store('nova_shop_gamble_group')||'arcade'),next=ids[(i+(e.key==='ArrowRight'?1:ids.length-1))%ids.length];show(next);buttons[next].focus()});
 const lobby=document.createElement('div');lobby.className='gl-lobby';lobby.innerHTML='<div class="gl-lobby-copy"><small>NOVA CASINO</small><h2>Pick a table.</h2><p>Instant arcade games, round games you cash out yourself, and live tables you play with everyone on Nova. Nova Coins only · odds shown before every bet.</p></div><div class="gl-lobby-chips"><span><b>7</b>arcade games</span><span><b>3</b>round games</span><span><b>4</b>casino tables</span><span class="live"><b>●</b>live multiplayer</span><span><b>8</b>Nova stocks</span></div>';
 if(heading)heading.replaceWith(lobby);else games.prepend(lobby);lobby.after(bar);bar.after(...GROUPS.map(g=>groups[g.id]));
 show(GROUPS.some(g=>g.id===store('nova_shop_gamble_group'))?store('nova_shop_gamble_group'):'arcade');
}

// Gift dialog: add a wrapped-present header the first time each gift window opens.
function giftDecor(){for(const d of document.querySelectorAll('.shop-gift-modal:not([data-decor])')){d.dataset.decor='1';const h2=d.querySelector('.shop-dialog-head h2'),item=(h2?.textContent||'').replace(/^Gift\s+/,'')||'a gift';
  const hero=document.createElement('div');hero.className='gift-hero';hero.setAttribute('aria-hidden','true');const box=document.createElement('div');box.className='gift-box';for(const c of ['lid','body','rv','rh','bow l','bow r','knot']){const i=document.createElement('i');i.className=c;box.append(i)}const sparks=document.createElement('div');sparks.className='gift-sparks';for(let k=0;k<8;k++){const i=document.createElement('i');i.style.setProperty('--i',k);sparks.append(i)}
  const copy=document.createElement('div');copy.className='gift-hero-copy';const sm=document.createElement('small');sm.textContent='NOVA GIFT';const b=document.createElement('b');b.textContent=item;const sp=document.createElement('span');sp.textContent='Wrapped and waiting in their Nova the next time they open it.';copy.append(sm,b,sp);hero.append(sparks,box,copy);
  if(h2)h2.textContent='Send a gift';d.querySelector('.shop-dialog-head')?.after(hero);}}
// Swap the text glyphs on game tiles and lobby cards for the drawn icons.
const KEYS=['plinko','slot','wheel','limbo','roulette','duel','coin flip','high','mines','rocket','crash','chicken','blackjack','horse','arcade','round','casino','leaderboard','trading'];
function iconify(){for(const t of document.querySelectorAll('.arc-tab,.gl-tab')){const i=t.querySelector(':scope>i');if(!i||i.dataset.drawn)continue;const name=t.querySelector(':scope>span')?.textContent||'',svg=iconFor(name);if(!svg)continue;i.innerHTML=svg;i.dataset.drawn='1';i.classList.add('svg-ic');const key=KEYS.find(k=>name.toLowerCase().includes(k));if(key)t.dataset.gameIcon=key.replace(' ','-')}}
function chips(){for(const b of document.querySelectorAll('.case-offers>button:not([data-chip])')){const m=b.textContent.trim().match(/^(\d+×)\s*·\s*(.+)$/);if(!m)continue;b.dataset.chip='1';b.replaceChildren();const n=document.createElement('b');n.textContent=m[1];const p=document.createElement('small');p.textContent=m[2];b.append(n,p)}}
export function mountShopLayout(){
 const run=()=>{const p=document.getElementById('gambling-panel');if(p)arrange(p);chips();giftDecor();iconify()};
 run();new MutationObserver(run).observe(document.getElementById('shop')||document.body,{childList:true,subtree:true});
}
