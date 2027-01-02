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
  'Pyroblast': { art: 17924, harm: 1, cost: F.price(440), cast: (g) => F.slow(6 * (1 - .25 * F.heat(g)))(g), foe: 1, far: 35, use: (g) => { if (!F.on(g, 'Presence of Mind')) delete g.P.buffs['Heating Up']; F.send(g, 'Pyroblast', 24, (u, o) => { if (F.hit(g, u, 'Pyroblast', FIRE, 647, 1, o)) g.wounds[u].pyro = { name: 'Pyroblast', art: 17924, from: g.t, to: g.t + 12.05, next: g.t + 3, every: 3, n: (53 + .15 * o.sp) * o.hot }; }); } },
  'Presence of Mind': { art: 12043, cd: 180, gcd: false, use: (g) => g.buff('Presence of Mind', 3600), hush: 1 },
  'Arcane Power': { art: 12042, cd: 180, gcd: false, use: (g) => g.buff('Arcane Power', 15), hush: 1 },
};
const WATCH = [['Evocation', 'Pyroblast', 'Arcane Missiles', 'Arcane Wrath', 'Fire Blast', 'Arcane Power', 'Presence of Mind', 'Eureka!'], ['Blink', 'Mana Shield', 'Mana Ruby', 'Major Spellblasting Potion', 'Talisman of Ascendance', 'Eye of the Beast', 'Major Mana Potion', 'Frost Nova', 'Cone of Cold']];
// Nobody's own layout: what is pressed most is round W, A, S and D and on the side buttons, as on the rogue's bars (rogue.js says how keys are written).
const BARS = [
  ['Cone of Cold', 's-KeyQ'], ['Counterspell', 's-KeyE'], ['Fireball', 's-KeyR'], ['Mana Shield', 's-KeyF'], ['Escape Artist', 's-Digit1'], ['', 's-Digit2'], ['Major Spellblasting Potion', 's-Digit3'], ['Talisman of Ascendance', 's-Digit4'], ['Evocation', 'Digit5'], ['Eye of the Beast', 's-Digit5'], ['', 's-WU'], ['Goblin Sapper Charge', 'WU'],
  ['Fire Blast', 'KeyQ'], ['Arcane Wrath', 'KeyE'], ['Pyroblast', 'KeyR'], ['Arcane Missiles', 'KeyF'], ['Arcane Blast', 'Digit1'], ['Arcane Missiles', 'Digit2'], ['Scorch', 'Digit3'], ['Arcane Explosion', 'Digit4'], ['', 's-M5'], ['Arcane Blast', 'M5'], ['', 's-M3'], ['Fire Blast', 'M3'],
  ['Arcane Power', 'KeyZ'], ['Eureka!', 's-KeyZ'], ['Presence of Mind', 'KeyC'], ['Mana Ruby', 's-KeyC'], ['Blink', 'KeyV'], ['Flamestrike', 's-KeyV'], ['Frost Nova', 'KeyB'], ['', 's-KeyB'], ['', 's-M4'], ['Arcane Missiles', 'M4'], ['', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Mana Ruby', ''], ['Major Mana Potion', ''], ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['', ''], ['', ''], ['', ''],
];

G.SPECS.arcane = {
  id: 'arcane', idle: ['Mage Armor', 'Major Frenzy Potion', 'Juju Flurry'], woes: { 'Arcane Wrath': 'Fizzled', 'Pyroblast': 'Damp squib' }, cls: 'Mage', spec: 'Arcane', role: 'ranged', body: 'cloth', race: 'Gnome', hp: G.MAGE.hp, near: 25, power: 'mana', powers: { mana: { max: G.MAGE.mana, start: G.MAGE.mana, gain: G.MAGE.regen, label: 'Mana' } },
  abilities: A, bars: BARS, big: ['Major Spellblasting Potion', 'Talisman of Ascendance', 'Eye of the Beast'], watch: WATCH, files: ['caster.js'], called: { 'Mana Ruby': 'Replenish Mana' }, pics: { Ignite: 11682 }, dots: [['ignite', 11682], ['pyro', 17924]],
  ready: (P) => { const b = P.buffs; return [b['Heating Up'] && b['Heating Up'].n >= 3 && ['Pyroblast in 1.5 seconds', 'Pyroblast', '#ff9a3a', b['Heating Up']], b['Missile Barrage'] && ['Arcane Missiles are free and twice as quick', 'Arcane Missiles', '#e070ee', b['Missile Barrage']], b.Clearcasting && ['The next spell is free', 'Clearcasting', '#7fd8ff', b.Clearcasting]].filter(Boolean); },
  grade: { kit: new Set(['Arcane Blast', 'Arcane Wrath', 'Arcane Power', 'Presence of Mind', 'Eureka!']), gear: [], wounds: { ignite: 'Ignite', pyro: 'Pyroblast' }, detail: (x) => G.mageDetail(G.game || G.arcaneGame)(x) },
  sim(g, s) {
    const rules = G.mageRules(g, T); G.arcaneGame = g;
    rules.running = (w) => { const b = g.P.buffs; return { 'Arcane Missiles': b['Missile Barrage'], Pyroblast: b['Heating Up'] && b['Heating Up'].n >= 3 ? b['Heating Up'] : w.pyro, 'Arcane Power': b['Arcane Power'], 'Presence of Mind': b['Presence of Mind'], 'Eureka!': b['Eureka!'], 'Mana Shield': b['Mana Shield'] }; };
    return G.caster(g, s, rules);
  },
  view: (g, v) => ({ draw: (t, ctx) => F.draw(g, t, ctx, v) }),
  // Over the mana: Arcane Blast's four on the left, Heating Up's three on the right.
  hud(g, { $, make }) {
    const css = make('style', document.head), row = document.createElement('div'); row.id = 'charges'; $('power').prepend(row);
    css.textContent = '#charges{display:flex;justify-content:space-between;margin:0 6px calc(var(--p)*.32)}#charges span{display:flex;gap:calc(var(--p)*.34)}#charges i{width:calc(var(--p)*.92);height:calc(var(--p)*.92);border-radius:50%;border:2px solid #000;outline:max(2px,calc(2.5px*var(--s))) solid #7d6229;outline-offset:-1px;background:radial-gradient(circle at 60% 60%,#1a1224,#07040c);box-shadow:inset 2px 2px 5px #000}#charges i.on{outline-color:#f0cf74}#charges .a i.on{background:radial-gradient(circle at 35% 30%,#f3e2ff,#b06cff 40%,#4a1a96);box-shadow:0 0 13px #a45cff}#charges .h i.on{background:radial-gradient(circle at 35% 30%,#fff0b8,#ff8a2a 42%,#a02a06);box-shadow:0 0 13px #ff7a1e}#charges .all i{animation:blaze .55s infinite alternate}@media (prefers-reduced-motion:reduce){#charges i{animation:none!important}}';
    const set = (cls, n) => { const e = make('span', row, cls); for (let i = 0; i < n; i++) make('i', e); return e; }, a = set('a', 4), h = set('h', 3); let was = '';
    return { update() { const n = F.stacks(g), m = F.heat(g), key = n + '|' + m; if (key === was) return; was = key; [...a.children].forEach((e, i) => e.classList.toggle('on', i < n)); [...h.children].forEach((e, i) => e.classList.toggle('on', i < m)); h.classList.toggle('all', m >= 3); } };
  },
};
})(globalThis.GAME);
