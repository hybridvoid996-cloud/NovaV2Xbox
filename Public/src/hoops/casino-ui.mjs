// Casino play inside Nova Park: the game happens on the 3D table / machine / stand (casino3d.mjs) and this is the
// small heads-up display on top: balance, bet chips, the buttons and the result banner.
// Outcomes come from Nova's server (same games as the Nova Shop casino). When Nova isn't answering (or you are not
// signed in) it switches to practice chips so the games still play; practice chips are not Nova Coins.
import {wallet,fmt} from './wallet.mjs?v=107';
import {slotIconURL,RED_NUMBERS,WHEEL_TABLES} from './casino3d.mjs?v=17';
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};
let root=null,closeCb=null,sfx=null,station=null,api=null,practice=false;

// ---------- practice chips (local games, used only while Nova is offline) ----------
const P={get bal(){try{return +localStorage.getItem('nova_hp_practice')||100000}catch{return 100000}},set bal(v){try{localStorage.setItem('nova_hp_practice',String(Math.max(0,Math.round(v))))}catch{}}};
const RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],SUITS='SHDC';
const val=h=>{let t=0,a=0;for(const c of h){const r=c.slice(0,-1);if(r==='A'){a++;t+=11}else t+=['J','Q','K'].includes(r)?10:+r}while(t>21&&a){t-=10;a--}return t};
let bjLocal=null;
function localBJ(op,coins){const draw=()=>{const d=bjLocal.deck;return d.pop()};
 if(op==='deal'){if(coins>P.bal)throw Error('Not enough practice chips');P.bal-=coins;const deck=[];for(const s of SUITS)for(const r of RANKS)deck.push(r+s);for(let i=deck.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
  bjLocal={deck,coins,player:[],dealer:[],hole:null};bjLocal.player.push(draw());bjLocal.dealer.push(draw());bjLocal.player.push(draw());bjLocal.hole=draw();if(val(bjLocal.player)===21)return finish(true);return view()}
 if(!bjLocal)throw Error('Deal first');
 if(op==='hit'){bjLocal.player.push(draw());if(val(bjLocal.player)>21)return finish();return view()}
 if(op==='double'){if(bjLocal.coins>P.bal)throw Error('Not enough practice chips to double');P.bal-=bjLocal.coins;bjLocal.coins*=2;bjLocal.player.push(draw());return finish()}
 return finish()}
function view(){return {player:[...bjLocal.player],dealer:[...bjLocal.dealer,'??'],state:'play',playerTotal:val(bjLocal.player),dealerTotal:null,coins:bjLocal.coins}}
function finish(natural=false){const b=bjLocal;b.dealer.push(b.hole);const pt=val(b.player);if(pt<=21&&!natural)while(val(b.dealer)<17)b.dealer.push(b.deck.pop());const dt=val(b.dealer);
 let payout=0;if(pt>21)payout=0;else if(natural&&dt!==21)payout=Math.round(b.coins*2.5);else if(dt>21||pt>dt)payout=b.coins*2;else if(pt===dt)payout=b.coins;P.bal+=payout;const out={player:[...b.player],dealer:[...b.dealer],state:'done',playerTotal:pt,dealerTotal:dt,payout,coins:b.coins};bjLocal=null;return out}
const SLOT_W={star:30,moon:24,bolt:18,gem:12,crown:6,nova:2},MULT={star:6,moon:10,bolt:18,gem:40,crown:100,nova:1000};
function localPlay(game,coins,extra){if(coins>P.bal)throw Error('Not enough practice chips');P.bal-=coins;
 if(game==='slots'){const pick=()=>{let r=Math.random()*90;for(const [k,w] of Object.entries(SLOT_W)){if((r-=w)<0)return k}return 'star'};let reels=[pick(),pick(),pick()];if(Math.random()<.18)reels=[reels[0],reels[0],reels[0]];
  const mult=reels.every(x=>x===reels[0])?MULT[reels[0]]:0,payout=coins*mult;P.bal+=payout;return {outcome:{reels},payout,coins,multiplier:mult}}
 if(game==='roulette'){const number=Math.random()*37|0,color=number===0?'green':RED_NUMBERS.includes(number)?'red':'black',won=extra.pick==='color'?color===extra.color:number===extra.number,mult=won?(extra.pick==='color'?2:36):0,payout=coins*mult;P.bal+=payout;return {outcome:{number,color},payout,coins,multiplier:mult}}
 if(game==='wheel'){const t=WHEEL_TABLES[extra.risk]||WHEEL_TABLES.medium,segment=Math.random()*t.length|0,mult=t[segment],payout=Math.round(coins*mult);P.bal+=payout;return {outcome:{segment,risk:extra.risk},payout,coins,multiplier:mult}}
 if(game==='rr'){const r=k=>Math.random()*k|0,seat=r(4),alive=[0,1,2,3],turns=[];let at=r(4);
  while(alive.length>1){const b=r(6);for(let ch=0;;ch++){const i=at%alive.length,pl=alive[i],bang=ch===b;turns.push([pl,bang?1:0]);if(bang){alive.splice(i,1);at=i;break}at=i+1}}
  const mult=alive[0]===seat?3.88:0,payout=Math.round(coins*mult);P.bal+=payout;return {outcome:{seat,turns,winner:alive[0]},payout,coins,multiplier:mult}}
 const side=Math.random()<.5?'heads':'tails',payout=side===extra.choice?Math.round(coins*1.9):0;P.bal+=payout;return {outcome:{side},payout,coins}}
// real game first; if Nova can't be reached, practice from then on
const offline=e=>/not answering|sign in|unavailable|fetch|network|failed|offline|503|502|timeout|server/i.test(String(e?.message||e));
async function bj(op,coins){if(!practice)try{return await wallet.blackjack(op,coins)}catch(e){if(!offline(e))throw e;goPractice()}return localBJ(op,coins)}
async function play(game,coins,extra={}){if(!practice)try{return await wallet.play(game,coins,extra)}catch(e){if(!offline(e))throw e;goPractice()}return localPlay(game,coins,extra)}
function goPractice(){practice=true;paintBal();banner('Practice chips','Nova is offline, so these chips are just for fun','info')}

// ---------- HUD ----------
let balEl=null,bannerEl=null,bannerT=0;
function paintBal(){if(!balEl)return;balEl.replaceChildren();if(practice){balEl.append(el('b','',fmt(P.bal)),el('small','',' practice chips'),el('em','cz-practice','PRACTICE'))}else{balEl.append(el('b','',wallet.coins==null?'—':fmt(wallet.coins)),el('small','',' Nova Coins'))}}
function banner(big,small='',kind='win'){if(!bannerEl)return;bannerEl.className='cz-banner '+kind;bannerEl.replaceChildren(el('b','',big),el('small','',small));bannerEl.hidden=false;bannerEl.classList.remove('go');bannerEl.offsetHeight;bannerEl.classList.add('go');clearTimeout(bannerT);bannerT=setTimeout(()=>{if(bannerEl)bannerEl.hidden=true},2600)}
function betBar(key){const box=el('div','cz-bet');let v=+localStorage.getItem(key)||1000;const show=el('b','cz-betv');const set=n=>{v=Math.max(100,Math.min(1e7,Math.round(n/100)*100));show.textContent=fmt(v);try{localStorage.setItem(key,String(v))}catch{}};
 const minus=el('button','cz-round','−'),plus=el('button','cz-round','+');minus.type=plus.type='button';minus.onclick=()=>set(v/2);plus.onclick=()=>set(v*2);
 const chips=el('div','cz-chips');for(const [l,n,c] of [['100',100,'#d9445a'],['1K',1000,'#2f6fe0'],['10K',10000,'#15151a'],['100K',100000,'#38d17a']]){const b=el('button','cz-chip',l);b.type='button';b.style.setProperty('--c',c);b.onclick=()=>{set(n);sfx?.bounce?.(.25)};chips.append(b)}
 box.append(el('span','cz-lbl','BET'),minus,show,plus,chips);set(v);return {box,get value(){return v}}}
function shell(title,accent){root?.remove();root=el('section','cz');root.style.setProperty('--cz',accent);
 const top=el('header','cz-top');balEl=el('div','cz-bal');const x=el('button','cz-x','✕');x.type='button';x.title='Leave (Esc or E)';x.onclick=close;top.append(el('h2','',title),balEl,x);
 bannerEl=el('div','cz-banner');bannerEl.hidden=true;const bar=el('div','cz-bar');const info=el('div','cz-info');root.append(top,bannerEl,info,bar);document.body.append(root);
 practice=practice||wallet.coins==null;paintBal();wallet.on(paintBal);wallet.refresh?.();return {bar,info}}
export function closeCasino(){close()}
export function casinoView(){return root&&station?.view||null}
function close(){api?.showLabels?.(true);if(station?.kind==='russian'&&!busy)api?.rrReset?.(station);if(station?.kind==='blackjack')api?.bjClear(station);root?.remove();root=null;balEl=bannerEl=null;const st=station;station=null;const f=closeCb;closeCb=null;f?.(st)}
export function openCasino(kind,{onClose,audio,station:st,api:a}){if(root){close();return}closeCb=onClose;sfx=audio;station=st;api=a;
 window.__casinoSfx=k=>{try{({card:()=>sfx?.bounce?.(.12),chip:()=>sfx?.bounce?.(.3),lever:()=>sfx?.whoosh?.(.45),roll:()=>sfx?.whoosh?.(.6),tick:()=>sfx?.bounce?.(.08),reel:()=>sfx?.bounce?.(.35),flip:()=>sfx?.whoosh?.(.5),land:()=>sfx?.chime?.(.35),bang:()=>{sfx?.thwack?.();sfx?.whoosh?.(.5)}})[k]?.()}catch{}};
 api?.showLabels?.(false);if(kind==='blackjack')return blackjack();if(kind==='slots')return slots();if(kind==='roulette')return roulette();if(kind==='wheel')return wheel();if(kind==='russian')return russian();return flip()}
let action=null;
addEventListener('keydown',e=>{if(!root)return;if(e.code==='Escape'||e.code==='KeyE'){e.preventDefault();e.stopImmediatePropagation();close()}else if(e.code==='Space'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();action?.()}},true);
const btn=(t,cls,f)=>{const b=el('button','cz-btn '+(cls||''),t);b.type='button';b.onclick=f;return b};
let busy=false;const guard=f=>async()=>{if(busy)return;busy=true;try{await f()}catch(e){banner('Hmm',e.message||String(e),'info')}finally{busy=false;paintBal()}};

// ---------- blackjack ----------
function blackjack(){const {bar,info}=shell('Blackjack','#38d17a');const bet=betBar('nova_hp_bj'),acts=el('div','cz-acts');bar.append(bet.box,acts);let hand=null;
 const totals=()=>{info.replaceChildren();if(!hand){info.append(el('span','cz-hint','Blackjack pays 3:2 · dealer stands on 17 · Space to deal'));return}
  info.append(el('span','cz-tot','You '),el('b','cz-num',String(hand.playerTotal)),el('span','cz-tot',' · Dealer '),el('b','cz-num',hand.state==='done'?String(hand.dealerTotal):'?'))};
 const settle=async()=>{const net=(hand.payout||0)-(hand.coins||0),bj=hand.state==='done'&&hand.player.length===2&&hand.playerTotal===21&&net>0;
  if(hand.playerTotal>21)banner('BUST','−'+fmt(hand.coins),'lose');else if(net>0)banner(bj?'BLACKJACK!':'YOU WIN','+'+fmt(net),'win');else if(net<0)banner('DEALER WINS','−'+fmt(-net),'lose');else banner('PUSH','Bet returned','info');
  if(net>0)sfx?.cheer?.(bj?1.2:.6);await api.bjSettle(station,net);paint()};
 const step=op=>guard(async()=>{hand=await bj(op);await api.bjShow(station,hand);totals();if(hand.state==='done')await settle();else paint()});
 function paint(){acts.replaceChildren();if(!hand||hand.state==='done'){const d=btn('DEAL','go',guard(async()=>{api.bjClear(station);const h=await bj('deal',bet.value);await api.bjBet(station,bet.value);hand=h;await api.bjShow(station,hand);totals();if(hand.state==='done')await settle();else paint()}));acts.append(d);action=()=>d.click()}
  else{const h=btn('HIT','go',step('hit')),s=btn('STAND','',step('stand')),d=btn('DOUBLE','alt',step('double'));acts.append(h,s,d);action=()=>h.click()}}
 api.bjClear(station);totals();paint()}

// ---------- slots ----------
function slots(){const {bar,info}=shell('Nova Slots','#c86bff');const bet=betBar('nova_hp_slots'),acts=el('div','cz-acts');bar.append(bet.box,acts);
 {const pay=el('span','cz-pay');pay.append(el('span','cz-hint','3 of a kind'));for(const [id,m] of [['star',6],['moon',10],['bolt',18],['gem',40],['crown',100],['nova',1000]]){const i=el('span','cz-payi');const img=el('img');img.src=slotIconURL(id);img.alt=id;i.append(img,el('b','',m+'×'));pay.append(i)}info.append(pay)}
 const spin=btn('PULL','go',guard(async()=>{const rec=await play('slots',bet.value),reels=rec?.outcome?.reels||['star','moon','gem'],mult=rec?.multiplier||0;await api.slotSpin(station,reels,mult);
  const net=(rec?.payout||0)-(rec?.coins||bet.value);if(net>0){banner(mult>=100?'JACKPOT!':mult>=40?'BIG WIN!':'WINNER',mult+'× · +'+fmt(net),'win');sfx?.cheer?.(mult>=40?1.6:.7)}else banner('No luck','Pull again','lose')}));
 acts.append(spin);action=()=>spin.click()}

// ---------- coin flip ----------
function flip(){const {bar,info}=shell('Coin Flip','#d8b25a');const bet=betBar('nova_hp_flip'),acts=el('div','cz-acts');bar.append(bet.box,acts);
 let side=localStorage.getItem('nova_hp_side')||'heads';const pick=el('div','cz-pick');const paintPick=()=>{pick.replaceChildren(...[['heads','HEADS · N'],['tails','TAILS · ★']].map(([v,l])=>{const b=el('button','cz-side',l);b.type='button';b.setAttribute('aria-pressed',String(v===side));b.onclick=()=>{side=v;try{localStorage.setItem('nova_hp_side',v)}catch{};paintPick()};return b}))};paintPick();
 info.append(el('span','cz-hint','Call it, then toss · pays 1.9× · Space to toss'));
 const go=btn('TOSS','go',guard(async()=>{const rec=await play('flip',bet.value,{choice:side}),landed=rec?.outcome?.side||'heads';await api.flipToss(station,landed);const won=(rec?.payout||0)>0;
  if(won){banner(landed==='heads'?'HEADS!':'TAILS!','You win +'+fmt(rec.payout-rec.coins),'win');sfx?.cheer?.(.6);api.shower(station.stand.localToWorld(new station.stand.position.constructor(0,1.3,0)),25,.8)}else banner(landed==='heads'?'HEADS':'TAILS','You lose −'+fmt(rec.coins),'lose')}));
 acts.append(pick,go);action=()=>go.click()}

// ---------- roulette ----------
function roulette(){const {bar,info}=shell('Roulette','#ff3d5a');const bet=betBar('nova_hp_rl'),acts=el('div','cz-acts');bar.append(bet.box,acts);
 let pick=localStorage.getItem('nova_hp_rl_pick')||'red',num=+localStorage.getItem('nova_hp_rl_num')||17;const sel=el('div','cz-pick');
 const numIn=el('input','cz-num-in');numIn.type='number';numIn.min=0;numIn.max=36;numIn.value=num;numIn.onchange=()=>{num=Math.max(0,Math.min(36,Math.round(+numIn.value||0)));numIn.value=num;pick='number';paintSel()};numIn.addEventListener('keydown',e=>e.stopPropagation());
 const paintSel=()=>{try{localStorage.setItem('nova_hp_rl_pick',pick);localStorage.setItem('nova_hp_rl_num',String(num))}catch{}sel.replaceChildren(...[['red','RED · 2×'],['black','BLACK · 2×'],['number','NUMBER · 36×']].map(([v,l])=>{const b=el('button','cz-side rl-'+v,l);b.type='button';b.setAttribute('aria-pressed',String(v===pick));b.onclick=()=>{pick=v;paintSel()};return b}),numIn);numIn.hidden=pick!=='number'};paintSel();
 info.append(el('span','cz-hint','Pick red, black or a number from 0 to 36 · Space to spin'));
 const go=btn('SPIN','go',guard(async()=>{const extra=pick==='number'?{pick:'number',number:num}:{pick:'color',color:pick};const rec=await play('roulette',bet.value,extra),o=rec?.outcome||{number:0,color:'green'};
  await api.rouletteSpin(station,o.number);const net=(rec?.payout||0)-(rec?.coins||bet.value),lbl=o.number+' · '+o.color.toUpperCase();
  if(net>0){banner(lbl,'You win +'+fmt(net),'win');sfx?.cheer?.(pick==='number'?1.6:.7);api.shower(station.table.localToWorld(new station.table.position.constructor(0,1.2,-1.9)),pick==='number'?90:30,1)}else banner(lbl,'No win · −'+fmt(rec?.coins||bet.value),'lose')}));
 acts.append(sel,go);action=()=>go.click()}

// ---------- Nova Wheel ----------
function wheel(){const {bar,info}=shell('Nova Wheel','#ff7a2f');const bet=betBar('nova_hp_wh'),acts=el('div','cz-acts');bar.append(bet.box,acts);
 let risk=localStorage.getItem('nova_hp_wh_risk')||'medium';const sel=el('div','cz-pick');
 const paintSel=()=>{try{localStorage.setItem('nova_hp_wh_risk',risk)}catch{}sel.replaceChildren(...[['low','LOW'],['medium','MEDIUM'],['high','HIGH']].map(([v,l])=>{const b=el('button','cz-side',l);b.type='button';b.setAttribute('aria-pressed',String(v===risk));b.onclick=()=>{risk=v;api.wheelRisk(station,v);paintSel()};return b}));
  info.replaceChildren(el('span','cz-hint',{low:'Low risk: small wins often (up to 1.5×)',medium:'Medium risk: up to 3×',high:'High risk: one 19.4× segment, everything else loses'}[risk]+' · Space to spin'))};
 if(station.risk!==risk)api.wheelRisk(station,risk);paintSel();
 const go=btn('SPIN','go',guard(async()=>{const rec=await play('wheel',bet.value,{risk}),seg=rec?.outcome?.segment??0,mult=rec?.multiplier??WHEEL_TABLES[risk][seg];await api.wheelSpin(station,seg,mult);
  const net=(rec?.payout||0)-(rec?.coins||bet.value);if(mult>0)banner(mult+'×',net>=0?'You win +'+fmt(net):'You get back '+fmt(rec?.payout||0),net>0?'win':'info');else banner('✕','No win · −'+fmt(rec?.coins||bet.value),'lose');if(net>0)sfx?.cheer?.(mult>=10?1.8:.7)}));
 acts.append(sel,go);action=()=>go.click()}

// ---------- Russian roulette vs 3 bots ----------
// You and the bots each put in the same bet. A toy revolver with one round in six is spun and goes around the
// table; when it pops, that seat is out. Last one left takes the pot (4 bets, minus a 3% house cut = 3.88x).
const RR_NAMES=['You','Ace','Dice','Lucky'];
function russian(){const {bar,info}=shell('Russian Roulette','#2fd6ff');const bet=betBar('nova_hp_rr'),acts=el('div','cz-acts');bar.append(bet.box,acts);
 const board=el('div','rr-board');root.insertBefore(board,info);let state=[];
 const paint=()=>{const v=bet.value;board.replaceChildren(...RR_NAMES.map((n,i)=>{const c=el('div','rr-seat'+(i?'':' me')+(state[i]?' '+state[i]:''));c.append(el('b','',n),el('small','',state[i]==='out'?'OUT':state[i]==='win'?'WINNER':fmt(v)));return c}),Object.assign(el('div','rr-pot'),{textContent:'POT '+fmt(v*4)}))};
 bar.addEventListener('click',()=>setTimeout(paint));paint();
 info.append(el('span','cz-hint','Everyone bets the same · the revolver goes around · last one left wins 3.88× · Space to play'));
 const go=btn('PLAY','go',guard(async()=>{const coins=bet.value;state=[];paint();const rec=await play('rr',coins),o=rec?.outcome;if(!o)throw Error('The round did not start.');
  const phys=p=>(p-o.seat+4)%4;
  await api.rrPlay(station,o,coins,(k,bang)=>{if(!bang)return;state[k]='out';paint();if(k===0){banner('BANG!',"You're out · the bots play it out",'lose')}});
  const w=phys(o.winner);state[w]='win';paint();
  if(w===0){banner('LAST ONE LEFT','You take the pot +'+fmt((rec.payout||0)-coins),'win');sfx?.cheer?.(1.2)}else banner(RR_NAMES[w].toUpperCase()+' WINS',RR_NAMES[w]+' takes the pot · −'+fmt(coins),'lose')}));
 acts.append(go);action=()=>go.click()}
