// Enhancement shamans' signature moment on the beat bar. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
// ---- charges gather as clouds; at five the bar crackles until the bolt splits it, and the storm tires while it is held ----
moment('Shaman', 'Enhancement', (me, K) => {
  const { cl, ease, hash, TAU } = K, LEN = me.len, all = K.allHits(me);
  const runs = me.auras('Maelstrom Weapon', true).map((a) => { const f = a.n.find((q) => q[1] >= 5), p = f && me.pressed('Lightning Bolt', 'Chain Lightning', 'Healing Wave', 'Lesser Healing Wave', 'Chain Heal').find((q) => Math.abs(q.e - a.to) < .4), l = K.steps(a, 1), three = l.find((q) => q[1] >= 3), held = p ? p.e - f[0] : 0, bolt = p && /Lightning/.test(p.name);
    // held for long with nothing in reach is nobody's fault
    const idle = held > 3 && all.filter((h) => h.t > f[0] && h.t < p.e).length < held / 2; return { from: three && Math.max(0, three[0]), full: f ? f[0] : 1e9, end: p ? p.e : Math.min(a.to, LEN), l, p: bolt && p.amt ? p : null, held, idle, k: idle ? 3 : K.rank(held, [1.2, 1.8, 3, 5, 8], false) }; }).filter((m) => m.from !== undefined && m.end > m.from);
  const now = (t) => runs.find((m) => m.p && t >= m.end && t < m.end + 1.7) || runs.findLast((m) => t >= m.from && t < m.end + .5);
  const fork = (c, x0, y0, x1, y1, seed, wide, col) => { c.strokeStyle = col; c.lineWidth = wide; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(x0, y0); const n = Math.max(4, Math.hypot(x1 - x0, y1 - y0) / 18 | 0), nx = y0 - y1, ny = x1 - x0, d = Math.hypot(nx, ny) || 1; for (let j = 1; j < n; j++) { const o = (hash(seed + j) - .5) * 22; c.lineTo(x0 + (x1 - x0) * j / n + nx / d * o, y0 + (y1 - y0) * j / n + ny / d * o); } c.lineTo(x1, y1); c.stroke(); };
  return {
    spans: runs.map((m) => [m.from, m.end + (m.p ? 1.7 : .5)]),
    shake: (t) => { const m = now(t); if (!m) return [0, 0]; if (t >= m.end) return m.p ? K.jolt(t - m.end, [9, 7, 5, 3.5, 2.5, 2][m.k], .6) : [0, 0]; return t >= m.full ? [(hash(Math.floor(t * 30)) - .5) * 1.2, 0] : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.end, q = K.levelAt(m.l, Math.min(t, m.end - .02)), was = Math.max(2, q.was), lv = cl((was + (Math.max(2, q.n) - was) * ease(cl(q.since / .5)) - 2) / 3), out = 1 - cl(s / (m.p ? .9 : .5)), full = t >= m.full && s < 0, tired = m.full < 1e9 ? cl((Math.min(t, m.end) - m.full - 3) / 5) : 0;
      K.fill(c, b, lv * out * .92, '#0c1a33', '#1d3660');
      if (!still) { c.strokeStyle = '#8fb4e8'; c.lineWidth = 1; c.globalAlpha = lv * .35 * out; c.beginPath(); for (let j = 0; j < 34; j++) { const Y = y + (hash(j * 3) * h + t * 260) % h, X = x + ((hash(j) * w - t * 40) % w + w) % w; c.moveTo(X, Y); c.lineTo(X - 3, Y + 12); } c.stroke(); }
      const reach = w * (.2 + .8 * lv), beat = Math.floor(t * 9); for (let pass = 0; pass < 2; pass++) for (let j = 0; j < 24; j++) { const X = x + w - j / 23 * w, near = cl((X - (x + w - reach)) / 50); if (!near) continue; const r = 14 + hash(j + pass * 40) * 12 + lv * 6 - pass * 5, lit = full && !still && hash(beat + j * .37) > .93; c.globalAlpha = near * out; c.fillStyle = lit ? '#b9d2ff' : pass ? tired > .3 ? '#4a5160' : '#40537c' : '#24324f'; c.beginPath(); c.arc(X, y - 2 + pass * 3 + (still ? 0 : Math.sin(t * 1.4 + j) * 2), r, 0, TAU); c.fill(); }
      if (full && !still) { const k = Math.floor(t * 12); c.globalAlpha = (.95 - tired * .75) * (.4 + .5 * hash(k)); fork(c, x + hash(k) * w, y + 8, x + hash(k + 9) * w, y + h - 6, k, 2, '#cfe0ff'); }
      if (m.p) { K.flash(c, b, s, .55, [.95, .85, .7, .5, .35, .25][m.k], '#e6efff'); if (s > .1 && s < .16) K.flash(c, b, 0, 1, .6, '#e6efff'); } },
    over(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.end;
      if (t >= m.full && s < 0 && !still) { const tired = cl((t - m.full - 3) / 5), k = Math.floor(t * 14); c.globalAlpha = (1 - tired * .8) * .9; for (let j = 0; j < 3; j++) { const X = x + hash(k + j * 7) * (w - 90), Y = y + (j % 2 ? h : 0); fork(c, X, Y, X + 70, Y, k + j, 2, '#dfeaff'); } }
      if (!m.p || s < 0) return; const n = [5, 4, 3, 2, 1, 1][m.k];
      if (!still && s < .5) { const seed = m.end * 7 + Math.floor(s * 18), A = 1 - s / .5; for (const [wd, col] of [[13, '#5f8dff55'], [6, '#a9c6ff'], [2.5, '#fff']]) { c.globalAlpha = A; fork(c, b.mid + 50, y - 30, b.mid, b.ly, seed, wd * (.5 + n * .12), col); for (let j = 0; j < n; j++) fork(c, b.mid, b.ly, j % 2 ? x - 8 + j * 20 : x + w + 8 - j * 40, y + hash(seed + j * 3) * h, seed + j * 50, wd * (.4 + .1 * n) * (1 - j * .12), col); } K.bits(c, b.mid, b.ly, s / .5, 26, m.end, 120, '#cfe0ff', 4); }
      if (m.k < 3) K.rings(c, b, s, '#8fb0ff', 3 - m.k, 26); K.stamp(c, b, s, { icon: m.p.name, txt: b.fmt(m.p.amt), sub: `held ${m.held.toFixed(1)}s`, k: m.k, word: m.idle ? ' ' : undefined }); },
  };
});
})(globalThis.REPLAY);
