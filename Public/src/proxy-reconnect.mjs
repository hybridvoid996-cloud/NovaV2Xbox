// Coordinate transport repair without repeatedly replacing fresh connections.
export function createProxyReconnect(repair,{now=Date.now,minInterval=2000,maxCooldown=15000}={}){
 let pending,lastAttempt=-Infinity,failures=0,lastError;
 return ()=>{
  if(pending)return pending;
  const wait=failures?Math.min(maxCooldown,minInterval*2**Math.min(failures-1,3)):minInterval;
  if(now()-lastAttempt<wait)return lastError?Promise.reject(lastError):Promise.resolve();
  lastAttempt=now();
  pending=Promise.resolve().then(repair).then(value=>{failures=0;lastError=null;return value},error=>{failures++;lastError=error;throw error}).finally(()=>{pending=null});
  return pending;
 };
}
