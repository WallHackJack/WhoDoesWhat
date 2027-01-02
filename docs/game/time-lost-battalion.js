// The Time-Lost Battalion: everything only they do (what a boss's file has to have is said in sonya.js). Three of them take turns, and their health says when, not the log's clock:
//   Vaelorian, Basaltus, Astraea, and the same three again. At half health the next one comes, at 40% the old one leaves, with the health they have. The second time the next one comes at 10%, and each stays until they die.
// The teammates stand where the log has them in the same part of the fight (`seat`), and hit whoever's turn it is (`aims`), some of them the host.
// Out of the one kill we have a log of (Dec 29, 172 seconds, 20 raiders), before resistances unless said otherwise. The shares of health are from the guides and fit it: the log has 50% four to five seconds before each arrival, and they left with 26% to 29%.
//   Vaelorian, 485,826: two blades, 4,500 and 2,250 every 2.3 seconds. Chaos Brand every 16.6, on the tank: 8 seconds, 690 each, and a patch of Fel Fire every second where they stand, 1,031 a second to anybody in it, gone after about 11.
//     Fel Kindling: 1.5 seconds of casting, then 344 each second to 4 or 5 raiders and those next to them until it is dispelled (after 1 to 5). Metamorphosis, 3 seconds after the next one came: 3 seconds of casting, then a demon, whose Chaotic Attack hit five standing together for 1,340.
//   Basaltus, 528,693: 6,700 every 3.5 seconds. Curse of the Mountain every 15: the tank is rooted, decursed after 2. Boulder Toss every 16, 2 seconds of casting: he turns around to the raid. 3,209 to whom it hits (nobody in that kill).
//     Avalanche Wave, 4 seconds of casting: everybody is thrown up for 2 seconds, 1,210 near him after armor, half of it 25 yards off. His last deed of his first turn too.
//   Astraea, 428,670: 2,300 every 1.8. Phasic Rend on the tank, 1,000; ten seconds later it goes off on the whole raid, 620 each after resistances, 1,000 on the tanks. Arcane Bloom every 11 to 30: one raider; dispelled it throws those near and is on another one 2 seconds later, four times.
//     Prismatic Aegis, 29 seconds in: a shield of 60,000, broken after 8 seconds. One raider was hit meanwhile, 2,199.
//   The host, three each time, from the same corner: Huntress and two Archers, then Dryad, Archer and Treant Sapling, then the first again. 18,516 and 8,991 health.
//     Arrow: 2 seconds of casting, anybody, 260 to 430. Glaive every 6 to 10: 1,320, and an eighth less for each of up to four more. Poison Spear 1,087 to up to three, then 172 a second for 10 and slow.
// Whoever comes back (or comes) goes for somebody who is no tank first: one blow, 1,400 to 4,400.
// Guesses: how wide and fast it rolls; what falls from the sky during the Aegis (a guide has missiles of 2,300; where and how often is made up), what the Bloom does when it goes off (850), how near is near for the Kindling (6), the Bloom (8) and the
//   Chaotic Attack (8: the guides say 8 or 10), how often the demon strikes, where the host stands, all places of the practice pull. Ten raiders meet fewer of the host and a smaller shield. Crush Armor and the Druid of the Claw, which guides name, are in no log of ours and not in here.
// Before the nerf of Dec 16 (FIRST, out of nine pulls of Dec 10 to 15): 809,710, 881,155 and 714,450 health and a quarter more in every blow. The Kindling took one raider more, the Chaotic Attack did 1,675 within 10 yards, a boulder 8,023, what falls during the Aegis 2,783. Its shield was two thirds bigger (Blizzard's notes; the logs have it up 12 seconds instead of 7).
// Blizzard also names the Phasic Rend, but the logs have it as now. Turns and times were the same.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3339, NEVER = 1e9, FIRE = 3.1, KINDLE = 6, BLOOM = 8, ROLL = 4.5, SPEED = 17, FAR = 52, ORB = 4, YOU = .3; // YOU: how often something picks the player: a choice of the game
const NAMES = ['Vaelorian', 'Basaltus', 'Astraea'], [V, B, A] = [0, 1, 2], HUES = ['#8dff3a', '#ffb04a', '#d58cff'], MAX = [485826, 528693, 428670], SIZE = [9, 12.5, 8.5];
const SWING = [{ every: 1.15, n: 3375 }, { every: 3.5, n: 6700 }, { every: 1.8, n: 2400 }];
const NOW = { kindle: 0, chaos: [1340, 8, 2600], boulder: 3209, shield: 6e4, orb: 2300 }, FIRST = { kindle: 1, chaos: [1675, 10, 3250], boulder: 8023, shield: 1e5, orb: 2850 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
// What they do and when: the first time, then every so often, for their first turn and their second
const DEEDS = [
  { brand: [[5.1, 16.6], [4, 16.6]], kindle: [[13.2, 19], [12, 19]] },
  { curse: [[5.6, 15.3], [8, 15.3]], boulder: [[9, 15.8], [3.5, 11]], wave: [[21.4, 28], [20, 28]] },
  { rend: [[5.2, 11.5], [4, 11.5]], bloom: [[7.7, 14], [2.5, 14]], aegis: [[29.5, 45], [25, 45]] },
], LASTS = { kindle: 1.5, boulder: 2, wave: 4 }, CALLED = { brand: 'Chaos Brand', kindle: 'Fel Kindling', curse: 'Curse of the Mountain', boulder: 'Boulder Toss', wave: 'Avalanche Wave', rend: 'Phasic Rend', bloom: 'Arcane Bloom', aegis: 'Prismatic Aegis' };
const HOST = [['Huntress', 18516, 2], ['Archer', 8991, 4], ['Dryad', 18516, 1], ['Treant Sapling', 8991, 2]], WAVES = [['Huntress', 'Archer', 'Archer'], ['Dryad', 'Archer', 'Treant Sapling'], ['Huntress', 'Archer', 'Archer']], BLOWS = { Huntress: [2.2, 2500], Dryad: [2.2, 2100], 'Treant Sapling': [2, 750] };
// The garden: its fence, and the statue and the lamps one can't walk through, as in ../replay/fights/time-lost-battalion/fight.js
const WALLS = [-69, 75.5, -38.5, 110], POSTS = [[4.5, 34, 7.6], [18, 10, 1.1], [-9, 9, 1.1], [20, 41, 1.1], [-13, 39.5, 1.1], [39, -14, 3], [-17, -13, 2.6], [-25, -9, 3]], CORNER = [19, -27];
const parts = () => REPLAY.fight.parts, turnOf = (k) => k % 3;

(G.BOSSES = G.BOSSES || {})['time-lost-battalion'] = {
  tank: { blows: Object.fromEntries(NAMES.map((n, i) => [n, SWING[i]])), heal: 1.15, magic: /^(Chaos Brand|Fel Fire|Fel Kindling|Phasic Rend|Arcane Bloom|Prismatic Aegis|Curse of the Mountain)$/ },
  enc: ENC, id: 'time-lost-battalion', name: 'Time-Lost Battalion', raid: 'Hyjal Summit', stands: [0, 0], files: [], reach: SIZE[0], start: 9, dist: 21, pair: true, turns: true,
  colors: { 'Fel Kindling': '#8dff3a', Metamorphosis: '#b04dff', 'Boulder Toss': '#d8c7a0', 'Avalanche Wave': '#ff9a3c', 'Time-Lost Arrow': '#ffd34a', 'Poison Spear': '#a6e03a' }, dark: /^(Chaos Brand|Fel Fire|Fel Kindling)$/,
  from: { 'Chaos Brand': NAMES[V], 'Fel Fire': NAMES[V], 'Fel Kindling': NAMES[V], 'Chaotic Attack': NAMES[V], 'Boulder Toss': NAMES[B], 'Avalanche Wave': NAMES[B], 'Curse of the Mountain': NAMES[B], 'Phasic Rend': NAMES[A], 'Arcane Bloom': NAMES[A], 'Prismatic Aegis': NAMES[A], 'Time-Lost Arrow': 'Archer', Glaive: 'Huntress', 'Poison Spear': 'Dryad', 'Slow Poison': 'Dryad', Huntress: 'Huntress', Dryad: 'Dryad', 'Treant Sapling': 'Treant Sapling' },
  art: { 'Chaos Brand': 1290793, 'Fel Fire': 1313148, 'Fel Kindling': 1290729, Metamorphosis: 1291019, 'Chaotic Attack': 1294592, 'Curse of the Mountain': 1313152, 'Boulder Toss': 1291080, 'Avalanche Wave': 1291138, 'Phasic Rend': 1294938, 'Arcane Bloom': 1313330, 'Prismatic Aegis': 1291148, 'Time-Lost Arrow': 1294122, Glaive: 1289449, 'Poison Spear': 1294189, 'Slow Poison': 1294208 },
  live: /^(Chaos Brand|Fel Fire|Fel Kindling|Chaotic Attack|Curse of the Mountain|Boulder Toss|Avalanche Wave|Phasic Rend|Arcane Bloom|Prismatic Aegis|Time-Lost Arrow|Glaive|Poison Spear|Slow Poison)$/, sure: /^(Chaos Brand|Fel Kindling|Curse of the Mountain|Avalanche Wave|Phasic Rend|Arcane Bloom|Time-Lost Arrow|Glaive|Poison Spear|Slow Poison)$/, unseen: { tanks: 60, rest: 110 } /* the Bloom, and the host's later waves */,
  ground: () => 0,

  // A pull nobody ever did, for a browser without one: their own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 167.4, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const WAY = [[[-1, 6, -5], [5, 6, -4], [10, -2, 5], [18, -8, 2], [30, -4, 5], [36, 12, 3], [LEN, 12, 3]], [[29, 15, -1], [68, 15, 1], [75, -10, 16], [84, -10, 16], [136, 26, 20], [LEN, 26, 20]], [[68, -14, 8], [75, -19, 20], [88, -19, 17], [99, -18, 0], [115, -16, 0], [121, -2, 5], [150, -8, 16], [160, -8, 12], [LEN, -4, 5]]].map((l) => l.map(([t, x, z]) => [t, ...put(x, z), 1.6, 1]));
    const back = [[113.5, 4, 0], [120, 2, 9], [136.5, 2, 9]].map(([t, x, z]) => [t, ...put(x, z), 1.6, 1]); WAY[0].splice(-1, 1, [44, ...put(12, 3), 1.6, 1], ...back);
    const ON = [[0, 40.5, 0], [40.5, 83, 1], [83, 128, 2], [128, 136.6, 0], [138.5, 151.5, 1], [153, LEN, 2]], main = (t) => (ON.find(([a, b]) => t >= a && t < b) || ON.find(([a]) => a > t) || ON[5])[2];
    const at = (u, t) => { const l = WAY[u]; let i = 0; while (i < l.length - 1 && l[i + 1][0] <= t) i++; const p = l[i], q = l[Math.min(i + 1, l.length - 1)], k = q[0] > p[0] ? R.cl((t - p[0]) / (q[0] - p[0])) : 0; return [R.lerp(p[1], q[1], k) - c[0], c[1] - R.lerp(p[2], q[2], k)]; };
    const raid = G.crew((i, role) => { // the tanks in front of whoever's turn it is, melee behind, the others on the near side of the garden
      const home = (t) => { const u = main(t), [x, z] = at(u, t), n = Math.floor(t / 11 + i * .37), k = R.ease((t / 11 + i * .37 - n) * 5), sway = R.lerp(R.hash(i * 5 + n) - .5, R.hash(i * 5 + n + 1) - .5, k); if (role === 'ranged' || role === 'healer') { const j = i - 5; return [x * .45 + (j - 2) * 7.5 + sway * 5, -17 - (j % 2) * 6 + z * .45 + sway * 4]; } const a = role === 'tank' ? 4.9 + i * .7 : 1.75 + (i - 3) * .55 + sway * .4, r = role === 'tank' ? 5.5 + i * 6 : SIZE[u] - 1.5; return [x + Math.cos(a + PI) * r, z - Math.sin(a + PI) * r]; };
      const o = []; for (let t = -1; t <= LEN; t += .5) { let [x, z] = home(Math.max(0, t)); const k = R.cl((t + 1) / 2.5); if (role !== 'ranged' && role !== 'healer') z = R.lerp(z - 12, z, k); const [X, Z] = at(main(t), t); o.push([t, ...put(x, z), Math.atan2(-(Z - z), X - x), 1]); } return o; });
    const own = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], hurt = [], hit = (t, i, n, name, u = 0) => { if (t < LEN) hurt.push([t, i, n, spell(name), 0, u]); };
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = .8 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(own[cls] || 'Melee'), main(t)]); });
    for (let t = 1.2; t < LEN; t += 2.3) { const u = main(t); hit(t, u === 1 ? 1 : 0, 1450 * (.7 + .6 * R.hash(t)), 'Melee', u); } for (const [a, b, u, i] of [[30, 40, 1, 1], [70, 82, 2, 0], [115, 127, 0, 0]]) for (let t = a; t < b; t += 3) hit(t, i, 1300, 'Melee', u); for (const [a, b] of [[25, 40], [86, 104], [144, 166]]) for (let t = a; t < b; t += 2.2) hit(t, 1, 800, 'Melee', 3);
    for (const t of [5, 22, 118]) for (let s = 1; s <= 8; s++) hit(t + s, 0, 500, 'Chaos Brand'); for (const t of [54.9, 82.9]) G.CREW.forEach((_, i) => hit(t, i, 820, 'Avalanche Wave')); for (const t of [84, 93.7, 99.8, 124, 135]) G.CREW.forEach((_, i) => hit(t, i, 620, 'Phasic Rend'));
    for (const t of [14.7, 133]) for (let s = 0; s < 4; s++) for (const j of [3, 7]) hit(t + s, j, 344, 'Fel Kindling'); for (const [a, b, n] of [[24, 40, 1], [86, 104, 1], [144, 166, 2]]) for (let t = a, k = 0; t < b; t += 3.2 / n, k++) hit(t, 2 + (k * 3) % 8, 340, 'Time-Lost Arrow'); for (const t of [28, 35, 148, 156, 163]) for (let k = 0; k < 3; k++) hit(t + k * .3, 1 + (t + k * 3) % 9 | 0, 1000 - 120 * k, 'Glaive');
    hurt.sort((a, b) => a[0] - b[0]); const turns = [[[0, 40.5], [113.5, 136.5]], [[29.5, 83], [138.5, 151.5]], [[68.8, 128], [153, 167.4]]];
    return { id: 'time-lost-battalion', name: 'Time-Lost Battalion', where: '', kill: true, made: turns, len: LEN, c, room, units: NAMES.map((name, u) => ({ name, max: MAX[u], from: turns[u][0][0], to: turns[u][1][1], died: true, at: WAY[u] })), raid, spells: S, hits, heals: [], hurt, casts: [], summons: [], chase: [], press: [], power: [], auras: [] };
  },

  lap: (P, end) => ({ from: Math.max(5, end - 50), gap: 0 }), // only for whom the others hit and when; where they stand is up to `seat`
  prepare({ P, D, plan, LEN, MORE, me }) {
    const own = NAMES.map((n) => P.units.findIndex((u) => u.name === n)), to = (i) => { const k = own.indexOf(i); return k < 0 ? 3 : k; };
    // When each of them was there, and so the six parts of the log's fight: each begins with somebody coming
    const turns = P.made || own.map((u, n) => { const ts = [...P.hits.filter((h) => h[7] === u && !(h[4] & 2) && h[4] < 4), ...P.hurt.filter((h) => h[5] === u && !/^(Fel Fire|Phasic Rend|Arcane Bloom)$/.test(P.spells[h[3]]))].map((h) => h[0]).sort((a, b) => a - b), l = []; for (const t of ts) { const q = l.at(-1); if (q && t - q[1] < 12) q[1] = t; else l.push([t, t]); } return l.filter((q) => q[1] - q[0] > 3).slice(0, 2); });
    const last = LEN - 1; plan.turns = NAMES.map((_, u) => [0, 1].map((r) => turns[u][r] || turns[u][0] || [LEN * (u + r * 3) / 6, LEN * (u + r * 3 + 1.3) / 6])); plan.turns[V][0][0] = 0; const order = [0, 1, 2, 3, 4, 5].map((k) => plan.turns[k % 3][k > 2 ? 1 : 0]);
    plan.parts = order.map(([a], k) => ({ a, b: Math.max(a + 2, Math.min(last, (order[k + 1] ? order[k + 1][0] : LEN) - .3)) }));
    // The tank each of them had, out of who was hit by whom
    const tanks = P.raid.map((_, i) => i).filter((i) => P.raid[i].role === 'tank'); plan.tanks = own.map((u) => { const n = (i) => P.hurt.filter((h) => h[1] === i && h[5] === u && P.spells[h[3]] === 'Melee').length; return tanks.slice().sort((a, b) => n(b) - n(a)); });
    const pool = own.map((i) => plan.pool[i] || 0), many = P.raid.length > 12 ? 1 : .5, sum = pool.reduce((a, b) => a + b, 0), host = HOST.filter((_, k) => many === 1 || k !== 1).reduce((n, [, max, c]) => n + max * c, 0) * .9, all = MAX.reduce((a, b) => a + b, 0); plan.big = many === 1;
    G.sorer(plan, P, { Melee: 1.25 });
    plan.pool = pool.map((n, u) => Math.max(2e4, P.made ? (sum - host) * MAX[u] / all : n)); // nobody hit the host in the made-up one, so that was all on the three
    for (const h of plan.hits) h[7] = to(h[7]); for (const h of plan.hurt) h[5] = to(h[5]);
    D.units = [...NAMES.map((name, u) => ({ ...(P.units[own[u]] || P.units[0]), name, from: u ? -99 : 0, to: LEN + MORE, died: false })), ...HOST.flatMap(([name, max, n]) => Array.from({ length: n }, () => ({ name, max, live: true })))]; D.auras = []; D.summons = [];
    return new RegExp('^(' + [...Object.values(CALLED), 'Fel Fire', 'Metamorphosis', 'Chaotic Attack', 'Time-Lost Arrow', 'Glaive', 'Poison Spear', 'Slow Poison'].join('|') + ')$');
  },

  sim(g, { wound, near, living, pos, tell, any, thrown }) {
    const R = REPLAY, N = nums(), CHAOS = N.chaos[1], { cl, lerp } = R, { F, plan, me } = g, { units, raid } = F, three = units.slice(0, 3), host = units.filter((u) => u.live), L = parts(), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .8 + Math.random() * .2, dead = (i) => (i === me ? !!g.P.dead : !!g.mates[i].dead), role = (i) => raid[i].role;
    const all = raid.map((_, i) => i), dps = (i) => role(i) === 'melee' || role(i) === 'ranged', BIG = plan.big, SHIELD = Math.round(N.shield * cl(raid.length / 20, .4, 1.3)), LISTS = ['comings', 'waves', 'curses', 'brands', 'patches', 'kindled', 'kindles', 'metas', 'chaos', 'rends', 'cuts', 'booms', 'blooms', 'shields', 'arrows', 'glaives', 'spears', 'slow'];
    // stage: whose arrival was last, 0 to 5. S[u]: what there is to know of each of the three.
    let stage, came, next, S, seats, wave, waved, called, busy, loose, meta, strikes, aegis;
    const spots = three.map(() => ({ x: 0, z: 0, f: 0, d: 0, v: 0, h: 1, seen: 1 }));
    const here = (u) => S[u].on && !S[u].dead, turn = (k) => (k > 2 ? 1 : 0), life = (u) => cl(1 - (g.dealt[u] - S[u].soaked - (aegis && u === A ? g.dealt[A] - aegis.from : 0)) / plan.pool[u], 0, 1), low = (u) => S[u].round > 0 && life(u) <= 0;
    // Whoever's turn it is: the one who has been here longest
    const main = () => { const l = [0, 1, 2].filter(here); return l.length ? l.reduce((a, b) => (S[b].at < S[a].at ? b : a)) : Math.min(5, stage + 1) % 3; };
    const reset = () => {
      for (const k of LISTS) L[k].length = 0; L.play.own = true; L.play.struck = -99; for (const a of L.away) a.length = 0;
      stage = 0; came = 0; next = null; busy = [0, 0, 0]; wave = 0; waved = 22; called = -99; loose = null; meta = null; strikes = []; aegis = null; S = three.map((_, u) => ({ on: u === V, round: 0, at: 0, dead: false, soaked: 0, due: {}, swing: 0 })); seats = raid.map(() => null);
      for (const u of [B, A]) L.away[u].push([-99, NEVER]); three.forEach((u, i) => { u.dies = NEVER; if (i) u.show[1] = NEVER; u.acts = []; Object.assign(spots[i], F.at(u.g, 0), { v: 0, d: 0, h: 1, seen: 1 }); if (i) u.spot = spots[i]; });
      Object.assign(g, { rolls: [], orbs: [], words: [], scorch: 0, chain: [], fires: L.patches, kindled: L.kindled }); g.P.ills = {}; deeds(V, 0, 0); if (!g.tank) g.holder = holder; else { g.tank.give(V, me); g.tank.give(A, me); }
    };
    const deeds = (u, r, t) => { S[u].due = {}; for (const k in DEEDS[u]) S[u].due[k] = t + DEEDS[u][k][r][0]; };
    const say = (s, c, small) => g.words.push({ s, c, at: g.t, small });

    // ---- damage ----
    // `sure`: nobody could have stepped out of it, so it hits the careful too, but kills only those a healer who is played has let down.
    const hurt = (i, n, by, { big, tick, sure } = {}) => { if (i === me) return wound(n, by, big, tick); if (dead(i)) return; if (g.H) return g.H.hurt(i, n, by); const m = g.mates[i]; if (!tick) tell({ mate: i, n: Math.round(n), name: by, big }); if (role(i) === 'tank') return; if (g.random) { m.hurt = Math.min(sure || g.flawless ? Math.max(m.hurt, .6) : 1, m.hurt + n / raid[i].max); if (m.hurt >= 1) m.dead = { t: g.t }; } else m.hurt = Math.min(Math.max(m.hurt, .5), m.hurt + n / raid[i].max); };
    const holder = (u) => { if (g.tank && u < 3) return g.holder(u); const l = plan.tanks[u].filter((i) => i !== me && !dead(i)); return l[0] ?? living().sort((a, b) => dist(pos(a), spots[u]) - dist(pos(b), spots[u]))[0] ?? -1; };
    const spare = () => { const has = [0, 1, 2].filter(here).map(holder), l = all.filter((i) => role(i) === 'tank' && i !== me && !dead(i)); return l.find((i) => !has.includes(i)) ?? l[0] ?? (g.tank && !dead(me) ? me : living().filter((i) => i !== me).sort((a, b) => dist(pos(a), g.boss) - dist(pos(b), g.boss))[0] ?? me); };
    const fling = (i, q, far) => { if (i === me) return thrown(q, far, .8); const m = g.mates[i], d = dist(m, q) || 1; if (role(i) !== 'tank') m.fly = { t: g.t, x: (m.x - q.x) / d * far / 1.2, z: (m.z - q.z) / d * far / 1.2 }; };
    // One raider for something: now and then the player, whoever else `of` allows
    const pick = (of = () => true, you = YOU) => { if (!g.P.dead && !g.lucky && of(me) && Math.random() < you) return me; const l = g.targets(BLOOM + 2).filter((i) => i !== me && of(i)); return l.length ? any(l) : g.P.dead || !of(me) ? -1 : me; };
    // A place to take something to: away from everybody
    const clear = (i, far) => { const p = pos(i), l = living().filter((k) => k !== i).map(pos); let best = p, top = -1; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, [x, z] = keep(p.x + Math.cos(a) * far, p.z + Math.sin(a) * far, 1.5), v = l.reduce((m, q) => Math.min(m, Math.hypot(q.x - x, q.z - z)), 30) - Math.hypot(x, z) * .05; if (v > top) { top = v; best = { x, z }; } } return best; };
    const frees = (i) => living().some((k) => k !== me && role(k) === 'healer'), wise = () => (g.slips ? Math.random() > g.often(.2) : g.calm || Math.random() < .7), sure = () => g.calm && !g.slips; // sure: nobody of them is hit by what one can get out of

    // ---- who is here ----
    const LOG = (u) => plan.turns[u][Math.min(1, S[u].round)];
    // The log's second in the same part of the fight, as long after its beginning
    const clock = (t) => { const q = plan.parts[stage]; return cl(q.a + t - came, q.a - (stage ? 0 : 1), q.b); };
    // They walk there, however far it is from where the last part left them
    const seat = (i, t) => { const p = F.at(raid[i].g, clock(t)), q = seats[i]; if (q && t > 0) { const d = Math.hypot(p.x - q.x, p.z - q.z), k = d ? Math.min(1, 8.5 * (g.dt || .02) / d) : 1; p.x = q.x + (p.x - q.x) * k; p.z = q.z + (p.z - q.z) * k; } return seats[i] = p; };
    // Where the log has them in this turn. Who outstays it stays where they were last.
    const home = (u, t) => { const [a, b] = LOG(u); return F.at(three[u].g, cl(clock(t), a, b)); };
    const arrive = (k, t) => {
      const u = turnOf(k), q = S[u]; stage = k; came = t; Object.assign(q, { on: true, round: turn(k), at: t, swing: t + 2.6 }); busy[u] = t + 2; const p = home(u, t); Object.assign(spots[u], { x: p.x, z: p.z, f: p.f, v: 0 }); for (const a of L.away[u]) if (a[1] === NEVER) a[1] = t; L.comings.push({ u, t, up: 1, x: p.x, z: p.z }); g.wounds[u] = {}; deeds(u, q.round, t); say(NAMES[u], HUES[u]); g.shake = { at: g.now, k: .5 };
      if (!g.tank) { const l = g.targets().filter((i) => role(i) !== 'tank' && dist(pos(i), p) < 22), i = l.includes(me) && Math.random() < YOU ? me : l.filter((i) => i !== me)[Math.random() * l.filter((i) => i !== me).length | 0]; if (i !== undefined) { loose = { u, i, t: t + 2.2 }; if (i === me) { say(`${NAMES[u]} is on you`, '#ff6b5a', true); } } }
      if (k === 2 && wave < 2) waved = Math.max(waved, t + 14); if (k === 4 && t > called + 35 && !up().length) { waved = t + 3.5; wave = Math.max(wave, 2); }
    };
    const leave = (u, t) => { const q = S[u]; q.on = false; const s = spots[u]; L.away[u].push([t, NEVER]); L.comings.push({ u, t, up: 0, x: s.x, z: s.z }); g.wounds[u] = {}; if (aegis && u === A) drop(t); };
    const fall = (u, t) => { const q = S[u]; q.dead = true; three[u].acts = three[u].acts.filter((a) => a.t <= t && !(a.to > t)); three[u].acts.push({ act: 'die', t, w: [0, 99] }); three[u].dies = t; g.wounds[u] = {}; if (meta && u === V) { meta.to = Math.min(meta.to, t); meta = null; } if (aegis && u === A) drop(t); if (u === B) for (const w of L.waves) if (w.t > t) w.t = w.s = NEVER; for (const r of g.rolls) if (u === B && r.t > t) r.gone = true; for (const q of L.kindles) if (u === V && q.t > t) q.t = q.s = NEVER; };
    function turns(t) {
      const u = turnOf(stage), q = S[u], r = turn(stage);
      if (stage < 5 && next === null && t > came + 4 && life(u) <= (r ? .1 : .5)) next = t + (r ? 3 : 4); if (stage < 5 && next !== null && t >= next) { next = null; arrive(stage + 1, t); }
      // the one before leaves (or has died)
      for (const u of [0, 1, 2]) { const q = S[u]; if (!here(u)) continue; if (low(u)) { fall(u, t); continue; }
        if (q.round || turnOf(stage) === u && stage < 3) continue; const since = t - came;
        if (u === V) { if (!meta && since > 3.2 && t >= busy[V]) begin(V, 'meta', t); else if (meta && t >= meta.to) { meta = null; leave(V, t); } }
        else if (life(u) <= .4 && since > 8 && t >= busy[u]) { if (u === B && !q.bye) { q.bye = true; begin(B, 'wave', t); } else if (u === A && aegis && life(A) > .2) continue; else leave(u, t); } }
    }
    // Where the three are. A tank who is played leads them (tank.js).
    function walk(u, t, p) {
      const s = spots[u], q = S[u]; if (q.dead || !q.on) return s; if (g.tank && g.tank.led(u)) return s; const dt = g.dt || .02, h = home(u, t), x0 = s.x, z0 = s.z, d = Math.hypot(h.x - s.x, h.z - s.z), k = d ? Math.min(1, 9 * dt / d) : 0; s.x += (h.x - s.x) * k; s.z += (h.z - s.z) * k; s.v = lerp(s.v, Math.hypot(s.x - x0, s.z - z0) / dt, .2); s.d += Math.hypot(s.x - x0, s.z - z0);
      const roll = g.rolls.find((r) => u === B && t > r.s && t < r.t + .5), i = loose && loose.u === u ? loose.i : holder(u), o = i >= 0 ? pos(i) : null, f = roll ? roll.a : o ? Math.atan2(-(o.z - s.z), o.x - s.x) : s.f; s.f = R.turn(s.f, f, Math.min(1, dt * 7)); return s;
    }
    const where = (t, p) => { if (t < 0) { Object.assign(spots[V], F.at(three[V].g, t), { h: 1, seen: 1 }); return Object.assign(p, spots[V]); } for (const u of [B, A]) { const s = walk(u, t); if (!(g.tank && g.tank.led(u))) three[u].spot = s; } if (g.tank && g.tank.led(V)) { Object.assign(spots[V], { x: p.x, z: p.z, f: p.f, v: p.v, d: p.d }); } else Object.assign(p, walk(V, t)); p.seen = 1; for (const u of [B, A]) if (g.tank && three[u].spot && three[u].spot !== spots[u]) { Object.assign(spots[u], three[u].spot); } if (g.tank && g.tank.led(B)) { const r = g.rolls.find((r) => t > r.s && t < r.t + .5); if (r) three[B].spot.f = R.turn(three[B].spot.f, r.a, .2); } return p; };

    // ---- what they do ----
    const act = (u, name, t, to) => { const a = { act: name, t }; if (to !== undefined) a.to = to; three[u].acts.push(a); return a; };
    const begin = (u, k, t) => DO[k](t, spots[u], holder(u)) || (busy[u] = Math.max(busy[u], t + (LASTS[k] || .8) + .3));
    const DO = {
      brand(t, s, i) { if (i < 0) return; act(V, 'brand', t); L.brands.push({ who: i, from: t, to: t + 8, next: t + 1 }); if (i === me) { g.P.ills['Chaos Brand'] = { from: t, to: t + 8, art: 1290793 }; say('Chaos Brand: keep walking', '#8dff3a', true); } },
      kindle(t) { act(V, 'kindle', t + 1.5); L.kindles.push({ s: t, t: t + 1.5 }); },
      meta(t) { meta = { s: t, t: t + 3, to: t + 9.4, next: t + 4.4 }; L.metas.push(meta); act(V, 'demon', t, meta.to + .3); busy[V] = meta.t; },
      curse(t, s, i) { if (i < 0) return; act(B, 'curse', t); const to = t + 1.4 + Math.random() * 1.6; L.curses.push({ who: i, from: t, to }); hurt(i, 230, 'Curse of the Mountain', { sure: true }); if (i === me) { g.P.root = to; g.P.ills['Curse of the Mountain'] = { from: t, to, art: 1313152 }; } else g.mates[i].root = to; },
      boulder(t, s) { const i = pick((i) => role(i) !== 'tank' && dist(pos(i), s) > 7, .4), o = i < 0 ? { x: 0, z: -20 } : pos(i), a = Math.atan2(-(o.z - s.z), o.x - s.x), q = { s: t, t: t + 2, x: s.x, z: s.z, a, hit: new Set() }; g.rolls.push(q); act(B, 'toss', t + 2); if (off(q, g.P) < ROLL + 1.5) g.asked('Boulder Toss', { to: t + 2 + FAR / SPEED }); if (i === me) say('Boulder: step aside', '#ffce8a', true); },
      wave(t, s) { act(B, 'stomp', t + 4); L.waves.push({ s: t, t: t + 4, x: s.x, z: s.z }); },
      rend(t, s, i) { if (i < 0) return; act(A, 'rend', t); L.cuts.push(t); const got = g.tank && i === me ? g.tank.hit(A, 1000, 'Phasic Rend', { magic: true }) > 0 : true; if (i !== me) hurt(i, 850, 'Phasic Rend', { sure: true }); if (!got || dead(i)) return; L.rends.push({ who: i, from: t, to: t + 10 }); if (i === me) g.P.ills['Phasic Rend'] = { from: t, to: t + 10, art: 1294938, n: 0 }; },
      bloom(t) { act(A, 'bloom', t); bloom(pick((i) => role(i) !== 'tank', .25), t + .8, BIG ? 4 : 3); },
      aegis(t) { aegis = { t, to: NEVER, from: g.dealt[A], next: t + 1.2 }; L.shields.push(aegis); aegis.act = act(A, 'aegis', t, NEVER); say('Break her shield', '#9fe0ff', true); },
    };
    // How far somebody is from the way of a boulder
    const off = (q, p) => { const c = Math.cos(q.a), s = -Math.sin(q.a), on = cl((p.x - q.x) * c + (p.z - q.z) * s, 0, FAR); return Math.hypot(q.x + c * on - p.x, q.z + s * on - p.z); }, along = (q, t) => { const d = (t - q.t) * SPEED + 3; return { x: q.x + Math.cos(q.a) * d, z: q.z - Math.sin(q.a) * d, d }; };
    const drop = (t) => { S[A].soaked += Math.min(SHIELD, g.dealt[A] - aegis.from); aegis.to = aegis.act.to = t; aegis = null; };
    const bloom = (i, t, hops) => { if (i < 0) return; const q = { who: i, from: t, to: NEVER, hops, off: t + (i === me ? 4 : 1 + Math.random() * 2) }; L.blooms.push(q); g.chain.push(q); };

    function vaelorian(t, tock) {
      for (const q of L.brands) if (t < q.to && t >= q.next && !dead(q.who)) { q.next += 1; hurt(q.who, 480, 'Chaos Brand', { tick: true, sure: true }); const p = pos(q.who); if (!L.patches.some((o) => t - o.t < 9 && dist(o, p) < 2)) L.patches.push({ t, x: p.x, z: p.z }); }
      const P = g.P, live = L.patches.filter((q) => t - q.t < 10.5); if (live.some((q) => t - q.t > .5 && near(P, q, FIRE + .2)) && !P.air) { const p = P.ills['Fel Fire'] = P.ills['Fel Fire'] || { from: t, next: t + .3, every: 1, n: 950, art: 1313148, bare: true }; p.to = t + .08; }
      if (tock) for (const i of living()) if (i !== me && !g.calm && live.some((q) => t - q.t > 1.5 && near(g.mates[i], q, FIRE - .4)) && role(i) !== 'tank') hurt(i, 900 * soak(), 'Fel Fire', { tick: true });
      for (const q of L.kindles) if (!q.done && t >= q.t) { q.done = true; const n = (BIG ? 4 : 2) + N.kindle, l = []; if (!P.dead && !g.lucky && role(me) !== 'tank' && Math.random() < YOU + .05) l.push(me); while (l.length < n) { const o = g.targets(KINDLE + 1).filter((i) => i !== me && !l.includes(i) && role(i) !== 'tank'); if (!o.length) break; l.push(any(o)); }
        for (const i of l) { const o = { who: i, from: t, next: t + .1, to: t + (i === me ? 4.5 : 2 + Math.random() * 3), run: wise() }; if (!frees(i)) o.to = t + 8; L.kindled.push(o); if (i === me) { P.ills['Fel Kindling'] = { from: t, to: o.to, art: 1290729, bare: true, magic: 1, long: 8 }; say('Fel Kindling: away from the others', '#8dff3a', true); g.asked('Fel Kindling', { to: o.to + .1, by: [], ok: () => !o.spread }); } else { if (g.H) g.H.aura(i, 'Fel Kindling', o.to - t, { bad: 1, magic: 1, art: 1290729 }); if (o.run && role(i) !== 'melee') g.mates[i].lure = { q: clear(i, 9), to: o.to }; } } }
      for (const q of L.kindled) { if (t >= q.to) continue; if (dead(q.who) || q.who === me && !P.ills['Fel Kindling'] || q.who !== me && g.H && !g.on[q.who]['Fel Kindling']) { q.to = t; continue; } if (t < q.next) continue; q.next += 1; const p = pos(q.who); for (const i of living()) if (i === q.who || near(pos(i), p, KINDLE)) { hurt(i, 320 * soak(), 'Fel Kindling', { tick: true, sure: true }); if (q.who === me && i !== me && t > q.from + 1.9) q.spread = true; } }
      // the demon: each blow goes round whoever he is on
      if (meta && t > meta.t && t >= meta.next && here(V)) { meta.next = t + 2.5; const i = holder(V); if (i >= 0) { const q = { i, t: t + 1.3 }; strikes.push(q); act(V, strikes.length % 2 ? 'cutR' : 'cutL', t + 1.3); if (i !== me && near(g.P, pos(i), CHAOS + 2)) g.asked('Chaotic Attack', { to: t + 1.4 }); } }
      for (const q of strikes) if (!q.hit && t >= q.t) { q.hit = true; if (dead(q.i) || S[V].dead) continue; const p = pos(q.i); for (const i of living()) if (i === q.i || near(pos(i), p, CHAOS)) { if (i !== me && i !== q.i && sure() && role(i) !== 'tank') continue; L.chaos.push([t, i]); if (i === me && g.tank && i === q.i) g.tank.hit(V, N.chaos[2], 'Chaotic Attack', { sure: true }); else hurt(i, N.chaos[0] * (role(i) === 'tank' ? .6 : soak()), 'Chaotic Attack', { big: true }); } }
      if (strikes.length > 8) strikes = strikes.filter((q) => !q.hit);
    }
    function basaltus(t) {
      const P = g.P; for (const q of g.rolls) { if (q.gone || t < q.t) continue; const p = along(q, t); q.at = p; if (p.d > FAR) { q.gone = true; continue; } for (const i of living()) { if (q.hit.has(i) || role(i) === 'tank' && i !== me || !near(pos(i), p, ROLL) || i === me && P.y > 4) continue; q.hit.add(i); if (i !== me && sure()) continue; hurt(i, N.boulder * soak() * (role(i) === 'tank' ? .6 : 1), 'Boulder Toss', { big: true }); fling(i, { x: p.x - Math.cos(q.a) * 2, z: p.z + Math.sin(q.a) * 2 }, 12); } }
      if (g.rolls.length > 6) g.rolls.shift();
      for (const q of L.waves) if (!q.hit && t >= q.t && q.t < NEVER) { q.hit = true; const s = spots[B]; q.x = s.x; q.z = s.z; g.shake = { at: g.now, k: 1.4 }; const hard = L.waves.filter((w) => w.hit).length > 1 ? 1.25 : 1; for (const i of living()) hurt(i, 1180 * hard * lerp(1, .5, cl((dist(pos(i), q) - 6) / 24)) * soak() * (role(i) === 'tank' ? .7 : 1), 'Avalanche Wave', { big: true, sure: true }); if (!P.dead && !(P.held && t < P.held.to)) { P.pushed = P.run = null; P.vy = 22; P.y = Math.max(P.y, .01); P.air = true; } }
    }
    function astraea(t) {
      for (const q of L.rends) if (!q.done && t >= q.to) { q.done = true; L.booms.push(t); g.shake = { at: g.now, k: .5 }; for (const i of living()) hurt(i, (role(i) === 'tank' ? 850 : 660) * soak(), 'Phasic Rend', { sure: true }); }
      const P = g.P; for (const q of g.chain) {
        if (q.done || t < q.from) continue; const i = q.who, p = pos(i);
        if (!q.on) { if (dead(i)) { q.done = true; q.to = t; continue; } q.on = true; if (!frees(i)) q.off = t + 10; if (i === me) { P.ills['Arcane Bloom'] = { from: t, to: q.off + .1, art: 1313330, bare: true, magic: 1, long: 10 }; say('Arcane Bloom: away from the others', '#ff9ae4', true); g.asked('Arcane Bloom', { to: q.off + .3, by: [], ok: () => (q.caught === undefined ? null : !q.caught) }); } else { if (g.H) g.H.aura(i, 'Arcane Bloom', q.off - t + .1, { bad: 1, magic: 1, art: 1313330 }); q.run = wise(); if (q.run && role(i) !== 'melee') g.mates[i].lure = { q: clear(i, 10), to: q.off + .2 }; } }
        if (t < q.off && !dead(i) && !(i === me && !P.ills['Arcane Bloom']) && !(i !== me && g.H && !g.on[i]['Arcane Bloom'])) continue;
        q.done = true; q.to = t; if (i === me) delete P.ills['Arcane Bloom']; else if (g.H) g.H.off(i, 'Arcane Bloom'); q.caught = 0; for (const k of living()) if (k === i || near(pos(k), p, BLOOM)) { if (k !== i) q.caught++; if (k !== me && k !== i && sure() && i !== me) continue; hurt(k, 850 * soak() * (role(k) === 'tank' ? .7 : 1), 'Arcane Bloom', { big: true, sure: true }); if (k !== i) fling(k, p, 9); }
        if (q.hops > 1 && here(A)) bloom(pick((k) => k !== i && role(k) !== 'tank' && dist(pos(k), p) < 40, .12), t + 2, q.hops - 1);
      }
      if (g.chain.length > 12) g.chain = g.chain.filter((q) => !q.done);
      if (aegis) { if (g.dealt[A] - aegis.from >= SHIELD) { drop(t); g.shake = { at: g.now, k: .6 }; tell({ u: A, word: 'Shattered', name: 'Prismatic Aegis' }); } else if (t >= aegis.next) { aegis.next = t + 1.5; const l = []; for (let n = 0; n < (BIG ? 3 : 2); n++) { const i = pick((i) => !l.includes(i), n ? 0 : YOU); if (i < 0) break; l.push(i); const p = pos(i); g.orbs.push({ x: p.x, z: p.z, s: t, t: t + 1.7, n: g.orbs.length }); if (i === me) g.asked('Prismatic Aegis', { to: t + 1.75 }); } } }
      for (const q of g.orbs) if (!q.hit && t >= q.t) { q.hit = true; for (const i of living()) if (near(pos(i), q, ORB) && (i === me || !sure())) hurt(i, N.orb * soak() * (role(i) === 'tank' ? .7 : 1), 'Prismatic Aegis', { big: true }); } if (g.orbs.length > 24) g.orbs = g.orbs.filter((q) => t - q.t < 1.5);
    }

    // ---- the host ----
    const up = () => host.filter((u) => g.up(u)), stunned = (u) => g.wounds[u.i].stun && g.wounds[u.i].stun.to > g.t;
    function call(t) {
      const l = WAVES[wave % 3].filter((n, k) => BIG || !(n === 'Archer' && k === 2)), free = host.filter((u) => !g.up(u) && !(u.dies < NEVER && t < u.dies + 2)); wave++; waved = NEVER; called = t; say('The host', '#ffc24a', true);
      l.forEach((n, k) => { const u = free.find((q) => q.name === n && !q.taken); if (!u) return; u.taken = true; const x = CORNER[0] - 5 + k * 5, z = CORNER[1] + (k % 2) * 3; g.spawn(u, { x, z, f: PI / 2 }); Object.assign(u, { next: t + 3 + k * .9, blow: 0, prey: undefined, shot: null, throws: t + 6 }); L.comings.push({ u: u.i, t, up: 1, x, z }); }); for (const u of free) u.taken = false;
    }
    const fell = (u, t) => { if (!host.some((q) => g.up(q))) waved = Math.min(waved, Math.max(t + 20, u.from + 75)); };
    function hosts(t) {
      if (waved < NEVER && t >= waved && !up().length) call(t); else if (waved < NEVER && t >= waved + 12) call(t); const dt = g.dt || .02;
      for (const u of up()) {
        const s = u.spot; if (stunned(u)) { s.v = 0; if (u.shot) u.shot = null; u.next = Math.max(u.next, t + 1); continue; }
        if (u.prey === undefined || dead(u.prey)) u.prey = spare(); const face = (p) => { s.f = R.turn(s.f, Math.atan2(-(p.z - s.z), p.x - s.x), Math.min(1, dt * 7)); };
        if (u.name === 'Archer') { s.v = 0; if (u.shot) { face(pos(u.shot.who)); if (t >= u.shot.t) { const i = u.shot.who; u.shot = null; u.next = t + .5 + Math.random() * 1.8; if (!dead(i)) L.arrows.push({ u: u.i, t, who: i, to: t + Math.max(.15, dist(s, pos(i)) / 45) }); } } else if (t >= u.next) { const i = pick(); if (i >= 0) { u.shot = { s: t, who: i, t: t + 2 }; u.acts.push({ act: 'shoot', t: t + 2 }); } } continue; }
        const p = pos(u.prey), d = dist(p, s), arm = 3.6; face(p); if (d > arm) { s.v = 6.6; const k = Math.min(d - arm + .1, 6.6 * dt) / d, [x, z] = keep(s.x + (p.x - s.x) * k, s.z + (p.z - s.z) * k, 1); s.d += Math.hypot(x - s.x, z - s.z); s.x = x; s.z = z; } else s.v = 0;
        if (d < 5.5 && t >= u.blow) { const [every, n] = BLOWS[u.name]; u.blow = t + every; u.acts.push({ act: { Huntress: 'claw', Dryad: 'kick', 'Treant Sapling': 'swat' }[u.name], t: t + .1 }); if (u.prey === me) { if (g.tank) g.tank.hit(u.i, n, 'Melee'); else wound(n * .6 * soak(), u.name, true); /* by its name: avoid.js */ } else if (!g.H || role(u.prey) !== 'tank') hurt(u.prey, n * .5, 'Melee', { sure: true }); /* with a healer, tanks take the log's blows, and these are among them */ }
        if (u.name === 'Huntress' && t >= u.throws) { u.throws = t + 6 + Math.random() * 4; u.acts.push({ act: 'glaive', t }); const first = pick((i) => dist(pos(i), s) < 35), hit = [first], stops = [{ t, u: u.i }]; if (first < 0) continue; while (hit.length < 5) { const q = pos(hit.at(-1)), l = living().filter((i) => !hit.includes(i) && dist(pos(i), q) < 9).sort((a, b) => dist(pos(a), q) - dist(pos(b), q)); if (!l.length) break; hit.push(l[0]); } let at = t + Math.max(.2, dist(s, pos(first)) / 40); hit.forEach((i, k) => { stops.push({ t: at, who: i, n: 1320 * .88 ** k }); at += .28; }); stops.push({ t: at + .2, u: u.i }); L.glaives.push(stops); }
        if (u.name === 'Dryad') { if (u.shot) { if (t >= u.shot.t) { const i = u.shot.who, p = pos(i); u.shot = null; u.next = t + 8 + Math.random() * 3; if (!dead(i)) L.spears.push({ t, u: u.i, hits: [[t + Math.max(.2, dist(s, p) / 35), i]] }); } } else if (t >= u.next + 2) { const i = pick((i) => role(i) !== 'tank'); if (i >= 0) { u.shot = { s: t, who: i, t: t + 2 }; u.acts.push({ act: 'spear', t: t + 2 }); } } }
        if (u.acts.length > 40) u.acts = u.acts.filter((a) => a.t > t - 8);
      }
      for (const a of L.arrows) if (!a.hit && t >= a.to) { a.hit = true; hurt(a.who, 430 * soak(), 'Time-Lost Arrow', { sure: true }); }
      for (const l of L.glaives) for (const q of l) if (q.n && !q.hit && t >= q.t) { q.hit = true; if (!dead(q.who)) hurt(q.who, q.n * soak() * (role(q.who) === 'tank' ? .6 : .9), 'Glaive', { sure: true, big: q.who === me }); }
      for (const q of L.spears) if (!q.hit && t >= q.hits[0][0]) { q.hit = true; const p = pos(q.hits[0][1]), l = [q.hits[0][1], ...living().filter((i) => i !== q.hits[0][1] && near(pos(i), p, 6))].slice(0, 3); for (const i of l) { if (dead(i)) continue; hurt(i, 1087 * soak(), 'Poison Spear', { sure: true, big: i === me }); const to = t + (i === me ? 6 : 10); L.slow.push({ who: i, from: t, to }); if (i === me) g.P.ills['Slow Poison'] = { from: t, to, next: t + 1, every: 1, n: 160, art: 1294208 }; else if (g.H) g.H.aura(i, 'Slow Poison', 10, { bad: 1, every: 1, art: 1294208, tick: (k) => g.H.hurt(k, 160, 'Slow Poison') }); } }
      for (const k of ['arrows', 'glaives', 'spears', 'slow', 'patches', 'comings', 'chaos', 'kindled']) if (L[k].length > 60) L[k].splice(0, 20);
    }

    let beat = 0;
    function tick(t) {
      if (t < 0) return; const tock = t >= beat || beat > t + 1.1; if (tock) beat = t + 1; turns(t);
      for (const u of [0, 1, 2]) {
        if (!here(u)) continue; const q = S[u];
        if (t >= busy[u] && !(u === V && meta)) { const k = Object.keys(q.due).filter((k) => t >= q.due[k] && !(k === 'aegis' && (aegis || q.round === 0 && life(A) < .45)) && !(k === 'wave' && q.round === 0 && life(B) <= .44 && stage > 1)).sort((a, b) => q.due[a] - q.due[b])[0]; if (k) { begin(u, k, t); q.due[k] = t + DEEDS[u][k][q.round][1] * (.94 + Math.random() * .12); } }
        if (t >= q.swing && t >= busy[u] - .3) { q.swing = t + SWING[u].every * (.94 + Math.random() * .12); const i = holder(u); if (i >= 0 && dist(pos(i), spots[u]) < SIZE[u] + 1.5) act(u, (q.hand = !q.hand) ? (u === B ? 'fistR' : 'cutR') : (u === B ? 'fistL' : 'cutL'), t + .1); }
        if (three[u].acts.length > 60) three[u].acts = three[u].acts.filter((a) => a.t > t - 8 || a.to > t);
      }
      if (loose && t >= loose.t) { const q = loose; loose = null; if (here(q.u) && !dead(q.i) && dist(pos(q.i), spots[q.u]) < SIZE[q.u] + 2) hurt(q.i, [2600, 3000, 1500][q.u] * soak(), 'Melee', { big: true, sure: true }); else if (q.i === me) tell({ me: true, word: 'Got away', name: '' }); }
      vaelorian(t, tock); basaltus(t); astraea(t); hosts(t); if (aegis) L.play.struck = t - .1 - (t * 7 % 1) * .2;
    }
    // The raid hits whoever's turn it is; the spare tank, a third of the melee and every other ranged raider the host.
    const order = raid.map((_, i) => all.filter((k) => role(k) === role(i) && k < i).length), onHost = raid.map((_, i) => role(i) === 'ranged' ? order[i] % 2 === 1 : role(i) === 'melee' ? order[i] % 3 === 1 : false);
    const aims = (i) => { const l = up(); if (l.length && (onHost[i] || role(i) === 'tank' && i === spare())) { const arch = l.filter((u) => u.name === 'Archer'), close = l.filter((u) => u.name !== 'Archer'); return ((role(i) === 'ranged' ? arch[0] || close[0] : close[0] || arch[0])).i; } const u = main(); return here(u) ? u : -1; };
    const dangers = (t) => {
      const l = []; for (const q of L.patches) if (t - q.t < 10.5) l.push({ q, r: FIRE + 1.1, bad: [], anyhow: true, cross: true, dare: { soak: 900, every: 1, by: 'Fel Fire', r: FIRE } });
      for (const q of g.rolls) if (!q.gone && t > q.s + .35) l.push({ from: (x, z) => { const c = Math.cos(q.a), s = -Math.sin(q.a), on = cl((x - q.x) * c + (z - q.z) * s, q.at ? q.at.d - 4 : 0, FAR); return { x: q.x + c * on, z: q.z + s * on }; }, r: ROLL + 1.3, bad: [], anyhow: true, slip: { key: q } });
      if (meta && here(V) && t > meta.t - 1) { const i = holder(V); if (i >= 0) l.push({ q: pos(i), r: CHAOS + 1, bad: tanks, slip: { key: meta } }); } for (const q of g.orbs) if (!q.hit) l.push({ q, r: ORB + .8, bad: [], dare: { at: q.t } });
      for (const q of g.chain) if (q.on && !q.done && !dead(q.who)) l.push({ q: pos(q.who), r: BLOOM + .6, bad: [q.who, ...tanks], slip: { key: q } }); for (const q of L.kindled) if (t < q.to && !dead(q.who)) l.push({ q: pos(q.who), r: KINDLE + .6, bad: [q.who, ...tanks], slip: { key: q } }); return l;
    }, tanks = all.filter((i) => role(i) === 'tank');
    const keep = (x, z, m) => { for (const [a, b, r] of POSTS) { const d = Math.hypot(x - a, z - b); if (d < r) { x = a + (x - a) * r / (d || 1); z = b + (z - b) * r / (d || 1); } } return [cl(x, WALLS[0] + m, WALLS[1] - m), cl(z, WALLS[2] + m, WALLS[3] - m)]; };
    const BARS = (t) => [...L.kindles.slice(-1).map((q) => ({ unit: V, name: 'Fel Kindling', from: q.s, to: q.t })), ...L.metas.slice(-1).map((q) => ({ unit: V, name: 'Metamorphosis', from: q.s, to: q.t })), ...g.rolls.slice(-1).filter((q) => !q.gone).map((q) => ({ unit: B, name: 'Boulder Toss', from: q.s, to: q.t })), ...L.waves.slice(-1).map((q) => ({ unit: B, name: 'Avalanche Wave', from: q.s, to: q.t })), ...host.filter((u) => u.shot && g.up(u)).map((u) => ({ unit: u.i, name: u.name === 'Dryad' ? 'Poison Spear' : 'Time-Lost Arrow', from: u.shot.s, to: u.shot.t }))].filter((q) => q.to < NEVER);
    return { reset, where, home, seat, tick, aims, dangers, keep, life: (u) => (u.i < 3 ? life(u.i) : 1), mine: (u) => u.i === B || u.i === A, grab: (u) => { if (u.live) u.prey = me; }, holds: (u, t) => u.i < 3 && (!here(u.i) || t < S[u.i].at + 1.5), fast: (u) => (g.tank && u.i < 3 && [0, 1, 2].filter((k) => here(k) && g.holder(k) === me).length > 1 ? .55 : 1) /* alone with two of them, each hits him less often: our mercy */,
      fell, minor: (u) => u.i < 3 && S[u.i].dead, drag: () => null, takes: (u) => (u < 3 ? (here(u) ? 1 : 0) : 1), size: (u) => SIZE[u.i] || 5, away: () => !here(V), up: (u) => u.i < 3 && here(u.i), next: main, beaten: () => S.every((q) => q.dead), resting: () => ![0, 1, 2].some(here), edge: () => null, pace: () => (g.P.ills['Slow Poison'] ? .6 : 1),
      hang: (i) => { const y = i === me ? 0 : L.fly(g.t); return y > .01 && !dead(i) ? { y, inside: false } : null; },
      ill: (i, t) => { if (i === me) return []; const o = [], on = (l, a) => { if (l.some((q) => q.who === i && t >= q.from && t < q.to)) o.push(a); }; if (!g.H) { on(L.kindled, 1290729); on(L.blooms, 1313330); on(L.slow, 1294208); } on(L.brands, 1290793); on(L.curses, 1313152); on(L.rends, 1294938); return o; }, lit: () => new Set([...L.kindled, ...L.blooms].filter((q) => g.t >= q.from && g.t < q.to).map((q) => q.who)),
      casts: BARS, won: () => { g.rolls.length = g.orbs.length = g.chain.length = 0; for (const k of ['patches', 'kindled', 'blooms', 'rends', 'brands', 'curses']) for (const q of L[k]) if (q.to > g.t) q.to = g.t; } };
  },

  // Most of it is drawn by the replay's own fight.js out of `parts`. Here: the boulder on its way, what falls during the Aegis, how near is too near, and large letters for who comes and what to do.
  view(g, { scene, marks, glow, dust }) {
    const { cl, ease, hash, lerp } = REPLAY, T = THREE, L = parts(), old = document.getElementById('whose'), word = document.createElement('b'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (old) old.remove(); word.id = 'whose'; word.setAttribute('role', 'status');
    word.style.cssText = "position:absolute;left:0;right:0;top:var(--warn);text-align:center;pointer-events:none;font:700 60px/1.1 Philosopher,Georgia,serif;letter-spacing:.04em;-webkit-text-stroke:7px #04070d;paint-order:stroke fill;visibility:hidden"; document.getElementById('hud').before(word);
    const shape = new T.IcosahedronGeometry(ROLL * .82, 2); { const p = shape.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .9 + .14 * Math.sin(x * 1.7 + y * 2.1) * Math.cos(z * 1.9 + x); p.setXYZ(i, x * k, y * k, z * k); } shape.computeVertexNormals(); }
    const rocks = [0, 1].map(() => { const m = new T.Mesh(shape, new T.MeshStandardMaterial({ color: '#8c8676', roughness: .95, flatShading: true })); m.castShadow = true; m.visible = false; m.rotation.order = 'YXZ'; scene.add(m); return m; });
    function draw(t, ctx) {
      const at = (i) => ctx.p[i], on = g.over !== 'won'; rocks.forEach((m) => { m.visible = false; });
      if (on) g.rolls.slice(-2).forEach((q, n) => {
        if (q.gone) return; const c = Math.cos(q.a), s = -Math.sin(q.a), k = ease((t - q.s) * 4), from = q.at ? q.at.d : 4; // the way it will take: two edges and arrows running along
        for (let d = from; d < FAR; d += 1.5) for (const e of [1, -1]) glow.put(q.x + c * d - s * ROLL * e, .25, q.z + s * d + c * ROLL * e, .9, '#ff9a3c', .8 * k); for (let d = (t * 14) % 6; d < FAR; d += 6) if (d > from) for (let j = -4; j <= 4; j++) { const w = d - Math.abs(j) * .5; glow.put(q.x + c * w - s * j * .8, .25, q.z + s * w + c * j * .8, .8, '#ffd08a', .7 * k); }
        const m = rocks[n], p = q.at || { x: q.x + c * 4, z: q.z + s * 4, d: 4 }, lift = q.at ? 0 : 9 * ease((t - q.s) / 1.4) * (1 - ease((t - q.t + .35) / .35)); m.visible = true; m.scale.setScalar(Math.max(.05, ease((t - q.s) * 1.6))); m.position.set(p.x, ROLL * .8 + lift, p.z); m.rotation.y = q.a; m.rotation.z = -p.d / (ROLL * .82);
        if (q.at) for (let i = 0; i < 46; i++) { const b = hash(i + Math.floor(t * 20)) * 7; dust.put(p.x - c * b + (hash(i + .3) - .5) * 6, hash(i + .6) * 2.5, p.z - s * b + (hash(i + .9) - .5) * 6, 1.5 + hash(i) * 1.5, '#cbb88c', .5 * (1 - b / 7)); } });
      if (on) for (const q of g.orbs) { const k = cl((t - q.s) / (q.t - q.s)), e = t - q.t; if (e < 0) { marks.put(q.x, q.z, ORB, 0, '#9fb0ff', .9 * ease(k * 6), k); marks.hint(q.x, q.z, ORB, 1, '#ffffff', .9, .14); const y = 26 * (1 - k * k) + .8, hue = ['#ff6bd0', '#7f8cff', '#5fe8ff', '#ffe07a'][q.n % 4]; for (let j = 0; j < 12; j++) glow.put(q.x, y + j * .7, q.z, 2.6 - j * .19, j ? hue : '#ffffff', .95 - j * .07); } else if (e < .6) { marks.put(q.x, q.z, ORB * 1.5, 4, '#c9e6ff', 1.3 * (1 - e / .6), ease(e * 2.4)); for (let j = 0; j < 30; j++) { const a = hash(j) * TAU, v = 4 + hash(j + .3) * 9; glow.put(q.x + Math.cos(a) * v * e, .5 + hash(j + .6) * 8 * e, q.z + Math.sin(a) * v * e, .9, j % 2 ? '#9fb0ff' : '#ffb0e8', 1 - e / .6); } } }
      // how near is too near: round whoever has it
      if (on) { for (const q of L.blooms) if (t >= q.from && t < q.to && at(q.who)) marks.hint(at(q.who).x, at(q.who).z, BLOOM, 1, '#ff6bd0', .95, .1); for (const q of L.kindled) if (t < q.to && at(q.who)) marks.hint(at(q.who).x, at(q.who).z, KINDLE, 1, '#8dff3a', .9, .1);
        const m = L.metas.at(-1); if (m && t > m.s + 1 && t < m.to) { const i = g.holder(0), q = i >= 0 ? (g.tank ? at(i) : at(i)) : null; if (q) marks.hint(q.x, q.z, nums().chaos[1], 1, '#b04dff', .95, .12); } }
      const w = g.words.at(-1), s = w ? t - w.at : 9, show = s >= 0 && s < 1.9 && !g.P.dead && on; word.style.visibility = show ? 'visible' : 'hidden'; if (!show) return;
      const said = w.s === 'Break her shield' && !G.hints.on ? 'Prismatic Aegis' : G.hints.plain(w.s); if (word.textContent !== said) word.textContent = said; word.style.color = w.c; word.style.fontSize = cl(innerWidth * (w.small ? .026 : .042), 26, w.small ? 38 : 60) + 'px'; word.style.opacity = cl((1.9 - s) / .4); word.style.transform = `scale(${still ? 1 : 1 + (1 - ease(s / .16)) * .8})`;
    }
    // The camera stays out of the statue.
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x - 4.5, z - 34) < 7 && look.y + 2.7 + Math.sin(look.pitch) * w < 13 || x < WALLS[0] - 1 || x > WALLS[1] + 1 || z < WALLS[2] - 1 || z > WALLS[3] + 1) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('time-lost-battalion', { stout: [MAX[V], 809710], tank: { ...G.BOSSES['time-lost-battalion'].tank, blows: Object.fromEntries(NAMES.map((n, i) => [n, { ...SWING[i], n: SWING[i].n * 1.25 }])) } });
})(globalThis.GAME = globalThis.GAME || {});
