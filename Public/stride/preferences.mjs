import {reward} from "./wallet.mjs";
export const padDefaults={mouseX:100,mouseY:100,ads:65,invert:false,pad:"Builder Pro",stick:5,aim:3,dead:15,padBuild:125,padEdit:125,flip:false,instant:true};
const controlsKey="nova.stride.controls.v1";
const controlDefaults={lookSpeed:100,gearSpeed:100,editSpeed:100,buildSpeed:100,releaseEdit:true,turbo:true,quickReset:true,steadyCamera:true,allowSlide:false};
const toggle=[false,true],speed=[25,200,5],stick=[1,10,1];
const sections=[
["Display","M2 3h20v14H2z M12 17v4 M7 21h10",[
["Window mode","window",["Windowed","Fullscreen"],"Use the entire screen or return to your browser window."],
["Quality preset","quality",["Auto","Low","Medium","High","Epic"],"Auto adjusts grass, resolution and shadows to keep your frame rate stable."],
["Frame rate limit","limit",[0,30,60,90,120,144,165,240],"Choose a frame cap. A lower cap can help a laptop run cooler."],
["Brightness","brightness",[80,120,5],"Adjust the brightness of the game world."],
["Show FPS","fps",toggle,"Show the current frame rate during a match."]]],
["Game","M4 4h16v16H4z M4 12h16 M12 4v16",[
["Sprint by default","sprint",toggle,"Sprint while moving. Hold Shift to walk instead."],
["Slide","allowSlide",toggle,"Crouch while sprinting to slide."],
["Steady camera","steadyCamera",toggle,"Reduce vertical camera movement on slopes."],
["Turbo building","turbo",toggle,"Keep placing pieces while holding the build button."],
["Edit on release","releaseEdit",toggle,"Confirm an edit when you release the selection button."],
["Quick reset","quickReset",toggle,"Scroll down to reset a targeted edit."]]],
["Mouse","M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0z M12 2v7",[
["Horizontal sensitivity","mouseX",speed,"Scale left and right mouse movement."],
["Vertical sensitivity","mouseY",speed,"Scale up and down mouse movement."],
["Targeting sensitivity","ads",speed,"Scale mouse speed while aiming down sights."],
["Look speed","lookSpeed",speed,"Adjust camera speed with the pickaxe equipped."],
["Weapon speed","gearSpeed",speed,"Adjust camera speed while carrying a weapon."],
["Building sensitivity","buildSpeed",speed,"Adjust mouse speed when placing structures."],
["Editing sensitivity","editSpeed",speed,"Adjust mouse speed while selecting tiles."],
["Invert vertical look","invert",toggle,"Reverse up and down mouse movement."]]],
["Controller","M6 5h12q3 0 4 12q0 5-6-1H8q-6 6-6 1Q3 5 6 5z M6 10h4 M8 8v4 M16 11h1 M18 9h1",[
["Control layout","pad",["Builder Pro","Standard","Off"],"B toggles build mode. Builder Pro uses RT wall, LT stairs, RB floor and LB cone. Standard cycles pieces with the bumpers and places with RT."],
["Build immediately","instant",toggle,"Builder Pro places the piece as you press its button. Turn off to select first and press again to place."],
["Look sensitivity","stick",stick,"Right stick turning speed."],
["Aim sensitivity","aim",stick,"Right stick speed while holding LT to aim."],
["Stick dead zone","dead",[5,35,1],"Increase if the character or camera moves on its own."],
["Build multiplier","padBuild",speed,"Adjust stick speed while placing pieces."],
["Edit multiplier","padEdit",speed,"Adjust stick speed in the edit grid."],
["Invert vertical look","flip",toggle,"Reverse right stick vertical movement."]]]
];
import {bindings} from "./bindings.mjs?v=69";
export function lobbySettings(video,defaults,dialog){
 const box=document.createElement("dialog");
 box.id="royalePrefs";box.setAttribute("aria-label","Nova Royale settings");
 document.body.append(box);
 box.innerHTML='<nav></nav><div class="rpContent"><div class="rpList"></div><aside><small></small><h2></h2><p></p><div></div></aside></div><div class="rpActions"><span role="status"></span><button>Reset tab</button><button>Done</button></div>';
 const [nav,,actions]=box.children,list=box.querySelector(".rpList"),help=box.querySelector("aside"),status=actions.firstChild;
 let page=0,controls={};
 const save=()=>{
   try{localStorage.setItem("royale.display",JSON.stringify({...video,movementVersion:2}));localStorage.setItem(controlsKey,JSON.stringify(controls));status.textContent="Saved automatically"}
   catch{status.textContent="Saved for this session only"}
 };
 const source=k=>Object.hasOwn(controlDefaults,k)?controls:video;
 function render(){
  const [title,,rows]=sections[page];
  [...nav.children].forEach((b,i)=>b.setAttribute("aria-pressed",i===page));
  list.innerHTML="<h1>"+title+"</h1>";
  help.firstChild.textContent="Nova Royale   /   "+title;
  help.lastChild.textContent=page===3?"A Jump   ·   X Reload   ·   Y Pickaxe\nLS Sprint   ·   RS Crouch   ·   D-pad up Edit\nRT Select   ·   RB Reset   ·   D-pad up Confirm\nLB / RB Cycle weapons   ·   Menu Settings":"";
  rows.forEach(([label,key,values,desc],i)=>{
   const row=document.createElement("div"),slider=values.length===3&&typeof values[0]==="number";
   row.className="rpRow";
   row.innerHTML="<b>"+label+"</b>";
   const explain=()=>{help.children[1].textContent=label;help.children[2].textContent=desc};
   row.onpointerenter=row.onfocusin=explain;if(!i)explain();
   const read=()=>key==="window"?(document.fullscreenElement?values[1]:values[0]):source(key)[key];
   const arg=document.createElement(slider?"input":"button");
   arg.setAttribute("aria-label",label);
   const output=document.createElement("output");
   const update=()=>{
    const v=read();
    if(slider){arg.value=v;output.textContent=v+(values===stick?"":"%")}
    else arg.textContent=typeof v==="boolean"?v?"On":"Off":v||"Unlimited";
   };
   async function change(v){
    if(key==="window"){
     try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
     catch{status.textContent="Fullscreen unavailable in this browser"}
    }else{source(key)[key]=v;save()}
    update();
   }
   if(slider){
    arg.type="range";[arg.min,arg.max,arg.step]=values;
    arg.oninput=()=>change(+arg.value);row.append(arg,output);
   }else{
    const cycle=d=>change(values[(values.indexOf(read())+d+values.length)%values.length]);
    for(const d of [-1,0,1]){
     const b=d?document.createElement("button"):arg;
     if(d){b.textContent=d<0?"‹":"›";b.setAttribute("aria-label",(d<0?"Previous ":"Next ")+label)}
     b.onclick=()=>cycle(d||1);row.append(b)
    }
   }
   update();list.append(row);
  });
  list.scrollTop=0;
 }
 sections.forEach(([title,path],i)=>{
  const b=document.createElement("button");
  b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+path+'"/></svg>'+title;
  b.onclick=()=>{page=i;render()};nav.append(b)
 });
 actions.children[1].onclick=()=>{
  for(const [,k] of sections[page][2])if(k!=="window")source(k)[k]=controlDefaults[k]??defaults[k];
  save();render()
 };
 const keys=document.createElement("button");
 keys.textContent="Keyboard binds";
 nav.append(keys);
 keys.onclick=()=>{
   bindings();
   const options=document.getElementById("options"),panel=document.getElementById("bindingPanel");
   const oldResume=document.getElementById("resume").onclick;
   options.classList.add("onlyBinds");panel.open=true;
   document.getElementById("resume").onclick=()=>options.close();
   options.addEventListener("close",()=>{options.classList.remove("onlyBinds");document.getElementById("resume").onclick=oldResume},{once:true});
   options.showModal();
 };
 actions.lastChild.onclick=()=>box.close();
 document.addEventListener("fullscreenchange",()=>{if(box.open&&page===0)render()});
 document.getElementById("display").onclick=()=>{
  controls={...controlDefaults};
  try{Object.assign(controls,JSON.parse(localStorage.getItem(controlsKey)))}catch{}
  page=0;status.textContent="Changes apply in your next match";render();box.showModal()
 };
 const funds=document.getElementById("earnBucks");
 funds.onclick=()=>{
  const info=document.createElement("dialog");info.id="earnInfo";
  info.innerHTML="<h2>Earn V-Bucks</h2><strong>+"+reward+" per elimination</strong><p>Play 1v1 or The Pit. Each player elimination recorded in your career earns "+reward+" V-Bucks. Playground practice targets don’t count.</p><p>Spend your balance on outfits, pickaxes and back bling in the Item Shop. This currency stays in Nova Royale.</p><button>Got it</button>";
  info.lastChild.onclick=()=>info.close();info.onclose=()=>info.remove();document.body.append(info);info.showModal()
 };
}
