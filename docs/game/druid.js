// What all druids share: forms and shifting, mana, energy and rage, the spells and the cat's and bear's abilities. A spec's file (feral.js) says which
// talents it has, how hard it hits and lays out the bars. Nobody picks talents in the game: `druidTalents` turns a spec's into fixed bonuses.
// Costs, cooldowns, ranges and spell damage are the game's own data (github.com/wowsims/forever). What a cat's and a bear's abilities do and cost,
// speeds, mana and rage were measured in the combat logs of cats in raids; what is a guess says so.
(function (G) {
'use strict';
const BASE = 1244; // base mana, which most druid costs are a share of
const D = G.DRUID = {
  hp: 7318, mana: 4804, base: BASE, gain: 23, // mana a second in a fight, without Judgement of Wisdom (sim.js)
  bear: { hp: 2395, soak: .68, white: 200, every: 2.5 }, cat: { white: 154, every: 1 }, owl: { soak: .63 }, // soak: what its armor (7,477, a moonkin's 7,645) lets through of what leather does
  crits: 2.12, ticks: 2.22, // how much a crit does, of a hit and of a bleed's tick
  frenzied: 175, // health of each rage of Frenzied Regeneration (1,175 a second in the logs with 10 at most)
};

// ---- talents ----
// The ones that do something in the game, by name, with their points. The numbers are for one point.
G.druidTalents = (has) => { const n = (k) => has[k] || 0; return {
  furor: .2 * n('Furor'), swift: .15 * n('Feral Swiftness'), frenzy: .5 * n('Blood Frenzy'), tear: .03 * n('Rend and Tear'), shredding: 6 * n('Shredding Attacks'), ferocity: n('Ferocity'),  keeps: !!n('Predatory Discipline'), 
  touch: 3.5 - .1 * n('Naturalist'), shift: 1 - .1 * n('Natural Shapeshifter'),
  crit: .02 * n('Sharpened Claws') + .03 * n('Leader of the Pack') + .01 * n("Nature's Majesty"),
}; };

// ---- the abilities ----
// form: the form it needs. human: a spell, which leaves any form by itself, as the logs show it. clear: Clearcasting pays for it.
const mana = (share) => Math.floor(BASE * share), none = () => 0, bled = (w) => !!(w && (w.rip || w.rake));
// A blow: more on a bleeding enemy (Rend and Tear); true if it landed.
const blow = (g, name, n) => g.strike(name, n * (bled(g.wounds[g.P.foe]) ? 1 + g.talents.tear : 1), { times: D.crits });
// One that builds a combo point; a critical one can give another (Blood Frenzy: each of 325 in a log did). Those two together look like more: a bigger number with two points beside it (hud.js, f.twin) and the claws of blows.js.
const build = (g, name, n) => { g.critted = false; if (!blow(g, name, n)) return false; const two = g.critted && Math.random() < g.talents.frenzy; g.gain(two ? 2 : 1); if (two) { const f = g.floats.findLast((q) => q.mine && q.name === name && q.big); if (f) f.twin = true; for (const h of g.hears) h('twin', { u: g.P.foe, name }); } return true; };
const to = (g, on, n, name) => { if (g.P.sure) n *= 1.5; if (on === undefined || on === g.me) g.heal(n, name); else { const m = g.mates[on]; if (m && !m.dead && g.H) g.H.heal(on, n, name); } };
const nuke = (g, name, n) => { g.strike(name, n, { school: 8, times: 1.5 }); };

// H: how hard the spec hits (feral.js).
G.druidSpells = (T, H) => {
  const cat = (o) => ({ form: 'cat', power: 'energy', gcd: 1, foe: 1, clear: 1, ...o }), bear = (o) => ({ form: 'bear', power: 'rage', ...o }), spell = (o) => ({ human: 1, power: 'mana', ...o }), form = (art, name, share) => ({ art, power: 'mana', cost: (g) => (g.P.form === name ? 0 : Math.floor(mana(share) * T.shift)), use: (g) => g.shift(g.P.form === name ? '' : name), lit: (P) => P.form === name, hush: 1 });
  return {
    // forms
    'Cat Form': form(768, 'cat', .55), 'Dire Bear Form': form(9634, 'bear', .55),
    'Travel Form': { art: 783, power: 'mana', cost: mana(.2), no: 'You can only do that outdoors' }, 'Aquatic Form': { art: 1066, power: 'mana', cost: mana(.2), no: 'You can only do that while swimming' },
    'Shifting Power': { art: 1322605, form: 'cat', power: 'mana', cost: Math.floor(mana(.55) * T.shift), gcd: 1, cd: 8, hush: 1, use: (g) => g.energy(40) },
    // cat
    'Shred': cat({ art: 9830, cost: 60 - T.shredding, back: 1, points: 1, turns: (P) => (P.stealth === 'Prowl' ? 'Ravage' : ''), lit: (P) => !!P.buffs.Clearcasting, use: (g) => build(g, 'Shred', H.shred) }),
    'Claw': cat({ art: 9850, cost: 45 - T.ferocity, points: 1, use: (g) => build(g, 'Claw', H.claw) }),
    'Rake': cat({ art: 9904, cost: 40 - T.ferocity, points: 1, use: (g) => { if (build(g, 'Rake', H.rake())) g.torn('rake', 'Rake', 9, 3, H.raked); } }),
    'Rip': cat({ art: 9896, cost: 30, ends: 1, use: (g, n) => { if (g.land('Rip')) { g.torn('rip', 'Rip', 12, 2, () => H.rip(n)); g.P.points = 0; } } }),
    'Ferocious Bite': cat({ art: 19574, cost: 35, ends: 1, use: (g, n) => { const more = T.keeps ? 0 : g.P.energy; if (blow(g, 'Ferocious Bite', H.bite(n) + more * 3.1)) { if (more) g.P.energy = 0; g.P.points = 0; } } }),
    'Ravage': cat({ art: 9867, cost: 60, open: 1, back: 1, use: (g) => build(g, 'Ravage', H.ravage) }),
    'Pounce': cat({ art: 9827, cost: 50, open: 1, immune: 1 }),
    'Cower': cat({ art: 9892, cost: 20, cd: 10, clear: 0, use: none }),
    'Feral Charge (Cat)': cat({ art: 414924, cd: 30, far: 25, near: 8, clear: 0, use: (g) => g.leap() }),
    'Dash': { art: 9821, form: 'cat', cd: 300, gcd: false, hush: 1, use: (g) => g.buff('Dash', 15) },
    'Prowl': { art: 9913, form: 'cat', cd: 10, gcd: false, calm: 1, hush: 1, use: (g) => (g.P.stealth === 'Prowl' ? g.show() : g.hide('Prowl', 1e9)), lit: (P) => P.stealth === 'Prowl' },
    // bear
    'Maul': bear({ art: 9881, cost: 15 - T.ferocity, foe: 1, gcd: false, clear: 1, use: (g) => { g.P.maul = true; }, lit: (P) => P.maul }),
    'Swipe': bear({ art: 9908, cost: 20 - T.ferocity, foe: 1, clear: 1, use: (g) => g.around(g.P, 8, 3, (u) => g.strike('Swipe', H.swipe, { on: u, times: 2 })) }),
    'Demoralizing Roar': bear({ art: 9898, cost: 10, use: (g) => { g.act(); g.around(g.P, 10, 99, (u) => { g.wounds[u].roar = { from: g.t, to: g.t + 30 }; }); } }),
    'Bash': bear({ art: 8983, cost: 10, cd: 60, foe: 1, immune: 1 }), 'Growl': bear({ art: 6795, cd: 8, foe: 1, gcd: false, use: none }), 'Challenging Roar': bear({ art: 5209, cost: 15, cd: 600, use: (g) => g.act() }),
    'Enrage': bear({ icon: 'ability_racial_bearform', cd: 60, gcd: false, hush: 1, use: (g) => { g.give('rage', 10); g.buff('Enrage', 10); } }),
    'Frenzied Regeneration': bear({ art: 1161, cd: 180, gcd: false, use: (g) => { g.buff('Frenzied Regeneration', 10); g.P.nextFrenzied = g.t + 1; } }),
    'Feral Charge (Bear)': bear({ art: 414924, cost: 5, cd: 15, foe: 1, far: 25, near: 8, use: (g) => g.leap(true) }),
    // in any form
    'Faerie Fire': { art: 9907, power: 'mana', cost: (g) => (g.P.form ? 0 : 115), foe: 1, far: 30, use: (g) => { if (g.land('Faerie Fire')) g.mark('faerie', 40); } },
    'Barkskin': { art: 10428, cd: 60, gcd: false, hush: 1, use: (g) => g.buff('Barkskin', 15) },
    "Nature's Grasp": { art: 17329, power: 'mana', cost: 125, cd: 60, hush: 1, use: (g) => g.buff("Nature's Grasp", 45) },
    // spells
    'Moonfire': spell({ art: 9835, cost: 375, foe: 1, far: 30, clear: 1, use: (g) => { if (g.land('Moonfire')) { g.strike('Moonfire', 151 * H.spell, { sure: true, school: 64, times: 1.5 }); g.dot('moonfire', 'Moonfire', 12, 3, 70 * H.spell); } } }),
    'Wrath': spell({ art: 9912, cost: 120, cast: 2, foe: 1, far: 30, clear: 1, use: (g) => nuke(g, 'Wrath', 143 * H.spell) }),
    'Starfire': spell({ art: 9876, cost: 315, cast: 3.5, foe: 1, far: 30, clear: 1, use: (g) => nuke(g, 'Starfire', 557 * H.spell) }),
    'Hurricane': spell({ art: 439440, cost: 1495, channel: () => ({ time: 10, ticks: 10 }), foe: 1, far: 30, clear: 1, begin: (g) => { const p = g.state(g.F.units[g.P.foe], g.t); g.storm = { t: g.t, x: p.x, z: p.z, to: g.t + 10.1 }; }, cut: (g) => { g.storm = null; }, tick: (g) => { if (g.storm) g.around(g.storm, 10, 99, (u) => { const big = Math.random() < .1 + G.sure(g.P); g.deal(u, 150 * H.spell * g.roll() * (big ? 1.5 : 1), 'Hurricane', { tick: true, big }); }); } }),
    'Entangling Roots': spell({ art: 9853, cost: 125, cast: 1.5, foe: 1, far: 30, immune: 1 }), 'Hibernate': spell({ art: 18658, cost: 150, cast: 1.5, foe: 1, far: 30, immune: 1 }),
    'Healing Touch': spell({ art: 9889, cost: 755, cast: T.touch, clear: 1, hush: 1, use: (g, n, on) => to(g, on, 2030 * H.heal * g.roll(), 'Healing Touch') }),
    'Regrowth': spell({ art: 9858, cost: 525, cast: 2, clear: 1, hush: 1, use: (g, n, on) => { to(g, on, 1086 * H.heal * g.roll(), 'Regrowth'); g.grow('Regrowth', 21, 3, 148 * H.heal, on); } }),
    'Rejuvenation': spell({ art: 9841, cost: 335, clear: 1, hush: 1, use: (g, n, on) => g.grow('Rejuvenation', 12, 3, 177 * H.heal, on) }),
    // its size is a guess, and much too high: the 18,221 it came from is a boss's Tranquility. A druid's heals its own party for 285 and 6.7% of spell power (resto.js)
    'Tranquility': spell({ art: 9863, about: `Heals everyone in the raid for about ${Math.round(1822 * H.heal).toLocaleString('en-US')} every 2 sec for 10 sec. Stand still while it lasts.`, cost: 925, cd: 300, hush: 1, clear: 1, channel: () => ({ time: 10, ticks: 5 }), tick: (g) => { for (const i of g.living()) to(g, i, 1822 * H.heal * g.roll(), 'Tranquility'); } }),
    'Innervate': spell({ icon: 'spell_nature_lightning', cost: mana(.05), cd: 360, hush: 1, use: (g) => g.buff('Innervate', 20) }),
    'Rebirth': spell({ art: 355, cost: mana(.85), cast: 2, cd: 1800, hush: 1, count: 8, use: (g) => g.raise() }),
    'Revive': spell({ art: 1237951, cost: mana(.75), cast: 10, calm: 1, hush: 1, use: none }), 'Remove Curse': spell({ art: 2782, cost: mana(.1), hush: 1, use: none }),
    'Abolish Poison': spell({ art: 2893, cost: mana(.16), hush: 1, use: none }), 'Thorns': spell({ art: 9910, cost: 320, hush: 1, use: (g) => g.buff('Thorns', 600) }),
    'Gift of the Wild': spell({ art: 21850, cost: 1200, hush: 1, use: (g) => g.buff('Gift of the Wild', 3600) }),
    // Not to press: what they have for a while, for the pictures. Poised: at full energy out of a fight, the next ability costs 10 less. One that Clearcasting pays for leaves it alone.
    'Clearcasting': { art: 16870, no: 'It comes by itself' }, 'Poised': { icon: 'ability_racial_darkflight', no: 'It comes by itself' },
    // things
    'Thistle Tea': { icon: 'inv_drink_milk_05', cd: 300, gcd: false, count: 1, hush: 1, use: (g) => { if (g.P.form === 'cat') g.energy(100); } },
    'Demonic Rune': { icon: 'inv_misc_rune_04', cd: 120, gcd: false, count: 5, hush: 1, use: (g) => { g.give('mana', 900 + Math.random() * 600); } },
    'Major Mana Potion': { icon: 'inv_potion_76', cd: 120, gcd: false, group: 'potion', count: 5, hush: 1, use: (g) => { g.give('mana', 1350 + Math.random() * 900); } },
  };
};

// ---- what every druid's spec has ----
// The forms share the player's three resources: the big bar shows the form's own, the thin one mana. A moonkin has the caster's bars and mana.
// hp, mana and gain (mana a second, a number or (P) => number) are the cat's unless the spec has its own.
const animal = (P) => (P.form === 'cat' || P.form === 'bear' ? P.form : '');
G.druidSpec = ({ mana: full = D.mana, gain = (P) => D.gain * (P.buffs.Innervate ? 6 : 1), ...s }) => ({
  cls: 'Druid', files: ['caster.js'], race: 'Night Elf', hp: D.hp, gcd: 1.5, power: (P) => (P.form === 'cat' ? 'energy' : P.form === 'bear' ? 'rage' : 'mana'), also: (P) => (animal(P) ? 'mana' : ''), page: animal,
  powers: { mana: { max: full, start: full, gain, label: 'Mana' }, energy: { max: 100, start: 100, gain: (P) => (P.form === 'cat' ? 10 : 0), label: 'Energy' }, rage: { max: 100, start: 0, gain: (P) => (P.buffs.Enrage ? 2 : 0), label: 'Rage' } },
  dots: [['rip', 9896], ['rake', 9904], ['faerie', 9907], ['roar', 9898], ['moonfire', 9835]], ...s,
  hud: (g, o) => { const more = s.hud && s.hud(g, o), clear = omen(g, o); return { ...more, update(t) { clear.update(t); if (more) more.update(t); } }; },
  view: (g, o) => { const more = s.view && s.view(g, o); return { draw(t, ctx) { drawn(g, t, o); if (more) more.draw(t, ctx); } }; },
});
// How often an animal's blows fail: in a cat's log 23 of 403 from behind a boss (4 missed, 19 dodged), its white hits 2% and 4%. From the front they can be parried as well: the classic game's 14% for a boss,
// which fits the log (about 6 in 30), but it has too few blows from there to measure it.
const SLIPS = { hit: { miss: .01, dodge: .05, parry: .14 }, white: { miss: .02, dodge: .04, parry: .14 } }, PAWS = /^(Shred|Claw|Rake|Rip|Ferocious Bite|Ravage|Maul|Swipe)$/;
const FORMS = { cat: 'Cat Form', bear: 'Dire Bear Form', owl: 'Moonkin Form' };
// What a moonkin has to leave its form for. Everything else it can cast as it is, as the logs show; Tranquility and Swiftmend are a guess.
const HEALING = /^(Healing Touch|Regrowth|Rejuvenation|Lifebloom|Swiftmend|Wild Growth|Tranquility)$/;
// own: what only this spec has, each called beside the druids' own rule of that name: { reset(P), tick(t, dt), after(a), running(w), haste(), calm(name) } (specs.js, caster.js).
// wrap: (rules) => rules, a healer's own go round these (resto.js).
G.druidSim = (g, s, { talents: T, start = '', crit, might, own = {}, wrap = (rules) => rules }) => {
  const { raid, me, units, living } = s, dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  g.talents = T; g.living = living; g.hears.push((kind, o) => { if (kind === 'hit' && !o.tick) g.critted = o.big; });
  Object.assign(g, {
    // Into a form, or '' = out of all. Any shift frees them from a root. Furor keeps part of the energy a cat had, and of what would have come back since.
    shift(form) {
      const P = g.P, was = P.form; if (was === form) return; if (was === 'cat') P.kept = { n: P.energy, t: g.t }; if (P.stealth === 'Prowl') g.show(); for (const k of [FORMS[was], 'Enrage', 'Frenzied Regeneration', 'Dash']) delete P.buffs[k];
      P.form = form; P.body = form || undefined; P.maul = false; P.turned = g.t; g.free(); const max = G.spec.hp + (form === 'bear' ? D.bear.hp : 0); P.hp = Math.min(max, P.hp * max / P.max); P.max = max; if (form) g.buff(FORMS[form], 1e9);
      if (form === 'cat') P.energy = P.kept ? Math.min(100, (P.kept.n + 10 * (g.t - P.kept.t)) * T.furor) : 100; if (form === 'bear') P.rage = Math.random() < T.furor ? 10 : 0; P.mh = Math.max(P.mh, g.t + .5);
    },
    // A bleed: how hard a tick is gets looked up at each one, nothing is locked in.
    torn(key, name, len, every, size) { Object.assign(g.dot(key, name, len, every, 0, { crit: true, times: D.ticks }), { size }); },
    around(at, r, most, f) { let n = 0; for (const u of g.foes()) { const p = g.state(u, g.t); if (n < most && dist(p, at) < r + u.reach * .85) { n++; f(u.i); } } },
    // Feral Charge: behind an enemy as a cat, in front of it as a bear
    leap(front) { const u = units[g.P.foe], p = g.state(u, g.t), d = u.reach * .85 + 1.2, a = front ? Math.atan2(-(g.P.z - p.z), g.P.x - p.x) : p.f + Math.PI, [x, z] = g.keep(p.x + Math.cos(a) * d, p.z - Math.sin(a) * d, 1); g.P.run = { x, z, v: 32, done() { const q = g.state(u, g.t); g.P.f = Math.atan2(-(q.z - g.P.z), q.x - g.P.x); } }; g.P.vy = 5; },
    grow(name, len, every, n, on) { const i = on === undefined ? me : on; g.hots = g.hots.filter((q) => q.name !== name || q.i !== i); g.hots.push({ name, i, next: g.t + every, every, to: g.t + len + .05, n }); if (i === me) g.buff(name, len); },
    fallen: () => g.mates.findIndex((m, i) => i !== me && m.dead), raise() { const m = g.mates[g.fallen()]; if (m) { m.dead = null; if (g.H) g.hp[m.i] = g.H.max(m.i) * .4; } },
  });
  const flows = () => { if (Math.random() < 1 / 15 * (g.P.form === 'bear' ? 2.5 : 1) / 2 && g.t >= g.P.omen) { g.P.omen = g.t + 10; g.buff('Clearcasting', 15); } };
  const free = (a) => a.clear && g.P.buffs.Clearcasting, poised = (a) => a.power === 'energy' && g.P.buffs.Poised, physical = (by) => !(G.boss.dark && G.boss.dark.test(by)) && !/Blizzard|Snowdrift|Geode Pulse|Unstable Amethyst/.test(by);
  return G.caster(g, s, wrap({
    ...own, crit, might, reset(P) { if (own.reset) own.reset(P); P.form = ''; P.kept = null; P.maul = false; P.omen = -99; P.turned = -99; g.hots = []; g.storm = null; P.buffs['Gift of the Wild'] = { from: g.t, to: g.t + 3600 }; const form = g.carry ? g.carry.was.form : start; if (form) g.shift(form); P.turned = -99; },
    speed: () => (g.P.stealth === 'Prowl' ? .7 : 1) * (g.P.buffs.Dash ? 1.6 : g.P.form === 'cat' ? 1 + T.swift : 1),
    press(a) { if (a.human && g.P.form && (g.P.form !== 'owl' || HEALING.test(a.name))) g.shift(''); return false; },
    cost: (a, n) => (!n ? n : free(a) ? 0 : poised(a) ? Math.max(0, n - 10) : n), paid(a) { if (free(a)) delete g.P.buffs.Clearcasting; else if (poised(a) && a.cost) delete g.P.buffs.Poised; }, missed: (name, paid) => { if (g.P.form === 'cat') g.energy(paid * .8 | 0); },
    why(a) { const P = g.P;
      if (a.form && P.form !== a.form) return `Must be in ${FORMS[a.form]}`; if (a.open && P.stealth !== 'Prowl') return 'Must be prowling'; if (a.near && P.foe >= 0 && g.far(P.foe) < a.near) return 'Too close'; if (a.name === 'Maul' && P.maul) return 'Already waiting for the next swing';
      if (a.name === 'Shifting Power' && P.energy >= 100) return 'Energy is full'; if (a.name === 'Rebirth' && g.fallen() < 0) return 'Nobody is dead'; return ''; },
    look(a) { const P = g.P; if (a.form && P.form !== a.form || a.open && P.stealth !== 'Prowl' || a.name === 'Rebirth' && g.fallen() < 0) return 'no'; if (a.near && P.foe >= 0 && g.far(P.foe) < a.near) return 'far'; return ''; },
    slips: (name) => (name === 'Melee' ? animal(g.P) && SLIPS.white : PAWS.test(name) && SLIPS.hit),
    swings: () => (g.P.casting && !g.P.casting.a.moves ? null : g.P.form === 'cat' ? { hands: [['mh', D.cat.every, D.cat.white, .08]] } : g.P.form === 'bear' ? { hands: [['mh', D.bear.every, D.bear.white, .08]] } : { hands: [['mh', 3, 120, .08]] }),
    swing(k, u) { if (g.P.form !== 'bear' || !g.P.maul) return false; g.P.maul = false; g.strike('Maul', g.maul || 428, { times: 2.3 }); g.give('rage', 5); return true; },
    struck() { flows(); if (g.P.form === 'bear') g.give('rage', 12 + (g.critted && T.frenzy ? 5 : 0)); /* a guess, 12 a swing */ if (g.windfury() && Math.random() < .13) { const big = Math.random() < .4 + G.sure(g.P); g.deal(g.P.foe, 182 * g.roll() * (big ? 1.9 : 1), 'Windfury Totem', { extra: true, big }); } },
    tick(t, dt) {
      const P = g.P; if (!g.fighting() && P.form === 'cat' && P.energy >= 100 && !P.buffs.Poised) g.buff('Poised', 1e9); for (const w of g.wounds) { for (const k of ['rip', 'rake']) if (w[k]) w[k].n = w[k].size() * might(w[k].name); for (const k of ['faerie', 'roar']) if (w[k] && t > w[k].to) delete w[k]; }
      for (const q of g.hots) if (t >= q.next && t <= q.to) { q.next += q.every; to(g, q.i, q.n, q.name); } g.hots = g.hots.filter((q) => t <= q.to); if (g.storm && t > g.storm.to) g.storm = null;
      if (P.buffs['Frenzied Regeneration'] && t >= P.nextFrenzied) { P.nextFrenzied += 1; const n = Math.min(10, P.rage); P.rage -= n; if (n) g.heal(n * D.frenzied * .7, 'Frenzied Regeneration'); }
      if (own.tick) own.tick(t, dt);
    },
    guard(n, by) { const P = g.P, body = physical(by); if (body && P.buffs.Barkskin) n *= .8; if (body && P.form === 'owl') n *= D.owl.soak; if (P.form === 'bear') { if (body) n *= D.bear.soak; g.give('rage', Math.min(20, n / P.max * 60)); } return n; },
    running: (w) => ({ Rip: w.rip, Rake: w.rake, 'Faerie Fire': w.faerie, 'Demoralizing Roar': w.roar, Moonfire: w.moonfire, ...Object.fromEntries(['Barkskin', 'Dash', 'Innervate', 'Frenzied Regeneration', 'Enrage', "Nature's Grasp", 'Regrowth', 'Rejuvenation', 'Clearcasting', 'Poised', "Elune's Light"].map((n) => [n, g.P.buffs[n]])), ...(own.running ? own.running(w) : {}) }),
  }));
};

// ---- Omen of Clarity, for those who play without sound: two leaves of light either side of the player and a burst as it comes, a glow on the energy bar and on what to spend it on while it lasts ----
function omen(g, { $, make }) {
  const box = make('div', $('hud')), word = make('b', box); box.id = 'omen'; word.textContent = 'Clearcasting'; for (const c of ['l', 'r']) { const s = make('span', box, c); s.innerHTML = '<svg viewBox="0 0 100 300" aria-hidden="true"><path d="M92 6C22 60 4 130 30 214c8 28 26 56 56 80C62 236 54 190 58 140 60 92 70 46 92 6Z"/><path d="M80 44C48 92 36 150 54 226 48 168 56 104 80 44Z"/></svg>'; }
  let was = null; return { update(t) { const q = g.over ? null : g.P.buffs.Clearcasting || null; if (q !== was) { box.classList.remove('on'); $('power').classList.toggle('clear', !!q); if (q) { void box.offsetWidth; box.classList.add('on'); } was = q; } if (q) box.classList.toggle('late', q.to - t < 4); } };
}

// ---- what only druids show in the fight: the puff of a shift, the storm on the floor ----
function drawn(g, t, { marks, glow }) {
  const P = g.P, s = t - P.turned, { hash } = REPLAY; if (s >= 0 && s < .6) for (let i = 0; i < 26; i++) { const a = i * 2.4, k = s / .6, r = .6 + k * (1.4 + hash(i) * 1.2); glow.put(P.x + Math.cos(a) * r, P.y + .4 + hash(i + 5) * 2.6 + k, P.z + Math.sin(a) * r, 1.3 * (1 - k), i % 3 ? '#7be08b' : '#ffe9a0', .8 * (1 - k)); }
  // the same in the world: a ring that runs out from their feet and motes that circle them
  const c = P.buffs.Clearcasting; if (c && !P.dead) { const k = (t - c.from) / .7; if (k < 1) for (const w of [0, .2]) if (k > w) marks.put(P.x, P.z, 1 + (k - w) * 9, 1, '#8fe4ff', 1 - k, .12, 0, { y: P.y }); for (let i = 0; i < 18; i++) { const a = t * 3.2 + i * Math.PI * 2 / 18, y = .3 + ((t * .9 + i * .37) % 1) * 2.6; glow.put(P.x + Math.cos(a) * 1.5, P.y + y, P.z + Math.sin(a) * 1.5, i % 3 ? .55 : .85, i % 3 ? '#7fd8ff' : '#e8fbff', .9 * (1 - y / 3.4)); } }
  const q = g.storm; if (q) { marks.put(q.x, q.z, 10, 1, '#8fd0c8', .7, .16); for (let i = 0; i < 60; i++) { const u = (t * (1.2 + hash(i)) + hash(i + 3)) % 1, a = i * 2.4 + t * 1.5, r = 10 * Math.sqrt(hash(i + 7)); glow.put(q.x + Math.cos(a) * r, 8 * (1 - u), q.z + Math.sin(a) * r, .45, i % 4 ? '#bfeee6' : '#ffffff', .6); } }
}
})(globalThis.GAME);
