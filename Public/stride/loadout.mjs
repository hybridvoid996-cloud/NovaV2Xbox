import { paint } from "./wraps.mjs";
import { prefs } from "./settings.mjs?v=80";
import * as T from "/vendor/three/three.module.min.js";
import { shotEffects } from "./shots.mjs?v=57";
import { magazine, flashPoint } from "./magazine.mjs?v=44";
import { propGeometry } from "./props.mjs";

// Each miniature has a different authored origin and scale. Anchor positions
// below are fractions of the render bounds, independent of the GLB units.
const ranks = [["Legendary","Assault Rifle"],["Epic","SMG"],["Rare","SMG"],["Epic","Shotgun"],
  ["Uncommon","Shotgun"],["Epic","Shotgun"],["Legendary","Shotgun"],["Rare","Sniper Rifle"]];
// Five weapons sit on the hotbar. The other three wait in the backpack.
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
  wide: ["thunder","tac","havoc","legendary"].includes(id),
  right: new T.Vector3(0, y * size, (x - 0.5) * size),
  left: new T.Vector3(0, y2 * size, (x2 - 0.5) * size),
}));

export function loadout(loader, actor, scene, practice, builds, wraps={}) {
  const ui = document.querySelector("#gear"),
    title = document.querySelector("#itemTitle"),
    hit = document.querySelector("#damage");
  const kind = document.querySelector("#itemKind"), bag = document.querySelector("#bag"),
    wandSlot = document.querySelector("#wand"), mags = items.map(item => magazine(item.id));
  let order = items.map((_, i) => i);
  try {
    const saved = JSON.parse(localStorage.getItem("royale.hotbar"));
    if (Array.isArray(saved) && [...saved].sort((a, b) => a - b).join() === order.join()) order = saved;
  } catch {}
  const slots = items.map((item, i) => {
    const b = document.createElement("button");
    b.dataset.slot = i;
    b.type = "button";
    b.className = "slot";
    b.innerHTML = '<kbd data-bind="' + item.code + '"></kbd><img alt=""><b></b>';
    (i < barSize ? ui : bag).append(b);
    return b;
  });
  function stock() {
    slots.forEach((b, i) => {
      const item = items[order[i]];
      b.dataset.rarity = item.rarity;
      b.setAttribute("aria-label", item.name);
      b.title = item.name + " · " + item.damage + " damage";
      b.querySelector("img").src = "./gear/" + item.id + ".png";
      b.lastChild.textContent = mags[order[i]].ammo;
    });
  }
  stock();
  const cache = new Map();
  const count=document.querySelector("#ammo b"), max=document.querySelector("#ammo small"),
    hint=document.querySelector("#ammo em"), bar=document.querySelector("#ammo i"),
    sight=document.querySelector("#sight svg"), path=sight.querySelector("path");
  let lastLabel="";
  let selected = -1,
    last = 0,
    shown = null,
    request = 0,
    cooldown = 0,
    pending = false,
    age = 1,
    total = 0,
    lastHit = 0;
  const effects = shotEffects(scene);
  const origin = new T.Vector3(),
    dir = new T.Vector3(),
    end = new T.Vector3(),
    start = new T.Vector3();
  function fetchProp(item) {
    if (!cache.has(item.id)) {
      cache.set(
        item.id,
        loader
          .loadAsync("./gear/" + item.id + ".glb")
          .then(({ scene: src }) => {
            const shape = propGeometry(src);
            shape.scale.setScalar(item.size);
            const root = new T.Group();
            root.add(shape);
            root.visible = false;
            actor.add(root);
            return { root, item, rise: 0, pulse: 0, mag:mags[items.indexOf(item)], tip:flashPoint(shape) };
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
    const it = items[selected];
    wandSlot.setAttribute("aria-pressed", String(!it));
    slots.forEach((slot, i) =>
      slot.setAttribute("aria-pressed", String(selected >= 0 && order[i] === selected)),
    );
    name(it ? it.name : wandSlot.title, it ? it.rarity + " " + it.kind : "Harvesting tool", it?.rarity);
    document.body.classList.toggle("armed", !!it);
  }
  async function select(index) {
    if(shown)shown.mag.progress=0;
    lastLabel="";
    selected = index;
    if (index >= 0) last = index;
    pending = false;
    age = 1;
    const ticket = ++request;
    display();
    if (index < 0) return;
    const item = items[index];
    if (shown?.item !== item) kind.textContent = "Loading…";
    try {
      const next = await fetchProp(item);
      if (ticket !== request) return;
      if (shown) shown.root.visible = false;
      shown = next;
      paint(next.root.children[0],wraps[item.id]);
      path.setAttribute("d",shown.mag.path);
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
  function update(dt, camera) {
    cooldown = Math.max(0, cooldown - dt);
    age += dt;
    if (shown) {
      const mag=shown.mag;
      if(this.held)mag.tick(dt);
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
    if (
      pending &&
      !builds.active &&
      selected >= 0 &&
      shown?.item === items[selected] &&
      shown.mag.ammo && !shown.mag.progress &&
      !cooldown
    ) {
      pending = false;
      const { item, root } = shown;
      cooldown = item.delay;
      shown.mag.ammo--;
      shown.pulse = 1;
      camera.getWorldDirection(dir);
      origin.copy(camera.position);
      end.copy(origin).addScaledVector(dir, 90);
      const result = practice.pulse(origin, end, item.damage, builds);
      this.onFire?.(item);
      if (result) {
        end.copy(result.point);
        const now = performance.now();
        total = prefs.damage === "Cumulative" && now - lastHit < 1400 ? total + result.damage : result.damage;
        lastHit = now;
      }
      if (result && prefs.damage !== "Off") {
        hit.textContent =
          total +
          "  ·  " +
          (result.left ? result.left + " HP" : "BREAK");
        hit.getAnimations().forEach((a) => a.cancel());
        hit.animate(
          [
            { opacity: 1, transform: "translate(-50%,0) scale(1.15)" },
            { opacity: 1, offset: 0.6 },
            { opacity: 0, transform: "translate(-50%,-22px)" },
          ],
          { duration: 630 },
        );
      }
      root.localToWorld(start.copy(shown.tip));
      effects.burst(start,end,camera,item.wide);
      practice.onShot?.(start,end);
      age = 0;
    }
    if(this.held){
      const {mag,pulse,root,tip}=shown;
      const label=mag.progress?"Reloading":mag.ammo<mag.capacity?this.reloadKey+" reload":"";
      const signature=shown.item.id+label+mag.ammo;
      if(signature!==lastLabel){
        count.textContent=mag.ammo;
        max.textContent="∞";
        slots[order.indexOf(selected)].lastChild.textContent=mag.ammo;
        hint.textContent=label;
        lastLabel=signature;
      }
      bar.style.transform="scaleX("+(mag.progress || mag.ammo/mag.capacity)+")";
      sight.style.transform="scale("+(1+.37*pulse-.22*shown.aim)+")";
      if(age<.08)root.localToWorld(start.copy(tip));
    }
    effects.update(dt===0?0:Math.min(age,dt),this.held?start:null);

  }
  display();
  return {
    reloadKey:"R",
    // Which weapon a hotbar key holds. A backpack key trades places with
    // the weapon in hand, so pressing it again puts everything back.
    pick(position) {
      if (position >= barSize) {
        const hand = Math.max(0, order.indexOf(selected >= 0 ? selected : last));
        const to = hand < barSize ? hand : 0;
        [order[to], order[position]] = [order[position], order[to]];
        try { localStorage.setItem("royale.hotbar", JSON.stringify(order)); } catch {}
        stock();
        position = to;
      }
      return order[position];
    },
    // Scroll through the five hotbar weapons.
    beside(step) {
      const at = order.indexOf(selected);
      return order[at < 0 ? (step > 0 ? 0 : barSize - 1) : (at + step + barSize) % barSize];
    },
    reload(){
      if(!this.held)return;
      pending=false;
      shown.mag.reload();
    },
    preparePose(dt,camera){
      const target=this.held && this.focused && !shown.mag.progress?shown.mag.fov:(this.hipFov??53);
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
      return last;
    },
    get held() {
      return selected >= 0 && shown?.item === items[selected] && !builds.active;
    },
    get model() {
      return shown;
    },
    focused: false,
    sprinting: false,
    cancel() {
      if(shown)shown.mag.progress=0;
      pending = false;
      this.focused = false;
    },
    use() {
      if (selected >= 0 && !builds.active && !cooldown && !shown?.mag.progress) pending = true;
    },
  };
}
