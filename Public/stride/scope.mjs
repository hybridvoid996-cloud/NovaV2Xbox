// Looking through a scope: the glass, the tube around it and the marks, one look
// for every gun that has one. The game moves the camera, this only draws on top.
const { PI, sin, cos, exp, max, min, hypot } = Math;
export const scoped = {
  hunting: { zoom: "3×", tone: "#ff4a3d", glass: "#ffd9a8" },
  pathfinder: { zoom: "2.5×", tone: "#ffb52e", glass: "#c9ffb0" },
  skyrail: { zoom: "3×", tone: "#5ff2ff", glass: "#9fd8ff" },
};
const line = (x1, y1, x2, y2, w = 1.2, extra = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}" ${extra}/>`;
const ticks = (from, to, step, f) => { let s = ""; for (let v = from; v <= to + .01; v += step) s += f(v); return s; };
// Marks are drawn in a box from -500 to 500; the glass has a radius of 470.
const marks = {
  // A hunter's cross: heavy posts, thin middle, dots to hold over with.
  hunting: (c) => `<g stroke="#0b0d10">${line(-470, 0, -190, 0, 9)}${line(190, 0, 470, 0, 9)}${line(0, 190, 0, 470, 9)}${line(0, -470, 0, -190, 9)}${line(-190, 0, -16, 0, 1.8)}${line(16, 0, 190, 0, 1.8)}${line(0, -190, 0, -16, 1.8)}${line(0, 16, 0, 190, 1.8)}${ticks(40, 160, 40, (v) => line(-v, -7, -v, 7, 1.8) + line(v, -7, v, 7, 1.8) + line(-7, -v, 7, -v, 1.8))}</g>
    <g fill="#0b0d10">${ticks(40, 160, 40, (v) => `<circle cx="0" cy="${v}" r="4.4"/>`)}</g><g class="glow"><circle r="3.6" fill="${c}"/></g>`,
  // A chevron with a ladder under it, for quick shots.
  pathfinder: (c) => `<g stroke="#10130c">${line(-470, 0, -250, 0, 6)}${line(250, 0, 470, 0, 6)}${line(0, 250, 0, 470, 6)}${line(-250, 0, -60, 0, 1.6)}${line(60, 0, 250, 0, 1.6)}${ticks(90, 240, 50, (v) => line(-v, -9, -v, 0, 1.6) + line(v, -9, v, 0, 1.6))}${[52, 88, 128, 172].map((y, i) => line(-26 + i * 5, y, 26 - i * 5, y, 2)).join("")}${line(0, 34, 0, 250, 1.6)}</g>
    <g class="glow" fill="none" stroke="${c}" stroke-width="4.4" stroke-linejoin="round"><path d="M-21 24L0 0L21 24"/></g><g fill="#10130c" font-size="15" font-weight="800" font-family="Inter,sans-serif">${[2, 3, 4, 5].map((n, i) => `<text x="${33 - i * 5}" y="${[57, 93, 133, 177][i]}">${n}</text>`).join("")}</g>`,
  // All light: brackets, a charge ring and a fine cross.
  skyrail: (c) => `<g class="glow" fill="none" stroke="${c}" stroke-width="2.6">${line(-300, 0, -34, 0, 1.6)}${line(34, 0, 300, 0, 1.6)}${line(0, -300, 0, -34, 1.6)}${line(0, 34, 0, 300, 1.6)}${[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => `<path d="M${x * 150} ${y * 112}V${y * 150}H${x * 112}"/><path d="M${x * 14} ${y * 6}L${x * 6} ${y * 14}"/>`).join("")}<circle r="225" opacity=".22" stroke-width="7"/><circle class="charge" r="225" pathLength="1" stroke-width="7" stroke-dasharray="1 1" transform="rotate(-90)"/>${ticks(0, 345, 15, (a) => { const s = sin(a * PI / 180), k = cos(a * PI / 180), l = a % 45 ? 338 : 328; return line((s * l).toFixed(1), (k * l).toFixed(1), (s * 350).toFixed(1), (k * 350).toFixed(1), 1.6); })}<circle r="2.6" fill="${c}" stroke="none"/></g>`,
};
export const drawMarks = (id) => marks[id](scoped[id].tone);
// How far the scope is up, and what the shadow in the tube does when you turn or shoot.
export const scopeState = () => ({ open: 0, x: 0, y: 0, vx: 0, vy: 0, kick: 0 });
export function scopeStep(s, want, turned, tilted, fired, dt) {
  dt = min(dt, .05); s.open = want ? min(1, s.open + dt / .17) : max(0, s.open - dt / .12); if (fired) { s.kick = 1; s.vy += 5; }
  // The eye never sits quite still behind the glass: it trails a turn and springs back.
  for (const [at, speed, push] of [["x", "vx", turned], ["y", "vy", tilted]]) { s[speed] += (-s[at] * 150 - s[speed] * 19) * dt + max(-.25, min(.25, push)) * 26; s[at] = max(-1, min(1, s[at] + s[speed] * dt)); }
  s.kick *= exp(-dt * 7); if (!s.open) s.x = s.y = s.vx = s.vy = s.kick = 0; return s;
}
const rise = (a, b, v) => { const k = max(0, min(1, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
// The camera goes to the glass while the picture is dark.
export const eyeTo = (open) => rise(.1, .62, open);
export function scopeView() {
  const box = document.createElement("div"); box.id = "scopeView"; box.hidden = true; box.setAttribute("aria-hidden", "true");
  box.innerHTML = `<div class="tube"><div class="glass"></div><svg class="marks" viewBox="-500 -500 1000 1000"></svg><div class="eye"></div><div class="rim"></div><div class="info"><b></b><span></span></div></div><div class="blink"></div>`;
  document.body.append(box); const [svg, info] = [box.querySelector(".marks"), box.querySelector(".info")]; let id = "", wrote = "";
  return {
    // charge: 0 … 1, how ready the next shot is. range: metres, or nothing in the way.
    show(s, item, charge, range, t) {
      const on = s.open > 0 && !!scoped[item]; if (box.hidden === on) { box.hidden = !on; } document.body.classList.toggle("scoping", on && s.open > .4); if (!on) return;
      if (id !== item) { id = item; const look = scoped[item]; svg.innerHTML = drawMarks(item); box.dataset.gun = item; box.style.setProperty("--tone", look.tone); box.style.setProperty("--glass", look.glass); info.firstChild.textContent = look.zoom; }
      const v = box.style, breath = sin(t * 1.5) * .05; v.setProperty("--up", rise(.42, .72, s.open).toFixed(3)); v.setProperty("--dark", (rise(.12, .45, s.open) * (1 - rise(.55, 1, s.open))).toFixed(3));
      v.setProperty("--x", (s.x + breath * .6).toFixed(3)); v.setProperty("--y", (s.y + breath).toFixed(3)); v.setProperty("--kick", s.kick.toFixed(3)); v.setProperty("--charge", charge.toFixed(3));
      const text = range ? Math.round(range) + " m" : "— m"; if (text !== wrote) info.lastChild.textContent = wrote = text;
    },
  };
}
