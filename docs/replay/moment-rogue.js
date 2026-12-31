// Rogues' signature moments on the beat bar (Subtlety's Death Mark is in spec-rogue.js). How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
// ---- Combat: Blade Flurry and Adrenaline Rush count hits like a fighting game. All in steel blue, so the fire on the bar stays the only orange ----
moment('Rogue', 'Combat', (me, K) => {
  const { cl, ease, hash } = K, runs = []; for (const a of [...me.auras('Blade Flurry', true), ...me.auras('Adrenaline Rush', true)].filter((a) => a.from >= 0).sort((a, b) => a.from - b.from)) { const l = runs.at(-1), to = Math.min(a.to, me.len); if (l && a.from < l.end) l.end = Math.max(l.end, to); else runs.push({ from: a.from, end: to, cut: a.to > me.len }); }
  // sums: what they had done after each hit; a window in which nothing could be hit for long isn't judged
  for (const m of runs) { m.hits = K.allHits(me).filter((h) => h.t >= m.from && h.t <= m.end); let n = 0, gap = 0, was = m.from; m.sums = m.hits.map((h) => { gap = Math.max(gap, h.t - was); was = h.t; return n += h.amt; }); m.did = n; const time = m.end - m.from; m.free = m.cut || time < 8 || Math.max(gap, m.end - was) > 4 || K.died(me, m.from, m.end); m.k = m.free ? 3 : K.rank(m.hits.length / time * 15, [58, 50, 40, 32, 24]); }
  const list = runs.filter((m) => m.hits.length > 4), now = (t) => list.findLast((m) => t >= m.from && t < m.end + 1.9);
  return {
    spans: list.map((m) => [m.from, m.end + 1.9]),
    shake: (t) => { const m = now(t); if (!m) return [0, 0]; if (t >= m.end) return K.jolt(t - m.end, [9, 7, 5, 3, 2, 1][m.k], .6); const j = K.last(m.hits, t); return j < 0 ? [0, 0] : K.jolt(t - m.hits[j].t, Math.min(2.6, .5 + j * .035) * (m.hits[j].crit ? 1.6 : 1), .16); },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, j = K.last(m.hits, Math.min(t, m.end)), rush = cl((j + 1) / 50), s = t - m.end, a = cl((t - m.from) / .15) * (1 - cl(s / .8)); K.fill(c, b, a * .88, '#1d3550', '#0a1220');
      if (!still) for (let i = 0; i < 26; i++) { const v = 500 + hash(i) * 900, L = 40 + hash(i * 3) * 130, X = x + w - (t * v + hash(i * 7) * 3000) % (w + L), x0 = Math.max(x, X), x1 = Math.min(x + w, X + L); if (x1 <= x0) continue; c.globalAlpha = a * (.12 + rush * .4 * hash(i * 5)); c.fillStyle = i % 3 ? '#8fd0ff' : '#fff'; c.fillRect(x0, y + hash(i * 2) * h, x1 - x0, 1 + hash(i * 9) * 2); }
      if (j >= 0 && s < 0) K.flash(c, b, t - m.hits[j].t, .1, .2, m.hits[j].crit ? '#ffe98a' : '#fff'); K.flash(c, b, s, .4, m.k < 4 ? .85 : .3, '#fff'); },
    over(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.end, j = K.last(m.hits, t), n = j + 1;
      // the time left, as a fighter's health bar on the top edge
      if (s < .2) { const k = 1 - cl((t - m.from) / (m.end - m.from)); c.globalAlpha = 1 - cl(s / .2); c.fillStyle = '#04070d'; c.fillRect(x - 1, y - 4, w + 2, 7); c.fillStyle = '#23405e'; c.fillRect(x, y - 3, w, 5); c.fillStyle = k < .2 ? '#ff5a4a' : '#7fd0ff'; c.fillRect(x + w * (1 - k), y - 3, w * k, 5); }
      if (s < 0) { if (!n) return; const q = m.hits[j], e = t - q.t, pop = still ? 1 : 1 + (q.crit ? .5 : .25) * (1 - ease(cl(e / .13))), f = (b.wide ? 42 : 30) + Math.min(12, n * .22), X = b.lx + b.lw * (b.wide ? .76 : .66), Y = b.wide ? y + h / 2 + 2 : b.ly, col = n > 50 ? '#fff06a' : n > 35 ? '#8fe8ff' : n > 18 ? '#bfe4ff' : '#fff'; c.save(); c.translate(X, Y); c.transform(1, -.05, -.22, 1, 0, 0); c.save(); c.scale(pop, pop); b.say(c, String(n), 0, f * .33, col, f, 'right', 9); c.restore(); b.say(c, n === 1 ? 'HIT' : 'HITS', 10, 1, '#fff', b.wide ? 22 : 17, 'left', 6); b.say(c, b.fmt(m.sums[j]), 10, b.wide ? 21 : 17, col, b.wide ? 17 : 14, 'left', 5); c.restore();
        if (e < .18 && !still) { const a = hash(q.t) * 2 - 1; c.globalAlpha = 1 - e / .18; c.strokeStyle = q.crit ? '#ffe98a' : '#fff'; c.lineWidth = q.crit ? 5 : 3; c.beginPath(); c.moveTo(X - 70, Y - 30 * a - 8); c.lineTo(X + 30, Y + 30 * a - 8); c.stroke(); } return; }
      if (m.k < 3) { K.rings(c, b, s, '#8fd0ff', 3 - m.k); if (!still) K.bits(c, b.lx + b.lw * .6, b.ly, s / .8, 12 + (5 - m.k) * 8, m.end, 190, '#bfe4ff', 5); } K.stamp(c, b, s, { icon: 'Blade Flurry', txt: `${m.hits.length} hits`, sub: b.fmt(m.did), k: m.k, word: m.free ? ' ' : undefined, hold: 1.9 }); },
  };
});
// ---- Assassination: Cold Blood freezes the bar; one cut, a beat of nothing, then the two halves slide apart ----
moment('Rogue', 'Assassination', (me, K) => {
  const { cl, ease, hash } = K, WAIT = .32, cp = (me.power || {}).cp || [], runs = me.auras('Cold Blood', true).filter((a) => a.from >= 0).map((a) => { const p = me.pressed('Eviscerate', 'Mutilate', 'Backstab', 'Ambush', 'Sinister Strike').find((q) => Math.abs(q.e - a.to) < .35 && q.amt > 0); if (!p) return null; const j = cp.findIndex((q, k) => k && !q[1] && cp[k - 1][1] > 0 && Math.abs(q[0] - p.e) < .16), points = p.name === 'Eviscerate' && j > 0 ? cp[j - 1][1] : 0; return { from: a.from, end: p.e, p, points }; }).filter(Boolean), now = (t) => runs.findLast((m) => t >= m.from && t < m.end + 2.2);
  return {
    spans: runs.map((m) => [m.from, m.end + 2.2]), shake: (t) => { const m = now(t); return m ? K.jolt(t - m.end - WAIT, 9, .6) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.end, a = cl((t - m.from) / .25) * (1 - cl((s - 1.5) / .6)), grow = still ? 1 : ease(cl((t - m.from) / .7)); K.fill(c, b, a * .92, '#16405f', '#071826');
      // frost creeps in from the edges
      c.globalAlpha = a * .8; c.fillStyle = '#bfe8ff'; c.beginPath(); for (const [Y, d] of [[y, 1], [y + h, -1]]) for (let j = 0; j < 30; j++) { const X = x + (j + .5) / 30 * w, L = (6 + hash(j + d * 3) * 20) * grow; c.moveTo(X - w / 60, Y); c.lineTo(X + (hash(j * 3) - .5) * 9, Y + d * L); c.lineTo(X + w / 60, Y); } c.fill();
      if (s >= WAIT) { const k = still ? 1 : ease(cl((s - WAIT) / .25)), o = 5 * k; c.globalAlpha = a; c.fillStyle = '#04070d'; c.beginPath(); c.moveTo(x, b.ly + 22 - o); c.lineTo(x + w, b.ly - 30 - o); c.lineTo(x + w, b.ly - 30 + o); c.lineTo(x, b.ly + 22 + o); c.fill(); c.strokeStyle = '#d8233a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, b.ly + 22 + o); c.lineTo(x + w, b.ly - 30 + o); c.stroke(); K.flash(c, b, s - WAIT, .4, .8, '#e6f7ff'); } },
    over(c, t, b) { const m = now(t); if (!m) return; const { x, w, still } = b, s = t - m.end; if (s < 0) return;
      if (s < WAIT + .15 && !still) { const k = cl(s / .07); c.globalAlpha = 1 - cl((s - WAIT) / .15); c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 6, b.ly + 22.5); c.lineTo(x - 6 + (w + 12) * k, b.ly + 22.5 - 53 * k); c.stroke(); }
      const e = s - WAIT; if (e < 0 && !still) return; K.rings(c, b, e, '#8fd0ff', 3, 30); if (!still) { K.bits(c, b.lx + b.lw * .4, b.ly, e / .9, 34, m.end, 200, '#cfeeff', 5, 60); K.bits(c, b.mid, b.ly, e / .7, 16, m.end + 9, 110, '#d8233a', 5, 60); }
      const evis = m.p.name === 'Eviscerate', k = !evis || m.p.amt < 500 ? 3 : m.points ? [5, 5, 4, 2, 1, 0][m.points] : 1; K.stamp(c, b, Math.max(0, e), { icon: m.p.name, txt: b.fmt(m.p.amt) + (m.p.res === 2 ? '!' : ''), sub: evis && m.points ? `${m.points} point${m.points > 1 ? 's' : ''}` : undefined, k, word: k < 2 ? 'Cold blooded!' : k === 3 ? ' ' : undefined, hold: 1.8 }); },
  };
});
})(globalThis.REPLAY);
