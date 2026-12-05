// Nova Casino rules, shared by the server (server/shop-casino.mjs) and the local shop preview mock.
// Pure functions only: randomness is always passed in, so the server can use node:crypto.

// ---------- Blackjack ----------
// Two fresh decks per hand, dealer stands on all 17s, blackjack pays 3:2, double on the first two cards.
const SUITS=['S','H','D','C'],RANKS=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
export function freshShoe(random){const shoe=[];for(let d=0;d<2;d++)for(const s of SUITS)for(const r of RANKS)shoe.push(r+s);for(let i=shoe.length-1;i>0;i--){const j=random(i+1);[shoe[i],shoe[j]]=[shoe[j],shoe[i]]}return shoe}
export function handValue(cards){let total=0,aces=0;for(const c of cards||[]){const r=c.slice(0,-1);if(r==='A'){aces++;total+=11}else total+=['J','Q','K'].includes(r)?10:Number(r)}while(total>21&&aces){total-=10;aces--}return {total,soft:aces>0}}
const isBlackjack=cards=>cards.length===2&&handValue(cards).total===21;
function finishHand(h,result){const pay={blackjack:2.5,win:2,push:1,lose:0,bust:0}[result];h.state='done';h.result=result;h.payout=Math.floor(h.coins*pay);return h}
function dealerPlay(h){while(handValue(h.dealer).total<17)h.dealer.push(h.deck.pop());const p=handValue(h.player).total,d=handValue(h.dealer).total;return finishHand(h,d>21||p>d?'win':p===d?'push':'lose')}
export function blackjackDeal(coins,deck,now){const h={id:String(now)+'-'+deck.slice(-3).join(''),coins,deck:deck.slice(),player:[],dealer:[],doubled:false,state:'active',startedAt:now};h.player.push(h.deck.pop());h.dealer.push(h.deck.pop());h.player.push(h.deck.pop());h.dealer.push(h.deck.pop());
 const pb=isBlackjack(h.player),db=isBlackjack(h.dealer);if(pb||db)return finishHand(h,pb&&db?'push':pb?'blackjack':'lose');return h}
export function blackjackMove(h,op){if(!h||h.state!=='active')throw Error('Deal a new hand first.');
 if(op==='hit'){h.player.push(h.deck.pop());const t=handValue(h.player).total;if(t>21)return finishHand(h,'bust');if(t===21)return dealerPlay(h);return h}
 if(op==='stand')return dealerPlay(h);
 if(op==='double'){if(h.player.length!==2||h.doubled)throw Error('You can only double on your first two cards.');h.doubled=true;h.coins*=2;h.player.push(h.deck.pop());if(handValue(h.player).total>21)return finishHand(h,'bust');return dealerPlay(h)}
 throw Error('Choose hit, stand or double.')}
// What the player may see: no deck, and the dealer's hole card stays hidden until the hand ends.
export function blackjackPublic(h){if(!h)return null;const done=h.state==='done';return {id:h.id,coins:h.coins,state:h.state,doubled:!!h.doubled,player:h.player,dealer:done?h.dealer:[h.dealer[0],'??'],playerTotal:handValue(h.player).total,dealerTotal:done?handValue(h.dealer).total:handValue([h.dealer[0]]).total,result:h.result||null,payout:h.payout||0}}

// ---------- Horse racing (shared by everyone) ----------
// One race per minute: bets open for 40 s, then a 15 s race, then 5 s of results.
export const RACE_MS=60000,BET_MS=40000,RUN_MS=15000;
export const HORSES=[
 {id:0,name:'Nebula',color:'#7c5cff'},{id:1,name:'Comet',color:'#38e08c'},{id:2,name:'Eclipse',color:'#ff5c7a'},
 {id:3,name:'Pulsar',color:'#ffc24a'},{id:4,name:'Quasar',color:'#3cc8ff'},{id:5,name:'Orbit',color:'#e8e8ee'}];
const CHANCES=[.34,.24,.17,.12,.08,.05];             // win chance by rank; sums to 1
const RETURN=.94;                                     // expected return per bet
// Which horse gets which chance changes every race; derived from the race number so every player sees the same odds.
function seeded(n){let x=(n*2654435761)>>>0;return()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296}}
export function raceCard(raceId){const r=seeded(raceId+7),order=HORSES.map(h=>h.id);for(let i=order.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
 return HORSES.map(h=>{const rank=order.indexOf(h.id),chance=CHANCES[rank];return {...h,chance,odds:Math.floor(RETURN/chance*10)/10}})}
export function raceTiming(now){const raceId=Math.floor(now/RACE_MS),start=raceId*RACE_MS,close=start+BET_MS,finish=close+RUN_MS;return {raceId,start,close,finish,next:start+RACE_MS,phase:now<close?'betting':now<finish?'racing':'results'}}
export function drawWinner(raceId,random){const card=raceCard(raceId),roll=random(1000000)/1000000;let acc=0;for(const h of card){acc+=h.chance;if(roll<acc)return h.id}return card[card.length-1].id}
// Cosmetic race path: every client draws the same curves from the race number, and the winner always crosses first.
export function raceCurves(raceId,winner){const r=seeded(raceId*31+5);return HORSES.map(h=>{const pts=[0];let p=0;for(let i=1;i<=10;i++){p+=.06+r()*.07;pts.push(p)}const end=h.id===winner?1:.86+r()*.11;return pts.map(v=>v/p*end)})}

// ---------- Rocket Live (one shared crash round every 30 s) ----------
// 12 s of betting, then the rocket climbs; everyone cashes out on their own before it blows up.
export const ROCKET_MS=30000,ROCKET_BET_MS=12000,ROCKET_RATE=6000,ROCKET_CAP=20;
export const rocketMultiplier=ms=>Math.min(ROCKET_CAP,Math.floor(Math.exp(Math.max(0,ms)/ROCKET_RATE)*100)/100);
export const rocketCrashMs=crashAt=>Math.log(crashAt)*ROCKET_RATE;
export function rocketTiming(now){const roundId=Math.floor(now/ROCKET_MS),start=roundId*ROCKET_MS,launch=start+ROCKET_BET_MS;return {roundId,start,launch,next:start+ROCKET_MS,phase:now<launch?'betting':'flying'}}
// 4% house edge for every strategy: P(crash point >= x) = 0.96 / x
export function drawCrash(random){const u=random(1000000)/1000000;return Math.max(1,Math.min(ROCKET_CAP,Math.floor(.96/(1-u)*100)/100))}

// ---------- Coin Duels (player vs player) ----------
// One player opens a duel and picks a side, another matches the stake; the winner takes both minus 3%.
export const DUEL_FEE=.03;
export const duelPayout=coins=>Math.floor(coins*2*(1-DUEL_FEE));

// ---------- Color Wheel Live (one shared spin every 30 s) ----------
// 25 slots: 12 red, 12 black, 1 green. Red/black pay 2×, green pays 24× (96% return for every color).
export const WHEEL_MS=30000,WHEEL_BET_MS=20000,WHEEL_SPIN_MS=6000,WHEEL_SLOTS=25;
export const WHEEL_PAY={red:2,black:2,green:24};
export const slotColor=i=>i===0?'green':i%2?'red':'black';
export function wheelTiming(now){const roundId=Math.floor(now/WHEEL_MS),start=roundId*WHEEL_MS,close=start+WHEEL_BET_MS,reveal=close+WHEEL_SPIN_MS;return {roundId,start,close,reveal,next:start+WHEEL_MS,phase:now<close?'betting':now<reveal?'spinning':'results'}}
export const drawSlot=random=>random(WHEEL_SLOTS);

// ---------- Jackpot (players fill one pot; the bigger your share, the better your chance) ----------
// 45 s of deposits, a 10 s spin, then results. Winner takes the pot minus 3%. Alone in the pot = full refund.
export const JACKPOT_MS=60000,JACKPOT_BET_MS=45000,JACKPOT_SPIN_MS=10000,JACKPOT_FEE=.03;
export function jackpotTiming(now){const roundId=Math.floor(now/JACKPOT_MS),start=roundId*JACKPOT_MS,close=start+JACKPOT_BET_MS,reveal=close+JACKPOT_SPIN_MS;return {roundId,start,close,reveal,next:start+JACKPOT_MS,phase:now<close?'betting':now<reveal?'spinning':'results'}}
// entries: [{uid,coins,at}] in deposit order. Returns {winner, ticket, pot, entries} — ticket is where the pointer lands (0..pot).
export function drawJackpot(entries,random){const list=entries.slice().sort((a,b)=>a.at-b.at||String(a.uid).localeCompare(String(b.uid))),pot=list.reduce((a,e)=>a+e.coins,0);
 if(!list.length)return {winner:null,ticket:0,pot:0,entries:[]};const ticket=Math.floor(random(1000000)/1000000*pot);let acc=0,winner=list[list.length-1].uid;for(const e of list){acc+=e.coins;if(ticket<acc){winner=e.uid;break}}
 return {winner,ticket,pot,entries:list.map(e=>({uid:e.uid,coins:e.coins,at:e.at}))}}
export function jackpotPayout(result,uid){if(!result||!result.entries.some(e=>e.uid===uid))return null;   // not in the draw: refund
 if(result.entries.length===1)return result.pot;return result.winner===uid?Math.floor(result.pot*(1-JACKPOT_FEE)):0}
