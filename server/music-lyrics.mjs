export const lyricsKey=value=>String(value||'').normalize('NFKD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,' ').trim();

// Uploads decorate titles and artist names ("feat.", "(prod. X)", "Official Audio", "- Topic",
// "VEVO"). Strip that so the search finds the real song.
const FEAT=/\s*[\[(]?\s*\b(?:feat\.?|ft\.?|featuring|with)\s+[^\])]*[\])]?/gi;
const DECOR=/\s*[\[(](?:official[^\])]*|prod\.?[^\])]*|produced[^\])]*|lyrics?|lyric video|audio|visuali[sz]er|explicit|clean|hq|hd|4k)[\])]/gi;
export function lyricsQuery(title,artist){
 artist=String(artist||'').trim().slice(0,160);title=String(title||'').trim().slice(0,200);
 if(title.toLowerCase().startsWith(artist.toLowerCase()+' - '))title=title.slice(artist.length+3);
 title=title.replace(DECOR,'').replace(FEAT,'').replace(/\s+/g,' ').trim();
 artist=artist.replace(/\s*-\s*topic$/i,'').replace(/vevo$/i,'').replace(/\s*\(?official\)?$/i,'').trim();
 return {title,artist};
}
// Artist names split into the people credited ("Drake & 21 Savage", "Yeat, Drake", "A x B").
const people=value=>String(value||'').split(/\s*(?:,|&|\+|\/|;)\s*|\s+(?:x|and|feat\.?|ft\.?|featuring|with)\s+/i).map(lyricsKey).filter(Boolean);
function artistsMatch(a,b){
 const ka=lyricsKey(a),kb=lyricsKey(b);if(!ka||!kb)return false;if(ka===kb)return true;
 const pa=people(a),pb=people(b);
 // the main credited artist must be shared (never "same title by another artist")
 return pa.some(x=>pb.includes(x))||(ka.length>=4&&kb.startsWith(ka+' '))||(kb.length>=4&&ka.startsWith(kb+' '));
}
function titlesMatch(a,b){const ka=lyricsKey(String(a||'').replace(DECOR,'').replace(FEAT,'')),kb=lyricsKey(String(b||'').replace(DECOR,'').replace(FEAT,''));return !!ka&&ka===kb}
export function lyricMatch(row,title,artist,duration){
 const length=Number(row?.duration)||0;
 return titlesMatch(row?.trackName,title)&&artistsMatch(row?.artistName,artist)&&(!duration||!length||Math.abs(length-duration)<=Math.max(8,duration*.07));
}
// Best of several candidates: synced lyrics first, then the closest recording length.
function best(rows,title,artist,duration){
 return (Array.isArray(rows)?rows:[]).filter(x=>lyricMatch(x,title,artist,duration))
  .sort((a,b)=>Number(!!b.syncedLyrics)-Number(!!a.syncedLyrics)||Math.abs((a.duration||0)-duration)-Math.abs((b.duration||0)-duration))[0]||null;
}
export function createLyricsService({request=fetch,now=Date.now}={}){const cache=new Map(),pending=new Map();return async(title,artist,duration)=>{
 ({title,artist}=lyricsQuery(title,artist));if(!title||!artist)throw Error('A song title and artist are needed for lyrics.');
 duration=Math.max(0,Math.min(86400,Number(duration)||0));
 const key=JSON.stringify([title.toLowerCase(),artist.toLowerCase(),Math.round(duration)]);
 if(cache.get(key)?.expires>now())return cache.get(key).value;if(pending.has(key))return pending.get(key);
 const work=(async()=>{
  const options={signal:AbortSignal.timeout(6500),headers:{'User-Agent':'NovaMusic/1.0 (https://novaoffical.vercel.app)','Accept':'application/json'}};
  const get=async url=>{const r=await request(url,{...options,signal:AbortSignal.timeout(6500)});if(r.status===404)return null;if(!r.ok)throw Error('Lyrics could not connect. Please retry.');return r.json()};
  const main=people(artist)[0]||artist;
  let row=null;
  // 1) exact lookup, 2) title + artist search, 3) a looser free-text search, keeping only true matches
  const query=new URLSearchParams({track_name:title,artist_name:artist});if(duration)query.set('duration',String(Math.round(duration)));
  const exact=await get('https://lrclib.net/api/get?'+query);if(exact&&lyricMatch(exact,title,artist,duration))row=exact;
  if(!row||!row.syncedLyrics){const found=best(await get('https://lrclib.net/api/search?'+new URLSearchParams({track_name:title,artist_name:main})),title,artist,duration);if(found&&(!row||found.syncedLyrics))row=found}
  if(!row||!row.syncedLyrics){const found=best(await get('https://lrclib.net/api/search?'+new URLSearchParams({q:title+' '+main})),title,artist,duration);if(found&&(!row||found.syncedLyrics))row=found}
  const value=row?{found:true,title:row.trackName,artist:row.artistName,duration:Number(row.duration)||0,instrumental:!!row.instrumental,syncedLyrics:String(row.syncedLyrics||'').slice(0,60000),plainLyrics:String(row.plainLyrics||'').slice(0,60000),source:'LRCLIB',sourceURL:'https://lrclib.net'}:{found:false,source:'LRCLIB'};
  if(cache.size>=150)cache.delete(cache.keys().next().value);cache.set(key,{value,expires:now()+3600000});return value;
 })().finally(()=>pending.delete(key));pending.set(key,work);return work;};}
