// The guide: how to play a spec, on one page, with the player's own keys on every ability. It opens from the spec picker, from pause, and by address (/game/#guide-fury). What it says is in guides.js.
(function (G) {
'use strict';
const $ = (id) => document.getElementById(id), el = (tag, cls, into, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (into) into.append(e); return e; };
let box = null, came = null, now = '';
const art = (a) => (!a ? '' : a.art ? `../art/spells/${a.art}.webp` : a.icon && !a.face ? `../art/icons/${a.icon}.webp` : '');
// The key of an ability as this spec's bars have it now.
const keyOf = (L, guide, name) => { const want = guide.as && guide.as[name] || name, p = guide.page && L.pages[guide.page], q = L.book.find((q, i) => q[1] && ((p && p[i]) ?? q[0]) === want); return q ? G.keyName(q[1]).replace(/^s-/, '⇧').replace(/^c-/, 'Ctrl ') : ''; };

// The guide for the trinkets this spec wears: nothing about the others, and a line for one that the guide doesn't know.
const worn = (s, guide) => {
  const on = G.trinkets.of(s), off = (n) => !!(G.KIT[n] || {}).worn && !on.includes(n), two = new Set(on.map((n) => G.KIT[n].group || n)).size === 1, fit = (l) => l.map(([n, text]) => [[].concat(n).filter((q) => !off(q)), two ? text : text.replace(' The two trinkets make each other wait 20 seconds.', '')]).filter((q) => q[0].length), big = fit(guide.big);
  for (const n of on) if (G.trinkets.says(n) && !big.some((q) => q[0].includes(n))) big.push([[n], G.trinkets.says(n)]); return { ...guide, steps: fit(guide.steps), opener: guide.opener.filter((q) => q === 'pull' || !off(q[0])), big };
};
function draw(id) {
  now = id; const s = G.SPECS[id], guide = worn(s, G.GUIDES[id]), all = G.can(s), L = G.layout(s), body = box.querySelector('.sheet'); body.textContent = ''; body.scrollTop = 0; box.style.setProperty('--c', WDW.CLASSES[s.cls].color);
  const icon = (name, into) => { const e = el('span', 'ab', into), pic = el('i', '', e), u = art(all[name]), key = keyOf(L, guide, name), w = WDW.about && WDW.about(name); if (u) pic.style.backgroundImage = `url(${u})`; else pic.textContent = name[0]; if (key) el('kbd', '', e, key); e.title = w ? `${name}\n${w.split('\n\n')[0]}` : name; return e; };
  const rows = (into, list, tag = 'ul') => { const l = el(tag, 'rows', into); for (const [names, text] of list) { const li = el('li', '', l), pics = el('span', 'pics', li), many = [].concat(names); many.forEach((n) => icon(n, pics)); const p = el('p', '', li); el('b', '', p, many.join(', ')); p.append(text); } return l; };
  
  const top = el('header', '', body), h = el('h2', '', top); h.id = 'guide-title'; h.textContent = WDW.specName(s.cls, s.spec); el('p', '', top, guide.gist);
  const begin = el('section', 'begin', body); el('h3', '', begin, guide.first || 'Opener'); const first = el('ol', 'opener', begin); for (const q of guide.opener) { if (q === 'pull') { el('li', 'pull', first, 'Pull'); continue; } const li = el('li', '', first); icon(q[0], li); el('b', '', li, q[0]); if (q[1]) el('small', '', li, q[1]); }
  const main = el('div', 'main', body), side = el('div', 'side', body), sub = (cls, title, into = side) => { const e = el('section', cls, into); el('h3', '', e, title); return e; };
  const long = guide.steps.length > guide.big.length + 2, many = () => { if (guide.area) rows(sub('area', 'More than one enemy', long ? side : main), guide.area); }; // under the shorter column
  rows(sub('steps', 'Then press the first one that fits', main), guide.steps, 'ol'); if (!long) many();
  rows(sub('big', 'Cooldowns'), guide.big); const no = el('ul', '', sub('never', 'Never')); for (const t of guide.never) el('li', '', no, t); if (long) many();
  for (const b of box.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.id === id);
}

const close = () => { if (!box || box.hidden) return; box.hidden = true; if (/^#guide/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); if (came && came.isConnected) came.focus({ preventScroll: true }); };
const open = (id) => {
  if (!G.GUIDES[id] || !G.SPECS[id]) return;
  if (!box) {
    box = el('div', '', $('stage')); box.id = 'guide'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'guide-title'); const frame = el('div', 'frame', box), bar = el('div', 'top', frame), nav = el('nav', '', bar); nav.setAttribute('aria-label', 'Spec');
    for (const s of Object.values(G.SPECS)) if (G.GUIDES[s.id]) { const b = el('button', '', nav), name = WDW.specName(s.cls, s.spec); b.type = 'button'; b.dataset.id = s.id; b.title = name; b.setAttribute('aria-label', name); Object.assign(el('img', '', b), { src: `../art/icons/${WDW.CLASSES[s.cls].specs[s.spec]}.webp`, alt: '' }); b.addEventListener('click', () => draw(s.id)); }
    const x = el('button', 'close', bar, 'Close'); x.type = 'button'; x.addEventListener('click', close); el('div', 'sheet', frame).tabIndex = -1;
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    // The fight under it hears nothing of the mouse, the wheel and the keys.
    for (const k of ['wheel', 'mousedown', 'mouseup', 'contextmenu']) box.addEventListener(k, (e) => e.stopPropagation());
    addEventListener('keydown', (e) => { if (box.hidden) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const l = [...box.querySelectorAll('button')], a = l[0], z = l.at(-1), on = document.activeElement; if (e.shiftKey ? on === a || !l.includes(on) : on === z || !l.includes(on)) { e.preventDefault(); (e.shiftKey ? z : a).focus(); } } }, true);
  }
  came = document.activeElement; box.hidden = false; draw(id); box.querySelector('.sheet').focus({ preventScroll: true });
};
G.guide = { open, close, get on() { return !!box && !box.hidden; } };
// Straight to one by its address
G.guide.asked = () => { const m = location.hash.match(/^#guide-?(\w*)$/); if (m) open(G.GUIDES[m[1]] ? m[1] : G.spec.id); };
})(globalThis.GAME = globalThis.GAME || {});
