// Christmas drop + beards + bundles + the daily shop. Plain data (no three.js) so the catalog builder
// (tools/build-hoops-catalog.mjs) can read it and the server knows every price.

// Holiday effects: [id, name, price, tier, description, art style, colours, kind]
// kind: 'fx' make effect, 'dunk' dunk effect, 'aura' aura. Never in crates; bought outright or in the bundle.
export const XMAS_FX=[
 ['xmas_gifts','Gift Blast',180000,'Holiday','A giant present bursts out of the floor under the rim, the lid blows off and ribbons and fireworks shoot into the sky','burst',['#e8363f','#2fd37a','#ffffff'],'fx'],
 ['xmas_globe','Snow Globe',240000,'Holiday','A glass snow globe closes over the court, a blizzard swirls inside, then the whole globe shatters into snowflakes','rain',['#bfe8ff','#ffffff','#e8363f'],'fx'],
 ['xmas_sleigh','Sleigh Ride',320000,'Holiday','A sleigh and reindeer race across the sky on a trail of starlight and drop exploding presents all over the court','orbit',['#e8363f','#ffffff','#2fd37a'],'fx'],
 ['xmas_dunk','Candy Cane Crash',260000,'Holiday','Giant candy canes slam down round the rim, snow blasts out and everyone close falls over','spikes',['#ff3a4a','#ffffff','#2fd37a'],'dunk'],
 ['aura_xmas','Christmas Glow',200000,'Holiday','A string of twinkling red, green and white lights spirals round you with falling snow','orbit',['#ff3a4a','#2fd37a','#ffffff'],'aura']];

// the big Christmas drop: 22 more make effects and 22 dunks (made in fx-xmas2.mjs)
XMAS_FX.push(
 ['xmas_tree','Tree Lighting',220000,'Holiday','A giant Christmas tree rises out of the snow, its lights switch on from the bottom up and the star bursts into fireworks','pillar',['#2fd37a','#e8363f','#ffffff'],'fx'],
 ['xmas_snowmen','Snowman Squad',190000,'Holiday','A ring of snowmen pops out of the snow, throws their hats in the air and bursts','burst',['#ffffff','#bfe8ff','#e8363f'],'fx'],
 ['xmas_ornament','Ornament Drop',170000,'Holiday','A giant bauble falls out of the sky and shatters into glitter while little baubles bounce away','comet',['#e8363f','#dfe6ef','#ffffff'],'fx'],
 ['xmas_star','Star Topper',260000,'Holiday','A huge star sinks over the rim with turning rays of light, then bursts across the sky','rings',['#ffffff','#bfe8ff','#e8363f'],'fx'],
 ['xmas_bells','Jingle Bells',160000,'Holiday','Three silver bells swing over the rim and every swing rings out a wave of sparkles','rings',['#dfe6ef','#e8363f','#2fd37a'],'fx'],
 ['xmas_gingerbread','Gingerbread Run',180000,'Holiday','Gingerbread men race round the key, then leap into the rim and crumble','orbit',['#9a5a2a','#ffffff','#e8363f'],'fx'],
 ['xmas_stockings','Stocking Stuffers',200000,'Holiday','Stockings on a garland tip over and pour presents onto the court','rain',['#e8363f','#ffffff','#2fd37a'],'fx'],
 ['xmas_wreath','Holly Portal',240000,'Holiday','A giant wreath opens over the rim and fires glowing berries that pop like fireworks','vortex',['#2fd37a','#e8363f','#ffffff'],'fx'],
 ['xmas_icicles','Icicle Rain',210000,'Holiday','Icicles stab into the court all round the hoop and shatter','rain',['#bfe8ff','#ffffff','#5fb8ff'],'fx'],
 ['xmas_aurora','Northern Lights',300000,'Holiday','The sky goes dark and red, green and blue curtains of light ripple overhead','sky',['#30ff9a','#40d0ff','#ff3a70'],'fx'],
 ['xmas_blizzard','Blizzard Twister',230000,'Holiday','A tornado of snow spins up round the rim and blows out over the court','vortex',['#ffffff','#bfe8ff','#5fb8ff'],'fx'],
 ['xmas_candles','Candle Ring',190000,'Holiday','A ring of candles lights one by one, then the flames shoot up and meet in a burst','fountain',['#ff8a3d','#e8363f','#ffffff'],'fx'],
 ['xmas_cocoa','Hot Cocoa',150000,'Holiday','A giant steaming mug fires marshmallows everywhere and splashes cocoa','fountain',['#e8363f','#ffffff','#9a5a2a'],'fx'],
 ['xmas_giftrain','Present Storm',250000,'Holiday','Dozens of presents rain down, bounce and burst into confetti','rain',['#e8363f','#2fd37a','#ffffff'],'fx'],
 ['xmas_comet','Christmas Comet',280000,'Holiday','A star comet streaks across the sky and crashes into the rim','comet',['#ffffff','#bfe8ff','#e8363f'],'fx'],
 ['xmas_flake','Giant Snowflake',210000,'Holiday','A glowing snowflake forms over the rim, spins and breaks into a snow storm','spikes',['#bfe8ff','#ffffff','#5fb8ff'],'fx'],
 ['xmas_lights','Light Show',220000,'Holiday','A string of lights spirals up round the key and every bulb pops at the top','helix',['#e8363f','#2fd37a','#5fb8ff'],'fx'],
 ['xmas_cracker','Christmas Cracker',170000,'Holiday','A giant cracker gets pulled apart over the rim with a bang of confetti','burst',['#e8363f','#ffffff','#2fd37a'],'fx'],
 ['xmas_train','Toy Train',230000,'Holiday','A toy train loops round the rim puffing steam, then takes off into fireworks','orbit',['#e8363f','#2fd37a','#ffffff'],'fx'],
 ['xmas_mistletoe','Mistletoe',150000,'Holiday','A sprig of mistletoe swings over the rim and showers pink and red sparkles','sky',['#ff6a9a','#2fd37a','#ffffff'],'fx'],
 ['xmas_freeze','Deep Freeze',260000,'Holiday','Ice spreads over the floor, crystals shoot up, then everything shatters','spikes',['#bfe8ff','#ffffff','#5fb8ff'],'fx'],
 ['xmas_yule','Yule Fire',240000,'Holiday','A yule log blazes, the fire twists up into a whirl and bursts red and green','helix',['#ff8a3d','#e8363f','#2fd37a'],'fx'],
 ['xmas_d_quake','Snow Quake',200000,'Holiday','Rings of shockwave and walls of snow burst out of the floor','rings',['#ffffff','#bfe8ff','#5fb8ff'],'dunk'],
 ['xmas_d_meteor','Ornament Meteor',260000,'Holiday','A giant bauble rockets down on a fire trail and blows a crater in the snow','comet',['#e8363f','#ff8a3d','#ffffff'],'dunk'],
 ['xmas_d_timber','Timber!',280000,'Holiday','A giant tree crashes down from the sky, then topples across the lane','pillar',['#2fd37a','#9a5a2a','#ffffff'],'dunk'],
 ['xmas_d_snowman','Snowman Smash',240000,'Holiday','A giant snowman bursts out of the floor and explodes into huge snowballs','burst',['#ffffff','#bfe8ff','#ff8a3d'],'dunk'],
 ['xmas_d_spikes','Ice Spikes',220000,'Holiday','Three waves of ice crystals erupt outward from the dunk','spikes',['#bfe8ff','#ffffff','#5fb8ff'],'dunk'],
 ['xmas_d_present','Present Slam',250000,'Holiday','A giant present smashes down and bursts into smaller gifts','burst',['#e8363f','#2fd37a','#ffffff'],'dunk'],
 ['xmas_d_bell','Bell Toll',230000,'Holiday','A colossal bell drops over the dunk and rings so hard the air ripples','rings',['#dfe6ef','#e8363f','#ffffff'],'dunk'],
 ['xmas_d_starfall','Starfall',210000,'Holiday','Glowing stars rain down in a ring round the dunk','rain',['#ffffff','#e8363f','#bfe8ff'],'dunk'],
 ['xmas_d_avalanche','Avalanche',270000,'Holiday','A wave of snow rolls out from the rim across the court, flattening everyone','fountain',['#ffffff','#bfe8ff','#5fb8ff'],'dunk'],
 ['xmas_d_holly','Holly Shock',190000,'Holiday','A wreath of holly blasts out along the floor','rings',['#2fd37a','#e8363f','#ffffff'],'dunk'],
 ['xmas_d_ginger','Gingerbread Giant',260000,'Holiday','A giant gingerbread man lands like a superhero, then crumbles','burst',['#9a5a2a','#ffffff','#e8363f'],'dunk'],
 ['xmas_d_frostnova','Frost Nova',240000,'Holiday','An icy dome blasts out of the dunk and freezes the air','rings',['#bfe8ff','#ffffff','#5fb8ff'],'dunk'],
 ['xmas_d_peppermint','Peppermint Quake',200000,'Holiday','Peppermint candies erupt from the floor, spin and shatter','fountain',['#e8363f','#ffffff','#2fd37a'],'dunk'],
 ['xmas_d_finale','Grand Finale',300000,'Holiday','A ring of spark fountains and a sky full of Christmas fireworks','sky',['#e8363f','#2fd37a','#ffffff'],'dunk'],
 ['xmas_d_starstrike','Star Strike',280000,'Holiday','A beam of light hits the rim and a star crashes down it','pillar',['#ffffff','#bfe8ff','#e8363f'],'dunk'],
 ['xmas_d_icicles','Icicle Crown',210000,'Holiday','Icicles grow from the rim, shudder, then rain down and shatter','spikes',['#bfe8ff','#ffffff','#5fb8ff'],'dunk'],
 ['xmas_d_whiteout','Whiteout',250000,'Holiday','The dunk kicks up a blinding blizzard that swirls out and knocks everyone over','vortex',['#ffffff','#bfe8ff','#5fb8ff'],'dunk'],
 ['xmas_d_circuit','Short Circuit',230000,'Holiday','A string of lights wraps the hoop, flickers and blows in a shower of sparks','bolt',['#5fb8ff','#ffffff','#e8363f'],'dunk'],
 ['xmas_d_aurora','Aurora Pillar',290000,'Holiday','A column of northern light erupts from the dunk into the sky','pillar',['#30ff9a','#40d0ff','#ff3a70'],'dunk'],
 ['xmas_d_snowballs','Snowball Barrage',180000,'Holiday','The crowd pelts the dunker with giant snowballs from every side','rain',['#ffffff','#bfe8ff','#e8363f'],'dunk'],
 ['xmas_d_cracker','Cracker Bang',220000,'Holiday','A giant cracker crashes onto the rim and snaps with a massive bang','burst',['#e8363f','#ffffff','#2fd37a'],'dunk'],
 ['xmas_d_chimney','Chimney Drop',240000,'Holiday','A brick chimney bursts out of the floor and rockets presents into the sky','fountain',['#8a2a22','#e8363f','#2fd37a'],'dunk']);

// jersey designs that only come from here
export const XMAS_JERSEY=['xmas','Holiday Knit',120000,'Red knit with a snowflake band and white trim'];

// beards: [id, name, price, description]. The plain beard stays free in the character screen.
export const BEARDS=[
 ['beard_goatee','Goatee',20000,'A neat chin goatee and moustache'],
 ['beard_chin','Chin Strap',28000,'A sharp line along the jaw'],
 ['beard_viking','Viking Braids',65000,'A full beard with two braids and silver rings'],
 ['beard_frost','Frost Beard',110000,'An icy beard that glows blue with little icicles'],
 ['beard_santa','Snow Beard',150000,'A huge fluffy white beard and moustache']];

// bundles: everything at once for less. Price is for the whole set; owning some pieces lowers it (server works it out).
export const BUNDLES=[
 {id:'xmas',name:'Christmas Bundle',tag:'Limited · Holiday 2026',price:900000,items:['xmas_sleigh','xmas_globe','xmas_gifts','xmas_dunk','aura_xmas','xmas','beard_santa'],
  desc:'Three Christmas make effects, the Candy Cane Crash dunk, the Christmas Glow aura, the Holiday Knit jersey and the Snow Beard.'}];

// the Secret Crate: the only crate that can roll a Secret effect
export const SECRET_CRATE=['vault','Secret Crate',2500000,'vault',{Epic:30,Legendary:42,Mythic:25.5,Secret:2.5},['#3dff4a','#b6ff9a','#020a04'],'A real shot at a Secret effect'];

// full price of a list of items (fill in from the shop lists on each side)
export function bundleCost(b,priceOf,owned=()=>false){const all=b.items.reduce((s,i)=>s+(priceOf(i)||0),0),miss=b.items.filter(i=>!owned(i)),part=miss.reduce((s,i)=>s+(priceOf(i)||0),0);
 return {full:all,missing:miss,price:all?Math.round(b.price*part/all/100)*100:0}}

// the daily shop: the same picks for everyone, new ones at midnight UTC
export function dayKey(now=Date.now()){return new Date(now).toISOString().slice(0,10)}
export function msToReset(now=Date.now()){const d=new Date(now);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()+1)-now}
function hash(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
// pool: [{id,...}] in a fixed order. Returns n distinct entries for the day.
export function dailyPicks(pool,n,day=dayKey()){const seed=hash('nova-daily-'+day);const ranked=pool.map((x,i)=>({x,k:hash(seed+':'+x.id)}));ranked.sort((a,b)=>a.k-b.k);return ranked.slice(0,n).map(r=>r.x)}
