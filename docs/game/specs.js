// The specs one can play. Each has a file of its own (rogue.js), read before the fight; a class with several specs keeps what they share in one file and has a small one for each.
// What each of its hits looks like on the enemy is a line in LOOK, hits.js.
// To add one: put its file in G.SPECFILES (a shared class file first) and G.SPECS.<id> = { ... } in it. The menu lists G.SPECS by itself. Nothing in sim.js, hud.js, view.js or grade.js should name a class.
//
// What a spec has to have:
//   id, cls, spec     'subtlety', 'Rogue', 'Subtlety': the site's own names. role: melee, ranged, healer or tank (a tank gets tank.js, which says at its top what the spec owes it). body, race: how they look (../replay/raiders.js). hp: their health.
//   powers            { energy: { max, start, gain, label } }: every resource they own; each is P.<name>. gain = how much a second, a number or (P, t) => number, less than 0 drains it. hud.js has colors for energy, mana and rage.
//   power             the one the big bar shows and abilities cost unless they say otherwise (a.power): a name, or (P) => name for a druid's forms. also: (P) => name of one for the thin bar under it, or ''.
//   abilities, bars, watch   as in rogue.js. watch: the two rows of squares under the resource bar, the most important in the middle. pages: { cat: [44 names] } = other abilities on the same buttons and keys while page(P) says 'cat' (null in the list = the first page's, '' = nothing).
//   sim(g, s)         their rules, see below.
// What it can have: files: scripts read after sim.js (caster.js), late: after everything (../replay/spec-rogue.js), points: true (combo points), near: how far from the boss they start (6), gcd (1.5 seconds), talents: a comment is enough, nobody picks them,
//   dots: [[key in g.wounds[u], picture]] for the target's frame, pics: { name: spell number } for damage that is no ability, ready: (P) => [[title, ability for its picture, color, { from, to } or null]] = procs beside the bar,
//   called: { ability: what a log calls it }, grade: { kit: Set, gear, wounds: { key: name }, detail(x, book) } for the live grade (grade.js), burst(g) = how hot the coin burns, 1 = alight, without it by damage; no `grade` = no coin,
//   view(g, { scene, marks, glow, dust, figs, raid, units }) => { draw(t, ctx) } for what only they show in the fight, hud(g, { $, make, raid, num, spell, auras }) => { update(t) } for frames of their own (own: true in what it gives back = hud.js leaves #raid alone),
//   woes: { ability: title } = whose misses are bad luck worth an award on the end card (awards.js), with that award's name; openers, finishers and whatever waits 10 seconds or more count without being named. Other bad luck: g.unlucky(name, line, title). Never graded.
//   idle: [names] = abilities of the class, or of everybody, that do nothing at all for this spec in this game: they aren't in it, so no bar has them, nor do kept and imported ones (G.can, bars.js).
//   big: [potion, trinket, trinket] = what is on Shift+3, Shift+4 and Shift+5 (bars.js): the same kind of thing on the same key for every spec. Put the same on those keys in `bars`. The player can wear other trinkets instead (trinkets.js).
//   gone, moved: abilities that left the first bars, and what went to another key then: kept bars follow once (bars.js, warriors' stances).
//   meter: { title, word, rows: (g) => [[amount, raider]], mine: (g) => amount } instead of the damage.
//
// An ability: turns: (P, g) => the name of another one its button is for now, like a macro (Shred is Ravage while prowling). art = a spell's picture by number, or icon = one by name. cost, power (which resource, if not the main one), cd (seconds), group (shares its cooldown), count (how many one has), tag, says (the tooltip's 'Instant' in other words).
//   gcd: false = off the global cooldown, a number = its own. foe: 1 = needs an enemy, far: yards (5 = melee). back: from behind. open: needs stealth. ends: needs combo points. calm: not in combat. hush: neither breaks stealth nor starts the fight.
//   next: 1 = waits for the next swing, with lit = it is waiting: the button stays bright until then and it pops up beside the bar.
//   aid: 1 = goes to a raider (healing.js). cast, channel: caster.js (every spec has it). aim: { far, r } = goes to a place on the floor that the player picks with the mouse: bombs.js.
//   shared: seconds the others of its group wait, if that isn't its own cooldown.
//   immune: bosses are; holds: seconds = such a one stuns adds. dagger, no: 'text' = never goes off. bare: no log, grade or rule of the spec hears of it. lit: (P, g) => its button is lit. runs: (P, g) => it is on and goes by itself: a dashed line runs round its button, as round what WoW casts by itself. use(g, points, on) = what it does; on = the raider it goes to, if g.press got one.
//
// sim(g, s) gives back (all but crit can be left out), s = { wound (a hit on the player), deal, miss, roll, tell, near, living, pos, any, clamp, units, raid, me, plan }; how the raid plays is g.flawless, g.random, g.lucky, which can change in the middle of a fight:
//   reset(P): their own fields of P. crit(name): the chance of one. might(name): what all damage is multiplied by. speed(): running speed, 1 = as everybody. haste(): the global cooldown is divided by it.
//   press(a, on): true if they dealt with a press themselves (a cast began); g.fire(a, on) then lets it go off. why(a, on): a reason of their own against it, '' if none, ' ' = wait like for the global cooldown. look(a): how its button shows that ('no', 'off', 'poor' or '').
//   cost(a, n): the cost on second thought. paid(a): it is paid. after(a): it went off. opens(a): an `open` ability works without stealth. landed(u, name, o): after each strike that landed. missed(name, paid): after one that didn't. slips(name) => { miss, dodge, parry } = how often that ability or 'Melee' fails, parry from the front only (nothing: the usual 3%, white hits by swings()).
//   swing(hand, u): true = this white hit is theirs (Heroic Strike), swings(): white hits, { hands: [[key in P, every, damage, chance to miss]], quick } or null. struck(hand): after each that landed.
//   tick(t, dt): each step, before the global cooldown lets a waiting press go. moved(own): the player ran (own = yards a second of their own running). late(t): after everything, their own bleeds and debuffs. running(w): { ability: { from, to } } for the cooldown row.
//   A spec with health() also says who of the raid dies: the log's deaths are left out then (healing.js has all of this for healers).
//   hots: [[heal over time, picture, color]] (healers): each has a place of its own on the raid frames (frames.js), with the seconds it has left.
//   guard(n, by): what is left of a hit on them. dying(by): true = not dead yet (Spirit of Redemption). heals(t): true = the healing on the player is theirs, not the healers' in sim.js. harm(i, share, by): true = a hit on a teammate is theirs. health(m, t, dt, hp): a teammate's health, 0 to 1, hp = the one from the log.
//
// What an ability can call on g: strike(name, n, o) = a hit on the target that can miss and crit (o: sure, school, on, times = how much a crit does, 2), land(name) = only whether it hits, dot(key, name, len, every, n, o) = damage over time that sim.js runs (o: crit, times),
//   bleed(...) = the same, run by the spec's own late(). mark(key, len), gain(n) points on the target (P.points = those it has, another target's are gone then), energy(n), give(kind, n) any resource, buff(name, len, n), heal(n, name) yourself, hide(name, len) and show() stealth, free() out of a root, act() = the figure swings,
//   deal(u, n, name, { big, tick, extra }) and miss(u, name, 'Resist') plain, far(u), facing(u), behind(u), state(units[u], t) = where it is, keep(x, z, m) = a place inside the walls, life(units[u]) 0 to 1.
//   high(u) = it hangs in the air, out of reach of weapons. fear(len, name, picture) = the player runs in fear (sim's fearless(): true = can't be frightened now; an ability with fearless: 1 can be pressed in fear and ends it).
//   P.busy = until when presses wait although the global cooldown is over, P.casting = { from, to } holds the figure's hands up, P.run = { x, z, v, done } runs them there in a straight line, P.body = 'cat' is another figure, P.lying = they lie on the floor without being dead.
(function (G) {
'use strict';
G.SPECFILES = [
  'rogue.js',
  'warrior.js', 'fury.js', 'prot.js',
  'druid.js', 'feral.js', 'balance.js', 'resto.js', 'guardian.js',
  'mage.js', 'arcane.js',
  'priest.js', 'holy.js', 'shadow.js',
  'hunter.js', 'marksman.js',
  'warlock.js', 'affliction.js',
  'paladin.js', 'retribution.js',
  'shaman.js', 'enhancement.js',
];
G.SPECS = {};
// What anybody can have on their bars.
const PASSIVE = 'It works by itself';
G.KIT = {
  'Shadowmeld': { art: 9913, cd: 120, gcd: false, use: (g) => g.hide('Shadowmeld', 1e9), hush: 1 },
  "Elune's Light": { art: 24907, cd: 180, gcd: false, use: (g) => g.buff("Elune's Light", 15), hush: 1 },
  'Healing Potion': { icon: 'inv_potion_54', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.heal(1050 + Math.random() * 700, 'Healing Potion'), hush: 1 },
  'Major Healthstone': { icon: 'inv_stone_04', cd: 120, gcd: false, count: 1, use: (g) => g.heal(1200, 'Major Healthstone'), hush: 1 },
  'Greater Shadow Protection Potion': { icon: 'inv_potion_23', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => { g.buff('Greater Shadow Protection Potion', 3600); g.P.shield = 1950 + Math.random() * 1300; }, hush: 1 },
  'Major Frenzy Potion': { art: 1251940, cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.buff('Major Frenzy Potion', 30), hush: 1 },
  'Major Spellblasting Potion': { icon: 'inv_potione_4', cd: 120, gcd: false, group: 'potion', count: 5, about: 'Increases spell damage by 47 for 30 seconds.', use: (g) => g.buff('Major Spellblasting Potion', 30), hush: 1 },
  // Trinkets (worn: 1): one wears two of them (trinkets.js). item: its name if the ability has another; the picture is the item's. gives: what it has on it all the time (trinkets.js). Those of a group make each other wait `shared` seconds;
  // times, groups and how often the passive ones go off are from the item database of github.com/wowsims/forever, checked against logs. PASSIVE: nothing to press.
  'Talisman of Ascendance': { icon: 'inv_misc_gem_pearl_04', cd: 60, gcd: false, worn: 1, group: 'trinket', shared: 20, about: 'For 20 seconds each of your next 5 damage or healing spells adds 40 spell damage and 75 healing to those after it. Gone after the sixth.', use: (g) => { g.buff('Talisman of Ascendance', 20); g.P.buffs['Talisman of Ascendance'].n = 0; }, hush: 1 },
  "Blackhand's Breadth": { icon: 'inv_misc_armorkit_09', cd: 300, gcd: false, worn: 1, group: 'trinket', shared: 20, use: (g) => g.buff("Blackhand's Breadth", 20), hush: 1 },
  'Eye of the Beast': { icon: 'inv_jewelry_talisman_08', cd: 300, gcd: false, worn: 1, group: 'trinket', shared: 20, use: (g) => g.buff('Eye of the Beast', 20), hush: 1 },
  'Analyzing Weaknesses': { item: 'Weakness Analyzer', icon: 'inv_misc_blizzcon09_graphicscard', cd: 360, gcd: false, worn: 1, group: 'trinket', shared: 20, gives: { sp: 18, heal: 18 }, use: (g) => g.buff('Analyzing Weaknesses', 20), hush: 1 },
  'Serenity Field': { icon: 'inv_misc_enggizmos_36', cd: 360, gcd: false, worn: 1, group: 'trinket', shared: 15, gives: { sp: 7, heal: 21 }, about: 'Increases your spirit by 72 for 15 seconds: mana comes back faster.', use: (g) => g.buff('Serenity Field', 15), hush: 1 },
  'Molten Heart of the Mountain': { icon: 'inv_misc_gem_ruby_01', cd: 300, gcd: false, worn: 1, group: 'trinket', shared: 15, about: 'Increases attack power by 55 for 15 seconds.', use: (g) => g.buff('Molten Heart of the Mountain', 15), hush: 1 },
  'Chained Essence of Eranikus': { icon: 'inv_stone_03', cd: 600, gcd: false, worn: 1, group: 'trinket', shared: 20, about: 'A cloud of poison where you stand, for 20 seconds: 140 Nature damage every 2 seconds to each enemy in it.', use: (g) => g.trinkets.cloud() },
  'Damage Sigmoid': { item: 'Adaptive Combat Assistant', icon: 'inv_engineering_90_lightningbox', cd: 300, gcd: false, worn: 1, group: 'trinket', shared: 15, gives: { exp: 1.1 }, about: 'Absorbs 450 damage for 15 seconds. If it breaks before that, it deals 90 to 110 Nature damage to all enemies in melee range. 11 expertise all the time: enemies dodge and parry you 1.1% less.', use: (g) => { g.buff('Damage Sigmoid', 15); g.P.sigmoid = 450; }, hush: 1 }, // what it takes and its burst: sim.js
  'Burst of Knowledge': { icon: 'inv_jewelry_amulet_07', cd: 360, gcd: false, worn: 1, group: 'relief', shared: 10, use: (g) => g.buff('Burst of Knowledge', 10), hush: 1 }, // g.cost in sim.js
  'Second Wind': { icon: 'inv_jewelry_talisman_06', cd: 900, gcd: false, worn: 1, group: 'relief', shared: 10, gives: { sp: 5, heal: 15 }, use: (g) => g.buff('Second Wind', 10), hush: 1 }, // the mana: sim.js
  'Mindtap': { item: 'Mindtap Talisman', icon: 'inv_battery_02', cd: 420, gcd: false, worn: 1, group: 'relief', shared: 10, use: (g) => g.buff('Mindtap', 10), hush: 1 }, // the mana: sim.js. What it takes off intellect afterwards isn't counted
  'Behemoth Bones': { icon: 'inv_misc_bone_01', cd: 300, gcd: false, worn: 1, group: 'relief', shared: 20, gives: { ap: 34 }, about: 'Heals you for 480 to 530. 34 attack power all the time.', use: (g) => g.heal(480 + Math.random() * 50, 'Behemoth Bones'), hush: 1 },
  'Sanctified Orb': { icon: 'inv_misc_gem_pearl_04', cd: 300, gcd: false, worn: 1, gives: { sp: 15, heal: 15 }, use: (g) => g.give('mana', 319 + Math.random() * 42), hush: 1 },
  'Cannonball Runner': { icon: 'inv_misc_bomb_04', cd: 300, gcd: false, worn: 1, group: 'trinket', shared: 10, gives: { hit: .5 }, about: 'Puts a cannon in front of you for 10 seconds. It fires at the enemies there, 85 to 139 Holy damage to each.', use: (g) => g.bombs.cannon() }, 'Cannon Fire': { art: 17501, no: ' ' }, // bombs.js
  'Hand of Justice': { icon: 'inv_jewelry_talisman_01', worn: 1, no: PASSIVE, says: 'Passive', gives: { ap: 12 }, about: 'Each hit with your weapon has a 1% chance of an extra attack.' },
  'Heart of Wyrmthalak': { icon: 'inv_misc_gem_bloodstone_01', worn: 1, no: PASSIVE, says: 'Passive', about: 'Your hits with weapons sometimes deal 112 to 168 Fire damage.' },
  'Darkmoon Card: Maelstrom': { icon: 'inv_misc_ticket_tarot_maelstrom_01', worn: 1, no: PASSIVE, says: 'Passive', about: 'Your hits with a melee weapon sometimes deal 200 to 300 Nature damage.' },
  'Highborne Research Tablet': { icon: 'inv_misc_stonetablet_10', worn: 1, no: PASSIVE, says: 'Passive', about: 'Your hits with weapons often deal about 75 Arcane damage.' },
  'Cleansed Vilebranch Medallion': { icon: 'inv_misc_coin_09', worn: 1, no: PASSIVE, says: 'Passive', gives: { ap: 14, hit: .7 }, about: '14 attack power and 0.7% to hit.' },
  'Cleansed Vilebranch Icon': { icon: 'inv_misc_coin_08', worn: 1, no: PASSIVE, says: 'Passive', gives: { sp: 8, heal: 8, crit: .5 }, about: '8 spell damage and healing and 0.5% to crit.' },
  'Briarwood Reed': { icon: 'inv_misc_root_02', worn: 1, no: PASSIVE, says: 'Passive', gives: { sp: 15, heal: 15 }, about: '15 spell damage and healing.' },
  'Draconic Infused Emblem': { icon: 'inv_jewelry_talisman_09', worn: 1, no: PASSIVE, says: 'Passive', about: 'Each harmful spell has an 8% chance of 35 more spell damage for 10 seconds.' },
  'Prism of Duality': { icon: 'ability_druid_eclipse', worn: 1, no: PASSIVE, says: 'Passive', gives: { hit: 1.2 }, about: 'Harmful spells sometimes deal 123 to 185 Nature or Arcane damage. 1.2% to hit.' },
  'Darkmoon Card: Blue Dragon': { icon: 'inv_misc_ticket_tarot_bluedragon_01', worn: 1, no: PASSIVE, says: 'Passive', about: 'Each spell has a 3% chance of 150 spirit for 15 seconds: mana comes back faster.' },
  "Royal Seal of Eldre'Thalas": { icon: 'inv_jewelry_talisman_10', worn: 1, no: PASSIVE, says: 'Passive', seal: 1, about: 'The one of your class: a little of what its specs hit or heal with.' },
  'Rewind': { icon: 'ability_evoker_rewind', gcd: false, hush: 1, says: 'Free, also when dead', about: 'Puts the whole fight back to 6 seconds earlier. Again for 6 more. Ctrl+Z does it too.', use: () => 0 }, // rewind.js does it
  'Juju Flurry': { icon: 'inv_misc_monsterscales_17', cd: 60, gcd: false, about: 'Your weapon swings 3% faster for 20 seconds. Shares its cooldown with nothing.', use: (g) => { g.buff('Juju Flurry', 20); g.P.jujued = true; }, hush: 1 },
  'Juju Might': { icon: 'inv_misc_monsterscales_07', cd: 60, gcd: false, about: '40 attack power for 10 minutes, with a bow or gun too.', use: (g) => g.buff('Juju Might', 600), hush: 1 }, // counted in trinkets.js, like the Guile's crits (half a percent)
  'Juju Guile': { icon: 'inv_misc_monsterscales_13', cd: 60, gcd: false, about: '30 intellect for 30 minutes: 450 more mana at most and a few more crits. Use it before the pull, so that the new mana is there from the start.', use: (g) => { const more = !g.P.buffs['Juju Guile'] && !g.fighting(); g.buff('Juju Guile', 1800); if (more) g.P.mana = Math.min(g.most('mana'), g.P.mana + 450); }, hush: 1 },
  'Always Crit': { icon: 'ability_warrior_savageblow', gcd: false, hush: 1, bare: 1, says: 'Free', about: 'Everything that can be a critical hit or heal is one, until you press it again. Fights with it set no records.', runs: (P) => P.sure, use: (g) => { g.P.sure = !g.P.sure; g.P.helped = true; } }, // not in the real game; helped: it was on in this fight
  'Goblin Sapper Charge': { icon: 'spell_fire_selfdestruct', cd: 300, group: 'bomb', shared: 60, gcd: false, count: 5, use: (g) => g.bombs.sapper() },
  'SAF-T Clever Dynamite': { icon: 'inv_misc_bomb_06', cd: 60, group: 'bomb', gcd: false, count: 5, far: 30, aim: { far: 30, r: 5 }, cast: 1, moves: 1, begin: (g) => g.show(), use: (g, n, at) => g.bombs.toss('SAF-T Clever Dynamite', at) },
};
// What those of them do to every hit: more crits, more damage.
G.sure = (P) => (P.sure ? 9 : 0); /* Always Crit: for what goes by a chance of its own */ G.kitCrit = (P) => G.sure(P) + (P.buffs["Elune's Light"] ? .1 : 0) + (P.buffs["Blackhand's Breadth"] ? .05 : 0) + (P.buffs['Analyzing Weaknesses'] ? .05 : 0); G.kitMight = (P) => (P.buffs['Major Frenzy Potion'] ? .05 : 0);
// Spell damage (or healing) from the potion and the talisman: a spec adds it to each of its spells by that spell's share. P.drew: somebody asked, so what is being cast is a damage or healing spell and counts for the talisman
// (sim.js, caster.js). P.lent: a channel keeps what it began with.
const TALISMAN = 'Talisman of Ascendance'; G.ascended = (P) => (P.buffs[TALISMAN] ? P.buffs[TALISMAN].n : 0);
G.kitSpell = (P, heals) => { P.drew = true; return (P.lent ?? G.ascended(P)) * (heals ? 75 : 40) + (!heals && P.buffs['Major Spellblasting Potion'] ? 47 : 0) + (P.buffs['Draconic Infused Emblem'] ? 35 : 0); };
G.ascend = (P) => { const b = P.buffs[TALISMAN]; if (!b) return; if (b.n >= 5) delete P.buffs[TALISMAN]; else b.n++; };
// What Serenity Field's 72 spirit (and the Blue Dragon's 150) give, in mana a second outside of casting.
G.serene = (P, n) => (P.buffs['Serenity Field'] ? n : 0) + (P.buffs['Darkmoon Card: Blue Dragon'] ? n * 150 / 72 : 0);
G.EFFECTS = { 'Juju Flurry': { haste: .03, len: 20 }, 'Major Frenzy Potion': { might: .05, len: 30 }, 'Mighty Rage Potion': { might: .03, rage: 60, len: 20 } }; // the same for the report's estimates (../worth.js), where the game differs from what the text says
// Everything a spec can do: its own and what everybody has, without what does nothing for it and the trinkets it doesn't wear.
// Which Juju a spec has, on Shift+C (bars.js): the Flurry is only for swings, so hunters have the Might, and casters and healers the Guile.
G.juju = (s) => (s.cls === 'Hunter' ? 'Juju Might' : s.role === 'healer' || (s.big || []).includes('Major Spellblasting Potion') ? 'Juju Guile' : 'Juju Flurry');
G.can = (s) => { const all = { ...G.KIT, ...s.abilities }; for (const n of s.idle || []) delete all[n]; const on = G.trinkets.of(s); for (const n in all) if (all[n].worn && !on.includes(n)) delete all[n]; for (const n in all) if (/^Juju /.test(n) && n !== G.juju(s)) delete all[n]; return all; };
// Play this one.
G.use = (id) => {
  const s = G.spec = G.SPECS[id] || Object.values(G.SPECS)[0], A = G.ABILITIES = G.can(s); for (const n in A) A[n].name = n;
  // The eight buttons over the bars: F1 to F9 without F5, which reloads the page. Only a button without a key gets one, and only a key nobody has.
  G.topKeys = (l) => { ['F1', 'F2', 'F3', 'F4', 'F6', 'F7', 'F8', 'F9'].forEach((k, i) => { const q = l[36 + i]; if (q && !q[1] && !l.some((o) => o[1] === k)) q[1] = k; }); };
  G.WATCH = s.watch.map((row) => G.trinkets.dress(s, row).filter((n) => !G.KIT[n] || !G.KIT[n].worn || !G.KIT[n].no || G.trinkets.shows(n))); G.BARS = s.bars.map(([n, k]) => [G.trinkets.dress(s, [n])[0], k]);
  // The grade asks only for trinkets that are worn. Those for damage that take another's place are asked for like it.
  if (s.grade && s.grade.kit) { const q = s.grade, on = G.trinkets.of(s); q.all = q.all || q.kit; q.kit = new Set([...q.all].filter((n) => !(G.KIT[n] || {}).worn || on.includes(n))); for (const n of ["Blackhand's Breadth", 'Eye of the Beast', 'Analyzing Weaknesses']) if (on.includes(n)) q.kit.add(n); q.had = q.had || q.gear || []; q.gear = q.had.filter((x) => x[0] !== 13965 || on.includes("Blackhand's Breadth")); }
  while (G.BARS.length < 44) G.BARS.push(['', '']); s.color = WDW.CLASSES[s.cls].color; return s;
};
const PIC = '../art/spells/';
// The picture of an ability, a buff or a boss's ability, by its name. One that has none yet gets the game's red question mark (spell picture 134400, also for a boss's `art`), never a stand-in.
G.art = (n, all = G.ABILITIES) => {
  if (!n) return ''; const a = all[n]; if (a && a.art) return `${PIC}${a.art}.webp`; if (a && a.icon) return `../art/icons/${a.icon}.webp`;
  const k = G.boss && G.boss.art && G.boss.art[n] || G.spec && G.spec.pics && G.spec.pics[n]; return k ? `${PIC}${k}.webp` : G.trinkets && G.trinkets.face(n) || `${PIC}${WDW.spellNumber(n) || 134400}.webp`;
};
})(globalThis.GAME = globalThis.GAME || {});
