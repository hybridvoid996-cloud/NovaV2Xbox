import {presenceHeartbeat} from './presence-heartbeat.mjs';
import {createMemberProjection,createSocialRefresh} from './social-refresh.mjs';
import {sharedActivity} from './shared-activity.mjs?v=20261028-profile364';
import {rolesFor,nameRoleFor} from './chat-server.js?v=20261029-chat387';
import {watchMemberGroups} from './chat-group-list.js';
import {initializeApp,getApps,getApp} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js';
import {getDatabase,ref,onValue,query,orderByChild,equalTo} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
const app=getApps().length?getApp():initializeApp({
  apiKey: 'AIzaSyDV9MRbv7IDXjowddQoXAN1hJPlCGMyxR8',
  authDomain: 'nova-chat-43a18.firebaseapp.com',
  databaseURL: 'https://nova-chat-43a18-default-rtdb.firebaseio.com',
  projectId: 'nova-chat-43a18', storageBucket: 'nova-chat-43a18.firebasestorage.app',
  messagingSenderId: '1090469740208', appId: '1:1090469740208:web:94adbe3ee21abb3cf14575'
 });const db=getDatabase(app);let key,unsubscribe,profileSignature='';
function paint(value={}){
 const chat=chatProfiles[chatAuth.currentUser?.uid]||{},id=chatAuth.currentUser?.uid;
 const p={...chat,uid:id||null,name:chat.displayName||chat.name||value.displayName||value.username||'Guest',photo:chat.photo||value.profilePic||''};
 if(id){const list=rolesFor(id,{profiles:chatProfiles,roles:chatRoles,customRoles,memberRoles});p.computerAccess=list.some(role=>['owner','admin'].includes(role.id)||role.permission==='administrator');p.nameRole=nameRoleFor(id,{profiles:chatProfiles,roles:chatRoles,customRoles,memberRoles})}
 p.role=id?(chatRoles[id]||'member'):'member';p.online=!!id;p.status=chat.status|| (id?'online':'offline');
 const signature=JSON.stringify(p);if(signature===profileSignature)return;profileSignature=signature;window.novaHomeProfile=p;
 dispatchEvent(new Event('nova-profile-changed'));
}
function connect(){const next=localStorage.getItem('nova_user')||localStorage.getItem('nova_username')||'';if(next===key)return;unsubscribe?.();key=next;accountProfile={};paint();window.NovaHomeCosmetics?.balance();if(key&&!/[.#$\[\]\/]/.test(key))unsubscribe=onValue(ref(db,'novaAccounts/'+key),s=>{const p=s.val();if(p){accountProfile={displayName:p.name,profilePic:p.photo};paint(accountProfile)}},()=>{})}
// The guide reads only the new, authenticated chat namespace.
import {getAuth} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js';
import {set,update,onDisconnect,serverTimestamp} from 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
const chatAuth=getAuth(app);let chatStops=[],chatFriends={},chatProfiles={},chatPresence={},chatRoles={},customRoles={},memberRoles={},accountProfile={},heartbeat;
const guideRefresh=createSocialRefresh(()=>dispatchEvent(new Event('nova-guide-data')));
const emit=()=>guideRefresh.request();
const projectMembers=createMemberProjection((id,p,visible)=>({...p,key:id,name:p.name||'Nova member',photo:p.photo||'',...visible,status:visible.online?(p.status||'online'):'offline',role:chatRoles[id]||'member',roleBadges:rolesFor(id,{profiles:chatProfiles,roles:chatRoles,customRoles,memberRoles}),nameRole:nameRoleFor(id,{profiles:chatProfiles,roles:chatRoles,customRoles,memberRoles})}));
function paintFriends(){
 paint(accountProfile);
 const members=projectMembers({profiles:chatProfiles,presence:chatPresence,roles:chatRoles,customRoles,memberRoles});
 const byId=new Map(members.map(p=>[p.key,p]));
 const friends=Object.keys(chatFriends).map(id=>byId.get(id)||{key:id,name:'Nova member',photo:'',online:false,status:'offline'});
 const previous=window.novaGuideFriends||[];
 const changed=members!==window.novaOSMembers||friends.length!==previous.length||friends.some((p,i)=>p!==previous[i]);
 window.novaOSMembers=members;
 if(changed){window.novaGuideFriends=friends;emit()}
}
const socialRefresh=createSocialRefresh(paintFriends);
const refreshFriends=()=>socialRefresh.request();
document.addEventListener('visibilitychange',()=>{if(!document.hidden){socialRefresh.resume();guideRefresh.resume();refreshFriends()}});
connect();addEventListener('storage',connect);setInterval(connect,1500);
chatAuth.onAuthStateChanged(user=>{socialRefresh.reset();guideRefresh.reset();chatStops.forEach(stop=>stop());chatStops=[];clearInterval(heartbeat);chatFriends={};chatProfiles={};chatPresence={};chatRoles={};customRoles={};memberRoles={};profileSignature="";paint(accountProfile);window.novaOSMembers=[];window.novaGuideFriends=[];window.novaGuideGroups=[];window.novaGuideRequests=[];window.novaGuideUpdates=[];window.novaStaffRole=null;emit();if(!user||user.isAnonymous)return;import('./control-client.js').then(({control})=>control('syncChatProfile')).catch(()=>{});
const watch=(path,fn)=>chatStops.push(onValue(ref(db,'novaChatV2/'+path),s=>fn(s.val()||{}),()=>{}));
watch('roles',v=>{chatRoles=v;window.novaStaffRole=v[user.uid]||null;refreshFriends();emit()});
watch('customRoles',v=>{customRoles=v;refreshFriends()});watch('memberRoles',v=>{memberRoles=v;refreshFriends()});
watch('profiles',v=>{chatProfiles=v;refreshFriends()});watch('friends/'+user.uid,v=>{chatFriends=v;refreshFriends()});watch('presence',v=>{chatPresence=v;refreshFriends()});chatStops.push(watchMemberGroups(db,user.uid,groups=>{window.novaGuideGroups=Object.entries(groups).map(([id,g])=>({id,name:g.name}));emit()},()=>{}));
watch('requests/'+user.uid,v=>{window.novaGuideRequests=Object.keys(v).map(id=>({id,from:chatProfiles[id]?.name||'Nova member',fromPic:chatProfiles[id]?.photo||''}));emit()});
const p=ref(db,'novaChatV2/presence/'+user.uid);let playingIdentity='',playingSince=0,presenceBusy=false,presenceQueued=false,presenceRetryAt=0,previousPresence=null;const publish=()=>{if(presenceBusy){presenceQueued=true;return}if(Date.now()<presenceRetryAt)return;const movieFrame=[...document.querySelectorAll('iframe')].find(f=>f.contentWindow===window.novaWatching?.source&&f.getClientRects().length>0&&getComputedStyle(f).visibility!=='hidden');const source=movieFrame||[...document.querySelectorAll('iframe')].find(f=>/(?:player\.html[?]|search\.html(?:[?#]|$)|novamovies\.html(?:[?#]|$))/.test(f.getAttribute('src')||'')&&!f.hidden&&f.getClientRects().length>0&&getComputedStyle(f).visibility!=='hidden')||document.getElementById('system'),title=source?.title||document.getElementById('panel-title')?.textContent||'',url=source?.getAttribute('src')||'';const visible=source&&!source.hidden&&source.getClientRects().length>0&&getComputedStyle(source).visibility!=='hidden';let active=null;try{const parsed=new URL(url,location.href);if(parsed.pathname.endsWith('/player.html')&&visible&&localStorage.getItem('nova_chat_activity')!=='false')active={kind:parsed.searchParams.get('kind')||'game',id:parsed.searchParams.get('id')||''}}catch{}if(visible&&!active&&/search\.html(?:[?#]|$)/.test(url))active={kind:'search',id:'nova-search'};const watching=window.novaWatching;if(watching&&movieFrame===source&&visible&&/novamovies\.html(?:[?#]|$)/.test(url))active={kind:'movie',id:watching.id,title:watching.title};const queueLabel=window.novaQueueActivity||'';if(queueLabel||localStorage.getItem('nova_chat_activity')==='false')active=null;const identity=active?active.kind+':'+active.id:'';if(identity!==playingIdentity){playingIdentity=identity;playingSince=Date.now()}const value={online:true,updatedAt:serverTimestamp(),activity:localStorage.getItem('nova_chat_activity')==='false'?'':queueLabel|| (active?(active.title||title).slice(0,150):visible?title.slice(0,150):!document.getElementById('panel')?.hidden&&document.getElementById('panel')?.dataset.view==='music'?'Nova Music':'')};Object.assign(value,sharedActivity(window.NovaRecent?.list()||[],window.NovaMusic?.activity,localStorage.getItem('nova_chat_activity')!=='false'&&chatProfiles[user.uid]?.status!=='offline'));if(chatProfiles[user.uid]?.status==='offline'){value.activity='';active=null}if(active)Object.assign(value,{activityId:active.id.slice(0,128),activityKind:active.kind,activityStartedAt:playingSince});presenceBusy=true;const heartbeatOnly=presenceHeartbeat(previousPresence,value);(heartbeatOnly?update(p,heartbeatOnly):set(p,value)).then(()=>{previousPresence=heartbeatOnly?{...previousPresence,updatedAt:value.updatedAt}:value}).catch(async()=>{previousPresence=null;presenceRetryAt=Date.now()+60000;const {control}=await import('./control-client.js');await control('presenceUpdate',{presence:value}).catch(()=>{})}).finally(()=>{presenceBusy=false;if(presenceQueued){presenceQueued=false;if(chatAuth.currentUser?.uid===user.uid)schedulePublish()}})};addEventListener('nova-title-launched',publish);let publishTimer;const schedulePublish=()=>{clearTimeout(publishTimer);publishTimer=setTimeout(publish,100)};addEventListener('nova-os-windows',schedulePublish);addEventListener('nova-music-activity',schedulePublish);addEventListener('nova-watching-activity',schedulePublish);addEventListener('nova-queue-activity',schedulePublish);addEventListener('message',privacyChanged);function privacyChanged(e){if(e.origin===location.origin&&e.data?.novaAction==='chatActivityChanged')schedulePublish()}chatStops.push(()=>{removeEventListener('nova-music-activity',schedulePublish);removeEventListener('nova-watching-activity',schedulePublish);removeEventListener('nova-queue-activity',schedulePublish);removeEventListener('message',privacyChanged);removeEventListener('nova-title-launched',publish);removeEventListener('nova-os-windows',schedulePublish);clearTimeout(publishTimer)});
chatStops.push(onValue(ref(db,'.info/connected'),s=>{if(s.val()){previousPresence=null;onDisconnect(p).remove().then(publish).catch(()=>{})}}));heartbeat=setInterval(()=>{publish();refreshFriends()},30000);const frame=document.getElementById('system');if(frame){const observer=new MutationObserver(publish);observer.observe(frame,{attributes:true,attributeFilter:['src','hidden']});chatStops.push(()=>observer.disconnect())}
});
