import test from 'node:test';import assert from 'node:assert/strict';
import {createProductionServer} from '../server/production.mjs';
async function fixture(t){const calls=[];const server=await createProductionServer({load:async url=>({default:(req,res)=>{calls.push({url,query:req.query,body:req.body});res.status(200).json({ok:true})}})});await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));return {calls,base:'http://127.0.0.1:'+server.address().port}}
test('production dispatches existing APIs, account aliases and runtime routes',async t=>{const {calls,base}=await fixture(t);for(const route of ['/api/owner-control','/api/account-login','/api/account?novaEndpoint=account-support','/game-runtime/fortnite18/client.js','/game-runtime/wii/client.js']){const r=await fetch(base+route);assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store')}assert.match(calls[1].url,/api-handlers\/account-login.js$/);assert.equal(calls[2].query.novaEndpoint,'account-support');assert.match(calls[3].url,/fortnite-relay.mjs$/);assert.match(calls[4].url,/wii-relay.mjs$/)});
test('production blocks local-only previews and unknown APIs while serving login and health',async t=>{const {base}=await fixture(t);for(const route of ['/api/local-ai-preview','/__offline-home.html','/api/not-a-route'])assert.equal((await fetch(base+route)).status,404);const home=await fetch(base+'/');assert.equal(home.status,200);assert.equal(home.headers.get('cross-origin-embedder-policy'),'credentialless');assert.equal(await(await fetch(base+'/healthz')).text(),'ok')});

test('production preserves parsed JSON body contract and rejects malformed JSON',async t=>{const {base,calls}=await fixture(t);assert.equal((await fetch(base+'/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'lobby'})})).status,200);assert.deepEqual(calls[0].body,{action:'lobby'});assert.equal((await fetch(base+'/api/voice',{method:'POST',headers:{'Content-Type':'application/json'},body:'{'})).status,400);assert.equal(calls.length,1)});

test('restricted deployment blocks wagers before handlers and preserves ordinary account requests',async t=>{
 const previous=process.env.NOVA_EXCLUDE_RESTRICTED;
 process.env.NOVA_EXCLUDE_RESTRICTED='true';
 t.after(()=>{if(previous===undefined)delete process.env.NOVA_EXCLUDE_RESTRICTED;else process.env.NOVA_EXCLUDE_RESTRICTED=previous});
 const {base,calls}=await fixture(t);
 for(const action of ['storeGamble','storeCasino','storeArcade','storeMines','arcadeFast']){
  const r=await fetch(base+'/api/owner-control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action})});
  assert.equal(r.status,403);
 }
 assert.equal(calls.length,0);
 const encoded=await fetch(base+'/api/owner-control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(JSON.stringify({action:'storeCasino'}))});
 assert.equal(encoded.status,403);
 assert.equal(calls.length,0);
 assert.equal((await fetch(base+'/api/owner-control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'profile'})})).status,200);
 for(const route of ['/novaweed.html','/content/novaweed/game.js','/content/schedule-i/Build/client.wasm'])assert.equal((await fetch(base+route)).status,404);
 assert.equal((await fetch(base+'/healthz')).status,200);
});
