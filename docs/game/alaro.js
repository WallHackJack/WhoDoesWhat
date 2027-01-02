// The Restoration of Ala'ro: everything only this fight does (what a boss's file has to have is said in sonya.js). Nothing of it goes by the log's clock but the waves: who falls when, and how fast the white bear is healed, is up to the raid.
// A pull gives the raiders and how hard they hit; where everybody stands is the game's own.
// Out of the one kill in the logs (Dec 29, 20 raiders, 3:46), before armor and resistances:
//   Ala'ro: 262,918 health, lies there with 30%, whole again after 1:53 (with the drains some 2,000 a second from about seven healers). Elder Minderel: 914,496. He drains Ala'ro and can't be hurt (99% less, and his thorns give 63 to 101 back) until then.
//   Two Huntresses, 251,486 each. About 2,950 a swing, every 2 seconds. Glaive every 1.2 to 2.4 seconds: 849 to 1,785, and on to others near. Lucent Beam: a second's cast, then 1,080 a second within 5 yards for 20 seconds.
//   Lunar Rage at half health, once each: 5 seconds of casting, then 3,637 and some 2,600 a second within 12.5 yards for 15 seconds. It killed two.
//   Every 20 seconds from 0:26 two Blackthorne Sentinels (8,700 health, 675 a hit). Every 31 from 0:36 two Druids of the Talon (18,516): while he drains they stand on the two islands and each takes 1,500 off Ala'ro every 3 seconds, after that they run at the raid (925 a hit).
//   Every 60 from 1:05 a Druid of the Claw (27,774): goes Berserk after 5 to 10 seconds, for 10, and its one hit then was 42,976. It killed one.
//   Then the Elder: 3,793 a swing every 1.9 seconds on one tank. Crystallize (from Ala'ro, 10 seconds out of it) after 4 seconds and every 43. Moonfire every 25: a third of the raid, 1,330 and then 842 every 3 seconds, four times.
//   Cyclone every 44: 2 seconds of casting, 4.3 yards a second straight out of his front; whoever it catches is in the air for 6. Faerie Fire every 33 on the tank: 4,125 armor for 25 seconds, and nobody swapped.
//   Prismatic Affliction at 0:57: on a fifth of the raid each Bloom (poison, 625 a second for up to 30), Wither (disease, 30% slower for 10) and Enfeeble (curse, after 10 seconds 2,114 to 2,572 and a quarter less damage).
// Out of guides (Warcraft Tavern, Conquest Capped): his part begins when Ala'ro is whole AND both Huntresses are dead, so healers hold him at 95% until then; Huntresses within 30 yards of each other do 15% more; the tornado comes back to him; beams begin to burn a little after they land.
// Guesses: that the tornado turns round after 5.5 seconds, who picks up what and when, how fast the enemies walk, what a Druid of the Claw does before it goes Berserk (2,600), that Prismatic Affliction comes again every 60 seconds, that the Huntresses wait on both sides, all places.
// Left out: that Crystallize makes him take 25% more Fire damage, and that the tornado takes healing off those it has.
// A raid of ten has enemies with as much less health as it does less damage, and the white bear half as much.
// Before the nerf (FIRST_WEEK, out of a dozen pulls of Dec 13 to 17: this fight got its nerf only on Dec 18): Ala'ro 328,647 health, the Elder 1,428,900, the Huntresses 314,358 each. A quarter more in every blow of the Huntresses, a third more in his, 1,099 from a Sentinel.
// Moonfire 2,366 and then 1,288 each time, the Cyclone every 23 seconds, Prismatic Affliction every 47, Bloom and Wither on one more, a Glaive jumps on twice as often.
// Out of Blizzard's notes alone: the Enfeeble (half as much again) and the health of a Druid of the Claw (46,290). The raid the logs are of never won it then.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3342, LAID = .3045, WHOLE = .985, HELD = .95, GAIN = .0076, MINE = .2; // GAIN: what all healers together give Ala'ro a second. MINE: how much of that is left to a healer who plays
const ELDER = 'Elder Minderel', HUNT = ['Huntress Aelandra', 'Huntress Sylandris'], GUARD = 'Blackthorne Sentinel', TALON = 'Druid of the Talon', CLAW = 'Druid of the Claw';
const NOW = { bear: 262918, hp: { [ELDER]: 914496, hunt: 251486, [GUARD]: 8700, [TALON]: 18516, [CLAW]: 27774 }, swing: 3793, girl: 2950, guard: 675, moon: [1330, 842], storm: 43.8, prism: 60, ill: 4, weak: 2340, leaps: [1, 2] };
const FIRST_WEEK = { bear: 328647, hp: { [ELDER]: 1428900, hunt: 314358, [GUARD]: 8700, [TALON]: 18516, [CLAW]: 46290 }, swing: 5060, girl: 3690, guard: 1125, moon: [2360, 1288], storm: 23.1, prism: 47, ill: 5, weak: 3600, leaps: [2, 4] }, nums = () => (G.boss && G.boss.early ? FIRST_WEEK : NOW);
const LOG = 1944839, YOU = .3; // YOU: how often what picks anybody picks the player
const SPOT = [{ x: -9, z: -5 }, { x: -15, z: -34 }, { x: -15, z: 25 }], ISLES = [[31.1, -48.3], [23.1, 44.4]], SIDES = [[-38, -46], [-42, 40]], CAVES = [[-56, -34], [-58, 30]], MID = { x: 3, z: -4 }, POST = { x: -20, z: -8 }; // where the Elder and the Huntresses are held, where the others come from, and the tank's place later
const RAGE = 12.5, RAYS = 5, TWIST = 3.6, OUT = 5.5, WAVES = { [GUARD]: [26.5, 20], [TALON]: [35.7, 30.8], [CLAW]: [65.4, 60.4] }, FIRST = { frost: 3.7, moon: 13.5, storm: 15, fairy: 18, prism: 54 }, AGAIN = { frost: 43, moon: 25.4, fairy: 33.5 };
const KICKS = /^(Kick|Pummel|Shield Bash|Skull Bash|Counterspell|Earth Shock|Wind Shear|Silence|Spell Lock|Rebuke|Bash|Feral Charge|Silencing Shot|Arcane Torrent)$/, CURES = [['curse', /^Remove (Lesser )?Curse$/], ['poison', /^(Abolish|Cure) Poison$|^Cleanse$|^Purify$|^Poison Cleansing Totem$/], ['disease', /^(Abolish|Cure) Disease$|^Cleanse$|^Purify$|^Disease Cleansing Totem$/]];
const STUNS = { 'Kidney Shot': (n) => 1 + n, Gouge: () => 4, 'Cheap Shot': () => 4, Blind: () => 10, 'Concussion Blow': () => 5, 'Freezing Trap': () => 6, Bash: () => 4, Pounce: () => 3, Intercept: () => 3, Charge: () => 1, 'Hammer of Justice': () => 6, 'War Stomp': () => 2, 'Psychic Scream': () => 6, 'Intimidating Shout': () => 6, 'Scatter Shot': () => 4, 'Concussive Shot': () => 0 };
const ILLS = [{ name: 'Bloom', kind: 'poison', by: /Druid|Paladin|Shaman/, len: 30, art: 1328622, c: '#6fe04a' }, { name: 'Wither', kind: 'disease', by: /Priest|Paladin|Shaman/, len: 10, art: 1288560, c: '#a44dff' }, { name: 'Enfeeble', kind: 'curse', by: /Druid|Mage/, len: 10, art: 1288558, c: '#ff5fa8' }];
const dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), turnTo = (p, q) => Math.atan2(-(q.z - p.z), q.x - p.x), parts = () => REPLAY.fight.parts, hard = { armor: 1 }; // hard: how much more a tank with Faerie Fire on suffers
const drop = (l, old) => { for (let i = l.length - 1; i >= 0; i--) if (old(l[i])) l.splice(i, 1); };

(G.BOSSES = G.BOSSES || {}).alaro = {
  tank: { blows: { [ELDER]: { every: 1.9, get n() { return nums().swing * hard.armor; } }, [HUNT[0]]: { every: 2, get n() { return nums().girl; } }, [HUNT[1]]: { every: 2, get n() { return nums().girl; } }, [GUARD]: { every: 2, get n() { return nums().guard; }, own: true }, [TALON]: { every: 2.2, n: 925, own: true }, [CLAW]: { every: 2.2, n: 2600, own: true } }, heal: 1.25, magic: /Moonfire|Lunar|Lucent|Bloom|Wither|Enfeeble|Cyclon|Thorns|Debilitate/ },
  enc: ENC, id: 'alaro', name: "The Restoration of Ala'ro", raid: 'Hyjal Summit', files: [], reach: 8, first: 2, pair: true, start: 9, dist: 21, plain: /^Ala'ro$/,
  from: { Glaive: 'a Huntress', 'Lucent Beam': 'a Huntress', 'Lunar Rage': 'a Huntress', Berserk: CLAW, Debilitate: ELDER, [GUARD]: GUARD, [TALON]: TALON, [CLAW]: CLAW },
  colors: { 'Lucent Beam': '#bfe2ff', 'Lunar Rage': '#7fb4ff', Cyclone: '#b9f0d8', 'Prismatic Affliction': '#ff8ad0', Debilitate: '#a03cff' },
  art: { 'Lunar Rage': 1300821, 'Lucent Beam': 1300821, Glaive: 1288471, Moonfire: 9835, Crystallize: 1315286, 'Cyclonic Winds': 1289941, Cyclone: 1289941, Bloom: 1328622, Wither: 1288560, Enfeeble: 1288558, Debilitate: 1307882, 'Prismatic Affliction': 1286043 },
  // For healers (healing.js): all of it is the game's own. Nobody gets out of the first ones; the rest they can run from.
  live: /./, sure: /^(Melee|Glaive|Moonfire|Bloom|Enfeeble|Cyclonic Winds)$/, unseen: { tanks: 900, rest: 700 },
  ground: (x, z) => { const k = REPLAY.fight && parts() ? REPLAY.cl((parts().out(x, z) - 1) / 4) : 0; return -1.3 * REPLAY.ease(k); }, // one can wade to the islands

  // A raid nobody ever had: who they are and how hard they hit. The rest is worked out as it goes anyway.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 240, R = REPLAY, S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; }, still = (x, z, f) => [-1, LEN].map((t) => [t, c[0] + x, c[1] - z, f, 1]);
    const raid = G.crew((i, role) => { const b = role !== 'tank' || i ? SPOT[i === 1 ? 1 : 2] : SPOT[2], a = role === 'tank' ? (i === 1 ? -PI / 2 + PI : PI / 2 - PI) : (i - 2) * .45 - 1.2, r = role === 'tank' ? 12 : role === 'melee' ? 14 : 23, x = role === 'tank' ? b.x + 5 : 1 + (i % 3) * 3, z = role === 'tank' ? b.z * .5 : Math.sin(a) * r * .35 + 2; return still(x, z, turnTo({ x, z }, b)); });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [];
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = 1.5 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    const unit = (name, max, k) => ({ name, max, from: 0, to: LEN, died: true, at: still(SPOT[k].x, SPOT[k].z, 0) });
    return { id: 'alaro', name: "The Restoration of Ala'ro", where: '', kill: true, len: LEN, c, room, units: [unit(ELDER, 1, 0), unit(HUNT[0], 1, 1), unit(HUNT[1], 1, 2)], raid, spells: S, hits: hits.sort((a, b) => a[0] - b[0]), heals: [], hurt: [], casts: [], summons: [], chase: [], press: [], power: [], auras: [] };
  },

  lap: (P, end) => ({ from: Math.max(5, end - 60), gap: 0 }),
  prepare({ P, D, plan, LEN, MORE, all, wrong }) {
    // As much health as the raid can take off them: theirs in full for the raids of the log, less for a smaller one
    const real = P.units.some((u) => u.name === ELDER && u.max > 5e5), k = plan.size = real ? 1 : Math.min(1, plan.pool.reduce((a, b) => a + b, 0) * .85 / LOG), n = P.raid.length, HP = nums().hp, put = (i) => [-1, 0, LEN + MORE].map((t) => [t, P.c[0] + SPOT[i].x, P.c[1] - SPOT[i].z, i ? turnTo(SPOT[i], SPOT[0]) : PI, 1]);
    const main = (name, i, max) => ({ ...(P.units.find((u) => u.name === name) || {}), name, max: Math.round(max * k), from: -99, to: LEN + MORE, died: false, at: put(i) }), add = (name, many) => Array.from({ length: many }, () => ({ name, max: Math.round(HP[name] * k), live: true }));
    D.units = [main(ELDER, 0, HP[ELDER]), main(HUNT[0], 1, HP.hunt), main(HUNT[1], 2, HP.hunt), ...add(GUARD, 8), ...add(TALON, 8), ...add(CLAW, 3)]; D.auras = []; D.raid = D.raid.map((r) => ({ ...r, dead: undefined }));
    plan.hits = plan.hits.map((h) => { const q = h.slice(); q[7] = 0; return q; }); plan.pool = D.units.map((u) => u.max); all.length = 0; wrong.length = 0; plan.hurt = [];
    this.unseen = { tanks: 900, rest: 300 + 38 * n }; return /./;
  },

  sim(g, { wound, wrong, living, pos, tell, any }) {
    const R = REPLAY, N0 = nums(), BEAR = N0.bear, GAINS = GAIN * NOW.bear / BEAR, { cl, ease } = R, { F, plan, me } = g, { units, raid } = F, L = parts(), [elder, aela, syla] = units, girls = [aela, syla], of = (n) => units.filter((u) => u.live && u.name === n), guards = of(GUARD), talons = of(TALON), claws = of(CLAW), adds = [...guards, ...talons, ...claws], up = (l) => l.filter((u) => g.up(u)), bear = units[L.BEAR], luck = Math.random, N = raid.length, many = (n) => Math.max(1, Math.round(n * N / 20));
    const role = (i) => raid[i].role, soft = () => living().filter((i) => role(i) !== 'tank'), soak = () => .72 + luck() * .16, seen = (i) => i !== me || !g.P.stealth, GUEST = -2, roots = raid.map((_, i) => i); let seat = [], due = [];
    const tanks = () => living().filter((i) => role(i) === 'tank' && (i !== me || !!g.tank)), heals = () => living().filter((i) => role(i) === 'healer');

    function reset() {
      for (const l of [L.drains, L.glaives, L.beams, L.rages, L.storms, L.caught, L.frost, L.moon, L.moons, L.sick, L.mad, L.moonlit, L.fairy]) l.length = 0;
      L.free = L.healed = L.prism = 1e9; L.health = (t) => cl(g.bear.k + g.bear.rate * (t - g.t)); L.drains.push({ u: 0, s: -3, t: -1, to: 1e9 });
      Object.assign(g, { bear: { k: LAID, rate: GAINS, next: 3 }, part: 1, turned: 1e9, felled: [0, 0, 0], due: {}, spell: null, hits: [], waves: { [GUARD]: WAVES[GUARD][0], [TALON]: WAVES[TALON][0], [CLAW]: WAVES[CLAW][0] }, raged: [0, 0, 0], beam: [0, 15.8, 16.6], throws: [0, 3, 3.9], old: null }); hard.armor = 1;
      due = units.map(() => 2.5); bear.acts = [{ act: 'weak', t: -9, to: 1e9 }]; elder.acts = [{ act: 'channel', t: -9, to: 1e9 }];
      for (const u of girls) { const p = SPOT[u.i]; u.dies = 1e9; u.show = [-99, 1e9]; u.acts = []; u.spot = { x: p.x, z: p.z, f: turnTo(p, SPOT[0]), d: 0, v: 0, h: 1, seen: 1 }; } for (const u of adds) Object.assign(u, { who: undefined, stun: 0, dazed: 0, cast: null, drain: null, mad: 0, ring: 0, since: 0, next: 0 });
      seat = raid.map((r) => { const p = F.at(r.g, 0); return { x: p.x, z: p.z, f: p.f }; }); g.old = { ...SPOT[0], f: PI, d: 0, v: 0 };
      if (g.tank) { g.tank.give(2, me, 6); if (!mateTank()) g.tank.give(1, me, 6); } if (g.mender) greet();
    }
    const mateTank = () => raid.some((r, i) => i !== me && r.role === 'tank');
    // For a healer who plays, Ala'ro can be healed like a raider (healing.js): he is number -2 in the lists of raiders, which nobody meets who goes through them from 0 on
    const full = BEAR * N / 20; raid[GUEST] = { name: "Ala'ro", role: 'guest', color: '#6fe07a', cls: '', spec: '', get max() { return full * top(); } };
    function greet() { g.on[GUEST] = {}; g.mates[GUEST] = { i: GUEST, x: L.bear.x + 7, z: L.bear.z, y: 0, dead: null, hp: 1 }; Object.defineProperty(g.hp, GUEST, { configurable: true, get: () => g.bear.k * full, set: (n) => { g.bear.k = Math.min(top(), n / full); } }); }
    function grows(t) { const l = g.on[GUEST]; for (const k in l) { const q = l[k]; if (q.every && t >= q.next && q.next <= q.to + .05) { q.next += q.every; if (q.tick) q.tick(GUEST, q); } if (t >= q.to && l[k] === q) { delete l[k]; if (q.gone) q.gone(GUEST, q); } } }
    const top = () => (g.felled[1] && g.felled[2] ? 1 : Math.max(HELD, g.bear.k));

    // ---- what is done to a raider ----
    // For a healer it is real; else a teammate shows it, and can fall of it only where mistakes are made at random (wrong() in sim.js)
    const hit = (i, n, by, big) => { if (i === me) return wound(n, by, big); if (g.H) return g.H.hurt(i, n, by); const m = g.mates[i]; if (m.dead) return; if (big || n > 900) tell({ mate: i, n: Math.round(n), name: by, big: true }); m.hurt = Math.min(g.flawless ? .5 : .75, m.hurt + n / raid[i].max * (role(i) === 'tank' ? .35 : .6)); };
    const slay = (i, by) => { if (i === me) return wound(1e6, by, true); if (g.H) return g.H.hurt(i, 1e6, by); const m = g.mates[i]; if (!m.dead) { m.dead = { t: g.t, kept: true }; tell({ mate: i, word: 'Dead', name: by, big: true }); } };
    const blow = (u, i, n, by = i === me && u.live && !g.tank ? u.name : 'Melee') => { // a weapon: armor, and a quarter of them miss a tank. What an add does to the player goes by the add's name (avoid.js)
      if (i === me && g.tank) return g.tank.hit(u.i, n, by); if (i !== me && role(i) === 'tank') { if (luck() > .25) hit(i, n * .4, by); return; } if (i === me && luck() < (g.P.buffs.Evasion ? .75 : .08)) return tell({ me: true, word: 'Dodge', name: by }); hit(i, n * soak(), by, true); };

    // ---- who has whom ----
    const nearest = (l, p) => l.reduce((m, i) => (m < 0 || dist(pos(i), p) < dist(pos(m), p) ? i : m), -1);
    const holder = (u) => { if (g.tank) return g.holder(u.i); const T = tanks(); if (T.length) return u.i === 1 ? T[1] ?? T[0] : T[0]; return nearest(living().filter(seen), u.i ? u.spot : g.boss); };
    const spare = () => { const T = tanks().filter((i) => i !== me); return T.at(-1); };
    const raging = (u, t = g.t) => L.rages.find((q) => q.u === u.i && t >= q.s && t < q.to), frozen = (t = g.t) => L.frost.some((q) => t >= q.from && t < q.to), busy = (u, t) => !!raging(u, t) || L.beams.some((q) => q.u === u.i && t >= q.s && t < q.t);
    const walk = (u, p, v, stop) => { const s = u.spot, d = dist(p, s), dt = g.dt || 0; s.v = 0; if (d > stop) { const k = Math.min(1, v * dt / d, (d - stop) / d + .02); [s.x, s.z] = keep(s.x + (p.x - s.x) * k, s.z + (p.z - s.z) * k, 0); s.v = v; s.d += v * dt * .8; } s.f = R.turn(s.f, turnTo(s, p), Math.min(1, dt * 8)); return d; };
    const act = (u, a) => { u.acts.push(a); if (u.acts.length > 24) u.acts.splice(u.i ? 0 : 1, 6); };

    // ---- the Huntresses ----
    function hunt(t) {
      for (const u of girls) {
        const i = u.i; if (g.felled[i]) continue; if (t > 3 && g.dealt[i] >= plan.pool[i]) { fall(u, t); continue; } const h = holder(u), s = u.spot, still = busy(u, t);
        if (!g.tank && h >= 0) { if (still) s.v = 0; else walk(u, pos(h), 7.5, 3.6); if (!still && t >= due[i] && dist(pos(h), s) < 6) { due[i] = t + 1.9 + luck() * .2; act(u, { act: luck() < .5 ? 'swing' : 'swing2', t }); blow(u, h, N0.girl * near30()); } }
        if (!g.raged[i] && g.life(u) <= .5 && !L.beams.some((q) => q.u === i && t < q.t)) { g.raged[i] = t; const q = { u: i, s: t, t: t + 5, to: t + 20, next: t + 5, bad: g.flawless ? [] : soft().filter((k) => k !== me && luck() < g.often(.09)) }; L.rages.push(q); act(u, { act: 'gather', t, to: t + 5 }); act(u, { act: 'rage', t: t + 5, to: t + 20 }); tell({ u: i, word: 'Lunar Rage', name: '' }); if (dist(g.P, s) < RAGE + 3) g.asked('Lunar Rage', { to: t + 7.2 }); }
        const r = raging(u, t); if (r) { if (t >= r.next) { const first = r.next === r.t; r.next += 1; if (first) g.shake = { at: g.now, k: .7 }; for (const k of living()) if (dist(pos(k), s) < RAGE) { const n = (first ? 3637 : 2600) * soak(); if (k === me) wound(n, 'Lunar Rage', true); else if (g.H) g.H.hurt(k, n, 'Lunar Rage'); else wrong(k, n / raid[k].max, 'Lunar Rage'); } } continue; }
        // a glaive at whoever has her, and on to those who stand near
        if (t >= g.throws[i] && h >= 0 && dist(pos(h), s) < 30 && !still) { g.throws[i] = t + 2.1 + luck() * .9; const way = [{ who: -1 - i, t }, { who: h, t: t + .25 + dist(pos(h), s) / 40 }], l = g.targets(); for (let k = 0; k < N0.leaps[N > 14 ? 1 : 0]; k++) { const at = pos(way.at(-1).who), next = l.filter((j) => !way.some((w) => w.who === j) && dist(pos(j), at) < 9); if (!next.length) break; const j = any(next); way.push({ who: j, t: way.at(-1).t + .35 }); } L.glaives.push({ u: i, t, way, end: way.at(-1).t }); act(u, { act: 'hurl', t }); way.slice(1).forEach((w) => g.hits.push({ ...w, n: 1250 * near30(), by: 'Glaive', u })); }
        if (t >= g.beam[i] && t > 5) { g.beam[i] = t + 22 + luck() * 7; const l = (g.lucky ? g.targets(RAYS + 1).filter((k) => role(k) !== 'tank') : soft()).filter((k) => k !== me), i2 = soft().includes(me) && !g.lucky && seen(me) && luck() < YOU ? me : l.length ? any(l) : -1; if (i2 >= 0) { const p = pos(i2); L.beams.push({ u: i, s: t, t: t + 1, to: t + 21, r: RAYS, x: p.x, z: p.z, next: t + 1.9 }); act(u, { act: 'aim', t: t + 1 }); if (dist(g.P, p) < RAYS + .6) g.asked('Lucent Beam', { to: t + 5 }); } }
      }
      for (const q of L.beams) if (t >= q.next && t < q.to) { q.next += 1; for (const k of living()) if (dist(pos(k), q) < q.r) { if (k === me) wound(1080 * soak(), 'Lucent Beam', true); else if (g.H) g.H.hurt(k, 1080 * soak(), 'Lucent Beam'); } }
      for (const q of g.hits) if (t >= q.t) { q.done = true; if (living().includes(q.who) && !(q.who === me && g.P.spared > t)) blow(q.u, q.who, q.n, q.by); } g.hits = g.hits.filter((q) => !q.done);
      const both = near30() > 1, lit = L.moonlit.length > 0; if (both !== lit) { L.moonlit.length = 0; if (both) for (const u of girls) L.moonlit.push({ who: -1 - u.i, from: t, to: 1e9 }); }
    }
    const near30 = () => (!g.felled[1] && !g.felled[2] && dist(aela.spot, syla.spot) < 30 ? 1.15 : 1);
    function fall(u, t) { const i = u.i; g.felled[i] = t; u.dies = t; u.show = [-99, t + 3]; u.spot.v = 0; g.wounds[i] = {}; u.acts = u.acts.filter((a) => a.t < t && !(a.to > t)); u.acts.push({ act: 'die', t, w: [0, 99] }); for (const q of L.rages) if (q.u === i) q.to = Math.min(q.to, t); for (const q of L.beams) if (q.u === i && t < q.t) q.to = t; L.moonlit.length = 0; }

    // ---- Ala'ro ----
    function mend(t) {
      if (g.mender) grows(t); if (g.part > 1) return; const b = g.bear, dt = g.dt || 0, all = raid.filter((r) => r.role === 'healer').length || 1, l = heals(), share = l.reduce((s, i) => s + (i === me ? (g.mender ? 1 - MINE * all : 1) : 1), 0) / all;
      b.rate = GAINS * Math.max(0, share) * (plan.tend || 1); b.k = Math.min(top(), b.k + b.rate * dt); if (t >= b.next) { b.next += 3; b.k -= 34 / BEAR; }
      if (b.k <= 0) { b.k = 0; tell({ u: 0, word: "Ala'ro is dead", name: '' }); for (const i of living()) if (i !== me) slay(i, 'Debilitate'); slay(me, 'Debilitate'); return; }
      if (b.k >= WHOLE && g.felled[1] && g.felled[2]) rise(t);
    }
    // He is whole again: the thorns break, and the Elder has to fight
    function rise(t) {
      g.part = 2; g.turned = t; g.bear.k = 1; g.bear.rate = 0; L.free = L.healed = t; for (const q of L.drains) q.to = Math.min(q.to, t); for (const u of up(talons)) { u.drain = u.cast = null; u.acts = u.acts.filter((a) => a.act !== 'channel'); }
      bear.acts = [{ act: 'weak', t: -9, to: t + .4 }, { act: 'roar', t: t + 1.1 }]; elder.acts = [{ act: 'channel', t: -9, to: t }]; g.shake = { at: g.now + 1, k: .9 }; for (const k in FIRST) g.due[k] = t + FIRST[k]; due[0] = t + 2; tell({ u: 0, word: 'The thorns are gone', name: '' }); if (g.tank) g.tank.give(0, me, 6);
      if (!g.over && (g.P.foe === 0 || !units[g.P.foe] || !g.up(units[g.P.foe]))) g.P.foe = 0;
    }

    // ---- Elder Minderel ----
    function fight(t) {
      if (g.part < 2) return; const h = holder(elder), b = g.boss;
      if (!g.tank && h >= 0 && !frozen(t) && !g.spell && t >= due[0] && dist(pos(h), b) < 9) { due[0] = t + 1.8 + luck() * .2; act(elder, { act: luck() < .5 ? 'swing' : 'sweep', t }); blow(elder, h, N0.swing * hard.armor); }
      if (hard.armor > 1 && !L.fairy.some((q) => t < q.to)) hard.armor = 1;
      if (t >= g.due.frost && !g.spell) { g.due.frost = t + AGAIN.frost; L.frost.push({ who: -1, from: t, to: t + 10 }); act(elder, { act: 'frozen', t, to: t + 10 }); if (bear.acts.length > 8) bear.acts.splice(1, 3); bear.acts.push({ act: 'roar', t }); tell({ u: 0, word: 'Crystallize', name: '' }); for (const k of ['storm', 'prism', 'moon', 'fairy']) g.due[k] = Math.max(g.due[k], t + 10 + (k === 'storm' ? 1 : k === 'prism' ? 4 : 0)); }
      if (frozen(t)) return; const q = g.spell;
      if (q) { if (t < q.to) return; g.spell = null; if (q.name === 'Cyclone') spin(t, q); else prism(t); return; }
      if (t >= g.due.storm) { g.due.storm = t + N0.storm; g.spell = { name: 'Cyclone', from: t, to: t + 2, f: b.f }; act(elder, { act: 'cast', t: t + 2 }); return; }
      if (t >= g.due.prism) { g.due.prism = t + N0.prism; g.spell = { name: 'Prismatic Affliction', from: t, to: t + 2 }; L.prism = t + 2; act(elder, { act: 'cast', t: t + 2 }); return; }
      if (t >= g.due.moon) { g.due.moon = t + AGAIN.moon; act(elder, { act: 'cast', t }); const got = take(g.targets(), many(6.6)); L.moon.push({ t, hits: got.map((i) => [t, i]) }); for (const i of got) { hit(i, N0.moon[0] * soak(), 'Moonfire', true); L.moons.push({ who: i, from: t, to: t + 12 }); curse(i, 'Moonfire', { len: 12.1, every: 3, n: N0.moon[1], art: 9835, magic: 1 }); } return; }
      if (t >= g.due.fairy && h >= 0) { g.due.fairy = t + AGAIN.fairy; act(elder, { act: 'cast', t }); L.fairy.push({ who: h, from: t, to: t + 25 }); hard.armor = 1.35; if (h === me) g.P.ills['Faerie Fire'] = { from: t, to: t + 25, art: 9907 }; }
    }
    const mixed = (l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const k = luck() * (i + 1) | 0; [o[i], o[k]] = [o[k], o[i]]; } return o; }, take = (l, n) => mixed(l).slice(0, n);
    // Something that goes on hurting a raider, or is cured
    function curse(i, name, o) {
      const t = g.t; if (i === me) { if (!g.P.dead) g.P.ills[name] = { from: t, to: t + o.len, art: o.art, ...(o.every && { next: t + o.every, every: o.every, n: o.n * .8 }), [o.kind || 'none']: 1, magic: o.magic }; return; }
      if (g.H) g.H.aura(i, name, o.len, { art: o.art, bad: 1, magic: o.magic, [o.kind || 'none']: 1, every: o.every, tick: o.every ? (k) => g.H.hurt(k, o.n * soak(), name) : undefined });
    }
    function prism(t) {
      ILLS.forEach((o) => { for (const i of take(g.targets().filter((k) => o.kind !== 'poison' || !L.sick.some((q) => q.who === k && q.from === t)), many(o.name === 'Enfeeble' ? 4 : N0.ill))) {
        const cure = living().some((k) => k !== me && o.by.test(raid[k].cls) && role(k) !== 'tank') ? t + 2.5 + luck() * (g.flawless ? 2.5 : 5) : 1e9; L.sick.push({ who: i, from: t, to: t + o.len, c: o.c, o, cure }); curse(i, o.name, { len: o.len, every: o.name === 'Bloom' ? 1 : 0, n: 625, art: o.art, kind: o.kind }); if (o.name === 'Enfeeble') L.sick.at(-1).ends = t + o.len; } });
    }
    const has = (q) => (q.who === me ? !!g.P.ills[q.o.name] : !g.H || !!(g.on[q.who] || {})[q.o.name]);
    const cured = (q) => { q.to = g.t; if (q.who === me) delete g.P.ills[q.o.name]; else if (g.H) g.H.off(q.who, q.o.name); };
    function sick(t) {
      for (const q of L.sick) { if (q.to <= t && !q.ends) continue; if (!living().includes(q.who)) { q.to = Math.min(q.to, t); q.ends = 0; continue; }
        if (q.ends && t >= q.ends - .1) { q.ends = 0; if (has(q)) { hit(q.who, N0.weak * soak(), 'Enfeeble', true); if (q.who === me && !g.P.dead) { g.weak = t + 20; } } cured(q); continue; }
        if (t > q.from + .2 && !has(q)) { q.to = t; q.ends = 0; continue; } if (t >= q.cure) { q.ends = 0; cured(q); } }
      for (const q of L.moons) if (t > q.from + .2 && t < q.to && q.who === me && !g.P.ills.Moonfire) q.to = t;
    }
    // ---- the tornado: straight out of his front, and back ----
    function spin(t, c) { const b = g.boss; const q = { t, to: t + OUT * 2, turn: OUT, x: b.x, z: b.z, dx: Math.cos(b.f), dz: -Math.sin(b.f), had: {} }; L.storms.push(q); g.shake = { at: g.now, k: .3 }; const X = g.P.x - q.x, Z = g.P.z - q.z, on = X * q.dx + Z * q.dz; if (on > -2 && on < 30 && Math.abs(X * q.dz - Z * q.dx) < TWIST + 2) g.asked('Cyclonic Winds', { to: q.to + .1 }); }
    const eye = (q, t) => { const [x, z] = L.twist(q, t); return { x, z }; };
    function storm(t) { for (const q of L.storms) { if (t < q.t + .25 || t > q.to) continue; const e = eye(q, t); for (const i of living()) if (!q.had[i] && dist(pos(i), e) < TWIST && !(i === me && g.P.spared > t)) { q.had[i] = 1; L.caught.push({ who: i, from: t, to: t + 6 }); hit(i, 30, 'Cyclonic Winds');
      if (i === me) { if (g.P.dead) continue; g.P.held = { to: t + 6, why: "You can't do that while stunned", y: 3.6 }; g.P.pushed = g.P.run = null; g.P.stealth = false; g.P.ills['Cyclonic Winds'] = { from: t, to: t + 6, art: 1289941 }; tell({ me: true, word: 'Caught', name: 'Cyclonic Winds', big: true }); } else { g.mates[i].root = t + 6; g.mates[i].lure = null; tell({ mate: i, word: 'Caught', name: 'Cyclonic Winds' }); } } } }

    // ---- those who come in waves ----
    function waves(t) {
      for (const [n, [, every]] of Object.entries(WAVES)) { if (t < g.waves[n]) continue; g.waves[n] += every; const l = n === GUARD ? guards : n === TALON ? talons : claws; for (let k = 0; k < (l === claws ? 1 : 2); k++) { const u = l.find((w) => !g.up(w) && (w.from > 1e8 || t > w.dies + 1.8)); if (!u) break; const [x, z] = l === guards ? SIDES[k] : l === talons ? ISLES[k] : CAVES[luck() * 2 | 0]; g.spawn(u, { x, z, f: turnTo({ x, z }, l === talons ? L.bear : MID) }); const s = soft().filter(seen), a = living();
        Object.assign(u, { stun: 0, dazed: 0, cast: null, drain: null, mad: 0, ring: 0, since: t, next: t + 2, k, who: !a.length ? undefined : s.includes(me) && !g.lucky && luck() < (l === claws ? YOU : YOU * .7) ? me : any(s.filter((i) => i !== me).length ? s.filter((i) => i !== me) : a) }); if (l === claws) { u.rage = t + 5.4 + luck() * 4.3; if (u.who === me) after(u); } } }
    }
    const after = (u) => { tell({ me: true, word: 'It is after you', name: CLAW, big: true }); g.asked('Berserk', { to: u.rage + 10, one: true }); };
    function creeps(t) {
      const l = living(), T = tanks(); if (!l.length) return; const lost = (u) => u.who === undefined || !l.includes(u.who) || !seen(u.who);
      for (const u of up(adds)) {
        const s = u.spot, w = g.wounds[u.i].stun; if (u.stun > t || w && w.to > t) { s.v = 0; if (u.cast) stop(u); continue; }
        if (u.name === TALON && g.part === 1) { // he stands where he is and drains
          s.v = 0; s.f = R.turn(s.f, turnTo(s, L.bear), Math.min(1, (g.dt || 0) * 6)); if (u.drain) { if (t >= u.drain.next) { u.drain.next += 3; g.bear.k -= 1500 / BEAR; } continue; } if (u.cast) { if (t >= u.cast.to) { u.drain = { u: u.i, s: u.cast.from, t, to: 1e9, next: t + 3 }; L.drains.push(u.drain); act(u, { act: 'channel', t: u.cast.from, to: 1e9 }); u.cast = null; } } else if (t > Math.max(u.from + 1, u.next - 1)) u.cast = { from: t, to: t + 1.5 }; continue; }
        if (u.name === CLAW) { claw(u, t, l, lost); continue; }
        if (lost(u) || role(u.who) !== 'tank' && T.length && t > u.since + (u.who === me ? 7 : 4.5) && spare() !== undefined) { u.who = spare() ?? any(l.filter(seen).length ? l.filter(seen) : l); u.since = t; }
        const a = u.i * 2.4, p = pos(u.who), d = walk(u, { x: p.x + Math.cos(a) * 2.2, z: p.z + Math.sin(a) * 2.2 }, 6, .8); if (d < 3.5 && t >= u.next) { u.next = t + (u.name === GUARD ? 2 : 2.2); act(u, { act: 'swing', t }); blow(u, u.who, u.name === GUARD ? 675 : 925); }
      }
    }
    // The Druid of the Claw runs after one raider. Whoever it is keeps away from it: a wide ring round the middle
    function claw(u, t, l, lost) {
      const mad = t >= u.rage && t < u.rage + 10; if (mad && !u.mad) { u.mad = 1; L.mad.push({ who: -1 - u.i, from: t, to: t + 10 }); act(u, { act: 'roar', t: t + .3 }); tell({ u: u.i, word: 'Berserk', name: '' }); const can = l.filter((i) => i !== me && /Rogue|Warrior|Paladin|Druid/.test(raid[i].cls) && dist(pos(i), u.spot) < 15); if (can.length && luck() < (g.flawless ? .75 : .4)) { u.stun = t + .8 + 3.2; u.dazed++; tell({ u: u.i, word: 'Stunned', name: 'Stun' }); } }
      if (lost(u)) { const s = soft().filter(seen); u.who = s.length ? nearest(s, u.spot) : any(l); if (u.who === me) after(u); }
      const p = pos(u.who), d = walk(u, p, mad ? 6.3 : 5.6, 2.8); if (d < 4.4 && t >= u.next) { u.next = t + 2.2; act(u, { act: 'clawR', t }); if (mad) { if (u.who === me) g.tank ? g.tank.hit(u.i, 42976, 'Berserk') : wound(42976 * soak(), 'Berserk', true); else if (!g.flawless || g.H) slay(u.who, 'Berserk'); } else blow(u, u.who, 2600); } else if (d >= 4.4) u.next = Math.max(u.next, t + .45);
      if (u.who !== me && g.mates[u.who].root < t) { const m = g.mates[u.who], c = MID, a = turnTo(c, m); if (d < 15) { const at = (k) => ({ x: c.x + Math.cos(a + k) * 21, z: c.z - Math.sin(a + k) * 21 }); if (!u.ring) u.ring = dist(at(.5), u.spot) > dist(at(-.5), u.spot) ? 1 : -1; const q = at(u.ring * .5), [x, z] = keep(q.x, q.z, 2); m.lure = { q: { x, z }, to: t + .3 }; } }
    }
    const stop = (u) => { if (u.cast) u.cast = null; if (u.drain) { u.drain.to = g.t; u.drain = null; u.acts = u.acts.filter((a) => a.act !== 'channel'); } u.next = Math.max(u.next, g.t + 1); };
    function fell(u) { if (u.drain) { u.drain.to = g.t; u.drain = null; } u.cast = null; u.acts = u.acts.filter((a) => a.act !== 'channel'); for (const q of L.mad) if (q.who === -1 - u.i) q.to = Math.min(q.to, g.t); }

    // ---- what the player does about it ----
    // Stuns and kicks work on those who come in waves, each stun half as long as the one before, never on the three great ones
    function daze(u, name, points) { if (!u || !u.live || !g.up(u)) return false; const kick = KICKS.test(name), len = STUNS[name] ? STUNS[name](points || 0) * [1, .5, .25, 0][Math.min(3, u.dazed)] : 0; if (!STUNS[name] && !kick) return false; if (kick && u.cast || kick && u.drain) { stop(u); u.next = g.t + 5; } if (len) { u.dazed++; u.stun = Math.max(u.stun, g.t + len); stop(u); } tell({ u: u.i, word: len ? 'Stunned' : kick ? 'Interrupted' : 'Immune', name, mine: true }); return true; }
    g.hears.push((kind, o) => {
      if (kind === 'press') { const a = G.ABILITIES[o.name] || {}; if (!a.immune && o.u >= 0 && (STUNS[o.name] || KICKS.test(o.name))) daze(units[o.u], o.name, o.points); for (const [what, of] of CURES) if (of.test(o.name)) { const i = o.on ?? g.P.friend ?? me; for (const q of L.sick) if (q.who === i && q.to > g.t && q.o.kind === what) { q.ends = 0; cured(q); } } }
      // his thorns, for who hits him with a weapon all the same
      if (kind === 'hit' && o.u === 0 && g.part === 1 && !o.tick && !o.extra && /melee|tank/.test(G.spec.role) && g.t > 0) wound(63 + luck() * 38, 'Thorns Aura');
      if (kind === 'met' && o.u >= 0 && o.u < 3 && o.name === 'Melee') act(units[o.u], { act: luck() < .5 ? 'swing' : o.u ? 'swing2' : 'sweep', t: g.t });
    });

    // ---- where everybody stands ----
    const focus = () => (g.part > 1 ? elder : !g.felled[2] ? syla : !g.felled[1] ? aela : elder), at = (u) => (u.i ? u.spot : g.boss);
    const place = (i) => { // the place they want
      const u = focus(), p = at(u), r = role(i), same = roots.filter((k) => k !== me && role(k) === r), n = same.indexOf(i), T = raid.map((_, k) => k).filter((k) => role(k) === 'tank' && (k !== me || g.tank));
      if (r === 'tank') { const k = T.indexOf(i); if (g.part > 1) return g.tank || k ? { x: POST.x + 13, z: POST.z + 11 } : POST; const w = !g.tank && T.length > 1 && k === 1 || g.tank ? 1 : 2; if (k > 1 || g.felled[w]) return g.felled[1] && g.felled[2] ? { x: 2, z: k * 6 - 3 } : { x: -2, z: w > 1 ? -14 : 8 }; return { x: SPOT[w].x - 3, z: SPOT[w].z + (w > 1 ? 4 : -4) }; }
      const h = holder(u), front = g.part === 1 && u === elder || h < 0 || h === i ? turnTo(p, L.bear) : turnTo(p, pos(h));
      if (r === 'melee') { const a = front + PI + (n - (same.length - 1) / 2) * .5, d = g.part === 1 && u === elder ? 12 : u.i ? 3.8 : 5.4; return { x: p.x + Math.cos(a) * d, z: p.z - Math.sin(a) * d }; }
      const all = roots.filter((k) => k !== me && /ranged|healer/.test(role(k))), m = all.indexOf(i), a = (u.i ? turnTo(p, MID) : 0) + (m - (all.length - 1) / 2) * Math.min(.36, 2.6 / all.length), d = (u.i ? 18 : 20) + (m % 3) * 4.5; return { x: p.x + Math.cos(a) * d, z: p.z - Math.sin(a) * d };
    };
    function settle(dt) { for (const i of roots) { if (i === me) continue; const s = seat[i], q = place(i), d = dist(s, q); if (d > (s.go ? .3 : 1.6)) { s.go = true; const k = Math.min(1, 7 * dt / d); s.x += (q.x - s.x) * k; s.z += (q.z - s.z) * k; } else s.go = false; const e = role(i) === 'tank' && g.part === 1 ? (g.tank ? aela : roots.filter((k) => role(k) === 'tank').indexOf(i) === 1 ? aela : syla) : focus(); s.f = turnTo(s, at(e)); } }
    const where = (t, p) => {
      if (g.part === 1) { const o = g.old; return Object.assign(p, { x: o.x, z: o.z, f: o.f, v: 0, d: o.d, h: 1, seen: 1 }); } if (g.tank) return Object.assign(p, { seen: 1 });
      const o = g.old, dt = g.dt || 0, h = holder(elder); o.v = 0; if (h >= 0 && !frozen(t) && !g.spell && g.over !== 'won') { const q = pos(h), d = dist(q, o); if (d > 5.5) { const k = Math.min(1, 6.5 * dt / d); [o.x, o.z] = keep(o.x + (q.x - o.x) * k, o.z + (q.z - o.z) * k, 2); o.v = 6.5; o.d += 6.5 * dt; } o.f = R.turn(o.f, turnTo(o, q), Math.min(1, dt * 5)); } return Object.assign(p, { x: o.x, z: o.z, f: o.f, v: o.v, d: o.d, h: 1, seen: 1 });
    };

    function tick(t) {
      if (t < 0) return; settle(g.dt || 0); hunt(t); mend(t); if (g.over) return; fight(t); storm(t); sick(t); waves(t); creeps(t);
      drop(L.glaives, (q) => t > q.end + 1); drop(L.beams, (q) => t > q.to + 1); drop(L.storms, (q) => t > q.to + 1); for (const l of [L.caught, L.moons, L.sick, L.mad, L.fairy]) drop(l, (q) => t > q.to + 1); drop(L.frost, (q) => t > q.to + 2); drop(L.moon, (q) => t > q.t + 2); drop(L.drains, (q) => t > q.to + 1);
    }

    // ---- whom the raid hits ----
    function aims(i, _, t) {
      if (L.caught.some((q) => q.who === i && t < q.to)) return -1; const r = role(i), me1 = pos(i), fit = (u, far) => dist(me1, at(u)) < (far || (r === 'melee' || r === 'tank' ? size(u) + 3 : 48)), close = (l) => l.filter((u) => fit(u)).sort((a, b) => dist(a.spot, me1) - dist(b.spot, me1))[0];
      if (r === 'healer') return fit(focus()) && !(g.part === 1 && focus() === elder) ? focus().i : -1;
      if (r === 'tank') { const mine = up(adds).filter((u) => u.who === i), own = g.part > 1 ? elder : girls.find((u) => !g.felled[u.i] && holder(u) === i && !raging(u, t)); if (own && fit(own) && (!mine.length || holder(own) === i)) return own.i; const u = close(mine); return u ? u.i : -1; }
      const c = up(claws).filter((u) => t > u.from + 2)[0], ready = (l) => up(l).filter((u) => t > u.from + 2.5); if (c && i % 4 !== 3 && fit(c)) return c.i;
      const far = r === 'ranged', d = ready(talons); if (d.length && (g.part === 1 ? far : i % 2)) { const u = far ? d[i % d.length] : close(d); if (u && fit(u, far && 75)) return u.i; }
      const f = focus(), idle = f === elder && g.part === 1; if (i % 3 === 0 || idle) { const u = close(ready(guards)); if (u) return u.i; } if (idle) { const u = close(up(adds)); return u ? u.i : -1; }
      if (fit(f)) return f.i; const o = close(up([...adds, ...girls.filter((u) => !g.felled[u.i])])); return o ? o.i : -1;
    }
    function next(was) { const P = g.P, l = up([...adds, ...girls]).filter((u) => !(u.name === TALON && g.part === 1 && dist(P, u.spot) > 34)).sort((a, b) => dist(a.spot, P) - dist(b.spot, P)); return g.part > 1 ? 0 : l.length ? l[0].i : was ? was.i ?? 0 : 0; }

    // The shore: land to the west, shallow water with two islands to the east, and the bear himself
    function keep(x, z, m) { const b = L.bear, d = Math.hypot(x - b.x, z - b.z), w = 7 + Math.min(m, 1); if (d < w) { x = b.x + (x - b.x) * w / (d || 1); z = b.z + (z - b.z) * w / (d || 1); } return [cl(x, -62 + m, 46 - m), cl(z, -66 + m, 62 - m)]; }
    const size = (u) => (!u.i ? 8 : u.i < 3 ? 6 : u.name === CLAW ? 6 : 5);
    const dangers = (t) => { const l = []; for (const q of L.rages) if (t > q.s + .7 && t < q.to) l.push({ q: units[q.u].spot, r: RAGE + 1.6, bad: q.bad || [], anyhow: true, slip: false }); for (const q of L.beams) if (t > q.s + .6 && t < q.to) l.push({ q, r: q.r + 1.2, bad: [], anyhow: true }); for (const q of L.storms) if (t < q.to) l.push({ q: eye(q, t + .25), r: TWIST + 3, bad: [], anyhow: true, slip: { key: q } }); return l; };
    return { reset, where, tick, aims, fell, dangers, keep, size, next, stun: daze, seat: (i) => seat[i], home: (u) => (u ? units[u].spot : g.boss), mine: (u) => u.i === 1 || u.i === 2, led: () => g.part > 1, holds: (u, t) => (u.i ? busy(u, t) : g.part < 2 || frozen(t)), resting: () => true, grab: (u) => { if (u.live) { u.who = me; u.since = g.t; } },
      away: () => false, up: (u) => (u.i === 1 || u.i === 2) && !g.felled[u.i], minor: () => false, drag: () => null, takes: (u) => (u === 0 && g.part < 2 ? .01 : 1) * (g.weak > g.t ? .75 : 1), beaten: () => g.part > 1 && g.dealt[0] >= plan.pool[0], lit: () => new Set([...up(claws).map((u) => u.who), ...L.caught.filter((q) => g.t < q.to).map((q) => q.who)]),
      pace: () => (g.P.ills.Wither ? .7 : 1) * (L.out(g.P.x, g.P.z) > 3 ? .7 : 1), hang: (i) => { if (i === me) return null; const q = L.caught.find((c) => c.who === i && g.t < c.to); return q ? { y: 3.6 * Math.min(1, (g.t - q.from) / .4, (q.to - g.t) / .4) } : null; },
      edge: (x, z) => (x > 40 ? [1, 0] : x < -56 ? [-1, 0] : z < -60 ? [0, -1] : z > 56 ? [0, 1] : null), ill: (i, t) => (i === me || g.H ? [] : [...L.sick.filter((q) => q.who === i && t < q.to).map((q) => q.o.art), ...L.moons.filter((q) => q.who === i && t < q.to).map(() => 9835)]),
      won: () => { for (const l of [L.storms, L.caught, L.frost, L.moons, L.sick, L.mad, L.fairy, L.beams]) for (const q of l) q.to = Math.min(q.to, g.t); g.spell = null; for (const u of up(adds)) fell(u); if (g.P.held) g.P.held = null; bear.acts.push({ act: 'roar', t: g.t + .8 }); },
      casts: () => [...L.rages.filter((q) => g.t < q.t).map((q) => ({ unit: q.u, name: 'Lunar Rage', from: q.s, to: q.t })), ...L.beams.filter((q) => g.t < q.t).map((q) => ({ unit: q.u, name: 'Lucent Beam', from: q.s, to: q.t })), ...up(talons).filter((u) => u.cast).map((u) => ({ unit: u.i, name: 'Debilitate', from: u.cast.from, to: u.cast.to })), ...up(talons).filter((u) => u.drain).map((u) => ({ unit: u.i, name: 'Debilitate', from: u.drain.t, to: u.drain.t + 999, channel: true })), ...(g.spell ? [{ name: g.spell.name, from: g.spell.from, to: g.spell.to }] : [])] };
  },

  // Nearly all of it is drawn by the replay's own fight.js. Here are the splinters it asks for, Ala'ro's health, and the way the tornado will take.
  view(g, { scene, marks, glow }) {
    const T = THREE, F = REPLAY.fight, L = parts(), { ease, hash, cl } = REPLAY, m4 = new T.Matrix4(), q4 = new T.Quaternion(), e3 = new T.Euler(), v3 = new T.Vector3(), s3 = new T.Vector3(), tone = new T.Color();
    // In a replay whatever is between the camera and the middle sinks away. Here it stands.
    { const f = scene.onBeforeRender, spot = { position: new T.Vector3() }; if (Object.hasOwn(scene, 'onBeforeRender')) scene.onBeforeRender = (gl, sc, cam, ...rest) => { spot.matrixWorldInverse = cam.matrixWorldInverse; f.call(scene, gl, sc, spot, ...rest); }; }
    const lot = (geo, n, o) => { const m = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: .6, ...o }), n); m.castShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; }, tall = lot(new T.ConeGeometry(.5, 1, 5).translate(0, .5, 0), 40), bits = lot(new T.OctahedronGeometry(1, 0), 120); let spikes = 0, chips = 0;
    const spike = (x, z, rx, rz, w, h, col) => { if (spikes >= 40) return; tall.setColorAt(spikes, tone.set(col || '#6f8f3a')); tall.setMatrixAt(spikes++, m4.compose(v3.set(x, -.1, z), q4.setFromEuler(e3.set(rx, 0, rz)), s3.set(w, h, w))); }, chunk = (x, y, z, s, r, col) => { if (chips >= 120 || s <= 0) return; bits.setColorAt(chips, tone.set(col || '#a4e4ff')); bits.setMatrixAt(chips++, m4.compose(v3.set(x, y, z), q4.setFromEuler(e3.set(r, r * 1.7, 0)), s3.setScalar(s))); };
    const drawn = F.effects.own || F.effects; F.effects = Object.assign((t, ctx, kit) => drawn(t, ctx, { ...kit, spike, chunk }), { own: drawn });
    // His health: on top of the screen, or for a healer beside the raid's frames, where he can be pointed at and clicked like a raider
    const old = document.getElementById('bear'), box = document.createElement('div'), can = g.mender, GUEST = -2; if (old) old.remove(); box.id = 'bear'; box.innerHTML = '<i></i><b></b><u></u>'; document.getElementById('hud').before(box); const [fill, name, left] = box.children; name.textContent = "Ala'ro";
    box.style.cssText = `position:absolute;left:50%;top:13%;width:${can ? 170 : 260}px;height:${can ? 50 : 26}px;transform:translateX(-50%);overflow:hidden;border:2px solid #04070d;border-radius:5px;background:#0b1020d9;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 10px;font:700 17px Philosopher,Georgia,serif;visibility:hidden;${can ? 'cursor:pointer;z-index:5' : 'pointer-events:none'}`; fill.style.cssText = 'position:absolute;inset:0;transform-origin:left;background:linear-gradient(#6fe07a,#2f9a45)'; for (const e of [name, left]) e.style.cssText = 'position:relative;text-decoration:none;-webkit-text-stroke:3px #04070d;paint-order:stroke fill';
    if (can) { box.addEventListener('pointerenter', () => { g.hovered = GUEST; }); box.addEventListener('pointerleave', () => { if (g.hovered === GUEST) g.hovered = undefined; }); box.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); g.P.friend = g.P.friend === GUEST ? undefined : GUEST; }); }
    let was = '', put = -9; const say = (e, s) => { if (e.textContent !== s) e.textContent = s; };
    function bar(t) {
      const on = !g.over && !g.P.dead && g.part === 1 ? 'visible' : 'hidden'; if (on !== was) { box.style.visibility = was = on; if (on === 'hidden') { if (g.hovered === GUEST) g.hovered = undefined; if (g.P.friend === GUEST) g.P.friend = undefined; } } if (on === 'hidden') return; const k = g.bear.k, wait = k >= HELD - .001 && !(g.felled[1] && g.felled[2]), n = L.drains.filter((q) => q.u && t < q.to).length;
      fill.style.transform = `scaleX(${k})`; say(left, wait && !can ? 'Kill the Huntresses' : `${Math.floor(k * 100)}%`); say(name, n && !can ? `Ala'ro, drained by ${n}` : "Ala'ro"); box.style.borderColor = g.P.friend === GUEST || g.hovered === GUEST ? '#6aff8a' : n ? '#b45cff' : '#04070d';
      if (can && Math.abs(g.now - put) > 1) { put = g.now; const r = document.getElementById('raid').getBoundingClientRect(), h = document.getElementById('hud').getBoundingClientRect(); if (r.height) { box.style.top = r.top - h.top + 2 + 'px'; box.style.left = Math.max(88, r.left - h.left - 94) + 'px'; } }
    }
    function draw(t, ctx) {
      if (can) ctx.p[GUEST] = g.mates[GUEST]; bar(t); const b = ctx.u[0], q = g.spell && g.spell.name === 'Cyclone' ? g.spell : null; if (q) { const k = ease((t - q.from) / .5), fx = Math.cos(b.f), fz = -Math.sin(b.f); for (let i = 0; i < 5; i++) marks.hint(b.x + fx * (4 + i * 5.4), b.z + fz * (4 + i * 5.4), TWIST, 1, '#b9f0d8', .55 * k, .16); }
      for (const u of F.units) if (u.name === CLAW && u.who === g.me && g.up(u)) for (let i = 0; i < 10; i++) { const w = (i / 10 + t * .6) % 1; glow.put(u.spot.x + (g.P.x - u.spot.x) * w, .4, u.spot.z + (g.P.z - u.spot.z) * w, .9, '#ff5a3a', .7 * Math.sin(w * PI)); }
      for (const [m, n] of [[tall, spikes], [bits, chips]]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } spikes = chips = 0;
    }
    return { draw, reach: (look, c, s, d) => { const h = Math.cos(look.pitch); for (let k = 1; k <= 12; k++) { const w = d * k / 12, x = look.x - c * h * w, z = look.z - s * h * w; if (Math.hypot(x - L.bear.x, z - L.bear.z) < 7.5 || g.part === 1 && Math.hypot(x - g.boss.x, z - g.boss.z) < 3.4) return Math.max(2.5, d * (k - 1) / 12); } return d; } };
  },
};
G.twin('alaro', { steady: true, health: (P) => 1.45 * P.hits.reduce((n, h) => n + (h[0] <= P.len ? h[2] : 0), 0) }); // the last for how long it can take
})(globalThis.GAME = globalThis.GAME || {});
