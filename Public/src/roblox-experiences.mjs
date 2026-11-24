import {robloxImage} from './roblox-shell-data.mjs';
export function robloxApproval(up,down){const total=Number(up)+Number(down);return total>0?Math.round(Number(up)/total*100):null}
export function createRobloxExperiences(request){
 const cache=new Map();
 async function enrich(games){
  const ids=[...new Set(games.map(g=>Number(g.universeId)).filter(id=>Number.isSafeInteger(id)&&id>0))].slice(0,50);
  const missing=ids.filter(id=>!cache.has(id)||cache.get(id).expires<Date.now());
  if(missing.length){
   const [art,details,votes]=await Promise.allSettled([
    request('https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds='+missing.join(',')+'&countPerUniverse=5&defaults=true&size=768x432&format=Webp&isCircular=false'),
    request('https://games.roblox.com/v1/games?universeIds='+missing.join(',')),
    request('https://games.roblox.com/v1/games/votes?universeIds='+missing.join(','))
   ]);
   const map=result=>new Map((result.status==='fulfilled'?result.value.data||[]:[]).map(row=>[Number(row.universeId||row.id),row]));
   const thumbs=map(art),info=map(details),ratings=map(votes);
   for(const id of missing){const detail=info.get(id)||{},rating=ratings.get(id)||{},images=(thumbs.get(id)?.thumbnails||[]).filter(t=>t.state==='Completed').map(t=>robloxImage(t.imageUrl)).filter(Boolean);cache.set(id,{expires:Date.now()+120000,data:{...detail,upVotes:rating.upVotes,downVotes:rating.downVotes,images,thumbnail:images[0]||'',approval:robloxApproval(rating.upVotes,rating.downVotes)}})}
  }
  return games.map(game=>{const data=cache.get(Number(game.universeId))?.data||{};return {...game,...data,placeId:String(data.rootPlaceId||game.placeId),players:Number.isFinite(data.playing)?data.playing:game.players,icon:game.icon,thumbnail:data.thumbnail||game.icon}});
 }
 async function detail(game){let id=game.universeId;if(!id)id=(await request('https://apis.roblox.com/universes/v1/places/'+game.placeId+'/universe')).universeId;return (await enrich([{...game,universeId:id}]))[0]}
 return {enrich,detail};
}
