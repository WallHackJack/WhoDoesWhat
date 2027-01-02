// The Retribution paladin: a slow two-handed weapon, Seal of Command, and echoes spent by changing seals (the build guides call it Unsealed Wrath). What all paladins share is in paladin.js.
// Its talents as fixed numbers: Unsealed Wrath (echoes), Vengeance 3 (3% for each critical hit), Sanctified Judgement (mana back from every Judgement), Hammer of Wrath at once, cheaper spells (they are in the costs).
// The sizes are one raider's hits without crits on bosses in the combat log of Dec 29: after armor, five stacks of Vengeance, Judgement of the Crusader and the raid's buffs on. He did 797 a second over 12 bosses, adds and two targets in it.
(function (G) {
'use strict';
const T = {
  speed: 3.5, crit: .21, echo: true, vengeance: .03, back: 112, seal: 'Seal of the Crusader', aura: 'Retribution Aura', // that seal is on before the pull, so the first Judgement leaves the right debuff
  seals: { 'Seal of Command': .42, 'Seal of Wisdom': .4, 'Seal of Light': .4 }, // how often a swing under it strikes
  hit: { Melee: 569, 'Seal of Command': 865, 'Judgement of Command': 800, 'Seal of Righteousness': 276, 'Judgement of Righteousness': 795, 'Holy Strike': 795, Consecration: 99, 'Hammer of Wrath': 1085, Exorcism: 1200, 'Holy Wrath': 814, windfury: 635, flame: 162 },
};
const MANA = 5687, FLAT = 13; // mana a second from blessings and totems; Judgement of Wisdom is in sim.js
const WATCH = [['Exorcism', 'Hammer of Wrath', 'Consecration', 'Judgement', 'Holy Strike', 'Vengeance', "Elune's Light", "Blackhand's Breadth"], ['Hammer of Justice', 'Lay on Hands', 'Major Mana Potion', 'Major Frenzy Potion', 'Cannonball Runner', 'Juju Flurry', 'Demonic Rune', 'Divine Shield', 'Blessing of Freedom']];
// Nobody's own layout: what is pressed most on the side buttons and round W, as on the rogue's bars (rogue.js says how keys are written). The two seals one changes between are next to each other.
const BARS = [
  ['Hammer of Justice', 's-KeyQ'], ['Cleanse', 's-KeyE'], ['Blessing of Freedom', 's-KeyR'], ['Blessing of Protection', 's-KeyF'], ['Lay on Hands', 's-Digit1'], ['Flash of Light', 's-Digit2'], ['Major Frenzy Potion', 's-Digit3'], ["Blackhand's Breadth", 's-Digit4'], ['Divine Shield', 'Digit5'], ['Cannonball Runner', 's-Digit5'], ['', 's-WU'], ['Goblin Sapper Charge', 'WU'],
  ['Seal of Righteousness', 'KeyQ'], ['Seal of Command', 'KeyE'], ['Hammer of Wrath', 'KeyR'], ['Consecration', 'KeyF'], ['Seal of the Crusader', 'Digit1'], ['Seal of Wisdom', 'Digit2'], ['Seal of Light', 'Digit3'], ['Exorcism', 'Digit4'], ['Holy Light', 's-M5'], ['Judgement', 'M5'], ['', 's-M3'], ['Consecration', 'M3'],
  ['Exorcism', 'KeyZ'], ['Holy Wrath', 's-KeyZ'], ["Elune's Light", 'KeyC'], ['Shadowmeld', 's-KeyC'], ['Major Mana Potion', 'KeyV'], ['Demonic Rune', 's-KeyV'], ['Retribution Aura', 'KeyB'], ['Shadow Resistance Aura', 's-KeyB'], ['Hammer of Wrath', 's-M4'], ['Holy Strike', 'M4'], ['', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Devotion Aura', ''], ['Concentration Aura', ''], ['', ''], ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['', ''], ['', ''],
];
G.SPECS.retribution = {
  id: 'retribution', woes: { 'Holy Strike': 'Unholy strike' }, cls: 'Paladin', spec: 'Retribution', role: 'melee', body: 'plate', race: 'Human', hp: 7036, gcd: 1.5, power: 'mana', powers: { mana: { max: MANA, start: MANA, gain: FLAT, label: 'Mana' } },
  abilities: G.paladinSpells(), bars: BARS, big: ['Major Frenzy Potion', "Blackhand's Breadth", 'Cannonball Runner'], watch: WATCH, files: ['caster.js', 'blows.js'], pics: { 'Windfury Totem': 10610, 'Flame Lash': 10448, 'Judgement of Command': 17528, 'Judgement of Righteousness': 12809 },
  dots: [['crusader', 20303], ['wisdom', 20355], ['light', 20340]], ready: G.paladinReady,
  grade: { kit: new Set(["Elune's Light", "Blackhand's Breadth"]), gear: [], wounds: { crusader: 'Judgement of the Crusader', light: 'Judgement of Light' } }, // Wisdom is written down by grade.js itself
  sim: (g, s) => G.caster(g, s, G.paladinRules(g, T, s)),
  view: (g, v) => G.paladinView(g, v),
  hud: (g, h) => { const blows = G.blows(g, h.view), bar = G.paladinHud(g, h); return { update(t) { blows.draw(); bar.update(t); } }; },
};
})(globalThis.GAME);
