import {musicSharing} from '../server/music-sharing.mjs';
import {updateMusicLibrary} from '../server/music-library.mjs';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import {services} from '../server/voice-service.js';
import {withSharedBackend} from '../server/shared-backend.mjs';
import {song,key,joinParty,pruneParty,controlParty,MAX_SONGS,validId} from '../server/music-core.mjs';
function partyPayload(code,p,time,known){if(!p)return {code,party:null,serverNow:time};const view={revision:p.revision||0,name:p.name||'Listening together',description:p.description||'',owner:p.owner,members:Object.fromEntries(Object.entries(p.members).map(([uid,m])=>[uid,{...m,seenAt:undefined}])),queue:p.queue||[],messages:Object.values(p.messages||{}).slice(-100),playback:p.playback||null,expiresAt:p.expiresAt};const version=createHash('sha256').update(JSON.stringify(view)).digest('hex');return known===version?{code,unchanged:true,version,serverNow:time}:{code,party:view,version,serverNow:time}}
const rulesChecked=new WeakMap();
async function checkRules(db){if(Date.now()-(rulesChecked.get(db)||0)<60000)return;const {rules}=await db.getRulesJSON();const denied=n=>Object.entries(n||{}).every(([k,v])=>['.read','.write'].includes(k)?v===false:!v||typeof v!=='object'||denied(v));if(rules['.read']!==false||rules['.write']!==false||rules.novaMusic?.['.read']!==false||rules.novaMusic?.['.write']!==false||!denied(rules.novaMusic)||Object.entries(rules).some(([k,v])=>k.startsWith('$')&&!denied(v)))throw Error('Publish the private Nova Music database rules first.');rulesChecked.set(db,Date.now())}
export const createMusicHandler=(service=services,now=Date.now)=>async(req,res)=>{
 const reply=(status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(data))};
 if(req.method!=='POST')return reply(405,{error:'Use POST.'});
 try{
  const {auth,db}=await service(false);let user;try{user=await auth.verifyIdToken((req.headers.authorization||'').replace(/^Bearer /,''),true)}catch{return reply(401,{error:'Sign in to Nova to save music or join a party.'})}
  if(user.firebase?.sign_in_provider==='anonymous')return reply(401,{error:'Sign in to your Nova account.'});
  await checkRules(db);
  const uid=user.uid,account=(await db.ref('novaAccounts/'+uid).get()).val();if(!account)return reply(403,{error:'Complete your Nova account setup.'});
  if((await db.ref('novaControl/siteBans/'+uid).get()).exists())return reply(403,{error:'Your account cannot use this service.'});
  let b=req.body;if(!b){let raw='';for await(const c of req){raw+=c;if(Buffer.byteLength(raw)>250000)return reply(413,{error:'Request too large.'})}b=JSON.parse(raw||'{}')}if(typeof b==='string')b=JSON.parse(b);
  if(b.action==='createPlaylist')b.id=randomUUID();
  let action=b.action;const time=now(),libraryRef=db.ref('novaMusic/libraries/'+uid);
  if(['createShare','openShare','sendShare'].includes(action)){try{return reply(200,await musicSharing({action,b,db,uid,account,time}))}catch(e){return reply(400,{error:e.message})}}
  if(action==='musicFriends'){
   const friends=(await db.ref('novaChatV2/friends/'+uid).get()).val()||{};
   const users=await Promise.all(Object.keys(friends).filter(id=>friends[id]&&validId(id)).slice(0,200).map(async id=>{const [a,c]=await Promise.all([db.ref('novaAccounts/'+id).get(),db.ref('novaChatV2/profiles/'+id).get()]);const p=a.val()||c.val();if(!p)return null;return {uid:id,name:p.name||'Nova friend',photo:p.photo||''};}));return reply(200,{friends:users.filter(Boolean)});
  }
  if(action==='partyInviteWatch'){
   const ref=db.ref('novaMusic/invites/'+uid),pack=v=>{const invites=Object.entries(v||{}).filter(([,i])=>i.expiresAt>now()).map(([id,i])=>({id,...i}));return {invites,version:createHash('sha256').update(JSON.stringify(invites)).digest('hex'),serverNow:now()}};
   const initial=pack((await ref.get()).val());if(initial.version!==b.version||typeof ref.on!=='function')return reply(200,initial);
   const data=await new Promise(resolve=>{let done=false,timer;const finish=v=>{if(done)return;done=true;clearTimeout(timer);ref.off('value',changed);res.off?.('close',closed);resolve(v)};const changed=s=>{const value=pack(s.val());if(value.version!==b.version)finish(value)};const closed=()=>finish(null);timer=setTimeout(()=>finish(pack((initial.invites||[]).reduce((v,i)=>({...v,[i.id]:i}),{}))),8000);res.on?.('close',closed);ref.on('value',changed,()=>finish({error:'Invitations could not connect.'}));});if(data&&!res.destroyed)return reply(data.error?503:200,{...data,serverWaitMs:Math.max(0,now()-time)});return;
  }
  if(action==='partyInvites'){const invitations=(await db.ref('novaMusic/invites/'+uid).get()).val()||{};return reply(200,{invites:Object.entries(invitations).filter(([,i])=>i.expiresAt>time).map(([id,i])=>({id,...i}))})}
  if(action==='dismissPartyInvite'){if(!validId(b.id))return reply(400,{error:'Invalid invitation.'});await db.ref('novaMusic/invites/'+uid+'/'+b.id).remove();return reply(200,{ok:true})}
  if(action==='acceptPartyInvite'){if(!validId(b.id))return reply(400,{error:'Invalid invitation.'});const invite=(await db.ref('novaMusic/invites/'+uid+'/'+b.id).get()).val();if(!invite||invite.expiresAt<=time)return reply(410,{error:'Party ended or invitation expired.'});if(!pruneParty((await db.ref('novaMusic/parties/'+invite.code).get()).val(),time))return reply(410,{error:'Party ended.'});b.code=invite.code;b.action='joinParty';action='joinParty';}
  if(action==='library')return reply(200,{library:(await libraryRef.get()).val()||{liked:[],playlists:{}}});
  if(['like','likeSongs','createPlaylist','renamePlaylist','pinPlaylist','deletePlaylist','playlistSong','playlistSongs','reorderSong'].includes(action)){
   const initialLibrary=(await libraryRef.get()).val();let error='';const result=await libraryRef.transaction(current=>{try{error='';const lib=updateMusicLibrary(current||initialLibrary,b,time);
    return lib;
   }catch(e){error=e.message;return}});if(!result.committed)return reply(400,{error:error||'Could not update library.'});return reply(200,{library:result.snapshot.val(),...(action==='createPlaylist'?{playlistId:b.id}:{})});
  }
  const publicProfile=(await db.ref('novaChatV2/profiles/'+uid).get()).val()||{};const member={displayName:publicProfile.displayName||'',decoration:publicProfile.decoration||'',effect:publicProfile.effect||'',nameGradient:publicProfile.nameGradient||null,name:String(account.name||'Nova member').slice(0,100),photo:String(account.photo||''),seenAt:time};
  if(action==='createParty'){
   let initialQueue=[];if(b.playlistId){if(!validId(b.playlistId))return reply(400,{error:'Playlist not found.'});const playlists=(await libraryRef.get()).val()?.playlists||{};const playlist=Object.hasOwn(playlists,b.playlistId)?playlists[b.playlistId]:null;if(!playlist)return reply(400,{error:'Playlist not found.'});const songs=Object.values(playlist.songs||{});if(songs.length>200)return reply(400,{error:'Party playlists support up to 200 songs.'});initialQueue=songs.map(t=>({...song(t),addedBy:uid,addedAt:time,queueId:randomUUID()}));}
   const partyName=String(b.name||'Listening together').trim().slice(0,80)||'Listening together';
   const active=db.ref('novaMusic/userParty/'+uid),previous=(await active.get()).val();if(previous){const existing=pruneParty((await db.ref('novaMusic/parties/'+previous).get()).val(),time);if(existing?.members?.[uid]){if(b.playlistId)return reply(400,{error:'Leave your current party before hosting a playlist.'});return reply(200,partyPayload(previous,existing,time))}}
   for(let attempt=0;attempt<4;attempt++){const code=randomBytes(5).toString('hex').toUpperCase(),p={revision:1,name:partyName,description:String(b.description||'').trim().slice(0,240),owner:uid,members:{[uid]:member},queue:initialQueue,createdAt:time,expiresAt:time+6*3600000};const r=await db.ref('novaMusic/parties/'+code).transaction(old=>old&&old.expiresAt>time?undefined:p);if(r.committed){await active.set(code);return reply(200,partyPayload(code,p,time,b.version))}}throw Error('Could not create a code. Try again.');
  }
  const code=String(b.code||'').trim().toUpperCase();if(!/^[A-F0-9]{10}$/.test(code))return reply(400,{error:'Enter the ten-character party code.'});
  if(['partyFriends','invitePartyFriend'].includes(action)){const p=pruneParty((await db.ref('novaMusic/parties/'+code).get()).val(),time);if(!p?.members?.[uid]||p.kicked?.[uid])return reply(403,{error:'Join this party before inviting friends.'});const friends=(await db.ref('novaChatV2/friends/'+uid).get()).val()||{};
   if(action==='partyFriends'){const users=await Promise.all(Object.keys(friends).filter(id=>friends[id]).slice(0,200).map(async id=>{const account=(await db.ref('novaAccounts/'+id).get()).val();if(!account)return null;const profile=(await db.ref('novaChatV2/profiles/'+id).get()).val()||{},invites=(await db.ref('novaMusic/invites/'+id).get()).val()||{};return {uid:id,name:profile.displayName||account.name||'Nova friend',photo:profile.photo||account.photo||'',decoration:profile.decoration||'',effect:profile.effect||'',nameGradient:profile.nameGradient||null,inParty:!!p.members[id],pending:Object.values(invites).some(i=>i.code===code&&i.expiresAt>time)}}));return reply(200,{friends:users.filter(Boolean)})}
   if(!validId(b.uid)||b.uid===uid||!friends[b.uid]||!(await db.ref('novaChatV2/friends/'+b.uid+'/'+uid).get()).exists())return reply(403,{error:'Choose a Nova friend.'});if(p.members[b.uid])return reply(200,{ok:true,alreadyJoined:true});if((await db.ref('novaControl/siteBans/'+b.uid).get()).exists())return reply(403,{error:'This friend cannot join.'});const id=createHash('sha256').update(uid+code).digest('hex');const invite={code,partyName:p.name||'Listening together',from:uid,name:member.name,photo:member.photo,createdAt:time,expiresAt:Math.min(p.expiresAt,time+600000)};await db.ref('novaMusic/invites/'+b.uid+'/'+id).set(invite);await db.ref('novaChatV2/botMessages/'+b.uid+'/music-'+id).set({author:'nova-bot',kind:'music-party-invite',inviteId:id,code,expiresAt:invite.expiresAt,staffName:member.name,staffPhoto:member.photo,subject:'Want to join '+(p.name||'Listening together')+'?',text:member.name+' invited you to join '+(p.name||'Listening together')+' · Code '+code+'. Open Nova Music → Party invitations → Join party.',createdAt:time});return reply(200,{ok:true})}
  if(action==='joinParty'){const previous=(await db.ref('novaMusic/userParty/'+uid).get()).val();if(previous&&previous!==code){const old=pruneParty((await db.ref('novaMusic/parties/'+previous).get()).val(),time);if(old?.members?.[uid])return reply(400,{error:'Leave your current party before joining another.'})}}
  const partyRef=db.ref('novaMusic/parties/'+code);let error='',joined=false;
  if(action==='partyWatch'){
   const initial=pruneParty((await partyRef.get()).val(),time);if(!initial?.members?.[uid]||initial.kicked?.[uid])return reply(410,{error:'This party ended or you were removed.'});
   if(!b.version||partyPayload(code,initial,time).version!==b.version)return reply(200,partyPayload(code,initial,time));
   if(typeof partyRef.on!=='function')return reply(200,partyPayload(code,initial,time,b.version));
   const result=await new Promise(resolve=>{let done=false,timer;const finish=v=>{if(done)return;done=true;clearTimeout(timer);partyRef.off('value',changed);res.off?.('close',closed);resolve(v)};const closed=()=>finish({status:499,data:{error:'Connection closed.'}});const changed=snapshot=>{const stamp=now(),p=pruneParty(snapshot.val(),stamp);if(!p?.members?.[uid]||p.kicked?.[uid])return finish({status:410,data:{error:'This party ended or you were removed.'}});const data=partyPayload(code,p,stamp,b.version);if(!data.unchanged)finish({status:200,data})};timer=setTimeout(()=>finish({status:200,data:partyPayload(code,initial,now(),b.version)}),8000);res.on?.('close',closed);partyRef.on('value',changed,()=>finish({status:503,data:{error:'Party connection interrupted.'}}));});
   if(!res.destroyed)return reply(result.status,{...result.data,serverWaitMs:Math.max(0,now()-time)});return;
  }
  if(action==='partyStatus'){const p=pruneParty((await partyRef.get()).val(),time);if(!p||!p.members[uid]||p.kicked?.[uid])return reply(410,{error:'This party ended or you were removed.'});return reply(200,partyPayload(code,p,time,b.version))}
  let newSong;if(action==='addSong')newSong={...song(b.song),addedBy:uid,addedAt:time,queueId:validId(b.requestId)?uid+'_'+b.requestId:randomUUID()};
  const chatText=action==='partyChat'?String(b.text||'').trim():'';if(action==='partyChat'&&(!chatText||chatText.length>1000))return reply(400,{error:'Write a message of 1–1000 characters.'});const chatId=validId(b.requestId)?uid+'_'+b.requestId:randomUUID();
  await partyRef.get();const r=await partyRef.transaction(current=>{try{error='';if(current===null)return null;let p=pruneParty(current,time);if(!p)throw Error('This party has ended.');if(action==='joinParty'){joined=!p.members[uid];p.revision=(p.revision||0)+1;return joinParty(p,uid,member,time)}if(!p.members[uid]||p.kicked?.[uid])throw Error('You are not in this party.');
   if(action!=='heartbeat')p.revision=(p.revision||0)+1;
   if(action==='leaveParty'){if(p.owner===uid)return null;delete p.members[uid];return p}
   p.members[uid].seenAt=time;
   if(action==='heartbeat'){p.members[uid]={...member,seenAt:time};return p;}
   if(action==='editParty'){if(uid!==p.owner)throw Error('Only the host can edit this party.');const name=String(b.name||'').trim().slice(0,80);if(!name)throw Error('Give your party a name.');p.name=name;p.description=String(b.description||'').trim().slice(0,240);return p;}
   if(action==='partyChat'){p.messages=Object.values(p.messages||{});if(p.messages.some(m=>m.id===chatId))return p;const last=p.messages.filter(m=>m.uid===uid).at(-1);if(last&&time-last.createdAt<500)throw Error('Wait a moment before sending another message.');p.messages.push({id:chatId,uid,name:member.name,photo:member.photo,text:chatText,createdAt:time});p.messages=p.messages.slice(-100);return p;}
   if(action==='addSong'){p.queue=Object.values(p.queue||{});if(p.queue.some(t=>t.queueId===newSong.queueId&&t.addedBy===uid))return p;if(p.queue.length>=200)throw Error('The party queue is full (200 songs).');p.queue.push(newSong);return p}
   if(action==='kick'){if(uid!==p.owner||b.uid===uid||!Object.hasOwn(p.members,b.uid))throw Error('Only the host can remove a guest.');delete p.members[b.uid];p.kicked||={};p.kicked[b.uid]=true;return p}
   if(action==='control'){if(b.control==='next'&&Number.isInteger(b.expectedRevision)&&b.expectedRevision!==p.playback?.revision)return p;return controlParty(p,uid,b.control,b.value,time);}
   throw Error('Unknown music action.');
  }catch(e){error=e.message;return}});if(!r.committed)return reply(400,{error:error||'Party could not update.'});if(!r.snapshot.val()&&action!=='leaveParty')return reply(410,{error:'This party has ended. Ask the host for a new code.'});if(action==='joinParty'){await db.ref('novaMusic/userParty/'+uid).set(code);if(b.id&&validId(b.id))await db.ref('novaMusic/invites/'+uid+'/'+b.id).remove();}if(action==='leaveParty')await db.ref('novaMusic/userParty/'+uid).remove();return reply(200,{...partyPayload(code,r.snapshot.val(),time,action==='heartbeat'?b.version:null),joined});
 }catch(e){return reply(503,{error:e.message==='Publish the private Nova Music database rules first.'?e.message:'Music service unavailable. Please retry.'})}
};
export default withSharedBackend('music',createMusicHandler());
