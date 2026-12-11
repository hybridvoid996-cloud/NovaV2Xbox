export function requestModel(selected,text,hasImages=false){
 if(selected!=='auto'||hasImages)return selected;
 return /\b(?:search (?:the )?(?:web|internet)|look (?:it |this )?up|research|latest|up[- ]to[- ]date|current (?:news|price|prices|weather|events|updates)|official sources|verify (?:online|sources))\b/i.test(String(text))?'research':'auto';
}
