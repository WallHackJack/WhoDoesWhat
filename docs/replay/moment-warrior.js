// Warriors' signature moments on the beat bar. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
// ---- Fury and Arms: under 20% a blade hangs over the press spot; every Execute drops it and adds a skull ----
moment('Warrior', ['Fury', 'Arms'], (me, K) => {
  const { cl, ease, TAU } = K, D = R.fight.D, LEN = me.len, groups = []; for (const p of me.pressed('Execute').filter((p) => p.res !== 3 && p.e >= 0)) { const g = groups.at(-1); if (g && p.e - g.at(-1).e < 12) g.push(p); else groups.push([p]); }
  const power = (me.power && me.power.at) || [], rage = (t) => { let lo = 0, hi = power.length; while (lo < hi) { const m = (lo + hi) >> 1; if (power[m][0] <= t) lo = m + 1; else hi = m; } return lo ? cl(power[lo - 1][1] / 100) : 0; };
  // long gaps are the boss being out of reach: they don't count against anyone
  const runs = groups.filter((g) => g.length > 2).map((g) => { let time = 1.5; for (let j = 1; j < g.length; j++) { const d = g[j].e - g[j - 1].e; time += d > 6 ? 1.5 : d; } const end = g.at(-1).e; return { g, from: g[0].e - 1.2, end, spent: g.map((p) => rage(p.e - .06)), did: g.reduce((n, p) => n + p.amt, 0), last: D.kill && LEN - end < 1.2, k: K.rank(g.length * 1.5 / time, [.85, .75, .65, .5, .4]), dead: K.died(me, end, end + 3) }; }), now = (t) => runs.findLast((m) => t >= m.from && t < m.end + 2.1);
  const skull = (c, x, y, s, col, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#0a0408'; c.beginPath(); c.arc(0, 0, s * 1.18, 0, TAU); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, -s * .12, s * .92, 0, TAU); c.fill(); c.fillRect(-s * .5, s * .4, s, s * .55); c.fillStyle = '#1a0a0c'; c.beginPath(); c.arc(-s * .36, 0, s * .25, 0, TAU); c.arc(s * .36, 0, s * .25, 0, TAU); c.fill(); c.restore(); };
  const HALF = 35, post = (c, b, y0) => { for (const s of [-1, 1]) { c.fillStyle = '#04070d'; c.fillRect(b.mid + s * HALF - 5, y0, 10, b.y + b.h - y0); c.fillStyle = '#6d4526'; c.fillRect(b.mid + s * HALF - 3.5, y0, 7, b.y + b.h - y0); } };
  return {
    spans: runs.map((m) => [m.from, m.end + 2.1]),
    shake: (t) => { const m = now(t), j = m ? K.last(m.g, t, (p) => p.e) : -1; if (j < 0) return [0, 0]; const f = m.last && j === m.g.length - 1; return K.jolt(t - m.g[j].e, f ? 10 : 1.5 + m.spent[j] * 4, f ? .8 : .28); },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h } = b, a = cl((t - m.from) / .6) * (1 - cl((t - m.end - 1.4) / .6)), n = K.last(m.g, t, (p) => p.e) + 1; K.fill(c, b, a * .9, '#3a0a0e', '#150408');
      c.fillStyle = '#8c0f16'; c.globalAlpha = a * .8; c.beginPath(); c.moveTo(x, y); for (let j = 0; j <= 40; j++) { const X = x + w * j / 40, d = 2 + n / m.g.length * h * .55 * K.hash(j * 1.7) ** 2.2; c.lineTo(X - w / 100, y + 2); c.quadraticCurveTo(X, y + d * 2, X + w / 100, y + 2); } c.lineTo(x + w, y); c.fill();
      if (n) K.flash(c, b, t - m.g[n - 1].e, .22, .5, '#ff5a4a'); c.globalAlpha = a; post(c, b, y - 4); },
    over(c, t, b) { const m = now(t); if (!m) return; const { y, h, still } = b, a = cl((t - m.from) / .6) * (1 - cl((t - m.end - 1.5) / .5)), top = b.wide ? y - 4 : b.ly - 48, low = b.ly - 12, hang = (q) => top + 5 + (1 - q) * 15;
      c.globalAlpha = a; c.fillStyle = '#04070d'; c.fillRect(b.mid - HALF - 10, top - 6, HALF * 2 + 20, 10); c.fillStyle = '#6d4526'; c.fillRect(b.mid - HALF - 8.5, top - 4.5, HALF * 2 + 17, 7);
      // how high it hangs is the rage behind it; it falls in the last tenth of a second and is wound up again
      const j = K.last(m.g, t + .1, (p) => p.e), p = m.g[j], s = p ? t - p.e : 9, H = rage(t); let Y = hang(H); if (m.last && t >= m.end) Y = low; else if (p && s < .12) Y = hang(m.spent[j]) + (low - hang(m.spent[j])) * cl((s + .1) / .1) ** 2; else if (p && s < .75) Y = low + (hang(H) - low) * ease((s - .12) / .63);
      c.strokeStyle = '#a08a6a'; c.lineWidth = 2; c.beginPath(); c.moveTo(b.mid, top); c.lineTo(b.mid, Y - 10); c.stroke(); const g = c.createLinearGradient(b.mid - 30, 0, b.mid + 30, 0); g.addColorStop(0, '#8d97a8'); g.addColorStop(.5, '#f2f6fb'); g.addColorStop(1, '#7c879a'); c.fillStyle = g; c.strokeStyle = '#04070d'; c.lineWidth = 2; c.beginPath(); c.moveTo(b.mid - 30, Y - 11); c.lineTo(b.mid + 30, Y - 11); c.lineTo(b.mid + 30, Y + 4); c.lineTo(b.mid - 30, Y + 17); c.closePath(); c.fill(); c.stroke(); if (j >= 0 && s >= 0) { c.fillStyle = '#b3161e'; c.beginPath(); c.moveTo(b.mid - 30, Y + 17); c.lineTo(b.mid + 30, Y + 4); c.lineTo(b.mid + 30, Y); c.lineTo(b.mid - 30, Y + 11); c.fill(); }
      if (p && s >= 0 && s < .6 && !still) K.bits(c, b.mid, b.ly + 6, s / .6, 10 + m.spent[j] * 26 | 0, p.e, 70 + m.spent[j] * 90, '#c4141c', 4.5, 60);
      // the row of skulls: gold for a critical one
      const X0 = b.mid + 54, gap = Math.min(19, (b.lx + b.lw - 14 - X0) / Math.max(1, m.g.length - 1)), Y0 = b.wide ? y + h - 9 : b.ly + 32; m.g.forEach((p, i) => { const s = t - p.e; if (s < 0) return; const k = still ? 1 : cl(s / .55), e = ease(k); c.globalAlpha = a; skull(c, b.mid + (X0 + i * gap - b.mid) * e, Y0 - (still ? 0 : Math.abs(Math.sin(k * Math.PI * 1.5)) * 26 * (1 - k)), 6.5, p.res === 2 ? '#ffd23c' : '#e9e2d2', (1 - e) * -7); });
      const f = t - m.end - .3; if (f < 0 || m.dead) return; if (m.last) { K.rings(c, b, f, '#ff5a4a', 3, 32); if (!still) K.bits(c, b.mid, b.ly, f / 1.1, 50, 4, 240, '#c4141c', 6, 80); } K.stamp(c, b, f, { icon: 'Execute', txt: b.fmt(m.did), sub: `${m.g.length} heads`, k: m.k, X: b.lx + b.lw * .64, lift: 9 }); },
  };
});
// ---- Protection: their hardest Shield Slams smash into the bar. Luck, so a show and no grade ----
moment('Warrior', 'Protection', (me, K) => {
  const { cl, ease, hash, TAU } = K, all = me.pressed('Shield Slam').filter((p) => p.amt > 0 && p.e >= 0), sorted = all.map((p) => p.amt).sort((a, b) => a - b), bar = sorted[Math.floor(sorted.length * .88)], runs = all.length < 5 ? [] : all.filter((p) => p.res === 2 && p.amt >= bar), now = (t) => runs.findLast((p) => t >= p.e - .3 && t < p.e + 1.5);
  const shape = (c, x, y, s) => { c.beginPath(); c.moveTo(x - s, y - s); c.quadraticCurveTo(x, y - s * 1.35, x + s, y - s); c.quadraticCurveTo(x + s * 1.05, y + s * .5, x, y + s * 1.3); c.quadraticCurveTo(x - s * 1.05, y + s * .5, x - s, y - s); c.closePath(); };
  return {
    spans: runs.map((p) => [p.e - .3, p.e + 1.5]), shake: (t) => { const p = now(t); return p ? K.jolt(t - p.e, 8, .5) : [0, 0]; },
    under(c, t, b) { const p = now(t); if (!p) return; const s = t - p.e, a = s < 0 ? cl((s + .3) / .2) : 1 - cl((s - .9) / .6); K.fill(c, b, a * .85, '#2c3a52', '#121927'); K.flash(c, b, s, .35, .8, '#dfeaff');
      if (s < 0) return; c.globalAlpha = a * .9; c.strokeStyle = '#a9b9d2'; c.lineWidth = 1.6; c.beginPath(); for (let j = 0; j < 9; j++) { let q = j / 9 * TAU + hash(p.e + j) * .5, X = b.mid, Y = b.ly; c.moveTo(X, Y); for (let i = 0; i < 4; i++) { q += (hash(p.e + j * 7 + i) - .5) * .7; const L = 26 * (.5 + hash(j * 3 + i)); X += Math.cos(q) * L; Y += Math.sin(q) * L * .5; c.lineTo(X, Y); } } c.stroke(); },
    over(c, t, b) { const p = now(t); if (!p) return; const s = t - p.e, k = b.still ? 1 : cl((s + .3) / .3) ** 2, x = b.mid - (1 - k) * 150 + (s > 0 && !b.still ? -Math.sin(cl(s / .3) * Math.PI) * 14 : 0), z = 25 + (1 - k) * 12; c.globalAlpha = s < 0 ? k : (1 - cl((s - .25) / .4)) * .95; c.lineJoin = 'round'; const g = c.createLinearGradient(x - z, 0, x + z, 0); g.addColorStop(0, '#7d8ba3'); g.addColorStop(.5, '#eaf1fb'); g.addColorStop(1, '#69768d'); shape(c, x, b.ly, z); c.fillStyle = g; c.strokeStyle = '#04070d'; c.lineWidth = 3; c.fill(); c.stroke(); shape(c, x, b.ly, z * .55); c.fillStyle = '#c69b6d'; c.fill();
      if (s < 0) return; K.rings(c, b, s, '#cfe0ff', 2, 22); if (!b.still) K.bits(c, b.mid + 10, b.ly, s / .6, 22, p.e, 130, '#ffe9a0', 4); K.stamp(c, b, s, { icon: 'Shield Slam', txt: b.fmt(p.amt) + (p.res === 2 ? '!' : ''), k: 1, word: 'Clang!', hold: 1.5 }); },
  };
});
})(globalThis.REPLAY);
