// Del'lynar Songwood: everything only he does (what a boss's file has to have is said in sonya.js). His times, and in a fight with the log's targets the side he charges from, come from the pull.
// Out of three kills on three nights of logs, before a raider's resistances (they took off about a tenth):
//   Arcane Orb: a cast of 3.5 seconds, then it flies at the tank at 13.5 yards a second with four charges. Whoever it touches on the way takes one: 930, and Arcane Vulnerability for 30 seconds, with which the next touch does 5,520.
//     On the tank it bursts for 1,489 on everybody, once for each charge left, at least once. The raid takes turns in groups of three.
//   Arcane Cascade: his four images each dash to a raider within a second, then burn everybody within 8 yards of them for 1,370 every 2 seconds, until they dash again some 22 seconds later. Nothing can hurt them.
//   Inexorable Advance, once a minute: he and his images line up along one of the four walls, 21.75 yards apart, and after 5, 7.5 and 10 seconds blink on by 21.75 yards: 3,275 within 10 yards of where each comes out.
//   Overflowing Mana: each leaves a puddle wherever he stood, 750 every half second, till 5 seconds after the last blink. 18 yards across to its edge: everybody up to 17.7 yards was hurt, nobody from 18.9 on.
//   Runic Tempest: a rune on one healer or caster, 451 to all within 5 yards a second later. He stops time instead of dying.
// Guesses: whom the images go for (the log names only who was hurt), how near an orb touches (3 yards), and that lining up along the wall doesn't hurt.
// Before Blizzard's cuts (the pre-nerf twin, FIRST below). Measured in a kill of Dec 15 2026 on Warcraft Logs, after the first cut and before the big one: an orb's burst 2,233; blinks 4, 6 and 8 seconds after he lines up;
//   Runic Tempest 738, and not once but every second, twelve times, on whoever has it and all within 5 yards. Cascade, puddles, an orb's touch and a blink's blow were the same. Worked out from Blizzard's notes: health (20% was cut off) and blows (25% on Dec 10, then 20%).
(function (G) {
'use strict';
const NOW = { max: 666820, blow: 2520, burst: 1489, rune: 451, pulses: 1, beats: [0, 5, 7.5, 10] }, FIRST = { max: 833525, blow: 4200, burst: 2233, rune: 738, pulses: 12, beats: [0, 4, 6, 8] }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
const PI = Math.PI, ENC = 3487, HALL = [-47.2, 64.3, -44.7, 66.7], CX = 9.55, CZ = 10.8, STEP = 21.75, ROW = [-2, -1, 0, 1, 2], BEATS = NOW.beats;
const BURN = 8, BLAST = 10, POOL = 18, TOUCH = 3, FLY = 13.5, WEAK = 30, RUNE = 5, STAY = 2.2, DRY = 15; // STAY: how long he stands after his last blink; DRY: when the puddles are gone, from the start of the charge
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // which way a charge goes, in x and z
// Where the one in lane k (0 = himself) stands after n blinks. Lanes 1 to 4 are the images'.
const lane = (d, k, n) => { const s = (n - 2) * STEP, w = [0, -2, -1, 1, 2][k] * STEP, [x, z] = DIRS[d]; return { x: CX + x * s + Math.abs(z) * w, z: CZ + z * s + Math.abs(x) * w }; };
// The bundles of pillars along the walls, as in replay/fights/dellynar/fight.js; the door is in the middle of one side
const POSTS = [0, 1, 2, 3, 4, 5, 6].flatMap((i) => { const x = -47.2 + i * 18.58, z = -44.7 + i * 18.57; return [[x, -44.7], [x, 66.7], [-47.2, z], [64.3, z]]; }).filter(([x, z]) => Math.hypot(x - 9, z - 66.7) > 8.5);

(G.BOSSES = G.BOSSES || {}).dellynar = {
  tank: { blows: { "Del'lynar Songwood": { every: 1.5, n: NOW.blow } }, magic: /Arcane|Mana|Runic|Inexorable/ },
  enc: ENC, id: 'dellynar', finale: true, name: "Del'lynar Songwood", raid: 'Barrow Deeps', files: [], reach: 6.5, dist: 20, plain: /Arcane Image/, from: { 'Arcane Cascade': 'Arcane Image' },
  colors: { 'Arcane Orb': '#c58bff' },
  // for healers: aimed by the game itself, so not taken from the log (healing.js). calm = the raid plays its own fight, not the log's
  live: (calm) => (calm ? /^(Arcane Orb|Arcane Cascade|Runic Tempest|Inexorable Advance|Overflowing Mana)$/ : /^(Arcane Cascade|Runic Tempest)$/),
  art: { 'Arcane Orb': 1297881, 'Arcane Vulnerability': 1298674, 'Arcane Cascade': 1295641, 'Runic Tempest': 1295659, 'Overflowing Mana': 1297905, 'Inexorable Advance': 1297898, 'Time Stop': 1297966 },
  ground: () => 0,
  // He gives up instead of dying, and the log goes on through his talk and his portal. The fight is over when time stops.
  ends: (P) => { const c = P.casts.find((q) => q[2] === 'Time Stop'); return c && c[0] > 20 ? c[0] : P.len; },

  // A pull nobody ever did, for a browser without one: his own timings, and a charge from another wall each time.
  practice() {
    const early = G.boss.early, { c, room } = WDW.REPLAYS[ENC], LEN = 136, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const runs = [47.3, 103.3].map((a) => ({ a, d: Math.random() * 4 | 0 })), orbs = [[20.3, 23.8, 3], [41, 44.5, 3], [79.9, 83.4, 2]], cascades = [[4.3, 26.4], [27.4, 47.1], [65.1, 86], [87, 103], [121.1, LEN]], runes = [[26.4, 8], [86, 6]];
    const SPOTS = [[11, 7], [-18, -2], [7, -14], [10, 8], [32, 7], [-13, 7]], STEPS = [0, 5.5, 28, 64, 88, 119];
    const bossAt = (t) => { let i = Math.max(0, STEPS.findLastIndex((s) => t >= s)); const k = i ? R.ease((t - STEPS[i]) / 4.5) : 1, a = SPOTS[Math.max(0, i - 1)], b = SPOTS[i]; return [R.lerp(a[0], b[0], k), R.lerp(a[1], b[1], k)]; };
    const rows = (at, f = () => 0) => { const o = []; for (let t = -1; t <= LEN; t += .5) o.push([t, ...put(...at(t)), f(t), 1]); return o; }, turned = (at) => (t) => { const [x, z] = at(t), [X, Z] = bossAt(t); return Math.atan2(-(Z - z), X - x); };
    const raid = G.crew((i, role) => {
      const home = (t) => {
        const [x, z] = bossAt(t), a = role === 'tank' ? 2.6 + i * .5 : role === 'melee' ? -.7 + (i - 3) * .3 : -1.6 + (i - 5) * .62, r = role === 'tank' ? 4 : role === 'melee' ? 4 : 17 + (i % 3) * 4, run = R.cl((3 - t) / 4); let px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (i === 0) for (const [s, e] of orbs) { const k = R.ease((t - s - .8) / 2.8) * (1 - R.ease((t - e - 2.6) / 3)); px = R.lerp(px, x + 26 * (x > CX ? -1 : 1), k); pz = R.lerp(pz, z + 5, k); } // the tank runs out with the orb
        for (const { a: s, d } of runs) { const k = R.ease((t - s - .5) / (early ? 4 : 6)) * (1 - R.ease((t - s - DRY - .5) / 4)); if (k > 0) { const [dx, dz] = DIRS[d], far = 45 + (i % 3) * 2.2, w = (i - 4.5) * 4; px = R.lerp(px, CX + dx * far + dz * w, k); pz = R.lerp(pz, CZ + dz * far + dx * w, k); } }
        return [R.lerp(px, 6 + (i % 4) * 3, run), R.lerp(pz, 24 + i * 2.2, run)];
      };
      return rows(home, turned(home));
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], auras = [], out = (t) => runs.some((q) => t > q.a && t < q.a + DRY + 1.5);
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * 1.02; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) if (!out(t)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    const images = [1, 2, 3, 4].map((k) => ({ name: 'Arcane Image', max: 523800, from: 0, to: LEN, died: false, at: [[0, ...put(...bossAt(0)), 0, 1], ...runs.flatMap((q) => BEATS.map((b, n) => { const p = lane(q.d, k, n); return [q.a + b, ...put(p.x, p.z), 0, 1]; }))] }));
    for (const q of runs) for (const b of BEATS) for (let k = 0; k < 5; k++) casts.push([q.a + b, 'done', 'Inexorable Advance', k, null]);
    for (const [s, t] of orbs) casts.push([s, 'start', 'Arcane Orb', 0, null], [t, 'done', 'Arcane Orb', 0, null]); for (const [t, who] of runes) { casts.push([t, 'done', 'Runic Tempest', 0, null]); auras.push([who, 'Runic Tempest', t, t + 12, 1, -1, []]); } casts.sort((a, b) => a[0] - b[0]);
    for (const [a, b] of cascades) for (let k = 0; k < 4; k++) auras.push([-2 - k, 'Arcane Cascade', a, b, 0, -2 - k, []]);
    // who soaked, and who got it wrong: one orb with a soaker too few, one slow in every other Cascade, one caught by a charge
    orbs.forEach(([, t, n], i) => { for (let k = 0; k < n; k++) hurt.push([t + .3, i % 2 ? 5 + k : 2 + k, 930, spell('Arcane Orb'), 0, 0]); G.CREW.forEach((_, k) => hurt.push([t + 2, k, 1400 * (n < 3 ? 2 : 1), spell('Arcane Orb'), 0, 0])); });
    hurt.push([6.3, 3, 1370, spell('Arcane Cascade'), 0, 2], [67.1, 7, 1370, spell('Arcane Cascade'), 0, 3], [113.3, 5, 3000, spell('Inexorable Advance'), 0, 0], [114.2, 5, 700, spell('Overflowing Mana'), 0, 0]);
    for (let t = 2; t < LEN; t += 1.6) if (!out(t)) hurt.push([t, 0, 1300, 0, 0, 0]); hurt.sort((a, b) => a[0] - b[0]);
    return { id: 'dellynar', finale: true, name: "Del'lynar Songwood", where: '', kill: true, len: LEN, c, room, units: [{ name: "Del'lynar Songwood", max: NOW.max, from: 0, to: LEN, died: false, at: rows(bossAt) }, ...images], raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras };
  },

  // A slow kill: the last minute with a charge in it comes again.
  lap(P, end) { const a = [...new Set(P.casts.filter((c) => c[2] === 'Inexorable Advance' && c[0] < end).map((c) => c[0]))].filter((t, i, l) => !i || t - l[i - 1] > 20); return { from: a.length > 1 ? Math.min(end - 20, a[a.length - 2] + DRY + 2) : Math.min(5, end / 2), gap: 4 }; },
  prepare({ P, D, plan, me, LEN, MORE, again, all, wrong, name, done, start, at }) {
    if (G.boss.early) plan.pool[0] = G.stout(P) * P.units[0].max;
    if (G.boss.early) G.sorer(plan, P, { Melee: FIRST.blow / NOW.blow, 'Arcane Orb': (h) => (h[2] > 1000 && h[2] < 4000 ? 1.5 : 1) });
    const E = LEN + MORE, here = (t) => ({ x: at(D.units[0].at, t)[1] - P.c[0], z: P.c[1] - at(D.units[0].at, t)[2] });
    D.units = P.units.map((u, i) => (!i ? { ...u, to: E, died: false, at: again(u.at, true) } : u.name === 'Arcane Image' ? { ...u, from: 0, to: E, died: false, idle: false, at: again(u.at.length ? u.at : [[0, ...P.c, 0, 1]], true) } : { ...u, name: 'left out', hide: true }));
    for (let n = D.units.filter((u) => u.name === 'Arcane Image').length; n < 4; n++) { D.units.push({ name: 'Arcane Image', max: 1, from: 0, to: E, died: false, at: [[0, ...P.c, 0, 1]] }); plan.pool.push(0); }
    const images = D.units.map((u, i) => i).filter((i) => D.units[i].name === 'Arcane Image');
    // Which way each charge went: the images' places say it, else he was seen going.
    const gone = all.filter((c) => c[2] === 'Inexorable Advance' && c[1] === 'done'), own = gone.filter((c) => c[3]), when = (own.length ? own : gone).map((c) => c[0]).sort((a, b) => a - b);
    plan.runs = when.filter((t, i) => !i || t - when[i - 1] > 20).map((a) => { const way = (rows) => { const p = at(rows, a + .1), q = at(rows, a + 10.1); return [q[1] - p[1], p[2] - q[2]]; }, [x, z] = images.map((i) => way(D.units[i].at)).concat([way(D.units[0].at)]).find((v) => Math.hypot(...v) > 20) || [0, -1]; return { a, d: Math.abs(x) > Math.abs(z) ? (x > 0 ? 0 : 2) : z > 0 ? 1 : 3, bad: [...new Set(wrong.filter((h) => /^(Inexorable Advance|Overflowing Mana)$/.test(name(h)) && h[0] > a && h[0] < a + DRY + .5 && h[1] !== me).map((h) => h[1]))] }; });
    const free = (t) => !plan.runs.some((q) => t > q.a - 1.5 && t < q.a + 10 + STAY), spells = (n) => again(P.auras.filter((a) => a[1] === n).map((a) => [a[2], a[0]]).sort((a, b) => a[0] - b[0]));
    const sizzles = spells('Arcane Cascade').map((a) => a[0]).filter((t, i, l) => (!i || t - l[i - 1] > 2) && free(t - 1));
    plan.cascades = sizzles.map((t, i) => { const to = Math.min(i < sizzles.length - 1 ? sizzles[i + 1] - 1 : E, ...plan.runs.filter((q) => q.a > t).map((q) => q.a - .2)); return { t, to, hurt: wrong.filter((h) => name(h) === 'Arcane Cascade' && h[0] > t && h[0] < to + .2).map((h) => ({ t: h[0], who: h[1], k: images.indexOf(h[5]) })) }; });
    // Whom an orb touched on its way: hit before it burst, or left vulnerable by it.
    const weak = spells('Arcane Vulnerability').filter((a) => a[1] >= 0);
    plan.orbs = done('Arcane Orb').filter(free).map((t) => { const l = wrong.filter((h) => name(h) === 'Arcane Orb' && h[0] > t && h[0] < t + 3.8), last = l.length ? Math.max(...l.map((h) => h[0])) : t + 2, who = new Set([...l, ...weak].filter((h) => h[0] > t && h[0] < last - .3).map((h) => h[1])); const b = here(t + .5), off = (i) => { const p = at(D.raid[i].at, t + .5); return Math.hypot(p[1] - P.c[0] - b.x, P.c[1] - p[2] - b.z); }, tank = D.raid.map((r, i) => i).filter((i) => D.raid[i].role === 'tank').sort((x, y) => off(y) - off(x))[0]; /* the one who runs out with it */ return { s: start('Arcane Orb', t), t, tank, n: l.length ? who.size : 3, who: [...who].filter((i) => i !== me && D.raid[i].role !== 'tank') }; });
    plan.runes = done('Runic Tempest').map((t) => { const a = P.auras.find((q) => q[1] === 'Runic Tempest' && q[0] >= 0 && again([[q[2]]]).some((r) => Math.abs(r[0] - t) < .6)); return { t, who: a ? a[0] : -1 }; });
    plan.home = here; D.auras = [];
    return /^(Arcane Orb|Arcane Cascade|Runic Tempest|Inexorable Advance|Time Stop|Open Portal|Astral Presence)$/;
  },

  sim(g, { wound, wrong, near, living, pos, tell, any }) {
    const N = nums(), BEATS = N.beats, END = BEATS[3], DRY = END + 5, R = REPLAY, { cl, ease, lerp } = R, { F, plan, me } = g, { units, raid } = F, boss = units[0], images = units.filter((u) => u.name === 'Arcane Image').slice(0, 4), soak = () => .8 + Math.random() * .2, dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
    const caster = (i) => raid[i].role === 'healer' || raid[i].role === 'ranged', weakAt = (i, t) => (i === me ? !!g.P.ills['Arcane Vulnerability'] : g.weak[i] > t);
    const reset = () => {
      g.orbs = plan.orbs.map((q) => ({ ...q, got: [] })); g.cascades = plan.cascades.map((q) => ({ ...q })); g.runes = plan.runes.map((q) => ({ ...q })); g.weak = raid.map(() => -99);
      g.runs = plan.runs.map((q) => ({ ...q, was: q.d, n: 0, bad: q.bad.slice(), d: g.random ? Math.random() * 4 | 0 : q.d }));
      boss.acts.push(...g.orbs.flatMap((q) => [{ act: 'orb', t: q.s, to: q.t }, { act: 'send', t: q.t }]), ...g.runes.map((q) => ({ act: 'burst', t: q.t })), ...g.runs.flatMap((q) => [{ act: 'ready', t: q.a, to: q.a + END + 2 }, ...BEATS.slice(1).map((b) => ({ act: 'rush', t: q.a + b }))])); boss.acts.sort((a, b) => a.t - b.t);
      images.forEach((u) => { u.spot = null; u.show = [-99, 1e9]; u.acts = [...g.cascades.flatMap((c) => [{ act: 'rush', t: c.t - .6 }, { act: 'channel', t: c.t, to: c.to }]), ...g.runs.flatMap((q) => [{ act: 'ready', t: q.a, to: q.a + END + 2 }, ...BEATS.slice(1).map((b) => ({ act: 'rush', t: q.a + b }))])].sort((a, b) => a.t - b.t); });
      F.tint = (t) => { const q = g.runs.find((r) => t > r.a && t < r.a + DRY + 1); return q ? ['#1a1050', .26 * R.env(t, q.a, q.a + 1.5, q.a + DRY - 1, q.a + DRY + 1)] : null; };
    };
    const running = (t) => (g.runs || []).find((q) => t >= q.a - .1 && t < q.a + END + STAY), wet = (t) => g.runs.find((q) => t >= q.a && t < q.a + DRY);
    // Where the one in lane k is while they charge: a blink takes a fifth of a second
    const blinking = (q, k, t) => { const n = Math.max(0, BEATS.findLastIndex((b) => t >= q.a + b - .2)), b = lane(q.d, k, n); if (!n) return b; const a = lane(q.d, k, n - 1), w = cl((t - q.a - BEATS[n] + .2) / .2); return { x: lerp(a.x, b.x, w), z: lerp(a.z, b.z, w) }; }, ahead = (q) => Math.atan2(-DIRS[q.d][1], DIRS[q.d][0]);
    function where(t, p) {
      const q = running(t); if (q) return Object.assign(p, blinking(q, 0, t), { f: ahead(q), v: 0 });
      // From his last blink he runs back to where the log has him.
      const l = (g.runs || []).findLast((r) => t >= r.a + END + STAY && t < r.a + END + 7); if (l) { const o = lane(l.d, 0, 3), far = Math.hypot(o.x - p.x, o.z - p.z), k = 1 - (t - l.a - END - STAY) * 14 / (far || 1); if (k > 0) Object.assign(p, { x: lerp(p.x, o.x, k), z: lerp(p.z, o.z, k), f: Math.atan2(-(p.z - o.z), p.x - o.x), v: 14, d: t * 14 }); }
      const c = (g.orbs || []).find((r) => t > r.s && t < r.t + .4), w = c && tankOf(c); if (c && w !== undefined) p.f = R.turn(p.f, Math.atan2(-(pos(w).z - p.z), pos(w).x - p.x), cl((t - c.s) * 2)); return p;
    }
    const tankOf = (q) => { if (g.tank && !q.mine) { q.mine = true; q.tank = g.holder(); } if (q.tank !== undefined && !(q.tank !== me && g.mates[q.tank].dead)) return q.tank; const l = living().filter((i) => i !== me), t = l.filter((i) => raid[i].role === 'tank'), b = g.boss; q.tank = (t.length ? t : l).sort((a, c) => dist(pos(a), b) - dist(pos(c), b))[0] ?? me; return q.tank; };

    // ---- the images ----
    const beside = (k) => ({ x: g.boss.x + Math.cos(k * PI / 2 + PI / 4) * 2.6, z: g.boss.z - Math.sin(k * PI / 2 + PI / 4) * 2.6 });
    // Four raiders of the ten, each image its own. The log's boss walks where he walked, so nobody is picked who stands where he will be: the tank would have led him elsewhere.
    function pick(c) {
      const l = g.targets(BURN + 2), stops = g.tank ? [{ x: g.boss.x, z: g.boss.z }] : []; for (let t = c.t + (g.tank ? 1e9 : 5); t < Math.min(c.to, c.t + 20); t += 2) stops.push(plan.home(t)); const block = (i) => stops.filter((p) => dist(p, pos(i)) < BURN + 4).length, order = l.map((i) => ({ i, k: block(i) * 10 + Math.random() })).sort((a, b) => a.k - b.k).map((q) => q.i);
      c.who = [null, null, null, null]; if (!g.random) for (const h of c.hurt) if (h.k >= 0 && h.k < 4 && c.who[h.k] === null && l.includes(h.who) && !c.who.includes(h.who)) c.who[h.k] = h.who;
      for (let k = 0; k < 4; k++) if (c.who[k] === null) c.who[k] = order.find((i) => !c.who.includes(i)) ?? any(l.length ? l : [me]);
      if (c.who.includes(me)) g.asked('Arcane Cascade', { to: c.t + 2.1 });
      c.spots = c.who.map((i) => ({ x: pos(i).x, z: pos(i).z })); for (let n = 0; n < 20; n++) c.spots.forEach((p, a) => c.spots.forEach((q, b) => { if (b <= a) return; const dx = q.x - p.x || .1 * (b - a), dz = q.z - p.z || .1, d = Math.hypot(dx, dz), m = Math.max(0, 3.4 - d) / 2 / d; p.x -= dx * m; p.z -= dz * m; q.x += dx * m; q.z += dz * m; }));
      c.out = images.map((u, k) => (u.spot ? { x: u.spot.x, z: u.spot.z } : beside(k))); c.slow = g.flawless || g.slips ? [] : g.random ? c.who.filter((i) => i !== me && raid[i].role !== 'tank').slice(0, new Set(c.hurt.map((h) => h.who)).size) : []; c.next = c.t + 2;
    }
    function stand(t) {
      const q = running(t), c = g.cascades.findLast((r) => t >= r.t - 1), since = g.runs.findLast((r) => t >= r.a + END + STAY);
      images.forEach((u, k) => { let p, f; if (q) { p = blinking(q, k + 1, t); f = ahead(q); } else if (c && c.spots && !(since && since.a > c.t)) { const w = ease(t - c.t + 1); p = { x: lerp(c.out[k].x, c.spots[k].x, w), z: lerp(c.out[k].z, c.spots[k].z, w) }; f = t < c.t ? Math.atan2(-(c.spots[k].z - c.out[k].z), c.spots[k].x - c.out[k].x) : k * PI / 2 + PI / 4; } else { p = beside(k); f = k * PI / 2 + PI / 4; } u.spot = { ...p, f, d: 0, v: 0, h: 1, seen: 1 }; });
    }
    const burning = (t) => { const c = g.cascades.findLast((q) => t >= q.t); return c && c.spots && t < c.to ? c : null; };

    function tick(t) {
      const P = g.P, b = g.boss, l = living();
      for (const c of g.cascades) if (!c.spots && t >= c.t - 1 && t < c.to) pick(c); stand(t);
      const c = burning(t); if (c && t >= c.next) { c.next += 2; for (const p of c.spots) { if (near(P, p, BURN)) wound(1370 * soak(), 'Arcane Cascade', true); if (g.random) for (const i of c.slow) if (near(g.mates[i], p, BURN)) wrong(i, .2, 'Arcane Cascade'); } c.slow = []; }
      if (!g.calm) for (const q of g.cascades) for (const h of q.hurt) if (!h.at && t >= h.t && t < h.t + 1) { h.at = 1; if (h.who !== me) wrong(h.who, .2, 'Arcane Cascade'); } else if (h.at && t < h.t) h.at = 0;

      for (const q of g.orbs) {
        // Three teammates go for each, first those of the log who can take it; nobody goes twice while the last one still makes them weak. The player isn't counted on.
        if (!q.set && t >= q.t - 2.8) { q.set = true; const w = pos(tankOf(q)), way = Math.atan2(w.z - b.z, w.x - b.x), n = Math.min(g.flawless ? Math.max(3, q.n) : q.n, 4), can = l.filter((i) => i !== me && i !== q.tank && raid[i].role !== 'tank' && !weakAt(i, q.t)), mid = { x: b.x + Math.cos(way) * 5, z: b.z + Math.sin(way) * 5 }; q.go = [...(g.random ? [] : q.who.filter((i) => can.includes(i))), ...can.filter((i) => g.random || !q.who.includes(i)).sort((x, y) => dist(pos(x), mid) - dist(pos(y), mid))].slice(0, n); q.at = q.go.map(() => ({ x: 0, z: 0 })); }
        if (q.set && !q.out) { const w = pos(tankOf(q)), way = Math.atan2(w.z - b.z, w.x - b.x); q.go.forEach((i, j) => { const m = g.mates[i], o = q.at[j], side = (j - 1) * .9; o.x = b.x + Math.cos(way) * (4.6 + j * .9) - Math.sin(way) * side; o.z = b.z + Math.sin(way) * (4.6 + j * .9) + Math.cos(way) * side; if (m.lure || dist(m, o) > 2) m.lure = { q: o, to: q.t + 1 }; }); }
        if (!q.out && t >= q.t) { q.out = true; q.x = q.ox = b.x; q.z = q.oz = b.z; }
        if (q.out && !q.hit) {
          const w = pos(tankOf(q)), d = dist(w, q), s = Math.min(d, FLY * g.dt); if (d > .01) { q.x += (w.x - q.x) / d * s; q.z += (w.z - q.z) / d * s; } q.fly = cl(1 - d / Math.max(1, dist(w, { x: q.ox, z: q.oz })));
          if (!P.dead && !(g.tank && q.tank === me) && !q.got.some((h) => h.i === me) && near(P, q, TOUCH)) { const again = weakAt(me, t); q.got.push({ i: me, t, again }); wound((again ? 5520 : 930) * soak(), 'Arcane Orb', again); if (!P.dead) P.ills['Arcane Vulnerability'] = { from: t, to: t + WEAK, art: 1298674 }; }
          for (const i of q.go) if (!g.mates[i].dead && !q.got.some((h) => h.i === i) && near(g.mates[i], q, TOUCH + .6)) { q.got.push({ i, t }); g.weak[i] = t + WEAK; g.calm ? wrong(i, .14, 'Arcane Orb', true) : tell({ mate: i, n: Math.round(930 * soak()), name: 'Arcane Orb' }); }
          if (dist(w, q) < 2.6 || t > q.t + 5) { q.hit = t; q.left = Math.max(1, 4 - q.got.length); if (q.tank !== undefined) g.weak[q.tank] = t + WEAK; g.shake = { at: g.now, k: .3 + .3 * q.left }; wound(N.burst * q.left * soak(), 'Arcane Orb', true); for (const i of l) if (i !== me) { const n = N.burst * q.left * soak(); if (g.calm) wrong(i, n / raid[i].max, 'Arcane Orb', true); else tell({ mate: i, n: Math.round(n), name: 'Arcane Orb', big: true }); } }
        }
      }

      for (const q of g.runes) {
        if (!q.set && t >= q.t) { q.set = true; const can = g.targets(RUNE + 1).filter(caster); if (g.random || q.who >= 0 && !l.includes(q.who)) q.who = can.length ? any(can) : -1; if (q.who === me) P.ills['Runic Tempest'] = { from: t, to: t + 12, art: 1295659 }; }
        // today one burst; before the nerf one every second for as long as it lasts, and whoever has it can't get away from it
        if (q.set && (q.hit || 0) < N.pulses && t >= q.t + 1 + (q.hit || 0)) { q.hit = (q.hit || 0) + 1; if (q.who < 0 || !l.includes(q.who)) continue; const o = pos(q.who); if (near(P, o, RUNE)) wound(N.rune * soak(), 'Runic Tempest'); for (const i of l) if (i !== me && near(g.mates[i], o, RUNE)) N.pulses === 1 ? wrong(i, .07, 'Runic Tempest', g.calm) : g.H ? g.H.hurt(i, N.rune * soak(), 'Runic Tempest') : tell({ mate: i, n: Math.round(N.rune * soak()), name: 'Runic Tempest' }); }
      }

      for (const q of g.runs) {
        if (t < q.a || t > q.a + DRY + .5) { if (t >= q.a) q.over = true; continue; }
        if (!q.set) { q.set = true; q.next = q.a + .5; g.asked('Inexorable Advance', { to: q.a + BEATS[3] + .1 }); if (g.random || g.slips) { q.bad = g.flawless ? [] : g.slips ? l.filter((i) => i !== me && raid[i].role !== 'tank' && Math.random() < g.often(.12)) : l.filter((i) => i !== me && raid[i].role !== 'tank').sort(() => Math.random() - .5).slice(0, q.bad.length); flee(q); } }
        for (let n = 1; n < 4; n++) if (q.n < n && t >= q.a + BEATS[n]) { q.n = n; g.shake = { at: g.now, k: .4 }; for (let k = 0; k < 5; k++) { const p = lane(q.d, k, n); if (near(P, p, BLAST)) wound(3275 * soak(), 'Inexorable Advance', true); if (g.random || g.slips) for (const i of q.bad) if (near(g.mates[i], p, BLAST)) wrong(i, .45, 'Inexorable Advance'); } if (n === 3 && (g.random || g.slips)) { q.bad = []; flee(q); } }
        if (t >= q.next && t < q.a + DRY) { q.next += .5; if (inPool(q, P, t)) wound(750 * soak(), 'Overflowing Mana'); if (g.random || g.slips) for (const i of l) if (i !== me && t > q.a + END + 1.5 && inPool(q, g.mates[i], t)) wrong(i, .1, 'Overflowing Mana'); }
      }
      if (!g.calm) for (const h of plan.hurt) if (h[0] <= t && h[0] > t - g.dt && h[1] !== me && /^(Inexorable Advance|Overflowing Mana)$/.test(plan.names[h[3]])) tell({ mate: h[1], n: Math.round(h[2]), name: plan.names[h[3]], big: true });
      const r = wet(t); if (r && inPool(r, P, t)) P.ills['Overflowing Mana'] = { from: t, to: t + .2, art: 1297905, bare: true };
    }
    const inPool = (q, p, t) => { for (let n = 0; n < 4; n++) if (t >= q.a + BEATS[n] + .5) for (let k = 0; k < 5; k++) if (near(p, lane(q.d, k, n), POOL)) return true; return false; };
    // With another side than the log's, everybody goes where they stood in the log, turned to the side that is safe now. Who gets it wrong stops too early and runs on after the last blink.
    function flee(q) {
      const [dx, dz] = DIRS[q.d], [ox, oz] = DIRS[q.was]; for (const m of g.mates) { if (m.i === me || m.dead) continue; const p = F.at(raid[m.i].g, q.a + 11), x = p.x - CX, z = p.z - CZ, along = q.bad.includes(m.i) ? 27 : cl(x * ox + z * oz, 43, 51.5), across = cl(x * -oz + z * ox, -46, 46); m.lure = { q: { x: CX + dx * along - dz * across, z: CZ + dz * along + dx * across }, to: q.a + DRY + .1 }; }
    }

    function dangers(t) {
      const l = [], c = g.cascades.findLast((q) => t >= q.t - .4); if (c && c.spots && t < c.to) for (const p of c.spots) l.push({ q: p, r: BURN + 1, bad: t < c.t + 2.05 ? c.slow : [], anyhow: true, cross: true, dare: { key: p, soak: 1370, every: 2, by: 'Arcane Cascade', r: BURN } });
      if (N.pulses > 1) for (const r of g.runes) if (r.set && r.who >= 0 && t < r.t + 12) l.push({ q: pos(r.who), r: RUNE + 1.5, bad: [r.who], anyhow: true, cross: true });
      const q = !g.random && wet(t); if (q && g.flawless) for (let n = 0; n < 4; n++) if (t >= q.a + BEATS[n] - 1.5) for (let k = 0; k < 5; k++) l.push({ q: lane(q.d, k, n), r: POOL + 1, bad: [] });
      return l;
    }
    function keep(x, z, m) {
      const e = 1.2 + m; if (!m) for (const [a, b] of POSTS) { const d = Math.hypot(x - a, z - b); if (d < 3.7) { x = a + (x - a) * 3.7 / (d || 1); z = b + (z - b) * 3.7 / (d || 1); } }
      return [cl(x, HALL[0] + e, HALL[1] - e), cl(z, HALL[2] + e, HALL[3] - e)];
    }
    if (N.pulses > 1) g.dire = (i) => g.runes.some((q) => q.set && q.who === i && g.t < q.t + 12);
    return { reset, where, tick, dangers, keep, led: (t) => !(g.runs || []).some((q) => t > q.a - 1.5 && t < q.a + DRY) /* his charge is his own */, drag: () => null, away: () => false, up: () => false /* nothing can hurt his images */, minor: () => false, takes: () => 1,
      edge: (x, z) => { const a = x < HALL[0] + 7 ? -1 : x > HALL[1] - 7 ? 1 : 0, b = z < HALL[2] + 7 ? -1 : z > HALL[3] - 7 ? 1 : 0, d = Math.hypot(a, b); return d ? [a / d, b / d] : null; },
      ill: (i, t) => { const l = []; if (i !== me && g.weak[i] > t) l.push(1298674); if (i !== me && g.runes.some((q) => q.set && q.who === i && t < q.t + 12)) l.push(1295659); return l; },
      lit: (t) => new Set(g.runes.filter((q) => q.set && q.who >= 0 && t < q.t + 12).map((q) => q.who)), casts: () => g.orbs.map((q) => ({ name: 'Arcane Orb', from: q.s, to: q.t })),
      // He doesn't die: he stops time and opens his portal.
      won: () => { boss.acts = boss.acts.filter((a) => a.act !== 'die' && a.t < g.t); boss.acts.push({ act: 'stop', t: g.t + .3 }, { act: 'portal', t: g.t + 2.6, to: g.t + 60 }); for (const u of images) u.show = [0, g.t]; } };
  },

  // His orbs, his images' light, the charge and its puddles: drawn as in the replay, where the game has them.
  view(g, { scene, marks, glow }) {
    const N = nums(), BEATS = N.beats, DRY = BEATS[3] + 5, { cl, ease, lerp, env, hash } = REPLAY, TAU = PI * 2, T = THREE;
    // In a replay whatever is between the camera and the middle of the room sinks away. Here the walls stand, and the camera keeps in front of them.
    scene.traverse((m) => { if (m.isMesh && Object.hasOwn(m, 'onBeforeRender') && !m.calm) { const f = m.onBeforeRender, spot = { position: new T.Vector3(CX, 0, CZ) }; m.onBeforeRender = (r, s, cam) => f(r, s, { position: spot.position, matrixWorldInverse: cam.matrixWorldInverse }); } });
    const ball = (t, x, y, z, r, k, c = '#a45cff') => { glow.put(x, y, z, r * 3.4, c, .75 * k); glow.put(x, y, z, r * 1.7, '#e9d4ff', .9 * k); for (let i = 0; i < 26; i++) { const a = t * (2.4 + hash(i) * 2) + i * 2.4, q = Math.sin(i * 1.7 + t * 1.3) * 1.3, e = r * 1.15; glow.put(x + Math.cos(a) * Math.cos(q) * e, y + Math.sin(q) * e, z + Math.sin(a) * Math.cos(q) * e, .3 + r * .32, i % 3 ? '#c58bff' : '#8fd4ff', .75 * k); } marks.put(x, z, r * 2.4, 3, c, .7 * k); };
    const blink = (p, s) => { if (s < -.05 || s > .8) return; marks.put(p.x, p.z, 4.5, 4, '#b48bff', 1.1 * (1 - s / .8), ease(s * 2)); for (let i = 0; i < 16; i++) { const a = hash(i) * TAU; glow.put(p.x + Math.cos(a) * 1.6 * (1 - s), i * .36 + s * 3, p.z + Math.sin(a) * 1.6 * (1 - s), 1, i % 2 ? '#a77bff' : '#9fe0ff', .8 * (1 - s / .8)); } };
    function cascades(t) {
      for (const c of g.cascades) { if (!c.spots || t > c.to + .5) continue; const w = t - c.t + 1;
        if (w < 1.35) c.spots.forEach((p, k) => { const o = c.out[k], at = (v) => { const e = ease(cl(v)); return [lerp(o.x, p.x, e), lerp(o.z, p.z, e)]; }; if (w < 1.2) for (let j = 0; j < 16; j++) { const [x, z] = at(w - j * .03); glow.put(x, 2.6 - j * .04 + Math.sin(j * 2.1) * .5, z, 2.8 - j * .14, j % 3 ? '#8a6bff' : '#a8e4ff', .6 * (1 - j / 16) * Math.min(1, (1.2 - w) * 5)); } if (w >= 1) marks.put(p.x, p.z, BURN, 4, '#b9a0ff', 1.1 * (1 - (w - 1) / .35), ease((w - 1) / .35)); });
        const k = env(t, c.t, c.t + .5, c.to - .3, c.to); if (k < .01) continue;
        c.spots.forEach((p, n) => { marks.put(p.x, p.z, BURN, 3, '#5c4bff', .6 * k); marks.put(p.x, p.z, BURN, 1, '#b9a0ff', .55 * k, .1); for (let i = 0; i < 62; i++) { const id = i + n * 91, u = (t * (.22 + hash(id) * .2) + hash(id + .3)) % 1, r = 7.4 * Math.sqrt(1 - u), a = hash(id + .6) * TAU + t * 1.1 + u * 3; glow.put(p.x + Math.cos(a) * r, 6 * (1 - u) * hash(id + .9) + .3, p.z + Math.sin(a) * r, .5 + hash(id + .1) * .5, i % 4 ? '#9a7bff' : '#8fe0ff', .75 * k * Math.sin(u * PI)); } for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) { const a = i * TAU / 3 + t * .7 - j * .09 + n; glow.put(p.x + Math.cos(a) * 7.7, .3, p.z + Math.sin(a) * 7.7, 1.1 - j * .09, '#b9a0ff', .7 * k * (1 - j / 9)); } }); }
    }
    function orbs(t, ctx) {
      const b = ctx.u[0], HY = 7.6; for (const q of g.orbs) {
        if (t > q.s && t < q.t) { const k = ease((t - q.s) / (q.t - q.s)), x = b.x + Math.cos(b.f) * .4, z = b.z - Math.sin(b.f) * .4; ball(t, x, HY, z, .4 + 1.6 * k, .5 + .5 * k); for (let i = 0; i < 34; i++) { const u = (t * 1.1 + hash(i)) % 1, a = hash(i + .3) * TAU; glow.put(x + Math.cos(a) * 5 * (1 - u), HY + Math.sin(a * 2) * 3 * (1 - u), z + Math.sin(a) * 6 * (1 - u), .6, '#c9a0ff', u * .9 * k); } }
        if (q.out && !q.hit) { const y = lerp(HY, 3, ease((t - q.t) * 3.5)), dx = q.x - q.ox, dz = q.z - q.oz, d = Math.hypot(dx, dz) || 1; ball(t, q.x, y, q.z, 1.1 + .4 * Math.max(1, 4 - q.got.length), 1); for (let i = 1; i < 16; i++) { const w = Math.min(d, i * .55); glow.put(q.x - dx / d * w, y, q.z - dz / d * w, 3.6 - i * .18, '#8a4bff', .4 * (1 - i / 16)); } }
        // a piece of it goes to whoever steps in: green for a good soak, red for one too many
        q.got.forEach((h, n) => { const s = t - h.t, p = ctx.p[h.i]; if (s < 0 || s > 1.5) return; const col = h.again ? '#ff3b4e' : '#7dffc4', pale = h.again ? '#ffc2b8' : '#f4fff4', k = 1 - s / 1.5, f = Math.max(0, 1 - s / .35); glow.put(p.x, 2.6, p.z, 8 * f + 1.5, pale, f); glow.put(p.x, 2.6, p.z, 10 * f, col, .8 * f); marks.put(p.x, p.z, h.again ? 8 : 6, 4, col, 1.4 * Math.max(0, 1 - s / .8), ease(s / .8)); marks.put(p.x, p.z, 2.4, 1, col, k, .2);
          for (let i = 0; i < 22; i++) { const a = i * 2.4 + s * (h.again ? 0 : 3), v = hash(i + n), d = h.again ? s * (5 + v * 9) : 1.6 + v * .5; glow.put(p.x + Math.cos(a) * d, h.again ? Math.max(.2, 2.5 + v * 5 * s - 9 * s * s) : .3 + s * (2.5 + v * 5), p.z + Math.sin(a) * d, .75, i % 3 ? col : pale, k); } });
        const s = q.hit ? t - q.hit : -1; if (s >= 0 && s < 1.3) { const k = 1 - s / 1.3, bad = q.left > 1; for (let i = 0; i < q.left; i++) marks.put(q.x, q.z, bad ? 44 : 30, 4, bad ? '#ff4a78' : '#b27bff', (bad ? 1.6 : 1) * k, ease(cl(s - i * .16))); marks.put(q.x, q.z, bad ? 26 : 15, 3, bad ? '#ff2f6a' : '#8a4bff', k * (bad ? 1 : .7)); glow.put(q.x, 3, q.z, (bad ? 20 : 11) * k, bad ? '#ff9ab4' : '#c9a0ff', k); for (let i = 0; i < (bad ? 200 : 110); i++) { const a = hash(i) * TAU, r = (12 + hash(i + .3) * 26) * s / (1 + s * .4); glow.put(q.x + Math.cos(a) * r, .5 + hash(i + .6) * 5 * (1 - s * .5), q.z + Math.sin(a) * r, .8 + hash(i + .1) * .9, i % 3 ? bad ? '#ff5a86' : '#a868ff' : '#a8e4ff', .9 * k); } }
      }
      // whoever is vulnerable carries a splinter of the orb round with them
      const own = g.P.ills['Arcane Vulnerability']; ctx.p.forEach((p, i) => { const to = i === g.me ? own ? own.to : 0 : g.weak[i], k = cl((to - t) / .6); if (k <= 0) return; for (let j = 0; j < 5; j++) { const f = t * 2.6 + i - j * .16; glow.put(p.x + Math.cos(f) * 1.7, 2.4 + Math.sin(f * .7) * .4, p.z + Math.sin(f) * 1.7, j ? .7 - j * .1 : 1, j ? '#a86bff' : '#f0dcff', k * (1 - j / 5)); } });
    }
    function charge(t) {
      for (const q of g.runs) { if (t < q.a - .1 || t > q.a + DRY + 1) continue;
        for (let k = 0; k < 5; k++) BEATS.forEach((b, n) => { const p = lane(q.d, k, n), s = t - q.a - b; if (!n) blink(p, s); else if (s > -.22 && s < .7) { const o = lane(q.d, k, n - 1), v = s + .22; for (let j = 0; j < 26; j++) { const w = j / 25; if (w > v / .22) break; const h = hash(j + k * 9); glow.put(lerp(o.x, p.x, w) + (h - .5) * 1.4, .6 + h * 5, lerp(o.z, p.z, w) + (hash(j * 3) - .5) * 1.4, 1.8, j % 2 ? '#8f6bff' : '#cfe6ff', .7 * (1 - v / .92)); } if (v < .4) for (const w of [o, p]) glow.put(w.x, 2.6, w.z, 9 * (1 - v / .4), '#b48bff', .8); if (s >= 0) marks.put(p.x, p.z, BLAST, 4, '#b9a0ff', 1.2 * (1 - s / .7), ease(s * 1.8)); }
          const w = env(t, q.a + b + .5, q.a + b + .8, q.a + DRY - .5, q.a + DRY + .3); if (w < .01) return; marks.put(p.x, p.z, POOL, 2, '#6a35e0', .5 * w, ease((s - .5) / .35), t + (k * 5 + n) * 7, { light: '#f08cf0' }); for (let i = 0; i < 16; i++) { const id = i + (k * 5 + n) * 17, u = (t * .6 + hash(id)) % 1, a = hash(id + .3) * TAU, d = Math.sqrt(hash(id + .6)) * (POOL - 1); glow.put(p.x + Math.cos(a) * d, u * 2.6, p.z + Math.sin(a) * d, .75, i % 2 ? '#b07bff' : '#e0a8ff', .7 * w * Math.sin(u * PI)); } }); }
    }
    function rune(t, ctx) { for (const q of g.runes) { if (!q.set || q.who < 0) continue; const p = ctx.p[q.who], k = env(t, q.t, q.t + .3, q.t + 11.6, q.t + 12); if (k < .01) continue; const hot = Math.max(0, 1 - Math.abs(t - q.t - (N.pulses > 1 ? Math.max(1, Math.round(t - q.t)) : 1)) * 2); marks.put(p.x, p.z, RUNE, 3, '#ff5fd0', (.35 + .5 * hot) * k); marks.put(p.x, p.z, RUNE, 1, '#ff9be6', .7 * k, .12); for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) { const a = i * PI / 4 + t * 1.6 - j * .05, y = .5 + (i % 2) * 1.6 + Math.sin(t * 3 + i) * .5; glow.put(p.x + Math.cos(a) * 4.7, y, p.z + Math.sin(a) * 4.7, 1.1 - j * .15, j ? '#ff6fd8' : '#ffffff', .7 * k * (1 - j / 6)); } } }
    // Time stops: a clock over the floor, then his way out
    function stop(ctx) {
      const s = g.now - g.ended - .3, b = ctx.u[0], t = g.now; if (s < 0) return; const k = ease(s * 2), turn = ease(s) * 5; marks.put(b.x, b.z, 45, 4, '#ffe9a8', 1.3 * (1 - cl(s / 1.4)), ease(s / 1.4)); marks.put(b.x, b.z, 16, 1, '#ffdf8a', .7 * k, .3); marks.put(b.x, b.z, 13.4, 1, '#ffdf8a', .5 * k, .12);
      for (let i = 0; i < 12; i++) for (let j = 0; j < (i % 3 ? 3 : 6); j++) { const a = i * PI / 6; glow.put(b.x + Math.cos(a) * (15.4 - j * .5), .25, b.z + Math.sin(a) * (15.4 - j * .5), .9, '#ffe08a', .8 * k); } for (const [len, a] of [[12, turn], [8, turn * .4 + 2]]) for (let j = 4; j < len * 2; j++) glow.put(b.x + Math.cos(a) * j * .5, .3, b.z + Math.sin(a) * j * .5, .8, '#fff2c4', .7 * k); for (let i = 0; i < 90; i++) glow.put(b.x + (hash(i) - .5) * 60, .5 + hash(i + .3) * 9, b.z + (hash(i + .6) - .5) * 60, .45, '#ffe9b0', .7 * k);
      const o = ease((s - 2.4) / 4); if (o > 0) { const x = b.x + Math.cos(b.f) * 8.5, z = b.z - Math.sin(b.f) * 8.5, f = b.f + PI / 2, px = Math.cos(f), pz = -Math.sin(f), w = 2.6 * o, h = 4.4 * o; marks.put(x, z, 7 * o, 3, '#7f5bff', .9 * o); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + t * 1.5; glow.put(x + px * Math.cos(a) * w, 5 + Math.sin(a) * h, z + pz * Math.cos(a) * w, 1, i % 3 ? '#8a55ff' : '#a8c8ff', .6 * o); } for (let i = 0; i < 120; i++) { const u = (hash(i) + t * .35) % 1, a = hash(i + .5) * TAU + (1 - u) * 5; glow.put(x + px * Math.cos(a) * w * u, 5 + Math.sin(a) * h * u, z + pz * Math.cos(a) * w * u, 1.3, i % 2 ? '#3f2bd0' : '#4f7fff', .28 * o); } }
    }
    function draw(t, ctx) { if (g.over === 'won') return stop(ctx); charge(t); cascades(t); orbs(t, ctx); rune(t, ctx); }
    // How far behind the player the camera can go before a wall or a pillar
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch), side = (p, v, lo, hi) => (v > 0 ? (p - lo) / v : v < 0 ? (p - hi) / v : 1e9); d = Math.max(2.5, Math.min(d, side(look.x, c * h, HALL[0] + .6, HALL[1] - .6), side(look.z, s * h, HALL[2] + .6, HALL[3] - .6)));
      for (let k = 1; k <= 12; k++) { const w = d * k / 12, x = look.x - c * h * w, z = look.z - s * h * w; if (POSTS.some(([a, b]) => Math.hypot(x - a, z - b) < 4.2)) return Math.max(2.5, d * (k - 1) / 12); } return d; };
    return { draw, reach };
  },
};
G.twin('dellynar', { stout: [NOW.max, FIRST.max], health: (P) => G.stout(P) * P.units[0].max, tank: { ...G.BOSSES.dellynar.tank, blows: { "Del'lynar Songwood": { every: 1.5, n: FIRST.blow } } } });
})(globalThis.GAME = globalThis.GAME || {});
