// Skins that came through the Manager System are already upright, in metres and
// named like the starter, so the game only has to light them.
import { prepareSkin } from "./outfits.mjs?v=82";
export const rarities = {
  common: { name: "Common", price: 500, colors: ["#b8c4d2", "#4a5668"] },
  uncommon: { name: "Uncommon", price: 800, colors: ["#8be06a", "#1f6b2c"] },
  rare: { name: "Rare", price: 1200, colors: ["#5cc3ff", "#14529c"] },
  epic: { name: "Epic", price: 1500, colors: ["#cf86ff", "#55239c"] },
  legendary: { name: "Legendary", price: 2000, colors: ["#ffb45a", "#96440f"] },
};
export function prepareMade(model) {
  prepareSkin(model, "made");
  model.traverse((o) => {
    // The soft glow comes from the picture. Plain colours glow in their own colour.
    if (o.isMesh && !o.material.map) o.material.emissive.copy(o.material.color).multiplyScalar(0.28);
  });
  return model;
}

// Pickaxes, back bling and gliders are already the right size and in the right place.
export function prepareItem(model) {
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.frustumCulled = false;
    if (!o.material.map) o.material.emissive.copy(o.material.color).multiplyScalar(0.12);
  });
  return model;
}

// ---------- items published from the Manager System ----------
const api = "/api/royale-skins";
let asked = 0, asking = null;
// The shop staff picked, if any. lineup.mjs decides whether it still counts.
export const shop = { saved: null };
// Changing the shop: on this computer that's a separate test shop, everywhere else
// the server checks for staff.
const local = globalThis.location && ["localhost", "127.0.0.1"].includes(location.hostname);
export async function manage(op, data = {}) {
  if (!local) return (await import("../src/control-client.js")).control("royaleSkins", { op, ...data });
  const r = await fetch(api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ op, ...data }) });
  const answer = await r.json().catch(() => ({ error: "Restart Nova's local server, then try again." }));
  if (!r.ok) throw Object.assign(Error(answer.error), { status: r.status });
  return answer;
}
// Adds published skins to the catalog. The game still starts when this fails.
export function stock(catalog, now = false) {
  if (!now && asking && Date.now() - asked < 45000) return asking;
  asked = Date.now();
  return (asking = fetch(api, { ...(now && { cache: "reload" }), signal: AbortSignal.timeout(5000) })
    .then((r) => (r.ok ? r.json() : { skins: [] }))
    .then((all) => { for (const skin of all.skins) admit(catalog, skin); shop.saved = all.shop ?? null;
      // Deleted while this page was open: off the shelf now, gone after a reload.
      for (const item of catalog.values()) if (item.made && !all.skins.some((s) => s.id === item.id)) item.retired = true;
    })
    .catch(() => {}));
}
export function admit(catalog, skin) {
  const old = catalog.get(skin.id);
  if (!/^made-[a-z-]{1,27}$/.test(skin.id) || !(skin.rarity in rarities) || !["skin", "tool", "pack", "glider"].includes(skin.type ?? "skin") || (old && !old.made)) return;
  // Skins taken out of the shop stay known, so people who bought them keep them.
  catalog.set(skin.id, { type: skin.type ?? "skin", id: skin.id, name: skin.name, file: "made", price: skin.price, retired: !skin.live, made: skin });
}
export const madePicture = (skin) => api + "?icon=" + skin.id + "&v=" + skin.icon;
export async function madeModel(loader, { file, parts, size, type }) {
  const pieces = await Promise.all(Array.from({ length: parts }, async (_, part) => {
    const r = await fetch(api + "?file=" + file + "&part=" + part);
    if (!r.ok) throw Error("This item could not be downloaded.");
    return new Uint8Array(await r.arrayBuffer());
  }));
  const all = new Uint8Array(pieces.reduce((n, p) => n + p.length, 0));
  if (all.length !== size) throw Error("This item arrived incomplete.");
  let at = 0;
  for (const p of pieces) { all.set(p, at); at += p.length; }
  return ((type ?? "skin") === "skin" ? prepareMade : prepareItem)((await loader.parseAsync(all.buffer, "")).scene);
}
