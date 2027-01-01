// What all warlocks share: their spells, damage over time, one bane and one curse a target, Life Tap, what flies, and how it looks.
// A spec's file (affliction.js) says which talents it has, adds its own spells and lays out the bars. Nobody picks talents in the game: `warlockTalents` turns a spec's into fixed bonuses.
// Costs, cast times, ranges, base damage and shares of the spell power are the game's own data (github.com/wowsims/forever). Spell power, crits, misses, mana and health were measured on 149 Affliction pulls
// in the logs (Dec 2026), and with them each spell's average comes out within a few hundredths of what it did there. Another spec still needs a demon, Immolate, Searing Pain, Soul Fire and the like, which nobody has written yet.
// Guesses: where nothing is said, that damage over time begins to count anew when it is put up again, and how wide Rain of Fire is.
(function (G) {
'use strict';
const { cl, lerp, hash } = REPLAY;
const W = G.WARLOCK = {
  hp: 6400, mana: 6600, regen: 7, // mana a second in a fight, without Judgement of Wisdom (sim.js) and Life Tap
  sp: 680, crit: .12, miss: .06, // crit: with no talents
  tap: 654, // health for one Life Tap
  wise: .35, // how often Judgement of Wisdom gives mana as a curse or a dot goes up: sim.js only knows it for what hits at once
};

// ---- talents ----
// The ones that do something in the game, by name, with their points.
G.warlockTalents = (has) => { const n = (k) => has[k] || 0; return {
  crit: W.crit + .01 * n('Malevolence'), corruption: 1 + .02 * n('Improved Corruption'), agony: 1 + .05 * n('Improved Bane of Agony'), dots: n('Pandemic') ? 2 : 1.5, // what a crit of damage over time does
  tap: 1 + .1 * n('Improved Life Tap'), trance: .02 * n('Nightfall'), siphon: .04 * n('Soul Siphon'), shadow: 1 + .02 * n('Shadow Mastery'), vulnerable: .04 * n('Improved Shadow Bolt'),
  imp: n('Demonic Sacrifice') ? 1.15 : 1, // the Imp given up: Burning Shadow
  bolt: 3 - .1 * n('Bane'), far: 1 + .1 * n('Grim Reach'), calm: (name) => (/^(Wrack|Drain Life)$/.test(name) ? .14 * n('Fel Concentration') : 0),
}; };

// ---- what a spell does ----
const on = (g, k) => g.P.buffs[k], CURSES = { elements: 'Curse of the Elements', reckless: 'Curse of Recklessness' }, BANES = { agony: 'Bane of Agony', doom: 'Bane of Doom' }, OWN = ['corruption', 'agony', 'siphon'];
const power = (g) => W.sp + (on(g, 'Superior Spellblasting Potion') ? 33 : 0);
// What all damage on this one is multiplied by. Shadow damage has more to it.
const might = (g, u, shadow = true) => { const T = g.talents, w = g.wounds[u]; return (shadow ? T.shadow * (on(g, 'Burning Shadow') ? T.imp : 1) * (w.weak ? 1 + T.vulnerable : 1) : 1) * (w.elements || g.helps('Curse of the Elements') ? 1.1 : 1) * (1 + G.kitMight(g.P)); };
const odds = (g) => g.talents.crit + G.kitCrit(g.P) + (on(g, 'Analyzing Weaknesses') ? .05 : 0);
const lands = (g, u, name) => { if (Math.random() >= W.miss - (on(g, 'Eye of the Beast') ? .07 : 0)) return true; g.miss(u, name, 'Resist'); return false; };
const wise = (g, u) => { if (g.judged(u) && Math.random() < W.wise) g.P.mana = Math.min(g.most('mana'), g.P.mana + 59); };
// A hit at once: half as much again on a crit.
const hit = (g, u, name, n, { shadow = true, tick = false } = {}) => {
  if (!lands(g, u, name)) return 0; const big = Math.random() < odds(g); n *= might(g, u, shadow) * (on(g, 'Eureka!') ? 1.1 : 1) * (.94 + Math.random() * .12) * (big ? 1.5 : 1); g.deal(u, n, name, { big, tick });
  if (big) { delete g.P.buffs['Analyzing Weaknesses']; if (name === 'Shadow Bolt' && g.talents.vulnerable) g.wounds[u].weak = { name: 'Shadow Vulnerability', from: g.t, to: g.t + 12 }; } return n;
};
// Damage over time: n(q) = one tick before what might() adds. What ticks is run by late() below. The spell power is that of the moment it went up.
const dot = (g, key, name, len, every, n, o = {}) => { const u = g.P.foe; if (!lands(g, u, name)) return false; g.wounds[u][key] = { name, from: g.t, to: g.t + len + .05, next: g.t + every, every, run: 0, sp: power(g), tick: n, ...o }; wise(g, u); return true; };
// Only one of a kind by the same warlock.
const only = (g, l, key) => { const w = g.wounds[g.P.foe]; for (const k in l) if (k !== key) delete w[k]; };
const curse = (g, key, len) => { g.act(); const u = g.P.foe; if (!lands(g, u, CURSES[key])) return; only(g, CURSES, key); g.wounds[u][key] = { name: CURSES[key], from: g.t, to: g.t + len }; wise(g, u); };
// Amplify Curse goes into the next bane.
const bane = (g, key, len, every, n) => { g.act(); const amp = on(g, 'Amplify Curse') ? 1.5 : 1; if (!dot(g, key, BANES[key], len, every, n, { amp })) return; only(g, BANES, key); delete g.P.buffs['Amplify Curse']; };
const send = (g, name, speed, land) => { const P = g.P, u = P.foe, p = g.state(g.F.units[u], g.t); g.act(); g.flight.push({ name, u, speed, x: P.x + Math.cos(P.f) * .8, z: P.z - Math.sin(P.f) * .8, y: P.y + 2.4, far: Math.hypot(p.x - P.x, p.z - P.z) || 1, k: 0, land }); };
// How many of Corruption, Bane of Agony and Siphon Life are on it.
const souls = (g, u) => { const w = g.wounds[u]; return w ? OWN.filter((k) => w[k]).length : 0; }, soul = (g, u) => 1 + g.talents.siphon * souls(g, u);
const price = (n) => (g) => n * (on(g, 'Eureka!') ? .9 : 1);

G.warlockSpells = (T) => ({
  'Corruption': { art: 11672, cost: 290, foe: 1, far: 30, use: (g) => { g.act(); dot(g, 'corruption', 'Corruption', 18, 3, (q) => (57 + .2 * q.sp) * T.corruption, { trance: T.trance }); } },
  // Half its base damage in the first third, half as much again in the last. The spell power's share stays the same.
  'Bane of Agony': { art: 11713, cost: 215, foe: 1, far: 30, use: (g) => bane(g, 'agony', 24, 2, (q, t) => (46 * (t - q.from < 8.1 ? .5 : t - q.from < 16.1 ? 1 : 1.5) + .133 * q.sp) * T.agony) },
  'Bane of Doom': { art: 603, cost: 300, cd: 60, foe: 1, far: 30, use: (g) => bane(g, 'doom', 60, 60, (q) => 1742 + 4 * q.sp) },
  'Curse of the Elements': { art: 1311680, cost: 200, foe: 1, far: 30, use: (g) => curse(g, 'elements', 300) },
  'Curse of Recklessness': { art: 11717, cost: 115, foe: 1, far: 30, use: (g) => curse(g, 'reckless', 120) },
  // At once with Shadow Trance. One already being cast doesn't use it up.
  'Shadow Bolt': { art: 11661, cost: price(370), cast: (g) => (on(g, 'Shadow Trance') ? 0 : T.bolt), foe: 1, far: 30, lit: (P) => !!P.buffs['Shadow Trance'],
    use: (g) => { const c = g.casted; if (c && c.name === 'Shadow Bolt' && !c.used) c.used = true; else delete g.P.buffs['Shadow Trance']; const sp = power(g); send(g, 'Shadow Bolt', 20, (u) => hit(g, u, 'Shadow Bolt', 257 + .857 * sp)); } },
  'Death Coil': { art: 17926, cost: price(600), cd: 120, foe: 1, far: 30, use: (g) => { const sp = power(g); send(g, 'Death Coil', 24, (u) => { const n = hit(g, u, 'Death Coil', 454 + .214 * sp); if (n) g.heal(n, 'Death Coil'); }); } },
  'Drain Life': { art: 11700, cost: 300, channel: { time: 5, ticks: 5 }, foe: 1, far: 20, begin: (g) => { if (!lands(g, g.P.foe, 'Drain Life')) g.stop('Resisted'); }, tick: (g) => { const u = g.P.foe, n = (51 + .1 * power(g)) * soul(g, u) * might(g, u); g.deal(u, n, 'Drain Life', { tick: true }); g.heal(n, 'Drain Life'); } },
  // Four waves on a place on the floor
  'Rain of Fire': { art: 1282385, cost: 1185, channel: { time: 8, ticks: 4 }, far: 30, aim: { far: 30, r: 8 }, begin: (g, c) => { const q = g.bombs.spot(c.on); g.act(); if (!g.fighting()) g.begin(); g.rain = { x: q.x, z: q.z, t: g.t }; }, cut: (g) => { g.rain = null; },
    tick: (g, n, c) => { const q = g.rain; if (!q) return; for (const u of g.foes()) { const p = g.state(u, g.t); if (Math.hypot(p.x - q.x, p.z - q.z) < 8 + u.reach * .85) hit(g, u.i, 'Rain of Fire', 130 + .14 * power(g), { shadow: false, tick: true }); } if (n === c.ticks) g.rain = null; } },
  // Health for mana. Not with less than it costs.
  'Life Tap': { art: 11689, use: (g) => { const P = g.P, n = W.tap * T.tap, over = Math.max(0, P.mana + n - g.most('mana')); g.act(); P.hp -= W.tap; g.taps.push([g.t, Math.round(n - over), Math.round(over)]); g.give('mana', n); }, hush: 1, lit: (P) => P.mana < 900 },
  'Shadow Ward': { art: 11740, cost: 320, cd: 30, use: (g) => { g.buff('Shadow Ward', 30); g.P.ward = 920; }, hush: 1 },
  'Eureka!': { art: 1259817, cd: 120, gcd: false, use: (g) => g.buff('Eureka!', 8), hush: 1 }, 'Escape Artist': { art: 2974, cd: 60, use: (g) => g.free(), hush: 1 },
  // Two trinkets: each makes the other wait half a minute.
  'Analyzing Weaknesses': { art: 1291101, cd: 360, gcd: false, tag: 'T1', group: 'trinket', shared: 30, use: (g) => g.buff('Analyzing Weaknesses', 20), hush: 1 }, 'Eye of the Beast': { art: 1287840, cd: 330, gcd: false, tag: 'T2', group: 'trinket', shared: 30, use: (g) => g.buff('Eye of the Beast', 20), hush: 1 },
  'Superior Spellblasting Potion': { icon: 'inv_misc_potiona2', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.buff('Superior Spellblasting Potion', 30), hush: 1 },
  'Major Mana Potion': { icon: 'inv_potion_76', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.give('mana', 1350 + Math.random() * 900), hush: 1 },
  'Demonic Rune': { icon: 'inv_misc_rune_04', cd: 120, gcd: false, count: 5, use: (g) => g.give('mana', 900 + Math.random() * 600), hush: 1 },
  // Not to press: what these look like
  'Shadow Trance': { art: 17941, no: ' ' }, 'Burning Shadow': { art: 18789, no: ' ' }, 'Shadow Vulnerability': { art: 11661, no: ' ' },
});

// ---- the class's own part of the fight: what the spec's sim(g, s) gives back, but for casts and mana (caster.js) ----
G.warlockRules = (g, T) => { g.talents = T; return {
  crit: () => odds(g), calm: T.calm, might: () => 1 + G.kitMight(g.P),
  reset(P) { g.flight = []; g.taps = []; g.rain = null; P.ward = 0; if (T.imp > 1) P.buffs['Burning Shadow'] = { from: -60, to: 1e7 }; },
  why: (a) => (a.name === 'Life Tap' && g.P.hp <= W.tap ? 'Not enough health' : ''), look: (a) => (a.name === 'Life Tap' && g.P.hp <= W.tap ? 'poor' : ''),
  guard(n, by) { const P = g.P; if (!P.buffs['Shadow Ward'] || !G.boss.dark || !G.boss.dark.test(by)) return n; const q = Math.min(n, P.ward); P.ward -= q; if (P.ward < 1) delete P.buffs['Shadow Ward']; return n - q; },
  tick(t) { for (const q of g.flight) { const u = g.F.units[q.u]; if (!g.up(u)) { q.done = true; continue; } const p = g.state(u, t), d = Math.hypot(p.x - q.x, p.z - q.z), s = q.speed * g.dt; q.k = 1 - d / q.far; if (d <= s + u.reach * .5) { q.done = true; q.land(q.u); } else { q.x += (p.x - q.x) / d * s; q.z += (p.z - q.z) / d * s; } } g.flight = g.flight.filter((q) => !q.done); },
  // Everything of theirs on the enemies. rush: this one's damage over time runs twice as fast (Wrack).
  late(t) {
    g.wounds.forEach((w, u) => { for (const k in w) { const q = w[k]; if (!q || q.run === undefined && !CURSES[k] && k !== 'weak') continue; if (q.tick) { q.run += g.dt * (w.wrack && OWN.includes(k) ? 2 : 1); q.next = t + (q.every - q.run) / (w.wrack && OWN.includes(k) ? 2 : 1);
      if (q.run >= q.every - .001 && t <= q.to) { q.run -= q.every; if (g.here(u)) { const big = Math.random() < odds(g), n = q.tick(q, t) * (q.amp || 1) * might(g, u) * (.98 + Math.random() * .04) * (big ? T.dots : 1); g.deal(u, n, q.name, { tick: true, big }); if (q.heals) g.heal(n, q.name); if (q.trance) trance(g, q.trance); } } }
      if (t > q.to) delete w[k]; } });
  },
}; };
const trance = (g, k) => { if (k && Math.random() < k) g.buff('Shadow Trance', 10); };
// The grade reads Life Taps, the demon given up, when a cast began and how long a channel was as a log has them.
G.warlockDetail = (g) => (x) => {
  const z = g.zero || 0; x.pact = { You: 0 }; x.taps = { You: g.taps.map(([t, ...q]) => [t - z, ...q]).filter((q) => q[0] <= x.seconds) };
  for (const c of x.casts) { const q = g.spans.findLast((q) => !q.channel && q.name === c.name && Math.abs(q.to - z - c.t) < .2); if (q) c.begun = q.from - z; }
  for (const q of g.spans) { const from = q.from - z; if (q.channel && q.name !== 'Wrack' && from > -.01 && from < x.seconds) { x.spells[q.name] = q.name; x.auras.push({ on: 'You', by: 'You', spell: q.name, from, to: Math.min(q.to - z, x.seconds), steps: [[from, 1]] }); } }
};

// ---- how it looks ----
const LOOKS = { 'Shadow Bolt': ['#9a4dff', '#e0a8ff', 1.5, 12, .55], 'Death Coil': ['#6bff9a', '#1f9a5a', 1.5, 14, .8], 'Drain Life': ['#7dff8a', '#d8ffd0', 1, 5, .2], Wrack: ['#b26bff', '#8dff6a', 1, 5, .2], 'Rain of Fire': ['#ff7a1e', '#ffc23c', 1, 5, .2] };
G.warlockDraw = (g, t, ctx, { glow, marks }) => {
  const P = g.P;
  for (const q of g.flight) { const [one, two, size, tail, swirl] = LOOKS[q.name], p = ctx.u[q.u]; if (!p) continue; const y = lerp(q.y, 3.6, cl(q.k)), d = Math.hypot(p.x - q.x, p.z - q.z) || 1, X = (p.x - q.x) / d, Z = (p.z - q.z) / d; for (let i = 0; i < tail; i++) { const w = i / tail, a = t * 10 + i * .8, r = swirl * w; glow.put(q.x - X * i * .32 - Z * Math.cos(a) * r, y + Math.sin(a) * r, q.z - Z * i * .32 + X * Math.cos(a) * r, size * (1 - w * .75), i % 3 === 1 ? two : one, .34 * (1 - w)); } glow.put(q.x, y, q.z, size * .3, '#ffffff', .6); }
  // What is on each enemy: green motes rise for Corruption, violet ones circle for a bane, red ones go round its feet for Siphon Life.
  g.wounds.forEach((w, u) => { const p = ctx.u[u]; if (!p || !g.up(g.F.units[u])) return;
    if (w.corruption) for (let i = 0; i < 9; i++) { const k = (t * .6 + hash(i)) % 1, a = i * 2.4 + t * .4, r = .9 + hash(i + 5) * .8; glow.put(p.x + Math.cos(a) * r, .4 + k * 4.5, p.z + Math.sin(a) * r, .5 * (1 - k), i % 2 ? '#6fe04a' : '#3aa03a', .7 * (1 - k)); }
    if (w.agony || w.doom) for (let i = 0; i < 7; i++) { const a = -t * 1.8 + i * .9, r = 1.7; glow.put(p.x + Math.cos(a) * r, 3.8 + Math.sin(t * 2 + i) * .35, p.z + Math.sin(a) * r, w.doom ? .6 : .4, w.doom ? '#ff4a2a' : '#c56bff', .7); }
    if (w.siphon) for (let i = 0; i < 7; i++) { const a = t * 1.3 + i * .9; glow.put(p.x + Math.cos(a) * 1.9, .5 + hash(i) * .5, p.z + Math.sin(a) * 1.9, .4, '#ff5a7a', .6); } });
  // Rain of Fire: a ring, and drops of fire that fall into it
  const q = g.rain; if (q) { marks.put(q.x, q.z, 8, 1, '#ff7a1e', .8, .2); for (let i = 0; i < 26; i++) { const k = (t * 1.4 + hash(i)) % 1, a = i * 2.4 + Math.floor(t * 1.4 + hash(i)), r = 7.5 * Math.sqrt(hash(i + 3)), x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, y = G.ground(x, z); glow.put(x, y + 12 * (1 - k), z, .7, '#ffc23c', .8); glow.put(x, y + 12 * (1 - k) + .8, z, .9, '#ff5a1e', .45); } }
  if (P.dead) return; const hx = P.x + Math.cos(P.f) * .8, hz = P.z - Math.sin(P.f) * .8, hy = P.y + 2.3, c = P.casting;
  // A channel is a rope of light: from them to the enemy, or the enemy's life on its way back
  const e = c && c.channel && (c.name === 'Wrack' || c.name === 'Drain Life') && ctx.u[c.foe]; if (e) { const [one, two] = LOOKS[c.name], d = Math.hypot(e.x - hx, e.z - hz) || 1, X = (e.x - hx) / d, Z = (e.z - hz) / d, n = Math.min(70, Math.round(d * 2.6)), way = c.name === 'Wrack' ? 1 : -1; for (let i = 0; i < n; i++) { const k = i / n, a = k * 16 - t * 9 * way, r = .42 * Math.sin(k * Math.PI), y = lerp(hy, 3.2, k), s = i % 2 ? 1 : -1, beat = .5 + .5 * Math.sin(k * 20 - t * 14 * way); glow.put(hx + X * d * k - Z * Math.cos(a) * r * s, y + Math.sin(a) * r * s, hz + Z * d * k + X * Math.cos(a) * r * s, .42 + .25 * beat, i % 2 ? one : two, .55); } }
  // Shadow Trance: dark wings of light behind them, until the free bolt is thrown
  if (P.buffs['Shadow Trance']) for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, k = (i >> 1) / 10, flap = .25 * Math.sin(t * 7), r = .4 + k * 1.7; glow.put(P.x - Math.cos(P.f) * (.5 + k * .3) - Math.sin(P.f) * r * s, P.y + 2.2 + Math.sin(k * 2.6) * 1.1 + flap * k * 2, P.z + Math.sin(P.f) * (.5 + k * .3) - Math.cos(P.f) * r * s, .75 * (1 - k * .5), i % 3 ? '#7a3cff' : '#d9a8ff', .6); }
  const tap = g.taps.at(-1); if (tap && t - tap[0] < .6) { const k = (t - tap[0]) / .6; for (let i = 0; i < 14; i++) { const a = i * 2.4 + k * 3, r = 1.6 * (1 - k); glow.put(P.x + Math.cos(a) * r, P.y + .4 + k * 2.4 * hash(i), P.z + Math.sin(a) * r, .6, i % 2 ? '#ff3a4a' : '#5a8cff', .9 * (1 - k)); } }
  // what is being cast gathers in their hands
  if (c && LOOKS[c.name]) { const [one, two] = LOOKS[c.name], k = c.channel ? .6 : cl((t - c.from) / (c.to - c.from || 1)); for (let i = 0; i < 9; i++) { const a = t * 5 + i * .7, r = 1.1 * (1 - k * .6); glow.put(hx + Math.cos(a) * r, hy + Math.sin(a * 1.7) * .4, hz + Math.sin(a) * r, .3 + k * .35, i % 2 ? one : two, .5); } }
};
Object.assign(W, { on, power, might, odds, lands, wise, hit, dot, send, souls, soul, trance, price });
})(globalThis.GAME);
