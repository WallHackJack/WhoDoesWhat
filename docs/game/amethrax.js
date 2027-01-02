// Amethrax: everything only he does (what a boss's file has to have is said in sonya.js). His times, his way round the cave and where he looks come from the pull, the rest is worked out live.
// Out of three kills in three nights of logs, damage before armor and resistances:
//   685,872 health, kills take 125 to 145 seconds. All of it comes round every 60.8 seconds, in this order: two or three Geode Pulses, Attunement, two or three Crystal Breakers, Expulsion.
//   Geode Pulse: 1.9 seconds' cast, everybody wherever they are, 1,005 and then 137 a second for 5 seconds.
//   Amethyst Attunement and Amethyst Expulsion: 3 seconds' cast, and an Unstable Amethyst where he stands. From 4.07 seconds later on it burns everybody within 25 yards for 487 a second, first a second after it began.
//     They burned for as long as anybody was near one (21 seconds, that raider died of it); nobody ever went back to an older one. Guides say they stay, so here they do (a guess).
//     The small crystals that fly in and out hurt nobody in the logs.
//   Crystal Breaker: 1 second's cast, 7.7, 17.4 and 27.2 seconds after the Attunement. A cone of about 60 degrees, at least 32 yards long, 7,443, thrown about 55 yards in a second. He stands still for his casts.
//   Jagged Wounds: from each Crystal Breaker, 15 seconds, up to three; each makes the next Breaker hit for a third more. No tank was swapped in any of the three. His white hits: about 3,150 before armor every 2 seconds.
//   He runs at 12 yards a second. Weapons reach him from up to 11 yards.
//   Every Crystal Breaker clears the tank's threat: after 10 of 16 his next blow was for somebody else, half of them the other tank. It falls 1.2 to 2.4 seconds later; after the third he casts the Expulsion first (threat.js has the rest).
// The four ways out are shut by walls of amethyst.
// Before the nerfs (Dec 10 and 16): FIRST, out of seven pulls of two raids on opening night, Dec 9. 857,340 health, Breaker 9,302, Jagged Wounds for 20 seconds, Geode Pulse 1,488 and 171 a second, crystals 650 a second, blows two thirds harder. His times were as now.
(function (G) {
'use strict';
const PI = Math.PI, ENC = 3484, ROUND = 60.8, BURN = 25, WAKE = 4.07, LONG = 34, HALF = PI / 6, THROW = 55, YOU = .5, ASTRAY = .35; // YOU: how often it is the player whom a tank drags him across, ASTRAY: how often a tank does that, both with random targets only
const NOW = { max: 685872, break: 7443, jag: 15, pulse: 905, ache: 122, burn: 465 }, FIRST = { max: 857340, break: 9302, jag: 20, pulse: 1340, ache: 152, burn: 620 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
const JAG = 1322304, GEODE = 1305867, AMETHYST = 1306262;
// The floor between the walls, with the four ways out shut, and what stands on it: x, z, radius. As in replay/fights/amethrax/fight.js.
const FLOOR = [[-86.2, -70.7], [-76, -59.5], [-71.1, -49.4], [-77.8, -23.8], [-69.8, -18], [-65.4, -9], [-70.8, 11], [-68.1, 17.5], [-62.8, 22.7], [-46.4, 29.2], [-27.6, 47.2], [-20.4, 48.8], [-9.9, 49.2], [.9, 51.6], [34.2, 42.5], [37, 27.6], [42.7, 21.2], [50.7, 16], [55.2, 8.2], [70.4, -9], [69, -29.1], [67, -42], [69, -49], [73, -56.2], [84.9, -63.7], [84, -97], [66.2, -100], [59, -107], [30.5, -107.5], [-24.5, -107.5], [-44, -107], [-59.1, -100.4], [-67, -98.5], [-79, -96]];
const SOLID = [[-18, -17, 10.8], [28, -54, 10], [71, -9, 3.4], [78, -53, 4], [-79, -54, 4], [-26.7, -108, 4], [3.6, -108, 4], [34.7, -108, 4], [-12, -104, 5]], GATES = [[86.2, -84.3, 14], [-82.5, -82.2, 13], [56.8, -109, 13], [-43.3, -109, 14]];
// How far inside the wall a place is (less than 0: outside), and which way is in
const within = (x, z) => {
  let best = 1e9, nx = 0, nz = 0, odd = false; for (let i = 0, j = FLOOR.length - 1; i < FLOOR.length; j = i++) {
    const [ax, az] = FLOOR[j], [bx, bz] = FLOOR[i], ex = bx - ax, ez = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez))), dx = x - ax - ex * k, dz = z - az - ez * k, d = Math.hypot(dx, dz);
    if (d < best) { best = d; nx = dx / (d || 1); nz = dz / (d || 1); } if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) odd = !odd; }
  return odd ? [best, nx, nz] : [-best, -nx, -nz];
};
const inside = (x, z, m) => {
  for (const [a, b, r] of SOLID) { const d = Math.hypot(x - a, z - b), w = r + .7; if (d < w) { x = a + (x - a) * w / (d || 1); z = b + (z - b) * w / (d || 1); } }
  for (let k = 0; k < 3; k++) { const [d, nx, nz] = within(x, z); if (d >= m - .001) break; x += nx * (m - d); z += nz * (m - d); } return [x, z];
};
const near2 = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), to = (p, q) => Math.atan2(-(q.z - p.z), q.x - p.x), apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const hit = (q, p, more = 0) => { const d = near2(q, p); return d < LONG + more && (d < 2 || apart(to(q, p), q.f) < HALF + more / Math.max(6, d)); }; // in a Breaker's cone

(G.BOSSES = G.BOSSES || {}).amethrax = {
  tank: { blows: { Amethrax: { every: 2, n: 3150 } }, magic: /Geode|Amethyst/, raw: /Crystal Breaker/, front: 38, heal: 1.5 },
  enc: ENC, id: 'amethrax', name: 'Amethrax', raid: 'Barrow Deeps', files: [], reach: 11, start: 9, dist: 23,
  live: /^(Crystal Breaker|Unstable Amethyst)$/, // for healers: worked out here. The Geode Pulses hit everybody as the log has it (healing.js)
  colors: { 'Geode Pulse': '#c77dff', 'Crystal Breaker': '#ff5a4a', 'Amethyst Attunement': '#8f6bff', 'Amethyst Expulsion': '#ff6be0' },
  art: { 'Crystal Breaker': JAG, 'Jagged Wounds': JAG, 'Geode Pulse': GEODE, 'Unstable Amethyst': AMETHYST, 'Amethyst Attunement': 1304518, 'Amethyst Expulsion': 1305127 },
  ground: () => 0,

  // A pull nobody ever did, for a browser without one: his own timings, and one Breaker where the tank runs across the raid's way.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 146, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const along = (K, t) => { let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], k = b[0] > a[0] ? R.cl((t - a[0]) / (b[0] - a[0])) : 0; return [R.lerp(a[1], b[1], k), R.lerp(a[2], b[2], k)]; };
    const pulses = [7.7, 19.9, 72.1, 84.3, 133], stones = [[33.3, 'Amethyst Attunement'], [63.7, 'Amethyst Expulsion'], [94.1, 'Amethyst Attunement'], [124.4, 'Amethyst Expulsion']], breaks = [41, 50.7, 60.5, 101.8, 111.5, 121.2], CROSS = 101.8;
    // where he is held, which way his tank is from there, and when he sets out for the next one; the others go there as soon as the crystal stands
    const HOLDS = [[58, -24, 0], [34, 2, -.93], [0, 28, -PI / 2], [-38, 15, -2.1], [-58, -20, PI]];
    const WAY = [[-1, 43, -30], [5, 43, -30], [8, 58, -24], [37.4, 58, -24], [39.6, 44, -8], [41.6, 44, -8], [43, 34, 2], [66.8, 34, 2], [71, 0, 28], [98, 0, 28], [100, -14, 20], [102.3, -14, 20], [104.6, -38, 15], [127.6, -38, 15], [131.4, -58, -20], [LEN, -58, -20]], bossAt = (t) => along(WAY, t);
    const legOf = (t) => { let k = 0; for (const [s] of stones) if (t > s + .3) k++; return k; }, turnAt = (t) => { const k = legOf(t - 6); return k; };
    const lead = (i, t) => { const [x, z] = along(WAY, t + 1.1), k = turnAt(t + 1.1), f = HOLDS[k][2] + (i ? .35 : 0); return [x + Math.cos(f) * 8.5, z - Math.sin(f) * 8.5]; };
    const raid = G.crew((i, role) => {
      const home = (t) => {
        if (role === 'tank') return i ? [bossAt(t)[0] + Math.cos(HOLDS[turnAt(t)][2] + 2.2) * 8, bossAt(t)[1] - Math.sin(HOLDS[turnAt(t)][2] + 2.2) * 8] : lead(0, t);
        if ((i === 3 || i === 8) && t > 98.5 && t < 104) return along(i === 3 ? [[98.5, -20, 20], [100, -29, 21], [103, -29, 21], [104, -33, 10]] : [[98.5, -26, 12], [100, -35, 17], [103, -35, 17], [104, -30, 4]], t);
        const k = legOf(t), at = (n) => { const [x, z, f] = HOLDS[n], a = f + PI + (role === 'melee' ? (i - 3) * .65 : (i - 7) * .33), r = role === 'melee' ? 8 : 18 + (i % 3) * 2; let X = x + Math.cos(a) * r, Z = z - Math.sin(a) * r; for (let j = 0; j < n; j++) { const dx = X - HOLDS[j][0], dz = Z - HOLDS[j][1], d = Math.hypot(dx, dz); if (d < 29) { X += dx * (29 / d - 1); Z += dz * (29 / d - 1); } } return [X, Z]; }; if (!k) { const [x, z] = at(0), u = R.cl((5 - t) / 6); return [R.lerp(x, 30 - (i % 4) * 2, u), R.lerp(z, -24 - (i % 5) * 2, u)]; }
        const slow = i === 4 + k % 3 ? 2.6 : 0, u = R.cl((t - stones[k - 1][0] - .3 - slow - i % 4 * .2) / 5.4), a = at(k - 1), b = at(k); return [R.lerp(a[0], b[0], u), R.lerp(a[1], b[1], u)]; };
      const o = []; for (let t = -1; t <= LEN; t += .5) { const [x, z] = home(t), [X, Z] = bossAt(t); o.push([t, ...put(x, z), Math.atan2(-(Z - z), X - x), 1]); } return o;
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], cast = (s, e, n) => casts.push([s, 'start', n, 0, null], [e, 'done', n, 0, null]), far = (t) => stones.some(([s]) => t > s + 1.5 && t < s + 7);
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .8; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) if (role !== 'melee' || !far(t)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    for (const t of pulses) cast(t - 1.9, t, 'Geode Pulse'); for (const [t, n] of stones) cast(t - 3, t, n); for (const t of breaks) cast(t - 1, t, 'Crystal Breaker'); casts.sort((a, b) => a[0] - b[0]);
    for (let t = 2; t < LEN; t += 2) if (!far(t) && !casts.some((q) => q[1] === 'done' && t > q[0] - 3 && t <= q[0])) hurt.push([t, 0, 900 + 300 * R.hash(t), 0, 0, 0]);
    breaks.forEach((t, k) => { hurt.push([t, 0, [3900, 5200, 6300][k % 3], spell('Crystal Breaker'), 0, 0]); if (t === CROSS) for (const i of [3, 8]) hurt.push([t, i, 6000, spell('Crystal Breaker'), 0, 0]); });
    for (const t of pulses) G.CREW.forEach((_, i) => { hurt.push([t, i, 840, spell('Geode Pulse'), 0, 0]); for (let k = 1; k <= 5; k++) hurt.push([t + k, i, 118, spell('Geode Pulse'), 0, 0]); }); stones.forEach(([t], k) => hurt.push([t + WAKE + 1, 5 + k % 2, 440, spell('Unstable Amethyst'), 0, 0])); hurt.sort((a, b) => a[0] - b[0]);
    const rows = []; for (let t = -1; t <= LEN; t += .25) { const [x, z] = bossAt(t), [X, Z] = lead(0, t); rows.push([t, ...put(x, z), Math.atan2(-(Z - z), X - x), 1]); }
    return { id: 'amethrax', name: 'Amethrax', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Amethrax', max: NOW.max, from: 0, to: LEN, died: true, at: rows }], raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras: [] };
  },

  // A slow kill: his last round comes again from where he stands, turned so that he is led past the old crystals and the pillars.
  lap(P, end, at) {
    const from = Math.max(5, end - ROUND), rows = P.units[0].at, A = at(rows, from), E = at(rows, end), left = P.casts.filter((q) => /^Amethyst (Attunement|Expulsion)$/.test(q[2]) && q[1] === 'done' && q[0] <= end).map((q) => at(rows, q[0]).slice(0, 3).concat(q[0])), laps = [], path = rows.filter((r) => r[0] >= from && r[0] <= end);
    const put = (o, a, r) => { const c = Math.cos(a), s = Math.sin(a), x = r[1] - A[1], y = r[2] - A[2]; return [r[0], o[0] + x * c - y * s, o[1] + x * s + y * c]; }, own = left.filter((r) => r[3] >= from), old = left.map((r) => [r[1], r[2]]), some = path.filter((_, i) => i % Math.ceil(path.length / 50) === 0);
    const crowd = some.map((r) => { const l = P.raid.filter((q) => q.role !== 'tank').map((q) => at(q.at, r[0])); return [r[0], l.reduce((n, q) => n + q[1], 0) / l.length, l.reduce((n, q) => n + q[2], 0) / l.length]; }); // where the raid stands around him
    const tight = (X, Y) => { const x = X - P.c[0], z = P.c[1] - Y; return Math.max(0, 9 - within(x, z)[0]) * 2 + SOLID.reduce((s, [a, b, r]) => s + Math.max(0, r + 7 - Math.hypot(x - a, z - b)), 0); }, burnt = (q, r) => old.reduce((s, w) => s + Math.max(0, r - Math.hypot(w[0] - q[1], w[1] - q[2])), 0);
    for (let k = 0, o = [E[1], E[2]]; k < 5; k++) {
      let best = null; for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI, cost = some.reduce((s, r) => { const q = put(o, a, r); return s + tight(q[1], q[2]) + burnt(q, 31) * .5; }, 0) / some.length + crowd.reduce((s, r) => { const q = put(o, a, r); return s + tight(q[1], q[2]) * .5 + burnt(q, 30) * .4; }, 0) / some.length + own.reduce((s, r) => s + burnt(put(o, a, r), 34) * .1, 0); if (!best || cost < best.cost) best = { cost, a, last: put(o, a, E) }; }
      laps.push({ o, a: best.a }); for (const r of own) old.push(put(o, best.a, r).slice(1)); o = [best.last[1], best.last[2]];
    }
    return { from, gap: 0, move: (r, k) => { const { o, a } = laps[Math.min(k, laps.length - 1)], q = put(o, a, r); return [q[0], q[1], q[2], r[3] + a, ...r.slice(4)]; } };
  },
  prepare({ P, D, plan, LEN, MORE, again, all, wrong, name, done, start, victims }) {
    D.units = P.units.map((u, i) => (i ? { ...u, name: 'left out', hide: true } : { ...u, to: LEN + MORE, died: false, at: again(u.at, true) })); D.auras = [];
    const tank = (i) => P.raid[i].role === 'tank', struck = (t) => wrong.filter((h) => name(h) === 'Crystal Breaker' && Math.abs(h[0] - t) < .5);
    plan.breaks = done('Crystal Breaker').map((t) => { const l = struck(t), main = l.find((h) => tank(h[1])); return { s: start('Crystal Breaker', t), t, tank: main ? main[1] : -1, n: main ? main[2] : 4000, bad: victims('Crystal Breaker', t - .5, t + .5).filter((i) => !tank(i)), prey: (wrong.filter((h) => name(h) === 'Melee' && !tank(h[1]) && h[0] > t && h[0] < t + 4).sort((a, b) => a[0] - b[0])[0] || [0, -1])[1] }; });
    // whom he bites between two tanks is the game's to say (threat.js)
    for (let i = wrong.length - 1; i >= 0; i--) if (name(wrong[i]) === 'Melee' && !tank(wrong[i][1]) && plan.breaks.some((q) => wrong[i][0] > q.t && wrong[i][0] < q.t + 9)) wrong.splice(i, 1);
    if (G.milder(P)) { for (const q of plan.breaks) q.n = Math.round(q.n * FIRST.break / NOW.break); G.sorer(plan, P, { Melee: 1.66, 'Geode Pulse': (h) => (h[2] > 300 ? 1.48 : 1.25) }); }
    plan.stones = all.filter((c) => c[1] === 'done' && /^Amethyst (Attunement|Expulsion)$/.test(c[2])).map((c) => ({ s: start(c[2], c[0]), t: c[0], on: c[0] + WAKE, name: c[2], burnt: victims('Unstable Amethyst', c[0] + WAKE, c[0] + 22).filter((i) => !tank(i)).length })); plan.pulses = done('Geode Pulse').map((t) => ({ s: start('Geode Pulse', t), t }));
    return /^$/;
  },

  sim(g, { wound, wrong, thrown, living, pos, tell, any }) {
    const R = REPLAY, { cl, ease } = R, N = nums(), { F, plan, me } = g, { units, raid } = F, boss = units[0], L = F.parts, soak = (low = .86) => low + Math.random() * (1 - low), tanks = raid.map((r, i) => i).filter((i) => raid[i].role === 'tank'), others = () => living().filter((i) => i !== me && !tanks.includes(i));
    const same = (l, t) => l.find((q) => Math.abs(q.t - t) < .01);
    // Whom a Breaker is meant for: whoever holds him (tank.js), else the log's tank, else the next one
    const target = (q) => { if (g.holder) return g.holder(0); return usual(q); };
    const usual = (q = g.breaks.find((w) => !w.hit) || g.breaks.at(-1) || {}) => { const l = living().filter((i) => tanks.includes(i)); return l.includes(q.tank) ? q.tank : l.length ? l.sort((a, b) => near2(pos(a), g.boss) - near2(pos(b), g.boss))[0] : -1; };
    const busy = (t) => [g.breaks, g.stones, g.pulses].some((l) => (l || []).some((q) => t >= q.s && t < q.t)), keep = (x, z, m, l) => (l && within(l.x, l.z)[0] < m + 2 ? [x, z] : inside(x, z, 2.2 + m)); // whom the log has further out stays there
    const threat = g.threat = G.threat(g, { wound, wrong, living, pos, tell, keep, busy, main: () => usual() });
    const reset = () => {
      g.breaks = plan.breaks.map((q) => ({ ...q })); g.stones = plan.stones.map((q) => ({ ...q })); g.pulses = plan.pulses.map((q) => ({ ...q })); g.jagged = {}; threat.reset();
      for (const l of [L.breaks, L.draws, L.bursts]) for (const q of l) delete q.o; for (const q of L.stones) q.end = 1e9; L.beats.length = 0; for (const q of plan.pulses) for (let k = 0; k <= 5; k++) L.beats.push(q.t + k);
    };
    // Where he will look for a Breaker, settled while he still turns. The log's own way; a flawless tank never has him look at the raid, and with random targets one runs across it now and then.
    function settle(q) {
      q.set = true; q.bad = g.random ? [] : q.bad; if (g.tank) return; const h = threat.holder(), b = threat.who >= 0 ? g.boss : F.at(boss.g, q.t), t = h < 0 ? null : h === q.tank ? F.at(raid[h].g, q.t) : pos(h), at = { x: b.x, z: b.z }; q.f = t && near2(t, b) > 1 ? to(b, t) : b.f;
      const far = (f) => { for (let d = 6; d < 40; d += 2) if (within(b.x + Math.cos(f) * d, b.z - Math.sin(f) * d)[0] < 3) return d - 2; return 40; };
      if (threat.who >= 0) { q.turned = true; return void (q.spot = at); }
      if (g.flawless) { const at2 = others().map((i) => F.at(raid[i].g, q.t)), n = (f) => at2.filter((p) => hit({ ...at, f }, p, 2)).length; if (n(q.f)) { let best = null; for (let i = 0; i < 36; i++) { const f = q.f + i / 36 * 2 * PI, c = n(f) * 100 + apart(f, q.f) * 4 + (far(f) < 7 ? 6 : 0); if (!best || c < best.c) best = { c, f }; } q.f = best.f; q.turned = true; } }
      else if (g.astray && Math.random() < g.often(ASTRAY)) { const l = others(), f0 = q.f, aim = () => to(b, pos(!g.P.dead && !g.lucky && Math.random() < YOU ? me : l.length ? any(l) : me)) + (Math.random() < .5 ? -1 : 1) * (.16 + Math.random() * .2); q.f = aim(); for (let n = 0; g.lucky && n < 9 && hit({ ...at, f: q.f }, g.P, 2); n++) q.f = n < 8 ? aim() : f0; /* parse mode: over the others, not the player */ q.turned = q.astray = true; const c = l.filter((k) => hit({ ...at, f: q.f }, pos(k))); q.bad = c.length ? [any(c)] : []; }
      const d = Math.min(far(q.f), 9); q.spot = { x: b.x + Math.cos(q.f) * d, z: b.z - Math.sin(q.f) * d };
    }
    // He stands still for what he casts, whoever holds him, and looks where his Breaker goes.
    function where(t, p) {
      for (const q of g.breaks || []) if (q.f !== undefined && t > q.s - 1.5 && t < q.t + .6) p.f = R.turn(p.f, q.f, ease((t - q.s + (q.turned ? 1.5 : .5)) / (q.turned ? 1 : .5)) * cl((q.t + .6 - t) / .3));
      threat.lead(t, p); for (const q of g.breaks || []) if (q.f !== undefined && t > q.s - .3 && t < q.t + .3) p.f = q.f;
      if (g.tank) for (const l of [g.breaks, g.stones, g.pulses]) for (const q of l || []) if (q.o && t >= q.s && t < q.t) { p.x = q.o.x; p.z = q.o.z; p.v = 0; if (l === g.breaks) p.f = q.o.f; } return p;
    }
    const jag = (i, t) => { const q = g.jagged[i]; return q && t < q.to ? q.n : 0; };
    function tick(t) {
      const P = g.P, b = g.boss, here = () => ({ x: b.x, z: b.z, f: b.f }); threat.tick(t);
      for (const q of g.breaks) {
        if (!q.set && t >= q.s - 2.6) settle(q);
        if (!q.o && t >= q.s) { q.o = here(); if (q.f !== undefined) q.o.f = q.f; const w = same(L.breaks, q.t); if (w) w.o = q.o; q.who = target(q); if (q.who !== me && hit(q.o, P, 1)) g.asked('Crystal Breaker', { to: q.t + .05 }); }
        if (!q.hit && t >= q.t) { q.hit = true; const mark = (i) => { g.jagged[i] = { n: Math.min(3, jag(i, t) + 1), to: t + N.jag }; }; q.who = target(q); g.shake = { at: g.now, k: near2(P, b) < 40 ? .5 : .2 };
          if (hit(q.o, P) || q.who === me) { const n = N.break * (1 + jag(me, t) / 3); wound(n * (tanks.includes(me) ? 1 : .91 + Math.random() * .04), 'Crystal Breaker', true); if (!P.dead) { mark(me); P.ills['Jagged Wounds'] = { from: t, to: t + N.jag, art: JAG, stacks: g.jagged[me].n }; } thrown(q.o, THROW, 1.1); }
          if (g.tank) for (const i of others()) if (hit(q.o, g.mates[i])) { g.tank.burn(i, .96, 'Crystal Breaker'); mark(i); }
          const w = q.who; if (w >= 0 && w !== me && !g.mates[w].dead) { mark(w); if (!tanks.includes(w)) wrong(w, .96, 'Crystal Breaker', true); else if (g.H) g.H.hurt(w, q.n, 'Crystal Breaker'); else tell({ mate: w, n: q.n, name: 'Crystal Breaker', big: true }); }
          if (!g.flawless) for (const i of g.astray ? others().filter((i) => hit(q.o, g.mates[i])) : q.bad) { wrong(i, .96, 'Crystal Breaker'); const m = g.mates[i]; mark(i); if (g.astray && !m.dead) m.fly = { t, x: Math.cos(to(q.o, m)) * 40, z: -Math.sin(to(q.o, m)) * 40 }; }
          const next = g.breaks.find((w) => w.t > q.t + 1); threat.lose(w, { prey: g.random ? -1 : q.prey, room: next ? next.t - q.t : 99 }); }
      }
      for (const q of g.stones) {
        if (!q.o && t >= q.s) { q.o = here(); const w = same(L.draws, q.t) || same(L.bursts, q.t); if (w) w.o = q.o; }
        if (!q.up && t >= q.t) { q.up = true; q.x = q.o.x; q.z = q.o.z; const w = same(L.stones, q.t); if (w) { w.x = q.x; w.z = q.z; } q.late = g.random && !g.flawless && !g.slips ? others().sort((i, k) => near2(g.mates[i], q) - near2(g.mates[k], q)).slice(0, Math.min(3, Math.max(1, q.burnt))).map((i) => ({ i, to: q.on + 1 + Math.random() * 3 })) : []; q.next = q.on + 1; if (near2(P, q) < BURN) g.asked('Unstable Amethyst', { to: q.on + 1.2, ok: () => !q.met }); }
        if (q.up && t >= q.next) { q.next += 1; if (!g.flawless && !g.slips) for (const i of others()) if (near2(g.mates[i], q) < BURN) wrong(i, N.burn * .95 / raid[i].max, 'Unstable Amethyst'); q.zap = { t, who: living().filter((i) => (i === me ? near2(P, q) < BURN : !g.flawless && near2(pos(i), q) < BURN)) }; }
      }
      // it burns a second after one has come too near, and then every second
      const by = g.stones.filter((q) => q.up && t >= q.on && near2(P, q) < BURN); if (by.length && !P.dead) { const w = P.ills['Unstable Amethyst'] || (P.ills['Unstable Amethyst'] = { from: t, next: t + 1, every: 1, n: N.burn, art: AMETHYST, bare: true }); w.to = t + .08; if (t >= w.from + .95) for (const q of by) q.met = true; }
      for (const q of g.pulses) { if (!q.o && t >= q.s) q.o = here(); if (!q.hit && t >= q.t) { q.hit = true; wound(N.pulse * soak(), 'Geode Pulse'); if (!P.dead) P.ills['Geode Pulse'] = { from: t, to: t + 5.1, next: t + 1, every: 1, n: N.ache, art: GEODE }; if (g.random && !g.H) for (const i of living()) if (i !== me) g.mates[i].hurt = Math.max(g.mates[i].hurt, Math.min(.5, g.mates[i].hurt + .13)); } }
    }
    const AWAY = { x: 1e5, z: 1e5 };
    function dangers(t) {
      const l = threat.chase(); for (const q of g.stones) if (t >= q.s + 1.4) { const p = q.up ? q : q.o; if (p) l.push({ q: p, r: q.up ? BURN + 1.5 : 14, cross: q.up, bad: (q.late || []).filter((w) => t < w.to).map((w) => w.i), anyhow: t > plan.len || q.t > plan.len, ...(q.up && { dare: { key: q, soak: N.burn * .95, ...((g.flawless || g.slips) && { every: 1, by: 'Unstable Amethyst', r: BURN }) } }) }); }
      for (const q of g.breaks) if (q.set && !q.hit && q.f !== undefined) { const w = q.o || { ...F.at(boss.g, q.t), f: q.f }; w.f = q.f; const skip = [...tanks, ...q.bad];
        if (t > q.s - 1.4) l.push({ from: (x, z) => { const p = { x, z }; if (!hit(w, p, 2.5)) return AWAY; const d = near2(w, p) * Math.cos(apart(to(w, p), w.f)); return { x: w.x + Math.cos(w.f) * d, z: w.z - Math.sin(w.f) * d }; }, r: 40, bad: skip, slip: { key: q } });
        if (q.turned && q.tank >= 0) l.push({ q: q.spot, r: 4, bad: [q.tank], only: q.tank, anyhow: true }); }
      return l;
    }
    const jump = (p) => g.stones.some((q) => q.up && g.t >= q.on && near2(p, q) < BURN);
    return { reset, where, tick, dangers, keep, away: () => false, up: () => false, minor: () => false, takes: () => 1, drag: () => null, casts: () => [],
      edge: (x, z) => { const [d, nx, nz] = within(x, z); return d < 7 ? [-nx, -nz] : null; }, lit: (t) => { const q = g.breaks.find((q) => q.o && !q.hit); const l = q ? living().filter((i) => hit(q.o, pos(i))) : []; if (threat.who >= 0) l.push(threat.who); return new Set(l); },
      ill: (i, t) => { if (i === me) return []; const l = []; if (!g.flawless && jump(g.mates[i])) l.push(AMETHYST); if (jag(i, t)) l.push(JAG); if (g.pulses.some((q) => t >= q.t && t < q.t + 5)) l.push(GEODE); return l; },
      won: () => { for (const q of L.stones) if (q.t > g.t) q.end = q.t; g.stones = g.stones.filter((q) => q.up); g.breaks = []; g.pulses = []; } };
  },

  // His cone, the pulses and the great crystals are drawn by the replay's own fight.js, which wants spikes and splinters from here. Here is what shuts the ways out, and the lightning to whom a crystal burns.
  view(g, { scene, marks, glow }) {
    const T = THREE, F = REPLAY.fight, { cl, ease, lerp, hash } = REPLAY, m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(), nothing = new T.Matrix4().makeScale(0, 0, 0), tone = new T.Color();
    // In a replay whatever is between the camera and the middle of the room fades. Here one walks among it, so it stands, and the camera keeps in front of it.
    scene.traverse((m) => { if (m.isMesh && Object.hasOwn(m, 'onBeforeRender') && !m.calm) { const f = m.onBeforeRender, spot = { position: new T.Vector3() }; m.onBeforeRender = (r, s) => f(r, s, spot); } });
    const gem = new T.LatheGeometry([[.01, 0], [.42, 0], [.58, .68], [.01, 1]].map((q) => new T.Vector2(...q)), 6).toNonIndexed(), lot = (geo, n, o) => { const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: '#ffffff', flatShading: true, ...o }), n); m.castShadow = true; m.frustumCulled = false; m.count = n; scene.add(m); return m; };
    { const at = gem.attributes.position, c = []; for (let i = 0; i < at.count; i++) { const y = at.getY(i), side = .75 + .5 * hash(Math.floor(i / 6) + .3); c.push(...[.55, .5, .62].map((k) => (k + y * y * .9) * side)); } gem.setAttribute('color', new T.Float32BufferAttribute(c, 3)); } // darker at the foot, no two faces alike
    const tall = lot(gem, 340, { vertexColors: true, emissive: '#4a0ca8', emissiveIntensity: .75, roughness: .2 }), bits = lot(new T.OctahedronGeometry(1, 0), 160, { emissive: '#3a0a90', emissiveIntensity: .6, roughness: .3 });
    const gates = lot(gem, GATES.length * 15, { vertexColors: true, color: '#b45cff', emissive: '#5a10c0', emissiveIntensity: .7, roughness: .18 }); GATES.forEach(([x, z, w], k) => { const a = Math.atan2(z + 30, x) + PI / 2; for (let i = 0; i < 15; i++) { const u = (i % 8 - 3.5) / 3.5 + (i > 7 ? .13 : 0), h = (i > 7 ? 6 : 10) + hash(i + k * 20) * 7, n = k * 15 + i; gates.setMatrixAt(n, m4.compose(v3.set(x + Math.cos(a) * u * w + hash(n) * 1.6, -.4, z + Math.sin(a) * u * w + hash(n + .5) * 1.6), q4.setFromEuler(e3.set((hash(n + .2) - .5) * .5, hash(n) * 6, (hash(n + .7) - .5) * .5)), s3.set(5, h, 5))); } });
    let spikes = 0, chips = 0, fade = 1; const tint = (m, i, c) => m.setColorAt(i, tone.set(c));
    const spike = (x, z, rx, rz, w, h, col) => { if (spikes >= 340 || fade <= 0) return; tint(tall, spikes, col || '#9a3cff'); tall.setMatrixAt(spikes++, m4.compose(v3.set(x, -.1, z), q4.setFromEuler(e3.set(rx, 0, rz)), s3.set(w, h * fade, w))); }, chunk = (x, y, z, s, r, col) => { if (chips >= 160 || fade <= 0) return; tint(bits, chips, col || '#b45cff'); bits.setMatrixAt(chips++, m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(r, r * 1.7, 0)), s3.setScalar(s * fade))); };
    const drawn = F.effects.own || F.effects; F.effects = Object.assign((t, ctx, kit) => drawn(t, ctx, { ...kit, spike, chunk }), { own: drawn });
    function draw(t, ctx) {
      for (const q of g.stones) if (q.zap && t - q.zap.t < .35 && g.over !== 'won') { const s = (t - q.zap.t) / .35; for (const i of q.zap.who) { const p = ctx.p[i]; for (let j = 0; j <= 26; j++) { const u = j / 26, w = Math.sin(u * PI) * 2.4, n = Math.floor(t * 16) * 31 + i * 7; glow.put(lerp(q.x, p.x, u) + (hash(n + (j >> 2)) - .5) * w, lerp(13, 2.4, u) + (hash(n + (j >> 2) + .5) - .5) * w, lerp(q.z, p.z, u) + (hash(n + (j >> 2) + .7) - .5) * w, j % 2 ? .7 : 1.3, j % 2 ? '#ffffff' : '#ff7be0', 1 - s); } } }
      const P = g.P; if (P.ills['Unstable Amethyst'] && !P.dead) for (let i = 0; i < 14; i++) { const u = (t * 1.3 + hash(i)) % 1, a = hash(i + .4) * 6.283; glow.put(P.x + Math.cos(a) * 1.1, P.y + u * 4, P.z + Math.sin(a) * 1.1, .5, '#d08bff', Math.sin(u * PI)); }
      // the effects were drawn just before this, so what they put is complete now
      for (const [m, n, max] of [[tall, spikes, 340], [bits, chips, 160]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } spikes = chips = 0; fade = g.over === 'won' ? 1 - ease((g.now - g.ended) / .6) : 1;
    }
    // How far behind the player the camera can go before the wall or a pillar is in the way.
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (within(x, z)[0] < -.5 || SOLID.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 1.5)) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('amethrax', { stout: [NOW.max, FIRST.max], tank: { ...G.BOSSES.amethrax.tank, blows: { Amethrax: { every: 2, n: 5230 } } } });
})(globalThis.GAME = globalThis.GAME || {});
