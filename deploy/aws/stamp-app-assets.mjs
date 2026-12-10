import {createHash} from 'node:crypto';
import {readdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
export function stampAssetReferences(source,revision,html=false){
 const stamp=url=>/^(?:https?:|data:|blob:|#)/i.test(url)?url:url.replace(/[?].*$/,'')+'?v='+encodeURIComponent(typeof revision==='function'?revision(url):revision);
 if(html)return source.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=["'])([^"']+\.(?:m?js|css)(?:\?[^"']*)?)(["'])/gi,(_,a,url,b)=>a+stamp(url)+b);
 return source.replace(/(\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)(["'])(\.{1,2}\/[^"']+\.(?:m?js|css)(?:\?[^"']*)?)\2/g,(_,prefix,quote,url)=>prefix+quote+stamp(url)+quote).replace(/(["'])(\/src\/[^"']+\.(?:m?js|css)(?:\?[^"']*)?)\1/g,(_,quote,url)=>quote+stamp(url)+quote);
}
// A release should invalidate only resources whose content or dependencies changed.
export async function stampAppAssets(root,revision,nested=false){
 root=path.resolve(root);const files=new Map();
 async function collect(dir,deep){for(const entry of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory()){if(deep||entry.name==='src')await collect(file,true);continue}if(/\.(?:html|m?js|css)$/.test(entry.name))files.set(file,{source:await readFile(file,'utf8'),deps:new Set(),missing:false});}}
 await collect(root,nested);
 const target=(file,url)=>{const clean=url.split(/[?#]/)[0];const resolved=path.resolve(clean.startsWith('/')?root:path.dirname(file),clean.replace(/^\//,''));return resolved.startsWith(root+path.sep)?resolved:null;};
 for(const [file,item]of files)stampAssetReferences(item.source,url=>{const dependency=target(file,url);if(files.has(dependency))item.deps.add(dependency);else item.missing=true;return '';},file.endsWith('.html'));
 const hashes=new Map();
 for(const file of files.keys()){const visited=new Set(),pending=[file];while(pending.length){const next=pending.pop();if(visited.has(next))continue;visited.add(next);pending.push(...files.get(next).deps);}const hash=createHash('sha256');for(const dependency of [...visited].sort()){const item=files.get(dependency);hash.update(path.relative(root,dependency));hash.update('\0');hash.update(item.source);if(item.missing)hash.update(String(revision));hash.update('\0');}hashes.set(file,hash.digest('hex').slice(0,20));}
 for(const [file,item]of files){const next=stampAssetReferences(item.source,url=>hashes.get(target(file,url))||revision,file.endsWith('.html'));if(next!==item.source)await writeFile(file,next);}
}
