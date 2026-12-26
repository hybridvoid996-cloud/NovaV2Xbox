// Skins, pickaxes, back bling and gliders published from the Manager System, and the
// Item Shop staff picked. They live under novaRoyaleSkins, which the
// database rules leave closed, so only this server can read or change them.
import {createHash,randomInt} from 'node:crypto';
const root='novaRoyaleSkins',PART=600_000,MAX=12_000_000,ICON=200_000,LIMIT=200,HOUR=3_600_000;
export const kinds=['skin','tool','pack','glider'],EACH=10,DAY=864e5;
// Emotes and wraps are built into the game, so staff can sell them but not publish them.
const later=['emote','wrap'],shelves=[...kinds,...later];
export const rarities=['common','uncommon','rare','epic','legendary'];
const fail=message=>{throw Error(message)};
const line=(value,max)=>String(value??'').normalize('NFC').replace(/[\p{C}<>]/gu,'').replace(/\s+/g,' ').trim().slice(0,max);
const letters=n=>Array.from({length:n},()=>String.fromCharCode(97+randomInt(26))).join('');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,40);
const key=value=>typeof value==='string'&&/^[a-z0-9-]{1,40}$/.test(value)?value:fail('That item was not found.');
// Players' purchases are stored under these ids, and the rules allow letters and dashes only.
export const skinId=name=>'made-'+(name.normalize('NFKD').toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-+|-+$/g,'').slice(0,16).replace(/-+$/,'')||'skin')+'-'+letters(4);

function details(b){
 const name=line(b.name,24),price=Number(b.price);
 const type=b.type??'skin';if(!kinds.includes(type))fail('Pick what kind of item this is.');
 if(!name)fail('Give it a name.');
 if(!rarities.includes(b.rarity))fail('Pick a rarity.');
 if(!Number.isInteger(price)||price<0||price>10000)fail('The price must be between 0 and 10,000 V-Bucks.');
 const c=b.credit??{},credit={title:line(c.title,120),author:line(c.author,120),license:line(c.license,120),source:line(c.source,300)};
 if(/BY-NC-ND|BY-ND|NODERIV/i.test(credit.license))fail("This model's licence doesn't allow changed versions.");
 if(credit.source&&!/^https?:\/\//i.test(credit.source))credit.source='';
 return {type,name,rarity:b.rarity,price,credit};
}
const webp=bytes=>bytes.length>12&&bytes.toString('latin1',0,4)==='RIFF'&&bytes.toString('latin1',8,12)==='WEBP';
// The page already checked the skin. This makes sure the file really is one of its files.
export function inspect(bytes,type='skin'){
 const bad=()=>fail("This file wasn't made by the Manager System.");
 if(bytes.length<28||bytes.readUInt32LE(0)!==0x46546c67||bytes.readUInt32LE(8)!==bytes.length)bad();
 const length=bytes.readUInt32LE(12);if(length>bytes.length-20||bytes.readUInt32LE(16)!==0x4e4f534a)bad();
 let doc;try{doc=JSON.parse(bytes.toString('utf8',20,20+length))}catch{bad()}
 if(doc?.asset?.generator!=='Nova Skin Maker'||!Array.isArray(doc.nodes)||(doc.skins?.length??0)!==(type==='skin'?1:0))bad();
 // Everything has to be inside the file. Nothing may point at another address.
 if([...(doc.buffers??[]),...(doc.images??[])].some(x=>x.uri!==undefined)||doc.buffers?.length!==1)bad();
 if((doc.extensionsUsed??[]).some(x=>x!=='EXT_texture_webp'))bad();
 for(const image of doc.images??[]){const v=doc.bufferViews?.[image.bufferView],at=28+length+(v?.byteOffset??0);if(image.mimeType!=='image/webp'||!v||!webp(bytes.subarray(at,at+v.byteLength)))bad()}
 if(type==='skin'){const joints=new Set((doc.skins[0].joints??[]).map(i=>String(doc.nodes[i]?.name).replace(/_0\d+$/,'')));
 for(const k of ['pelvis','head','spine_01','hand_l','hand_r','foot_l','foot_r','index_01_l','thumb_01_r'])if(!joints.has(k))bad()}
 const triangles=(doc.meshes??[]).flatMap(m=>m.primitives??[]).reduce((n,p)=>n+(doc.accessors?.[p.indices]?.count??Infinity)/3,0);
 if(!(triangles>0))bad();
 if(triangles>(type==='skin'?250000:80000))fail('This has too much detail for a match. Pick a lighter model.');
}
const value=async ref=>(await ref.get()).val();
const shown=s=>({id:s.id,type:s.type??'skin',name:s.name,rarity:s.rarity,price:s.price,file:s.file,parts:s.parts,size:s.size,icon:s.icon,at:s.at,changed:s.changed,live:s.live!==false,author:s.credit?.author??'',source:s.credit?.source??'',license:s.credit?.license??''});
// The shop staff picked: up to ten ids of each kind. Realtime Database drops empty lists.
const chosen=s=>s&&{day:s.day,keep:s.keep===true,items:Object.fromEntries(shelves.filter(k=>kinds.includes(k)||s.items?.[k]).map(k=>[k,Object.values(s.items?.[k]??{})]))};
const withShop=(skins,s)=>s?{skins,shop:chosen(s)}:{skins};
let shelf=null;
export async function manageSkins({db,uid,b,now=Date.now()}){
 const at=path=>db.ref(root+'/'+path),{op}=b;
 const log=(what,id,name)=>at('log/'+now+'-'+letters(4)).set({at:now,by:uid,what,id,name});
 const changed=()=>{shelf=null};
 if(op==='list')return withShop(Object.values(await value(at('list'))??{}).sort((a,c)=>c.at-a.at).map(shown),await value(at('shop')));
 if(op==='shop'){
  if(b.items===null){await at('shop').remove();await log('random shop','shop','Item Shop');changed();return {shop:null}}
  const items={};
  for(const k of shelves){if(later.includes(k)&&!b.items?.[k])continue;const ids=b.items?.[k]??[];if(!Array.isArray(ids)||ids.length>EACH)fail('The shop has room for '+EACH+' items of each kind.');items[k]=ids.map(key);if(new Set(ids).size!==ids.length)fail('The same item is in the shop twice.')}
  if(!shelves.some(k=>items[k]?.length))fail('Put at least one item in the shop.');
  const shop={items,keep:b.keep===true,day:Math.floor(now/DAY),at:now,by:uid};
  await at('shop').set(shop);await log('edit shop','shop','Item Shop');changed();return {shop:chosen(shop)};
 }
 if(op==='begin'){
  const info=details(b),size=Number(b.size),icon=Buffer.from(String(b.icon??''),'base64');
  if(!Number.isInteger(size)||size<1000)fail('The file is empty.');
  if(size>MAX)fail('This is too big. The limit is '+MAX/1e6+' MB.');
  if(!webp(icon)||icon.length>ICON)fail('The shop picture is missing or too big.');
  const list=await value(at('list'))??{};
  let id=null;
  if(b.id){id=key(b.id);const old=list[id]??fail('That item was deleted. Publish it as a new one.');
   // Players' balances count what they own at today's price, so raising it would take V-Bucks from them.
   if(info.price>old.price)fail('This costs '+old.price.toLocaleString('en-US')+' V-Bucks now, and the price can only go down once people can buy it.');
   if(info.type!==(old.type??'skin'))fail('This is already in the shop as another kind of item. Publish it as a new one.');
  }else if(Object.keys(list).length>=LIMIT)fail('The shop already has '+LIMIT+' made items. Delete one first.');
  const waiting=await value(at('uploads'))??{};
  for(const [old,u] of Object.entries(waiting))if(now-u.at>HOUR)await Promise.all([at('uploads/'+old).remove(),at('uploadParts/'+old).remove()]);
  const upload=letters(20),parts=Math.ceil(size/PART);
  await at('uploads/'+upload).set({by:uid,at:now,id,size,parts,info,icon:icon.toString('base64')});
  return {upload,parts,part:PART};
 }
 if(op==='part'||op==='finish'){
  const upload=key(b.upload),u=await value(at('uploads/'+upload));
  if(!u||u.by!==uid||now-u.at>HOUR)fail('The upload expired. Press Publish again.');
  if(op==='part'){
   const n=Number(b.n),bytes=Buffer.from(String(b.data??''),'base64');
   if(!Number.isInteger(n)||n<0||n>=u.parts||bytes.length!==Math.min(PART,u.size-n*PART))fail('Part of it got lost. Press Publish again.');
   await at('uploadParts/'+upload+'/p'+n).set(bytes.toString('base64'));return {ok:true};
  }
  const stored=await value(at('uploadParts/'+upload))??{},pieces=Array.from({length:u.parts},(_,n)=>Buffer.from(stored['p'+n]??'','base64')),bytes=Buffer.concat(pieces);
  if(bytes.length!==u.size)fail('Part of it got lost. Press Publish again.');
  inspect(bytes,u.info.type);
  const icon=Buffer.from(u.icon,'base64'),file=sha(bytes);let id=u.id,old=null;
  if(id)old=await value(at('list/'+id))??fail('That item was deleted. Publish it as a new one.');
  else do id=skinId(u.info.name);while(await value(at('list/'+id)));
  if(old&&u.info.price>old.price)fail('The price can only go down.');
  await at('files/'+file).set(stored);
  await at('icons/'+id).set(u.icon);
  // The skin appears in the shop only now, when all of it is stored.
  await at('list/'+id).set({id,...u.info,file,parts:u.parts,size:u.size,icon:sha(icon).slice(0,12),at:old?.at??now,changed:now,by:old?.by??uid,live:old?old.live!==false:true});
  await Promise.all([at('uploads/'+upload).remove(),at('uploadParts/'+upload).remove(),log(old?'update':'publish',id,u.info.name)]);
  if(old&&old.file!==file)await sweep(old.file);
  // A shop that staff picked gets the new item too, in front.
  const mine=old?null:chosen(await value(at('shop')));
  if(mine&&(mine.keep||mine.day===Math.floor(now/DAY)))await at('shop/items/'+u.info.type).set([id,...mine.items[u.info.type]].slice(0,EACH));
  changed();return {skin:shown(await value(at('list/'+id)))};
 }
 if(op==='live'||op==='delete'){
  const id=key(b.id),old=await value(at('list/'+id))??fail('That item was already deleted.');
  if(op==='live')await at('list/'+id+'/live').set(b.live===true);
  else{await at('list/'+id).remove();await at('icons/'+id).remove();await sweep(old.file)}
  await log(op==='delete'?'delete':b.live===true?'put back':'take out',id,old.name);changed();return {ok:true};
 }
 fail('Unknown skin action.');
 // Two skins can share one file, so only remove it when nobody uses it.
 async function sweep(file){if(!Object.values(await value(at('list'))??{}).some(s=>s.file===file))await at('files/'+file).remove()}
}

// ---------- what players download ----------
const kept=new Map();let weight=0;
function keep(name,bytes){
 kept.set(name,bytes);weight+=bytes.length;
 for(const [k,v] of kept){if(weight<=48e6)break;kept.delete(k);weight-=v.length}
 return bytes;
}
export async function publicSkins({db,query,now=Date.now()}){
 if(query.file!==undefined){
  const file=/^[0-9a-f]{40}$/.test(query.file)?query.file:null,part=/^\d{1,2}$/.test(query.part??'')?query.part:null;
  if(!file||part===null)return {status:400};
  const name=file+'/p'+Number(part);let bytes=kept.get(name);
  if(!bytes){const text=await value(db.ref(root+'/files/'+name));if(!text)return {status:404};bytes=keep(name,Buffer.from(text,'base64'))}
  return {status:200,bytes,type:'application/octet-stream',forever:true};
 }
 if(query.icon!==undefined){
  if(!/^[a-z-]{1,32}$/.test(query.icon))return {status:400};
  const text=await value(db.ref(root+'/icons/'+query.icon));
  return text?{status:200,bytes:Buffer.from(text,'base64'),type:'image/webp',forever:!!query.v}:{status:404};
 }
 if(!shelf||shelf.db!==db||now-shelf.at>20_000)shelf={db,at:now,json:withShop(Object.values(await value(db.ref(root+'/list'))??{}).map(shown),await value(db.ref(root+'/shop')))};
 return {status:200,json:shelf.json};
}

// ---------- a stand-in database for this computer ----------
export function localDatabase(load=()=>null,save=()=>{}){
 let data=load()??{};
 const walk=path=>path.split('/').filter(Boolean);
 const read=path=>walk(path).reduce((o,k)=>o?.[k],data);
 const write=(path,v)=>{const keys=walk(path),last=keys.pop();let o=data;for(const k of keys)o=o[k]??={};if(v===null)delete o[last];else o[last]=structuredClone(v);save(data)};
 return {ref:path=>({get:async()=>{const v=read(path);const empty=v===undefined||v&&typeof v==='object'&&!Object.keys(v).length;return {val:()=>empty?null:structuredClone(v),exists:()=>!empty}},set:async v=>write(path,v),remove:async()=>write(path,null)})};
}
