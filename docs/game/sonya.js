// Sonya Darkhallow: everything only she does. Her times and who was hit come from the pull, the rest is worked out live.
// What a boss's file has to have: enc, id, name, raid; files = scripts of its own; reach = how near is melee; art = pictures of what hurts, by number; colors = of its casts; plain, dark (names); from = who does it if not the boss;
// practice(), lap(), prepare() for the pull (pull.js), ends(P) if the fight is over before the log is, until(P) = before when the boss must not fall, however good the raid (pull.js), health(P) = all there is to take off, if it isn't what the raid did in the log; sim(g, s) with reset, where, away, up, minor, takes, tick, dangers, round and stepped if there are traps, keep, edge, drag, busy (the healers can't heal just now), casts, ill, lit, won (sim.js); view(g, v) with draw (view.js).
// Adds one can kill: prepare() puts them in D.units with { live: true, name, max }, as many as can be up at once; replay/fights/<id>/fight.js gives them a model by their name. They come and go by the game alone:
//   g.spawn(u, { x, z, f }) = here now, whole, nothing on it (the same one can come again), u.spot = its place, moved by tick() (v and d make it walk), g.slay(u) = gone. Without health it dies by itself, then fell(u, t).
//   What sim() can give back for them: aims(i, u, t) = the number of the enemy that raider i's hit on u in the log goes to now, -1 = nobody (without it: u, or the boss if u isn't up); immune(u, key, wound) = that bleed, poison or curse (as in g.wounds) doesn't hold on it.
// Also: size(u) = how near is melee for that enemy, reach if left out; high(u, t) = true while it hangs in the air, where no weapon gets to it. g.fear(seconds, name, picture) makes the player run in fear.
// More that it can have: first = the enemy they start beside and target (0), pair: true = more than one boss, each with its own casts (unit: in casts()). sim() can give back beaten() = the fight is won, next(u) = the target after u is gone,
// tank: { blows ... } = who hits a player who tanks and how hard; with it goes what tank.js says at its top. g.tank is null for everybody else. Take F.at(boss.g, t) through g.base(t), and whom he is on from g.holder(u).
//   lead = seconds before the fight starts (3 if left out). trim(P) = the pull with its first seconds cut off, for a boss whose fight begins later than the log.
//   In sim(): march(t) = { x, z, f } while t < 0: the game runs the player in, their keys work from 0 on. whence(i, t) = where raider i is while t < 0 (the replay knows places from -1 on only). onyxia.js has all of these; every boss without a march() gets the run in of rollout.js. enter = [x, z] where the raid comes in, for a boss that isn't in the list there.
//   home = the folder of its model.js and fight.js if it is none of the replays', face = its picture then, seat() = whose place the player takes, so that the opening screen doesn't ask, go = what the start button says. endless, given(u), life(u), starts(ability), again(): one fight after another without an end, dummies.js.
//   finale: true = view().draw goes on after the win instead of fading out, for a boss with an ending of its own.
//   wade (beside reach) = the player can walk through the boss, and within so many yards of its middle they face it whichever way they look.
//   hurry() = how much quicker the player casts and swings (1.3 = by 30%), free() = nothing they press costs anything: their bar overflows with violet light. An entry of P.ills with n is a debuff that stacks, its number stands large beside that bar.
//   pace() = what the player's running is multiplied by, hang(i) = { y, inside } for a raider who hangs in the air, unseen if inside something. In dangers(), only: i = it is after raider i alone. cross: true = a patch that only hurts who stands in it: teammates walk through it if there is no other way (steps.js); leave it out for what goes off or holds people. Hits of melee raiders count only near the enemy, and they run to one that is far off.
// Holding the player: g.P.held = { to, why, y } = until then no running, no presses, no white hits; why = the red text (there is one without it), y = how high they hang. Deleting it lets them go, and they fall. A teammate: m.root = to.
// Walking either of them somewhere (sayaad.js): hold them and move their x and z in tick(), with P.v or m.led as the speed and d growing by the steps. life(u) = the health of a boss, if they share it; stun(u, name, points) = true if that one stun, root or the like (immune: 1) works on u after all.
// Parse mode (g.lucky, chosen on the opening screen): whatever picks a raider at random passes the player by, and what makes them do more damage takes them first (well-of-sorrow.js). So draw from g.targets() instead of living() for that (g.targets(r) if it hits everybody within r yards: then rather somebody that far from the player), and put !g.lucky before a chance meant for the player.
//   What goes by where somebody stands (the nearest, the farthest, all in a circle) or hits everybody stays as it is.
// The others' own mistakes (Mechanics: A few slips, Many slips): slips.js makes them out of dangers(), its top says what a boss's file has to mind.
// What of it could be avoided, for the grade on the end card, is said in avoid.js.
// What it tells the awards (awards.js): g.asked(name, { to }) when something is put on or aimed at the player that makes them move: a fixate, a beam, a knife fan, a boulder. If nothing of that name has hit them by g.t = to, they handled it: a point on the grade, and an award.
//   by: [names] = other hits that count as getting it wrong (ticks of a bleed never do). ok: () => true, false or null (null = it came to nothing), asked at `to`, for what isn't about being hit. one: true = not again while one of that name is open.
//   lost: seconds = a root, a stun or the like that wasn't their own fault; living through it is enough. P.held and g.fear count by themselves, don't report those.
//   g.unlucky(name, line, title) = bad luck: only shown, never graded.
// A boss who doesn't follow the log's clock (kathris.js, who goes by her own health): sim() can give back seat(i, t) = where raider i is then, instead of where the log has them at t; walks(i) = and raider i makes for it from wherever they are (steps.js), { pace } yards a second, as Chillhowl's raid goes by the player without a log; resting(t) = it isn't swinging, so the log's white hits on the tank are left out;
//   mute(a) = the player can't use that ability just now (silence).
// An enemy that goes by another name than its own on plates and in the target's frame: u.called, in the color u.tone (Kathris's souls have their raider's). from(name) in sim() = who did it, for the death report, if that changes during the fight.
// Before Blizzard's cuts (the pre-nerf twin, FIRST below). Measured in six pulls of Dec 15 2026 on Warcraft Logs, after the first cut and before the big one: the dark 306 to 321 a second, a Fan a quarter harder and its bleeds too, a Spirit's Sphere a third harder, the Avatar's blows 1.67 times today's,
//   and a second Fan 20.6 seconds after the first, before the dark falls for the first time. Barrage, pool, beam, kick and Strike were the same. Worked out from Blizzard's notes: health of both (20% was cut off), her blows (25% on Dec 10, then 15%) and the Avatar's first 25%.
(function (G) {
'use strict';
const NOW = { max: 799954, avatar: 228624, blow: 4000, ghost: 1795, fan: 1850, bleed: 1230, after: 1150, dark: 138, sphere: 475 }, FIRST = { max: 999943, avatar: 285780, blow: 6270, ghost: 3990, fan: 2315, bleed: 1575, after: 1470, dark: 306, sphere: 635 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
const PI = Math.PI, TAU = PI * 2, V = '#a04dff', KN = '#efe4ff';
const MX = -10, MZ = 12, RIM = 51.5, SEAM = 1.832, FLAT = PI - .2, RI = 35.8, IX = MX - 2; // the platform and its two ramps, as in replay/fights/sonya/fight.js
const ramp = (x, z) => Math.hypot(x - IX, z - MZ) > RI && Math.abs(Math.atan2(z - MZ, x - MX)) > SEAM;
const BLAST = 10, POOL = 7.25 /* 5.8 in the logs; the player wanted them a quarter larger */, FAN = 10.5, BEAM = 3.5, TRAP = 4, HOP = 10, YOU = .4; // YOU: how often her Barrages in the dark come for the player, whatever the log says
// What each thing did to a raider in leather in three nights of logs, after armor: a Barrage 3,540 and thrown about 38 yards unless rooted, its pool 515 a second, a Fan 1,850
// and five bleeds of 1,230, a beam 1,700 a second, a kick 970, the dark 142 a second, a Spirit's Sphere 475. A trap itself does nothing but root everybody within 4 yards for 6 seconds.

(G.BOSSES = G.BOSSES || {}).sonya = {
  // for healers (healing.js): live = what the game aims itself and so isn't taken from the log (or (calm) => that, calm = flawless or random), sure = what of that nobody gets out of, so the other healers reckon with it, after = what is left on a raider who was hit
  tank: { blows: { 'Sonya Darkhallow': { every: 2, n: NOW.blow }, 'Avatar of Vengeance': { every: 2, n: NOW.ghost } }, magic: /^(Shadow|Mark of the Raven|Deepening)/ },
  live: /^(Shadow Barrage|Shadow Pool|Fan of Knives|Mark of the Raven)$/, after: { 'Fan of Knives': { n: NOW.after, every: 3, len: 15 } },
  enc: 3490, id: 'sonya', name: 'Sonya Darkhallow', raid: 'Barrow Deeps', files: ['fog.js'], reach: 6.5, plain: /Guardian/, dark: /^(Shadow|Mark of the Raven|Deepening)/, from: { 'Shadow Sphere': 'Spirit of Vengeance', 'Mark of the Raven': 'Guardian Effigy' },
  colors: { 'Shadow Barrage': '#e04dff', 'Enveloping Shadows': '#6a4dff', 'Fan of Knives': '#ff4a5e', 'Forceful Kick': '#ffb14a', 'Shadow Strike': '#b04dff' },
  art: { 'Shadow Barrage': 1305053, 'Shadow Pool': 1270427, 'Fan of Knives': 1292396, 'Mark of the Raven': 1310753, 'Forceful Kick': 1292753, 'Deepening Shadows': 603, 'Shadow Sphere': 1292604, 'Trap of Night': 1305350 },
  ground: (x, z) => (ramp(x, z) ? -8 * REPLAY.cl((Math.abs(Math.atan2(z - MZ, x - MX)) - SEAM) / (FLAT - SEAM)) : 0),

  // A pull nobody ever did, for a browser without one: the boss's own timings.
  practice() {
    const { c, room } = WDW.REPLAYS[3490], late = G.boss.early ? 3 : 0 /* so that the second Fan fits in before the dark */, LEN = 305 + late, C = { x: c[0] - 10, y: c[1] - 12 }, put = (x, z) => [C.x + x, C.y - z], S = ['Melee', 'Garrote'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; };
    const on = (t) => (t > 35 ? t + late : t), kicks = [15.5, 31.3, 81, 102, 146.5, 167, 209.6, 230, 251, 272, 292.5].map(on), blinks = [20.3, 86.3, 151.4, 214.9, 246, 276.8].map(on), nights = [[41, 44, 66], [105.7, 108.7, 130.7], [169.6, 172.6, 194.6]].map((q) => q.map(on)), blasts = [48.7, 54.7, 60.7, 112.9, 119, 125, 177.3, 184.5, 190.6].map(on), ravens = [[77.7, 0], [102.9, 1], [142.3, 0], [142.3, 1], [167.8, 0], [206.8, 1], [234.2, 0], [266.2, 1], [291.6, 0], [291.6, 1]].map(([t, k]) => [on(t), k]);
    const who = G.CREW, R = REPLAY, spot = (t) => { const k = nights.findIndex((q) => t < q[0]) < 0 ? 3 : nights.findIndex((q) => t < q[0]); return [[4, 0], [-8, -14], [10, 12], [-4, 4]][k]; };
    const away = (n) => { const a = R.hash(n) * 6.283, r = 8 + R.hash(n + .4) * 26; return [Math.cos(a) * r, Math.sin(a) * r]; };
    const bossAt = (t) => { const b = blasts.findIndex((e) => t >= e - .3 && t < e + 3); if (b >= 0) return away(b + 5); const f = blinks.findIndex((e) => t >= e && t < e + 1.6); if (f >= 0) return away(f + 40); return spot(t); };
    const rows = (at, f = () => 0) => { const o = []; for (let t = -1; t <= LEN; t += .5) o.push([t, ...put(...at(t)), f(t), 1]); return o; };
    const raid = G.crew((i, role) => { const n = i, home = (t) => { const [x, z] = spot(t), run = R.cl((4 - t) / 5), a = role === 'tank' ? 2.4 + i * .5 : role === 'melee' ? -.75 + (i - 3) * .5 : (n * 1.13) % 6.283, r = role === 'tank' ? 4 : role === 'melee' ? 4.2 : 19 + (n % 3) * 4, dark = nights.some((q) => t > q[1] && t < q[2]), px = x + Math.cos(a) * (dark && r < 6 ? 11 : r), pz = z + Math.sin(a) * (dark && r < 6 ? 11 : r); return [R.lerp(px, 24 + (n % 4) * 3, run), R.lerp(pz, (n - 4.5) * 2.4, run)]; };
      return rows(home, (t) => { const [x, z] = home(t), [X, Z] = spot(t); return Math.atan2(-(Z - z), X - x); }); });
    const units = [{ name: 'Sonya Darkhallow', max: NOW.max, from: 0, to: LEN, died: true, at: rows(bossAt) }, { name: 'Avatar of Vengeance', max: NOW.avatar, from: 200.25 + late, to: 254.5 + late, died: false, at: rows((t) => [spot(t)[0] + 9, spot(t)[1] + 5]) }];
    for (const [x, y] of [[1068.6, -492], [1068.7, -402.5]]) units.push({ name: 'Guardian Effigy', max: 1, from: 0, to: LEN, died: false, at: [[-1, x, y, 0, 1], [LEN, x, y, 0, 1]] });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], out = (t) => nights.some((q) => t > q[1] && t < q[2]);
    who.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step * .8; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) { if (out(t)) continue; const av = t > 201 + late && t < 254 + late; hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), av ? 1 : 0]); } });
    const casts = [], cast = (s, e, n, u = 0, on = null) => { casts.push([s, 'start', n, u, on], [e, 'done', n, u, on]); }, hurt = [];
    for (const t of kicks) { cast(t - .5, t, 'Forceful Kick'); cast(t + .8, t + 1.2, 'Shadow Strike', 0, 0); }
    blinks.forEach((t) => { casts.push([t, 'done', 'Blink', 0, null]); cast(t + .5, t + 1, 'Fan of Knives'); }); for (const [s, t] of nights) cast(s, t, 'Enveloping Shadows'); for (const t of blasts) cast(t - 3, t, 'Shadow Barrage');
    for (const [t, k] of ravens) casts.push([t, 'start', 'Mark of the Raven', 2 + k, null], [t + 3, 'done', 'Mark of the Raven', 2 + k, null]);
    casts.push([254.5 + late, 'done', 'Assimilate', 1, null]); casts.sort((a, b) => a[0] - b[0]);
    for (let t = 2.2, k = 0; t < LEN; t += 3.2, k++) if (!out(t)) { hurt.push([t, 0, 1150 + 700 * R.hash(t), 0, 0, 0]); if (k % 3) hurt.push([t + 1.4, 0, 950 + 240 * R.hash(t + 1), spell('Shadow Strike'), 0, 0]); if (t > 201 + late && t < 254 + late) hurt.push([t + .8, 1, 795, 0, 0, 1]); }
    // the dark hurts everybody, and a Spirit's Sphere whoever is next to it
    for (const q of nights) for (let t = q[1]; t < q[2]; t++) who.forEach((_, i) => hurt.push([t + i * .03, i, 140, spell('Deepening Shadows'), 0, 0])); for (let t = 208 + late; t < 252 + late; t += .9) hurt.push([t, R.hash(t) * who.length | 0, 400, spell('Shadow Sphere'), 0, 1]);
    // who got it wrong: two in every other barrage, one in each beam and fan
    blasts.forEach((t, i) => { for (let j = 0; j < i % 3; j++) hurt.push([t, 2 + (i * 3 + j * 4) % 8, 3535, spell('Shadow Barrage'), 0, 0]); }); blinks.forEach((t, i) => hurt.push([t + 1, 2 + (i * 5 + 1) % 8, 2100, spell('Fan of Knives'), 0, 0]));
    const chase = ravens.map(([t, k], i) => [t, 2 + k, 2 + (i * 3 + 1) % 8]);
    return { id: 'sonya', name: 'Sonya Darkhallow', where: '', kill: true, len: LEN, c, room, units, raid, spells: S, hits, heals: [], hurt, casts, summons: [], chase, press: [], power: [],
      auras: [...nights.map((q) => [0, 'Deepening Shadows', q[1], q[2], 0, 0, []]), [4, 'Trap of Night', on(57.5), on(63.5), 0, -2, []], [7, 'Trap of Night', on(187), on(193), 0, -2, []], [-1, 'Assimilate', on(254.5), on(266), 0, -2, []]] };
  },

  until: (P) => (P.units.find((u) => u.name === 'Avatar of Vengeance') || {}).from, // she doesn't fall before her Avatar has risen
  lap(P, end) { const stun = P.auras.find((a) => a[1] === 'Assimilate' && a[0] === -1); return { from: Math.max(stun ? stun[3] + 1 : 0, P.len - 63, P.len * .5), gap: 4 }; },
  prepare({ P, D, plan, me, LEN, MORE, from, laps, again, all, wrong, name, done, start, place, victims, at }) {
    D.units = P.units.map((u, i) => i === 0 || u.name === 'Guardian Effigy' ? { ...u, to: LEN + MORE, died: false, at: again(u.at, true) } : u.name === 'Spirit of Vengeance' ? { ...u, name: 'left out', hide: true } : u);
    // The Avatar calls a Spirit 7.6 seconds after it rises, then one every 4.9, until she takes them all back (three nights of logs). Where they stood isn't in a log, so the game puts them near a raider.
    const avatar = P.units.find((u) => u.name === 'Avatar of Vengeance'), back = P.casts.filter((c) => c[2] === 'Assimilate' && c[1] === 'done').map((c) => c[0])[0] || (avatar ? avatar.to : 0);
    if (avatar) for (let t = avatar.from + 7.6; t < back - 1; t += 4.9) D.units.push({ name: 'Spirit of Vengeance', max: 1, from: t, to: back, died: false, at: [[t, ...P.c, 0, 1]] });
    // Whom she blinked to: the raider she came out beside.
    const whose = (t) => { const b = at(D.units[0].at, t), l = D.raid.map((r, i) => { const q = at(r.at, t - .8); return { i, d: Math.hypot(q[1] - b[1], q[2] - b[2]) }; }).filter((q) => D.raid[q.i].role !== 'tank').sort((x, y) => x.d - y.d)[0]; return l && l.d < 6 ? l.i : -1; };
    Object.assign(plan, { blasts: done('Shadow Barrage').map((t) => ({ s: start('Shadow Barrage', t), t, ...place(t - .1), bad: victims('Shadow Barrage', t - .4, t + .6) })),
      fans: done('Fan of Knives').map((t) => ({ s: Math.min(t - .3, done('Blink').findLast((b) => b <= t && b > t - 2) || t - .8), t, ...place(t), who: whose(t), bad: victims('Fan of Knives', t - .4, t + .4) })),
      kicks: done('Forceful Kick').map((t) => ({ t })), rays: all.filter((c) => c[2] === 'Mark of the Raven' && c[1] === 'start').map((c) => { const lap = laps.findLast((s) => c[0] >= from + s) || 0, q = (P.chase || []).find((k) => k[1] === c[3] && Math.abs(k[0] - c[0] + lap) < 1); return { t: c[0], u: c[3], who: q ? q[2] : -1, bad: victims('Mark of the Raven', c[0] + 2.8, c[0] + 13.5), burns: wrong.filter((h) => name(h) === 'Mark of the Raven' && h[0] > c[0] + 2.8 && h[0] < c[0] + 13.5 && h[1] !== me).length }; }),
      // Who stepped on a trap: all it held at once, whoever stood in the middle of them first.
      snares: P.auras.filter((a) => a[1] === 'Trap of Night' && a[0] >= 0).sort((a, b) => a[2] - b[2]).reduce((l, a) => { const q = l[l.length - 1]; if (q && a[2] - q.t < .3) q.who.push(a[0]); else l.push({ t: a[2], to: a[3], who: [a[0]] }); return l; }, []).map((q) => { const xy = (i) => at(D.raid[i].at, q.t).slice(1, 3), sum = (i) => q.who.reduce((n, k) => n + Math.hypot(xy(i)[0] - xy(k)[0], xy(i)[1] - xy(k)[1]), 0); return { ...q, who: q.who.filter((i) => i !== me).sort((a, b) => sum(a) - sum(b)) }; }).filter((q) => q.who.length),
      nights: done('Enveloping Shadows').map((t) => { const a = P.auras.filter((q) => q[1] === 'Deepening Shadows' && Math.abs(q[2] - t) < 2); return { s: start('Enveloping Shadows', t), t, e: a.length ? Math.max(...a.map((q) => q[3])) : t + 22 }; }) });
    if (G.boss.early) { // her second Fan came soon enough to fit in before the first time the dark falls
      const a = plan.fans[0], n = plan.nights[0]; if (a && n && a.t < n.s && !plan.fans.some((q) => q !== a && q.t < n.s) && a.t + 20.6 < n.s - .5) { const t = a.t + 20.6; plan.fans.splice(1, 0, { s: t - 1, t, ...place(t), who: whose(t), bad: [] }); }
      G.sorer(plan, P, { Melee: (h) => ((P.units[h[5]] || {}).name === 'Avatar of Vengeance' ? FIRST.ghost / NOW.ghost : FIRST.blow / NOW.blow), 'Deepening Shadows': FIRST.dark / NOW.dark, 'Shadow Sphere': FIRST.sphere / NOW.sphere, 'Fan of Knives': FIRST.fan / NOW.fan }); }
    D.auras = P.auras.filter((a) => /^(Deepening Shadows|Assimilate)$/.test(a[1]) && (a[0] < 0 || a[0] !== me));
    if (!D.auras.some((a) => a[1] === 'Deepening Shadows')) for (const q of plan.nights) D.auras.push([me, 'Deepening Shadows', q.t, q.e, 0, 0, []]);
    return /^(Shadow Barrage|Fan of Knives|Blink|Shadow Sphere)$/;
  },

  sim(g, { wound, wrong, thrown, near, living, clumsy, pos, tell, roll, any, off }) {
    const N = nums(), R = REPLAY, { cl, ease, lerp } = R, { F, plan, me } = g, { units, raid, D } = F, boss = units[0];
    const avatar = units.find((u) => u.name === 'Avatar of Vengeance'), statues = units.filter((u) => u.name === 'Guardian Effigy'), spirits = units.filter((u) => u.name === 'Spirit of Vengeance');
    const gone = D.casts.filter((c) => c[2] === 'Assimilate' && c[1] === 'done').map((c) => c[0])[0] || 1e9, traps = R.traps;
    // The log's trapped raiders step on a trap where they stood. The room has none there, it leaves every spot free that somebody walked over: so this one comes up once nobody does any more.
    if (!g.calm) for (const q of plan.snares) { const w = traps.find((w) => q.t >= w.from && q.t < w.to); if (!w) continue; const p = F.at(raid[q.who[0]].g, q.t); let up = w.from + .2; for (let t = w.from; t < q.t - .3; t += .1) if (raid.some((r, i) => i !== me && !F.down(i, t) && near(F.at(r.g, t), p, 1.9))) up = Math.min(t + .1, q.t - .4); q.trap = { x: p.x, z: p.z, u: 99, v: 99, kind: Math.floor(R.hash(q.t) * 3), turn: R.hash(q.t + 1) * TAU, late: up - w.from, free: q.who }; w.traps.push(q.trap); }
    const late = traps.map((w) => w.traps.map((q) => q.late)), set = (t) => { const w = traps.find((q) => t >= q.from + .8 && t < q.to - .6); return w ? w.traps.filter((q) => !q.shut && t > w.from + q.late + .25) : []; };
    // A trap shuts on whoever steps on it, and holds everybody within 4 yards of them.
    const snap = (q, by, t, who = [], to = t + 6) => { const P = g.P; q.late = 1e9; q.shut = true;
      if (by === P || !P.dead && !P.air && !P.pushed && P.root < t && near(P, by, TRAP)) { P.root = t + 6; P.pushed = null; if (t >= P.safe) P.stealth = false; P.ills['Trap of Night'] = { from: t, to: t + 6, art: 1305350 }; tell({ me: true, word: 'Rooted', name: 'Trap of Night', big: true }); if (by !== P) g.asked('Trap of Night', { to: t + 6, lost: 6 }); }
      for (const m of g.mates) if (m.i !== me && !m.dead && (m === by || who.includes(m.i) || !m.fly && m.root < t && near(m, by, TRAP))) { m.root = to; m.lure = m.fly = null; tell({ mate: m.i, word: 'Rooted', name: 'Trap of Night' }); } };
    const night = (t) => plan.nights.find((q) => t >= q.t && t < q.e);
    const reset = () => {
      R.rays.length = 0; traps.forEach((w, k) => w.traps.forEach((q, n) => { q.late = late[k][n]; q.shut = false; })); for (const q of plan.snares) q.done = false;
      g.barrages = plan.blasts.map((q) => ({ ...q, set: false })); g.fans = plan.fans.map((q) => ({ ...q, set: false })); g.kicks = plan.kicks.map((q) => ({ ...q })); g.calls = plan.rays.map((q) => ({ ...q }));
      g.poolAt = 0; g.soakAt = 0; g.spheres = []; for (const u of spirits) { u.acts = []; u.spot = null; } g.gnaw = 0;
    };
    function where(t, p) {
      const n = night(t);
      for (const q of g.barrages || []) if (q.set && t >= q.s && t < q.t + 3) { p.x = q.x; p.z = q.z; p.v = 0; p.seen = 1 - ease((t - q.t - .4) / 1.6); if (t < q.t + 2) return p; }
      if (n) return p;
      // A Fan of Knives: she stands still, blinks, and runs back to where the log has her once it is over. The log's own blink is never seen, she may have gone elsewhere.
      for (const q of g.fans || []) if (q.set && t >= q.s - .35 && t < q.t + 4) { if (g.tank) { /* from there she goes back to whoever has her */ if (q.gone && !q.off && t >= q.s && t < q.t + .5) { p.x = q.x; p.z = q.z; p.v = 0; } return p; } if (t < q.s || !q.gone) return Object.assign(F.at(boss.g, q.s - .35), { seen: p.seen, v: 0 }); const b = F.at(boss.g, Math.max(t, q.t + 2.6)), k = t < q.t + .5 ? 1 : Math.max(0, 1 - (t - q.t - .5) * 16 / (Math.hypot(q.x - b.x, q.z - b.z) || 1)), go = k > 0 && k < 1; Object.assign(p, { x: lerp(b.x, q.x, k), z: lerp(b.z, q.z, k), f: go ? Math.atan2(-(b.z - q.z), b.x - q.x) : b.f, v: go ? 16 : k ? 0 : b.v, d: go ? t * 16 : b.d }); return p; }
      return p;
    }
    const bossAt = (t) => where(t, Object.assign(g.base(t), { seen: F.seen(boss, t) }));
    // A beam burns the clumsy as often as it did in the log; then they get out of it.
    function tick(t) {
      const P = g.P;
      for (const q of g.barrages) {
        if (!q.set && t >= q.s - .05) { q.set = true; const h = bossAt(q.s - .35), l = g.targets(BLAST + 1).filter((i) => !near(pos(i), h, HOP)), you = l.includes(me) && Math.random() < YOU, p = you ? P : g.random ? pos(any(l.length ? l : g.targets())) : null; q.moved = !!p; if (p) { q.x = p.x; q.z = p.z; } q.bad = g.flawless || you && !g.random ? [] : clumsy(q, q.bad.length); boss.acts.push({ act: 'barrage', t: q.s, to: q.t + .15 }); if (near(P, q, BLAST)) g.asked('Shadow Barrage', { to: q.t + .05 }); }
        if (!q.hit && t >= q.t) { q.hit = true; if (near(P, q, BLAST)) { wound(3540 * roll(), 'Shadow Barrage', true); thrown(q, 38, 1.25); } for (const i of living()) if (i !== me && !q.bad.includes(i) && g.mates[i].root > t && near(g.mates[i], q, BLAST)) wrong(i, .5, 'Shadow Barrage', true); for (const i of q.bad) { wrong(i, .55, 'Shadow Barrage'); const m = g.mates[i]; if (g.astray && m.root < t) { const d = Math.hypot(m.x - q.x, m.z - q.z) || 1; m.fly = { t, x: (m.x - q.x) / d * 30, z: (m.z - q.z) / d * 30 }; } } g.shake = { at: g.now, k: .55 }; }
      }
      // the puddles her Barrages leave stay for the whole fight
      if (!P.air && g.barrages.some((q) => q.hit && t > q.t + .6 && near(P, q, POOL))) { P.ills['Shadow Pool'] = { from: t, to: t + .2, art: 1270427, bare: true }; if (t >= g.poolAt) { g.poolAt = t + 1; wound(515, 'Shadow Pool'); } }
      for (const q of g.fans) {
        // She blinks to a raider at least 10 yards from her: the log's if they are far enough now, else any who is. With everybody closer she can't (80 Fans in three nights: never one closer).
        const aim = () => { const h = q.from, l = g.targets(FAN + 1).filter((i) => raid[i].role !== 'tank' && Math.hypot(pos(i).x - h.x, pos(i).z - h.z) >= HOP), as = !g.random && l.includes(q.who); q.off = !l.length; if (q.off) { q.x = h.x; q.z = h.z; q.bad = []; return; } if (!as) { q.who = any(l); q.moved = true; } q.x = pos(q.who).x; q.z = pos(q.who).z; q.bad = g.flawless ? [] : as ? q.bad : g.astray ? clumsy(q, q.bad.length) : q.who === me ? [] : [q.who]; };
        if (!q.set && t >= q.s - 1.2) { q.set = true; q.from = { x: g.boss.x, z: g.boss.z }; aim(); }
        if (!q.gone && t >= q.s) { q.gone = true; q.from = { x: g.boss.x, z: g.boss.z }; if (q.off || q.who === me || Math.hypot(q.x - g.boss.x, q.z - g.boss.z) < HOP) aim(); if (q.off) q.hit = true; else { boss.acts.push({ act: 'fan', t: q.t }); g.boss = bossAt(t); if (near(P, q, FAN)) g.asked('Fan of Knives', { to: q.t + .05 }); } }
        if (!q.hit && t >= q.t) { q.hit = true; if (near(P, q, FAN)) { wound(N.fan * roll(), 'Fan of Knives', true); if (!P.dead) P.ills['Fan of Knives'] = { from: t, to: t + 15.1, next: t + 3, n: N.bleed, art: 1292396 }; } for (const i of q.bad) wrong(i, .32 * N.fan / NOW.fan, 'Fan of Knives'); }
      }
      for (const q of g.kicks) if (!q.hit && t >= q.t) { q.hit = true; const b = g.boss, d = Math.hypot(P.x - b.x, P.z - b.z), a = Math.atan2(-(P.z - b.z), P.x - b.x); if (d < 8 && off(a, b.f) < 1) { wound(970 * roll(), 'Forceful Kick', true); thrown(b, 20, .8, a); } }
      // and then a Shadow Strike, on the tank
      if (g.tank) for (const q of g.kicks) if (!q.stab && t >= q.t + 1.2) { q.stab = true; if (g.holder() === me && g.up(boss) && g.far(0) < 12) P.ills['Shadow Strike'] = { from: t, to: t + 8.1, next: t + 2, every: 2, n: 1220, art: 1292387 }; }
      for (const q of g.calls) {
        if (!q.set && t >= q.t) { q.set = true; const w = g.random || q.who < 0 ? any(g.targets(BEAM + 2).filter((i) => raid[i].role !== 'tank')) : q.who; q.who = w === undefined ? me : w; const p = pos(q.who); q.x = p.x; q.z = p.z; q.path = []; q.bad = g.flawless ? [] : clumsy(q, q.bad.length); if (g.slips) q.burns = 3; q.s = q.t + 3; q.e = q.s + 10; if (q.who === me) { P.ills['Mark of the Raven'] = { from: t, to: q.e, art: 1310753, long: 13 }; g.asked('Mark of the Raven', { to: q.e }); }
          R.rays.push({ u: q.u, s: q.s, e: q.e, who: q.who, end: (at) => q.path[cl(Math.round((at - q.s) * 20), 0, q.path.length - 1)] || { x: q.x, z: q.z } }); }
        if (q.set && t >= q.s && t < q.e) { const gone = q.who === me ? P.dead : g.mates[q.who].dead, p = pos(q.who); if (!gone) { const d = Math.hypot(p.x - q.x, p.z - q.z), k = Math.min(1, 4 * g.dt / (d || 1)); if (d > .3) { q.x += (p.x - q.x) * k; q.z += (p.z - q.z) * k; } } const n = Math.round((t - q.s) * 20); while (q.path.length <= n) q.path.push({ x: q.x, z: q.z });
          if (t >= (q.burn || q.s)) { q.burn = t + 1; if (near(P, q, BEAM)) wound(1700 * roll(), 'Mark of the Raven', true); for (const i of q.bad) if (q.burns > 0 && near(g.mates[i], q, BEAM + 1.5)) { q.burns--; wrong(i, .26, 'Mark of the Raven'); } if (g.astray && q.burns <= 0) q.bad = []; } }
      }
      const n = night(t); if (n && t >= (g.gnaw || 0) || g.gnaw > t + 2) { g.gnaw = t + 1; if (n) wound(N.dark * (1 + Math.random() * .05), 'Deepening Shadows'); } if (n) P.ills['Deepening Shadows'] = { from: n.t, to: n.e, art: 603 };
      const live = set(t), far = (m, q) => Math.hypot(q.x - m.x, q.z - m.z); if (!P.air && P.root < t) { const q = live.find((q) => near(P, q, 1.3)); if (q) snap(q, P, t); }
      if (!g.flawless) for (const q of plan.snares) if (!q.done && t >= q.t) { q.done = true; if (!g.astray) { if (q.trap && !q.trap.shut) snap(q.trap, g.mates[q.who[0]], t, q.who, q.to); continue; }
        // random targets: as often as in the log somebody walks into one, whoever is nearest
        const free = live.filter((q) => !q.shut), c = g.mates.filter((m) => m.i !== me && !m.dead && !m.fly && m.root < t && raid[m.i].role !== 'tank').flatMap((m) => free.map((q) => ({ m, q, d: far(m, q) }))).sort((a, b) => a.d - b.d)[0]; if (c) c.m.lure = { q: c.q, to: t + 3 }; }
      if (!g.slips) /* slips.js does it */ if (t >= g.soakAt || g.soakAt > t + 2) { g.soakAt = t + 1; for (const m of g.mates) if (m.i !== me && !m.dead && !m.fly && g.barrages.some((q) => q.hit && t > q.t + 1.5 && near(m, q, POOL - .4))) wrong(m.i, .08, 'Shadow Pool'); }
      ghosts(t);
    }

    // The Avatar's Spirits: each comes up beside a raider and sends a Shadow Sphere at whoever is closest to it, every 2.4 seconds.
    function ghosts(t) {
      for (const u of spirits) { if (t < u.from - 1.2 || t >= gone) continue;
        if (!u.spot) { const l = g.targets(12), p = pos(l.length ? any(l) : me); let x = p.x, z = p.z; for (let k = 0; k < 12; k++) { const a = Math.random() * TAU, r = 4 + Math.random() * 4; x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; if (Math.hypot(x - MX, z - MZ) < 34 && !statues.some((s) => { const o = F.at(s.g, t); return Math.hypot(x - o.x, z - o.z) < 4; })) break; } u.spot = { x, z, f: Math.atan2(-(p.z - z), p.x - x), d: 0, v: 0, h: 1, seen: 1 }; u.next = u.from + .4; }
        const s = u.spot, l = living(); if (!l.length) continue; const who = l.reduce((a, b) => (Math.hypot(pos(b).x - s.x, pos(b).z - s.z) < Math.hypot(pos(a).x - s.x, pos(a).z - s.z) ? b : a)), p = pos(who); s.f = R.turn(s.f, Math.atan2(-(p.z - s.z), p.x - s.x), Math.min(1, g.dt * 6));
        if (t >= u.next) { u.next = t + 2.4; u.acts.push({ act: 'cast', t }); g.spheres.push({ u: u.i, who, t, x: s.x, z: s.z, to: t + Math.max(.25, Math.hypot(p.x - s.x, p.z - s.z) / 22) }); } }
      for (const q of g.spheres) if (!q.hit && t >= q.to) { q.hit = true; if (q.who === me) wound(N.sphere * (.85 + Math.random() * .3), 'Shadow Sphere'); }
      if (g.spheres.length && t > g.spheres[0].to + 1) g.spheres.shift();
    }

    function dangers(t) {
      const bad = []; for (const q of g.barrages) if (q.set && t < q.t) bad.push({ q, r: BLAST + 1.5, bad: q.bad, anyhow: q.moved, dare: { at: q.t } }); else if (q.hit) bad.push({ q, r: POOL + .7, bad: [], anyhow: true, cross: true, dare: { soak: 515, ...((g.flawless || g.slips) && { every: 1, by: 'Shadow Pool', r: POOL }) } });
      for (const q of g.fans) if (q.set && !q.off && t < q.t) bad.push({ q, r: FAN + 1, bad: q.bad, anyhow: q.moved, dare: { at: q.t } }); for (const q of g.calls) if (q.set && t < q.e) bad.push({ q, r: BEAM + 2.5, bad: q.bad, soft: t < q.s, dare: { at: q.s } });
      return bad;
    }
    // The platform has a rim; who isn't the player (l = where the log has them) may be past it if the log says so. And nobody walks through a statue.
    function keep(x, z, m, l) {
      const r = Math.hypot(x - MX, z - MZ), max = RIM - m; if (r > max && !(l && Math.hypot(l.x - MX, l.z - MZ) >= max)) { x = MX + (x - MX) * max / r; z = MZ + (z - MZ) * max / r; } if (m) return [x, z];
      for (const u of statues) { const p = F.at(u.g, g.t), d = Math.hypot(x - p.x, z - p.z); if (d < 3.2) { x = p.x + (x - p.x) * 3.2 / (d || 1); z = p.z + (z - p.z) * 3.2 / (d || 1); } }
      return [x, z];
    }
    // Teammates go round the traps, and one who lands on one all the same is held like the player.
    const round = (t) => [...new Set([...set(t), ...set(t + .8)])] /* those still up, and those about to come up */.map((q) => ({ q, r: 2.4, free: q.free || [] })), stepped = (m, t) => { if (g.flawless || m.fly || m.root > t) return; const q = set(t).find((q) => !(q.free && q.free.includes(m.i)) && near(m, q, 1.3)); if (q) snap(q, m, t); };
    return { reset, where, tick, dangers, round, stepped, keep, night, away: (t) => !!night(t), up: (u, t) => u.name !== 'Guardian Effigy' && t < gone, minor: (u) => u.name === 'Spirit of Vengeance', takes: (u) => (u === 0 && avatar && g.t > avatar.from && g.t < gone ? .01 : 1), drag: () => null,
      edge: (x, z) => { const c = Math.hypot(x - MX, z - MZ); return c > 42 ? [(x - MX) / c, (z - MZ) / c] : null; },
      ill: (i, t) => (i === me ? [] : (g.calls.some((q) => q.set && q.who === i && t < q.e) ? [1310753] : []).concat(night(t) ? [603] : [])), lit: (t) => new Set(g.calls.filter((q) => q.set && t < q.e).map((q) => q.who)),
      casts: () => [...g.barrages.filter((q) => q.set).map((q) => ({ name: 'Shadow Barrage', from: q.s, to: q.t })), ...g.fans.filter((q) => q.gone && !q.off).map((q) => ({ name: 'Fan of Knives', from: Math.min(q.t - .4, q.s + .4), to: q.t }))], won: () => { R.rays.length = 0; g.spheres = []; } };
  },

  view(g, { marks, glow, dust }) {
    const { cl, ease, lerp, hash } = REPLAY;
    const knife = (x, y, z, dx, dz, a, size = 1) => { for (let j = 0; j < 5; j++) glow.put(x - dx * j * .32, y, z - dz * j * .32, (.75 - j * .11) * size, j ? '#b46bff' : KN, a * (1 - j * .17)); };
    // What the game aims itself: her Barrages, her Fan and the pools, drawn as in the replay.
    function draw(t, ctx) {
      const b = ctx.u[0];
      for (const q of g.barrages) { if (!q.set || t < q.s) continue; const s = t - q.t, u = (t - q.s) / (q.t - q.s);
        if (u < 1) { marks.put(q.x, q.z, 10, 0, '#e04dff', ease(u * 8), u); for (let i = 0; i < 70; i++) { const a = i * 2.4 + t * 9, r = 1.8 + (i % 7) * .5 * (1 + u); knife(b.x + Math.cos(a) * r, 2 + (i % 5) * 1.1, b.z + Math.sin(a) * r, -Math.sin(a), Math.cos(a), .5 * u, .8); } if (t - q.s < .5) { const w = 1 - (t - q.s) / .5; glow.put(q.x, 4, q.z, 12 * w, '#e9d4ff', w); } }
        if (s >= 0 && s < .75) { for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283 * 3 + hash(i) * .3, r = 1.5 + Math.min(1, s / (.28 + hash(i + .2) * .2)) * (6 + hash(i + .5) * 4.2); knife(q.x + Math.cos(a) * r, lerp(4.5, .4, cl(s * 2.4)), q.z + Math.sin(a) * r, Math.cos(a), Math.sin(a), 1 - s / .75, 1.2); } marks.put(q.x, q.z, 11.5, 4, '#e6a8ff', 1.3 * (1 - s / .75), ease(s * 2.2)); }
        if (s >= .4 && s < 2.2) for (let i = 0; i < 20; i++) { const w = cl((s - .4) / 1.8 * 1.4 - hash(i) * .4), c = hash(i + q.t) * 6.283; dust.put(q.x + Math.cos(c + w) * 1.6, .8 + hash(i + .6) * 5 + w * 3.5, q.z + Math.sin(c + w) * 1.6, 1.9, '#4a1a90', .55 * Math.sin(w * PI)); }
        if (s >= 0) { marks.put(q.x, q.z, POOL, 2, '#5a1fb0', .85, ease(s * 2.2), t, { light: '#c88bff' }); for (let i = 0; i < 12; i++) { const w = (t * .22 + hash(i + q.t)) % 1, a = hash(i + .3 + q.t) * 6.283 + t * .2, r = Math.sqrt(hash(i + .6)) * (POOL - .8); dust.put(q.x + Math.cos(a) * r, .3 + w * 2.2, q.z + Math.sin(a) * r, 1.2, '#2a0d54', .35 * Math.sin(w * PI)); if (i < 6) glow.put(q.x + Math.sin(a) * r, .3 + w * 3, q.z + Math.cos(a) * r, .45, V, .6 * Math.sin(w * PI)); } } }
      for (const q of g.fans) { if (!q.gone || q.off) continue; if (t < q.t) marks.hint(q.x, q.z, FAN, 0, '#ff4a5e', .8, cl((t - q.s) / (q.t - q.s))); const s = t - q.t, w = t - q.s; if (w >= 0 && w < .9 && q.from) for (const p of [q.from, q]) { const fade = 1 - w / .9; for (let i = 0; i < 36; i++) { const a = hash(i + q.t) * 6.283, v = (.6 + hash(i + .4) * 3.4) * (.35 + ease(w * 2)); dust.put(p.x + Math.cos(a) * v, .9 + hash(i + .6) * 7 + w * 2, p.z + Math.sin(a) * v, 2.6 * (1 - w * .5), i % 3 ? '#4a1a90' : '#8f4cf5', .8 * fade); } marks.put(p.x, p.z, 4.5, 4, V, .8 * (1 - cl(w / .5)), ease(w * 2.4)); }
        if (s >= 0 && s < .8) { marks.put(q.x, q.z, 11, 4, '#ff6a8a', 1.2 * (1 - s / .8), ease(s * 2)); for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283 + hash(i) * .08, r = 1 + Math.min(1, s / .34) * (8.6 + hash(i + .3) * 1.6); knife(q.x + Math.cos(a) * r, 3.6 - cl(s / .34) * 2.6, q.z + Math.sin(a) * r, Math.cos(a), Math.sin(a), 1 - cl((s - .3) / .5), 1.25); } } }
      for (const q of g.spheres) { const p = ctx.p[q.who], u = (t - q.t) / (q.to - q.t), s = t - q.to; if (u > 0 && u < 1) for (let i = 0; i < 8; i++) { const w = u - i * .05; if (w > 0) glow.put(lerp(q.x, p.x, w), lerp(4, 2.6, w), lerp(q.z, p.z, w), 1.9 - i * .18, i ? V : '#f0d8ff', 1 - i * .11); } if (s > 0 && s < .3) glow.put(p.x, 2.6, p.z, 4 * (1 - s / .3), V, .8); }
      // whoever a statue is after
      for (const q of g.calls) if (q.set && t < q.e) { const p = ctx.p[q.who]; marks.put(p.x, p.z, 2.4, 1, '#7cc4ff', .9, .25); }
    }
    return { draw };
  },
};
G.twin('sonya', { stout: [NOW.max, FIRST.max], after: { 'Fan of Knives': { n: FIRST.after, every: 3, len: 15 } }, tank: { ...G.BOSSES.sonya.tank, blows: { 'Sonya Darkhallow': { every: 2, n: FIRST.blow }, 'Avatar of Vengeance': { every: 2, n: FIRST.ghost } } } });
})(globalThis.GAME = globalThis.GAME || {});
