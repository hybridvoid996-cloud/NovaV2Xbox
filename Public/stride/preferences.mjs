import {padGuide} from "./pad-guide.mjs?v=141";
import {reward} from "./wallet.mjs";
import {bindings} from "./bindings.mjs?v=145";
import {sections,toggle,isSlider,prefs,defaults,graphics,graphicsKeys,change as put,save,runtime,styleCrosshair,pictureFilter} from "./settings.mjs?v=141";
// Options worth seeing before you go back to the match.
const pictured=new Set(["brightness","contrast","colorBlind","colorStrength","centerDot","crossColor","crossSize","crossOpacity"]);
let box;
export const settingsOpen=()=>!!box?.open;
export let openSettings=()=>{};
export function lobbySettings(){
 box=document.createElement("dialog");
 box.id="royalePrefs";box.setAttribute("aria-label","Nova Royale settings");
 document.body.append(box);
 box.innerHTML='<div class="rpTop"><strong>Settings</strong><kbd>Q</kbd><nav></nav><kbd>E</kbd></div><div class="rpContent"><div class="rpList"></div><aside><small></small><h2></h2><p></p><figure hidden><div class="scene"></div><div class="cross"><svg viewBox="-26 -26 52 52" aria-hidden="true"><path d="M-13 0h-7M13 0h7M0 -13v-7M0 13v7"/></svg></div></figure><div class="note"></div></aside></div><div class="rpActions"><span role="status"></span><button>Reset tab</button><button>Done</button></div>';
 const [head,,actions]=box.children,nav=head.querySelector("nav"),list=box.querySelector(".rpList"),help=box.querySelector("aside"),status=actions.firstChild;
 const [crumb,heading,helpText,figure,note]=help.children;
 const showGuide=padGuide(help);
 let page=0,painters=[];
 const dpr=()=>devicePixelRatio;
 const paint=()=>{
  for(const fn of painters)fn();
  styleCrosshair(figure.lastChild);
  figure.firstChild.style.filter=pictureFilter()
 };
 const read=(key,values)=>key==="window"?(document.fullscreenElement?values[1]:values[0]):graphicsKeys.includes(key)?graphics(prefs,runtime.tier,dpr())[key]:prefs[key];
 function render(){
  const {title,rows,note:extra=""}=sections[page];
  [...nav.children].forEach((b,i)=>b.setAttribute("aria-pressed",i===page));
  nav.children[page].scrollIntoView({block:"nearest",inline:"center"});
  list.replaceChildren();painters=[];
  showGuide(title==="Controller");help.scrollTop=0;
  crumb.textContent=title;note.textContent=title==="Controller"?"":extra;
  let first;
  for(const entry of rows){
   if(typeof entry==="string"){const h=document.createElement("h3");h.textContent=entry;list.append(h);continue}
   const [label,key,values,,desc,names]=entry;
   const row=document.createElement("div"),name=document.createElement("b");
   row.className="rpRow";row.dataset.key=key;name.textContent=label;row.append(name);
   const explain=()=>{
    list.querySelector(".now")?.classList.remove("now");row.classList.add("now");
    heading.textContent=label;helpText.textContent=key==="pad"?"Choose a layout and press buttons to check the diagram.":desc;figure.hidden=!pictured.has(key)
   };
   row.onpointerenter=row.onfocusin=explain;
   async function change(v){
    if(key==="window"){
     try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
     catch{status.textContent="Fullscreen unavailable in this browser"}
    }else status.textContent=put(key,v,dpr())?"Saved automatically":"Saved for this session only";
    paint()
   }
   if(isSlider(values)){
    const [low,high,step]=values,unit=names||"",digits=step%1?1:0,tidy=v=>+(Math.round(v/step)*step).toFixed(2);
    const track=document.createElement("div"),bar=document.createElement("input"),box=document.createElement("input"),shown=document.createElement("output");
    track.className="rpBar";bar.type="range";box.type="number";box.tabIndex=-1;
    for(const input of [bar,box]){[input.min,input.max,input.step]=values;input.setAttribute("aria-label",label+(input===box?", type a value":""))}
    bar.oninput=()=>change(tidy(+bar.value));
    box.onblur=()=>{
     if(!track.classList.contains("typing"))return;
     track.classList.remove("typing");
     const v=Number(box.value);
     change(box.value!==""&&Number.isFinite(v)?Math.min(high,Math.max(low,tidy(v))):prefs[key]);
    };
    // Double-click the bar, or just start typing, to enter an exact number.
    const type=text=>{track.classList.add("typing");if(text!==undefined)box.value=text;box.focus();if(text===undefined)box.select()};
    let before;
    bar.onmousedown=e=>{if(e.detail===1)before=prefs[key]};
    bar.ondblclick=()=>{change(before??prefs[key]);type()};
    bar.onkeydown=e=>{if(/^[0-9]$/.test(e.key)||e.key==="Enter"){e.preventDefault();type(e.key==="Enter"?undefined:e.key)}};
    box.onkeydown=e=>{
     if(e.key==="Enter")bar.focus();
     if(e.key==="Escape"){e.preventDefault();e.stopPropagation();track.classList.remove("typing");box.value=prefs[key];bar.focus()}
    };
    track.style.setProperty("--usual",(defaults[key]-low)/(high-low)*100+"%");
    painters.push(()=>{
     const v=read(key,values);bar.value=v;box.value=v;shown.textContent=v.toFixed(digits)+unit;bar.setAttribute("aria-valuetext",shown.textContent);
     track.style.setProperty("--fill",(v-low)/(high-low)*100+"%")
    });
    track.append(bar,shown,box);row.append(track)
   }else{
    const arg=document.createElement("button"),text=document.createElement("span"),marks=document.createElement("i");arg.setAttribute("aria-label",label);
    marks.append(...values.map(()=>document.createElement("u")));arg.append(text,marks);
    const show=v=>typeof v==="boolean"&&!names?v?"On":"Off":names?names[values.indexOf(v)]:v;
    painters.push(()=>{const v=read(key,values);text.textContent=show(v);[...marks.children].forEach((m,i)=>m.classList.toggle("on",values[i]===v));if(values===toggle)arg.setAttribute("aria-pressed",String(v))});
    const pick=document.createElement("div");pick.className="rpPick";row.append(pick);
    const cycle=d=>change(values[(values.indexOf(read(key,values))+d+values.length)%values.length]);
    for(const d of [-1,0,1]){
     const b=d?document.createElement("button"):arg;
     if(d){b.innerHTML='<svg viewBox="0 0 10 16" aria-hidden="true"><path d="'+(d<0?"M9 0 0 8l9 8-2-8z":"M1 0l9 8-9 8 2-8z")+'"/></svg>';b.setAttribute("aria-label",(d<0?"Previous ":"Next ")+label)}
     b.onclick=()=>cycle(d||1);pick.append(b)
    }
   }
   list.append(row);first??=explain
  }
  paint();first();list.scrollTop=0
 }
 sections.forEach(({title,icon},i)=>{
  const b=document.createElement("button");
  b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icon+'"/></svg><span>'+title+'</span>';
  b.title=title;b.setAttribute("aria-label",title);
  b.onclick=()=>{page=i;render()};nav.append(b)
 });
 actions.children[1].onclick=()=>{
  if(sections[page].title==="Controller")showGuide.reset();
  for(const [,key] of sections[page].rows.filter(Array.isArray))if(key!=="window")prefs[key]=defaults[key];
  status.textContent=save()?"This tab is back to its defaults":"Saved for this session only";render()
 };
 const keys=document.createElement("button");
 keys.innerHTML='<svg viewBox="0 0 24 24"><path d="M2 6h20v12H2z M6 10h1 M10 10h1 M14 10h1 M18 10h1 M7 14h10"/></svg><span>Key binds</span>';
 keys.title="Key binds";keys.setAttribute("aria-label","Key binds");
 nav.append(keys);
 keys.onclick=()=>{
  bindings();
  const options=document.getElementById("options"),panel=document.getElementById("bindingPanel"),title=document.getElementById("settingsTitle"),resume=document.getElementById("resume");
  const before=[title.textContent,resume.textContent,resume.onclick];
  title.textContent="Keyboard binds";resume.textContent="Done";resume.onclick=()=>options.close();
  options.classList.add("onlyBinds");panel.open=true;
  options.addEventListener("close",()=>{
   options.classList.remove("onlyBinds");panel.open=false;
   [title.textContent,resume.textContent,resume.onclick]=before
  },{once:true});
  options.showModal()
 };
 actions.lastChild.onclick=()=>box.close();
 box.addEventListener("keydown",e=>{
  if(e.repeat||e.target.type==="number"||!["KeyQ","KeyE"].includes(e.code))return;
  e.preventDefault();
  page=(page+(e.code==="KeyE"?1:-1)+sections.length)%sections.length;render();nav.children[page].focus()
 });
 document.addEventListener("fullscreenchange",()=>{if(box.open)paint()});
 openSettings=onClose=>{
  page=0;status.textContent="Changes save automatically";box.showModal();render();
  if(onClose)box.addEventListener("close",onClose,{once:true})
 };
 document.getElementById("display").onclick=()=>openSettings();
 const funds=document.getElementById("earnBucks");
 funds.onclick=()=>{
  const info=document.createElement("dialog");info.id="earnInfo";
  info.innerHTML="<h2>Earn V-Bucks</h2><strong>+"+reward+" per elimination</strong><p>Play 1v1 or The Pit. Each player elimination recorded in your career earns "+reward+" V-Bucks. Playground practice targets don’t count.</p><p>Spend your balance on outfits, pickaxes and back bling in the Item Shop. This currency stays in Nova Royale.</p><button>Got it</button>";
  info.lastChild.onclick=()=>info.close();info.onclose=()=>info.remove();document.body.append(info);info.showModal()
 };
}
