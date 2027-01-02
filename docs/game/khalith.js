// Khalith the Dreadspinner and Broodweaver Arrax: everything only they do (what a boss's file has to have is said in sonya.js). Arrax stands where the log has her and keeps the log's clock.
// Whom Khalith is after comes from the log too, but the walk, the catch and the webs are worked out live: they depend on who keeps away.
// Out of three kills in three nights of logs, before a raider's resistances (they took off up to a fifth):
//   Fixate: a second's cast, then she walks after one raider for 20 seconds, healers and tanks too, at 3.3 yards a second, 1.6 with a snare on her. Then the next one. She never bites anybody.
//   Coiled Gallows: as soon as she is within about 6 yards of that raider. They can do nothing from the first moment; four seconds later they hang in a web of 11,349 health that does about 575 a second.
//   The raid took 10 to 17 seconds to cut one down. Weapons reached it for the first 12, then it hung too high. One was left for 27 seconds: that raider died.
//   Ruinous Blight: every 25.6 seconds, everybody wherever they are, 1,922 and a poison of 263 every 3 seconds until somebody cleanses it. Dreadful Pierce is the tank's.
//   462,964 and 308,642 health. The other one goes into a rage when the first dies (guides; the logs' raids killed both within 7 seconds). The webs round the room slow by 30% (guides).
// Before the nerfs (Dec 10, 15 and 16): FIRST, out of five pulls on opening night, Dec 9. 381,040 and 571,560 health. Khalith ran nearly twice as fast, 5.9 yards a second and 2.9 with a snare; Blight 2,790 and 411, Dreadful Pierce 11,163, Arrax's blows a third harder.
//   With Arrax dead she went into a rage: 8.9 yards a second, Fixate in a fifth of a second and a web in two thirds, one raider after the other, until nobody was left. No log of today shows what her rage is like now.
(function (G) {
'use strict';
const PI = Math.PI, ENC = 3489, CATCH = 6.5, WEB = 11349, SQUEEZE = 575, ROUND = 25.6, YOU = .3; // YOU: how often she comes for the player whatever the log says, a choice of the game
const NOW = { max: [308642, 462964], run: 3.3, rage: 5, hiss: 1, spin: 4, blight: 1922, ill: 250, blow: 1 }, FIRST = { max: [381040, 571560], run: 5.9, rage: 8.9, hiss: .2, spin: .65, blight: 2790, ill: 390, blow: 1.33 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW); // hiss, spin: how long she casts in her rage
const FIXED = 1327369, COILED = 1292098, SICK = 1292328, parts = () => REPLAY.fight.parts;

(G.BOSSES = G.BOSSES || {}).khalith = {
  tank: { blows: { 'Broodweaver Arrax': { every: 2, n: 3250 } }, slams: { 'Dreadful Pierce': { by: 'Broodweaver Arrax', every: 14, n: 7815 } }, magic: /Blight|Gallows/ },
  enc: ENC, id: 'khalith', name: 'Khalith the Dreadspinner', raid: 'Barrow Deeps', stands: [0, 0], files: [], reach: 11, first: 1, pair: true, start: 9, dist: 21, // Arrax is big: they start a little off her middle, and the camera further back
  from: { 'Ruinous Blight': 'Broodweaver Arrax', 'Dreadful Pierce': 'Broodweaver Arrax', 'Melee': 'Broodweaver Arrax' },
  colors: { 'Fixate': '#ff7a1c', 'Coiled Gallows': '#d8c8a8', 'Dreadful Pierce': '#b57bff' }, art: { 'Fixate': FIXED, 'Coiled Gallows': COILED, 'Ruinous Blight': SICK, 'Dreadful Pierce': 1292327 },
  live: /^Coiled Gallows$/, // for healers: worked out here. Her poison hits everybody as the log has it (healing.js)
  ground: (x, z) => (REPLAY.fight && parts() ? parts().high(x, z) : 0),

  // A pull nobody ever did, for a browser without one: their own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 160, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const A = [9.6, 10.9], LOOK = 3.04, still = (x, z, f) => [-1, 0, LEN].map((t) => [t, ...put(x, z), f, 1]), pierces = [12.8, 26.2, 39.6, 53, 70, 87.1, 102.9, 118.8, 135.8, 149.2], blights = [20.5, 46.1, 71.7, 97.3, 122.9, 148.5];
    // They stand round Arrax, the ranged on the open side, and shift a little now and then.
    const raid = G.crew((i, role) => {
      const home = (t) => { const n = Math.floor(t / 9 + i * .37), k = R.ease((t / 9 + i * .37 - n) * 4), way = (j) => R.hash(i * 5 + j) - .5, sway = R.lerp(way(n - 1), way(n), k), a = role === 'tank' ? LOOK + (i ? .5 : 0) : role === 'melee' ? LOOK + PI + (i - 3) * .7 + sway * .5 : LOOK + (i - 7) * .55 + sway * .5, r = role === 'tank' ? 7.5 : role === 'melee' ? 8.5 : 19 + (i % 3) * 2 + sway * 4; return [A[0] + Math.cos(a) * r, A[1] - Math.sin(a) * r]; };
      const o = []; for (let t = -1; t <= LEN; t += .5) { const [x, z] = home(t); o.push([t, ...put(x, z), Math.atan2(-(A[1] - z), A[0] - x), 1]); } return o;
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], cast = (s, e, n, u, on = null) => casts.push([s, 'start', n, u, on], [e, 'done', n, u, on]);
    // both are worn down together: Arrax first, then more and more of it on Khalith
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .84; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), role === 'tank' || R.hash(t * 7 + i) < R.lerp(.88, .32, t / LEN) ? 1 : 0]); });
    for (const t of pierces) cast(t - 2, t, 'Dreadful Pierce', 1, 0); for (const t of blights) casts.push([t, 'done', 'Ruinous Blight', 1, null]);
    // whom she is after; two of them are caught
    const auras = [[1, 7], [22, 5], [43, 3, 1], [55, 6], [76, 8], [97, 4], [118, 9, 1], [130, 2], [151, 7]].map(([t, who, bad]) => { if (bad) cast(t + 7, t + 11, 'Coiled Gallows', 0, who); return [who, 'Fixate', t, bad ? t + 7 : Math.min(t + 20, LEN), 1, 0, []]; });
    casts.sort((a, b) => a[0] - b[0]); for (let t = 2; t < LEN; t += 2.2) hurt.push([t, 0, 600, 0, 0, 1]); for (const t of pierces) hurt.push([t, 0, 1850, spell('Dreadful Pierce'), 0, 1]);
    for (const t of blights) G.CREW.forEach((_, i) => { for (let k = 0, n = 1 + Math.floor(R.hash(t + i) ** 2 * 5); k <= n; k++) if (t + .5 + k * 3 < LEN) hurt.push([t + .5 + k * 3, i, k ? 210 : 1480, spell('Ruinous Blight'), 0, 1]); }); hurt.sort((a, b) => a[0] - b[0]);
    return { id: 'khalith', name: 'Khalith the Dreadspinner', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Khalith the Dreadspinner', max: NOW.max[0], from: 0, to: LEN, died: true, at: still(14.1, -13.2, -1) }, { name: 'Broodweaver Arrax', max: NOW.max[1], from: 0, to: LEN, died: true, at: still(...A, LOOK) }], raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras };
  },

  // A slow kill: the last two rounds of her poison come again.
  lap(P, end) { return { from: Math.max(5, end - 2 * ROUND + 3), gap: 3 }; },
  prepare({ P, D, plan, LEN, MORE, again, wrong, name, done }) {
    D.units = P.units.map((u, i) => (i < 2 ? { ...u, from: -99, to: LEN + MORE, died: false, at: again(u.at, true) } : { ...u, name: 'left out', hide: true })); for (let i = 0; i < 3; i++) D.units.push({ live: true, name: 'Coiled Gallows', max: WEB });
    const caught = P.casts.filter((c) => c[2] === 'Coiled Gallows' && c[1] === 'done'); D.auras = [];
    plan.fixes = P.auras.filter((a) => a[1] === 'Fixate' && a[0] >= 0).sort((a, b) => a[2] - b[2]).map((a) => ({ who: a[0], bad: caught.some((c) => Math.abs(c[0] - 4 - a[3]) < 1.5) }));
    plan.blights = done('Ruinous Blight'); plan.pierces = wrong.filter((h) => name(h) === 'Dreadful Pierce').map((h) => ({ t: h[0], who: h[1] }));
    G.sorer(plan, P, { Melee: 1.33, 'Dreadful Pierce': 1.43, 'Ruinous Blight': (h) => (h[2] > 400 ? 1.45 : 1.56) });
    return /^(Fixate|Coiled Gallows|Ruinous Blight)$/;
  },

  sim(g, { wound, wrong, near, living, pos, tell, any }) {
    const R = REPLAY, { cl, ease } = R, N = nums(), { F, plan, me } = g, { units, raid } = F, [khalith, arrax] = units, webs = units.filter((u) => u.live), L = parts(), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .82 + Math.random() * .18;
    const tank = raid.findIndex((r) => r.role === 'tank'), acts = arrax.acts.filter((a) => a.act !== 'blight'), pierce = L.pierce.map((q) => { const h = plan.pierces.find((p) => Math.abs(p.t - q.t) < .4); return { ...q, who: h ? h.who : Math.max(0, tank), hit: !!h }; });
    const refill = (l, from = []) => { l.length = 0; l.push(...from); }, dead = (i) => (i === me ? !!g.P.dead : !!g.mates[i].dead), home = raid.map((r) => r.dead.slice());
    const alone = g.how.tanks === 1; // the player chose a raid with one tank
    let K = null, fallen = [0, 0], fix = null, web = null, calling = 0, turn = 0, last = -1, main = 1, bite = 0;
    const cageOf = (i) => L.cages.find((q) => q.caught === i && q.dies > 1e8), hot = (i) => (fix && fix.who === i ? fix : null);
    function reset() {
      const p = F.at(khalith.g, 0); K = { x: p.x, z: p.z, f: Math.atan2(-(F.at(arrax.g, 0).z - p.z), F.at(arrax.g, 0).x - p.x), d: 0, v: 0, h: 1, seen: 1 }; fallen = [0, 0]; fix = web = null; calling = .03; turn = 0; last = -1; main = 1; bite = 0;
      refill(L.fix); refill(L.sick); refill(L.blight); refill(L.cages); refill(L.falls); refill(L.pierce, pierce); refill(arrax.acts, acts); arrax.dies = 1e9; raid.forEach((r, i) => { r.dead = home[i].slice(); }); g.blights = plan.blights.map((t) => ({ t })); g.called = null; g.slack = 0;
    }
    const where = (t) => { const q = g.P.dead && cageOf(me); if (q) open(q, t, true); return K; }; // whatever killed them in there
    const choose = () => {
      const l = g.targets().filter((i) => !cageOf(i)), others = l.filter((i) => i !== last && !(g.flawless && i !== me && (raid[i].role === 'tank' || dist(pos(i), K) < 11))), q = plan.fixes[turn++], you = others.includes(me) && Math.random() < (g.tank ? YOU * .6 : YOU); if (!l.length) return null;
      const who = you ? me : !g.random && q && (g.flawless ? others : l).includes(q.who) ? q.who : any(others.length ? others : l); return { who, bad: g.slips ? who !== me && Math.random() < g.often(.2) : who !== me && !g.flawless && !!q && q.bad && (g.random || who === q.who) };
    };
    // ---- Coiled Gallows ----
    const up = (q, t) => .6 * ease((t - q.spun + .3) / .8) + L.hung(q, t);
    function coil(who, t) {
      const p = pos(who), cast = fallen[1] ? N.spin : 4, G = webs.find((u) => !L.cages.some((q) => q.G === u)); fix.to = t; fix.caught = !!G; fix = null; if (!G) { calling = t + 1; return; }
      web = { G, who, caught: who, began: t, spun: t + cast, dies: 1e9, died: false, g: { x: p.x, z: p.z }, next: t + cast + 1, cut: [] }; L.cages.push(web); khalith.acts.push({ act: 'spin', t, to: t + cast });
      if (who === me) { delete g.P.ills.Fixate; g.P.held = { to: 1e9, y: 0 }; } else { const m = g.mates[who]; m.root = 1e9; m.lure = m.fly = null; }
    }
    const able = (q, t, i) => i !== me && i !== q.who && /melee|ranged/.test(raid[i].role) && !dead(i) && !cageOf(i) && (raid[i].role === 'ranged' || L.hung(q, t) < 7);
    const cutters = (q, t) => { const far = (i) => dist(pos(i), q.g) + (raid[i].role === 'ranged' ? 0 : 9); return living().filter((i) => able(q, t, i)).sort((a, b) => far(a) - far(b)).slice(0, alone && raid[q.who].role === 'tank' || G.boss.early ? 3 : 2); };
    function hangs(q, t) {
      if (q.dies < 1e8) return; const { who } = q;
      if (dead(who)) return open(q, t, true);
      if (!q.up && fallen[0] && t < q.spun) { q.spun = t; open(q, t); return; } // she died over it
      if (!q.up && t >= q.spun) { q.up = true; const p = pos(who); q.g = { x: p.x, z: p.z }; g.spawn(q.G, { ...q.g, f: 0 });
        if (who === me) g.P.ills['Coiled Gallows'] = { from: t, to: 1e9, art: COILED, bare: true }; else tell({ mate: who, word: 'Coiled', name: 'Coiled Gallows', big: true });
        // two of the others turn to it (three before the nerfs, when her poison left nobody the time: our pick), whoever is near, those who hit from afar first; a raid that makes mistakes is slower about it, as in the logs
        q.wait = g.flawless ? 1.5 : 2 + Math.random() * 5; q.cut = cutters(q, t); }
      if (!q.up) return; if (!q.cut.some((i) => able(q, t, i))) q.cut = cutters(q, t); // those two were caught or killed themselves, or it hangs too high for them by now: others take over
      if (who === me) g.P.held.y = up(q, t);
      if (t >= q.next) { q.next += 1; const n = SQUEEZE * (.94 + Math.random() * .1); if (who === me) wound(n, 'Coiled Gallows'); else { const m = g.mates[who]; if (g.H) return g.H.hurt(who, n, 'Coiled Gallows'); tell({ mate: who, n: Math.round(n), name: 'Coiled Gallows' }); if (g.random) { m.hurt += .11; if (m.hurt >= 1) m.dead = { t }; } } }
    }
    // cut down, or whoever was in it is dead: then their bones drop out
    function open(q, t, died = false) {
      q.dies = t; q.died = died; if (q.up) g.slay(q.G, t); if (q.who === me) { if (!died) g.P.held = null; delete g.P.ills['Coiled Gallows']; } else g.mates[q.who].root = -99;
      if (died && q.up) { const h = 1.5 + L.hung(q, t); const was = raid[q.who].dead.find((d) => t >= d[0] && t < d[1]); raid[q.who].dead.push([t, was ? was[1] : 1e9]); /* one the log has brought back comes back */ L.falls.push({ ...q, h, land: t + .3 + L.drop(h) }); if (q.who === me) g.P.y = G.ground(q.g.x, q.g.z); }
    }
    const fell = (u, t) => { const q = L.cages.find((c) => c.G === u && c.dies > 1e8); if (q) open(q, t); };
    function hang(i) {
      const t = g.t, f = L.falls.find((q) => q.who === i); if (f) return { y: 0, inside: t < f.land + .3 };
      const q = L.cages.findLast((c) => c.caught === i && c.up); if (!q) return null; if (q.dies > 1e8) return { y: up(q, t), inside: t > q.spun + .25 };
      if (i === me) return null; const h = .6 + L.hung(q, q.dies), u = (t - q.dies) / L.drop(h); return u < 1 ? { y: h * (1 - u * u), inside: false } : null;
    }
    // ---- one of the two dies ----
    function fall(i, t) {
      const u = units[i]; fallen[i] = t; u.dies = t; g.wounds[i] = {}; u.acts = u.acts.filter((a) => a.t < t); u.acts.push({ act: 'die', t, w: [0, 99] });
      if (i) refill(L.pierce, L.pierce.filter((q) => q.t < t)); else { K.v = 0; if (fix) { fix.to = t; if (fix.who === me) delete g.P.ills.Fixate; fix = null; } g.called = null; }
      bite = t + 20;
    }

    function walk(t) {
      K.v = 0; if (fallen[0]) return;
      if (web && t < web.spun + .87) { const p = web.g; K.f = R.turn(K.f, Math.atan2(-(p.z - K.z), p.x - K.x), Math.min(1, g.dt * 8)); return; }
      if (web) { web = null; calling = t; }
      if (!fix) { if (t < calling) return;
        if (!g.called) { const c = choose(); if (!c) return; g.called = { ...c, t }; khalith.acts.push({ act: 'hiss', t: t + (fallen[1] ? N.hiss : 1) }); }
        const c = g.called, p = pos(c.who); K.f = R.turn(K.f, Math.atan2(-(p.z - K.z), p.x - K.x), Math.min(1, g.dt * 6)); if (t < c.t + (fallen[1] ? N.hiss : 1)) return;
        g.called = null; if (dead(c.who) || cageOf(c.who)) { calling = t; return; }
        fix = { who: c.who, bad: c.bad, from: t, to: t + 20 }; last = c.who; L.fix.push(fix); if (c.who === me) { const q = fix; g.P.ills.Fixate = { from: t, to: t + 20, art: FIXED }; g.asked('Fixate', { to: t + 20, ok: () => (q.caught ? false : q.to < t + 19 ? null : true) }); } return; }
      if (t >= fix.to || dead(fix.who)) { fix.to = Math.min(fix.to, t); if (fix.who === me) delete g.P.ills.Fixate; fix = null; calling = t; return; }
      const p = pos(fix.who), d = dist(p, K); if (d <= CATCH) return coil(fix.who, t);
      // somebody keeps a snare on her a good half of the time
      const v = fallen[1] ? N.rage : N.run * (R.hash(Math.floor(t / 6) + turn * 7) < .55 ? .5 : 1), s = Math.min(v * g.dt, d); K.x += (p.x - K.x) / d * s; K.z += (p.z - K.z) / d * s; K.v = v; K.d += s; K.f = R.turn(K.f, Math.atan2(-(p.z - K.z), p.x - K.x), Math.min(1, g.dt * 6));
    }
    function poison(t) {
      const P = g.P, a = g.state(arrax, t); for (const q of g.blights) { if (t < q.t) break;
        if (!q.out) { q.out = true; if (fallen[1]) { q.done = true; continue; } q.to = raid.map((_, i) => (dead(i) ? null : q.t + .15 + dist(pos(i), a) / 30)); q.hit = raid.map(() => false); L.blight.push({ t: q.t, to: q.to }); arrax.acts.push({ act: 'blight', t: q.t }); g.shake = { at: g.now, k: .3 }; }
        if (q.done) continue; q.done = t > q.t + 3; q.to.forEach((land, i) => { if (land === null || q.hit[i] || t < land) return; q.hit[i] = true; const ends = t + 2 + Math.random() ** 2 * 12;
          if (i === me) { wound(N.blight * soak(), 'Ruinous Blight', true); if (!P.dead) P.ills['Ruinous Blight'] = { from: t, to: ends, next: t + 3, every: 3, n: N.ill, art: SICK }; }
          else if (!dead(i) && !g.H) { const n = N.blight * soak(), m = g.mates[i]; tell({ mate: i, n: Math.round(n), name: 'Ruinous Blight' }); if (g.random) m.hurt = Math.max(m.hurt, Math.min(.6, m.hurt + n / raid[i].max * .7)); }
          L.sick.push({ who: i, from: t, to: ends, stacks: 0 }); }); }
      const s = P.ills['Ruinous Blight'], mine = L.sick.findLast((q) => q.who === me); if (mine && !s && mine.to > t) mine.to = t; // cleansed by the player's own hand
    }
    function tick(t) {
      if (g.P.foe >= 0 && g.P.foe < 2) main = g.P.foe; for (const i of [0, 1]) if (!fallen[i] && t > 5 && g.dealt[i] >= plan.pool[i]) fall(i, t);
      walk(t); for (const q of L.cages) hangs(q, t); poison(t); loose(t); L.cages.forEach((q, i) => { if (q.dies < t - 3 && !(q.died && q.dies > t - 6)) L.cages.splice(i, 1); });
      // Arrax in her rage has the tank down after a while, and then takes whoever is next to her.
      if (!g.tank && fallen[0] && !fallen[1] && t >= bite) { bite = t + .8; const a = g.state(arrax, t), l = g.targets().filter((i) => near(pos(i), a, 14)).sort((p, q) => dist(pos(p), a) - dist(pos(q), a)); arrax.acts.push({ act: Math.floor(t / .8) % 2 ? 'biteL' : 'biteR', t }); const i = l.includes(me) && Math.random() < .5 ? me : l[0]; if (i === me) wound(2300 * N.blow * soak(), 'Melee', true); else if (i !== undefined) wrong(i, .3, 'Melee'); }
    }
    // With one tank only, nobody holds her while that one hangs in a web: from two seconds on she bites whoever is next to her, though not as fast as in her rage.
    function loose(t) {
      if (g.tank || !alone || fallen[1] || fallen[0] || t < 5) return; if (living().some((i) => raid[i].role === 'tank' && !L.cages.some((q) => q.caught === i && q.up && q.dies > 1e8))) { g.slack = 0; return; }
      if (!g.slack) g.slack = t + 2; if (t < g.slack) return; g.slack = t + 2.2; const a = g.state(arrax, t), l = living().filter((i) => !cageOf(i) && near(pos(i), a, 14)).sort((p, q) => dist(pos(p), a) - dist(pos(q), a))[0]; arrax.acts.push({ act: Math.floor(t) % 2 ? 'biteL' : 'biteR', t }); if (l === me) wound(2300 * N.blow * soak(), 'Melee', true); else if (l !== undefined) wrong(l, .3, 'Melee', g.random); }
    // Whom the others hit: a web first if it is theirs to cut and they can get at it, and the two spiders so that both die together.
    function aims(i, u, t) {
      const q = L.cages.find((c) => c.up && c.dies > 1e8 && t > c.spun + c.wait && c.cut.includes(i)); if (cageOf(i)) return -1; if (q && (raid[i].role === 'ranged' || L.hung(q, t) < 7)) return q.G.i;
      const to = u.i === 0 ? 0 : 1, other = 1 - to; if (fallen[to]) return fallen[other] ? -1 : other; const a = g.life(units[to]), b = g.life(units[other]); return !fallen[other] && (a < .15 && b > a + .05 || b > a + .35) ? other : to;
    }
    // Whoever she is after keeps away from her, unless they are one of those she gets.
    const dangers = () => (fix && !fix.bad && fix.who !== me ? [{ q: K, r: 15, bad: [], only: fix.who, anyhow: true }] : []);
    const wall = (x, z) => L.edge(Math.atan2(-z, x)) - 2;
    return { reset, where, tick, aims, fell, hang, caught: (i) => { const q = cageOf(i); return !!q && !!q.up; }, fast: (u) => (u.i === 1 && fallen[0] ? 1.7 : 1), dangers, away: () => !!fallen[0], up: (u) => u.i !== 1 || !fallen[1], beaten: () => !!fallen[0] && !!fallen[1], next: () => (fallen[main] ? 1 - main : main), minor: () => false, drag: () => null,
      takes: (u) => (fallen[u] ? 0 : 1), size: (u) => (u.live ? 8 : u.i ? 13 : 11), high: (u, t) => { const q = u.live && L.cages.find((c) => c.G === u && c.dies > 1e8); return !!q && L.hung(q, t) > 7; },
      pace: () => (Math.hypot(g.P.x, g.P.z) > L.foot(Math.atan2(-g.P.z, g.P.x)) + 1 ? .7 : 1),
      keep: (x, z, m) => { const d = Math.hypot(x, z), max = wall(x, z) - m; return d > max ? [x * max / d, z * max / d] : [x, z]; }, edge: (x, z) => { const d = Math.hypot(x, z); return d > wall(x, z) - 9 ? [x / d, z / d] : null; },
      ill: (i, t) => { if (i === me) return []; const l = []; if (cageOf(i)) l.push(COILED); if (hot(i)) l.push(FIXED); if (L.sick.some((q) => q.who === i && t < q.to)) l.push(SICK); return l; }, lit: () => new Set([...(fix ? [fix.who] : []), ...L.cages.filter((q) => q.dies > 1e8).map((q) => q.caught)]),
      casts: () => [...(g.called ? [{ name: 'Fixate', from: g.called.t, to: g.called.t + (fallen[1] ? N.hiss : 1) }] : []), ...(web ? [{ name: 'Coiled Gallows', from: web.began, to: web.spun }] : [])], won: () => { for (const q of L.cages) if (q.dies > 1e8) open(q, g.t); for (const q of L.fix) q.to = Math.min(q.to, g.t); fix = null; },
      mine: () => { const q = L.cages.find((c) => c.caught === me && c.dies > 1e8); return { q, fix: hot(me) }; } };
  },

  // Her line, the webs, the poison and the bones are drawn by the replay's own fight.js. Here is only what happens to the player's own screen: silk closing over it while they hang.
  view(g) {
    const { cl, ease, hash } = REPLAY, L = parts(), old = document.getElementById('silk'); if (old) old.remove();
    const box = document.createElement('div'), cv = document.createElement('canvas'), word = document.createElement('b'), bar = document.createElement('div'), fill = document.createElement('i'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; box.id = 'silk'; box.setAttribute('aria-hidden', 'true');
    box.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;visibility:hidden'; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
    word.style.cssText = "position:absolute;left:0;right:0;top:var(--warn);text-align:center;font:700 60px/1.1 Philosopher,Georgia,serif;letter-spacing:.04em;-webkit-text-stroke:7px #04070d;paint-order:stroke fill"; bar.style.cssText = 'position:absolute;left:50%;top:calc(15% + 76px);width:260px;height:14px;margin-left:-130px;background:#04070dcc;outline:2px solid #04070d'; fill.style.cssText = 'display:block;height:100%;background:#d8c8a8'; bar.append(fill); box.append(cv, word, bar); document.getElementById('hud').before(box);
    let size = '';
    function spin() {
      const W = innerWidth, H = innerHeight; if (size === W + ' ' + H) return; size = W + ' ' + H; cv.width = W; cv.height = H; const c = cv.getContext('2d');
      c.save(); c.translate(W / 2, H * .47); c.scale(W * .62, H * .66); const g2 = c.createRadialGradient(0, 0, .45, 0, 0, 1); g2.addColorStop(0, '#1a120a00'); g2.addColorStop(.6, '#1a120a88'); g2.addColorStop(1, '#120c08ee'); c.fillStyle = g2; c.fillRect(-2, -2, 4, 4); c.restore(); c.lineCap = 'round';
      const at = (a, k) => [W / 2 + Math.cos(a) * W * k, H * .47 + Math.sin(a) * H * k];
      for (let i = 0; i < 230; i++) { const a = hash(i) * 6.283, wide = .5 + hash(i + .2) * 1.3, [x0, y0] = at(a, .8), [x1, y1] = at(a + wide, .8), [mx, my] = at(a + wide / 2, .22 + hash(i + .4) ** .7 * .42); c.strokeStyle = i % 4 ? '#f3ead8' : '#a8937c'; c.globalAlpha = .12 + hash(i + .6) * .5; c.lineWidth = (.6 + hash(i + .8) ** 3 * 7) * H / 900; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); }
      c.globalAlpha = 1;
    }
    const say = (text, color, px, s) => { word.textContent = text; word.style.color = color; word.style.fontSize = cl(innerWidth * px, 28, px * 1400) + 'px'; word.style.transform = `scale(${still ? 1 : 1 + (1 - ease(s / .16)) * .9})`; };
    function draw(t) {
      const q = g.over === 'won' ? null : L.cages.find((c) => c.caught === g.me && t < c.dies + .35), f = L.fix.findLast((c) => c.who === g.me), gone = g.P.dead ? 0 : 1; let on = 0;
      if (q && gone) { spin(); const s = t - q.began, u = ease(s / 4), out = q.dies < 1e8 ? 1 - cl((t - q.dies) / .35) : 1; on = out; cv.style.opacity = cl(.25 + u * .75) * out; cv.style.transform = still ? '' : `scale(${1 + (1 - u) * .7 + (1 - out) * .5})`; say('Coiled', '#f2e2c4', .046, s); word.style.opacity = out; bar.style.visibility = q.up && q.dies > 1e8 ? 'visible' : 'hidden'; if (q.up) fill.style.width = g.life(q.G) * 100 + '%'; }
      else { cv.style.opacity = 0; bar.style.visibility = 'hidden'; const s = f && gone ? t - f.from : 9; if (s >= 0 && s < 1.4) { on = 1; say('Fixate', '#ff7a1c', .026, s); word.style.opacity = cl((1.4 - s) / .4); } }
      box.style.visibility = on > 0 ? 'visible' : 'hidden'; if (!on) bar.style.visibility = 'hidden';
    }
    // How far behind the player the camera can go before a hill of eggs is in the way.
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16; if (L.high(look.x - c * h * w, look.z - s * h * w) > look.y + 1.9 + Math.sin(look.pitch) * w) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('khalith', { stout: [NOW.max[0], FIRST.max[0]], tank: { ...G.BOSSES.khalith.tank, blows: { 'Broodweaver Arrax': { every: 2, n: 4330 } }, slams: { 'Dreadful Pierce': { by: 'Broodweaver Arrax', every: 14, n: 11163 } } } });
})(globalThis.GAME = globalThis.GAME || {});
