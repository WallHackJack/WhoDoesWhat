// Elder Tangleclaw: everything only he does (what a boss's file has to have is said in sonya.js). Whom the log's raiders hit and when he casts come from the pull; his totems, the rocks and the bubbles are the game's own (g.spawn in sim.js).
// Out of one night's kill of 2:32 (Dec 30), before a raider's resistances:
//   He has 514,404 health. Two totems at 0:14 and at 0:58, all four at once at 30%, and none after that. Each always comes up 8 yards from him on its own side. They have 19,643 health, Wind 24,444; no bleed, poison or curse holds on one.
//   Chain Lightning: 3 seconds of casting every 12 to 16, 1,940 to one raider and to whoever is within 5 yards of the last one hit, on and on.
//   Earth: 4 seconds later four Raging Rumblers (8,730 health), then one every 5 seconds. Each hits for about 370 every 1.8 seconds, and all fall apart when it dies.
//   Water: a raider goes into a bubble after 4 seconds and then every 12. 515 every 1.5 seconds, nothing they can do, until the raid has broken it (3,492 health). Bubbles outlive their totem.
//   Fire: a Flame Nova on everybody, wherever they stand, after 6.6 seconds and then every 3: 515, and 103 more each time. Wind: he swings faster with every blow, 18 times over after 35 seconds, and the tank lived.
// Guesses: whom a Rumbler goes for and how fast it runs (6 yards a second), the pairs of totems in a fight longer than the log, that a tank falls when Wind stands for some 50 seconds, and that he then runs down whoever is closest.
// Before the nerfs (Dec 10, 15 and 16): THEN, out of five pulls on opening night, Dec 9, none of them won. 714,450 health, every totem 30,555, a bubble 5,456. Chain Lightning 2,420, a bubble 687 every 1.5 seconds, Flame Nova 578 and 116 more each time, his blows two thirds harder and a Rumbler's a third. His times were as now.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3486, JUMP = 5, LOW = .3, EVERY = 44.2, ROCKS = 16, YOU = .3; // YOU: how often a rock goes for the player first
const HUE = { Wind: '#c07bff', Water: '#4db4ff', Earth: '#6fe04a', Fire: '#ff5a24' }, SIDE = { Earth: [-2.9, 7.5], Fire: [7.5, 2.8], Water: [-7.5, -2.8], Wind: [2.8, -7.5] }, FIRST = ['Fire', 'Wind', 'Water', 'Earth'], PAIRS = [['Earth', 'Water'], ['Water', 'Wind'], ['Earth', 'Wind']];
// What stands in the den: x, z, radius. As in replay/fights/tangleclaw/fight.js (the hut, the tent, carved totems, rocks, stakes, baskets, torches), given in the log's own x and y.
const SOLID = [[425.5, -54, 6], [362, 39.5, 5.6], [436.2, -30.2, 1.6], [434.8, -35, 2], [406.6, -56, 1.9], [449.6, -22.2, 5], [446.5, -29, 3.4], [449, -14, 3.2], [414.5, 22.8, 4], [419.5, 21, 3], [362, -15.5, 5.6], [364.5, -21.6, 3.2], [375.6, -46, 2.4], [400.4, 34.8, 3], [364.6, 25, 2.4], [367, 7, 2.6], [381.4, 38.6, 1.6], [371.4, 3.2, 1.6], [410, 17.3, .4], [375.3, -39.3, .4], [376.5, 40.7, .4]].map(([x, y, r]) => [x - 401, -30.5 - y, r]);
const NOW = { max: 514404, adds: 8e4, totem: 19643, wind: 24444, skin: 3492, bolt: 1940, nova: [515, 103], drown: 515, rock: [345, 370], claw: 2400 }, THEN = { max: 714450, adds: 1.2e5, totem: 30555, wind: 30555, skin: 5456, bolt: 2420, nova: [578, 116], drown: 687, rock: [455, 490], claw: 3960 }, nums = () => (G.boss && G.boss.early ? THEN : NOW);
const whole = (P) => (nums() === THEN ? THEN.max : P.units[0].max);
const den = (x, z) => REPLAY.edge(Math.atan2(-z, x)), kindOf = (u) => u.name.split(' ')[0];

(G.BOSSES = G.BOSSES || {}).tangleclaw = {
  tank: { blows: { 'Elder Tangleclaw': { every: 1.45, n: 2900 }, 'Raging Rumbler': { every: 1.8, n: 345, own: true } }, magic: /Chain Lightning|Flame Nova|Crushing/ },
  enc: ENC, id: 'tangleclaw', name: 'Elder Tangleclaw', raid: 'Barrow Deeps', files: [], reach: 6.5, dist: 20, from: { 'Raging Rumbler': 'Raging Rumbler', 'Flame Nova': 'Fire Totem', 'Crushing Waters': 'Water Totem' },
  colors: { 'Chain Lightning': '#6fd0ff', 'Totemic Resurgence': '#ffb347' },
  art: { 'Chain Lightning': 10605, 'Flame Nova': 1298920, 'Crushing Waters': 1301177, 'Raging Rumbler': 1299020 },
  live: /^(Chain Lightning|Flame Nova|Crushing Waters)$/, // for healers: aimed by the game itself (healing.js)
  ground: () => 0,

  // A pull nobody ever did, for a browser without one: his own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 152, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const bossAt = (t) => { const k = R.ease((t - 98) / 8); return [R.lerp(10.5, 12.4, k), R.lerp(5, 11, k)]; }, rows = (at, f = () => 0) => { const o = []; for (let t = -1; t <= LEN; t += .5) o.push([t, ...put(...at(t)), f(t), 1]); return o; };
    const far = [[-9, 9], [0, -9], [13, -17], [25, -7], [-8, -2], [27, 12]];
    const raid = G.crew((i, role) => { const home = (t) => { const [x, z] = bossAt(t), a = role === 'tank' ? .9 + i * .8 : -1.9 - (i - 2) * 1.05, r = 4.6, run = R.cl((3 - t) / 4), p = role === 'tank' || role === 'melee' ? [x + Math.cos(a) * r, z - Math.sin(a) * r] : far[i - 5 < 0 ? 0 : i - 5]; return [R.lerp(p[0], 6 + (i % 4) * 2.4, run), R.lerp(p[1], -24 - (i >> 2) * 3, run)]; };
      return rows(home, (t) => { const [x, z] = home(t), [X, Z] = bossAt(t); return Math.atan2(-(Z - z), X - x); }); });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    [5.7, 19.4, 31.6, 46.2, 60.7, 75.3, 87.4, 103.1, 115.3, 129.8, 145.6].forEach((t, i) => casts.push([t, 'start', 'Chain Lightning', 0, null], [t + 3, 'done', 'Chain Lightning', 0, 2 + (i * 3 + 1) % 8]));
    for (const t of [14.2, 58.4]) casts.push([t, 'done', 'Summon Totem', 0, null]); casts.sort((a, b) => a[0] - b[0]); for (let t = 2; t < LEN; t += 1.7) hurt.push([t, 0, 800, 0, 0, 0]);
    return { id: 'tangleclaw', name: 'Elder Tangleclaw', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Elder Tangleclaw', max: NOW.max, from: 0, to: LEN, died: true, at: rows(bossAt, () => 5.15) }], raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras: [] };
  },

  lap: (P, end) => ({ from: Math.max(5, end - 29), gap: 0 }), // he hardly moves: a slow kill has his last half minute again
  health: (P) => (P.units[0].max > 1e5 ? whole(P) + nums().adds : 0), // his own, and about what the raid does to his totems and rocks (a guess)
  prepare({ P, D, plan, me, LEN, MORE, again, all, done, start }) {
    const N = nums();
    const add = (name, max, n) => Array.from({ length: n }, () => ({ name, max, live: true }));
    D.units = [{ ...P.units[0], to: LEN + MORE, died: false, at: again(P.units[0].at, true) }, ...['Earth', 'Fire', 'Water', 'Wind'].flatMap((k) => add(k + ' Totem', k === 'Wind' ? N.wind : N.totem, 2)), ...add('Raging Rumbler', 8730, ROCKS), ...add('Crushing Waters', N.skin, 4)]; D.auras = [];
    const mine = P.units.map((u, i) => (i ? Math.max(0, D.units.findIndex((q) => q.name === u.name)) : 0)); plan.hits = plan.hits.map((h) => { const q = h.slice(); q[7] = mine[h[7]] || 0; return q; });
    plan.loose = !plan.hits.some((h) => h[7]); if (P.units[0].max > 1e5) plan.pool[0] = whole(P); G.sorer(plan, P, { Melee: 1.6 });
    plan.chains = all.filter((c) => c[2] === 'Chain Lightning' && c[1] === 'done' && !c[3]).map((c) => ({ t: c[0], s: start('Chain Lightning', c[0]), who: c[4] ?? -1 }));
    const came = P.units.filter((u) => / Totem$/.test(u.name) && HUE[kindOf(u)]); plan.summons = P.casts.filter((c) => c[2] === 'Summon Totem' && c[1] === 'done').map(([t], i) => { const l = [...new Set(came.filter((u) => Math.abs(u.from - t) < 3).map(kindOf))]; return { t, kinds: l.length === 2 ? l : PAIRS[i % 3] }; });
    plan.bubbles = P.auras.filter((a) => a[1] === 'Crushing Waters' && a[0] >= 0).map((a) => [a[2], a[0]]);
    return /^(Chain Lightning|Summon .*|Totemic Resurgence|Furious Assault|Call of the Earth|Kindling Flame|Flame Nova|Crushing Waters)$/;
  },

  sim(g, { wound, living, pos, tell, any }) {
    const R = REPLAY, { cl } = R, N = nums(), nova = (n) => N.nova[0] + N.nova[1] * n, { F, plan, me } = g, { units, raid } = F, boss = units[0], dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .74 + Math.random() * .26;
    const totems = units.filter((u) => u.live && / Totem$/.test(u.name)), rocks = units.filter((u) => u.name === 'Raging Rumbler'), bubbles = units.filter((u) => u.name === 'Crushing Waters'), up = (l) => l.filter((u) => g.up(u)), tanks = () => living().filter((i) => raid[i].role === 'tank' && (i !== me || !!g.tank));
    const reset = () => { g.chains = plan.chains.map((q) => ({ ...q })); g.novas = []; g.gales = 0; g.loose = null; g.call = null; g.called = []; g.nth = 0; g.risen = false; g.nextCall = plan.summons[0] ? plan.summons[0].t : 14.2; for (const u of units) u.inside = u.who = undefined; free(me); };
    const free = (i) => { if (i === me) { delete g.P.held; delete g.P.ills['Crushing Waters']; } else if (g.mates[i]) g.mates[i].root = -99; };
    // Harm that comes to a teammate because something was left standing too long: that one is real, whatever the log says.
    const worn = (i, share, by = 'Melee', n = share * raid[i].max) => { const m = g.mates[i]; if (m.dead) return; if (g.H) return g.H.hurt(i, n, by); /* a healer plays: real health (healing.js) */ m.hurt += share; if (m.hurt >= 1) m.dead = { t: g.t, kept: true }; };
    const struck = (i, n, by) => { if (i === me) return wound(n * soak(), by, true); const m = g.mates[i], k = n * soak(); if (m.dead) return; if (g.H) return g.H.hurt(i, k, by); tell({ mate: i, n: Math.round(k), name: by, big: true }); if (g.random) m.hurt = Math.min(g.flawless ? .6 : .97, m.hurt + k / raid[i].max); };

    // ---- totems ----
    function summon(kinds, t) {
      const b = g.boss; for (const k of kinds) { const l = totems.filter((u) => kindOf(u) === k), u = l.find((q) => !g.up(q) && t > q.dies + 2 || q.from > 1e8) || l.sort((a, b) => a.from - b.from)[0]; if (g.up(u)) g.slay(u); const [x, z] = keep(b.x + SIDE[k][0], b.z + SIDE[k][1], 1); g.spawn(u, { x, z, f: Math.atan2(-(b.z - z), b.x - x) }); u.next = t + (k === 'Fire' ? 6.6 : 4); u.n = 0; }
      g.called.push({ t, x: b.x, z: b.z, kinds }); g.shake = { at: g.now, k: kinds.length > 2 ? .9 : .5 };
    }
    function calls(t) {
      if (!g.risen && t > 5 && g.life(boss) <= LOW && !g.call) { g.risen = true; g.call = { t: t + 1, kinds: FIRST, name: 'Totemic Resurgence' }; }
      if (!g.risen && !g.call && t >= g.nextCall - 1 && (plan.summons[g.nth] || g.life(boss) > LOW + .1)) { const q = plan.summons[g.nth]; g.call = { t: Math.max(t + .8, g.nextCall), kinds: q ? q.kinds : PAIRS[g.nth % 3] }; g.nth++; g.nextCall = plan.summons[g.nth] ? Math.max(plan.summons[g.nth].t, g.call.t + 20) : g.call.t + EVERY; }
      const c = g.call; if (c && !c.shown) { c.shown = true; boss.acts.push({ act: 'summon', t: c.t }); } if (c && t >= c.t) { g.call = null; summon(c.kinds, t); }
      for (const u of up(totems)) {
        const k = kindOf(u); if (k === 'Wind') { u.n = Math.max(0, Math.floor((t - u.from - 4) / 1.6)); continue; } if (t < u.next) continue; const n = u.n++;
        if (k === 'Fire') { u.next += 3; u.acts.push({ act: 'pulse', t }); g.novas.push({ t, x: u.spot.x, z: u.spot.z, n }); for (const i of living()) if (i === me) wound(nova(n) * soak(), 'Flame Nova', n > 4); else worn(i, nova(n) * .6 / raid[i].max, 'Flame Nova', nova(n) * soak()); }
        if (k === 'Earth') { u.next += 5; for (let j = 0; j < (n ? 1 : 4); j++) rise(u, j + n); }
        if (k === 'Water') { u.next += 12.2; bubble(t); }
      }
      g.gales = up(totems).reduce((m, u) => (kindOf(u) === 'Wind' ? Math.max(m, u.n) : m), 0);
    }

    // ---- the rocks ----
    function rise(totem, j) { const u = rocks.find((q) => !g.up(q) && (q.from > 1e8 || g.t > q.dies + 1.7)); if (!u) return; const a = Math.random() * TAU + j * 1.6, r = 2.5 + Math.random() * 3, [x, z] = keep(totem.spot.x + Math.cos(a) * r, totem.spot.z + Math.sin(a) * r, 1), l = g.targets(), t = tanks(); g.spawn(u, { x, z, f: a }); const luck = Math.random(); u.who = luck < YOU && l.includes(me) && !g.P.stealth ? me : luck < .7 && t.length ? any(t) : l.length ? any(l) : me; u.since = g.t; u.mad = 0; u.next = g.t + 1.6 + Math.random(); if (u.who === me && !g.tank) g.asked('Raging Rumbler', { to: g.t + 8, one: true }); }
    function roll(t) {
      const dt = g.dt || 0, l = up(rocks); l.forEach((u, n) => {
        const s = u.spot, all = living(); s.v = 0; if (!all.length || t < u.from + .9) return; if (g.wounds[u.i].stun) return; const gone = u.who === undefined || !all.includes(u.who) || u.who === me && g.P.stealth, T = tanks();
        // the tanks pick up what runs loose, but not at once; what is after the player only if it is brought to them
        if (gone || u.who !== me && raid[u.who].role !== 'tank' && T.length && t > u.since + (g.how.tanks === 1 ? 9 : 7) /* one tank alone is busy with the Elder */ || u.who === me && t > u.since + 6 && T.some((i) => dist(pos(i), u.spot) < 5)) { u.who = T.length ? any(T.length > 1 ? T.filter((i) => i !== me) : T) : any(all.filter((i) => i !== me || !g.P.stealth)) ?? all[0]; u.since = t; u.mad = 0; }
        const p = pos(u.who), a = n * 2.4, gx = p.x + Math.cos(a) * 1.7, gz = p.z + Math.sin(a) * 1.7, d = dist(p, s); if (d > 3) { const w = Math.hypot(gx - s.x, gz - s.z) || 1, k = Math.min(w, 6 * dt) / w; [s.x, s.z] = keep(s.x + (gx - s.x) * k, s.z + (gz - s.z) * k, 0); s.v = 6; s.d += 6 * dt; } s.f = R.turn(s.f, Math.atan2(-(p.z - s.z), p.x - s.x), Math.min(1, dt * 8));
        if (d < 4.5 && t >= u.next) { u.next = t + 1.8; u.acts.push({ act: 'hit', t }); if (u.acts.length > 12) u.acts.splice(1, 4); if (u.who === me) g.tank ? g.tank.hit(u.i, N.rock[0], 'Raging Rumbler') : wound(N.rock[1] * (.9 + Math.random() * .2), 'Raging Rumbler'); else if (raid[u.who].role !== 'tank' && !g.flawless) worn(u.who, .03, 'Raging Rumbler', N.rock[1]); }
      });
    }
    g.hears.push((kind, o) => { if (kind !== 'hit') return; const u = units[o.u]; if (u && u.name === 'Raging Rumbler') { u.mad = (u.mad || 0) + o.n; if (u.mad > (g.tank ? 200 : 900) && u.who !== me) { u.who = me; u.since = g.t; } } });

    // ---- the bubbles ----
    function bubble(t) {
      const u = bubbles.find((q) => !g.up(q) && (q.from > 1e8 || t > q.dies + 1)), full = up(bubbles).map((q) => q.inside), l = g.targets().filter((i) => !full.includes(i) && !(g.tank && raid[i].role === 'tank')); if (!u || !l.length) return;
      const log = g.random ? null : plan.bubbles.find((q) => Math.abs(q[0] - t) < 5), who = log && l.includes(log[1]) ? log[1] : any(l), p = pos(who); g.spawn(u, { x: p.x, z: p.z }); u.inside = who; u.next = t + 1.5;
      if (who === me) { const P = g.P; P.held = { to: t + 60, why: "You can't do that while stunned", y: 1.2 }; P.pushed = P.run = null; P.stealth = false; P.ills['Crushing Waters'] = { from: t, to: t + 60, art: 1301177, bare: true }; tell({ me: true, word: 'Held', name: 'Crushing Waters', big: true }); } else { g.mates[who].root = t + 60; tell({ mate: who, word: 'Held', name: 'Crushing Waters' }); }
    }
    function drown(t) { for (const u of up(bubbles)) { const i = u.inside; if (!living().includes(i)) { g.slay(u); free(i); continue; } const p = pos(i); u.spot.x = p.x; u.spot.z = p.z; if (t >= u.next) { u.next += 1.5; if (i === me) wound(N.drown * soak(), 'Crushing Waters'); else if (g.H || t > u.from + 9) worn(i, .08, 'Crushing Waters', N.drown * soak()); } } }

    // ---- Chain Lightning ----
    function chain(t) {
      for (const q of g.chains) {
        if (!q.set && t >= q.s) { q.set = true; const l = g.targets(JUMP + 1); if (g.random || !l.includes(q.who)) q.who = l.length ? any(l) : me; if (g.loose || g.call && g.call.t < q.t) { q.hit = q.off = true; continue; } if (q.who === me) g.asked('Chain Lightning', { to: q.t + .05, by: [], ok: () => (!q.path || q.path[0] !== me ? null : q.path.length < 2) }); /* it always hits; standing apart keeps it from the others */ boss.acts.push({ act: 'gather', t: q.s, to: q.t }, { act: 'bolt', t: q.t }); }
        if (q.set && !q.hit && t >= q.t) { q.hit = true; const l = living(); if (!l.includes(q.who)) q.who = any(g.targets()); q.path = [q.who];
          // Flawless teammates stand far enough from each other, though not from a player who comes to them.
          for (;;) { const i = q.path.at(-1), p = pos(i), next = l.filter((k) => !q.path.includes(k) && dist(pos(k), p) < JUMP && ((g.slips ? Math.random() < g.often(.3) : !g.flawless) || k === me || i === me)).sort((a, b) => dist(pos(a), p) - dist(pos(b), p))[0]; if (next === undefined) break; q.path.push(next); }
          q.at = q.path.map((i) => ({ x: pos(i).x, z: pos(i).z })); for (const i of q.path) struck(i, N.bolt, 'Chain Lightning'); }
      }
    }

    // ---- the Elder himself ----
    // Wind makes him swing faster and faster until the tank falls. Without a tank he goes for whoever is closest.
    function rage(t) {
      const dt = g.dt || 0, T = tanks(); if (T.length) { g.loose = null; const near = T.sort((a, b) => dist(pos(a), g.boss) - dist(pos(b), g.boss))[0]; if (g.gales > 14 && near !== me) worn(near, (g.gales - 14) * .012 * dt); return; }
      const l = living().filter((i) => i !== me || !g.P.stealth); if (!l.length) return; const b = g.loose || (g.loose = { x: g.boss.x, z: g.boss.z, f: g.boss.f, d: 0, v: 0, next: t + 1 }), who = l.reduce((m, i) => (dist(pos(i), b) < dist(pos(m), b) ? i : m)), p = pos(who), d = dist(p, b); b.v = 0;
      if (d > 4) { const k = Math.min(1, 8 * dt / d); [b.x, b.z] = keep(b.x + (p.x - b.x) * k, b.z + (p.z - b.z) * k, 1); b.v = 8; b.d += 8 * dt; } b.f = R.turn(b.f, Math.atan2(-(p.z - b.z), p.x - b.x), Math.min(1, dt * 8));
      if (d < 6 && t >= b.next) { b.next = t + 1.8 / (1 + g.gales * .06); boss.acts.push({ act: Math.random() < .5 ? 'swipeL' : 'swipeR', t }); if (who === me) wound(N.claw * (.9 + Math.random() * .2), 'Melee', true); else { tell({ mate: who, n: N.claw, name: 'Melee', big: true }); worn(who, .4, 'Melee', N.claw); } }
    }
    const where = (t, p) => { const l = g.loose; if (l) return Object.assign(p, { x: l.x, z: l.z, f: l.f, v: l.v, d: l.d }); const q = (g.chains || []).find((q) => q.set && !q.off && t > q.s && t < q.t + .4); if (q && q.who !== undefined) { const w = pos(q.who); p.f = R.turn(p.f, Math.atan2(-(w.z - p.z), w.x - p.x), cl((t - q.t + .5) / .4) * cl((q.t + .4 - t) / .25)); } return p; };
    function tick(t) { if (t < 0) return; calls(t); roll(t); drown(t); chain(t); rage(t); if (g.novas.length && t > g.novas[0].t + 2) g.novas.shift(); }
    function fell(u, t) { if (u.name === 'Earth Totem' && !up(totems).some((q) => q.name === u.name)) for (const r of up(rocks)) g.slay(r, t); if (u.name === 'Crushing Waters') free(u.inside); }
    // Whom the raid hits: what the log says if it is there; what the log knows nothing of (the practice pull, a bubble that lasts) is up to them.
    const dps = (i) => /melee|ranged/.test(raid[i].role), nearest = (l, i) => l.sort((a, b) => dist(a.spot, pos(i)) - dist(b.spot, pos(i)))[0];
    const rocker = raid.findLastIndex((r, i) => r.role === 'tank' && i !== me); // the tank who sees to the rocks; if there is no other, every other second
    function aims(i, w, t) {
      if (up(bubbles).some((u) => u.inside === i)) return -1; const old = up(bubbles).filter((u) => u.name === w.name || t > u.from + (plan.loose ? 1.5 : 3)); if (old.length && (w.name === 'Crushing Waters' || dps(i) && i % 3 !== 1)) return old[0].i;
      const l = up(totems).sort((a, b) => FIRST.indexOf(kindOf(a)) - FIRST.indexOf(kindOf(b))); if (w.i) { const same = up(units.filter((u) => u.name === w.name)); return same.length ? nearest(same, i).i : l.length ? l[0].i : 0; }
      if (i === rocker && (tanks().length > 1 || Math.floor(t) % 2)) { const r = up(rocks); return r.length ? nearest(r, i).i : 0; } if (g.mender && dps(i) && i % 3 !== 1 && (g.gales > 8 || l.length > 2)) return (g.gales > 8 && l.find((u) => kindOf(u) === 'Wind') || l[0]).i; /* the player heals, so it is up to the others */ return l.length && dps(i) && (G.boss.early ? g.risen || i % 3 !== 1 : i % 3 === 0) && t > l[0].from + (plan.loose || G.boss.early ? 2.5 : 12) ? l[0].i : 0; /* before the nerfs the totems held half as much again: two thirds of them go, and at once; all of them for the last four */
    }
    function keep(x, z, m) {
      for (const [a, b, r] of SOLID) { const d = Math.hypot(x - a, z - b), w = r + .7; if (d < w) { x = a + (x - a) * w / (d || 1); z = b + (z - b) * w / (d || 1); } }
      const d = Math.hypot(x, z), max = den(x, z) - 2 - m; return d > max ? [x * max / d, z * max / d] : [x, z];
    }
    return { reset, where, tick, keep, fell, aims, fast: () => 1 + g.gales * .06, grab: (u) => { if (u.name === 'Raging Rumbler') { u.who = me; u.since = g.t; } }, dangers: () => [], drag: () => null, away: () => false, up: () => false, minor: () => false, takes: () => 1, size: (u) => (u.i ? 5 : 6.5), immune: (u, key) => / Totem$/.test(u.name) && key !== 'mark', lit: () => new Set(up(bubbles).map((u) => u.inside)),
      won: () => { for (const u of up(bubbles)) free(u.inside); }, edge: (x, z) => { const d = Math.hypot(x, z); return d > den(x, z) - 7 ? [x / d, z / d] : null; },
      ill: (i) => (i !== me && up(bubbles).some((u) => u.inside === i) ? [1301177] : []),
      casts: () => g.chains.filter((q) => q.set && !q.off).map((q) => ({ name: 'Chain Lightning', from: q.s, to: q.t })) };
  },

  // His totems, lightning, novas, gusts and bubbles, drawn as in the replay; the rocks breaking out of the ground are drawn by the replay's own fight.js.
  view(g, { scene, marks, glow, dust, units }) {
    const T = THREE, { cl, ease, lerp, hash } = REPLAY, near = (t, a, b) => t > a && t < b;
    // In a replay whatever is between the camera and the middle of the room sinks away. Here it stands, and the camera keeps in front of it.
    scene.traverse((m) => { if (m.isMesh && Object.hasOwn(m, 'onBeforeRender') && !m.calm) { const f = m.onBeforeRender, spot = { position: new T.Vector3() }; m.onBeforeRender = (r, s, eye) => { spot.matrixWorldInverse = eye.matrixWorldInverse; f(r, s, spot); }; } });
    const totems = units.filter((u) => / Totem$/.test(u.name)), bubbles = units.filter((u) => u.name === 'Crushing Waters'), skin = bubbles.map(() => { const m = new T.Mesh(new T.SphereGeometry(1, 32, 22), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec3 n,e,p;void main(){p=position;n=normalize(normalMatrix*normal);vec4 q=modelViewMatrix*vec4(position,1.);e=normalize(-q.xyz);gl_Position=projectionMatrix*q;}', fragmentShader: 'varying vec3 n,e,p;uniform float t,a;void main(){float f=1.-abs(dot(n,e)),w=.5+.5*sin(p.y*9.+sin(p.x*5.+t*2.)*1.6+t*3.);vec3 c=mix(vec3(.05,.35,.75),vec3(.75,.95,1.),f*f+w*.18);float s=pow(max(0.,dot(n,normalize(vec3(-.4,.7,.6)))),30.);gl_FragColor=vec4(c+s,a*(.2+.7*f*f+.1*w+s));}' })); m.visible = false; m.renderOrder = 4; scene.add(m); return m; });
    // a jagged streak of light that jumps to a new shape 20 times a second
    const arc = (t, [x, y, z], [X, Y, Z], k, wide = 1, seed = 0) => { const n = Math.floor(t * 20) + seed * 7, d = Math.hypot(X - x, Y - y, Z - z), m = Math.max(3, Math.round(d / 1.6)), at = (i) => { const w = i / m, o = i && i < m ? wide : 0; return [lerp(x, X, w) + (hash(n + i * 3.1) - .5) * 1.6 * o, lerp(y, Y, w) + (hash(n + i * 5.3) - .5) * 1.6 * o + Math.sin(w * PI) * d * .06, lerp(z, Z, w) + (hash(n + i * 7.7) - .5) * 1.6 * o]; }; let p = at(0); for (let i = 1; i <= m; i++) { const q = at(i); for (let j = 0; j < 7; j++) { const w = j / 7; glow.put(lerp(p[0], q[0], w), lerp(p[1], q[1], w), lerp(p[2], q[2], w), wide, '#d9f3ff', .6 * k); if (!(j % 3)) glow.put(lerp(p[0], q[0], w), lerp(p[1], q[1], w), lerp(p[2], q[2], w), 2.6 * wide, '#3f9fff', .3 * k); } p = q; } };
    function draw(t, ctx) {
      const b = ctx.u[0], paw = (s, y = 4.6, d = 3.3) => [b.x + Math.cos(b.f) * d + Math.sin(b.f) * s, y, b.z - Math.sin(b.f) * d + Math.cos(b.f) * s];
      for (const u of totems) { const s = t - u.from, d = t - u.dies; if (!u.spot || s < 0 || d > 1) continue; const { x, z } = u.spot, c = HUE[kindOf(u)], k = ease(s / .5) * (1 - ease(d / .6)); marks.put(x, z, 3.6, 3, c, .75 * k);
        for (let i = 0; i < 26; i++) { const w = (t * .5 + hash(i + u.i)) % 1, a = hash(i + .4) * TAU + t * .8; glow.put(x + Math.cos(a) * 2 * (1 - w * .3), w * 11, z + Math.sin(a) * 2 * (1 - w * .3), .9, c, .75 * k * Math.sin(w * PI)); }
        if (s < 1.2) { marks.put(x, z, 7, 4, c, 1.3 * (1 - s / 1.2), ease(s)); for (let i = 0; i < 26; i++) glow.put(x, i * .8, z, 2.2, c, .5 * (1 - s / 1.2)); }
        if (d > 0) { marks.put(x, z, 6, 4, c, 1.2 * (1 - d), ease(d * 1.3)); for (let j = 0; j < 40; j++) { const a = hash(j + u.i) * TAU, v = 3 + hash(j + .3) * 7; dust.put(x + Math.cos(a) * v * d, Math.max(.2, 2 + hash(j + .6) * 3 + 5 * d - 13 * d * d), z + Math.sin(a) * v * d, .9, j % 2 ? '#94704a' : '#6b4c2e', .9 * (1 - d)); } } }
      for (const c of g.called) { const s = t - c.t; if (s < 0 || s > 1) continue; marks.put(c.x, c.z, c.kinds.length > 2 ? 24 : 13, 4, '#ffcf6b', 1.1 * (1 - s), ease(s * 1.2)); for (const k of c.kinds) for (let i = 0; i < 16; i++) { const w = cl(s * 2.4 - i * .025); if (w > 0 && w < 1) glow.put(c.x + SIDE[k][0] * w, 1 + Math.sin(w * PI) * 5, c.z + SIDE[k][1] * w, 1.8 - i * .07, HUE[k], .9); } }
      for (const q of g.chains) { if (!q.set || q.off) continue;
        if (near(t, q.s, q.t)) { const k = ease((t - q.s) / 1.2), l = paw(-1.9), r = paw(1.9), m = paw(0); arc(t, l, r, .45 * k, .5); arc(t, r, l, .25 * k, .7, 3); glow.put(...m, 3 + 2 * k, '#3f9fff', .4 * k); glow.put(...m, 1 + k, '#ffffff', .6 * k); for (let j = 0; j < 14; j++) { const u = (t * 1.4 + hash(j)) % 1, a = hash(j + .3) * TAU; glow.put(m[0] + Math.cos(a) * 4 * (1 - u), m[1] + Math.sin(a * 2) * 3 * (1 - u), m[2] + Math.sin(a) * 4 * (1 - u), .6, '#8fdcff', u * k); } }
        if (q.at && t < q.t + 1.4) { let from = paw(0, 5.8, 2.9); q.at.forEach((p, n) => { const s = t - q.t - n * .07, to = [p.x, 2.8, p.z]; if (s > 0) { const k = (1 - cl(s / .55)) ** .6; arc(t, from, to, k, 1.1, n); arc(t, from, to, k * .3, 1.7, n + 5); glow.put(...to, 5 * k, '#7fcbff', .7 * k); marks.put(p.x, p.z, JUMP, 4, '#bfe8ff', 1.1 * k, ease(s * 3)); } from = to; }); } }
      for (const q of g.novas) { const s = t - q.t; if (s > 1) continue; const hot = Math.min(1.5, .55 + q.n * .11), r = 34 * ease(s * 1.7); marks.put(q.x, q.z, 34, 4, '#ff6a24', 1.5 * hot * (1 - s), ease(s * 1.7)); for (let i = 0; i < 170 * (hot + .3); i++) { const a = hash(i) * TAU, w = r * (.86 + hash(i + .3) * .16); glow.put(q.x + Math.cos(a) * w, .4 + hash(i + .6) * 2.6, q.z + Math.sin(a) * w, 1 + hash(i + .1) * 1.5, i % 3 ? '#ff6a1f' : '#ffc04a', .85 * (1 - s)); } }
      // the Wind Totem's gusts, one more streak round him for each time it stacked
      for (const u of totems) { if (kindOf(u) !== 'Wind' || !g.up(u) || t < u.from + 1.5) continue; const k = cl((t - u.from - 1.5) / .6), n = u.n || 0; for (let i = 0; i < Math.min(18, n + 2); i++) for (let j = 0; j < 12; j++) { const a = t * (3.5 + n * .16) + i * 2.4 - j * .11, y = .8 + (i * 1.7 + t * 1.2) % 9; glow.put(b.x + Math.cos(a) * (3.6 - y * .1), y, b.z + Math.sin(a) * (3.6 - y * .1), 1 - j * .065, j < 2 ? '#ffffff' : '#c58bff', .8 * k * (1 - j / 12)); } for (let i = 0; i < 30; i++) { const w = (t * .9 + i / 30) % 1, a = w * 9 + t * 4; glow.put(lerp(u.spot.x, b.x, w) + Math.cos(a) * .7, 5 + Math.sin(a) * .7, lerp(u.spot.z, b.z, w) + Math.sin(a) * .7, .8, '#d9a8ff', .7 * k * Math.sin(w * PI)); } }
      bubbles.forEach((u, n) => { const m = skin[n], on = !!u.spot && t >= u.from && t < u.dies; m.visible = on; if (!u.spot) return; const { x, z } = u.spot, s = t - u.from, e = t - u.dies;
        if (on) { const r = 3.1 * ease((s + .1) / .5) * (1 + Math.sin(t * 5) * .02); m.position.set(x, 3.1 + Math.sin(t * 2.6) * .25, z); m.scale.set(r, r * 1.05, r); m.material.uniforms.t.value = t; for (let i = 0; i < 18; i++) { const w = (t * .6 + hash(i)) % 1, a = hash(i + .5) * TAU + t; glow.put(x + Math.cos(a) * 2.6 * Math.sin(w * PI), w * 6.2, z + Math.sin(a) * 2.6 * Math.sin(w * PI), .5, '#bfeaff', .8); } }
        if (e > 0 && e < .8) { marks.put(x, z, 6, 4, '#8fd6ff', 1.2 * (1 - e / .8), ease(e * 1.8)); for (let i = 0; i < 60; i++) { const a = hash(i) * TAU, v = 3 + hash(i + .3) * 8; glow.put(x + Math.cos(a) * (2.4 + v * e), Math.max(.1, hash(i + .6) * 5 + 4 * e - 13 * e * e), z + Math.sin(a) * (2.4 + v * e), .7, i % 3 ? '#5fbcff' : '#e2f7ff', 1 - e / .8); } } });
    }
    // How far behind the player the camera can go before a wall or something tall is in the way.
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x, z) > den(x, z) - .8 || SOLID.some(([a, b, r]) => r > 1 && Math.hypot(x - a, z - b) < r + .6)) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('tangleclaw', { unseen: { rest: 320 }, stout: [NOW.max, THEN.max], tank: { ...G.BOSSES.tangleclaw.tank, blows: { 'Elder Tangleclaw': { every: 1.45, n: 4790 }, 'Raging Rumbler': { every: 1.8, n: THEN.rock[0], own: true } } } });
})(globalThis.GAME = globalThis.GAME || {});
