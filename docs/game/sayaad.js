// Torment of the Sayaad, Darlissa and Ravus: everything only they do. They stand where the log has them and keep the log's clock; who is marked, who is charmed, who walks where and what it costs is worked out live.
// Out of six pulls in three nights of logs (three kills: 124, 150 and 189 s), before a raider's resistances:
//   One health for both: 582,991.
//   Out With a Bang: 15.8 s after the pull, then every 30.4. Each of the two marks a raider, tanks too. Six seconds later it bursts: 1,823 to whoever has it and to all within about 10 yards (nobody further off was ever hit; guides say 15).
//   Wicked Discharge: the circle that leaves, 10 yards from its middle, 732 a second from 1.5 seconds on, until the fight is over.
//   Primal Attraction: 25.6 s after the pull, then every 40.1. Each takes one of the raiders furthest from it, never a tank. They walk to it at 3.5 yards a second with their health filled to two and a half times what it was, and are free as soon as half of that is gone
//   (7 to 16 seconds). Stuns and roots stop them, snares slow them. Whoever gets there is dead at once (Heartbreak; the last places in the logs were 4 to 10 yards from the boss).
//   Passion Nova: each about every 20 seconds, 2 s cast, exactly 30 yards, 1,191. Nobody charmed is hit by it.
//   For whoever plays a tank: both hit about every 1.6 to 2 seconds, 600 to 780 after a tank's armor. Ravish every 11 to 15 seconds, tank only, Physical, 5,980 to 7,800 before armor, about 2,500 after. No stacks of anything, and nobody swapped. Tanks are never charmed.
//   Love Crazed: faster and harder on the tanks while the two are close together. The log's hits on the tanks have it in them already.
// Guesses: how the raid's stuns fall, a bit more than one raider in five the player for the marks (YOU), all places of the practice pull, stuns and roots last half as long each time.
// Before Blizzard's cuts (the pre-nerf twin, FIRST below). Measured in a kill of Dec 15 2026 on Warcraft Logs, after the first cut and before the big one: Ravish 11,450, Passion Nova 1,489, Out With a Bang 2,605, blows 1.67 times today's, the circles and every timer as today.
//   Worked out from Blizzard's notes: health (40% was cut off), another quarter of the blows (cut on Dec 10), and charmed raiders with three times their health instead of two and a half.
(function (G) {
'use strict';
const NOW = { max: 582991, blow: 2250, ravish: 7000, nova: 1191, bang: 1823, charm: 2.5 }, FIRST = { max: 971652, blow: 5000, ravish: 10770, nova: 1489, bang: 2605, charm: 3 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
const PI = Math.PI, ENC = 3485, FUSE = 6, WIDE = 10, BURN = 732, NOVA = 30, PACE = 3.5, HEART = 6, YOU = .25, BANG = 30.4, CHARM = 40.1;
const ART = { 'Out With a Bang': 1292406, 'Wicked Discharge': 1292412, 'Primal Attraction': 1292376, 'Heartbreak': 1308991, 'Passion Nova': 1293180, 'Ravish': 1292465 }, NAME = ['Darlissa', 'Ravus'], parts = () => REPLAY.fight.parts;
const OWN = /^(Melee|Ravish|Passion Nova|Out With a Bang|Wicked Discharge|Heartbreak)$/;
// What stops a charmed raider, in seconds, and what slows them
const STOPS = { 'Kidney Shot': (p) => 1 + p, 'Cheap Shot': 4, 'Gouge': 4, 'Blind': 8, 'Bash': 4, 'Pounce': 3, 'Entangling Roots': 8, 'Frost Nova': 8, 'Intercept': 3, 'Charge': 1, 'Concussion Blow': 5, 'Freezing Trap': 6 }, SLOWS = /^(Hamstring|Cone of Cold|Frostbolt|Piercing Howl|Thunder Clap|Slow)$/;

(G.BOSSES = G.BOSSES || {}).sayaad = {
  tank: { blows: { Darlissa: { every: 1.8, n: NOW.blow }, Ravus: { every: 1.8, n: NOW.blow } }, slams: { Ravish: { by: 'Darlissa', every: 13, n: NOW.ravish, first: 8 }, 'Ravish of Ravus': { name: 'Ravish', by: 'Ravus', every: 13, n: NOW.ravish, first: 14 } }, magic: /Nova|Bang|Discharge/, heal: 1.4 },
  enc: ENC, id: 'sayaad', name: 'Torment of the Sayaad', raid: 'Barrow Deeps', files: [], reach: 7, stands: [-9.7, 14.7], pair: true, start: 7,
  from: { 'Out With a Bang': 'The Sayaad', 'Passion Nova': 'The Sayaad', 'Wicked Discharge': 'The Sayaad' },
  colors: { 'Passion Nova': '#ff4f9a', 'Primal Attraction': '#ff8ad0', 'Ravish': '#ff3b5f' }, art: ART, dark: /^(Out With a Bang|Wicked Discharge|Passion Nova)$/,
  live: /^(Out With a Bang|Wicked Discharge|Passion Nova|Heartbreak)$/, // for healers: worked out here
  sure: /^(Passion Nova|Wicked Discharge)$/, unseen: { tanks: 0, rest: 180 },
  hint: (r, kind) => (kind === 1 ? true : undefined), // how far the ball on a raider will reach (hints.js)
  ground: (x, z) => (Math.abs(z - 14.3) < 5.2 && (Math.abs(x - 15.7) < 2 || Math.abs(x + 34.5) < 2) ? .9 : 0), // the two stone benches

  // A pull nobody ever did, for a browser without one: their own timings. The two are held apart, one at each end of the hall.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 165, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const AT = [[21.3, 13.5, 0], [-40, 13.5, PI]], still = ([x, z, f]) => [-1, 0, LEN].map((t) => [t, ...put(x, z), f, 1]), beat = (from, each) => { const o = []; for (let t = from; t < LEN; t += each) o.push(t); return o; };
    const novas = [[17.8, 37.6, 58.1, 77.9, 98.4, 119.2, 140.3, 160.1], [19.9, 40.2, 59.8, 81.3, 101.5, 121.6, 142.8, 162.5]], tears = [[12.4, 25.3, 38.7, 51.2, 64.8, 78.6, 91.9, 105.3, 117.5, 131.2, 144.4, 157.7], [14.1, 27.5, 39.8, 53.4, 67.2, 79.5, 93.1, 106.4, 119.9, 132.6, 146.2, 159.3]];
    // Two of the melee on Darlissa, one on Ravus; the others in between, spread out
    const side = (i, role) => (role === 'tank' ? i % 2 : role === 'melee' ? +(i % 3 === 0) : i % 2), raid = G.crew((i, role) => {
      const home = (t) => { const n = Math.floor(t / 9 + i * .37), k = R.ease((t / 9 + i * .37 - n) * 4), way = (j) => R.hash(i * 5 + j) - .5, a = R.lerp(way(n - 1), way(n), k), b = R.lerp(way(n + 40), way(n + 41), k), s = side(i, role), [x, z] = AT[s], out = s ? 1 : -1;
        if (role === 'tank') return [x - out * 4.4, z + a]; if (role === 'melee') return [x + out * (4.6 + b), z + (i % 2 ? 2.4 : -2.4) + a * 3]; const m = i - 5; return [-9 + (m % 2 ? 6.5 : -6.5) + a * 4, 14 + (m - 2) * 9.5 + b * 4]; };
      const o = []; for (let t = -1; t <= LEN; t += .5) { const [x, z] = home(t), [X, Z] = AT[side(i, role)]; o.push([t, ...put(x, z), Math.atan2(-(Z - z), X - x), 1]); } return o;
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, each * (.7 + R.hash(t * 3 + i) * .6), 1, 0, 0, spell(main[cls] || 'Melee'), side(i, role)]); });
    const all = hits.reduce((s, h) => s + h[2], 0); for (const h of hits) h[2] = Math.round(h[2] * NOW.max / all);
    novas.forEach((l, u) => { for (const t of l) casts.push([t - 2, 'start', 'Passion Nova', u, null], [t, 'done', 'Passion Nova', u, null]); }); tears.forEach((l, u) => { for (const t of l) { casts.push([t, 'done', 'Ravish', u, u]); hurt.push([t, u, 1500 + 500 * R.hash(t), spell('Ravish'), 0, u]); } });
    for (const l of novas) for (const t of l) G.CREW.forEach((_, i) => { if (i > 1 || R.hash(t) < .5) hurt.push([t, i, 800 + 260 * R.hash(t + i), spell('Passion Nova'), 0, l === novas[1] ? 1 : 0]); }); // for the other healers to reckon with
    for (let t = 2; t < LEN; t += 3.4) for (const u of [0, 1]) hurt.push([t + u * 1.5, u, 480 + 240 * R.hash(t + u), 0, 0, u]); // what is left of them after dodges, parries and shields: about 170 a second each, as in the logs
    const auras = [...beat(15.8, BANG).flatMap((t) => [0, 1].map((u) => [2 + Math.floor(R.hash(t + u) * 8), 'Out With a Bang', t, t + FUSE, 0, -1 - u, []])), ...beat(25.6, CHARM).flatMap((t) => [0, 1].map((u) => [u ? 2 : 3, 'Primal Attraction', t, t + 11, 0, -1 - u, []]))];
    for (const a of auras) if (a[5] === -1 || a[5] === -2) casts.push([a[2], 'done', a[1], -1 - a[5], a[0]]); casts.sort((a, b) => a[0] - b[0]); hurt.sort((a, b) => a[0] - b[0]);
    return { id: 'sayaad', name: 'Torment of the Sayaad', where: '', kill: true, len: LEN, c, room, units: AT.map((q, i) => ({ name: NAME[i], max: NOW.max, from: 0, to: LEN, died: true, at: still(q) })), raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras };
  },

  // A slow kill: the last minute again. Marks and charms don't come again that way, they go on by their own clock.
  lap(P, end) { return { from: Math.max(5, end - 60), gap: 2 }; },
  prepare({ P, D, plan, LEN, MORE, again, wrong, name }) {
    if (G.boss.early) G.sorer(plan, P, { Melee: FIRST.blow / NOW.blow, Ravish: FIRST.ravish / NOW.ravish, 'Passion Nova': FIRST.nova / NOW.nova, 'Out With a Bang': FIRST.bang / NOW.bang });
    plan.hurt = plan.hurt.filter((h) => OWN.test(name(h)) && (h[5] === 0 || h[5] === 1)); // not what the raid did to its own while they were charmed
    D.units = P.units.map((u, i) => (i < 2 ? { ...u, from: -99, to: LEN + MORE, died: false, at: again(u.at, true) } : { ...u, name: 'left out', hide: true })); for (let i = 0; i < 2; i++) D.units.push({ live: true, name: 'Charmed', max: 8000 });
    // one health for both
    plan.total = plan.pool[0] + plan.pool[1]; plan.pool[0] = plan.pool[1] = plan.total; D.units[0].max = D.units[1].max = Math.round(plan.total / G.stout(P)) /* pull.js raises it again */; plan.made = P.raid.every((r) => r.made);
    const rows = (n, each) => { const l = P.auras.filter((a) => a[1] === n && a[0] >= 0 && a[2] < LEN - 1).sort((a, b) => a[2] - b[2]).map((a) => ({ t: a[2], to: a[3], who: a[0], u: -1 - a[5] === 1 ? 1 : 0 })), last = l.length ? l[l.length - 1].t : n === 'Out With a Bang' ? 15.8 - each : 25.6 - each; for (let t = last + each; t < LEN + MORE; t += each) l.push({ t, who: -1, u: 0 }, { t, who: -1, u: 1 }); return l; };
    plan.bangs = rows('Out With a Bang', BANG); plan.charms = rows('Primal Attraction', CHARM); for (const q of plan.charms) q.bad = wrong.some((h) => name(h) === 'Heartbreak' && h[1] === q.who && Math.abs(h[0] - q.to) < 1.5);
    // The log counts the health they had while charmed as their own
    D.raid.forEach((r, i) => { if (r.max > 9500 && r.role !== 'tank' && i !== plan.me && P.auras.some((q) => q[0] === i && q[1] === 'Primal Attraction')) r.max = Math.round(r.max / (G.boss.early && !G.milder(P) ? FIRST : NOW).charm); });
    const did = P.raid.map(() => 0); for (const h of plan.hits) if (h[0] < LEN) did[h[1]] += h[2] / LEN; plan.rate = did.map((n) => REPLAY.cl(n, 400, 1000));
    D.auras = P.auras.filter((a) => a[1] === 'Love Crazed'); return /^$/;
  },

  sim(g, { wound, wrong, near, living, pos, tell, any, roll }) {
    const N = nums(), R = REPLAY, { cl } = R, { F, plan, me } = g, { units, raid } = F, L = parts(), shells = units.filter((u) => u.live), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .72 + Math.random() * .2, dead = (i) => (i === me ? !!g.P.dead : !!g.mates[i].dead);
    const X = L.hall.map((p) => p[0]), Z = L.hall.map((p) => p[1]), W = [Math.min(...X), Math.max(...X), Math.min(...Z), Math.max(...Z)], novas = [0, 1].flatMap((u) => F.done('Passion Nova', u).map((t) => ({ u, t }))).sort((a, b) => a.t - b.t);
    let bang = 0, charm = 0, nova = 0, warned = 0, main = 0, shift = [], calls = [];
    const at = (u) => (u ? units[1].spot || F.at(units[1].g, g.t) : g.boss), home = (u, t) => g.base(t, u); // where the log (or whoever plays the tank) has them
    const charmed = (i) => L.charms.find((q) => q.who === i && q.to > 1e8), carrying = (i) => L.bangs.find((q) => q.who === i && g.t < q.t);
    const place = (u, t, p) => { const o = shift[u]; return o && (o.x || o.z) ? { ...p, x: p.x + o.x, z: p.z + o.z } : p; };
    function reset() { bang = charm = nova = warned = main = 0; calls = []; shift = [0, 1].map(() => ({ x: 0, z: 0, X: 0, Z: 0 })); L.bangs.length = 0; L.charms.length = 0; for (const u of shells) u.name = 'Charmed'; units[1].spot = { ...F.at(units[1].g, -1), seen: 1 }; units[1].dies = 1e9; for (const m of g.mates) m.led = 0; }
    const where = (t, p) => place(0, t, p);
    // Something hits a teammate: their health is real if the player heals, else only a number (and it adds up in a fight where anybody may be hit)
    const hits = (i, n, by) => { if (dead(i) || charmed(i)) return; if (i === me) return wound(n, by, n > 1400); if (g.H) return g.H.hurt(i, n, by); const m = g.mates[i]; tell({ mate: i, n: Math.round(n), name: by }); if (g.random) { m.hurt += n / raid[i].max * .7; if (m.hurt >= 1) m.dead = { t: g.t }; } };

    // ---- Out With a Bang and the circles it leaves ----
    // Where a teammate takes it if the log doesn't say: clear of everybody, by the walls or beside a circle that is there already
    const corner = (who) => { const p = pos(who), all = living().filter((i) => i !== who).map(pos); let best = null, low = 1e9; const A = at(0), B = at(1), ex = B.x - A.x, ez = B.z - A.z, ee = ex * ex + ez * ez || 1; for (let x = W[0] + 4; x < W[1] - 3; x += 3.5) for (let z = W[2] + 4; z < W[3] - 3; z += 3.5) { const q = { x, z }, d = dist(p, q); if (d > 35) continue; const w = cl(((x - A.x) * ex + (z - A.z) * ez) / ee), off = Math.hypot(A.x + ex * w - x, A.z + ez * w - z); let k = d + 3 * Math.max(0, 15 - off) /* the way between the two stays free */ + 1.4 * Math.min(x - W[0], W[1] - x, z - W[2], W[3] - z); for (const u of [0, 1]) k += Math.max(0, 17 - dist(at(u), q)) * 12; for (const a of all) k += Math.max(0, 13 - dist(a, q)) * 8; if (L.bangs.some((b) => b.t < g.t && dist(b, q) < 12)) k -= 9; if (k < low) { low = k; best = q; } } return best; };
    function mark(row, t) {
      const l = g.targets().filter((i) => !charmed(i) && !carrying(i)); if (!l.length) return; const who = l.includes(me) && Math.random() < YOU ? me : !g.random && row.who !== me && l.includes(row.who) ? row.who : any(l), q = { who, u: row.u, s: t, t: t + FUSE, x: 0, z: 0, game: true, own: !plan.made && !g.random && who === row.who };
      L.bangs.push(q); if (who === me) { g.P.ills['Out With a Bang'] = { from: t, to: q.t, art: ART['Out With a Bang'] }; g.asked('Out With a Bang', { to: q.t + .1, by: [], ok: () => q.clean }); return; }
      if (!q.own) { const to = corner(who), m = g.mates[who]; if (to) { q.goal = to; m.lure = { q: to, to: q.t }; } }
    }
    function burst(q, t) {
      const p = pos(q.who); Object.assign(q, { x: p.x, z: p.z, went: true, next: t + 1.5 }); if (dead(q.who)) { q.t = t; } else hits(q.who, N.bang * soak(), 'Out With a Bang'); let n = 0;
      for (const i of living()) if (i !== q.who && near(pos(i), q, WIDE) && !charmed(i)) { n++; hits(i, N.bang * soak(), 'Out With a Bang'); }
      q.clean = !n && [0, 1].every((u) => dist(at(u), q) > WIDE + 1); g.shake = { at: g.now, k: q.who === me ? .5 : .25 }; if (q.who !== me) { const m = g.mates[q.who]; m.lure = null; m.root = -99; }
      if (!q.own) for (const u of [0, 1]) if (dist(at(u), q) < WIDE + 2) dodge(u, t);
    }
    // A circle that nobody in the log put there lies under a boss: the tank drags them out of it, the shortest way
    function dodge(u, t) { if (raid[me].role === 'tank') return; const h = home(u, t), o = shift[u], open = L.bangs.filter((q) => q.went && !q.own); for (let r = 3; r < 40; r += 3) for (let k = 0; k < 16; k++) { const x = h.x + Math.cos(k * PI / 8) * r, z = h.z + Math.sin(k * PI / 8) * r; if (x < W[0] + 6 || x > W[1] - 6 || z < W[2] + 6 || z > W[3] - 6 || open.some((q) => Math.hypot(q.x - x, q.z - z) < WIDE + 3)) continue; o.X = x - h.x; o.Z = z - h.z; return; } }
    function circles(t) {
      for (const q of L.bangs) {
        if (!q.went) { if (q.goal) { const m = g.mates[q.who]; if (!m.dead && dist(m, q.goal) < .7) { m.lure = null; m.root = q.t; } } if (t >= q.t) burst(q, t); continue; }
        if (t < q.next) continue; q.next += 1; for (const i of living()) if (near(pos(i), q, WIDE) && !(i !== me && g.flawless && raid[i].role === 'tank')) hits(i, BURN * soak(), 'Wicked Discharge');
      }
    }

    // ---- Primal Attraction ----
    function take(row, t) {
      const b = at(row.u), G0 = shells.find((s) => !L.charms.some((q) => q.G === s && q.to > 1e8)), l = g.targets().filter((i) => raid[i].role !== 'tank' && !charmed(i) && !carrying(i)).sort((p, q) => dist(pos(q), b) - dist(pos(p), b)); if (!G0 || !l.length) return;
      const own = !g.random && row.who !== me && l.includes(row.who) && l[0] !== me && dist(pos(row.who), b) > 16 ? row.who : l[l.length > 2 && Math.random() < .2 ? 1 : 0], who = own, d = dist(pos(who), b), slack = Math.max(.2, (d - HEART) / PACE - .8);
      const q = { who, u: row.u, from: t, to: 1e9, G: G0, hold: 0, slow: 0, stuns: 0, mine: 0, next: t + 1, bad: who !== me && !g.flawless && (g.astray ? Math.random() < (g.slips ? g.often(.1) : .2) : row.bad && who === row.who) }; q.wait = q.bad ? 7 : g.flawless ? 1 : 1.5 + Math.random() * 2.5; q.stun = q.bad ? 1e9 : t + Math.min(slack, q.wait + Math.random());
      const need = Math.round(raid[who].max * N.charm / 2), p = pos(who); G0.name = who === me ? 'You' : raid[who].name; plan.pool[G0.i] = G0.max = need; L.charms.push(q); g.spawn(G0, { x: p.x, z: p.z, f: p.f }); q.cut = helpers(q); if (g.H && who !== me) g.on[who] = {};
      if (who === me) { const P = g.P; P.held = { to: 1e9, y: 0, why: `You are charmed by ${NAME[q.u]}` }; P.hp = P.max; P.pushed = P.run = null; P.ills['Primal Attraction'] = { from: t, to: 1e9, art: ART['Primal Attraction'], bare: true }; } else { const m = g.mates[who]; m.root = 1e9; m.lure = m.fly = null; tell({ mate: who, word: 'Charmed', name: 'Primal Attraction', big: true }); }
      calls.push({ who, u: q.u, t });
    }
    const fit = (i, q) => i !== me && i !== q.who && /melee|ranged/.test(raid[i].role) && !dead(i) && !charmed(i) && !carrying(i), helpers = (q) => { const p = pos(q.who), busy = L.charms.filter((c) => c !== q && c.to > 1e8 && c.cut).flatMap((c) => c.cut); return /* somebody hits both if there are too few */ living().filter((i) => fit(i, q)).sort((a, b) => busy.includes(a) - busy.includes(b) || dist(pos(a), p) - dist(pos(b), p)).slice(0, g.flawless ? 3 : 2); };
    const halt = (q, len, t) => { const n = len * [1, .5, .25, 0][Math.min(3, q.stuns)]; if (!n) return false; q.stuns++; q.hold = Math.max(q.hold, t + n); return true; };
    function free(q, t, how) {
      if (q.to < 1e8) return; q.to = t; if (g.up(q.G)) g.slay(q.G, t); const { who } = q;
      if (who === me) { g.P.held = null; delete g.P.ills['Primal Attraction']; g.P.hp = g.P.max; } else { const m = g.mates[who]; m.root = -99; m.led = 0; if (g.H) g.hp[who] = g.H.max(who); }
      if (how !== 'dead') { if (who !== me) { tell({ mate: who, word: 'Free', name: 'Primal Attraction' }); if (q.saved || q.mine > plan.pool[q.G.i] * .25) g.asked('Friend freed', { to: t, by: [] }); } return; }
      g.shake = { at: g.now, k: .5 }; if (who === me) return wound(1e6, 'Heartbreak', true); if (g.H) return g.H.hurt(who, 1e6, 'Heartbreak'); const m = g.mates[who]; m.dead = { t, kept: true }; tell({ mate: who, word: 'Heartbreak', name: 'Heartbreak', big: true });
    }
    function walk(q, t) {
      if (q.to < 1e8) return; const p = pos(q.who), b = at(q.u), G0 = q.G, d = dist(p, b), it = q.who === me ? g.P : g.mates[q.who]; if (dead(q.who)) return free(q, t); // the log has them dead just now
      if (d <= HEART + (g.flawless ? 1 : 0)) return free(q, t, g.flawless && q.cut.length ? '' : 'dead'); if (g.H && q.who !== me) g.hp[q.who] = g.H.max(q.who);
      const v = t < q.hold ? 0 : t < q.slow ? PACE / 2 : PACE, s = v * g.dt, [x, z] = keep(p.x + (b.x - p.x) / d * s, p.z + (b.z - p.z) / d * s, 1); it.x = x; it.z = z; it.d += s; it.f = R.turn(it.f, Math.atan2(-(b.z - z), b.x - x), v ? Math.min(1, g.dt * 6) : 0); if (q.who === me) it.v = v; else it.led = v; Object.assign(G0.spot, { x, z, f: it.f, v });
      // the raid at work on them: those two or three hit them, and one of them stuns before it is too late
      q.cut = q.cut.filter((i) => fit(i, q)); if (q.cut.length < 2) q.cut = helpers(q); if (!q.cut.length) return;
      if (t >= q.stun && t > q.hold && (q.stuns ? d < 16 : true)) { if (halt(q, g.flawless ? 5 : 3 + Math.random() * 2, t)) tell({ u: G0.i, word: 'Stunned', name: 'Stun' }); q.stun = t + 2; if (Math.random() < .6) q.slow = t + 12; }
      if (t > q.from + q.wait && t >= q.next) { q.next = t + 1; for (const i of q.cut) { const n = Math.round(plan.rate[i] * roll()), m = g.mates[i]; m.last = t; g.done[i] += n; g.dealt[G0.i] += n; if (!m.melee) g.fx.push({ kind: 'bolt', t, i, u: G0.i }); } if (g.dealt[G0.i] >= plan.pool[G0.i]) free(q, t); }
    }
    const stun = (u, name, points) => { const q = L.charms.find((c) => c.G === u && c.to > 1e8), n = q && STOPS[name]; if (!n || !halt(q, typeof n === 'function' ? n(points) : n, g.t)) return false; q.saved = true; tell({ u: u.i, word: 'Stunned', name, mine: true }); return true; };
    g.hears.push((k, o) => { if (k !== 'hit' || !units[o.u] || !units[o.u].live) return; const q = L.charms.find((c) => c.G === units[o.u] && c.to > 1e8); if (!q) return; q.mine += o.n; if (o.tick) return; if (STOPS[o.name]) stun(q.G, o.name, 0); else if (SLOWS.test(o.name)) q.slow = g.t + 8; });
    const fell = (u, t) => { const q = L.charms.find((c) => c.G === u && c.to > 1e8); if (q) free(q, t); };

    function tick(t) {
      if (g.P.foe === 0 || g.P.foe === 1) main = g.P.foe; for (const o of shift) { const dx = o.X - o.x, dz = o.Z - o.z, d = Math.hypot(dx, dz), s = Math.min(d, 4 * g.dt); if (d > .01) { o.x += dx / d * s; o.z += dz / d * s; } } if (!g.tank) units[1].spot = { ...place(1, t, home(1, t)), seen: 1 };
      for (; bang < plan.bangs.length && plan.bangs[bang].t <= t; bang++) mark(plan.bangs[bang], t); for (; charm < plan.charms.length && plan.charms[charm].t <= t; charm++) take(plan.charms[charm], t);
      circles(t); for (const q of L.charms) walk(q, t);
      for (; warned < novas.length && novas[warned].t - 2 <= t; warned++) { const n = novas[warned]; if (dist(g.P, at(n.u)) < NOVA && !charmed(me)) { n.hit = false; g.asked('Passion Nova', { to: n.t + .1, by: [], ok: () => (n.hit ? null : true) }); } }
      for (; nova < novas.length && novas[nova].t <= t; nova++) { const n = novas[nova], b = at(n.u); g.shake = { at: g.now, k: .3 }; for (const i of living()) if (near(pos(i), b, NOVA) && !charmed(i)) { if (i === me) n.hit = true; hits(i, N.nova * soak(), 'Passion Nova'); } }
    }
    function dangers(t) {
      const l = L.bangs.map((q) => (q.went ? { q, r: WIDE + .8, bad: [], anyhow: true, dare: { soak: 732 } } : { q: pos(q.who), r: WIDE + 2, bad: [q.who], slip: { key: q } }));
      for (const q of L.charms) if (q.to > 1e8 && t > q.from + q.wait - 1 && !L.bangs.some((b) => b.went && dist(b, q.G.spot) < WIDE + 3)) for (const i of q.cut) if (raid[i].role === 'melee') l.push({ q: q.G.spot, r: 9, bad: [i], only: i, anyhow: true });
      shift.forEach((o, u) => { if (o.X || o.Z) for (const m of g.mates) if ((raid[m.i].role === 'tank' || raid[m.i].role === 'melee') && dist(F.at(raid[m.i].g, t), home(u, t)) < 9 && !L.charms.some((q) => q.to > 1e8 && q.cut.includes(m.i))) l.push({ q: at(u), r: 13, bad: [m.i], only: m.i, anyhow: true }); }); return l;
    }
    const keep = (x, z, m) => [cl(x, W[0] + 1.2 + m, W[1] - 1.2 - m), cl(z, W[2] + 1.2 + m, W[3] - 1.2 - m)];
    // Two or three leave the bosses alone while they hit a friend loose. In a real pull the log's raid did that too, so its hits are fewer then already.
    const aims = (i, u, t) => (charmed(i) || plan.made && L.charms.some((q) => q.to > 1e8 && t > q.from + q.wait && q.cut.includes(i)) ? -1 : u.i < 2 ? u.i : 0);
    g.sayaad = () => ({ charm: charmed(me), bang: carrying(me), last: calls.filter((q) => g.t - q.t < 2.6 && q.who !== me), far: (q) => Math.max(0, dist(g.P, at(q.u)) - HEART), held: (q) => g.t < q.hold }); // for the screen, below
    return { reset, where, tick, aims, fell, stun, dangers, keep, edge: (x, z) => { const e = [x > W[1] - 7 ? 1 : x < W[0] + 7 ? -1 : 0, z > W[3] - 7 ? 1 : z < W[2] + 7 ? -1 : 0]; return e[0] || e[1] ? e : null; }, away: () => false, up: (u) => u.i === 1, minor: () => false, drag: () => null, takes: () => 1, size: (u) => (u.live ? 5 : 7),
      life: () => cl(1 - (g.dealt[0] + g.dealt[1]) / plan.total, 0, 1), beaten: () => g.dealt[0] + g.dealt[1] >= plan.total, next: () => main,
      ill: (i) => { if (i === me) return []; const l = []; if (charmed(i)) l.push(ART['Primal Attraction']); if (carrying(i)) l.push(ART['Out With a Bang']); return l; }, lit: () => new Set([...L.charms.filter((q) => q.to > 1e8), ...L.bangs.filter((q) => g.t < q.t)].map((q) => q.who)), casts: () => [],
      won: () => { for (const q of L.charms) free(q, g.t); units[1].dies = g.t; units[1].acts.push({ act: 'die', t: g.t, w: [0, 99] }); for (const q of L.bangs) if (!q.went) q.t = g.t; } };
  },

  // The hearts, the ball, the circles and the wave are drawn by the replay's own fight.js. Here is what happens to the player's own screen.
  view(g) {
    const { cl, ease } = REPLAY, old = document.getElementById('spell'); if (old) old.remove();
    const make = (t, css, to) => { const e = document.createElement(t); e.style.cssText = css; if (to) to.append(e); return e; }, box = make('div', 'position:absolute;inset:0;overflow:hidden;pointer-events:none;visibility:hidden'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; box.id = 'spell'; box.setAttribute('role', 'status');
    const haze = make('div', 'position:absolute;inset:0;background:radial-gradient(ellipse at 50% 47%,#ff4f9a00 34%,#ff4f9a55 66%,#7a0f4cdd 100%)', box), FONT = "position:absolute;left:0;right:0;text-align:center;font:700 60px/1.1 Philosopher,Georgia,serif;-webkit-text-stroke:7px #04070d;paint-order:stroke fill;";
    const word = make('b', FONT + 'top:var(--warn)', box), line = make('b', FONT + 'top:calc(var(--warn) + 66px);color:#ffe3f0;-webkit-text-stroke-width:5px', box), bar = make('div', 'position:absolute;left:50%;top:calc(var(--warn) + 112px);width:280px;height:14px;margin-left:-140px;background:#04070dcc;outline:2px solid #04070d', box), fill = make('i', 'display:block;height:100%;background:#ff6fb8', bar); document.getElementById('hud').before(box);
    const say = (text, color, px, under, s) => { if (word.textContent !== text) word.textContent = text; word.style.color = color; word.style.fontSize = cl(innerWidth * px, 26, px * 1400) + 'px'; word.style.transform = `scale(${still ? 1 : 1 + (1 - ease(s / .16)) * .7})`; if (line.textContent !== under) line.textContent = under; line.style.fontSize = cl(innerWidth * .015, 17, 24) + 'px'; };
    function draw(t) {
      const { charm: q, bang, last, far, held } = g.over || g.P.dead ? {} : g.spec && g.sayaad(); let on = false; haze.style.opacity = 0; bar.style.visibility = 'hidden';
      if (q) { on = true; const s = t - q.from, d = far(q); haze.style.opacity = ease(s / .5) * (still ? .85 : .8 + Math.sin(t * 5) * .15); say(`Charmed by ${NAME[q.u]}`, '#ff8ac4', .036, !G.hints.on ? '' : held(q) ? 'Stunned: your raid is hitting you free' : `${Math.ceil(d)} yards until your heart breaks`, s); bar.style.visibility = 'visible'; fill.style.width = g.life(q.G) * 100 + '%'; }
      else if (bang) { on = true; const s = t - bang.s; say(`${Math.ceil(bang.t - t)}`, '#ff5fae', .05, G.hints.plain('Out With a Bang: carry it away from everybody'), s % 1); }
      else if (last && last.length) { on = true; const l = last.map((q) => g.F.raid[q.who].name); say(`${l.join(' and ')} ${l.length > 1 ? 'are' : 'is'} charmed`, '#ff8ac4', .024, !G.hints.on ? '' : `Stun them or hit them free before they reach ${l.length > 1 ? 'their boss' : NAME[last[0].u]}`, t - last[0].t); }
      box.style.visibility = on ? 'visible' : 'hidden';
    }
    // The camera stays inside the hall.
    const W = [-46.7, 27.3, -26, 55.5], reach = (look, c, s, d) => { const h = Math.cos(look.pitch), to = (p, v, lo, hi) => (v > 0 ? (p - lo) / v : v < 0 ? (hi - p) / -v : 1e9); return Math.max(2.5, Math.min(d, to(look.x, c * h, W[0] + 1, W[1] - 1), to(look.z, s * h, W[2] + 1, W[3] - 1))); };
    return { draw, reach };
  },
};
{ const T = G.BOSSES.sayaad.tank, hit = (o, n) => Object.fromEntries(Object.entries(o).map(([k, q]) => [k, { ...q, n }]));
  G.twin('sayaad', { stout: [NOW.max, FIRST.max], tank: { ...T, blows: hit(T.blows, FIRST.blow), slams: hit(T.slams, FIRST.ravish) } }); }
})(globalThis.GAME = globalThis.GAME || {});
