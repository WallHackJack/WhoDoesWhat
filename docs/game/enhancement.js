// The Enhancement shaman, as all of those in the logs play it: one slow two-handed weapon with Windfury on it. What all shamans share is in shaman.js.
// From their logs (shaman.js says which): what each of these does and how often.
//   A swing every 3.3 seconds, 30% faster with Flurry and 30% more with Rage of the Farseer: 3.31, 2.54 and 1.95 seconds between swings. White hits: 458, 2 in 5 of them glancing.
//   Windfury Weapon: about one hit in five (.18 here brings as many as they had for each swing and Stormstrike) sets off two more of 548, never twice within 1.5 seconds. Windfury Totem: one in six of the weapon's own hits, another of 512. These hits can set off the other one.
//   Maelstrom Weapon: a charge from about every other hit, 30 seconds, each takes half a second and a fifth of the mana off a Lightning Bolt. Of 837 bolts 805 went off with all five, at once and for nothing.
//   Stormstrike: 8 seconds, 120 mana; the next Lightning Bolt, Chain Lightning or Earth Shock on that enemy does 20% more. A critical spell: 6% more critical hits for 10 seconds (Elemental Devastation).
(function (G) {
'use strict';
const H = G.SHAMAN, T = G.shamanTalents({ Reverberation: 3, 'Shamanistic Focus': 1, 'Elemental Focus': 1, 'Improved Ghost Wolf': 2, 'Improved Fire Totems': 2 });
const M = { every: 3.3, white: 458, strike: 450, wind: 548, totem: 512, lash: 155, crit: .27, more: .06, charge: .52, slip: { miss: .01, dodge: .05, parry: .14 }, grace: .04, strength: .035 };
const up = (g, n) => g.P.buffs[n], charges = (P) => (P.buffs['Maelstrom Weapon'] ? P.buffs['Maelstrom Weapon'].n : 0), BOOSTED = /^(Lightning Bolt|Chain Lightning|Earth Shock)$/;
const S = G.shamanSpells(T), bolt = S['Lightning Bolt'];
const A = { ...S,
  'Stormstrike': { art: 17364, cost: 120, cd: 8, foe: 1, about: 'A hit with your weapon. The next Lightning Bolt, Chain Lightning or Earth Shock on that enemy does 20% more.', use: (g) => { g.act(); if (g.blow('Stormstrike', M.strike)) { g.mark('storm', 12); g.wounds[g.P.foe].storm.name = 'Stormstrike'; } } },
  'Lightning Bolt': { ...bolt, about: 'Each charge of Maelstrom Weapon takes half a second and a fifth of the mana off it. At five it is instant and free.', cost: (g) => Math.round(220 * (1 - charges(g.P) / 5)), cast: (g) => Math.max(0, 2.5 - .5 * charges(g.P)), lit: (P) => charges(P) >= 5,
    use: (g) => { const n = charges(g.P); g.act(); g.skies.push({ kind: 'bolt', u: g.P.foe, n, t: g.t, seed: g.t * 7 % 97 }); delete g.P.buffs['Maelstrom Weapon']; g.held = 0; g.hitWith('Lightning Bolt', g.P.foe); } },
  'Rage of the Farseer': { art: 23894, cd: 180, gcd: false, hush: 1, use: (g) => g.buff('Rage of the Farseer', 25) },
  // What comes by itself, for the pictures
  'Maelstrom Weapon': { art: 408505, no: ' ' }, 'Flurry': { art: 16959, no: ' ' }, 'Elemental Devastation': { art: 30165, no: ' ' }, 'Windfury Weapon': { art: 439440, no: ' ' },
};
const WATCH = [['Stormstrike', 'Flame Shock', 'Earth Shock', 'Fire Nova', 'Maelstrom Weapon', 'Flurry', 'Searing Totem', 'Windfury Totem'], ['Rage of the Farseer', "Elune's Light", "Blackhand's Breadth", 'Major Frenzy Potion', 'Cannonball Runner', 'Lightning Shield', 'Clearcasting', 'Grounding Totem', 'Major Mana Potion', 'Juju Flurry']];
// Nobody's own layout: what is pressed most is on the side buttons and round W, A, S and D, totems with Shift, as on the rogue's bars (rogue.js says how keys are written).
const BARS = [
  ['Grounding Totem', 's-KeyQ'], ['Windfury Totem', 's-KeyE'], ['Tremor Totem', 's-KeyR'], ['Strength of Earth Totem', 's-KeyF'], ['Grace of Air Totem', 's-Digit1'], ['Mana Spring Totem', 's-Digit2'], ['Major Frenzy Potion', 's-Digit3'], ["Blackhand's Breadth", 's-Digit4'], ['Lesser Healing Wave', 'Digit5'], ['Cannonball Runner', 's-Digit5'], ['Totemic Recall', 's-WU'], ['Goblin Sapper Charge', 'WU'],
  ['Flame Shock', 'KeyQ'], ['Fire Nova', 'KeyE'], ['Searing Totem', 'KeyR'], ['Magma Totem', 'KeyF'], ['Rage of the Farseer', 'Digit1'], ['Totemic Call', 'Digit2'], ['Chain Lightning', 'Digit3'], ['Ghost Wolf', 'Digit4'], ['Cure Poison', 's-M5'], ['Stormstrike', 'M5'], ['Healing Wave', 's-M3'], ['Lightning Bolt', 'M3'],
  ['Stormstrike', 'KeyZ'], ['Stoneskin Totem', 's-KeyZ'], ['Earth Shock', 'KeyC'], ["Elune's Light", 's-KeyC'], ['Lightning Bolt', 'KeyV'], ['Lightning Shield', 's-KeyV'], ['Stoneform', 'KeyB'], ['Healing Stream Totem', 's-KeyB'], ['Frost Shock', 's-M4'], ['Earth Shock', 'M4'], ['Call of the Elements', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Major Mana Potion', ''], ['Demonic Rune', ''], ['', ''], ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['', ''], ['', ''],
];

// ---- the weapon ----
const rules = (g, s) => {
  const P = () => g.P, any = Math.random, crit = () => M.crit + (up(g, 'Elemental Devastation') ? M.more : 0) + (g.hasTotem('Grace of Air Totem') ? M.grace : 0) + G.kitCrit(P()), might = () => (1 + G.kitMight(P())) * (g.hasTotem('Strength of Earth Totem') ? 1 : 1 - M.strength);
  const slip = (u) => { const r = any(), q = M.slip; return r < q.miss ? 'Miss' : r < q.miss + q.dodge ? 'Dodge' : r < q.miss + q.dodge + q.parry && !g.behind(u) ? 'Parry' : ''; };
  const charge = () => { if (any() >= M.charge) return; const n = charges(P()); if (n < 5) g.steps.push([g.t, n + 1]); if (n === 4) g.full = g.t; if (n === 5) g.spilt++; g.buff('Maelstrom Weapon', 30, Math.min(5, n + 1)); };
  // One hit of the weapon: false if it failed. What it can set off: a charge, Flurry, both kinds of Windfury, the flame of the weapon's own enchantment.
  const blow = (name, n, u = P().foe) => {
    const how = slip(u); if (how) { g.miss(u, name, how); return false; } const white = name === 'Melee', r = any(), glance = white && !g.P.sure && r < .4, big = white ? !glance && r < .4 + crit() : r < crit();
    g.deal(u, n * might() * g.roll() * (glance ? .65 : big ? 2 : 1), name, { big, extra: name === 'Windfury Totem' }); charge();
    const f = up(g, 'Flurry'); if (big) g.buff('Flurry', 15, 3); else if (white && f && --f.n <= 0) delete P().buffs.Flurry;
    if (any() < .085) g.deal(u, M.lash * g.roll() * (any() < .2 ? 1.5 : 1), 'Flame Lash', { extra: true });
    if (name !== 'Windfury Weapon') { if (name !== 'Windfury Totem' && up(g, 'Windfury Totem') && any() < .17) blow('Windfury Totem', M.totem, u); if (g.t >= g.gust && any() < .18) { g.gust = g.t + 1.5; g.gusts.push({ t: g.t, u }); blow('Windfury Weapon', M.wind, u); blow('Windfury Weapon', M.wind, u); } } return true;
  };
  g.blow = blow; g.hitWith = (name, u) => { const big = any() < H.crit + G.kitCrit(P()), n = H.bolt * own.power(name, u) * (1 + G.kitMight(P())) * g.roll() * (big ? H.times : 1); if (any() < H.miss) { g.miss(u, name, 'Resist'); return; } g.deal(u, n, name, { big }); own.struck(name, u, big); };
  const own = {
    crit: (name) => (/Shock|Lightning|Nova/.test(name) ? H.crit + G.kitCrit(P()) : crit()), might,
    reset(p) { g.steps = []; g.gusts = []; g.full = -99; g.gust = 0; g.spilt = 0; p.buffs['Lightning Shield'] = { from: g.t, to: g.t + 590, n: 3 }; },
    power: (name, u) => (BOOSTED.test(name) && g.wounds[u].storm ? 1.2 : 1), struck(name, u, big) { if (BOOSTED.test(name)) delete g.wounds[u].storm; if (big) g.buff('Elemental Devastation', 10); },
    swing(k, u) { blow('Melee', M.white, u); return true; }, swings: () => ({ hands: [['mh', M.every]], quick: (up(g, 'Flurry') ? 1.3 : 1) * (up(g, 'Rage of the Farseer') ? 1.3 : 1) }),
    late(t) { for (const w of g.wounds) if (w.storm && t > w.storm.to) delete w.storm; if (g.gusts.length > 6) g.gusts.shift(); },
    running: () => { const b = P().buffs; return { 'Maelstrom Weapon': b['Maelstrom Weapon'], Flurry: b.Flurry, 'Rage of the Farseer': b['Rage of the Farseer'] }; },
  };
  return own;
};

// Over the mana: the charges of Maelstrom Weapon as five thunderclouds. At five they flash until the bolt is out.
const clouds = (g, { $, make }) => {
  const row = document.createElement('div'); row.id = 'storm'; $('power').prepend(row);
  make('style', document.head).textContent = '#storm{display:flex;justify-content:center;gap:calc(var(--p)*.34);margin:0 0 calc(var(--p)*.3)}#storm i{width:calc(var(--p)*1.5);height:calc(var(--p)*1.05);filter:drop-shadow(0 0 2px #000) drop-shadow(0 1px 1px #000)}#storm svg{width:100%;height:100%;display:block;overflow:visible}#storm .c{fill:#1b2238;stroke:#56618a;stroke-width:1.6}#storm .b{fill:#0000}#storm i.on .c{fill:#4d74c8;stroke:#cfe0ff}#storm i.on .b{fill:#fff3a8;stroke:#3a2c00;stroke-width:.7}#storm i.on{filter:drop-shadow(0 0 2px #000) drop-shadow(0 0 7px #6f9dff)}#storm i.new{animation:gather .3s cubic-bezier(.2,1.5,.4,1)}@keyframes gather{0%{transform:scale(1.9);filter:brightness(3)}}#storm.full i .c{fill:#7fa6ff}#storm.full i{animation:thunder .5s infinite alternate}#storm.full i:nth-child(2n){animation-delay:-.27s}@keyframes thunder{0%,55%{filter:drop-shadow(0 0 2px #000) drop-shadow(0 0 6px #6f9dff)}to{filter:drop-shadow(0 0 2px #000) drop-shadow(0 0 16px #dfeaff) brightness(1.5)}}#storm.late i.on{opacity:.55}#mycast{--castat:648px}@media (prefers-reduced-motion:reduce){#storm i{animation:none!important}}';
  for (let i = 0; i < 5; i++) make('i', row).innerHTML = '<svg viewBox="0 0 34 24" aria-hidden="true"><path class="c" d="M8 16a5.5 5.5 0 0 1 .6-11A7.5 7.5 0 0 1 22.500 4a6.200 6.200 0 0 1 3.500 12z"/><path class="b" d="M18 8l-6 8h4l-2 7 7-9h-4.200z"/></svg>'; let was = '', had = 0;
  return { update(t) { const b = g.P.buffs['Maelstrom Weapon'], n = charges(g.P), late = !!b && b.to - t < 4, key = n + '|' + late; if (key === was) return; was = key; [...row.children].forEach((e, i) => { e.classList.toggle('on', i < n); e.classList.toggle('new', i < n && i >= had); }); row.classList.toggle('full', n === 5); row.classList.toggle('late', late); had = n; } };
};

G.SPECS.enhancement = {
  id: 'enhancement', woes: { 'Stormstrike': 'Calm before the storm' }, cls: 'Shaman', spec: 'Enhancement', role: 'melee', body: 'mail', race: 'Dwarf', hp: H.hp, gcd: 1.5, power: 'mana', powers: { mana: { max: H.mana, start: H.mana, gain: H.gain, label: 'Mana' } },
  abilities: A, bars: BARS, big: ['Major Frenzy Potion', "Blackhand's Breadth", 'Cannonball Runner'], watch: WATCH, files: ['caster.js', 'blows.js'], pics: { 'Flame Lash': 10448 }, dots: [['storm', 17364], ['flame', 10448]],
  ready: (P) => [charges(P) >= 5 && ['Lightning Bolt is instant and free', 'Lightning Bolt', '#8fb8ff', P.buffs['Maelstrom Weapon']], P.buffs.Clearcasting && ['The next spell is free', 'Clearcasting', '#7fd8ff', P.buffs.Clearcasting]].filter(Boolean),
  grade: { kit: new Set(['Rage of the Farseer', "Elune's Light", "Blackhand's Breadth"]), gear: [], wounds: { flame: 'Flame Shock', storm: 'Stormstrike' }, detail: (x) => G.shamanDetail(G.shamanGame, x, { 'Maelstrom Weapon': G.shamanGame.steps }) },
  sim(g, s) { G.shamanGame = g; return G.caster(g, s, G.shamanRules(g, T, s, rules(g, s))); },
  view: G.shamanView,
  hud(g, o) { const all = [G.shamanHud(g, o), clouds(g, o), { update: G.blows(g, o.view).draw }]; return { update(t) { for (const q of all) q.update(t); } }; },
};
})(globalThis.GAME);
