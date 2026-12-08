const HI='https://hianime.ms';
const idOK=value=>/^\d{1,8}$/.test(String(value))&&Number(value)>0;
const text=value=>String(value||'').replace(/<[^>]*>/g,'').trim();
export function hianimeIdentity(html,id){
 if(!idOK(id)||!new RegExp('https://anilist\\.co/anime/'+id+'(?:["/])').test(html))return null;
 const match=html.match(/href="(?:https:\/\/hianime\.ms)?(\/watch-[a-z0-9-]+-episode-1-[a-z0-9]+)"/i);if(!match)return null;
 const path=match[1].replace('-episode-1-','-episode-{episode}-');const [prefix,suffix]=path.split('{episode}');let episodeCount=1;for(const link of html.matchAll(/href="(?:https:\/\/hianime\.ms)?([^"?#]+)"/g)){const value=link[1];if(value.startsWith(prefix)&&value.endsWith(suffix)){const n=Number(value.slice(prefix.length,-suffix.length));if(Number.isSafeInteger(n)&&n>0&&n<=10000)episodeCount=Math.max(episodeCount,n)}}return {provider:'hianime',id:String(id),path,episodeCount};
}
export function hianimeEpisodeInfo(html,identity){if(!identity?.path?.includes('{episode}'))return [];const [prefix,suffix]=identity.path.split('{episode}'),rows=[];const decode=v=>text(v).replace(/&apos;|&#39;/g,"'").replace(/&quot;/g,'"').replace(/&amp;/g,'&');for(const match of String(html).matchAll(/<a\b([^>]*\bdata-episode="(\d+)"[^>]*)>/gi)){const attrs=match[1],number=Number(match[2]),href=attrs.match(/href="([^"]+)"/)?.[1];if(!Number.isInteger(number)||number<1||number>10000||!href)continue;let url;try{url=new URL(href,HI)}catch{continue}if(url.origin!==HI||url.pathname!==prefix+number+suffix)continue;const flag=name=>{const m=attrs.match(new RegExp('data-'+name+'="([01])"'));return m?m[1]==='1':null};rows.push({number,name:decode(attrs.match(/data-name="([^"]*)"/)?.[1]||'Episode '+number),sub:flag('sub'),dub:flag('dub')});}return rows;}
