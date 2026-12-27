// The shield and health bars. New points fill up, lost points leave a white trail
// behind, and while you heal the bar shows how far you will get.
const { max, min, round, ceil, abs, sign } = Math;
const still = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
export function vitals(box) {
  const rows = [...box.children].map((bar) => ({ bar, number: bar.lastChild, value: null, shown: 0, soon: null, timer: 0 }));
  function count(row, to) {
    cancelAnimationFrame(row.frame || 0); const from = row.shown, began = performance.now(), long = still() ? 0 : min(420, 120 + abs(to - from) * 8);
    const step = (now) => { const k = long ? min(1, max(0, now - began) / long) : 1; row.shown = k === 1 ? to : from + (to - from) * (1 - (1 - k) ** 3); const text = String(ceil(row.shown - .001)); if (row.number.textContent !== text) row.number.textContent = text; if (k < 1) row.frame = requestAnimationFrame(step); };
    step(began);
  }
  function set(row, to) {
    const old = row.value; if (old === to) return; row.value = to; row.bar.style.setProperty("--fill", to * (row.scale || 1) + "%");
    const by = old === null ? 0 : to - old;
    // Small, steady changes like the storm need no counting.
    if (abs(by) < 3) { cancelAnimationFrame(row.frame || 0); row.shown = to; row.number.textContent = String(ceil(to)); return; }
    count(row, to);
    if (by > 0) {
      row.bar.classList.remove("gain"); void row.bar.offsetWidth; row.bar.classList.add("gain"); clearTimeout(row.timer); row.timer = setTimeout(() => row.bar.classList.remove("gain"), 900);
      const plus = document.createElement("em"); plus.textContent = "+" + round(by); plus.setAttribute("aria-hidden", "true"); row.bar.append(plus); setTimeout(() => plus.remove(), 1100);
      for (const old of row.bar.querySelectorAll("em")) if (old !== plus) old.remove();
    }
  }
  return {
    // guard: the overshield, in the modes that have one.
    show(shield, life, guard) { set(rows[0], shield); set(rows[1], life); if (rows[2] && guard !== undefined) { rows[2].scale = 2; set(rows[2], guard); } },
    // Where the bars will be once you are done. Nothing hides it again.
    soon(shield, life) {
      [shield, life].forEach((v, i) => { const row = rows[i], to = v !== undefined && v > (row.value ?? 0) ? v : null; if (to === row.soon) return; row.soon = to; row.bar.classList.toggle("soon", to !== null); if (to !== null) row.bar.style.setProperty("--soon", to + "%"); });
    },
  };
}
