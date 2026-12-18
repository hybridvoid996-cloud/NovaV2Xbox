// The main menu you land on after loading. The real arena keeps running behind it, with your fighter in front of the
// Christmas tree at sunset, and nothing joins a server until you press Play. The menu takes on your fighter's colour.
//   o.play()       join the server and start
//   o.practice()   stay offline with the dummies
//   o.menu(id)     open one of the game's own menus (fighters, settings, controls) on top
//   o.who()        the fighter you have picked: { id, name, main }, for the card and the colours
//   o.fighters()   everyone you can pick, o.pick(id) switches to them
//   o.count()      how many are on Server 1 right now (a promise; null = not signed in), o.max = how many fit
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function createLobby(o) {
  const box = el('div', 'lobby'); box.id = 'lobby'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Main menu');
  box.append(el('i', 'lb-shade'), el('i', 'lb-edge'), el('i', 'lb-slab'), el('i', 'lb-dots'));
  const ICON = { play: 'M7 4.5v15l13-7.5z', practice: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm0 3.2a6.8 6.8 0 1 1 0 13.6 6.8 6.8 0 0 1 0-13.6Zm0 3.8a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z', fighters: 'M12 2.5a4.6 4.6 0 1 0 0 9.2 4.6 4.6 0 0 0 0-9.2ZM3 21.5c.4-5 3.8-8 9-8s8.600 3 9 8z', settings: 'M3 5h9.200a3 3 0 0 1 5.600 0H21v2.600h-3.200a3 3 0 0 1-5.600 0H3zM3 16.400h3.200a3 3 0 0 1 5.600 0H21V19h-9.200a3 3 0 0 1-5.600 0H3z', controls: 'M7.500 6h9A5.500 5.500 0 0 1 22 11.500l-.6 4.800a2.700 2.700 0 0 1-4.900 1.200L14.600 15H9.400l-1.900 2.500a2.700 2.700 0 0 1-4.900-1.200L2 11.500A5.500 5.500 0 0 1 7.500 6ZM7 8.500V10H5.500v1.800H7v1.500h1.800v-1.500h1.500V10H8.800V8.500zm8.500 2.800a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400Zm2.200-2.600a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400Z' };
  const glyph = (n) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', ICON[n]); p.setAttribute('fill', 'currentColor'); p.setAttribute('fill-rule', 'evenodd'); s.append(p); const t = el('span', 'ic'); t.append(s); return t; };

  const logo = el('header', 'lb-logo'); const big = el('h1'); big.append(el('small', null, 'Nova'), el('span', 'w1', 'Battle'), el('span', 'w2', 'Ground')); logo.append(big);

  const menu = el('nav', 'lb-menu'); menu.setAttribute('aria-label', 'Main menu');
  const item = (cls, title, sub, fn, n, colour) => {
    const b = el('button', 'lb-btn ' + cls); b.type = 'button'; b.style.setProperty('--i', n); if (colour) b.style.setProperty('--k', colour);
    const t = el('span', 'tx'); t.append(el('b', null, title)); if (sub) t.append(el('span', null, sub)); if (cls !== 'lb-play') b.append(glyph(title.toLowerCase())); b.append(t);
    b.addEventListener('click', fn); menu.append(b); return b;
  };
  const play = item('lb-play', 'Play', 'Join Server 1 and fight real players', () => go('play'), 0);
  item('', 'Practice', 'Train offline on the dummies', () => go('practice'), 1, '#12b89b');
  item('', 'Fighters', 'Pick who you fight as', () => o.menu('fighters'), 2, '#ff7a1f');
  item('', 'Settings', null, () => o.menu('settings'), 3, '#2f86ff');
  item('', 'Controls', null, () => o.menu('controls'), 4, '#f0387c');
  play.append(el('i', 'lb-go'));

  const leave = el('a', 'lb-leave', 'Leave to Nova'); leave.href = '/home.html'; leave.target = '_top';

  // your fighter and the server, bottom right
  const card = el('div', 'lb-card'), name = el('b', 'lb-name'), chip = el('div', 'lb-server');
  const state = el('em', null, 'Open'), cnt = el('span', 'lb-count', 'Checking who is on...');
  const strip = el('div', 'lb-strip'); strip.setAttribute('role', 'group'); strip.setAttribute('aria-label', 'Switch fighter');
  chip.append(el('i', 'dot'), el('span', null, 'Server 1'), state);
  card.append(el('small', null, 'Fighting as'), name, strip, chip, cnt);

  const hint = el('p', 'lb-hint'); const k = el('kbd', null, 'Enter'); hint.append(k, ' to play');
  // the name, the menu and the way out sit in one column that's centred top to bottom and shrinks to fit short screens
  const side = el('div', 'lb-side'); side.append(logo, menu, leave);
  box.append(side, card, hint);
  document.body.append(box);

  let on = false, tick = 0, leaving = 0, poll = 0, asked = false;
  function fit() { side.style.scale = ''; const h = side.offsetHeight, room = innerHeight * 0.92; side.style.scale = h > room ? String(Math.max(0.55, room / h)) : ''; }
  addEventListener('resize', () => { if (on) fit(); });
  async function count() {
    if (asked || !o.count) return; asked = true;
    try {
      const n = await o.count(), full = n != null && n >= o.max;
      cnt.textContent = n == null ? 'Sign in to Nova to see who is on' : n === 0 ? 'Nobody on yet. Be the first' : n + (n === 1 ? ' person' : ' people') + ' playing now' + (o.max ? ' (' + n + '/' + o.max + ')' : '');
      state.textContent = full ? 'Full' : 'Open'; chip.classList.toggle('full', full);
    } catch { cnt.textContent = 'Could not check who is on'; }
    asked = false;
  }
  // everyone you can play, as a row of slanted portraits. Their colour is the menu's colour
  const hex = (c) => '#' + c.toString(16).padStart(6, '0'); let shown = '', picked = '';
  const who = () => {
    const w = o.who(), all = o.fighters(), key = all.map((F) => F.id).join(); box.classList.toggle('sub', o.busy());
    if (key !== shown) { shown = key; picked = ''; strip.replaceChildren(...all.map((F) => { const b = el('button'), im = el('img'); b.type = 'button'; b.dataset.id = F.id; b.title = F.name; b.setAttribute('aria-label', F.name); b.style.setProperty('--k', hex(F.main)); im.src = F.img; im.alt = ''; b.append(im); b.addEventListener('click', () => { o.pick(F.id); who(); }); return b; })); }
    if (w.id !== picked) { picked = w.id; name.textContent = w.name; box.style.setProperty('--c', hex(w.main)); for (const b of strip.children) { const me = b.dataset.id === w.id; b.classList.toggle('on', me); b.setAttribute('aria-pressed', String(me)); } name.classList.remove('fresh'); void name.offsetWidth; name.classList.add('fresh'); }
  };
  function go(mode) {
    if (!on || leaving) return; box.classList.add('out');
    leaving = setTimeout(() => { leaving = 0; hide(); (mode === 'play' ? o.play : o.practice)(); }, 380);
  }
  function show() {
    if (on) return; on = true; box.hidden = false; box.classList.remove('out'); who(); clearInterval(tick); tick = setInterval(who, 150); fit(); count(); clearInterval(poll); poll = setInterval(count, 10000);
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    requestAnimationFrame(() => play.focus({ preventScroll: true }));
  }
  function hide() { on = false; box.hidden = true; box.classList.remove('out'); clearInterval(tick); clearInterval(poll); }
  return { show, hide, play: () => go('play'), get on() { return on; } };
}
