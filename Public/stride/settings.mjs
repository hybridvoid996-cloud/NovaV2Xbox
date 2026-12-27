// Every Nova Royale setting: what it is called, what it accepts and where it is saved.
// The settings screen draws this list, and the match reads the same `prefs` object.
export const toggle=[false,true];
const sens=[.1,100,.1],boost=[1,1000,1],speed=[1,200,1],percent=[0,100,5],stick=[1,10,.5];
export const qualityNames=['Low','Medium','High','Epic'];

// [label, key, accepted values, default, explanation, names for the values]
// Three numbers mean a slider: lowest, highest, step. Its last entry is the unit.
export const sections=[
{title:'Video',icon:'M2 3h20v14H2z M12 17v4 M7 21h10',rows:[
'Display',
['Window mode','window',['Windowed','Fullscreen'],'Windowed','Fullscreen keeps Ctrl + W and other browser shortcuts from closing the game while you play. In a window, the browser asks before it closes.'],
['Frame rate limit','limit',[0,30,60,90,120,144,165,240],0,'Choose a frame cap. A lower cap can help a laptop run cooler.',['Unlimited','30 FPS','60 FPS','90 FPS','120 FPS','144 FPS','165 FPS','240 FPS']],
['Show FPS','fps',toggle,false,'Show the current frame rate during a match.'],
'Graphics',
['Brightness','brightness',[50,150,1],100,'Make the game world lighter or darker.'],
['Contrast','contrast',[70,150,1],100,'Raise this to make players and builds stand out from the background.'],
'Graphics quality',
['Quality preset','quality',['Auto',...qualityNames,'Custom'],'Auto','Auto adjusts everything below to keep your frame rate steady. Changing one option yourself switches to Custom.'],
['3D resolution','res',[40,100,5],100,'How sharp the world is drawn. Lower values run much faster. The HUD always stays sharp.'],
['View distance','view',['Near','Medium','Far'],'Far','How far you can see trees and scenery before the haze.'],
['Shadows','shadows',['Off','Medium','High','Epic'],'High','Shadow detail. Turning shadows off gives a large speed boost.'],
['Effects','effects',qualityNames,'High','Grass thickness and dust behind your feet.'],
['Anti-aliasing','antialias',toggle,true,'Smooths jagged edges. Takes effect the next time the game loads.']]},
{title:'Game',icon:'M4 4h16v16H4z M4 12h16 M12 4v16',rows:[
'Movement',
['Toggle sprint','toggleSprint',toggle,false,'Press sprint once to keep sprinting until you stop, instead of holding it.'],
['Sprint by default','sprint',toggle,false,'Always sprint while moving. Holding the sprint key then makes you run.'],
['Sprint cancels reloading','sprintCancels',toggle,false,'Starting a sprint stops the reload you are in the middle of.'],
['Toggle crouch','toggleCrouch',toggle,false,'Press crouch once to stay low. Press again, jump or sprint to stand up.'],
['Slide','allowSlide',toggle,true,'Crouch while running to slide.'],
'Combat',
['Toggle targeting','toggleAim',toggle,false,'Press aim once to stay aimed, instead of holding it.'],
['Auto reload','autoReload',toggle,true,'Reload by itself when the magazine is empty.'],
'Building',
['Reset building choice','resetBuild',toggle,true,'Always start with a wall when you enter build mode. Turn off to return to your last piece.'],
['Turbo building','turbo',toggle,true,'Keep placing pieces while holding the build button.'],
['Starting material','timber',[true,false,'metal'],true,'The material you build with. Right click swaps it during a match.',['Wood','Brick','Metal']],
'Editing',
['Confirm edit on release','releaseEdit',toggle,true,'Confirm an edit when you let go of the select button.'],
['Scroll wheel reset','quickReset',toggle,true,'Scroll down to reset the edit you are looking at.'],
'Camera',
['Field of view','fov',[70,105,1],83,'How wide you see. Higher shows more around you and makes targets look smaller.'],
['Sprint zoom','sprintZoom',toggle,true,'Widen the view slightly while sprinting.'],
['Steady camera','steadyCamera',toggle,true,'Remove the camera bob and the automatic tilt on ramps.']]},
{title:'Game UI',icon:'M3 5h18v14H3z M6 8h5 M14 16h4 M6 16h4',rows:[
'HUD',
['HUD scale','hudScale',[50,130,5],100,'Size of the health, weapon slots, compass and other match info.'],
['Compass','compass',toggle,true,'Show the compass at the top of the screen.'],
['Weapon slots','slots',toggle,true,'Show your weapon slots at the bottom of the screen.'],
['Key hints','hints',toggle,true,'Show small reminders of which keys to press.'],
['Structure health','buildHealth',toggle,true,'Show the health of the build you are looking at.'],
['Player names','nameTags',toggle,true,'Show names above other players.'],
'Combat feedback',
['Damage numbers','damage',['Off','Each hit','Cumulative'],'Each hit','Blue for shield, yellow for the head, white for the body. Cumulative adds quick hits together into one total.'],
['Hit markers','hitMarker',toggle,true,'Show an X when you hit another player.'],
'Crosshair',
['Center dot','centerDot',toggle,true,'Show the dot in the middle of your crosshair.'],
['Crosshair color','crossColor',['White','Green','Cyan','Yellow','Red','Pink'],'White','Pick a color that stands out for you.'],
['Crosshair size','crossSize',[50,200,5],100,'Make the crosshair smaller or larger.'],
['Crosshair opacity','crossOpacity',[20,100,5],100,'Lower values make the crosshair see-through.']]},
{title:'Mouse',icon:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0z M12 2v7',rows:[
'Mouse sensitivity',
['X-axis sensitivity','sensX',sens,12,'How fast you turn left and right. This uses the same scale as Fortnite, so you can type in the number you use there.','%'],
['Y-axis sensitivity','sensY',sens,12,'How fast you look up and down. Most players keep this the same as the X-axis.','%'],
['Targeting sensitivity','ads',sens,65,'Your speed while aiming down sights, as a share of your normal speed.','%'],
['Scope sensitivity','scope',sens,65,'Your speed while looking through the sniper scope, as a share of your normal speed.','%'],
['Building sensitivity','buildSpeed',boost,100,'Your speed while building. 100% is your normal speed and 200% is twice as fast.','%'],
['Editing sensitivity','editSpeed',boost,100,'Your speed while editing. 100% is your normal speed and 200% is twice as fast.','%'],
['Ignore gamepad input','noPad',toggle,false,'Turn this on if a plugged-in controller moves your view or presses buttons by itself.'],
['Lock input method as mouse','lockMouse',toggle,false,'Keep showing keyboard and mouse buttons, even while you are also using a controller.'],
'Keyboard movement',
['Use custom diagonals','diagonals',toggle,false,'Use the three angles below when you move with the keyboard. When off, W and D together move you at 45.'],
['Forward diagonal angle','angleForward',[0,90,1],45,'Where you go with W and a side key. 0 is straight ahead and 90 is straight to the side. Above 78 you can’t sprint while doing it.'],
['Strafe angle','angleStrafe',[45,135,1],90,'Where you go with only A or D. 90 is straight to the side.'],
['Backward diagonal angle','angleBack',[90,180,1],135,'Where you go with S and a side key. 180 is straight back.'],
'More mouse options',
['Weapon sensitivity','gearSpeed',boost,100,'Extra speed while carrying a weapon. Leave it at 100% to match Fortnite.','%'],
['Pickaxe sensitivity','lookSpeed',boost,100,'Extra speed with your pickaxe out. Leave it at 100% to match Fortnite.','%'],
['Invert vertical look','invert',toggle,false,'Move the mouse up to look down.'],
['Disable mouse acceleration','rawMouse',toggle,true,'Use the mouse movement directly, without the speed-up Windows adds. Turn this on for the closest match to your Fortnite aim. Needs Chrome or Edge.'],
['Capture mouse automatically','autoLock',toggle,true,'Lock the cursor when you build, edit or take out a weapon.'],
['Keep mouse captured','stayLocked',toggle,true,'Keep the cursor locked after switching back to your pickaxe. Esc always frees it.']],
note:'To enter an exact number, double-click a bar, or click it and type.\nThe green line marks the default.'},
{title:'Controller',icon:'M6 5h12q3 0 4 12q0 5-6-1H8q-6 6-6 1Q3 5 6 5z M6 10h4 M8 8v4 M16 11h1 M18 9h1',rows:[
'Layout',
['Control layout','pad',['Builder Pro','Standard','Off'],'Builder Pro','B toggles build mode. Builder Pro uses RT wall, LT stairs, RB floor and LB cone. Standard cycles pieces with the bumpers and places with RT.'],
['Build immediately','instant',toggle,true,'Builder Pro places the piece as you press its button. Turn off to select first and press again to place.'],
['Vibration','vibrate',toggle,true,'Rumble when you fire or get hit.'],
'Look sensitivity',
['Look horizontal speed','stick',stick,5,'How fast the right stick turns left and right.'],
['Look vertical speed','stickY',stick,5,'How fast the right stick looks up and down.'],
['Turning boost','boost',percent,0,'Extra turning speed while the stick is pushed all the way to the side.'],
['Targeting horizontal speed','aim',stick,3,'Left and right speed while aiming with LT.'],
['Targeting vertical speed','aimY',stick,3,'Up and down speed while aiming with LT.'],
['Look input curve','curve',['Linear','Exponential'],'Linear','Exponential gives finer control near the middle of the stick and full speed at the edge.'],
['Invert vertical look','flip',toggle,false,'Push the stick up to look down.'],
'Multipliers',
['Build mode multiplier','padBuild',speed,125,'Stick speed while a blueprint is out.'],
['Edit mode multiplier','padEdit',speed,125,'Stick speed in the edit grid.'],
'Dead zones',
['Left stick dead zone','deadL',[0,50,1],15,'Raise this if your character walks without you touching the stick.'],
['Right stick dead zone','deadR',[0,50,1],15,'Raise this if the camera drifts on its own.'],
['Trigger dead zone','trigger',[1,95,1],10,'How far the triggers must be pulled before they count.']],
note:'A Jump   ·   X Reload   ·   Y Pickaxe\nLS Sprint   ·   RS Crouch   ·   D-pad up Edit\nRT Select   ·   RB Reset   ·   D-pad up Confirm\nLB / RB Cycle weapons   ·   Menu Settings'},
{title:'Audio',icon:'M4 9h4l5-4v14l-5-4H4z M16 9q3 3 0 6 M18 6q6 6 0 12',rows:[
'Volume',
['Main volume','volume',percent,100,'Volume of everything in Nova Royale.'],
['Weapons','volGuns',percent,100,'Your own gunshots and hits.'],
['Building','volBuild',percent,100,'Placing and editing pieces.'],
['Pickaxe','volTools',percent,100,'Swings and harvesting hits.'],
['Other players','volOthers',percent,100,'Gunfire from other players.'],
['Emote music','volEmotes',percent,70,'The beats that play while someone dances.'],
'Sound',
['3D headphones','headphones',toggle,false,'Stronger sense of direction when you wear headphones.'],
['Background audio','background',toggle,false,'Keep playing sound while you are in another window.'],
['Visualize sound effects','showSounds',toggle,false,'Point toward other players’ gunfire with a marker around the middle of the screen.']]},
{title:'Accessibility',icon:'M12 3a2 2 0 1 0 .1 0z M4 8l8 2 8-2 M12 10v5 M12 15l-4 6 M12 15l4 6',rows:[
'Vision',
['Color blind mode','colorBlind',['Off','Protanope','Deuteranope','Tritanope'],'Off','Shifts colors that are hard to tell apart. Protanope and Deuteranope help with red and green, Tritanope with blue and yellow.'],
['Color blind strength','colorStrength',[0,10,1],5,'How strongly colors are shifted.'],
'Comfort',
['Damage flash','damageFlash',toggle,true,'Flash the edges of the screen when you are hit: blue for shield, red for health. Also shows where the shot came from.']]},
{title:'Privacy',icon:'M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4',rows:[
'Account privacy',
['Anonymous mode','anonymous',toggle,false,'Other players see “Anonymous” instead of your name. Friends still see you in their list.'],
['Hide other player names','hideNames',toggle,false,'Show everyone else as “Player”. Useful when you are streaming.'],
['Party invites','invites',toggle,true,'Let friends send you party invites. When off, invites are hidden.']]}
];
export const rows=sections.flatMap(s=>s.rows.filter(Array.isArray));
export const defaults=Object.fromEntries(rows.filter(([,key])=>key!=='window').map(([,key,,value])=>[key,value]));
// Fortnite turns 0.5555 degrees for each step of the mouse at 100%.
export const mouseStep=.5555*Math.PI/180;
export const isSlider=values=>values.length===3&&values.every(v=>typeof v==='number');
export const prefs={...defaults};
export const runtime={tier:2};

// Keep only values this version understands.
export function clean(saved){
 const out={};
 // Older saves used another mouse scale. Convert it so the speed feels the same.
 if(saved&&saved.sensX===undefined&&(saved.mouseX!==undefined||saved.mouseY!==undefined||saved.lookSpeed!==undefined)){
 const turn=value=>Math.round((value??100)/100*.0035/mouseStep*1000)/10;
 saved={...saved,sensX:turn(saved.mouseX),sensY:turn(saved.mouseY),scope:saved.ads}
 }
 for(const [,key,values] of rows){
 const value=saved?.[key];
 if(key==='window'||value===undefined)continue;
 if(isSlider(values)){if(Number.isFinite(value))out[key]=Math.min(values[1],Math.max(values[0],value))}
 else if(values.includes(value))out[key]=value
 }
 return out
}
export const storeKey='nova.royale.settings.v2';
export function restore(storage){
 const read=key=>{try{return JSON.parse(storage.getItem(key))}catch{return null}};
 const saved=read(storeKey);
 if(saved)return clean(saved);
 // First run of this version: bring over the two older saves.
 const display=read('royale.display')||{},controls=read('nova.stride.controls.v1')||{};
 if(display.movementVersion!==2)delete display.sprint;
 return clean({...controls,...display,stickY:display.stick,aimY:display.aim,deadL:display.dead,deadR:display.dead})
}
export function save(){
 try{localStorage.setItem(storeKey,JSON.stringify(prefs));return true}catch{return false}
 finally{globalThis.window?.dispatchEvent(new Event('royaleSettings'))}
}
// The first default speed was far too fast and made small moves jump. Anyone
// who never changed it gets the calmer one, once. Chosen speeds stay.
export const calmKey='nova.royale.mouse.calm';
export function calm(p,storage){
 try{if(storage.getItem(calmKey))return false;storage.setItem(calmKey,'1')}catch{return false}
 if(p.sensX!==28||p.sensY!==28)return false;
 Object.assign(p,{sensX:defaults.sensX,sensY:defaults.sensY,rawMouse:defaults.rawMouse});
 return true
}
if(globalThis.localStorage){Object.assign(prefs,restore(localStorage));if(calm(prefs,localStorage))try{localStorage.setItem(storeKey,JSON.stringify(prefs))}catch{}}

// The four options a quality preset controls.
export const graphicsKeys=['res','view','shadows','effects'];
export function preset(tier,dpr=1){
 const full=Math.min(dpr,1.35);
 return {res:Math.round(100*Math.min(dpr,[.65,.85,1,1.35][tier])/full),view:['Near','Medium','Far','Far'][tier],
 shadows:['Off','Medium','High','Epic'][tier],effects:qualityNames[tier]}
}
export function graphics(p=prefs,tier=runtime.tier,dpr=1){
 if(p.quality==='Custom')return Object.fromEntries(graphicsKeys.map(k=>[k,p[k]]));
 const chosen=qualityNames.indexOf(p.quality);
 return preset(chosen<0?tier:chosen,dpr)
}
export function change(key,value,dpr=1){
 if(graphicsKeys.includes(key)&&prefs.quality!=='Custom')Object.assign(prefs,graphics(prefs,runtime.tier,dpr),{quality:'Custom'});
 prefs[key]=value;
 return save()
}
// The slider shows the side-to-side angle players know. The camera needs the vertical one.
export const verticalFov=degrees=>2*Math.atan(Math.tan(degrees*Math.PI/360)*9/16)*180/Math.PI;

const seen={
 Protanope:[[.567,.433,0],[.558,.442,0],[0,.242,.758]],
 Deuteranope:[[.625,.375,0],[.7,.3,0],[0,.3,.7]],
 Tritanope:[[.95,.05,0],[0,.433,.567],[0,.475,.525]]
};
// Move the part of each color that cannot be seen into channels that can.
export function colorMatrix(mode,strength){
 const sim=seen[mode],same=[[1,0,0],[0,1,0],[0,0,1]];
 if(!sim||!strength)return same;
 const shift=mode==='Tritanope'?[[1,0,.7],[0,1,.7],[0,0,0]]:[[0,0,0],[.7,1,0],[.7,0,1]];
 return same.map((row,i)=>row.map((v,j)=>v+strength/10*shift[i].reduce((sum,s,k)=>sum+s*(same[k][j]-sim[k][j]),0)))
}
export function pictureFilter(p=prefs){
 const parts=[];
 if(p.brightness!==100)parts.push('brightness('+p.brightness+'%)');
 if(p.contrast!==100)parts.push('contrast('+p.contrast+'%)');
 if(p.colorBlind!=='Off'&&p.colorStrength){
 let node=document.getElementById('royaleColors');
 if(!node){
 document.body.insertAdjacentHTML('beforeend','<svg aria-hidden="true" style="position:absolute;width:0;height:0"><filter id="royaleColors" color-interpolation-filters="sRGB"><feColorMatrix type="matrix"/></filter></svg>');
 node=document.getElementById('royaleColors')
 }
 node.firstChild.setAttribute('values',colorMatrix(p.colorBlind,p.colorStrength).map(r=>r.map(n=>n.toFixed(3)).join(' ')+' 0 0').join(' ')+' 0 0 0 1 0');
 parts.push('url(#royaleColors)')
 }
 return parts.join(' ')
}
export const crossColors={White:'#ffffff',Green:'#4dff88',Cyan:'#4de8ff',Yellow:'#ffe84d',Red:'#ff4d5e',Pink:'#ff6df0'};
// Shared by the match and the preview in the settings screen.
export function styleCrosshair(node,p=prefs){
 node.style.setProperty('--cross',crossColors[p.crossColor]);
 node.style.setProperty('--crossSize',p.crossSize/100);
 node.style.opacity=p.crossOpacity/100;
 node.classList.toggle('noDot',!p.centerDot)
}
