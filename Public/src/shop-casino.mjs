// Nova Casino tables in the Gambling tab: Blackjack (you vs the dealer) and Horse Racing (one live race
// for everyone, every minute). All coins are settled by the server ('storeCasino'); this file only draws.
import {raceTiming,raceCurves,HORSES,rocketTiming,rocketMultiplier,rocketCrashMs,WHEEL_PAY,WHEEL_SLOTS,WHEEL_SPIN_MS,slotColor,wheelTiming,JACKPOT_SPIN_MS,jackpotTiming} from './casino-core.mjs?v=3';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const fmt=n=>Number(n||0).toLocaleString();
const store=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch{}};
const SUIT={S:'♠',H:'♥',D:'♦',C:'♣'};
function card(code,i=0){const c=el('div','cz-card');c.style.setProperty('--i',i);if(code==='??'){c.classList.add('back');c.append(el('span','cz-card-logo','N'));return c}
 const rank=code.slice(0,-1),suit=code.slice(-1);if(suit==='H'||suit==='D')c.classList.add('red');c.append(el('b','',rank),el('i','',SUIT[suit]),el('em','',SUIT[suit]));return c}
function betField(label,key){const wrap=el('div','arc-field'),input=el('input','arc-bet'),chips=el('div','arc-chips');wrap.append(el('label','',label),input,chips);input.type='number';input.min=100;input.max=5000000;input.step=100;input.value=store(key)||'1000';input.setAttribute('aria-label',label);
 const set=v=>{input.value=String(Math.max(100,Math.min(5000000,Math.floor(v))));store(key,input.value)};
 for(const [t,fn]of [['½',v=>v/2],['2×',v=>v*2],['1K',()=>1000],['10K',()=>10000],['100K',()=>100000]]){const b=el('button','',t);b.type='button';b.onclick=()=>set(fn(+input.value||100));chips.append(b)}
 input.onchange=()=>set(+input.value||100);return {wrap,get value(){return Math.floor(+input.value||0)}}}

export function mountCasino(host,ctx,{request,onBalance=()=>{}}){
 const root=el('section','cz arc'),tabs=el('div','arc-tabs cz-tabs'),body=el('div','cz-body');root.append(tabs,body);host.append(root);
 const games=[{id:'blackjack',icon:'♠',name:'Blackjack',sub:'Beat the dealer · 3:2 blackjack'},{id:'horses',icon:'🏇',name:'Horse Racing',sub:'Live race every minute · everyone'},{id:'rocket',icon:'🚀',name:'Rocket Live',sub:'Shared crash every 30 s · everyone'},{id:'duels',icon:'🪙',name:'Coin Duels',sub:'Player vs player · winner takes it'},{id:'wheel',icon:'🎡',name:'Color Wheel',sub:'Shared spin every 30 s · everyone'},{id:'jackpot',icon:'💰',name:'Jackpot',sub:'One pot · winner takes it all'}];
 let current=games.some(g=>g.id===store('nova_cz_game'))?store('nova_cz_game'):'blackjack',stop=()=>{};
 const call=(data)=>request(ctx,'storeCasino',data).then(r=>{if(Number.isFinite(r?.coins))onBalance(r.coins);return r});
 function show(id){stop();stop=()=>{};current=id;store('nova_cz_game',id);for(const b of tabs.children)b.setAttribute('aria-selected',String(b.dataset.game===id));body.replaceChildren();stop=({blackjack,horses,rocket:rocketLive,duels:coinDuels,wheel:colorWheelLive,jackpot:jackpotLive}[id])(body,call)||(()=>{})}
 for(const g of games){const b=el('button','arc-tab');b.type='button';b.setAttribute('role','tab');b.dataset.game=g.id;b.append(el('i','',g.icon),el('span','',g.name),el('small','',g.sub));if(['horses','rocket','wheel','jackpot'].includes(g.id))b.append(el('em','cz-live','LIVE'));if(g.id==='duels')b.append(el('em','cz-live pvp','PVP'));b.onclick=()=>show(g.id);tabs.append(b)}
 show(current);
 return ()=>stop();
}

// ---------- Blackjack ----------
function blackjack(host,call){
 const wrap=el('div','arc-board cz-bj'),side=el('aside','arc-controls'),table=el('div','arc-stage cz-table');wrap.append(side,table);host.append(wrap);
 const bet=betField('Bet · Nova Coins','nova_cz_bj_bet');const deal=el('button','arc-play','Deal'),actions=el('div','cz-actions'),hit=el('button','cz-btn','Hit'),stand=el('button','cz-btn','Stand'),dbl=el('button','cz-btn','Double'),err=el('p','arc-err');
 for(const b of [deal,hit,stand,dbl])b.type='button';actions.append(hit,stand,dbl);
 side.append(bet.wrap,el('p','arc-info','Dealer stands on 17 · Blackjack pays 3:2 · Double on your first two cards'),deal,actions,err,el('p','arc-note','Nova Coins only · the deck is shuffled on the Nova server and the dealer’s hidden card stays secret until the hand ends.'));
 const dealerRow=el('div','cz-hand dealer'),playerRow=el('div','cz-hand player'),banner=el('div','cz-banner'),felt=el('div','cz-felt');
 const label=(t)=>{const l=el('div','cz-hand-label');l.append(el('span','',t),el('b','','–'));return l};const dealerLabel=label('Dealer'),playerLabel=label('You');
 felt.append(el('div','cz-felt-text','BLACKJACK PAYS 3 TO 2 · DEALER STANDS ON 17'));table.append(felt,dealerLabel,dealerRow,banner,playerRow,playerLabel);
 let hand=null,busy=false,shown={dealer:0,player:0};
 function paint(){const active=hand?.state==='active';deal.hidden=active;actions.hidden=!active;dbl.disabled=!active||hand.player.length!==2;
  for(const [row,cards,key] of [[dealerRow,hand?.dealer||[],'dealer'],[playerRow,hand?.player||[],'player']]){if(!hand){row.replaceChildren();shown[key]=0;continue}
   // only new cards animate in; the dealer's hole card flips when revealed
   if(cards.length<shown[key]||row.children.length!==shown[key])row.replaceChildren();[...row.children].forEach((n,i)=>{if(n.classList.contains('back')&&cards[i]!=='??'){const f=card(cards[i],0);f.classList.add('flip');n.replaceWith(f)}});
   for(let i=row.children.length;i<cards.length;i++)row.append(card(cards[i],i-shown[key]));shown[key]=cards.length}
  dealerLabel.querySelector('b').textContent=hand?String(hand.dealerTotal)+(hand.state==='active'?'+':''):'–';playerLabel.querySelector('b').textContent=hand?String(hand.playerTotal):'–';
  banner.className='cz-banner';banner.textContent='';if(hand?.state==='done'){const net=hand.payout-hand.coins;const text={blackjack:'Blackjack! +'+fmt(net),win:'You win +'+fmt(net),push:'Push · bet returned',lose:'Dealer wins −'+fmt(hand.coins),bust:'Bust −'+fmt(hand.coins)}[hand.result];banner.textContent=text;banner.classList.add('show',hand.result==='push'?'push':net>0?'win':'lose')}}
 async function act(op){if(busy)return;busy=true;err.textContent='';for(const b of [deal,hit,stand,dbl])b.disabled=true;
  try{const r=await call(op==='deal'?{game:'blackjack',op,coins:bet.value}:{game:'blackjack',op});if(op==='deal'){dealerRow.replaceChildren();playerRow.replaceChildren();shown={dealer:0,player:0}}hand=r.hand}
  catch(e){err.textContent=e?.message||'That did not go through. Please retry.'}finally{busy=false;for(const b of [deal,hit,stand,dbl])b.disabled=false;paint()}}
 deal.onclick=()=>act('deal');hit.onclick=()=>act('hit');stand.onclick=()=>act('stand');dbl.onclick=()=>act('double');
 call({game:'blackjack',op:'status'}).then(r=>{hand=r.hand;paint()}).catch(()=>paint());paint();
}

// ---------- Horse racing ----------
function horses(host,call){
 const wrap=el('div','arc-board cz-race'),side=el('aside','arc-controls'),stage=el('div','arc-stage cz-track-wrap');wrap.append(side,stage);host.append(wrap);
 const bet=betField('Bet · Nova Coins','nova_cz_race_bet'),picks=el('div','cz-picks'),place=el('button','arc-play','Pick a horse'),err=el('p','arc-err'),mineBox=el('div','cz-mine');place.type='button';
 side.append(el('label','cz-mini-label','Pick your horse'),picks,bet.wrap,place,err,mineBox,el('p','arc-note','One shared race for every Nova player. Bets close 20 s before the start; the winner is drawn on the Nova server after betting closes.'));
 const head=el('div','cz-race-head'),phase=el('div','cz-phase'),clock=el('div','cz-clock'),pool=el('div','cz-pool');head.append(phase,clock,pool);
 const track=el('div','cz-track'),finish=el('div','cz-finish');track.append(finish);const lanes=HORSES.map(h=>{const lane=el('div','cz-lane'),runner=el('div','cz-runner'),tag=el('span','cz-lane-name',h.name);lane.style.setProperty('--c',h.color);runner.append(el('span','cz-horse','🏇'));lane.append(tag,runner);track.append(lane);return {lane,runner}});
 const bettors=el('div','cz-bettors');stage.append(head,track,el('h4','cz-sub','Bets on this race'),bettors);
 let state=null,offset=0,chosen=store('nova_cz_horse')!==null?Number(store('nova_cz_horse')):null,busy=false,raf=0,timer=0,lastFinish=null;
 const now=()=>Date.now()+offset;
 function paintPicks(){picks.replaceChildren();const card=state?.race.card||HORSES.map(h=>({...h,odds:'–'}));for(const h of card){const b=el('button','cz-pick');b.type='button';b.style.setProperty('--c',h.color);b.setAttribute('aria-pressed',String(chosen===h.id));b.append(el('i'),el('span','',h.name),el('b','',(typeof h.odds==='number'?h.odds.toFixed(1):h.odds)+'×'));b.onclick=()=>{chosen=h.id;store('nova_cz_horse',String(h.id));paintPicks();paintButton()};picks.append(b)}}
 function paintButton(){const t=raceTiming(now()),mine=state?.mine,locked=mine&&mine.raceId===t.raceId;place.disabled=busy||t.phase!=='betting'||locked||chosen===null;
  place.textContent=locked?'Bet placed · good luck':t.phase!=='betting'?'Betting closed':chosen===null?'Pick a horse':'Bet '+fmt(bet.value)+' on '+(state?.race.card.find(h=>h.id===chosen)?.name||'')}
 function paintBettors(){bettors.replaceChildren();const list=state?.race.bets||[];if(!list.length){bettors.append(el('p','cz-empty','No bets yet. Be the first.'));return}for(const b of list){const row=el('div','cz-bettor'+(b.mine?' mine':''));const h=HORSES[b.horse];row.style.setProperty('--c',h.color);row.append(el('i'),el('span','',b.name+(b.mine?' (you)':'')),el('small','',h.name),el('b','',fmt(b.coins)));bettors.append(row)}}
 function paintMine(){mineBox.replaceChildren();const m=state?.mine;if(!m)return;const h=HORSES[m.horse];const t=raceTiming(now());
  if(m.settled){const won=m.payout>0;mineBox.append(el('b',won?'win':'lose',won?'Your horse '+h.name+' won! +'+fmt(m.payout-m.coins):h.name+' lost · −'+fmt(m.coins)))}else mineBox.append(el('span','', (m.raceId===t.raceId?'Your bet: ':'Settling: ')+fmt(m.coins)+' on '+h.name))}
 function frame(){raf=requestAnimationFrame(frame);const n=now(),t=raceTiming(n);
  const secs=Math.max(0,Math.ceil(((t.phase==='betting'?t.close:t.phase==='racing'?t.finish:t.next)-n)/1000));
  phase.textContent=t.phase==='betting'?'Betting open':t.phase==='racing'?'And they’re off!':'Results';phase.dataset.phase=t.phase;clock.textContent=t.phase==='results'?'Next race in '+secs+'s':t.phase==='betting'?'Closes in '+secs+'s':secs+'s';
  const winner=state?.race.raceId===t.raceId?state.race.winner:null;
  if(t.phase==='betting'||winner===null){lanes.forEach(l=>{l.runner.style.left='0%';l.lane.classList.remove('won')});}
  else{const curves=raceCurves(t.raceId,winner),k=Math.min(1,(n-t.close)/(t.finish-t.close));lanes.forEach((l,i)=>{const pts=curves[i],x=k*10,a=Math.floor(x),b=Math.min(10,a+1),v=pts[a]+(pts[b]-pts[a])*(x-a);l.runner.style.left=(v*88)+'%';l.lane.classList.toggle('won',t.phase==='results'&&i===winner)})}
  track.classList.toggle('running',t.phase==='racing');paintButton()}
 async function poll(){try{const r=await call({game:'horses',op:'status'});offset=(r.serverNow||Date.now())-Date.now();const fresh=!state||state.race.raceId!==r.race.raceId;state=r;if(fresh)paintPicks();paintBettors();paintMine();
  if(r.settled&&r.settled.raceId!==lastFinish){lastFinish=r.settled.raceId}}catch(e){err.textContent=e?.message||'The race could not load. Retrying…'}
  const t=raceTiming(now());clearTimeout(timer);timer=setTimeout(poll,t.phase==='betting'?3000:t.phase==='racing'?(state?.race.winner===null?1000:4000):1500)}
 place.onclick=async()=>{if(busy||chosen===null)return;busy=true;err.textContent='';paintButton();try{await call({game:'horses',op:'bet',horse:chosen,coins:bet.value});await poll()}catch(e){err.textContent=e?.message||'Your bet did not go through.'}finally{busy=false;paintButton()}};
 paintPicks();poll();frame();
 return ()=>{cancelAnimationFrame(raf);clearTimeout(timer)};
}

// ---------- Rocket Live (shared crash) ----------
function rocketLive(host,call){
 const wrap=el('div','arc-board cz-rocket'),side=el('aside','arc-controls'),stage=el('div','arc-stage cz-sky');wrap.append(side,stage);host.append(wrap);
 const bet=betField('Bet · Nova Coins','nova_cz_rocket_bet'),autoWrap=el('div','arc-field'),auto=el('input','arc-bet cz-auto'),go=el('button','arc-play','Board the rocket'),err=el('p','arc-err'),mineBox=el('div','cz-mine');
 auto.type='number';auto.min=1.01;auto.max=20;auto.step=.01;auto.placeholder='Off';auto.value=store('nova_cz_rocket_auto')||'';auto.onchange=()=>store('nova_cz_rocket_auto',auto.value);autoWrap.append(el('label','','Auto cash out (×) · optional'),auto);go.type='button';
 side.append(bet.wrap,autoWrap,go,err,mineBox,el('p','arc-note','One rocket for every Nova player, every 30 s. Board during the countdown, then cash out before it blows up. The crash point is drawn on the Nova server after boarding closes.'));
 const head=el('div','cz-race-head'),phase=el('div','cz-phase'),clock=el('div','cz-clock'),hist=el('div','cz-hist');head.append(phase,clock,hist);
 const sky=el('div','cz-sky-view'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS('http://www.w3.org/2000/svg','path'),ship=el('div','cz-ship','🚀'),big=el('div','cz-mult','1.00×');
 svg.setAttribute('viewBox','0 0 100 60');svg.setAttribute('preserveAspectRatio','none');path.setAttribute('class','cz-curve');svg.append(path);sky.append(svg,ship,big);
 const riders=el('div','cz-bettors');stage.append(head,sky,el('h4','cz-sub','On board'),riders);
 let state=null,offset=0,busy=false,raf=0,timer=0;const now=()=>Date.now()+offset;
 const mine=()=>state?.mine&&state.mine.roundId===state.round.roundId?state.mine:null;
 function paintRiders(){riders.replaceChildren();const list=state?.round.bets||[];if(!list.length){riders.append(el('p','cz-empty','Nobody on board yet.'));return}
  for(const b of list){const row=el('div','cz-bettor'+(b.mine?' mine':''));row.style.setProperty('--c',b.cashedAt?'#38e08c':state.round.crashed?'#ff5c7a':'#8b5cff');row.append(el('i'),el('span','',b.name+(b.mine?' (you)':'')),el('small','',b.cashedAt?'cashed '+b.cashedAt.toFixed(2)+'×':state.round.crashed?'crashed':'riding'),el('b','',fmt(b.cashedAt?Math.floor(b.coins*b.cashedAt):b.coins)));riders.append(row)}}
 function paintHist(){hist.replaceChildren();for(const v of (state?.history||[]).slice(0,6)){const c=el('span','cz-chip'+(v>=2?' hot':''),v.toFixed(2)+'×');hist.append(c)}}
 function frame(){raf=requestAnimationFrame(frame);const n=now(),t=rocketTiming(n),m=mine();const crashed=state?.round.roundId===t.roundId&&state.round.crashed;
  let x=0,mult=1;if(t.phase==='flying'){const ms=crashed?rocketCrashMs(state.round.crashAt):n-t.launch;mult=crashed?state.round.crashAt:rocketMultiplier(ms);x=Math.min(1,ms/18000)}
  phase.textContent=t.phase==='betting'?'Boarding':crashed?'Blew up!':'Flying';phase.dataset.phase=t.phase==='betting'?'betting':crashed?'results':'racing';
  clock.textContent=t.phase==='betting'?'Launch in '+Math.ceil((t.launch-n)/1000)+'s':crashed?'Next in '+Math.ceil((t.next-n)/1000)+'s':'';
  big.textContent=mult.toFixed(2)+'×';big.classList.toggle('boom',!!crashed);sky.classList.toggle('flying',t.phase==='flying'&&!crashed);
  // curve y = multiplier on a log scale; the rocket rides the tip
  const pts=[];const steps=40;for(let i=0;i<=steps;i++){const xi=x*i/steps,mi=Math.exp(xi*18000/6000);pts.push([xi*100,60-Math.min(55,Math.log(mi)/Math.log(20)*55)])}path.setAttribute('d','M'+pts.map(p=>p[0].toFixed(2)+' '+p[1].toFixed(2)).join(' L'));
  const tip=pts[pts.length-1];ship.style.left=tip[0]+'%';ship.style.top=(tip[1]/60*100)+'%';ship.classList.toggle('boom',!!crashed);
  const live=m&&!m.settled&&t.phase==='flying'&&!crashed;go.disabled=busy||(t.phase==='betting'?!!m:!live);
  go.textContent=t.phase==='betting'?(m?'On board · '+fmt(m.coins):'Board · '+fmt(bet.value)):live?'Cash out '+fmt(Math.floor(m.coins*mult)):'Wait for the next rocket';go.classList.toggle('cz-cash',!!live)}
 async function poll(){try{const r=await call({game:'rocket',op:'status'});offset=(r.serverNow||Date.now())-Date.now();state=r;paintRiders();paintHist();
  const m=r.mine;mineBox.replaceChildren();if(m&&(m.roundId===r.round.roundId||m.settled)){mineBox.append(m.settled?el('b',m.payout?'win':'lose',m.payout?'Cashed out at '+m.cashedAt.toFixed(2)+'× · +'+fmt(m.payout-m.coins):'Blew up · −'+fmt(m.coins)):el('span','','On board: '+fmt(m.coins)+(m.auto?' · auto at '+m.auto+'×':'')))}}
  catch(e){err.textContent=e?.message||'The rocket could not load. Retrying…'}
  const t=rocketTiming(now());clearTimeout(timer);timer=setTimeout(poll,t.phase==='flying'?900:2000)}
 go.onclick=async()=>{if(busy)return;busy=true;err.textContent='';const t=rocketTiming(now());try{await call(t.phase==='betting'?{game:'rocket',op:'bet',coins:bet.value,auto:+auto.value||0}:{game:'rocket',op:'cashout'});await poll()}catch(e){err.textContent=e?.message||'That did not go through.'}finally{busy=false}};
 poll();frame();return ()=>{cancelAnimationFrame(raf);clearTimeout(timer)};
}

// ---------- Coin Duels (player vs player) ----------
function coinDuels(host,call){
 const wrap=el('div','arc-board cz-duels'),side=el('aside','arc-controls'),stage=el('div','arc-stage cz-lobby');wrap.append(side,stage);host.append(wrap);
 const bet=betField('Stake · Nova Coins','nova_cz_duel_bet'),sides=el('div','arc-seg'),create=el('button','arc-play','Open a duel'),err=el('p','arc-err'),coin=el('div','cz-coin'),result=el('div','cz-mine');
 let pick=store('nova_cz_duel_side')||'heads';for(const s of ['heads','tails']){const b=el('button','',s==='heads'?'Heads':'Tails');b.type='button';b.setAttribute('aria-pressed',String(pick===s));b.onclick=()=>{pick=s;store('nova_cz_duel_side',s);for(const x of sides.children)x.setAttribute('aria-pressed',String(x===b))};sides.append(b)}
 coin.append(el('span','cz-coin-face h','H'),el('span','cz-coin-face t','T'));create.type='button';
 side.append(bet.wrap,el('label','cz-mini-label','Your side'),sides,create,err,coin,result,el('p','arc-note','Head-to-head: another player matches your stake and takes the other side. The coin is flipped on the Nova server; the winner gets both stakes minus a 3% fee. Cancel an open duel any time for a full refund.'));
 const openList=el('div','cz-duel-list'),recent=el('div','cz-duel-list recent');stage.append(el('h4','cz-sub','Open duels · join one'),openList,el('h4','cz-sub','Recent flips'),recent);
 let state=null,busy=false,timer=0;
 function flip(side,won){coin.classList.remove('spin-h','spin-t');void coin.offsetWidth;coin.classList.add(side==='heads'?'spin-h':'spin-t');result.replaceChildren(el('b',won?'win':'lose',won?'You won the flip!':'You lost this one.'))}
 function row(d,list){const r=el('div','cz-duel'+(d.mine?' mine':''));const who=el('span','',d.name+(d.mine?' (you)':''));const what=el('small','',list==='open'?(d.mine?'your side: '+d.side+' · waiting for a challenger':'picked '+d.side+' · you get '+(d.side==='heads'?'tails':'heads')):d.name+' vs '+d.joinerName+' · '+d.flip);
  r.append(el('i','cz-duel-side '+(d.side==='heads'?'h':'t'),d.side==='heads'?'H':'T'),who,what,el('b','',fmt(d.coins)));
  if(list==='open'){const b=el('button','cz-btn',d.mine?'Cancel':'Join');b.type='button';b.onclick=()=>act(d.mine?{op:'cancel',id:d.id}:{op:'join',id:d.id});r.append(b)}
  else if(d.involved){r.classList.add(d.won?'won':'lost');r.append(el('em','',d.won?'won':'lost'))}return r}
 function paint(){openList.replaceChildren();recent.replaceChildren();const open=state?.open||[];if(!open.length)openList.append(el('p','cz-empty','No open duels. Open one and wait for a challenger.'));for(const d of open)openList.append(row(d,'open'));
  const done=state?.recent||[];if(!done.length)recent.append(el('p','cz-empty','No flips yet.'));for(const d of done)recent.append(row(d,'recent'))}
 async function poll(){try{const first=!state,prev=new Set((state?.recent||[]).map(d=>d.id));state=await call({game:'duels',op:'status'});paint();
  const mineNew=first?null:(state.recent||[]).find(d=>d.involved&&!prev.has(d.id));if(mineNew)flip(mineNew.flip,mineNew.won)}catch(e){err.textContent=e?.message||'Duels could not load. Retrying…'}clearTimeout(timer);timer=setTimeout(poll,3000)}
 async function act(data){if(busy)return;busy=true;err.textContent='';try{const r=await call({game:'duels',...data});if(r.duel)flip(r.duel.flip,r.duel.won);await poll()}catch(e){err.textContent=e?.message||'That did not go through.'}finally{busy=false}}
 create.onclick=()=>act({op:'create',side:pick,coins:bet.value});poll();return ()=>clearTimeout(timer);
}

// ---------- Color Wheel Live (shared spin every 30 s) ----------
const easeOut=k=>1-Math.pow(1-k,3);
function colorWheelLive(host,call){
 const wrap=el('div','arc-board cw'),side=el('aside','arc-controls'),stage=el('div','arc-stage cw-stage');wrap.append(side,stage);host.append(wrap);
 const bet=betField('Bet · Nova Coins','nova_cw_bet'),btns=el('div','cw-btns'),err=el('p','arc-err'),mineBox=el('div','cz-mine');
 const colorBtn={};for(const [c,label] of [['red','Red'],['green','Green'],['black','Black']]){const b=el('button','cw-btn '+c);b.type='button';b.append(el('span','',label),el('b','',WHEEL_PAY[c]+'×'));b.onclick=()=>place(c);colorBtn[c]=b;btns.append(b)}
 side.append(el('label','cz-mini-label','Pick a color to bet'),bet.wrap,btns,err,mineBox,el('p','arc-note','One shared spin every 30 seconds for everyone on Nova. 12 red, 12 black and 1 green slot. The slot is drawn on the Nova server after betting closes.'));
 const head=el('div','cz-race-head'),phase=el('div','cz-phase'),clock=el('div','cz-clock'),hist=el('div','cw-hist');head.append(phase,clock,hist);
 const reel=el('div','cw-reel'),strip=el('div','cw-strip'),pointer=el('i','cw-pointer');reel.append(strip,pointer);
 const LOOPS=6,TILE=64;for(let l=0;l<LOOPS+2;l++)for(let i=0;i<WHEEL_SLOTS;i++){const t=el('span','cw-tile '+slotColor(i));t.textContent=i===0?'N':'';strip.append(t)}
 const cols=el('div','cw-cols');const colBox={};for(const c of ['red','green','black']){const box=el('div','cw-col '+c),h=el('div','cw-col-head'),list=el('div','cw-col-list');box.append(h,list);colBox[c]={box,h,list};cols.append(box)}
 stage.append(head,reel,cols);
 let state=null,offset=0,busy=false,raf=0,timer=0,rest=0;
 const now=()=>Date.now()+offset;
 const centerOn=pos=>{const w=reel.clientWidth||600;strip.style.transform='translateX('+(w/2-(pos+.5)*TILE)+'px)'};
 function paintSide(){const t=wheelTiming(now()),m=state?.mine,locked=m&&m.roundId===t.roundId;for(const [c,b] of Object.entries(colorBtn)){b.disabled=busy||t.phase!=='betting'||!!locked;b.classList.toggle('picked',!!(locked&&m.color===c))}
  mineBox.replaceChildren();if(m){if(m.settled&&m.roundId!==t.roundId||m.settled&&t.phase==='results'){const won=m.payout>0;mineBox.append(el('b',won?'win':'lose',won?'Landed '+slotColor(m.slot)+'! +'+fmt(m.payout-m.coins):'Landed '+slotColor(m.slot)+' · −'+fmt(m.coins)))}else if(!m.settled)mineBox.append(el('span','',(m.roundId===t.roundId?'Your bet: ':'Settling: ')+fmt(m.coins)+' on '+m.color))}}
 function paintBets(){const list=state?.round.bets||[];for(const c of ['red','green','black']){const mine=list.filter(b=>b.color===c),total=mine.reduce((a,b)=>a+b.coins,0);colBox[c].h.replaceChildren(el('span','',mine.length+' bets'),el('b','',fmt(total)));colBox[c].list.replaceChildren(...mine.slice(0,8).map(b=>{const r=el('div','cw-bet'+(b.mine?' mine':''));r.append(el('span','',b.name+(b.mine?' (you)':'')),el('b','',fmt(b.coins)));return r}));if(!mine.length)colBox[c].list.append(el('p','cz-empty','No bets yet'))}
  hist.replaceChildren(...(state?.history||[]).slice(0,10).map(s=>el('i','cw-dot '+slotColor(s))))}
 function frame(){raf=requestAnimationFrame(frame);const n=now(),t=wheelTiming(n),secs=Math.max(0,Math.ceil(((t.phase==='betting'?t.close:t.phase==='spinning'?t.reveal:t.next)-n)/1000));
  phase.textContent=t.phase==='betting'?'Bets open':t.phase==='spinning'?'Spinning…':'Result';phase.dataset.phase=t.phase==='spinning'?'racing':t.phase;clock.textContent=t.phase==='betting'?'Spins in '+secs+'s':t.phase==='spinning'?'':'Next spin in '+secs+'s';
  const slot=state?.round.roundId===t.roundId?state.round.slot:null;
  if(t.phase!=='betting'&&slot!==null){const k=t.phase==='results'?1:easeOut(Math.min(1,(n-t.close)/WHEEL_SPIN_MS));const target=LOOPS*WHEEL_SLOTS+slot;centerOn(rest+(target-rest)*k);reel.dataset.result=t.phase==='results'?slotColor(slot):''}
  else{centerOn(rest);reel.dataset.result=''}
  paintSide()}
 async function poll(){try{const r=await call({game:'wheel',op:'status'});offset=(r.serverNow||Date.now())-Date.now();const t=wheelTiming(now());if(t.phase==='betting'){const last=r.history?.[0];rest=last!=null?last+WHEEL_SLOTS:0}state=r;paintBets()}catch(e){err.textContent=e?.message||'The wheel could not load. Retrying…'}
  const t=wheelTiming(now());clearTimeout(timer);timer=setTimeout(poll,t.phase==='betting'?2500:state?.round.slot===null?800:3000)}
 async function place(color){if(busy)return;busy=true;err.textContent='';paintSide();try{await call({game:'wheel',op:'bet',color,coins:bet.value});await poll()}catch(e){err.textContent=e?.message||'Your bet did not go through.'}finally{busy=false;paintSide()}}
 poll();frame();
 return ()=>{cancelAnimationFrame(raf);clearTimeout(timer)};
}

// ---------- Jackpot (one pot, winner takes it) ----------
const POT_COLORS=['#7c5cff','#2ec4b6','#ff5c8a','#3c9dff','#38d17a','#ff8a4c','#c86bff','#5be0ff'];
function jackpotLive(host,call){
 const wrap=el('div','arc-board jp'),side=el('aside','arc-controls'),stage=el('div','arc-stage jp-stage');wrap.append(side,stage);host.append(wrap);
 const bet=betField('Deposit · Nova Coins','nova_jp_bet'),join=el('button','arc-play','Join the pot'),err=el('p','arc-err'),mineBox=el('div','cz-mine'),chance=el('div','jp-chance');join.type='button';
 side.append(bet.wrap,chance,join,err,mineBox,el('p','arc-note','Everyone adds coins to one pot. Your chance to win is your share of the pot. The winner takes the whole pot minus 3%. If nobody else joins, you get your coins back.'));
 const head=el('div','cz-race-head'),phase=el('div','cz-phase'),clock=el('div','cz-clock'),last=el('div','jp-last');head.append(phase,clock,last);
 const potBox=el('div','jp-pot'),potNum=el('b','',''),potSub=el('small','','');potBox.append(el('span','','Pot'),potNum,potSub);
 const bar=el('div','jp-bar'),segs=el('div','jp-segs'),needle=el('i','jp-needle'),winBox=el('div','jp-win');bar.append(segs,needle);
 const players=el('div','jp-players');stage.append(head,potBox,bar,winBox,el('h4','cz-sub','Players in this pot'),players);
 let state=null,offset=0,busy=false,raf=0,timer=0;const now=()=>Date.now()+offset;
 const colorOf=i=>POT_COLORS[i%POT_COLORS.length];
 function paint(){const r=state?.round,list=r?.bets||[],pot=r?.pot||0;potNum.textContent=fmt(pot);potSub.textContent=list.length+(list.length===1?' player':' players');
  segs.replaceChildren(...list.map((b,i)=>{const s=el('i','jp-seg'+(b.mine?' mine':''));s.style.flex=String(b.coins);s.style.background=colorOf(i);s.title=b.name+' · '+(b.coins/pot*100).toFixed(1)+'%';return s}));if(!list.length)segs.append(el('span','jp-empty','Waiting for players…'));
  players.replaceChildren(...list.map((b,i)=>{const row=el('div','jp-player'+(b.mine?' mine':''));row.style.setProperty('--c',colorOf(i));row.append(el('i'),el('span','',b.name+(b.mine?' (you)':'')),el('b','',fmt(b.coins)),el('small','',(b.coins/pot*100).toFixed(1)+'%'));return row}));
  last.textContent=state?.previous?.pot?'Last pot '+fmt(state.previous.pot)+' · '+state.previous.count+' players':'';
  const mine=list.find(b=>b.mine),v=bet.value;chance.replaceChildren();if(mine)chance.append(el('span','','Your chance'),el('b','',(mine.coins/pot*100).toFixed(1)+'%'));else chance.append(el('span','','Chance with '+fmt(v)),el('b','',(v/(pot+v)*100).toFixed(1)+'%'));
  const m=state?.mine;mineBox.replaceChildren();if(m&&m.settled&&state.settled){mineBox.append(el('b',m.winner?'win':m.refund?'':'lose',m.winner&&!m.refund?'You won the pot! +'+fmt(m.payout-m.coins):m.refund?'Nobody joined · '+fmt(m.payout)+' refunded':'Not this time · −'+fmt(m.coins)))}}
 function frame(){raf=requestAnimationFrame(frame);const n=now(),t=jackpotTiming(n),secs=Math.max(0,Math.ceil(((t.phase==='betting'?t.close:t.phase==='spinning'?t.reveal:t.next)-n)/1000));
  phase.textContent=t.phase==='betting'?'Pot open':t.phase==='spinning'?'Drawing a winner…':'Winner';phase.dataset.phase=t.phase==='spinning'?'racing':t.phase;clock.textContent=t.phase==='betting'?'Closes in '+secs+'s':t.phase==='spinning'?'':'Next pot in '+secs+'s';
  const r=state?.round.roundId===t.roundId?state.round.result:null,locked=state?.mine&&state.mine.roundId===t.roundId;
  join.disabled=busy||t.phase!=='betting'||!!locked;join.textContent=locked?'You’re in · good luck':t.phase!=='betting'?'Pot closed':'Join with '+fmt(bet.value);
  if(t.phase!=='betting'&&r&&r.pot){const k=t.phase==='results'?1:easeOut(Math.min(1,(n-t.close)/JACKPOT_SPIN_MS)),sweeps=3,target=sweeps+r.ticket/r.pot,pos=(target*k)%1;needle.style.left=(pos*100)+'%';needle.hidden=false;
   winBox.textContent=t.phase==='results'?(r.count<2?'Only one player · coins refunded':r.mine?'🎉 You won '+fmt(Math.floor(r.pot*.97))+'!':r.winnerName+' won '+fmt(Math.floor(r.pot*.97))):'';winBox.classList.toggle('mine',t.phase==='results'&&!!r.mine)}
  else{needle.hidden=true;winBox.textContent='';winBox.classList.remove('mine')}}
 async function poll(){try{const r=await call({game:'jackpot',op:'status'});offset=(r.serverNow||Date.now())-Date.now();state=r;paint()}catch(e){err.textContent=e?.message||'The pot could not load. Retrying…'}
  const t=jackpotTiming(now());clearTimeout(timer);timer=setTimeout(poll,t.phase==='betting'?2500:state?.round.result?3000:800)}
 join.onclick=async()=>{if(busy)return;busy=true;err.textContent='';try{await call({game:'jackpot',op:'bet',coins:bet.value});await poll()}catch(e){err.textContent=e?.message||'Your deposit did not go through.'}finally{busy=false}};
 bet.wrap.addEventListener('click',()=>setTimeout(paint));bet.wrap.addEventListener('change',paint);
 poll();frame();
 return ()=>{cancelAnimationFrame(raf);clearTimeout(timer)};
}
