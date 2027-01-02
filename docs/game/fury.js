// The Fury warrior: Fury's own abilities, the bars, and what the standard build gives.
// The build is the one github.com/wowsims/forever uses for Fury, 18 points in Arms and 33 in Fury
// (30303213102-050530035122100231). Its numbers are the game's own:
//   Arms: Improved Heroic Strike 3 (3 less rage), Improved Rend 3 (35%), Improved Tactical Mastery 3 (keeps 15 more),
//     Improved Overpower 2, Anger Management, Deep Wounds 3 (60%), Spearing Strike, Impale 2 (critical abilities 20% more on top)
//   Fury: Cruelty 5, Unbridled Wrath 5 (60%), Furious Precision 3 (10% hit), Enrage 3 (6%; its larger bonus after a critical hit taken is left out),
//     Dual Wield Specialization 5 (off hand: 25% damage, 50% rage), Reckless Swings, Improved Execute 2 (5 less rage),
//     Improved Berserker Rage 2 (10 rage), Death Wish, Improved Whirlwind 2 (2 s sooner, 30% more on the closest), Flurry 3 (30%), Bloodthirst
(function (G) {
'use strict';
const TALENTS = {
  crit: .27, hard: 2.2, flurry: .3, deep: true, enrage: .06, wrath: .6, off: 1.5, whirl: 1.3, rend: 1.35, keep: 15, calm: 1.5, berserker: 10,
  miss: .09, speed: [2.3, 1.8], white: [219, 119], // a guess: the weapons' speeds. The rest is from the log
  cost: { 'Heroic Strike': -3, Execute: -5 }, cd: { Whirlwind: -2 },
};
const OWN = {
  'Bloodthirst': { art: 23894, cost: 30, cd: 6, foe: 1, use: (g) => { if (g.war.hit('Bloodthirst', 515)) g.buff('Bloodthirst', 10); } }, // the buff: runs 10% faster
  'Reckless Swings': { art: 1329555, cd: 15, hush: 1, use: (g) => { g.war.pay(422); g.buff('Reckless Swings', 8, 4); } },
  'Death Wish': { art: 12328, cost: 10, cd: 180, hush: 1, use: (g) => g.buff('Death Wish', 30) },
  'Spearing Strike': { art: 1310222, cd: 15, foe: 1, stance: ['Battle Stance'], use: (g) => { g.war.hit('Spearing Strike', 200); g.war.gain(15); } },
};
const A = {}; for (const [n, a] of Object.entries({ ...G.WARRIOR, ...OWN })) A[n] = { ...a, ...(a.cost && { cost: a.cost + (TALENTS.cost[n] || 0) }), ...(a.cd && { cd: a.cd + (TALENTS.cd[n] || 0) }) };
const WATCH = [['Bloodrage', 'Berserker Rage', 'Reckless Swings', 'Bloodthirst', 'Whirlwind', 'Death Wish', 'Recklessness', "Elune's Light"], ['Intercept', 'Battle Shout', 'Enrage', 'Flurry', 'Mighty Rage Potion', "Blackhand's Breadth", 'Cannonball Runner', 'Juju Flurry', 'Sunder Armor', 'Pummel']];
// Ours, after the way WallhackJack's rogue is laid out: what is pressed most on the side buttons and round W. No stances: abilities change to theirs by themselves (warrior.js).
const BARS = [
  ['Overpower', 's-KeyQ'], ['Spearing Strike', 's-KeyE'], ['Pummel', 's-KeyR'], ['Intercept', 's-KeyF'], ['Major Healthstone', 's-Digit1'], ['Healing Potion', 's-Digit2'], ['Mighty Rage Potion', 's-Digit3'], ["Blackhand's Breadth", 's-Digit4'], ['Recklessness', 'Digit5'], ['Cannonball Runner', 's-Digit5'], ['', 's-WU'], ['Goblin Sapper Charge', 'WU'],
  ['Execute', 'KeyQ'], ['Reckless Swings', 'KeyE'], ['Heroic Strike', 'KeyR'], ['Cleave', 'KeyF'], ['Death Wish', 'Digit1'], ['Bloodrage', 'Digit2'], ['Berserker Rage', 'Digit3'], ["Elune's Light", 'Digit4'], ['Hamstring', 's-M5'], ['Bloodthirst', 'M5'], ['Charge', 's-M3'], ['Heroic Strike', 'M3'],
  ['Rend', 'KeyZ'], ['', 's-KeyZ'], ['Sunder Armor', 'KeyC'], ['', 's-KeyC'], ['Battle Shout', 'KeyV'], ['Retaliation', 's-KeyV'], ['', 'KeyB'], ['Shadowmeld', 's-KeyB'], ['Cleave', 's-M4'], ['Whirlwind', 'M4'], ['', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Greater Shadow Protection Potion', ''], ['Major Frenzy Potion', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''],
];
// What went to another key when the stances left the bars: [ability, from, to], for kept bars (bars.js).
const MOVED = [['Overpower', 'KeyZ', 's-KeyQ'], ['Spearing Strike', 's-KeyZ', 's-KeyE'], ['Intercept', 'Digit4', 's-KeyF'], ["Elune's Light", 'KeyX', 'Digit4'], ['Rend', 'KeyB', 'KeyZ']];
G.SPECS.fury = {
  id: 'fury', woes: { 'Execute': 'Stay of execution', 'Bloodthirst': 'Still thirsty' }, cls: 'Warrior', spec: 'Fury', role: 'melee', body: 'plate', race: 'Night Elf', hp: 9000, gcd: 1.5, power: 'rage', powers: { rage: { max: 100, start: 0, label: 'Rage' } },
  abilities: A, bars: BARS, gone: G.STANCES, moved: MOVED, big: ['Mighty Rage Potion', "Blackhand's Breadth", 'Cannonball Runner'], watch: WATCH, files: ['blows.js'], called: { 'Mighty Rage Potion': 'Mighty Rage' }, pics: { 'Deep Wound': 412613, 'Windfury Totem': 10610 },
  dots: [['sunder', 11597], ['rend', 1777], ['deep', 412613]], ready: G.warriorReady,
  grade: { kit: new Set(["Elune's Light", "Blackhand's Breadth"]), gear: [[13965, 0, 0, 0]], wounds: { rend: 'Rend', sunder: 'Sunder Armor' } },
  sim: (g, s) => G.warrior(g, TALENTS, s),
  hud: (g, { view }) => ({ update: G.blows(g, view).draw }),
};
})(globalThis.GAME);
