// The debuffs that decide things, large above the raider's name with their stacks: Power Overwhelming on anybody, the boss's big ones (BRANDS in main.js) on a tank. MOMENTS.md, "Stacks above the name".
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
const EVERY = { 'Power Overwhelming': '#b56bff' }, HARM = '#ff4a3c', MOST = 3, kept = new Map();
const listOf = (i) => { if (kept.has(i)) return kept.get(i); const D = R.fight.D, r = R.fight.raid[i]; if (!r) return []; const l = [];
  for (const a of D.auras) if (a[0] === i && EVERY[a[1]] && a[2] > -90) l.push({ name: a[1], col: EVERY[a[1]], from: a[2], to: a[3], put: [a[2], ...a[6].map((q) => q[0])], n: [1, ...a[6].map((q) => q[1])], len: 0, piles: true });
  if (r.role === 'tank' && R.branded) for (const a of R.branded[i]) l.push({ ...a, col: HARM, piles: R.branded.some((o) => o.some((q) => q.name === a.name && Math.max(...q.n) > 1)) });
  kept.set(i, l); return l; };
// what stands there at t, the most important first; beat.js leaves these out of the small grid
R.topsOf = (i, t) => { if (i < 0 || R.fight.down(i, t)) return []; const up = []; for (const a of listOf(i)) if (up.length < MOST && t >= a.from && t < a.to && !up.some((q) => q.name === a.name)) up.push(a); return up; };
moment('*', null, (me, K) => { const l = listOf(me.i), { cl } = K; if (!l.length) return null;
  return { small: true, spans: l.map((q) => [q.from, q.to]),
    over(c, t, b) { const z = b.wide ? 40 : 24, X0 = b.wide ? b.x + 2 : b.x + 11, Y0 = b.wide ? b.top + 1 : b.y + 34;
      R.topsOf(me.i, t).forEach((q, j) => { let k = 0; while (k + 1 < q.put.length && q.put[k + 1] <= t) k++; const s = t - q.put[k], hit = b.still ? 0 : 1 - cl(s / .3), left = q.len ? q.put[k] + q.len - t : 0, h = z / 2 * (1 + hit * .45), low = left > 0 && left < 3;
        c.save(); c.translate(X0 + j * (z + 6) + z / 2, Y0 + z / 2); c.fillStyle = '#04070d'; c.fillRect(-h - 3, -h - 3, h * 2 + 6, h * 2 + 6); (b.tipped || b.icon)(c, q.name, -h, -h, h * 2, { who: me.i }); if (hit > 0) { c.globalAlpha = hit * .7; c.fillStyle = '#fff'; c.fillRect(-h, -h, h * 2, h * 2); c.globalAlpha = 1; }
        // the frame runs down with the time left; a debuff without an end keeps it whole
        c.strokeStyle = q.col + '55'; c.lineWidth = b.wide ? 3 : 2; c.strokeRect(-h, -h, h * 2, h * 2); const P = h * 8; if (left > 0) c.setLineDash([P * cl(left / q.len), P]); c.strokeStyle = q.col; c.beginPath(); c.moveTo(h, -h); c.lineTo(-h, -h); c.lineTo(-h, h); c.lineTo(h, h); c.closePath(); c.stroke(); c.setLineDash([]);
        const txt = q.piles ? String(q.n[k]) : left > .05 && left < 100 ? (low ? left.toFixed(1) : String(Math.ceil(left))) : ''; if (txt) b.say(c, txt, 0, z * .23, q.piles ? '#fff' : low ? '#ff8a78' : '#ffe98a', z * (txt.length > 2 ? .5 : .68) * (1 + hit * .3), 'center', 5); c.restore(); }); },
  }; });
})(globalThis.REPLAY);
