// Require an explicit creation request, not an image question or coding task.
export function wantsImageGeneration(value){
 const text=String(value||'').trim();
 if(/\b(?:image|photo|picture)\s+(?:upload|component|api|button|viewer|gallery|input|processing|model|generator)\b|\b(?:code|javascript|python|html|css|svg|mermaid)\b/i.test(text))return false;
 const request=text.replace(/^(?:hey[,!]?\s+)?(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:please\s+)?/i,'');
 if(/^(?:draw|paint|sketch)\s+/i.test(request))return !/^(?:draw|paint|sketch)\s+(?:(?:me|an?|the)\s+)*(?:graph|chart|plot|diagram|table|conclusion|comparison)\b/i.test(request);
 return /^(?:generate|create|make|design|render)\b[^\n]{0,120}\b(?:image|picture|photo|illustration|artwork|drawing|poster|wallpaper|logo|portrait)\b/i.test(request);
}
