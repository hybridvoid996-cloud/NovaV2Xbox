import {isRecoverableAIError} from './ai-request-recovery.mjs';
export function snapshotSeconds(value){
 const text=String(value).trim().toLowerCase().replace(/^take (?:a )?snapshot in\s+/,'').replace(/^in\s+/,'');
 const match=text.match(/^(\d+(?:\.\d+)?)\s*(s|sec(?:ond)?s?|m|min(?:ute)?s?|h|hours?)?$/);
 const n=match?Number(match[1])*(match[2]?.startsWith('m')?60:match[2]?.startsWith('h')?3600:1):NaN;
 if(!Number.isFinite(n)||n<10||n>86400)throw Error('Enter a delay from 10 seconds to 24 hours, like 30sec or 5 min.');return Math.round(n)
}
export function createSnapshotTimer({send,getBusy,isActive,onTick=()=>{},onError=()=>{},now=Date.now,schedule=setInterval,cancel=clearInterval}){
 let timer=null,due=0,interval=20,running=false,generation=0,repeat=true,failures=0;
 function stop(){generation++;if(timer!==null)cancel(timer);timer=null;onTick('')}
 async function tick(){if(timer===null)return;if(!isActive()){stop();return}const remaining=Math.max(0,Math.ceil((due-now())/1000));onTick(running?'Answering snapshot…':remaining?(failures?'Reconnecting in · ':'Next snapshot · ')+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0'):getBusy()?'Waiting for current answer…':'Taking snapshot…');if(remaining||running||getBusy())return;const current=generation;running=true;try{await send();if(current===generation){failures=0;if(repeat)due=now()+interval*1000;else stop()}}catch(error){if(current===generation){if(isRecoverableAIError(error)&&++failures<=3){due=now()+Math.min(60000,10000*2**(failures-1));onTick('Connection interrupted. Retrying automatically…')}else{stop();onError(error)}}}finally{running=false}}
 return {start(value,options={}){const seconds=snapshotSeconds(value);stop();repeat=options.repeat!==false;failures=0;interval=seconds;due=now()+seconds*1000;timer=schedule(tick,500);tick()},stop,get active(){return timer!==null}};
}
