// Optional downloaded art must never keep the built-in playable world on a loader.
// Keep loading in the background; model factories already provide built-in shapes.
export async function waitForOptionalModels(tasks, timeoutMs=2500){
 let timer;
 try{return await Promise.race([
  Promise.allSettled(tasks).then(()=>true),
  new Promise(resolve=>{timer=setTimeout(()=>resolve(false),timeoutMs)})
 ])}finally{clearTimeout(timer)}
}
