export const reward = 50;
export function balance(catalog, kills, owned = {}) {
  let value = Math.max(0, Math.floor(Number(kills) || 0)) * reward;
  for (const [id, item] of catalog) if (owned[id] === true) value -= item.price;
  return Math.max(0, value);
}
// Styles have no price of their own: they come with the item they belong to.
export function owns(catalog, owned, id) {
  const item = catalog.get(id);
  return item?.price === 0 || owned[id] === true || (!!item?.base && owned[item.base] === true);
}
export function purchase(catalog, career, id) {
  const item = catalog.get(id);
  if (
    !career ||
    !item?.price ||
    career.owned?.[id] ||
    balance(catalog, career.kills, career.owned) < item.price
  )
    return;
  return { ...career, owned: { ...career.owned, [id]: true } };
}
