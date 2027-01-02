// Nythus the Dreambound: everything only he does (what a boss's file has to have is said in sonya.js). When he casts and how hard the raid hits come from the pull; whom it hits is worked out live.
// Out of the one kill we have a log of (Dec 29, 279 seconds, 20 raiders), before a raider's resistances:
//   2,663,470 health. He is rooted to the spot and never moves; melee stood 16 to 23 yards from his middle, the tanks up to 27. At a tenth of his health he gives up, and that is the win.
//   Rootbound Agony: 178 to everybody every 2 seconds from beginning to end (130 a raider on average, resists and all).
//   Emerald Lightning: 2 seconds of casting every 13 to 19, 1,900 to the raider farthest from him, 50 yards out nearly every time. The guides: it jumps on to whoever is within 12 yards, harder with each jump. In the log it never found a second one.
//   Breath of Decay: 3 seconds, every 16 to 21, a cone of 40 yards to the front: 4,466, and 60% more nature damage taken for 30 seconds, which adds up (6,431 came through on the second). The tanks take turns; 4 of 15 were resisted.
//   Crushing Brambles: at 0:33 and every 51 seconds, five raiders, tanks too. Stunned for 3 seconds and rooted until the brambles are dead (12,833 health each, 8 to 12 seconds here): 1,203 every 1.5 seconds. Crushing Embrace: 25 seconds of casting after the stun, then whoever is inside dies.
//   Unstable Dream: he gains 2 mana a second, and at full mana (0:52) casts for 5 seconds: everybody is thrown back 8 to 11 yards, and for 30 seconds all get their mana back (some 700 a second) and are 15% quicker. Once in a fight. Then Dreamless Waking: stunned for 10 seconds, double damage.
// The room's west has broken away: behind that edge is the pit he rises from, and who steps into it is dead. In the log nobody did. The others of the raid, leaps and charges stay on the land.
// Guesses: 10% harder with each jump, the Breath's width (60 degrees), three brambles and half his and their health in a raid of ten, how he turns from tank to tank, and that a tank who is alone steps out of every second Breath.
// Before the nerfs of Dec 15 and 16 (`nythus-first`): no log of ours has that, so all of it is inferred from Blizzard's notes by undoing each cut. Health a quarter more, blows a third more, Agony and Lightning two thirds more, brambles 18,333 health instead of 12,833, the Embrace 20 seconds instead of 25, and the brambles could be stunned.
// The brambles' own damage is the same: Blizzard took that cut back a day later. That a stun makes the Embrace start over is our guess.
(function (G) {
'use strict';
const PI = Math.PI, ENC = 3348, BX = 3.94, BZ = -28.86, TRUNK = 12, REACH = 28, JUMP = 12, HARDER = 1.1, CONE = .525, LONG = 40, VINE = 12833, ROUND = 50.75, MANA = 700, YOU = .25; // YOU: how often the brambles take the player whatever the log says, a choice of the game
const ART = { 'Emerald Lightning': 1270262, 'Breath of Decay': 1258572, 'Crushing Brambles': 9853, 'Crushing Embrace': 5116, 'Rootbound Agony': 1270260, 'Unstable Dream': 1270810, Falling: 134400 }, NAME = 'Nythus the Dreambound';
const NOW = { agony: 1, bolt: 1, vine: 1, embrace: 28, stuns: false }, FIRST = { agony: 1 / .6, bolt: 1 / .6, vine: 1 / .7, embrace: 23, stuns: true }, nums = () => (G.boss && G.boss.early ? FIRST : NOW); // embrace: with the 3 seconds of stun before it
const parts = () => REPLAY.fight.parts, pit = (x, z, more = .4) => { const L = REPLAY.fight && parts(), a = Math.atan2(-z, x); return !!L && !!L.open && L.open(a) && Math.hypot(x, z) > L.land(a) + more; }, many = (P) => (P.raid.length > 12 ? 5 : 3);

(G.BOSSES = G.BOSSES || {}).nythus = {
  tank: { blows: { [NAME]: { every: 3, n: 5600 } }, magic: /Agony|Lightning|Decay|Brambles|Embrace/, front: LONG + 2, heal: 1.25 },
  enc: ENC, id: 'nythus', name: NAME, raid: 'Hyjal Summit', files: [], reach: REACH, start: 21, dist: 28, from: { Falling: 'The pit', 'Crushing Brambles': 'Crushing Bramble', 'Crushing Embrace': 'Crushing Bramble' },
  colors: { 'Emerald Lightning': '#3dffa0', 'Breath of Decay': '#b5c93a', 'Unstable Dream': '#5affc0' }, art: ART,
  live: /^(Emerald Lightning|Breath of Decay|Crushing Brambles|Crushing Embrace)$/, sure: /^(Emerald Lightning|Breath of Decay|Crushing Brambles)$/, // for healers: aimed by the game itself; somebody always gets them
  hint: (r, kind, fill) => (kind === 5 && fill === 1 ? false : undefined), // the breath itself (hints.js)
  ground: (x, z, y) => (y !== undefined && pit(x, z) ? -80 : 0), // with y it is the player who asks: a log's raiders are off by a step now and then, and don't fall

  // A pull nobody ever did, for a browser without one: his own timings, ten raiders.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 245, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const bolts = [11.6, 27.3, 43.1, 62.9, 79.5, 103, 118.3, 131.6, 146.2, 160.7, 179, 198.4, 214.1, 232.7], rots = [16.2, 32.4, 49, 68.8, 100.5, 121.7, 139.9, 158.5, 176.3, 195.7, 218, 235.8], grows = [33, 84, 134.5, 185.9, 236.4], DREAM = 57.4, WAKE = 87.4, UP = 97.4;
    const on = (t) => (rots.filter((q) => q < t).length >> 1) % 2; // whose turn it is of the two tanks
    const raid = G.crew((i, role) => {
      const a = role === 'tank' ? 3.68 - i * .16 : role === 'melee' ? -1.2 + (i - 3) * .28 : i < 6 || i > 7 ? -1.2 + (i % 3) * .25 : i === 7 ? -1.28 : -.78, r = role === 'tank' ? 24 : role === 'melee' ? 18.5 : i === 7 ? 54 : i === 6 ? 43 : 22 + (i % 3) * 3;
      const o = []; for (let t = -1; t <= LEN; t += .5) { const k = R.ease((t - DREAM) / 1.7) * (1 - R.ease((t - DREAM - 2.4) / 1.6)) * 9, run = R.cl((3 - t) / 4) * (i === 7 || i === 6 ? 0 : 10), d = r + k + run, x = BX + Math.cos(a) * d, z = BZ - Math.sin(a) * d; o.push([t, ...put(x, z), Math.atan2(-(BZ - z), BX - x), 1]); } return o;
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], auras = [[-1, 'Unstable Dream', DREAM, WAKE, 1, -2, []], [-1, 'Dreamless Waking', WAKE, UP, 1, -2, []]], who = (k) => [0, 1, 2].map((j) => (k * 3 + j * 3 + 1) % 10);
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .84; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6) * (t > WAKE && t < UP ? 2 : 1)), 1, 0, 0, spell(main[cls] || 'Melee'), /melee|ranged/.test(role) && i % 3 !== 1 && grows.some((g) => t > g + 1.5 && t < g + 8.5) ? 1 : 0]); });
    const cast = (s, e, n, u = null) => casts.push([s, 'start', n, 0, null], [e, 'done', n, 0, u]);
    for (const t of bolts) { cast(t - 2, t, 'Emerald Lightning', 7); hurt.push([t, 7, 1750, spell('Emerald Lightning'), 0, 0]); } for (const t of rots) { cast(t - 3, t, 'Breath of Decay'); hurt.push([t, on(t), 4466 * (rots.indexOf(t) % 2 ? 1.6 : 1), spell('Breath of Decay'), 0, 0]); }
    casts.push([84.8, 'start', 'Breath of Decay', 0, null], [WAKE, 'done', 'Dreamless Waking', 0, null]); cast(52.4, DREAM, 'Unstable Dream'); casts.sort((a, b) => a[0] - b[0]);
    grows.forEach((t, k) => { for (const i of who(k)) { auras.push([i, 'Crushing Brambles', t, Math.min(LEN, t + 9.5), 0, -2, []]); for (let s = 1.5; s < 9.5 && t + s < LEN; s += 1.5) hurt.push([t + s, i, 1203, spell('Crushing Brambles'), 0, 0]); } });
    for (let t = 2; t < LEN; t += 2) G.CREW.forEach((_, i) => hurt.push([t + i * .01, i, 130, spell('Rootbound Agony'), 0, 0])); for (let t = 1; t < LEN; t += 3.1) if (!(t > WAKE && t < UP) && !rots.some((q) => t > q - 3 && t < q + .3)) if (R.hash(t * 7) > .33) hurt.push([t, on(t), 800 + 1300 * R.hash(t), 0, 0, 0]); hurt.sort((a, b) => a[0] - b[0]);
    return { id: 'nythus', name: NAME, where: '', kill: true, len: LEN, c, room, units: [{ name: NAME, max: 1331735, from: 0, to: LEN, died: true, at: [-1, 0, LEN].map((t) => [t, ...put(BX, BZ), 3, 1]) }, { name: 'Crushing Bramble', max: VINE / 2, from: grows[0], to: LEN, died: true, at: [[0, ...put(BX + 12, BZ + 18), 0, 1]] }], raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras };
  },

  // A slow kill: his last round of brambles again. The Dream comes only once.
  lap(P, end) { const up = P.auras.find((a) => a[1] === 'Dreamless Waking' && a[0] === -1); return { from: Math.max(5, up && up[3] < end - 20 ? up[3] + .5 : 0, end - ROUND), gap: 0 }; },
  prepare({ P, D, plan, me, LEN, MORE, again, wrong, name }) {
    const vine = P.units.filter((u) => u.name === 'Crushing Bramble'), max = Math.max(0, ...vine.map((u) => u.max || 0)), B = P.units[0];
    D.units = [{ ...B, to: LEN + MORE, died: false, at: again(B.at, true) }, ...Array.from({ length: 10 }, () => ({ name: 'Crushing Bramble', max: max > 1000 && !G.milder(P) ? max : (max > 1000 ? max : VINE * many(P) / 5) * nums().vine, live: true }))];
    G.sorer(plan, P, { Melee: 1 / .75, 'Rootbound Agony': nums().agony, 'Emerald Lightning': nums().bolt });
    plan.hits = plan.hits.map((h) => { const q = h.slice(), u = P.units[h[7]]; q[7] = u && u.name === 'Crushing Bramble' ? 1 : 0; return q; });
    // Who got the brambles together, and when
    const sets = []; for (const a of P.auras.filter((a) => a[1] === 'Crushing Brambles' && a[0] >= 0).sort((a, b) => a[2] - b[2])) { const l = sets.at(-1); if (l && a[2] - l[0] < 1.5) { if (!l[1].includes(a[0])) l[1].push(a[0]); } else sets.push([a[2], [a[0]]]); } plan.sets = again(sets).filter((q) => q[0] > 1).map(([t, who]) => ({ t, who: who.slice(0, 10) }));
    // Which tank he is on
    plan.holds = wrong.filter((h) => /^(Melee|Breath of Decay)$/.test(name(h)) && P.raid[h[1]].role === 'tank').map((h) => [h[0], h[1]]).sort((a, b) => a[0] - b[0]);
    // If the player takes the place of the one who stood far out for the lightning, somebody else goes there.
    const count = {}; for (const h of P.hurt) if (name(h) === 'Emerald Lightning') count[h[1]] = (count[h[1]] || 0) + 1; const l = Object.keys(count).map(Number).sort((a, b) => count[b] - count[a]), out = l[0];
    if (out === me) { const spare = [...l.slice(1), ...P.raid.map((_, i) => i).filter((i) => P.raid[i].role === 'ranged')].find((i) => i !== me && /ranged|healer/.test(P.raid[i].role)); if (spare !== undefined) { const a = D.raid[spare].at; D.raid[spare] = { ...D.raid[spare], at: D.raid[me].at }; D.raid[me] = { ...D.raid[me], at: a }; } }
    D.auras = P.auras.filter((a) => a[0] === -1 && /^(Unstable Dream|Dreamless Waking)$/.test(a[1]));
    return /^Crushing Embrace$/; // all else he casts stays with the replay's fight.js: times and cast bars
  },

  sim(g, { wound, near, living, pos, tell, any, thrown }) {
    const R = REPLAY, N = nums(), { cl } = R, { F, plan, me } = g, { units, raid } = F, boss = units[0], L = parts(), vines = units.slice(1), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .86 + Math.random() * .14, NEVER = 1e9, up = () => vines.filter((u) => g.up(u));
    // A log has somebody over the pit now and then: thrown there by the Dream, or a reading that is a yard off. Here they stay on the land.
    for (const u of raid) for (let k = 0; k < u.g.x.length; k++) { const x = u.g.x[k], z = u.g.z[k]; if (pit(x, z, -1)) { const a = Math.atan2(-z, x), d = L.land(a) - 1; u.g.x[k] = Math.cos(a) * d; u.g.z[k] = -Math.sin(a) * d; } }
    const aura = (n) => F.D.auras.find((a) => a[1] === n) || [-1, n, NEVER, NEVER + 1], dream = aura('Unstable Dream'), nap = aura('Dreamless Waking'), tanks = () => living().filter((i) => raid[i].role === 'tank' && (i !== me || !!g.tank)), lone = () => tanks().length < 2, GROW = L.grow.slice();
    const alive = (i) => (i === me ? !g.P.dead : !g.mates[i].dead), dreams = (t) => t >= dream[2] && t < dream[3], naps = (t) => t >= nap[2] && t < nap[3]; let gaze = null, stacks = [], knocked = false, tended = 0, called = -99;
    const weak = (i) => { const q = stacks[i]; return q && g.t < q.to ? q.n : 0; }, more = (i) => 1 + .6 * weak(i);
    function reset() {
      gaze = null; stacks = raid.map(() => null); knocked = false; tended = 0; called = -99; L.rot.length = 0; L.grow.length = 0; L.grow.push(...GROW); g.sets = plan.sets.map((q) => ({ ...q })); g.chains = [];
      for (const q of L.bolts) { q.who = -1; q.at = null; q.hit = q.told = false; } for (const q of L.breaths) q.hit = q.set = false; for (const u of vines) { u.inside = undefined; u.to = NEVER; }
      g.bolts = L.bolts; g.breaths = L.breaths; 
    }
    // What nobody gets out of: it hits the careful too, but in a raid without a healer to play nobody dies of it.
    const struck = (i, n, by, { big, tick } = {}) => { if (i === me) return wound(n, by, big, tick); const m = g.mates[i]; if (m.dead) return; if (g.H) return g.H.hurt(i, n, by); if (!tick) tell({ mate: i, n: Math.round(n), name: by, big }); m.hurt = Math.min(Math.max(m.hurt, g.flawless ? .6 : .9), m.hurt + n * .7 / raid[i].max); };

    // ---- where he looks: slowly round to the tank who has him, never while he casts ----
    const holder = (t) => { if (g.tank) return g.holder(0); const T = tanks(); let w = -1; for (const [s, i] of plan.holds) { if (s > t + 1.5) break; w = i; } if (T.includes(w)) return w; if (T.length) return T[0]; const l = living().filter((i) => i !== me || !g.P.stealth); return l.length ? l.sort((a, b) => dist(pos(a), g.boss) - dist(pos(b), g.boss))[0] : -1; };
    const casting = (t) => L.breaths.some((q) => t >= q.s && t < q.t + .9) || naps(t);
    const where = (t, p) => { p.x = BX; p.z = BZ; p.v = 0; p.d = 0; if (g.tank) return p; const i = g.mates ? holder(t) : -1; if (gaze === null) { const q = i >= 0 ? pos(i) : null; gaze = q ? Math.atan2(-(q.z - BZ), q.x - BX) : p.f; } if (i >= 0 && !casting(t) && g.over !== 'won') { const q = pos(i), f = Math.atan2(-(q.z - BZ), q.x - BX), d = Math.atan2(Math.sin(f - gaze), Math.cos(f - gaze)), s = (g.dt || .016) * 1.6; gaze += cl(d, -s, s); } p.f = gaze; return p; };
    const before = (p, f, wide = CONE) => { const a = Math.atan2(-(p.z - BZ), p.x - BX) - f; return Math.hypot(p.x - BX, p.z - BZ) < LONG && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < wide; };

    // ---- Emerald Lightning: the farthest raider, and on to whoever is close to the last one hit ----
    const farthest = () => living().reduce((m, i) => (m < 0 || dist(pos(i), g.boss) > dist(pos(m), g.boss) ? i : m), -1);
    function bolts(t) {
      for (const q of L.bolts) {
        if (q.hit || t < q.s) continue; if (!q.told && farthest() === me) { q.told = true; g.asked('Emerald Lightning', { to: q.t + .05, by: [], ok: () => { const c = g.chains.at(-1); return !c || c.t !== q.t || c.path[0] !== me ? null : c.path.length < 2; } }); }
        if (t < q.t) continue; q.hit = true; const i = farthest(); if (i < 0) continue; const path = [i], l = living();
        for (;;) { const k = path.at(-1), next = l.filter((j) => !path.includes(j) && dist(pos(j), pos(k)) < JUMP).sort((a, b) => dist(pos(a), pos(k)) - dist(pos(b), pos(k)))[0]; if (next === undefined || path.length > 19) break; path.push(next); }
        q.who = i; q.at = { x: pos(i).x, z: pos(i).z }; g.chains.push({ t: q.t, path, at: path.map((k) => ({ x: pos(k).x, z: pos(k).z })) }); if (g.chains.length > 4) g.chains.shift(); path.forEach((k, n) => struck(k, 1900 * N.bolt * HARDER ** n * soak() * more(k), 'Emerald Lightning', { big: true })); g.shake = { at: g.now, k: path.length > 1 ? .5 : .2 };
      }
    }

    // ---- Breath of Decay ----
    const rotten = (i, t) => { const q = stacks[i], n = q && t < q.to ? q.n + 1 : 1; stacks[i] = { n, to: t + 30 }; const r = L.rot.find((a) => a[0] === i && a[3] >= t - .1); if (r) r[3] = t + 30; else L.rot.push([i, 'Breath of Decay', t, t + 30]); if (i === me) g.P.ills['Breath of Decay'] = { from: t, to: t + 30, art: ART['Breath of Decay'] }; else tell({ mate: i, word: n > 1 ? `Decay x${n}` : 'Decay', name: 'Breath of Decay' }); if (i === me) tell({ me: true, word: n > 1 ? `Decay x${n}` : 'Decay', name: 'Breath of Decay' }); };
    function breaths(t) {
      for (const q of L.breaths) {
        if (!q.set && t >= q.s) { q.set = true; q.f = g.boss.f; if (!g.tank && before(g.P, q.f)) g.asked('Breath of Decay', { to: q.t + .05 }); } if (q.cut || q.hit || t < q.t) continue; q.hit = true; /* q.f: where he looked as he began, as he may turn again just now */ const has = holder(t); g.shake = { at: g.now, k: .5 };
        for (const i of living()) {
          const mine = i === me, tank = raid[i].role === 'tank'; if (!before(pos(i), q.f)) continue; if (!mine && !tank && !g.tank && tanks().length) continue; /* the log's raid knows where not to stand */
          if (mine && g.tank) { if (g.tank.hit(0, 4466 * more(i), 'Breath of Decay', { magic: true }) > 0 && !g.P.dead) rotten(i, t); continue; }
          if (!mine && tank) { if (i !== has && !g.tank) continue; if (Math.random() < .2 || lone() && weak(i)) { tell({ mate: i, word: lone() && weak(i) ? 'Dodge' : 'Resist', name: 'Breath of Decay' }); continue; } }
          if (!mine && !tank && g.tank) { g.tank.burn(i, .6, 'Breath of Decay'); if (alive(i)) rotten(i, t); continue; } struck(i, 4466 * soak() * more(i), 'Breath of Decay', { big: true }); if (alive(i)) rotten(i, t);
        }
        // With the player as one of two tanks the other one takes him at two of these, as the guides have it. Back is up to the player.
        if (g.tank && g.holder(0) === me && weak(me) > 1) { const o = tanks().find((i) => i !== me && weak(i) < 2); if (o !== undefined) { g.tank.give(0, o); tell({ u: 0, word: 'Taunt', name: 'Taunt' }); } }
      }
      // His turn is over and the player's nature is clean again: time to take him back.
      if (g.tank && !g.over && g.holder(0) !== me && !weak(me) && weak(g.holder(0)) > 1 && t > called + 12) { called = t; tell({ me: true, word: 'Taunt him back', name: 'Taunt', big: true }); }
      for (let i = L.rot.length - 1; i >= 0; i--) if (t > L.rot[i][3] + 1 || !alive(L.rot[i][0])) L.rot.splice(i, 1);
    }

    // ---- Crushing Brambles ----
    function grow(t, q) {
      const l = living().filter((i) => !vines.some((u) => g.up(u) && u.inside === i) && !(g.tank && i === me && lone())), n = Math.max(q.who.length || 0, 1), picks = []; if (l.includes(me) && !g.lucky && (!g.random && q.who.includes(me) || Math.random() < YOU)) picks.push(me);
      if (!g.random) for (const i of q.who) if (picks.length < n && i !== me && l.includes(i)) picks.push(i); while (picks.length < n) { const r = l.filter((i) => i !== me && !picks.includes(i)); if (!r.length) break; picks.push(any(r)); }
      L.grow.push(t); g.shake = { at: g.now, k: .9 }; boss.acts.push({ act: 'root', t });
      for (const i of picks) {
        const u = vines.find((u) => !g.up(u) && (u.from > 1e8 || t > u.dies + 2)); if (!u) break; const p = pos(i); g.spawn(u, { x: p.x, z: p.z, f: i * 1.7 }); u.acts.push({ act: 'squeeze', t: t + .1, to: t + 3 }); u.inside = i; u.to = NEVER; u.next = t + 1.5; u.grip = t; u.stuns = 0;
        if (i === me) { const P = g.P; P.held = { to: t + 3, why: "You can't do that while stunned" }; P.root = t + .3; P.pushed = P.run = null; P.stealth = false; P.ills['Crushing Brambles'] = { from: t, to: t + 40, next: t + 1.5, every: 1.5, n: 1203 * more(me), art: ART['Crushing Brambles'], bare: true }; tended = t + 2.5; tell({ me: true, word: 'Rooted', name: 'Crushing Brambles', big: true }); }
        else { g.mates[i].root = t + .3; tell({ mate: i, word: 'Rooted', name: 'Crushing Brambles' }); }
      }
    }
    const free = (i) => { if (i === undefined) return; if (i === me) { g.P.root = -99; if (g.P.held) delete g.P.held; delete g.P.ills['Crushing Brambles']; } else if (g.mates[i]) g.mates[i].root = -99; };
    function brambles(t) {
      for (const q of g.sets) if (!q.done && t >= q.t) { q.done = true; if (t < q.t + 1) grow(t, q); }
      for (const u of up()) {
        const i = u.inside; if (!alive(i)) { g.slay(u); fell(u, t); continue; } const p = pos(i); u.spot.x = p.x; u.spot.z = p.z; if (i === me) g.P.root = t + .3; else g.mates[i].root = t + .3; // whatever else frees from roots doesn't free from these
        if (t >= u.next) { u.next += 1.5; if (i !== me) struck(i, 1203 * more(i), 'Crushing Brambles', { tick: true }); }
        if (t >= u.grip + N.embrace) { if (i === me) wound(99999, 'Crushing Embrace', true); else if (g.H) g.H.hurt(i, 99999, 'Crushing Embrace'); else { const m = g.mates[i]; m.dead = { t, kept: true }; tell({ mate: i, word: 'Crushed', name: 'Crushing Embrace', big: true }); } g.slay(u); fell(u, t); }
      }
    }
    // Before the nerf they could be stunned: they don't squeeze then, and the Embrace starts over.
    const STUNS = { 'Kidney Shot': (n) => 1 + n, Gouge: () => 4, 'Cheap Shot': () => 4, 'Concussion Blow': () => 5, Bash: () => 4, Intercept: () => 3, 'Hammer of Justice': () => 6 };
    const stun = (u, name, points) => { if (!N.stuns || !u.i || !STUNS[name] || u.stuns > 2) return false; const k = STUNS[name](points || 0) / 2 ** u.stuns++; u.next = Math.max(u.next, g.t + k); u.grip = g.t + k - 3; if (u.inside === me && g.P.ills['Crushing Brambles']) g.P.ills['Crushing Brambles'].next = u.next; tell({ u: u.i, word: 'Stunned', name, mine: true }); return true; };
    function fell(u, t) { u.to = t; free(u.inside); u.inside = undefined; }

    // ---- the Dream, and waking from it ----
    function asleep(t) {
      const P = g.P; if (t >= 0 && !P.ills['Rootbound Agony']) P.ills['Rootbound Agony'] = { from: t, to: NEVER, next: t + 2, every: 2, n: 140 * N.agony, art: ART['Rootbound Agony'], bare: true }; if (P.ills['Rootbound Agony']) P.ills['Rootbound Agony'].n = 140 * N.agony * more(me); if (P.ills['Crushing Brambles']) P.ills['Crushing Brambles'].n = 1203 * more(me);
      if (!knocked && t >= dream[2]) { knocked = true; if (t < dream[2] + 1) { if (P.root < t) thrown(g.boss, 9.5, 1.3); g.shake = { at: g.now, k: .9 }; tell({ me: true, word: 'Unstable Dream', name: 'Unstable Dream' }); } }
      if (dreams(t)) { P.buffs['Unstable Dream'] = P.buffs['Unstable Dream'] || { from: dream[2], to: dream[3] }; if (P.mana !== undefined) P.mana = Math.min(g.most('mana'), P.mana + MANA * (g.dt || 0)); }
      if (naps(t) && !g.napping) { g.napping = true; tell({ u: 0, word: 'Double damage', name: 'Dreamless Waking', big: true }); } if (!naps(t)) g.napping = false;
    }
    const falls = () => { const P = g.P; if (!P.dead && P.y < -6 && pit(P.x, P.z)) wound(99999, 'Falling', true); };
    function tick(t) { falls(); if (t < 0) return; asleep(t); brambles(t); bolts(t); breaths(t); if (boss.acts.length > 400) boss.acts = boss.acts.filter((a) => a.t > t - 20 || a.to > t); }

    // Whom the raid hits: brambles as in the log, all of them evenly; if some stand longer than there, more go for them.
    // A raid gets the player out last: who doesn't see to it themselves stays inside about twice as long. Healers and tanks can count on the others.
    const dps = (i) => /melee|ranged/.test(raid[i].role);
    function aims(i, w, t) { const l = up(); if (!l.length) return 0; const own = l.find((u) => u.inside === i), n = i + Math.floor(t / 1.5), pick = own || l[n % l.length]; if (i !== pick.inside && g.asleep(i, pick)) return 0; if (pick.inside === me && g.P.foe !== pick.i && !g.mender && !g.tank && n % 3 && t < pick.from + 16) return 0; return w.i || dps(i) && i % 4 !== 1 && t > pick.from + 10 ? pick.i : 0; }
    const ROCKS = [...L.RUBBLE.map(([x, z, s]) => [x, z, s * .9]), [BX, BZ, TRUNK]];
    function keep(x, z, m) {
      for (const [a, b, r] of ROCKS) { const d = Math.hypot(x - a, z - b), w = r + .7; if (d < w) { x = a + (x - a) * w / (d || 1); z = b + (z - b) * w / (d || 1); } }
      // m = 0 is the player walking: nothing keeps them from the pit
      const d = Math.hypot(x, z), a = Math.atan2(-z, x), hole = L.open(a), far = hole ? (m || g.P && g.P.run ? R.edge(a) - .6 - m * .4 : R.edge(a) + 32) : R.edge(a) - 2 - m; return d > far ? [x * far / d, z * far / d] : [x, z];
    }
    return { reset, where, tick, keep, aims, fell, stun, hurry: () => (dreams(g.t) ? 1.15 : 1), dangers: () => [], drag: () => null, away: () => false, up: () => false, minor: () => false, resting: naps, holds: (u, t) => !u.i && (naps(t) || t >= dream[2] - 5 && t < dream[2] || L.bolts.some((q) => t >= q.s && t < q.t) || L.breaths.some((q) => t >= q.s && t < q.t)), takes: (u) => (!u && naps(g.t) ? 2 : 1), size: (u) => (u.i ? 5 : REACH),
      swapped: () => !!g.tank && weak(me) > 0 && g.holder(0) !== me, life: () => 1 - .9 * cl(g.dealt[0] / (plan.pool[0] || 1)), // at a tenth he gives up
      edge: (x, z) => { const d = Math.hypot(x, z); return d > R.edge(Math.atan2(-z, x)) - 8 ? [x / d, z / d] : null; }, lit: () => new Set(up().map((u) => u.inside)),
      ill: (i, t) => { if (i === me) return []; const l = []; if (up().some((u) => u.inside === i)) l.push(ART['Crushing Brambles']); if (weak(i)) l.push(ART['Breath of Decay']); return l; },
      farthest, casts: () => [], won: () => { for (const u of up()) { u.to = g.t; free(u.inside); u.inside = undefined; } } };
  },

  // The roots breaking out, the Breath, the bolt at the farthest raider and the Dream are drawn by the replay's own fight.js. Here: where the lightning jumps on to, whom it is about to take, and how far the Embrace is.
  view(g, { scene, marks, glow }) {
    const { cl, ease, lerp, hash } = REPLAY, T = THREE, units = REPLAY.fight.units;
    // In a replay whatever is between the camera and the middle of the room sinks away. Here one walks among it, so it stands, and the camera keeps in front of it.
    scene.traverse((m) => { if (m.isMesh && Object.hasOwn(m, 'onBeforeRender') && !m.calm) { const f = m.onBeforeRender, spot = { position: new T.Vector3() }; m.onBeforeRender = (r, s, eye) => { spot.matrixWorldInverse = eye.matrixWorldInverse; f(r, s, spot); }; } });
    const BRINK = parts().PIT.flatMap(([x, z], i, l) => { const [X, Z] = l[i + 1] || [x, z], n = Math.round(Math.hypot(X - x, Z - z) / .6); return Array.from({ length: n }, (_, k) => [lerp(x, X, k / n), lerp(z, Z, k / n)]); }); // the edge of the pit, a point every 0.6 yards
    const arc = (a, b, seed, k) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(14, Math.round(d * 4)), o = (i, j) => (hash(Math.floor(i) * 3.1 + seed + j) - .5) * 2.2 * Math.sin(Math.min(1, Math.floor(i) / 6) * Math.PI); for (let i = 0; i < n; i++) { const u = i / (n - 1), w = u * 6, f = w % 1, p = (j) => lerp(o(w, j), o(w + 1, j), f); glow.put(lerp(a.x, b.x, u) + p(0), 2.6 + Math.sin(u * Math.PI) * 1.4 + p(.4) * .7, lerp(a.z, b.z, u) + p(.7), i % 4 ? 1.1 : .7, i % 4 ? '#3dffa0' : '#eafff3', .85 * k); } };
    function draw(t, ctx) {
      // close to the edge it glows red
      if (!g.P.dead) BRINK.forEach(([x, z], i) => { const k = cl(1.15 - Math.hypot(x - g.P.x, z - g.P.z) / 6); if (k <= 0) return; const u = (t * .7 + hash(i)) % 1; glow.put(x, .2 + u * 2.2, z, 1.1 * (1 - u) + .4, '#ff6a4a', k * (1 - u)); glow.put(x, .25, z, 1.2, '#ff3a2a', k * .9); });
      const of = (i) => ctx.p[i], all = ctx.p.map((_, i) => i).filter((i) => (i === g.me ? !g.P.dead : !g.mates[i].dead)), b = g.boss;
      for (const q of g.bolts || []) if (t >= q.s && t < q.t && all.length && !g.over) { const i = all.reduce((m, k) => (Math.hypot(of(k).x - b.x, of(k).z - b.z) > Math.hypot(of(m).x - b.x, of(m).z - b.z) ? k : m)), p = of(i), u = cl((t - q.s) / (q.t - q.s)); marks.put(p.x, p.z, JUMP, 0, '#3dffa0', .5 * ease(u * 4), u); marks.hint(p.x, p.z, JUMP, 1, '#7dffc0', .8 * ease(u * 4), .08); for (let j = 0; j < 8; j++) { const w = (t * 1.3 + j / 8) % 1, a = j * 2.4 + t * 3; glow.put(p.x + Math.cos(a) * (1.8 - w), .4 + w * 5, p.z + Math.sin(a) * (1.8 - w), .6, '#8affc8', .9 * u * (1 - w)); } }
      for (const c of g.chains || []) for (let n = 1; n < c.at.length; n++) { const s = t - c.t - n * .06; if (s < 0 || s > .7) continue; const k = (1 - s / .7) ** .7; arc(c.at[n - 1], c.at[n], Math.floor(s * 18) * 7 + n * 13, k); marks.put(c.at[n].x, c.at[n].z, 4, 4, '#bfffe0', 1.1 * k, ease(s * 3)); glow.put(c.at[n].x, 2.8, c.at[n].z, 4.5 * k, '#3dffa0', .7 * k); }
      // The Embrace closes: a ring that fills in the time there is
      for (const u of units) if (u.i && u.spot && g.up(u) && t > u.grip + 3) { const k = cl((t - u.grip - 3) / (nums().embrace - 3)); marks.put(u.spot.x, u.spot.z, 4.6, 0, k > .6 ? '#ff3b4f' : '#ff8aa8', .75, k); }
    }
    // The camera keeps out of his trunk and the brambles round it, and inside the walls; over the pit it may hang a little.
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x, z) > REPLAY.edge(Math.atan2(-z, x)) + (parts().open(Math.atan2(-z, x)) ? 16 : 1) || Math.hypot(x - BX, z - BZ) < (pit(x, z) ? 20 : 11)) return Math.max(3, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
{ const T = G.BOSSES.nythus.tank; G.twin('nythus', { stout: [2663470, 3329337], tank: { ...T, blows: { [NAME]: { every: 3, n: 7467 } } } }); }
})(globalThis.GAME = globalThis.GAME || {});
