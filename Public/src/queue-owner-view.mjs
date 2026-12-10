export function ownerQueueView(q,uid){
 const config={enabled:true,max:15,idleMinutes:20,...q?.config},active=q?.active||{},waiting=Object.entries(q?.waiting||{}).sort((a,b)=>(a[1].order||0)-(b[1].order||0));
 return {staff:true,revision:Number(q?.revision)||0,state:active[uid]?'active':'none',enabled:config.enabled,max:config.max,idleMinutes:config.idleMinutes,config,online:Object.values(active).filter(p=>!p.staff).length,waiting:waiting.length,activeList:Object.entries(active).map(([uid,p])=>({uid,name:p.name,photo:p.photo||'',since:p.since,staff:!!p.staff,hiddenSince:p.hiddenSince||null,tabs:Object.keys(p.tabs||{}).length})).sort((a,b)=>a.since-b.since),waitingList:waiting.map(([uid,p],i)=>({uid,name:p.name,photo:p.photo||'',position:i+1,joinedAt:p.joinedAt,reason:p.reason||null}))};
}
export function queueActivity(person){
 if(!person)return 'On Nova';
 if(person.activity){const verb={app:'Using',movie:'Watching',search:'Browsing',game:'Playing',cloud:'Playing'}[person.activityKind]||'';return (verb?verb+' ':'')+String(person.activity).slice(0,150)}
 if(person.music?.name)return 'Listening to '+String(person.music.name).slice(0,120);
 return 'On Nova';
}
