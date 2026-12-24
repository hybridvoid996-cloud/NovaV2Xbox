// Turns raw mouse steps into a steady view.
// While the cursor is captured, browsers now and then report a false leap: for
// an instant the mouse seems to move many times faster than your hand. Hold
// such a step for a moment. A real flick keeps that speed, a false one is gone
// again within a frame or two.
export function mouseFilter({ faster = 4, least = 90, speed = 10, wait = 12, memory = 120 } = {}) {
  // Your hand speed over the last few steps. Single steps are unevenly timed.
  let recent = [];
  const pace = () => { let d = 0, t = 0; for (const [size, gap] of recent) { d += size; t += gap; } return t ? d / Math.max(t, 3) : 0; };
  let at = -Infinity, held = null, quiet = -Infinity, blocked = 0;
  return {
    get blocked() { return blocked; },
    // The first steps after capturing the cursor measure the capture, not you.
    captured(now) { recent = []; held = null; at = now; quiet = now + 45; },
    step(x, y, now) {
      if (now < quiet) return [0, 0];
      const gap = now - at, size = Math.hypot(x, y);
      // Pixels per millisecond, so a slow frame does not look like a leap.
      const rate = size / (gap > memory ? 8 : Math.max(3, gap));
      if (gap > memory) { recent = []; held = null; }
      at = now;
      if (held) {
        if (x * held.x + y * held.y > 0 && size > held.peak * .35) {
          held.x += x; held.y += y; held.peak = Math.max(held.peak, size); held.steps++;
          if (now - held.since < (held.steps > 2 ? wait : wait * 2)) return [0, 0];
          const all = [held.x, held.y];
          held = null; recent = [[size, gap]];
          return all;
        }
        held = null; blocked++;
      }
      if (size > least && rate > speed && rate > pace() * faster) {
        held = { x, y, peak: size, since: now, steps: 1 };
        return [0, 0];
      }
      recent.push([size, Math.min(gap, 40)]);
      if (recent.length > 6) recent.shift();
      return [x, y];
    },
  };
}
