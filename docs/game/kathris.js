// Kathris the Haunted: everything only she does (what a boss's file has to have is said in sonya.js). She doesn't go through the fight on the log's clock: what she does next hangs on her health and on what she did last.
// The teammates are where the log has them in the same part of the fight (`seat`), and hit what is there to be hit (`aims`).
// Out of one guild's four pulls (Dec 26 and 29: a wipe, kills of 2:34, 2:43 and 3:54), before a raider's resistances, 20 raiders:
//   She begins with 40% of her health (`life`). Soul Tether at 30%, 20% and 10%: she goes to the middle, 3 seconds of casting, then 30 of holding on, without a swing or another cast.
//   Soul Tether: 5, 8 and 10 raiders have their soul ripped out over 5 seconds. Then each of them bursts (Fractured Soul): 2,100 to everybody within 8 yards, themselves too. A soul of 9,258 health is born there and walks to her at 3.7 yards a second;
//     it can be stunned, not slowed. 3 seconds later there is a puddle (Shadow Vent, about 7 yards), 515 a second. One that reaches her, or is left when she lets go, is Malady for the whole raid: 625 a second for 5 seconds, and as much again for each more.
//     Whoever is within about 6 yards of her meanwhile is frightened for 3 seconds, 515 a second, and again 2 seconds later (Aura of Fear). None of 48 fears began outside of a tether. Melee reach her from up to 8.5: hundreds of blows from 6 to 8 yards without a fear.
//   Soul Vigor: each soul that was born makes all her shadow damage 2% greater for good.
//   Shrouding Bolt: every 25 to 30 seconds, 1.5 seconds of casting. 6,500 to the tank, 40% of that to the next raider within 10 yards, 40% again to the one after. It leaves 15 seconds in which the next one does as much more (tanks swapped in one raid, in two they didn't).
//   Haunt: every 45 seconds, 1.5 seconds of casting, then each second for 5 seconds 690 to half of the raid, whoever, wherever. Shriek: every 17 to 20 seconds, never during a tether, 2 seconds of casting: 2,800 to all and 6 seconds without spells, if nobody interrupts it.
//   Tortured Mind: every 52 seconds a curse on a quarter of the raid, 1,800 at once. Whoever still has it after 12 seconds loses their mind.
//   Her blows on the tank: one every 2 seconds, 5,000 before armor, 1,500 to 2,000 after. The tank's only: her blows and the Bolt's first hit (shadow).
// Guesses: that puddles stay to the end of the fight (43 seconds were seen), how close a soul has to come (4 yards), who stuns the souls and when, that a stun holds half as long each time, how long a lost mind lasts (8 seconds), what she does without a tank,
//   how many souls and curses there are in a raid of another size (as many for each raider), and all places in the practice pull.
// Before the nerf of Dec 16 (FIRST, out of two pulls of Dec 13 and four of Dec 15, which was halfway): 4,488,750 health instead of 3,588,543, souls 27,219 (34,023 on Dec 13, which nobody got through: all four pulls of Dec 15 did). Haunt came every 27 to 30 seconds, Shriek every 13, the Bolt every 23 and it left 25 seconds, not 15; Tortured Mind fell on a third of the raid for 2,500.
// Our picks: souls have as much less health as the raid does less than 1,000 damage a second for each raider (that guild did 470 to one enemy, and its blows hit several souls at once, which the game's don't), or nobody could stop them; all damage dealers go for souls; and tanks take turns, one Bolt each.
// Blows, Haunt, Shriek, Bolt, puddles, Malady and the tethers themselves were as now.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3346, CX = -2, CZ = 27, RIM = 95, HX = -1, HZ = 20.5 /* where she holds them from */, SOULS = [5, 8, 10], AT = [.3, .2, .1], FULL = .4;
const BURST = 8, POOL = 7, FEAR = 6, WALK = 3.7, YOU = .4, CAST = 3, RIP = 5, HOLD = 30, BOLT = 'Shrouding Bolt', TETHER = 'Soul Tether', MIND = 'Tortured Mind', FRIGHT = 'Aura of Fear', OUT = 'Fractured Soul', VENT = 'Shadow Vent'; // YOU: how often she takes the player's soul too
const LONG = { [BOLT]: 1.5, Shriek: 2, Haunt: 1.5, [MIND]: .4 }, AGAIN = { [BOLT]: [25, 29], Shriek: [18, 20], Haunt: [42, 48], [MIND]: [50, 54] };
const NOW = { max: 3588543, soul: 9258, again: AGAIN, shroud: 15, mind: 1800, minds: 1 / 4 }, FIRST_WEEK = { max: 4488750, soul: 27219, pace: 1000, again: { ...AGAIN, [BOLT]: [21, 25], Shriek: [12, 14.5], Haunt: [26.5, 30] }, shroud: 25, mind: 2500, minds: .35 }, nums = () => (G.boss && G.boss.early ? FIRST_WEEK : NOW);
// Seconds after the start and after each tether at which each comes first
const FIRST = [{ [BOLT]: 3.2, Shriek: 7.5, [MIND]: 16, Haunt: 19 }, { [MIND]: 0, Haunt: .8, [BOLT]: 6.7, Shriek: 10.2 }, { [BOLT]: 0, Haunt: 2.1, [MIND]: 9.4, Shriek: 11 }, { Shriek: 0, Haunt: 8.2, [MIND]: 15.5, [BOLT]: 17.5 }];
const KICKS = /^(Kick|Pummel|Shield Bash|Skull Bash|Counterspell|Earth Shock|Wind Shear|Silence|Spell Lock|Rebuke|Bash)$/, CURES = /^Remove (Lesser )?Curse$/;
const STUNS = { 'Kidney Shot': (n) => 1 + n, Gouge: () => 4, 'Cheap Shot': () => 4, Blind: () => 10, 'Concussion Blow': () => 5, 'Freezing Trap': () => 6, Bash: () => 4, Intercept: () => 3, Charge: () => 1, 'Hammer of Justice': () => 6 };

(G.BOSSES = G.BOSSES || {}).kathris = {
  tank: { blows: { 'Kathris the Haunted': { every: 2, n: 5000 } }, magic: /^(Shrouding Bolt|Haunt|Shriek|Tortured Mind|Shadow Vent|Aura of Fear|Fractured Soul|Malady)$/ },
  enc: ENC, id: 'kathris', name: 'Kathris the Haunted', raid: 'Hyjal Summit', stands: [0, 0], files: [], reach: 8.5, start: 8, dist: 20, dark: /^(Shrouding Bolt|Haunt|Tortured Mind|Aura of Fear|Fractured Soul|Shadow Vent|Malady)$/,
  from: { Malady: 'Fragmented Soul' }, colors: { [BOLT]: '#a45cff', Haunt: '#6fe8ff', Shriek: '#ffffff', [TETHER]: '#48b8ff' },
  art: { [BOLT]: 11661, Haunt: 1269554, Shriek: 1269546, [TETHER]: 1270498, 'Soul Rip': 1286299, [OUT]: 1269557, [VENT]: 1270427, Malady: 1270427, [MIND]: 6215, [FRIGHT]: 6215, 'Soul Vigor': 1270187 },
  live: /^(Shrouding Bolt|Haunt|Shriek|Tortured Mind|Shadow Vent|Aura of Fear|Fractured Soul|Malady|Cause Insanity)$/, sure: /^(Shrouding Bolt|Haunt|Shriek|Tortured Mind|Shadow Vent|Aura of Fear|Fractured Soul|Malady)$/, unseen: { tanks: -200, rest: 0 } /* no blows while she holds a tether */,
  ground: () => 0,

  // A pull nobody ever did, for a browser without one: her own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 175, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const raid = G.crew((i, role) => { // the tanks in front of her, melee behind her, the rest in a wide half circle
      const a = role === 'tank' ? 1.75 + i * .5 : role === 'melee' ? -2.1 + (i - 2) * .62 : [-.35, -2.75, -1.1, .35, -1.85][i - 5], r = role === 'tank' ? 5.5 : role === 'melee' ? 7.6 : 25, home = [HX + Math.cos(a) * r, HZ - Math.sin(a) * r], from = [HX + Math.cos(a) * (r + 14), HZ - Math.sin(a) * (r + 14)], o = [];
      for (let t = -1; t <= LEN; t += .5) { const k = R.cl((t + 1) / 2.5); o.push([t, ...put(R.lerp(from[0], home[0], k), R.lerp(from[1], home[1], k)), Math.atan2(-(HZ - home[1]), HX - home[0]), 1]); } return o; });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], hurt = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = .6 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    for (let t = 1.5; t < LEN; t += 2.6) hurt.push([t, 0, 1750, 0, 0, 0]);
    // what the rest of it does to ten raiders: only for how much the healers have to be able to heal
    for (let t = 5; t < LEN; t += 1) hurt.push([t, 2 + t % 8, 500, spell('Haunt'), 0, 0]);
    return { id: 'kathris', name: 'Kathris the Haunted', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Kathris the Haunted', max: 1.3e6, from: 0, to: LEN, died: true, at: [[-1, ...put(HX, HZ), -1.75, 1], [LEN, ...put(HX, HZ), -1.75, 1]] }], raid, spells: S, hits, heals: [], hurt, casts: [], summons: [], chase: [], press: [], power: [], auras: [] };
  },

  lap: (P, end) => ({ from: Math.max(5, end - 40), gap: 0 }), // only for whom the others hit; where they stand is up to `seat`
  prepare({ P, D, plan, LEN, MORE, again, me }) {
    // The parts of the log's fight: before, between and after the tethers, and the tethers themselves
    const held = P.auras.filter((a) => a[1] === TETHER && a[0] < 0).sort((a, b) => a[2] - b[2]), end = LEN - 1, tethers = P.casts.filter((c) => c[2] === TETHER && c[1] === 'done' && !c[3]).map(([t]) => ({ a: t - CAST, b: Math.min(end, (held.find((h) => Math.abs(h[2] - t) < 1.5) || { 3: t + HOLD })[3]) }));
    plan.parts = { P: [], T: tethers }; for (let k = 0, a = 0; k <= tethers.length; k++) { const b = tethers[k] ? tethers[k].a : end; if (b - a > 4 || !k) plan.parts.P[k] = { a, b }; a = tethers[k] ? tethers[k].b : end; }
    plan.rips = tethers.map((q) => P.auras.filter((a) => a[1] === 'Soul Rip' && a[2] > q.a && a[2] < q.b).map((a) => a[0]));
    const n = Math.max(5, P.raid.length), many = SOULS.map((k) => Math.max(2, Math.round(k * n / 20))); plan.many = many;
    if (!P.units.some((u, i) => i && /Fragmented Soul/.test(u.name))) plan.pool[0] -= many.reduce((a, b) => a + b, 0) * NOW.soul * G.stout(P); // nobody hit a soul in it, so that was all on her
    const N = nums(), each = plan.hits.reduce((s, h) => s + (h[0] < LEN ? h[2] : 0), 0) / LEN / Math.max(1, n - 1), soul = Math.max(NOW.soul, Math.round(N.soul * (N.pace ? Math.min(1, each / N.pace) : 1)));
    D.units = [{ ...P.units[0], to: LEN + MORE, died: false, at: again(P.units[0].at, true) }, ...Array.from({ length: many[2] + 2 }, () => ({ name: 'Fragmented Soul', max: soul, live: true }))]; D.auras = [];
    plan.hits = plan.hits.map((h) => { const q = h.slice(); q[7] = h[7] && /Fragmented Soul/.test((P.units[h[7]] || {}).name) ? 1 : 0; return q; });
    return /^(Shrouding Bolt|Haunt|Shriek|Tortured Mind|Soul Tether|Soul Rip|Fractured Soul|Shadow Vent|Aura of Fear|Malady|Soul Vigor|Soul Siphon|Cause Insanity|Fragmented Soul|Summon .*)$/;
  },

  sim(g, { wound, wrong, living, pos, tell, any }) {
    const R = REPLAY, N = nums(), { cl, ease, lerp } = R, { F, plan, me } = g, { units, raid } = F, boss = units[0], souls = units.filter((u) => u.live), all = raid.map((_, i) => i), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .74 + Math.random() * .26, up = () => souls.filter((u) => g.up(u)), dps = (i) => /melee|ranged/.test(raid[i].role);
    const trail = souls.map((u) => ({ x: u.g.x.slice(), z: u.g.z.slice() })), claws = (a) => /^claw/.test(a.act), vigor = () => 1 + .02 * g.born, MANY = Math.ceil(raid.length / 2), MINDS = Math.max(1, Math.round(raid.length * N.minds));
    const mixed = (l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [o[i], o[k]] = [o[k], o[i]]; } return o; };
    let ids = 0;
    const reset = () => {
      Object.assign(g, { part: { kind: 'P', k: 0, s: 0 }, nth: 0, spell: null, idle: 0, due: { ...FIRST[0] }, tether: null, rips: [], pools: [], born: 0, malady: null, haunts: [], bolts: [], shrieks: [], minds: {}, dread: {}, silence: -9, lostMinds: {}, loose: null, seats: raid.map(() => ({ x: 0, z: 0, k: -1 })), shroud: {}, relief: null, vent: 0 });
      souls.forEach((u, i) => { u.g.x.set ? (u.g.x.set(trail[i].x), u.g.z.set(trail[i].z)) : 0; u.still = 0; u.stuns = 0; u.nap = 1e9; u.called = u.tone = undefined; }); delete g.P.held; ids = 0;
    };

    // ---- whom, where, when ----
    // The tank she is on: the nearest one alive, the player too if they are one
    const fresh = (i) => !(g.shroud[i] && g.shroud[i].to > g.t), tank = () => { if (g.tank) return g.holder(0); let l = living().filter((i) => raid[i].role === 'tank'); if (N.pace && l.some(fresh)) l = l.filter(fresh); return l.length ? l.reduce((m, i) => (dist(pos(i), g.boss) < dist(pos(m), g.boss) ? i : m)) : -1; };
    // Real harm to a teammate, whatever the log says
    const worn = (i, n, by) => { const m = g.mates[i]; if (m.dead) return; if (g.H) return g.H.hurt(i, n, by); m.hurt += n * .6 / raid[i].max; if (m.hurt >= 1) m.dead = { t: g.t, kept: true }; };
    const struck = (i, n, by, big = true) => { const k = n * soak(); if (i === me) return wound(k, by, big); const m = g.mates[i]; if (m.dead) return; if (g.H) return g.H.hurt(i, k, by); if (big) tell({ mate: i, n: Math.round(k), name: by, big }); if (raid[i].role !== 'tank') m.hurt = Math.min(g.flawless ? .6 : g.random ? .97 : .4, m.hurt + k / raid[i].max); };
    const part = (kind, k) => { g.part = { kind, k, s: g.t }; if (kind === 'P') { for (const n in FIRST[k]) g.due[n] = g.t + FIRST[k][n]; } };
    // The log's second at which it was in the same part of the fight, as long after its beginning
    const clock = (t) => { const { kind, k, s } = g.part, l = plan.parts[kind], q = l[k] || l.filter(Boolean).at(-1) || plan.parts.P[0]; return q.a + Math.min(Math.max(t - s, k || kind === 'T' ? 0 : -1), Math.max(0, q.b - q.a - .3)); };
    // From one part to the next they walk, whatever the log's places are
    const seat = (i, t) => { const p = F.at(raid[i].g, clock(t)), q = g.seats[i], n = g.part.kind + g.part.k; if (q.k !== n) { if (q.k !== -1) { q.x = q.at.x - p.x; q.z = q.at.z - p.z; } q.k = n; } const d = Math.hypot(q.x, q.z), k = d ? Math.max(0, 1 - 7 * (g.dt || 0) / d) : 0; q.x *= k; q.z *= k; q.at = { x: p.x + q.x, z: p.z + q.z }; return { ...p, x: q.at.x, z: q.at.z }; };

    g.wails = () => (g.tether ? g.tether.to + FIRST[g.tether.k + 1].Shriek : g.due.Shriek); // when she can shriek again

    // ---- her spells ----
    function cast(t) {
      const c = g.spell; if (c && t >= c.to) { g.spell = null; g.idle = t + .4; if (!c.cut) went(c, t); } if (g.spell || g.tether || t < g.idle || g.loose) return;
      if (g.nth < 3 && g.life(boss) <= AT[g.nth]) return begin(t);
      const n = Object.keys(LONG).filter((k) => t >= g.due[k]).sort((a, b) => g.due[a] - g.due[b])[0]; if (!n) return; const [a, b] = N.again[n]; g.due[n] = t + a + Math.random() * (b - a);
      const q = g.spell = { name: n, s: t, to: t + LONG[n], t: t + LONG[n] };
      if (n === BOLT) { q.who = tank(); g.bolts.push(q); boss.acts.push({ act: 'bolt', t: q.t - .3 }); const w = q.who, p = w >= 0 && pos(w); if (p && w !== me && dist(g.P, p) < 11 && !g.P.dead) g.asked(BOLT, { to: q.t + .1, one: true }); }
      if (n === 'Haunt') { g.haunts.push(q); boss.acts.push({ act: 'haunt', t: q.t }); }
      if (n === MIND) { q.quiet = true; boss.acts.push({ act: 'whisper', t: q.t }); }
      if (n === 'Shriek') { g.shrieks.push(q); boss.acts.push(q.act = { act: 'wail', t, to: q.to }); const kickers = living().filter((i) => i !== me && dps(i) && /Rogue|Warrior|Mage|Shaman/.test(raid[i].cls)); q.kick = !g.astray || Math.random() > (g.slips ? g.often(.2) : .33) ? (kickers.length || !g.random ? t + 1.7 + Math.random() * .2 /* the player first */ : 0) : 0; g.asked('Shriek', { to: q.to + .1, ok: () => (q.mine ? true : null) }); }
    }
    const cut = (mine) => { const q = g.spell; if (!q || q.name !== 'Shriek' || q.cut) return false; q.cut = true; q.mine = mine; q.to = q.act.to = g.t; tell({ u: 0, word: 'Interrupted', name: 'Shriek', mine }); return true; };
    function went(q, t) {
      const v = vigor(), l = living();
      if (q.name === BOLT) { let i = q.who; if (!l.includes(i)) i = tank(); if (i < 0) i = l.reduce((m, k) => (dist(pos(k), g.boss) < dist(pos(m), g.boss) ? k : m), l[0]); if (i === undefined) return; q.path = [i]; let n = 6500 * v;
        for (let k = 0; k < 2; k++) { const p = pos(i), next = l.filter((j) => !q.path.includes(j) && dist(pos(j), p) < 10).sort((a, b) => dist(pos(a), p) - dist(pos(b), p))[0]; if (next === undefined) break; q.path.push(i = next); }
        q.at = q.path.map((i) => ({ x: pos(i).x, z: pos(i).z })); q.path.forEach((i, k) => { const w = g.shroud[i], more = w && w.to > t ? w.n : 0; if (!k) g.shroud[i] = { n: more + 1, to: t + N.shroud }; struck(i, n * (k ? 1 : 1 + more), BOLT); if (!k && i === me) g.P.ills[BOLT] = { from: t, to: t + N.shroud, art: 11661, bare: true }; n *= .4; }); if (N.pace && g.tank) { const h = q.path[0], o = g.tanks().find((k) => k !== me && fresh(k)); if (h === me && o !== undefined) g.relief = { t: t + 1.5, who: o }; else if (h !== me && raid[h].role === 'tank' && fresh(me)) g.relief = { t: t + 1.5, who: me }; } }
      if (q.name === 'Haunt') { q.n = 0; q.next = t + 1; q.ghosts = []; g.shake = { at: g.now, k: .5 }; }
      if (q.name === MIND) { const got = mixed(l.filter((i) => i !== me)).slice(0, MINDS); if (l.includes(me) && !g.lucky && Math.random() < Math.max(.3, MINDS / raid.length)) got[0] = me; const cure = l.filter((i) => i !== me && /Mage|Druid/.test(raid[i].cls));
        for (const i of got) { struck(i, N.mind * v, MIND); g.minds[i] = { from: t, to: t + 12, free: cure.length ? t + 2 + Math.random() * 6 : 1e9 }; if (i === me && !g.P.dead) g.P.ills[MIND] = { from: t, to: t + 12.1, art: 6215, bare: true }; } }
      if (q.name === 'Shriek') { g.shake = { at: g.now, k: .9 }; g.silence = t + 6; for (const i of l) struck(i, 2800, 'Shriek'); if (!g.P.dead) { g.P.ills.Silenced = { from: t, to: t + 6, art: 1269546, bare: true }; if (g.stop) g.stop(); } }
    }
    function after(t) {
      const l = living(), r = g.relief; if (r && t >= r.t && !g.tether) { g.relief = null; if (l.includes(r.who) && g.holder(0) !== r.who) { g.tank.swap(0, r.who); g.tank.give(0, r.who, 30); /* and stays until the next Bolt */ if (r.who === me) tell({ me: true, word: 'She is yours again', name: 'Taunt', big: true }); else tell({ mate: r.who, word: 'Taunt', name: 'Taunt', big: true }); } }
      for (const q of g.haunts) if (q.next && t >= q.next && q.n < 5) { q.n++; q.next += 1; const got = mixed(g.targets()).slice(0, MANY); for (const i of got) { struck(i, 690 * vigor(), 'Haunt', false); q.ghosts.push({ t, i, side: (Math.random() - .5) * 9 }); } }
      const q = g.spell; if (q && q.name === 'Shriek' && q.kick && t >= q.kick) cut(false);
      for (const i in g.minds) { const m = g.minds[i]; if (!l.includes(+i)) { delete g.minds[i]; continue; } if (t >= m.free) { cure(+i); continue; } if (t >= m.to) { delete g.minds[i]; g.lostMinds[i] = t + 8; if (+i === me) { delete g.P.ills[MIND]; g.P.held = { to: t + 8, why: "You can't do that while charmed" }; g.P.ills['Cause Insanity'] = { from: t, to: t + 8, art: 134400, bare: true }; tell({ me: true, word: 'Charmed', name: 'Cause Insanity', big: true }); } else g.mates[i].root = t + 8; } }
      g.bolts = g.bolts.filter((q) => t < q.t + 3); g.shrieks = g.shrieks.filter((q) => t < q.to + 3); g.haunts = g.haunts.filter((q) => t < q.t + 7);
    }
    const cure = (i) => { if (!g.minds[i]) return false; delete g.minds[i]; if (i === me) delete g.P.ills[MIND]; return true; };

    // ---- Soul Tether ----
    function begin(t) {
      const k = g.nth++; g.tether = { k, s: t, t: t + CAST, to: t + CAST + HOLD, from: { x: g.boss.x, z: g.boss.z } }; part('T', k); boss.acts = boss.acts.filter((a) => !(claws(a) && a.t > t - .2 && a.t < t + CAST + HOLD)); boss.acts.push(g.tether.act = { act: 'tether', t, to: g.tether.to });
      if (!g.P.dead && Math.hypot(g.P.x - HX, g.P.z - HZ) < FEAR + .4) g.asked(FRIGHT, { to: t + CAST + 1.2, ok: () => !g.dread[me], one: true });
    }
    function rip(q, t) {
      const n = plan.many[q.k], l = living(), hold = tank(), log = !g.random && (plan.rips[q.k] || []).filter((i) => l.includes(i)), pool = mixed(l.filter((i) => i !== me && raid[i].role !== 'tank')), got = log && log.length ? log : pool.slice(0, n); if (!(log && log.length) && l.includes(me) && hold !== me && !g.lucky && Math.random() < YOU) got[0] = me;
      const taken = [], out = (i) => { // a place far out where nobody is, not too far to run to
        const p = pos(i); let best = null, top = -1e9; for (let k = 0; k < 60; k++) { const a = Math.random() * TAU, r = 30 + Math.random() * 24, x = HX + Math.cos(a) * r, z = HZ - Math.sin(a) * r, [X, Z] = keep(x, z, 3), s = { x: X, z: Z }, run = dist(p, s); if (run > 37) continue; const free = Math.min(13, ...taken.map((w) => dist(w, s)), ...l.filter((j) => !got.includes(j)).map((j) => dist(pos(j), s)), ...g.pools.map((w) => dist(w, s) + 1)), v = free * 3 + dist(s, { x: HX, z: HZ }) * .35 - run * .1; if (v > top) { top = v; best = s; } } best = best || p; taken.push(best); return best; };
      for (const i of got) { if (i !== me) { cure(i); g.mates[i].root = Math.min(g.mates[i].root, t); delete g.lostMinds[i]; } /* nobody who has to run out loses their mind meanwhile */ const w = { id: ids++, i, s: t, to: t + RIP, lazy: g.astray && i !== me && Math.random() < g.often(.1) }; g.rips.push(w); if (i === me) { g.P.ills['Soul Rip'] = { from: t, to: t + RIP, art: 1286299 }; tell({ me: true, word: 'Soul Rip: run out', name: 'Soul Rip', big: true }); g.asked('Soul Rip', { to: t + RIP + .1, ok: () => (w.done ? !w.bad : null) }); } else if (!w.lazy) g.mates[i].lure = { q: out(i), to: t + RIP }; }
      if (!got.includes(me) && !g.P.dead && got.some((i) => dist(pos(i), g.P) < BURST + 2)) g.asked(OUT, { to: t + RIP + .2, one: true });
    }
    function bursts(t) {
      for (const w of g.rips) { if (w.done || t < w.to) continue; w.done = true; const l = living(); if (!l.includes(w.i)) continue; const { x, z } = pos(w.i), near = l.filter((i) => dist(pos(i), { x, z }) < BURST); w.x = x; w.z = z;
        for (const i of near) { if (i !== me && w.i === me) { w.bad = true; wrong(i, 2100 * vigor() / raid[i].max, OUT, true); } else struck(i, 2100 * vigor(), OUT); } if (w.i === me && g.rips.some((o) => o !== w && o.to === w.to && dist(pos(o.i), { x, z }) < BURST)) w.bad = true;
        g.born++; const u = souls.find((q) => !g.up(q) && (q.from > 1e8 || t > q.dies + 1.8)); g.pools.push({ x, z, from: t + 3, n: g.pools.length });
        if (u) { g.spawn(u, { x, z, f: Math.atan2(-(HZ - z), HX - x) }); u.called = raid[w.i].name; u.tone = raid[w.i].color; u.acts.push({ act: 'born', t }); u.still = t + .8; u.stuns = 0; const quick = g.flawless || g.slips && Math.random() > g.often(.3); u.nap = Math.random() < (quick ? .95 : .8) ? t + (quick ? 60 : 1.5 + Math.random() * 6.5) : 1e9; const k = Math.max(0, Math.floor((t + 1) * 20) - 40); for (let i = k; i < Math.min(k + 46, u.g.x.length); i++) { u.g.x[i] = x; u.g.z[i] = z; } } }
    }
    const eaten = (l) => (l.length > 2 ? `${l.length} souls consumed` : `${l.map((u) => (u.called === 'You' ? 'Your' : u.called + "'s")).join(' and ')} soul${l.length > 1 ? 's' : ''} consumed`);
    function sick(n, t, whose) { const m = g.malady; g.malady = { whose, n: (m && m.to > t ? m.n : 0) + n, to: t + 5.05, next: m && m.to > t ? m.next : t + 1 }; if (!g.P.dead) g.P.ills.Malady = { from: t, to: t + 5, art: 1270427, bare: true }; g.shake = { at: g.now, k: 1 }; }
    function walk(t) {
      const dt = g.dt || 0, b = g.boss; for (const u of up()) { const s = u.spot; if (t >= u.nap || u.nap < 1e9 && t > u.from + 1.8 && dist(s, b) < 14 /* now it matters; one born at her feet is there before anybody can stun it */) { u.nap = 1e9; stun(u, 4); } s.v = 0; const d = dist(s, b); if (t >= u.still) { const k = Math.min(d, WALK * dt) / (d || 1); s.x += (b.x - s.x) * k; s.z += (b.z - s.z) * k; s.v = WALK; s.d += WALK * dt; } s.f = Math.atan2(-(b.z - s.z), b.x - s.x); const i = Math.floor((t + 1) * 20); for (let k = i; k < Math.min(i + 6, u.g.x.length); k++) { u.g.x[k] = s.x; u.g.z[k] = s.z; }
        if (d < 4) { g.slay(u); tell({ u: 0, word: eaten([u]), name: 'Malady', big: true }); sick(1, t, u.called); } }
    }
    // A stun holds half as long each time
    const stun = (u, n) => { const k = n / 2 ** (u.stuns || 0); if (u.stuns > 2) return 0; // the fourth does nothing
       u.stuns = (u.stuns || 0) + 1; u.still = Math.max(u.still, g.t + k); u.woken = g.t + k; return k; };
    function hold(t) {
      const q = g.tether; if (q) { if (!q.on && t >= q.t) { q.on = true; g.shake = { at: g.now, k: .6 }; rip(q, t); }
        if (q.on) for (const i of living()) { if (t < (g.dread[i] || q.t + .4) || dist(pos(i), g.boss) > FEAR) continue; g.dread[i] = t + 5; if (i === me) { if (g.fear(3, FRIGHT, 6215)) Object.assign(g.P.ills[FRIGHT], { n: 515 * vigor() * .87, next: t + 1, every: 1 }); } else for (let k = 0; k < 3; k++) worn(i, 515 * vigor() * soak(), FRIGHT); }
        if (t >= q.to) { const l = up(); for (const u of l) g.slay(u); if (l.length) { tell({ u: 0, word: eaten(l), name: 'Malady', big: true }); sick(l.length, t, l[0].called); } g.tether = null; g.dread = {}; if (g.P.ills[FRIGHT]) { delete g.P.ills[FRIGHT]; g.P.fled = -99; } /* the fear goes with it, for who is still running too */ g.idle = t + .3; part('P', q.k + 1); } }
      bursts(t); walk(t); if (g.rips.length && t > g.rips[0].to + 4) g.rips.shift();
      const m = g.malady; if (m && t >= m.next && m.next <= m.to) { m.next += 1; const n = 625 * vigor() * m.n; for (const i of living()) { const k = n * soak(); if (i === me) wound(k, 'Malady', true, true); else { tell({ mate: i, n: Math.round(k), name: 'Malady' }); worn(i, k, 'Malady'); } } } if (m && t > m.to) g.malady = null;
      // the puddles
      const wet = (p) => g.pools.some((v) => t >= v.from && dist(v, p) < POOL); for (const v of g.pools) if (!v.said && t >= v.from - 1.2) { v.said = true; if (!g.P.dead && dist(v, g.P) < POOL) g.asked(VENT, { to: v.from + 2, one: true }); }
      if (t >= g.vent) { g.vent = t + 1; if (wet(g.P)) wound(515 * vigor() * soak(), VENT); for (const i of living()) if (i !== me && wet(pos(i))) worn(i, 515 * vigor() * soak(), VENT); }
    }

    // ---- without a tank ----
    function rage(t) {
      const dt = g.dt || 0; if (tank() >= 0) { g.loose = null; return; } if (g.tether) return; const l = living().filter((i) => i !== me || !g.P.stealth); if (!l.length) return; const b = g.loose || (g.loose = { x: g.boss.x, z: g.boss.z, f: g.boss.f, d: 0, v: 0, next: t + 1 }), who = l.reduce((m, i) => (dist(pos(i), b) < dist(pos(m), b) ? i : m)), p = pos(who), d = dist(p, b); b.v = 0;
      if (d > 5) { const k = Math.min(1, 8 * dt / d); [b.x, b.z] = keep(b.x + (p.x - b.x) * k, b.z + (p.z - b.z) * k, 1); b.v = 8; b.d += 8 * dt; } b.f = R.turn(b.f, Math.atan2(-(p.z - b.z), p.x - b.x), Math.min(1, dt * 8));
      if (d < 8 && t >= b.next) { b.next = t + 2; boss.acts.push({ act: Math.random() < .5 ? 'clawL' : 'clawR', t }); if (who === me) wound(3300 * (.9 + Math.random() * .2), 'Melee', true); else { tell({ mate: who, n: 3300, name: 'Melee', big: true }); worn(who, 3300, 'Melee'); } }
    }
    function where(t, p) {
      if (g.tank && !g.tether) return p; // she goes where the player takes her
      const l = g.loose; if (l) return Object.assign(p, { x: l.x, z: l.z, f: l.f, v: l.v, d: l.d }); const was = g.boss || p, q = g.tether; let to;
      if (q) { const k = ease((t - q.s) / .5); p.x = lerp(q.from.x, HX, k); p.z = lerp(q.from.z, HZ, k); p.v = 0; const on = [...g.rips.filter((w) => !w.done).map((w) => pos(w.i)), ...up().map((u) => u.spot)]; if (on.length) to = { x: on.reduce((a, e) => a + e.x, 0) / on.length, z: on.reduce((a, e) => a + e.z, 0) / on.length }; }
      else if (t > 0 && g.boss) { const i = tank(); if (i >= 0) to = pos(i); }
      p.f = to && dist(to, p) > .5 ? R.turn(was.f, Math.atan2(-(to.z - p.z), to.x - p.x), Math.min(1, (g.dt || 0) * 5)) : t > 0 ? was.f : p.f; return p;
    }
    function tick(t) { if (t < 0) return; cast(t); after(t); hold(t); rage(t); }

    // ---- what the player does about it ----
    g.hears.push((kind, o) => { if (kind !== 'press') return; if (KICKS.test(o.name) && o.u === 0 && !(G.ABILITIES[o.name] || {}).immune) cut(true); if (CURES.test(o.name)) cure(o.on ?? g.P.friend ?? me); const u = units[o.u]; if (u && u.live && STUNS[o.name] && !(G.ABILITIES[o.name] || {}).immune) held(u, o.name, o.points); });
    const held = (u, name, points) => { const k = stun(u, STUNS[name](points || 0)); tell({ u: u.i, word: k ? 'Stunned' : 'Immune', name, mine: true }); };
    // What bosses are immune to (`immune: 1`) works on souls, and a Counterspell on her Shriek
    const daze = (u, name, points) => { if (!u.i) return KICKS.test(name) && cut(true); if (!u.live || !STUNS[name]) return false; held(u, name, points); return true; };

    // ---- whom the raid hits ----
    // Two of three go for the souls, whichever is nearest to her first; all of them if there are many or one is nearly there.
    function aims(i, w, t) {
      if (g.lostMinds[i] > t || g.P.fled && i === me) return -1; if (!dps(i)) return 0; const l = up().filter((u) => t > u.from + .8).sort((a, b) => dist(a.spot, g.boss) - dist(b.spot, g.boss)); if (!l.length) return 0;
      if (!N.pace && i % 3 === 1 && l.length < 4 && dist(l[0].spot, g.boss) > 16) return 0; return (l[N.pace ? (i % 3 || dist(l[0].spot, g.boss) < 9 ? 0 : 1) : i % 3 ? 1 : 0] || l[0]).i;
    }
    // The court's wall
    function keep(x, z, m) { const dx = x - CX, dz = z - CZ, d = Math.hypot(dx, dz), max = RIM - 2 - m; return d > max ? [CX + dx * max / d, CZ + dz * max / d] : [x, z]; }
    const dangers = (t) => { const l = g.pools.filter((v) => t > v.from - 2.6).map((v) => ({ q: v, r: POOL + .5, bad: [], anyhow: true, cross: true, dare: t < v.from ? { key: 'p' + v.n, at: v.from } : { soak: 515 } })); if (g.tether && t > g.tether.s + .5) l.push({ q: g.boss, r: FEAR + .8, bad: [], anyhow: true }); for (const w of g.rips) if (!w.done && w.i !== me && !w.lazy) for (const i of all) if (i !== me && i !== w.i && dist(pos(i), pos(w.i)) < BURST + 3) l.push({ q: pos(w.i), r: BURST + .7, bad: [], only: i, slip: { key: w } }); return l; };
    const calmed = () => { g.rips = []; g.spell = g.tether = g.malady = null; g.minds = {}; g.haunts = []; g.bolts = []; g.shrieks = []; g.pools = []; g.silence = -9; };
    return { reset, where, tick, keep, aims, dangers, seat, swapped: () => !!g.tank && !fresh(me) && g.holder(0) !== me, holds: () => !!g.tether, home: (u, t) => F.at(boss.g, clock(t)), stun: daze, from: (name) => (name === 'Malady' && g.malady ? (g.malady.whose === 'You' ? 'Your soul' : `${g.malady.whose}'s soul`) : ''), life: () => FULL * cl(1 - g.dealt[0] / (plan.pool[0] || 1)), drag: () => null, away: () => false, up: () => false, minor: () => false, takes: () => 1, size: (u) => (u.i ? 5 : 8.5), lit: () => new Set(g.rips.filter((w) => !w.done).map((w) => w.i)), won: calmed, busy: (t) => t < g.silence, resting: () => !!g.tether,
      mute: (a) => g.t < g.silence && g.kind(a) === 'mana' && g.cost(a) > 0,
      edge: (x, z) => { const dx = x - CX, dz = z - CZ, d = Math.hypot(dx, dz); return d > RIM - 9 ? [dx / d, dz / d] : null; },
      ill: (i) => (i === me) ? [] /* theirs are in P.ills */ : [...(g.rips.some((w) => w.i === i && !w.done) ? [1286299] : []), ...(g.minds[i] ? [6215] : [])],
      casts: () => [...(g.spell && !g.spell.quiet ? [{ name: g.spell.name, from: g.spell.s, to: g.spell.to }] : []), ...(g.tether ? [{ name: TETHER, from: g.tether.s, to: g.tether.t }, { name: TETHER, from: g.tether.t, to: g.tether.to, channel: true }] : [])] };
  },

  // Her bolts, ghosts, screams, whispers, the souls being ripped out and the puddles, drawn as in the replay; the souls on their way to her are drawn by the replay's own fight.js.
  view(g, { marks, glow, dust }) {
    const { cl, ease, lerp, hash } = REPLAY, at = (i) => (i === g.me ? g.P : g.mates[i]);
    const thread = (b, p, y, k, thick) => { const n = Math.round(12 + Math.hypot(p.x - b.x, p.z - b.z) * .8); for (let i = 0; i < n; i++) { const u = (i / n + g.t * .5) % 1, w = Math.sin(u * PI); glow.put(lerp(p.x, b.x, u) + Math.sin(u * 17 + g.t * 5) * .28 * w, lerp(y, 6.6, u) - w * .9, lerp(p.z, b.z, u) + Math.cos(u * 15 + g.t * 4) * .28 * w, thick * (.7 + .5 * hash(i)), i % 4 ? '#3fb6ff' : '#d9f8ff', k * (.35 + .5 * w)); } };
    // Her Shriek: a small bar that counts down to it (the logs have it every 17 to 20 seconds, so it is the earliest it can come), and a large one with the player's own kick and its key while she casts it.
    const old = document.getElementById('shriek'), box = document.createElement('div'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (old) old.remove(); box.id = 'shriek'; box.setAttribute('role', 'status'); box.innerHTML = '<img alt=""><div><b></b><i></i><u></u></div>'; document.getElementById('hud').before(box);
    box.style.cssText = 'position:absolute;left:50%;top:var(--warn);display:flex;align-items:center;gap:10px;pointer-events:none;visibility:hidden;color:#fff;font-family:Philosopher,Georgia,serif'; const [img, body] = box.children, [word, bar, run] = body.children; img.style.cssText = 'border:2px solid #04070d;border-radius:5px'; body.style.cssText = 'position:relative;overflow:hidden;border:2px solid #04070d;border-radius:5px;background:#0b1020d9;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 10px'; word.style.cssText = 'position:relative;z-index:1;white-space:nowrap;-webkit-text-stroke:3px #04070d;paint-order:stroke fill'; run.style.cssText = 'position:relative;z-index:1;order:1;text-decoration:none;font-weight:700;-webkit-text-stroke:3px #04070d;paint-order:stroke fill'; bar.style.cssText = 'position:absolute;inset:0;transform-origin:left';
    let kick = null, seen = null, face = ''; const put = (e, s) => { if (e.textContent !== s) e.textContent = s; };
    const mine = () => { const { book, pages } = G.layout(G.spec), k = book.map((q, i) => [q[0], q[1], i]).concat(Object.values(pages).flatMap((p) => p.map((n, i) => [n, book[i][1], i]))).find((q) => q[0] && KICKS.test(q[0]) && G.ABILITIES[q[0]]); return k ? { name: k[0], key: G.keyName(k[1]) } : null; };
    const shout = (t) => {
      const q = g.spell && g.spell.name === 'Shriek' ? g.spell : null, left = g.wails() - t, on = !g.over && !g.P.dead && t > 0 && (q || G.hints.on && left > 0 && left < 8); box.style.visibility = on ? 'visible' : 'hidden'; if (!on) return; if (q && seen !== q) { seen = q; kick = mine(); } if (!q) seen = null;
      const ready = G.hints.on && q && kick && !(g.left(kick.name) > 0), big = !!q, h = big ? 50 : 26, name = ready ? kick.name : 'Shriek'; if (face !== name + big) { face = name + big; img.src = ready ? G.art(name) : `../art/spells/1269546.webp`; img.width = img.height = h; body.style.height = h + 'px'; body.style.width = big ? 'min(400px,60vw)' : '210px'; word.style.fontSize = (big ? 30 : 17) + 'px'; run.style.fontSize = (big ? 24 : 16) + 'px'; word.style.color = ready ? '#ffe36b' : '#fff'; bar.style.background = ready ? '#c8321e' : big ? '#7d8fa8' : '#46608a'; box.style.opacity = big ? 1 : .88; }
      put(word, ready ? `${kick.name} now` : 'Shriek'); put(run, ready ? kick.key : big ? G.hints.on && kick ? `${kick.name} in ${Math.ceil(g.left(kick.name))}` : '' : String(Math.ceil(left))); bar.style.transform = `scaleX(${big ? cl((t - q.s) / (q.to - q.s)) : cl(left / 8)})`; box.style.transform = `translateX(-50%) scale(${big && !still ? 1 + .25 * (1 - ease((t - q.s) / .18)) : 1})`;
    };
    function draw(t, ctx) {
      shout(t); const b = ctx.u[0], fx = Math.cos(b.f), fz = -Math.sin(b.f);
      for (const v of g.pools) { const s = t - v.from; if (s < -3) continue; if (s < 0) { marks.put(v.x, v.z, POOL, 0, '#8a4dff', .5, cl((s + 3) / 3), t); continue; } const k = ease(s / .4); marks.put(v.x, v.z, POOL, 2, '#4a1a86', .85 * k, k * 1.05, t, { light: '#b46cff' }); for (let i = 0; i < 12; i++) { const u = (t * .7 + hash(i + v.n)) % 1, a = hash(i + v.n * 3) * TAU, r = Math.sqrt(hash(i + .4 + v.n)) * 6; glow.put(v.x + Math.cos(a) * r, u * 3, v.z + Math.sin(a) * r, .9 * (1 - u) + .2, '#9b4dff', .6 * k * (1 - u)); } }
      for (const q of g.bolts) { const hx = b.x + fx * 3, hz = b.z + fz * 3, k = (t - q.s) / (q.t - .3 - q.s); if (k > 0 && k < 1) { for (let i = 0; i < 40; i++) { const u = (t * 1.5 + hash(i)) % 1, a = hash(i + .3) * TAU, r = 3.4 * (1 - u); glow.put(hx + Math.cos(a) * r, 6.2 + Math.sin(a * 2.3) * r * .7, hz + Math.sin(a) * r, .7, i % 3 ? '#a45cff' : '#e2c4ff', u * .9); } glow.put(hx, 6.2, hz, 4.6 * ease(k), '#8a3dff', .95); dust.put(hx, 6.2, hz, 1.9 * ease(k), '#1a0630', .95); }
        const u = (t - q.t + .3) / .3, p = q.at ? q.at[0] : q.who >= 0 ? at(q.who) : b; if (u >= 0 && u < 1) for (let j = 0; j < 16; j++) { const w = u - j * .045; if (w > 0) glow.put(lerp(hx, p.x, w), lerp(6.2, 2, w), lerp(hz, p.z, w), 4.4 - j * .22, j ? '#8a3dff' : '#f0dcff', 1 - j * .055); }
        if (q.at) q.at.forEach((o, n) => { const s = t - q.t - n * .12; if (s < 0 || s > .9) return; const was = q.at[n - 1]; if (was && s < .3) for (let j = 0; j < 14; j++) { const w = s / .3 - j * .05; if (w > 0) glow.put(lerp(was.x, o.x, w), 2.4 + Math.sin(w * PI) * 1.5, lerp(was.z, o.z, w), 3 - j * .15, '#a45cff', 1 - j * .06); } marks.put(o.x, o.z, 5, 4, '#b06cff', 1.2 * (1 - s / .9), ease(s * 1.7)); for (let i = 0; i < 40; i++) { const a = hash(i + n) * TAU, v = 3 + hash(i + .4) * 8; glow.put(o.x + Math.cos(a) * v * s, 2 + (hash(i + .6) * 8 - 1) * s - 7 * s * s, o.z + Math.sin(a) * v * s, .9, i % 3 ? '#9b4dff' : '#e6c9ff', 1 - s / .9); } }); }
      for (const q of g.haunts) { if (t > q.s && t < q.t) { const k = (t - q.s) / (q.t - q.s); for (let i = 0; i < 70; i++) { const u = (t * 1.1 + hash(i)) % 1, a = hash(i + .3) * TAU + u * 3, r = 9 * (1 - u); glow.put(b.x + Math.cos(a) * r, .6 + u * 5, b.z + Math.sin(a) * r, .8, '#6fe8ff', u * k); } }
        const s = t - q.t; if (s >= 0 && s < 1.1) { marks.put(b.x, b.z, 30, 4, '#7feaff', 1.3 * (1 - s / 1.1), ease(s)); glow.put(b.x, 5, b.z, 16 * (1 - s), '#bdf6ff', 1 - s / 1.1); }
        // a ghost flies out to everybody it hurts, every second
        for (const h of q.ghosts || []) { const e = t - h.t, p = at(h.i), u = e / .45; if (u > 0 && u < 1) { const dx = p.x - b.x, dz = p.z - b.z, l = Math.hypot(dx, dz) || 1; for (let j = 0; j < 12; j++) { const w = u - j * .035; if (w < 0) break; const bow = Math.sin(w * PI) * h.side; glow.put(lerp(b.x, p.x, w) - dz / l * bow, lerp(5.5, 2.4, w) + Math.sin(w * PI) * 2.5, lerp(b.z, p.z, w) + dx / l * bow, 2.2 - j * .15, j ? '#4fd6ff' : '#f2ffff', .95 - j * .07); } } if (e >= .4 && e < .8) glow.put(p.x, 2.4, p.z, 5 * (1.8 - e * 2), '#8ff0ff', (.8 - e) / .4); } }
      for (const q of g.shrieks) { if (t > q.s && t < q.to) { marks.put(b.x, b.z, 34, 0, '#cfefff', .3, cl((t - q.s) / 2), t); for (let i = 0; i < 4; i++) { const u = ((t - q.s) * 1.3 + i / 4) % 1; marks.put(b.x, b.z, 3 + 9 * u, 1, '#e8fbff', .8 * (1 - u), .3); for (let j = 0; j < 18; j++) { const a = b.f + (j / 17 - .5) * 1.5, r = 2 + u * 6; glow.put(b.x + Math.cos(a) * r, 7.2, b.z - Math.sin(a) * r, .7, '#d6f8ff', (1 - u) * .8); } } }
        const s = t - q.to; if (s > 0 && s < .5 && q.cut) glow.put(b.x + fx * 1.5, 7.4, b.z + fz * 1.5, 9 * (1 - s * 2), '#ffffff', 1 - s * 2); if (s > 0 && s < 1 && !q.cut) for (let i = 0; i < 3; i++) marks.put(b.x, b.z, 60, 4, '#e8fbff', 1.3 * (1 - s), ease(s * (1 - i * .15))); }
      for (const i in g.minds) { const m = g.minds[i], p = at(i), u = (t - m.from) / .35; if (u < 1) for (let j = 0; j < 12; j++) { const w = u - j * .03; if (w > 0) glow.put(lerp(b.x, p.x, w), lerp(7, 4, w), lerp(b.z, p.z, w), 1.5 - j * .09, '#d06cff', .9 - j * .07); } else for (let i = 0; i < 20; i++) { const a = i / 20 * TAU * 2 + t * 4, r = 1.1 + Math.sin(i + t * 3) * .25; glow.put(p.x + Math.cos(a) * r, 3.2 + i * .1, p.z + Math.sin(a) * r, .6, i % 3 ? '#c05cff' : '#ffd6ff', .8); } }
      const q = g.tether; if (q) { const k = cl((t - q.s) / CAST); if (t < q.t) { for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + t * 2, r = 5 + 10 * (1 - k); glow.put(b.x + Math.cos(a) * r, .4 + Math.sin(a * 5 + t * 6) * .3, b.z + Math.sin(a) * r, .8, '#5fd0ff', k); } glow.put(b.x, 6, b.z, 8 * k, '#4fb8ff', .6); }
        // how near to her the fear begins
        marks.put(b.x, b.z, FEAR, 0, '#a02cff', t < q.t ? .7 : .95, k, t); marks.hint(b.x, b.z, FEAR, 1, '#e4a8ff', k, .22); if (G.hints.on && t >= q.t) for (let i = 0; i < 40; i++) { const u = (t * .8 + hash(i)) % 1, a = hash(i + .3) * TAU; dust.put(b.x + Math.cos(a) * FEAR * .9, .3 + u * 4, b.z + Math.sin(a) * FEAR * .9, 1.4 * (1 - u) + .3, '#2a0a45', .5 * (1 - u)); } const s = t - q.t; if (s >= 0 && s < .8) marks.put(b.x, b.z, 26, 4, '#6fd0ff', 1.2 * (1 - s / .8), ease(s * 1.3)); }
      for (const m of g.rips) { if (m.done) { const s = t - m.to; if (m.x !== undefined && s < .7) { marks.put(m.x, m.z, BURST, 4, '#d9f8ff', 1.4 * (1 - s / .7), ease(s * 1.8)); for (let i = 0; i < 40; i++) { const a = hash(i + m.id) * TAU, v = 5 + hash(i + .3) * 7; glow.put(m.x + Math.cos(a) * v * s, 1.5 + hash(i + .6) * 4 * s, m.z + Math.sin(a) * v * s, 1, i % 3 ? '#8fe2ff' : '#ffffff', 1 - s / .7); } } continue; }
        REPLAY.shroud({ glow, dust }, t, at(m.i), m.i, ease((t - m.s) * 2.5)); }
      // souls that are stunned: stars round their heads
      for (const u of g.F.units) if (u.live && u.spot && g.up(u) && u.woken > t) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 4; glow.put(u.spot.x + Math.cos(a) * 1.2, 5.6 + Math.sin(t * 6 + i) * .15, u.spot.z + Math.sin(a) * 1.2, .8, '#ffe36b', .95); }
      const m = g.malady; if (m && t < m.to) for (let i = 0; i < 90; i++) { const u = (t * .5 + hash(i)) % 1, a = hash(i + .3) * TAU, r = hash(i + .7) * 14; glow.put(g.P.x + Math.cos(a) * r, u * 7, g.P.z + Math.sin(a) * r, 1.1, i % 2 ? '#b45cff' : '#6a2ac0', .55 * (1 - u) * Math.min(1, .5 + m.n * .25)); }
      if (g.P.fled > t) for (let i = 0; i < 14; i++) { const u = (t * 1.4 + hash(i)) % 1, a = hash(i + .3) * TAU; dust.put(g.P.x + Math.cos(a) * 1.4, .4 + u * 5.4, g.P.z + Math.sin(a) * 1.4, 1.3 * (1 - u) + .3, '#2a0a45', .6 * (1 - u)); }
      // her end: she comes apart into light
      const s = g.over === 'won' ? t - g.won : -1; if (s >= 0 && s < 3) { marks.put(b.x, b.z, 24, 4, '#c9f6ff', cl(1.3 - s), ease(s * .8)); for (let i = 0; i < 160; i++) { const a = hash(i) * TAU, v = 1 + hash(i + .3) * 5, y = 1 + hash(i + .6) * 5 + s * (2 + hash(i + .8) * 5); glow.put(b.x + Math.cos(a + s) * v * (.5 + s * .7), y, b.z + Math.sin(a + s) * v * (.5 + s * .7), .9, i % 3 ? '#6fdcff' : '#ffffff', cl(1 - s / 3)); } }
    }
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16; if (Math.hypot(look.x - c * h * w - CX, look.z - s * h * w - CZ) > RIM - 1) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('kathris', { stout: [NOW.max, FIRST_WEEK.max] });
})(globalThis.GAME = globalThis.GAME || {});
