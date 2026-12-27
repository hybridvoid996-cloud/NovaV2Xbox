import {lobbySettings} from "./preferences.mjs?v=151";
import {prefs} from "./settings.mjs?v=151";
import {live,timeLeft,friendState} from "./social.mjs?v=79";
import {balance,owns,purchase} from './wallet.mjs?v=2';
import {books,buyPass,claim,hasPass,levelOf} from './pass.mjs?v=2';
import {catalog,picture} from './catalog.mjs';
import {connect} from './link.mjs?v=53';
import {partyLine,fitMode,SIZE} from './party.mjs?v=2';
import {twists,titleOf} from './twists.mjs?v=1';
const $=id=>document.getElementById(id);
const modes={solo:['Battle Royale Solo','30 drop in • real players and bots'],duos:['Battle Royale Duos','Teams of 2 • bots fill empty seats'],trios:['Battle Royale Trios','Teams of 3 • bots fill empty seats'],squads:['Battle Royale Squads','Teams of 4 • bots fill empty seats'],zone:['Zone Wars','Public • 10 fighters • moving storm'],zonePrivate:['Zone Wars','Private • party and bots only'],duel:['1v1','Two players • facing ramps'],pit:['The Pit','Free-for-all • up to 12'],grass:['Playground','Private • unlimited building']};
const modeOutfits={zone:['drift','elite-agent','ramirez'],zonePrivate:['dahlia','jax'],solo:['drift','ramirez'],duos:['ramirez','raven-team-leader'],trios:['elite-agent','drift','dahlia'],squads:['jax','dahlia','ramirez'],duel:['dahlia','elite-agent'],pit:['drift','raven-team-leader','jax'],grass:['lizard','ramirez']};
const late=['lateSolo','lateDuos','lateTrios'];
const arenaCodes={lateSolo:'RLS',lateDuos:'RLD',lateTrios:'RLT'};
const isDrop=id=>[...late,'zone','zonePrivate','solo','duos','trios','squads'].includes(id)||Object.hasOwn(twists,id);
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
 duel:{short:'1v1',kind:'Duel',size:2,about:'Non-stop 1v1 in a space stadium. Grab your guns in your base, then build and fight with endless materials. If you go down you come straight back. Hit the red button to clear every build. A bot plays you until someone joins.'},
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
// Zero Build, Reload, Solid Gold and the party modes come from their own list.
for(const [id,t] of Object.entries(twists)){
 modes[id]=[titleOf(id),t.line];modeInfo[id]={short:t.short,kind:t.kind,size:t.heads||t.size,about:t.about};modeOutfits[id]=t.outfits
}
// How the mode screen sorts them.
const shelves=[['Battle Royale',['solo','duos','trios','squads']],['Party modes',['rumble','gungame','lava','pit']],['Zero Build',['zeroSolo','zeroDuos','zeroSquads']],['Reload',['reloadDuos','reload']],['Solid Gold',['gold','goldSquads']],['Late Game Arena',late],['Build and fight',['duel','zone','zonePrivate','grass']]];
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
 let db,mode='solo',party=null,seed='',busy=false,screen='',friendNames={},pictures={},pending={},msgTimer;
 // Friend id -> when we invited them. Several invites can be out at once.
 const sent=new Map(),presence={},hidden={};
 let search='',presenceOn=false;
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
 // Everyone in your party, you first. Alone, that is just you.
 const crew=()=>party?.size>1?party.members:[{uid:db?.uid||'me',me:true,leader:true,here:true,name:game.name,ready:false,busy}];
 const crowded=()=>!!party&&party.size>1,leads=()=>!crowded()||party.leads;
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
 if(!busy)id=fitMode(id,crew().length);
 mode=id;game.mode=id;$('mode').textContent=modes[id][0];$('privacy').textContent=id==='zonePrivate'?'Private':id==='zone'?'Public':crowded()?'Party match':id==='grass'?'Private':'Public';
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
 const callName=m=>m.me?game.name||'You':friendNames[m.uid]||m.name||'Player';
 const lookOf=kit=>{const skin=catalog.get(kit?.skin)?.type==='skin'?kit.skin:'ramirez';return {skin,tool:kit?.tool,pack:kit?.pack}};
 const stateOf=m=>!m.here?['away','Reconnecting…']:m.busy?['busy','In a match']:m.ready?['ready','Ready']:['idle','Not ready'];
 // Kick asks once more before it does anything.
 function kickButton(m){
 const b=button('Kick',()=>{
 if(b.dataset.sure)return party.kick(m.uid);
 b.dataset.sure='1';b.textContent='Sure?';setTimeout(()=>{delete b.dataset.sure;b.textContent='Kick'},3500)
 });
 b.className='kick';b.setAttribute('aria-label','Kick '+callName(m)+' from the party');return b
 }
 function crownButton(m){
 const b=button('Make leader',()=>party.promote(m.uid));b.className='promote';b.disabled=!m.here;
 b.setAttribute('aria-label','Make '+callName(m)+' the party leader');return b
 }
 let painted='';
 // Repaints only when something changed, so a Kick button never disappears under the mouse.
 function paintParty(){
 const all=crew(),together=crowded(),boss=leads(),me=all[0],ready_=all.filter(m=>m.ready&&m.here&&!m.busy).length;
 const waiting=all.filter(m=>!m.me&&!(m.ready&&m.here&&!m.busy));
 ready.disabled=busy;
 ready.textContent=busy?'Joining…':together?me.ready?'Cancel':'Ready up':sent.size?'Play while you wait':'Play';
 ready.classList.toggle('long',ready.textContent.length>8);ready.classList.toggle('off',together&&me.ready);
 ready.setAttribute('aria-pressed',String(together&&me.ready));
 const line=$('readyLine');line.hidden=!together;
 line.textContent=!together?'':!me.ready?ready_+' of '+all.length+' ready':waiting.length?'Waiting for '+waiting.map(callName).join(' and '):'Starting…';
 $('terrain').disabled=!boss;$('terrain').textContent=boss?'Change mode':'Leader picks the mode';
 const key=JSON.stringify([boss,together,[...sent.keys()],all.map(m=>[m.uid,callName(m),m.leader,stateOf(m)[0],lookOf(m.me?game.equippedKit?.():m.kit)])]);
 if(key===painted)return;
 painted=key;
 dialog.dataset.party=String(all.length);
 game.showParty?.(together?all.map(m=>({uid:m.uid,me:m.me,name:callName(m),leader:m.leader,state:stateOf(m),...lookOf(m.kit),buttons:boss&&!m.me?[crownButton(m),kickButton(m)]:[]})):null);
 // The bar along the bottom: everyone's card, then the open places.
 const cards=all.map(m=>{
 const card=button('',friends),face_=new Image();face_.alt='';face_.src=picture(lookOf(m.me?game.equippedKit?.():m.kit).skin);
 const [state,words]=stateOf(m);card.className='seat';card.dataset.state=together?state:'idle';
 const name=el('b',callName(m));if(together&&m.leader)name.prepend(crown());
 card.append(face_,name,el('small',together?words:'In lobby'));
 card.setAttribute('aria-label',callName(m)+(together&&m.leader?', party leader':'')+(together?', '+words:''));
 return card
 });
 if(boss)for(let i=all.length;i<SIZE;i++){
 const friend=[...sent.keys()][i-all.length],card=button(friend?'…':'+',friends);
 card.className='seat open';card.title=friend?'Waiting for '+nameFor(friend):'Invite a friend';card.setAttribute('aria-label',card.title);cards.push(card)
 }
 $('partyRoster').replaceChildren(...cards);
 $('party').textContent=together?'Party '+all.length+'/'+SIZE:sent.size?'Invites sent':'＋ Invite friend';
 }
 function crown(){const c=el('span','');c.className='crown';c.innerHTML='<svg viewBox="0 0 24 18" role="img" aria-label="Party leader"><path d="M2 3l5.500 5L12 1l4.500 7L22 3l-2 13H4z"/></svg>';return c}
 function refreshParty(){setMode(mode);paintParty();refreshFriends()}
 game.publishKit=({skin,tool,pack})=>{if(catalog.get(skin)?.type==='skin'){party?.set({kit:{skin,tool,pack}});paintParty()}};
 async function unsend(ids=[...sent.keys()]){
 for(const id of ids)sent.delete(id);
 await Promise.all(ids.map(id=>db.set('invites/'+id+'/'+db.uid,null).catch(()=>{})))
 }
 // The match your party is in, so a friend who joins late can still drop in.
 let running=null;
 const roomLeft=()=>{const r=game.room;return !!r&&(r.party?true:!!r.state&&r.state.kind==='drop'&&!r.state.teams&&r.state.start-r.now()>4000)};
 function openParty(){
 party=partyLine({uid:db.uid,name:shownName,now:()=>db.now(),
 // Someone is allowed in while their invite is out.
 allowed:id=>sent.has(id),
 save(v){try{v?sessionStorage.setItem('royale-party',JSON.stringify(v)):sessionStorage.removeItem('royale-party')}catch{}},
 on:{
 change(){if(!busy&&party.size>1&&!party.leads&&readMode(party.mode) in modes)setMode(readMode(party.mode));refreshParty()},
 joined(id){
 if(party.leads){
 sent.delete(id);if(party.size>=SIZE)unsend();
 if(!busy){setMode(mode);party.setMode(packMode(mode))}
 if(busy&&running&&roomLeft())party.start({...running,at:db.now()},[id])
 }
 // A new name can take a second to arrive.
 setTimeout(()=>{const m=party.members.find(m=>m.uid===id);if(m)alertUser(callName(m)+' joined your party')},400)
 },
 left:id=>alertUser(nameFor(id)+' left the party'),
 kicked(){unready();alertUser('You were removed from the party')},
 over(){unready();alertUser('The party has ended')},
 moved:id=>alertUser(id===db.uid?'You are the party leader now':(friendNames[id]||'Someone else')+' is the party leader now'),
 go(){if(dialog.open&&!busy)join()},
 start(info){
 if(busy||!dialog.open||!enter||!(info?.at>db.now()-30000)||!(readMode(info) in modes))return;
 seed=String(info.seed||'');mode=readMode(info);game.mode=mode;join()
 }
 }})
 }
 function unready(){party.set({ready:false})}
 const inviteData=()=>({at:db.now(),...packMode(mode),...game.equippedKit?.()});
 async function invite(id){
 if(!leads()||crew().length+sent.size>=SIZE)return alertUser(leads()?'Your party is full':'Only the party leader can invite');
 sent.set(id,db.now());refreshParty();
 try{
 if(!party.open){party.set({kit:game.equippedKit?.()});await party.host(packMode(mode))}
 await db.set('invites/'+id+'/'+db.uid,inviteData());
 db.disconnect('invites/'+id+'/'+db.uid).catch(()=>{});
 const stop=db.watch('invites/'+id+'/'+db.uid,v=>{
 if(v.at)return;
 setTimeout(()=>stop());
 // Accepting clears the invite too, but by then they are already in the party.
 if(!sent.has(id))return;
 sent.delete(id);alertUser(nameFor(id)+' can’t play right now');refreshParty()
 },()=>{});
 alertUser('Invite sent to '+nameFor(id))
 }catch{sent.delete(id);alertUser('Could not send the invite. Try again.')}
 refreshParty()
 }
 const decline=id=>{delete pending[id];showInvite();refreshFriends();db.set('invites/'+db.uid+'/'+id,null).catch(()=>{})};
 async function accept(id){
 const offer=pending[id];
 if(!live(offer,db.now()))return alertUser('That invite ran out. Ask '+nameFor(id)+' for a new one.');
 if(busy){
 // A match is running, so go back to the lobby and join from there.
 try{sessionStorage.setItem('royale-join',id)}catch{}
 party.leave();await new Promise(ok=>setTimeout(ok,350));await leave();location.reload();return
 }
 for(let i=0;i<3&&!dialog.classList.contains('lobby');i++)$('playKit').click();
 try{
 await unsend();party.leave();
 party.set({kit:game.equippedKit?.()});
 alertUser('Joining '+nameFor(id)+'…');
 if(!await party.enter(id))throw Error();
 decline(id);close();alertUser('You joined '+nameFor(id)+'’s party')
 }catch{alertUser('Could not join. The party may be full or closed.')}
 refreshParty()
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
 unsend([id]);alertUser(nameFor(id)+' didn’t answer');refreshParty()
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
 }else if(sent.has(id)){
 label.lastChild.replaceChildren('Invite sent  ',clock(sent.get(id)));
 row.append(button('Cancel',async()=>{await unsend([id]);refreshParty()}))
 }else if(leads()&&crew().length+sent.size<SIZE){
 const b=button('Invite',()=>invite(id));b.className='invite';b.setAttribute('aria-label','Invite '+nameFor(id));row.append(b)
 }
 return row
 }
 function paintFriends(){
 const body=$('friendList');if(!body)return;
 const scroll=drawer.scrollTop;
 const team=el('section','');team.className='squad';
 const all=crew(),together=crowded(),boss=leads();
 for(const m of all){
 const mate=el('div',''),look=new Image();mate.className='mate';look.alt='';look.src=picture(lookOf(m.me?game.equippedKit?.():m.kit).skin);
 const [state,words]=stateOf(m),name=el('b',callName(m));if(m.leader)name.prepend(crown());
 mate.dataset.state=together?state:'idle';
 mate.append(look,name,el('small',(m.leader?'Party leader':'Member')+(together?' · '+words:'')));
 if(boss&&!m.me){const tools=el('div','');tools.className='tools';tools.append(crownButton(m),kickButton(m));mate.append(tools)}
 team.append(mate)
 }
 if(boss)for(let i=all.length;i<SIZE;i++){
 const friend=[...sent.keys()][i-all.length],mate=el('div','');mate.className='mate empty';
 mate.append(el('b',friend?'Waiting…':'Open spot'),el('small',friend?nameFor(friend):'Invite a friend below'));team.append(mate)
 }
 if(together){const out=button('Leave party',()=>{party.leave();unsend();alertUser('You left the party');refreshParty()});out.className='out';team.append(out)}
 body.replaceChildren(team);
 const note=text=>body.append(el('p',text));
 if(!db)return note('Sign in to Nova to see your friends and invite them.');
 if(!friendsReady)return note('Loading friends…');
 const ids=Object.keys(friendNames);
 if(!ids.length)return note('No friends yet. Add people in Nova Chat and they’ll show up here.');
 const now=db.now(),groups={Invites:[],'In Nova Royale':[],Online:[],Offline:[]};
 const q=search.trim().toLowerCase();
 for(const id of ids.sort((a,b)=>friendNames[a].localeCompare(friendNames[b]))){
 if(crew().some(m=>m.uid===id)||q&&!friendNames[id].toLowerCase().includes(q))continue;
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
 party?.setMode(packMode(mode));
 // Friends who haven't answered yet should see the new mode.
 for(const [friend,at] of sent)await db.set('invites/'+friend+'/'+db.uid,{...inviteData(),at})
 }catch{alertUser('Could not change the party mode')}
 }
 $('terrain').onclick=()=>{
 if(!leads())return alertUser('The party leader picks the mode');
 panel('Choose mode');
 const board=el('div',''),about=el('section',''),name=el('h3',''),text=el('p',''),rooms=el('p',''),accept=button('Accept',()=>chooseMode(picked)),foot=el('footer','');
 board.className='modeBoard';board.setAttribute('role','radiogroup');board.setAttribute('aria-label','Game modes');about.className='modeAbout';about.setAttribute('aria-live','polite');rooms.className='modeRooms';accept.className='modeAccept';
 about.append(name,text,rooms,accept);
 const score=el('div','');score.className='lateScore';text.after(score);
 const tiles=new Map(),news=new Map();let picked=mode;
 const pick=(id,focus)=>{
 picked=id;for(const [key,tile] of tiles){const on=key===id;tile.setAttribute('aria-checked',String(on));tile.tabIndex=on?0:-1}
 score.hidden=!late.includes(id);
 score.replaceChildren(el('strong',rank()),el('div','Bus fare 0   •   Elimination +20'),el('div','Top 25 / 20 / 15     +15 / 10 / 10'),el('div','Top 10 / 5 / 3     +15 / 15 / 10'),el('div','Runner-up +25   •   Win +50'),el('small','Only new team placements count. Ranked points save to Nova.'));
 name.textContent=modes[id][0];text.textContent=modeInfo[id].about;rooms.textContent=news.get(id)||'';rooms.hidden=!news.get(id);
 tiles.get(id).scrollIntoView({block:'nearest',inline:'nearest'});
 if(focus)tiles.get(id).focus({preventScroll:true})
 };
 const tell=(id,line)=>{news.set(id,line);if(id===picked&&screen==='Choose mode'){rooms.textContent=line;rooms.hidden=!line}};
 for(const [title,ids] of shelves){
 const shelf=el('section',''),row=el('div','');shelf.className='modeShelf';shelf.setAttribute('role','group');shelf.setAttribute('aria-label',title);shelf.append(el('h3',title),row);board.append(shelf);
 for(const id of ids){
 const info=modeInfo[id],tile=button('',()=>pick(id,true)),art=el('div',''),label=el('span','');
 tile.className='modeTile';tile.dataset.mode=id;tile.setAttribute('role','radio');tile.setAttribute('aria-label',modes[id][0]+(id.startsWith('zone')?' '+info.kind:''));
 art.className='modeArt';art.setAttribute('aria-hidden','true');modeArt(id,art);
 const sub=el('small','');sub.innerHTML=people(info.size);sub.append(info.kind);label.className='modeName';label.append(el('b',info.short),sub);
 tile.append(art,label);tile.ondblclick=()=>chooseMode(id);
 // Some modes have too few seats for the whole party.
 if(fitMode(id,crew().length)!==id){tile.disabled=true;tile.title='Your party is too big for this mode'}
 tiles.set(id,tile);row.append(tile)
 }
 }
 board.onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();return chooseMode(picked)}
 const way={ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowUp:[0,-1]}[e.key];if(!way)return;e.preventDefault();
 // The closest card in that direction.
 const from=tiles.get(picked).getBoundingClientRect();let best=null,near=Infinity;
 for(const [id,tile] of tiles){
 if(tile.disabled||id===picked)continue;
 const b=tile.getBoundingClientRect(),x=b.left-from.left,y=b.top-from.top,along=x*way[0]+y*way[1],off=Math.abs(x*way[1])+Math.abs(y*way[0]);
 if(along>5&&along+off*3<near){near=along+off*3;best=id}
 }
 if(best)pick(best,true)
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
   const found=new Map(),cap=late.includes(id)?30:id==="zone"?10:isDrop(id)?15:id==='duel'?2:12,start=twists[id]?.code||{...arenaCodes,zone:'RZ0',duel:'RD0',pit:'RP0',solo:'RS0',duos:'RU0',trios:'RT0',squads:'RQ0'}[id];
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
 record();refreshParty();
 const connected=connect().catch(()=>null);
 connected.then(async link=>{
 if(!link)return;
 db=link;const uid=db.uid;openParty();
 accountScore({operation:'load'}).then(n=>{if(!confirmed)points=n+matchScore;loaded=true;paintRank()}).catch(()=>paintRank());
 const profile=async id=>(await db.get('/novaChatV2/profiles/'+id).catch(()=>null))||{};
 const nameOf=p=>String(p.displayName||p.name||'Nova player').slice(0,32);
 game.name=nameOf(await profile(uid));$('alias').textContent=game.name;refreshParty();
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
 if(!joinFrom){
 // Back from a match, the party picks up where it was.
 let old;try{old=JSON.parse(sessionStorage.getItem('royale-party'))}catch{}
 party.set({kit:game.equippedKit?.(),busy});
 if(old&&!busy)party.restore(old).then(back=>{
 if(back&&party.leads&&readMode(party.mode) in modes)setMode(readMode(party.mode));
 if(back&&again){again='';party.set({ready:true})}}).catch(()=>{})
 }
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
 let enter,again='';
 async function leave(){
 // Your party stays together; only the match closes.
 game.room?.close?.();game.room=null;party?.pause()
 }
 async function join(){
 if(busy)return;
 // A friend is on the way, so leave them a seat.
 if(sent.size&&!crowded())setMode(fitMode(mode,2));
 busy=true;refreshParty();
 try{
 // With invites out, open our own room so a friend can drop straight in.
 const warming=!!sent.size&&!crowded(),together=crowded()||warming,boss=leads();
 if(boss)seed=together?crypto.randomUUID():'';
 const head=together?crowded()?party.leader:db.uid:'';
 if(isDrop(mode)){
 const {dropRoom,localRoom}=await import('./drop-room.mjs?v=151');
 if(mode==='zonePrivate'&&!crowded()){
   if(warming)throw Error('Wait for your friend to accept before starting.');
   game.room=localRoom(mode,shownName());
 }else{
 await Promise.race([connected,new Promise(ok=>setTimeout(ok,6000))]);
 try{
 if(!db)throw Error('Sign in to Nova to play with real people. Starting with bots.');
 game.room=await dropRoom(mode,shownName(),{privateKey:mode==='zonePrivate'?seed:'',party:head,follow:boss?'':head,spare:boss&&together?14000:3500,look:code=>db.get('/novaHoops/rooms/'+code+'/here')});
 }catch(error){
 // No connection is no reason to stay in the lobby.
 if(crowded())throw error;
 alertUser(error.message.slice(0,90));game.room=localRoom(mode,shownName())
 }
 }
 record('matches')
 }else if(mode!=='grass'||together){
 await connected;
 if(!db&&together)throw Error('Sign in to Nova for multiplayer');
 if(!together){
 try{
  if(!db)throw Error('Sign in to Nova to play with real people. Starting with bots.');
  const {publicRoom}=await import('./public-room.mjs?v=151');
  game.room=await publicRoom(mode,shownName());
 }catch(error){
  // No connection is no reason to stay in the lobby.
  alertUser(error.message.slice(0,90));
  const {soloRoom}=await import('./sparring.mjs?v=151');game.room=soloRoom();
 }
 }else{
 const {partyRoom}=await import('./public-room.mjs?v=151');
 game.room=await partyRoom(seed,mode,shownName());
 }
 record('matches')
 }
 if(together&&boss){running={...packMode(mode),seed};if(crowded())party.start({...running,at:db.now()})}
 party?.set({busy:true});
 close();enter()
 }catch(e){busy=false;running=null;game.room?.close?.();game.room=null;party?.set({ready:false});refreshParty();alertUser(e.message.slice(0,90))}
 }
 game.start=callback=>{
 enter=callback;
 // Alone you go straight in. In a party everyone readies up first.
 if(crowded())party.set({ready:!party.ready});else join()
 };
 game.bind=callback=>{
 enter=callback;
 // "Play again" reloads the page and goes straight back in.
 try{again=sessionStorage.getItem('royale-again')||'';sessionStorage.removeItem('royale-again')}catch{}
 if (['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('preview') === 'pit' || ['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('preview') === 'duel') {
   setMode(new URLSearchParams(location.search).get('preview'));
   import('./sparring.mjs?v=151').then(({soloRoom})=>{game.room=soloRoom();callback()});
 } else if(['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).get('preview')==='zone'){
   setMode('zonePrivate');
   import('./drop-room.mjs?v=151').then(({localRoom})=>{game.room=localRoom(mode,'You');callback()});
 } else if(['localhost','127.0.0.1'].includes(location.hostname)&&(late.includes(new URLSearchParams(location.search).get('preview'))||Object.hasOwn(twists,new URLSearchParams(location.search).get('preview')||''))){
   setMode(new URLSearchParams(location.search).get('preview'));
   import('./drop-room.mjs?v=151').then(({localRoom})=>{game.room=localRoom(mode,'You');callback()});
 } else if(isDrop(again)){
   let old;try{old=sessionStorage.getItem('royale-party')}catch{}
   // With a party, playing again means being ready when they are.
   if(!old){setMode(again);again='';setTimeout(join)}
   else if(crowded()){again='';party.set({ready:true})}
 }
 };
 return game
}
