// The Death Mark meter of the replays' beat bar behind the energy bar, and what is ready because of something else
// beside it. The meter is drawn by the replay's own file (../replay/spec-rogue.js), which gets one mark at a time here.
(function (G) {
'use strict';
const R = REPLAY, pics = {}, AFTER = 1.8;
let make = null; R.spec = (cls, f) => { make = f; }; // that file hands itself over with this
const icon = (c, name, x, y, s) => { const u = G.art(name), q = pics[u] || (pics[u] = Object.assign(new Image(), { src: u })); c.fillStyle = '#000'; c.fillRect(x - 1, y - 1, s + 2, s + 2); if (q.complete && q.naturalWidth) c.drawImage(q, x, y, s, s); };
const say = (c, s, x, y, col, size, al = 'center', w = 4) => { c.font = `700 ${size}px Philosopher,Georgia,serif`; c.textAlign = al; c.lineJoin = 'round'; c.lineWidth = w; c.strokeStyle = '#04070ddd'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); }, fmt = (n) => Math.round(n).toLocaleString('en-US');
// Their drawing of one mark: the file reads a raider's fight, so it is given one with only this in it.
function drawn(m) {
  const real = R.fight, press = { name: 'Death Mark', e: m.t, t: m.t, res: 0 };
  R.fight = { D: { spells: ['Melee', 'Garrote'], hits: m.fed.map(([t, n, twice]) => [t, 0, n, 0, 0, 0, twice ? 1 : 0, 0]), auras: [], marks: [[0, m.t, m.landed, m.did, m.most, m.cap, m.capped ? 1 : 0, m.landed === null ? null : [.7, .85, .95].filter((q) => m.did / m.most >= q).length]] }, LEN: 1e9, units: [], hash: real.hash };
  try { return make({ spec: 'Subtlety', i: 0, len: 1e9, presses: [], power: { again: true, cp: [[m.t - .01, m.points]] }, pressed: (...n) => (n.includes('Death Mark') ? [press] : []), hits: () => [], auras: () => [], procs: () => [], has: () => false }); } finally { R.fight = real; }
}
// What to press because of something else: [what it is, its picture, color, until when or null].
const READY = (P) => [P.buffs['Ghostly Strike'] && ['Garrote without stealth', 'Garrote', '#c9b8ff', P.buffs['Ghostly Strike']], P.knife && ['Next finisher costs 10 less', 'Shank', '#ffd23c', null]].filter(Boolean);

G.mark = (g) => {
  const power = document.getElementById('power'), hud = power.parentNode, low = document.createElement('canvas'), top = document.createElement('canvas'), procs = document.createElement('div'), a = low.getContext('2d'), b = top.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)'), PAD = 170;
  hud.insertBefore(low, power); hud.append(top, procs); procs.id = 'procs'; for (const e of [low, top]) e.style.pointerEvents = 'none'; let m = null, look = null, box = null, n = 0, drew = false, was = '';
  const hear = (kind, o) => {
    if (kind === 'reset') { m = look = null; return; }
    if (kind === 'pressed' && o.name === 'Death Mark') { const w = g.wounds[g.P.foe].mark; if (w) { m = { ref: w, u: g.P.foe, t: w.from, points: w.n, cap: w.cap, most: w.cap / G.SHARE[w.n], fed: [], landed: null, did: 0 }; look = drawn(m); } }
    if (kind !== 'hit' || !m || m.landed !== null || o.u !== m.u) return;
    if (o.name === 'Death Mark') { m.landed = g.t; m.did = o.n; m.capped = o.n >= m.cap - 1; look = drawn(m); } else if (!o.extra) { m.fed.push([g.t, o.n, o.name === 'Rupture' || o.name === 'Garrote']); look = drawn(m); }
  }; g.hears.push(hear);
  function place() { const r = power.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); box = { x: r.left - 10, y: r.top - 8, w: r.width + 20, h: r.height + 16, d }; for (const e of [low, top]) { e.style.cssText = `pointer-events:none;inset:auto;left:${box.x - PAD}px;top:${box.y - PAD}px;width:${box.w + PAD * 2}px;height:${box.h + PAD * 2}px`; e.width = (box.w + PAD * 2) * d; e.height = (box.h + PAD * 2) * d; } procs.style.cssText = `left:${box.x - 10}px;top:${box.y + box.h - 6}px;--k:${Math.max(34, box.h * .72)}px`; }
  const clear = () => { for (const c of [a, b]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, low.width, low.height); } };
  return { update() {
    if (!box || ++n % 30 === 0 && !drew) { const r = power.getBoundingClientRect(); if (!box || Math.abs(r.left - 10 - box.x) > .5 || Math.abs(r.top - 8 - box.y) > 8 || Math.abs(r.width + 20 - box.w) > .5 || Math.abs(r.height + 16 - box.h) > .5) place(); }
    const t = g.t, live = m && t < (m.landed === null ? m.t + 6 : m.landed) + AFTER;
    if (live) { clear(); const st = still.matches, f = { x: 0, y: 0, w: box.w, h: box.h, lx: 0, lw: box.w, mid: 6, ly: box.h / 2, v: (box.w - 12) / 6, wide: true, still: st, say, icon, fmt }, [sx, sy] = st ? [0, 0] : look.shake(t);
      // the pop stands over the combo points, so that energy can still be read
      for (const [c, up] of [[a, 0], [b, m.landed === null ? 0 : -box.h * .5 - 34]]) { c.setTransform(box.d, 0, 0, box.d, (PAD + sx) * box.d, (PAD + sy + up) * box.d); c.save(); if (c === a) { c.beginPath(); c.roundRect(0, 0, f.w, f.h, 9); c.clip(); look.under(c, t, f); } else look.over(c, t, f); c.restore(); }
      power.style.translate = `${sx}px ${sy}px`; drew = true; }
    else if (drew) { clear(); drew = false; power.style.translate = ''; }
    const list = g.over ? [] : READY(g.P), key = list.map((q) => q[0]).join(); if (key !== was) { const old = was.split(','); was = key; procs.textContent = ''; for (const [title, art, color] of list) { const e = document.createElement('div'); e.style.backgroundImage = `url(${G.art(art)})`; e.style.setProperty('--c', color); if (!old.includes(title)) e.className = 'new'; procs.append(e); } }
    list.forEach((q, i) => { if (q[3]) procs.children[i].style.setProperty('--used', 1 - (t - q[3].from) / (q[3].to - q[3].from)); else procs.children[i].style.setProperty('--used', 1); });
  } };
};
})(globalThis.GAME);
