// The owner's menu: pick who on the left, then what happens to them. Only drawn for Nova's owner. Nothing here is trusted
// by anyone else's game: every button asks Nova's server to sign the command first (owner-trust.mjs checks it).
import { ALL, byId } from './items.mjs?v=8';
import { SKIES } from './owner-cmds.mjs?v=1';

const CROWN = 'M3 18.500 1.800 7.200l5.400 3.900L12 3.500l4.800 7.600 5.400-3.900L21 18.500zM3.400 20h17.200v1.800H3.400z';
const I = {
  crown: CROWN, coins: 'M12 1.800 20.800 6.900v10.200L12 22.200 3.200 17.100V6.900zM8.300 7.800v8.400h2v-4.800l4.200 4.800h1.600V7.800h-2v4.700L9.900 7.800z', xp: 'M12 2l3 6.500 7 .8-5.200 4.700 1.400 7L12 17.500 5.800 21l1.400-7L2 9.300l7-.8z',
  heal: 'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z', awaken: 'M13.500 1.500 4 14h6l-1.500 8.500L19 9.500h-6.500z', launch: 'M12 2l8 9h-5v6H9v-6H4zM8 19h8v3H8z', freeze: 'M11 1h2v4l3-2 1 1.700-4 2.600v3l2.600-1.500.2-4.700 2 .1-.2 3.500L21 5.700l1 1.800-3.500 2 3.300 1.600-1 1.800-4.200-2.100-2.600 1.500 2.600 1.500 4.200-2.100 1 1.800-3.300 1.600 3.500 2-1 1.800-3.400-2 .2 3.500-2 .1-.2-4.700L13 14.300v3l4 2.600-1 1.700-3-2V23h-2v-3.400l-3 2-1-1.700 4-2.600v-3l-2.600 1.500-.2 4.700-2-.1.2-3.500-3.400 2-1-1.800 3.500-2L2.200 13.500l1-1.800 4.200 2.100L10 12.300l-2.600-1.500-4.200 2.100-1-1.800 3.300-1.600-3.500-2 1-1.800 3.400 2-.2-3.500 2-.1.2 4.700L11 10.300v-3L7 4.700 8 3l3 2z',
  strike: 'M14 1 5 13h5l-3 10 12-14h-6l3-8z', ko: 'M12 2a9 9 0 0 0-5 16.500V22h10v-3.500A9 9 0 0 0 12 2zM8.500 13a2 2 0 1 1 0-4 2 2 0 0 1 0 4zm7 0a2 2 0 1 1 0-4 2 2 0 0 1 0 4z', bring: 'M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.500A2.500 2.500 0 1 1 12 6.500a2.500 2.500 0 0 1 0 5z',
  dance: 'M9 3v11.300A4 4 0 1 0 11 18V7l8-1.800v7.100A4 4 0 1 0 21 16V1z', giant: 'M2 2h8v3H7.100l4 4L9 11.100l-4-4V10H2zM22 22h-8v-3h2.900l-4-4 2.100-2.100 4 4V14h3z', tiny: 'M11 11H3V8h2.900l-4-4L4 1.900l4 4V3h3zM13 13h8v3h-2.900l4 4-2.100 2.100-4-4V21h-3z', bighead: 'M12 1.500a8.500 8.500 0 0 0-4.500 15.700V19h9v-1.800A8.500 8.500 0 0 0 12 1.500zM9.500 20.500h5v2h-5z', normal: 'M12 4a8 8 0 1 1-7.700 5.800l2.900.8A5 5 0 1 0 12 7v3L6 5.500 12 1z', kick: 'M3 2h10v4h-3V5H6v14h4v-1h3v4H3zM15 7l6 5-6 5v-3.500H9v-3h6z',
  meteors: 'M22 1.500 14.800 10.200 13.800 9.200zM15.500 1 10.600 8 9.400 7.300zM23 8.500 16.700 14.600 16 13.400zM8 9l4.500 1 3 3.500-.5 5-4 3.500-5.500-.5L2 17.500 2.500 12zM7 12.500l-1.800 1.600 1.300 2.200 2.500-.6.300-2.300zM11.500 16.500l-1.600 1 .7 1.800 2-.3z', storm: 'M7 14a5 5 0 1 1 1-9.900A6 6 0 0 1 19.500 6 4 4 0 0 1 19 14h-4l1-3h-4l-3 6h3l-1.500 5.500L16 15', fireworks: 'M11 1h2v6h-2zM11 17h2v6h-2zM1 11h6v2H1zM17 11h6v2h-6zM4.900 3.500l4.200 4.200-1.400 1.400L3.500 4.900zM16.300 14.900l4.200 4.200-1.400 1.400-4.200-4.200zM19.100 3.500l1.400 1.400-4.200 4.200-1.400-1.400zM7.700 14.900l1.400 1.400-4.200 4.200-1.400-1.400z', party: 'M12 8a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM11 1h2v6h-2zM8 13h3v3H8zM13 13h3v3h-3zM10.500 17.500h3v2.500h-3z',
  hearts: 'M12 21.500 3.200 12.700A5.600 5.600 0 0 1 12 5.900a5.600 5.600 0 0 1 8.800 6.800z', god: 'M12 1.500 21 5v6.500c0 5.500-4 9-9 11-5-2-9-5.500-9-11V5z', fly: 'M12 4c3 2.500 7 3 11 1.500C22 12 17 14.500 13.500 14.500L12 21l-1.500-6.500C7 14.500 2 12 1 5.500 5 7 9 6.500 12 4z', fast: 'M3 5l8 7-8 7zM12 5l9 7-9 7z', ready: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 4v7.200l5 3 1.200-2L13.400 12V6z', orb: 'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', stars: 'M12 2l3 6.500 7 .8-5.200 4.700 1.400 7L12 17.500 5.800 21l1.400-7L2 9.300l7-.8z',
};
export function glyph(n) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', I[n]); p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd'); s.append(p); return s; }
// the plate that goes over an owner's head
export function ownerPlate(text) { const w = document.createElement('span'), b = document.createElement('b'); w.className = 'oplate'; b.textContent = text; w.append(glyph('crown'), b); return w; }

const MESS = [['launch', 'Launch', 'Straight up'], ['strike', 'Lightning', '30 damage'], ['freeze', 'Freeze', '4 seconds'], ['bring', 'Bring here', 'Next to you'], ['ko', 'Knock out', 'Instantly'], ['giant', 'Giant', '45 seconds'], ['tiny', 'Tiny', '45 seconds'], ['bighead', 'Big head', '45 seconds'], ['normal', 'Back to normal', 'Size and ice'], ['kick', 'Kick', 'Back to the menu']];
const SPAWN = [['drop:coins', 'Coin rain', '30, +10 each', 'coins'], ['drop:hearts', 'Health drops', '12, +25 each', 'hearts'], ['drop:stars', 'Awakening stars', '12, +20 each', 'stars'], ['meteors', 'Meteor shower', 'Sends people flying', 'meteors'], ['storm', 'Lightning storm', '12 strikes', 'storm'], ['fireworks', 'Fireworks', 'Just for show', 'fireworks'], ['party', 'Dance floor', '30 seconds', 'party']];
const POWERS = [['god', 'God mode', 'Nobody can hurt or grab you'], ['ready', 'No cooldowns', 'Moves, stamina and awakening always ready'], ['fast', 'Super speed', 'Run and dash twice as fast'], ['fly', 'Fly', 'Space goes up, Z goes down']];
const SKY = { auto: 'Normal', day: 'Day', sunset: 'Sunset', night: 'Night', clear: 'Clear', snow: 'Snow', rain: 'Rain' };
const DONE = { coins: 'Coins given', xp: 'XP given', item: 'Item given', heal: 'Healed', awaken: 'Bar filled', launch: 'Launched', freeze: 'Frozen', strike: 'Struck', ko: 'Knocked out', bring: 'Brought here', dance: 'Dancing', giant: 'Made giant', tiny: 'Made tiny', bighead: 'Big head on', normal: 'Back to normal', kick: 'Kicked', drop: 'Dropping', meteors: 'Meteors coming', storm: 'Storm coming', fireworks: 'Fireworks', party: 'Dance floor is open', sky: 'Sky changed', say: 'Message sent' };

// u = the menu helpers from ui.mjs. u.hooks.owner = { targets(), act(cmd, to, arg), power(name, peek), where(), orb() }
export function createOwnerMenu(u) {
  const { el, btn, pic, toast } = u, own = u.hooks.owner, st = { tab: 'give', to: 'all', find: '', kind: 'Accessory', what: 'give', sure: 0, n: '', say: '' }; let whoEl = null, busy = 0;
  const label = () => { const t = own.targets().find((x) => x.id === st.to); return t ? t.name : 'Everyone else'; };
  async function act(cmd, arg, b, world) {
    if (busy > 5) return; const to = world ? 'all' : st.to, name = world ? '' : label(); busy++; if (b) b.classList.add('wait');
    try { await own.act(cmd, to, arg); toast(DONE[cmd], name || undefined); } catch (e) { toast('That did not work', e.message); }
    busy--; if (b) { b.classList.remove('wait'); b.classList.add('did'); setTimeout(() => b.classList.remove('did'), 260); }
  }
  const tile = (id, name, sub, ic, fn, cls) => btn('otile' + (cls ? ' ' + cls : ''), name + (sub ? ', ' + sub : ''), (e, b) => fn(b), el('span', 'oi', glyph(ic)), el('span', 'ot', el('b', '', name), sub ? el('small', '', sub) : null));
  const chips = (cmd, list, unit) => { const r = el('div', 'ochips'); for (const n of list) r.append(btn('ochip', n.toLocaleString() + ' ' + unit, (e, b) => act(cmd, { n }, b), '+' + n.toLocaleString())); return r; };
  const group = (title, ...kids) => el('section', 'og', el('h3', '', title), ...kids);

  const TABS = {
    give: ['Give', () => {
      const q = el('input', 'osearch'), grid = el('div', 'oitems'), kinds = el('div', 'okinds'); q.type = 'text'; q.placeholder = 'Find something to give'; q.setAttribute('aria-label', 'Find something to give'); q.value = st.find; q.spellcheck = false;
      const fill = () => {
        const f = st.find.trim().toLowerCase(), L = ALL.filter((i) => !i.own && !i.free && (f ? (i.name + ' ' + i.kind).toLowerCase().includes(f) : i.kind === st.kind)).sort((a, b) => (b.r || 1) - (a.r || 1)).slice(0, 40);
        grid.replaceChildren(...(L.length ? L.map((i) => btn('oitem', 'Give ' + i.name, (e, b) => act('item', { id: i.id }, b), pic(i.id), el('b', '', i.name))) : [el('p', 'onone', 'Nothing called that')]));
        for (const b of kinds.children) b.classList.toggle('on', !f && b.dataset.k === st.kind);
      };
      for (const [k, n] of [['Accessory', 'Outfits'], ['Pet', 'Pets'], ['Trail', 'Trails'], ['Aura', 'Auras'], ['Emote', 'Emotes'], ['Finisher', 'Finishers'], ['KO Effect', 'KO effects'], ['Title', 'Titles']]) { const b = btn('okind', n, () => { st.kind = k; st.find = q.value = ''; fill(); }); b.dataset.k = k; kinds.append(b); }
      q.addEventListener('input', () => { st.find = q.value; fill(); }); fill();
      return [el('div', 'oduo', group('Battle Coins', chips('coins', [100, 500, 2000, 10000], 'coins')), group('XP', chips('xp', [200, 1000, 4000, 20000], 'XP'))), el('div', 'ogrid', tile('heal', 'Full health', null, 'heal', (b) => act('heal', null, b)), tile('awaken', 'Fill awakening', null, 'awaken', (b) => act('awaken', null, b))), group('Items', el('div', 'obar', kinds, q), grid)];
    }],
    mess: ['Admin abuse', () => {
      const g = el('div', 'ogrid'), d = el('div', 'oitems'); for (const [id, n, sub] of MESS) g.append(tile(id, n, sub, id, (b) => {
        if (id === 'kick' && st.to === 'all' && Date.now() - st.sure > 3500) { st.sure = Date.now(); toast('Kick everyone?', 'Press it again to do it'); return; } st.sure = 0; act(id, id === 'bring' ? own.here() : null, b);
      }, id === 'kick' || id === 'ko' ? 'hard' : ''));
      for (const i of ALL.filter((x) => x.kind === 'Emote').sort((a, b) => (b.r || 1) - (a.r || 1)).slice(0, 24)) d.append(btn('oitem', 'Make them do ' + i.name, (e, b) => act('dance', { id: i.id }, b), pic(i.id), el('b', '', i.name)));
      return [g, group('Make them dance', d)];
    }],
    spawn: ['Spawn', () => { const g = el('div', 'ogrid'); for (const [id, n, sub, ic] of SPAWN) g.append(tile(id, n, sub, ic, (b) => { const [cmd, what] = id.split(':'); act(cmd, { ...own.here(), ...(what ? { what } : {}) }, b, true); })); if (own.alone()) g.append(tile('orb', 'Rift Orb', 'Practice only', 'orb', () => own.orb())); return [el('p', 'ohelp', 'These land around where you are standing, and everybody sees them.'), g]; }],
    server: ['Sky and messages', () => {
      const q = el('input', 'osearch'), left = el('small', 'oleft'), go = btn('osend', 'Send to everyone', (e, b) => { if (!q.value.trim()) { q.focus(); return; } act('say', { text: q.value }, b, true); st.say = q.value = ''; n(); }), n = () => { left.textContent = (80 - q.value.length) + ' left'; };
      q.type = 'text'; q.maxLength = 80; q.placeholder = 'Type a message for the whole server'; q.setAttribute('aria-label', 'Message for the whole server'); q.value = st.say; q.addEventListener('input', () => { st.say = q.value; n(); }); q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go.click(); } }); n();
      const sky = el('div', 'ochips'); for (const s of SKIES) sky.append(btn('ochip', SKY[s], (e, b) => act('sky', { to: s }, b, true))); return [group('Announcement', q, el('div', 'osay', left, go)), group('Sky and weather', sky, el('p', 'ohelp', 'Stays like that for 5 minutes, or until you press Normal.'))];
    }],
    me: ['My powers', () => { const g = el('div', 'ogrid one'); for (const [id, n, sub] of POWERS) { const on = own.power(id, true), b = tile(id, n, sub, id, () => { own.power(id); u.redraw(); }, on ? 'on' : ''); b.setAttribute('aria-pressed', String(!!on)); b.append(el('em', '', on ? 'On' : 'Off')); g.append(b); } return [g]; }],
  };
  function people() {
    if (!whoEl) return; const L = own.targets(); if (!L.some((t) => t.id === st.to)) st.to = 'all'; whoEl.hidden = st.tab !== 'give' && st.tab !== 'mess'; whoEl.parentNode && whoEl.parentNode.classList.toggle('wide', whoEl.hidden);
    whoEl.replaceChildren(el('h3', '', 'Who'), ...L.map((t) => { const im = t.img ? el('img') : el('span', 'oall', String(Math.max(0, L.length - 2))); if (t.img) { im.src = t.img; im.alt = ''; } const b = btn('oper' + (st.to === t.id ? ' on' : ''), t.name, () => { st.to = t.id; people(); }, im, el('span', '', t.name)); b.setAttribute('aria-pressed', String(st.to === t.id)); return b; }));
  }
  return {
    people,
    view() {
      const tabs = el('div', 'otabs'), body = el('div', 'scroll obody', ...TABS[st.tab][1]()); tabs.setAttribute('role', 'tablist'); whoEl = el('div', 'owho scroll2');
      for (const k in TABS) { const b = btn('otab' + (k === st.tab ? ' on' : ''), TABS[k][0], () => { st.tab = k; u.top(); u.redraw(); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === st.tab)); tabs.append(b); }
      const main = el('div', 'omain', whoEl, body); people(); return el('div', 'owner', el('header', 'ohead', glyph('crown'), el('h2', '', 'Owner'), el('span', '', own.where()), btn('ox', 'Close', () => u.close(), 'Close')), tabs, main);
    },
  };
}
