// Everybody's moment for a buff that makes everything free (Power Overwhelming, Well of Sorrow): their energy, rage or mana bar overflows with violet light (green is the health bar's color) for as long as it is on them. MOMENTS.md, "Overflowing".
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
const FREE = { 'Power Overwhelming': '#b56bff' };
moment('*', null, (me, K) => {
  const { cl, ease, hash } = K, l = []; for (const n in FREE) for (const a of me.auras(n)) l.push({ name: n, col: FREE[n], from: a.from, to: Math.min(a.to, me.len, ...me.dies.filter((d) => d > a.from)), steps: K.steps(a) }); if (!l.length) return null;
  l.sort((a, b) => a.from - b.from); const now = (t) => l.findLast((q) => t >= q.from && t < q.to + .5);
  return {
    small: true, spans: l.map((q) => [q.from, q.to + .5]),
    over(c, t, b) { const p = b.pow, q = now(t); if (!p || !q) return; const { x, y, w, h } = p, s = t - q.from, e = t - q.to, still = b.still, lv = K.levelAt(q.steps, Math.min(t, q.to)), n = Math.max(1, lv.n), force = cl(n / 7), up = e >= 0 ? 1 - cl(e / .5) : still ? 1 : ease(cl(s / .25)), T = still ? 0 : t, hit = still ? 0 : Math.max(1 - cl(s / .5), n > 1 ? .7 * (1 - cl(lv.since / .35)) : 0), beat = still ? .6 : .5 + .5 * Math.sin(t * 7);
      // a glow all round, wider with every stack
      c.lineJoin = 'round'; for (const [o, a] of [[7, .14], [4.5, .24], [2.5, .5]]) { const g = o * (.65 + .45 * force + hit * .8); c.globalAlpha = up * a * (.65 + .35 * beat + hit * .5); c.strokeStyle = q.col; c.lineWidth = g; c.beginPath(); c.roundRect(x - g / 2 - 1, y - g / 2 - 1, w + g + 2, h + g + 2, 3 + g / 2); c.stroke(); }
      // the bar itself: what is in it turns to violet light streaming along it
      const W = w * p.k; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalAlpha = up; c.fillStyle = '#1a0730'; c.fillRect(x, y, w, h); const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#f3e0ff'); g.addColorStop(.35, '#a850ff'); g.addColorStop(1, '#5b14bd'); c.fillStyle = g; c.fillRect(x, y, W, h); c.beginPath(); c.rect(x, y, W, h); c.clip();
      c.fillStyle = '#fff'; for (let j = 0; j < 5; j++) { const v = 110, X = x - 40 + ((T * v + j * (w + 80) / 5) % (w + 80)); c.globalAlpha = up * (.22 + .25 * force); c.beginPath(); c.moveTo(X, y + h); c.lineTo(X + 9, y); c.lineTo(X + 23, y); c.lineTo(X + 14, y + h); c.fill(); } if (hit > 0) { c.globalAlpha = up * hit * .8; c.fillStyle = '#fff'; c.fillRect(x, y, W, h); } c.restore();
      c.globalAlpha = up; c.strokeStyle = '#f3e0ff'; c.lineWidth = 1.5; c.strokeRect(x - 1, y - 1, w + 2, h + 2);
      if (!still) { // small lightning along its edges, new ten times a second, and drops of light boiling off
        const k = Math.floor(t * 10); c.beginPath(); for (let j = 0; j < 1 + Math.floor(Math.min(n, 8) / 2); j++) { const top = hash(k + j * 7) > .5, len = 26 + hash(k + j * 3) * 34, X0 = x + hash(k * 1.7 + j * 11) * Math.max(1, w - len), Y0 = top ? y - 1 : y + h + 1; c.moveTo(X0, Y0); for (let i = 1; i <= 5; i++) c.lineTo(X0 + len * i / 5, Y0 + (i === 5 ? 0 : (top ? -1 : 1) * hash(k + j * 13 + i * 5) * 7)); } c.globalAlpha = up * .9; c.strokeStyle = q.col; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1; c.stroke();
        c.fillStyle = '#e6c8ff'; for (let j = 0; j < 4 + Math.min(n, 8) * 2; j++) { const u = (t * (.7 + hash(j) * .6) + hash(j * 5 + 2)) % 1, X = x + hash(j * 9 + Math.floor(t * (.7 + hash(j) * .6) + hash(j * 5 + 2)) * 3) * w, r = 1.9 * (1 - u) + .4; c.globalAlpha = up * (1 - u) * .9; c.beginPath(); c.arc(X + Math.sin(u * 6 + j) * 3, y - u * (13 + 9 * force), r, 0, 7); c.fill(); }
        c.globalAlpha = 1; if (s < .6) K.bits(c, x + w / 2, y + h / 2, s / .6, 22, q.from, 95, q.col, 3.6, 16); if (e >= 0) K.bits(c, x + w / 2, y + h / 2, e / .5, 14, q.to, 80, '#a850ff', 3, 34); }
      c.globalAlpha = up; b.say(c, p.text, x + w / 2, y + h - (h > 14 ? 3.5 : 2), '#fff', h > 14 ? 13.5 : 12, 'center', 4); const z = h + 5, zz = z * (1 + hit * .5); b.icon(c, q.name, x + z / 2 - 4 - zz / 2, y + h / 2 - zz / 2, zz); },
  };
});
})(globalThis.REPLAY);
