// The window that brings one's own action bars into the game: paste what the addon Myslot exports, look at the bars it makes, take them. It opens from the spec picker and from pause. The reading is done in myslot.js, which is loaded with the spells' names when the window is opened.
(function (G) {
'use strict';
const $ = (id) => document.getElementById(id), el = (tag, cls, into, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (into) into.append(e); return e; };
const V = document.currentScript.src.split('?')[1] || '', ROWS = ['Top row', 'Middle row', 'Bottom row'];
let box = null, came = null, ready = null, spec = null, got = null, rows, page = '', plan = null, after = null, text = '';
const load = (src) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = `${src}?${V}`; e.onload = ok; e.onerror = no; document.body.append(e); });
const need = () => (ready = ready || Promise.all([load('spell-ids.js'), load('myslot.js')]).catch((e) => { ready = null; throw e; }));
const few = (l, n = 8) => (l.length > n + 1 ? `${l.slice(0, n).join(', ')} and ${l.length - n} more` : l.join(', '));

function draw() {
  const out = box.querySelector('.out'), use = box.querySelector('.use'), old = box.querySelector('.old'); out.textContent = ''; use.disabled = true; plan = null; old.hidden = !G.hasOldBars(spec); if (!text.trim()) return;
  const says = (s, cls) => el('p', cls, out, s);
  try { got = got || G.myslot.read(text); plan = G.myslot.plan(spec, got, rows); } catch (e) { plan = null; if (!e.shown) console.error(e); return says(e.shown ? e.message : 'This text could not be read.', 'bad'); }
  const name = WDW.specName(spec.cls, spec.spec); if (!plan.mine) { plan = null; return says(`There is nothing of a ${name} on these bars. Pick the spec they belong to first.`, 'bad'); }
  rows = plan.rows; const all = { ...spec.abilities, ...G.can(spec) }, grid = el('div', 'grid', out), p = plan.pages[page] ? page : ''; page = p;
  if (Object.keys(plan.pages).length) { const tabs = el('div', 'tabs', out); out.prepend(tabs); for (const [id, label] of [['', spec.id === 'balance' ? 'Moonkin' : 'No form'], ['cat', 'Cat'], ['bear', 'Bear']]) { const b = el('button', '', tabs, label); b.type = 'button'; b.dataset.page = id; b.setAttribute('aria-pressed', id === p); b.addEventListener('click', () => { page = id; draw(); box.querySelector(`.tabs [data-page="${id}"]`).focus(); }); } }
  const line = (r, from, n) => {
    const e = el('div', 'line', grid), head = el('div', 'head', e); if (r < 0) { el('b', '', head, 'Small bar'); el('span', '', head, 'potions and the rest'); } else {
      const l = el('label', '', head); el('b', '', l, ROWS[r]); const q = el('select', '', l); q.add(new Option('None', 0)); for (const b of plan.bars) q.add(new Option(`${b.label} (${b.n})`, b.id)); q.value = plan.rows[r];
      q.addEventListener('change', () => { const v = q.value === 'main' ? 'main' : +q.value, k = v ? rows.indexOf(v) : -1, next = rows.slice(); if (k >= 0) next[k] = rows[r]; next[r] = v; rows = next; draw(); box.querySelectorAll('.grid select')[r].focus(); }); }
    const cells = el('div', 'cells', e); for (let i = from; i < from + n; i++) { const form = p && plan.pages[p][i] !== null, a = form ? plan.pages[p][i] : plan.book[i][0], was = plan.from[form ? p + i : i], key = plan.book[i][1], c = el('span', a ? 'ab' : 'ab none', cells), pic = el('i', '', c), d = all[a]; if (a) { const u = d.art ? `../art/spells/${d.art}.webp` : d.icon && !d.face ? `../art/icons/${d.icon}.webp` : ''; if (u) pic.style.backgroundImage = `url(${u})`; else pic.textContent = d.face || a[0]; if (/^the macro/.test(was || '')) c.classList.add('macro'); c.title = a + (was ? `\nFrom ${was}` : ''); } if (key) el('kbd', '', c, G.keyName(key).replace('c-', 'Ctrl ').replace('s-', '⇧').replace('a-', 'Alt ')); }
  };
  line(-1, 36, 8); for (let r = 0; r < 3; r++) line(r, r * 12, 12);
  if (plan.moves) { const e = el('div', 'ways', out); el('b', '', e, 'Moving'); for (const k in G.MOVED) if (plan.moves[k].length) { const w = el('span', '', e, G.MOVED[k]); el('kbd', '', w, plan.moves[k].map(G.keyName).join(' ')); } }
  const notes = el('ul', 'notes', out), note = (title, s) => { if (!s) return; const e = el('li', '', notes); el('b', '', e, title); e.append(' ' + s); }, alone = plan.lost.filter((n) => all[n] && all[n].no === ' '), gone = plan.lost.filter((n) => !alone.includes(n)), lost = gone.filter((n) => !/^(an|a) /.test(n)), rest = gone.length - lost.length;
  if (out.querySelector('.macro')) note('Blue edge:', 'a macro, now the one ability it is there for.');
  if (!plan.keys) note('No keys:', 'the text has none for these bars. Set them here with Change keys, in pause.');
  note('On by itself in the game:', alone.length ? few(alone) : ''); note('Not in the game, or of no use in it:', few([...lost, ...(rest ? ['a few other things'] : [])])); note('Without a key:', plan.stuck.length ? `${few(plan.stuck.map(([n, k]) => `${n} (${k})`))}. The game can’t use those keys.` : ''); note('From your stealth, stance and form bars:', plan.moved.length ? `${few(plan.moved)}. They are on free buttons.` : ''); note('No room for:', few(plan.noRoom)); note('Added, as they weren’t on your bars:', few(plan.extra));
  use.disabled = false;
}

const close = () => { if (!box || box.hidden) return; box.hidden = true; if (came && came.isConnected) came.focus({ preventScroll: true }); };
const done = (f) => { try { f(); } catch (e) { console.error(e); const out = box.querySelector('.out'); out.prepend(el('p', 'bad', null, 'This browser would not keep the bars.')); return; } if (after) after(); close(); };
function build() {
  box = el('div', '', $('stage')); box.id = 'import'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'import-title'); const frame = el('div', 'frame', box), top = el('header', '', frame), h = el('h2', '', top); h.id = 'import-title'; const x = el('button', '', top, 'Close'); x.type = 'button'; x.addEventListener('click', close);
  const sheet = el('div', 'sheet', frame), how = el('label', 'how', sheet, 'In WoW: /myslot, Export, copy everything. Then paste it here.'), t = el('textarea', '', sheet); how.htmlFor = t.id = 'import-text'; t.rows = 3; t.spellcheck = false; t.placeholder = '# Myslot …'; t.addEventListener('input', () => { text = t.value; got = rows = null; page = ''; draw(); });
  el('div', 'out', sheet).setAttribute('aria-live', 'polite'); const foot = el('footer', '', frame), old = el('button', 'old', foot, 'Back to my bars from before'), use = el('button', 'use main', foot, 'Use these bars'); old.type = use.type = 'button'; use.addEventListener('click', () => done(() => G.swapBars(spec, plan.book, plan.pages, plan.moves))); old.addEventListener('click', () => done(() => G.swapBack(spec)));
  box.addEventListener('pointerdown', (e) => { if (e.target === box) close(); });
  // The fight under it hears nothing of the mouse, the wheel and the keys.
  for (const k of ['wheel', 'mousedown', 'mouseup', 'contextmenu', 'change', 'input']) box.addEventListener(k, (e) => e.stopPropagation());
  addEventListener('keydown', (e) => { if (box.hidden) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { const l = [...box.querySelectorAll('button,select,textarea')].filter((q) => !q.disabled && !q.hidden), a = l[0], z = l.at(-1), on = document.activeElement; if (e.shiftKey ? on === a || !l.includes(on) : on === z || !l.includes(on)) { e.preventDefault(); (e.shiftKey ? z : a).focus(); } } }, true);
}
// then: what to do once the bars have changed (in a fight: show them)
const open = async (id, then) => {
  if (!box) build(); got = null; /* the modifier may be another one now */ if (spec !== G.SPECS[id]) { rows = null; page = ''; } spec = G.SPECS[id]; after = then || null; came = document.activeElement; box.style.setProperty('--c', WDW.CLASSES[spec.cls].color); $('import-title').textContent = `Your bars: ${WDW.specName(spec.cls, spec.spec)}`; box.hidden = false; $('import-text').focus({ preventScroll: true });
  try { await need(); draw(); } catch (e) { console.error(e); el('p', 'bad', box.querySelector('.out'), 'This could not be loaded. Close it and try again.'); }
};
G.bring = { open, close };
})(globalThis.GAME = globalThis.GAME || {});
