export function renderSettingsDashboard(host,{open,name='Nova player'}){
 const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n};
 const grid=el('div','settings-dashboard');
 const wall=el('section','sd-wallpaper'),image=el('img','');image.alt='Your current background';
 const raw=localStorage.getItem('nova_wallpaper_upload')||localStorage.getItem('nova_wallpaper')||'';
 image.src=window.NovaWallpaperPoster?.(raw)||(!window.NovaWallpaperIsVideo?.(raw)&&raw)||'/backgrounds/thumbnails/blue-lake-minecraft.1920x1080.jpg';
 image.onerror=()=>{image.onerror=null;image.src='/Nova12.png'};
 const copy=el('div','sd-wallpaper-copy');copy.append(el('small','','YOUR WORKSPACE'),el('h2','','Make yourself at home.'),el('p','','Your background, your style, your Nova.'));
 const change=el('button','sd-main-action','Change background ↗');change.type='button';change.onclick=()=>open('appearance');copy.append(change);wall.append(image,copy);grid.append(wall);
 const cards=[['profile','Your profile','Name, photo, and a little about you.','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21v-2a8 8 0 0 1 16 0v2'],['desktop','Your workspace','Display, layout, and desktop controls.','M3 4h18v13H3zM8 21h8m-4-4v4'],['notifications','Notifications','Choose what gets your attention.','M5 17h14l-2-3V9a5 5 0 0 0-10 0v5ZM10 21h4'],['behavior','Comfort & performance','Motion, performance, and launch preferences.','M4 7h16M4 17h16M9 4v6m7 4v6'],['cursors','Cursor style','Choose a pointer that feels like you.','M5 3v17l5-5 4 7 3-2-4-7h7Z'],['data','Saved data','Manage what Nova keeps on this device.','M4 5c0-4 16-4 16 0v14c0 4-16 4-16 0ZM4 5c0 4 16 4 16 0M4 12c0 4 16 4 16 0']];
 for(const [id,title,detail,path]of cards){const b=el('button','sd-shortcut');b.type='button';const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');const p=document.createElementNS(icon.namespaceURI,'path');p.setAttribute('d',path);icon.append(p);const text=el('span','');text.append(el('strong','',title),el('small','',detail));b.append(icon,text,el('span','sd-arrow','↗'));b.onclick=()=>open(id);grid.append(b)}
 host.replaceChildren(grid);
}
