export async function refreshRobloxWorker(container=navigator.serviceWorker){
 if(!container)throw Error('This browser does not support the Roblox connection worker.');
 const registration=await container.register('/blox/sw.js',{scope:'/blox/',updateViaCache:'none'});
 await registration.update();
 const next=registration.installing||registration.waiting||registration.active;
 if(!next)throw Error('The Roblox connection worker is unavailable. Reload this page.');
 const controlled=()=>next.state==='activated'&&container.controller===next;
 if(controlled())return;
 await new Promise((resolve,reject)=>{
  let claimRequested=false;
  const timer=setTimeout(()=>finish(Error('The Roblox connection worker did not take control of this game tab. Close old Roblox tabs and reopen the game.')),15000);
  const finish=error=>{clearTimeout(timer);next.removeEventListener('statechange',changed);container.removeEventListener('controllerchange',changed);error?reject(error):resolve()};
  const changed=()=>{
   if(next.state==='redundant')return finish(Error('The Roblox connection update failed. Reload this page.'));
   if(controlled())return finish();
   if(next.state==='activated'&&!claimRequested){claimRequested=true;next.postMessage?.({type:'nova-blox-claim'});}
  };
  next.addEventListener('statechange',changed);container.addEventListener('controllerchange',changed);changed();
 });
}
