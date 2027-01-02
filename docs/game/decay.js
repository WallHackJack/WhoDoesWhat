// Ancient of Decay: everything only he does (what a boss's file has to have is said in sonya.js). When he casts and whom the log's mushrooms came up under come from the pull, the rest is worked out live.
// Out of one night's kill of 1:25 by 20 raiders (Dec 29), before a raider's resistances:
//   1,027,826 health. He walks to where he is held and never moves again. Weapons reach him from up to 6 yards off his middle.
//   Mycosis: every 11 to 13 seconds on three raiders, 165 a second, a second one on the same raider counts twice. It never ran out (75 seconds), and nobody cleansed it that night though the guides say one can.
//   Putrefaction: at 0:26 and 51 seconds later he puts his fists into the ground for 8 seconds and doesn't swing. From a second in, each second three or six mushrooms (in turns) come up right under somebody.
//     Each bursts exactly 5 seconds later: 1,957 to everybody within about 4 yards (hit at 3.3, not hit at 5.0).
//   Rotting Breath: every 20 to 29 seconds, 3,163 to his tank. Each takes a quarter of all healing off, one on top of the other (measured on the tank's heals: 290, 193, 102, nothing), for 29 seconds at least.
//   Putrid Strike: every 12 to 14 seconds, 11,164 before armor, on his tank. White hits about 5,400 before armor.
// From the guides, not in that log: Spore-Scarred, 20% more nature damage for each burst one was in, and that tanks swap for the Breath.
// In the log nobody was hit by a second burst all fight, however long they stood in them. Here every second's bursts count, as the guides warn.
// Guesses: how long Spore-Scarred and the Breath last (30 seconds), the reach and the width of the Breath, one burst a second at most, that a player who stands still gets a mushroom every other second, and that a tank who is alone keeps half of the healing.
// Before the nerf of Dec 16 (FIRST, out of three pulls of Dec 13, and one of Dec 15 that differs only in the Mycosis, 275): 1,581,270 health, white hits 7,600, Mycosis 412 a second, a burst 3,262, and six mushrooms came up every second of Putrefaction, not three and six in turns. Fist, Breath and all times were as now.
// On opening night, before the first nerf of Dec 10, he had a quarter more health than that, hit a third harder and the Mycosis did a quarter more: no log of that, and not in here.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3344, ROUND = 51, BLAST = 4, RIPE = 5, BREATH = 3163, STRIKE = 11164, LAST = 30, CONE = .6, LONG = 15, FUNGUS = 274411, NEVER = 1e9, YOU = .45; // YOU: how often a mushroom of a random wave is the player's
const NOW = { max: 1027826, burst: 1957, sick: 165 }, FIRST = { max: 1581270, burst: 3262, sick: 412, all: true }, nums = () => (G.boss && G.boss.early ? FIRST : NOW); // all: every second of Putrefaction as many mushrooms as every other one now
const MYCO = 'Mycosis', SPORE = 'Spore Explosion', SCAR = 'Spore-Scarred', ROT = 'Rotting Breath', FIST = 'Putrid Strike', FOUL = 'Putrefaction', ART = { [MYCO]: 1258971, [SPORE]: 1315458, [SCAR]: 1258753, [ROT]: 1258572, [FIST]: 1258277, [FOUL]: 1315449 };
// What lies in the grove, x, z, radius: the thick roots and the slabs of replay/fights/ancient-of-decay/fight.js
const SOLID = [[2.6, [-28, 10], [-24, 20], [-26, 32], [-35, 42]], [2.3, [-6, 44], [-18, 43], [-28, 39]], [3.2, [52, 6], [42, 14]], [3, [46, 33], [30, 36], [16, 40], [6, 43]], [2, [30, -56], [25, -47], [30, -38], [38, -36]], [2, [38, 46], [27, 56]], [2.4, [-16, 46], [-8, 50]], [2.5, [-19, -54], [-29, -61]]]
  .flatMap(([r, ...p]) => p.slice(1).flatMap((b, k) => { const a = p[k], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); return Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, r]); }));
const grove = (x, z) => REPLAY.edge(Math.atan2(-z, x)), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), CURES = /^(Cure|Abolish) Disease$|^(Cleanse|Purify)$/;

(G.BOSSES = G.BOSSES || {})['ancient-of-decay'] = {
  tank: { blows: { 'Ancient of Decay': { every: 2.9, n: 5400 } }, magic: /Breath|Mycosis|Spore/, front: 17, heal: 2.4 },
  enc: ENC, id: 'ancient-of-decay', name: 'Ancient of Decay', raid: 'Hyjal Summit', stands: [0, 0], files: [], reach: 6.5, start: 8, dist: 21, from: { [SPORE]: 'Fungus' }, plain: /^Fungus$/,
  live: /^(Mycosis|Spore Explosion)$/, sure: /^Mycosis$/, // for healers: aimed by the game itself (healing.js)
  colors: { [FOUL]: '#a8d61c' }, art: ART, ground: () => 0,

  // A pull nobody ever did, for a browser without one: his own timings, with ten raiders who swap tanks and cleanse.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 86, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; }, A = [-.5, 13.2], HELD = 2;
    const raid = G.crew((i, role) => {
      const a = role === 'tank' ? -PI / 2 + i * 1.9 : role === 'melee' ? PI / 2 + (i - 3) * .75 : PI / 2 + (i - 7) * .55, r = role === 'tank' ? 5.2 : role === 'melee' ? 4.8 : 20 + (i % 3) * 4, x = A[0] + Math.cos(a) * r, z = A[1] - Math.sin(a) * r, o = [];
      for (let t = -1; t <= LEN; t += .5) { const k = R.cl((4 - t) / 5), X = R.lerp(x, -4 + (i % 4) * 3, k), Z = R.lerp(z, -14 - (i >> 2) * 3, k); o.push([t, ...put(X, Z), Math.atan2(-(A[1] - Z), A[0] - X), 1]); } return o;
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], auras = [], units = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .88; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    const fouls = [25.7, 76.7], foul = (t) => fouls.some((s) => t > s && t < s + 8), said = (t, n) => casts.push([t, 'done', n, 0, null]);
    [9.3, 22.7, 34.9, 45.8, 56.7, 68.8, 80.5].forEach((t, k) => { said(t, MYCO); for (const j of [0, 5]) { const i = (k * 3 + j) % 10, to = Math.min(LEN, t + 6 + R.hash(k + j) * 5); auras.push([i, MYCO, t, to, 1, -1, []]); for (let s = t + 1; s < to; s++) hurt.push([s, i, nums().sick, spell(MYCO), 0, 0]); } });
    for (const t of [7, 19, 33.9, 45.8, 60.4, 73]) { said(t, FIST); hurt.push([t, t > 36 ? 1 : 0, 4155, spell(FIST), 0, 0]); } for (const t of [15.4, 34.9, 55.5, 75.6]) { said(t, ROT); hurt.push([t, t > 36 ? 1 : 0, 2847, spell(ROT), 0, 0]); }
    for (const s of fouls) { auras.push([-1, FOUL, s, s + 8, 0, -1, []]); let n = Math.round(s); for (let w = 0; w < 8; w++) for (let j = 0; j < 2 + w % 2; j++) { const i = n % 10, t = s + 1 + w; n += 7; const r = raid[i].at.find((q) => q[0] >= t) || raid[i].at.at(-1); units.push({ name: 'Fungus', npc: FUNGUS, max: 4629, from: t, to: t + RIPE, died: false, at: [[t, r[1], r[2], 0, 1]] }); if (w > 2 && j === 1 && i > 1 && t + RIPE < LEN) hurt.push([t + RIPE, i, 1761, spell(SPORE), 0, 0]); } }
    for (let t = 1; t < LEN; t += 2.9) if (!foul(t)) hurt.push([t, t > 36 ? 1 : 0, 1100 + 800 * R.hash(t), 0, 0, 0]); hurt.sort((a, b) => a[0] - b[0]); casts.sort((a, b) => a[0] - b[0]);
    const at = [[-1, ...put(.5, 4), -PI / 2, 1], [HELD, ...put(.5, 4), -PI / 2, 1], [HELD + 2, ...put(...A), -PI / 2, 1], [LEN, ...put(...A), -PI / 2, 1]];
    return { id: 'ancient-of-decay', name: 'Ancient of Decay', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Ancient of Decay', max: NOW.max / 2, from: 0, to: LEN, died: true, at }, ...units], raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras };
  },

  lap: (P, end) => ({ from: Math.max(5, end - ROUND), gap: 0 }), // a slow kill has his last round again
  prepare({ P, D, plan, me, LEN, MORE, again, done, at }) {
    const END = LEN + MORE, raid = P.raid, n = raid.length, tanks = raid.map((_, i) => i).filter((i) => (i === me ? G.spec.role : raid[i].role) === 'tank');
    // Putrefaction goes on every 51 seconds after the log
    plan.fouls = P.auras.filter((a) => a[1] === FOUL && a[0] < 0 && a[2] < LEN).map((a) => ({ from: a[2], to: a[2] + 8 })).sort((a, b) => a.from - b.from); if (!plan.fouls.length) plan.fouls.push({ from: 25.7, to: 33.7 }); while (plan.fouls.at(-1).from + ROUND < END) { const t = plan.fouls.at(-1).from + ROUND; plan.fouls.push({ from: t, to: t + 8 }); }
    // The log's mushrooms, second by second, with the raider they came up under
    const few = Math.max(1, Math.round(n * .15)), born = P.units.filter((u) => (u.npc === FUNGUS || u.name === 'Fungus') && u.at.length), bad = P.hurt.filter((h) => P.spells[h[3]] === SPORE && h[1] !== me); plan.waves = [];
    plan.fouls.forEach((q) => { for (let w = 0; w < 8; w++) {
      const t = q.from + 1.03 + w, l = born.filter((u) => Math.abs(u.from - t) < .5), who = []; for (const u of l) { const [, x, y] = u.at[0]; let b = -1, low = 5; raid.forEach((r, i) => { if (who.includes(i) || !r.at.length) return; const p = at(r.at, t), d = Math.hypot(p[1] - x, p[2] - y); if (d < low) { low = d; b = i; } }); who.push(b); }
      plan.waves.push({ t, odd: w % 2, who: l.length ? who : null, many: nums().all && G.milder(P) ? few * 2 : l.length || few * (1 + w % 2), bad: [...new Set(bad.filter((h) => Math.abs(h[0] - t - RIPE) < .5).map((h) => h[1]))] }); } });
    plan.sick = done(MYCO).map((t) => ({ t, who: P.auras.filter((a) => a[1] === MYCO && a[0] >= 0 && (Math.abs(a[2] - t) < .5 || (a[6] || []).some((s) => Math.abs(s[0] - t) < .5))).map((a) => ({ i: a[0], to: a[3] > LEN - 1.5 ? NEVER : a[3] })) })); plan.spread = Math.max(1, Math.round(n * .15));
    G.sorer(plan, P, { Melee: 1.43 }); plan.strikes = done(FIST); plan.breaths = done(ROT);
    // Two tanks swap: whoever has two Breaths on them is relieved a second and a half after the second. What the log has for its tank goes to whoever has him then.
    const old = tanks[0], rot = {}; plan.turns = [{ t: -9, who: old ?? -1 }]; if (tanks.length > 1) for (const t of plan.breaths) { const w = plan.turns.at(-1).who, l = (i) => (rot[i] || []).filter((s) => s > t - LAST).length; (rot[w] = rot[w] || []).push(t); if (l(w) > 1) { const next = tanks.find((i) => i !== w && !l(i)); if (next !== undefined) plan.turns.push({ t: t + 1.5, who: next }); } }
    const turn = (t) => plan.turns.findLast((q) => t >= q.t).who, his = new Set(['Melee', FIST, ROT]); if (tanks.length > 1) plan.hurt = plan.hurt.map((h) => { if (!tanks.includes(h[1]) || !his.has(P.spells[h[3]])) return h; const q = h.slice(); q[1] = turn(h[0]); return q; });
    let most = 0; plan.waves.forEach((_, k) => { most = Math.max(most, plan.waves.slice(k, k + 7).reduce((s, q) => s + q.many, 0)); });
    D.units = [{ ...P.units[0], to: END, died: false, at: again(P.units[0].at, true) }, ...Array.from({ length: most + 2 }, () => ({ name: 'Fungus', npc: FUNGUS, max: 4629, live: true }))]; plan.hits = plan.hits.filter((h) => !h[7]);
    D.auras = plan.fouls.map((q) => [-1, FOUL, q.from, q.to, 0, -1, []]);
    return /^(Mycosis|Putrid Strike|Rotting Breath|Putrefaction|Spore Explosion)$/;
  },

  sim(g, { wound, wrong, living, pos, tell, any, clumsy }) {
    const R = REPLAY, N = nums(), { cl, ease, lerp } = R, { F, plan, me } = g, { units, raid } = F, boss = units[0], caps = units.filter((u) => u.live), isTank = (i) => raid[i].role === 'tank', up = () => caps.filter((u) => g.up(u)), soak = () => .8 + Math.random() * .2, foul = (t) => plan.fouls.some((q) => t >= q.from && t < q.to), off = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))), to = (p, q) => Math.atan2(-(q.z - p.z), q.x - p.x);
    const draw = (l, n) => { const p = l.slice(), o = []; while (o.length < n && p.length) o.push(p.splice(Math.random() * p.length | 0, 1)[0]); return o; }, healers = () => living().filter((i) => i !== me && /Priest|Paladin|Shaman/.test(raid[i].cls) && raid[i].role !== 'tank');
    const reset = () => {
      g.waves = plan.waves.map((q) => ({ ...q })); g.spread = plan.sick.map((q) => ({ ...q })); g.fists = plan.strikes.map((t) => ({ t })); g.breaths = plan.breaths.map((t) => ({ t })); g.sick = {}; g.scars = {}; g.rot = {}; g.relief = null; g.caught = 0; for (const u of caps) { u.to = NEVER; u.who = -1; u.lazy = []; }
      // What the Breath takes off all healing its victim gets
      if (!g.rots) { g.rots = true; const heal = g.heal; g.heal = (n, ...o) => { const k = n * left(me); if (k >= 1) heal(k, ...o); else tell({ me: true, word: 'No healing', name: ROT }); }; }
      if (g.H && !g.H.rots) { g.H.rots = true; const heal = g.H.heal; g.H.heal = (i, n, ...o) => heal(i, i === me ? n : n * left(i), ...o); }
    };
    const stacks = (l, i) => { const q = l[i]; return q && g.t < q.to ? q.n : 0; }, scar = (i) => 1 + .2 * stacks(g.scars, i), alone = raid.filter((r) => r.role === 'tank').length < 2, left = (i) => Math.max(alone ? .5 : 0, 1 - .25 * stacks(g.rot, i));
    const pile = (l, i, name) => { const q = l[i] = { n: stacks(l, i) + 1, to: g.t + LAST }; if (i === me && !g.P.dead) g.P.ills[name] = { from: g.t, to: q.to, art: ART[name], stacks: q.n }; else if (g.H && i !== me) g.H.aura(i, name, LAST, { art: ART[name], bad: 1, n: q.n }); };
    // Who has him: the player's threat says it if they tank, else the two tanks' turns
    const holder = () => { if (g.tank) return g.holder(0); const w = plan.turns.findLast((q) => g.t >= q.t).who; return w >= 0 && w !== me && !g.mates[w].dead ? w : g.tanks()[0] ?? -1; };
    // Tanks trade places when they trade him
    const seat = (i, t) => { const p = F.at(raid[i].g, t); if (g.tank || !isTank(i) || plan.turns.length < 2 || t < plan.turns[1].t) return p; const b = F.at(boss.g, t), first = F.at(raid[plan.turns[0].who].g, t), r = Math.max(4, dist(first, b)), a = to(b, first), k = plan.turns.findLastIndex((q) => t >= q.t), ang = (j) => (plan.turns[j].who === i ? a : a + 1.9), w = a + (ang(Math.max(0, k - 1)) - a) + (ang(k) - ang(Math.max(0, k - 1))) * ease((t - plan.turns[k].t) / 1.6), x = b.x + Math.cos(w) * r, z = b.z - Math.sin(w) * r; return { ...p, x, z, f: to({ x, z }, b) }; };

    // ---- Mycosis ----
    const cure = (i) => { if (!g.sick[i]) return false; delete g.sick[i]; if (i === me) delete g.P.ills[MYCO]; else if (g.H) g.H.off(i, MYCO); return true; };
    function infect(i, t, until) {
      const was = g.sick[i], n = was ? was.n + 1 : 1, slow = g.mender ? 3 : 0; /* a healer who plays gets to do it */
      g.sick[i] = { n, from: was ? was.from : t, next: was ? was.next : t + 1, free: until ?? (healers().length ? t + 3 + slow + Math.random() * 5 : NEVER) };
      if (i === me) g.P.ills[MYCO] = { from: t, to: NEVER, art: ART[MYCO], stacks: n, bare: true, disease: 1 }; else { tell({ mate: i, word: MYCO, name: MYCO }); if (g.H) g.H.aura(i, MYCO, 600, { art: ART[MYCO], bad: 1, disease: 1, n }); }
    }
    function fester(t) {
      for (const q of g.spread) {
        if (!q.got && t >= q.t - .75) { const l = g.targets(), log = !g.random && q.who.length ? q.who.map((w) => w.i).filter((i) => l.includes(i)) : []; q.got = log.length ? log : draw(l, plan.spread); boss.acts.push({ act: 'shake', t: q.t }); }
        if (q.got && !q.hit && t >= q.t) { q.hit = true; for (const i of q.got) if (living().includes(i)) { const w = q.who.find((w) => w.i === i); infect(i, t, g.calm || !w || i === me ? undefined : w.to); } }
      }
      for (const k in g.sick) { const i = +k, q = g.sick[i]; if (!q) continue; if (!living().includes(i) || (i === me ? !g.P.ills[MYCO] : g.H && !g.on[i][MYCO])) { delete g.sick[i]; continue; } /* cleansed by the player's own hand */ if (t >= q.free) { cure(i); continue; }
        if (t >= q.next) { q.next += 1; const n = N.sick * q.n * scar(i); if (i === me) wound(n, MYCO, false, true); else if (g.H) g.H.hurt(i, n, MYCO); } }
    }
    g.hears.push((kind, o) => { if (kind === 'press' && CURES.test(o.name)) cure(o.on ?? g.P.friend ?? me); });

    // ---- the mushrooms ----
    function grow(q, t) {
      const l = g.targets(BLAST + 1); if (!l.length) return; let who = !g.random && q.who ? q.who.map((i) => (l.includes(i) ? i : any(l))) : null;
      if (who && who.length < q.many) who = who.concat(draw(l.filter((i) => !who.includes(i)), q.many - who.length)); if (!who) { who = draw(l.filter((i) => i !== me), q.many); if (l.includes(me) && (!who.length || Math.random() < Math.max(YOU, q.many / raid.length))) who[0] = me; }
      // Nobody gets to stand still: every other second one comes up under a player who hasn't moved since the last (the guides: they come up where you stood)
      const stood = q.still && !g.P.dead && dist(q.still, g.P) < 2.5; if (stood && q.odd && !g.lucky && !who.includes(me)) who[0] = me;
      const lazy = g.flawless ? [] : g.random ? [] : q.bad;
      who.forEach((i) => { const u = caps.find((c) => !g.up(c) && (c.to === NEVER || t > c.to + 1.7)); if (!u) return; const p = pos(i), a = Math.random() * TAU; g.spawn(u, { x: p.x, z: p.z, f: a }); u.to = t + RIPE; u.who = i; u.acts.push({ act: 'ripe', t: u.to }); });
      const all = up().filter((u) => u.from === t); q.lazy = lazy; for (const i of lazy) if (l.includes(i)) { const u = all.slice().sort((a, b) => dist(a.spot, pos(i)) - dist(b.spot, pos(i)))[0]; if (u) u.lazy = [...(u.lazy || []), i]; }
      if (g.slips) for (const u of all) u.lazy = []; else if (g.random && !g.flawless) for (const u of draw(all, Math.round(q.many * .2 + Math.random() * .4))) u.lazy = clumsy(u.spot, 1);
      if (!g.P.dead && all.some((u) => dist(u.spot, g.P) < BLAST)) g.asked(SPORE, { to: t + RIPE + .1, one: true });
    }
    function burst(t) {
      const l = up().filter((u) => t >= u.to); if (!l.length) return; const P = g.P, had = new Set(), by = l.some((u) => dist(u.spot, P) < BLAST && !P.dead);
      for (const u of l) { g.slay(u, t); for (const i of u.lazy || []) { if (had.has(i) || !living().includes(i)) continue; had.add(i); wrong(i, N.burst * scar(i) * .88 / raid[i].max, SPORE); pile(g.scars, i, SCAR); } u.lazy = []; }
      // whoever a teammate who knows better couldn't get out of the way of still gets it if their health is real
      if (by) { g.caught++; wound(N.burst * scar(me) * soak(), SPORE, true); pile(g.scars, me, SCAR); } g.shake = { at: g.now, k: by ? .6 : .18 };
    }

    // ---- what is the tank's ----
    const inFront = (p, more = 0) => { const b = g.boss, d = dist(p, b); return d < LONG + more && (d < 1.5 || off(to(b, p) - b.f) < CONE + more / Math.max(5, d)); };
    function tanking(t) {
      for (const [l, name] of [[g.fists, FIST], [g.breaths, ROT]]) for (const q of l) {
        if (q.hit || t < q.t - .9) continue; if (!q.aim) { const h = holder(); if (g.tank && (h < 0 || dist(pos(h), g.boss) > 8.5)) { q.t = t + 1.2; continue; } /* nobody in reach: he waits */ q.aim = true; boss.acts.push({ act: name === ROT ? 'breath' : 'strike', t: q.t }); continue; }
        if (t < q.t) continue; q.hit = true; const w = q.who = holder(), P = g.P; if (w >= 0) { const p = pos(w); q.x = p.x; q.z = p.z; } q.o = { x: g.boss.x, z: g.boss.z, f: g.boss.f };
        if (name === FIST) { if (w === me) { if (g.tank) g.tank.hit(0, STRIKE, FIST); else wound(4700 * soak(), FIST, true); } else if (w >= 0) { if (g.tank && !isTank(w)) g.tank.free(w, STRIKE); else if (!g.H) tell({ mate: w, n: Math.round(4155 * (.9 + Math.random() * .2)), name: FIST, big: true }); } continue; }
        if (w === me || inFront(P)) { if (g.tank && w === me) g.tank.hit(0, BREATH * scar(me), ROT, { magic: true }); else wound(BREATH * scar(me) * soak(), ROT, true); if (!P.dead) pile(g.rot, me, ROT); }
        if (w >= 0 && w !== me) { pile(g.rot, w, ROT); if (!g.H) tell({ mate: w, n: 2847, name: ROT, big: true }); } if (g.tank && w >= 0 && w !== me && isTank(w) && stacks(g.rot, w) > 1 && !stacks(g.rot, me)) tell({ me: true, word: 'Your turn: Taunt', name: 'Taunt' }); if (g.tank) g.tank.sweep(ROT, CONE, LONG, .44);
        // Two of them on the player: the other tank takes him, if fewer are on them. The player taunts him back.
        if (g.tank && w === me && stacks(g.rot, me) > 1) { const o = g.tanks().find((i) => i !== me && stacks(g.rot, i) < 1); if (o !== undefined) g.relief = { t: t + 1.5, who: o }; }
      }
      const r = g.relief; if (r && t >= r.t) { g.relief = null; if (g.tank && g.holder(0) === me && !g.mates[r.who].dead) { g.tank.lose(0); g.tank.give(0, r.who); tell({ mate: r.who, word: 'Taunt', name: 'Taunt', big: true }); } }
    }
    function tick(t) { if (t < 0) return; fester(t); for (const q of g.waves) if (!q.up) { if (!q.still && t >= q.t - 1) q.still = { x: g.P.x, z: g.P.z }; if (t >= q.t) { q.up = true; grow(q, t); } } burst(t); tanking(t); }

    // He looks at whoever has him, but not while his fists are in the ground
    function where(t, p) { if (!g.tank && plan.turns.length < 2) { const h = t > 4 ? holder() : -1; if (h >= 0 && h !== plan.turns[0].who && dist(pos(h), p) < 12) p.f = to(p, pos(h)); } return p; }
    const dangers = (t) => up().map((u) => ({ q: u.spot, r: BLAST + .9, bad: u.lazy || [], anyhow: true, dare: { key: u.to, at: u.to } })).concat(g.breaths.filter((q) => q.aim && !q.hit).map(() => ({ from: (x, z) => { const b = g.boss, d = Math.min(LONG, dist({ x, z }, b)), me2 = { x, z }; return inFront(me2, 1) ? { x: b.x + Math.cos(b.f) * d, z: b.z - Math.sin(b.f) * d } : { x: 1e5, z: 1e5 }; }, r: 12, bad: g.tanks() })));
    function keep(x, z, m) {
      for (const [a, b, r] of SOLID) { const d = Math.hypot(x - a, z - b), w = r + .6; if (d < w) { x = a + (x - a) * w / (d || 1); z = b + (z - b) * w / (d || 1); } }
      const d = Math.hypot(x, z), max = grove(x, z) - 2 - m; return d > max ? [x * max / d, z * max / d] : [x, z];
    }
    return { reset, where, tick, keep, dangers, seat, holds: (u, t) => foul(t), resting: foul, away: () => false, up: () => false, minor: (u) => u.live, takes: () => 1, drag: () => null, casts: () => [], lit: (t) => new Set(up().filter((u) => t > u.to - 2).flatMap((u) => living().filter((i) => (i === me || g.astray || (u.lazy || []).includes(i)) && dist(pos(i), u.spot) < BLAST))),
      edge: (x, z) => { const d = Math.hypot(x, z); return d > grove(x, z) - 7 ? [x / d, z / d] : null; }, won: () => { for (const u of caps) u.to = NEVER; g.sick = {}; },
      ill: (i) => { if (i === me) return []; const l = []; if (g.sick[i]) l.push(ART[MYCO]); if (stacks(g.scars, i)) l.push(ART[SCAR]); if (stacks(g.rot, i)) l.push(ART[ROT]); return l; } };
  },

  // The mushrooms, their bursts and Putrefaction are drawn by the replay's own fight.js. Here is what it reads out of a log: the Mycosis, his fist and his Breath, as they look there.
  view(g, { marks, glow, dust, chunk }) {
    const { cl, ease, lerp, hash, env } = REPLAY;
    function draw(t, ctx) {
      const b = ctx.u[0], at = (i) => (i === g.me ? g.P : g.mates[i]), up = (i) => at(i).y || 0;
      for (const q of g.spread) { if (!q.got || t > q.t + 1) continue; q.got.forEach((i, n) => { const s = t - q.t, p = at(i); if (s > -.75 && s < 0) { const v = 1 + s / .75; for (let j = 0; j < 12; j++) { const w = v - j * .025; if (w <= 0) continue; const x = lerp(b.x, p.x, w), y = lerp(8.2, 2.5, w) + Math.sin(w * PI) * 5, z = lerp(b.z, p.z, w); glow.put(x, y, z, 1.6 - j * .1, j % 2 ? '#c89af0' : '#d8ee6a', .9 - j * .06); if (j < 6) dust.put(x + hash(j + n) - .5, y, z + hash(j + n + .5) - .5, 1.3, '#7a4a86', .7); } }
        if (s >= 0 && s < 1) { marks.put(p.x, p.z, 3.4, 4, '#c89af0', 1 - s, ease(s * 1.6)); for (let j = 0; j < 26; j++) { const a = hash(j) * TAU, r = 3 * ease(s); dust.put(p.x + Math.cos(a) * r, 1 + hash(j + .3) * 3.5, p.z + Math.sin(a) * r, 1.3, j % 2 ? '#8a5a9a' : '#a8c032', .7 * (1 - s)); } } }); }
      for (const k in g.sick) { const i = +k, p = at(i); for (let j = 0; j < 4; j++) { const u = (t * .7 + j / 4 + hash(i)) % 1, a = j * 1.7 + t; glow.put(p.x + Math.cos(a) * .9, up(i) + 1.2 + u * 4, p.z + Math.sin(a) * .9, .6, j % 2 ? '#c89af0' : '#b8dc3a', .55 * (1 - u) * Math.min(1, u * 5)); } }
      for (const h of g.fists) { const s = t - h.t; if (!h.hit || h.x === undefined || s < 0 || s > 2.4) continue; marks.put(h.x, h.z, 3.6, 2, '#7a9420', .8 * (1 - ease((s - 1.3) / 1.1)), ease(s * 6), t, { light: '#d8ee6a' }); if (s > 1.2) continue; const k = 1 - s / 1.2; marks.put(h.x, h.z, 8, 4, '#e8ff9a', 1.2 * k, ease(s * 2)); glow.put(h.x, 1.6, h.z, 8 * k, '#c8e03a', .8 * k);
        for (let i = 0; i < 90; i++) { const a = hash(i + h.t) * TAU, v = 3 + hash(i + .3) * 8; dust.put(h.x + Math.cos(a) * v * s, .3 + (3 + hash(i + .5) * 9) * s - 10 * s * s, h.z + Math.sin(a) * v * s, .4 + hash(i) * .8, i % 3 ? '#8fae24' : '#4b3c35', k); } if (chunk) for (let i = 0; i < 12; i++) { const a = hash(i + 4) * TAU, v = 3 + hash(i + .3) * 5; chunk(h.x + Math.cos(a) * v * Math.min(s, .9), Math.max(.1, (5 + hash(i + .5) * 5) * s - 11 * s * s), h.z + Math.sin(a) * v * Math.min(s, .9), (.18 + hash(i + .8) * .3) * k, s * 8 + i, i % 2 ? '#5b4a3d' : '#7f7468'); } }
      for (const h of g.breaths) { const s = t - h.t; if (!h.aim || s < -.15 || s > 1.7) continue; const o = h.o || b, k = env(s, -.15, 0, .9, 1.7); for (let i = 0; i < 290; i++) { const u = (hash(i) + (s + .15) * 1.7) % 1; if (u > (s + .15) * 3.4) continue; const a = o.f + (hash(i + .3) - .5) * 2 * CONE * (.4 + u * .6), r = 2.8 + u * (LONG - 2.8), x = o.x + Math.cos(a) * r, z = o.z - Math.sin(a) * r, y = lerp(5.6, 1.4, Math.sqrt(u)) + (hash(i + .6) - .5) * 2.4 * u; dust.put(x, Math.max(.8, y), z, .7 + u * 2.6, i % 4 ? '#86a426' : '#5a4a6a', .38 * k * (1 - u * .7)); if (i % 3 === 0) glow.put(x, Math.max(.4, y), z, .7, '#d8ee6a', .7 * k * (1 - u)); } }
    }
    // How far behind the player the camera can go before the edge of the grove
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x, z) > grove(x, z) + 1) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('ancient-of-decay', { stout: [NOW.max, FIRST.max], tank: { ...G.BOSSES['ancient-of-decay'].tank, blows: { 'Ancient of Decay': { every: 2.9, n: 7600 } } } });
})(globalThis.GAME = globalThis.GAME || {});
