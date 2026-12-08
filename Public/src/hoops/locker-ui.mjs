// Nova Locker drawer: equip and buy everything from inside the park (opens from the Locker stall with E).
// The game keeps running on the left; previews play on the demo hoop next to the stall.
import {EFFECTS,DUNKS,AURAS,TIER_COLOR,PALETTES,OWNER_FX,DANCES,FINISHERS} from './fx.mjs?v=114';
import {wallet,fmt} from './wallet.mjs?v=115';
import {SHOP,getOwnerFx,setOwnerFx,getFx,setFx,getDunkFx,setDunkFx,getAura,setAura,getFxMode,setFxMode,getFxColor,setFxColor,getFin,setFin} from './menu.mjs?v=130';

const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
const CELS=[['off','Off'],['flex','Flex'],['shimmy','Shimmy'],['sky','Point up'],['dab','Dab'],['small','Too small'],['bow','Bow']];
const danceName=c=>CELS.find(x=>x[0]===c)?.[1]||DANCES.find(r=>r[0]==='cel_'+c)?.[1]||c;
const TABS=[['fx','Make'],['dunk','Dunk'],['fin','Game winners'],['aura','Auras'],['jersey','Jerseys'],['cel','Dances']];
let root=null,tab='fx',ownedOnly=true,api=null,offWallet=null;

// api: {getLook, setLook(patch), preview(id), celebrate(name), onClose}
let openedAt=0;
export function openLocker(a){api=a;openedAt=performance.now();if(!root)build();root.hidden=false;document.body.classList.add('lk-open');paint();wallet.refresh?.();
 if(!offWallet){wallet.on(()=>{if(root&&!root.hidden)paint()});offWallet=true}}
export function closeLocker(){if(!root||root.hidden)return;root.hidden=true;document.body.classList.remove('lk-open');api?.onClose?.()}
export const lockerOpen=()=>!!root&&!root.hidden;

function build(){root=el('aside','lk');root.hidden=true;root.setAttribute('aria-label','Nova Locker');
 root.addEventListener('keydown',e=>e.stopPropagation());
 addEventListener('keydown',e=>{if(performance.now()-openedAt<250)return;if(lockerOpen()&&(e.code==='Escape'||e.code==='KeyE'&&!e.repeat&&document.activeElement?.tagName!=='INPUT')){e.preventDefault();e.stopImmediatePropagation();closeLocker()}},true);
 document.body.append(root)}

function art(id){const row=[...EFFECTS,...DUNKS,...AURAS,...DANCES,...FINISHERS].find(x=>x[0]===id),a=el('div','hm-fx-art lk-art fx-'+id+(row?.[5]?' fx-pack art-'+row[5]+(id.startsWith('aura_')?' art-aura':''):''));if(row?.[6])row[6].forEach((c,i)=>a.style.setProperty('--c'+(i+1),c));for(let i=0;i<(row?.[5]?6:3);i++)a.append(el('i'));return a}
function buyBtn(id,cost,after){const b=el('button','lk-buy');b.type='button';b.append(el('span','lk-coin'),fmt(cost));b.onclick=async()=>{b.disabled=true;b.textContent='Buying…';try{await wallet.buy(id);after?.()}catch(e){b.textContent=String(e.message||e).slice(0,34);setTimeout(paint,2000);return}paint()};return b}

function paint(){root.replaceChildren();
 const head=el('header','lk-head');const t=el('div','lk-title');t.append(el('b','','NOVA LOCKER'),el('small','',wallet.coins==null?(wallet.owner?'Owner · everything unlocked':wallet.signedIn===false?'Sign in to Nova to buy':'Coins unavailable'):fmt(wallet.coins)+' Nova Coins'));
 const x=el('button','lk-x','✕');x.type='button';x.title='Close (E or Esc)';x.onclick=closeLocker;head.append(t,x);root.append(head);
 root.append(loadout());
 const nav=el('nav','lk-tabs');for(const [id,l] of TABS){const b=el('button','',l);b.type='button';b.setAttribute('aria-pressed',String(tab===id));b.onclick=()=>{tab=id;paint()};nav.append(b)}root.append(nav);
 if(tab==='cel')return paintCel();
 const bar=el('div','lk-bar');const own=el('button','lk-chip',ownedOnly?'Your stuff':'Everything');own.title=ownedOnly?'Show everything you can buy':'Show only what you own';own.type='button';own.onclick=()=>{ownedOnly=!ownedOnly;paint()};bar.append(own);
 if(tab==='fx'){const m=getFxMode();for(const [k,l] of [['random','One at random'],['all','All at once']]){const b=el('button','lk-chip',l);b.type='button';b.setAttribute('aria-pressed',String(m===k));b.onclick=()=>{setFxMode(k);paint()};bar.append(b)}}
 root.append(bar);
 if(tab==='jersey')return paintJerseys();
 const LIST=tab==='aura'?AURAS:tab==='dunk'?DUNKS:tab==='fin'?FINISHERS:EFFECTS,on=tab==='aura'?[getAura()].filter(Boolean):tab==='dunk'?getDunkFx():tab==='fin'?getFin():getFx();
 const set=tab==='aura'?l=>setAura(l[l.length-1]||''):tab==='dunk'?setDunkFx:tab==='fin'?setFin:setFx;
 root.append(el('p','lk-note',tab==='fin'?'Plays when your shot wins the game. Everyone on that court gets the cinematic camera. Equip several and one plays at random.':tab==='aura'?'Wear one aura at a time. Everyone in the park sees it.':tab==='dunk'?'Plays when you dunk. Equip several and one plays at random.':'Plays at the hoop when you score. Everyone in the park sees it.'));
 const grid=el('div','lk-grid');
 if(ownedOnly&&!LIST.some(r=>wallet.owned.includes(r[0])))grid.append(emptyBox('Nothing here yet.'));
 if(tab==='fx')for(const [id,name,,tier,desc] of OWNER_FX){if(!wallet.owned.includes(id))continue;const eq=getOwnerFx(id),c=el('div','lk-card lk-owner'+(eq?' is-on':''));c.style.setProperty('--tier',TIER_COLOR[tier]);
  const pv=el('button','lk-pv','▶');pv.type='button';pv.title='Preview on the practice hoop';pv.onclick=()=>api?.preview?.(id);const a=art(id);a.append(pv);
  const info=el('div','lk-info');info.append(el('span','lk-tier','Owner only · plays on made 3s'),el('b','',name),el('small','',desc));
  if(PALETTES[id]){const sw=el('div','lk-sw');const cur=getFxColor(id)||PALETTES[id][0][0];for(const [k,l,,css] of PALETTES[id]){const [x1,x2]=css.split(','),s=el('button');s.type='button';s.title=l;s.setAttribute('aria-pressed',String(k===cur));s.style.background=k==='rainbow'?'conic-gradient(#ff3d5a,#ffb020,#38ff7a,#3c9dff,#a66bff,#ff3d5a)':'linear-gradient(135deg,'+x1+' 50%,'+x2+' 50%)';s.onclick=()=>{setFxColor(id,k);paint()};sw.append(s)}info.append(sw)}
  const act=el('button','lk-eq',eq?'Equipped':'Equip');act.type='button';if(eq)act.setAttribute('aria-pressed','true');act.onclick=()=>{setOwnerFx(!eq,id);paint()};c.append(a,info,act);grid.append(c)}
 const rows=[...LIST].sort((a,b)=>(wallet.owned.includes(b[0])-wallet.owned.includes(a[0]))||a[2]-b[2]);
 for(const [id,name,cost,tier] of rows){const mine=wallet.owned.includes(id);if(ownedOnly&&!mine)continue;const eq=on.includes(id),c=el('div','lk-card'+(eq?' is-on':''));c.style.setProperty('--tier',TIER_COLOR[tier]);
  const pv=el('button','lk-pv','▶');pv.type='button';pv.title='Preview on the demo hoop';pv.onclick=()=>api?.preview?.(id);
  const info=el('div','lk-info');info.append(el('span','lk-tier',tier),el('b','',name));
  if(mine&&PALETTES[id]){const sw=el('div','lk-sw');const cur=getFxColor(id)||PALETTES[id][0][0];for(const [k,l,,css] of PALETTES[id]){const [a,b]=css.split(','),s=el('button');s.type='button';s.title=l;s.setAttribute('aria-pressed',String(k===cur));s.style.background=k==='rainbow'?'conic-gradient(#ff3d5a,#ffb020,#38ff7a,#3c9dff,#a66bff,#ff3d5a)':`linear-gradient(135deg,${a} 50%,${b} 50%)`;s.onclick=()=>{setFxColor(id,k);paint()};sw.append(s)}info.append(sw)}
  let act;if(mine){act=el('button','lk-eq',eq?'Equipped':'Equip');act.type='button';if(eq)act.setAttribute('aria-pressed','true');act.onclick=()=>{set(eq?on.filter(v=>v!==id):[...on,id]);paint()}}else act=buyBtn(id,cost,()=>set([...(tab==='aura'?[]:on),id]));
  const foot=el('div','lk-foot');foot.append(pv,act);const a=art(id);a.append(pv);c.append(a,info,act);grid.append(c)}
 root.append(grid)}

function paintJerseys(){const look=api.getLook()||{},grid=el('div','lk-grid');
 const all=[['classic','Classic',0,'Your own colours'],...SHOP];
 for(const [id,name,cost,desc] of all){const mine=id==='classic'||wallet.owned.includes(id);if(ownedOnly&&!mine)continue;const eq=(look.jerseyStyle||'classic')===id,c=el('div','lk-card lk-jersey s-'+id+(eq?' is-on':''));
  const a=el('div','hm-item-art');a.append(el('b','',String(look.number??23)));const info=el('div','lk-info');info.append(el('b','',name),el('small','',desc));
  let act;if(mine){act=el('button','lk-eq',eq?'Wearing':'Wear');act.type='button';if(eq)act.setAttribute('aria-pressed','true');act.onclick=()=>{api.setLook({jerseyStyle:id});paint()}}else act=buyBtn(id,cost,()=>api.setLook({jerseyStyle:id}));
  c.append(a,info,act);grid.append(c)}root.append(grid)}

function paintCel(){const look=api.getLook()||{},cur=look.cel||'off';root.append(el('p','lk-note','Plays after you score (or press C any time). Pick one to see it. New dances come from the Groove Crate.'));const grid=el('div','lk-grid lk-cels');
 const mine=DANCES.filter(r=>wallet.owned.includes(r[0])).map(r=>[r[0].slice(4),r[1],r]);
 for(const [id,l,r] of mine){const b=el('button','lk-card lk-cel lk-dance'+(cur===id?' is-on':''));b.type='button';b.style.setProperty('--tier',TIER_COLOR[r[3]]);b.append(art(r[0]),el('span','lk-tier',r[3]),el('b','',l));b.onclick=()=>{api.setLook({cel:id});api.celebrate?.(id);paint()};grid.append(b)}
 if(!mine.length)grid.append(emptyBox('No crate dances yet.'));
 for(const [id,l] of CELS){const b=el('button','lk-card lk-cel'+(cur===id?' is-on':''),l);b.type='button';b.onclick=()=>{api.setLook({cel:id});if(id!=='off')api.celebrate?.(id);paint()};grid.append(b)}root.append(grid)}

// what you have on right now; click a slot to jump to that tab
function loadout(){const look=api?.getLook?.()||{},box=el('div','lk-load'),h=el('div','lk-load-h');h.append(el('span','','Equipped'));const shop=el('button','','Get more in the Nova Shop →');shop.type='button';shop.onclick=()=>api?.openShop?.();h.append(shop);box.append(h);
 const name=id=>[...EFFECTS,...DUNKS,...AURAS,...OWNER_FX,...FINISHERS].find(r=>r[0]===id)?.[1]||id;
 const slot=(label,ids,tabId,text)=>{const b=el('button','lk-slot');b.type='button';b.title=ids.length?ids.map(name).join(', '):'Nothing equipped';let a;if(ids.length){a=art(ids[0]);if(ids.length>1)a.append(el('span','lk-slot-n','+'+(ids.length-1)))}else a=el('span','lk-slot-art',text??'—');b.append(a,el('small','',label),el('b','',ids.length?name(ids[0]):'None'));b.onclick=()=>{tab=tabId;paint()};return b};
 const fx=getFx().filter(i=>wallet.owned.includes(i)),fn=getFin().filter(i=>wallet.owned.includes(i)),dk=getDunkFx().filter(i=>wallet.owned.includes(i)),au=[getAura()].filter(i=>i&&wallet.owned.includes(i));
 const cel=look.cel&&look.cel!=='off'?look.cel:'';const jersey=look.jerseyStyle||'classic';
 const js=el('button','lk-slot');js.type='button';{const a=el('span','lk-slot-art',String(look.number??23));js.append(a,el('small','','Jersey'),el('b','',(SHOP.find(x=>x[0]===jersey)?.[1])||'Classic'));js.onclick=()=>{tab='jersey';paint()}}
 const cs=el('button','lk-slot');cs.type='button';{const a=DANCES.some(r=>r[0]==='cel_'+cel)?art('cel_'+cel):el('span','lk-slot-art',cel?'♪':'—');cs.append(a,el('small','','Dance'),el('b','',cel?danceName(cel):'None'));cs.onclick=()=>{tab='cel';paint()}}
 box.append(slot('Make',fx,'fx'),slot('Dunk',dk,'dunk'),slot('Game winner',fn,'fin'),slot('Aura',au,'aura'),js,cs);return box}
function emptyBox(msg){const e=el('div','lk-empty');e.append(el('div','',msg+' Open crates at the Nova Shop to win effects, dunks and dances.'));const b=el('button','','Go to the Nova Shop');b.type='button';b.onclick=()=>api?.openShop?.();e.append(b);return e}
