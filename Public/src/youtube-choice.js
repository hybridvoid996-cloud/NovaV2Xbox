(()=>{
 let dialog;
 window.chooseNovaYouTube=({onNova,onOriginal})=>{
  if(dialog?.open){dialog.focus();return}
  dialog=document.createElement('dialog');dialog.className='youtube-choice';
  dialog.innerHTML='<button class="youtube-choice-close" aria-label="Close">×</button><span class="youtube-choice-logo" aria-hidden="true"><svg viewBox="0 0 32 24"><rect width="32" height="24" rx="7" fill="#ff0033"/><path d="m13 6 10 6-10 6Z" fill="white"/></svg></span><h2>How would you like to watch?</h2><p>Choose your YouTube experience.</p><div class="youtube-choice-options"><button data-choice="nova"><strong>Nova YouTube</strong><span>Nova’s player, your saved videos and watch history.</span><small>Continue with Nova</small></button><button data-choice="original"><strong>Original YouTube</strong><span>Open the existing YouTube app through Nova.</span><small>Use the original app</small></button></div>';
  dialog.querySelector('.youtube-choice-close').onclick=()=>dialog.close();
  dialog.querySelector('[data-choice=nova]').onclick=()=>{dialog.close();onNova()};
  dialog.querySelector('[data-choice=original]').onclick=()=>{dialog.close();onOriginal()};
  dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
  dialog.addEventListener('close',()=>{dialog.remove();dialog=null},{once:true});
  document.body.append(dialog);dialog.showModal();
 };
})();
