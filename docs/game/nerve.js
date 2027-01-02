// How much the others who do damage dare: with enough healers they stay in until the last moment and take what a healer can mend, with too few they play it safe.
// G.nerve(g, s) gives sim.js: bears(i, h, t) = raider i stays in danger h for now, place(i, l, t, dt) = where they stand instead of where the log has them, tick(t), reset().
// g.nerve = 0 (as careful as can be) to 1 (as bold as it gets). It is worked out anew all the time: healers who live against what the fight does (g.need, healing.js), and less of it while raiders or a tank are low.
// A boss's file says what can be dared, in an entry of its dangers():
//   dare: { at: when it lands } they leave so that they are just out of it by then; with n and by (how much, what) one of them now and then cuts it too fine and is hit, within r yards; far = thrown that many yards
//   dare: { soak: what a moment in it costs } they stand in it until their health is too low for another; with every and by it is done here, within r yards, else the boss's file does it
//   key: the same thing all along, if q isn't.
// Without dare they get out at once, as they do from what kills.
// And stay(t) among what its sim() gives back = { key, from, at, r, n, by, drag, bad } while everybody in the log is running from the boss though nothing has landed yet: the bold ones don't run yet, and hit on. drag: yards a second they are pulled at, out(i) = where raider i runs to, if not to the log's place, off(i) = they run now.
(function (G) {
'use strict';
const HEALS = 800 /* what a healer can do a second, as MOST in healing.js */, FEW = 1, ENOUGH = 1.6, RUN = 8, AWAY = 5 /* out of a pull, with jumps */, SLIP = .14, LAST = .2;
G.nerve = (g, { raid, me, units, boss, roll, wide }) => {
  const F = g.F, { cl, lerp } = REPLAY, fights = (i) => i !== me && /melee|ranged/.test(raid[i].role), share = (i) => g.H.share(i), dist = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  // What each of them does a second while they are at it
  const does = raid.map(() => 0); for (const h of g.plan.hits) if (h[0] <= g.plan.len) does[h[1]] += h[2] / g.plan.len;
  let known, held, slips, next = 0; g.nerve = 0;
  const reset = () => { known = raid.map(() => new Map()); held = raid.map(() => null); slips = []; next = -99; g.nerve = 0; };
  const feel = () => {
    const l = raid.map((_, i) => i).filter((i) => !g.H.dead(i)), heal = l.filter((i) => raid[i].role === 'healer').length, tanks = l.filter((i) => raid[i].role === 'tank').map(share), rest = l.filter((i) => raid[i].role !== 'tank').map(share), n = g.need;
    if (heal < 2 || !rest.length) return 0; const all = (Math.max(n.tanks, g.tank ? 500 : 0) + n.rest) * n.fit;
    return cl((heal * HEALS / all - FEW) / (ENOUGH - FEW)) * cl((rest.reduce((a, b) => a + b, 0) / rest.length - .5) / .2) * (tanks.length ? cl((Math.min(...tanks) - .15) / .2) : 1);
  };
  const note = (i, key, make) => { let q = known[i].get(key); if (!q) known[i].set(key, q = make()); return q; };
  const early = (most, n) => lerp(most, LAST, Math.sqrt(g.nerve)) * (.7 + Math.random() * .6), slip = (i, d) => d.n && Math.random() < SLIP * g.nerve && share(i) - d.n / raid[i].max > .25;
  function bears(i, h, t) {
    const d = h.dare; if (!d || !fights(i) || h.bad.includes(i)) return false; const m = g.mates[i], key = d.key || h.q, w = held[i]; if (w && w.key === key) return !w.done;
    if (d.at !== undefined) {
      if (!g.nerve && !known[i].has(key)) return false;
      const q = note(i, key, () => { const o = { left: early(1.5) }; if (slip(i, d)) { o.left = -.35; slips.push({ i, d, q: h.q }); } return o; }); if (q.go) return false;
      const p = h.from ? h.from(m.x, m.z) : h.q; if (t < d.at - Math.max(0, h.r - dist(m, p)) / RUN - q.left) return true; q.go = true; return false;
    }
    if (!g.nerve) return false; const low = lerp(1, .5, g.nerve) + d.soak / raid[i].max, q = note(i, key, () => ({ next: t + (d.every || 1) * .9 }));
    if (q.out) { if (!m.melee || share(i) < Math.min(.97, low + .2)) return false; q.out = false; q.next = t + (d.every || 1) * .9; } // who shoots has no reason to go back in, who swings has
    if (share(i) < low) { q.out = true; return false; }
    if (d.every && t >= q.next && dist(m, h.q) < d.r) { q.next = t + d.every; g.H.hurt(i, d.soak * (.74 + Math.random() * .26), d.by); } return true;
  }
  // Those who cut it too fine
  function tick(t) {
    if (t >= next) { next = t + .5; g.nerve = g.over ? 0 : feel(); }
    slips = slips.filter((s) => { const { i, d, q } = s, m = g.mates[i]; if (t < d.at) return true; if (!m.dead && !g.over && dist(m, q) < d.r) { g.H.hurt(i, d.n * (.74 + Math.random() * .26), d.by); if (d.far && !m.dead) { const k = d.far / (dist(m, q) || 1); m.fly = { t, x: (m.x - q.x) * k, z: (m.z - q.z) * k }; } } return false; });
  }
  // The blows the log has none of, because its raid had run already
  function hits(i, t, w) { const m = g.mates[i], far = dist(m, g.boss); if (t < w.blow || m.last > t - 1.5 || m.next < .5 || far > (m.melee ? wide + .5 : 38) || !g.up(units[0])) return; const step = m.melee ? 1.3 : 2; w.blow = t + step; g.swing(i, 0, Math.round(does[i] * step * roll())); }
  // The shortest way out of it with no pillar, wall or other danger in it: [where the log has them when it lands] first, then any.
  function exit(w, D, b, r, near, others) { // near: how many yards more they run to go out on D's side, for each radian
    const to = Math.atan2(D.z - w.z, D.x - w.x), from = Math.atan2(w.z - b.z, w.x - b.x); let best = null, low = 1e9;
    for (let k = -1; k < 16; k++) { const a = k < 0 ? to : from + k * Math.PI / 8, ux = Math.cos(a), uz = Math.sin(a); let far = 0, bad = 0; for (; far < r * 2 + 4; far++) { const x = w.x + ux * far, z = w.z + uz * far, [X, Z] = boss.keep(x, z, 1.5); if (Math.hypot(X - x, Z - z) > .3 || others.some((h) => Math.hypot(h.q.x - x, h.q.z - z) < h.r)) bad += 20; if (Math.hypot(x - b.x, z - b.z) > r) break; } const cost = far + bad + near * Math.abs(Math.atan2(Math.sin(a - to), Math.cos(a - to))) - (k < 0 ? 2 : 0); if (cost < low) { low = cost; best = { ux, uz, far }; } } return best;
  }
  function place(i, l, t, dt) {
    const s = boss.stay && !g.over ? boss.stay(t) : null, m = g.mates[i]; let w = held[i]; const end = () => { if (w && !w.done) { if (t >= w.at && !m.dead && dist(m, g.boss) < w.r) g.H.hurt(i, w.n * (.74 + Math.random() * .26), w.by); /* didn't make it */ w.done = true; m.ox = m.wx - l.x; m.oz = m.wz - l.z; } return l; };
    if (!s || m.dead) { end(); if (!s) held[i] = null; return l; } if (w && w.key !== s.key) w = held[i] = null;
    if (!w) { if (!fights(i) || !g.nerve || s.bad.includes(i) || m.lure || m.root > t || m.wx === undefined || t > s.from + 1) return l; w = held[i] = { key: s.key, at: s.at, r: s.r, n: s.n, by: s.by, x: m.wx, z: m.wz, blow: t + .5, left: early((s.at - s.from) * 1.2) }; m.ox = m.oz = 0; }
    if (w.done || m.lure) return end();
    w.x = m.wx; w.z = m.wz; m.ox = m.oz = 0; /* pushed aside by something else meanwhile */ const b = g.boss; if (t >= (w.look || 0)) { w.look = t + .25; w.way = exit(w, s.out ? s.out(i) : F.at(raid[i].g, s.at), b, s.r + .6, s.out ? 6 : 0, boss.dangers(t).filter((h) => !h.dare && !h.from && (h.only === undefined || h.only === i))); } const { ux, uz } = w.way, far = w.go ? s.r + .6 - dist(w, b) : w.way.far, d = dist(w, b) || 1;
    if (!w.go && (t > s.at - far / AWAY - w.left || share(i) < .3 || s.off && s.off(i))) w.go = true;
    if (w.go) { m.on = -1; m.seat = null; /* nobody to run back to just now (steps.js) */ if (far <= 0) return end(); w.x += ux * AWAY * dt; w.z += uz * AWAY * dt; }
    else { const near = m.melee ? 7 : 11; if (s.drag && d > near) { const k = Math.min(d - near, s.drag * dt) / d; w.x += (b.x - w.x) * k; w.z += (b.z - w.z) * k; } hits(i, t, w); }
    return { ...l, x: w.x, z: w.z, f: w.go ? Math.atan2(-uz, ux) : Math.atan2(-(b.z - w.z), b.x - w.x) };
  }
  return { reset, bears, tick, place };
};
})(globalThis.GAME = globalThis.GAME || {});
