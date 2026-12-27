import {hitMark,nextSpot,markSeconds,markReach,markTries,markSpread,markRange} from "./hitmark.mjs?v=1";
import { boards } from "./planks.mjs?v=3";
import { rubble } from "./rubble.mjs?v=4";
import { timberFactory } from "./timber.mjs?v=151";
import { masonryFactory, clayMap } from "./masonry.mjs?v=151";
import { scrapFactory, scrapMap } from "./scrap.mjs?v=151";
import { wearable, dress, newWear, addMark, spread } from "./wear.mjs?v=1";
import * as T from "/vendor/three/three.module.min.js";

import { edge } from "./island.mjs?v=145";

const V = T.Vector3,
  W = 4,
  H = 3.05,
  HALF = W / 2;
// Wall IDs run left to right from the bottom row (0,1,2) to the top (6,7,8).
const wallCuts = new Set([
  "", "3", "4", "5", "35",           // windows
  "03", "14", "25", "035", "235",   // doors, optionally with a window
  "013", "125", "0134", "1245",      // corner openings
  "367", "578", "345678", "678",     // upper corners and low walls
  "013467", "124578",       // side columns
]);
export function validEdit(type, tiles) {
  const ids = [...tiles];
  if (ids.some(i => !Number.isInteger(i) || i < 0 || i >= (type === 0 ? 9 : 4))) return false;
  if (type === 0) return wallCuts.has(ids.sort().join(""));
  if (ids.length === 4) return false;
  if (type === 3) return true;
  const adjacent = (a,b) => (a ^ b) === 1 || (a ^ b) === 2;
  if (type === 1) return ids.length !== 2 || adjacent(...ids);
  return type === 2 && ids.every((v,i) => !i || adjacent(v,ids[i-1]));
}
// A quick swipe can miss the last square of a wall shape. Add it when exactly
// one square makes the selection valid, rather than throwing the edit away.
export function completeEdit(type, tiles) {
  if (validEdit(type, tiles) || type !== 0 || tiles.size < 3) return tiles;
  const fits = [];
  for (let i = 0; i < 9; i++) if (!tiles.has(i) && validEdit(0, new Set([...tiles, i]))) fits.push(i);
  return fits.length === 1 ? new Set([...tiles, fits[0]]) : tiles;
}
const names = ["Wall", "Floor", "Ramp", "Cone"];
// A material is true for wood, false for brick or "metal". Walls are a little
// tougher than the rest. Better materials end stronger but take longer: a new
// piece starts weak and hardens while it is being built.
const grade = stuff => stuff === "metal" ? 2 : stuff ? 0 : 1;
const stuffOf = p => p.metal ? "metal" : p.wood;
const strength = (type, stuff) => [150, 300, 500][grade(stuff)] - (type ? [10, 20, 30][grade(stuff)] : 0);
const fresh = (type, stuff) => Math.round(strength(type, stuff) * [.6, .33, .22][grade(stuff)]);
const buildSeconds = stuff => [4, 11, 20][grade(stuff)];
// Coordinates are in wall space. Mirroring x preserves the same clearance
// curve on either hand. Upper cuts narrow upwards, lower cuts flare out.
const cuts = new Map();
for (const [left,right,upper] of [["013","125",false],["367","578",true]]) {
  for(const [id,side] of [[left,-1],[right,1]]) {
    // Leave a slim jamb at the foot of the opening, wide enough for
    // the first support socket at 1/12 of the wall.
    const narrow = upper ? .045 : .09;
    const widthAt = y => W * Math.min(1, narrow + (upper ? 1-y/H : y/H));
    const bend = H * (upper ? narrow : 1-narrow);
    const points = [0,bend,H].map(y=>[side*(widthAt(y)-HALF),y]);
    points.push([-side*HALF,H],[-side*HALF,0]);
    const shape = new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
    const mesh = new T.ExtrudeGeometry(shape,{depth:.15,bevelEnabled:false});
    mesh.translate(0,0,-.075);
    const {position,uv}=mesh.attributes;
    for(let i=0;i<position.count;i++)
      uv.setXY(i,position.getX(i)/W+.5,position.getY(i)/H);
    cuts.set(id,{mesh,side,upper,widthAt});
  }
}
const cornerCut = mask => mask.size===3 ? cuts.get([...mask].sort().join("")) : null;
const { abs, round, min, max, PI, sin, cos } = Math;
const step = (i) => [round(sin((i * PI) / 2)), round(cos((i * PI) / 2))];
const cell = (x, z) => [round(x / W) * W, round((z + 6) / W) * W - 6];
const inside = (x, z, p) =>
  abs(x - p.x) <= HALF + 0.001 && abs(z - p.z) <= HALF + 0.001;
const key = (p) => [p.type, p.x, p.y, p.z].join("/");
const tile = (p, x, z) => (x >= p.x ? 1 : 0) + (z >= p.z ? 2 : 0);
// A roof is a fan of four triangles. Editing lifts individual corners.
const corners = [
  [-1, -1],
  [-1, 1],
  [1, 1],
  [1, -1],
];
const roofHeight = (mask, x, z) => {
  const u = abs(x),
    v = abs(z),
    corner = (x >= 0 ? 1 : 0) + (z >= 0 ? 2 : 0);
  const adjoining = corner ^ (u > v ? 2 : 1);
  return (
    H *
    ((1 - max(u, v)) * 0.5 +
      min(u, v) * Number(mask.has(corner)) +
      abs(u - v) *
        0.5 *
        (Number(mask.has(corner)) + Number(mask.has(adjoining))))
  );
};
const height = (p, x, z) => {
  if (p.type === 1) return p.mask.has(tile(p, x, z)) ? -Infinity : p.y;
  if (p.type === 3)
    return p.y + roofHeight(p.mask, (x - p.x) / HALF, (z - p.z) / HALF);
  if (p.lane && ((x-p.x)*p.dz-(z-p.z)*p.dx)*p.lane < 0) return -Infinity;
  return p.y + H * (0.5 + ((x - p.x) * p.dx + (z - p.z) * p.dz) / W);
};

function canvases(w, h, level = "#808080") {
  const make = fill => { const el = document.createElement("canvas"); el.width = w; el.height = h; const pen = el.getContext("2d"); pen.fillStyle = fill; pen.fillRect(0, 0, w, h); return pen; };
  return [make("#8d7a70"), make(level)];
}
function finish(pen, bump) {
  const map = new T.CanvasTexture(pen.canvas), relief = new T.CanvasTexture(bump.canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = relief.anisotropy = 4;
  return { map, relief };
}
function patch(pen, x, y, w, h, r) {
  pen.beginPath();
  pen.moveTo(x + r, y); pen.lineTo(x + w - r, y); pen.quadraticCurveTo(x + w, y, x + w, y + r); pen.lineTo(x + w, y + h - r); pen.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  pen.lineTo(x + r, y + h); pen.quadraticCurveTo(x, y + h, x, y + h - r); pen.lineTo(x, y + r); pen.quadraticCurveTo(x, y, x + r, y); pen.closePath();
}
// Steel plates: a bolted frame around pressed ribs.
// Twelve boards in a row. Each beam in timber.mjs wears one of them.
function plankMap() {
  const [pen, b] = canvases(1024, 1024, "#202020");
  let seed = 251;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  pen.fillStyle = "#5b3421"; pen.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 12; i++) {
    const x = (i * 1024) / 12, w = 1024 / 12 - 3;
    pen.fillStyle = ["#eccb93", "#e6bf83", "#f0d3a0", "#e2b778", "#c99659", "#b9834a", "#d2a267", "#bf8a50", "#7c583f", "#6b4a37", "#8a6a50", "#75523b"][i]; pen.fillRect(x, 0, w, 1024);
    b.fillStyle = "#b0b0b0"; b.fillRect(x, 0, w, 1024); b.fillStyle = "#e8e8e8"; b.fillRect(x + 7, 0, w - 14, 1024);
    const knotY = 170 + random() * 664, knotX = x + 26 + random() * 30;
    // Broad painted bands follow the board and bow around its knot.
    for (let j = 0; j < 15; j++) {
      const u = x + 8 + random() * (w - 16), start = random() * 1240 - 210, len = 190 + random() * 520, wide = 2.5 + random() * 6.5;
      for (const p of [pen, b]) {
        p.beginPath();
        for (let y = start; y < start + len; y += 14) p.lineTo(u + 3 * sin(y / 90 + i) + (u - knotX) * 1.1 * Math.exp(-(((y - knotY) / 62) ** 2 + ((u - knotX) / 20) ** 2)), y);
        p.lineCap = "round"; p.lineWidth = wide;
        p.strokeStyle = p === b ? "#7070707a" : j % 3 ? (i > 7 ? "#3f281d66" : "#9a5f3052") : i > 7 ? "#c9a78252" : "#fff0c870"; p.stroke();
      }
    }
    for (const [r, h, tone] of (i > 7 ? [[13, 27, "#4c3326"], [9, 19, "#8b6a52"], [5, 11, "#38241b"]] : [[13, 27, "#b27a42"], [9, 19, "#d8a666"], [5, 11, "#7c4c2b"]])) { pen.fillStyle = tone; pen.beginPath(); pen.ellipse(knotX, knotY, r, h, 0, 0, 2 * PI); pen.fill(); }
    pen.fillStyle = "#6b3a1d8c"; pen.fillRect(x + w - 8, 0, 8, 1024); pen.fillStyle = i > 7 ? "#c4a07c90" : "#fff6dccc"; pen.fillRect(x, 0, 6, 1024);
    for (const [cx, cy] of [[x + 20, 34], [x + w - 21, 60], [x + 20, 984], [x + w - 21, 958]]) {
      pen.fillStyle = "#553420"; pen.beginPath(); pen.arc(cx, cy + 2, 7, 0, 2 * PI); pen.fill(); pen.fillStyle = "#b9c0c9"; pen.beginPath(); pen.arc(cx, cy, 5, 0, 2 * PI); pen.fill();
    }
  }
  return finish(pen, b);
}

// All surfaces use the same world grid for their geometry and collision.
export function builder(scene, runner, hud, onPlace) {
  const pieces = new Map(),
    history = [],
    ray = new T.Raycaster(),
    pointer = new T.Vector2();
  const box = new T.BoxGeometry(),
    { map: brick, relief: brickRelief } = clayMap(), { map: scrap, relief: scrapRelief } = scrapMap(), { map: planks, relief: plankRelief } = plankMap();
  const clay = new T.MeshStandardMaterial({ map: brick, bumpMap: brickRelief, bumpScale: 1.4, roughness: 0.9 });
  const tin = new T.MeshStandardMaterial({ map: scrap, bumpMap: scrapRelief, bumpScale: 1.6, roughness: .62, metalness: .1, vertexColors: true });
  let timber = true;
  const wood = new T.MeshStandardMaterial({ map: planks, bumpMap: plankRelief, bumpScale: 1.6, roughness: 0.86 });
  const roofs = new Map();
  const surfaceOf = p => p.wood ? wood : p.metal ? tin : clay;
  function roof(mask) {
    const k = [...mask].sort().join("");
    if (roofs.has(k)) return roofs.get(k);
    const geometry = new T.BufferGeometry(),
      pos = [],
      uv = [];
    for (let i = 0; i < 4; i++) {
      for (const [x, z] of [[0, 0], corners[i], corners[(i + 1) % 4]]) {
        pos.push(x * HALF, roofHeight(mask, x, z), z * HALF);
        uv.push(0.5 + x * 0.5, 0.5 + z * 0.5);
      }
    }
    geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
    roofs.set(k, geometry);
    return geometry;
  }
  const timberShape=timberFactory(W,H,corners,roofHeight,cornerCut), brickShape=masonryFactory(W,H,corners,roofHeight,cornerCut), tinShape=scrapFactory(W,H,corners,roofHeight,cornerCut);
  const shapeOf=p=>(p.wood?timberShape:p.metal?tinShape:brickShape)(p.type,p.mask);
  // Picking uses the actual openings but ignores the spaces between
  // decorative studs. Keep the collision surfaces out of the render list.
  const solid=new T.MeshBasicMaterial({side:T.DoubleSide});
  function framedPiece(p,material){
    const mesh=new T.Mesh(shapeOf(p),material);
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.raycast=()=>{};
    const collision=new T.Group();
    collision.visible=false;
    mesh.add(collision);
    if(p.type===0){
      const cut=cornerCut(p.mask);
      if(cut) collision.add(new T.Mesh(cut.mesh,solid));
      else if(!p.mask.size) add(collision,solid,0,H/2,0,W,H,.15);
      else for(let i=0;i<9;i++) if(!p.mask.has(i))
        add(collision,solid,(i%3-1)*W/3,(Math.floor(i/3)+.5)*H/3,0,W/3,H/3,.15);
    }else if(p.type===1){
      for(let i=0;i<4;i++) if(!p.mask.has(i))
        add(collision,solid,(i%2)*2-1,-.045,(i>>1)*2-1,2,.12,2);
    }else if(p.type===2){
      add(collision,solid,0,H/2-.075,0,W,.14,Math.hypot(H,W)).rotation.x=-Math.atan2(H,W);
    }else collision.add(new T.Mesh(roof(p.mask),solid));
    return mesh;
  }
  function assembleDeck(material,progress,out) {
    material.customProgramCacheKey=()=>"nova-timber-3";
    material.onBeforeCompile = shader => {
      shader.uniforms.buildTime=progress;
      shader.uniforms.boardOut=out;
      shader.vertexShader="attribute float boardPhase; uniform float buildTime; uniform vec3 boardOut; varying float fitted;\n"+
        shader.vertexShader.replace("#include <begin_vertex>",`
          #include <begin_vertex>
          float t=smoothstep(0.,1.,(buildTime-boardPhase*.70)/.30);
          fitted=smoothstep(.06,.86,t);
          float wave=sin(t*3.14159);
          // The middle of a board bows further than its nailed ends.
          float bow=wave*(.25+.75*sin(clamp(uv.y,0.,1.)*3.14159));
          transformed+=boardOut*bow*(.2+.16*sin(79.*boardPhase));
          transformed.y+=wave*.05;
          transformed.x+=wave*.06*sin(79.*boardPhase);`);
      shader.fragmentShader="varying float fitted;\n"+shader.fragmentShader.replace("#include <map_fragment>",`
        #include <map_fragment>
        float tone=dot(diffuseColor.rgb,vec3(.3,.55,.15));
        vec3 plan=vec3(.2,.25,.6)+tone*vec3(1.2,1.22,1.1);
        diffuseColor.rgb=mix(plan,diffuseColor.rgb,fitted)+vec3(.16,.15,.1)*sin(fitted*3.14159);
        diffuseColor.a=mix(.66,1.,fitted);`);
    };
    return material;
  }

  // Each finished surface has a twin that is open up to the player. Pieces
  // still going up and the edit grid always carry a plane, normally far away.
  const uncut=new T.Plane(new V(0,0,1),1e6), nearCut=uncut.clone(), editCut=uncut.clone(), opened=new Map();
  for(const material of [wood,clay,tin]){
    const twin=material.clone();
    twin.clippingPlanes=[nearCut];
    twin.side=T.DoubleSide;twin.shadowSide=T.BackSide;
    opened.set(material,twin);
  }
  // The way a piece bulges while its boards settle, in its own space.
  const facing=(p,out)=>p.type===0?out.set(0,0,1):p.type===2?out.set(0,W,-H).normalize():out.set(0,1,0);
  // Hand finished materials to the next piece. Throwing one away would also
  // discard its shader, and the next placement would freeze to rebuild it.
  const pools=new Map(), formingPieces=new Set();
  const poolOf=surface=>{if(!pools.has(surface))pools.set(surface,[]);return pools.get(surface)};
  function releaseAssembly(p){
    const m=p.forming;
    if(!m) return;
    formingPieces.delete(p);
    p.forming=null;
    const pool=poolOf(p.surface);
    if(pool.length<24) pool.push(m);
    else m.dispose();
  }
  const woodSeconds=2.1;
  function assembling(p, duration = woodSeconds, from = 0) {
    formingPieces.add(p);
    p.started = runner.t;
    p.duration = duration;
    p.from=from;
    const pool=poolOf(p.surface);
    if(pool.length){
      const cached=pool.pop();
      p.progress=cached.progress;
      facing(p,cached.boardsOut.value);
      cached.clippingPlanes[0].copy(uncut);
      p.progress.value=p.from;
      dress(cached,p.wear);
      return cached;
    }
    const material = p.surface.clone();
    material.transparent = true;
    material.depthWrite = true;
    material.forceSinglePass = true;
    material.clippingPlanes = [uncut.clone()];
    p.progress = material.progress = { value: p.from };
    material.boardsOut={value:facing(p,new V())};
    wearable(assembleDeck(material,p.progress,material.boardsOut),stuffName(p));
    dress(material,p.wear);
    return material;
  }
  // --- damage you can see -----------------------------------------------------
  // A piece that was hit gets its own copy of the surface with the marks on it.
  const wearing=new Set(), wornPieces=new Set(), wornPools=new Map();
  function wornMaterial(surface,stuff){
    const pool=wornPools.get(surface);
    if(pool?.length) return pool.pop();
    const m=surface.clone();
    m.side=T.DoubleSide;m.shadowSide=T.BackSide;
    m.clippingPlanes=[uncut.clone()];
    m.customProgramCacheKey=()=>"nova-wear-1";
    return wearable(m,stuff);
  }
  function releaseWorn(p){
    wearing.delete(p);
    const m=p.worn;
    if(!m) return;
    wornPieces.delete(p);
    p.worn=null;dress(m,null);m.clippingPlanes[0].copy(uncut);
    if(!wornPools.has(p.surface)) wornPools.set(p.surface,[]);
    const pool=wornPools.get(p.surface);
    if(pool.length<24) pool.push(m); else m.dispose();
  }
  // Somewhere on the piece, for hits that only say how hard they were.
  const anySpot=p=>{
    for(let i=0;;i++){
      const u=.12+.76*Math.random(), v=.12+.76*Math.random(), n=p.type===0?3:2;
      if(i<12 && p.type!==2 && p.mask.has(Math.floor(u*n)+n*Math.floor(v*n))) continue;
      const x=W*(u-.5), z=W*(v-.5);
      if(p.type===0) return new V(x,H*v,0);
      return new V(x,p.type===1?0:p.type===2?H*v:H/2*(1-max(abs(x),abs(z))/HALF),z);
    }
  };
  // at is in the piece's own space, dealt is what the hit took.
  function scar(p,at,dealt,quiet=false){
    const base=max(1,p.maxHp-(p.toGain||0)), harm=1-p.hp/base;
    p.wear??=newWear();
    const was=p.wear.harm;
    addMark(p.wear,at,min(1,dealt/base),harm);
    if(quiet) spread(p.wear,9);
    if(!p.worn){
      p.worn=wornMaterial(p.surface,stuffName(p));
      wornPieces.add(p);
      const twin=opened.get(p.surface);
      p.root.traverse(m=>{if(m.material===p.surface || m.material===twin) m.material=p.worn});
    }
    wearing.add(p);
    for(const m of [p.worn,p.forming]) if(m) dress(m,p.wear);
    // At a third and two thirds gone, whole parts come off.
    if(quiet || ![.34,.67].some(k=>was<k && p.wear.harm>=k)) return;
    if(view && Math.hypot(view.position.x-p.x,view.position.z-p.z)>70) return;
    const point=p.root.localToWorld(at.clone()), away=new V();
    if(p.type===0) away.set(p.dx,0,p.dz); else away.set(0,1,0);
    if(away.x*(runner.pos.x-point.x)+away.z*(runner.pos.z-point.z)<0) away.negate();
    const spots=partsOf(p).sort((a,b)=>a.at.distanceToSquared(point)-b.at.distanceToSquared(point)).slice(0,3);
    ruins.burst(stuffName(p),spots,{ground:landing(p),light:true,blow:{point,dir:away}});
  }
  let wornAt=0;
  function wearAll(){
    const dt=max(0,min(.1,runner.t-wornAt));
    wornAt=runner.t;
    for(const p of wearing){
      const more=spread(p.wear,dt);
      for(const m of [p.worn,p.forming]) if(m) m.wear.harm.value=p.wear.shown;
      if(!more) wearing.delete(p);
    }
  }
  const trim = new T.MeshStandardMaterial({ color: 0xd6a570 });
  const grid = new T.MeshBasicMaterial({
    color: 0x398ffc,
    transparent: true,
    opacity: 0.33,
    depthWrite: false,
  });
  // World-space guide lines stay the same size on every build type.
  grid.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 guidePos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nguidePos=(modelMatrix*vec4(position,1.)).xyz;",
      );
    shader.fragmentShader =
      "varying vec3 guidePos;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
      vec3 n=abs(normalize(cross(dFdx(guidePos),dFdy(guidePos))));
      bool vertical=n.y<.05;
      float row = vertical ? (guidePos.x+guidePos.z)*3. : (n.x>n.z ? guidePos.x : guidePos.z)*3.5;
      float offset = vertical ? guidePos.y/3.05 : (n.x>n.z ? guidePos.z : guidePos.x)/4.;
      float aa = clamp(fwidth(row),.002,.15);
      float edge = abs(fract(row)-.5);
      float board = 1.-smoothstep(.36-aa,.36+aa,edge);
      float lip = 1.-smoothstep(.012,.034+aa,abs(edge-.32));
      float brace = 1.-smoothstep(.022,.033+fwidth(offset),abs(fract(offset-.055*row)-.5));
      float ink=max(lip,brace);
      vec3 line=diffuseColor.r>diffuseColor.b ? vec3(1.,.27,.25) : vec3(.58,.88,1.);
      diffuseColor.rgb=mix(diffuseColor.rgb,line,.28*board+.68*ink);
      diffuseColor.a=(.12+.26*board+.34*ink)*smoothstep(.32,1.9,length(cameraPosition-guidePos));`,
      );
  };
  const roofGrid=grid.clone();
  roofGrid.side=T.DoubleSide;
  roofGrid.forceSinglePass=true;
  roofGrid.onBeforeCompile=grid.onBeforeCompile;
  const outline = new T.MeshBasicMaterial({
    color: 0xbbf4ff,
    transparent: true,
    opacity: 0.87,
    depthWrite: false,
  });
  const editBlue = new T.MeshBasicMaterial({
    color: 0x0d97ee,
    transparent: true,
    opacity: 0.84,
  });
  const cut = new T.MeshBasicMaterial({
    color: 0x8b8370,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  // Paint the border on each face so depth sorting can never hide it
  // behind an adjacent transparent tile, including overhead floor edits.
  function editShader(shader) {
    shader.vertexShader =
      "varying vec2 panelUv;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\npanelUv=uv;",
      );
    shader.fragmentShader =
      "varying vec2 panelUv;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
       vec2 d=abs(panelUv-.5);
       float edge=max(d.x,d.y);
       float aa=max(fwidth(edge),.001);
       float rim=smoothstep(.484-aa,.484,edge);
       float alpha=1.-smoothstep(.492,.492+aa,edge);
       #ifdef CUT_TILE
         float diagonal=abs(d.x-d.y);
         float width=max(fwidth(d.x-d.y),.002);
         rim=max(rim,1.-smoothstep(.003,.003+width,diagonal));
       #endif
       diffuseColor=mix(diffuseColor,vec4(1.),rim*.95);
       diffuseColor.a*=alpha;
       if(diffuseColor.a<.01) discard;`,
      );
  }
  cut.defines={...cut.defines,CUT_TILE:1};
  const hoverBlue = editBlue.clone(),
    hoverCut = cut.clone();
  hoverCut.defines=cut.defines;
  hoverBlue.color.setHex(0x36ceff);
  hoverCut.color.setHex(0xa59c84);
  for (const m of [editBlue, cut, hoverBlue, hoverCut])
    m.onBeforeCompile = editShader;
  const preview = new T.Group();
  scene.add(preview);
  let version = 0,
    active = false,
    type = 0,
    rotation = 0,
    editing = null,
    selection = new Set(),
    last = "",
    lastPlace = -Infinity,
    cutting = null;
  const hint = hud.querySelector("output");
  const buttons = [...hud.querySelectorAll("[data-type]")];
  const add = (root, material, x, y, z, w, h, d) => {
    const m = new T.Mesh(box, material);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.castShadow = m.receiveShadow = material === trim;
    root.add(m);
    return m;
  };
  // The direction is relative to the unmodified stair, even during a drag.
  const pads = [7,5,1,3], deckY = .085;
  const arrow = new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide});
  const veil = new T.MeshBasicMaterial({color:0xc3defa,transparent:true,opacity:.24,
    side:T.DoubleSide,depthWrite:false});
  const sheet = new T.PlaneGeometry(W, Math.hypot(H,W));
  const guide = new T.Mesh(sheet,veil);
  guide.position.y = H/2;
  guide.rotation.order = "YXZ";
  guide.rotation.x = -PI/2-Math.atan2(H,W);
  guide.renderOrder = 3;
  const unused = editBlue.clone();
  unused.color.setHex(0x79767a);
  unused.opacity=.94;
  unused.onBeforeCompile=editShader;
  for(const m of [editBlue,cut,hoverBlue,hoverCut,unused,arrow,veil]) m.clippingPlanes=[editCut];
  let lane=0, directionIndex=0;
  function showStair(turn,side){
    lane=side;
    directionIndex=turn;
    const [dx,dz]=step(turn);
    guide.rotation.y=turn*PI/2;
    guide.scale.x=lane ? .5 : 1;
    guide.position.set(lane*dz*W/4,H/2,-lane*dx*W/4);
    for(let i=0;i<9;i++) paintMaterial(i);
  }
  function stairGrid(root,p) {
    const turn = resetRamp ? (p.originalDir-p.dir+4)%4 : 0;
    guide.rotation.y = turn*PI/2;
    root.add(guide);
    for(let id=0;id<9;id++){
      if(id===4) continue;
      const x=(id%3-1)*W/3,z=(Math.floor(id/3)-1)*W/3;
      const dir=pads.indexOf(id);
      const pad=add(root,dir===turn?hoverBlue:editBlue,x,deckY-.025,z,W/3-.034,.05,W/3-.034);
      pad.userData.tile=id;
      if(dir<0) continue;
      const icon=new T.Group();
      icon.position.set(x,deckY+.012,z);
      icon.rotation.y=dir*PI/2;
      for(const sign of [-1,1])
        add(icon,arrow,sign*.207,0,0,.57,.012,.115).rotation.y=sign*.68;
      root.add(icon);
    }
    showStair(turn,resetRamp?0:p.lane||0);
  }
  function draw(p, root, ghost = false, edit = false) {
    root.clear();
    root.position.set(p.x, p.y, p.z);
    root.rotation.y = p.type === 1 || p.type === 3 ? 0 : (p.dir * PI) / 2;
    const material = ghost ? grid : p.forming || p.worn || p.surface,
      edge = ghost ? outline : trim;
    const panel = (id, x, y, z, w, h, d) => {
      if (!edit && p.mask.has(id)) return;
      const part = add(
        root,
        edit ? (selection.has(id) ? cut : editBlue) : material,
        x,
        y,
        z,
        w,
        h,
        d,
      );
      if (edit) {
        part.userData.tile = id;
        part.renderOrder=4;
      }
    };
    if(!edit && !ghost) {
      root.add(framedPiece(p,material));
    } else if (p.type === 0) {
      const corner = cornerCut(p.mask);
      if (!edit && corner) {
        const lintel = new T.Mesh(corner.mesh, material);
        lintel.castShadow = lintel.receiveShadow = true;
        root.add(lintel);
      } else if (!edit && !p.mask.size) {
        const face = add(root, material, 0, H / 2, 0, W, H, 0.135);
        face.castShadow = face.receiveShadow = !ghost;
      } else
        for (let i = 0; i < 9; i++) {
          const x = (((i % 3) - 1) * W) / 3,
            y = ((Math.floor(i / 3) + 0.5) * H) / 3;
          panel(i, x, y, 0, W / 3, H / 3, 0.135);
        }
      if (ghost) {
        for (let i = 0; i <= 3; i++) {
          if (ghost && i !== 0 && i !== 3) continue;
          add(root, outline, -HALF + (i * W) / 3, H / 2, 0, 0.02, H, 0.15);
          add(root, outline, 0, (i * H) / 3, 0, W, 0.02, 0.15);
        }
      }
    } else if (p.type === 1 || (p.type === 3 && edit)) {
      for (let i = 0; i < 4; i++)
        panel(i, (i % 2) * 2 - 1, -0.045, (i >> 1) * 2 - 1, 2, 0.12, 2);
      if(edit && p.type===3){
        const roofGuide=new T.Mesh(roof(selection),veil);
        roofGuide.name="cone-preview";
        roofGuide.renderOrder=2;
        root.add(roofGuide);
      }
      if (ghost)
        for (const v of [-2, 0, 2]) {
          add(root, outline, v, 0.025, 0, 0.022, 0.02, W);
          add(root, outline, 0, 0.025, v, W, 0.02, 0.022);
        }
    } else if (p.type === 2) {
      const angle = -Math.atan2(H, W),
        len = Math.hypot(H, W);
      if (edit) {
        stairGrid(root,p);
        root.updateMatrixWorld(true);
        return;
      }
            add(
        root,
        material,
        0,
        H / 2 - 0.075,
        0,
        W,
        0.14,
        len,
      ).rotation.x = angle;
      for (const x of [-1.96, 1.96])
        add(root, edge, x, H / 2, 0, 0.09, 0.115, len).rotation.x = angle;
    } else {
      const cap = new T.Mesh(roof(p.mask), ghost ? roofGrid : material);
      cap.castShadow = cap.receiveShadow = !ghost;
      root.add(cap);
      for (const [x, z] of corners) {
        const end = new V(x * HALF, roofHeight(p.mask, x, z), z * HALF);
        const axis = end.clone().sub(new V(0, H / 2, 0));
        const seam = add(
          root,
          edge,
          end.x * 0.5,
          H / 4 + end.y * 0.5 + 0.012,
          end.z * 0.5,
          0.057,
          0.065,
          axis.length(),
        );
        seam.quaternion.setFromUnitVectors(new V(0, 0, 1), axis.normalize());
      }
    }
    if(p.type===2 && p.lane && !ghost){
      for(const mesh of root.children){
        mesh.scale.x*=.5;
        mesh.position.x=mesh.position.x*.5+p.lane*W/4;
      }
    }
    for (const mesh of root.children) {
      if (p.forming) mesh.castShadow = false;
    }
    root.updateMatrixWorld(true);
  }
  // Intersect the horizontal sight line with the current cell. Near
  // diagonals the first edge depends on the player's position as well as yaw.
  let previousEdge = null, rampFace = null, recentCap = null;
  let queuedFloor=null;
  const floorReach=.85;
  // At the top of a cone jump the board may still intersect the torso.
  // Only assist a new placement below the head, never an existing ceiling.
  const coneReach = r => r.vy > 2 ? floorReach : r.bodyHeight-.035;
  function candidate(yaw, pitch = 0, shoulder = 0.365, jumpQueued=false) {
    const { x: px, z: pz } = runner.pos;
    const [cx, cz] = cell(px, pz);
    const sx = sin(yaw),
      sz = cos(yaw);
    const ox = T.MathUtils.clamp(
      px - cx - shoulder * sz,
      -HALF + 0.025,
      HALF - 0.025,
    );
    const oz = T.MathUtils.clamp(
      pz - cz + shoulder * sx,
      -HALF + 0.025,
      HALF - 0.025,
    );
    const tx = abs(sx) < 0.0001 ? Infinity : (Math.sign(sx) * HALF - ox) / sx;
    const tz = abs(sz) < 0.0001 ? Infinity : (Math.sign(sz) * HALF - oz) / sz;
    // A narrow dead band at the corner avoids flickering between two walls.
    let alongX = tx < tz;
    if (previousEdge?.x === cx && previousEdge.z === cz && abs(tx - tz) < 0.135)
      alongX = previousEdge.alongX;

    // A shoulder close to a wall can cross its plane even when looking
    // almost parallel to it. A quarter turn must select the new edge.
    if (abs(sx) > 2 * abs(sz)) alongX = true;
    if (abs(sz) > 2 * abs(sx)) alongX = false;
    // Only remember the wall actually chosen, never a floor/ramp probe.
    if (type === 0) previousEdge = { x: cx, z: cz, alongX };
    // Keep a ramp oriented through small reticle corrections near 45 degrees.
    const nearest = ((round(yaw / (PI / 2)) % 4) + 4) % 4;
    const cardinal = type===2 && rampFace!==null &&
      cos(yaw-rampFace*PI/2)>cos(PI/4+.055) ? rampFace : nearest;
    if(type===2) rampFace=cardinal;
    // Only walls use the closest edge. Stairs need to extend along the
    // same axis that they climb, even when the camera hugs a side wall.
    if (type !== 0) alongX = cardinal % 2 === 1;
    const facing = alongX ? (sx > 0 ? 1 : 3) : sz > 0 ? 0 : 2;
    const dir = (cardinal + rotation) % 4;
    const [fx, fz] = step(facing),
      [dx, dz] = step(dir);
    const distance = alongX ? tx : tz;
    const launch = !runner.grounded && runner.takeoff;
    let support = launch ? launch.platform : runner.platform;
    if (
      !launch &&
      support?.type === 2 &&
      (support.x !== cx || support.z !== cz)
    ) {
      support =
        pieces.get(
          key({ type: 2, x: cx, z: cz, y: round(runner.ground / H) * H }),
        ) ?? support;
    }
    const base = launch ? min(launch.y, runner.pos.y + 0.2) : runner.ground;
    let level = max(0, round(base / H - (terrain && !support ? uphillBias : 0)));
    const onRamp =
      support?.type === 2 &&
      support.x === cx &&
      support.z === cz &&
      base >= support.y - 0.01;
    const uphill = onRamp && fx * support.dx + fz * support.dz > 0;
    if (onRamp) {
      const rising =
        base - support.y > H * 0.46 ||
        (launch && runner.pos.y > support.y + H * 0.72);
      level = round(support.y / H) + (uphill || rising ? 1 : 0);
    }
    const aimHeight =
      1.48 - 0.26 * runner.duck - Math.tan(pitch) * max(1.9, distance);
    const overhead = type !== 2 && aimHeight > H - 0.19;
    // Look up from a stair to cap its high edge. Once the player's head
    // passes that edge, follow the next stair if the run continues.
    const cap = onRamp && (type === 1 || type === 3) && pitch < -.28;
    const lip = cap ? round(support.y/H)+1 : 0;
    const aboveLip = cap && runner.pos.y + runner.bodyHeight + .105 > lip*H;
    const nextRamp = aboveLip && uphill && pieces.get(key({
      type:2,x:cx+fx*W,y:lip*H,z:cz+fz*W
    }));
    // A cone's peak is only half a storey. Rounding the launch height
    // picks the occupied floor below for almost every point on the slope.
    const coneJump = type===1 && (launch || jumpQueued) && !overhead &&
      support?.type===3 && support.x===cx && support.z===cz &&
      pieces.get(key(support))===support && (jumpQueued || runner.vy>0 ||
        runner.pos.y >= support.y+H-coneReach(runner));
    const y = coneJump ? (round(support.y/H)+1)*H : cap ? (lip + (nextRamp ? 1 : 0))*H :
      (level + (overhead && !onRamp ? 1 : 0)) * H;
    const atFeet = { x: cx, y, z: cz };
    const jumping = launch && !overhead && runner.pos.y >= y - 0.85;
    const turning = onRamp && cardinal !== support.dir;
    const floorHere = pieces.has(key({ ...atFeet, type: 1 }));
    const wallAhead = pieces.get(
      key({ type: 0, x: cx + fx * HALF, y, z: cz + fz * HALF }),
    );
    // Keep ordinary stair runs extending forward. A jump-turn, a freshly
    // placed floor or a wall in front instead anchors the stair underfoot.
    const here = coneJump || (cap ? (!aboveLip || !uphill) :
      (type === 3 && !onRamp && aimHeight < -.035) ||
      (type === 1 &&
        ((aimHeight < -0.035 && !onRamp) ||
          (jumping && (turning || wallAhead || pitch > 0.12 || !onRamp)))) ||
      (type === 2 &&
        jumping &&
        (turning ||
          floorHere ||
          wallAhead ||
          pitch > 0.48 ||
          (!support && pitch >= 0)) &&
        !(onRamp && support.y === y) &&
        !pieces.has(key({ ...atFeet, type: 3 }))) ||
      ((type === 1 || type === 3) && overhead && pitch < -0.64));
    const offset = type === 0 ? HALF : here ? 0 : W;
    const x = cx + fx * offset,
      z = cz + fz * offset;
    const p = {
      x,
      y,
      z,
      type,
      slope: H / W,
      dir: type === 0 ? facing : dir,
      dx: type === 0 ? fx : dx,
      dz: type === 0 ? fz : dz,
      mask: new Set(),
    };
    // A floor + cone chord can span the instant the runner crosses the
    // lip threshold. Keep both on one socket unless the aim has turned.
    if(cap && recentCap && recentCap.support===support &&
        runner.t-recentCap.piece.born<.16 && recentCap.piece.type!==type &&
        cos(yaw-recentCap.yaw)>.94 && abs(pitch-recentCap.pitch)<.22 &&
        pieces.get(key(recentCap.piece))===recentCap.piece){
      const prior=recentCap.piece;
      if(!pieces.has(key({...prior,type})) &&
         !(type===3 && pieces.has(key({...prior,type:2})))){
        p.x=prior.x;
        p.y=prior.y;
        p.z=prior.z;
      }
    }
    if(coneJump) p.jumpBase=support;
    // Looking out of a window or a door, build in the space behind it.
    let through = false;
    if (wallAhead?.mask.size && wallAhead.breakAt === undefined && !cap && !coneJump && distance <= min(tx, tz) + .001) {
      const edgeX = cx + ox + sx * distance, edgeZ = cz + oz + sz * distance;
      const col = HALF + (edgeX - wallAhead.x) * wallAhead.dz - (edgeZ - wallAhead.z) * wallAhead.dx;
      const at = runner.pos.y - y + 1.245 - .26 * runner.duck - Math.tan(pitch) * distance;
      through = at > .02 && at < H - .02 && wallGap(wallAhead, col, at - .01, at + .01) > 0;
      if (through && type === 0) {
        // Cross the next cell along the same sight line to its first edge.
        const nx = cx + fx * W, nz = cz + fz * W;
        const rx = abs(sx) < .0001 ? Infinity : (Math.sign(sx) * HALF - (edgeX - nx)) / sx;
        const rz = abs(sz) < .0001 ? Infinity : (Math.sign(sz) * HALF - (edgeZ - nz)) / sz;
        const side = rx < rz ? (sx > 0 ? 1 : 3) : sz > 0 ? 0 : 2, [gx, gz] = step(side);
        const beyond = { ...p, x: nx + gx * HALF, z: nz + gz * HALF, dir: side, dx: gx, dz: gz };
        // High up, a wall out there needs something to hold on to.
        if (y === 0 || anchor?.(beyond) || sockets(beyond).some(id => groundedJoints.has(id))) Object.assign(p, beyond);
      }
    }
    // Follow the crosshair through an opening to the socket below it.
    // Test the opening at the shoulder ray, not the player's feet.
    let belowEdit = false;
    if (level > 0 && pitch > .45 && !jumping && !onRamp && !coneJump && !jumpQueued) {
      const drop = Math.tan(pitch);
      const eye = runner.pos.y - y + 1.245 - .26 * runner.duck;
      const height = eye - drop * distance;
      const edgeX = cx + ox + sx * distance, edgeZ = cz + oz + sz * distance;
      const col = wallAhead && HALF + (edgeX - p.x) * wallAhead.dz - (edgeZ - p.z) * wallAhead.dx;
      const at = max(.02, height);
      const opening = wallAhead?.mask.size && at < H &&
        wallGap(wallAhead,col,at-.01,at+.01) > 0;
      const reach = eye / drop;
      const hitX = cx + ox + sx * reach, hitZ = cz + oz + sz * reach;
      const [floorX,floorZ] = cell(hitX,hitZ);
      const floor = pieces.get(key({type:1,x:floorX,y,z:floorZ}));
      const hole = floor?.mask.has(tile(floor,hitX,hitZ));
      const same = floorX===cx && floorZ===cz;
      const next = floorX===cx+fx*W && floorZ===cz+fz*W;
      const clearEdge = !wallAhead || opening;
      if (type===0) {
        belowEdit = (opening || (!wallAhead && hole)) && (height>=0 || !floor || hole);
      } else if ((same && hole) || (next && clearEdge && (hole || (!floor && opening)))) {
        belowEdit = true;
        p.x=floorX;
        p.z=floorZ;
      }
      if (belowEdit) {
        if (through && type === 0) Object.assign(p, { x: cx + fx * HALF, z: cz + fz * HALF, dir: facing, dx: fx, dz: fz });
        p.y=(level-1)*H;
      }
    }
    // At the top of a stair a cone goes over your own square when you stand
    // still, or when the square ahead has no room for one.
    if (type === 3 && onRamp && !here && !through && !belowEdit) {
      const full = (q) => pieces.has(key(q)) || pieces.has(key({ ...q, type: 2 }));
      const own = { ...p, x: cx, y: (round(support.y / H) + 1) * H, z: cz };
      const still = cap && !nextRamp && runner.grounded && Math.hypot(runner.vel.x, runner.vel.z) < .6;
      if ((still || full(p)) && !full(own) && runner.pos.y > support.y + H * .3) Object.assign(p, { x: own.x, y: own.y, z: own.z, overMe: true });
    }
    const occupied = pieces.get(key(p));
    const liningUp =
      type === 2 &&
      uphill &&
      runner.grounded &&
      support.underfoot &&
      base < support.y + H * 0.5 &&
      runner.t - support.born < 0.4;
    // Only forward stairs cross this edge. Leave jump-turn stairs underfoot.
    let throughWall = false;
    if (type === 2 && !through && !belowEdit && !here && wallAhead && wallAhead.breakAt === undefined) {
      const col = HALF + (alongX ? (pz - cz) * -wallAhead.dx : (px - cx) * wallAhead.dz);
      const foot = runner.pos.y - wallAhead.y;
      throughWall = foot + .04 < H && foot + runner.bodyHeight > 0 &&
        wallGap(wallAhead, col, foot + .04, foot + runner.bodyHeight) < .23;
    }
    const blocked =
      throughWall ||
      liningUp ||
      occupied ||
      ((type === 3 || type === 2) && pieces.has(key({ ...p, type: 5 - type })));
    p.reason = blocked
      ? occupied || liningUp
        ? "Already placed"
        : "Space occupied"
      : abs(p.x) > (runner.limit ?? edge) - HALF || abs(p.z) > (runner.limit ?? edge) - HALF
        ? "Outside baseplate"
        : forbid?.(p) || "";
    return p;
  }
  let broadcast=()=>{};
  // Every piece remembers who built it. Only they and their team may edit it.
  let owner={id:()=>"me",mate:()=>false};
  const editable=p=>p.by===owner.id()||!!owner.mate(p.by);
  function place(yaw, pitch, shoulder, jumpQueued=false) {
    if (!active || editing) return;
    const p = candidate(yaw, pitch, shoulder, jumpQueued);
    queuedFloor=null;
    if (p.reason) return;
    const reach=p.jumpBase ? coneReach(runner) : floorReach;
    if(p.jumpBase && (runner.grounded || p.y-runner.pos.y>reach)){
      queuedFloor={base:p.jumpBase,yaw,pitch,shoulder,expires:runner.t+.4};
      return;
    }
    delete p.jumpBase;
    const { overMe } = p; delete p.overMe;
    // Battle royale charges for each piece and may switch the material.
    if (pay) { const choice = pay(timber); if (choice === null) return; timber = choice; }
    const root = new T.Group();
    p.wood = timber === true;
    p.metal = timber === "metal";
    p.surface = surfaceOf(p);
    p.forming = assembling(p);
    p.maxHp = strength(p.type, stuffOf(p));
    p.hp = fresh(p.type, stuffOf(p));
    harden(p, p.maxHp - p.hp);
    p.originalDir = p.dir;
    p.by = owner.id();
    version++;
    draw(p, root);
    scene.add(root);
    p.root = root;
    p.born = runner.t;
    pieces.set(key(p), p);indexPiece(p);
    registerSupport(p);
    broadcast(p);
    recentCap=(type===1 || type===3) && pitch<-.28 && runner.platform?.type===2
      ? {piece:p,support:runner.platform,yaw,pitch} : null;
    // A newly built surface can intersect the player's legs. Catch the
    // jump on top of it, but never pull a player through an overhead floor.
    if (
      !runner.grounded &&
      (p.type === 1 || p.type === 2) &&
      inside(runner.pos.x, runner.pos.z, p)
    ) {
      p.underfoot = true;
      const surface = height(p, runner.pos.x, runner.pos.z);
      const rise = surface - runner.pos.y;
      if (rise > 0 && rise <= (p.type === 2 ? 2.55 : reach))
        runner.catchSurface = p;
    }
    // Ride up onto a cone built around your head instead of getting pinned.
    if (overMe && runner.grounded) {
      const rise = height(p, runner.pos.x, runner.pos.z) - runner.pos.y;
      if (rise > 0 && rise < runner.bodyHeight + .3) { runner.grounded = false; runner.vy = 0; runner.catchSurface = p; }
    }
    history.push({ p });
    scatter(p,"build");
    lastPlace = runner.t;
    last = "";
    onPlace("place", stuffName(p));
  }
  function resume(p){
    const left=woodSeconds-(runner.t-p.born);
    return left>.3 ? assembling(p,left,1-left/woodSeconds) : null;
  }
  // Boards swoop onto a new piece and spring off the tiles you cut away.
  const loose=boards(scene), boardAt=new V(), boardOut=new V(), boardAlong=new V();
  function scatter(p,kind,tiles){
    const spots=tiles ?? Array.from({length:6},(_,i)=>i), n=p.type===0?3:2, stuff=p.metal?"metal":p.wood?"wood":"brick";
    const turned=p.type===2?(p.dir*PI)/2:0;
    for(const id of spots) for(let j=0;j<(tiles?(n===3?2:3):1);j++){
      const u=tiles?((id%n)+.25+.5*Math.random())/n:.12+.76*Math.random(), v=tiles?(Math.floor(id/n)+.2+.6*Math.random())/n:.12+.76*Math.random();
      if(p.type===0){
        boardAt.set(p.x+W*(u-.5)*p.dz,p.y+v*H,p.z-W*(u-.5)*p.dx);
        // Toward whoever is building, so the boards fly past the camera.
        const near=(runner.pos.x-p.x)*p.dx+(runner.pos.z-p.z)*p.dz<0?-1:1;
        boardOut.set(p.dx*near,0,p.dz*near);boardAlong.set(j%2?p.dz:0,j%2?.25:1,j%2?-p.dx:0).normalize();
      }else{
        const x=W*(u-.5),z=W*(v-.5);
        boardAt.set(p.x+x,p.y+(p.type===1?0:H/2),p.z+z);
        if(p.type===2)boardAt.y=p.y+H*T.MathUtils.clamp((x*p.dx+z*p.dz)/W+.5,0,1);
        else if(p.type===3)boardAt.y=p.y+H/2*(1-max(abs(x),abs(z))/HALF);
        boardOut.set(0,runner.pos.y+1>boardAt.y?1:-1,0);
        boardAlong.set(j%2?0:1,0,j%2?1:0).applyAxisAngle(up1,turned);
      }
      loose.add(kind,boardAt,boardOut,boardAlong,.7+.75*Math.random(),stuff,runner.t,kind==="build"?.03*j+.05*Math.random():0);
    }
  }
  const up1=new V(0,1,0);
  function undo() {
    queuedFloor=null;
    if (editing) {
      selection.clear();
      resetRamp = editing.type === 2;
      stroke = null;
      cutting = null;
      hovered = null;
      draw(editing, editing.root, false, true);
      return;
    }
    const entry = history.pop();
    if (!entry) return;
    const { p, before } = entry;
    if (before) {
      p.joints = null;
      p.mask = before.mask;
      p.dir = before.dir;
      p.lane = before.lane;
      [p.dx, p.dz] = step(p.dir);
      draw(p, p.root);
      broadcast(p);
      version++;
      last = "";
      return;
    }
    releaseAssembly(p);releaseWorn(p);
    version++;
    scene.remove(p.root);
    pieces.delete(key(p));unindexPiece(p);
    broadcast(p,true);
    last = "";
  }
  function finishEdit(save) {
    if (!editing) return;
    if (save) selection = completeEdit(editing.type, selection);
    if (save && validEdit(editing.type, selection)) {
      const before = { mask: editing.mask, dir: editing.dir, lane: editing.lane||0 };
      if (editing.type === 2 && resetRamp && !selection.size) {
        editing.lane=0;
        editing.dir = editing.originalDir;
        [editing.dx, editing.dz] = step(editing.dir);
      } else if (editing.type === 2 && selection.size) {
        editing.lane=lane;
        const [turn] = selection;
        editing.dir = (editing.dir + turn) % 4;
        [editing.dx, editing.dz] = step(editing.dir);
      } else if (editing.type !== 2) editing.mask = selection;
      if (
        before.lane !== (editing.lane||0) ||
        before.dir !== editing.dir ||
        before.mask.size !== editing.mask.size ||
        [...before.mask].some((id) => !editing.mask.has(id))
      ) {
        editing.joints = null;
        // Cut tiles throw their boards off, refilled ones pull them back in.
        const gone=[...editing.mask].filter(id=>!before.mask.has(id)), back=[...before.mask].filter(id=>!editing.mask.has(id));
        if(editing.type===2) scatter(editing,"build");
        else { if(gone.length) {
          const spots=partsOf(editing,gone), mid=new V();
          for(const s of spots) mid.addScaledVector(s.at,1/spots.length);
          // Edited tiles are pushed out on the far side, away from you.
          const dir=spots.length ? spots[0].out.clone() : mid.clone();
          if(dir.x*(mid.x-runner.pos.x)+dir.y*(mid.y-runner.pos.y-1)+dir.z*(mid.z-runner.pos.z)<0) dir.negate();
          if(spots.length) ruins.burst(stuffName(editing),spots,{ground:landing(editing),light:true,blow:{point:mid,dir}});
          ruins.update(runner.t,view);
        } if(back.length) scatter(editing,"build",back); }
        history.push({ p: editing, before });
        // Never evict placement records, even after a long edit session.
        if (history.length > pieces.size + 96)
          history.splice(
            history.findIndex((entry) => entry.before),
            1,
          );
        version++;
        // A piece cut while it is still going up carries on from where it was.
        editing.forming = resume(editing) ?? assembling(editing,.24,.68);
        editing.replica=false;broadcast(editing);
        onPlace("edit");
      }
    }
    editing.forming ??= resume(editing);
    draw(editing, editing.root);
    editing = null;
    stroke = null;
    hovered = null;
    cutting = null;
    last = "";
  }
  function select(i) {
    queuedFloor=null;
    finishEdit(false);
    active = i !== null;
    if(i!==2) rampFace=null;
    type = i ?? type;
    rotation = 0;
    last = "";
    hud.hidden = !active;
    preview.visible = active;
    buttons.forEach((b, j) =>
      b.setAttribute("aria-pressed", String(j === type)),
    );
  }
  function edit(camera, resetOnly = false) {
    if (editing) {
      finishEdit(true);
      return true;
    }
    const best = focus(camera, resetOnly);
    if (!best || !editable(best)) return false;
    if (resetOnly && !best.mask.size && !best.lane && best.dir === best.originalDir) return false;
    releaseAssembly(best);
    // Editing is temporary. Return to the original build slot and rotation.
    if (!active) select(best.type);
    queuedFloor=null;
    editing = best;
    onPlace("open");
    resetRamp = false;
    selection = new Set(best.mask);
    cutting = null;
    draw(best, best.root, false, true);
    preview.visible = false;
    return true;
  }
  let resetRamp = false,
    stroke = null,
    hovered = null;
  const hitPoint = new V(), editRay = new T.Ray(), inverse = new T.Matrix4();
  function tileAt(camera, x, y) {
    ray.setFromCamera(
      pointer.set((2 * x) / innerWidth - 1, 1 - (2 * y) / innerHeight),
      camera,
    );
    // Project onto a continuous sheet instead of picking individual tile edges.
    const wall = editing.type === 0, stair = editing.type === 2, n = wall || stair ? 3 : 2;
    editRay.copy(ray.ray).applyMatrix4(inverse.copy(editing.root.matrixWorld).invert());
    const axis = wall ? "z" : "y";
    if (abs(editRay.direction[axis]) < .00001) return null;
    const distance = ((wall ? 0 : stair ? deckY : -.045) - editRay.origin[axis]) / editRay.direction[axis];
    if (distance < 0) return null;
    const local = editRay.at(distance, hitPoint);
    let u = (local.x/W+.5)*n, v = (wall ? local.y/H : local.z/W+.5)*n;
    // Keep the last edge in reach on flicks, without selecting adjacent
    // tiles from tiny reticle tremors while running.
    const margin=stroke ? (stair ? .65 : .24) : .055;
    if(u < -margin || v < -margin || u > n+margin || v > n+margin) return null;
    u=T.MathUtils.clamp(u,.001,n-.001);
    v=T.MathUtils.clamp(v,.001,n-.001);
    if(stroke && !stair){
      const c=stroke.id%n,r=Math.floor(stroke.id/n);
      if(u>=c-.043 && u<=c+1.043) u=T.MathUtils.clamp(u,c+.001,c+.999);
      if(v>=r-.043 && v<=r+1.043) v=T.MathUtils.clamp(v,r+.001,r+.999);
    }
    return {id:Math.floor(u)+n*Math.floor(v),n,u,v};
  }
  function paintMaterial(id) {
    if (id == null) return;
    const mesh = editing.root.children.find((m) => m.userData.tile === id);
    if(editing.type===2){
      const [dx,dz]=step(directionIndex);
      const side=(id%3-1)*dz-(Math.floor(id/3)-1)*dx;
      if(mesh) mesh.material=lane && side!==lane ? unused :
        id===hovered || (!lane && id===pads[directionIndex]) ? hoverBlue : editBlue;
      return;
    }
    if (mesh)
      mesh.material = selection.has(id)
        ? hovered === id
          ? hoverCut
          : cut
        : hovered === id
          ? hoverBlue
          : editBlue;
  }
  function highlight(id) {
    if (id === hovered) return;
    const old = hovered;
    hovered = id;
    paintMaterial(old);
    paintMaterial(id);
  }
  function hover(camera, x, y) {
    stroke=null;
    if (editing) highlight(tileAt(camera, x, y)?.id ?? null);
  }
  function paint(id) {
    if (cutting === null) cutting = !selection.has(id);
    if (selection.has(id) === cutting) return;
    if (!cutting) selection.delete(id);
    else selection.add(id);
    onPlace("tile");
    if(editing.type===3) editing.root.getObjectByName("cone-preview").geometry=roof(selection);
    paintMaterial(id);
  }
  function mark(camera, x, y, start) {
    if (!editing) return;
    if (start) {
      stroke = null;
      cutting = null;
    }
    const hit = tileAt(camera, x, y);
    highlight(hit?.id ?? null);
    if(editing.type===2){
      if(!hit) return;
      stroke ??= hit;
      const dx=hit.u-stroke.u,dz=hit.v-stroke.v;
      let turn=pads.indexOf(hit.id);
      if(Math.max(abs(dx),abs(dz))>.38){
        if(abs(abs(dx)-abs(dz))>.14) turn=abs(dx)>abs(dz)?(dx>0?1:3):(dz>0?0:2);
        else if(selection.size) return;
      } else if(cutting!==null) return;
      if(turn<0) return;
      // A stroke along an outside track keeps only that half. The center
      // track and single arrow taps still set full-width stairs.
      const [ax,az]=step(turn);
      const track=pt=>(pt.u-1.5)*az-(pt.v-1.5)*ax;
      const a=track(stroke), b=track(hit);
      const side=Math.max(abs(dx),abs(dz))>.38 && abs(a)>.5 && b*Math.sign(a)>.38 ? Math.sign(a) : 0;
      if(cutting!==null && selection.has(turn) && side===lane) return;
      cutting=true;
      resetRamp=false;
      selection.clear();
      selection.add(turn);
      onPlace("tile");
      showStair(turn,side);
      return;
    }
    // During pointer lock the cursor never moves in screen coordinates.
    // Trace the path on the piece itself so a fast turn still paints the
    // intermediate squares. Break the stroke if the pointer leaves the grid.
    if (hit) {
      if (stroke && hit.id !== stroke.id) {
        const du = hit.u - stroke.u,
          dv = hit.v - stroke.v;
        const samples = Math.ceil(max(abs(du), abs(dv)) * 12);
        for (let i = 1; i < samples; i++) {
          const col = Math.floor(stroke.u + (du * i) / samples);
          const row = Math.floor(stroke.v + (dv * i) / samples);
          // Ignore grazes across a corner during diagonal flicks.
          const fx = stroke.u + du*i/samples - col, fy = stroke.v + dv*i/samples - row;
          if (min(fx,1-fx,fy,1-fy) > .035) paint(row * hit.n + col);
        }
      }
      paint(hit.id);
    }
    stroke = hit;
  }
  // Share edge samples at sixths so half floors and third-wall cuts agree.
  // A single touching corner never joins two islands.
  function sockets(p) {
    const ids = [];
    const pin = (x,y,z) => ids.push([round(x*3),round(y/H*12),round(z*3)].join(":"));
    for (let i=0;i<6;i++) {
      const u=(i+.5)/6, a=W*(u-.5);
      if (p.type===0) {
        const cut=cornerCut(p.mask);
        function wall(x,y,col,row) {
          if (cut ? (x-HALF)*cut.side > cut.widthAt(y)-HALF : p.mask.has(row*3+col)) return;
          pin(p.x+(x-HALF)*p.dz,p.y+y,p.z-(x-HALF)*p.dx);
        }
        for (const side of [0,1]) {
          wall(u*W,side*H,i>>1,side*2);
          wall(side*W,u*H,side*2,i>>1);
        }
      } else {
        for (const side of [-HALF,HALF]) {
          for(const [x,z] of [[p.x+a,p.z+side],[p.x+side,p.z+a]]) {
            const y=height(p,x,z);
            if(Number.isFinite(y)) pin(x,y,z);
          }
        }
      }
    }
    return ids;
  }
  let checked=-1, due=Infinity;
  // Extending a stable build only adds support. Check the new joints
  // locally instead of walking the entire tower on every placement.
  // Edits, removals and pending collapses still need a connectivity pass.
  const groundedJoints=new Set();
  function registerSupport(p){
    if(checked!==version-1 || due!==Infinity) return;
    p.joints=sockets(p);
    if(p.y!==0 && !anchor?.(p) && !p.joints.some(id=>groundedJoints.has(id))) return;
    for(const id of p.joints) groundedJoints.add(id);
    checked=version;
  }
  function checkSupport() {
    const joints=new Map(), connected=new Set();
    groundedJoints.clear();
    for(const p of pieces.values()){
      if(p.y===0||anchor?.(p)) connected.add(p);
      p.joints ??= sockets(p);
      for(const id of p.joints){
        if(!joints.has(id)) joints.set(id,[]);
        joints.get(id).push(p);
      }
    }
    for(const p of connected)
      for(const id of p.joints){
        if(groundedJoints.has(id)) continue;
        groundedJoints.add(id);
        for(const other of joints.get(id)) connected.add(other);
      }
    checked=version;
    due=Infinity;
    let wave=0;
    for(const p of pieces.values()){
      if(connected.has(p)) delete p.breakAt;
      else {
        // Allow a quick follow-up piece to reconnect a jump build.
        p.breakAt ??= runner.t + .24 + Math.min(.48,wave++*.055);
        due=Math.min(due,p.breakAt);
      }
    }
  }
  const ruins=rubble(scene,{wood:planks,brick,metal:scrap}), flat=[new V(1,0,0),new V(0,0,-1),new V(0,1,0)];
  // Where the parts of a piece sit: a grid over it, or over some of its tiles.
  function partsOf(p,tiles){
    const stuff=stuffName(p), n=p.type===0?3:2, spots=[];
    let right=flat[0], up=flat[1], out=flat[2];
    if(p.type===0){right=new V(p.dz,0,-p.dx);up=new V(0,1,0);out=new V(p.dx,0,p.dz);}
    else if(p.type===2){right=new V(p.dz,0,-p.dx);up=new V(p.dx*W,H,p.dz*W).normalize();out=new V().crossVectors(right,up).normalize();}
    const [cols,rows]=stuff==="brick"?[7,p.type===0?5:7]:stuff==="wood"?[5,3]:[5,p.type===0?4:5];
    for(let i=0;i<cols*rows;i++){
      const u=(i%cols+.5)/cols, v=(Math.floor(i/cols)+.5)/rows;
      let x=p.x+W*(u-.5), z=p.z+W*(v-.5), y;
      if(p.type===0){
        if(tiles ? !tiles.includes(Math.floor(u*3)+3*Math.floor(v*3)) : wallGap(p,u*W,v*H-.01,v*H+.01)>0) continue;
        x=p.x+W*(u-.5)*p.dz;z=p.z-W*(u-.5)*p.dx;y=p.y+v*H;
      }else{
        if(tiles && !tiles.includes(Math.floor(u*2)+2*Math.floor(v*2))) continue;
        y=height(p,x,z);
        if(!Number.isFinite(y)){if(!tiles) continue;y=p.y;}
      }
      spots.push({at:new V(x,y,z),right,up,out,w:W/cols,h:(p.type===0?H:p.type===2?Math.hypot(W,H):W)/rows});
    }
    return spots;
  }
  const stuffName=p=>p.metal?"metal":p.wood?"wood":"brick";
  let groundAt=null;
  const landing=p=>groundAt?.(p.x,p.z)??(p.y>=0?0:p.y);
  function fracture(p,remote=false) {
    if(!remote && !p.replica)broadcast(p,true);
    if(editing===p) finishEdit(false);
    if(runner.catchSurface===p) runner.catchSurface=null;
    if(runner.platform===p) runner.platform=null;
    if(runner.takeoff.platform===p) runner.takeoff.platform=null;
    releaseAssembly(p);releaseWorn(p);
    scene.remove(p.root);
    pieces.delete(key(p));unindexPiece(p);
    for(let i=history.length-1;i>=0;i--) if(history[i].p===p) history.splice(i,1);
    version++;
    last="";
    // Far away nobody can tell, and the parts are better spent close by.
    const far=view ? Math.hypot(view.position.x-p.x,view.position.z-p.z) : 0;
    onPlace("break",stuffName(p),far);
    if(far<70)
      ruins.burst(stuffName(p),partsOf(p),{ground:landing(p),
        blow:p.blow && runner.t-p.blow.t<.1 ? p.blow : null});
    // Show the parts at once, or the piece would blink away for a frame.
    ruins.update(runner.t,view);
  }
  // A piece jolts when it is hit.
  const knocked=new Set();
  function collapse(){
    for(const p of knocked){
      const t=runner.t-p.knock, k=max(0,1-t/.3), wave=k>0 && pieces.get(key(p))===p ? sin(t*42)*k*k*.06 : 0;
      p.rest??=p.root.position.clone();
      p.root.position.set(p.rest.x+(p.type===0?p.dx:0)*wave,p.rest.y+(p.type===0?0:wave),p.rest.z+(p.type===0?p.dz:0)*wave);
      if(!(k>0)){p.root.position.copy(p.rest);p.rest=null;knocked.delete(p);}
    }
    if(checked!==version) checkSupport();
    if(runner.t>=due){
      due=Infinity;
      for(const p of pieces.values()){
        if(p.breakAt<=runner.t) fracture(p);
        else if(p.breakAt!==undefined) due=min(due,p.breakAt);
      }
      checked=version;
    }
  }

  function update(
    yaw,
    camera,
    pitch,
    shoulder,
    { releaseEdit = true, turbo = true } = {},
    keyName = (code) => code.slice(-1),
  ) {
    if (camera) view = camera;
    collapse();
    hardenAll();
    wearAll();
    if (camera) drawWeakSpot();
    ruins.update(runner.t,camera);
    if (active) {
      const p = candidate(yaw, pitch, shoulder), broke = !!purse && !purse();
      const signature =
        key(p) +
        "/" +
        p.dir +
        "/" +
        p.reason +
        "/" +

        !!editing +
        "/" +
        releaseEdit +
        "/" +
        turbo +
        keyName("KeyG") + timber + broke;
      if (last !== signature) {
        last = signature;
        const taken = p.reason === "Already placed", blocked = !taken && (broke || !!p.reason);
        hud.classList?.toggle("broke", broke);
        preview.visible = !editing && (!p.reason || blocked);
        grid.color.setHex(blocked ? 0xff2233 : 0x398ffc);
        roofGrid.color.copy(grid.color);
        outline.color.setHex(blocked ? 0xff6a62 : 0xbbf4ff);
        if (preview.visible) draw(p, preview, true);
        hint.textContent = names[type];
      }
    }
    loose.update(runner.t,camera?.position);
    for (const p of formingPieces) {
      const elapsed=(runner.t-p.started)/p.duration;
      p.progress.value=p.from+(1-p.from)*elapsed;
      if (elapsed >= 1) {
        releaseAssembly(p);
        draw(p, p.root);
      }
    }
  }
  // Each horizontal bucket holds all its storeys, including tall drop targets.
  const buckets=new Map();
  const bucketKey=(x,z)=>Math.floor(x/16)+','+Math.floor(z/16);
  function indexPiece(p){
    const id=bucketKey(p.x,p.z);
    let bucket=buckets.get(id);
    if(!bucket)buckets.set(id,bucket=new Map());
    bucket.set(key(p),p);
  }
  function unindexPiece(p){
    const id=bucketKey(p.x,p.z),bucket=buckets.get(id);
    if(!bucket)return;
    bucket.delete(key(p));if(!bucket.size)buckets.delete(id);
  }
  // Reuse a local set across the physics ticks, camera and edit picking.
  // Keep every height in the column for landings from tall structures.
  const local=[], localCenter=new V();
  let localVersion=-1;
  // Bots move on the same builds. They only need what is right around them.
  const others=[];
  function piecesBy(r){
    if(r===runner)return localPieces();
    const {x,z}=r.pos;others.length=0;
    for(let bx=Math.floor((x-3)/16);bx<=Math.floor((x+3)/16);bx++)
      for(let bz=Math.floor((z-3)/16);bz<=Math.floor((z+3)/16);bz++){
        const bucket=buckets.get(bx+','+bz);
        if(bucket)for(const p of bucket.values())if(abs(x-p.x)<=3 && abs(z-p.z)<=3)others.push(p);
      }
    return others;
  }
  function localPieces(){
    const {x,z}=runner.pos;
    if(localVersion!==version || abs(x-localCenter.x)>4 || abs(z-localCenter.z)>4){
      local.length=0;
      localCenter.set(x,0,z);
      localVersion=version;
      for(let bx=Math.floor((x-16)/16);bx<=Math.floor((x+16)/16);bx++)
        for(let bz=Math.floor((z-16)/16);bz<=Math.floor((z+16)/16);bz++){
          const bucket=buckets.get(bx+','+bz);
          if(bucket)for(const p of bucket.values())
            if(abs(x-p.x)<=16 && abs(z-p.z)<=16)local.push(p);
        }
    }
    return local;
  }
  // Keep the camera on the player's side of nearby geometry. Test the
  // actual meshes so an edited doorway still lets the camera pass.
  const boom = new T.Raycaster(),
    direction = new V(),
    hits = [];
  function cameraReach(origin, end, only) {
    direction.subVectors(end, origin);
    const length = direction.length();
    if (length < 0.001 || !pieces.size) return length;
    boom.set(origin, direction.normalize());
    boom.far = length + 0.12;
    const close=origin.distanceTo(runner.pos)+boom.far+4.5<=12;
    for (const p of close ? localPieces() : pieces.values()) {
      if (
        // The piece being edited still counts, or opening an edit would move the view.
        only && !only(p) ||
        boom.ray.distanceSqToPoint(p.root.position) > 20 ||
        origin.distanceToSquared(p.root.position) > (boom.far + 4.5) ** 2
      )
        continue;
      hits.length = 0;
      boom.intersectObject(p.root, true, hits);
      if (hits.length) boom.far = min(boom.far, hits[0].distance);
    }
    return max(0, boom.far - 0.12);
  }
  // Free space to the nearest wall at this height, in any direction.
  function wallRoom(at){
    let room=9;
    for(const p of localPieces()){
      if(p.type!==0 || at.y<p.y || at.y>p.y+H) continue;
      const x=at.x-p.x,z=at.z-p.z;
      room=min(room,Math.hypot(x*p.dx+z*p.dz,max(0,abs(x*p.dz-z*p.dx)-HALF)));
    }
    return max(0,room-.12);
  }
  // Builds never push the camera. Where a piece comes between it and the
  // player, only the part nearer than the player is cut away. Everything ahead
  // stays solid, and the piece keeps its whole shadow.
  const hiding=[], swept=[];
  let sight=0;
  function hide(p){
    if(p===editing) editCut.copy(nearCut);
    if(p.forming) p.forming.clippingPlanes[0].copy(nearCut);
    if(p.worn) p.worn.clippingPlanes[0].copy(nearCut);
    p.root.traverse(mesh=>{
      const open=opened.get(mesh.material);
      if(open){hiding.push([mesh,mesh.material,open]);mesh.material=open;}
    });
  }
  // Is this wall across the sight line? Its neighbours just beside count too,
  // or they would fill the edge of the screen.
  function between(p,from,cam){
    const near=(from.x-p.x)*p.dx+(from.z-p.z)*p.dz, far=(cam.x-p.x)*p.dx+(cam.z-p.z)*p.dz;
    if(near*far>=0 && abs(far)>.1) return false;
    const k=near*far<0 ? near/(near-far) : 1, y=from.y+(cam.y-from.y)*k-p.y;
    const along=(from.x+(cam.x-from.x)*k-p.x)*p.dz-(from.z+(cam.z-from.z)*k-p.z)*p.dx;
    return abs(along)<HALF+1.1 && y>-.5 && y<H+.5;
  }
  function clearView(from,cam,view){
    for(const [mesh,material,open] of hiding) if(mesh.material===open) mesh.material=material;
    hiding.length=0;
    editCut.copy(uncut);
    for(const p of formingPieces) p.forming?.clippingPlanes[0].copy(uncut);
    for(const p of wornPieces) p.worn.clippingPlanes[0].copy(uncut);
    direction.subVectors(cam,from);
    const length=direction.length();
    if(length<.05) return;
    boom.set(from,direction.normalize());
    // Leave a little room past the player for arms and tools.
    if(view) nearCut.normal.copy(view); else nearCut.normal.copy(direction).negate();
    nearCut.constant=-nearCut.normal.dot(from)-.3;
    for(const p of localPieces()){
      if(boom.ray.distanceSqToPoint(p.root.position)>20) continue;
      if(p.type===0){if(between(p,from,cam)) hide(p);continue;}
      swept.length=0;
      // The lens needs a little room, or the wall is cut open right in front of it.
      // The piece underfoot only opens where it really is in the way.
      boom.far=length+(holdsPlayer(p)?0:.3);
      boom.intersectObject(p.root,true,swept);
      if(!swept.length) continue;
      hide(p);
    }
  }
  const holdsPlayer=p=>p===runner.platform;
  // Distance in the plane of a wall to the closest intact course at body
  // height. Edited doorways and corners use the same dimensions as draw().
  function wallGap(p, col, foot, head) {
    if (!p.mask.size) return max(0, -col, col - W);
    const corner = cornerCut(p.mask);
    if (corner) {
      if (head <= 0 || foot >= H) return Infinity;
      const along = corner.side < 0 ? col : W - col;
      const width = corner.widthAt(corner.upper ? max(0,foot) : min(H,head));
      return max(0,W-width-along,along-W);
    }
    let gap = Infinity;
    for (let i = 0; i < 9; i++) {
      if (p.mask.has(i)) continue;
      const bottom = (Math.floor(i / 3) * H) / 3;
      if (bottom >= head || bottom + H / 3 <= foot) continue;
      const left = ((i % 3) * W) / 3;
      gap = min(gap, max(0, left - col, col - left - W / 3));
    }
    return gap;
  }
  // A ramp meets the top of the wall below it at its high end. With an opening
  // above that edge, or something to step onto behind it, it must not stop a
  // player walking up. With nothing there it stays, as a curb against falling.
  function overLip(r, before, p) {
    const top = p.y + H;
    if (!r.grounded || top - before.y > (r.platform ? 0.3 : 0.46)) return false;
    // Uneven ground can leave a sliver of a sunken wall sticking out.
    if (!r.platform) return true;
    const x = p.dx ? p.x : T.MathUtils.clamp(r.pos.x, p.x - HALF, p.x + HALF),
      z = p.dx ? T.MathUtils.clamp(r.pos.z, p.z - HALF, p.z + HALF) : p.z;
    const farX = p.dx ? x + Math.sign(p.x - before.x) * 0.05 : x,
      farZ = p.dx ? z : z + Math.sign(p.z - before.z) * 0.05;
    const level = (s, x, z) => inside(x, z, s) && abs(height(s, x, z) - top) < 0.06;
    let up = false, on = !!pieces.get(key({ ...p, y: round(top / H) * H }))?.mask.size;
    for (const s of r===runner?localPieces():nearby) {
      if (s.type === 0 || s.breakAt !== undefined) continue;
      if (inside(before.x, before.z, s) && before.y >= height(s, before.x, before.z) - 0.03 && level(s, x, z)) up = true;
      else if (level(s, farX, farZ)) on = true;
    }
    return up && on;
  }
  // Catching the side of an opening slides the player into it. Returns which
  // way along the wall is clear, or 0 when there is no room that way.
  function slideOff(p, col, gap, foot, head) {
    // Just past the edge still counts. Further in, the wall is a wall.
    const near = gap ? 0.01 : 0.15;
    const side = wallGap(p, col + near, foot, head) > gap ? 1 : wallGap(p, col - near, foot, head) > gap ? -1 : 0;
    const to = col + side * (near + 0.23);
    return side && to > 0.3 && to < W - 0.3 && wallGap(p, to, foot, head) > gap ? side : 0;
  }
  const nearby = [];
  const underside = (p) => (p.type === 2 ? 0.19 : p.type === 1 ? 0.105 : 0.035);
  // A stair is a sheet with a walkable top and a solid underside. Sweep
  // separately on each axis so players slide along a lip instead of stopping
  // in the open space beneath the high end.
  // From bare ground a floor can sit a little higher than the feet.
  const stepUp = (r) => !r.grounded ? 0.001 : r.platform ? 0.13 : 0.46;
  function movePastSurfaces(r, before, axis, body) {
    if (r.pos[axis] === before[axis]) return;
    const rise = stepUp(r);
    const x = axis === "x" ? before.x : r.pos.x,
      z = axis === "z" ? before.z : r.pos.z;
    let foot = before.y,
      headroom = Infinity;
    for (const p of nearby) {
      if (p.type === 0 || p === r.catchSurface || !inside(r.pos.x, r.pos.z, p))
        continue;
      const next = height(p, r.pos.x, r.pos.z);
      if (next === -Infinity) continue;
      const prior = inside(x, z, p) ? height(p, x, z) : -Infinity;
      const walking =
        next <= before.y + (p.type === 1 ? rise : r.grounded ? 0.13 : 0.001) ||
        (prior !== -Infinity &&
          prior <= before.y + 0.001 &&
          abs(next - prior) < 0.13);
      if (walking) {
        if (r.grounded) foot = max(foot, next);
        continue;
      }
      const bottom = next - underside(p);
      if (bottom >= before.y + body - 0.001) {
        headroom = min(headroom, bottom);
        continue;
      }
      // Permit moving away from a new piece that was placed overlapping
      // the player. Never enter the slab from a free edge or from below.
      if (
        prior === -Infinity ||
        prior - underside(p) >= before.y + body - 0.001 ||
        (prior > before.y + 0.13 && next < prior && prior > before.y + body / 2)
      ) {
        headroom = -Infinity;
        break;
      }
    }
    if (foot + body > headroom + 0.001) {
      r.pos[axis] = before[axis];
      r.vel[axis] = 0;
    }
  }
  let terrain,anchor,forbid=null,pay=null,purse=null,uphillBias=0;
  function resolve(r, before) {
    // Recheck on physics ticks so a tap works without holding turbo build.
    if(queuedFloor && r===runner){
      const {base,yaw,pitch,shoulder,expires}=queuedFloor;
      if(r.t>expires || !inside(r.pos.x,r.pos.z,base) ||
         pieces.get(key(base))!==base || (r.grounded ? r.platform : r.takeoff.platform)!==base ||
         (!r.grounded && r.vy<=0)) queuedFloor=null;
      else if(!r.grounded && base.y+H-r.pos.y<=coneReach(r))
        place(yaw,pitch,shoulder);
    }
    // Turbo placement runs between physics ticks. Validate the new pieces
    // before they can catch a fall, even if no frame has rendered yet.
    // Disconnected pieces still have their usual time to be reconnected.
    if(checked!==version) checkSupport();
    if(r.catchSurface?.breakAt!==undefined) r.catchSurface=null;
    const body = r.bodyHeight;
    nearby.length = 0;
    for (const p of piecesBy(r)) {
      if(p.breakAt!==undefined) continue;
      if (abs(r.pos.x - p.x) > HALF + 0.4 || abs(r.pos.z - p.z) > HALF + 0.4)
        continue;
      nearby.push(p);
      if (p.type !== 0 || before.y + 0.04 >= p.y + H || before.y + body <= p.y)
        continue;
      const n = p.dx ? "x" : "z",
        a = p.dx ? "z" : "x";
      const distance = abs(r.pos[n] - p[n]);
      if (distance >= 0.30) continue;
      const col = (r.pos[a] - p[a]) * (p.dx ? -p.dx : p.dz) + HALF;
      const gap = wallGap(p, col, before.y + 0.04 - p.y, before.y + body - p.y);
      if (gap >= 0.23) continue;
      // Rounded ends avoid snapping sideways at corners and door frames.
      const clearance = 0.07 + Math.sqrt(0.23 * 0.23 - gap * gap);
      if (distance < clearance) {
        if (overLip(r, before, p)) continue;
        const side = before[n] < p[n] ? -1 : 1;
        const open = p.mask.size && slideOff(p, col, gap, before.y + 0.04 - p.y, before.y + body - p.y);
        if (open) {
          // As fast as the player was running into it, never as a jump.
          const along = open * (p.dx ? -p.dx : p.dz);
          const push = min(0.231 - gap, (before[n] - r.pos[n]) * side < 0 ? 0 : 0.03);
          r.pos[a] += along * push;
          if (r.vel[a] * along < 0) r.vel[a] = 0;
          if (gap + push >= 0.23) continue;
        }
        r.pos[n] = p[n] + side * clearance;
        if (r.vel[n] * side < 0) r.vel[n] = 0;
      }
    }
    let ground = terrain?.(r,before)??0,
      platform = null,
      ceiling = r.overhead ?? Infinity;
    const landing = r.catchSurface;
    if (
      landing &&
      (r.t - landing.born > 0.32 ||
        !inside(r.pos.x, r.pos.z, landing) ||
        r.grounded ||
        pieces.get(key(landing)) !== landing)
    )
      r.catchSurface = null;
    // Resolve the second axis against the already corrected first one.
    const nextZ = r.pos.z;
    r.pos.z = before.z;
    movePastSurfaces(r, before, "x", body);
    r.pos.z = nextZ;
    movePastSurfaces(r, before, "z", body);
    r.catchHeight = -Infinity;
    const rise = stepUp(r);
    for (const p of nearby) {
      if (p.type === 0 || !inside(r.pos.x, r.pos.z, p)) continue;
      const y = height(p, r.pos.x, r.pos.z);
      if (p === r.catchSurface) {
        r.catchHeight = y;
        continue;
      }
      // Compare both ends of the stride. A rising ramp can meet the feet
      // faster than the player descends, even near the apex of a jump.
      const fromAbove =
        !r.grounded &&
        (p.type === 2 || p.type === 3) &&
        inside(before.x, before.z, p) &&
        height(p, before.x, before.z) <= before.y + 0.001;
      if (
        (fromAbove || y <= before.y + (p.type === 1 ? rise : r.grounded ? 0.13 : 0.001)) &&
        y >= ground
      ) {
        ground = y;
        platform = p;
      }
      if (y > before.y + body) ceiling = min(ceiling, y - underside(p));
    }
    r.ground = ground;
    r.platform = platform;
    return ceiling;
  }
  // The HUD and edit key share one pick. A reset can target the missing
  // part of an edited piece. A normal pick sees the next layer through it.
  const aimRay = new T.Raycaster(), mid = new V(), aperture = new V();
  const facePlane = new T.Plane(), normal = new V(), contacts = [];
  function focus(camera,resetOnly=false) {
    if (editing) return editing;
    aimRay.setFromCamera(pointer.set(0,0),camera);
    aimRay.far = camera.position.distanceTo(runner.pos)+7.5;
    // The camera may sit behind a wall. Only what is ahead of the player counts.
    aimRay.near = max(0,sight-.05);
    let best=null, opening=null, openingDistance=aimRay.far;
    for(const p of localPieces()){
      if(!p.root.visible) continue;
      mid.set(p.x,p.y+(p.type===0||p.type===2?H/2:0),p.z);
      if(mid.distanceToSquared(runner.pos)>72.25 ||
         aimRay.ray.distanceSqToPoint(mid)>12) continue;
      // Pick on the continuous surface across decorative board seams.
      // A cut or a half stair still needs the exact visible geometry.
      if(!p.mask.size && !p.lane && p.type!==3){
        if(p.type===0) normal.set(p.dx,0,p.dz);
        else if(p.type===2) normal.set(-p.dx*H/W,1,-p.dz*H/W).normalize();
        else normal.set(0,1,0);
        facePlane.setFromNormalAndCoplanarPoint(normal,mid);
        const at=aimRay.ray.intersectPlane(facePlane,aperture);
        if(at && abs(at.x-p.x)<=HALF+.005 && abs(at.z-p.z)<=HALF+.005 &&
            (p.type!==0 || abs(at.y-mid.y)<=H/2+.005)){
          const distance=at.distanceTo(camera.position);
          if(distance<aimRay.near) continue;
          if(distance<aimRay.far){best=p;aimRay.far=distance;}
          continue;
        }
      }
      if(p.mask.size || p.lane || p.dir!==p.originalDir){
        if(p.type===0) normal.set(p.dx,0,p.dz);
        else normal.set(0,1,0);
        facePlane.setFromNormalAndCoplanarPoint(normal,mid);
        const at=aimRay.ray.intersectPlane(facePlane,aperture);
        if(at && abs(at.x-p.x)<=HALF && abs(at.z-p.z)<=HALF &&
            (p.type!==0 || abs(at.y-mid.y)<=H/2)){
          const distance=at.distanceTo(camera.position);
          if(distance>=aimRay.near && distance<openingDistance){opening=p;openingDistance=distance;}
        }
      }
      contacts.length=0;
      aimRay.intersectObject(p.root,true,contacts);
      const hit=contacts[0];
      if(hit && hit.distance<aimRay.far){
        best=p;
        aimRay.far=hit.distance;
      }
    }
    aimRay.near=0;
    // A piece further off can only be reached through an opening.
    if(best && best.root.position.distanceToSquared(runner.pos)>49 && !(opening && opening!==best && openingDistance<aimRay.far)){
      mid.set(best.x,best.y+(best.type===0||best.type===2?H/2:0),best.z);
      if(mid.distanceToSquared(runner.pos)>42.25) best=null;
    }
    if(resetOnly && opening && openingDistance<=aimRay.far+.13) return opening;
    return best || opening;
  }
  function segment(start, end, distant = false) {
    const direction = end.clone().sub(start),
      length = direction.length();
    if (length < 0.001) return;
    ray.set(start, direction.normalize());
    ray.far = length + 0.075;
    let contact = null;
    for (const p of pieces.values()) {
      if (
        !p.root.visible ||
        (distant
          ? ray.ray.distanceSqToPoint(p.root.position) > 20
          : p.root.position.distanceToSquared(runner.pos) > 36)
      )
        continue;
      const h = ray.intersectObject(p.root, true)[0];
      if (h && h.distance < ray.far) {
        const normal=h.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(h.object.matrixWorld));
        if(normal.dot(direction)>0)normal.negate();
        contact = { p, point: h.point, normal };
        ray.far = h.distance;
      }
    }
    ray.far = Infinity;
    return contact;
  }
  function strike(path, time) {
    // At arm's length the tip can start beyond the wall. Sweep from
    // the body to the head as well, only in the forward part of the arc.
    const origin = runner.pos.clone();
    origin.y += 1.24 - runner.duck * 0.3 - runner.lift * 0.16;
    const reach = path.end.clone().sub(origin);
    const forward = reach.x * sin(runner.yaw) + reach.z * cos(runner.yaw);
    let contact;
    if (time >= 0.245 && forward > 0.29) contact = segment(origin, path.end);
    contact ??= segment(path.start, path.end);
    if (!contact) return;
    critical=false;
    if(view){
      aimRay.setFromCamera(pointer.set(0,0),view);
      critical=weak?.p===contact.p && aimRay.ray.distanceToPoint(weak.point)<markReach;
    }
    hitKey=key(contact.p);struck=stuffName(contact.p);
    hitUntil=runner.t+1.5;
    const result=damage(contact,critical ? 100 : 50);
    weak=null;
    if(result.left && view){
      aimRay.far=12;
      showWeakSpot(contact.p,aimRay.intersectObject(contact.p.root,true)[0]?.point ?? contact.point);
    }
    return result.point;
  }
  const hardening=new Set();
  function harden(p,left){
    p.toGain=left;
    p.gainedAt=runner.t;
    if(left>0)hardening.add(p);
  }
  function hardenAll(){
    for(const p of hardening){
      const gain=min(p.toGain,(p.maxHp-fresh(p.type,stuffOf(p)))/buildSeconds(stuffOf(p))*(runner.t-p.gainedAt));
      p.gainedAt=runner.t;
      p.hp+=gain;
      p.toGain-=gain;
      if(p.toGain<=.001 || pieces.get(key(p))!==p){
        p.toGain=0;
        p.hp=round(p.hp);
        hardening.delete(p);
      }
    }
  }
  // After a pickaxe hit, a weak spot shows up nearby. Aim the next swing at
  // it for double damage.
  let weak=null, view=null, critical=false, struck="wood";
  const target=hitMark(), spot=new V();
  function showWeakSpot(p,near){
    weak=null;
    for(let i=0;i<markTries && !weak;i++){
      nextSpot(spot,near,view,i);
      aimRay.ray.origin.copy(view.position);
      aimRay.ray.direction.copy(spot).sub(view.position).normalize();
      aimRay.far=12;
      const hit=aimRay.intersectObject(p.root,true)[0];
      if(hit && hit.point.distanceTo(near)<markSpread)weak={p,point:hit.point.clone(),start:runner.t};
    }
  }
  function drawWeakSpot(){
    if(weak && (runner.t-weak.start>markSeconds || Math.hypot(weak.point.x-runner.pos.x,weak.point.z-runner.pos.z)>markRange || pieces.get(key(weak.p))!==weak.p))weak=null;
    if(!weak || active){scene.remove(target);return}
    if(!target.parent)scene.add(target);
    target.show(weak.point,runner.t-weak.start,view);
  }
  let hitKey, hitUntil = 0;
  function damage(contact, amount) {
    const { p, point } = contact;
    const dealt = Math.min(Math.ceil(p.hp), amount);
    p.hp = max(0, p.hp - dealt);
    p.knock = runner.t;
    knocked.add(p);
    p.replica=false;
    const stuff=stuffName(p);
    if (p.hp <= 0) {
      p.blow={point:point.clone(),dir:contact.normal.clone().negate(),t:runner.t};
      fracture(p);
    } else { ruins.chip(stuff,point,contact.normal); scar(p,p.root.worldToLocal(point.clone()),dealt); broadcast(p); }
    return { point, damage: dealt, left: Math.ceil(p.hp), normal:contact.normal,
      surface:stuff, parent:p.root };
  }
  return {
    async warm(renderer,camera,props=[]){
      const group = new T.Group();
      const samples=[{type:0,wood:true},{type:0},{type:0,metal:true}]
        .map(p=>Object.assign(p,{dir:0,x:0,y:0,z:0,mask:new Set()}));
      // Draw everything a first build, edit or collapse can need, so none of
      // it is prepared in the middle of a fight.
      const shown=[wood,clay,tin,trim,grid,roofGrid,outline,
        editBlue,cut,hoverBlue,hoverCut,unused,arrow,veil,...opened.values()];
      try {
        for(const p of samples){
          p.surface=surfaceOf(p);
          p.forming=assembling(p);
          group.add(new T.Mesh(shapeOf(p),p.forming));
          p.worn=wornMaterial(p.surface,stuffName(p));
          group.add(new T.Mesh(shapeOf(p),p.worn));
        }
        for (const material of shown) {
          const mesh = new T.Mesh(material===clay ? brickShape(0,new Set()) : material===wood ? timberShape(0,new Set()) : material===tin ? tinShape(0,new Set()) : box,material);
          mesh.castShadow = mesh.receiveShadow = true;
          group.add(mesh);
          for(const texture of [material.map,material.bumpMap]) if(texture)renderer.initTexture(texture);
        }
        // Every way a wall can be cut, so opening an edit never models it live.
        for(const shape of [timberShape,brickShape,tinShape]){
          for(const cutOut of wallCuts) shape(0,new Set([...cutOut].map(Number)));
          for(const type of [1,2,3]) shape(type,new Set());
        }
        for(const {mesh} of Object.values(ruins.pools)){
          mesh.count=1;
          mesh.setMatrixAt(0,new T.Matrix4());
          if(mesh.material.map)renderer.initTexture(mesh.material.map);
          scene.add(mesh);
        }
        // The first held weapon uses an emissive texture and two-sided shading.
        // Prime that program without downloading every gun at the spawn deck.
        const gunMaterial = new T.MeshStandardMaterial({
          map:wood.map, emissiveMap:wood.map, side:T.DoubleSide
        });
        group.add(new T.Mesh(box,gunMaterial));
        for(const prop of props){
          const mesh=new T.Mesh(prop.geometry,prop.material);
          if(mesh.material.map)renderer.initTexture(mesh.material.map);
          group.add(mesh);
        }
        camera.updateMatrixWorld();
        group.position.set(0,-1,-4).applyMatrix4(camera.matrixWorld);
        group.quaternion.copy(camera.quaternion);
        // Draw all of it, shadows included, wherever the sun happens to point.
        group.traverse(o=>{o.frustumCulled=false;if(o.isMesh)o.castShadow=true});
        scene.add(group);
        await renderer.compileAsync(group,camera,scene);
        // Some drivers defer vertex uploads and program setup until the first draw.
        renderer.render(scene,camera);
      } finally {
        group.removeFromParent();
        ruins.clear();
        for(const p of samples){releaseAssembly(p);releaseWorn(p)}
      }
    },
    set anchor(fn){anchor=fn},
    // Returns why a piece may not go there, or nothing.
    set forbid(fn){forbid=fn},
    set terrain(fn){terrain=fn},
    set groundAt(fn){groundAt=fn},
    // Open ground: building snaps to the storey just below the feet on slopes.
    set pay(fn){pay=fn;uphillBias=fn?.2:0},
    // Says whether there is anything left to build with. The plan turns red without.
    set purse(fn){purse=fn},
    get broke(){return !!purse && !purse()},
    // A finished piece to look at, for scenery that should match the builds.
    model(p) { const full={mask:new Set(),...p}; return new T.Mesh(shapeOf(full),surfaceOf(full)); },
    // First piece between two points, for bots. Cheap maths, no meshes.
    // `found.at` tells how far along the line it was met, from 0 to 1.
    between(a, b, found) {
      let best=null, at=1;
      const dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z;
      for(const p of pieces.values()){
        if(p.x+HALF<min(a.x,b.x)-.2 || p.x-HALF>max(a.x,b.x)+.2 || p.z+HALF<min(a.z,b.z)-.2 || p.z-HALF>max(a.z,b.z)+.2 ||
           p.y>max(a.y,b.y)+.1 || p.y+H<min(a.y,b.y)-.1) continue;
        if(p.type===0){
          const n=p.dx?"x":"z", d=p.dx?dx:dz, t=abs(d)<1e-6?-1:(p[n]-a[n])/d;
          if(t<0||t>=at) continue;
          const y=a.y+dy*t-p.y, col=((p.dx?a.z+dz*t-p.z:a.x+dx*t-p.x))*(p.dx?-p.dx:p.dz)+HALF;
          if(y<0||y>H||col<0||col>W||wallGap(p,col,y-.01,y+.01)>0) continue;
          at=t;best=p;
        }else{
          // Only look at the stretch above this piece, so a long shot can
          // never step right over it.
          let t0=0, t1=1;
          for(const [o,d,c] of [[a.x,dx,p.x],[a.z,dz,p.z]]){
            if(abs(d)<1e-9){if(abs(o-c)>HALF)t1=-1;continue}
            const u=(c-HALF-o)/d, v=(c+HALF-o)/d;
            t0=max(t0,min(u,v));t1=min(t1,max(u,v));
          }
          if(t0>t1||t0>=at) continue;
          let last=null, was=t0;
          for(let i=0;i<=8;i++){
            const t=t0+(t1-t0)*i/8, x=a.x+dx*t, z=a.z+dz*t;
            const top=height(p,T.MathUtils.clamp(x,p.x-HALF,p.x+HALF),T.MathUtils.clamp(z,p.z-HALF,p.z+HALF));
            if(top===-Infinity){last=null;was=t;continue}
            const gap=a.y+dy*t-top;
            if(last!==null && gap*last<=0){
              const hit=was+(t-was)*(last===gap?0:last/(last-gap));
              if(hit<at){at=hit;best=p}
              break;
            }
            last=gap;was=t;
          }
        }
      }
      if(found)found.at=at;
      return best;
    },
    // The highest floor, stairs or roof to stand on at a spot, for bots.
    deck(x, z, reach) {
      let top=-Infinity;
      for(let bx=Math.floor((x-HALF)/16);bx<=Math.floor((x+HALF)/16);bx++)
        for(let bz=Math.floor((z-HALF)/16);bz<=Math.floor((z+HALF)/16);bz++){
          const bucket=buckets.get(bx+','+bz);
          if(bucket)for(const p of bucket.values()){
            if(p.type===0||p.breakAt!==undefined||!inside(x,z,p)) continue;
            const y=height(p,x,z);if(y<=reach&&y>top)top=y;
          }
        }
      return top;
    },
    // The ground or a house under a build changed, so check what holds it up.
    stir(){ version++; },
    // from: where the shot or swing came from, so chips fly back that way.
    harm(p, amount, from){
      if(pieces.get(key(p))!==p)return;
      const point=p.root.localToWorld(anySpot(p));
      const normal=from?new V(from.x-point.x,0,from.z-point.z):new V(0,1,0);
      if(normal.lengthSq()<1e-6)normal.set(0,1,0);
      damage({p,point,normal:normal.normalize()},amount);
    },
    // Everything a blast at a point reaches, nearest first: [piece, distance].
    within(at, reach){
      const out=[];
      for(const p of pieces.values()){
        if(p.breakAt!==undefined)continue;
        const wall=p.type===0, x=max(0,abs(at.x-p.x)-(wall&&p.dx?0:HALF)), z=max(0,abs(at.z-p.z)-(wall&&!p.dx?0:HALF));
        const y=max(0,p.y-at.y,at.y-p.y-(p.type===1?0:H)), d=Math.hypot(x,y,z);
        if(d<reach)out.push([p,d]);
      }
      return out.sort((a,b)=>a[1]-b[1]);
    },
    has(p){ return pieces.has(key(p)); },
    forbidden(p){return forbid?.(p)||''},
    lookup(p){return pieces.get(key(p))},
    fresh,
    listen(fn){broadcast=fn},
    set owner(value){owner=value},
    editable,
    receive(data){
      const {x,y,z,type,dir,lane,mask,hp,wood:useWood,metal,removed}=data;
      if(![x,y,z,type,dir,hp,lane].every(Number.isFinite)||!Number.isInteger(type)||type<0||type>3||
        !Number.isInteger(dir)||dir<0||dir>3||abs(x)>(runner.limit??64)||abs(z)>(runner.limit??64)||y<0||y>1024||
        !Array.isArray(mask)||mask.length>9||mask.some(v=>!Number.isInteger(v)||v<0||v>8))return;
      const p={replica:true,x,y,z,type,dir,lane,mask:new Set(mask),slope:H/W,wood:!!useWood&&!metal,metal:!!metal,originalDir:dir};
      const old=pieces.get(key(p));
      if(removed){if(old)fracture(old,true);return}
      if(old===editing&&old)finishEdit(false);
      if(old){
        releaseAssembly(old);scene.remove(old.root);
        // The marks stay on, unless it was swapped for another material.
        if(old.wear && old.wood===p.wood && old.metal===p.metal){p.wear=old.wear;p.worn=old.worn;wearing.delete(old);wornPieces.delete(old);if(p.worn)wornPieces.add(p)}else releaseWorn(old);
        for(let i=history.length-1;i>=0;i--)if(history[i].p===old)history.splice(i,1)}
      ;[p.dx,p.dz]=step(dir);
      p.maxHp=strength(type,stuffOf(p));p.hp=min(p.maxHp,max(1,hp));
      // A piece seen for the first time at its starting health is still going up.
      harden(p,old ? old.toGain||0 : p.hp===fresh(type,stuffOf(p)) ? p.maxHp-p.hp : 0);
      // Damage and edits arrive without changing whose piece it is.
      p.by=old?.by??(typeof data.by==="string"&&data.by.length<=64?data.by:"");
      p.surface=surfaceOf(p);
      p.root=new T.Group();p.born=runner.t;
      draw(p,p.root);scene.add(p.root);pieces.set(key(p),p);indexPiece(p);version++;registerSupport(p);
      const lost=(old ? old.hp : min(fresh(type,stuffOf(p)),p.maxHp))-p.hp;
      if(lost>3) scar(p,anySpot(p),lost,!old); else if(p.wear) wearing.add(p);
      // Somebody put it up close by: you hear it.
      if(!old){const far=Math.hypot(x-runner.pos.x,y-runner.pos.y,z-runner.pos.z);if(far<28&&p.toGain)onPlace("near",stuffName(p),far)}
    },
    set timber(value) {
      timber = value;
    },
    focus,
    get recentHit() {
      return runner.t < hitUntil ? pieces.get(hitKey) : null;
    },
    pulse(start, end, amount) {
      const contact = segment(start, end, true);
      if (contact && contact.point.distanceTo(start) <= start.distanceTo(end))
      {
        hitKey = key(contact.p);struck = stuffName(contact.p);
        hitUntil = runner.t + 1.5;
        return damage(contact, amount);
      }
    },
    cameraReach,
    wallRoom,
    clearView,
    holdsPlayer,
    // How far ahead of the camera the player stands.
    set sight(value){sight=value},
    strike,
    get critical() { return critical; },
    // What the last hit landed on.
    get struck() { return struck; },
    get version() {
      return version;
    },
    groundCover(mask) {
      mask.fill(0);
      for (const p of pieces.values())
        if (p.y === 0 && p.type !== 0) {
          for (let i = 0; i < 4; i++) {
            if (p.type === 1 && p.mask.has(i)) continue;
            const x = 32 + p.x / 2 - 1 + (i % 2),
              z = 32 + p.z / 2 - 1 + (i >> 1);
            mask[z * 64 + x] = 255;
          }
        }
    },
    select,
    place,
    undo,
    edit,
    mark,
    hover,
    get selectedCount() {
      return selection.size;
    },
    get editingRamp() {
      return editing?.type === 2;
    },
    finishEdit,
    update,
    resolve,
    rotate() {
      if (active && !editing && type === 2) rotation = (rotation + 1) % 4;
    },
    reset() {
      select(null);
      previousEdge = rampFace = recentCap = null;
      lastPlace = -Infinity;
      for (const p of pieces.values()) {
        releaseAssembly(p);releaseWorn(p);
        scene.remove(p.root);
      }
      pieces.clear();buckets.clear();
      groundedJoints.clear();
      hardening.clear();
      queuedFloor=null;editing=null;selection.clear();
      weak=null;
      scene.remove(target);
      local.length=0;
      ruins.clear();
      loose.clear();
      due=Infinity;
      history.length = 0;
      version++;
      last = "";
    },
    get active() {
      return active;
    },
    get validSelection() { return !editing || validEdit(editing.type, completeEdit(editing.type, selection)); },
    get edited() {
      return editing && cutting !== null;
    },
    get canUndoEdit() {
      return !!history.at(-1)?.before;
    },
    get editing() {
      return !!editing;
    },
    get placing() {
      return active && runner.t - lastPlace < 0.14;
    },
    get count() {
      return pieces.size;
    },
  };
}
