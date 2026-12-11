/* The current menus replace legacy handlers asynchronously. Keep startup locked until both finish. */
(()=>{
 const pending=new Set(['shell','library']);let resolve;
 const ready=new Promise(done=>{resolve=done});
 window.NovaHomeUI={
  ready(name){pending.delete(name);if(!pending.size)resolve()},
  async wait(){let timer;try{await Promise.race([ready,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Nova’s menus could not finish loading. Please retry.')),45000)})])}finally{clearTimeout(timer)}}
 };
})();
