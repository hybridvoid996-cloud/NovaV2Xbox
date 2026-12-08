/** Applied only inside movie provider documents, including their nested players. */
export function moviePopupGuard(){
 if(window.__novaMoviePopupGuard)return;window.__novaMoviePopupGuard=true;
 const blocked=()=>({closed:true,focus(){},blur(){},close(){},postMessage(){},location:{href:'about:blank',assign(){},replace(){}},document:{open(){},write(){},close(){}}});
 try{Object.defineProperty(window,'open',{configurable:false,get:()=>blocked,set(){}})}catch{window.open=blocked}
 // Some players install their own popup blocker. Keep Nova's blocker in place
 // without throwing from their startup code when they redefine window.open.
 const define=Object.defineProperty,defines=Object.defineProperties,reflectDefine=Reflect.defineProperty;
 Object.defineProperty=function(target,key,descriptor){if(target===window&&key==='open')return target;return define(target,key,descriptor)};
 Object.defineProperties=function(target,descriptors){if(target!==window||!Object.hasOwn(descriptors,'open'))return defines(target,descriptors);const kept={...descriptors};delete kept.open;return defines(target,kept)};
 Reflect.defineProperty=function(target,key,descriptor){return target===window&&key==='open'?true:reflectDefine(target,key,descriptor)};
 const protect=event=>{const path=event.composedPath?.()||[event.target];const link=path.find(node=>node?.matches?.('a[href],area[href]'));if(!link)return;const href=link.getAttribute('href')||'',self=(!event.type||event.type==='click')&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&(!link.target||link.target==='_self');if(href.startsWith('#')&&self)return;try{const url=new URL(href,location.href);if(url.protocol==='https:'&&url.origin===location.origin&&self)return}catch{}event.preventDefault();event.stopImmediatePropagation()};
 document.addEventListener('click',protect,true);document.addEventListener('auxclick',protect,true);
 document.addEventListener('submit',event=>{const form=event.target;if(form?.target&&form.target!=='_self'){event.preventDefault();event.stopImmediatePropagation()}},true);
}
export function injectMoviePopupGuard(html){const script='<script>('+moviePopupGuard.toString()+')();</script>';return /<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,match=>match+script):script+html}
