// Nova Park front menu: Play · Character · Settings · Credits, plus the in-game pause menu.
// Character looks and settings are saved in this browser.
import * as THREE from '/vendor/three/three.module.min.js';
import {wallet,fmt} from './wallet.mjs?v=122';
import {EFFECTS,DUNKS,OWNER_FX,TIER_COLOR,PALETTES,AURAS,DANCES,FINISHERS} from './fx.mjs?v=121';
import {CRATES} from './fx-list2.mjs?v=12';
import {BEARDS,XMAS_JERSEY,BUNDLES,bundleCost,dailyPicks,msToReset} from './xmas-shop.mjs?v=2';
// the aura I wear (one at a time); '' = none
export function getAura(){try{return localStorage.getItem('nova_hoops_aura')||''}catch{return ''}}
export function setAura(id){try{localStorage.setItem('nova_hoops_aura',id||'')}catch{}}
// the make effects I have equipped (they go off at the hoop when I score): one at random, or all at once
export function getFx(){try{return (localStorage.getItem('nova_hoops_fx')||'').split(',').filter(Boolean)}catch{return []}}
export function setFx(list){try{localStorage.setItem('nova_hoops_fx',[...new Set(list)].join(','))}catch{}}
// dunk effects: one of the equipped ones plays when I dunk
export function getDunkFx(){try{return (localStorage.getItem('nova_hoops_dfx')||'').split(',').filter(Boolean)}catch{return []}}
export function setDunkFx(list){try{localStorage.setItem('nova_hoops_dfx',[...new Set(list)].join(','))}catch{}}
// game winners: one of the equipped ones plays when my shot wins the game
export function getFin(){try{return (localStorage.getItem('nova_hoops_fin')||'').split(',').filter(Boolean)}catch{return []}}
export function setFin(list){try{localStorage.setItem('nova_hoops_fin',[...new Set(list)].join(','))}catch{}}
// owner-only Iced Out Bells: on by default for owners, plays on made 3s
// the owner's 3-pointer effect: '0' = off, '1' or nothing = the bells (older saves), otherwise the effect id
export function ownerFxId(){try{const v=localStorage.getItem('nova_hoops_ownerfx');return v==='0'?null:!v||v==='1'?'owner_bells':v}catch{return 'owner_bells'}}
export function getOwnerFx(id='owner_bells'){return ownerFxId()===id}
export function setOwnerFx(on,id='owner_bells'){try{localStorage.setItem('nova_hoops_ownerfx',on?id:'0')}catch{}}
// chosen colour theme for effects that have them
export function getFxColor(id){try{return localStorage.getItem('nova_hoops_fxcol_'+id)||''}catch{return ''}}
export function setFxColor(id,v){try{localStorage.setItem('nova_hoops_fxcol_'+id,v)}catch{}}
export function getFxMode(){try{return localStorage.getItem('nova_hoops_fx_mode')==='all'?'all':'random'}catch{return 'random'}}
export function setFxMode(m){try{localStorage.setItem('nova_hoops_fx_mode',m)}catch{}}
export const SHOP=[['pinstripe','Pinstripe',15000,'Thin white pinstripes'],['city','City Edition',25000,'Black with orange trim'],['retro','Retro 96',35000,'Chest band, old-school'],['camo','Camo',40000,'Street camo print'],['neon','Neon Night',50000,'Glowing trim and number'],['flames','Flames',60000,'Fire up from the hem'],['galaxy','Galaxy',75000,'Deep space and stars'],['gold','Gold Rush',100000,'Black and gold']];

SHOP.push(XMAS_JERSEY);
const load=(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k));return v&&typeof v==='object'?{...d,...v}:d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
export const SETTINGS=load('nova_hoops_settings',{sens:1,invert:false,volume:.9,weather:'auto',quality:'auto',view:'auto',saver:'auto',hints:true,cam3:true,res:'auto',shadows:'auto',fpsCap:0,boards:'auto',songTag:true});
// graphics used to default to High, which is too much for school laptops: move everyone to Auto once
SETTINGS.perfHud=!!SETTINGS.perfHud;
if(SETTINGS.qv!==2){SETTINGS.quality='auto';SETTINGS.qv=2;save('nova_hoops_settings',SETTINGS)}
export function getLook(){return load('nova_hoops_look',null)}

const SKINS=[0x3f2516,0x5a3520,0x7a4a2a,0x8d5a36,0xa86f48,0xc68c64,0xe0b08a,0xf1c9a5];
const JERSEYS=[0x6d4cff,0xff7a2f,0x1f9e69,0xd9445a,0x2f6fe0,0x111318,0xf2f2f2,0xf2c230];
const SHOES=[[0xf4f4f6,0x6d4cff],[0x111214,0xff7a2f],[0xf4f4f6,0xd9445a],[0x1b1d24,0xf4f4f6],[0xf4f4f6,0x1f9e69],[0xff7a2f,0x111214]];
const HAIRS=[['fade','Fade'],['buzz','Buzz'],['afro','Afro'],['twists','Twists'],['braids','Braids'],['bald','Bald']];
const hex=c=>'#'+new THREE.Color(c).getHexString();
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x!=null)n.textContent=x;return n};

let celPrev=null;
export function initMenu({scene,camera,createPlayer,lookFor,onSettings,onLookChange,onPreviewFx}){
 const $=id=>document.getElementById(id),menu=$('hp-lobby');
 let look=getLook()||lookFor(($('hp-name').value||'Player'),{jersey:0x6d4cff,number:23});
 // ---- tabs ----
 const tabs=[...menu.querySelectorAll('.hm-nav button')],panels=[...menu.querySelectorAll('.hm-panel')];let current='play';
 function show(t){current=t;for(const b of tabs)b.classList.toggle('on',b.dataset.tab===t);for(const p of panels)p.hidden=p.dataset.panel!==t;menu.dataset.tab=t;if(t==='character'||t==='shop')buildPreview();if(t==='shop')wallet.refresh()}
 for(const b of tabs)b.onclick=()=>show(b.dataset.tab);
 // ---- character preview: stands on the plaza while the camera circles it ----
 let preview=null;
 function buildPreview(){if(preview)scene.remove(preview.group);preview=createPlayer(scene,{...look});preview.group.position.set(0,0,0);preview.group.rotation.y=-Math.PI/2}
 const C=$('hm-char');
 function row(label,content){const r=el('div','hm-row');r.append(el('span','hm-label',label),content);C.append(r);return r}
 function swatches(list,cur,pick){const w=el('div','hm-swatches');for(const c of list){const b=el('button','hm-sw');b.type='button';const cols=Array.isArray(c)?c:[c];b.style.background=cols.length>1?`linear-gradient(135deg,${hex(cols[0])} 50%,${hex(cols[1])} 50%)`:hex(cols[0]);b.setAttribute('aria-pressed',String(JSON.stringify(c)===JSON.stringify(cur)));b.onclick=()=>{pick(c);paint()};w.append(b)}return w}
 function chips(list,cur,pick){const w=el('div','hm-chips');for(const [v,l] of list){const b=el('button','hm-chip',l);b.type='button';b.setAttribute('aria-pressed',String(v===cur));b.onclick=()=>{pick(v);paint()};w.append(b)}return w}
 function toggle(label,key){const b=el('button','hm-toggle');b.type='button';b.setAttribute('aria-pressed',String(!!look[key]));b.append(el('i'),el('span','',label));b.onclick=()=>{look[key]=!look[key];paint()};return b}
 function paint(){C.replaceChildren();
  row('Skin tone',swatches(SKINS,look.skin,c=>look.skin=c));
  row('Hair',chips(HAIRS,look.hair,v=>look.hair=v));
  row('Facial hair',chips([[false,'Clean'],[true,'Beard'],...BEARDS.filter(([id])=>wallet.owned.includes(id)).map(([id,n])=>[id.slice(6),n])],look.beard||false,v=>look.beard=v));
  {const s=el('input','hm-range');s.type='range';s.min=94;s.max=108;s.value=Math.round((look.build||1)*100);s.oninput=()=>{look.build=s.value/100;commit()};row('Build',s)}
  row('Jersey',swatches(JERSEYS,look.jersey,c=>look.jersey=c));
  row('Design',chips([['classic','Classic'],...SHOP.filter(([id])=>wallet.owned.includes(id)).map(([id,n])=>[id,n])],look.jerseyStyle||'classic',v=>look.jerseyStyle=v));
  row('Celebration',chips([['off','Off'],['flex','Flex'],['shimmy','Shimmy'],['sky','Point up'],['dab','Dab'],['small','Too small'],['bow','Bow'],...DANCES.filter(r=>wallet.owned.includes(r[0])).map(r=>[r[0].slice(4),r[1]])],look.cel||'off',v=>{look.cel=v;celPrev=v!=='off'?{name:'cel_'+v,until:performance.now()+2600}:null}));
  {const n=el('input','hm-num');n.type='number';n.min=0;n.max=99;n.value=look.number??23;n.onchange=()=>{look.number=Math.max(0,Math.min(99,Math.floor(+n.value||0)));commit()};row('Number',n)}
  row('Shoes',swatches(SHOES,[look.shoe,look.shoeAccent],c=>{look.shoe=c[0];look.shoeAccent=c[1]}));
  {const t=el('div','hm-toggles');t.append(toggle('Headband','headband'),toggle('Arm sleeve','sleeve'),toggle('Wristbands','wrist'),toggle('Leg sleeve','legSleeve'));row('Gear',t)}
  commit()}
 function commit(){save('nova_hoops_look',look);if(current==='character'||current==='shop')buildPreview();onLookChange?.({...look})}
 $('hm-random').onclick=()=>{look=lookFor('r'+Math.random(),{jersey:JERSEYS[Math.floor(Math.random()*JERSEYS.length)],number:Math.floor(Math.random()*100)});paint()};
 paint();
 // ---- shop: jerseys bought with Nova Coins on Nova's server ----
 const SH=document.getElementById('hm-shop'),SB=document.getElementById('hm-shop-bal');
 // Shop: Jerseys · Make effects · Dunk effects, with rarity filters and a featured top-tier item.
 let shopTab='today',tierFilter='All';
 const COIN='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#ff7a2f"/><circle cx="12" cy="12" r="6.5" fill="none" stroke="#0a0b0f" stroke-width="2"/><path d="M10 8.5v7l4-7v7" fill="none" stroke="#0a0b0f" stroke-width="1.8" stroke-linejoin="round"/></svg>';
 const price=(n,cls='hm-price')=>{const p=el('span',cls);p.innerHTML=COIN;p.append(fmt(n));return p};
 const TIERS=['Common','Rare','Epic','Legendary','Mythic','Secret','Bundle','Holiday'];
 // ---- every item in the shop, whatever kind it is (for the daily shop and bundles) ----
 const KIND_NAME={jersey:'Jersey',beard:'Beard',fx:'Make effect',dunk:'Dunk effect',aura:'Aura',cel:'Dance',fin:'Game winner'};
 const kindOf=id=>SHOP.some(r=>r[0]===id)?'jersey':BEARDS.some(r=>r[0]===id)?'beard':DUNKS.some(r=>r[0]===id)?'dunk':AURAS.some(r=>r[0]===id)?'aura':DANCES.some(r=>r[0]===id)?'cel':FINISHERS.some(r=>r[0]===id)?'fin':'fx';
 const rowOf=id=>[...SHOP,...BEARDS].find(r=>r[0]===id)||[...EFFECTS,...DUNKS,...AURAS,...DANCES,...FINISHERS].find(r=>r[0]===id);
 const priceOf=id=>rowOf(id)?.[2]||0;
 function isOn(id){const k=kindOf(id);return k==='jersey'?look.jerseyStyle===id:k==='beard'?look.beard===id.slice(6):k==='aura'?getAura()===id:k==='cel'?look.cel===id.slice(4):k==='dunk'?getDunkFx().includes(id):k==='fin'?getFin().includes(id):getFx().includes(id)}
 function equip(id,on=true){const k=kindOf(id);if(k==='jersey'){look.jerseyStyle=on?id:'classic';commit()}else if(k==='beard'){look.beard=on?id.slice(6):false;commit()}else if(k==='aura')setAura(on?id:'');else if(k==='cel'){look.cel=on?id.slice(4):'off';commit()}
  else{const [get,set]=k==='dunk'?[getDunkFx,setDunkFx]:k==='fin'?[getFin,setFin]:[getFx,setFx];set(on?[...get(),id]:get().filter(x=>x!==id))}}
 // art for any item: jersey shirt, beard face or the effect's art
 function itemArt(id){const k=kindOf(id);if(k==='jersey'){const a=el('div','hm-item-art s-'+id);a.append(el('b','',String(look.number??23)));return a}
  if(k==='beard'){const a=el('div','hm-beard-art b-'+id.slice(6)),f=el('i','face');f.append(el('i','eye l'),el('i','eye r'),el('i','beard'),el('i','stache'));a.append(f);return a}return fxArt(id)}
 function buyBtn(id,after){const own=wallet.owned.includes(id),on=own&&isOn(id),b=el('button',own?'hm-chip':'hm-buy');b.type='button';if(own){b.textContent=on?'Equipped':'Equip';if(on)b.setAttribute('aria-pressed','true')}else b.append(price(priceOf(id),'hm-price in'));
  b.onclick=async()=>{if(own){equip(id,!on);paintShop();return}b.disabled=true;b.textContent='Buying…';try{await wallet.buy(id);equip(id,true)}catch(e){b.textContent=e.message.slice(0,40);setTimeout(paintShop,2200);return}after?.();paintShop()};return b}
 const fmtT=ms=>{const s=Math.max(0,Math.floor(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s/60)%60;return h+'h '+String(m).padStart(2,'0')+'m '+String(s%60).padStart(2,'0')+'s'};
 let clockT=0;function clock(node){clearInterval(clockT);const tick=()=>{if(!node.isConnected){clearInterval(clockT);return}const ms=msToReset();node.textContent='New items in '+fmtT(ms);if(ms<1200)setTimeout(paintShop,1500)};tick();clockT=setInterval(tick,1000)}
 // the daily shop: 8 items picked for everyone each day (UTC); no Secrets or bundle-only pieces
 function dailyPool(){const ok=r=>!['Secret','Bundle','Holiday','Owner'].includes(r[3]);return [...SHOP.filter(r=>r[0]!==XMAS_JERSEY[0]),...BEARDS.filter(r=>r[0]!=='beard_santa'),...EFFECTS.filter(ok),...DUNKS.filter(ok),...AURAS.filter(ok),...DANCES,...FINISHERS].map(r=>({id:r[0]}))}
 function dailyCard(id,big){const r=rowOf(id),k=kindOf(id),tier=['jersey','beard'].includes(k)?'':r[3],own=wallet.owned.includes(id),c=el('div','hm-item hm-daily'+(big?' hm-daily-big':'')+(own?' is-owned':''));if(tier)c.style.setProperty('--tier',TIER_COLOR[tier]);
  const top=el('div','hm-daily-top');top.append(el('span','hm-kind',KIND_NAME[k]));if(tier)top.append(el('span','hm-tier',tier));
  const foot=el('div','hm-foot2');if(['fx','dunk','aura','fin'].includes(k)){const pv=el('button','hm-chip','Preview');pv.type='button';pv.onclick=()=>onPreviewFx?.(id);foot.append(pv)}else foot.append(el('span',own?'hm-owned':'',own?'Owned':''));foot.append(buyBtn(id));
  c.append(itemArt(id),top,el('b','',r[1]),el('small','',r[k==='jersey'||k==='beard'?3:4]||''),foot);return c}
 // a bundle banner: every piece, what it would cost alone, and the bundle price for what you're missing
 function bundleCard(b){const cost=bundleCost(b,priceOf,id=>wallet.owned.includes(id)),c=el('div','hm-bundlecard b-'+b.id),save=Math.round((1-b.price/cost.full)*100);
  const head=el('div','hm-bc-head');head.append(el('span','hm-bc-tag',b.tag),el('b','',b.name),el('small','',b.desc));
  const items=el('div','hm-bc-items');for(const id of b.items){const r=rowOf(id),it=el('div','hm-bc-item'+(wallet.owned.includes(id)?' own':''));it.append(itemArt(id),el('b','',r?.[1]||id),el('small','',KIND_NAME[kindOf(id)]));items.append(it)}
  const foot=el('div','hm-bc-foot'),btn=el(cost.missing.length?'button':'span',cost.missing.length?'hm-buy':'hm-chip');
  if(cost.missing.length){const was=el('s','hm-bc-was');was.append(fmt(cost.missing.reduce((s,i)=>s+priceOf(i),0)));foot.append(el('span','hm-bc-save','Save '+save+'%'),was);btn.type='button';btn.append(cost.missing.length===b.items.length?'Get the bundle ':'Get the last '+cost.missing.length+' ',price(cost.price,'hm-price in'));
   btn.onclick=async()=>{btn.disabled=true;btn.textContent='Buying…';try{await wallet.bundle(b.id);for(const id of b.items)if(!['jersey','beard'].includes(kindOf(id))||cost.missing.includes(id))equip(id,true)}catch(e){btn.textContent=e.message.slice(0,40);setTimeout(paintShop,2200);return}paintShop()}}
  else btn.textContent='All owned';foot.append(btn);
  if(b.id==='xmas'){const snow=el('div','hm-bc-snow');for(let i=0;i<18;i++){const f=el('i');f.style.left=(i*5.7+Math.random()*4)%100+'%';f.style.animationDelay=(-Math.random()*6)+'s';f.style.animationDuration=(4+Math.random()*4)+'s';snow.append(f)}c.append(snow)}
  c.append(head,items,foot);return c}
 // the Warrior Bundle (bought piece by piece at full price, as before)
 function warriorCard(set){const B=EFFECTS.filter(x=>x[3]==='Bundle');if(!B.length)return null;const miss=B.filter(([id])=>!wallet.owned.includes(id)),cost=miss.reduce((s,x)=>s+x[2],0),c=el('div','hm-item hm-fx hm-feature hm-bundle');c.style.setProperty('--tier',TIER_COLOR.Bundle);
  const info=el('div','hm-info');info.append(el('span','hm-tier','Bundle'),el('b','','Warrior Bundle'),el('small','',B.map(x=>x[1]).join(' · ')+'. Pick a colour for each one.'));const foot=el('div','hm-foot2'),b=el(miss.length?'button':'span',miss.length?'hm-buy':'hm-chip');
  if(miss.length){b.type='button';b.append(price(cost,'hm-price in'));b.prepend(miss.length===B.length?'Get all '+B.length+' ':'Get the last '+miss.length+' ');b.onclick=async()=>{b.disabled=true;b.textContent='Buying…';try{for(const [id] of miss)await wallet.buy(id);setFx([...new Set([...getFx(),...miss.map(x=>x[0])])])}catch(e){b.textContent=e.message.slice(0,40);setTimeout(paintShop,2200);return}paintShop()}}else b.textContent='All owned';
  foot.append(b);c.append(fxArt(B[0][0]),info,foot);return c}
 function paintToday(){const head=el('div','hm-daily-head'),t=el('span','hm-daily-clock');head.append(el('b','','Daily Shop'),t);SH.append(head);clock(t);
  for(const b of BUNDLES)SH.append(bundleCard(b));
  const picks=dailyPicks(dailyPool(),8),grid=el('div','hm-grid hm-dailygrid');picks.forEach((p,i)=>grid.append(dailyCard(p.id,i===0)));SH.append(grid);
  SH.append(el('p','hm-sub','Crates'));paintCrates(true)}
 function paintBundles(){SH.append(el('p','hm-fxnote','Bundles give you a whole set at once for less. Already own a piece? The price drops to match.'));for(const b of BUNDLES)SH.append(bundleCard(b));const w=warriorCard();if(w)SH.append(w)}
 function paintStyle(){paintJerseys();SH.append(el('p','hm-sub','Beards'));const grid=el('div','hm-grid');for(const [id,name,,desc] of BEARDS){const own=wallet.owned.includes(id),c=el('div','hm-item'+(own&&isOn(id)?' is-on':''));const foot=el('div','hm-foot2');foot.append(own?el('span','hm-owned','Owned'):el('span','',''),buyBtn(id));c.append(itemArt(id),el('b','',name),el('small','',desc),foot);grid.append(c)}SH.append(grid)}
 // colour picker: a swatch per theme (top-left half one colour, bottom-right the other)
 function fxSwatches(id){const L=PALETTES[id];if(!L)return null;const cur=getFxColor(id)||L[0][0],w=el('div','hm-swatches');w.append(el('span','hm-swlabel',(L.find(p=>p[0]===cur)||L[0])[1]));
  for(const [key,label,,sw] of L){const [c1,c2]=sw.split(','),b=el('button','hm-swatch');b.type='button';b.title=label;b.setAttribute('aria-label',label+' colours');b.setAttribute('aria-pressed',String(key===cur));b.style.background=key==='rainbow'?'conic-gradient(#ff3d5a,#ffb020,#38ff7a,#3c9dff,#a66bff,#ff3d5a)':'linear-gradient(135deg,'+c1+' 50%,'+c2+' 50%)';b.onclick=e=>{e.stopPropagation();setFxColor(id,key);paintShop()};w.append(b)}return w}
 function fxArt(id){const row=[...EFFECTS,...DUNKS,...AURAS,...FINISHERS].find(x=>x[0]===id),a=el('div','hm-fx-art fx-'+id+(row?.[5]?' fx-pack art-'+row[5]+(id.startsWith('aura_')?' art-aura':''):''));if(row?.[6])row[6].forEach((c,i)=>a.style.setProperty('--c'+(i+1),c));for(let i=0;i<(row?.[5]?6:3);i++)a.append(el('i'));return a}
 function paintShop(){if(!SH)return;SB.replaceChildren();if(wallet.coins==null)SB.append(wallet.owner?'Owner · everything is free':wallet.signedIn===false?'Sign in to Nova to use Nova Coins':'Nova Coins unavailable right now');else{SB.innerHTML=COIN;SB.append(fmt(wallet.coins),el('small','',' Nova Coins'))}
  if(wallet.testOwner&&!wallet.realOwner)SB.append(el('em','hm-testtag','Owner test · everything unlocked'));
  SH.replaceChildren();const tabs=[['today','Daily Shop',null],['bundles','Bundles',null],['crates','Crates',null],['style','Jerseys & beards',[...SHOP,...BEARDS]],['fx','Make effects',EFFECTS],['dunk','Dunk effects',DUNKS],['cel','Dances',DANCES],['aura','Auras',AURAS],['fin','Game winners',FINISHERS]];
  {const nav=el('div','hm-shoptabs');for(const [id,l,list] of tabs){const b=el('button');b.type='button';b.append(el('b','',l),el('small','',list?list.filter(x=>wallet.owned.includes(x[0])).length+' / '+list.length:id==='today'?'New every day':id==='bundles'?(BUNDLES.length+1)+' bundles':CRATES.length+' crates'));b.setAttribute('aria-pressed',String(shopTab===id));b.onclick=()=>{shopTab=id;tierFilter='All';paintShop()};nav.append(b)}SH.append(nav)}
  if(shopTab==='today')return paintToday();if(shopTab==='bundles')return paintBundles();if(shopTab==='crates')return paintCrates();if(shopTab==='style')return paintStyle();paintFx(shopTab)}
 // crates: the big picture here; opening happens in the crate screen (also at the Nova Shop stall in the park)
 function paintCrates(compact){if(!compact)SH.append(el('p','hm-fxnote','Open a crate to get a random effect, dunk, dance or aura you do not have yet. Find the Nova Shop next to the Nova Locker in the park, or open one right here.'));
  const grid=el('div','hm-crates');for(const [id,name,cost,,odds,cols,tag] of CRATES){const c=el('button','hm-crate'+(id==='vault'?' hm-crate-secret':''));c.type='button';cols.forEach((x,i)=>c.style.setProperty('--c'+(i+1),x));const cube=el('span','hm-crate-art');for(let i=0;i<3;i++)cube.append(el('i'));
   const best=['Secret','Mythic','Legendary','Epic','Rare','Common'].find(t=>odds[t]>0);const bt=el('span','hm-tier',odds.Secret?odds.Secret+'% Secret':odds.Mythic?odds.Mythic+'% Mythic':'Up to '+best);bt.style.setProperty('--tier',TIER_COLOR[best]);c.append(cube,bt,el('b','',name),el('small','',tag),price(cost,'hm-price in'));c.onclick=()=>dispatchEvent(new CustomEvent('nova-open-crates',{detail:{crate:id}}));grid.append(c)}SH.append(grid)}
 function paintJerseys(){const grid=el('div','hm-grid');
  for(const [id,name,cost,desc] of SHOP){const own=wallet.owned.includes(id),on=look.jerseyStyle===id,card=el('div','hm-item s-'+id+(on?' is-on':''));const art=el('div','hm-item-art');art.append(el('b','',String(look.number??23)));
   const foot=el('div','hm-foot2'),btn=el('button',own?'hm-chip':'hm-buy');btn.type='button';if(own){btn.textContent=on?'Equipped':'Equip';if(on)btn.setAttribute('aria-pressed','true')}else btn.append(price(cost,'hm-price in'));
   btn.onclick=async()=>{if(own){look.jerseyStyle=on?'classic':id;commit();paintShop();return}btn.disabled=true;btn.textContent='Buying…';try{await wallet.buy(id);look.jerseyStyle=id;commit()}catch(e){btn.textContent=e.message.slice(0,40);setTimeout(paintShop,2200);return}paintShop()};
   foot.append(own?el('span','hm-owned','Owned'):el('span','',''),btn);card.append(art,el('b','',name),el('small','',desc),foot);grid.append(card)}SH.append(grid)}
 function paintFx(kind){const dunk=kind==='dunk',aura=kind==='aura',cel=kind==='cel',fin=kind==='fin',LIST=fin?FINISHERS:cel?DANCES:aura?AURAS:dunk?DUNKS:EFFECTS,get=fin?getFin:cel?()=>look.cel&&look.cel!=='off'?['cel_'+look.cel]:[]:aura?()=>[getAura()].filter(Boolean):dunk?getDunkFx:getFx,set=cel?l=>{look.cel=(l[l.length-1]||'cel_off').slice(4);commit()}:aura?l=>setAura(l[l.length-1]||''):fin?setFin:dunk?setDunkFx:setFx,on=get(),mine=LIST.filter(([id])=>wallet.owned.includes(id)).map(([id])=>id);
  SH.append(el('p','hm-fxnote',fin?'Plays when YOUR shot wins the game, instead of your make effect. Everyone playing on that court gets the cinematic camera; everyone else in the park sees the effect. Equip several and one plays at random.':cel?'Your celebration after you score (or press C). Each dance has its own sparkle effect. Wear one at a time.':aura?'Glows around your player all the time, in the park and in games. Everyone sees it. Wear one at a time.':dunk?'Goes off when you dunk, instead of your make effect. Equip several and one plays at random.':'Goes off at the hoop every time you score. Everyone in the park sees it.'));
  {const bar=el('div','hm-fxbar'),f=el('div','hm-filters');for(const t of ['All',...TIERS.filter(t=>(t!=='Secret'&&t!=='Bundle')||LIST.some(x=>x[3]===t))]){const b=el('button','hm-filter',t);b.type='button';if(t!=='All')b.style.setProperty('--tier',TIER_COLOR[t]);b.setAttribute('aria-pressed',String(tierFilter===t));b.onclick=()=>{tierFilter=t;paintShop()};f.append(b)}bar.append(f);
   const opts=el('div','hm-opts');if(kind==='fx'){const mode=getFxMode();for(const [m,l] of [['random','One at random'],['all','All at once']]){const b=el('button','hm-chip',l);b.type='button';b.setAttribute('aria-pressed',String(mode===m));b.onclick=()=>{setFxMode(m);paintShop()};opts.append(b)}}
   if(mine.length&&!aura&&!cel){const all=mine.every(id=>on.includes(id)),b=el('button','hm-chip',all?'Unequip all':'Equip all');b.type='button';b.onclick=()=>{set(all?[]:mine);paintShop()};opts.append(b)}bar.append(opts);SH.append(bar)}
  // the Warrior Bundle: one banner that can buy every piece you are missing
  if(kind==='fx'&&(tierFilter==='All'||tierFilter==='Bundle')){const B=LIST.filter(x=>x[3]==='Bundle');if(B.length){const miss=B.filter(([id])=>!wallet.owned.includes(id)),cost=miss.reduce((s,x)=>s+x[2],0),c=el('div','hm-item hm-fx hm-feature hm-bundle');c.style.setProperty('--tier',TIER_COLOR.Bundle);
   const info=el('div','hm-info');info.append(el('span','hm-tier','Bundle'),el('b','','Warrior Bundle'),el('small','',B.map(x=>x[1]).join(' · ')+'. Pick a colour for each one.'));const foot=el('div','hm-foot2'),b=el(miss.length?'button':'span',miss.length?'hm-buy':'hm-chip');
   if(miss.length){b.type='button';b.append(price(cost,'hm-price in'));b.prepend(miss.length===B.length?'Get all '+B.length+' ':'Get the last '+miss.length+' ');b.onclick=async()=>{b.disabled=true;b.textContent='Buying…';try{for(const [id] of miss)await wallet.buy(id);set([...new Set([...get(),...miss.map(x=>x[0])])])}catch(e){b.textContent=e.message.slice(0,40);setTimeout(paintShop,2200);return}paintShop()}}else b.textContent='All owned';
   foot.append(b);c.append(fxArt(B[0][0]),info,foot);SH.append(c)}}
  const card=([id,name,cost,tier,desc],big)=>{const own=wallet.owned.includes(id),eq=on.includes(id),c=el('div','hm-item hm-fx'+(big?' hm-feature':'')+(tier==='Secret'?' hm-secret':'')+(eq?' is-on':''));c.style.setProperty('--tier',TIER_COLOR[tier]);
   const t=el('span','hm-tier',tier),info=el('div','hm-info');info.append(t,el('b','',name),el('small','',desc));{const sw=fxSwatches(id);if(sw)info.append(sw)}
   const foot=el('div','hm-foot2'),pv=el('button','hm-chip','Preview');pv.type='button';pv.onclick=()=>{if(cel){celPrev={name:id,until:performance.now()+2600};return}onPreviewFx?.(id)};
   const b=el('button',own?'hm-chip':'hm-buy');b.type='button';if(own){b.textContent=eq?'Equipped':'Equip';if(eq)b.setAttribute('aria-pressed','true')}else b.append(price(cost,'hm-price in'));
   b.onclick=async()=>{if(own){set(eq?on.filter(x=>x!==id):[...on,id]);paintShop();return}b.disabled=true;b.textContent='Buying…';try{await wallet.buy(id);set([...get(),id])}catch(e){b.textContent=e.message.slice(0,40);setTimeout(paintShop,2200);return}paintShop()};
   foot.append(pv,b);c.append(fxArt(id),info,foot);if(own)c.append(el('span','hm-check','Owned'));return c};
  if(kind==='fx'&&tierFilter==='All')for(const [id,name,,tier,desc] of OWNER_FX){if(!wallet.owned.includes(id))continue;const on2=getOwnerFx(id),c=el('div','hm-item hm-fx hm-feature hm-owner'+(on2?' is-on':''));c.style.setProperty('--tier',TIER_COLOR[tier]);
   const info=el('div','hm-info'),tag=el('span','hm-tier hm-owner-tag','Owner only');info.append(tag,el('b','',name),el('small','',desc));{const sw=fxSwatches(id);if(sw)info.append(sw)}const foot=el('div','hm-foot2'),pv=el('button','hm-chip','Preview');pv.type='button';pv.onclick=()=>onPreviewFx?.(id);
   const b=el('button','hm-chip',on2?'Equipped':'Equip');b.type='button';if(on2)b.setAttribute('aria-pressed','true');b.onclick=()=>{setOwnerFx(!on2,id);paintShop()};foot.append(pv,b);c.append(fxArt(id),info,foot);SH.append(c)}
  const shown=LIST.filter(x=>tierFilter==='All'||x[3]===tierFilter);
  // featured: the secrets first, then the top Mythic
  const feat=tierFilter==='All'?[...LIST.filter(x=>x[3]==='Secret'),[...LIST].reverse().find(x=>x[3]==='Mythic')].filter(Boolean):[];for(const x of feat)SH.append(card(x,true));
  const grid=el('div','hm-grid');for(const x of shown)if(!feat.includes(x))grid.append(card(x));SH.append(grid)}
 paintShop();wallet.on(()=>{if(current==='character')paint();paintShop()});
 // bundle promo on the Play screen: one click opens Shop → Bundles
 {const promo=el('button','hm-promo');promo.type='button';$('hp-enter')?.after(promo);
  const paintPromo=()=>{const b=BUNDLES[0];if(!b){promo.hidden=true;return}const cost=bundleCost(b,priceOf,id=>wallet.owned.includes(id));promo.hidden=!cost.missing.length;const save=cost.full?Math.round((1-b.price/cost.full)*100):0;
   promo.replaceChildren(el('span','hm-promo-tag',b.tag),el('b','',b.name),el('small','',b.items.length+' items in one'+(save>0?' · save '+save+'%':'')),el('em','hm-promo-go','See bundle'))};
  promo.onclick=()=>{shopTab='bundles';tierFilter='All';show('shop');paintShop()};paintPromo();wallet.on(paintPromo)}
 // ---- settings ----
 const SP=$('hm-settings');
 function srow(label,content,hint){const r=el('div','hm-row');const l=el('span','hm-label',label);if(hint)l.append(el('small','',hint));r.append(l,content);SP.append(r)}
 function seg(key,opts){const w=el('div','hm-chips');for(const [v,l] of opts){const b=el('button','hm-chip',l);b.type='button';b.setAttribute('aria-pressed',String(SETTINGS[key]===v));b.onclick=()=>{SETTINGS[key]=v;applySettings();paintSettings()};w.append(b)}return w}
 function slider(key,min,max,step){const s=el('input','hm-range');s.type='range';s.min=min;s.max=max;s.step=step;s.value=SETTINGS[key];s.oninput=()=>{SETTINGS[key]=+s.value;applySettings()};return s}
 function paintSettings(){SP.replaceChildren();
  srow('Mouse sensitivity',slider('sens',.3,2.2,.05));
  srow('Invert look',seg('invert',[[false,'Off'],[true,'On']]));
  srow('Volume',slider('volume',0,1,.05));
  srow('Weather',seg('weather',[['auto','Auto'],['sunset','Sunset'],['day','Day'],['snow','Snow'],['night','Night']]),'Auto: the park weather everyone sees. Others change only your screen');
  srow('Graphics',seg('quality',[['auto','Auto'],['high','High'],['medium','Medium'],['low','Low'],['potato','Potato']]),'Potato: the lightest look, for very slow school laptops');
  srow('Resolution',seg('res',[['auto','Auto'],[1,'100%'],[.75,'75%'],[.5,'50%']]),'Lower draws fewer pixels: the biggest FPS boost. Auto adjusts by itself');
  srow('Shadows',seg('shadows',[['auto','Auto'],['on','On'],['off','Off']]),'Off is a big FPS boost on weak graphics chips');
  srow('FPS limit',seg('fpsCap',[[0,'Off'],[60,'60'],[30,'30']]),'A cap keeps a laptop cooler, so it slows down less after a few minutes');
  srow('Moving billboards',seg('boards',[['auto','Auto'],['on','On'],['off','Still']]),'Still: the park ads stop animating. Saves work every frame');
  srow('Render distance',seg('view',[['auto','Auto'],['far','Far'],['medium','Medium'],['near','Near']]),'Near draws less of the far park: more FPS. Effects always show');
  srow('Performance mode',seg('saver',[['auto','When unplugged'],['on','On'],['off','Off']]),'Lower resolution, no shadows, shorter view. Auto turns it on when a laptop is unplugged');
  srow('Performance info',seg('perfHud',[[false,'Off'],[true,'On']]),'FPS and graphics check · F3');
  srow('Control hints',seg('hints',[[true,'Show'],[false,'Hide']]));
  srow('3-pointer camera',seg('cam3',[[true,'On'],[false,'Off']]));
  srow('Show my music',seg('songTag',[[true,'On'],[false,'Off']]),'Shows the Nova Music song you are playing above your head for everyone in the park')}
 function applySettings(){save('nova_hoops_settings',SETTINGS);onSettings?.(SETTINGS)}
 paintSettings();
 // the pause menu re-uses the settings panel
 return {get look(){return {...look}},show,setLook(p){Object.assign(look,p);commit()},
  get previewActive(){return !menu.hidden&&(current==='character'||current==='shop')&&!!preview},
  hidePreview(){if(preview){scene.remove(preview.group);preview=null}},
  // camera for the character screen: a slow orbit close to the player
  tick(t,dt){if(!preview||menu.hidden||(current!=='character'&&current!=='shop')){return false}preview.setState(celPrev&&performance.now()<celPrev.until?celPrev.name:'idle');preview.update(dt,0,{});
   const a=t*.25,k=innerWidth<900?0:current==='shop'?(innerWidth<1200?0:2.1):.75,r=current==='shop'?3.6:3.1;camera.position.set(Math.cos(a)*r,1.5,Math.sin(a)*r);camera.lookAt(Math.sin(a)*k,1.05,-Math.cos(a)*k);return true},
  settingsInto(host){host.append(SP)},saveSettings(){applySettings();paintSettings()},settingsBack(){$('hm-settings-home').append(SP)}}}
