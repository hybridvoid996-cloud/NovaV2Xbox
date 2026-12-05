import {Readable} from 'node:stream';
import {alternativeMatch,alternativeRange} from './music-alternative.mjs';
import {requestMusicAsset} from './music-asset-request.mjs';
const ORIGIN='https://zenithtutor.org';
const numeric=value=>/^\d{1,16}$/.test(String(value||''));
const text=value=>String(value||'').trim().slice(0,200);
export function zenithCover(value){
 try{const u=new URL(value,ORIGIN),p=u.searchParams.get('path');
  if(u.origin!==ORIGIN||u.username||u.password||u.pathname!=='/api/nyxify/cover'||[...u.searchParams.keys()].some(k=>k!=='path')||!p||p.length>1200||!/^\/img\/images\/cover\/[A-Za-z0-9/_.-]+$/.test(p)||p.includes('..'))return '';
  return u.href;
 }catch{return '';}
}
export function normalizeZenithTrack(row){
 const duration=Number(row?.duration);
 if(!numeric(row?.id)||!text(row.title)||!text(row.artist)||!Number.isFinite(duration)||duration<=0||duration>86400||row.preview===true||row.catalog!=='deezer')return null;
 const cover=zenithCover(row.cover);
 return {id:'zenith:'+row.id,src:'zenith',provider:'Zenith',title:text(row.title),artist:text(row.artist),album:text(row.album),albumId:'',duration,thumb:cover?'/api/soundcloud?op=community-art&url='+encodeURIComponent(cover):'',playable:true};
}
export function zenithAudioURL(track){return '/api/soundcloud?'+new URLSearchParams({op:'community-audio',source:'zenith',id:track.id.replace(/^zenith:/,''),title:track.title,artist:track.artist,duration:String(track.duration)});}
export function createZenithMusic({request=fetch,now=Date.now}={}){
 const cache=new Map();
 async function json(path,ttl=45000){const hit=cache.get(path);if(hit?.until>now())return hit.job;
  const job=(async()=>{const r=await request(ORIGIN+path,{redirect:'error',headers:{Accept:'application/json'},signal:AbortSignal.timeout(6500)});if(!r.ok||!/^application\/json/i.test(r.headers.get('content-type')||'')){await r.body?.cancel();throw Error('Zenith music is unavailable.');}const s=await r.text();if(s.length>2000000)throw Error('Zenith returned too much data.');return JSON.parse(s);})();
  cache.set(path,{until:now()+ttl,job});if(cache.size>100)cache.delete(cache.keys().next().value);job.catch(()=>cache.delete(path));return job;
 }
 async function catalog(query){const q=String(query||'').trim();if(!q||q.length>160)throw Error('Enter a music search up to 160 characters.');const data=await json('/api/nyxify/search?'+new URLSearchParams({q}));const tracks=(Array.isArray(data.data)?data.data:Array.isArray(data.tracks)?data.tracks:[]).slice(0,80).map(normalizeZenithTrack).filter(Boolean);return {tracks,artists:[],releases:[]};}
 async function find(title,artist,duration){const data=await catalog((artist+' '+title).slice(0,160));const track=data.tracks.find(t=>alternativeMatch({title,artist,duration},{...t,id:t.id.slice(7)}));return track?{found:true,provider:'zenith',title:track.title,artist:track.artist,duration:track.duration,url:zenithAudioURL(track)}:{found:false};}
 async function audio(req,res,id,metadata){
  const title=text(metadata?.title),artist=text(metadata?.artist),duration=Number(metadata?.duration);
  if(!numeric(id)||!title||!artist||!Number.isFinite(duration)||duration<=0||duration>86400)throw Error('Invalid Zenith recording.');
  const data=await json('/api/nyxify/playback/'+id+'?'+new URLSearchParams({title,artist,duration:String(duration),catalog:'deezer'}),30000);
  const choices=[data,...(Array.isArray(data.alternatives)?data.alternatives:[])];
  const stream=choices.find(s=>s.mode==='meting'&&/^\/api\/nyxify\/(?:audio\/\d{1,16}|q83b2\/[A-Za-z0-9]{1,16})$/.test(s.streamUrl)&&Number.isFinite(Number(s.durationSeconds))&&Math.abs(Number(s.durationSeconds)-duration)<=Math.max(6,Math.min(12,duration*.05)));
  if(!stream)throw Error('Zenith did not provide a matching full-length source.');
  let range;try{range=alternativeRange(req.headers?.range);}catch{res.statusCode=416;return res.end();}
  const r=await requestMusicAsset(request,ORIGIN+stream.streamUrl,{method:req.method,headers:{Range:range},res,timeout:12000});
  const actual=/^bytes (\d+)-(\d+)\/(\d+)$/.exec(r.headers.get('content-range')||''),[start,end]=range.slice(6).split('-').map(Number);
  if(r.status!==206||!/^audio\//i.test(r.headers.get('content-type')||'')||!actual||Number(actual[1])!==start||Number(actual[2])>end||Number(actual[2])<start||Number(actual[2])>=Number(actual[3])){await r.body?.cancel();throw Error('Zenith audio could not start.');}
  res.statusCode=206;for(const key of ['Content-Type','Content-Range','Content-Length'])if(r.headers.get(key))res.setHeader(key,r.headers.get(key));res.setHeader('Accept-Ranges','bytes');res.setHeader('Cache-Control','private, max-age=60');
  if(req.method==='HEAD'){await r.body?.cancel();return res.end();}const body=Readable.fromWeb(r.body);res.once?.('close',()=>body.destroy());body.on('error',()=>res.destroy()).pipe(res);
 }
 async function art(req,res,url){const safe=zenithCover(url);if(!safe)throw Error('Invalid Zenith artwork.');const r=await request(safe,{redirect:'error',signal:AbortSignal.timeout(6000)});if(!r.ok||!/^image\/(jpeg|png|webp|avif)/i.test(r.headers.get('content-type')||''))throw Error('Zenith artwork unavailable.');const body=Buffer.from(await r.arrayBuffer());if(body.length>2000000)throw Error('Artwork too large.');res.setHeader('Content-Type',r.headers.get('content-type'));res.setHeader('Cache-Control','public, max-age=86400');res.end(req.method==='HEAD'?undefined:body);}
 return {catalog,find,audio,art};
}
