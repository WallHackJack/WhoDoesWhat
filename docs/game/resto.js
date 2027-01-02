// The Restoration druid: heals over time on whoever will need them, Wild Growth on a group, Swiftmend for the one in trouble. Forms, damage and everything else druids share is in druid.js,
// the raid's health and the other healers in healing.js, the raid frames in frames.js.
// How the heals work is from github.com/wowsims/forever (docs/evidence/EV-0274 and EV-0020: thousands of heals of one druid, counted), how big they are from four Restoration druids in our own logs of December 2026:
//   Rejuvenation 385 a tick, Regrowth 1,300 and 220 a tick, Wild Growth 165 a tick on average, Healing Touch 2,720, Swiftmend 1,900, Bloom 480, crits on 15% (Regrowth 66%) for half as much again.
//   A heal over time pressed again starts over and loses the tick it was in. Swiftmend eats nothing: it gives the whole of a Rejuvenation or a Regrowth, whichever is more. Bloom only comes from one that ran out by itself.
// They got back about 85 mana a second, Innervate, potions and Judgement of Wisdom aside about 60. Guesses: how that splits, what Tranquility gives with the healing they had, what a cat or a bear without the talents for it does.
(function (G) {
'use strict';
const HP = 5360, MANA = 7850, REGEN = { spirit: 56, share: .5, flat: 33 }, NS = "Nature's Swiftness";
// The standard build of the logs: 35 or more points in Restoration down to Wild Growth, the rest in Balance (Genesis, Nature's Majesty, Nature's Splendor). Only the numbers of these that aren't in the sizes already:
const T = G.druidTalents({ 'Naturalist': 5, "Nature's Majesty": 2, });
const SIZE = { rejuv: 385, growth: 1300, grown: 220, wild: 165, step: 16.8, touch: 2720, bloom: 480, calm: 340 }, CRIT = .15, MORE = .5 /* Improved Regrowth */;
const LONG = { Rejuvenation: [15, 3], Regrowth: [27, 3], 'Wild Growth': [7, 1] }; // seconds in all and between ticks, with Nature's Splendor
const HOTS = [['Rejuvenation', 9841, '#c67bff'], ['Regrowth', 9858, '#6fe884'], ['Wild Growth', 1238215, '#ffd45a']], MINE = HOTS.map((q) => q[0]);
const H = { shred: 330, claw: 190, ravage: 480, swipe: 60, rake: () => 110, raked: () => 80, rip: (n) => 14 + 24 * n, bite: (n) => 60 + 130 * n, spell: 1.4, heal: 1.3 };

const base = G.druidSpells(T, H), quick = (n) => (g) => (g.P.buffs[NS] ? 0 : n);
// One heal: crits, and light on whom it lands
// SHARE: how much of extra healing each gets, the classic game's numbers; Swiftmend, Bloom and Wild Growth's are guesses. o.sp: what there was of it when a heal over time went up.
const SHARE = { Rejuvenation: .16, Regrowth: .325, 'Healing Touch': 1, 'Wild Growth': .05, Swiftmend: .43, Tranquility: .1, Bloom: .2 };
const mend = (g, i, name, n, o = {}) => { n += (o.sp ?? G.kitSpell(g.P, true)) * (o.tick && name === 'Regrowth' ? .055 : SHARE[name] || 0); const big = Math.random() < CRIT + (name === 'Regrowth' ? MORE : 0) + G.kitCrit(g.P); return g.H.heal(i, n * (o.even ? 1 : .96 + Math.random() * .08) * (big ? 1.5 : 1), name, { big, ...o }); };
const TICK = { Rejuvenation: () => SIZE.rejuv, Regrowth: () => SIZE.grown, 'Wild Growth': (k) => SIZE.wild + (4 - k) * SIZE.step };
// Puts one of the three on somebody, or starts it over. One that runs out by itself blooms.
const grow = (g, i, name) => { const [len, every] = LONG[name], sp = G.kitSpell(g.P, true), q = g.H.aura(i, name, len, { art: HOTS.find((h) => h[0] === name)[1], every, mine: 1, k: 0, tick: (i, q) => mend(g, i, name, TICK[name](++q.k), { tick: 1, sp }), gone: (i) => { if (name !== 'Wild Growth' && !g.H.dead(i)) mend(g, i, 'Bloom', SIZE.bloom, { tick: 1, even: 1, sp }); } }); return q; };
// What a Swiftmend on them would give: 0 without a Rejuvenation or Regrowth
const swift = (g, i) => { const l = g.on[i]; return Math.max(l.Rejuvenation ? 5 * SIZE.rejuv : 0, l.Regrowth ? 9 * SIZE.grown : 0); };
const aid = (name, o) => ({ ...base[name], aid: 1, far: 40, ...o }), cure = (kind) => (g, _, on) => { for (const l of on === g.me ? [g.on[on], g.P.ills] : [g.on[on]]) for (const k in l) if (l[k][kind]) { delete l[k]; return; } };
const own = {
  'Rejuvenation': aid('Rejuvenation', { use: (g, _, on) => grow(g, on, 'Rejuvenation') }),
  'Regrowth': aid('Regrowth', { cast: quick(2), heals: SIZE.growth, use: (g, _, on) => { mend(g, on, 'Regrowth', SIZE.growth); grow(g, on, 'Regrowth'); } }),
  'Healing Touch': aid('Healing Touch', { cast: quick(T.touch), heals: SIZE.touch, use: (g, _, on) => mend(g, on, 'Healing Touch', SIZE.touch) }),
  'Wild Growth': { ...base['Rejuvenation'], art: 1238215, cost: 1050, cast: quick(2.5), cd: 6, aid: 1, far: 40, group: undefined, use: (g, _, on) => { for (const i of g.H.group(on)) if (!g.H.dead(i) && (i === on || g.H.near(on, 43).includes(i))) { grow(g, i, 'Wild Growth'); g.omen(1 / 12); } } },
  'Swiftmend': { ...base['Rejuvenation'], art: 18562, cost: 249, cd: 15, aid: 1, far: 40, needs: (g, i) => (swift(g, i) ? '' : 'Needs your Rejuvenation or Regrowth on them'), use: (g, _, on) => mend(g, on, 'Swiftmend', swift(g, on)) },
  // Its cooldown begins when the spell it was for goes off
  [NS]: { art: 14322, cd: 180, gcd: false, human: 1, hush: 1, use: (g) => { delete g.P.cds[NS]; g.buff(NS, 1e9); }, lit: (P) => !!P.buffs[NS] },
  'Tranquility': { ...base['Tranquility'], about: `Heals you and your party within 20 yards for about ${SIZE.calm} every 2 sec for 10 sec. Stand still while it lasts.`, tick: (g) => { const l = g.H.near(g.me, 20); for (const i of g.H.group(g.me)) if (i === g.me || l.includes(i)) mend(g, i, 'Tranquility', SIZE.calm, { tick: 1 }); } },
  'Rebirth': { ...base['Rebirth'], cast: quick(2), begin: (g) => { g.raising = g.fallen(); }, use: (g) => g.raise() },
  'Remove Curse': aid('Remove Curse', { use: cure('curse') }), 'Abolish Poison': aid('Abolish Poison', { use: cure('poison') }),
  'Wrath': { ...base['Wrath'], cast: quick(base['Wrath'].cast) },
  'Bloom': { art: 1328622, no: 'It comes by itself', about: 'A Rejuvenation or Regrowth that runs out by itself heals once more.' },
};
const A = { ...base, ...own }, SWIFT = new Set(['Healing Touch', 'Regrowth', 'Wild Growth', 'Wrath', 'Rebirth']), HEALS = new Set(['Rejuvenation', 'Regrowth', 'Healing Touch', 'Swiftmend']);

// WallhackJack's own caster bar (feral.js) with a healer's spells where he had what does nothing for one here: Swiftmend for Hibernate, Nature's Swiftness for Entangling Roots, Wild Growth for Starfire, which moved to the
// free middle button, and the two heals pressed most a second time on the side buttons instead of Travel and Aquatic Form.
const SWAP = { 's-KeyQ': 'Remove Curse', Digit4: 'Swiftmend', KeyR: NS, KeyF: 'Wild Growth', M3: 'Starfire', M5: 'Rejuvenation', M4: 'Regrowth', 's-Digit1': 'Demonic Rune', 's-Digit3': 'Major Mana Potion', 's-Digit4': 'Talisman of Ascendance', 's-Digit5': 'Serenity Field', 's-M3': 'Wild Growth' };
const BARS = G.DRUID.bars.map(([n, k]) => [SWAP[k] ?? n, k]);
for (const [i, n] of [[36, 'Major Mana Potion'], [37, 'Demonic Rune'], [38, 'Healing Potion'], [39, 'Major Healthstone'], [40, 'Greater Shadow Protection Potion'], [41, ''], [42, ''], [43, '']]) BARS[i] = [n, ''];
const WATCH = [['Swiftmend', 'Wild Growth', NS, 'Clearcasting', 'Innervate', 'Barkskin', 'Major Mana Potion', 'Demonic Rune', 'Talisman of Ascendance', 'Serenity Field'], []]; // no second row: it would lie over the raid frames

G.SPECS.resto = G.druidSpec({
  id: 'resto', idle: ["Nature's Grasp", 'Revive', 'Gift of the Wild', 'Hibernate', 'Travel Form', 'Aquatic Form', 'Growl', 'Challenging Roar', 'Thorns', 'Major Frenzy Potion', 'Juju Flurry'], spec: 'Restoration', role: 'healer', body: 'leather', near: 24, hp: HP, mana: MANA, gain: (P, t) => (P.buffs.Innervate ? (REGEN.spirit + G.serene(P, 7.2)) * 5 + REGEN.flat : G.regen({ ...REGEN, spirit: REGEN.spirit + G.serene(P, 7.2) })(P, t)), abilities: A, bars: BARS, big: ['Major Mana Potion', 'Talisman of Ascendance', 'Serenity Field'], pages: structuredClone(G.DRUID.pages), watch: WATCH, files: ['caster.js', 'healing.js', 'frames.js'], hots: HOTS,
  ready: (P) => [P.buffs.Clearcasting && ['The next spell is free', 'Clearcasting', '#7fd8ff', P.buffs.Clearcasting], P.buffs[NS] && ['The next heal is instant', NS, '#7df0c0', null]].filter(Boolean),
  meter: { get title() { return G.healMeter.title; }, get word() { return G.healMeter.word; }, mine: (g) => G.healMeter.mine(g), rows: (g) => G.healMeter.rows(g) },
  grade: { kit: new Set(['Innervate', NS, 'Barkskin']), gear: [], wounds: { faerie: 'Faerie Fire' }, detail: (x) => G.healerDetail(G.game, x), burst: (g) => G.healBurst(g) },
  hud: (g, h) => G.healFrames(g, h), view: (g, v) => leaves(g, v),
  sim(g, s) {
    const crit = (name) => (/Wrath|Starfire|Moonfire|Hurricane/.test(name) ? .15 : .1) + G.kitCrit(g.P), might = () => 1 + G.kitMight(g.P);
    // Omen of Clarity: twice a minute of casting, ten seconds apart at least; Wild Growth asks for luck once for each it lands on
    g.omen = (often) => { const P = g.P; if (g.fighting() && g.t >= P.omen && Math.random() < often) { P.omen = g.t + 10; g.buff('Clearcasting', 15); } };
    const l = G.druidSim(g, s, { talents: T, start: '', crit, might, wrap: (rules) => G.healing(g, s, { ...rules,
      reset(P) { g.lights = []; g.raising = -1; rules.reset(P); },
      why: (a, on) => (a.name !== NS ? rules.why(a, on) : g.P.buffs[NS] ? 'It is waiting for your next heal' : g.P.casting ? 'Another action is in progress' : ''),
      paid(a) { rules.paid(a); const P = g.P; if (P.buffs[NS] && SWIFT.has(a.name)) { delete P.buffs[NS]; P.cds[NS] = { from: g.t, to: g.t + A[NS].cd }; } },
      after(a) { if (HEALS.has(a.name)) g.omen(({ Regrowth: 2, 'Healing Touch': T.touch }[a.name] || 1.5) / 30); },
      healed(i, n, name, o) { if (n > 0 && (!o.tick || name === 'Bloom')) g.lights.push({ i, t: g.t, name, big: o.big || name === 'Swiftmend' }); },
      tick(t, dt) { rules.tick(t, dt); if (g.lights.length) g.lights = g.lights.filter((q) => t - q.t < 1.1); },
      running: (w) => ({ ...rules.running(w), [NS]: g.P.buffs[NS] }),
    }) });
    // Whom Rebirth brings back: the dead one the mouse is on, else tanks first, then healers. They come back with 2,200 health.
    const dead = (i) => i !== undefined && i !== g.me && g.H.dead(i);
    g.fallen = () => (dead(g.hovered) ? g.hovered : g.H.order.find(dead) ?? -1); g.raise = () => { const i = dead(g.raising) ? g.raising : g.fallen(), m = g.mates[i]; g.raising = -1; if (!m) return; m.dead = null; m.hurt = 0; g.hp[i] = Math.min(2200, g.H.max(i)); g.on[i] = {}; g.lights.push({ i, t: g.t, name: 'Rebirth', big: true }); };
    return l;
  },
});

// ---- what one sees in the room: leaves round whoever has a heal over time on them, in its color, and light where a heal lands ----
function leaves(g, { marks, glow }) {
  const { hash } = REPLAY, INK = Object.fromEntries(HOTS.map((q) => [q[0], q[2]])); return { draw(t, ctx) {
    const P = g.P, at = (i) => (i === g.me ? P : { ...ctx.p[i], y: G.ground(ctx.p[i].x, ctx.p[i].z) }), c = P.casting;
    if (c && !P.dead && !P.form) { const k = Math.min(1, (t - c.from) / (c.time || 1)); for (let i = 0; i < 9; i++) { const a = t * 5 + i * .7, r = 1.1 * (1 - k * .6); glow.put(P.x + Math.cos(P.f) * .8 + Math.cos(a) * r, P.y + 2.3 + Math.sin(a * 1.7) * .4, P.z - Math.sin(P.f) * .8 + Math.sin(a) * r, .5 + k * .5, i % 2 ? '#7be08b' : '#eaffd8', .8); } }
    for (const q of g.lights) { if (g.H.dead(q.i)) continue; const p = at(q.i), k = (t - q.t) / 1.1, e = 1 - k, ink = INK[q.name] || '#8affa0'; for (let i = 0; i < (q.big ? 18 : 10); i++) { const a = i * 2.4 + t * 2.5, r = .4 + k * (q.name === 'Bloom' ? 1.6 : .7) + .4 * hash(i); glow.put(p.x + Math.cos(a) * r, p.y + k * 3 + hash(i + 5) * 1.4, p.z + Math.sin(a) * r, (q.big ? .9 : .6) * e, i % 3 ? ink : '#ffffff', e); } marks.put(p.x, p.z, 1.4 + k, 1, ink, e * .8, e * .2); }
    g.on.forEach((l, i) => { if (g.H.dead(i)) return; let p = null; MINE.forEach((n, j) => { const q = l[n]; if (!q) return; p = p || at(i); const left = q.to - t, e = Math.min(1, left / 2); for (let k = 0; k < 4; k++) { const a = t * (1.6 + j * .5) + k * Math.PI / 2 + j * 2.1 + i, y = .5 + j * .9 + Math.sin(t * 1.3 + k * 2 + j) * .4; glow.put(p.x + Math.cos(a) * (1 + j * .12), p.y + y, p.z + Math.sin(a) * (1 + j * .12), .42, INK[n], .8 * e); } }); });
    const f = P.friend; if (f !== undefined && f !== g.me && !g.H.dead(f)) { const p = at(f); marks.put(p.x, p.z, 1.5, 1, '#6aff8a', .9, .12, 0, { y: p.y }); }
  } };
}
})(globalThis.GAME);
