// How the teammates get about, for every boss: to the place the log (or the boss's file) has for them, round what is bad on the floor, to the enemy they hit with a weapon; and how they stand once they are there.
// No search for a way: they go straight, or along the edge of what is in between. If that gets them nowhere for a second, they walk through it, as long as it is a patch that only hurts who stands in it
// (`cross: true` in a boss's dangers(); anything else there only after 5 seconds without a way), and never through what round() gives, traps above all.
//   go(m, l, t, dt, heed, round, won) moves raider m on by one step; l = their place { x, z, f } just now. near(m, u) = enemy u is in reach of their weapon, or not far out of it. aim(m, u, t) = whom the hit meant for u really goes to, -1 = nobody, they are too far away from everyone.
//   m.x, m.z = where they stand, m.ox, m.oz = how far from their place they want to be (a boss's file may push that), m.on = the enemy they hit, m.seat = while they go to that one by themselves, m.wade = until when they walk through patches, m.still = they have arrived.
(function (G) {
'use strict';
const PI = Math.PI, AWAY = 3.5 /* yards past their reach at which a weapon no longer hits: a log's places are off by some */, KEEPS = 6 /* seconds they stay with an enemy they ran to */, LATE = .8 /* seconds until they run after a boss; after an add at once */, RUN = 7, TURNS = [0, .6, -.6, 1.05, -1.05, 1.4, -1.4], ROUND = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 9].map((k) => k * PI / 9);
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

G.steps = (g, b, { units, raid, F }) => {
  const R = REPLAY, { lerp, hash } = R, arm = (u) => g.reach({}, u), gap = (p, u) => { const s = g.state(units[u], g.t); return Math.hypot(s.x - p.x, s.z - p.z) - arm(u); }, hot = (h, i) => !h.bad.includes(i) && (h.only === undefined || h.only === i);
  const near = (m, u) => gap(m, u) < AWAY;
  function aim(m, u, t) {
    m.want = t; if (near(m, u)) { if (!m.seat) { m.on = u; m.since = t; } return u; }
    if (!(m.on >= 0 && g.up(units[m.on]) && t < m.since + KEEPS)) { m.on = u; m.since = t; }
    return near(m, m.on) ? m.on : -1;
  }
  // Is a place free of all that is bad? Patches don't count for who is walking through them.
  const free = (m, x, z, heed, round, wade) => !heed.some((h) => { if (!hot(h, m.i) || wade && (h.cross || m.all)) return false; const q = h.from ? h.from(x, z) : h.q; return Math.hypot(x - q.x, z - q.z) < h.r + .3; }) && !round.some((h) => !h.free.includes(m.i) && Math.hypot(x - h.q.x, z - h.q.z) < h.r);
  const safe = (m, heed) => !heed.some((h) => { if (!hot(h, m.i) || h.from) return false; const d = Math.hypot(m.x - h.q.x, m.z - h.q.z); return d < h.r - .3; });
  // Beside the enemy they hit, when their own place is too far from it or in something bad: where they come from if it is free there, else the nearest free place round it, not in front of a boss.
  function seat(m, l, t, dt, heed, round) {
    const u = m.on, role = raid[m.i].role, on = (role === 'melee' || role === 'tank' && !g.tank) && u >= 0 && t >= 0 && t < (m.want || -9) + 3 && g.up(units[u]) && arm(u) > 0; if (!on) { m.seat = null; m.far = 0; return null; }
    m.far = gap(m, u) > 1 ? (m.far || 0) + dt : 0; const home = gap(l, u) < (m.seat ? -.3 : 1.5) && free(m, l.x, l.z, heed, round); if (home || !m.seat && m.far < (units[u].live ? .1 : LATE)) { m.seat = null; return null; }
    const s = g.state(units[u], t), put = (a, r) => ({ x: s.x + Math.cos(a) * r, z: s.z - Math.sin(a) * r }), ok = (a, r, front) => { const p = put(a, r), [x, z] = b.keep(p.x, p.z, 1.5); return (front || role === 'tank' || Math.abs(turn(a - s.f)) > 1.2) && Math.hypot(x - p.x, z - p.z) < .5 && free(m, p.x, p.z, heed, round); };
    const close = Math.max(2, arm(u) - 1.5), long = arm(u) + 2.6; /* when he stands in the middle of something bad: as far off as a weapon still hits */ let a = m.seat ? m.seat.a : Math.atan2(-(m.z - s.z), m.x - s.x), r = m.seat ? m.seat.r : close;
    if (!m.seat || m.seat.u !== u || !ok(a, r, true)) { let got; for (const [q, front] of [[close], [close, true], [long], [long, true]]) { const k = ROUND.find((k) => ok(a + k, q, front)); if (k !== undefined) { got = { a: a + k, r: q }; break; } } if (!got) { m.seat = null; return null; } ({ a, r } = got); m.best = undefined; }
    m.seat = { u, a, r }; return { ...l, ...put(a, r), f: Math.atan2(-(s.z - m.z), s.x - m.x) };
  }
  // Back to their place from wherever they were pushed
  function back(m, l, t, dt, heed, round) {
    const o = Math.hypot(m.ox, m.oz); if (!o) { m.best = undefined; return; } if (m.still && !m.seat && !(m.wade > t) && o < 15 && !free(m, l.x, l.z, heed, round)) return; /* no use in creeping up to it while it is bad there */ if (m.wade > t && free(m, l.x + m.ox, l.z + m.oz, heed, round) && m.waded) { m.wade = 0; m.waded = false; } const wade = m.wade > t; if (wade && !free(m, l.x + m.ox, l.z + m.oz, heed, round)) m.waded = true;
    if (!(t - m.tried < .2)) m.best = undefined; m.tried = t;
    if (m.best === undefined || o < m.best - .3 || o > m.best + 1) { m.best = o; m.gain = t; if (!wade) m.slow = t; }
    const step = Math.min(o, (m.seat || wade ? RUN : 5) * dt), ux = -m.ox / o, uz = -m.oz / o;
    for (const k of TURNS) { if (k && o < 1) break; const a = k * (m.hand || 1), c = Math.cos(a), s = Math.sin(a), x = m.ox + (ux * c - uz * s) * step, z = m.oz + (ux * s + uz * c) * step; if (!free(m, l.x + x, l.z + z, heed, round, wade)) continue; if (k) m.hand = a < 0 ? -1 : 1; m.ox = x; m.oz = z; break; }
    if (!wade && o > 1 && t - m.gain > 1 && free(m, l.x, l.z, heed, round)) { m.all = t - m.slow > 5; m.wade = t + 4; m.waded = false; m.gain = t; } // no way round. Nor through patches for 5 seconds: through whatever it is, but for what round() gives
  }
  function go(m, l, t, dt, heed, round, won) {
    const i = m.i, was = m.seat; if (m.lure && (t > m.lure.to || m.lure.q.shut)) m.lure = null; if (m.wx === undefined) { m.wx = m.x; m.wz = m.z; } const own = won ? null : seat(m, l, t, dt, heed, round); if (own) l = own;
    if (own || was || m.lure) { m.ox = m.wx - l.x; m.oz = m.wz - l.z; } // they go from where they are: their place may be running the other way, or be another one now
    if (m.fly) { if (t < m.fly.t + 1.2) { m.ox += m.fly.x * dt; m.oz += m.fly.z * dt; } else m.fly = null; }
    let wx = 0, wz = 0, run = false; const cx = l.x + m.ox, cz = l.z + m.oz;
    if (m.lure) { wx = m.lure.q.x - cx; wz = m.lure.q.z - cz; run = true; }
    else for (const h of heed) { if (h.only !== undefined && h.only !== i || m.wade > t && (h.cross || m.all)) continue; const q = h.from ? h.from(cx, cz) : h.q; let dx = cx - q.x, dz = cz - q.z, d = Math.hypot(dx, dz); if (d < .1) { dx = Math.cos(i * 2.4); dz = Math.sin(i * 2.4); d = 1; } if (h.bad.includes(i)) { if (!h.cross /* one that lasts just doesn't bother them */ && d > h.r * .45 && d < 40) { wx -= dx / d; wz -= dz / d; run = true; } } else if (d < h.r) { const e = b.edge(cx, cz); dx /= d; dz /= d; const k = e ? dx * e[0] + dz * e[1] : 0; if (k > 0) { /* along the wall, not into it */ dx -= e[0] * k; dz -= e[1] * k; if (Math.hypot(dx, dz) < .3) { const side = m.fled && t < m.fled.t + .3 ? m.fled.z * e[0] - m.fled.x * e[1] < 0 ? -1 : 1 : i % 2 ? 1 : -1; dx -= e[1] * side; dz += e[0] * side; } } wx += dx; wz += dz; run = true; } }
    if (run) {
      // Between two bad things they keep the way they have taken, or they would run to and fro.
      let n = Math.hypot(wx, wz) || 1; wx /= n; wz /= n; if (!m.lure) { if (m.fled && t < m.fled.t + .3) { wx += m.fled.x * .8; wz += m.fled.z * .8; n = Math.hypot(wx, wz) || 1; wx /= n; wz /= n; } m.fled = { t, x: wx, z: wz }; } const v = m.lure ? Math.min(m.lure.v || 8, n / (dt || 1)) : 8 /* an errand ends at its place, not past it */; m.ox += wx * v * dt; m.oz += wz * v * dt; m.best = undefined;
    } else if (!m.fly && !(m.fled && t < m.fled.t + .5)) back(m, l, t, dt, heed, round);
    let x = l.x, z = l.z;
    if (m.ox || m.oz) {
      if (!m.fly) for (const h of round) if (!(m.lure && m.lure.q === h.q) && !h.free.includes(i)) { const dx = l.x + m.ox - h.q.x, dz = l.z + m.oz - h.q.z, d = Math.hypot(dx, dz) || .01; if (d < h.r) { const k = Math.min(h.r - d, 14 * dt), s = run && d < h.r - .1 ? 5 * dt : 0; m.ox += dx / d * k - dz / d * s; m.oz += dz / d * k + dx / d * s; } }
      x = l.x + m.ox; z = l.z + m.oz; const [X, Z] = b.keep(x, z, 1.5, l); if (X !== x || Z !== z) { x = X; z = Z; m.ox = x - l.x; m.oz = z - l.z; }
    }
    stand(m, l, x, z, t, dt, heed);
  }
  // Where they want to be (x, z) is never quite still: the log's places shake, and so does the edge of what they keep out of. So once there, they stand until it is more than a short step away.
  function stand(m, l, x, z, t, dt, heed) {
    const k = Math.min(1, dt * 3), q = dt || 1e-3; m.gx1 = lerp(m.gx1 || 0, (x - m.wx) / q, k); m.gz1 = lerp(m.gz1 || 0, (z - m.wz) / q, k); const far = Math.hypot(x - m.wx, z - m.wz); m.wx = x; m.wz = z;
    const o = Math.hypot(x - m.x, z - m.z); if (m.still && (o > .8 || o > .1 && !safe(m, heed))) m.still = false; let nx = m.x, nz = m.z;
    if (!m.still) { const s = Math.min(o, far + RUN * dt); if (o > .001) { nx += (x - m.x) / o * s; nz += (z - m.z) / o * s; } if (o - s < .1 && Math.hypot(m.gx1, m.gz1) < .8) m.still = true; }
    const step = Math.hypot(nx - m.x, nz - m.z), v = step / q; m.v = m.still ? lerp(m.v, 0, Math.min(1, dt * 12)) : lerp(m.v, Math.min(v, 14), Math.min(1, dt * 12)); m.d += Math.min(step, 1); m.ran = m.still ? 0 : (m.ran || 0) + step; // a step aside doesn't turn them
    const f = m.ran > 2 && m.v > 2.5 && step > .001 ? Math.atan2(-(nz - m.z), nx - m.x) : looks(m, l, t, nx, nz); m.f = R.turn(m.f, f, Math.min(1, dt * (m.glance ? 5 : 12))); m.x = nx; m.z = nz;
  }
  // Somebody who stands looks at the enemy they hit, or the boss. With nothing to do for a while they glance about now and then: to where they go next if that is known, to one side if not.
  function looks(m, l, t, x, z) {
    m.glance = false; const u = m.on >= 0 && g.up(units[m.on]) ? m.on : 0; if (!g.up(units[u])) return l.f; const s = g.state(units[u], t), f = Math.hypot(s.x - x, s.z - z) > 1 ? Math.atan2(-(s.z - z), s.x - x) : l.f;
    if (t - m.last < 1.6 || m.next < 1 || raid[m.i].role === 'tank') return f;
    const len = 4 + hash(m.i * 1.7) * 3, n = Math.floor(t / len + m.i * .37), at = (t / len + m.i * .37 - n) * len; if (at > 1.1 || hash(n + m.i * 3.1) < .35) return f; m.glance = true;
    if (!b.seat && !m.seat && t > 0) { const p = F.at(raid[m.i].g, t + 3), q = F.at(raid[m.i].g, t); if (Math.hypot(p.x - q.x, p.z - q.z) > 5) return Math.atan2(-(p.z - q.z), p.x - q.x); }
    return f + (hash(n * 1.3 + m.i) < .5 ? -1 : 1) * (.5 + hash(n + m.i * .7) * .6);
  }
  return { go, aim, near };
};
})(globalThis.GAME = globalThis.GAME || {});
