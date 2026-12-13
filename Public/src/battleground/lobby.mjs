// The main menu you land on after loading. The real arena keeps running behind it with the camera slowly
// circling your fighter, and nothing joins a server until you press Play.
//   o.play()       join the server and start
//   o.practice()   stay offline with the dummies
//   o.menu(id)     open one of the game's own menus (fighters, settings, controls) on top
//   o.who()        the name of the fighter you have picked, for the card
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function createLobby(o) {
  const box = el('div', 'lobby'); box.id = 'lobby'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Main menu');
  box.append(el('i', 'lb-shade'), el('i', 'lb-floor'), el('i', 'lb-grain'));

  const logo = el('header', 'lb-logo'); const big = el('h1'); big.append(el('small', null, 'Nova'), el('span', 'w1', 'Battle'), el('span', 'w2', 'Ground')); logo.append(big);

  const menu = el('nav', 'lb-menu'); menu.setAttribute('aria-label', 'Main menu');
  const item = (cls, title, sub, fn, n) => {
    const b = el('button', 'lb-btn ' + cls); b.type = 'button'; b.style.setProperty('--i', n);
    const t = el('b', null, title); b.append(t); if (sub) b.append(el('span', null, sub));
    b.addEventListener('click', fn); menu.append(b); return b;
  };
  const play = item('lb-play', 'Play', 'Join Server 1 and fight real players', () => go('play'), 0);
  item('', 'Practice', 'Train offline on the dummies', () => go('practice'), 1);
  item('', 'Fighters', 'Pick who you fight as', () => o.menu('fighters'), 2);
  item('', 'Settings', null, () => o.menu('settings'), 3);
  item('', 'Controls', null, () => o.menu('controls'), 4);
  play.append(el('i', 'lb-go'));

  const leave = el('a', 'lb-leave', 'Leave to Nova'); leave.href = '/home.html'; leave.target = '_top';

  // your fighter and the server, bottom right
  const card = el('div', 'lb-card'), name = el('b', 'lb-name'), chip = el('div', 'lb-server');
  const change = el('button', 'lb-change', 'Change fighter'); change.type = 'button'; change.addEventListener('click', () => o.menu('fighters'));
  chip.append(el('i', 'dot'), el('span', null, 'Server 1'), el('em', null, 'Open'));
  card.append(el('small', null, 'Fighting as'), name, change, chip);

  const hint = el('p', 'lb-hint'); const k = el('kbd', null, 'Enter'); hint.append(k, ' to play');
  box.append(logo, menu, leave, card, hint);
  document.body.append(box);

  let on = false, tick = 0, leaving = 0;
  const who = () => { const n = o.who(); if (name.textContent !== n) name.textContent = n; box.classList.toggle('sub', o.busy()); };
  function go(mode) {
    if (!on || leaving) return; box.classList.add('out');
    leaving = setTimeout(() => { leaving = 0; hide(); (mode === 'play' ? o.play : o.practice)(); }, 380);
  }
  function show() {
    if (on) return; on = true; box.hidden = false; box.classList.remove('out'); who(); clearInterval(tick); tick = setInterval(who, 150);
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    requestAnimationFrame(() => play.focus({ preventScroll: true }));
  }
  function hide() { on = false; box.hidden = true; box.classList.remove('out'); clearInterval(tick); }
  return { show, hide, play: () => go('play'), get on() { return on; } };
}
