// The Marksmanship hunter, as most of those in the logs play it: with a pet, 39 points in Marksmanship, the rest in Beast Mastery and Survival.
(function (G) {
'use strict';
const T = G.hunterTalents({ Efficiency: 5, 'Mortal Shots': 5, 'Deadly Aspects': 5, 'Rapid Killing': 2, 'Rapid Recuperation': 2, 'Trueshot Aura': 1, 'Aimed Shot': 1, 'Sniper Shot': 1 }), H = G.HUNTER;
const A = { ...G.hunterSpells(),
  'Aimed Shot': H.shot(35, { art: 20904, cost: H.cost(310), cd: 6, group: 'volley', cast: H.slow(1.75), use: (g) => H.loose(g, 'Aimed Shot', 860) }),
  // Its three shots after it reach 10 yards farther; it has 10 more by itself.
  'Sniper Shot': H.shot(45, { art: 1310786, cost: H.cost(365), cd: 15, cast: H.slow(3.5), use: (g) => { H.loose(g, 'Sniper Shot', 980); g.buff('Sniper Shot', 10, 3); } }),
};
const WATCH = [['Aimed Shot', 'Sniper Shot', 'Arcane Shot', 'Serpent Sting', 'Rapid Fire', "Elune's Light", 'Quick Shots', 'Rapid Killing'], ['Feign Death', 'Explosive Trap', 'Volley', "Hunter's Mark", 'Freezing Trap', 'Disengage', "Blackhand's Breadth", 'Demonic Rune']];
// Nobody's own layout: what is pressed most is round W, A, S and D and on the side buttons, as on the rogue's bars (rogue.js says how keys are written).
const BARS = [
  ['Raptor Strike', 's-KeyQ'], ['Concussive Shot', 's-KeyE'], ['Wing Clip', 's-KeyR'], ['Freezing Trap', 's-KeyF'], ['Frost Trap', 's-Digit1'], ['Shadowmeld', 's-Digit2'], ['Immolation Trap', 's-Digit3'], ["Blackhand's Breadth", 's-Digit4'], ['Auto Shot', 'Digit5'], ['Tranquilizing Shot', 's-Digit5'], ['Trueshot Aura', 's-WU'], ['Crystal Charge', 'WU'],
  ['Serpent Sting', 'KeyQ'], ['Arcane Shot', 'KeyE'], ['Sniper Shot', 'KeyR'], ['Multi-Shot', 'KeyF'], ['Aimed Shot', 'Digit1'], ['Feign Death', 'Digit2'], ["Hunter's Mark", 'Digit3'], ['Explosive Trap', 'Digit4'], ['', 's-M5'], ['Aimed Shot', 'M5'], ['', 's-M3'], ['Sniper Shot', 'M3'],
  ['Rapid Fire', 'KeyZ'], ['', 's-KeyZ'], ["Elune's Light", 'KeyC'], ['Aspect of the Hawk', 's-KeyC'], ['Volley', 'KeyV'], ['Aspect of the Cheetah', 's-KeyV'], ['Disengage', 'KeyB'], ['', 's-KeyB'], ['Serpent Sting', 's-M4'], ['Arcane Shot', 'M4'], ['', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Major Mana Potion', ''], ['Demonic Rune', ''], ['Major Frenzy Potion', ''], ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['', ''], ['', ''],
];

G.SPECS.marksmanship = {
  id: 'marksmanship', woes: {}, cls: 'Hunter', spec: 'Marksmanship', role: 'ranged', body: 'mail', race: 'Night Elf', hp: H.hp, near: 28, power: 'mana', powers: { mana: { max: H.mana, start: H.mana, gain: (P) => H.regen + (P.buffs['Rapid Recuperation'] ? H.more : 0), label: 'Mana' } },
  abilities: A, bars: BARS, watch: WATCH, files: ['caster.js'], called: { 'Major Mana Potion': 'Restore Mana' }, pics: { 'Flame Lash': 10448, 'Melee (Cat)': 9850, 'Claw (Cat)': 9850 }, dots: [['sting', 13555], ['hmark', 14325], ['burn', 10448]],
  ready: (P) => { const b = P.buffs; return [b['Rapid Killing'] && ['The next shot hits harder', 'Rapid Killing', '#e8506a', b['Rapid Killing']], b['Quick Shots'] && ['Shooting 30% faster', 'Quick Shots', '#ffb23c', b['Quick Shots']]].filter(Boolean); },
  grade: { kit: new Set(["Elune's Light", "Blackhand's Breadth"]), gear: [], wounds: { sting: 'Serpent Sting', hmark: "Hunter's Mark" }, detail: (x) => G.hunterDetail(G.game || G.hunterGame)(x) },
  sim(g, s) { G.hunterGame = g; return G.caster(g, s, G.hunterRules(g, T, s)); },
  view: G.hunterView, hud: G.hunterHud,
};
})(globalThis.GAME);
