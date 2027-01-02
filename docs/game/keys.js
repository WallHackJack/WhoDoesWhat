// The Keybindings screen of everywhere but a fight: the bars of the chosen spec as they stand in a fight, each button with its key. Point and press to change one, drag to swap two; bringing one's own bars (import.js) starts from here.
// In a fight the real bars are changed instead (boot.js and hud.js); the choices at the top of both are `mods`. What changes is kept at once (bars.js).
(function (G) {
'use strict';
const $ = (id) => document.getElementById(id), el = (tag, cls, into, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (into) into.append(e); return e; }, button = (into, text, f, cls) => { const b = el('button', cls, into, text); b.type = 'button'; b.addEventListener('click', f); return b; };
// The modifier and what one strafes with. What a modifier costs is said once it is picked: no page can have those keys. to: { moves(), mod(k), strafe(k) }; the box's `paint` shows it anew.
const MODS = { shift: ['Shift', 'Hold the modifier for the second set of buttons'], ctrl: ['Ctrl', 'Careful: Ctrl+W closes the tab, and no game in a browser can stop that'], alt: ['Alt', 'Alt+F4 and Alt+Tab still belong to Windows'] };
const mods = (to) => {
  const box = el('div', 'mods'), all = [], said = el('small'), sets = [['Modifier key', Object.keys(MODS).map((k) => [k, MODS[k][0]]), () => G.mod.is, (k) => { G.mod.set(k); to.mod(); }], ['Strafe with', [['ad', 'A  D'], ['qe', 'Q  E']], () => G.strafe.of(to.moves()), to.strafe]];
  const paint = () => { for (const f of all) f(); said.textContent = MODS[G.mod.is][1]; }; said.setAttribute('role', 'status');
  for (const [title, l, is, set] of sets) { const e = el('div', '', box); e.setAttribute('role', 'group'); e.setAttribute('aria-label', title); el('b', '', e, title); for (const [k, says] of l) { const o = button(e, says, () => { o.blur(); set(k); paint(); }); all.push(() => o.setAttribute('aria-pressed', k === is())); } }
  box.append(said); box.paint = paint; paint(); return box;
};

let box = null, spec, L, cells, page = '', over = -1, way = '', drag = null, came, after = null, slots = [], top, tabs, board, said, tray, ways, changed = false;
const on = (i) => { const n = page && L.pages[page] ? L.pages[page][i] : null; return n ?? L.book[i][0]; }, put = (i, name) => { if (page && L.pages[page]) L.pages[page][i] = name; else L.book[i][0] = name; }, keep = () => { G.keepBars(spec, L); changed = true; };
const face = (e, name) => { const u = name && G.art(name), a = G.ABILITIES[name]; e.style.backgroundImage = u ? `url(${u})` : ''; e.textContent = name && !u ? a && a.face || name[0] : ''; e.classList.toggle('face', !!name && !u); e.hidden = !name; };
const POINT = 'Point at a button and press its new key, mouse buttons and wheel too. Drag abilities to swap them, or off the bars to remove them.';
const hint = () => { const n = over >= 0 && on(over), a = n && G.ABILITIES[n], k = over >= 0 && G.keyName(L.book[over][1]), w = a && (a.about || WDW.about && WDW.about(a.name) || '').split('\n\n')[0]; said.textContent = ''; if (way || over >= 0) { el('b', '', said, way ? G.MOVED[way] : a ? a.name : n || 'Empty button'); said.append(' ' + (way ? L.moves[way].map(G.keyName).join(' ') || 'no key' : k || 'no key')); if (w) el('span', '', said, w); } else said.textContent = POINT; };
const paint = () => {
  slots.forEach((o, i) => { face(o.pic, on(i)); o.key.textContent = G.keyName(L.book[i][1]); o.b.setAttribute('aria-label', `${on(i) || 'Empty'}, ${G.keyName(L.book[i][1]) || 'no key'}`); });
  for (const b of tabs.children) b.setAttribute('aria-pressed', b.dataset.page === page); for (const e of ways.children) if (e.dataset.way) e.lastChild.textContent = L.moves[e.dataset.way].map(G.keyName).join(' ') || '–'; tray.paint(); hint();
};
// The middle of a fight's bars is 203 from their left edge; all of them are 692 wide and 238 high.
const size = () => { if (!box || box.hidden) return; const WIDE = G.SPAN[0] + G.SPAN[1], z = Math.max(.34, Math.min(1.3, board.parentNode.clientWidth / (WIDE + 40), Math.max(.62, (innerHeight - (tabs.hidden ? 390 : 435)) / G.SPAN[2]))), at = (e, x, y, k) => { e.style.left = (x + G.SPAN[0]) * z + 'px'; e.style.bottom = y * z + 'px'; e.style.setProperty('--k', k * z + 'px'); }; board.style.width = WIDE * z + 'px'; board.style.height = G.SPAN[2] * z + 'px'; slots.forEach((o, i) => { const q = G.spot(cells, i, false); o.b.classList.toggle('rest', q.rest); at(o.b, q.x, q.y, q.k); }); at(board.querySelector('#mouse'), ...G.DRAWN); };
const settle = () => { cells = G.cells(spec, L.book, L.moves); size(); paint(); top.firstChild.paint(); };
const read = (fresh) => { L = G.layout(spec, fresh); if (fresh) { G.keepMoves(spec, L.moves); keep(); } settle(); };

const bound = (code, e) => { const k = (G.mod.other(e) ? 'c-' : '') + (G.mod.on(e) ? 's-' : '') + code; if (!way && over < 0 || !G.rebind(spec, L.book, L.moves, way, over, code, k)) return false; keep(); paint(); top.firstChild.paint(); return true; };
const close = () => { if (!box || box.hidden) return; box.hidden = true; if (changed && after) after(); if (came && came.isConnected) came.focus({ preventScroll: true }); };
const busy = () => { const e = $('import'); return box.hidden || !!e && !e.hidden; };
const under = (e) => { const b = document.elementFromPoint(e.clientX, e.clientY); return slots.findIndex((o) => o.b === (b && b.closest('.slot'))); };
function build() {
  box = el('div', '', $('stage')); box.id = 'binds'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'binds-title'); const frame = el('div', 'frame', box), head = el('header', '', frame); el('h2', '', head).id = 'binds-title'; button(head, 'Done', close, 'shut');
  const sheet = el('div', 'sheet', frame); top = el('div', '', sheet); top.append(mods({ moves: () => L.moves, mod: () => paint(), strafe: (k) => { G.strafe.set(spec, L.book, L.moves, k); G.keepMoves(spec, L.moves); keep(); settle(); } }));
  tabs = el('div', 'tabs', sheet); board = el('div', 'board', el('div', 'hold', sheet)); el('div', '', board).id = 'mouse'; board.firstChild.innerHTML = G.MOUSE; said = el('p', 'said', sheet); said.setAttribute('role', 'status'); tray = G.tray({ names: () => (L ? G.spare.of(spec, L, page) : []), lift: (n, e) => lift(-1, n, e) }); sheet.append(tray); ways = el('div', 'ways', sheet);
  for (const k in G.MOVED) { const e = el('span', '', ways, G.MOVED[k]); e.dataset.way = k; el('kbd', '', e); e.addEventListener('pointerenter', () => { way = k; hint(); }); e.addEventListener('pointerleave', () => { way = ''; hint(); }); }
  const foot = el('footer', '', frame); button(foot, 'Import my bars', () => G.bring.open(spec.id, () => { changed = true; read(); })).id = 'bring'; button(foot, 'Reset bars', () => read(true)); $('bring').title = 'From the addon Myslot';
  box.addEventListener('pointerdown', (e) => { if (e.target === box) close(); });
  const move = (e) => { if (!drag) return; drag.e.style.left = e.clientX + 'px'; drag.e.style.top = e.clientY + 'px'; if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.went = true; const k = under(e); slots.forEach((o, j) => o.b.classList.toggle('over', j === k)); drag.e.classList.toggle('off', off(e, k)); };
  const off = (e, k) => drag.i >= 0 && !!drag.went && k < 0 && !G.beside(e.clientX, e.clientY, slots.map((o) => o.b)), has = (n) => L.book.some((_, i) => on(i) === n);
  const lift = (i, name, e) => { drag = { i, name, x: e.clientX, y: e.clientY, e: el('div', '', document.body) }; drag.e.id = 'drag'; const u = G.art(name); drag.e.style.backgroundImage = u ? `url(${u})` : ''; if (i >= 0) slots[i].b.classList.add('from'); move(e); };
  const drop = (e) => { if (!drag) return; const { i, name } = drag, up = e.type === 'pointerup', k = up ? under(e) : -1, gone = up && off(e, k); drag.e.remove(); drag = null; for (const o of slots) o.b.classList.remove('from', 'over'); if (k >= 0 && k !== i) { const a = on(k); put(k, name); if (i >= 0) put(i, a); else if (a && !has(a)) G.spare.off(L, a); keep(); over = k; paint(); } if (gone) G.askOff(name, (yes) => { if (!yes) return; put(i, ''); if (!has(name)) G.spare.off(L, name); keep(); over = -1; paint(); }); };
  board.addEventListener('pointerdown', (e) => { const i = under(e); if (e.button || i < 0) return; e.preventDefault(); over = i; hint(); if (on(i)) lift(i, on(i), e); });
  addEventListener('pointermove', move); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, drop); addEventListener('resize', size);
  // Nothing under it hears of the mouse, the wheel and the keys.
  for (const k of ['mouseup', 'contextmenu', 'change', 'input', 'auxclick']) box.addEventListener(k, (e) => { if (e.button) e.preventDefault(); e.stopPropagation(); });
  box.addEventListener('mousedown', (e) => { e.stopPropagation(); if (e.button === 1 || e.button > 2) { e.preventDefault(); bound('M' + (e.button === 1 ? 3 : e.button + 1), e); } });
  box.addEventListener('wheel', (e) => { e.stopPropagation(); if (over < 0) return; e.preventDefault(); const d = e.deltaY || e.deltaX; if (Math.abs(d) * (e.deltaMode ? 33 : 1) >= 20 && !G.mod.other(e)) bound(d < 0 ? 'WU' : 'WD', e); }, { passive: false });
  addEventListener('keydown', (e) => {
    if (busy()) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab' && (over >= 0 || way)) { if (!e.repeat && !/^(Shift|Control|Alt|Meta)/.test(e.code)) bound(e.code, e); if (!/^F(5|11|12)$/.test(e.code)) e.preventDefault(); return; }
    if (e.key === 'Tab') { const l = [...box.querySelectorAll('button:not(.slot)')].filter((q) => q.offsetParent), a = l[0], z = l.at(-1), at = document.activeElement; if (e.shiftKey ? at === a || !l.includes(at) : at === z || !l.includes(at)) { e.preventDefault(); (e.shiftKey ? z : a).focus(); } }
  }, true);
}
// then: what to do after it was closed, if anything has changed
const open = (then) => {
  spec = G.spec; L = G.layout(spec); if (!box) build(); after = then || null; changed = false; came = document.activeElement; page = ''; over = -1; way = ''; box.hidden = false; try { localStorage.setItem('wdw.game-keys-seen', 1); } catch (_) { } // pause marks its own until somebody has seen either
  box.style.setProperty('--c', WDW.CLASSES[spec.cls].color); $('binds-title').textContent = `Keybindings: ${WDW.specName(spec.cls, spec.spec)}`;
  for (const o of slots) o.b.remove(); slots = L.book.map((_, i) => { const b = el('button', 'slot', board), o = { b, pic: el('i', '', b), key: el('div', 'key', b) }; b.type = 'button'; b.tabIndex = -1; b.addEventListener('pointerenter', () => { if (!drag) { over = i; hint(); } }); b.addEventListener('pointerleave', () => { if (over === i && !drag) { over = -1; hint(); } }); return o; });
  tabs.textContent = ''; tabs.hidden = !Object.keys(L.pages).length; if (!tabs.hidden) for (const [id, label] of [['', spec.id === 'balance' ? 'Moonkin' : 'No form'], ['cat', 'Cat'], ['bear', 'Bear']]) if (!id || L.pages[id]) button(tabs, label, () => { page = id; paint(); }).dataset.page = id;
  settle(); box.querySelector('.shut').focus({ preventScroll: true });
};
G.keys = { open, close, mods };
})(globalThis.GAME = globalThis.GAME || {});
