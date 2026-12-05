// One Nova identity, independent of the selected model provider.
const $=id=>document.getElementById(id),mark='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8Z"/></svg>';
const space=document.createElement('div');space.className='nova-ai-space';space.setAttribute('aria-hidden','true');document.body.prepend(space);
const side=document.querySelector('body>aside');side?.setAttribute('aria-label','Your conversations');document.querySelector('.ai-brand')?.classList.add('nova-space-brand');
for(const node of document.querySelectorAll('.ai-brand>img,.welcome-orbit>img')){node.src='/Nova12.png';node.alt='Nova AI'}
const heading=$('welcome')?.querySelector('p');if(heading)heading.textContent='Ask a question. Create an image. Build something new.';
const tools=document.querySelector('#composer .tools'),photo=document.createElement('button');photo.type='button';photo.className='nova-photo-action';photo.setAttribute('aria-label','Attach a photo');photo.title='Attach a photo';photo.innerHTML='<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="m3 16 6-6 5 5 3-3 4 4M8 7h.01"/></svg>';photo.onclick=()=>$('image').click();tools?.insertBefore(photo,tools.querySelector('.composer-model-controls'));
const share=$('share-screen');if(share&&tools)tools.insertBefore(share,photo);
const account=document.querySelector('.ai-side-account'),tokens=document.querySelector('.chat-token-count');if(account&&tokens){account.append(tokens);tokens.classList.add('nova-profile-tokens')}
if(account)document.body.append(account);const footer=document.querySelector('.sidebar-foot');if(footer)document.body.append(footer);if(footer){const label=document.createElement('strong');label.textContent='Fuel your next idea';footer.prepend(label)}
const styleButton=$('layout-switch');if(styleButton)styleButton.hidden=true;
// Initial text types once, then the cover swipes up into the workspace.
const boot=$('ai-initial-load');if(boot){boot.replaceChildren();const small=document.createElement('small');small.textContent='A SPACE FOR YOUR IDEAS';const word=document.createElement('strong');word.textContent='Nova AI…';const line=document.createElement('span');line.className='nova-boot-line';boot.append(small,word,line);const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches||window.NovaMotion?.reduced;setTimeout(()=>{document.body.classList.add('nova-ai-live');boot.classList.add('nova-boot-exit');setTimeout(()=>boot.remove(),reduced?0:650)},reduced?0:1550)}else document.body.classList.add('nova-ai-live');
const avatarObserver=new MutationObserver(()=>{for(const n of document.querySelectorAll('.ai-avatar.bot img'))if(!n.src.endsWith('/Nova12.png'))n.src='/Nova12.png'});if($('messages'))avatarObserver.observe($('messages'),{subtree:true,childList:true});
// Keep the visible Nova profile balance independent of provider branding.
addEventListener('nova-ai-wallet',e=>{if(tokens)tokens.textContent=Number(e.detail.tokens||0).toLocaleString()+' tokens'});

