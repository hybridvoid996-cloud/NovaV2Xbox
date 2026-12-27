// Throwing things and putting them down. Numbers only: where both hands are and
// how the back turns, seen from between the shoulders. x points to your left.
const { max, min } = Math, clamp = (v) => max(0, min(1, v)), smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
// How each thing leaves the hand. Anything not in here does not use this.
export const throwKinds = { boinger: "lob", thunderegg: "lob", splashflask: "lob", skyplate: "place", emberlamp: "place" };
// The arm goes back first, so a throw leaves the hand a moment after the click.
export const WIND = .2, OVER = .68;
//          when  right hand            which way it points   left hand            turn  lean
const tracks = {
  lob: [
    [0,    [-.14, -.10, .30],  [0, 1, .15],   [.12, -.14, .32],  0,    0],
    [.13,  [-.44, .17, -.22],  [-.3, 1, -.5], [.20, .06, .47],   -.62, -.17],
    [.2,   [-.27, .43, .16],   [-.1, 1, .25], [.30, -.10, .34],  .02,  .08],
    [.28,  [-.02, .13, .53],   [.1, .5, 1],   [.33, -.26, .10],  .42,  .27],
    [.38,  [.14, -.27, .40],   [.4, -.3, 1],  [.31, -.33, -.05], .52,  .33],
    [OVER, [-.14, -.10, .30],  [0, 1, .15],   [.12, -.14, .32],  0,    0],
  ],
  place: [
    [0,    [-.12, -.12, .32],  [0, 1, .1],    [.12, -.14, .32],  0,    0],
    [.15,  [-.10, -.50, .42],  [0, 1, .1],    [.17, -.44, .36],  -.1,  .78],
    [.25,  [-.10, -.50, .42],  [0, 1, .1],    [.17, -.44, .36],  -.1,  .80],
    [OVER, [-.12, -.12, .32],  [0, 1, .1],    [.12, -.14, .32],  0,    0],
  ],
};
export function tossPose(t, kind = "lob") {
  const list = tracks[kind] || tracks.lob; let i = 0; while (i < list.length - 2 && t > list[i + 1][0]) i++;
  const a = list[i], b = list[i + 1], raw = clamp((t - a[0]) / (b[0] - a[0]));
  // The throw itself keeps its speed from one key to the next.
  const k = kind === "lob" && i > 0 && i < 4 ? raw : raw * raw * (3 - 2 * raw), mix = (x, y) => Array.isArray(x) ? x.map((v, n) => v + (y[n] - v) * k) : x + (y - x) * k;
  const go = kind === "lob" ? WIND : .17;
  return { right: mix(a[1], b[1]), axis: mix(a[2], b[2]), left: mix(a[3], b[3]), turn: mix(a[4], b[4]), lean: mix(a[5], b[5]), w: smooth(0, .07, t) * (1 - smooth(.44, OVER, t)), holding: t < go, empty: t >= go && t < .42, fist: t < go ? 1 : 1 - smooth(go, go + .05, t) * (1 - smooth(.4, .55, t)) };
}
