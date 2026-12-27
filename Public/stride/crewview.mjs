// Your teammates on screen: a card for each one, a name and health over their
// head that shows through walls, and an arrow when they are out of view.
import { Vector3 } from "/vendor/three/three.module.min.js";
const { PI, atan2, sin, cos, ceil, max, min, round, abs, hypot } = Math;
const el = (name, host, tag = "div") => { const n = document.createElement(tag); if (name) n.className = name; host?.append(n); return n; };
const say = (n, text) => { if (n.textContent !== text) n.textContent = text; };
const style = (n, key, value) => { if ((n.kept ??= {})[key] !== value) { n.kept[key] = value; n.style.setProperty(key, value); } };
const cross = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M7 2h6v5h5v6h-5v5H7v-5H2V7h5z"/></svg>';
// Where someone sits on screen. Outside the view they go on an oval around the
// crosshair, clear of the map, the health bars and the weapon slots.
export function spotOn(x, y, z) {
  const behind = z > 1; if (behind) { x = -x; y = -y; }
  if (!behind && abs(x) < .93 && abs(y) < .9) return { x, y, off: false, turn: 0 };
  // Behind you there is no real "up", so the arrow points down and to a side.
  if (behind) y = min(y, -abs(x) * .35);
  const a = atan2(y * .8, x); return { x: cos(a) * .74, y: sin(a) * .68, off: true, turn: atan2(cos(a) * .74 * 16, sin(a) * .68 * 9) };
}
export const condition = (p) => p.dead ? "out" : p.down ? "down" : p.riding ? "bus" : p.sky ? "sky" : p.health <= 35 ? "low" : "";
const words = { out: "Eliminated", bus: "On the bus", sky: "Dropping in" };

export function crewView(box, compass) {
  const all = new Map(), at = new Vector3(); let lineup = "";
  const drop = (id) => { const c = all.get(id); c.card.remove(); c.tag.remove(); c.pal?.remove(); all.delete(id); };
  function add(p) {
    const card = el("pal", box), face = el("face", card), img = el("", face, "img"), mend = el("using", face, "img"), sos = el("sos", face); img.alt = mend.alt = ""; mend.hidden = true; sos.innerHTML = cross;
    img.onerror = () => { img.onerror = null; img.src = "./shop/ramirez.webp?v=2"; };
    const top = el("top", card), name = el("", top, "b"), far = el("", top, "span"), rows = ["sh", "hp"].map((kind) => { const row = el("bar " + kind, card); return { fill: el("", row, "i"), n: el("", row, "em") }; });
    const tag = el("palTag", document.body), title = el("title", tag), named = el("", title, "b"), away = el("", title, "small"), bars = el("bars", tag), sh = el("sh", bars, "i"), hp = el("hp", bars, "i"), help = el("help", tag); el("arrow", tag); tag.hidden = true; help.innerHTML = '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25"/><circle class="run" cx="30" cy="30" r="25" pathLength="1"/><path d="M26 18h8v8h8v8h-8v8h-8v-8h-8v-8h8z"/></svg>'; const plea = el("", help, "span");
    const pal = compass ? el("palPin", compass, "span") : null, c = { card, face, img, mend, name, far, rows, tag, named, away, sh, hp, pal, help, plea, state: "" }; all.set(p.id, c); return c;
  }
  // A quick flash when they lose shield or health.
  function flash(c) { for (const n of [c.card, c.tag]) { n.classList.remove("hurt"); void n.offsetWidth; n.classList.add("hurt"); } }
  return {
    // Each one: id, name, tone, skin (a picture), mend (what they use), bleed and
    // care ({ kind: "aid" or "stim", k }) while someone gets up, cry when they call, and
    // the usual health, shield, down, dead, riding, sky, far.
    cards(list) {
      const key = list.map((p) => p.id).join(); if (key !== lineup) { lineup = key; for (const id of [...all.keys()]) if (!list.some((p) => p.id === id)) drop(id); }
      const now = performance.now();
      for (const p of list) {
        const c = all.get(p.id) || add(p), state = condition(p), health = p.dead ? 0 : p.down ? p.bleed : p.health, shield = p.dead || p.down ? 0 : p.shield, total = health + shield;
        if (c.state !== state) { c.state = state; c.card.dataset.state = c.tag.dataset.state = state; }
        const care = state === "down" ? p.care : null, mood = care ? "care" : p.cry ? "cry" : ""; if (c.mood !== mood) { c.mood = mood; c.card.dataset.mood = c.tag.dataset.mood = mood; }
        if (state === "down") { style(c.help, "--p", (care ? care.k : p.bleed / 100).toFixed(3)); say(c.plea, care ? care.kind === "stim" ? "Using a stim" : "Getting help" : p.cry ? "Help me!" : "Needs help"); }
        // The storm and bleeding take a little at a time. Those don't flash.
        if (!p.down && !p.dead && c.total - total > 3 && now - (c.flashed || 0) > 250) { c.flashed = now; flash(c); } c.total = p.down ? 0 : total;
        for (const n of [c.card, c.tag, c.pal]) if (n) style(n, "--tone", p.tone);
        say(c.name, p.name); say(c.named, p.name); say(c.far, care ? "Getting up" : words[state] || (p.far >= 5 ? round(p.far) + " m" : ""));
        if (c.skin !== p.skin) { c.skin = p.skin; c.img.src = p.skin; }
        if (c.using !== p.mend) { c.using = p.mend; c.mend.hidden = !p.mend; if (p.mend) c.mend.src = p.mend; }
        [[shield, c.rows[0], c.sh], [health, c.rows[1], c.hp]].forEach(([v, row, thin]) => { const w = round(max(0, min(100, v))) + "%"; style(row.fill, "--w", w); style(thin, "--w", w); say(row.n, String(ceil(v))); });
      }
    },
    // Runs every frame. show: names over heads are on. Knocked teammates always show.
    tags(camera, list, me, yaw, show, hide) {
      for (const p of list) {
        const c = all.get(p.id); if (!c) continue; const gone = p.dead || p.riding;
        if (c.pal) { const turn = atan2(p.x - me.x, p.z - me.z) - yaw, off = atan2(sin(turn), cos(turn)) * 180 / PI * -2.8, out = gone || abs(off) > (c.wide ??= compass.clientWidth || 300) / 2 - 8; if (c.pal.hidden !== out) c.pal.hidden = out; if (!out) c.pal.style.transform = "translateX(" + round(off) + "px)"; }
        const off = hide || gone || !(show || p.down); if (c.tag.hidden !== off) c.tag.hidden = off; if (off) continue;
        at.set(p.x, p.y + (p.down ? 1 : 1.82), p.z).project(camera); const s = spotOn(at.x, at.y, at.z), d = hypot(p.x - me.x, p.y - me.y, p.z - me.z);
        if (c.off !== s.off) { c.off = s.off; c.tag.classList.toggle("off", s.off); }
        if (s.off) style(c.tag, "--turn", s.turn.toFixed(2) + "rad");
        const near = d < 60; if (c.near !== near) { c.near = near; c.tag.classList.toggle("far", !near); }
        say(c.away, d >= 8 ? round(d) + " m" : "");
        c.tag.style.transform = "translate(" + ((s.x + 1) * innerWidth / 2).toFixed(1) + "px," + ((1 - s.y) * innerHeight / 2).toFixed(1) + "px) translate(-50%," + (s.off ? "-50%" : "-100%") + ")";
      }
    },
  };
}
