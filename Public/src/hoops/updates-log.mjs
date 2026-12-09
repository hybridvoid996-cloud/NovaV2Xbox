// Nova Hoops update log: the Updates tab in the main menu, newest first. The tab gets a "NEW" badge until you
// open it after an update. To add an update, put a new entry at the top of UPDATES with a new id.
export const UPDATES=[
 {id:'2026-12-08e',date:'Dec 8, 2026',title:'Smoother games',tag:'Performance',items:[
  'Only one effect plays per basket, and effects never pile on top of each other. Big lag fix when lots of people score.',
  'Equip one effect of each type (basket, dunk, game winner). Picking a new one swaps out the old one.',
  'Play with bots on 2v2 to 5v5 courts now waits 3 seconds so friends can still jump in. Bots only fill the empty spots.',
  'Fixed teammates showing up twice in team games.',
  'Fixed players staying where they scored instead of going back for check ball.']},
 {id:'2026-12-08d',date:'Dec 8, 2026',title:'Now Playing',tag:'New',items:[
  'Playing a song in Nova Music? It floats above your head in the colors of the album cover, with a spinning record and EQ bars. Everyone in the park sees it.',
  'Turn it off any time in Settings → Show my music.']},
 {id:'2026-12-08c',date:'Dec 8, 2026',title:'Black Rackstar and private codes',tag:'New',items:[
  'New owner effect: Black Rackstar. Red beam, lightning, a red eclipse and heavy bass on the drop.',
  'Hosting a private game now shows your game code in the corner of the screen. Click it to copy.']},
 {id:'2026-12-08b',date:'Dec 8, 2026',title:'Two computers, faster effects',tag:'Fix',items:[
  'Signed in on two computers with the same account? You now show up as two players and can see each other.',
  'Effects for other players show up faster, and get lighter when the game is busy.']},
 {id:'2026-12-08a',date:'Dec 8, 2026',title:'Servers, private games and Potato graphics',tag:'Big update',items:[
  'Servers & private games: join Server 1 (up to 15 players), or host a private game and share its 5-letter code.',
  'Works on school Wi-Fi when you are signed in to Nova.',
  'New Potato graphics, plus Resolution, Shadows, FPS limit and Moving billboards in Settings to cut lag.',
  'Bundle signs around the park and a bundle shortcut on the main menu.']},
 {id:'2026-12-07',date:'Dec 7, 2026',title:'Streaks and trading',tag:'New',items:[
  'Win 3 games in a row to get a streak badge over your head.',
  'Walk up to a player and press T to trade effects.',
  'Lighter effects on slower computers.']},
 {id:'2026-12-06',date:'Dec 6, 2026',title:'Smoother park',tag:'Performance',items:[
  'Smoother mouse look.',
  'New Render distance and Battery saver settings.',
  'The park draws far fewer pieces each frame, so it runs faster everywhere.']}];

const KEY='nova_hoops_seen_update';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const seen=()=>{try{return localStorage.getItem(KEY)||''}catch{return ''}};
const markSeen=()=>{try{localStorage.setItem(KEY,UPDATES[0].id)}catch{}};

// fills the Updates panel and puts the NEW badge on its tab until it's opened
export function initUpdates(){const box=document.getElementById('hm-updates'),tab=document.querySelector('.hm-nav button[data-tab="updates"]');if(!box)return;
 // an X (and Esc) to close the log and go back to Play
 const panel=box.closest('.hm-panel'),back=()=>document.querySelector('.hm-nav button[data-tab="play"]')?.click();
 if(panel&&!panel.querySelector('.up-x')){const x=el('button','up-x','✕');x.type='button';x.title='Close (Esc)';x.setAttribute('aria-label','Close updates');x.onclick=back;panel.prepend(x);
  const go=el('button','hm-cta up-play','Back to Play');go.type='button';go.onclick=back;panel.append(go);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden&&panel.offsetParent!==null&&panel.getClientRects().length){e.stopPropagation();back()}},true)}
 const fresh=UPDATES[0]&&seen()!==UPDATES[0].id,last=seen(),lastIdx=UPDATES.findIndex(u=>u.id===last);
 box.replaceChildren(...UPDATES.map((u,i)=>{const a=el('article','up-entry');if(fresh&&(lastIdx<0?i===0:i<lastIdx))a.classList.add('is-new');
  const h=el('header','up-head');h.append(el('span','up-tag',u.tag),el('h3',null,u.title),el('time',null,u.date));
  const ul=el('ul','up-list');for(const it of u.items)ul.append(el('li',null,it));a.append(h,ul);return a}));
 if(tab&&fresh){const b=el('span','up-badge','NEW');tab.append(b);tab.addEventListener('click',()=>{markSeen();b.remove();setTimeout(()=>box.querySelectorAll('.is-new').forEach(e=>e.classList.add('was-new')),1500)},{once:true})}}
