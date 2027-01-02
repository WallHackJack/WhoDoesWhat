// Tracker Stillwind: everything only he does (what a boss's file has to have is said in sonya.js). His times and who was hit come from the pull, the rest is worked out live.
// Out of the one kill there is a log of (20 raiders, 1,613,704 health, 2:35), before resistances unless it says otherwise, and the guides of encompass.tools, Method and Icy Veins (G):
//   His blade changes every 46 seconds, fire first. Fire: Burning Blade, 3,573 to everybody within 5 yards of the tank, every 6 to 14 seconds. Frost: Chilling Blade on the tank, 421 every 2 seconds for each stack.
//   Multi-Shot (fire): half a second's cast, he turns to one raider and stays that way, and 1.7 seconds later the first of four volleys, a second apart: 1,340 to everybody in a cone of 60 degrees, 870 on leather.
//   Serrated Barb: five of twenty, wherever they are: 2,100, and 850 every 3 seconds for 15.
//   Freezing Arrow (frost): two arrows, one always at the tank, one at somebody far off: 1,302 within 2.6 yards, and a trap. 4.7 seconds after it landed it is armed: whoever comes within 3 yards sets it off for all within 3 yards, 1,980 and frozen for
//   6 seconds. Then there are 9 yards of ice for a minute: 169 every 2 seconds and 35% slower (G).
//   Howling Wind (frost): 3 seconds' cast. 2.5 yards a second for 7 seconds, then a gust of about 18 yards a second for 2.3. Ice takes more than half of it, whoever is frozen isn't moved. It blows towards the edge the plateau has in the south, southeast
//   or east, and who goes over it is dead (G). Twice it was the east, once the south.
//   Pierce Armor is the tank's: 75% of the armor gone for 15 seconds (G), though the log's tank was hardly hit harder then, so it is a quarter more here. Enrage under 15% health: 15% faster.
// Guesses: how far off the edge is (raiders were 42 yards out and came back), which way the third wind blows, whom a Multi-Shot is for (the log shows only who was in it), three Barbs for a raid of ten.
// Before the nerf of Dec 16 (FIRST): out of one wipe of Dec 15, 54 seconds long, and Blizzard's notes, which agree with it: 2,305,292 health, blows of 5,060 and 2,530, Multi-Shot 1,245 on leather, Barbs 2,720 and then 1,185 on three raiders of ten instead of a quarter, from 11 seconds on and every 31.6.
//   Biting Chill: from the first second on everybody suffers 146 every 3 seconds. That wipe ended after 54 seconds and had it to the last; that it is over then is our pick.
//   Thrash (two blows at once) is in the notes, how often is a guess: every 16 seconds.
(function (G) {
'use strict';
const PI = Math.PI, ENC = 3343, ROUND = 92.2, CONE = .54, EDGE = 50, ARC = [-3.45, -1.15], LIGHT = 2.45, GUST = 18, HELD = .45, SLOW = .65, TRAP = 3.2, ICE = 9, YOU = .35;
const NOW = { volley: 870, share: .135, barb: 2050, bleed: 850, sore: .32, many: 1 / 4 }, FIRST = { volley: 1245, share: .19, barb: 2720, bleed: 1185, sore: .42, many: .3, chill: 146 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
const WAYS = [[-1, 0], [-Math.SQRT1_2, Math.SQRT1_2], [0, 1]]; // south, southeast, east
// The side on which the plateau breaks off, as in replay/fights/stillwind/fight.js
const open = (x, z) => { let a = Math.atan2(-z, x); if (a > PI / 2) a -= 2 * PI; return a > ARC[0] && a < ARC[1]; }, over = (x, z) => open(x, z) && Math.hypot(x, z) > EDGE + .6;

(G.BOSSES = G.BOSSES || {}).stillwind = {
  enc: ENC, id: 'stillwind', name: 'Tracker Stillwind', raid: 'Hyjal Summit', files: [], reach: 6.5, dist: 20, stands: [0, 0],
  // he has a blade in each hand: 4,300 and 2,150, both every 2 seconds
  tank: { blows: { 'Tracker Stillwind': { every: 2, n: 4300 } }, slams: { 'Left hand': { by: 'Tracker Stillwind', name: 'Melee', every: 2, n: 2150, first: 1.2 } }, magic: /Blade|Freezing/, heal: 1.85 },
  live: /^(Multi-Shot|Serrated Barb|Freezing Arrow|Burning Blade)$/, sure: /^Serrated Barb$/, avoid: /^Freezing Trap$/, unseen: { tanks: 170, rest: 20 }, after: { 'Serrated Barb': { n: 850, every: 3, len: 15 } }, // for healers (healing.js)
  from: { Falling: 'The plateau' },
  colors: { 'Multi-Shot': '#ffd08a', 'Serrated Barb': '#ff4a4a', 'Freezing Arrow': '#6fd0ff', 'Howling Wind': '#a8f0e4' },
  art: { 'Multi-Shot': 2643, 'Serrated Barb': 1287976, 'Freezing Arrow': 1240047, 'Freezing Trap': 14311, 'Burning Blade': 1294269, 'Chilling Blade': 1294273, 'Howling Wind': 439440, 'Pierce Armor': 11198, Falling: 130 },
  hint: (r, kind) => (kind === 1 && r < 4 ? true : undefined), // how near to a trap sets it off (hints.js)
  ground: (x, z) => (over(x, z) ? -80 : 0),

  // A pull nobody ever did, for a browser without one: his own timings. Which way the wind blows is drawn anew each time.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 158, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const shots = [10.6, 31.3, 102.8, 123.5], barbs = [15.9, 61.6, 82.2, 108.1, 153.9], arrows = [53.1, 70, 89.5, 146.6], winds = [56.7, 85.8, 149], pierces = [61.6, 82.2, 153.9], fires = [6, 17.4, 24, 31.2, 37.8, 45.2, 92.1, 100.9, 109.7, 115.7, 121.8, 131.7], frost = [[45.8, 91.9], [138, LEN]];
    // he is taken off the ice after each wind
    const SPOTS = [[0, [4, -9]], [69, [7, 7]], [98.5, [-8, 0]], [131, [4, -9]]], bossAt = (t) => { let i = SPOTS.findLastIndex((s) => t >= s[0]); if (i < 0) i = 0; const k = i ? R.ease((t - SPOTS[i][0]) / 4.5) : 1, a = SPOTS[Math.max(0, i - 1)][1], b = SPOTS[i][1]; return [R.lerp(a[0], b[0], k), R.lerp(a[1], b[1], k)]; }, LOOK = 2.2;
    const rows = (at, f = () => 0) => { const o = []; for (let t = -1; t <= LEN; t += .5) o.push([t, ...put(...at(t)), f(t), 1]); return o; };
    const raid = G.crew((i, role) => {
      const home = (t) => { const [x, z] = bossAt(t), a = role === 'tank' ? LOOK + i * .6 : role === 'melee' ? LOOK + PI + (i - 3) * .75 : LOOK + PI + (i - 7) * .62, near = role === 'tank' ? 4 : 4.2, r = near === 4.2 && role !== 'melee' ? 15 + (i % 3) * 2.5 : near, px = x + Math.cos(a) * r, pz = z - Math.sin(a) * r, run = R.cl((3 - t) / 4);
        // for the wind everybody comes to where the tank's trap is
        const w = winds.find((s) => t > s - 1 && t < s + 15), k = w === undefined ? 0 : R.ease((t - w + 1) / 3.5) * (1 - R.ease((t - w - 12.8) / 2)), e = i * 1.9, tx = x + Math.cos(LOOK) * 4 + Math.cos(e) * 5, tz = z - Math.sin(LOOK) * 4 - Math.sin(e) * 5, hold = role === 'tank' || role === 'melee' ? 0 : k;
        return [R.lerp(R.lerp(px, tx, hold), x + 4 + (i % 4) * 3, run), R.lerp(R.lerp(pz, tz, hold), z + 15 + (i % 3) * 2.4, run)]; };
      return rows(home, (t) => { const [x, z] = home(t), [X, Z] = bossAt(t); return Math.atan2(-(Z - z), X - x); });
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], cast = (s, e, n) => casts.push([s, 'start', n, 0, null], [e, 'done', n, 0, null]);
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .85; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) if (!(role === 'ranged' && winds.some((s) => t > s + 9.5 && t < s + 12.5))) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    for (const t of shots) cast(t, t + .5, 'Multi-Shot'); for (const t of barbs) cast(t, t + .5, 'Serrated Barb'); for (const t of arrows) cast(t, t + 1, 'Freezing Arrow'); for (const t of winds) cast(t, t + 3, 'Howling Wind'); for (const t of pierces) casts.push([t, 'done', 'Pierce Armor', 0, 0]);
    casts.push([45.8, 'done', 'Frosted Armaments', 0, null], [91.9, 'done', 'Fiery Armaments', 0, null], [138, 'done', 'Frosted Armaments', 0, null]); casts.sort((a, b) => a[0] - b[0]);
    for (let t = 2, k = 0; t < LEN; t += 2, k++) { if (k % 3 !== 1) hurt.push([t, 0, 900 + 700 * R.hash(t), 0, 0, 0]); if (k % 3) hurt.push([t + .9, 0, 450 + 300 * R.hash(t + 1), 0, 0, 0]); } for (const [a, b] of frost) for (let t = a + 2, n = 0; t < b + 8 && t < LEN; t += 2, n++) hurt.push([t, 0, 360 * Math.min(6, 1 + n / 3.5 | 0), spell('Chilling Blade'), 0, 0]);
    for (const t of pierces) hurt.push([t, 0, 440, spell('Pierce Armor'), 0, 0]); for (const t of fires) hurt.push([t, 0, 2800, spell('Burning Blade'), 0, 0]);
    // whom the Barbs are for, and who got it wrong: one in every other Multi-Shot, somebody in melee burned twice
    barbs.forEach((t, n) => { for (let j = 0; j < 3; j++) { const i = 2 + (n * 3 + j * 3) % 8; hurt.push([t + .9, i, 2100, spell('Serrated Barb'), 0, 0]); for (let k = 1; k < 6 && t + .9 + k * 3 < LEN; k++) hurt.push([t + .9 + k * 3, i, 850, spell('Serrated Barb'), 0, 0]); } });
    shots.forEach((t, n) => { if (n % 2) for (let k = 0; k < 2; k++) hurt.push([t + 2.2 + k, 5 + n % 5, 880, spell('Multi-Shot'), 0, 0]); }); hurt.push([37.8, 3, 3000, spell('Burning Blade'), 0, 0], [109.7, 4, 3000, spell('Burning Blade'), 0, 0]);
    for (const w of winds) for (let t = w + 6; t < w + 12 && t < LEN; t += 2) G.CREW.forEach((_, i) => hurt.push([t + i * .03, i, 160, spell('Freezing Trap'), 0, 0]));
    return { id: 'stillwind', name: 'Tracker Stillwind', made: true, where: '', kill: true, len: LEN, c, room, units: [{ name: 'Tracker Stillwind', max: 1613704, from: 0, to: LEN, died: true, at: rows(bossAt, () => LOOK) }], raid, spells: S, hits, heals: [], hurt: hurt.sort((a, b) => a[0] - b[0]), casts, summons: [], chase: [], press: [], power: [],
      auras: [[-1, 'Fiery Armaments', 0, 45.8, 0, 0, []], [-1, 'Frosted Armaments', 45.8, 91.9, 0, 0, []], [-1, 'Fiery Armaments', 91.9, 138, 0, 0, []], [-1, 'Frosted Armaments', 138, LEN, 0, 0, []]] };
  },

  // A slow kill: his last 92 seconds, which is once round for him, come again. They begin where he stands and lead back to where the log had them.
  lap(P, end, at) { const from = Math.max(5, end - ROUND), A = at(P.units[0].at, from), E = at(P.units[0].at, end); return { from, gap: 0, move: (r) => { const k = 1 - REPLAY.ease((r[0] - from) / 9); return [r[0], r[1] + (E[1] - A[1]) * k, r[2] + (E[2] - A[2]) * k, ...r.slice(3)]; } }; },
  prepare({ P, D, plan, me, LEN, MORE, again, all, wrong, name, done, start, victims, at }) {
    D.units = P.units.map((u, i) => (i ? { ...u, name: 'left out', hide: true } : { ...u, to: LEN + MORE, died: false, at: again(u.at, true) })); plan.made = !!P.made;
    // His blade: what the log casts says when it changed, and it began with the other one
    const swaps = all.filter((c) => c[1] === 'done' && /^(Fiery|Frosted) Armaments$/.test(c[2])).map((c) => [c[0], c[2]]).sort((a, b) => a[0] - b[0]), list = swaps.length ? [[0, swaps[0][1] === 'Frosted Armaments' ? 'Fiery Armaments' : 'Frosted Armaments'], ...swaps] : [[0, 'Fiery Armaments']];
    plan.blades = list.map(([t, n], i) => ({ t, e: i + 1 < list.length ? list[i + 1][0] : LEN + MORE, fire: n === 'Fiery Armaments' })); D.auras = plan.blades.map((q) => [-1, q.fire ? 'Fiery Armaments' : 'Frosted Armaments', q.t, q.e, 0, 0, []]);
    const apart = (i, t) => { const b = at(D.units[0].at, t), p = at(D.raid[i].at, t); return Math.hypot(p[1] - b[1], p[2] - b[2]); }, far = (l, t, least = 0) => l.filter((i) => apart(i, t) > least).sort((a, b) => apart(b, t) - apart(a, t))[0] ?? -1, both = (n, a, b) => [...new Set(wrong.filter((h) => name(h) === n && h[0] >= a && h[0] <= b).map((h) => h[1]))];
    // whom he turned to: the one farthest off of those who were hit, else whoever he looked at
    const facing = (t) => { const b = at(D.units[0].at, t); let best = -1, low = .6; D.raid.forEach((r, i) => { const p = at(r.at, t), x = p[1] - b[1], y = p[2] - b[2], a = Math.abs(Math.atan2(Math.sin(Math.atan2(y, x) - b[3]), Math.cos(Math.atan2(y, x) - b[3]))); if (Math.hypot(x, y) > 9 && a < low) { low = a; best = i; } }); return best; };
    const once = (l, gap) => l.filter((t, i) => !i || t - l[i - 1] > gap);
    plan.shots = once(done('Multi-Shot'), 3).map((d) => { const s = start('Multi-Shot', d), hit = both('Multi-Shot', s, s + 6), who = far(hit, s + 1); return { s, t: s + 1.2, e: s + 5.2, who: who >= 0 ? who : facing(s + 3), bad: hit.filter((i) => i !== me) }; });
    plan.barbs = done('Serrated Barb').map((t) => ({ s: start('Serrated Barb', t), t, who: both('Serrated Barb', t - .05, t + 1.7) }));
    G.sorer(plan, P, { Melee: 1.18 }); if (G.boss.early && G.milder(P)) { const ends = LEN + MORE, l = plan.barbs, winds = done('Howling Wind'); plan.barbs = []; for (let t = 11; t < ends; t += 31.6) { const w = winds.find((s) => t > s - 3.5 && t < s + 9), at = w === undefined ? t : w + 9.5; plan.barbs.push({ s: at - .5, t: at, who: (l[plan.barbs.length] || { who: [] }).who }); } }
    plan.arrows = done('Freezing Arrow').map((t) => ({ s: start('Freezing Arrow', t), t, who: far(both('Freezing Arrow', t, t + 1.9), t, 9) }));
    plan.fires = once(wrong.filter((h) => name(h) === 'Burning Blade').map((h) => h[0]).sort((a, b) => a - b), .5).map((t) => ({ t, bad: victims('Burning Blade', t - .05, t + .3).filter((i) => D.raid[i].role !== 'tank') })); plan.pierces = done('Pierce Armor');
    return /^(Multi-Shot|Serrated Barb|Freezing Arrow|Pierce Armor|Enrage)$/;
  },

  sim(g, { wound, wrong, near, living, clumsy, pos, tell, roll, any }) {
    const R = REPLAY, N = nums(), { cl } = R, { F, plan, me } = g, { units, raid } = F, boss = units[0], L = F.parts, blown = L.winds.map((q) => ({ ...q })), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), role = (i) => raid[i].role, ways = (p, q) => Math.atan2(-(q.z - p.z), q.x - p.x), off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const BARBS = Math.max(3, Math.round(raid.length * N.many)), ice = (t) => L.traps.filter((q) => q.up !== undefined && t >= q.up && t < q.up + L.STAYS), iced = (p, t) => ice(t).some((q) => near(p, q, ICE)), wind = (t) => L.winds.find((q) => t >= q.t && t < q.e);
    const reset = () => {
      for (const l of [L.shots, L.ticks, L.barbs, L.traps, L.fires]) l.length = 0; L.furious.t = 1e9; L.winds.forEach((q, i) => Object.assign(q, blown[i], { set: false, asked: false, gust: false }));
      g.shots = plan.shots.map((q) => ({ ...q })); g.barbs = plan.barbs.map((q) => ({ ...q })); g.arrows = plan.arrows.map((q) => ({ ...q })); g.fires = plan.fires.map((q) => ({ ...q })); g.pierces = plan.pierces.map((t) => ({ t })); g.chill = { n: 0, next: 0 }; g.cold = 0; g.biting = 1; g.pierced = -99; g.mine = -1;
    };
    const fast = () => (L.furious.t <= g.t ? 1.15 : 1), fiery = (t) => (plan.blades.find((q) => t >= q.t && t < q.e) || {}).fire;
    // he stays turned the way he shoots, and looks where his wind goes
    const aimed = (t) => (g.shots || []).find((q) => q.f !== undefined && t >= q.s && t < q.e + .1);
    function where(t, p) { const q = aimed(t); if (q) p.f = R.turn(p.f, q.f, cl((t - q.s) / .4)); return p; }
    const act = (name, t, to) => boss.acts.push({ act: name, t, ...(to && { to }) }), here = () => ({ x: g.boss.x, z: g.boss.z });
    // Blown or walked over the edge: gone once they are well under it.
    const falls = (t) => { const P = g.P; if (P.dead || !over(P.x, P.z) || P.y > -6) return; const w = L.winds.find((q) => t >= q.t && t < q.e + 2.5); wound(99999, w ? 'Howling Wind' : 'Falling', true); };
    const freeze = (q, t) => {
      q.up = t; q.shut = true; g.shake = { at: g.now, k: .3 };
      for (const i of living()) { if (!near(pos(i), q, TRAP)) continue;
        if (i === me) { const P = g.P; wound(1650 * roll(), 'Freezing Trap', true); if (P.dead) return; P.held = { to: t + 6, why: "Can't do that while frozen", y: 0 }; P.ills.Frozen = { from: t, to: t + 6, art: 27868 }; tell({ me: true, word: 'Frozen', name: 'Freezing Trap', big: true }); }
        else { const m = g.mates[i]; m.root = t + 6; m.fly = m.lure = null; wrong(i, .26, 'Freezing Trap', true); tell({ mate: i, word: 'Frozen', name: 'Freezing Trap' }); } } };
    function tick(t) {
      const P = g.P, b = g.boss; falls(t);
      if (N.chill && t >= g.biting && t < 55) { g.biting = t + 3; if (!P.dead) { P.ills['Biting Chill'] = { from: t, to: t + 3.2, art: 1294273 }; wound(N.chill * roll(), 'Biting Chill', false, true); } if (g.H) for (const i of living()) if (i !== me) g.H.hurt(i, N.chill * roll(), 'Biting Chill'); }
      if (P.dead) return;
      if (t > 5 && L.furious.t > 1e8 && g.life(boss) < .15) { L.furious.t = t; act('rage', t); g.shake = { at: g.now, k: .7 }; }
      for (const q of g.shots) {
        if (q.f === undefined && t >= q.s) { const l = g.targets(12).filter((i) => i !== g.holder()), back = l.filter((i) => dist(pos(i), b) > 8), you = l.includes(me) && Math.random() < YOU; if (g.random || you || !l.includes(q.who)) { const w = you ? me : any(back.length ? back : l); if (w !== q.who) q.moved = true; q.who = w ?? me; }
          q.f = ways(b, pos(q.who)); q.o = here(); q.n = 0; q.bad = g.flawless ? [] : q.moved && !g.calm ? (q.who === me ? [] : [q.who]) : g.random ? clumsy({ ...pos(q.who), bad: q.bad }, Math.min(3, q.bad.length)) : q.bad; L.shots.push(q); for (let k = 1; k < 5; k++) L.ticks.push(q.t + k); act('multi', q.t, q.e); if (dist(P, b) > 1 && off(ways(b, P), q.f) < CONE) g.asked('Multi-Shot', { to: q.e + .05 }); }
        while (q.f !== undefined && q.n < 4 && t >= q.t + q.n + 1) { q.n++; const a = ways(q.o, P), d = dist(P, q.o); if (d > .8 && d < 46 && off(a, q.f) < CONE && g.holder() !== me) wound(N.volley * roll(), 'Multi-Shot', true); if (q.n < 3) for (const i of q.bad) wrong(i, N.share, 'Multi-Shot'); }
      }
      for (const q of g.barbs) {
        if (!q.on && t >= q.t) { const l = g.targets(), to = []; for (const i of g.random ? [] : q.who) if (l.includes(i)) to.push(i); while (to.length < Math.min(BARBS, l.length)) { const i = any(l.filter((k) => !to.includes(k))); to.push(i); } q.o = here(); q.on = to.map((who) => ({ who, land: t + .08 + dist(pos(who), b) / 38 })); act('barb', q.t); L.barbs.push({ t: q.t, o: q.o, to: q.on.map((w) => Object.assign(w, { end: w.land + 15 })) }); }
        for (const w of q.on || []) if (!w.hit && t >= w.land) { w.hit = true; if (w.who === me) { wound(N.barb * roll(), 'Serrated Barb', true); if (!P.dead) P.ills['Serrated Barb'] = { from: t, to: t + 15.1, next: t + 3, every: 3, n: N.bleed, art: 1287976 }; } else if (living().includes(w.who)) wrong(w.who, N.sore, 'Serrated Barb', !!g.H); }
      }
      for (const q of g.arrows) {
        if (!q.out && t >= q.t) { q.out = true; act('trap', q.t); const h = g.holder(), l = g.targets(ICE + 1).filter((i) => i !== h), back = l.filter((i) => dist(pos(i), b) > 9), second = g.random || !l.includes(q.who) || Math.random() < YOU ? (l.includes(me) && Math.random() < YOU ? me : any(back.length ? back : l)) : q.who;
          for (const who of [h, second]) { if (who === undefined || who < 0) continue; const p = pos(who), trap = { x: p.x, z: p.z, o: here(), s: q.t, t: q.t + Math.max(.17, dist(p, b) / 25) }; L.traps.push(trap); if (near(P, trap, 2.6) && who !== h) g.asked('Freezing Arrow', { to: trap.t + .05 }); } }
      }
      for (const q of L.traps) {
        if (!q.hit && t >= q.t) { q.hit = true; for (const i of living()) if (near(pos(i), q, 2.6)) { if (i === me) (g.tank ? g.tank.hit(0, 1302, 'Freezing Arrow', { magic: true }) : wound(1040 * roll(), 'Freezing Arrow', true)); else if (!g.flawless || g.H) wrong(i, .15, 'Freezing Arrow', !!g.H); } }
        if (q.up === undefined && t >= q.t + L.ARMS && living().some((i) => near(pos(i), q, TRAP) && !(i === me ? P.held && P.held.to > t : g.mates[i].root > t))) { const own = near(P, q, TRAP); freeze(q, t); if (P.dead) return; if (!own && near(P, q, ICE)) tell({ me: true, word: 'Ice', name: 'Freezing Trap' }); }
      }
      // Ice
      if (iced(P, t) && !P.air) { P.ills['Freezing Trap'] = { from: t, to: t + .2, art: 14311, bare: true }; if (t >= g.cold) { g.cold = t + 2; wound(155, 'Freezing Trap'); } }
      // The wind
      for (const q of L.winds) {
        if (!q.set && t >= q.s) { q.set = true; if (plan.made) { const w = any(WAYS); q.x = w[0]; q.z = w[1]; } act('wind', q.t); g.asked('Howling Wind', { to: q.t + 11.5, by: ['Falling'], one: true }); tell({ me: true, word: q.x < -.9 ? 'Wind to the south' : q.x < -.4 ? 'Wind to the southeast' : Math.abs(q.x) < .4 && q.z > 0 ? 'Wind to the east' : 'The wind is rising', name: '' }); }
        if (q.set && !q.gust && t >= q.b - .1) { q.gust = true; g.shake = { at: g.now, k: .8 }; }
        // the made-up raid stands on the ice and is moved all the same; in a log's fight the raiders' places have the wind in them already
        if (plan.made && t >= q.b && t < q.e) for (const m of g.mates) if (m.i !== me && !m.dead && m.root < t) { const v = iced(m, t) ? GUST * HELD : GUST - 1; m.ox += q.x * v * g.dt; m.oz += q.z * v * g.dt; }
      }
      // His blade. With the player as the tank it is rolled here.
      for (const q of g.fires) if (!q.hit && t >= q.t) { q.hit = true; const h = g.holder(); if (h === undefined || h < 0 || !fiery(t) || g.tank && g.far(0) > 8 && h === me) continue; const p = pos(h), on = [{ x: p.x, z: p.z }]; if (h === me) g.tank && g.tank.hit(0, 3573, 'Burning Blade', { magic: true }); else { if (g.H) g.H.hurt(h, 2700 * roll(), 'Burning Blade'); if (near(P, p, 5)) { wound(2950 * roll(), 'Burning Blade', true); on.push({ x: P.x, z: P.z }); } } for (const i of g.flawless ? [] : g.slips ? living().filter((i) => i !== me && raid[i].role !== 'tank' && near(pos(i), p, 8) && Math.random() < g.often(.1)) : q.bad) if (living().includes(i) && i !== h) { wrong(i, .43, 'Burning Blade'); on.push({ x: pos(i).x, z: pos(i).z }); } L.fires.push({ t, on, hits: [] }); }
      if (g.tank) { const has = g.holder() === me && g.far(0) < 8;
        if (!fiery(t) && has && t >= g.chill.next) { g.chill.next = t + 4 + Math.random() * 4; if (Math.random() < .85) { const w = P.ills['Chilling Blade']; g.chill.n = w ? Math.min(4, g.chill.n + 1) : 1; P.ills['Chilling Blade'] = { from: w ? w.from : t, to: t + 15.1, next: w ? w.next : t + 2, every: 2, n: 340 * g.chill.n, stacks: g.chill.n, art: 1294273 }; } }
        for (const q of g.pierces) if (!q.hit && t >= q.t) { q.hit = true; if (has && g.tank.hit(0, 1302, 'Pierce Armor') > 0 && !P.dead) { g.pierced = t + 15; P.ills['Pierce Armor'] = { from: t, to: t + 15, art: 11198 }; } } }
    }
    // Where the ice for the next wind comes from: if there is none near him, somebody sets off the trap closest to him, the second tank if there is one, else one of the melee. Not if the player is at it.
    function needed(t) {
      const w = L.winds.find((q) => t > q.s - 2 && t < q.b); if (!w || ice(t).some((q) => dist(q, g.boss) < 13)) return null; const q = L.traps.filter((q) => q.up === undefined && t > q.t && dist(q, g.boss) < 16).sort((a, c) => dist(a, g.boss) - dist(c, g.boss))[0]; if (!q) return null;
      const l = living().filter((i) => i !== me && i !== g.holder()), by = l.filter((i) => role(i) === 'tank')[0] ?? l.filter((i) => role(i) === 'melee').sort((a, c) => dist(pos(a), q) - dist(pos(c), q))[0] ?? l[0]; return by === undefined ? null : { q, by };
    }
    function dangers(t) {
      const l = [], n = needed(t), windy = L.winds.some((q) => t > q.s - 3 && t < q.e + .3);
      for (const q of g.shots) if (q.f !== undefined && t < q.e) for (const d of [7, 13, 20, 28]) l.push({ q: { x: q.o.x + Math.cos(q.f) * d, z: q.o.z - Math.sin(q.f) * d }, r: d * .58 + 1, bad: q.bad, slip: { key: q, at: q.e } });
      for (const q of L.traps) if (t > q.t + .4 && q.up === undefined) l.push({ q, r: TRAP + 1, bad: n && n.q === q ? [n.by] : [], anyhow: true });
      if (!windy) for (const q of ice(t)) for (const r of raid.keys()) if (/ranged|healer/.test(role(r)) && r !== me) l.push({ q, r: ICE + .7, bad: [], only: r, cross: true, slip: false });
      return l;
    }
    function keep(x, z, m) { const d = Math.hypot(x, z) || 1, cliff = open(x, z), max = cliff ? (m ? EDGE - m : 200) : L.field(Math.atan2(-z, x)) - 3 - m; return d > max ? [x * max / d, z * max / d] : [x, z]; }
    const drag = (t) => { const q = wind(t), P = g.P; if (!q) return null; const v = (t < q.b ? LIGHT : GUST) * (iced(P, t) ? HELD : 1); return [q.x * v, q.z * v]; };
    return { reset, where, tick, dangers, keep, drag, fast, soft: () => (g.pierced > g.t ? 1.25 : 1), pace: () => (iced(g.P, g.t) && !g.P.air ? SLOW : 1), holds: (u, t) => !!aimed(t), away: () => false, up: () => false, minor: () => false, busy: (t) => L.winds.some((q) => t > q.b && t < q.e + .8), takes: () => 1, lit: () => new Set(),
      won: () => { const t = g.won; for (const q of L.winds) if (q.e > t) q.e = Math.max(q.s, t); for (let i = L.ticks.length - 1; i >= 0; i--) if (L.ticks[i] > t) L.ticks.splice(i, 1); },
      edge: (x, z) => { const d = Math.hypot(x, z); return d > 40 ? [x / d, z / d] : null; },
      ill: (i, t) => { if (i === me) return []; const m = g.mates[i], l = []; if (iced(m, t)) l.push(14311); if (m.root > t) l.push(27868); if (L.barbs.some((q) => q.to.some((w) => w.who === i && t > w.land && t < w.end))) l.push(1287976); if (i === g.holder() && !fiery(t)) l.push(1294273); return l; },
      casts: () => [...g.shots.flatMap((q) => [{ name: 'Multi-Shot', from: q.s, to: q.t }, { name: 'Multi-Shot', from: q.t, to: q.e, channel: true }]), ...g.barbs.map((q) => ({ name: 'Serrated Barb', from: q.s, to: q.t })), ...g.arrows.map((q) => ({ name: 'Freezing Arrow', from: q.s, to: q.t }))] };
  },

  // All he does is drawn by the replay's own fight.js, out of the lists the game writes. Here: the edge, which shows itself when the wind blows or one comes near.
  view(g, { marks, glow, dust }) {
    const L = g.F.parts, { cl, ease, hash } = REPLAY;
    function draw(t) {
      const P = g.P, w = L.winds.find((q) => t > q.s && t < q.e + 1), r = Math.hypot(P.x, P.z), k = Math.max(w ? .9 : 0, cl((r - 30) / 12) * (open(P.x, P.z) ? 1 : 0)); if (k < .02) return;
      const mid = w ? Math.atan2(-w.z, w.x) : Math.atan2(-P.z, P.x), wide = w ? .55 : .4; for (let i = 0; i < 90; i++) { const a = mid + (i / 89 - .5) * 2 * wide, x = Math.cos(a) * EDGE, z = -Math.sin(a) * EDGE; if (!open(x, z)) continue; const u = (t * .7 + hash(i)) % 1, fade = 1 - Math.abs(i / 44.5 - 1); glow.put(x, .2 + u * 3, z, .9 * (1 - u) + .3, '#ff6a4a', k * (1 - u) * fade); glow.put(x, .15, z, 1, '#ff3a2a', k * .8 * fade); }
      // which way it blows, on the floor around the player
      if (w) { const s = (t * (t > w.b ? 2.4 : .9)) % 1; for (let i = 0; i < 3; i++) { const d = (i + s) * 3.2 - 1.5, x = P.x + w.x * d, z = P.z + w.z * d, f = Math.sin(cl((i + s) / 3) * Math.PI) * ease((t - w.s) * 2); for (let j = -5; j <= 5; j++) { const b = Math.abs(j) * .2; glow.put(x - w.x * b - w.z * j * .2, P.y + .15, z - w.z * b + w.x * j * .2, .5, '#8ff5e0', .75 * f); } } }
    }
    return { draw };
  },
};
{ const B = G.BOSSES.stillwind; G.twin('stillwind', { stout: [1613704, 2305292], after: { 'Serrated Barb': { n: FIRST.bleed, every: 3, len: 15 } }, art: { ...B.art, 'Biting Chill': B.art['Chilling Blade'] }, unseen: { tanks: 190, rest: 160 }, tank: { ...B.tank, blows: { 'Tracker Stillwind': { every: 2, n: 5060 } }, slams: { 'Left hand': { ...B.tank.slams['Left hand'], n: 2530 }, Thrash: { by: 'Tracker Stillwind', name: 'Thrash', every: 16, n: 5060, first: 8 } } } }); }
})(globalThis.GAME = globalThis.GAME || {});
