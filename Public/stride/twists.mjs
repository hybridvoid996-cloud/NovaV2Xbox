// The special ways to play on the island: what each one is called and which
// rules it bends. Only plain facts in here, so the lobby can read it too.
// The rules themselves are in modes.mjs.
//  size    people per team          crowd  people in the match
//  zero    no building, overshield  gold   only the best guns
//  back    how you return: "squad" while a teammate is up, "all" always
//  wait    seconds until then       keep   you keep what you carry
//  armed   you land with a loadout  goal   eliminations that win it
//  ladder  every elimination hands you the next gun
//  ground  no bus: you start on your feet
//  lava    the floor rises
const zeroAbout = "No building at all. You get an overshield that fills itself back up when you stay out of trouble, so cover, sprinting, climbing and good aim win the fight.";
const reloadAbout = "A smaller island and a fast storm. When you go out you drop back in after a short wait, as long as somebody on your team is still up. Eliminations bring your team back sooner. Late in the match reboots switch off, and then every life counts.";
const goldAbout = "Every gun in every chest and on every floor is Legendary or better, with more healing and more materials. The storm and the bus are the same as always. Big guns, big fights.";
export const twists = {
  zeroSolo: { code: "RB0", size: 1, crowd: 30, zero: true, group: "Zero Build", short: "Solo", kind: "Zero Build", line: "No building • overshield", about: zeroAbout + " Thirty drop in, one wins.", outfits: ["drift"] },
  zeroDuos: { code: "RC0", size: 2, crowd: 30, zero: true, group: "Zero Build", short: "Duos", kind: "Zero Build", line: "No building • teams of 2", about: zeroAbout + " Fifteen pairs, the last one standing wins.", outfits: ["ramirez", "raven-team-leader"] },
  zeroSquads: { code: "RE0", size: 4, crowd: 28, zero: true, group: "Zero Build", short: "Squads", kind: "Zero Build", line: "No building • teams of 4", about: zeroAbout + " Seven squads, the last one standing wins.", outfits: ["jax", "dahlia", "elite-agent"] },
  reloadDuos: { code: "RF0", size: 2, crowd: 28, back: "squad", wait: 15, soft: .2, group: "Reload", short: "Duos", kind: "Reload", line: "Come back while your partner is up", about: reloadAbout, outfits: ["raven-team-leader", "drift"] },
  reload: { code: "RG0", size: 4, crowd: 28, back: "squad", wait: 20, soft: .2, group: "Reload", short: "Squads", kind: "Reload", line: "Come back while your squad is up", about: reloadAbout, outfits: ["elite-agent", "ramirez", "dahlia"] },
  rumble: { code: "RM0", size: 15, crowd: 30, back: "all", wait: 6, keep: true, armed: true, goal: 80, bite: .46, heads: 4, group: "Party modes", short: "Team Rumble", kind: "15 against 15", line: "15 against 15 • come back every time", about: "Two teams of fifteen. You land with a full loadout and keep it when you go out, then glide straight back in. Your own team can’t hurt you. The first team to 80 eliminations wins.", outfits: ["ramirez", "drift", "jax"] },
  gungame: { code: "RN0", size: 1, crowd: 12, back: "all", wait: 3, ladder: true, ground: true, bare: true, noBuild: true, bite: .44, lead: 14, group: "Party modes", short: "Gun Game", kind: "Free-for-all", line: "Every elimination gives you the next gun", about: "Twelve players in one small town. Every elimination swaps your gun for the next one on the list. The last step is your pickaxe: get one elimination with it and you win. Get hit by a pickaxe and you drop back a step. No building, and ammo never runs out.", outfits: ["jax", "raven-team-leader", "drift"] },
  lava: { code: "RV0", size: 1, crowd: 24, armed: true, lava: true, bite: .4, soft: .1, group: "Party modes", short: "Floor Is Lava", kind: "Free-for-all", line: "Lava rises from the sea • build up", about: "You land on the tallest mountain and lava climbs up from the sea. It burns and throws you in the air when you touch it. You keep getting free materials, so build higher than everyone else. The last one standing wins.", outfits: ["dahlia", "elite-agent"] },
  gold: { code: "RH0", size: 1, crowd: 30, gold: true, group: "Solid Gold", short: "Solo", kind: "Solid Gold", line: "Only Legendary and Mythic guns", about: goldAbout, outfits: ["elite-agent"] },
  goldSquads: { code: "RJ0", size: 4, crowd: 28, gold: true, group: "Solid Gold", short: "Squads", kind: "Solid Gold", line: "Only the best guns • teams of 4", about: goldAbout, outfits: ["drift", "dahlia", "ramirez"] },
};
export const twistOf = (mode) => Object.hasOwn(twists, mode) ? twists[mode] : null;
export const titleOf = (mode) => { const t = twistOf(mode); return !t ? "" : t.short === t.kind || t.group === "Party modes" ? t.short : t.kind + " " + t.short; };
