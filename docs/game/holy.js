// The Holy priest, with the talents both Holy priests in the logs have: 16 points in Discipline, 35 in Holy.
//   Discipline: Twin Disciplines 5, Mental Strength 5, Mental Agility 2, Inner Focus, Meditation 3.
//   Holy: Twilight Focus 3, Improved Renew 3, Holy Specialization 5, Divine Fury 5, Inspiration 3, Improved Healing 3, Holy Binding, Litany of Light 2, Spirit of Redemption, Spiritual Guidance 5, Spiritual Healing 3, Prayer of Mending.
// What those give to every heal, crit and the mana is in the numbers of priest.js already, as the logs have it. The rest:
(function (G) {
'use strict';
const T = {
  healing: 1, quick: .5, calm: .7, inspiration: true, binding: true, litany: .2, redemption: true,
  cheap: (name) => (name === 'Prayer of Mending' ? .78 : name === 'Heal' || name === 'Greater Heal' ? .85 : /^(Renew|Power Word: Shield|Dispel Magic|Abolish Disease|Inner Fire|Shadow Word: Pain)$/.test(name) ? .93 : 1),
};
const WATCH = [['Dark Rune', 'Inner Focus', 'Divine Grace', 'Prayer of Mending', 'Power Word: Shield', 'Talisman of Ascendance', 'Serenity Field', 'Major Mana Potion'], []];
// Nobody's own layout: the heals pressed most on 1 to 4, round W, A, S and D and on the side buttons (rogue.js says how keys are written). They go to whoever the mouse is on in the raid frames.
const BARS = [
  ['Smite', 's-KeyQ'], ['Holy Fire', 's-KeyE'], ['Shadow Word: Pain', 's-KeyR'], ['Fade', 's-KeyF'], ['Inner Fire', 's-Digit1'], ['Shadowmeld', 's-Digit2'], ['Major Mana Potion', 's-Digit3'], ['Talisman of Ascendance', 's-Digit4'], ['', 'Digit5'], ['Serenity Field', 's-Digit5'], ['', ''], ['Goblin Sapper Charge', 'WU'],
  ['Power Word: Shield', 'KeyQ'], ['Renew', 'KeyE'], ['Dispel Magic', 'KeyR'], ['Divine Grace', 'KeyF'], ['Flash Heal', 'Digit1'], ['Greater Heal', 'Digit2'], ['Heal', 'Digit3'], ['Prayer of Healing', 'Digit4'], ['Greater Heal', 's-M5'], ['Flash Heal', 'M5'], ['Prayer of Healing', 's-M3'], ['Prayer of Mending', 'M3'],
  ['Prayer of Mending', 'KeyZ'], ['Abolish Disease', 's-KeyZ'], ['Inner Focus', 'KeyC'], ['', 's-KeyC'], ['Major Mana Potion', 'KeyV'], ['Dark Rune', 's-KeyV'], ['Smite', 'KeyB'], ['', 's-KeyB'], ['Power Word: Shield', 's-M4'], ['Renew', 'M4'], ['', ''], ['SAF-T Clever Dynamite', 'WD'],
  ['Major Mana Potion', ''], ['Dark Rune', ''], ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['', ''], ['', ''], ['', ''],
];
G.SPECS.holy = {
  id: 'holy', idle: ['Major Frenzy Potion', 'Juju Flurry'], cls: 'Priest', spec: 'Holy', role: 'healer', body: 'robe', race: 'Night Elf', hp: G.PRIEST.hp, near: 24, power: 'mana', powers: { mana: { max: G.PRIEST.mana, start: G.PRIEST.mana, gain: (P, t) => G.regen({ ...G.PRIEST.regen, spirit: G.PRIEST.regen.spirit + G.serene(P, 9) })(P, t), label: 'Mana' } },
  abilities: G.priestSpells(T), bars: BARS, big: ['Major Mana Potion', 'Talisman of Ascendance', 'Serenity Field'], watch: WATCH, files: ['caster.js', 'healing.js', 'frames.js'], dots: [['pain', 10894], ['fire', 15261]],
  meter: { get title() { return G.healMeter.title; }, get word() { return G.healMeter.word; }, mine: (g) => G.healMeter.mine(g), rows: (g) => G.healMeter.rows(g) },
  grade: { kit: new Set(['Inner Focus', 'Inner Fire', 'Prayer of Mending']), gear: [], wounds: {}, detail: (x) => G.healerDetail(G.game, x), burst: (g) => G.healBurst(g) },
  sim(g, s) { return G.caster(g, s, G.healing(g, s, G.priestRules(g, s, T))); },
  view: (g, v) => G.priestView(g, v),
  hud: (g, h) => G.healFrames(g, h),
};
})(globalThis.GAME);
