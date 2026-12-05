import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),pub=path.join(root,'Public'),dir=path.join(pub,'content/duckmath-import');
const read=async p=>JSON.parse(await fs.readFile(p,'utf8'));const catalog=await read(path.join(dir,'source-catalog.json')),games=await read(path.join(pub,'library-games.json'));
const normalize=s=>String(s||'').normalize('NFKD').toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'').replace(/unblocked/g,'');
// Reviewed spelling, packaging and marketing aliases; sequels stay separate.
const aliases={'among-us':'Among Us (real)','race-survival-arena-king':'Survival Race','thorns-and-ballons':'Thorns and Balloons','cod-zombies-portable':'COD Nazi Zombies Portable','animal-crossing':'Animal Crossing (GAMECUBE)','moto-x3m-spooky-land':'Moto X3M Spooky','learn-2-fly-2':'Learn to Fly 2','doom-1':'DOOM','crazy-cattle-3d-pro':'Crazy Cattle 3D','drift-hunters-2024':'Drift Hunters','drift-hunters-pro':'Drift Hunters','basket-random-pro':'Basket Random','soccer-random-pro':'Soccer Random','highway-racer-pro':'Highway Racer','cool-cookie-clicker':'Cookie Clicker','idle-duck-breakout':'Idle Breakout','run-3-space':'Run 3','run-3-freezenova':'Run 3','eagle-craft':'Minecraft — Multi-Version'};
const names=new Map(games.map(g=>[normalize(g.name),g.name])),urls=new Set(games.map(g=>{try{return new URL(g.url,'https://nova.local/').href.replace(/\/$/,'')}catch{return g.url}}));
const hosts=new Set(['classroomlesson.github.io','db2.duckmath.org','mathlete.pages.dev','scratch.mit.edu','turbowarp.org','noclip.website','dives05.github.io']);
const report={source:'https://duckmath.org/',scanned:catalog.length,added:[],skipped:[],checkedAt:new Date().toISOString()},candidates=[];
const skip=(r,reason,match)=>report.skipped.push({sourceId:r.id,title:r.title,reason,...(match?{match}:{})});
for(const r of catalog){
 if(r.is_listed===false){skip(r,'Not publicly listed');continue}
 if(/casino|poker|blackjack|roulette|slot.machine|gambling|porn|hentai|sex.game/i.test(r.title)){skip(r,'Excluded content');continue}
 if(['library','cloud','robux-cloud','digital-museum','sh3llsh0ck'].includes(r.title)){skip(r,'Service or hub rather than a standalone game');continue}
 let url;try{url=new URL(r.link);if(url.protocol!=='https:'||!hosts.has(url.hostname)||url.username||url.password)throw Error()}catch{skip(r,'Unsupported game URL');continue}
 const key=normalize(r.title),other=normalize(r.alternative_name),alias=normalize(aliases[r.title]);
 const match=names.get(key)||(other&&names.get(other))||(alias&&names.get(alias));if(match){skip(r,'Duplicate title',match);continue}
 if(urls.has(url.href.replace(/\/$/,''))){skip(r,'Duplicate game URL');continue}
 if(games.some(g=>g.source?.provider==='duckmath'&&g.source.id===r.id)){skip(r,'Already imported');continue}
 names.set(key,r.title);urls.add(url.href.replace(/\/$/,''));candidates.push(r);
}
await fs.mkdir(path.join(dir,'covers'),{recursive:true});
async function fetchChecked(url){for(let i=0;i<2;i++){try{const res=await fetch(url,{signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error('HTTP '+res.status);return res}catch(e){if(i===1)throw e}}}
const results=new Array(candidates.length);let cursor=0,done=0;
await Promise.all(Array.from({length:8},async()=>{while(cursor<candidates.length){const index=cursor++,r=candidates[index];try{
 const response=await fetchChecked(r.link),html=await response.text();if(!/text\/html/i.test(response.headers.get('content-type')||'')||html.length<100||/Just a moment\.\.\.|404: Not Found|There isn't a GitHub Pages site here/.test(html))throw Error('Game entry did not return a playable HTML page');
 const imageURL=new URL(r.icon,'https://duckmath.org');if(imageURL.protocol!=='https:'||imageURL.username||imageURL.password)throw Error('Unsupported cover URL');
 const image=await fetchChecked(imageURL),bytes=Buffer.from(await image.arrayBuffer());let ext=bytes.subarray(0,3).equals(Buffer.from([255,216,255]))?'jpg':bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))?'png':bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'?'webp':bytes.toString('ascii',0,3)==='GIF'?'gif':null;
 if(!ext||bytes.length<100||bytes.length>8e6)throw Error('Missing or invalid cover image');
 const cover='content/duckmath-import/covers/'+r.id+'.'+ext;await fs.writeFile(path.join(pub,cover),bytes);let playURL=r.link;if(new URL(r.link).hostname==='db2.duckmath.org'){const target=html.match(/data-src=["'](\.\/index\.html)["']/)?.[1];if(target){const direct=new URL(target,r.link).href;const check=await fetchChecked(direct);if(/text\/html/i.test(check.headers.get('content-type')||''))playURL=direct;await check.body?.cancel()}}results[index]={r,cover,status:response.status,finalURL:response.url,playURL};
 }catch(e){skip(r,e.message)}done++;if(done%25===0)console.log('Checked '+done+'/'+candidates.length)}}));
const genres={sports:'Sports',idle:'Idle',driving:'Racing',horror:'Horror',fighting:'Action',multiplayer:'Multiplayer',platformer:'Platformer',puzzle:'Puzzle',minecraft:'Sandbox',clicker:'Clicker',casual:'Arcade',strategy:'Strategy',rpg:'RPG',fps:'Shooter',io:'IO',brain:'Puzzle',car:'Racing',food:'Simulation'};
let id=Math.max(...games.map(g=>Number(g.id)||0))+1;const dates=await read(path.join(pub,'library-added.json'));
for(const item of results.filter(Boolean)){
 if(games.some(g=>g.url===(item.playURL||item.r.link))){skip(item.r,'Duplicate resolved game URL');continue}
 const {r,cover}=item,name=r.title.split('-').map(w=>['io','fps','rpg'].includes(w)?w.toUpperCase():w.charAt(0).toUpperCase()+w.slice(1)).join(' '),tags=[...new Set(String(r.categories||'').split(' ').map(c=>genres[c]).filter(Boolean))].slice(0,4);
 const game={id:id++,name,art:cover,url:item.playURL||r.link,genres:tags.length?tags:['Arcade'],addedAt:report.checkedAt,source:{provider:'duckmath',id:r.id,page:'https://duckmath.org/',developer:r.developer_name||undefined}};games.push(game);dates['game:'+game.id]=report.checkedAt;report.added.push({id:game.id,sourceId:r.id,name,url:game.url,art:cover,entryStatus:item.status});
}
await fs.writeFile(path.join(pub,'library-games.json'),JSON.stringify(games,null,2)+'\n');await fs.writeFile(path.join(pub,'library-added.json'),JSON.stringify(dates,null,2)+'\n');await fs.writeFile(path.join(dir,'import-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({scanned:report.scanned,added:report.added.length,skipped:report.skipped.length,reasons:report.skipped.reduce((a,r)=>(a[r.reason]=(a[r.reason]||0)+1,a),{})}));
