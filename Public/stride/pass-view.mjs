// The battle pass screen: the picked reward stands on the left, its details are on
// the right and the levels run along the bottom. Rules live in pass.mjs.
import { hasPass, levelOf, ready, rewards, season, stateOf, xpOf } from "./pass.mjs?v=1";
const $ = (id) => document.getElementById(id);
const make = (tag, name, text) => { const n = document.createElement(tag); if (name) n.className = name; if (text != null) n.textContent = text; return n; };
const kinds = { skin: "Outfit", tool: "Pickaxe", pack: "Back bling", glider: "Glider", wrap: "Weapon wrap", bucks: "V-Bucks" };
const about = {
  "channel-zero": "He went off the air years ago and never noticed. Watch his face: it blinks, grins and sometimes loses the signal.",
  "lid-basher": "One bent bin lid on a broom handle. The banana skin is part of it now.",
  "signal-pack": "A boombox you wear. The level meter never stops moving.",
  "rabbit-ears": "A little TV with two sharpened aerials. Good reception, better swing.",
  "loot-sack": "Coins, a candlestick and a gem. Nobody has asked for them back yet.",
  "rascoon": "He works nights, picks locks and always leaves with the silver.",
  "dish-drop": "Hang under a satellite dish with lights chasing around the rim.",
  "bubble-tank": "Everything a jelly needs to breathe. The duck came free.",
  "glub-mallet": "A mallet full of jelly that smiles at whatever it hits.",
  "glub": "A friendly drop of jelly with bubbles inside, and he never forgets his life vest.",
  "channel-zero-gold": "The same show, now broadcasting in solid gold.",
  "getaway-parasol": "Twelve gold and black panels and a fringe of coins. Leave in style.",
  "rascoon-gold": "He finally stole enough gold to wear it.",
  "vault-door": "A real vault door for your back. Every few seconds the wheel gives it a spin.",
  "glub-gold": "Jelly dipped in gold, bubbles and all.",
  "master-key": "It opens every wall on the island. Swings with its own sound and sparks.",
  "vaultkeeper": "The bank's front door, dressed for the evening. The final reward of the season.",
  "wrap-test-card": "Colour bars from the hour when nothing was on.", "wrap-jailbird": "Black and white stripes, just in case.",
  "wrap-bubble-pop": "Bubbles that keep rising along the barrel.", "wrap-vault-gold": "Gold plate with a light that slides over it.",
};
const describe = (r) => about[r.id] ?? "Spend them in the Item Shop, or save them for the next pass.";
export const art = (r) => "./shop/" + (r.kind === "bucks" ? "pass-bucks" : r.id) + ".webp?v=2";

// kit: { preview(id), clear(), equip(reward), worn(reward) } comes from the locker.
export function passBoard(dialog, pass, kit) {
  const root = make("section"); root.id = "passBoard"; root.hidden = true; root.setAttribute("aria-label", "Battle Pass");
  root.innerHTML = `<header><button class="exit">‹ Lobby</button>
    <div class="name"><strong>Battle Pass</strong><span>Season ${season.number} · ${season.name}</span></div>
    <div class="progress"><b></b><span><i></i></span><small></small></div>
    <div class="currency"><i>V</i><b class="cash"></b></div></header>
    <img class="flatArt" alt="">
    <div class="side"><div class="about"><small></small><h2></h2><p></p><em></em><div class="acts"><button class="act"></button><button class="all"></button></div><output></output></div>
    <div class="offer"><b>Get the Battle Pass</b><p>All ${rewards.length} rewards as you level up, with 1,000 V-Bucks back along the way.</p><button class="get"><i>V</i>${season.price} <span>V-Bucks</span></button></div></div>
    <div class="trial" hidden>Test level <button data-by="-10" aria-label="One level down">−</button><b></b><button data-by="10" aria-label="One level up">+</button><button data-fresh>Start over</button></div>
    <footer><button class="turn back" aria-label="Previous page">‹</button><ol></ol><button class="turn next" aria-label="Next page">›</button><nav aria-label="Pages"></nav></footer>`;
  dialog.append(root);
  const q = (s) => root.querySelector(s), track = q("ol"), tiles = new Map(), pages = Math.ceil(season.levels / season.page);
  let picked = rewards[0], page = 0, busy = false, leave = () => {};
  const pageOf = (r) => Math.floor((r.level - 1) / season.page);
  for (const r of rewards) {
    const li = make("li"), b = make("button", "tile " + r.kind + (r.free ? " free" : "")), img = new Image();
    img.alt = ""; img.draggable = false; img.loading = "lazy"; img.src = art(r);
    b.append(make("b", "lv", r.level), img, make("span", "", r.name)); if (r.free) b.append(make("i", "gratis", "Free"));
    b.append(make("i", "mark")); b.onclick = () => pick(r); li.append(b); track.append(li); tiles.set(r.id, b);
  }
  for (let i = 0; i < pages; i++) { const b = make("button", "", "Levels " + (i * season.page + 1) + "–" + (i + 1) * season.page); b.onclick = () => pick(rewards.find((r) => pageOf(r) === i)); q("footer nav").append(b); }
  function turn(n) {
    page = Math.max(0, Math.min(pages - 1, n));
    for (const r of rewards) tiles.get(r.id).parentNode.hidden = pageOf(r) !== page;
    track.style.setProperty("--n", rewards.filter((r) => pageOf(r) === page).length);
    q(".back").disabled = page === 0; q(".next").disabled = page === pages - 1;
    [...q("footer nav").children].forEach((b, i) => b.setAttribute("aria-current", String(i === page)));
  }
  function pick(r) {
    picked = r; turn(pageOf(r)); q("output").textContent = ""; paint();
    const flat = r.kind === "wrap" || r.kind === "bucks";
    dialog.classList.toggle("flat", flat);
    if (flat) { q(".flatArt").src = art(r); kit.clear(); } else kit.preview(r.id);
  }
  function paint() {
    const { kills, owned } = pass, level = levelOf(kills), into = xpOf(kills) % 1000, has = hasPass(owned), waiting = ready(kills, owned);
    q(".progress b").textContent = Math.min(level, 999); q(".progress i").style.width = into / 10 + "%";
    q(".progress small").textContent = level >= season.levels ? "Every level reached" : into + " / 1,000 XP";
    q(".cash").textContent = pass.balance.toLocaleString();
    for (const r of rewards) {
      const b = tiles.get(r.id), s = stateOf(r, kills, owned); b.dataset.state = s; b.setAttribute("aria-pressed", String(r === picked));
      b.setAttribute("aria-label", `Level ${r.level}, ${kinds[r.kind]}, ${r.name}, ` + { claimed: "claimed", ready: "ready to claim", locked: "locked", premium: "needs the Battle Pass" }[s]);
    }
    const state = stateOf(picked, kills, owned), act = q(".act"), worn = state === "claimed" && picked.kind !== "bucks" && kit.worn(picked), left = picked.level - level;
    q(".about small").textContent = kinds[picked.kind] + " · Level " + picked.level + (picked.free ? " · Free" : "");
    q(".about h2").textContent = picked.name; q(".about p").textContent = describe(picked);
    q(".about em").textContent = !pass.open ? "Sign in to Nova to earn rewards." : state === "claimed" ? (picked.kind === "bucks" ? "Added to your V-Bucks" : "In your locker")
      : left > 0 ? `${left} more ${left === 1 ? "level" : "levels"} to go. Each elimination is 100 XP.` : state === "premium" ? "You've reached this level. Get the pass to claim it." : "Ready to claim";
    act.hidden = !pass.open || !(state === "ready" || state === "claimed" && picked.kind !== "bucks");
    act.disabled = busy || worn; act.dataset.do = state === "ready" ? "claim" : "equip";
    act.textContent = busy ? "Saving…" : state === "ready" ? "Claim" : worn ? "Equipped" : picked.kind === "wrap" ? "Use on all guns" : "Equip";
    q(".all").hidden = !pass.open || waiting.length < 2; q(".all").disabled = busy; q(".all").textContent = "Claim all " + waiting.length;
    q(".offer").hidden = has; const short = season.price - pass.balance;
    q(".get").disabled = busy || !pass.open || short > 0;
    q(".get").title = short > 0 ? "You need " + short.toLocaleString() + " more V-Bucks" : "";
    q(".offer p").textContent = pass.open && short > 0 ? `You need ${short.toLocaleString()} more V-Bucks. That's ${Math.ceil(short / 50)} eliminations.` : `All ${rewards.length} rewards as you level up, with 1,000 V-Bucks back along the way.`;
    q(".trial").hidden = !pass.trial; q(".trial b").textContent = level;
    badge(waiting.length);
  }
  function badge(n = pass.open ? ready(pass.kills, pass.owned).length : 0) {
    $("battlepass").classList.toggle("tagged", n > 0);
    const b = document.querySelector("#hall .fresh"); if (b) b.textContent = n ? n + " to claim!" : "Battle Pass";
  }
  async function run(work, done) {
    if (busy) return; busy = true; paint();
    try { await work(); q("output").textContent = done; } catch (e) { q("output").textContent = e.code ? "That didn't save. Reconnect and try again." : e.message; }
    busy = false; paint();
  }
  const pop = (ids) => { if (!matchMedia("(prefers-reduced-motion:reduce)").matches) for (const id of ids) tiles.get(id).animate([{ transform: "scale(1)" }, { transform: "scale(1.12)", filter: "brightness(1.8)" }, { transform: "scale(1)" }], { duration: 380, easing: "ease-out" }); };
  q(".act").onclick = () => {
    const r = picked;
    if (q(".act").dataset.do === "claim") run(() => pass.claim([r.id]), r.name + " claimed").then(() => pop([r.id]));
    else { kit.equip(r); q("output").textContent = r.name + " equipped"; paint(); }
  };
  q(".all").onclick = () => { const ids = ready(pass.kills, pass.owned).map((r) => r.id); run(() => pass.claim(ids), ids.length + " rewards claimed").then(() => pop(ids)); };
  q(".get").onclick = () => run(() => pass.buy(), "The Battle Pass is yours. Claim what you've reached.");
  q(".back").onclick = () => pick(rewards.find((r) => pageOf(r) === page - 1)); q(".next").onclick = () => pick(rewards.find((r) => pageOf(r) === page + 1));
  q(".exit").onclick = () => leave();
  q(".trial").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.fresh != null) pass.test(40, true); else pass.test(pass.kills + Number(b.dataset.by)); q("output").textContent = ""; paint(); };
  root.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!step) return; e.preventDefault();
    const next = rewards[rewards.indexOf(picked) + step]; if (next) { pick(next); tiles.get(next.id).focus({ preventScroll: true }); }
  });
  return {
    root, badge, paint: () => (root.hidden ? badge() : paint()),
    open(done) { leave = done; root.hidden = false; const waiting = pass.open && ready(pass.kills, pass.owned)[0], level = levelOf(pass.kills); pick(waiting || rewards.find((r) => r.level >= level && r.kind !== "bucks") || rewards.at(-1)); q(".exit").focus(); },
    close() { root.hidden = true; dialog.classList.remove("flat"); },
  };
}
