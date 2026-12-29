// Classes and specs: their colors, icons (the ones the addon uses, Data.lua) and how a
// combat log tells them apart. A log's COMBATANT_INFO gives a number for the class and
// the talents by node; each tree's nodes run on from one another, so where each tree
// starts is enough to see which has the most points. Talents added for Forever
// have numbers of their own and are left out.
(function (WDW) {
WDW.CLASSES = {
  Warrior: { id: 1491, color: '#C69B6D', trees: [[105923, 'Fury'], [105941, 'Arms'], [105959, 'Protection']],
    specs: { Fury: 'ability_warrior_innerrage', Arms: 'ability_warrior_savageblow', Protection: 'ability_warrior_defensivestance' } },
  Paladin: { id: 1486, color: '#F48CBA', trees: [[105318, 'Holy'], [105622, 'Protection'], [105691, 'Retribution']],
    specs: { Holy: 'spell_holy_flashheal', Protection: 'spell_holy_devotionaura', Retribution: 'spell_holy_auraoflight' } },
  Hunter: { id: 1485, color: '#AAD372', trees: [[104960, 'BeastMastery'], [104977, 'Survival'], [104996, 'Marksmanship']],
    specs: { BeastMastery: 'ability_hunter_beasttaming', Marksmanship: 'ability_marksmanship', Survival: 'ability_hunter_swiftstrike' } },
  Rogue: { id: 1488, color: '#FFF468', trees: [[105707, 'Assassination'], [105724, 'Combat'], [105743, 'Subtlety']],
    specs: { Assassination: 'ability_rogue_eviscerate', Combat: 'ability_rogue_slicedice', Subtlety: 'ability_stealth' } },
  Priest: { id: 1487, color: '#FFFFFF', trees: [[105817, 'Shadow'], [105834, 'Discipline'], [105851, 'Holy']],
    specs: { Discipline: 'spell_holy_wordfortitude', Holy: 'spell_holy_holybolt', Shadow: 'spell_shadow_shadowwordpain' } },
  Shaman: { id: 1489, color: '#0070DD', trees: [[104722, 'Restoration'], [104740, 'Enhancement'], [104758, 'Elemental']],
    specs: { Elemental: 'spell_nature_lightning', Enhancement: 'ability_shaman_stormstrike', Restoration: 'spell_nature_healingwavegreater' } },
  Mage: { id: 1482, color: '#3FC7EB', trees: [[105762, 'Frost'], [105780, 'Fire'], [105794, 'Arcane']],
    specs: { Arcane: 'spell_holy_magicalsentry', Fire: 'spell_fire_firebolt02', Frost: 'spell_frost_frostbolt02' } },
  Warlock: { id: 1490, color: '#8788EE', trees: [[105873, 'Destruction'], [105889, 'Demonology'], [105908, 'Affliction']],
    specs: { Affliction: 'spell_shadow_deathcoil', Demonology: 'spell_shadow_metamorphosis', Destruction: 'spell_shadow_rainoffire' } },
  // Bears and cats share a tree, so raid.js goes by what they cast.
  Druid: { id: 1484, color: '#FF7C0A', trees: [[104907, 'Restoration'], [104923, 'Balance'], [104938, 'Feral']],
    specs: { Balance: 'spell_nature_starfall', Feral: 'ability_druid_catform', Guardian: 'ability_racial_bearform', Restoration: 'spell_nature_healingtouch' } },
};
const names = Object.keys(WDW.CLASSES);
WDW.classOf = (id) => names.find((name) => WDW.CLASSES[name].id === id) || '';

// The spec with the most points in `talents` ([[node, points]]), or ''.
WDW.specOf = function (name, talents) {
  const trees = (WDW.CLASSES[name] || { trees: [] }).trees, points = trees.map(() => 0);
  const past = trees.length ? trees[trees.length - 1][0] + 20 : 0;
  for (const [node, count] of talents) {
    const i = trees.findLastIndex(([start]) => node >= start);
    if (i >= 0 && node < past) points[i] += count;
  }
  const most = Math.max(0, ...points);
  return most ? trees[points.indexOf(most)][1] : '';
};

// Maul, Swipe, Growl and Lacerate against Claw, Shred, Rake and Rip, by top rank and the
// ones just under it.
WDW.BEAR = [9881, 9880, 9908, 9754, 6795, 1235827];
WDW.CAT = [9850, 9849, 9830, 9829, 9904, 1824, 9896, 9894];

// The icon for a raider, or null when not even the class is known.
WDW.specIcon = (name, spec) => {
  const known = WDW.CLASSES[name];
  return known ? known.specs[spec] || 'classicon_' + name.toLowerCase() : null;
};
// "Beast Mastery Hunter", "Hunter" or "".
WDW.specName = (name, spec) => [spec.replace(/([a-z])([A-Z])/g, '$1 $2'), name].filter(Boolean).join(' ');
})(globalThis.WDW = globalThis.WDW || {});
