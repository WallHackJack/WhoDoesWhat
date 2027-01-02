// The Guardian druid, a bear who tanks: talents, Lacerate, Primal Bite, the roars that hold enemies, bars. All that druids share is in druid.js, what every tank shares in tank.js.
// The build is the one github.com/wowsims/forever calls defensive (-51230302123112125511-055), its numbers are the game's own:
//   Feral: Ferocity 5 (Maul, Swipe and Primal Bite cost 5 less), Furor 1, Feral Swiftness 2, Feral Instinct 3, Thick Hide 3, Savage Fury 2, Sharpened Claws 2, Predatory Strikes 3, Lacerate, Blood Frenzy 2 (5 rage a crit),
//     Leader of the Pack, Natural Instinct 2 (crits do 2.2 times as much), Rend and Tear 5, Natural Reaction 5 (5 rage a dodge), Primal Bite. Restoration: Heart of the Wild 5, Naturalist 5 (10% damage)
// Costs, cooldowns and what threat each ability makes are that data's as well. Health, damage, how often a bear dodges, is missed and is crushed, what armor leaves of a hit and how much rage a hit gives
// come from a raid's combat logs with a bear as the tank, talents, trinkets and the raid's help included. Guesses: how much a boss's magic is resisted, and everything in cat form.
(function (G) {
'use strict';
const T = G.druidTalents({ 'Ferocity': 5, 'Furor': 1, 'Feral Swiftness': 2, 'Sharpened Claws': 2, 'Predatory Discipline': 1, 'Blood Frenzy': 2, 'Leader of the Pack': 1, 'Rend and Tear': 5, 'Naturalist': 5 });
const AP = 1600, CAT = .72, CRITS = 2.2, RAGED = 5;
const H = { // averages of hits that weren't critical; Lacerate's for each stack it then has
  maul: 430, swipe: 119, primal: 327, lacerate: 58, torn: 18.4, white: 190,
  shred: 533 * CAT, claw: 302 * CAT, ravage: 778 * CAT, rake: () => 76 + .061 * AP, raked: () => (42 + .065 * AP) * 1.02, rip: (n) => (19 + 31.9 * n + .0114 * Math.min(n, 4) * AP) * 1.15, bite: (n) => (102 + 181 * n + .037 * n * AP) * .75,
  spell: 1, heal: 1,
};
const LEFT = .35, LEATHER = .55, RESISTED = .85; // of a hit after a bear's armor; of one that was measured on leather; of magic
const RAGE = { body: .0055, magic: .0072, white: 11.25 }; // rage for each point of a hit before armor (.0064 from bosses who use rage themselves, .0036 from those with mana); of a white hit, a critical one twice that
const HATE = { bear: 2.15, cat: .71, extra: { Maul: 1.2, Swipe: 1.75, 'Primal Bite': 2.1, Lacerate: 1.5 }, tick: 2.3, roar: 48, faerie: 120 }; // threat: of all damage in a form, and times that for these
const MOST = 5, LASTS = 15;
const near = (g, r) => g.foes().filter((u) => g.far(u.i) <= r + (G.boss.reach || 5) - 5 && !g.high(u.i));

const base = G.druidSpells(T, H), bear = (o) => ({ form: 'bear', power: 'rage', foe: 1, clear: 1, ...o });
const A = { ...base,
  'Lacerate': bear({ art: 1235827, cost: 15, use: (g) => {
    const w = g.wounds[g.P.foe], was = w.lacerate && w.lacerate.to > g.t ? w.lacerate : null; if (!g.land('Lacerate')) return; const n = Math.min(MOST, (was ? was.stacks : 0) + 1), q = g.dot('lacerate', 'Lacerate', LASTS, 3, 0, { crit: true, times: CRITS });
    q.stacks = n; if (was) { q.from = was.from; q.next = was.next; } g.strike('Lacerate', H.lacerate * n, { sure: true, times: CRITS }); } }),
  'Primal Bite': bear({ art: 1238070, cost: 15, cd: 6, use: (g) => g.strike('Primal Bite', H.primal, { times: CRITS }) }),
  'Swipe': { ...base.Swipe, use: (g) => g.around(g.P, 8, 3, (u) => g.strike('Swipe', H.swipe, { on: u, times: CRITS })) },
  'Growl': { ...base.Growl, hush: 1, use: (g) => g.tank.taunt(g.P.foe) },
  'Challenging Roar': { ...base['Challenging Roar'], hush: 1, use: (g) => { g.act(); for (const u of near(g, 10)) g.tank.taunt(u.i, 6, false); } },
  'Demoralizing Roar': { ...base['Demoralizing Roar'], use: (g) => { g.act(); for (const u of near(g, 10)) { g.wounds[u.i].roar = { from: g.t, to: g.t + 30 }; g.tank.mine(u.i, HATE.roar); } } },
  'Faerie Fire': { ...base['Faerie Fire'], use: (g) => { if (g.land('Faerie Fire')) { g.mark('faerie', 40); g.tank.mine(g.P.foe, HATE.faerie); } } },
  'Bash': { ...base.Bash, holds: 4 },
  'Greater Stoneshield Potion': { icon: 'inv_potion_69', cd: 120, gcd: false, group: 'potion', count: 5, hush: 1, use: (g) => g.buff('Greater Stoneshield Potion', 120) },
};

// Growl on Z and Challenging Roar on Shift+Z are where WallhackJack's own druid has them (the bottom row of his screenshots is the same in every form). The charge is on Shift + wheel button as both warriors have it. The rest is ours: what is pressed most on the side buttons, the others where the cat's bear page has them (feral.js). Out of form it is WallhackJack's own caster bar.
const SWAP = { 's-Digit1': 'Major Healthstone', 's-Digit2': 'Healing Potion', 's-Digit3': 'Greater Stoneshield Potion', 's-Digit5': 'Damage Sigmoid', M5: 'Dire Bear Form', 's-KeyC': '', 's-KeyQ': "Elune's Light" };
const BARS = G.DRUID.bars.map(([n, k]) => [SWAP[k] ?? n, k]);
for (const [i, n] of [[36, 'Shadowmeld'], [37, 'Thistle Tea'], [38, 'Major Frenzy Potion'], [39, ''], [40, 'Greater Shadow Protection Potion']]) BARS[i] = [n, ''];
const page = (o) => BARS.map(([, k]) => (k && k in o ? o[k] : null)), PAGES = structuredClone(G.DRUID.pages);
PAGES.bear = page({ KeyQ: 'Swipe', KeyE: 'Maul', KeyR: 'Demoralizing Roar', KeyF: 'Enrage', Digit1: 'Frenzied Regeneration', Digit2: '', Digit3: 'Bash', Digit4: '', M5: 'Lacerate', M4: 'Primal Bite', M3: 'Maul', 's-M3': 'Feral Charge (Bear)', KeyZ: 'Growl', 's-KeyZ': 'Challenging Roar' });
// Where the keys were at first, for bars kept from then (bars.js).
const PAGED = { bear: [['Maul', 'KeyQ', 'KeyE'], ['Growl', 'KeyE', 'KeyZ'], ['Swipe', 'KeyR', 'KeyQ'], ['Demoralizing Roar', 'KeyZ', 'KeyR'], ['Challenging Roar', 'KeyV', 's-KeyZ'], ['Feral Charge (Bear)', 'KeyF', 's-M3'], ['Enrage', 'Digit2', 'KeyF']], '': [["Elune's Light", 's-KeyZ', 's-KeyQ']] };
const WATCH = [['Enrage', 'Growl', 'Frenzied Regeneration', 'Demoralizing Roar', 'Lacerate', 'Primal Bite', 'Faerie Fire', 'Barkskin'], ['Challenging Roar', 'Bash', 'Clearcasting', 'Greater Stoneshield Potion', "Blackhand's Breadth", 'Damage Sigmoid', "Elune's Light", 'Feral Charge (Bear)', 'Innervate', 'Juju Flurry']];

G.SPECS.guardian = G.druidSpec({
  id: 'guardian', idle: ['Remove Curse', "Nature's Grasp", 'Revive', 'Gift of the Wild', 'Hibernate', 'Travel Form', 'Aquatic Form', 'Thorns'], woes: { Growl: 'No growl', 'Primal Bite': 'All bark' }, spec: 'Guardian', role: 'tank', body: 'leather', points: true,
  hp: 13088 - G.DRUID.bear.hp, abilities: A, bars: BARS, big: ['Greater Stoneshield Potion', "Blackhand's Breadth", 'Damage Sigmoid'], pages: PAGES, paged: PAGED, watch: WATCH, called: { 'Thistle Tea': 'Restore Energy' }, pics: { 'Windfury Totem': 10610 },
  dots: [['lacerate', 1235827], ['faerie', 9907], ['roar', 9898], ['rip', 9896], ['rake', 9904], ['moonfire', 9835]],
  ready: (P) => [P.lost && ['He is after someone else', 'Growl', '#ff4a3a', null], P.form !== 'bear' && ['You are not a bear', 'Dire Bear Form', '#ff5a3c', null], P.buffs.Clearcasting && ['The next ability is free', 'Clearcasting', '#7fd8ff', P.buffs.Clearcasting]].filter(Boolean),
  files: ['caster.js', 'blows.js'], hud(g, { $, view }) { const claws = G.blows(g, view, true), points = $('points'); return { update(t) { claws.draw(t); points.hidden = g.P.form !== 'cat'; } }; },
  grade: { kit: new Set(["Elune's Light", "Blackhand's Breadth", 'Primal Bite', 'Barkskin']), gear: [[13965, 0, 0, 0]], wounds: { lacerate: 'Lacerate', faerie: 'Faerie Fire', roar: 'Demoralizing Roar', rip: 'Rip', rake: 'Rake' },
    detail: (x) => { x.tally.You.taken = { Melee: [G.game.bitten, 0, 0] }; } }, // Mauls are only asked for while something hits them
  sim(g, s) {
    const crit = (name) => (/Wrath|Starfire|Moonfire|Hurricane/.test(name) ? .05 : .19) + G.kitCrit(g.P), might = () => 1 + G.kitMight(g.P), is = () => g.P.form === 'bear', on = (n) => g.P.buffs[n];
    g.hears.push((kind, o) => {
      if (kind === 'hit' && is() && !o.extra) { if (o.big && !o.tick) g.give('rage', RAGED); const k = o.name === 'Lacerate' && o.tick ? HATE.tick : HATE.extra[o.name]; if (k) g.tank.mine(o.u, o.n * (k - 1)); }
      if (kind === 'met' && o.name === 'Melee' && (o.how === 'hit' || o.how === 'big')) g.bitten++;
    });
    return G.druidSim(g, s, { talents: T, start: 'bear', crit, might, wrap: (rules) => ({ ...rules,
      reset(P) { rules.reset(P); P.lost = false; g.bitten = 0; },
      // from the front, out of 700 Mauls and 800 Lacerates
      slips: (name) => (is() && /^(Maul|Swipe|Lacerate|Primal Bite|Melee)$/.test(name) ? { miss: .055, dodge: .03, parry: .09 } : rules.slips(name)),
      swings() { const q = rules.swings(); if (q && is()) q.hands[0][2] = H.white; return q; },
      swing(k, u) { const P = g.P; if (!is() || !P.maul) return false; P.maul = false; if (g.strike('Maul', H.maul, { on: u, times: CRITS })) swung(true); return true; }, // it takes the white hit's place and gives no rage
      struck() { if (is()) swung(false); else rules.struck(); },
      tick(t, dt) { rules.tick(t, dt); g.P.lost = !!g.tank.alert; for (const w of g.wounds) { const q = w.lacerate; if (q) q.n = H.torn * q.stacks * might(); if (w.stun && t > w.stun.to) delete w.stun; } },
      guard(n, by) {
        const P = g.P, X = G.boss.tank || {}, magic = X.magic && X.magic.test(by) || G.boss.dark && G.boss.dark.test(by), raw = !magic && (g.tank.raw || X.raw && X.raw.test(by)); if (on('Barkskin')) n *= .8; if (magic) { if (is()) g.give('rage', n * RAGE.magic); return n * RESISTED; }
        if (!is()) return raw ? n * .65 : n; g.give('rage', (raw ? n : n / .6) * RAGE.body); n *= raw ? LEFT : LEATHER; if (on('Greater Stoneshield Potion')) n *= .89; if (on('Enrage')) n *= 1.1; return n; },
      running: (w) => ({ ...rules.running(w), Lacerate: w.lacerate }),
      // ---- the tank's side, tank.js ----
      value: 0, tended: 1.15 /* our pick: without a shield more gets through */, threat: () => HATE[g.P.form] || 1,
      table: () => (is() ? { miss: .09, dodge: .28, parry: 0, block: 0, crit: .015, crush: .16 } : { miss: .07, dodge: .18, parry: 0, block: 0, crit: .05, crush: .16 }),
      met(how) { if (how === 'dodge' && is()) g.give('rage', RAGED); },
    }) });
    // A swing that landed: Omen of Clarity, the totem's extra swing, and rage unless a Maul took it
    function swung(maul) {
      const P = g.P; if (g.t >= P.omen && Math.random() < 1 / 12) { P.omen = g.t + 10; g.buff('Clearcasting', 15); }
      if (!maul) g.give('rage', RAGE.white * (g.critted ? 2 : 1)); if (g.windfury() && Math.random() < .13) { const big = Math.random() < crit('Melee'); g.deal(P.foe, 279 * g.roll() * (big ? 2.1 : 1), 'Windfury Totem', { extra: true, big }); }
    }
  },
  meter: { title: 'Threat', word: 'damage', rows: (g) => g.F.raid.map((_, i) => [g.tank.threat(g.P.foe >= 0 ? g.P.foe : 0, i), i]), mine: (g) => g.done[g.me] },
});
})(globalThis.GAME);
