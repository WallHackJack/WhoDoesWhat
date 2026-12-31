// The Subtlety rogue: what the player can press, what it costs and what it does. Damage, costs and
// times were worked out from combat logs; the bars and their keys are laid out as WallhackJack's are in game.
(function (G) {
'use strict';
const SHARE = [0, .28, .46, .64, .82, 1], RUP = [0, .72, .79, .86, .93, 1];
// Costs and ranges are from the game's own data with his talents on top, checked against his energy before and after each press in two logs.
// Boot Knife: a Shank makes the next finishing move 10 cheaper (g.cost). Dirty Deeds: Garrote and Cheap Shot cost 20 less, and Garrote works from the front.
// art: a spell's picture by number, or an icon by name. cost: energy. cd: seconds. gcd: false = off the global cooldown.
// open: needs stealth. back: from behind. ends: a finishing move. foe: needs a target within `far` yards (5, melee, if not said).
const A = {
  'Hemorrhage': { art: 16511, cost: 30, foe: 1, points: 1, use: (g) => { if (g.strike('Hemorrhage', 402)) { g.gain(1); g.mark('hemo', 15); } } },
  'Shank': { art: 1329549, cost: 5, cd: 10, foe: 1, use: (g) => { g.strike('Shank', 45, { sure: true, off: true }); g.gain(2); g.energy(25); g.P.knife = true; } },
  'Death Mark': { art: 1325758, cost: 25, cd: 10, foe: 1, far: 20, ends: 1, use: (g, n) => { g.deathMark(n, 3950 * SHARE[n]); g.spent(); } },
  'Rupture': { art: 11275, cost: 25, foe: 1, ends: 1, use: (g, n) => { if (g.land('Rupture')) { g.bleed('rupture', 'Rupture', 12 + n * 2, 2, 150 * RUP[n]); g.spent(); } } },
  'Garrote': { art: 11290, cost: 30, foe: 1, open: 1, use: (g) => { if (g.land('Garrote')) { g.bleed('garrote', 'Garrote', 27, 3, 178); g.gain(2); } } },
  'Eviscerate': { art: 11300, cost: 35, foe: 1, ends: 1, use: (g, n) => { if (g.strike('Eviscerate', [0, 331, 532, 734, 936, 1137][n] * .9)) g.spent(); } },
  'Slice and Dice': { art: 6774, cost: 25, foe: 1, far: 100, ends: 1, use: (g, n) => { g.buff('Slice and Dice', [0, 14, 18, 22, 26, 30][n]); g.spent(); } },
  'Ghostly Strike': { art: 14278, cost: 40, cd: 20, foe: 1, use: (g) => { if (g.strike('Ghostly Strike', 311)) { g.gain(1); g.buff('Ghostly Strike', 7); } } },
  'Premeditation': { art: 6215, cd: 120, foe: 1, far: 20, gcd: false, use: (g) => g.gain(2), hush: 1 },
  'Preparation': { art: 11740, cd: 600, use: (g) => g.refresh('Preparation'), hush: 1 },
  'Vanish': { art: 1857, cd: 210, gcd: false, use: (g) => g.hide('Vanish', 10), hush: 1 },
  'Shadowmeld': { art: 9913, cd: 120, gcd: false, use: (g) => g.hide('Shadowmeld', 1e9), hush: 1 },
  'Stealth': { art: 1787, cd: 10, gcd: false, calm: 1, use: (g) => (g.P.stealth ? g.show() : g.hide('Stealth', 1e9)), hush: 1 },
  'Sinister Strike': { art: 11294, cost: 40, foe: 1, points: 1, use: (g) => { if (g.strike('Sinister Strike', 380)) g.gain(1); } },
  'Backstab': { art: 16551, cost: 60, foe: 1, dagger: 1 }, 'Ambush': { art: 11269, cost: 60, foe: 1, open: 1, dagger: 1 },
  'Kick': { art: 1767, cost: 25, cd: 10, foe: 1, use: (g) => g.strike('Kick', 95) },
  'Gouge': { art: 1777, cost: 45, cd: 10, foe: 1, immune: 1 }, 'Kidney Shot': { art: 8643, cost: 25, cd: 20, foe: 1, ends: 1, immune: 1 }, 'Cheap Shot': { art: 1833, cost: 40, foe: 1, open: 1, immune: 1 },
  'Sap': { art: 11297, cost: 65, foe: 1, open: 1, immune: 1 }, 'Blind': { icon: 'spell_shadow_mindsteal', face: '◉', cost: 30, cd: 300, foe: 1, far: 10, immune: 1 }, 'Distract': { art: 1725, cost: 30, cd: 30, foe: 1, far: 30, immune: 1, hush: 1 },
  'Expose Armor': { art: 11198, cost: 25, foe: 1, ends: 1, no: 'A more powerful spell is already active' },
  'Feint': { art: 11303, cost: 20, cd: 10, foe: 1, use: () => 0 },
  'Sprint': { art: 11305, cd: 300, gcd: false, use: (g) => g.buff('Sprint', 15), hush: 1 },
  'Evasion': { art: 5277, cd: 300, gcd: false, use: (g) => g.buff('Evasion', 15) },
  "Elune's Light": { art: 24907, cd: 180, gcd: false, use: (g) => g.buff("Elune's Light", 15), hush: 1 },
  "Blackhand's Breadth": { art: 1318944, cd: 120, gcd: false, tag: 'T1', use: (g) => g.buff("Blackhand's Breadth", 20), hush: 1 },
  'Thistle Tea': { icon: 'inv_drink_milk_05', cd: 300, gcd: false, count: 1, use: (g) => g.energy(100), hush: 1 },
  'Healing Potion': { icon: 'inv_potion_54', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.heal(1050 + Math.random() * 700, 'Healing Potion'), hush: 1 },
  'Major Healthstone': { icon: 'inv_stone_04', cd: 120, gcd: false, count: 1, use: (g) => g.heal(1200, 'Major Healthstone'), hush: 1 },
  'Greater Shadow Protection Potion': { icon: 'inv_potion_23', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => { g.buff('Greater Shadow Protection Potion', 3600); g.P.shield = 1950 + Math.random() * 1300; }, hush: 1 },
  'Major Frenzy Potion': { art: 1251940, cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.buff('Major Frenzy Potion', 30), hush: 1 },
  'Crystal Charge': { art: 15239, cd: 60, foe: 1, far: 30, gcd: false, group: 'bomb', count: 10, use: (g) => g.strike('Crystal Charge', 450, { sure: true, school: 4 }) },
  'SAF-T Clever Dynamite': { art: 4068, cd: 60, foe: 1, far: 30, gcd: false, group: 'bomb', count: 5, use: (g) => g.strike('SAF-T Clever Dynamite', 400, { sure: true, school: 4 }) },
  'Find Herbs': { art: 2383, gcd: false, use: () => 0, hush: 1 }, 'Find Minerals': { art: 1302279, gcd: false, use: () => 0, hush: 1 },
};
for (const n in A) A[n].name = n;
G.ABILITIES = A; G.SHARE = SHARE;
G.art = (n) => { const a = A[n] || {}; return a.art ? `../art/spells/${a.art}.webp` : a.icon && !a.face ? `../art/icons/${a.icon}.webp` : ''; };
// The big and the small row of his cooldown display.
G.WATCH = [['Shank', 'Ghostly Strike', 'Premeditation', 'Preparation', 'Death Mark', 'Slice and Dice', 'Garrote', 'Rupture'], ['Sprint', 'Blind', 'Gouge', 'Kidney Shot', 'Kick', 'Feint', 'Evasion', 'Vanish']];
// 3 x 12 buttons, then 8 for potions and the like right above them: [ability, key]. s- = with Shift, M3 = the middle button, M4 and M5 = the side buttons (back, forward), WU and WD = the wheel.
G.BARS = [
  ['Expose Armor', 's-KeyQ'], ['Stealth', 's-KeyE'], ['Kick', 's-KeyR'], ['Kidney Shot', 's-KeyF'], ['Thistle Tea', 's-Digit1'], ['Shadowmeld', 's-Digit2'], ['', 's-Digit3'], ["Blackhand's Breadth", 's-Digit4'], ['Vanish', 'Digit5'], ['', 's-Digit5'], ['Find Herbs', 's-WU'], ['Crystal Charge', 'WU'],
  ['Eviscerate', 'KeyQ'], ['Ghostly Strike', 'KeyE'], ['Garrote', 'KeyR'], ['Gouge', 'KeyF'], ['Death Mark', 'Digit1'], ['Feint', 'Digit2'], ['Rupture', 'Digit3'], ['Sprint', 'Digit4'], ['Ambush', 's-M5'], ['Hemorrhage', 'M5'], ['Preparation', 's-M3'], ['Cheap Shot', 'M3'],
  ['Backstab', 'KeyZ'], ['Sinister Strike', 's-KeyZ'], ['Premeditation', 'KeyC'], ["Elune's Light", 's-KeyC'], ['Slice and Dice', 'KeyV'], ['Evasion', 's-KeyV'], ['Blind', 'KeyB'], ['Sap', 's-KeyB'], ['Distract', 's-M4'], ['Shank', 'M4'], ['Find Minerals', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['Major Frenzy Potion', ''], ['', ''], ['', ''], ['', ''], ['', ''],
];
})(globalThis.GAME);
