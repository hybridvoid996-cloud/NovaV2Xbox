// Ignore heartbeat timestamps when the visible member state has not changed.
export function createMemberProjection(build){
 const cache=new Map();let previous=[];
 return ({profiles,presence,roles,customRoles,memberRoles,now=Date.now()})=>{
  const rows=Object.entries(profiles).map(([id,p])=>{
   const raw=presence[id]||{},online=!!raw.online&&now-Number(raw.updatedAt)<90000;
   const visible={online,music:online&&p.status!=='offline'?raw.music:null,activity:raw.activity||'',activityId:raw.activityId||'',activityKind:raw.activityKind||'',activityStartedAt:raw.activityStartedAt||0};
   const signature=JSON.stringify(visible),old=cache.get(id);
   if(old&&old.profile===p&&old.roles===roles&&old.customRoles===customRoles&&old.memberRoles===memberRoles&&old.signature===signature)return old.row;
   const row=build(id,p,visible);cache.set(id,{profile:p,roles,customRoles,memberRoles,signature,row});return row;
  });
  const ids=new Set(Object.keys(profiles));for(const id of cache.keys())if(!ids.has(id))cache.delete(id);
  if(rows.length===previous.length&&rows.every((row,i)=>row===previous[i]))return previous;
  return previous=rows;
 };
}
export function createSocialRefresh(run,{schedule=setTimeout,cancel=clearTimeout,hidden=()=>document.hidden,delay=200}={}){
 let timer=null,dirty=false;
 const flush=()=>{timer=null;if(!dirty||hidden())return;dirty=false;run()};
 return {request(){dirty=true;if(timer===null&&!hidden())timer=schedule(flush,delay)},resume(){if(dirty&&timer===null&&!hidden())timer=schedule(flush,0)},reset(){if(timer!==null)cancel(timer);timer=null;dirty=false}};
}
