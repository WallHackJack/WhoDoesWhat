// Old Gloomlurker: everything only he does (what a boss's file has to have is said in sonya.js). The fog is fog.js, with `mist` below; the Horrors are the game's own (g.spawn in sim.js), and so is whether anybody has found them.
// Out of one kill of 2:40 (Dec 29, 20 raiders), before a raider's resistances, with the abilities' own texts in the game and three guides:
//   Unnerving Mist (guides: about 23 yards): nobody sees further, all fight long. It lifts when he dies.
//   Beseech the Mists: 3 seconds of casting at 0:30 and every 43.7 after: a Mist-Forgotten Horror, 21, 27 and 42 yards from him. 39,416 health, it never moves and never swings.
//   Writhing Agony: 3 seconds after it came and every 3 from then on, 328 to everybody, 74 yards off too, until it is dead. The raid's first hits came after 4.5 to 5.5 seconds, it lived for 15 to 20.
//   Renewing Fog: 10% of the Horror's health every second while he is within 30 yards of it. Still so at 29, gone at 33. Twice the tank dragged him off for it.
//   Gruesome Wail: every 17 to 20 seconds, no cast, 1,507 before armor to everybody within 30 yards: 1,050 in leather, 1,250 to 1,350 in cloth, 650 on a paladin in plate.
//   Mournful Blow: every 36 seconds on his tank, 6,475 before armor. It can be parried, and then nothing comes of it. One who stood in the open flew 45 yards in a second and a half; one with something at his back stayed where he was.
//     Its text says that all threat is gone. In the log he stayed on the same tank every time, so with teammates as tanks he only turns to somebody else about every other time.
//   He swings every 2.4 seconds for 3,700. Two Foglurkers come at 0:08, 1,203,540 health each and not there to be killed: every 3 seconds for 3,500 on the other tank.
// Guesses: that a Horror may come up anywhere 20 to 50 yards from him (guides say within 50), its health in a smaller raid (as much less as there are fewer people, half at least), one Foglurker for ten raiders or for one tank alone, and the places in the practice pull.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3338, HORROR = 'Mist-Forgotten Horror', KIN = 'Foglurker', WAIL = 'Gruesome Wail', BLOW = 'Mournful Blow', MISTS = 'Beseech the Mists', AGONY = 'Writhing Agony', MEND = 'Renewing Fog';
const LOUD = 30, NEAR = 30, SEE = 24, HEALTH = 39416, ROUND = 43.7, SKIN = { robe: 1.25, owl: .9, leather: 1, cat: .97, mail: .84, plate: .75, bear: .38 };
// What stands in the hollow: x, z, radius. As in replay/fights/gloomlurker/fight.js (mounds, dead trunks, the ruin).
const SOLID = [[40, 76, 17], [4, 78, 8], [-9, 74, 12], [-78, 38, 8], [-78, 62, 13], [-19, 61, 3.6], [-28, 62, 3], [-23, 75, 4.5], [22, 62, 1.4], [-62, 44, 1.4], [84, 60, 1.6], [-62, -72, 1.5], [-34, 54, 2.6]];
const pond = (x, z) => REPLAY.edge(Math.atan2(-z, x)), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

(G.BOSSES = G.BOSSES || {}).gloomlurker = {
  tank: { blows: { 'Old Gloomlurker': { every: 2.4, n: 3700 }, [KIN]: { every: 3, n: 3500 } }, magic: /Writhing Agony/ },
  enc: ENC, id: 'gloomlurker', name: 'Old Gloomlurker', raid: 'Hyjal Summit', stands: [0, 0], files: ['fog.js'], reach: 7, dist: 19, from: { [AGONY]: HORROR },
  mist: { clear: 14.5, gone: 23.5, always: true, color: '#8d9f9e', puffs: ['#a9bab8', '#8fa3a1', '#bccac7', '#7d918f'] },
  colors: { [MISTS]: '#a9c9c6' }, art: { [WAIL]: 12323, [BLOW]: 1767, [AGONY]: 1271867, [MEND]: 1289927 },
  live: /^(Gruesome Wail|Writhing Agony|Mournful Blow)$/, sure: /^(Gruesome Wail|Writhing Agony)$/, // for healers: worked out here, and nobody gets round them (healing.js)
  ground: () => 0,

  // A pull nobody ever did, for a browser without one: his own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 150, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const WAY = [[0, -38, 16], [3, -38, 16], [9, -11, 20], [82, -11, 20], [90, 17, -19], [125, 17, -19], [134, -9, 20], [LEN, -9, 20]], along = (t) => { let i = WAY.findLastIndex((q) => t >= q[0]); if (i < 0) i = 0; const a = WAY[i], b = WAY[Math.min(i + 1, WAY.length - 1)], k = b[0] > a[0] ? R.ease((t - a[0]) / (b[0] - a[0])) : 0; return [R.lerp(a[1], b[1], k), R.lerp(a[2], b[2], k)]; };
    const rows = (at, f = () => 0, from = -1) => { const o = []; for (let t = from; t <= LEN; t += .5) o.push([t, ...put(...at(t)), f(t), 1]); return o; };
    const raid = G.crew((i, role) => { // the tanks in front of him, melee behind him, the rest in a loose half circle within sight
      const a = role === 'tank' ? 1.1 + i * 1.3 : role === 'melee' ? -2.1 + (i - 2) * .6 : -2.7 + (i - 5) * .62, r = role === 'tank' ? 5 : role === 'melee' ? 5.4 : 15 + (i % 3) * 2, home = (t) => { const [x, z] = along(t - (role === 'tank' ? 0 : .6)), k = R.cl((3 - t) / 4); return [R.lerp(x + Math.cos(a) * r, x + 10 + (i % 4) * 2.5, k), R.lerp(z - Math.sin(a) * r, z + 12 + (i >> 2) * 3, k)]; };
      return rows(home, (t) => { const [x, z] = home(t), [X, Z] = along(t); return Math.atan2(-(Z - z), X - x); }); });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], every = (n, name, at) => G.CREW.forEach((_, i) => hurt.push([at, i, n, spell(name), 0, 0]));
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    for (const t of [30.3, 74, 117.7]) { casts.push([t, 'start', MISTS, 0, null], [t + 3, 'done', MISTS, 0, null]); for (let s = 6; s < 21; s += 3) every(305, AGONY, t + s); }
    for (const t of [35.2, 70.4, 106.8, 142]) { casts.push([t, 'done', BLOW, 0, 0]); hurt.push([t, 0, 2450, spell(BLOW), 0, 0]); } casts.sort((a, b) => a[0] - b[0]);
    for (const t of [17, 34, 51, 69.1, 86.1, 105.6, 126.2, 143.3]) every(1000, WAIL, t);
    for (let t = 2; t < LEN; t += 2.9) hurt.push([t, 0, 1250, 0, 0, 0]); for (let t = 10; t < LEN; t += 4.2) hurt.push([t, 1, 1150, 0, 0, 1]); hurt.sort((a, b) => a[0] - b[0]);
    const beside = (t) => { const [x, z] = along(t), k = R.ease((t - 8) / 4); return [R.lerp(x - 22, x - 6.5, k), R.lerp(z - 16, z - 5.5, k)]; };
    return { id: 'gloomlurker', name: 'Old Gloomlurker', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Old Gloomlurker', npc: 250070, max: 1428900, from: 0, to: LEN, died: true, at: rows(along, () => 1.1) }, { name: KIN, npc: 265113, max: 1203540, from: 8, to: LEN, died: false, at: rows(beside, () => .6, 7) }],
      raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras: [] };
  },

  lap: (P, end) => ({ from: Math.max(5, end - 2 * ROUND), gap: 0 }), // two rounds: he stands about where he stood then
  prepare({ P, D, plan, me, LEN, MORE, from, laps, again, wrong, name, done, start }) {
    const n = P.raid.length, max = Math.round(HEALTH * Math.max(.5, Math.min(1, n / 20))), kin = P.units.map((u, i) => i).filter((i) => i && P.units[i].name === KIN).slice(0, 2), old = P.units.filter((u) => u.name === HORROR), index = new Map(kin.map((i, k) => [i, k + 1])), first = kin.length + 1;
    D.units = [{ ...P.units[0], to: LEN + MORE, died: false, at: again(P.units[0].at, true) }, ...kin.map((i) => ({ ...P.units[i], to: LEN + MORE, died: false, at: again(P.units[i].at, true) })), ...Array.from({ length: 3 }, () => ({ name: HORROR, max, live: true }))]; D.auras = [];
    const pools = plan.pool.slice(), horrors = (h) => h[7] > 0 && (P.units[h[7]] || {}).name === HORROR; plan.loose = !plan.hits.some(horrors); plan.pool = D.units.map((u, i) => (i ? u.max : pools[0]));
    const at = [0, ...laps], near = (t, u) => at.some((s) => Math.abs(u.from + s - t) < 1.5);
    plan.mists = done(MISTS).map((t) => { const u = old.find((u) => near(t, u)), r = u && u.at[0]; return { t, s: start(MISTS, t), spot: r ? { x: r[1] - P.c[0], z: P.c[1] - r[2] } : null, crew: u ? [...new Set(P.hits.filter((h) => h[7] === P.units.indexOf(u) && h[1] !== me).map((h) => h[1]))] : [] }; });
    if (plan.loose) plan.pool[0] = Math.max(1e5, plan.pool[0] - plan.mists.filter((q) => q.t < LEN).length * max); // nobody hit a Horror in it, so that was all on him
    plan.blows = done(BLOW).map((t) => ({ t })); plan.wails = wrong.filter((h) => name(h) === WAIL).map((h) => h[0]).sort((a, b) => a - b).filter((t, i, l) => !i || t - l[i - 1] > .8).map((t) => ({ t })).filter((q, i, l) => !i || q.t - l[i - 1].t > 5);
    plan.hits = plan.hits.map((h) => { const q = h.slice(); q[7] = horrors(h) ? first : index.get(h[7]) || 0; return q; });
    return /^(Gruesome Wail|Mournful Blow|Beseech the Mists|Writhing Agony|Renewing Fog|Summon .*)$/;
  },

  sim(g, { wound, wrong, thrown, living, pos, tell, any, flawless, random }) {
    const R = REPLAY, { F, plan, me } = g, { units, raid } = F, boss = units[0], horrors = units.filter((u) => u.live), kin = units.filter((u) => u.name === KIN), led = G.spec.role === 'tank', away = random || led || plan.loose; // away: the log doesn't say where the Horrors come up and who goes for them
    if (g.how.tanks === 1) kin.slice(1).forEach((u) => { u.hide = true; });
    const up = () => horrors.filter((u) => g.up(u)), dps = (i) => /melee|ranged/.test(raid[i].role), tanks = () => living().filter((i) => raid[i].role === 'tank'), resist = () => .86 + Math.random() * .14, skin = (i) => SKIN[raid[i].body] || 1;
    const threat = g.threat = G.threat(g, { wound, wrong, living, pos, tell, flawless, keep, busy, main: () => tanks()[0] ?? -1 });
    const reset = () => { Object.assign(g, { mists: plan.mists.map((q) => ({ ...q })), wails: plan.wails.map((q) => ({ ...q })), blows: plan.blows.map((q) => ({ ...q })), pulses: [], loose: null, healed: 0 }); for (const u of horrors) { u.found = 0; u.crew = []; u.mend = -9; u.next = 1e9; } threat.reset(); };
    // Real harm to a teammate if a healer plays, else what shows on their bar
    const struck = (i, n, by, big) => { if (i === me) return wound(n, by, big); const m = g.mates[i]; if (m.dead) return; if (g.H) return g.H.hurt(i, n, by); if (big) tell({ mate: i, n: Math.round(n), name: by }); if (raid[i].role !== 'tank') m.hurt = Math.min(flawless ? .6 : random ? .97 : .4, m.hurt + n / raid[i].max); };

    // ---- the Horrors ----
    // Somewhere out of sight. The tank drags him off soon after, so with the log's way it is a place he is far from by then; a player who tanks has to see to that alone.
    const lie = (t) => { const b = g.boss, path = led ? [] : [8, 11, 14, 17, 20].map((s) => F.at(boss.g, t + s)); let best = null, top = -1e9;
      for (let k = 0; k < 60; k++) { const a = Math.random() * TAU, r = 21 + Math.random() * 28, x = b.x + Math.cos(a) * r, z = b.z + Math.sin(a) * r, [X, Z] = keep(x, z, 8); if (Math.hypot(X - x, Z - z) > .1) continue; const hid = Math.min(0, dist(g.P, { x, z }) - SEE - 2), score = Math.min(0, ...path.map((p) => dist(p, { x, z }) - NEAR - 3)) + hid; if (score > top) { top = score; best = { x, z }; } if (score === 0) break; }
      if (!best) { const [x, z] = keep(b.x * -.5, b.z * -.5, 8); best = { x, z }; } return best; };
    const rise = (q, t) => {
      const u = horrors.find((w) => !g.up(w) && (w.from > 1e8 || t > w.dies + 1.8)); if (!u) return; const p = !away && q.spot || lie(t); g.spawn(u, { x: p.x, z: p.z, f: Math.atan2(-(g.boss.z - p.z), g.boss.x - p.x) });
      Object.assign(u, { found: 0, mine: false, mend: -9, healAt: t + 1, next: t + 3, late: t + (flawless ? 3.5 : 5 + Math.random() * 1.5), crew: away ? living().filter((i) => i !== me && dps(i)).filter((_, k) => k % 2 === 0) : q.crew, gone: { x: p.x, z: p.z } }); u.acts.push({ act: 'agony', t, to: t + 400 });
      if (!g.P.dead) { g.asked(HORROR, { to: t + 12, one: true, by: [], ok: () => (u.mine ? true : null) }); if (led) g.asked(MEND, { to: t + 11, one: true, by: [], ok: () => (!g.up(u) ? null : dist(g.boss, u.spot) > NEAR) }); }
      if (away) u.crew.forEach((i, k) => { const m = g.mates[i], a = Math.atan2(m.z - p.z, m.x - p.x) + (k - u.crew.length / 2) * .35, r = m.melee ? 4 : 15, [x, z] = keep(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, 2); m.lure = { q: { x, z, shut: false }, to: t + 60, v: 7.5 }; u.posts = u.posts || []; u.posts.push(m.lure.q); });
    };
    const found = (u, t, i) => { u.found = t; u.by = i; u.mine = i === me; tell(i === me ? { me: true, word: 'You found it', name: HORROR, big: true } : { mate: i, word: 'Here!', name: HORROR }); };
    function hunt(t) {
      for (const q of g.mists) { if (!q.set && t >= q.s) { q.set = true; boss.acts.push({ act: 'mists', t: q.s, to: q.t }); } if (!q.hit && t >= q.t) { q.hit = true; q.x = g.boss.x; q.z = g.boss.z; rise(q, t); } }
      for (const u of up()) {
        const p = u.spot; if (!u.found) { if (!g.P.dead && dist(g.P, p) < SEE - 1.5) found(u, t, me); else if (t > u.late) { const i = living().find((i) => i !== me && dist(pos(i), p) < 17); if (i !== undefined) found(u, t, i); else if (t > u.late + 9) found(u, t, u.crew.find((i) => !g.mates[i].dead) ?? me); } }
        if (dist(g.boss, p) < NEAR) { u.mend = t; if (t >= u.healAt) { u.healAt = t + 1; const n = Math.min(g.dealt[u.i], plan.pool[u.i] * .1); if (n > 1) { g.dealt[u.i] -= n; g.healed += n; tell({ u: u.i, n: Math.round(n), name: MEND, heal: true }); } } } else u.healAt = Math.max(u.healAt, t + 1);
        if (t >= u.next) { u.next += 3; g.pulses.push({ t, x: p.x, z: p.z }); for (const i of living()) struck(i, 328 * resist(), AGONY); }
      }
      while (g.pulses.length && t > g.pulses[0].t + 1) g.pulses.shift();
    }
    const free = (u) => { for (const q of u.posts || []) q.shut = true; u.posts = null; };

    // ---- what he does himself ----
    function busy(t) { return (g.mists || []).some((q) => t >= q.s && t < q.t + .2); }
    function shout(t) {
      for (const q of g.wails) { if (!q.set && t >= q.t - .5) { q.set = true; boss.acts.push({ act: 'wail', t: q.t }); } if (!q.hit && t >= q.t) { q.hit = true; q.x = g.boss.x; q.z = g.boss.z; g.shake = { at: g.now, k: .6 }; q.who = living().filter((i) => dist(pos(i), g.boss) < LOUD); for (const i of q.who) struck(i, (i === me && g.tank ? 1030 : 1030 * skin(i)) * (.96 + Math.random() * .08), WAIL, true); } }
      for (const q of g.blows) {
        if (!q.set && t >= q.t - .6) { q.set = true; boss.acts.push({ act: 'blow', t: q.t }); } if (q.hit || t < q.t) continue; const w = g.holder(0); if (w === undefined || w < 0 || dist(pos(w), g.boss) > 11) { q.hit = true; continue; }
        q.hit = true; q.at = { x: pos(w).x, z: pos(w).z }; g.shake = { at: g.now, k: .6 };
        if (w === me && g.tank) { if (g.tank.hit(0, 6475, BLOW) && !g.P.dead) { thrown(g.boss, 45, 1.5); g.tank.lose(0); } }
        else if (w !== me) { const m = g.mates[w]; if (Math.random() < .25) { tell({ mate: w, word: 'Parry', name: BLOW }); continue; } struck(w, 2450, BLOW, true); if (away && !led) { const d = dist(m, g.boss) || 1; m.fly = { t, x: (m.x - g.boss.x) / d * 17, z: (m.z - g.boss.z) / d * 17 }; } if (g.tank) g.tank.lose(0); else if (Math.random() < .5) threat.lose(w, { room: 35 }); }
      }
    }
    // Without a tank he goes for whoever is closest.
    function rage(t) {
      const dt = g.dt || 0; if (tanks().length) { g.loose = null; return; } const l = living().filter((i) => i !== me || !g.P.stealth); if (!l.length) return; const b = g.loose || (g.loose = { x: g.boss.x, z: g.boss.z, f: g.boss.f, d: 0, v: 0, next: t + 1 }), who = l.reduce((m, i) => (dist(pos(i), b) < dist(pos(m), b) ? i : m)), p = pos(who), d = dist(p, b); b.v = 0; if (busy(t)) return;
      if (d > 5) { const k = Math.min(1, 8 * dt / d); [b.x, b.z] = keep(b.x + (p.x - b.x) * k, b.z + (p.z - b.z) * k, 1); b.v = 8; b.d += 8 * dt; } b.f = R.turn(b.f, Math.atan2(-(p.z - b.z), p.x - b.x), Math.min(1, dt * 8));
      if (d < 8 && t >= b.next) { b.next = t + 2.4; boss.acts.push({ act: Math.random() < .5 ? 'swipeL' : 'swipeR', t }); const n = 2500 * (.9 + Math.random() * .2); if (who === me) wound(n, 'Melee', true); else if (g.H) g.H.hurt(who, n, 'Melee'); else { const m = g.mates[who]; tell({ mate: who, n: Math.round(n), name: 'Melee', big: true }); m.hurt += .4; if (m.hurt >= 1) m.dead = { t, kept: true }; } }
    }
    const where = (t, p) => { if (g.tank) return p; const l = g.loose; if (l) return Object.assign(p, { x: l.x, z: l.z, f: l.f, v: l.v, d: l.d }); if (away && t > 0) { const i = g.tanks()[0]; if (i !== undefined && !busy(t) && dist(pos(i), p) > 1) { const a = Math.atan2(-(pos(i).z - p.z), pos(i).x - p.x); p.f = g.boss ? R.turn(g.boss.f, a, Math.min(1, (g.dt || 0) * 5)) : a; } } return threat.lead(t, p); };
    function tick(t) { if (t < 0) return; hunt(t); shout(t); threat.tick(t); rage(t); }

    // ---- whom the raid hits ----
    // Those who went for the Horror, once it is found. The others stay on him, and come to help if it takes long.
    function aims(i, w, t) {
      if (w.name === KIN) return g.up(w) ? w.i : 0; if (!dps(i)) return 0; for (const u of up()) { if (!u.found || t < u.found + .6) continue; if (u.crew.includes(i) ? dist(pos(i), u.spot) < (g.mates[i].melee ? 9 : 36) : t > u.from + 20 && i % 2) return u.i; } return 0;
    }
    // Nobody sees further than the mist lets them: no target, no cast past it, and the key for the next target leaves it out.
    const lost = (u) => !!u && g.over !== 'won' && dist(g.state(u, g.t), g.P) > SEE + (u.i ? 0 : 3), why = g.why, look = g.look, foes = g.foes; g.why = (a, on) => why(a, on) || (a.foe && lost(units[g.P.foe]) ? "You can't see your target" : ''); g.look = (a) => look(a) || (a.foe && lost(units[g.P.foe]) ? 'far' : ''); g.foes = () => foes().filter((u) => !lost(u));
    function keep(x, z, m) {
      for (const [a, b, r] of SOLID) { const d = Math.hypot(x - a, z - b), w = r + .7; if (d < w) { x = a + (x - a) * w / (d || 1); z = b + (z - b) * w / (d || 1); } }
      const d = Math.hypot(x, z), max = pond(x, z) - 2 - m; return d > max ? [x * max / d, z * max / d] : [x, z];
    }
    return { reset, where, tick, keep, aims, fell: free, dangers: () => threat.chase(), drag: () => null, away: () => false, up: () => true, minor: () => false, takes: () => 1, size: (u) => (u.i ? 5.5 : 7), lit: () => new Set(threat.who >= 0 ? [threat.who] : []), ill: () => [],
      won: () => { for (const u of horrors) free(u); }, edge: (x, z) => { const d = Math.hypot(x, z); return d > pond(x, z) - 8 ? [x / d, z / d] : null; },
      casts: () => g.mists.filter((q) => q.set).map((q) => ({ name: MISTS, from: q.s, to: q.t })) };
  },

  // His mists, wails and blows, the Horrors' pain and what mends them, drawn as in the replay. Where a Horror was found is marked on the screen: pings go through the mist.
  view(g, { scene, marks, glow, dust, units }) {
    const { cl, ease, lerp, hash, env } = REPLAY, horrors = units.filter((u) => u.live), v = new THREE.Vector3(); let cam = null;
    const old = document.getElementById('ping'), box = document.createElement('div'); if (old) old.remove(); box.id = 'ping'; box.innerHTML = '<svg viewBox="0 0 40 40" width="40" height="40"><path d="M20 3 37 20 20 37 3 20Z" fill="#e0452f" stroke="#04070d" stroke-width="3"/><path d="M20 11v11M20 26v4" stroke="#fff" stroke-width="4"/></svg><b></b>'; document.getElementById('hud').before(box);
    box.style.cssText = 'position:absolute;left:0;top:0;width:40px;text-align:center;pointer-events:none;visibility:hidden;color:#fff;font-family:Philosopher,Georgia,serif;will-change:transform'; const far = box.lastChild; far.style.cssText = 'display:block;margin:-4px -20px 0;font-size:20px;-webkit-text-stroke:4px #04070d;paint-order:stroke fill';
    const was = scene.onBeforeRender; scene.onBeforeRender = (...a) => { cam = a[2]; was.apply(scene, a); };
    const ping = (t) => {
      const u = horrors.filter((u) => u.found && g.up(u))[0], d = u && dist(u.spot, g.P), on = !!u && d > SEE - 5 && !!cam && !g.over; box.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      v.set(u.spot.x, 9.5, u.spot.z).applyMatrix4(cam.matrixWorldInverse); const back = v.z > -.5; if (back) v.z = -.5; v.applyMatrix4(cam.projectionMatrix); let x = (v.x + 1) / 2, y = (1 - v.y) / 2; if (back) { x = v.x > 0 ? 1 : 0; y = .5; }
      x = cl(x, .04, .96) * innerWidth; y = cl(y, .16, .6) * innerHeight; box.style.transform = `translate(${(x - 20).toFixed(1)}px,${(y - 40 + Math.sin(t * 5) * 3).toFixed(1)}px)`; const s = `${Math.round(d)} yd`; if (far.textContent !== s) far.textContent = s;
    };
    function draw(t, ctx) {
      const b = ctx.u[0], fx = Math.cos(b.f), fz = -Math.sin(b.f); ping(t);
      for (const q of g.mists) { const k = env(t, q.s, q.s + .6, q.t, q.t + 1.6); if (k < .01) continue; marks.put(b.x, b.z, 9, 3, '#a9d9cf', .7 * k); for (let i = 0; i < 160; i++) { const w = (t * (.3 + hash(i) * .25) + hash(i + .3)) % 1, r = 34 * (1 - w) + 2, a = hash(i + .6) * TAU + w * 1.6; dust.put(b.x + Math.cos(a) * r, 2.4 + w * w * 7, b.z + Math.sin(a) * r, 2.6 + (1 - w) * 2, '#dceaea', .2 * k * Math.min(1, w * 5) * (1 - w * .5)); } for (const s of [1, -1]) glow.put(b.x + fx + fz * s * 5, 13, b.z + fz - fx * s * 5, 3.2 + Math.sin(t * 8) * .4, '#9ff0d8', .8 * k); }
      for (const q of g.wails) { const s = t - q.t; if (s < -.3 || s > 1.5) continue; const o = q.hit ? q : b, hy = 9.2; if (s < 0) { glow.put(o.x + fx * 2, hy, o.z + fz * 2, 5 * (1 + s / .3), '#c9a6ff', .8); continue; } const k = 1 - s / 1.5;
        for (let i = 0; i < 5; i++) { const u = s * 1.5 - i * .13; if (u > 0 && u < 1) marks.put(o.x, o.z, LOUD * u + 1, 1, i % 2 ? '#d7c2ff' : '#9f7be0', (1 - u) * 1.1, .3 + u * .5); } marks.put(o.x, o.z, LOUD, 4, '#cdb2ff', 1.1 * k, ease(s * 1.1));
        for (let i = 0; i < 180; i++) { const a = hash(i) * TAU, r = 2 + (16 + hash(i + .3) * 18) * s; if (r < 31) glow.put(o.x + Math.cos(a) * r, lerp(hy, 2, cl(r / 22)) + Math.sin(r * 1.1 - t * 22) * 1.1, o.z + Math.sin(a) * r, .9, i % 2 ? '#c9a6ff' : '#f0e6ff', .85 * k); }
        for (const i of q.who || []) { const p = ctx.p[i], w = s - Math.hypot(p.x - o.x, p.z - o.z) / 45; if (w > 0 && w < .6) glow.put(p.x, 3, p.z, 4.5 * (1 - w), '#b58cf0', .7 * (1 - w / .6)); } }
      for (const q of g.blows) { const s = t - q.t, p = q.at; if (!p || s < 0 || s > 1.3) continue; const k = 1 - s / 1.3; marks.put(p.x, p.z, 7, 4, '#ffb27a', 1.2 * k, ease(s * 2)); glow.put(p.x, 1.5, p.z, 8 * k, '#ff8a4a', .8 * k); for (let i = 0; i < 60; i++) { const a = hash(i + q.t) * TAU, w = 3 + hash(i + .3) * 8; dust.put(p.x + Math.cos(a) * w * s, Math.max(.1, .3 + (3 + hash(i + .5) * 8) * s - 9 * s * s), p.z + Math.sin(a) * w * s, .5 + hash(i) * .8, i % 2 ? '#24484b' : '#6d7f66', .9 * k); } }
      for (const u of horrors) {
        if (!u.spot || t < u.from - .1 || t > u.dies + .8) continue; const p = u.spot, k = env(t, u.from - .4, u.from + .8, u.dies, u.dies + .7), e = t - u.from; if (k < .01) continue;
        marks.put(p.x, p.z, 9, 3, '#ff3a2a', (.4 + .15 * Math.sin(t * 5)) * k); for (let i = 0; i < 46; i++) { const a = i * 2.4 + t * .7, r = 2.5 + (i % 6) * .95; dust.put(p.x + Math.cos(a) * r, .8 + hash(i) * 3.6, p.z + Math.sin(a) * r, 3.4, i % 4 ? '#c3d2d0' : '#c06a58', .13 * k); if (i < 30) { const w = (t * .9 + hash(i)) % 1; glow.put(p.x + Math.cos(a) * (3.4 - w * 2.4), .5 + w * 7, p.z + Math.sin(a) * (3.4 - w * 2.4), .7, '#ff5a3a', .8 * k * (1 - w)); } }
        if (e > 0 && e < 1.6) { marks.put(p.x, p.z, 12, 4, '#dceaea', 1.1 * (1 - e / 1.6), ease(e)); for (let i = 0; i < 40; i++) { const a = hash(i) * TAU, r = 2 + 9 * ease(e); dust.put(p.x + Math.cos(a) * r, 1 + hash(i + .3) * 5, p.z + Math.sin(a) * r, 4, '#dceaea', .4 * (1 - e / 1.6)); } }
        // the pain on its way to everybody: seen coming out of the mist, it tells where the Horror is
        const s = t - u.next; if (g.up(u) && s > -.9) ctx.p.forEach((w, n) => { if (n !== g.me && g.mates[n].dead) return; for (let i = 0; i < 14; i++) { const q = cl((s + .9) / .9) - i * .024; if (q > 0 && q < 1) glow.put(lerp(p.x, w.x, q) + Math.sin(q * 19 + n) * .7, lerp(5.5, 2.4, q) + Math.sin(q * PI) * 3, lerp(p.z, w.z, q) + Math.cos(q * 17 + n) * .7, (n === g.me ? 1.7 : 1.1) - i * .07, i < 3 ? '#ffd0b0' : '#ff4a38', .9 - i * .055); } });
        const m = cl((t - u.mend) * -2 + 1) * k; if (m > .01) { marks.put(p.x, p.z, 6.5, 1, '#8ff0b4', .9 * m, .3); marks.put(p.x, p.z, 6.5, 3, '#8ff0b4', .5 * m); for (let i = 0; i < 90; i++) { const q = (t * .55 + i / 90) % 1, w = Math.sin(q * 12 + t * 2 + i) * .9; glow.put(lerp(b.x, p.x, q) + w, lerp(6, 4, q) + Math.sin(q * PI) * 5 + w, lerp(b.z, p.z, q) + w, 1, i % 3 ? '#8ff0b4' : '#eafff0', .55 * m); } for (let i = 0; i < 24; i++) { const w = (t * .8 + hash(i)) % 1, a = hash(i + .5) * TAU; glow.put(p.x + Math.cos(a) * 3, w * 7, p.z + Math.sin(a) * 3, .8, '#b7ffd0', m * (1 - w)); } }
      }
      for (const q of g.pulses) { const s = t - q.t; if (s < .7) { marks.put(q.x, q.z, 15, 4, '#ff6a50', .8 * (1 - s / .7), ease(s * 1.3)); ctx.p.forEach((w, n) => { if (n === g.me || !g.mates[n].dead) glow.put(w.x, 2.6, w.z, 3.2 * (1 - s / .7), '#ff4a38', .7 * (1 - s / .7)); }); } }
    }
    // How far behind the player the camera can go before the hollow's wall or a mound is in the way
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x, z) > pond(x, z) + 6 || SOLID.some(([a, b, r]) => r > 2 && Math.hypot(x - a, z - b) < r + .6)) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
})(globalThis.GAME = globalThis.GAME || {});
