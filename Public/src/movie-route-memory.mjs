// Remember only confirmed playback, never a page that merely finished loading.
export function createMovieRouteMemory(storage,now=Date.now){
 const key='nova-movie-working-routes-v1';
 const seriesKey='nova-movie-working-providers-v1';
 const read=(name=key)=>{try{const value=JSON.parse(storage.getItem(name));return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}catch{return {}}};
 const fresh=entry=>Number.isFinite(entry?.at)&&now()>=entry.at&&now()-entry.at<7*86400000;
 const series=item=>item&&['tv','anime'].includes(item.type)&&item.id!=null?[item.type,item.id,item.type==='anime'?(item.audio==='dub'?'dub':'sub'):''].join(':'):null;
 const provider=url=>{try{const u=new URL(url);if(!['https:','http:'].includes(u.protocol))return null;const host=['ani.pm','anipm.pk'].includes(u.hostname)?'ani.pm':u.hostname;return host+'|'+(u.searchParams.get('server')||'')}catch{return null}};
 const save=(name,identity,value)=>{try{const entries=Object.entries({...read(name),[identity]:{...value,at:now()}}).filter(([,v])=>fresh(v)).sort((a,b)=>b[1].at-a[1].at).slice(0,40);storage.setItem(name,JSON.stringify(Object.fromEntries(entries)))}catch{}};
 return {
  order(title,routes,item,selectable=routes){
   const exact=read()[title],remembered=read(seriesKey)[series(item)];
   const first=fresh(exact)&&selectable.includes(exact.url)?exact.url:fresh(remembered)?selectable.find(url=>provider(url)===remembered.provider):null;
   return first?[first,...routes.filter(url=>url!==first)]:routes.slice();
  },
  remember(title,url,item){save(key,title,{url});const identity=series(item),service=provider(url);if(identity&&service)save(seriesKey,identity,{provider:service})}
 };
}
