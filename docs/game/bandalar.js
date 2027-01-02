// Bandalar, Summit Guardian: everything only he does (what a boss's file has to have is said in sonya.js). When he casts comes from the pull; whom it gets, his Treants and the storms are worked out live.
// Out of two kills of one night (Dec 29: 137 and 196 seconds, 20 raiders), before a raider's resistances:
//   1,505,108 health. He never walks unless his tank does, and all of it comes round every 60.7 seconds.
//   Wild Slash at 0:14, 0:33, 0:53, 1:12 and so on: 1 second, 5,377 Nature to everybody in front of him. With him turned away that was the tank alone, 15 times of 16.
//   Force of Nature at 0:21: for 10 seconds he stands with his arms up, and seven Treants come out of the ground, 3.5 to 13 seconds after it began, up to 25 yards from him. 28,634 health; a blow of about 1,070 every 2.4 seconds (near 700 through cloth or leather).
//     Half of them went for a raider first and the tank had them after one to three blows. They lived 24 to 58 seconds, so a slow raid has old ones left when the next seven come.
//   Entangling Roots at 0:46: 3 seconds, then five raiders anywhere are rooted. No damage; magic, and dispelled after 0.7 to 8.3 seconds, 3.5 on average.
//   Heaven's Wrath right after: 2 seconds, then a storm over three raiders, never one of the rooted. 6.05 seconds later it breaks: about 2,550 to all within 10 yards of each of them, themselves too. Two or three together kill.
//   Thorns Aura, always: every blow at him from close by costs about 73 Nature, 30 to 60 a second for somebody in melee. His Treants don't have it.
//   He swings every 2.4 seconds, 4,000 before armor (3,300 under Demoralizing Shout), and not while he casts.
// Guesses: how far in front of him the Slash reaches (12 yards, 55 degrees to either side), that roots last 10 seconds if nobody helps, how fast Treants walk, and that in a raid of ten four smaller Treants come, three are rooted and two get a storm.
// Before the nerf of Dec 16 (FIRST, out of five pulls of Dec 10 and 11; health, Treants and all times were as now): blows 5,650, Thorns Aura 158, Slash 6,326, Heaven's Wrath 3,334, a Treant 1,340 (1,500 measured, the nerf notes say 20%).
// On opening night, before the first nerf of Dec 10, he had a quarter more health and hit a third harder still: no log of that, and not in here.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3337, NAME = 'Bandalar, Summit Guardian', ROUND = 60.7, FRONT = .96, LONG = 12, BURST = 10, FUSE = 6.05, HOLD = 10, WALK = 6, CLAW = 2.4, SLOTS = 21;
const NOW = { slash: 5377, storm: 2950, spike: 73, claw: 1070, soft: 700, more: 1 }, FIRST = { slash: 6326, storm: 3850, spike: 142, claw: 1340, soft: 875, more: 1.25 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW); // soft: a Treant's blow through cloth or leather
const YOU = { roots: .35, storm: .4, tree: .2 }; // how often each of them picks the player, whatever the log says: a choice of the game
const ROOTS = 'Entangling Roots', STORM = "Heaven's Wrath", SLASH = 'Wild Slash', FORCE = 'Force of Nature', THORNS = 'Thorns Aura', BORN = [3.7, 6.2, 7.6, 8.3, 9.2, 10.4, 12.6];
// What one can't walk through: x, z, radius. As in replay/fights/bandalar/fight.js (two stags, fallen slabs).
const SOLID = [[27, -42, 4], [-5, -42, 4], [50, -30, 3.5], [-24, -40, 3.5]];
const den = (x, z) => REPLAY.edge(Math.atan2(-z, x) || 1e-4), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), big = (raid) => raid.length >= 15;

(G.BOSSES = G.BOSSES || {}).bandalar = {
  tank: { blows: { [NAME]: { every: 2.4, n: 3950 }, Treant: { every: CLAW, n: 1070, own: true } }, magic: /^(Wild Slash|Heaven's Wrath)$/, front: LONG + 2 },
  enc: ENC, id: 'bandalar', name: NAME, raid: 'Hyjal Summit', files: [], reach: 7, start: 9, dist: 20, from: { Treant: 'Treant' },
  colors: { [SLASH]: '#ffb23e', [ROOTS]: '#8fbf4a', [STORM]: '#8fb8ff', [FORCE]: '#6fe04a', [THORNS]: '#9c8b59' },
  art: { [SLASH]: 1250494, [ROOTS]: 9853, [STORM]: 1250396, [FORCE]: 1250320, [THORNS]: 9910, Treant: 1250320 },
  live: /^(Wild Slash|Heaven's Wrath|Treant)$/, sure: /^(Wild Slash|Treant|Thorns Aura)$/, // for healers: aimed by the game itself (healing.js). A Treant's blows are 'Melee' in the log; prepare() gives them a name of their own
  ground: () => 0, hint: (r, kind) => (kind === 1 && r === BURST ? true : undefined), // the storm's reach round its raider (hints.js)

  // A pull nobody ever did, for a browser without one: his own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 158, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const B = [5.6, 13.4], waves = [20.6, 81.3, 142], busy = (t) => waves.some((w) => t > w - 1 && t < w + 13) || [46, 106.7].some((w) => t > w && t < w + 8), rows = (at, f) => { const o = []; for (let t = -1; t <= LEN; t += .5) o.push([t, ...put(...at(t)), f(t), 1]); return o; };
    const raid = G.crew((i, role) => { // the tank on his south side, everybody else north of him
      const home = (t) => { const a = role === 'tank' ? -PI / 2 + i * .9 : role === 'melee' ? PI / 2 + (i - 3) * .65 : PI / 2 + (i - 7) * .42, r = role === 'tank' ? 5.5 : role === 'melee' ? 4.4 : 17 + (i % 3) * 4, run = R.cl((4 - t) / 5); return [R.lerp(B[0] + Math.cos(a) * r, 8 + (i % 4) * 2.6 - 4, run), R.lerp(B[1] - Math.sin(a) * r, -8 - (i >> 2) * 3, run)]; };
      return rows(home, (t) => { const [x, z] = home(t); return Math.atan2(-(B[1] - z), B[0] - x); });
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], cast = (s, e, n) => casts.push([s, 'start', n, 0, null], [e, 'done', n, 0, null]), trees = (t) => waves.some((w) => t > w + 9 && t < w + 36);
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .84; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), trees(t) && R.hash(t * 7 + i) < .48 ? 1 : 0]); });
    for (const h of hits.slice()) if (!h[7] && /melee|tank/.test(G.CREW[h[1]][2])) hurt.push([h[0], h[1], 62 + Math.round(12 * R.hash(h[0])), spell(THORNS), 0, 0]);
    for (const t of [13.4, 32.6, 52.4, 71.4, 92.2, 112.8, 131.8, 152.6]) { cast(t, t + 1, SLASH); hurt.push([t + 1, 0, 4500, spell(SLASH), 0, 0]); } for (const w of waves) for (let k = 0; k < 8; k++) casts.push([w + k * 1.25 + (k ? .4 : 0), 'done', FORCE, 0, null]); for (const t of [46, 106.7]) { cast(t, t + 3, ROOTS); cast(t + 3.6, t + 5.6, STORM); } casts.sort((a, b) => a[0] - b[0]);
    for (let t = 2; t < LEN; t += 2.4) if (!busy(t)) hurt.push([t, 0, 1100 + 600 * R.hash(t), 0, 0, 0]); for (const w of waves) for (let t = w + 9; t < Math.min(LEN, w + 36); t += .62) hurt.push([t, 1, 300 + 200 * R.hash(t), 0, 0, 1]);
    const health = Math.round(hits.reduce((s, h) => s + (h[7] ? 0 : h[2]), 0));
    return { id: 'bandalar', name: NAME, where: '', kill: true, len: LEN, c, room, units: [{ name: NAME, max: health, from: 0, to: LEN, died: true, at: rows(() => B, (t) => (t < 3 ? PI / 2 : -PI / 2)) }, { name: 'Treant', max: 18000, from: 1e9, to: 1e9, died: true, at: [] }], raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras: [] };
  },

  lap: (P, end) => ({ from: Math.max(5, end - ROUND), gap: 0 }), // a slow kill has his last round again
  prepare({ P, D, plan, LEN, MORE, again, all, wrong, name, done, start, me }) {
    const many = big(P.raid), tree = (i) => P.units[i] && P.units[i].name === 'Treant';
    D.units = [{ ...P.units[0], to: LEN + MORE, died: false, at: again(P.units[0].at, true) }, ...Array.from({ length: SLOTS }, () => ({ name: 'Treant', npc: 249823, max: many ? 28634 : 18000, live: true }))];
    plan.hits = plan.hits.map((h) => { const q = h.slice(); q[7] = tree(h[7]) ? 1 : 0; return q; });
    const S = plan.names = [...P.spells, 'Treant'], mine = S.length - 1, held = []; plan.hurt = wrong.map((h) => { if (!tree(h[5]) || name(h) !== 'Melee') return h; const q = h.slice(); q[3] = mine; if (q[2] > 0 && P.raid[q[1]].role === 'tank') held.push(q[2]); return q; }); G.sorer(plan, P, { Melee: 1.43, [THORNS]: 1.95 }); plan.claw = (held.length ? held.reduce((a, b) => a + b, 0) / held.length : 350) * (G.milder(P) ? FIRST.more : 1); // what of a Treant's blow gets through to a tank
    plan.waves = []; for (const t of done(FORCE)) if (!plan.waves.length || t > plan.waves.at(-1).t + 15) plan.waves.push({ t }); D.auras = plan.waves.map((w) => [-1, FORCE, w.t, w.t + 10, 0, -1, []]);
    const got = (n, t, len) => [...new Set(P.auras.filter((a) => a[1] === n && a[0] >= 0 && Math.abs(a[2] - t) < len).map((a) => a[0]))]; // whom the log says; a round that comes again is up to luck
    plan.slashes = done(SLASH).map((t) => ({ s: start(SLASH, t), t, bad: [...new Set(wrong.filter((h) => name(h) === SLASH && Math.abs(h[0] - t) < .5).map((h) => h[1]))].filter((i) => i !== me && P.raid[i].role !== 'tank') }));
    plan.roots = done(ROOTS).map((t) => ({ s: start(ROOTS, t), t, who: got(ROOTS, t, .8), n: many ? 5 : 3 })); plan.storms = done(STORM).map((t) => ({ s: start(STORM, t), t, who: got(STORM, t, .8), n: many ? 3 : 2 }));
    return /^Wild Slash$/;
  },

  sim(g, { wound, wrong, living, pos, tell, any }) {
    const R = REPLAY, N = nums(), { F, plan, me } = g, { units, raid } = F, boss = units[0], luck = () => Math.random(), soak = () => .76 + luck() * .24, trees = units.filter((u) => u.live), up = () => trees.filter((u) => g.up(u)), COUNT = big(raid) ? 7 : 4;
    const tanks = () => living().filter((i) => raid[i].role === 'tank' && (i !== me || !!g.tank)), turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), ahead = (p, far = LONG) => { const b = g.boss, d = dist(p, b); return d < far && (d < 1 || Math.abs(turn(Math.atan2(-(p.z - b.z), p.x - b.x), b.f)) < FRONT); };
    const reset = () => {
      g.slashes = plan.slashes.map((q) => ({ ...q })); g.roots = plan.roots.map((q) => ({ ...q })); g.storms = plan.storms.map((q) => ({ ...q })); g.waves = plan.waves.map((q) => ({ ...q, n: 0 })); g.bound = []; g.clouds = []; g.loose = null; for (const u of trees) u.who = undefined;
      boss.acts.push(...g.slashes.map((q) => ({ act: 'slash', t: q.t }))); boss.acts.sort((a, b) => a.t - b.t);
    };
    // Harm a teammate comes to because of what was left undone is real, whatever the log says; what nobody gets out of kills none but in a healer's fight, where all health is real.
    const worn = (i, n, by) => { const m = g.mates[i]; if (m.dead) return; if (g.H) return g.H.hurt(i, n, by); m.hurt += n / raid[i].max; if (m.hurt >= 1) m.dead = { t: g.t, kept: true, by }; };
    const struck = (i, n, by) => { const m = g.mates[i]; if (m.dead) return; if (g.H) return g.H.hurt(i, n, by); tell({ mate: i, n: Math.round(n), name: by, big: true }); if (g.random) m.hurt = Math.min(g.flawless ? .6 : .95, m.hurt + n / raid[i].max); };

    // ---- Wild Slash ----
    function slash(q, t) {
      const P = g.P, h = g.holder(0); if (!q.seen && t >= q.s) { q.seen = true; if (h !== me && ahead(P, LONG + 2)) g.asked(SLASH, { to: q.t + .05 }); else if (g.tank && h === me) g.asked(SLASH, { to: q.t + .1, by: [], ok: () => q.clean }); }
      if (q.hit || t < q.t) return; q.hit = true; Object.assign(q, { x: g.boss.x, z: g.boss.z, f: g.boss.f }); g.shake = { at: g.now, k: .35 };
      if (h === me) { if (g.tank && dist(P, g.boss) < LONG) g.tank.hit(0, N.slash, SLASH, { magic: true }); } else if (ahead(P)) wound(N.slash * soak(), SLASH, true); if (g.tank) { q.clean = h !== me || !g.mates.some((m) => m.i !== me && !m.dead && raid[m.i].role !== 'tank' && ahead(m)); g.tank.sweep(SLASH, FRONT, LONG, .7); }
      for (const i of living()) if (i !== me && i === h) struck(i, N.slash * soak(), SLASH); if (!g.tank) for (const i of g.slips ? living().filter((i) => i !== me && raid[i].role === 'melee' && Math.random() < g.often(.04)) : q.bad) wrong(i, .7, SLASH);
    }

    // ---- Force of Nature: the Treants ----
    function rise(t) {
      const u = trees.find((q) => q.from > 1e8 || q.dies < t - 1.8); if (!u) return; const b = g.boss, a = luck() * TAU, r = 7 + luck() * 15, [x, z] = keep(b.x + Math.cos(a) * r, b.z - Math.sin(a) * r, 2), l = g.targets(), T = tanks(); if (!l.length) return; g.spawn(u, { x, z, f: a + PI }); u.acts.push({ act: 'grow', t });
      const mine = up().filter((q) => q !== u && q.who === me).length, k = luck(); u.who = l.includes(me) && !g.P.stealth && !g.tank && mine < 2 && k < YOU.tree ? me : k < .6 && T.length ? any(T.length > 1 ? T.filter((i) => i !== me) : T) : any(l.filter((i) => i !== me)) ?? me; u.since = t; u.mad = 0; u.next = t + 2.2 + luck(); u.hits = 0; if (u.who === me && !g.tank) g.asked('Treant', { to: t + 9, one: true });
    }
    function walk(t) {
      const dt = g.dt || 0, l = up(), all = living(), T = tanks(), second = T.filter((i) => i !== g.holder(0)), keeper = second.length ? second[0] : T[0]; // the tank who hasn't got him sees to them
      l.forEach((u, n) => {
        const s = u.spot; s.v = 0; if (t < u.from + 1.7 || !all.length || g.wounds[u.i].stun) return; const lost = !all.includes(u.who) || u.who === me && g.P.stealth;
        if (lost || u.who !== me && raid[u.who].role !== 'tank' && T.length && t > u.since + 4.5 || u.who === me && !g.tank && keeper !== undefined && t > u.since + 3 && (dist(pos(keeper), s) < 7 || t > u.since + 14)) { u.who = keeper ?? any(all.filter((i) => i !== me || !g.P.stealth)) ?? all[0]; u.since = t; u.mad = 0; }
        const p = pos(u.who), a = n * 2.4, gx = p.x + Math.cos(a) * 2.2, gz = p.z + Math.sin(a) * 2.2, d = dist(p, s);
        if (d > 3.4) { const w = Math.hypot(gx - s.x, gz - s.z) || 1, k = Math.min(w, WALK * dt) / w; [s.x, s.z] = keep(s.x + (gx - s.x) * k, s.z + (gz - s.z) * k, 0); s.v = WALK; s.d += WALK * dt; } s.f = R.turn(s.f, Math.atan2(-(p.z - s.z), p.x - s.x), Math.min(1, dt * 7));
        if (d > 5 || t < u.next) return; u.next = t + CLAW * (.95 + luck() * .1); u.acts.push({ act: u.hits++ % 2 ? 'hitL' : 'hitR', t }); if (u.acts.length > 12) u.acts.splice(1, 4); const tank = raid[u.who].role === 'tank';
        if (u.who === me) g.tank ? g.tank.hit(u.i, (big(raid) ? 1070 : 850) * N.more * lone, 'Treant') : wound(N.soft * (.88 + luck() * .24), 'Treant'); else if (g.H) worn(u.who, (tank ? plan.claw : N.soft) * (.85 + luck() * .3), 'Treant'); else if (!tank && !g.flawless) worn(u.who, 300 * N.more, 'Treant');
      });
      // More than one call's worth of them is more than a tank can bear for long.
      const over = l.length - COUNT - 1; if (over > 0 && !g.H && keeper !== undefined && keeper !== me) worn(keeper, raid[keeper].max * (.05 + over * .05) * dt, 'Treant');
    }
    const close = /melee|tank/.test(G.spec.role), lone = g.how.tanks === 1 ? .6 : 1; // a tank alone by choice has all of them and him: less gets through, as in crew.js
    g.hears.push((kind, o) => { if (kind !== 'hit') return; if (!o.u && close && !o.tick && !o.extra && g.t > 0) wound(N.spike * (.85 + luck() * .15), THORNS, false, true); const u = units[o.u]; if (!u || !u.live || u.who === me) return; u.mad = (u.mad || 0) + o.n; if (u.mad > (g.tank ? 200 : raid[u.who] && raid[u.who].role === 'tank' ? 5200 : 1800) && g.t < u.from + (g.tank ? 999 : 14)) { u.who = me; u.since = g.t; } });

    // ---- Entangling Roots ----
    const pick = (q, l, chance) => { // whom the log names, or luck; the player a little more often than that
      let o = g.random ? [] : q.who.filter((i) => l.includes(i)); const rest = l.filter((i) => !o.includes(i)).sort(() => luck() - .5); while (o.length < q.n && rest.length) o.push(rest.pop()); const ours = l.includes(me) && !o.includes(me) && luck() < chance; if (ours) o[luck() * o.length | 0] = me; return o;
    };
    const free = (q, t) => { q.to = Math.min(q.to, t); if (q.who === me) { if (g.P.root > t && g.P.ills[ROOTS]) g.P.root = -99; delete g.P.ills[ROOTS]; } else { const m = g.mates[q.who]; m.root = Math.min(m.root, t); if (g.H) g.H.off(q.who, ROOTS); } };
    function bind(q, t) {
      const own = g.H && G.ABILITIES['Dispel Magic'] && !G.ABILITIES['Dispel Magic'].no; // a healer who can dispel gets to: the others take their time then
      for (const i of pick(q, g.targets(), YOU.roots)) { const w = { who: i, from: t, to: t + HOLD, free: t + (own ? 4.5 + luck() * 4 : g.flawless ? 1 + luck() * 3 : .8 + luck() * 6) }; g.bound.push(w);
        if (i === me) { const P = g.P; P.root = w.to; P.pushed = P.run = null; if (t >= P.safe) P.stealth = false; P.ills[ROOTS] = { from: t, to: w.to, art: 9853, magic: 1 }; tell({ me: true, word: 'Rooted', name: ROOTS, big: true }); } else { const m = g.mates[i]; m.root = w.to; m.lure = m.fly = null; tell({ mate: i, word: 'Rooted', name: ROOTS }); if (g.H) g.H.aura(i, ROOTS, HOLD, { art: 9853, bad: 1, magic: 1 }); } }
    }
    function roots(t) {
      for (const q of g.roots) if (!q.hit && t >= q.t) { q.hit = true; bind(q, t); }
      for (const w of g.bound) { if (t >= w.to) continue; const mine = w.who === me, gone = !living().includes(w.who), away = mine ? g.P.root < t || !g.P.ills[ROOTS] : g.H && !g.on[w.who][ROOTS]; if (gone || away || t >= w.free) free(w, t); }
    }

    // ---- Heaven's Wrath ----
    // Somebody who knows better runs to where nobody is within reach of their storm.
    function shelter(i, goals) {
      const m = g.mates[i], b = g.boss, others = living().filter((k) => k !== i).map((k) => goals.get(k) || pos(k)); let best = null, low = 1e9;
      for (let r = 11; r < 38; r += 3) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, p = { x: b.x + Math.cos(a) * r, z: b.z - Math.sin(a) * r }, [x, z] = keep(p.x, p.z, 2); if (Math.hypot(x - p.x, z - p.z) > .1) continue; let c = dist(m, p) + Math.max(0, dist(m, p) - 34) * 20 + (ahead(p, LONG + 3) ? 15 : 0); for (const o of others) c += Math.max(0, BURST + 2.5 - dist(o, p)) * 8; if (c < low) { low = c; best = p; } }
      return best;
    }
    function storms(t) {
      for (const q of g.storms) if (!q.hit && t >= q.t) { q.hit = true; const held = new Set(g.bound.filter((w) => w.from > q.t - 12).map((w) => w.who)), h = g.holder(0), l = g.targets(BURST + 1).filter((i) => !held.has(i) && (i !== h || i !== me && !g.random && q.who.includes(i))), goals = new Map(), got = pick(q, l, YOU.storm);
        for (const i of got) {
          const w = { who: i, from: t, to: t + FUSE, held: i === h }; g.clouds.push(w); if (i === me) { g.P.ills[STORM] = { from: t, to: w.to, art: 1250396, long: FUSE }; tell({ me: true, word: STORM, name: '', big: true }); g.asked(STORM, { to: w.to + .1, by: [], ok: () => (w.hit ? w.hit.every((k) => k === me) : null) }); continue; }
          if (g.H) g.H.aura(i, STORM, FUSE, { art: 1250396, bad: 1 }); if (g.calm && !w.held && (g.flawless || luck() > g.often(.15)) || !g.calm && !q.who.includes(i)) { w.goal = shelter(i, goals); if (w.goal) { goals.set(i, w.goal); g.mates[i].lure = { q: w.goal, to: w.to + .1, v: 8 }; } }
        }
        if (!got.includes(me) && !g.P.dead && !(g.P.root > t) && got.some((i) => dist(pos(i), g.P) < BURST + 2)) g.asked(STORM, { to: t + FUSE + .1 }); }
      for (const w of g.clouds) {
        if (w.hit || w.off) continue; if (!living().includes(w.who)) { w.off = true; continue; } const p = pos(w.who); if (w.goal && dist(p, w.goal) < .7 && g.mates[w.who].lure) g.mates[w.who].lure.q = { x: p.x, z: p.z }; if (t < w.to) continue;
        w.hit = living().filter((i) => i === w.who || dist(pos(i), p) < BURST); w.at = { x: p.x, z: p.z }; g.shake = { at: g.now, k: .9 }; if (w.who === me) delete g.P.ills[STORM];
        for (const i of w.hit) if (i === me) wound(N.storm * soak(), STORM, true); else if (i === w.who) struck(i, N.storm * soak(), STORM); else wrong(i, .4, STORM, w.who === me);
      }
    }

    // ---- without a tank he goes for whoever is closest ----
    function rage(t) {
      const dt = g.dt || 0; if (tanks().length) { g.loose = null; return; } const l = living().filter((i) => i !== me || !g.P.stealth); if (!l.length) return; const b = g.loose || (g.loose = { x: g.boss.x, z: g.boss.z, f: g.boss.f, d: 0, v: 0, next: t + 1 }); b.v = 0; if (stare(t)) return; const who = l.reduce((m, i) => (dist(pos(i), b) < dist(pos(m), b) ? i : m)), p = pos(who), d = dist(p, b);
      if (d > 4.5) { const k = Math.min(1, 8 * dt / d); [b.x, b.z] = keep(b.x + (p.x - b.x) * k, b.z + (p.z - b.z) * k, 1); b.v = 8; b.d += 8 * dt; } b.f = R.turn(b.f, Math.atan2(-(p.z - b.z), p.x - b.x), Math.min(1, dt * 8));
      if (d < 7 && t >= b.next) { b.next = t + 2.4; boss.acts.push({ act: luck() < .5 ? 'swipeL' : 'swipeR', t }); if (who === me) wound(2900 * (.9 + luck() * .2), 'Melee', true); else { tell({ mate: who, n: 2900, name: 'Melee', big: true }); worn(who, 2900, 'Melee'); } }
    }
    const where = (t, p) => { const l = g.loose; return l ? Object.assign(p, { x: l.x, z: l.z, f: l.f, v: l.v, d: l.d }) : p; };
    const stare = (t) => g.waves.some((w) => t > w.t && t < w.t + 10) || g.slashes.some((q) => t > q.s && t < q.t) || g.roots.some((q) => t > q.s && t < q.t + .4) || g.storms.some((q) => t > q.s && t < q.t + .4);
    function tick(t) {
      if (t < 0) return; for (const q of g.slashes) slash(q, t); for (const w of g.waves) while (w.n < COUNT && t >= w.t + BORN[COUNT === 7 ? w.n : w.n * 2]) { w.n++; rise(t); }
      roots(t); storms(t); walk(t); rage(t);
    }
    // Whom the raid hits: the log's hits on a Treant go round those that are up, as they fell together there; one that is left standing for long gets help.
    function aims(i, w, t) { const l = up(); if (!l.length) return 0; if (w.i) { const k = l.filter((u) => t > u.from + 1.5); return k.length ? k[(Math.floor(t * 1.7) + i * 3) % k.length].i : 0; } const old = l.filter((u) => t > u.from + 30); return old.length && /melee|ranged/.test(raid[i].role) && i % 3 === 0 ? old[0].i : 0; }
    function dangers(t) { const l = []; for (const w of g.clouds) if (!w.hit && !w.off && w.held && t > w.from + .8) l.push({ q: pos(w.who), r: BURST + 1, bad: [w.who], slip: { key: w, at: w.to } }); return l; } // a tank stays where he is, so the others step away
    function keep(x, z, m) {
      for (const [a, b, r] of SOLID) { const d = Math.hypot(x - a, z - b), w = r + .7; if (d < w) { x = a + (x - a) * w / (d || 1); z = b + (z - b) * w / (d || 1); } }
      const d = Math.hypot(x, z), max = den(x, z) - 2 - m; return d > max ? [x * max / d, z * max / d] : [x, z];
    }
    return { reset, where, tick, keep, aims, dangers, holds: (u, t) => !u.i && stare(t), resting: stare, grab: (u) => { if (u.live) { u.who = me; u.since = g.t; } }, drag: () => null, away: () => false, up: () => false, minor: () => false, takes: () => 1, size: (u) => (u.i ? 5 : 7), won: () => { for (const w of g.bound) if (w.to > g.t) w.to = g.t; for (const w of g.clouds) if (!w.hit) w.off = true; },
      edge: (x, z) => { const d = Math.hypot(x, z); return d > den(x, z) - 7 ? [x / d, z / d] : null; }, lit: () => new Set(g.clouds.filter((w) => !w.hit && !w.off).map((w) => w.who)),
      ill: (i, t) => (i === me ? [] : [...(g.clouds.some((w) => w.who === i && !w.hit && !w.off) ? [1250396] : []), ...(g.bound.some((w) => w.who === i && t < w.to) ? [9853] : [])]), casts: () => g.slashes.filter((q) => q.seen).slice(-1).map((q) => ({ name: SLASH, from: q.s, to: q.t })) };
  },

  // What is on people, where they really are: claws, roots and storms, as in the replay. His channels and the Treants breaking out of the ground are drawn by the replay's own fight.js.
  view(g, { scene, marks, glow, dust }) {
    const T = THREE, { cl, ease, lerp, hash } = REPLAY, ROOTED = 8, EACH = 9, m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), at = new T.Vector3(), size = new T.Vector3();
    // In a replay whatever is between the camera and the middle sinks away. Here one walks among it, so it stands.
    { const f = scene.onBeforeRender; let n = 0; scene.onBeforeRender = (gl, s) => { if (n++ < 2) f.call(scene, gl, s, { position: { x: 0, y: 0, z: 0 } }); }; }
    const vines = new T.InstancedMesh(new T.ConeGeometry(.3, 1, 6).translate(0, .5, 0), new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9, flatShading: true }), ROOTED * EACH); vines.frustumCulled = false; vines.castShadow = true; for (let i = 0; i < ROOTED * EACH; i++) vines.setColorAt(i, new T.Color(i % 3 ? '#7d5630' : '#6f9c38')); scene.add(vines);
    const body = (ctx, i) => ctx.p[i];
    function draw(t, ctx) {
      for (const q of g.slashes) if (q.seen && !q.hit) marks.hint(ctx.u[0].x, ctx.u[0].z, LONG, 5, '#8dff5a', .8, cl((t - q.s) / (q.t - q.s)), 0, { face: ctx.u[0].f, wide: FRONT * 2 });
      for (const q of g.slashes) { const s = t - q.t; if (!q.hit || s < 0 || s > 2.6) continue; for (let j = 0; j < 3; j++) { const r = 4.8 + j * 2.6; for (let i = 0; i < 40; i++) { const u = i / 39, a = q.f + (u - .5) * 2 * FRONT, x = q.x + Math.cos(a) * r, z = q.z - Math.sin(a) * r, w = Math.sin(u * PI), on = cl((s + .05) * 9 - u * 1.4); if (s < .55) { glow.put(x, 2.6 - u * 1.2 + j * .3, z, .6 + w * 1.7, '#ffc04a', on * w * (1 - ease((s - .12) / .4)) * 1.1); glow.put(x, 2.6 - u * 1.2 + j * .3, z, .35 + w * .5, '#fff6d0', on * w * (1 - ease((s - .1) / .3))); } if (on > .5) dust.put(x, .12, z, .35 + w * .5, '#3a2a14', .75 * w * (1 - ease((s - 1.4) / 1.2))); } } }
      let n = 0; for (const q of g.bound) { const s = t - q.from; if (s < 0 || t > q.to + .5) continue; const p = body(ctx, q.who), b = ctx.u[0], rise = ease(s / .18), off = ease((t - q.to) / .5), x = q.out ? q.out.x : p.x, z = q.out ? q.out.z : p.z; if (t >= q.to && !q.out) q.out = { x: p.x, z: p.z };
        if (s < .35) for (let i = 0; i < 22; i++) { const u = i / 22; glow.put(lerp(b.x, x, u), .3, lerp(b.z, z, u), 1, '#a8e85a', .9 * (1 - s / .35)); }
        if (n < ROOTED) { for (let i = 0; i < EACH; i++) { const a = i * .698 + q.who, r = 1.15 + (i % 2) * .45, h = Math.max(.001, (2.3 + hash(i + q.who) * 1.7) * rise * (1 - off)); vines.setMatrixAt(n * EACH + i, m4.compose(at.set(x + Math.cos(a) * r, 0, z + Math.sin(a) * r), q4.setFromEuler(e3.set(-Math.sin(a) * .5, 0, Math.cos(a) * .5)), size.set(1, h, 1))); } n++; }
        marks.put(x, z, 2.6, 2, '#4f6a2a', .75 * rise * (1 - off), rise, t, { light: '#a5c85a' }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU * 2 + 1, y = i / 16 * 3.4; dust.put(x + Math.cos(a) * 1.25, y * rise, z + Math.sin(a) * 1.25, .62, i % 3 ? '#54742a' : '#8fc03e', .95 * (1 - off)); }
        if (s < .7) for (let i = 0; i < 24; i++) { const a = hash(i) * TAU, v = 2 + hash(i + .3) * 4; dust.put(x + Math.cos(a) * v * s, (3 + hash(i + .5) * 5) * s - 9 * s * s, z + Math.sin(a) * v * s, .6, '#7d6038', 1 - s / .7); } }
      vines.count = n * EACH; vines.instanceMatrix.needsUpdate = true;
      for (const q of g.clouds) {
        if (q.off) continue; if (!q.hit) { const p = body(ctx, q.who), u = cl((t - q.from) / FUSE), k = ease((t - q.from) / .5), b = ctx.u[0], s = t - q.from; if (s < .5) for (let i = 0; i < 26; i++) { const w = i / 26; if (w < s * 5) glow.put(lerp(b.x, p.x, w), lerp(17, 10, w) + Math.sin(w * PI) * 3, lerp(b.z, p.z, w), 1.1, '#a8c8ff', .9 * (1 - s * 2)); }
          marks.hint(p.x, p.z, BURST, 1, '#a8c8ff', .95 * k, .16 + u * .22); marks.put(p.x, p.z, BURST, 0, '#4f78d8', (.25 + u * .35) * k, u); for (let i = 0; i < 34; i++) { const a = i * 2.4 + t * (.8 + u), r = Math.sqrt(i / 34) * 3.8; dust.put(p.x + Math.cos(a) * r, 10.5 + Math.sin(i * 1.7) * .7, p.z + Math.sin(a) * r, 2.6, i % 3 ? '#39466f' : '#6b7bb0', .42 * k); }
          const f = Math.floor(t * 14); for (let i = 0; i < 5 + u * 12; i++) { const a = hash(f + i) * TAU, r = hash(f + i + .4) * 3.4; glow.put(p.x + Math.cos(a) * r, 10 - hash(f + i + .7) * (2 + u * 7), p.z + Math.sin(a) * r, .5 + u * .7, '#cfe0ff', .9 * k); } continue; }
        const s = t - q.to, p = q.at; if (s < 0 || s > 6) continue; if (s < 1) { const f = Math.floor(s * 22); if (s < .42) for (let j = 0; j < 3; j++) { let x = 0, z = 0; for (let i = 0; i < 44; i++) { const y = i * .62; x = (x + (hash(i + f * 3 + j * 50) - .5) * (j ? 1.7 : 1)) * .93; z = (z + (hash(i + f * 5 + j * 70) - .5) * (j ? 1.7 : 1)) * .93; if (j && i > 24) break; glow.put(p.x + x, y, p.z + z, j ? .8 : 2.2, j ? '#7fa8ff' : '#dfeaff', (1 - s / .42) * (j ? .8 : 1.2)); } }
          glow.put(p.x, 2, p.z, 15 * (1 - s), '#a8c8ff', 1 - s); marks.put(p.x, p.z, BURST, 4, '#dce8ff', 1.3 * (1 - s), ease(s * 1.8)); marks.put(p.x, p.z, BURST, 3, '#8fb8ff', 1 - s); for (let i = 0; i < 60; i++) { const a = hash(i) * TAU, v = 4 + hash(i + .3) * 10; glow.put(p.x + Math.cos(a) * v * s, .5 + (3 + hash(i + .5) * 7) * s - 9 * s * s, p.z + Math.sin(a) * v * s, .6, '#a8c8ff', 1 - s); } }
        marks.put(p.x, p.z, 3, 2, '#2a2a20', .5 * (1 - ease((s - 3) / 3)), 1, 0, { light: '#5a5a48' });
      }
    }
    // How far behind the player the camera can go before the trees round the clearing or something tall is in the way.
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x, z) > den(x, z) + 1 || SOLID.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + .4)) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('bandalar', { steady: true, tank: { ...G.BOSSES.bandalar.tank, blows: { [NAME]: { every: 2.4, n: 5650 }, Treant: { every: CLAW, n: FIRST.claw, own: true } } } });
})(globalThis.GAME = globalThis.GAME || {});
