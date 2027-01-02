// The Council of Thorns, Lady Starsong, Mave Whisperwind, Elder Sendariel and Baelin Ashleaf: everything only they do (what a boss's file has to have is said in sonya.js). The fight is beside Baelin and the Elder;
// Starsong and Mave stand some 30 yards off with a tank of their own. All four share one health, so whom one hits only matters while Barkskin is on them, Baelin is stunned or Treants are about.
// Out of one kill of 3:08 (Dec 29, 20 raiders), before a raider's resistances:
//   One health for all four: 2,125,489.
//   Baelin: a cat from 5 seconds on, a bear 30 seconds later, stunned for 10 seconds another 30 later (25% more damage taken), and again every 70.5. His blows by the second are in CYCLE. Maul 9,043 to 11,439 before armor. Empowering Roar: 5% more damage by all four, for good.
//   Starsong: Arcane Wrath about every 2.4 seconds on her tank, 1,070. Starsurge every 23.5, 3 seconds of casting, 4,200 on her tank. Moonfire every 15.8 on her tank, 1,975, and a puddle of 4 yards for 20 seconds (Arcane Weakness, a quarter more arcane damage).
//     Mass Insect Swarm at 0:46 and every 46.6: five raiders, 1,235 at once and every 3 seconds for 21, a poison; two or three who can cure it took one off every 1.5 seconds.
//   Mave: Sunfire every 6.5 seconds on her tank, 1,090. Tranquility at 0:21 and every 22.2, 1.5 seconds of casting, every one of them interrupted by her tank 0.7 to 1.2 seconds in.
//   Within 17 yards of Starsong: a quarter more arcane and nature damage taken. Within 17 of the Elder: 15% less healing.
// Out of guides, since the Elder did nothing at all in that kill (he does in others):
//   Hurricane: at 0:33 and every 49, 3 seconds of casting at a random raider within 40 yards, 30 seconds long, about 843 every 3 seconds, a quarter slower in it. Force of Nature: a green circle at 0:15 and every 40, six Treants out of it 5 seconds later.
//   Barkskin: at 0:10 and every 20, on any of the four, 75% less damage for 30 seconds. A Tranquility nobody stops heals them for 350,000 of the 2.1 million in 10 seconds.
// Guesses: how wide a Hurricane is (8 yards), what a Treant has and does (HEALTH, BITE on leather; a hotfix halved them and nobody wrote down to what), never Barkskin on both who stand together, a bit more than an even chance for the player (YOU), when a teammate misses a Tranquility,
//   the places of the practice pull, and that Baelin is led out of a Hurricane. Left out: a swarm also makes one miss a quarter more, and Mave's Rejuvenation, which is nothing beside all that.
// Before the nerf of Dec 16 (BEFORE): none of our raids fought them then, so it is worked back from Blizzard's notes: 2,500,575 health, Treants with twice as much (half as much again here: the raid's blows hit one at a time in this game, and it had nothing left for the four), Force of Nature every 30 seconds and a Hurricane every 34, 1,405 a tick and half speed in it. Baelin the cat did twice the damage, a Maul 13,600, Starsurge 5,600, the swarm 1,544 on half of the raid, the Roar 10%.
//   How often a Hurricane and the Rake ticked isn't in the notes, only that they were quicker than every 3 seconds: 2 seconds is a guess. That one could hide from Starsong's spells behind something is left out.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3347, STAR = 0, MAVE = 1, ELDER = 2, BAEL = 3, LAP = 70.5, WIDE = 8, NEAR = 17, YOU = .25, TREES = 12, BITE = 650, ASIDE = 7, ALONE = .25 /* one tank for all four: theirs don't come on top of Baelin's in full */, HEALTH = 450 /* a Treant, for each raider */, HEAL = .0343 /* of their health, every 2 seconds of Tranquility */;
const NAME = ['Lady Starsong', 'Mave Whisperwind', 'Elder Sendariel', 'Baelin Ashleaf'], SHORT = ['Starsong', 'Mave', 'the Elder', 'Baelin'], SWARM = 'Mass Insect Swarm', CALM = 'Tranquility';
const ART = { 'Arcane Wrath': 1297905, Starsurge: 1280472, Moonfire: 9835, [SWARM]: 24977, Sunfire: 1280669, [CALM]: 9863, Hurricane: 439440, Barkskin: 10428, Treant: 1250320, 'Force of Nature': 1250320, 'Arcane Weakness': 1335345, 'Astral Weakness': 24907, 'Emerald Weakness': 1289126, Maul: 9881, Rip: 9896, Rake: 9904, 'Ferocious Bite': 19574, 'Empowering Roar': 1289145, Falling: 134400 };
// Baelin, from the moment he is a cat: [when, what, how hard before armor, a bleed's tick, how many of those]
const CYCLE = [[4.9, 'Rake', 1100, 290, 2], [6.1, 'Ferocious Bite', 2300], [11, 'Rip', 0, 370, 7], [15.8, 'Ferocious Bite', 2300], [15.8, "Tiger's Fury", 0], [20.7, 'Rake', 1100, 290, 2], [25.5, 'Ferocious Bite', 2300], ...[0, 1, 2, 3, 4].map((i) => [34 + i * 6.1, 'Maul', 10200]), [55.9, 'Empowering Roar', 0]];
const KICKS = /^(Kick|Pummel|Shield Bash|Skull Bash|Counterspell|Earth Shock|Wind Shear|Silence|Spell Lock|Rebuke|Feral Charge|Silencing Shot)$/, CURES = /^(Abolish Poison|Cure Poison|Cleanse|Purify|Poison Cleansing Totem)$/, ARCANE = /Arcane|Starsurge|Moonfire/, NATURE = /Swarm|Hurricane|Sunfire/;
const NOW = { tree: 1, seed: 40, storm: 49, gale: [843, 3, .75], cat: 1, rake: 3, maul: 1, surge: 4200, swarm: 1235, many: 1 / 4, roar: .05 }, BEFORE = { tree: 1.5, seed: 30, storm: 34, gale: [1405, 2, .5], cat: 2, rake: 2, maul: 4 / 3, surge: 5600, swarm: 1544, many: 1 / 2, roar: .1 }, nums = () => (G.boss && G.boss.early ? BEFORE : NOW), wild = { k: 1 }; // wild: how hard Baelin's blows are just now
const every = (from, each, to) => { const o = []; for (let t = from; t < to; t += each) o.push(t); return o; }, room = (x, z) => REPLAY.edge(Math.atan2(-z, x));
// The room of both (docs/replay/hall.js): behind its broken edge in the west is a pit, and the player who steps into it is dead. Nobody did in the log. Everybody else stays on the land.
const solid = () => REPLAY.fight.parts, hall = () => REPLAY.fight && solid().hall;

(G.BOSSES = G.BOSSES || {}).council = {
  tank: { blows: { 'Baelin Ashleaf': { every: 2, n: 2500 }, Treant: { every: 2, n: 1900, own: true } }, magic: /Arcane|Starsurge|Moonfire|Sunfire|Swarm|Hurricane/, heal: 2.3 },
  enc: ENC, id: 'council', name: 'Council of Thorns', raid: 'Hyjal Summit', files: [], reach: 7, first: BAEL, pair: true, dist: 19, stands: [0, -10],
  from: { Falling: 'The pit', 'Arcane Wrath': NAME[0], Starsurge: NAME[0], Moonfire: NAME[0], [SWARM]: NAME[0], Sunfire: NAME[1], Hurricane: NAME[2], Treant: 'Treant', Maul: NAME[3], Rake: NAME[3], Rip: NAME[3], 'Ferocious Bite': NAME[3], Melee: NAME[3] },
  colors: { 'Arcane Wrath': '#b48cff', Starsurge: '#6fb4ff', Sunfire: '#ffb03a', [CALM]: '#5fe88a', Hurricane: '#8fd6c8' }, art: ART,
  live: /^(Arcane Wrath|Starsurge|Sunfire|Moonfire|Mass Insect Swarm|Hurricane)$/, // for healers: worked out here
  sure: /^(Arcane Wrath|Starsurge|Sunfire|Moonfire|Mass Insect Swarm)$/, unseen: { tanks: 0, rest: 90 },
  ground: (x, z, y) => (y !== undefined && hall() && hall().over(x, z) ? -80 : 0), // with y it is the player who asks

  // A pull nobody ever did, for a browser without one.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 175, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const AT = [[-18, -16], [-19, -8], [11, -12], [14, -5.5]], FACE = [-.7, 1.2, 0, 0];
    const far = [[2, -24], [5, 9], [-2, 4], [1, -5], [3, -17]], way = (i, j) => R.hash(i * 5 + j) - .5;
    const raid = G.crew((i, role) => {
      const home = (t) => { const n = Math.floor(t / 9 + i * .37), k = R.ease((t / 9 + i * .37 - n) * 4), a = R.lerp(way(i, n - 1), way(i, n), k), b = R.lerp(way(i, n + 40), way(i, n + 41), k);
        if (i === 0) return [AT[3][0] + 5.2, AT[3][1] + a]; if (i === 1) return [AT[0][0] + 3.6 + b, AT[0][1] + 3.2 + a]; if (role === 'melee') return [AT[3][0] - 2 - Math.abs(b) * 2, AT[3][1] + [5, -7.6, 3.6][i - 2] + a]; const [x, z] = far[i - 5]; return [x + a * 4, z + b * 4]; };
      const o = []; for (let t = -1; t <= LEN; t += .5) { const [x, z] = home(t), [X, Z] = AT[i === 1 ? 0 : 3]; o.push([t, ...put(x, z), Math.atan2(-(Z - z), X - x), 1]); } return o;
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], hurt = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = 1.5 + i * .13, n = 0; t < LEN; t += step * (.9 + R.hash(t + i) * .2), n++) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), i === 1 ? n % 3 ? STAR : MAVE : role === 'melee' && n % 4 === 3 ? ELDER : BAEL]); });
    const hit = (t, i, n, name, u) => hurt.push([t, i, Math.round(n * (.9 + R.hash(t * 7 + i) * .2)), spell(name), 0, u]);
    for (let t = .6; t < LEN; t += 1.8) if (!(t > 65 && t < 75 || t > 135.5 && t < 145.5)) hit(t, 0, 860, 'Melee', BAEL); // what armor, dodges and blocks leave of them
    for (const c0 of every(5, LAP, LEN)) for (const [s, name, n, tick, ticks] of CYCLE) { if (c0 + s < LEN && n) hit(c0 + s, 0, n * .34, name, BAEL); for (let k = 1; k <= (ticks || 0); k++) if (c0 + s + k * 3 < LEN) hit(c0 + s + k * 3, 0, tick * .8, name, BAEL); }
    for (let t = 2; t < LEN; t += 2.5) hit(t, 1, 860, 'Arcane Wrath', STAR); for (const t of every(20.3, 23.5, LEN)) hit(t, 1, 3400, 'Starsurge', STAR); for (const t of every(5, 15.8, LEN)) hit(t, 1, 1600, 'Moonfire', STAR); for (const t of every(5, 6.5, LEN)) hit(t, 1, 880, 'Sunfire', MAVE); for (let t = 2.6; t < LEN; t += 3.6) hit(t, 1, 1000, 'Melee', MAVE);
    for (const t of every(46.3, 46.6, LEN)) for (let k = 0; k < 4; k++) for (let n = 0; n < 2; n++) hit(t + n * 3, 2 + Math.floor(R.hash(t + k) * 8), 1000, SWARM, STAR);
    hurt.sort((a, b) => a[0] - b[0]);
    return { id: 'council', name: 'Council of Thorns', where: '', kill: true, len: LEN, c, room, units: AT.map(([x, z], i) => ({ name: NAME[i], max: 1e6, from: 0, to: LEN, died: true, at: [-1, 0, LEN].map((t) => [t, ...put(x, z), FACE[i], 1]) })), raid, spells: S, hits, heals: [], hurt, casts: [], summons: [], chase: [], press: [], power: [], auras: [[0, 'Dire Cat Form', 5, 35, 0, -4, []]] };
  },

  // A slow kill: Baelin's last round again. What they cast goes on by its own clock.
  lap: (P, end) => ({ from: Math.max(5, end - LAP), gap: 0 }),
  prepare({ P, D, plan, LEN, MORE, again, all, name }) {
    const END = LEN + MORE, four = P.units.slice(0, 4); plan.total = Math.round(four.reduce((s, _, i) => s + plan.pool[i], 0) * (P.units.length > 4 ? 1 : .9)); /* in a log without Treants the raid did all its damage to the four */ plan.pool = four.map(() => plan.total);
    D.units = four.map((u) => ({ ...u, max: plan.total / G.stout(P) /* pull.js raises it */, from: -99, to: END, died: false, at: again(u.at, true) })); for (let i = 0; i < TREES; i++) D.units.push({ live: true, name: 'Treant', max: HEALTH * nums().tree * Math.max(10, P.raid.length) });
    plan.hits = plan.hits.map((h) => { if (h[7] <= BAEL) return h; const q = h.slice(); q[7] = BAEL; return q; }); // what the log's raid did to Treants
    // Baelin's round begins when the log says so, and everything in it is where it belongs: for the replay's drawing, and for a player who tanks him.
    const cat = P.auras.filter((a) => a[1] === 'Dire Cat Form' && a[2] < 20).map((a) => a[2])[0] ?? 5, laps = every(cat, LAP, END), on = (n, t, len) => [-1 - BAEL, n, t, Math.min(END, t + len), 0, -1 - BAEL, []];
    D.auras = laps.flatMap((t) => [on('Dire Cat Form', t, 30), on('Dire Bear Form', t + 30, 30), on('Stun', t + 60, 10)]).filter((a) => a[2] < END); plan.cats = laps; { const N = nums(), cat = (h) => (h[5] === BAEL && laps.some((c) => h[0] >= c && h[0] < c + 30) ? N.cat : 1); G.sorer(plan, P, { Melee: cat, Rake: cat, Rip: cat, 'Ferocious Bite': cat, Maul: N.maul }); }
    plan.blows = laps.flatMap((c) => CYCLE.map(([s, n, hard, tick, ticks]) => { const N = nums(), k = s < 30 ? N.cat : n === 'Maul' ? N.maul : 1, quick = n === 'Rake' ? N.rake : 3; return { t: c + s, name: n, n: hard * k, tick: tick && tick * k, ticks: ticks && Math.round(ticks * 3 / quick), quick }; })).filter((q) => q.t < END); all.length = 0; for (const q of plan.blows) all.push([q.t, 'done', q.name, BAEL, null]);
    // whom the log has on Starsong and on Baelin, and who had the swarms
    const most = (f) => { const n = P.raid.map(() => 0); for (const h of P.hurt) if (f(h)) n[h[1]]++; const i = n.indexOf(Math.max(...n)); return n[i] ? i : -1; }; plan.hers = most((h) => h[5] === STAR && /Arcane Wrath|Starsurge/.test(name(h)) && P.raid[h[1]].role === 'tank'); plan.his = most((h) => h[5] === BAEL && P.raid[h[1]].role === 'tank');
    const calls = []; for (const a of P.auras.filter((q) => q[1] === SWARM && q[0] >= 0).sort((a, b) => a[2] - b[2])) { const q = calls.at(-1); if (q && a[2] - q.t < 3) q.l.push(a[0]); else calls.push({ t: a[2], l: [a[0]] }); } plan.swarms = calls.map((q) => q.l); plan.end = END;
    return /^$/;
  },

  sim(g, { wound, living, pos, tell, any }) {
    const R = REPLAY, N = nums(), { cl } = R, { F, plan, me } = g, { units, raid } = F, L = solid(), trees = units.filter((u) => u.live), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .74 + Math.random() * .2, up = () => trees.filter((u) => g.up(u)), dead = (i) => (i === me ? !!g.P.dead : !!g.mates[i].dead), has = (i, role) => raid[i].role === role;
    const mine = new Set(trees.map((u) => u.i)), dps = (i) => /melee|ranged/.test(raid[i].role); let S = {}; // what is going on: all of it is set back by reset()
    const at = (u) => (u ? units[u].spot || F.at(units[u].g, g.t) : g.boss), held = () => living().filter((i) => has(i, 'tank'));
    // Whom Starsong and Mave are on: the log's tank for her, else one who doesn't have Baelin, else the only one there is; without any tank, whoever is closest
    const his = () => (g.tank ? g.tank.holder(BAEL) : held().includes(plan.his) ? plan.his : held().find((i) => i !== plan.hers) ?? -1), hers = () => { const l = held(), b = his(); return l.includes(plan.hers) && plan.hers !== b ? plan.hers : l.find((i) => i !== b) ?? l[0] ?? living().sort((p, q) => dist(pos(p), at(STAR)) - dist(pos(q), at(STAR)))[0] ?? me; };
    // The same casts at the same time in every pull
    const clock = () => {
      const END = plan.end, l = [], add = (t, kind, o) => l.push({ t, kind, ...o }), surges = every(16, 23.5, END), calms = every(20.8, 22.2, END), busy = (t, a, b) => surges.some((s) => t > s - a && t < s + b);
      for (const t of surges) add(t, 'surge'); for (const t of calms) add(t, 'calm'); for (const t of every(5, 15.8, END)) add(t, 'moon'); for (const t of every(46.3, 46.6, END)) add(t, 'swarm'); for (let t = .8; t < END; t += 2.4) { if (busy(t, 1.6, 3.2)) t = surges.find((s) => t < s + 3.2) + 3.3; add(t, 'wrath'); }
      for (let t = 3.4; t < END; t += 6.5) if (!calms.some((c) => t > c - 1.5 && t < c + 2)) add(t, 'sun'); for (const t of every(10, 20, END)) add(t, 'bark'); for (const t of every(15.5, N.seed, END)) add(t, 'seed'); for (const t of every(33, N.storm, END)) add(t, 'storm'); return l.sort((a, b) => a.t - b.t);
    }, CLOCK = clock();
    function reset() {
      S = { at: 0, blow: 0, flying: [], swarms: 0, healed: 0, roars: 0, main: BAEL, barks: [], storms: [], seeds: [], shift: { x: 0, z: 0, X: 0, Z: 0, t: 0 }, calm: null, cures: [], rises: [], inside: false, bites: 0, walked: 0 }; for (const k of ['wrath', 'surges', 'suns', 'moons', 'swarms', 'calls', 'tranqs']) L[k].length = 0;
      for (const u of trees) { u.who = undefined; u.mad = 0; u.next = 0; } if (!g.tank) units[BAEL].spot = null; units[ELDER].spot = null; for (const u of units) if (!u.live) u.dies = 1e9; g.council = S;
    }
    const power = () => 1 + N.roar * S.roars, close = (i, u, r) => dist(pos(i), at(u)) < r, cat = (t) => plan.cats.some((c) => t >= c && t < c + 30), bear = (t) => plan.cats.some((c) => t >= c + 30 && t < c + 60), stunned = (t) => plan.cats.some((c) => t >= c + 60 && t < c + 70);
    // Something of theirs hits a raider. A teammate's health is real if the player heals, else only a number, but for what somebody left standing (`real`).
    function struck(i, n, by, { real = false, big = n > 1500, bare = false } = {}) {
      if (dead(i)) return; n *= power() * soak() * ((ARCANE.test(by) || NATURE.test(by)) && close(i, STAR, NEAR) && !has(i, 'tank') ? 1.25 : 1) * (ARCANE.test(by) && L.moons.some((q) => g.t > q.t + .5 && g.t < q.t + 20 && dist(pos(i), q) < 4.2) ? 1.25 : 1);
      if (has(i, 'tank') && !bare && held().length < 2) n *= ALONE; if (i === me) return wound(n, by, big); if (g.H) return g.H.hurt(i, n, by); const m = g.mates[i]; tell({ mate: i, n: Math.round(n), name: by, big });
      if (has(i, 'tank') || !g.random && !real) return; m.hurt += n / raid[i].max * (g.flawless ? .35 : .7); if (m.hurt >= 1) m.dead = { t: g.t, kept: true };
    }

    // ---- what they cast ----
    const DO = {
      wrath(q) { const who = hers(); L.wrath.push({ t: q.t + 1.5, who, land: q.t + 2 }); units[STAR].acts.push({ act: 'bolt', t: q.t + 1.5 }); S.flying.push({ t: q.t + 2, who, n: 1070, name: 'Arcane Wrath' }); },
      surge(q) { const who = hers(); L.surges.push({ s: q.t, t: q.t + 3, who, land: q.t + 4.3 }); units[STAR].acts.push({ act: 'surge', t: q.t + 3 }); S.flying.push({ t: q.t + 4.3, who, n: N.surge, name: 'Starsurge', shake: .35 }); if (who === me) tell({ me: true, word: 'Starsurge', name: 'Starsurge', big: true }); },
      sun(q) { const who = hers(); L.suns.push({ t: q.t + 1.5, who, land: q.t + 1.7 }); units[MAVE].acts.push({ act: 'bolt', t: q.t + 1.5 }); S.flying.push({ t: q.t + 1.7, who, n: 1090, name: 'Sunfire' }); },
      moon(q) { const who = hers(), p = pos(who); units[STAR].acts.push({ act: 'call', t: q.t }); L.moons.push({ t: q.t, who, x: p.x, z: p.z }); struck(who, 1975, 'Moonfire'); },
      swarm(q) {
        units[STAR].acts.push({ act: 'call', t: q.t }); L.calls.push(q.t); const n = Math.max(3, Math.round(raid.length * N.many)), l = g.targets(), log = g.random ? [] : (plan.swarms[S.swarms] || []).filter((i) => l.includes(i) && i !== me), got = []; S.swarms++;
        if (l.includes(me) && Math.random() < n / l.length + YOU / 2) got.push(me); for (const i of log) if (got.length < n && !got.includes(i)) got.push(i); while (got.length < Math.min(n, l.length)) { const i = any(l); if (!got.includes(i)) got.push(i); }
        for (const who of got) { L.swarms.push({ who, from: q.t, to: q.t + 21.05, next: q.t + 3 }); if (who === me) g.P.ills[SWARM] = { from: q.t, to: q.t + 21.05, art: ART[SWARM], poison: true }; struck(who, N.swarm, SWARM); }
        // who can cure a poison takes them off one by one; if nobody can, everybody sees to their own
        const hands = living().filter((i) => i !== me && /Druid|Paladin|Shaman/.test(raid[i].cls)).length, order = []; for (const w of got) order.splice(Math.random() * (order.length + 1) | 0, 0, w); order.forEach((who, k) => S.cures.push({ who, t: q.t + (hands ? (g.flawless ? 1.5 : 2.2) + k * (hands > 2 ? 1.5 : hands > 1 ? 1.8 : 2.4) + Math.random() * .6 : 7 + Math.random() * 2) }));
      },
      calm(q) {
        const t = q.t, w = S.calm = { t, e: t + 11.5, next: t + 3.5, who: -1, cut: false, on: units[MAVE].acts[units[MAVE].acts.push({ act: 'tranq', t, to: t + 11.5 }) - 1] }, tank = held().find((i) => i !== me && i !== his()), miss = !g.flawless && Math.random() < (g.slips ? g.often(.2) : g.random ? .35 : .15);
        w.kick = tank !== undefined && !miss ? t + 1.15 + Math.random() * .25 /* late, so the player can be first */ : t + (g.flawless ? 2.2 : 4) + Math.random() * 2.5; L.tranqs.push(w); g.asked(CALM, { to: w.kick + .1, by: [], ok: () => (w.mine ? true : null) });
      },
      bark(q) {
        const both = S.barks.some((b) => b.e > q.t && b.u >= ELDER), r = Math.random(), free = [STAR, MAVE].filter((u) => !S.barks.some((b) => b.e > q.t && b.u === u)); let u = !both && r < .45 ? BAEL : !both && r < .7 ? ELDER : any(free.length ? free : [STAR]);
        if (g.lucky) { const far = free.filter((w) => w !== g.P.foe), all = [STAR, MAVE, BAEL, ELDER].filter((w) => w !== g.P.foe); u = far.length ? any(far) : all.find((w) => !S.barks.some((b) => b.e > q.t && b.u === w)) ?? all[0]; } // never on the one the player is hitting
        units[ELDER].acts.push({ act: 'call', t: q.t }); S.barks = S.barks.filter((b) => b.e > q.t && b.u !== u); S.barks.push({ u, t: q.t, e: q.t + 30 }); tell({ u, word: 'Barkskin', name: 'Barkskin' }); if (g.P.foe === u) { const on = u; g.asked('Barkskin', { to: q.t + 5, by: [], ok: () => (g.P.foe !== on ? true : null) }); }
      },
      seed(q) { const c = at(ELDER); let p = null; for (let k = 0; k < 12 && !p; k++) { const a = Math.random() * TAU, r = 10 + Math.random() * 6, [x, z] = keep(c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, 5); if (Math.hypot(x - c.x, z - c.z) > 8) p = { x, z }; } p = p || { x: c.x - 11, z: c.z }; units[ELDER].acts.push({ act: 'call', t: q.t }); S.seeds.push({ t: q.t, ...p }); for (let i = 0; i < 6; i++) S.rises.push({ t: q.t + 5 + i * .5, i, ...p }); },
      storm(q) {
        const c = at(ELDER), l = g.targets(WIDE + 1).filter((i) => dist(pos(i), c) < 40), who = l.includes(me) && Math.random() < YOU ? me : l.length ? any(l) : me, p = pos(who), s = { s: q.t, t: q.t + 3, e: q.t + 33, next: q.t + 4.2, x: p.x, z: p.z, who }; S.storms.push(s); units[ELDER].acts.push({ act: 'surge', t: s.t });
        if (dist(g.P, s) < WIDE + 1) g.asked('Hurricane', { to: s.t + 1.3 }); const b = at(BAEL); if (!g.tank && dist(b, s) < WIDE + 5) { S.shift.t = s.t + (g.flawless ? .2 : 1.5); S.shift.from = s; }
      },
    };
    function calmed(w, mineToo) { if (w.cut) return false; w.cut = true; w.mine = mineToo; w.e = w.on.to = g.t; w.on.w = null; units[MAVE].acts.push({ act: 'flinch', t: g.t }); S.calm = null; tell({ u: MAVE, word: 'Interrupted', name: CALM, mine: mineToo }); g.shake = { at: g.now, k: .2 }; return true; }
    function calm(t) {
      const w = S.calm; if (!w) return; if (t >= w.kick && t < w.e) { const l = living().filter((i) => i !== me && (has(i, 'tank') || /Rogue|Warrior|Shaman|Mage/.test(raid[i].cls))); if (l.length) { calmed(w, false); return; } w.kick = 1e9; }
      if (t >= w.next && w.next < w.e) { w.next += 2; const n = Math.min(sum(), HEAL * plan.total); S.healed += n; for (const u of [STAR, MAVE, ELDER, BAEL]) tell({ u, n: Math.round(n / 4), name: CALM, heal: true }); } if (t >= w.e) { w.cut = true; S.calm = null; }
    }
    const cure = (i, by) => { const q = L.swarms.find((w) => w.who === i && w.to > g.t); if (!q) return false; q.to = g.t; if (i === me) delete g.P.ills[SWARM]; if (by) tell(i === me ? { me: true, word: 'Cured', name: SWARM } : { mate: i, word: 'Cured', name: SWARM }); return true; };
    function swarms(t) { for (const q of L.swarms) { if (dead(q.who)) { q.to = Math.min(q.to, t); continue; } if (t >= q.next && q.next <= q.to) { q.next += 3; struck(q.who, N.swarm, SWARM); } } for (const c of S.cures) if (!c.done && t >= c.t) { c.done = true; cure(c.who, c.who === me); } }

    // ---- Hurricanes ----
    function storms(t) {
      S.inside = false; for (const s of S.storms) { if (t < s.t || t > s.e) continue; if (dist(g.P, s) < WIDE) S.inside = true; if (t < s.next) continue; s.next += N.gale[1]; for (const i of living()) if (dist(pos(i), s) < WIDE && !(i !== me && g.flawless && has(i, 'tank'))) struck(i, N.gale[0], 'Hurricane', { bare: true }); }
      if (S.inside) g.P.ills.Hurricane = { from: t, to: t + .4, art: ART.Hurricane }; S.storms = S.storms.filter((s) => t < s.e + 1.2);
      // His tank leads Baelin out of one, and back when it is over
      const o = S.shift; if (o.from && t >= o.t) { const q = o.from; o.from = null; const h = F.at(units[BAEL].g, t); let best = 1e9; for (let r = 0; r < 24; r += 2) for (let k = 0; k < 16; k++) { const x = h.x + Math.cos(k * PI / 8) * r, z = h.z + Math.sin(k * PI / 8) * r, c = Math.hypot(x - h.x - o.x, z - h.z - o.z) + r * .3; if (Math.hypot(x, z + 12) > 23 || S.storms.concat(q).some((s) => Math.hypot(s.x - x, s.z - z) < WIDE + 6) || dist({ x, z }, at(STAR)) < NEAR + 5 || c >= best) continue; best = c; o.X = x - h.x; o.Z = z - h.z; } o.back = q.e + .5; }
      if (o.back && t > o.back) { o.back = 0; if (!S.storms.some((s) => t < s.e && dist(s, F.at(units[BAEL].g, t)) < WIDE + 5)) o.X = o.Z = 0; }
      const dx = o.X - o.x, dz = o.Z - o.z, d = Math.hypot(dx, dz), v = Math.min(d, 5 * g.dt); o.v = 0; if (d > .01) { o.x += dx / d * v; o.z += dz / d * v; o.v = 5; o.f = Math.atan2(-dz, dx); S.walked = S.walked + v; }
    }

    // ---- Treants ----
    const prey = (not) => { const l = g.targets().filter((i) => i !== not && !(i === me && g.P.stealth)); return any(l.length ? l : living()) ?? me; };
    function rise(q, t) { const u = trees.find((w) => !g.up(w) && (w.from > 1e8 || t > w.dies + 1.7)); if (!u) return; const a = q.i * TAU / 6, [x, z] = keep(q.x + Math.cos(a) * 3.4, q.z + Math.sin(a) * 3.4, 1); g.spawn(u, { x, z, f: a }); const two = up().filter((w) => w.who === me).length > 1; u.who = !two && !g.tank && !g.lucky && Math.random() < YOU && !g.P.dead && !g.P.stealth ? me : prey(g.tank || two ? -1 : me); u.since = t; u.mad = 0; u.next = t + 2.2 + Math.random(); if (u.who === me && !g.tank) { const was = S.bites; g.asked('Treant', { to: t + 7, one: true, by: [], ok: () => S.bites - was < 2 }); } }
    function walk(t) {
      const dt = g.dt || 0, T = held().filter((i) => i !== me || g.tank); up().forEach((u, n) => {
        const s = u.spot, l = living(); s.v = 0; if (!l.length || t < u.from + 1.4 || g.wounds[u.i].stun) return; const gone = !l.includes(u.who) || u.who === me && g.P.stealth, loose = !has(u.who, 'tank');
        // the tanks gather them, but not at once; what is after the player sooner if it is near one
        if (gone || loose && T.length && (u.who !== me && t > u.since + (g.flawless ? 2.5 : 5) + (n % 3) || u.who === me && t > u.since + (T.some((i) => i !== me && dist(pos(i), s) < 9) ? 3 : g.flawless ? 5.5 : 8))) { const near = T.filter((i) => i !== me || !loose || T.length < 2).sort((a, b) => dist(pos(a), s) - dist(pos(b), s)); u.who = near[0] ?? prey(-1); u.since = t; u.mad = 0; }
        const p = pos(u.who), a = n * 2.4, gx = p.x + Math.cos(a) * 1.8, gz = p.z + Math.sin(a) * 1.8, d = dist(p, s); if (d > 3) { const w = Math.hypot(gx - s.x, gz - s.z) || 1, k = Math.min(w, 5.5 * dt) / w; [s.x, s.z] = keep(s.x + (gx - s.x) * k, s.z + (gz - s.z) * k, 0); s.v = 5.5; s.d += 5.5 * dt; } s.f = R.turn(s.f, Math.atan2(-(p.z - s.z), p.x - s.x), Math.min(1, dt * 8));
        if (d < 4.5 && t >= u.next) { u.next = t + 2; u.acts.push({ act: n % 2 ? 'hitR' : 'hitL', t }); if (u.acts.length > 12) u.acts.splice(1, 4); if (u.who === me) g.tank ? g.tank.hit(u.i, 1900 * power() * (held().length < 2 ? .6 : 1), 'Treant') : (S.bites++, wound(BITE * power() * (.9 + Math.random() * .2), 'Treant')); else if (!has(u.who, 'tank')) struck(u.who, BITE, 'Treant', { real: true }); else if (g.H) g.H.hurt(u.who, 380 * power() * (held().length < 2 ? ALONE : 1), 'Treant'); }
      });
    }
    g.hears.push((kind, o) => {
      if (kind === 'hit' && mine.has(o.u)) { const u = units[o.u]; u.mad = (u.mad || 0) + o.n; if (u.mad > (g.tank ? 200 : 2200) && u.who !== me && (g.tank || !has(u.who, 'tank'))) { u.who = me; u.since = g.t; } }
      if (kind === 'press' && KICKS.test(o.name) && o.u === MAVE && S.calm && !(G.ABILITIES[o.name] || {}).immune) calmed(S.calm, true); if (kind === 'press' && CURES.test(o.name)) cure(o.on ?? g.P.friend ?? me, true);
    });

    // ---- Baelin's own blows: for a player who tanks him; the others take theirs out of the log ----
    function blows(t) { for (; S.blow < plan.blows.length && plan.blows[S.blow].t <= t; S.blow++) { const q = plan.blows[S.blow]; if (q.name === 'Empowering Roar') { S.roars++; g.shake = { at: g.now, k: .8 }; continue; } if (!g.tank || !q.n && !q.tick) continue; const w = his(), b = at(BAEL); if (w < 0 || dist(pos(w), b) > 9.5) continue; if (w !== me) { if (!has(w, 'tank')) g.tank.free(w, q.n); continue; } const n = q.n ? g.tank.hit(BAEL, q.n * power(), q.name) : 1; if (q.tick && n && !g.P.dead) g.P.ills[q.name] = { from: t, to: t + q.ticks * q.quick + .1, next: t + q.quick, every: q.quick, n: q.tick * power(), art: ART[q.name] }; } }
    const sum = () => g.dealt[0] + g.dealt[1] + g.dealt[2] + g.dealt[3] - S.healed, barked = (u) => S.barks.some((b) => b.u === u && b.e > g.t);

    function tick(t) {
      { const P = g.P; if (!P.dead && P.y < -6 && L.hall.over(P.x, P.z)) wound(99999, 'Falling', true); }
      wild.k = !G.boss.early ? 1 : cat(t) ? 1.26 : 1.56; // in the logs of today the cat hits for 2,000 every 1.5 seconds and the bear for 4,300 every 2.4, which one number stands for today
      if (g.P.foe >= 0 && g.P.foe <= BAEL) S.main = g.P.foe; if (t >= 0) { for (; S.at < CLOCK.length && CLOCK[S.at].t <= t; S.at++) { const q = CLOCK[S.at]; DO[q.kind](q); } for (const q of S.flying) if (!q.hit && t >= q.t) { q.hit = true; if (q.shake) g.shake = { at: g.now, k: q.shake }; struck(dead(q.who) ? hers() : q.who, q.n, q.name); } S.flying = S.flying.filter((q) => !q.hit); calm(t); swarms(t); storms(t); for (const q of S.rises) if (!q.up && t >= q.t) { q.up = true; rise(q, t); } S.rises = S.rises.filter((q) => !q.up); S.seeds = S.seeds.filter((q) => t < q.t + 9); S.cures = S.cures.filter((q) => !q.done); walk(t); blows(t); }
      for (const k of ['wrath', 'suns', 'surges', 'moons', 'swarms']) while (L[k].length && t > (L[k][0].land || L[k][0].to || L[k][0].t) + 22) L[k].shift();
      // the Elder stays beside Baelin, wherever that one is taken
      const h = F.at(units[BAEL].g, t), e = F.at(units[ELDER].g, t), o = S.shift; if (!g.tank) { units[BAEL].spot = { ...h, x: h.x + o.x, z: h.z + o.z, f: o.v ? R.turn(h.f, o.f, .5) : h.f, v: o.v || h.v, d: h.d + S.walked, seen: 1 }; }
      const ex = e.x - h.x, ez = e.z - h.z, ed = Math.hypot(ex, ez) || 1, k = Math.max(1, ASIDE / ed) /* in the log they stand in each other */, b = units[BAEL].spot || h, q = units[ELDER].spot, [x, z] = keep(b.x + ex * k, b.z + ez * k, 1.5), far = q ? Math.hypot(x - q.x, z - q.z) : 0, step = q ? Math.min(far, far > 3 || q.v ? 7 * g.dt : 0) : 0, go = step > .005; units[ELDER].spot = q ? { ...e, x: q.x + (far ? (x - q.x) / far * step : 0), z: q.z + (far ? (z - q.z) / far * step : 0), v: go && far > .3 ? 7 : 0, d: q.d + step, f: go ? R.turn(q.f, Math.atan2(-(z - q.z), x - q.x), .2) : R.turn(q.f, e.f, .1), seen: 1 } : { ...e, x, z, seen: 1 };
      const P = g.P, long = (n, on) => { if (on && !P.dead) P.ills[n] = { from: t, to: t + .4, art: ART[n], bare: true }; }; if (t >= 0) { long('Emerald Weakness', close(me, ELDER, NEAR)); long('Astral Weakness', close(me, STAR, NEAR)); long('Arcane Weakness', L.moons.some((m) => t > m.t + .5 && t < m.t + 20 && dist(P, m) < 4.2)); }
    }
    // 15% less healing near the Elder
    const heal = g.heal; g.heal = (n, ...a) => heal(n * (g.P.ills['Emerald Weakness'] ? .85 : 1), ...a);
    // Beside Baelin in the log, beside him here
    const seat = (i, t) => { const p = F.at(raid[i].g, t), o = S.shift; if (g.tank || !(o.x || o.z)) return p; const h = F.at(units[BAEL].g, t); return Math.hypot(p.x - h.x, p.z - h.z) < 10 && /tank|melee/.test(raid[i].role) ? { ...p, x: p.x + o.x, z: p.z + o.z } : p; };
    function dangers(t) { const l = []; for (const s of S.storms) if (t > s.s + (g.flawless ? .6 : 1.4) && t < s.e) l.push({ q: s, r: WIDE + 1.5, bad: [], anyhow: true, cross: true, dare: { soak: N.gale[0] } }); for (const q of L.moons) if (t > q.t + .6 && t < q.t + 20) l.push({ q, r: 5.2, bad: held(), cross: true }); return l; }
    function keep(x, z, m) {
      for (const [a, b, s] of L.hall.RUBBLE) { const d = Math.hypot(x - a, z - b), w = s + .7; if (d < w) { x = a + (x - a) * w / (d || 1); z = b + (z - b) * w / (d || 1); } }
      const d = Math.hypot(x, z), a = Math.atan2(-z, x), max = L.hall.open(a) ? (m || g.P && g.P.run ? R.edge(a) - .6 - m * .4 : R.edge(a) + 32) : R.edge(a) - 2 - m; return d > max ? [x * max / d, z * max / d] : [x, z]; // m = 0 is the player walking: nothing keeps them from the pit
    }
    // The raid hits what the log says, and most of it turns on Treants while there are any.
    const aims = (i, w, t) => { const l = dps(i) && i % 3 !== 1 ? up().filter((u) => t > u.from + (g.flawless ? 2 : 3.5)) : []; return l.length ? l.sort((a, b) => dist(a.spot, pos(i)) - dist(b.spot, pos(i)))[0].i : w.i; };
    const paladins = raid.map((_, i) => i).filter((i) => i !== me && raid[i].cls === 'Paladin');
    Object.assign(g, { spell: null });
    return { reset, where: (t, p) => p, tick, aims, seat, dangers, keep, edge: (x, z) => { const d = Math.hypot(x, z); return d > room(x, z) - 7 ? [x / d, z / d] : null; }, away: () => false, up: (u) => u.i <= BAEL, minor: () => false, drag: () => null, pace: () => (S.inside ? N.gale[2] : 1),
      takes: (u) => (barked(u) ? .25 : 1) * (u === BAEL && stunned(g.t) ? 1.25 : 1), size: (u) => (u.i === BAEL ? 7 : 5.5), life: () => cl(1 - sum() / plan.total, 0, 1), beaten: () => sum() >= plan.total, next: () => S.main,
      stun: (u, name) => u.i === MAVE && KICKS.test(name) && !!S.calm && calmed(S.calm, true), holds: (u, t) => u.i === BAEL && stunned(t), fast: (u) => (u.i === BAEL && cat(g.t) ? 1.7 : bear(g.t) ? .9 : 1), grab: (u) => { if (u.live) { u.who = me; u.since = g.t; } },
      given: (u) => [...(g.t > 3 && (!u || units[u].main) && paladins.some((i) => !g.mates[i].dead) ? [{ name: 'Judgement of Wisdom' }] : []), ...(barked(u) ? [{ name: 'Barkskin' }] : [])],
      ill: (i) => { if (i === me) return []; const l = []; if (L.swarms.some((q) => q.who === i && g.t < q.to)) l.push(ART[SWARM]); return l; }, lit: () => new Set(L.swarms.filter((q) => g.t < q.to).map((q) => q.who)),
      casts: (t) => [...L.wrath.map((q) => ({ unit: STAR, name: 'Arcane Wrath', from: q.t - 1.5, to: q.t })), ...L.surges.map((q) => ({ unit: STAR, name: 'Starsurge', from: q.s, to: q.t })), ...L.suns.map((q) => ({ unit: MAVE, name: 'Sunfire', from: q.t - 1.5, to: q.t })), ...L.tranqs.map((q) => ({ unit: MAVE, name: CALM, from: q.t, to: q.e })), ...S.storms.map((q) => ({ unit: ELDER, name: 'Hurricane', from: q.s, to: q.t }))].filter((q) => t >= q.from - 1 && t < q.to),
      won: () => { const t = g.t; for (const u of [MAVE, ELDER, BAEL]) { units[u].dies = t; units[u].acts.push({ act: 'die', t, w: [0, 99] }); } for (const q of L.swarms) q.to = Math.min(q.to, t); for (const q of L.tranqs) q.e = Math.min(q.e, t); S.storms = []; S.seeds = []; S.barks = []; S.calm = null; } };
  },

  // Bolts, puddles, swarms, Tranquility and Baelin's shapes are drawn by the replay's own fight.js. Here: the Elder's spells and Barkskin, and the words on the player's screen.
  view(g, { scene, marks, glow, dust, units }) {
    // In a replay whatever is between the camera and the middle of the room sinks away. Here one walks among it, so it stands.
    { const V = THREE.Vector3; scene.traverse((m) => { if (m.isMesh && Object.hasOwn(m, 'onBeforeRender') && !m.calm) { const f = m.onBeforeRender, spot = { position: new V() }; m.onBeforeRender = (r, s, eye) => { spot.matrixWorldInverse = eye.matrixWorldInverse; f(r, s, spot); }; } }); }
    const { cl, ease, hash } = REPLAY, old = document.getElementById('spell'); if (old) old.remove();
    const make = (t, css, to) => { const e = document.createElement(t); e.style.cssText = css; if (to) to.append(e); return e; }, box = make('div', 'position:absolute;inset:0;overflow:hidden;pointer-events:none;visibility:hidden'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; box.id = 'spell'; box.setAttribute('role', 'status');
    const FONT = 'position:absolute;left:0;right:0;text-align:center;font:700 40px/1.1 Philosopher,Georgia,serif;-webkit-text-stroke:6px #04070d;paint-order:stroke fill;', word = make('b', FONT + 'top:var(--warn)', box), line = make('b', FONT + 'top:calc(var(--warn) + 48px);color:#eef6ea;-webkit-text-stroke-width:5px', box); document.getElementById('hud').before(box);
    const say = (text, color, under, s) => { if (word.textContent !== text) word.textContent = text; word.style.color = color; word.style.fontSize = cl(innerWidth * .026, 24, 38) + 'px'; word.style.transform = `scale(${still ? 1 : 1 + (1 - ease(s / .16)) * .5})`; if (line.textContent !== under) line.textContent = under; line.style.fontSize = cl(innerWidth * .014, 16, 22) + 'px'; };
    const kick = () => { const { book, pages } = G.layout(G.spec), k = book.map((q) => [q[0], q[1]]).concat(Object.values(pages).flatMap((p) => p.map((n, i) => [n, book[i][1]]))).find((q) => q[0] && KICKS.test(q[0]) && G.ABILITIES[q[0]]); return k ? { name: k[0], key: G.keyName(k[1]) } : null; }; let K, asked = null;
    function words(t) {
      const S = g.council, P = g.P; let on = false; if (!g.over && !P.dead && t > 0) {
        const w = S.calm, b = S.barks.find((q) => q.u === P.foe && q.e > t), storm = S.storms.find((q) => t > q.s && t < q.e && Math.hypot(q.x - P.x, q.z - P.z) < WIDE + .5), sick = P.ills[SWARM];
        if (w && (P.foe === MAVE || t > w.t + 1.6)) { on = true; if (asked !== w) { asked = w; K = kick(); } const ready = K && !(g.left(K.name) > 0); say(t > w.t + 1.5 ? 'Mave is healing all four' : 'Mave casts Tranquility', '#7dffa6', !G.hints.on ? '' : ready ? `${K.name} her: ${K.key}` : 'Somebody has to interrupt her', t - w.t); }
        else if (storm) { on = true; say(!G.hints.on ? 'Hurricane' : t < storm.t ? `Hurricane in ${Math.ceil(storm.t - t)}` : 'Get out of the Hurricane', '#a8f0e0', G.hints.on && t < storm.t ? 'It lands where you stand' : '', t - storm.s); }
        else if (sick && t < sick.from + 2.4) { on = true; say('Mass Insect Swarm', '#c4e85a', G.hints.on ? 'A poison, until somebody cures you' : '', t - sick.from); }
        else if (b && t < b.t + 7) { on = true; const two = P.foe === BAEL ? 'the Elder' : P.foe === ELDER ? 'Baelin' : P.foe === STAR ? 'Mave' : 'Starsong'; say(`Barkskin on ${SHORT[P.foe]}`, '#d8b46a', G.hints.on ? `Hit ${two} instead, they share one health` : '', t - b.t); }
      }
      box.style.visibility = on ? 'visible' : 'hidden';
    }
    function draw(t, ctx) {
      words(t); const S = g.council; if (!g.P.dead) hall().brink(g.P, glow, t);
      for (const s of S.storms) { const a = cl((t - s.s) / .4), on = t > s.t, out = 1 - ease((t - s.e) / 1.1), k = a * out; (on ? marks.put : marks.hint)(s.x, s.z, WIDE, 1, '#8ff0dc', .95 * k, .12); marks.put(s.x, s.z, WIDE, 3, '#4fb8a8', .5 * k); if (!on) { marks.put(s.x, s.z, WIDE, 0, '#8ff0dc', .4, cl((t - s.s) / 3), t); continue; }
        const n = 210; for (let i = 0; i < n; i++) { const u = (hash(i) + t * (.22 + hash(i + .2) * .2)) % 1, r = (1.2 + u * (WIDE - 1.4)) * (.7 + .3 * hash(i + .7)), w = hash(i + .4) * TAU + t * (6.5 - u * 3.4), y = .2 + u * u * 9 + hash(i + .9) * .8; (i % 3 ? dust : glow).put(s.x + Math.cos(w) * r, y, s.z + Math.sin(w) * r, i % 3 ? 1.3 + u * 1.7 : 1, ['#bfe8df', '#7fa59c', '#6b8f3a'][i % 3], (i % 3 ? .6 : .8) * k * Math.sin(Math.min(1, u * 1.1 + .1) * PI)); }
        for (let j = 0; j < 3; j++) for (let i = 0; i < 26; i++) { const w = t * 5 + j * 2.1 - i * .07, r = WIDE - .5 - j * 2; glow.put(s.x + Math.cos(w) * r, .5 + j * 1.6, s.z + Math.sin(w) * r, 1.5 * (1 - i / 28), '#d8fff6', .75 * k * (1 - i / 26)); } }
      for (const q of S.seeds) { const s = t - q.t, k = cl(s * 2) * (1 - ease((s - 7.6) / 1)); marks.put(q.x, q.z, 5, 1, '#8dff5a', .95 * k, .14); marks.real(q.x, q.z, 5, 0, '#5fd83a', .45 * k, cl(s / 5), t); for (let i = 0; i < 46; i++) { const u = (t * .7 + hash(i)) % 1, a = hash(i + .3) * TAU + t, r = 4.6 * Math.sqrt(hash(i + .6)); glow.put(q.x + Math.cos(a) * r, .2 + u * 4, q.z + Math.sin(a) * r, .55, i % 2 ? '#8dff5a' : '#e8ffb0', .85 * k * Math.sin(u * PI)); } }
      for (const u of units) { if (!u.live || !u.spot) continue; const s = t - u.from, d = t - u.dies, { x, z } = u.spot; if (s > 0 && s < 1.4) { marks.put(x, z, 3.2, 4, '#8dff5a', 1 - s / 1.4, ease(s)); for (let i = 0; i < 22; i++) { const a = hash(i + u.i) * TAU, v = 1 + hash(i + .3) * 3.4; dust.put(x + Math.cos(a) * v * s, Math.max(.2, 5 * s - 6 * s * s + hash(i) * .6), z + Math.sin(a) * v * s, .8, i % 2 ? '#7d6038' : '#6a8a34', .85 * (1 - s / 1.4)); } } if (d > 0 && d < 1) for (let i = 0; i < 26; i++) { const a = hash(i + u.i) * TAU, v = 2 + hash(i + .3) * 5; dust.put(x + Math.cos(a) * v * d, Math.max(.15, 2 + 3 * d - 7 * d * d), z + Math.sin(a) * v * d, .6, i % 2 ? '#9cc93b' : '#7a5230', .9 * (1 - d)); } }
      // Barkskin: plates of bark circling whoever has it
      for (const b of S.barks) { const s = t - b.t; if (t > b.e) continue; const p = ctx.u[b.u], k = ease(s / .5) * ease((b.e - t) / .6), r = b.u === BAEL ? 4.4 : 2.9; marks.put(p.x, p.z, r + .6, 3, '#d89a3a', .6 * k); if (s < .8) marks.put(p.x, p.z, 8, 4, '#ffd08a', 1 - s / .8, ease(s * 1.6)); for (let j = 0; j < 9; j++) { const a = j * TAU / 9 + t * .9, y = 1.2 + (j % 3) * 2; for (let i = 0; i < 6; i++) dust.put(p.x + Math.cos(a + (i % 2) * .12) * r, y + i * .36, p.z + Math.sin(a + (i % 2) * .12) * r, 1.05, i % 2 ? '#8a5f33' : '#5f4022', .95 * k); glow.put(p.x + Math.cos(a) * r, y + 1, p.z + Math.sin(a) * r, 1.5, '#ffb44a', .35 * k); } }
    }
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 14; k++) { const w = d * k / 14, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x, z) > room(x, z) - 1.5 + (hall().open(Math.atan2(-z, x)) ? 17 : 0)) return Math.max(2.5, d * (k - 1) / 14); } return d; };
    return { draw, reach };
  },
};
{ const T = G.BOSSES.council.tank; G.twin('council', { stout: [2125489, 2500575], unseen: { tanks: 0, rest: 220 }, tank: { ...T, heal: 3.2, blows: { ...T.blows, 'Baelin Ashleaf': { every: 2, get n() { return 2500 * wild.k; } } } } }); }
})(globalThis.GAME = globalThis.GAME || {});
