// Paladins' signature moments on the beat bar. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
const HUE = { Command: '#e8a94a', Righteousness: '#7fb8d8', Wisdom: '#6f9be0', Light: '#ffe9b0' };
// Changing seals with echoes stored: a hammer for each hangs over the bar, and with the swing that spends them they come down one after the other.
moment('Paladin', 'Retribution', (me, K) => {
  const { cl, ease, hash, TAU, total, jolt, rings, bits, stamp } = K;
  const runs = []; for (const p of me.presses) if (p.name.startsWith('Seal of ') && p.res < 3) for (const e in HUE) { if (p.name === 'Seal of ' + e) continue; const a = me.auras('Echo of ' + e, true).find((a) => a.from < p.s - .02 && a.to >= p.s - .35 && a.to < p.s + 4); if (!a) continue; const q = a.n.findLast((q) => q[0] < a.to - .02), n = Math.min(3, q ? q[1] : 1), land = Math.max(a.to, p.s), did = total([...me.hits('Seal of ' + e), ...me.hits(p.name)].filter((h) => h.t > a.to - .12 && h.t < a.to + .25)); runs.push({ from: p.s, land, n, did, e, col: HUE[p.name.slice(8)] || '#ffe08a', old: HUE[e], end: land + 2 }); }
  const now = (t) => runs.findLast((m) => t >= m.from && t < m.end), at = (m, j) => m.land + j * .13;
  const hammer = (c, X, Y, turn, z, col) => { c.save(); c.translate(X + z * 1.3, Y); c.rotate(turn); c.lineCap = 'round'; c.strokeStyle = '#1a0f05'; c.lineWidth = z * .3; c.beginPath(); c.moveTo(0, 0); c.lineTo(-z * 1.3, 0); c.stroke(); c.strokeStyle = '#8a5a2a'; c.lineWidth = z * .16; c.stroke(); c.fillStyle = col; c.strokeStyle = '#1a0f05'; c.lineWidth = 2; c.beginPath(); c.roundRect(-z * 1.62, -z * .62, z * .64, z * 1.24, 3); c.fill(); c.stroke(); c.fillStyle = '#ffffffa0'; c.fillRect(-z * 1.54, -z * .52, z * .14, z * 1.04); c.fillStyle = '#fff6d8'; c.fillRect(-z * 1.36, -z * .34, z * .12, z * .68); c.fillRect(-z * 1.46, -z * .1, z * .32, z * .14); c.restore(); };
  return {
    spans: runs.map((m) => [m.from, m.end]),
    shake: (t) => { const m = now(t); if (!m) return [0, 0]; for (let j = m.n - 1; j >= 0; j--) if (t >= at(m, j)) return jolt(t - at(m, j), 2.5 + j * 2, j === 2 ? .5 : .3); return [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const s = t - m.from, k = b.still ? 1 : ease(cl(s / .4)), out = 1 - cl((t - m.land - .7) / .9), l = b.mid - (b.mid - b.x) * k, r = b.mid + (b.x + b.w - b.mid) * k;
      c.fillStyle = m.old; c.globalAlpha = .16 * (1 - k); c.fillRect(b.x, b.y, b.w, b.h); c.fillStyle = m.col; c.globalAlpha = .36 * out; c.fillRect(l, b.y, r - l, b.h); if (k < 1) { c.fillStyle = '#fff'; c.globalAlpha = .8 * (1 - k); c.fillRect(l - 2, b.y, 4, b.h); c.fillRect(r - 2, b.y, 4, b.h); }
      for (let j = 0; j < m.n; j++) { const s = t - at(m, j); if (s < 0 || s > 1.1) continue; const X = b.lx + b.lw * (.34 + j * .24), Y = b.y + b.h * .62; if (s < .2 && !b.still) { c.globalAlpha = .45 * (1 - s / .2); c.fillStyle = '#fff3cf'; c.fillRect(b.x, b.y, b.w, b.h); }
        c.globalAlpha = 1 - s / 1.1; c.strokeStyle = '#fff3cf'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 7; i++) { let a = i / 7 * TAU + hash(m.land + i + j * 9), x = X, y = Y; c.moveTo(x, y); for (let q = 0; q < 3; q++) { a += (hash(m.land + i * 5 + q + j) - .5) * 1.1; x += Math.cos(a) * 15; y += Math.sin(a) * 10; c.lineTo(x, y); } } c.stroke(); } },
    over(c, t, b) { const m = now(t); if (!m) return; const z = b.wide ? 24 : 19; for (let j = 0; j < m.n; j++) { const s = t - at(m, j), X = b.lx + b.lw * (.34 + j * .24), Y = b.y + b.h * .62; if (s > .5) continue; const rise = ease(cl((t - m.from - j * .06) / .18)), up = b.still ? s < 0 ? 1 : 0 : s < -.09 ? 1 : s < 0 ? (-s / .09) ** 2 : .12 * Math.sin(cl(s / .15) * 3.14);
        c.globalAlpha = rise * (1 - cl((s - .25) / .25)); hammer(c, X, Y - up * (b.h * .3) + (s < 0 && !b.still ? Math.sin(t * 9 + j) * 1.5 : 0), up * 1.15, z, m.old); if (s >= 0) bits(c, X, Y, s / .5, 12, m.land + j * 5, 60, '#ffe9b0', 4); }
      const s = t - at(m, m.n - 1); if (m.n === 3) rings(c, b, s, m.old, 2, 22); if (m.did) stamp(c, b, s - .1, { icon: 'Echo of ' + m.e, txt: b.fmt(m.did), sub: m.n > 1 ? `×${m.n}` : '', k: m.n === 3 ? 1 : 4, word: ' ', hold: m.n === 3 ? 1.7 : 1.1 }); },
  };
});
// Holy Shield: four plates of light stand in the bar, and every block breaks one and stings the boss.
moment('Paladin', 'Protection', (me, K) => {
  const { cl, ease, hash, TAU, total, jolt, rings, bits, stamp } = K;
  const zaps = me.hits('Holy Shield'), runs = []; for (const a of me.auras('Holy Shield', true)) { const l = [[a.from, 4], ...a.n], ups = l.filter((q, j) => !j || q[1] > l[j - 1][1]); ups.forEach((u, j) => { const from = Math.max(0, u[0]), to = ups[j + 1] ? ups[j + 1][0] : a.to; if (to - from < .2) return; const hits = zaps.filter((h) => h.t > from && h.t <= to + .08).slice(0, 4), drops = l.filter((q) => q[0] > from && q[0] <= to && q[1] < 4).map((q) => ({ t: q[0], amt: 0 })), broke = hits.length >= drops.length ? hits : drops; runs.push({ from, end: Math.min(to, broke.length === 4 ? broke[3].t : 1e9), broke, did: total(hits), all: broke.length === 4 }); }); }
  const now = (t) => runs.findLast((m) => t >= m.from && t < m.end + .7), won = (t) => runs.findLast((m) => m.all && t >= m.end && t < m.end + 1.6), last = (t) => { for (let j = runs.length - 1; j >= 0; j--) { if (runs[j].from > t) continue; const h = runs[j].broke.findLast((q) => q.t <= t); return h ? { t: h.t, all: runs[j].all && h === runs[j].broke[3] } : null; } return null; };
  const spot = (b, j) => b.lx + b.lw * (.3 + j * .19), plate = (c, X, Y, w, h) => { c.beginPath(); c.moveTo(X - w, Y - h * .8); c.quadraticCurveTo(X, Y - h * 1.12, X + w, Y - h * .8); c.quadraticCurveTo(X + w, Y + h * .35, X, Y + h); c.quadraticCurveTo(X - w, Y + h * .35, X - w, Y - h * .8); };
  return {
    spans: runs.map((m) => [m.from, m.end + (m.all ? 1.7 : .7)]),
    shake: (t) => { const h = last(t); return h ? jolt(t - h.t, h.all ? 5 : 1.8, h.all ? .45 : .2) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const out = cl((t - m.end) / .6), Y = b.y + b.h / 2, H = b.h * .4, W = Math.min(H * .85, b.lw * .085); for (let j = 0; j < 4; j++) { const X = spot(b, j), hit = m.broke[j], s = hit ? t - hit.t : -1, up = b.still ? 1 : ease(cl((t - m.from - j * .05) / .22));
        if (s >= 0) { if (s < .7) { c.globalAlpha = .8 * (1 - s / .7); c.fillStyle = '#ffd98a'; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + hash(hit.t + i), d = b.still ? 8 : 8 + s * 70, x = X + Math.cos(a) * d, y = Y + Math.sin(a) * d * .7 + s * s * 60; c.beginPath(); c.moveTo(x, y - 8); c.lineTo(x + 7, y + 4); c.lineTo(x - 5, y + 6); c.fill(); } } continue; }
        const drop = out * 14; c.globalAlpha = up * (1 - out); plate(c, X, Y + drop + (1 - up) * 18, W, H); c.fillStyle = out ? '#8d97a830' : '#ffc04a38'; c.fill(); c.strokeStyle = out ? '#8d97a8' : '#ffd98a'; c.lineWidth = 2; c.globalAlpha *= .75; c.stroke(); c.beginPath(); c.moveTo(X, Y + drop - H * .6); c.lineTo(X, Y + drop + H * .5); c.moveTo(X - W * .55, Y + drop - H * .15); c.lineTo(X + W * .55, Y + drop - H * .15); c.globalAlpha *= .5; c.stroke(); } },
    over(c, t, b) { const m = now(t); if (m && !b.still) for (const [j, h] of m.broke.entries()) { const s = t - h.t; if (s < 0 || s > .28) continue; const X = spot(b, j), Y = b.y + b.h / 2, E = b.x + b.w; c.globalAlpha = 1 - s / .28; for (const [w, col] of [[5, '#ffc04a'], [2, '#fff']]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(X, Y); for (let i = 1; i < 7; i++) c.lineTo(X + (E - X) * i / 6, Y + (i < 6 ? (hash(h.t + i) - .5) * 30 : 0)); c.stroke(); } }
      const w = won(t); if (w) { rings(c, b, t - w.end, '#ffc04a', 2, 18); stamp(c, b, t - w.end - .08, { icon: 'Holy Shield', txt: w.did ? b.fmt(w.did) : '4', sub: w.did ? '×4' : '', k: 2, word: ' ', hold: 1.4 }); } },
  };
});
// Light's Vigil: the sun waits under the edge of the bar and climbs; Holy Shock on the same raider brings it up at once.
moment('Paladin', 'Holy', (me, K) => {
  const { cl, ease, hash, TAU, total, jolt, rings, bits, stamp } = K;
  const D = R.fight.D, runs = D.auras.filter((a) => a[5] === me.i && a[1] === "Light's Vigil" && a[0] >= 0).map((a) => { const p = me.pressed('Holy Shock').find((p) => p.to === a[0] && Math.abs(p.e - a[3]) < .35), l = p ? me.heals("Light's Vigil").filter((h) => Math.abs(h.t - a[3]) < .4) : []; return { from: Math.max(0, a[2]), end: Math.min(a[3], me.len), won: !!p, did: total(l), n: l.length }; }).sort((a, b) => a.from - b.from);
  const now = (t) => runs.findLast((m) => t >= m.from && t < m.end + (m.won ? 2 : .9));
  return {
    spans: runs.map((m) => [m.from, m.end + (m.won ? 2 : .9)]),
    shake: (t) => { const m = now(t); return m && m.won ? jolt(t - m.end, 6, .5) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const s = t - m.end, wait = cl((Math.min(t, m.end) - m.from) / 10), out = m.won ? cl((s - .9) / 1) : cl(s / .9), up = s < 0 ? .12 + .3 * ease(wait) : m.won ? .42 + (b.still ? .3 : .3 * ease(cl(s / .3))) : .42 * (1 - out), X = b.lx + b.lw * .8, Y = b.y + b.h * (1.12 - up), r = b.h * .3, lit = s < 0 ? .3 + .35 * wait : m.won ? 1 : .3 * (1 - out), grey = !m.won && s > 0;
      K.fill(c, b, .75 * lit * (1 - out) * cl((t - m.from) * 3), grey ? '#3a4152' : '#6a3a5a', grey ? '#59606e' : '#ffb04a');
      if (!grey) { const n = 18, turn = b.still ? 0 : t * .12, far = b.w; c.fillStyle = '#fff0b8'; c.globalAlpha = (s < 0 ? .05 + .08 * wait : .42) * (1 - out); c.beginPath(); for (let j = 0; j < n; j++) { const a = turn + j / n * TAU; c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * far, Y + Math.sin(a) * far); c.lineTo(X + Math.cos(a + .16) * far, Y + Math.sin(a + .16) * far); } c.fill(); }
      c.globalAlpha = (1 - out) * cl((t - m.from) * 3); const g = c.createRadialGradient(X, Y, r * .5, X, Y, r * 2.4); g.addColorStop(0, grey ? '#8d97a8aa' : '#ffe9a8ee'); g.addColorStop(1, '#ffb04a00'); c.fillStyle = g; c.fillRect(X - r * 3, b.y, r * 6, b.h); c.fillStyle = grey ? '#8d97a8' : '#ffe08a'; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill();
      if (m.won && s >= 0 && s < .35 && !b.still) { c.globalAlpha = .85 * (1 - s / .35); c.fillStyle = '#fffbe6'; c.fillRect(b.x, b.y, b.w, b.h); } },
    over(c, t, b) { const m = now(t); if (!m || !m.won || t < m.end) return; const s = t - m.end; rings(c, b, s, '#ffe08a', 3, 26); if (!b.still) bits(c, b.lx + b.lw * .8, b.ly, s / 1, 26, m.end, 170, '#ffe9b0', 5, -20); if (m.did) stamp(c, b, s - .08, { icon: "Light's Vigil", txt: '+' + b.fmt(m.did), sub: m.n > 1 ? `×${m.n}` : '', k: 2, word: 'Sunrise!' }); },
  };
});
})(globalThis.REPLAY);
