import {build} from 'esbuild';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(fileURLToPath(new URL('../Public/',import.meta.url)));
export async function buildNovaWeed(outfile=path.join(root,'src/novaweed/island-runtime.js')){
 const result=await build({entryPoints:[path.join(root,'src/novaweed/main.mjs')],outfile,bundle:true,format:'iife',target:'chrome100',minify:true,legalComments:'inline',metafile:true,plugins:[{name:'nova-local-assets',setup(b){b.onResolve({filter:/.*/},args=>{
  if(args.kind==='entry-point')return;
  if(/^https?:/.test(args.path))return {path:args.path,external:true};
  const clean=args.path.split('?')[0];
  // Account networking stays lazy and uses its existing Nova session modules.
  if(args.kind==='dynamic-import'&&clean.includes('novaflip/'))return {path:args.path,external:true};
  if(clean.startsWith('/'))return {path:path.join(root,clean.slice(1))};
  if(clean.startsWith('.'))return {path:path.resolve(args.resolveDir,clean)};
 })}}]});
 return result.metafile;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const meta=await buildNovaWeed();console.log('Built Nova Weed startup bundle from '+Object.keys(meta.inputs).length+' local modules.');
}
