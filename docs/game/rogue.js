// The Subtlety rogue: what they can press, what it costs, what it does and their rules (what a spec's file has to have: specs.js). Damage, costs and
// times were worked out from combat logs; the bars and their keys are laid out as WallhackJack's are in game.
(function (G) {
'use strict';
// How hard the rogue hits each boss, 1 = Sonya: [weapons, bleeds]. From the same rogue's hits on all of them that were no crits (Dec 24 to 29): a boss's armor, what the raid puts on it and the attack power the raid gives are all in it.
// Gharalis without his weak last turn and Nythus without his sleep, as both of them take more damage then here too. Umbrinoth: no numbers.
const HITS = { 3337: [1.03, 1.07], 3338: [1.055, 1.07], 3339: [1.05, 1.045], 3340: [.995, .955], 3341: [1.157, 1.06], 3342: [1, 1.075], 3343: [1.065, 1.05], 3344: [1.09, 1.09], 3345: [1.03, 1.06], 3346: [1.025, 1.045], 3347: [.915, 1.02], 3348: [1.2, 1.05], 3349: [1.165, 1.035],
  3483: [.953, 1.05], 3484: [.995, 1.05], 3485: [.78, 1.03], 3486: [.836, .99], 3487: [.963, 1.005], 3489: [.816, 1.045], 3491: [.938, 1.085], 1084: [.963, 1.03] };
const hits = (bleeds) => ((G.boss && HITS[G.boss.enc]) || [1, 1])[bleeds ? 1 : 0], hyjal = () => !!G.boss && G.boss.enc >= 3337 && G.boss.enc <= 3349;
const SHARE = [0, .28, .46, .64, .82, 1], RUP = [0, .72, .79, .86, .93, 1];
// Costs and ranges are from the game's own data with his talents on top, checked against his energy before and after each press in two logs.
// Boot Knife: a Shank makes the next finishing move 10 cheaper (g.cost). Dirty Deeds: Garrote and Cheap Shot cost 20 less, and Garrote works from the front.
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
  'Preparation': { art: 11740, cd: 600, use: (g) => g.refresh(), hush: 1 },
  'Vanish': { art: 1857, cd: 210, gcd: false, use: (g) => { g.P.safe = g.t + 1; /* in his logs hits in the first second leave stealth alone */ g.free(); g.hide('Vanish', 10); }, hush: 1 },
  'Stealth': { art: 1787, cd: 10, gcd: false, calm: 1, use: (g) => (g.P.stealth ? g.show() : g.hide('Stealth', 1e9)), lit: (P) => !!P.stealth, hush: 1 },
  'Sinister Strike': { art: 11294, cost: 40, foe: 1, points: 1, use: (g) => { if (g.strike('Sinister Strike', 380)) g.gain(1); } },
  'Backstab': { art: 16551, cost: 60, foe: 1, dagger: 1 }, 'Ambush': { art: 11269, cost: 60, foe: 1, open: 1, dagger: 1 },
  'Kick': { art: 1767, cost: 25, cd: 10, foe: 1, use: (g) => g.strike('Kick', 95) },
  'Gouge': { art: 1777, cost: 45, cd: 10, foe: 1, immune: 1 }, 'Kidney Shot': { art: 8643, cost: 25, cd: 20, foe: 1, ends: 1, immune: 1 }, 'Cheap Shot': { art: 1833, cost: 40, foe: 1, open: 1, immune: 1 },
  'Sap': { art: 11297, cost: 65, foe: 1, open: 1, immune: 1 }, 'Blind': { icon: 'spell_shadow_mindsteal', face: '◉', cost: 30, cd: 300, foe: 1, far: 10, immune: 1 }, 'Distract': { art: 1725, cost: 30, cd: 30, foe: 1, far: 30, immune: 1, hush: 1 },
  'Expose Armor': { art: 11198, cost: 25, foe: 1, ends: 1, no: 'A more powerful spell is already active' },
  'Feint': { art: 11303, cost: 20, cd: 10, foe: 1, use: () => 0 },
  'Sprint': { art: 11305, cd: 300, gcd: false, use: (g) => g.buff('Sprint', 15), hush: 1 },
  'Evasion': { art: 5277, cd: 300, gcd: false, use: (g) => g.buff('Evasion', 15) },
  'Thistle Tea': { icon: 'inv_drink_milk_05', cd: 300, gcd: false, count: 1, use: (g) => g.energy(100), hush: 1 },
};
// The big and the small row of his cooldown display.
const WATCH = [['Shank', 'Ghostly Strike', 'Premeditation', 'Preparation', 'Death Mark', 'Slice and Dice', 'Garrote', 'Rupture'], ['Sprint', 'Blind', 'Gouge', 'Kidney Shot', 'Evasion', 'Vanish', 'Major Frenzy Potion', "Blackhand's Breadth", 'Cannonball Runner', 'Juju Flurry']];
// 3 x 12 buttons, then 8 for potions and the like right above them: [ability, key]. s- = with Shift, M3 = the middle button, M4 and M5 = the side buttons (back, forward), WU and WD = the wheel.
const BARS = [
  ['', 's-KeyQ'], ['Stealth', 's-KeyE'], ['Kick', 's-KeyR'], ['Kidney Shot', 's-KeyF'], ['Thistle Tea', 's-Digit1'], ['Shadowmeld', 's-Digit2'], ['Major Frenzy Potion', 's-Digit3'], ["Blackhand's Breadth", 's-Digit4'], ['Vanish', 'Digit5'], ['Cannonball Runner', 's-Digit5'], ['', 's-WU'], ['Goblin Sapper Charge', 'WU'],
  ['Eviscerate', 'KeyQ'], ['Ghostly Strike', 'KeyE'], ['Garrote', 'KeyR'], ['Gouge', 'KeyF'], ['Death Mark', 'Digit1'], ['Feint', 'Digit2'], ['Rupture', 'Digit3'], ['Sprint', 'Digit4'], ['', 's-M5'], ['Hemorrhage', 'M5'], ['Preparation', 's-M3'], ['Cheap Shot', 'M3'],
  ['', 'KeyZ'], ['Sinister Strike', 's-KeyZ'], ['Premeditation', 'KeyC'], ["Elune's Light", 's-KeyC'], ['Slice and Dice', 'KeyV'], ['Evasion', 's-KeyV'], ['Blind', 'KeyB'], ['', 's-KeyB'], ['', 's-M4'], ['Shank', 'M4'], ['', 's-WD'], ['SAF-T Clever Dynamite', 'WD'],
  ['Healing Potion', ''], ['Major Healthstone', ''], ['Greater Shadow Protection Potion', ''], ['', ''], ['', ''], ['', ''], ['', ''], ['', ''],
];

G.SPECS.subtlety = {
  id: 'subtlety', idle: ['Expose Armor', 'Backstab', 'Ambush', 'Sap', 'Distract'], woes: { 'Ghostly Strike': 'Ghosted', 'Garrote': 'Slipped wire' }, cls: 'Rogue', spec: 'Subtlety', role: 'melee', body: 'leather', race: 'Night Elf', hp: 7178, gcd: 1, points: true, power: 'energy', powers: { energy: { max: 100, start: 100, gain: 10, label: 'Energy' } },
  abilities: A, bars: BARS, big: ['Major Frenzy Potion', "Blackhand's Breadth", 'Cannonball Runner'], watch: WATCH, late: ['../replay/spec-rogue.js'], SHARE, called: { 'Thistle Tea': 'Restore Energy' }, pics: { 'Instant Poison VI': 11337, 'Deadly Poison IV': 11354 },
  dots: [['hemo', 16511], ['garrote', 11290], ['rupture', 11275], ['mark', 1325758], ['deadly', 11354]],
  ready: (P) => [P.buffs['Ghostly Strike'] && ['Garrote without stealth', 'Garrote', '#c9b8ff', P.buffs['Ghostly Strike']], P.knife && ['Next finisher costs 10 less', 'Shank', '#ffd23c', null]].filter(Boolean),
  grade: { kit: new Set(["Elune's Light", "Blackhand's Breadth"]), gear: [[13965, 0, 0, 0]], wounds: { rupture: 'Rupture', garrote: 'Garrote', hemo: 'Hemorrhage', mark: 'Death Mark' } },

  // Sizes, crits and how often things go off: his own pulls of Sonya on Dec 28 (Hemorrhage 402 and 26% crits, a Rupture tick 194, a Garrote tick 249, both 27%, Death Mark 3,200), HITS for the other bosses.
  // Crits: 28% in Barrow Deeps, 30% on Onyxia, in Hyjal 37% of 1,074 Hemorrhages and 33% of 2,762 ticks, 2 or 3 of every hundred thanks to the trinkets. Five Deadly Poisons tick for 195 to 225. Windfury comes after Hemorrhage and Ghostly Strike as well as after white hits. It did so 10 to 12 times a minute on bosses, which takes a quarter of them.
  sim(g, { deal, roll, units, raid, me }) {
    const crit = (name) => (!hyjal() ? G.boss && G.boss.enc === 1084 ? .28 : .255 : name === 'Rupture' || name === 'Garrote' ? .3 : .34) + G.kitCrit(g.P), might = (name) => (1 + G.kitMight(g.P)) * (name ? hits(name === 'Rupture' || name === 'Garrote') : 1);
    const windfury = (u) => { if (!g.windfury() || Math.random() >= .25) return; const big = Math.random() < crit() + .05; deal(u, 326 * hits() * roll() * (big ? 2 : 1), 'Windfury Totem', { extra: true, big }); };
    const poison = (u) => { if (Math.random() < .13) { const big = Math.random() < .13 + G.sure(g.P); deal(u, 124 * hits(1) * roll() * (big ? 1.5 : 1), 'Instant Poison VI', { big, extra: true }); } if (Math.random() < .3) { const w = g.wounds[u]; w.deadly = { n: Math.min(5, (w.deadly ? w.deadly.n : 0) + 1), to: g.t + 12, next: w.deadly ? w.deadly.next : g.t + 3, from: g.t }; } };
    Object.assign(g, {
      deathMark(n, cap) { g.act(); g.wounds[g.P.foe].mark = { from: g.t, to: g.t + 6, n, sum: 0, cap: cap * (hyjal() ? 1.025 : 1) * (g.P.buffs["Elune's Light"] ? 1.08 : 1) * might() }; },
      spent() { g.P.points = Math.random() < .6 ? 1 : 0; }, // Ruthlessness
      refresh() { for (const n in g.P.cds) if (n !== 'Preparation' && G.ABILITIES[n] && G.ABILITIES[n].art && !/Shadowmeld|Elune|Breadth|Cannonball|Potion|Charge|Dynamite/.test(n)) delete g.P.cds[n]; },
    });
    // a mark stores what is done to its target meanwhile, bleeds twice
    g.hears.push((kind, o) => { if (kind !== 'hit' || o.extra) return; const m = g.wounds[o.u].mark; if (m) m.sum = Math.min(m.cap, m.sum + o.n * .12 * 1.2 * m.n * (o.name === 'Rupture' || o.name === 'Garrote' ? 2 : 1)); });
    return { crit, might, reset(P) { P.knife = false; },
      speed: () => (g.P.buffs.Sprint ? 1.7 : 1) * (g.P.stealth && !g.P.buffs.Sprint ? .8 : 1),
      cost: (a, n) => n - (a.ends && g.P.knife ? 10 : 0), paid(a) { if (a.ends) g.P.knife = false; }, opens: (a) => (a.name === 'Garrote' || a.name === 'Ambush') && !!g.P.buffs['Ghostly Strike'],
      after(a) { if (a.open && !g.P.stealth) delete g.P.buffs['Ghostly Strike']; }, // an opener without stealth uses it up
      missed: (name, paid) => g.energy(paid * .8 | 0), landed: (u, name, o) => { if (o.school) return; poison(u); if (name !== 'Shank' && name !== 'Kick') windfury(u); },
      swings: () => ({ hands: [['mh', 2.6, 236, .08], ['oh', 1.5, 65, .13]], quick: g.P.buffs['Slice and Dice'] ? 1.3 : 1 }),
      struck(k) { const u = g.P.foe; poison(u); if (Math.random() < .025) g.energy(20); /* his armor's set bonus */ if (k === 'mh') windfury(u); },
      late(t) {
        g.wounds.forEach((w, u) => { const up = g.here(u); for (const k of ['rupture', 'garrote']) { const q = w[k]; if (!q) continue; if (t >= q.next && t <= q.to) { q.next += q.every; if (up) { const big = Math.random() < crit(q.name) + .01; deal(u, q.n * (w.hemo ? 1.4 : 1) * (.96 + Math.random() * .08) * (big ? 2 : 1), q.name, { tick: true, big }); } } if (t > q.to) delete w[k]; }
          if (w.deadly) { if (t >= w.deadly.next) { w.deadly.next += 3; if (up) deal(u, 39 * w.deadly.n * hits(1) * roll(), 'Deadly Poison IV', { tick: true, extra: true }); } if (t > w.deadly.to) delete w.deadly; } if (w.hemo && t > w.hemo.to) delete w.hemo;
          if (w.mark && t >= w.mark.to) { const m = w.mark; delete w.mark; if (up && m.sum) deal(u, m.sum, 'Death Mark', { extra: true, big: m.sum > m.cap * .8 }); } });
      },
      running: (w) => ({ 'Death Mark': w.mark, Rupture: w.rupture, Garrote: w.garrote, 'Slice and Dice': g.P.buffs['Slice and Dice'], 'Ghostly Strike': g.P.buffs['Ghostly Strike'], Sprint: g.P.buffs.Sprint, Evasion: g.P.buffs.Evasion }) };
  },
};
})(globalThis.GAME);
