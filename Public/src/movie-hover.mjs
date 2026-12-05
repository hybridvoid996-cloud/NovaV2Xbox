export function mountMovieHover({host,request}){
 const cache=new Map();let active=null,timer,frame;
 const reduced=()=>localStorage.getItem('nova_reduce_motion')==='true'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 function hide(){clearTimeout(timer);cancelAnimationFrame(frame);if(active){active.style.removeProperty('--card-x');active.style.removeProperty('--card-y');active.classList.remove('is-previewing')}active=null}
 function meta(item){return [item.year,item.rating?'★ '+Number(item.rating).toFixed(1):'',item.type==='anime'?'Anime':item.type==='tv'?'Series':item.runtime?Math.floor(item.runtime/60)+'h '+item.runtime%60+'m':'Film',...(item.genres||[]).map(g=>typeof g==='string'?g:g.name).filter(Boolean).slice(0,2)].filter(Boolean)}
 return {hide,attach(card,item){
  const picture=card.querySelector('.cinema-card-image');if(!picture)return;
  const peek=document.createElement('span');peek.className='nova-card-peek';peek.setAttribute('aria-hidden','true');
  const paint=data=>{peek.replaceChildren();for(const text of meta(data)){const chip=document.createElement('span');chip.textContent=text;peek.append(chip)}};paint(item);picture.append(peek);
  const overlay=card.querySelector('.cinema-card-overlay');if(overlay){overlay.setAttribute('aria-hidden','true');overlay.querySelector('small')?.remove();overlay.querySelector('strong')?.remove();}
  async function enrich(){const key=[item.type,item.id,item.metadataSource||''].join(':');let pending=cache.get(key);if(!pending){pending=request('/api/movies?op=details&type='+encodeURIComponent(item.type)+'&id='+encodeURIComponent(item.id)+(item.metadataSource==='achcroma'?'&source=achcroma':'')).then(async r=>{if(!r.ok)throw Error('Unavailable');return r.json()}).catch(()=>null);cache.set(key,pending);if(cache.size>100)cache.delete(cache.keys().next().value)}const data=await pending;if(data&&card.isConnected)paint({...item,...data})}
  const enter=()=>{hide();active=card;card.classList.add('is-previewing');timer=setTimeout(enrich,450)};
  card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')enter()});
  card.addEventListener('pointermove',e=>{if(active!==card||reduced()||e.pointerType!=='mouse')return;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const r=picture.getBoundingClientRect();card.style.setProperty('--card-x',String(Math.max(-.5,Math.min(.5,(e.clientX-r.left)/r.width-.5))));card.style.setProperty('--card-y',String(Math.max(-.5,Math.min(.5,(e.clientY-r.top)/r.height-.5))))})});
  card.addEventListener('pointerleave',()=>{if(active===card)hide()});card.addEventListener('focus',enter);card.addEventListener('blur',()=>{if(active===card)hide()});
 }};
}
