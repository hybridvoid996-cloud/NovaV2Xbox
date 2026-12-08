import {normalizeAnimeFeed,providerAnimeItem,normalizeAnimeDetails} from './movie-anime-catalog.mjs';

export async function loadAnimeDetailsWithRefresh(request,url,item,connect){
 let saved,error;
 try{const response=await request(url);const data=await response.json();if(!response.ok)throw Error(data.error||'Anime details unavailable');saved=data;if(!data.cached&&data.animePlayers?.length)return data}catch(e){error=e}
 try{
  if(!/^\d{1,8}$/.test(String(item.id)))throw Error('Invalid anime ID');
  const controller=await connect(),transport=controller.transport;await transport.init();
  const raw=await transport.request(new URL('https://anipm.pk/api/anime/ani/'+item.id),'GET',null,[['Accept','application/json']],AbortSignal.timeout(15000));
  const response=new Response(raw.body,{status:raw.status,headers:raw.headers});
  if(!response.ok)throw Error('Anime episode details could not connect.');
  const text=await response.text();if(text.length>4000000)throw Error('Invalid anime response');
  return {...saved,...normalizeAnimeDetails(JSON.parse(text),item.id),cached:false,fetchedAt:Date.now()};
 }catch(e){if(saved?.animePlayers?.length)return saved;throw error||e}
}

export async function refreshAnimeThroughProxy(transport){
 await transport.init();
 const read=async path=>{
  const raw=await transport.request(new URL('https://anipm.pk'+path),'GET',null,[['Accept','application/json']],AbortSignal.timeout(12000));
  const response=new Response(raw.body,{status:raw.status,headers:raw.headers});
  if(!response.ok)throw Error('Anime provider is temporarily unavailable.');
  const text=await response.text();if(text.length>4000000)throw Error('Invalid anime feed.');return JSON.parse(text);
 };
 const [feed,updates]=await Promise.allSettled([read('/api/anime/home-feed?content=3'),read('/api/anime/new-episodes')]);
 let data;if(feed.status==='fulfilled')try{data=normalizeAnimeFeed(feed.value)}catch{}
 const recent=updates.status==='fulfilled'?(updates.value.items||[]).map(providerAnimeItem).filter(Boolean):[];
 if(!data&&!recent.length)throw Error('Anime provider is temporarily unavailable.');
 data||={rails:{},source:'anipm.pk'};
 if(recent.length)data.rails.recently_updated_anime={results:recent};
 return {...data,cached:false,fetchedAt:Date.now()};
}

export async function loadAnimeWithProxy(request,fresh=false,connect){
 let saved,error;
 try{const response=await request('/api/movies?op=anime'+(fresh?'&fresh=1':''),{cache:'no-store'});const data=await response.json();if(!response.ok)throw Error(data.error||'Anime refresh failed.');saved=data;if(!data.cached)return data}catch(e){error=e}
 try{const controller=await connect();return await refreshAnimeThroughProxy(controller.transport)}catch(e){if(saved)return saved;throw error||e}
}
