// Profile picture / banner uploads and saving, shared by Settings and Nova Chat.
// 1) Images are resized in the browser so they always fit what the database accepts (instead of
//    refusing anything over 70 KB).
// 2) If Nova's server can't be reached, your name, bio and picture are saved straight to your own
//    Firebase profile (the database rules allow this for your own account), so changes still apply.
import {auth,db} from './account-firebase.js';
const FB_DATABASE='https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
export const MAX_STORED_IMAGE=95000;   // characters; the rules cap stored pictures just under 100,000

// True when the error means "the server is unreachable", not "the server said no".
export function serverUnreachable(e){
 if(!e)return false;
 if(e.timedOut||e.name==='TypeError'||/failed to fetch|network|load failed|unavailable/i.test(e.message||''))return true;
 return !e.status||e.status>=500||e.status===404||e.status===405;
}

const readDataURL=file=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('That file could not be read.'));r.readAsDataURL(file)});

// Resize (cover-crop) an image file into a data URL that fits in `maxChars`.
// kind: 'avatar' (square) or 'banner' (wide). Animated GIFs are kept as-is when small enough.
export async function shrinkImage(file,{kind='avatar',maxChars=MAX_STORED_IMAGE}={}){
 if(!file)throw Error('Choose an image first.');
 if(!/^image\/(png|jpeg|webp|gif)$/.test(file.type))throw Error('Choose a PNG, JPG, WebP or GIF image.');
 if(file.type==='image/gif'){
  const url=await readDataURL(file);
  if(url.length<=maxChars)return url;
  // A big GIF can't be shrunk without losing its animation: use its first frame instead.
 }
 if(file.size>20*1024*1024)throw Error('Choose an image under 20 MB.');
 let bitmap;try{bitmap=await createImageBitmap(file)}catch{throw Error('That image could not be opened. Try a PNG or JPG.')}
 const [W,H]=kind==='banner'?[960,320]:[256,256];
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 const webp=canvas.toDataURL('image/webp').startsWith('data:image/webp');
 let scale=1,quality=.86,url='';
 try{
  for(let i=0;i<12;i++){
   const w=Math.max(48,Math.round(W*scale)),h=Math.max(48,Math.round(H*scale));canvas.width=w;canvas.height=h;
   const s=Math.max(w/bitmap.width,h/bitmap.height),dw=bitmap.width*s,dh=bitmap.height*s;
   ctx.clearRect(0,0,w,h);ctx.drawImage(bitmap,(w-dw)/2,(h-dh)/2,dw,dh);
   url=canvas.toDataURL(webp?'image/webp':'image/jpeg',quality);
   if(url.length<=maxChars)break;
   if(quality>.5)quality-=.12;else{quality=.78;scale*=.8}
  }
 }finally{bitmap.close?.()}
 if(url.length>maxChars)throw Error('That image is too detailed to store. Try another image or paste an image link.');
 return url;
}

// Save name / bio / picture (and chat status) straight to your own Firebase profile.
export async function saveProfileDirect({name,bio,photo,status,novaTag}={}){
 await auth.authStateReady?.();const uid=auth.currentUser?.uid;if(!uid||auth.currentUser.isAnonymous)throw Error('Sign in to Nova first.');
 if(name!=null&&!/^.{2,24}$/u.test(name))throw Error('Use 2–24 characters for your name.');
 if(photo!=null&&String(photo).length>=100000)throw Error('That picture is too large. Upload it again so Nova can shrink it.');
 const {ref,update}=await import(FB_DATABASE);
 const chat={};if(name!=null)chat.name=name;if(bio!=null)chat.bio=String(bio).slice(0,240);if(photo!=null)chat.photo=photo;
 if(['online','offline','dnd'].includes(status))chat.status=status;if(typeof novaTag==='boolean')chat.novaTag=novaTag;
 const account={updatedAt:Date.now()};if(name!=null)account.name=name;if(photo!=null)account.photo=photo;
 await Promise.all([update(ref(db,'novaChatV2/profiles/'+uid),chat),update(ref(db,'novaAccounts/'+uid),account)]);
 return {direct:true};
}

// Try the server first (it also handles usernames, banners and moderation); fall back to a direct save
// only when the server is unreachable. Returns {direct:true} when the fallback was used.
export async function saveProfile(serverCall,fields){
 try{await serverCall();return {direct:false}}
 catch(e){if(!serverUnreachable(e))throw e;await saveProfileDirect(fields);return {direct:true}}
}
