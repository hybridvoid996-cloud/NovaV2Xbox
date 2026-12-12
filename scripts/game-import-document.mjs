// Legacy Google gadget exports contain HTML as CDATA, not a runnable document.
export function unwrapGameDocument(html){
 const match=String(html).match(/<Content\b[^>]*type\s*=\s*["']html["'][^>]*>\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*<\/Content>/i);
 return match?match[1].trim():html;
}
