// The warlocks' signature moments on the beat bar. How it works: MOMENTS.md.
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
// ---- Affliction: Shadow Trance lets the night fall over the bar, bats and all, and the instant Shadow Bolt flies out of it ----
moment('Warlock', 'Affliction', (me, K) => {
  const { cl, ease, hash, TAU } = K, LEN = me.len, runs = me.procs('Shadow Trance', { by: ['Shadow Bolt'], lasts: 10 }).filter((a) => a.from > -10 && a.from < LEN).map((a) => { const p = a.by, end = p ? p.e : Math.min(a.to, LEN + 9), held = p ? p.e - a.from : 0; return { from: a.from, p, end, held, wasted: a.wasted, k: p ? K.rank(held, [1.5, 2.2, 3, 4.5, 7], false) : 5 }; });
  const now = (t) => runs.findLast((m) => m.p && t >= m.end && t < m.end + 1.4) || runs.findLast((m) => t >= m.from && t < m.end + 1.2);
  // a bat: two wings that beat, two eyes
  const bat = (c, x, y, z, flap, eyes) => { const u = flap * z * .5; c.fillStyle = '#07030f'; c.beginPath(); c.ellipse(x, y, z * .16, z * .26, 0, 0, TAU); for (const d of [-1, 1]) { c.moveTo(x, y - z * .12); c.quadraticCurveTo(x + d * z * .45, y - z * .3 - u, x + d * z, y - u * .7); c.quadraticCurveTo(x + d * z * .72, y + z * .02 - u * .3, x + d * z * .6, y + z * .24 - u * .2); c.quadraticCurveTo(x + d * z * .4, y + z * .02, x + d * z * .26, y + z * .28); c.lineTo(x, y + z * .12); c.moveTo(x + d * z * .02, y - z * .2); c.lineTo(x + d * z * .12, y - z * .42); c.lineTo(x + d * z * .15, y - z * .14); } c.fill(); if (eyes) { c.fillStyle = '#ff5a7a'; c.fillRect(x - z * .1, y - z * .12, 1.6, 1.6); c.fillRect(x + z * .05, y - z * .12, 1.6, 1.6); } };
  return {
    spans: runs.map((m) => [m.from, m.end + (m.p ? 1.4 : 1.2)]),
    shake: (t) => { const m = now(t); return m && m.p ? K.jolt(t - m.end, m.p.res === 2 ? 7 : [5, 4, 3, 2, 1, 0][m.k], .4) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.end, up = still ? 1 : ease(cl((t - m.from) / .35)), out = cl(s / .9), a = 1 - out;
      // the curtain comes down with a ragged hem
      const low = y + (h + 16) * up * (m.p ? 1 : 1 - ease(cl(s / .9))); c.globalAlpha = .94 * (m.p ? a : 1); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#1f0e48'); g.addColorStop(1, '#6b38c4'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.lineTo(x, low); for (let j = 0; j < 14; j++) { const X = x + w * j / 14, W = w / 14; c.quadraticCurveTo(X + W * .5, low - 16 - hash(j) * 8, X + W, low); } c.lineTo(x + w, y); c.fill();
      // bats: they circle while it lasts and scatter with the bolt
      for (let j = 0; j < 9; j++) { const T = still ? m.from : t, q = T * (.5 + hash(j) * .5) + j * 2.1, go = still ? 0 : cl(s / .8), X = x + w * (.1 + .85 * hash(j * 3 + 1)) + Math.sin(q) * 34 + (hash(j) - .35) * go * 260, Y = y + h * (.2 + .55 * hash(j * 5 + 2)) + Math.cos(q * 1.7) * 9 - go * go * 90; c.globalAlpha = up * (1 - go) * .85; bat(c, X, Y, 14 + hash(j * 7) * 13, still ? .3 : Math.sin(T * (13 + hash(j) * 6) + j), true); }
      // the bolt gathers at the press spot
      if (!m.p) return; if (s < 0 && s > -.45) { const k = 1 + s / .45; K.bits(c, b.mid, b.ly, 1 - k * .95, 14, m.end, 70, '#c79bff', 3, 0); }
      if (s >= 0) K.flash(c, b, s, .35, m.p.res === 2 ? .8 : .45, '#cda6ff'); },
    over(c, t, b) { const m = now(t); if (!m) return; const s = t - m.end, { still } = b; if (s < 0) return; if (!m.p) { if (m.wasted) K.stamp(c, b, s, { icon: 'Shadow Trance', txt: 'Wasted', k: 5, word: ' ', hold: 1.1 }); return; }
      const crit = m.p.res === 2; if (m.p.res === 3) return K.stamp(c, b, s, { icon: 'Shadow Bolt', txt: 'Miss', k: 5, word: ' ', hold: 1 });
      if (!still && s < .5) { const X1 = b.x + b.w - 12, at = (q) => b.mid + (X1 - b.mid) * cl(q) ** 1.4, k = s / .32; if (k < 1.5) for (let j = 11; j >= 0; j--) { const q = k - j * .05; if (q < 0) continue; c.globalAlpha = (1 - j / 12) * cl((1.5 - k) * 2); c.fillStyle = j > 6 ? '#4a1f9a' : j > 1 ? '#8a4ae8' : '#f0e2ff'; c.beginPath(); c.arc(at(q), b.ly + Math.sin(q * 9 + j) * 2, (crit ? 17 : 13) * (1 - j * .06), 0, TAU); c.fill(); }
        K.bits(c, X1, b.ly, (s - .3) / .5, crit ? 24 : 12, m.end, 60, '#b98aff', 4); }
      if (m.k < 2 || crit) K.rings(c, b, s, '#8a4ae8', crit ? 3 : 1, 24); K.stamp(c, b, s, { icon: 'Shadow Bolt', txt: b.fmt(m.p.amt) + (crit ? '!' : ''), sub: `${m.held.toFixed(1)}s`, k: m.k, word: crit ? 'Nightfall!' : undefined, hold: 1.4 }); },
  };
});
// ---- Affliction: Wrack on their dots. A chain for each dot that is up pulls the bar tight, jerks with each tick and snaps at the end; quiet, only the pull's best one is shouted out ----
moment('Warlock', 'Affliction', (me, K) => {
  const { cl, ease, hash } = K, DOTS = [['Corruption', '#7fd06a'], ['Bane of Agony', '#e0584a'], ['Siphon Life', '#4fd0a8']], dots = DOTS.map(([n, col]) => ({ col, up: me.on(n), hits: me.hits(n) })), knows = dots.filter((d) => d.up.length).length, own = me.hits('Wrack'), END = 1.7;
  const runs = me.on('Wrack').filter((a) => a.from >= 0 && a.to - a.from > .3 && a.to - a.from < 20).map((a) => { const to = Math.min(a.to, me.len), up = dots.filter((d) => d.up.some((q) => q.unit === a.unit && q.from <= a.from + .1 && q.to > a.from + .5)), inside = (h) => h.unit === a.unit && h.t > a.from && h.t <= to + .1, ticks = [own, ...up.map((d) => d.hits)].flatMap((l) => l.filter(inside)).sort((p, q) => p.t - q.t); return { from: a.from, to, up, ticks, did: K.total(ticks) }; }).filter((m) => m.did > 0);
  if (!runs.length) return; const bolts = me.procs('Shadow Trance', { by: ['Shadow Bolt'] }).filter((a) => a.by).map((a) => a.by.e), best = runs.filter((m) => m.up.length >= 3 && !bolts.some((e) => e > m.to - 1.5 && e < m.to + END)).reduce((p, m) => !p || m.did > p.did ? m : p, null), now = (t) => runs.findLast((m) => t >= m.from && t < m.to + END);
  return {
    small: true, spans: runs.map((m) => [m.from, m.to + END]),
    shake: (t) => { const m = now(t); return m && m === best ? K.jolt(t - m.to, 6, .4) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, s = t - m.to; if (s > .5) return; const k = K.last(m.ticks, Math.min(t, m.to)), e = k < 0 ? 9 : t - m.ticks[k].t, tight = still ? 1 : ease(cl((t - m.from) / .25)), pull = still || e > .35 ? 0 : Math.sin(e * 60) * 7 * (1 - e / .35);
      const ends = [[b.lx + b.lw - 6, y + 7], [b.lx + b.lw - 6, y + h - 7], [b.lx + 6, y + 7]]; c.lineCap = 'round';
      m.up.forEach((d, j) => { const [X, Y] = ends[j], dx = X - b.mid, dy = Y - b.ly, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, back = s > 0 && !still ? ease(cl(s / .4)) : 0; c.globalAlpha = s > 0 ? 1 - cl(s / .45) : .85;
        // two halves, so that it can tear in the middle
        for (const [q0, q1, dir] of [[0, .5, -1], [.5, 1, 1]]) { const n = 8, sag = (1 - tight) * 26, pt = (q) => { const r = dir < 0 ? q * (1 - back) : 1 - (1 - q) * (1 - back), v = Math.sin(r * Math.PI) * (pull * (j % 2 ? 1 : -1) + back * 14 * dir); return [b.mid + dx * r + nx * v, b.ly + dy * r + ny * v + Math.sin(r * Math.PI) * sag]; }; c.beginPath(); for (let i = 0; i <= n; i++) { const [px, py] = pt(q0 + (q1 - q0) * i / n); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.setLineDash([]); c.strokeStyle = '#04070d'; c.lineWidth = 7; c.stroke(); c.setLineDash([5, 6]); c.strokeStyle = d.col; c.lineWidth = 4.5; c.stroke(); c.setLineDash([1, 10]); c.lineDashOffset = -5.5; c.strokeStyle = '#dfe6f0'; c.lineWidth = 2; c.stroke(); c.lineDashOffset = 0; c.setLineDash([]); }
        if (s <= 0) { c.fillStyle = d.col; c.beginPath(); c.arc(X, Y, 4.5, 0, 7); c.fill(); }
        if (s > 0 && !still) K.bits(c, b.mid + dx * .5, b.ly + dy * .5, s / .45, 8, m.to + j, 34, d.col, 3); }); },
    over(c, t, b) { const m = now(t); if (!m || t < m.to) return; const s = t - m.to, few = m.up.length < knows; if (m === best) { K.rings(c, b, s, '#b48cff', 2, 24); return K.stamp(c, b, s, { icon: 'Wrack', txt: b.fmt(m.did), k: 0, word: 'Torn apart!', hold: 1.6 }); }
      K.stamp(c, b, s, { icon: 'Wrack', txt: b.fmt(m.did), k: few ? 5 : Math.min(3, K.rank(m.did, [7500, 6500, 5500, 4500, 3000])), small: true, hold: 1.3, X: b.lx + b.lw * .89 }); },
  };
});
// ---- Bane of Doom, every warlock: a small clock counts its minute, a big one tolls the last ten seconds, and then DOOM ----
const LAST = 10, dooms = (me) => { const hits = me.hits('Bane of Doom'); return me.on('Bane of Doom').flatMap((a) => { const from = [a.from, ...a.again.filter((t) => t > a.from + 1)]; return from.map((f, j) => { const till = from[j + 1] === undefined ? a.to : from[j + 1], hit = hits.find((h) => Math.abs(h.t - f - 60) < .6 && h.unit === a.unit); return { from: f, end: hit ? hit.t : Math.min(till, me.len), hit, over: till >= me.len }; }); }).filter((m) => m.from > -60 && m.end > m.from); };
const clock = (c, X, Y, r, left, K, { dead = 0, still, bell = 0 }) => { const { TAU } = K, a = -Math.PI / 2 + (1 - left / 60) * TAU; c.save(); c.translate(X, Y); if (!still && bell) c.rotate(Math.sin(bell * 40) * .12 * (1 - bell)); c.fillStyle = '#04070d'; c.beginPath(); c.arc(0, 0, r + 2.5, 0, TAU); c.fill(); c.fillStyle = dead ? '#3a3f4a' : '#1c0f14'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = dead ? '#5a6070' : left <= LAST ? '#d42a3a' : '#7a2436'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r * .86, -Math.PI / 2, a); c.closePath(); c.fill(); c.strokeStyle = dead ? '#8d97a8' : '#e0b070'; c.lineWidth = Math.max(1.5, r * .09); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke(); c.beginPath(); for (let j = 0; j < 12; j++) { const q = j / 12 * TAU, i = j % 3 ? .84 : .72; c.moveTo(Math.cos(q) * r * i, Math.sin(q) * r * i); c.lineTo(Math.cos(q) * r * .94, Math.sin(q) * r * .94); } c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.6, r * .1); c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * .74, Math.sin(a) * r * .74); c.stroke(); if (dead) { c.strokeStyle = '#04070d'; c.lineWidth = 2; c.beginPath(); c.moveTo(-r * .2, -r); c.lineTo(r * .1, -r * .4); c.lineTo(-r * .25, 0); c.lineTo(r * .2, r * .4); c.lineTo(0, r); c.stroke(); } c.restore(); };
moment('Warlock', null, (me, K) => {
  const runs = dooms(me), END = 1.2; if (!runs.length) return; const now = (t) => runs.findLast((m) => t >= m.from && t < (m.hit ? m.hit.t - LAST : Math.min(m.end + END, m.from + 60 - LAST)));
  return { small: true, spans: runs.map((m) => [m.from, m.hit ? m.hit.t - LAST : Math.min(m.end + END, m.from + 60 - LAST)]).filter((q) => q[1] > q[0]),
    over(c, t, b) { const m = now(t); if (!m) return; const s = t - m.end, cut = s > 0 && !m.over, in_ = b.still ? 1 : K.ease(K.cl((t - m.from) / .3)); c.globalAlpha = 1 - K.cl(s / END); clock(c, b.lx + b.lw - 15, b.y + b.h - 15 + (cut && !b.still ? s * s * 14 : 0), 11 * (1 + .6 * (1 - in_)), Math.max(0, 60 - (Math.min(t, m.end) - m.from)), K, { dead: cut, still: b.still }); } };
});
moment('Warlock', null, (me, K) => {
  const { cl, ease, hash, TAU } = K, runs = dooms(me).map((m) => ({ ...m, big: m.from + 60 - LAST })).filter((m) => m.end > m.big), END = 1.9; if (!runs.length) return; const now = (t) => runs.findLast((m) => t >= m.big && t < m.end + END), size = (b) => b.wide ? b.h * .43 : 34, spot = (b) => [b.lx + b.lw * .82, b.wide ? b.y + b.h / 2 : b.ly];
  return { spans: runs.map((m) => [m.big, m.end + END]),
    shake: (t) => { const m = now(t); if (!m) return [0, 0]; if (m.hit && t >= m.end) return K.jolt(t - m.end, 11, .8); return t < m.end ? K.jolt((t - m.big) % 1, 1 + (t - m.big) * .2, .25) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const s = t - m.end, q = cl((t - m.big) / LAST), out = cl(s / (m.hit ? 1.3 : .7)), beat = (t - m.big) % 1, [X, Y] = spot(b);
      K.fill(c, b, (.45 + .5 * q) * (1 - out) * cl((t - m.big) * 3), '#14040a', '#5a0f20'); if (s < 0 && !b.still) K.fill(c, b, .3 * q * (1 - cl(beat / .5)), '#ff3a4a');
      if (s < 0 || !m.hit) { if (s < 0 && !b.still) { c.strokeStyle = '#ff6a6a'; for (let j = 0; j < 2; j++) { const k = cl(beat / .8 - j * .2); if (k <= 0 || k >= 1) continue; c.globalAlpha = (1 - k) * .7; c.lineWidth = 3 * (1 - k) + .5; c.beginPath(); c.arc(X, Y, size(b) * (1 + k * 1.5), 0, TAU); c.stroke(); } }
        c.globalAlpha = 1 - cl(s / (END - .7)); clock(c, X, Y + (s > 0 && !m.over && !b.still ? s * s * 60 : 0), size(b) * (b.still ? 1 : .4 + .6 * ease(cl((t - m.big) / .3))), Math.max(0, m.big + LAST - Math.min(t, m.end)), K, { dead: s > 0 && !m.over, still: b.still, bell: s < 0 ? beat : 0 }); }
      if (m.hit) K.flash(c, b, s, .5, .95, '#ffd0c8'); },
    over(c, t, b) { const m = now(t); if (!m || !m.hit || t < m.end) return; const s = t - m.end, [X, Y] = spot(b), r = size(b);
      // the clock flies apart: a dozen pieces of its face, its hand and a shower of sparks
      if (!b.still && s < 1) { for (let j = 0; j < 12; j++) { const a = j / 12 * TAU, d = r * .55 + (60 + hash(j + m.end) * 130) * ease(s), px = X + Math.cos(a) * d * 1.3, py = Y + Math.sin(a) * d * .7 + s * s * 70; c.save(); c.globalAlpha = cl((1 - s) * 2); c.translate(px, py); c.rotate(a + (hash(j) - .5) * 9 * s); c.fillStyle = j % 2 ? '#d42a3a' : '#7a2436'; c.strokeStyle = '#e0b070'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-r * .2, -r * .16); c.lineTo(r * .3, -r * .22); c.lineTo(r * .3, r * .22); c.closePath(); c.fill(); c.stroke(); c.restore(); } K.bits(c, X, Y, s / .9, 40, m.end, 190, '#ff8a7a', 4); }
      K.rings(c, b, s, '#e0384a', 4, 34); K.stamp(c, b, s, { icon: 'Bane of Doom', txt: b.fmt(m.hit.amt) + (m.hit.crit ? '!' : ''), k: 0, word: 'DOOM!', hold: END }); },
  };
});
// ---- Destruction: Conflagrate blows the Immolate up, a puff of green and violet coals; quiet ----
moment('Warlock', 'Destruction', (me, K) => {
  const l = me.pressed('Conflagrate').filter((p) => p.amt > 0), END = 1.2; if (!l.length) return; const now = (t) => l.findLast((p) => t >= p.e && t < p.e + END);
  return { small: true, spans: l.map((p) => [p.e, p.e + END]),
    shake: (t) => { const p = now(t); return p && p.res === 2 ? K.jolt(t - p.e, 4, .3) : [0, 0]; },
    under(c, t, b) { const p = now(t); if (!p || b.still) return; const s = t - p.e, k = s / .7, crit = p.res === 2; if (k < 1) { const r = (crit ? 90 : 62) * K.ease(K.cl(k * 1.6)); for (const [col, q, d] of [['#3a1460', 1, 0], ['#8a3ad0', .72, .12], ['#7fe06a', .42, .25]]) { c.globalAlpha = K.cl((1 - k - d) * 1.4) * .85; c.fillStyle = col; c.beginPath(); for (let j = 0; j <= 16; j++) { const a = j / 16 * K.TAU, z = r * q * (.8 + .3 * K.hash(p.e + j % 16)); c.lineTo(b.mid + Math.cos(a) * z * 1.3, b.ly + Math.sin(a) * z * .8); } c.fill(); } } K.bits(c, b.mid, b.ly, s / .9, crit ? 30 : 16, p.e, 130, '#b9f08a', 3.5); },
  };
});
})(globalThis.REPLAY);
