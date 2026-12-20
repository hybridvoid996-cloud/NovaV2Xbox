import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {sections,rows,defaults,isSlider,clean,restore,storeKey,preset,graphics,verticalFov,colorMatrix,prefs} from '../Public/stride/settings.mjs?v=80';
import {controller,travel,mouseTurn,steer} from '../Public/stride/controller.mjs?v=80';

const storage=data=>({getItem:key=>data[key]===undefined?null:JSON.stringify(data[key])});

test('every setting has a unique key, a help text and a default it accepts',()=>{
 const keys=rows.map(r=>r[1]);
 assert.equal(new Set(keys).size,keys.length);
 for(const [label,key,values,value,help,names] of rows){
 assert.ok(label&&help,key);
 if(isSlider(values))assert.ok(value>=values[0]&&value<=values[1]&&Math.abs((value-values[0])/values[2]-Math.round((value-values[0])/values[2]))<1e-9,key);
 else assert.ok(values.includes(value),key);
 if(names&&!isSlider(values))assert.equal(names.length,values.length,key)
 }
 assert.equal(sections.length,8)
});

test('every setting is used by the game, not only listed',async()=>{
 const files=['settings','preferences','main','controller','loadout','stars','arena','combat','planks','lounge','build'];
 const code=(await Promise.all(files.map(async f=>{
 const text=await readFile(new URL('../Public/stride/'+f+'.mjs',import.meta.url),'utf8');
 return f==='settings'?text.slice(text.indexOf('export const rows')):text
 }))).join('\n');
 // The window mode row is handled by the settings screen itself.
 for(const [,key] of rows)assert.ok(new RegExp('(prefs|video|v|p|detail)\\.'+key+'\\b|"'+key+'"|[\'"]'+key+'[\'"]|[{,]\\s*'+key+'\\s*[:,}]').test(code),key+' does nothing')
});

test('damaged or out of range saves are repaired',()=>{
 assert.deepEqual(clean({fov:900,hudScale:'big',crossColor:'Plaid',slots:'yes',limit:60,extra:1}),{fov:105,limit:60});
 assert.deepEqual(clean(null),{});
 assert.deepEqual(restore({getItem:()=>'{oops'}),{})
});

test('older saves carry over once',()=>{
 const old={'royale.display':{movementVersion:2,stick:7,aim:4,dead:20,fps:true,sprint:true},'nova.stride.controls.v1':{lookSpeed:60,turbo:false}};
 const next=restore(storage(old));
 assert.deepEqual([next.stick,next.stickY,next.aim,next.aimY,next.deadL,next.deadR,next.fps,next.sprint,next.lookSpeed,next.turbo],[7,7,4,4,20,20,true,true,60,false]);
 assert.deepEqual(restore(storage({...old,[storeKey]:{fov:90}})),{fov:90})
});

test('quality presets and custom graphics',()=>{
 assert.deepEqual(preset(0),{res:65,view:'Near',shadows:'Off',effects:'Low'});
 assert.equal(preset(3).shadows,'Epic');
 const custom={...defaults,quality:'Custom',shadows:'Off'};
 assert.equal(graphics(custom,3).shadows,'Off');
 assert.equal(graphics({...defaults,quality:'Auto'},1).effects,'Medium')
});

test('field of view and color shift',()=>{
 assert.ok(Math.abs(verticalFov(defaults.fov)-53)<.2);
 assert.deepEqual(colorMatrix('Off',10),[[1,0,0],[0,1,0],[0,0,1]]);
 for(const mode of ['Protanope','Deuteranope','Tritanope'])for(const row of colorMatrix(mode,10))
 assert.ok(Math.abs(row.reduce((a,b)=>a+b)-1)<1e-9,mode+' must leave gray alone')
});

test('stick dead zones and curve',()=>{
 assert.deepEqual(travel(.1,0,15),[0,0]);
 assert.deepEqual(travel(1,0,15),[1,0]);
 assert.ok(travel(.5,0,0,'Exponential')[0]<travel(.5,0,0)[0]);
 assert.deepEqual(travel(1,0,0,'Exponential'),[1,0])
});

test('controller honours look speeds, inversion and the trigger dead zone',()=>{
 let shots=0;const ctx={fire:on=>shots+=on,aim(){},hold(){},paint(){},editing:false,building:false};
 const pad=(x,y,rt=0,lt=0)=>({axes:[0,0,x,y],buttons:Array.from({length:17},(_,i)=>({value:i===7?rt:i===6?lt:0,pressed:i===7?rt>0:i===6?lt>0:false}))});
 const base={...prefs,...defaults,deadR:0};
 const look=(opts,...p)=>controller()(pad(...p),{...base,...opts},1,ctx);
 assert.ok(Math.abs(look({stick:10},1,0).turn/look({stick:5},1,0).turn-2)<1e-9);
 assert.equal(look({stickY:10},.5,0).turn,look({stickY:2},.5,0).turn);
 assert.equal(look({flip:true},0,1).tilt,-look({},0,1).tilt);
 assert.ok(Math.abs(look({boost:100},1,0).turn/look({},1,0).turn-2)<1e-9);
 assert.ok(Math.abs(look({aim:1},1,0,0,1).turn)<Math.abs(look({},1,0).turn));
 shots=0;look({trigger:60},0,0,.4);assert.equal(shots,0);look({trigger:60},0,0,.8);assert.equal(shots,1)
});

test('mouse numbers turn as far as the same numbers in Fortnite',()=>{
 const on=(opts,state={})=>mouseTurn({...defaults,...opts},state).map(v=>v*180/Math.PI);
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' is not '+b);
 near(on({sensX:7.5,sensY:10})[0],.5555*.075);near(on({sensX:7.5,sensY:10})[1],.05555);
 const base=on({})[0];
 near(on({ads:40},{armed:true,aiming:true})[0],base*.4);
 near(on({ads:40,scope:50},{armed:true,aiming:true,scoped:true})[0],base*.5);
 near(on({buildSpeed:140},{building:true,aiming:true})[0],base*1.4);
 near(on({editSpeed:140},{building:true,editing:true})[0],base*1.4);
 assert.ok(on({invert:true})[1]<0)
});

test('an older mouse setup keeps the same speed',()=>{
 const saved=clean({mouseX:100,mouseY:50,ads:40,lookSpeed:60});
 assert.deepEqual(saved,{sensX:36.1,sensY:18,ads:40,scope:40,lookSpeed:60});
 assert.ok(Math.abs(mouseTurn({...defaults,...saved},{})[0]-.0035*.6)<.00001);
 assert.deepEqual(clean(saved),saved);
 assert.deepEqual(clean({sensX:7.5,lookSpeed:100}),{sensX:7.5,lookSpeed:100})
});

test('custom diagonals steer the keyboard, and only when turned on',()=>{
 const p={...defaults,diagonals:true,angleForward:75},angle=(x,z,q=p)=>{const [a,b]=steer(x,z,q);return Math.round(Math.atan2(a,b)*180/Math.PI)};
 assert.deepEqual([angle(1,1),angle(-1,1),angle(1,0),angle(1,-1),angle(0,1)],[75,-75,90,135,0]);
 assert.deepEqual(steer(1,1,defaults),[1,1]);assert.deepEqual(steer(0,0,p),[0,0]);
 assert.ok(steer(1,1,p)[1]>.2,'still fast enough to sprint')
});

test('a controller that is turned off or ignored does nothing and breaks nothing',()=>{
 const ctx={fire(){},aim(){},hold(){},paint(){},editing:false,building:false},poll=controller();
 for(const pad of [false,undefined,null]){const state=poll(pad,{...defaults},1,ctx);assert.deepEqual([state.turn,state.x,state.center],[0,0,false])}
});
