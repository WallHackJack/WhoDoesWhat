// The start of a fight: while it counts 3, 2, 1 the raid stands in ranks where it comes in, runs in and fans out to its places, and the game runs the player in among them. Their keys work from 0 on.
// For every boss whose file has no march() of its own (onyxia.js has). Where raids come in is out of the logs; a boss's file can say it itself with enter: [x, z], and one that says nothing gets the side its raid stands on.
// A player with a weapon isn't alone: the others of the raid who fight like that run beside them, and from 0 on up to the boss, whether the log has them there yet or not (`pack`, on Onyxia too).
// By 0 everybody is where they fight: whoever is still on the way in the log then goes to where that way ends and waits there for the log to catch up (`log`). Nothing in here may change from one try to the next (rewind.js).
(function (G) {
'use strict';
const ENTER = { // for the logs' middle of each room, in yards
  alaro: [42, 5], amethrax: [-30, -8], 'ancient-of-decay': [4, -50], bandalar: [6, -28], chillhowl: [60, -8], council: [3, 50], dellynar: [10, 58], gharalis: [14, -11], gloomlurker: [10, -6], kathris: [-22, -58], khalith: [-58, 0], nythus: [18, 48],
  priestess: [-12, 42], sayaad: [-7, 50], sonya: [37, -2], stillwind: [-10, 44], sylvestris: [4, -55], tangleclaw: [-4, -60], 'time-lost-battalion': [4, -38], umbrinoth: [-28, -16], 'well-of-sorrow': [4, -34], 'wild-king': [42, 6],
};
const FAST = 10, SLOW = 5, OWN = 7, SETTLED = 8; // yards a second at most and at least, and what the player runs at by themselves; how many seconds of the log's own way in are skipped at most
const CELL = 1.5, HALF = 84, N = HALF * 2 / CELL + 1, FAR = Math.PI * .42; // the player ends no further round the boss than this, seen from where they come in
const RUN_UP = 18, MOST_RUN = 27; // yards: the player's run is at least and at most this long
const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// Ways through the room that go round walls and bosses. bar = [{ x, z, r }]: nobody walks through these, unless that is where they go.
const maze = (keep, bar) => {
  const open = new Uint8Array(N * N), slow = new Uint8Array(N * N), cell = (v) => Math.max(0, Math.min(N - 1, Math.round((v + HALF) / CELL))), spot = (k) => ({ x: k % N * CELL - HALF, z: (k / N | 0) * CELL - HALF });
  for (let k = 0; k < N * N; k++) { const p = spot(k), [x, z] = keep(p.x, p.z, 1.2); open[k] = Math.hypot(x - p.x, z - p.z) < .05 ? 1 : 0; slow[k] = bar.some((q) => away(p, q) < q.r) ? 1 : 0; }
  const near = (p) => { const k = cell(p.z) * N + cell(p.x); if (open[k]) return k; let best = -1, d = 1e9; for (let j = 0; j < N * N; j++) if (open[j]) { const e = away(spot(j), p); if (e < d) { d = e; best = j; } } return best; };
  const clear = (a, b, to) => { const d = away(a, b), n = Math.ceil(d / .7); for (let i = 1; i < n; i++) { const p = { x: a.x + (b.x - a.x) * i / n, z: a.z + (b.z - a.z) * i / n }; if (!open[cell(p.z) * N + cell(p.x)] && away(p, to) > 2.5 || bar.some((q) => away(p, q) < Math.min(q.r, away(to, q) * .8))) return false; } return true; };
  // All ways from one place: ways(from)(to) = [{ x, z }, ...]
  const ways = (from) => {
    const cost = new Float32Array(N * N).fill(1e9), back = new Int32Array(N * N).fill(-1), heap = [], first = near(from);
    const push = (c, k) => { let i = heap.push([c, k]) - 1; while (i && heap[i][0] < heap[i - 1 >> 1][0]) { const p = i - 1 >> 1; [heap[i], heap[p]] = [heap[p], heap[i]]; i = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; for (let i = 0; ;) { let c = i * 2 + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[i], heap[c]] = [heap[c], heap[i]]; i = c; } } return top; };
    cost[first] = 0; push(0, first);
    while (heap.length) { const [c, k] = pop(); if (c > cost[k]) continue; const i = k % N, j = k / N | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b || i + a < 0 || i + a >= N || j + b < 0 || j + b >= N) continue; const q = k + a + b * N; if (!open[q]) continue; const d = c + Math.hypot(a, b) * (slow[q] ? 6 : 1); if (d < cost[q] - 1e-4) { cost[q] = d; back[q] = k; push(d, q); } } }
    return (to) => { const l = [to]; for (let k = near(to); k >= 0 && k !== first; k = back[k]) l.push(spot(k)); l.push(from); l.reverse(); const o = [from]; let i = 0; while (i < l.length - 1) { let j = l.length - 1; while (j > i + 1 && !clear(l[i], l[j], to)) j--; o.push(l[j]); i = j; } return o; };
  };
  return { ways, clear };
};
const long = (l) => l.slice(1).reduce((s, p, i) => s + away(p, l[i]), 0);
const along = (l, d) => { let i = 0; while (i < l.length - 2 && d > away(l[i], l[i + 1])) { d -= away(l[i], l[i + 1]); i++; } const e = away(l[i], l[i + 1]), k = e ? Math.max(0, Math.min(1, d / e)) : 1; return { x: l[i].x + (l[i + 1].x - l[i].x) * k, z: l[i].z + (l[i + 1].z - l[i].z) * k }; };

// Those who run beside the player: who = their numbers, at(i, t) = where. SIDE = [yards ahead, yards to the side], the nearest first. home(i) = the place they go to from 0 on: whoever has theirs on the left runs on the left.
const SIDE = [[.6, 2.3], [.6, -2.3], [2.7, 1.2], [2.7, -1.2], [-1.9, 1.5], [-1.9, -1.5], [-.9, 4.2], [-.9, -4.2], [-3.7, 2.9], [-3.7, -2.9], [-3.9, 0], [3.1, 3.6], [3.1, -3.6], [-3.2, 5.2], [-3.2, -5.2]];
G.pack = (g, b, LEAD, march, home) => {
  const R = REPLAY, { raid } = g.F, who = raid.map((_, i) => i).filter((i) => i !== g.me && raid[g.me].role === 'melee' && raid[i].role === 'melee').slice(0, SIDE.length), way = (t) => { const a = march(Math.max(-LEAD, t - .35)), c = march(Math.min(-.001, t + .35)); return Math.atan2(c.z - a.z, c.x - a.x); };
  const end = march(-.001), w = way(-.001), left = (i) => { const p = home(i); return (p.z - end.z) * Math.cos(w) - (p.x - end.x) * Math.sin(w); }, seats = SIDE.slice(0, who.length), by = (l, f) => l.slice().sort((p, q) => f(p) - f(q)), order = by(who, left), spots = by(seats, (q) => q[1]), mine = new Map(order.map((i, k) => [i, spots[k]]));
  const at = (i, t) => { const p = march(Math.min(t, -.001)), a = way(t), [on, side] = mine.get(i), sway = Math.sin((t + LEAD) * 1.7 + i * 2.1) * .3, c = Math.cos(a), s = Math.sin(a), [x, z] = b.keep(p.x + c * (on + sway) - s * side, p.z + s * (on + sway) + c * side, 1); return { x, z, f: p.f }; };
  return { who, at, has: (i) => mine.has(i) };
};

// { march, whence, log, home, pack } for sim.js. goal = where the player is to be at 0.
G.rollout = (g, b, LEAD, first, goal) => {
  const R = REPLAY, { F, me } = g, { raid, units } = F, B = G.boss, boss = F.at(units[first].g, 0), close = (i) => raid[i].role === 'tank' || raid[i].role === 'melee', hash = (i) => R.hash(i * 1.7 + .3);
  // Until when the log has each of them on the way in. Weapons wait no longer than the boss stays where he is.
  let stays = 0; while (stays < SETTLED && away(F.at(units[first].g, stays + .25), boss) < 4) stays += .25;
  const there = (i) => { for (let t = 0; t < 12; t += .25) { const p = F.at(raid[i].g, t); if (units.some((u) => !u.hide && !u.live && (u.i === first || F.here(u, t)) && away(p, F.at(u.g, t)) < (b.size ? b.size(u) : B.reach) - 1)) return t; } return -1; }; // when the log has them at a boss
  const till = raid.map((r, i) => { if (i === me) return 0; if (raid[me].role === 'melee' && r.role === 'melee') { const t = there(i); if (t >= 0) return t; } const max = close(i) ? stays : SETTLED; let t = 0; while (t < max && away(F.at(r.g, t), F.at(r.g, t + .75)) > 1.9) t += .25; return t; }), log = (i, t) => Math.max(t, till[i]);
  const ends = raid.map((r, i) => (i === me ? null : b.seat ? { ...b.seat(i, till[i]) } : F.at(r.g, till[i])));
  // Those one doesn't run through
  const bar = units.filter((u) => !u.hide && !u.live && (u.i === first || F.here(u, 0))).map((u) => { const p = F.at(u.g, 0); return { x: p.x, z: p.z, r: Math.max(3, (b.size ? b.size(u) : B.reach) - 1.5) }; }), { ways, clear } = maze((x, z, m) => b.keep(x, z, m), bar);
  const others = ends.filter(Boolean), mid = others.reduce((s, p) => ({ x: s.x + p.x / others.length, z: s.z + p.z / others.length }), { x: 0, z: 0 }), door = B.enter || ENTER[B.id] || ENTER[B.kin], gone = Math.hypot(mid.x - boss.x, mid.z - boss.z) || 1, [dx, dz] = door || [boss.x + (mid.x - boss.x) / gone * 45, boss.z + (mid.z - boss.z) / gone * 45], [ex, ez] = b.keep(dx, dz, 2);
  const into = ways({ x: ex, z: ez }), side0 = into(boss), side = along(side0, Math.max(0, long(side0) - 20));
  { // the player comes up on the side they come in by
    const a0 = Math.atan2(side.z - boss.z, side.x - boss.x), a = Math.atan2(goal.z - boss.z, goal.x - boss.x), off = Math.atan2(Math.sin(a - a0), Math.cos(a - a0)), d = away(goal, boss); if (Math.abs(off) > FAR) { const c = a0 + Math.sign(off) * FAR, [x, z] = b.keep(boss.x + Math.cos(c) * d, boss.z + Math.sin(c) * d, 3.5); goal = { x, z }; }
  }
  ends[me] = { ...goal, f: Math.atan2(-(boss.z - goal.z), boss.x - goal.x) };
  // Where they line up: as far out on the way in as three seconds of running allow most of them. The few who go further start ahead of the ranks.
  const ahead = ends.reduce((s, p) => ({ x: s.x + p.x / ends.length, z: s.z + p.z / ends.length }), { x: 0, z: 0 }), route = into(ahead), reach = (LEAD - .4) * FAST * .9, whole = long(route); let line = null, low = 1e9; const wide = raid.length <= 12 ? 4 : raid.length <= 25 ? 5 : 7; for (let d = Math.min(whole / 3, raid.length / wide * 2.3) /* room for the ranks behind */; d < whole; d++) { const p = along(route, d); if (bar.some((q) => away(p, q) < q.r + 7)) break; const l = ends.map((q) => away(p, q)).sort((a, c) => a - c), far = l[l.length * .65 | 0]; if (far < low) { low = far; line = p; } if (far <= reach) break; } line = line || { x: ex, z: ez };
  const to = ways(line), plain = ends.map((p) => to(p)), n = away(ahead, line) || 1, ux = (ahead.x - line.x) / n, uz = (ahead.z - line.z) / n;
  // Ranks: who goes furthest stands in front, and everybody on the side they go to
  const late = (i) => (ends[i].x - line.x) * ux + (ends[i].z - line.z) * uz < 4 && i !== me, order = raid.map((_, i) => i).filter((i) => !late(i)).sort((a, c) => long(plain[c]) - long(plain[a])), ways2 = [];
  for (let k = 0; k < order.length; k += wide) {
    const rank = order.slice(k, k + wide), across = (i) => { const p = plain[i][Math.min(1, plain[i].length - 1)]; return -(p.x - line.x) * uz + (p.z - line.z) * ux; }; rank.sort((a, c) => across(a) - across(c));
    rank.forEach((i, j) => {
      const s = (j - (rank.length - 1) / 2) * 2.2 + (hash(i) - .5) * .5, back = k / wide * 2.3 + (hash(i + 50) - .5) * .5, [x, z] = b.keep(line.x - ux * back - uz * s, line.z - uz * back + ux * s, 1), mine = i === me; let l = [{ x, z }, ...plain[i].slice(clear({ x, z }, plain[i][1], ends[i]) ? 1 : 0)];
      let len = long(l), cut = 0; if (mine && len < RUN_UP) { const far = into(goal), n = long(far); if (n > len) { l = far; cut = Math.max(0, n - RUN_UP); len = n - cut; } } // the player always has a bit of a run
      let from = mine ? -LEAD : -LEAD + k / wide * .12 + hash(i + 9) * .1; const by = mine ? 0 : -.05 - hash(i + 20) * .35; if (mine && len > MOST_RUN) { cut += len - MOST_RUN; len = MOST_RUN; } else if (!mine && len / (by - from) > FAST) { cut = len - FAST * (by - from); len -= cut; } else if (!mine && len / (by - from) < SLOW) from = Math.max(from, by - len / SLOW);
      ways2[i] = { l, cut, len, from, by, on: mine || away(F.at(raid[i].g, till[i]), F.at(raid[i].g, till[i] + .5)) > 1.5 };
    });
  }
  // Who stands further out than the ranks comes in behind them.
  for (let i = 0; i < raid.length; i++) if (!ways2[i]) { const l = into(ends[i]), n = long(l), len = Math.min(n, 10 + hash(i) * 6), by = -.05 - hash(i + 20) * .35; ways2[i] = { l, cut: n - len, len, from: Math.max(-LEAD, by - Math.max(.8, len / SLOW)), by, on: away(F.at(raid[i].g, till[i]), F.at(raid[i].g, till[i] + .5)) > 1.5 }; }
  // How far along they are: up to speed in a quarter of a second, slowing at the end only if they stay there; the player ends at their own speed
  const done = (q, mine, t) => {
    const T = q.by - q.from, s = Math.max(0, Math.min(T, t - q.from)), up = .25; let v = mine ? (q.len - OWN / 2) / (T - .5 - up / 2) : 0; if (v > OWN) { const e = Math.max(0, s - (T - 1)); return v * (s < up ? s * s / up / 2 : s - up / 2) - (v - OWN) * e * e / 2; }
    const dn = q.on ? 0 : .35; v = q.len / (T - up / 2 - dn / 2); const e = Math.max(0, s - (T - dn)); return v * (s < up ? s * s / up / 2 : s - up / 2) - (dn ? v * e * e / dn / 2 : 0);
  };
  const where = (i, t) => {
    const q = ways2[i], d = Math.max(0, Math.min(q.len, done(q, i === me, t))), w = Math.min(1.5, d, q.len - d); let x = 0, z = 0; for (let k = -2; k <= 2; k++) { const p = along(q.l, q.cut + d + k / 2 * w); x += p.x / 5; z += p.z / 5; }
    const a = along(q.l, q.cut + Math.max(0, Math.min(q.len - .5, d - .25))), c = along(q.l, q.cut + Math.min(q.len, Math.max(.5, d + .25))), e = ends[i], go = away(a, c) > .05 ? Math.atan2(-(c.z - a.z), c.x - a.x) : e.f; return { x, z, f: R.turn(go, e.f, R.ease((t - q.by + .45) / .4)) };
  };
  // Nobody starts inside somebody else: whoever would takes the nearest free spot beside them.
  const held = (c) => { const [x, z] = b.keep(c.x, c.z, 1); return { x, z }; }, spots = [];
  const march = (t) => where(me, t); let pack = { has: () => false }; for (const i of [me, ...order.filter((i) => i !== me), ...raid.map((_, i) => i).filter((i) => i !== me && !order.includes(i))]) {
    if (pack.has(i)) continue;
    const q = ways2[i], p = along(q.l, q.cut); let j = 1, d = q.cut; while (j < q.l.length - 1 && d >= away(q.l[j - 1], q.l[j])) d -= away(q.l[j - 1], q.l[j++]); const rest = q.l.slice(j), free = (c) => spots.every((w) => away(w, c) > 1.7); let best = p;
    if (i !== me && !free(p)) { let low = 1e9; for (let b = -2; b <= 4; b++) for (let a = -7; a <= 7; a++) { const c = { x: p.x + ux * b * 2 - uz * a * 2, z: p.z + uz * b * 2 + ux * a * 2 }, cost = Math.hypot(a, b * 1.6) + Math.max(0, away(c, rest[0]) + long(rest) - FAST * (q.by + LEAD)) * 3 /* no spot too far to run from */; if (cost < low && free(c) && clear(c, rest[0], ends[i]) && away(c, held(c)) < .05) { low = cost; best = c; } } }
    spots.push(best); q.l = [best, ...rest]; q.cut = 0; q.len = long(q.l); if (i !== me) q.from = Math.max(-LEAD, Math.min(q.from, q.by - q.len / OWN)); else { pack = G.pack(g, b, LEAD, march, (i) => ends[i]); for (const i of pack.who) spots.push(pack.at(i, -LEAD)); }
  }
  return { log, march, home: (i) => ends[i], pack, whence: (i, t) => ({ ...F.at(raid[i].g, 0), ...(pack.has(i) ? pack.at(i, t) : where(i, t)) }) };
};
})(globalThis.GAME = globalThis.GAME || {});
