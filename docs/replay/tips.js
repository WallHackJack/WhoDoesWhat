// What an icon is: the name, who put it there, stacks and time left, and what the game says it does, for whatever buff, debuff or ability lies under the pointer.
// main.js writes down every icon it paints on the canvas (`put`) and asks with every picture (`see`), because icons come and go under a pointer that rests. Icons that are elements
// of the page say what they are in `e.tip`. The abilities running along the beat bar have none: beat.js paints those with `icon.bare`.
// What an icon stands for, `of` = { who: on whom (raider, or -1, -2, ... for enemies), by: only theirs, lines: [[left, right]], square: a square of the cooldown row, on: its enemy's name, fly: only while paused }.
// The texts are the site's: R.about(name) = { text } or { rows: [[left, color, right]] }, see boot.js.
(function (R) {
'use strict';
const { raid, units } = R.fight, el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
const style = el('style'), tip = el('div'); tip.id = 'tip'; tip.hidden = true; tip.setAttribute('role', 'tooltip');
style.textContent = `#tip{position:absolute;z-index:9;left:0;top:0;width:max-content;max-width:min(330px,calc(100% - 12px));padding:8px 11px;background:#070a14f5;border:1px solid #8d8a7c;border-radius:4px;box-shadow:0 0 0 1px #000,0 5px 18px #000a;pointer-events:none;font:500 13.5px/1.42 system-ui,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums;color:#fff}#tip[hidden]{display:none}
#tip strong{display:block;font-size:16px;line-height:1.3}#tip div{display:flex;justify-content:space-between;gap:20px}#tip div span+span{color:#c3cede;white-space:nowrap}#tip p{margin:3px 0 0;color:var(--gold);white-space:pre-line}
#lane{pointer-events:none}.skull{pointer-events:auto}`; /* the skulls' row lies over the timeline's icons */
document.head.append(style); document.getElementById('stage').append(tip);

const many = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`, time = (s) => s >= 90 ? many(Math.round(s / 60), 'minute') : many(Math.max(1, Math.ceil(s)), 'second'), texts = new Map();
const about = R.tipText = (name) => { if (!texts.has(name)) { let a = null; try { a = R.about && R.about(name); } catch (_) { } texts.set(name, a || {}); } return texts.get(name); };
R.tips = ({ ov, page, auras, left, now, playing }) => {
  let spots = [], at = null, held = false, was = '';
  const from = (by) => by >= 0 ? raid[by] && [raid[by].name, raid[by].color] : units[-1 - by] && [units[-1 - by].called || units[-1 - by].name, '#ff9a8c'];
  // [left, right, color of the left] for everything of this name that is on them now, one line for each who put it there
  const lines = ({ name, of = {} }) => {
    const t = now(), q = of.square, o = [], all = new Map(); if (of.who !== undefined) for (const a of auras(of.who)) if (a[1] === name && a[2] <= t && a[3] > t && (of.by === undefined || a[5] === of.by)) all.set(a[5], a);
    let n = 0; for (const a of all.values()) for (const s of a[6]) if (s[0] <= t) n = Math.max(n, s[1]);
    if (n > 1) o.push([n > 999 ? `${n.toLocaleString('en-US')} left` : many(n, 'stack')]);
    for (const a of [...all.values()].slice(0, 6)) { const w = from(a[5]), s = left(a, t); if (w || s > 0) o.push([w ? `From ${w[0]}` : '', s > 0 ? `${time(s)} left` : '', w && w[1]]); }
    if (q) { if (!q.up && q.side < 0) o.push([`Not on ${of.on || 'the target'}`]); if (q.back > 0) o.push([`Ready in ${time(q.back)}`]); else if (q.wait && !q.up) o.push(['Ready']); }
    return [...(of.lines || []), ...o];
  };
  const find = () => {
    if (!at || held) return null; const e = document.elementFromPoint(at.x, at.y), up = (() => { let q = e; while (q && !q.tip) q = q.parentElement; return q; })(); if (up) return { ...up.tip, box: up.getBoundingClientRect() };
    if (e !== ov) return null; const r = ov.getBoundingClientRect(), x = at.x - r.left, y = at.y - r.top, s = spots.findLast((q) => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h);
    return s ? { ...s, box: new DOMRect(s.x + r.left, s.y + r.top, s.w, s.h) } : page(at.x, at.y);
  };
  const see = () => {
    const q = find(); if (!q) { if (was) { was = ''; tip.hidden = true; } return false; }
    const l = lines(q), key = q.name + '|' + l.map((a) => a.join()).join('|'); if (key !== was) { was = key; const a = about(q.name), pair = ([x, y = '', color]) => { const s = el('span', '', x || ''); if (color) s.style.color = color; return el('div', '', s, ...(y ? [el('span', '', y)] : [])); };
      tip.replaceChildren(el('strong', '', q.name === 'Melee' ? 'Melee hits' : q.name), ...l.map(pair), ...(a.text ? [el('p', '', a.text)] : a.rows ? a.rows.map((r) => pair([r[0], r[2], r[1] && '#' + r[1]])) : [])); tip.hidden = false; }
    // over the icon, or under it where there is no room
    const s = tip.parentNode.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, X = Math.max(6, Math.min(q.box.left - s.left, s.width - w - 6)), y = q.box.top - s.top - h - 8, Y = y >= 6 ? y : Math.max(6, Math.min(q.box.bottom - s.top + 8, s.height - h - 6)); tip.style.transform = `translate(${Math.round(X)}px,${Math.round(Y)}px)`; return true;
  };
  const move = (e) => { if (e.pointerType === 'touch') return; at = { x: e.clientX, y: e.clientY }; held = e.buttons > 0; see(); };
  for (const k of ['pointermove', 'pointerup']) addEventListener(k, move, true);
  // a tap shows it until the next one; with the mouse it is out of the way while something is dragged
  addEventListener('pointerdown', (e) => { at = { x: e.clientX, y: e.clientY }; held = e.pointerType !== 'touch'; see(); }, true);
  document.documentElement.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') { at = null; see(); } });
  return {
    clear() { spots = []; }, see,
    put(c, name, x, y, s, of) { if (!name || of && of.fly && playing() || c.globalAlpha < .15) return; const m = c.getTransform(), k = ov.width / (ov.clientWidth || 1), w = s * Math.hypot(m.a, m.b) / k, X = (m.a * (x + s / 2) + m.c * (y + s / 2) + m.e) / k, Y = (m.b * (x + s / 2) + m.d * (y + s / 2) + m.f) / k; if (w > 5) spots.push({ name, of, x: X - w / 2, y: Y - w / 2, w, h: w }); },
    get spots() { return spots; },
  };
};
// for an icon that is an element
R.tipOn = (e, name, of) => { e.tip = { name, of }; return e; };
})(globalThis.REPLAY);
