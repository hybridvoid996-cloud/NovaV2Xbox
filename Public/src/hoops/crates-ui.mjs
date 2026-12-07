// Nova Shop: crates. Pick a crate, pay Nova Coins, and watch it open: it drops in, rattles while its glow climbs
// through the tiers, the lid blows off and the item you won rises out. Every crate gives something you don't
// own yet (Nova picks it on the server, see wallet.crate). Opens from the Nova Shop stall in the park (E) or the menu.
import {EFFECTS,DUNKS,AURAS,DANCES,TIER_COLOR} from './fx.mjs?v=112';
import {CRATES,crateHas} from './fx-list2.mjs?v=12';
import {wallet,fmt} from './wallet.mjs?v=113';
import {getFx,setFx,getDunkFx,setDunkFx,setAura} from './menu.mjs?v=127';

const el=(t,c,txt)=>{const e=document.createElement(t);if(c)e.className=c;if(txt!=null)e.textContent=txt;return e};
const TIERS=['Common','Rare','Epic','Legendary','Mythic','Secret'];
const ROWS=()=>[...EFFECTS,...DUNKS,...AURAS,...DANCES];
const rowOf=id=>ROWS().find(r=>r[0]===id);
const kindOf=id=>id.startsWith('cel_')?'cel':DUNKS.some(r=>r[0]===id)?'dunk':AURAS.some(r=>r[0]===id)?'aura':'fx';
const KIND_LABEL={cel:'Dance',dunk:'Dunk effect',aura:'Aura',fx:'Make effect'};
let root=null,api=null,opened=0,busy=false,history=[];

// api: {getLook,setLook(patch),preview(id),celebrate(name),sfx,onClose,onOpen(crate,tier)}
export function openShop(a){api=a;opened=performance.now();if(!root)build();root.hidden=false;document.body.classList.add('lk-open');paint();wallet.refresh?.()}
export function closeShop(){if(!root||root.hidden||busy)return;root.hidden=true;document.body.classList.remove('lk-open');api?.onClose?.()}
export const shopOpen=()=>!!root&&!root.hidden;

function build(){root=el('aside','lk cr');root.hidden=true;root.setAttribute('aria-label','Nova Shop');root.addEventListener('keydown',e=>e.stopPropagation());
 addEventListener('keydown',e=>{if(performance.now()-opened<250||!shopOpen()||busy)return;if(e.code==='Escape'||e.code==='KeyE'&&!e.repeat){e.preventDefault();e.stopImmediatePropagation();closeShop()}},true);
 wallet.on(()=>{if(root&&!root.hidden&&!busy)paint()});document.body.append(root)}

// a 3D crate made of CSS faces; `big` is the one in the opening scene
function crateArt(c,big=false){const [id,,,, ,cols]=c,box=el('div','cr-box'+(big?' big':''));box.dataset.crate=id;cols.forEach((x,i)=>box.style.setProperty('--c'+(i+1),x));
 const cube=el('div','cr-cube');for(const f of ['front','back','left','right','bottom'])cube.append(el('i','cr-f '+f));
 const lid=el('div','cr-lid');lid.append(el('i','cr-f top'),el('i','cr-f lid-front'),el('i','cr-f lid-back'),el('i','cr-f lid-left'),el('i','cr-f lid-right'));cube.append(lid);box.append(el('div','cr-shadow'),cube);return box}
function oddsBar(c){const bar=el('div','cr-odds');const odds=c[4],tot=Object.values(odds).reduce((a,b)=>a+b,0);for(const t of TIERS){if(!odds[t])continue;const s=el('i');s.style.flex=String(odds[t]);s.style.background=TIER_COLOR[t];s.title=t+' '+(odds[t]/tot*100).toFixed(odds[t]<1?1:0)+'%';bar.append(s)}return bar}
function left(c){const pool=ROWS().filter(r=>crateHas(c[3],r[0])&&r[3] in c[4]);return {all:pool.length,mine:pool.filter(r=>wallet.owned.includes(r[0])).length}}

function paint(){root.replaceChildren();
 const head=el('header','lk-head');const t=el('div','lk-title');t.append(el('b','','NOVA SHOP'),el('small','',wallet.coins==null?(wallet.owner?'Owner · crates are free':wallet.signedIn===false?'Sign in to Nova to open crates':'Coins unavailable'):fmt(wallet.coins)+' Nova Coins'));
 const x=el('button','lk-x','✕');x.type='button';x.title='Close (E or Esc)';x.onclick=closeShop;head.append(t,x);root.append(head);
 root.append(el('p','lk-note','Every crate gives you something you don\'t have yet. Rarer tiers are harder to get.'));
 const grid=el('div','cr-grid');
 for(const c of CRATES){const [id,name,price,,odds,cols,tag]=c,card=el('div','cr-card');card.style.setProperty('--c1',cols[0]);card.style.setProperty('--c2',cols[1]);card.style.setProperty('--c3',cols[2]);
  const {all,mine}=left(c),done=mine>=all&&!wallet.owner;const info=el('div','cr-info');info.append(el('b','',name),el('small','',tag+' · '+mine+'/'+all+' owned'),oddsBar(c));
  const b=el('button','cr-open');b.type='button';const poor=!wallet.owner&&wallet.coins!=null&&wallet.coins<price;
  b.append(el('span','lk-coin'),done?'All owned':fmt(price));b.disabled=done||busy||(!wallet.owner&&wallet.coins==null);if(poor){b.classList.add('poor');b.title='You need '+fmt(price)+' Nova Coins'}
  b.onclick=()=>openCrate(c);card.append(crateArt(c),info,b);grid.append(card)}
 root.append(grid);
 if(history.length){root.append(el('p','cr-sub','Opened this session'));const h=el('div','cr-hist');for(const [id,tier] of history.slice(0,8)){const r=rowOf(id),p=el('span','cr-pill',r?.[1]||id);p.style.setProperty('--tier',TIER_COLOR[tier]||'#fff');h.append(p)}root.append(h)}}

// ---------------- the opening scene ----------------
async function openCrate(c){if(busy)return;busy=true;paint();let res;
 const ov=el('div','cro');ov.style.setProperty('--c1',c[5][0]);ov.style.setProperty('--c2',c[5][1]);ov.style.setProperty('--c3',c[5][2]);
 const cv=el('canvas','cro-fx'),stage=el('div','cro-stage'),box=crateArt(c,true),label=el('div','cro-label');label.append(el('small','',c[1]),el('b','','Opening…'));stage.append(box);ov.append(cv,el('div','cro-rays'),stage,label);document.body.append(ov);
 const S=(n,...a)=>{try{api?.sfx?.[n]?.(...a)}catch{}};S('initAudio');S('whoosh',.6);
 try{res=await wallet.crate(c[0])}catch(e){label.querySelector('b').textContent=String(e.message||e).slice(0,60);ov.classList.add('err');setTimeout(()=>{ov.remove();busy=false;paint()},2200);return}
 const tier=res.tier||rowOf(res.won)?.[3]||'Common',ti=Math.max(0,TIERS.indexOf(tier)),tcol=TIER_COLOR[tier]||'#fff';history.unshift([res.won,tier]);
 const fx=particles(cv);let skip=false;ov.addEventListener('pointerdown',()=>{skip=true});
 const wait=ms=>new Promise(r=>{const t0=performance.now();const tick=()=>{if(skip||performance.now()-t0>=ms)return r();requestAnimationFrame(tick)};tick()});
 // 1) drop in
 box.classList.add('drop');await wait(650);S('board',.8);fx.puff(c[5][0]);
 // 2) three rattles, the glow climbing tier by tier up to what you won
 const steps=Math.max(3,ti+1);for(let i=0;i<steps&&!skip;i++){const show=TIERS[Math.min(ti,Math.round(i/(steps-1)*ti))];ov.style.setProperty('--glow',TIER_COLOR[show]);box.classList.remove('shake');void box.offsetWidth;box.classList.add('shake');box.style.setProperty('--amp',(1+i*.6)+'');S('rattle',.7+i*.15);fx.sparks(TIER_COLOR[show],12+i*10);label.querySelector('b').textContent=i===steps-1?'…':'•'.repeat(i+1);await wait(i===steps-1?620:520)}
 // 3) lid off
 ov.style.setProperty('--glow',tcol);ov.classList.add('burst','t-'+tier.toLowerCase());box.classList.remove('shake');box.classList.add('open');S('boom',.5+ti*.15);S('fanfare',ti,1);if(ti>=3)S('shimmer',1);fx.blast(tcol,c[5][0],ti);api?.onOpen?.(c,tier);
 await wait(450);
 // 4) the reveal card
 reveal(ov,res.won,tier,c,fx)}

function reveal(ov,id,tier,c,fx){const r=rowOf(id)||[id,id,0,tier,'',null,['#fff','#fff','#fff']],k=kindOf(id);ov.querySelector('.cro-label')?.remove();
 const card=el('div','cro-card');card.style.setProperty('--tier',TIER_COLOR[tier]);
 const art=el('div','hm-fx-art lk-art cro-art fx-'+id+(r[5]?' fx-pack art-'+r[5]+(k==='aura'?' art-aura':''):''));(r[6]||[]).forEach((x,i)=>art.style.setProperty('--c'+(i+1),x));for(let i=0;i<6;i++)art.append(el('i'));
 const badge=el('span','cro-new','NEW');card.append(badge,art,el('span','cro-tier',tier+' · '+KIND_LABEL[k]),el('b','cro-name',r[1]),el('p','cro-desc',r[4]||''));
 const row=el('div','cro-btns');const eq=el('button','cro-eq','Equip');eq.type='button';eq.onclick=()=>{equip(id);eq.textContent='Equipped';eq.disabled=true};
 const pv=el('button','cro-pv',k==='cel'?'Try it':'Preview');pv.type='button';pv.onclick=()=>{if(k==='cel')api?.celebrate?.(id.slice(4));else api?.preview?.(id);peek(ov,k==='cel'?2800:7000)};
 const again=el('button','cro-again','Open another');again.type='button';const done=el('button','cro-done','Done');done.type='button';
 const finish=()=>{fx.stop();ov.classList.add('out');setTimeout(()=>ov.remove(),300);busy=false;paint()};done.onclick=finish;again.onclick=()=>{finish();setTimeout(()=>openCrate(c),320)};
 row.append(eq,pv,again,done);card.append(row);ov.append(card);requestAnimationFrame(()=>card.classList.add('in'));
 ov.addEventListener('keydown',e=>{if(e.code==='Escape')finish()});done.focus()}

// step the overlay aside so the preview can be seen; any click or key brings it back early
function peek(ov,ms){if(ov.classList.contains('peek'))return;ov.classList.add('peek');const bar=el('button','cro-peekbar','Previewing · click to go back');bar.type='button';ov.append(bar);let tm=0;
 const back=()=>{clearTimeout(tm);ov.classList.remove('peek');bar.remove();removeEventListener('keydown',key,true)},key=e=>{if(e.code==='Escape'){e.stopPropagation();back()}};
 bar.onclick=back;addEventListener('keydown',key,true);tm=setTimeout(back,ms)}

function equip(id){const k=kindOf(id);if(k==='cel'){api?.setLook?.({cel:id.slice(4)});return}if(k==='dunk')setDunkFx([...getDunkFx(),id]);else if(k==='aura'){setAura(id);api?.onAura?.(id)}else setFx([...getFx(),id])}

// ---------------- 2D particles behind the crate ----------------
function particles(cv){const g=cv.getContext('2d');let W=0,H=0,P=[],run=true,rays=0,rayCol='#fff',rayA=0;
 const size=()=>{W=cv.width=innerWidth*devicePixelRatio;H=cv.height=innerHeight*devicePixelRatio};size();addEventListener('resize',size);
 const add=(n,col,{sp=8,up=0,life=1.2,sz=4,grav=.18,shape='dot'}={})=>{const cx=W/2,cy=H*.46;for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=sp*(.3+Math.random())*devicePixelRatio;P.push({x:cx,y:cy,vx:Math.cos(a)*s,vy:Math.sin(a)*s-up*devicePixelRatio,life,age:0,col:Array.isArray(col)?col[i%col.length]:col,sz:sz*(.5+Math.random())*devicePixelRatio,grav,shape,rot:Math.random()*6,vr:(Math.random()-.5)*.4})}};
 let last=performance.now();const loop=now=>{if(!run)return;const dt=Math.min(.05,(now-last)/1000);last=now;g.clearRect(0,0,W,H);
  if(rayA>0){g.save();g.translate(W/2,H*.46);g.rotate(rays+=dt*.35);const R=Math.hypot(W,H);for(let i=0;i<18;i++){g.rotate(Math.PI*2/18);const gr=g.createLinearGradient(0,0,R*.6,0);gr.addColorStop(0,rayCol);gr.addColorStop(1,'rgba(0,0,0,0)');g.globalAlpha=rayA*(i%2?.22:.12);g.fillStyle=gr;g.beginPath();g.moveTo(0,0);g.lineTo(R*.6,-R*.05);g.lineTo(R*.6,R*.05);g.fill()}g.restore();g.globalAlpha=1}
  g.globalCompositeOperation='lighter';P=P.filter(p=>(p.age+=dt)<p.life);for(const p of P){p.vy+=p.grav*devicePixelRatio;p.vx*=.985;p.vy*=.985;p.x+=p.vx;p.y+=p.vy;p.rot+=p.vr;const a=1-p.age/p.life;g.globalAlpha=a;g.fillStyle=p.col;
   if(p.shape==='rect'){g.save();g.translate(p.x,p.y);g.rotate(p.rot);g.fillRect(-p.sz,-p.sz*.45,p.sz*2,p.sz*.9);g.restore()}else{g.beginPath();g.arc(p.x,p.y,p.sz,0,7);g.fill()}}
  g.globalAlpha=1;g.globalCompositeOperation='source-over';requestAnimationFrame(loop)};requestAnimationFrame(loop);
 return {puff:col=>add(26,['rgba(255,255,255,.6)',col],{sp:5,up:-1,life:.7,sz:6,grav:.05}),sparks:(col,n)=>add(n,[col,'#ffffff'],{sp:6,up:3,life:.8,sz:2.6,grav:.25}),
  blast:(col,c1,ti)=>{rayCol=col;rayA=.6+ti*.1;add(140+ti*60,[col,'#ffffff',c1],{sp:12+ti*2,up:4,life:1.6,sz:3.5,grav:.12});add(80+ti*40,[col,c1,'#ffffff'],{sp:10,up:6,life:2.4,sz:5,grav:.22,shape:'rect'})},
  stop(){run=false;removeEventListener('resize',size)}}}
