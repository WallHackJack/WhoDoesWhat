// Sylvestris and Stormwraith: everything only they do. An archer and her storm saber with one health. They go by that health, not by the log's clock; the teammates are where the log has them in the same part of the fight (`seat`).
// Out of one kill (Dec 29, 20 raiders, 178 s), after a raider's armor and resistances unless it says otherwise:
//   One health for both: 1,980,455 for 20 raiders.
//   First part: Stormwraith has Elune's Grace (99% less damage) and does nothing, Sylvestris shoots. From 78% she has it and does nothing, and he fights. From 60% neither has it: his Lightning Aura is on, two seconds later she is on his back, and both fight to the end.
//   Shoot: at whoever has her, about every 1.3 seconds, 510 on a tank, 920 on leather. She stands and shoots, nobody has to be near her.
//   Ricochet: 2 s cast, every 9 to 11 seconds. A random raider, then the nearest within 10 yards who hasn't had it yet, and so on, up to 8. 930 to 1,060 on cloth, 740 to 970 on the others, 514 on the tank.
//   Charged Shot: 4 s cast, every 15 to 19 seconds, on whoever has her: 7,810 before armor (a guide's number), 1,860 to 3,571 on the tank, who flies about 10 yards.
//   Rain of Arrows: third part only, about every 25 seconds, one circle, later two or three, each where a raider with range or a healer stands. 1,441 to 1,627 a second.
//   Storm Leap: every 15 to 17 seconds onto any raider but his tank, one was 33 yards away. 1,954 to all within 10 yards (hit at 9.7, not at 9.9) and 30% slower for 10 seconds.
//   Ruination: every 32 to 34 seconds a curse on a quarter of the raid. All of them were lifted within 1.4 to 7.5 seconds. Guides: after 15 seconds it does 8,669 to 10,075.
//   Rupture: every 11 to 12 seconds on whoever has him, about 500 on a tank and 235 a second for 10 seconds (355 on a hunter), and 1,023 without a bleed on up to two others within about 6 yards of him, who dodged one in four.
//   Lightning Aura: every 2.5 seconds about 172 to all within 10 yards.
// Guesses: how wide (6 yards) and long (5 seconds) the Rain is, where he waits in the first part, how often the Rain is for the player (YOU), that a raid without a mage or druid gets rid of curses by itself, half as much of it all in a raid of ten, all places of the practice pull.
// Before the nerf of Dec 16 (FIRST): no log of ours, all of it worked back from Blizzard's notes: 2,829,221 health, Shoot and Ricochet 67% stronger, Storm Leap 2,791, Ruination on eight of twenty for 10 seconds instead of 15 and sooner again (every 25 seconds is a guess).
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3340, AT = [.78, .6] /* of their health */, WAIT = [13, 21], LEAP = 10, HOP = 10, AURA = 10, RAIN = 6, FALLS = 5, YOU = .35, parts = () => REPLAY.fight.parts;
const GRACE = "Elune's Grace", RIC = 'Ricochet', BIG = 'Charged Shot', WET = 'Rain of Arrows', JUMP = 'Storm Leap', CURSE = 'Ruination', REND = 'Rupture', ZAP = 'Lightning Aura', NAME = ['Stormwraith', 'Sylvestris Dusksong'];
const ART = { Shoot: 1272941, [RIC]: 1272758, [BIG]: 1272771, [WET]: 1272606, [GRACE]: 1272794, [JUMP]: 1272959, [CURSE]: 1272973, [REND]: 1272982, [ZAP]: 1307007 };
// Seconds after the start of each part at which each comes first, and how long until the next
const FIRST = [{ [RIC]: 8.7, [BIG]: 14.4 }, { [JUMP]: 10.8, [CURSE]: 13.4, [REND]: 13.4 }, { [JUMP]: 3, [CURSE]: 6.1, [REND]: 8.6, [BIG]: 12.2, [RIC]: 17.1, [WET]: 26.7 }];
const AGAIN = { [RIC]: [8.9, 10.9], [BIG]: [15, 19.4], [JUMP]: [14.2, 17.8], [CURSE]: [31.5, 34], [REND]: [10.9, 12.2], [WET]: [21.8, 30.4] }, LONG = { [RIC]: 2, [BIG]: 4 };
const NOW = { shot: [510, 920, 1300], ric: [540, 1060, 850, 1300], leap: 1954, fuse: 15, many: 1 / 4, curse: AGAIN[CURSE] }, BEFORE = { shot: [850, 1533, 2167], ric: [900, 1767, 1417, 2167], leap: 2791, fuse: 10, many: .4, curse: [24, 26] }, nums = () => (G.boss && G.boss.early ? BEFORE : NOW);
const CURES = /^Remove (Lesser )?Curse$/, CURER = /^(Mage|Druid)$/;

(G.BOSSES = G.BOSSES || {}).sylvestris = {
  tank: { blows: { Stormwraith: { every: 2.6, n: 3500 }, 'Sylvestris Dusksong': { every: 1.3, n: 1300, led: false } }, slams: {}, magic: /^(Storm Leap|Lightning Aura|Ruination)$/, heal: 1.5 },
  enc: ENC, id: 'sylvestris', name: 'Sylvestris and Stormwraith', raid: 'Hyjal Summit', files: [], reach: 7, first: 1, pair: true, start: 8, stands: [-7.6, 14.7], dist: 22,
  dark: /^Ruination$/, from: { Shoot: NAME[1], [RIC]: NAME[1], [BIG]: NAME[1], [WET]: NAME[1], [JUMP]: NAME[0], [CURSE]: NAME[0], [REND]: NAME[0], [ZAP]: NAME[0] },
  colors: { [RIC]: '#7ef0a0', [BIG]: '#ffcf5a' }, art: ART,
  live: /^(Melee|Shoot|Ricochet|Charged Shot|Rain of Arrows|Storm Leap|Ruination|Rupture|Lightning Aura)$/, sure: /^(Melee|Shoot|Ricochet|Charged Shot|Storm Leap|Rupture|Lightning Aura)$/, unseen: { tanks: 0, rest: 0 },
  ground: () => 0,

  // A pull nobody ever did, for a browser without one: their own timings, ten raiders.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 185, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; }, P2 = 40, P3 = 81;
    const SYL = [-7.6, 14.7], CAT = [1, 18], raid = G.crew((i, role) => { const o = []; for (let t = -1; t <= LEN; t += .5) { const k = R.ease((t - P2) / 2.5), cx = R.lerp(SYL[0], CAT[0], k), cz = R.lerp(SYL[1], CAT[1], k); let x, z;
      if (role === 'tank' || role === 'melee') { const a = role === 'tank' ? -1.2 + i * .5 : 1.5 + (i - 2) * .6, r = role === 'tank' ? 4.4 : 5.2; x = cx + Math.cos(a) * r; z = cz + Math.sin(a) * r; }
      else { const a = -PI / 2 + (i - 7) * .47, r = i % 2 ? 26 : 22; x = -2 + Math.cos(a) * r; z = 17 + Math.sin(a) * r; }
      o.push([t, ...put(x, z), Math.atan2(-(cz - z), cx - x), 1]); } return o; });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], hurt = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = .6 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, each * (.7 + R.hash(t * 3 + i) * .6), 1, 0, 0, spell(main[cls] || 'Melee'), t < P2 ? 1 : t < P3 ? 0 : i % 2]); });
    const all = hits.reduce((s, h) => s + h[2], 0); for (const h of hits) h[2] = Math.round(h[2] * 990000 / all);
    // what it does to ten raiders: for how much the healers have to be able to heal
    for (let t = P2 + 2; t < LEN; t += 3.6) hurt.push([t, 0, 1450, 0, 0, 0]); for (let t = 2; t < LEN; t += 1.7) if (t < P2 - 7 || t > P3) hurt.push([t, 1, 510, spell('Shoot'), 0, 1]);
    const all5 = [5, 6, 7, 8, 9], row = (t, l, n, k, u) => { for (const i of l) hurt.push([t, i, n, spell(k), 0, u]); };
    for (const t of [10.7, 19.6, 29, 98, 108, 119, 130, 140, 150, 161, 171, 181]) row(t + 2, [2 + Math.round(t) % 8, 2 + Math.round(t + 3) % 8, 2 + Math.round(t + 5) % 8], 900, RIC, 1);
    for (const t of [14.4, 33.8, 93, 111.5, 126, 144, 163]) row(t + 4, [1], 2700, BIG, 1); for (const t of [51, 66.7, 84, 99.7, 115, 133, 150, 164, 180]) row(t, Math.round(t) % 3 ? [all5[Math.round(t) % 5]] : [0, 2, 3, 4], 1800, JUMP, 0);
    for (const t of [53, 65, 77, 90, 101, 112, 122, 134, 147, 156, 166, 178]) { row(t, [0], 2800, REND, 0); row(t, [2 + Math.round(t) % 3], 770, REND, 0); } for (let t = P3 + 2.5; t < LEN; t += 2.5) row(t, [0, 1, 2, 3, 4], 172, ZAP, 0);
    hurt.sort((a, b) => a[0] - b[0]);
    const auras = [[-2, GRACE, P2, P3, 0, -2, []], [-1, GRACE, 0, P2 + 1.6, 0, -1, []], [-1, ZAP, P3, LEN, 0, -1, []]];
    return { id: 'sylvestris', name: 'Sylvestris and Stormwraith', where: '', kill: true, len: LEN, c, room, units: [[CAT, 990000], [SYL, 990000]].map(([q, max], i) => ({ name: NAME[i], max, from: 0, to: LEN, died: true, at: i ? [[-1, ...put(...SYL), -.6, 1], [P2 - .5, ...put(...SYL), -.6, 1], [P2 + .8, ...put(2.7, 23.9), 1.2, 1], [LEN, ...put(2.7, 23.9), 1.2, 1]] : [[-1, ...put(...q), .9, 1], [LEN, ...put(...q), .9, 1]] })), raid, spells: S, hits, heals: [], hurt, casts: [], summons: [], chase: [], press: [], power: [], auras };
  },

  lap(P, end) { return { from: Math.max(5, end - 60), gap: 0 }; }, // only for whom the others hit; where they stand is up to `seat`
  prepare({ P, D, plan, LEN, MORE, again }) {
    // When the three parts began in the log
    const grace = P.auras.filter((a) => a[1] === GRACE && a[0] === -2).sort((a, b) => a[2] - b[2])[0], aura = P.auras.find((a) => a[1] === ZAP && a[0] < 0), end = LEN - 1, b1 = Math.min(end, grace ? grace[2] : 40), b2 = Math.min(end, aura ? aura[2] : b1 + 41);
    plan.parts = [{ a: 0, b: b1 }, { a: b1 + 2, b: b2 }, { a: b2, b: end }].map((q, k, l) => (q.b - q.a > 3 ? q : { a: Math.max(0, l[0].b - 3), b: l[0].b }));
    // his own way without the leaps, which are new each time
    const jumps = P.casts.filter((c) => c[2] === JUMP && c[1] === 'done').map((c) => c[0]), calm = P.units[0].at.filter((r) => r[0] > b1 - .5 && !jumps.some((t) => r[0] > t - .5 && r[0] < t + 4));
    D.units = P.units.map((u, i) => (i < 2 ? { ...u, from: -99, to: LEN + MORE, died: false, at: again(i || !calm.length ? u.at : [[-1, ...calm[0].slice(1)], ...calm], true) } : { ...u, name: 'left out', hide: true })); D.auras = [];
    // one health for both
    plan.total = plan.pool[0] + plan.pool[1]; plan.pool[0] = plan.pool[1] = plan.total; D.units[0].max = D.units[1].max = plan.total / G.stout(P); /* pull.js raises it */ G.sorer(plan, P, { Shoot: 1.67, [RIC]: 1.67, [JUMP]: 1.43 });
    return /^(Shoot|Ricochet|Charged Shot|Rain of Arrows|Storm Leap|Ruination|Rupture|Lightning Aura|Elune's Grace)$/;
  },

  sim(g, { wound, thrown, living, pos, tell, any }) {
    const R = REPLAY, V = nums(), { cl, ease, lerp } = R, { F, plan, me } = g, { units, raid } = F, [cat, syl] = units, L = parts(), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), rnd = (a, b) => a + Math.random() * (b - a), soak = () => rnd(.84, 1), role = (i) => raid[i].role, N = raid.length, dead = (i) => (i === me ? !!g.P.dead : !!g.mates[i].dead);
    const cloth = (i) => /Mage|Priest|Warlock/.test(raid[i].cls), some = (l, n) => { const o = l.slice(), r = []; while (o.length && r.length < n) r.push(o.splice(Math.random() * o.length | 0, 1)[0]); return r; };
    L.live.on = true; L.live.me = me; let main = 1;
    const fist = () => (g.t > L.aura.from + 2 ? 'R' : '');
    function reset() {
      for (const k of ['leaps', 'rends', 'zaps', 'curse', 'graces', 'shots', 'big', 'ric', 'rains', 'slows', 'roars']) L[k].length = 0; L.aura.from = L.aura.to = 1e9; cat.acts = []; syl.acts = []; main = 1;
      Object.assign(g, { part: 0, began: 0, due: {}, spell: null, idle: 0, leap: null, back: 0, shot: .5, claw: 0, blows: 0, zap: 0, rained: 0, bleeds: [], seats: raid.map(() => ({ x: 0, z: 0, k: -1 })), cat: { x: WAIT[0], z: WAIT[1], f: 1.6, d: 0, v: 0 } });
      for (const k in FIRST[0]) g.due[k] = FIRST[0][k] * rnd(.95, 1.05); L.graces.push({ who: -1, from: -9, to: 1e9 }); const s = F.at(syl.g, 0); syl.spot = { x: s.x, z: s.z, f: s.f, d: 0, v: 0, h: 1, seen: 1 }; syl.dies = 1e9; if (g.tank) g.tank.give(1, me, 1);
    }

    // ---- whom, where, when ----
    // The log's second in the same part of the fight, as long after its beginning; a part that lasts longer than the log's goes round again
    const clock = (t) => { const q = plan.parts[g.part], len = Math.max(.5, q.b - q.a - .3), s = t - g.began; return q.a + (g.part || s > 0 ? Math.max(0, s) % len : Math.max(-1, s)); }, round = (t) => g.part * 100 + Math.floor(Math.max(0, t - g.began) / Math.max(.5, plan.parts[g.part].b - plan.parts[g.part].a - .3));
    const seat = (i, t) => { const p = F.at(raid[i].g, clock(t)), q = g.seats[i], n = round(t); if (q.k !== n) { if (q.k !== -1) { q.x = q.at.x - p.x; q.z = q.at.z - p.z; } q.k = n; } const d = Math.hypot(q.x, q.z), k = d ? Math.max(0, 1 - 7 * (g.dt || 0) / d) : 0; q.x *= k; q.z *= k; q.at = { x: p.x + q.x, z: p.z + q.z }; return { ...p, x: q.at.x, z: q.at.z }; };
    const has = (u) => { const two = g.tank ? [] : g.tanks(), i = u && g.part === 2 && two[1] !== undefined ? two[1] : g.holder(u), l = living(); if (i >= 0 && l.includes(i)) return i; return l.length ? l.reduce((m, k) => (dist(pos(k), u ? syl.spot : g.cat) < dist(pos(m), u ? syl.spot : g.cat) ? k : m)) : -1; };
    // Real harm to somebody. A teammate's health is real if the player heals; if not, it only adds up, and kills nobody by itself.
    const hits = (i, n, by, big = true, tick = false) => { n *= soak(); if (i === me) return wound(n, by, big, tick); const m = g.mates[i]; if (m.dead) return; if (g.H) return g.H.hurt(i, n, by); if (big || g.random) tell({ mate: i, n: Math.round(n), name: by, big }); if (role(i) !== 'tank') m.hurt = Math.min(g.flawless ? .6 : g.random ? .96 : .4, m.hurt + n * .7 / raid[i].max); };
    const kill = (i, by) => { if (i === me) return wound(rnd(8669, 10075), by, true); if (g.H) return g.H.hurt(i, rnd(8669, 10075), by); const m = g.mates[i]; m.dead = { t: g.t, kept: true }; tell({ mate: i, n: 9300, name: by, big: true }); };

    // ---- from one part to the next ----
    const left = () => cl(1 - (g.dealt[0] + g.dealt[1]) / plan.total);
    function part(k, t) {
      g.part = k; g.began = t; g.due = {}; for (const n in FIRST[k]) g.due[n] = t + FIRST[k][n] * rnd(.95, 1.05); if (g.spell) { drop(g.spell); g.spell = null; }
      if (k === 1) { L.graces[0].to = t + 1; L.graces.push({ who: -2, from: t, to: 1e9 }); const i = has(0), h = g.tank && i >= 0 ? pos(i) : F.at(cat.g, clock(t)), d = dist(h, g.cat) || 1, s = g.tank ? Math.max(0, d - 4) / d : 1; leap(t, { x: lerp(g.cat.x, h.x, s), z: lerp(g.cat.z, h.z, s) }); tell({ u: 1, word: GRACE, name: GRACE, big: true }); main = 0; }
      if (k === 2) { L.graces[L.graces.length - 1].to = t + .3; L.aura.from = t; L.aura.to = 1e9; g.zap = t + 2.6; cat.acts.push({ act: 'roar', t }); syl.acts.push({ act: 'ride', t: t + 2, to: 1e9 }); g.hop = { x: syl.spot.x, z: syl.spot.z }; g.shake = { at: g.now, k: .8 }; g.shot = t + 2.6; tell({ u: 0, word: ZAP, name: ZAP, big: true });
        if (g.tank) { const o = g.tanks().find((i) => i !== me); if (o !== undefined) g.tank.give(1, o); } }
    }
    const drop = (c) => { const l = c.name === RIC ? L.ric : L.big, i = l.indexOf(c.q); if (i >= 0) l.splice(i, 1); };

    // ---- what Sylvestris does ----
    function archer(t) {
      const c = g.spell; if (c && t >= c.to) { g.spell = null; g.idle = t + .6; (c.name === RIC ? bounce : charge)(c.q, t); }
      const q = g.part === 0 || g.part === 2 && t > L.aura.from + 2; for (const b of L.big) if (!b.hit && t >= b.land && b.t <= t && !(g.spell && g.spell.q === b)) { b.hit = true; struck(b, t); }
      for (const s of L.shots) if (!s.hit && t >= s.to) { s.hit = true; if (g.tank && s.who === me) g.tank.hit(1, V.shot[2], 'Shoot'); else if (g.H || role(s.who) !== 'tank') hits(s.who, role(s.who) === 'tank' ? V.shot[0] : V.shot[1], 'Shoot', false); } while (L.shots.length && t > L.shots[0].to + 1) L.shots.shift();
      for (const r of L.ric) for (const s of r.segs) if (!s.hit && t >= s.t1) { s.hit = true; if (!dead(s.b)) { if (s.b === me) { r.mine = true; if (g.tank) { g.tank.hit(1, V.ric[3], RIC, { sure: true }); continue; } } hits(s.b, role(s.b) === 'tank' ? V.ric[0] : cloth(s.b) ? V.ric[1] : V.ric[2], RIC); } } while (L.ric.length && t > L.ric[0].t + 5) L.ric.shift(); while (L.big.length && t > L.big[0].t + 5) L.big.shift();
      if (!q || g.spell || t < g.idle) return;
      const n = [RIC, BIG].filter((k) => t >= g.due[k]).sort((a, b) => g.due[a] - g.due[b])[0];
      if (n) { g.due[n] = t + rnd(...AGAIN[n]); const o = { s: t, t: t + LONG[n] }; if (n === RIC) { o.segs = []; L.ric.push(o); } else { o.who = has(1); o.land = o.t + .35; if (o.who < 0) return; L.big.push(o); } g.spell = { name: n, from: t, to: o.t, q: o }; syl.acts.push({ act: (n === RIC ? 'fan' : 'charge') + fist(), t: o.t }); return; }
      if (t >= g.due[WET]) { g.due[WET] = t + rnd(...AGAIN[WET]); rain(t); g.idle = t + .8; return; }
      if (t >= g.shot) { g.shot = t + rnd(1.15, 1.45); const who = has(1); if (who >= 0) { const k = .15 + dist(pos(who), syl.spot) / 70; L.shots.push({ t, to: t + k, who }); syl.acts.push({ act: 'shoot' + fist(), t }); } }
    }
    // Every step where they are as it leaves the one before, so it is worked out as it flies
    function bounce(r, t) { const l = living(); if (!l.length) return; const first = any(g.targets(HOP + 1)), had = [first], p = pos(first); r.segs.push({ a: -2, b: first, t0: t, t1: t + .15 + dist(p, syl.spot) / 45 }); let at = first, when = r.segs[0].t1;
      while (had.length < 8) { const next = l.filter((i) => !had.includes(i) && dist(pos(i), pos(at)) < HOP).sort((a, b) => dist(pos(a), pos(at)) - dist(pos(b), pos(at)))[0]; if (next === undefined) break; const s = { a: at, b: next, t0: when, t1: when + .15 + dist(pos(at), pos(next)) / 60 }; r.segs.push(s); had.push(next); at = next; when = s.t1; }
      const k = had.indexOf(me); if (/ranged|healer/.test(role(me)) && !g.P.dead && (k >= 0 || Math.min(...l.filter((i) => i !== me).map((i) => dist(pos(i), g.P))) >= HOP && had.length > 1)) g.asked('Kept apart', { to: when + .1, by: [], ok: () => (k < 0 || k === 0 && had.length === 1 ? true : false) }); }
    const charge = (b, t) => { const i = has(1); if (dead(b.who) || g.tank && i >= 0) b.who = i; if (b.who < 0) { b.hit = true; return; } b.land = t + .12 + dist(pos(b.who), syl.spot) / 90; };
    function struck(b, t) { const i = b.who, p = pos(i), q = syl.spot, d = dist(p, q) || 1; if (dead(i)) return; g.shake = { at: g.now, k: i === me ? .8 : .3 }; if (i === me) { if (g.tank) g.tank.hit(1, 7810, BIG, { sure: true }); else wound(4600 * soak(), BIG, true); thrown(q, 10, .9); return; } hits(i, role(i) === 'tank' ? 2700 : 4600, BIG); const m = g.mates[i]; if (!m.dead) m.fly = { t: t - .3, x: (p.x - q.x) / d * 11, z: (p.z - q.z) / d * 11 }; }
    function rain(t) {
      const n = Math.max(1, Math.round((g.rained ? any([1, 2, 3]) : 1) * (N > 12 ? 1 : .6))), l = g.targets(RAIN + 1), far = l.filter((i) => i !== me && /ranged|healer/.test(role(i))), got = some(far, n); g.rained++; syl.acts.push({ act: 'rain' + fist(), t }); if (l.includes(me) && Math.random() < (/ranged|healer/.test(role(me)) ? YOU : .1)) got[0] = me;
      for (const i of got) { const p = pos(i), q = { t, x: p.x, z: p.z, next: t + 1.2, mine: 0 }; L.rains.push(q); if (!g.P.dead && dist(q, g.P) < RAIN) g.asked(WET, { to: t + FALLS + .1, by: [], one: true, ok: () => q.mine < 2 }); }
    }

    // ---- what Stormwraith does ----
    const leap = (t, to, who = -1) => { const d = dist(g.cat, to); g.leap = { s: t, t: t + .35 + d / 38, from: { x: g.cat.x, z: g.cat.z }, x: to.x, z: to.z, h: 3.5 + d * .22, who }; L.leaps.push(g.leap); cat.acts.push({ act: 'leap', t, to: g.leap.t }, { act: 'land', t: g.leap.t }); };
    function landed(q, t) {
      g.leap = null; g.back = t + 1.2; g.shake = { at: g.now, k: .6 }; if (q.who < 0) return; const l = living().filter((i) => dist(pos(i), q) < LEAP);
      for (const i of l) { hits(i, V.leap, JUMP); if (dead(i)) continue; L.slows.push({ who: i, from: t, to: t + 10 }); if (i === me) g.P.ills[JUMP] = { from: t, to: t + 10, art: ART[JUMP], bare: true }; }
      if (q.near && q.who !== me && !g.P.dead) g.asked(JUMP, { to: t + .1, by: [], ok: () => !l.includes(me) });
    }
    function saber(t) {
      const q = g.leap; if (q) { if (q.who >= 0 && t < q.t - .12 && !dead(q.who)) { const p = pos(q.who); q.x = p.x; q.z = p.z; } if (t >= q.t) landed(q, t); return; }
      while (L.leaps.length && t > L.leaps[0].t + 3) L.leaps.shift(); while (L.rends.length && t > L.rends[0].t + 2) L.rends.shift(); for (let k = L.slows.length - 1; k >= 0; k--) if (t > L.slows[k].to) L.slows.splice(k, 1);
      if (!g.part) return; const who = has(0), close = who >= 0 && dist(pos(who), g.boss) < 9;
      if (close && t >= g.claw) { g.claw = t + rnd(1.2, 1.4); g.blows++; cat.acts.push({ act: g.blows % 2 ? 'clawL' : 'clawR', t }); if (!g.tank && Math.random() < .27 && (g.H || role(who) !== 'tank')) hits(who, role(who) === 'tank' ? 1500 : 3000, 'Melee'); }
      if (t >= g.due[JUMP]) { const l = g.targets(LEAP + 1).filter((i) => i !== who); g.due[JUMP] = t + rnd(...AGAIN[JUMP]); if (l.length) { const i = any(l), p = pos(i); leap(t, p, i); g.leap.near = i !== me && dist(g.P, p) < 14 && dist(p, g.cat) > 12 && dist(g.P, g.cat) > 9; return; } }
      if (t >= g.due[CURSE]) { g.due[CURSE] = t + rnd(...V.curse); ruin(t); }
      if (t >= g.due[REND] && close) { g.due[REND] = t + rnd(...AGAIN[REND]); const l = [who, ...some(g.targets().filter((i) => i !== who && dist(pos(i), g.boss) < 6.5), Math.max(1, Math.min(2, Math.round(N / 10))))]; L.rends.push({ t, hits: l.map((i) => [t, i]) }); cat.acts.push({ act: 'rend', t });
        for (const i of l) { const guard = role(i) === 'tank', n = guard ? 235 : 355, it = i === who; if (!it && Math.random() < .25) { tell(i === me ? { me: true, word: 'Dodge', name: REND } : { mate: i, word: 'Dodge', name: REND }); continue; } if (i === me) { if ((it && g.tank ? g.tank.hit(0, 1500, REND) : (hits(i, guard ? 500 : 1023, REND), 1)) && it && !g.P.dead) g.P.ills[REND] = { from: t, to: t + 10.05, next: t + 1, every: 1, n, art: ART[REND] }; } else { hits(i, guard ? 500 : 1023, REND); if (!it) continue; g.bleeds = g.bleeds.filter((b) => b.i !== i); g.bleeds.push({ i, n, next: t + 1, to: t + 10.05 }); } } }
      if (t >= g.zap && g.part === 2) { g.zap = t + 2.5; const l = living().filter((i) => dist(pos(i), g.boss) < AURA); L.zaps.push({ t, hits: l.map((i) => [t, i]) }); if (L.zaps.length > 3) L.zaps.shift(); for (const i of l) hits(i, 190, ZAP, false, true); }
    }
    // the curse, and who lifts it
    const curers = () => living().filter((i) => i !== me && CURER.test(raid[i].cls)), mine = () => Object.keys(G.ABILITIES).some((n) => CURES.test(n));
    function ruin(t) {
      const got = some(g.targets(), Math.max(2, Math.round(N * V.many))), hands = curers(), order = some(got.filter((i) => i !== me || !mine()), 99); L.roars.push(t); if (L.roars.length > 2) L.roars.shift(); cat.acts.push({ act: 'roar', t });
      for (const i of got) { const k = order.indexOf(i), o = { who: i, from: t, to: t + V.fuse, free: hands.length ? t + (g.flawless ? 1.2 : 2) + Math.random() * 2 + Math.floor(Math.max(0, k) / hands.length) * 1.6 : mine() ? 1e9 : t + rnd(4, V.fuse - 4) }; if (i === me && mine()) o.free = hands.length ? t + rnd(V.fuse - 7, V.fuse - 3) : 1e9; /* theirs to lift first */ L.curse.push(o); if (g.H) g.H.aura(i, CURSE, V.fuse + .1, { bad: 1, curse: 1, art: ART[CURSE] }); if (i === me) g.P.ills[CURSE] = { from: t, to: t + V.fuse + .1, art: ART[CURSE] }; }
    }
    const cure = (i, by) => { const k = L.curse.findIndex((o) => o.who === i && g.t < o.to); if (k < 0) return false; L.curse[k].to = g.t; if (g.H) g.H.off(i, CURSE); if (i === me) delete g.P.ills[CURSE]; if (by) { tell({ mate: i, word: 'Curse lifted', name: CURSE }); g.asked('Curse lifted', { to: g.t, by: [] }); } return true; };
    function after(t) {
      for (const o of L.curse) { if (o.done) continue; if (t >= o.to) { o.done = true; if (t < o.from + V.fuse - .1) continue; delete g.P.ills[o.who === me ? CURSE : '']; if (!dead(o.who)) kill(o.who, CURSE); } else if (dead(o.who)) o.to = t; else if (t >= o.free) cure(o.who); } while (L.curse.length && t > L.curse[0].to + 3) L.curse.shift();
      for (const b of g.bleeds) if (t >= b.next && t < b.to && !dead(b.i)) { b.next += 1; if (g.H) g.H.hurt(b.i, b.n * soak(), REND); else if (g.random) hits(b.i, b.n, REND, false, true); } if (g.bleeds.length) g.bleeds = g.bleeds.filter((b) => t < b.to);
      for (const q of L.rains) if (t >= q.next && t < q.t + FALLS) { q.next += 1; for (const i of living()) if (dist(pos(i), q) < RAIN) { if (i === me) q.mine++; hits(i, 1600, WET); } } while (L.rains.length && t > L.rains[0].t + 6) L.rains.shift();
    }
    g.hears.push((kind, o) => { if (kind === 'press' && CURES.test(o.name)) cure(o.on ?? g.P.friend ?? me, true); });

    // ---- where they are ----
    function where(t, p) {
      const c = g.cat, dt = g.dt || 0, q = g.leap; let to = null;
      if (q) { const k = cl((t - q.s) / (q.t - q.s)), x = lerp(q.from.x, q.x, k), z = lerp(q.from.z, q.z, k); c.d += Math.hypot(x - c.x, z - c.z); c.x = x; c.z = z; c.v = 0; if (dist(q.from, q) > .5) c.f = R.turn(c.f, Math.atan2(-(q.z - q.from.z), q.x - q.from.x), Math.min(1, dt * 14)); return Object.assign(p, c); }
      if (g.tank && g.part) { c.x = p.x; c.z = p.z; c.f = p.f; c.d = p.d; c.v = p.v; return p; }
      c.v = 0; if (g.part && t > g.back) { to = F.at(cat.g, clock(t)); const d = dist(to, c), s = Math.min(d, 13 * dt); if (d > .02) { c.x += (to.x - c.x) / d * s; c.z += (to.z - c.z) / d * s; c.d += s; c.v = s / (dt || 1); } }
      const i = g.part ? has(0) : -1, a = i >= 0 ? pos(i) : syl.spot; if (dt && a && dist(a, c) > .6) { const go = c.v > 4 && to && dist(to, c) > 2 ? to : a; c.f = R.turn(c.f, Math.atan2(-(go.z - c.z), go.x - c.x), Math.min(1, dt * 6)); }
      return Object.assign(p, { x: c.x, z: c.z, f: c.f, d: c.d, v: c.v });
    }
    function rider(t) {
      const s = syl.spot, dt = g.dt || 0, on = L.aura.from; if (t > on + 2) { Object.assign(s, { x: g.boss.x, z: g.boss.z, f: g.boss.f, d: g.boss.d, v: g.boss.v }); return; }
      if (t > on) { const k = ease((t - on) / 2), x = lerp(g.hop.x, g.boss.x, k), z = lerp(g.hop.z, g.boss.z, k); s.v = Math.hypot(x - s.x, z - s.z) / (dt || 1); s.d += s.v * dt; s.x = x; s.z = z; s.f = R.turn(s.f, Math.atan2(-(g.boss.z - z), g.boss.x - x), Math.min(1, dt * 7)); return; }
      const to = F.at(syl.g, clock(t)), d = dist(to, s), k = Math.min(d, 8 * dt); s.v = 0; if (d > .05) { s.x += (to.x - s.x) / d * k; s.z += (to.z - s.z) / d * k; s.d += k; s.v = k / (dt || 1); }
      const i = g.part ? -1 : has(1), a = d > 1 ? to : i >= 0 ? pos(i) : g.boss; s.f = R.turn(s.f, Math.atan2(-(a.z - s.z), a.x - s.x), Math.min(1, dt * 7));
    }
    function tick(t) { if (g.P.foe === 0 || g.P.foe === 1) main = g.P.foe; rider(t); if (t < 0) return; const k = left(); if (g.part === 0 && k <= AT[0]) part(1, t); else if (g.part === 1 && k <= AT[1] && !g.leap) part(2, t); archer(t); saber(t); after(t); }

    const keep = (x, z, m) => { const d = Math.hypot(x, z), max = L.edge(Math.atan2(-z, x) || 1e-6) - 2.5 - m; return d > max ? [x * max / d, z * max / d] : [x, z]; };
    const dangers = (t) => { const l = L.rains.filter((q) => t > q.t + (g.flawless ? .2 : .7) && t < q.t + FALLS).map((q) => ({ q, r: RAIN + .9, bad: [], anyhow: true, cross: true, dare: { soak: 1600 } })); if (g.part === 2 && !g.leap) for (const m of g.mates) if (/ranged|healer/.test(role(m.i)) && m.i !== me) l.push({ q: g.boss, r: AURA + .8, bad: [], only: m.i, dare: { key: 'aura', soak: 190 }, slip: false }); return l; };
    g.graced = (u) => (u === 0 ? g.part === 0 : u === 1 && g.part === 1); g.cursed = () => L.curse.filter((o) => g.t < o.to && g.t >= o.from); g.curer = mine;
    return { reset, where, tick, seat, dangers, keep, edge: (x, z) => { const d = Math.hypot(x, z); return d > L.edge(Math.atan2(-z, x) || 1e-6) - 9 ? [x / d, z / d] : null; }, home: (u, t) => F.at(units[u].g, clock(t)), led: () => g.part > 0, holds: (u, t) => u.i === 1 || !g.part || !!g.leap || t < g.back,
      away: () => false, up: (u) => u.i === 1, minor: () => false, drag: () => null, takes: (u) => (g.graced(u) ? .01 : 1), size: () => 7, high: () => false, pace: () => (g.P.ills[JUMP] ? .7 : 1),
      aims: (i, u) => (g.part === 0 ? 1 : g.part === 1 ? 0 : u.i < 2 ? u.i : 0), life: left, beaten: () => g.dealt[0] + g.dealt[1] >= plan.total, next: () => main,
      ill: (i) => (i === me ? [] : [...(L.curse.some((o) => o.who === i && g.t < o.to) ? [ART[CURSE]] : []), ...(g.bleeds.some((b) => b.i === i) ? [ART[REND]] : []), ...(L.slows.some((o) => o.who === i) ? [ART[JUMP]] : [])]), lit: () => new Set(g.cursed().map((o) => o.who)), casts: () => (g.spell ? [{ unit: 1, name: g.spell.name, from: g.spell.from, to: g.spell.to }] : []),
      won: () => { const t = g.t; if (g.spell) { drop(g.spell); g.spell = null; } L.aura.to = t; for (const l of [L.curse, L.slows, L.graces]) for (const o of l) o.to = Math.min(o.to, t); L.rains.length = L.shots.length = 0; g.bleeds = []; syl.dies = t; syl.acts.push({ act: 'die', t, w: [0, 99] }); } };
  },

  // Everything they do is drawn by the replay's own fight.js. Here is what the player's own screen says: a target that can't be hurt, and the curse.
  view(g) {
    const { cl, ease } = REPLAY, old = document.getElementById('grace'); if (old) old.remove(); const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const make = (t, css, to) => { const e = document.createElement(t); e.style.cssText = css; if (to) to.append(e); return e; }, box = make('div', 'position:absolute;inset:0;overflow:hidden;pointer-events:none;visibility:hidden'), FONT = "position:absolute;left:0;right:0;text-align:center;font:700 60px/1.1 Philosopher,Georgia,serif;-webkit-text-stroke:7px #04070d;paint-order:stroke fill;"; box.id = 'grace'; box.setAttribute('role', 'status');
    const word = make('b', FONT + 'top:var(--warn)', box), line = make('b', FONT + 'top:calc(var(--warn) + 60px);color:#eef3ff;-webkit-text-stroke-width:5px', box); document.getElementById('hud').before(box); let was = '', since = 0;
    const say = (key, text, color, px, under) => { if (was !== key) { was = key; since = g.now; } const s = g.now - since; if (word.textContent !== text) word.textContent = text; word.style.color = color; word.style.fontSize = cl(innerWidth * px, 24, px * 1400) + 'px'; word.style.transform = `scale(${still ? 1 : 1 + (1 - ease(s / .16)) * .6})`; if (line.textContent !== under) line.textContent = under; line.style.fontSize = cl(innerWidth * .015, 17, 24) + 'px'; };
    const key = () => { const { book, pages } = G.layout(G.spec), k = book.map((q) => [q[0], q[1]]).concat(Object.values(pages).flatMap((p) => p.map((n, i) => [n, book[i][1]]))).find((q) => q[0] && CURES.test(q[0]) && G.ABILITIES[q[0]]); return k ? `${k[0]} (${G.keyName(k[1])})` : ''; };
    let mine = null;
    function draw(t) {
      let on = false; if (!g.over && !g.P.dead && t > 0) { const l = g.cursed(), me = l.find((o) => o.who === g.me), rest = l.filter((o) => o.who !== g.me); if (!l.length) mine = null; else if (mine === null) mine = g.curer() && key();
        if (me) { on = true; say('me', `Ruination ${Math.ceil(me.to - t)}`, '#c98aff', .034, !G.hints.on ? '' : mine ? `${mine} on yourself` : 'Somebody has to lift the curse before it runs out'); }
        else if (rest.length && mine) { on = true; say('rest', `Lift ${rest.length} ${rest.length > 1 ? 'curses' : 'curse'}`, '#c98aff', .026, rest.slice(0, 5).map((o) => g.F.raid[o.who].name).join(', ')); }
        else if (g.graced(g.P.foe)) { on = true; say('grace' + g.P.foe, `${NAME[g.P.foe].split(' ')[0]} can't be hurt`, '#cfe0ff', .026, G.hints.plain(`Elune's Grace: go for ${NAME[1 - g.P.foe].split(' ')[0]}`)); } }
      if (!on) was = ''; box.style.visibility = on ? 'visible' : 'hidden';
    }
    return { draw };
  },
};
{ const T = G.BOSSES.sylvestris.tank; G.twin('sylvestris', { stout: [1980455, 2829221], tank: { ...T, blows: { ...T.blows, 'Sylvestris Dusksong': { ...T.blows['Sylvestris Dusksong'], n: 2167 } } } }); }
})(globalThis.GAME = globalThis.GAME || {});
