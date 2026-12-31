// Shamans' signature moments on the beat bar. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
const fork = (K, c, x0, y0, x1, y1, seed, wide, col) => { c.strokeStyle = col; c.lineWidth = wide; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(x0, y0); const n = 6; for (let j = 1; j < n; j++) c.lineTo(x0 + (x1 - x0) * j / n + (K.hash(seed + j) - .5) * 26, y0 + (y1 - y0) * j / n + (K.hash(seed + j * 3) - .5) * 6); c.lineTo(x1, y1); c.stroke(); };
// Lightning Bolt lands as a thin fork; when it echoes, a second, brighter one strikes along the very same way.
moment('Shaman', 'Elemental', (me, K) => {
  const { cl, ease, hash, TAU, total, jolt, rings, bits, stamp } = K;
  const all = me.hits('Lightning Bolt').filter((h) => h.amt > 0).sort((a, b) => a.t - b.t), left = new Set(all), press = me.pressed('Lightning Bolt').filter((p) => p.res < 3 && p.amt), bolts = []; for (const p of press) { const h = all.find((q) => left.has(q) && q.amt === p.amt && q.t > p.e - .1 && q.t < p.e + 3); if (h) { left.delete(h); bolts.push({ t: h.t, amt: h.amt, crit: h.crit, seed: h.t }); } }
  for (const h of left) { const near = bolts.filter((q) => !q.echo && Math.abs(q.t - h.t) < 1.6).sort((a, b) => Math.abs(a.t - h.t) - Math.abs(b.t - h.t))[0]; if (near) bolts.push({ t: h.t, amt: h.amt, crit: h.crit, seed: near.seed, echo: true }); } bolts.sort((a, b) => a.t - b.t); const see = (t) => bolts.filter((q) => t >= q.t && t < q.t + 1);
  return {
    small: true, spans: bolts.map((q) => [q.t, q.t + (q.echo ? 1 : .25)]),
    shake: (t) => { const q = bolts.findLast((q) => q.echo && q.t <= t); return q ? jolt(t - q.t, q.crit ? 5 : 3, .3) : [0, 0]; },
    under(c, t, b) { for (const q of see(t)) { const s = t - q.t, x0 = b.mid + (hash(q.seed) - .4) * 150, dim = q.echo ? .5 : .22; if (s > dim) continue; const k = b.still ? .7 : s < .05 || (q.echo && s > .11 && s < .17) ? 1 : 1 - s / dim; if (q.echo) { c.globalAlpha = k * .42; c.fillStyle = '#bcd4ff'; c.fillRect(b.x, b.y, b.w, b.h); } c.globalAlpha = k * (q.echo ? 1 : .7); if (q.echo) fork(K, c, x0, b.y - 4, b.mid, b.ly, q.seed, 7, '#5aa8ff88'); fork(K, c, x0, b.y - 4, b.mid, b.ly, q.seed, q.echo ? 3 : 1.6, q.echo ? '#fff' : '#8fb8ff'); if (q.echo) { fork(K, c, b.mid, b.ly, b.mid + 110 + hash(q.seed) * 60, b.y + b.h, q.seed + 5, 2, '#bcd4ff'); fork(K, c, b.mid, b.ly, b.mid - 70, b.y + b.h, q.seed + 9, 1.5, '#bcd4ff'); } } },
    over(c, t, b) { for (const q of see(t)) if (q.echo) { const s = t - q.t, k = ease(cl(s / .5)), pop = b.still ? 1 : 1 + .7 * (1 - ease(cl(s / .14))), f = q.crit ? 24 : 18; if (!b.still) bits(c, b.mid, b.ly, s / .45, 12, q.seed, 60, '#dfeaff', 3.5); c.save(); c.globalAlpha = cl((1 - s) * 3); c.translate(b.mid + 58, b.y + b.h * .42 - (b.still ? 0 : k * 10)); c.scale(pop, pop); b.say(c, '+' + b.fmt(q.amt) + (q.crit ? '!' : ''), 0, 0, q.crit ? '#ffd23c' : '#9fc8ff', f, 'left', 5); c.restore(); } },
  };
});
// Chain Heal hops on from whoever it was cast on, a splash for each raider it reached after that.
moment('Shaman', 'Restoration', (me, K) => {
  const { cl, ease, hash, TAU, total, jolt, rings, bits, stamp } = K;
  const raid = R.fight.D.raid, heals = me.heals('Chain Heal'), runs = me.pressed('Chain Heal').filter((p) => p.res !== 4).map((p) => ({ from: p.e, l: heals.filter((h) => h.t > p.e - .12 && h.t < p.e + .9).sort((a, b) => (b.to === p.to) - (a.to === p.to) || b.amt - a.amt).filter((h) => h.to !== p.to).slice(0, 4) })).filter((m) => m.l.length), now = (t) => runs.findLast((m) => t >= m.from && t < m.from + 1.9), HOP = .17;
  return {
    small: true, spans: runs.map((m) => [m.from, m.from + 1.9]),
    under(c, t, b) { const m = now(t); if (!m) return; const s = t - m.from, k = cl(s / .3) * (1 - cl((s - 1.1) / .8)), n = m.l.length, H = 6 + n * 5; c.globalAlpha = .5 * k; c.fillStyle = '#2a8fb0'; c.beginPath(); c.moveTo(b.x, b.y + b.h); for (let j = 0; j <= 30; j++) c.lineTo(b.x + b.w * j / 30, b.y + b.h - H * k - (b.still ? 0 : Math.sin(j * .9 + t * 5) * 3)); c.lineTo(b.x + b.w, b.y + b.h); c.fill(); },
    over(c, t, b) { const m = now(t); if (!m) return; const s = t - m.from, fade = 1 - cl((s - 1.3) / .6), X = (j) => j < 0 ? b.mid : b.mid + (b.lx + b.lw - 40 - b.mid) * (j + 1) / Math.max(4, m.l.length + 1), Y = b.ly; m.l.forEach((h, j) => { const g = b.still ? 1 : cl((s - j * HOP) / HOP), x0 = X(j - 1), x1 = X(j), way = (k) => [x0 + (x1 - x0) * k, Y - Math.sin(k * 3.1416) * b.h * .42]; if (g <= 0) return;
        c.lineCap = 'round'; for (const [w, col, al] of [[7, '#2a8fb0', .5], [3, '#b8f2ff', .9]]) { c.globalAlpha = al * fade * (1 - .5 * cl((s - (j + 1) * HOP) / .8)); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 12; i++) { const [x, y] = way(g * i / 12); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
        if (g < 1) return; const q = s - (j + 1) * HOP, r = raid[h.to]; if (!b.still) bits(c, x1, Y, q / .5, 10, m.from + j * 7, 34, '#b8f2ff', 3.2, 30); c.globalAlpha = fade; c.beginPath(); c.arc(x1, Y, b.still ? 7 : 7 + 5 * (1 - ease(cl(q / .2))), 0, 7); c.fillStyle = r ? r.color : '#b8f2ff'; c.fill(); c.strokeStyle = '#04070d'; c.lineWidth = 2; c.stroke(); b.say(c, '+' + b.fmt(h.amt) + (h.crit ? '!' : ''), x1, Y + 25, h.crit ? '#ffd23c' : '#c9f7d8', h.crit ? 16 : 14, 'center', 4); }); },
  };
});
})(globalThis.REPLAY);
