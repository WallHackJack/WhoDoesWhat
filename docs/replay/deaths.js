// What the picked raider died to: a panel at the right edge while they lie dead. The killing blow on top, under it every
// hit and heal of the ten seconds before, the latest first, each with the health it left.
// main.js calls R.deaths(pick, t, bottom) with every picture; bottom = where the beat bar begins, in pixels.
(function (R) {
'use strict';
const BACK = 10, ROW = 25, HEAD = 100, cl = (v, a, b) => Math.min(b, Math.max(a, v));

// The death of raider i at d, read from pull D: { m, kill, rows, took, got, ills }. Without a page, so it can be tried on whole logs.
// kill = null when nothing the replay keeps explains it: then `ills` says which debuffs were on them.
R.deathOf = (D, i, d) => {
  const me = D.raid[i], hits = D.hurt.filter((h) => h[1] === i && (h[2] > 0 || h[4] === 'Killed') && h[0] <= d + .3), track = me.at;
  const health = (t) => { let h = 1; for (const q of track) { if (q[0] > t) break; h = q[4]; } return h; };
  // A holy priest fights on as a spirit for up to 15 seconds: they really died as all their buffs dropped at once.
  let end = d;
  if (me.cls === 'Priest') for (const a of D.auras) if (a[0] === i && a[2] < -90 && a[3] > d - 15.4 && a[3] < d - 1 && D.auras.filter((b) => b[0] === i && Math.abs(b[3] - a[3]) < .06).length > 2) end = Math.min(end, a[3]);
  if (me.cls === 'Priest' && end === d) { const h = hits.findLast((h) => h[0] < d - 1); if (h && h === hits.at(-1) && d - h[0] > 14.6 && d - h[0] < 15.4) end = h[0]; }
  let k = hits.findLast((h) => h[0] <= end + .3);
  // The last hit is the one the log calls the killing blow, unless another at the same moment was more than a full health bar.
  if (k) k = hits.findLast((h) => k[0] - h[0] < .12 && h[2] >= me.max) || k;
  const all = k && k[2] >= me.max * .95;
  if (k && !all && k[4] !== 'Killed') {
    const gap = end - k[0], part = k[2] / me.max, after = track.findLast((q) => q[0] <= end && q[0] >= k[0] - .06);
    if (end < d ? gap > .5 : gap > 1.5 || (after ? after[4] > .05 && (after[4] - part > .15 || gap > .5) : health(k[0]) - part > .5)) k = null;
  }
  const m = k ? k[0] : end, by = (h) => h[5] >= 0 && D.units[h[5]] ? D.units[h[5]].name : '', rows = [];
  for (const h of hits) if (h !== k && h[0] >= m - BACK && h[0] <= m + .1 && h[2] > 0) rows.push({ t: Math.min(m, h[0]), name: D.spells[h[3]], by: by(h), n: -h[2], x: 1 });
  for (const h of D.heals) if (h[2] === i && h[0] >= m - BACK && h[0] <= m) rows.push({ t: h[0], name: D.spells[h[4]], by: D.raid[h[1]].name, who: h[1], n: h[3], x: 1 });
  rows.sort((a, b) => b.t - a.t || a.n - b.n);
  for (const r of rows) r.h = r.t >= m - .02 ? 0 : health(r.t + .04);
  let took = k ? k[2] : 0, got = 0;
  for (const r of rows) if (r.n < 0) took -= r.n; else got += r.n;
  const ills = k ? [] : [...new Set(D.auras.filter((a) => a[0] === i && a[4] && a[2] > -90 && a[2] < end && a[3] >= end - .3).map((a) => a[1]))];
  return { i, d, m, row: k, kill: k && { name: D.spells[k[3]], by: by(k), n: k[2] }, rows, took, got, ills };
};
// At most `most` rows: what the same source did again soonest is put together first, and what is still too much is added up below.
R.deathRows = (rows, most) => {
  const out = rows.map((r) => ({ ...r, first: r.t }));
  while (out.length > most) {
    let gap = 1e9, into = 0, from = 0;
    out.forEach((r, j) => { for (let k = j + 1; k < out.length; k++) { const q = out[k]; if (q.name === r.name && q.by === r.by && q.n < 0 === r.n < 0) { if (r.first - q.t < gap) { gap = r.first - q.t; into = j; from = k; } break; } } });
    if (gap === 1e9) break;
    const r = out[into], [q] = out.splice(from, 1);
    r.n += q.n; r.x += q.x; r.first = q.first;
  }
  if (out.length <= most) return out;
  const small = [...out].sort((a, b) => Math.abs(a.n) - Math.abs(b.n)).slice(0, out.length - most + 1), rest = { rest: small.reduce((s, r) => s + r.x, 0), took: 0, got: 0 };
  for (const r of small) if (r.n < 0) rest.took -= r.n; else rest.got += r.n;
  return [...out.filter((r) => !small.includes(r)), rest];
};
// The skull and crossed bones beside the number that killed somebody. z = the number's height, s = seconds since the hit: it slams in and rattles.
R.doom = (c, x, y, z, s) => {
  const u = z * .46, pop = 1 + 1.1 * Math.max(0, 1 - s / .18) ** 2, shake = s < .7 ? Math.sin(s * 60) * .16 * (1 - s / .7) : 0;
  c.save(); c.translate(x, y); c.rotate(shake); c.scale(pop, pop); c.lineCap = c.lineJoin = 'round';
  for (const [col, more] of [['#14060a', u * .3], ['#f3e9d2', 0]]) {
    c.strokeStyle = c.fillStyle = col;
    for (const e of [-1, 1]) {
      const bx = u * 1.45, by = u * .85; c.lineWidth = u * .36 + more; c.beginPath(); c.moveTo(-bx * e, -by); c.lineTo(bx * e, by); c.stroke();
      for (const f of [-1, 1]) for (const [kx, ky] of [[.2, -.2], [-.12, .24]]) { c.beginPath(); c.arc(f * e * (bx + u * kx), f * (by + u * ky), u * .27 + more / 2, 0, 7); c.fill(); }
    }
  }
  const head = () => { c.beginPath(); c.arc(0, -u * .2, u, Math.PI * .8, Math.PI * .2); c.quadraticCurveTo(u * .62, u * .55, u * .56, u * 1.05); c.lineTo(-u * .56, u * 1.05); c.quadraticCurveTo(-u * .62, u * .55, -u * .81, u * .39); c.closePath(); };
  head(); c.lineWidth = u * .34; c.strokeStyle = '#14060a'; c.stroke(); c.fillStyle = '#fff8e6'; c.fill();
  c.save(); head(); c.clip(); c.fillStyle = '#d9c7a4'; c.beginPath(); c.arc(u * .95, u * .2, u * .62, 0, 7); c.fill(); c.restore();
  c.fillStyle = '#14060a'; for (const e of [-1, 1]) { c.beginPath(); c.ellipse(e * u * .42, -u * .08, u * .3, u * .36, e * .25, 0, 7); c.fill(); }
  c.beginPath(); c.moveTo(0, u * .24); c.lineTo(u * .15, u * .52); c.lineTo(-u * .15, u * .52); c.fill();
  for (const e of [-.24, 0, .24]) c.fillRect((e - .035) * u, u * .72, u * .07, u * .33);
  c.fillStyle = '#ff3b2a'; for (const e of [-1, 1]) { c.beginPath(); c.arc(e * u * .42, -u * .04, u * .13, 0, 7); c.fill(); }
  c.restore();
};
if (!R.fight || typeof document === 'undefined') return;

const { D, raid } = R.fight, stage = document.getElementById('stage'), fmt = (n) => n.toLocaleString('en-US'), box = document.createElement('section'), style = document.createElement('style');
style.textContent = `#deaths{position:absolute;right:10px;z-index:3;width:330px;visibility:hidden;font:600 13px/${ROW - 2}px system-ui,sans-serif;font-variant-numeric:tabular-nums;color:#eef3fa;overflow:hidden}
#deaths.on{visibility:visible}#deaths header{position:relative;height:${HEAD - 4}px;padding:7px 12px 0 72px;background:linear-gradient(100deg,#6d0f0d,#2a0807 70%)}
#deaths header>i{position:absolute;left:10px;top:12px;width:50px;height:50px;border:2px solid #000;outline:1px solid #e0352b}
#deaths i{display:block;background:#333 var(--icons) 0 0/1600% var(--rows)}#deaths i.none{background:#333;text-align:center;font:700 15px/21px Philosopher,serif}#deaths header i.none{font-size:32px;line-height:46px}
#deaths p{margin:0;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#deaths h2{margin:0 0 1px;font:700 23px/27px Philosopher,Georgia,serif;color:#fff;text-shadow:0 2px 0 #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#deaths header p:first-of-type{padding-right:26px}#deaths .sum{position:absolute;left:10px;right:12px;bottom:3px;display:flex;justify-content:space-between}
#deaths .bad{color:#ff8a7c}#deaths .good{color:#8df06c}
#deaths button{position:absolute;right:0;top:0;min-width:0;min-height:0;width:32px;height:32px;padding:0;border:0;background:none;color:#fff;font:400 20px/30px system-ui,sans-serif}
#deaths ol{list-style:none;margin:0;padding:0 0 1px}#deaths li{position:relative;box-shadow:0 0 0 1px #000;display:grid;grid-template-columns:36px 21px 1fr auto;gap:0 7px;height:${ROW - 1}px;margin-top:1px;padding:0 12px 0 6px;align-items:center;background:#121a2a}
#deaths li>*{position:relative}#deaths li i{width:21px;height:21px}#deaths li u{position:absolute;inset:0 auto 0 0;background:#3c4a63;opacity:.62}#deaths li.dmg u{background:#74302c}#deaths li.heal u{background:#2b5e34}
#deaths li time{text-align:right;color:#c6d0e0;font-weight:500}#deaths li span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#deaths small{font:500 12px system-ui,sans-serif;color:#b9c5d8}#deaths li b{font-size:14px}
#deaths header,#deaths li{opacity:0;transform:translateX(60px)}#deaths .in{opacity:1;transform:none;transition:transform .16s cubic-bezier(.2,1.5,.4,1),opacity .1s}
@media(min-width:761px){#wasted:has(~#deaths.on) b{padding-right:345px;font-size:min(clamp(64px,15vw,190px),calc((100vw - 355px)*.22))}}@media(max-width:760px){#deaths{right:8px;left:8px;width:auto}}@media(prefers-reduced-motion:reduce){#deaths .in{transition:none}}`;
box.id = 'deaths';
document.head.append(style);
document.getElementById('foot').before(box);

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const icon = (name) => { const e = el('i'), q = D.icons[name]; if (q) e.style.backgroundPosition = `${q[0] % 16 / 15 * 100}% ${D.rows > 1 ? (q[0] / 16 | 0) / (D.rows - 1) * 100 : 0}%`; else { e.className = 'none'; e.textContent = '?'; } return R.tipOn ? R.tipOn(e, name) : e; };
let key = '', parts = [], shown = -1, closed = '', nth = '';
const known = new Map();
function build(i, d, most) {
  const id = i + '|' + d, r = known.get(id) || R.deathOf(D, i, d), who = el('span', '', raid[i].name), shut = el('button', '', '×');
  known.set(id, r);
  who.style.color = raid[i].color;
  shut.type = 'button'; shut.setAttribute('aria-label', 'Close'); shut.onclick = () => { closed = id; box.classList.remove('on'); };
  const { kill, ills } = r, head = el('header', '', icon(kill ? kill.name : ills[0]), el('p', '', who, kill ? ' killed by' : ' died'), el('h2', '', kill ? kill.name : 'Killing blow unknown'),
    el('p', '', ...(kill ? [el('b', 'bad', kill.n ? '−' + fmt(kill.n) : 'Instant'), kill.by ? '  ' + kill.by : ''] : [ills.join(', ')])),
    el('div', 'sum', el('span', '', `Last ${BACK} seconds`), el('span', '', ...(r.took ? [el('b', 'bad', '−' + fmt(r.took))] : []), '  ', ...(r.got ? [el('b', 'good', '+' + fmt(r.got))] : []))), shut);
  const list = el('ol', '', ...R.deathRows(r.rows, most).map((q) => {
    if (q.rest) return el('li', '', el('time'), el('span'), el('span', '', `${q.rest} smaller`), el('span', '', ...(q.took ? [el('b', 'bad', '−' + fmt(q.took))] : []), ' ', ...(q.got ? [el('b', 'good', '+' + fmt(q.got))] : [])));
    const bar = el('u'); bar.style.width = cl(q.h * 100, 0, 100) + '%';
    return el('li', q.n < 0 ? 'dmg' : 'heal', bar, el('time', '', (r.m - q.t < .05 ? '0.0' : '−' + (r.m - q.t).toFixed(1))), icon(q.name), el('span', '', q.name + (q.x > 1 ? ` ×${q.x}` : ''), ' ', el('small', '', kill && q.by === kill.by ? '' : q.by)), el('b', q.n < 0 ? 'bad' : 'good', (q.n < 0 ? '−' : '+') + fmt(Math.abs(q.n))));
  }));
  box.replaceChildren(head, list);
  box.setAttribute('aria-label', 'Death report');
  parts = [head, ...list.children];
  shown = -1;
}
R.deaths = (pick, t, bottom) => {
  const d = pick >= 0 && raid[pick].dead.find((d) => t >= d[0] && t < d[1]), id = d ? pick + '|' + d[0] : '';
  if (id !== nth) { nth = id; closed = ''; }
  if (!d || closed === id) { box.classList.remove('on'); return; }
  // Between the boss's frame, where that reaches this far, and the beat bar. On a phone it lies over the beat bar, which has nothing to say about the dead, so that the body can be seen.
  const W = stage.clientWidth, small = W <= 760, high = small ? R.beat.height(W - 16) : 0, top = document.getElementById('top').getBoundingClientRect(), over = Math.max(R.above || 0, top.right > W - 350 ? top.top - stage.getBoundingClientRect().top + 64 : 76), most = cl(Math.floor(((small ? high : bottom - 8 - over) - HEAD) / ROW), 2, 15), now = id + '|' + most;
  if (now !== key) { key = now; build(pick, d[0], most); }
  box.style.bottom = stage.clientHeight - bottom - high + 4 + 'px';
  box.classList.add('on');
  // One after the other, by the fight's own time, so in slow motion they come in slowly and dragging shows the same.
  const n = Math.floor((t - d[0] - .12) / .035) + 1;
  if (n !== shown) { shown = n; parts.forEach((p, j) => p.classList.toggle('in', j < n)); }
};
})(globalThis.REPLAY = globalThis.REPLAY || {});
