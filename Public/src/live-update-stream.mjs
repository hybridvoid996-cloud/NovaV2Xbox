import {auth} from './account-firebase.js';
// One authenticated connection per outer Nova page, shared by live notices and polls.
const STREAM_URL='/api/live-events';
let started=false,controller,timer,failures=0,useFallback=false,emptyStreams=0;
function connected(value){window.NovaLiveUpdatesConnected=value;}

export function startLiveUpdates(){
 if(started)return;started=true;
 const notify=()=>dispatchEvent(new Event('nova-live-update'));
 async function connect(){clearTimeout(timer);controller?.abort();connected(false);if(document.hidden||!auth.currentUser||auth.currentUser.isAnonymous)return;
  const request=new AbortController();controller=request;let received=false;
  try{const response=await fetch(useFallback?'/api/live-events':STREAM_URL,{headers:{Authorization:'Bearer '+await auth.currentUser.getIdToken()},signal:request.signal,cache:'no-store'});if(!response.ok||!response.body)throw Error();failures=0;connected(true);const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='';
   while(!request.signal.aborted){const {done,value}=await reader.read();if(done)break;received=true;emptyStreams=0;buffer+=decoder.decode(value,{stream:true});let end;while((end=buffer.indexOf('\n\n'))>=0){const frame=buffer.slice(0,end);buffer=buffer.slice(end+2);if(frame.includes('data: changed'))notify()}if(buffer.length>8192)buffer=''}
  }catch(error){if(error.name!=='AbortError'){failures++;useFallback=STREAM_URL!=='/api/live-events'&&!useFallback}}
  finally{if(controller===request&&useFallback&&!failures)useFallback=false;if(controller===request)connected(false);if(controller===request&&!document.hidden&&!request.signal.aborted){if(!received)emptyStreams++;const retries=Math.max(failures,emptyStreams);timer=setTimeout(connect,retries?Math.min(60000,3000*2**Math.min(retries,4)):1000)}}
 }
 const wake=()=>{failures=0;emptyStreams=0;useFallback=false;notify();connect()};
 document.addEventListener('visibilitychange',()=>{if(document.hidden){connected(false);controller?.abort();clearTimeout(timer)}else wake()});addEventListener('online',wake);addEventListener('pagehide',()=>{controller?.abort();clearTimeout(timer)});addEventListener('pageshow',event=>{if(event.persisted)wake()});auth.onAuthStateChanged(()=>wake());
}
