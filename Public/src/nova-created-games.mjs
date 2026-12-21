// "Nova Created Games": games built by Nova itself. They open directly as Nova
// pages (no proxy, no third-party game file) and are shown as icons at the top of Games.
export const NOVA_CREATED_GAMES=[
 {id:'nova-royale',page:'stride',name:'Nova Royale',art:'/stride/cover.webp',fresh:true,beta:true,
 tagline:'Duel in 1v1, drop into The Pit or practice in a private Playground.',tags:['Multiplayer','3D','Building'],accent:'#16c6ff'},
 {id:'nova-battleground',page:'battleground',name:'Nova BattleGround',art:'/Img/games/nova-battleground.jpg?v=1',
  tagline:'Online arena fighter: you join the server by yourself. Land combos, awaken and knock out real players.',
  tags:['Fighting','Play online','Multiplayer','3D'],reward:'10,000 coins per verified player KO',accent:'#8a4dff'},
 {id:'nova-hoops',page:'hoops',name:'Nova Hoops',art:'/Img/games/nova-hoops-online.jpg?v=2',
  tagline:'Online streetball park: walk up to a court, run 1v1 to 5v5 with real players or bots, and show off effects, auras and dunks.',
  tags:['Basketball','Play online','1v1 to 5v5','3D'],reward:'40,000+ coins per eligible win',accent:'#ff7a2f'},
 {id:'nova-flip',page:'novaflip',name:'Nova Flip',art:'content/covers/nova-flip.svg?v=2',
  tagline:'Match colors, stack draws, swap hands and call UNO! before anyone catches you.',
  tags:['Card game','2–6 players','Play online'],reward:'Win 60,000 Nova Coins',accent:'#ff4b6e'},
 {id:'nova-weed',page:'novaweed',name:'Nova Weed',art:'content/covers/nova-weed.svg?v=2',
  tagline:'Update: multiplayer with friends. Host a session, invite up to 3 friends and grow, mix and sell across Nova City together.',
  tags:['Multiplayer','Play with friends','3D first-person'],reward:'New: online with friends',accent:'#5dff8a'}
];

let styled=false;
function style(){if(styled)return;styled=true;const l=document.createElement('link');l.rel='stylesheet';l.href='/src/nova-created-games.css?v=2';document.head.append(l)}
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n};
const STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5 14.6 9.4 21.5 12l-6.9 2.6L12 21.5l-2.6-6.9L2.5 12l6.9-2.6Z"/></svg>';
const compact=new Intl.NumberFormat(undefined,{notation:'compact',maximumFractionDigits:1});

// Glass "players" pill shown on the top right of a game's image.
export function playsBadge(plays){
 style();
 const b=el('span','nova-plays');b.title=plays.toLocaleString()+(plays===1?' play':' plays');b.setAttribute('aria-label',b.title);
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7Z"/></svg>';
 b.append(el('b',null,compact.format(plays)));
 return b;
}

// Returns the Nova Created label + icon tiles to place at the top of the Games grid, or null when nothing matches.
export function novaCreatedSection({query='',counts={},onLaunch}={}){
 const q=query.trim().toLowerCase();
 const games=NOVA_CREATED_GAMES.filter(g=>!q||g.name.toLowerCase().includes(q)||g.tags.some(t=>t.toLowerCase().includes(q)));
 if(!games.length)return null;
 style();
 const frag=document.createDocumentFragment(),label=el('h2','main-library-section-label nova-created-label');
 label.innerHTML=STAR;label.append(document.createTextNode('Nova Created Games'),el('small',null,'Made by Nova · no proxy'));
 frag.append(label);
 for(const g of games){
  const card=el('article','main-library-card nova-created-tile');card.style.setProperty('--accent',g.accent);
  const launch=el('button','main-library-launch'),img=el('img');launch.type='button';
  img.src=g.art;img.alt='';img.width=160;img.height=160;img.decoding='async';
  launch.title=g.name+' — '+g.tagline;launch.setAttribute('aria-label','Play '+g.name+', a Nova created game');
  launch.append(img,el('span',null,g.name));
  launch.onclick=()=>onLaunch?.(g,launch);
  const tag=el('span','nova-created-mark');tag.innerHTML=STAR;tag.append(document.createTextNode(g.beta?'NEW BETA':g.fresh?'NEW':'NOVA'));
  card.append(launch,tag);
  const plays=Number(counts[g.id])||0;if(plays>0)card.append(playsBadge(plays));
  frag.append(card);
 }
 return frag;
}
