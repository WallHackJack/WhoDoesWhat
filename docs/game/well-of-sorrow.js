// The Well of Sorrow: everything only it does (what a boss's file has to have is said in sonya.js). When it casts comes from the pull; whom it picks, its Tears and their puddles are the game's own (g.spawn in sim.js).
// Out of one night's kill of 2:13 (Dec 30), before a raider's resistances:
//   It has 842,098 health and never leaves its pond. Melee hit it from up to 13 yards off its middle. It swings every 2 seconds for 2,750 before armor.
//   Power Overwhelming: 3 seconds of casting every 30.5, on three raiders who don't have it, tanks and healers too. One more stack every 3 seconds without end (40 at most in the log). Everything is free, 3% more haste a stack; each new stack hurts the carrier and everybody close by for 28 times the stacks.
//     Casters' global cooldown gets no shorter than a second, and that of blows doesn't change; swings get quicker.
//   Summon Tears: three Corrupted Tears every 40.6 seconds, thrown 8 to 16 yards out, 9,999 health each. They swing for 1,170 before armor every 2 seconds, at anybody first, until a tank has them. The raid took 17 to 56 seconds for three.
//     Where one dies there is a puddle of some 5 yards for 21 seconds, and it takes Power Overwhelming off.
//   Merciless Flood: 2 seconds of casting every 28.7, 1,330 to 1,450 Frost on everybody. Hydraulic Press: 3,349 on whoever has it, every 18.
// Out of guides (Warcraft Tavern, Conquest Capped, Method, warcraft.wiki.gg), as the log doesn't show it: whoever has been washed can't get it again for 30 seconds; a puddle is for one raider only; it reaches 8 yards; under 30% nobody bothers to wash any more (here under 20%, as the fight lasts longer);
//   Violent Swell, when nobody is near enough for its fists: 937 Frost on everybody, over and over. Berserk at 5:00: two and a half times as fast.
// Guesses: that a puddle dries up with the one it washes, that one has to stand in it for almost a second (so that one at the player's feet can still be left), how fast Tears run (6 yards a second), how long the tanks take to pick them up, what comes after the log's end (it all goes on at the same pace), when teammates wash (18 to 20 stacks if they know better, as guides say, later if not), and that the player has had it by the second time.
// Before the nerfs (Dec 10, 15 and 16): FIRST, out of one wipe on opening night, Dec 9 (2:13, 71% left). 1,052,623 health, a stack of Power Overwhelming 52, Merciless Flood 1,800 to 1,950, Violent Swell 1,115, Tears 13,887 health and 1,570 a swing, the Well's own blows a third harder, Berserk a minute sooner (Blizzard's notes). Times and Hydraulic Press were as now.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3483, HOME = [-4.3, 11.6], MID = [-4, 10.2], PO = 'Power Overwhelming', TEAR = 'Corrupted Tear', NEAR = 8, WIDE = 5, LAST = 21, STACK = 3, SOAK = .8, SAFE = 30, REACH = 13, FAR = 40, YOU = .3; // YOU: how often a Tear goes for the player first
const NOW = { max: 842098, tear: 9999, stack: 28, soon: 1, flood: [1330, 120], swell: 937, bite: [1170, 690], berserk: 300, blow: 1, adds: 7e4 }, FIRST = { max: 1052623, tear: 13887, stack: 52, soon: .68, flood: [1800, 150], swell: 1115, bite: [1570, 925], berserk: 240, blow: 1.33, adds: 9.7e4 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
// Of the pond, as in replay/fights/well-of-sorrow/fight.js: its rim and its water
const RIM = [[-12.1,5.1],[-11.2,2.3],[-9.5,1.6],[-7.9,1.6],[-5.7,2.4],[-2.0,1.4],[0.0,3.2],[3.0,3.4],[4.5,5.6],[4.2,7.4],[4.0,11.1],[3.2,14.1],[2.2,16.7],[0.5,17.9],[-3.5,17.9],[-3.5,18.9],[-4.9,19.5],[-9.8,17.6],[-11.8,17.4],[-12.9,16.8],[-14.6,12.8],[-13.4,8.9]], POND = [[-9.5,9.4],[-9.7,10.1],[-9.7,10.9],[-9.6,11.7],[-9.5,12.5],[-9.3,13.4],[-8.7,14.1],[-8.1,14.7],[-7.2,14.9],[-6.4,15.0],[-5.6,15.1],[-4.8,15.2],[-4.1,15.3],[-3.3,15.3],[-2.5,15.3],[-1.7,15.2],[-1.0,14.8],[-0.2,14.4],[0.1,13.6],[0.4,12.9],[0.8,12.2],[1.1,11.6],[1.4,10.9],[1.7,10.2],[1.7,9.4],[1.7,8.7],[1.7,7.9],[1.7,7.0],[1.3,6.3],[0.7,5.7],[0.2,5.1],[-0.7,5.0],[-1.5,4.9],[-2.2,4.9],[-2.9,5.0],[-3.5,5.1],[-4.1,5.2],[-4.6,5.2],[-5.2,5.2],[-5.8,5.2],[-6.5,5.1],[-7.4,5.1],[-7.8,5.7],[-8.2,6.2],[-8.6,6.8],[-8.8,7.4],[-9.0,8.1],[-9.3,8.7]];
const round = (l) => Array.from({ length: 120 }, (_, k) => { const a = k / 120 * TAU, dx = Math.cos(a), dz = Math.sin(a); let m = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length], x = p[0] - MID[0], z = p[1] - MID[1], ex = q[0] - p[0], ez = q[1] - p[1], D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) return; const t = (x * ez - z * ex) / D, u = (x * dz - z * dx) / D; if (t > 0 && u >= 0 && u <= 1) m = Math.max(m, t); }); return m; });
const OUT = round(RIM), IN = round(POND), along = (l, a) => { const q = ((a / TAU) % 1 + 1) % 1 * 120, i = Math.floor(q); return l[i] + (l[(i + 1) % 120] - l[i]) * (q - i); };
// What stands there: x, z, radius (the first four on the rim: the blue stones and the stump on the rim, two urns, the statue, a lamp)
const SOLID = [[-11.4, 12.5, 1.5], [-5, 17.6, 1.6], [.4, 16.1, 1.1], [-12.8, 14.9, 1.7], [-5.9, 24.2, .8], [7.7, 21.4, .8], [-31.5, -26.2, 1.6], [25.9, -15.7, 1]];
const wall = (x, z) => REPLAY.edge(Math.atan2(-z, x)), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
// The rim is a yard high and one can stand on it, or wade through the water inside it, which is ankle-deep; to the north a ramp leads up.
const ground = (x, z) => { const X = x - MID[0], Z = z - MID[1], d = Math.hypot(X, Z); if (d < 13) { const a = Math.atan2(Z, X); return REPLAY.ease((along(OUT, a) + .2 - d) / 1.1) - .75 * REPLAY.ease((along(IN, a) + .4 - d) / 1.6); } return x > -7.4 && x < 2.2 && z < -26 ? .3 * REPLAY.cl((-26 - z) / .8) + 2.2 * REPLAY.cl((-26 - z) / 29) : 0; };

(G.BOSSES = G.BOSSES || {})['well-of-sorrow'] = {
  tank: { blows: { 'Well of Sorrow': { every: 2, n: 2750 }, [TEAR]: { every: 2, n: 1170, own: true } }, heal: 1.25, magic: /^(Power Overwhelming|Merciless Flood|Hydraulic Press|Violent Swell)$/ },
  enc: ENC, id: 'well-of-sorrow', name: 'Well of Sorrow', raid: 'Barrow Deeps', files: [], reach: REACH, wade: 6, start: 11.5, dist: 22, from: { [TEAR]: TEAR },
  colors: { [PO]: '#b56bff', 'Merciless Flood': '#4db4ff' },
  art: { [PO]: 1293537, 'Merciless Flood': 1287773, 'Hydraulic Press': 1287773, 'Violent Swell': 1292145, [TEAR]: 1293400 },
  live: /^(Power Overwhelming|Merciless Flood|Hydraulic Press)$/, sure: /^(Power Overwhelming|Merciless Flood|Hydraulic Press)$/, unseen: { tanks: 130, rest: 30 }, // for healers: aimed by the game itself (healing.js)
  ground,

  // A pull nobody ever did, for a browser without one: its own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 133, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const far = [[1.35, 21], [2.1, 24], [.75, 20], [1.75, 29], [1, 27]], near = [.3, 2.6, 4.9];
    const raid = G.crew((i, role) => { const [a, r] = role === 'tank' ? [1.5 + i * .5, 10.5] : role === 'melee' ? [near[i - 2], 11.2] : far[i - 5], home = [HOME[0] + Math.cos(a) * r, HOME[1] - Math.sin(a) * r], from = [-6 + (i % 4) * 3, -19 - (i >> 2) * 3], o = [];
      for (let t = -1; t <= LEN; t += .5) { const k = role === 'melee' && i === 4 ? R.cl((t + 1) / 6) : R.cl((t + 1) / 4), x = R.lerp(from[0], home[0], k) + (i === 4 ? Math.sin(k * PI) * 14 : 0), z = R.lerp(from[1], home[1], k); o.push([t, ...put(x, z), Math.atan2(-(HOME[1] - z), HOME[0] - x), 1]); } return o; });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], auras = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = 2.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    const cast = (n, len, l) => l.forEach((t) => casts.push([t - len, 'start', n, 0, null], [t, 'done', n, 0, null])); cast(PO, 3, [14, 45.2, 75.6, 106]); cast('Merciless Flood', 2, [22.7, 51.5, 79.5, 108.7]); for (const t of [30.4, 71.4, 111.6]) casts.push([t, 'done', 'Summon Tears', 0, null]); casts.sort((a, b) => a[0] - b[0]);
    for (let t = 2; t < LEN; t += 2) if (R.hash(t * 1.7) > .25) hurt.push([t, 0, 850 + Math.round(450 * R.hash(t)), 0, 0, 0]); for (const t of [18.3, 37.4, 53.2, 76.3, 94.5, 112.8, 131.1]) hurt.push([t, 0, 2600, spell('Hydraulic Press'), 0, 0]);
    // Only for how much healing it needs: the game picks anew
    for (const t of [22.7, 51.5, 79.5, 108.7]) G.CREW.forEach((_, i) => hurt.push([t + i * .01, i, 1230, spell('Merciless Flood'), 0, 0])); [14, 45.2, 75.6, 106].forEach((t, k) => { for (let j = 0; j < 3; j++) { const i = (k * 3 + j) % 9 + 1; for (let n = 1; n <= 20 && t + n * 3 < LEN; n++) hurt.push([t + n * 3, i, Math.round(nums().stack * n * .9), spell(PO), 0, 0]); } });
    return { id: 'well-of-sorrow', name: 'Well of Sorrow', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Well of Sorrow', max: NOW.max, from: 0, to: LEN, died: true, at: [[-1, ...put(...HOME), 1.5, 1], [LEN, ...put(...HOME), 1.5, 1]] }], raid, spells: S, hits, heals: [], hurt: hurt.sort((a, b) => a[0] - b[0]), casts, summons: [], chase: [], press: [], power: [], auras };
  },

  lap: (P, end) => ({ from: Math.max(5, end - 61), gap: 0 }), // nobody has to be anywhere at a certain time: a slow kill has the last minute's places and hits again
  health: (P) => (nums() === NOW && P.units[0].max > 1e5 ? P.units[0].max : nums().max) + nums().adds, // its own, and about what the raid does to the Tears (out of the log)
  prepare({ P, D, plan, again, LEN, MORE, wrong, name }) {
    D.units = [{ ...P.units[0], to: LEN + MORE, died: false, at: again(P.units[0].at, true) }, ...Array.from({ length: 9 }, () => ({ name: TEAR, max: nums().tear, live: true }))]; D.auras = [];
    plan.hits = plan.hits.map((h) => { const q = h.slice(); q[7] = h[7] && P.units[h[7]] && P.units[h[7]].name === TEAR ? 1 : 0; return q; }); plan.loose = !plan.hits.some((h) => h[7]); plan.pool[0] = this.health(P) - nums().adds;
    plan.hurt = wrong.filter((h) => !(name(h) === 'Melee' && h[5] > 0)); // what the log's Tears did
    G.sorer(plan, P, { Melee: 1.33 });
    // The log's times, and after those its usual pace
    const to = LEN + MORE, went = (n) => P.casts.filter((c) => c[2] === n && c[1] === 'done' && c[0] > 0).map((c) => c[0]), row = (l, first, every) => { const o = []; for (const t of l) if (!o.length || t - o.at(-1) > 3) o.push(t); if (!o.length) o.push(first); while (o.at(-1) < to) o.push(o.at(-1) + every); return o; };
    const had = P.auras.filter((a) => a[1] === PO && a[0] >= 0);
    const casts = [...row(went(PO), 14, 30.5).map((t) => ({ name: PO, s: t - 3, t, who: had.filter((a) => Math.abs(a[2] - t) < 1.5).map((a) => a[0]) })), ...row(went('Merciless Flood'), 22.7, 28.7).map((t) => ({ name: 'Merciless Flood', s: t - 2, t }))].sort((a, b) => a.s - b.s); casts.forEach((q, i) => { const late = i ? casts[i - 1].t + .4 - q.s : 0; if (late > 0) { q.s += late; q.t += late; } }); // one at a time
    plan.casts = casts; plan.weeps = row(went('Summon Tears'), 30.4, 40.6); plan.presses = row(P.hurt.filter((h) => P.spells[h[3]] === 'Hydraulic Press').map((h) => h[0]), 18.3, 18.3);
    return /^(Power Overwhelming|Merciless Flood|Hydraulic Press|Summon .*|Violent Swell|Berserk)$/;
  },

  sim(g, { wound, living, pos, tell, any }) {
    const R = REPLAY, N = nums(), { plan, me, F } = g, { units, raid } = F, boss = units[0], tears = units.filter((u) => u.live), up = () => tears.filter((u) => g.up(u)), luck = Math.random, role = (i) => raid[i].role, cold = () => .86 + luck() * .1, tanks = () => living().filter((i) => role(i) === 'tank' && (i !== me || !!g.tank)), alive = (i) => living().includes(i), inReach = (i) => dist(pos(i), g.boss) < REACH + .5, holder = () => { const h = g.holder(0); return h >= 0 && alive(h) ? h : undefined; };
    const swipe = (t) => { boss.acts.push({ act: g.left2 ? 'swipeL' : 'swipeR', t }); g.left2 = !g.left2; if (boss.acts.length > 260) boss.acts.splice(0, 60); };
    const reset = () => { look.f = null; g.spells = plan.casts.map((q) => ({ ...q, who: q.who && q.who.slice() })); g.weeps = plan.weeps.map((t) => ({ t })); g.presses = plan.presses.map((t) => ({ t })); g.pools = []; g.globs = []; g.loads = raid.map(() => null); g.safe = raid.map(() => -99); g.washed = []; g.got = false; g.soaking = 0; g.alone = 0; g.swell = 0; g.swells = []; g.fist = 0; g.wild = false; g.left2 = false; for (const u of tears) u.who = undefined;
      if (g.tank) boss.acts = boss.acts.filter((a) => !/^swipe/.test(a.act)); boss.acts.push(...g.spells.map((q) => (q.name === PO ? { act: 'power', t: q.s, to: q.t } : { act: 'flood', t: q.t })), ...g.weeps.map((q) => ({ act: 'weep', t: q.t })), ...g.presses.map((q) => ({ act: 'press', t: q.t }))); boss.acts.sort((a, b) => a.t - b.t); };
    g.hears.push((kind, o) => { if (kind === 'met' && o.name === 'Melee') swipe(g.t); if (kind === 'hit') { const u = units[o.u]; if (u && u.live) { u.mad = (u.mad || 0) + o.n; if (u.mad > (g.tank ? 250 : 1800) && u.who !== me && (g.tank || role(u.who) !== 'tank')) { u.who = me; u.since = g.t; } } } });

    // What is done to a raider. For a healer who plays it is real; else a teammate shows it, and falls of it only when there is far too much of it.
    const hit = (i, n, by) => { if (i === me) return wound(n, by, n > 900); if (g.H) return g.H.hurt(i, n, by); const m = g.mates[i]; if (m.dead) return; if (n > 300) tell({ mate: i, n: Math.round(n), name: by, big: n > 900 }); m.hurt += n / raid[i].max * .7; if (m.hurt >= 1) { if (g.flawless && by !== 'Violent Swell') m.hurt = .9; else m.dead = { t: g.t, kept: true }; } };

    // ---- Power Overwhelming ----
    const stacks = (i) => (g.loads[i] ? g.loads[i].n : 0);
    function give(i, t) { g.loads[i] = { from: t, n: 1, next: t + STACK, at: (18 + (g.flawless || g.slips && luck() > g.often(.2) ? luck() * 2 : 4 + luck() * 9)) * N.soon }; if (i === me) { g.got = true; g.P.ills[PO] = { from: t, to: 1e9, art: 1293537, bare: true, n: 1 }; tell({ me: true, word: PO, name: '', big: true }); } }
    function wash(i, t, pool) { const c = g.loads[i]; g.loads[i] = null; g.safe[i] = t + SAFE; g.washed.push({ i, t }); if (pool) pool.e = Math.min(pool.e, t + .6), pool.used = true; if (i === me) { delete g.P.ills[PO]; tell({ me: true, word: 'Washed off', name: PO, big: true }); if (c.n > 7) { const ok = c.n < 30; g.asked(PO, { to: t + .05, by: [], ok: () => (ok ? true : null) }); } } }
    function power(t) {
      for (const i of raid.keys()) { const c = g.loads[i]; if (!c) continue; if (!alive(i)) { g.loads[i] = null; if (i === me) delete g.P.ills[PO]; continue; }
        if (t >= c.next) { c.next += STACK; c.n++; if (i === me && g.P.ills[PO]) g.P.ills[PO].n = c.n; const p = pos(i); for (const k of living()) if (k === i || dist(pos(k), p) < NEAR) hit(k, N.stack * c.n * cold(), PO); } }
      if (stacks(me)) { const q = g.pools.find((q) => ready(q, t) && dist(q, g.P) < WIDE); g.soaking = q ? (g.soaking || 0) + (g.dt || 0) : 0; if (q && g.soaking > SOAK) wash(me, t, q); } else g.soaking = 0;
    }
    function pick(q, t) {
      const l = living().filter((i) => !g.loads[i] && t > g.safe[i] && !(i === me && g.P.stealth)), who = g.random ? [] : q.who.filter((i) => l.includes(i)); if (g.lucky && l.includes(me)) who[0] = me; /* free and quicker casts: what one wants for a parse */ while (who.length < 3 && who.length < l.length) { const i = any(l.filter((i) => !who.includes(i))); who.push(i); }
      if (!g.got && t > 30 && l.includes(me) && !who.includes(me)) who[0] = me; q.took = who.slice(0, 3); for (const i of q.took) give(i, t);
    }
    // Teammates wash on purpose only, one to a puddle, and leave one to a player who needs it. Not for the last stretch, and never so that nobody is left before the Well.
    const ready = (q, t) => !q.used && t > q.t + .8 && t < q.e - .2;
    function wipe(t) {
      const free = g.pools.filter((q) => ready(q, t)), last = g.life(boss) < .2; for (const q of free) if (q.by !== undefined && (!g.loads[q.by] || !alive(q.by) || t > q.since + 9)) q.by = undefined;
      if (stacks(me) > 7 && !g.mender) { const l = free.filter((q) => q.by === undefined).sort((a, b) => dist(a, g.P) - dist(b, g.P)); if (l[0] && t < l[0].t + 13) free.splice(free.indexOf(l[0]), 1); }
      if (!last) for (const i of raid.keys()) { const c = g.loads[i], m = g.mates[i]; if (i === me || !c || m.root > t || free.some((q) => q.by === i)) continue; if (role(i) === 'tank' && !living().some((k) => k !== i && inReach(k))) continue; const q = free.filter((q) => q.by === undefined && c.n >= (q.e - t < 10 ? c.at - 7 : c.at)).sort((a, b) => dist(a, m) - dist(b, m))[0]; /* one that is about to dry up is used sooner */ if (q) { q.by = i; q.since = t; } }
      for (const q of g.pools) { const i = q.by; if (i === undefined || i === me || !ready(q, t) || !g.loads[i]) continue; const m = g.mates[i]; if (dist(m, q) < 2.5) wash(i, t, q); else m.lure = { q: via(m, q), to: t + .3 }; }
    }
    // Who carries it keeps away from everybody: in the logs a stack hit a second raider only once in five to fourteen times. A place of their own, 9 yards from the others, melee still in reach.
    function apart(t) {
      const l = living(); for (const i of l) {
        const c = g.loads[i], m = g.mates[i]; if (!c || i === me || c.n < 2 || m.root > t || g.pools.some((q) => q.by === i && ready(q, t))) continue; if (c.slow === undefined) c.slow = g.slips ? luck() < g.often(.2) : !g.flawless; if (c.slow && c.n < 5) continue; // the log's mistakes: they are slow about it
        const clear = (q) => Math.min(9, ...l.filter((k) => k !== i).map((k) => dist(g.loads[k] && g.loads[k].spot || pos(k), q)));
        if (t >= (c.look || 0) && (!c.spot || clear(c.spot) < 8.3)) { c.look = t + .5; const close = /melee|tank/.test(role(i)), near = close ? [11.6] : [17, 23, 29]; let best = null; for (const r of near) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, [x, z] = keep(HOME[0] + Math.cos(a) * r, HOME[1] + Math.sin(a) * r, 1), q = { x, z }; if (close && dist(q, g.boss) > REACH) continue; const v = clear(q) * 6 - dist(q, m) * .5; if (!best || v > best.v) best = { v, q }; } if (best) c.spot = best.q; }
        if (c.spot && dist(c.spot, m) > .6) m.lure = { q: via(m, c.spot), to: t + .3 }; else if (c.spot) m.lure = { q: c.spot, to: t + .3 };
      }
    }
    // The way from one place to another goes round the pond
    function via(p, q) { const x = q.x - p.x, z = q.z - p.z, n = x * x + z * z || 1, k = R.cl(((MID[0] - p.x) * x + (MID[1] - p.z) * z) / n), d = Math.hypot(p.x + x * k - MID[0], p.z + z * k - MID[1]); if (d > 9 || k <= 0 || k >= 1 || Math.hypot(q.x - MID[0], q.z - MID[1]) < 9 || Math.hypot(p.x - MID[0], p.z - MID[1]) < 9) return q; const a = Math.atan2(p.z - MID[1], p.x - MID[0]), b = Math.atan2(q.z - MID[1], q.x - MID[0]), w = a + Math.sign(Math.sin(b - a) || 1) * .5, r = Math.max(10.5, Math.min(13, Math.hypot(p.x - MID[0], p.z - MID[1]))); return { x: MID[0] + Math.cos(w) * r, z: MID[1] + Math.sin(w) * r }; }

    // ---- the Tears ----
    function weep(t) { const a0 = luck() * TAU, b = g.boss; for (let k = 0; k < 3; k++) { let x, z, ok = false; for (let n = 0; n < 12 && !ok; n++) { const a = a0 + k * TAU / 3 + (luck() - .5) * (.9 + n * .3), r = 13 + luck() * 4; [x, z] = keep(b.x + Math.cos(a) * r, b.z - Math.sin(a) * r, 2); ok = Math.hypot(x - MID[0], z - MID[1]) > 11.5 && !g.globs.some((q) => t < q.land && dist(q, { x, z }) < 9); } g.globs.push({ t, land: t + .6 + luck() * .3, x, z }); } }
    function rise(q) {
      const u = tears.find((w) => !g.up(w) && (w.from > 1e8 || g.t > w.dies + 1.7)); if (!u) return; g.spawn(u, { x: q.x, z: q.z, f: Math.atan2(-(g.boss.z - q.z), g.boss.x - q.x) + PI }); const l = living(), soft = l.filter((i) => /melee|ranged/.test(role(i)) && i !== me), you = l.includes(me) && !g.P.stealth && role(me) !== 'healer' && !g.lucky && luck() < YOU;
      Object.assign(u, { who: you ? me : soft.length ? any(soft) : any(l), since: g.t, taken: g.t + (you ? 4 + luck() * 5 : 1 + luck() * 2), /* a tank has it almost at once: in the logs nine bites of ten are theirs */ mad: 0, next: g.t + 1.6 + luck() }); if (u.who === me && !g.tank) { tell({ me: true, word: 'It is after you', name: TEAR, big: true }); g.asked(TEAR, { to: g.t + 9, one: true }); }
    }
    function crawl(t) {
      const dt = g.dt || 0, T = tanks(); up().forEach((u, n) => {
        const s = u.spot, all = living().filter((i) => i !== me || !g.P.stealth); s.v = 0; if (!all.length || t < u.from + .7 || g.wounds[u.i].stun) return; const gone = u.who === undefined || !all.includes(u.who), mates = T.filter((i) => i !== me);
        // a tank takes it after a while, sooner if it is brought to them
        if (gone || role(u.who) !== 'tank' && mates.length && !(g.tank && u.who === me) && (t > u.taken + (g.how.tanks === 1 ? 3 : 0) || t > u.since + 2.5 && mates.some((i) => dist(pos(i), s) < 5))) { u.who = mates.length ? any(mates) : any(all); u.since = t; }
        const p = pos(u.who), a = n * 2.4, d = dist(p, s); if (d > 3) { const q = via(s, { x: p.x + Math.cos(a) * 1.8, z: p.z + Math.sin(a) * 1.8 }), w = dist(q, s) || 1, k = Math.min(w, 6 * dt) / w; [s.x, s.z] = keep(s.x + (q.x - s.x) * k, s.z + (q.z - s.z) * k, .3); s.v = 6; s.d += 6 * dt; } s.f = R.turn(s.f, Math.atan2(-(p.z - s.z), p.x - s.x), Math.min(1, dt * 8));
        if (d < 4.6 && t >= u.next) { u.next = t + 2; u.acts.push({ act: 'bite', t }); if (u.acts.length > 14) u.acts.splice(1, 5); const held = role(u.who) === 'tank', by = TEAR; if (u.who === me) g.tank ? g.tank.hit(u.i, N.bite[0], by) : wound(N.bite[1] * (.86 + luck() * .28), by); else if (g.H) g.H.hurt(u.who, held ? N.bite[0] * .38 : N.bite[1], by); else if (!held) hit(u.who, N.bite[1], by); }
      });
    }
    function fell(u, t) { if (u.live && !g.over) { const [x, z] = keep(u.spot.x, u.spot.z, 3); g.pools.push({ x, z, t, e: t + LAST, used: false }); } } // never in the pond, where nobody could see or use it

    // ---- the Well itself ----
    function well(t) {
      for (const q of g.spells) { if (q.hit || t < q.s) continue; if (t < q.t) break; q.hit = true; if (q.name === PO) pick(q, t); else { g.shake = { at: g.now, k: .8 }; for (const i of living()) hit(i, (N.flood[0] + luck() * N.flood[1]) * cold(), q.name); } }
      for (const q of g.weeps) if (!q.hit && t >= q.t) { q.hit = true; weep(t); } for (const q of g.globs) if (!q.hit && t >= q.land) { q.hit = true; rise(q); }
      for (const q of g.presses) if (!q.hit && t >= q.t) { q.hit = true; const h = holder(); if (h === undefined || !inReach(h)) continue; q.who = h; if (h === me) { if (g.tank) g.tank.hit(0, 3349, 'Hydraulic Press', { magic: true }); } else if (g.tank && role(h) !== 'tank') g.tank.free(h, 3349); else if (g.H) g.H.hurt(h, 2700, 'Hydraulic Press'); else tell({ mate: h, n: Math.round(3349 * cold()), name: 'Hydraulic Press', big: true }); }
      if (!g.wild && t >= N.berserk) { g.wild = true; tell({ u: 0, word: 'Berserk', name: '' }); g.shake = { at: g.now, k: 1 }; }
      const l = living(), close = l.filter(inReach); // nobody before it: it swells
      if (t < 6 || close.length || !l.length) g.alone = t; else if (t > g.alone + 2 && t >= g.swell) { g.swell = t + .5; g.swells.push({ t }); for (const i of l) hit(i, N.swell * cold(), 'Violent Swell'); }
      if (g.tank || t < g.fist || t < 2) return; const h = holder(); // what the log's blows don't have: no tank left, or Berserk
      if (h === undefined && close.length) { g.fist = t + (g.wild ? .8 : 2); swipe(t); const i = close.filter((k) => k !== me || !g.P.stealth).sort((a, b) => dist(pos(a), g.boss) - dist(pos(b), g.boss))[0]; if (i !== undefined) hit(i, 2100 * N.blow, 'Melee'); } else if (g.wild && h !== undefined) { g.fist = t + .8; swipe(t); if (g.H) g.H.hurt(h, 1500 * N.blow, 'Melee'); else { const m = g.mates[h]; m.hurt += .1; if (m.hurt >= 1) m.dead = { t, kept: true }; } }
    }
    function tick(t) { if (t < 0) return; well(t); power(t); wipe(t); apart(t); crawl(t); g.pools = g.pools.filter((q) => t < q.e + 1); if (g.globs.length && t > g.globs[0].land + 1) g.globs.shift(); if (g.washed.length && t > g.washed[0].t + 1) g.washed.shift(); if (g.swells.length && t > g.swells[0].t + 1.5) g.swells.shift(); }

    // It stays in its pond and turns to whoever has it.
    const look = { f: null }, where = (t, p) => { const h = g.mates && g.P && holder(), q = { ...p, x: HOME[0], z: HOME[1], v: 0, d: 0 }; if (h !== undefined && h !== false && t > -1) { const w = pos(h), f = Math.atan2(-(w.z - q.z), w.x - q.x); q.f = look.f = t < 0 || look.f === null ? f : R.turn(look.f, f, Math.min(1, (g.dt || 0) * 4)); } return q; };
    // Whom the raid hits: a Tear if the log says so and there is one, and some of them go for those that have stood for a while.
    const dps = (i) => /melee|ranged/.test(role(i)), nearest = (l, i) => l.slice().sort((a, b) => dist(a.spot, pos(i)) - dist(b.spot, pos(i)))[0].i;
    const dry = (t) => g.loads.some((c, i) => c && c.n > 9 * N.soon && alive(i) && i !== me) && !g.pools.some((q) => !q.used && t < q.e - 2); // somebody will have to wash soon and there is nothing to wash in: two of three see to the Tears (in the logs one lives 8 to 20 seconds)
    function aims(i, w, t) { const l = up(); if (!l.length) return 0; const old = l.filter((u) => t > u.from + (plan.loose ? 2 : 13)); return w.i ? nearest(l, i) : dry(t) && dps(i) && i % 3 !== 2 && l.some((u) => t > u.from + 2.5) ? nearest(l, i) : old.length && dps(i) && i % 3 === (g.mender ? 0 : 1) || g.mender && old.length && role(i) === 'melee' ? nearest(old, i) : 0; }
    // The player (m = 0, a Blink .5) and the Tears walk right through the Well and its water, and the stones on its rim are in nobody's way then; everybody else goes round (Jack: "i should be able to move through well of sorrows pretty comfortably").
    function keep(x, z, m) {
      const wades = m <= .5; for (let i = wades ? 4 : 0; i < SOLID.length; i++) { const [a, b, r] = SOLID[i], d = Math.hypot(x - a, z - b), w = r + .6; if (d < w) { x = a + (x - a) * w / (d || 1); z = b + (z - b) * w / (d || 1); } }
      const X = x - MID[0], Z = z - MID[1], e = Math.hypot(X, Z); if (e < 10 && !wades) { const a = Math.atan2(Z, X), w = along(IN, a) + 1 + Math.min(m, 1); if (e < w) { x = MID[0] + Math.cos(a) * w; z = MID[1] + Math.sin(a) * w; } }
      const d = Math.hypot(x, z), max = Math.min(FAR, wall(x, z)) - 2 - m; return d > max ? [x * max / d, z * max / d] : [x, z];
    }
    const mine = () => stacks(me);
    return { reset, where, tick, keep, fell, aims, lies: true, free: () => mine() > 0, hurry: () => 1 + .03 * mine(), fast: () => (g.wild ? 2.5 : 1), grab: (u) => { if (u.live) { u.who = me; u.since = g.t; } }, dangers: () => [], drag: () => null, away: () => false, up: () => false, minor: () => false, takes: () => 1, size: (u) => (u.i ? 5 : REACH),
      lit: () => new Set(up().filter((u) => u.who !== undefined && role(u.who) !== 'tank').map((u) => u.who)), ill: (i) => (i !== me && g.loads[i] ? [1293537] : []), won: () => { g.loads = raid.map(() => null); },
      edge: (x, z) => { const d = Math.hypot(x, z); return d > Math.min(FAR, wall(x, z)) - 7 ? [x / d, z / d] : null; },
      casts: () => g.spells.map((q) => ({ name: q.name, from: q.s, to: q.t })) };
  },

  // Everything it does, drawn as in the replay's fight.js, which has the hall, the pond and its end; and how far Power Overwhelming reaches.
  view(g, { scene, marks, glow, dust, units }) {
    const T = THREE, { cl, ease, lerp, env, hash } = REPLAY, FEL = '#6dff7c', Y = 11, much = .6;
    // In a replay whatever is between the camera and the middle of the room sinks away. Here it stands, and the camera keeps in front of it.
    scene.traverse((m) => { if (m.isMesh && Object.hasOwn(m, 'onBeforeRender') && !m.calm) { const f = m.onBeforeRender, spot = { position: new T.Vector3() }; m.onBeforeRender = (r, s, eye) => { spot.matrixWorldInverse = eye.matrixWorldInverse; f(r, s, spot); }; } });
    for (const u of units) if (u.i) u.scale *= .8; let veil = 1; // smaller than in the replay, where nobody stands right behind one
    const drops = [0, 1, 2].map(() => { const m = new T.Mesh(new T.IcosahedronGeometry(1.15, 2), new T.MeshStandardMaterial({ color: '#3fe070', emissive: '#1fae58', emissiveIntensity: 1.2, roughness: .25 })); m.visible = false; scene.add(m); return m; });
    function draw(t, ctx) {
      const b = ctx.u[0], fx = Math.cos(b.f), fz = -Math.sin(b.f), mx = b.x + fx * 5.5, mz = b.z + fz * 5.5, high = (p) => ground(p.x, p.z), on = g.over !== 'won'; for (const m of drops) m.visible = false;
      let n = 0; for (const q of g.globs) { const u = (t - q.t) / (q.land - q.t); if (u > 0 && u < 1) { const m = drops[n++ % 3]; m.visible = true; m.position.set(lerp(mx, q.x, u), lerp(Y, .8, u) + Math.sin(u * PI) * 4, lerp(mz, q.z, u)); m.rotation.set(t * 5, t * 3, 0); for (let i = 1; i < 10; i++) { const w = u - i * .03; if (w > 0) glow.put(lerp(mx, q.x, w), lerp(Y, .8, w) + Math.sin(w * PI) * 4, lerp(mz, q.z, w), 1.5 - i * .1, FEL, .5 - i * .04); } }
        const s = t - q.land; if (s >= 0 && s < .8) { marks.put(q.x, q.z, 4, 4, FEL, 1 - s / .8, ease(s * 1.6)); for (let i = 0; i < 40; i++) { const a = hash(i + q.land) * TAU, v = 2 + hash(i + .3) * 6; dust.put(q.x + Math.cos(a) * v * s, Math.max(.1, (3 + hash(i + .6) * 6) * s - 10 * s * s), q.z + Math.sin(a) * v * s, .5, '#7bf29a', .9 * (1 - s / .8)); } } }
      for (const q of g.pools) { const s = t - q.t, k = 1 - ease((t - q.e) / (q.used ? .5 : 1)); if (s < 0 || k <= 0) continue; if (s < 1) for (let i = 0; i < 60; i++) { const a = hash(i + q.t) * TAU, v = 2 + hash(i + .3) * 7; dust.put(q.x + Math.cos(a) * v * s, Math.max(.1, (2 + hash(i + .6) * 8) * s - 10 * s * s), q.z + Math.sin(a) * v * s, .7, '#4fe47c', .9 * (1 - s)); }
        marks.put(q.x, q.z, 5.2, 2, '#1fae58', .8 * k, ease(s / 1.1) * 1.06, t, { light: '#b8ff9a' }); for (let i = 0; i < 12; i++) { const u = (t * .7 + hash(i + q.t)) % 1, a = hash(i + .2 + q.t) * TAU, r = Math.sqrt(hash(i + .5)) * 4.4 * ease(s); glow.put(q.x + Math.cos(a) * r, .2 + u * 1.8, q.z + Math.sin(a) * r, .55, FEL, .6 * Math.sin(u * PI) * k); } }
      for (const q of g.spells) { if (t < q.s || t > q.t + 2 || !on) continue;
        if (q.name === PO) { const k = env(t, q.s, q.s + .8, q.t, q.t + .3); if (k > 0) { marks.put(b.x, b.z, 9.5, 3, FEL, .5 * k); for (let i = 0; i < 70; i++) { const u = (t * .9 + hash(i)) % 1, a = hash(i + .3) * TAU + u * 3, r = 9 * (1 - u); glow.put(b.x + fx * 1.6 + Math.cos(a) * r, 1 + u * 6.5, b.z + fz * 1.6 + Math.sin(a) * r, .7, i % 3 ? FEL : '#d8ffb0', u * k); } glow.put(b.x + fx * 2.5, 7.4, b.z + fz * 2.5, 6 * k + Math.sin(t * 20) * .4, FEL, .55 * k); } continue; }
        // the water draws in for two seconds, then a wave goes through everybody
        if (t < q.t) { const k = (t - q.s) / (q.t - q.s); for (let i = 0; i < 3; i++) { const u = 1 - (t * .8 + i / 3) % 1; marks.put(b.x, b.z, 6 + 26 * u, 1, '#8fdcff', .55 * k * Math.min(1, (1 - u) * 4), .45); } for (let i = 0; i < 320 * much; i++) { const u = (t * .75 + hash(i)) % 1, a = hash(i + .3) * TAU + u * 1.6, r = 6 + 28 * (1 - u); dust.put(b.x + Math.cos(a) * r, .3 + u * u * 6 * k, b.z + Math.sin(a) * r, .55 + u * .5, i % 3 ? '#8fdcff' : '#e6fbff', .8 * u * k); } }
        else wave(t - q.t, b, ctx, 1); }
      for (const q of g.swells) if (on) wave(t - q.t, b, ctx, .6);
      g.loads.forEach((a, i) => { if (!a) return; const p = ctx.p[i], y = high(p), u = (t - a.from) / .55; if (u >= 0 && u < 1) for (let j = 0; j < 16; j++) { const w = u - j * .025; if (w > 0) glow.put(lerp(b.x + fx * 2.5, p.x, w), lerp(7.4, 2.4, w) + Math.sin(w * PI) * 4, lerp(b.z + fz * 2.5, p.z, w), 2 - j * .1, j ? FEL : '#ffffff', 1 - j * .055); } if (u < .9) return;
        const k = Math.min(1, a.n / 25), m = 7 + Math.round(k * 12), you = i === g.me, beat = 1 - cl((t - (a.next - STACK)) / .6); marks.put(p.x, p.z, NEAR, 3, '#b56bff', (you ? .6 : .35) + k * .3 + beat * .5, .06, 0, { y }); if (beat > 0) marks.put(p.x, p.z, NEAR, 4, '#e6c8ff', beat * (.25 + k * .5), 1 - beat * .9, 0, { y }); // it beats with each new stack
        for (let j = 0; j < m; j++) { const w = (t * (1.1 + k) + j / m) % 1, q = j * 2.4 + t * 2.5; glow.put(p.x + Math.cos(q) * 1.3 * (1 - w * .3), y + .2 + w * (3.6 + k * 3), p.z + Math.sin(q) * 1.3 * (1 - w * .3), 1 + k, j % 3 ? FEL : '#eaffb8', .85 * (1 - w) * (you ? .6 : 1)); } });
      for (const q of g.washed) { const s = t - q.t, p = ctx.p[q.i]; if (s < 0 || s > 1) continue; marks.put(p.x, p.z, 5, 4, '#c8ffd0', 1 - s, ease(s * 1.4)); for (let i = 0; i < 40; i++) { const a = hash(i) * TAU, v = 1 + hash(i + .4) * 4; dust.put(p.x + Math.cos(a) * v * s, .5 + (2 + hash(i + .7) * 5) * s, p.z + Math.sin(a) * v * s, .7, '#d6ffe0', .7 * (1 - s)); } }
      // a column of water comes down on whoever has it
      for (const q of g.presses) { const s = t - q.t; if (s < -.3 || s > 1 || !on) continue; const h = q.who ?? g.holder(0); if (h < 0 || q.hit && q.who === undefined) continue; const p = ctx.p[h], y = high(p); if (s < .35) { const y0 = y + 13 * cl(-s / .3), f = s < 0 ? 1 : 1 - s / .35; for (let i = 0; i < 70; i++) { const a = hash(i) * TAU, r = Math.sqrt(hash(i + .3)) * 1.7; dust.put(p.x + Math.cos(a) * r, y0 + hash(i + .6) * 10 * f, p.z + Math.sin(a) * r, 1.2, i % 3 ? '#5fbcff' : '#eafcff', .8 * f); } glow.put(p.x, y0 + 2, p.z, 4.5, '#4fb0ff', .7 * f); }
        if (s >= 0) { marks.put(p.x, p.z, 7, 4, '#d6f6ff', 1.2 * (1 - s), ease(s * 1.7), 0, { y }); for (let i = 0; i < 120; i++) { const a = hash(i + q.t) * TAU, v = 4 + hash(i + .4) * 8, h = y + .4 + (3 + hash(i + .6) * 8) * s - 11 * s * s; if (h > 0) dust.put(p.x + Math.cos(a) * v * s, h, p.z + Math.sin(a) * v * s, .6 + hash(i + .1) * .6, i % 2 ? '#a6e4ff' : '#ffffff', .85 * (1 - s)); } } }
    }
    function wave(s, b, ctx, k) { if (s < 0 || s >= 1.5) return; const r = 8 + 40 * ease(s / .6), f = (1 - cl((s - .3) / 1.2)) * k; marks.put(b.x, b.z, 50, 4, '#9fe4ff', 1.1 * f, cl(r / 50)); marks.put(b.x, b.z, 34, 3, '#3fa8ff', .55 * f); const n = 620 * much; for (let i = 0; i < n; i++) { const a = i / n * TAU, w = hash(i), rr = r - w * w * 7; dust.put(b.x + Math.cos(a) * rr, (1 - w) * 5.5 * f * (.6 + .4 * Math.sin(a * 9 + s * 5)) + .2, b.z + Math.sin(a) * rr, 1.3 + hash(i + .2) * 1.6, w < .3 ? '#f2fdff' : i % 2 ? '#7fd2ff' : '#3f9ff0', .75 * f); } if (s < .7) for (const p of ctx.p) for (let i = 0; i < 9; i++) { const a = hash(i) * TAU, v = 1.5 + hash(i + .3) * 4; dust.put(p.x + Math.cos(a) * v * s, 1.5 + 6 * s * hash(i + .5) - 5 * s * s, p.z + Math.sin(a) * v * s, .7, '#d8f7ff', .9 * k * (1 - s / .7)); } }
    // How far behind the player the camera can go before a wall or something tall is in the way. The Well is no such thing: it gets thin while the camera is in it or right behind it, and while the player is in it or behind it.
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch), d1 = clear(look, c, s, d), cx = -c * h * d1, cz = -s * h * d1, X = look.x - HOME[0], Z = look.z - HOME[1], k = cl(-(X * cx + Z * cz) / (cx * cx + cz * cz || 1)), near = look.y + Math.sin(look.pitch) * d1 * k < 14 && Math.hypot(X + cx * k, Z + cz * k) < (k > .95 ? 12.5 : 7.5); veil += ((near ? .14 : 1) - veil) * .12; g.veil = near || veil < .99 ? Math.round(veil * 100) / 100 : 1; return d1; };
    const clear = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x, z) > Math.min(56, wall(x, z)) - .8 || SOLID.some(([a, b, r], i) => i > 3 && r > 1.55 && Math.hypot(x - a, z - b) < r + .6)) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('well-of-sorrow', { stout: [NOW.max, FIRST.max], tank: { ...G.BOSSES['well-of-sorrow'].tank, blows: { 'Well of Sorrow': { every: 2, n: 3660 }, [TEAR]: { every: 2, n: FIRST.bite[0], own: true } } } });
})(globalThis.GAME = globalThis.GAME || {});
