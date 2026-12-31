// The mages' signature moments on the beat bar. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
const died = (me, t) => me.dies.some((d) => Math.abs(d - t) < .6);
// ---- Heating Up: three critical strikes light three matches, the third a fuse; it burns to the press spot, and Pyroblast is the bomb ----
moment('Mage', ['Arcane', 'Fire'], (me, K) => {
  const { cl, ease, hash, rank, stamp, rings, bits, jolt } = K, LEN = me.len;

  const pyros = me.pressed('Pyroblast'), runs = me.auras('Heating Up').filter((a) => a.from > -50 && a.from < LEN).map((a) => { const at = (n) => (a.n.find((q) => q[1] >= n) || [1e9])[0], lit = [a.from, at(2), at(3)], full = lit[2] < a.to ? lit[2] : null, p = full === null ? null : pyros.find((q) => Math.abs(q.e - a.to) < .35), end = p ? p.e : Math.min(a.to, LEN + 9); return { from: a.from, lit, full, p, end, held: p ? p.e - full : 0, dud: !p && full !== null && a.to < LEN - .5 && !died(me, a.to), k: p ? p.res === 3 ? 5 : rank(p.e - full, [3.1, 4.2, 5.5, 8, 12], false) : 5 }; });
  if (!runs.length) return;
  const now = (t) => runs.findLast((m) => m.p && t >= m.end && t < m.end + 1.5) || runs.findLast((m) => t >= m.from && t < m.end + (m.dud ? 1 : .3));
  // along the top edge from the right, then down into the press spot; q = how far it has burnt
  const path = (b) => { const X = b.lx + b.lw - 6, Y = b.y - 1, a = X - b.mid, d = b.ly - 24 - Y; return (q) => { const s = cl(q) * (a + d); return s < a ? [X - s, Y + Math.sin(s * .09) * 2.5] : [b.mid + Math.sin((s - a) * .2) * 2, Y + s - a]; }; };
  const flame = (c, x, y, s, t, j, still) => { const w = still ? 0 : Math.sin(t * 13 + j * 2) * s * .22; for (const [col, k] of [['#ff5a1e', 1], ['#ffb23c', .68], ['#fff3c4', .36]]) { c.fillStyle = col; c.beginPath(); c.moveTo(x - s * .5 * k, y); c.quadraticCurveTo(x - s * .55 * k, y - s * .8 * k, x + w, y - s * 1.7 * k); c.quadraticCurveTo(x + s * .55 * k, y - s * .8 * k, x + s * .5 * k, y); c.quadraticCurveTo(x, y + s * .45 * k, x - s * .5 * k, y); c.fill(); } };
  return {
    spans: runs.map((m) => [m.from, m.end + (m.p ? 1.5 : m.dud ? 1 : .3)]),
    shake: (t) => { const m = now(t); if (!m) return [0, 0]; if (m.p && t >= m.end) return jolt(t - m.end, ([9, 7, 5.5, 4, 3, 1][m.k]) * (m.p.res === 2 ? 1.3 : 1), .6); return m.full !== null && t > m.end - 1 && m.p ? jolt((m.end - t) * .3, 1, 1) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.end, n = m.lit.filter((q) => q <= t).length, out = cl(s / (m.p ? .9 : .5)), a = (1 - out) * cl((t - m.from) / .3);
      K.fill(c, b, a * [0, .3, .5, .85][n], '#2a0a08', '#8a2a0c');
      if (!still) { c.fillStyle = '#ffb04a'; for (let j = 0; j < n * 7; j++) { const u = (t * (.35 + hash(j) * .5) + hash(j * 3)) % 1; c.globalAlpha = a * (1 - u) * .8; c.fillRect(x + ((hash(j * 7) + Math.sin(u * 5 + j) * .01) * w), y + h - u * h, 2, 2); } }
      // the matches, behind the lane on its right
      if (s < .25) for (let j = 0; j < 3; j++) { const X = b.lx + b.lw * (.74 + j * .075), Y = y + h - 5, since = t - m.lit[j], on = since >= 0, H = h * .46; c.save(); c.globalAlpha = (on ? .95 : .4) * (1 - cl(s / .25)); c.translate(X, Y); c.rotate((j - 1) * .08); c.fillStyle = '#04070d'; c.fillRect(-3.5, -H - 1, 7, H + 2); c.fillStyle = on ? '#c9a06a' : '#8a7660'; c.fillRect(-2, -H, 4, H); c.fillStyle = on ? '#3a1a12' : '#c23a2a'; c.beginPath(); c.ellipse(0, -H, 4.5, 6, 0, 0, 7); c.fill(); if (on) { const k = still ? 1 : 1 + 1.3 * (1 - ease(cl(since / .3))); flame(c, 0, -H - 1, 9 * k, t, j, still); } c.restore(); }
      if (m.p && s >= 0 && s < .5 && !still) { c.globalAlpha = (m.p.res === 2 ? .95 : .75) * (1 - s / .5) * (m.k > 4 ? .3 : 1); c.fillStyle = '#ffe2a8'; c.fillRect(x, y, w, h); } },
    over(c, t, b) { const m = now(t); if (!m || m.full === null || t < m.full) return; const { still } = b, s = t - m.end, at = path(b), T = m.p ? m.end - m.full : Math.max(20, m.end - m.full), burnt = cl((Math.min(t, m.end) - m.full) / T), line = (q0, q1, col, wd) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); for (let j = 0; j <= 48; j++) { const [X, Y] = at(q0 + (q1 - q0) * j / 48); if (j) c.lineTo(X, Y); else c.moveTo(X, Y); } c.stroke(); };
      if (s < .2 || !m.p) { const f = m.p ? 1 : 1 - cl(s / .9); c.lineJoin = 'round'; c.globalAlpha = f * cl((t - m.full) / .2); line(burnt, 1, '#04070d', 6); line(burnt, 1, '#d8b878', 3.2); c.setLineDash([3, 4]); line(burnt, 1, '#7a5a34', 3.2); c.setLineDash([]); c.globalAlpha *= .5; line(0, burnt, '#4a4a50', 2);
        const [X, Y] = at(burnt); if (s < 0) { c.globalAlpha = 1; const g = c.createRadialGradient(X, Y, 1, X, Y, 17); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#ffd23c'); g.addColorStop(1, '#ff6a1e00'); c.fillStyle = g; c.beginPath(); c.arc(X, Y, 17, 0, 7); c.fill(); if (!still) { c.strokeStyle = '#ffe9a0'; c.lineWidth = 1.6; const q = Math.floor(t * 26); c.beginPath(); for (let j = 0; j < 8; j++) { const r = hash(q + j) * 6.28, d = 8 + hash(q * 3 + j) * 13; c.moveTo(X + Math.cos(r) * 4, Y + Math.sin(r) * 4); c.lineTo(X + Math.cos(r) * d, Y + Math.sin(r) * d); } c.stroke(); } }
        else if (m.dud && !still) for (let j = 0; j < 6; j++) { const u = cl(s - j * .08); c.globalAlpha = (1 - u) * .5; c.fillStyle = '#9aa0aa'; c.beginPath(); c.arc(X + Math.sin(j * 2 + u * 3) * 8, Y - u * 34, 4 + u * 8, 0, 7); c.fill(); } }
      if (m.dud && s >= 0) return stamp(c, b, s, { icon: 'Heating Up', txt: 'Burnt out', k: 5, word: ' ', hold: 1 });
      if (!m.p || s < 0) return; const crit = m.p.res === 2;
      if (m.p.res === 3) return stamp(c, b, s, { icon: 'Pyroblast', txt: 'Miss', k: 5, word: ' ', hold: 1 });
      // the bomb
      if (!still && s < .6) { const k = s / .6, r = (crit ? 112 : 84) * (1 - m.k * .09) * ease(cl(k * 1.7)); for (const [col, q, d] of [['#b8260c', 1, 0], ['#ff6a1e', .78, .1], ['#ffc23c', .52, .2], ['#fff6d8', .3, .32]]) { c.globalAlpha = cl((1 - k - d) * 1.6); c.fillStyle = col; c.beginPath(); for (let j = 0; j <= 18; j++) { const a = j / 18 * 6.2832, R0 = r * q * (.84 + .28 * hash(m.end + j % 18)); c.lineTo(b.mid + Math.cos(a) * R0 * 1.25, b.ly + Math.sin(a) * R0 * .8); } c.fill(); } bits(c, b.mid, b.ly, k, crit ? 34 : 20, m.end, 170, '#ffb23c', 5); }
      if (m.k < 3) rings(c, b, s, '#ff8a2a', crit ? 3 : 2 - Math.min(1, m.k), 26); stamp(c, b, s, { icon: 'Pyroblast', txt: b.fmt(m.p.amt) + (crit ? '!' : ''), sub: `${m.held.toFixed(1)}s`, k: m.k, word: crit ? 'Kaboom!' : undefined, hold: 1.5 }); },
  };
});
// ---- Frost: ice grows in from both ends while Fingers of Frost is up, and Ice Lance breaks the bar like a window ----
moment('Mage', 'Frost', (me, K) => {
  const { cl, ease, hash, rank, stamp, rings, bits, jolt } = K, LEN = me.len;

  const lances = me.pressed('Ice Lance'), runs = me.auras('Fingers of Frost').filter((a) => a.from > -50 && a.from < LEN).map((a) => { const p = lances.find((q) => q.s >= a.from - .1 && q.s <= a.to + .2); return { from: a.from, p, end: p ? p.e : Math.min(a.to, LEN + 9), k: p ? p.res === 3 ? 5 : rank(p.s - a.from, [2, 3, 4.5, 6, 9], false) : 5 }; });
  if (!runs.length) return;
  const now = (t) => runs.findLast((m) => m.p && t >= m.end && t < m.end + 1.3) || runs.findLast((m) => t >= m.from && t < m.end + .7);
  return {
    spans: runs.map((m) => [m.from, m.end + (m.p ? 1.3 : .7)]),
    shake: (t) => { const m = now(t); return m && m.p && t >= m.end ? jolt(t - m.end, m.p.res === 2 ? 8 : 4, .45) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.end, grow = ease(cl((t - m.from) / 2.2)), gone = m.p ? s >= 0 : false, melt = m.p ? 0 : cl(s / .7);
      K.fill(c, b, .8 * cl((t - m.from) * 3) * (gone ? 1 - cl(s / .8) : 1 - melt), '#1c4a78', '#0c2444');
      if (!gone) for (const side of [0, 1]) { const reach = w * .5 * grow, edge = side ? x + w : x, dir = side ? -1 : 1; for (const [col, q, al] of [['#6fb4e0', 1, .4], ['#bfe6fb', .72, .5], ['#f2fbff', .4, .45]]) { c.globalAlpha = al * (1 - melt); c.fillStyle = col; c.beginPath(); c.moveTo(edge, y); for (let j = 0; j <= 11; j++) { const Y = y + h * j / 11 + melt * 8 * hash(j); c.lineTo(edge + dir * reach * q * (j % 2 ? .62 + .2 * hash(j + side * 9) : .86 + .16 * hash(j * 3 + side)), Y); } c.lineTo(edge, y + h); c.fill(); } }
      if (gone && !still && s < .4) { c.globalAlpha = .9 * (1 - s / .4) * (m.k > 4 ? .3 : 1); c.fillStyle = '#eefaff'; c.fillRect(x, y, w, h); } },
    over(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.end; if (!m.p || s < 0) { // icicles from the edge while it is frozen
        const a = cl((t - m.from) / 1.5) * (1 - cl(s / .5)); c.globalAlpha = a * .9; c.fillStyle = '#d6f0fc'; c.beginPath(); for (let j = 0; j < 22; j++) { const X = x + 8 + j * (w - 16) / 21, L = (4 + hash(j * 5) * 9) * a; c.moveTo(X - 3.5, y + h - 1); c.lineTo(X + 3.5, y + h - 1); c.lineTo(X, y + h + L); } c.fill(); return; }
      const crit = m.p.res === 2; if (m.p.res === 3) return stamp(c, b, s, { icon: 'Ice Lance', txt: 'Miss', k: 5, word: ' ', hold: .9 });
      if (!still && s < .28) { c.globalAlpha = 1 - s / .28; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); for (let j = 0; j < 11; j++) { const a = j / 11 * 6.28 + hash(m.end + j), L = 60 + hash(j * 3 + m.end) * w * .5; let X = b.mid, Y = b.ly; c.moveTo(X, Y); for (let q = 1; q < 5; q++) { const A = a + (hash(j * 9 + q) - .5) * .7; X += Math.cos(A) * L / 4; Y = cl(Y + Math.sin(A) * L / 9, y, y + h); c.lineTo(X, Y); } } c.stroke(); }
      // the pieces of the pane
      if (!still && s < .95) { const n = crit ? 46 : 26; for (let j = 0; j < n; j++) { const X0 = x + hash(j + m.end) * w, Y0 = y + hash(j * 3 + 2) * h, sd = (X0 - b.mid) / w, X = X0 + sd * 150 * s + (hash(j) - .5) * 60 * s, Y = Y0 - (30 + 60 * hash(j * 5)) * s + 330 * s * s, z = 4 + hash(j * 7) * 10; c.globalAlpha = cl((.95 - s) * 2.2) * .9; c.fillStyle = j % 3 ? '#bfe6fb' : '#fff'; const r = hash(j) * 6 + s * 8 * (hash(j * 2) - .5); c.beginPath(); c.moveTo(X + Math.cos(r) * z, Y + Math.sin(r) * z); c.lineTo(X + Math.cos(r + 2.3) * z * .7, Y + Math.sin(r + 2.3) * z * .7); c.lineTo(X + Math.cos(r + 3.9) * z * .8, Y + Math.sin(r + 3.9) * z * .8); c.fill(); } }
      if (crit) rings(c, b, s, '#bfe6fb', 2, 24); stamp(c, b, s, { icon: 'Ice Lance', txt: b.fmt(m.p.amt) + (crit ? '!' : ''), k: m.k, word: crit ? 'Shattered!' : undefined, hold: 1.3 }); },
  };
});
})(globalThis.REPLAY);
