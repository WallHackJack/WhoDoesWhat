// What all mages share: their spells, what is in flight, burns, procs and mana. A spec's file (arcane.js) says which
// talents it has and lays out the bars. Nobody picks talents in the game: `mageTalents` turns a spec's into fixed bonuses.
// Costs, cast times, ranges and base damage are the game's own data (github.com/wowsims/forever); spell power, crits
// and what the raid adds were fitted to 51 kills by Arcane mages in the logs, and give each spell's average there within a tenth.
(function (G) {
'use strict';
const R = REPLAY, { cl, lerp, hash } = R, ARCANE = 64, FIRE = 4, FROST = 16;
const M = G.MAGE = {
  hp: 5345, mana: 7532, base: 1213, int: 440, power: 385, raid: 1.42, crit: .14, miss: .04, // crit: without talents; raid: what debuffs and others' buffs add
  regen: 40, // a second, in a fight, whatever is being cast: Mage Armor and Arcane Meditation let all of it go on. The logs have 52, 12.7 of it from Judgement of Wisdom (sim.js)
  evocation: 580, // a second (15 Evocations)
};

// ---- talents ----
// The ones that do something in the game, by name, with their points. The numbers are for one point.
G.mageTalents = (has) => { const n = (k) => has[k] || 0; return {
  crit: (school, name) => M.crit + .01 * n('Arcane Instability') + (school === ARCANE ? .02 * n('Arcane Impact') : 0) + (/^(Fire Blast|Ice Lance|Arcane Blast|Scorch)$/.test(name) ? .02 * n('Incineration') : 0),
  big: (school) => 1.5 + (school === ARCANE ? .1 * n('Arcane Mind') : 0),
  quicker: .1 * n('Accelerant'), ignite: .08 * n('Ignite'), clear: .02 * n('Arcane Concentration'), barrage: .2 * n('Missile Barrage'), heat: n('Heating Up'),
  blast: { cd: 8 - n('Improved Fire Blast'), far: n('Improved Fire Blast') ? [28, 35][n('Improved Fire Blast') - 1] : 20 },
  // How often a hit taken leaves a cast alone.
  calm: (name) => (name === 'Arcane Missiles' ? .2 * n('Improved Channeling') : /^Arcane (Blast|Wrath)$/.test(name) ? .14 * n('Improved Channeling') : /^(Fireball|Pyroblast|Scorch|Flamestrike)$/.test(name) ? [0, .23, .47, .7][n('Burning Soul')] : 0),
}; };

// ---- what a spell does ----
const on = (g, k) => g.P.buffs[k], stacks = (g) => (on(g, 'Arcane Blast') ? on(g, 'Arcane Blast').n : 0), heat = (g) => (on(g, 'Heating Up') ? on(g, 'Heating Up').n : 0);
const pile = (g, name, len, most, again) => { const b = on(g, name); if (b) { b.n = Math.min(most, b.n + 1); if (again) b.to = g.t + len; } else g.buff(name, len, 1); g.steps.push([name, g.t, on(g, name).n]); };
const might = (g) => M.raid * (on(g, 'Arcane Power') ? 1.3 : 1) * (on(g, 'Eureka!') ? 1.1 : 1), power = (g) => M.power + G.kitSpell(g.P) + .12 * M.int * stacks(g);
// One hit: base damage, how much of the spell power it gets, and what follows from it.
const hit = (g, u, name, school, base, share, o = {}) => {
  const T = g.talents, hot = o.hot || might(g), sp = o.sp || power(g);
  if (!o.sure && Math.random() < M.miss - (on(g, 'Eye of the Beast') ? .07 : 0)) { g.miss(u, name, 'Resist'); return false; }
  const big = Math.random() < T.crit(school, name) + G.sure(g.P), n = (base + share * sp) * hot * (.92 + Math.random() * .16) * (big ? T.big(school) : 1);
  g.deal(u, n, name, { big, tick: !!o.tick });
  if (Math.random() < T.clear * (o.part || 1)) g.buff('Clearcasting', 15);
  if (school === FIRE && big && T.ignite) { const w = g.wounds[u], q = w.ignite, left = q ? q.n * Math.round((q.to - q.next) / 2 + 1) : 0; w.ignite = { name: 'Ignite', art: 11682, from: g.t, to: g.t + 4.05, next: g.t + 2, every: 2, n: (left + n * T.ignite) / 2 }; }
  if (T.heat && /^(Fireball|Fire Blast|Scorch)$/.test(name)) for (let i = (big ? 1 : 0) + (name === 'Fire Blast' ? 1 : 0); i > 0; i--) pile(g, 'Heating Up', 20, 3, true);
  return true;
};
// Off it goes: what it will do is settled as it leaves, as in the game.
const send = (g, name, speed, land) => { const sp = power(g), hot = might(g), P = g.P, u = P.foe, p = g.state(g.F.units[u], g.t); g.act(); g.flight.push({ name, u, speed, x: P.x + Math.cos(P.f) * .8, z: P.z - Math.sin(P.f) * .8, y: P.y + 2.4, far: Math.hypot(p.x - P.x, p.z - P.z) || 1, k: 0, land: (u) => land(u, { sp, hot }) }); };
const barrage = (g, k) => { if (Math.random() < g.talents.barrage * k) g.buff('Missile Barrage', 15); };
const around = (g, name, school, base, share, r, at = g.P) => { let n = 0; for (const u of g.foes()) { const p = g.state(u, g.t); if (Math.hypot(p.x - at.x, p.z - at.z) < r + u.reach * .85) { hit(g, u.i, name, school, base, share, { part: n++ ? 0 : 1 }); } } };
const price = (n) => (g) => (on(g, 'Clearcasting') ? 0 : n * (on(g, 'Arcane Power') ? 1.3 : 1) * (on(g, 'Eureka!') ? .9 : 1)), slow = (s) => (g) => (on(g, 'Presence of Mind') ? 0 : s);
// Forward as far as nothing is in the way, out of whatever held them.
const blink = (g, far) => { const P = g.P, c = Math.cos(P.f), s = -Math.sin(P.f); g.free(); P.pushed = P.leap = null; ring(g, 3, '#c77dff'); for (let d = 0; d < far; d += .5) { const x = P.x + c * .5, z = P.z + s * .5, [X, Z] = g.keep(x, z, .5); if (Math.hypot(X - x, Z - z) > .2 || G.ground(X, Z) > P.y + 1.2) break; P.x = X; P.z = Z; if (!P.air) P.y = G.ground(X, Z); } ring(g, 3, '#c77dff'); };
const SLOW = /^(Arcane Blast|Arcane Wrath|Pyroblast|Scorch|Fireball|Flamestrike)$/;
const ring = (g, r, color) => { g.rings.push({ t: g.t, x: g.P.x, z: g.P.z, r, color }); };

// kind of a spell: harm = it damages, so Clearcasting pays for it. cost, cast and channel can depend on what is up.
G.mageSpells = (T) => ({
  'Fire Blast': { art: 10199, harm: 1, cost: price(340), cd: T.blast.cd, foe: 1, far: T.blast.far, use: (g) => { hit(g, g.P.foe, 'Fire Blast', FIRE, 494, .429); } },
  'Arcane Missiles': { art: 9835, harm: 1, cost: (g) => (on(g, 'Missile Barrage') ? 0 : price(655)(g)), channel: (g) => (on(g, 'Missile Barrage') ? { time: 2.5, ticks: 5 } : { time: 5, ticks: 5 }), foe: 1, far: 30,
    // A free one from Missile Barrage leaves Clearcasting for the next spell.
    begin: (g) => { delete g.P.buffs['Missile Barrage']; }, tick: (g) => send(g, 'Arcane Missiles', 20, (u, o) => hit(g, u, 'Arcane Missiles', ARCANE, 236, .286, { ...o, part: 1 / 6 })) },
  'Scorch': { art: 10207, harm: 1, cost: price(150), cast: slow(1.5), foe: 1, far: 30, use: (g) => { hit(g, g.P.foe, 'Scorch', FIRE, 203, .429); } },
  'Fireball': { art: 10151, harm: 1, cost: price(410), cast: slow(3.5 - T.quicker), foe: 1, far: 35, use: (g) => { barrage(g, .5); send(g, 'Fireball', 24, (u, o) => hit(g, u, 'Fireball', FIRE, 546, 1, o)); } },
  'Arcane Explosion': { art: 10202, harm: 1, cost: price(390), use: (g) => { ring(g, 10, '#c77dff'); around(g, 'Arcane Explosion', ARCANE, 248, .143, 10); } },
  'Cone of Cold': { art: 10161, harm: 1, cost: price(555), cd: 10, use: (g) => { ring(g, 10, '#8fd8ff'); const a = g.P.f; for (const u of g.foes()) { const p = g.state(u, g.t), d = Math.hypot(p.x - g.P.x, p.z - g.P.z), b = Math.atan2(-(p.z - g.P.z), p.x - g.P.x); if (d < 10 + u.reach * .85 && Math.cos(b - a) > .5) hit(g, u.i, 'Cone of Cold', FROST, 343, .129); } } },
  'Frost Nova': { art: 10230, harm: 1, cost: price(145), cd: 25, use: (g) => { ring(g, 10, '#8fd8ff'); around(g, 'Frost Nova', FROST, 75, .029, 10); } },
  'Flamestrike': { art: 4068, harm: 1, cost: price(990), cast: slow(3), foe: 1, far: 30, use: (g) => { const p = g.state(g.F.units[g.P.foe], g.t); g.fires.push({ t: g.t, x: p.x, z: p.z, r: 5, next: g.t + 2, sp: power(g), hot: might(g) }); around(g, 'Flamestrike', FIRE, 424, .157, 5, p); } },
  'Blink': { art: 1953, cost: price(Math.round(M.base * .35)), cd: 15, calls: 1, use: (g) => blink(g, 20), hush: 1 },
  'Evocation': { art: 8012, cd: 480, channel: () => ({ time: 8, ticks: 8 }), tick: (g) => g.give('mana', M.evocation), hush: 1 },
  'Mana Ruby': { art: 10058, cd: 120, gcd: false, count: 1, use: (g) => g.give('mana', 1000 + Math.random() * 200), hush: 1 },
  'Counterspell': { art: 2139, cost: 100, cd: 30, foe: 1, far: 30, gcd: false, immune: 1, hush: 1 },
  'Mana Shield': { art: 10193, cost: 140, use: (g) => { g.buff('Mana Shield', 60); g.P.ward = 570; }, hush: 1 },
  'Mage Armor': { art: 22783, cost: 490, use: (g) => g.buff('Mage Armor', 1800), hush: 1 },
  'Eureka!': { art: 1259817, cd: 120, gcd: false, use: (g) => g.buff('Eureka!', 8), hush: 1 },
  'Escape Artist': { art: 2974, cd: 60, use: (g) => g.free(), hush: 1 },
  'Major Mana Potion': { icon: 'inv_potion_76', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.give('mana', 1350 + Math.random() * 900), hush: 1 },
  // Not to press: what these buffs look like
  'Heating Up': { art: 400625, no: ' ' }, Clearcasting: { art: 16870, no: ' ' }, 'Missile Barrage': { art: 400589, no: ' ' },
});

// ---- the class's own part of the fight; the spec's file hands these on ----
G.mageFight = {
  reset(g, P) { g.flight = []; g.rings = []; g.fires = []; g.steps = []; P.ward = 0; P.buffs['Mage Armor'] = { from: -60, to: 1740 }; },
  // What made a spell free is gone once it is paid for, what made it instant once it is cast. A free Missile Barrage leaves Clearcasting for the next.
  paid(g, a) { if (a.harm && on(g, 'Clearcasting') && !(a.name === 'Arcane Missiles' && on(g, 'Missile Barrage'))) delete g.P.buffs.Clearcasting; },
  cast(g, a) { if (on(g, 'Presence of Mind') && SLOW.test(a.name)) delete g.P.buffs['Presence of Mind']; },
  tick(g, t) {
    for (const q of g.flight) { const u = g.F.units[q.u]; if (!g.up(u)) { q.done = true; continue; } const p = g.state(u, t), d = Math.hypot(p.x - q.x, p.z - q.z), s = q.speed * g.dt; q.k = 1 - d / (q.far || 1); if (d <= s + u.reach * .5) { q.done = true; q.land(q.u); } else { q.x += (p.x - q.x) / d * s; q.z += (p.z - q.z) / d * s; } }
    g.flight = g.flight.filter((q) => !q.done); g.rings = g.rings.filter((q) => t - q.t < .5);
    for (const q of g.fires) if (t >= q.next) { q.next += 2; for (const u of g.foes()) { const p = g.state(u, t); if (Math.hypot(p.x - q.x, p.z - q.z) < q.r + u.reach * .85) g.deal(u.i, (83 + .02 * q.sp) * q.hot, 'Flamestrike', { tick: true }); } } g.fires = g.fires.filter((q) => t - q.t < 8.05);
    g.wounds.forEach((w, u) => { for (const k of ['ignite', 'pyro']) { const q = w[k]; if (!q) continue; if (t >= q.next && t <= q.to) { q.next += q.every; if (g.up(g.F.units[u])) { const big = k === 'pyro' && Math.random() < g.talents.crit(FIRE, '') + G.sure(g.P); g.deal(u, q.n * (big ? 1.5 : 1), q.name, { tick: true, big }); } } if (t > q.to) delete w[k]; } });
  },
  // Spells in the air and circles on the floor.
  draw(g, t, ctx, { glow, marks }) {
    for (const q of g.flight) { const L = LOOKS[q.name] || LOOKS.Fireball, p = ctx.u[q.u]; if (!p) continue; const y = lerp(q.y, 3.6, cl(q.k)), d = Math.hypot(p.x - q.x, p.z - q.z) || 1, X = (p.x - q.x) / d, Z = (p.z - q.z) / d; for (let i = 0; i < L.tail; i++) { const w = i / L.tail, a = t * 9 + i * .7, r = L.swirl * w; glow.put(q.x - X * i * .32 - Z * Math.cos(a) * r, y + Math.sin(a) * r, q.z - Z * i * .32 + X * Math.cos(a) * r, L.size * (1 - w * .75), i % 3 === 1 ? L.also : L.color, .3 * (1 - w)); } glow.put(q.x, y, q.z, L.size * .3, '#ffffff', .6); }
    for (const q of g.rings) { const k = (t - q.t) / .5; marks.put(q.x, q.z, q.r * (1 - (1 - k) ** 3), 1, q.color, 1 - k, .25); }
    for (const q of g.fires) { const a = cl((8 - (t - q.t)) * 2); marks.put(q.x, q.z, q.r, 1, '#ff7a1e', .8 * a, .3 * a); for (let i = 0; i < 16; i++) { const u = (t * (.7 + hash(i) * .6) + hash(i + 9)) % 1, b = i * 2.4, r = q.r * Math.sqrt(hash(i + 3)); glow.put(q.x + Math.cos(b) * r, u * 3, q.z + Math.sin(b) * r, 1.1 * (1 - u), i % 2 ? '#ffb23c' : '#ff5a1e', .8 * (1 - u) * a); } }
    // what is being cast gathers in their hands
    const P = g.P, c = P.casting; if (c && !c.a.aim && !P.dead) { const L = LOOKS[c.name] || LOOKS.Evocation, k = cl((t - c.from) / (c.to - c.from || 1)), y = P.y + 2.3; for (let i = 0; i < 6; i++) { const a = t * 5 + i * .63, r = c.name === 'Evocation' ? 1.6 : 1.1 * (1 - k * .6), up = c.name === 'Evocation' ? (t * .8 + i / 10) % 1 * 3 : 0; glow.put(P.x + Math.cos(P.f) * .8 + Math.cos(a) * r, (up ? P.y + up : y + Math.sin(a * 1.7) * .4), P.z - Math.sin(P.f) * .8 + Math.sin(a) * r, .3 + k * .3, i % 2 ? L.color : L.also, .5); } }
  },
};
const LOOKS = { 'Arcane Missiles': { color: '#c77dff', also: '#ff8af0', size: .9, tail: 8, swirl: .35 }, 'Arcane Blast': { color: '#b98aff', also: '#e8c8ff', size: 1.2, tail: 6, swirl: .3 }, 'Arcane Wrath': { color: '#a44dff', also: '#ff9af5', size: 2, tail: 14, swirl: .8 }, Pyroblast: { color: '#ff6a1e', also: '#ffd23c', size: 2.1, tail: 13, swirl: .5 }, Fireball: { color: '#ff7a1e', also: '#ffc23c', size: 1.4, tail: 9, swirl: .3 }, Scorch: { color: '#ff7a1e', also: '#ffc23c', size: 1, tail: 5, swirl: .2 }, Flamestrike: { color: '#ff7a1e', also: '#ffc23c', size: 1, tail: 5, swirl: .2 }, Evocation: { color: '#7fb8ff', also: '#d8ecff', size: 1, tail: 5, swirl: .2 } };
// Put to use by the spec's file.
// What the spec's sim(g, s) gives back, but for casts and mana (caster.js).
G.mageRules = (g, T) => { const F = G.mageFight; g.talents = T; return {
  crit: (name) => T.crit(0, name) + G.sure(g.P), calm: T.calm, paid: (a) => F.paid(g, a), after: (a) => F.cast(g, a), might: () => might(g), reset: (P) => F.reset(g, P), tick: (t) => F.tick(g, t),
  // Mana Shield takes what is physical, two mana a point.
  guard(n, by) { const P = g.P, b = P.buffs['Mana Shield']; if (!b || !/^(Melee|Fan of Knives|Forceful Kick|Snowlder Toss|Stalagmite Upheaval|Furious Smash|Crystal Breaker)$/.test(by)) return n; const q = Math.min(n, P.ward, P.mana / 2); P.ward -= q; P.mana -= q * 2; if (P.ward < 1 || P.mana < 1) delete P.buffs['Mana Shield']; return n - q; },
}; };
// The grade reads stacks, casts and channels as a log has them.
G.mageDetail = (g) => (x) => {
  const z = g.zero || 0; // steps and spans are on the game's clock, x on the fight's
  for (const a of x.auras) { const n = x.spells[a.spell]; if (a.on === 'You' && (n === 'Arcane Blast' || n === 'Heating Up')) a.steps = g.steps.filter((q) => q[0] === n && q[1] - z >= a.from - .1 && q[1] - z <= a.to).map((q) => [q[1] - z, q[2]]); if (!a.steps.length) a.steps = [[a.from, 1]]; }
  for (const c of x.casts) { const q = g.spans.findLast((q) => !q.channel && q.name === c.name && Math.abs(q.to - z - c.t) < .2); if (q) c.begun = q.from - z; }
  for (const q of g.spans) { const from = q.from - z; if (q.channel && from > -.01 && from < x.seconds) { x.spells[q.name] = q.name; x.auras.push({ on: 'You', by: 'You', spell: q.name, from, to: Math.min(q.to - z, x.seconds), steps: [[from, 1]] }); } }
};
Object.assign(G.mageFight, { on, stacks, heat, pile, hit, send, barrage, price, slow, power, might });
})(globalThis.GAME);
