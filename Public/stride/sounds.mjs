// Real recorded sounds: guns, reloads, the pickaxe and what it hits.
// scripts/sounds/make.mjs builds the two sheets and the list of clips.
import { clips } from "./clips.mjs?v=1";

const takes = {};
for (const name of Object.keys(clips)) (takes[name.replace(/-\d+$/, "")] ??= []).push(name);
// How loud each gun is, next to the others.
const power = { twin: .5, stinger: .5, nightcap: .34, sidekick: .56, whirlwind: .42, scar: .56, sunspear: .56, drumline: .56, thornbow: .5, longhorn: .72, pathfinder: .7, thunder: .7, tac: .64, havoc: .72, legendary: .8, hunting: .8, skyrail: .82, doorknocker: .82, kingsroar: .85 };
const shells = [[.1, "shell"], [.3, "shell"], [.5, "shell"], [.8, "pump"]], box = [[.08, "out-0"], [.52, "in-0"], [.8, "rack-0"]];
// What your hands do during a reload, and how far into it.
const hands = { thunder: shells, tac: shells, havoc: shells, legendary: shells, kingsroar: shells, doorknocker: [[.12, "out-0"], [.4, "shell"], [.56, "shell"], [.84, "rack-0"]], longhorn: [[.1, "out-1"], [.36, "shell"], [.52, "shell"], [.84, "rack-1"]], hunting: [[.12, "shell"], [.55, "bolt"]], sidekick: [[.08, "out-1"], [.5, "in-1"], [.8, "rack-1"]], thornbow: [[.2, "out-1"], [.7, "rack-0"]] };
// Guns you work by hand after every shot.
const work = { tac: ["pump", .16], legendary: ["pump", .36], kingsroar: ["pump", .34], havoc: ["pump", .24], hunting: ["bolt", .42] };
const brass = new Set(["scar", "twin", "stinger", "sidekick", "drumline", "pathfinder", "whirlwind", "nightcap", "sunspear"]);

export const materials = ["wood", "tree", "brick", "metal", "body"];
export function soundbox({ audio, bus }) {
  const sheets = {}, last = {};
  function load(file) {
    if (sheets[file]) return; const sheet = sheets[file] = {};
    fetch("./sounds/" + file + ".wav?v=1").then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })
      .then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data)).then((buffer) => { sheet.buffer = buffer; })
      .catch((error) => { console.warn("Could not load the " + file + " sounds", error); setTimeout(() => { delete sheets[file]; }, 5000); });
  }
  const warm = () => { load("tools"); load("guns"); };
  // A name like "wood" picks one of its takes, never the same one twice.
  function pick(name) { const list = takes[name]; if (!list) return clips[name] ? name : null; let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === last[name]) i = (i + 1) % list.length; last[name] = i; return list[i]; }
  function play(name, { gain = .5, rate = 1, vary = .035, after = 0, out = bus("tools"), dull = 0 } = {}) {
    const ctx = audio(), id = pick(name); if (!ctx || !id || !out) return null;
    const [file, at, length] = clips[id], buffer = sheets[file]?.buffer; if (!buffer) { load(file); return null; }
    const source = ctx.createBufferSource(), volume = ctx.createGain(); source.buffer = buffer; source.playbackRate.value = rate * (1 - vary + Math.random() * vary * 2); volume.gain.value = gain * (.94 + Math.random() * .12);
    let end = source; if (dull) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = dull; source.connect(f); end = f; }
    end.connect(volume).connect(out); source.start(ctx.currentTime + after, at, length); return source;
  }
  return {
    warm, play,
    // Your own shot, the action that follows and the brass on the ground.
    shot(id) {
      if (!takes["shot-" + id]) return false; const out = bus("guns"); play("shot-" + id, { gain: power[id] ?? .6, vary: .02, out });
      if (work[id]) play(work[id][0], { gain: .34, after: work[id][1], out });
      else if (brass.has(id) && Math.random() < .6) play("case", { gain: .05, vary: .12, after: .34 + Math.random() * .16, out });
      return true;
    },
    // Someone else's shot. Distance takes the highs first.
    far(id, distance, out) { play("shot-" + (takes["shot-" + id] ? id : "scar"), { gain: (power[id] ?? .6) * 1.15, vary: .03, out, dull: Math.max(700, 15000 / (1 + distance * .055)), after: Math.min(.35, distance / 343) }); },
    steps: (id) => hands[id] ?? box,
    hand(name) { play(name, { gain: .5, out: bus("guns") }); },
    hit(kind, gain = .62) { play(kind, { gain, vary: .05 }); },
  };
}
