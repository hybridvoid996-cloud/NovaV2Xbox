// Device-local evidence: only confirmed video startup counts as working playback.
export function createMovieProviderHealth(storage,now=Date.now){
 const key='nova-movie-provider-health-v1';
 const routeKey=(url,item)=>{try{const u=new URL(url);return [item?.type==='anime'?'anime:'+String(item.audio||'sub'):'video',u.hostname.replace(/^www\./,''),u.searchParams.get('server')||''].join('|')}catch{return null}};
 const read=()=>{try{const data=JSON.parse(storage.getItem(key)||'{}');return data&&typeof data==='object'&&!Array.isArray(data)?data:{}}catch{return {}}};
 const valid=row=>row&&Number.isFinite(row.at)&&now()>=row.at&&now()-row.at<7*86400000;
 const save=(id,row)=>{try{const data=Object.fromEntries(Object.entries({...read(),[id]:row}).filter(([,v])=>valid(v)).sort((a,b)=>b[1].at-a[1].at).slice(0,100));storage.setItem(key,JSON.stringify(data))}catch{}};
 const get=(url,item)=>{const row=read()[routeKey(url,item)];return valid(row)?row:null};
 const status=(url,item)=>{const row=get(url,item);if(!row)return {state:'unknown',label:'Not tested on this device'};if(Number(row.retryAt)>now())return {state:'cooldown',label:'Failed recently · skipped for now'};if(row.last==='failed')return {state:'retry',label:'Ready to retry'};if(row.successes>0){const seconds=Math.max(1,Math.round(row.startupMs/1000));return {state:'working',label:'Worked here · '+seconds+'s startup'}}return {state:'unknown',label:'Not tested on this device'}};
 return {
  status,
  success(url,item,ms){const id=routeKey(url,item);if(!id)return;const old=get(url,item)||{},duration=Math.max(0,Math.min(300000,Number(ms)||0));save(id,{...old,at:now(),last:'working',successes:Math.min(100,(old.successes||0)+1),streak:0,retryAt:0,startupMs:old.successes?Math.round(old.startupMs*.6+duration*.4):duration})},
  failure(url,item){const id=routeKey(url,item);if(!id)return;const old=get(url,item)||{},streak=Math.min(4,(old.streak||0)+1);save(id,{...old,at:now(),last:'failed',failures:Math.min(100,(old.failures||0)+1),streak,retryAt:now()+Math.min(900000,60000*2**(streak-1))})},
  order(routes,item){const ranked=routes.map((url,index)=>({url,index,row:get(url,item)}));const available=ranked.filter(v=>!(Number(v.row?.retryAt)>now()));const candidates=available.length?available:ranked.slice().sort((a,b)=>(a.row?.retryAt||0)-(b.row?.retryAt||0)).slice(0,1);return candidates.sort((a,b)=>{const score=v=>!v.row?100000:v.row.last==='working'?Math.min(80000,v.row.startupMs||0)+(v.row.failures||0)*250:120000;return score(a)-score(b)||a.index-b.index}).map(v=>v.url)}
 };
}
