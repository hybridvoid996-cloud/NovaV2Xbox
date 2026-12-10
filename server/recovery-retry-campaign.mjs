export function recoveryRetryCampaign({accounts,rooms,start,end,until,id}){
 if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||until<=end||!id)throw Error('Choose a valid recovery invitation window.');
 const recent=at=>Number(at)>=start&&Number(at)<end;
 const invite={id,until,message:'If account recovery did not finish, you can try again. Your current account stays available, and an owner will review the older account before approving access.'};
 return {
  accounts:Object.fromEntries(Object.entries(accounts||{}).filter(([,a])=>recent(a.createdAt)).map(([uid,a])=>[uid,{...invite,greetingName:String(a.name||a.username||'Nova player').slice(0,80)}])),
  rooms:Object.keys(rooms||{}).filter(key=>recent(rooms[key].createdAt)).map(room=>({room,invite:{...invite}}))
 };
}
