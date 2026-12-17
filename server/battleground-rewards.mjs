import {createHash} from 'node:crypto';
import {BATTLEGROUND_KO_COINS} from '../Public/src/earn-coins-config.mjs';
const ROOT='novaHoops/rooms/FIGHT';
export async function battlegroundReward({db,uid,b,now=Date.now()}){
 const killer=String(b.killer||''),victim=String(b.victim||''),event=Number(b.event);
 const fighter=/^[A-Za-z0-9_-]{1,128}t[a-z2-9]{6}$/;
 if(!fighter.test(killer)||!fighter.test(victim)||killer.slice(0,-7)!==uid||victim.slice(0,-7)===uid||!Number.isSafeInteger(event)||event<1)throw Error('Choose a valid online KO.');
 const [packet,killerSeen,victimSeen]=await Promise.all([db.ref(ROOT+'/live/'+victim+'/'+victim+'_e'+event%16).get(),db.ref(ROOT+'/here/'+killer).get(),db.ref(ROOT+'/here/'+victim).get()]);
 let ko;try{ko=JSON.parse(packet.val()?.j)}catch{}
 if(packet.val()?.f!==victim||ko?.k!=='ko'||ko.by!==killer||ko.i!==event||!Number.isFinite(ko.at)||now-ko.at>40000||ko.at>now+5000)throw Error('The other player has not confirmed this KO.');
 if([killerSeen.val(),victimSeen.val()].some(t=>!Number.isFinite(t)||now-t>70000||t>now+5000))throw Error('Both players must be in the online arena.');
 const receipt=createHash('sha256').update(victim+':'+event+':'+ko.at).digest('hex').slice(0,32),opponent=victim.slice(0,-7),day=new Date(now).toISOString().slice(0,10);let result,error;
 const tx=await db.ref('novaControl/progress/'+uid).transaction(p=>{
  result=undefined;error=undefined;p||={xp:0,coins:0,challenges:[],resetAt:0,redeemed:{}};
  const rewards=p.battlegroundRewards||={day,count:0,paid:{},opponents:{}};
  if(rewards.paid?.[receipt]){result={coinsWon:0,repeat:true};return p}
  if(rewards.day!==day){rewards.day=day;rewards.count=0;rewards.paid={};rewards.opponents={}}
  if(rewards.count>=200){error=Error('You reached today’s 200 rewarded KOs.');return}
  if(now-Number(rewards.opponents?.[opponent]||0)<30000){error=Error('Wait 30 seconds before earning from the same opponent again.');return}
  rewards.paid||={};rewards.opponents||={};rewards.paid[receipt]=now;rewards.opponents[opponent]=now;rewards.count++;p.coins=Math.min(1000000000,(Number(p.coins)||0)+BATTLEGROUND_KO_COINS);result={coinsWon:BATTLEGROUND_KO_COINS};return p;
 },undefined,false);
 if(error)throw error;if(!tx.committed||!result)throw Error('Your coin balance could not be confirmed. Retry shortly.');return {...result,coins:tx.snapshot.val().coins};
}
