import {lobbySettings} from "./preferences.mjs?v=141";
import {prefs} from "./settings.mjs?v=141";
import {live,timeLeft,friendState} from "./social.mjs?v=79";
import {balance,owns,purchase} from './wallet.mjs?v=2';
import {books,buyPass,claim,hasPass,levelOf} from './pass.mjs?v=1';
import {catalog,picture} from './catalog.mjs';
import {connect} from './link.mjs?v=53';
const $=id=>document.getElementById(id);
const modes={solo:['Battle Royale Solo','30 drop in • real players and bots'],duos:['Battle Royale Duos','Teams of 2 • bots fill empty seats'],trios:['Battle Royale Trios','Teams of 3 • bots fill empty seats'],squads:['Battle Royale Squads','Teams of 4 • bots fill empty seats'],zone:['Zone Wars','Public • 10 fighters • moving storm'],zonePrivate:['Zone Wars','Private • party and bots only'],duel:['1v1','Two players • facing ramps'],pit:['The Pit','Free-for-all • up to 12'],grass:['Playground','Private • unlimited building']};
const modeOutfits={zone:['drift','elite-agent','ramirez'],zonePrivate:['dahlia','jax'],solo:['drift','ramirez'],duos:['ramirez','raven-team-leader'],trios:['elite-agent','drift','dahlia'],squads:['jax','dahlia','ramirez'],duel:['dahlia','elite-agent'],pit:['drift','raven-team-leader','jax'],grass:['lizard','ramirez']};
const late=['lateSolo','lateDuos','lateTrios'];
const arenaCodes={lateSolo:'RLS',lateDuos:'RLD',lateTrios:'RLT'};
const isDrop=id=>[...late,'zone','zonePrivate','solo','duos','trios','squads'].includes(id);
// Party records only know the older modes, so battle royale travels beside them.
const packMode=id=>isDrop(id)?{mode:'pit',drop:id}:{mode:id,drop:null};
const readMode=p=>isDrop(p?.drop)?p.drop:p?.mode;
// What the mode screen says about each mode.
const modeInfo={
 solo:{short:'Solo',kind:'Battle Royale',size:1,about:'Drop from the battle bus onto a huge island with 29 others. Open chests, break anything for materials, build, and stay inside the storm. The last one standing wins.'},
 duos:{short:'Duos',kind:'Battle Royale',size:2,about:'You and one partner against 14 other pairs. Play with a friend from your party, or get paired with another player or a bot. Pick your partner up when they get knocked down. The last duo standing wins.'},
 trios:{short:'Trios',kind:'Battle Royale',size:3,about:'Ten teams of three on one island. A friend in your party lands on your team, and other players or bots fill the rest. Pick up teammates who get knocked down. The last trio standing wins.'},
 squads:{short:'Squads',kind:'Battle Royale',size:4,about:'The same island in teams of four. Friends in your party join your squad and bots fill the empty spots. Pick up teammates who get knocked down. The last squad standing wins.'},
 zone:{short:'Zone Wars',kind:'Public',size:1,about:'Five seconds behind the gates. Build high or take the downhill route. Win three rounds to take the set.'},
 zonePrivate:{short:'Zone Wars',kind:'Private',size:2,about:'Invite a Nova friend to your party before pressing Play. Fight each other in a separate match, or practice solo. Bots fill the remaining spots.'},
 duel:{short:'1v1',kind:'Duel',size:2,about:'A big open yard with stairs in the middle. Grab guns from the racks, build with endless materials and hit the red button to clear every build. A bot spars with you until someone joins.'},
 pit:{short:'The Pit',kind:'Free-for-all',size:3,about:'Pick your guns on the safe top deck, then drop into the pit and fight everyone. You come back up top after every elimination. Bots keep it busy until real players join.'},
 grass:{short:'Playground',kind:'Private',size:1,about:'Your own field with unlimited materials and no one shooting at you. Practice building, editing and aiming, alone or with a friend.'}
};
const people=n=>'<svg viewBox="0 0 '+(n*9+7)+' 20" aria-hidden="true">'+Array.from({length:n},(_,i)=>'<circle cx="'+(8+i*9)+'" cy="5.5" r="4"/><path d="M'+(2.5+i*9)+' 19v-4a5.5 5.5 0 0 1 11 0v4z"/>').join('')+'</svg>';
for(const [i,id] of late.entries()){
 const short=['Solo','Duos','Trios'][i];
 modes[id]=['Late Game · '+short,'30 fighters · Ranked'];
 modeInfo[id]={short,kind:'Late Game Arena',size:i+1,about:'Drop low over a random island landmark with full shields, three weapons and heals. Survive five fast circles.'};
 modeOutfits[id]=[['elite-agent'],['drift','jax'],['dahlia','ramirez','drift']][i];
}
function modeArt(id,root){
 root.dataset.id=id;
 root.replaceChildren(...modeOutfits[id].map(outfit=>{const portrait=new Image();portrait.alt='';portrait.src='./shop/'+outfit+'.webp?v=2';return portrait}));
 return root
}
function el(tag,text,action){
 const node=document.createElement(tag);node.textContent=text;
 if(action)node.onclick=action;return node
}
const button=(text,fn)=>el('button',text,fn);
export function lounge(dialog){
 let friendsReady=false;
 let db,mode='solo',peer='',leader=false,busy=false,screen='',stopParty,friendNames={},pictures={},pending={},msgTimer;
 // Friend id -> when we invited them. Several invites can be out at once; the first to accept joins.
 const sent=new Map(),presence={},hidden={};
 let search='',presenceOn=false,mateSkin='';
 const drawer=$('drawer'), ready=$('ready'),notice=$('notice');
 const game={name:'',room:null,mode,record,leave};
 let syncCareer=false;
 let points=0,matchScore=0,writing=false,loaded=false;
 const steps=[0,250,500,1000,1500,2500,5000,6000,8500,12000];
 const leagues=['Open','Contender','Champion'];
 const league=i=>leagues[i<4?0:i<7?1:2];
 const division=()=>steps.filter(t=>points>=t).length-1;
 function rank(){
   const i=division();
   return league(i)+' • Div '+(i+1)+'  ◆ '+points+(i<9?' / '+steps[i+1]:'');
 }
 const card=$('arenaCard');
 function paintRank(){
   const i=division(),next=steps[i+1];
   card.hidden=!late.includes(mode);
   if(card.hidden)return;
   $('modeNote').textContent='30 fighters · '+(db?'Ranked':'Practice');
   card.querySelector('b').textContent=league(i)+' League';
   card.querySelector('em').textContent='Division '+(i+1);
   card.querySelector('progress').value=next?(points-steps[i])/(next-steps[i]):1;
   card.querySelector('strong').textContent='◆ '+points.toLocaleString()+(next?' / '+next.toLocaleString():'');
   card.querySelector('small').textContent=!db?'Practice • sign in to rank':!loaded?'Rank unavailable':next?(next-points).toLocaleString()+' to rank up':'Highest division';
 }
 async function accountScore(payload){
   const {auth}=await import('/src/account-firebase.js'),user=auth.currentUser;
   if(!user||user.uid!==db.uid)throw Error('Account changed');
   const r=await fetch('/api/owner-control',{method:'POST',keepalive:true,signal:AbortSignal.timeout(12000),
     headers:{'Content-Type':'application/json',Authorization:'Bearer '+await user.getIdToken()},
     body:JSON.stringify({action:'arenaPoints',...payload})});
   if(!r.ok)throw Error('Arena unavailable');
   const data=await r.json();
   if(!Number.isSafeInteger(data.points))throw Error('Invalid points');
   return data.points;
 }
 let confirmed=0,retries=0;
 async function saveScore(){
   if(writing||confirmed>=matchScore)return;
   writing=true;
   const score=matchScore;
   try{
     const total=await accountScore({operation:'save',room:game.room.code,id:game.room.state.id,score});
     retries=0;confirmed=score;points=total+matchScore-score;loaded=true;
     $('arenaHype')?.removeAttribute('data-pending');
   }catch{
     $('arenaHype')?.setAttribute('data-pending','Sync pending');
     if(++retries<5)setTimeout(saveScore,8000);else $('arenaHype')?.setAttribute('data-pending','Score not synced');
   }finally{writing=false}
   if(matchScore>score)saveScore();
 }
 game.earnArena=(n=0)=>{
   if(game.room?.local)return 'Practice';
   matchScore+=n;points+=n;
   if(n)saveScore();
   return points;
 };
 let stats={matches:0,kills:0,deaths:0};

 let owned={};
 game.owns=id=>owns(catalog,owned,id);
 game.balance=()=>balance(books(catalog),stats.kills,owned);
 // On this computer nobody is signed in, so the pass runs on a pretend career.
 const trialKey='royale.passTrial',local=['localhost','127.0.0.1'].includes(location.hostname);
 let trial=null;
 if(local){trial={matches:0,deaths:0,kills:40,owned:{}};try{trial={...trial,...JSON.parse(localStorage.getItem(trialKey))}}catch{}}
 const pretend=()=>!db&&trial;
 function keep(next){trial=next;try{localStorage.setItem(trialKey,JSON.stringify(trial))}catch{}}
 async function change(fn){
 if(pretend()){const next=fn(trial);if(next)keep(next);return}
 if(!db||!syncCareer)throw Error('Sign in to Nova to use the battle pass.');
 // Null is only what an empty cache looks like, as in buy below.
 const result=await db.transact('career/'+db.uid,c=>c===null?null:fn({...c,kills:Math.max(c.kills||0,stats.kills)}));
 const data=result.snapshot.val();
 owned=data?.owned||{};if(data)stats.kills=Math.max(stats.kills,data.kills);
 record();
 }
 game.pass={
 get kills(){return pretend()?trial.kills:stats.kills},
 get owned(){return pretend()?trial.owned:owned},
 get balance(){return balance(books(catalog),this.kills,this.owned)},
 get open(){return pretend()||!!db&&syncCareer},
 get trial(){return !!pretend()},
 test(kills,fresh){if(pretend())keep({...trial,kills:Math.max(0,kills),owned:fresh?{}:trial.owned})},
 async buy(){await change(c=>buyPass(catalog,c));if(!hasPass(this.owned))throw Error('Check your balance and try again.')},
 async claim(ids){await change(c=>claim(c,ids));if(!ids.some(id=>this.owned[id]))throw Error('Could not claim that yet. Try again.')},
 };
 game.buy=async id=>{
 if(!db||!syncCareer)throw Error('Connect your Nova career to buy items.');
 // A cold Firebase transaction can see null before the server returns the
 // existing career. Let it compare that empty snapshot and retry on conflict.
 const result=await db.transact('career/'+db.uid,c=>c===null?null:purchase(books(catalog),c,id));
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
 game.passChanged?.();
 const xp=stats.kills*100;
 $('sessions').textContent=stats.matches;$('best').textContent=stats.kills;
 $('level').textContent=levelOf(stats.kills);$('xp').value=xp%1000/10;
 $('levelText').textContent=xp%1000+' / 1000 XP';
 if(field&&db){
 try{localStorage.setItem('royale.stats.'+db.uid,JSON.stringify(stats))}catch{}
 if(syncCareer)db.update('career/'+db.uid,stats).catch(()=>{syncCareer=false})
 }
 }
 const shownName=()=>prefs.anonymous?'Anonymous':game.name||'Player';
 function alertUser(text){clearTimeout(msgTimer);notice.textContent=text;msgTimer=setTimeout(()=>notice.textContent='',5500)}
 let rosterStops=[];
 function stopRosters(){for(const stop of rosterStops)stop();rosterStops=[]}
 function close(){stopRosters();screen='';drawer.hidden=true;drawer.removeAttribute('data-view')}
 dialog.addEventListener('cancel',()=>{if(dialog.classList.contains('lobby')&&screen)close()});
 function panel(title){stopRosters();
 screen=title;drawer.dataset.view=title;drawer.hidden=false;const exit=button('×',close);exit.setAttribute('aria-label','Close');drawer.replaceChildren(exit,el('h2',title))
 }
 function setMode(id){
 if(peer&&id==='solo')id='duos';if(peer&&id==='lateSolo')id='lateDuos';
 mode=id;game.mode=id;$('mode').textContent=modes[id][0];$('privacy').textContent=id==='zonePrivate'?'Private':id==='zone'?'Public':peer?'Party match':id==='grass'?'Private':'Public';
 $('modeNote').textContent=late.includes(id)?rank():modes[id][1];
 paintRank();
 if(dialog.dataset.mode!==id){dialog.dataset.mode=id;modeArt(id,$('modeFace'))}
 }
 function face(name,photo,state){
 const node=el('i',(name||'?').slice(0,1).toUpperCase());node.className='face';
 if(photo){
 const img=new Image();img.loading='lazy';img.referrerPolicy='no-referrer';img.alt='';img.src=photo;
 img.onerror=()=>img.remove();node.append(img)
 }
 if(state)node.dataset.state=state;
 return node
 }
 const nameFor=id=>friendNames[id]||'Friend';
 function party(){
 if(!peer)game.showTeammate?.(null);
 const others=peer?[nameFor(peer)]:[...sent.keys()].map(id=>'Waiting for '+nameFor(id));
 $('partyRoster').textContent=[game.name||'You',...others].join('  •  ');
 $('party').textContent=peer?nameFor(peer)+' is in your party':sent.size?'Invites sent':'＋ Invite friend';
 ready.disabled=busy||!!peer&&!leader;
 ready.textContent=busy?'Joining…':peer&&!leader?'Waiting for host':sent.size?'Play while you wait':'Play';
 ready.classList.toggle('long',ready.textContent.length>8);
 setMode(mode)
 }
 game.publishKit=async ({skin,tool,pack})=>{
   if(!db||!peer||catalog.get(skin)?.type!=='skin')return;
   const prefix=leader?'host':'guest';
   try{await db.update('parties/'+(leader?db.uid:peer),{[prefix+'Skin']:skin,[prefix+'Tool']:tool,[prefix+'Pack']:pack})}
   catch{alertUser('Could not update party outfit')}
 };
 async function unsend(ids=[...sent.keys()]){
 for(const id of ids)sent.delete(id);
 await Promise.all(ids.map(id=>db.set('invites/'+id+'/'+db.uid,null).catch(()=>{})))
 }
 function disband(){
 if(db&&peer)db.set('parties/'+(leader?db.uid:peer),null).catch(()=>{});
 if(db)unsend();
 stopParty?.();stopParty=null;peer='';leader=false;party();refreshFriends()
 }
 function watchParty(host){
 stopParty?.();
 const hosting=host===db.uid;
 stopParty=db.watch('parties/'+host,p=>{
 const other=hosting?p.guest:p.guest===db.uid?host:'';
 if(!other){
 if(peer){alertUser(nameFor(peer)+' left the party');peer='';leader=false;party();refreshFriends()}
 return
 }
 if(!peer){
 if(hosting){
 db.disconnect('parties/'+host).catch(()=>{});
 sent.delete(other);unsend();
 }
 alertUser(hosting?nameFor(other)+' joined your party':'You joined '+nameFor(other)+'’s party')
 }
 const joining=peer!==other;
 const startWarmup=hosting&&!peer&&busy&&(game.room?.slot===0||game.room?.joinable);
 peer=other;leader=hosting;mateSkin=hosting?p.guestSkin:p.hostSkin;
 game.showTeammate?.(peer,nameFor(peer),leader?p.guestSkin:p.hostSkin,leader?p.guestTool:p.hostTool,leader?p.guestPack:p.hostPack);
 setMode(readMode(p) in modes?readMode(p):'grass');party();if(joining)close();else refreshFriends();
 if(startWarmup)db.set('parties/'+host+'/started',db.now()).catch(()=>alertUser('Could not start the party match'));
 if(p.started&&!leader&&!busy&&dialog.open&&p.started>db.now()-30000)readyGuest()
 },()=>{if(peer){peer='';leader=false;party();alertUser('Party unavailable')}})
 }
 const inviteData=()=>({at:db.now(),...packMode(mode),...game.equippedKit?.()});
 async function invite(id){
 if(peer)return;
 const first=!sent.size;
 sent.set(id,db.now());party();refreshFriends();
 try{
 if(first){
 // Clear a party left behind by a closed tab, or nobody could join this one.
 await db.set('parties/'+db.uid,null);
 watchParty(db.uid)
 }
 await db.set('invites/'+id+'/'+db.uid,inviteData());
 db.disconnect('invites/'+id+'/'+db.uid).catch(()=>{});
 const stop=db.watch('invites/'+id+'/'+db.uid,v=>{
 if(v.at)return;
 setTimeout(()=>stop());
 if(!sent.has(id))return;
 // Accepting also clears the invite, so check the party before calling it a no.
 db.get('parties/'+db.uid).then(p=>{
 if(p?.guest===id||!sent.has(id))return;
 sent.delete(id);alertUser(nameFor(id)+' can’t play right now');party();refreshFriends()
 }).catch(()=>{})
 },()=>{});
 alertUser('Invite sent to '+nameFor(id))
 }catch{sent.delete(id);alertUser('Could not send the invite. Try again.')}
 party();refreshFriends()
 }
 const decline=id=>{delete pending[id];showInvite();refreshFriends();db.set('invites/'+db.uid+'/'+id,null).catch(()=>{})};
 async function accept(id){
 const offer=pending[id];
 if(!live(offer,db.now()))return alertUser('That invite ran out. Ask '+nameFor(id)+' for a new one.');
 if(busy){
 // A match is running, so go back to the lobby and join from there.
 try{sessionStorage.setItem('royale-join',id)}catch{}
 await leave();location.reload();return
 }
 for(let i=0;i<3&&!dialog.classList.contains('lobby');i++)$('playKit').click();
 try{
 if(peer)disband();else await unsend();
 const kit=game.equippedKit?.()||{};
 await db.set('parties/'+id,{guest:db.uid,...packMode(readMode(offer)),at:db.now(),hostSkin:offer.skin||'ramirez',hostTool:offer.tool||'starter',hostPack:offer.pack||'none',guestSkin:kit.skin||'ramirez',guestTool:kit.tool||'starter',guestPack:kit.pack||'none'});
 watchParty(id);db.disconnect('parties/'+id).catch(()=>{});
 decline(id);
 // Their match may already be open while they wait for us.
 const seat=await db.get('rooms/'+id+'/seats/0');
 if(!busy&&seat?.uid===id&&seat.at>=offer.at&&seat.at>db.now()-30000){peer=id;leader=false;setMode(readMode(offer));readyGuest()}
 }catch{alertUser('Could not join. The party may be full or closed.')}
 }
 const inviteCard=el('section','');inviteCard.id='inviteCard';inviteCard.hidden=true;inviteCard.setAttribute('role','alertdialog');
 const openInvites=()=>db&&prefs.invites?Object.keys(pending).filter(id=>friendNames[id]&&live(pending[id],db.now())):[];
 const dismissed=new Set();
 function showInvite(){
 const id=openInvites().find(id=>!dismissed.has(id+pending[id].at));
 inviteCard.hidden=!id||screen==='Friends';
 if(inviteCard.hidden)return;
 const key=id+pending[id].at;
 const host=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body;
 if(inviteCard.parentNode!==host)host.append(inviteCard);
 if(inviteCard.dataset.key===key)return;
 inviteCard.dataset.key=key;
 const art=el('div','');art.className='modeArt';art.dataset.id=readMode(pending[id]);
 const words=el('div','');words.className='words';
 words.append(el('strong',nameFor(id)+' invited you'),el('small',modes[readMode(pending[id])]?.[0]||'Nova Royale'));
 const clock=el('time','');clock.dataset.at=pending[id].at;words.append(clock);
 const hide=button('×',()=>{dismissed.add(key);showInvite()});hide.className='hide';hide.setAttribute('aria-label','Hide invite');
 const yes=button(busy?'Leave and join':'Join',()=>{dismissed.add(key);inviteCard.hidden=true;accept(id)});yes.className='yes';
 inviteCard.setAttribute('aria-label',nameFor(id)+' invited you to play');
 inviteCard.replaceChildren(art,face(nameFor(id),pictures[id]),words,yes,button('Decline',()=>decline(id)),hide)
 }
 function tick(){
 if(!db)return;
 const now=db.now();
 for(const [id,at] of sent)if(!live({at},now)){
 unsend([id]);alertUser(nameFor(id)+' didn’t answer');party();refreshFriends()
 }
 for(const id in pending)if(!live(pending[id],now)){delete pending[id];badge();showInvite();refreshFriends()}
 for(const clock of document.querySelectorAll('#drawer time,#inviteCard time'))clock.textContent=timeLeft(clock.dataset.at,now)
 }
 setInterval(tick,1000);
 addEventListener('royaleSettings',()=>{badge();showInvite()});
 function badge(){const count=openInvites().length;$('social').dataset.count=count||''}
 function watchPresence(){
 if(presenceOn||!db)return;
 presenceOn=true;
 for(const id in friendNames)watchFriend(id)
 }
 let presenceTimer;
 function watchFriend(id){
 db.watch('/novaChatV2/presence/'+id,v=>{
 presence[id]=v;clearTimeout(presenceTimer);presenceTimer=setTimeout(refreshFriends,60)
 },()=>{})
 }
 function friendRow(id,info){
 const row=el('div',''),label=el('b',nameFor(id)),offer=pending[id];row.className='pal';
 label.append(el('small',offer?'Wants to play '+(modes[readMode(offer)]?.[0]||'with you'):info.text));
 row.append(face(nameFor(id),pictures[id],info.state),label);
 const clock=at=>{const t=el('time',timeLeft(at,db.now()));t.dataset.at=at;return t};
 if(offer){
 const yes=button('Join',()=>accept(id));yes.className='yes';
 label.lastChild.append('  ',clock(offer.at));
 row.append(yes,button('Decline',()=>decline(id)))
 }else if(!peer&&sent.has(id)){
 label.lastChild.replaceChildren('Invite sent  ',clock(sent.get(id)));
 row.append(button('Cancel',async()=>{await unsend([id]);party();refreshFriends()}))
 }else if(!peer){
 const b=button('Invite',()=>invite(id));b.className='invite';b.setAttribute('aria-label','Invite '+nameFor(id));row.append(b)
 }
 return row
 }
 function paintFriends(){
 const body=$('friendList');if(!body)return;
 const scroll=drawer.scrollTop;
 const team=el('section','');team.className='squad';
 const me=el('div','');me.className='mate';
 const mine=game.equippedKit?.().skin||'ramirez',portrait=new Image();portrait.alt='';portrait.src=picture(mine);
 me.append(portrait,el('b',game.name||'You'),el('small',peer&&!leader?'Member':'Party leader'));
 const mate=el('div','');mate.className=peer?'mate':'mate empty';
 if(peer){const look=new Image();look.alt='';look.src=picture(catalog.get(mateSkin)?.type==='skin'?mateSkin:'ramirez');mate.append(look,el('b',nameFor(peer)),el('small',leader?'Member':'Party leader'))}
 else mate.append(el('b',sent.size?'Waiting…':'Open spot'),el('small',sent.size?'First to accept joins':'Invite a friend below'));
 team.append(me,mate);
 if(peer)team.append(button('Leave party',disband));
 body.replaceChildren(team);
 const note=text=>body.append(el('p',text));
 if(!db)return note('Sign in to Nova to see your friends and invite them.');
 if(!friendsReady)return note('Loading friends…');
 const ids=Object.keys(friendNames);
 if(!ids.length)return note('No friends yet. Add people in Nova Chat and they’ll show up here.');
 const now=db.now(),groups={Invites:[],'In Nova Royale':[],Online:[],Offline:[]};
 const q=search.trim().toLowerCase();
 for(const id of ids.sort((a,b)=>friendNames[a].localeCompare(friendNames[b]))){
 if(id===peer||q&&!friendNames[id].toLowerCase().includes(q))continue;
 const info=friendState(presence[id],hidden[id],now);
 groups[live(pending[id],now)?'Invites':['In Nova Royale','Online','Offline'][info.rank]].push(friendRow(id,info))
 }
 for(const [title,rows] of Object.entries(groups)){
 if(!rows.length)continue;
 const group=el('section','');group.className='friendGroup';
 group.append(el('h3',title+' ('+rows.length+')'),...rows);body.append(group)
 }
 if(q&&!Object.values(groups).some(rows=>rows.length))note('No friends match “'+search.trim()+'”.');
 drawer.scrollTop=scroll
 }
 function refreshFriends(){if(screen==='Friends')paintFriends()}
 function friends(){
 panel('Friends');search='';watchPresence();showInvite();
 if(db){
 const find=el('input','');find.type='search';find.placeholder='Search friends';find.setAttribute('aria-label','Search friends');find.autocomplete='off';
 find.oninput=()=>{search=find.value;paintFriends()};drawer.append(find)
 }
 const body=el('div','');body.id='friendList';drawer.append(body);paintFriends()
 }
 function arenaDetails(scoring=false){
   panel(scoring?'Arena scoring':'Arena details');
   const body=el('div','');body.className='arenaDetails';
   body.append(el('h3',rank()));
   if(scoring){
     const grid=el('div','');grid.className='arenaGrid';
     const size=modeInfo[mode].size;
     for(const [label,value] of [['Bus fare',0],['Victory',50],[2,25],[3,10],[5,15],[10,15],[15,10],[20,10],[25,15],[30,10],[35,10],[50,10],['Each elimination',20]]){
       const row=el('div',typeof label==='number'?'Reach top '+label:label);
       if(typeof label==='number'&&label>=30/size)row.className='inactive';
       row.append(el('b','◆ '+value));grid.append(row);
     }
     body.append(grid,el('p','Dimmed milestones are already met at launch and award no points. Placement counts surviving teams.'));
   }else{
     const track=el('div','');track.className='arenaTrack';
     steps.forEach((v,i)=>{
       const tile=el('div','');tile.className=i===division()?'current':'';
       tile.append(el('small',i===division()?'You are here':league(i)),el('b','◆'),el('strong','DIV '+(i+1)),el('span',v.toLocaleString()));
       track.append(tile);
     });
     body.append(track,el('p','Earn Arena points from eliminations and placement in ranked Solo, Duos and Trios. Practice matches are unranked.'));
   }
   body.append(button(scoring?'About':'Scoring',()=>arenaDetails(!scoring)),button('Back',close));drawer.append(body);
 }
 card.querySelector('button').onclick=()=>arenaDetails();
 $('party').onclick=friends;
 $('social').onclick=friends;
 // One tile per mode. Picking a tile shows it on the right, Accept makes it yours.
 async function chooseMode(id){
 setMode(id);close();$('ready').focus({preventScroll:true});
 try{
 if(leader)await db.update('parties/'+db.uid,packMode(mode));
 // Friends who haven't answered yet should see the new mode.
 for(const [friend,at] of sent)await db.set('invites/'+friend+'/'+db.uid,{...inviteData(),at})
 }catch{alertUser('Could not change the party mode')}
 }
 $('terrain').onclick=()=>{
 if(peer&&!leader)return alertUser('The party host picks the mode');
 panel('Choose mode');
 const board=el('div',''),about=el('section',''),name=el('h3',''),text=el('p',''),rooms=el('p',''),accept=button('Accept',()=>chooseMode(picked)),foot=el('footer','');
 board.className='modeBoard';board.setAttribute('role','radiogroup');board.setAttribute('aria-label','Game modes');about.className='modeAbout';about.setAttribute('aria-live','polite');rooms.className='modeRooms';accept.className='modeAccept';
 about.append(name,text,rooms,accept);
 const score=el('div','');score.className='lateScore';text.after(score);
 const order=['solo','duos','trios','squads',...late,'pit','zone','zonePrivate','duel','grass'];
 const tiles=new Map(),news=new Map();let picked=mode;
 const pick=(id,focus)=>{
 picked=id;for(const [key,tile] of tiles){const on=key===id;tile.setAttribute('aria-checked',String(on));tile.tabIndex=on?0:-1}
 score.hidden=!late.includes(id);
 score.replaceChildren(el('strong',rank()),el('div','Bus fare 0   •   Elimination +20'),el('div','Top 25 / 20 / 15     +15 / 10 / 10'),el('div','Top 10 / 5 / 3     +15 / 15 / 10'),el('div','Runner-up +25   •   Win +50'),el('small','Only new team placements count. Ranked points save to Nova.'));
 name.textContent=modes[id][0];text.textContent=modeInfo[id].about;rooms.textContent=news.get(id)||'';rooms.hidden=!news.get(id);
 if(focus)tiles.get(id).focus({preventScroll:true})
 };
 const tell=(id,line)=>{news.set(id,line);if(id===picked&&screen==='Choose mode'){rooms.textContent=line;rooms.hidden=!line}};
 for(const id of order){
 const info=modeInfo[id],tile=button('',()=>pick(id,true)),art=el('div',''),label=el('span','');
 tile.className='modeTile';tile.dataset.mode=id;tile.setAttribute('role','radio');tile.setAttribute('aria-label',modes[id][0]+(id.startsWith('zone')?' '+info.kind:''));
 art.className='modeArt';art.setAttribute('aria-hidden','true');modeArt(id,art);
 const sub=el('small','');sub.innerHTML=people(info.size);sub.append(info.kind);label.className='modeName';label.append(el('b',info.short),sub);
 tile.append(art,label);tile.ondblclick=()=>chooseMode(id);
 // Solo has one seat, so a party can't take it.
 if(peer&&(id==='solo'||id==='lateSolo')){tile.disabled=true;tile.title='Leave your party to play solo'}
 tiles.set(id,tile);board.append(tile)
 }
 board.onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();return chooseMode(picked)}
 const step={ArrowRight:1,ArrowDown:4,ArrowLeft:-1,ArrowUp:-4}[e.key];if(!step)return;e.preventDefault();
 const open=[...tiles].filter(([,tile])=>!tile.disabled).map(([id])=>id);pick(open[(open.indexOf(picked)+step+open.length)%open.length],true)
 };
 const yes=button('',()=>chooseMode(picked)),no=button('',close);yes.append(el('kbd','Enter'),'Accept');no.append(el('kbd','Esc'),'Cancel');foot.className='modeFoot';foot.append(yes,no);
 drawer.replaceChildren(el('h2','Choose mode'),board,about,foot);
 pick(mode,true);
 for(const id of Object.keys(modes)){
 if(id==='zonePrivate'){tell(id,'Friends only · No public matchmaking');continue}
 if(id==='grass'){tell(id,'Opens right away');continue}
 tell(id,'Checking public rooms…');
 import('../src/hoops/net-fire.mjs?v=royale-roster1').then(({watchRoomPlayers})=>{
   if(!board.isConnected||drawer.hidden)return;
   const found=new Map(),cap=late.includes(id)?30:id==="zone"?10:isDrop(id)?15:id==='duel'?2:12,start={...arenaCodes,zone:'RZ0',duel:'RD0',pit:'RP0',solo:'RS0',duos:'RU0',trios:'RT0',squads:'RQ0'}[id];
   for(let n=0;n<12;n++){
     const code=start+String(n).padStart(2,'0');
     rosterStops.push(watchRoomPlayers(code,players=>{
       found.set(n,players);
       const rows=[...found].filter(([,p])=>p?.length).sort(([a],[b])=>a-b);
       tell(id,rows.length?rows.map(([i,p])=>'Room '+(i+1)+'  ·  '+p.length+'/'+cap+'  ·  '+p.join(', ')).join('\n'):
         found.size<12?'Checking public rooms…':[...found.values()].includes(null)?(isDrop(id)?'Bots are ready to play':'Room list unavailable'):isDrop(id)?'0 waiting  ·  Bots fill the island':'0 playing  ·  Start a room');
     }));
   }
 }).catch(()=>tell(id,isDrop(id)?'Bots are ready to play':'Room list unavailable'));
 }
 };
 $('career').onclick=()=>{
 panel('Career');
 const kit=game.equippedKit?.()||{skin:'ramirez'},xp=stats.kills*100,level=1+Math.floor(xp/1000);
 const card=el('section','');card.className='playerCard';
 const art=new Image();art.alt='';art.src=picture(kit.skin);
 const who=el('div','');who.append(el('strong',game.name||'Guest'),el('small','Wearing '+(catalog.get(kit.skin)?.name||'Ramirez')));
 card.append(art,who);
 const progress=el('section','');progress.className='levelCard';
 const bar=el('progress','');bar.max=1000;bar.value=xp%1000;bar.setAttribute('aria-label','Level progress');
 progress.append(el('b',String(level)),el('strong','Level '+level),bar,el('small',(1000-xp%1000)+' XP to level '+(level+1)+'. Each elimination gives 100 XP and 50 V-Bucks.'));
 const board=el('section','');board.className='statBoard';
 const per=stats.matches?(stats.kills/stats.matches).toFixed(1):'0.0';
 for(const [name,value] of [['Eliminations',stats.kills],['K/D',(stats.kills/Math.max(1,stats.deaths)).toFixed(2)],['Sessions played',stats.matches],['Eliminated',stats.deaths],['Elims per session',per],['V-Bucks',game.balance()]]){
 const tile=el('div','');tile.append(el('b',value.toLocaleString()),el('small',name));board.append(tile)
 }
 const closet=el('section','');closet.className='collection';closet.append(el('h3','Collection'));
 for(const [type,name] of [['skin','Outfits'],['tool','Pickaxes'],['pack','Back bling'],['glider','Gliders']]){
 const items=[...catalog].filter(([id,item])=>item.type===type&&id!=='none'&&!item.admin&&!item.base&&(!item.retired||game.owns(id))),have=items.filter(([id])=>game.owns(id)).length;
 const row=el('div',''),meter=el('progress','');meter.max=items.length;meter.value=have;meter.setAttribute('aria-label',name+' collected');
 row.append(el('b',name),el('small',have+' of '+items.length),meter);closet.append(row)
 }
 closet.append(button('Open Item Shop',()=>{close();$('market').click()}));
 drawer.append(card,progress,board,closet);
 if(!db)drawer.append(el('p','Sign in to Nova to save your career and play online.'))
 };
 lobbySettings();
 record();party();
 const connected=connect().catch(()=>null);
 connected.then(async link=>{
 if(!link)return;
 db=link;const uid=db.uid;
 accountScore({operation:'load'}).then(n=>{if(!confirmed)points=n+matchScore;loaded=true;paintRank()}).catch(()=>paintRank());
 const profile=async id=>(await db.get('/novaChatV2/profiles/'+id).catch(()=>null))||{};
 const nameOf=p=>String(p.displayName||p.name||'Nova player').slice(0,32);
 game.name=nameOf(await profile(uid));$('alias').textContent=game.name;party();
 const saved=await db.get('career/'+uid).then(v=>{syncCareer=true;return v}).catch(()=>null);
 owned=saved?.owned||{};game.uid=uid;
 let cached;try{cached=JSON.parse(localStorage.getItem('royale.stats.'+uid))}catch{}
 for(const k of Object.keys(stats))stats[k]=Math.max(stats[k],Number(saved?.[k])||0,Number(cached?.[k])||0);
 record();
 try{
 if(window.top!==window){window.top.novaRoyaleOpen=true;addEventListener('pagehide',()=>{try{window.top.novaRoyaleOpen=false}catch{}})}
 }catch{}
 let joinFrom='';
 try{joinFrom=sessionStorage.getItem('royale-join')||'';sessionStorage.removeItem('royale-join')}catch{}
 const addFriends=ids=>Promise.all(ids.map(async id=>{
 const friend=await profile(id);
 friendNames[id]=nameOf(friend);hidden[id]=friend.status==='offline';
 if(/^(https:\/\/|data:image\/)/.test(friend.photo||''))pictures[id]=friend.photo;
 if(presenceOn)watchFriend(id)
 }));
 await addFriends(Object.keys(await db.get('/novaChatV2/friends/'+uid)||{}));
 friendsReady=true;refreshFriends();
 // New friends can be invited without reloading the game.
 db.watch('/novaChatV2/friends/'+uid,async v=>{
 for(const id in friendNames)if(!v[id]){delete friendNames[id];delete pictures[id]}
 const added=Object.keys(v).filter(id=>!friendNames[id]);
 if(added.length)await addFriends(added);
 badge();refreshFriends()
 },()=>{});
 db.watch('invites/'+uid,v=>{
 pending=v;badge();showInvite();refreshFriends();
 if(!joinFrom)return;
 const id=joinFrom;joinFrom='';
 if(live(pending[id],db.now())&&friendNames[id]){dismissed.add(id+pending[id].at);showInvite();accept(id)}
 else alertUser('That invite ran out. Ask for a new one.')
 },()=>alertUser('Invites unavailable'))
 }).catch(()=>alertUser('Offline • battle royale with bots and Playground available'));
 let beat,exitPath,enter;
 async function leave(){
 clearInterval(beat);game.room?.close?.();
 if(exitPath)await db.set(exitPath,null).catch(()=>{});
 exitPath=null;game.room=null;disband()
 }
 async function join(){
 if(busy)return;busy=true;party();
 try{
 // With invites out, open our own room so a friend can drop straight in.
 const warming=!!sent.size&&!peer;
 if(isDrop(mode)){
 const {dropRoom,localRoom}=await import('./drop-room.mjs?v=141');
 if(mode==='zonePrivate'&&!peer){
   if(warming)throw Error('Wait for your friend to accept before starting.');
   game.room=localRoom(mode,shownName());
 }else{
 await Promise.race([connected,new Promise(ok=>setTimeout(ok,6000))]);
 try{
 if(!db)throw Error('Sign in to Nova to play with real people. Starting with bots.');
 let privateKey='';
 if(mode==='zonePrivate'){
   const host=leader?db.uid:peer, party=await db.get('parties/'+host);
   if(!party?.at || party.guest!==(leader?peer:db.uid))throw Error('Rejoin the party before starting.');
   privateKey=[host,party.guest,party.at].join(':');
 }
 game.room=await dropRoom(mode,shownName(),{privateKey,party:peer&&!leader?peer:leader||warming?db.uid:'',follow:peer&&!leader?peer:'',spare:leader||warming?14000:3500,look:code=>db.get('/novaHoops/rooms/'+code+'/here')});
 if(leader)await db.set('parties/'+db.uid+'/started',db.now())
 }catch(error){
 // No connection is no reason to stay in the lobby.
 if(peer)throw error;
 alertUser(error.message.slice(0,90));game.room=localRoom(mode,shownName())
 }
 }
 record('matches')
 }else if(mode!=='grass'||peer){
 await connected;
 if(!db&&(peer||warming))throw Error('Sign in to Nova for multiplayer');
 if(!peer&&!warming){
 try{
  if(!db)throw Error('Sign in to Nova to play with real people. Starting with bots.');
  const {publicRoom}=await import('./public-room.mjs?v=103');
  game.room=await publicRoom(mode,shownName());
 }catch(error){
  // No connection is no reason to stay in the lobby.
  alertUser(error.message.slice(0,90));
  const {soloRoom}=await import('./sparring.mjs?v=141');game.room=soloRoom();
 }
 }else{
 const hosting=leader||warming;
 const path='rooms/'+(hosting?db.uid:peer),slot=hosting?0:1;
 const seats=await db.get(path+'/seats')||{};
 const session=hosting?crypto.randomUUID():seats[0]?.session;
 if(!session)throw Error('The host left the party');
 const seat=path+'/seats/'+slot;
 const renew=()=>db.set(seat,{session,uid:db.uid,name:shownName(),at:db.now()});
 await renew();exitPath=seat;await db.disconnect(seat);
 beat=setInterval(()=>renew().catch(()=>clearInterval(beat)),10000);
 game.room={path,slot,db,peer,session};
 if(leader)await db.set('parties/'+db.uid+'/started',db.now());
 }
 record('matches')
 }
 close();enter()
 }catch(e){if(exitPath)await leave();busy=false;party();alertUser(e.message.slice(0,90))}
 }
 function readyGuest(){if(enter)join()}
 game.start=callback=>{enter=callback;join()};
 game.bind=callback=>{
 enter=callback;
 // "Play again" reloads the page and goes straight back in.
 let again='';
 try{again=sessionStorage.getItem('royale-again')||'';sessionStorage.removeItem('royale-again')}catch{}
 if (['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('preview') === 'pit' || ['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('preview') === 'duel') {
   setMode(new URLSearchParams(location.search).get('preview'));
   import('./sparring.mjs?v=141').then(({soloRoom})=>{game.room=soloRoom();callback()});
 } else if(['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).get('preview')==='zone'){
   setMode('zonePrivate');
   import('./drop-room.mjs?v=141').then(({localRoom})=>{game.room=localRoom(mode,'You');callback()});
 } else if(['localhost','127.0.0.1'].includes(location.hostname)&&late.includes(new URLSearchParams(location.search).get('preview'))){
   setMode(new URLSearchParams(location.search).get('preview'));
   import('./drop-room.mjs?v=141').then(({localRoom})=>{game.room=localRoom(mode,'You');callback()});
 } else if(isDrop(again)){setMode(again);setTimeout(join)}
 };
 return game
}
