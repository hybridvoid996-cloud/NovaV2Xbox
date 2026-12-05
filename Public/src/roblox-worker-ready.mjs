export async function refreshRobloxWorker(container=navigator.serviceWorker){
 if(!container)throw Error('This browser does not support the Roblox connection worker.');
 const previous=container.controller;
 const registration=await container.register('/blox/sw.js',{scope:'/blox/',updateViaCache:'none'});
 await registration.update();
 const next=registration.installing||registration.waiting;
 if(!next||next.state==='activated')return;
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>finish(Error('The Roblox connection update timed out. Reload this page.')),15000);
  const finish=error=>{clearTimeout(timer);next.removeEventListener('statechange',changed);container.removeEventListener('controllerchange',changed);error?reject(error):resolve()};
  const changed=()=>{
   if(next.state==='redundant')return finish(Error('The Roblox connection update failed. Reload this page.'));
   if(next.state==='activated'&&(!previous||container.controller!==previous))finish();
  };
  next.addEventListener('statechange',changed);container.addEventListener('controllerchange',changed);changed();
 });
}
