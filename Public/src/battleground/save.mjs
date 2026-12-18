// Your progress, your Battle Coins and your settings. Saved in this browser.
import { EMOTES, ALL, byId, TITLES, SEASON, rewardAt, DAILY, SEASONAL, EARN, priceOf, onSale } from './items.mjs?v=5';
const KEY = 'nbg.save', FIGHTER_IDS = ['dragon', 'garoku', 'gale', 'ember', 'rift', 'water', 'stone', 'rusty'];
export const DEFAULTS = {
  autoRun: false, holdPunch: true, cooldowns: true, shiftLock: true,
  sound: true, vol: 0.6,
  blood: true, marks: true, shake: true, numbers: true, names: true, players: true,
  fast: false, potato: false, vfx: 1, fps: false,
  menu: 8, fov: 70, camH: 0, turn: 1,
  ring: true, ringSize: 1, slX: 2, slY: 0,
  res: 1, shadows: 2, cap: 0, far: 1, leaves: true, clouds: true, invY: false, zoom: 17, calm: false, autoLock: true, hitCam: true, winter: true, daynight: true, weather: true,
};
const zero = () => ({ kos: 0, best: 0, streak: 0, dmg: 0, hits: 0, uppercuts: 0, slams: 0, slings: 0, dashHits: 0, clashes: 0, clashWins: 0, awakens: 0, moves: 0, emotes: 0, shows: 0, time: 0 });
export const WHEEL = 16;      // emote slots: two pages of 8
export const month = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
export const today = (d = new Date()) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
// three challenges a day, the same three for everyone
export function dailySet(day) { let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0; const p = [...DAILY], o = []; for (let i = 0; i < 3; i++) { h = (h * 1103515245 + 12345) >>> 0; o.push(p.splice((h >>> 8) % p.length, 1)[0]); } return o; }

export class Save {
  constructor() {
    let d = {}; try { d = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* broken save: start fresh */ }
    const old = {}; if (!d.set) { if (localStorage.getItem('nbg.low') === '1') old.fast = true; if (localStorage.getItem('nbg.blood') === '0') old.blood = false; if (localStorage.getItem('nbg.mute') === '1') old.sound = false; const v = parseFloat(localStorage.getItem('nbg.vol')); if (v >= 0 && v <= 1) old.vol = v; }
    this.set = { ...DEFAULTS, ...old }; for (const k in DEFAULTS) if (d.set && typeof d.set[k] === typeof DEFAULTS[k]) this.set[k] = d.set[k];
    this.chars = {}; for (const k of FIGHTER_IDS) { this.chars[k] = { ...zero(), ...(d.chars && d.chars[k]) }; this.chars[k].streak = 0; } this.who = FIGHTER_IDS.includes(d.who) ? d.who : 'dragon';
    this.all = d.all === 1;      // Nova's owner has everything. Checked with Nova's server every time the game loads (main.mjs)
    this.owned = new Set((Array.isArray(d.owned) ? d.owned : []).filter((i) => byId[i]));
    this.wheel = Array.from({ length: WHEEL }, (_, i) => { const w = d.wheel ? d.wheel[i] : ['e_wave', null, 'e_flex', null, 'e_sit', null, 'e_bow', null][i]; return byId[w] && this.has(w) ? w : null; });
    this.gear = {}; for (const s in d.gear || {}) if (byId[d.gear[s]] && byId[d.gear[s]].slot === s && this.has(d.gear[s])) this.gear[s] = d.gear[s];
    this.fin = this.has(d.fin) && byId[d.fin].kind === 'Finisher' ? d.fin : 'f_tomb'; this.coins = Math.max(0, Math.min(1e7, d.coins | 0)); this.gotDay = typeof d.gotDay === 'string' ? d.gotDay : '';
    this.fresh = new Set((Array.isArray(d.fresh) ? d.fresh : []).filter((i) => byId[i]));      // new things you haven't looked at yet
    this.aura = this.has(d.aura) ? d.aura : 'a_violet'; this.title = this.has(d.title) ? d.title : 't_rookie';
    this.xp = d.xp | 0; this.rolls = d.rolls | 0; this.tierGot = d.tierGot | 0; this.done = d.done || {}; this.day = d.day && d.day.d === today() ? d.day : { d: today(), n: {}, done: {} };
    this.month = d.month && d.month.mo === month() ? { mo: d.month.mo, k: d.month.k | 0 } : { mo: month(), k: 0 };      // KOs this month, for the Monthly board
    this.session = 0; this.on = () => {}; this.t = 0;
    addEventListener('pagehide', () => this.write()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.write(); });
  }
  has(id) { const i = byId[id]; return !!i && (i.own ? this.all : !!i.free || this.all || this.owned.has(id)); }
  // turns "has everything" on or off. Off takes away whatever they were wearing that isn't really theirs
  owner(on) {
    if (this.all === on) return false; this.all = on; if (!on) { this.wheel = this.wheel.map((w) => this.has(w) ? w : null); for (const s in this.gear) if (!this.has(this.gear[s])) delete this.gear[s]; if (!this.has(this.fin)) this.fin = 'f_tomb'; if (!this.has(this.aura)) this.aura = 'a_violet'; if (!this.has(this.title)) this.title = 't_rookie'; }
    this.write(); return true;
  }
  write() {
    clearTimeout(this.t); this.t = 0;
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, who: this.who, set: this.set, chars: this.chars, owned: [...this.owned], ...(this.all ? { all: 1 } : {}), wheel: this.wheel, gear: this.gear, aura: this.aura, fin: this.fin, coins: this.coins, gotDay: this.gotDay, fresh: [...this.fresh].slice(-60), title: this.title, xp: this.xp, rolls: this.rolls, tierGot: this.tierGot, done: this.done, day: this.day, month: this.month })); } catch { /* storage full or blocked */ }
  }
  soon() { if (!this.t) this.t = setTimeout(() => this.write(), 1500); }
  get s() { return this.chars[this.who]; }        // the fighter you're playing. Unlocks count every fighter together
  total(k) { const l = Object.values(this.chars).map((c) => c[k]); return k === 'best' ? Math.max(...l) : l.reduce((a, b) => a + b, 0); }
  get kos() { return this.total('kos'); }
  get tier() { return Math.min(SEASON.tiers, Math.floor(this.xp / SEASON.xp)); }
  // XP into the level you're on
  get into() { return this.tier >= SEASON.tiers ? SEASON.xp : Math.floor(this.xp - this.tier * SEASON.xp); }
  get nextEmote() { return (this.rolls + 1) * 10 - this.kos; }
  give(id, why) { if (!byId[id] || this.has(id)) return false; this.owned.add(id); this.fresh.add(id); if (why !== '') this.on('item', byId[id], why); this.soon(); return true; }
  roll(why) { const left = EMOTES.filter((e) => e.roll && !this.has(e.id)); if (!left.length) return false; return this.give(left[Math.floor(Math.random() * left.length)].id, why); }

  // Battle Coins: only ever earned by playing
  earn(n, why) { this.coins += n; this.on('coins', n, why); this.soon(); }
  get canClaim() { return this.gotDay !== today(); }
  claim() { if (!this.canClaim) return false; this.gotDay = today(); this.earn(EARN.daily, 'Daily coins'); this.write(); return true; }
  price(i) { return priceOf(i, today()); }
  // '' = bought it, otherwise why not
  buy(id) {
    const i = byId[id]; if (!i || !i.cost) return 'That is not for sale'; if (this.has(id)) return 'You already have it'; if (!onSale(i)) return 'It left the shop';
    const p = this.price(i); if (this.coins < p) return 'You need ' + (p - this.coins).toLocaleString() + ' more coins';
    this.coins -= p; this.give(id, ''); this.fresh.delete(id); this.write(); return '';
  }

  // something happened in a fight. real = it was another player, not a dummy
  add(stat, n = 1, real = false) {
    const s = this.s; s[stat] += n; if (stat !== 'time') { this.day.n[stat] = (this.day.n[stat] || 0) + n; }
    if (stat === 'kos') { if (this.month.mo !== month()) this.month = { mo: month(), k: 0 }; this.month.k += n; s.streak++; this.session++; if (s.streak > s.best) s.best = s.streak; this.xp += 20; this.earn((real ? EARN.ko : EARN.dummy) * n, ''); }
    if (stat === 'shows') { this.xp += 15 * n; this.earn(real ? EARN.show * n : 3, ''); }
    if (stat === 'dmg') this.xp += n / 3;
    if (stat !== 'time') this.check();
    this.soon();
  }
  check() {
    if (this.day.d !== today()) this.day = { d: today(), n: {}, done: {} };
    for (const [id, text, stat, n, xp] of dailySet(this.day.d)) if (!this.day.done[id] && (this.day.n[stat] || 0) >= n) { this.day.done[id] = 1; this.xp += xp; this.earn(EARN.challenge, ''); this.on('challenge', text, xp); }
    for (const [id, text, stat, n, xp] of SEASONAL) if (!this.done[id] && this.total(stat) >= n) { this.done[id] = 1; this.xp += xp; this.earn(EARN.challenge * 3, ''); this.on('challenge', text, xp); }
    while (this.kos >= (this.rolls + 1) * 10) { this.rolls++; this.roll('10 KOs'); }
    for (const i of ALL) if (i.kos && this.kos >= i.kos) this.give(i.id, i.kos + ' KOs');
    for (const i of TITLES) if (i.stat && this.total(i.stat[0]) >= i.stat[1]) this.give(i.id, i.how);
    // battle pass levels. Several at once (a big challenge, or an old save catching up) turn into one message
    if (this.tierGot < this.tier) {
      const from = this.tierGot, got = []; let c = 0;
      while (this.tierGot < this.tier) { this.tierGot++; const r = rewardAt(this.tierGot); c += r.coins; for (const i of r.items) if (this.give(i.id, '')) got.push(byId[i.id]); if (r.roll) this.roll('Level ' + this.tierGot); }
      this.coins += c; this.on('level', this.tierGot, { from, items: got, coins: c }); this.soon();
    }
  }
}
