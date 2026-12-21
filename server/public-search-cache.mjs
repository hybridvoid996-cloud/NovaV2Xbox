// Public metadata only. Never put signed streams, account data or cookies here.
export function createPublicSearchCache({now=Date.now,ttl=30000,maxEntries=100}={}){
 const entries=new Map();
 return async(key,load)=>{
  const found=entries.get(key);if(found&&(found.pending||found.until>now()))return found.promise;
  const entry={pending:true,until:Infinity};
  entry.promise=Promise.resolve().then(load).then(value=>{entry.pending=false;entry.until=now()+ttl;return value},error=>{if(entries.get(key)===entry)entries.delete(key);throw error});
  entries.delete(key);entries.set(key,entry);
  while(entries.size>maxEntries)entries.delete(entries.keys().next().value);
  return entry.promise;
 };
}
