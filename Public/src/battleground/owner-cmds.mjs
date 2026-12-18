// What Nova's owner can do in BattleGround. The game and Nova's server both read this list.
// 'one' = done to a player (or everyone), 'world' = happens to the whole square
export const OWNER_CMDS = {
  coins: 'one', xp: 'one', item: 'one', heal: 'one', awaken: 'one',
  launch: 'one', freeze: 'one', strike: 'one', ko: 'one', bring: 'one', dance: 'one', giant: 'one', tiny: 'one', bighead: 'one', normal: 'one', kick: 'one',
  meteors: 'world', storm: 'world', fireworks: 'world', party: 'world', drop: 'world', sky: 'world', say: 'world',
};
export const SKIES = ['auto', 'day', 'sunset', 'night', 'clear', 'snow', 'rain'];
export const DROPS = ['coins', 'hearts', 'stars'];
export const GIVE_MAX = { coins: 50000, xp: 20000 };
