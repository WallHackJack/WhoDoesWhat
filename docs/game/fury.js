// The Fury warrior: Fury's own abilities, the bars, and what the standard build gives.
// The build is the one github.com/wowsims/forever uses for Fury, 18 points in Arms and 33 in Fury
// (30303213102-050530035122100231). Its numbers are the game's own:
//   Arms: Improved Heroic Strike 3 (3 less rage), Improved Rend 3 (35%), Improved Tactical Mastery 3 (keeps 15 more),
//     Improved Overpower 2, Anger Management, Deep Wounds 3 (60%), Spearing Strike, Impale 2 (critical abilities 20% more on top)
//   Fury: Cruelty 5, Unbridled Wrath 5 (60%), Furious Precision 3 (10% hit), Enrage 3 (6%, not shown separately for critical hits),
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
  'Bloodthirst': { art: 23894, cost: 30, cd: 6, foe: 1, use: (g) => { if (g.war.hit('Bloodthirst', 515)) g.war.buff('Bloodthirst', 10); } }, // the buff: runs 10% faster
  'Reckless Swings': { art: 1329555, cd: 15, hush: 1, use: (g) => { g.war.pay(422); g.war.buff('Reckless Swings', 8); g.P.buffs['Reckless Swings'].n = 4; } },
  'Death Wish': { art: 12328, cost: 10, cd: 180, hush: 1, use: (g) => g.war.buff('Death Wish', 30) },
  'Spearing Strike': { art: 1310222, cd: 15, foe: 1, stance: ['Battle Stance'], use: (g) => { g.war.hit('Spearing Strike', 200); g.war.gain(15, 'Spearing Strike'); } },
};
G.FURY = { TALENTS, OWN };
})(globalThis.GAME);
