// Real recorded sounds: guns, reloads, the pickaxe and what it hits.
// scripts/sounds/make.mjs builds the two sheets and the list of clips.
import { clips } from "./clips.mjs?v=148";

const takes = {};
for (const name of Object.keys(clips)) (takes[name.replace(/-\d+$/, "")] ??= []).push(name);
// How loud each gun is, next to the others. Every clip is made equally loud when it
// plays, so 1 is always the same loudness: a rifle is .8, a pickaxe hit .72.
const power = { twin: .62, stinger: .64, nightcap: .36, sidekick: .74, whirlwind: .6, scar: .8, sunspear: .84, drumline: .8, thornbow: .6, longhorn: 1.15, pathfinder: 1.1, thunder: 1.3, tac: 1.2, havoc: 1.3, legendary: 1.45, hunting: 1.35, skyrail: 1.4, doorknocker: 1.45, kingsroar: 1.5, rattletrap: .6, switchback: 1.15, ironside: .84, cloudburst: 1.1, haymaker: 1.1, skyhammer: 1.2, stormcaller: .8 };
const shells = [[.1, "shell"], [.3, "shell"], [.5, "shell"], [.8, "pump"]], box = [[.08, "out-0"], [.52, "in-0"], [.8, "rack-0"]];
// What your hands do during a reload, and how far into it.
const hands = { thunder: shells, tac: shells, havoc: shells, legendary: shells, kingsroar: shells, doorknocker: [[.12, "out-0"], [.4, "shell"], [.56, "shell"], [.84, "rack-0"]], longhorn: [[.1, "out-1"], [.36, "shell"], [.52, "shell"], [.84, "rack-1"]], switchback: [[.1, "shell"], [.28, "shell"], [.46, "shell"], [.64, "shell"], [.86, "bolt"]], cloudburst: [[.08, "out-0"], [.26, "shell"], [.42, "shell"], [.58, "shell"], [.86, "in-0"]], skyhammer: [[.12, "out-1"], [.62, "in-0"], [.84, "rack-0"]], ironside: [[.08, "out-0"], [.34, "shell"], [.62, "in-0"], [.86, "rack-0"]], hunting: [[.12, "shell"], [.55, "bolt"]], sidekick: [[.08, "out-1"], [.5, "in-1"], [.8, "rack-1"]], thornbow: [[.2, "out-1"], [.7, "rack-0"]] };
// Guns you work by hand after every shot.
const work = { tac: ["pump", .16], legendary: ["pump", .36], kingsroar: ["pump", .34], havoc: ["pump", .24], hunting: ["bolt", .42], switchback: ["bolt", .14] };
const brass = new Set(["scar", "twin", "stinger", "sidekick", "drumline", "pathfinder", "whirlwind", "nightcap", "sunspear", "rattletrap", "ironside", "haymaker"]);

export const materials = ["wood", "tree", "brick", "metal", "body"];
// Which of everybody's shots you hear. A whole island firing at once is only a roar,
// so a fight close by is heard in full, further ones thin out and the far side is silent.
export function earshot() {
  let near = 5, away = 3, last = 0;
  return (distance, now) => {
    if (distance > 170) return false;
    const past = Math.max(0, now - last); last = now; near = Math.min(5, near + past * 13); away = Math.min(3, away + past * 4);
    if (distance < 35) { if (near < 1) return false; near--; return true; }
    const cost = 1 + (distance - 35) / 60; if (away < cost) return false; away -= cost; return true;
  };
}
export function soundbox({ audio, bus }) {
  const sheets = {}, last = {}, lately = {}; let ringing = [];
  function load(file) {
    if (sheets[file]) return; const sheet = sheets[file] = {};
    fetch("./sounds/" + file + ".wav?v=3").then((r) => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); })
      .then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data)).then((buffer) => { sheet.buffer = buffer; })
      .catch((error) => { console.warn("Could not load the " + file + " sounds", error); setTimeout(() => { delete sheets[file]; }, 5000); });
  }
  const warm = () => { load("tools"); load("guns"); load("more"); load("life"); };
  // A name like "wood" picks one of its takes, never the same one twice.
  function pick(name) { const list = takes[name]; if (!list) return clips[name] ? name : null; let i = Math.floor(Math.random() * list.length); if (list.length > 1 && i === last[name]) i = (i + 1) % list.length; last[name] = i; return list[i]; }
  function play(name, { gain = .5, rate = 1, vary = .035, after = 0, out = bus("tools"), dull = 0, gap = .06, on = false } = {}) {
    const ctx = audio(); if (!ctx || !out) return null;
    // The same sound twice at almost the same moment is only louder and rougher, so it plays once.
    const when = ctx.currentTime + after; if (gap && Math.abs(when - (lately[name] ?? -9)) < gap) return null;
    const id = pick(name); if (!id) return null;
    const [file, at, length, even = 1] = clips[id], buffer = sheets[file]?.buffer; if (!buffer) { load(file); return null; } lately[name] = when;
    const source = ctx.createBufferSource(), volume = ctx.createGain(); source.buffer = buffer; source.playbackRate.value = rate * (1 - vary + Math.random() * vary * 2); volume.gain.value = gain * even * (.95 + Math.random() * .1); source.volume = volume; source.even = even; if (on) { source.loop = true; source.loopStart = at; source.loopEnd = at + length; }
    let end = source; if (dull) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = dull; source.connect(f); end = f; }
    end.connect(volume).connect(out); if (on) source.start(ctx.currentTime, at); else source.start(ctx.currentTime + after, at, length); return source;
  }
  return {
    warm, play,
    // Your own shot, the action that follows and the brass on the ground.
    shot(id) {
      if (!takes["shot-" + id]) return false; const out = bus("guns");
      // The echo of the shot before makes room, so a long burst stays one smooth sound.
      const now = audio()?.currentTime; for (const v of ringing) v.gain.setTargetAtTime(v.gain.value * .22, now, .022);
      const mine = play("shot-" + id, { gain: power[id] ?? .8, vary: .018, gap: 0, out }); ringing = mine ? [mine.volume] : [];
      if (work[id]) play(work[id][0], { gain: .3, after: work[id][1], out });
      else if (brass.has(id) && Math.random() < .6) play("case", { gain: .07, vary: .12, after: .34 + Math.random() * .16, out });
      return true;
    },
    // Someone else's shot. Distance takes the highs first.
    far(id, distance, out) { play("shot-" + (takes["shot-" + id] ? id : "scar"), { gain: power[id] ?? .8, vary: .03, out, gap: .035, dull: Math.max(600, 11000 / (1 + distance * .055)), after: Math.min(.35, distance / 343) }); },
    steps: (id) => hands[id] ?? box,
    hand(name) { play(name, { gain: .28, out: bus("guns") }); },
    hit(kind, gain = .72) { play(kind, { gain, vary: .05 }); },
  };
}
