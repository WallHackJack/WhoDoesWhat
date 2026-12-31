// Everybody's moment for when the raider is taken out of their own hands: charmed, feared, stunned. The time rides along the lane as a hatched bar, and at the press spot the lane is chained up. MOMENTS.md, "Locked up".
(function (R) {
'use strict';
const moment = (...a) => R.moment ? R.moment(...a) : (R.madeMoments = R.madeMoments || []).push(a);
const KIND = { charm: ['Charmed', '#ff6fc0'], fear: ['Feared', '#a873ff'], stun: ['Stunned', '#ffc93c'], ice: ['Frozen', '#7fd4ff'], time: ['Time stopped', '#6fe0d0'], water: ['Trapped', '#4fa8ff'], web: ['Webbed', '#ded6bb'], hush: ['Silenced', '#b4bccb'], holy: ['Banished', '#ffe08a'] };
// By name, read from 98 pulls: nobody pressed anything under these. Slows and roots stay out: one can act under them.
const WHAT = { 'Primal Attraction': 'charm', 'Bellowing Roar': 'fear', 'Aura of Fear': 'fear', 'Dreadful Screech': 'fear', 'Engulfing Flames': 'stun', 'Crushing Waters': 'water', 'Piercing Wail': 'stun', 'Cyclonic Winds': 'stun', 'Crushing Embrace': 'stun', 'Crushing Brambles': 'stun', 'Savage Slam': 'stun', 'Time Stop': 'time', 'Freezing Trap': 'ice', Shriek: 'hush', 'Divine Intervention': 'holy' };
const FEARS = /^(?:Psychic Scream|Fear|Howl of Terror|Intimidating Shout|Death Coil|Scare Beast)$/, ICES = /^(?:Freezing Trap Effect|Freezing Arrow)$/, CHARMS = /^(?:Mind Control|Seduction)$/, STUNS = /^(?:Stun|Kidney Shot|Cheap Shot|Gouge|Sap|Blind|Hammer of Justice|Repentance|Turn Undead|Concussion Blow|Intercept(?: Stun)?|Charge(?: Stun)?|Revenge Stun|Mace Stun Effect|Bash|Pounce|Maim|War Stomp|Cyclone|Hibernate|Polymorph.*|Impact|Shadowfury|Blackout|Scatter Shot|Wyvern Sting|Intimidation|Improved Concussive Shot)$/;
const kindOf = (n) => WHAT[n] || (FEARS.test(n) ? 'fear' : ICES.test(n) ? 'ice' : CHARMS.test(n) ? 'charm' : STUNS.test(n) ? 'stun' : null), LEAST = .7;
const locksOf = (me) => { const D = R.fight.D, l = [], add = (name, kind, from, to) => { from = Math.max(0, from); to = Math.min(to, me.len, ...me.dies.filter((d) => d > from)); if (to - from >= LEAST) l.push({ name, kind, from, to }); };
  const freed = (a, z) => Math.min(z, ...D.press.filter((p) => p[0] === me.i && p[1] > a + .4 && p[1] < z).map((p) => p[1]));
  for (const a of D.auras) { if (a[0] !== me.i || a[2] < -50) continue; const n = a[1], k = kindOf(n); let to = a[3]; if (!k || !a[4] && k !== 'holy') continue;
    if (n === 'Crushing Brambles') to = Math.min(to, a[2] + 3); // stunned for three seconds, only rooted after that
    // standing in the ice only slows; the trap itself hits for about 2,000
    if (n === 'Freezing Trap' && !D.hurt.some((h) => h[1] === me.i && Math.abs(h[0] - a[2]) < .4 && h[2] > 800 && D.spells[h[3]] === n)) continue;
    if (k === 'hush' && (me.role !== 'healer' && me.role !== 'ranged' || /hunter/i.test(me.cls))) continue;
    add(n, k, a[2], k === 'charm' || k === 'time' ? to : freed(a[2], to)); }
  // Khalith's web leaves no debuff: from when he starts on them until that web is gone
  const W = 'Coiled Gallows', webs = (D.units || []).filter((u) => u.name === W).sort((a, b) => a.from - b.from), casts = (D.casts || []).filter((c) => c[1] === 'done' && c[2] === W);
  casts.forEach((c, j) => { if (c[4] !== me.i) return; const web = webs.find((u) => u.from >= c[0] - .5 && (!casts[j + 1] || u.from < casts[j + 1][0])), s = D.casts.findLast((q) => q[1] === 'start' && q[2] === W && q[0] <= c[0] && c[0] - q[0] < 6); if (web) add(W, 'web', s ? s[0] : c[0], freed(c[0], web.to)); });
  // a stun that outlasts the charm it landed in: a lock of its own from there on
  for (const q of l.filter((a) => a.kind === 'charm')) for (const a of [...l]) if (a.kind !== 'charm' && a.from < q.to && a.to > q.to && a.to > q.from) { if (a.to - q.to >= LEAST) l.push({ ...a, from: q.to, next: true }); a.to = q.to; }
  // what overlaps is one lock, named after the charm or else the longest
  const out = []; for (const q of l.sort((a, b) => a.from - b.from)) { const p = out.at(-1); if (p && q.from < p.to + (q.next ? 0 : .15)) { p.all.push(q); p.to = Math.max(p.to, q.to); } else out.push({ from: q.from, to: q.to, all: [q] }); }
  for (const q of out) { q.main = q.all.find((a) => a.kind === 'charm') || q.all.reduce((a, b) => b.to - b.from > a.to - a.from + .01 ? b : a); q.rest = q.all.filter((a) => a !== q.main && a.name !== q.main.name); [q.word, q.col] = KIND[q.main.kind]; }
  return out; };
R.locksOf = locksOf;
moment('*', null, (me, K) => {
  const { cl, ease, hash, TAU } = K, locks = locksOf(me); if (!locks.length) return null;
  const now = (t) => locks.findLast((q) => t >= q.from && t < q.to + .7), ink = (c, w, col) => { c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
  // links one after the other from (x, y), every second one seen from the side; k = how much of the chain is out
  const chains = (c, x, y, ends, k, sag, col) => { for (const side of [0, 1]) { c.beginPath(); for (const [X, Y, u] of ends) { const l = Math.hypot(X - x, Y - y), n = Math.ceil(l / 11), a = Math.atan2(Y - y, X - x), ca = Math.cos(a), sa = Math.sin(a); for (let j = side; j < n * k; j += 2) { const f = (j + .5) / n, px = x + (X - x) * f, py = y + (Y - y) * f + Math.sin(f * Math.PI) * sag * u; if (side) { c.moveTo(px - ca * 5, py - sa * 5); c.lineTo(px + ca * 5, py + sa * 5); } else { c.moveTo(px + ca * 7.5, py + sa * 7.5); c.ellipse(px, py, 7.5, 4.6, a, 0, TAU); } } } ink(c, 5.5, '#05070c'); ink(c, 3, side ? '#7d889b' : '#b9c3d3'); if (!side) { c.globalAlpha *= .55; ink(c, 1.2, col); c.globalAlpha /= .55; } } };
  // a padlock with the debuff's picture for a face; open = 0 shut to 1 open
  const padlock = (c, b, x, y, z, name, col, open) => { c.save(); c.translate(x, y); const h = z / 2; c.save(); c.translate(h * .5, -h); c.rotate(open * .5); c.translate(-h * .5, h - open * 7); c.lineCap = 'butt'; c.beginPath(); c.moveTo(-h * .5, open ? -h * .95 : -h * .6); c.lineTo(-h * .5, -h * 1.2); c.arc(0, -h * 1.2, h * .5, Math.PI, 0); c.lineTo(h * .5, -h * .6); ink(c, 9, '#05070c'); ink(c, 5.5, '#aeb9ca'); ink(c, 1.5, '#eef3fa'); c.restore();
    c.fillStyle = '#05070c'; c.beginPath(); c.roundRect(-h - 5, -h - 5, z + 10, z + 10, 7); c.fill(); c.fillStyle = '#8b97aa'; c.beginPath(); c.roundRect(-h - 3.5, -h - 3.5, z + 7, z + 7, 6); c.fill(); b.icon(c, name, -h, -h, z); c.strokeStyle = col; c.lineWidth = 2; c.strokeRect(-h, -h, z, z); c.restore(); };
  return {
    small: true, spans: locks.map((q) => [q.from - 14, q.to + 6]),
    shake: (t) => { const q = now(t); if (!q) return [0, 0]; const s = K.jolt(t - q.from, 8, .35), e = K.jolt(t - q.to, 5, .25), r = q.rest.reduce((m, a) => { const j = K.jolt(t - a.from, 5, .25); return [m[0] + j[0], m[1] + j[1]]; }, [0, 0]); return [s[0] + e[0] + r[0], s[1] + e[1] + r[1]]; },
    under(c, t, b) { const { lx, lw, mid, v, ly, still } = b, X = (s) => Math.max(lx, Math.min(lx + lw, mid + (s - t) * v)), top = ly - 46, H = 82;
      // the panel goes cold while it lasts
      const n = now(t); if (n) { const a = still ? +(t < n.to) : cl((t - n.from) / .12) * (1 - cl((t - n.to) / .3)); K.fill(c, b, .9 * a, '#1b202b', '#0a0d14'); K.fill(c, b, .16 * a, n.col); }
      for (const q of locks) { const a = X(q.from), z = X(q.to); if (z - a < 1) continue; const on = t >= q.from && t < q.to, x0 = mid + (q.from - t) * v;
        const hatch = (y, h, x, w, off, col, gap, wide) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.beginPath(); for (let p = off + Math.floor((x - off - h) / gap) * gap; p < x + w; p += gap) { c.moveTo(p, y + h); c.lineTo(p + h, y); } ink(c, wide, col); c.restore(); };
        c.globalAlpha = on ? .85 : t < q.from ? .6 : .32; c.fillStyle = '#0c1018'; c.fillRect(a, top, z - a, H); c.globalAlpha *= on ? .62 : .5; hatch(top, H, a, z - a, x0, q.col, 20, 7);
        c.globalAlpha = on ? 1 : t < q.from ? .8 : .4; c.fillStyle = q.col; c.fillRect(a, top, z - a, 2.5); c.fillRect(a, top + H - 2.5, z - a, 2.5); for (const e of [a, z]) if (e > lx && e < lx + lw) c.fillRect(e - 1.5, top, 3, H);
        // a stun on top of a charm: its own band along the bottom
        for (const r of q.rest) { const ra = X(r.from), rz = X(r.to), rc = KIND[r.kind][1]; if (rz - ra < 1) continue; c.fillStyle = '#0c1018'; c.fillRect(ra, top + H - 15, rz - ra, 12); hatch(top + H - 15, 12, ra, rz - ra, mid + (r.from - t) * v, rc, 11, 4); c.fillStyle = rc; c.fillRect(ra, top + H - 16.5, rz - ra, 1.5); } } },
    over(c, t, b) { const { lx, lw, mid, v, ly, still } = b, R1 = lx + lw, top = ly - 46, low = ly + 36, z = 32; c.beginPath(); c.rect(lx, b.y, lw, b.h); c.save(); c.clip();
      for (const q of locks) { if (t >= q.from) continue; const X = mid + (q.from - t) * v; if (X > R1 + z) continue; c.globalAlpha = cl((R1 - X) / 50); padlock(c, b, X, ly + 10, z, q.main.name, q.col, 1); }
      const q = now(t); if (!q) { c.restore(); return; } const s = t - q.from, e = t - q.to, k = q.main.kind, held = e < 0, frozen = still || k === 'time' || k === 'ice', wob = !held || frozen ? 0 : k === 'fear' ? Math.sin(t * 61) * 1.6 : k === 'charm' ? Math.sin(t * 2.6) * 2 : Math.sin(t * 9) * .8, x = mid + (k === 'fear' ? wob : 0), y = ly + 10 + (k === 'fear' ? Math.cos(t * 53) * 1.2 : 0), ends = [[lx - 4, top, 1], [lx - 4, low, 1], [R1 + 4, top, 1], [R1 + 4, low, 1]];
      if (held) { chains(c, x, y, ends, still ? 1 : ease(cl(s / .16)), 4 + wob * 3, q.col);
        const slam = still ? 1 : 1 + .7 * (1 - ease(cl(s / .15))); padlock(c, b, x, y, z * slam, q.main.name, q.col, still ? 0 : 1 - cl((s - .08) / .07));
        if (!still && s < .5) { K.bits(c, x, y, s / .5, 16, q.from, 60, q.col, 4, 12); }
        // what it does to them: stars round a stun, hearts off a charm
        if (k === 'stun' && !still) for (let j = 0; j < 3; j++) { const a = t * 4.2 + j * TAU / 3, px = x + Math.cos(a) * 30, py = y - 27 + Math.sin(a) * 6; c.fillStyle = '#ffe98a'; c.globalAlpha = Math.sin(a) > 0 ? 1 : .45; c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.4 : 6, u = i * TAU / 10 - Math.PI / 2; c.lineTo(px + Math.cos(u) * r, py + Math.sin(u) * r); } c.fill(); }
        if (k === 'charm' && !still) for (let j = 0; j < 5; j++) { const u = (t * .55 + j / 5) % 1, r = 5 + hash(j + 3) * 3, px = x + (hash(j * 7 + 1) - .5) * 60 + Math.sin(u * 6 + j) * 5, py = low - u * 78; c.globalAlpha = Math.sin(u * Math.PI) * .9; c.fillStyle = q.col; c.beginPath(); c.moveTo(px, py + r); c.bezierCurveTo(px - r * 1.7, py - r * .3, px - r * .8, py - r * 1.4, px, py - r * .45); c.bezierCurveTo(px + r * .8, py - r * 1.4, px + r * 1.7, py - r * .3, px, py + r); c.fill(); }
        c.globalAlpha = still ? 1 : cl((s - .08) / .12); const f = b.wide ? 21 : 18, tx = x + z / 2 + 15, r = q.rest.findLast((a) => t >= a.from && t < a.to); c.font = `700 ${f}px Philosopher,Georgia,serif`; c.fillStyle = '#0a0d14e6'; c.beginPath(); c.roundRect(tx - 6, ly - 17, Math.max(c.measureText(q.word).width, 68) + 12, 45, 6); c.fill(); b.say(c, q.word, tx, ly + 2, q.col, f, 'left', 5); b.say(c, Math.max(.1, q.to - t).toFixed(1), tx, ly + 22, '#fff', f * .85, 'left', 5);
        if (r) b.icon(c, r.name, tx + 46, ly + 6, 19);
      } else if (!still) { const u = e / .7; c.globalAlpha = 1 - u;
        // it breaks: the padlock springs open and falls, the links fly
        padlock(c, b, x + u * 10, y - Math.sin(u * 2.4) * 10 + u * u * 70, z, q.main.name, q.col, 1); for (const [col, w] of [['#05070c', 5], ['#c3cddc', 2.6]]) { c.beginPath(); for (const [n, [X, Y]] of ends.entries()) { const m = n < 2 ? 4 : 16; for (let j = 1; j < m; j++) { const h = hash(q.from + n * 31 + j), g = j / m, px = x + (X - x) * g + (h - .5) * 90 * ease(u), py = y + (Y - y) * g + (hash(h * 99) - .6) * 60 * u + 80 * u * u, a = h * 6 + u * 9 * (h - .5); c.moveTo(px + Math.cos(a) * 7, py + Math.sin(a) * 7); c.ellipse(px, py, 7, 4.2, a, 0, TAU); } } ink(c, w, col); } }
      c.restore(); if (!still) { K.flash(c, b, s, .16, .45, q.col); K.flash(c, b, e, .2, .5, '#fff'); if (held) K.rings(c, b, s, q.col, 2, 16); } },
  };
});
})(globalThis.REPLAY);
