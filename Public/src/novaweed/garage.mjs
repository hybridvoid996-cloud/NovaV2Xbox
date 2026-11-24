// Nova Customs: a mod garage by Island Motors. Talk to the mechanic to paint, upgrade and kit out the cars you own.
// Mods are saved per car (S.rides[id].mods) and applied whenever the car is built.
import * as THREE from '/vendor/three/three.module.min.js';

export const MODS={
 paint:{name:'Paint',opts:[['#e8e8ea','Pearl White',150],['#141416','Midnight Black',150],['#c0392b','Race Red',150],['#2463b8','Nova Blue',150],['#1f8f4e','Kush Green',150],['#ffd23f','Taxi Yellow',150],['#e0731f','Sunset Orange',150],['#7a7d84','Gunmetal',150],['#8d5bd6','Royal Purple',200],['#ff7ad9','Hot Pink',200]]},
 rims:{name:'Rims',opts:[['stock','Stock',0],['#d9dde3','Chrome',250],['#141416','Black',200],['#d4a537','Gold',400],['#3dff8a','Neon Green',350]]},
 engine:{name:'Engine',opts:[[0,'Stock',0],[1,'Stage 1',600],[2,'Stage 2',1400],[3,'Stage 3',2800]]},
 turbo:{name:'Turbo',opts:[[0,'None',0],[1,'Turbo kit',1800]]},
 handling:{name:'Handling',opts:[[0,'Stock',0],[1,'Sport',500],[2,'Race',1200]]},
 lower:{name:'Suspension',opts:[[0,'Stock',0],[1,'Lowered',400],[2,'Slammed',800]]},
 glow:{name:'Underglow',opts:[['none','None',0],['#3dff8a','Green',350],['#7f5cff','Purple',350],['#3fb7f5','Blue',350],['#ff3b5c','Red',350]]},
 tint:{name:'Window tint',opts:[[0,'Clear',0],[1,'Dark tint',150]]},
 armor:{name:'Armor',opts:[[0,'None',0],[1,'Armored body (+60% health)',1500]]}
};

// Driving stats after mods.
export function rideStats(R,mods={}){const e=mods.engine||0,h=mods.handling||0,t=mods.turbo||0;return {...R,top:(R.top||20)+e*3+t*2,accel:(R.accel||8)+e*1.5+t*2.5,turn:(R.turn||1.8)+h*.15,maxHp:mods.armor?160:100}}

// Paint, rims, tint, lowering and underglow on a freshly built car model.
export function applyMods(g,mods={}){
 if(!g||!mods)return g;const u=g.userData,wheelParts=new Set();(u.wheels||[]).forEach(w=>w.traverse(o=>wheelParts.add(o)));
 g.traverse(o=>{if(!o.isMesh||o.userData.glow)return;const inWheel=wheelParts.has(o);
  const fix=m=>{const n=(m.name||'').toLowerCase();
   if(inWheel){if(mods.rims&&mods.rims!=='stock'&&/grey|gray|rim|metal|white|chrome/.test(n)){const c=m.clone();c.color=new THREE.Color(mods.rims);c.metalness=.85;c.roughness=.22;return c}return m}
   if(/window|glass/.test(n)){if(mods.tint){const c=m.clone();c.color=new THREE.Color('#040507');c.roughness=.08;return c}return m}
   if(mods.paint&&!/black|grey|gray|light|wheel|bumper|bottom|detail|tire|tyre/.test(n)){const c=m.clone();c.color=new THREE.Color(mods.paint);c.metalness=.55;c.roughness=.26;return c}
   return m};
  o.material=Array.isArray(o.material)?o.material.map(fix):fix(o.material)});
 if(mods.lower&&g.children[0])g.children[0].position.y-=.05*mods.lower;
 if(mods.glow&&mods.glow!=='none'){const len=u.len||4.3;const p=new THREE.Mesh(new THREE.PlaneGeometry(2.2,len*.95).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:mods.glow,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));p.position.y=.04;p.userData.glow=true;g.add(p)}
 return g;
}

export function createGarage(G,{scene,world,h,money,openModal,closeModal,sfx,makePerson,randomLook}){
 // ---------- the building: open bay, roll-up door, neon sign, lift, tools ----------
 const GX0=38,GX1=54,GZ0=190,GZ1=204,H=6.2,cx=(GX0+GX1)/2;
 const M=o=>new THREE.MeshStandardMaterial({roughness:.75,...o});
 const add=(geo,mat,x,y,z,col)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;scene.add(m);if(col)world.colliders.push(col);return m};
 const wall=M({color:'#3a3d44'}),trim=M({color:'#ff3b5c',emissive:'#ff3b5c',emissiveIntensity:.35});
 add(new THREE.BoxGeometry(.4,H,GZ1-GZ0),wall,GX0+.2,H/2,(GZ0+GZ1)/2,{minX:GX0,maxX:GX0+.4,minZ:GZ0,maxZ:GZ1,h:H});
 add(new THREE.BoxGeometry(.4,H,GZ1-GZ0),wall,GX1-.2,H/2,(GZ0+GZ1)/2,{minX:GX1-.4,maxX:GX1,minZ:GZ0,maxZ:GZ1,h:H});
 add(new THREE.BoxGeometry(GX1-GX0,H,.4),wall,cx,H/2,GZ1-.2,{minX:GX0,maxX:GX1,minZ:GZ1-.4,maxZ:GZ1,h:H});
 add(new THREE.BoxGeometry(GX1-GX0+.6,.4,GZ1-GZ0+.6),M({color:'#2a2c31'}),cx,H+.2,(GZ0+GZ1)/2);
 add(new THREE.BoxGeometry(GX1-GX0,1.4,.3),wall,cx,H-.7,GZ0+.15);                                            // header over the open door
 const rolled=add(new THREE.CylinderGeometry(.35,.35,GX1-GX0-.8,16).rotateZ(Math.PI/2),M({color:'#a9b0b8',metalness:.5}),cx,H-.45,GZ0+.55);
 add(new THREE.PlaneGeometry(GX1-GX0-.8,GZ1-GZ0-.8).rotateX(-Math.PI/2),M({color:'#5b5e66',roughness:.4,metalness:.1}),cx,.03,(GZ0+GZ1)/2);
 for(const sx of [-1,1])add(new THREE.BoxGeometry(.12,.06,GZ1-GZ0-2),trim,cx+sx*3.4,.05,(GZ0+GZ1)/2+.5);
 // lift: two posts and arms
 for(const sx of [-1,1]){add(new THREE.BoxGeometry(.35,3.4,.35),M({color:'#ff3b5c',metalness:.3}),cx+sx*2.9,1.7,GZ0+8.5);add(new THREE.BoxGeometry(1.6,.12,.25),M({color:'#2a2c31'}),cx+sx*2.2,.6,GZ0+8.5)}
 // tool chests, tyre stack, workbench
 for(let i=0;i<3;i++)add(new THREE.BoxGeometry(1.2,1.1,.6),M({color:'#c0392b',metalness:.4,roughness:.4}),GX0+1.2+i*1.3,.55,GZ1-.8,{minX:GX0+.6+i*1.3,maxX:GX0+1.8+i*1.3,minZ:GZ1-1.1,maxZ:GZ1-.4,h:1.1});
 for(let i=0;i<4;i++){const t=add(new THREE.TorusGeometry(.38,.16,10,20).rotateX(Math.PI/2),M({color:'#17181b',roughness:.9}),GX1-1.3,.16+i*.32,GZ1-1.4)}
 add(new THREE.BoxGeometry(3,.1,1),M({color:'#6b4a33'}),GX1-2.5,1,GZ1-3.8,{minX:GX1-4,maxX:GX1-1,minZ:GZ1-4.3,maxZ:GZ1-3.3,h:1});
 // neon sign
 const c=document.createElement('canvas');c.width=1024;c.height=160;{const x=c.getContext('2d');x.fillStyle='#0d0e12';x.fillRect(0,0,1024,160);x.font='900 110px Segoe UI, sans-serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='#ff3b5c';x.shadowBlur=30;x.fillStyle='#fff';x.fillText('NOVA CUSTOMS',512,86)}
 const st=new THREE.CanvasTexture(c);st.colorSpace=THREE.SRGBColorSpace;
 const sign=add(new THREE.PlaneGeometry(10,1.55),M({map:st,emissive:'#ffffff',emissiveMap:st,emissiveIntensity:.8}),cx,H-.7,GZ0-.02);sign.rotation.y=Math.PI;sign.castShadow=false;
 const bayLight=new THREE.PointLight('#ffe9d0',10,18,1.6);bayLight.position.set(cx,H-1,GZ0+6);scene.add(bayLight);
 // mechanic
 const mech=makePerson?.(randomLook(8821,{shirt:'#2a2c31',pants:'#1f3a5f',hat:'cap',hatColor:'#ff3b5c',beard:'beard'}));
 if(mech){mech.position.set(cx-4.5,0,GZ0+4);mech.rotation.y=Math.PI;scene.add(mech)}

 // ---------- the mod menu ----------
 const S=()=>G.S;
 const ownedCars=()=>Object.keys(G.RIDES||{}).filter(id=>G.RIDES[id].kind==='car'&&S().rides?.[id]?.owned);
 function open(pick){
  const cars=ownedCars();
  const body=h('div',{class:'nw-panel nw-garage'});
  const css=document.createElement('style');css.textContent='.nw-garage{width:min(620px,94vw);max-height:84vh;overflow:auto}.nw-garage h2{margin:0}.nw-garage .cars{display:flex;gap:8px;flex-wrap:wrap;margin:10px 0}.nw-garage .cars button.on{outline:2px solid #ff3b5c}.nw-garage .cat{margin:12px 0 4px;font-weight:800;color:#ddd}.nw-garage .opts{display:flex;gap:6px;flex-wrap:wrap}.nw-garage .opt{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:8px;border:1px solid #ffffff22;background:#ffffff0d;color:#eee;cursor:pointer;font:600 13px Segoe UI,system-ui,sans-serif}.nw-garage .opt.cur{border-color:#3dff8a;background:#3dff8a22}.nw-garage .opt i{width:14px;height:14px;border-radius:50%;display:inline-block;border:1px solid #fff5}.nw-garage .opt small{color:#aaa;font-weight:500}.nw-garage .stats{color:#aaa;font-size:13px;margin-top:4px}';body.append(css);
  body.append(h('h2',{},'Nova Customs'),h('small',{},'Paint, performance and style. Cash or card.'));
  if(!cars.length){body.append(h('p',{},'You don’t own a car yet. Buy one at Island Motors next door, then bring it here.'));openModal(G,body);return}
  const id=cars.includes(pick)?pick:cars[0],ride=S().rides[id],mods=ride.mods=ride.mods||{};
  body.append(h('div',{class:'cars'},...cars.map(cid=>h('button',{class:'nw-b'+(cid===id?' on':''),onclick:()=>open(cid)},G.RIDES[cid].name))));
  const st=rideStats(G.RIDES[id],mods);body.append(h('div',{class:'stats'},'Top speed '+Math.round(st.top*2.237)+' mph · Acceleration '+st.accel.toFixed(1)+' · Handling '+st.turn.toFixed(2)+' · Health '+st.maxHp));
  for(const [key,def] of Object.entries(MODS)){
   body.append(h('div',{class:'cat'},def.name));
   body.append(h('div',{class:'opts'},...def.opts.map(([val,label,price])=>{
    const cur=(mods[key]??def.opts[0][0])===val;
    const sw=typeof val==='string'&&val.startsWith('#')?h('i',{style:{background:val}}):null;
    return h('button',{class:'opt'+(cur?' cur':''),onclick:()=>{if(cur)return;if(price&&!G.payAny(price)){sfx.deny();G.toast('Not enough money for '+label+'.','bad');return}
      mods[key]=val;sfx.cash();G.toast(def.name+': '+label+(price?' ('+money(price)+')':''),'good');G.rides?.refresh?.(id);G.save?.();open(id)}},sw,label,price?h('small',{},money(price)):null)})));
  }
  openModal(G,body);
 }
 function interact(P){if(!mech)return;P(mech.position.x,mech.position.z-1.8,3,'Mod your cars at Nova Customs',()=>open())}
 const api={open,interact};G.garage=api;return api;
}
