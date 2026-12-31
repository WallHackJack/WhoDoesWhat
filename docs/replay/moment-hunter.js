// Hunters' signature moments on the beat bar. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
// Bestial Wrath: the bar goes red, something looks out of it, and each of the pet's bites leaves its claws in it.
moment('Hunter', 'BeastMastery', (me, K) => {
  const { cl, ease, hash, TAU, total, jolt, rings, bits, stamp } = K;
  const D = R.fight.D, pet = D.hits.filter((h) => h[1] === me.i && h[4] & 4 && h[2] > 0).map((h) => ({ t: h[0], amt: h[2], crit: !!h[5] })), runs = me.pressed('Bestial Wrath').map((p) => { const end = Math.min(p.e + 18, me.len), l = pet.filter((h) => h.t >= p.e && h.t <= end); return { from: p.e, end, l, did: total(l) }; }).filter((m) => m.end - m.from > 1);
  const time = runs.reduce((n, m) => n + m.end - m.from, 0), usual = (total(pet) - runs.reduce((n, m) => n + m.did, 0)) / Math.max(1, me.len - time); for (const m of runs) m.more = usual > 0 ? m.did / (m.end - m.from) / usual : 0;
  const now = (t) => runs.findLast((m) => t >= m.from && t < m.end + 1.9);
  return {
    spans: runs.map((m) => [m.from, m.end + 1.9]),
    shake: (t) => { const m = now(t); if (!m) return [0, 0]; if (t >= m.end) return m.did ? jolt(t - m.end, 6, .5) : [0, 0]; const s = t - m.from; if (s < .5) return jolt(s, 6, .5); const h = m.l.findLast((q) => q.t <= t); return h && h.crit ? jolt(t - h.t, 2, .18) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const s = t - m.from, out = cl((t - m.end) / .8), k = b.still ? 1 : ease(cl(s / .3)), beat = b.still ? 0 : .5 + .5 * Math.sin(t * 7), X = b.lx + b.lw * .74, Y = b.y + b.h * .5;
      K.fill(c, b, (.78 + beat * .1) * k * (1 - out), '#6a0c12', '#2a0408'); if (s < .25 && !b.still) { c.globalAlpha = .8 * (1 - s / .25); c.fillStyle = '#ff5a3c'; c.fillRect(b.x, b.y, b.w, b.h); }
      // the eyes: open with a snap, blink now and then, and close as it runs out
      const nap = (t - m.from) % 4.3, open = cl((s - .15) / .12) * (b.still ? 1 : nap > 4.1 ? Math.abs(nap - 4.2) / .1 : 1) * (1 - cl((t - m.end + .25) / .25)), z = Math.min(24, b.h * .26); if (open > .02) for (const d of [-1, 1]) { c.save(); c.translate(X + d * z * 1.5, Y); c.scale(d, 1); c.rotate(.3); c.globalAlpha = 1; const g = c.createRadialGradient(0, 0, 1, 0, 0, z * 1.8); g.addColorStop(0, '#ffb02a66'); g.addColorStop(1, '#ffb02a00'); c.fillStyle = g; c.fillRect(-z * 2, -z * 2, z * 4, z * 4); c.beginPath(); c.moveTo(-z, 0); c.quadraticCurveTo(-z * .1, -z * .85 * open, z, -z * .15 * open); c.quadraticCurveTo(z * .1, z * .7 * open, -z, 0); c.fillStyle = '#ffc93c'; c.fill(); c.clip(); c.fillStyle = '#1a0405'; c.beginPath(); c.ellipse(0, -z * .05, z * .13, z * .6, 0, 0, 7); c.fill(); c.restore(); }
      for (const h of m.l) { const q = t - h.t; if (q < 0) break; if (q > .55) continue; const L = (h.crit ? 46 : 28) * (b.wide ? 1 : .8), x = b.lx + b.lw * (.06 + .88 * hash(h.t * 3.1)), y = b.y + b.h * (.28 + .44 * hash(h.t * 7.7)), a = (hash(h.t) < .5 ? .9 : 2.2) + (hash(h.t * 5) - .5) * .5, go = b.still ? 1 : cl(q / .07); c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = 1 - cl((q - .15) / .4); for (const o of [-1, 0, 1]) { const w = h.crit ? 4.5 : 3, l = L * (o ? .8 : 1); c.fillStyle = h.crit ? '#ffd9a0' : '#ff8a70'; c.beginPath(); c.moveTo(-l, o * 9); c.quadraticCurveTo(0, o * 9 - w, -l + l * 2 * go, o * 9); c.quadraticCurveTo(0, o * 9 + w, -l, o * 9); c.fill(); } c.restore(); } },
    over(c, t, b) { const m = now(t); if (!m) return; const s = t - m.end; if (s < 0) { const k = (m.end - t) / 18; c.globalAlpha = 1; c.fillStyle = '#04070d'; c.fillRect(b.lx, b.y - 2, b.lw - 6, 4); c.fillStyle = -s < 3 ? '#ffd23c' : '#ff5a3c'; c.fillRect(b.lx, b.y - 2, (b.lw - 6) * k, 4); return; }
      if (!m.did) return; rings(c, b, s, '#ff5a3c', 2, 22); stamp(c, b, s, { icon: 'Bestial Wrath', txt: b.fmt(m.did), sub: m.more ? `×${m.more.toFixed(1)}` : '', k: m.more ? Math.min(3, K.rank(m.more, [3.5, 2.7, 2.2])) : 3, word: m.more >= 2.2 ? undefined : ' ' }); },
  };
});
// Expose Prey opens a trap's jaws at the edges of the bar, and Mongoose Bite snaps them shut.
moment('Hunter', 'Survival', (me, K) => {
  const { cl, ease, hash, TAU, total, jolt, rings, bits, stamp } = K;
  const runs = me.auras('Expose Prey', true).map((a) => { const p = me.pressed('Mongoose Bite').find((p) => p.res < 3 && Math.abs(p.e - a.to) < .4); return { from: Math.max(0, a.from), end: p ? p.e : Math.min(a.to, me.len), p }; }), now = (t) => runs.findLast((m) => t >= m.from && t < m.end + .7);
  return {
    spans: runs.map((m) => [m.from, m.end + .7]),
    shake: (t) => { const m = now(t); return m && m.p ? jolt(t - m.end, m.p.res === 2 ? 7 : 4.5, .35) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const s = t - m.end, k = ease(cl((t - m.from) / .25)), snap = s < 0 || !m.p ? 0 : s < .07 ? s / .07 : 1 - ease(cl((s - .22) / .4)), gone = s < 0 ? 0 : m.p ? cl((s - .3) / .4) : cl(s / .4), n = Math.round(b.w / 30), z = b.w / n, mid = b.h / 2, tip = 11 + (s < 0 && !b.still ? Math.sin(t * 22) * .8 : 0), Y = (tip + (mid - tip + 5) * snap) * k * (1 - (m.p ? 0 : gone));
      if (m.p && s >= 0 && s < .3 && !b.still) { c.globalAlpha = .5 * (1 - s / .3); c.fillStyle = m.p.res === 2 ? '#ffd23c' : '#ff7a4a'; c.fillRect(b.x, b.y, b.w, b.h); } c.globalAlpha = (1 - gone) * (snap ? .85 : .7); for (const d of [1, -1]) { const e = d > 0 ? b.y : b.y + b.h, off = d > 0 ? 0 : z / 2; c.beginPath(); c.moveTo(b.x - z, e); for (let j = -1; j <= n; j++) { const x = b.x + j * z + off; c.lineTo(x, e + d * (Y - Math.min(Y, 13) * .9)); c.lineTo(x + z / 2, e + d * Y); } c.lineTo(b.x + b.w + z, e + d * (Y - Math.min(Y, 13) * .9)); c.lineTo(b.x + b.w + z, e); c.closePath(); c.fillStyle = '#59616f'; c.fill(); c.strokeStyle = '#c9d3e2'; c.lineWidth = 1.5; c.stroke(); } },
    over(c, t, b) { const m = now(t); if (!m || !m.p || t < m.end) return; const s = t - m.end; rings(c, b, s, '#ff7a4a', 1, 14); if (!b.still) bits(c, b.mid, b.ly, s / .5, 16, m.end, 90, '#ffe0b0', 3.5); },
  };
});
})(globalThis.REPLAY);
