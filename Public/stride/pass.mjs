// The Season 1 battle pass: what each level gives, and who may have it. A level is
// your Nova Royale level. Everything is kept in the career's `owned` list, which
// only takes names made of small letters and dashes, so V-Bucks rewards are items
// that cost less than nothing.
import { balance, owns, purchase } from "./wallet.mjs?v=2";
import { seasonRewards } from "./season.mjs?v=1";
export const season = { id: "pass-heist", name: "The Long Heist", number: 1, price: 950, levels: 100, page: 10 };
export const xpOf = (kills) => Math.max(0, Math.floor(Number(kills) || 0)) * 100;
export const levelOf = (kills) => 1 + Math.floor(xpOf(kills) / 1000);
const bucks = 100;
// level, kind, id, name, free
const list = [
  [1, "skin", "channel-zero", "Channel Zero"], [1, "tool", "lid-basher", "Lid Basher", true],
  [2, "wrap", "wrap-test-card", "Test Card"], [3, "bucks", "pass-bucks-a", "", true], [4, "pack", "signal-pack", "Signal Pack"],
  [5, "bucks", "pass-bucks-b"], [6, "tool", "rabbit-ears", "Rabbit Ears"], [7, "wrap", "wrap-jailbird", "Jailbird", true],
  [8, "bucks", "pass-bucks-c"], [9, "pack", "loot-sack", "Loot Sack", true], [10, "skin", "rascoon", "Rascoon"],
  [11, "bucks", "pass-bucks-d"], [12, "glider", "dish-drop", "Dish Drop"], [13, "bucks", "pass-bucks-e", "", true], [14, "wrap", "wrap-bubble-pop", "Bubble Pop"],
  [15, "bucks", "pass-bucks-f"], [16, "pack", "bubble-tank", "Bubble Tank"], [17, "bucks", "pass-bucks-g"], [18, "tool", "glub-mallet", "Glub Mallet"],
  [19, "bucks", "pass-bucks-h", "", true], [20, "skin", "glub", "Glub"],
  [21, "bucks", "pass-bucks-i"], [22, "wrap", "wrap-vault-gold", "Vault Gold"], [23, "skin", "channel-zero-gold", "Golden Channel Zero"], [24, "glider", "getaway-parasol", "Getaway Parasol"],
  [25, "bucks", "pass-bucks-j"], [26, "skin", "rascoon-gold", "Golden Rascoon"], [27, "pack", "vault-door", "Vault Door"], [28, "skin", "glub-gold", "Golden Glub"],
  [29, "tool", "master-key", "Master Key"], [30, "skin", "vaultkeeper", "Vaultkeeper"],
  ...seasonRewards,
];
export const rewards = list.map(([level, kind, id, name, free]) => ({ level, kind, id, name: name || bucks + " V-Bucks", free: !!free }));
export const reward = (id) => rewards.find((r) => r.id === id);
// The first wraps the pass had. Later ones are numbered after the shop's, in wraps.mjs.
export const wrapIds = rewards.filter((r) => r.kind === "wrap" && r.level <= 30).map((r) => r.id);
// What the catalog doesn't sell but the balance has to count.
const ledger = new Map([[season.id, { price: season.price }], ...rewards.filter((r) => r.kind === "bucks").map((r) => [r.id, { price: -bucks }])]);
export const books = (catalog) => ({ get: (id) => catalog.get(id) ?? ledger.get(id), *[Symbol.iterator]() { yield* catalog; yield* ledger; } });
export const hasPass = (owned = {}) => owned[season.id] === true;
// "claimed", "ready", "locked" (level too low) or "premium" (needs the pass).
export function stateOf(r, kills, owned = {}) {
  if (owned[r.id] === true) return "claimed";
  if (!r.free && !hasPass(owned)) return "premium";
  return levelOf(kills) >= r.level ? "ready" : "locked";
}
export const ready = (kills, owned) => rewards.filter((r) => stateOf(r, kills, owned) === "ready");
// Both give back a new career, or nothing when it isn't allowed.
export const buyPass = (catalog, career) => (career?.owned?.[season.id] ? undefined : purchase(books(catalog), career, season.id));
export function claim(career, ids) {
  if (!career) return;
  const got = ids.map(reward).filter((r) => r && stateOf(r, career.kills, career.owned) === "ready");
  if (!got.length) return;
  return { ...career, owned: { ...career.owned, ...Object.fromEntries(got.map((r) => [r.id, true])) } };
}
export { balance, owns };
