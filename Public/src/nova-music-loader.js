// Nova Music opening screen, styled for whichever skin you use (Spotify or Apple Music).
// Logos are built in (no extra download that a school filter can block). The soft album wall behind
// it uses only covers you already played (max 12, cached in this browser); a cover that fails to load
// just becomes a tinted tile. The AI workspace reuses the older .nml styles, so this design lives
// under .nml-v3 and its own nml3-* classes.
(()=>{
 const SPOTIFY='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#1ed760"/><path d="M6.3 8.9c3.9-1.2 8-.9 11.5 1.1M7 12c3.3-1 6.7-.7 9.6.9M7.8 14.9c2.6-.7 5.2-.5 7.6.7" stroke="#0b0b0b" stroke-width="1.7" fill="none" stroke-linecap="round"/></svg>';
 const APPLE='<svg viewBox="0 0 361 361" aria-hidden="true"><defs><linearGradient id="nml3AppleGrad" gradientUnits="userSpaceOnUse" x1="180" y1="358.6" x2="180" y2="7.76"><stop offset="0" stop-color="#FA233B"/><stop offset="1" stop-color="#FB5C74"/></linearGradient></defs><path fill="url(#nml3AppleGrad)" d="M360,112.61c0-4.3,0-8.6-0.02-12.9c-0.02-3.62-0.06-7.24-0.16-10.86c-0.21-7.89-0.68-15.84-2.08-23.64c-1.42-7.92-3.75-15.29-7.41-22.49c-3.6-7.07-8.3-13.53-13.91-19.14c-5.61-5.61-12.08-10.31-19.15-13.91c-7.19-3.66-14.56-5.98-22.47-7.41c-7.8-1.4-15.76-1.87-23.65-2.08c-3.62-0.1-7.24-0.14-10.86-0.16C255.99,0,251.69,0,247.39,0H112.61c-4.3,0-8.6,0-12.9,0.02c-3.62,0.02-7.24,0.06-10.86,0.16C80.96,0.4,73,0.86,65.2,2.27c-7.92,1.42-15.28,3.75-22.47,7.41c-7.07,3.6-13.54,8.3-19.15,13.91c-5.61,5.61-10.31,12.07-13.91,19.14c-3.66,7.2-5.99,14.57-7.41,22.49c-1.4,7.8-1.87,15.76-2.08,23.64c-0.1,3.62-0.14,7.24-0.16,10.86C0,104.01,0,108.31,0,112.61v134.77c0,4.3,0,8.6,0.02,12.9c0.02,3.62,0.06,7.24,0.16,10.86c0.21,7.89,0.68,15.84,2.08,23.64c1.42,7.92,3.75,15.29,7.41,22.49c3.6,7.07,8.3,13.53,13.91,19.14c5.61,5.61,12.08,10.31,19.15,13.91c7.19,3.66,14.56,5.98,22.47,7.41c7.8,1.4,15.76,1.87,23.65,2.08c3.62,0.1,7.24,0.14,10.86,0.16c4.3,0.03,8.6,0.02,12.9,0.02h134.77c4.3,0,8.6,0,12.9-0.02c3.62-0.02,7.24-0.06,10.86-0.16c7.89-0.21,15.85-0.68,23.65-2.08c7.92-1.42,15.28-3.75,22.47-7.41c7.07-3.6,13.54-8.3,19.15-13.91c5.61-5.61,10.31-12.07,13.91-19.14c3.66-7.2,5.99-14.57,7.41-22.49c1.4-7.8,1.87-15.76,2.08-23.64c0.1-3.62,0.14-7.24,0.16-10.86c0.03-4.3,0.02-8.6,0.02-12.9V112.61z"/><path fill="#fff" d="M254.5,55c-0.87,0.08-8.6,1.45-9.53,1.64l-107,21.59l-0.04,0.01c-2.79,0.59-4.98,1.58-6.67,3c-2.04,1.71-3.17,4.13-3.6,6.95c-0.09,0.6-0.24,1.82-0.24,3.62c0,0,0,109.32,0,133.92c0,3.13-0.25,6.17-2.37,8.76c-2.12,2.59-4.74,3.37-7.81,3.99c-2.33,0.47-4.66,0.94-6.99,1.41c-8.84,1.78-14.59,2.99-19.8,5.01c-4.98,1.93-8.71,4.39-11.68,7.51c-5.89,6.17-8.28,14.54-7.46,22.38c0.7,6.69,3.71,13.09,8.88,17.82c3.49,3.2,7.85,5.63,12.99,6.66c5.33,1.07,11.01,0.7,19.31-0.98c4.42-0.89,8.56-2.28,12.5-4.61c3.9-2.3,7.24-5.37,9.85-9.11c2.62-3.75,4.31-7.92,5.24-12.35c0.96-4.57,1.19-8.7,1.19-13.26l0-116.15c0-6.22,1.76-7.86,6.78-9.08c0,0,88.94-17.94,93.09-18.75c5.79-1.11,8.52,0.54,8.52,6.61l0,79.29c0,3.14-0.03,6.32-2.17,8.92c-2.12,2.59-4.74,3.37-7.81,3.99c-2.33,0.47-4.66,0.94-6.99,1.41c-8.84,1.78-14.59,2.99-19.8,5.01c-4.98,1.93-8.71,4.39-11.68,7.51c-5.89,6.17-8.49,14.54-7.67,22.38c0.7,6.69,3.92,13.09,9.09,17.82c3.49,3.2,7.85,5.56,12.99,6.6c5.33,1.07,11.01,0.69,19.31-0.98c4.42-0.89,8.56-2.22,12.5-4.55c3.9-2.3,7.24-5.37,9.85-9.11c2.62-3.75,4.31-7.92,5.24-12.35c0.96-4.57,1-8.7,1-13.26V64.46C263.54,58.3,260.29,54.5,254.5,55z"/></svg>';
 const STEPS={spotify:['Loading your library','Getting your playlists','Lining up your queue','Almost ready'],apple:['Loading your library','Syncing your playlists','Getting your albums ready','Almost ready']};
 const tiles=n=>Array.from({length:n},(_,i)=>'<i style="--i:'+i+'"></i>').join('');
 const INNER='<div class="nml3-wall" aria-hidden="true"></div><div class="nml3-glow" aria-hidden="true"></div>'
  +'<div class="nml3-skel" aria-hidden="true"><div class="nml3-side"><b></b><b></b><b></b><b></b><b></b></div><div class="nml3-main"><b class="nml3-title"></b><div class="nml3-row">'+tiles(6)+'</div><b class="nml3-title short"></b><div class="nml3-row">'+tiles(6)+'</div></div></div>'
  +'<div class="nml3-center"><div class="nml3-mark" aria-hidden="true"><span class="nml3-pulse"></span><span class="nml3-pulse two"></span><span class="nml3-logo"></span></div>'
  +'<div class="nml3-copy"><strong class="nml3-name">Music</strong><span class="nml3-step">Loading your library</span></div>'
  +'<div class="nml3-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'
  +'<div class="nml3-spin" aria-hidden="true">'+tiles(12)+'</div></div>'
  +'<div class="nml3-progress" aria-hidden="true"><i></i></div>';
 const MARKUP='<div class="nmc-boot-intro nml nml-v3" role="status" aria-label="Opening music">'+INNER+'</div>';
 function covers(){const list=[];const add=t=>{const src=t?.thumb||t?.art;if(list.length<12&&typeof src==='string'&&src.length<2000&&/^(https:\/\/|\/(?!\/))/.test(src)&&!list.includes(src)&&!src.includes('Nova12.png'))list.push(src)};
  try{JSON.parse(localStorage.getItem('nova_music_recent')||'[]').slice(0,24).forEach(add);const cache=JSON.parse(localStorage.getItem('nova_music_library_cache')||'null');Object.values(cache?.liked||{}).slice(0,12).forEach(add)}catch{}
  return list}
 function start(root){if(!root||root.dataset.nmlStarted)return;root.dataset.nmlStarted='1';
  let skin='spotify';try{skin=localStorage.getItem('nova_music_skin')==='apple'?'apple':'spotify'}catch{}
  document.documentElement.dataset.musicSkin=skin;
  // Older pages ship the previous loader markup: swap in the new design.
  if(!root.classList.contains('nml-v3')){root.classList.add('nml-v3');root.innerHTML=INNER}
  root.dataset.brand=skin;
  const name=skin==='apple'?'Apple Music':'Spotify';
  root.setAttribute('aria-label','Opening '+name);
  root.querySelector('.nml3-logo').innerHTML=skin==='apple'?APPLE:SPOTIFY;
  root.querySelector('.nml3-name').textContent=name;
  // Your recent album covers, softly drifting behind everything.
  const wall=root.querySelector('.nml3-wall'),art=covers();
  if(art.length)for(let i=0;i<12;i++){const tile=document.createElement('div');tile.className='nml3-album';tile.style.setProperty('--i',i);
   const img=new Image();img.alt='';img.decoding='async';img.fetchPriority='low';img.width=160;img.height=160;img.referrerPolicy='no-referrer';
   img.onload=()=>tile.classList.add('loaded');img.onerror=()=>img.remove();img.src=art[i%art.length];tile.append(img);wall.append(tile)}
  else root.classList.add('nml3-no-art');
  const steps=STEPS[skin],step=root.querySelector('.nml3-step');step.textContent=steps[0];
  let n=0;const timer=setInterval(()=>{if(!root.isConnected||root.classList.contains('is-ready')){clearInterval(timer);return}
   n=Math.min(n+1,steps.length-1);step.classList.add('swap');setTimeout(()=>{step.textContent=steps[n];step.classList.remove('swap')},220);if(n===steps.length-1)clearInterval(timer)},1500);
  requestAnimationFrame(()=>root.classList.add('in'));
 }
 window.NovaMusicLoader={markup:MARKUP,start,mount(host){host.innerHTML=MARKUP;start(host.querySelector('.nml'))}};
 document.querySelectorAll('.nml.nmc-boot-intro').forEach(el=>{if(!el.classList.contains('ai-theme-splash'))start(el)});
})();
