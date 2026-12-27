// The screen while you are knocked: how long you have, who is coming, and your
// Comeback Stim. Also the card that shows who got you.
const el = (name, host, tag = "div", text) => { const n = document.createElement(tag); if (name) n.className = name; if (text !== undefined) n.textContent = text; host?.append(n); return n; };
const say = (n, text) => { if (n.textContent !== text) n.textContent = text; }, hide = (n, on) => { if (n.hidden !== on) n.hidden = on; };
const cross = '<path class="cross" d="M26 18h8v8h8v8h-8v8h-8v-8h-8v-8h8z"/>';
const dial = '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="25"/><circle class="run" cx="30" cy="30" r="25" pathLength="1"/>' + cross + "</svg>";
// Who can still help, closest first, and what to say about it.
export function rescue(mates, me) {
  const up = mates.filter((p) => !p.dead && !p.down && !p.riding).map((p) => ({ p, d: Math.hypot(p.x - me.x, (p.y || 0) - (me.y || 0), p.z - me.z) })).sort((a, b) => a.d - b.d);
  return up[0] || null;
}
export function downedView(press) {
  const box = el("", document.body); box.id = "isleDown"; box.hidden = true; box.setAttribute("role", "status");
  const card = el("card", box), ring = el("dial", card); ring.innerHTML = dial; const left = el("", ring, "b"), text = el("text", card), title = el("", text, "strong"), note = el("", text, "span");
  const use = el("use", box, "button"), key = el("", use, "kbd"), pic = el("", use, "img"), name = el("", use, "span"), time = el("", use, "em", "5 s"), hint = el("hint", box, "small"); use.type = "button"; pic.src = "./gear/stim.webp?v=2"; pic.alt = "";
  use.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); press(); };
  let far = null, farAt = 0, coming = 0;
  return {
    // state: bleed 0 to 100, stims, jab and aid 0 to 1, helper, near (from rescue), key, squad.
    update(s, now) {
      hide(box, !s); if (!s) { far = null; coming = 0; return; }
      const busy = s.jab || s.aid, kind = s.jab ? "jab" : s.aid ? "aid" : "bleed"; if (box.dataset.kind !== kind) box.dataset.kind = kind;
      if (now - farAt > 500) { farAt = now; const d = s.near?.d; if (far !== null && d !== undefined && far - d > .7) coming = now; far = d ?? null; }
      box.style.setProperty("--p", (busy || s.bleed / 100).toFixed(3)); box.style.setProperty("--worry", (busy ? .25 : 1 - s.bleed / 160).toFixed(2));
      say(left, String(Math.ceil(busy ? (1 - busy) * 5 : s.bleed / 2)));
      say(title, s.jab ? "Getting back up" : s.aid ? s.helper + " is picking you up" : "You’re knocked");
      say(note, s.jab ? "Hold on, the stim is working" : s.aid ? "Stay still" : s.near ? s.near.name + (now - coming < 1600 ? " is coming  ·  " : " is ") + Math.round(s.near.d) + " m" + (now - coming < 1600 ? "" : " away") : s.stims ? "Nobody can reach you. Use your stim" : "Hold on");
      hide(use, !s.stims || !!s.aid && !s.jab); say(key, s.key); say(name, s.jab ? "Stop" : "Use Comeback Stim" + (s.stims > 1 ? "  ×" + s.stims : "")); hide(pic, !!s.jab); hide(time, !!s.jab);
      hide(hint, !!busy || !s.near); say(hint, "Middle click to call for help");
    },
  };
}
// foe: name, face (a picture), gun, icon, life (what they had left), far. Or just a cause.
export function foeCard({ name, face, gun, icon, life, far, cause }) {
  const n = el("foeCard"); if (!name) { el("", el("who", n), "strong", cause); return n; }
  const img = el("", el("foeFace", n), "img"), who = el("who", n); img.alt = ""; img.onerror = () => { img.onerror = null; img.src = "./shop/ramirez.webp?v=2"; }; img.src = face;
  el("", who, "small", "Eliminated by"); el("", who, "strong", name); const row = el("row", who);
  if (gun) { const g = el("", row, "span"); if (icon) { const i = el("", g, "img"); i.alt = ""; i.src = icon; } g.append(gun); }
  if (far >= 1) el("", row, "span", Math.round(far) + " m away"); if (life > 0) el("", row, "span", Math.ceil(life) + " health left"); return n;
}
