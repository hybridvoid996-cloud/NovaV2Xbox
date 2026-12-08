import {isAdultAnimeRow} from '../Public/src/movie-anime-catalog.mjs';
import {loadAnimeDetails} from './movie-anime.mjs';
export function createAnimeArtworkSource(request=fetch,now=Date.now){
 const cache=new Map();
 return async(id,episode)=>{
  if(!/^[1-9]\d{0,7}$/.test(String(id))||episode!=null&&!/^[1-9]\d{0,3}$/.test(String(episode)))throw Error('Invalid anime artwork identity');
  let entry=cache.get(String(id));if(!entry||entry.until<now()){const promise=loadAnimeDetails(String(id),request);entry={promise,until:now()+300000};cache.set(String(id),entry);promise.catch(()=>cache.delete(String(id)));if(cache.size>48)cache.delete(cache.keys().next().value)}
  const detail=await entry.promise;if(isAdultAnimeRow(detail))throw Error('Anime artwork unavailable');if(String(detail.id)!==String(id))throw Error('Anime artwork identity mismatch');
  const source=episode?detail.episodeItems?.find(e=>e.number===Number(episode))?.still||detail.poster:detail.poster;if(!source)throw Error('Anime artwork unavailable');return source;
 };
}
