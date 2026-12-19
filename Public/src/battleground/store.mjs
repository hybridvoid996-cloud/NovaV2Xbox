// The three big screens: Shop, Battle Pass and Locker. They take the left side while your fighter stands on the right,
// and anything you click goes on your fighter straight away, so you always see it before you buy it.
import { ALL, byId, RARITY, SEASON, SEASONAL, rewardAt, nextItem, MILESTONES, dealsFor, EARN, onSale, daysLeft } from './items.mjs?v=7';
import { dailySet, today } from './save.mjs?v=20';

const KINDS = [['Emote', 'Emotes'], ['Finisher', 'Finishers'], ['Accessory', 'Outfits'], ['Pet', 'Pets'], ['Trail', 'Trails'], ['KO Effect', 'KO effects'], ['Aura', 'Auras'], ['Title', 'Titles']];
const SLOTS = { head: 'Head', face: 'Face', neck: 'Neck', back: 'Back', waist: 'Waist', hands: 'Hands', pet: 'Pet', trail: 'Trail', kofx: 'KO effect' }, PER = 12;
export const needs = (i) => i.kos ? i.kos.toLocaleString() + ' KOs' : i.lv ? 'Level ' + i.lv : i.cost ? i.cost.toLocaleString() + ' coins' : i.roll ? 'Every 10 KOs' : i.how || 'Free';

// u = the menu helpers from ui.mjs: el, btn, svg, pic, save, hooks, toast, show, redraw
export function createStore(u) {
  const { el, btn, svg, pic, save, hooks, toast, show, redraw } = u, num = (n) => Math.round(n).toLocaleString();
  const COIN = svg('<path d="M12 1.800 20.800 6.900v10.200L12 22.200 3.200 17.100V6.900z"/><path d="M8.300 16.200V7.800l7.400 8.400V7.800" fill="none" stroke="#06231f" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/>', true);
  const coin = () => { const c = COIN.cloneNode(true); c.classList.add('coin'); return c; }, price = (n, was) => el('span', 'price', coin(), el('b', '', num(n)), was ? el('s', '', num(was)) : null);
  const st = { shop: 'deals', wear: 'Accessory', pass: 'rewards', page: -1, pick: { shop: null, wear: null, season: null }, sure: '' };
  const tint = (n, i) => { n.style.setProperty('--r', RARITY[i.r || 1][1]); return n; };
  const equipped = (i) => i.slot ? save.gear[i.slot] === i.id : i.kind === 'Aura' ? save.aura === i.id : i.kind === 'Title' ? save.title === i.id : i.kind === 'Finisher' ? save.fin === i.id : save.wheel.includes(i.id);

  // put it on your fighter (only on your own screen) or play it
  function look(i) {
    if (!i) { hooks.preview(null); return; } const gear = { ...save.gear };
    if (i.kind === 'Emote') hooks.preview({ emote: i.id }); else if (i.kind === 'Finisher') hooks.preview({ fin: i.id }); else if (i.kind === 'Trail') hooks.preview({ trail: i.id }); else if (i.kind === 'KO Effect') hooks.preview({ ko: i.id }); else if (i.slot) { gear[i.slot] = i.id; hooks.preview({ gear, slot: i.slot, id: i.id }); } else if (i.kind === 'Aura') hooks.preview({ aura: i.id }); else hooks.preview(null);
  }
  function equip(i, quiet) {
    const on = equipped(i);
    if (i.slot) { if (on) delete save.gear[i.slot]; else save.gear[i.slot] = i.id; } else if (i.kind === 'Aura') save.aura = on ? 'a_violet' : i.id; else if (i.kind === 'Title') save.title = on ? 't_rookie' : i.id; else if (i.kind === 'Finisher') save.fin = i.id;
    else { if (on) { save.wheel[save.wheel.indexOf(i.id)] = null; } else { const free = save.wheel.indexOf(null); if (free < 0) { if (!quiet) toast('Your emote wheel is full', 'Press B and right-click a slot to swap it'); return; } save.wheel[free] = i.id; if (!quiet) toast(i.name + ' is on your wheel', 'Press B to use it'); } }
    save.soon(); hooks.look();
  }

  // ---------- the parts every screen has ----------
  function frame(id, title, tabs, now, pick, body, dock) {
    const w = el('div', 'store st-' + id), turn = el('div', 'turn'); let x = null;
    const head = el('header', 'st-head', el('h2', '', title), el('div', 'st-purse', price(save.coins)));
    const row = el('div', 'st-tabs'); row.setAttribute('role', 'tablist'); for (const [k, name, dot] of tabs) { const b = btn('st-tab' + (k === now ? ' on' : ''), name, () => { st.sure = ''; pick(k); }, el('span', '', name), dot ? el('i', 'dot2') : null); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === now)); row.append(b); }
    turn.addEventListener('pointerdown', (e) => { x = e.clientX; turn.setPointerCapture(e.pointerId); }); turn.addEventListener('pointermove', (e) => { if (x !== null) { hooks.turn((x - e.clientX) * 0.009); x = e.clientX; } }); for (const n of ['pointerup', 'pointercancel']) turn.addEventListener(n, () => { x = null; });
    const close = btn('st-x', 'Close', () => u.close(), el('span', '', 'Back'), el('kbd', '', 'Esc'));
    w.append(turn, el('section', 'st-side', head, row, body), dock || el('div'), close); return w;
  }
  // a square with a picture. o: { text, cls, dot, on }
  function card(i, where, o = {}) {
    const own = save.has(i.id), b = tint(btn('it' + (own ? ' own' : '') + (st.pick[where] === i.id ? ' sel' : '') + (o.cls ? ' ' + o.cls : ''), i.name + ', ' + RARITY[i.r || 1][0] + (own ? ', you have it' : ', ' + needs(i)), () => choose(i, where), pic(i.id), o.dot ? el('i', 'dot2') : null, i.kind === 'Title' ? null : el('strong', '', i.name), o.foot || el('small', '', needs(i))), i); b.dataset.id = i.id; return b;
  }
  function choose(i, where) { st.pick[where] = i.id; st.sure = ''; save.fresh.delete(i.id); redraw(); look(i); }
  // bottom right, under your fighter: what you picked, and the button for it
  function dock(where) {
    const i = byId[st.pick[where]]; if (!i) return el('div', 'dock none', el('p', '', where === 'season' ? 'Click a reward to see it' : 'Click something to try it on'));
    const own = save.has(i.id), on = own && equipped(i), p = i.cost ? save.price(i) : 0, d = tint(el('div', 'dock'), i), act = el('div', 'act');
    d.append(...[el('small', 'rar', RARITY[i.r || 1][0] + ' ' + i.kind.toLowerCase()), i.kind === 'Title' ? el('h3', i.look ? 'tl-' + i.look : '', i.name) : el('h3', '', i.name), i.about ? el('p', '', i.about) : i.ko ? el('p', '', 'Use it next to somebody you knocked out for bonus XP') : i.kind === 'Finisher' ? el('p', '', 'Knock somebody out, then press X next to them') : null].filter(Boolean));
    if (own) act.append(btn('cta' + (on ? ' off' : ''), i.kind === 'Emote' ? (on ? 'Take off wheel' : 'Put on wheel') : on ? (i.kind === 'Finisher' ? 'Equipped' : 'Take off') : 'Equip', () => { if (i.kind === 'Finisher' && on) return; equip(i); if (i.kind !== 'Emote' && i.kind !== 'Finisher') hooks.preview(null); redraw(); }));
    else if (i.cost) {
      const short = save.coins < p, sure = st.sure === i.id, b = btn('cta buy' + (short ? ' short' : '') + (sure ? ' sure' : ''), 'Buy ' + i.name + ' for ' + p + ' coins', () => {
        if (short) { toast('You need ' + num(p - save.coins) + ' more coins', 'KOs, challenges and the battle pass all give coins'); return; }
        if (!sure) { st.sure = i.id; redraw(); return; } st.sure = ''; const no = save.buy(i.id); if (no) toast(no); else { bought(i); } redraw(); u.chips();
      }, el('span', '', sure ? 'Sure? Buy for' : 'Buy'), price(p, p < i.cost ? i.cost : 0)); act.append(b); if (short) d.append(el('p', 'short', num(p - save.coins) + ' coins short'));
    } else act.append(el('div', 'lockd', i.lv ? 'Battle pass level ' + i.lv : 'Unlocks with: ' + needs(i)));
    if (i.kind === 'Emote' || i.kind === 'Finisher' || i.kind === 'KO Effect') act.append(btn('again', 'Play again', () => look(i))); d.append(act); return d;
  }
  function bought(i) { equipNow(i); toast('Got ' + i.name, i.kind === 'Emote' ? (equipped(i) ? 'It is on your emote wheel. Press B' : 'Your wheel is full. Press B to swap one out') : i.kind === 'Finisher' ? 'Press X next to somebody you knocked out' : 'You are wearing it now', i.id); hooks.cheer && hooks.cheer(); }
  function equipNow(i) { if (!equipped(i)) equip(i, true); }

  // ---------- shop ----------
  function left() { const n = new Date(), e = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 1), m = Math.max(1, Math.round((e - n) / 60000)); return Math.floor(m / 60) ? Math.floor(m / 60) + 'h ' + m % 60 + 'm' : m + 'm'; }
  function shop() {
    const body = el('div', 'scroll st-body'), t = st.shop, deals = dealsFor(today()).map((id) => byId[id]), cash = (i) => save.has(i.id) ? el('small', 'have', 'Owned') : price(save.price(i), save.price(i) < i.cost ? i.cost : 0);
    if (t === 'deals') {
      const can = save.canClaim, g = el('div', 'deals'); body.append(el('div', 'daily' + (can ? '' : ' done'), coin(), el('div', '', el('b', '', can ? 'Free coins today' : 'Claimed for today'), el('span', '', can ? EARN.daily + ' coins, once a day. Missing a day costs you nothing' : 'More tomorrow')), can ? btn('cta', 'Claim', () => { save.claim(); redraw(); u.chips(); }, '+' + EARN.daily) : null));
      for (const [n, i] of deals.entries()) { const c = card(i, 'shop', { cls: n ? '' : 'wide', foot: cash(i) }); if (!save.has(i.id)) c.append(el('em', 'off', '-30%')); g.append(c); } body.append(el('h3', 'st-h', el('span', '', 'Cheaper today'), el('em', '', 'New ones in ' + left())), g);
      // only here for a while: the big one at the top
      for (const i of ALL.filter((x) => x.until && onSale(x))) { const n = daysLeft(i), c = card(i, 'shop', { cls: 'limited', foot: cash(i) }); c.append(el('span', 'lim', 'Leaves in ' + n + (n === 1 ? ' day' : ' days')), el('span', 'limsay', 'Keep the shadow of somebody you knocked out. It fights for you')); body.prepend(c); }
      const top = el('div', 'items'); for (const i of ALL.filter((x) => x.cost >= 2000 && !x.until && !deals.includes(x)).sort((a, b) => save.has(a.id) - save.has(b.id) || b.cost - a.cost).slice(0, 8)) top.append(card(i, 'shop', { foot: cash(i) })); body.append(el('h3', 'st-h', el('span', '', 'The best stuff')), top);
      body.append(el('h3', 'st-h', el('span', '', 'How you get coins')), el('ul', 'earn', ...[['Knock out a player', EARN.ko], ['Knock out a dummy', EARN.dummy], ['Emote finisher on a player', EARN.show], ['Daily challenge', EARN.challenge], ['Season challenge', EARN.challenge * 3], ['Battle pass levels', '40 to 10,000']].map(([a, b]) => el('li', '', el('span', '', a), el('span', 'price', coin(), el('b', '', typeof b === 'number' ? '+' + b : b))))), el('p', 'fine', 'Coins only come from playing. They can\'t be bought.'));
    } else {
      const g = el('div', 'items'), L = ALL.filter((i) => i.kind === t && i.cost && (onSale(i) || save.has(i.id))).sort((a, b) => save.has(a.id) - save.has(b.id) || a.cost - b.cost); for (const i of L) { const c = card(i, 'shop', { foot: cash(i) }); if (i.until && !save.has(i.id)) c.append(el('em', 'off lim', daysLeft(i) + 'd left')); g.append(c); } body.append(g);
    }
    return frame('shop', 'Shop', [['deals', 'Today'], ...KINDS], t, (k) => { st.shop = k; st.pick.shop = null; hooks.preview(null); u.top(); show('shop'); }, body, dock('shop'));
  }

  // ---------- locker ----------
  function locker() {
    const t = st.wear, body = el('div', 'scroll st-body'), list = ALL.filter((i) => i.kind === t && (!i.own || save.has(i.id))), have = list.filter((i) => save.has(i.id)).length;
    const put = (title, L) => { if (!L.length) return; const g = el('div', 'items'); for (const i of L.sort((a, b) => save.has(b.id) - save.has(a.id) || (b.r || 1) - (a.r || 1))) { const own = save.has(i.id); g.append(card(i, 'wear', { cls: (own ? '' : 'lock') + (own && equipped(i) ? ' worn' : ''), dot: save.fresh.has(i.id), foot: el('small', own ? 'have' : '', own ? (equipped(i) ? 'Equipped' : 'Owned') : needs(i)) })); } if (title) body.append(el('h3', 'st-h', el('span', '', title))); body.append(g); };
    body.append(el('p', 'st-count', el('b', '', have + ' / ' + list.length), ' unlocked', btn('flat', 'Take everything off', () => { save.gear = {}; save.aura = 'a_violet'; save.title = 't_rookie'; save.soon(); st.pick.wear = null; hooks.preview(null); hooks.look(); redraw(); })));
    if (t === 'Accessory') for (const s of ['head', 'face', 'neck', 'back', 'waist', 'hands']) put(SLOTS[s], list.filter((i) => i.slot === s)); else put('', list);
    return frame('wear', 'Locker', KINDS.map(([k, n]) => [k, n, ALL.some((i) => i.kind === k && save.fresh.has(i.id))]), t, (k) => { st.wear = k; st.pick.wear = null; hooks.preview(null); u.top(); show('wear'); }, body, dock('wear'));
  }

  // ---------- battle pass ----------
  function pass() {
    const L = save.tier, done = L >= SEASON.tiers, last = Math.ceil(SEASON.tiers / PER) - 1; if (st.page < 0) st.page = Math.min(last, Math.floor(L / PER)); const body = el('div', 'st-body pass'), bar = el('i'); bar.style.width = save.into / SEASON.xp * 100 + '%';
    const soon = nextItem(L + 1), go = (n) => { st.page = Math.max(0, Math.min(last, Math.floor((n - 1) / PER))); redraw(); };
    body.append(el('div', 'lvl', el('div', 'num', el('small', '', 'Level'), el('b', '', num(L))), el('div', 'prog', el('p', '', done ? 'You finished the whole pass' : el('span', '', el('b', '', num(save.into)), ' / ' + SEASON.xp + ' XP to level ' + num(L + 1)), soon ? el('em', '', 'Next item at level ' + num(soon)) : null), el('div', 'xb', bar), el('p', 'fine', SEASON.name + ', free for everyone. XP comes from damage, KOs, finishers and challenges'))));
    if (st.pass === 'rewards') {
      const g = el('div', 'levels'), a = st.page * PER + 1;
      for (let n = a; n < a + PER && n <= SEASON.tiers; n++) {
        const R = rewardAt(n), got = L >= n, i = R.items[0], more = R.items.length - 1, c = tint(btn('lv' + (got ? ' got' : '') + (n === L + 1 ? ' next' : '') + (i ? ' item' : '') + (st.pick.season && i && R.items.some((x) => x.id === st.pick.season) ? ' sel' : ''), 'Level ' + n + ': ' + (i ? R.items.map((x) => x.name).join(', ') : R.roll ? 'a random emote' : num(R.coins) + ' coins') + (got ? ', unlocked' : ''), () => { if (!i) return; const at = R.items.findIndex((x) => x.id === st.pick.season); choose(R.items[(at + 1) % R.items.length], 'season'); },
          el('em', '', num(n)), i ? pic(i.id) : R.roll ? el('span', 'tpic', '?') : el('span', 'cash' + (R.coins >= 1000 ? ' lots' : ''), coin()), el('strong', '', i ? i.name : R.roll ? 'New emote' : num(R.coins)), el('small', '', i ? (more ? i.kind + ' +' + more + ' more' : i.kind) + (R.coins ? ' · ' + num(R.coins) + ' coins' : '') : R.roll ? 'Random' : 'Coins')), i || { r: 1 }); if (got) { const k = svg('<path d="M4 12.500l5 5L20 6.500"/>'); k.classList.add('tick'); c.append(k); } g.append(c);
      }
      g.addEventListener('wheel', (e) => { e.preventDefault(); if (performance.now() - (st.wh || 0) < 220 || !e.deltaY) return; st.wh = performance.now(); const p = Math.max(0, Math.min(last, st.page + Math.sign(e.deltaY))); if (p !== st.page) { st.page = p; redraw(); } }, { passive: false });
      const jump = el('div', 'pager', btn('flat', 'Earlier levels', () => go(a - PER), '\u2039'), el('b', '', num(a) + ' to ' + num(Math.min(SEASON.tiers, a + PER - 1))), btn('flat', 'Later levels', () => go(a + PER), '\u203a'), btn('flat', 'My level', () => go(Math.max(1, L + 1))));
      const road = el('div', 'road'); for (const n of MILESTONES) { const i = rewardAt(n).items[0], b = tint(btn('ms' + (L >= n ? ' got' : '') + (n >= a && n < a + PER ? ' here' : ''), 'Level ' + n + ': ' + i.name, () => { go(n); choose(i, 'season'); }, el('b', '', num(n)), el('span', '', i.kind)), i); road.append(b); }
      body.append(g, jump, el('h3', 'st-h', el('span', '', 'The big ones')), road);
    } else {
      save.check(); const s = el('div', 'scroll quests'), line = ([, text, , goal, x], n, ok) => { const f = el('i'); f.style.width = Math.min(1, (ok ? goal : n) / goal) * 100 + '%'; s.append(el('div', 'quest' + (ok ? ' got' : ''), el('span', '', text), el('div', 'xb', f), el('small', '', num(Math.min(goal, ok ? goal : n)) + ' / ' + num(goal)), el('em', '', ok ? 'Done' : '+' + num(x) + ' XP'))); };
      s.append(el('h3', 'st-h', el('span', '', 'Today'), el('em', '', 'New ones in ' + left()))); for (const c of dailySet(save.day.d)) line(c, save.day.n[c[2]] || 0, save.day.done[c[0]]); s.append(el('h3', 'st-h', el('span', '', 'This season'))); for (const c of SEASONAL) line(c, save.total(c[2]), save.done[c[0]]); body.append(s);
    }
    return frame('season', 'Battle Pass', [['rewards', 'Rewards'], ['quests', 'Challenges']], st.pass, (k) => { st.pass = k; u.top(); show('season'); }, body, dock('season'));
  }

  // ---------- level up, and the two counters next to the top buttons ----------
  const up = el('div', 'lvup'); up.setAttribute('role', 'status'); let upT = 0;
  function levelUp(n, { items, coins, from }) {
    clearTimeout(upT); const pics = el('div', 'got'); for (const i of items.slice(0, 5)) pics.append(tint(el('span', 'gi', pic(i.id), el('small', '', i.name)), i)); if (items.length > 5) pics.append(el('span', 'gi more', '+' + (items.length - 5))); if (coins) pics.append(el('span', 'gi', price(coins)));
    up.replaceChildren(el('div', 'ban', el('small', '', n - from > 1 ? n - from + ' levels up' : 'Level up'), el('b', '', num(n))), pics); up.classList.remove('on'); void up.offsetWidth; up.classList.add('on'); upT = setTimeout(() => up.classList.remove('on'), 3600); u.chips();
  }
  const cc = btn('chip ch-c', 'Battle Coins. Open the shop', () => u.toggle('shop')), lc = btn('chip ch-l', 'Battle pass level', () => u.toggle('season')), cn = el('b'), ln = el('b'), lb = el('i'); cc.append(coin(), cn); cc.firstChild.remove(); lc.replaceChildren(el('span', '', 'LV'), ln, lb); cc.title = 'Battle Coins'; lc.title = 'Battle pass';
  let had = save.coins; function chips() { cn.textContent = num(save.coins); ln.textContent = num(save.tier); lb.style.transform = 'scaleX(' + Math.min(1, save.into / SEASON.xp) + ')'; if (save.coins > had) { cc.classList.remove('gain'); void cc.offsetWidth; cc.classList.add('gain'); } had = save.coins; }
  chips();
  return { shop, locker, pass, levelUp, chips, up, chipEls: [cc, lc], coin, reset() { st.page = -1; st.sure = ''; st.pick.shop = st.pick.wear = st.pick.season = null; }, open(k, id) { if (k === 'wear' && id) { st.wear = byId[id].kind; st.pick.wear = id; } } };
}
