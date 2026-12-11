import fs from 'node:fs/promises';
const pub='Public';
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const games=await read(`${pub}/library-games.json`);
const catalog=games; // Existing entries are always preserved.
const norm=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/&/g,'and').replace(/unblocked|webport|html5|unitywebgl|\bclassic version\b/g,'').replace(/[^a-z0-9]/g,'');
const names=new Map(catalog.map(g=>[norm(g.name),g.name]));
const canonical=u=>{try{return decodeURI(new URL(u,'https://nova.local/').href).replace(/\/$/,'')}catch{return u}};
const urls=new Set(catalog.map(g=>canonical(g.url)));
const rows=[];
for(const kind of ['ckv','gn','dak','neb','truf']){
 const raw=await read(`${pub}/content/niche-import/source-${kind}.json`), list=Array.isArray(raw)?raw:raw.games;
 for(const g of list){
  let name=g.title||g.name,url=g.url,cover=g.cover||g.image||'',genres=g.category&&g.category!=='Other'?[g.category]:['Arcade'];
  if(kind==='gn'||kind==='dak'){
   if(Number(g.id)<0)continue;
   const base=kind==='gn'?'freebuisness':'daknux';
   url=String(url||'').replace(/\{HTML_URL\}|%7BHTML_URL%7D/gi,`https://cdn.jsdelivr.net/gh/${base}/html@main`);
   cover=String(cover).replace(/\{COVER_URL\}|%7BCOVER_URL%7D/gi,`https://cdn.jsdelivr.net/gh/${base}/covers@main`);
  }
  if(kind==='neb')url=`https://cdn.jsdelivr.net/gh/GoatTech-42/NEBULA-CDN@main/${g.file}`;
  if(kind==='truf')url=new URL(g.url.replace(/^\//,''),'https://cdn.jsdelivr.net/gh/gmshelf/truffled@main/').href;
  rows.push({name,url,cover,kind,genres});
 }
}
const report={source:'https://bhuddisthealthcare.b-cdn.net/',checkedAt:new Date().toISOString(),scanned:rows.length,added:[],duplicates:[],excluded:[],failed:[]};
const candidates=[];
const failedStartup=new Set(['3 Dash','60 Second Burger Run','1 on 1 Soccer','Abandoned 3','10 Bullets','Room Clicker','Infinite Craft','Asteroids']);
for(const r of rows){
 if(failedStartup.has(r.name)){report.failed.push({name:r.name,url:r.url,error:'Failed or stalled in Nova browser startup testing'});continue;}
 if(!r.name||!r.url||/casino|poker|blackjack|roulette|slot.machine|gambling|porn|hentai|sex.game|strip.poker/i.test(r.name)){report.excluded.push(r.name);continue;}
 let u;try{u=new URL(r.url);if(u.protocol!=='https:'||u.username||u.password||!/cdn\.jsdelivr\.net|raw\.githack\.com/.test(u.hostname))throw Error();}catch{report.excluded.push(r.name);continue;}
 const key=norm(r.name),match=names.get(key);
 if(match||urls.has(canonical(r.url))){report.duplicates.push({name:r.name,match:match||'same URL'});continue;}
 names.set(key,r.name);urls.add(canonical(r.url));candidates.push(r);
}
const dir=`${pub}/content/niche-import`;await fs.mkdir(`${dir}/covers`,{recursive:true});
const results=new Array(candidates.length);let cursor=0,done=0;
const get=async u=>{const r=await fetch(u,{signal:AbortSignal.timeout(14000)});if(!r.ok)throw Error(`HTTP ${r.status}`);return r};
await Promise.all(Array.from({length:8},async()=>{while(cursor<candidates.length){const i=cursor++,r=candidates[i];try{
 const response=await get(r.url),html=await response.text();
 if(html.length<100||/Couldn't find the requested file|404: Not Found|There isn't a GitHub Pages site here|Just a moment\.\.\./.test(html))throw Error('Missing game entry');
 // Some indexes have no cover; use a real image already present in the game page when available.
 if(!r.cover)r.cover=html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)/i)?.[1]||'';
 let art;
 if(r.cover){try{const image=await get(new URL(r.cover,r.url));const bytes=Buffer.from(await image.arrayBuffer());const ext=bytes[0]===255&&bytes[1]===216?'jpg':bytes.toString('ascii',1,4)==='PNG'?'png':bytes.toString('ascii',0,4)==='RIFF'?'webp':bytes.toString('ascii',0,3)==='GIF'?'gif':null;if(ext&&bytes.length>100&&bytes.length<5e6){art=`content/niche-import/covers/${i}.${ext}`;await fs.writeFile(`${pub}/${art}`,bytes);}}catch{}}
 if(!art){const label=r.name.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));art=`content/niche-import/covers/${i}.svg`;await fs.writeFile(`${pub}/${art}`,`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#242735"/><stop offset="1" stop-color="#0a0b10"/></linearGradient></defs><rect width="640" height="360" fill="url(#a)"/><text x="40" y="70" fill="#989aa6" font-family="sans-serif" font-size="16">NOVA · GAMES</text><foreignObject x="40" y="130" width="560" height="180"><div xmlns="http://www.w3.org/1999/xhtml" style="color:white;font:700 40px sans-serif;overflow-wrap:anywhere">${label}</div></foreignObject></svg>`);}
 results[i]={...r,art};
 }catch(e){report.failed.push({name:r.name,url:r.url,error:e.message})}if(++done%100===0)console.log(`Checked ${done}/${candidates.length}`)}}));
let id=Math.max(...catalog.map(g=>Number(g.id)||0))+1;const dates=await read(`${pub}/library-added.json`);
for(const r of results.filter(Boolean)){const entry={id:id++,name:r.name,art:r.art,url:r.url,genres:r.genres,addedAt:report.checkedAt,source:{provider:'niche',collection:r.kind,page:report.source}};catalog.push(entry);dates[`game:${entry.id}`]=report.checkedAt;report.added.push(entry);}
await fs.writeFile(`${pub}/library-games.json`,JSON.stringify(catalog,null,2)+'\n');await fs.writeFile(`${pub}/library-added.json`,JSON.stringify(dates,null,2)+'\n');await fs.writeFile(`${dir}/import-report.json`,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({scanned:report.scanned,added:report.added.length,duplicates:report.duplicates.length,failed:report.failed.length,excluded:report.excluded.length}));
