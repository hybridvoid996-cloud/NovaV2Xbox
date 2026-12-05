import test from 'node:test';
import assert from 'node:assert/strict';
import {createOwnerGameBridge} from '../Public/content/schedule-i/nova-owner-game.mjs';

test('owner game controls require a loaded save and an allowed command',async()=>{
  const sent=[];let ready=false;
  const bridge=createOwnerGameBridge({send(...args){sent.push(args)},isReady:()=>ready,events:new EventTarget()});
  await assert.rejects(bridge.send('ApplyCommand','sethealth 100'),/Load a save/);
  ready=true;
  await assert.rejects(bridge.send('ApplyCommand','give anything'),/unavailable/);
  assert.deepEqual(sent,[]);
});

test('owner game controls use actual game success and error acknowledgements',async()=>{
  const events=new EventTarget();let response='Applied to your game.';
  const bridge=createOwnerGameBridge({isReady:()=>true,events,send(){
    const event=new Event('nova-owner-result');event.detail=response;events.dispatchEvent(event);
  }});
  await bridge.send('ApplyCommand','sethealth 100');
  response='Load a save first.';
  await assert.rejects(bridge.send('ApplyCommand','sethealth 100'),/Load a save/);
});

test('catalog replies are parsed, and malformed replies release the bridge',async()=>{
  const events=new EventTarget();let response='NOVA_CATALOG:{"people":[],"items":[]}';
  const bridge=createOwnerGameBridge({isReady:()=>true,events,send(){const event=new Event('nova-owner-result');event.detail=response;events.dispatchEvent(event)}});
  assert.deepEqual(await bridge.send('ApplyCommand','nova:catalog'),{people:[],items:[]});
  response='NOVA_CATALOG:bad';await assert.rejects(bridge.send('ApplyCommand','nova:catalog'),/Could not read/);
  response='Applied to your game.';await bridge.send('ApplyCommand','nova:fly:off');
  await assert.rejects(bridge.send('ApplyCommand','nova:item:-1'),/unavailable/);
});
test('only the queued receiver receives menu focus changes',()=>{
  const calls=[];const options={isReady:()=>true,events:new EventTarget(),send(...args){calls.push(args)}};
  createOwnerGameBridge(options).send('SetMenu','open');
  assert.deepEqual(calls,[]);
  createOwnerGameBridge({...options,queueMenu:true}).send('SetMenu','open');
  assert.deepEqual(calls,[['NovaBrowserOwner','SetMenu','open']]);
});
