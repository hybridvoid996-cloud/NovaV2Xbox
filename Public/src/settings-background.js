(()=>{
 const host=document.getElementById('bg'),video=document.getElementById('bg-video'),image=document.getElementById('bg-img');
 function motion(){if(video.hidden)return;if(document.hidden||localStorage.getItem('nova_reduce_motion')==='true'||localStorage.getItem('nova_performance_mode')==='true')video.pause();else video.play().catch(()=>{})}
 function sync(){
  if(window.NovaAmbientSync?.())return;
  let gradient;try{gradient=JSON.parse(localStorage.getItem('nova_grad')||'null')}catch{}
  if(gradient){video.pause();video.hidden=image.hidden=true;host.style.background=`linear-gradient(${gradient.dir},${gradient.c1},${gradient.c2},${gradient.c3})`;return}
  const raw=localStorage.getItem('nova_wallpaper_upload')||localStorage.getItem('nova_wallpaper')||'/backgrounds/blue-lake-minecraft.1920x1080.mp4';
  const src=window.NovaWallpaperSource?.(raw)||raw,isVideo=window.NovaWallpaperIsVideo?.(src)??(localStorage.getItem('nova_wallpaper_is_video')==='true'||/\.(mp4|webm)(?:[?#]|$)/i.test(src));
  host.style.background='';video.hidden=!isVideo;image.hidden=isVideo;const media=isVideo?video:image;
  if(media.getAttribute('src')!==src&&media.dataset.novaMotionSource!==src){if(isVideo)video.poster=window.NovaWallpaperPoster?.(src)||'';media.src=src}
  if(!isVideo){video.pause();video.removeAttribute('src')}motion();
 }
 window.NovaSettingsBackground={sync};sync();addEventListener('storage',sync);document.addEventListener('visibilitychange',motion);addEventListener('nova-motion-changed',motion);addEventListener('pagehide',()=>video.pause());
})();
