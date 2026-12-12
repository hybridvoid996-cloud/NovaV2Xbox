import {unwrapGameDocument} from './game-import-document.mjs';
import fs from 'node:fs/promises';
import crypto from 'node:crypto';
const pub='Public',dir=`${pub}/content/niche-import`,report=JSON.parse(await fs.readFile(`${dir}/import-report.json`,'utf8'));
const games=JSON.parse(await fs.readFile(`${pub}/library-games.json`,'utf8'));
const normalize=s=>String(s).normalize('NFKD').toLowerCase().replace(/bloons tower defense/g,'bloons td').replace(/adventure capitalist/g,'adventurecapitalist').replace(/\bamoung\b/g,'among').replace(/\(real\)|\(remake\)|webport|unblocked|html5|\bhtml\b|\bwebgl\b|\boffline\b|\bv\d+\b/g,'').replace(/[^a-z0-9]/g,'').replace(/(?:fix|good|fix2|fix3)$/,'');
const aliases={amongus:'amongusreal',ducklife1:'ducklife',ducklife6space:'ducklife6',ducklife7battle:'ducklife7',googleDino:'chromedino',slope1:'slope',dogeminer:'dogeminer',thebackrooms:'backrooms',fireboyandwatergirl:'fireboyandwatergirl1',snowrider:'snowrider3d',drivemady:'drivemad'};
const key=s=>{const n=normalize(s);return aliases[n]||n};
const batchIds=new Set(report.added.map(g=>String(g.id)));
const old=games.filter(g=>!batchIds.has(String(g.id)));
const knownNames=new Map(old.map(g=>[key(g.name),g.name])),knownAssets=new Map(),hashes=new Map();
const assetKey=u=>String(u).replace(/https?:\/\/(?:cdn\.jsdelivr\.net\/gh|raw\.githubusercontent\.com)\//,'github/').replace(/@[a-f\d]{40}\//g,'/').replace(/\?.*$/,'').toLowerCase();
function assets(html){const out=[];for(const m of html.matchAll(/(?:EJS_gameUrl|codeUrl|dataUrl)\s*[:=]\s*["']([^"']+)|["'](https?:[^"'<>\s]+\.(?:swf|nes|gba|gbc|n64|z64|nds|rom|pck|data|wasm)(?:\?[^"']*)?)["']/g)){const v=m[1]||m[2];if(!/loader|ruffle|emulator|core|unityweb|WebClient/i.test(v))out.push(assetKey(v));}return [...new Set(out)];}
for(const g of old){if(!/^https?:/.test(g.url)){try{for(const a of assets(await fs.readFile(`${pub}/${g.url}`,'utf8')))knownAssets.set(a,g.name);}catch{}}}
await fs.mkdir(`${dir}/games`,{recursive:true});
const results=new Array(report.added.length);let cursor=0,done=0;
await Promise.all(Array.from({length:12},async()=>{while(cursor<report.added.length){const i=cursor++,g=report.added[i];try{
 if(/^(?:AI|Chat|Play!\.js)$|proxy|\bbrowser\b|\bOS\b|OST Player|\[!\]|gambl|casino|poker|roulette|blackjack/i.test(g.name))throw Error('Not a standalone game');
 const nameMatch=knownNames.get(key(g.name));if(nameMatch)throw Error('Duplicate title: '+nameMatch);
 let source=g.url;
 if(source.startsWith('https://raw.githack.com/'))source=source.replace('https://raw.githack.com/','https://raw.githubusercontent.com/');
 const r=await fetch(source,{signal:AbortSignal.timeout(18000)});if(!r.ok)throw Error('HTTP '+r.status);let html=unwrapGameDocument(await r.text());if(!/<(?:html|head|body|script|!doctype)\b/i.test(html)||/Couldn't find the requested file/.test(html))throw Error('Not game HTML');if(Buffer.byteLength(html)>8e6)throw Error('Entry exceeds safe catalog size');
 const base=html.match(/<base\b[^>]*href=["']([^"']+)/i)?.[1]||g.url;
 // A missing first-party bootstrap is a broken game, even when its entry returns HTTP 200.
 const relative=[...html.matchAll(/<script\b[^>]*src=["']([^"']+)/gi)].map(m=>m[1]).filter(u=>!/^https?:|^\/\/|^data:|^blob:/i.test(u)).slice(0,2);
 for(const rel of relative){const dep=await fetch(new URL(rel,base),{signal:AbortSignal.timeout(10000)});if(!dep.ok)throw Error('Missing startup script');await dep.body?.cancel();}
 const digest=crypto.createHash('sha256').update(html.replace(/<!--[^]*?-->/g,'').replace(/\s+/g,' ')).digest('hex');
 results[i]={g,html,base,digest,assets:assets(html)};
 }catch(e){results[i]={g,error:e.message}}if(++done%200===0)console.log(`Prepared ${done}/${report.added.length}`)}}));
const kept=[],rejected=[];
for(const row of results){const {g}=row;let reason=row.error;
 if(!reason){reason=knownNames.has(key(g.name))?'Duplicate normalized title':hashes.has(row.digest)?'Duplicate game entry':row.assets.some(a=>knownAssets.has(a))?'Duplicate game assets':null;}
 if(reason){rejected.push({name:g.name,id:g.id,reason});continue;}
 knownNames.set(key(g.name),g.name);hashes.set(row.digest,g.name);for(const a of row.assets)knownAssets.set(a,g.name);
 let html=row.html;if(!/<base\b/i.test(html)){const tag=`<base href="${new URL('.',g.url).href.replace(/"/g,'%22')}">`;html=/<head\b[^>]*>/i.test(html)?html.replace(/<head\b[^>]*>/i,m=>m+tag):tag+html;}
 const url=`content/niche-import/games/${g.id}.html`;await fs.writeFile(`${pub}/${url}`,html);kept.push({...g,url,source:{...g.source,launchURL:g.url}});
}
const dates=JSON.parse(await fs.readFile(`${pub}/library-added.json`,'utf8'));for(const r of rejected)delete dates[`game:${r.id}`];
await fs.writeFile(`${pub}/library-games.json`,JSON.stringify([...old,...kept],null,2)+'\n');await fs.writeFile(`${pub}/library-added.json`,JSON.stringify(dates,null,2)+'\n');
report.added=kept;report.rejectedDuringPreparation=rejected;await fs.writeFile(`${dir}/import-report.json`,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({kept:kept.length,rejected:rejected.length}));
