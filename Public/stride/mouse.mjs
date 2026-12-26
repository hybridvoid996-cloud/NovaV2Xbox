// Turns raw mouse steps into a steady view.
// While the cursor is captured, browsers now and then report a false leap: for
// an instant the mouse seems to move many times faster than your hand. Hold
// such a step for a moment. A real flick keeps that speed, a false one is gone
// again within a frame or two.
// One step can bundle many readings of the mouse. When the browser shows them
// (`parts`), they settle it: your hand spreads a flick over many readings, a
// false leap sits in a single one.
export function mouseFilter({ faster = 4, least = 90, speed = 10, wait = 12, memory = 120 } = {}) {
  // Your hand speed over the last few steps. Single steps are unevenly timed.
  let recent = [];
  const pace = () => { let d = 0, t = 0; for (const [size, gap] of recent) { d += size; t += gap; } return t ? d / Math.max(t, 3) : 0; };
  let at = -Infinity, held = null, quiet = -Infinity, blocked = 0;
  // The largest single reading of the last moment.
  let grain = 0;
  const read = (x, y, parts) => {
    if (!parts || parts.length < 2) return null;
    let sx = 0, sy = 0, total = 0, top = 0, second = 0, at = 0;
    parts.forEach(([a, b], i) => { const d = Math.hypot(a, b); sx += a; sy += b; total += d; if (d > top) { second = top; top = d; at = i; } else if (d > second) second = d; });
    // Readings that do not add up to the step are no help.
    if (Math.hypot(sx - x, sy - y) > 2 + Math.hypot(x, y) * .1) return null;
    return { top, second, total, part: parts[at], smooth: parts.length >= 4 && top + second <= total * .65 };
  };
  return {
    get blocked() { return blocked; },
    // The first steps after capturing the cursor measure the capture, not you.
    captured(now) { recent = []; held = null; grain = 0; at = now; quiet = now + 45; },
    step(x, y, now, parts) {
      if (now < quiet) return [0, 0];
      const gap = now - at, size = Math.hypot(x, y);
      // Pixels per millisecond, so a slow frame does not look like a leap.
      const rate = size / (gap > memory ? 8 : Math.max(3, gap));
      if (gap > memory) { recent = []; held = null; grain = 0; }
      at = now;
      const seen = read(x, y, parts), probe = seen ? seen.top : size, before = grain;
      if (seen) grain = Math.max(seen.top, grain * .6);
      // One reading far beyond its neighbours, however small the step is.
      const usual = seen ? Math.max(seen.second, before) : 0;
      if (!held && usual && seen.top >= 40 && seen.top > usual * 6) {
        const [a, b] = seen.part; held = { x: a, y: b, peak: seen.top, since: now, steps: 1 }; grain = usual;
        recent.push([Math.hypot(x - a, y - b), Math.min(gap, 40)]); if (recent.length > 6) recent.shift();
        return [x - a, y - b];
      }
      // Clearly a hand: never hold it back.
      if (seen?.smooth && size > least) {
        const all = held && x * held.x + y * held.y > 0 && probe > held.peak * .35 ? [x + held.x, y + held.y] : [x, y];
        if (held && all[0] === x && all[1] === y) blocked++;
        held = null; recent.push([size, Math.min(gap, 40)]); if (recent.length > 6) recent.shift();
        return all;
      }
      if (held) {
        if (x * held.x + y * held.y > 0 && probe > held.peak * .35) {
          held.x += x; held.y += y; held.peak = Math.max(held.peak, probe); held.steps++;
          if (now - held.since < (held.steps > 2 ? wait : wait * 2)) return [0, 0];
          const all = [held.x, held.y];
          held = null; recent = [[size, gap]];
          return all;
        }
        held = null; blocked++;
      }
      if (size > least && rate > speed && rate > pace() * faster) {
        held = { x, y, peak: probe, since: now, steps: 1 };
        return [0, 0];
      }
      recent.push([size, Math.min(gap, 40)]);
      if (recent.length > 6) recent.shift();
      return [x, y];
    },
  };
}
