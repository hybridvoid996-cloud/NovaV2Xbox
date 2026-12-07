import {movieEmbedPath} from './movie-title-view.mjs';

// Cno's public "Player 2" uses Vidfast. Nova Search can open that player
// directly, avoiding the extra Cno iframe without altering frame protections.
export function cnoBrowserPlayerURL(item,position=0){
 if(!['movie','tv'].includes(item?.type))return null;
 const path=movieEmbedPath(item).replace('/embed/','/');
 const player=new URL('https://vidfast.vc'+path);
 player.searchParams.set('autoPlay','true');
 const seconds=Math.floor(Number(position));
 if(Number.isFinite(seconds)&&seconds>0&&seconds<86400)player.searchParams.set('startAt',String(seconds));
 return '/search.html?'+new URLSearchParams({url:player.href});
}
