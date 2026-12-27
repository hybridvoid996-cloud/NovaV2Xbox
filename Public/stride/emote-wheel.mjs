// The emote wheel: press its key, pick one of eight, and dance until you move.
// Also reads other players' emotes and plays the music of whoever is close.
import { emotes, emoteIds } from "./emotes.mjs?v=2";
import { picture } from "./catalog.mjs";

// What goes over the network: the emote's number and when it began.
export const toWire = (e, now) => (e ? [e.index, (e.since ??= Math.round(now - e.t * 1000))] : null);
export function fromWire(a, now, was) {
  if (!Array.isArray(a) || a.length !== 2 || !Number.isInteger(a[0]) || !Number.isFinite(a[1])) return null;
  const id = emoteIds[a[0]]; if (!id) return null;
  if (was?.id === id && was.since === a[1]) return was;
  return { ...emotes[id], index: a[0], since: a[1], t: Math.min(3600, Math.max(0, (now - a[1]) / 1000)) };
}
export const starting = (id, face) => ({ ...emotes[id], index: emoteIds.indexOf(id), t: 0, face });

// The music of whoever dances closest. Call it every frame with everyone in sight.
// Two songs at once are only noise, so there is one, and it stays with its dancer
// until they stop or somebody else is clearly closer for a moment.
export function crowd(practice, reach = 24, clock = () => performance.now()) {
  let on = null, rival = null, since = 0;
  const end = () => { on?.tune.stop(); on = null; };
  return (dancers) => {
    let best = null; for (const d of dancers) if (d.far < reach && (!best || d.far < best.far)) best = d;
    const now = on && dancers.find((d) => d.key === on.key && d.far < reach);
    if (on && (!now || now.emote.id !== on.id || on.tune.over)) end();
    if (on && best.key !== on.key && best.far < now.far * .7 - .5) { if (rival !== best.key) { rival = best.key; since = clock(); } else if (clock() - since > 700) end(); } else rival = null;
    const who = on ? now : best; if (!who) return;
    if (!on) { const tune = practice.tune?.(who.emote.id, who.emote.t); if (!tune) return; on = { key: who.key, id: who.emote.id, tune, level: -1 }; rival = null; }
    const level = Math.round((1 - who.far / reach) ** 1.4 * 20) / 20; if (level !== on.level) on.tune.level = on.level = level;
  };
}

export function emoteWheel({ slots, runner, practice, ready, key }) {
  const box = document.createElement("section");
  box.id = "emoteWheel"; box.hidden = true; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Emotes");
  const N = 8, R = 188, r0 = 74, size = 460, mid = size / 2;
  const spot = (i, r, off = 0) => { const a = (i + off) / N * Math.PI * 2 - Math.PI / 2; return [mid + Math.cos(a) * r, mid + Math.sin(a) * r]; };
  const wedge = (i) => { const [a, b] = spot(i, R + 26, -.485), [c, d] = spot(i, R + 26, .485), [e, f] = spot(i, r0, .47), [g, h] = spot(i, r0, -.47); return `M${a} ${b}A${R + 26} ${R + 26} 0 0 1 ${c} ${d}L${e} ${f}A${r0} ${r0} 0 0 0 ${g} ${h}Z`; };
  box.innerHTML = `<div class="wheel"><svg viewBox="0 0 ${size} ${size}" aria-hidden="true">${Array.from({ length: N }, (_, i) => `<path d="${wedge(i)}"/>`).join("")}</svg>
    ${Array.from({ length: N }, (_, i) => { const [x, y] = spot(i, 146); return `<button style="left:${x / size * 100}%;top:${y / size * 100}%"><img alt=""><i>${i + 1}</i></button>`; }).join("")}
    <div class="named"><b></b><small></small></div></div>`;
  document.body.append(box);
  const paths = [...box.querySelectorAll("path")], buttons = [...box.querySelectorAll("button")], title = box.querySelector("b"), hint = box.querySelector("small");
  let pick = -1, x = 0, y = 0, tune, opened = 0, face = 0;
  const list = () => Array.from({ length: N }, (_, i) => slots()[i] ?? null);
  function mark(i) {
    pick = i; paths.forEach((p, k) => p.classList.toggle("on", k === i)); buttons.forEach((b, k) => b.classList.toggle("on", k === i));
    const id = list()[i]; title.textContent = id ? emotes[id].name : i < 0 ? "Emotes" : "Empty"; hint.textContent = i < 0 ? "Point at one" : id ? "Click to play" : "Fill it in the Locker";
  }
  function show(open) {
    if (open === !box.hidden) return;
    box.hidden = !open; x = y = 0; opened = performance.now(); mark(-1);
    if (open) list().forEach((id, i) => { const img = buttons[i].firstChild; img.hidden = !id; if (id) img.src = picture(id); buttons[i].setAttribute("aria-label", id ? emotes[id].name : "Empty"); });
  }
  function stop() { if (!runner.emote) return; runner.emote = null; tune?.stop(); tune = null; }
  function play(id) {
    show(false); if (!emotes[id] || !ready()) return false;
    stop(); runner.emote = starting(id, face); tune = practice.tune?.(id, 0, true); return true;
  }
  buttons.forEach((b, i) => { b.onpointerenter = () => mark(i); b.onclick = () => play(list()[i]); });
  box.onpointerdown = (e) => { if (e.target === box) show(false); e.stopPropagation(); };
  return {
    get open() { return !box.hidden; }, get playing() { return !!runner.emote; }, stop, play,
    close() { show(false); },
    // The same key opens the wheel, closes it, and stops a dance.
    toggle(yaw) { face = yaw; if (!box.hidden) return show(false); if (runner.emote) return stop(); if (ready()) show(true); },
    // Holding the key works too: let go while pointing at one and it plays.
    release() { if (!box.hidden && pick >= 0 && performance.now() - opened > 220) play(list()[pick]); },
    digit(n) { play(list()[n - 1]); },
    choose() { if (pick >= 0) play(list()[pick]); else show(false); },
    point(dx, dy) {
      x += dx; y += dy; const d = Math.hypot(x, y); if (d > 110) { x *= 110 / d; y *= 110 / d; }
      if (d > 26) { const i = ((Math.round((Math.atan2(y, x) + Math.PI / 2) / (Math.PI * 2) * N) % N) + N) % N; if (i !== pick) mark(i); }
    },
    update(dt, busy) { if (busy) { stop(); show(false); } else if (runner.emote) runner.emote.t += dt; },
    name: key,
  };
}
