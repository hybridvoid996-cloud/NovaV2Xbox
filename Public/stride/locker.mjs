import {items} from "./loadout.mjs?v=49";
import {paint,finishes} from "./wraps.mjs";
import {propGeometry} from "./props.mjs";
import * as T from "/vendor/three/three.module.min.js";
import { Runner, rig } from "./motion.mjs?v=freebuild-44";
import { skins, tools, prepareTool, prepareSkin } from "./outfits.mjs?v=50";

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
    camera.updateProjectionMatrix();
  }
  const cast=new Map(), picks=new Map(), icons=new Map(), buttons=new Map();
  const ids=Object.keys({...skins,...tools});
  let done=0;
  function progress(n){$("loadBar").value=n;$("pct").textContent=n+"%";}
  progress(10);
  const starters=new Set(["ramirez","starter"]);
  const check=import("../src/control-client.js").then(m=>m.control("status"))
    .then(status=>status?.owner===true).catch(()=>false);
  const access=Promise.race([check,new Promise(resolve=>setTimeout(()=>resolve(false),8000))]);
  const loaded=await Promise.allSettled(ids.map(async id=>{
    if(!starters.has(id)&&!(await access))return null;
    return loader.loadAsync("./"+id+".glb").finally(()=>progress(10+Math.floor(70*++done/ids.length)));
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
    if(id in skins) cast.set(id,rig(prepareSkin(model,id),new T.Group()));
    else picks.set(id,prepareTool(id,model));
  }
  if(!cast.size || !picks.size)throw new Error("Missing outfit or pickaxe. Reload to try again.");
  let saved={};
  if(owner)try {saved=JSON.parse(localStorage.getItem(store+".owner"))||{};}catch{}
  else try{saved=JSON.parse(localStorage.getItem(store))||{}}catch{}
  const saveKey=owner?store+".owner":store;
  let skin=cast.has(saved.skin)?saved.skin:cast.keys().next().value;
  let tool=picks.has(saved.tool)?saved.tool:picks.keys().next().value;
  let active,rotation,drag,animation,playing=false;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  // Render the actual assets once for the cards and the inventory slot.
  // Reuse the field's renderer so reopening never creates a WebGL context.
  renderer.setPixelRatio(1);
  renderer.setSize(448,320,false);
  renderer.setClearColor(0,0);
  renderer.shadowMap.enabled=false;
  function portrait(id) {
    const doll=cast.get(id);
    const root=new T.Group();
    preview.add(root);
    if(doll) {
      doll.apply(runner,0);
      doll.wand.visible=false;
      root.add(doll.actor);
      root.rotation.y=id==="lizard"?.46:-.25;
      frame(.88,.63,1.14);
    } else {
      root.add(picks.get(id));
      root.rotation.order="ZXY";
      root.rotation.y=id==="crowbar"?-1.48:1.48;
      root.rotation.z=-.87;
      root.updateMatrixWorld(true);
      const box=new T.Box3().setFromObject(root,true);
      const size=box.getSize(new T.Vector3());
      const h=Math.max(size.x/1.4,size.y)*1.13;
      root.position.copy(box.getCenter(new T.Vector3())).negate();
      frame(h*1.4,h,0);
    }
    renderer.render(preview,camera);
    const img=new Image();
    img.alt="";
    img.draggable=false;
    img.src=canvas.toDataURL("image/png");
    root.clear();
    preview.remove(root);
    icons.set(id,img);
    return img;
  }
  function cards(list,container,models) {
    for(const [id,name] of Object.entries(list)) {
      const b=document.createElement("button");
      b.className="kitCard";
      b.style.setProperty("--shine",palette[id][0]);
      b.style.setProperty("--tone",palette[id][1]);
      const label=document.createElement("span");
      label.textContent=name;
      if(models.has(id)) b.append(portrait(id));
      else {
        b.disabled=true;
        const locked=!owner&&!starters.has(id);
        label.textContent+=locked?" · Locked":" · unavailable";
        if(locked){
          b.classList.add("lockedKit");
          b.title="Locked";
        }
      }
      b.append(label);
      b.onclick=()=>{
        if(models===cast)skin=id;
        else tool=id;
        show();
      };
      container.append(b);
      buttons.set(id,b);
    }
  }
  cards(skins,$("skinCards"),cast);
  cards(tools,$("toolCards"),picks);
  const wraps={}, slots=new Map(), models=new Map();
  let category="skin", prop=null;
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
  button("equipped","tool","Harvesting tool");
  for(const {id,name} of items){
    wraps[id]=Number.isInteger(saved.wraps?.[id])&&finishes[saved.wraps[id]]?saved.wraps[id]:0;
    const img=new Image();
    img.src="./gear/"+id+".png";
    img.alt="";
    button("wrapSlots",id,name,img);
  }
  function colors(b,index){
    const [,a,c,d]=finishes[index];
    b.style.setProperty("--paint","linear-gradient(120deg,"+d+","+a+" 45%,"+c+" 65%,"+d+" 66%,"+a+")");
  }
  finishes.forEach(([name],i)=>{
    const b=document.createElement("button");
    b.textContent=name;
    colors(b,i);
    b.onclick=()=>{wraps[category]=i;refresh();draw(0)};
    $("finishes").append(b);
  });
  function refresh(){
    const item=items.find(it=>it.id===category);
    for(const [id,b] of slots){
      b.setAttribute("aria-pressed",String(id===category));
      if(id in wraps)colors(b,wraps[id]);
      else {
        const selected=id==="skin"?skin:tool;
        b.replaceChildren(icons.get(selected).cloneNode(),id==="skin"?"Outfit":"Harvesting tool");
        b.style.background="radial-gradient("+palette[selected].join(",")+")";
      }
    }
    for(const id of ["skin","tool"]){
      $(id+"Cards").hidden=$(id+"Label").hidden=category!==id;
    }
    $("finishes").hidden=$("finishTitle").hidden=!item;
    if(item){
      $("finishTitle").textContent=item.name+" / Finish";
      [...$("finishes").children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===wraps[category])));
      if(prop)paint(prop,wraps[category]);
      $("kitNames").textContent=item.name+" / "+finishes[wraps[category]][0];
      stage.style.setProperty("--accent",finishes[wraps[category]][1]);
    }
  }
  async function chooseCategory(id){
    category=id;
    if(prop)preview.remove(prop);
    prop=null;
    if(!(id in wraps)){show();fit();return}
    preview.remove(active.actor);
    refresh();
    draw(0);
    $("kitNames").textContent="Loading preview…";
    if(!models.has(id))models.set(id,loader.loadAsync("./gear/"+id+".glb").then(g=>propGeometry(g.scene)));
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
    $("alias").textContent=lounge.name||skins[skin];
    $("portrait").replaceChildren(icons.get(skin).cloneNode());
    fit();
    if(dialog.open)$(open?"ready":"playKit").focus();
  }
  $("outfits").onclick=()=>lobby(false);
  const online=await import("./lounge.mjs?v=52");
  const lounge=online.lounge(dialog);
  progress(100);
  await new Promise(resolve=>setTimeout(resolve,320));
  function show(){
    if(active)preview.remove(active.actor);
    active=cast.get(skin);
    active.wand.clear().add(picks.get(tool));
    active.actor.visible=true;
    active.cancel();
    active.drawWand();
    active.apply(runner,1);
    preview.add(active.actor);
    for(const [id,b] of buttons)b.setAttribute("aria-pressed",String(id===skin || id===tool));
    const dot=document.createElement("b");
    dot.textContent=" / ";
    $("kitNames").replaceChildren(skins[skin],dot,tools[tool]);
    stage.style.setProperty("--accent",palette[skin][1]);
    refresh();
    rotation=-.28;
    draw(0);
  }
  function fit(){
    if(!dialog.open)return;
    const w=pad.clientWidth,h=pad.clientHeight;
    if(!w || !h)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.setSize(w,h,false);
    const home=dialog.classList.contains("lobby");
    const height=prop?Math.max(.8,1.27*h/w):Math.max(1.78,2.35*h/w);
    frame(height*w/h,height,prop?0:height*(home?.434:.41));
    draw(0);
  }
  function draw(dt){
    if(!active)return;
    runner.t+=dt;
    if(prop)prop.rotation.y=rotation;
    active.apply(runner,dt);
    active.actor.rotation.y=rotation;
    renderer.render(preview,camera);
  }
  let last=0;
  function animate(ms){
    if(!dialog.open)return;
    if(!document.hidden && !reduced.matches && ms-last>=1000/30){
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
  dialog.oncancel=e=>e.preventDefault();
  const slot=$("wand");
  return {
    picks,best,lounge,cast,get skin(){return skin},get tool(){return tool},wraps,
    choose(){
      $("playKit").firstChild.textContent=playing?"Equip ":"Back to lobby ";
      stage.insertBefore(canvas,pad);
      renderer.setClearColor(0,0);
      renderer.shadowMap.enabled=false;
      lobby(!playing);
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
          if(playing)return enter();
          try {localStorage.setItem(saveKey,JSON.stringify({skin,tool,wraps}));}catch{}
          lobby(true);
        };
        lounge.bind(enter);
        $("ready").onclick=()=>lounge.start(enter);
        function enter(){
          if(category!=='skin')chooseCategory('skin');
          playing=true;
          cancelAnimationFrame(animation);
          observer.disconnect();
          drag=null;
          preview.remove(active.actor);
          renderer.setClearColor(0,1);
          renderer.shadowMap.enabled=true;
          document.body.append(canvas);
          dialog.close();
          try {localStorage.setItem(saveKey,JSON.stringify({skin,tool,wraps}));}catch{}
          slot.title=tools[tool];
          slot.setAttribute("aria-label",tools[tool]);
          slot.style.setProperty("--tint",palette[tool][0]);
          slot.querySelector("img")?.remove();
          slot.prepend(icons.get(tool).cloneNode());
          resolve(active);
        };
      });
    }
  };
}
