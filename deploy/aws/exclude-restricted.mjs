import {readdir,readFile,writeFile,rm} from 'node:fs/promises';
import path from 'node:path';
export const excludedPath = /(?:^|\/)(?:novaweed|nova-weed|schedule-i|local-schedule-i)(?:[/.\-]|$)/i;
export async function excludeRestricted(root) {
 for (const relative of ['novaweed.html','nova-weed.html','src/novaweed','content/novaweed','content/schedule-i','content/local-schedule-i']) {
  await rm(path.join(root,relative),{recursive:true,force:true});
 }
 async function walk(dir) {
  for(const e of await readdir(dir,{withFileTypes:true})) {
   const file=path.join(dir,e.name);
   if(e.isDirectory()) {if(e.name!=='vendor')await walk(file);continue}
   if(e.name.endsWith('.json')) {
    let data;try{data=JSON.parse(await readFile(file,'utf8'))}catch{continue}
    if(Array.isArray(data)){
     const clean=data.filter(row=>!row||typeof row!=='object'||!/(?:nova.?weed|schedule.?i\b|casino|blackjack|roulette|poker|gambling|weed.?inc|drug.?dealer)/i.test(JSON.stringify(row)));
     if(clean.length!==data.length)await writeFile(file,JSON.stringify(clean));
    }
   }
  }
 }
 await walk(root);
 const revamp=path.join(root,'src/shop-revamp.js');
 let js=await readFile(revamp,'utf8');
 js=js.replace(/function gamble\(host,ctx,refresh\)\{[\s\S]*?\n\}/,'function gamble(host,ctx,refresh){\n const section=node("section","shop-games");section.hidden=true;host.append(section);\n}');
 await writeFile(revamp,js);
 const app=path.join(root,'src/shop-app.mjs');
 js=await readFile(app,'utf8');
 js=js.replace("const TABS=[","const TABS=[");
 if(!js.includes('for(let i=TABS.length-1;i>=0;i--)'))js=js.replace("const ALIAS=", 'for(let i=TABS.length-1;i>=0;i--)if(TABS[i].id==="casino")TABS.splice(i,1);\nconst ALIAS=');
 await writeFile(app,js);
 const html=path.join(root,'shop.html');
 const source=await readFile(html,'utf8').catch(()=>null);
 if(source!==null)await writeFile(html,source.replace(/<button data-jump="gambling"[^>]*>[\s\S]*?<\/button>/g,''));
}
