// The inventory for Playground, 1v1 and The Pit. Ammo and materials never run
// out there, but you can still rearrange your weapons, put them on the ground
// and pick them up again. Battle royale has its own rules in royale.mjs.
import * as T from "/vendor/three/three.module.min.js";
import { GLTFLoader } from "/vendor/three/addons/loaders/GLTFLoader.js";
import { items } from "./loadout.mjs?v=87";
import { weaponModel } from "./weapon-model.mjs";
import { inventory } from "./inventory.mjs?v=86";
import { trinket } from "./goods.mjs?v=85";
import * as R from "./rules.mjs?v=4";

const { sin, cos, hypot, abs, PI, min } = Math, MOST = 40;
const colors = { Common: 0xc4ccd8, Uncommon: 0x5fd13a, Rare: 0x36a0ff, Epic: 0xb55cff, Legendary: 0xffa03a };
export function pack({ scene, runner, gear, builds, practice, equip, panel, closeKey, useKey, floats, pads }) {
  const prompt = document.createElement("div"); prompt.id = "islePrompt"; prompt.hidden = true; document.body.append(prompt);
  const kit = {
    get slots() { return gear.order.map((index) => index === null ? null : { kind: "gun", index }); },
    mats: { wood: Infinity, brick: Infinity, metal: Infinity }, ammo: { light: Infinity, medium: Infinity, shells: Infinity, heavy: Infinity },
    mags: gear.mags, guns: R.guns, goods: [],
  };
  const bag = inventory({ kit, items, rules: R, drop, panel, closeKey, equip, move(a, b) { gear.swap(a, b); } });
  const loader = new GLTFLoader(), lying = new Set(); let turn = 0, focus = null;
  const icons = new Map(), textures = new T.TextureLoader();
  function stationIcon(index) {
    if (!icons.has(index)) {
      const map = textures.load("./gear/" + items[index].id + ".png");
      map.colorSpace = T.SRGBColorSpace;
      icons.set(index, new T.SpriteMaterial({map, depthWrite:false}));
    }
    const icon = new T.Sprite(icons.get(index));
    icon.scale.setScalar(1.15);
    return icon;
  }
  const rings = new Map(), ringOf = (rarity) => { if (!rings.has(rarity)) rings.set(rarity, new T.Mesh(new T.RingGeometry(.3, .36, 24).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: colors[rarity], transparent: true, opacity: .8, depthWrite: false, side: T.DoubleSide }))); return rings.get(rarity).clone(); };
  const label = (it) => it.kind === "gun" ? items[it.index].name : it.kind === "ammo" ? R.ammoNames[it.type] : R.materials[R.matOf(it)];
  const rarity = (it) => it.kind === "gun" ? items[it.index].rarity : "Common";
  function lay(item,point=null) {
    const a = runner.yaw + [0, .5, -.5, 1, -1, 1.5, -1.5][turn++ % 7], from = point?new T.Vector3(...point):runner.pos.clone(), g = new T.Group(), spin = new T.Group(), ring = ringOf(rarity(item));
    ring.position.y = .04; spin.position.y = .42; g.add(ring, spin); scene.add(g);
    if (point) spin.add(stationIcon(item.index));
    else if (item.kind === "gun") weaponModel(loader,items[item.index]).then(({shape}) => spin.add(shape.clone())).catch(() => {});
    else { const m = trinket(item.kind === "ammo" ? item.type : R.matOf(item)); m.scale.setScalar(.46); spin.add(m); }
    lying.add({ item, g, spin, from, station:!!point,x: from.x + (point?0:sin(a)*1.35), y: from.y, z: from.z + (point?0:cos(a)*1.35), t: 0, v: 0, left: true });
    if (lying.size > MOST) for (const old of lying) if (old.item.kind !== "gun") { lift(old); break; }
  }
  function stockPads(){for(const [x,y,z] of pads||[])items.forEach((_,i)=>lay({kind:"gun",index:i,clip:gear.mags[i].capacity},[x+(i%4-1.5)*2.2,y,z+(Math.floor(i/4)-.5)*2.5]))}
 stockPads();
 function lift(it) { it.g.removeFromParent(); lying.delete(it); if (focus === it) focus = null; return it.item; }
  function drop(kind, id, n) {
    if (kind === "slot") {
      const index = gear.order[id]; if (index == null) return; const held = gear.selected === index;
      gear.put(id, null); if (held) equip(-1); lay({ kind: "gun", index, clip: gear.mags[index].ammo });
    } else { n = min(n, 500); lay(kind === "ammo" ? { kind: "ammo", type: id, n } : R.mats(id, n)); }
    practice.cue("draw");
  }
  function interact() {
    if (!focus) return false; const { item } = focus, at = gear.order.indexOf(null); if(pads&&(at<0||gear.order.includes(item.index)))return true; if(!focus.station)lift(focus);
    gear.mags[item.index].ammo = item.clip; gear.put(at < 0 ? 0 : at, item.index); bag.refresh(); practice.cue("draw"); if (gear.selected < 0 && !builds.active && at < 5) equip(item.index); return true;
  }
  const a = new T.Vector3(), b = new T.Vector3();
  return {
    toggle() { if (bag.open) bag.close(); else bag.show(gear.order.indexOf(gear.selected)); },
    close: bag.close, interact, get lying() { return lying.size; },
    // A fresh start: everything on the ground goes back where it came from.
    restore() { if (bag.open) bag.close(); if (!lying.size && !gear.order.includes(null)) return; for (const it of [...lying]) if (!it.station) lift(it); gear.refill(); },
    update(dt) {
      focus = null; let best = 2.1;
      for (const it of lying) {
        it.t += dt;
        if (it.station) {
          const dx = it.x - runner.pos.x, dz = it.z - runner.pos.z;
          it.g.visible = dx * dx + dz * dz < 48 * 48;
          if (!it.g.visible) continue;
        }
        const k = min(1, it.t / .42), hop = sin(k * PI) * .7;
        // Nothing may hang in the air once the piece below it is gone.
        if (floats && k === 1 && it.y > 0) { if (builds.between(a.set(it.x, it.y + .2, it.z), b.set(it.x, it.y - .16, it.z))) it.v = 0; else { it.v += 18 * dt; it.y = Math.max(0, it.y - it.v * dt); } }
        it.g.position.set(it.from.x + (it.x - it.from.x) * k, it.from.y + (it.y - it.from.y) * k + hop, it.from.z + (it.z - it.from.z) * k);
        it.spin.rotation.y = it.t * 1.3; it.spin.position.y = .42 + sin(it.t * 2.4) * .05;
        const d = hypot(it.x - runner.pos.x, it.z - runner.pos.z), level = abs(it.y - runner.pos.y) < 1.7;
        if (it.item.kind === "gun") { if (level && k === 1 && d < best) { best = d; focus = it; } }
        else if (it.left) { if (d > 1.8) it.left = false; } else if (level && d < 1.5) { lift(it); practice.cue("draw"); }
      }
      const text = focus && !bag.open ? (pads&&gear.order.includes(focus.item.index)?"Already carrying ":pads&&!gear.order.includes(null)?"Full · drop an item for ":"Pick up ") + label(focus.item) : "", key = text && (document.body.classList.contains("padLook") ? "X" : useKey());
      if (prompt.dataset.text !== text + key) { prompt.dataset.text = text + key; prompt.dataset.rarity = text ? rarity(focus.item) : ""; const k = document.createElement("kbd"), s = document.createElement("span"); k.textContent = key; s.textContent = text; prompt.replaceChildren(k, s); prompt.hidden = !text; }
    },
  };
}
