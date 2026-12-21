// Nova player queue: caps how many people can be on Nova at once to keep hosting costs down.
// The server is the only writer of novaQueue (Admin SDK); browsers talk to it through owner-control.
//
// novaQueue/
//   config:            {enabled, max, idleMinutes}
//   active/{uid}:      {name, photo, since, staff, tabs:{tabId:lastSeen}, hiddenSince?}
//   waiting/{uid}:     {name, photo, order, joinedAt, reason?, tabs:{tabId:lastSeen}}
//
// A tab heartbeats every ~60s. Tabs silent for STALE_MS count as closed, and an entry with no tabs
// frees its slot. Every request settles the queue, so the next person in line is promoted as soon
// as anyone (usually the waiting person's own poll) talks to the server.

export const QUEUE_DEFAULTS={enabled:true,max:15,idleMinutes:20};
export const STALE_MS=150000;
const STAFF=new Set(['owner']);
const TAB=/^[A-Za-z0-9_-]{8,40}$/;

const clean=value=>JSON.parse(JSON.stringify(value??null));
const liveTabs=(tabs,now)=>Object.fromEntries(Object.entries(tabs||{}).filter(([,seen])=>Number(seen)>now-STALE_MS));
const config=raw=>{const c={...QUEUE_DEFAULTS,...(raw||{})};if(!c.capacityVersion){if(Number(c.max)===20)c.max=15;c.capacityVersion=1;}c.max=Math.max(1,Math.min(500,Math.round(Number(c.max)||QUEUE_DEFAULTS.max)));c.idleMinutes=Math.max(5,Math.min(240,Math.round(Number(c.idleMinutes)||QUEUE_DEFAULTS.idleMinutes)));c.enabled=c.enabled!==false;return c};
const players=q=>Object.values(q.active||{}).filter(a=>!a.staff).length;
const line=q=>Object.entries(q.waiting||{}).sort((a,b)=>(a[1].order||0)-(b[1].order||0)||(a[1].joinedAt||0)-(b[1].joinedAt||0)||a[0].localeCompare(b[0]));

// Drop closed tabs and empty entries, then fill free slots from the front of the line.
export function settle(q,now){
 q.config=config(q.config);q.active=q.active||{};q.waiting=q.waiting||{};
 for(const group of [q.active,q.waiting])for(const [uid,entry] of Object.entries(group)){const tabs=liveTabs(entry.tabs,now);if(!Object.keys(tabs).length)delete group[uid];else {entry.tabs=tabs;entry.visibility=Object.fromEntries(Object.entries(entry.visibility||{}).filter(([id])=>Object.hasOwn(tabs,id)));const views=Object.keys(tabs).map(id=>entry.visibility[id]);entry.hiddenSince=views.every(v=>Number.isFinite(v?.hiddenSince))?Math.max(...views.map(v=>v.hiddenSince)):null;}}
 if(q.config.enabled&&line(q).length)for(const [uid,entry]of Object.entries(q.active))if(!entry.staff&&entry.hiddenSince!==null&&now-entry.hiddenSince>=q.config.idleMinutes*60000){delete q.active[uid];toWaitingEnd(q,uid,entry,now,'idle');}
 if(!q.config.enabled){for(const [uid,w] of line(q)){q.active[uid]={name:w.name,photo:w.photo||'',since:now,staff:false,tabs:w.tabs,visibility:w.visibility||{}};delete q.waiting[uid]}return q}
 while(players(q)<q.config.max){const first=line(q)[0];if(!first)break;const [uid,w]=first;q.active[uid]={name:w.name,photo:w.photo||'',since:now,staff:false,tabs:w.tabs,visibility:w.visibility||{}};delete q.waiting[uid]}
 return q;
}

// What one person sees.
export function view(q,uid,{staff=false}={}){
 const cfg=config(q.config),order=line(q),index=order.findIndex(([id])=>id===uid);
 const pick=i=>order[i]?{uid:order[i][0],name:order[i][1].name,photo:order[i][1].photo||'',position:i+1}:null;
 const out={state:q.active?.[uid]?'active':index>=0?'waiting':'none',online:players(q),max:cfg.max,enabled:cfg.enabled,idleMinutes:cfg.idleMinutes,waiting:order.length,staff,revision:Number(q.revision)||0};
 if(index>=0){out.position=index+1;out.ahead=pick(index-1);out.me=pick(index);out.behind=pick(index+1);out.reason=order[index][1].reason||null}
 if(staff){
  out.config=cfg;
  out.activeList=Object.entries(q.active||{}).map(([id,a])=>({uid:id,name:a.name,photo:a.photo||'',since:a.since,staff:!!a.staff,tabs:Object.keys(a.tabs||{}).length,hiddenSince:a.hiddenSince||null})).sort((a,b)=>a.since-b.since);
  out.waitingList=order.map(([id,w],i)=>({uid:id,name:w.name,photo:w.photo||'',position:i+1,joinedAt:w.joinedAt,reason:w.reason||null}));
 }
 return out;
}

const toWaitingEnd=(q,uid,entry,now,reason)=>{const last=line(q).at(-1);q.waiting[uid]={name:entry.name,photo:entry.photo||'',order:(last?.[1].order||now)+1,joinedAt:now,reason:reason||null,tabs:entry.tabs||{},visibility:entry.visibility||{}}};

export async function queueAction({db,uid,account,role,action,b={},now=Date.now()}){
 const staff=STAFF.has(role);
 const tab=TAB.test(String(b.tab||''))?String(b.tab):null;
 const name=String(account?.name||account?.username||'Nova player').slice(0,40),photo=typeof account?.photo==='string'&&account.photo.length<500?account.photo:'';
 if(action==='queueAdmin'&&!staff)throw Error('Only Nova owners can manage the queue.');
 if(['queueJoin','queueBeat','queueLeave'].includes(action)&&!tab)throw Error('Missing tab id.');
 let notice=null,changed=false;const digest=q=>JSON.stringify([config(q.config),Object.entries(q.active||{}).map(([id,p])=>[id,!!p.staff]).sort(),line(q).map(([id])=>id)]);
 const result=await db.ref('novaQueue').transaction(raw=>{
  const pre=clean(raw)||{};notice=null;const before=digest(pre);
  // The caller is clearly alive: refresh their tab before stale tabs are swept.
  if(action==='queueJoin'||action==='queueBeat')for(const group of [pre.active,pre.waiting])if(group?.[uid]){group[uid].tabs={...group[uid].tabs,[tab]:now};const hidden=Math.max(0,Number(b.hiddenFor)||0);group[uid].visibility={...group[uid].visibility,[tab]:{hiddenSince:hidden>0?now-hidden:null}};group[uid].staff=staff}
  const q=settle(pre,now);
  if(action==='queueJoin'||action==='queueBeat'){

   if(q.active[uid]){
    q.active[uid].tabs={...q.active[uid].tabs,[tab]:now};q.active[uid].name=name;q.active[uid].photo=photo;
    q.active[uid].staff=staff;
    if(q.active[uid].hiddenSince===undefined)q.active[uid].hiddenSince=null;
    // Away on another tab for too long while people are waiting: give the slot up.
    if(!staff&&q.active[uid].hiddenSince!==null&&now-q.active[uid].hiddenSince>=q.config.idleMinutes*60000&&line(q).length){const entry=q.active[uid];delete q.active[uid];toWaitingEnd(q,uid,entry,now,'idle');notice='idle'}
   }else if(q.waiting[uid]){q.waiting[uid].tabs={...q.waiting[uid].tabs,[tab]:now};q.waiting[uid].name=name;q.waiting[uid].photo=photo}
   else if(action==='queueJoin'){
    const entry={name,photo,tabs:{[tab]:now},visibility:{[tab]:{hiddenSince:Number(b.hiddenFor)>0?now-Number(b.hiddenFor):null}}};
    if(staff||!q.config.enabled||(players(q)<q.config.max&&!line(q).length))q.active[uid]={...entry,since:now,staff};
    else toWaitingEnd(q,uid,entry,now,null);
   }
   if(staff&&q.waiting[uid]){q.active[uid]={name,photo,since:now,staff:true,tabs:q.waiting[uid].tabs};delete q.waiting[uid]}
  }
  if(action==='queueLeave'){for(const group of [q.active,q.waiting]){const e=group[uid];if(!e)continue;delete e.tabs?.[tab];if(!Object.keys(e.tabs||{}).length)delete group[uid]}}
  if(action==='queueAdmin'){
   const target=String(b.uid||''),op=String(b.op||'');
   const order=line(q),index=order.findIndex(([id])=>id===target);
   if(op==='config'){const c=b.config||{};q.config=config({...q.config,...(c.max!=null?{max:c.max}:{}),...(c.idleMinutes!=null?{idleMinutes:c.idleMinutes}:{}),...(c.enabled!=null?{enabled:!!c.enabled}:{})})}
   if(op==='admit'&&index>=0){if(q.config.enabled&&players(q)>=q.config.max){notice='full'}else{const w=order[index][1];q.active[target]={name:w.name,photo:w.photo||'',since:now,staff:false,tabs:w.tabs,visibility:w.visibility||{}};delete q.waiting[target]}}
   if(op==='up'&&index>0){const a=order[index-1][1],w=order[index][1];[a.order,w.order]=[w.order,a.order]}
   if(op==='down'&&index>=0&&index<order.length-1){const a=order[index+1][1],w=order[index][1];[a.order,w.order]=[w.order,a.order]}
   if(op==='front'&&index>0)order[index][1].order=(order[0][1].order||now)-1;
   if(op==='remove'&&index>=0)delete q.waiting[target];
   if(op==='toQueue'&&q.active[target]&&!q.active[target].staff){const e=q.active[target];delete q.active[target];toWaitingEnd(q,target,e,now,'owner')}
  }
  const final=settle(q,now);final.revision=(Number(pre.revision)||0)+1;changed=digest(final)!==before;return final;
 },undefined,false);
 if(!result.committed)throw Error('Your queue entry was not confirmed. Please retry.');
 const q=result.snapshot.val()||{};
 if(changed)await db.ref('novaQueueSignal').set({at:now,enabled:q.config.enabled,max:q.config.max,online:players(q),waiting:line(q).length}).catch(()=>{});
 return {...view(q,uid,{staff}),notice:notice||(q.waiting?.[uid]?.reason==='idle'?'idle':null)};
}
