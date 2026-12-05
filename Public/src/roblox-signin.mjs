const status=document.getElementById('status');
async function start(){
 status.hidden=false;status.textContent='Connecting to Roblox…';
 try{
  const connection=await window.NovaConnection.create({robloxLogin:true});
  const view=connection.createFrame();view.element.title='Roblox sign-in';
  view.element.allow='clipboard-read; clipboard-write';
  view.element.addEventListener('load',()=>{if(view.element.getAttribute('src')!=='about:blank')status.hidden=true});
  document.querySelector('main').append(view.element);view.go('https://www.roblox.com/login');
 }catch{status.textContent='Roblox could not connect. ';const retry=document.createElement('button');retry.textContent='Try again';retry.onclick=start;status.append(retry)}
}
start();
