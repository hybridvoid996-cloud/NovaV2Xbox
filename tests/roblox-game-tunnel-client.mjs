import assert from 'node:assert/strict';
import WebSocket from 'ws';
import {createRelayedWebTransport} from '../Public/src/roblox-game-tunnel.mjs';
const [relay,pin,mode='echo']=process.argv.slice(2);
class LocalSocket extends WebSocket{constructor(url){super(url,{origin:'http://127.0.0.1:8780'})}}
const WT=createRelayedWebTransport({relayURL:relay,WebSocketImpl:LocalSocket});
const transport=new WT('https://relay-test.qdmux.roblox.com:64292/game',{
 serverCertificateHashes:[{algorithm:'sha-256',value:Uint8Array.from(pin.match(/../g).map(x=>parseInt(x,16)))}]
});
transport.closed.catch(()=>{});
if(mode==='bad-pin'){
 await assert.rejects(transport.ready);console.log('Untrusted game-server certificate rejected.');
}else{
 await transport.ready;
 console.log('stage: transport ready');
 const encoder=new TextEncoder(),decoder=new TextDecoder();
 const reader=transport.datagrams.readable.getReader(),writer=transport.datagrams.writable.getWriter();
 await writer.write(encoder.encode('datagram echo'));
 assert.equal(decoder.decode((await reader.read()).value),'datagram echo');
 console.log('stage: datagram echoed');
 await writer.write(encoder.encode('larger incoming datagram'));
 assert.equal((await reader.read()).value.length,1100);
 console.log('stage: incoming datagrams preserve the peer payload size');
 const incoming=transport.incomingUnidirectionalStreams.getReader();
 const uni=await transport.createUnidirectionalStream(),uniWriter=uni.getWriter();
 await uniWriter.write(encoder.encode('unidirectional echo'));await uniWriter.close();
 const received=(await incoming.read()).value.getReader();let text='';
 for(;;){const item=await received.read();if(item.done)break;text+=decoder.decode(item.value)}
 assert.equal(text,'unidirectional echo');
 console.log('stage: unidirectional stream echoed');
 const bi=await transport.createBidirectionalStream(),biWriter=bi.writable.getWriter(),biReader=bi.readable.getReader();
 await biWriter.write(encoder.encode('bidirectional echo'));await biWriter.close();
 let reply='';for(;;){const item=await biReader.read();if(item.done)break;reply+=decoder.decode(item.value)}
 assert.equal(reply,'bidirectional echo');
 console.log('stage: bidirectional stream echoed');
 const large=new Uint8Array(200000);
 for(let offset=0;offset<large.length;offset+=65536)crypto.getRandomValues(large.subarray(offset,Math.min(offset+65536,large.length)));
 const largeStream=await transport.createBidirectionalStream(),largeWriter=largeStream.writable.getWriter(),largeReader=largeStream.readable.getReader();
 await largeWriter.write(large);await largeWriter.close();
 const chunks=[];let length=0;for(;;){const item=await largeReader.read();if(item.done)break;chunks.push(item.value);length+=item.value.length}
 const receivedLarge=new Uint8Array(length);let position=0;for(const chunk of chunks){receivedLarge.set(chunk,position);position+=chunk.length}
 assert.deepEqual(receivedLarge,large);
 console.log('stage: full-sized incompressible frames echoed');
 const cancelWriter=(await transport.createUnidirectionalStream()).getWriter();
 await cancelWriter.write(encoder.encode('cancel inbound stream'));
 const cancelReader=(await incoming.read()).value.getReader();await cancelReader.read();await cancelReader.cancel();await cancelWriter.abort();
 await new Promise(resolve=>setTimeout(resolve,50));
 await writer.write(encoder.encode('still connected after cancel'));
 assert.equal(decoder.decode((await reader.read()).value),'still connected after cancel');
 console.log('stage: stream cancellation preserved the game connection');
 await assert.rejects(writer.write(new Uint8Array(transport.datagrams.maxDatagramSize+1)),RangeError);
 transport.close();await transport.closed;
 console.log('Real QUIC datagrams, both stream directions, orderly close and datagram limits passed.');
}
