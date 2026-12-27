// A little backing track for each emote, played live from oscillators. Every tune is
// Nova's own: the emote's name picks the key, the bass line and the melody.
import { emotes } from "./emotes.mjs?v=2";
const scales = [[0, 3, 5, 7, 10], [0, 2, 4, 7, 9], [0, 2, 3, 7, 8], [0, 4, 5, 7, 11]];
export function tune(id) {
  let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const next = () => { h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
  const scale = scales[Math.floor(next() * scales.length)], root = 40 + Math.floor(next() * 8), wave = ["square", "sawtooth", "triangle"][Math.floor(next() * 3)];
  const moves = [0, [3, 4, 2][Math.floor(next() * 3)], [1, 3][Math.floor(next() * 2)], 4], phrase = Array.from({ length: 16 }, (_, i) => next() < (i % 4 ? .5 : .85) ? Math.floor(next() * 7) : null);
  const bass = Array.from({ length: 8 }, (_, i) => i === 0 || next() < .55), kick = Array.from({ length: 8 }, (_, i) => i % 4 === 0 || next() < .16);
  const pitch = (n, up) => root + up + scale[((n % 5) + 5) % 5] + 12 * Math.floor(n / 5);
  return { bpm: emotes[id].bpm, wave, step(i) { const bar = Math.floor(i / 16), base = moves[bar % 4], at = i % 16, last = bar % 4 === 3 && at > 11; return {
    kick: at % 2 === 0 && kick[at / 2], clap: at === 4 || at === 12, hat: at % 2 === 1 || last, bass: at % 2 === 0 && bass[at / 2] ? pitch(base, 0) : null,
    lead: phrase[(at + (bar % 2 ? 0 : 0)) % 16] === null ? null : pitch(base + phrase[at], 24) }; } };
}
const hertz = (n) => 440 * 2 ** ((n - 69) / 12);
// There is one song at a time, for the whole game. A preview in the Locker goes
// before your own dance, and your own dance before somebody else's.
export const OTHERS = 1, MINE = 2, PREVIEW = 3;
let onAir = null;
// Nova's own music player, when the game is open inside Nova: your song wins over any beat.
const listening = () => { try { return parent !== window && parent.navigator.mediaSession?.playbackState === "playing"; } catch { return false; } };
export function playTune(audio, out, id, from = 0, rank = PREVIEW) {
  if (onAir && onAir.rank > rank || rank < PREVIEW && listening()) return null;
  const pause = onAir ? .22 : 0; onAir?.stop();
  const song = tune(id), beat = 60 / song.bpm / 4, gain = audio.createGain(); gain.connect(out);
  // The song before fades out first, then this one comes in.
  let level = .8; gain.gain.setValueAtTime(0, audio.currentTime + pause); gain.gain.setTargetAtTime(level, audio.currentTime + pause, .06);
  let i = Math.max(0, Math.ceil(from / beat)), when = audio.currentTime + .04 + i * beat - from, noise;
  const note = (freq, end, length, level, type) => { const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.setValueAtTime(freq, when); if (end !== freq) o.frequency.exponentialRampToValueAtTime(end, when + length); g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(level, when + .006); g.gain.exponentialRampToValueAtTime(.0001, when + length); o.connect(g).connect(gain); o.start(when); o.stop(when + length); };
  const hiss = (cut, length, level) => { if (!noise) { noise = audio.createBuffer(1, audio.sampleRate * .3, audio.sampleRate); const d = noise.getChannelData(0); for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1; } const s = audio.createBufferSource(), f = audio.createBiquadFilter(), g = audio.createGain(); s.buffer = noise; f.type = "highpass"; f.frequency.value = cut; g.gain.setValueAtTime(level, when); g.gain.exponentialRampToValueAtTime(.0001, when + length); s.connect(f).connect(g).connect(gain); s.start(when); s.stop(when + length); };
  const fill = () => { if (when < audio.currentTime - .5) { const late = Math.ceil((audio.currentTime - when) / beat); i += late; when += late * beat; } while (when < audio.currentTime + .28) { const s = song.step(i++); if (s.kick) note(140, 44, .20, .34, "sine"); if (s.clap) hiss(1500, .13, .10); if (s.hat) hiss(7500, .035, .035); if (s.bass !== null) note(hertz(s.bass), hertz(s.bass), beat * 1.8, .13, "triangle"); if (s.lead !== null) note(hertz(s.lead), hertz(s.lead), beat * 1.5, song.wave === "triangle" ? .07 : .026, song.wave); when += beat; } };
  fill(); const timer = setInterval(() => { if (rank < PREVIEW && listening()) me.stop(); else fill(); }, 90);
  const me = { rank, over: false, set level(v) { if (me.over || v === level) return; level = v; gain.gain.cancelScheduledValues(0); gain.gain.setTargetAtTime(v, audio.currentTime, .12); }, stop() { if (me.over) return; me.over = true; if (onAir === me) onAir = null; clearInterval(timer); gain.gain.cancelScheduledValues(0); gain.gain.setTargetAtTime(0, audio.currentTime, .04); setTimeout(() => gain.disconnect(), 400); } };
  return onAir = me;
}
