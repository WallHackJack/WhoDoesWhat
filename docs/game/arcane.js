// The Arcane mage, as the mages in the logs play it: 32 points in Arcane, 16 in Fire, 3 in Frost.
(function (G) {
'use strict';
const TALENTS = {
  'Improved Channeling': 5, 'Arcane Subtlety': 2, 'Arcane Concentration': 5, 'Missile Barrage': 2, 'Arcane Impact': 3, 'Arcane Blast': 1, 'Arcane Meditation': 3, 'Arcane Wrath': 1, 'Presence of Mind': 1, 'Arcane Mind': 5, 'Arcane Instability': 3, 'Arcane Power': 1,
  Incineration: 5, Accelerant: 2, Ignite: 5, Pyroblast: 1, 'Improved Fire Blast': 2, 'Heating Up': 1, Precision: 3,
};
const T = G.mageTalents(TALENTS), F = G.mageFight, ARCANE = 64, FIRE = 4;
const A = { ...G.mageSpells(T),
  // Each one makes the next dearer by its whole price and all spells stronger, up to four times; all gone 18 seconds after the first.
  'Arcane Blast': { art: 1239700, harm: 1, cost: (g) => F.price(182)(g) * (1 + F.stacks(g)), cast: F.slow(1.5), foe: 1, far: 30, use: (g) => { F.pile(g, 'Arcane Blast', 18, 4); F.barrage(g, 1); F.hit(g, g.P.foe, 'Arcane Blast', ARCANE, 269, .429); } },
  'Arcane Wrath': { art: 1297905, harm: 1, cost: F.price(395), cast: F.slow(3.5 - T.quicker), cd: 6, foe: 1, far: 30, use: (g) => { F.barrage(g, .5); F.send(g, 'Arcane Wrath', 24, (u, o) => F.hit(g, u, 'Arcane Wrath', ARCANE, 537, 1, { ...o, sp: o.sp + .05 * G.MAGE.mana })); } },
  // Six seconds, a quarter less for each Heating Up.
  'Pyroblast': { art: 17924, harm: 1, cost: F.price(440), cast: (g) => F.slow(6 * (1 - .25 * F.heat(g)))(g), foe: 1, far: 35, use: (g, _, c) => { if (!c || c.time > 0) delete g.P.buffs['Heating Up']; F.send(g, 'Pyroblast', 24, (u, o) => { if (F.hit(g, u, 'Pyroblast', FIRE, 647, 1, o)) g.wounds[u].pyro = { name: 'Pyroblast', art: 17924, from: g.t, to: g.t + 12.05, next: g.t + 3, every: 3, n: (53 + .15 * o.sp) * o.hot }; }); } },
  'Presence of Mind': { art: 12043, cd: 180, gcd: false, use: (g) => g.buff('Presence of Mind', 3600), hush: 1 },
  'Arcane Power': { art: 12042, cd: 180, gcd: false, use: (g) => g.buff('Arcane Power', 15), hush: 1 },
};
G.arcane = { TALENTS, T, A };
})(globalThis.GAME);
