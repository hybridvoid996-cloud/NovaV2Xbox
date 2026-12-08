import {movieEmbedPath} from './movie-title-view.mjs?v=20261114-movies1';
export function moviePlaybackRoutes(item){
 const embed=movieEmbedPath(item);
 if(item.type==='anime')return animeProviderRoutes(item);
 if(!['movie','tv'].includes(item.type))throw Error('Unsupported title type');
 const first=item.type==='tv'?'/watch/show/'+embed.split('/').slice(3).join('/'):'/watch/'+item.id;
 const cinejoy='https://cinejoy.pk'+(item.type==='tv'?'/watch/tv/'+embed.split('/').slice(3).join('/'):'/watch/movie/'+item.id);
 const primary=[cinejoy,'https://cno.to'+first,'https://framextv.xyz'+embed];
 return [...(item.playbackSource==='youshows'?youshowsPlaybackRoutes(item):[]),...primary,...urflixPlaybackRoutes(item),...cinevaPlaybackRoutes(item),...achcromaBackupRoutes(item),...abstractMovieRoutes(item),...movyPlaybackRoutes(item),...shuttlePlaybackRoutes(item),...newMovieServiceRoutes(item)];
}
export function cinevaPlaybackRoutes(item) {
 if (!['movie', 'tv'].includes(item.type)) return [];
 const path = movieEmbedPath(item);
 return [
  'https://ishowstream.cc' + path + '?server=pulse',
  'https://zxcstream.cc' + path.replace('/embed/', '/player/')
 ];
}
export function achcromaBackupRoutes(item){
 if(!['movie','tv'].includes(item.type))return [];
 const path=movieEmbedPath(item),parts=path.split('/'),id=parts[3];
 return [item.type==='movie'?'https://cinesrc.st/embed/movie/'+id+'?autonext=false&subtitles=auto&subtitlelang=English':'https://cinesrc.st/embed/tv/'+id+'?s='+parts[4]+'&e='+parts[5]+'&autonext=false&subtitles=auto&subtitlelang=English','https://player.vidzee.wtf'+path,'https://vidsrc.su'+path];
}
export function isAchcromaBackup(value){try{return ['player.vidzee.wtf','vidsrc.su','cinesrc.st','vidlink.pro','www.movy.sx','shuttletv.pk'].includes(new URL(value).hostname)}catch{return false}}
export function orderMovieRoutes(routes,prefer=values=>values){
 // Live checks: use actual video players before unavailable or homepage redirects.
 const hosts=['anipm.pk','ani.pm','hianime.ms','cno.to','vidsrc.su','vidlink.pro','player.vidzee.wtf','vidfast.vc','vidy.st','vidbolt.xyz','cinejoy.pk','framextv.fun','framextv.xyz','framextv.cc','cinesrc.st','www.movy.sx','shuttletv.pk','player.cinezo.live','ishowstream.cc','zxcstream.cc'];
 const rank=url=>{try{const n=hosts.indexOf(new URL(url).hostname);return n<0?hosts.length:n}catch{return hosts.length}};
 return prefer(routes.slice().sort((a,b)=>rank(a)-rank(b)));
}
function mappedAnimeRoutes(item){const map=item.playbackBackup;if(!map||!/^\d{1,9}$/.test(String(map.id)))return [];if(map.type==='movie')return [...achcromaBackupRoutes({type:'movie',id:map.id}),...movyPlaybackRoutes({type:'movie',id:map.id})];if(map.type!=='tv'||!Array.isArray(map.segments)||map.segments.length>100)return [];let episode=Math.max(1,Math.floor(Number(item.episode)||1));for(const part of map.segments){if(!Number.isSafeInteger(part.count)||part.count<1||!Number.isSafeInteger(part.season)||part.season<1)return [];if(episode<=part.count)return [...achcromaBackupRoutes({type:'tv',id:map.id,season:part.season,episode}),...movyPlaybackRoutes({type:'tv',id:map.id,season:part.season,episode})];episode-=part.count}return []}
export function movieEntryFailed(target,status,entry){
 if(status<400)return false;
 try{const url=new URL(entry),request=new URL(target.href||target);return url.origin===request.origin&&url.pathname===request.pathname}catch{return false}
}

export function movyPlaybackRoutes(item){const parts=movieEmbedPath(item).split('/');if(!['movie','tv'].includes(item.type))return [];return ['https://www.movy.sx/'+(item.type==='movie'?'movie/'+parts[3]:'tv/'+parts.slice(3).join('/'))+'?play=true'];}

export function abstractMovieRoutes(item){if(!['movie','tv'].includes(item.type))return [];const parts=movieEmbedPath(item).split('/');return ['https://vidlink.pro/'+(item.type==='movie'?'movie/'+parts[3]:'tv/'+parts.slice(3).join('/'))+'?autoplay=true&title=true&poster=true&nextbutton=false'];}

export function shuttlePlaybackRoutes(item){if(!['movie','tv'].includes(item.type))return [];const parts=movieEmbedPath(item).split('/');return ['https://shuttletv.pk/watch/'+parts[3]+(item.type==='tv'?'?s='+parts[4]+'&e='+parts[5]:'')];}

export function animeProviderRoutes(item){const episode=Number(item.episode)||1;if(Array.isArray(item.animePlayers)&&item.animePlayers.length&&!item.animePlayers.some(p=>String(p.id)===String(item.id)))return []; if(!Number.isInteger(episode)||episode<1||episode>9999)return [];return [...(Array.isArray(item.animePlayers)?item.animePlayers:[]).flatMap(p=>{if(String(p.id)!==String(item.id))return [];if(p.provider==='anipm'&&/^\/(?:ani|anime)\/[a-z0-9][a-z0-9-]{1,160}$/i.test(p.path))return ['https://anipm.pk'+p.path+'/episode-'+episode+'?ep='+episode+'&lang='+(item.audio==='dub'?'dub':'sub')];if(p.provider==='hianime'&&/^\/watch-[a-z0-9-]+-episode-\{episode\}-[a-z0-9]+$/i.test(p.path))return ['https://hianime.ms'+p.path.replace('{episode}',String(episode))+'?lang='+(item.audio==='dub'?'dub':'sub')];return []}),...(/^\d{1,8}$/.test(String(item.id))?['https://framextv.fun/embed/anime?'+new URLSearchParams({id:String(item.id),type:'anime',episode:String(episode),sub_type:item.audio==='dub'?'dub':'sub'})]:[])]}

export function urflixPlaybackRoutes(item){if(!['movie','tv'].includes(item.type))return [];const path=movieEmbedPath(item);return ['https://player.cinezo.live'+path];}

export function watchedPlaybackRoutes(item){if(!['movie','tv'].includes(item.type))return [];const parts=movieEmbedPath(item).split('/');return ['https://watched.cx/'+(item.type==='movie'?'movie/'+parts[3]:'tv/'+parts[3]+'?s='+parts[4]+'&e='+parts[5])];}

// Verification-gated services remain available by explicit selection, without slowing automatic recovery.
export function movieSelectableRoutes(item){return [...moviePlaybackRoutes(item),...watchedPlaybackRoutes(item)]}

export function youshowsPlaybackRoutes(item){if(!['movie','tv'].includes(item.type))return [];const path=item.type==='movie'?'movie/'+item.id:'tv/'+item.id+'/'+(Number(item.season)||1)+'/'+(Number(item.episode)||1);return ['https://vidy.st/'+path+'?autoplay=true&nextEpisode=false&autoplayNextEpisode=false','https://vidfast.vc/'+path+'?autoPlay=true','https://vidbolt.xyz/'+path+'?autoPlay=true'];}

export function newMovieServiceRoutes(item){
 if(!['movie','tv'].includes(item.type))return [];
 const path=movieEmbedPath(item),parts=path.split('/');
 const query=new URLSearchParams({type:item.type,id:String(item.id)});
 if(item.type==='tv'){query.set('s',parts[4]);query.set('e',parts[5]);}
 return ['https://vaplayer.ru'+path,'https://flaxfer.lol/watch?'+query];
}
export function movieProviderLabel(value){const host=new URL(value).hostname.replace(/^www\./,'');return ['ani.pm','anipm.pk'].includes(host)?'Ani.pm':host==='hianime.ms'?'HiAnime':['framextv.xyz','framextv.cc'].includes(host)?'Frame':host==='vaplayer.ru'?'NovaShow':host==='flaxfer.lol'?'Flaxfer (experimental)':host;}
