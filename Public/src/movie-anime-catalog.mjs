// Public anime catalog adapters. IDs are verified AniList IDs, never site-local IDs.
const ANI='https://anipm.pk',HI='https://hianime.ms';
const idOK=value=>/^\d{1,8}$/.test(String(value))&&Number(value)>0;
const text=value=>String(value||'').replace(/<[^>]*>/g,'').trim();
export function animeArtwork(value){try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error();if(['https://ani.pm',ANI].includes(u.origin)&&((u.pathname==='/api/anime/cover'&&/^key=[a-f0-9]{64}$/.test(u.searchParams.toString()))||/^\/api\/anime\/art\/still\/\d{1,8}\/\d{1,5}$/.test(u.pathname)||/^\/img\/covers\/[\w.-]+$/.test(u.pathname)))return u;if(u.origin===HI&&/^\/images\/(?:poster|backdrop)\/[\w.-]+$/.test(u.pathname))return u}catch{}throw Error('Unsupported anime artwork')}
const art=value=>{try{return animeArtwork(new URL(value,ANI).href).href}catch{return ''}};
// Adult titles stay out of Nova: the provider sometimes omits isAdult and lists only "Ecchi", so also check its rating and explicit-content tags.
const ADULT_TAGS=/^(?:fellatio|cunnilingus|handjob|footjob|paizuri|nakadashi|defloration|masturbation|sex toys|anal sex|threesome|group sex|tentacles|futanari|ahegao|lactation|public sex)$/i;
export function isAdultAnimeRow(row){return Boolean(row?.isAdult||/^rx|hentai/i.test(String(row?.rating||''))||(Array.isArray(row?.genres)&&row.genres.some(g=>/hentai|erotica|ecchi/i.test(g)))||(Array.isArray(row?.tags)&&row.tags.some(t=>ADULT_TAGS.test(String(t?.name||t)))))}
export function providerAnimeItem(row){
 if(!row||!idOK(row.anilistId)||!text(row.title)||isAdultAnimeRow(row))return null;
 return {id:String(row.anilistId),type:'anime',title:text(row.title),year:row.year||'',poster:art(row.poster),backdrop:art(row.banner||row.heroBackdrop),overview:text(row.synopsis),rating:row.score||undefined,genres:Array.isArray(row.genres)?row.genres:[],episodes:Number(row.episodeCount)||0,latestEpisode:Number(row.newEpisode?.number)||0,updatedAt:row.newEpisode?.landedAt||'',subEpisodes:Number(row.subCount)||0,dubEpisodes:Number(row.dubCount)||0,audioAvailabilityKnown:row.subCount!=null&&row.dubCount!=null,runtime:parseInt(row.duration)||undefined,status:row.status,animePlayers:/^[a-z0-9][a-z0-9-]{1,160}$/i.test(String(row.routeId||''))?[{provider:'anipm',id:String(row.anilistId),path:'/ani/'+row.routeId}]:[]};
}
export function normalizeAnimeFeed(payload){
 const feed=payload?.feed||{},pick=(pattern)=>{const entry=Object.entries(feed).find(([key])=>pattern.test(key));return {results:(entry?.[1]?.items||[]).map(providerAnimeItem).filter(Boolean)}};
 const spotlight=pick(/^\/anime\/spotlight$/).results;const artById=new Map(spotlight.map(item=>[item.id,item]));
 const rails={spotlight_anime:{results:spotlight},popular_anime:pick(/top-watched\?range=week/),trending_anime:pick(/browse\?sort=trending/),airing_anime:pick(/catalog\?sort=newest/),alltime_anime:pick(/top-watched\?range=all/),romance_anime:pick(/genre=Romance/),upcoming_anime:pick(/\/anime\/upcoming/),anime_movies:pick(/top-watched\?range=week&format=MOVIE/),new_anime:pick(/catalog\?sort=newest&year=/)};
 for(const rail of Object.values(rails))rail.results=rail.results.map(item=>{const feature=artById.get(item.id);return feature?{...item,backdrop:item.backdrop||feature.backdrop,overview:item.overview||feature.overview}:item});
 if(!Object.values(rails).some(r=>r.results.length))throw Error('Anime provider returned no identified titles');return {rails,source:'ani.pm'};
}

export function normalizeAnimeDetails(raw,id){
 if(String(raw?.anilistId)!==String(id))throw Error('Anime provider returned a different title');
 const row=providerAnimeItem(raw);if(!row)throw Error('Anime title unavailable');
 const canonical=/^[a-z0-9][a-z0-9-]{1,160}$/i.test(String(raw.settlarCanonicalRouteId||''));
 const route=String(canonical?raw.settlarCanonicalRouteId:raw.routeId||'');
 if(!/^[a-z0-9][a-z0-9-]{1,160}$/i.test(route))throw Error('No verified anime player is available');
 const episodeItems=(Array.isArray(raw.episodes)?raw.episodes:[]).filter(e=>Number.isInteger(e.number)&&e.number>0&&e.number<=10000).map(e=>({number:e.number,name:text(e.title||e.name)||'Episode '+e.number,still:art(e.thumbnail),overview:text(e.description),sub:typeof e.sub==='boolean'?e.sub:null,dub:typeof e.dub==='boolean'?e.dub:null,runtime:Number(e.runtime)||Math.round(Number(e.runtimeSeconds||0)/60)||undefined,airDate:String(e.aired||'')}));
 const count=Math.max(row.episodes,...episodeItems.map(e=>e.number));
 return {...row,episodes:count,episodeItems,seasons:count?[{id:String(id),number:1,name:'Season 1',episodeCount:count}]:[],animePlayers:[{provider:'anipm',id:String(id),path:(canonical?'/anime/':'/ani/')+route}]};
}
