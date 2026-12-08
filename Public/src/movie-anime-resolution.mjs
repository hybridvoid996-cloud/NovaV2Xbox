// Resolve the provider's current title route through the same proxy as playback.
// Site-local slugs change during domain migrations; AniList IDs remain stable.
const verifiedRoutes=new Map();
export function rememberAnimeRoute(detail,now=Date.now()){
 if(detail?.source!=='ani.pm'||detail.cached||!/^\d{1,8}$/.test(String(detail.id))||!Number.isFinite(detail.fetchedAt)||Math.abs(now-detail.fetchedAt)>120000)return;
 const player=detail.animePlayers?.find(p=>p.provider==='anipm'&&String(p.id)===String(detail.id)&&/^\/anime\/[a-z0-9][a-z0-9-]{1,160}$/i.test(p.path));
 if(player){verifiedRoutes.set(String(detail.id),{path:player.path,until:now+120000});if(verifiedRoutes.size>48)verifiedRoutes.delete(verifiedRoutes.keys().next().value)}
}
function episodeURL(path,item,original){const episode=Number(item.episode)||1,url=new URL('https://anipm.pk'+path+'/episode-'+episode);url.searchParams.set('ep',String(episode));url.searchParams.set('lang',item.audio==='dub'?'dub':'sub');if(original.searchParams.has('t'))url.searchParams.set('t',original.searchParams.get('t'));return url.href}
export async function resolveAnimeEpisodeURL(item,transport,entry){
 const original=new URL(entry),episode=Number(item.episode)||1;
 if(item.type!=='anime'||!['ani.pm','anipm.pk'].includes(original.hostname))return entry;
 if(!/^\d{1,8}$/.test(String(item.id))||!Number.isInteger(episode)||episode<1||episode>9999)throw Error('Invalid anime episode.');
 const recent=verifiedRoutes.get(String(item.id));if(recent?.until>Date.now())return episodeURL(recent.path,item,original);
 await transport.init();
 const raw=await transport.request(new URL('https://anipm.pk/api/anime/ani/'+item.id),'GET',null,[['Accept','application/json']],AbortSignal.timeout(10000));
 const response=new Response(raw.body,{status:raw.status,headers:raw.headers});
 if(!response.ok)throw Error('The anime provider could not update this episode link.');
 const text=await response.text();if(text.length>4000000)throw Error('Invalid anime response.');
 const data=JSON.parse(text);
 if(String(data.anilistId)!==String(item.id)||data.isAdult||/hentai|erotica|ecchi/i.test((data.genres||[]).join(' ')))throw Error('The anime provider returned an unavailable title.');
 const canonical=data.settlarCanonicalRouteId,route=canonical||data.routeId;
 if(!/^[a-z0-9][a-z0-9-]{1,160}$/i.test(String(route||'')))throw Error('No current anime episode link is available.');
 return episodeURL('/'+(canonical?'anime/':'ani/')+route,item,original);
}
