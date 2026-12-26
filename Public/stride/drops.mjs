// How loot looks while it lies on the ground, how it flies out of a chest and
// into your pockets, and the card that says what you are about to pick up.
import * as T from "/vendor/three/three.module.min.js";
const { sin, cos, PI, min, max } = Math, clamp = (v) => max(0, min(1, v));
export const tones = { Common: 0xc9d6e6, Uncommon: 0x3fe32b, Rare: 0x2b97ff, Epic: 0xb646ff, Legendary: 0xff9a1f, Mythic: 0xffe14a };
// How brightly each rarity lights up the floor.
const power = { Common: .3, Uncommon: .78, Rare: .8, Epic: .82, Legendary: .86, Mythic: .95 };
export const FLIGHT = 560;

let soft; const rimmed = new Map(), inks = new Map();
function spot() {
  if (soft) return soft; const c = document.createElement("canvas"); c.width = c.height = 128; const x = c.getContext("2d"), f = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [at, v] of [[0, "#ffffffff"], [.3, "#ffffff9c"], [.62, "#ffffff36"], [1, "#ffffff00"]]) f.addColorStop(at, v); x.fillStyle = f; x.fillRect(0, 0, 128, 128); return soft = new T.CanvasTexture(c);
}
// A copy of a material that glows along its edges in the colour of its rarity.
function rim(source, rarity) {
  const key = source.uuid + rarity; if (rimmed.has(key)) return rimmed.get(key);
  const m = source.clone(), before = source.onBeforeCompile, name = source.customProgramCacheKey(), tone = { value: new T.Color(tones[rarity]) }, strength = { value: rarity === "Common" ? .3 : 1 };
  m.onBeforeCompile = (s, r) => {
    before.call(source, s, r); s.uniforms.rimTone = tone; s.uniforms.rimPower = strength;
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 rimTone;uniform float rimPower;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n{float edge=1.-abs(dot(normalize(vViewPosition),normal));totalEmissiveRadiance+=rimTone*rimPower*(.1+1.25*edge*edge);}");
  };
  m.customProgramCacheKey = () => name + "|rim"; rimmed.set(key, m); return m;
}
export function tinted(model, rarity) { model.traverse((o) => { if (o.isMesh && !o.material.isMeshBasicMaterial && !o.material.transparent) o.material = rim(o.material, rarity); }); return model; }
const ink = (rarity, floor) => { const key = rarity + floor; if (!inks.has(key)) inks.set(key, floor ? new T.MeshBasicMaterial({ map: spot(), color: tones[rarity], transparent: true, opacity: power[rarity], depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }) : new T.SpriteMaterial({ map: spot(), color: tones[rarity], transparent: true, opacity: power[rarity] * .42, blending: T.AdditiveBlending, depthWrite: false })); return inks.get(key); };
let sheet;
// kind: gun, supply, ammo or mats. seed gives every item its own angle.
export function groundLook(kind, rarity, seed = 0) {
  const root = new T.Group(), spin = new T.Group(), prize = kind === "gun" || kind === "supply", pool = new T.Mesh(sheet ??= new T.PlaneGeometry(2.5, 2.5).rotateX(-PI / 2), ink(rarity, true)); pool.position.y = .035; pool.renderOrder = 1; root.add(pool, spin);
  spin.rotation.order = "YXZ"; let halo = null; if (prize) { halo = new T.Sprite(ink(rarity, false)); halo.scale.set(1.5, 1.1, 1); halo.position.y = .36; root.add(halo); }
  const own = seed * 2.399 % (PI * 2), wide = kind === "gun" ? 1 : kind === "supply" ? .74 : .4;
  return {
    root, spin, prize,
    add(model) { spin.add(tinted(model, rarity)); return this; },
    // t: seconds. k: how far it has flown, 1 once it lies still.
    update(t, k = 1) {
      const air = k < 1 ? 1 - k : 0, tumble = air * air * 9; pool.scale.setScalar(max(.001, wide * (.94 + .06 * sin(t * 2.2 + own)) * k * k)); if (halo) halo.visible = k > .25;
      // Guns hang just off the floor, tipped so you see their side.
      if (kind === "gun") { spin.position.y = .36 + .035 * sin(t * 1.7 + own); spin.rotation.set(-.2 + tumble * .7, own + .22 * sin(t * .55 + own) + tumble, -.62); }
      else if (kind === "supply") { spin.position.y = .33 + .03 * sin(t * 1.7 + own); spin.rotation.set(.16 + tumble * .6, own + t * .7 + tumble, .14); }
      // Ammo and materials lie flat.
      else { spin.position.y = kind === "ammo" ? .185 : .165; spin.rotation.set(tumble * .8, own + tumble, 0); }
      const grow = .45 + .55 * clamp(k * 2.2); spin.scale.setScalar(grow);
    },
  };
}
// Where something is on its way from a to b, with one small bounce at the end.
export function arc(k, high = 1.25) { const go = min(1, k / .78), hop = k < .78 ? sin(go * PI) * high : sin((k - .78) / .22 * PI) * .12; return { along: 1 - (1 - go) ** 1.35, hop }; }

const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
// verb: what the key does. icon and count: the ammo in it, or how many.
export function card(prompt, { key, verb, name, rarity = "", icon = "", count = "" }) {
  const id = [key, verb, name, rarity, icon, count].join("|"); prompt.hidden = false; if (prompt.dataset.text === id) return;
  prompt.dataset.text = id; prompt.dataset.rarity = rarity; prompt.className = "lootCard";
  const left = node("span", "use"), right = node("span", "what"), line = node("span", "facts"); if (key) left.append(node("kbd", "", key)); left.append(node("em", "", verb));
  if (rarity) line.append(node("b", "", "(" + rarity + ")")); if (count !== "") { const n = node("i"); if (icon) { const pic = node("img"); pic.src = icon; pic.alt = ""; n.append(pic); } n.append("×" + count); line.append(n); }
  right.append(node("strong", "", name)); if (line.childNodes.length) right.append(line); prompt.replaceChildren(left, right);
}
// Back to a plain "key and text" prompt.
export function plain(prompt, key, text) { const id = key + "|" + text; prompt.hidden = false; if (prompt.dataset.text === id) return; prompt.dataset.text = id; prompt.dataset.rarity = ""; prompt.className = ""; prompt.style.left = prompt.style.top = ""; prompt.replaceChildren(node("kbd", "", key), node("span", "", text)); }
// Keep the card beside the thing it is about, but clear of the feed on the left
// and the bars along the bottom, also when the thing is out of view.
const point = new T.Vector3();
export function beside(px, py, w, h, own, behind = false) {
  const left = behind ? w / 2 + 44 : px + min(64, w * .05), top = behind ? h * .54 : py - 34, edge = w > 760 ? w * .3 : 12;
  return [Math.round(max(edge, min(max(edge, w - own - 12), left))), Math.round(max(h * .2, min(h * .64, top)))];
}
export function follow(prompt, camera, x, y, z) {
  point.set(x, y, z).project(camera); const w = innerWidth, h = innerHeight, [left, top] = beside((point.x + 1) / 2 * w, (1 - point.y) / 2 * h, w, h, prompt.offsetWidth || 220, point.z > 1);
  prompt.style.left = left + "px"; prompt.style.top = top + "px";
}
