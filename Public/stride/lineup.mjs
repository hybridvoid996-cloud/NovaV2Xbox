// What the Item Shop sells today: ten random items of each kind, the same for
// everyone, unless staff picked the items themselves.
export const kinds = { skin: "Outfits", tool: "Pickaxes", pack: "Back bling", glider: "Gliders", emote: "Emotes", wrap: "Wraps" };
export const each = 10;
export const today = (now = Date.now()) => Math.floor(now / 864e5);
export const forSale = (item) => !!item?.price && !item.retired && !item.admin && !item.base;

// Every item draws its own number for the day, so adding an item to the game
// never reshuffles the ones people are already looking at.
function number(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}
export function draw(catalog, day = today(), salt = "") {
  const shop = {};
  for (const kind in kinds) {
    const fresh = (it) => (it.made && today(it.made.at) === day ? it.made.at : 0);
    shop[kind] = [...catalog.values()].filter((it) => it.type === kind && forSale(it))
      // Items published today are always in, newest first.
      .sort((a, b) => fresh(b) - fresh(a) || number(day + salt + a.id) - number(day + salt + b.id))
      .slice(0, each).map((it) => it.id);
  }
  return shop;
}
export const picked = (saved, now = Date.now()) => !!saved && (saved.keep === true || saved.day === today(now));
export function lineup(catalog, saved, now = Date.now()) {
  if (picked(saved, now)) {
    const shop = {};
    for (const kind in kinds) shop[kind] = [...new Set(saved.items?.[kind] ?? [])].filter((id) => catalog.get(id)?.type === kind && forSale(catalog.get(id))).slice(0, each);
    if (Object.values(shop).some((list) => list.length)) {
      // Shops picked before emotes and wraps were sold leave those two to chance.
      const chance = draw(catalog, today(now));
      for (const kind of ["emote", "wrap"]) if (!saved.items?.[kind]) shop[kind] = chance[kind];
      return shop;
    }
  }
  return draw(catalog, today(now));
}
