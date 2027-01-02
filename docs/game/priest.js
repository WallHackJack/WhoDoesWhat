// What all priests share: their spells and their mana. A spec's file (holy.js) says which talents it has and lays out the bars. Nobody picks talents in the game: the spec's are fixed bonuses.
// Costs, cast times and ranges are the game's own data (github.com/wowsims/forever). What a heal gives is the average of Holy priests' own logs, without crits, talents and gear in it;
// so a spec that heals for more or less says so with T.healing (1 = Holy). Guesses: the shield, Smite, Holy Fire, how much mana comes back.
(function (G) {
'use strict';
const PR = G.PRIEST = {
  hp: 5300, mana: 8930, crit: .165, spread: .06,
  // Spirit out of combat casting 58 a second, half of it (Meditation) while casting, 22 from blessings, totems and gear: about 50 a second in a fight, as in the logs
  regen: { spirit: 58, share: .5, flat: 22 },
};
const up = (g, n) => g.P.buffs[n];
// One heal: crits, and what a crit leaves behind.
// SHARE: how much of extra healing each gets, the classic game's numbers; those not named are guesses.
const SHARE = { 'Flash Heal': .43, 'Greater Heal': .857, Heal: .857, 'Prayer of Healing': .286, Renew: .2, 'Prayer of Mending': .43 };
const mend = (g, i, name, n, o = {}) => { n += (o.sp ?? G.kitSpell(g.P, true)) * (SHARE[name] || .2); const T = g.talents, big = Math.random() < PR.crit + G.sure(g.P) + (T.crit || 0) + (o.crit || 0) + (g.P.focused ? .25 : 0), given = n * (T.healing || 1) * (1 - PR.spread + Math.random() * PR.spread * 2) * (big ? 1.5 : 1), got = g.H.heal(i, given, name, { big, ...o }); if (big && T.inspiration && !o.tick) g.H.aura(i, 'Inspiration', 15, { art: 14893, quiet: 1 }); return got; };
const heal = (name, n, o) => ({ aid: 1, far: 40, heals: (g) => n * (g.talents.healing || 1), use: (g, _, on) => { mend(g, on, name, n); if (g.talents.binding && name === 'Flash Heal' && on !== g.me) g.H.heal(g.me, n * .5, 'Holy Binding', { quiet: 1 }); }, ...o });
const harmful = (n) => n === 'Melee' || /Slam|Knives|Kick|Smash|Toss|Upheaval/.test(n);
// The Prayer of Mending sits on somebody until they are hurt, heals them and goes on to whoever near them needs it most.
const prayer = (g, i, n) => g.H.aura(i, 'Prayer of Mending', 30, { art: 1313381, n, mine: 1 });

// T: healing, crit, cheap(name) = the share of its price a spell costs, quick = seconds off the long casts, renew = more for Renew, calm, litany, binding, inspiration, redemption
G.priestSpells = (T) => { const cost = (name, n) => Math.round(n * T.cheap(name)), cheap = (name, n) => ({ cost: cost(name, n), base: n }); return {
  'Flash Heal': { art: 10917, ...cheap('Flash Heal', 380), cast: 1.5, ...heal('Flash Heal', 1265) },
  'Greater Heal': { art: 10965, ...cheap('Greater Heal', 655), cast: 3 - T.quick, ...heal('Greater Heal', 2600) },
  'Heal': { art: 6064, ...cheap('Heal', 305), cast: 3 - T.quick, ...heal('Heal', 1080) },
  'Renew': { art: 4987, ...cheap('Renew', 365), aid: 1, far: 40, use: (g, _, on) => { const sp = G.kitSpell(g.P, true); g.H.aura(on, 'Renew', 15, { art: 4987, every: 3, mine: 1, tick: (i) => mend(g, i, 'Renew', 385, { tick: 1, sp }) }); } },
  'Prayer of Mending': { art: 1313381, ...cheap('Prayer of Mending', 390), cd: 10, aid: 1, far: 40, use: (g, _, on) => { g.on.forEach((_, i) => g.H.off(i, 'Prayer of Mending')); prayer(g, on, 5); } },
  'Prayer of Healing': { art: 10961, ...cheap('Prayer of Healing', 1030), cast: 3, aid: 1, group5: 1, far: 40, heals: () => 885, use: (g, _, on) => { for (const i of g.H.group(on)) if (!g.H.dead(i) && g.H.far(i) < 40) mend(g, i, 'Prayer of Healing', 885); } },
  'Power Word: Shield': { art: 10901, ...cheap('Power Word: Shield', 500), cd: 4, aid: 1, far: 40, needs: (g, i) => (g.on[i]['Weakened Soul'] ? 'A more powerful shield has just been there' : ''), use: (g, _, on) => { g.H.aura(on, 'Power Word: Shield', 30, { art: 10901, left: 1000, by: g.me, mine: 1 }); g.H.aura(on, 'Weakened Soul', 15, { art: 6788, bad: 1 }); } },
  'Divine Grace': { art: 1277378, cd: 600, ...heal('Divine Grace', 2030) },
  'Fade': { art: 10942, ...cheap('Fade', 330), cd: 30, use: (g) => g.buff('Fade', 10) }, // what it does is in threat.js
  'Dispel Magic': { art: 988, ...cheap('Dispel Magic', 248), aid: 1, far: 30, needs: (g, i) => (G.magicOn(g, i).length ? '' : 'Nothing to dispel'), use: (g, _, on) => { for (const k of G.magicOn(g, on).slice(0, 2)) { g.H.off(on, k); if (on === g.me) delete g.P.ills[k]; } } },
  'Abolish Disease': { art: 552, ...cheap('Abolish Disease', 212), aid: 1, far: 30, needs: (g, i) => ([g.on[i], i === g.me ? g.P.ills : {}].some((l) => Object.values(l || {}).some((q) => q.disease)) ? '' : 'Nothing to cure'), use: (g, _, on) => { for (const l of on === g.me ? [g.on[on], g.P.ills] : [g.on[on]]) for (const k in l) if (l[k].disease) { delete l[k]; return; } } }, // a boss's file marks a disease with disease: 1
  'Inner Focus': { art: 14751, cd: 180, gcd: false, use: (g) => g.buff('Inner Focus', 3600), hush: 1, lit: (P) => !!P.buffs['Inner Focus'] },
  'Inner Fire': { art: 10952, ...cheap('Inner Fire', 315), use: (g) => g.buff('Inner Fire', 600), hush: 1, lit: (P) => !P.buffs['Inner Fire'] },
  'Smite': { icon: 'spell_holy_holysmite', ...cheap('Smite', 280), cast: 2.5 - T.quick, foe: 1, far: 30, use: (g) => { g.strike('Smite', 280, { times: 1.5 }); } },
  'Holy Fire': { icon: 'spell_holy_searinglight', ...cheap('Holy Fire', 255), cast: 3.5 - T.quick, foe: 1, far: 30, use: (g) => { if (g.strike('Holy Fire', 380, { times: 1.5 })) g.dot('fire', 'Holy Fire', 10, 2, 45); } },
  'Shadow Word: Pain': { art: 10894, ...cheap('Shadow Word: Pain', 470), foe: 1, far: 30, use: (g) => { if (g.land('Shadow Word: Pain')) g.dot('pain', 'Shadow Word: Pain', 18, 3, 157); } },
  'Major Mana Potion': { icon: 'inv_potion_76', cd: 120, gcd: false, group: 'potion', count: 5, use: (g) => g.give('mana', 1350 + Math.random() * 900), hush: 1 },
  'Dark Rune': { art: 16666, cd: 120, gcd: false, count: 3, use: (g) => { g.give('mana', 900 + Math.random() * 600); s600(g); }, hush: 1 },
  // Not to press: what these look like
  'Spirit of Redemption': { icon: 'spell_holy_auraoflight', no: ' ' },
}; };
const s600 = (g) => { g.P.hp = Math.max(1, g.P.hp - 600 - Math.random() * 400); };
// Magic somebody can be freed of: a boss's file marks it with magic: 1.
G.magicOn = (g, i) => { const l = i === g.me ? { ...g.P.ills, ...g.on[i] } : g.on[i]; return Object.keys(l).filter((k) => l[k].magic); };

// The class's part of the rules (specs.js); healing.js and caster.js go round it.
G.priestRules = (g, s, T) => { g.talents = T; let lastHeal = '', focus = false; return {
  crit: () => PR.crit + G.sure(g.P), reset(P) { lastHeal = ''; P.focused = false; P.buffs['Inner Fire'] = { from: -60, to: 540 }; g.saved = false; g.lights = []; },
  calm: () => T.calm, still: 0,
  cost: (a, n) => (a.base && (up(g, 'Inner Focus') || g.P.spared > g.t) ? 0 : n),
  // Inner Focus is used up by the first spell with a price. A heal unlike the last one gives some of its price back.
  paid(a) { const P = g.P; focus = !!(a.base && up(g, 'Inner Focus')); P.focused = focus; if (focus) delete P.buffs['Inner Focus']; if (T.litany && a.aid && a.base && !/^(Dispel Magic|Abolish Disease)$/.test(a.name)) { if (lastHeal && lastHeal !== a.name && g.paid) g.give('mana', a.base * T.litany); lastHeal = a.name; } },
  after() { g.P.focused = false; },
  hurts: (i, n, name) => n * (harmful(name) ? (g.on[i].Inspiration ? .87 : 1) * (i === g.me && !up(g, 'Inner Fire') ? 1.1 : 1) : 1),
  hit(i) { const q = g.on[i]['Prayer of Mending']; if (!q) return; g.H.off(i, 'Prayer of Mending'); mend(g, i, 'Prayer of Mending', 855, { crit: .06 }); if (q.n < 2) return; const near = g.H.near(i, 20).sort((a, b) => g.H.share(a) - g.H.share(b))[0]; prayer(g, near ?? i, q.n - 1); },
  healed(i, n, name, o) { if (!o.tick && n > 0) g.lights.push({ i, t: g.t, big: o.big }); },
  // Killed, they go on healing for fifteen seconds as a spirit that can't move and pays nothing.
  dying(by) { if (!T.redemption || g.saved) return false; const P = g.P; g.saved = true; if (g.stop) g.stop(''); Object.assign(P, { spared: g.t + 15, angel: { from: g.t, to: g.t + 15, by }, body: 'angel', root: g.t + 15, pushed: null, run: null, ills: {}, hp: 0, gcd: g.t }); g.buff('Spirit of Redemption', 15); return true; },
  tick(t) { const P = g.P, q = P.angel; if (q && t >= q.to && !P.dead && g.over !== 'won') { if (g.stop) g.stop(''); P.dead = { t, by: q.by }; P.auto = false; g.over = 'lost'; g.ended = g.now; } g.lights = g.lights.filter((q) => t - q.t < 1.1); },
  running: (w) => ({ 'Shadow Word: Pain': w.pain, 'Holy Fire': w.fire, 'Inner Focus': up(g, 'Inner Focus') }),
}; };

// ---- what one sees in the room: light in their hands, on whom they heal, shields, the prayer, and who is chosen ----
G.priestView = (g, { marks, glow, figs }) => ({ draw(t, ctx) {
  const P = g.P, c = P.casting, at = (i) => (i === g.me ? { x: P.x, z: P.z, y: P.y } : { ...ctx.p[i], y: G.ground(ctx.p[i].x, ctx.p[i].z) });
  if (P.body === 'angel') { const f = figs[g.me], K = REPLAY.figKit; if (f.cloak && !f.paint) { f.paint = K.cloak('angel'); f.cloak(f.paint); f.g.scale.multiplyScalar(1.12); } if (f.paint) f.paint.set(1, .5, t); for (let i = 0; i < 10; i++) { const a = i * 2.4 + t, u = (t * .5 + i / 10) % 1; glow.put(P.x + Math.cos(a) * 1.4, P.y + u * 5, P.z + Math.sin(a) * 1.4, .9 * (1 - u), '#ffe9a0', .7 * (1 - u)); } }
  if (c && !P.dead) { const k = Math.min(1, (t - c.from) / (c.time || 1)); for (let i = 0; i < 9; i++) { const a = t * 5 + i * .7, r = 1.1 * (1 - k * .6); glow.put(P.x + Math.cos(P.f) * .8 + Math.cos(a) * r, P.y + 2.3 + Math.sin(a * 1.7) * .4, P.z - Math.sin(P.f) * .8 + Math.sin(a) * r, .5 + k * .5, i % 2 ? '#ffe08a' : '#fff8dc', .8); } }
  for (const q of g.lights) { if (g.H.dead(q.i)) continue; const p = at(q.i), k = (t - q.t) / 1.1, e = 1 - k; for (let i = 0; i < (q.big ? 16 : 10); i++) { const a = i * 2.4 + t * 2, r = .5 + .6 * REPLAY.hash(i); glow.put(p.x + Math.cos(a) * r, p.y + k * 3.4 + REPLAY.hash(i + 5) * 1.4, p.z + Math.sin(a) * r, (q.big ? .9 : .6) * e, i % 3 ? '#ffe08a' : '#ffffff', e); } marks.put(p.x, p.z, 1.6 + k, 1, '#ffe08a', e * .8, e * .2); }
  g.on.forEach((l, i) => { if (g.H.dead(i)) return; const w = l['Power Word: Shield'], m = l['Prayer of Mending'], r = l.Renew; if (!w && !m && !r) return; const p = at(i);
    if (w) for (let k = 0; k < 12; k++) { const a = k * .524 + t * .8, y = Math.sin(k * 1.9 + t) * 1.3; const q = Math.sqrt(Math.max(0, 1.7 * 1.7 - y * y)); glow.put(p.x + Math.cos(a) * q, p.y + 1.8 + y, p.z + Math.sin(a) * q, .55, '#ffe9b0', .45); }
    if (m) for (let k = 0; k < m.n; k++) { const a = t * 2.5 + k * Math.PI * 2 / m.n; glow.put(p.x + Math.cos(a) * 1.2, p.y + 2.6, p.z + Math.sin(a) * 1.2, .6, '#ffd84a', .95); }
    if (r) { const u = (t * .7 + i * .3) % 1; for (let k = 0; k < 3; k++) glow.put(p.x + Math.cos(k * 2.1 + t) * .8, p.y + u * 3, p.z + Math.sin(k * 2.1 + t) * .8, .5 * (1 - u), '#8affa0', .8 * (1 - u)); } });
  const f = P.friend; if (f !== undefined && f !== g.me && !g.H.dead(f)) { const p = at(f); marks.put(p.x, p.z, 1.5, 1, '#6aff8a', .9, .12, 0, { y: p.y }); }
} });
})(globalThis.GAME);
