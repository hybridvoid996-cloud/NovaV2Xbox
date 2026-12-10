import {mountProfileCosmetic} from './cosmetic-renderer.mjs';
let catalog;
const assets=()=>catalog??=fetch('/profile-assets/catalog.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(rows=>new Map(rows.map(row=>[row.id,row]))).catch(()=>new Map());
export function supportProfilePreview(host,person,{selected=false}={}){
 const face=document.createElement('span');face.className='support-preview-avatar';const photo=document.createElement('img');photo.src=person.photo||'/Nova12.png';photo.alt='';photo.onerror=()=>{photo.onerror=null;photo.src='/Nova12.png'};face.append(photo);
 const copy=document.createElement('span');copy.className='support-preview-copy';const name=document.createElement('strong');name.textContent=person.displayName||person.name;name.style.fontFamily=({serif:'Georgia, serif',mono:'monospace',rounded:'Trebuchet MS, sans-serif',heavy:'Arial Black, sans-serif'})[person.usernameFont]||'inherit';
 const gradient=person.nameGradient;if(gradient&&/^#[a-f0-9]{6}$/i.test(gradient.from)&&/^#[a-f0-9]{6}$/i.test(gradient.to)){name.style.backgroundImage='linear-gradient(100deg,'+gradient.from+','+gradient.to+')';name.classList.add('support-preview-gradient')}
 copy.append(name);if(person.displayName&&person.displayName!==person.name){const username=document.createElement('small');username.textContent='@'+person.name;copy.append(username)}host.append(face,copy);
 void assets().then(items=>{if(!face.isConnected)return;const effect=items.get(person.effect);if(effect){if(selected)mountProfileCosmetic(face,effect,{animated:true});else{const src=effect.thumbnail||effect.src||effect.layers?.[0]?.src;if(src){const image=document.createElement('img');image.src=src;image.alt='';image.className='support-preview-effect';face.append(image)}}}const decoration=items.get(person.decoration);if(decoration?.src){const image=document.createElement('img');image.src=decoration.src;image.alt='';image.className='support-preview-effect';face.append(image)}});
 return {copy};
}
