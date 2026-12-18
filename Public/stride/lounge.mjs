import {lobbySettings,padDefaults} from "./preferences.mjs?v=69";
import {balance,purchase} from './wallet.mjs';
import {catalog} from './catalog.mjs';
import {connect} from './link.mjs?v=53';
const $=id=>document.getElementById(id);
const modes={duel:['1v1','Two players • facing ramps'],pit:['The Pit','Free-for-all • up to 8'],grass:['Playground','Private • unlimited building']};
const initialVideo={...padDefaults,quality:'Auto',fps:false,brightness:100,sprint:false,limit:0};
export const video={...initialVideo};
export function defaultsVideo(){
 Object.assign(video,initialVideo);
 try{localStorage.removeItem('royale.display')}catch{}
 settings($('video'));window.dispatchEvent(new Event('royaleQuality'))
}
try{
 const saved=JSON.parse(localStorage.getItem('royale.display'));
 // Old saves included auto-sprint even if only brightness was changed.
 if(saved?.movementVersion!==2 && saved)delete saved.sprint;
 Object.assign(video,saved);
}catch{}
function el(tag,text,action){
 const node=document.createElement(tag);node.textContent=text;
 if(action)node.onclick=action;return node
}
const button=(text,fn)=>el('button',text,fn);
function settings(panel){
 panel.replaceChildren();
 for(const [label,key,values] of [['Quality','quality',['Low','Medium','High','Epic','Auto']],['Frame limit','limit',[0,30,60,90,120,144,165,240]],['Brightness','brightness',[80,85,90,95,100,105,110,115,120]],['Show FPS','fps',[false,true]],['Sprint by default','sprint',[false,true]]]){
 const row=el('div','');row.className='adjust';row.append(el('strong',label));
 for(const v of values){
 const b=button(typeof v==='boolean'?v?'On':'Off':v||'Off',()=>{
 video[key]=v;try{localStorage.setItem('royale.display',JSON.stringify({...video,movementVersion:2}))}catch{}
 settings(panel);window.dispatchEvent(new Event('royaleQuality'))
 });
 b.setAttribute('aria-pressed',String(video[key]===v));row.append(b)
 }
 panel.append(row)
 }
 panel.append(el('p','Auto balances resolution, shadows and grass detail using your frame rate. Hold Shift to sprint. Sprint by default reverses this. Building and editing use normal speed.'))
}
export function lounge(dialog){
 let friendsReady=false;
 let db,mode='grass',peer='',leader=false,waiting='',busy=false,screen='',stopParty,friendNames={},pictures={},pending={},msgTimer;
 const drawer=$('drawer'), ready=$('ready'),notice=$('notice');
 const game={name:'',room:null,mode,record,leave};
 let syncCareer=false;
 let stats={matches:0,kills:0,deaths:0};

 let owned={};
 game.owns=id=>catalog.get(id)?.price===0||owned[id]===true;
 game.balance=()=>balance(catalog,stats.kills,owned);
 game.buy=async id=>{
 if(!db||!syncCareer)throw Error('Connect your Nova career to buy items.');
 // A cold Firebase transaction can see null before the server returns the
 // existing career. Let it compare that empty snapshot and retry on conflict.
 const result=await db.transact('career/'+db.uid,c=>c===null?null:purchase(catalog,c,id));
 const data=result.snapshot.val();
 owned=data?.owned||{};
 if(data)stats.kills=Math.max(stats.kills,data.kills);
 record();
 if(!game.owns(id))throw Error('Check your balance and try again.');
 };
 function record(field){
 if(field)stats[field]++;
 $('bucks').textContent=game.balance().toLocaleString();
 if(!field)game.refreshGear?.();
 const xp=stats.kills*100;
 $('sessions').textContent=stats.matches;$('best').textContent=stats.kills;
 $('level').textContent=1+Math.floor(xp/1000);$('xp').value=xp%1000/10;
 $('levelText').textContent=xp%1000+' / 1000 XP';
 if(field&&db){
 try{localStorage.setItem('royale.stats.'+db.uid,JSON.stringify(stats))}catch{}
 if(syncCareer)db.update('career/'+db.uid,stats).catch(()=>{syncCareer=false})
 }
 }
 function alertUser(text){clearTimeout(msgTimer);notice.textContent=text;msgTimer=setTimeout(()=>notice.textContent='',5500)}
 let rosterStops=[];
 function stopRosters(){for(const stop of rosterStops)stop();rosterStops=[]}
 function close(){stopRosters();screen='';drawer.hidden=true}
 function panel(title){stopRosters();
 screen=title;drawer.hidden=false;drawer.replaceChildren(button('×',close),el('h2',title))
 }
 function setMode(id){
 mode=id;game.mode=id;$('mode').textContent=modes[id][0];$('privacy').textContent=peer?'PARTY MATCH':id==='grass'?'PRIVATE':'PUBLIC';
 }
 function partyNames(){
 const names=[game.name||'You'];
 if(peer)names.push(friendNames[peer]||'Friend');
 return names;
 }
 function party(){
 if(!peer)game.showTeammate?.(null);
 $('partyRoster').textContent=partyNames().join('  •  ')+(waiting?'  ·  Invited '+(friendNames[waiting]||'friend'):'');
 $('party').textContent=peer?('● '+(friendNames[peer]||'Friend')+' · Leave party'):'＋ Invite friend';
 ready.disabled=busy||!!peer&&!leader;
 ready.textContent=busy?'Joining…':peer&&!leader?'Waiting for host':waiting&&mode==='duel'?'Free build while waiting':'Ready';
 setMode(mode)
 }
 game.publishKit=async ({skin,tool,pack})=>{
   if(!db||!peer||catalog.get(skin)?.type!=='skin')return;
   const prefix=leader?'host':'guest';
   try{await db.update('parties/'+(leader?db.uid:peer),{[prefix+'Skin']:skin,[prefix+'Tool']:tool,[prefix+'Pack']:pack})}
   catch{alertUser('Could not update party outfit')}
 };
 function disband(){
 if(db&&peer)db.set('parties/'+(leader?db.uid:peer),null).catch(()=>{});
 stopParty?.();peer=waiting='';leader=false;party()
 }
 function watchParty(host,other){
 stopParty?.();
 stopParty=db.watch('parties/'+host,p=>{
 if(p.guest!==(host===db.uid?other:db.uid)){
 if(peer){peer='';waiting='';leader=false;party();alertUser('Party closed')}return
 }
 if(host===db.uid&&!peer)db.disconnect('parties/'+host).catch(()=>{});
 if(!peer)alertUser((friendNames[other]||'Friend')+' joined your party');
 const joining=peer!==other;
 const startWarmup=host===db.uid && !peer && busy && game.room?.slot===0;
 peer=other;leader=host===db.uid;game.showTeammate?.(peer,friendNames[peer]||'Friend',leader?p.guestSkin:p.hostSkin,leader?p.guestTool:p.hostTool,leader?p.guestPack:p.hostPack);waiting='';setMode(p.mode in modes?p.mode:'grass');party();if(joining)close();
 if(startWarmup)db.set('parties/'+host+'/started',db.now()).catch(()=>alertUser('Could not start the party match'));
 if(p.started&&!leader&&!busy&&dialog.open&&p.started>db.now()-30000)readyGuest()
 },()=>{if(peer===other){peer=waiting='';leader=false;party()}alertUser('Party unavailable')})
 }
 function friends(){
 panel('Nova friends');
 const team=el('section','');team.className='socialParty';
 team.append(el('small','YOUR PARTY'),el('strong',partyNames().join('  •  ')));drawer.append(team);
 const sections=new Map();
 const section=title=>{if(!sections.has(title)){const group=el('section','');group.className='socialGroup';group.append(el('h3',title));drawer.append(group);sections.set(title,group)}return sections.get(title)};
 if(!db){drawer.append(el('p','Sign in to Nova to invite friends.'));return}
 if(!friendsReady){drawer.append(el("p","Loading friends…"));return}
 if(!Object.keys(friendNames).length)drawer.append(el('p','No Nova friends found.'));
 for(const [id,name] of Object.entries(friendNames).sort(([a],[b])=>Number(!!pending[b])-Number(!!pending[a])||friendNames[a].localeCompare(friendNames[b]))){
 const row=el('div','');row.className='pal';const avatar=el('i',name.slice(0,1)),label=el('b',name);
 if(pictures[id]){
 const img=new Image();img.loading='lazy';img.referrerPolicy='no-referrer';img.alt='';img.src=pictures[id];
 img.onerror=()=>img.remove();avatar.append(img)
 }
 label.append(el('small',peer===id?'In your party':pending[id]?.at>db.now()-120000?'Wants to play '+(modes[pending[id].mode]?.[0]||''):'Nova friend'));
 row.append(avatar,label);
 const invite=pending[id];
 if(invite&&invite.at>db.now()-120000&&!peer){
 row.append(button('Accept',async()=>{
 try{
 await db.set('parties/'+id,{guest:db.uid,mode:invite.mode,at:db.now(),hostSkin:invite.skin||'ramirez',hostTool:invite.tool||'starter',hostPack:invite.pack||'none',guestSkin:game.equippedKit?.().skin||'ramirez',guestTool:game.equippedKit?.().tool||'starter',guestPack:game.equippedKit?.().pack||'none'});
 watchParty(id,id);db.disconnect('parties/'+id).catch(()=>{});
 await db.set('invites/'+db.uid+'/'+id,null);
 if(!busy&&invite.mode==='duel'){
 const seat=await db.get('rooms/'+id+'/seats/0');
 if(!busy&&seat?.uid===id&&seat.at>=invite.at&&seat.at>db.now()-30000){peer=id;leader=false;setMode('duel');readyGuest()}
 }
 }catch{alertUser('Invite expired or party full')}
 }),button('Decline',()=>db.set('invites/'+db.uid+'/'+id,null)))
 }else if(!peer){
 const b=button(waiting===id?'Sent':'Invite',async()=>{
 if(waiting||peer)return;
 waiting=id;party();b.disabled=true;
 try{
 await db.set('invites/'+id+'/'+db.uid,{at:db.now(),mode,...game.equippedKit?.()});
 watchParty(db.uid,id);
 const unsubscribe=db.watch('invites/'+id+'/'+db.uid,v=>{
 if(!v.at)unsubscribe();
 if(!v.at&&waiting===id&&!peer)db.get('parties/'+db.uid).then(p=>{
 if(!p&&waiting===id){waiting='';alertUser('Invitation declined');if(screen==='Nova friends')friends()}
 }).catch(()=>{})
 },()=>{});
 alertUser('Invite sent to '+name);if(screen==='Nova friends')friends()
 }catch{if(waiting===id)waiting='';party();if(screen==='Nova friends')friends();alertUser('Could not send invite')}
 });b.disabled=!!waiting;row.append(b)
 }
 section(invite&&invite.at>db.now()-120000?"Invitations":peer===id?"Party members":"Nova friends").append(row)
 }
 if(waiting)drawer.append(button('Cancel invite',async()=>{await db.set('invites/'+waiting+'/'+db.uid,null);disband();friends()}))
 }
 $('party').onclick=()=>peer?disband():friends();
 $('social').onclick=friends;
 $('terrain').onclick=()=>{
 if(peer&&!leader)return alertUser('The party host picks the mode');
 panel('Choose mode');
 for(const [id,[title,desc]] of Object.entries(modes)){
 const b=button(title,async()=>{setMode(id);close();if(leader)await db.set('parties/'+db.uid+'/mode',id)});
 b.className='modeCard '+id;
 const art=el('div','');art.className='modeArt';art.setAttribute('aria-hidden','true');
 const outfits={duel:['dahlia','elite-agent'],pit:['drift','raven-team-leader','jax'],grass:['lizard','ramirez']};
 for(const outfit of outfits[id]){const portrait=new Image();portrait.alt='';portrait.src='./shop/'+outfit+'.webp';art.append(portrait)}
 b.prepend(art);b.append(el('small',desc));drawer.append(b);
 if(id==='grass')continue;
 const info=el('div','Checking public rooms…');info.className='modeRoster';b.append(info);
 import('../src/hoops/net-fire.mjs?v=royale-roster1').then(({watchRoomPlayers})=>{
   if(!b.isConnected||drawer.hidden)return;
   const rooms=new Map(),cap=id==='duel'?2:8;
   for(let n=0;n<12;n++){
     const code=(id==='duel'?'RD0':'RP0')+String(n).padStart(2,'0');
     rosterStops.push(watchRoomPlayers(code,players=>{
       rooms.set(n,players);
       const rows=[...rooms].filter(([,p])=>p?.length).sort(([a],[b])=>a-b);
       info.textContent=rows.length?rows.map(([i,p])=>'Room '+(i+1)+'  ·  '+p.length+'/'+cap+'  ·  '+p.join(', ')).join('\n'):
         rooms.size<12?'Checking public rooms…':[...rooms.values()].includes(null)?'Room list unavailable':'0 playing  ·  Start a room';
     }));
   }
 }).catch(()=>{info.textContent='Room list unavailable'});
 }
 };
 $('career').onclick=()=>{panel('Career');for(const [k,v] of Object.entries({...stats,'K/D':(stats.kills/Math.max(1,stats.deaths)).toFixed(2)}))drawer.append(el('p',k.toUpperCase()+'   /   '+v));drawer.append(el('small','50 V-Bucks + 100 XP per elimination • 1,000 XP per level'))};
 lobbySettings(video,initialVideo,dialog);
 record();party();
 const connected=connect().catch(()=>null);
 connected.then(async link=>{
 if(!link)return;
 db=link;const uid=db.uid;
 const profile=async id=>(await db.get('/novaChatV2/profiles/'+id).catch(()=>null))||{};
 const nameOf=p=>String(p.displayName||p.name||'Nova player').slice(0,32);
 game.name=nameOf(await profile(uid));$('alias').textContent=game.name;party();
 const saved=await db.get('career/'+uid).then(v=>{syncCareer=true;return v}).catch(()=>null);
 owned=saved?.owned||{};game.uid=uid;
 let cached;try{cached=JSON.parse(localStorage.getItem('royale.stats.'+uid))}catch{}
 for(const k of Object.keys(stats))stats[k]=Math.max(stats[k],Number(saved?.[k])||0,Number(cached?.[k])||0);
 record();
 const ids=Object.keys(await db.get('/novaChatV2/friends/'+uid)||{});
 await Promise.all(ids.map(async id=>{
 const friend=await profile(id).catch(()=>({}));
 friendNames[id]=nameOf(friend);
 if(/^(https:\/\/|data:image\/)/.test(friend.photo||''))pictures[id]=friend.photo
 }));
 friendsReady=true;if(screen==="Nova friends")friends();
 db.watch('invites/'+uid,v=>{
 pending=v;
 const invites=Object.keys(v).filter(id=>friendNames[id]&&v[id].at>db.now()-120000);const from=invites[0];
 $('social').textContent=from?'Friends • '+invites.length:'Friends';
 if(from&&!peer&&dialog.open&&dialog.classList.contains('lobby')){alertUser(friendNames[from]+' invited you');friends()}
 else if(screen==='Nova friends')friends()
 },()=>alertUser('Invites unavailable'))
 }).catch(()=>alertUser('Offline • solo Playground available'));
 let beat,exitPath,enter;
 async function leave(){
 clearInterval(beat);game.room?.close?.();
 if(exitPath)await db.set(exitPath,null).catch(()=>{});
 exitPath=null;game.room=null;disband()
 }
 async function join(){
 if(busy)return;busy=true;party();
 try{
 const warming=!!waiting && mode==="duel";
 if(waiting&&!warming)throw Error("Cancel your invite or wait for a reply");
 if(mode!=='grass'||peer){
 await connected;
 if(!db)throw Error('Sign in to Nova for multiplayer');
 if(!peer&&!warming){
 const {publicRoom}=await import('./public-room.mjs?v=52');
 game.room=await publicRoom(mode,game.name||'Player');
 }else{
 const hosting=leader||warming;
 const path='rooms/'+(hosting?db.uid:peer),slot=hosting?0:1;
 const seats=await db.get(path+'/seats')||{};
 const session=hosting?crypto.randomUUID():seats[0]?.session;
 if(!session)throw Error('The host left the party');
 const seat=path+'/seats/'+slot;
 const renew=()=>db.set(seat,{session,uid:db.uid,name:game.name||'Player',at:db.now()});
 await renew();exitPath=seat;await db.disconnect(seat);
 beat=setInterval(()=>renew().catch(()=>clearInterval(beat)),10000);
 game.room={path,slot,db,peer,session};
 if(leader)await db.set('parties/'+db.uid+'/started',db.now());
 }
 record('matches')
 }
 close();settings($('video'));enter()
 }catch(e){if(exitPath)await leave();busy=false;party();alertUser(e.message.slice(0,90))}
 }
 function readyGuest(){if(enter)join()}
 game.start=callback=>{enter=callback;join()};
 game.bind=callback=>enter=callback;
 return game
}
