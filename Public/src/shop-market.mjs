// Nova Market terminal: a full-screen, TradingView-style day-trading screen where Nova games are the stocks.
// Candles, watchlist, order ticket (market / limit, take profit, stop loss) and positions.
// All prices and coins come from the server ('storeMarket'); this file only draws and sends requests.
import {SYMBOLS,LEVERAGE,FEE,CANDLE_MS,liquidationPrice} from './market-core.mjs?v=2';

const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
const fmt=n=>Number(n||0).toLocaleString();
const signed=n=>(n>=0?'+':'−')+fmt(Math.abs(Math.round(n)));
const money=p=>p>=10?p.toFixed(2):p.toFixed(3);
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};
let artCache=null;
async function gameArt(){if(artCache)return artCache;artCache={};try{const games=await (await fetch('/library-games.json')).json();for(const s of SYMBOLS){const g=games.find(x=>String(x.name||'').toLowerCase().includes(s.game.toLowerCase()));if(g?.art)artCache[s.sym]=g.art}}catch{}return artCache}
const ema=(vals,n)=>{const k=2/(n+1);let e=vals[0];return vals.map(v=>e=v*k+e*(1-k))};
// what a trade would be worth at `price` (same formula as the server)
const valueAt=(margin,lev,side,entry,price)=>Math.max(0,Math.floor(margin*(1+(price/entry-1)*(side==='long'?1:-1)*lev)));

export function openMarket(ctx,{request,onBalance=()=>{}}){
 if(document.querySelector('.nm'))return;
 const call=d=>request(ctx,'storeMarket',d).then(r=>{if(Number.isFinite(r?.coins)){onBalance(r.coins);state.coins=r.coins}return r});
 const state={sym:SYMBOLS.some(s=>s.sym===store('nova_nm_sym'))?store('nova_nm_sym'):SYMBOLS[0].sym,tf:Number(store('nova_nm_tf'))||1,side:'long',lev:Number(store('nova_nm_lev'))||1,type:store('nova_nm_type')==='limit'?'limit':'market',
  pick:null,editing:null,data:null,hover:null,tab:'positions',busy:false,coins:0,ema:store('nova_nm_ema')!=='0',vol:store('nova_nm_vol')!=='0'};
 const root=el('div','nm');root.setAttribute('role','dialog');root.setAttribute('aria-label','Nova Market trading terminal');
 // ---- top bar
 const top=el('header','nm-top'),brand=el('div','nm-brand'),symBtn=el('div','nm-sym'),quote=el('div','nm-quote'),tfs=el('div','nm-seg'),inds=el('div','nm-seg'),bal=el('div','nm-bal'),close=el('button','nm-x','×');
 brand.innerHTML='<b>📈</b><span>Nova Market</span>';close.type='button';close.setAttribute('aria-label','Close the trading terminal');
 for(const [k,label] of [[1,'5s'],[6,'30s'],[12,'1m']]){const b=el('button','',label);b.type='button';b.dataset.tf=k;b.onclick=()=>{state.tf=k;state.bars=0;state.pan=0;store('nova_nm_tf',k);paintTop();draw()};tfs.append(b)}
 for(const [k,label] of [['ema','EMA 9 · 21'],['vol','Volume']]){const b=el('button','',label);b.type='button';b.dataset.ind=k;b.onclick=()=>{state[k]=!state[k];store('nova_nm_'+k,state[k]?'1':'0');paintTop();draw()};inds.append(b)}
 top.append(brand,symBtn,quote,tfs,inds,bal,close);
 // ---- body: watchlist | chart | ticket ; positions below the chart
 const body=el('div','nm-body'),watch=el('aside','nm-watch'),center=el('section','nm-center'),ticket=el('aside','nm-ticket');
 const chartBox=el('div','nm-chart'),canvas=el('canvas'),legend=el('div','nm-legend'),pickTip=el('div','nm-picktip'),posCard=el('div','nm-poscard');chartBox.append(canvas,legend,pickTip,posCard);
 const bottom=el('div','nm-bottom'),btabs=el('div','nm-btabs'),table=el('div','nm-table');const plSum=el('div','nm-plsum');btabs.append(plSum);bottom.append(btabs,table);center.append(chartBox,bottom);
 for(const [k,label] of [['positions','Positions'],['orders','Orders'],['history','History']]){const b=el('button','',label);b.type='button';b.dataset.tab=k;b.onclick=()=>{state.tab=k;paintTable()};btabs.append(b)}
 watch.append(el('h3','','Watchlist'),el('div','nm-watch-list'));
 // ---- order ticket
 const sideSeg=el('div','nm-side'),buy=el('button','buy'),sell=el('button','sell');buy.type=sell.type='button';buy.innerHTML='<b>Buy</b><small>Long · price goes up</small>';sell.innerHTML='<b>Sell</b><small>Short · price goes down</small>';sideSeg.append(buy,sell);
 const typeSeg=el('div','nm-seg wide two');for(const [k,label] of [['market','Market · now'],['limit','Limit · at a price']]){const b=el('button','',label);b.type='button';b.dataset.type=k;b.onclick=()=>{state.type=k;store('nova_nm_type',k);if(k==='limit'&&!limitIn.value&&price())limitIn.value=money(price()*(state.side==='long'?.99:1.01));if(k==='limit')state.pick='limit';paintTicket();draw()};typeSeg.append(b)}
 const priceField=(label,hint)=>{const w=el('label','nm-field nm-pricefield'),i=el('input');i.type='number';i.step='0.01';i.min='0';i.placeholder='Off';const h=el('small','nm-fieldhint',hint);w.append(el('span','',label),i,h);return {w,i,h}};
 const lim=priceField('Limit price','Click the chart to pick a price'),limitIn=lim.i;
 const amtWrap=el('label','nm-field'),amt=el('input'),chips=el('div','nm-chips');amt.type='number';amt.min=100;amt.max=5000000;amt.step=100;amt.value=store('nova_nm_amt')||'1000';amtWrap.append(el('span','','Amount · Nova Coins'),amt,chips);
 for(const [t,f] of [['½',v=>v/2],['2×',v=>v*2],['1K',()=>1000],['10K',()=>10000],['Max',()=>state.coins]]){const b=el('button','',t);b.type='button';b.onclick=()=>{amt.value=String(Math.max(100,Math.min(5000000,Math.floor(f(+amt.value||100)))));store('nova_nm_amt',amt.value);paintTicket()};chips.append(b)}
 const levWrap=el('div','nm-field'),levSeg=el('div','nm-seg wide');levWrap.append(el('span','','Leverage'),levSeg);for(const l of LEVERAGE){const b=el('button','',l+'×');b.type='button';b.dataset.lev=l;b.onclick=()=>{state.lev=l;store('nova_nm_lev',l);paintTicket();draw()};levSeg.append(b)}
 // take profit / stop loss: optional, with quick % buttons relative to the entry
 const prot=el('div','nm-protect');const tp=priceField('Take profit','Sell automatically here for a win'),sl=priceField('Stop loss','Sell automatically here to limit a loss');tp.w.classList.add('tp');sl.w.classList.add('sl');
 const quick=(field,list,sign)=>{const row=el('div','nm-chips small');for(const pct of list){const b=el('button','',(sign>0?'+':'−')+pct+'%');b.type='button';b.onclick=()=>{const e=entryPrice();if(!e)return;const dir=(state.side==='long'?1:-1)*sign;field.i.value=money(e*(1+dir*pct/100));paintTicket();draw()};row.append(b)}const off=el('button','','Off');off.type='button';off.onclick=()=>{field.i.value='';paintTicket();draw()};row.append(off);field.w.append(row)};
 quick(tp,[2,5,10],1);quick(sl,[1,3,5],-1);prot.append(tp.w,sl.w);
 for(const [k,f] of [['limit',lim],['tp',tp],['sl',sl]]){f.i.addEventListener('focus',()=>{state.pick=k;paintPick()});f.i.addEventListener('input',()=>{paintTicket();draw()})}
 const summary=el('dl','nm-summary'),go=el('button','nm-go'),err=el('p','nm-err');go.type='button';
 const tcard=el('div','nm-tcard');ticket.append(el('h3','','Order'),tcard,amtWrap,levWrap,summary,sideSeg,err,el('p','nm-note','After you buy or sell, tap +TP or +SL next to your trade on the chart and drag the line to where you want to take profit or stop a loss. Nova Coins only · 1% fee to open · trades close after 30 minutes.'));
 const strip=el('div','nm-strip');body.append(watch,center,ticket);root.append(top,strip,body);document.body.append(root);document.documentElement.classList.add('nm-open');
 state.type='market';buy.onclick=()=>place('long');sell.onclick=()=>place('short');amt.oninput=()=>{store('nova_nm_amt',amt.value);paintTicket();draw()};

 const info=()=>SYMBOLS.find(s=>s.sym===state.sym);
 const candles=()=>{const raw=state.data?.sym===state.sym?state.data.candles:[];if(state.tf===1)return raw;const out=[];for(let i=0;i<raw.length;i+=state.tf){const g=raw.slice(i,i+state.tf);out.push([g[0][0],g[0][1],Math.max(...g.map(c=>c[2])),Math.min(...g.map(c=>c[3])),g[g.length-1][4],g.reduce((a,c)=>a+c[5],0)])}return out};
 const price=()=>{const c=state.data?.sym===state.sym?state.data.candles:null;return c?.length?c[c.length-1][4]:0};
 const entryPrice=()=>state.type==='limit'?(+limitIn.value||0):price();
 let art={};gameArt().then(a=>{art=a;paintWatch();paintTop()});

 function paintTop(){const i=info(),b=state.data?.board?.find(x=>x.sym===state.sym),p=price(),ch=b?.change||0;
  symBtn.replaceChildren();const img=el('span','nm-art');if(art[i.sym]){const im=el('img');im.src=art[i.sym];im.alt='';img.append(im)}else img.textContent=i.sym[0];symBtn.append(img,el('b','',i.sym),el('small','',i.name));
  const pb=el('b','',p?money(p):'—');if(state.lastPx&&p&&p!==state.lastPx&&state.lastSym===state.sym)pb.classList.add(p>state.lastPx?'flash-up':'flash-down');state.lastPx=p;state.lastSym=state.sym;quote.replaceChildren(pb,el('span',ch>=0?'up':'down',(ch>=0?'+':'')+ch.toFixed(2)+'%'));paintStrip();
  for(const b2 of tfs.children)b2.setAttribute('aria-pressed',String(+b2.dataset.tf===state.tf));for(const b2 of inds.children)b2.setAttribute('aria-pressed',String(!!state[b2.dataset.ind]));
  bal.replaceChildren(el('small','','Balance'),el('b','',fmt(state.coins)))}
 function paintStrip(){const raw=state.data?.sym===state.sym?state.data.candles:[];strip.replaceChildren();const live=el('span','nm-live');live.append(el('i'),document.createTextNode('LIVE'));strip.append(live);if(!raw.length)return;
  const o=raw[0][1],hi=Math.max(...raw.map(c=>c[2])),lo=Math.min(...raw.map(c=>c[3])),vol=raw.reduce((a,c)=>a+c[5],0);
  const stat=(k,v,cls)=>{const x=el('span','nm-stat');x.append(el('small','',k),el('b',cls||'',v));strip.append(x)};stat('30m open',money(o));stat('High',money(hi),'up');stat('Low',money(lo),'down');stat('Range',((hi/lo-1)*100).toFixed(2)+'%');stat('Volume',fmt(vol));
  const open=state.data?.positions||[],pl=open.reduce((a,p)=>a+p.value-p.coins,0),inv=open.reduce((a,p)=>a+p.coins,0);stat('Open trades',String(open.length));stat('Orders',String((state.data?.orders||[]).length));stat('Open P/L',signed(pl),pl>=0?'up':'down');stat('Invested',fmt(inv))}
 function spark(c,vals){const ctx2=c.getContext('2d'),w=c.width=120,h=c.height=34;const mn=Math.min(...vals),mx=Math.max(...vals);ctx2.clearRect(0,0,w,h);ctx2.beginPath();vals.forEach((v,i)=>{const x=i/(vals.length-1)*w,y=h-2-(v-mn)/((mx-mn)||1)*(h-4);i?ctx2.lineTo(x,y):ctx2.moveTo(x,y)});ctx2.strokeStyle=vals[vals.length-1]>=vals[0]?'#26c281':'#ff5b6e';ctx2.lineWidth=1.6;ctx2.stroke()}
 function paintWatch(){const list=watch.querySelector('.nm-watch-list');list.replaceChildren();for(const b of state.data?.board||SYMBOLS.map(s=>({sym:s.sym,name:s.name,price:0,change:0,spark:[]}))){const row=el('button','nm-wrow'+(b.sym===state.sym?' on':''));row.type='button';
   const a=el('span','nm-art');if(art[b.sym]){const im=el('img');im.src=art[b.sym];im.alt='';a.append(im)}else a.textContent=b.sym[0];
   const names=el('span','nm-wname');names.append(el('b','',b.sym),el('small','',b.name));const nums=el('span','nm-wnum');nums.append(el('b','',b.price?money(b.price):'—'),el('small',b.change>=0?'up':'down',(b.change>=0?'+':'')+b.change.toFixed(2)+'%'));
   const c=el('canvas','nm-spark');if(b.spark?.length>1)spark(c,b.spark);row.append(a,names,c,nums);row.onclick=()=>{state.sym=b.sym;state.bars=0;state.pan=0;limitIn.value='';tp.i.value='';sl.i.value='';store('nova_nm_sym',b.sym);paintWatch();paintTop();paintTicket();draw();poll()};list.append(row)}}
 function paintCard(){const i=info(),b=state.data?.board?.find(x=>x.sym===state.sym),p=price();tcard.replaceChildren();const a=el('span','nm-art big');if(art[i.sym]){const im=el('img');im.src=art[i.sym];im.alt='';a.append(im)}else a.textContent=i.sym[0];const t=el('div','nm-tcard-t');t.append(el('b','',i.sym),el('small','',i.name));const q=el('div','nm-tcard-q');q.append(el('b','',p?money(p):'—'),el('small',(b?.change||0)>=0?'up':'down',((b?.change||0)>=0?'+':'')+(b?.change||0).toFixed(2)+'%'));tcard.append(a,t,q)}
 function paintPick(){const labels={limit:'Click the chart to set your limit price',tp:'Click the chart to set your take profit',sl:'Click the chart to set your stop loss'};pickTip.textContent=state.pick?labels[state.pick]:'';pickTip.classList.toggle('on',!!state.pick);
  for(const [k,f] of [['limit',lim],['tp',tp],['sl',sl]])f.w.classList.toggle('picking',state.pick===k)}
 // Problems with the ticket as typed (shown before sending, same rules as the server).
 function ticketProblem(){const p=price(),e=entryPrice(),t=+tp.i.value||0,s=+sl.i.value||0,long=state.side==='long';
  if(state.type==='limit'){if(!e)return 'Enter a limit price.';if(long?e>=p:e<=p)return long?'A buy limit goes below the current price.':'A sell limit goes above the current price.'}
  if(t&&(long?t<=e:t>=e))return long?'Take profit must be above the entry.':'Take profit must be below the entry.';
  if(s&&(long?s>=e:s<=e))return long?'Stop loss must be below the entry.':'Stop loss must be above the entry.';return ''}
 function paintTicket(){paintCard();paintPick();const p=price(),e=entryPrice()||p,coins=Math.floor(+amt.value||0),margin=Math.floor(coins*(1-FEE)),pos={side:state.side,lev:state.lev,entry:e||1};
  {const off=state.busy||coins<100||coins>state.coins||!p;buy.disabled=sell.disabled=off;buy.replaceChildren(el('small','','Buy · price goes up'),el('b','',p?money(p):'—'));sell.replaceChildren(el('small','','Sell · price goes down'),el('b','',p?money(p):'—'));
   buy.title=sell.title=coins>state.coins?'Not enough Nova Coins':coins<100?'Trade at least 100 Nova Coins':''}for(const b of levSeg.children)b.setAttribute('aria-pressed',String(+b.dataset.lev===state.lev));for(const b of typeSeg.children)b.setAttribute('aria-pressed',String(b.dataset.type===state.type));
  lim.w.hidden=state.type!=='limit';lim.h.textContent=state.side==='long'?'Buys when the price falls to this · click the chart to pick':'Sells short when the price rises to this · click the chart to pick';
  const liq=liquidationPrice(pos),t=+tp.i.value||0,s=+sl.i.value||0;summary.replaceChildren();
  const row=(k,v,cls)=>{summary.append(el('dt','',k),el('dd',cls||'',v))};
  row(state.type==='limit'?'Entry (limit)':'Entry (market)',e?money(e):'—');row('Position size',fmt(margin*state.lev)+' coins');row('Fee (1%)',fmt(coins-margin));row('Liquidation',liq?money(liq):'none');
  if(t&&e)row('If it hits take profit',signed(valueAt(margin,state.lev,state.side,e,t)-coins),'up');
  if(s&&e)row('If it hits stop loss',signed(valueAt(margin,state.lev,state.side,e,s)-coins),'down');
  if(!t&&!s)row('If price moves 1%','±'+fmt(Math.round(margin*state.lev*.01))+' coins');
  const problem=ticketProblem();go.className='nm-go '+state.side;go.textContent=(state.type==='limit'?(state.side==='long'?'Place buy limit ':'Place sell limit '):(state.side==='long'?'Buy ':'Sell '))+info().sym+' · '+fmt(coins);
  go.disabled=state.busy||coins<100||coins>state.coins||!p||!!problem;go.title=problem;if(problem&&(limitIn.value||tp.i.value||sl.i.value))err.textContent=problem;else if(err.dataset.from==='ticket')err.textContent='';if(problem)err.dataset.from='ticket'}
 // inline editor for take profit / stop loss on an open trade
 function editor(r){const box=el('div','nm-edit'),t=el('input'),s=el('input'),save=el('button','nm-close','Save'),cancel=el('button','nm-close ghost','Cancel');
  for(const [i,v,ph] of [[t,r.tp,'Take profit'],[s,r.sl,'Stop loss']]){i.type='number';i.step='0.01';i.placeholder=ph;i.value=v?money(v):''}save.type=cancel.type='button';
  box.append(el('small','','Take profit'),t,el('small','','Stop loss'),s,save,cancel);cancel.onclick=()=>{state.editing=null;paintTable()};
  save.onclick=async()=>{save.disabled=true;try{await call({op:'protect',id:r.id,tp:+t.value||0,sl:+s.value||0});state.editing=null;await poll()}catch(e){err.textContent=e?.message||'Could not save.';save.disabled=false}};return box}
 function paintTable(){for(const b of btabs.querySelectorAll('[data-tab]'))b.setAttribute('aria-selected',String(b.dataset.tab===state.tab));const open=state.data?.positions||[],orders=state.data?.orders||[];
  btabs.querySelector('[data-tab=positions]').textContent='Positions ('+open.length+')';btabs.querySelector('[data-tab=orders]').textContent='Orders ('+orders.length+')';
  {const pl=open.reduce((a,p)=>a+p.value-p.coins,0);plSum.replaceChildren();if(open.length)plSum.append(el('small','','Open P/L'),el('b',pl>=0?'up':'down',signed(pl)))}table.replaceChildren();
  if(state.tab==='orders'){if(!orders.length){table.append(el('p','nm-empty','No limit orders. Switch the ticket to Limit to buy or sell at a set price.'));return}
   const head=el('div','nm-tr nm-th');for(const h of ['Stock','Order','Size','Limit','Now','Take profit','Stop loss',''])head.append(el('span','',h));table.append(head);
   for(const o of orders){const now=state.data?.board?.find(b=>b.sym===o.sym)?.price||0,tr=el('div','nm-tr'),x=el('button','nm-close','Cancel');x.type='button';x.onclick=async()=>{x.disabled=true;try{await call({op:'cancel',id:o.id});await poll()}catch(e){err.textContent=e?.message;x.disabled=false}};
    tr.append(el('b','',o.sym),el('span',o.side==='long'?'up':'down',(o.side==='long'?'Buy ':'Sell ')+o.lev+'×'),el('span','',fmt(o.coins)),el('span','',money(o.limit)),el('span','',now?money(now):'—'),el('span','up',o.tp?money(o.tp):'—'),el('span','down',o.sl?money(o.sl):'—'),x);table.append(tr)}return}
  const rows=state.tab==='positions'?open:(state.data?.history||[]).filter(r=>r.reason!=='filled'&&r.reason!=='order expired');if(!rows.length){table.append(el('p','nm-empty',state.tab==='positions'?'No open trades. Pick a stock and place an order.':'Closed trades will show here.'));return}
  const head=el('div','nm-tr nm-th');for(const h of ['Stock','Side','Size','Entry',state.tab==='positions'?'Mark':'Exit','P/L',state.tab==='positions'?'TP / SL':'Result',''])head.append(el('span','',h));table.append(head);
  for(const r of rows){const tr=el('div','nm-tr'),val=state.tab==='positions'?r.value:r.payout,pl=val-r.coins;tr.append(el('b','',r.sym),el('span',r.side==='long'?'up':'down',(r.side==='long'?'Long ':'Short ')+r.lev+'×'),el('span','',fmt(r.coins)),el('span','',money(r.entry)),el('span','',money(state.tab==='positions'?r.price:r.exit)),el('span',pl>=0?'up':'down',signed(pl)+' ('+((pl/r.coins)*100).toFixed(1)+'%)'));
   if(state.tab==='positions'){const lv=el('span','nm-levels');lv.append(el('i','up',r.tp?money(r.tp):'—'),document.createTextNode(' / '),el('i','down',r.sl?money(r.sl):'—'));tr.append(lv);const acts=el('span','nm-acts'),ed=el('button','nm-close ghost','TP/SL'),x=el('button','nm-close','Close');ed.type=x.type='button';
    ed.onclick=()=>{state.editing=state.editing===r.id?null:r.id;paintTable()};x.onclick=async()=>{x.disabled=true;try{await call({op:'close',id:r.id});await poll()}catch(e){err.textContent=e?.message||'Could not close.';x.disabled=false}};acts.append(ed,x);tr.append(acts)}
   else tr.append(el('span','nm-reason '+(String(r.reason).replace(/\s/g,'-')),r.reason),el('span'));
   table.append(tr);if(state.editing===r.id)table.append(editor(r))}}
 // ---- chart
 function tag(g,x,y,text,bg,fg='#fff'){g.font='bold 11px system-ui';const w=g.measureText(text).width+14;g.fillStyle=bg;g.beginPath();g.roundRect?g.roundRect(x-w,y-10,w,20,5):g.rect(x-w,y-10,w,20);g.fill();g.fillStyle=fg;g.textAlign='left';g.textBaseline='middle';g.fillText(text,x-w+7,y);return {x0:x-w,w}}
 const lvl=(p,w)=>state.dragLine&&state.dragLine.id===p.id&&state.dragLine.which===w?state.dragLine.value:(p[w]||0);
 function hline(g,y,w,color,dash){g.setLineDash(dash||[]);g.strokeStyle=color;g.lineWidth=1.2;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();g.setLineDash([])}
 function draw(){const cs=candles(),dpr=Math.min(2,devicePixelRatio||1),W=chartBox.clientWidth,H=chartBox.clientHeight;if(!W||!H)return;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';
  const g=canvas.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);if(!cs.length)return;
  const padR=70,padB=24,padT=34,plotW=W-padR,volH=state.vol?(H-padB)*.18:0,plotH=H-padB-padT-volH-6;const fit=Math.max(20,Math.floor(plotW/9));state.bars=Math.max(12,Math.min(cs.length,state.bars||fit));state.pan=Math.max(0,Math.min(cs.length-state.bars,state.pan||0));const end=cs.length-state.pan,view=cs.slice(Math.max(0,end-state.bars),end);state.view={plotW,count:view.length};
  // keep your entry, take profit, stop loss and orders on screen
  const levels=[];for(const p of (state.data?.positions||[]))if(p.sym===state.sym)levels.push(p.entry,p.tp,p.sl);for(const o of (state.data?.orders||[]))if(o.sym===state.sym)levels.push(o.limit,o.tp,o.sl);levels.push(state.type==='limit'?+limitIn.value:0,+tp.i.value,+sl.i.value);
  const lv=levels.filter(v=>v>0),hi=Math.max(...view.map(c=>c[2]),...lv),lo=Math.min(...view.map(c=>c[3]),...lv),span=(hi-lo)||hi*.01,top0=hi+span*.08,bot0=lo-span*.08;const Y=v=>padT+(top0-v)/(top0-bot0)*plotH;const step=plotW/view.length,bw=Math.max(2,step*.62);
  state.scale={padT,plotH,top0,bot0,plotW};const inside=y=>y>=padT&&y<=padT+plotH;const clampY=y=>Math.max(padT+10,Math.min(padT+plotH-10,y));
  // grid + price axis
  g.font='11px system-ui';g.textAlign='left';g.textBaseline='middle';for(let i=0;i<=5;i++){const v=bot0+(top0-bot0)*i/5,y=Y(v);g.strokeStyle='rgba(255,255,255,.05)';g.beginPath();g.moveTo(0,y);g.lineTo(plotW,y);g.stroke();g.fillStyle='rgba(255,255,255,.45)';g.fillText(money(v),plotW+8,y)}
  // time axis
  g.textAlign='center';g.textBaseline='top';const every=Math.max(1,Math.floor(view.length/6));view.forEach((c,i)=>{if(i%every)return;const x=i*step+step/2;g.strokeStyle='rgba(255,255,255,.04)';g.beginPath();g.moveTo(x,padT);g.lineTo(x,H-padB);g.stroke();const d=new Date(c[0]*CANDLE_MS);g.fillStyle='rgba(255,255,255,.4)';g.fillText(d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit',second:state.tf===1?'2-digit':undefined}),x,H-padB+6)});
  // watermark like TradingView
  g.save();g.textAlign='center';g.textBaseline='middle';g.fillStyle='rgba(255,255,255,.04)';g.font='900 '+Math.round(Math.min(plotW/5,110))+'px system-ui';g.fillText(info().sym,plotW/2,padT+plotH/2-14);g.font='600 '+Math.round(Math.min(plotW/28,20))+'px system-ui';g.fillText(info().name+' · Nova Market',plotW/2,padT+plotH/2+Math.min(plotW/9,56));g.restore();
  // soft glow under the closing prices
  {const grad=g.createLinearGradient(0,padT,0,padT+plotH),upAll=view[view.length-1][4]>=view[0][1];grad.addColorStop(0,upAll?'rgba(38,194,129,.16)':'rgba(255,91,110,.14)');grad.addColorStop(1,'rgba(0,0,0,0)');g.beginPath();view.forEach((c,i)=>{const x=i*step+step/2;i?g.lineTo(x,Y(c[4])):g.moveTo(x,Y(c[4]))});g.lineTo((view.length-1)*step+step/2,padT+plotH);g.lineTo(step/2,padT+plotH);g.closePath();g.fillStyle=grad;g.fill()}
  // volume
  if(state.vol){const vmax=Math.max(...view.map(c=>c[5]));view.forEach((c,i)=>{const h=c[5]/vmax*volH,x=i*step+step/2;g.fillStyle=c[4]>=c[1]?'rgba(38,194,129,.28)':'rgba(255,91,110,.28)';g.fillRect(x-bw/2,H-padB-h,bw,h)})}
  // your trades on this stock: the zone between entry and now is shaded green (winning) or red (losing)
  const mine=(state.data?.positions||[]).filter(p=>p.sym===state.sym),now=price();
  // candles
  view.forEach((c,i)=>{const x=i*step+step/2,up=c[4]>=c[1],col=up?'#26c281':'#ff5b6e';g.strokeStyle=col;g.lineWidth=1;g.beginPath();g.moveTo(x,Y(c[2]));g.lineTo(x,Y(c[3]));g.stroke();g.fillStyle=col;const y1=Y(Math.max(c[1],c[4])),y2=Y(Math.min(c[1],c[4]));g.fillRect(x-bw/2,y1,bw,Math.max(1,y2-y1))});
  // EMA lines
  if(state.ema&&cs.length>21){g.save();g.beginPath();g.rect(0,padT,plotW,plotH);g.clip();const closes=cs.map(c=>c[4]);for(const [n,col] of [[9,'#5b8cff'],[21,'#f5a524']]){const e=ema(closes,n).slice(0,cs.length-(state.pan||0)).slice(-view.length);g.strokeStyle=col;g.lineWidth=1.6;g.beginPath();e.forEach((v,i)=>{const x=i*step+step/2;i?g.lineTo(x,Y(v)):g.moveTo(x,Y(v))});g.stroke()}g.restore()}
  // trade lines + labels: entry with live P/L, take profit (green), stop loss (red)
  // drag a TP/SL line to move it; tap +TP / +SL to add one; × removes it
  state.hits=[];const ax=plotW-8;
  // simple: a thin dashed line where you bought, then the TP (green) and SL (red) lines you can drag
  for(const p of mine){const ye=Y(p.entry);if(inside(ye)){hline(g,ye,plotW,'rgba(255,255,255,.35)',[4,4]);g.font='bold 10px system-ui';g.fillStyle='rgba(255,255,255,.55)';g.textAlign='left';g.textBaseline='bottom';g.fillText('Bought '+money(p.entry),6,ye-3)}
   for(const w of ['tp','sl']){const v=lvl(p,w);if(!v)continue;const y=clampY(Y(v)),col=w==='tp'?'#26a69a':'#ef5350';hline(g,y,plotW,col,[6,3,2,3]);
    const val=valueAt(p.margin,p.lev,p.side,p.entry,v)-p.coins,dragging=state.dragLine?.id===p.id&&state.dragLine.which===w;
    const b=tag(g,ax,y,(w==='tp'?'TP  ':'SL  ')+signed(val)+(dragging?'  @ '+money(v):''),col);const x=tag(g,b.x0-3,y,'×','rgba(28,30,38,.95)','rgba(255,255,255,.7)');
    state.hits.push({kind:'line',id:p.id,which:w,y},{kind:'grab',id:p.id,which:w,x0:b.x0,w:b.w,y},{kind:'remove',id:p.id,which:w,x0:x.x0,w:x.w,y})}}
  // pending limit orders
  for(const o of (state.data?.orders||[]).filter(o=>o.sym===state.sym)){const y=Y(o.limit);if(!inside(y))continue;hline(g,y,plotW,'rgba(120,150,255,.9)',[3,4]);tag(g,plotW-6,y,(o.side==='long'?'BUY LIMIT ':'SELL LIMIT ')+money(o.limit)+' · '+fmt(o.coins),'rgba(91,120,255,.92)')}
  // what the ticket would place (faint preview while you type)
  {const coins=Math.floor(+amt.value||0),margin=Math.floor(coins*(1-FEE)),e=entryPrice();
   if(state.type==='limit'&&e){const y=Y(e);if(inside(y)){hline(g,y,plotW,'rgba(255,255,255,.55)',[2,4]);tag(g,plotW-6,y,'Your limit '+money(e),'rgba(60,64,80,.95)')}}
   for(const [v,col,lab] of [[+tp.i.value,'rgba(38,194,129,.55)','Your TP'],[+sl.i.value,'rgba(255,91,110,.55)','Your SL']]){if(!v||!e)continue;const y=Y(v);if(!inside(y))continue;hline(g,y,plotW,col,[2,4]);tag(g,plotW-6,y,lab+' '+money(v)+'  '+signed(valueAt(margin,state.lev,state.side,e,v)-coins),col)}}
  // last price tag
  const lastC=view[view.length-1],ly=Y(lastC[4]),up=lastC[4]>=lastC[1];g.setLineDash([2,3]);g.strokeStyle=up?'#26c281':'#ff5b6e';g.beginPath();g.moveTo(0,ly);g.lineTo(plotW,ly);g.stroke();g.setLineDash([]);g.fillStyle=up?'#26c281':'#ff5b6e';g.fillRect(plotW+2,ly-10,padR-4,20);g.fillStyle='#fff';g.textAlign='left';g.textBaseline='middle';g.font='bold 11px system-ui';g.fillText(money(lastC[4]),plotW+8,ly);
  // crosshair + legend
  let shown=lastC;if(state.hover){const i=Math.min(view.length-1,Math.max(0,Math.floor(state.hover.x/step)));shown=view[i];const x=i*step+step/2;g.strokeStyle=state.pick?'rgba(255,255,255,.6)':'rgba(255,255,255,.35)';g.setLineDash([3,3]);g.beginPath();g.moveTo(x,padT);g.lineTo(x,H-padB);g.moveTo(0,state.hover.y);g.lineTo(plotW,state.hover.y);g.stroke();g.setLineDash([]);
   const hv=top0-(state.hover.y-padT)/plotH*(top0-bot0);if(state.hover.y>padT&&state.hover.y<padT+plotH){g.fillStyle=state.pick?'#fff':'rgba(60,64,80,.95)';g.fillRect(plotW+2,state.hover.y-10,padR-4,20);g.fillStyle=state.pick?'#111':'#fff';g.font='11px system-ui';g.fillText(money(hv),plotW+8,state.hover.y)}}
  const chg=(shown[4]/shown[1]-1)*100;legend.innerHTML='';legend.append(el('b','',info().sym+' · '+({1:'5s',6:'30s',12:'1m'})[state.tf]));for(const [k,v] of [['O',shown[1]],['H',shown[2]],['L',shown[3]],['C',shown[4]]]){const s=el('span');s.append(el('i','',k),el('em',shown[4]>=shown[1]?'up':'down',money(v)));legend.append(s)}legend.append(el('span',chg>=0?'up':'down',(chg>=0?'+':'')+chg.toFixed(2)+'%'));if(state.ema)legend.append(el('span','nm-l-ema','EMA 9'),el('span','nm-l-ema2','EMA 21'))}
 canvas.addEventListener('pointermove',e=>{const r=canvas.getBoundingClientRect();state.hover={x:e.clientX-r.left,y:e.clientY-r.top};draw()});canvas.addEventListener('pointerleave',()=>{state.hover=null;draw()});
 let drag=null;
 const local=e=>{const r=canvas.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}};
 const hitAt=(x,y)=>{const h=state.hits||[];for(let i=h.length-1;i>=0;i--){const t=h[i];if(t.kind!=='line'&&x>=t.x0&&x<=t.x0+t.w&&Math.abs(y-t.y)<=10)return t}for(const t of h)if(t.kind==='line'&&Math.abs(y-t.y)<6&&x<(state.scale?.plotW||0))return t;return null};
 const priceAtY=y=>{const s=state.scale;return Math.round((s.top0-(y-s.padT)/s.plotH*(s.top0-s.bot0))*100)/100};
 async function saveLevels(id,patch){const p=(state.data?.positions||[]).find(x=>x.id===id);if(!p){state.dragLine=null;return}const body={op:'protect',id,tp:p.tp||0,sl:p.sl||0,...patch};
  try{await call(body);p.tp=body.tp;p.sl=body.sl;err.textContent=''}catch(e){err.dataset.from='';err.textContent=e?.message||'Could not set that level.'}state.dragLine=null;paintTable();draw();paintPosCard()}
 // a TP/SL a little past the current price, so it never triggers right away; drag the line to fine-tune it
 const addLevel=(p,which)=>{const now=price(),long=p.side==='long';const v=which==='tp'?(long?Math.max(now,p.entry)*1.02:Math.min(now,p.entry)*.98):(long?Math.min(now,p.entry)*.99:Math.max(now,p.entry)*1.01);return saveLevels(p.id,{[which]:Math.round(v*100)/100})};
 // P/L card on the chart: what you bought, what it is worth now, and a bar that fills red (losing) or green (winning)
 function paintPosCard(){const mine=(state.data?.positions||[]).filter(p=>p.sym===state.sym).slice(-3).reverse();posCard.replaceChildren();posCard.hidden=!mine.length;chartBox.classList.toggle('has-pos',!!mine.length);
  for(const p of mine){const pl=p.value-p.coins,pct=pl/p.coins*100,win=pl>=0,card=el('div','nm-pc '+(win?'win':'lose'));
   const head=el('div','nm-pc-head');head.append(el('span','nm-pc-side '+p.side,(p.side==='long'?'▲ Buy ':'▼ Sell ')+p.lev+'×'),el('b','',signed(pl)+' coins'),el('small','',(pct>=0?'+':'')+pct.toFixed(1)+'%'));
   const line=el('div','nm-pc-line');line.append(el('span','','You put in '),el('b','',fmt(p.coins)),el('span','',' → worth now '),el('b',win?'up':'down',fmt(p.value)));
   // bar: middle = what you put in; fills right in green when you're up, left in red when you're down (full side = ±10%)
   const bar=el('div','nm-pc-bar'),fill=el('i','nm-pc-fill'),k=Math.min(1,Math.abs(pct)/10)*50;fill.style.width=k+'%';fill.style.left=win?'50%':(50-k)+'%';bar.append(fill,el('i','nm-pc-mid'));
   for(const w of ['sl','tp']){if(!p[w])continue;const v=valueAt(p.margin,p.lev,p.side,p.entry,p[w])-p.coins,pos=50+Math.max(-50,Math.min(50,v/p.coins*100/10*50));const m=el('span','nm-pc-mark '+w);m.style.left=pos+'%';m.title=(w==='tp'?'Take profit ':'Stop loss ')+signed(v);bar.append(m)}
   const scale=el('div','nm-pc-scale');scale.append(el('span','','−10%'),el('span','','even'),el('span','','+10%'));
   const acts=el('div','nm-pc-acts');for(const w of ['tp','sl']){const b=el('button','nm-pc-btn '+w);b.type='button';if(p[w]){const v=valueAt(p.margin,p.lev,p.side,p.entry,p[w])-p.coins;b.textContent=(w==='tp'?'TP ':'SL ')+signed(v)+' ×';b.title='Remove';b.onclick=()=>saveLevels(p.id,{[w]:0})}else{b.textContent=w==='tp'?'+ Take profit':'+ Stop loss';b.onclick=()=>addLevel(p,w)}acts.append(b)}
   const x=el('button','nm-pc-btn close','Close');x.type='button';x.onclick=async()=>{x.disabled=true;try{await call({op:'close',id:p.id});await poll()}catch(e){err.textContent=e?.message||'Could not close.';x.disabled=false}};acts.append(x);
   card.append(head,line,bar,scale,acts);posCard.append(card)}}
 canvas.addEventListener('pointerdown',e=>{const {x,y}=local(e),h=hitAt(x,y);
  if(h){e.stopPropagation();const p=(state.data?.positions||[]).find(q=>q.id===h.id);if(!p)return;
   if(h.kind==='add'){const now=price(),long=p.side==='long';const v=h.which==='tp'?(long?Math.max(now,p.entry)*1.02:Math.min(now,p.entry)*.98):(long?Math.min(now,p.entry)*.99:Math.max(now,p.entry)*1.01);saveLevels(p.id,{[h.which]:Math.round(v*100)/100});return}
   if(h.kind==='remove'){saveLevels(p.id,{[h.which]:0});return}
   state.dragLine={id:p.id,which:h.which,value:p[h.which]};canvas.setPointerCapture(e.pointerId);draw();return}
  drag={x:e.clientX,y:e.clientY,pan:state.pan||0,moved:false};canvas.setPointerCapture(e.pointerId);canvas.classList.add('dragging')});
 canvas.addEventListener('pointermove',e=>{const {x,y}=local(e);if(state.dragLine){if(state.scale)state.dragLine.value=priceAtY(Math.max(state.scale.padT,Math.min(state.scale.padT+state.scale.plotH,y)));draw();return}
  if(!drag){const h=hitAt(x,y);canvas.style.cursor=h?(h.kind==='line'||h.kind==='grab'?'ns-resize':'pointer'):''}});
 canvas.addEventListener('pointerup',()=>{const d=state.dragLine;if(d)saveLevels(d.id,{[d.which]:d.value})});
 canvas.addEventListener('pointermove',e=>{if(!drag||!state.view)return;if(Math.abs(e.clientX-drag.x)>4)drag.moved=true;const per=state.view.plotW/Math.max(1,state.view.count);state.pan=Math.max(0,drag.pan+Math.round((e.clientX-drag.x)/per));draw()});
 // a click (no drag) sets the price for whichever box you are picking: limit, take profit or stop loss
 canvas.addEventListener('pointerup',e=>{const was=drag;drag=null;canvas.classList.remove('dragging');if(!was||was.moved||!state.pick||!state.scale)return;const r=canvas.getBoundingClientRect(),y=e.clientY-r.top,s=state.scale;if(y<s.padT||y>s.padT+s.plotH||e.clientX-r.left>s.plotW)return;
  const v=s.top0-(y-s.padT)/s.plotH*(s.top0-s.bot0),field={limit:lim,tp,sl}[state.pick];if(state.pick==='limit'&&state.type!=='limit'){state.type='limit';store('nova_nm_type','limit')}field.i.value=money(v);paintTicket();draw()});
 canvas.addEventListener('pointercancel',()=>{drag=null;canvas.classList.remove('dragging')});
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(!state.view)return;const r=canvas.getBoundingClientRect(),fx=Math.min(1,Math.max(0,(e.clientX-r.left)/state.view.plotW));
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY)){const per=state.view.plotW/Math.max(1,state.view.count);state.pan=Math.max(0,(state.pan||0)-Math.round(e.deltaX/per));draw();return}
  const old=state.bars||state.view.count,next=Math.round(old*Math.exp(e.deltaY*(e.ctrlKey?.01:.0015)));const total=candles().length,bars=Math.max(12,Math.min(total,next));
  state.pan=Math.max(0,Math.round((state.pan||0)+(old-bars)*(1-fx)));state.bars=bars;draw();zoomTag()},{passive:false});
 canvas.addEventListener('dblclick',()=>{state.bars=0;state.pan=0;draw();zoomTag()});
 const zoomBox=el('div','nm-zoom');const zin=el('button','','+'),zout=el('button','','−'),zreset=el('button','nm-zoom-reset','Live');for(const b of [zin,zout,zreset])b.type='button';zin.title='Zoom in';zout.title='Zoom out';zreset.title='Back to the latest candles';
 const zoomBy=k=>{const old=state.bars||(state.view?.count||60);state.bars=Math.max(12,Math.min(candles().length,Math.round(old*k)));draw();zoomTag()};zin.onclick=()=>zoomBy(.7);zout.onclick=()=>zoomBy(1.4);zreset.onclick=()=>{state.bars=0;state.pan=0;draw();zoomTag()};
 const zoomTag=()=>{zreset.classList.toggle('away',(state.pan||0)>0)};zoomBox.append(zout,zin,zreset);chartBox.append(zoomBox,el('div','nm-hint','Scroll to zoom · drag to move · double-click to reset'));
 const ro=new ResizeObserver(()=>draw());ro.observe(chartBox);
 // clicking outside the price boxes stops "pick on chart" mode
 root.addEventListener('pointerdown',e=>{if(e.target===canvas||e.target.closest('.nm-pricefield'))return;if(state.pick){state.pick=null;paintPick();draw()}});

 async function place(side){if(state.busy)return;state.busy=true;state.side=side;err.textContent='';err.dataset.from='';paintTicket();
  try{await call({op:'open',sym:state.sym,side,lev:state.lev,coins:Math.floor(+amt.value||0),type:'market'});state.tab='positions';await poll()}
  catch(e){err.textContent=e?.message||'The order did not go through.'}finally{state.busy=false;paintTicket()}}
 let timer=0,alive=true;
 async function poll(){clearTimeout(timer);if(!alive)return;try{const r=await call({op:'status',sym:state.sym});{const prev=state.data?.sym===r.sym?state.data.candles:null;if(prev&&prev.length&&r.candles.length&&(state.pan||0)>0){const added=Math.max(0,r.candles[r.candles.length-1][0]-prev[prev.length-1][0]);state.pan+=Math.round(added/state.tf)}}state.data=r;
   if(r.closed?.length){err.dataset.from='';err.textContent=r.closed.map(c=>c.reason==='filled'?c.sym+' limit filled at '+money(c.entry):c.reason==='order expired'?c.sym+' limit expired · refunded':c.sym+' '+c.reason+': '+signed(c.payout-c.coins)).join(' · ')}
   paintTop();paintWatch();paintTicket();paintTable();draw();paintPosCard()}catch(e){err.textContent=e?.message||'The market could not load. Retrying…'}if(alive)timer=setTimeout(poll,document.hidden?8000:2000)}
 const shut=()=>{alive=false;clearTimeout(timer);ro.disconnect();root.classList.add('out');document.documentElement.classList.remove('nm-open');removeEventListener('keydown',onKey);setTimeout(()=>root.remove(),220)};
 const onKey=e=>{if(e.key==='Escape'){if(state.pick){state.pick=null;paintPick();draw();return}shut()}};addEventListener('keydown',onKey);close.onclick=shut;
 paintTop();paintWatch();paintTicket();paintTable();poll();
}
