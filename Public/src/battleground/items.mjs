// Everything you can unlock in Nova BattleGround. Data only: the game, the menus and Nova's gift server all read this list.
// free = everyone has it. kos = total KOs needed. tier = season tier. roll = comes from the "new emote every 10 KOs" reward.
// stat = [stat name, amount] for titles.
export const EMOTES = [
  { id: 'e_wave', name: 'Wave', free: 1 },
  { id: 'e_bow', name: 'Bow', free: 1 },
  { id: 'e_flex', name: 'Flex', free: 1 },
  { id: 'e_sit', name: 'Take a Seat', free: 1 },
  { id: 'e_come', name: 'Come On', roll: 1 },
  { id: 'e_clap', name: 'Slow Clap', roll: 1 },
  { id: 'e_laugh', name: 'Too Funny', roll: 1 },
  { id: 'e_push', name: 'Push-ups', roll: 1 },
  { id: 'e_step', name: 'Side Step', roll: 1 },
  { id: 'e_mill', name: 'Big Windmill', roll: 1 },
  { id: 'e_float', name: 'Meditate', tier: 4 },
  { id: 'e_bounce', name: 'Bounce', tier: 1 },
  { id: 'e_dust', name: 'Dust Off', roll: 1, ko: 1 },
  { id: 'e_fist', name: 'Last One Standing', tier: 8, ko: 1 },
];
export const GEAR = [
  { id: 'g_band', name: 'Headband', slot: 'head', kos: 3 },
  { id: 'g_wraps', name: 'Hand Wraps', slot: 'hands', kos: 10 },
  { id: 'g_sash', name: 'Waist Sash', slot: 'waist', kos: 20 },
  { id: 'g_shades', name: 'Shades', slot: 'face', tier: 2 },
  { id: 'g_scarf', name: 'Long Scarf', slot: 'neck', kos: 45 },
  { id: 'g_gloves', name: 'Power Gloves', slot: 'hands', tier: 6 },
  { id: 'g_belt', name: 'Champion Belt', slot: 'waist', kos: 80 },
  { id: 'g_cape', name: 'Half Cape', slot: 'back', kos: 130 },
  { id: 'g_horns', name: 'Dragon Horns', slot: 'head', tier: 10 },
];
export const AURAS = [
  { id: 'a_violet', name: 'Dragon Violet', free: 1, c: 0x8f5cff, eye: 0xd8c8ff, fist: 0x8a4dff, core: 0xe9dcff },
  { id: 'a_frost', name: 'Frost', kos: 15, c: 0x3fb4ff, eye: 0xc8ecff, fist: 0x2f9dff, core: 0xdcf3ff },
  { id: 'a_ember', name: 'Ember', kos: 35, c: 0xff5a2a, eye: 0xffd0b8, fist: 0xff4a1a, core: 0xffd9c2 },
  { id: 'a_jade', name: 'Jade', tier: 3, c: 0x2fd98a, eye: 0xc6ffe2, fist: 0x1fc878, core: 0xd2ffe8 },
  { id: 'a_rose', name: 'Rose', kos: 70, c: 0xff4f9a, eye: 0xffd0e4, fist: 0xff3b8d, core: 0xffd8e8 },
  { id: 'a_ghost', name: 'Ghost', tier: 9, c: 0xcfd8e6, eye: 0xffffff, fist: 0xb9c6da, core: 0xffffff },
];
export const TITLES = [
  { id: 't_rookie', name: 'Rookie', free: 1 },
  { id: 't_brawl', name: 'Street Tested', stat: ['kos', 10], how: '10 KOs' },
  { id: 't_sky', name: 'Sky Breaker', stat: ['uppercuts', 25], how: '25 uppercuts' },
  { id: 't_crater', name: 'Crater Maker', stat: ['slams', 25], how: '25 slams' },
  { id: 't_sling', name: 'Slingshot', stat: ['slings', 20], how: '20 Dragon Slings' },
  { id: 't_clash', name: 'Unmoved', stat: ['clashWins', 3], how: 'Win 3 clashes' },
  { id: 't_streak', name: 'Untouchable', stat: ['best', 15], how: '15 KO streak' },
  { id: 't_s1', name: 'Season One', tier: 5 },
  { id: 't_dragon', name: 'Dragon Slayer', stat: ['kos', 150], how: '150 KOs' },
];
export const ALL = [...EMOTES.map((i) => ({ ...i, kind: 'Emote' })), ...GEAR.map((i) => ({ ...i, kind: 'Accessory' })), ...AURAS.map((i) => ({ ...i, kind: 'Aura' })), ...TITLES.map((i) => ({ ...i, kind: 'Title' }))];
export const byId = Object.fromEntries(ALL.map((i) => [i.id, i]));
// titles are earned, and free things don't need gifting
export const giftable = (id) => !!byId[id] && byId[id].kind !== 'Title' && !byId[id].free;
export const GIFT_NOTES = ['Enjoy!', 'Good fights!', 'You earned it', 'Happy birthday!', 'Rematch soon?', 'Thanks for the help!'];
export const GIFTS_PER_DAY = 5;
export const SEASON = { name: 'Season 1', tiers: 10, xp: 200 };
export const tierItems = Object.fromEntries(ALL.filter((i) => i.tier).map((i) => [i.tier, i]));
tierItems[7] = { id: 'x_roll', name: 'Random Emote', kind: 'Emote', tier: 7 };
// [id, text, stat, amount, xp]
export const DAILY = [
  ['d_ko', 'Knock out 5 fighters', 'kos', 5, 80], ['d_up', 'Land 6 uppercuts', 'uppercuts', 6, 80], ['d_sl', 'Land 6 slam downs', 'slams', 6, 80], ['d_ds', 'Land 4 Dragon Slings', 'slings', 4, 80],
  ['d_dm', 'Deal 600 damage', 'dmg', 600, 100], ['d_hit', 'Land 60 hits', 'hits', 60, 80], ['d_da', 'Hit 8 dash attacks', 'dashHits', 8, 80], ['d_em', 'Use 3 emotes', 'emotes', 3, 40],
];
export const SEASONAL = [['s_ko', 'Knock out 50 fighters', 'kos', 50, 250], ['s_dm', 'Deal 6,000 damage', 'dmg', 6000, 250], ['s_cl', 'Win a clash', 'clashWins', 1, 200], ['s_st', 'Reach a 10 KO streak', 'best', 10, 200]];
