// The inventory screen: what you carry, how strong it is, and dropping it.
import { iconOf } from "./goods.mjs?v=150";
const el = (tag, name, text, host) => { const n = document.createElement(tag); if (name) n.className = name; if (text !== undefined) n.textContent = text; host?.append(n); return n; };
const guide = {
  wood: { name: "Wood", note: "Quick to build. Chop trees, crates and fences.", rows: [["Wall health", 150], ["Build time", "4 s"]] },
  brick: { name: "Brick", note: "A solid all-rounder. Mine rocks and stone walls.", rows: [["Wall health", 300], ["Build time", "11 s"]] },
  metal: { name: "Metal", note: "The toughest, but slow to build. Break cars, containers and metal walls.", rows: [["Wall health", 500], ["Build time", "20 s"]] },
};
const ranks = ["Common", "Uncommon", "Rare", "Epic", "Legendary", "Mythic"], HOTBAR = 5, amountOf = (n) => n === Infinity ? "∞" : n;
export function inventory({ kit, items, rules, drop, move, panel, equip, closeKey = (code) => code === "Tab" }) {
  // The best weapon of all fills a bar completely.
  const top = { dps: Math.max(...items.map((it) => it.damage * (it.burst || 1) / (it.delay + ((it.burst || 1) - 1) * .065))), damage: Math.max(...items.map((it) => it.damage)), rate: Math.max(...items.map((it) => 1 / it.delay)) };
  const root = el("div"); root.id = "isleBag"; root.hidden = true; root.setAttribute("role", "dialog"); root.setAttribute("aria-label", "Inventory"); document.body.append(root);
  const card = el("section", "card", undefined, root), side = el("section", "side", undefined, root);
  el("h1", "", "Inventory", side); const tally = el("span", "", "", side.firstChild);
  const group = (title, name) => { el("h2", "", title, side); return el("div", "tiles " + name, undefined, side); };
  const stuff = group("Resources", "stuff"), rounds = group("Ammo", "rounds"), gear = group("Equipment", "gear"), spare = kit.slots.length > HOTBAR ? group("Backpack", "gear spare") : null;
  const split = el("form", "split", undefined, side); split.hidden = true;
  split.innerHTML = '<label>Drop <output></output><input type="range" min="1" step="1" aria-label="How many to drop"></label><button>Drop</button>';
  const amount = split.querySelector("input"), shown = split.querySelector("output"), tip = el("p", "tip", "Drag a weapon onto another slot to swap them. Drag anything off the panel to drop it.", side), keys = el("div", "keys", undefined, side);
  const command = (key, text, fn) => { const b = el("button", "", undefined, keys); b.type = "button"; el("kbd", "", key, b); b.append(" " + text); b.onclick = fn; return b; };
  let pick = ["slot", 0], drag = null, ghost = null;
  const holding = ([kind, id]) => {
    if (kind === "mats" || kind === "ammo") return { n: kit[kind][id], icon: iconOf(id), rarity: "Common" };
    const s = kit.slots[id]; if (!s) return null;
    const it = s.kind === "gun" ? items[s.index] : kit.goods[s.index];
    return { n: s.kind === "gun" ? 1 : s.n, icon: s.kind === "gun" ? "./gear/" + it.id + ".png" : iconOf(it.id), rarity: it.rarity, it, gun: s.kind === "gun", s };
  };
  const tile = (host, id, kind) => {
    const b = el("button", "tile", undefined, host); b.type = "button"; b.dataset.kind = kind; b.dataset.id = id;
    const img = el("img", "", undefined, b); img.alt = ""; img.draggable = false; el("b", "", "", b); if (kind === "slot" && id < HOTBAR) el("kbd", "", "", b);
    b.onclick = () => choose([kind, kind === "slot" ? Number(id) : id]);
    b.ondblclick = () => hold();
    b.onpointerdown = (e) => { if (e.button || !holding([kind, kind === "slot" ? Number(id) : id])?.n) return; drag = { from: [kind, kind === "slot" ? Number(id) : id], x: e.clientX, y: e.clientY, src: img.src }; };
    return b;
  };
  const tiles = [...Object.keys(kit.mats).map((id) => tile(stuff, id, "mats")), ...Object.keys(kit.ammo).map((id) => tile(rounds, id, "ammo")), ...kit.slots.map((_, i) => tile(i < HOTBAR ? gear : spare, i, "slot"))];
  const pickOf = (b) => [b.dataset.kind, b.dataset.kind === "slot" ? Number(b.dataset.id) : b.dataset.id];
  function choose(next) { pick = next; split.hidden = true; refresh(); }
  function facts() {
    const [kind, id] = pick, have = holding(pick); card.replaceChildren(); card.dataset.rarity = have?.rarity || "Common";
    if (!have) { el("header", "", "Empty slot", card); el("p", "", "Weapons and healing items you pick up go here.", card); return; }
    let name, type, note = "", rows;
    const pace = (it) => (it.burst || 1) / (it.delay + ((it.burst || 1) - 1) * .065);
    if (have.gun && have.it.gadget) {
      const mag = kit.mags[have.s.index]; name = have.it.name; type = "Movement"; note = have.it.note + ". Landing afterwards never hurts."; rows = [["Uses left", mag.ammo + " / " + mag.capacity, mag.ammo / mag.capacity]];
    } else if (have.gun) {
      const mag = kit.mags[have.s.index], it = have.it;
      name = it.name; type = it.kind;
      rows = [["Damage per second", Math.round(it.damage * pace(it)), it.damage * pace(it) / top.dps], ["Damage", it.damage, it.damage / top.damage], ["Fire rate", pace(it).toFixed(1) + " / s", pace(it) / top.rate], ["Magazine size", mag.ammo + " / " + mag.capacity, mag.ammo / mag.capacity], ["Reload time", mag.seconds.toFixed(1) + " s"], ["Uses", rules.ammoNames[kit.guns[have.s.index].ammo]]];
    } else if (kind === "slot") {
      const it = have.it; name = it.name; type = "Healing"; note = it.note + ".";
      rows = [...(it.passive ? [] : it.revive ? [["Back up with", it.health + " health"], ["Time to use", it.seconds + " s"]] : [["Restores", it.fill ? it.fill >= 200 ? "Everything" : it.fill + " in total" : (it.health || it.shield) + (it.health ? " health" : " shield")], ["Works up to", it.fill ? "100 + 100" : it.cap], ["Time to use", it.seconds + " s"]]), ["You have", have.n + " of " + it.stack]];
    } else if (kind === "ammo") {
      name = rules.ammoNames[id]; type = "Ammo"; note = "Fits " + items.filter((_, i) => kit.guns[i].ammo === id).map((it) => it.name).join(", ") + "."; rows = [["You have", have.n === Infinity ? "Unlimited" : have.n]];
    } else { name = guide[id].name; type = "Building material"; note = guide[id].note; rows = [...guide[id].rows, ["You have", have.n === Infinity ? "Unlimited" : have.n + " of " + rules.STACK]]; }
    const head = el("header", "", undefined, card), pic = el("img", "", undefined, head); pic.src = have.icon; pic.alt = "";
    el("small", "", kind === "slot" ? have.rarity + "  |  " + type : type, head); el("strong", "", name, head);
    const stars = el("i", "stars", "★".repeat(ranks.indexOf(have.rarity) + 1), head); stars.setAttribute("aria-label", have.rarity); stars.hidden = kind !== "slot";
    if (note) el("p", "", note, card);
    const list = el("dl", "", undefined, card); for (const [a, b, fill] of rows) { el("dt", "", a, list); el("dd", "", String(b), list); if (fill !== undefined) el("div", "gauge", undefined, list).style.setProperty("--fill", Math.min(1, fill)); }
  }
  const cut = command("Z", "Split", () => { const n = holding(pick)?.n || 0; if (n < 2) return; split.hidden = !split.hidden; amount.max = n === Infinity ? 500 : n; amount.value = n === Infinity ? 100 : Math.ceil(n / 2); count(); if (!split.hidden) amount.focus(); });
  const wield = command("E", "Equip", () => hold());
  const throwIt = command("X", "Drop", () => toss());
  command("Esc", "Back", () => api.close());
  const count = () => { shown.textContent = amount.value; split.lastChild.textContent = "Drop " + amount.value; };
  amount.oninput = count;
  split.onsubmit = (e) => { e.preventDefault(); toss(Number(amount.value)); };
  // With nothing chosen on the slider, an endless pile gives a hundred.
  function toss(n) { const have = holding(pick); if (!have?.n) return; split.hidden = true; drop(pick[0], pick[1], Math.min(n || (have.n === Infinity ? 100 : have.n), have.n)); refresh(); }
  // Take it out. Something from the backpack first trades places with slot one.
  function hold() {
    const have = pick[0] === "slot" && holding(pick); if (!have) return; if (pick[1] >= HOTBAR) { const free = kit.slots.slice(0, HOTBAR).indexOf(null), to = Math.max(0, free); move(pick[1], to); }
    api.close(); equip?.(have.gun ? have.s.index : items.length + have.s.index);
  }
  function refresh() {
    if (root.hidden) return;
    for (const b of tiles) {
      const at = pickOf(b), have = holding(at), img = b.firstChild;
      b.setAttribute("aria-pressed", String(at[0] === pick[0] && at[1] === pick[1])); b.dataset.rarity = have?.rarity || ""; b.classList.toggle("none", !have?.n);
      img.classList.toggle("flat", !!have && !have.gun);       img.hidden = !have; if (have && img.getAttribute("src") !== have.icon) img.src = have.icon;
      b.children[1].classList.toggle("endless", have?.n === Infinity); b.children[1].textContent = have ? have.gun ? kit.mags[have.s.index].ammo : amountOf(have.n) : ""; b.setAttribute("aria-label", have ? (have.it?.name || guide[at[1]]?.name || rules.ammoNames[at[1]]) + (have.gun ? "" : ", " + amountOf(have.n)) : "Empty slot");
    }
    const n = holding(pick)?.n || 0; cut.disabled = n < 2; throwIt.disabled = !n; wield.disabled = pick[0] !== "slot" || !n; tally.textContent = kit.slots.filter(Boolean).length + " / " + kit.slots.length; facts();
  }
  // Drag one slot onto another to reorder, or off the panel to drop it.
  addEventListener("pointermove", (e) => {
    if (!drag) return; if (!ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    if (!ghost) { ghost = el("img", "ghost", undefined, root); ghost.src = drag.src; ghost.alt = ""; choose(drag.from); }
    const hover = document.elementFromPoint(e.clientX, e.clientY)?.closest(".tile"); for (const b of tiles) b.classList.toggle("over", b === hover && b.dataset.kind === "slot" && drag.from[0] === "slot");
    ghost.style.transform = "translate(" + e.clientX + "px," + e.clientY + "px) translate(-50%,-50%)";
  });
  addEventListener("pointerup", (e) => {
    if (!drag) return; const { from } = drag, moved = ghost; for (const b of tiles) b.classList.remove("over"); drag = null; ghost?.remove(); ghost = null; if (!moved || root.hidden) return;
    const under = document.elementFromPoint(e.clientX, e.clientY), b = under?.closest(".tile");
    if (b?.dataset.kind === "slot" && from[0] === "slot") { const to = Number(b.dataset.id); if (to !== from[1]) { move(from[1], to); choose(["slot", to]); } }
    else if (!under?.closest(".side,.card")) toss();
  });
  addEventListener("pointercancel", () => { drag = null; ghost?.remove(); ghost = null; });
  // These keys belong to the screen while it is open. Walking still works.
  addEventListener("keydown", (e) => {
    if (root.hidden || e.ctrlKey || e.metaKey || document.querySelector("dialog[open]")) return;
    const act = closeKey(e.code) ? api.close : { Escape: api.close, KeyX: () => toss(), KeyZ: () => cut.click(), KeyE: () => hold() }[e.code];
    if (act) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) act(); }
    else if (["Enter", "Space"].includes(e.code) && root.contains(document.activeElement) || /^Arrow/.test(e.code)) {
      e.stopImmediatePropagation();
      if (/^Arrow/.test(e.code) && document.activeElement !== amount) { e.preventDefault(); const at = tiles.findIndex((b) => b.getAttribute("aria-pressed") === "true"), b = tiles[(at + (/Right|Down/.test(e.code) ? 1 : -1) + tiles.length) % tiles.length]; b.focus(); choose(pickOf(b)); }
    }
  }, true);
  const api = {
    get open() { return !root.hidden; }, refresh,
    show(slot) { if (!root.hidden) return; root.hidden = false; pick = ["slot", slot >= 0 ? slot : Math.max(0, kit.slots.findIndex(Boolean))]; split.hidden = true; document.querySelectorAll("#gear [data-slot] kbd").forEach((k, i) => { const own = tiles.find((b) => b.dataset.kind === "slot" && b.dataset.id === String(i))?.querySelector("kbd"); if (own) own.textContent = k.textContent; }); document.body.classList.add("bagOpen"); refresh(); panel(true); },
    close() { if (root.hidden) return; root.hidden = true; drag = null; ghost?.remove(); ghost = null; document.body.classList.remove("bagOpen"); document.activeElement?.blur?.(); panel(false); },
  };
  return api;
}
