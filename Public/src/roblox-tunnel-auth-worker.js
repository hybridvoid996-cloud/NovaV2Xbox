// Holds only narrowly scoped, short-lived game tickets, never Firebase tokens.
let credential=null,issuer=null,refreshing=false;
const waiting=new Set();
function finish(){
 if(!credential||credential.expiresAt<Date.now()+15000)return;
 for(const port of waiting)port.postMessage({ticket:credential.ticket});waiting.clear();
}
self.onconnect=event=>{
 const port=event.ports[0];port.start();
 port.onmessage=({data})=>{
  if(data?.type==='install'&&typeof data.ticket==='string'&&data.ticket.length<=2048&&
     Number.isSafeInteger(data.expiresAt)&&data.expiresAt>Date.now()&&data.expiresAt<=Date.now()+610000){
   issuer=port;credential={ticket:data.ticket,expiresAt:data.expiresAt};refreshing=false;
   port.postMessage({type:'installed'});finish();
  }else if(data?.type==='get'){
   waiting.add(port);finish();
   if(waiting.has(port)&&!refreshing){refreshing=true;if(issuer)issuer.postMessage({type:'refresh'});else{port.postMessage({error:'Open Nova Roblox before starting the game relay.'});waiting.delete(port);refreshing=false;}}
   setTimeout(()=>{if(waiting.delete(port))port.postMessage({error:'Nova game authorization expired.'})},5000);
  }else if(data?.type==='failed'&&port===issuer){
   refreshing=false;credential=null;for(const p of waiting)p.postMessage({error:'Sign in to Nova before connecting.'});waiting.clear();
  }
 };
};
