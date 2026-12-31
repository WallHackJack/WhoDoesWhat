// Holy priests' signature moment on the beat bar. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
// ---- Prayer of Mending as a ball that hits a bumper for every raider it heals; five are the jackpot, fewer just rolls away ----
moment('Priest', 'Holy', (me, K) => {
  const { cl, ease, TAU } = K, raid = R.fight.raid, casts = me.pressed('Prayer of Mending').filter((p) => p.e >= 0), heals = me.heals('Prayer of Mending');
  const runs = casts.map((p, j) => { const next = casts[j + 1] ? casts[j + 1].e : 1e9, hit = heals.filter((h) => h.t > p.e + .05 && h.t < next).slice(0, 5), all = hit.length === 5, end = all ? hit[4].t : Math.min(next, me.len, (hit.length ? hit.at(-1).t : p.e) + 5); return { t: p.e, hit, all, end, did: K.total(hit) }; }).filter((m) => m.hit.length && m.end > m.t), tail = (m) => m.all ? 1.9 : .9;
  const now = (t) => runs.find((m) => !m.all && t >= m.end && t < m.end + .9) || runs.findLast((m) => t >= m.t && t < m.end + tail(m)), count = (m, t) => K.last(m.hit, t) + 1, spot = (b, j) => [b.lx + b.lw * (b.wide ? [.44, .57, .7, .83, .95] : [.45, .58, .7, .82, .93])[j], b.ly + [-22, 24, -24, 22, -14][j]];
  const where = (m, b, u) => { const P = (j) => j ? spot(b, j - 1) : [b.mid, b.ly], T = (j) => j ? m.hit[j - 1].t : m.t; let j = 0; while (j < m.hit.length && T(j + 1) <= u) j++; const p = P(j), f = u - T(j), bob = [p[0] + Math.sin(f * 9) * 3, p[1] - Math.abs(Math.sin(f * 7)) * 7]; if (j >= m.hit.length) return bob; const q = P(j + 1), gap = T(j + 1) - T(j), fly = Math.max(.02, Math.min(gap, .55)), k = cl((u - T(j + 1) + fly) / fly); return k <= 0 ? bob : [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k - Math.sin(k * Math.PI) * 26]; };
  return {
    spans: runs.map((m) => [m.t, m.end + tail(m)]),
    shake: (t) => { const m = now(t), n = m ? count(m, t) : 0; return n ? K.jolt(t - m.hit[n - 1].t, m.all && n === 5 ? 7 : 1.4, m.all && n === 5 ? .7 : .2) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.end, a = cl((t - m.t) / .2) * (1 - cl((s - (m.all ? 1.2 : .4)) / .5)), n = count(m, t); K.fill(c, b, a * .92, '#33205c', '#160d33');
      const L = Math.floor(w / 24); for (const on of [false, true]) { c.globalAlpha = a * (on ? 1 : .3); c.fillStyle = on ? '#ffe08a' : '#6d5a9a'; c.beginPath(); for (let j = 0; j < L; j++) if (on === !!(m.all && s >= 0 ? (j + (still ? 0 : Math.floor(t * 12))) % 2 : j / L < n / 5)) for (const Y of [y + 5, y + h - 5]) { const X = x + 8 + j * (w - 16) / (L - 1); c.moveTo(X + 2.5, Y); c.arc(X, Y, on ? 2.5 : 1.8, 0, TAU); } c.fill(); }
      for (let j = 0; j < 5; j++) { const [X, Y] = spot(b, j), q = m.hit[j], since = q ? t - q.t : -1, lit = since >= 0, k = lit && !still ? Math.max(0, 1 - since / .35) : 0, col = lit ? (raid[q.to] || {}).color || '#ffe08a' : '#4a3a78'; c.globalAlpha = a; c.fillStyle = '#0a0618'; c.strokeStyle = col; c.lineWidth = 3.5 + k * 3; c.beginPath(); c.arc(X, Y, 13 + k * 5, 0, TAU); c.fill(); c.stroke(); c.fillStyle = lit ? col : '#241a48'; c.globalAlpha = a * (lit ? .55 + k * .45 : 1); c.beginPath(); c.arc(X, Y, 8 + k * 3, 0, TAU); c.fill(); if (k) { c.globalAlpha = k; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, 18 + (1 - k) * 22, 0, TAU); c.stroke(); } }
      if (m.all) K.flash(c, b, s, .5, .9, '#fff1c2'); },
    over(c, t, b) { const m = now(t); if (!m) return; const { still } = b, s = t - m.end;
      if (s < 0) { for (let j = still ? 0 : 6; j > 0; j--) { const [X, Y] = where(m, b, Math.max(m.t, t - j * .025)); c.globalAlpha = .4 * (1 - j / 7); c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(X, Y, 7 - j * .5, 0, TAU); c.fill(); } const [X, Y] = where(m, b, t); c.globalAlpha = 1; c.fillStyle = '#04070d'; c.beginPath(); c.arc(X, Y, 9, 0, TAU); c.fill(); c.fillStyle = '#e0a83a'; c.beginPath(); c.arc(X, Y, 7.5, 0, TAU); c.fill(); c.fillStyle = '#ffe9b0'; c.beginPath(); c.arc(X - 2, Y - 2.5, 4, 0, TAU); c.fill(); }
      else if (!m.all) { const [X, Y] = where(m, b, m.end); c.globalAlpha = cl(1 - s / .8); c.fillStyle = '#8d97a8'; c.beginPath(); c.arc(X, Y + (still ? 0 : s * s * 120), 7, 0, TAU); c.fill(); }
      m.hit.forEach((q, j) => { const e = t - q.t; if (e < 0 || e >= .9) return; const [X, Y] = spot(b, j); c.globalAlpha = cl((.9 - e) * 3); b.say(c, '+' + b.fmt(q.amt), X, Y - 16 - (still ? 0 : e * 12), '#a8f08a', 14, 'center', 4); });
      if (m.all) { K.rings(c, b, s, '#ffe08a'); if (!still) K.bits(c, b.lx + b.lw * .6, b.ly, s, 46, m.t, 220, '#ffe08a', 5, 60); K.stamp(c, b, s, { icon: 'Prayer of Mending', txt: '+' + b.fmt(m.did), sub: '5 of 5', k: 0, word: 'Jackpot!', hold: 1.9 }); } else K.stamp(c, b, s, { icon: 'Prayer of Mending', txt: `${m.hit.length} of 5`, k: 5, small: true, hold: .9 }); },
  };
});
})(globalThis.REPLAY);
