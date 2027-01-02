// Umbrinoth: everything only he does (what a boss's file has to have is said in sonya.js). When he casts comes from the pull; whom it hits, his portals and all his demons are the game's own (g.spawn in sim.js).
// Out of the one log there is, a wipe at 87% (Dec 30), before a raider's resistances:
//   He has 2,257,202 health. Melee reach him from up to 13 yards, the tank stands 5 to 7 from his middle. White hits every 2 seconds: 5,954 before armor, 1,850 to 2,100 on a tank in plate, 3,300 to 4,900 on others; a third is dodged or parried. One tank, nobody swapped.
//   Infernal Slash: 1.5 seconds of casting at 0:11, 0:37, 0:59, 1:19 and 1:42. 10,048 Fire, not resisted, shared evenly by everybody in front of him, near or far (34 yards at 36 degrees off his nose was in, 50 degrees was not). It leaves a debuff of 20 seconds.
//   Rain of Chaos: at 0:30, 1:02 and 1:33, half a second of casting and then 464 Fire every half second to everybody wherever they stand, 12 or 13 times: some 4,400 after resistances. Nobody can dodge it.
//   Marks of the Legion: at 0:16, 0:57 and 1:41. Doom goes to whoever is closest to him; when it was dispelled (after 2.6 and 6.2 seconds) it did 2,363 to 2,539 Shadow to them. Fire comes up under them each second from the first on, 344 a second to whoever stands in it.
//   Chaos goes to somebody else, and where they are when it is dispelled an Infernal lands 0.4 seconds later. From 1.2 seconds on it burns everybody within 10 yards for 1,993 every 3 seconds, for the rest of the fight. It has 46,290 health there, but nobody hit one in the log and guides have it left alone, so here it can't be hit.
// Out of guides (Warcraft Tavern, Method, Conquest Capped, Umbral Market, warcraft.wiki.gg), as no log here has it:
//   Doom kills after 10 seconds, and going off it hurts all within 3 yards. The Slash's debuff: 50% more from the next one if taken alone, 5% if ten share it.
//   Nether Tear, 3 seconds of casting at 80, 60, 40 and 20% health. 80%: six Fel Imps after 10 seconds and six after 15, out of the north; Fel Blast 270 every 2 seconds. A dying one blinks to somebody and bursts 1.5 seconds later: 3,000 within 10 yards. It can be stunned out of that, or killed.
//   60%: an Enraged Felguard after 8 seconds, out of the east, dazed for 3. Leeching Strike 11,860 Physical. 40%: four Felhunters out of the west; each heals him and takes 15% off what he suffers until it is stunned. 20%: all of them at once, and he hits 15% faster.
//   Cave In at 15%: 4 seconds of casting, then everybody within 40 yards is stunned for 2 (his demons too: a guess, else whoever is being chased has had it). Berserk at 8:30: two and a half times as fast, and 500 more a hit.
// Out of two kills on Warcraft Logs (Dec 15 and after the big nerf): what it took to kill an imp (17,100 to 21,400), a Felguard (73,000 to 82,600) and a Felhunter of the third portal (28,500 to 40,300), of which the game has the low end; a Felhunter's bite, about 130 before armor; his portals at 80, 60, 40 and 20% and the Cave In at 15%.
// Guesses: the demons' speed, whom they go for, how much a Felhunter heals, how much group healing there is through the Rain, how wide the fire of Doom is (3 yards) and how long it burns (12 seconds),
//   what comes after the log's 1:44 (every 21, 31.6 and 41 seconds, as guides say), all places of the practice pull, and how much the teammates do (level.js). His last burst of fire after his death is left out: when a boss dies here, it is over.
// Before Blizzard's cuts (the pre-nerf twin): only his blows and his demons' were ever cut, by 25% on Dec 10 2026, before anybody got to him. So a third harder is worked out from Blizzard's notes. A kill of Dec 15 on Warcraft Logs has the same blows, spells, health and times as one from after the big cuts.
(function (G) {
'use strict';
const BLOW = 5954, HARD = 1 / .75;
const PI = Math.PI, TAU = PI * 2, ENC = 3488, HP = 2257202, HOME = [21.5, -16.6], WIDE = .7, LONG = 100, BURN = 10, FLAME = 3, STAY = 12, BURST = 10, ENRAGE = 510, YOU = .3; // YOU: how often what picks anybody picks the player
const HALL = { x0: -34.8, x1: 74.4, z0: -69.3, z1: 36.8 }, IMP = 'Fel Imp', GUARD = 'Enraged Felguard', HOUND = 'Felhunter', ROCK = 'Infernal', GATES = { north: [66, -16], east: [21, 29], west: [21, -61] };
// Where marked teammates take their Infernals: along the south wall, and a second row in front of it
const DUMPS = [-60, 28, -47, 15, -34, 2, -21, -9].map((z) => [-28, z]).concat([-58, 26, -42, 10, -26, -6].map((z) => [-17, z]));
const turnTo = (p, q) => Math.atan2(-(q.z - p.z), q.x - p.x), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

(G.BOSSES = G.BOSSES || {}).umbrinoth = {
  tank: { blows: { Umbrinoth: { every: 2, n: BLOW } }, heal: 1.6, magic: /Slash|Rain|Doom|Chaos|Flame|Hellfire|Fel Blast|Explosion|Cave/ },
  enc: ENC, id: 'umbrinoth', name: 'Umbrinoth', raid: 'Barrow Deeps', files: [], reach: 13, start: 9.5, dist: 25, dark: /^Mark of Doom$/,
  from: { Hellfire: ROCK, 'Fel Blast': IMP, 'Phase Explosion': IMP, 'Leeching Strike': GUARD, Bite: HOUND },
  colors: { 'Infernal Slash': '#ff6a2a', 'Rain of Chaos': '#8dff3a', 'Nether Tear': '#b45aff', 'Cave In': '#c99a5a' },
  // His own have no pictures on the site yet: these are the game's for like spells
  art: { 'Infernal Slash': 1295687, 'Rain of Chaos': 1295719, 'Mark of Doom': 1295704, 'Mark of Chaos': 1295767, 'Legion Flame': 134400, Hellfire: 11682, 'Fel Blast': 134400, 'Phase Explosion': 134400, 'Leeching Strike': 134400, Bite: 19633, 'Cave In': 134400 },
  live: /^(Infernal Slash|Mark of Doom|Mark of Chaos|Legion Flame|Hellfire|Fel Blast|Phase Explosion|Leeching Strike|Bite)$/, sure: /^(Infernal Slash|Fel Blast|Mark of Doom|Phase Explosion)$/, unseen: { tanks: 200, rest: 400 }, // for healers: aimed by the game itself (healing.js)
  ground: () => 0,

  // A pull nobody ever did. The tank has him look north, away from the raid, and brings him round to it for each Slash.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 575, R = REPLAY, { cl, ease, lerp } = R, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    // the log's own times, then his usual pace; he does one thing at a time, and leaves room for a portal between them
    const slashes = [12.7, 39, 60.9, 80.3, 103.4], rains = [30.7, 62.3, 93.8], marks = [16, 56.9, 100.7]; { let s = 124.4, r = 126.5, m = 142; while (s < LEN) { if (r <= s + 1) { rains.push(r); s = Math.max(s, r + 8); r += 31.6; } else { slashes.push(s); r = Math.max(r, s + 1.6); s += 21; } } for (; m < LEN; m += 41) { const q = slashes.find((x) => x > m - 1 && x < m + 6); marks.push(q ? q + 1.2 : m); } }
    const next = (l, t, a, b) => l.find((x) => t > x - a && t < x + b), C = { x: HOME[0], z: HOME[1] };
    // how far the tank has come round to the raid's side: 0 = north, PI = south
    const round = (t) => { const s = next(slashes, t, 5, 4), m = next(marks, t, 0, 16); const k = s === undefined ? 0 : ease((t - s + 4.6) / 2.6) * (1 - ease((t - s - .7) / 2.6)), a = m === undefined ? 0 : ease((t - m - .8) / 6) * (1 - ease((t - m - 9) / 6)) * 1.5; return a + ((slashes.indexOf(s) % 2 ? PI : -PI) - a) * k; };
    const rows = (at, f) => { const o = []; for (let t = -1; t <= LEN; t += .5) { const p = at(t); o.push([t, ...put(...p), f(t, p), 1]); } return o; };
    const spots = { 2: [PI - .55, 9.8], 3: [PI + .1, 10.4], 4: [PI + .6, 9.8], 5: [PI - .5, 21], 6: [PI + .5, 22], 7: [PI - .2, 27], 8: [PI + .25, 20], 9: [PI - .05, 23.5] };
    const raid = G.crew((i, role) => rows((t) => { const [a, r] = role === 'tank' ? [round(t) + i * .55, 6 + i * 2] : spots[i], run = 1 - ease((t + 1) / 4), x = C.x + Math.cos(a) * r, z = C.z - Math.sin(a) * r; return [lerp(x, x - 9, role === 'tank' ? 0 : run), lerp(z, z * .6 - 6, role === 'tank' ? 0 : run)]; }, (t, p) => turnTo({ x: p[0], z: p[1] }, C)));
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    const cast = (s, e, n) => casts.push([s, 'start', n, 0, null], [e, 'done', n, 0, null]); for (const t of slashes) cast(t - 1.5, t, 'Infernal Slash'); for (const t of rains) cast(t - .5, t, 'Rain of Chaos'); for (const t of marks) casts.push([t, 'done', 'Marks of the Legion', 0, null]); casts.sort((a, b) => a[0] - b[0]);
    for (let t = 1.4; t < LEN; t += 2) if (R.hash(t * 1.7) > .32) hurt.push([t, 0, 1000 + Math.round(1000 * R.hash(t)), 0, 0, 0]);
    // for a healer who plays: the others drink Fire Protection Potions, which is a guess, but with two healers, where guides bring three, it is what keeps the raid up
    for (const q of rains) for (let k = 0; k < 12; k++) G.CREW.forEach((_, i) => hurt.push([q + k * .5 + i * .02, i, Math.round(464 * .62 * (1 - Math.floor(1 + R.hash(q + k * 3 + i) * 3) / 10)), spell('Rain of Chaos'), 0, 0]));
    return { id: 'umbrinoth', name: 'Umbrinoth', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Umbrinoth', max: HP, from: 0, to: LEN, died: true, at: rows(() => HOME, (t) => round(t)) }], raid, spells: S, hits, heals: [], hurt: hurt.sort((a, b) => a[0] - b[0]), casts, summons: [], chase: [], press: [], power: [], auras: [] };
  },

  lap: (P, end) => ({ from: Math.max(5, end - 126), gap: 0 }), // about six Slashes, four Rains and three pairs of Marks come again
  health: (P) => P.units[0].max > 1e6 ? P.units[0].max : HP,
  prepare({ P, D, plan, again, all, done, start, LEN, MORE }) {
    if (G.boss.early) plan.hurt = plan.hurt.map((h) => { if (P.spells[h[3]] !== 'Melee') return h; const q = h.slice(); q[2] *= HARD; return q; }); // every pull there can be of him is from after that cut
    const add = (name, max, n) => Array.from({ length: n }, () => ({ name, max, live: true }));
    D.units = [{ ...P.units[0], to: LEN + MORE, died: false, at: again(P.units[0].at, true) }, ...add(IMP, 17000, 14), ...add(GUARD, 75000, 2), ...add(HOUND, 28500, 8), ...add(ROCK, 1, 16)]; D.auras = [];
    plan.hits = plan.hits.map((h) => { const q = h.slice(); q[7] = 0; return q; }); plan.pool[0] = this.health(P); // whom each hit goes to is for aims() to say
    const marked = P.auras.filter((a) => a[1] === 'Mark of Chaos' && a[0] >= 0);
    plan.slashes = done('Infernal Slash').filter((t, i, l) => !i || t - l[i - 1] > 1).map((t) => ({ s: Math.max(t - 1.6, start('Infernal Slash', t)), t })); plan.rains = done('Rain of Chaos').map((t) => ({ t, e: t + 6 }));
    plan.marks = done('Marks of the Legion').map((t) => { const a = marked.find((q) => Math.abs(q[2] - t) < .6); return { t, who: a ? a[0] : -1 }; });
    return /^(Infernal Slash|Marks? of .*|Nether Tear|Cave In|Infernal Call|Hellfire|Phase .*|Fel .*|Leeching Strike|Berserk|Might of the Legion)$/; // the Rain is always for everybody, so the replay's own draws it
  },

  sim(g, { wound, wrong, near, living, pos, tell, any }) {
    const hard = G.boss.early ? HARD : 1, R = REPLAY, { cl } = R, { F, plan, me } = g, { units, raid } = F, boss = units[0], of = (n) => units.filter((u) => u.live && u.name === n), imps = of(IMP), guards = of(GUARD), hounds = of(HOUND), rocks = of(ROCK), up = (l) => l.filter((u) => g.up(u)), fire = () => .7 + Math.random() * .2, luck = Math.random;
    for (const u of rocks) if (!u.whole) { u.whole = true; u.scale /= .6; } // `minor` draws them smaller, these are not
    const role = (i) => raid[i].role, tanks = () => living().filter((i) => role(i) === 'tank'), soft = () => living().filter((i) => role(i) !== 'tank'), curing = raid.some((r, i) => i !== me && /Druid|Mage/.test(r.cls)), cures = () => living().some((i) => i !== me && (curing ? /Druid|Mage/.test(raid[i].cls) : role(i) === 'healer')), frees = () => living().some((i) => i !== me && (/Priest|Paladin/.test(raid[i].cls) || role(i) === 'healer'));
    // Who has him: the first tank alive (g.holder, once there is one, knows better), else nobody
    const holder = () => { return g.tank ? g.holder(0) : tanks()[0]; };
    const reset = () => { g.slashes = plan.slashes.map((q) => ({ ...q })); g.rains = plan.rains.map((q) => ({ ...q, n: 0 })); g.marks = plan.marks.map((q) => ({ ...q })); g.flames = []; g.blasts = []; g.booms = []; g.tears = []; g.stage = 0; g.queue = []; g.spell = null; g.cave = null; g.loose = null; g.wild = false; g.dumped = 0; g.mine = {}; g.hunted = {}; for (const u of units) if (u.live) Object.assign(u, { who: undefined, last: false, boom: 0, stun: 0, dazed: 0, next: 0, shot: null, drains: false }); boss.acts.push(...g.slashes.map((q) => ({ act: 'slash', t: q.t })), ...g.marks.map((q) => ({ act: 'mark', t: q.t }))); boss.acts.sort((a, b) => a.t - b.t); };

    // What is done to a raider. For a healer it is real; else a teammate shows it, and can fall of it only where the log's mistakes are to be made at random (wrong() in sim.js).
    const hit = (i, n, by, big) => { if (i === me) return wound(n, by, big); if (g.H) return g.H.hurt(i, n, by); const m = g.mates[i]; if (m.dead) return; tell({ mate: i, n: Math.round(n), name: by, big: true }); m.hurt = Math.min(g.flawless ? .55 : .8, m.hurt + n / raid[i].max * .7); };
    const slay = (i, by) => { if (i === me) return wound(1e6, by, true); if (g.H) return g.H.hurt(i, 1e6, by); const m = g.mates[i]; if (!m.dead) { m.dead = { t: g.t, kept: true }; tell({ mate: i, word: 'Dead', name: by, big: true }); } };
    const cone = () => { const b = g.boss; return living().filter((i) => off(turnTo(b, pos(i)), b.f) < WIDE && dist(pos(i), b) < LONG); };

    // ---- his casts ----
    const busyAt = (a, b) => g.slashes.some((q) => q.s < b && q.t > a) || g.rains.some((q) => q.t - .6 < b && q.e > a);
    function casts(t) {
      for (const q of g.slashes) {
        if (!q.set && t >= q.s) { q.set = true; q.hold = holder(); g.asked('Infernal Slash', { to: q.t + .05, by: [], ok: () => (q.who ? q.who.includes(me) : null) }); }
        if (!q.hit && t >= q.t) { q.hit = true; const b = g.boss; let l = cone(); if (!l.length) { const h = holder(); l = h === undefined ? [] : [h]; } Object.assign(q, { who: l, x: b.x, z: b.z, f: b.f }); g.shake = { at: g.now, k: 1.2 };
          for (const i of l) { const more = g.hunted[i] && g.hunted[i].to > t ? g.hunted[i].k : 0; g.hunted[i] = { to: t + 20, k: .5 / l.length }; if (i === me && !g.P.dead) g.P.ills['Infernal Slash'] = { from: t, to: t + 20, art: 1295687 }; hit(i, 10048 / l.length * (1 + more), 'Infernal Slash', true); } }
      }
      for (const q of g.rains) { if (q.n < 12 && t >= q.t + q.n * .5) { q.n++; wound(464 * fire(), 'Rain of Chaos'); if (!g.H) for (const i of living()) if (i !== me) { const m = g.mates[i]; m.hurt = Math.min(.6, m.hurt + 330 / raid[i].max); } } if (t >= q.t && t < q.e) g.P.ills['Rain of Chaos'] = { from: q.t, to: q.e, art: 1295719 }; }
      for (const q of g.marks) mark(q, t);
      // The portals and the Cave In come by his health, in the next gap between the others
      const k = g.life(boss); if (g.stage < 4 && k <= [.8, .6, .4, .2][g.stage]) { g.queue.push({ name: 'Nether Tear', len: 3, n: g.stage++ }); if (g.stage === 4) tell({ u: 0, word: 'Might of the Legion', name: '' }); } if (!g.cave && k <= .15) { g.cave = true; g.queue.push({ name: 'Cave In', len: 4 }); }
      const w = g.queue[0]; if (!g.spell && w) { w.since = w.since ?? t; if (!busyAt(t - .3, t + w.len + .2) || t > w.since + 14) { g.queue.shift(); g.spell = { ...w, from: t, to: t + w.len }; boss.acts.push({ act: 'rain', t, to: t + w.len }); if (w.name === 'Nether Tear') for (const side of w.n === 3 ? ['north', 'east', 'west'] : [['north'], ['east'], ['west']][w.n]) g.tears.push({ side, t: t + w.len, x: GATES[side][0], z: GATES[side][1], due: side === 'north' ? [[10, 6], [15, 6]] : side === 'east' ? [[8, 1]] : [[8, 4]] }); } }
      const a = g.spell; if (a && t >= a.to) { g.spell = null; if (a.name === 'Cave In') cave(t); }
      for (const q of g.tears) while (q.due.length && t >= q.t + q.due[0][0]) { const [, n] = q.due.shift(); for (let i = 0; i < n; i++) enter(q, i); }
      if (!g.wild && t >= ENRAGE) { g.wild = true; tell({ u: 0, word: 'Berserk', name: '' }); g.shake = { at: g.now, k: 1 }; }
    }
    function cave(t) { g.booms.push({ t, x: g.boss.x, z: g.boss.z, cave: true }); g.shake = { at: g.now, k: 1.6 }; for (const i of living()) { if (dist(pos(i), g.boss) > 40) continue; if (i === me) { g.P.held = { to: t + 2, why: "You can't do that while stunned", y: 0 }; g.P.ills['Cave In'] = { from: t, to: t + 2, art: 134400 }; tell({ me: true, word: 'Stunned', name: 'Cave In', big: true }); } else g.mates[i].root = t + 2; } for (const u of [...up(guards), ...up(hounds)]) daze(u, 2.5); }

    // ---- Marks of the Legion ----
    function mark(q, t) {
      if (!q.set && t >= q.t) { q.set = true; const l = living(), b = g.boss; if (!l.length) { q.over = q.gone = true; return; }
        q.doom = l.reduce((a, i) => (dist(pos(i), b) < dist(pos(a), b) ? i : a)); q.flame = t + 1.05; q.cured = t + (g.flawless ? 2.2 + luck() * 1.2 : 2.4 + luck() * 3.8);
        if (q.doom === me) { g.P.ills['Mark of Doom'] = { from: t, to: t + 10, art: 1295704, long: 10 }; tell({ me: true, word: 'Mark of Doom', name: '', big: true }); g.asked('Mark of Doom', { to: t + 10.1, by: ['Legion Flame'], ok: () => (q.burst ? q.burst < 2 : null) }); } else if (near(g.P, pos(q.doom), 6)) g.asked('Mark of Doom', { to: q.cured + .05 });
        const rest = g.targets().filter((i) => i !== q.doom && role(i) !== 'tank'), own = !g.random && q.who >= 0; q.who = own && rest.includes(q.who) ? q.who : rest.includes(me) && !g.P.stealth && luck() < YOU ? me : any(rest.filter((i) => i !== me).length ? rest.filter((i) => i !== me) : rest);
        if (q.who === undefined) q.gone = true;
        else if (q.who === me) { g.P.ills['Mark of Chaos'] = { from: t, to: t + 10, art: 1295767, long: 10, magic: 1 }; tell({ me: true, word: 'Mark of Chaos', name: '', big: true }); g.asked('Mark of Chaos', { to: t + 16, by: ['Hellfire'], ok: () => (q.at ? dist(q.at, g.boss) > 33 : null) }); }
        else { const [x, z] = DUMPS[g.dumped++ % DUMPS.length]; q.dump = { x, z }; g.mates[q.who].lure = { q: q.dump, to: t + 10.2 }; if (g.H) g.H.aura(q.who, 'Mark of Chaos', 10.3, { art: 1295767, bad: 1, magic: 1 }); } }
      if (!q.set) return;
      if (!q.over) {
        const p = pos(q.doom), dead = !living().includes(q.doom); while (!dead && t >= q.flame) { g.flames.push({ x: p.x, z: p.z, t: q.flame, e: q.flame + STAY, own: q.doom }); q.flame += 1; }
        if (dead) { q.over = true; if (q.doom === me) delete g.P.ills['Mark of Doom']; } else if (t >= q.t + 10) { q.over = true; slay(q.doom, 'Mark of Doom'); }
        else if (t >= q.cured && cures()) { q.over = true; if (q.doom === me) delete g.P.ills['Mark of Doom']; const l = living().filter((i) => i === q.doom || near(pos(i), p, 3)); q.burst = l.length; g.booms.push({ t, x: p.x, z: p.z, doom: true }); for (const i of l) hit(i, 2450 * (.63 + luck() * .27), 'Mark of Doom', true); }
      }
      if (!q.gone) {
        const p = pos(q.who), mine = q.who === me, dead = !living().includes(q.who), held = mine ? g.P.ills['Mark of Chaos'] : !g.H || g.on[q.who]['Mark of Chaos'], far = mine ? dist(p, g.boss) > 41 && t > q.t + 1.2 : dist(p, q.dump) < 2; // the healers wait with it until whoever has it is out of the way
        if (dead || t >= q.t + 10 || !held || far && frees()) { q.gone = true; q.at = { x: p.x, z: p.z }; q.lands = t + .42; if (mine) delete g.P.ills['Mark of Chaos']; else { g.mates[q.who].lure = { q: { x: p.x + 21, z: p.z + (g.boss.z - p.z) * .3 }, to: t + 2.8 }; if (g.H && !dead) g.H.off(q.who, 'Mark of Chaos'); } }
      }
      if (q.lands && t >= q.lands) { q.lands = 0; const u = rocks.find((r) => r.from > 1e8); if (u) { g.spawn(u, { x: q.at.x, z: q.at.z, f: luck() * TAU }); u.from = t + .82; u.acts = [{ act: 'land', t: u.from }, { act: 'flare', t: u.from + .5 }]; u.next = u.from + 3.4; g.shake = { at: g.now + .82, k: .8 }; } }
    }
    function fires(t) {
      const P = g.P; g.flames = g.flames.filter((q) => t < q.e); if (!P.air && t >= (g.mine.flame || 0) && g.flames.some((q) => near(P, q, FLAME))) { g.mine.flame = t + 1; P.ills['Legion Flame'] = { from: t, to: t + 1, art: 134400, bare: true }; wound(344 * fire(), 'Legion Flame'); }
      if (g.H && t >= (g.mine.flames || 0)) { g.mine.flames = t + 1; for (const i of living()) if (i !== me && g.flames.some((q) => near(pos(i), q, FLAME))) g.H.hurt(i, 344 * fire(), 'Legion Flame'); }
      for (const u of rocks) if (g.up(u) && t >= u.next) { u.next += 3; for (const i of living()) if (near(pos(i), u.spot, BURN)) { if (i === me) wound(1993 * fire(), 'Hellfire', true); else hit(i, 1993 * fire(), 'Hellfire'); } }
    }

    // ---- his demons ----
    function enter(q, i) {
      const l = q.side === 'north' ? imps : q.side === 'east' ? guards : hounds, u = l.find((w) => !g.up(w) && (w.from > 1e8 || g.t > w.dies + 1.7)); if (!u) return; const a = luck() * TAU, r = l === guards ? 0 : 1.5 + luck() * 3, [x, z] = keep(q.x + Math.cos(a) * r, q.z + Math.sin(a) * r, 1), t = g.t; g.spawn(u, { x, z, f: turnTo({ x, z }, g.boss) });
      Object.assign(u, { who: undefined, last: false, boom: 0, stun: 0, dazed: 0, shot: null, drains: false, since: t, mad: 0, hits: 0, next: t + 1.5 + luck() });
      if (l === guards) { daze(u, 3); const s = g.targets().filter((k) => role(k) !== 'tank'), mine = s.includes(me) && !g.P.stealth && luck() < YOU, far = s.filter((k) => k !== me && role(k) === 'ranged'), others = s.filter((k) => k !== me); u.who = mine || !others.length ? me : any(far.length ? far : others); if (g.mates[u.who]) g.mates[u.who].ring = 0; if (u.who === me) after(u); }
      else if (l === hounds) { u.drains = true; u.next = t + 3; u.freed = t + (g.flawless ? 4 + i * .3 : 5 + luck() * 6); u.acts.push({ act: 'drain', t: t + .5, to: t + 60, w: [-.1, 60] }); }
      else { const s = g.targets(); u.who = s.includes(me) && !g.P.stealth && luck() < YOU ? me : any(s); }
    }
    const after = (u) => { u.since = g.t; tell({ me: true, word: 'It is after you', name: GUARD, big: true }); g.asked(GUARD, { to: g.t + 12, one: true, by: ['Leeching Strike'] }); };
    const daze = (u, len) => { u.stun = Math.max(u.stun || 0, g.t + len); if (REPLAY.models[u.model].acts.dazed) /* the felhunters have none, and nothing can be drawn with one a model lacks */ u.acts.push({ act: 'dazed', t: g.t, to: g.t + len, w: [-.1, len + .1] }); };
    // What a stun does to them; bosses are immune, these aren't. Each one after the first holds half as long, and the fourth not at all.
    const STUNS = { 'Kidney Shot': 5, 'Cheap Shot': 4, Gouge: 4, Blind: 8, Sap: 0, 'Concussion Blow': 5, 'Freezing Trap': 6, 'Hammer of Justice': 5, Bash: 4, Pounce: 3, 'Intimidating Shout': 6, 'Psychic Scream': 6 };
    function stun(w, name) {
      if (!w.live || w.name === ROCK || !g.up(w)) return false; const cut = /^(Kick|Pummel|Shield Bash|Counterspell|Feral Charge|Silence)$/.test(name), len = STUNS[name] || 0; if (!cut && !len) return false; if (w.name === HOUND && !w.drains && cut) return false; if (w.name === GUARD && cut) return false;
      if (w.boom && !w.cut) { w.cut = true; w.boom = 0; } w.shot = null; w.acts = w.acts.filter((a) => a.act !== 'cast'); if (w.drains) loosen(w); const n = len * [1, .5, .25, 0][Math.min(3, w.dazed++)]; if (n) daze(w, n); else if (cut) w.next = g.t + 4; tell({ u: w.i, word: n ? 'Stunned' : 'Interrupted', name, mine: true }); return true;
    }
    const loosen = (u) => { u.drains = false; u.acts = u.acts.filter((a) => a.act !== 'drain'); u.next = g.t + 1.5; };
    // An imp whose health is gone blinks to somebody, with next to nothing left, and bursts there
    function fell(u, t) {
      if (u.name !== IMP || u.last || g.over) return; const x0 = u.spot.x, z0 = u.spot.z, l = g.targets(BURST + 6); if (!l.length) return; const i = l.includes(me) && luck() < YOU ? me : any(l), a = luck() * TAU, r = 2 + luck() * 4, p = pos(i), [x, z] = keep(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 1); g.booms.push({ t, x: x0, z: z0, blink: true });
      g.spawn(u, { x, z, f: luck() * TAU }); g.dealt[u.i] = plan.pool[u.i] * .94; Object.assign(u, { last: true, cut: false, boom: t + 1.7, shot: null, who: i }); u.acts = [{ act: 'burst', t, to: t + 1.7, w: [-.1, 1.9] }]; u.bad = g.flawless ? [] : soft().filter((k) => k !== me && near(pos(k), u.spot, BURST)).filter(() => luck() < g.often(.12)); if (near(g.P, u.spot, BURST)) g.asked('Phase Explosion', { to: t + 1.75 });
    }
    const walk = (u, p, v, stop) => { const s = u.spot, d = dist(p, s), dt = g.dt || 0; s.v = 0; if (d > stop) { const k = Math.min(1, v * dt / d); [s.x, s.z] = keep(s.x + (p.x - s.x) * k, s.z + (p.z - s.z) * k, 0); s.v = v; s.d += v * dt; } s.f = R.turn(s.f, turnTo(s, p), Math.min(1, dt * 8)); return d; };
    function demons(t) {
      const l = living(), h = holder(), T = tanks(), spare = T.find((i) => i !== h && i !== me) ?? h; /* a second tank takes the demons */ if (!l.length) return; const lost = (u) => u.who === undefined || !l.includes(u.who) || u.who === me && g.P.stealth;
      const bite = (u, n, by, act = 'hit') => { u.acts.push({ act, t }); if (u.acts.length > 14) u.acts.splice(0, 5); const heavy = role(u.who) === 'tank'; if (u.who === me) wound(n * (.9 + luck() * .2) * (heavy && !g.tank ? .38 : .7), by, true); else if (g.H) g.H.hurt(u.who, n * (heavy ? .38 : .7), by); else if (n > 5000 && !heavy) wrong(u.who, n * .7 / raid[u.who].max, by); };
      up(imps).forEach((u, n) => {
        if (u.last) { u.spot.v = 0; if (u.boom && t >= u.boom) { u.boom = 0; g.booms.push({ t, x: u.spot.x, z: u.spot.z, imp: true }); if (near(g.P, u.spot, BURST)) wound(3000 * fire(), 'Phase Explosion', true); for (const i of u.bad) if (g.H) g.H.hurt(i, 3000 * fire(), 'Phase Explosion'); else wrong(i, .4, 'Phase Explosion'); u.dies = 1e9; g.slay(u, t); } else if (u.cut && t > u.stun + 6) g.slay(u, t); return; }
        if (u.stun > t) { u.spot.v = 0; return; } if (lost(u) || T.length && role(u.who) !== 'tank' && t > u.since + 6 + n % 4) { u.who = T.length ? (n % 3 ? spare : any(T)) : any(l); u.since = t; }
        const a = n * 2.4, p = pos(u.who), d = walk(u, { x: p.x + Math.cos(a) * 3, z: p.z + Math.sin(a) * 3 }, 6.5, u.shot ? 99 : role(u.who) === 'tank' ? 2 : 12);
        if (u.shot && t >= u.shot) { u.shot = null; u.next = t + 1.6 + luck() * 2; const k = u.who; g.blasts.push({ u: u.i, who: k, t, x: u.spot.x, z: u.spot.z, to: t + Math.max(.15, d / 24) }); } else if (!u.shot && t >= u.next && d < 26) { u.shot = t + 2; u.acts.push({ act: 'cast', t, to: t + 2, w: [-.1, 2.4] }); if (u.acts.length > 10) u.acts.splice(0, 4); }
      });
      for (const q of g.blasts) if (!q.hit && t >= q.to) { q.hit = true; if (q.who === me) wound(270 * fire(), 'Fel Blast'); else if (g.H) g.H.hurt(q.who, 270 * fire(), 'Fel Blast'); } g.blasts = g.blasts.filter((q) => t < q.to + .3);
      for (const u of up(guards)) {
        if (lost(u)) { const s = soft().filter((i) => i !== me || !g.P.stealth); u.who = s.length ? s.sort((a, b) => dist(pos(a), u.spot) - dist(pos(b), u.spot))[0] : any(l); if (u.who === me) after(u); } if (u.stun > t) { u.spot.v = 0; continue; }
        const d = walk(u, pos(u.who), 5.6, 3); if (d < 4.6 && t >= u.next) { u.next = t + 2; u.hits++; bite(u, 11860, 'Leeching Strike'); g.dealt[u.i] = Math.max(0, g.dealt[u.i] - 4000); } else if (d >= 4.6) u.next = Math.max(u.next, t + .5); // it has to come up to somebody before it swings
        // whoever it is after runs a wide ring round the raid, north of it
        if (u.who !== me && role(u.who) !== 'tank') { const m = g.mates[u.who], b = g.boss, a = turnTo(b, m); if (d < 17) { const at = (k) => ({ x: b.x + Math.cos(a + k * .5) * 27, z: b.z - Math.sin(a + k * .5) * 27 }); if (!m.ring || Math.cos(a) > -.25 && Math.cos(a + m.ring * .5) < -.25) m.ring = !m.ring ? (dist(at(1), u.spot) > dist(at(-1), u.spot) ? 1 : -1) : -m.ring; const w = a + m.ring * .5; const [x, z] = keep(b.x + Math.cos(w) * 27, b.z - Math.sin(w) * 27, 3); m.lure = { q: { x, z }, to: t + .3 }; } }
      }
      up(hounds).forEach((u, n) => {
        if (u.drains) { u.spot.v = 0; u.spot.f = turnTo(u.spot, g.boss); if (t >= u.next) { u.next = t + 3; g.dealt[0] = Math.max(0, g.dealt[0] - 6000); tell({ u: 0, n: 6000, heal: true, name: 'Fel Infusion' }); } if (t >= u.freed) { loosen(u); daze(u, 2.5); } return; }
        if (u.stun > t) { u.spot.v = 0; return; } if (lost(u) || spare !== undefined && u.who !== spare && t > u.since + 4) { u.who = spare ?? any(l); u.since = t; } const p = pos(u.who), a = n * 1.7, d = walk(u, { x: p.x + Math.cos(a) * 2, z: p.z + Math.sin(a) * 2 }, 7.5, 1); if (d < 4 && t >= u.next) { u.next = t + 2; bite(u, 130, 'Bite'); }
      });
    }
    // Whoever hits a Felguard much harder than the rest has it come for them
    g.hears.push((kind, o) => { if (kind !== 'hit') return; const u = units[o.u]; if (!u || !u.live || u.who === me) return; u.mad = (u.mad || 0) + o.n; if (u.name === GUARD && u.mad > 11000) { u.who = me; u.mad = 0; after(u); } if (u.name === HOUND && u.drains && u.mad > 5000) { loosen(u); u.mad = 0; } });

    // ---- without a tank, or gone berserk ----
    function rage(t) {
      const dt = g.dt || 0, h = holder(); if (h !== undefined) { g.loose = null; if (g.wild && h !== me && t >= (g.mine.wild || 0)) { g.mine.wild = t + .8; boss.acts.push({ act: Math.floor(t) % 2 ? 'swipeL' : 'swipeR', t }); if (g.H) g.H.hurt(h, 2600 * hard, 'Melee'); else { const m = g.mates[h]; tell({ mate: h, n: Math.round(2600 * hard), name: 'Melee', big: true }); m.hurt += .13 * hard; if (m.hurt >= 1) slay(h, 'Melee'); } } return; }
      const l = living().filter((i) => i !== me || !g.P.stealth); if (!l.length) return; const b = g.loose || (g.loose = { x: g.boss.x, z: g.boss.z, f: g.boss.f, d: 0, v: 0, next: t + 1.2 }), who = l.reduce((m, i) => (dist(pos(i), b) < dist(pos(m), b) ? i : m)), p = pos(who), d = dist(p, b); b.v = 0; if (g.spell || busyAt(t, t + .01) && !g.rains.some((q) => t > q.t && t < q.e)) return;
      if (d > 8) { const k = Math.min(1, 8 * dt / d); [b.x, b.z] = keep(b.x + (p.x - b.x) * k, b.z + (p.z - b.z) * k, 6); b.v = 8; b.d += 8 * dt; } b.f = R.turn(b.f, turnTo(b, p), Math.min(1, dt * 8));
      if (d < 12 && t >= b.next) { b.next = t + (g.wild ? .8 : g.stage > 3 ? 1.7 : 2); boss.acts.push({ act: luck() < .5 ? 'swipeL' : 'swipeR', t }); const n = (3400 + luck() * 1500) * hard; if (who === me) wound(n, 'Melee', true); else if (g.H) g.H.hurt(who, n, 'Melee'); else { const m = g.mates[who]; tell({ mate: who, n: Math.round(n), name: 'Melee', big: true }); m.hurt += n / raid[who].max; if (m.hurt >= 1) slay(who, 'Melee'); } }
    }
    // He looks at whoever has him, and so the Slash goes to where they are
    function where(t, p) { if (g.tank) return p; const l = g.loose; if (l) return Object.assign(p, { x: l.x, z: l.z, f: l.f, v: l.v, d: l.d }); const h = g.mates && holder(); if (h !== undefined && dist(pos(h), p) > 1) p.f = turnTo(p, pos(h)); return p; }

    // ---- the others ----
    const shooter = (i) => role(i) === 'ranged' || role(i) === 'healer', clear = (p) => !up(rocks).some((u) => near(p, u.spot, BURN + 1.5)) && !up(imps).some((u) => u.last && u.boom && near(p, u.spot, BURST + 1.5));
    const pick = (l, i) => l.reduce((a, u) => (!a || dist(u.spot, pos(i)) < dist(a.spot, pos(i)) ? u : a), null);
    function aims(i, w, t) {
      if (role(i) === 'healer') return 0; const end = g.stage > 3, tank = role(i) === 'tank', part = (n) => i % 3 < n, dogs = up(hounds).filter((u) => t > u.from + 1), big = up(guards).filter((u) => t > u.from + 1), small = up(imps).filter((u) => !u.last && t > u.from + 1.5 || u.cut), near2 = (u) => u && (shooter(i) || dist(u.spot, pos(i)) < 8);
      if (tank) { const u = pick([...small, ...dogs.filter((q) => !q.drains)], i); return u && near2(u) && i !== holder() ? u.i : 0; }
      for (const [l, n] of [[end ? dogs.filter((u) => u.drains) : dogs, end ? 2 : 3], [big, end ? 1 : 3], [small, end ? 1 : 2]] /* in both kills two thirds of what they did from the last portals on went into him */) if (l.length && part(n)) { const u = pick(l, i); if (near2(u)) return u.i; } return 0;
    }
    // Melee walk to what they are to hit, unless it is hot there
    function chase(t) { for (const m of g.mates) { if (m.i === me || m.dead || role(m.i) !== 'melee' || m.lure || g.marks.some((q) => q.set && !q.gone && q.who === m.i)) continue; const end = g.stage > 3, l = [...(m.i % 3 < (end ? 2 : 3) ? up(hounds).filter((u) => !end || u.drains) : []), ...(m.i % 3 < (end ? 1 : 3) ? up(guards) : []), ...(m.i % 3 < (end ? 1 : 2) ? up(imps).filter((u) => !u.last) : [])].filter((u) => t > u.from + 1), u = pick(l, m.i); if (!u || dist(m, u.spot) < 4 || dist(m, u.spot) > 45 || !clear(m) || !clear(u.spot)) continue; if (u.name === IMP && dist(m, u.spot) > 20) continue; if (g.slashes.some((q) => t > q.s - 2 && t < q.t + .2)) continue; const d = dist(m, u.spot); m.lure = { q: { x: u.spot.x + (m.x - u.spot.x) / d * 3, z: u.spot.z + (m.z - u.spot.z) / d * 3 }, to: t + .15 }; } }
    function dangers(t) { const l = []; for (const u of up(rocks).concat(rocks.filter((r) => r.from < 1e8 && t < r.from))) l.push({ q: u.spot, r: BURN + 1.2, bad: [], anyhow: true }); for (const u of up(imps)) if (u.last && u.boom) l.push({ q: u.spot, r: BURST + 1.2, bad: u.bad, slip: false, anyhow: true, dare: { key: u.boom, at: u.boom, n: 3000, by: 'Phase Explosion', r: BURST } }); for (const q of g.flames) if (t > q.t + .4) l.push({ q, r: FLAME + .7, bad: [], anyhow: true, cross: true, dare: { soak: 344 } }); return l; }
    function keep(x, z, m) { const e = 2.6 + m; return [cl(x, HALL.x0 + e, HALL.x1 - e), cl(z, HALL.z0 + e, HALL.z1 - e)]; }
    function tick(t) { if (t < 0) return; casts(t); fires(t); demons(t); chase(t); rage(t); g.booms = g.booms.filter((q) => t < q.t + 2.2); }
    return { reset, where, tick, keep, fast: () => (g.wild ? 2.5 : g.stage > 3 ? 1.15 : 1), grab: (u) => { if (u.i && u.name !== ROCK) { u.who = me; u.since = g.t; } }, fell, aims, stun, dangers, drag: () => null, away: () => false, up: () => false, minor: (u) => u.name === ROCK, takes: (u) => (u ? 1 : Math.pow(.85, up(hounds).filter((q) => q.drains).length)), size: (u) => (u.name === GUARD ? 6 : u.i ? 5 : 13), immune: () => false,
      won: () => { g.flames = []; g.blasts = []; g.booms = []; g.tears = []; g.queue = []; g.spell = null; for (const q of g.marks) q.gone = q.over = true; }, edge: (x, z) => { const a = x < HALL.x0 + 9 ? -1 : x > HALL.x1 - 9 ? 1 : 0, b = z < HALL.z0 + 9 ? -1 : z > HALL.z1 - 9 ? 1 : 0, n = Math.hypot(a, b); return n ? [a / n, b / n] : null; },
      lit: () => new Set(g.marks.filter((q) => q.set && !q.gone).map((q) => q.who)), ill: (i, t) => { if (i === me) return []; const l = []; for (const q of g.marks) { if (q.set && !q.over && q.doom === i) l.push(1295704); if (q.set && !q.gone && q.who === i && !g.H) l.push(1295767); } if (g.hunted[i] && g.hunted[i].to > t) l.push(1295687); return l; },
      casts: () => [...g.slashes.filter((q) => q.set).map((q) => ({ name: 'Infernal Slash', from: q.s, to: q.t })), ...(g.spell ? [g.spell] : [])] };
  },

  // The Slash, both Marks, the Infernals' fire, the portals and what the demons do. The Rain, the embers and an Infernal's fall are drawn by the replay's own fight.js.
  view(g, { scene, marks, glow, dust, units }) {
    const T = THREE, { cl, ease, lerp, hash } = REPLAY, FEL = '#7dff2a', FEL2 = '#d8ff7a';
    // In a replay whatever is between the camera and the fight sinks away. Here the walls stand, and the camera keeps inside them.
    scene.traverse((m) => { if (m.isMesh && Object.hasOwn(m, 'onBeforeRender') && !m.calm) { const f = m.onBeforeRender, spot = { position: new T.Vector3(20, 0, -16) }; m.onBeforeRender = (r, s, eye) => { spot.matrixWorldInverse = eye.matrixWorldInverse; f(r, s, spot); }; } });
    // the portals: a tall hole in the air with something turning in it
    const holes = [0, 1, 2].map(() => { const m = new T.Mesh(new T.PlaneGeometry(11, 15), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 p;uniform float t,k;void main(){float r=length(p)/max(k,.01),a=atan(p.y,p.x),w=.5+.5*sin(a*3.+r*9.-t*4.),v=.5+.5*sin(a*5.-r*14.+t*6.);vec3 c=mix(vec3(.03,.06,.02),vec3(.3,.95,.12),w*v*.8*r);c+=vec3(.75,1.,.35)*smoothstep(.12,0.,abs(r-.86+.05*sin(a*7.+t*5.)))*1.4;float o=smoothstep(1.,.9,r);if(o<.01)discard;gl_FragColor=vec4(c,o*.96);}' })); m.visible = false; m.renderOrder = 3; scene.add(m); return m; });
    const stones = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshStandardMaterial({ color: '#5b5a4c', roughness: 1, flatShading: true }), 60); stones.castShadow = true; stones.frustumCulled = false; scene.add(stones); const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(), nothing = new T.Matrix4().makeScale(0, 0, 0);
    function draw(t, ctx) {
      const b = ctx.u[0]; let used = 0; const stone = (x, y, z, r, turn) => { if (used < 60) stones.setMatrixAt(used++, m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(turn, turn * 1.3, 0)), s3.setScalar(r))); };
      const FAR = 60, wide = WIDE * 2;
      for (const q of g.slashes) { if (!q.set) continue; const s = t - q.t, u = (t - q.s) / (q.t - q.s), o = q.hit ? q : b, cx = Math.cos(o.f), cz = -Math.sin(o.f), inside = (x, z) => x > HALL.x0 + 1 && x < HALL.x1 - 1 && z > HALL.z0 + 1 && z < HALL.z1 - 1;
        if (u > 0 && u < 1) { marks.put(o.x, o.z, FAR, 5, '#ff5a2a', ease(u * 6) * .9, u, t, { face: o.f, wide }); for (let i = 0; i < 80; i++) { const v = (t * 1.8 + hash(i)) % 1, a = hash(i + .3) * TAU, r = 7 * (1 - v); glow.put(o.x + cx * 1.5 + Math.cos(a) * r, 19 + Math.sin(a * 2) * r * .5, o.z + cz * 1.5 + Math.sin(a) * r, .9, i % 3 ? FEL : '#ffb03a', v * u); } glow.put(o.x + cx, 20, o.z + cz, 9 * u, FEL, .55 * u); }
        if (s >= 0 && s < 2.4) { if (s < 1) { marks.real(o.x, o.z, FAR, 5, '#ffa04a', .9 * (1 - s), 1, t, { face: o.f, wide }); marks.put(o.x + cx * 7, o.z + cz * 7, 14, 4, '#eaffb0', 1.3 * (1 - s), ease(s * 1.6)); glow.put(o.x + cx * 8, 2, o.z + cz * 8, 22 * (1 - s), FEL, .8 * (1 - s)); }
          for (let i = 0; i < 380; i++) { const a = o.f + (hash(i) - .5) * wide, r = 4 + Math.sqrt(hash(i + .3)) * 44, lag = s - r / 48 * .6; if (lag < 0) continue; const life = lag / (.5 + hash(i + .5) * 1.1); if (life > 1) continue; const x = o.x + Math.cos(a) * r, z = o.z - Math.sin(a) * r; if (inside(x, z)) glow.put(x, .3 + life * (3 + hash(i + .7) * 5), z, (2.4 - life * 1.3) * (.7 + hash(i + .8) * .6), i % 4 ? i % 2 ? FEL : '#3fc814' : '#fff0a0', (1 - life) * .85); }
          for (let i = 0; i < 14; i++) { const a = o.f + (hash(i + q.t) - .5) * wide * .9, r = 6 + hash(i + .2) * 24, w = s - r / 48 * .5; if (w < 0 || w > 1.8) continue; stone(o.x + Math.cos(a) * (r + w * 2), Math.max(.2, (5 + hash(i + .6) * 8) * w - 12 * w * w), o.z - Math.sin(a) * (r + w * 2), Math.max(.01, (.35 + hash(i + .8) * .55) * (1 - ease((w - 1.1) / .7))), w * 7 + i); } } }
      for (const q of g.marks) { if (!q.set) continue; const s = t - q.t; if (s < .5) for (const [i, col] of [[q.doom, '#ff5a3a'], [q.who, FEL]]) { const p = ctx.p[i]; if (!p) continue; for (let j = 0; j < 10; j++) { const w = s / .5 - j * .04; if (w > 0) glow.put(lerp(b.x + Math.cos(b.f) * 5, p.x, w), lerp(12, 3.5, w), lerp(b.z - Math.sin(b.f) * 5, p.z, w), 2.6 - j * .2, j ? col : '#ffffff', 1 - j * .09); } }
        if (!q.over) { const p = ctx.p[q.doom], u = s / 10, y = 6 + Math.sin(t * 5) * .3; glow.put(p.x, y, p.z, 2.4 + u * 2, '#ff4a2a', .9); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * 3; glow.put(p.x + Math.cos(a) * 1.7, y + Math.sin(a * 3) * .3, p.z + Math.sin(a) * 1.7, .6, '#ff7a3a', .9); } marks.put(p.x, p.z, 3, 3, '#ff4a2a', .8); }
        if (!q.gone) { const p = ctx.p[q.who]; marks.put(p.x, p.z, 3.4, 3, FEL, .9); for (let i = 0; i < 30; i++) { const v = (t * .9 + i / 30) % 1, a = v * 9 + i * 2.1; glow.put(p.x + Math.cos(a) * (2.4 - v * 1.6), v * 7.5, p.z + Math.sin(a) * (2.4 - v * 1.6), .8, i % 3 ? FEL : FEL2, .85 * (1 - v * .6)); } } }
      for (const q of g.flames) { const s = t - q.t, k = ease(s * 3) * cl((q.e - t) / 1.2); if (k <= 0) continue; marks.put(q.x, q.z, FLAME, 2, '#2f7a10', .9 * k, 1, t, { light: '#c6ff5a' }); for (let i = 0; i < 12; i++) { const v = (t * (.9 + hash(i) * .6) + hash(i + q.t)) % 1, a = i * 2.4 + q.t, r = Math.sqrt(hash(i + .5)) * 2.6; glow.put(q.x + Math.cos(a) * r, .2 + v * 2.6, q.z + Math.sin(a) * r, 1.3 * (1 - v * .6), i % 4 ? FEL : '#fff2a0', .6 * k * (1 - v)); } }
      for (const u of units) { if (!u.live || !u.spot || t < u.from || t > u.dies + .6) continue; const p = u.spot;
        if (u.name === ROCK) { const s = t - u.from - .4; if (s < 0) continue; const k = ease(s), pulse = ((t - u.next) % 3 + 3) % 3; marks.hint(p.x, p.z, BURN, 1, FEL, .5 * k, .1); if (pulse < 1) marks.put(p.x, p.z, BURN, 4, FEL2, .8 * k * (1 - pulse), ease(pulse * 1.3)); for (let i = 0; i < 26; i++) { const v = (t * (.8 + hash(i) * .6) + hash(i + .2)) % 1, a = i * 2.4 + t * .4, r = Math.sqrt(hash(i + .5)) * 9.4; glow.put(p.x + Math.cos(a) * r, .2 + v * (2 + hash(i + .7) * 3), p.z + Math.sin(a) * r, 1.5 * (1 - v * .6), i % 4 ? FEL : '#fff2a0', .5 * k * (1 - v)); } }
        else if (u.name === IMP && u.last && u.boom && t < u.boom) { const k = cl(1 - (u.boom - t) / 1.7); marks.put(p.x, p.z, BURST, 0, '#9dff3a', .9, k); glow.put(p.x, 2, p.z, 3 + k * 6, FEL2, .7); for (let i = 0; i < 24; i++) { const v = (t * 2 + i / 24) % 1, a = i * 2.4, r = 6 * (1 - v); glow.put(p.x + Math.cos(a) * r, 1.8 + Math.sin(i) * r * .3, p.z + Math.sin(a) * r, .8, FEL, v * .9); } }
        else if (u.name === HOUND && u.drains) for (let i = 0; i < 26; i++) { const w = (t * .8 + i / 26) % 1, a = w * 14 + t * 3 + u.i; glow.put(lerp(p.x, b.x, w) + Math.cos(a) * .5, lerp(4, 9, w) + Math.sin(a) * .5 + Math.sin(w * PI) * 2, lerp(p.z, b.z, w) + Math.sin(a) * .5, 1.1, i % 3 ? FEL : '#b45aff', .85); }
        else if (u.name === GUARD && u.stun > t) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + t * 4; glow.put(p.x + Math.cos(a) * 1.4, 9.4, p.z + Math.sin(a) * 1.4, .8, '#fff2a0', .9); } }
      for (const q of g.blasts) { const p = ctx.p[q.who], u = (t - q.t) / (q.to - q.t); if (u < 1) for (let i = 0; i < 6; i++) { const w = u - i * .05; if (w > 0) glow.put(lerp(q.x, p.x, w), 2.3, lerp(q.z, p.z, w), 1.5 - i * .18, i ? FEL : '#f4ffc0', 1 - i * .14); } }
      for (const q of g.booms) { const s = t - q.t; if (q.cave) { for (let i = 0; i < 46; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + .3)) * 38, w = s - hash(i + .6) * .5 + .35, x = q.x + Math.cos(a) * r, z = q.z + Math.sin(a) * r, y = w < .35 ? 26 * (1 - w / .35) : .3; if (w < 0 || s > 2) continue; stone(x, y, z, (.5 + hash(i + .8) * 1.1) * (1 - ease((s - 1.4) / .6)) + .01, y + i); if (w > .35 && w < 1) dust.put(x, .8 + w, z, 3, '#7a7768', .6 * (1 - w)); } if (s < 1) marks.put(q.x, q.z, 40, 4, '#d8c79a', .9 * (1 - s), ease(s * 1.6)); continue; }
        if (s > 1) continue; const [r, col, light] = q.doom ? [3.6, '#ff7a2a', '#ffb08a'] : q.blink ? [3, '#b45aff', '#e2c4ff'] : [BURST, FEL, FEL2]; marks.put(q.x, q.z, r * 1.15, 4, light, 1.3 * (1 - s), ease(s * 1.8)); glow.put(q.x, 2.5, q.z, r * 1.6 * (1 - s), col, .9 * (1 - s)); for (let i = 0; i < 60; i++) { const a = hash(i) * TAU, v = (.4 + hash(i + .3)) * r * 1.2; glow.put(q.x + Math.cos(a) * v * Math.sqrt(s), 1 + (3 + hash(i + .6) * 8) * s - 9 * s * s, q.z + Math.sin(a) * v * Math.sqrt(s), 1, i % 2 ? col : light, 1 - s); } }
      const open = g.tears.filter((q) => t > q.t && t < q.t + 20); holes.forEach((m, i) => { const q = open[i]; m.visible = !!q; if (!q) return; const k = ease((t - q.t) / 1.2) * (1 - ease((t - q.t - 18.5) / 1.4)); m.position.set(q.x, 7.6, q.z); m.rotation.y = q.side === 'north' ? PI / 2 : 0; m.material.uniforms.t.value = t; m.material.uniforms.k.value = k; marks.put(q.x, q.z, 7, 3, FEL, .9 * k); glow.put(q.x, 7.6, q.z, 16 * k, '#4fcf18', .3 * k); for (let j = 0; j < 24; j++) { const v = (t * .7 + j / 24) % 1, a = j * 2.4 + v * 5, r = 8 * (1 - v); glow.put(q.x + (q.side === 'north' ? 0 : Math.cos(a) * r), 7.6 + Math.sin(a) * r, q.z + (q.side === 'north' ? Math.cos(a) * r : 0), 1, j % 3 ? FEL : '#b45aff', .8 * v * k); } });
      for (let i = used; i < 60; i++) stones.setMatrixAt(i, nothing); stones.instanceMatrix.needsUpdate = true;
    }
    // How far behind the player the camera can go before it is in a wall
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch), to = (p, v, lo, hi) => (v > 0 ? (p - lo) / v : v < 0 ? (hi - p) / -v : 1e9), k = Math.min(to(look.x, c * h, HALL.x0 + 1, HALL.x1 - 1), to(look.z, s * h, HALL.z0 + 1, HALL.z1 - 1)); return Math.max(2.5, Math.min(d, k)); };
    return { draw, reach };
  },
};
G.twin('umbrinoth', { steady: true, tank: { ...G.BOSSES.umbrinoth.tank, blows: { Umbrinoth: { every: 2, n: Math.round(BLOW * HARD) } } } });
})(globalThis.GAME = globalThis.GAME || {});
