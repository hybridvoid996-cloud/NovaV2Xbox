import {stateInterval,eventReceipt} from './net-timing.mjs';
// Nova BattleGround online. One shared room ("Server 1") that everybody lands in by themselves.
// Everything travels through Nova's own database connection (Firebase), the same way Nova Hoops does it, because
// school networks block direct links between browsers. It uses the rooms the Hoops rules already allow:
//
// novaHoops/rooms/FIGHT          ("I" is never used in Hoops game codes, so nobody's private game can land here)
//   here/{id}      server time   heartbeat; who is online
//   players/{id}   {name,j}      slow data: looks, title, KOs
//   pos/{id}       "[...]"       where they are and what they're doing, up to 15 times a second
//   live/{id}/{id}_e0..15 {f,j}  things that happen once (hits, moves, KOs). A ring that overwrites itself, so nothing piles up
const FB = 'https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js';
const ROOM = 'novaHoops/rooms/FIGHT', ALIVE = 70000, RING = 16;
export const MAX = 15;
const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };
const slowly = (p, ms, msg) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error(msg)), ms))]);

let base = null;
export async function fire() {
  return base || (base = (async () => {
    const [{ auth, db }, fb] = await Promise.all([import('/src/account-firebase.js'), import(FB)]); await auth.authStateReady(); return { auth, db, fb };
  })().catch((e) => { base = null; throw e; }));
}
// tests swap in a stand-in database
export function useFirebase(x) { base = Promise.resolve(x); }

// how many are on Server 1 right now, without joining. null = not signed in
let skew = null;
export async function countServer() {
  const { auth, db, fb } = await fire(), u = auth.currentUser; if (!u || u.isAnonymous) return null;
  if (skew === null) skew = await new Promise((ok) => { const stop = fb.onValue(fb.ref(db, '.info/serverTimeOffset'), (s) => { ok(s.val() || 0); setTimeout(() => stop(), 0); }); setTimeout(() => ok(0), 3000); });
  const v = (await slowly(fb.get(fb.ref(db, ROOM + '/here')), 8000, 'Nova did not answer')).val() || {}, t = Date.now() + skew;
  return Object.values(v).filter((x) => t - Number(x) < ALIVE).length;
}

// on = { join(id, {name, ...}), info(id, {...}), leave(id), state(id, array), event(id, e), status(text, online) }
export async function joinServer({ name, info, on }) {
  const { auth, db, fb } = await slowly(fire(), 15000, 'Could not reach Nova');
  const { ref, set, remove, get, onValue, onChildAdded, onChildChanged, onChildRemoved, onDisconnect, serverTimestamp } = fb, u = auth.currentUser;
  if (!u || u.isAnonymous) throw Object.assign(Error('Sign in to Nova to fight online'), { code: 'signin' });
  let off = 0, alive = true, connected = false; const stops = [], timers = [], R = (p) => ref(db, ROOM + (p ? '/' + p : ''));
  await new Promise((ok) => { stops.push(onValue(ref(db, '.info/serverTimeOffset'), (s) => { off = s.val() || 0; ok(); })); setTimeout(ok, 3000); });
  const now = () => Date.now() + off;
  // one id per tab: the same account on two computers is two fighters
  const id = u.uid + 't' + Array.from({ length: 6 }, () => 'abcdefghijkmnpqrstuvwxyz23456789'[Math.random() * 32 | 0]).join('');
  const count = Object.entries((await slowly(get(R('here')), 10000, 'Nova did not answer')).val() || {}).filter(([, t]) => now() - t < ALIVE).length;
  if (count >= MAX) { for (const s of stops) s(); throw Object.assign(Error('Server full'), { code: 'full' }); }
  if (!name) { try { name = (await slowly(get(ref(db, 'novaAccounts/' + u.uid + '/name')), 4000, '')).val(); } catch { /* use the fallback */ } }
  name = String(name || u.displayName || 'Player').slice(0, 24);

  const born = now(), here = new Map(), known = new Map(), subs = new Map();
  const announce = async () => {
    for (const p of ['here/', 'players/', 'pos/', 'live/']) onDisconnect(R(p + id)).remove().catch(() => {});
    sendInfo(); await set(R('here/' + id), serverTimestamp());
  };
  function sendInfo() { set(R('players/' + id), { name, j: JSON.stringify(info()) }).catch(() => {}); }
  const fresh = (k) => now() - (here.get(k) || 0) < ALIVE;
  function seen(k, v) {                          // somebody has both a heartbeat and a name: they're in
    if (k === id) return; if (v) known.set(k, v);
    if (!alive || !here.has(k) || !known.has(k) || !fresh(k)) return;
    if (subs.has(k)) { if (v) on.info(k, v); return; }
    const receipt = eventReceipt(); const ev = (s) => { const m = parse(s.val()?.j); if (!m || m.at < born - 1500 || !receipt(m.i)) return; on.event(k, m); };
    const q = []; subs.set(k, () => q.forEach((f) => f())); on.join(k, known.get(k));
    q.push(onChildAdded(R('live/' + k), ev), onChildChanged(R('live/' + k), ev), onValue(R('pos/' + k), (s) => { const a = parse(s.val()); if (Array.isArray(a) && a.length > 12) on.state(k, a); }));
  }
  function gone(k) { const s = subs.get(k); if (!s) return; s(); subs.delete(k); on.leave(k); }
  const infoIn = (s) => { const v = s.val(), j = parse(v?.j); if (v) seen(s.key, { ...(j && typeof j === 'object' ? j : {}), name: String(v.name).slice(0, 24) }); };
  await slowly(announce(), 10000, 'Nova did not answer');
  stops.push(
    onChildAdded(R('here'), (s) => { here.set(s.key, Number(s.val()) || now()); seen(s.key); }),
    onChildChanged(R('here'), (s) => { here.set(s.key, Number(s.val()) || now()); seen(s.key); }),
    onChildRemoved(R('here'), (s) => { if (s.key === id) { if (alive) announce().catch(() => {}); return; } here.delete(s.key); known.delete(s.key); gone(s.key); }),
    onChildAdded(R('players'), infoIn), onChildChanged(R('players'), infoIn),
    onValue(ref(db, '.info/connected'), (s) => { const c = !!s.val(); if (c && !connected && here.size) announce().catch(() => {}); connected = c; on.status(c); }));
  timers.push(setInterval(() => { set(R('here/' + id), serverTimestamp()).catch(() => {}); for (const k of [...subs.keys()]) if (!fresh(k)) gone(k); }, 20000));

  // Positions: a few can be on their way at once; when the connection can't keep up only the newest one waits
  let flying = 0, next = null, lastJ = '', lastT = 0, n = 0;
  const put = (j) => { flying++; set(R('pos/' + id), j).catch(() => {}).finally(() => { flying--; if (next && alive) { const x = next; next = null; put(x); } }); };
  return {
    id, name, now, get size() { return subs.size + 1; },
    // the more people, the less often each one sends, so it stays light for school laptops
    state(a, force, combat=false) {
      const t = performance.now(), k = subs.size; if (!k || !connected || (!force && t - lastT < stateInterval(k,combat))) return;
      const j = JSON.stringify(a); if (j === lastJ && t - lastT < 1500) return; lastJ = j; lastT = t;
      const full = '[' + Math.round(now()) + ',' + j.slice(1); if (flying < 2) { next = null; put(full); } else next = full;
    },
    send(m) { if (!alive || !subs.size) return; const i = ++n; set(R('live/' + id + '/' + id + '_e' + i % RING), { f: id, j: JSON.stringify({ ...m, i, at: Math.round(now()) }) }).catch(() => {}); },
    info: sendInfo,
    close() {
      if (!alive) return; alive = false; for (const k of [...subs.keys()]) gone(k); for (const s of stops) s(); for (const t of timers) clearInterval(t);
      for (const p of ['here/', 'players/', 'pos/', 'live/']) { onDisconnect(R(p + id)).cancel().catch(() => {}); remove(R(p + id)).catch(() => {}); }
    },
  };
}
