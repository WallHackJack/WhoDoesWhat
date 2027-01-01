// What all shamans share: totems that stand where they were put down, shocks, lightning, shields, healing and Ghost Wolf. A spec's file (enhancement.js) says which
// talents it has, adds its own abilities and lays out the bars. Nobody picks talents in the game: `shamanTalents` turns a spec's into fixed bonuses.
// The sizes, crits, cooldowns and what mana was really paid are from eight Enhancement shamans in nine combat logs (December 23 to 29), on bosses, after everything that takes off or adds to a hit.
//
// Totems: one of each element at a time. What one gives reaches 30 yards, so a shaman who walks off with the boss loses it until they are called after them (Totemic Call) or put down anew.
//   g.totems = { Air: { name, slot, x, z, from, to, next, moved }, ... }. An ability with `totem: 'Air'` puts one down.
//   Whoever plays starts with three of them standing: Windfury, Strength of Earth and Mana Spring. The fire totem is theirs to choose.
//   Another shaman in the raid keeps the raid's own up just as well, so Windfury is theirs then and the player starts with Grace of Air.
//   `has(g, name)` = the player gets what this one gives, from whoever.
// Guesses: totems here are never killed (they have 5 health, but the logs don't say when one dies), how hard Chain Lightning hits first, when Tremor Totem pulses, what mail takes off a weapon's hit, and that only what is aimed at one person goes into a Grounding Totem (in the logs: Sonya's Shadow Strike, the Spirits' Shadow Sphere, Chain Lightning).
(function (G) {
'use strict';
const { cl, hash } = REPLAY;
const H = G.SHAMAN = {
  hp: 7000, mana: 6000, gain: 29, soak: .9, // mana a second in a fight, Mana Spring's 5 among them; Judgement of Wisdom is in sim.js
  crit: .21, times: 1.5, miss: .01, reach: 30, nova: 10,
  earth: 815, flame: 430, burn: 135, frost: 650, fire: 435, bolt: 1350, chain: 1100, shield: 300, searing: 74, magma: 112, // one hit that isn't critical
};
// The numbers are for one point, but for those whose sum is what the logs show.
G.shamanTalents = (has) => { const n = (k) => has[k] || 0; return { shock: 6 - .2 * n('Reverberation'), cheap: n('Shamanistic Focus') ? .555 : 1, clear: n('Elemental Focus') ? .1 : 0, quick: n('Improved Ghost Wolf') > 1, long: 20 * (1 + (n('Improved Fire Totems') ? 1 : 0)) }; };

const on = (g, n) => g.P.buffs[n], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), SLOTS = ['Fire', 'Earth', 'Air', 'Water'], AIMED = /^(Shadow Strike|Shadow Sphere|Chain Lightning|Shadow Bolt)$/;
const WEAPON = /^(Melee|Forceful Kick|Fan of Knives|Furious Smash|Crystal Breaker|Cleave|Tail Sweep|Whelp Bite|Infernal Slash|Vicious Bite)$/;
const near = (g, q, r, f) => { for (const u of g.foes()) if (!g.high(u.i) && dist(g.state(u, g.t), q) < r + u.reach * .85) f(u.i); };
// One spell on one enemy: true if it was critical, null if it missed
const hit = (g, name, u, base, o = {}) => {
  if (Math.random() < H.miss) { g.miss(u, name, 'Resist'); return null; }
  const big = Math.random() < H.crit + G.kitCrit(g.P), n = base * g.sham.power(name, u) * (1 + G.kitMight(g.P)) * g.roll() * (big ? H.times : 1); g.deal(u, n, name, { ...o, big }); if (g.sham.struck) g.sham.struck(name, u, big); return big;
};
const flash = (g, kind, u, n = 0, from) => { g.skies.push({ kind, u, n, from, t: g.t, seed: g.t * 7 % 97 }); if (g.skies.length > 12) g.skies.shift(); };
const to = (g, i, n, name) => { if (g.P.sure) n *= 1.5; if (i === undefined || i === g.me) g.heal(n, name); else { const m = g.mates[i]; if (m && !m.dead) m.hurt = Math.max(0, m.hurt - n / g.F.raid[i].max); } };

const totemAt = (g, slot) => { const q = g.totems[slot]; return q && g.t < q.to ? q : null; }, close = (g, q, r = H.reach) => !!q && dist(g.P, q) <= r;
const has = (g, name) => { if (g.sham.others().length && /^(Windfury|Strength of Earth|Mana Spring)/.test(name)) return true; for (const s of SLOTS) { const q = totemAt(g, s); if (q && q.name === name) return close(g, q); } return false; };
// Where each of them comes to stand round its shaman
const SEATS = { Fire: .8, Earth: -.8, Air: 2.3, Water: -2.3 }, seat = (g, slot) => { const a = g.P.f + SEATS[slot], [x, z] = g.keep(g.P.x + Math.cos(a) * 2.2, g.P.z - Math.sin(a) * 2.2, .5); return { x, z }; };
const gone = (g, slot, why) => { const q = g.totems[slot]; if (!q) return; const l = g.stood.find((s) => s.q === q); if (l) { l.to = Math.min(g.t, q.to); l.why = g.t >= q.to ? 'ran out' : why; } delete g.totems[slot]; };
const put = (g, name) => { const a = G.ABILITIES[name], slot = a.totem; gone(g, slot, `replaced by ${name}`); const q = g.totems[slot] = { name, slot, ...seat(g, slot), from: g.t, to: g.t + a.stands, next: g.t + (a.first ?? 1), moved: [] }; g.stood.push({ q, name, slot, t: g.t, to: q.to, why: '', moved: q.moved }); g.last[slot] = name; };
const totem = (slot, art, cost, stands, about, o) => ({ art, cost, totem: slot, stands, gcd: 1, hush: 1, about, lit: (P, g) => { const q = totemAt(g, slot); return !!q && G.ABILITIES[q.name].art === art; }, use(g) { put(g, this.name); }, ...o });
const shock = (T, o) => ({ foe: 1, far: 20, cd: T.shock, group: 'shock', clear: 1, ...o });
const four = (g) => SLOTS.map((s) => g.last[s]);

G.shamanSpells = (T) => ({
  'Earth Shock': shock(T, { art: 10414, cost: Math.round(450 * T.cheap), use: (g) => { g.act(); flash(g, 'earth', g.P.foe); hit(g, 'Earth Shock', g.P.foe, H.earth); } }),
  'Flame Shock': shock(T, { art: 10448, cost: Math.round(345 * T.cheap), about: '430 Fire damage at once and 135 more every 3 seconds for 21 seconds.', use: (g) => { const u = g.P.foe; g.act(); flash(g, 'flame', u); if (hit(g, 'Flame Shock', u, H.flame) !== null) g.dot('flame', 'Flame Shock', 21, 3, H.burn, { crit: H.crit + G.kitCrit(g.P), times: H.times }); } }),
  'Frost Shock': shock(T, { art: 10473, cost: Math.round(430 * T.cheap), about: 'Frost damage. It would slow its target too, but nothing in this game can be slowed.', use: (g) => { g.act(); flash(g, 'frost', g.P.foe); hit(g, 'Frost Shock', g.P.foe, H.frost); } }),
  // Out of the fire totem, wherever that stands: not from the shaman
  'Fire Nova': { art: 19900, cost: 375, cd: 6, clear: 1, about: 'A burst of fire out of your fire totem: everything within 10 yards of the totem is hit. Nothing happens without one.', needs: (g) => (totemAt(g, 'Fire') ? '' : 'You need a fire totem'), lit: (P, g) => !!totemAt(g, 'Fire') && g.left('Fire Nova') <= 0 && g.reached(), use: (g) => { const q = totemAt(g, 'Fire'); g.act(); flash(g, 'nova', -1, 0, { x: q.x, z: q.z }); near(g, q, H.nova, (u) => hit(g, 'Fire Nova', u, H.fire)); } },
  'Lightning Bolt': { art: 12042, cost: 220, cast: 2.5, foe: 1, far: 30, clear: 1, use: (g) => { flash(g, 'bolt', g.P.foe, 1); hit(g, 'Lightning Bolt', g.P.foe, H.bolt); } },
  'Chain Lightning': { art: 10605, cost: 495, cast: 2.5, cd: 6, foe: 1, far: 30, clear: 1, about: 'Lightning that jumps on to two more enemies, 30% weaker each time.', use(g) {
    let u = g.P.foe, n = H.chain, from = null; const done = new Set(); for (let i = 0; i < 3 && u >= 0; i++, n *= .7) { done.add(u); flash(g, 'chain', u, i, from); hit(g, 'Chain Lightning', u, n); const p = g.state(g.F.units[u], g.t); from = u; const next = g.foes().filter((q) => !done.has(q.i) && dist(g.state(q, g.t), p) < 12 + q.reach * .85).sort((a, b) => dist(g.state(a, g.t), p) - dist(g.state(b, g.t), p))[0]; u = next ? next.i : -1; } } },
  'Lightning Shield': { icon: 'spell_nature_lightningshield', cost: 205, hush: 1, about: 'Three balls of lightning. One strikes whoever hits you, for 300 Nature damage, one every few seconds at most.', use: (g) => g.buff('Lightning Shield', 600, 3) },

  'Searing Totem': totem('Fire', 10436, 170, 55, 'Shoots at an enemy within 20 yards for about 74 Fire damage every 2 seconds, for 55 seconds.'),
  'Magma Totem': totem('Fire', 4068, 650, T.long, `Burns everything within 8 yards for about 112 Fire damage every 2 seconds, for ${T.long} seconds.`, { first: 2 }),
  'Windfury Totem': totem('Air', 10610, 250, 300, 'Each hit with a main hand weapon has a 20% chance of another one. Reaches 30 yards.'),
  'Grace of Air Totem': totem('Air', 10627, 250, 300, '77 Agility for the raid: about 4% more critical hits with a weapon for you. Reaches 30 yards.'),
  'Grounding Totem': totem('Air', 8177, 91, 45, 'Takes one harmful spell aimed at you every 10 seconds. What hits an area goes right past it. Windfury is down while it stands.', { cd: 15, first: 0 }),
  'Strength of Earth Totem': totem('Earth', 10442, 225, 300, 'More Strength for the raid: about 4% more damage with a weapon for you. Reaches 30 yards.'),
  'Stoneskin Totem': totem('Earth', 10408, 210, 300, 'Takes 30 off every hit with a weapon. Reaches 30 yards.'),
  'Tremor Totem': totem('Earth', 8143, 60, 300, 'Frees you from fear every 3 seconds. It has to stand before you run. Reaches 30 yards.', { first: 0 }),
  'Mana Spring Totem': totem('Water', 10497, 100, 300, '10 mana every 2 seconds. Reaches 30 yards.'),
  'Healing Stream Totem': totem('Water', 10463, 80, 300, 'Heals you for 12 every 2 seconds. Reaches 30 yards.', { first: 2 }),
  'Totemic Call': { art: 437009, cost: 380, cd: 30, hush: 1, about: 'All your totems come to where you stand.', needs: (g) => (SLOTS.some((s) => totemAt(g, s)) ? '' : 'You have no totems'), use: (g) => { g.act(); for (const s of SLOTS) { const q = totemAt(g, s); if (q) { Object.assign(q, seat(g, s)); q.moved.push(g.t); q.called = g.t; } } } },
  'Totemic Recall': { art: 36936, hush: 1, about: 'Takes your totems back for a quarter of the mana they cost.', needs: (g) => (SLOTS.some((s) => totemAt(g, s)) ? '' : 'You have no totems'), use: (g) => { let n = 0; for (const s of SLOTS) if (totemAt(g, s)) { n += G.ABILITIES[g.totems[s].name].cost * .25; gone(g, s, 'taken back with Totemic Recall'); } g.give('mana', n); } },
  'Call of the Elements': { art: 66842, cast: 3, hush: 1, about: 'All four totems at once: the last one of each element that you put down yourself.', cost: (g) => four(g).reduce((n, k) => n + G.ABILITIES[k].cost, 0), use: (g) => { g.act(); for (const k of four(g)) put(g, k); } },

  'Ghost Wolf': { art: 1238640, cost: (g) => (g.P.body === 'wolf' ? 0 : 100), cast: (g) => (T.quick || g.P.body === 'wolf' ? 0 : 2), hush: 1, lit: (P) => P.body === 'wolf', about: 'You run 40% faster, but a wolf swings no weapon. Any other ability makes you a shaman again.', use: (g) => g.wolf(g.P.body !== 'wolf') },
  'Healing Wave': { art: 10396, cost: 560, cast: 3, hush: 1, use: (g, n, i) => to(g, i, 1580 * g.roll(), 'Healing Wave') },
  'Lesser Healing Wave': { art: 10468, cost: 380, cast: 1.5, hush: 1, use: (g, n, i) => to(g, i, 930 * g.roll(), 'Lesser Healing Wave') },
  'Cure Poison': { art: 526, cost: 137, hush: 1, about: 'Takes one poison off you.', needs: (g) => (Object.values(g.P.ills).some((q) => q.poison) ? '' : 'Nothing to cure'), use: (g) => { delete g.P.ills[Object.keys(g.P.ills).find((k) => g.P.ills[k].poison)]; } },
  'Stoneform': { art: 11717, cd: 180, gcd: false, hush: 1, use: (g) => { g.buff('Stoneform', 8); for (const k in g.P.ills) if (g.P.ills[k].poison || g.P.ills[k].disease || /Wounds|Bite|Knives|Blight|Poison|Miasma|Rotting/.test(k)) delete g.P.ills[k]; } },
  'Major Mana Potion': { icon: 'inv_potion_76', cd: 120, gcd: false, group: 'potion', count: 5, hush: 1, use: (g) => g.give('mana', 1350 + Math.random() * 900) },
  'Demonic Rune': { icon: 'inv_misc_rune_04', cd: 120, gcd: false, count: 5, hush: 1, use: (g) => g.give('mana', 900 + Math.random() * 600) },
  'Clearcasting': { art: 16870, no: ' ' }, // not to press: for its picture
});

// What a spec's sim(g, s) gives back, but for casts (caster.js). own = what only that spec has, each called beside the shamans' own rule of that name; power(name, u) = how much more one of its spells does, struck(name, u, big) after each that hit.
G.shamanRules = (g, T, { raid, me, units }, own = {}) => {
  const P = () => g.P, standsIn = raid.map((r, i) => i).filter((i) => i !== me && raid[i].cls === 'Shaman' && raid[i].role !== 'ranged');
  g.sham = { T, power: own.power || (() => 1), struck: own.struck, others: () => standsIn.filter((i) => !g.mates || !g.mates[i].dead) };
  g.wolf = (yes) => { const p = P(); if (yes === (p.body === 'wolf')) return; p.body = yes ? 'wolf' : undefined; p.turned = g.t; if (yes) g.buff('Ghost Wolf', 1e9); else { delete p.buffs['Ghost Wolf']; p.mh = Math.max(p.mh, g.t + .5); } };
  g.reached = () => { const q = totemAt(g, 'Fire'); let n = 0; if (q) near(g, q, H.nova, () => n++); return n; }; // how many enemies a Fire Nova would hit
  g.totemUp = (slot) => totemAt(g, slot); g.hasTotem = (name) => has(g, name);
  const frees = (a) => a.clear && on(g, 'Clearcasting'), price = (a) => (typeof a.cost === 'function' ? a.cost(g) : a.cost || 0), set = (k, v) => { if (v) P().buffs[k] = v; else delete P().buffs[k]; };
  const pulse = (t) => {
    const p = P(), fire = totemAt(g, 'Fire'), earth = totemAt(g, 'Earth'), water = totemAt(g, 'Water');
    if (fire && t >= fire.next && g.fighting()) { const magma = fire.name === 'Magma Totem'; fire.next = t + (magma ? 2 : 2.2);
      if (magma) { fire.beat = t; near(g, fire, 8, (u) => g.deal(u, H.magma * (1 + G.kitMight(p)) * (.95 + Math.random() * .1), 'Magma Totem', { tick: true, extra: true })); }
      else { const l = g.foes().filter((u) => dist(g.state(u, t), fire) < 20 + u.reach * .85).sort((a, b) => (b.i === p.foe) - (a.i === p.foe) || dist(g.state(a, t), fire) - dist(g.state(b, t), fire))[0]; if (l) { flash(g, 'sear', l.i, 0, { x: fire.x, z: fire.z }); g.deal(l.i, H.searing * (1 + G.kitMight(p)) * (.9 + Math.random() * .2), 'Searing Totem', { tick: true, extra: true }); } } }
    if (earth && earth.name === 'Tremor Totem' && t >= earth.next) { earth.next = t + 3; earth.beat = t; if (p.fled > t && close(g, earth)) { p.fled = -99; for (const k in p.ills) if (p.ills[k].art === p.fright) delete p.ills[k]; } }
    if (water && water.name === 'Healing Stream Totem' && t >= water.next) { water.next = t + 2; if (close(g, water) && p.hp < p.max && !p.dead) p.hp = Math.min(p.max, p.hp + 12); }
  };
  return {
    ...own,
    reset(p) {
      g.totems = {}; g.stood = []; g.skies = []; g.last = { Fire: 'Searing Totem', Earth: 'Strength of Earth Totem', Air: standsIn.length ? 'Grace of Air Totem' : 'Windfury Totem', Water: 'Mana Spring Totem' }; p.turned = -9; p.zap = -9; p.body = undefined;
      for (const s of ['Earth', 'Air', 'Water']) { const a = p.f + SEATS[s], name = g.last[s], q = g.totems[s] = { name, slot: s, x: p.x + Math.cos(a) * 2.2, z: p.z - Math.sin(a) * 2.2, from: g.t - 9, to: g.t + 291, next: 0, moved: [] }; g.stood.push({ q, name, slot: s, t: g.t - 9, to: q.to, why: '', moved: q.moved }); }
      if (own.reset) own.reset(p);
    },
    cost: (a, n) => (n && frees(a) ? 0 : n), paid(a) { if (frees(a) && price(a) > 0) { delete P().buffs.Clearcasting; a.freed = true; } else a.freed = false; },
    why(a, i) { const no = a.needs ? a.needs(g) : ''; return no || (own.why ? own.why(a, i) : ''); }, look(a) { return a.needs && a.needs(g) ? 'no' : a.name === 'Fire Nova' && !g.reached() ? 'far' : own.look ? own.look(a) : ''; },
    press(a, i) { if (P().body === 'wolf' && a.name !== 'Ghost Wolf' && a.gcd !== false) g.wolf(false); return own.press ? own.press(a, i) : false; },
    after(a) { if (a.clear && T.clear && Math.random() < T.clear) g.buff('Clearcasting', 15); if (own.after) own.after(a); },
    speed: () => (on(g, 'Ghost Wolf') ? 1.4 : 1),
    swings: () => (P().body === 'wolf' || P().casting || !own.swings ? null : own.swings()),
    guard(n, by) {
      const p = P(), air = totemAt(g, 'Air'); if (air && air.name === 'Grounding Totem' && AIMED.test(by) && g.t >= air.next && close(g, air)) { air.next = g.t + 10; air.beat = g.t; return 0; }
      if (WEAPON.test(by)) { n *= H.soak * (on(g, 'Stoneform') ? .9 : 1); if (has(g, 'Stoneskin Totem')) n = Math.max(1, n - 30); }
      const b = on(g, 'Lightning Shield'); if (b && !p.ills[by] && g.t >= p.zap && g.up(units[0]) && !g.over) { p.zap = g.t + 3; if (--b.n <= 0) delete p.buffs['Lightning Shield']; const u = p.foe >= 0 && g.up(units[p.foe]) ? p.foe : 0; flash(g, 'shield', u); g.deal(u, H.shield * g.roll(), 'Lightning Shield', { extra: true }); }
      return n;
    },
    tick(t, dt) {
      const p = P(); for (const s of SLOTS) if (g.totems[s] && t >= g.totems[s].to) gone(g, s, 'ran out');
      // Put down before the pull: wherever the raid is led in to
      if (g.marching()) for (const s of SLOTS) { const q = g.totems[s]; if (q) { const a = p.f + SEATS[s]; q.x = p.x + Math.cos(a) * 2.2; q.z = p.z - Math.sin(a) * 2.2; } }
      // A cast starts the swing over, as in the real game: a bolt with fewer than five charges costs one
      if (p.casting && !p.casting.a.aim && own.swings) { const w = own.swings(); for (const [k, every] of w.hands) p[k] = Math.max(p[k], t + every / w.quick); }
      if (!g.over && !p.dead) pulse(t); const air = totemAt(g, 'Air'), other = g.sham.others().length > 0; set('Windfury Totem', has(g, 'Windfury Totem') ? { from: air && !other ? air.from : 0, to: air && !other ? air.to : 1e9 } : null);
      // Mana Spring's share of what comes back is missing out of its reach
      if (!has(g, 'Mana Spring Totem')) p.mana = Math.max(0, p.mana - 5 * dt); if (g.skies.length) g.skies = g.skies.filter((q) => t - q.t < 1.2 && t >= q.t); if (own.tick) own.tick(t, dt);
    },
    late(t) { for (const w of g.wounds) if (w.stun && t > w.stun.to) delete w.stun; if (own.late) own.late(t); },
    running: (w) => { const b = P().buffs, up = (s, n) => { const q = totemAt(g, s); return q && (!n || q.name === n) ? q : undefined; }; return { 'Flame Shock': w.flame, 'Searing Totem': up('Fire', 'Searing Totem'), 'Magma Totem': up('Fire', 'Magma Totem'), 'Windfury Totem': b['Windfury Totem'], 'Grounding Totem': up('Air', 'Grounding Totem'), 'Tremor Totem': up('Earth', 'Tremor Totem'), 'Lightning Shield': b['Lightning Shield'], 'Clearcasting': b.Clearcasting, "Elune's Light": b["Elune's Light"], "Blackhand's Breadth": b["Blackhand's Breadth"], 'Major Frenzy Potion': b['Major Frenzy Potion'], ...(own.running ? own.running(w) : {}) }; },
  };
};

// What the site's report reads of a log beside hits and casts: when each totem stood and why it went, whose Windfury it was, when a cast began, what Maelstrom Weapon had (steps: [[t, charges]]).
G.shamanDetail = (g, x, steps = {}) => {
  const z = g.zero || 0, end = x.seconds; x.totems = g.stood.map((q) => ({ who: 'You', name: q.name, spell: q.name, slot: q.slot, t: q.t - z, to: Math.min(end, Math.min(q.to, g.over || q.why ? q.to : g.t) - z), why: q.why || 'the fight ended', moved: q.moved.map((t) => t - z) })).filter((q) => q.to > 0 && q.t < end);
  x.auras = x.auras.filter((a) => x.spells[a.spell] !== 'Windfury Totem' || a.on !== 'You'); x.spells['Windfury Totem'] = 'Windfury Totem'; const wind = (by, from, to) => { if (to > Math.max(0, from)) x.auras.push({ on: 'raid', by, spell: 'Windfury Totem', from: Math.max(0, from), to, steps: [[Math.max(0, from), 1]] }); };
  if (g.sham.others().length) wind('The raid', 0, end); else for (const q of x.totems) if (q.name === 'Windfury Totem') wind('You', q.t, q.to);
  for (const a of x.auras) { const l = a.on === 'You' && steps[x.spells[a.spell]]; if (l) { a.steps = l.filter(([t]) => t - z >= a.from - .1 && t - z <= a.to).map(([t, n]) => [t - z, n]); if (!a.steps.length) a.steps = [[a.from, 1]]; } }
  for (const c of x.casts) { const q = g.spans.findLast((q) => !q.channel && q.name === c.name && Math.abs(q.to - z - c.t) < .2); if (q) c.begun = q.from - z; }
};

// ---- on screen ----
const HUE = { Fire: ['#ff7a1e', '#ffd27a', '#6b3a22'], Earth: ['#9ec94a', '#e6f5a0', '#5f5236'], Air: ['#9fd6ff', '#ffffff', '#6d7686'], Water: ['#3f9dff', '#bfe6ff', '#37526b'] }, INK = { bolt: '#8fb8ff', chain: '#8fe0ff', shield: '#9fd0ff' };
G.shamanView = (g, { scene, marks, glow, dust }) => {
  const T = THREE, poles = {}, mat = (color, more) => new T.MeshStandardMaterial({ color, roughness: .8, ...more });
  // A carved pole for each element: a foot of stone, a face with its eyes alight, wings or horns, and the element itself on top
  for (const s of SLOTS) {
    const [main, pale, wood] = HUE[s], o = new T.Group(), add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new T.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); o.add(q); return q; }, body = mat(wood), dark = mat('#2b211a'), lit = new T.MeshBasicMaterial({ color: main }), eye = new T.MeshBasicMaterial({ color: pale });
    add(new T.CylinderGeometry(.5, .62, .22, 7), mat('#77736c'), 0, .11, 0); add(new T.CylinderGeometry(.27, .36, 1.5, 8), body, 0, .95, 0); for (const y of [.45, 1.0, 1.55]) add(new T.TorusGeometry(.33 - y * .03, .045, 5, 12), lit, 0, y, 0, Math.PI / 2);
    add(new T.BoxGeometry(.5, .5, .56), body, .03, 1.9, 0); add(new T.BoxGeometry(.12, .12, .5), dark, .28, 2.02, 0); for (const z of [-.14, .14]) add(new T.SphereGeometry(.065, 8, 6), eye, .32, 1.92, z); add(new T.BoxGeometry(.06, .08, .28), dark, .29, 1.74, 0); add(new T.ConeGeometry(.08, .26, 5), body, .36, 1.86, 0, 0, 0, -Math.PI / 2);
    for (const z of [-1, 1]) { if (s === 'Air') for (let i = 0; i < 3; i++) add(new T.BoxGeometry(.16, .05, .62 - i * .1), mat(i % 2 ? main : '#e8eef6'), -.05 - i * .1, 1.72 + i * .15, z * (.55 - i * .05), z * (.5 - i * .12)); else add(new T.ConeGeometry(.09, s === 'Earth' ? .55 : .42, 6), s === 'Earth' ? mat('#d8c9a8') : lit, 0, 2.2, z * .33, z * .5); }
    o.orb = add(s === 'Earth' ? new T.DodecahedronGeometry(.2) : new T.SphereGeometry(.17, 10, 8), lit, 0, 2.55, 0); o.visible = false; scene.add(o); poles[s] = o;
  }
  return { draw(t, ctx) {
    const P = g.P;
    for (const s of SLOTS) {
      const q = g.totems[s], o = poles[s], seen = q ? G.sight(q.x, q.z) : 0; o.visible = !!q && seen > .15; if (!o.visible) continue; const [main, pale] = HUE[s], y = G.ground(q.x, q.z), came = t - (q.called || q.from), rise = cl(came / .25), left = q.to - t, weak = left < 6 ? .5 + .5 * Math.sin(t * 9) : 1;
      o.position.set(q.x, y - (1 - rise) * 2.2, q.z); o.rotation.y = Math.PI * SLOTS.indexOf(s) / 2 + .4; o.orb.position.y = 2.55 + Math.sin(t * 2 + o.rotation.y) * .07; glow.put(q.x, y + 2.55, q.z, 1.1, main, .5 * weak * seen); glow.put(q.x, y + 2.55, q.z, .4, pale, .8 * weak * seen);
      for (let i = 0; i < 5; i++) { const u = (t * (s === 'Fire' ? 1.3 : .6) + i / 5) % 1, a = i * 2.4 + t * (s === 'Air' ? 5 : 1); glow.put(q.x + Math.cos(a) * (.25 + (s === 'Air' ? .4 : .1)), y + 2.5 + (s === 'Water' ? -u : u) * .9, q.z + Math.sin(a) * (.25 + (s === 'Air' ? .4 : .1)), .3 * (1 - u), i % 2 ? main : pale, .8 * (1 - u) * seen); }
      if (came < .5) { const k = came / .5; marks.put(q.x, q.z, .6 + k * 2.2, 1, main, 1 - k, .2); for (let i = 0; i < 10; i++) { const a = i * .63; dust.put(q.x + Math.cos(a) * (.4 + k * 1.6), y + .2 + Math.sin(k * 3) * .5, q.z + Math.sin(a) * (.4 + k * 1.6), .5 * (1 - k), '#b9a486', .6 * (1 - k)); } }
      // How far a Fire Nova will reach; Magma's own ring beats with it
      if (s === 'Fire') { marks.put(q.x, q.z, H.nova, 1, '#ff8a3c', g.left('Fire Nova') <= 0 ? .5 : .2, .12); if (q.name === 'Magma Totem') { const k = cl((t - (q.beat ?? -9)) / .8); if (k < 1) marks.put(q.x, q.z, 1 + 7 * k, 1, '#ff5a1e', .8 * (1 - k), .5); for (let i = 0; i < 16; i++) { const a = i * 2.4 + t * .6, r = 7 * Math.sqrt(hash(i)), u = (t * .8 + hash(i + 3)) % 1; glow.put(q.x + Math.cos(a) * r, y + u * 1.1, q.z + Math.sin(a) * r, .45 * (1 - u), i % 2 ? '#ff5a1e' : '#ffb23c', .6 * (1 - u)); } } }
      if (q.beat !== undefined && s !== 'Fire') { const k = (t - q.beat) / .7; if (k >= 0 && k < 1) marks.put(q.x, q.z, 1 + k * 9, 1, pale, 1 - k, .25); }
    }
    for (const q of g.skies) {
      const s = t - q.t, p = ctx.u[q.u], k = cl(s / .55); if (q.kind === 'nova') { if (k < 1) { const e = 1 - (1 - k) ** 3, r = .5 + H.nova * e, y = G.ground(q.from.x, q.from.z); marks.put(q.from.x, q.from.z, r, 1, '#ff7a1e', 1 - k, 1); marks.put(q.from.x, q.from.z, r * .8, 1, '#ffd27a', .8 * (1 - k), .4); for (let i = 0; i < 60; i++) { const a = i * 2.4, R = r * (.75 + .25 * hash(i)); glow.put(q.from.x + Math.cos(a) * R, y + .4 + hash(i + 2) * 1.8 * (1 + k), q.from.z + Math.sin(a) * R, 1.5 * (1 - k), i % 3 ? '#ff6a1e' : '#ffd84a', .8 * (1 - k)); } } continue; }
      if (!p || k >= 1) continue; const u = g.F.units[q.u], top = Math.max(1.5, u.tall * .45);
      if (q.kind === 'sear') { const w = cl(s / .25), y = G.ground(q.from.x, q.from.z) + 2.55; if (s < .25) for (let i = 0; i < 5; i++) { const v = Math.max(0, w - i * .05); glow.put(q.from.x + (p.x - q.from.x) * v, y + (top - y) * v, q.from.z + (p.z - q.from.z) * v, .6 * (1 - i / 6), i ? '#ff7a1e' : '#ffe9a0', .9 * (1 - i / 6)); } continue; }
      if (q.kind === 'earth') { for (let i = 0; i < 16; i++) { const a = hash(i + q.seed) * 6.28, r = .8 + k * 3.4; dust.put(p.x + Math.cos(a) * r, top + Math.sin(i * 1.7) * r * .5 - k * k * 3, p.z + Math.sin(a) * r, .7 * (1 - k), i % 2 ? '#a58a4a' : '#6d5a38', .9 * (1 - k)); glow.put(p.x + Math.cos(a) * r * .7, top + Math.sin(i) * r * .4, p.z + Math.sin(a) * r * .7, 1 * (1 - k), '#c6e04a', .6 * (1 - k)); } continue; }
      if (q.kind === 'flame' || q.kind === 'frost') { const c = q.kind === 'flame' ? ['#ff6a1e', '#ffd84a'] : ['#8fd8ff', '#ffffff']; for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 1 + k * 1.6; glow.put(p.x + Math.cos(a) * r, .6 + (i / 22) * top * 2 + k * 1.5, p.z + Math.sin(a) * r, 1.3 * (1 - k), c[i % 2], .8 * (1 - k)); } continue; }
      if (INK[q.kind]) for (let i = 0; i < 20; i++) { const a = hash(i + q.seed) * 6.28, r = k * (2 + 3 * hash(i + 4)); glow.put(p.x + Math.cos(a) * r, top + Math.sin(i * 2.1) * r * .6, p.z + Math.sin(a) * r, .7 * (1 - k), i % 3 ? INK[q.kind] : '#ffffff', .9 * (1 - k)); }
    }
    // Flame Shock burns on for as long as it lasts
    g.wounds.forEach((w, u) => { const p = ctx.u[u]; if (!p || !w.flame || !g.up(g.F.units[u])) return; const h = g.F.units[u].tall; for (let i = 0; i < 9; i++) { const v = (t * (.9 + hash(i) * .5) + hash(i + 6)) % 1, a = i * 2.4; glow.put(p.x + Math.cos(a) * (1 + hash(i)), h * .2 + v * h * .35, p.z + Math.sin(a) * (1 + hash(i)), .6 * (1 - v), i % 2 ? '#ff6a1e' : '#ffc23c', .55 * (1 - v)); } });
    if (P.dead) return; const turn = t - P.turned; if (turn >= 0 && turn < .6) for (let i = 0; i < 24; i++) { const a = i * 2.4, k = turn / .6, r = .6 + k * (1.3 + hash(i)); glow.put(P.x + Math.cos(a) * r, P.y + .4 + hash(i + 5) * 2.4 + k, P.z + Math.sin(a) * r, 1.2 * (1 - k), i % 3 ? '#6fb4ff' : '#ffffff', .8 * (1 - k)); }
    const b = P.buffs['Lightning Shield']; if (b) for (let i = 0; i < b.n; i++) { const a = t * 2.4 + i * Math.PI * 2 / 3, x = P.x + Math.cos(a) * 1.35, z = P.z + Math.sin(a) * 1.35, y = P.y + 1.5 + Math.sin(t * 3 + i) * .2; glow.put(x, y, z, .7, '#6fa8ff', .6); glow.put(x, y, z, .3, '#ffffff', .95); }
  } };
};

// Flat over the fight: lightning itself, and the four totems beside the mana with how long they still stand. One that is out of reach turns red.
G.shamanHud = (g, { $, make, view }) => {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)'), over = $('over'); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'; over.parentNode.insertBefore(cv, over); let W = 0, Y = 0, drew = false, shook = -9;
  make('style', document.head).textContent = '#totems{position:absolute;left:calc(50% + 226px*var(--s));bottom:calc((464px - var(--low)*1px)*var(--s));display:flex;gap:calc(5px*var(--s))}#totems i{position:relative;width:calc(38px*var(--s));height:calc(38px*var(--s));border:1px solid #000;outline:max(1px,calc(2px*var(--s))) solid var(--hue);border-radius:3px;background:#0009 center/cover}#totems i.none{opacity:.45}#totems i.far{outline-color:#ff3a2a;filter:saturate(.35)}#totems i.far::after{content:"";position:absolute;inset:0;background:#ff201855}#totems i.late u{color:#ff6a55}#totems u{position:absolute;inset:auto 0 0;text-align:center;text-decoration:none;font:700 max(10px,calc(14px*var(--s)))/1 system-ui;text-shadow:0 0 2px #000,0 0 3px #000,0 1px 2px #000;z-index:1}';
  const box = make('div', $('hud')); box.id = 'totems'; const tiles = SLOTS.map((s) => { const e = make('i', box); e.style.setProperty('--hue', HUE[s][0]); const u = make('u', e), o = { s, e, u, key: '' }; e.tipOf = () => { const q = g.totems[s]; return q ? [q.name, [[`${Math.max(0, Math.ceil(q.to - g.t))} seconds left`], [reaches(q) ? 'In reach' : 'Out of reach']], G.ABILITIES[q.name].about] : [`No ${s.toLowerCase()} totem`]; }; return o; });
  const reaches = (q) => (q.slot === 'Fire' ? g.reached() > 0 || !g.fighting() : dist(g.P, q) <= H.reach);
  const fork = (x0, y0, x1, y1, seed, w, col, a) => { const d = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(4, d / 26 | 0), nx = (y0 - y1) / d, ny = (x1 - x0) / d; c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); for (let i = 1; i < n; i++) { const o = (hash(seed + i * 1.7) - .5) * 34; c.lineTo(x0 + (x1 - x0) * i / n + nx * o, y0 + (y1 - y0) * i / n + ny * o); } c.lineTo(x1, y1); c.stroke(); };
  const spot = (u) => { const q = G.ctx && G.ctx.u[u]; if (!q || G.sight(q.x, q.z) < .1) return null; const a = view.proj(q.x, view.lift(g.F.units[u]) + view.tall(g.F.units[u]) * .5, q.z); return a[2] ? a : null; };
  function lightning(t) {
    if (W !== innerWidth || Y !== innerHeight) { W = cv.width = innerWidth; Y = cv.height = innerHeight; } if (drew) c.clearRect(0, 0, W, Y); drew = false; c.globalCompositeOperation = 'lighter'; c.lineJoin = 'miter';
    for (const q of g.skies) {
      const s = t - q.t; if (!INK[q.kind] || s > .34) continue; const b = spot(q.u); if (!b) continue; drew = true; const full = q.kind === 'bolt' && q.n >= 5, k = 1 - s / .34, seed = q.seed + (still.matches ? 0 : Math.floor(s * 22)) * 13, w = full ? 1.5 : q.kind === 'shield' ? .5 : .9;
      let x = b[0] + (hash(q.seed) - .5) * 160, y = -20; if (q.kind !== 'bolt' || !full) { if (typeof q.from === 'number') { const a = spot(q.from); if (a) [x, y] = a; } else { const a = view.proj(g.P.x + Math.cos(g.P.f) * .8, g.P.y + 2.2, g.P.z - Math.sin(g.P.f) * .8); if (a[2]) [x, y] = a; } }
      for (const [z, col] of [[15, INK[q.kind] + '44'], [6, INK[q.kind]], [2.4, '#ffffff']]) { fork(x, y, b[0], b[1], seed, z * w, col, k); if (full) for (let i = 0; i < 3; i++) fork(b[0], b[1], b[0] + (hash(seed + i) - .5) * 420, b[1] + (hash(seed + i + 5) - .2) * 260, seed + i * 31, z * .45, col, k * .8); }
      if (full && s < .12 && !still.matches) { c.globalAlpha = .22 * (1 - s / .12); c.fillStyle = '#dfeaff'; c.fillRect(0, 0, W, Y); } if (full && q.t !== shook) { shook = q.t; if (!still.matches) g.shake = { at: g.now, k: .3 }; }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  return { update(t) {
    lightning(t); for (const o of tiles) { const q = g.totems[o.s], left = q ? q.to - t : 0, far = q && !reaches(q), key = q ? `${q.name}|${Math.ceil(left)}|${far}` : ''; if (key === o.key) continue; o.key = key; const was = o.name; o.name = q ? q.name : ''; if (was !== o.name) o.e.style.backgroundImage = q ? `url(${G.art(q.name)})` : ''; o.u.textContent = q ? left > 99 ? Math.ceil(left / 60) + 'm' : Math.ceil(left) : ''; o.e.className = !q ? 'none' : (far ? 'far ' : '') + (left < 10 ? 'late' : ''); }
  } };
};
})(globalThis.GAME);
