// The opening screen's choices in pause: the opening screen itself, in a frame over the fight (boot.js and menu.js see G.inside there: no 3D boss, and its button starts the fight of the page around it anew). So whatever is added to that screen is here as well.
// The frame is a page of its own, as choosing a boss or a spec changes G.boss and G.spec, which the fight that stands still goes on reading. Each choice is kept at once; leaving without a restart puts back what was kept before.
(function (G) {
'use strict';
const KEEP = 'wdw.game', $ = (id) => document.getElementById(id);
// again(): load the page with a fight by the new choices; closed(): it is shut, and bars may have been imported in there
G.swap = ({ again, closed }) => {
  let box = null, was = null, came = null;
  const close = () => { if (!box) return; box.remove(); box = null; try { if (was === null) localStorage.removeItem(KEEP); else localStorage.setItem(KEEP, was); } catch (_) { } closed(); if (came && came.isConnected) came.focus({ preventScroll: true }); };
  const open = () => {
    if (box) return; came = document.activeElement; try { was = localStorage.getItem(KEEP); } catch (_) { } box = document.createElement('div'); box.id = 'swap'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'swap-title');
    const top = document.createElement('header'), h = document.createElement('h2'), x = document.createElement('button'), frame = document.createElement('iframe'); h.id = 'swap-title'; h.textContent = 'Change the fight'; x.type = 'button'; x.textContent = 'Back'; x.addEventListener('click', close); top.append(h, x); frame.title = 'Boss, spec, gear and raid'; frame.src = './?in-pause'; box.append(top, frame); $('stage').append(box); x.focus({ preventScroll: true });
    for (const k of ['wheel', 'mousedown', 'mouseup']) box.addEventListener(k, (e) => e.stopPropagation());
  };
  // The fight under it hears no key.
  addEventListener('keydown', (e) => { if (!box) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); close(); } }, true);
  return { open, close, again };
};
})(globalThis.GAME = globalThis.GAME || {});
