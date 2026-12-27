// The battle pass screen: pages of reward tiles on the left, the picked reward on
// a big stage on the right and your levels along the bottom. Claiming shows each
// reward on its own. Rules live in pass.mjs.
import { hasPass, levelOf, ready, rewards, season, stateOf, xpOf } from "./pass.mjs?v=2";
import { seasonLooks } from "./season.mjs?v=1";
const $ = (id) => document.getElementById(id);
const make = (tag, name, text) => { const n = document.createElement(tag); if (name) n.className = name; if (text != null) n.textContent = text; return n; };
const kinds = { skin: "Outfit", tool: "Pickaxe", pack: "Back bling", glider: "Glider", wrap: "Weapon wrap", emote: "Emote", bucks: "V-Bucks" };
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
  "button-masher": "Both thumbs, no plan, new record.", "wrap-tile-drop": "Falling blocks that never quite finish the row.", "joystick-smasher": "Pull it hard enough and it hits back.",
  "high-score": "He swallowed his first quarter in 1983 and has been undefeated since.", "wrap-ghost-maze": "Glowing halls with little ghosts drifting through them.", "claw-machine": "The claw has never once let go early. Honest.", "insert-coin": "One coin, one more try.", "pixel-dragon": "Every scale is a square. Both wings beat.", "high-score-glitch": "The same cabinet, on a screen that only knows green.",
  "sleepwalker": "Arms out, eyes shut, still going.", "wrap-hotel-carpet": "You have walked down this hallway before.", "room-key": "The giant key to a room nobody checks into twice.", "bellamy-boo": "He has worked the front desk for a hundred years and still wants the tip.", "wrap-ectoplasm": "Something in there keeps blinking.", "overnight-bag": "Three suitcases and one guest who never left.", "room-service": "Tray up, chin up, one careful bow.", "grand-chandelier": "Sixteen candles and it never drips.", "bellamy-midnight": "The night shift uniform.",
  "juggling-act": "Three balls in the air. You have to imagine the balls.", "wrap-popcorn": "Fresh, buttery and all over your rifle.", "high-striker": "Swing it and see if you're strong enough.", "rule-breaker": "Five cards, every one of them up a sleeve.", "punchline": "She has one joke and you're standing in it.", "wrap-big-top": "A striped tent with a purple trim.", "jack-in-a-box": "He's been waiting in there a long time.", "high-wire": "Heel, toe, wobble.", "big-top": "A whole circus tent, with two horses going round below.", "punchline-noir": "Black, white and not sorry.",
  "noodle-pull": "Stretch, fold, stretch, whip.", "wrap-ramen": "Noodles with a slice of fish cake on top.", "chop-chop": "Two chopsticks, one giant roll and a pair of prawns.", "udonis": "Hot head, warm heart, extra egg.", "wrap-dragon-scale": "Red scales, each one edged in gold.", "steamer-stack": "Three baskets of buns, and the lid won't stay down.", "chefs-kiss": "Taste it. Perfect.", "paper-dragon": "A festival dragon that swims through the air.", "udonis-spicy": "He asked for level ten.",
  "zero-g": "Leave the ground behind for a bit.", "wrap-cow-spots": "Locally sourced.", "moon-flag": "One small step, one big swing.", "major-moo": "First cow over the moon. She took the long way back.", "wrap-hyperspace": "Stars that stretch when you look at them.", "satellite-scout": "Always knows where home is.", "milk-shake": "Shake well before drinking.", "moo-saucer": "It came for one cow and left with a passenger.", "major-moo-strawberry": "A new flavour of astronaut.",
  "war-drums": "The storm keeps time.", "wrap-runestone": "Old letters that light up one by one.", "thunder-fork": "Three prongs, all of them live.", "stormgard": "Keeps the weather in line.", "wrap-thunderhead": "A dark cloud with bolts inside it.", "storm-shield": "It took one lightning strike and kept it.", "lightning-rod": "Hand up. Wait for it.", "storm-griffin": "Steel feathers and a wingbeat like thunder.", "stormgard-inferno": "The armour after it met the volcano.",
  "fire-dance": "Two rings of fire, no burns.", "wrap-phoenix-feather": "Feathers that glow like coals.", "ember-talon": "A claw that is still warm.", "wrap-royal-flush": "Hearts, clubs, diamonds, spades, gold.", "frost-regent": "What a phoenix looks like in winter.", "rise-again": "Down on one knee, up on wings.", "ember-wings": "Four rows of burning feathers.", "first-light": "The first ray of the morning, with an edge on it.", "sunbird": "Long tail, wide wings, and the sun behind it.", "phoenix-regent": "Level 100. She has ended more times than anyone, and always comes back.",
};
// How special a reward is. Colours only.
const tiers = { mythic: ["vaultkeeper", "phoenix-regent"], legendary: ["channel-zero", "rascoon", "glub", "channel-zero-gold", "rascoon-gold", "glub-gold", "master-key", "high-score", "bellamy-boo", "punchline", "udonis", "major-moo", "stormgard", "frost-regent", "first-light", "sunbird", ...Object.keys(seasonLooks)], epic: ["glub-mallet", "getaway-parasol", "vault-door", "bubble-tank", "wrap-vault-gold", "dish-drop", "pixel-dragon", "grand-chandelier", "big-top", "paper-dragon", "moo-saucer", "storm-griffin", "ember-wings", "ember-talon", "rise-again", "rule-breaker", "claw-machine", "storm-shield", "wrap-royal-flush"], rare: ["signal-pack", "rabbit-ears", "wrap-bubble-pop", "wrap-test-card", "joystick-smasher", "room-key", "high-striker", "chop-chop", "moon-flag", "thunder-fork", "overnight-bag", "jack-in-a-box", "steamer-stack", "satellite-scout", "insert-coin", "room-service", "high-wire", "noodle-pull", "zero-g", "lightning-rod", "fire-dance", "wrap-ectoplasm", "wrap-hyperspace", "wrap-phoenix-feather", "wrap-runestone", "wrap-ghost-maze"] };
const tierOf = (r) => r.kind === "bucks" ? "bucks" : Object.keys(tiers).find((t) => tiers[t].includes(r.id)) ?? "uncommon";
// Each page is a poster: its name and where every reward sits, in level order.
const posters = [
  { name: "On the Air", map: '"a b c d" "a e f g" "h h k k" "i j k k"' },
  { name: "Under Water", map: '"a b b c" "d d e f" "g h j j" "i h j j"' },
  { name: "The Vault", map: '"a b b c" "d e f c" "g h j j" "i h j j"' },
  { name: "The Arcade", map: '"a e e b" "c e e d" "f g j j" "h i j j"' },
  { name: "Grand Hotel", map: '"e e a b" "e e c d" "j j f g" "j j h i"' },
  { name: "The Circus", map: '"a b c d" "e e j j" "e e j j" "f g h i"' },
  { name: "Noodle Bar", map: '"a b e e" "c d e e" "j j f g" "j j h i"' },
  { name: "Moon Farm", map: '"e e a b" "e e c d" "f g j j" "h i j j"' },
  { name: "Storm Hall", map: '"a b c d" "e e j j" "e e j j" "f g h i"' },
  { name: "The Phoenix", map: '"a e e b" "c e e d" "f g j j" "h i j j"' },
];
const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
const describe = (r) => about[r.id] ?? "Spend them in the Item Shop, or save them for the next pass.";
export const art = (r) => "./shop/" + (r.kind === "bucks" ? "pass-bucks" : r.id) + ".webp?v=2";

// kit: { preview(id), clear(), equip(reward), worn(reward) } comes from the locker.
export function passBoard(dialog, pass, kit) {
  const root = make("section"); root.id = "passBoard"; root.hidden = true; root.setAttribute("aria-label", "Battle Pass");
  const coin = '<i class="coin">V</i>', heroes = ["udonis", "channel-zero", "phoenix-regent", "stormgard"], count = (kind) => rewards.filter((r) => r.kind === kind).length;
  root.innerHTML = `<div class="sky" aria-hidden="true"></div>
    <header><button class="exit"><kbd>Esc</kbd> Lobby</button>
    <div class="name"><strong>Battle Pass</strong><span>Season ${season.number} · ${season.name}</span></div>
    <div class="currency">${coin}<b class="cash"></b></div></header>
    <img class="flatArt" alt="">
    <div class="wall"><h3><b></b><small></small></h3><nav aria-label="Pages"></nav><ol></ol></div>
    <div class="about"><small></small><h2></h2><p></p><em></em><div class="acts"><button class="act"></button></div><output></output></div>
    <div class="trial" hidden>Test level <button data-by="-100" aria-label="Ten levels down">−10</button><button data-by="-10" aria-label="One level down">−</button><b></b><button data-by="10" aria-label="One level up">+</button><button data-by="100" aria-label="Ten levels up">+10</button><button data-fresh>Start over</button></div>
    <footer><div class="progress"><b></b><div><small></small><span><i></i></span></div><b class="after"></b></div>
      <button class="all"></button><button class="get"><b>Get the Battle Pass</b><b class="brief">Get pass</b><span>${coin}${season.price}</span></button></footer>
    <div class="deal over" hidden role="dialog" aria-label="Get the Battle Pass"><div class="crowd" aria-hidden="true">${heroes.map((h) => '<img alt="" draggable="false" src="./shop/' + h + '.webp?v=2">').join("")}</div>
      <div class="terms"><small>Season ${season.number}</small><h2>${season.name}</h2><ul><li>${rewards.length} rewards across ${season.levels} levels</li><li>${count("skin")} outfits, ending with the Phoenix Regent</li><li>${count("emote")} emotes, ${count("wrap")} wraps, ${count("tool")} pickaxes and ${count("glider")} gliders</li><li>${(count("bucks") * 100).toLocaleString()} V-Bucks back along the way</li><li>What you've already reached is yours right away</li></ul><p></p><div class="acts"><button class="buy">Buy for ${coin}<span>${season.price}</span></button><button class="later">Not now</button></div></div></div>
    <div class="reveal over" hidden role="dialog" aria-label="New reward"><i class="rays"></i><small>You got</small><img alt=""><h2></h2><p></p><button class="onward"></button><button class="skip">Skip the rest</button><i class="dust"></i></div>`;
  dialog.append(root);
  const q = (s) => root.querySelector(s), wall = q("ol"), tiles = new Map(), pages = Math.ceil(season.levels / season.page);
  let picked = rewards[0], page = -1, busy = false, leave = () => {}, queue = [], back = null;
  const pageOf = (r) => Math.floor((r.level - 1) / season.page), onPage = (n) => rewards.filter((r) => pageOf(r) === n);
  for (const r of rewards) {
    const li = make("li"), b = make("button", "tile " + r.kind + (r.free ? " free" : "") + (r.level > 99 ? " hundred" : "")), img = new Image();
    const spot = "abcdefghijk"[onPage(pageOf(r)).indexOf(r)]; li.style.gridArea = spot; if (posters[pageOf(r)].map.split(spot).length > 4) li.className = r.level > 30 ? "big tall" : "big"; b.dataset.tier = tierOf(r);
    img.alt = ""; img.draggable = false; img.loading = "lazy"; img.src = art(r);
    b.append(img, make("span", "", r.name)); if (r.free) b.append(make("i", "gratis", "Free"));
    b.append(make("b", "lv", r.level), make("i", "mark")); b.onclick = () => pick(r); li.append(b); wall.append(li); tiles.set(r.id, b);
  }
  for (let i = 0; i < pages; i++) { const b = make("button"); b.append(make("b", "", i + 1), make("i")); b.title = posters[i].name; b.onclick = () => pick(onPage(i).find((r) => stateOf(r, pass.kills, pass.owned) === "ready") ?? onPage(i).at(-1)); q("nav").append(b); }
  function turn(n) {
    n = Math.max(0, Math.min(pages - 1, n)); if (n === page) return;
    const way = Math.sign(n - page); page = n; dialog.dataset.leaf = n;
    for (const r of rewards) tiles.get(r.id).parentNode.hidden = pageOf(r) !== page;
    wall.style.gridTemplateAreas = posters[page].map;
    [...q("nav").children].forEach((b, i) => b.setAttribute("aria-current", String(i === page)));
    if (!calm()) onPage(page).forEach((r, i) => tiles.get(r.id).parentNode.animate([{ opacity: 0, transform: `translateX(${way * 34}px) scale(.94)` }, { opacity: 1, transform: "none" }], { duration: 260, delay: i * 18, easing: "cubic-bezier(.2,.9,.3,1)", fill: "backwards" }));
  }
  function pick(r) {
    picked = r; turn(pageOf(r)); q("output").textContent = ""; paint();
    const flat = r.kind === "wrap" || r.kind === "bucks";
    dialog.classList.toggle("flat", flat);
    if (flat) { q(".flatArt").src = art(r); kit.clear(); if (!calm()) q(".flatArt").animate([{ opacity: 0, scale: .8 }, { opacity: 1, scale: 1 }], { duration: 260, easing: "cubic-bezier(.2,1.4,.4,1)" }); } else kit.preview(r.id);
  }
  function paint() {
    const { kills, owned } = pass, level = levelOf(kills), into = xpOf(kills) % 1000, has = hasPass(owned), waiting = ready(kills, owned), top = level >= season.levels;
    q(".progress > b").textContent = Math.min(level, 999); q(".progress .after").hidden = top; q(".progress .after").textContent = level + 1; q(".progress i").style.width = top ? "100%" : into / 10 + "%";
    q(".progress small").textContent = top ? "Every level reached" : `${into} / 1,000 XP`;
    q(".cash").textContent = pass.balance.toLocaleString();
    for (const r of rewards) {
      const b = tiles.get(r.id), s = stateOf(r, kills, owned); b.dataset.state = s; b.setAttribute("aria-pressed", String(r === picked));
      b.setAttribute("aria-label", `Level ${r.level}, ${kinds[r.kind]}, ${r.name}, ` + { claimed: "claimed", ready: "ready to claim", locked: "locked", premium: "needs the Battle Pass" }[s]);
    }
    [...q("nav").children].forEach((b, i) => { const all = onPage(i), got = all.filter((r) => owned?.[r.id] === true).length; b.lastChild.style.width = got / all.length * 100 + "%"; b.setAttribute("aria-label", `Page ${i + 1}, ${posters[i].name}, ${got} of ${all.length} claimed`); if (i === page) { q("h3 b").textContent = posters[i].name; q("h3 small").textContent = `Levels ${all[0].level}–${all.at(-1).level} · ` + (got === all.length ? "Complete" : `${got} / ${all.length} claimed`); } b.classList.toggle("due", all.some((r) => waiting.includes(r))); });
    const state = stateOf(picked, kills, owned), act = q(".act"), worn = state === "claimed" && picked.kind !== "bucks" && kit.worn(picked), left = picked.level - level;
    q(".about").dataset.tier = tierOf(picked); q(".about small").textContent = kinds[picked.kind]; q(".about small").dataset.more = "Level " + picked.level + (picked.free ? ", free" : "");
    q(".about h2").textContent = picked.name; q(".about p").textContent = describe(picked);
    q(".about em").textContent = !pass.open ? "Sign in to Nova to earn rewards." : state === "claimed" ? (picked.kind === "bucks" ? "Added to your V-Bucks" : "In your locker")
      : left > 0 ? `${left} more ${left === 1 ? "level" : "levels"} to go. Each elimination is 100 XP.` : state === "premium" ? "You've reached this level. Get the pass to claim it." : "Ready to claim";
    act.hidden = !pass.open || state === "locked" || state === "claimed" && picked.kind === "bucks" || state === "premium" && left > 0;
    act.disabled = busy || worn; act.dataset.do = state === "ready" ? "claim" : state === "premium" ? "pass" : "equip";
    act.textContent = busy ? "Saving…" : state === "ready" ? "Claim" : state === "premium" ? "Get the pass" : worn ? picked.kind === "emote" ? "On your wheel" : "Equipped" : picked.kind === "wrap" ? "Use on all guns" : picked.kind === "emote" ? "Add to wheel" : "Equip";
    q(".all").hidden = !pass.open || waiting.length < 2; q(".all").disabled = busy; q(".all").textContent = "Claim all " + waiting.length;
    const short = season.price - pass.balance; q("footer .get").hidden = has;
    q(".buy").disabled = busy || !pass.open || short > 0;
    q(".terms p").textContent = !pass.open ? "Sign in to Nova to get the pass." : short > 0 ? `You need ${short.toLocaleString()} more V-Bucks. That's ${Math.ceil(short / 50)} eliminations.` : `You have ${pass.balance.toLocaleString()} V-Bucks.`;
    q(".trial").hidden = !pass.trial; q(".trial b").textContent = level;
    badge(waiting.length);
  }
  function badge(n = pass.open ? ready(pass.kills, pass.owned).length : 0) {
    $("battlepass").classList.toggle("tagged", n > 0);
    const b = document.querySelector("#hall .fresh"); if (b) b.textContent = n ? n + " to claim!" : "Battle Pass";
  }
  // Two layers can cover the board: the offer and a claimed reward.
  function cover(box, on) { if (on && !back) back = document.activeElement; box.hidden = !on; for (const n of root.children) if (!n.classList.contains("over")) n.inert = on; if (!on) { (back?.isConnected && back !== document.body && !back.hidden && !back.disabled ? back : tiles.get(picked.id)).focus({ preventScroll: true }); back = null; } }
  const deal = (on) => { paint(); q(".deal p").classList.remove("bad"); cover(q(".deal"), on); if (on) (q(".buy").disabled ? q(".later") : q(".buy")).focus(); };
  function reveal(ids) { queue = ids.map((id) => rewards.find((r) => r.id === id)); if (queue.length) { cover(q(".reveal"), true); onward(); } }
  function onward() {
    const r = queue.shift(), box = q(".reveal"); if (!r) return cover(box, false);
    box.dataset.tier = tierOf(r); box.querySelector("img").src = art(r); box.querySelector("img").className = r.kind; box.querySelector("h2").textContent = r.name; box.querySelector("p").textContent = kinds[r.kind];
    const go = q(".onward"); go.textContent = queue.length ? `Next (${queue.length} more)` : "Continue"; go.focus(); q(".skip").hidden = queue.length < 3;
    if (calm()) return;
    box.querySelector("img").animate([{ transform: "scale(.2) rotate(-14deg)", filter: "brightness(6)", opacity: 0 }, { transform: "scale(1.14) rotate(3deg)", filter: "brightness(2)", opacity: 1, offset: .55 }, { transform: "none", filter: "brightness(1)" }], { duration: 520, easing: "cubic-bezier(.2,.8,.3,1)" });
    box.querySelector("h2").animate([{ transform: "translateY(40px) skewX(-7deg)", opacity: 0 }, { transform: "skewX(-7deg)", opacity: 1 }], { duration: 300, delay: 220, easing: "ease-out", fill: "backwards" });
    const dust = q(".dust"); dust.replaceChildren(...Array.from({ length: 22 }, (_, i) => { const n = make("i"), a = i * 2.4, d = 24 + Math.random() * 30; n.animate([{ transform: "translate(0,0) rotate(0)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}vmin,${Math.sin(a) * d + 8}vmin) rotate(${400 + i * 30}deg) scale(.2)`, opacity: 0 }], { duration: 750 + Math.random() * 500, delay: 160, easing: "cubic-bezier(.1,.7,.4,1)", fill: "both" }); return n; }));
  }
  async function run(work, done) {
    if (busy) return false; busy = true; paint(); let ok = true;
    try { await work(); q("output").textContent = done; } catch (e) { ok = false; q("output").textContent = e.code ? "That didn't save. Reconnect and try again." : e.message; }
    busy = false; paint(); return ok;
  }
  const take = (ids, done) => run(() => pass.claim(ids), done).then((ok) => { if (ok) reveal(ids); });
  q(".act").onclick = () => {
    const r = picked, what = q(".act").dataset.do;
    if (what === "claim") take([r.id], r.name + " claimed"); else if (what === "pass") deal(true);
    else { kit.equip(r); q("output").textContent = r.name + (r.kind === "emote" ? " is on your wheel" : " equipped"); paint(); }
  };
  q(".all").onclick = () => { const ids = ready(pass.kills, pass.owned).map((r) => r.id); take(ids, ids.length + " rewards claimed"); };
  q("footer .get").onclick = () => deal(true); q(".later").onclick = () => deal(false);
  q(".buy").onclick = () => run(() => pass.buy(), "The Battle Pass is yours. Claim what you've reached.").then((ok) => { if (ok) { deal(false); pick(ready(pass.kills, pass.owned)[0] ?? picked); q("output").textContent = "The Battle Pass is yours."; } else { q(".terms p").textContent = q("output").textContent; q(".terms p").classList.add("bad"); } });
  q(".onward").onclick = onward; q(".skip").onclick = () => { queue = []; onward(); };
  q(".exit").onclick = () => leave();
  q(".trial").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.fresh != null) pass.test(40, true); else pass.test(Math.max(0, pass.kills + Number(b.dataset.by))); q("output").textContent = ""; paint(); };
  root.addEventListener("keydown", (e) => {
    if (!q(".reveal").hidden || !q(".deal").hidden) return;
    // Up and down go to the closest tile that way, left and right through the levels.
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key], fall = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (!step && !fall) return; e.preventDefault();
    let next = rewards[rewards.indexOf(picked) + step];
    if (fall) { const mid = (r) => { const b = tiles.get(r.id).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, [x, y] = mid(picked), all = onPage(page).filter((r) => (mid(r)[1] - y) * fall > 8), far = (r) => { const [a, b] = mid(r); return Math.abs(a - x) * 1.6 + Math.abs(b - y); }; next = all.sort((a, b) => far(a) - far(b))[0]; }
    if (next) { pick(next); tiles.get(next.id).focus({ preventScroll: true }); }
  });
  return {
    // Esc: first whatever covers the board. False means there was nothing to close.
    back() { if (!q(".reveal").hidden) onward(); else if (!q(".deal").hidden) deal(false); else return false; return true; },
    root, badge, paint: () => (root.hidden ? badge() : paint()),
    open(done) { leave = done; root.hidden = false; const waiting = pass.open && ready(pass.kills, pass.owned)[0], level = levelOf(pass.kills); pick(waiting || rewards.find((r) => r.level >= level && r.kind !== "bucks") || rewards.at(-1)); q(".exit").focus(); },
    close() { queue = []; for (const n of root.children) { n.inert = false; if (n.classList.contains("over")) n.hidden = true; } back = null; root.hidden = true; dialog.classList.remove("flat"); delete dialog.dataset.leaf; },
  };
}
