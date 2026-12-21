// Nova Coins inside Nova Hoops. Everything that moves coins goes through Nova's server (signed-in account):
// win rewards and jersey purchases (hoopsReward), blackjack (storeCasino), slots and coin flip (arcadeFast).
import {EFFECTS,DUNKS,OWNER_FX,AURAS,DANCES,FINISHERS} from './fx.mjs?v=123';
import {CRATES} from './fx-list2.mjs?v=12';
import {BEARDS,XMAS_JERSEY,BUNDLES} from './xmas-shop.mjs?v=2';
import {unlockOwner,hasOwnerKey,forgetOwner,signOwner} from './trust.mjs?v=8';
let controlP=null;
const control=async(action,data)=>{const c=await (controlP||=import('/src/control-client.js').then(m=>m.control));return Promise.race([c(action,data),new Promise((_,no)=>setTimeout(()=>no(Error('Nova is not answering right now')),8000))])};
const listeners=new Set();
// Owner code: unlocks the owner menu and every shop item. It also gives this browser the owner signing key, so owner
// commands and effects work for EVERYONE in the park (they all check the signature). The code itself is not stored
// anywhere in the game, only its hash (trust.mjs). Change it with: node tools/set-hoops-owner-code.mjs "NEW CODE"
const JERSEY_IDS=['pinstripe','city','retro','camo','neon','flames','galaxy','gold',XMAS_JERSEY[0],...BEARDS.map(b=>b[0])],EFFECT_IDS=[...EFFECTS,...DUNKS,...AURAS,...OWNER_FX,...DANCES,...FINISHERS].map(e=>e[0]);
// every crate item with its tier (owner test mode rolls crates here instead of on the server)
const TIERED=[...EFFECTS,...DUNKS,...AURAS,...DANCES].map(r=>[r[0],r[3]]);
function rollLocal(crate,skip=()=>false){const pool=TIERED.filter(([i,t])=>(t!=='Secret'||crate[4].Secret>0)&&(crate[3]==='all'||crate[3]==='vault'||i.includes(crate[3]))&&!skip(i));if(!pool.length)return null;const by={};for(const [i,t] of pool)(by[t]||=[]).push(i);
 const list=Object.keys(by).filter(t=>(crate[4][t]||0)>0),use=list.length?list:Object.keys(by).filter(t=>t in crate[4]);if(!use.length)return null;const total=use.reduce((a,t)=>a+(crate[4][t]||1),0);let r=Math.random()*total,tier=use[use.length-1];for(const t of use){r-=crate[4][t]||1;if(r<=0){tier=t;break}}
 const items=by[tier];return {won:items[(Math.random()*items.length)|0],tier}}
let testOn=false;try{testOn=localStorage.getItem('nova_hoops_owner_test')==='1'&&hasOwnerKey()}catch{}
export const wallet={coins:null,owned:[],wins:0,today:0,daily:12,signedIn:null,error:'',owner:false,realOwner:false,pass:null,peer:null,get testOwner(){return testOn},
 on(f){listeners.add(f);f(this)},emit(){for(const f of listeners)f(this)},
 set(r){if(Number.isFinite(r?.coins))this.coins=r.coins;if(Array.isArray(r?.owned))this.owned=r.owned;if(r?.wins!=null)this.wins=r.wins;if(r?.today!=null)this.today=r.today;if(r?.owner!=null)this.realOwner=this.owner=!!r.owner;if(r?.pass)this.pass=r.pass;if(testOn)this.owned=[...new Set([...this.owned,...JERSEY_IDS,...EFFECT_IDS])],this.owner=true;this.emit()},
 async refresh(){if(testOn)await this.applyTest();try{const r=await control('hoopsReward',{op:'status',peer:this.peer||undefined});this.signedIn=true;this.error='';this.set(r)}catch(e){this.signedIn=!/sign in/i.test(e.message)?null:false;this.error=e.message;this.emit()}if(testOn)await this.applyTest();return this},
 async applyTest(){this.owner=true;this.owned=[...new Set([...this.owned,...JERSEY_IDS,...EFFECT_IDS])];if(this.peer&&!this.realOwner)this.pass=await signOwner({k:'fx',peer:this.peer,fx:EFFECT_IDS,owner:true,exp:Date.now()+6*3600000}).catch(()=>null);this.emit()},
 async enableTest(code){const r=await unlockOwner(code);if(!r)return false;this.localOnly=r==='local';testOn=true;try{localStorage.setItem('nova_hoops_owner_test','1')}catch{}await this.applyTest();return true},
 disableTest(){testOn=false;forgetOwner();try{localStorage.removeItem('nova_hoops_owner_test')}catch{}this.owner=this.realOwner;this.pass=null;this.refresh()},
 async win(mode,bots=false){const r=await control('hoopsReward',{op:'win',mode,bots,requestId:crypto.randomUUID()});this.set(r);return r},
 // open a crate: Nova takes the coins and picks something you don't own yet; returns {won, tier}
 async crate(id){const c=CRATES.find(x=>x[0]===id);if(!c)throw Error('That crate is not in the shop.');if(testOn&&!this.realOwner){await new Promise(r=>setTimeout(r,250));return rollLocal(c)}
  const r=await control('hoopsReward',{op:'crate',crate:id});this.set(r);if(this.peer)this.refresh();if(!r.won)throw Error('Nothing left to win in this crate.');return {won:r.won,tier:r.tier}},
 // a bundle: Nova charges the bundle's share for the pieces you don't own yet and gives you all of them
 async bundle(id){const b=BUNDLES.find(x=>x.id===id);if(!b)throw Error('That bundle is not in the shop.');if(testOn&&!this.realOwner){this.owned=[...new Set([...this.owned,...b.items])];this.emit();return {owned:this.owned}}
  const r=await control('hoopsReward',{op:'bundle',bundle:id});this.set(r);if(this.peer)this.refresh();return r},
 // trading (server checks ownership and swaps; see server/hoops-rewards.mjs)
 tradeOffer(to,give,get){return control('hoopsReward',{op:'tradeOffer',to,give,get,peer:this.peer||undefined})},
 tradeList(){return control('hoopsReward',{op:'tradeList'})},
 tradeDecline(id){return control('hoopsReward',{op:'tradeDecline',id})},
 async tradeAccept(id){const r=await control('hoopsReward',{op:'tradeAccept',id});this.set(r);if(this.peer)this.refresh();return r},
 async buy(item){if(testOn&&this.owned.includes(item))return {owned:this.owned};const r=await control('hoopsReward',{op:'buy',item});this.set(r);if(this.peer)this.refresh();return r},
 // owner tools: Nova signs the command so every player in the park can trust it (test mode signs locally)
 async ownerCmd(cmd,target,arg){if(testOn&&!this.realOwner)return signOwner({k:'own',cmd,target,arg:arg??null,by:'The Owner',exp:Date.now()+30000,n:crypto.randomUUID()});const r=await control('hoopsReward',{op:'owner',cmd,target,arg});return r.token},
 async play(game,coins,extra={}){const r=await control('arcadeFast',{op:'play',game,coins,requestId:crypto.randomUUID(),...extra});const rec=r?.receipt||r;this.set({coins:r?.coins??rec?.balance});return rec},
 async blackjack(op,coins){const r=await control('storeCasino',{game:'blackjack',op,coins});this.set(r);return r.hand}};
export const fmt=n=>Number(n||0).toLocaleString();

// my effect pass: fetch it again every 20 min (it lasts 6 h), sooner while I don't have one yet (1 min, or 5 min when signed out)
let passT=0;setInterval(()=>{if(!wallet.peer||document.hidden&&wallet.pass)return;const exp=passExp(wallet.pass),left=exp-Date.now();if(wallet.pass&&left>90*60000&&Date.now()-passT<20*60000)return;if(!passT&&wallet.pass){passT=Date.now();return}if(!wallet.pass&&Date.now()-passT<(wallet.signedIn===false?300000:60000))return;passT=Date.now();wallet.refresh().catch(()=>{})},15000);
function passExp(tok){try{const p=tok.split('.')[0].replace(/-/g,'+').replace(/_/g,'/');return JSON.parse(atob(p+'==='.slice((p.length+3)%4))).exp||0}catch{return 0}}

// owner mode is on straight away (no waiting for Nova's server)
if(testOn)wallet.applyTest();
