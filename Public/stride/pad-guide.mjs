import {prefs} from "./settings.mjs?v=141";

export function padName(id=""){
  if(/dualsense|ps5|playstation 5|054c.*(0ce6|0df2)/i.test(id))return "PS5 controller";
  if(/dualshock|ps4|playstation 4|054c.*(05c4|09cc|0ba0)/i.test(id))return "PS4 controller";
  if(/xbox|xinput|x-box|045e.*(028e|02d1|02ea|0b13)/i.test(id))return "Xbox controller";
  return "Controller";
}

const devices=new Map();
let selected,toast,timer;
const supported=p=>p?.connected!==false&&p?.mapping==="standard";
const active=p=>p.buttons.some(b=>b.pressed)||p.axes.some(a=>Math.abs(a)>.28);
function announce(message){
  if(!toast){
    toast=document.createElement("section");
    toast.id="padNotice";
    toast.setAttribute("role","status");
    toast.setAttribute("popover","manual");
    document.body.append(toast);
  }
  toast.textContent=message;
  toast.hidden=false;
  if(toast.showPopover&&!toast.matches(":popover-open"))toast.showPopover();
  clearTimeout(timer);
  timer=setTimeout(()=>{toast.hidePopover?.();toast.hidden=true},3400);
}
function connected(p){
  if(devices.get(p.index)===p.id)return;
  devices.set(p.index,p.id);
  if(supported(p))selected=p.index;
  announce(padName(p.id)+" detected"+(!supported(p)?" · Standard mapping unavailable":prefs.noPad||prefs.pad==="Off"?" · Input disabled":""));
}
function disconnected(p){
  if(!devices.delete(p.index))return;
  if(selected===p.index)selected=undefined;
  announce(padName(p.id)+" disconnected");
}
export function currentPad(){
  let pads;
  try{pads=navigator.getGamepads?.()}catch{return}
  if(!pads)return;
  for(const p of pads)if(p&&p.connected!==false)connected(p);
  for(const [index,id] of devices)if(!pads[index]||pads[index].connected===false)disconnected({index,id});
  let pad=pads[selected];
  if(!supported(pad)||!active(pad))pad=pads.find(p=>supported(p)&&active(p))|| (supported(pad)?pad:pads.find(supported));
  selected=pad?.index;
  const ps=pad&&padName(pad.id).startsWith("PS");
  if(document.body.classList.contains("sonyPad")!==!!ps)document.body.classList.toggle("sonyPad",!!ps);
  return pad;
}
export function watchPads(){
  window.addEventListener("gamepadconnected",e=>connected(e.gamepad));
  window.addEventListener("gamepaddisconnected",e=>disconnected(e.gamepad));
  currentPad();
  setInterval(()=>{if(!document.hidden)currentPad()},700);
}

const storageKey="royale.controller.binds.v1";
const identity=Array.from({length:16},(_,i)=>i);
let saved={};
try{
  const data=JSON.parse(localStorage.getItem(storageKey));
  for(const [key,value] of Object.entries(data||{})){
    if(Array.isArray(value)&&value.length===16&&identity.every(i=>value.includes(i)))saved[key]=value;
  }
}catch{}
function family(p){
  const name=padName(p?.id);
  return name.startsWith("PS")?name.slice(0,3):"Xbox";
}
function profile(p,mode,layout){
  return family(p)+":"+mode+(mode===1?":"+layout:"");
}
export function mapping(p,mode,layout){
  return saved[profile(p,mode,layout)]||identity;
}
function labels(p){
  return family(p)==="Xbox"?["A","B","X","Y","LB","RB","LT","RT","⧉","☰","LS","RS","↑","↓","←","→"]:
    ["×","○","□","△","L1","R1","L2","R2","−","≡","L3","R3","↑","↓","←","→"];
}
function actions(mode,layout){
  const names=["Jump","Build","Use / reload","Pickaxe","Previous","Next","Aim","Fire","Map","Menu","Sprint","Crouch","Edit"];
  if(mode===1)names.splice(1,7,"Exit build","Rotate","Pickaxe",...(layout==="Builder Pro"?["Cone","Floor","Stairs","Wall"]:["Previous","Next",null,"Place"]));
  if(mode===2){
    names.splice(1,7,"Exit edit",null,"Pickaxe",null,"Reset",null,"Select tiles");
    names[12]="Confirm";
  }
  return names;
}
let hints="";
export function syncHints(p,layout){
  const build=mapping(p,1,layout),edit=mapping(p,2,layout),combat=mapping(p,0,layout);
  const signature=[family(p),layout,...build,...edit,...combat].join("/");
  if(signature===hints)return;
  hints=signature;
  const keys=labels(p);
  const style=document.body.style;
  [7,5,6,4].forEach((id,i)=>style.setProperty("--pad"+i,JSON.stringify(keys[build[layout==="Builder Pro"?id:7]])));
  style.setProperty("--padEdit",JSON.stringify(keys[combat[12]]));
  style.setProperty("--padBuildEdit",JSON.stringify(keys[build[12]]));
  style.setProperty("--padConfirm",JSON.stringify(keys[edit[12]]));
  style.setProperty("--padReset",JSON.stringify(keys[edit[5]]));
}
export function padGuide(parent){
  const panel=document.createElement("section");
  panel.id="padGuide";
  panel.innerHTML='<strong></strong><svg viewBox="0 0 340 200" aria-label="Controller bindings"></svg><footer></footer><output aria-live="polite"></output><dl></dl>';
  parent.prepend(panel);
  const svg=panel.querySelector("svg"),tabs=panel.querySelector("footer"),status=panel.querySelector("output");
  let mode=0,last="",selected=-1,previous=[],positions=[];
  function choose(i){
    const p=currentPad(),key=profile(p,mode,prefs.pad);
    const next=mapping(p,mode,prefs.pad).slice(),names=actions(mode,prefs.pad);
    if(selected<0){
      selected=i;
      status.textContent=labels(p)[i]+" · "+(names[next.indexOf(i)]||"Unassigned")+" — press or click another button to swap";
    }else{
      const a=next.indexOf(selected),b=next.indexOf(i);
      [next[a],next[b]]=[next[b],next[a]];
      saved[key]=next;
      status.textContent=selected===i?"Selection cancelled":"Saved · "+labels(p)[selected]+" ↔ "+labels(p)[i];
      try{localStorage.setItem(storageKey,JSON.stringify(saved))}catch{status.textContent="Changed for this session only"}
      selected=-1;last="";
    }
    update();
  }
  const keys=identity.map(i=>{
    const g=document.createElementNS(svg.namespaceURI,"g");
    g.setAttribute("role","button");g.setAttribute("tabindex","0");
    g.onclick=()=>choose(i);
    g.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();choose(i)}};
    svg.append(g);return g;
  });
  function resetSelection(){
    selected=-1;last="";
    status.textContent="Select two buttons to swap their actions.";
  }
  ["Combat","Build","Edit"].forEach((name,i)=>{
    const button=document.createElement("button");
    button.textContent=name;button.onclick=()=>{mode=i;resetSelection();update()};tabs.append(button);
  });
  function update(){
    const p=currentPad(),name=p?padName(p.id):"",ps=family(p)!=="Xbox";
    const signature=[name,prefs.pad,prefs.noPad,mode].join("/");
    if(signature!==last){
      if(last)resetSelection();
      last=signature;
      const layout=family(p),bindings=mapping(p,mode,prefs.pad),names=actions(mode,prefs.pad),symbols=labels(p);
      panel.firstChild.textContent=(name||"Xbox layout · Connect a controller")+" · "+(prefs.noPad?"Off":prefs.pad);
      panel.dataset.family=layout;
      positions=controllerArt(svg,layout,keys);
      keys.forEach((g,i)=>{
        const title=symbols[i]+" · "+(names[bindings.indexOf(i)]||"Unassigned");
        g.querySelector("text").textContent=symbols[i];g.querySelector("title").textContent=title;g.setAttribute("aria-label",title);
      });
      [...tabs.children].forEach((b,i)=>b.setAttribute("aria-pressed",String(mode===i)));
      panel.lastChild.replaceChildren();
      names.forEach((action,id)=>{
        if(!action)return;
        const dt=document.createElement("dt"),dd=document.createElement("dd");
        dt.textContent=symbols[bindings[id]];dd.textContent=action;
        dt.onclick=dd.onclick=()=>choose(bindings[id]);
        panel.lastChild.append(dt,dd);
      });
    }
    const down=keys.map((_,i)=>!!p?.buttons[i]?.pressed);
    const hit=down.findIndex((v,i)=>v&&!previous[i]);
    previous=down;
    if(selected>=0&&hit>=0){choose(hit);return}
    keys.forEach((key,i)=>{
      key.classList.toggle("lit",down[i]);key.classList.toggle("chosen",selected===i);
      const [x,y]=positions[i],j=i===10?0:2,stick=i===10||i===11;
      const offset=k=>stick?(p?.axes[k]||0)*8:0;
      key.setAttribute("transform","translate("+(x+offset(j))+" "+(y+offset(j+1))+")");
    });
  }
  setInterval(()=>{if(panel.getClientRects().length)update();else if(selected>=0)resetSelection()},70);
  const show=visible=>{panel.hidden=!visible;resetSelection();if(visible)update()};
  show.reset=()=>{
    const prefix=family(currentPad())+":";
    for(const key of Object.keys(saved))if(key.startsWith(prefix))delete saved[key];
    try{localStorage.setItem(storageKey,JSON.stringify(saved))}catch{}
    resetSelection();
  };
  return show;
}
function controllerArt(svg,layout,keys){
  const sony=layout!=="Xbox",white=layout==="PS5";
  const body=sony
    ?"M78 35 Q170 40 262 35 C294 35 306 61 315 92 C326 130 333 188 311 196 C293 202 271 164 253 138 Q170 132 87 138 C69 164 47 202 29 196 C7 188 14 130 25 92 C34 61 46 35 78 35Z"
    :"M80 35 Q170 41 260 35 Q295 34 307 75 C323 116 339 184 316 193 C294 204 270 153 253 139 Q170 128 87 139 C70 153 46 204 24 193 C1 184 17 116 33 75 Q45 34 80 35Z";
  const sticks=sony?[[121,118],[219,118]]:[[76,80],[219,118]];
  const [dx,dy]=sony?[73,83]:[122,116];
  const positions=[[267,106],[290,83],[244,83],[267,60],[77,31],[263,31],[77,13],[263,13],sony?[108,58]:[142,83],sony?[232,58]:[198,83],...sticks,[dx,dy-15],[dx,dy+15],[dx-15,dy],[dx+15,dy]];
  svg.innerHTML=`
  <defs>
    <linearGradient id="ceramic" x2=".15" y2="1"><stop stop-color="#fff"/><stop offset=".42" stop-color="#e9edf4"/><stop offset=".84" stop-color="#b8c2d2"/><stop offset="1" stop-color="#7c8ca3"/></linearGradient>
    <linearGradient id="carbon" x2=".15" y2="1"><stop stop-color="#60646d"/><stop offset=".24" stop-color="#383c45"/><stop offset=".72" stop-color="#242830"/><stop offset="1" stop-color="#0b0d13"/></linearGradient>
    <radialGradient id="rubber" cx=".45" cy=".32" r=".7"><stop stop-color="#15181d"/><stop offset=".58" stop-color="#30343b"/><stop offset=".74" stop-color="#555b63"/><stop offset=".83" stop-color="#22252c"/><stop offset="1" stop-color="#03050a"/></radialGradient>
    <radialGradient id="glass" cx=".37" cy=".2" r=".8"><stop stop-color="#626875"/><stop offset=".4" stop-color="#21242a"/><stop offset=".85" stop-color="#07090d"/><stop offset="1" stop-color="#333944"/></radialGradient>
    <pattern id="grip" width="3" height="3" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".55" fill="#000" opacity=".32"/></pattern>
    <path id="shellShape" d="${body}"/>
  </defs>
  <use href="#shellShape" y="3" fill="#070c17"/>
  <use href="#shellShape" fill="url(#${white?'ceramic':'carbon'})" stroke="${white?'#fff':'#737b88'}"/>
  <use href="#shellShape" fill="url(#grip)" opacity="${white?.16:.4}"/>
  ${[0,1].map(side=>`<path transform="translate(${side*340} 0) scale(${side?-1:1} 1)" d="M35 76Q13 148 25 184Q33 203 54 170Q32 189 31 165Q28 132 43 108Z" fill="#030916" opacity=".16"/>`).join("")}
  ${sony?`<path d="M111 37H229L216 88Q260 88 253 138L274 167L229 143H111L66 167L87 138Q80 88 124 88Z" fill="#14161e"/>
  <path d="M112 39Q170 44 228 39L214 89Q170 86 126 89Z" fill="url(#${white?'ceramic':'carbon'})" stroke="#181b26" stroke-width="3"/>
  <path d="M111 42L124 88M229 42L216 88" stroke="#40bcff" stroke-width="3"/>
  <path d="M151 97H189M156 101H184" stroke="#06070a" stroke-width="2.5" stroke-dasharray="2 3"/>
  <rect x="164" y="129" rx="2" width="12" height="4" fill="#8a909b"/>`:
  `<path d="M119 39L141 62Q170 81 199 62L221 39" fill="#151820"/>
  <rect x="161" y="99" width="18" height="10" rx="5" fill="#161921" stroke="#555a64"/>`}
  <circle cx="170" cy="${sony?115:53}" r="${sony?8:12}" fill="url(#glass)"/>
  <text x="170" y="${sony?119:58}" text-anchor="middle" fill="white" font-size="13" font-weight="900">${sony?'N':'X'}</text>
  ${sticks.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="24" fill="#08090e" stroke="#494e59" stroke-width="2"/>`).join("")}
  <circle cx="${dx}" cy="${dy}" r="25" fill="${white?'#adb6c3':'#13151a'}" stroke="#080e1844"/>
  <circle cx="267" cy="83" r="37" fill="none" stroke="#0002"/>
  `;
  keys.forEach((g,i)=>{
    const shape=i>=4&&i<=7?'<rect x="-25" y="-8" width="50" height="16" rx="7"/>':
      i>=12?'<path transform="rotate('+[0,180,270,90][i-12]+')" d="M-8 -6Q-8 -9 -5 -9H5Q8 -9 8 -6V5L0 13L-8 5Z"/>':
      i>=10?'<circle r="18"/>':i>=8&&sony?'<rect x="-5" y="-10" width="10" height="20" rx="5"/>':'<circle r="'+(i<4?11:9)+'"/>';
    g.innerHTML=shape+'<text y="'+(i<4?5:3.5)+'"/><title/>';
    g.style.setProperty("--surface","url(#"+(i>=10&&i<12?"rubber":i<4?white?"ceramic":"glass":i>=12&&white?"ceramic":"carbon")+")");
    svg.append(g);
  });
  return positions;
}
