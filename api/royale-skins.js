import {publicSkins,manageSkins,localDatabase} from '../server/royale-skins.mjs';
import {services} from '../server/voice-service.js';
// Without the server's credentials this is somebody's own computer. It gets its own test
// shop, kept in a local file, and never touches the real one.
let test;
async function testShop(){
 if(test)return test;
 const [{readFileSync,writeFileSync,mkdirSync},{fileURLToPath}]=await Promise.all([import('node:fs'),import('node:url')]);
 const folder=fileURLToPath(new URL('../node_modules/.cache/',import.meta.url)),file=folder+'nova-royale-skins.json';
 return test=localDatabase(()=>{try{return JSON.parse(readFileSync(file,'utf8'))}catch{return null}},data=>{mkdirSync(folder,{recursive:true});writeFileSync(file,JSON.stringify(data))});
}
const here=req=>!process.env.FIREBASE_SERVICE_ACCOUNT_JSON&&process.env.NODE_ENV!=='production'&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket?.remoteAddress)&&/^((nova\.)?localhost|127\.0\.0\.1)(:\d+)?$/.test(String(req.headers?.host||''));
async function body(req){
 if(req.body!==undefined)return typeof req.body==='string'?JSON.parse(req.body):req.body;
 let size=0;const chunks=[];for await(const c of req){size+=c.length;if(size>2e6)throw Error('Request too large.');chunks.push(c)}
 return JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}');
}
export default async function handler(req,res){
 const json=(status,data,cache='no-store')=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control',cache);res.end(JSON.stringify(data))};
 const local=here(req);
 if(req.method==='GET'){
  if(!local&&!process.env.FIREBASE_SERVICE_ACCOUNT_JSON)return json(200,{skins:[]});
  const query=Object.fromEntries(new URL(req.url,'http://nova.internal').searchParams);
  let out;try{out=await publicSkins({db:local?await testShop():(await services(false)).db,query})}catch{return json(503,{error:'The Item Shop could not load made skins.'})}
  if(out.json)return json(200,out.json,'private, max-age=20');
  if(out.status!==200)return json(out.status,{error:'Not found.'});
  res.statusCode=200;res.setHeader('Content-Type',out.type);res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Length',out.bytes.length);
  // Addresses contain the file's fingerprint, so a browser can keep them for good.
  res.setHeader('Cache-Control',out.forever?'private, max-age=31536000, immutable':'no-store');return res.end(out.bytes);
 }
 // The real shop is changed through owner-control, which checks who is asking.
 if(req.method!=='POST')return json(405,{error:'Unsupported request method.'});
 if(!local||String(req.headers.host).startsWith('nova.'))return json(403,{error:'Sign in as staff to change the shop.'});
 if(!/^application\/json/i.test(req.headers['content-type']||''))return json(415,{error:'Send JSON.'});
 try{return json(200,await manageSkins({db:await testShop(),uid:'local-test',b:await body(req)}))}catch(e){return json(400,{error:e.message})}
}
