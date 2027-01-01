// One pull, worked out from the log: where everybody is and what the enemies do.
// Everything is a plain function of the time, so playing, dragging and jumping back always show the same moment the same way.
// R.fight holds it all; fights/<id>/fight.js adds what is special about one boss (see ENGINE.md).
(function (R) {
'use strict';
// Some bosses give up instead of dying: they stop the fight, talk or walk off, and the log calls it a kill only seconds later. The fight is won with the raid's last own blow
// (no bleeds, poisons or burning ground), so the victory starts there and what still ticks on after it is left out.
const SMOKE = /^(?:Consecration|Blizzard|Volley|Hurricane|Explosive Trap Effect|Rain of Fire|Hellfire|Flamestrike|Holy Nova|Immolation Trap Effect|Death Mark|Judgement of Wisdom)$/;
if (R.pull.kill && !R.pull.won) { const D = R.pull, blow = D.hits.findLast((h) => !(h[4] & 2) && h[2] > 5 && !SMOKE.test(D.spells[h[6]])); D.won = D.len; if (blow && D.len - blow[0] > 3 && D.len - blow[0] < 40) { D.len = Math.round((blow[0] + .4) * 100) / 100; D.hits = D.hits.filter((h) => h[0] <= D.len); D.hurt = D.hurt.filter((h) => h[0] <= D.len); } }
const { cl, ease, lerp, turn, hash } = R, D = R.pull, LEN = D.len, A = -1, B = LEN + (D.kill ? 11 : 10) /* time to read how it ended (finale.js) */, HZ = 20, N = Math.ceil((B - A) * HZ) + 1, PI = Math.PI, C = { x: D.c[0], y: D.c[1] };
const S = (n) => D.spells.indexOf(n);
for (const k of ['hits', 'heals', 'hurt']) D[k].sort((a, b) => a[0] - b[0]);
R.edge = (a) => { const f = R.fight.room.edge, r = D.room; if (typeof f === 'function') return f(a); const n = r.length, q = ((a / (2 * PI)) % 1 + 1) % 1 * n, i = Math.floor(q); return lerp(r[i % n], r[(i + 1) % n], q - i) + (f === undefined ? 11 : f); };

// ---- where everybody is, twenty times a second ----
// The log says where a raider is only every second or so. Half a second of running and half a second of standing would be a slow slide on a straight line between two readings, so a raider runs
// at a real speed and stands for the rest: still through casts (`busy`: [from, to]), one run where two meet at a reading, else late rather than early. At each reading they are where the log says (within STEP).
// Left on the straight line: whoever is that fast anyway (runs, charges, knockbacks) and whoever goes steadily slowly over several readings (snared, walking).
const STEP = .5, pace = (d) => cl(2.5 + 2.2 * d, 3.2, 7);
function strides(rows, busy) {
  if (rows.length < 2) return rows;
  const p = [rows[0]]; for (const r of rows.slice(1)) { const q = p[p.length - 1]; if (r[0] <= q[0]) continue; p.push(Math.hypot(r[1] - q[1], r[2] - q[2]) < STEP ? [r[0], q[1], q[2]] : r); }
  const gaps = p.slice(1).map((b, i) => { const a = p[i], d = Math.hypot(b[1] - a[1], b[2] - a[2]), T = b[0] - a[0]; return { a, b, d, T, v: d / T, run: Math.min(T, d / pace(d)), to: Math.atan2(b[2] - a[2], b[1] - a[1]), even: d / T > .8 * pace(d) }; });
  for (let i = 0; i < gaps.length; i++) { let j = i, len = 0, time = 0; for (; j < gaps.length; j++) { const g = gaps[j]; if (g.v < 1.5 || g.v > 5.6 || (j > i && (Math.abs(g.v / (len / time) - 1) > .18 || Math.cos(g.to - gaps[j - 1].to) < .9))) break; len += g.d; time += g.T; } if (j - i >= 4 && time > 2.5) { for (let k = i; k < j; k++) gaps[k].even = true; i = j - 1; } }
  // the cheapest set of starts: every separate run costs 1, a short stop between two costs more, running through a cast costs most
  let j0 = 0, was = null; const plans = gaps.map((g) => { const { a, b, d, T, run } = g; if (!d) return was = [{ s: 0, end: -9, cost: was ? Math.min(...was.map((q) => q.cost)) : 0, from: was && was.reduce((m, q) => q.cost < m.cost ? q : m) }];
    while (j0 < busy.length && busy[j0][1] < a[0] - 12) j0++; const near = []; for (let k = j0; k < busy.length && busy[k][0] < b[0]; k++) if (busy[k][1] > a[0]) near.push(busy[k]);
    const room = T - run, opts = g.even ? [0] : [...new Set([0, room, ...near.flatMap((c) => [c[0] - a[0] - run, c[1] - a[0]])].filter((q) => q >= 0 && q <= room))];
    return was = opts.map((q) => { const s = a[0] + q, e = s + (g.even ? T : run); let cost = g.even ? 0 : .2 * (1 - q / (room || 1)); if (!g.even) for (const c of near) cost += 6 * Math.max(0, Math.min(e, c[1]) - Math.max(s, c[0])); let best = null, low = 1e9; for (const o of was || [{ end: -9, cost: 0 }]) { const rest = s - o.end, k = o.cost + (rest < .02 ? 0 : rest < .4 ? 1.6 : 1); if (k < low) { low = k; best = o; } } return { s, end: e, cost: cost + low, from: best }; }); });
  const picks = []; let q = was && was.reduce((m, o) => o.cost < m.cost ? o : m); for (let i = gaps.length - 1; i >= 0; i--) { picks[i] = q; q = q.from; }
  const out = [p[0]]; gaps.forEach((g, i) => { const { a, b } = g, k = picks[i]; if (g.d && !g.even) { if (k.s > a[0] + .001) out.push([k.s, a[1], a[2]]); if (k.end < b[0] - .001) out.push([k.end, b[1], b[2]]); } out.push(b); }); return out;
}
function grid(rows, w, way = rows) {
  const x = new Float32Array(N), z = new Float32Array(N), f = new Float32Array(N), h = new Float32Array(N), d = new Float32Array(N), v = new Float32Array(N), px = new Float32Array(N), pz = new Float32Array(N); let i = 0, o = 0;
  for (let n = 0; n < N; n++) { const t = A + n / HZ; while (i < rows.length - 1 && rows[i + 1][0] <= t) i++; while (o < way.length - 1 && way[o + 1][0] <= t) o++; const a = way[o], b = way[Math.min(o + 1, way.length - 1)], far = Math.hypot(a[1] - b[1], a[2] - b[2]) > 13 && b[0] - a[0] > .1 && Math.hypot(a[1] - b[1], a[2] - b[2]) / (b[0] - a[0]) > 22, k0 = b[0] > a[0] ? cl((t - a[0]) / (b[0] - a[0])) : 0, k = far ? cl((t - b[0] + .15) / .15) : k0; px[n] = lerp(a[1], b[1], k) - C.x; pz[n] = C.y - lerp(a[2], b[2], k); h[n] = rows[i][4]; }
  for (let n = 0; n < N; n++) { let c = 0; for (let j = -w; j <= w; j++) { const q = cl(n + j, 0, N - 1); x[n] += px[q]; z[n] += pz[q]; c++; } x[n] /= c; z[n] /= c; }
  for (let n = 1; n < N; n++) { const s = Math.hypot(x[n] - x[n - 1], z[n] - z[n - 1]); d[n] = d[n - 1] + s; v[n] = s * HZ; }
  return { x, z, f, h, d, v };
}
const at = (g, t) => { const u = cl((t - A) * HZ, 0, N - 1), i = Math.min(N - 2, u | 0), k = g.hop && g.hop.has(i) ? 0 : u - i /* g.hop: samples after which it is somewhere else at once (a teleport) */; return { x: lerp(g.x[i], g.x[i + 1], k), z: lerp(g.z[i], g.z[i + 1], k), f: turn(g.f[i], g.f[i + 1], k), h: g.h[k > .5 ? i + 1 : i], d: lerp(g.d[i], g.d[i + 1], k), v: lerp(g.v[i], g.v[i + 1], k) }; };
const smooth = (f, w) => { for (let p = 0; p < 2; p++) { const o = Float32Array.from(f); for (let n = 1; n < N; n++) f[n] = turn(f[n - 1], o[n], w); } };
// A death belongs to the blow that did it: the log writes it down a little later, sometimes on the next beat. [falls, back up, the row of D.hurt that killed them or null]
const killing = (i, r, d) => { const near = D.hurt.filter((h) => h[1] === i && (h[2] > 0 || h[4] === 'Killed') && h[0] <= d[0] + .3 && h[0] > d[0] - 1.2), after = (q) => r.at.filter((a) => a[0] >= q - .02 && a[0] <= d[0] + .02), whole = D.hurt.find((h) => h[1] === i && (h[2] >= r.max * .95 || h[4] === 'Killed') && h[0] <= d[0] + .3 && h[0] > d[0] - 3 && !r.at.some((q) => q[0] > h[0] + .05 && q[0] <= d[0] && q[4] > .001)), gone = whole || near.find((h) => { const l = after(h[0]); return l.length > 0 && l.every((a) => a[4] <= .001); }), last = near[near.length - 1], was = last && r.at.findLast((a) => a[0] < last[0] - .02), t = gone ? gone[0] : last && d[0] - last[0] < .3 && last[2] >= r.max * Math.min(1, was ? was[4] : 1) * .8 ? last[0] : null; if (t === null || t === undefined) return [d[0], d[1], null]; const same = whole || near.filter((h) => Math.abs(h[0] - t) < .03).sort((a, b) => b[2] - a[2])[0]; return [t, d[1], same]; };
// A priest who is killed heals on as a spirit for up to 15 seconds. The log writes their death where that ends, or at both ends; where they were killed all their buffs drop at once.
// So: [killed, back up, end of the form], and in raid[i].dead that end is the fourth entry.
const souls = (i, r) => { const l = r.dead || [], o = []; if (r.cls !== 'Priest') return l; for (let n = 0; n < l.length; n++) { const d = l[n], e = l[n + 1]; if (e && e[0] - d[0] > 14 && e[0] - d[0] < 16) { o.push([d[0], e[1], e[0]]); n++; continue; }
  const lost = D.auras.filter((a) => a[0] === i && a[3] > d[0] - 15.4 && a[3] < d[0] - 1).map((a) => a[3]).sort((a, b) => a - b), k = lost.find((q, j) => lost[j + 5] - q < .06); o.push(k === undefined ? d : [k, d[1], d[0]]); } return o; };
const raid = D.raid.map((r, i) => Object.assign({}, r, { g: grid(r.at, 3, strides(r.at, D.press.filter((p) => p[0] === i && p[2] - p[1] > .3).map((p) => [p[1], p[2]]))), dead: souls(i, r).map((d) => { const k = killing(i, r, d); return d[2] ? [k[0], k[1], k[2], d[2]] : k; }) }));
// Sometimes the log says nothing about an enemy for many seconds while the raid goes on hitting it (whoever kept the log was too far away). A straight line to its next reading would leave it far behind the fight.
// So in such a gap it stands in front of those who hit it in melee, as far off as they usually stand, and moves no faster than 9 yards a second. Only where the line is clearly wrong.
const SILENT = 1.5, sought = (u, i) => {
  const rows = u.at, gaps = []; for (let k = 1; k < rows.length; k++) if (rows[k][0] - rows[k - 1][0] > SILENT) gaps.push(k); if (!gaps.length) return rows;
  const M = S('Melee'), near = (r, t) => { let lo = 0, hi = r.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (r[m][0] < t) lo = m + 1; else hi = m; } return lo && t - r[lo - 1][0] < r[lo][0] - t ? r[lo - 1] : r[lo]; };
  // everybody at arm's length from it: [t, x, y, where they look, raider]
  const arm = []; for (const [t, w] of [...D.hits.filter((h) => h[7] === i && h[6] === M && h[4] === 0 && /melee|tank/.test(raid[h[1]].role)).map((h) => [h[0], h[1]]), ...D.hurt.filter((h) => h[5] === i && h[3] === M && h[1] >= 0).map((h) => [h[0], h[1]])]) { const q = raid[w].at.length && near(raid[w].at, t); if (q && Math.abs(q[0] - t) < .3) arm.push([t, q[1], q[2], q[3], w]); } arm.sort((a, b) => a[0] - b[0]);
  const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1], usual = arm.map((a) => { const q = near(rows, a[0]); return Math.abs(q[0] - a[0]) < .3 ? Math.hypot(q[1] - a[1], q[2] - a[2]) : -1; }).filter((d) => d >= 0), far = usual.length > 5 ? mid(usual) : 5, extra = [];
  for (const k of gaps) { const a = rows[k - 1], b = rows[k], T = b[0] - a[0], line = (t) => [lerp(a[1], b[1], (t - a[0]) / T), lerp(a[2], b[2], (t - a[0]) / T)], got = []; let off = 0;
    for (let t = a[0] + .5; t < b[0] - .3; t += .5) { const l = arm.filter((q) => Math.abs(q[0] - t) < .75), who = new Set(l.map((q) => q[4])); if (who.size < 2) continue;
      let x = mid(l.map((q) => q[1] + Math.cos(q[3]) * far)), y = mid(l.map((q) => q[2] + Math.sin(q[3]) * far)); for (let n = 0; n < 8; n++) { let X = 0, Y = 0; for (const q of l) { const d = Math.hypot(x - q[1], y - q[2]) || 1; X += q[1] + (x - q[1]) / d * far; Y += q[2] + (y - q[2]) / d * far; } x = lerp(x, X / l.length, .5); y = lerp(y, Y / l.length, .5); }
      const p = line(t); off = Math.max(off, Math.hypot(p[0] - x, p[1] - y)); got.push([t, x, y]); }
    if (off < 5) continue;
    const calm = got.map((q, n) => { const l = got.slice(Math.max(0, n - 1), n + 2); return [q[0], l.reduce((s, p) => s + p[1], 0) / l.length, l.reduce((s, p) => s + p[2], 0) / l.length]; });
    // no faster than 9 yards a second, forward from the last reading and back from the next
    // Something huge that is back where it was has hardly walked: people stand all round it, up to twice as far off on one side as on the other, so it only moves for those it couldn't reach.
    const huge = far > 8 && Math.hypot(a[1] - b[1], a[2] - b[2]) < 8, slack = huge ? far * .7 : .8; if (huge && off < far * 1.3) continue;
    for (const [from, l] of [[a, calm], [b, [...calm].reverse()]]) { let q = from; for (const p of l) { const d = Math.hypot(p[1] - q[1], p[2] - q[2]), most = 9 * Math.abs(p[0] - q[0]); if (d > most) { p[1] = q[1] + (p[1] - q[1]) * most / d; p[2] = q[2] + (p[2] - q[2]) * most / d; } q = p; } }
    let q = a; for (const p of calm) { const e = Math.hypot(p[1] - q[1], p[2] - q[2]) < slack ? [p[0], q[1], q[2]] : p; extra.push(q = [e[0], e[1], e[2], a[3], lerp(a[4], b[4], (e[0] - a[0]) / T)]); } }
  return extra.length ? [...rows, ...extra].sort((p, q) => p[0] - q[0]) : rows; };
const units = D.units.map((u, i) => Object.assign({}, u, { i, at: sought(u, i), g: null, show: [u.from, u.died ? u.to : u.to + 1.5], dies: u.died ? u.to : 1e9 }));
for (const u of units) u.g = grid(u.at, 2);
// Blows that throw people. The log has where they were hit and, up to a second and more later, where they came down, now and then with a reading or two on the way: drawn from one
// to the next that goes in bursts. So it is one flight: off at the blow, straight to where they came down. thrown[i] = [[from, to, yards]].
const THROWS = new Set(['Crystal Breaker', 'Tail Sweep', 'Shadow Barrage', 'Forceful Kick', 'Lunar Cascade', 'Charged Shot'].map(S)), LEAPS = /^(?:Charge|Intercept|Intervene|Feral Charge.*|Blink|Shadowstep|Sprint|Dash)$/;
const thrown = raid.map((r, i) => { const g = r.g, rows = r.at, o = [], put = (n, x, z) => { g.x[n] = x; g.z[n] = z; };
  for (const h of D.hurt) { if (h[1] !== i || !THROWS.has(h[3]) || r.dead.some((d) => h[0] >= d[0] - .05 && h[0] < d[1]) || (o.length && h[0] < o[o.length - 1][1] + .1)) continue;
    const j = rows.findLastIndex((a) => a[0] <= h[0] + .12); let e = j; if (j < 0 || h[0] - rows[j][0] > .8) continue;
    while (e < rows.length - 1 && (e === j || rows[e + 1][0] < h[0] + 2) && Math.hypot(rows[e + 1][1] - rows[e][1], rows[e + 1][2] - rows[e][2]) > 9.5 * (rows[e + 1][0] - rows[e][0])) e++;
    const a = rows[j], b = rows[e], far = Math.hypot(b[1] - a[1], b[2] - a[2]); if (e === j || far < 6 || b[0] - h[0] > 2.5 || D.press.some((p) => p[0] === i && LEAPS.test(p[3]) && p[2] > h[0] && p[2] < b[0])) continue;
    const n0 = Math.round((h[0] - A) * HZ), nb = Math.min(N - 1, Math.max(n0 + 4, Math.round((b[0] - A) * HZ))), T = Math.min(nb - n0, Math.round(Math.max(.4, .35 + far / 60) * HZ)), x0 = a[1] - C.x, z0 = C.y - a[2], x1 = b[1] - C.x, z1 = C.y - b[2], n9 = Math.max(0, n0 - 5), from = [g.x[n9], g.z[n9]], n7 = Math.min(N - 1, nb + 6);
    for (let n = n9; n < n0; n++) { const k = (n - n9) / (n0 - n9); put(n, lerp(from[0], x0, k), lerp(from[1], z0, k)); }
    for (let n = n0; n <= nb; n++) { const u = cl((n - n0) / T), k = u * (1.35 - .35 * u); put(n, lerp(x0, x1, k), lerp(z0, z1, k)); }
    for (let n = nb + 1; n < n7; n++) { const k = (n - nb) / (n7 - nb); put(n, lerp(x1, g.x[n7], k), lerp(z1, g.z[n7], k)); }
    o.push([h[0], A + (n0 + T) / HZ, far]); }
  if (o.length) for (let n = 1; n < N; n++) { const s = Math.hypot(g.x[n] - g.x[n - 1], g.z[n] - g.z[n - 1]); g.d[n] = g.d[n - 1] + s; g.v[n] = s * HZ; }
  return o; });
// How far along their flight somebody is, and how far it goes: [0 to 1, yards], or null.
const flight = (i, t) => { const q = thrown[i].find((q) => t > q[0] && t < q[1]); return q ? [(t - q[0]) / (q[1] - q[0]), q[2]] : null; };

// Where somebody looks. The log says it only now and then, and a line from one reading to the next would be a slow spin nobody makes. So they hold still and turn just before the reading that says otherwise; whoever runs looks where they run, and goes on looking there after.
// `also`: [t, angle, far] - an attack at something more than `far` off where they look turns them too. The quick turn itself comes from smooth().
const DEAD = .22 /* 13 degrees: less isn't worth a turn */, off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
function looks(g, rows, fast, also = []) {
  let held = rows.length ? rows[0][3] : 0, since = -99, j = 0, k = 0;
  for (let n = 0; n < N; n++) { const t = A + n / HZ;
    if (g.v[n] > fast && g.d[Math.min(N - 1, n + 8)] - g.d[Math.max(0, n - 8)] > 2.2 /* a side step doesn't turn anybody */) { const q = Math.min(N - 1, n + 2), p = Math.max(0, n - 2); held = Math.atan2(-(g.z[q] - g.z[p]), g.x[q] - g.x[p]); since = t; }
    for (; j < rows.length && rows[j][0] - .25 <= t; j++) if (rows[j][0] > since + .1 && off(rows[j][3], held) > DEAD) held = rows[j][3];
    for (; k < also.length && also[k][0] - .3 <= t; k++) if (since < t && off(also[k][2], held) > also[k][3]) held = also[k][1];
    g.f[n] = held; }
}
for (const u of units) looks(u.g, u.at, 3);
const down = (i, t) => raid[i].dead.some((d) => t >= d[0] && t < d[1]);
const spirit = (i, t) => { const d = raid[i].dead.find((d) => d[3] && t >= d[0] && t < d[3]); return d ? { from: d[0], to: d[3] } : null; };
// How far a priest is in Shadowform, 0 to 1. The log names the form only when it is put on or ends; a shadow priest it says nothing about has been in it since before the pull, until they die.
let veils = null; const shadow = (i, t) => { veils = veils || raid.map((r, i) => { if (r.cls !== 'Priest') return []; const l = D.auras.filter((a) => a[0] === i && a[1] === 'Shadowform').map((a) => [a[2], a[3]]); return l.length || r.spec !== 'Shadow' ? l : [[-99, r.dead.length ? r.dead[0][0] : 1e9]]; }); let k = 0; for (const [a, b] of veils[i]) k = Math.max(k, Math.min(1, (t - a) / .5, (b + .5 - t) / .5)); return k; };

// Seconds since somebody dropped, for as long as the body still lies there; otherwise -1.
const fell = (i, t) => { const d = raid[i].dead.find((d) => t >= d[0] && t < Math.min(d[1], d[0] + 4)); return d ? t - d[0] : -1; };

// ---- lookups ----
const last = (list, t) => { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m] <= t) lo = m + 1; else hi = m; } return lo ? list[lo - 1] : -99; };
const slice = (list, a, b) => { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m][0] < a) lo = m + 1; else hi = m; } const o = []; for (; lo < list.length && list[lo][0] <= b; lo++) o.push(list[lo]); return o; };
const spot = (i, t) => i >= 0 ? at(raid[i].g, t) : at(units[-1 - i].g, t);
const done = (name, u) => D.casts.filter((c) => c[2] === name && c[1] === 'done' && (u === undefined || c[3] === u)).map((c) => c[0]), starts = (name, u) => D.casts.filter((c) => c[2] === name && c[1] === 'start' && (u === undefined || c[3] === u)).map((c) => c[0]);
// When the cast that ended at t began: the last start before it. (Interrupted ones start and never end, so counting along goes wrong.)
const begun = (name, t, u) => { const s = starts(name, u).findLast((q) => q < t); return s !== undefined && t - s < 12 ? s : t - .5; };
const hurtBy = (name, u) => { const s = S(name); return D.hurt.filter((h) => h[3] === s && (u === undefined || h[5] === u)); };
const mean = (hs) => { const p = hs.map((h) => spot(h[1], h[0])); return { x: p.reduce((a, q) => a + q.x, 0) / p.length, z: p.reduce((a, q) => a + q.z, 0) / p.length }; };
// Hits of one ability that landed together: [{ t, hits, x, z }], split when they are more than `gap` seconds or `yards` apart.
const volleys = (name, gap = .4, yards = 1e9, u) => { const o = []; for (const h of hurtBy(name, u)) { const p = spot(h[1], h[0]), q = o.findLast((v) => h[0] - v.t < gap && Math.hypot(v.x - p.x, v.z - p.z) < yards); if (q) { q.hits.push(h); Object.assign(q, mean(q.hits)); } else o.push({ t: h[0], hits: [h], x: p.x, z: p.z }); } return o; };
// Who has a buff or debuff: [{ who, from, to, stacks }]; who >= 0 is a raider, -1 the first enemy, -2 the second.
const auras = (name) => D.auras.filter((a) => a[1] === name).map((a) => ({ who: a[0], from: a[2], to: a[3], stacks: a[6] }));

// ---- where enemies look: at whoever they swing at, and for a moment at whoever they cast on; whoever really travels looks where they go ----
// Every stretch in which an enemy covers ground: [first sample, last, angle at the start]. They turn a moment before they set off.
const TURN = .6, trips = (g) => { const o = []; for (let n = 1; n < N; n++) { if (g.v[n] < 3 || g.v[n] > 60) continue; const q = o[o.length - 1]; if (q && n - q[1] < .4 * HZ) q[1] = n; else o.push([n, n, 0]); } return o.filter((q) => { const a = q[0], b = Math.min(q[1], a + 10); if (Math.hypot(g.x[q[1]] - g.x[a - 1], g.z[q[1]] - g.z[a - 1]) < 4) return false; q[2] = Math.atan2(-(g.z[b] - g.z[a - 1]), g.x[b] - g.x[a - 1]); return true; }); };
function faceUnits() {
  for (const u of units) {
    const swings = D.hurt.filter((h) => h[5] === u.i && h[3] === S('Melee')), aimed = D.casts.filter((c) => c[3] === u.i && c[4] !== null && c[4] >= 0), own = R.fight.facing, ways = trips(u.g), begins = D.casts.filter((c) => c[3] === u.i && c[1] === 'start'), still = D.casts.filter((c) => c[3] === u.i && c[1] === 'done').map((c) => [begins.findLast((s) => s[2] === c[2] && s[0] < c[0] && c[0] - s[0] < 4), c[0]]).filter((q) => q[0]).map((q) => [q[0][0], q[1]]); /* casting: nobody turns to walk off before it is out */ let j = 0, k = 0;
    for (let n = 0; n < N; n++) { const t = A + n / HZ, x = u.g.x[n], z = u.g.z[n], to = (p) => Math.atan2(-(p.z - z), p.x - x); let f = u.g.f[n];
      while (j < swings.length - 1 && swings[j + 1][0] < t + .4) j++;
      while (k < ways.length - 1 && ways[k + 1][0] - TURN * HZ <= n) k++;
      const w = swings[j], way = ways[k] && n >= ways[k][0] - TURN * HZ && !(n < ways[k][0] && still.some((q) => t >= q[0] && t <= q[1] + .1)) ? ways[k] : null, going = way && n <= way[1], nigh = w && Math.abs(w[0] - t) < .4, came = way ? A + way[1] / HZ : -99;
      if (w && (nigh || !going && Math.abs(w[0] - t) < 6 && (w[0] > came || t > w[0] && w[0] > came - .4))) f = to(at(raid[w[1]].g, t)); else if (going && n < way[0]) f = way[2]; else if (way && (going || t - came < 6) || u.g.v[n] > 3) { const m = way && !going ? way[1] : n, q = Math.min(N - 1, m + 3), p = Math.max(0, m - 3); f = Math.hypot(u.g.x[q] - u.g.x[p], u.g.z[q] - u.g.z[p]) > .2 ? Math.atan2(-(u.g.z[q] - u.g.z[p]), u.g.x[q] - u.g.x[p]) : f; }
      const c = aimed.find((q) => t > q[0] - .5 && t < q[0] + .5); if (c) f = turn(f, to(at(raid[c[4]].g, t)), R.env(t, c[0] - .5, c[0] - .15, c[0] + .2, c[0] + .5));
      const v = own && own(u.i, t, { x, z, f, v: u.g.v[n] }); u.g.f[n] = v === undefined || v === null ? f : v; }
    smooth(u.g.f, .25);
  }
}
// ---- cast bars: everything the enemies start and finish, unless the fight lists its own ----
function castBars() { const o = [], open = {}; for (const c of D.casts) { const k = c[3] + c[2]; if (c[1] === 'start') open[k] = c; else if (open[k] && c[0] - open[k][0] > .25) { o.push({ unit: c[3], name: c[2], from: open[k][0], to: c[0] }); delete open[k]; } } for (const p of D.press) if (p[0] < 0 && p[6] === 1) o.push({ unit: -1 - p[0], name: p[3], from: p[1], to: p[2], channel: true }); return o; }

raid.forEach((r, i) => { let w = 1e9; for (const p of D.press) if (p[0] === i) w = Math.min(w, p[1]); for (const h of D.hits) if (h[1] === i) { w = Math.min(w, h[0]); break; } for (const h of D.heals) if (h[1] === i) { w = Math.min(w, h[0]); break; } r.wake = w; });
const own = raid.map((_, i) => D.hits.filter((h) => h[1] === i && !(h[4] & 2) && h[4] < 4).map((h) => h[0])), healed = raid.map((_, i) => D.heals.filter((h) => h[1] === i).map((h) => h[0]));

// `outposts` in a fight names enemies that stand off to the side (statues on the walls). The camera leaves out raiders who went over to one, as long as most of the raid is elsewhere.
let outposts = []; const mid3 = (a) => a.sort((p, q) => p - q)[a.length >> 1], strays = (l, n) => { const x = mid3(l.map((r) => r.g.x[n])), z = mid3(l.map((r) => r.g.z[n])), o = l.filter((r) => Math.hypot(r.g.x[n] - x, r.g.z[n] - z) > 22 && outposts.some((u) => Math.hypot(r.g.x[n] - u.g.x[n], r.g.z[n] - u.g.z[n]) < 22)); return o.length * 2 < l.length ? o : []; };
// The ground everybody covers, seen turned by `yaw` (the way the camera looks from): over the whole pull, and closing in on where people are now.
function boxes(yaw) {
  const DX = Math.cos(yaw), DZ = -Math.sin(yaw), end = Math.round((LEN - A) * HZ), main = R.fight.bars.map((i) => units[i]);
  const box = (a, b, all) => { const o = [1e9, -1e9, 1e9, -1e9], put = (g, n, m) => { const u = g.x[n] * DZ - g.z[n] * DX, v = g.x[n] * DX + g.z[n] * DZ; o[0] = Math.min(o[0], u - m); o[1] = Math.max(o[1], u + m); o[2] = Math.min(o[2], v - m); o[3] = Math.max(o[3], v + m); }; for (let n = a; n <= b; n += 4) { const t = A + n / HZ; const l = raid.filter((r, i) => (all || !down(i, t) || spirit(i, t)) && Math.hypot(r.g.x[n], r.g.z[n]) < 95), off = outposts.length && l.length ? strays(l, n) : []; for (const r of l) if (!off.includes(r)) put(r.g, n, 1); for (const u of main) if (t >= u.show[0] - 1 && t <= u.show[1] + 2) put(u.g, n, 5); } if (o[0] > o[1]) return [-20, 20, -20, 20]; return o; };
  const whole = box(3 * HZ, end), close = box(end, end, true) /* the dead too, for when it is over */, tight = []; for (let n = 0; n < N; n += 5) tight.push(box(Math.min(n, end), Math.min(n, end)));
  for (let p = 0; p < 3; p++) { const o = tight.map((q) => q.slice()); tight.forEach((q, i) => { for (let k = 0; k < 4; k++) { let s = 0; for (let j = -4; j <= 4; j++) s += o[cl(i + j, 0, o.length - 1)][k]; q[k] = s / 9; } }); }
  return { DX, DZ, at(t, fit) { const u = cl((t - A) * HZ / 5, 0, tight.length - 1), i = u | 0, a = tight[i], b = tight[Math.min(i + 1, tight.length - 1)]; return whole.map((w, k) => lerp(w, lerp(a[k], b[k], u - i), fit)).map((v, k) => lerp(v, close[k], ease((t - LEN - .15) / 1.5))); } };
}

// ---- poses: a model's own acts, played at the times the fight lists for each enemy ----
// R.models[name] = { reach, tall, rest(t, b) -> pose, acts: { act: { times, loop, pose(p, s, len) } }, build(T, K) -> { root, pose(p) } }
const mix = (p, q, k) => { if (k > 0) for (const n in q) p[n] = lerp(p[n] || 0, q[n], k); };
const span = (m, a) => { const x = m.acts[a.act]; return x.loop ? [0, a.to - a.t] : [x.times[0] - .1, x.times[x.times.length - 1] + .4]; };
const actsAt = (u, t) => { const m = R.models[u.model]; return u.acts.filter((a) => { const w = a.w || (a.w = span(m, a)); return t >= a.t + w[0] - .4 && t <= a.t + w[1] + .4; }); };
const pose = (u, t, b) => { const m = R.models[u.model], p = m.rest(t + u.i * .7, b); for (const a of actsAt(u, t)) m.acts[a.act].pose(p, t - a.t, a.to ? a.to - a.t : 0, mix); return p; };
// The same for the flat pictures: which one fits this moment.
const picture = (u, t, b) => { const sp = R.sprites[u.model], m = R.models[u.model]; let best = null; for (const a of actsAt(u, t)) { const x = m.acts[a.act], s = t - a.t, w = a.w; if (s < w[0] || s > w[1] || !sp.sets[a.act]) continue; if (!best || (x.rank || 0) >= (best.x.rank || 0)) best = { x, s, set: sp.sets[a.act] }; }
  if (best) { const q = best.set.times, n = q.length; if (best.x.loop) return best.set.from + Math.floor(((best.s / best.x.loop) % 1 + 1) % 1 * n); let k = 0; for (let i = 1; i < n; i++) if (Math.abs(q[i] - best.s) < Math.abs(q[k] - best.s)) k = i; return best.set.from + k; }
  const w = sp.sets.walk, i = sp.sets.idle, ph = (v, q) => q.from + Math.floor(((v % 1) + 1) % 1 * q.times.length); return b.v > 1.2 && w ? ph(b.d / (m.stride || 10), w) : ph(t / (m.idle || 3.3), i); };

// Nobody can swing, shoot or cast at something behind them. Somebody running away who still attacks turned round for a moment, so they do here:
// to where the log says they looked, and never further off the target than the game allows.
const ROUND = new Set(['Consecration', 'Fan of Knives', 'Thunder Clap', 'Whirlwind', 'Blade Flurry', 'Sweeping Strikes', 'Hurricane', 'Blizzard', 'Volley', 'Explosive Trap', 'Immolation Trap', 'Fire Nova', 'Magma Totem', 'Searing Totem', 'Retribution Aura', 'Thorns', 'Arcane Explosion', 'Holy Nova', 'Swipe', 'Starfall', 'Lightning Shield', 'Rain of Fire', 'Hellfire']), REACH = 1.35; // 77 degrees either way: the game takes up to 90
const cast = raid.map(() => new Map()); for (const p of D.press) if (p[0] >= 0 && p[4] !== 4) { const m = cast[p[0]]; if (!m.has(p[3])) m.set(p[3], []); m.get(p[3]).push(p[2]); }
// their attacks: [t, where they looked then, where the target was, how far off that may be]
const aims = (r, i) => { const turns = []; for (const h of D.hits) { if (h[1] !== i || h[4] & 2 || h[4] > 3 || ROUND.has(D.spells[h[6]])) continue; const c = cast[i].get(D.spells[h[6]]), at0 = c ? last(c, h[0] + .05) : h[0], t = c && h[0] - at0 < 3 ? at0 : h[0], p = at(r.g, t), e = at(units[h[7]].g, t); if (Math.hypot(e.x - p.x, e.z - p.z) < .7) continue; const row = r.at.reduce((a, q) => Math.abs(q[0] - t) < Math.abs(a[0] - t) ? q : a), to = Math.atan2(p.z - e.z, e.x - p.x), off = (a) => Math.atan2(Math.sin(a - to), Math.cos(a - to)), said = Math.abs(row[0] - t) < .12 ? row[3] : p.f; turns.push([t, to + cl(off(said), -REACH, REACH), to, REACH]); } return turns.sort((a, b) => a[0] - b[0]); };
raid.forEach((r, i) => { looks(r.g, r.at, 3.5, aims(r, i)); smooth(r.g.f, .3); });
function faceTargets() {
  raid.forEach((r, i) => { const turns = aims(r, i), f0 = Float32Array.from(r.g.f); for (const [t, f, to] of turns) for (let n = Math.max(0, Math.floor((t - .22 - A) * HZ)); n <= Math.min(N - 1, Math.ceil((t + .24 - A) * HZ)); n++) { const k = R.env(A + n / HZ, t - .2, t - .06, t + .08, t + .24), now = r.g.f[n], o = Math.atan2(Math.sin(f0[n] - to), Math.cos(f0[n] - to)); if (Math.abs(o) > REACH) r.g.f[n] = turn(now, f, k); }
  });
}

// Druids and shamans change shape. What somebody is now, unless it is what their spec looks like anyway: [the form's name, its body, since when].
const SHAPES = { 'Cat Form': 'cat', 'Bear Form': 'bear', 'Dire Bear Form': 'bear', 'Moonkin Form': 'owl', 'Ghost Wolf': 'wolf' }, shapes = raid.map((r, i) => D.auras.filter((a) => a[0] === i && SHAPES[a[1]] && SHAPES[a[1]] !== r.body && a[3] - a[2] > .3).sort((a, b) => a[2] - b[2]));
const shape = (i, t) => { const a = shapes[i].findLast((q) => t >= q[2] && t < q[3]); return a ? [a[1], SHAPES[a[1]], a[2], a[3]] : null; };
const F = R.fight = { shape, flight, D, LEN, A, B, C, S, raid, units, at, spot, down, spirit, shadow, fell, last, slice, done, starts, begun, hurtBy, volleys, auras, mean, boxes, own, healed, pose, picture, hash,
  bars: [0], room: {}, hue: {}, casts: null, marks: [], shakes: [], lift: () => 0, aloft: () => 0 /* yards a raider hangs in the air (raider, t) */, inside: () => false /* hidden in something, in 3D */, sight: () => 0 /* how high up the camera has to see over them */, seen: () => 1 /* how much of an enemy can be seen (unit, t): 0 = gone for now, with its plate and ring */, fades: [], tint: () => null, effects: () => {} };
// Every cast of a boss gets a bar, whether its fight lists it or not. One that never went off ends where a raider's kick, shock or the like fell into it (`cut`),
// or else with the boss's next cast (`end`), at most after its usual time.
const STOPS = /^(Kick|Pummel|Shield Bash|Skull Bash|Counterspell|Earth Shock|Wind Shear|Silence|Spell Lock|Rebuke)$/;
function moreCasts() {
  const l = F.casts.map((q) => ({ ...q })), begins = D.casts.filter((c) => c[1] === 'start' && units[c[3]] && units[c[3]].main), went = new Map(), usual = {};
  for (const c of begins) { const k = c[3] + c[2], next = begins.find((q) => q[0] > c[0] && q[3] === c[3] && q[2] === c[2]), e = D.casts.find((q) => q[1] === 'done' && q[3] === c[3] && q[2] === c[2] && q[0] >= c[0] && q[0] < c[0] + 12 && !(next && q[0] >= next[0])); if (e) { went.set(c, e[0]); usual[k] = Math.max(usual[k] || 0, e[0] - c[0]); } }
  for (const c of begins) { let q = l.find((b) => b.unit === c[3] && b.name === c[2] && Math.abs(b.from - c[0]) < .35); const e = went.get(c); if (e !== undefined) { if (!q && e - c[0] > .25) l.push({ unit: c[3], name: c[2], from: c[0], to: e }); continue; }
    const len = q ? q.to - q.from : usual[c[3] + c[2]]; if (!(len > .25)) continue; if (!q) l.push(q = { unit: c[3], name: c[2], from: c[0], to: c[0] + len });
    const stop = D.press.find((p) => p[0] >= 0 && p[4] !== 3 && STOPS.test(p[3]) && p[2] > c[0] + .15 && p[2] < c[0] + Math.max(len, 1) + .2 && !D.hits.some((h) => h[1] === p[0] && Math.abs(h[0] - p[2]) < .3 && D.spells[h[6]] === p[3] && h[7] !== c[3])), then = begins.find((b) => b[0] > c[0] + .05 && b[3] === c[3]);
    if (stop) q.end = q.cut = stop[2]; else if (!q.channel && then) q.end = Math.min(q.to, then[0]); }
  return l;
}
F.start = () => { // after fights/<id>/fight.js has been read
  const f = R.setup(F) || {}; Object.assign(F, f); F.bars = F.bars.filter((i) => units[i]); outposts = units.filter((u) => (f.outposts || []).includes(u.name)); if (!F.casts) F.casts = castBars();
  // A pull that ended early never saw some of it: a fight gives those things the time 1e9, and they are dropped here.
  const came = (t) => t > -1e3 && t < LEN + 60; F.marks = F.marks.filter((q) => came(q.from) && q.from < LEN).map((q) => ({ ...q, to: q.to < LEN ? q.to : LEN })); F.shakes = F.shakes.filter((q) => came(q.t)); F.casts = F.casts.filter((q) => came(q.from) && q.to > q.from); F.casts = F.casts.map((q) => ({ ...q, to: Math.min(q.to, LEN + 5) }));
  for (const u of units) { const q = (F.unit && F.unit(u)) || (u.i ? null : {}); u.hide = !q || u.idle && !(q.model); if (q && q.acts) q.acts = q.acts.filter((a) => came(a.t)); Object.assign(u, { model: Object.keys(R.models)[0], scale: 1, acts: [] }, q || {}); if (!u.hide && R.models[u.model] && R.models[u.model].acts.die && u.dies < 1e8 && !u.acts.some((a) => a.act === 'die')) u.acts = [...u.acts, { act: 'die', t: u.dies, w: [0, 99] }]; const m = R.models[u.model]; u.tall = (m ? m.tall : 6) * u.scale; u.reach = (m ? m.reach : 6) * u.scale; u.main = F.bars.includes(u.i); if (u.dies < 1e8) u.show[1] = u.dies + (u.main ? 99 : 1.6); }
  for (const i of F.bars) if (!D.kill && units[i].dies > 1e8) units[i].show[1] = 1e9; else if (units[i].dies > 1e8 && units[i].to > LEN - 12) units[i].show[1] = 1e9;
  for (const i of F.bars) if (units[i].from < 8) units[i].show[0] = -99;
  F.casts = moreCasts(); faceUnits(); faceTargets();
};
F.here = (u, t) => !u.hide && t >= u.show[0] && t <= u.show[1];
})(globalThis.REPLAY);
