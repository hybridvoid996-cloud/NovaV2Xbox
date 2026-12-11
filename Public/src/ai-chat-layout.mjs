import './ai-workspace-ui.mjs';
const $=id=>document.getElementById(id);document.body.classList.add('nova-chat-layout');
const aside=document.querySelector('body>aside'),main=document.querySelector('body>main'),header=main.querySelector('header');aside.setAttribute('aria-label','Conversations');
$('prompt').placeholder='Message Nova';$('welcome').querySelector('h1').textContent='What can I help with?';$('welcome').querySelector('p').textContent='';
const suggestions=document.querySelector('.ai-suggestions');suggestions.classList.add('chat-shortcuts');main.insertBefore(suggestions,document.querySelector('.ai-disclaimer'));
const add=(text,prompt)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=()=>{$('prompt').value=prompt;$('prompt').dispatchEvent(new Event('input'));$('prompt').focus()};return b};suggestions.replaceChildren(add('Create an image','Generate an image of '),add('Research a topic','Research the latest '),add('Help me write','Help me write '),add('Explain something','Explain '));
const tools=document.querySelector('#composer .tools');const style=document.querySelector('.answer-style-trigger');if(style)tools.insertBefore(style,$('send'));const share=$('share-screen');if(share){tools.insertBefore(share,tools.querySelector('.answer-style-trigger'));share.querySelector('span')?.remove();share.title='Share screen';}
const modelMenu=document.querySelector('.model-menu');if(modelMenu)header.append(modelMenu);
$('side-code').hidden=true;document.querySelector('.ai-mode-bar').hidden=true;document.querySelector('.theme-name').textContent='Nova AI';document.querySelector('.ai-brand small').textContent='';
const hint=document.querySelector('.composer-hint');if(hint)hint.textContent='';
const dim=document.createElement('button');dim.className='chat-sidebar-dismiss';dim.setAttribute('aria-label','Close conversations');dim.onclick=()=>document.body.classList.remove('show-sidebar');document.body.append(dim);
$('history').addEventListener('click',e=>{if(e.target.closest('button')&&!e.target.closest('.delete-chat')&&innerWidth<=700)document.body.classList.remove('show-sidebar')});
$('sidebar').setAttribute('aria-controls','nova-chat-sidebar');aside.id='nova-chat-sidebar';$('sidebar').onclick=()=>{const mobile=innerWidth<=700;document.body.classList.toggle(mobile?'show-sidebar':'no-sidebar');$('sidebar').setAttribute('aria-expanded',String(mobile?document.body.classList.contains('show-sidebar'):!document.body.classList.contains('no-sidebar')))};
document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('show-sidebar')});
document.documentElement.classList.add('ai-workspace-ready');
