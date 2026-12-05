const commands = Object.freeze({
  heal:'sethealth 100', stamina:'setstaminareserve 100',
  speed1:'setmovespeed 1', speed15:'setmovespeed 1.5', speed2:'setmovespeed 2',
  jump1:'setjumpforce 1', jump15:'setjumpforce 1.5', jump2:'setjumpforce 2',
  morning:'settime 0800', noon:'settime 1200', evening:'settime 1800',
  reset:'reset'
});
export function ownerCommand(owner,action){
  if(owner!==true||typeof action!=='string')return null;
  if(Object.hasOwn(commands,action))return commands[action];
  if(/^(catalog|fly:on|fly:off|(?:cash|bank):(?:1000|10000|100000)|(?:teleport|bring|own|item):(?:0|[1-9]\d{0,3}))$/.test(action))return 'nova:'+action;
  return null;
}
export async function installOwnerTools({checkOwner,send,available=true,initiallyOpen=false,preview=false,isReady=()=>true,localSession=false}){
  // Published games use Nova's protected role. Local session tools never grant a Nova account role.
  localSession=localSession===true&&['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  let status={owner:false};if(!localSession){try{status=await checkOwner()}catch{status={owner:false}}}
  if(status?.owner!==true&&!localSession&&!preview)return;
  const root=document.createElement('aside');root.className='nova-owner-tools';
  const paths={home:'m3 10 9-7 9 7v10H3z M9 20v-7h6v7',player:'M20 21v-2a7 7 0 0 0-14 0v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',world:'M12 3v18M3 12h18 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 3c-6 5-6 13 0 18 6-5 6-13 0-18',money:'M3 6h18v13H3z M3 9h18 M15 15h3',people:'M16 21v-2a5 5 0 0 0-10 0v2 M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M18 4a4 4 0 0 1 0 8 M21 21v-2a5 5 0 0 0-3-4',properties:'M4 21V5l8-2v18M12 8h8v13 M7 8h2m-2 4h2m-2 4h2m6-4h2m-2 4h2M2 21h20',items:'m12 3 9 5-9 5-9-5z M3 8v10l9 5 9-5V8 M12 13v10',shops:'M3 10V5h18v5 M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0 M4 13v8h16v-8 M9 21v-6h6v6',arrow:'m9 6 6 6-6 6',fly:'m3 11 18-8-8 18-2-8z M11 13l10-10',check:'m5 12 4 4L19 6',close:'m6 6 12 12M18 6 6 18'};
  const icon=name=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.items}"/></svg>`;
  const pages=[['home','Home'],['player','Player'],['world','Teleport & time'],['money','Money'],['people','People'],['properties','Properties'],['items','Items'],['shops','Stores']];
  const action=(id,title,description='',glyph='arrow')=>`<button class="nova-mod-action" data-action="${id}"><span class="nova-mod-action-icon">${icon(glyph)}</span><span><strong>${title}</strong>${description?`<small>${description}</small>`:''}</span>${icon('arrow')}</button>`;
  root.innerHTML=`<button class="nova-owner-launch" aria-expanded="false" aria-controls="nova-owner-panel" aria-label="Open owner mod menu">${icon('player')}<span>Mod menu</span><kbd>F2</kbd></button><section id="nova-owner-panel" hidden aria-label="Owner mod menu"><header><div class="nova-mod-brand"><span class="nova-mod-mark">N</span><div><small>NOVA / SCHEDULE I</small><h2>Mod menu</h2></div></div><button class="nova-owner-close" aria-label="Close owner mod menu">${icon('close')}</button></header><div class="nova-mod-shell"><nav aria-label="Mod menu sections">${pages.map(([id,label])=>`<button data-page="${id}" title="${label}" aria-label="${label}" aria-current="${id==='home'?'page':'false'}">${icon(id)}<span>${label}</span></button>`).join('')}<div class="nova-mod-nav-note"><i></i> Local session<br><span>F2 to return to your game</span></div></nav><main class="nova-mod-content"><div class="nova-mod-page-head"><div><small>SESSION TOOLS</small><h3 id="nova-mod-title">Home</h3></div><button class="nova-mod-refresh" aria-label="Refresh session lists">${icon('world')} Refresh</button></div><p class="nova-owner-note">Changes affect your current save. The game keeps running.</p><div data-view="home"><div class="nova-mod-welcome"><span>SESSION OVERVIEW</span><h4>Quick controls</h4><p>Choose a section below or use the sidebar.</p></div><div class="nova-mod-shortcuts">${[['player','Player','Health, movement & flight'],['world','Go somewhere','Locations & time of day'],['items','Your inventory','Browse available items'],['people','People nearby','Bring a character to you']].map(([id,title,note])=>`<button data-go="${id}">${icon(id)}<strong>${title}</strong><span>${note}</span>${icon('arrow')}</button>`).join('')}</div></div><div data-view="player" hidden><div class="nova-mod-grid">${action('heal','Restore health','Return to full health','player')}${action('stamina','Restore stamina','Refill your reserve','player')}</div><div class="nova-owner-row"><label for="nova-speed">Movement speed</label><select id="nova-speed"><option value="speed1">Normal · 1×</option><option value="speed15">1.5×</option><option value="speed2">2×</option></select></div><div class="nova-owner-row"><label for="nova-jump">Jump height</label><select id="nova-jump"><option value="jump1">Normal · 1×</option><option value="jump15">1.5×</option><option value="jump2">2×</option></select></div><div class="nova-mod-grid">${action('fly:on','Enable flight','WASD · Space up · Ctrl down · Shift faster','fly')}${action('fly:off','Land / stop flying','Stop near the ground','check')}</div>${action('reset','Reset movement','Normal speed, jump and flight off','player')}</div><div data-view="world" hidden><div class="nova-owner-row"><label for="nova-time">Time of day</label><select id="nova-time"><option value="">Choose time</option><option value="morning">Morning · 08:00</option><option value="noon">Noon · 12:00</option><option value="evening">Evening · 18:00</option></select></div><div class="nova-mod-list" data-catalog="places"></div></div><div data-view="money" hidden><h4 class="nova-mod-subtitle">Cash</h4><div class="nova-mod-grid">${[1000,10000,100000].map(n=>action('cash:'+n,'+$'+n.toLocaleString(),'Add to wallet','money')).join('')}</div><h4 class="nova-mod-subtitle">Online balance</h4><div class="nova-mod-grid">${[1000,10000,100000].map(n=>action('bank:'+n,'+$'+n.toLocaleString(),'Add to bank balance','money')).join('')}</div></div><div data-view="people" hidden><p class="nova-mod-hint">Bring an existing character to safe ground near you. Their schedule may move them again.</p><input class="nova-mod-search" data-filter="people" placeholder="Find a person…" aria-label="Find a person"><div class="nova-mod-list" data-catalog="people"></div></div><div data-view="properties" hidden><p class="nova-mod-hint">Claim a property without spending cash. This changes ownership in your save.</p><div class="nova-mod-list" data-catalog="properties"></div></div><div data-view="items" hidden><p class="nova-mod-hint">Add one item at a time. Items unavailable in this build are excluded.</p><input class="nova-mod-search" data-filter="items" placeholder="Find an item…" aria-label="Find an item"><div class="nova-mod-list" data-catalog="items"></div></div><div data-view="shops" hidden><p class="nova-mod-hint">Browse each store’s actual catalog and add items to your inventory.</p><input class="nova-mod-search" data-filter="shops" placeholder="Find a store or item…" aria-label="Find a store or item"><div class="nova-mod-list" data-catalog="shops"></div></div></main></div><footer><span class="nova-mod-status-dot"></span><span role="status" class="nova-owner-status">Load a save to use controls.</span><span class="nova-mod-escape">ESC <span>Close</span></span></footer></section>`;
  (document.querySelector('#unity-container')||document.body).append(root);
  const launch=root.querySelector('.nova-owner-launch'),panel=root.querySelector('section'),message=root.querySelector('[role=status]');
  const gameCanvas=document.querySelector('#unity-canvas');let relock=false;
  function toggle(open){
    if(open&&panel.hidden){
      relock=document.pointerLockElement===gameCanvas;

    }
    root.classList.toggle('is-open',open);panel.hidden=!open;launch.setAttribute('aria-expanded',String(open));if(available&&isReady()&&(status?.owner===true||localSession))Promise.resolve(send('SetMenu',open?'open':'close')).catch(()=>{message.textContent='Could not open the game controls.'});if(open){document.exitPointerLock?.();root.querySelector('.nova-owner-close').focus()}else{(gameCanvas||launch).focus();if(relock){relock=false;gameCanvas?.requestPointerLock?.()?.catch?.(()=>{})}}}
  launch.onclick=()=>toggle(panel.hidden);root.querySelector('.nova-owner-close').onclick=()=>toggle(false);
  root.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();toggle(false)}if(e.key==='Tab'&&!panel.hidden){const controls=[...panel.querySelectorAll('button:not(:disabled),select:not(:disabled),input:not(:disabled)')].filter(control=>control.getClientRects().length>0);const i=controls.indexOf(document.activeElement);if(e.shiftKey&&i===0){e.preventDefault();controls.at(-1).focus()}else if(!e.shiftKey&&i===controls.length-1){e.preventDefault();controls[0].focus()}}};
  launch.title='Owner tools · F2';
  window.addEventListener('keydown',event=>{
    if(!root.isConnected)return;
    if(event.key==='F2'||(event.key==='Escape'&&!panel.hidden)){
      event.preventDefault();event.stopImmediatePropagation();toggle(event.key==='Escape'?false:panel.hidden);
    }else if(!panel.hidden){
      if(event.key==='Tab'){event.preventDefault();const controls=[...panel.querySelectorAll('button:not(:disabled),select:not(:disabled),input:not(:disabled)')].filter(control=>control.getClientRects().length>0);const i=controls.indexOf(document.activeElement);controls[(i+(event.shiftKey?-1:1)+controls.length)%controls.length]?.focus()}
      event.stopImmediatePropagation();
    }
  },true);
  for(const type of ['pointerdown','pointermove','mousedown','mousemove','wheel'])window.addEventListener(type,event=>{if((event.target instanceof Node&&root.contains(event.target))||!panel.hidden)event.stopImmediatePropagation()},true);
  root.addEventListener('click',event=>{if(event.target===root)toggle(false);event.stopPropagation()});
  let busy=false,batching=false;
  async function run(action){
    if(!available||!isReady()||(status?.owner!==true&&!localSession))return;
    if(busy)return;busy=true;root.querySelectorAll('[data-action],select').forEach(control=>control.disabled=true);message.textContent='Checking access…';
    try{const verified=localSession?status:await checkOwner();const command=ownerCommand(verified?.owner===true||localSession,action);if(!command){toggle(false);root.remove();return}message.textContent='Applying…';const result=await send('ApplyCommand',command);if(action==='catalog'){catalog=result;renderCatalog();message.textContent='Session lists refreshed.'}else message.textContent='Applied to your game.';if(action==='fly:on'||action==='fly:off'||action==='reset'){const active=action==='fly:on';root.querySelector('[data-action="fly:on"]').setAttribute('aria-pressed',String(active));root.querySelector('[data-action="fly:off"]').setAttribute('aria-pressed',String(!active));if(active)message.textContent='Flight enabled. Close the menu to move.'}if(action.startsWith('own:')){const property=catalog?.properties?.find(p=>p.index===Number(action.split(':')[1]));if(property)property.owned=true}if(action==='reset'){root.querySelector('#nova-speed').value='speed1';root.querySelector('#nova-jump').value='jump1'}return true}
    catch(error){message.textContent=error?.message||'Could not verify access. Try again.';return false}finally{busy=false;root.querySelectorAll('[data-action],select').forEach(control=>control.disabled=!isReady());if(catalog)renderCatalog()}
  }
  root.addEventListener('click',event=>{const button=event.target.closest('[data-action]');if(!batching&&button&&!button.disabled)run(button.dataset.action)});
  let catalog=null,currentPage='home',catalogRequested=false;
  const uniqueItems=(items,byStore=false)=>{const seen=new Set();return items.filter(item=>{const key=(byStore?item.group+'|':'')+item.name;if(seen.has(key))return false;seen.add(key);return true})};
  const groups=()=>[...new Set((catalog?.items||[]).map(item=>item.group).filter(name=>name!=='Other items'))];
  root.addEventListener('click',async event=>{
    const button=event.target.closest('[data-shop]');if(!button||button.disabled||busy||batching)return;
    const group=groups()[Number(button.dataset.shop)];if(!group)return;
    batching=true;let count=0,stopped=false;
    try{for(const item of uniqueItems(catalog.items.filter(item=>item.group===group))){if(!await run('item:'+item.index)){stopped=true;break}count++}}
    finally{batching=false;renderCatalog();message.textContent=stopped?`Added ${count} items. Stopped: ${message.textContent}`:`Added one of each item from ${group} (${count}).`}
  });
  function showPage(id){currentPage=id;root.querySelectorAll('[data-view]').forEach(view=>view.hidden=view.dataset.view!==id);root.querySelectorAll('[data-page]').forEach(button=>button.setAttribute('aria-current',button.dataset.page===id?'page':'false'));root.querySelector('#nova-mod-title').textContent=pages.find(page=>page[0]===id)?.[1]||'Home';root.querySelector('main').scrollTop=0;}
  root.querySelectorAll('[data-page],[data-go]').forEach(button=>button.onclick=()=>showPage(button.dataset.page||button.dataset.go));
  root.querySelector('.nova-mod-refresh').onclick=()=>run('catalog');
  function renderCatalog(){
    for(const type of ['places','people','properties','items','shops']){
      const container=root.querySelector(`[data-catalog="${type}"]`);container.replaceChildren();
      const filter=root.querySelector(`[data-filter="${type}"]`)?.value.toLowerCase()||'';
      const raw=catalog?.[type==='shops'?'items':type]||[];
      const entries=(type==='items'||type==='shops'?uniqueItems(raw,type==='shops'):raw).filter(entry=>type!=='shops'||entry.group!=='Other items').filter(entry=>(entry.name+' '+(entry.group||'')).toLowerCase().includes(filter));
      let group='';
      for(const entry of entries){
        if(type==='shops'&&entry.group!==group){group=entry.group;const title=document.createElement('h4');title.className='nova-mod-subtitle';title.textContent=group;container.append(title);const all=document.createElement('button');all.className='nova-mod-refresh';all.dataset.shop=groups().indexOf(group);all.textContent='Add one of each';all.disabled=!isReady()||busy||batching;container.append(all)}
        const button=document.createElement('button');button.className='nova-mod-action';button.dataset.action=(type==='places'?'teleport':type==='people'?'bring':type==='properties'?'own':'item')+':'+entry.index;
        button.innerHTML=`<span class="nova-mod-action-icon">${icon(type==='places'?'world':type==='shops'?'shops':type)}</span><span><strong></strong><small></small></span><span class="nova-mod-row-verb"></span>`;
        button.querySelector('strong').textContent=entry.name;
        button.querySelector('small').textContent=type==='properties'?(entry.owned?'Already owned':'Claim property · $'+Number(entry.price).toLocaleString()):type==='shops'?'Store price · $'+Number(entry.price).toLocaleString():type==='items'?entry.group:type==='people'?'Move this character nearby':'Travel to this location';
        button.querySelector('.nova-mod-row-verb').textContent=type==='places'?'Go':type==='people'?'Bring here':type==='properties'?(entry.owned?'Owned':'Claim'):'Add';
        button.disabled=!isReady()||busy||batching||(type==='properties'&&entry.owned);container.append(button);
      }
      if(!entries.length){const empty=document.createElement('p');empty.className='nova-mod-empty';empty.textContent=catalog?'No matching entries in this session.':'Load a save, then refresh the session lists.';container.append(empty)}
    }
  }
  root.querySelectorAll('[data-filter]').forEach(input=>input.oninput=renderCatalog);
  renderCatalog();
  root.querySelectorAll('select').forEach(select=>select.onchange=()=>{if(select.value)run(select.value)});
  if(!available||(status?.owner!==true&&!localSession)){
    root.querySelectorAll('[data-action],select').forEach(control=>control.disabled=true);
    root.querySelector('.nova-owner-note').textContent=!available?'This restored build does not support owner commands. Your working game version has been kept intact.':'Sign in with your Nova owner account to use session controls.';
    message.textContent='Controls unavailable in this build.';
  }
  function updateReady(){
    if(!root.isConnected)return;
    if(!available||(status?.owner!==true&&!localSession))return;
    const ready=isReady();root.querySelectorAll('[data-action],select').forEach(control=>control.disabled=!ready);
    message.textContent=ready?'Ready for your session.':'Load a save to use controls.';
    if(ready&&initiallyOpen&&panel.hidden)toggle(true);
    if(ready&&!catalogRequested){catalogRequested=true;run('catalog')}
  }
  window.addEventListener('nova-owner-ready',updateReady);updateReady();
  if(initiallyOpen&&isReady())toggle(true);
  window.addEventListener('nova-owner-result',event=>{if(!String(event.detail).startsWith('NOVA_CATALOG:'))message.textContent=event.detail});
}
