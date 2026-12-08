import {createHash} from 'node:crypto';
import {song,validId} from './music-core.mjs';
export async function musicSharing({action,b,db,uid,account,time}){
 if(!['createShare','openShare','sendShare'].includes(action))return null;
 const root='novaMusic/shares/';
 if(action==='createShare'){
  let tracks,name,kind;
  if(b.playlistId){if(!validId(b.playlistId))throw Error('Choose a playlist.');const p=(await db.ref('novaMusic/libraries/'+uid+'/playlists/'+b.playlistId).get()).val();if(!p)throw Error('Playlist not found.');tracks=Object.values(p.songs||{}).map(song);name=p.name;kind='playlist'}
  else{tracks=[song(b.song)];name=tracks[0].title;kind='song'}
  if(!tracks.length||tracks.length>200)throw Error('Share a song or a playlist of up to 200 songs.');
  // Stable IDs make repeated clicks idempotent. A share is a snapshot, never a library capability.
  const id=createHash('sha256').update(uid+JSON.stringify({kind,name,tracks})).digest('hex').slice(0,40);
  await db.ref(root+id).set({owner:uid,from:String(account.name||'Nova member').slice(0,100),kind,name:String(name).slice(0,80),tracks,createdAt:time});return {id};
 }
 if(!/^[a-f0-9]{40}$/.test(b.id||''))throw Error('This music link is invalid.');
 const share=(await db.ref(root+b.id).get()).val();if(!share)throw Error('This shared music is unavailable.');
 if(action==='openShare')return {share:{id:b.id,kind:share.kind,name:share.name,from:share.from,tracks:Object.values(share.tracks||{})}};
 if(share.owner!==uid)throw Error('Share your own music link.');
 if(!validId(b.uid)||b.uid===uid)throw Error('Choose a Nova friend.');
 const [a,c,blockA,blockB]=await Promise.all([db.ref('novaChatV2/friends/'+uid+'/'+b.uid).get(),db.ref('novaChatV2/friends/'+b.uid+'/'+uid).get(),db.ref('novaChatV2/blocks/'+uid+'/'+b.uid).get(),db.ref('novaChatV2/blocks/'+b.uid+'/'+uid).get()]);
 if(!a.val()||!c.val()||blockA.exists()||blockB.exists())throw Error('Choose a current Nova friend.');
 const rate=db.ref('novaMusic/shareRate/'+uid);const r=await rate.transaction(v=>{if(v&&time-v.start<60000&&v.count>=10)return;return !v||time-v.start>=60000?{start:time,count:1}:{...v,count:v.count+1}});if(!r.committed)throw Error('Please wait before sending more music.');
 const messageId='music-share-'+createHash('sha256').update(uid+b.id).digest('hex').slice(0,40);
 await db.ref('novaChatV2/botMessages/'+b.uid+'/'+messageId).set({author:'nova-bot',kind:'music-share',shareId:b.id,subject:share.name,text:share.from+' wants you to listen to '+share.name,createdAt:time});return {ok:true};
}
