// What rogues add to the beat bar. How it works: ENGINE.md, "Class extras".
(function (R) {
'use strict';
R.spec('Rogue', (me) => {
  const { D, hash } = R.fight, sub = me.spec === 'Subtlety', hits = sub || me.pressed('Death Mark').length ? markList(me) : []; if (hits.length) counted(me);
  const d = duel(me), out = { marks: d.marks, windows: d.windows({ "Elune's Light": '#b9a4ff', 'Adrenaline Rush': '#ffcf4a', 'Blade Flurry': '#e07a4a' }), procs: [
    ...me.procs('Cold Blood', { by: ['Eviscerate', 'Sinister Strike', 'Backstab', 'Ambush', 'Mutilate'], color: '#8fd0ff' }),
    // Garrote without stealth
    ...me.procs('Ghostly Strike', { by: ['Garrote'], color: '#c9b8ff' }).filter((q) => q.to - q.from < 8),
    ...me.procs('Venom', { lasts: 6, color: '#7fd84a' }).map((q) => ({ ...q, wasted: false })) ] };
  d.finishers(); for (const m of hits) if (m.points) d.mark(m.p, { tag: String(m.points) });
  d.clash('Cold Blood', ["Elune's Light"]); d.early({ Rupture: [14, 16, 18, 20, 22], Garrote: 18 }); d.spilt('Shank', me.spec === 'Combat' ? 40 : 25, 0); d.spilt('Thistle Tea', 100, 20);
  const need = { Combat: 5, Assassination: 3 }[me.spec]; if (need) for (const p of me.pressed('Eviscerate')) { const n = d.points(p); if (n && n < need && p.res !== 3 && !d.dying(p)) d.mark(p, { bad: true }); }
  if (hits.length) Object.assign(out, meter(hits, R, hash));
  const big = ["Elune's Light", "Blackhand's Breadth", 'Vanish'];
  out.squares = { split: sub ? [['Rupture', 'Garrote', 'Shank', 'Death Mark'], ['Slice and Dice', 'Deadly Poison IV', 'Deadly Poison', 'Hemorrhage', 'Ghostly Strike']] : null, waits: { Vanish: 210, Preparation: 600, Premeditation: 120, 'Thistle Tea': 300, "Blackhand's Breadth": 300, Sprint: 120 }, hide: ['Kidney Shot'], resets: { Preparation: ['Vanish', 'Shank', 'Ghostly Strike', 'Premeditation', 'Sprint', 'Evasion'] },
    // Subtlety always has its Vanish there, ready, in a fight where it was never pressed too
    extra: sub && me.has('Vanish') && !me.pressed('Vanish').length ? [{ name: 'Vanish', spans: [], wait: 210, used: [] }] : [],
    first: { Subtlety: ['Death Mark', 'Shank', 'Ghostly Strike', 'Vanish', 'Premeditation', 'Preparation', "Elune's Light", "Blackhand's Breadth"], Combat: ['Slice and Dice', 'Shank', 'Adrenaline Rush', 'Blade Flurry', 'Cold Blood', ...big], Assassination: ['Slice and Dice', 'Shank', 'Cold Blood', ...big, 'Thistle Tea'] }[me.spec] || [] };
  return out;
});

// ---- Death Mark: it stores the rogue's own hits for six seconds, up to a cap, and then deals that ----
// The numbers are the site's (docs/marks.js). It hands over D.marks, worked out with the rogue's stats: [raider, t, landed or null, damage, the most it could do, its own cap (fewer points: lower), ran into it, how good 0 to 3]. Without it the cap is an estimate.
const CAPS = [0, .28, .46, .64, .82, 1], STORED = .144, USUAL = 3936, HITS = /^(?:Melee|Hemorrhage|Ghostly Strike|Shank|Eviscerate|Backstab|Ambush|Sinister Strike|Kick)$/, TWICE = /^(?:Garrote|Rupture)$/;
function markList(me) {
  const { D, LEN } = R.fight, S = D.spells, cp = (me.power || {}).cp || [], told = (D.marks || []).filter((m) => m[0] === me.i), own = D.hits.filter((h) => h[1] === me.i && !(h[4] & 4)), off = me.hits('Death Mark');
  const l = me.pressed('Death Mark').filter((p) => p.res !== 3 && p.e >= 0).map((p) => { const s = told.find((m) => Math.abs(m[1] - p.e) < .3), last = cp.findLast((q) => q[0] <= p.e + .05 && q[1] > 0), points = last ? last[1] : 5; if (s) return { p, points, t: p.e, landed: s[2], did: s[3], most: s[4], limit: s[5], capped: !!s[6] || s[3] >= s[5] - 1, rank: s[7] };
    const h = off.find((q) => q.t > p.e + 4.5 && q.t < p.e + 8); return { p, points, t: p.e, landed: h ? h.t : null, did: h ? h.amt : 0 }; });
  const top = Math.max(USUAL, ...l.filter((m) => m.most === undefined).map((m) => m.did));
  for (const m of l) { const end = m.landed === null ? Math.min(m.t + 6, LEN) : m.landed; let sum = 0; m.end = end; m.fed = own.filter((h) => h[0] > m.t - .01 && h[0] <= end + .01).map((h) => [h[0], STORED * m.points * h[2] * (TWICE.test(S[h[6]]) ? 2 : HITS.test(S[h[6]]) ? 1 : 0)]).filter((f) => f[1] > 0); for (const f of m.fed) sum += f[1];
    if (m.most === undefined) { m.most = top; m.limit = top * CAPS[m.points]; m.capped = m.landed !== null && sum > m.did * 1.02 + 30 && m.did > m.limit * .93; if (m.capped) { m.limit = m.did; if (m.points === 5) m.most = m.did; } const s = m.did / m.most; m.rank = m.landed === null ? null : [.7, .85, .95].filter((q) => s >= q).length; }
    // what went in has to come out: the few hits the log misses or counts twice are spread over the rest
    const want = m.landed === null ? 0 : m.did, k = want && sum && (!m.capped || sum < want) ? want / sum * (m.capped ? 1.001 : 1) : 1; for (const f of m.fed) f[1] *= k;
    m.full = null; let n = 0; if (m.capped || m.landed === null) for (const f of m.fed) if ((n += f[1]) >= m.limit - 1) { m.full = f[0]; break; }
    m.whole = m.full !== null && m.limit > m.most * .97; m.share = m.landed === null ? 0 : m.did / m.most;
    // without the raid's stats the most is a guess, unless this one ran into it: then no percent and no word
    m.sure = m.rank !== null && (told.some((q) => Math.abs(q[1] - m.t) < .3) || (m.capped && m.points === 5)); }
  return l;
}
// The kept count of combo points doesn't know that Death Mark spends them. From one on, it is counted again up to the next that does.
function counted(me) {
  const cp = me.power && me.power.cp; if (!cp || me.power.again) return; me.power.again = true;
  for (const p of me.pressed('Death Mark')) { if (p.res === 3) continue; const k = cp.findIndex((q) => q[0] > p.e + .05), end = k < 0 ? cp.length : k; if (!end || !cp[end - 1][1]) continue; let n = 0; for (let j = end; j < cp.length; j++) { if (!cp[j][1]) break; if (j + 1 < cp.length && !cp[j + 1][1] && Math.abs(cp[j + 1][0] - cp[j][0]) < .06) break; const by = me.presses.findLast((q) => q.e <= cp[j][0] + .2 && q.e > cp[j][0] - .4), two = by && /^(?:Shank|Premeditation|Cheap Shot|Ambush|Mutilate)$/.test(by.name); n = Math.min(5, n + (two && !(j > end && Math.abs(cp[j - 1][0] - cp[j][0]) < .06) ? 2 : 1)); cp[j] = [cp[j][0], n]; } cp.splice(end, 0, [p.e, 0]); }
}
// The meter: the panel turns violet and fills from the left. A first hit when it is full, the strongest one when it goes off.
const COLORS = [[.98, '#e268a8'], [.95, '#ff8a2a'], [.8, '#b36bff'], [.6, '#4a8dff'], [.2, '#4ecb5a'], [0, '#8d97a8']], tier = (s) => COLORS.find(([k]) => Math.round(s * 100) >= k * 100 - .5)[1];
// The word for each of those steps.
const WORDS = ['Perfect!', 'Excellent!', 'Very good!', 'Okay', 'Weak', 'Poor'], wordOf = (s) => WORDS[COLORS.findIndex(([k]) => Math.round(s * 100) >= k * 100 - .5)];
function meter(list, R, hash) {
  const { cl, ease } = R, AFTER = 1.7, now = (t) => list.findLast((m) => t >= m.t && t < m.end + AFTER), level = (m, t, still) => { let n = 0; for (const [s, a] of m.fed) if (s <= t) n += a * (still ? 1 : ease(cl((t - s) / .16))); return Math.min(n, m.limit) / m.most; };
  const shards = (c, x, y, k, n, seed, far, col, size) => { c.fillStyle = col; for (let j = 0; j < n; j++) { const a = hash(seed + j) * 6.283, d = far * (.35 + .65 * hash(seed + j * 3 + 1)) * ease(k), s = size * (1 - k) * (.5 + hash(seed + j * 7)); c.save(); c.translate(x + Math.cos(a) * d * 1.7, y + Math.sin(a) * d * .7 + k * k * 26); c.rotate(a + k * 5); c.beginPath(); c.moveTo(-s, -s * .5); c.lineTo(s * 1.3, 0); c.lineTo(-s, s * .6); c.closePath(); c.fill(); c.restore(); } };
  const shook = (m, t) => { let a = 0, s = t - m.t; if (s < .32) a = 3.2 * (1 - s / .32); if (m.full !== null && t >= m.full && t < m.full + .35) { s = t - m.full; a = 3 * (1 - s / .35); } if (m.landed !== null && t >= m.end && t < m.end + .6) { s = t - m.end; a = (m.whole ? 7 : [1.2, 2.6, 3.6, 5][m.rank || 0]) * (1 - s / .6) ** 2; } return a ? [Math.sin(s * 88) * a, Math.cos(s * 71) * a * .6] : [0, 0]; };
  // `near`: 0 to 1 over its last second. `hit`: 1 down to 0 as it goes off. If the enemy dies first the line fades where it is.
  const lineAt = (m, t, b) => { const goes = m.landed === null ? m.t + 6 : m.end, late = t - m.end, a = cl((t - m.t) / .15) * (1 - cl(late / .3)); return a <= 0 ? null : { a, X: Math.max(b.mid, b.mid + (goes - Math.min(t, m.end)) * b.v), near: b.still ? 0 : cl(1 - (goes - t)), hit: m.landed !== null && late >= 0 ? 1 - cl(late / .3) : 0 }; };
  return {
    shake: (t) => { const m = now(t); return m ? shook(m, t) : [0, 0]; },
    under(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still } = b, out = t - m.end, gone = out > 0 ? cl(out / (still ? .3 : .5)) : 0, in_ = still ? 1 : cl((t - m.t) / .06), L = level(m, Math.min(t, m.end), still), full = m.full !== null && t >= m.full, poor = out > 0 && !m.whole && !m.rank, X = x + w * L * (poor ? 1 : 1);
      // it opens at the press spot and washes over the whole panel
      const s0 = t - m.t, open = still ? 1 : ease(cl(s0 / .42)), reach = Math.max(b.mid - x, x + w - b.mid) + h; if (open < 1) { c.beginPath(); c.arc(b.mid, b.ly, 14 + reach * open, 0, 7); c.clip(); }
      c.globalAlpha = in_ * (1 - gone); let g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, '#2b1046'); g.addColorStop(1, '#12061f'); c.fillStyle = g; c.fillRect(x, y, w, h);
      const top = poor ? '#59606d' : full && m.whole ? '#c23a9a' : '#7a35c9', low = poor ? '#30353f' : full && m.whole ? '#6b1a5c' : '#431c78'; g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = g; c.globalAlpha = in_ * .72 * (1 - gone);
      const sink = poor && !still ? h * ease(gone) : 0; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + sink); for (let j = 0; j <= 8; j++) { const q = j / 8; c.lineTo(X + (L < .995 && L > .01 && !still ? Math.sin(q * 9 + t * 5) * 3 : 0), y + sink + (h - sink) * q); } c.closePath(); c.fill();
      if (!still && s0 < .6) { const k = s0 / .6; c.globalAlpha = .85 * (1 - k) ** 2; c.fillStyle = '#c98bff'; c.fillRect(x, y, w, h); if (open < 1) { c.globalAlpha = 1 - open * .7; c.strokeStyle = '#f0d9ff'; c.lineWidth = 7 * (1 - open) + 2; c.beginPath(); c.arc(b.mid, b.ly, 13 + reach * open, 0, 7); c.stroke(); } }
      if (L > .01 && L < .995 && !gone) { const f = m.fed.findLast((q) => q[0] <= t), k = f && !still ? cl(1 - (t - f[0]) / .25) : 0; c.globalAlpha = in_ * (.45 + .55 * k); c.fillStyle = '#e6c8ff'; c.fillRect(X - 1 - k * 2, y, 2 + k * 4, h); }
      // with fewer than five points it can't get past here
      if (m.limit < m.most * .97 && !gone) { c.globalAlpha = in_ * .55; c.fillStyle = '#ff8a78'; c.fillRect(x + w * m.limit / m.most - 1, y, 2, h); }
      if (full && !gone && !still) { c.globalAlpha = .1 + .1 * Math.sin((t - m.full) * 14); c.fillStyle = '#ffd9f4'; c.fillRect(x, y, X - x, h); }
      if (m.full !== null && !still) { const k = (t - m.full) / .4; if (k >= 0 && k < 1) { c.globalAlpha = .75 * (1 - k); c.fillStyle = '#fff'; c.fillRect(x, y, X - x, h); } }
      // where it goes off: a line that comes along with the presses and is on the press spot at that moment
      const l = lineAt(m, t, b); if (l) { const Y = b.wide ? y : b.ly - 47, W = 4 + 2 * l.near + 6 * l.hit; c.save(); c.beginPath(); c.rect(b.lx, y, b.lw, h); c.clip(); c.globalAlpha = l.a * (.4 + .3 * l.near); const q = c.createLinearGradient(l.X - 16, 0, l.X + 16, 0); q.addColorStop(0, '#ffd23c00'); q.addColorStop(.5, '#ffd23c'); q.addColorStop(1, '#ffd23c00'); c.fillStyle = q; c.fillRect(l.X - 16, Y, 32, y + h - Y); c.globalAlpha = l.a; c.fillStyle = '#0a0412'; c.fillRect(l.X - W / 2 - 1.5, Y, W + 3, y + h - Y); c.fillStyle = l.near > .5 ? '#fff' : '#ffe27a'; c.fillRect(l.X - W / 2, Y, W, y + h - Y); c.restore(); }
      if (out >= 0 && out < .45 && !still && !poor && m.landed !== null) { c.globalAlpha = (m.whole ? .95 : .3 + .18 * m.rank) * (1 - out / .45); c.fillStyle = m.whole ? '#fff' : tier(m.share); c.fillRect(x, y, w, h); } },
    over(c, t, b) { const m = now(t); if (!m) return; const { x, y, w, h, still, say, icon, fmt } = b, L = m.limit / m.most, cy = y + h / 2;
      // the cast: the skull stamps down on the press spot and the panel's edge jumps out
      const s0 = t - m.t; if (!still && s0 < .7) { const k = s0 / .7, e = ease(k), z = (b.wide ? 46 : 40) * (1 + 1.5 * (1 - ease(cl(s0 / .14))) + e * .9); c.globalAlpha = (1 - k) * .85; icon(c, 'Death Mark', b.mid - z / 2, b.ly - z / 2, z); c.globalAlpha = 1 - k; c.strokeStyle = '#b36bff'; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.roundRect(x - e * 10, y - e * 10, w + e * 20, h + e * 20, 8 + e * 10); c.stroke(); shards(c, b.mid, b.ly, k, 16, m.t + 33, 90, '#c98bff', 7); }
      // the skull that rides on that line; as it gets there it grows, and it bursts as the mark goes off
      const l = lineAt(m, t, b); if (l) { const zz = (b.wide ? 22 : 20) * (1 + .35 * l.near + (still ? 0 : .5 * l.hit)), Y = (b.wide ? y + 3 : b.ly - 46) + zz * .32; c.save(); c.beginPath(); c.rect(b.lx, y - 30, b.lw, h + 40); c.clip(); c.globalAlpha = l.a; c.fillStyle = l.near > .5 ? '#fff' : '#ffd23c'; c.fillRect(l.X - zz / 2 - 2, Y - zz / 2 - 2, zz + 4, zz + 4); icon(c, 'Death Mark', l.X - zz / 2, Y - zz / 2, zz); c.restore(); }
      // the first hit: full
      if (m.full !== null && !still) { const s = t - m.full, k = s / .55; if (s >= 0 && k < 1) { const e = ease(k); c.globalAlpha = 1 - k; c.strokeStyle = '#ff9ae0'; c.lineWidth = 5 * (1 - k) + 1; c.beginPath(); c.roundRect(x - e * 9, y - e * 9, w * L + e * 18, h + e * 18, 8 + e * 10); c.stroke(); shards(c, x + w * L, cy, k, 14, m.t, 70, '#ffb8ec', 6); } }
      // the second, when it goes off
      const s = t - m.end; if (s < 0 || m.landed === null) return; const k = cl(s / .8), e = ease(k), col = tier(m.share), power = m.whole ? 4 : m.rank || 0, fade = cl((AFTER - s) * 3), mx = b.lx + b.lw * .55;
      if (!still && k < 1 && power) { for (let j = 0; j < (power > 3 ? 3 : power > 1 ? 2 : 1); j++) { const q = cl((s - j * .09) / .6); if (q <= 0 || q >= 1) continue; const o = ease(q) * (8 + power * 6); c.globalAlpha = 1 - q; c.strokeStyle = j % 2 ? '#fff' : col; c.lineWidth = (2 + power * 1.3) * (1 - q) + .5; c.beginPath(); c.roundRect(x - o, y - o, w + o * 2, h + o * 2, 8 + o); c.stroke(); } c.globalAlpha = 1 - k; shards(c, mx, cy, k, 8 + power * 9, m.t + 5, 70 + power * 38, col, 4 + power * 1.6); if (power > 3) shards(c, mx, cy, k, 24, m.t + 90, 230, '#ff9ae0', 9); }
      // the number with its share of the most, and under it the word
      const wide = b.wide, slam = still ? 1 : 1 + (power ? (.5 + power * .3) * (wide ? 1 : .6) : .1) * (1 - ease(cl(s / .16))), f = (m.sure ? 18 + power * 2.5 : 20 + power * 4.5) * (wide ? 1 : .72), z = f * 1.15, txt = fmt(Math.round(m.did)), per = m.sure ? Math.round(m.share * 100) + '%' : '', font = (n) => { c.font = `700 ${n}px Philosopher,Georgia,serif`; };
      const up = m.sure ? f * .62 : 0, drop = power || still ? 0 : ease(k) * 8;
      c.save(); c.globalAlpha = fade; c.translate(mx, cy - up + drop); c.scale(slam, slam); font(f); const tw = c.measureText(txt).width; font(f * .8); const pw = per ? c.measureText(per).width + 8 : 0, x0 = -(z + 6 + tw + pw) / 2; if (!power) c.filter = 'grayscale(.7)'; icon(c, 'Death Mark', x0, -z / 2, z); c.filter = 'none'; say(c, txt, x0 + z + 6, f * .34, col, f, 'left', 6); if (per) say(c, per, x0 + z + 14 + tw, f * .34, '#fff', f * .8, 'left', 5); c.restore();
      if (!m.sure) return; const w0 = still ? 1 : cl((s - .1) / .16); if (w0 <= 0) return; const g = (22 + power * 3) * (wide ? 1 : .74), pop = 1 + (power ? .5 + power * .2 : .15) * (1 - ease(w0)), sway = still || power < 3 ? 0 : Math.sin(s * 9) * .05 * (1 - k);
      c.save(); c.globalAlpha = fade * w0; c.translate(mx, cy + g * .62 + drop); c.rotate((power ? -.045 : 0) + sway); c.scale(pop, pop); if (power > 2) { c.shadowColor = col; c.shadowBlur = 16; } say(c, wordOf(m.share), 0, g * .34, col, g, 'center', 7); c.restore(); },
  };
}

// ---- The same text in spec-druid.js, spec-rogue.js and spec-warrior.js (each is loaded on its own): combo points a press spent, bleeds put up too early, energy over the cap, two things that waste each other.
const duel = (me) => {
  const { D, units } = R.fight, S = D.spells, marks = new Map(), mark = (p, q) => marks.set(p, { ...marks.get(p), ...q }), direct = D.hits.filter((h) => h[1] === me.i && h[4] < 2), debuffs = D.auras.filter((a) => a[5] === me.i && a[0] < 0), cp = (me.power || {}).cp || [], seen = new Map();
  const find = (p) => { const h = direct.find((q) => q[0] >= p.e - .06 && q[0] < p.e + .5 && S[q[6]] === p.name); if (h) return h[7]; const a = debuffs.find((q) => q[1] === p.name && (Math.abs(q[2] - p.e) < .35 || (q[7] || []).some((f) => Math.abs(f - p.e) < .35))); if (a) return -1 - a[0]; let b = null; for (const q of direct) if (!b || Math.abs(q[0] - p.e) < Math.abs(b[0] - p.e)) b = q; return b ? b[7] : -1; };
  const target = (p) => { if (!seen.has(p)) seen.set(p, find(p)); return seen.get(p); }, dying = (p) => { const u = target(p), end = u >= 0 && units[u].died ? units[u].to : D.kill ? me.len : 1e9; return end - p.e <= 10; };
  // The log's own count, just before it went to nothing. Free ones have none, and the count worked out from the gains can be one short: 0 = not sure.
  const points = (p) => { const k = cp.findIndex((q, j) => j && !q[1] && cp[j - 1][1] > 0 && Math.abs(q[0] - p.e) < .16); return k > 0 && Math.abs(cp[k - 1][0] - cp[k][0]) < .06 ? cp[k - 1][1] : 0; };
  return { marks, mark, target, dying, points,
    finishers: () => { for (const p of me.presses) if (p.res < 3) { const n = points(p); if (n) mark(p, { tag: String(n) }); } },
    windows: (all) => Object.entries(all).flatMap(([n, color]) => me.auras(n).filter((q) => q.from > -5).map((q) => ({ from: q.from, to: Math.min(q.to, me.len), color }))),
    // stacks of one thing as beads; `first` = how many it starts with
    stacks: (spans, max, color, full, first = 1) => { const steps = []; for (const q of spans) { steps.push([q.from, first]); for (const s of q.n) if (s[0] >= q.from) steps.push([s[0], Math.min(max, s[1])]); if (!spans.some((o) => o !== q && o.from <= q.to + .05 && o.to > q.to)) steps.push([q.to, 0]); } return { max, color, full, steps: steps.sort((a, b) => a[0] - b[0]) }; },
    // A bleed put up while the old one still ran loses a tick, or worse. How long each lasts: what theirs mostly did where they ran out, or else the shortest it can be.
    early: (full0) => { for (const n in full0) { const all = me.pressed(n).filter((p) => p.res !== 3).map((p) => ({ p, u: target(p), n: points(p) })), least = (x) => (Array.isArray(full0[n]) ? full0[n][(x.n || 5) - 1] : full0[n]), ran = {}, mine = debuffs.filter((a) => a[1] === n);
      for (const a of mine) if (a[3] < me.len - .3) { const x = all.findLast((q) => q.u === -1 - a[0] && q.p.e >= a[2] - .4 && q.p.e < a[3] - 1); if (!x) continue; const s = a[3] - x.p.e; if (s > least(x) * .9 && s < least(x) * 1.6) { const k = x.n + '|' + Math.round(s); ran[k] = (ran[k] || 0) + 1; } }
      const lasts = (x) => { const l = Object.entries(ran).filter(([k]) => k.startsWith(x.n + '|')).sort((a, b) => b[1] - a[1])[0]; return l ? +l[0].split('|')[1] : least(x); };
      all.forEach((x, k) => { const o = all.slice(0, k).findLast((q) => q.u === x.u); if (o && !dying(x.p) && mine.some((a) => -1 - a[0] === x.u && a[2] <= o.p.e + .4 && a[3] > x.p.e - .2) && o.p.e + lasts(o) - x.p.e > .15) mark(x.p, { bad: true }); }); } },
    // The log has energy just before and just after a gain.
    spilt: (n, given, slack) => { const w = me.power; if (!w || w.k !== 3) return; for (const p of me.pressed(n)) { const M = (w.max.findLast((m) => m[0] <= p.e + .05) || w.max[0] || [0, 100])[1], k = w.at.findIndex((q, j) => j && Math.abs(q[0] - p.e) < .1 && q[1] - w.at[j - 1][1] >= 5 && q[0] - w.at[j - 1][0] < .06); if (k > 0 && w.at[k][1] >= M - 1 && w.at[k - 1][1] + given - M > slack) mark(p, { bad: true }); } },
    clash: (a, others) => { const up = (n, t) => me.auras(n).some((q) => q.from <= t && q.to > t); for (const p of me.pressed(a)) if (others.some((n) => up(n, p.e))) mark(p, { bad: true }); for (const p of me.pressed(...others)) if (up(a, p.e)) mark(p, { bad: true }); },
  };
};
})(globalThis.REPLAY);
