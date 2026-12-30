// Item tooltips in the game's own look: what the game says about the item, from
// tips.js, then our line on how many were used and what they cost.
(function (WDW) {
'use strict';

const QUALITY = ['#9d9d9d', '#ffffff', '#1eff00', '#0070dd', '#a335ee'];
let tip = null, current = null;

function show(box, { item, name, line, draw, about }) {
  current = box;
  const { el } = WDW, [quality, ...lines] = WDW.TIPS[item] || [WDW.UNCOMMON.includes(item) ? 2 : 1];
  const title = el('b', '', name);
  title.style.color = QUALITY[quality];
  if (!tip) tip = el('div', 'tip');
  // An open pop-up lies over the whole page, so there it goes inside.
  const home = box.closest('[popover]') || document.body;
  if (tip.parentNode !== home) home.append(tip);
  tip.replaceChildren(title, ...lines.map(([left, color, right]) => {
    const row = el('div', left ? '' : 'gap', el('span', '', left), ...(right ? [el('span', '', right)] : []));
    if (color) row.style.color = '#' + color;
    return row;
  }), ...(about ? [el('p', 'about', about)] : []), ...(draw || line ? [el('div', 'ours', el('section', '', ...(draw ? draw() : [line])))] : []));
  tip.hidden = false;
  // Right over the item, or under it at the top of the window.
  const at = box.getBoundingClientRect(), size = tip.getBoundingClientRect();
  tip.style.left = Math.max(4, Math.min(at.left, document.documentElement.clientWidth - size.width - 4)) + 'px';
  tip.style.top = (at.top - size.height - 6 >= 4 ? at.top - size.height - 6
    : Math.max(4, Math.min(at.bottom + 6, innerHeight - size.height - 4))) + 'px';
}

function hide() {
  current = null;
  if (tip) tip.hidden = true;
}

WDW.tip = function (box, what) {
  box.setAttribute('role', 'img');
  box.setAttribute('aria-label', [what.name, what.about, what.line].filter(Boolean).join('. '));
  box.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') show(box, what); });
  box.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') hide(); });
  // A tap on a touch screen shows it, and another anywhere puts it away.
  box.addEventListener('click', (e) => {
    if (e.pointerType !== 'touch') return;
    e.stopPropagation();
    if (current === box) hide(); else show(box, what);
  });
};
WDW.hideTip = hide;
document.addEventListener('click', hide);
document.addEventListener('scroll', hide, { passive: true, capture: true });
})(globalThis.WDW = globalThis.WDW || {});
