export function robloxBrowserCandidates(href){
 const current=new URL(href),urls=[new URL('/blox/',current).href];
 if(['localhost','127.0.0.1','[::1]'].includes(current.hostname))urls.push('http://localhost:8783/blox/');
 return [...new Set(urls)];
}
export async function findRobloxBrowser(href,request=fetch){
 for(const url of robloxBrowserCandidates(href)){
  try{
   const response=await request(new URL('status.json',url),{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(3000)});
   if(response.ok&&response.headers.get('content-type')?.includes('application/json')&&(await response.json()).ready===true)return url;
  }catch{}
 }
 return null;
}
