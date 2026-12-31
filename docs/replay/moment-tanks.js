// Every tank's signature moment on the beat bar: living through a big dip. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
// ---- under a quarter health the bar beats like a heart; back over 60% within six seconds, a shield slams shut round it and says who did it ----
moment('*', null, (me, K) => {
  if (me.role !== 'tank') return null; const { cl, ease, TAU } = K, D = R.fight.D, raid = R.fight.raid, runs = []; let m = null;
  for (let t = 0; t <= me.len; t += .1) { const h = K.health(me.i, t), dead = R.fight.down(me.i, t); if (!m) { if (h > 0 && h < .25 && !dead) m = { from: t, low: h }; continue; } if (!dead && h > 0) m.low = Math.min(m.low, h); if (dead || h <= 0) { m.end = t; m.fell = true; } else if (h > .6) { m.end = t; m.saved = t - m.from < 6; } else if (t - m.from > 10) m.end = t; if (m.end) { runs.push(m); m = null; } }
  for (const q of runs) if (q.saved) { q.to = K.health(me.i, q.end); let top = null; for (const h of D.heals) if (h[2] === me.i && h[0] >= q.from - .2 && h[0] <= q.end + .15 && (!top || h[3] > top[3])) top = h; q.by = top; q.icon = top ? D.spells[top[4]] : 'Shield Wall'; q.who = top && raid[top[1]] ? top[1] === me.i ? 'themselves' : raid[top[1]].name.split('-')[0] : ''; }
  const tail = (q) => q.saved ? 1.9 : .5, now = (t) => runs.findLast((q) => t >= q.from && t < q.end + tail(q)), BEAT = .62;
  return {
    small: true, spans: runs.map((q) => [q.from, q.end + tail(q)]), shake: (t) => { const q = now(t); return q && q.saved ? K.jolt(t - q.end, 7, .5) : [0, 0]; },
    under(c, t, b) { const q = now(t); if (!q) return; const { x, y, w, h, still } = b, s = t - q.end, a = cl((t - q.from) / .15) * (1 - cl(s / .5)), u = ((t - q.from) % BEAT) / BEAT, pulse = still ? .5 : Math.max(0, 1 - u * 3) + .6 * Math.max(0, 1 - Math.abs(u - .3) * 7); if (a > 0) { K.fill(c, b, a * (.45 + .35 * pulse), '#5a0a12', '#1c0408'); c.globalAlpha = a * .9; c.strokeStyle = '#ff5a5a'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.beginPath(); const P = 92, off = still ? 0 : (t - q.from) / BEAT * P; for (let j = 0; j <= 60; j++) { const X = b.lx + b.lw * j / 60, k = (((X - b.lx + off) % P) + P) % P / P, v = k < .1 ? 0 : k < .16 ? 9 : k < .24 ? -26 : k < .32 ? 18 : k < .4 ? -5 : 0; if (j) c.lineTo(X, b.ly + v); else c.moveTo(X, b.ly + v); } c.stroke(); }
      if (q.saved && s >= 0) { K.fill(c, b, .85 * (1 - cl((s - 1.2) / .6)), '#8a6a1e', '#2a1e08'); K.flash(c, b, s, .4, .9, '#fff3cf'); } },
    over(c, t, b) { const q = now(t); if (!q || !q.saved) return; const { x, y, w, h, still } = b, s = t - q.end; if (s < -.12 || s > 1.9) return;
      // two halves of a wall close from the sides
      const k = still ? 1 : cl((s + .12) / .12), a = 1 - cl((s - .1) / .5); if (a > 0) { c.globalAlpha = a; c.fillStyle = '#ffe08a'; c.fillRect(x - 6, y - 3, (w / 2 + 6) * k, 4); c.fillRect(x + w + 6 - (w / 2 + 6) * k, y - 3, (w / 2 + 6) * k, 4); c.fillRect(x - 6, y + h - 1, (w / 2 + 6) * k, 4); c.fillRect(x + w + 6 - (w / 2 + 6) * k, y + h - 1, (w / 2 + 6) * k, 4); c.fillRect(x - 6, y - 3, 5, h + 6); c.fillRect(x + w + 1, y - 3, 5, h + 6); }
      if (s < 0) return; K.rings(c, b, s, '#ffe08a', 3, 28); if (!still) K.bits(c, b.lx + b.lw * .6, b.ly, s / .9, 30, q.from, 190, '#ffe9a0', 5); K.stamp(c, b, s, { icon: q.icon, txt: `${Math.max(1, Math.round(q.low * 100))}% to ${Math.round(q.to * 100)}%`, sub: q.who ? 'by ' + q.who : undefined, k: 1, word: 'Saved!', col: '#fff0b8', hold: 1.9 }); },
  };
});
})(globalThis.REPLAY);
