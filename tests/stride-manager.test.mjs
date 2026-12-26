import {registerHooks} from "node:module";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const hooks=registerHooks({resolve(id,ctx,next){
  if(id.startsWith("/vendor/"))return {url:new URL("../Public"+id,import.meta.url).href,shortCircuit:true};
  return next(id,ctx)
}});
const T=await import("/vendor/three/three.module.min.js"),{GLTFLoader}=await import("/vendor/three/addons/loaders/GLTFLoader.js");
const {read,stand,pack,build}=await import("../Public/stride/skin-intake.mjs?v=7");
const {guess,buildItem}=await import("../Public/stride/item-intake.mjs");
const {catalog,cosmetic,restock}=await import("../Public/stride/catalog.mjs");
const {glider,isGlider}=await import("../Public/stride/gliders.mjs");
const {kinds,each,draw,lineup,today,forSale}=await import("../Public/stride/lineup.mjs");
const {shop:sale}=await import("../Public/stride/made.mjs?v=3");
hooks.deregister();
const {manageSkins,publicSkins,localDatabase,inspect}=await import("../server/royale-skins.mjs");
globalThis.self=globalThis;
globalThis.Image=class{height=1;set src(value){queueMicrotask(()=>this.onload())}};
globalThis.createImageBitmap=async()=>({width:1,height:1});
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
const DAY=864e5,loader=new GLTFLoader(),file=name=>readFileSync(new URL("../Public/stride/"+name,import.meta.url));
const load=name=>{const b=file(name);return read(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),loader)};
const icon=readFileSync(new URL("../Public/stride/shop/aura.webp",import.meta.url));
const wrap=async built=>Buffer.from(await pack(built,async()=>({bytes:new Uint8Array(icon),alpha:false})));
async function publish(db,type,bytes,change={},now=Date.now()){
  const ask=b=>manageSkins({db,uid:"boss",b,now}),{upload,parts,part}=await ask({op:"begin",type,name:"Test "+type,rarity:"rare",price:1200,credit:{},icon:icon.toString("base64"),size:bytes.length,...change});
  for(let n=0;n<parts;n++)await ask({op:"part",upload,n,data:bytes.subarray(n*part,(n+1)*part).toString("base64")});
  return (await ask({op:"finish",upload})).skin;
}
// The same model turned over, sideways and huge.
function tumble(model,q=[.5,.5,.5,.5]){const g=new T.Group();g.quaternion.fromArray(q);g.scale.setScalar(80);g.position.set(9,-4,3);g.add(model.gltf.scene);g.updateMatrixWorld(true);model.gltf={...model.gltf,scene:g};return model}

// ---------- the shop ----------
test("every day has up to ten random items of each kind, the same for everyone",()=>{
  const a=draw(catalog,20000),b=draw(new Map([...catalog].reverse()),20000);assert.deepEqual(a,b);
  for(const kind in kinds){assert.equal(a[kind].length,Math.min(each,[...catalog.values()].filter(i=>i.type===kind&&forSale(i)).length));assert.equal(new Set(a[kind]).size,a[kind].length);for(const id of a[kind]){const it=catalog.get(id);assert.equal(it.type,kind);assert.ok(it.price&&!it.admin&&!it.base)}}
  assert.equal(a.skin.length,10);assert.notDeepEqual(a.skin.toSorted(),draw(catalog,20001).skin.toSorted());
  const seen=new Set();for(let d=0;d<40;d++)for(const id of draw(catalog,d).skin)seen.add(id);
  assert.equal(seen.size,[...catalog.values()].filter(i=>i.type==="skin"&&forSale(i)).length,"every outfit gets its turn");
});
test("a new item joins today's shop without reshuffling it",()=>{
  const now=20000*DAY+5e6,before=draw(catalog,20000).skin,more=new Map(catalog).set("made-new-aaaa",{type:"skin",id:"made-new-aaaa",price:900,made:{at:now}});
  assert.deepEqual(draw(more,20000).skin,["made-new-aaaa",...before.slice(0,9)]);
  more.get("made-new-aaaa").retired=true;assert.deepEqual(draw(more,20000).skin,before);
});
test("a shop picked by staff lasts for the day, or until they change it",()=>{
  const now=20000*DAY+5e6,items={skin:["aura","jax","aura","gone","travis-scott","banana"],tool:["banana"]},saved={day:20000,items};
  const {emote,wrap}=draw(catalog,20000);assert.deepEqual(lineup(catalog,saved,now),{skin:["aura","jax"],tool:["banana"],pack:[],glider:[],emote,wrap});
  assert.deepEqual(lineup(catalog,{day:20000,items:{...items,emote:["camp-out","gone"],wrap:[]}},now).emote,["camp-out"]);
  assert.deepEqual(lineup(catalog,saved,now+DAY),draw(catalog,20001));
  assert.deepEqual(lineup(catalog,{...saved,keep:true},now+9*DAY).skin,["aura","jax"]);
  assert.deepEqual(lineup(catalog,null,now),draw(catalog,20000));
  assert.deepEqual(lineup(catalog,{day:20000,items:{skin:["gone"]}},now),draw(catalog,20000));
});
test("the server saves the picked shop and refuses broken ones",async()=>{
  const db=localDatabase(),now=20000*DAY+5e6,ask=(b,t=now)=>manageSkins({db,uid:"boss",b:{op:"shop",...b},now:t}),get=async t=>(await publicSkins({db,query:{},now:t})).json.shop;
  assert.equal(await get(now),undefined);
  await ask({items:{skin:["aura"],tool:[]}});assert.deepEqual(await get(now),{day:20000,keep:false,items:{skin:["aura"],tool:[],pack:[],glider:[]}});
  await ask({items:{skin:[],emote:["camp-out"],wrap:["wrap-tiger"]}});assert.deepEqual((await get(now)).items,{skin:[],tool:[],pack:[],glider:[],emote:["camp-out"],wrap:["wrap-tiger"]});
  await assert.rejects(ask({items:{skin:Array.from({length:11},(_,i)=>"a"+i)}}),/room for 10/);await assert.rejects(ask({items:{skin:["aura","aura"]}}),/twice/);
  await assert.rejects(ask({items:{}}),/at least one/);await assert.rejects(ask({items:{skin:["../x"]}}),/not found/);await assert.rejects(ask({items:{skin:"aura"}}),/room/);
  await ask({items:null});assert.equal(await get(now+1),undefined);
});
test("something published while staff picked the shop goes in front",async()=>{
  const db=localDatabase(),now=20000*DAY+5e6,bytes=await wrap(buildItem(await load("crowbar.glb"),"tool")),tools=Array.from({length:10},(_,i)=>"tool-"+i);
  await manageSkins({db,uid:"boss",now,b:{op:"shop",items:{tool:tools}}});
  const s=await publish(db,"tool",bytes,{},now);assert.deepEqual((await publicSkins({db,query:{},now})).json.shop.items.tool,[s.id,...tools.slice(0,9)]);
  await publish(db,"tool",bytes,{id:s.id,price:900},now);assert.equal((await publicSkins({db,query:{},now})).json.shop.items.tool[0],s.id);
  await publish(db,"tool",bytes,{name:"Later"},now+DAY);assert.equal((await publicSkins({db,query:{},now})).json.shop.items.tool[0],s.id);
});

// ---------- pickaxes, back bling, gliders ----------
test("the kind of item is found from its name or shape",async()=>{
  const axe=await load("crowbar.glb"),chest=await load("chest.glb"),person=await load("shop/aura.glb");
  for(const [model,name,human,kind] of [[axe,"x.glb",false,"tool"],[chest,"x.glb",false,"pack"],[chest,"cool_glider.glb",false,"glider"],[chest,"Back-Bling.glb",false,"pack"],[person,"hammer_girl.glb",true,"skin"],[person,"aura_pickaxe.glb",true,"tool"]]){model.credit.title="";assert.equal(guess(model,name,human),kind,name)}
});
const profile=built=>{const v=[];for(const g of built.groups)for(let i=0;i<g.P.length;i+=3)v.push([g.P[i],g.P[i+1],g.P[i+2]]);return v};
for(const name of ["crowbar.glb","ice-breaker.glb","star.glb"])test(name+" ends up in both hands from any direction",async()=>{
  for(const q of [[0,0,0,1],[.5,.5,.5,.5],[1,0,0,0],[.27,.65,-.27,.65]]){
    const b=buildItem(tumble(await load(name),q),"tool");
    assert.ok(b.grip<.05,"hands miss by "+b.grip);assert.ok(Math.abs(b.box.max.y-b.box.min.y-1.2)<.09);assert.ok(b.box.min.y<-.68&&b.box.min.y>-.8);
    // The working end is on top and points forward.
    const top=profile(b).filter(p=>p[1]>.2),z=top.map(p=>p[2]-.07);assert.ok(Math.max(...z)>=-Math.min(...z)-.02,"points forward");
    const wide=f=>{const p=profile(b).filter(p=>f(p[1]));return Math.max(...p.map(p=>Math.hypot(p[0]-.013,p[2]-.07)))};assert.ok(wide(y=>y>.1)>wide(y=>y<-.25),"head up");
  }
});
test("size, turn and upside down keep the handle in the hands",async()=>{
  const m=await load("ice-breaker.glb");for(const fix of [{turn:90},{size:1.6},{size:.8}])assert.ok(buildItem(m,"tool",fix).grip<.06,JSON.stringify(fix));
  const up=buildItem(m,"tool"),down=buildItem(m,"tool",{flip:true}),wide=(b,f)=>Math.max(...profile(b).filter(p=>f(p[1])).map(p=>Math.hypot(p[0]-.013,p[2]-.07)));
  assert.ok(wide(up,y=>y>.1)>wide(up,y=>y<-.35));assert.ok(wide(down,y=>y>.1)<wide(down,y=>y<-.35));
});
test("back bling rests on the back and gliders hang from the hands",async()=>{
  const chest=await load("chest.glb"),p=buildItem(chest,"pack"),s=p.box.getSize(new T.Vector3());
  assert.ok(Math.abs(Math.max(s.x,s.y,s.z)-.46)<.03);assert.ok(Math.abs(p.box.max.z-.1)<.02);assert.ok(Math.abs(p.box.min.y+p.box.max.y)<.03);
  const g=buildItem(chest,"glider");assert.ok(Math.abs(g.box.min.y+.26)<.03);assert.ok(g.box.max.x-g.box.min.x<=2.45);
  const ride=buildItem(chest,"glider",{ride:true});assert.ok(Math.abs(ride.box.max.y-.36)<.03);assert.equal(ride.extras.ride,true);
  assert.throws(()=>buildItem(chest,"pack",{hidden:new Set(chest.parts.map(p=>p.i))}),/hidden/);
});
test("published items load in the game as what they are",async()=>{
  const db=localDatabase(),real=globalThis.fetch,made=[];
  const chest=await load("chest.glb"),axe=await load("crowbar.glb");
  for(const [type,model,fix] of [["tool",axe],["pack",chest],["glider",chest,{ride:true}]])made.push(await publish(db,type,await wrap(buildItem(model,type,fix))));
  await manageSkins({db,uid:"boss",b:{op:"shop",items:{tool:[made[0].id]},keep:true}});
  globalThis.fetch=async url=>{const r=await publicSkins({db,query:Object.fromEntries(new URL(url,"http://x").searchParams)});return r.json?Response.json(r.json):new Response(r.bytes??null,{status:r.status})};
  try{
    await restock(true);assert.deepEqual(made.map(s=>catalog.get(s.id).type),["tool","pack","glider"]);
    assert.deepEqual(lineup(catalog,sale.saved).tool,[made[0].id]);
    for(const s of made){const m=await cosmetic(loader,s.id);let n=0;m.traverse(o=>{n+=!!o.isMesh;assert.ok(!o.isSkinnedMesh)});assert.ok(n)}
    await manageSkins({db,uid:"boss",b:{op:"delete",id:made[1].id}});await restock(true);assert.equal(catalog.get(made[1].id).retired,true);assert.ok(!catalog.get(made[0].id).retired);
    const w=await glider(loader,made[2].id);assert.equal(w.id,made[2].id);assert.equal(w.ride,true);w.pose(1,1,0);assert.ok(w.root.visible);
    assert.ok(isGlider(made[2].id));assert.ok(!isGlider(made[0].id));assert.equal((await glider({loadAsync:async u=>{const b=file(u.replace("./",""));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),"")}},"made-gone-aaaa")).id,"default-glider");
  }finally{globalThis.fetch=real;for(const s of made)catalog.delete(s.id);sale.saved=null}
});
test("an item can't change its kind or pretend to be another",async()=>{
  const db=localDatabase(),axe=await wrap(buildItem(await load("crowbar.glb"),"tool")),skin=await wrap(build(stand(await load("shop/aura.glb")))),s=await publish(db,"tool",axe);
  assert.equal(s.type,"tool");await assert.rejects(publish(db,"pack",axe,{id:s.id}),/another kind/);
  await assert.rejects(publish(db,"skin",axe),/wasn't made/);await assert.rejects(publish(db,"tool",skin),/wasn't made/);await assert.rejects(publish(db,"hat",axe),/kind/);
  assert.throws(()=>inspect(axe),/wasn't made/);
});
