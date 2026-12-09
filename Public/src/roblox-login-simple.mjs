export function mountRobloxLogin(dialog){
 const back=dialog.querySelector('#rb-login-back'),title=dialog.querySelector('#rb-login-title'),description=dialog.querySelector('#rb-login-description');
 const views={home:['Connect to Roblox','Choose how you want to sign in.'],roblox:['Log in with Roblox','Your account. Your games.'],token:['Enter Roblox token','Connect securely with your own session token.'],nova:['Nova Roblox account','An account reserved for your Nova profile.']};
 function show(view){
  for(const panel of dialog.querySelectorAll('[data-login-panel]'))panel.hidden=panel.dataset.loginPanel!==view;
  back.hidden=view==='home';title.textContent=views[view][0];description.textContent=views[view][1];dialog.querySelector('#rb-login-status').textContent='';
  const panel=dialog.querySelector('[data-login-panel="'+view+'"]');
  if(!matchMedia('(prefers-reduced-motion:reduce)').matches&&!document.documentElement.classList.contains('rb-low-effects'))panel.animate([{opacity:0,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'});
  (view==='home'?dialog.querySelector('[data-login-view]'):back).focus({preventScroll:true});
 }
 for(const button of dialog.querySelectorAll('[data-login-view]'))button.addEventListener('click',()=>show(button.dataset.loginView));
 back.onclick=()=>show('home');dialog.addEventListener('close',()=>show('home'));
 return {show};
}
