// Short-lived per-channel leases: reuse only briefly, never a persisted stream URL.
export function createLiveResolver(read,{now=Date.now,ttl=25000}={}){
 const cache=new Map();
 return id=>{const old=cache.get(id);if(old&&old.until>now())return old.promise;
  const entry={until:now()+ttl,promise:null};
  entry.promise=Promise.resolve().then(()=>read(id)).then(value=>{if(typeof value?.url!=='string'||!value.url)throw Error('This channel has no available stream.');entry.until=now()+ttl;return value}).catch(error=>{if(cache.get(id)===entry)cache.delete(id);throw error});cache.set(id,entry);if(cache.size>20)cache.delete(cache.keys().next().value);return entry.promise;
 };
}
