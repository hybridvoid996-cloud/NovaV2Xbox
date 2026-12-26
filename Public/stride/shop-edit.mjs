// Lets Nova's staff choose what the Item Shop sells. Used in the game and in the
// Manager System. The server checks who is asking when it saves.
import { catalog, picture, restock } from "./catalog.mjs";
import { kinds, each, draw, forSale, lineup, picked, today } from "./lineup.mjs?v=141";
import { manage, rarities, shop } from "./made.mjs?v=3";
const make = (tag, more = {}, ...kids) => { const e = Object.assign(document.createElement(tag), more); e.append(...kids); return e; };
const plain = { skin: ["#b474fc", "#4725ab"], tool: ["#49bcff", "#193696"], pack: ["#27deba", "#03557f"], glider: ["#5cc8ff", "#16458f"], emote: ["#ff9a5a", "#7a1f6a"], wrap: ["#8fd0ff", "#23336f"] };

export async function editShop({ saved: done = () => {} } = {}) {
  if (!document.querySelector("link[data-shop-edit]")) {
    const css = make("link", { rel: "stylesheet", href: new URL("./shop-edit.css?v=1", import.meta.url).href }); css.dataset.shopEdit = "";
    const ready = new Promise((ok) => { css.onload = css.onerror = ok; }); document.head.append(css); await ready;
  }
  await restock(true);
  let items = lineup(catalog, shop.saved), dirty = false, random = !picked(shop.saved), busy = false;
  const rows = make("div", { className: "rows" }), choose = make("div", { className: "choose", hidden: true }), note = make("p"), title = make("h1", { textContent: "Edit Item Shop" });
  note.setAttribute("role", "status");
  const keep = make("input", { type: "checkbox", checked: shop.saved?.keep === true }), keeper = make("label", {}, keep, "Keep it until I change it");
  const shuffle = make("button", { type: "button", textContent: "Shuffle" }), daily = make("button", { type: "button", textContent: "Back to random" }), back = make("button", { type: "button", textContent: "Back", hidden: true }), close = make("button", { type: "button", textContent: "Cancel" }), save = make("button", { type: "button", textContent: "Save", className: "save" });
  const box = make("dialog", { className: "shopEdit" }, make("header", {}, title, shuffle, daily, back), rows, choose, make("footer", {}, keeper, note, close, save));
  box.setAttribute("aria-label", "Edit Item Shop");
  const say = (text = "") => { note.textContent = text || (random && !dirty ? "The shop is random right now." : keep.checked ? "Stays like this every day." : "A new random shop comes tomorrow."); };
  const tile = (id, label, click) => {
    const it = catalog.get(id), b = make("button", { type: "button", className: "pic", title: it.name, onclick: click }, make("img", { src: picture(id), alt: "", loading: "lazy" }), make("span", { textContent: it.name })), c = it.made ? rarities[it.made.rarity].colors : plain[it.type];
    b.setAttribute("aria-label", label + " " + it.name); b.style.setProperty("--a", c[0]); b.style.setProperty("--b", c[1]); return b;
  };
  const change = () => { dirty = true; paint(); };
  const rest = (kind) => [...catalog.values()].filter((it) => it.type === kind && forSale(it) && !items[kind].includes(it.id)).sort((a, b) => a.name.localeCompare(b.name));
  function paint() {
    rows.replaceChildren(...Object.entries(kinds).map(([kind, name]) => {
      const list = items[kind], grid = make("div", { className: "grid" }), left = rest(kind).length;
      list.forEach((id, i) => {
        const gone = make("button", { type: "button", className: "gone", textContent: "✕", title: "Remove", onclick: () => { list.splice(i, 1); change(); } });
        gone.setAttribute("aria-label", "Remove " + catalog.get(id).name);
        grid.append(make("div", { className: "cell" }, tile(id, left ? "Swap" : "", () => left && pick(kind, i)), gone));
      });
      if (list.length < each && left) grid.append(make("button", { type: "button", className: "more", onclick: () => pick(kind, list.length) }, make("b", { textContent: "+" }), "Add"));
      const s = make("section", {}, make("h2", {}, name, make("small", { textContent: list.length + " of " + each })), grid);
      if (!list.length && !left) s.append(make("p", { className: "empty", textContent: "There are none to sell yet." }));
      return s;
    }));
    daily.hidden = random && !dirty; save.disabled = busy || !Object.values(items).some((l) => l.length); say();
  }
  function show(choosing) { choose.hidden = !choosing; rows.hidden = choosing; back.hidden = !choosing; shuffle.hidden = choosing; daily.hidden = choosing || (random && !dirty); keeper.hidden = choosing; save.hidden = choosing; if (!choosing) title.textContent = "Edit Item Shop"; }
  function pick(kind, i) {
    const search = make("input", { type: "search", placeholder: "Search" }), grid = make("div", { className: "grid" }), none = make("p", { className: "empty", textContent: "No matching items", hidden: true });
    search.setAttribute("aria-label", "Search " + kinds[kind].toLowerCase());
    for (const it of rest(kind)) grid.append(tile(it.id, "Choose", () => { items[kind][i] = it.id; show(false); change(); }));
    search.oninput = () => { let n = 0; for (const b of grid.children) n += !(b.hidden = !b.title.toLowerCase().includes(search.value.trim().toLowerCase())); none.hidden = n > 0; };
    title.textContent = items[kind][i] ? "Swap " + catalog.get(items[kind][i]).name : "Add to " + kinds[kind].toLowerCase();
    choose.replaceChildren(make("section", {}, search), grid, none); show(true); search.focus();
  }
  async function send(data) {
    busy = true; save.disabled = daily.disabled = shuffle.disabled = true; note.textContent = "Saving…";
    try { shop.saved = (await manage("shop", data)).shop ?? null; dirty = false; box.close(); done(); }
    catch (e) { busy = false; save.disabled = daily.disabled = shuffle.disabled = false; note.textContent = "Couldn't save: " + e.message; }
  }
  shuffle.onclick = () => { items = draw(catalog, today(), String(Math.random())); change(); };
  daily.onclick = () => send({ items: null });
  back.onclick = () => { show(false); paint(); };
  keep.onchange = () => { dirty = true; paint(); };
  save.onclick = () => send({ items, keep: keep.checked });
  const leave = () => { if (!busy && (!dirty || confirm("Leave without saving your changes to the shop?"))) box.close(); };
  close.onclick = leave;
  box.addEventListener("cancel", (e) => { e.preventDefault(); e.stopPropagation(); if (!choose.hidden) back.click(); else leave(); });
  // The game listens for keys too. While this is open they belong here.
  for (const type of ["keydown", "keyup"]) box.addEventListener(type, (e) => e.stopPropagation());
  box.addEventListener("close", (e) => { e.stopPropagation(); box.remove(); });
  document.body.append(box); show(false); paint(); box.showModal();
  return box;
}
