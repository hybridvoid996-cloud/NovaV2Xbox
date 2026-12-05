import {ownerCommand} from './nova-owner.mjs?v=expanded-owner-4';
const allowed=new Set(['heal','stamina','speed1','speed15','speed2','jump1','jump15','jump2','morning','noon','evening','reset'].map(action=>ownerCommand(true,action)));

export function createOwnerGameBridge({send,isReady,events=window,queueMenu=false}){
  let busy=false;
  return {send(method,value){
    if(method==='SetMenu'){if(queueMenu&&isReady()&&(value==='open'||value==='close'))send('NovaBrowserOwner',method,value);return}
    if(method!=='ApplyCommand'||(!allowed.has(value)&&!(typeof value==='string'&&value.startsWith('nova:')&&ownerCommand(true,value.slice(5))===value)))return Promise.reject(new Error('That control is unavailable.'));
    if(!isReady())return Promise.reject(new Error('Load a save first.'));
    if(busy)return Promise.reject(new Error('Wait for the previous control.'));
    busy=true;
    return new Promise((resolve,reject)=>{
      const finish=(error,data)=>{clearTimeout(timer);events.removeEventListener('nova-owner-result',result);busy=false;error?reject(error):resolve(data)};
      const result=event=>{const message=String(event.detail);if(value==='nova:catalog'&&message.startsWith('NOVA_CATALOG:')){try{finish(null,JSON.parse(message.slice(13)))}catch{finish(new Error('Could not read the session catalog.'))}return}finish(message==='Applied to your game.'?null:new Error(message))};
      const timer=setTimeout(()=>finish(new Error('The game did not confirm this control.')),4000);
      events.addEventListener('nova-owner-result',result);
      try{send('NovaBrowserOwner',method,value)}catch{finish(new Error('Could not reach your game.'))}
    });
  }};
}
