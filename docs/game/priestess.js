// Priestess of the Eclipse (Anara Chillwind): everything only she does (what a boss's file has to have is said in sonya.js). Her spells come on a clock that was the same to half a second in every pull; whom they go for and what becomes of it is worked out live.
// Out of one guild's three kills (Dec 26 and 29: 1:50, 2:07 and 2:42), before a raider's resistances, 20 raiders. All of it comes round again after 142 seconds (CLOCK):
//   Lunar Mark, in the dark Umbral Mark: three raiders. 692 every second, or 1,090 every 3 seconds, until somebody dispels it (after 2 to 10 seconds). Where that raider stands then, a Collapsing Star or an Umbral Void stays for the rest of the fight.
//   Collapsing Star: 515 every 2 seconds and a tenth slower. It grows: 3 yards at first, 7.5 after 80 seconds, 11.5 after 130. Umbral Void: 9.7 yards from the start, 515 every 2 seconds for each void one stands in at once (1, 2, 5 times as much), draws people in slowly;
//     its heart (Gravity Well, 2 yards) does 3,907 and again after 1.4 seconds.
//   Lunar Fire, in the dark Umbral Fire: on the tank, 2,030 or 2,650 at once. Every 4 seconds 1,302 or 2,791 to everybody within 20 yards of him (Venting); when it is dispelled 3,000 to everybody within 10 (Expulsion).
//   Starfall: wherever a raider stands as the cast ends a star comes down 3.0 seconds later (all nine casts), 2,475 within 3 yards, twice at most where several stood together. Nothing shows where: who keeps standing is hit (Jack, and the logs agree).
//   Lunar Cascade from the middle of the floor: three waves, 4, 7 and 10 seconds after the cast, 1,490 to everybody, who are thrown some 13 yards. Only those behind and below the ramp to the temple in the west, out of her sight, were never hit. Then the light goes out.
//   Singularity, 15 seconds in the middle: about 150 a second to everybody, all are drawn in at 1 yard a second, however far away (in 12 pulls everybody alive had it, up to 89 yards off), and its heart (4 yards) does 3,907, again after 4.7 seconds.
//     It stays there alone: she leaves the middle as soon as the 2 second cast is over, hits again 2 to 5 seconds later and casts on from 6.5 (first week) or 9 seconds into it. Then it is light again, and all of it starts over.
//   Her blows on the tank: 4,650 before armor, one every 2 seconds; none from the Bulwark to the Cascade's end and while she casts the Singularity. Astral Bulwark changed nothing one could see in the logs, so here it is only a picture. She has 1,159,124 health.
// Guesses: how high the ramp is, that the Mark never takes a tank, how many marks there are in a raid of another size (as many for each raider),
//   when the healers dispel (the player's mark as soon as they stand alone at the edge, 7 seconds at most), what comes after 162 seconds (the same again), and all places in the practice pull.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3341, ROUND = 142, MID = { x: 15, z: 0 }, SIDE = [-2, 32], TEMPLE = { x: 16.5, z: -68, r: 25.8 }, YOU = .4; // YOU: how often a mark takes the player too, whatever the log says
const MARK = ['Lunar Mark', 'Umbral Mark'], FIRE = ['Lunar Fire', 'Umbral Fire'], VENT = ['Lunar Venting', 'Umbral Venting'], BLAST = ['Lunar Expulsion', 'Umbral Expulsion'], STAR = 'Collapsing Star', VOID = 'Umbral Collapse', WELL = 'Gravity Well', FALL = 'Starfall', WAVE = 'Lunar Cascade', HOLE = 'Singularity';
// [spell, seconds into the round at which the cast begins, how long it is]
const NOW = { clock: [[FIRE[0], 8.6, 1.5], [MARK[0], 12, 1.5], [FALL, 18.1, 2.5], [MARK[0], 33.9, 1.5], [FALL, 36.3, 2.5], [FIRE[0], 40.6, 1.5], [FALL, 54.6, 2.5], [MARK[0], 58.2, 1.5], ['Astral Bulwark', 60.6, 2], [WAVE, 64.2, 1], [MARK[1], 81.2, 1.5], [FIRE[1], 91.2, 1.5], [MARK[1], 113.1, 1.5], [FIRE[1], 123.3, 1.5], [HOLE, 139.4, 2]],
  many: [3, 3], sum: [692, 1090], fire: [2030, 2650], vent: [1302, 2791], blast: [3000, 3000], out: 10, fall: 2475, hole: 160, beat: 1, max: 1159124 };
// As she was in her first week, before the hotfixes of Dec 11, 15 and 16: out of 21 wipes of the same guild on Dec 10. What isn't said here was the same.
//   Six raiders get a Lunar Mark and it comes sooner (three an Umbral Mark, as now), Expulsion reaches 20 yards, the Singularity hurts twice a second and more than three times as much, a star of Starfall does 5,768 and nearly everything else is stronger. 1,287,725 health.
const FIRST = { ...NOW, clock: [[MARK[0], 5.9, 1.5], [FIRE[0], 10.7, 1.5], [FALL, 15.6, 2.5], [MARK[0], 27.8, 1.5], [FALL, 33.7, 2.5], [FIRE[0], 42.4, 1.5], [MARK[0], 49.6, 1.5], [FALL, 52, 2.5], ['Astral Bulwark', 60.6, 2], [WAVE, 64.2, 1], [MARK[1], 81.2, 1.5], [FIRE[1], 90.9, 1.5], [MARK[1], 112.9, 1.5], [FIRE[1], 122.5, 1.5], [HOLE, 139.4, 2]],
  many: [6, 3], sum: [809, 1566], fire: [2341, 2650], vent: [2679, 2791], blast: [3750, 3780], out: 20, fall: 5768, hole: 264, beat: .5, max: 1287725 };
const nums = () => (G.boss && G.boss.early ? FIRST : NOW);
const AWAY = [[60.6, 79.5], [139.4, 141.4]]; // when she is in the middle and doesn't swing
const VENTING = 20, LAND = 3, CORE = 4, PULL = 1, VOIDS = 9.7, HEART = 2.2, LONG = 7;
const EVERY = [1, 3];
const under = (p) => REPLAY.eclipse.under(p);

(G.BOSSES = G.BOSSES || {}).priestess = {
  enc: ENC, id: 'priestess', name: 'Priestess of the Eclipse', raid: 'Hyjal Summit', stands: [0, 0], files: [], reach: 6, start: 8, dist: 19, dark: /^(Umbral|Gravity Well|Singularity)/,
  tank: { blows: { 'Anara Chillwind': { every: 2, n: 4650 } }, magic: /^(Lunar|Umbral|Starfall|Collapsing|Gravity|Singularity)/ },
  live: /^((Lunar|Umbral) (Mark|Fire|Venting|Expulsion|Cascade|Collapse)|Collapsing Star|Gravity Well|Starfall|Singularity)$/, sure: /^((Lunar|Umbral) (Mark|Fire)|Singularity)$/, // for healers (healing.js)
  from: { [STAR]: STAR, [VOID]: 'Umbral Void', [WELL]: 'Umbral Void' },
  colors: { [FIRE[0]]: '#58c0ff', [MARK[0]]: '#9fdcff', [FALL]: '#7f9dff', 'Astral Bulwark': '#c9dcff', [WAVE]: '#58c0ff', [MARK[1]]: '#b04dff', [FIRE[1]]: '#8a2be2', [HOLE]: '#c46bff' },
  art: { [FIRE[0]]: 9835, [FIRE[1]]: 9835, [MARK[0]]: 24907, [MARK[1]]: 1271352, [FALL]: 1294728, [WAVE]: 9876, [STAR]: 10202, [VOID]: 1294914, [WELL]: 1294928, [VENT[0]]: 1270830, [VENT[1]]: 1271047, [BLAST[0]]: 1270830, [BLAST[1]]: 1271008, 'Astral Bulwark': 1297871, [HOLE]: 1294928 },
  // The ramp: its lower half is solid, one can stand on and below the upper one. `y` = how high they are who ask (the player), without it below.
  ground(x, z, y = 0) { const E = REPLAY.eclipse; if (!E || !E.onRamp(x, z)) return 0; const h = E.slope(z); return z > E.RAMP.under || y > h - 1.2 ? h : 0; },

  // A pull nobody ever did, for a browser without one: her own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], N = nums(), LEN = 124, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const WAY = [[-2, 20, 8], [30, 8, 12], [60, MID.x, MID.z], [79, MID.x, MID.z], [88, 22, 12], [LEN, 10, 14]], bossAt = (t) => { let i = WAY.findLastIndex((w) => t >= w[0]); i = Math.max(0, Math.min(i, WAY.length - 2)); const a = WAY[i], b = WAY[i + 1], k = R.ease((t - b[0] + 6) / 6); return [R.lerp(a[1], b[1], k), R.lerp(a[2], b[2], k)]; }, out = (t) => t > 60.6 && t < 79.5;
    const raid = G.crew((i, role) => {
      const a = role === 'tank' ? 2.2 + i * .5 : role === 'melee' ? -1.3 + (i - 2) * .7 : [-.4, -2.6, -1.2, .5, -1.9][i - 5], r = role === 'tank' ? 4 : role === 'melee' ? 4.4 : 21 + (i % 3) * 2, o = [];
      for (let t = -1; t <= LEN; t += .5) { const [x, z] = bossAt(t), k = R.cl((t + 1) / 3), px = x + Math.cos(a) * (r + 12 * (1 - k)), pz = z - Math.sin(a) * (r + 12 * (1 - k)); o.push([t, ...put(px, pz), Math.atan2(-(z - pz), x - px), 1]); } return o; });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], hurt = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = .6 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) if (!(N !== NOW && out(t) && /melee|tank/.test(role))) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    for (let t = 1.5; t < LEN; t += 2.1) if (!out(t)) hurt.push([t, t > 42 && t < 92 ? 1 : 0, 1650, 0, 0, 0]);
    // what the rest of it does to ten raiders: only for how much the healers have to be able to heal
    for (const [n, s, len] of N.clock) { if (n === MARK[0]) for (let k = 0; k < 12; k++) hurt.push([s + len + 1 + (k >> 1), 2 + (k % 2) * 3, 600, spell(n), 0, 0]); if (n === MARK[1]) for (let k = 0; k < 4; k++) hurt.push([s + len + 3 + (k >> 1) * 3, 3 + (k % 2) * 3, 950, spell(n), 0, 0]); if (FIRE.includes(n)) hurt.push([s + len, 0, 2100, spell(n), 0, 0]); }
    return { id: 'priestess', name: 'Priestess of the Eclipse', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Anara Chillwind', max: N.max, from: 0, to: LEN, died: true, at: Array.from({ length: LEN * 2 + 3 }, (_, k) => { const t = k / 2 - 1; return [t, ...put(...bossAt(t)), -2.2, 1]; }) }], raid, spells: S, hits, heals: [], hurt, casts: [], summons: [], chase: [], press: [], power: [], auras: [] };
  },

  lap: (P, end) => ({ from: Math.max(5, end - 40), gap: 0 }), // only for whom the others hit; where they stand is up to `seat`
  prepare({ P, D, plan, LEN, MORE, again, all, me, victims }) {
    D.units = [{ ...P.units[0], to: LEN + MORE, died: false, at: again(P.units[0].at, true) }]; D.auras = []; plan.end = LEN - 2;
    plan.hits = plan.hits.map((h) => { const q = h.slice(); q[7] = 0; return q; }); const N = nums(); if (N !== NOW) plan.pool[0] = Math.round(plan.pool[0] * N.max / NOW.max);
    // What the healers have to make up for, in her first week: as much more as her blows were stronger and hit more people
    if (N !== NOW) { const more = { [MARK[0]]: N.sum[0] / NOW.sum[0] * 2, [MARK[1]]: N.sum[1] / NOW.sum[1], [FIRE[0]]: N.fire[0] / NOW.fire[0], [VENT[0]]: N.vent[0] / NOW.vent[0], [BLAST[0]]: 1.9, [BLAST[1]]: 1.9, [FALL]: N.fall / NOW.fall, [HOLE]: N.hole / N.beat / NOW.hole }; plan.hurt = plan.hurt.map((h) => { const k = more[P.spells[h[3]]]; if (!k) return h; const q = h.slice(); q[2] *= k; return q; }); }
    // Her spells, as often as the fight is long. The replay's engine moves her and draws what comes with them, so it gets this clock instead of the log's.
    plan.clock = []; all.length = 0; const ends = LEN + MORE - 6;
    for (let k = 0; k * ROUND < ends; k++) for (const [n, at, len] of N.clock) { const s = k * ROUND + at, t = s + len; if (t > ends) continue; plan.clock.push({ n, s, t, k }); all.push([s, 'start', n, 0, null], [t, 'done', n, 0, null]); if (n === 'Astral Bulwark') D.auras.push([-1, n, t, s + 14.8, 0, -2, []]); }
    // Who it was in the log, for a fight after the log: whom a mark or a fire went to and for how long they had it, whom a star or a wave hit
    for (const q of plan.clock) { q.log = []; q.bad = []; if (q.t > LEN - 3) continue; if (MARK.includes(q.n) || FIRE.includes(q.n)) q.log = (P.auras || []).filter((a) => a[1] === q.n && a[0] >= 0 && Math.abs(a[2] - q.t) < 4).map((a) => ({ i: a[0], len: Math.min(a[3], LEN) - a[2] })); if (q.n === FALL) q.bad = victims(FALL, q.t + 1, q.t + 5); if (q.n === WAVE) q.waves = [4, 7, 10].map((d) => victims(WAVE, q.t + d - 1.4, q.t + d + 1.4)); }
    return /^$/;
  },

  sim(g, { wound, wrong, thrown, near, living, clumsy, pos, tell, any }) {
    const R = REPLAY, { cl, ease, lerp } = R, { F, plan, me } = g, { units, raid } = F, boss = units[0], all = raid.map((_, i) => i), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .8 + Math.random() * .2, tankish = (i) => raid[i].role === 'tank', made = raid.some((r) => r.made);
    const N = nums(), EXPULSION = N.out, E = R.eclipse, LISTS = ['spots', 'marks', 'fires', 'bursts', 'vents', 'drops'];
    const own = (t) => g.calm || made || t > plan.end; // the others go by what is right here, not by where the log has them
    const mixed = (l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [o[i], o[k]] = [o[k], o[i]]; } return o; };
    const reset = () => {
      for (const k of LISTS) E[k].length = 0; Object.assign(g, { spells: plan.clock.map((q) => ({ ...q })), away: null, back: null, soaks: { star: 0, void: 0, core: 0, hole: 0 }, hole: null, slow: false, open: false, lap: -1, nook: {}, at: [], lean: { x: 0, z: 0, tx: 0, tz: 0, next: 0 }, keeper: undefined, seats: raid.map(() => ({ x: 0, z: 0, s: null })), homes: { x: 0, z: 0, s: null } });
    };

    // ---- where everybody is ----
    // The log's second that fits this one: the same part of a round if the log has it, else the last half minute back and forth
    const stage = (t) => { const e = plan.end; if (t <= e) return t; const p = t % ROUND; if (p > 12 && p < e) return p; const span = Math.min(30, e - 12), w = (t - e) % (2 * span); return p < 12 && e > 30 ? 12 : e - (w < span ? w : 2 * span - w); };
    const glide = (q, t, p, v) => { const s = stage(t); if (q.s !== null && Math.abs(s - q.s) > 1.2) { q.x = q.at.x - p.x; q.z = q.at.z - p.z; } q.s = s; const d = Math.hypot(q.x, q.z), k = d ? Math.max(0, 1 - v * (g.dt || 0) / d) : 0; q.x *= k; q.z *= k; q.at = { x: p.x + q.x, z: p.z + q.z }; return { ...p, ...q.at }; };
    // The tanks don't leave her in a star or a void, and those who hit her go along. Not where it is all as in the log.
    const foul = (x, z, t) => E.spots.reduce((n, q) => n + Math.max(0, (q.dark ? VOIDS : E.wide(q, t) + .6) + 4.5 - Math.hypot(q.x - x, q.z - z)), g.hole && t < g.hole.to ? Math.max(0, CORE + 12 - Math.hypot(MID.x - x, MID.z - z)) : 0);
    function steer(t) {
      const q = g.lean; if (g.tank || t < 0) return; const b = F.at(boss.g, stage(t));
      if (!own(t) || resting(t)) q.tx = q.tz = 0; else if (t >= q.next) { q.next = t + .5; if (!foul(b.x, b.z, t)) q.tx = q.tz = 0; else if (foul(b.x + q.tx, b.z + q.tz, t) > 0) { let low = 1e9; for (let r = 0; r < 40; r += 4) for (let k = 0; k < (r ? 16 : 1); k++) { const a = k / 16 * TAU, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, [X, Z] = keep(x, z, 6), cost = foul(X, Z, t) * 3 + Math.hypot(X - b.x, Z - b.z) * .3 + Math.hypot(X - b.x - q.x, Z - b.z - q.z) * .3; if (cost < low) { low = cost; q.tx = X - b.x; q.tz = Z - b.z; } } } }
      const dx = q.tx - q.x, dz = q.tz - q.z, d = Math.hypot(dx, dz), k = d ? Math.min(1, 5 * (g.dt || 0) / d) : 0; q.x += dx * k; q.z += dz * k;
    }
    const seat = (i, t) => { const p = t <= plan.end ? F.at(raid[i].g, t) : glide(g.seats[i], t, F.at(raid[i].g, stage(t)), 7), q = g.lean; if ((q.x || q.z) && /tank|melee/.test(raid[i].role)) { const b = F.at(boss.g, stage(t)), k = 1 - ease((dist(p, b) - 9) / 6); if (k > 0) { p.x += q.x * k; p.z += q.z * k; } } [p.x, p.z] = out(p.x, p.z); g.at[i] = p; return p; }, home = (u, t) => (t <= plan.end ? F.at(boss.g, t) : F.at(boss.g, stage(t)));
    // ---- below the ramp, out of the Cascade's sight ----
    // Jack: in her first week everybody hides, since then nobody, unless there are very few healers (one for ten or fewer raiders, two for twenty). His logs agree: all 20 were below the ramp then, nobody in two of the three later kills.
    const shy = () => N === FIRST || living().filter((i) => raid[i].role === 'healer').length <= Math.max(1, Math.round(raid.length / 10));
    // Out of the ramp's solid half by the shortest way
    const out = (x, z) => { const { x0, x1, foot, under: u } = E.RAMP, l = [x - x0 + 1, x1 + 1 - x, foot + .8 - z, z - u + 1], n = Math.min(...l); if (n <= 0) return [x, z]; const k = l.indexOf(n); return [x + (k ? k === 1 ? n : 0 : -n), z + (k === 2 ? n : k === 3 ? -n : 0)]; };
    // Nobody can walk through the ramp's solid half, so they go round it on whichever side is shorter: the next corner on the way from p to q
    const BOX = { a: E.RAMP.x0 - 1.6, b: E.RAMP.x1 + 1.6, c: E.RAMP.under - 1.6, d: E.RAMP.foot + 1.2 };
    const blocked = (p, q) => { let lo = 0, hi = 1; for (const [o, d, m, n] of [[p.x, q.x - p.x, BOX.a, BOX.b], [p.z, q.z - p.z, BOX.c, BOX.d]]) { if (Math.abs(d) < 1e-6) { if (o <= m || o >= n) return false; continue; } const u = (m - o) / d, v = (n - o) / d; lo = Math.max(lo, Math.min(u, v)); hi = Math.min(hi, Math.max(u, v)); } return lo < hi; };
    function way(p, q) {
      if (!blocked(p, q)) return q; if (p.x > BOX.a && p.x < BOX.b && p.z > BOX.c && p.z < BOX.d) return { x: p.x < MID.x ? BOX.a - .5 : BOX.b + .5, z: p.z };
      let best = q, low = 1e9; for (const x of [BOX.a - .6, BOX.b + .6]) { const f = { x, z: BOX.d + .6 }, b = { x, z: BOX.c - .6 }; for (const l of [[f], [b], [f, b], [b, f]]) { let at = p, n = 0; for (const c of [...l, q]) { if (blocked(at, c)) n += 1e6; n += dist(at, c); at = c; } if (n < low) { low = n; best = l[0]; } } } return best;
    }
    const RUN = [-4.4, 1.6, 10.2]; // when they set out, as seconds from the end of the cast, how far apart, and when it is over
    // Where nobody hides, neither do those who did in the log: they stay with her in the middle
    function stay(i, t, c) {
      if (i === me) return; const m = g.mates[i], k = Math.floor(t / ROUND) + ' ' + i; if (g.nook[k] === undefined) {
        const w = F.at(raid[i].g, stage(t - c + 72)), near = /tank|melee/.test(raid[i].role); g.nook[k] = null; if (w.z < -24 && Math.abs(w.x - MID.x) < 19) for (let n = 0; n < 12; n++) { const a = -PI * (.05 + .9 * R.hash(i * 2.3 + n)), r = near ? 4.3 : 17 + R.hash(i * 5.1 + n) * 7, [x, z] = keep(MID.x + Math.cos(a) * r, MID.z - Math.sin(a) * r, 2); g.nook[k] = { x, z }; if (!E.spots.some((q) => Math.hypot(q.x - x, q.z - z) < (q.dark ? VOIDS : E.wide(q, t)) + 2)) break; }
      }
      if (g.nook[k] && (!m.lure || m.lure.by) && !m.fly) m.lure = { q: way({ x: m.wx ?? m.x, z: m.wz ?? m.z }, g.nook[k]), to: t + .3, by: true, kept: t };
    }
    function hide(t) {
      const c = t % ROUND; if (g.open && own(t) && c > 59.5 && c < 79.5) for (const i of living()) stay(i, t, c);
      for (const i of living()) { const m = i !== me && g.mates[i], h = m && g.at[i]; if (!h || m.lure && (!m.lure.by || m.lure.kept === t) || m.fly || m.root > t || m.wx === undefined) continue; const p = { x: m.wx, z: m.wz }, w = way(p, h); m.lure = w === h ? null : { q: w, to: t + .3, by: true }; } // whoever's place is on its other side
      const n = Math.floor((t - 58) / ROUND); if (n !== g.lap) { g.lap = n; g.open = n >= 0 && !shy(); } const q = !g.open && own(t) && g.spells.find((w) => w.n === WAVE && t >= w.t + RUN[0] && t < w.t + 20); if (!q) return;
      for (const i of living()) {
        if (i === me || R.hash(i * 1.9) * RUN[1] > t - q.t - RUN[0] || t < q.t && E.marks.some((w) => w.who === i && w.to > t)) continue; const m = g.mates[i], p = { x: m.wx ?? m.x, z: m.wz ?? m.z }, s = q.spot || (q.spot = {}), u = s[i] || (s[i] = { x: 8 + R.hash(i * 7.3) * 14, z: -31.5 - R.hash(i * 4.7) * 7 });
        if (t < q.t + RUN[2] + R.hash(i * 3.1) * .8) { m.lure = { q: way(p, u), to: t + .3 }; u.in = true; continue; } if (!u.in || u.out) continue; const h = g.at[i] || p, w = way(p, h); if (w === h && p.z > BOX.d || dist(p, h) < 2) { u.out = true; m.lure = null; } else m.lure = { q: w, to: t + .3 };
      }
    }
    const resting = (t) => { const p = t % ROUND; return t > 0 && AWAY.some(([a, b]) => p >= a && p < b); };
    // For the Cascade and the Singularity's cast she goes to the middle, and then back to the fight.
    function where(t, p) {
      if (!g.tank && t > plan.end) { const q = glide(g.homes, t, F.at(boss.g, stage(t)), 6); p.x = q.x; p.z = q.z; }
      if (t < 0) return p; if (!g.tank) { steer(t); p.x += g.lean.x; p.z += g.lean.z; } if (resting(t)) { if (!g.away) g.away = { t, x: (g.boss || p).x, z: (g.boss || p).z }; const k = ease((t - g.away.t) / 1); p.x = lerp(g.away.x, MID.x, k); p.z = lerp(g.away.z, MID.z, k); p.v = 0; g.back = t; return p; }
      g.away = null; if (g.back && !g.tank) { const k = ease((t - g.back) / 2.5); if (k < 1) { p.x = lerp(MID.x, p.x, k); p.z = lerp(MID.z, p.z, k); } else g.back = null; }
      if (!g.tank && g.keeper >= 0 && living().includes(g.keeper) && dist(pos(g.keeper), p) < 9) { const w = pos(g.keeper), was = (g.boss || p).f; p.f = R.turn(was, Math.atan2(-(w.z - p.z), w.x - p.x), Math.min(1, (g.dt || 0) * 6)); } return p;
    }

    // ---- harm ----
    const struck = (i, n, by, big = true) => { const k = n * soak(); if (i === me) return wound(k, by, big, !big); const m = g.mates[i]; if (m.dead) return; if (g.H) return g.H.hurt(i, k, by); tell({ mate: i, n: Math.round(k), name: by, big }); if (!tankish(i)) m.hurt = Math.min(g.flawless ? .6 : g.random ? .97 : .4, m.hurt + k * (big ? 1 : .6) / raid[i].max); };
    const alone = (i, r) => !living().some((k) => k !== i && dist(pos(k), pos(i)) < r);
    // The player is on it: somebody with a dispel can take it off sooner (a priest's own, priest.js)
    const gone = (i, name) => (i === me ? !g.P.ills[name] : !!g.H && !g.on[i][name]);
    const lift = (i, name) => { if (i === me) delete g.P.ills[name]; else if (g.H) g.H.off(i, name); };

    // A place for what a mark leaves: far from her and from where she will be, clear of the ramp and the middle, near the wall, and not too far to run
    function dump(i, dark) {
      const p = pos(i), t = g.t, path = [0, 15, 30, 45, 60].map((d) => home(0, t + d)), taken = E.marks.filter((m) => m.to > t && m.q && m.who !== i).map((m) => m.q); let best = p, top = -1e9;
      for (let k = 0; k < 60; k++) { const a = Math.random() * TAU, d = 14 + Math.random() * 30, [x, z] = keep(MID.x + Math.cos(a) * d, 6 - Math.sin(a) * d, 3), s = { x, z }, run = dist(p, s); if (run > 34 || dist(s, { x: 15, z: -34 }) < (dark ? 27 : 20) || blocked(p, s)) continue;
        const v = Math.min(dark ? 20 : 15, dist(s, g.boss), ...path.map((q) => dist(s, q) + 2)) * 3 + Math.min(20, dist(s, MID)) * 1.5 + Math.min(38, dist(s, { x: 15, z: 6 })) * .6 + Math.min(8, ...taken.map((q) => dist(q, s))) + Math.min(9, ...living().filter((j) => j !== i).map((j) => dist(pos(j), s))) * 1.2 - run * .7; if (v > top) { top = v; best = s; } }
      return best;
    }

    // Where a burning tank runs: away from everybody (Jack), so that nobody is in reach as it is dispelled, and not through the others if there is another way.
    function flee(i) {
      const p = pos(i), t = g.t, l = living().filter((k) => k !== i).map(pos), R = EXPULSION + 2; let best = p, low = 1e9;
      for (let r = 8; r <= 48; r += 4) for (let k = 0; k < 32; k++) {
        const a = k / 32 * TAU, [x, z] = keep(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 2), s = { x, z }, run = dist(p, s) || 1, ux = (x - p.x) / run, uz = (z - p.z) / run; if (dist(s, { x: 15, z: -34 }) < 16 || blocked(p, s)) continue; let cost = run * .5 + Math.max(0, run - 30) * 2;
        for (const q of l) { const d = dist(q, s), along = (q.x - p.x) * ux + (q.z - p.z) * uz; if (d < R) cost += 25 + (R - d); else if (d < VENTING + 1) cost += 4; if (along > 6 && along < run && Math.abs((q.x - p.x) * uz - (q.z - p.z) * ux) < 5) cost += 5; }
        for (const q of E.spots) if (dist(q, s) < (q.dark ? VOIDS : E.wide(q, t)) + 1) cost += 30; if (cost < low) { low = cost; best = s; }
      }
      return best;
    }

    // ---- Lunar and Umbral Mark ----
    function marks(q, t) {
      const dark = q.n === MARK[1] ? 1 : 0, MANY = Math.max(2, Math.round(raid.length * N.many[dark] / 20)), l = living().filter((i) => !tankish(i)), rest = mixed(g.targets(10).filter((i) => i !== me && !tankish(i))), log = !g.random && q.log.filter((w) => l.includes(w.i)); let got = log && log.length ? log.map((w) => w.i) : rest.slice(0, MANY); for (const i of rest) if (N !== NOW && got.length < MANY && !got.includes(i)) got.push(i);
      if (l.includes(me) && !got.includes(me) && !g.lucky && Math.random() < (log && log.length ? YOU * .7 : YOU)) { if (got.length >= MANY) got[0] = me; else got.push(me); }
      for (const i of got) {
        const w = { who: i, from: t, to: 1e9, dark, name: q.n, ...(dark ? E.VIOLET : E.BLUE), n: 0 }; E.marks.push(w); const len = log && log.find((o) => o.i === i);
        if (i === me) { g.P.ills[q.n] = { from: t, to: 1e9 /* until it is dispelled */, next: t + EVERY[dark], every: EVERY[dark], n: N.sum[dark] * .9, art: G.BOSSES.priestess.art[q.n], magic: 1 }; tell({ me: true, word: dark ? 'Mark: to the edge' : 'Mark: run out', name: '', big: true }); w.late = t + (g.calm ? LONG : 3.5 + Math.random() * 3.5); g.asked(q.n, { to: t + 12, ok: () => (w.spot ? dist(w.spot, w.her) > (dark ? 15 : 9) && !w.hit : null) }); }
        else { if (g.H) g.H.aura(i, q.n, 1e9, { art: G.BOSSES.priestess.art[q.n], bad: 1, magic: 1, every: EVERY[dark], tick: (k) => g.H.hurt(k, N.sum[dark] * soak(), q.n) }); if (own(t) || !len) { w.q = dump(i, dark); w.late = t + LONG; g.mates[i].lure = { q: w.q, to: t + LONG + .2 }; } else w.late = t + Math.max(1.5, Math.min(12, len.len)); }
      }
    }
    function marked(w, t) {
      const p = pos(w.who), dead = !living().includes(w.who), age = t - w.from; if (!g.H && w.who !== me && !dead && age > (w.n + 1) * EVERY[w.dark]) { w.n++; struck(w.who, N.sum[w.dark], w.name, false); }
      const ready = w.who === me ? g.calm && age > 2.5 && dist(p, g.boss) > (w.dark ? 19 : 13) && alone(me, w.dark ? 9 : 5) : w.q && age > 2 && dist(p, w.q) < 1.6; if (!(dead || gone(w.who, w.name) || t >= w.late || ready)) return;
      w.to = t; lift(w.who, w.name); if (g.mates[w.who] && g.mates[w.who].lure && g.mates[w.who].lure.q === w.q) g.mates[w.who].lure = null;
      w.spot = { t, x: p.x, z: p.z, dark: !!w.dark, i: E.spots.length, of: w.who }; w.her = { x: g.boss.x, z: g.boss.z }; w.hit = living().some((i) => i !== w.who && dist(pos(i), p) < (w.dark ? 7 : 2.5)); E.spots.push(w.spot); if (w.dark && w.who === me) g.soaks.void = t + 1.5;
    }

    // ---- Lunar and Umbral Fire ----
    const burning = () => E.fires.find((f) => f.to > g.t);
    function fire(q, t) {
      const dark = q.n === FIRE[1] ? 1 : 0, l = living(), i = q.who = g.tank ? g.holder(0) : l.includes(g.keeper) ? g.keeper : g.tanks()[0]; if (i === undefined || i < 0 || !l.includes(i)) return; const other = l.find((k) => k !== i && tankish(k)), log = !g.calm && !made && i !== me && q.log.find((w) => w.i === i);
      const f = { who: i, from: t, to: 1e9, dark, name: q.n, other, next: t + 4 }; E.fires.push(f); struck(i, N.fire[dark], q.n);
      if (i === me) { g.P.ills[q.n] = { from: t, to: t + 20, art: 9835, magic: 1, long: 20 }; f.late = t + (other === undefined ? 3 : 9); tell({ me: true, word: other === undefined ? 'You burn' : 'You burn: run out', name: '', big: true }); if (other !== undefined) { g.tank.lose(0); g.tank.give(0, other, 6); } g.asked(q.n, { to: t + 11, ok: () => (f.burst === undefined ? null : f.burst < 1 && !f.vented) }); }
      else {
        if (g.H) g.H.aura(i, q.n, 20, { art: 9835, bad: 1, magic: 1 }); if (other === undefined) f.late = t + 3 + Math.random(); else if (log) f.late = t + Math.max(2, Math.min(15, log.len)); else { f.late = t + 9; f.q = flee(i); f.v = 0; if (other !== me) g.mates[i].lure = { q: f.q, to: t + 9.2 }; }
        if (g.tank && other === me) { tell({ me: true, word: 'Taunt now', name: '', big: true }); g.asked(q.n, { to: t + 4, ok: () => g.holder(0) === me }); } else if (near(g.P, pos(i), EXPULSION + 2)) g.asked(BLAST[dark], { to: f.late + .2, one: true }); if (other !== undefined && other !== me) g.keeper = other;
      }
    }
    function burn(f, t) {
      const i = f.who, p = pos(i), dead = !living().includes(i); f.x = p.x; f.z = p.z; if (g.tank && f.other === me && f.q && !f.off && g.holder(0) !== i && !dead) { f.off = true; f.q = flee(i); g.mates[i].lure = { q: f.q, to: t + 8 }; f.late = t + 8; }
      if (!dead && t >= f.next) { f.next += 4; E.vents.push({ t, x: p.x, z: p.z, dark: f.dark }); for (const k of living()) if (k !== i && dist(pos(k), p) < VENTING) { f.vented = true; struck(k, N.vent[f.dark], VENT[f.dark]); } }
      const clear = alone(i, VENTING + 1), ready = f.other !== undefined && t > f.from + 2 && (i === me ? alone(i, EXPULSION + 2) && (clear || t > f.next - .5) : f.q && (clear || (dist(p, f.q) < 1.6 || t > f.next - .5) && alone(i, EXPULSION + 1) || dist(p, f.q) < 1.6 && t > f.next - .5)); if (!(dead || gone(i, f.name) || t >= f.late || ready)) return;
      f.to = t; lift(i, f.name); if (g.mates[i] && g.mates[i].lure && g.mates[i].lure.q === f.q) g.mates[i].lure = null; if (dead) return; E.bursts.push({ t, x: p.x, z: p.z, dark: f.dark, r: EXPULSION }); g.shake = { at: g.now, k: .35 }; f.burst = 0; for (const k of living()) if (dist(pos(k), p) < EXPULSION) { if (k !== i) f.burst++; struck(k, N.blast[f.dark] * (k === i ? .5 : 1), BLAST[f.dark]); }
    }

    // ---- Starfall, Lunar Cascade, Singularity ----
    function fall(q, t) { // one where each raider stands now; nothing on the floor tells
      const l = living(); q.stars = l.map((i) => ({ x: pos(i).x, z: pos(i).z, t: t + 3, r: LAND, hit: true })); E.drops.push(...q.stars); q.react = l.filter((i) => i !== me).map((i) => ({ i, t: t + .3 + Math.random() * .7 })); q.stay = own(t) ? [] : q.bad.slice(); if (!g.P.dead) g.asked(FALL, { to: t + 3.3 });
    }
    // The others walk to the nearest spot where no star comes down
    function dodge(q, t) {
      if (!own(t)) return; q.react = q.react.filter((w) => { if (t < w.t) return true; const m = g.mates[w.i]; if (m.dead || m.lure || m.root > t) return false; if (g.astray && Math.random() < g.often(.1)) { q.stay.push(w.i); return false; }
        const free = (x, z) => q.stars.every((s) => Math.hypot(s.x - x, s.z - z) > LAND + .6) && E.spots.every((s) => Math.hypot(s.x - x, s.z - z) > (s.dark ? VOIDS : E.wide(s, t)) + .5); if (free(m.x, m.z)) return false;
        for (let r = 1.5; r < 18; r += 1.5) for (let k = 0; k < 16; k++) { const a = (k + w.i * 5) / 16 * TAU, [x, z] = keep(m.x + Math.cos(a) * r, m.z + Math.sin(a) * r, 1.5); if (free(x, z) && !blocked(m, { x, z })) { m.lure = { q: { x, z }, to: q.t + 3.1 }; return false; } } return false; });
    }
    function wave(q, t, k) {
      g.shake = { at: g.now, k: .9 }; const bad = q.waves && !own(t) && q.waves[k], sheltered = (i) => (i !== me && bad ? !bad.includes(i) : under(pos(i)) && !(i === me && g.P.y > 2.5));
      for (const i of living()) { if (sheltered(i)) continue; struck(i, 1490, WAVE); if (i === me) { q.wet = true; thrown(MID, 13, .9); } else if (!bad && g.mates[i].root < t) { const m = g.mates[i], d = dist(m, MID) || 1; m.fly = { t, x: (m.x - MID.x) / d * 9, z: (m.z - MID.z) / d * 9 }; } }
    }
    function tick(t) {
      if (t < 0) return; const P = g.P; if (g.keeper === undefined || !living().includes(g.keeper)) g.keeper = g.tanks()[0] ?? -1;
      hide(t);
      for (const q of g.spells) {
        if (t < q.s || q.over) continue;
        if (!q.on) { q.on = true; if (q.n === WAVE) { if (!P.dead && !g.open) g.asked(WAVE, { to: q.t + 10.1, ok: () => !q.wet }); } }
        if (t < q.t) continue; if (!q.cast) { q.cast = true; if (MARK.includes(q.n)) marks(q, t); else if (FIRE.includes(q.n)) fire(q, t); else if (q.n === FALL) fall(q, t); else if (q.n === HOLE) { g.hole = { t, to: t + 15, n: 0 }; if (!P.dead) g.asked(HOLE, { to: t + 15.1, ok: () => !(g.hole && g.hole.hit) }); } }
        if (q.n === FALL) { dodge(q, t); if (t >= q.t + 3) { q.over = true; g.shake = { at: g.now, k: .35 }; for (let k = Math.min(2, q.stars.filter((s) => near(P, s, LAND)).length); k > 0; k--) wound(N.fall * soak(), FALL, true); for (const i of q.stay) wrong(i, .35, FALL); } }
        else if (q.n === WAVE) { const k = q.done || 0; if (t >= q.t + 4 + k * 3) { q.done = k + 1; wave(q, t, k); if (k > 1) q.over = true; } }
        else q.over = true;
      }
      for (const w of E.marks) if (w.to > t) marked(w, t); for (const f of E.fires) if (f.to > t) burn(f, t);
      // what lies on the floor, for the player; the others keep out of it or are where the log has them
      const S = g.soaks, stars = E.spots.filter((q) => !q.dark && near(P, q, E.wide(q, t))).length, voids = E.spots.filter((q) => q.dark && near(P, q, VOIDS)), on = !P.dead; g.slow = stars > 0;
      if (stars && on) { P.ills[STAR] = { from: t, to: t + .2, art: 10202, bare: true }; if (t >= S.star) { S.star = t + 2; wound(515 * stars * soak(), STAR, false, true); } }
      if (voids.length && on) { P.ills[VOID] = { from: t, to: t + .2, art: 1294914, bare: true }; if (t >= S.void) { S.void = t + 2; wound(515 * voids.length * soak(), VOID, false, true); } if (t >= S.core && voids.some((q) => near(P, q, HEART) && t > q.t + 1.5)) { S.core = t + 1.4; wound(3907 * soak(), WELL, true); } }
      const h = g.hole; if (h && t < h.to) { if (t >= h.t + (h.n + 1) * N.beat) { h.n++; for (const i of living()) struck(i, N.hole, HOLE, false); } if (t >= S.hole && near(P, MID, CORE) && on) { S.hole = t + 4.7; h.hit = true; wound(3907 * soak(), HOLE, true); } } else if (h && t > h.to + .5) g.hole = null;
    }

    // ---- the floor: as far as the wall, round the ramp and as far as the temple behind it ----
    function keep(x, z, m = 0) {
      const d = Math.hypot(x, z), max = R.edge(Math.atan2(-z, x)) - 2 - m; if (d > max && !(z < -18 && x > SIDE[0] + m && x < SIDE[1] - m)) { if (z < -18 && x > SIDE[0] + m - 1.5 && x < SIDE[1] - m + 1.5) x = cl(x, SIDE[0] + m + .01, SIDE[1] - m - .01); else { x *= max / d; z *= max / d; } }
      const w = Math.hypot(x - TEMPLE.x, z - TEMPLE.z), r = TEMPLE.r + Math.min(m, 1); if (w < r) { x = TEMPLE.x + (x - TEMPLE.x) * r / w; z = TEMPLE.z + (z - TEMPLE.z) * r / w; }
      if (m) [x, z] = out(x, z); // others go round its solid half; only the player walks up
      return [x, z];
    }
    const pulls = (p, t) => { let x = 0, z = 0; const to = (q, v) => { const d = dist(p, q); if (d > .4) { x += (q.x - p.x) / d * v; z += (q.z - p.z) / d * v; } }; if (g.hole && t >= g.hole.t && t < g.hole.to) to(MID, PULL); for (const q of E.spots) if (q.dark && t > q.t + .5 && dist(p, q) < VOIDS) to(q, 1); return x || z ? [x, z] : null; };
    function dangers(t) {
      const l = E.spots.map((q) => ({ q, r: (q.dark ? VOIDS : E.wide(q, t)) + .8, bad: [], anyhow: true, cross: true, dare: { soak: 515, every: 2, by: q.dark ? VOID : STAR, r: q.dark ? VOIDS : E.wide(q, t) } }));
      const p = t % ROUND; if (t > ROUND - 3 && (p > 139.4 || p < 14.4)) l.push({ q: MID, r: CORE + 6, bad: [], anyhow: true }); const f = burning(); if (f && f.other === undefined && t > f.from + .6) for (const i of all) if (i !== f.who && i !== me) l.push({ q: pos(f.who), r: EXPULSION + 1, bad: [], only: i, slip: { key: f } });
      // whoever stands where the burning tank is running to makes room
      if (f && f.q && f.who !== me && g.mates[f.who].lure) for (const i of all) if (i !== f.who && i !== me) l.push({ q: f.q, r: EXPULSION + 1.5, bad: [], only: i, slip: false }); return l;
    }
    return { reset, where, tick, keep, dangers, seat, home, resting, holds: (u, t) => resting(t), drag: (t) => (g.P.air ? null : pulls(g.P, t)), pace: () => (g.slow ? .9 : 1), away: () => false, up: () => false, minor: () => false, takes: () => 1, busy: () => false, casts: () => [],
      lit: () => new Set([...E.marks, ...E.fires].filter((w) => w.to > g.t).map((w) => w.who)),
      ill: (i) => (i === me || g.H ? [] : [...E.marks, ...E.fires].filter((w) => w.to > g.t && w.who === i).map((w) => G.BOSSES.priestess.art[w.name])),
      won: () => { const t = g.t; for (const w of [...E.marks, ...E.fires]) w.to = Math.min(w.to, t); E.drops = E.drops; for (let i = E.drops.length - 1; i >= 0; i--) if (E.drops[i].t > t) E.drops.splice(i, 1); g.hole = null; },
      edge: (x, z) => { const d = Math.hypot(x, z); return d > R.edge(Math.atan2(-z, x)) - 8 && !under({ x, z }) ? [x / d, z / d] : null; } };
  },

  // Nearly all of it is drawn by the replay's own fight.js, out of the lists filled above. Here only what a player has to see coming: how far a fire reaches, the shelter below the ramp, and in letters that Starfall is out (never where: nothing shows that).
  view(g, { marks, glow }) {
    const { cl, ease, hash } = REPLAY, E = REPLAY.eclipse, old = document.getElementById('fallen'), word = document.createElement('b'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (old) old.remove(); word.id = 'fallen'; word.setAttribute('aria-hidden', 'true'); word.textContent = FALL;
    word.style.cssText = "position:absolute;left:0;right:0;top:var(--warn);text-align:center;pointer-events:none;color:#ffd95a;font:700 52px/1.1 Philosopher,Georgia,serif;letter-spacing:.04em;-webkit-text-stroke:7px #04070d;paint-order:stroke fill;visibility:hidden"; document.getElementById('hud').before(word);
    const bar = document.createElement('i'), fill = document.createElement('i'), small = word.cloneNode(), early = G.boss.early; small.id = 'burning'; small.style.top = 'calc(var(--warn) - 42px)'; small.style.color = '#ffb27a'; word.before(small); const was = document.querySelectorAll('#burning'); if (was.length > 1) for (const e of was) if (e !== small) e.remove();
    bar.style.cssText = 'display:block;width:4.2em;height:.16em;margin:.18em auto 0;border:2px solid #04070d;border-radius:5px;background:#04070dcc;overflow:hidden'; fill.style.cssText = 'display:block;height:100%;background:#ffd95a;transform-origin:0 50%'; bar.append(fill); word.append(bar);
    // Starfall goes with her cast bar and is gone with it: that is when to step aside (Jack). In her first week it kills, so there it is as large as the other raid warnings. Gold: her dress, the snow and the stars are all blue and white.
    // A tank who gets her fire: a small one, for a moment.
    const pop = (e, s, len, px) => { e.style.fontSize = cl(innerWidth * px, px * 1000, px * 1400) + 'px'; e.style.opacity = cl((len - s) / .2); e.style.transform = `scale(${still ? 1 : 1 + (1 - ease(s / .18)) * .7})`; };
    function shout(t) {
      const on = !g.P.dead && g.over !== 'won', q = on && g.spells.find((w) => w.n === FALL && t >= w.s && t < w.t + .2), f = on && E.fires.findLast((w) => t >= w.from && t < w.from + 1.8); word.style.visibility = q ? 'visible' : 'hidden'; small.style.visibility = f ? 'visible' : 'hidden';
      if (q) { pop(word, t - q.s, q.t + .2 - q.s, early ? .046 : .034); fill.style.transform = `scaleX(${cl((t - q.s) / (q.t - q.s))})`; }
      if (f) { const say = `${f.name} on ${f.who === g.me ? 'you' : g.F.raid[f.who].name}`; if (small.textContent !== say) small.textContent = say; pop(small, t - f.from, 1.8, .024); }
    }
    function draw(t, ctx) {
      shout(t);
      for (const q of g.spells) {
        if (q.n === WAVE && !g.open && t > q.s && t < q.t + 10.2) { const k = ease((t - q.s) * 2) * ease((q.t + 10.2 - t) * 2); for (const x of [8, 15, 22]) marks.put(x, -35.5, 6, 3, '#7dffb0', .7 * k); for (let i = 0; i < 70; i++) { const u = (t * .3 + hash(i)) % 1; glow.put(3.5 + hash(i + .3) * 23, u * 3.4, -41.5 + hash(i + .6) * 11.5, .45, i % 3 ? '#7dffb0' : '#ffffff', k * Math.sin(u * PI) * .9); } }
      }
      for (const q of E.drops) if (t < q.t) marks.hint(q.x, q.z, q.r, 0, '#7f9dff', .8, cl(1 - (q.t - t) / LAND));
      for (const f of E.fires) if (t < f.to) { const p = ctx.p[f.who], c = f.dark ? '#b04dff' : '#58c0ff'; marks.hint(p.x, p.z, VENTING, 1, c, .55, .1); marks.put(p.x, p.z, nums().out, 0, '#ff5a6a', .5, cl((t - f.from) / (Math.min(f.late, f.from + 9) - f.from))); }
      for (const w of E.marks) if (t < w.to && w.who === g.me) { const p = ctx.p[w.who]; marks.hint(p.x, p.z, w.dark ? VOIDS : 3, 1, '#ffffff', .8, .12); }
    }
    // The camera stays within the wall of the room, out of the temple and on the player's side of the ramp
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch), v = Math.sin(look.pitch); for (let k = 1; k <= 24; k++) { const w = d * k / 24, x = look.x - c * h * w, z = look.z - s * h * w, y = look.y + 2.7 + v * w; if (E.onRamp(x, z) && y < E.slope(z) + .5 && (z > E.RAMP.under || y > E.slope(z) - 1.3) || Math.hypot(x - TEMPLE.x, z - TEMPLE.z) < 25.2 || Math.hypot(x, z) > REPLAY.edge(Math.atan2(-z, x)) + 7 && !(z < -20 && x > SIDE[0] - 5 && x < SIDE[1] + 5)) return Math.max(2.5, d * (k - 1) / 24); } return d; };
    return { draw, reach };
  },
};
// The same fight as it was in her first week. `kin` = whose model and replay it goes by, `tag` stands on its picture in the opening screen.
G.BOSSES['priestess-first'] = { ...G.BOSSES.priestess, id: 'priestess-first', kin: 'priestess', early: true, tag: 'Pre-nerf', name: 'Priestess of the Eclipse, pre-nerf', health: (P) => Math.round(P.hits.reduce((n, h) => n + (h[0] <= P.len ? h[2] : 0), 0) * FIRST.max / NOW.max) };
})(globalThis.GAME = globalThis.GAME || {});
