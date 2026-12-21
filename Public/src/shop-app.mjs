import {mountEarnCoins} from './shop-earn-coins.mjs';
import {paperMarket} from './shop-paper-market.mjs';
// Nova Shop app shell: a black sidebar with real tabs (one section on screen at a time), a casino lobby with
// game tiles and a live bets feed, and a Stocks tab with the Nova Market board. Existing shop sections are
// only tagged and shown/hidden, never rebuilt, so every game and store keeps its state.
import {iconFor} from './shop-game-icons.mjs?v=2';
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const fmt=n=>Number(n||0).toLocaleString();
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};
const svg=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
const TABS=[
 {id:'earn',group:'Shop',label:'How to gain coins',sub:'Play & collect rewards',icon:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v10M15 9h-4a2 2 0 0 0 0 4h2a2 2 0 0 1 0 4H9',sel:['#earn-coins-panel']},
 {id:'store',group:'Shop',label:'Item Shop',sub:'Daily drop',icon:'M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2',sel:['.shop-glass-hero','#daily','.shop-community-purchases']},
 {id:'crates',group:'Shop',label:'Crates',sub:'Open cases',icon:'m3 7 9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10',sel:['#crates-panel']},
 {id:'casino',group:'Play',label:'Casino',sub:'Games · live',icon:'M4 4h16v16H4zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01',sel:['#gambling-panel'],live:true},
 {id:'stocks',group:'Play',label:'Stocks',sub:'Nova Market',icon:'M3 17l6-6 4 4 8-8M15 7h6v6',sel:['#stocks-panel']},
 {id:'locker',group:'You',label:'Locker',sub:'Your items',icon:'M4 3h16v18H4zM12 3v18M9 11h.01M15 11h.01',sel:['#collection-panel']},
 {id:'trading',group:'You',label:'Trading',sub:'Swap items',icon:'M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4',sel:['#trading']},
 {id:'hacks',group:'Extras',label:'Hacks',sub:'Game tools',icon:'m8 8-5 4 5 4m8-8 5 4-5 4m-3-10-2 20',sel:['#hacks']}];
const ALIAS={daily:'store',shop:'store',gambling:'casino',collection:'locker',market:'stocks'};
const GAME_NAMES={plinko:'Plinko',limbo:'Limbo',keno:'Keno',slots:'Nova Slots',wheel:'Lucky Wheel',crash:'Nova Crash',chicken:'Chicken Crossing',mines:'Nova Mines',roulette:'Roulette',flip:'Coin Flip',dice:'High / Low',blackjack:'Blackjack',horses:'Horse Racing',rocket:'Rocket Live',duels:'Coin Duels',colorwheel:'Color Wheel',jackpot:'Jackpot'};
// game tile looks: category + a two-colour gradient (no yellow)
const LOOK={plinko:['originals','#6d4cff','#2a1a7a'],'nova slots':['originals','#ff4f8b','#5a1638'],'lucky wheel':['originals','#2ec4b6','#0c4a45'],limbo:['originals','#3c9dff','#0e2f5c'],roulette:['originals','#e2405a','#3d0d18'],'coin flip':['originals','#8f7bff','#2b2160'],'high / low':['originals','#38d17a','#0d4a2a'],
 'nova mines':['rounds','#20b673','#08331f'],'nova crash':['rounds','#ff6b4a','#4a1609'],'chicken crossing':['rounds','#ff8a4c','#4a2109'],
 blackjack:['tables','#1f9e69','#06281a'],'horse racing':['live','#7c5cff','#1d1450'],'rocket live':['live','#ff5c7a','#3d0a19'],'coin duels':['live','#5be0ff','#0b3440'],'color wheel':['live','#e23f54','#141519'],jackpot:['live','#c86bff','#2c0f45']};
const CATS=[['all','All games'],['live','Live multiplayer'],['originals','Originals'],['rounds','Round games'],['tables','Tables'],['stats','Leaderboard']];

export function mountShopApp(){
 if(document.querySelector('.sa-side'))return;document.body.classList.add('sa');
 // ---------- sidebar ----------
 const side=el('aside','sa-side');side.setAttribute('aria-label','Shop sections');
 const logo=el('a','sa-logo');logo.href='home.html';logo.innerHTML='<img src="/Nova12.png" alt=""><span>NOVA <b>SHOP</b></span>';
 const nav=el('nav','sa-nav');const buttons={};let lastGroup='';
 for(const t of TABS){if(t.group!==lastGroup){nav.append(el('small','sa-group',t.group));lastGroup=t.group}
  const b=el('button','sa-link');b.type='button';b.dataset.tab=t.id;b.innerHTML=svg(t.icon);const txt=el('span','sa-link-text');txt.append(el('b','',t.label),el('small','',t.sub));b.append(txt);if(t.live)b.append(el('em','sa-live','LIVE'));b.onclick=()=>show(t.id,true);buttons[t.id]=b;nav.append(b)}
 const wallet=el('div','sa-wallet'),coins=el('b','','—');wallet.append(el('small','','Balance'),coins,el('span','','Nova Coins'));
 const ticker=el('div','sa-ticker');ticker.append(el('small','sa-group','Live wins'),el('div','sa-ticker-list'));
 side.append(logo,nav,wallet,ticker);document.body.append(side);
 const mirrorCoins=()=>{const w=document.querySelector('.shop-wallet');const m=(w?.textContent||'').match(/[\d,]+/);if(m)coins.textContent=m[0]};mirrorCoins();
 const top=document.querySelector('.shop-top');const title=el('div','sa-title');if(top)top.insertBefore(title,top.querySelector('.shop-wallet'));
 // ---------- tabs ----------
 let current=null;
 function tag(){for(const t of TABS)for(const s of t.sel)for(const n of document.querySelectorAll(s))if(n.dataset.shopTab!==t.id)n.dataset.shopTab=t.id}
 function show(id,user){id=ALIAS[id]||id;if(!TABS.some(t=>t.id===id))id='store';current=id;document.body.dataset.tab=id;store('nova_shop_tab',id);
  for(const [k,b] of Object.entries(buttons)){b.classList.toggle('on',k===id);b.setAttribute('aria-current',k===id?'page':'false')}
  const t=TABS.find(x=>x.id===id);title.replaceChildren(el('b','',t.label),el('small','',t.sub));
  if(user){history.replaceState(null,'','#'+id);scrollTo({top:0,behavior:'instant'})}
  if(id==='earn')void earnView.open();if(id==='casino')pollFeed();if(id==='stocks')pollStocks()}
 // old header links (data-jump) now switch tabs
 document.addEventListener('click',e=>{const j=e.target.closest?.('[data-jump]');if(j&&!j.closest('.sa-side')){e.preventDefault();e.stopImmediatePropagation();show(j.dataset.jump,true)}},true);
 addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h&&(TABS.some(t=>t.id===h)||ALIAS[h]))show(h)});

 // ---------- stocks tab ----------
 const earn=el('section','shop-tab-panel'),earnView=mountEarnCoins(earn);
 const stocks=el('section','sa-stocks shop-tab-panel');stocks.id='stocks-panel';
 {const hero=el('div','sa-hero stocks');const copy=el('div','sa-hero-copy');copy.append(el('small','','NOVA MARKET'),el('h2','','Practice trading Nova games.'),el('p','','Choose a game, read its simulated price chart, and place practice orders with a separate balance.'));
  const open=el('button','sa-cta','Open practice terminal');open.type='button';open.onclick=()=>window.NovaShopMarket?.();copy.append(open);hero.append(copy,el('div','sa-hero-art'));
  stocks.append(hero,el('h3','sa-row-title','Market board'),el('div','sa-board'));}
 // ---------- casino lobby + live bets ----------
 const lobby=el('section','sa-lobby'),view=el('div','sa-gameview'),feed=el('section','sa-feed');
 {const hero=el('div','sa-hero casino');const copy=el('div','sa-hero-copy');copy.append(el('small','','NOVA CASINO'),el('h2','','Play with everyone on Nova.'),el('p','','Live tables you share with other players, quick originals and round games you cash out yourself. Nova Coins only · odds are shown before every bet.'));
  const stats=el('div','sa-hero-stats');copy.append(stats);hero.append(copy,el('div','sa-hero-art'));
  const chips=el('div','sa-cats');for(const [k,label] of CATS){const b=el('button','',label);b.type='button';b.dataset.cat=k;b.onclick=()=>{store('nova_sa_cat',k);paintLobby()};chips.append(b)}
  lobby.append(hero,chips,el('div','sa-rows'));
  const back=el('button','sa-back','← All games');back.type='button';back.onclick=()=>openGame(null);view.append(back,el('div','sa-gameview-title'));
  const tabs=el('div','sa-feed-tabs');for(const [k,label] of [['all','All bets'],['big','Big wins'],['live','Live games']]){const b=el('button','',label);b.type='button';b.dataset.ft=k;b.onclick=()=>{feedTab=k;paintFeed()};tabs.append(b)}
  const head=el('div','sa-feed-head');head.append(el('h3','','Live bets'),el('span','sa-dot'),tabs);feed.append(head,el('div','sa-feed-table'));}
 let feedTab='all',feedRows=[],games=[];
 function collectGames(panel){games=[...panel.querySelectorAll('.arc-tab')].map(b=>{const name=(b.querySelector(':scope>span')?.textContent||'').trim(),sub=(b.querySelector(':scope>small')?.textContent||'').trim(),key=name.toLowerCase(),look=LOOK[key]||['originals','#6d4cff','#1d1450'];return {btn:b,name,sub,key,cat:look[0],c1:look[1],c2:look[2],group:b.closest('.gl-group')}}).filter(g=>g.name);
  const stats=panel.querySelector('.gl-group[data-group=stats]');if(stats)games.push({btn:{click(){}},name:'Leaderboard',sub:'Top players · your history',key:'leaderboard',cat:'stats',c1:'#3c9dff',c2:'#101a33',group:stats})}
 function tile(g){const t=el('button','sa-tile');t.type='button';t.style.setProperty('--c1',g.c1);t.style.setProperty('--c2',g.c2);
  const art=el('span','sa-tile-art');const ic=iconFor(g.name);if(ic)art.innerHTML=ic;else art.textContent=g.name[0];
  const meta=el('span','sa-tile-meta');meta.append(el('b','',g.name),el('small','',g.sub));t.append(art,meta);if(g.cat==='live')t.append(el('em','sa-badge live','LIVE'));if(g.key==='coin duels')t.lastChild.textContent='PVP';
  t.onclick=()=>openGame(g);return t}
 function paintLobby(){const rows=lobby.querySelector('.sa-rows'),cat=store('nova_sa_cat')||'all';for(const b of lobby.querySelectorAll('.sa-cats button'))b.setAttribute('aria-pressed',String(b.dataset.cat===cat));rows.replaceChildren();
  const sections=cat==='all'?CATS.slice(1):CATS.filter(c=>c[0]===cat);
  for(const [k,label] of sections){const list=games.filter(g=>g.cat===k);if(!list.length)continue;const row=el('div','sa-row');const h=el('h3','sa-row-title',label);h.append(el('span','',list.length+' games'));const grid=el('div','sa-tiles'+(k==='live'?' big':''));grid.append(...list.map(tile));row.append(h,grid);rows.append(row)}
  const stats=lobby.querySelector('.sa-hero-stats');stats.replaceChildren();const people=new Set(feedRows.map(r=>r.name)).size;
  for(const [n,l] of [[games.length,'games'],[games.filter(g=>g.cat==='live').length,'live tables'],[people||'—','players betting']]){const s=el('span');s.append(el('b','',String(n)),document.createTextNode(l));stats.append(s)}}
 function openGame(g){const panel=document.getElementById('gambling-panel');if(!panel)return;panel.classList.toggle('sa-playing',!!g);
  if(!g){for(const grp of panel.querySelectorAll('.gl-group'))grp.hidden=true;paintLobby();return}
  for(const grp of panel.querySelectorAll('.gl-group'))grp.hidden=grp!==g.group;g.btn.click();
  const t=view.querySelector('.sa-gameview-title');t.replaceChildren();const art=el('span','sa-tile-art');art.style.setProperty('--c1',g.c1);art.style.setProperty('--c2',g.c2);const ic=iconFor(g.name);if(ic)art.innerHTML=ic;t.append(art,el('b','',g.name),el('small','',g.sub));
  view.scrollIntoView({block:'start',behavior:'instant'})}
 const gameName=r=>GAME_NAMES[r.game]||'Nova game';
 function paintFeed(){for(const b of feed.querySelectorAll('[data-ft]'))b.setAttribute('aria-pressed',String(b.dataset.ft===feedTab));const box=feed.querySelector('.sa-feed-table');box.replaceChildren();
  let rows=feedRows.filter(r=>r.stake!=='cosmetic');if(feedTab==='big')rows=rows.filter(r=>(r.payout||0)-(r.coins||0)>=Math.max(5000,(r.coins||0)*2));if(feedTab==='live')rows=rows.filter(r=>['horses','rocket','duels','colorwheel','jackpot'].includes(r.game));
  const head=el('div','sa-fr sa-fh');for(const h of ['Game','Player','Bet','Multiplier','Payout'])head.append(el('span','',h));box.append(head);
  if(!rows.length){box.append(el('p','sa-empty','No bets here yet. Play a game to start the feed.'));return}
  for(const r of rows.slice(0,15)){const net=(r.payout||0)-(r.coins||0),mult=r.coins?(r.payout||0)/r.coins:0,row=el('div','sa-fr'+(net>0?' win':''));
   const g=el('span','sa-fgame');const ic=el('i');const svgIc=iconFor(gameName(r));if(svgIc)ic.innerHTML=svgIc;g.append(ic,document.createTextNode(gameName(r)));
   const who=el('span','sa-fwho');const av=el('i');if(r.photo){const im=el('img');im.src=r.photo;im.alt='';im.loading='lazy';av.append(im)}else av.textContent=(r.name||'N')[0];who.append(av,document.createTextNode(r.name||'Nova member'));
   row.append(g,who,el('span','',fmt(r.coins)),el('span','sa-mult',mult.toFixed(2)+'×'),el('b',net>0?'up':'down',(net>0?'+':net<0?'−':'')+fmt(Math.abs(net))));box.append(row)}
  const list=ticker.querySelector('.sa-ticker-list');list.replaceChildren(...feedRows.filter(r=>(r.payout||0)>(r.coins||0)).slice(0,4).map(r=>{const x=el('div','sa-tick');x.append(el('b','',r.name||'Nova member'),el('span','','+'+fmt((r.payout||0)-(r.coins||0))+' · '+gameName(r)));return x}));if(!list.children.length)list.append(el('p','sa-empty','Wins show up here.'))}
 addEventListener('nova-wager-feed',e=>{feedRows=Array.isArray(e.detail)?e.detail:[];paintFeed();paintLobby()});
 let feedTimer=0;async function pollFeed(){clearTimeout(feedTimer);if(current!=='casino'||!window.NovaShopRequest)return;if(!document.hidden)try{const d=await window.NovaShopRequest('storeStatus',{activity:true});feedRows=d.wagerActivity||[];paintFeed();paintLobby()}catch{}feedTimer=setTimeout(pollFeed,12000)}
 // ---------- stocks board ----------
 let stockTimer=0;function spark(c,vals){const g=c.getContext('2d'),w=c.width=160,h=c.height=48;if(vals.length<2)return;const mn=Math.min(...vals),mx=Math.max(...vals),up=vals.at(-1)>=vals[0];g.beginPath();vals.forEach((v,i)=>{const x=i/(vals.length-1)*w,y=h-3-(v-mn)/((mx-mn)||1)*(h-6);i?g.lineTo(x,y):g.moveTo(x,y)});g.strokeStyle=up?'#26c281':'#ff5b6e';g.lineWidth=2;g.stroke();g.lineTo(w,h);g.lineTo(0,h);g.closePath();const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,up?'rgba(38,194,129,.25)':'rgba(255,91,110,.22)');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fill()}
 async function pollStocks(){clearTimeout(stockTimer);if(current!=='stocks')return;
  try{const d=await paperMarket({op:'status'});const board=stocks.querySelector('.sa-board');board.replaceChildren(...(d.board||[]).map(s=>{const card=el('button','sa-stock');card.type='button';const c=el('canvas');spark(c,s.spark||[]);
    const top=el('div','sa-stock-top');top.append(el('b','',s.sym),el('small',s.change>=0?'up':'down',(s.change>=0?'+':'')+s.change.toFixed(2)+'%'));card.append(top,el('span','sa-stock-name',s.name),el('strong','',s.price.toFixed(2)),c);
    card.onclick=()=>{store('nova_nm_sym',s.sym);window.NovaShopMarket?.()};return card}))}catch(e){stocks.querySelector('.sa-board').replaceChildren(el('p','sa-empty',e?.message||'The market could not load.'))}
  stockTimer=setTimeout(pollStocks,5000)}
 document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(current==='casino')pollFeed();if(current==='stocks')pollStocks()}});

 // ---------- keep everything in place as the shop renders ----------
 const run=()=>{mirrorCoins();const legacy=document.getElementById('legacy-shop');if(legacy&&!stocks.isConnected)legacy.append(stocks);if(legacy&&!earn.isConnected)legacy.append(earn);
  const panel=document.getElementById('gambling-panel'),games0=panel?.querySelector('.shop-games');
  if(games0&&games0.dataset.arranged&&!lobby.isConnected){const bar=games0.querySelector('.gl-bar');(bar||games0.firstChild)?.before?.(lobby);lobby.after(view);games0.append(feed);collectGames(panel);openGame(null);paintFeed()}
  else if(panel&&lobby.isConnected){const n=panel.querySelectorAll('.arc-tab').length;if(n!==games.filter(g=>g.cat!=='stats').length){collectGames(panel);if(!panel.classList.contains('sa-playing'))paintLobby()}}
  tag()};
 run();new MutationObserver(run).observe(document.getElementById('shop')||document.body,{childList:true,subtree:true});
 const w=document.querySelector('.shop-wallet');if(w)new MutationObserver(mirrorCoins).observe(w,{childList:true,characterData:true,subtree:true});
 const h=location.hash.slice(1);show(h&&(TABS.some(t=>t.id===h)||ALIAS[h])?h:store('nova_shop_tab')||'store');
}
