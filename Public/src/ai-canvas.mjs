// The shell is independent of the chat engine: existing controls keep their handlers.
const $=id=>document.getElementById(id);
const svg=paths=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const icons={spark:svg('<path d="m12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7Z"/>'),history:svg('<path d="M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2"/>'),arrow:svg('<path d="m7 17 10-10M7 7h10v10"/>'),code:svg('<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>'),image:svg('<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m3 17 6-6 5 5 3-3 4 4M8 7h.01"/>'),screen:svg('<rect x="3" y="3" width="18" height="14" rx="3"/><path d="M8 21h8m-4-4v4m0-11V7m-3 3 3-3 3 3"/>'),coin:svg('<circle cx="12" cy="12" r="9"/><path d="m12 7 5 5-5 5-5-5Z"/>'),close:svg('<path d="m6 6 12 12M6 18 18 6"/>')};
document.body.classList.add('nova-canvas');
const rail=document.createElement('nav');rail.className='canvas-rail';rail.setAttribute('aria-label','Nova AI navigation');
const home=document.createElement('a');home.href='/home.html';home.className='canvas-home';home.setAttribute('aria-label','Back to Nova');home.title='Back to Nova';home.innerHTML=icons.spark;rail.append(home);
const railGroup=document.createElement('div');railGroup.className='canvas-rail-actions';
for(const [id,title]of [['new','New chat'],['search-chats','Search conversations'],['side-code','Code workspace'],['side-screen','Screen help']]){const b=$(id);if(!b)continue;b.setAttribute('aria-label',title);b.dataset.tip=title;b.title=title;railGroup.append(b)}rail.append(railGroup);document.body.append(rail);
const aside=document.querySelector('body>aside');aside.id='canvas-library';aside.setAttribute('aria-label','Conversation library');
const libraryClose=document.createElement('button');libraryClose.className='canvas-library-close';libraryClose.setAttribute('aria-label','Close conversation library');libraryClose.innerHTML=icons.close;aside.prepend(libraryClose);
const dim=document.createElement('button');dim.className='canvas-library-scrim';dim.setAttribute('aria-label','Close conversation library');dim.tabIndex=-1;document.body.append(dim);
const libraryToggle=document.createElement('button');libraryToggle.className='canvas-library-toggle';libraryToggle.type='button';libraryToggle.setAttribute('aria-label','Conversations');libraryToggle.setAttribute('aria-controls',aside.id);libraryToggle.innerHTML=icons.history+'<span>Conversations</span>';document.body.append(libraryToggle);
function library(open){document.body.classList.toggle('canvas-library-open',open);libraryToggle.setAttribute('aria-expanded',String(open));aside.inert=!open;aside.setAttribute('aria-hidden',String(!open));if(open)libraryClose.focus();else if(aside.contains(document.activeElement))libraryToggle.focus()}
libraryToggle.onclick=()=>library(!document.body.classList.contains('canvas-library-open'));libraryClose.onclick=dim.onclick=()=>library(false);library(false);
$('sidebar').onclick=()=>library(!document.body.classList.contains('canvas-library-open'));
const search=document.querySelector('.chat-history-search');aside.insertBefore(search,aside.querySelector('.history-label'));$('search-chats').onclick=()=>{library(true);search.hidden=false;search.focus()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('canvas-library-open'))library(false)});
aside.querySelector('#history').addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('.delete-chat'))library(false)});
// Token checkout remains the same; only its launcher moves into the rail.
const buy=document.querySelector('.nova-token-buy');if(buy){buy.innerHTML=icons.coin+'<span>Tokens</span>';buy.dataset.tip='Buy tokens';buy.title='Buy tokens';buy.setAttribute('aria-label','Buy tokens');rail.append(buy)}
const welcome=$('welcome');welcome.replaceChildren();
const eyebrow=document.createElement('div');eyebrow.className='canvas-eyebrow';eyebrow.innerHTML='<span></span> A LITTLE SPACE. A BIG IDEA.';
const title=document.createElement('h1');title.innerHTML='Make room for<br><em>your next idea.</em>';
const subtitle=document.createElement('p');subtitle.textContent='One conversation can take you somewhere new.';
const choices=document.createElement('div');choices.className='canvas-launchers';choices.setAttribute('aria-label','Start something');
const launchers=[['chat',icons.spark,'Think with me','Untangle an idea','Help me think through an idea. Ask me what is on my mind.'],['code',icons.code,'Build something','Open your workspace',null],['image',icons.image,'Bring a photo','A fresh perspective',null],['screen',icons.screen,'Look together','Share your screen',null]];
for(const [kind,icon,label,hint,prompt]of launchers){const b=document.createElement('button');b.type='button';b.innerHTML=`<span class="canvas-launcher-icon">${icon}</span><strong>${label}</strong><small>${hint}</small><span class="canvas-launcher-arrow">${icons.arrow}</span>`;b.onclick=()=>{if(kind==='code')$('side-code').click();else if(kind==='image')$('image').click();else if(kind==='screen')$('share-screen').click();else{$('prompt').value=prompt;$('prompt').dispatchEvent(new Event('input',{bubbles:true}));$('prompt').focus()}};choices.append(b)}
welcome.append(eyebrow,title,subtitle,choices);
const stamp=document.createElement('span');stamp.className='canvas-watermark';stamp.textContent='NOVA';stamp.setAttribute('aria-hidden','true');document.querySelector('main').prepend(stamp);
for(const [selector,label]of [['#share-screen','Screen'],['.nova-photo-action','Photo']]){const b=document.querySelector(selector);if(b){b.querySelectorAll('span').forEach(n=>n.remove());const s=document.createElement('span');s.textContent=label;b.append(s)}}
$('prompt').placeholder='Start with a question, a thought, anything…';
const composerLabel=document.createElement('div');composerLabel.className='canvas-composer-label';composerLabel.innerHTML=icons.spark+'<span>YOUR NEXT CHAPTER STARTS HERE</span><kbd>Enter ↵</kbd>';$('composer').prepend(composerLabel);
const header=document.querySelector('main>header .header-name');header.textContent='Nova AI';
const boot=$('ai-initial-load');if(boot){boot.classList.add('canvas-boot');boot.replaceChildren();const emblem=document.createElement('div');emblem.className='canvas-boot-emblem';emblem.innerHTML=icons.spark+'<i></i><i></i><i></i>';const label=document.createElement('div');label.className='canvas-boot-title';for(const [i,c]of [...'Nova AI'].entries()){const span=document.createElement('span');span.textContent=c===' '?'\u00a0':c;span.style.setProperty('--i',i);label.append(span)}const sub=document.createElement('p');sub.textContent='A little space for something great.';boot.append(emblem,label,sub)}
// Keep Code's selection visible in the navigation without touching project state.
let lastMode;function mode(){const code=document.body.classList.contains('code-mode');rail.querySelector('#side-code')?.setAttribute('aria-pressed',String(code));if(lastMode!==code){$('prompt').placeholder=code?'Describe what you want to build or change…':'Start with a question, a thought, anything…';lastMode=code}}new MutationObserver(mode).observe(document.body,{attributes:true,attributeFilter:['class']});mode();
