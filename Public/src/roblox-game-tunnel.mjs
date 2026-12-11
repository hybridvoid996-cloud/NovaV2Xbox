// Experimental WebTransport adapter. Not installed globally or enabled by default.
// A failed relay never silently falls back to a direct game-server connection.
const LIMIT=4*1024*1024, FRAME=65536;
const failure=message=>Object.assign(new DOMException(message,'NetworkError'),{source:'session'});
const pending=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const report=message=>{try{const channel=new BroadcastChannel('nova-roblox-game-diagnostics');channel.postMessage(String(message).slice(0,160));channel.close()}catch{}};
report('Game proxy engine loaded');
export async function gameTunnelCredentials(){
 if(typeof BroadcastChannel!=='function')throw failure('This browser cannot authorize the game relay');
 const channel=new BroadcastChannel('nova-roblox-game-authorization');
 const id=crypto.randomUUID();
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{channel.close();reject(failure('Nova game authorization timed out'))},6000);
  channel.onmessage=({data})=>{if(data?.id!==id||data?.type!=='credential')return;clearTimeout(timer);channel.close();
   if(typeof data?.ticket==='string')resolve(data.ticket);else reject(failure('Sign in to Nova before using the game relay'));
  };
  channel.postMessage({type:'get',id});
 });
}
const bytes=value=>value instanceof Uint8Array?value:new Uint8Array(value);
function frame(type,id,data=new Uint8Array()){
 const out=new Uint8Array(5+data.byteLength);out[0]=type;
 new DataView(out.buffer).setUint32(1,id,true);out.set(data,5);return out;
}

export function createRelayedWebTransport({relayURL,WebSocketImpl=globalThis.WebSocket,authorize=async()=>null}={}){
 const endpoint=new URL(relayURL);
 if(!['wss:','ws:'].includes(endpoint.protocol)||endpoint.username||endpoint.password||endpoint.hash)
  throw new TypeError('Invalid game relay endpoint');
 if(endpoint.protocol==='ws:'&&!['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname))
  throw new TypeError('A public game relay must use WSS');
 return class RelayedWebTransport {
  #ws;#timer;#ready=pending();#closed=pending();#isReady=false;#done=false;#sequence=0;
  #requests=new Map();#streams=new Map();#readers=new Set();#incomingBytes=0;
  #incomingUni;#incomingBi;#datagramRead;
  constructor(url,options={}){
   try{
   console.info('[Nova game proxy] Opening relayed game transport');
   report('Connecting game tunnel…');
   const target=new URL(url);
   report('Game endpoint port '+(target.port||'443'));
   if(target.protocol!=='https:'||target.username||target.password||target.hash||
      !/^(?:[a-z0-9-]{1,63}\.)+qdmux\.roblox\.com$/i.test(target.hostname)||
      target.port&&target.port!=='443'&&!(Number(target.port)>=1024&&Number(target.port)<=65535))throw new TypeError('Only Roblox game-server HTTPS connections are allowed');
   const pins=(options.serverCertificateHashes||[]).map(pin=>{
    const value=bytes(pin.value);
    if(pin.algorithm!=='sha-256'||value.byteLength!==32)throw new TypeError('Invalid server certificate hash');
    return {algorithm:'sha-256',value:[...value].map(n=>n.toString(16).padStart(2,'0')).join('')};
   });
   if(pins.length>4)throw new TypeError('Too many server certificate hashes');
   this.ready=this.#ready.promise;this.closed=this.#closed.promise;
   this.reliability='supports-unreliable';this.congestionControl=options.congestionControl||'default';
   this.incomingUnidirectionalStreams=new ReadableStream({start:c=>this.#incomingUni=c});
   this.incomingBidirectionalStreams=new ReadableStream({start:c=>this.#incomingBi=c});
   this.#datagramRead=this.#reader(()=>{},true);
   this.datagrams={maxDatagramSize:0,readable:this.#datagramRead.readable,
    writable:new WritableStream({write:async data=>{
     await this.ready;data=bytes(data);
     if(data.byteLength>this.datagrams.maxDatagramSize)throw new RangeError('Game datagram too large');
     const out=new Uint8Array(data.byteLength+1);out[0]=1;out.set(data,1);await this.#send(out);
    }})};
   this.#ws=new WebSocketImpl(endpoint.href);this.#ws.binaryType='arraybuffer';
   const timer=this.#timer=setTimeout(()=>this.#abort(failure('Game relay handshake timed out')),20000);
   this.#ws.addEventListener('open',async()=>{
    report('Game relay socket opened');
    try{const auth=await authorize();if(!this.#done){this.#ws.send(JSON.stringify({type:'connect',url:target.href,
     auth,options:{serverCertificateHashes:pins}}));report('Game relay authorization sent');}}catch{this.#abort(failure('Nova game authorization is unavailable'));}
   });
   this.#ws.addEventListener('message',event=>{
    try{
     if(typeof event.data==='string'){
      const message=JSON.parse(event.data);
      if(message.type==='ready'){
       if(this.#isReady||!Number.isInteger(message.maxDatagramSize)||message.maxDatagramSize<1||message.maxDatagramSize>65535)
        throw failure('Invalid relay handshake');
       clearTimeout(timer);this.#isReady=true;this.datagrams.maxDatagramSize=message.maxDatagramSize;console.info('[Nova game proxy] Game transport ready');report('Game tunnel connected');this.#ready.resolve();
      }else if(message.type==='opened'){
       const request=this.#requests.get(message.id);if(!request)throw failure('Unknown stream response');
       this.#requests.delete(message.id);request.resolve(this.#stream(message.streamId,message.unidirectional));
       report('Game data channel opened');
      }else if(message.type==='incoming'){
       const stream=this.#stream(message.streamId,message.unidirectional,true);
       (message.unidirectional?this.#incomingUni:this.#incomingBi).enqueue(stream);
      }else if(message.type==='closed'){report('Game server closed transport ('+(message.closeCode||0)+')');this.#finish({closeCode:message.closeCode||0,reason:''});}
      else if(message.type==='error'&&['request','resolve','handshake','connected'].includes(message.stage)&&/^[A-Za-z]{1,30}$/.test(message.code))throw failure('Game relay '+message.stage+' failed ('+message.code+')');
      else throw failure('The game relay could not establish a verified connection');
     }else this.#binary(bytes(event.data));
    }catch(error){this.#abort(error);}
   });
   this.#ws.addEventListener('error',()=>{clearTimeout(timer);this.#abort(failure('Game relay connection failed'));});
   this.#ws.addEventListener('close',event=>{clearTimeout(timer);if(!this.#done)this.#abort(failure('Game relay disconnected (WebSocket '+event.code+(event.reason?': '+String(event.reason).slice(0,100):'')+')'));});
   }catch(error){
    // Constructor errors never reach socket listeners. Report their category,
    // not the exception text, which can contain private game connection URLs.
    clearTimeout(this.#timer);
    report('Game relay setup failed ('+(['TypeError','RangeError','SecurityError','SyntaxError','NetworkError'].includes(error?.name)?error.name:'Error')+')');
    throw error;
   }
  }
  #reader(cancel,datagram=false){
   let controller,waiting=false,ended=false,stopped=false;const queue=[];
   const flush=()=>{
    if(!waiting||stopped)return;
    if(queue.length){waiting=false;const data=queue.shift();this.#incomingBytes-=data.byteLength;controller.enqueue(data);}
    else if(ended){stopped=true;controller.close();this.#readers.delete(state);}
   };
   const discard=()=>{for(const data of queue)this.#incomingBytes-=data.byteLength;queue.length=0};
   const state={readable:new ReadableStream({start:c=>controller=c,pull:()=>{waiting=true;flush()},
    cancel:()=>{stopped=true;discard();this.#readers.delete(state);if(!ended)cancel()}},{highWaterMark:0}),
    push:data=>{
     if(stopped||ended)return;
     if(datagram&&queue.length>=128){this.#incomingBytes-=queue.shift().byteLength;}
     if(this.#incomingBytes+data.byteLength>LIMIT)throw failure('Game receive buffer exhausted');
     this.#incomingBytes+=data.byteLength;queue.push(data);flush();
    },finish:()=>{ended=true;flush()},fail:error=>{if(!stopped){stopped=true;discard();controller.error(error);this.#readers.delete(state)}}};
   this.#readers.add(state);return state;
  }
  #stream(id,unidirectional,incoming=false){
   if(!Number.isInteger(id)||id<0||id>0xffffffff||this.#streams.has(id)||this.#streams.size>=128)
    throw failure('Invalid game stream');
   const reader=(!unidirectional||incoming)?this.#reader(()=>{this.#send(frame(5,id,new Uint8Array(4))).catch(()=>{})}):null;
   let writerController;
   const writable=(!unidirectional||!incoming)?new WritableStream({
    start:controller=>writerController=controller,
    write:async value=>{const data=bytes(value);for(let offset=0;offset<data.length;offset+=FRAME-5)
     await this.#send(frame(2,id,data.subarray(offset,offset+FRAME-5)));},
    close:()=>this.#send(frame(3,id)),abort:()=>this.#send(frame(4,id,new Uint8Array(4)))
   }):null;
   this.#streams.set(id,{reader,writable,writerController});
   return unidirectional?(incoming?reader.readable:writable):{readable:reader.readable,writable};
  }
  #binary(data){
   if(!this.#isReady||data.length>FRAME||!data.length)throw failure('Invalid game frame');
   if(data[0]===1){this.#datagramRead.push(data.slice(1));return;}
   if(data.length<5)throw failure('Invalid stream frame');
   const id=new DataView(data.buffer,data.byteOffset,data.byteLength).getUint32(1,true),stream=this.#streams.get(id);
   if(!stream)throw failure('Unknown incoming game stream');
   if(data[0]===4&&data.length===9){stream.reader?.fail(failure('Game stream reset'));return;}
   if(data[0]===5&&data.length===9){stream.writerController?.error(failure('Game stream reset'));return;}
   if(!stream.reader)throw failure('Data received on a send-only game stream');
   if(data[0]===2)stream.reader.push(data.slice(5));
   else if(data[0]===3&&data.length===5)stream.reader.finish();
   else throw failure('Invalid stream frame');
  }
  async #send(data){
   await this.ready;if(this.#done)throw failure('Game connection is closed');
   let lastProgress=Date.now(),lastBuffered=this.#ws.bufferedAmount;
   while(this.#ws.bufferedAmount>262144){
    const buffered=this.#ws.bufferedAmount;if(buffered<lastBuffered)lastProgress=Date.now();lastBuffered=buffered;
    if(this.#done||Date.now()-lastProgress>10000){const error=failure('Game relay send buffer stalled');this.#abort(error);throw error;}
    await new Promise(resolve=>setTimeout(resolve,10));
   }
   this.#ws.send(data);
  }
  async #open(unidirectional){
   await this.ready;if(this.#done)throw failure('Game connection is closed');
   if(this.#requests.size+this.#streams.size>=128)throw failure('Game stream limit reached');
   const id=++this.#sequence,request=pending();this.#requests.set(id,request);
   this.#ws.send(JSON.stringify({type:'open',id,unidirectional}));return request.promise;
  }
  createUnidirectionalStream(){return this.#open(true)}
  createBidirectionalStream(){return this.#open(false)}
  #finish(info,error){
   if(this.#done)return;this.#done=true;
   clearTimeout(this.#timer);
   const reason=error||failure('Game connection closed');
   if(!this.#isReady)this.#ready.reject(reason);
   for(const request of this.#requests.values())request.reject(reason);this.#requests.clear();
   for(const reader of this.#readers)error?reader.fail(reason):reader.finish();
   error?this.#incomingUni.error(reason):this.#incomingUni.close();
   error?this.#incomingBi.error(reason):this.#incomingBi.close();
   error?this.#closed.reject(reason):this.#closed.resolve(info);
   this.#ws.close();
  }
  #abort(error){report(error.message);console.warn('[Nova game proxy] '+error.message);this.#finish(null,error)}
  close({closeCode=0,reason=''}={}){
   if(this.#done)return;
   if(!this.#isReady)report('Game engine closed tunnel before handshake completed');
   if(this.#ws.readyState===1)this.#ws.send(JSON.stringify({type:'close',closeCode,reason:String(reason).slice(0,128)}));
   this.#finish({closeCode,reason:String(reason).slice(0,128)});
  }
 };
}
