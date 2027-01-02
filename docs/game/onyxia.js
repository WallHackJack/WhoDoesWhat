// Onyxia: everything only she does (what a boss's file has to have is said in sonya.js). Her times, her flights and who was hit come from the pull, the rest is worked out live.
// Out of three kills in the logs (Dec 23, 24 and 30), before a raider's fire resistance and armor:
//   On the ground: Cleave in front every 8 seconds, 3,100 on mail and 6,050 on cloth; Flame Breath, 2 seconds, in front as far as 43 yards, 4,100 to 8,100; Wing Buffet in front, 1,400; Tail Sweep behind (from 115 degrees off her nose on)
//   as far as 37 yards, 650 and thrown up to 45 yards. Whoever lands by the egg caves wakes whelps three seconds later.
//   In the air: a Fireball every 3 seconds, about 3,300 to one raider and everybody within 8 yards of them, 65 yards a second. Deep Breath: 5 seconds, 6,698 less resistance along her whole lane, and Engulfing Flames for 6 seconds.
//   Whelps (24,079 health) hit for 400 on leather every 2 seconds; two Lair Guards (330,455): Ignite Weapon, 10 seconds of 2,749 to all in front of them; Blast Nova, 5 seconds, 3,530 within 12 yards.
//   After she has landed: Bellowing Roar, 1.5 seconds, frightens everybody within 35 yards for up to 4 seconds, and lava breaks out of the cracks 0.3 to 1.1 seconds later, 3,780 within 5 yards.
//   She has 3,989,203 health with 33 to 40 raiders. Weapons reach her from up to 16 yards off her middle.
// Guesses: the shape of the cones, the edge of the Deep Breath, whom whelps go for and how soon a tank has them, how many eggs break, the floor's cracks (the replay's own), and all places of the practice pull.
// Before the nerf of Dec 16 (five pulls of Dec 10 to 13): 6,044,247 health, guards 472,079, whelps 34,399. Everything she does was as now; Blizzard's notes say so too. A pull of after the nerf keeps its times in the air, so all the extra health comes on top at the end, on the ground.
(function (G) {
'use strict';
const PI = Math.PI, ENC = 1084, REACH = 16, FIRE = 18118, LAVA = 5, BALL = 8, NOVA = 12, ROAR = 35, TAIL = 2, WHELP = 11262, GUARD = 267197;
// The lair, as in replay/fights/onyxia/fight.js: the room, the egg caves behind it on both sides, and the way through between them.
const ROOM = [[67, 2], [64, 21], [57, 34], [48, 44], [38, 52], [20, 55], [2, 54], [-6, 56], [-14, 50], [-19, 44], [-24, 38], [-38, 36], [-48, 34], [-56, 28], [-62, 18], [-66, 12], [-82, 11], [-82, -6], [-66, -6], [-62, -13], [-56, -24], [-48, -29], [-38, -32], [-24, -33], [-19, -39], [-14, -46], [-6, -50], [20, -50], [38, -47], [48, -39], [57, -29], [64, -16]];
const flip = (p) => p.map(([x, z]) => [x, 4.5 - z]), CAVE = [[-6, 67], [-4, 56], [-14, 50], [-32, 54], [-56, 52], [-61, 36], [-74, 34], [-84, 15], [-103, 15], [-97, 44], [-74, 52], [-71, 63], [-56, 62], [-45, 56], [-38, 68], [-19, 70]], GAP = [[-17, 47], [-3, 52], [-4, 60], [-15, 57]], CAVES = [CAVE, flip(CAVE)], MOUTHS = [[-5, 61], [-5, -56.5]];
const within = (p, x, z) => p.reduce((o, [x1, z1], i) => { const [x2, z2] = p[(i + 1) % p.length]; return (z1 > z) !== (z2 > z) && x < (x2 - x1) * (z - z1) / (z2 - z1) + x1 ? !o : o; }, false);
// How many yards it is from a place to the nearest wall, less than 0 behind it
const X0 = -110, Z0 = -76, CELL = .5, NX = 364, NZ = 312; let field = null;
const measure = () => {
  const all = [ROOM, ...CAVES, GAP, flip(GAP)], inside = new Uint8Array(NX * NZ); for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL; inside[j * NX + i] = all.some((p) => within(p, x, z)) ? 1 : 0; }
  const far = (yes) => { const d = new Float32Array(NX * NZ).map((_, k) => (inside[k] === yes ? 1e6 : 0)), D = CELL * Math.SQRT2, near = (k, i, j, a, b, c) => { if (i + a >= 0 && i + a < NX && j + b >= 0 && j + b < NZ) d[k] = Math.min(d[k], d[k + a + b * NX] + c); };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; near(k, i, j, -1, 0, CELL); near(k, i, j, 0, -1, CELL); near(k, i, j, -1, -1, D); near(k, i, j, 1, -1, D); } for (let j = NZ - 1; j >= 0; j--) for (let i = NX - 1; i >= 0; i--) { const k = j * NX + i; near(k, i, j, 1, 0, CELL); near(k, i, j, 0, 1, CELL); near(k, i, j, 1, 1, D); near(k, i, j, -1, 1, D); } return d; };
  const a = far(1), b = far(0); field = a.map((v, k) => v - b[k]);
};
const wall = (x, z) => { if (!field) measure(); const u = Math.max(0, Math.min(NX - 1.01, (x - X0) / CELL)), v = Math.max(0, Math.min(NZ - 1.01, (z - Z0) / CELL)), i = u | 0, j = v | 0, p = u - i, q = v - j, k = j * NX + i; return (field[k] * (1 - p) + field[k + 1] * p) * (1 - q) + (field[k + NX] * (1 - p) + field[k + NX + 1] * p) * q; };
const inward = (x, z) => { const a = wall(x + 1, z) - wall(x - 1, z), b = wall(x, z + 1) - wall(x, z - 1), n = Math.hypot(a, b); return n < .01 ? [-x / (Math.hypot(x, z) || 1), -z / (Math.hypot(x, z) || 1)] : [a / n, b / n]; };
const cave = (x, z) => { const s = z > 2 ? 0 : 1, [a, b] = MOUTHS[s]; return within(CAVES[s], x, z) ? 0 : Math.hypot(x - a, z - b); };
// The eggs and the places where the floor's cracks meet, laid out as the replay does it
const hash = (n) => REPLAY.hash(n); let eggs = null, knots = null;
const lay = () => {
  if (eggs) return; eggs = []; for (let i = 0; i < 900 && eggs.length < 120; i++) { const x = -104 + hash(i + .2) * 100, z = (i % 2 ? 1 : -1) * (12 + hash(i + .6) * 58) + 2, s = .8 + hash(i + .9) * .8, c = CAVES.find((c) => within(c, x, z)); if (c && [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => within(c, x + a, z + b)) && eggs.every((e) => Math.hypot(e.x - x, e.z - z) > e.s + s)) eggs.push({ x, z, s }); }
  knots = []; for (let i = 0; i < 420 && knots.length < 92; i++) { const x = hash(i + .1) * 126 - 64, z = hash(i + .7) * 100 - 47; if (within(ROOM, x, z) && within(ROOM, x * 1.1 + 1, (z - 2) * 1.1 + 2) && knots.every((n) => Math.hypot(n.x - x, n.z - z) > 8.5)) knots.push({ x, z }); }
};
// A Deep Breath's lane, as the replay flies it: `broad` = how far to the side it burns, d yards along; `front` = how far the fire has come.
const STOPS = [[50.5, 6], [-50, 5.1], [37.5, -29.8], [-38.3, 25.4], [10, 35.5], [9.7, -24.3]], OFF = 1.05, FAST = 29.6;
const lane = (q, a, b0) => { const R = REPLAY, far = Math.hypot(b0.x - a.x, b0.z - a.z) > 25, n = STOPS.map(([x, z], i) => [Math.hypot(x - a.x, z - a.z), i]).sort((p, r) => p[0] - r[0])[0], o = STOPS[n[1] ^ 1], b = far ? b0 : n[0] < 15 ? { x: o[0], z: o[1] } : { x: -a.x, z: -a.z }, L = Math.hypot(b.x - a.x, b.z - a.z) || 1, over = L / FAST + .5, e = q.t + OFF + over + .1;
  const flown = (t) => { const s = t - q.t - OFF; return s <= 0 ? 0 : s >= over ? L : s < .5 ? FAST * s * s : s > over - .5 ? L - FAST * (over - s) ** 2 : FAST * (s - .25); };
  return Object.assign(q, { x: a.x, z: a.z, ux: (b.x - a.x) / L, uz: (b.z - a.z) / L, L, e, broad: (d) => 24 - 6 * R.ease((d - 38) / 26), front: (t) => Math.min(L + 16, R.lerp(-28, 20, R.ease(t - q.t)) + flown(t)) }); };

// The run in from the ramp, along the left wall as the raid does in all three kept kills: [x, z]
const LEAD = 3, WAY_IN = [[-90, 2], [-64, -1], [-44, -13], [-27, -20], [4, -20]], RUN_IN = 28 /* yards of it the player does */, OWN = 7;
const legs = WAY_IN.slice(1).map(([x, z], i) => Math.hypot(x - WAY_IN[i][0], z - WAY_IN[i][1])), upTo = (n) => legs.slice(0, n).reduce((a, b) => a + b, 0), LONG = upTo(legs.length);
const inside = (d) => { let i = 0; d = Math.max(0, d); while (i < legs.length - 1 && d > legs[i]) d -= legs[i++]; const k = d / legs[i], [a, b] = WAY_IN[i], [x, z] = WAY_IN[i + 1]; return [a + (x - a) * k, b + (z - b) * k]; };
const round = (d) => { let x = 0, z = 0; for (let k = -4; k <= 4; k++) { const p = inside(d + k); x += p[0]; z += p[1]; } return [x / 9, z / 9]; }; // the same without corners
// Places from log rows, twenty times a second from the start of the run to a little past 0; what stands is turned as the log says, what runs as it runs
const HZ = 20, EARLY = -LEAD - .5, course = (rows, c) => {
  const n = Math.round((1 - EARLY) * HZ) + 1, raw = [], o = []; let i = 0; for (let k = -7; k < n + 7; k++) { const t = EARLY + k / HZ; while (i < rows.length - 1 && rows[i + 1][0] <= t) i++; const a = rows[i], b = rows[Math.min(i + 1, rows.length - 1)], u = b[0] > a[0] ? Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))) : 0; raw.push([a[1] + (b[1] - a[1]) * u - c[0], c[1] - a[2] - (b[2] - a[2]) * u, a[3]]); }
  let f = rows[0][3], d = 0; for (let k = 0; k < n; k++) { let x = 0, z = 0; for (let j = 0; j < 15; j++) { x += raw[k + j][0]; z += raw[k + j][1]; } x /= 15; z /= 15; const p = o[k - 1], step = p ? Math.hypot(x - p.x, z - p.z) : 0; f = REPLAY.turn(f, step * HZ > 3 ? Math.atan2(-(z - p.z), x - p.x) : raw[k + 7][2], .2); o.push({ x, z, f, d: d += step, v: step * HZ }); } return o; };
const on = (l, t) => { const u = Math.max(0, Math.min(l.length - 1.001, (t - EARLY) * HZ)), i = u | 0, k = u - i, a = l[i], b = l[i + 1], m = (n) => a[n] + (b[n] - a[n]) * k; return { x: m('x'), z: m('z'), f: REPLAY.turn(a.f, b.f, k), d: m('d'), v: m('v') }; };

(G.BOSSES = G.BOSSES || {}).onyxia = {
  tank: { blows: { Onyxia: { every: 2.4, n: 5850 } }, magic: /Breath|Fireball|Flames|Lava|Ignite|Nova/, front: 44, flank: [1.3, 1.85], heal: 1.9 /* a raid of forty */ },
  enc: ENC, id: 'onyxia', name: 'Onyxia', raid: "Onyxia's Lair", files: [], reach: REACH, lead: LEAD, start: 15, dist: 27, from: { 'Whelp Bite': 'Onyxian Whelp', 'Ignite Weapon': 'Onyxian Lair Guard', 'Blast Nova': 'Onyxian Lair Guard' },
  colors: { Breath: '#ff3d12', Fireball: '#ff9a2e', 'Flame Breath': '#ff7a1f', 'Bellowing Roar': '#c07bff', 'Wing Buffet': '#9a86d0' },
  live: /^(Fireball|Breath|Tail Sweep)$/, // for healers: aimed by the game itself, so not taken from the log (healing.js)
  art: { Fireball: 10151, Breath: FIRE, 'Engulfing Flames': FIRE, 'Flame Breath': FIRE, 'Lava Eruption': FIRE, 'Tail Sweep': 15847, 'Wing Buffet': 18500, Cleave: 20569, 'Bellowing Roar': 1259718, 'Ignite Weapon': 1298438, 'Blast Nova': 4068, 'Whelp Bite': 17260 },
  ground: () => 0,

  // A pull nobody ever did, for a raid of 20 to 40: her own timings, and everything that goes by how many they are. Her health is what a middling raid of that size does in the time a real kill took; guards have their share of a raid of forty's;
  // three whelps for every four raiders (forty had about 40, some of them woken by mistake). One tank takes as much as ever. How whelps, lava and mistakes go by size is a guess, straight along with it.
  sizes: { from: 20, to: 40, by: 5, usual: 40 },
  practice(size) {
    const Z = this.sizes, N = Math.max(Z.from, Math.min(Z.to, size | 0 || Z.usual)), CREW = G.crewOf(N), nth = CREW.map((w, i) => { const far = (q) => (/ranged|healer/.test(q[2]) ? 'far' : q[2]); return CREW.slice(0, i).filter((q) => far(q) === far(w)).length; }), many = (r) => CREW.filter((w) => w[2] === r).length, TANKS = many('tank'), victim = (k) => TANKS + k * 7 % (N - TANKS);
    const { c, room } = WDW.REPLAYS[ENC], LEN = 334, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; }, along = (K, t) => { let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], k = b[0] > a[0] ? R.cl((t - a[0]) / (b[0] - a[0])) : 0; return [R.lerp(a[1], b[1], k), R.lerp(a[2], b[2], k)]; };
    const WAY = [[0, -1, 3], [6, -1, 3], [11, 37, -14], [84, 37, -14], [92.5, -40, 6], [101, -40, 6], [108, 50.5, 6], [129.8, 50.5, 6], [133.7, -50, 5], [159, -50, 5], [162, -38, 25], [181, -38, 25], [184, -50, 5], [205, -50, 5], [209, 50.5, 6], [231, 50.5, 6], [234.5, 32, 6], [238, 31, 6], [241, 42, 4], [LEN, 42, 4]], bossAt = (t) => along(WAY, t);
    const look = (t) => { if (t < 6) return PI; if (t < 84) return .52; if (t < 101) return PI; if (t < 234) { const [x, z] = bossAt(t); return Math.atan2(z - 2, -x); } return .07; };
    const cleaves = [12.8, 23.2, 31.5, 38.8, 45, 53.2, 59.6, 66.9, 75.6, 244.6, 260.5, 269.6, 296.7, 311.6, 322.4], flames = [21.4, 36, 50.6, 63.9, 78.5, 250.9, 266.6, 287.3, 300.6, 317.6, 328.5], buffets = [16.8, 43.5, 73.8], tails = [18.2, 38.8, 55.9, 75.3, 252.5, 267, 295, 313.1], roars = [237, 262.5, 289.2, 308.6, 324.4], breaths = [128.8, 204.1], balls = [117.1, 120, 123.1, 138.9, 141.9, 145, 148, 151, 154, 157, 165.6, 168.6, 171.7, 174.7, 177.7, 180.7, 188.7, 192.3, 195.3, 198.3, 214.2, 217.2, 220.2, 223.9, 226.9, 229.9];
    const guards = [[117.1, -5], [117.5, 5]], den = (k, t) => along([[guards[k][0], -56, guards[k][1]], [guards[k][0] + 5, k ? -22 : -34, k ? -33 + 6 : -27], [LEN, k ? -22 : -34, k ? -33 + 6 : -27]], t), WHELPS = Math.round(N * .75), born = Array.from({ length: WHELPS }, (_, k) => { const u = k / WHELPS; return (u < .4 ? 103 : u < .55 ? 114 : u < .9 ? 211 : 230) + k * .37 % 3; }).sort((a, b) => a - b);
    // Everybody's place: her flanks while she stands, spread out north and south of her lanes while she flies, the guards for weapons
    const raid = G.crew((i, role) => {
      const close = role === 'tank' || role === 'melee', n = nth[i], at = n >> 1, M = many('melee'), side = n % 2 ? 1 : -1, home = (t) => {
        const [x, z] = bossAt(t < 8 ? 11 : t), f = look(t < 8 ? 11 : t), stand = role === 'tank' ? [i * .12 - .06, 17] : role === 'melee' ? [side * (1.44 + (at % 4) * .13), 11 + at % 3] : [side * (1.15 + (at % 5) * .13), 23 + (at / 5 | 0) * 3.5 + at % 2];
        const flank = [x + Math.cos(f + stand[0]) * stand[1], z - Math.sin(f + stand[0]) * stand[1]], up = close ? (t < 117 ? [6 + i % 8 * 3, -33 - i % 2 * 5] : t < 190 ? (role === 'tank' ? [-34 + i * 12 % 24, -23 + (i >> 1) * 2] : [(t < 152 ? -34 : -22) + (n - (M - 1) / 2) * Math.min(1.6, 9 / M), -29.5 - n % 2]) : [4 + i % 8 * 4, -33 - i % 2 * 6]) : side < 0 ? [6 + at % 5 * 9, -35 - (at / 5 | 0) * 5 - at % 2] : [-6 + at % 6 * 9, 40 + (at / 6 | 0) * 5 + at % 2];
        const a = R.ease((t - 86) / 12), b = R.ease((t - 233) / 7), k = a * (1 - b); return [R.lerp(flank[0], up[0], k), R.lerp(flank[1], up[1], k)]; }, start = (t) => { const [x, z] = home(11.5), there = !i ? 11 : 8 + Math.hypot(x + 14, z + 21) / 9; if (t >= there) return home(Math.max(t, 11.5)); return along(!i ? [[0, -62, 0], [5.4, -8, -1], [6.6, 9, -7], [11, x, z]] : [[2 - i * .12, -62 - i % 3 * 2, i % 4 - 1], [4.4, -41 - i % 3 * 2, -14 + i % 4], [8, -12 - i % 4 * 2, -23 + i % 5], [there, x, z]], t); };
      const rows = []; for (let t = -1; t <= LEN; t += .5) { const p = start(t), [X, Z] = close && t > 117 && t < 190 ? den(t < 152 ? 0 : 1, t) : bossAt(t); rows.push([t, ...put(...p), Math.atan2(-(Z - p[1]), X - p[0]), 1]); } return rows;
    }, CREW);
    const track = (at, f, a, b) => { const o = []; for (let t = a; t <= b; t += .5) o.push([t, ...put(...at(t)), f(t), 1]); return o; };
    const units = [{ name: 'Onyxia', npc: 10184, from: 0, to: LEN, died: true, at: track(bossAt, look, -1, LEN) }, ...guards.map(([t], k) => ({ name: 'Onyxian Lair Guard', npc: GUARD, max: Math.round(330455 * N / 40), from: t, to: LEN, died: true, at: track((q) => den(k, q), () => -1.57, t, LEN) })), ...born.map((t, k) => ({ name: 'Onyxian Whelp', npc: WHELP, max: 24079, from: t, to: LEN, died: true, at: track(() => [2 + k * 5, -30], () => 0, t, t + 1) }))];
    // What each of them does: weapons on whatever stands on the ground, the rest on her, half of it on whelps while there are any
    const left = units.map((u) => u.max || 1e12), main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, blows = [], hits = [];
    CREW.forEach(([, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) blows.push([t, i, (dps || 330) * step * .82 * (.7 + R.hash(t * 3 + i) * .6)]); }); blows.sort((a, b) => a[0] - b[0]);
    for (const [t, i, n] of blows) { const [cls, , role] = CREW[i], close = role === 'melee' || role === 'tank', on = (npc) => units.findIndex((u, k) => k && u.npc === npc && t > u.from + 5 && left[k] > 0), g = on(GUARD), w = on(WHELP), up = t > 90 && t < 237; const u = close ? (g > 0 ? g : w > 0 ? w : up ? -1 : 0) : w > 0 && i % 2 ? w : 0; if (u < 0 || role === 'healer' && n < 1) continue; const k = Math.min(Math.round(n), left[u]); left[u] -= k; if (u && left[u] <= 0) units[u].to = t; hits.push([t, i, k, 1, 0, 0, spell(main[cls] || 'Melee'), u]); }
    units[0].max = Math.round(3989203 * N / 40); // for G.stout; what she really has comes of what this raid does (pull.js)
    const casts = [], hurt = [], cast = (s, e, n, u = 0, on = null) => casts.push([s, 'start', n, u, on], [e, 'done', n, u, on]), hit = (t, i, n, name) => hurt.push([t, i, n, spell(name), 0, 0]);
    for (const t of cleaves) casts.push([t, 'done', 'Cleave', 0, null]); for (const t of tails) casts.push([t, 'done', 'Tail Sweep', 0, null]); for (const t of buffets) cast(t - 1, t, 'Wing Buffet'); for (const t of flames) cast(t - 2, t, 'Flame Breath'); for (const t of roars) cast(t - 1.5, t, 'Bellowing Roar'); for (const t of breaths) cast(t - 5, t, 'Breath'); balls.forEach((t, k) => cast(t - 3, t, 'Fireball', 0, victim(k * 2 + 3)));
    guards.forEach((_, k) => { const w = k + 1; for (const [t, n, s] of [[124.5, 'Ignite Weapon', 2], [147, 'Blast Nova', 5], [152, 'Ignite Weapon', 2], [172, 'Blast Nova', 5]]) if (t < units[w].to) cast(t - s, t, n, w); }); casts.sort((a, b) => a[0] - b[0]);
    for (let t = 9; t < LEN; t += 2.4) if (t < 84 || t > 240) hurt.push([t, 0, 1500, 0, 0, 0]); for (const t of flames) hit(t, 0, 4600, 'Flame Breath');
    // whelps bite until they are dead: a tank more often than not, else anybody
    units.forEach((u, k) => { if (u.npc === WHELP) for (let t = u.from + 4 + R.hash(k); t < Math.min(u.to, LEN); t += 2) { const tank = R.hash(k + t) < .6; hurt.push([t, tank ? 1 + k % (TANKS - 1) : victim(k * 3 + (t / 8 | 0)), tank ? 250 : 400, 0, 0, k]); } });
    // who gets it wrong: one in eight in each Deep Breath, one beside every other Fireball, one in seven over the lava, one in ten in one of three Tail Sweeps
    const some = (n, t, k, much, name) => { for (let j = 0; j < Math.round(n); j++) hit(t + j * .13 % .5, victim(k + j), much, name); };
    breaths.forEach((t, k) => some(N / 8, t + 1.2, k * 5, 5000, 'Breath')); balls.forEach((t, k) => { if (k % 2) some(1, t + .8, k + 1, 2900, 'Fireball'); }); roars.forEach((t, k) => some(N / 7, t + .5, k * 4, 3024, 'Lava Eruption')); some(N / 10, 55.9, 3, 640, 'Tail Sweep'); some(N / 10, 295, 9, 640, 'Tail Sweep'); hurt.sort((a, b) => a[0] - b[0]);
    return { id: 'onyxia', name: 'Onyxia', where: '', kill: true, len: LEN, c, room, units, raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase: [], press: [], power: [], auras: [] };
  },

  // The log's fight begins with everybody at the ramp and her asleep in the middle. Here it begins once a tank has her and drags her away; what is before that is the run in.
  // Raiders the log hasn't seen yet by then come in along the same way, no faster than it takes them to be where it sees them first.
  trim(P) {
    const [a] = P.units[0].at, moved = P.units[0].at.find((r) => Math.hypot(r[1] - a[1], r[2] - a[2]) > 6), S = Math.min(20, moved ? moved[0] : 0) + 1.5, late = (l) => l.filter((r) => r[0] >= S).map((r) => [r[0] - S, ...r.slice(1)]), all = (l) => l.map((r) => [r[0] - S, ...r.slice(1)]);
    const lead = (rows, i) => { if (!rows.length) return rows; const b = S - LEAD - 1, [t1, X, Y, , h] = rows[0]; if (t1 <= b) return rows; const x = X - P.c[0], z = P.c[1] - Y; let near = LONG, best = 1e9; for (let d = 0; d <= LONG; d += 2) { const [p, q] = inside(d), e = Math.hypot(p - x, q - z); if (e < best) { best = e; near = d; } }
      const full = best + near, v = Math.min(9, Math.max(3, (full - 6 - i % 7 * 3) / (t1 - b))), side = (i % 5 - 2) * 1.1, o = []; for (let t = t1 - .5; t > b - .5; t -= .5) { const back = Math.min(full, v * (t1 - t)); let p, q; if (back < best) { const [u, w] = inside(near), k = back / (best || 1); p = x + (u - x) * k; q = z + (w - z) * k; } else [p, q] = round(near - (back - best)); const k = Math.min(1, back / 8); o.unshift([t, P.c[0] + p, P.c[1] - q - side * k, 0, h]); } return [...o, ...rows]; };
    return { ...P, len: P.len - S, raid: P.raid.map((r, i) => ({ ...r, at: all(lead(r.at, i)), ...(r.dead && { dead: r.dead.map((d) => [d[0] - S, d[1] - S, ...d.slice(2).map((q) => (typeof q === 'number' ? q - S : q))]) }) })), units: P.units.map((u, i) => ({ ...u, from: i ? u.from - S : -99, to: u.to - S, at: all(u.at) })), hits: late(P.hits), heals: late(P.heals || []), hurt: late(P.hurt), casts: late(P.casts), power: (P.power || []).map((w) => (w ? { ...w, at: all(w.at || []), max: Array.isArray(w.max) ? all(w.max) : w.max } : w)) };
  },

  // A slow kill: what she did after her second roar on the ground comes again.
  // She doesn't fall in the air: not before her first roar after she has landed
  until: (P) => { const spat = P.casts.filter((q) => q[2] === 'Fireball').at(-1), down = spat && P.casts.find((q) => q[2] === 'Bellowing Roar' && q[1] === 'done' && q[0] > spat[0]); return down ? down[0] + 5 : 0; },
  lap(P, end) { const spat = P.casts.filter((q) => q[2] === 'Fireball').at(-1), down = P.casts.filter((q) => q[2] === 'Bellowing Roar' && q[1] === 'done' && (!spat || q[0] > spat[0])).map((q) => q[0]); return { from: Math.min(end - 20, Math.max(end - 60, (down[0] || 0) + 10)), gap: 2 }; },
  prepare({ P, D, plan, LEN, MORE, again, all, wrong, name, done, start, victims, at }) {
    plan.runup = { her: course(P.units[0].at, P.c), raid: P.raid.map((r) => (r.at.length ? course(r.at, P.c) : null)) };
    const spot = (r) => ({ x: r[1] - P.c[0], z: P.c[1] - r[2] }), tanks = new Set(P.raid.map((r, i) => (r.role === 'tank' ? i : -1))), dps = (l) => l.filter((i) => !tanks.has(i));
    const firm = G.milder(P) ? 10 / 7 : 1; // pre-nerf: guards and whelps
    D.units = P.units.map((u, i) => (!i ? { ...u, to: LEN + MORE, died: false, at: again(u.at, true) } : u.npc === WHELP || u.npc === GUARD ? { ...u, live: true, max: Math.round(u.max * firm) } : { ...u, name: 'left out', hide: true }));
    plan.adds = P.units.map((u, i) => (i && (u.npc === WHELP || u.npc === GUARD) ? { i, npc: u.npc, from: u.from, to: u.to, at: u.at.map((r) => ({ t: r[0], f: r[3], ...spot(r) })) } : null)).filter((q) => q && q.from < LEN);
    for (let k = 0; k < 12; k++) D.units.push({ name: 'Onyxian Whelp', npc: WHELP, max: Math.round(24079 * (G.boss.early ? 10 / 7 : 1)), live: true, spare: true }); D.auras = [];
    const from = (n) => all.filter((c) => c[2] === n && c[1] === 'done').map((c) => [c[0], c[3]]), hit = (n, a, b) => dps(victims(n, a, b));
    plan.cleaves = done('Cleave').map((t) => ({ t, bad: hit('Cleave', t - .3, t + .3) })); plan.flames = done('Flame Breath').map((t) => ({ t, bad: hit('Flame Breath', t - .3, t + .5) })); plan.buffets = done('Wing Buffet').map((t) => ({ t, bad: hit('Wing Buffet', t - .3, t + .3) })); plan.tails = done('Tail Sweep').map((t) => ({ t, bad: hit('Tail Sweep', t - .3, t + .5) }));
    plan.breaths = done('Breath').map((t) => ({ s: start('Breath', t), t, bad: victims('Breath', t - .1, t + 6) }));
    plan.balls = all.filter((c) => c[2] === 'Fireball' && c[1] === 'done').map((c, k, l) => { const land = victims('Fireball', c[0], Math.min(c[0] + 2.4, l[k + 1] ? l[k + 1][0] : 1e9)); const who = c[4] !== null && c[4] >= 0 ? c[4] : land.length ? land[0] : -1; return { s: start('Fireball', c[0]), t: c[0], who, bad: land.filter((i) => i !== who) }; });
    plan.roars = done('Bellowing Roar').map((t) => { const l = wrong.filter((h) => name(h) === 'Lava Eruption' && h[0] > t - .2 && h[0] < t + 3 && h[1] !== plan.me); return { s: start('Bellowing Roar', t), t, lava: l.map((h) => { const p = spot(at(D.raid[h[1]].at, h[0])); return { d: h[0] - t, who: h[1], x: p.x, z: p.z }; }) }; });
    plan.novas = from('Blast Nova').map(([t, u]) => ({ s: t - 5, t, u, bad: victims('Blast Nova', t - .3, t + .5) })); plan.ignites = from('Ignite Weapon').map(([t, u]) => ({ s: t - 2, t, u }));
    // Whom a Fireball is for is the game's to choose, so the replay engine hears only that she casts one.
    all.forEach((c, i) => { if (c[2] === 'Fireball') all[i] = [...c.slice(0, 4), null, ...c.slice(5)]; });
    return /^(Blast Nova|Ignite Weapon|Teleport to Player|Heated Ground)$/;
  },

  sim(g, { wound, wrong, thrown, living, clumsy, pos, tell, any, off }) {
    const R = REPLAY, { cl, lerp } = R, { F, plan, me } = g, { units, raid } = F, boss = units[0], soak = (low = .75) => low + Math.random() * (1 - low), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), roll = () => .9 + Math.random() * .2; lay();
    const spares = units.filter((u) => u.spare), all = raid.map((r, i) => i).filter((i) => raid[i].role === 'tank'), help = all.filter((i) => i !== me), tanks = help.length ? help : all /* whelps and guards are the other tank's if there is one */, T = () => g.tank, shaman = raid.some((r) => r.cls === 'Shaman'), lift = (t) => F.lift(0, Math.min(t, F.LEN - 1)), flies = (t) => lift(t) > 3, whelp = (u) => u.npc === WHELP, info = new Map(plan.adds.map((q) => [q.i, q])), up = (u) => u.live && g.up(u);
    const reset = () => {
      const copy = (l) => l.map((q) => ({ ...q })); for (const k of ['cleaves', 'flames', 'buffets', 'tails', 'balls', 'roars', 'novas', 'ignites']) g[k] = copy(plan[k]); g.breaths = plan.breaths.map((q) => lane({ ...q, met: false, singed: [] }, F.at(boss.g, q.t), F.at(boss.g, q.t + 5.9)));
      g.lavas = []; g.cracked = []; g.nests = []; g.stirred = 0; g.wing = false; boss.acts.push(...g.balls.map((q) => ({ act: 'spit', t: q.t }))); boss.acts.sort((a, b) => a.t - b.t); for (const u of units) u.mind = null; for (const q of plan.adds) q.out = false;
    };
    // she looks at whoever the Fireball is for
    // Before 0: where the log had them, and over the last second across to where the replay has them
    const across = (l, p, t) => { if (!l) return p; const a = on(l, t), k = R.ease((t + .9) / .9); return { ...p, x: lerp(a.x, p.x, k), z: lerp(a.z, p.z, k), f: R.turn(a.f, p.f, k), v: a.v, d: a.d }; };
    const whence = (i, t) => across(plan.runup.raid[i], F.at(raid[i].g, t), t), hers = F.at(boss.g, 0).d - on(plan.runup.her, 0).d;
    // The player: an even run that slows to their own speed by the end
    const quick = (RUN_IN - OWN * .5) / (LEAD - .5), gone = (t) => { const s = t + LEAD, e = s - (LEAD - 1); return e < 0 ? quick * s : quick * s - (quick - OWN) * e * e / 2; };
    const march = (t) => { const d = LONG - RUN_IN + gone(t), [x, z] = round(d), [a, b] = round(d - .5), [u, w] = round(d + .5); return { x, z, f: Math.atan2(-(w - b), u - a) }; };
    function where(t, p) { if (t < 0 && T()) return Object.assign(p, on(plan.runup.her, -LEAD), { v: 0 }); /* a player who tanks fetches her from the middle */ if (t < 0) { const q = across(plan.runup.her, p, t); q.d += hers; return q; } if (!T()) for (const q of g.flames || []) if (t > q.t - 2.1 && t < q.t + .3) p.f = R.turn(p.f, F.at(boss.g, q.t).f, cl((t - q.t + 2.1) / .5) * cl((q.t + .3 - t) / .2)); /* she turns to where the Flame Breath will go as she draws it */ for (const q of g.balls || []) if (q.aim && t > q.s && t < q.t + .4) { const w = q.out ? q : pos(q.who); p.f = R.turn(p.f, Math.atan2(-(w.z - p.z), w.x - p.x), cl((t - q.s) / .8) * cl((q.t + .4 - t) / .3)); } return p; }
    // How far off her nose somebody stands, in radians, and how far away
    const seen = (p) => { const b = g.boss; return { a: off(Math.atan2(-(p.z - b.z), p.x - b.x), b.f), d: dist(p, b) }; };
    const sting = (l, share, by) => { if (!g.flawless) for (const i of l) wrong(i, share, by); };
    // Those who are in it. In the log's own fight those of the log, else as many of whoever is closest.
    const caught = (q, l) => (g.flawless ? [] : g.random ? clumsy(q, l.length) : l);

    // ---- whelps and guards ----
    const hatch = (x, z, n, t, who) => { const s = z > 2 ? 0 : 1, l = eggs.filter((e) => (e.z > 2 ? 0 : 1) === s && !g.cracked.includes(e)).sort((a, b) => dist(a, { x, z }) - dist(b, { x, z })); for (let k = 0; k < n && l[k]; k++) { g.cracked.push(l[k]); g.nests.push({ x: l[k].x, z: l[k].z, s: l[k].s, t: t + k * .35, who }); } };
    const goal = (t, u) => { const l = g.targets(), tank = tanks.filter((i) => l.includes(i)); return Math.random() < .55 && tank.length ? any(tank) : l.length ? any(l) : me; };
    const wake = (u, x, z, who, t, way) => { g.spawn(u, { x, z, f: Math.random() * 6.28 }); u.mind = { who, way, since: t, next: t + 2 + Math.random(), turn: u.i * 2.4 }; };
    function chase(u, t) {
      const s = u.spot, m = u.mind, b = pos(m.who), gone = m.who === me ? g.P.dead : g.mates[m.who].dead; if (gone) { m.who = goal(t, u); m.since = t; return; }
      // a tank who is near takes it off whoever it bites, sooner or later
      if (!tanks.includes(m.who) && t > m.since + (g.how.tanks === 1 ? 8 : 5)) { const k = tanks.find((i) => (i === me ? !g.P.dead : !g.mates[i].dead) && dist(pos(i), s) < 13); if (k !== undefined || t > m.since + 14) { m.who = k ?? goal(t, u); m.since = t; return; } }
      if (g.wounds[u.i].stun) return; if (m.who !== me && tanks.includes(m.who) && t > m.since + 16) { m.who = goal(t, u); m.since = t; return; }
      const to = m.way ? { x: m.way[0], z: m.way[1] } : { x: b.x + Math.cos(m.turn) * 1.7, z: b.z + Math.sin(m.turn) * 1.7 }, d = dist(s, to), v = d > .4 ? Math.min(8.5, d / g.dt) : 0; if (m.way && d < 3) { m.way = null; return; }
      if (v) { s.x += (to.x - s.x) / d * v * g.dt; s.z += (to.z - s.z) / d * v * g.dt; } s.v = v > 1 ? v : 0; s.d += v * g.dt; const eye = m.way ? to : b; s.f = R.turn(s.f, Math.atan2(-(eye.z - s.z), eye.x - s.x), Math.min(1, g.dt * 9));
      if (t >= m.next && dist(s, b) < 3.6) { m.next = t + 2; u.acts.push({ act: 'nip', t }); if (u.acts.length > 6) u.acts.shift(); if (m.who === me) T() ? T().hit(u.i, 540, 'Whelp Bite') : wound(400 * roll(), 'Whelp Bite'); }
    }
    function stand(u, t) { // a guard goes where the log had it and hits whoever is in front
      if (T() && held(u, t)) return; const q = info.get(u.i), s = u.spot, m = u.mind; let i = m.at; while (i < q.at.length - 1 && q.at[i + 1].t <= t) i++; m.at = i; const a = q.at[i], b = q.at[Math.min(i + 1, q.at.length - 1)], k = b.t > a.t ? cl((t - a.t) / (b.t - a.t)) : 0, x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k), d = Math.hypot(x - s.x, z - s.z), v = Math.min(9, d / g.dt * .3); if (d > .05) { s.x += (x - s.x) / d * v * g.dt; s.z += (z - s.z) / d * v * g.dt; } s.v = v > 1.5 ? v : 0; s.d += v * g.dt;
      if (!m.nova) s.f = R.turn(s.f, s.v > 3 ? Math.atan2(-(z - s.z), x - s.x) : a.f, Math.min(1, g.dt * 6)); // it faces whom it faced in the log, a tank nearly always
      if (t >= m.next && !m.nova) { m.next = t + (t < m.lit ? 3 : 2.2); u.acts.push({ act: 'slash', t }); const P = g.P, a = off(Math.atan2(-(P.z - s.z), P.x - s.x), s.f), d = dist(P, s); if (t < m.lit && d < 8 && a < .85) wound(2749 * soak(.7), 'Ignite Weapon', true); }
    }
    // A guard the player has: it follows them. Without another tank it comes by itself.
    function held(u, t) {
      const m = u.mind, s = u.spot, P = g.P; if (!help.some((i) => !g.mates[i].dead) && t > m.next + 1) m.who = me; if (m.who !== me) return false; if (g.wounds[u.i].stun) return true;
      const d = dist(P, s), a = Math.atan2(-(P.z - s.z), P.x - s.x); if (m.nova) { s.v = 0; return true; } s.v = d > 5 ? 8 : 0; if (s.v) { const k = Math.min(d - 4.5, 8 * g.dt) / d; s.x += (P.x - s.x) * k; s.z += (P.z - s.z) * k; s.d += 8 * g.dt; } s.f = R.turn(s.f, a, Math.min(1, g.dt * 6));
      if (t >= m.next && d < 7) { const lit = t < m.lit; m.next = t + (lit ? 3 : 2.1); u.acts.push({ act: 'slash', t }); if (lit) { wound(2749 * soak(.7), 'Ignite Weapon', true); for (const i of living()) if (i !== me && raid[i].role !== 'tank' && dist(g.mates[i], s) < 8 && off(Math.atan2(-(g.mates[i].z - s.z), g.mates[i].x - s.x), s.f) < .85) T().burn(i, .4, 'Ignite Weapon'); } else T().hit(u.i, 2100, 'Melee'); } return true;
    }
    g.hears.push((kind, o) => { if (kind === 'hit' && T() && units[o.u].mind && whelp(units[o.u])) units[o.u].mind.who = me; });
    function brood(t) {
      for (const q of plan.adds) { const u = units[q.i]; if (q.npc === GUARD) { if (!q.out && t >= q.from) { q.out = true; g.spawn(u, { x: q.at[0].x, z: q.at[0].z }); u.mind = { at: 0, next: t + 3, lit: -9 }; } }
        // the log sees a whelp only once it fights, so it sets out from the eggs some seconds earlier
        else if (!q.out && t >= q.from - 4) { q.out = true; const s = q.at[0].z > 2 ? 0 : 1; hatchlings.push({ u, side: s }); } }
      for (const { u, side } of hatchlings.splice(0)) { const l = eggs.filter((e) => (e.z > 2 ? 0 : 1) === side).sort((a, b) => Math.hypot(a.x - MOUTHS[side][0], a.z - MOUTHS[side][1]) - Math.hypot(b.x - MOUTHS[side][0], b.z - MOUTHS[side][1])), e = l[Math.floor(Math.random() * Math.min(9, l.length))]; g.nests.push({ x: e.x, z: e.z, s: e.s, t, done: true }); wake(u, e.x, e.z, goal(t, u), t, MOUTHS[side]); }
      for (const q of g.nests) if (!q.done && t >= q.t) { q.done = true; const u = spares.find((u) => !up(u) && !(t < u.dies + 2 && u.dies < 1e9)); if (u) { wake(u, q.x, q.z, q.who, t, cave(pos(q.who).x, pos(q.who).z) > 0 ? MOUTHS[q.z > 2 ? 0 : 1] : null); u.mind.egg = true; } }
      for (const u of units) if (up(u) && u.mind) { if (whelp(u)) chase(u, t); else stand(u, t); }
      // Somebody among the eggs, or thrown to where they lie
      const P = g.P; if (!P.dead && t > g.stirred) { const c = cave(P.x, P.z); if (c === 0 && eggs.some((e) => !g.cracked.includes(e) && dist(e, P) < 3.5)) { g.stirred = t + 2; hatch(P.x, P.z, 3, t + .5, me); } else if (P.swept && !P.pushed) { P.swept = false; if (c < 9) { g.stirred = t + 4; hatch(P.x, P.z, 4, t + 2.4, me); } } }
    }
    const hatchlings = [];

    function tick(t) {
      const P = g.P, b = g.boss, low = !flies(t); brood(t);
      for (const q of g.cleaves) if (!q.hit && t >= q.t) { q.hit = true; const s = seen(P); if (low && s.a < .8 && s.d < 22) T() ? T().hit(0, 6200, 'Cleave') : wound(3700 * soak(), 'Cleave', true); if (low && T()) T().sweep('Cleave', .8, 20, .8); sting(q.bad, .42, 'Cleave'); }
      for (const q of g.flames) if (!q.told && t >= q.t - 2) { q.told = true; const s = seen(P); if (low && !T() && s.a < .7 && s.d < 42) g.asked('Flame Breath', { to: q.t + .05 }); }
      for (const q of g.flames) if (!q.hit && t >= q.t) { q.hit = true; const s = seen(P); if (low && s.a < .7 && s.d < 42) wound(T() ? 6600 * soak(.8) : 7900 * soak(.7), 'Flame Breath', true); if (low && T()) T().sweep('Flame Breath', .7, 42, .8); sting(q.bad, .8, 'Flame Breath'); }
      for (const q of g.buffets) if (!q.hit && t >= q.t) { q.hit = true; const s = seen(P); if (low && s.a < .9 && s.d < 28) { wound(1400 * roll(), 'Wing Buffet', true); thrown(b, 12, .8); } if (low && T()) T().sweep('Wing Buffet', .9, 26, .2); sting(q.bad, .2, 'Wing Buffet'); }
      for (const q of g.tails) if (!q.hit && t >= q.t) { q.hit = true; const s = seen(P); if (low && s.a > TAIL && s.d < 36) { wound(680 * roll(), 'Tail Sweep', true); if (!P.dead) { thrown(b, 28 + Math.random() * 14, 1.3); P.swept = true; } }
        for (const i of g.astray ? living().filter((i) => i !== me && raid[i].role !== 'tank' && seen(g.mates[i]).a > TAIL && seen(g.mates[i]).d < 36) : q.bad) { wrong(i, .1, 'Tail Sweep'); const m = g.mates[i], d = dist(m, b) || 1; if (g.astray && !m.dead) m.fly = { t, x: (m.x - b.x) / d * 24, z: (m.z - b.z) / d * 24 }; } }
      for (const q of g.balls) {
        if (!q.aim && t >= q.s) { q.aim = true; const l = g.targets(BALL + 1); if (g.random || !l.includes(q.who)) { q.who = l.length ? any(l) : me; q.bad = []; q.moved = true; } }
        if (!q.out && t >= q.t) { q.out = true; const p = pos(q.who); q.x = p.x; q.z = p.z; q.from = { x: b.x + Math.cos(b.f) * 14, z: b.z - Math.sin(b.f) * 14, y: lift(t) + 6 }; q.land = q.t + cl(dist(p, b) / 65, .35, 1.6); }
        if (q.out && !q.hit) { const p = pos(q.who); q.x = p.x; q.z = p.z; if (t >= q.land) { q.hit = true; if (dist(P, q) < BALL) wound(3700 * soak(.8), 'Fireball', true); if (q.who !== me) { const i = q.who, m = g.mates[i]; if (g.H) g.H.hurt(i, 3300 * roll(), 'Fireball'); else if (!m.dead) { tell({ mate: i, n: Math.round(3300 * roll()), name: 'Fireball', big: true }); if (g.random) m.hurt = Math.min(g.flawless ? .5 : .97, m.hurt + 3000 / raid[i].max); } } sting(g.astray ? living().filter((i) => i !== me && i !== q.who && dist(g.mates[i], q) < BALL) : q.bad, .42, 'Fireball'); g.shake = { at: g.now, k: dist(P, q) < 14 ? .45 : .12 }; } }
      }
      const lies = (q, p) => { const x = p.x - q.x, z = p.z - q.z, d = x * q.ux + z * q.uz; return d > -28 && d < q.L + 16 && Math.abs(z * q.ux - x * q.uz) < q.broad(d); };
      for (const q of g.breaths) if (!q.told && t >= q.s) { q.told = true; if (lies(q, P)) g.asked('Deep Breath', { to: q.e + .5, by: ['Breath'] }); }
      for (const q of g.breaths) if (t >= q.t && t < q.e + .5) { const go = q.front(t), hot = (p) => { const x = p.x - q.x, z = p.z - q.z, d = x * q.ux + z * q.uz, w = Math.abs(z * q.ux - x * q.uz); return d > -28 && d <= go && w < q.broad(d); };
        if (!q.met && hot(P)) { q.met = true; wound(6698 * soak(.92), 'Breath', true); if (!P.dead) P.ills['Engulfing Flames'] = { from: t, to: t + 6, art: FIRE }; }
        if (!g.flawless) for (const i of g.astray ? living().filter((i) => i !== me && hot(g.mates[i])) : q.bad.filter((i) => hot(g.mates[i]) || t > q.e)) if (!q.singed.includes(i)) { q.singed.push(i); wrong(i, .75, 'Breath'); } }
      for (const q of g.roars) {
        // The cracks light up as she draws breath: about every other one near her, and often the one closest to the player
        if (!q.lit && t >= q.s) { q.lit = true; const near = knots.filter((k) => dist(k, b) < 46), l = near.filter((k) => Math.random() < .45 && !(g.lucky && dist(k, P) < LAVA + 1)), mine = near.slice().sort((x, y) => dist(x, P) - dist(y, P))[0]; if (mine && !g.lucky && Math.random() < .7 && !l.includes(mine)) l.push(mine); const waves = [.45, .7, .95]; for (const k of l) g.lavas.push({ x: k.x, z: k.z, s: q.s, t: q.t + any(waves), bad: [] });
          if (!g.calm) for (const h of q.lava) { const same = g.lavas.find((k) => k.s === q.s && dist(k, h) < LAVA); if (same) same.bad.push(h.who); else g.lavas.push({ x: h.x, z: h.z, s: q.s, t: q.t + h.d, bad: [h.who] }); } else if (!g.flawless && !g.slips) for (let k = 0; k < q.lava.length && l.length; k++) { const c = any(g.lavas.filter((k) => k.s === q.s)); c.bad = clumsy(c, 1); } }
        if (!q.told && t >= q.s) { q.told = true; const l = g.lavas.filter((k) => k.s === q.s && dist(P, k) < LAVA); if (l.length) g.asked('Lava Eruption', { to: Math.max(...l.map((k) => k.t)) + .05 }); }
        if (!q.hit && t >= q.t) { q.hit = true; g.shake = { at: g.now, k: .7 }; if (dist(P, b) < ROAR) g.fear(shaman && Math.random() < .45 ? 1 + Math.random() * 2.4 : 4, 'Bellowing Roar', 1259718); }
      }
      for (const q of g.lavas) if (!q.hit && t >= q.t) { q.hit = true; if (dist(P, q) < LAVA) wound(3780 * soak(.65), 'Lava Eruption', true); sting(q.bad, .45, 'Lava Eruption'); }
      if (g.lavas.length && t > g.lavas[0].t + 6) g.lavas.shift();
      for (const q of g.ignites) if (!q.done && t >= q.s) { q.done = true; const u = units[q.u]; if (up(u)) { u.acts.push({ act: 'ignite', t: q.t }, { act: 'burn', t: q.t, to: q.t + 10 }); u.mind.lit = q.t + 10; const s = u.spot; if (!T() && dist(P, s) < 8 && off(Math.atan2(-(P.z - s.z), P.x - s.x), s.f) < .85) g.asked('Ignite Weapon', { to: q.t + 3.3 }); } }
      for (const q of g.novas) { const u = units[q.u]; if (!q.on && t >= q.s) { q.on = true; q.off = !up(u); if (!q.off) { u.acts.push({ act: 'nova', t: q.t }); u.mind.nova = q; if (dist(P, u.spot) < NOVA) g.asked('Blast Nova', { to: q.t + .05, ok: () => (q.off ? null : true) }); } } if (q.off || q.hit || !q.on) continue; if (!up(u)) { q.off = true; continue; } q.x = u.spot.x; q.z = u.spot.z; if (t >= q.t) { q.hit = true; u.mind.nova = null; if (dist(P, q) < NOVA) wound(3530 * soak(.8), 'Blast Nova', true); sting(caught(q, q.bad), .45, 'Blast Nova'); g.shake = { at: g.now, k: .35 }; } }
    }
    function dangers(t) {
      const l = []; for (const q of g.breaths) if (t >= q.s && t < q.e) l.push({ q, r: 25, bad: g.flawless ? [] : q.bad, from: (x, z) => { const d = cl((x - q.x) * q.ux + (z - q.z) * q.uz, -28, q.L + 16); return { x: q.x + q.ux * d, z: q.z + q.uz * d }; } });
      for (const q of g.lavas) if (!q.hit) l.push({ q, r: LAVA + 1.2, bad: q.bad, dare: { at: q.t, n: 3780, by: 'Lava Eruption', r: LAVA } }); for (const q of g.novas) if (q.on && !q.off && !q.hit && q.x !== undefined) l.push({ q, r: NOVA + 1.5, bad: g.flawless ? [] : q.bad, dare: { at: q.t, n: 3530, by: 'Blast Nova', r: NOVA } });
      for (const q of g.balls) if (q.aim && !q.hit && t > q.t - 1.4) l.push({ q: pos(q.who), r: BALL + 1, bad: q.who === me ? q.bad : [q.who, ...q.bad], slip: { key: q } }); return l;
    }
    function keep(x, z, m, l) { const need = .9 + m; if (l && wall(l.x, l.z) < need) return [x, z]; for (let k = 0; k < 4; k++) { const d = wall(x, z); if (d >= need) break; const [a, b] = inward(x, z); x += a * (need - d + .02); z += b * (need - d + .02); } return [x, z]; }
    // The log's blow goes to the same whelp or guard. If it is dead already or not here yet: to another one; and some of what is meant for her goes to those the log knows nothing of.
    const aims = (i, u, t) => { if (u.i === 0) { const l = units.filter((w) => up(w) && w.mind && (w.spare ? t > w.mind.since + 4 : t > (info.get(w.i) || { to: 1e9 }).to + 2)); return l.length && raid[i].role !== 'tank' && (u.i + i + Math.floor(t)) % 3 === 0 ? l[0].i : 0; } if (!u.live) return -1; if (up(u)) return u.i; const l = units.filter(up); return l.length ? l.sort((a, b) => g.life(a) - g.life(b))[0].i : g.mates[i].melee && flies(t) ? -1 : 0; };
    return { reset, march, whence, where, tick, holds: (u, t) => !u.i && ((g.flames || []).some((q) => t > q.t - 2 && t < q.t + .3) || (g.roars || []).some((q) => t >= q.s && t < q.t + .3)), grab: (u) => { if (u.mind) { u.mind.who = me; u.mind.way = null; u.mind.since = g.t; } }, dangers, keep, aims, drag: () => null, away: () => false, up: () => false, minor: () => false, takes: () => 1, won: () => { for (const k of ['balls', 'lavas', 'novas']) g[k] = g[k].filter((q) => q.hit); }, casts: () => [], busy: (t) => g.roars.some((q) => t > q.t && t < q.t + 3),
      size: (u) => (!u.i ? REACH : u.npc === GUARD ? 7 : 5), high: (u, t) => !u.i && flies(t), edge: (x, z) => { if (wall(x, z) > 7) return null; const [a, b] = inward(x, z); return [-a, -b]; },
      lit: (t) => new Set(g.balls.filter((q) => q.aim && !q.hit && t < q.t + 2).map((q) => q.who)),
      ill: (i, t) => { if (i === me) return []; const l = [], m = g.mates[i]; if (g.roars.some((q) => q.hit && t < q.t + 3) && dist(m, g.boss) < ROAR && raid[i].role !== 'tank') l.push(1259718); if (g.breaths.some((q) => q.singed.includes(i) && t < q.e + 5)) l.push(FIRE); return l; } };
  },

  // What the game aims itself: Fireballs, the lava, whelps out of their eggs, the guards. Her breaths, roars and sweeps are drawn by the replay's own fight.js.
  view(g, { scene, arena, marks, glow, dust, units }) {
    // In a replay the rocks on the camera's side sink away. Here the camera stays in front of them, so they stand: laid out as seen from two opposite sides, and of each rock the taller one is kept.
    const rocks = [], M = THREE.InstancedMesh; let turn = null; scene.traverse((m) => { if (m instanceof M) { rocks.push(m); if (Object.hasOwn(m, 'onBeforeRender')) turn = m; } });
    if (turn && arena.more) { const lay = (x) => { turn.onBeforeRender(0, 0, { position: { x, z: 0 } }); arena.more(0); return rocks.map((m) => m.instanceMatrix.array.slice()); }, a = lay(1); lay(-1); rocks.forEach((m, n) => { const b = m.instanceMatrix.array; for (let i = 0; i < b.length; i += 16) if (a[n][i + 5] > b[i + 5]) b.set(a[n].subarray(i, i + 16), i); m.instanceMatrix.needsUpdate = true; }); delete turn.onBeforeRender; }
    const { cl, ease, lerp, hash } = REPLAY, HOT = ['#fff0a0', '#ffc23c', '#ff8a1e', '#ff4a10', '#c0200a'], tone = (u) => HOT[Math.min(4, Math.max(0, u * 5 | 0))], { cos, sin } = Math;
    const sign = document.createElement('div'); sign.id = 'alarm'; sign.style.cssText = 'position:absolute;left:0;right:0;top:var(--warn);text-align:center;pointer-events:none;font:700 clamp(26px,3.6vw,52px) Philosopher,serif;color:#ff5a1c;text-shadow:0 0 6px #000,0 2px 3px #000,0 0 22px #ff3a0a88;opacity:0'; document.getElementById('hud').append(sign); let said = '';
    function draw(t, ctx) {
      // The replay lays her burning lane on the floor from the start of the cast: until the fire comes that is a hint (hints.js).
      if (!G.hints.on && g.breaths.some((q) => t >= q.s && t < q.t)) for (const m of scene.children) if (m.isMesh && m.renderOrder === 1 && m.position.y === .09) m.visible = false;
      const q = g.breaths.find((q) => t >= q.s && t < q.t + .6), s = q && !g.over ? (t < q.t ? `Deep Breath ${(q.t - t).toFixed(1)}` : 'Deep Breath') : ''; if (s !== said) { sign.textContent = said = s; sign.style.opacity = s ? 1 : 0; }
      for (const q of g.balls) {
        if (!q.aim || t < q.t - 1.6) continue; const p = ctx.p[q.who], b = ctx.u[0]; if (!q.out) { if (g.over) continue; const k = cl((t - q.t + 1.6) / 1.5), y = REPLAY.fight.lift(0, t) + 7.5; marks.hint(p.x, p.z, BALL, 1, '#ff8a2a', .75 * k, .3); glow.put(b.x + cos(b.f) * 15, y, b.z - sin(b.f) * 15, 1 + 4.2 * k, '#ff8a20', .9); glow.put(b.x + cos(b.f) * 15, y, b.z - sin(b.f) * 15, 1.8 * k, '#fff0a8', .9); continue; }
        const u = (t - q.t) / (q.land - q.t); if (u < 1) { marks.put(q.x, q.z, BALL, 0, '#ff6a1a', .9, cl(u)); for (let i = 0; i < 24; i++) { const v = u - i * .02; if (v < 0) break; const e = v ** 1.15, j = i * .05; glow.put(lerp(q.from.x, q.x, e) + (hash(i + Math.floor(t * 20)) - .5) * j * 2, lerp(q.from.y, 1.6, e) + sin(v * PI) * 2, lerp(q.from.z, q.z, e) + (hash(i + .7) - .5) * j * 2, 4.4 - i * .15, i ? tone(i / 24) : '#fff6c8', .8 - i * .03); } }
        else { if (q.ex === undefined) { q.ex = q.x; q.ez = q.z; } const e = t - q.land; if (e < 1) { marks.put(q.ex, q.ez, BALL + 1, 4, '#ffb050', 1.1 * (1 - e), ease(e * 1.8)); marks.put(q.ex, q.ez, BALL, 3, '#ff5a14', 1 - e); for (let i = 0; i < 90; i++) { const a = hash(i + q.t) * 2 * PI, v = 2 + hash(i + .3) * 11; glow.put(q.ex + cos(a) * v * e / (.5 + e * .5), .7 + (2 + hash(i + .6) * 8) * e - 6 * e * e, q.ez + sin(a) * v * e / (.5 + e * .5), 1.2 + hash(i + .1) * 1.6, tone(e), .8 * (1 - e)); } } }
      }
      for (const q of g.lavas) { const s = t - q.t; if (s > 1.5) continue; if (s < 0) { const k = cl((t - q.s) / (q.t - q.s)); marks.put(q.x, q.z, LAVA, 0, '#ff5a10', ease(k * 6), k); for (let i = 0; i < 7; i++) { const v = (t * 1.3 + hash(i + q.x)) % 1, a = hash(i + .3 + q.z) * 6.28; glow.put(q.x + cos(a) * 3, v * 2.6 * (.4 + k), q.z + sin(a) * 3, .6, '#ff8a2a', (1 - v) * k); } continue; }
        marks.put(q.x, q.z, LAVA + 1, 3, '#ff6a1a', 1 - s / 1.5); for (let i = 0; i < 60; i++) { const a = hash(i + q.x) * 2 * PI, v = .6 + hash(i + .3) * 3.6, y = (6 + hash(i + .6) * 13) * s - 13 * s * s; if (y > 0) glow.put(q.x + cos(a) * v * s, y, q.z + sin(a) * v * s, .5 + hash(i + .8) * 1.1, tone(cl(s * .8 + hash(i) * .3)), 1 - s / 1.5); } }
      // The replay's Flame Breath ends 24 yards out; in the logs it reached 43.
      for (const q of g.flames) { const s = t - q.t; if (s < 0 || s > 1.7) continue; const b = ctx.u[0]; for (let i = 0; i < 260; i++) { const born = hash(i + .21) * 1.1, age = s - born, life = .5 + hash(i + .5) * .3; if (age < 0 || age > life) continue; const u = age / life, a = b.f + (hash(i + .9) - .5) * 1.35, d = 16 + u * 26; glow.put(b.x + cos(a) * d, .6 + 2.2 * u, b.z - sin(a) * d, 1.6 + u * 4.4, tone(.2 + u * .75), .5 * (1 - u * u)); } marks.real(b.x, b.z, 42, 5, '#ff5a14', .7 * (1 - s / 1.7), 1, 0, { face: b.f, wide: 1.4 }); }
      for (const q of g.nests) { const s = t - q.t; if (s > -.9 && s < 0) glow.put(q.x, q.s, q.z, 3 + sin(t * 40) * .5, '#ff7a2a', .7 * (1 + s / .9)); if (s >= 0 && s < 1.1) { glow.put(q.x, 1.4, q.z, 5 * (1 - s), '#ffb050', .8 * cl(1 - s * 1.6)); for (let i = 0; i < 12; i++) { const a = hash(i + q.t) * 2 * PI, r = 1 + (3 + hash(i + .4) * 4) * s; dust.put(q.x + cos(a) * r, .6 + 3 * s - 2.6 * s * s, q.z + sin(a) * r, .7, i % 2 ? '#8d4a52' : '#e07a4a', 1 - s / 1.1); } } }
      for (const u of units) if (u.npc === GUARD && u.live && g.up(u) && u.mind && t < u.mind.lit) { const p = ctx.u[u.i]; for (let i = 0; i < 26; i++) { const v = (t * 1.8 + hash(i)) % 1, l = 2 + hash(i + .3) * 4; glow.put(p.x + cos(p.f) * l * .75, 4 + l * .75 + v * 2, p.z - sin(p.f) * l * .75 + (hash(i + .6) - .5) * .8, 1.1 * (1 - v) + .3, tone(v), .8 * (1 - v)); } marks.put(p.x, p.z, 8, 5, '#ff7a1a', .55, 0, 0, { face: p.f, wide: 1.7 }); }
      for (const q of g.novas) { if (!q.on || q.off || q.x === undefined) continue; const s = t - q.t; if (s < 0) { const u = (t - q.s) / (q.t - q.s); glow.put(q.x, 3, q.z, 3 + 7 * u, '#ff7a1a', .55 * u); marks.put(q.x, q.z, NOVA, 0, '#ff6a10', ease(u * 8), u); for (let i = 0; i < 40; i++) { const v = (t * 1.4 + hash(i)) % 1, a = hash(i + .4) * 2 * PI; glow.put(q.x + cos(a) * 7 * (1 - v), .5 + v * 3, q.z + sin(a) * 7 * (1 - v), .7, '#ffb040', v * u); } } else if (s < 1) { marks.put(q.x, q.z, NOVA + 1, 4, '#ffcf7a', 1.3 * (1 - s), ease(s * 1.8)); for (let i = 0; i < 130; i++) { const a = hash(i + q.u) * 2 * PI, r = 12 * ease(s * 1.7) * (.6 + hash(i + .3) * .4); glow.put(q.x + cos(a) * r, .6 + hash(i + .6) * 3.5, q.z + sin(a) * r, 2.2, tone(s), .8 * (1 - s)); } } }
    }
    // The camera stays on this side of the rock.
    const reach = (look, c, s, d) => { const h = cos(look.pitch); for (let k = 1; k <= 16; k++) { const w = d * k / 16; if (sin(look.pitch) * w < 15 && wall(look.x - c * h * w, look.z - s * h * w) < 1) return Math.max(2.5, d * (k - 1) / 16); } return d; };
    return { draw, reach };
  },
};
G.twin('onyxia', { stout: [3989203, 6044247] });
})(globalThis.GAME = globalThis.GAME || {});
