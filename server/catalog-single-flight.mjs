// Share only simultaneous public metadata requests, never private requests or media.
export function catalogSingleFlight(request,allowed){
 const pending=new Map();
 return async function(url,options={}){
  const target=new URL(url),headers=new Headers(options.headers||{});
  if((options.method||'GET')!=='GET'||options.body||headers.has('authorization')||headers.has('cookie')||!allowed(target)||pending.size>=32&&!pending.has(target.href))return request(url,options);
  let flight=pending.get(target.href);
  if(!flight){flight=Promise.resolve().then(()=>request(url,options));pending.set(target.href,flight);flight.finally(()=>{if(pending.get(target.href)===flight)pending.delete(target.href)}).catch(()=>{});}
  const response=await flight;
  return response.clone();
 };
}
