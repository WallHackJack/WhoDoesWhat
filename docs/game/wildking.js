// The Wild King: everything only he does (what a boss's file has to have is said in sonya.js). He doesn't go through the fight on the log's clock: his health says when the big changes come, and his shapes follow a clock of their own.
// The teammates are where the log has them in the same part of the fight (`seat`), and hit what is there to be hit (`aims`). What his spells look like is drawn by the replay's fight.js, whose lists (`parts`) are filled here as things happen.
// Out of one kill (Dec 29, 20 raiders, 4:12), before a raider's resistances:
//   2,389,121 health. 85%: Dreamfall, about 120 to everybody every 2 seconds from then on. 65%: Convoke the Spirits. 45%: the shape he is in drops, 6 seconds later he casts Wild Form for 15, and then he has all his shapes at once until he falls.
//   He is an elf for 21 seconds, then 3 for a cast and 30 in a shape, then an elf for 3 to 12 seconds, and so on. As an elf he only casts Cosmic Wrath at the tank, 2 seconds each, 5,300 (guides say 3,700 to 4,200, and so does the game). In a shape he bites every 2.4 seconds, about 1,100 through armor.
//   Spider: Malignancy on a quarter of the raid, 1,100 at once and every 3 seconds for 30 until somebody cures the poison. Silken Tomb on as many, 10,694 health, 515 every 1.5 seconds to who is inside.
//   Raven: Dire Laceration on the tank, 7,257 before armor, a bleed for 30 seconds and half of all healing; the other tank takes him. Dreadful Screech: a quarter of the raid runs in fear for 10 seconds or until it is dispelled.
//   Lizard: Chain Lightning on the tank, 3,300, and from there to whoever is within about 5 yards of the last one, a third more each time. Savage Slam: he charges somebody, 3 seconds of casting where he stands then, 3,349 to all within 15 yards and 4 seconds stunned.
//   Wild: all of it but tombs and slams, and Assimilation: pools of 10 yards under people for 20 seconds, 1,718 every 2 seconds, which heals him.
//   Wild Spirits: one every 8 seconds from a rune at the edge, 14,241 health, 2 yards a second. 3 seconds after it is there it picks somebody and walks to them; about 9 yards from them it goes off, 3,436 to all within 11.
// From guides: the shapes come in any order, never the same twice in a row.
// Guesses: how many people a spell takes in a raid of another size (as many for each raider) and how much health an add has there, that the pools first come right with Wild Form, how much they heal him, whom he goes for without a tank, and all places in the practice pull.
// Before the big nerf of Dec 16 (`wild-king-first`): no log of ours has that, so all of it is inferred from Blizzard's notes by undoing each cut. Health 3,981,868, blows 43% more, Dire Laceration 54% more and its bleed two thirds, tombs 15,277 health, Malignancy a quarter more, spirits 18,988 health and twice the damage, Dreamfall two and a half times as hard.
// Our pick: the two small cuts of Dec 15 (spirits another quarter, Dreamfall 15%) are left in. With those undone too, practice raids of ten were dead with a third of him left, every time.
(function (G) {
'use strict';
const PI = Math.PI, TAU = PI * 2, ENC = 3349, CX = .5, CZ = 9, RIM = 54, YOU = .33; // YOU: how often he picks the player, whatever the log says: a choice of the game
const WRATH = 'Cosmic Wrath', MALIG = 'Malignancy', TOMB = 'Silken Tomb', RAKE = 'Dire Laceration', CRY = 'Dreadful Screech', BOLT = 'Chain Lightning', SLAM = 'Savage Slam', FALL = 'Dreamfall', POOL = 'Assimilation', BANG = 'Detonate', CALL = 'Convoke the Spirits';
const ART = { [WRATH]: 12042, [FALL]: 1269185, [MALIG]: 1269624, [TOMB]: 1292098, [RAKE]: 1263086, [CRY]: 1269585, [BOLT]: 10605, [SLAM]: 5116, [BANG]: 10202, [POOL]: 1269532, Fixate: 1327369 };
const NAMES = { spider: 'Spider Form', raven: 'Dread Raven Form', lizard: 'Thunder Lizard Form', wild: 'Wild Form' }, KINDS = Object.keys(NAMES);
// What comes when in a shape, counted from when he has it. Wild: first, and then every so many seconds. A slam's time is when he sets off.
const DUE = { spider: [[MALIG, 11.6], [TOMB, 17.7], [MALIG, 22.5]], raven: [[RAKE, 10.3], [CRY, 15.1]], lizard: [[BOLT, 7.9], [SLAM, 9.1], [BOLT, 16.4], [SLAM, 16.8], [BOLT, 24.2], [SLAM, 24.8]], wild: [[CRY, .75, 0], [MALIG, 1.2, 21.8], [POOL, 1.6, 33], [RAKE, 2.6, 19.4], [BOLT, 11.7, 12.2]] };
const NOW = { fall: 1, rake: 1, torn: 1, tomb: 1, malig: 1, ghost: 1, bang: 1, bite: 1 }, FIRST = { fall: 1 / .4, rake: 1 / .65, torn: 1 / .6, tomb: 1 / .7, malig: 1.25, ghost: 1 / .75, bang: 2, bite: 1 / .7 }, nums = () => (G.boss && G.boss.early ? FIRST : NOW);
const LONG = 30, CAST = 3, WILDCAST = 15, LULL = 6, GAPS = [20.6, 3.4, 11.8], AT = { dream: .85, convoke: .65, wild: .45 }, EVERY = 2.43;
const SLAMMED = 15, BURST = 11, NEARBY = 9, HOP = 5, WIDE = 10, STAY = 20, CHARGE = 1.5;
// Where the spirits rise, from the log: degrees round the middle of the platform
const RUNES = [-140, -106, -66, -34, -16, 38, 62, 77, 107, 130, 157, 176].map((a) => ({ x: CX + Math.cos(a * PI / 180) * 44, z: CZ + Math.sin(a * PI / 180) * 44 }));
const parts = () => REPLAY.fight.parts, size = (n) => Math.max(.4, Math.min(1, n / 20));

(G.BOSSES = G.BOSSES || {})['wild-king'] = {
  tank: { blows: { 'The Wild King': { every: 2.4, n: 3200 } }, heal: 1.9, magic: /^(Cosmic Wrath|Chain Lightning|Malignancy|Dreamfall|Detonate|Assimilation|Silken Tomb)$/ },
  enc: ENC, id: 'wild-king', name: 'The Wild King', raid: 'Hyjal Summit', files: [], reach: 7.7, start: 8, dist: 20, from: { [BANG]: 'Wild Spirit' },
  colors: { [WRATH]: '#8fc8ff', [SLAM]: '#ff9a3a', 'Spider Form': '#8fd83a', 'Dread Raven Form': '#8f6ae8', 'Thunder Lizard Form': '#4fb8e8', 'Wild Form': '#e0404a' }, art: ART,
  live: /^(Melee|Cosmic Wrath|Dreamfall|Malignancy|Dire Laceration|Chain Lightning|Savage Slam|Detonate|Assimilation|Silken Tomb|Dreadful Screech)$/, sure: /^(Melee|Cosmic Wrath|Dreamfall|Malignancy|Dire Laceration|Chain Lightning|Silken Tomb|Dreadful Screech)$/,
  ground: () => 0,

  // A pull nobody ever did, for a browser without one.
  practice() {
    const { c, room } = WDW.REPLAYS[ENC], LEN = 250, R = REPLAY, put = (x, z) => [c[0] + x, c[1] - z], S = ['Melee'], spell = (n) => { let i = S.indexOf(n); if (i < 0) i = S.push(n) - 1; return i; }, HX = -4, HZ = 8, F = 2.5;
    const raid = G.crew((i, role) => { // the tanks in front of him, melee behind him, the rest in a wide half circle
      const a = role === 'tank' ? F + (i - .5) * 1.1 : role === 'melee' ? F + PI + (i - 3) * .9 : F + PI + (i - 7) * .62, r = role === 'tank' ? 5.5 : role === 'melee' ? 6 : 24 + (i % 2) * 5, home = [HX + Math.cos(a) * r, HZ - Math.sin(a) * r], o = [];
      for (let t = -1; t <= LEN; t += .5) { const k = R.cl((t + 1) / 2.5), w = r + 12 * (1 - k); o.push([t, ...put(HX + Math.cos(a) * w, HZ - Math.sin(a) * w), Math.atan2(-(HZ - home[1]), HX - home[0]), 1]); } return o; });
    const main = { Mage: 'Arcane Blast', Warlock: 'Shadow Bolt', Hunter: 'Auto Shot', Priest: 'Smite' }, hits = [], hurt = [], row = (t, i, n, name) => hurt.push([t, i, n, spell(name), 0, 0]);
    G.CREW.forEach(([cls, , role, dps], i) => { const step = role === 'melee' ? .9 : role === 'tank' ? 1.5 : 1.9, each = (dps || 330) * step; for (let t = .6 + i * .13; t < LEN; t += step * (.9 + R.hash(t + i) * .2)) hits.push([t, i, Math.round(each * (.7 + R.hash(t * 3 + i) * .6)), 1, 0, 0, spell(main[cls] || 'Melee'), 0]); });
    // what he does to ten raiders, spread evenly: only for how much the healers have to be able to heal
    const elf = (t) => t < 120 && t % 42 < 15; for (let t = 1.5; t < LEN; t += 2.4) row(t, 0, elf(t) ? 3700 : 1100, elf(t) ? WRATH : 'Melee'); for (let t = 40; t < LEN; t += 2) raid.forEach((_, i) => row(t, i, 120, FALL)); for (let t = 30, k = 0; t < LEN; t += 12, k++) for (let j = 0; j < 3; j++) for (let s = 0; s < 2; s++) row(t + s * 3, 2 + (k * 3 + j) % 8, 1000, MALIG); hurt.sort((a, b) => a[0] - b[0]);
    return { id: 'wild-king', name: 'The Wild King', where: '', kill: true, len: LEN, c, room, units: [{ name: 'The Wild King', max: 1.3e6, from: 0, to: LEN, died: true, at: [[-1, ...put(HX, HZ), F, 1], [LEN, ...put(HX, HZ), F, 1]] }], raid, spells: S, hits, heals: [], hurt, casts: [], summons: [], chase: [], press: [], power: [], auras: [] };
  },

  lap: (P, end) => ({ from: Math.max(5, end - 40), gap: 0 }), // only for whom the others hit; where they stand is up to `seat`
  prepare({ P, D, plan, LEN, MORE, again }) {
    // The parts of the log's fight: him as an elf, each of his shapes, and the end
    const end = LEN - 1, on = (n) => P.casts.filter((c) => c[2] === n && c[1] === 'done').map((c) => c[0]), all = KINDS.flatMap((k) => on(NAMES[k]).map((t) => ({ k, a: t, b: Math.min(end, k === 'wild' ? end : (P.auras.find((a) => a[1] === NAMES[k] && a[0] < 0 && Math.abs(a[2] - t) < 2) || { 3: t + LONG })[3]) }))).filter((q) => q.b - q.a > 3).sort((a, b) => a.a - b.a);
    const elf = []; let a = 1; for (const q of all) { elf.push({ a, b: Math.max(a + 1, q.a) }); a = q.b; } if (!elf.length || !all.some((q) => q.k === 'wild')) elf.push({ a, b: Math.max(a + 1, end) }); plan.parts = { elf, forms: all }; plan.order = all.filter((q) => q.k !== 'wild').map((q) => q.k);
    const own = (re) => P.units.map((u, i) => (i && re.test(u.name) ? i : 0)).filter(Boolean), webs = own(/Silken Tomb/), stags = own(/Wild Spirit/), n = Math.max(5, P.raid.length), k = size(n); plan.many = Math.max(2, Math.floor(n / 4)); plan.pools = Math.max(2, Math.round(n / 7));
    if (!stags.length) plan.pool[0] *= .86; // nobody hit a spirit in it, so that was all on him
    D.units = [{ ...P.units[0], name: 'The Wild King' /* the log calls him by his elf's name */, to: LEN + MORE, died: false, at: again(P.units[0].at, true) }, ...Array.from({ length: plan.many }, () => ({ name: TOMB, npc: 256746, max: Math.round(10694 * nums().tomb * k), live: true })), ...Array.from({ length: 6 }, () => ({ name: 'Wild Spirit', npc: 256654, max: Math.round(14241 * nums().ghost * k), live: true }))];
    { const N = nums(); G.sorer(plan, P, { Melee: N.bite, [FALL]: N.fall, [MALIG]: N.malig, [RAKE]: N.rake, [BANG]: N.bang }); }
    plan.hits = plan.hits.map((h) => { const q = h.slice(); q[7] = webs.includes(h[7]) ? 1 : stags.includes(h[7]) ? 1 + plan.many : 0; return q; }); D.auras = []; D.runes = RUNES;
    return /^(Spider Form|Dread Raven Form|Thunder Lizard Form|Wild Form|Cosmic Wrath|Dreamfall|Malignancy|Dire Laceration|Dreadful Screech|Chain Lightning|Savage Slam|Detonate|Assimilation|Silken Tomb|Fixate|Convoke the Spirits)$/;
  },

  sim(g, { wound, wrong, living, pos, tell, any }) {
    const R = REPLAY, N = nums(), { F, plan, me } = g, { units, raid } = F, L = parts(), boss = units[0], webs = units.filter((u) => u.npc === 256746), stags = units.filter((u) => u.npc === 256654), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z), soak = () => .78 + Math.random() * .22, NEVER = 1e9, role = (i) => raid[i].role, dps = (i) => /melee|ranged/.test(role(i)), dead = (i) => (i === me ? !!g.P.dead : !!g.mates[i].dead), rnd = (a, b) => a + Math.random() * (b - a);
    const mixed = (l) => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const k = Math.random() * (i + 1) | 0; [o[i], o[k]] = [o[k], o[i]]; } return o; }, LISTS = ['FORMS', 'wrath', 'malign', 'sick', 'rakes', 'torn', 'screams', 'scared', 'chains', 'slams', 'stunned', 'webs', 'hunts', 'bangs', 'ticks', 'pools', 'drains'];
    const CURES = /Druid|Paladin|Shaman/, FREES = /Priest|Paladin/, main = raid.map((_, i) => i).filter((i) => role(i) === 'tank').sort((a, b) => dist(F.at(raid[a].g, 4), F.at(boss.g, 4)) - dist(F.at(raid[b].g, 4), F.at(boss.g, 4)));
    const way = Object.fromEntries('xzfv'.split('').map((k) => [k, new Float32Array(boss.g.x.length)])), tick20 = (t) => Math.max(0, Math.min(way.x.length - 1, Math.floor((t + 1) * 20)));
    let st, K, form, due, slam, bar, seats, swing, bolt, hold, said, fallen, rune, curing, wet, owed;
    L.set({ king: (t) => { const i = tick20(t); return { x: way.x[i], z: way.z[i], f: way.f[i], v: way.v[i] }; } });
    function reset() {
      for (const k of LISTS) L[k].length = 0; for (const q of L.runes) q.ts.length = 0; L.from.fill(null); Object.assign(L.WILD, { s: NEVER, t: NEVER, e: NEVER }); L.set({ dream: NEVER, convoke: NEVER, grown: NEVER });
      boss.acts = []; const c = F.at(boss.g, 0); K = { x: c.x, z: c.z, f: c.f, d: 0, v: 0 }; for (const k in way) way[k].fill(K[k]);
      st = { k: 'elf', n: 0, s: 0 }; form = null; due = []; slam = null; bar = null; seats = raid.map(() => ({ x: 0, z: 0, k: -1 })); swing = 1.2; bolt = .6; hold = 0; said = {}; fallen = { at: NEVER }; rune = { at: NEVER, last: -1 }; curing = 0; wet = 0; owed = NEVER;
      for (const u of webs) u.who = -1; for (const u of stags) Object.assign(u, { prey: -1, hunt: null, still: 0, stuns: 0, woken: 0, called: undefined, tone: undefined }); for (const m of g.mates) m.led = 0; g.word = null; g.kinging = { get form() { return st.k; }, get bolt() { return sparks(); } };
    }
    const sparks = () => Math.min(NEVER, ...due.filter((w) => w.name === BOLT).map((w) => w.t)); // the next Chain Lightning
    const act = (name, t, to) => { const a = { act: name, t }; if (to) a.to = to; boss.acts.push(a); return a; }, both = (a, b) => (st.k === 'wild' ? b : a), word = (s, c, small) => { g.word = { s, c, at: g.t, small }; };

    // ---- whom, where ----
    // The tank he is on. After a Laceration that landed the other one takes him. Without a tank: whoever is nearest.
    const tanks = () => main.filter((i) => !dead(i)), holder = () => { if (g.tank) return g.holder(0); const l = tanks(); if (l.length) return l[hold % l.length]; const o = living().filter((i) => i !== me || !g.P.stealth); return o.length ? o.reduce((m, i) => (dist(pos(i), K) < dist(pos(m), K) ? i : m)) : -1; };
    // A real hit on anybody. Without a healer to play, teammates come through what nobody can get out of.
    const struck = (i, n, by, { big, tick, art } = {}) => { const k = n * soak(); if (i === me) return wound(k, by, big, tick); if (dead(i)) return; if (g.H) return g.H.hurt(i, k, by); const m = g.mates[i]; if (!tick) tell({ mate: i, n: Math.round(k), name: by, big }); if (role(i) !== 'tank') m.hurt = Math.max(m.hurt, Math.min(g.flawless ? .55 : g.random ? .85 : .4, m.hurt + k * (tick ? .5 : 1) / raid[i].max)); };
    const caught = (i) => (i === me ? !!g.P.held || g.P.fled > g.t : g.mates[i].root > g.t);
    // n raiders for something: never whoever he is on, no tank among the others, the player more often than their share
    const pick = (n, { free = true, room = 0 } = {}) => { const h = holder(), l = g.targets(room).filter((i) => i !== h && (role(i) !== 'tank' || i === me) && !(free && caught(i))), o = mixed(l.filter((i) => i !== me)).slice(0, n); if (l.includes(me) && !g.lucky && Math.random() < Math.max(YOU, n / raid.length) && !(g.P.spared > g.t)) o.length < n ? o.push(me) : o.splice(Math.random() * o.length | 0, 1, me); return o; };
    // The log's second in the same part of its fight. Where this one takes longer, it goes back and forth in it.
    const clock = (t) => { const q = st.k === 'elf' ? plan.parts.elf[Math.min(st.n, plan.parts.elf.length - 1)] : plan.parts.forms.find((w) => w.k === st.k) || plan.parts.elf.at(-1), len = Math.max(.5, q.b - q.a - .5), s = Math.max(t - st.s, -1), u = s < 0 ? s : s % (2 * len); return q.a + (u < len ? u : 2 * len - u); };
    const seat = (i, t) => { const p = F.at(raid[i].g, clock(t)), q = seats[i], n = st.k + st.n; if (q.k !== n) { if (q.k !== -1) { q.x = q.at.x - p.x; q.z = q.at.z - p.z; } q.k = n; } const d = Math.hypot(q.x, q.z), k = d ? Math.max(0, 1 - 7 * (g.dt || 0) / d) : 0; q.x *= k; q.z *= k; q.at = { x: p.x + q.x, z: p.z + q.z }; return { ...p, x: q.at.x, z: q.at.z }; };
    const home = (t) => F.at(boss.g, clock(t)), casting = (t) => !!bar && t < bar.to, running = (t) => !!slam && t < slam.s;
    function where(t, p) {
      const dt = g.dt || 0; if (t <= 0 && !g.tank) { Object.assign(p, { x: K.x, z: K.z }); return p; } if (g.tank && !slam) Object.assign(K, { x: p.x, z: p.z, v: p.v, d: p.d, f: st.k === 'elf' || casting(t) ? K.f : p.f });
      const h = holder(); let look = h >= 0 ? pos(h) : null, to = null, v = 8, stop = 0;
      if (slam && t < slam.t + .4) { look = slam.x === undefined ? pos(slam.who) : look; if (t < slam.s) { to = pos(slam.who); stop = 2.5; v = Math.max(20, dist(to, K) / Math.max(.15, slam.s - .3 - t)); } }
      else if (!g.tank && !casting(t)) { const o = home(t), l = tanks(); if (l.some((i) => dist(pos(i), o) < 9.5)) to = o; else if (h >= 0) { to = pos(h); stop = st.k === 'elf' ? 24 : 5; } }
      K.v = 0; if (to) { const d = dist(to, K), k = Math.min(Math.max(0, d - stop), v * dt); if (k > .001) { const [x, z] = keep(K.x + (to.x - K.x) / d * k, K.z + (to.z - K.z) / d * k, 2); K.x = x; K.z = z; K.v = k / (dt || 1); K.d += k; if (K.v > 10) look = to; } }
      if (look && dist(look, K) > .5 && !(slam && slam.x !== undefined && t < slam.t)) K.f = R.turn(K.f, Math.atan2(-(look.z - K.z), look.x - K.x), Math.min(1, dt * (slam ? 14 : 6)));
      const i = tick20(t); for (let n = i; n < Math.min(i + 4, way.x.length); n++) for (const k in way) way[k][n] = K[k]; if (g.tank && !slam) { p.f = K.f; return p; } return Object.assign(p, { x: K.x, z: K.z, f: K.f, v: K.v, d: K.d });
    }

    // ---- his shapes ----
    const life = () => 1 - g.dealt[0] / (plan.pool[0] || 1), gap = () => (st.n < GAPS.length && !g.random ? GAPS[st.n] : rnd(4, 12));
    function elf(t) { if (form) { form.e = t; form.a.to = t; form.a.w = null; form = null; } st = { k: 'elf', n: st.k === 'elf' ? st.n : st.n + 1, s: t }; st.to = t + gap(); due = []; bolt = t + .6; }
    function shift(k, t) { const len = k === 'wild' ? WILDCAST : CAST, q = k === 'wild' ? Object.assign(L.WILD, { s: t, t: t + len, e: NEVER }) : { ...L.KINDS.find((w) => w.act === k), s: t, t: t + len, e: t + len + LONG }; L.FORMS.push(q); act('shift', t, t + len); q.a = act(k, t + len, k === 'wild' ? NEVER : q.e); bar = { name: NAMES[k], from: t, to: t + len, form: q }; word(NAMES[k], q.color); }
    function shaped(q, t) { form = q; st = { k: q.act, n: st.n, s: t, to: q.e }; swing = t + 1; g.shake = { at: g.now, k: q.act === 'wild' ? 1.3 : .6 }; due = DUE[q.act].map(([name, s, again]) => ({ name, t: t + s, again })).filter((w) => w.again !== undefined || w.t < q.e - .5); if (q.act === 'wild') L.set({ grown: t }); }
    function stages(t) {
      const k = life(); if (!said.dream && k <= AT.dream && !casting(t) && !slam) { said.dream = true; fallen.at = t + 2; L.set({ dream: t }); word(FALL, '#7dffb0'); }
      if (!said.convoke && k <= AT.convoke && !casting(t) && !slam) { said.convoke = true; rune.at = t + 8; L.set({ convoke: t }); word(CALL, '#5fffa0'); }
      if (bar && t >= bar.to) { const q = bar; bar = null; if (q.form) shaped(q.form, t); else if (q.wrath) q.wrath.cast = true; }
      if (said.wild === undefined && k <= AT.wild && !casting(t) && !slam) { said.wild = false; elf(t); st.to = t + LULL; }
      if (casting(t) || slam) return;
      if (said.wild === false) { if (t >= st.to) { said.wild = true; shift('wild', t); } return; } if (st.k === 'wild') return;
      if (st.k !== 'elf') { if (t >= st.to) elf(t); return; } if (st.to === undefined) st.to = t + gap(); if (t < st.to) return;
      const l = KINDS.slice(0, 3), was = said.last, next = !g.random && plan.order[said.nth || 0] || any(l.filter((q) => q !== was)); said.nth = (said.nth || 0) + 1; said.last = next; shift(next === was ? any(l.filter((q) => q !== was)) : next, t);
    }

    // ---- what he does ----
    const DO = {
      [MALIG](t) { const o = { x: K.x, z: K.z, f: K.f }, q = { t, o, to: [] }; act(both('spSpit', 'wiSpit'), t - .1); pick(plan.many, { free: false }).forEach((i, k) => { const s = t + .3 + k * .15 + dist(pos(i), K) / 18; q.to.push({ who: i, from: s, to: NEVER }); }); L.malign.push(q); curing = Math.max(curing, t + 2.2); },
      [TOMB](t) { act('spWeb', t); L.webs.push(t); pick(plan.many).forEach((i, k) => { const u = webs.find((w) => !g.up(w) && (w.from > 1e8 || t > w.dies + 1)); if (!u) return; const p = pos(i); g.spawn(u, { x: p.x, z: p.z, f: p.f }); u.who = i; u.next = t + 1.5; u.called = i === me ? 'Your tomb' : raid[i].name; u.tone = raid[i].color; for (let n = Math.max(0, tick20(t) - 4); n < tick20(t) + 1600 && n < u.g.x.length; n++) { u.g.x[n] = p.x; u.g.z[n] = p.z; } if (i === me) { g.P.held = { to: t + 40, why: "You can't do that while webbed" }; g.P.ills[TOMB] = { from: t, to: t + 40, art: ART[TOMB], bare: true }; tell({ me: true, word: 'Webbed', name: TOMB, big: true }); } else { g.mates[i].root = t + 40; g.mates[i].led = 0; tell({ mate: i, word: 'Webbed', name: TOMB }); } }); },
      [RAKE](t) { const i = holder(); if (i < 0) return; L.rakes.push(t); act(both('rvRake', 'wiRake'), t - .1); if (g.far(0) > 14 && i === me) return; const landed = g.tank && i === me ? g.tank.hit(0, 7257 * N.rake, RAKE, { sure: true }) > 0 : true; if (!landed) return; if (!(g.tank && i === me)) struck(i, (role(i) === 'tank' ? 2500 : 5200) * N.rake, RAKE, { big: true }); if (dead(i)) return;
        const a = { who: i, from: t, to: t + 30, next: t + 2 }; L.torn.push(a); if (i === me) g.P.ills[RAKE] = { from: t, to: t + 30, art: ART[RAKE] }; else if (g.H) g.H.aura(i, RAKE, 30, { bad: 1, art: ART[RAKE] });
        const other = main.find((k) => k !== i && !dead(k)); if (other === undefined) return; if (g.tank) { g.tank.swap(0, other === me || i !== me ? me : other); if (i !== me) word('You have him', '#ffd76a', true); else { owed = t + 32; tell({ mate: other, word: 'Taunt', name: 'Taunt', big: true }); } } else { hold++; tell({ mate: other, word: 'Taunt', name: 'Taunt' }); } },
      [CRY](t) { L.screams.push(t); act(both('rvCry', 'wiCry'), t - .3); g.shake = { at: g.now, k: .8 }; const l = pick(plan.many), help = living().filter((i) => i !== me && FREES.test(raid[i].cls) && !l.includes(i)).length, mine = /holy/.test(G.spec.id) ? 2.5 : 0; mixed(l).forEach((i, k) => { const len = help ? Math.min(10, rnd(1.5, 3) + mine + k * 2.2 / help) : 10, a = { who: i, from: t, to: t + len }; if (i === me) { if (g.fear(len, CRY, ART[CRY])) { g.P.ills[CRY].magic = 1; L.scared.push(a); } return; } L.scared.push(a); a.dir = Math.random() * TAU; a.turn = t + 1; g.mates[i].root = a.to; if (g.H) g.H.aura(i, CRY, len, { magic: 1, bad: 1, art: ART[CRY] }); tell({ mate: i, word: 'Feared', name: CRY }); }); },
      [BOLT](t) { let i = holder(), n = 3300; if (i < 0) return; act(both('liBolt', 'wiBolt'), t); const q = { t, hits: [] }, had = new Set(); g.shake = { at: g.now, k: .3 };
        while (i !== undefined && q.hits.length < 5) { had.add(i); q.hits.push([t, i]); if (g.tank && i === me && !q.hits[1]) g.tank.hit(0, n, BOLT, { magic: true }); else struck(i, role(i) === 'tank' && i !== me ? n * .7 : n, BOLT, { big: true }); n = Math.min(4400, n * 1.33); const p = pos(i); i = living().filter((k) => !had.has(k) && dist(pos(k), p) < HOP).sort((a, b) => dist(pos(a), p) - dist(pos(b), p))[0]; }
        L.chains.push(q); },
      [SLAM](t) { const [who] = pick(1, { room: SLAMMED + 1 }); if (who === undefined) return; slam = { who, from: t, s: t + CHARGE, t: t + CHARGE + 3 }; if (who === me) { word('He charges you', '#ffb14a', true); tell({ me: true, word: 'Charge', name: SLAM, big: true }); } else tell({ mate: who, word: 'Charge', name: SLAM }); },
      [POOL](t) { const l = pick(plan.pools, { free: false, room: WIDE + 1 }), had = []; for (const i of l) { const p = pos(i); if (had.some((q) => dist(q, p) < 12)) continue; had.push(p); L.pools.push({ t: t + 1.2, x: p.x, z: p.z, r: WIDE }); } if (!g.P.dead && had.some((q) => dist(q, g.P) < WIDE)) g.asked(POOL, { to: t + 3.3, one: true }); word(POOL, '#8aff7a', true); },
    };
    function spells(t) {
      if (casting(t) || slam) return; const q = due.filter((w) => t >= w.t).sort((a, b) => a.t - b.t)[0]; if (!q) return; if (q.name === BOLT && st.k === 'lizard' && t > st.to) { due.length = 0; return; } DO[q.name](t); if (q.again) q.t = t + q.again * rnd(.97, 1.03); else due.splice(due.indexOf(q), 1);
    }
    // As an elf he casts at the tank, else he bites
    function blows(t) {
      const h = holder(); if (h < 0) return; const d = dist(pos(h), K);
      for (const q of L.wrath) if (q.cast && !q.hit && t >= q.land) { q.hit = true; const i = q.who; if (dead(i)) continue; if (g.tank && i === me) g.tank.hit(0, 4300, WRATH, { magic: true }); else struck(i, 4200, WRATH, { big: true }); }
      if (st.k === 'elf') { if (!casting(t) && !slam && t >= bolt && said.wild !== true && (st.to === undefined || t < st.to - .5) && d < 42 && K.v < .1) { const q = { t: t + 2, s: t, who: h, land: t + 2.3 }; L.wrath.push(q); act('cast', t + 2); bar = { name: WRATH, from: t, to: t + 2, wrath: q }; bolt = t + EVERY; } return; }
      if (casting(t) || slam || t < swing || g.tank || d > 9) return; swing = t + 2.4 * rnd(.95, 1.05); bite(t); const tank = role(h) === 'tank'; if (h === me) wound(2300 * N.bite * rnd(.9, 1.1), 'Melee', true); else if (g.H) g.H.hurt(h, (tank ? 1050 : 2400) * N.bite * rnd(.85, 1.15), 'Melee'); else if (!tank) { tell({ mate: h, n: Math.round(2400 * N.bite), name: 'Melee', big: true }); g.mates[h].hurt += 2400 * N.bite / raid[h].max; if (g.mates[h].hurt >= 1) g.mates[h].dead = { t, kept: true }; }
    }
    const bite = (t) => act({ spider: 'spStab', raven: 'rvPeck', lizard: 'liGore', wild: 'wiPeck' }[st.k] || 'strike', t);
    if (G.spec.role === 'tank') g.hears.push((k, o) => { if (k === 'met' && o.name === 'Melee' && st && st.k !== 'elf') bite(g.t); });

    // ---- what comes of it ----
    function poison(t) {
      for (const q of L.malign) for (const a of q.to) { if (a.on || t < a.from) continue; a.on = true; if (dead(a.who)) { a.to = t; continue; } const i = a.who; for (const o of L.sick) if (o.who === i && o.to > t) o.to = t; L.sick.push(a); a.to = a.from + 30; struck(i, 1100 * N.malig, MALIG, { big: true }); if (dead(i)) continue; if (i === me) { g.P.ills[MALIG] = { from: t, to: t + 30, next: t + 3, every: 3, n: 1100 * N.malig * .86, art: ART[MALIG], poison: 1 }; word('Poisoned', '#9fe83a', true); } else if (g.H) g.H.aura(i, MALIG, 30, { every: 3, bad: 1, poison: 1, art: ART[MALIG], tick: (k) => struck(k, 1100 * N.malig, MALIG, { tick: true }) }); else a.next = t + 3; }
      const ill = L.sick.filter((a) => t < a.to && !dead(a.who)); for (const a of ill) { if (a.who === me ? !g.P.ills[MALIG] : g.H && !g.on[a.who][MALIG]) { a.to = t; continue; } if (a.next && t >= a.next) { a.next += 3; struck(a.who, 1100 * N.malig, MALIG, { tick: true }); } }
      // somebody takes it off one of them every so often; slower if the player can do it too
      if (ill.length && t >= curing) { const n = living().filter((i) => i !== me && CURES.test(raid[i].cls) && !caught(i)).length; if (!n) { curing = t + 1; return; } curing = t + Math.max(.9, 3.2 / n) * (/resto/.test(G.spec.id) ? 1.8 : 1) * rnd(.85, 1.2); const a = any(ill); a.to = t; if (a.who === me) { delete g.P.ills[MALIG]; tell({ me: true, word: 'Cured', name: MALIG }); } else { if (g.H) g.H.off(a.who, MALIG); tell({ mate: a.who, word: 'Cured', name: MALIG }); } }
      if (L.malign.length > 6) L.malign.shift(); if (L.sick.length > 40) L.sick.splice(0, 20);
    }
    const free = (u, t) => { const i = u.who; u.who = -1; if (i < 0) return; if (i === me) { g.P.held = null; delete g.P.ills[TOMB]; } else if (g.mates[i].root > t) g.mates[i].root = t; };
    function tombs(t) { for (const u of webs) { if (u.who < 0) continue; if (dead(u.who)) { g.slay(u); free(u, t); continue; } if (!g.up(u)) { free(u, t); continue; } if (t >= u.next) { u.next += 1.5; struck(u.who, 515, TOMB, { tick: true }); } } }
    function fears(t) {
      const P = g.P; for (const a of L.scared) { if (t >= a.to) continue; const i = a.who; if (i === me) { if (P.fled > t && !P.ills[CRY]) P.fled = -99; if (!(P.fled > t)) a.to = t; else a.to = P.fled; continue; } const m = g.mates[i]; if (m.dead || g.H && !g.on[i][CRY]) { a.to = t; m.root = t; m.led = 0; continue; } if (t >= a.turn) { a.turn = t + rnd(.7, 1.4); a.dir += rnd(-1.2, 1.2); } const s = 5 * (g.dt || 0), [x, z] = keep(m.x + Math.cos(a.dir) * s, m.z - Math.sin(a.dir) * s, 3); if (Math.hypot(x - m.x, z - m.z) < s * .5) a.dir += 2; m.x = x; m.z = z; m.led = 5; m.d += s; m.f = R.turn(m.f, a.dir, .2); } for (const a of L.scared) if (t >= a.to && a.who !== me && !a.off) { a.off = true; g.mates[a.who].led = 0; if (g.H) g.H.off(a.who, CRY); }
      for (const a of L.torn) { if (t >= a.to) continue; if (dead(a.who)) { a.to = t; continue; } if (a.who === me && !P.ills[RAKE]) P.ills[RAKE] = { from: a.from, to: a.to, art: ART[RAKE] }; if (t >= a.next) { a.next += 2; struck(a.who, (role(a.who) === 'tank' ? 330 : 750) * N.torn, RAKE, { tick: true }); } }
    }
    // The player's wounds have closed: the other tank lets him go again
    function back(t) { if (!g.tank || owed === NEVER || t < owed) return; if (casting(t) || slam || st.k === 'elf') return; owed = NEVER; const h = g.tank.holder(0); if (h !== me && !g.P.dead && !caught(me) && role(h) === 'tank') { g.tank.swap(0, me); word('He is yours again', '#ffd76a', true); } }
    function slams(t) {
      const q = slam; if (!q) return; if (q.x === undefined) { if (t < q.s) { if (dead(q.who)) q.who = holder(); return; } q.x = K.x; q.z = K.z; q.mark = { s: t, t: t + 3, x: K.x, z: K.z }; q.t = t + 3; L.slams.push(q.mark); act('liSlam', q.t); const near = living().filter((i) => dist(pos(i), q) < SLAMMED + 1); if (near.includes(me)) { g.asked(SLAM, { to: q.t + .1, one: true }); word(SLAM, '#ffb14a', true); } q.lazy = g.flawless ? [] : near.filter((i) => i !== me && role(i) !== 'tank' && Math.random() < g.often(.14)); return; }
      if (t < q.t) return; g.shake = { at: g.now, k: 1.1 }; slam = null; swing = Math.max(swing, t + .8);
      for (const i of living()) { if (dist(pos(i), q) > SLAMMED - (i === me ? 0 : .5)) continue; L.stunned.push({ who: i, from: t, to: t + 4 }); if (i === me) { if (g.tank) g.tank.hit(0, 3349, SLAM, { sure: true }); else wound(2300 * rnd(.9, 1.1), SLAM, true); if (!g.P.dead) { g.P.held = { to: t + 4, why: "You can't do that while stunned" }; g.P.ills.Stunned = { from: t, to: t + 4, art: ART[SLAM], bare: true }; } } else { wrong(i, 2400 * soak() / raid[i].max, SLAM, true); g.mates[i].root = Math.max(g.mates[i].root, t + 4); } }
    }
    function dream(t) {
      if (t >= fallen.at) { fallen.at += 2; L.ticks.push(t); if (L.ticks.length > 9) L.ticks.shift(); for (const i of living()) struck(i, (i === me ? 137 : 110) * N.fall, FALL, { tick: true }); }
      if (t < wet) return; wet = t + .5; for (const q of L.pools) { if (t < q.t || t > q.t + STAY) continue; for (const i of living()) { const inside = dist(pos(i), q) < WIDE; q.in = q.in || {}; const a = q.in[i]; if (!inside) { if (a) { a.d.to = t; delete q.in[i]; } continue; } if (!a) { const d = { who: i, from: t, to: q.t + STAY }; L.drains.push(d); q.in[i] = { d, next: t + 2 }; continue; } if (t >= a.next) { a.next += 2; if (i === me) wound(1718 * soak(), POOL, true); else wrong(i, 1718 * soak() / raid[i].max, POOL, true); g.dealt[0] = Math.max(0, g.dealt[0] - 1718); tell({ u: 0, n: 1718, heal: true, name: POOL }); } } }
      if (L.pools.length > 9) L.pools.shift();
    }
    function spirits(t) {
      const dt = g.dt || 0; if (t >= rune.at) { rune.at += 8; const u = stags.find((w) => !g.up(w) && (w.from > 1e8 || t > w.dies + 1.8)); if (u) { let k; do k = Math.random() * RUNES.length | 0; while (k === rune.last); rune.last = k; const q = L.runes[k]; g.spawn(u, { x: q.x, z: q.z, f: Math.atan2(-(CZ - q.z), CX - q.x) }); Object.assign(u, { prey: -1, hunt: null, still: 0, stuns: 0, woken: 0 }); L.from[stags.indexOf(u)] = q; q.ts.push(t); if (q.ts.length > 4) q.ts.shift(); q.ts.sort((a, b) => b - a); for (let n = Math.max(0, tick20(t) - 40); n < Math.min(tick20(t) + 8, u.g.x.length); n++) { u.g.x[n] = q.x; u.g.z[n] = q.z; } } }
      for (const u of stags) { if (!g.up(u)) { if (u.hunt) { u.hunt.to = Math.min(u.hunt.to, t); if (u.hunt.who === me) delete g.P.ills.Fixate; u.hunt = null; } continue; } const s = u.spot; s.v = 0;
        if ((u.prey < 0 && t > u.from + 3.1) || u.prey >= 0 && dead(u.prey)) { const taken = stags.map((w) => (w !== u && g.up(w) ? w.prey : -1)), l = g.targets(BURST + 1).filter((i) => i !== holder() && !taken.includes(i) && (i === me || role(i) !== 'tank')); if (u.hunt) u.hunt.to = t; u.prey = l.includes(me) && !g.lucky && Math.random() < YOU && !g.P.spared ? me : any(l.filter((i) => i !== me).concat(l.includes(me) && l.length < 2 ? [me] : [])) ?? -1; if (u.prey < 0) continue; u.hunt = { who: u.prey, from: t, to: NEVER }; L.hunts.push(u.hunt); if (L.hunts.length > 12) L.hunts.shift();
          if (u.prey === me) { const q = u; g.P.ills.Fixate = { from: t, to: t + 60, art: ART.Fixate, bare: true }; word('A spirit is after you', '#ff8a7a', true); g.asked('Fixate', { to: t + 16, by: [BANG], one: true, ok: () => !q.blew || q.blew < t }); } else tell({ mate: u.prey, word: 'Fixate', name: 'Fixate' }); }
        if (u.prey >= 0) { const p = pos(u.prey), d = dist(s, p); s.f = R.turn(s.f, Math.atan2(-(p.z - s.z), p.x - s.x), Math.min(1, dt * 6)); if (t >= u.still) { const k = Math.min(d, 2 * dt) / (d || 1); s.x += (p.x - s.x) * k; s.z += (p.z - s.z) * k; s.v = 2; s.d += 2 * dt; } const n0 = tick20(t); for (let n = n0; n < Math.min(n0 + 6, u.g.x.length); n++) { u.g.x[n] = s.x; u.g.z[n] = s.z; }
          if (d < NEARBY) { u.blew = t; L.bangs.push({ t, u: u.i, x: s.x, z: s.z }); if (L.bangs.length > 9) L.bangs.shift(); g.shake = { at: g.now, k: .7 }; for (const i of living()) { if (dist(pos(i), s) > BURST) continue; if (i === me) wound(3436 * N.bang * soak(), BANG, true); else wrong(i, 3436 * N.bang * soak() / raid[i].max, BANG, true); } g.slay(u); } } }
    }
    function tick(t) { if (t < 0) return; stages(t); spells(t); blows(t); slams(t); back(t); poison(t); tombs(t); fears(t); dream(t); spirits(t); if (boss.acts.length > 60) boss.acts = boss.acts.filter((a) => a.t > t - 8 || a.to > t); if (L.wrath.length > 12) L.wrath.shift(); }

    // ---- what the player and the others do about it ----
    const STUNS = { 'Kidney Shot': (n) => 1 + n, Gouge: () => 4, 'Cheap Shot': () => 4, 'Concussion Blow': () => 5, 'Freezing Trap': () => 8, Bash: () => 4, Intercept: () => 3, Charge: () => 1, 'Hammer of Justice': () => 6, 'Frost Nova': () => 6, 'Entangling Roots': () => 8 };
    const stun = (u, name, points) => { if (u.npc !== 256654 || !STUNS[name] || u.stuns > 2) return false; const k = STUNS[name](points || 0) / 2 ** u.stuns++; u.still = Math.max(u.still, g.t + k); u.woken = g.t + k; tell({ u: u.i, word: 'Stunned', name, mine: true }); return true; };
    // Tombs first, everybody who does damage. Two of three ranged go for a spirit, whoever fights in melee only for one that is near.
    function aims(i, w, t) {
      if (i !== me && caught(i)) return -1; if (!dps(i)) return 0; const l = webs.filter((u) => g.up(u) && t > u.from + .8); if (l.length) return (role(i) === 'melee' ? l.slice().sort((a, b) => dist(a.spot, pos(i)) - dist(b.spot, pos(i)))[0] : l[i % l.length]).i;
      const s = stags.filter((u) => g.up(u) && t > u.from + 1.2).sort((a, b) => (a.prey >= 0 ? dist(a.spot, pos(a.prey)) : 99) - (b.prey >= 0 ? dist(b.spot, pos(b.prey)) : 99)); if (!s.length) return 0; if (role(i) === 'melee') { const q = s.find((u) => dist(u.spot, K) < 13); return q ? q.i : 0; } return i % 3 ? s[0].i : 0;
    }
    const keep = (x, z, m) => { const dx = x - CX, dz = z - CZ, d = Math.hypot(dx, dz), max = RIM - 1 - m; return d > max ? [CX + dx * max / d, CZ + dz * max / d] : [x, z]; };
    const dangers = (t) => {
      const l = []; if (slam && slam.x !== undefined) l.push({ q: slam, r: SLAMMED + 1.5, bad: slam.lazy || [], slip: false, anyhow: true, dare: { at: slam.t } }); for (const q of L.pools) if (t > q.t - .7 && t < q.t + STAY) l.push({ q, r: WIDE + 1.3, bad: [], anyhow: true, cross: true, dare: { at: q.t + 1.6 } }); /* it drains from two seconds on, and heals him */
      // before lightning strikes they step away from the player and the tank
      const near = sparks() - t; if (near > -.2 && near < 3.5) { const h = holder(); for (const i of living()) if (i !== me && i !== h && role(i) !== 'tank') for (const k of [me, h]) if (k >= 0 && !dead(k) && dist(pos(i), pos(k)) < HOP + 1.5) l.push({ q: pos(k), r: HOP + .8, bad: [], only: i, slip: false }); }
      for (const u of stags) if (g.up(u) && u.prey >= 0) { l.push({ q: u.spot, r: BURST + 1.5, bad: [], anyhow: true }); if (u.prey !== me) l.push({ q: u.spot, r: 18, bad: [], only: u.prey, anyhow: true }); } return l;
    };
    // A Laceration halves what heals them
    const halve = (i) => (L.torn.some((a) => a.who === i && g.t < a.to) ? (role(i) === 'tank' && main.length < 2 ? .75 /* nobody to take him over */ : .5) : 1), mend = g.heal; g.heal = (n, ...o) => mend(n * halve(me), ...o);
    let wrapped = false; const wrap = () => { if (wrapped || !g.H) return; wrapped = true; const f = g.H.heal; g.H.heal = (i, n, ...o) => f(i, i === me ? n : n * halve(i), ...o); };
    const calmed = () => { slam = bar = null; due = []; for (const k of ['sick', 'scared', 'stunned', 'hunts', 'drains', 'torn']) for (const a of L[k]) a.to = Math.min(a.to, g.t); for (const k of ['malign', 'pools', 'wrath']) L[k].length = 0; for (const u of webs) u.who = -1; };
    return { reset: () => { wrap(); reset(); }, where, tick, keep, aims, dangers, seat, home: (u, t) => home(t), stun, size: (u) => (u.i ? 5 : 7.7), holds: (u, t) => st.k === 'elf' || casting(t) || !!slam, resting: (t) => st.k === 'elf' || casting(t) || !!slam, caught: (i) => i !== me && webs.some((u) => u.who === i && g.up(u)),
      drag: () => null, away: () => false, up: () => false, minor: () => false, takes: () => 1, won: calmed, edge: (x, z) => { const dx = x - CX, dz = z - CZ, d = Math.hypot(dx, dz); return d > RIM - 10 ? [dx / d, dz / d] : null; },
      casts: () => [...(bar ? [bar] : []), ...(slam && slam.mark ? [{ name: SLAM, from: slam.mark.s, to: slam.mark.t }] : [])], lit: (t) => new Set([...stags.filter((u) => g.up(u) && u.prey >= 0).map((u) => u.prey), ...(slam && slam.x === undefined ? [slam.who] : [])]),
      ill: (i, t) => { if (i === me) return []; const l = []; if (!g.H) for (const [k, n] of [['sick', MALIG], ['scared', CRY], ['torn', RAKE]]) if (L[k].some((a) => a.who === i && t >= a.from && t < a.to)) l.push(ART[n]); if (webs.some((u) => u.who === i)) l.push(ART[TOMB]); if (stags.some((u) => g.up(u) && u.prey === i)) l.push(ART.Fixate); return l; } };
  },

  // His spells are the replay's own pictures. Here: how near is too near, to a spirit and to one another under Chain Lightning, where a pool comes up, and the big changes in large letters.
  view(g, { marks, glow }) {
    const { cl, ease } = REPLAY, L = parts(), old = document.getElementById('whose'), say = document.createElement('b'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; if (old) old.remove(); say.id = 'whose'; say.setAttribute('role', 'status');
    say.style.cssText = "position:absolute;left:0;right:0;top:var(--warn);text-align:center;pointer-events:none;font:700 60px/1.1 Philosopher,Georgia,serif;letter-spacing:.04em;-webkit-text-stroke:7px #04070d;paint-order:stroke fill;visibility:hidden"; document.getElementById('hud').before(say);
    function draw(t) {
      if (!g.over && !g.P.dead) {
        for (const u of g.F.units) if (u.npc === 256654 && u.spot && g.up(u)) { const on = u.prey === g.me, k = on ? .95 : .4; marks.hint(u.spot.x, u.spot.z, NEARBY + .5, 1, on ? '#ff5a4a' : '#ff9a6a', k, .12); if (u.woken > t) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 4; glow.put(u.spot.x + Math.cos(a) * 1.2, 4.6, u.spot.z + Math.sin(a) * 1.2, .8, '#ffe36b', .95); } }
        for (const q of L.pools) if (t < q.t) { const k = cl((t - q.t + 1.2) / 1.2); marks.put(q.x, q.z, WIDE, 0, '#6fff7a', .9, k); marks.hint(q.x, q.z, WIDE, 1, '#c8ff8a', .9, .12); }
        // whoever is close enough for the lightning to jump
        const P = g.P, soon = g.kinging.bolt - t; if (soon < 5) { const l = g.mates.filter((m) => m.i !== g.me && !m.dead && Math.hypot(m.x - P.x, m.z - P.z) < HOP); if (l.length) { marks.hint(P.x, P.z, HOP, 1, '#5ac8ff', soon < 2.5 ? 1 : .55, .12); for (const m of l) marks.hint(m.x, m.z, 1.5, 1, '#5ac8ff', .9, .25); } }
      }
      const w = g.word, s = w ? t - w.at : 9, on = s >= 0 && s < 1.7 && !g.P.dead && g.over !== 'won'; say.style.visibility = on ? 'visible' : 'hidden'; if (!on) return;
      if (say.textContent !== w.s) say.textContent = w.s; say.style.color = w.c; say.style.fontSize = cl(innerWidth * (w.small ? .026 : .042), 28, w.small ? 38 : 60) + 'px'; say.style.opacity = cl((1.7 - s) / .4); say.style.transform = `scale(${still ? 1 : 1 + (1 - ease(s / .16)) * .8})`;
    }
    return { draw };
  },
};
{ const T = G.BOSSES['wild-king'].tank; G.twin('wild-king', { stout: [2389121, 3981868], tank: { ...T, blows: { 'The Wild King': { every: 2.4, n: 4571 } } } }); }
})(globalThis.GAME = globalThis.GAME || {});
