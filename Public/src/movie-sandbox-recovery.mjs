// Detect a visible embedding refusal; never disable the frame's protections.
export function isMovieSandboxRefusal(text){
 const value=String(text||'').replace(/\s+/g,' ').slice(0,12000);
 return /(?:remove|disable)[\s\S]{0,60}\bsandbox(?:ed)?\b[\s\S]{0,80}(?:attribute|iframe|frame|playback|video|player)|(?:player|video|playback)[\s\S]{0,80}(?:blocked|not (?:allowed|supported)|cannot (?:run|play)|does(?:n't| not) work)[\s\S]{0,70}\bsandbox(?:ed)?\b|\bsandbox(?:ed)?\s+(?:iframe|frame)[\s\S]{0,80}(?:not (?:allowed|supported)|blocked)|\bsandbox(?:ed)?\s+(?:is\s+)?(?:not allowed|not supported|detected)/i.test(value);
}

export function sandboxFallbackRoutes(routes,current){
 let origin;try{origin=new URL(current).origin}catch{return []}
 // A nested player can report the refusal on behalf of its entry provider.
 // Skip that entry entirely rather than re-opening it in a retry loop.
 const available=routes.filter(value=>{try{return new URL(value).origin!==origin}catch{return false}});
 const preferred=['vidsrc.su','player.vidzee.wtf','vidlink.pro'];
 const rank=value=>{const index=preferred.indexOf(new URL(value).hostname);return index<0?preferred.length:index};
 return available.sort((a,b)=>rank(a)-rank(b));
}
