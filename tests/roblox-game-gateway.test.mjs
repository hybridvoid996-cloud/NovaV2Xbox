import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {once} from 'node:events';
import WebSocket,{WebSocketServer} from 'ws';
import {createGameGateway,gameTicket,verifyGameTicket,gameOriginAllowed,forwardGameFrame} from '../server/roblox-game-gateway.mjs';
import {proxyPlayerSource,gameTunnelPrelude} from '../server/roblox-proxy-player.mjs';
import {readFile} from 'node:fs/promises';
const key='test-only-game-ticket-key-'.repeat(3),origin='https://nova.example';

test('a game-data burst pauses the source and resumes without disconnecting',async()=>{
 const {EventEmitter}=await import('node:events');const source=new EventEmitter();let paused=0,resumed=0,failed=0,sent=0;
 Object.assign(source,{readyState:WebSocket.OPEN,pause(){paused++},resume(){resumed++}});
 const target={readyState:WebSocket.OPEN,bufferedAmount:1200000,send(){sent++}};
 forwardGameFrame(source,target,Buffer.from('game'),true,()=>failed++);
 forwardGameFrame(source,target,Buffer.from('queued'),true,()=>failed++);
 assert.equal(sent,2);assert.equal(paused,1);assert.equal(failed,0);
 target.bufferedAmount=0;await new Promise(resolve=>setTimeout(resolve,30));
 assert.equal(resumed,1);assert.equal(failed,0);assert.equal(source.listenerCount('close'),0);
});
test('game tickets reject changed signatures, wrong keys and expired grants',()=>{
 const token=gameTicket('owner',key,1000000);
 assert.equal(verifyGameTicket(token,key,1000010).uid,'owner');
 for(const [value,secret,time]of [[token+'x',key,1000010],[token,'other-key'.repeat(8),1000010],[token,key,1600000]])
  assert.throws(()=>verifyGameTicket(value,secret,time));
 assert.equal(gameOriginAllowed('https://nova.example.evil',{NOVA_ALLOWED_ORIGINS:origin}),false);
 assert.equal(gameOriginAllowed(origin,{NOVA_ALLOWED_ORIGINS:origin}),true);
});
test('gateway requires Nova authorization and strips its ticket before contacting QUIC',async()=>{
 const upstream=new WebSocketServer({port:0,host:'127.0.0.1'});await once(upstream,'listening');
 let connections=0,received,approved=true;
 upstream.on('connection',ws=>{connections++;ws.once('message',data=>{received=JSON.parse(data);ws.send(JSON.stringify({type:'ready',maxDatagramSize:1024}))})});
 const gateway=createGameGateway({env:{NOVA_GAME_TUNNEL_KEY:key,NOVA_ALLOWED_ORIGINS:origin},
  checkAccess:async()=>approved,accessCheckMs:20,authorizeUser:async req=>{if(req.headers.authorization!=='Bearer approved')throw Error();return 'owner'},
  upstreamURL:`ws://127.0.0.1:${upstream.address().port}/game`,request:async()=>({ok:true})});
 const server=http.createServer(gateway.http);server.on('upgrade',gateway.upgrade);server.listen(0,'127.0.0.1');await once(server,'listening');
 const base=`http://127.0.0.1:${server.address().port}`;
 try{
  assert.equal((await fetch(base,{method:'POST',headers:{Origin:origin}})).status,401);
  assert.equal((await fetch(base,{headers:{Origin:'https://other.example'}})).status,403);
  const response=await fetch(base,{method:'POST',headers:{Origin:origin,Authorization:'Bearer approved'}});
  assert.equal(response.status,200);const {ticket}=await response.json();
  const denied=new WebSocket(base.replace('http:','ws:'),{origin});await once(denied,'open');
  denied.send(JSON.stringify({type:'connect',auth:'invalid'}));const [code]=await once(denied,'close');assert.equal(code,1008);assert.equal(connections,0);
  const allowed=new WebSocket(base.replace('http:','ws:'),{origin});await once(allowed,'open');
  const ready=once(allowed,'message');allowed.send(JSON.stringify({type:'connect',auth:ticket,url:'https://test.qdmux.roblox.com/game',options:{}}));
  assert.equal(JSON.parse((await ready)[0]).type,'ready');assert.equal(connections,1);
  assert.equal(received.auth,undefined);assert.equal(received.url,'https://test.qdmux.roblox.com/game');
  approved=false;const [endedCode,reason]=await once(allowed,'close');assert.equal(endedCode,1011);assert.equal(reason.toString(),'access-ended');
 }finally{gateway.close();server.closeAllConnections();await new Promise(r=>server.close(r));for(const ws of upstream.clients)ws.terminate();await new Promise(r=>upstream.close(r));}
});
test('proxy player uses the relayed engine by default',async()=>{
 const source='var Me=`${H}/WebClient.js`;';const patched=proxyPlayerSource(source);
 const evaluate=new Function('H','globalThis',patched+';return Me');
 assert.equal(evaluate('/engine',{location:{search:''}}),'/engine/WebClient-proxy.js');
 assert.equal(evaluate('/engine',{location:{search:'?gameProxy=1'}}),'/engine/WebClient-proxy.js');
 assert.throws(()=>proxyPlayerSource('changed engine'));
 const prelude=gameTunnelPrelude(await readFile(new URL('../Public/src/roblox-game-tunnel.mjs',import.meta.url),'utf8'));
 assert.doesNotThrow(()=>new Function(prelude));
});

test('game engine workers can obtain scoped tickets without SharedWorker',async()=>{
 const {Worker,BroadcastChannel}=await import('node:worker_threads');
 const channel=new BroadcastChannel('nova-roblox-game-authorization');
 channel.onmessage=({data})=>{if(data.type==='get')channel.postMessage({type:'credential',id:data.id,ticket:'scoped-test-ticket'})};
 const moduleURL=new URL('../Public/src/roblox-game-tunnel.mjs',import.meta.url).href;
 const worker=new Worker(`const {parentPort}=require('node:worker_threads');import(${JSON.stringify(moduleURL)}).then(async m=>parentPort.postMessage(await m.gameTunnelCredentials())).catch(e=>{throw e})`,{eval:true});
 try{assert.equal((await once(worker,'message'))[0],'scoped-test-ticket');}
 finally{channel.close();await worker.terminate();}
});

test('resetting an outgoing stream does not kill the game transport',async()=>{
 const {createRelayedWebTransport}=await import('../Public/src/roblox-game-tunnel.mjs');
 const server=new WebSocketServer({port:0,host:'127.0.0.1'});await once(server,'listening');let peer;
 server.on('connection',socket=>{peer=socket;socket.on('message',(data,binary)=>{if(binary)return;const message=JSON.parse(data);if(message.type==='connect')socket.send(JSON.stringify({type:'ready',maxDatagramSize:1024}));if(message.type==='open')socket.send(JSON.stringify({type:'opened',id:message.id,streamId:14,unidirectional:true}));})});
 const WT=createRelayedWebTransport({relayURL:`ws://127.0.0.1:${server.address().port}`,WebSocketImpl:WebSocket});
 const transport=new WT('https://test.qdmux.roblox.com/game');transport.closed.catch(()=>{});
 try{await transport.ready;const writer=(await transport.createUnidirectionalStream()).getWriter();const closed=assert.rejects(writer.closed,/stream reset/);const reset=Buffer.alloc(9);reset[0]=5;reset.writeUInt32LE(14,1);peer.send(reset);await closed;
  assert.equal(peer.readyState,WebSocket.OPEN);await transport.datagrams.writable.getWriter().write(new Uint8Array([1]));transport.close();await transport.closed;
 }finally{for(const socket of server.clients)socket.terminate();await new Promise(resolve=>server.close(resolve));}
});

test('slow but continuously draining connections are not treated as stalled',async t=>{t.mock.timers.enable({apis:['Date','setInterval'],now:1000});const {EventEmitter}=await import('node:events');const source=new EventEmitter();let failed='';Object.assign(source,{readyState:WebSocket.OPEN,pause(){},resume(){}});const target={readyState:WebSocket.OPEN,bufferedAmount:2000000,send(){}};forwardGameFrame(source,target,Buffer.from('game'),true,cause=>failed=cause);for(let i=0;i<16;i++){target.bufferedAmount-=50000;t.mock.timers.tick(1000);}assert.equal(failed,'');target.bufferedAmount=0;t.mock.timers.tick(10);assert.equal(source.listenerCount('close'),0);});

test('a connection that makes no progress still disconnects',async t=>{t.mock.timers.enable({apis:['Date','setInterval'],now:1000});const {EventEmitter}=await import('node:events');const source=new EventEmitter();let failed='';Object.assign(source,{readyState:WebSocket.OPEN,pause(){},resume(){}});const target={readyState:WebSocket.OPEN,bufferedAmount:2000000,send(){}};forwardGameFrame(source,target,Buffer.from('game'),true,cause=>failed=cause);t.mock.timers.tick(10020);assert.equal(failed,'buffer-stalled');assert.equal(source.listenerCount('close'),0);});

test('synchronous relay setup failures are logged without exposing the game URL',async t=>{
 const messages=[];t.mock.method(globalThis,'BroadcastChannel',function(){return {postMessage(value){messages.push(value)},close(){}}});
 const {createRelayedWebTransport}=await import('../Public/src/roblox-game-tunnel.mjs');
 const WT=createRelayedWebTransport({relayURL:'wss://relay.example/game',WebSocketImpl:class{constructor(){throw new DOMException('private join data','SecurityError')}}});
 assert.throws(()=>new WT('https://test.qdmux.roblox.com:57018/game?secret=private'),{name:'SecurityError'});
 assert(messages.includes('Game relay setup failed (SecurityError)'));
 assert(!messages.join(' ').includes('private'));
});

test('engine cancellation before readiness is recorded and cancels the handshake timer',async t=>{
 t.mock.timers.enable({apis:['setTimeout']});const messages=[];
 t.mock.method(globalThis,'BroadcastChannel',function(){return {postMessage(value){messages.push(value)},close(){}}});
 const {createRelayedWebTransport}=await import('../Public/src/roblox-game-tunnel.mjs');
 class Socket extends EventTarget{readyState=0;close(){this.readyState=3}}
 const WT=createRelayedWebTransport({relayURL:'wss://relay.example/game',WebSocketImpl:Socket});
 const transport=new WT('https://test.qdmux.roblox.com/game');
 const rejected=assert.rejects(transport.ready,/closed/);transport.close();await rejected;await transport.closed;
 t.mock.timers.tick(21000);
 assert(messages.includes('Game engine closed tunnel before handshake completed'));
 assert(!messages.some(value=>value.includes('timed out')));
});
