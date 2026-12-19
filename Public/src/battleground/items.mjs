// Everything you can unlock in Nova BattleGround. Data only: the game, the menus and Nova's gift server all read this list.
// How you get something (one of these):
//   free = everyone has it. kos = total KOs needed. lv = battle pass level. roll = comes from the "new emote every 10 KOs" reward.
//   own = only Nova's owner has it. cost = Battle Coins in the shop. stat = [stat name, amount], for titles.
// r = how rare it looks: 1 common, 2 rare, 3 epic, 4 legendary, 5 mythic. Battle Coins only come from playing. There's
// nothing here to buy with real money, and you always see what you're getting before you buy it.
// until = it leaves the shop then (and was never cheaper). Whoever bought it keeps it.
export const RARITY = [null, ['Common', '#8fa0b8'], ['Rare', '#3d9bff'], ['Epic', '#b45cff'], ['Legendary', '#ff5a3c'], ['Mythic', '#24e0c4']];
export const EMOTES = [
  { id: 'e_wave', name: 'Wave', r: 1, free: 1 },
  { id: 'e_bow', name: 'Bow', r: 1, free: 1 },
  { id: 'e_flex', name: 'Flex', r: 1, free: 1 },
  { id: 'e_sit', name: 'Take a Seat', r: 1, free: 1 },
  { id: 'e_shrug', name: 'No Idea', r: 1, free: 1 },
  { id: 'e_salute', name: 'Salute', r: 1, free: 1 },
  { id: 'e_come', name: 'Come On', r: 2, roll: 1 },
  { id: 'e_clap', name: 'Slow Clap', r: 2, roll: 1 },
  { id: 'e_laugh', name: 'Too Funny', r: 2, roll: 1 },
  { id: 'e_push', name: 'Push-ups', r: 2, roll: 1 },
  { id: 'e_step', name: 'Side Step', r: 2, roll: 1 },
  { id: 'e_mill', name: 'Big Windmill', r: 2, roll: 1 },
  { id: 'e_float', name: 'Meditate', r: 3, lv: 4 },
  { id: 'e_bounce', name: 'Bounce', r: 2, lv: 1 },
  { id: 'e_dust', name: 'Dust Off', r: 2, roll: 1, ko: 1 },
  { id: 'e_fist', name: 'Last One Standing', r: 3, lv: 8, ko: 1 },
  // little ones
  { id: 'e_palm', name: 'Not Again', r: 1, cost: 120 },
  { id: 'e_point', name: 'Point and Laugh', r: 2, cost: 250 },
  { id: 'e_cry', name: 'Waterworks', r: 2, cost: 250 },
  { id: 'e_sleep', name: 'Nap Time', r: 2, cost: 300 },
  { id: 'e_jack', name: 'Jumping Jacks', r: 1, cost: 120 },
  { id: 'e_curl', name: 'Arm Day', r: 2, cost: 300 },
  { id: 'e_chick', name: 'Headless Chicken', r: 2, cost: 350 },
  { id: 'e_zombie', name: 'Just Woke Up', r: 2, cost: 300 },
  { id: 'e_heart', name: 'Big Heart', r: 2, cost: 350 },
  { id: 'e_angel', name: 'Snow Angel', r: 2, cost: 300 },
  // tricks
  { id: 'e_flip', name: 'Backflip', r: 2, cost: 400 },
  { id: 'e_cart', name: 'Cartwheels', r: 2, cost: 400 },
  { id: 'e_hand', name: 'Handstand', r: 2, lv: 13 },
  { id: 'e_head', name: 'Head Spin', r: 3, cost: 800 },
  // dances, each with its own music
  { id: 'e_groove', name: 'Easy Groove', r: 2, lv: 11 },
  { id: 'e_twist', name: 'Corkscrew', r: 2, cost: 450 },
  { id: 'e_feet', name: 'Quick Feet', r: 3, lv: 22 },
  { id: 'e_kicks', name: 'Squat Kicks', r: 3, cost: 750 },
  { id: 'e_robot', name: 'Rusty Robot', r: 3, cost: 850 },
  { id: 'e_hoop', name: 'Hoop Master', r: 3, lv: 33 },
  { id: 'e_ballet', name: 'Petal Pirouette', r: 3, cost: 900 },
  { id: 'e_stomp', name: 'Earth Stomper', r: 3, lv: 44 },
  { id: 'e_glide', name: 'Moon Glide', r: 3, cost: 950 },
  { id: 'e_hype', name: 'Hype Up', r: 3, cost: 800 },
  { id: 'e_bigl', name: 'Hold This L', r: 3, cost: 600, ko: 1 },
  { id: 'e_zig', name: 'Ribbon Rush', r: 3, cost: 750 },
  { id: 'e_hot', name: 'Hot Feet', r: 4, cost: 1200 },
  { id: 'e_coins', name: 'Pocket Change', r: 4, cost: 1500, ko: 1 },
  { id: 'e_bass', name: 'Bass Drop', r: 4, cost: 1900 },
  { id: 'e_glitch', name: 'Glitched Out', r: 5, cost: 2800 },
  { id: 'e_disco', name: 'Disco Night', r: 4, cost: 1800 },
  { id: 'e_echo', name: 'Three of Me', r: 4, lv: 66 },
  // ones with something to hold or sit on
  { id: 'e_ball', name: 'Spin the Ball', r: 2, cost: 450 },
  { id: 'e_juggle', name: 'Juggler', r: 3, cost: 700 },
  { id: 'e_book', name: 'Story Time', r: 2, cost: 400 },
  { id: 'e_rain', name: 'My Own Cloud', r: 3, lv: 17 },
  { id: 'e_camp', name: 'Campfire', r: 3, cost: 900 },
  { id: 'e_gift', name: 'Surprise Box', r: 3, cost: 850 },
  { id: 'e_flag', name: 'Mine Now', r: 3, lv: 27, ko: 1 },
  { id: 'e_drum', name: 'Drum Solo', r: 4, cost: 1600 },
  { id: 'e_guitar', name: 'Guitar Solo', r: 4, lv: 50 },
  { id: 'e_dj', name: 'DJ Set', r: 4, cost: 2200 },
  { id: 'e_throne', name: 'Throne', r: 4, cost: 2500 },
  // power
  { id: 'e_fire', name: 'Burning Up', r: 4, cost: 1700 },
  { id: 'e_storm', name: 'Storm Caller', r: 4, lv: 78 },
  { id: 'e_orbit', name: 'Own Orbit', r: 4, cost: 2100 },
  { id: 'e_wings', name: 'Take Wing', r: 4, lv: 92 },
  { id: 'e_rocket', name: 'Lift Off', r: 4, cost: 2000 },
  { id: 'e_nova', name: 'Supernova', r: 5, lv: 300 },
];
// What happens when you press X next to somebody you knocked out. Everyone sees it
export const FINISHERS = [
  { id: 'f_tomb', name: 'Rest Here', r: 1, free: 1, about: 'A gravestone comes up out of the ground on top of them' },
  { id: 'f_gift', name: 'Gift Wrapped', r: 2, cost: 600, about: 'A box drops over them, and then it pops' },
  { id: 'f_ice', name: 'Cold Snap', r: 3, lv: 20, about: 'Freeze them solid, then snap your fingers' },
  { id: 'f_golf', name: 'Hole in One', r: 3, cost: 1100, about: 'One big swing and they are gone' },
  { id: 'f_petal', name: 'Gone With the Wind', r: 3, cost: 1200, about: 'A flick of the hand and they blow away as petals' },
  { id: 'f_piano', name: 'Heavy Music', r: 4, cost: 1900, about: 'Check your wrist. Right on time' },
  { id: 'f_bolt', name: 'Struck Down', r: 4, lv: 60, about: 'Call the sky down on them' },
  { id: 'f_rocket', name: 'Off You Go', r: 4, cost: 2300, about: 'Strap them to a rocket and light it' },
  { id: 'f_ufo', name: 'Beamed Up', r: 4, cost: 2600, about: 'Wave goodbye, their ride is here' },
  { id: 'f_snow', name: 'Snowed In', r: 3, lv: 38, about: 'A snowball bigger than they are' },
  { id: 'f_hole', name: 'Swallowed', r: 5, cost: 3800, about: 'Open a hole in space under them and close it again' },
  { id: 'f_dance', name: 'Last Dance', r: 5, lv: 100, about: 'The floor lights up and you dance them out' },
  { id: 'f_combo', name: 'Wombo Combo', r: 5, cost: 15000, about: 'Charge a ball of light and blast yourself out of the arena like a comet. Through the stars, past a black hole, and back down on them' },
  { id: 'f_boxed', name: 'Boxed Up', r: 5, cost: 18000, about: 'Toss a little stone cube and hit it when it gets big. It wakes up, swallows them whole, and all that is left is one small block for your pocket' },
  { id: 'f_shade', name: 'Shadow Oath', r: 5, cost: 50000, until: Date.UTC(2027, 0, 18), about: 'Keep their shadow. It gets up with a galaxy inside it and a crystal blade, and fights for you until you are knocked out. Z sends it after somebody or calls it back, H throws its sword, N calls three more' },
];
export const GEAR = [
  // head
  { id: 'g_band', name: 'Headband', slot: 'head', r: 1, kos: 3 },
  { id: 'g_beanie', name: 'Beanie', slot: 'head', r: 1, cost: 150 },
  { id: 'g_party', name: 'Party Hat', slot: 'head', r: 1, cost: 180 },
  { id: 'g_santa', name: 'Santa Hat', slot: 'head', r: 2, lv: 12 },
  { id: 'g_cat', name: 'Cat Ears', slot: 'head', r: 2, cost: 400 },
  { id: 'g_phones', name: 'Headphones', slot: 'head', r: 2, cost: 450 },
  { id: 'g_tophat', name: 'Top Hat', slot: 'head', r: 2, lv: 24 },
  { id: 'g_prop', name: 'Propeller Cap', slot: 'head', r: 3, cost: 700 },
  { id: 'g_antler', name: 'Antlers', slot: 'head', r: 3, lv: 36 },
  { id: 'g_wizard', name: 'Star Wizard Hat', slot: 'head', r: 3, cost: 850 },
  { id: 'g_viking', name: 'Horned Helm', slot: 'head', r: 3, cost: 950 },
  { id: 'g_horns', name: 'Dragon Horns', slot: 'head', r: 3, lv: 10 },
  { id: 'g_halo', name: 'Halo', slot: 'head', r: 4, cost: 1600 },
  { id: 'g_crown', name: 'Ice Crown', slot: 'head', r: 4, lv: 56 },
  { id: 'g_fcrown', name: 'Crown of Fire', slot: 'head', r: 4, cost: 2400 },
  { id: 'g_vcrown', name: 'Void Crown', slot: 'head', r: 5, lv: 250 },
  // face
  { id: 'g_shades', name: 'Shades', slot: 'face', r: 2, lv: 2 },
  { id: 'g_patch', name: 'Eye Patch', slot: 'face', r: 1, cost: 150 },
  { id: 'g_nose', name: 'Red Nose', slot: 'face', r: 1, cost: 120 },
  { id: 'g_heart', name: 'Heart Glasses', slot: 'face', r: 2, cost: 350 },
  { id: 'g_visor', name: 'Neon Visor', slot: 'face', r: 3, lv: 30 },
  { id: 'g_fox', name: 'Fox Mask', slot: 'face', r: 3, cost: 800 },
  { id: 'g_skull', name: 'Skull Mask', slot: 'face', r: 4, cost: 1500 },
  // neck
  { id: 'g_scarf', name: 'Long Scarf', slot: 'neck', r: 2, kos: 45 },
  { id: 'g_bow', name: 'Bow Tie', slot: 'neck', r: 1, cost: 150 },
  { id: 'g_candy', name: 'Candy Cane Scarf', slot: 'neck', r: 2, lv: 15 },
  { id: 'g_medal', name: 'Medal', slot: 'neck', r: 2, kos: 100 },
  { id: 'g_chain', name: 'Diamond Chain', slot: 'neck', r: 3, cost: 900 },
  // back
  { id: 'g_cape', name: 'Half Cape', slot: 'back', r: 3, kos: 130 },
  { id: 'g_pack', name: 'School Bag', slot: 'back', r: 1, cost: 200 },
  { id: 'g_sword', name: 'Great Sword', slot: 'back', r: 3, cost: 1000 },
  { id: 'g_balloon', name: 'Balloons', slot: 'back', r: 2, lv: 19 },
  { id: 'g_rcape', name: 'Champion Cape', slot: 'back', r: 3, lv: 41 },
  { id: 'g_jet', name: 'Jetpack', slot: 'back', r: 4, cost: 1800 },
  { id: 'g_bat', name: 'Bat Wings', slot: 'back', r: 3, cost: 1300 },
  { id: 'g_angel', name: 'Angel Wings', slot: 'back', r: 4, lv: 70 },
  { id: 'g_blades', name: 'Floating Blades', slot: 'back', r: 4, cost: 2700 },
  { id: 'g_crystal', name: 'Crystal Wings', slot: 'back', r: 5, cost: 4200 },
  { id: 'g_nova', name: 'Nova Wings', slot: 'back', r: 5, lv: 1010 },
  // waist
  { id: 'g_sash', name: 'Waist Sash', slot: 'waist', r: 1, kos: 20 },
  { id: 'g_belt', name: 'Champion Belt', slot: 'waist', r: 3, kos: 80 },
  { id: 'g_ctail', name: 'Cat Tail', slot: 'waist', r: 2, cost: 380 },
  { id: 'g_duck', name: 'Pool Ring', slot: 'waist', r: 3, cost: 650 },
  { id: 'g_ring', name: 'Star Belt', slot: 'waist', r: 4, lv: 84 },
  // hands
  { id: 'g_wraps', name: 'Hand Wraps', slot: 'hands', r: 1, kos: 10 },
  { id: 'g_gloves', name: 'Power Gloves', slot: 'hands', r: 2, lv: 6 },
  { id: 'g_mitts', name: 'Winter Mitts', slot: 'hands', r: 1, cost: 180 },
  { id: 'g_claws', name: 'Steel Claws', slot: 'hands', r: 3, cost: 900 },
  { id: 'g_frost', name: 'Frost Fists', slot: 'hands', r: 4, lv: 47 },
  { id: 'g_rings', name: 'Power Rings', slot: 'hands', r: 4, cost: 1700 },
];
// little friends that float next to you
export const PETS = [
  { id: 'p_slime', name: 'Bloop', slot: 'pet', r: 2, cost: 600 },
  { id: 'p_snow', name: 'Frosty Jr.', slot: 'pet', r: 2, lv: 18 },
  { id: 'p_duck', name: 'Quacks', slot: 'pet', r: 2, cost: 700 },
  { id: 'p_ghost', name: 'Boo', slot: 'pet', r: 3, cost: 1200 },
  { id: 'p_bat', name: 'Nibbles', slot: 'pet', r: 3, lv: 39 },
  { id: 'p_bot', name: 'Cubey', slot: 'pet', r: 3, cost: 1400 },
  { id: 'p_ember', name: 'Cinder', slot: 'pet', r: 4, cost: 2200 },
  { id: 'p_ufo', name: 'Visitor', slot: 'pet', r: 4, lv: 74 },
  { id: 'p_drake', name: 'Little Drake', slot: 'pet', r: 5, cost: 4500 },
  { id: 'p_star', name: 'Nova Star', slot: 'pet', r: 5, lv: 200 },
];
// what you leave behind you when you run and dash
export const TRAILS = [
  { id: 'l_spark', name: 'Sparks', slot: 'trail', r: 1, cost: 250 },
  { id: 'l_snow', name: 'Snowfall', slot: 'trail', r: 2, lv: 5 },
  { id: 'l_bubble', name: 'Bubbles', slot: 'trail', r: 2, cost: 450 },
  { id: 'l_leaf', name: 'Leaves', slot: 'trail', r: 1, cost: 300 },
  { id: 'l_note', name: 'Music', slot: 'trail', r: 2, cost: 500 },
  { id: 'l_heart', name: 'Hearts', slot: 'trail', r: 2, cost: 500 },
  { id: 'l_petal', name: 'Petals', slot: 'trail', r: 3, lv: 25 },
  { id: 'l_star', name: 'Stardust', slot: 'trail', r: 3, cost: 900 },
  { id: 'l_feather', name: 'Feathers', slot: 'trail', r: 3, cost: 850 },
  { id: 'l_smoke', name: 'Shadow Smoke', slot: 'trail', r: 3, lv: 53 },
  { id: 'l_fire', name: 'Wildfire', slot: 'trail', r: 4, cost: 1700 },
  { id: 'l_bolt', name: 'Live Wire', slot: 'trail', r: 4, lv: 81 },
  { id: 'l_prism', name: 'Prism', slot: 'trail', r: 5, cost: 3500 },
];
// what goes off when you knock somebody out
export const KOFX = [
  { id: 'k_conf', name: 'Confetti', slot: 'kofx', r: 1, cost: 300 },
  { id: 'k_heart', name: 'Heartbreak', slot: 'kofx', r: 2, cost: 500 },
  { id: 'k_snow', name: 'Snowburst', slot: 'kofx', r: 2, lv: 14 },
  { id: 'k_bubble', name: 'Pop', slot: 'kofx', r: 2, cost: 550 },
  { id: 'k_skull', name: 'Skulls', slot: 'kofx', r: 3, lv: 31 },
  { id: 'k_petal', name: 'Full Bloom', slot: 'kofx', r: 3, cost: 950 },
  { id: 'k_star', name: 'Starfall', slot: 'kofx', r: 3, cost: 1100 },
  { id: 'k_fire', name: 'Up in Flames', slot: 'kofx', r: 4, cost: 1800 },
  { id: 'k_works', name: 'Fireworks', slot: 'kofx', r: 4, lv: 63 },
  { id: 'k_bolt', name: 'Thunderclap', slot: 'kofx', r: 4, cost: 2000 },
  { id: 'k_nova', name: 'Collapse', slot: 'kofx', r: 5, lv: 400 },
];
export const AURAS = [
  { id: 'a_violet', name: 'Dragon Violet', r: 1, free: 1, c: 0x8f5cff, eye: 0xd8c8ff, fist: 0x8a4dff, core: 0xe9dcff },
  { id: 'a_frost', name: 'Frost', r: 1, kos: 15, c: 0x3fb4ff, eye: 0xc8ecff, fist: 0x2f9dff, core: 0xdcf3ff },
  { id: 'a_ember', name: 'Ember', r: 1, kos: 35, c: 0xff5a2a, eye: 0xffd0b8, fist: 0xff4a1a, core: 0xffd9c2 },
  { id: 'a_jade', name: 'Jade', r: 2, lv: 3, c: 0x2fd98a, eye: 0xc6ffe2, fist: 0x1fc878, core: 0xd2ffe8 },
  { id: 'a_rose', name: 'Rose', r: 2, kos: 70, c: 0xff4f9a, eye: 0xffd0e4, fist: 0xff3b8d, core: 0xffd8e8 },
  { id: 'a_ghost', name: 'Ghost', r: 2, lv: 9, c: 0xcfd8e6, eye: 0xffffff, fist: 0xb9c6da, core: 0xffffff },
  { id: 'a_blood', name: 'Blood Moon', r: 2, cost: 400, c: 0xd0101e, eye: 0xff9a9a, fist: 0xe01424, core: 0xffc8c8 },
  { id: 'a_lime', name: 'Toxic', r: 2, cost: 400, c: 0x8dff2a, eye: 0xe6ffc0, fist: 0x7af01a, core: 0xf0ffd8 },
  { id: 'a_sea', name: 'Deep Sea', r: 2, lv: 16, c: 0x0b5cff, eye: 0x9ad0ff, fist: 0x0a4cff, core: 0xc8e2ff },
  { id: 'a_mint', name: 'Mint', r: 2, cost: 450, c: 0x4affd0, eye: 0xd8fff4, fist: 0x2af0be, core: 0xe6fff8 },
  { id: 'a_candy', name: 'Bubblegum', r: 2, cost: 450, c: 0xff7ae0, eye: 0xffe0f8, fist: 0xff5cd6, core: 0xffeafa },
  { id: 'a_copper', name: 'Copper', r: 2, lv: 28, c: 0xc8683a, eye: 0xffd8c0, fist: 0xd8703c, core: 0xffe4d4 },
  { id: 'a_shadow', name: 'Shadow', r: 3, cost: 1000, c: 0x3a2a5a, eye: 0xff3048, fist: 0x4a2f78, core: 0xff5a6a },
  { id: 'a_arctic', name: 'Arctic Night', r: 3, lv: 34, c: 0x7ad8ff, eye: 0xffffff, fist: 0x1a3cff, core: 0xffffff },
  { id: 'a_dusk', name: 'Dusk', r: 3, cost: 1000, c: 0xff6a4a, eye: 0xc8a0ff, fist: 0x8a3cff, core: 0xffd0c0 },
  { id: 'a_plasma', name: 'Plasma', r: 3, lv: 58, c: 0xff2ad0, eye: 0x9af0ff, fist: 0x18d8ff, core: 0xffffff },
  { id: 'a_prism', name: 'Prism', r: 4, cost: 3000, c: 0xff4a6a, eye: 0xffffff, fist: 0x4a9aff, core: 0xffffff, hue: 0.12 },
  { id: 'a_storm', name: 'Storm Heart', r: 4, lv: 88, c: 0x5a8aff, eye: 0xffffff, fist: 0xa8d0ff, core: 0xffffff, beat: 1 },
  { id: 'a_nova', name: 'Nova', r: 5, lv: 500, c: 0x24e0c4, eye: 0xffffff, fist: 0xb45cff, core: 0xffffff, hue: 0.05, beat: 1 },
];
// look = which lettering it gets (ui.css, .tl-...)
export const TITLES = [
  { id: 't_rookie', name: 'Rookie', r: 1, free: 1 },
  { id: 't_owner', name: 'Nova Owner', r: 5, look: 'owner', own: 1, how: 'Nova owners only' },
  { id: 't_brawl', name: 'Street Tested', r: 1, stat: ['kos', 10], how: '10 KOs' },
  { id: 't_sky', name: 'Sky Breaker', r: 2, stat: ['uppercuts', 25], how: '25 uppercuts' },
  { id: 't_crater', name: 'Crater Maker', r: 2, stat: ['slams', 25], how: '25 slams' },
  { id: 't_sling', name: 'Slingshot', r: 2, stat: ['slings', 20], how: '20 Dragon Slings' },
  { id: 't_clash', name: 'Unmoved', r: 2, stat: ['clashWins', 3], how: 'Win 3 clashes' },
  { id: 't_streak', name: 'Untouchable', r: 3, look: 'ice', stat: ['best', 15], how: '15 KO streak' },
  { id: 't_show', name: 'Show Off', r: 2, stat: ['shows', 10], how: '10 emote finishers' },
  { id: 't_star', name: 'Main Event', r: 3, look: 'neon', stat: ['shows', 75], how: '75 emote finishers' },
  { id: 't_s1', name: 'Season One', r: 2, lv: 5 },
  { id: 't_dragon', name: 'Dragon Slayer', r: 3, look: 'fire', stat: ['kos', 150], how: '150 KOs' },
  { id: 't_500', name: 'Crowd Control', r: 4, look: 'blood', stat: ['kos', 500], how: '500 KOs' },
  { id: 't_2k', name: 'Natural Disaster', r: 5, look: 'prism', stat: ['kos', 2000], how: '2,000 KOs' },
  { id: 't_nap', name: 'Needs a Nap', r: 1, cost: 100 },
  { id: 't_home', name: 'Skipping Homework', r: 1, cost: 100 },
  { id: 't_lag', name: 'It Was Lag', r: 1, cost: 150 },
  { id: 't_lunch', name: 'Out to Lunch', r: 1, cost: 150 },
  { id: 't_npc', name: 'Just a Dummy', r: 1, cost: 150 },
  { id: 't_nice', name: 'Too Nice', r: 2, cost: 300 },
  { id: 't_menace', name: 'Menace', r: 2, look: 'blood', cost: 500 },
  { id: 't_frozen', name: 'Ice Cold', r: 3, look: 'ice', lv: 21 },
  { id: 't_tox', name: 'Hazard', r: 3, look: 'tox', cost: 700 },
  { id: 't_hot', name: 'Heat Wave', r: 3, look: 'fire', lv: 35 },
  { id: 't_neon', name: 'After Dark', r: 3, look: 'neon', cost: 900 },
  { id: 't_steel', name: 'Built Different', r: 3, look: 'steel', lv: 45 },
  { id: 't_boss', name: 'Final Boss', r: 4, look: 'blood', cost: 2000 },
  { id: 't_void', name: 'Nobody Home', r: 4, look: 'void', lv: 68 },
  { id: 't_100', name: 'Centurion', r: 4, look: 'steel', lv: 100 },
  { id: 't_150', name: 'Still Here', r: 4, look: 'neon', lv: 150 },
  { id: 't_600', name: 'Living Legend', r: 5, look: 'fire', lv: 600 },
  { id: 't_700', name: 'Beyond Reason', r: 5, look: 'void', lv: 700 },
  { id: 't_800', name: 'Touch Grass', r: 5, look: 'tox', lv: 800 },
  { id: 't_900', name: 'Almost There', r: 5, look: 'ice', lv: 900 },
  { id: 't_1000', name: 'One Thousand', r: 5, look: 'prism', lv: 1000 },
  { id: 't_1010', name: 'Level 1010', r: 5, look: 'prism', lv: 1010 },
];
const of = (list, kind) => list.map((i) => ({ ...i, kind }));
export const ALL = [...of(EMOTES, 'Emote'), ...of(FINISHERS, 'Finisher'), ...of(GEAR, 'Accessory'), ...of(PETS, 'Pet'), ...of(TRAILS, 'Trail'), ...of(KOFX, 'KO Effect'), ...of(AURAS, 'Aura'), ...of(TITLES, 'Title')];
export const byId = Object.fromEntries(ALL.map((i) => [i.id, i]));
// titles are earned, free things don't need gifting, and what's in the shop or far up the pass is for the one who got it
export const giftable = (id) => { const i = byId[id]; return !!i && (i.kind === 'Emote' || i.kind === 'Accessory' || i.kind === 'Aura') && !i.free && !i.cost && !(i.lv > 10); };
export const GIFT_NOTES = ['Enjoy!', 'Good fights!', 'You earned it', 'Happy birthday!', 'Rematch soon?', 'Thanks for the help!'];
export const GIFTS_PER_DAY = 5;

// ---------- battle pass: free for everyone, 200 XP a level, all the way to 1010 ----------
export const SEASON = { name: 'Season 1', tiers: 1010, main: 100, xp: 200 };
const atLevel = {}; for (const i of ALL) if (i.lv) (atLevel[i.lv] = atLevel[i.lv] || []).push(i);
// what a level gives: { items: [...], coins }. Levels with no item give coins, and every tenth one gives more
export function rewardAt(n) {
  const items = atLevel[n] || []; if (n === 7) return { items: [], coins: 0, roll: true };
  return { items, coins: n === 1010 ? 10000 : n % 100 === 0 ? 1000 : n % 10 === 0 ? (n <= 100 ? 150 : 200) : items.length ? 0 : n <= 100 ? 60 : 40 };
}
// the next level from n on that has an item on it
export const nextItem = (n) => { for (let i = n; i <= SEASON.tiers; i++) if (atLevel[i]) return i; return 0; };
export const MILESTONES = Object.keys(atLevel).map(Number).filter((n) => n >= 100).sort((a, b) => a - b);

// ---------- Battle Coins ----------
export const EARN = { ko: 20, dummy: 5, show: 10, daily: 100, challenge: 50 };
export const onSale = (i, now = Date.now()) => !i.until || now < i.until;
export const daysLeft = (i, now = Date.now()) => Math.max(1, Math.floor((i.until - now) / 864e5));
// five things a day for 30% off, the same five for everyone. They don't leave the shop, they're only cheaper that day
const mix = (h) => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
export function dealsFor(day) {
  let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0; const out = [];
  for (const want of [['Emote'], ['Accessory'], ['Finisher', 'KO Effect'], ['Pet', 'Trail'], ['Aura', 'Accessory', 'Emote']]) { const p = ALL.filter((i) => i.cost >= 300 && !i.until && want.includes(i.kind) && !out.includes(i)); h = mix(h); out.push(p[h % p.length]); }
  return out.map((i) => i.id);
}
export const priceOf = (i, day) => day && dealsFor(day).includes(i.id) ? Math.round(i.cost * 0.7 / 10) * 10 : i.cost;

// [id, text, stat, amount, xp]
export const DAILY = [
  ['d_ko', 'Knock out 5 fighters', 'kos', 5, 80], ['d_up', 'Land 6 uppercuts', 'uppercuts', 6, 80], ['d_sl', 'Land 6 slam downs', 'slams', 6, 80], ['d_ds', 'Land 4 Dragon Slings', 'slings', 4, 80],
  ['d_dm', 'Deal 600 damage', 'dmg', 600, 100], ['d_hit', 'Land 60 hits', 'hits', 60, 80], ['d_da', 'Hit 8 dash attacks', 'dashHits', 8, 80], ['d_em', 'Use 3 emotes', 'emotes', 3, 40],
  ['d_sh', 'Do 3 emote finishers', 'shows', 3, 80], ['d_aw', 'Awaken twice', 'awakens', 2, 80], ['d_mv', 'Use 25 moves', 'moves', 25, 60],
];
export const SEASONAL = [['s_ko', 'Knock out 50 fighters', 'kos', 50, 250], ['s_dm', 'Deal 6,000 damage', 'dmg', 6000, 250], ['s_cl', 'Win a clash', 'clashWins', 1, 200], ['s_st', 'Reach a 10 KO streak', 'best', 10, 200],
  ['s_sh', 'Do 25 emote finishers', 'shows', 25, 250], ['s_k2', 'Knock out 250 fighters', 'kos', 250, 800], ['s_d2', 'Deal 40,000 damage', 'dmg', 40000, 1000], ['s_aw', 'Awaken 40 times', 'awakens', 40, 500], ['s_k3', 'Knock out 1,000 fighters', 'kos', 1000, 3000]];
