// Both paths read the authenticated user's own account. A blocked realtime
// connection must not keep an approved recovery on an endless loading screen.
export async function readAccountProfile(readDirect,readFromNova,{fallbackDelay=1200,timeoutMs=12000}={}){
 let delay,timer,wake;const ready=new Promise(resolve=>{wake=resolve;delay=setTimeout(resolve,fallbackDelay)});
 const direct=Promise.resolve().then(readDirect).catch(error=>{wake();throw error});
 const backup=ready.then(readFromNova);
 try{return await Promise.race([Promise.any([direct,backup]),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Nova could not load your account. Your approval is kept; retry in this tab.')),timeoutMs)})])}
 catch(error){if(error instanceof AggregateError)throw error.errors.at(-1)||error;throw error}
 finally{clearTimeout(delay);clearTimeout(timer)}
}
