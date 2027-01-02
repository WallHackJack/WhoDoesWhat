// Chillhowl: everything only he does (what a boss's file has to have is said in sonya.js). His times and who was hit come from the pull, the rest is worked out live.
// Out of four pulls in three nights of logs, before a raider's resistances (they took off about an eighth):
//   Snowlder Toss 3,535 to everybody within 5 yards of where it lands, thrown 11 yards. One boulder a toss, 15 yards a second, at a raider well away from him. The log has each toss twice: he picks somebody and turns to them, and throws 1.5 seconds later.
//   Stalagmite Upheaval: two at once, each at one raider, 10 yards a second; nothing shows whom. 1,340 to that raider, 1,675 to everybody else within 5 yards.
//   Frigid Squall: 10 seconds, everybody within 35 yards is dragged to him at about 4.3 yards a second (3.6 if they run), and its Blizzard does 584 every 2 seconds.
//   Furious Smash a second later: 2,977 within 20 yards, and a Snowdrift there for the rest of the fight: 1,375 after every 2 seconds in it.
//   Rime Slam and Bitter Cold are the tank's. All of it comes round every 51 seconds. He has 533,456 health.
// Before the nerfs (Dec 10, 15 and 16) he was another boss: FIRST, out of eleven pulls of two raids on opening night, Dec 9. 781,132 health; the one a stalagmite came for was hit by both parts of it, 1,860 and 2,232, its neighbours by the second; Blizzard 858; blows half as hard again. Times, boulders, Smash, Snowdrift and Rime Slam were as now.
(function (G) {
'use strict';
const PI = Math.PI, ENC = 3491, ROUND = 51.1, BLAST = 5, SPIKE = 5, PULL = 35, DRAG = 4.3, AGAINST = 3.6, SMASH = 20;
// What stands in the den: x, z, radius. As in replay/fights/chillhowl/fight.js (pillars, boulders, the temple's columns and birds, the bear lodge).
const SOLID = [[-58.4, 7.7, 11], [-77, -45, 4.8], [-83, -50, 3.8], [-73, -51.5, 3.6], [-39, -79, 6.2], [-34, -86, 3], [-45, -85.5, 3.2], [3.7, -35.9, 6.8], [91, -53, 11], [80, -6.4, 5], [-66, -23.5, 4.6], [26, 17.5, 5], [28, 25, 2.5], [28.3, 38.8, 2.6], [22, 28, 4.4], [-32, -78, 2.6], [-81, -40, 2.6], [-104, 40, 4.5], [-92, -7, 3.4], [6, 51.3, 8.4], [-56.2, 51.5, 8.4], [-9.3, 66, 3.4], [-41, 66, 3.4], [-103, -85, 17]];
const NORTH = -99; // the lake begins there
const NOW = { max: 533456, spike: [1340, 1675], cold: 584 }, FIRST = { max: 781132, spike: [1860, 2232], both: true, cold: 858 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
const den = (x, z) => REPLAY.edge(Math.atan2(-z, x));

(G.BOSSES = G.BOSSES || {}).chillhowl = {
  enc: ENC, id: 'chillhowl', name: 'Chillhowl', raid: 'Barrow Deeps', files: [], reach: 11, dist: 22, // melee hits on him land from up to 11 yards off his middle; he is tall, so the camera begins further back
  tank: { blows: { Chillhowl: { every: 2.2, n: 2900 } }, slams: { 'Rime Slam': { by: 'Chillhowl', every: 10, n: 2605, magic: true } }, magic: /Rime|Snow|Blizzard|Bitter/ },
  live: /^(Snowlder Toss|Stalagmite Upheaval|Furious Smash)$/, avoid: /^Snowdrift$/, // for healers: aimed by the game itself, and what nobody does who knows better (healing.js)
  colors: { 'Rime Slam': '#58c8e8', 'Furious Smash': '#ff5a3c', 'Frigid Squall': '#7aa8ff', 'Snowlder Toss': '#d5e4f5' },
  art: { 'Snowlder Toss': 1302846, 'Stalagmite Upheaval': 1305105, 'Frigid Squall': 1302882, 'Blizzard': 1279949, 'Furious Smash': 1304936, 'Snowdrift': 12579, 'Rime Slam': 1302623 },
  ground: () => 0, hint: (r, kind) => (kind === 1 ? true : undefined), // how far his Squall pulls (hints.js)

  // A pull nobody ever did, for a browser without one: his own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 108, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const squalls = [31.4, 82.5], rimes = [9.2, 19, 28.7, 45.8, 55.5, 65.3, 77.4, 95.9], spikes = [11.9, 21.7, 30.2, 43.6, 52.1, 60.6, 70.3, 80.1, 96], tosses = [15.6, 17.1, 49.6, 51.2, 74, 75.5, 100.5, 102];
    const SPOTS = [[1, -16], [-31, -8], [-5, 14]], STEPS = [0, 43, 94.5], bossAt = (t) => { let i = STEPS.findLastIndex((s) => t >= s); if (i < 0) i = 0; const k = i ? R.ease((t - STEPS[i]) / 5) : 1, a = SPOTS[Math.max(0, i - 1)], b = SPOTS[i]; return [R.lerp(a[0], b[0], k), R.lerp(a[1], b[1], k)]; };
    const out = (t) => squalls.some((s) => t > s && t < s + 13), rows = (at, f = () => 0) => { const o = []; for (let t = -1; t <= LEN; t += .5) o.push([t, ...put(...at(t)), f(t), 1]); return o; };
    const raid = G.crew((i, role) => {
      const home = (t) => { const [x, z] = bossAt(t), s = squalls.find((q) => t >= q && t < q + 14), away = s === undefined ? 0 : R.cl((t - s) / 9) * (1 - R.cl((t - s - 11.5) / 2.5)), a = role === 'tank' ? 2.4 + i * .5 : role === 'melee' ? -.9 + (i - 3) * .75 : (i * 1.13) % 6.283, near = role === 'tank' ? 5.5 : role === 'melee' ? 7.5 : 25 + (i % 3) * 3, r = Math.max(near, R.lerp(near, 26, away)), run = R.cl((3 - t) / 4); return [R.lerp(x + Math.cos(a) * r, x + 16 + (i % 4) * 3, run), R.lerp(z + Math.sin(a) * r, z + 14 + (i - 4.5) * 2.2, run)]; };
      return rows(home, (t) => { const [x, z] = home(t), [X, Z] = bossAt(t); return Math.atan2(-(Z - z), X - x); });
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], cast = (s, e, n) => casts.push([s, 'start', n, 0, null], [e, 'done', n, 0, null]);
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .82; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) if (!(role === 'melee' || role === 'tank') || !squalls.some((s) => t > s + 2 && t < s + 12)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    for (const t of rimes) cast(t - 1, t, 'Rime Slam'); for (const t of spikes) casts.push([t, 'done', 'Stalagmite Upheaval', 0, null]); for (const t of tosses) casts.push([t, 'done', 'Snowlder Toss', 0, null]); for (const s of squalls) { casts.push([s, 'done', 'Frigid Squall', 0, null]); cast(s + 10, s + 11, 'Furious Smash'); } casts.sort((a, b) => a[0] - b[0]);
    for (let t = 2, k = 0; t < LEN; t += 2.3, k++) if (!out(t)) hurt.push(k % 4 === 3 ? [t, 0, 1793, spell('Rime Slam'), 0, 0] : [t, 0, 900 + 700 * R.hash(t), 0, 0, 0]);
    for (const s of squalls) for (let k = 0; k < 4; k++) G.CREW.forEach((_, i) => hurt.push([s + 3 + k * 2 + i * .02, i, 520, spell('Blizzard'), 0, 0]));
    // whom the stalagmites came for, and who got it wrong: one at every other boulder, two in a Smash
    spikes.forEach((t, i) => { hurt.push([t + .75, G.boss.early ? [7, 3, 9, 5, 2, 8, 4, 6][i % 8] : 2 + i % 3, /* before the nerfs they came down on everybody alike: 7 to 13 hits each in a kill */ 1170, spell('Stalagmite Upheaval'), 0, 0], [t + 2.7, 5 + (i * 2) % 5, 1170, spell('Stalagmite Upheaval'), 0, 0]); }); tosses.forEach((t, i) => { if (i % 2) hurt.push([t + 1.8, 5 + (i * 3) % 5, 3100, spell('Snowlder Toss'), 0, 0]); }); squalls.forEach((s, i) => { for (const n of [3 + i, 9 - i]) hurt.push([s + 11, n, 2600, spell('Furious Smash'), 0, 0]); });
    return { id: 'chillhowl', name: 'Chillhowl', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Chillhowl', max: NOW.max, from: 0, to: LEN, died: true, at: rows(bossAt, (t) => { const [x, z] = bossAt(t); return Math.atan2(z - 40, -10 - x) + PI; }) }], raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras: [] };
  },

  // A slow kill: his last round of 51 seconds comes again from where he stands, turned so that he is taken to clean ground.
  lap(P, end, at) {
    const from = Math.max(5, end - ROUND), rows = P.units[0].at, A = at(rows, from), E = at(rows, end), snow = P.casts.filter((q) => q[2] === 'Furious Smash' && q[1] === 'done' && q[0] <= end).map((q) => at(rows, q[0])), laps = [], path = rows.filter((r) => r[0] >= from && r[0] <= end);
    const put = (o, a, r) => { const c = Math.cos(a), s = Math.sin(a), x = r[1] - A[1], y = r[2] - A[2]; return [r[0], o[0] + x * c - y * s, o[1] + x * s + y * c]; }, own = snow.filter((r) => r[0] >= from), old = snow.map((r) => [r[1], r[2]]);
    const tight = (X, Y) => { const x = X - P.c[0], z = P.c[1] - Y; return Math.max(0, Math.hypot(x, z) - 36) + SOLID.reduce((s, [a, b, r]) => s + Math.max(0, r + 12 - Math.hypot(x - a, z - b)), 0); };
    for (let k = 0, o = [E[1], E[2]], was = 0; k < 9; k++) {
      let best = null; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, last = put(o, a, E), turn = Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))), cost = turn * .4 + path.reduce((s, r, n) => (n % 4 ? s : s + tight(...put(o, a, r).slice(1))), 0) / path.length * 4 + tight(last[1], last[2]) + old.reduce((s, q) => s + Math.max(0, 28 - Math.hypot(q[0] - last[1], q[1] - last[2])), 0); if (!best || cost < best.cost) best = { cost, a, last }; }
      laps.push({ o, a: best.a }); for (const r of own) old.push(put(o, best.a, r).slice(1)); o = [best.last[1], best.last[2]]; was = best.a;
    }
    return { from, gap: 0, move: (r, k) => { const { o, a } = laps[Math.min(k, laps.length - 1)], q = put(o, a, r); return [q[0], q[1], q[2], r[3] + a, ...r.slice(4)]; } };
  },
  prepare({ P, D, plan, me, LEN, MORE, again, wrong, name, done, start, victims }) {
    D.units = P.units.map((u, i) => (i ? { ...u, name: 'left out', hide: true } : { ...u, to: LEN + MORE, died: false, at: again(u.at, true) })); D.auras = [];
    const row = (l, t) => { let i = 0; while (i < l.length - 1 && l[i + 1][0] <= t) i++; return l[i]; }, off = (a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    // A boulder that hit nobody was meant for whoever he looked at: the log doesn't say.
    const tossed = done('Snowlder Toss').sort((a, b) => a - b), throws = tossed.filter((t, i) => t - tossed[i - 1] > .8 && t - tossed[i - 1] < 2.5), landed = wrong.filter((h) => name(h) === 'Snowlder Toss'), facing = (t) => { const b = row(D.units[0].at, t); let best = 0, low = 9; D.raid.forEach((r, i) => { const p = row(r.at, t), x = p[1] - b[1], y = p[2] - b[2], a = off(Math.atan2(y, x) - b[3]); if (Math.hypot(x, y) > 9 && a < low) { low = a; best = i; } }); return best; };
    plan.loose = P.raid.every((r) => r.made); plan.tosses = throws.map((t) => { const l = landed.filter((h) => throws.findLast((q) => q < h[0] - .9) === t && h[0] < t + 4).map((h) => h[1]); return { t, who: l.includes(me) ? me : l.length ? l[0] : facing(t), bad: l.filter((i) => i !== me) }; });
    // Stalagmites that hit at the same moment are one; two belong to a cast.
    const ups = done('Stalagmite Upheaval'), bursts = []; for (const h of wrong.filter((q) => name(q) === 'Stalagmite Upheaval').sort((a, b) => a[0] - b[0])) { const l = bursts.at(-1); if (l && h[0] - l.t < .08) l.who.push(h[1]); else bursts.push({ t: h[0], who: [h[1]] }); }
    plan.spikes = ups.map((t, n) => { const l = bursts.filter((q) => q.t > t + .3 && q.t < t + 5.5 && !(ups[n + 1] < q.t - .3)).slice(0, 2).map((q) => q.who.find((i, k) => q.who.indexOf(i) !== k) /* hit by both parts: it came for them */ ?? q.who.find((i) => i !== me) ?? me); while (l.length < 2) l.push(-1); return { t, who: l }; });
    // Before the nerfs each one went for anybody alike, tanks too: two in ten raiders a cast, the player no less than the others. A practice pull can't say whom.
    if (G.boss.early && P.raid.every((r) => r.made)) for (const q of plan.spikes) q.who = [-1, -1];
    plan.smashes = done('Furious Smash').map((t) => ({ s: start('Furious Smash', t), t, bad: victims('Furious Smash', t - .3, t + .4) })); plan.squalls = done('Frigid Squall').map((t) => ({ t, e: Math.min(t + 10.2, plan.smashes.find((q) => q.s > t)?.s ?? 1e9) }));
    G.sorer(plan, P, { Melee: 1.48, Blizzard: FIRST.cold / NOW.cold });
    return /^Snowlder Toss$/;
  },

  sim(g, { wound, wrong, thrown, near, living, clumsy, pos, tell, any }) {
    const R = REPLAY, { cl, lerp } = R, N = nums(), { F, plan, me } = g, { units, raid } = F, boss = units[0], soak = () => .74 + Math.random() * .26, dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
    const reset = () => {
      H = null;
      g.tosses = plan.tosses.map((q) => ({ ...q })); g.spikes = plan.spikes.map((q) => ({ ...q, up: null })); g.smashes = plan.smashes.map((q) => ({ ...q })); g.squalls = plan.squalls.map((q) => ({ ...q, n: 0 }));
      boss.acts.push(...g.tosses.map((q, i) => ({ act: i % 2 ? 'throwL' : 'throwR', t: q.t }))); boss.acts.sort((a, b) => a.t - b.t);
    };
    const squall = (t) => g.squalls.find((q) => t >= q.t && t < q.e);
    // ---- a made-up pull without a tank who plays: the raid goes by the player ----
    // No log says where anybody stands, so from four seconds on the places are made here. In the Squall the tank runs out towards the player, and once the Smash is down he takes him that way out of the snow. The melee stand
    // round him near where the player does, run when the player runs or when they have to, and go back in with him. Casters and healers keep their place until he is too close to it or it is under snow.
    // H = { x, z, f, v, d: him, who: has him, arc: the middle of where the melee stand, as an angle round him, pull: { q, s, x, z, a }: a way out that is going on, left: since when the player is out of reach in it, at: [i] = where the others go to }
    let H = null; const ours = !!plan.loose && raid[me].role !== 'tank', hash = R.hash, angle = (p, q) => Math.atan2(q.z - p.z, q.x - p.x), turned = (a) => Math.atan2(Math.sin(a), Math.cos(a)), from = (p, a, r) => ({ x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r }), OUT = 27, FAR = 38;
    const inSnow = (x, z, r = SMASH + 1.6) => g.smashes.some((q) => q.hit && Math.hypot(q.x - x, q.z - z) < r), inStone = (x, z, r = 1.6) => SOLID.some(([a, b, w]) => Math.hypot(a - x, b - z) < w + r) || Math.hypot(x, z) > den(x, z) - 2.5 - r || z < NORTH + r, clean = (p) => !inSnow(p.x, p.z) && !inStone(p.x, p.z);
    // One step of his towards a place, round what stands in the den
    function walk(to, v, dt) { const d = dist(H, to), step = Math.min(d, v * dt), a = angle(H, to), k = [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6].map((w) => w * (H.side || 1)).find((w) => { const p = from(H, a + w, Math.min(d, 2)); return !inStone(p.x, p.z, 1); }) ?? 0; if (k) H.side = k < 0 ? -1 : 1; Object.assign(H, from(H, a + k, step)); }
    // Which way out: the player's, or the nearest to it where he ends on clean ground with room round him, 28 yards from older snow
    function wayOut(o, want, now) {
      const P = g.P, apart = !P.dead && raid[me].role !== 'melee'; let best = want, low = 1e9;
      for (let n = -12; n < 12; n++) {
        const a = want + n * PI / 12, e = from(o, a, FAR - 7.7); let cost = Math.abs(n) * PI / 12 + (now === null ? 0 : Math.abs(turned(a - now)) * .3); for (let r = 10; r <= FAR; r += 4) { const p = from(o, a, r); if (inStone(p.x, p.z)) cost += 2; if (inSnow(p.x, p.z)) cost += .5; }
        for (const [x, z, r] of SOLID) cost += Math.max(0, r + 9 - Math.hypot(e.x - x, e.z - z)) * .25; cost += Math.max(0, Math.hypot(e.x, e.z) - den(e.x, e.z) + 13) * .25 + Math.max(0, NORTH + 12 - e.z) * .25; for (const q of g.smashes) if (q.hit && dist(q, o) > 1) cost += Math.max(0, SMASH + 9 - dist(e, q)) * .3; if (apart) cost += Math.max(0, 18 - dist(e, P)) * .15; if (cost < low) { low = cost; best = a; }
      } return best;
    }
    const wayOfMine = (i, n) => { const o = H.pull, P = g.P, a = o.a + (P.dead || dist(P, o) < 3 ? 0 : cl(turned(angle(o, P) - o.a), -.9, .9)) /* the player's side, but not where the snow would lie between them and him */, w = (n % 2 ? -1 : 1) * (.3 + (n >> 1) * .3); return [w, -w, w * 2, -w * 2, w * 3, -w * 3].map((k) => from(o, a + k, SMASH + 5)).find(clean) || from(o, o.a + w, SMASH + 5); };
    const late = (i) => hash(i * 3.7 + (H.pull ? H.pull.s.t : 0)), follows = (i, t) => H.left !== null && t > H.left + .2 + late(i) * .8; // the player has run, and now so do they
    function lead(t, dt) {
      if (!ours || t < 4) return; if (g.over) { if (H) H.v = 0; return; } const P = g.P, b = g.boss; if (!H) { H = { x: b.x, z: b.z, f: b.f, v: 0, d: b.d || 0, who: -1, arc: null, pull: null, left: null, at: [] }; }
      const up = g.mates.filter((m) => m.i !== me && !m.dead && m.wx !== undefined), role = (m) => raid[m.i].role; for (const m of up) { const p = H.at[m.i] || (H.at[m.i] = { to: { x: m.wx - m.ox, z: m.wz - m.oz } }); p.x = m.wx; p.z = m.wz; }
      if (H.who < 0 || (H.who === me ? P.dead : g.mates[H.who].dead) || H.who === me) { const q = up.find((m) => role(m) === 'tank') || up.find((m) => role(m) === 'melee') || (P.dead ? up[0] : null); H.who = q ? q.i : me; }
      // the way out
      const s = squall(t); if (s && (!H.pull || H.pull.s !== s)) { H.pull = { s, q: g.smashes.find((q) => q.t > s.t && q.t < s.t + 14), x: H.x, z: H.z, a: null, next: t }; H.left = null; }
      const o = H.pull, hit = o && (o.q ? o.q.hit : t >= o.s.e), gone = o ? dist(H, o) : 0, hp = pos(H.who);
      if (o) {
        if (t >= o.next && gone < 10) { o.next = t + .25; o.a = wayOut(o, !P.dead && dist(P, o) > 3 ? angle(o, P) : o.a ?? angle(o, hp), o.a); } if (!P.dead && dist(P, o) > G.boss.reach + 2) H.left ??= t; else H.left = null;
        if (hit && (gone > FAR - 12 && !H.v || t > (o.q ? o.q.t : o.s.e) + 14)) { H.pull = null; settle(up.filter((m) => role(m) !== 'melee' && role(m) !== 'tank')); }
      }
      // he: still in his Squall and until the Smash is down, then after whoever has him
      const stands = s || o && o.q && t < o.q.t + .5, d = dist(H, hp); H.go = !stands && d > (H.go ? 7.7 : G.boss.reach - .6); H.v = 0; if (H.go) { walk(hp, 8.5, dt); H.v = 8.5; H.d += 8.5 * dt; } if (!stands && d > 1) H.f = R.turn(H.f, Math.atan2(-(hp.z - H.z), hp.x - H.x), Math.min(1, dt * 6));
      // round him, near the player, never in front of him. f turns the other way than the angles here.
      const nose = -H.f, mine = !P.dead && dist(P, H) < G.boss.reach + 3 ? turned(angle(H, P) - nose) : PI, mid = Math.abs(mine) < 1.9 ? 1.9 * (mine < 0 ? -1 : 1) : mine; if (H.arc === null) H.arc = mid; const off = turned(mid - H.arc); if (Math.abs(off) > .6) H.turns = true; if (H.turns) { H.arc = turned(H.arc + Math.sign(off) * Math.min(Math.abs(off), 1.5 * dt)); if (Math.abs(off) < .05) H.turns = false; }
      let n = 0, k = 0; for (const m of up) {
        const i = m.i, r = role(m), p = H.at[i]; let to = null, v = s ? 4.2 : 7; const no = r === 'melee' ? n++ : r === 'tank' ? k++ : 0;
        if (i === H.who) { if (o) to = from(o, o.a, hit ? FAR : OUT); else if (dist(p, H) > G.boss.reach) to = H; }
        else if (r === 'tank') to = o && !(hit && gone > 15) ? from(o, o.a + .3, hit ? FAR : OUT) : from(H, nose + 1.3, 6.5);
        else if (r === 'melee') { const runs = o && !hit && (follows(i, t) || o.q && t > o.q.t - 5 - late(i) * 1.2); if (o && hit && gone < 6) to = null; else if (runs) to = wayOfMine(i, no); else { let a = H.arc + (no % 2 ? -1 : 1) * (.45 + (no >> 1) * .45); a = turned(a); if (Math.abs(a) < 1.3) a = turned(H.arc - (a - H.arc) * 1.5); const r = 6.6 + i % 3 * .5; to = [0, .5, -.5, 1, -1, 1.5, -1.5, 2, -2].map((w) => from(H, nose + a + w, r)).find(clean) || from(H, nose + a, r); } }
        else to = p.home || null;
        if (to) p.to = { x: to.x, z: to.z }; p.pace = v; if (!m.fly) { m.ox = p.x - p.to.x; m.oz = p.z - p.to.z; } /* they go on from where they are (steps.js) */
      }
    }
    // Those who stand off look for a place once he has come to rest: theirs, if it still does
    function settle(l) { const taken = []; for (const m of l) { const p = H.at[m.i], fits = (q) => clean(q) && !taken.some((w) => dist(w, q) < 4); let best = null, low = 1e9; if (fits(p) && dist(p, H) > SMASH + 4 && dist(p, H) < 34) best = { x: p.x, z: p.z }; else for (let a = 0; a < 2 * PI; a += PI / 12) for (const r of [25, 28, 31]) { const q = from(H, a, r), c = dist(p, q) + (fits(q) ? 0 : 60); if (c < low) { low = c; best = q; } } p.home = best; taken.push(best); } }
    const seat = (i, t) => { const l = F.at(raid[i].g, t), p = H && H.at[i]; return p ? { ...l, ...p.to, pace: p.pace, f: Math.atan2(-(H.z - p.z), H.x - p.x) } : l; };
    // he turns to whom he throws at
    function where(t, p) {
      if (H) Object.assign(p, { x: H.x, z: H.z, f: H.f, v: H.v, d: H.d });
      for (const q of g.tosses || []) if (q.aim && t > q.t - .6 && t < q.t + .4) { const w = q.out ? q : pos(q.who); p.f = R.turn(p.f, Math.atan2(-(w.z - p.z), w.x - p.x), cl((t - q.t + .6) / .35) * cl((q.t + .4 - t) / .25)); }
      return p;
    }
    // A raider hit by a stalagmite. Nobody can step out of it, so even the flawless are hit, but it kills none of them.
    const struck = (i, n) => { if (i === me) return wound(n * soak(), 'Stalagmite Upheaval', true); const m = g.mates[i], k = n * soak(); if (m.dead) return; if (g.spec.harm && g.spec.harm(i, k / Math.min(6500, raid[i].max), 'Stalagmite Upheaval', true)) return; tell({ mate: i, n: Math.round(k), name: 'Stalagmite Upheaval', big: true }); if (g.random) m.hurt = Math.min(g.flawless ? .6 : .97, m.hurt + k / raid[i].max); };
    function tick(t) {
      lead(t, g.dt || 0); const P = g.P, b = g.boss;
      for (const q of g.tosses) {
        if (!q.aim && t >= q.t - .7) { q.aim = true; const l = g.targets(BLAST + 1), far = l.filter((i) => dist(pos(i), b) > 12); if (g.random || !l.includes(q.who)) q.who = l.length ? any(far.length ? far : l) : me; }
        if (!q.out && t >= q.t) { q.out = true; const p = pos(q.who); q.x = p.x; q.z = p.z; q.from = { x: b.x + Math.cos(b.f) * 1.5, z: b.z - Math.sin(b.f) * 1.5 }; q.land = q.t + cl(dist(p, b) / 15, .9, 3); q.bad = g.flawless ? [] : clumsy(q, q.bad.length); if (near(P, q, BLAST)) g.asked('Snowlder Toss', { to: q.land + .05 }); }
        if (q.out && !q.hit && t >= q.land) { q.hit = true; if (near(P, q, BLAST)) { wound(3535 * soak(), 'Snowlder Toss', true); thrown(q, 11, .8); } for (const i of q.bad) { wrong(i, .55, 'Snowlder Toss'); const m = g.mates[i]; if (g.calm && !m.dead) { const d = dist(m, q) || 1; m.fly = { t, x: (m.x - q.x) / d * 9, z: (m.z - q.z) / d * 9 }; } } g.shake = { at: g.now, k: .45 }; }
      }
      for (const q of g.spikes) {
        if (!q.up && t >= q.t) { const l = g.targets(SPIKE + 1), picks = []; for (const i of q.who) { const free = l.filter((k) => !picks.includes(k)); if (!free.length) break; picks.push(g.random || !free.includes(i) ? any(free) : i); } q.up = picks.map((who) => ({ who, from: { x: b.x, z: b.z }, to: q.t + .15 + dist(pos(who), b) / 10 })); }
        for (const u of q.up || []) if (!u.hit && t >= u.to) { u.hit = true; const p = pos(u.who); u.x = p.x; u.z = p.z; for (const i of living()) { if (i === u.who) struck(i, N.spike[0]); if (i === u.who ? N.both : near(pos(i), u, SPIKE)) struck(i, N.spike[1]); } }
      }
      const s = squall(t); if (s) { const cold = near(P, b, PULL); if (cold && !s.asked) { s.asked = true; const q = g.smashes.find((w) => w.t > s.t); if (q) g.asked('Frigid Squall', { to: q.t + .05, by: ['Furious Smash'] }); } if (cold) P.ills.Blizzard = { from: s.t, to: s.e, art: 1279949 }; else delete P.ills.Blizzard; if (s.n < 4 && t >= s.t + 2 + s.n * 2) { s.n++; if (cold) wound(N.cold * soak(), 'Blizzard'); } }
      for (const q of g.smashes) {
        if (!q.hit && t >= q.t) { q.hit = true; q.x = b.x; q.z = b.z; if (near(P, q, SMASH)) wound(2977 * soak(), 'Furious Smash', true); for (const i of g.flawless ? [] : clumsy(q, q.bad.length)) wrong(i, .42, 'Furious Smash'); }
      }
      if (g.smashes.some((q) => q.hit && near(P, q, SMASH))) { const w = P.ills.Snowdrift || (P.ills.Snowdrift = { from: t, next: t + 2, every: 2, n: 1200, art: 12579, bare: true }); w.to = t + .08; }
    }
    function dangers(t) {
      const l = []; for (const q of g.tosses) if (q.out && !q.hit) l.push({ q, r: BLAST + 1.5, bad: q.bad, dare: { at: q.land, n: 3535, by: 'Snowlder Toss', r: BLAST, far: 9 } });
      for (const q of g.smashes) if (q.hit) l.push({ q, r: SMASH + 1, bad: [], cross: true }); else { const s = g.squalls.find((w) => w.t < q.t && w.t > q.t - 13); if (s && t >= s.t) l.push({ q: g.boss, r: ours ? lerp(5, SMASH + 2, cl((t - q.t + 5) / 4.2)) : lerp(5, SMASH + 2, cl((t - s.t) / 8.5)), bad: g.flawless ? [] : q.bad, dare: { key: q, at: q.t, n: 2977, by: 'Furious Smash', r: SMASH } }); }
      return l;
    }
    function keep(x, z, m) {
      for (const [a, b, r] of SOLID) { const d = Math.hypot(x - a, z - b), w = r + .7; if (d < w) { x = a + (x - a) * w / (d || 1); z = b + (z - b) * w / (d || 1); } }
      const d = Math.hypot(x, z), max = den(x, z) - 2.5 - m; if (d > max) { x *= max / d; z *= max / d; } return [x, Math.max(z, NORTH + m)];
    }
    // Frigid Squall drags whoever is near towards him: less against somebody who runs (in the logs the best runs gain 3.4 yards a second), and not at all in a jump.
    // That last is how it plays in the game; one raider in the logs kept gaining 4 to 6 yards a second, which running alone can't do.
    const drag = (t) => { const s = squall(t), P = g.P, b = g.boss, d = dist(P, b), k = P.v > 1 ? AGAINST : DRAG; return s && !P.air && d < PULL && d > 1.5 ? [(b.x - P.x) / d * k, (b.z - P.z) / d * k] : null; };
    // In the log all of them run as the Squall begins. Who dares stays at him, and runs for the Smash.
    const stay = (t) => { const s = squall(t) || g.squalls.find((w) => t >= w.t && t < w.t + 12), q = s && g.smashes.find((w) => w.t > s.t && w.t < s.t + 14); return q && t < q.t ? { key: q, from: s.t, at: q.t, r: SMASH, n: 2977, by: 'Furious Smash', drag: t < s.e ? DRAG : 0, ...(ours && H && H.pull && { out: (i) => (raid[i].role === 'melee' ? wayOfMine(i, i) : H.at[i] ? H.at[i].to : g.mates[i]), off: (i) => raid[i].role === 'melee' && follows(i, t) }), bad: g.flawless ? [] : q.bad } : null; };
    return { reset, where, ...(ours && { seat, walks: (i) => !!(H && H.at[i]) }), tick, dangers, stay, keep, drag, holds: (u, t) => !!squall(t), away: () => false, up: () => false, minor: () => false, busy: (t) => !G.boss.early /* on opening night they healed all through it, 1,000 to 1,500 a second */ && g.squalls.some((q) => t > q.t + 1 && t < q.e + 1.2), /* healers run from the Squall too, and nobody casts while running */ takes: () => 1, won: () => { g.tosses = g.tosses.filter((q) => q.hit); g.spikes = g.spikes.filter((c) => c.up); /* no boulder or stalagmite of his lands any more */ }, lit: () => new Set(),
      edge: (x, z) => { const d = Math.hypot(x, z); return d > den(x, z) - 9 || z < NORTH + 6 ? [x / d, z / d] : null; },
      ill: (i, t) => { if (i === me) return []; const m = g.mates[i], l = []; if (g.smashes.some((q) => q.hit && near(m, q, SMASH))) l.push(12579); if (squall(t) && near(m, g.boss, PULL)) l.push(1279949); if (raid[i].role === 'tank') l.push(1302609); return l; },
      casts: () => g.tosses.map((q) => ({ name: 'Snowlder Toss', from: q.t - 1.5, to: q.t })) };
  },

  // The boulders and the stalagmites, whose places are the game's; the Squall, the Smash, its Snowdrift and Rime Slam are drawn by the replay's own fight.js.
  view(g, { scene, marks, glow, dust }) {
    const T = THREE, { cl, ease, lerp, hash } = REPLAY, m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(), nothing = new T.Matrix4().makeScale(0, 0, 0);
    // In a replay whatever is between the camera and the middle of the room sinks away. Here one walks among it, so it stands, and the camera keeps in front of it.
    scene.traverse((m) => { if (m.isMesh && Object.hasOwn(m, 'onBeforeRender') && !m.calm) { const f = m.onBeforeRender, spot = { position: new T.Vector3() }; m.onBeforeRender = (r, s) => f(r, s, spot); } });
    const rock = new T.IcosahedronGeometry(1, 2); { const p = rock.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = .88 + .16 * Math.sin(x * 5 + y * 7) * Math.cos(z * 6 + x * 3); p.setXYZ(i, x * k, y * k, z * k); } rock.computeVertexNormals(); }
    const lot = (geo, color, n, o = {}) => { const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color, roughness: .9, flatShading: true, ...o }), n); m.castShadow = true; m.frustumCulled = false; scene.add(m); let at = 0; return { start() { at = 0; }, put(x, y, z, rx, ry, rz, sx, sy = sx) { if (at < n) m.setMatrixAt(at++, m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(rx, ry, rz)), s3.set(sx, sy, sx))); }, end() { for (let i = at; i < n; i++) m.setMatrixAt(i, nothing); m.instanceMatrix.needsUpdate = true; } }; };
    const cone = new T.ConeGeometry(.55, 1, 6); cone.translate(0, .5, 0); const snow = lot(rock, '#e8f1fa', 150), spikes = lot(cone, '#8b93ff', 100, { emissive: '#241a66', emissiveIntensity: .75, roughness: .2 });
    function draw(t, ctx) {
      snow.start(); spikes.start(); const b = ctx.u[0];
      g.tosses.forEach((q, i) => {
        if (t < q.t - .6 || t > (q.land || 1e9) + 2.4) return; const o = q.from || { x: b.x + Math.cos(b.f) * 1.5, z: b.z - Math.sin(b.f) * 1.5 }, to = q.out ? q : o, u = q.out ? (t - q.t) / (q.land - q.t) : 0, k = cl(u);
        if (u < 1) { snow.put(lerp(o.x, to.x, k), lerp(9.5, .8, k) + Math.sin(k * PI) * 9 - (t < q.t ? 3 * cl((q.t - t) * 1.5) : 0), lerp(o.z, to.z, k), t * 5, 0, t * 4, 1.75 * ease((t - q.t + .6) / .35)); if (u > 0) { marks.put(q.x, q.z, BLAST, 0, '#ff5a36', ease((t - q.t) * 5), k); for (let j = 1; j < 14; j++) { const w = k - j * .012; if (w > 0) dust.put(lerp(o.x, q.x, w), lerp(9.5, .8, w) + Math.sin(w * PI) * 9 + (hash(j) - .5), lerp(o.z, q.z, w) + (hash(j + .5) - .5), 1.8 - j * .08, '#f0f7ff', .4 - j * .025); } } return; }
        const s = t - q.land; for (let j = 0; j < 18; j++) { const a = hash(j + i * 9) * 6.283, v = 3 + hash(j + .3) * 7, y = (4 + hash(j + .6) * 7) * s - 11 * s * s, r = s < .95 ? s * 8 + j : j; snow.put(q.x + Math.cos(a) * v * Math.min(s, .95), Math.max(.15, y), q.z + Math.sin(a) * v * Math.min(s, .95), r, r * 1.7, 0, (.25 + hash(j + .8) * .45) * (1 - ease((s - 1.6) / .8))); }
        if (s < 1.1) { marks.put(q.x, q.z, 7, 4, '#ffffff', 1.1 * (1 - s / 1.1), ease(s * 1.6)); for (let j = 0; j < 120; j++) { const a = hash(j) * 6.283, v = 3 + hash(j + .3) * 9; dust.put(q.x + Math.cos(a) * v * s, .4 + (2 + hash(j + .6) * 8) * s - 8 * s * s, q.z + Math.sin(a) * v * s, .7 + hash(j + .1) * 1.2, '#f2f8ff', .8 * (1 - s / 1.1)); } }
      });
      // Nothing warns of the stalagmites in the game, so only the hints do here: whom they fly at.
      for (const c of g.spikes) for (const q of c.up || []) { if (!q.hit) { const p = ctx.p[q.who]; if (g.over !== 'won') marks.hint(p.x, p.z, SPIKE, 0, '#8b93ff', .8, cl((t - c.t) / (q.to - c.t))); continue; } const s = t - q.to; if (s < 0 || s > 2.6) continue; const up = ease(s / .13) * (1 + .15 * Math.exp(-s * 6) * Math.sin(s * 30)) * (1 - ease((s - 1.7) / .8));
        for (let i = 0; i < 11; i++) { const a = i * 2.4 + q.to, r = i ? 1 + (i % 5) * .75 : 0, h = i ? 2 + hash(i + q.to) * 2.4 : 5.6; spikes.put(q.x + Math.cos(a) * r, -.1, q.z + Math.sin(a) * r, Math.sin(a) * r * .13, 0, -Math.cos(a) * r * .13, 1 + h * .12, Math.max(.001, h * up)); }
        if (s < .8) { marks.put(q.x, q.z, 6.5, 4, '#cdb0ff', 1.2 * (1 - s / .8), ease(s * 2)); for (let i = 0; i < 60; i++) { const a = hash(i) * 6.283, v = 2 + hash(i + .3) * 6; glow.put(q.x + Math.cos(a) * v * s, (4 + hash(i + .5) * 9) * s - 11 * s * s, q.z + Math.sin(a) * v * s, .55, '#c9b2ff', 1 - s / .8); } } }
      snow.end(); spikes.end();
    }
    // How far behind the player the camera can go before a pillar or the wall of the den is in the way.
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x, z) > den(x, z) - 1 || z < NORTH - 3 || SOLID.some(([a, b, r]) => Math.hypot(x - a, z - b) < r + 1)) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    // The replay draws the Smash and its snow where the log had him. Here they belong where he really came down.
    const { F } = g, logs = F.casts.filter((q) => q.name === 'Furious Smash').map((q) => ({ t: q.to, p: F.at(F.units[0].g, q.to) })), drawn = F.effects.own || F.effects, place = (x, z) => { const l = logs.find((q) => q.p.x === x && q.p.z === z), q = l && (g.smashes || []).find((w) => Math.abs(w.t - l.t) < .2); return q ? (q.hit ? q : g.boss) : null; };
    F.effects = Object.assign((t, ctx, kit) => { let dx = 0, dz = 0; const marks = Object.create(kit.marks), dust = Object.create(kit.dust); marks.put = (x, z, ...o) => { const q = place(x, z); if (q) { dx = q.x - x; dz = q.z - z; return kit.marks.put(q.x, q.z, ...o); } return kit.marks.put(x, z, ...o); }; dust.put = (x, y, z, r, c, ...o) => (c === '#eef6ff' || c === '#d9efff' ? kit.dust.put(x + dx, y, z + dz, r, c, ...o) : kit.dust.put(x, y, z, r, c, ...o)); drawn(t, ctx, { ...kit, marks, dust }); }, { own: drawn });
    return { draw, reach };
  },
};
G.twin('chillhowl', { unseen: { rest: 450 }, stout: [NOW.max, FIRST.max], tank: { ...G.BOSSES.chillhowl.tank, blows: { Chillhowl: { every: 2.2, n: 4300 } } } });
})(globalThis.GAME = globalThis.GAME || {});
