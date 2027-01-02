// The raid's real health, whoever plays. A healer's file puts G.healing(g, s, rules) round its rules like caster.js does: `return G.caster(g, s, G.healing(g, s, rules))`; for everybody else sim.js does it (plain = true). g.mender = the player heals.
// Health comes back only from what somebody does: a healer's cast, what raiders did for themselves in the log, one healthstone each if a warlock is there. Nothing mends by itself, and no hit is made smaller because there are few healers: with too few of them the raid dies.
// The others lose health to what hit them in the log (but for what the boss's file aims live: `live`) and to what goes wrong in the game, and get it back from the player and from the other healers.
// They die if nobody heals them. Who dies in the log doesn't matter here.
//
// An ability with aid: 1 goes to a raider: whom the mouse is on in the raid frames, else whom the player has chosen (P.friend), else themselves. use(g, points, on) gets their number. aid: 'other' = not oneself. far: yards.
//   heals: how much it gives, a number or (g, on) => number: shown in the frames as on its way while it is being cast.
// g.H: hurt(i, n, name), heal(i, n, name, { big, tick, by, quiet }) = what it really gave, aura(i, name, len, o) puts something on them and gives it back ({ from, to, art, n, every, tick(i, q), left: how much it absorbs, magic: 1 = can be dispelled, bad: 1 }),
//   off(i, name), hp[i], max(i), share(i), dead(i), far(i) from the player, near(i, yards) = who is that close to i, group(i) = who is in i's group, coming(i) = heals on their way, who(on).
// g.on[i] = all of those by name. g.mended[i] = healing done by raider i, as the meter shows it. Others hear 'healed' { i, n, over, name, big, tick } for the player's own.
// rules can have: healed(i, n, name, o), hurts(i, n, name) = what is left of a hit on a raider, hit(i, n, name) after one.
(function (G) {
'use strict';
// The other healers: [quick, big, for a group]. A heal's size (for a group: to each of up to five) and its cast time.
const HEALS = { Priest: ['Flash Heal', 'Greater Heal', 'Prayer of Healing'], Paladin: ['Flash of Light', 'Holy Light', 'Holy Radiance'], Druid: ['Regrowth', 'Healing Touch', 'Wild Growth'], Shaman: ['Lesser Healing Wave', 'Healing Wave', 'Chain Heal'] }, KINDS = [[1000, 1.5], [2100, 2.3], [600, 2.3]];
// MOST: what one of them can heal in a second and keep up (in the logs 315 to 650 with two of them and less to heal; the playable ones do 550 to 1,040). PURSE: seconds of that they can save up. SPARE: beside a healer who plays they do this much of an even share, and never more than MOST.
const MOST = 800, PURSE = 5, SPARE = .8, FIRST = .75;
// A pull is hard enough for the healers it came with: FIT a second for each. Only practice pulls of ten raiders against what really takes twenty are over that; their blows are made smaller once, and by the same however many healers are chosen.
const FIT = 650;
// A tank who is alone by choice saves themselves with a cooldown of their own: under this much health, for so many seconds, this much of every hit is left, and again after so long (once a fight, that is).
const WALL = { under: .35, len: 10, left: .4, every: 300, names: { Warrior: 'Shield Wall', Druid: 'Barkskin', Paladin: 'Divine Protection' } };
G.healing = (g, s, rules, plain) => {
  const { raid, me, plan, roll } = s, P = () => g.P, S = plan.names || [], AVOID = G.boss.avoid, SURE = G.boss.sure /* what the game aims itself, but nobody gets out of */, held = (i) => raid[i].role === 'tank', healers = raid.map((_, i) => i).filter((i) => raid[i].role === 'healer' && i !== me), H = g.H = {}, worn = G.gear.by(g.how, g);
  // What goes by how the raid plays (g.flawless, g.random), which can be changed in the middle of a fight: H.settle works it out again
  let rows = [], each = 0, fit = 1;
  const settle = () => {
  const LIVE = typeof G.boss.live === 'function' ? G.boss.live(g.calm) : G.boss.live; rows = (plan.hurt || []).filter((r) => r[2] > 0 && r[1] !== me && !(LIVE && LIVE.test(S[r[3]])) && !((g.flawless || g.slips) && AVOID && AVOID.test(S[r[3]]))).sort((a, b) => a[0] - b[0]);
  // What the fight does to the raid in a second, and what each of the others can give for it
  const LEN = plan.len || 1, real = (g.flawless || g.slips ? SURE ? plan.hurt.filter((r) => SURE.test(S[r[3]])).concat(rows) : rows : plan.hurt || []).filter((r) => r[0] < LEN && r[1] !== me), sum = (f) => real.reduce((n, r) => n + (f(r[1]) ? r[2] : 0), 0) / LEN;
  const MORE = G.boss.unseen || {} /* what the game does a second that no row tells of */, tanks = Math.max(1, sum(held) + (MORE.tanks || 0)), rest = sum((i) => !held(i)) + (MORE.rest || 0); fit = Math.min(1, FIT * Math.max(2, plan.had || 2) / (tanks + rest)); const share = (tanks + rest) / (healers.length + 1) * fit * SPARE * Math.max(1, 1 / (plan.thin || 1)) /* more healers than the log had can do more than it took then */; each = plain ? MOST : Math.min(MOST, share); g.need = { tanks, rest, each, fit };
  };
  // own: what falls on whoever has the boss: his blows, and whatever hit tanks nine times out of ten
  const on = {}; for (const r of plan.hurt || []) { const q = on[S[r[3]]] = on[S[r[3]]] || [0, 0]; q[0] += r[2]; if (held(r[1])) q[1] += r[2]; }
  const own = new Set(['Melee', ...Object.entries(G.boss.tank && G.boss.tank.slams || {}).map(([k, q]) => q.name || k), ...Object.keys(on).filter((k) => on[k][1] > on[k][0] * .9)]), LOCK = raid.some((r) => r.cls === 'Warlock');
  let at = 0, busy = [], sample = 0, cared = 0; settle(); H.settle = () => { settle(); at = rows.findIndex((r) => r[0] > g.t); if (at < 0) at = rows.length; };
  // What the others did for themselves in the log (a bear's Frenzied Regeneration, a warlock's Drain Life), they do here
  const care = (plan.heals || []).filter((r) => r[1] === r[2] && r[1] !== me && raid[r[1]].role !== 'healer' && r[3] > 0).sort((a, b) => a[0] - b[0]);
  const max = H.max = (i) => (i === me ? P().max : raid[i].max), dead = H.dead = (i) => (i === me ? !!P().dead || P().spared > g.t : !!g.mates[i].dead), place = (i) => (i === me ? P() : g.mates[i]), apart = (a, b) => { const p = place(a), q = place(b); return Math.hypot(p.x - q.x, p.z - q.z); };
  const all = raid.map((_, i) => i), living = () => all.filter((i) => !dead(i));
  H.share = (i) => (dead(i) ? 0 : i === me ? P().hp / P().max : g.hp[i] / max(i)); H.far = (i) => (i === me ? 0 : apart(me, i)); H.near = (i, r) => living().filter((k) => k !== i && apart(k, i) <= r);
  H.order = all.slice().sort((a, b) => 'tank healer melee ranged'.split(' ').indexOf(raid[a].role) - 'tank healer melee ranged'.split(' ').indexOf(raid[b].role)); H.group = (i) => { const k = Math.floor(H.order.indexOf(i) / 5) * 5; return H.order.slice(k, k + 5); };
  H.who = (on) => on ?? g.hovered ?? P().friend ?? me;
  H.off = (i, name) => { delete g.on[i][name]; };
  H.aura = (i, name, len, o = {}) => (g.on[i][name] = { name, from: g.t, to: g.t + len, next: o.every ? g.t + o.every : 0, ...o });
  H.coming = (i) => { const c = P().casting; let n = 0; if (c && c.a.aid && c.a.heals && !c.channel && (c.a.group5 ? H.group(c.on).includes(i) : c.on === i)) n += typeof c.a.heals === 'function' ? c.a.heals(g, i) : c.a.heals; for (const q of busy) if (q.all.includes(i)) n += q.n; return n; };
  // Shields take the first of it
  const soak = (i, n) => { for (const k in g.on[i]) { const q = g.on[i][k]; if (!(q.left > 0)) continue; const w = Math.min(q.left, n); q.left -= w; n -= w; if (q.by === me) { g.mended[me] += w; for (const f of g.hears) f('healed', { i, n: w, over: 0, name: k, tick: true, shield: true }); } if (q.left < 1) H.off(i, k); } return n; };
  H.hurt = (i, n, name) => {
    if (dead(i) || g.over) return; if (i === me) return s.wound(n, name); if (SURE && SURE.test(name)) n *= fit; if (rules.hurts) n = rules.hurts(i, n, name); if (g.wall[i] > g.t) n *= WALL.left; n = soak(i, n); if (n < 1) return; for (const f of g.hears) f('struck', { i, n, name }); const m = g.mates[i];
    g.hp[i] = Math.max(0, g.hp[i] - n); if (n > max(i) * .14) s.tell({ mate: i, n: Math.round(n), name, big: n > max(i) * .3 });
    if (!g.hp[i]) { m.dead = { t: g.t, by: name }; g.on[i] = {}; if (P().friend === i) P().friend = undefined; s.tell({ mate: i, word: 'Dead', name, big: true }); g.lost.push({ i, t: g.t, by: name }); return; }
    if (g.how.tanks === 1 && raid[i].role === 'tank' && g.hp[i] < max(i) * WALL.under && g.t > (g.wall[i] || -99) + WALL.every - WALL.len) { g.wall[i] = g.t + WALL.len; s.tell({ mate: i, word: WALL.names[raid[i].cls] || 'Shield Wall', name }); }
    if (rules.hit) rules.hit(i, n, name);
  };
  H.heal = (i, n, name, o = {}) => {
    if (dead(i) || g.over === 'lost') return 0; const by = o.by ?? me; n = Math.round(by === me ? n * worn(name) : n); const was = i === me ? P().hp : g.hp[i], got = Math.min(n, max(i) - was); g.mended[by] += got;
    if (i === me) g.heal(n, name, by === me ? '' : raid[by].name); else { g.hp[i] = was + got; if (by === me && !o.quiet && got > 0) s.tell({ mate: i, n: got, heal: true, big: o.big }); }
    if (by === me) { for (const f of g.hears) f('healed', { i, n: got, over: n - got, name, big: o.big, tick: o.tick }); if (rules.healed) rules.healed(i, got, name, o); } return got;
  };
  // ---- the other healers: a tank under FIRST of their health before anybody else, then the one worst off (tanks a little sooner, the player like any other raider), and not two of them on the same scratch; a group when many of it are hurt ----
  H.busy = (h) => busy.some((q) => q.by === h);
  function others(t, dt) {
    for (const h of healers) {
      const q = busy.find((q) => q.by === h); if (dead(h)) { if (q) busy = busy.filter((x) => x !== q); continue; } g.purse[h] = Math.min(each * PURSE + KINDS[1][0], (g.purse[h] || 0) + each * (plan.mend ? plan.mend[h] : 1) * dt);
      const names = HEALS[raid[h].cls] || HEALS.Priest, pause = g.halt(t); if (q) { if (pause) q.to += dt; if (t >= q.to) { busy = busy.filter((x) => x !== q); for (const i of q.all) if (!dead(i)) H.heal(i, q.n * roll(), names[q.kind], { by: h, big: false }); } continue; }
      if (pause || t < g.wait[h] || g.purse[h] < KINDS[0][0] || g.mates[h].root > t || g.tank && !P().dead && P().hp < P().max * (h !== healers.find((i) => !dead(i)) ? .65 : healers.length > 1 ? .9 : FIRST)) continue; /* a tank who plays comes first for one of them, for all when it gets close (tank.js) */
      const left = (i) => (i === me ? P().hp : g.hp[i]) + H.coming(i), l = living().filter((i) => (i === h || apart(h, i) <= 60) && !(g.tank && i === me) /* a tank who plays: tank.js */); const full = (i) => left(i) / max(i); let on = -1, low = .9; for (const i of l) { const k = full(i) - (held(i) ? full(i) < FIRST ? 1 : .1 : 0) - (g.dire && g.dire(i) ? 1 : 0) /* what eats at somebody for a while (a boss's file says it): as urgent as a tank */; if (k < low) { low = k; on = i; } } if (on >= 0) low = full(on);
      if (on < 0) { g.wait[h] = t + .3; continue; } const hurt = l.filter((i) => max(i) - left(i) > KINDS[2][0]).sort((a, b) => left(a) / max(a) - left(b) / max(b)).slice(0, 5), can = (k, n = 1) => g.purse[h] >= KINDS[k][0] * n;
      const kind = low > .3 && !(held(on) && low < FIRST) && hurt.length > 3 && can(2, hurt.length) ? 2 : max(on) - left(on) > KINDS[1][0] && low > .15 && can(1) ? 1 : 0, all = kind === 2 ? hurt : [on], [n, cast] = KINDS[kind];
      g.purse[h] -= n * all.length; g.wait[h] = t + cast + .1 + Math.random() * .4; busy.push({ by: h, all, n, kind, from: t, to: t + cast }); g.mates[h].last = t;
    }
  }
  function tick(t, dt) {
    if (g.over === 'won') return;
    for (; at < rows.length && rows[at][0] <= t; at++) { const [, who, n, k, , u] = rows[at]; if (g.tank && held(who) && own.has(S[k]) && (dead(who) || g.tank.holder(u || 0) === me)) continue; /* whoever plays the tank has that one: tank.js hits them */ if (S[k] === 'Melee' && g.resting(t) || g.threat && g.threat.who >= 0 && S[k] === 'Melee' && raid[who].role === 'tank') continue; /* he is after somebody else just now (threat.js) */ let i = who; if (dead(i)) { // a tank's hits go to the next one
      if (raid[i].role !== 'tank') continue; const l = living(); i = l.find((q) => raid[q].role === 'tank') ?? l.find((q) => raid[q].role === 'melee') ?? l.sort((a, b) => Math.hypot(place(a).x - g.boss.x, place(a).z - g.boss.z) - Math.hypot(place(b).x - g.boss.x, place(b).z - g.boss.z))[0]; if (i === undefined) continue; }
      H.hurt(i, n * (held(who) && !held(i) ? 1.8 /* on lighter armor */ : 1) * (SURE && SURE.test(S[k]) ? 1 : fit), S[k]); }
    for (const i of all) { const l = g.on[i]; for (const k in l) { const q = l[k]; if (l[k] !== q) continue; if (q.every && t >= q.next && q.next <= q.to + .05) { q.next += q.every; if (q.tick) q.tick(i, q); } if (t >= q.to && l[k] === q) { delete l[k]; if (q.gone) q.gone(i, q); } } }
    for (; cared < care.length && care[cared][0] <= t; cared++) { const r = care[cared]; H.heal(r[1], r[3], S[r[4]] || '', { by: r[1] }); }
    if (t >= 0) others(t, dt);
    // Nearly dead, everybody but the tanks has one healthstone, if a warlock is there to make them
    if (LOCK) for (const i of all) if (i !== me && !dead(i) && raid[i].role !== 'tank' && H.share(i) < .3 && !g.stones[i] && !H.coming(i)) { g.stones[i] = 1; s.tell({ mate: i, word: 'Healthstone', name: 'Major Healthstone' }); H.heal(i, 1200 * roll(), 'Major Healthstone', { by: i }); }
    if (t >= sample) { sample = Math.floor(t) + 1; if (t >= 0) for (const i of all) g.healthLog[i].push([t, H.share(i)]); }
  }
  const base = { reset: rules.reset, tick: rules.tick }, reset = (p) => { at = cared = 0; busy = []; sample = 0; g.hp = raid.map((r) => r.max); g.on = raid.map(() => ({})); g.mended = raid.map(() => 0); g.lost = []; g.purse = {}; g.wait = {}; g.stones = raid.map(() => 0); g.wall = {}; g.healthLog = raid.map(() => []); p.friend = undefined; p.spared = -99; for (const h of healers) { g.purse[h] = each * 3 + 1000; g.wait[h] = Math.random() * 2; } if (base.reset) base.reset(p); }, harm = (i, share, by) => { const n = share * Math.min(6500, raid[i].max); H.hurt(i, n * roll(), by); const q = G.boss.after && G.boss.after[by]; if (q && !dead(i)) H.aura(i, by, q.len + .05, { every: q.every, bad: 1, art: G.boss.art[by], tick: (i) => H.hurt(i, q.n * roll(), by) }); return true; }, health = (m) => g.hp[m.i] / raid[m.i].max;
  if (plain) return Object.assign(rules, { reset, harm, health, heals: () => true, tick(t, dt) { tick(t, dt); if (base.tick) base.tick(t, dt); } });
  // A heal's target is settled as it is pressed
  const press = g.press; g.press = (name, on) => { const a = G.ABILITIES[name]; press(name, a && a.aid ? H.who(on) : on); };
  const bad = (a, i) => (dead(i) ? 'Your target is dead' : a.aid === 'other' && i === me ? "You can't do that to yourself" : a.far && H.far(i) > a.far ? 'Out of range' : '');
  g.hears.push((k, o) => { if (k === 'hurt' && rules.hit && P().hp > 0) rules.hit(me, o.n, o.name); });
  return {
    ...rules,
    reset,
    why(a, on) { if (a.aid) { const no = bad(a, H.who(on)) || a.needs && a.needs(g, H.who(on)); if (no) return no; } return rules.why ? rules.why(a, on) : ''; },
    still(c) { return c.a.aid ? bad(a40(c.a), c.on) : ''; },
    look(a) { if (a.aid) { const no = bad(a, H.who()); if (no) return no === 'Out of range' ? 'far' : 'no'; if (a.needs && a.needs(g, H.who())) return 'no'; } return rules.look ? rules.look(a) : ''; },
    guard(n, by) { if (rules.hurts) n = rules.hurts(me, n, by); n = soak(me, n); return rules.guard ? rules.guard(n, by) : n; },
    harm, health, heals: () => true,
    tick(t, dt) { tick(t, dt); if (rules.tick) rules.tick(t, dt); },
  };
};
const a40 = (a) => (a.far ? { ...a, far: a.far + 5 } : a); // walking a little too far during a cast is forgiven
// What the live grade needs to know of a healer: the raid's health and the player's mana (`grade.detail` in the spec's file calls it)
G.healerDetail = (g, x) => { const T = x.seconds, z = g.zero || 0, name = (i) => (i === g.me ? 'You' : g.F.raid[i].name); x.health = {}; g.healthLog.forEach((l, i) => { x.health[name(i)] = l.filter((q) => q[0] >= z && q[0] - z <= T).map((q) => [q[0] - z, q[1]]); });
  for (const q of g.lost) x.deaths.push({ who: name(q.i), t: q.t - z }); for (const c of x.casts) { const q = g.spans.findLast((q) => q.name === c.name && Math.abs(q.to - z - c.t) < .1); if (q && !q.channel) c.begun = q.from - z; } };
// The healing meter, and how hot the coin burns: the last six seconds against the player's own average.
G.healMeter = { title: 'Healing done', word: 'healing', mine: (g) => g.mended[g.me], rows: (g) => g.F.raid.map((_, i) => [g.mended[i], i]) };
G.healBurst = (g) => { const now = Math.floor(g.t), l = g.mendLog = g.mendLog && g.mendLog.g === g && g.mendLog.from <= g.t ? g.mendLog : Object.assign([], { g, from: g.t }); l.from = g.t; l[now] = g.mended[g.me]; let k = now - 6; while (k > 0 && l[k] === undefined) k--; if (now < 8 || l[k] === undefined) return 0; return (l[now] - l[k]) / (now - k) / (g.mended[g.me] / now * 1.45 || 1); };
})(globalThis.GAME = globalThis.GAME || {});
