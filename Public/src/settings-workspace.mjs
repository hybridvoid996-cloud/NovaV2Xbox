const check='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m6 12 4 4 8-8"/></svg>';
const chevron='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
let activePopup;
function closePopup(){if(!activePopup)return;activePopup.menu.hidden=true;activePopup.trigger.setAttribute('aria-expanded','false');activePopup=null}
function selectControl(select){
 if(select.closest('.ns-select'))return;
 const wrapper=document.createElement('div');wrapper.className='ns-select';select.before(wrapper);wrapper.append(select);
 select.classList.add('ns-native-select');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
 const trigger=document.createElement('button');trigger.type='button';trigger.className='ns-select-trigger';trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
 const label=select.getAttribute('aria-label')||[...(select.labels||[])].map(label=>[...label.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' ').trim()).join(' ')||'Choose an option';trigger.setAttribute('aria-label',label);
 const selected=document.createElement('span');trigger.append(selected);trigger.insertAdjacentHTML('beforeend',chevron);
 const menu=document.createElement('div');menu.className='ns-select-menu';menu.setAttribute('role','listbox');menu.setAttribute('aria-label',label);menu.hidden=true;
 const paint=()=>{selected.textContent=select.selectedOptions[0]?.textContent||'Choose an option';trigger.disabled=select.disabled;[...menu.children].forEach(option=>option.setAttribute('aria-selected',String(option.dataset.value===select.value)))};
 for(const option of select.options){const button=document.createElement('button');button.type='button';button.setAttribute('role','option');button.dataset.value=option.value;button.disabled=option.disabled;const text=document.createElement('span');text.textContent=option.textContent;button.append(text);button.insertAdjacentHTML('beforeend',check);button.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('input',{bubbles:true}));select.dispatchEvent(new Event('change',{bubbles:true}));paint();closePopup();trigger.focus()};menu.append(button)}
 trigger.onclick=()=>{const open=menu.hidden;closePopup();if(open){menu.hidden=false;trigger.setAttribute('aria-expanded','true');activePopup={menu,trigger};menu.scrollIntoView({block:'nearest'});(menu.querySelector('[aria-selected=true]')||menu.querySelector('button:not(:disabled)'))?.focus()}};
 menu.onkeydown=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closePopup();trigger.focus()}if(['ArrowDown','ArrowUp','Home','End'].includes(event.key)){event.preventDefault();const options=[...menu.querySelectorAll('button:not(:disabled)')],index=options.indexOf(document.activeElement);const next=event.key==='Home'?0:event.key==='End'?options.length-1:(index+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;options[next]?.focus()}};
 trigger.onkeydown=event=>{if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();trigger.click()}};
 select.addEventListener('change',paint);select.addEventListener('input',paint);wrapper.append(trigger,menu);wrapper.paint=paint;paint();
}
function profileLayout(host){
 const editor=host.querySelector('.profile-editor');if(!editor||editor.dataset.designed)return;editor.dataset.designed='true';
 const form=editor.querySelector('.card-pad'),banner=editor.querySelector('.profile-banner');
 const name=host.querySelector('#profile-name')?.closest('.field'),bio=host.querySelector('#profile-bio')?.closest('.field'),url=host.querySelector('#photo-url')?.closest('.field');
 if(!form||!banner||!name||!bio||!url)return;
 const identity=document.createElement('div');identity.className='ns-profile-identity';identity.innerHTML='<h2>Public profile</h2><p>Your name and bio across Nova.</p>';identity.append(name,bio);
 const photo=document.createElement('div');photo.className='ns-profile-photo';photo.innerHTML='<h2>Profile picture</h2><p>Choose an image, GIF, or use your initial.</p>';
 const actions=form.querySelector('.actions'),file=form.querySelector('#photo-file'),hint=form.querySelector('.hint'),save=form.querySelector('.actions:last-child');
 if(actions)photo.append(actions);if(file)photo.append(file);photo.append(url);if(hint)photo.append(hint);
 for(const extra of form.querySelectorAll('.field'))identity.append(extra);
 const columns=document.createElement('div');columns.className='ns-profile-columns';columns.append(identity,photo);form.replaceChildren(columns);if(save){save.classList.add('ns-save-bar');form.append(save)}
}
function appearanceLayout(host){
 if(host.querySelector('.ns-appearance-tabs'))return;
 const cards=[...host.querySelectorAll(':scope>.card')];if(cards.length!==3)return;
 const tabs=document.createElement('div');tabs.className='ns-appearance-tabs';tabs.setAttribute('aria-label','Background types');
 ['Wallpapers','Color palettes','Custom gradient'].forEach((name,i)=>{const button=document.createElement('button');button.type='button';button.textContent=name;button.setAttribute('aria-pressed',String(i===0));button.onclick=()=>{cards.forEach((card,n)=>card.hidden=n!==i);[...tabs.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));closePopup()};tabs.append(button);cards[i].hidden=i!==0});host.prepend(tabs);
 const wallpapers=host.querySelector('#wallpapers');if(wallpapers){const search=document.createElement('input');search.type='search';search.className='ns-gallery-search';search.placeholder='Find a wallpaper…';search.setAttribute('aria-label','Find a wallpaper');search.oninput=()=>{for(const button of wallpapers.children)button.hidden=!button.textContent.toLowerCase().includes(search.value.toLowerCase())};wallpapers.before(search)}
}
export function installSettingsDesign(host){
 document.body.classList.add('settings-redesign');
 // Keep the existing navigation and preference handlers; move their actual
 // controls into a compact toolbar instead of creating a second navigation.
 const sidebar=document.querySelector('.settings-side'),header=document.querySelector('main>header');
 if(sidebar&&header&&!document.querySelector('.ns-simple-toolbar')){
  const toolbar=document.createElement('div');toolbar.className='ns-simple-toolbar';
  const categories=sidebar.querySelector('nav'),search=sidebar.querySelector('.settings-search'),results=sidebar.querySelector('.ns-search-results');
  if(categories)toolbar.append(categories);
  const searchBox=document.createElement('div');searchBox.className='ns-simple-search';if(search)searchBox.append(search);if(results)searchBox.append(results);toolbar.append(searchBox);header.after(toolbar);
 }
 function enhance(){
  const section=document.body.dataset.settingsSection;
  const collectionMessage=section==='cosmetics'&&host.querySelector(':scope>p.muted');
  const collectionError=collectionMessage&&/unavailable|could not|couldn.t|failed|error|sign in/i.test(collectionMessage.textContent)?collectionMessage:null;
  if(collectionError){const panel=document.createElement('div');panel.className='ns-error-panel';panel.setAttribute('role','status');const title=document.createElement('h2');title.textContent='Couldn’t load your collection';const note=document.createElement('p');note.textContent=collectionError.textContent;const retry=document.createElement('button');retry.className='btn';retry.type='button';retry.textContent='Try again';retry.onclick=()=>dispatchEvent(new Event('nova-settings-retry'));panel.append(title,note,retry);host.replaceChildren(panel)}
  const intro=host.querySelector(':scope>p.description');if(intro)intro.remove();
  for(const title of host.querySelectorAll('.card-title')){const text=title.textContent;if(text&&text===text.toUpperCase())title.textContent=text.charAt(0)+text.slice(1).toLowerCase()}
  if(section==='profile')profileLayout(host);if(section==='appearance')appearanceLayout(host);
  for(const select of host.querySelectorAll('select'))selectControl(select);
  for(const range of host.querySelectorAll('input[type=range]')){if(range.dataset.nsRange)continue;range.dataset.nsRange='true';const paint=()=>range.style.setProperty('--range-fill',((Number(range.value)-Number(range.min||0))/(Number(range.max||100)-Number(range.min||0))*100)+'%');range.addEventListener('input',paint);range.addEventListener('ns-paint',paint);paint()}
  for(const input of host.querySelectorAll('input[type=checkbox]')){if(!input.hasAttribute('role'))input.setAttribute('role','switch')}
 }
 let pending=false;const observer=new MutationObserver(()=>{if(pending)return;pending=true;queueMicrotask(()=>{pending=false;enhance()})});observer.observe(host,{childList:true,subtree:true});
 const paintWallpapers=()=>{const selected=localStorage.getItem('nova_grad')?'':localStorage.getItem('nova_wallpaper');for(const tile of host.querySelectorAll('[data-wallpaper-src]'))tile.setAttribute('aria-pressed',String(tile.dataset.wallpaperSrc===selected))};
 document.addEventListener('click',event=>{if(activePopup&&!event.target.closest('.ns-select'))closePopup();queueMicrotask(()=>{host.querySelectorAll('.ns-select').forEach(wrapper=>wrapper.paint?.());host.querySelectorAll('input[type=range]').forEach(range=>range.dispatchEvent(new Event('ns-paint')));paintWallpapers()})});
 document.addEventListener('keydown',event=>{if(event.key==='Escape'&&activePopup){event.preventDefault();event.stopImmediatePropagation();const trigger=activePopup.trigger;closePopup();trigger.focus()}},true);
 document.addEventListener('focusin',event=>{if(activePopup&&!event.target.closest('.ns-select'))closePopup()});
 addEventListener('nova-settings-section',()=>{closePopup();enhance()});enhance();
}
