// The picked raider's damage a second (healers: healing) by the beat bar, and the bar on fire while they are far above what is normal. Optional: without this file beat.js draws the bar as before.
// beat.js calls `fire` before it draws the panel, so the flames stand behind it and behind the squares, and `rate` after everything else.
(function (R) {
'use strict';
const { cl, ease, lerp } = R, F = R.fight, { D, LEN, raid, hash } = F, X = R.pump = {};
// ---- the numbers: once per fight, in steps of a quarter second, from the log alone ----
const STEP = .25, N = Math.ceil(LEN / STEP) + 2, SPAN = 6, heals = raid.map((r) => r.role === 'healer');
const sums = (list, who, amt) => { const all = raid.map(() => new Float64Array(N + 1)); for (const h of list) { const q = all[h[who]]; if (q && h[0] >= -.5 && h[0] <= LEN + .5 && h[amt] > 0) q[Math.max(0, Math.min(N - 1, Math.ceil(h[0] / STEP))) + 1] += h[amt]; } for (const q of all) for (let n = 1; n <= N; n++) q[n] += q[n - 1]; return all; };
const hurt = sums(D.hits, 1, 2), healed = sums(D.heals, 1, 3), own = raid.map((_, i) => (heals[i] ? healed : hurt)[i]);
// over the last six seconds; in the first ones over at least three
const rateAt = (i, n) => { const q = own[i], a = Math.max(0, n - SPAN / STEP); return (q[n + 1] - q[a]) / Math.max(3, Math.min(SPAN, n * STEP)); };
const up = (i, n) => !F.down(i, n * STEP), mean = raid.map((_, i) => { let k = 0; for (let n = 0; n < N; n++) if (up(i, n)) k++; return k ? own[i][N] / (k * STEP) : 0; });
// Pumping: among the very best moments of their own fight and far above its average, above the rest of the raid at that moment and above what the raid does all fight long, all three at once. Tanks are held to less, as they hit for less.
const TOP = X.TOP = { own: 1.5, best: .97, now: 1.6, all: 1.7, tank: .6 }, peers = raid.map((_, i) => raid.map((_, j) => j).filter((j) => j !== i && (heals[i] ? heals[j] : raid[j].role === 'melee' || raid[j].role === 'ranged') && mean[j] > 0)), avg = (l) => l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0;
const curves = {}, curve = X.curve = (i) => { if (curves[i]) return curves[i]; const out = new Float32Array(N), ease_ = raid[i].role === 'tank' ? TOP.tank : 1, all = avg(peers[i].map((j) => mean[j])) * ease_; const l0 = []; for (let n = 10; n < N; n++) if (up(i, n)) l0.push(rateAt(i, n)); l0.sort((a, b) => a - b); const bar = Math.max(mean[i] * TOP.own, l0[Math.floor(l0.length * TOP.best)] || 0); let lit = false, h = 0;
  for (let n = 0; n < N; n++) { let s = 0; if (up(i, n) && mean[i] > 0) { const r = rateAt(i, n), l = peers[i].filter((j) => up(j, n)).map((j) => rateAt(j, n)); s = Math.min(r / bar, l.length ? r / (Math.max(1, avg(l)) * ease_ * TOP.now) : 9, all ? r / (all * TOP.all) : 9); if (n * STEP < 2.5) s = 0; }
    // it catches at 1 and stays until well below; bigger the further above
    lit = s >= (lit ? .86 : 1); const want = lit ? cl(.45 + (s - 1) * 1.4, .3, 1) : 0; h += (want - h) * (want > h ? .34 : .2); out[n] = h < .02 ? 0 : h; }
  return curves[i] = out; };
X.heat = (i, t) => { if (i < 0 || t < 0) return 0; const l = curve(i), q = Math.min(N - 1.001, t / STEP), n = Math.floor(q); return lerp(l[n], l[n + 1], q - n); };
X.dps = (i, t) => rateAt(i, Math.max(0, Math.min(N - 1, Math.floor(t / STEP))));

// ---- the flames: three flat layers of tongues along the top and up the sides, one path each ----
const LAYERS = [['#e2321c', 1, 0], ['#ff7d1a', .74, 5.3], ['#ffd84a', .44, 9.1]];
const tongues = (c, x0, x1, y, high, t, seed, still) => { const n = Math.max(3, Math.round((x1 - x0) / 19)), w = (x1 - x0) / n, T = still ? 0 : t; c.moveTo(x0, y + 8); c.lineTo(x0, y);
  for (let j = 0; j < n; j++) { const a = hash(j * 3.7 + seed), b = hash(j * 1.9 + seed + 4), k = .5 + .3 * Math.sin(T * (5 + a * 4) + a * 40) + .2 * Math.sin(T * (11 + b * 5) + b * 30), h = high * (.45 + .75 * k) * (.65 + .5 * b), lean = Math.sin(T * 3.1 + j * .8 + seed) * w * .45, X0 = x0 + j * w, tip = X0 + w * .5 + lean; c.bezierCurveTo(X0 + w * .02, y - h * .45, tip - w * .1, y - h * .5, tip, y - h); c.bezierCurveTo(tip + w * .02, y - h * .55, X0 + w * .98, y - h * .5, X0 + w, y); }
  c.lineTo(x1, y + 8); };
X.fire = (c, t, who, b) => { const k = X.heat(who, t); if (k <= 0) return; const { x, y, w, h, still, wide } = b, high = (wide ? 62 : 46) * (.35 + .65 * k); c.save();
  // light behind it
  const g = c.createLinearGradient(0, y - high * 1.5, 0, y + 10); g.addColorStop(0, '#ff5a1400'); g.addColorStop(1, '#ff7a1e'); c.globalAlpha = .4 * k; c.fillStyle = g; c.fillRect(x - 6, y - high * 1.5, w + 12, high * 1.5 + 10);
  for (const [col, s, seed] of LAYERS) { c.globalAlpha = Math.min(1, k * 2.4) * .94; c.fillStyle = col; c.beginPath(); tongues(c, x - 5 + seed * .4, x + w + 5 - seed * .4, y + 4, high * s, t, seed, still); c.fill(); c.beginPath(); const o = (6 - seed * .35) * Math.min(1, k * 1.5); c.roundRect(x - o, y - o * .5, w + o * 2, h + o, 10); c.fill(); }
  // sparks
  if (!still) { c.fillStyle = '#ffe9a0'; for (let j = 0; j < 16; j++) { const life = .8 + hash(j) * .7, q = t / life + hash(j + .4), n = Math.floor(q), u = q - n, X0 = x + hash(j * 7 + n) * w, s = (1.2 + 1.8 * hash(j + n)) * (1 - u); c.globalAlpha = k * (1 - u); c.fillRect(X0 + Math.sin(u * 7 + j) * 7, y - high * .5 - u * (34 + 40 * hash(j + 2)), s, s); } }
  c.restore(); };
// inside the panel only a warm light from below, under the abilities
X.glow = (c, t, who, b) => { const k = X.heat(who, t); if (k <= 0) return; const { x, y, w, h, still } = b, g = c.createLinearGradient(0, y + h, 0, y); g.addColorStop(0, '#ff5a14'); g.addColorStop(.7, '#ff5a1400'); c.globalAlpha = k * ((b.wide ? .3 : .5) + (still ? 0 : .06 * Math.sin(t * 9))); c.fillStyle = g; c.fillRect(x, y, w, h); c.globalAlpha = 1; };
// ---- the number: under the target on a wide window, between name and combo points on a small one ----
const fmt = (n) => Math.round(n).toLocaleString('en-US');
X.rate = (c, t, who, b, Z) => { if (who < 0 || t < 0 || F.down(who, t)) return; const n = X.dps(who, Math.min(t, LEN)), k = X.heat(who, t), { x, y, w, wide, say, still } = b, unit = heals[who] ? 'HPS' : 'DPS', col = k > .5 ? '#ffd84a' : k > .02 ? '#ffb347' : '#fff', beat = still ? 1 : 1 + .07 * k * Math.sin(t * 10), txt = fmt(n); c.save();
  if (wide) { const W = Z || 104, X0 = x + w + 6, Y0 = y + 61; c.fillStyle = '#060a14e4'; c.strokeStyle = k > .02 ? '#ff8a2a' : '#3a4760'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(X0, Y0, W, 27, 7); c.fill(); c.stroke(); c.translate(X0 + W / 2, Y0 + 20); c.scale(beat, beat); c.font = '700 19px Philosopher,Georgia,serif'; const a = c.measureText(txt).width, l = (a + 34) / 2; say(c, txt, -l, 0, col, 19, 'left', 4); say(c, unit, -l + a + 5, 0, '#9fb0c8', 12.5, 'left', 3); }
  else { c.translate(x + w * .5, y + 43); c.scale(beat, beat); c.font = '700 16px Philosopher,Georgia,serif'; const a = c.measureText(txt).width, l = (a + 29) / 2; say(c, txt, -l, 0, col, 16, 'left', 4); say(c, unit, -l + a + 4, 0, '#9fb0c8', 11, 'left', 3); }
  c.restore(); };
})(globalThis.REPLAY);
