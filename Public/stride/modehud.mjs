// What the special modes show on top of the usual screen: the team score, the
// list of guns, how far the lava is, whether reboots are on, and the card that
// says when you come back.
import * as T from "/vendor/three/three.module.min.js";
import { steps, TOP, REBOOTS } from "./modes.mjs?v=1";
const { ceil, max, min, floor, round } = Math;
const el = (tag, name, home, text) => { const n = document.createElement(tag); if (name) n.className = name; if (text !== undefined) n.textContent = text; home?.append(n); return n; };
const say = (n, text) => { if (n.textContent !== text) n.textContent = text; };
const set = (n, key, v) => { if ((n.kept ??= {})[key] !== v) { n.kept[key] = v; n.style.setProperty(key, v); } };
const clock = (s) => floor(s / 60) + ":" + String(floor(s % 60)).padStart(2, "0");
const flame = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 1c1 5 7 7 7 14a8 8 0 0 1-16 0c0-4 2-6 4-9 0 3 1 4 2 4 2-2 1-6 3-9z" fill="#ff5a12"/><path d="M12.500 11c.5 3 3.500 3.500 3.500 6.500a4 4 0 0 1-8 0c0-2 1.500-3 2-4.500.5 1.500 1 1.500 1.300 1.500.7-1 .6-2.200 1.200-3.500z" fill="#ffd34d"/></svg>';
const van = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 1-9.300 6.300l2.800 1.100A7 7 0 1 0 12 5v3.500L6.500 4 12-.5z" fill="currentColor"/><path d="M12 8.500a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zM7.700 17.500c.5-2.400 2.200-3.600 4.300-3.600s3.800 1.200 4.300 3.600z" fill="currentColor"/></svg>';

export function modeHud(mode, twist, body) {
  const box = el("section", "", body), kind = twist.ladder ? "ladder" : twist.goal ? "rumble" : twist.lava ? "lava" : twist.back ? "reload" : ""; box.id = "modeHud"; box.dataset.kind = kind; box.hidden = true;
  const card = el("section", "", body); card.id = "modeBack"; card.hidden = true;
  card.innerHTML = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle class="run" cx="40" cy="40" r="34" pathLength="1"/></svg>'; const left = el("b", "", card), words = el("div", "words", card), head = el("strong", "", words), note = el("span", "", words);
  let view = () => {};
  if (kind === "rumble") {
    const side = (name, title) => { const s = el("div", "side " + name, box), t = el("small", "", s, title), n = el("b", "", s, "0"), bar = el("i", "", s); return { s, t, n, bar, last: 0 }; };
    const ours = side("ours", "Your team"), goal = el("div", "goal", box), theirs = side("theirs", "Enemies"); el("small", "", goal, "First to"); el("b", "", goal, String(twist.goal));
    view = ({ score, me }) => { for (const [s, n] of [[ours, score.get(me.team)], [theirs, score.get(1 - me.team)]]) { say(s.n, String(min(n, twist.goal))); set(s.bar, "--k", min(1, n / twist.goal).toFixed(3)); if (n > s.last) { s.s.classList.remove("hit"); void s.s.offsetWidth; s.s.classList.add("hit"); } s.last = n; s.s.classList.toggle("ahead", n > (s === ours ? score.get(1 - me.team) : score.get(me.team))); } };
  } else if (kind === "ladder") {
    const strip = el("div", "gunList", box), now = el("div", "now", box), title = el("strong", "", now), step = el("span", "", now), bar = el("i", "", box), board = el("ol", "board", body); board.id = "modeBoard"; board.setAttribute("aria-label", "Leaders");
    const cells = Array.from({ length: 5 }, () => { const c = el("span", "cell", strip), pic = el("img", "", c); pic.alt = ""; return { c, pic }; }); let shown = -1;
    view = ({ score, me, people, called, icon, gunName }) => {
      const at = score.of(me);
      if (at !== shown) {
        shown = at; cells.forEach(({ c, pic }, k) => { const i = at - 1 + k, on = i >= 0 && i <= TOP; c.style.visibility = on ? "" : "hidden"; c.dataset.state = k === 0 ? "done" : k === 1 ? "now" : "next"; c.classList.toggle("last", i === TOP); if (on) pic.src = icon(i === TOP ? -1 : steps[i]); });
        strip.classList.remove("slide"); void strip.offsetWidth; strip.classList.add("slide"); say(title, gunName(at >= TOP ? -1 : steps[at])); say(step, at >= TOP ? "Last step. Get one with it to win" : "Step " + (at + 1) + " of " + (TOP + 1)); set(bar, "--k", (at / TOP).toFixed(3));
      }
      const order = score.board(people.keys()), mine = order.indexOf(me.id), rows = order.slice(0, 3); if (mine > 2) rows.push(me.id);
      rows.forEach((id, i) => { const row = board.children[i] || el("li", "", board); if (!row.firstChild) { el("i", "", row); el("b", "", row); el("em", "", row); } const p = people.get(id); say(row.children[0], String(order.indexOf(id) + 1)); say(row.children[1], p === me ? "You" : called(p)); say(row.children[2], String(score.get(id) + 1)); row.classList.toggle("me", p === me); }); while (board.children.length > rows.length) board.lastChild.remove();
    };
  } else if (kind === "lava") {
    box.innerHTML = flame; const text = el("div", "text", box), big = el("strong", "", text), small = el("small", "", text);
    view = ({ me, t, lava, lavaIn }) => {
      const up = lava > -Infinity, room = me.y - lava; say(big, up ? me.dead ? "Lava at " + round(lava) + " m" : room < 1 ? "Get out of the lava!" : round(room) + " m above the lava" : "Lava in " + clock(max(0, lavaIn))); say(small, up ? "It never stops rising" : "Get up the mountain and build");
      box.classList.toggle("near", up && !me.dead && room < 6);
    };
  } else if (kind === "reload") {
    box.innerHTML = van; const text = el("div", "text", box), big = el("strong", "", text), small = el("small", "", text);
    view = ({ reboots, zone, stages }) => { if (!zone) return; let more = zone.left; if (reboots) { for (let i = zone.stage + (zone.closing ? 1 : 0); i < REBOOTS; i++) more += (i > zone.stage || zone.closing ? stages[i][0] : 0) + stages[i][1]; } box.classList.toggle("off", !reboots); say(big, reboots ? "Reboots on" : "Reboots off"); say(small, reboots ? "for " + clock(max(0, more)) : "Every life counts"); };
  }
  return {
    kind, start() { box.hidden = !kind; },
    update(s) {
      if (s.live && !box.hidden) view(s); if (!twist.back) return;
      const wait = s.me.dead && !s.over && s.me.backAt ? (s.me.backAt - s.now) / 1000 : 0, on = wait > 0 && s.live; if (card.hidden === on) card.hidden = !on; if (!on) return;
      say(left, String(ceil(wait))); set(card, "--k", max(0, 1 - wait / twist.wait).toFixed(3));
      say(head, twist.ground ? "Back in a moment" : twist.back === "squad" ? "You’re coming back" : "Dropping back in"); say(note, twist.back === "squad" ? "As long as a teammate stays up. Their eliminations make it faster" : s.spectating ? "Watching " + s.spectating : twist.keep ? "You keep your guns" : "Your gun stays the same");
    },
  };
}

// Team Rumble: a blue arrow floats over everyone on your side, through walls.
export function buddies(scene, count = 14) {
  const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.beginPath(); g.moveTo(8, 14); g.lineTo(32, 26); g.lineTo(56, 14); g.lineTo(32, 54); g.closePath(); g.lineWidth = 7; g.lineJoin = "round"; g.strokeStyle = "#04142e"; g.stroke(); g.fillStyle = "#48c4ff"; g.fill();
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; const ink = new T.SpriteMaterial({ map, depthTest: false, depthWrite: false, transparent: true, fog: false, sizeAttenuation: false, toneMapped: false });
  const all = Array.from({ length: count }, () => { const s = new T.Sprite(ink); s.visible = false; s.renderOrder = 20; scene.add(s); return s; });
  return { update(list, camera) { all.forEach((s, i) => { const p = list[i]; s.visible = !!p && !p.dead && !p.riding; if (!s.visible) return; const far = Math.hypot(p.x - camera.position.x, p.z - camera.position.z), k = .034 - .016 * min(1, far / 90); s.position.set(p.x, p.y + 2.05 + far * .012, p.z); s.scale.set(k, k, 1); }); } };
}
