import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const root=new URL('../Public/',import.meta.url),json=async p=>JSON.parse(await readFile(new URL(p,root),'utf8'));
test('DuckMath import accounts for the full source catalog and keeps Nova IDs unique',async()=>{
 const games=await json('library-games.json'),report=await json('content/duckmath-import/import-report.json'),source=await json('content/duckmath-import/source-catalog.json');
 assert.equal(report.scanned,source.length);assert.equal(report.added.length+report.skipped.length,source.length);assert.equal(new Set(games.map(g=>String(g.id))).size,games.length);
 const imported=games.filter(g=>g.source?.provider==='duckmath');assert.equal(imported.length,report.added.length);assert.equal(new Set(imported.map(g=>g.source.id)).size,imported.length);assert.equal(new Set(imported.map(g=>g.url)).size,imported.length);
 for(const item of report.added)assert.ok(imported.some(g=>g.id===item.id&&g.url===item.url&&g.art===item.art));
});
test('all imported games have a local raster cover and a checked HTTPS game entry',async()=>{
 const games=(await json('library-games.json')).filter(g=>g.source?.provider==='duckmath'),report=await json('content/duckmath-import/import-report.json'),dates=await json('library-added.json');
 for(const g of games){assert.equal(new URL(g.url).protocol,'https:');assert.ok(g.art.startsWith('content/duckmath-import/covers/'));const image=await readFile(new URL(g.art,root));assert.ok(image.length>100);assert.ok(['png','jpg','webp','gif'].includes(g.art.split('.').at(-1)));assert.ok(dates['game:'+g.id]);assert.equal(report.added.find(v=>v.id===g.id).entryStatus,200)}
});
test('unlisted entries and reviewed existing title aliases are not imported',async()=>{
 const source=await json('content/duckmath-import/source-catalog.json'),games=(await json('library-games.json')).filter(g=>g.source?.provider==='duckmath');
 for(const row of source.filter(g=>g.is_listed===false||['among-us','moto-x3m-spooky-land','learn-2-fly-2','thorns-and-ballons','library','cloud'].includes(g.title)))assert.ok(!games.some(g=>g.source.id===row.id),row.title);
});
