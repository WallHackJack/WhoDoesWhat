// Taking abilities off the bars and getting them back, for the fight's bars (hud.js) and the Keybindings screen (keys.js).
//   G.spare.of(s, L, page) = names of the abilities that aren't on this page of the bars and can be put there: what was taken off by hand (kept as `.off` beside the bars), and what the spec starts with and no page has any more. What a spec leaves out on purpose isn't offered.
//   G.spare.off(L, name) = it was taken off; G.spare.clear(KEEP) = nothing is any more; G.spare.gone(KEEP) = the names
//   G.askOff(name, then) = asks, and calls then(yes). Nothing else hears the mouse or the keys meanwhile.
//   G.tray({ names(), lift(name, event) }) = those abilities as a row to drag from; its paint() shows it anew
//   G.beside(x, y, buttons) = so close to one of the buttons that it was most likely meant for one, not for taking off
(function (G) {
'use strict';
const el = (tag, cls, into, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (into) into.append(e); return e; };
const gone = (KEEP) => { try { const l = JSON.parse(localStorage.getItem(KEEP + '.off')); return Array.isArray(l) ? l : []; } catch (_) { return []; } };
G.spare = {
  gone, clear(KEEP) { try { localStorage.removeItem(KEEP + '.off'); } catch (_) { } },
  off(L, name) { const l = gone(L.KEEP); if (name && !l.includes(name)) try { localStorage.setItem(L.KEEP + '.off', JSON.stringify([...l, name])); } catch (_) { } },
  of(s, { KEEP, book, pages }, page) { const all = G.can(s), here = new Set(book.map((q, i) => (page && pages[page] ? pages[page][i] : null) ?? q[0])), any = new Set([...book.map((q) => q[0]), ...Object.values(pages).flat()]), off = gone(KEEP), own = new Set([...(s.bars || []).map((q) => q[0]), ...Object.values(s.pages || {}).flat(), 'Rewind']); return Object.keys(all).filter((n) => !all[n].no && all[n].use && !here.has(n) && (off.includes(n) || own.has(n) && !any.has(n))); },
};
G.beside = (x, y, buttons) => buttons.some((b) => { const r = b.getBoundingClientRect(); return x > r.left - 14 && x < r.right + 14 && y > r.top - 14 && y < r.bottom + 14; });
const called = (name) => (G.ABILITIES[name] || {}).name || name, face = (e, name) => { const u = G.art(name); if (u) e.style.backgroundImage = `url(${u})`; else e.textContent = (G.ABILITIES[name] || {}).face || name[0]; return e; };

let box = null, done = null;
const answer = (yes) => { if (!box) return; const f = done; box.remove(); box = done = null; f(yes); };
G.askOff = (name, then) => {
  answer(false); done = then; box = el('div', '', document.getElementById('stage')); box.id = 'sure'; const card = el('div', '', box), row = el('div'); card.setAttribute('role', 'alertdialog'); card.setAttribute('aria-modal', 'true'); card.setAttribute('aria-labelledby', 'sure-title'); card.setAttribute('aria-describedby', 'sure-text');
  face(el('i', '', card), name); el('h2', '', card, 'Are you sure?').id = 'sure-title'; el('p', '', card, `This takes ${called(name)} off your bars. You can put it back in Keybindings.`).id = 'sure-text'; card.append(row);
  for (const [text, yes] of [['Keep it', false], ['Take it off', true]]) { const b = el('button', yes ? 'main' : '', row, text); b.type = 'button'; b.addEventListener('click', () => answer(yes)); if (!yes) b.focus({ preventScroll: true }); }
  for (const k of ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'contextmenu', 'wheel']) box.addEventListener(k, (e) => { if (k === 'contextmenu') e.preventDefault(); e.stopPropagation(); });
};
// Loaded before the screens that listen for keys themselves, so this one is asked first.
addEventListener('keydown', (e) => { if (!box) return; e.stopImmediatePropagation(); const l = [...box.querySelectorAll('button')], at = l.indexOf(document.activeElement); if (e.key === 'Escape') { e.preventDefault(); answer(false); } else if (/^(Tab|Arrow(Left|Right))$/.test(e.key)) { e.preventDefault(); l[at === 0 ? 1 : 0].focus(); } else if (!/^(Enter| )$/.test(e.key) || e.repeat || at < 0) e.preventDefault(); }, true);

G.tray = ({ names, lift }) => {
  const e = el('div', 'tray'); e.paint = () => { const l = names(); e.textContent = ''; e.hidden = !l.length; if (!l.length) return; el('b', '', e, 'Not on your bars'); for (const n of l) { const i = face(el('i', '', e), n); i.title = called(n); i.addEventListener('pointerdown', (q) => { if (q.button) return; q.preventDefault(); q.stopPropagation(); lift(n, q); }); } }; e.paint(); return e;
};
})(globalThis.GAME = globalThis.GAME || {});
