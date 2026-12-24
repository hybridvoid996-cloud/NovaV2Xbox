import {registerHooks} from "node:module";
import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
const hooks=registerHooks({resolve(id,ctx,next){
  if(id.startsWith("/vendor/"))return {url:new URL("../Public"+id,import.meta.url).href,shortCircuit:true};
  return next(id,ctx)
}});
const {GLTFLoader}=await import("/vendor/three/addons/loaders/GLTFLoader.js");
const {open,build,pack}=await import("../Public/stride/skin-intake.mjs");
const {catalog,cosmetic,picture,restock}=await import("../Public/stride/catalog.mjs");
const {rarities:pageRarities,admit}=await import("../Public/stride/made.mjs?v=3");
const offline=await import("../Public/stride/made.mjs?down");
const {balance,owns,purchase}=await import("../Public/stride/wallet.mjs");
hooks.deregister();
const {manageSkins,publicSkins,localDatabase,rarities,skinId,inspect}=await import("../server/royale-skins.mjs");
const {createHandler}=await import("../api/owner-control.js");
const {default:endpoint}=await import("../api/royale-skins.js");
globalThis.self=globalThis;
globalThis.Image=class{height=1;set src(value){queueMicrotask(()=>this.onload())}};
globalThis.createImageBitmap=async()=>({width:1,height:1});
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})};
const loader=new GLTFLoader();
const icon=readFileSync(new URL("../Public/stride/shop/aura.webp",import.meta.url));
const source=readFileSync(new URL("../Public/stride/shop/aura.glb",import.meta.url));
const skin=await open(source.buffer.slice(source.byteOffset,source.byteOffset+source.length),loader);
const glb=Buffer.from(await pack(build(skin),async()=>({bytes:new Uint8Array(icon),alpha:false}),{author:"Someone"}));
const info={name:"Test Skin",rarity:"epic",price:1500,credit:{author:"Someone",license:"CC-BY-4.0"},icon:icon.toString("base64")};
async function publish(db,change={},{uid="boss",bytes=glb,skip=-1,now=Date.now()}={}){
  const ask=b=>manageSkins({db,uid,b,now}),{upload,parts,part}=await ask({op:"begin",...info,size:bytes.length,...change});
  for(let n=0;n<parts;n++)if(n!==skip)await ask({op:"part",upload,n,data:bytes.subarray(n*part,(n+1)*part).toString("base64")});
  return (await ask({op:"finish",upload})).skin;
}
const shelf=async(db,now=Date.now()+1e6*Math.random()+3e4)=>(await publicSkins({db,query:{},now})).json.skins;

test("a published skin can be listed, downloaded and worn",async()=>{
  const db=localDatabase(),s=await publish(db);
  assert.match(s.id,/^made-test-skin-[a-z]{4}$/);assert.ok(s.parts>1);
  const [listed]=await shelf(db);assert.equal(listed.id,s.id);assert.equal(listed.price,1500);
  const real=globalThis.fetch;
  globalThis.fetch=async url=>{const r=await publicSkins({db,query:Object.fromEntries(new URL(url,"http://x").searchParams)});return r.json?Response.json(r.json):new Response(r.bytes??null,{status:r.status})};
  try{
    await restock();assert.equal(catalog.get(s.id).price,1500);assert.match(picture(s.id),/icon=made-test-skin/);
    const model=await cosmetic(loader,s.id);let bones=0;model.traverse(o=>{bones+=!!o.isBone});assert.ok(bones>60);
  }finally{globalThis.fetch=real;catalog.delete(s.id)}
  assert.deepEqual((await publicSkins({db,query:{icon:s.id,v:"1"}})).bytes,icon);
});
test("nothing shows up until the whole skin is stored",async()=>{
  const db=localDatabase();await assert.rejects(publish(db,{}, {skip:0}),/lost/);assert.deepEqual(await shelf(db),[]);
  const {upload}=await manageSkins({db,uid:"boss",b:{op:"begin",...info,size:glb.length}});
  await assert.rejects(manageSkins({db,uid:"other",b:{op:"finish",upload}}),/expired/);
});
test("bad details and files that aren't finished skins are refused",async()=>{
  const db=localDatabase(),no=(change,text,more)=>assert.rejects(publish(db,change,more),text);
  await no({name:" <> "},/name/);await no({rarity:"mythic"},/rarity/);await no({price:-1},/price/);await no({price:12.5},/price/);await no({price:"free"},/price/);
  await no({credit:{license:"CC-BY-NC-ND-4.0"}},/licence/);await no({icon:"aGVsbG8="},/picture/);await no({size:2e7},/too big/);
  await no({},/wasn't made/,{bytes:source});await no({},/wasn't made/,{bytes:Buffer.alloc(4000)});
  const doc=JSON.parse(glb.toString("utf8",20,20+glb.readUInt32LE(12)));doc.images=[{uri:"https://example.com/a.webp",mimeType:"image/webp"}];
  let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc(-json.length&3,32)]);const head=Buffer.from(glb.subarray(0,20)),rest=glb.subarray(20+glb.readUInt32LE(12));head.writeUInt32LE(20+json.length+rest.length,8);head.writeUInt32LE(json.length,12);
  assert.throws(()=>inspect(Buffer.concat([head,json,rest])),/wasn't made/);
  assert.deepEqual(await shelf(db),[]);
});
test("updating keeps the id, and the price only goes down",async()=>{
  const db=localDatabase(),s=await publish(db);
  await assert.rejects(publish(db,{id:s.id,price:1600}),/only go down/);
  const next=await publish(db,{id:s.id,price:900,name:"New Name"});assert.equal(next.id,s.id);assert.equal(next.name,"New Name");assert.equal((await shelf(db)).length,1);
});
test("taking a skin out keeps it for buyers, deleting gives V-Bucks back",async()=>{
  const db=localDatabase(),s=await publish(db),game=new Map();
  admit(game,(await shelf(db))[0]);
  let me=purchase(game,{kills:40,owned:{}},s.id);assert.equal(balance(game,me.kills,me.owned),500);
  await manageSkins({db,uid:"boss",b:{op:"live",id:s.id,live:false}});admit(game,(await shelf(db))[0]);
  assert.equal(game.get(s.id).retired,true);assert.equal(owns(game,me.owned,s.id),true);assert.equal(balance(game,me.kills,me.owned),500);
  await manageSkins({db,uid:"boss",b:{op:"delete",id:s.id}});assert.deepEqual(await shelf(db),[]);
  game.delete(s.id);assert.equal(balance(game,me.kills,me.owned),2000);
  assert.equal((await db.ref("novaRoyaleSkins/files").get()).val(),null);
});
test("two skins sharing one file don't delete each other's",async()=>{
  const db=localDatabase(),a=await publish(db),b=await publish(db,{name:"Twin"});assert.equal(a.file,b.file);
  await manageSkins({db,uid:"boss",b:{op:"delete",id:a.id}});assert.ok((await db.ref("novaRoyaleSkins/files/"+b.file).get()).exists());
});
test("ids fit the purchase rules and rarities match the page",()=>{
  for(const n of ["Aura","123","Ünï Çødé 99","A very very long skin name"])assert.match(skinId(n),/^[a-z-]{1,32}$/);
  assert.deepEqual(rarities,Object.keys(pageRarities));
  const c=new Map([["aura",{price:800}]]);for(const id of ["aura","made-../x","made-A"])admit(c,{id,rarity:"rare",price:0,live:true});assert.equal(c.size,1);assert.equal(c.get("aura").price,800);
});
function call(fn,{method="POST",url="/",headers={},body,address="127.0.0.1"}){
  return new Promise((ok,no)=>{const res={statusCode:200,head:{},setHeader(k,v){this.head[k]=v},end(t){ok({status:this.statusCode,data:t&&JSON.parse(t)})}};Promise.resolve(fn({method,url,headers,body,socket:{remoteAddress:address}},res)).catch(no)});
}
test("on the real server only owners and admins get through",async()=>{
  for(const [role,status] of [["member",403],["moderator",403],["admin",200],["owner",200]]){
    const db=localDatabase(()=>({novaChatV2:{roles:{u1:role}},novaAccounts:{u1:{name:"Test"}}}));
    db.ref=(old=>path=>({...old(path),transaction:async()=>({committed:false}),update:async()=>{},push:async()=>{}}))(db.ref);
    const handler=createHandler(async()=>({db,auth:{verifyIdToken:async()=>({uid:"u1",firebase:{sign_in_provider:"password"}})}}));
    const r=await call(handler,{headers:{authorization:"Bearer x"},body:{action:"royaleSkins",op:"list"}});
    assert.equal(r.status,status,role+": "+JSON.stringify(r.data));
    if(status===403)assert.match(r.data.error,/Only owners and admins/);else assert.deepEqual(r.data,{skins:[]});
  }
});
test("the test shop only answers this computer",async()=>{
  const ask=more=>call(endpoint,{body:{op:"nothing"},headers:{host:"localhost:8780","content-type":"application/json"},...more});
  assert.equal((await ask()).status,400);
  assert.equal((await ask({address:"203.0.113.5"})).status,403);
  assert.equal((await ask({headers:{host:"nova.example.com","content-type":"application/json"}})).status,403);
  assert.equal((await ask({headers:{host:"localhost:8780","content-type":"text/plain"}})).status,415);
  process.env.FIREBASE_SERVICE_ACCOUNT_JSON="{}";try{assert.equal((await ask()).status,403)}finally{delete process.env.FIREBASE_SERVICE_ACCOUNT_JSON}
});
test("the game opens without published skins when the server is down",async()=>{
  const real=globalThis.fetch,shop=new Map();globalThis.fetch=async()=>{throw TypeError("offline")};
  try{await offline.stock(shop)}finally{globalThis.fetch=real}assert.equal(shop.size,0);
});
test("the live web server routes and reads the skin address",async()=>{
  const {createProductionServer}=await import("../server/production.mjs");
  const server=await createProductionServer();await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const mode=process.env.NODE_ENV;process.env.NODE_ENV="production";
  try{const at="http://127.0.0.1:"+server.address().port+"/api/royale-skins",r=await fetch(at);assert.equal(r.status,200);assert.deepEqual(await r.json(),{skins:[]});
    assert.equal((await fetch(at,{method:"POST",headers:{"content-type":"application/json"},body:'{"op":"list"}'})).status,403);
  }finally{if(mode===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=mode;server.closeAllConnections();server.close()}
});
