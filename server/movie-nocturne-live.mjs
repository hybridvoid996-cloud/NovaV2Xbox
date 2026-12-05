import {liveProxyURL,relayLiveStream} from './movie-live-proxy.mjs';
const publicChannels=[{id:'public-france24-en',name:'France 24 English',group:'News',url:'https://live.france24.com/hls/live/2037218/F24_EN_HI_HLS/master_2300.m3u8'},{id:'public-pbs-kids',name:'PBS Kids',group:'Kids',url:'https://livestream.pbskids.org/out/v1/14507d931bbe48a69287e4850e53443c/est.m3u8'}];
const origin = 'https://nocturne.rip';
const clean = (value, max = 120) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const channelId = value => /^[\w.:-]{1,140}$/.test(value);
const show = value => value && clean(value.title) ? {title: clean(value.title),start:Number(value.start)||0,end:Number(value.end)||0} : null;

export function withNocturneLive(catalog, request = fetch) {
 let guide, expires = 0;
 return async (req, res) => {
  const params = new URL(req.url, 'http://nova.local').searchParams;
  const op = params.get('op');
  if(op==='live-stream')return relayLiveStream(req,res,params);
  if (op !== 'live-guide' && op !== 'live-play') return catalog(req, res);
  function reply(status, body) {
   res.statusCode = status;
   res.setHeader('Content-Type', 'application/json');
   res.setHeader('Cache-Control', 'no-store');
   res.end(JSON.stringify(body));
  }
  if (req.method !== 'GET') return reply(405, {error: 'Use GET.'});
  const id = params.get('id') || '';const publicChannel=publicChannels.find(c=>c.id===id);if(op==='live-play'&&publicChannel)return reply(200,{url:liveProxyURL(publicChannel.url)});const fallback=()=>{guide={channels:publicChannels.map(({url,...c})=>c),source:'Public broadcaster streams',notice:'Nocturne is unavailable. Public broadcaster channels are available below.'};expires=Date.now()+30000;return reply(200,guide)};
  if (op === 'live-play' && !channelId(id)) return reply(400, {error: 'Invalid channel.'});
  if (op === 'live-guide' && Date.now() < expires) return reply(200, guide);
  const path = op === 'live-guide' ? 'guide' : 'play?id=' + encodeURIComponent(id);
  try {
   const response = await request(origin + '/api/live/' + path, {
    headers: {Accept: 'application/json',Referer:origin+'/live',Origin:origin,'User-Agent':'Mozilla/5.0'},
    redirect: 'error',
    signal: AbortSignal.timeout(6000)
   });
   if (!response.ok) {
    await response.body?.cancel();
    if(op==='live-guide')return fallback();return reply(502, {error: response.status === 403
     ? 'Nocturne is refusing access to its Live TV service.'
     : 'Nocturne Live TV is temporarily unavailable.'});
   }
   const data = await response.json();
   if (op === 'live-play') {
    if (typeof data.url !== 'string' || !data.url.trim()) throw Error('Missing stream URL');
    const url = new URL(data.url, origin);
    if (url.protocol !== 'https:' || url.username || url.password) throw Error('Unsupported stream URL');
    return reply(200, {url:liveProxyURL(url.href)});
   }
   if (!Array.isArray(data.channels)) throw Error('Invalid channel guide');
   const channels = data.channels.flatMap(channel => {
    const id = clean(channel?.id, 140), name = clean(channel?.name);
    if (!channelId(id) || !name) return [];
    let logo='';try{const image=new URL(channel.logo);if(image.protocol==='https:'&&!image.username&&!image.password)logo=image.href}catch{}return [{id, name, number:clean(String(channel.number||'')),logo,description:clean(channel.description,600),group: clean(channel.group) || 'Other', now: show(channel.now), next: show(channel.next)}];
   }).slice(0, 2500);
   guide = {channels,source:'Nocturne',updatedAt:Number(data.updatedAt)||Date.now()};
   expires = Date.now() + 60000;
   return reply(200, guide);
  } catch {
   if(op==='live-guide')return fallback();return reply(502, {error: 'Nocturne Live TV could not connect. Try again shortly.'});
  }
 };
}
