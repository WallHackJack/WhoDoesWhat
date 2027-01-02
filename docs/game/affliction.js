// The Affliction warlock, as nearly all warlocks in the logs play it (149 of 155 boss pulls, 121 of 125 with this very build): everything up to Wrack in Affliction, the Imp given up, no demon out. All that warlocks share is in warlock.js.
(function (G) {
'use strict';
const TALENTS = {
  'Improved Life Tap': 2, 'Improved Corruption': 5, 'Improved Bane of Agony': 2, 'Amplify Curse': 1, Pandemic: 3, Malevolence: 5, Nightfall: 2, 'Siphon Life': 1, 'Soul Siphon': 3, 'Shadow Mastery': 5, Wrack: 1, 'Demonic Sacrifice': 1, 'Improved Shadow Bolt': 5, // and Suppression 5, which is in what misses
};
const T = G.warlockTalents(TALENTS), W = G.WARLOCK;
const A = { ...G.warlockSpells(T),
  'Siphon Life': { art: 18881, cost: 365, foe: 1, far: 30, use: (g) => { g.act(); W.dot(g, 'siphon', 'Siphon Life', 30, 3, (q) => 41 + .05 * q.sp, { heals: true }); } },
  // Six seconds of damage, 12% more for each of Corruption, Bane of Agony and Siphon Life, which tick twice as fast meanwhile.
  'Wrack': { art: 1316697, cost: 200, channel: { time: 6, ticks: 6 }, foe: 1, far: 30,
    begin: (g, c) => { const u = g.P.foe; if (!W.lands(g, u, 'Wrack')) { g.stop('Resisted'); return; } W.wise(g, u); g.wounds[u].wrack = { name: 'Wrack', from: g.t, to: c.to, run: 0 }; },
    cut: (g, c) => { const w = g.wounds[c.foe]; if (w) delete w.wrack; },
    tick: (g) => { const u = g.P.foe, big = Math.random() < W.odds(g); g.deal(u, (60 + .2002 * W.power(g)) * W.soul(g, u) * W.might(g, u) * (.98 + Math.random() * .04) * (big ? T.dots : 1), 'Wrack', { tick: true, big }); W.trance(g, T.trance); } },
  'Amplify Curse': { art: 18288, cd: 180, gcd: false, use: (g) => g.buff('Amplify Curse', 30), hush: 1 },
};
const WATCH = [['Curse of the Elements', 'Shadow Bolt', 'Siphon Life', 'Corruption', 'Bane of Agony', 'Amplify Curse', 'Eureka!', 'Analyzing Weaknesses'], ['Escape Artist', 'Death Coil', 'Bane of Doom', 'Major Spellblasting Potion', 'Talisman of Ascendance', 'Demonic Rune', 'Shadow Ward', 'Major Healthstone']];
// Nobody's own layout: what is pressed most is round W, A, S and D and on the side buttons, as on the rogue's bars (rogue.js says how keys are written).
const BARS = [
  ['Bane of Doom', 's-KeyQ'], ['', 's-KeyE'], ['Rain of Fire', 's-KeyR'], ['', 's-KeyF'], ['Escape Artist', 's-Digit1'], ['Major Mana Potion', 's-Digit2'], ['Major Spellblasting Potion', 's-Digit3'], ['Talisman of Ascendance', 's-Digit4'], ['Death Coil', 'Digit5'], ['Analyzing Weaknesses', 's-Digit5'], ['', 's-WU'], ['Goblin Sapper Charge', 'WU'],
  ['Corruption', 'KeyQ'], ['Bane of Agony', 'KeyE'], ['Siphon Life', 'KeyR'], ['Wrack', 'KeyF'], ['Wrack', 'Digit1'], ['Shadow Bolt', 'Digit2'], ['Life Tap', 'Digit3'], ['Curse of the Elements', 'Digit4'], ['', 's-M5'], ['Wrack', 'M5'], ['', 's-M3'], ['Life Tap', 'M3'],
  ['Amplify Curse', 'KeyZ'], ['', 's-KeyZ'], ['Eureka!', 'KeyC'], ['', 's-KeyC'], ['Shadow Ward', 'KeyV'], ['Demonic Rune', 's-KeyV'], ['Drain Life', 'KeyB'], ['', 's-KeyB'], ['', 's-M4'], ['Shadow Bolt', 'M4'], ['', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['', ''], ['Major Mana Potion', ''], ['Demonic Rune', ''], ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['', ''], ['', ''],
];

G.SPECS.affliction = {
  id: 'affliction', idle: ['Curse of Recklessness', 'Major Frenzy Potion', 'Juju Flurry'], woes: { 'Corruption': 'Immune system', 'Wrack': 'Writer\'s block' }, cls: 'Warlock', spec: 'Affliction', role: 'ranged', body: 'cloth', race: 'Gnome', hp: W.hp, near: 25, power: 'mana', powers: { mana: { max: W.mana, start: W.mana, gain: W.regen, label: 'Mana' } },
  abilities: A, bars: BARS, big: ['Major Spellblasting Potion', 'Talisman of Ascendance', 'Analyzing Weaknesses'], watch: WATCH, files: ['caster.js'], dots: [['corruption', 11672], ['agony', 11713], ['doom', 603], ['siphon', 18881], ['wrack', 1316697], ['elements', 1311680], ['reckless', 11717], ['weak', 11661]],
  ready: (P) => { const b = P.buffs; return [b['Shadow Trance'] && ['Shadow Bolt at once', 'Shadow Trance', '#b48cff', b['Shadow Trance']], b['Amplify Curse'] && ['The next bane does half as much again', 'Amplify Curse', '#6fd0c8', b['Amplify Curse']]].filter(Boolean); },
  grade: { kit: new Set(['Siphon Life', 'Amplify Curse', 'Eureka!', 'Major Spellblasting Potion', 'Analyzing Weaknesses']), gear: [], wounds: { corruption: 'Corruption', agony: 'Bane of Agony', doom: 'Bane of Doom', siphon: 'Siphon Life', wrack: 'Wrack', elements: 'Curse of the Elements', reckless: 'Curse of Recklessness' }, detail: (x) => G.warlockDetail(G.warlockGame)(x) },
  sim(g, s) {
    const rules = G.warlockRules(g, T), tick = rules.tick; G.warlockGame = g;
    // A hit makes Wrack shorter, so what it does to the enemy ends with it.
    rules.tick = (t) => { const c = g.P.casting, w = c && c.name === 'Wrack' && g.wounds[c.foe]; if (w && w.wrack) w.wrack.to = c.to; tick(t); };
    rules.running = (w) => { const b = g.P.buffs; return { Corruption: w.corruption, 'Bane of Agony': w.agony, 'Bane of Doom': w.doom, 'Siphon Life': w.siphon, 'Shadow Bolt': b['Shadow Trance'], 'Curse of the Elements': w.elements, ...Object.fromEntries(['Amplify Curse', 'Eureka!', 'Analyzing Weaknesses', 'Eye of the Beast', 'Major Spellblasting Potion', 'Shadow Ward'].map((n) => [n, b[n]])) }; };
    return G.caster(g, s, rules);
  },
  view: (g, v) => ({ draw: (t, ctx) => G.warlockDraw(g, t, ctx, v) }),
  // Over the mana: a gem for each of the three that feed Wrack, lit while it is on the target and blinking in its last three seconds.
  hud(g, { $, make }) {
    const css = make('style', document.head), row = document.createElement('div'); row.id = 'souls'; $('power').prepend(row);
    css.textContent = '#souls{display:flex;justify-content:center;gap:calc(var(--p)*.7);margin:0 0 calc(var(--p)*.36)}#souls i{width:calc(var(--p)*.86);height:calc(var(--p)*.86);rotate:45deg;border:2px solid #000;outline:max(2px,calc(2.5px*var(--s))) solid #5f5078;outline-offset:-1px;background:linear-gradient(135deg,#1c1428,#07040c);box-shadow:inset 2px 2px 5px #000}#souls i.on{outline-color:#e6d2ff;background:linear-gradient(135deg,#fff,var(--c) 45%,#1a0a2a);box-shadow:0 0 13px var(--c)}#souls.all i{box-shadow:0 0 19px var(--c)}#souls i.late{animation:fade .4s infinite alternate}@keyframes fade{to{opacity:.3}}@media (prefers-reduced-motion:reduce){#souls i{animation:none!important}}';
    const gems = [['corruption', '#6fe04a', 'Corruption'], ['agony', '#c56bff', 'Bane of Agony'], ['siphon', '#ff5a7a', 'Siphon Life']].map(([k, c, name]) => { const e = make('i', row); e.style.setProperty('--c', c); e.tipOf = () => [name, [], 'Wrack does 12% more damage while it is on the target.']; return [k, e]; }); let was = '';
    return { update(t) { const w = g.wounds[g.P.foe] || {}, now = gems.map(([k]) => (w[k] ? w[k].to - t < 3 ? 2 : 1 : 0)), key = now.join(''); if (key === was) return; was = key; gems.forEach(([, e], i) => { e.classList.toggle('on', now[i] > 0); e.classList.toggle('late', now[i] === 2); }); row.classList.toggle('all', now.every(Boolean)); } };
  },
};
})(globalThis.GAME);
