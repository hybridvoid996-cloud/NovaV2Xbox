// Invite timing and friend status, kept apart from the page so they can be tested.
export const inviteLife=120000;
export const live=(invite,now)=>Number(invite?.at)>now-inviteLife;
export function timeLeft(at,now){
 const seconds=Math.max(0,Math.ceil((Number(at)+inviteLife-now)/1000));
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
export function friendState(presence,hidden,now){
 if(hidden||!presence?.online||Number(presence.updatedAt)<now-180000)return {rank:2,state:'offline',text:'Offline'};
 if(presence.activityId==='nova-royale')return {rank:0,state:'royale',text:'In Nova Royale'};
 return {rank:1,state:'online',text:String(presence.activity||'Online').slice(0,60)}
}
