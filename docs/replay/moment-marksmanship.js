// Marksmanship hunters' signature moment on the beat bar. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
// ---- the lane goes dark round a scope that closes in on every Sniper Shot; a critical one shatters the glass. Luck, so no grade ----
moment('Hunter', 'Marksmanship', (me, K) => {
  const { cl, ease, hash, TAU } = K, AIM = 1.25, shots = me.pressed('Sniper Shot').filter((p) => p.res !== 3 && p.amt > 0 && p.e >= 0), now = (t) => shots.findLast((p) => t >= p.e - AIM && t < p.e + 1.6);
  return {
    spans: shots.map((p) => [p.e - AIM, p.e + 1.6]), shake: (t) => { const p = now(t); return p ? K.jolt(t - p.e, p.res === 2 ? 10 : 3.5, p.res === 2 ? .6 : .35) : [0, 0]; },
    under(c, t, b) { const p = now(t); if (p) K.flash(c, b, t - p.e, .3, p.res === 2 ? .95 : .45, '#fff'); },
    over(c, t, b) { const p = now(t); if (!p) return; const { still } = b, s = t - p.e, crit = p.res === 2, x = b.lx, w = b.lw, y = b.wide ? b.y : b.ly - 42, h = b.wide ? b.h : 84, a = (still ? 1 : ease(cl((s + AIM) / .45))) * (1 - cl((s - .25) / .5)), sway = still || s >= 0 ? 0 : cl(-s / AIM) ** 2, X = b.mid + Math.sin(s * 7) * 26 * sway, Y = b.ly + Math.cos(s * 5.3) * 12 * sway - (s > 0 && !still ? 12 * cl(1 - s / .4) : 0), r = 33 + (1 - cl((s + AIM) / AIM)) * 60;
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
      if (a > 0) { c.globalAlpha = a * .8; c.fillStyle = '#020504'; c.beginPath(); c.rect(x, y, w, h); c.moveTo(X + r, Y); c.arc(X, Y, r, 0, TAU, true); c.fill('evenodd'); c.globalAlpha = a * .13; c.fillStyle = '#6fe08a'; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.fill(); c.globalAlpha = a; c.strokeStyle = '#04070d'; c.lineWidth = 7; c.beginPath(); c.arc(X, Y, r + 2, 0, TAU); c.stroke(); c.strokeStyle = '#8fa39a'; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, r, 0, TAU); c.stroke();
        const col = s > -.18 ? '#ff4a3a' : '#d8ffe2'; c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); for (const q of [-1, 1]) { c.moveTo(X + q * r, Y); c.lineTo(X + q * 8, Y); c.moveTo(X, Y + q * r); c.lineTo(X, Y + q * 8); for (let j = 2; j < 7; j++) if (j * 8 < r) { const o = q * j * 8; c.moveTo(X + o, Y - 3); c.lineTo(X + o, Y + 3); c.moveTo(X - 3, Y + o); c.lineTo(X + 3, Y + o); } } c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(X, Y, s > -.18 ? 3 : 2, 0, TAU); c.fill(); if (s < 0) { c.strokeStyle = '#ff4a3a'; c.lineWidth = 3; c.beginPath(); c.arc(X, Y, r + 7, -1.57, -1.57 + TAU * cl((s + AIM) / AIM)); c.stroke(); } }
      if (s >= 0) { const N = crit ? 14 : 7, far = (crit ? Math.max(w * .55, 180) : 62) * (still ? 1 : ease(cl(s / .1))); c.globalAlpha = cl((1.6 - s) * 2) * .95; for (const [lw, col] of [[3, '#04070daa'], [1.3, '#eaf6ff']]) { c.lineWidth = lw; c.strokeStyle = col; c.beginPath(); for (let j = 0; j < N; j++) { let q = j / N * TAU + hash(p.e + j) * .4, X1 = b.mid, Y1 = b.ly; c.moveTo(X1, Y1); const L = far * (.4 + .6 * hash(p.e + j * 3)); for (let k = 0; k < 5; k++) { q += (hash(p.e + j * 9 + k) - .5) * .5; X1 += Math.cos(q) * L / 5; Y1 += Math.sin(q) * L / 5 * .75; c.lineTo(X1, Y1); } } c.stroke(); } c.fillStyle = '#04070d'; c.beginPath(); c.arc(b.mid, b.ly, crit ? 7 : 5, 0, TAU); c.fill(); }
      c.restore(); if (s < 0) return;
      if (!still && s < .8) { c.save(); c.globalAlpha = 1 - s / .8; c.translate(b.mid + 30 + s * 190, b.ly - 14 - s * 130 + s * s * 300); c.rotate(s * 22); c.fillStyle = '#d9a23c'; c.fillRect(-7, -2.5, 14, 5); c.fillStyle = '#8a5f1a'; c.fillRect(-7, -2.5, 3, 5); c.restore(); }
      if (crit) K.rings(c, b, s, '#ff5a4a', 3, 28); K.stamp(c, b, s, crit ? { icon: 'Sniper Shot', txt: b.fmt(p.amt) + '!', k: 1, word: 'Bullseye!', hold: 1.6 } : { icon: 'Sniper Shot', txt: b.fmt(p.amt), k: 3, small: true, hold: 1.2 }); },
  };
});
})(globalThis.REPLAY);
