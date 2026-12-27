import {catalog,cosmetic,picture,restock,styles,wear} from './catalog.mjs';
import {rarities,shop as madeShop} from './made.mjs?v=3';
import {kinds,lineup,today} from './lineup.mjs?v=141';
import {home} from "./home.mjs?v=151";
import {items} from "./loadout.mjs?v=151";
import {paint,finishes,standardCount,passWrap,wrapNumber} from "./wraps.mjs?v=151";
import {passBoard} from "./pass-view.mjs?v=151";
import {propGeometry} from "./props.mjs";
import {homemade,forged} from "./forged.mjs?v=151";
import * as T from "/vendor/three/three.module.min.js";
import { Runner, rig } from "./motion.mjs?v=freebuild-151";

import {glider as makeGlider} from "./gliders.mjs?v=151";
import {emotes,freeEmotes} from "./emotes.mjs?v=2";
import {playTune} from "./emote-music.mjs?v=2";
import {prefs} from "./settings.mjs?v=151";
import {twistOf} from "./twists.mjs?v=1";
import {prepareSkin,prepareTool} from "./outfits.mjs?v=82";
const palette = {
  ramirez:["#8df2ff","#176fb5"],starter:["#8bbede","#344b78"],
  lizard:["#52ddcd","#117285"], dahlia:["#db9dff","#6041ba"], lara:["#ffc680","#a24425"],
  crowbar:["#80c9ff","#20559d"], "ice-breaker":["#68f0fc","#0874ad"], star:["#ffa2ee","#9d42cc"]
};
const $ = id => document.getElementById(id);
const store = "nova.stride.locker.v1";

export async function locker(renderer,loader) {
  const dialog=$("locker"), stage=$("kitStage"), pad=$("kitDrag"), canvas=renderer.domElement;
  const preview=new T.Scene(), runner=new Runner();
  runner.pos.set(0,0,0);
  preview.add(new T.HemisphereLight(0xe6f4ff,0xedc2ee,1.6));
  function light(color,intensity,x,y,z) {
    const l=new T.DirectionalLight(color,intensity);
    l.position.set(x,y,z);
    preview.add(l);
  }
  light(0xfff8dd,2.25,-3,5,5);
  light(0xb1faff,3,3,3,-4);
  light(0x98bcff,.85,4,1,2);
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,30);
  function frame(width,height,y) {
    Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2});
    camera.position.set(0,y,5);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  }
  const cast=new Map(), picks=new Map(), icons=new Map(), buttons=new Map();
  const ids=["ramirez","starter"];
  // Approximate sizes keep the bar honest when the server omits a length.
  const weight={ramirez:5.5e6,starter:.22e6}, received={};
  home();
  function progress(n){if(n>5)$("boot").querySelector("span").textContent=n<90?"Loading outfits":"Opening the lobby";$("loadBar").value=n;$("pct").textContent=n+"%";}
  progress(5);

  const check=import("../src/control-client.js").then(m=>m.control("status"))
    .then(status=>status?.owner===true).catch(()=>false);
  // A copy running on this computer is for testing, so everything is unlocked.
  const testing=["localhost","127.0.0.1"].includes(location.hostname);
  const stocked=restock();
  const access=testing||Promise.race([check,new Promise(resolve=>setTimeout(()=>resolve(false),8000))]);
  const loaded=await Promise.allSettled(ids.map(async id=>{

    return loader.loadAsync("./"+id+".glb",e=>{
      received[id]=Math.min(1,e.loaded/(e.lengthComputable&&e.total||weight[id]));
      const sum=ids.reduce((n,key)=>n+weight[key],0);
      progress(Math.floor(5+85*ids.reduce((n,key)=>n+weight[key]*(received[key]||0),0)/sum));
    });
  }));
  const owner=await access;
  for(const [i,result] of loaded.entries()) {
    const id=ids[i];
    if(result.status==="rejected"){
      console.warn("Could not load "+id,result.reason);
      continue;
    }
    if(!result.value)continue;
    const model=result.value.scene;
    if(id==="ramirez") cast.set(id,rig(prepareSkin(model,id),new T.Group()));
    else picks.set(id,prepareTool(id,model));
  }
  if(!cast.size || !picks.size)throw new Error("Missing outfit or pickaxe. Reload to try again.");
  let saved={};
  if(owner)try {saved=JSON.parse(localStorage.getItem(store+".owner"))||{};}catch{}

  const saveKey=owner?store+".owner":store;
  let skin=cast.has(saved.skin)?saved.skin:cast.keys().next().value;
  let tool=picks.has(saved.tool)?saved.tool:picks.keys().next().value;
  let active,rotation,drag,animation,playing=false;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let glider="default-glider",unfold=1;
  let pack="none",pending=0,offer=null,shopping=false,passing=false,busy=false,original;
  const packs=new Map([["none",null]]);
  const gliders=new Map();
  const types={skin:cast,tool:picks,pack:packs,glider:gliders,emote:new Map(),wrap:new Map()};
  // Eight emotes sit on the wheel. dancing is the one being looked at.
  let wheel=[...freeEmotes,...Array(8-freeEmotes.length).fill(null)],spoke=0,dancing=null,tried=null,audio,beat;
  const names={skin:"Outfit",tool:"Pickaxe",pack:"Back bling",glider:"Glider",emote:"Emote",wrap:"Weapon wrap"};
  const plurals={skin:"Outfits",tool:"Pickaxes",pack:"Back bling",glider:"Gliders",emote:"Emotes",wrap:"Wraps"};
  const build=async(id,type)=>{if(type==="emote")return id;if(type==="wrap")return gun("scar");const m=type==="glider"?await makeGlider(loader,id):await cosmetic(loader,id);return type==="skin"?rig(m,new T.Group()):m};
  // Admin items belong to Nova's owner and admins. Everyone else never sees
  // them, and the role is only asked for once it could matter.
  let staff=owner,asked;
  const askStaff=()=>asked??=owner?Promise.resolve(true):import("../src/control-client.js").then(m=>m.control("ownerStudioAccess"))
    .then(a=>a?.allowed===true).catch(()=>false).then(yes=>{if(yes){staff=true;addFinishes();updateShop();$("editShop").hidden=false}return yes});
  const owned=id=>catalog.get(id)?.admin?staff:owner||lounge.owns(id);
  // Styles of one item share a card; this is the item that card stands for.
  const cardOf=id=>catalog.get(id)?.base??id;
  const lastStyle={};
  const selection=()=>({skin,tool,pack,glider});
  function restore(){if(original)({skin,tool,pack,glider}=original)}
  function hush(){beat?.stop();beat=null}
  function perform(id,loud=true){
    hush();dancing=id&&{...emotes[id],t:0};
    if(!id||!loud||!prefs.volume||!prefs.volEmotes||!window.AudioContext)return;
    audio??=new AudioContext();if(audio.state==="suspended")audio.resume().catch(()=>{});
    const out=audio.createGain();out.gain.value=prefs.volume*prefs.volEmotes/1e4;out.connect(audio.destination);
    const tune=playTune(audio,out,id);beat={stop(){tune.stop();setTimeout(()=>out.disconnect(),600)}};
  }
  async function previewItem(id){
    const request=++pending;
    const {type,name}=catalog.get(id),models=types[type];
    if(shopping){
      $("detailArt").replaceChildren(icons.get(id).cloneNode());
      $("detailType").textContent=names[type];
      $("detailTitle").textContent=name;
      $("detailText").textContent=styles.has(cardOf(id))?styles.get(cardOf(id)).length+" styles included. Try them all on before you buy.":{
        skin:"Wear this outfit across all Nova Royale modes."+(catalog.get(id).made?.author?" Model by "+catalog.get(id).made.author.replace(/\s*\(https?:.*$/,"")+".":""),
        tool:"Equip this harvesting tool with any outfit.",
        pack:"Pair this back bling with any outfit in your locker.",
        glider:"Ride it down from the battle bus in every Battle Royale mode.",
        emote:"Put it on your emote wheel and dance in any mode. Comes with its own beat.",
        wrap:"Covers every weapon. Pick it for single guns in the Locker."
      }[type];
      dialog.dataset.kind=type;
      dialog.style.setProperty("--a","var(--a-"+id+")");dialog.style.setProperty("--b","var(--b-"+id+")");
      $("priceTag").textContent="";
      $("buy").textContent="Loading…";
    }
    offer=null;
    $("buy").disabled=true;
    $("deal").textContent="Loading "+name+"…";
    try{
      if(!models.has(id)){
        const m=await build(id,type);
        if(request!==pending)return;
        models.set(id,m);
      }
      if(request!==pending)return;
      if(shopping||passing)restore();
      if(type==="skin")skin=id;
      if(type==="tool")tool=id;
      if(styles.has(cardOf(id)))lastStyle[cardOf(id)]=id;
      if(type==="pack")pack=id;
      if(type==="glider")glider=id;
      if(type==="emote")perform(id);
      tried=type==="wrap"?id:null;
      offer=id;
      show();
      if(tried){preview.remove(active.actor);if(prop)preview.remove(prop);prop=models.get(id);paint(prop,wrapNumber(id));rotation=1.35;prop.rotation.z=-.08;preview.add(prop);$("kitNames").textContent=name}
      if(type==="emote"){
        $("kitNames").textContent=name;
        // In the locker, picking an emote puts it on the chosen spoke of the wheel.
        if(!shopping&&!passing&&owned(id)){const was=wheel.indexOf(id);if(was>=0)wheel[was]=wheel[spoke];wheel[spoke]=id;save();refresh()}
      }
      fit();updateShop();
    }catch(e){
      console.warn(e);
      if(request===pending)$("deal").textContent="Preview failed. Select again to retry.";
    }
  }
  const looks=document.createElement("div");
  looks.id="kitStyles";looks.hidden=true;stage.append(looks);
  let shownStyles="";
  function showStyles(){
    const worn=selection()[category],card=cardOf(worn),list=!!worn&&!dialog.classList.contains("lobby")&&(!shopping||shelf.hidden&&catalog.get(card).price)&&styles.get(card);
    looks.hidden=!list;
    if(!list){shownStyles="";return}
    if(shownStyles!==card){
      shownStyles=card;
      const row=document.createElement("div"),title=document.createElement("b");
      title.textContent="Style";row.setAttribute("role","group");row.setAttribute("aria-label",catalog.get(card).name+" styles");
      for(const id of list){
        const b=document.createElement("button"),art=icons.get(id).cloneNode(),name=document.createElement("span");
        art.loading="eager";name.textContent=b.title=catalog.get(id).style;b.dataset.style=id;
        b.append(art,name);
        b.onclick=()=>{if(!busy)previewItem(id)};
        row.append(b);
      }
      looks.replaceChildren(title,row);
    }
    for(const b of looks.querySelectorAll("button"))b.setAttribute("aria-pressed",String(b.dataset.style===worn));
  }
  const swatch=document.createElement("canvas").getContext("2d",{willReadFrequently:true});
  swatch.canvas.width=swatch.canvas.height=24;
  function tint(id,img){
    swatch.clearRect(0,0,24,24);
    swatch.drawImage(img,0,0,24,24);
    const px=swatch.getImageData(0,0,24,24).data,color=new T.Color(),hsl={};
    let x=0,y=0,total=0;
    for(let i=0;i<px.length;i+=4){
      if(px[i+3]<160)continue;
      color.setRGB(px[i]/255,px[i+1]/255,px[i+2]/255).getHSL(hsl);
      const weight=hsl.s*(1-Math.abs(hsl.l*2-1));
      x+=Math.cos(hsl.h*Math.PI*2)*weight;y+=Math.sin(hsl.h*Math.PI*2)*weight;total++;
    }
    // Grey art has no useful hue, so keep the item type's colour.
    if(Math.hypot(x,y)/Math.max(1,total)<.035)return;
    const hue=Math.round(Math.atan2(y,x)*180/Math.PI+360)%360;
    setColors(id,["hsl("+hue+" 72% 62%)",hue>32&&hue<82?"hsl(18 74% 25%)":"hsl("+(hue+18)%360+" 66% 24%)"]);
  }
  function setColors(id,colors){
    palette[id]=colors;
    dialog.style.setProperty("--a-"+id,colors[0]);
    dialog.style.setProperty("--b-"+id,colors[1]);
    if(active&&Object.values(selection()).includes(id))refresh();
  }
  await stocked;
  // Cards for everything in the game. Runs again when something new gets published.
  function stockCards(){for(const [id,{name,type,admin,base,made}] of catalog){
    if(icons.has(id))continue;
    const img=new Image();img.alt="";img.draggable=false;
    if(admin||base)img.loading="lazy";
    if(id!=="none")img.src=picture(id);
    icons.set(id,img);
    const colors=palette[id]??=made?rarities[made.rarity].colors:type==="skin"?["#b474fc","#4725ab"]:type==="pack"?["#27deba","#03557f"]:type==="glider"?["#5cc8ff","#16458f"]:type==="emote"?["#ff9a5a","#7a1f6a"]:type==="wrap"?["#8fd0ff","#23336f"]:["#49bcff","#193696"];
    setColors(id,colors);
    if(base||type==="wrap")continue;
    const b=document.createElement("button");
    b.className="kitCard";b.title=name;
    if(admin)b.classList.add("staff");
    if(id!=="none"&&!admin&&!made&&type!=="emote")img.decode().then(()=>tint(id,img)).catch(()=>{});
    b.style.setProperty("--shine","var(--a-"+id+")");b.style.setProperty("--tone","var(--b-"+id+")");
    if(id!=="none")b.append(img);
    b.append(document.createElement("span"));
    b.onclick=()=>{if(!busy)previewItem(lastStyle[id]??id)};
    $(type+"Cards").append(b);buttons.set(id,b);
  }}
  stockCards();
  const shelf=document.createElement("section");
  shelf.id="offers";
  shelf.hidden=true;
  shelf.innerHTML=`<header><button id="storeExit">‹ Lobby</button><strong>Item Shop</strong>
    <span id="refreshes">Refreshes in <b></b></span>
    <button id="editShop" hidden>Edit</button><a id="openManager" href="./manager.html" target="_blank" hidden>Manager</a>
    <div class="currency"><i>V</i><b id="storeBalance"></b></div></header>
    <nav id="aisles" aria-label="Shop sections"></nav><div class="aisle"></div>`;
  dialog.append(shelf);
  const tiles=new Map();
  let previousTile,clock,shownDay;
  function countdown(){
    if(shelf.hidden||!dialog.open){clearInterval(clock);clock=0;return}
    if(shownDay!==today()){populate();updateShop();markAisle()}
    const left=Math.floor((86400000-Date.now()%86400000)/1000);
    shelf.querySelector("#refreshes b").textContent=[left/3600,left/60%60,left%60].map(n=>String(Math.floor(n)).padStart(2,"0")).join(":");
  }
  const aisle=()=>shelf.querySelector(".aisle");
  function markAisle(){
    const top=aisle().scrollTop,end=top+aisle().clientHeight>=aisle().scrollHeight-4;
    const sections=[...aisle().children];
    const now=end&&top>0?sections.at(-1):sections.findLast(s=>s.offsetTop<=top+aisle().clientHeight*.35)??sections[0];
    for(const [i,b] of [...$("aisles").children].entries())b.setAttribute("aria-current",String(sections[i]===now));
  }
  function populate(){
    // The same ten of each kind for everyone, until the day ends or staff change it.
    shownDay=today();
    const shop=lineup(catalog,madeShop.saved);
    const shelves=Object.entries(kinds).map(([kind,heading])=>[heading,shop[kind].map(id=>catalog.get(id))]).filter(([,list])=>list.length);
    // The new crew are all on sale every day, on a shelf of their own.
    const crew=[...catalog.values()].filter(it=>it.crew&&!shop.skin.includes(it.id));
    if(crew.length)shelves.splice(shelves.some(([h])=>h===kinds.skin)?1:0,0,["Crew",crew]);
    tiles.clear();
    aisle().replaceChildren();$("aisles").replaceChildren();
    for(const [heading,list] of shelves){
    const section=document.createElement("section"),h=document.createElement("h2"),row=document.createElement("div"),link=document.createElement("button"),count=document.createElement("i");
    h.textContent=link.textContent=heading;count.textContent=list.length;link.append(count);
    row.className="shelf";section.className=heading.toLowerCase().replace(" ","-");if(heading===kinds.skin)section.classList.add("featured");
    section.append(h,row);aisle().append(section);$("aisles").append(link);
    link.onclick=()=>section.scrollIntoView({behavior:reduced.matches?"auto":"smooth",block:"start"});
    for(const {id,name,type} of list){
      const b=document.createElement("button");
      b.className="offer "+type;
      const art=icons.get(id).cloneNode();
      const title=document.createElement("strong"),price=document.createElement("small");
      title.textContent=name;
      const words=document.createElement("div");words.className="words";words.append(title,price);
      b.style.setProperty("--a","var(--a-"+id+")");b.style.setProperty("--b","var(--b-"+id+")");
      b.append(art,words);
      b.onclick=()=>{
        previousTile=b;
        shelf.hidden=true;
        dialog.classList.remove("browsing");
        chooseCategory(type,id);
        $("playKit").focus();
      };
      tiles.set(id,price);
      row.append(b);
    }}
    aisle().onscroll=markAisle;
  }
  function browse(back=false){
    pending++;perform(null);
    restore();offer=null;
    if(!back)populate();
    dialog.classList.add("browsing");
    shelf.hidden=false;
    updateShop();
    (back?previousTile:$("storeExit")).focus({preventScroll:true});
    if(!back)aisle().scrollTop=0;
    markAisle();countdown();
    clock||=setInterval(countdown,1000);
  }
  // Shows a shop that changed while this page was open.
  function restockShelf(){
    stockCards();
    if(shelf.hidden)return;
    const top=aisle().scrollTop,focus=shelf.contains(document.activeElement)&&document.activeElement.closest(".offer");
    populate();updateShop();aisle().scrollTop=top;markAisle();
    if(focus)$("storeExit").focus({preventScroll:true});
  }
  $("editShop").onclick=async()=>{
    $("editShop").disabled=true;
    try{await(await import("./shop-edit.mjs?v=141")).editShop({saved:restockShelf})}catch(e){console.warn("Could not open the shop editor",e)}
    $("editShop").disabled=false;
  };
  $("storeExit").onclick=()=>$("playKit").click();
  function stepOffer(direction){
    if(busy||!shopping||!shelf.hidden)return;
    const order=[...tiles.values()].map(el=>el.closest(".offer"));
    order[(order.indexOf(previousTile)+direction+order.length)%order.length]?.click();
  }
  $("prevOffer").onclick=()=>stepOffer(-1);
  $("nextOffer").onclick=()=>stepOffer(1);
  dialog.addEventListener("keydown",e=>{
    if(shopping && shelf.hidden && ["ArrowLeft","ArrowRight"].includes(e.key)){
      e.preventDefault();stepOffer(e.key==="ArrowLeft"?-1:1);
    }
  });
  function filterCards(){
    const query=$("kitSearch").value.trim().toLowerCase();
    let count=0;
    for(const [id,b] of buttons){
      const it=catalog.get(id);
      b.hidden=!owned(id)||!it.name.toLowerCase().includes(query);
      if(!b.hidden&&it.type===category)count++;
    }
    $("noResults").hidden=count>0||category in wraps;
    if(!shopping)$("kitCount").textContent=category in wraps?finishes.filter((_,i)=>allowedWrap(i)).length+" wraps":count+(query?" found":" owned");
  }
  $("kitSearch").oninput=filterCards;
  function updateShop(){
    if(shopping){
      $("storeBalance").textContent=lounge.balance().toLocaleString();
      for(const [id,label] of tiles){
        label.textContent=owned(id)?"Owned":catalog.get(id).price.toLocaleString();
        label.closest(".offer").classList.toggle("have",owned(id));
      }
    }
    $("cash").textContent=lounge.balance().toLocaleString();
    for(const [id,b] of buttons){
      const {name,price}=catalog.get(id);
      b.hidden=shopping?!tiles.has(id):!owned(id);
      b.lastChild.textContent=name+(shopping?(owned(id)?" · Owned":" · "+price+" V"):"");
    }
    if(!shopping)filterCards();
    $("buy").hidden=!shopping;
    if(!offer||!shopping)return;
    const {price,name}=catalog.get(cardOf(offer)),cost=owned(offer)?0:price;
    $("priceTag").textContent=cost?price.toLocaleString()+" V-Bucks":"Owned";
    $("deal").textContent="";
    $("buy").disabled=busy||cost>lounge.balance();
    $("buy").textContent=busy?"Saving…":cost>lounge.balance()?"Need "+(cost-lounge.balance())+" V":cost?"Buy & equip":"Equip";
  }
  $("buy").onclick=async()=>{
    if(!offer||busy)return;
    const id=offer;
    busy=true;updateShop();
    try{
      if(!owned(id))await lounge.buy(cardOf(id));
      if(!shopping||offer!==id){busy=false;return}
      const bought=catalog.get(id).type;
      if(bought==="emote"&&!wheel.includes(id)){const free=wheel.indexOf(null);wheel[free<0?7:free]=id}
      if(bought==="wrap"){for(const g in wraps)wraps[g]=wrapNumber(id);addFinishes()}
      original=selection();save();busy=false;updateShop();
      $("deal").textContent=catalog.get(offer).name+(bought==="emote"?" is on your wheel":" equipped");
    }catch(e){
      busy=false;updateShop();
      $("deal").textContent=e.code?"Purchase failed. Reconnect and retry.":e.message;
    }
  };
  const allowedWrap=i=>finishes[i]&&(i<standardCount||(passWrap(i)?owner||lounge.owns(passWrap(i)):staff));
  const wraps={}, slots=new Map(), models=new Map();
  let category="skin", prop=null;
  const fetchGun=id=>homemade.includes(id)?forged(id):loader.loadAsync("./gear/"+id+".glb").then(g=>propGeometry(g.scene));
  const gun=async id=>{if(!models.has(id))models.set(id,fetchGun(id));return (await models.get(id)).clone()};
  function button(parent,id,name,image){
    const b=document.createElement("button");
    b.title=name;
    b.setAttribute("aria-label",name);
    b.onclick=()=>chooseCategory(id);
    if(image)b.append(image);
    $(parent).append(b);
    slots.set(id,b);
  }
  button("equipped","skin","Outfit");
  button("equipped","tool","Harvesting tool");button("equipped","pack","Back bling");button("equipped","glider","Glider");button("equipped","emote","Emotes");
  for(const {id,name} of items.filter(it=>!it.gadget)){
    wraps[id]=Number.isInteger(saved.wraps?.[id])&&allowedWrap(saved.wraps[id])?saved.wraps[id]:0;
    const img=new Image();
    img.src="./gear/"+id+".png";
    img.alt="";
    button("wrapSlots",id,name,img);
  }
  function colors(b,index){
    const [,a,c,d]=finishes[index];
    b.style.setProperty("--paint","linear-gradient(120deg,"+d+","+a+" 45%,"+c+" 65%,"+d+" 66%,"+a+")");
  }
  function addFinishes(){
   finishes.forEach(([name],i)=>{
    const next=[...$("finishes").children].find(b=>b.dataset.finish>=i);
    if(!allowedWrap(i)||next?.dataset.finish==i)return;
    const b=document.createElement("button");
    b.textContent=name;b.dataset.finish=i;
    colors(b,i);
    if(i>=standardCount&&!passWrap(i))b.classList.add("adminFinish");
    b.onclick=()=>{wraps[category]=i;refresh();draw(0)};
    $("finishes").insertBefore(b,next??null);
  });
  }
  addFinishes();
  function refresh(){
    const item=items.find(it=>it.id===category);
    if(!shopping)$("lockerTitle").textContent=item?item.name:plurals[category];
    for(const [id,b] of slots){
      b.setAttribute("aria-pressed",String(id===category));
      if(id in wraps)colors(b,wraps[id]);
      else {
        const selected=selection()[id]??wheel.find(Boolean)??"big-hello";
        b.replaceChildren(icons.get(selected).cloneNode(),names[id]);
        b.style.background="radial-gradient("+palette[selected].join(",")+")";
      }
    }
    for(const [id,b] of buttons)b.setAttribute("aria-pressed",String(Object.values(selection()).some(worn=>cardOf(worn)===id)||wheel.includes(id)));
    dialog.classList.toggle("emoting",category==="emote"&&!shopping);
    if(category==="emote")$("wheelSlots").replaceChildren(...wheel.map((id,i)=>{
      const b=document.createElement("button"),n=document.createElement("i");n.textContent=i+1;b.append(n);
      if(id)b.append(icons.get(id).cloneNode());b.title=id?emotes[id].name:"Empty";b.setAttribute("aria-label","Wheel spot "+(i+1)+", "+b.title);
      b.setAttribute("aria-pressed",String(i===spoke));
      b.onclick=()=>{spoke=i;refresh();if(id){perform(id);$("kitNames").textContent=emotes[id].name}};return b}));
    for(const id of ["skin","tool","pack","glider","emote"]){
      $(id+"Cards").hidden=$(id+"Label").hidden=category!==id;
    }
    $("finishes").hidden=$("finishTitle").hidden=!item;
    if(item){
      $("finishTitle").textContent=item.name+" / Finish";
      [...$("finishes").children].forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.finish===wraps[category])));
      if(prop)paint(prop,wraps[category]);
      $("kitNames").textContent=item.name+" / "+finishes[wraps[category]][0];
      stage.style.setProperty("--accent",finishes[wraps[category]][1]);
    }
  }
  // The equipped glider loads the first time it is looked at.
  async function loadGlider(){
    const id=glider;
    if(gliders.has(id))return;
    try{const m=await build(id,"glider");if(!gliders.has(id))gliders.set(id,m);if(category==="glider"&&glider===id&&dialog.open){show();fit()}}
    catch(error){console.warn("Could not load "+id,error)}
  }
  async function chooseCategory(id,chosen){
    if(busy)return;
    pending++;offer=null;$("deal").textContent="";$("buy").disabled=true;
    if(shopping)restore();
    category=id;perform(null);tried=null;
    $("kitSearch").value="";
    $("kitSearch").hidden=id in wraps;
    if(!shopping)filterCards();
    if(prop)preview.remove(prop);
    prop=null;
    if(!(id in wraps)){show();fit();if(id==="glider")loadGlider();if(shopping&&shelf.hidden)previewItem(chosen??[...tiles.keys()].find(key=>catalog.get(key).type===id)??[...tiles.keys()][0]);return}
    preview.remove(active.actor);
    looks.hidden=true;
    refresh();
    draw(0);
    $("kitNames").textContent="Loading preview…";
    if(!models.has(id))models.set(id,fetchGun(id));
    try{
      const model=await models.get(id);
      if(category!==id||!dialog.open)return;
      prop=model;
      rotation=1.35;
      prop.rotation.z=-.08;
      preview.add(prop);
      refresh();fit();
    }catch{
      models.delete(id);
      if(category===id)$("kitNames").textContent="Preview unavailable · select again to retry";
    }
  }

  const best=0;
  function lobby(open){
    dialog.classList.toggle("lobby",open);
    if(active)chooseCategory("skin");
    dialog.setAttribute("aria-label",open?"Nova Royale lobby":"Locker");
    dialog.removeAttribute("aria-labelledby");
    $("alias").textContent=lounge.name||catalog.get(skin).name;
    $("portrait").replaceChildren(icons.get(skin).cloneNode());
    fit();
    if(dialog.open)$(open?"ready":"playKit").focus();
  }
  function openKit(shop){
    shopping=shop;original=selection();
    dialog.classList.toggle("shopping",shop);
    $("lockerTitle").textContent=shop?"Item Shop":"Locker";
    if(shop){browse();$("playKit").firstChild.textContent="Back to shop "}
    updateShop();lobby(false);
    askStaff().then(yes=>{$("editShop").hidden=$("openManager").hidden=!yes});
    if(shop){const was=JSON.stringify([madeShop.saved,catalog.size]);restock().then(()=>{if(was!==JSON.stringify([madeShop.saved,catalog.size]))restockShelf()})}
    if(shop){dialog.setAttribute("aria-label","Item Shop");$("storeExit").focus()}
  }
  // The battle pass borrows the stage: whatever is picked there is only tried on.
  let board;
  function openPass(){
    if(playing||passing)return;
    original=selection();lobby(false);passing=true;
    dialog.classList.add("passing");dialog.setAttribute("aria-label","Battle Pass");
    board.open(leavePass);
  }
  function leavePass(){
    if(!passing)return;
    pending++;perform(null);restore();offer=null;passing=false;board.close();
    dialog.classList.remove("passing");addFinishes();lobby(true);
  }
  $("battlepass").onclick=openPass;
  $("market").onclick=()=>openKit(true);
  $("outfits").onclick=()=>openKit(false);
  const online=await import("./lounge.mjs?v=151");
  const lounge=online.lounge(dialog);
  lounge.equippedKit=()=>{const {skin,tool,pack}=original&&(shopping||passing)?original:selection();return {skin,tool,pack}};
  board=passBoard(dialog,lounge.pass,{
    preview(id){perform(null);category=catalog.get(id).type;if(glider!==original.glider||skin!==original.skin||tool!==original.tool||pack!==original.pack){restore();show()}previewItem(id)},
    clear(){pending++;perform(null)},
    worn:r=>r.kind==="emote"?wheel.includes(r.id):r.kind==="wrap"?Object.values(wraps).every(i=>i===wrapNumber(r.id)):original?.[r.kind]===r.id,
    equip(r){
      if(r.kind==="wrap"){for(const id in wraps)wraps[id]=wrapNumber(r.id);restore()}
      else if(r.kind==="emote"){if(!wheel.includes(r.id)){const free=wheel.indexOf(null);wheel[free<0?7:free]=r.id}restore()}
      else if(selection()[r.kind]!==r.id)return;
      original=selection();save();refresh();
    }
  });
  lounge.passChanged=()=>board.paint();
  board.badge();
  // Your party stands beside you: a glowing floor plate and a name card each.
  const floor=document.createElement('div'),cards=document.createElement('div');
  floor.id='crewFloor';cards.id='crew';stage.prepend(floor);$("hall").append(cards);
  const crew=new Map(),anchor=new T.Vector3();
  // Where each person stands, closer together when the screen is narrow.
  const places=[[0],[-.5,.5],[0,-.86,.86],[-.32,.32,-.96,.96]],reach=.74;
  function person(){
    const disc=document.createElement('i'),plate=document.createElement('div'),name=document.createElement('b'),line=document.createElement('small'),tools=document.createElement('div');
    plate.className='plate';tools.className='tools';plate.append(name,line,tools);floor.append(disc);cards.append(plate);
    return {disc,plate,name,line,tools,key:'',rig:null,runner:new Runner()};
  }
  async function dress(one,m){
    const outfit=catalog.get(m.skin)?.type==='skin'?m.skin:'ramirez';
    const toolId=catalog.get(m.tool)?.type==='tool'?m.tool:'starter',packId=catalog.get(m.pack)?.type==='pack'?m.pack:'none';
    const key=[outfit,toolId,packId].join('/');
    if(key===one.key)return;
    one.key=key;
    try{
      const [model,axe,bag]=await Promise.all([outfit,toolId,packId].map(id=>cosmetic(loader,id)));
      if(one.key!==key||one.gone)return;
      if(one.rig)preview.remove(one.rig.actor);
      one.rig=rig(model,new T.Group());one.rig.wand.add(axe);wear(one.rig,bag);one.rig.drawWand();preview.add(one.rig.actor);
    }catch{if(one.key===key)one.key=''}
  }
  lounge.showParty=list=>{
    const all=list||[];
    for(const [id,one] of crew)if(!all.some(m=>m.uid===id)){one.gone=true;if(one.rig)preview.remove(one.rig.actor);one.disc.remove();one.plate.remove();crew.delete(id)}
    all.forEach((m,n)=>{
      let one=crew.get(m.uid);if(!one)crew.set(m.uid,one=person());
      one.me=m.me;one.at=places[all.length-1][n];one.wide=Math.max(...places[all.length-1])||1;
      one.disc.dataset.state=one.plate.dataset.state=m.state[0];one.disc.dataset.me=String(!!m.me);
      one.name.textContent=m.name;one.line.textContent=m.state[1];one.plate.dataset.leader=String(m.leader);
      one.tools.replaceChildren(...m.buttons);
      if(!m.me)dress(one,m);
    });
    dialog.classList.toggle('partyPair',all.length>1);cards.hidden=!all.length;fit();
  };
  function save(){
    if(dialog.classList.contains("lobby")||!shopping)lounge.publishKit?.(selection());
    try{localStorage.setItem(saveKey+(owner?"":"."+lounge.uid),JSON.stringify({...selection(),wraps,emotes:wheel}))}catch{}
  }
  let restored=false;
  lounge.refreshGear=async()=>{
    updateShop();
    if(restored||!owner&&!lounge.uid||playing||active&&!dialog.classList.contains("lobby"))return;
    restored=true;
    let data=saved;
    if(!owner)try{data=JSON.parse(localStorage.getItem(saveKey+"."+lounge.uid))||{}}catch{}
    if(Object.values(data.wraps||{}).some(i=>i>=standardCount)||Object.keys(types).some(type=>catalog.get(data[type])?.admin))await askStaff();
    const request=pending;
    const next=selection();
    for(const id in wraps)if(Number.isInteger(data.wraps?.[id])&&allowedWrap(data.wraps[id]))wraps[id]=data.wraps[id];
    if(Array.isArray(data.emotes))wheel=Array.from({length:8},(_,i)=>{const id=data.emotes[i];return emotes[id]&&owned(id)&&data.emotes.indexOf(id)===i?id:null});
    await Promise.all(Object.entries(types).map(async ([type,models])=>{
      const id=data[type];
      if(catalog.get(id)?.type!==type||!owned(id)||id===next[type])return;
      if(type==="glider"){next.glider=id;return}
      try{
        models.set(id,await build(id,type));
        next[type]=id;
      }catch(error){console.warn("Could not restore "+id,error)}
    }));
    if(playing||shopping||passing||pending!==request&&offer)return;
    ({skin,tool,pack,glider}=next);
    if(active&&!prop){show();fit()}

  };
  await lounge.refreshGear();
  progress(100);
  await new Promise(resolve=>setTimeout(resolve,320));
  function show(){
    if(active){preview.remove(active.actor);if(active!==cast.get(skin)){wear(active,null);delete active.actor.userData.pack}}
    active=cast.get(skin);
    active.wand.clear().add(picks.get(tool));
    if(active.actor.userData.pack!==pack){wear(active,packs.get(pack));active.actor.userData.pack=pack}
    active.actor.visible=true;
    active.cancel();
    const wing=category==="glider"&&!dialog.classList.contains("lobby")&&gliders.get(glider);
    for(const g of gliders.values())if(g!==wing)g.dispose();
    runner.sky=wing?{open:1,steep:0,hold:wing}:null;
    if(wing){if(wing.root.parent!==active.actor)active.actor.add(wing.root);unfold=reduced.matches?1:0}
    active.drawWand();
    if(category!=="tool"&&!dialog.classList.contains("lobby"))active.toggle();
    active.apply(runner,1);
    preview.add(active.actor);
    if(dialog.classList.contains("lobby"))$("portrait").replaceChildren(icons.get(skin).cloneNode());
    $("kitNames").textContent=catalog.get(selection()[category])?.name??(category==="emote"&&!shopping?"Pick a spot, then an emote":"");
    showStyles();
    stage.style.setProperty("--accent",palette[skin][1]);
    refresh();
    rotation=category==="pack"?Math.PI-.22:wing?-.5:-.28;
    draw(0);
  }
  function fit(){
    if(!dialog.open)return;
    const w=pad.clientWidth,h=pad.clientHeight;
    if(!w || !h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.setSize(w,h,false);
    const home=dialog.classList.contains("lobby");
    const wing=runner.sky?.hold;
    const height=wing?Math.max(wing.ride?2.9:3.5,(wing.ride?3:4)*h/w):prop?Math.max(.8,1.27*h/w):home||shopping||category==="tool"?Math.max(1.78,2.35*h/w):Math.max(1.95,1.4*h/w);
    if(home){
      const box=pad.getBoundingClientRect(),hall=$("hall").getBoundingClientRect();
      Object.assign(cards.style,{left:box.left-hall.left+'px',top:box.top-hall.top+'px',width:w+'px',height:h+'px'});
    }
    frame(height*w/h,height,wing?wing.ride?.95:1.46:prop?0:height*(home?.434:.41));
    draw(0);
  }
  function draw(dt){
    if(!active)return;
    runner.t+=dt;
    if(prop)prop.rotation.y=rotation;
    unfold=Math.min(1,unfold+dt*2.4);
    if(runner.sky){runner.sky.open=1;runner.sky.hold.pose(runner.t,Math.max(.02,unfold))}
    if(dancing)dancing.t+=dt;runner.emote=category==="emote"&&!dialog.classList.contains("lobby")?dancing:null;
    active.apply(runner,dt);
    if(category!=="tool"&&!dialog.classList.contains("lobby"))active.wand.visible=false;
    active.actor.rotation.y=rotation;
    const together=crew.size>1&&dialog.classList.contains('lobby');
    let mine=0;
    for(const one of crew.values()){
      const x=one.at*Math.min(1,camera.right*reach/one.wide);
      if(one.me)mine=x;
      else if(one.rig){
        one.rig.actor.visible=together;
        if(together){one.runner.t+=dt;one.rig.apply(one.runner,dt);one.rig.actor.position.set(x,0,-.3);one.rig.actor.rotation.y=rotation}
      }
      if(!together)continue;
      const left=(50+50*x/camera.right)+'%';
      if(one.left!==left||one.high!==camera.top){
        one.left=left;one.high=camera.top;one.disc.style.left=left;
        one.disc.style.top=(50-50*anchor.set(x,.02,0).project(camera).y)+'%';
        one.plate.style.left=left;
        one.plate.style.top=(50-50*anchor.set(x,1.5,0).project(camera).y)+'%';
      }
    }
    if(together)active.actor.position.x+=mine;
    renderer.render(preview,camera);
    if(together)active.actor.position.x-=mine;
  }
  let last=0;
  function animate(ms){
    if(!dialog.open)return;
    if(shelf.hidden && !document.hidden && !reduced.matches && ms-last>=1000/30){
      draw(Math.min(.065,(ms-last)/1000));
      last=ms;
    }
    animation=requestAnimationFrame(animate);
  }
  pad.onpointerdown=e=>{
    pad.setPointerCapture(e.pointerId);
    drag={x:e.clientX,angle:rotation};
  };
  pad.onpointermove=e=>{
    if(!drag)return;
    rotation=drag.angle+(e.clientX-drag.x)*.013;
    draw(0);
  };
  pad.onlostpointercapture=()=>drag=null;
  const observer=new ResizeObserver(fit);
  dialog.oncancel=e=>{e.preventDefault();if(passing&&board.back())return;if(!dialog.classList.contains("lobby"))$("playKit").click()};
  // Browsers stop asking before they close a dialog when Esc is pressed twice
  // without a click, so Esc is handled here and only goes back one step.
  let leaving=false;
  addEventListener("keydown",e=>{
    if(e.key!=="Escape"||!dialog.open||[...document.querySelectorAll("dialog[open]")].some(d=>d!==dialog))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat)dialog.dispatchEvent(new Event("cancel",{cancelable:true}));
  },true);
  dialog.addEventListener("close",()=>{if(!leaving&&!dialog.open){dialog.showModal();dialog.dispatchEvent(new Event("cancel",{cancelable:true}))}});
  const slot=$("wand");
  return {
    picks,best,lounge,cast,get pack(){return pack},get skin(){return skin},get tool(){return tool},get glider(){return glider},wraps,get emotes(){return wheel},
    choose(){
      $("playKit").firstChild.textContent=playing?"Equip ":"Back to lobby ";
      stage.insertBefore(canvas,pad);
      renderer.setClearColor(0,0);
      renderer.shadowMap.enabled=false;
      lobby(!playing);
      leaving=false;
      dialog.showModal();
      if(!playing)$("ready").focus();
      $("boot").hidden=true;
      observer.observe(pad);
      show();
      fit();
      last=performance.now();
      animation=requestAnimationFrame(animate);
      return new Promise(resolve=>{
        $("playKit").onclick=()=>{
          if(busy)return;
          if(passing)return leavePass();
          pending++;
          if(shopping&&shelf.hidden)return browse(true);
          if(shopping){shelf.hidden=true;dialog.classList.remove("browsing");$("playKit").firstChild.textContent="Back to lobby ";restore();shopping=false;dialog.classList.remove("shopping");$("lockerTitle").textContent="Locker";updateShop()}
          if(playing)return enter();
          save();
          lobby(true);
        };
        lounge.bind(enter);
        $("ready").onclick=()=>lounge.start(enter);
        function enter(){
          if(passing)leavePass();
          pending++;perform(null);
          if(shopping){restore();shopping=false;offer=null;dialog.classList.remove("shopping");show()}
          if(!playing){
            // The arena, sky and first frame take a moment to compile.
            $("bootPlace").textContent=$("mode").textContent;
            $("boot").querySelector("span").textContent=twistOf(lounge.mode)||["lateSolo","lateDuos","lateTrios","solo","duos","trios","squads"].includes(lounge.mode)?"Raising the island":"Building the arena";
            $("boot").classList.add("entering");
            $("boot").hidden=false;
          }
          if(category!=='skin')chooseCategory('skin');
          active.drawWand();
          playing=true;
          cancelAnimationFrame(animation);
          observer.disconnect();
          drag=null;
          preview.remove(active.actor);
          renderer.setClearColor(0,1);
          renderer.shadowMap.enabled=true;
          document.body.append(canvas);
          leaving=true;
          dialog.close();
          save();
          slot.title=catalog.get(tool).name;
          slot.setAttribute("aria-label",catalog.get(tool).name);
          slot.style.setProperty("--tint",palette[tool][0]);
          slot.querySelector("img")?.remove();
          slot.prepend(icons.get(tool).cloneNode());
          resolve(active);
        };
      });
    }
  };
}
