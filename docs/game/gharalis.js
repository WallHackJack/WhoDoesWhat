// Gharalis the Abyssal and Kathris, who wears his body: everything only they do (what a boss's file has to have is said in sonya.js). Kathris's own fight, the next one, is kathris.js.
// They take turns: he falls, she comes out, and half a minute later she is back in him and he gets up whole again, however much health she has (Jack). So it goes on until she is down to 40%: then she wails and flies off, which is the win. A raid that is quick enough has her there the first time.
// Each of his turns takes as much damage as it took in the pull, and so does she from full health to the Wail. What he does comes at the log's times counted from when his turn began, and goes on in the same rhythm if a turn lasts longer.
// Out of the one kill we have a log of (145 seconds, 20 raiders), before resistances; the texts of the abilities in the game say the same:
//   600,138 and 619,190 health. His turns took 52 and 48 seconds. She went back into him 31.8 seconds after he fell, with 50.2% of her health; the guides say 30 seconds too, and none of them health. The second time she wailed after 12 seconds, a second after she fell below 40%, which is where three guides put it.
//   Rotting Spit: 3 seconds of retching every 16 to 19, then two slow globs that take 1.7 to 5 seconds to land: 1,861 to everybody near. The purple pool burns from 3 seconds after that, about 1,080 every second in it, and stays until he falls: about four by then (Jack).
//   Boiling Scream: 2 seconds, every 28 to 33. Everybody within 60 yards: about 600 in leather and 105 every 2 seconds for 30. Nobody gets round that one.
//   Boiling Water: the lake boils as he screams, 3,093 every half second to anybody in it.
//   Reeking Miasma: every 16 to 18, three raiders. 30% slower and 340 every 2 seconds to them and all within 8 yards, for as long as they stay out of the water: those who kept it had it for a minute and more.
//   Unstable Possession, his second turn: he does 5% more and takes 20% more. Piercing Wail: everybody is stunned for 8 seconds while she flies off.
//   Tanks: he swings every 1.6 to 2.4 seconds for 930 to 2,300, she every 1.3 to 2 for 850 to 2,400. Vicious Bite every 21: 7,384 before armor (2,515 of it came through), then a bleed of 277 a second for 20; three of four were dodged, and after the one
//   that landed the other tank took him for 24 seconds. Kathris was always on the first tank, but for one blow at a healer as she came out.
// He is massive and never moves: half of the melee hits came from over 11.6 yards off his middle, 19 of 20 from within 16.6. In the lake one stands up to the waist, and something unseen holds people back about 8 yards out: nobody in the log got further than 52 from the middle.
// Guesses: how long the lake boils (3 seconds; one raider stepped out of it at once), how wide globs and pools are (7 and 7.5 yards; those hit by one stood up to 7 from its middle), whom he spits at.
// Before the nerf of Dec 16 (FIRST, out of five pulls of Dec 11 and 13; both healths, the globs and pools and all times were as now): his swings 5,640, hers 5,270, the Scream 1,382 and then 282 every 2 seconds, the Miasma hit every 1.5 seconds, a Bite 12,308 and then 1,443 a second instead of 721.
// On opening night, before the first nerf of Dec 10, swings did a third more still and the Scream 10 to 20% more: no log of that, and not in here.
(function (G) {
'use strict';
const PI = Math.PI, ENC = 3345, GHOST = 'Kathris', GLOB = 7, POOL = 7.5, ARM = 3, STAY = 1e9, CLOUD = 8, WASH = 46.8, BOIL = 3, OUTSIDE = 30.9, ENOUGH = .6, YOU = .3; // YOU: how often he picks the player, whatever the log says: a choice of the game
const NOW = { scream: [600, 105], reek: 2, bite: [7384, 2515], bleed: 277 }, FIRST = { scream: [864, 187], reek: 1.5, bite: [12308, 4190], bleed: 554 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
const SPIT = 1263733, SCREAM = 1263086, MIASMA = 1298630, WAIL = 1287735, BITE = 1263129, GAP = { spit: 18, scream: 30, reek: 17.5, bite: 21 };
const MX = -11, MZ = 14.5, SHORE = 45.2, OUT = 53.5, BLOCKS = [.31, 1.915, 3.49, 5.02].map((a) => [MX + Math.cos(a) * 47.5, MZ - Math.sin(a) * 47.5]), BLOCK = 5.8; // the platform, how far out one can wade, and the four stones on its rim, as in replay/fights/gharalis/fight.js
const parts = () => REPLAY.fight.parts, out = (x, z) => Math.hypot(x - MX, z - MZ), deep = (x, z) => REPLAY.ease((out(x, z) - SHORE) / 2.6);
const SKIN = { robe: 1.22, owl: .85, leather: 1, cat: .95, mail: 1, plate: .85, bear: .6 }; // the Scream is a blow like any other: armor takes part of it

(G.BOSSES = G.BOSSES || {}).gharalis = {
  tank: { blows: { 'Gharalis the Abyssal': { every: 2.1, n: 3950 }, [GHOST]: { every: 1.7, n: 3950 } }, heal: 1.15, magic: /Scream|Water|Spit|Miasma/ },
  enc: ENC, id: 'gharalis', name: 'Gharalis the Abyssal', raid: 'Hyjal Summit', files: [], reach: 17, start: 13, dist: 23, pair: true, turns: true, // turns: the same enemy comes back, so it isn't dead while it is gone (grade.js)
  colors: { 'Rotting Spit': '#c45cf0', 'Boiling Scream': '#ff7a3a' }, from: { 'Boiling Water': 'the lake' }, dark: /^(Rotting Spit|Reeking Miasma)$/,
  art: { 'Rotting Spit': SPIT, 'Boiling Scream': SCREAM, 'Boiling Water': SCREAM, 'Reeking Miasma': MIASMA, 'Vicious Bite': BITE, 'Piercing Wail': 18789 },
  live: /^(Rotting Spit|Boiling Scream|Boiling Water|Reeking Miasma|Vicious Bite)$/, sure: /^(Boiling Scream|Reeking Miasma)$/, // for healers: all worked out here, on this fight's own clock. The swings at the tanks are the log's
  hint: (r, kind) => (kind === 1 && r === 8 ? true : undefined), // how far the Miasma reaches round its raider (hints.js)
  ground: (x, z) => -.95 * deep(x, z), // up to the waist

  // A pull nobody ever did, for a browser without one: their own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 144.6, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const A = [-12.8, 12.5], ghost = (t) => (t > 52.5 && t < 84) || t > 132.4;
    const raid = G.crew((i, role) => {
      const home = (t) => { const n = Math.floor(t / 10 + i * .37), k = R.ease((t / 10 + i * .37 - n) * 5), way = (j) => R.hash(i * 5 + j) - .5, sway = R.lerp(way(n - 1), way(n), k), a = role === 'tank' ? 2.7 + (i ? .5 : 0) : role === 'melee' ? 2.7 + PI + (i - 3) * .7 + sway * .4 : 2.7 + PI + (i - 7) * .5 + sway * .4, r = role === 'tank' ? (ghost(t) ? 6 : 12) : role === 'melee' ? (ghost(t) ? 5.5 : 11.5) : 30 + (i % 3) * 3 + sway * 3; return [A[0] + Math.cos(a) * r, A[1] - Math.sin(a) * r]; };
      const o = []; for (let t = -1; t <= LEN; t += .5) { const [x, z] = home(t); o.push([t, ...put(x, z), Math.atan2(-(A[1] - z), A[0] - x), 1]); } return o;
    });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], casts = [], hurt = [], auras = [], cast = (s, e, n) => casts.push([s, 'start', n, 0, null], [e, 'done', n, 0, null]);
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .84; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), ghost(t) ? 1 : 0]); });
    for (const t of [11.4, 29.6, 49.1, 89.3, 105, 122]) cast(t - 3, t, 'Rotting Spit'); const screams = [14.1, 42.05, 91.9, 124.7]; for (const t of screams) cast(t - 2, t, 'Boiling Scream');
    const reeks = [14.5, 31.5, 49.8, 93.5, 111.75, 127.55], bites = [20.6, 42.5, 92.3, 113]; for (const t of reeks) casts.push([t, 'done', 'Reeking Miasma', 0, null]); for (const t of bites) casts.push([t, 'done', 'Vicious Bite', 0, 0]);
    casts.push([83.84, 'done', 'Unstable Possession', 0, null], [LEN - .1, 'done', 'Piercing Wail', 1, null]); casts.sort((a, b) => a[0] - b[0]);
    reeks.forEach((t, k) => { for (const j of [0, 4]) { const i = 2 + (k * 3 + j) % 8; auras.push([i, 'Reeking Miasma', t + .6, t + 9, 1, -1, []]); for (let s = 2; s < 9; s += 2) hurt.push([t + .6 + s, i, 320, spell('Reeking Miasma'), 0, 0]); } });
    // who got it wrong: one or two stood where a glob came down
    [11.4, 29.6, 49.1, 89.3, 105, 122].forEach((t, k) => { for (let j = 0; j < 1 + k % 2; j++) hurt.push([t + 3.6, 2 + (k * 3 + j * 4) % 8, 1861, spell('Rotting Spit'), 0, 0]); });
    for (const t of screams) G.CREW.forEach((_, i) => { hurt.push([t, i, 640, spell('Boiling Scream'), 0, 0]); for (let s = 2; s <= 28; s += 2) if (t + s < LEN) hurt.push([t + s, i, 105, spell('Boiling Scream'), 0, 0]); });
    for (let t = 1.2, k = 0; t < LEN; t += 2.6, k++) if (!(t > 52 && t < 57) && !(t > 83 && t < 86) && !(t > 131 && t < 134.5)) hurt.push([t, t > 93 && t < 116 ? 1 : 0, 900 + 700 * R.hash(t), 0, 0, ghost(t) ? 1 : 0]); hurt.sort((a, b) => a[0] - b[0]);
    const still = [-1, 0, LEN].map((t) => [t, ...put(...A), 2.7, 1]), walk = [[54.4, -12.5, 10.9], [56, -12.5, 10.9], [57.3, -11, 6], [59, -8.5, 10.4], [84, -8.5, 10.4], [134.2, -12, 17.5], [LEN, -12, 17.5]].map(([t, x, z]) => [t, ...put(x, z), 0, 1]);
    return { id: 'gharalis', name: 'Gharalis the Abyssal', where: '', kill: true, len: LEN, c, room, units: [{ name: 'Gharalis the Abyssal', max: 600138, from: 0, to: LEN, died: true, at: still }, { name: GHOST, max: 619190, from: 54, to: LEN, died: false, at: walk }], raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras };
  },

  // The raid lets her go with the Wail: what still ticks on her afterwards isn't part of it.
  ends(P) { const w = P.casts.find((c) => c[2] === 'Piercing Wail' && c[1] === 'done'); return w ? w[0] : P.len; },
  lap(P, end) { return { from: Math.max(5, end - 55), gap: 2 }; },
  prepare({ P, D, plan, me, LEN, MORE, wrong, name, done }) {
    const other = P.units.findIndex((u) => u.name === GHOST), she = P.units[other], low = (from) => (P.units[0].at.find((r) => r[0] > from && r[4] <= .003) || [])[0], said = P.casts.find((c) => c[2] === 'Unstable Possession' && c[1] === 'done'), first = she && (she.at.find((r) => r[0] > 15) || [])[0];
    // Where the turns change hands: his health is gone, or he gets up again.
    const back = said ? said[0] : LEN * .58, fall = Math.min(low(10) ?? 1e9, (first ?? 1e9) - 1.9, back - 12), T1 = fall < 10 ? LEN * .36 : fall, T2 = Math.min(low(back + 5) ?? LEN * .92, LEN - 5), edges = [0, T1, back, T2, LEN];
    // Kathris's rows come first in no log, but the game wants her as the second enemy.
    const swap = (i) => (i === other ? 1 : i === 1 && other > 1 ? other : i); if (other > 1) for (const l of [plan.hits]) for (const h of l) h[7] = swap(h[7]);
    D.units = P.units.map((u) => ({ ...u, name: 'left out', hide: true })); D.units[0] = { ...P.units[0], from: -99, to: LEN + MORE, died: false, at: P.units[0].at.filter((r) => r[0] < 5).slice(-1).flatMap((r) => Array.from({ length: Math.ceil(LEN + MORE) + 8 }, (_, k) => [k - 6, ...r.slice(1)])).concat([[LEN + MORE + 3, ...P.units[0].at.at(-1).slice(1)]]) };
    if (other > 1) D.units[other] = { ...P.units[1], name: 'left out', hide: true }; D.units[1] = { name: GHOST, max: 619190, from: -99, to: LEN + MORE, died: false, at: [[0, ...D.units[0].at[0].slice(1)], [LEN + MORE, ...D.units[0].at[0].slice(1)]] };
    // What a turn is worth, from all the raid did in it
    const own = P.hits, sum = (a, b) => own.reduce((s, h) => s + (h[0] >= a && h[0] < b ? h[2] : 0), 0), all = plan.pool.reduce((s, n) => s + n, 0) / (own.reduce((s, h) => s + h[2], 0) || 1); plan.worth = [0, 1, 2, 3].map((k) => Math.max(1000, sum(edges[k], edges[k + 1]) * all)); plan.pool = D.units.map((u, i) => (i ? (plan.worth[1] + plan.worth[3]) / .627 : plan.worth[0]));
    // Her walk in each of her turns, counted from when he fell
    plan.walks = [[T1, back], [T2, LEN]].map(([a, b]) => (she ? she.at.filter((r) => r[0] >= a && r[0] < b).map((r) => [r[0] - a, r[1] - P.c[0], P.c[1] - r[2]]) : []));
    // What he does in each of his, counted from its beginning; who had to do with it
    const ill = P.auras.filter((a) => a[1] === 'Reeking Miasma' && a[0] >= 0);
    plan.turns = [[0, T1], [back, T2]].map(([a, b]) => { const of = (n) => P.casts.filter((c) => c[2] === n && c[1] === 'done' && c[0] >= a && c[0] < b && c[3] === 0); return {
      spit: P.casts.filter((c) => c[2] === 'Rotting Spit' && c[1] === 'start' && c[0] >= a && c[0] < b).map((c) => ({ t: c[0] - a, bad: [...new Set(P.hurt.filter((h) => P.spells[h[3]] === 'Rotting Spit' && h[2] > 0 && h[0] > c[0] + 4 && h[0] < c[0] + 8.2 && h[1] !== me).map((h) => h[1]))] })),
      scream: of('Boiling Scream').map((c) => ({ t: c[0] - a - 2 })), bite: of('Vicious Bite').map((c) => ({ t: c[0] - a })), reek: of('Reeking Miasma').map((c) => ({ t: c[0] - a, who: ill.filter((q) => q[2] > c[0] - .2 && q[2] < c[0] + 2.2).map((q) => [q[0], q[3] - q[2] > 20]) })) }; });
    // The log's own runs to the water are left out of where everybody goes: who has to go is settled here.
    for (const q of ill) { const r = D.raid[q[0]]; if (q[3] - q[2] < 16) r.at = r.at.filter((w) => w[0] <= q[2] + .2 || w[0] > q[3] + 7); }
    G.sorer(plan, P, { Melee: (h) => (h[5] ? 1.33 : 1.43) }); plan.swings = wrong.filter((h) => name(h) === 'Melee' && h[5] < P.units.length).map((h) => h[0]); D.auras = [];
    return /^(Rotting Spit|Boiling Scream|Reeking Miasma|Vicious Bite|Unstable Possession|Piercing Wail|Suicide)$/;
  },

  sim(g, { wound, wrong, near, living, pos, tell, any }) {
    const R = REPLAY, N = nums(), { cl, lerp } = R, { F, plan, me } = g, { units, raid } = F, [beast, ghost] = units, L = parts(), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .84 + Math.random() * .16, NEVER = 1e9, crowd = raid.length > 12 ? 3 : 2, BLOBS = 2, tanks = raid.map((_, i) => i).filter((i) => raid[i].role === 'tank');
    let turn = 0, since = 0, begun = 0, next = {}, busy = 0, K = null, left = 0, swung = 0, on = 0, limp = null, gaze = null, turning = false, due = 0, kinds = Object.keys(GAP);
    const dead = (i) => (i === me ? !!g.P.dead : !!g.mates[i].dead), his = () => !(turn % 2), rage = () => (turn > 1 ? 1.05 : 1), lap = () => Math.min(turn >> 1, 1); // from the third turn on they do what they did in their second
    // The tank an enemy is on: after a bite that landed the other one takes him. In one place, for a tank who is played.
    const holder = () => { const l = tanks.filter((i) => !dead(i)); if (g.tank) return g.holder(his() ? 0 : 1); return l.length ? l[on % l.length] : undefined; };
    const begin = (t) => { begun = t; busy = t; const q = plan.turns[lap()]; next = {}; for (const k of kinds) next[k] = { i: 0, t: t + (q[k].length ? q[k][0].t : { spit: 8.4, scream: 12, reek: 14.5, bite: 20.5 }[k]) }; };
    const later = (k) => { const l = plan.turns[lap()][k], n = next[k]; n.i++; n.t = n.i < l.length ? begun + l[n.i].t : n.t + GAP[k]; }, row = (k) => { const l = plan.turns[lap()][k]; return l.length ? l[next[k].i % l.length] : {}; };
    function reset() {
      for (const k of ['spits', 'globs', 'screams', 'reeks', 'miasma', 'burns', 'stuns', 'mauls', 'bleeds']) L[k].length = 0; L.prey.clear(); L.out[0][0] = L.out[0][1] = L.out[1][0] = L.out[1][1] = NEVER; L.set({ back: NEVER, gone: NEVER, wail: NEVER });
      turn = left = swung = on = 0; since = 0; limp = null; gaze = null; turning = false; due = 0; const c = F.at(beast.g, 0); K = { x: c.x, z: c.z, f: c.f, d: 0, v: 0, h: 1, seen: 1 }; ghost.spot = K; ghost.dies = NEVER; beast.acts = []; ghost.acts = []; plan.pool[0] = plan.worth[0]; g.globs = L.globs; g.clouds = []; g.boiling = -99; g.word = null; g.soakAt = 0; begin(0);
    }
    // ---- damage to anybody ----
    // `sure`: nobody could have stepped out of it, so it hits the careful too, but kills only those a healer who is played has let down.
    const hurt = (i, n, by, { big, tick, sure } = {}) => { if (i === me) return wound(n, by, big, tick); if (dead(i)) return; if (g.H) return g.H.hurt(i, n, by); const m = g.mates[i]; if (!tick) tell({ mate: i, n: Math.round(n), name: by, big }); if (g.random) { m.hurt = Math.min(sure || g.flawless ? Math.max(m.hurt, .6) : 1, m.hurt + n / raid[i].max); if (m.hurt >= 1) m.dead = { t: g.t }; } };
    const skin = (i) => (raid[i].role === 'tank' ? .62 : SKIN[raid[i].body] || 1);
    // ---- his turn ends, hers begins, and back ----
    const calm = (t) => { for (let i = L.spits.length - 1; i >= 0; i--) if (L.spits[i].t > t) L.spits.splice(i, 1); for (let i = L.screams.length - 1; i >= 0; i--) if (L.screams[i].t > t) L.screams.splice(i, 1); beast.acts = beast.acts.filter((a) => a.t < t && !(a.to > t)); };
    function change(t) {
      turn++; since = t; const k = lap(); g.shake = { at: g.now, k: .7 };
      if (due) return leave(t);
      if (turn % 2) { calm(t); for (const q of L.globs) q.to = Math.min(q.to, Math.max(q.t, t) + .6); g.wounds[0] = {}; L.out[k][0] = t + 1.2; L.out[k][1] = NEVER; limp = { act: 'limp', t, to: NEVER }; beast.acts.push(limp); ghost.acts = [{ act: 'haunt', t: t + 1.7 }]; const p = at(0); Object.assign(K, { x: p[0], z: p[1], v: 0 }); g.word = { s: 'Kathris', c: '#48d6ff', at: t + 1.2 }; }
      else { const up = t + .9; g.wounds[1] = {}; if (turn > 2) { L.out[0][0] = L.out[1][0]; L.out[1][0] = L.out[1][1] = NEVER; } L.out[0][1] = up; L.set({ back: up }); limp.to = up + 1.2; limp.w = null; g.dealt[0] = 0; plan.pool[0] = plan.worth[2]; begin(up); g.word = { s: 'Gharalis', c: '#a6e03a', at: up }; tell({ u: 0, word: 'Unstable Possession', name: 'Unstable Possession' }); }
    }
    // She has had enough: a wail that stuns everybody, and she is off over the lake. Nothing hurts any more from here on, what was in the air is gone.
    function leave(t) {
      left = t; g.wounds[1] = {}; L.set({ wail: t, gone: t + 2.3 }); L.out[1][1] = NEVER; ghost.acts = ghost.acts.filter((a) => a.t < t); ghost.acts.push({ act: 'wail', t, to: t + 2.4 }); clear(t); const P = g.P; P.auto = false; P.ills = {}; P.casting = null; P.root = t + 8; P.ills['Piercing Wail'] = { from: t, to: t + 8, art: 18789 };
      raid.forEach((_, i) => { if (dead(i)) return; L.stuns.push({ who: i, from: t, to: t + 8 }); if (i !== me) { g.mates[i].root = t + 8; if (g.H) delete g.on[i]['Boiling Scream']; } });
    }
    const wash = (q, t) => { q.a.to = t; const p = pos(q.who); q.a.at = { x: p.x, z: p.z }; q.done = true; if (q.q) q.q.shut = true; if (q.who === me) delete g.P.ills['Reeking Miasma']; };
    const clear = (t) => { for (let i = L.globs.length - 1; i >= 0; i--) if (L.globs[i].t > t) L.globs.splice(i, 1); else L.globs[i].to = Math.min(L.globs[i].to, t); for (const q of g.clouds) { q.a.to = Math.min(q.a.to, t); q.done = true; if (q.q) q.q.shut = true; } for (const a of [...L.burns, ...L.bleeds]) a.to = Math.min(a.to, t); };
    // Where Kathris is `s` seconds into her turn
    const at = (s) => { const l = plan.walks[lap()] || [], c = F.at(beast.g, 0); if (!l.length) return [c.x + 4, c.z - 2]; let i = 0; while (i < l.length - 1 && l[i + 1][0] <= s) i++; const a = l[i], b = l[Math.min(i + 1, l.length - 1)], k = b[0] > a[0] ? cl((s - a[0]) / (b[0] - a[0])) : 0; return [lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
    function drift(t) {
      if (g.tank) { if (g.tank.led(1) && !left) return; ghost.spot = K; } // whoever plays the tank leads her
      if (!(turn % 2) && !left) return; const dt = g.dt || .02; let x, z, slow = 14; if (left) { const s = t - left; if (s < 1) return; x = K.x - 10; z = K.z + 22; slow = 30 * cl(s - 1); } else [x, z] = at(t - since);
      const d = Math.hypot(x - K.x, z - K.z), s = Math.min(d, slow * dt); if (s > .001) { K.x += (x - K.x) / d * s; K.z += (z - K.z) / d * s; } K.v = s / dt; K.d += s; const h = holder(), p = K.v > 3 ? { x, z } : h === undefined ? null : pos(h); if (p) K.f = R.turn(K.f, Math.atan2(-(p.z - K.z), p.x - K.x), Math.min(1, dt * 8));
    }
    // He stands where he stands, and turns to the tank who has him: slowly, and not for every step they take.
    const look = (t, p) => { if (!K || !his()) { p.f = gaze ?? p.f; return p; } const h = holder(), q = h === undefined ? null : pos(h), dt = g.dt || .02; if (gaze === null) gaze = p.f; if (q) { const f = Math.atan2(-(q.z - p.z), q.x - p.x), d = Math.abs(Math.atan2(Math.sin(f - gaze), Math.cos(f - gaze))); if (d > .5) turning = true; if (d < .06) turning = false; if (turning) gaze = R.turn(gaze, f, Math.min(1, dt * 3)); } p.f = gaze; return p; };
    // ---- what he does ----
    const DO = {
      spit(t) { const q = { s: t, t: t + 3, bad: row('spit').bad || [] }; L.spits.push(q); beast.acts.push({ act: 'gorge', t, to: t + 3 }, { act: 'spit', t: t + 3 }); busy = t + 3.4; },
      scream(t) { L.screams.push({ s: t, t: t + 2 }); beast.acts.push({ act: 'scream', t, to: t + 2.9 }); busy = t + 2.3; },
      bite(t) { const i = holder(); if (i === undefined) return; const p = pos(i), hit = g.tank && i === me ? g.tank.hit(0, N.bite[0] * rage(), 'Vicious Bite') > 0 : Math.random() < .4; L.mauls.push(t); L.prey.set(t, { x: p.x, z: p.z }); beast.acts.push({ act: 'maul', t }); if (!hit) { if (i !== me) tell({ mate: i, word: 'Dodge', name: 'Vicious Bite' }); return; } if (!g.tank || i !== me) hurt(i, N.bite[1] * soak() * rage(), 'Vicious Bite', { big: true, sure: true }); if (!dead(i)) L.bleeds.push({ who: i, from: t, to: t + 20, next: t + 1 }); if (i === me && !g.P.dead) g.P.ills['Vicious Bite'] = { from: t, to: t + 20.1, art: BITE }; if (tanks.length > 1) on++; },
      reek(t) {
        L.reeks.push(t); beast.acts.push({ act: 'reek', t }); const free = g.targets(CLOUD + 1).filter((i) => !g.clouds.some((q) => !q.done && q.who === i)), from = row('reek').who || [], keeps = new Set(g.random || g.flawless ? [] : from.filter((q) => q[1]).map((q) => q[0])), own = (i) => raid[i].role !== 'tank' || i === me, picks = [];
        if (!g.clouds.some((q) => !q.done && q.who === me) && !g.P.dead && !g.lucky && (Math.random() < YOU || !g.random && from.some((q) => q[0] === me))) picks.push(me); if (!g.random) for (const [i] of from) if (picks.length < crowd && i !== me && free.includes(i) && (!g.flawless || own(i))) picks.push(i);
        while (picks.length < crowd) { const l = free.filter((i) => i !== me && own(i) && !picks.includes(i)); if (!l.length) break; picks.push(any(l)); }
        for (const i of picks) { const s = t + .3 + dist(pos(i), g.boss) / 40, a = { who: i, from: s, to: NEVER }; L.miasma.push(a); g.clouds.push({ who: i, a, from: s, next: s + 2, go: s + (g.flawless ? .4 + Math.random() * .6 : 1 + Math.random() * 2.5), keep: keeps.has(i) && raid[i].role === 'tank' }); }
      },
    };
    function spits(t) {
      for (const q of L.spits) if (!q.out && t >= q.t) {
        q.out = true; const l = g.targets(GLOB + 1), others = l.filter((i) => i !== me && raid[i].role !== 'tank'), marks = []; if (l.includes(me) && Math.random() < YOU + .1) marks.push(me); if (!g.random && !g.flawless) for (const i of q.bad) if (marks.length < BLOBS && others.includes(i) && !marks.some((k) => near(pos(k), pos(i), 13))) marks.push(i);
        for (let n = 0; marks.length < BLOBS && n < 20 && others.length; n++) { const i = any(others); if (!marks.some((k) => near(pos(k), pos(i), 13))) marks.push(i); }
        // those of the log stand too close to one now and then; more of them than hit in the log never do
        let wrongs = g.flawless ? 0 : q.bad.length; marks.forEach((i, n) => { const p = pos(i), up = t + .1 + n * .35, land = up + cl(1.4 + .11 * dist(p, g.boss) + (Math.random() - .5) * .6, 1.7, 4.9), close = others.filter((k) => near(pos(k), p, GLOB)).slice(0, Math.max(0, wrongs)); wrongs -= close.length; L.globs.push({ x: p.x, z: p.z, up, t: land, arm: land + ARM, to: land + STAY, n: L.globs.length, bad: close }); if (near(g.P, p, GLOB)) g.asked('Rotting Spit', { to: land + .05 }); });
      }
      const P = g.P, tock = t >= g.soakAt; if (tock) g.soakAt = t + 1; let mine = false;
      for (const q of L.globs) {
        if (!q.hit && t >= q.t) { q.hit = true; g.shake = { at: g.now, k: .25 }; if (near(P, q, GLOB)) wound(1861 * rage() * soak(), 'Rotting Spit', true); for (const i of living()) if (i !== me && (q.bad.includes(i) || near(g.mates[i], q, GLOB - .5)) && !g.flawless) hurt(i, 1861 * rage() * soak(), 'Rotting Spit', { big: true }); q.bad = []; }
        if (t < q.arm || t >= q.to) continue; if (!P.air && near(P, q, POOL)) mine = true; if (tock) for (const i of living()) if (i !== me && near(g.mates[i], q, POOL - .4)) hurt(i, 1000 * soak(), 'Rotting Spit', { tick: true });
      }
      if (mine) { const p = P.ills['Rotting Spit'] = P.ills['Rotting Spit'] || { from: t, next: t + .6, art: SPIT, bare: true, every: 1, n: 1000 * rage() }; p.to = t + .08; }
    }
    function screams(t) {
      for (const q of L.screams) if (!q.hit && t >= q.t) {
        q.hit = true; g.boiling = t; g.shake = { at: g.now, k: .9 };
        for (const i of living()) { if (!near(pos(i), g.boss, 60)) continue; const n = N.scream[0] * rage() * skin(i) * (.94 + Math.random() * .12); hurt(i, n, 'Boiling Scream', { sure: true }); if (dead(i)) continue; const each = N.scream[1] * rage() * (raid[i].role === 'tank' ? .75 : 1); L.burns.push({ who: i, from: t, to: t + 30 });
          if (i === me) g.P.ills['Boiling Scream'] = { from: t, to: t + 30.05, next: t + 2, every: 2, n: each, art: SCREAM }; else if (g.H) g.H.aura(i, 'Boiling Scream', 30.05, { every: 2, bad: 1, art: SCREAM, tick: (k) => g.H.hurt(k, each, 'Boiling Scream') }); }
      }
      const hot = t >= g.boiling && t < g.boiling + BOIL; if (hot && t >= (g.scald || 0) || g.scald > t + 1) { g.scald = t + .5; if (hot) { if (out(g.P.x, g.P.z) > SHORE + .6 && g.P.y < -.2) wound(3093, 'Boiling Water', true); for (const i of living()) if (i !== me && out(g.mates[i].x, g.mates[i].z) > SHORE + .6 && !g.flawless) hurt(i, 3093, 'Boiling Water', { big: true }); } }
    }
    // Reeking Miasma: whoever has it goes to the water, and not into it while it boils.
    const shoreward = (p, r) => { let a = Math.atan2(p.z - MZ, p.x - MX); for (const [x, z] of BLOCKS) { const b = Math.atan2(z - MZ, x - MX), d = Math.atan2(Math.sin(a - b), Math.cos(a - b)); if (Math.abs(d) < .2) a = b + (d < 0 ? -.2 : .2); } return { x: MX + Math.cos(a) * r, z: MZ + Math.sin(a) * r }; };
    function clouds(t) {
      for (const q of g.clouds) {
        if (q.done || t < q.from) continue; const i = q.who, p = pos(i); if (dead(i)) { q.done = true; q.a.to = t; if (q.q) q.q.shut = true; continue; }
        if (!q.on) { q.on = true; if (i === me) { g.P.ills['Reeking Miasma'] = { from: t, to: NEVER, art: MIASMA, bare: true }; g.asked('Reeking Miasma', { to: t + 14, by: [], ok: () => q.done }); g.word = { s: 'Reeking Miasma', c: '#a8c83a', at: t, small: true }; } else tell({ mate: i, word: 'Miasma', name: 'Reeking Miasma' }); }
        if (out(p.x, p.z) >= WASH) { wash(q, t); continue; }
        if (t >= q.next) { q.next += N.reek; for (const k of living()) if (k === i || near(pos(k), p, CLOUD)) hurt(k, 340 * rage() * soak(), 'Reeking Miasma', { tick: k !== me && i !== me, sure: true }); }
        if (i === me || q.keep) continue; const m = g.mates[i], soon = L.screams.some((s) => t < s.t && s.t < t + 2), hot = soon || t < g.boiling + BOIL + .1, own = shoreward(m, hot ? 43 : 48);
        if (t >= q.go) { if (!q.q) q.q = { ...own, shut: false }; if (hot !== q.hot) { q.hot = hot; Object.assign(q.q, own); } if (hot && out(m.x, m.z) > 42) m.lure = null; else m.lure = { q: q.q, to: NEVER, v: 4.9 }; }
      }
      if (g.clouds.length > 40) g.clouds = g.clouds.filter((q) => !q.done);
    }
    function tick(t) {
      if (left) { drift(t); return; }
      if (!his() && !due && g.dealt[1] >= plan.pool[1] * ENOUGH) due = t + 1.1;
      const got = his() ? g.dealt[0] >= plan.pool[0] : due ? t >= due : t >= since + OUTSIDE; if (t > 5 && got) change(t); drift(t); if (left) return;
      if (his() && t >= begun) { const k = kinds.filter((k) => t >= next[k].t && (t >= busy || k === 'bite' || k === 'reek')).sort((a, b) => next[a].t - next[b].t)[0]; if (k) { const n = next[k].t; DO[k](t); if (t - n > .5) next[k].t = t; later(k); } }
      spits(t); screams(t); clouds(t);
      for (const q of L.bleeds) if (t < q.to && t >= q.next) { q.next += 1; if (!dead(q.who)) hurt(q.who, N.bleed, 'Vicious Bite', { tick: true, sure: true }); }
      for (; swung < plan.swings.length && plan.swings[swung] <= t; swung++) if (t - plan.swings[swung] < .3) { const u = his() ? beast : ghost; if (g.up(u)) u.acts.push({ act: (his() ? 'bite' : 'claw') + (swung % 2 ? 'R' : 'L'), t: t + .1 }); }
      for (const u of [beast, ghost]) if (u.acts.length > 60) u.acts = u.acts.filter((a) => a.t > t - 8 || a.to > t);
    }
    // Everybody hits whichever of the two it is the turn of.
    const main = () => (his() ? 0 : 1), aims = (i, u) => (left ? -1 : main());
    const dangers = (t) => { const l = []; if (left) return l; for (const q of L.globs) if (t < q.to && t > q.up) l.push({ q, r: (q.hit ? POOL : GLOB) + 1.5, bad: q.bad, anyhow: true, cross: q.hit, dare: t < q.t ? { key: q.n, at: q.t } : t < q.arm ? { key: 'p' + q.n, at: q.arm } : { soak: 1000 } }); return l; };
    const keep = (x, z, m) => { for (const [a, b] of BLOCKS) { const d = Math.hypot(x - a, z - b); if (d < BLOCK) { x = a + (x - a) * BLOCK / (d || 1); z = b + (z - b) * BLOCK / (d || 1); } } const d = out(x, z), r = OUT - m; return d > r ? [MX + (x - MX) * r / d, MZ + (z - MZ) * r / d] : [x, z]; };
    return { reset, where: (t, p) => (g.tank ? p : look(t, p)), lies: true, mine: (u) => u.i === 1, holds: (u, t) => (u.i ? false : !his() || turn > 1 && t < since + 1.4), home: (u, t) => { if (!u) return F.at(beast.g, t); const [x, z] = at(t - since); return { x, z, f: 0 }; }, tick, aims, dangers, keep, minor: () => false, drag: () => null, takes: (u) => (left || (u ? 1 : 0) !== main() ? 0 : u || turn < 2 ? 1 : 1.2), size: (u) => (u.i ? 7 : 17),
      away: (t) => !his() || turn > 1 && t < since + 1.4, up: (u, t) => u.i === 1 && !left && !his() && t > since + 1.9, next: main, beaten: () => !!left && g.t > left + 2.5,
      edge: (x, z) => { const d = out(x, z); return d > 41 ? [(x - MX) / d, (z - MZ) / d] : null; }, pace: () => (g.P.ills['Reeking Miasma'] ? .7 : 1) * lerp(1, .68, deep(g.P.x, g.P.z)),
      ill: (i, t) => { if (i === me) return []; const l = []; if (g.clouds.some((q) => q.on && !q.done && q.who === i)) l.push(MIASMA); if (L.bleeds.some((q) => q.who === i && t < q.to)) l.push(BITE); if (!g.H && L.burns.some((q) => q.who === i && t < q.to)) l.push(SCREAM); return l; }, lit: () => new Set(g.clouds.filter((q) => q.on && !q.done).map((q) => q.who)),
      casts: () => [...L.spits.slice(-1).map((q) => ({ name: 'Rotting Spit', from: q.s, to: q.t })), ...L.screams.slice(-1).map((q) => ({ name: 'Boiling Scream', from: q.s, to: q.t }))], won: () => { L.stuns.length = 0; for (const m of g.mates) m.root = -99; } };
  },

  // The globs, the pools, the clouds and her coming and going are drawn by the replay's own fight.js. Here: where a glob will land, and whose turn it is, in large letters as it changes.
  view(g, { scene, marks }) {
    const { cl, ease } = REPLAY, T = THREE, L = parts(), old = document.getElementById('whose'), word = document.createElement('b'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (old) old.remove(); word.id = 'whose'; word.setAttribute('role', 'status');
    word.style.cssText = "position:absolute;left:0;right:0;top:var(--warn);text-align:center;pointer-events:none;font:700 60px/1.1 Philosopher,Georgia,serif;letter-spacing:.04em;-webkit-text-stroke:7px #04070d;paint-order:stroke fill;visibility:hidden"; document.getElementById('hud').before(word);
    // In a replay the stones on the rim sink away before the camera. Here one walks among them, so they stand.
    scene.traverse((m) => { if (m.isMesh && Object.hasOwn(m, 'onBeforeRender') && !m.calm) { const f = m.onBeforeRender, spot = { position: new T.Vector3() }; m.onBeforeRender = (r, s) => f(r, s, spot); } });
    function draw(t) {
      if (g.over !== 'won') for (const q of L.globs) if (t > q.up && t < q.t) { const u = cl((t - q.up) / (q.t - q.up)); marks.put(q.x, q.z, GLOB, 0, '#d98aff', .9 * ease((t - q.up) * 4), u); marks.hint(q.x, q.z, GLOB, 1, '#d98aff', .9, .12); }
      // On her turn he lies about where the melee stand, between them and the camera: thinner for those close by.
      if (!g.P.dead) g.veil = (g.veil ?? 1) + ((!g.over && g.t > 1 && !g.up(REPLAY.fight.units[0]) && Math.hypot(g.P.x - g.boss.x, g.P.z - g.boss.z) < 16 ? .3 : 1) - (g.veil ?? 1)) * .08;
      const w = g.word, s = w ? t - w.at : 9, on = s >= 0 && s < 1.7 && !g.P.dead && g.over !== 'won'; word.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      if (word.textContent !== w.s) word.textContent = w.s; word.style.color = w.c; word.style.fontSize = cl(innerWidth * (w.small ? .026 : .042), 28, w.small ? 38 : 60) + 'px'; word.style.opacity = cl((1.7 - s) / .4); word.style.transform = `scale(${still ? 1 : 1 + (1 - ease(s / .16)) * .8})`;
    }
    const reach = (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16, x = look.x - c * h * w, z = look.z - s * h * w; if (look.y + 2.7 + Math.sin(look.pitch) * w < 8 && BLOCKS.some(([a, b]) => Math.hypot(x - a, z - b) < 6)) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('gharalis', { steady: true, tank: { ...G.BOSSES.gharalis.tank, blows: { 'Gharalis the Abyssal': { every: 2.1, n: 5640 }, [GHOST]: { every: 1.7, n: 5270 } } } });
})(globalThis.GAME = globalThis.GAME || {});
