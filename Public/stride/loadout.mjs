import {bulletMarks} from "./impacts.mjs";
import { paint } from "./wraps.mjs?v=150";
import { prefs } from "./settings.mjs?v=150";
import * as T from "/vendor/three/three.module.min.js";
import { shotEffects } from "./shots.mjs?v=123";
import { magazine } from "./magazine.mjs?v=150";
import { throwKinds, WIND, OVER } from "./throws.mjs?v=1";
import { weaponModel } from "./weapon-model.mjs?v=150";

// Each miniature has a different authored origin and scale. Anchor positions
// below are fractions of the render bounds, independent of the GLB units.
const ranks = [["Legendary","Assault Rifle"],["Epic","SMG"],["Rare","SMG"],["Epic","Shotgun"],
  ["Uncommon","Shotgun"],["Epic","Shotgun"],["Legendary","Shotgun"],["Rare","Sniper Rifle"],
  ["Uncommon","Pistol"],["Rare","Burst Rifle"],["Epic","Marksman Rifle"],["Legendary","Minigun"],["Legendary","Rail Rifle"],
  ["Rare","Movement"],["Epic","Movement"],["Rare","Movement"],
  ["Rare","Shotgun"],["Epic","Revolver"],["Rare","Quiet SMG"],["Epic","Crossbow"],["Mythic","Assault Rifle"],["Mythic","Shotgun"],
  ["Common","SMG"],["Uncommon","Lever Rifle"],["Rare","Light Machine Gun"],["Epic","Grenade Launcher"],["Epic","Drum Shotgun"],["Legendary","Rocket Launcher"],["Mythic","Pulse Rifle"],
  ["Uncommon","Explosive"],["Epic","Healing"],["Rare","Healing"],["Rare","Movement"]];
// What the movement gear and the things you throw do. gadgets.mjs carries it out.
const notes = { boinger: "Throw it close by and it bounces you away", anchorline: "Shoot a wall and it pulls you there", skyplate: "Put it down and jump on to fly up", thunderegg: "Throw it. It goes off where it lands", splashflask: "Throw it and everyone it splashes gets 30", emberlamp: "Put it down and stay close. It heals for 20 seconds", galehorn: "Blow it and the wind throws you where you look" };
// Five weapons sit on the hotbar. The others wait in the backpack.
export const barSize = 5;
export const items = [
  ["scar", "SCAR", "Digit6", 0.85, 0.36, 0.11, 0.7, 0.025, 32, 0.16, 0x65d7ff],
  [
    "twin",
    "Twin Mag",
    "Digit7",
    0.59,
    0.3,
    0.13,
    0.72,
    0.19,
    18,
    0.085,
    0x50f9db,
  ],
  [
    "stinger",
    "Stinger",
    "Digit8",
    0.59,
    0.39,
    0.02,
    0.78,
    -0.01,
    22,
    0.105,
    0x7db5ff,
  ],
  [
    "thunder",
    "Thunder",
    "Digit9",
    0.84,
    0.28,
    -0.06,
    0.76,
    -0.06,
    99,
    0.79,
    0xb38dff,
  ],
  [
    "tac",
    "Tactical",
    "Digit0",
    0.76,
    0.32,
    -0.075,
    0.65,
    0,
    52,
    0.37,
    0xff847a,
  ],
  [
    "havoc",
    "Havoc",
    "KeyJ",
    0.74,
    0.28,
    -0.072,
    0.735,
    -0.08,
    84,
    0.62,
    0xd38aff,
  ],
  [
    "legendary",
    "Legendary",
    "KeyK",
    0.9,
    0.23,
    -0.056,
    0.6,
    0.02,
    112,
    0.91,
    0xffcd64,
  ],
  [
    "hunting",
    "Hunting",
    "KeyN",
    1.06,
    0.2,
    -0.025,
    0.49,
    -0.01,
    145,
    1.19,
    0x82ecae,
  ],
  // New ones go at the end: matches and saved hotbars know a gun by its number.
  // They have no key of their own, so you reach them from the inventory.
  ["sidekick", "Sidekick", "", .4, .18, -.14, .25, -.195, 28, .17, 0xffa04d],
  ["drumline", "Drumline", "", .82, .383, -.082, .63, -.033, 29, .36, 0x5aa5ff],
  ["pathfinder", "Pathfinder", "", 1, .322, -.067, .66, 0, 62, .43, 0x6fe0a5],
  ["whirlwind", "Whirlwind", "", .86, .056, -.115, .305, .24, 15, .07, 0xffa24a],
  ["skyrail", "Skyrail", "", .98, .31, -.103, .47, -.077, 98, .95, 0x8ff6ff],
  ["boinger", "Boinger", "", .3, .42, -.4, .58, -.4, 0, .8, 0xff9ac8],
  ["anchorline", "Anchorline", "", .62, .115, -.09, .445, -.07, 0, .7, 0x6fe0a5],
  ["skyplate", "Skyplate", "", .44, .12, 0, .3, -.07, 0, .9, 0x63f0ff],
  ["doorknocker", "Doorknocker", "", .78, .3, -.05, .69, 0, 118, .34, 0xff8f6a],
  ["longhorn", "Longhorn", "", .5, .11, -.1, .16, -.14, 58, .38, 0xffd27a],
  ["nightcap", "Nightcap", "", .66, .32, -.03, .52, -.1, 19, .09, 0xb99bff],
  ["thornbow", "Thornbow", "", .82, .36, -.06, .7, 0, 92, .3, 0x7fe08a],
  ["sunspear", "Sunspear", "", .88, .345, -.065, .74, .02, 35, .14, 0xffd65a],
  ["kingsroar", "Kingsroar", "", .84, .35, -.09, .74, -.03, 124, .86, 0xffb84a],
  ["rattletrap", "Rattletrap", "", .74, .398, -.075, .672, .008, 14, .095, 0xd9b48a],
  ["switchback", "Switchback", "", .9, .363, -.05, .678, .01, 58, .58, 0xe6b35a],
  ["ironside", "Ironside", "", .98, .281, -.099, .614, -.023, 24, .115, 0xb8c46a],
  ["cloudburst", "Cloudburst", "", .78, .351, -.167, .807, -.056, 80, .72, 0x4fd6d0],
  ["haymaker", "Haymaker", "", .86, .385, -.085, .751, .016, 56, .34, 0xff6a5a],
  ["skyhammer", "Skyhammer", "", 1.05, .43, -.134, .65, -.048, 110, .9, 0xffc85a],
  ["stormcaller", "Stormcaller", "", .88, .394, -.096, .739, .013, 29, .105, 0x7fe8ff],
  ["thunderegg", "Thunder Egg", "", .25, .4, -.5, .6, -.5, 0, .7, 0xff8a3a],
  ["splashflask", "Splash Flask", "", .24, .4, -.52, .6, -.52, 0, .8, 0x5ff0b0],
  ["emberlamp", "Ember Lamp", "", .3, .5, .56, .5, -.62, 0, .9, 0xffb04a],
  ["galehorn", "Gale Horn", "", .5, .14, -.02, .6, -.1, 0, .8, 0xa8f0ff],
].map(([id, name, code, size, x, y, x2, y2, damage, delay, tint], i) => ({
  id,
  name,
  code,
  size,
  damage,
  delay,
  tint,
  rarity: ranks[i][0],
  kind: ranks[i][1],
  wide: ["thunder","tac","havoc","legendary","doorknocker","kingsroar","haymaker"].includes(id),
  scope: id === "skyrail" || id === "pathfinder",
  // Zooms in as far as a scope would, but over the shoulder.
  long: id === "hunting",
  quiet: id === "nightcap" || id === "thornbow",
  burst: id === "drumline" ? 3 : 1,
  // Fires something you can see fly, instead of a bullet.
  launch: id === "cloudburst" || id === "skyhammer",
  gadget: id in notes, note: notes[id],
  right: new T.Vector3(0, y * size, (x - 0.5) * size),
  left: new T.Vector3(0, y2 * size, (x2 - 0.5) * size),
}));

// With a kit (battle royale) the hotbar only holds what has been picked up.
// A kit token is a weapon index, or the weapon count plus a supply index.
export function loadout(loader, actor, scene, practice, builds, wraps={}, kit=null, limited=false) {
  const all = kit ? [...items, ...kit.goods] : items;
  const ui = document.querySelector("#gear"),
    title = document.querySelector("#itemTitle");
  const kind = document.querySelector("#itemKind"), bag = document.querySelector("#bag"),
    wandSlot = document.querySelector("#wand"), mags = items.map(item => magazine(item.id));
  let selected = -1, order = limited?Array(barSize).fill(null):items.map((_, i) => i);
  // Remember the arrangement, but never one with a weapon missing from it.
  const keep = () => { if (!limited&&!order.includes(null)) try { localStorage.setItem("royale.hotbar", JSON.stringify(order)); } catch {} };
  try {
    const saved = JSON.parse(localStorage.getItem("royale.hotbar"));
    // Older arrangements end before the newest weapons. Those go in the backpack.
    if (!limited&&Array.isArray(saved) && [...saved].sort((a, b) => a - b).join() === order.slice(0, saved.length).join()) order = [...saved, ...order.slice(saved.length)];
  } catch {}
  const slots = (kit || limited ? items.slice(0, barSize) : items).map((item, i) => {
    const b = document.createElement("button");
    b.dataset.slot = i;
    b.type = "button";
    b.className = "slot";
    b.innerHTML = '<kbd' + (item.code ? ' data-bind="' + item.code + '"' : " hidden") + '></kbd><img alt=""><b></b>';
    (i < barSize ? ui : bag).append(b);
    return b;
  });
  const tokenAt = i => { const s = kit.slots[i]; return s ? s.kind === "gun" ? s.index : items.length + s.index : null; };
  const where = token => kit.slots.findIndex((_, i) => tokenAt(i) === token);
  function stock() {
    if (kit) return slots.forEach((b, i) => {
      const s = kit.slots[i], item = s && all[tokenAt(i)], img = b.querySelector("img");
      b.classList.toggle("bare", !s);
      b.setAttribute("aria-pressed", String(!!s && tokenAt(i) === selected));
      b.dataset.rarity = item?.rarity || "";
      b.setAttribute("aria-label", item?.name || "Empty slot");
      b.title = item ? item.name + (item.note ? " · " + item.note : "") : "Empty slot";
      img.hidden = !s; img.src = s ? item.icon || "./gear/" + item.id + ".png" : "data:,";
      b.lastChild.textContent = s ? s.kind === "gun" ? mags[s.index].ammo : s.n : "";
    });
    slots.forEach((b, i) => {
      const item = items[order[i]], img = b.querySelector("img");
      b.classList.toggle("bare", !item); img.hidden = !item;
      b.setAttribute("aria-pressed", String(!!item && order[i] === selected));
      if (!item) { b.dataset.rarity = ""; b.title = "Empty slot"; b.setAttribute("aria-label", "Empty slot"); img.src = "data:,"; b.lastChild.textContent = ""; return; }
      b.dataset.rarity = item.rarity;
      b.setAttribute("aria-label", item.name);
      b.title = item.name + " · " + (item.note || item.damage + " damage");
      img.src = "./gear/" + item.id + ".png";
      b.lastChild.textContent = mags[order[i]].ammo;
    });
  }
  stock();
  const cache = new Map();
  const count=document.querySelector("#ammo b"), max=document.querySelector("#ammo small"),
    hint=document.querySelector("#ammo em"), bar=document.querySelector("#ammo i"),
    sight=document.querySelector("#sight svg"), path=sight.querySelector("path");
  let lastLabel="", crossed="";
  // Aiming a rifle or SMG closes the sight into a small cross.
  const cross="M0 -8.5V-3 M0 3V8.5 M-8.5 0H-3 M3 0H8.5";
  let last = 0,
    shown = null,
    request = 0,
    cooldown = 0,
    pending = false,
    volley = 0,
    age = 1;
  const effects = shotEffects(scene);
  const mark=bulletMarks(scene);
  const origin = new T.Vector3(),
    dir = new T.Vector3(),
    end = new T.Vector3(),
    start = new T.Vector3();
  let channel = 0;
  if (kit) {
    kit.refresh = stock;
    kit.mags = mags;
    mags.forEach((mag, i) => {
      mag.reserve = () => kit.ammo[kit.guns[i].ammo];
      mag.draw = n => { const got = Math.min(n, mag.reserve()); kit.ammo[kit.guns[i].ammo] -= got; return got; };
    });
  }
  function fetchProp(item) {
    if (item.model && !cache.has(item.id)) {
      const root = new T.Group();
      root.add(item.model());
      root.visible = false;
      actor.add(root);
      cache.set(item.id, Promise.resolve({ root, item, rise: 0, pulse: 0, aim: 0, tip: new T.Vector3(),
        mag: { path: "M-9 0H9 M0 -9V9", fov: 46, progress: 0, capacity: 1, get ammo() { return kit.slots[where(all.indexOf(item))]?.n || 0; }, tick() {}, reload() {} } }));
    }
    if (!cache.has(item.id)) {
      cache.set(
        item.id,
        weaponModel(loader, item)
          .then(({shape: template, tip}) => {
            const shape = template.clone();
            const root = new T.Group();
            root.add(shape);
            root.visible = false;
            actor.add(root);
            return { root, item, rise: 0, pulse: 0, mag:mags[items.indexOf(item)], tip:tip.clone() };
          })
          .catch((err) => {
            cache.delete(item.id);
            throw err;
          }),
      );
    }
    return cache.get(item.id);
  }
  // Name what was just taken out, then clear the screen again.
  function name(text, note, rarity = "Common") {
    title.textContent = text;
    kind.textContent = note;
    const box = title.parentElement;
    box.dataset.rarity = rarity;
    box.getAnimations().forEach((a) => a.cancel());
    box.animate([{ opacity: 0, transform: "translateX(14px)" }, { opacity: 1, transform: "none", offset: .06 },
      { opacity: 1, offset: .86 }, { opacity: 0 }], { duration: 2900, fill: "forwards" });
  }
  function display() {
    const it = all[selected];
    wandSlot.setAttribute("aria-pressed", String(!it));
    slots.forEach((slot, i) =>
      slot.setAttribute("aria-pressed", String(selected >= 0 && (kit ? tokenAt(i) : order[i]) === selected)),
    );
    name(it ? it.name : wandSlot.title, it ? it.note || it.rarity + " " + it.kind : "Harvesting tool", it?.rarity);
    document.body.classList.toggle("armed", !!it);
    document.body.classList.toggle("healing", !!it?.model);
  }
  async function select(index) {
    if(limited&&index>=0&&!order.includes(index))return;
    if(shown){shown.mag.progress=0;shown.mend=0}
    channel=0;
    lastLabel="";
    selected = index;
    if (index >= 0) last = index;
    pending = false;
    volley = 0;
    age = 1;
    const ticket = ++request;
    display();
    if (index < 0) return;
    const item = all[index];
    if (shown?.item !== item) kind.textContent = "Loading…";
    try {
      const next = await fetchProp(item);
      if (ticket !== request) return;
      if (shown) shown.root.visible = false;
      shown = next;
      if(!item.model)paint(next.root.children[0],wraps[item.id]);
      path.setAttribute("d",crossed=shown.mag.path);
      shown.rise = shown.pulse = 0;
      display();
    } catch (error) {
      if (ticket !== request) return;
      selected = -1;
      display();
      name(item.name + " unavailable", "Select it again to retry");
      console.warn("Model failed to load", item.id, error);
    }
  }
  // One charge of something you throw or put down.
  function letGo(item, camera) {
    camera.getWorldDirection(dir); origin.copy(camera.position).addScaledVector(dir, Math.max(0, (this.sight || 0) - .1)); shown.root.localToWorld(start.copy(shown.tip));
    if (!this.onGadget?.(item, origin, dir, start)) { cooldown = .35; return false; }
    cooldown = Math.max(.05, item.delay - (throwKinds[item.id] === "lob" ? WIND : 0)); shown.mag.ammo--; age = 0; if (throwKinds[item.id] !== "lob") shown.pulse = 1;
    if (kit && !shown.mag.ammo) kit.spent?.(selected); return true;
  }
  function update(dt, camera) {
    cooldown = Math.max(0, cooldown - dt);
    age += dt;
    // A throw lets go once the arm comes forward, and goes where you look then.
    if (this.toss) {
      const toss = this.toss; toss.t += dt;
      if (toss.wait && (!this.held || shown.item !== toss.item)) this.toss = null;
      else if (toss.wait && toss.t >= WIND) { toss.wait = false; letGo.call(this, toss.item, camera); this.toss = toss; }
      else if (toss.t >= OVER) this.toss = null;
    }
    if (shown) {
      const mag=shown.mag;
      const before=mag.progress;
      if(this.held)mag.tick(dt);
      if(mag.progress>before)practice.handle?.(shown.item,before<=.0011?0:before,mag.progress);
      if(pending && !mag.ammo && !mag.progress && !shown.item.model && !cooldown ){practice.dry?.();pending=false}
      // Sprinting can interrupt a reload. It starts over once you slow down.
      if(this.sprinting && prefs.sprintCancels)mag.progress=0;
      else if(this.held && !mag.ammo && !cooldown && prefs.autoReload)mag.reload();
      shown.pulse = Math.max(0, shown.pulse - dt / (shown.item.wide ? .36 : .145));
      const aimed = this.held && !mag.progress && (this.focused || age < 0.54);
      shown.aim = T.MathUtils.lerp(
        shown.aim ?? 0,
        Number(aimed),
        1 - Math.exp(-dt * (aimed ? 24 : 9)),
      );
    }
    // Healing takes a moment. Putting the item away or shooting stops it.
    if (shown?.item.model) {
      if (this.held && pending && !channel && kit.ready(shown.item)) channel = .0001;
      pending = false;
      if (channel && this.held) {
        channel += dt;
        if (channel >= shown.item.seconds) { channel = 0; kit.used(shown.item); }
      } else channel = 0;
      shown.mend = channel / (shown.item.seconds || 1);
      kit.progress(shown.mend, shown.item);
    } else if (kit) kit.progress(0);
    if (
      pending &&
      !builds.active &&
      selected >= 0 &&
      shown?.item === all[selected] &&
      shown.mag.ammo && !shown.mag.progress &&
      !cooldown
    ) {
      pending = false;
      const { item, root } = shown;
      camera.getWorldDirection(dir);
      // Shots start beside the player, never at a camera behind a wall.
      origin.copy(camera.position).addScaledVector(dir, Math.max(0, (this.sight || 0) - .1));
      if (item.gadget) {
        const how = throwKinds[item.id];
        if (how === "lob") { this.toss = { t: 0, kind: how, wait: true, item }; cooldown = WIND + .1; }
        // Nothing to grab or no room to put it down: keep the charge.
        else if (letGo.call(this, item, camera) && how) this.toss = { t: 0, kind: how, item };
        age = 0;
        return effects.update(dt, null);
      }
      if (item.launch) {
        root.localToWorld(start.copy(shown.tip));
        if (!this.onGadget?.(item, origin, dir, start)) { cooldown = .35; return effects.update(dt, null); }
        cooldown = item.delay; shown.pulse = 1; shown.mag.ammo--; age = 0;
        this.onFire?.(item); practice.shot?.(item); end.copy(start).addScaledVector(dir, 2.5);
        effects.burst(start, end, camera, false); practice.onShot?.(start, end);
        return effects.update(0, start);
      }
      // A burst rifle empties a few rounds in a row before it waits.
      volley = item.burst > 1 && shown.mag.ammo > 1 ? (volley + 1) % item.burst : 0;
      cooldown = volley ? .065 : item.delay;
      if (volley) pending = true;
      shown.mag.ammo--;
      shown.pulse = 1;
      end.copy(origin).addScaledVector(dir, kit ? kit.guns[selected].reach : 90);
      const floor=practice.floorHit?.(origin,dir,origin.distanceTo(end));
      if(floor)end.copy(floor.point);
      const result = practice.pulse(origin, end, item.damage, builds, selected);
      this.onFire?.(item);
      practice.shot?.(item);
      if (result) {
        end.copy(result.point);
      }
      if(result?.normal && result.left>0)mark(end,result.normal,result.surface,result.parent);
      else if(!result && floor && end.distanceToSquared(floor.point)<.00001)mark(end,floor.normal);
      // Numbers are for players only. Walls just show their health bar.
      if (result?.key !== undefined && prefs.damage !== "Off")
        practice.fx?.number(result.key, result.where, result.damage, result.tone ?? "body");
      root.localToWorld(start.copy(shown.tip));
      effects.burst(start,end,camera,item.wide);
      practice.onShot?.(start,end);
      age = 0;
    }
    if(this.held){
      const {mag,pulse,root,tip}=shown;
      const label=shown.item.model?"Hold fire to use":kit&&shown.item.gadget?"":mag.progress?"Reloading":kit&&!mag.ammo&&!mag.reserve()?"Out of ammo":mag.ammo<mag.capacity&&(!kit||mag.reserve())?this.reloadKey+" reload":"";
      const signature=shown.item.id+label+mag.ammo+(kit?"/"+mag.reserve?.():"");
      if(signature!==lastLabel){
        count.textContent=mag.ammo;
        max.textContent=kit?mag.reserve?.()??"":"∞";
        const slot=slots[kit?where(selected):order.indexOf(selected)];
        if(slot)slot.lastChild.textContent=mag.ammo;
        hint.textContent=label;
        lastLabel=signature;
      }
      bar.style.transform="scaleX("+(mag.progress || mag.ammo/mag.capacity)+")";
      const close=this.focused&&shown.aim>.5&&!shown.item.wide&&!shown.item.model&&!this.scoped, shape=close?cross:mag.path;
      if(shape!==crossed)path.setAttribute("d",crossed=shape);
      sight.parentElement.classList.toggle("close",close);
      sight.style.transform="scale("+(1+.37*pulse-.22*shown.aim*!close)+")";
      if(age<.08)root.localToWorld(start.copy(tip));
    }
    effects.update(dt===0?0:Math.min(age,dt),this.held?start:null);

  }
  display();
  return {
    // Prepare the weapons one by one while you already play.
    async warmQuietly(renderer, camera) {
      const nextFrame = () => new Promise(done => requestAnimationFrame(done));
      for (const item of items) {
        try {
          const {root} = await fetchProp(item), shape = root.children[0], group = new T.Group();
          paint(shape, wraps[item.id]);
          group.add(shape.clone());
          await renderer.compileAsync(group, camera, scene);
          const pictures = new Set();
          group.traverse(o => { for (const m of [o.material].flat()) if (m) for (const v of Object.values(m)) if (v?.isTexture && v.image) pictures.add(v); });
          for (const texture of pictures) { await nextFrame(); renderer.initTexture(texture); }
        } catch (error) { console.warn("Could not prepare", item.id, error); }
        await nextFrame();
      }
      // The healing items too, so the first sip never holds up a frame.
      for (const item of kit?.goods ?? []) {
        try {
          const {root} = await fetchProp(item), group = new T.Group(); root.children[0].userData.remedy?.prepare(); group.add(root.children[0].clone());
          await renderer.compileAsync(group, camera, scene);
        } catch (error) { console.warn("Could not prepare", item.id, error); }
        await nextFrame();
      }
    },
    async warm(renderer, camera) {
      // Prepare only arena loadouts, while the loading screen still covers the canvas.
      const display = new T.Group();
      camera.updateMatrixWorld();
      display.position.set(0, 0, -3).applyMatrix4(camera.matrixWorld);
      display.quaternion.copy(camera.quaternion);
      const ready = await Promise.allSettled(items.map(item => fetchProp(item)));
      for (const result of ready) {
        if (result.status !== "fulfilled") continue;
        const {root, item} = result.value;
        const shape = root.children[0];
        display.add(shape.clone());
        paint(shape, wraps[item.id]);
        if (wraps[item.id]) display.add(shape.clone());
      }
      scene.add(display);
      try {
        await renderer.compileAsync(display, camera, scene);
        renderer.render(scene, camera);
      } finally {
        display.removeFromParent();
      }
    },
    reloadKey:"R",
    // Which weapon a hotbar key holds. A backpack key trades places with
    // the weapon in hand, so pressing it again puts everything back.
    pick(position) {
      if(limited)return order[position]??null;
      if (kit) return position < barSize ? tokenAt(position) : null;
      if (position >= barSize) {
        if (order[position] === null) return null;
        const hand = Math.max(0, order.slice(0, barSize).includes(null) ? order.indexOf(null) : order.indexOf(selected >= 0 ? selected : last));
        const to = hand < barSize ? hand : 0;
        [order[to], order[position]] = [order[position], order[to]];
        keep();
        stock();
        position = to;
      }
      return order[position];
    },
    // Scroll through the five hotbar weapons.
    beside(step) {
      if(limited){const held=order.filter(i=>i!==null);if(!held.length)return -1;const at=held.indexOf(selected);return held[(at<0?(step>0?0:held.length-1):(at+step+held.length)%held.length)]}
      if (kit) {
        const at = selected < 0 ? (step > 0 ? -1 : barSize) : where(selected);
        for (let n = 1; n <= barSize; n++) { const token = tokenAt((at + step * n + barSize * 4) % barSize); if (token !== null) return token; }
        return -1;
      }
      const at = order.indexOf(selected);
      for (let n = 0; n < barSize; n++) {
        const to = order[((at < 0 ? (step > 0 ? 0 : barSize - 1) : at + step) + n * step + barSize * 4) % barSize];
        if (to !== null) return to;
      }
      return -1;
    },
    reload(){
      if(!this.held)return;
      pending=false;
      shown.mag.reload();
    },
    preparePose(dt,camera){
      const target=this.held && this.focused && !shown.item.model && !shown.mag.progress?shown.mag.fov:(this.hipFov??53);
      if(camera.fov!==target){
        camera.fov=T.MathUtils.lerp(camera.fov,target,1-Math.exp(-16*dt));
        if(Math.abs(camera.fov-target)<.02)camera.fov=target;
        camera.updateProjectionMatrix();
      }
      if(pending && this.held && !cooldown && shown.mag.ammo && !shown.mag.progress){
        shown.aim=Math.max(shown.aim ?? 0,.92);
        shown.rise=1;
      }
    },
    select,
    update,
    get selected() {
      return selected;
    },
    get last() {
      if (kit ? where(last) < 0 : !order.includes(last)) return this.beside(1);
      return last;
    },
    get scoped() { return !!items[this.selected]?.scope; },
    toss: null,
    // Looking through the glass right now, and how ready the next shot is.
    get scoping() { return this.held && this.focused && this.scoped && !shown.mag.progress; },
    get charge() { return shown?.mag?.ammo ? Math.max(0, 1 - cooldown / (shown.item.delay || 1)) : 0; },
    get held() {
      return selected >= 0 && !!shown && shown.item === all[selected] && !builds.active;
    },
    get model() {
      return shown;
    },
    get using() { return channel > 0; },
    // The inventory rearranges these. A null is a slot you emptied.
    get order() { return order; }, mags,
    swap(a, b) { if(limited&&(a<0||b<0||a>=barSize||b>=barSize))return;[order[a], order[b]] = [order[b], order[a]]; keep(); stock(); },
    put(at, index) { if (!Number.isInteger(at) || at < 0 || at >= order.length) return; order[at] = index; keep(); stock(); },
    refill() { if(limited){order.fill(null);stock();return}for (let i = 0; i < items.length; i++) if (!order.includes(i)) order[order.indexOf(null)] = i; stock(); },
    kit,
    focused: false,
    sight: 0,
    sprinting: false,
    cancel() {
      this.toss=null;
      if(shown)shown.mag.progress=0;
      pending = false;
      channel = 0;
      this.focused = false;
    },
    use() {
      if (selected >= 0 && !builds.active && !cooldown && !shown?.mag.progress) pending = true;
    },
  };
}
