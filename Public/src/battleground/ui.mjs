// All the menus: top bar, fighters, controls, settings, emote wheel, cosmetics, stats, gifts, season and the player list.
import { EMOTES, GEAR, AURAS, TITLES, ALL, byId, giftable, GIFT_NOTES, SEASON, tierItems, SEASONAL } from './items.mjs?v=1';
import { DEFAULTS, dailySet } from './save.mjs?v=14';
import { Thumbs } from './thumbs.mjs?v=11';
import { FIGHTERS } from './dragon-slayer.mjs?v=60';
import { KITS } from './moves.mjs?v=155';

// names typed by players only ever go in as plain text, never as HTML
const el = (tag, cls, ...kids) => { const n = document.createElement(tag); if (cls) n.className = cls; for (const k of kids) if (k != null) n.append(k); return n; };
const btn = (cls, label, fn, ...kids) => {
  const b = el('button', cls, ...(kids.length ? kids : [label])); b.type = 'button'; if (kids.length) b.setAttribute('aria-label', label);
  b.addEventListener('click', (e) => { if (e.detail) b.blur(); fn(e, b); }); return b;      // mouse clicks give Space and the keys back to the game
};
const num = (n) => Math.round(n).toLocaleString(), hex = (c) => '#' + c.toString(16).padStart(6, '0');
const svg = (d, fill) => { const s = el('span', 'ic'); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" ${fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"'}>${d}</svg>`; return s; };
const ICON = {
  home: svg('<path d="M5 20V4l14 16V4"/>'),
  fighters: svg('<path d="M12 3c4 0 6.5 2.6 6.500 6.200 0 2.700-1.300 4-1.300 6.300 0 2.800-2.200 5.500-5.200 5.500s-5.200-2.700-5.200-5.500c0-2.300-1.300-3.600-1.300-6.300C5.500 5.600 8 3 12 3z"/><path d="M8.500 11.500l2.500 1M15.500 11.500l-2.500 1M10.500 17h3"/>'),
  controls: svg('<rect x="2.500" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7.500 14h9"/>'),
  settings: svg('<circle cx="12" cy="12" r="2.600"/><path d="M18.31 10.05L21.21 10.13L21.21 13.87L18.31 13.95L17.84 15.08L19.83 17.19L17.19 19.83L15.08 17.84L13.95 18.31L13.87 21.21L10.13 21.21L10.05 18.31L8.92 17.84L6.81 19.83L4.17 17.19L6.16 15.08L5.69 13.95L2.79 13.87L2.79 10.13L5.69 10.05L6.16 8.92L4.17 6.81L6.81 4.17L8.92 6.16L10.05 5.69L10.13 2.79L13.87 2.79L13.95 5.69L15.08 6.16L17.19 4.17L19.83 6.81L17.84 8.92z"/>'),
  emotes: svg('<circle cx="12" cy="4.600" r="2.100"/><path d="M4.500 6.500L9 10v4l-2.500 7M19.500 6.500L15 10v4l2.500 7M9 10h6"/>'),
  wear: svg('<path d="M8.500 4L3 7l2 4 2.500-1v10h9V10l2.500 1 2-4-5.500-3c-.6 1.600-1.900 2.500-3.500 2.500S9.100 5.600 8.500 4z"/>'),
  stats: svg('<path d="M4 20V11M10 20V4M16 20v-7M21 20H3"/>'),
  gifts: svg('<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7C9 7 7 6 7 4.500S9.500 2.500 12 7zM12 7c3 0 5-1 5-2.500S14.500 2.500 12 7z"/>'),
  season: svg('<path d="M4 8V5h16v3a3 3 0 000 6v5H4v-5a3 3 0 000-6z"/><path d="M12 8.500l1.100 2.300 2.400.3-1.800 1.700.5 2.500-2.200-1.200-2.200 1.200.5-2.500-1.800-1.700 2.400-.3z"/>'),
  arrow: svg('<path d="M16 4L6 12l10 8z"/>', true),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="1.500"/><path d="M8 11V8a4 4 0 018 0v3"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
};
const icon = (n) => ICON[n].cloneNode(true);

const CONTROLS = [['W A S D', 'Move'], ['W W', 'Sprint (uses stamina)'], ['Space', 'Jump'], ['Q', 'Dash (uses stamina)'], ['Click', 'Punch, 4-hit combo'], ['Space + Click', 'After hit 3: look up to uppercut, look down to slam'], ['F', 'Hold to block'], ['G', 'Awaken, when the bar under your name is full'], ['E', 'Clash, when it shows up'], ['C', 'Lock on / let go (hitting someone locks on by itself)'], ['Shift', 'Shift lock'], ['Right drag', 'Turn camera'], ['Wheel', 'Zoom'], ['B', 'Emotes'], ['Tab', 'Player list'], ['M', 'Sound on / off'], ['R', 'Reset dummies'], ['P', 'Finisher practice (press again for the next one)']];
// [group, [key, label] = on/off, [key, label, min, max, step] = number, [!tool, label] = button]
// Settings, one tab each. A row is [key, label, what it does, kind]
//   kind: undefined = on/off, [min, max, step, unit] = slider, {choices} = buttons, 'tool' = a Training switch
const SETTINGS = [
  ['Graphics', 'Make the game run smoother on slow computers', [
    ['@quality', 'Quality', 'Low and Potato turn off shadows and draw less. Best thing to change if the game lags', { High: 'high', Low: 'low', Potato: 'potato' }],
    ['res', 'Resolution', 'Draws the game smaller and stretches it to fit. Big speed boost on Chromebooks', [0.5, 1, 0.05, '%']],
    ['shadows', 'Shadows', 'Shadows under fighters, trees and buildings', { Off: 0, Low: 1, High: 2 }],
    ['cap', 'FPS Limit', 'Capping at 30 or 60 keeps laptops cooler and the battery lasts longer', { 30: 30, 60: 60, Max: 0 }],
    ['fps', 'Show FPS', 'Frames per second in the corner'],
  ]],
  ['Map', 'How much of the square you see', [
    ['far', 'View Distance', 'How far you can see before the fog. Nearer is faster', { Near: 0.45, Medium: 0.7, Far: 1 }],
    ['leaves', 'Falling Leaves', 'Leaves blowing across the square'],
    ['clouds', 'Moving Clouds', 'Clouds drift and change shape. Off keeps the sky still'],
    ['winter', 'Christmas Snow', 'Snow on the ground, roofs and trees, Christmas lights between the lamp posts and a big tree in the square'],
    ['daynight', 'Day and Night', 'Day turns to sunset and a starry night and back every 10 minutes, the same for everyone on the server'],
    ['weather', 'Snow and Rain', 'Snow and rain showers come and go'],
  ]],
  ['Effects', 'Hits, blood and everything that flies around', [
    ['vfx', 'Effects Amount', 'How many sparks, dust and debris each move makes', [0.2, 1, 0.2, '%']],
    ['blood', 'Blood', 'Blood splats when someone gets hit hard'],
    ['marks', 'Bruises and Cuts', 'Fighters get marked up as they take damage'],
    ['shake', 'Screen Shake', 'The camera shakes on big hits'],
    ['numbers', 'Damage Numbers', 'Numbers pop up when you land a hit'],
    ['calm', 'Calmer Effects', 'Skips the black-sky, ink drawing and comic panel shots, and the hit freeze. For people who find them too much'],
  ]],
  ['Mouse and Camera', 'Aim, turn speed and the camera', [
    ['turn', 'Mouse Sensitivity', 'How fast the camera turns when you move the mouse', [0.3, 2.5, 0.1, 'x']],
    ['autoLock', 'Lock Mouse in Game', 'Shift lock turns on by itself when you start, so the mouse turns the camera. Great on laptops. Shift or Esc gives you the cursor back'],
    ['hitCam', 'Camera Follows Your Target', 'Hit someone and the camera locks onto them, the mouse can not turn it away. It lets go when they get far away, when you run off, or when you press C'],
    ['invY', 'Invert Mouse Y', 'Moving the mouse up looks down'],
    ['fov', 'Field of View', 'Wider shows more around you', [55, 100, 5, '']],
    ['zoom', 'Camera Distance', 'How far back the camera starts. The scroll wheel still zooms', [7, 40, 1, '']],
    ['camH', 'Camera Height', 'Raise or lower the camera', [-2, 3, 0.5, '']],
    ['shiftLock', 'Shift Lock Key', 'Shift locks the camera so you face where you look'],
    ['ring', 'Shift Lock Ring', 'The aim ring in the middle of the screen'],
    ['ringSize', 'Ring Size', null, [0.5, 2.5, 0.5, 'x']],
    ['slX', 'Shoulder Distance', 'How far the camera sits over your shoulder in shift lock', [-3, 4, 0.5, '']],
    ['slY', 'Shoulder Height', null, [-1.5, 2, 0.5, '']],
  ]],
  ['Gameplay', 'How you play', [
    ['autoRun', 'Auto Sprint', 'Always sprint when you move'],
    ['holdPunch', 'Hold Click to Punch', 'Keep punching while the mouse button is held'],
    ['cooldowns', 'Cooldown Numbers', 'Seconds left on each move'],
    ['names', 'Title Over Your Head', 'Show your title above your fighter'],
    ['players', 'Player List', 'The list of players in the top right'],
    ['menu', 'Menu Size', 'How tall this list is', [5, 12, 1, '']],
  ]],
  ['Audio', 'Sound and volume', [
    ['sound', 'Sound', 'All game sounds'],
    ['vol', 'Volume', null, [0, 1, 0.1, '%']],
  ]],
  ['Training', 'Only works when nobody else is on your server', [
    ['!practice', 'Finisher Practice', null, 'tool'], ['!walk', 'Dummies Walk', null, 'tool'], ['!slow', 'Slow Motion', null, 'tool'], ['!awaken', 'Fill Awakening Bar', null, 'tool'], ['!extract', 'Unlock Dragon Extract', null, 'tool'], ['!galaxy', 'Unlock Galaxy Garoku', null, 'tool'], ['!clash', 'Test a Clash', null, 'tool'], ['!orb', 'Summon Rift Orb', 'Admin only. Makes one fall right now so you can try it in Practice', 'tool'], ['!reset', 'Reset Dummies', null, 'tool'], ['!style', 'Fighting Style', null, 'tool'],
  ]],
  ['Updates', 'What changed lately', 'log'],
];
const LOG = [['New fighter: Rusty Hook', 'An old fisherman with a beard, a sou\'wester hat and a big rusty fishing hook on a chain for a right hand, free for everyone. Cast Off hooks someone and yanks them in for an uppercut, Reel Spin swings the hook round him and drags everyone with it, Anchor Drop brings a ship\'s anchor down on them, and Big Catch lands them like a fish, over his head and down twice. Fill his bar and press G: a storm rolls in, the floor turns to sea, and he hauls the Old Anchor up out of the deep. Awakened he gets Chain Storm, Anchor Fall, Maelhook and Last Haul. He has three finishers of his own too.'],
  ['New fighter: Wildstone', 'A fighter made of rock with moss and vines growing on him, free for everyone. Fault Line runs a line of stone spikes across the floor, Vine Lash grabs people with vines and slams them about, Boulder Toss tears a rock out of the ground and throws it, and Stone Jaws bites them between two walls of rock. Fill his bar and press G: the arena turns into a forest and Old Grove, a giant of stone, climbs out of the ground behind him, with four new attacks'], ['New fighter: Water Spirit', 'He is made of water and free for everyone. Riptide carries people off on a wave, Cascade jumps up and slams them down with water, Bubble Prison traps them and pops it, and Deep Rise comes up from under their feet. Fill his bar and press G and a giant made of sea stands up behind him, with four new attacks'], ['The rift orb', 'Every now and then a huge orb falls out of the sky and hits the square. Hold E next to it for 10 seconds while everyone tries to stop you, and you become Riftbound until you are knocked out, or for 3 minutes. Riftbound has a new look, a much bigger awakening and four new awakened attacks'], ['Ember Core: Overheat', 'New fire gloves. His awakening is now a full cutscene: he loses it, his gloves catch fire, and one clap sends a wall of fire across half the arena. Two new finishers: Sky Furnace and Furnace Grip. All four awakened attacks are bigger and hit harder. Gale Fist: his awakening ends in one giant punch that rips a trench across the arena, and all four awakened attacks are cutscenes now and hit much harder. Getting hit stuns you a little longer, hits that land at the same moment no longer trade, a hit counter shows your combos, and you cannot swap fighters in the middle of a fight'], ['Ember Core', 'A new fighter made of fire. Four burning moves, an Overheat awakening, an arm cannon, a Sun Drop that cracks the floor into lava, a Meteor Dive, and his own finisher'], ['Monster Garoku', 'A second fighter. Open Fighters at the top to switch. He has his own punches, four moves, an awakening with four stronger ones, and his own finishers'], ['Wall finishers', 'Playing Monster Garoku, finish someone with a punch while there is a tree, a post or a wall right behind them'], ['Last Breath and Dragon Extract', 'Two new awakened attacks. Last Breath is on 4. Dragon Extract is on 5: awaken three times and the third one lets you use it'], ['Sky Drop pick-up', 'Sky Drop works on someone lying on the ground now. You grab them, haul them up and take them into the sky'], ['Feeding Time', 'Land Dragon Sling on two or more people who are nearly out, and the dragon comes up through the floor for all of them'], ['Move finishers', 'Moves 1 to 4 have their own finishers now. Use one on someone who is nearly out. They are in finisher practice too'], ['Faster Ghost Kick', 'A longer, faster run with a second burst halfway'], ['Finisher practice', 'Press P while you are alone. The dummies stay one hit from out, and you pick which finisher to land'], ['Finishers', 'Knock someone out with a punch and it turns into a finisher. Each punch has its own, plus the uppercut, the slam and the dash'], ['Reworked moves', 'Ghost Kick is a real sprint into a flying kick, Dragon Sling is a spinning slam that hits everyone under it, and Sky Drop fights in the air'], ['Online', 'Server 1 is live. You join by yourself and fight real players'], ['Awakening', 'Hit people to fill the bar under your name, then press G. New dragon entrance, and three new attacks while it lasts'], ['New moves', 'Fang Flurry, Ghost Kick and Sky Drop. Dragon Sling moved to 3'], ['Menus', 'New top bar, settings, stats, cosmetics, gifts, season and player list'], ['Emotes', '14 emotes and an 8-slot wheel'], ['Ragdolls', 'Knockdowns go limp, with blood and fight marks'], ['Fair fights', 'Dash can no longer loop a combo'], ['Stamina', 'Dashing and sprinting use stamina'], ['Sound', 'Every hit, dash and slam has its own sound']];
const STATS = [['kos', 'KOs'], ['best', 'Best KO streak'], ['dmg', 'Damage dealt'], ['hits', 'Hits landed'], ['uppercuts', 'Uppercuts'], ['slams', 'Slam downs'], ['slings', 'Dragon Slings'], ['moves', 'Moves used'], ['awakens', 'Awakenings'], ['dashHits', 'Dash hits'], ['clashes', 'Clashes'], ['clashWins', 'Clashes won']];
// what 1 to 4 do, for whoever you're playing
const HOW = { 'Ghost Kick': 'run into someone, then press again while they fly', 'Dragon Sling': 'spin up, slam down', 'Sky Drop': 'works on people on the floor', 'Skull Dive': 'three in a row: press again the moment you land. Also on people on the floor', 'Grave Toss': 'run into someone to slam them twice. Also picks people up off the floor', 'Heel Drop': 'kick them up, heel them down', 'Blood Lash': 'catches people far away' };
const need = (i) => i.kos ? num(i.kos) + ' KOs' : i.tier ? 'Season tier ' + i.tier : i.roll ? 'Every 10 KOs' : i.how || 'Free';

export function createUI({ save, renderer, parts, hooks }) {
  const root = document.getElementById('menus'), thumbs = new Thumbs(renderer, parts), S = save.set;
  const pic = (id) => {
    const i = byId[id];
    if (i && i.kind === 'Aura') { const o = el('span', 'orb'); o.style.setProperty('--c', hex(i.c)); o.style.setProperty('--e', hex(i.core)); return o; }
    if (i && i.kind === 'Title') return el('span', 'tpic', i.name);
    return i ? thumbs.into(id) : el('span', 'tpic', '?');
  };
  let open = null, find = '', wearTab = 'Accessory', seasonTab = 'rewards', slotEdit = -1;
  const folded = {};

  // ---------- top bar ----------
  const bar = el('nav', 'topbar'), buttons = {}; bar.setAttribute('aria-label', 'Game menu');
  const home = el('a', 'tb'); home.href = '/home.html'; home.target = '_top'; home.title = 'Leave to Nova'; home.setAttribute('aria-label', 'Leave to Nova'); home.append(icon('home'));
  const tray = el('div', 'tray'); bar.append(home, tray);
  for (const [id, label] of [['fighters', 'Fighters'], ['controls', 'Controls'], ['settings', 'Settings'], ['emotes', 'Emotes (B)'], ['wear', 'Cosmetics'], ['stats', 'Character stats'], ['gifts', 'Gifts'], ['season', SEASON.name]]) {
    const b = btn('tb', label, () => toggle(id), icon(id)); b.title = label; b.setAttribute('aria-expanded', 'false'); buttons[id] = b; tray.append(b);
  }
  const dot = el('i', 'dot'); dot.hidden = true; buttons.gifts.append(dot);
  const fold = btn('tb fold', 'Hide menu buttons', () => { const off = bar.classList.toggle('folded'); fold.setAttribute('aria-label', off ? 'Show menu buttons' : 'Hide menu buttons'); if (off) close(); }, icon('arrow')); bar.append(fold);
  const layer = el('div', 'layer'), toasts = el('div', 'toasts'), people = el('section', 'people'), fps = el('div', 'fps');
  toasts.setAttribute('role', 'status'); people.setAttribute('aria-label', 'Players'); root.append(bar, layer, people, toasts, fps);

  function toggle(id) { if (open === id) close(); else show(id); }
  function close() {
    if (!open) return;
    buttons[open].setAttribute('aria-expanded', 'false'); open = null; slotEdit = -1; layer.replaceChildren(); layer.className = 'layer'; hooks.menu(false);
  }
  function show(id) {
    const was = open; if (was) buttons[was].setAttribute('aria-expanded', 'false');
    open = id; buttons[id].setAttribute('aria-expanded', 'true'); layer.className = 'layer is-' + id;
    if (was !== id) { slotEdit = -1; gift.item = gift.to = null; hooks.menu(true); }
    layer.replaceChildren(VIEWS[id]());
    const drop = layer.querySelector('.drop'); if (drop) { const r = buttons[id].getBoundingClientRect(); drop.style.left = Math.max(8, Math.min(innerWidth - drop.offsetWidth - 8, r.left)) + 'px'; }
  }
  // draw the open menu again without losing your place
  function redraw() {
    if (!open) return;
    const s = layer.querySelector('.scroll'), y = s ? s.scrollTop : 0, x = s ? s.scrollLeft : 0; show(open);
    const n = layer.querySelector('.scroll'); if (n) { n.scrollTop = y; n.scrollLeft = x; }
  }

  const VIEWS = {
    fighters() {
      const d = el('div', 'drop');
      for (const F of Object.values(FIGHTERS)) {
        if (F.admin && !(hooks.admin && hooks.admin())) continue;      // admin-only fighters stay hidden from everyone else
        const im = el('img'), on = save.who === F.id; im.src = F.img; im.alt = '';
        const b = btn('row fighter ' + F.id + (on ? ' on' : ''), F.name + (on ? ', selected' : ', switch to this fighter'), () => { if (on || hooks.fighter(F.id)) close(); }, im, el('span', '', F.name), el('em', '', on ? 'Playing' : F.admin ? 'Admin' : 'Switch')); b.setAttribute('aria-pressed', String(on)); d.append(b);
      }
      d.append(el('div', 'row soon', icon('lock'), el('span', '', 'More fighters soon'))); return d;
    },
    controls() { const s = el('div', 'scroll'), L = [...CONTROLS]; L.splice(L.findIndex((c) => c[0] === 'G'), 0, ...KITS[save.who][0].map((m, i) => [String(i + 1), m.name + (HOW[m.name] ? ' (' + HOW[m.name] + ')' : '')])); for (const [k, t] of L) s.append(el('div', 'row keys', el('kbd', '', k), el('span', '', t))); return el('div', 'drop wide', s); },
    settings: settingsView, emotes: wheelView, wear: wearView, stats: statsView, gifts: giftView, season: seasonView,
  };

  // in the game Settings drops down under its button; from the main menu it opens as a card in the middle
  function settingsView() { return document.body.classList.contains('lobby') ? settingsCard() : settingsList(); }
  // ---------- settings: the drop-down list under the Settings button. Groups fold open and shut with [+] and [-],
  // red and green squares for on and off, - and + for numbers and choices. Hover a row to see what it does ----------
  function settingsList() {
    const s = el('div', 'scroll'); s.style.maxHeight = S.menu * 34 + 'px';
    const q = el('input', 'search'); q.type = 'text'; q.placeholder = 'Search'; q.setAttribute('aria-label', 'Search settings'); q.value = find; q.spellcheck = false;
    q.addEventListener('input', () => { find = q.value; fill(); });
    const mine = (i) => i[0] !== '!orb' || (hooks.admin && hooks.admin());
    function fill() {
      const rows = [], f = find.trim().toLowerCase(), y = s.scrollTop;
      if (!f) {
        rows.push(btn('row act bad', 'Reset Settings', () => { const keep = S.menu; Object.assign(S, DEFAULTS); S.menu = keep; save.soon(); for (const k in DEFAULTS) hooks.setting(k); redraw(); toast('Settings reset'); }));
        rows.push(btn('row act', folded.log ? 'Hide Update Log' : 'Update Log', () => { folded.log = !folded.log; fill(); }));
        if (folded.log) for (const [a, b] of LOG) rows.push(el('div', 'row log', el('b', '', a), el('span', '', b)));
      }
      for (const [g, , items] of SETTINGS) {
        if (!Array.isArray(items)) continue;
        const hit = items.filter((i) => mine(i) && (!f || (i[1] + ' ' + (i[2] || '') + ' ' + g).toLowerCase().includes(f))); if (!hit.length) continue;
        const shut = f ? false : folded[g] !== undefined ? folded[g] : g !== 'Graphics' && g !== 'Gameplay' && g !== 'Training';
        const h = btn('row group', g, () => { folded[g] = !shut; fill(); }, el('span', '', (shut ? '[+] ' : '[-] ') + g)); h.setAttribute('aria-expanded', String(!shut)); rows.push(h);
        if (!shut) for (const i of hit) rows.push(listRow(i, fill));
      }
      if (!rows.length) rows.push(el('div', 'row', 'Nothing matches'));
      s.replaceChildren(...rows); s.scrollTop = y;
    }
    fill(); return el('div', 'drop set', q, s);
  }
  function listRow([k, label, about, kind], fill) {
    const tip = (r) => { if (about) r.title = about; return r; };
    if (kind === 'tool') {
      const tool = k.slice(1), st = hooks.tool(tool, true), b = btn('row act', label, () => { hooks.tool(tool); fill(); }, el('i', st === true ? 'sq on' : st === false ? 'sq' : 'sq none'), el('span', '', typeof st === 'string' ? label + ': ' + st : label));
      if (typeof st === 'boolean') { b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(st)); } return tip(b);
    }
    const put = (v) => { S[k] = v; save.soon(); hooks.setting(k); if (k === 'menu') redraw(); else fill(); };
    const pm = (text, go) => el('div', 'row num', el('i', 'sq none'), el('span', '', text), btn('pm', 'Lower ' + label, () => go(-1), '-'), btn('pm', 'Raise ' + label, () => go(1), '+'));
    if (Array.isArray(kind)) {
      const [min, max, step, unit] = kind, v = S[k], go = (d) => put(Math.round(Math.max(min, Math.min(max, v + d * step)) * 100) / 100);
      const show = unit === '%' ? Math.round(v * (max <= 1 ? 100 : 1)) + '%' : unit === 'x' ? v.toFixed(1) + 'x' : step < 1 ? v.toFixed(1) : String(v);
      return tip(pm(label + ': ' + show, go));
    }
    if (kind && typeof kind === 'object') {
      const names = Object.keys(kind), vals = Object.values(kind), now = k === '@quality' ? (S.potato ? 'potato' : S.fast ? 'low' : 'high') : S[k], at = Math.max(0, vals.indexOf(now));
      const go = (d) => { const v = vals[Math.max(0, Math.min(vals.length - 1, at + d))]; if (k === '@quality') { S.fast = v !== 'high'; S.potato = v === 'potato'; save.soon(); hooks.setting('fast'); fill(); } else put(v); };
      return tip(pm(label + ': ' + names[at], go));
    }
    const b = btn('row act', label, () => put(!S[k]), el('i', S[k] ? 'sq on' : 'sq'), el('span', '', label)); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(S[k])); return tip(b);
  }

  // ---------- settings from the main menu: a card in the middle of the screen. A search box at the top, sections that fold open,
  // switches for on and off, arrows for numbers and choices, and Reset and What's New along the bottom. Hover a row to see what it does ----------
  function settingsCard() {
    const s = el('div', 'scroll sp-list'); s.style.maxHeight = S.menu * 40 + 'px';
    const q = el('input', 'sp-find'); q.type = 'text'; q.placeholder = 'Search settings'; q.setAttribute('aria-label', 'Search settings'); q.value = find; q.spellcheck = false;
    q.addEventListener('input', () => { find = q.value; fill(); });
    const mine = (i) => i[0] !== '!orb' || (hooks.admin && hooks.admin());
    const news = btn('', folded.log ? 'Hide what\'s new' : 'What\'s new', () => { folded.log = !folded.log; news.textContent = folded.log ? 'Hide what\'s new' : 'What\'s new'; fill(); if (folded.log) s.scrollTop = 0; });
    const foot = el('div', 'sp-foot', btn('bad', 'Reset settings', () => { const keep = S.menu; Object.assign(S, DEFAULTS); S.menu = keep; save.soon(); for (const k in DEFAULTS) hooks.setting(k); redraw(); toast('Settings reset'); }), news);
    function fill() {
      const rows = [], f = find.trim().toLowerCase(), y = s.scrollTop;
      if (!f && folded.log) { rows.push(el('div', 'sp-group static', el('span', '', 'What\'s new'))); for (const [a, b] of LOG) rows.push(el('div', 'sp-log', el('b', '', a), el('span', '', b))); }
      for (const [g, , items] of SETTINGS) {
        if (!Array.isArray(items)) continue;
        const hit = items.filter((i) => mine(i) && (!f || (i[1] + ' ' + (i[2] || '') + ' ' + g).toLowerCase().includes(f))); if (!hit.length) continue;
        const shut = f ? false : folded[g] !== undefined ? folded[g] : g !== 'Graphics' && g !== 'Gameplay' && g !== 'Training';
        const h = btn('sp-group', g, () => { folded[g] = !shut; fill(); }, el('i'), el('span', '', g), el('em', '', String(hit.length))); h.setAttribute('aria-expanded', String(!shut)); rows.push(h);
        if (!shut) for (const i of hit) rows.push(cardRow(i, fill));
      }
      if (!rows.length) rows.push(el('div', 'sp-none', 'Nothing matches'));
      s.replaceChildren(...rows); s.scrollTop = y;
    }
    fill(); return el('div', 'drop set sp', el('div', 'sp-head', el('b', '', 'Settings'), q), s, foot);
  }
  function cardRow([k, label, about, kind], fill) {
    const tip = (r) => { if (about) r.title = about; return r; }, sw = () => el('i', 'sp-sw');
    const flip = (on, fn) => { const b = btn('sp-row', label, fn, el('span', '', label), sw()); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(!!on)); return tip(b); };
    const step = (text, go) => tip(el('div', 'sp-row', el('span', '', label), el('div', 'sp-step', btn('', 'Lower ' + label, () => go(-1), '\u2039'), el('output', '', text), btn('', 'Raise ' + label, () => go(1), '\u203a'))));
    if (kind === 'tool') {
      const tool = k.slice(1), st = hooks.tool(tool, true);
      if (typeof st === 'boolean') return flip(st, () => { hooks.tool(tool); fill(); });
      return tip(el('div', 'sp-row', el('span', '', label), btn('sp-go', label, () => { hooks.tool(tool); fill(); }, typeof st === 'string' ? st : 'Go')));
    }
    const put = (v) => { S[k] = v; save.soon(); hooks.setting(k); if (k === 'menu') redraw(); else fill(); };
    if (Array.isArray(kind)) {
      const [min, max, stp, unit] = kind, v = S[k], go = (d) => put(Math.round(Math.max(min, Math.min(max, v + d * stp)) * 100) / 100);
      return step(unit === '%' ? Math.round(v * (max <= 1 ? 100 : 1)) + '%' : unit === 'x' ? v.toFixed(1) + 'x' : stp < 1 ? v.toFixed(1) : String(v), go);
    }
    if (kind && typeof kind === 'object') {
      const names = Object.keys(kind), vals = Object.values(kind), now = k === '@quality' ? (S.potato ? 'potato' : S.fast ? 'low' : 'high') : S[k], at = Math.max(0, vals.indexOf(now));
      const go = (d) => { const v = vals[(at + d + vals.length) % vals.length]; if (k === '@quality') { S.fast = v !== 'high'; S.potato = v === 'potato'; save.soon(); hooks.setting('fast'); fill(); } else put(v); };
      return step(names[at], go);
    }
    return flip(S[k], () => put(!S[k]));
  }

  // ---------- emote wheel ----------
  function wheelView() {
    const w = el('div', 'wheelwrap'), left = EMOTES.some((e) => e.roll && !save.has(e.id)), ring = el('div', 'wheel');
    ring.append(el('div', 'whead', el('h2', '', left ? 'New emote: ' : 'Emotes', left ? el('b', '', save.nextEmote + (save.nextEmote === 1 ? ' KO' : ' KOs')) : null), el('p', '', slotEdit < 0 ? 'Hold or right-click an emote to change it' : 'Pick an emote for slot ' + (slotEdit + 1))));
    save.wheel.forEach((id, i) => {
      const a = i / 8 * Math.PI * 2 - Math.PI / 2, e = id && byId[id]; let t = 0, held = false;
      const b = btn('spoke' + (slotEdit === i ? ' edit' : '') + (e ? '' : ' empty'), (e ? e.name : 'Empty slot') + ', slot ' + (i + 1), () => {
        if (held) { held = false; return; }
        if (!e || slotEdit >= 0) { slotEdit = slotEdit === i ? -1 : i; redraw(); return; }
        if (hooks.emote(id)) close();
      }, e ? pic(id) : el('span', 'plus', '+'), el('strong', '', e ? e.name : 'Empty'), e && e.ko ? el('small', '', 'KO emote') : null);
      const edit = () => { held = true; slotEdit = i; redraw(); };
      b.addEventListener('pointerdown', (ev) => { if (ev.button === 0) t = setTimeout(edit, 420); });
      for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => clearTimeout(t));
      b.addEventListener('contextmenu', (ev) => { ev.preventDefault(); slotEdit = i; redraw(); });
      b.style.left = 50 + Math.cos(a) * 39 + '%'; b.style.top = 50 + Math.sin(a) * 39 + '%'; ring.append(b);
    });
    w.append(ring);
    if (slotEdit >= 0) {
      const s = el('div', 'scroll grid3');
      for (const e of [...EMOTES].sort((x, y) => save.has(y.id) - save.has(x.id))) {
        const ok = save.has(e.id);
        s.append(btn('card' + (ok ? '' : ' locked') + (save.wheel[slotEdit] === e.id ? ' on' : ''), e.name + (ok ? '' : ', locked: ' + need(e)), () => {
          if (!ok) { toast(e.name + ': ' + need(e)); return; }
          const was = save.wheel.indexOf(e.id); if (was >= 0) save.wheel[was] = save.wheel[slotEdit];      // already on the wheel: swap places
          save.wheel[slotEdit] = e.id; save.soon(); slotEdit = -1; redraw();
        }, pic(e.id), el('strong', '', e.name), el('small', ok ? 'good' : 'bad', ok ? (e.ko ? 'KO emote' : 'Unlocked') : need(e))));
      }
      w.append(el('div', 'plist', s, el('div', 'foot', btn('flat', 'Empty this slot', () => { save.wheel[slotEdit] = null; save.soon(); slotEdit = -1; redraw(); }), btn('flat', 'Done', () => { slotEdit = -1; redraw(); }))));
      w.classList.add('editing');
    }
    return w;
  }

  // ---------- cosmetics ----------
  function tabs(list, now, pick) {
    const t = el('div', 'tabs'); t.setAttribute('role', 'tablist');
    for (const [id, name] of list) { const b = btn('tab' + (id === now ? ' on' : ''), name, () => pick(id)); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(id === now)); t.append(b); }
    return t;
  }
  function wearView() {
    const w = el('div', 'panel wear'), s = el('div', 'scroll grid3');
    w.append(tabs([['Accessory', 'Accessories'], ['Aura', 'Auras'], ['Title', 'Titles']], wearTab, (t) => { wearTab = t; show('wear'); }));
    for (const i of { Accessory: GEAR, Aura: AURAS, Title: TITLES }[wearTab]) {
      const ok = save.has(i.id), on = wearTab === 'Accessory' ? save.gear[i.slot] === i.id : wearTab === 'Aura' ? save.aura === i.id : save.title === i.id;
      s.append(btn('card' + (ok ? '' : ' locked') + (on ? ' on' : ''), i.name + (ok ? (on ? ', equipped' : '') : ', locked: ' + need(i)), () => {
        if (!ok) { toast(i.name + ': ' + need(i)); return; }
        if (wearTab === 'Accessory') { if (on) delete save.gear[i.slot]; else save.gear[i.slot] = i.id; } else if (wearTab === 'Aura') save.aura = i.id; else save.title = i.id;
        save.soon(); hooks.look(); redraw();
      }, pic(i.id), el('strong', '', i.name), el('small', ok ? (on ? 'on' : 'good') : 'bad', ok ? (on ? 'Equipped' : 'Unlocked') : need(i))));
    }
    w.append(s, el('div', 'foot', el('span', '', num(save.kos) + (save.kos === 1 ? ' KO' : ' KOs')), btn('flat', 'Unequip all', () => { save.gear = {}; save.aura = 'a_violet'; save.title = 't_rookie'; save.soon(); hooks.look(); redraw(); })));
    return w;
  }

  // ---------- stats ----------
  function statsView() {
    const w = el('div', 'statsw', el('h2', '', 'Character Stats'));
    for (const F of Object.values(FIGHTERS)) { if (F.admin && !(hooks.admin && hooks.admin())) continue; const s = save.chars[F.id], im = el('img'), key = 'st_' + F.id, shut = folded[key] === undefined ? save.who !== F.id : folded[key]; im.src = F.img; im.alt = '';
    const row = btn('srow ' + F.id, F.name + ' stats', () => { folded[key] = !shut; redraw(); }, im, el('strong', '', F.name), el('em', '', num(s.kos) + (s.kos === 1 ? ' KO' : ' KOs'))); row.setAttribute('aria-expanded', String(!shut)); w.append(row);
    if (!shut) {
      const h = Math.floor(s.time / 3600), m = Math.floor(s.time % 3600 / 60), g = el('dl', 'sgrid'), put = (n, v) => g.append(el('div', '', el('dt', '', n), el('dd', '', v)));
      for (const [k, n] of STATS) if (k !== 'slings' || F.id === 'dragon') put(n, num(s[k]));
      put('Time played', (h ? h + 'h ' : '') + m + 'm'); put('Damage per KO', s.kos ? num(s.dmg / s.kos) : '-'); w.append(g);
    } }
    w.append(el('div', 'srow locked', icon('lock'), el('strong', '', 'Next fighter'), el('em', '', '--'))); return w;
  }

  // ---------- gifts ----------
  const gift = { item: null, to: null, note: 0, left: null, waiting: [], users: [], after: undefined, pages: 0, id: '', asked: false, err: '' };
  let ctl = null;
  async function control(data, action = 'battlegroundGift') {
    const c = await (ctl = ctl || import('/src/control-client.js').then((m) => m.control));
    try { return await c(action, data); } catch (e) { if (/unknown action|need to be published/i.test(e.message)) throw Error('Gifts turn on after the next Nova update.'); throw e; }
  }
  async function inbox(quiet) {
    try { const r = await control({ op: 'inbox' }); gift.waiting = (r.gifts || []).filter((g) => byId[g.item]); gift.left = r.left; gift.err = ''; } catch (e) { gift.err = e.message; }
    dot.hidden = !gift.waiting.length;
    if (gift.waiting.length && quiet) toast('You have ' + gift.waiting.length + (gift.waiting.length === 1 ? ' gift' : ' gifts') + ' waiting');
    if (open === 'gifts' && !gift.item) redraw();
  }
  function giftView() {
    const w = el('div', 'panel gift'); if (gift.item) return sendView(w);
    const s = el('div', 'scroll grid3');
    for (const g of gift.waiting) s.append(btn('card wait', 'Open gift from ' + g.fromName, async (e, b) => {
      b.disabled = true;
      try { const r = await control({ op: 'claim', id: g.id }); gift.waiting = gift.waiting.filter((x) => x !== g); if (!save.give(r.item, 'From ' + g.fromName)) toast('You already had ' + byId[r.item].name); } catch (x) { toast(x.message); }
      dot.hidden = !gift.waiting.length; if (open === 'gifts') redraw();
    }, icon('gifts'), el('strong', '', 'From ' + g.fromName), el('small', 'on', g.note || 'Open it')));
    for (const i of ALL.filter((x) => giftable(x.id)).sort((a, b) => save.has(b.id) - save.has(a.id))) {
      const ok = save.has(i.id);
      s.append(btn('card' + (ok ? '' : ' locked'), 'Gift ' + i.name + (ok ? '' : ', unlock it first'), () => {
        if (!ok) { toast('Unlock ' + i.name + ' first, then you can gift it'); return; }
        gift.item = i; gift.to = null; gift.id = crypto.randomUUID(); show('gifts');
      }, pic(i.id), el('strong', '', i.name), el('small', ok ? 'good' : 'bad', ok ? 'Free' : need(i))));
    }
    w.append(el('h2', '', 'Select something to gift'), s, el('div', 'foot', el('span', gift.err ? 'bad' : '', gift.err || (gift.left == null ? 'Checking your gifts…' : gift.left + (gift.left === 1 ? ' gift' : ' gifts') + ' left to send today'))));
    if (!gift.asked) { gift.asked = true; inbox(); }
    return w;
  }
  function sendView(w) {
    const form = el('div', 'sendform'), msg = el('p', 'msg'), list = el('div', 'found'), who = el('p', 'who2', gift.to ? 'To ' + gift.to.name : 'Choose who gets it'), q = el('input', 'search'); msg.setAttribute('role', 'alert');
    q.type = 'text'; q.placeholder = 'Find a Nova player'; q.setAttribute('aria-label', 'Find a Nova player');
    let run = 0, wait = 0;
    const search = async () => {
      const mine = ++run, f = q.value.trim().toLowerCase(), hits = () => gift.users.filter((u) => String(u.name).toLowerCase().includes(f)).slice(0, 5);
      list.replaceChildren(); msg.textContent = ''; if (f.length < 2) return;
      try {
        // the player list comes in pages; keep loading until someone matches
        while (!hits().length && gift.after !== null && gift.pages < 40) {
          const r = await control(gift.after ? { after: gift.after } : {}, 'chatDirectory'); if (mine !== run) return;
          for (const u of r.users || []) if (!gift.users.some((x) => x.uid === u.uid)) gift.users.push({ uid: u.uid, name: u.name });
          gift.after = r.next || null; gift.pages++;
        }
      } catch (e) { if (mine === run) msg.textContent = e.message; return; }
      const h = hits(); list.replaceChildren(...(h.length ? h.map((u) => btn('person', u.name, () => { gift.to = u; who.textContent = 'To ' + u.name; list.replaceChildren(); q.value = ''; })) : [el('p', 'msg', 'No player found')]));
    };
    q.addEventListener('input', () => { clearTimeout(wait); wait = setTimeout(search, 250); });
    const notes = el('div', 'notes');
    GIFT_NOTES.forEach((n, i) => { const b = btn('note' + (gift.note === i ? ' on' : ''), n, () => { gift.note = i; for (const x of notes.children) { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); } }); b.setAttribute('aria-pressed', String(gift.note === i)); notes.append(b); });
    const send = btn('go', 'Send gift', async () => {
      if (!gift.to) { msg.textContent = 'Choose a player first.'; return; }
      const { item, to } = gift; send.disabled = true; msg.textContent = ''; send.textContent = 'Sending…';
      try { const r = await control({ op: 'send', to: to.uid, item: item.id, note: gift.note, requestId: gift.id }); gift.left = r.left; toast('Sent ' + item.name + ' to ' + to.name); gift.item = null; if (open === 'gifts') show('gifts'); } catch (e) { msg.textContent = e.message; send.disabled = false; send.textContent = 'Send gift'; }
    });
    form.append(q, list, who, notes, msg);
    w.append(el('h2', '', 'Gift ' + gift.item.name), el('div', 'send', el('div', 'sendpic', pic(gift.item.id), el('small', '', gift.item.kind)), form), el('div', 'foot', btn('flat', 'Back', () => { gift.item = null; show('gifts'); }), send)); return w;
  }

  // ---------- season ----------
  function seasonView() {
    const w = el('div', 'panel season'), t = save.tier, max = t >= SEASON.tiers, xp = Math.floor(max ? SEASON.xp : save.xp - t * SEASON.xp), bar2 = el('i'); bar2.style.width = xp / SEASON.xp * 100 + '%';
    w.append(tabs([['rewards', 'Rewards'], ['challenges', 'Challenges']], seasonTab, (x) => { seasonTab = x; show('season'); }), el('h2', '', SEASON.name),
      el('div', 'shead', el('div', 'tier', el('span', '', 'Tier'), el('b', '', String(t))), el('div', 'sxp', el('p', '', el('b', '', num(xp)), ' / ' + SEASON.xp + ' XP'), el('div', 'xbar', bar2)), el('em', '', max ? 'Complete' : 'Free for everyone')));
    if (seasonTab === 'rewards') {
      const s = el('div', 'scroll track');
      for (let i = 1; i <= SEASON.tiers; i++) { const r = tierItems[i], got = t >= i; s.append(el('div', 'tcard' + (got ? ' got' : '') + (i === SEASON.tiers ? ' top' : ''), el('span', 'n', String(i)), el('span', 'k', r.kind), pic(r.id), el('strong', '', r.name), el('small', got ? 'good' : 'bad', got ? 'Unlocked' : 'Tier ' + i))); }
      s.addEventListener('wheel', (e) => { if (e.deltaY) { s.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false }); w.append(s); return w;
    }
    const s = el('div', 'scroll chal'), line = ([, text, , goal, x], n, done) => { const f = el('i'); f.style.width = Math.min(1, (done ? goal : n) / goal) * 100 + '%'; s.append(el('div', 'crow' + (done ? ' got' : ''), el('span', '', text), el('div', 'xbar', f), el('small', '', num(Math.min(goal, done ? goal : n)) + ' / ' + num(goal)), el('em', '', done ? 'Done' : '+' + x + ' XP'))); };
    save.check(); s.append(el('h3', '', 'Today')); for (const c of dailySet(save.day.d)) line(c, save.day.n[c[2]] || 0, save.day.done[c[0]]);
    s.append(el('h3', '', 'This season')); for (const c of SEASONAL) line(c, save.total(c[2]), save.done[c[0]]);
    w.append(s); return w;
  }

  // ---------- player list and messages ----------
  function drawPeople() {
    people.hidden = !S.players; if (people.hidden) return;
    people.replaceChildren(el('header', '', btn('px', 'Hide player list', () => setPeople(false), icon('x')), el('span', '', hooks.where ? hooks.where() : 'People'), el('span', '', 'KOs'), el('span', '', 'Total KOs')));
    for (const r of hooks.players().slice(0, 15)) people.append(el('div', 'prow' + (r.me ? ' me' : ''), el('span', '', r.name, r.title ? el('small', '', r.title) : null), el('b', '', num(r.kos)), el('b', '', r.total == null ? '-' : num(r.total))));
  }
  function setPeople(on) { S.players = on; save.soon(); drawPeople(); if (open === 'settings') redraw(); }
  function toast(text, sub, id) {
    while (toasts.children.length > 2) toasts.firstChild.remove();
    const t = el('div', 'toast' + (id ? ' big' : ''), id ? pic(id) : null, el('div', '', el('strong', '', text), sub ? el('small', '', sub) : null)); toasts.append(t);
    setTimeout(() => t.classList.add('bye'), id ? 3600 : 2300); setTimeout(() => t.remove(), id ? 4000 : 2700);
  }
  save.on = (what, a, b) => { if (what === 'item') toast(a.name, 'New ' + a.kind.toLowerCase() + ' · ' + b, a.id); else toast(a, '+' + b + ' XP'); };

  root.addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && open) { if (slotEdit >= 0) { slotEdit = -1; redraw(); } else close(); return; }
    if (e.target.tagName === 'INPUT' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === 'b') toggle('emotes');
    if (e.key === 'Tab' && !open) { e.preventDefault(); setPeople(!S.players); }        // with a menu open, Tab moves between its buttons
  });
  let rt = 0; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (open && document.activeElement.tagName !== 'INPUT') redraw(); }, 120); });
  drawPeople(); setTimeout(() => { gift.asked = true; inbox(true); }, 7000);
  return { toast, close, show, redraw, drawPeople, get open() { return open; }, fps(n) { const t = S.fps ? n + ' FPS' : ''; if (fps.textContent !== t) fps.textContent = t; } };
}
