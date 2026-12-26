// Your arena points while you play: the total under the minimap, what the next
// placement is worth, and a pop every time you earn some.
import { awards } from "./rules.mjs?v=147";
const el = (tag, name, text, home) => { const e = document.createElement(tag); if (name) e.className = name; if (text !== undefined) e.textContent = text; home?.append(e); return e; };
const gem = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 1 29 9v14L16 31 3 23V9z" fill="#1b0f4d"/><path d="M16 3.4 27 10.2 16 16z" fill="#c9a6ff"/><path d="M16 3.4 5 10.2 16 16z" fill="#f0dcff"/><path d="M27 10.2v11.6L16 16z" fill="#8a4dff"/><path d="M5 10.2v11.6L16 16z" fill="#b57bff"/><path d="M27 21.8 16 28.6V16z" fill="#5a22d6"/><path d="M5 21.8 16 28.6V16z" fill="#7a37f2"/><path d="m16 9.2 2 4.4 4.8.5-3.6 3.2 1 4.7-4.2-2.4-4.2 2.4 1-4.7-3.6-3.2 4.8-.5z" fill="#ffe27a"/></svg>';
// The next placement that pays when `left` teams are still in it.
export const nextAward = (left) => awards.find(([rank]) => rank < left);
export function scoreboard(home) {
  const box = el("div"); box.id = "arenaHype"; box.innerHTML = gem; home.append(box);
  const main = el("div", "sum", undefined, box), label = el("small", "", "Arena points", main), sum = el("b", "", "0", main), run = el("span", "run", "+0", box), goal = el("div", "goal", undefined, box), aim = el("em", "", "", goal), worth = el("strong", "", "", goal), bar = el("i", "", undefined, goal);
  const pops = el("div"); pops.id = "pointPops"; pops.setAttribute("role", "status"); document.body.append(pops);
  let shown = 0, ticking = 0, from = 0;
  const write = (n) => { sum.textContent = Math.round(n).toLocaleString(); };
  return {
    // total is "Practice" when nothing is saved, so then this match is what counts.
    set(total, earned) {
      const real = typeof total === "number", to = real ? total : earned, start = performance.now(); label.textContent = real ? "Arena points" : "Points · Practice"; run.textContent = "+" + earned; run.title = "This match"; run.hidden = !real; box.classList.toggle("up", earned > 0);
      cancelAnimationFrame(ticking); from = shown; if (from === to || !earned) { shown = to; return write(to); }
      const step = (now) => { const k = Math.min(1, Math.max(0, now - start) / 700); shown = from + (to - from) * (1 - (1 - k) ** 3); write(shown); if (k < 1) ticking = requestAnimationFrame(step); }; ticking = requestAnimationFrame(step);
    },
    left(n) { const next = nextAward(n); goal.classList.toggle("done", !next); if (!next) { aim.textContent = "Every placement earned"; worth.textContent = ""; bar.style.setProperty("--k", 1); return; } const [rank, value] = next, before = awards[awards.indexOf(next) - 1]?.[0] ?? 30; aim.textContent = rank === 1 ? "Win the match" : "Top " + rank + " · " + (n - rank) + " to go"; worth.textContent = "+" + value; bar.style.setProperty("--k", Math.max(.04, Math.min(1, (before - n) / (before - rank)))); },
    pop(n, why) { const p = el("p", "", undefined, pops); p.insertAdjacentHTML("afterbegin", gem); el("b", "", "+" + n, p); el("span", "", why, p); box.classList.remove("hit"); void box.offsetWidth; box.classList.add("hit"); setTimeout(() => p.remove(), 2700); while (pops.children.length > 3) pops.firstChild.remove(); },
  };
}
