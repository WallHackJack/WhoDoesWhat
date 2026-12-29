// Inside the tooltips' own frame: puts an unseen Wowhead link where the page says an
// item is and points at it, so that Wowhead's script shows its tooltip there.
(function () {
'use strict';
window.whTooltips = { colorLinks: false, iconizeLinks: false, renameLinks: false };

let link = null, line = '', show = 0, place = null;
const root = document.documentElement.style;
const point = (type, x, y) => link.dispatchEvent(new MouseEvent(type, { bubbles: true, view: window, clientX: x, clientY: y }));

function hide() {
  if (!link) return;
  point('mouseout', 0, 0);
  link.remove();
  root.removeProperty('--x');
  root.removeProperty('--y');
  link = null;
}

window.addEventListener('message', (e) => {
  if (e.source !== parent || !e.data) return;
  hide();
  if (!e.data.show) return;
  const { item, at } = e.data;
  line = String(e.data.line);
  show = e.data.show;
  place = at;
  link = document.createElement('a');
  link.href = 'https://www.wowhead.com/forever/item=' + Number(item);
  link.dataset.wowhead = `item=${Number(item)}&domain=forever`;
  Object.assign(link.style, { left: at.x + 'px', top: at.y + 'px', width: at.w + 'px', height: at.h + 'px' });
  document.body.append(link);
  for (const type of ['mouseover', 'mousemove']) point(type, at.x + at.w, at.y + 4);
});

// Our own line goes under the item's, once they are there.
new MutationObserver(() => {
  if (!link) return;
  for (const tip of document.querySelectorAll('.wowhead-tooltip')) {
    const cell = tip.querySelector('td');
    if (!cell || !/\S/.test(cell.textContent) || /^\s*Loading/.test(cell.textContent)
      || getComputedStyle(tip).visibility === 'hidden' || !tip.getClientRects().length) continue;
    if (!cell.querySelector('.ours')) {
      const ours = document.createElement('div');
      ours.className = 'ours';
      ours.textContent = line;
      cell.append(ours);
    } else if (cell.querySelector('.ours').textContent !== line) cell.querySelector('.ours').textContent = line;
    const { width, height } = tip.getBoundingClientRect();
    const x = Math.max(4, Math.min(place.x, innerWidth - width - 4)) + 'px';
    const y = (place.y - height - 6 >= 4 ? place.y - height - 6 : place.y + place.h + 6) + 'px';
    if (root.getPropertyValue('--x') !== x) root.setProperty('--x', x);
    if (root.getPropertyValue('--y') !== y) root.setProperty('--y', y);
    parent.postMessage({ shown: show }, '*');
    return;
  }
}).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });

window.addEventListener('load', () => parent.postMessage({ ready: !!window.$WowheadPower }, '*'));
})();
